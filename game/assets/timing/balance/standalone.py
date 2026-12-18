"""Bundle the report and measurements for offline review without game assets."""
import json,re,sys
from pathlib import Path
folder=Path(__file__).resolve().parent
dashboard=(folder/'dashboard.js').read_text()
content=(folder/'index.html').read_text()
data={key:json.loads((folder/(key+'.json')).read_text()) for key in re.search(r"Promise.all\(\[(.*?)\].map",dashboard)[1].replace("'","").split(',')}
data['rounds']=[r for line in (folder/'rounds.ndjson').read_text().splitlines() for r in json.loads(line)]
dashboard=re.sub('const load=.*','const load=file=>snapshot[file.split(".")[0]]',dashboard)
dashboard=re.sub(' const rounds=.*',' const rounds=snapshot.rounds',dashboard)
payload=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('</','<\\/')
content=content.replace('<a href="../">TIMING LAB</a>','TIMING LAB').replace('<script src="dashboard.js"></script>','<script>const snapshot='+payload+';\n'+dashboard+'</script>')
Path(sys.argv[1]).write_text(content)
