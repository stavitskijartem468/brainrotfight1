"""Read the existing split source from Git without writing an archive."""
import hashlib
import io
import subprocess
import sys
import zipfile
from pathlib import Path

commit = 'a314a31597edcf5656aaa5763987598f0105739d'
parts = (subprocess.check_output(['git', 'show',
         f'{commit}:arena/rooftop-pass6/rooftop-pass6.zip.part-{i:02}']) for i in range(14))
with zipfile.ZipFile(io.BytesIO(b''.join(parts))) as source:
    data = source.read('rooftop-pass6.blend')
if hashlib.sha256(data).hexdigest() != 'ed64a66af4fed287649b0a62baed9df8ffb1bc428b9f3d89637b7b1f6b14b217':
    raise ValueError('Source SHA-256 mismatch')
folder = Path(sys.argv[1])
folder.mkdir(exist_ok=True, parents=True)
(folder / 'rooftop-pass6.blend').write_bytes(data)
