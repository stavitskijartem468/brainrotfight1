"""Export the runtime registry with measured near-target speed and screen data."""
from pathlib import Path
import csv
import json
import subprocess

root=Path(__file__).parent
out=root/'roster'
config=json.loads(subprocess.check_output(['node','-e',(root/'config.js').read_text()+'\nconsole.log(JSON.stringify(trailConfig))']))
tests=list(csv.DictReader((out/'tests.csv').open()))
near={row['attack']:json.loads(row['tracks']) for row in tests if row['scenario']=='near' and row['fps']=='60'}
types={'jab':'local','paw':'arc','low':'arc','body':'body','dive':'directional','roll':'body','comet':'directional',
       'snap':'local','bank':'arc','rise':'arc','bite':'directional','turn':'rotation','side':'arc','vertical':'arc',
       'kick':'arc','pitch':'arc','slam':'arc','fin':'flexible','front':'directional','rear':'arc','leap':'directional',
       'bow':'local','cup':'local','curl':'flexible','slide':'directional','drop':'body','ram':'local','stomp':'local',
       'whip':'flexible','swing':'directional'}
notes={
 '1b4':'Внешняя часть скорлупы и её центр','1s3':'Ускорение края скорлупы в полёте',
 '2b3':'Край крыла, без вращающихся винтов','2s2':'Деформация хвоста и сечение у основания',
 '3s4':'Пять раздельных интервалов вращения','3s3':'Корпус в парной фазе',
 '4s2':'Плавник при переносе опоры','4s3':'Три чередующихся удара','4s4':'Передний и задний кроссовки',
 '5b4':'Край чашки на реверансе','5s1':'Три раздельных вылета пуанта',
 '6s3':'Вершина внешней части кактуса','6s2':'Сандалия над следом скольжения',
 '7s2':'Когти, затем хвост','7s3':'Движение корпуса и опускание живота','7s4':'Три взмаха хвоста в фазах ударов ногами',
 '8s1':'Три спуска стопы','8s3':'Грудь и кисть в фазе ускорения','8b4':'В прогонах нет подтверждённого попадания'
}
fields='Fighter Attack TrailEnabled TrailType Sources ActiveWindow SpeedThreshold Width Opacity Lifetime BreakConditions Status Notes PeakPixels FirstMotion PeakSpeed PeakAt LastMotion'.split()
with (out/'registry.csv').open('w',newline='') as stream:
    writer=csv.DictWriter(stream,fieldnames=fields,lineterminator='\n')
    writer.writeheader()
    for code,entry in sorted(config.items()):
        tracks=entry['tracks']
        areas=json.loads((out/(code[0]+'.json')).read_text())[code]
        peak=max(areas)
        status='REFERENCE' if entry.get('pilot') else 'NO_TRAIL' if not tracks else 'REVIEW' if peak<120 or code=='8b4' else 'IMPLEMENTED'
        def join(fn):
            return ' | '.join(str(fn(t)) for t in tracks)
        def measured(name):
            def value(t):
                samples=near[code]
                match=next((v for k,v in samples.items() if k.split('@')[0]==t['source'] and abs(float(k.split('@')[1])-t['start'])<1e-6),{})
                n=match.get(name)
                return '-' if n is None else round(n,4)
            return join(value)
        sequential=len({t['start'] for t in tracks if t['lane']==0})>1
        writer.writerow(dict(Fighter=code[0],Attack=code,TrailEnabled=bool(tracks),
            TrailType=('sequence: ' if sequential else '')+join(lambda t:types[t['shape']]),
            Sources=join(lambda t:t['source']+(' + '+t['inner'] if t['inner'] else '')),
            ActiveWindow=join(lambda t:f"{t['start']:.3f}–{t['end']:.3f}"),
            SpeedThreshold=join(lambda t:t['speed']),Width=join(lambda t:round(.75*t['size'],4)),
            Opacity=.24,Lifetime=180,BreakConditions='cast / phase / direction / jump / dt>80ms / stop / hit' if tracks else '',
            Status=status,Notes=entry.get('reason') or notes.get(code) or join(lambda t:t['shape']),
            PeakPixels=peak,FirstMotion=measured('first'),PeakSpeed=measured('max'),PeakAt=measured('at'),LastMotion=measured('last')))
