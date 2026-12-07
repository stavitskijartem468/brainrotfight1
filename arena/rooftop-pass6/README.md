# Арена на крыше — прогон 6

- [Ближний план](pass6-close.png)
- [Дальний план](pass6-wide.png)

Чтобы распаковать исходную сцену Blender, запустите из этой папки команду Python 3. Она работает в Windows, macOS и Linux.

```sh
python -c "from pathlib import Path; from zipfile import ZipFile; from io import BytesIO; parts=sorted(Path('.').glob('rooftop-pass6.zip.part-*')); assert len(parts)==14; ZipFile(BytesIO(b''.join(p.read_bytes() for p in parts))).extract('rooftop-pass6.blend')"
```

SHA-256 файла сцены: `ed64a66af4fed287649b0a62baed9df8ffb1bc428b9f3d89637b7b1f6b14b217`.
