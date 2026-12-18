import asyncio,json,sys,tempfile,os
from pathlib import Path
import websockets
from websockets.legacy.server import serve
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pvp'))
import server,barrier
from rankings import Rankings
async def check():
 barrier.LEAD=.02
 async with serve(server.connect,'127.0.0.1',0) as listener:
  url=f'ws://127.0.0.1:{listener.sockets[0].getsockname()[1]}/pvp'
  async with websockets.connect(url) as a,websockets.connect(url) as b:
   pair=[a,b]
   async def recv(w,kind):
    while True:
     msg=json.loads(await w.recv())
     if msg[0]==kind:return msg
   async def both(kind):return await asyncio.gather(*(recv(w,kind) for w in pair))
   async def send(kind,*args):
    for w in pair:await w.send(json.dumps([kind,room,*args]))
   for i,w in enumerate(pair):await w.send(json.dumps(['join',118,i]))
   left,right=await both('match_found')
   room=left[1]
   assert right[1]==room
   await send('player_ready')
   await both('intro_start')
   await asyncio.sleep(.08)
   await send('intro_finished')
   for r,winner in [(1,2),(1,0),(2,1),(3,0)]:
    x,y=await both('fight_start')
    assert x==y and (r==1 or x[3]==r)
    x,y=await both('tick')
    assert x==y==['tick',0,[0,0,0,-1],[0,0,0,-1]],(x,y)
    await send('round_end',r,1,winner)
    await send('round_ready',r)
   assert await both('end')==[['end','win'],['end','loss']]
   print('PvP 118: 3 rounds, 2:1, synced tick zero')
async def run():
 with tempfile.TemporaryDirectory() as d:
  os.environ['STATE_DIRECTORY']=d
  server.rankings=Rankings()
  try:await asyncio.wait_for(check(),30)
  finally:server.rankings.db.close()
asyncio.run(run())

