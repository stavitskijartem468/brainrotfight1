# Сильное попадание

[Модель с клипом HitStrong](../bite/Bite.glb) · [Видео](Preview.mp4) · [Контроллер](../../basics/moves.mjs)

Крокодила отбрасывает назад на 18% роста. Корпус кренится на бок и опускается к полу, затем выравнивается и возвращается на высоту висения. Клип длится 0,68 с. Применяйте смещение `dx` из контроллера и продолжайте проигрывать вращение пропеллеров из Hover на их узлах.

```js
import {startHitReaction} from '../../basics/moves.mjs';
const update = startHitReaction('strong', facing, standingHeight);
```
