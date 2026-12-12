# Реакция HitStrong

[Модель с клипом HitStrong](../../Coconut-walk.glb) · [Боковое видео в реальном времени](Preview.mp4) · [Контроллер](../../basics/moves.mjs)

Сильное попадание запускает `HitStrong` на 0,68 с. Капибара падает на бок на месте, поджимает лапы и резко встаёт, сохраняя исходное направление. Управление возвращается после подъёма.

```js
import {startHitReaction} from '../../basics/moves.mjs';
const update = startHitReaction('strong', facing, standingHeight);
```
