"""Append production cues to the approved D-Quake master."""
from pathlib import Path
import json
import numpy as np
from scipy.io.wavfile import read, write
from master import normalize, quake, trim, meter, sr

titles = dict(capy='Burbaloni Luliloli', croc='Bombardiro Crocodilo',
              shark='Tralalero Tralala', elephant='Lirili Larila',
              fish='Trippi Troppi', patapim='Brr Brr Patapim', select='SELECT YOUR FIGHTER!')
names = {key: title for key, title in titles.items() if key != 'select'}
names.update(tung='Tung Tung Sahur', bella='Ballerina Cappuccina')
for key, title in names.items():
    titles['pick_' + key] = title + ' · выбор'
    titles['champ_' + key] = title + ' · победитель'
approved = json.loads(Path('registry.json').read_text())['banks']['D-Quake']
_, original = read('bank/D-Quake.wav')
chunks = [original]
offset = len(original)
for key in titles:
    y = normalize(quake(trim(read(f'raw/D-{key}.wav')[1]), 'D', key))
    approved[key] = [offset / sr, len(y) / sr, round(meter.integrated_loudness(y), 2), round(float(abs(y).max()), 4)]
    chunks.extend([(y * 32767).astype('<i2'), np.zeros(3600, dtype='<i2')])
    offset += len(y) + 3600
dest = Path('../assets/audio')
write(dest / 'announcer.wav', sr, np.concatenate(chunks))
(dest / 'announcer.json').write_text(json.dumps(dict(titles=titles, cues=approved), indent=2) + '\n')

# Compare the eight introductions in game roster order.
import subprocess
bank = np.concatenate(chunks)
reel = []
for key in ['capy', 'croc', 'tung', 'shark', 'bella', 'elephant', 'fish', 'patapim']:
    start, length = approved[key][:2]
    first = round(start * sr)
    reel.extend([bank[first:first + round(length * sr)], np.zeros(sr // 3, dtype='<i2')])
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1',
                '-i', '-', '-b:a', '128k', 'names.mp3'], input=np.concatenate(reel).tobytes(), check=True)
