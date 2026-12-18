"""Loopback only. No account DB, DNS or external matchmaker."""
import asyncio
import json
import unittest
from unittest.mock import Mock, patch
from websockets.legacy.client import connect
from websockets.legacy.server import serve
import server
import barrier


async def receive(ws, kind):
    packet=json.loads(await asyncio.wait_for(ws.recv(), 6))
    assert packet[0]==kind, packet
    return packet


class ReadyTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        server.rankings=Mock()
        server.rankings.profile.side_effect=lambda token: token
        self.listener=await serve(server.connect,'127.0.0.1',0)
        url='ws://127.0.0.1:%s/pvp'%self.listener.sockets[0].getsockname()[1]
        self.a,self.b=await connect(url),await connect(url)

    async def asyncTearDown(self):
        await asyncio.gather(self.a.close(),self.b.close())
        self.listener.close()
        await self.listener.wait_closed()
        server.rankings.record.assert_not_called()

    async def pair(self):
        await self.a.send('["join",117,0,"a"]')
        await receive(self.a,'waiting')
        await self.b.send('["join",117,1,"b"]')
        self.room=(await receive(self.a,'match_found'))[1]
        self.assertEqual(self.room,(await receive(self.b,'match_found'))[1])

    async def signal(self,ws,kind):
        await ws.send(json.dumps([kind,self.room]))

    async def quiet(self,ws):
        with self.assertRaises(asyncio.TimeoutError):
            await asyncio.wait_for(ws.recv(),.08)

    async def test_gates(self):
        await self.pair()
        await self.b.send('[1,1,1,3]')
        await self.b.send('["finished",1]')
        await self.a.send('["player_ready","stale"]')
        for _ in range(2): await self.signal(self.b,'player_ready')
        self.assertEqual((await receive(self.a,'loading_progress'))[2],100)
        await self.quiet(self.a)
        await self.signal(self.a,'player_ready')
        await receive(self.b,'loading_progress')
        intro=await receive(self.a,'intro_start')
        self.assertEqual(intro,await receive(self.b,'intro_start'))
        await asyncio.sleep(barrier.LEAD+4.5)
        for _ in range(2): await self.signal(self.a,'intro_finished')
        await self.quiet(self.b)
        await self.signal(self.b,'intro_finished')
        fight=await receive(self.a,'fight_start')
        self.assertEqual(fight,await receive(self.b,'fight_start'))
        for ws in (self.a,self.b):
            self.assertEqual(await receive(ws,'tick'),['tick',0,[0,0,0,-1],[0,0,0,-1]])

    async def test_cancel(self):
        await self.pair()
        await self.signal(self.a,'player_ready')
        await receive(self.b,'loading_progress')
        await self.b.close()
        await receive(self.a,'loading_cancelled')

    async def test_timeout(self):
        with patch.object(barrier,'LIMIT',.15):
            await self.pair()
            await receive(self.b,'loading_cancelled')


    async def test_rounds(self):
        await self.a.send('["join",118,0,"a"]')
        await receive(self.a,'waiting')
        await self.b.send('["join",118,1,"b"]')
        self.room=(await receive(self.a,'match_found'))[1]
        await receive(self.b,'match_found')
        for ws in (self.a,self.b):
            await self.signal(ws,'player_ready')
        for ws in (self.a,self.b):
            await receive(ws,'loading_progress')
            await receive(ws,'intro_start')
        await asyncio.sleep(barrier.LEAD+4.51)
        for ws in (self.a,self.b):
            await self.signal(ws,'intro_finished')
        for n,winner in enumerate([0,1,0],1):
            start=await receive(self.a,'fight_start')
            self.assertEqual(await receive(self.b,'fight_start'),start)
            if n>1:self.assertEqual(start[3],n)
            await self.a.send('[1,0,1,3]')
            await self.quiet(self.a)
            for ws in (self.a,self.b):
                self.assertEqual(await receive(ws,'tick'),['tick',0,[0,0,0,-1],[0,0,0,-1]])
                await ws.send(json.dumps(['round_end',self.room,n,1,winner]))
            await self.a.send(json.dumps(['round_ready',self.room,n]))
            await self.quiet(self.a)
            await self.b.send(json.dumps(['round_ready',self.room,n]))
        self.assertEqual((await receive(self.a,'end'))[1],'win')
        self.assertEqual((await receive(self.b,'end'))[1],'loss')
        server.rankings.record.assert_called_once()
        server.rankings.record.reset_mock()

if __name__=='__main__':
    unittest.main()
