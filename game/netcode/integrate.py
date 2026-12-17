"""Apply to a clean fd591cd or verified OTA 140 assets directory."""
from pathlib import Path
import sys
import hashlib
root=Path(sys.argv[1])
source=root/'pvp.js'
raw=source.read_bytes()
allowed='''0c34ea4f3d8ce7d1b431efeedf61007833260096daac1169dfc61eb5659b70ba df95b7f6f2d7be9665ff7fba091966e0543cd0e3c30f85b5adf96c5625f9911e'''.split()
if hashlib.sha256(raw).hexdigest() not in allowed:
    sys.exit('Unsupported or already patched pvp.js')
s=source.read_text()
def change(old,new):
    global s
    if s.count(old)!=1:raise ValueError(old)
    s=s.replace(old,new)
change('function diagnosticsButton(){','function diagnosticsButton(){\n netcodeButtons();')
change('function prepareQueue(s){','function prepareQueue(s){\n if(bufferedPvP)s.clock=new PlaybackClock();')
change(' session.perf?.close();',' session.perf?.close();\n if(session.seat>=0)saveNetReport(session);')
change(' s.received++;s.size++;',' s.clock?.receive(now);\n s.received++;s.size++;')
change(' const limit=Math.min(s.size,6);',''' const limit=s.clock&&!s.ending?s.clock.due(begin,s.size,action||duel?.attack):Math.min(s.size,6);
 if(!limit)return;''')
change('  if(i)s.caught++;','  if(s.clock)s.clock.deadline+=stepMs;\n  if(i)s.caught++;')
change('    const m=this.snapshot();','''    const m=this.snapshot();
    if(s.clock)Object.assign(m,{jitter_ms:s.clock.jitter,buffer:s.clock.buffer,underruns:s.clock.starved});''')
s+='\n'+Path(__file__).with_name('clock.js').read_text()
game=root/'game.js'
g=game.read_text()
needle='if(active&&online.size)drainTicks(online,now);'
if g.count(needle)!=1:raise ValueError('game loop')
g=g.replace(needle,'if(active&&(online.size||online.clock&&!online.ending))drainTicks(online,now);')
for file,data in [(source,s),(game,g)]:
    file.write_text(data,newline='\r\n' if b'\r\n' in file.read_bytes() else '\n')
