from pathlib import Path
import csv
import json

root = Path('report')
stats = json.loads((root / 'perf.json').read_text())
rows = list(csv.DictReader((root / 'combat.csv').open()))
print('Combat runs', len(rows), 'mismatch', sum(int(r['mismatch']) for r in rows))
assert len(rows) == 256 and not any(int(r['mismatch']) for r in rows)
assert not stats['errors']
for key in 'ABCDEFGHI':
    r = stats[key]
    print('|', key, '|', len(r['times']), '|',
          ' | '.join(f'{r[k]:.2f}' for k in ['fps','ms','p50','p95','p99','cpu','calls','triangles']), '|')
