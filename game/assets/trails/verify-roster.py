"""Decode the eight demonstrations and cross-check them against the registry."""
import csv
import subprocess
import json
from pathlib import Path

root=Path(__file__).resolve().parent/'roster'
rows={r['Attack']:r for r in csv.DictReader((root/'registry.csv').open())}
assert len(rows)==64
tests=list(csv.DictReader((root/'tests.csv').open()))
assert not any(int(r['mismatch']) or int(r['idleLeaks']) or float(r['peak'])>.24 for r in tests)
assert all(int(r['second']) for r in tests if r['scenario'].startswith('chain'))
assert json.loads((root/'combat.json').read_text())['equal']
for number in range(1,9):
    data=json.loads((root/f'{number}.json').read_text())
    assert list(data)==[f'{number}{kind}{j}' for kind in 'bs' for j in range(1,5)]
    for code,values in data.items():
        assert (rows[code]['TrailEnabled']=='True')==(max(values)>0),code
        assert {r['fps'] for r in tests if r['attack']==code}=={'30','60'}
    movie=root/f'{number}.mp4'
    frames=int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',movie]))
    assert frames==sum(2*(len(a)+16) for a in data.values())
    subprocess.run(['ffmpeg','-threads','2','-v','error','-xerror','-i',movie,'-f','null','-'],check=True)
    print(number,frames,flush=True)
