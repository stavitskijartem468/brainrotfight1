"""One coordinator per ready-capable room. Wire deadlines use monotonic ms."""
import asyncio
import json
import os
import secrets
import time

WARN = float(os.getenv('PVP_LOAD_WARN', '30'))
LIMIT = float(os.getenv('PVP_LOAD_LIMIT', '90'))
LEAD = float(os.getenv('PVP_START_LEAD', '0.8'))


class Barrier:
    def __init__(self, players):
        self.players = players
        self.id = secrets.token_hex(12)
        self.phase = 'loading'
        self.round = 1
        self.score = [0,0]
        self.changed = asyncio.Event()
        self.cancelled = False
        for p in players:
            p.room = self

    async def send(self, p, kind, *args):
        await asyncio.wait_for(p.ws.send(json.dumps([kind, self.id, *args])), 2)

    async def broadcast(self, *args):
        await asyncio.gather(*(self.send(p, *args) for p in self.players))

    def cancel(self):
        self.cancelled = True
        self.changed.set()

    async def accept(self, p, v, now):
        if not isinstance(v, list) or len(v) < 2 or v[1] != self.id:
            return
        kind = v[0]
        if kind in ('round_end','round_ready'):
            if len(v)<3 or v[2]!=self.round: return
            if (kind=='round_end' and self.phase in ('fight','finishing') and len(v)==5
                    and type(v[3])==int and 1<=v[3]<=p.sent
                    and type(v[4])==int and v[4] in (0,1,2)):
                self.phase='finishing'
                if p.outcome is None:
                    p.outcome=tuple(v[3:])
                self.changed.set()
            elif kind=='round_ready' and self.phase=='finishing' and p.outcome is not None:
                p.restored=True
                self.changed.set()
            return
        if kind == 'loading_cancelled':
            self.cancel()
        elif kind == 'clock' and len(v) == 3 and type(v[2]) in (int, float) and 0 <= v[2] < 1e15:
            await self.send(p, 'clock', v[2], time.monotonic()*1000)
        elif self.phase == 'loading':
            if kind == 'player_ready' and p.progress < 100:
                p.progress = 100
                self.changed.set()
            elif (kind == 'loading_progress' and len(v) == 3 and type(v[2]) == int
                  and p.progress < v[2] < 100 and now-p.last_progress >= .24):
                p.progress, p.last_progress = v[2], now
            else:
                return
            await self.send(p.other, 'loading_progress', p.progress)
        elif (kind == 'intro_finished' and self.phase == 'intro'
              and now >= self.start and not p.intro_done):
            p.intro_done = True
            self.changed.set()

    async def wait(self, condition):
        while not condition():
            if self.cancelled or any(p.left for p in self.players):
                raise asyncio.TimeoutError
            self.changed.clear()
            await self.changed.wait()
        if self.cancelled or any(p.left for p in self.players):
            raise asyncio.TimeoutError

    async def run(self):
        a,b = self.players
        await asyncio.gather(*(self.send(p,'match_found',i,a.fighter,b.fighter,WARN,LIMIT)
                               for i,p in enumerate(self.players)))
        await asyncio.wait_for(self.wait(lambda: all(p.progress==100 for p in self.players)), LIMIT)
        self.phase = 'intro'
        self.start = time.monotonic()+LEAD
        await self.broadcast('intro_start', self.start*1000)
        await asyncio.wait_for(self.wait(lambda: all(p.intro_done for p in self.players)), LIMIT)
        self.phase = 'countdown'
        target = max(self.start+4.5,time.monotonic())+LEAD+3
        await self.broadcast('fight_start', target*1000)
        await asyncio.sleep(max(0,target-time.monotonic()))
        await self.wait(lambda: True)
        self.phase = 'fight'

    async def finish_round(self):
        await asyncio.wait_for(self.wait(lambda: all(p.restored for p in self.players)),LIMIT)
        a,b=self.players
        if a.outcome!=b.outcome:
            raise asyncio.TimeoutError
        winner=a.outcome[1]
        # 2 means simultaneous KO. Replay the same round without a rating write.
        if winner != 2:
            self.score[winner]+=1
            if self.score[winner]==2:
                self.phase='complete'
                return winner
            self.round+=1
        for p in self.players:
            p.outcome=None
            p.restored=False
            p.controls[:]=[0,0,0,-1]
            p.ready=0
            p.sent=0
        self.phase='countdown'
        target=time.monotonic()+LEAD+3.8
        await self.broadcast('fight_start',target*1000,self.round)
        await asyncio.sleep(max(0,target-time.monotonic()))
        await self.wait(lambda: True)
        self.phase='fight'
