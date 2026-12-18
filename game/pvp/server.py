import asyncio, json, time
from websockets.legacy.server import serve
from websockets.exceptions import ConnectionClosed

from rankings import Rankings
from barrier import Barrier

waiting = []
rankings = None
clients = set()

async def match(a,b):
    players = [a,b]
    day = rankings.day()
    winner = None
    try:
        if a['barrier']:
            await Barrier(players).run()
        else:
            for i,p in enumerate(players):
                await p['ws'].send(json.dumps(['start',i,a['id'],b['id']]))
        deadline = time.monotonic()
        tick=0
        while tick<30*300:
            if a['barrier']==118 and a['room'].phase=='finishing':
                winner=await a['room'].finish_round()
                if winner is not None: break
                tick=0
                deadline=time.monotonic()
            if 'surrender' in a or 'surrender' in b:
                winner = int('surrender' in a)
                if 'surrender' in a and 'surrender' in b:
                    winner = -1
                break
            if 'vote' in a and 'vote' in b:
                if a['vote'] == b['vote']:
                    winner = a['vote']
                break
            frame = ['tick',tick]
            for p in players:
                if p['left']:
                    return
                p['sent']=tick+1
                frame.append([*p['axis'],p.pop('jump',0),p.pop('attack',-1)])
            packet = json.dumps(frame,separators=(',',':'))
            await asyncio.wait_for(asyncio.gather(*(p['ws'].send(packet) for p in players)),2)
            tick+=1
            deadline += 1/30
            await asyncio.sleep(max(0,deadline-time.monotonic()))
    except (ConnectionClosed,asyncio.TimeoutError):
        pass
    finally:
        rated = a['profile'] is not None
        if rated and winner is not None:
            rankings.record([a['profile'],b['profile']], winner, day)
        for i,p in enumerate(players):
            if not p['left']:
                try:
                    reason = p.get('reason','disconnect')
                    if (rated or a['barrier']==118) and winner is not None:
                        reason = 'draw' if winner == -1 else 'win' if winner == i else 'loss'
                    room = p.get('room')
                    if room and room.phase not in ('fight','complete'):
                        await room.send(p, 'loading_cancelled')
                    else:
                        await p['ws'].send(json.dumps(['end',reason]))
                except (ConnectionClosed,asyncio.TimeoutError):
                    pass
        await asyncio.gather(*(p['ws'].close() for p in players))

async def connect(ws):
    if len(clients)>=128 or ws.path!='/pvp':
        return await ws.close(1008)
    clients.add(ws)
    p=dict(ws=ws,axis=[0,0],left=False,ready=0)
    try:
        hello=json.loads(await asyncio.wait_for(ws.recv(),8))
        if isinstance(hello,list) and len(hello)==3 and hello[0]=='ratings' and type(hello[2])==bool:
            await ws.send(json.dumps(['ratings',*rankings.view(rankings.profile(hello[1]),hello[2])]))
            return
        if not isinstance(hello,list) or len(hello) not in (3,4) or hello[:2] not in (['join',113],['join',114],['join',117],['join',118]) or type(hello[2])!=int or not 0<=hello[2]<8:
            return
        p['barrier']=hello[1] if hello[1]>=117 else 0
        if not p['barrier'] and (hello[1]==114) != (len(hello)==4):
            return
        p['id']=hello[2]
        p['profile']=rankings.profile(hello[3]) if len(hello)==4 else None
        other=next((q for q in waiting if q['barrier']==p['barrier'] and q['id']!=p['id'] and
                    (q['profile'] is None)==(p['profile'] is None) and
                    (p['profile'] is None or q['profile']!=p['profile'])),None)
        if other:
            waiting.remove(other)
            p['other']=other
            other['other']=p
            p['task']=other['task']=asyncio.create_task(match(other,p))
        else:
            waiting.append(p)
            await ws.send('["waiting"]')
        since=time.monotonic()
        count=0
        async for message in ws:
            now=time.monotonic()
            if now-since>=1:
                count=0
                since=now
            count+=1
            if count>90: break
            v=json.loads(message)
            if 'other' not in p: continue
            if p['barrier']:
                room=p.get('room')
                if not room: continue
                if p['barrier']==118 and isinstance(v,list) and v and v[0] in ('round_end','round_ready'):
                    await room.accept(p,v,now)
                    continue
                if p['barrier']==118 and isinstance(v,list) and v and v[0]=='finished':
                    continue
                if room.phase!='fight':
                    if v==['leave']: break
                    await room.accept(p,v,now)
                    continue
                if isinstance(v,list) and v and v[0] in ('loading_progress','player_ready','intro_finished','clock','loading_cancelled'):
                    continue
            if p['profile'] is not None:
                if v==['leave']:
                    p['surrender']=True
                    continue
                if isinstance(v,list) and len(v)==2 and v[0]=='finished' and type(v[1])==int and v[1] in (0,1):
                    p.setdefault('vote',v[1])
                    continue
            if v==['leave']:
                p['other']['reason']='win'
                break
            if v==['finished']:
                p['other']['reason']='finished'
                break
            if not isinstance(v,list) or len(v)!=4 or any(type(i)!=int for i in v): break
            x,down,jump,attack=v
            if abs(x)>1 or down not in (0,1) or jump not in (0,1) or not -1<=attack<=7: break
            p['axis']=[x,down]
            if jump: p['jump']=1
            if attack>=0 and now>=p['ready']:
                p['attack']=attack
                p['ready']=now+.76
    except (ConnectionClosed,asyncio.TimeoutError,ValueError):
        pass
    finally:
        p['left']=True
        if p.get('room'): p['room'].cancel()
        if p in waiting: waiting.remove(p)
        clients.discard(ws)

async def main():
    global rankings
    rankings = Rankings()
    async with serve(connect,'127.0.0.1',18713,max_size=256,max_queue=8,compression=None,ping_interval=8,ping_timeout=10,close_timeout=2):
        await asyncio.Future()

if __name__=='__main__': asyncio.run(main())
