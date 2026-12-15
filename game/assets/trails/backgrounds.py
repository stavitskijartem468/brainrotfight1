"""Re-render the same attack pose against the three available lab backgrounds."""
from browser import b, p, f, pw, Path, base64, json

peak=json.loads(Path('roster/8.json').read_text())['8s3']
f.evaluate('n=>poseAt(7,6,n,30)',peak.index(max(peak))+1)
for tone in ['base','light','dark']:
    f.evaluate("t=>{ui('arena').value=t;lab.redraw()}",tone)
    data=p.evaluate("document.getElementById('view').toDataURL('image/jpeg',.965).split(',')[1]")
    Path('roster/'+tone+'.jpg').write_bytes(base64.b64decode(data))
b.close()
pw.stop()
