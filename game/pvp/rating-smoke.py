import asyncio
import json
import sqlite3

from websockets.legacy.client import connect
from websockets.legacy.server import serve
import server

async def main():
    db = sqlite3.connect(':memory:')
    server.rankings = server.Rankings.__new__(server.Rankings)
    original = sqlite3.connect
    try:
        sqlite3.connect = lambda _: db
        server.rankings.__init__()
    finally:
        sqlite3.connect = original
    async with serve(server.connect, '127.0.0.1', 0) as listener:
        url = f'ws://127.0.0.1:{listener.sockets[0].getsockname()[1]}/pvp'
        a, b = 'a'*64, 'b'*64
        async def message(ws, kind):
            while True:
                data = json.loads(await asyncio.wait_for(ws.recv(), 3))
                if data[0] == kind:
                    return data
        async with connect(url) as first, connect(url) as second:
            await first.send(json.dumps(['join',114,0,a]))
            await message(first,'waiting')
            await second.send(json.dumps(['join',114,1,b]))
            await message(first,'start')
            await message(second,'start')
            await first.send('["finished",0]')
            await second.send('["finished",0]')
            assert await message(first,'end') == ['end','win']
            assert await message(second,'end') == ['end','loss']
        async with connect(url) as ws:
            await ws.send(json.dumps(['ratings',a,True]))
            assert (await message(ws,'ratings'))[2] == [1016,1,0,0]
        print('Two clients and daily Elo OK')

asyncio.run(main())
