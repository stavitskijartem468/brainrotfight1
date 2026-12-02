# Акула в кроссовках

[Общий GLB](Shark.glb) · [Превью всех движений](Movements.mp4) · [Контроллеры и параметры](moves.mjs) · [Исходный GLB из релиза](https://github.com/stavitskijartem468/brainrotfight1/releases/tag/untagged-34231e570d8a4fe8598a)

Восемь суставов управляют корпусом, головой, основанием и концом хвоста и четырьмя ногами. +Y вверх, +Z вперёд, опора на нижнюю плоскость подошв. Высота 0,57111 единицы модели. Поворот бойца и ограничения арены применяются снаружи.

| Ввод | Клип | Движение |
|---|---|---|
| Нейтраль | [Idle](abilities/Idle/) | Стойка |
| К сопернику | [WalkForward](abilities/WalkForward/) | Ход вперёд |
| От соперника | [WalkBackward](abilities/WalkBackward/) | Отход назад |
| ↓ | [GroundPress](abilities/GroundPress/) | Прижимание |
| ↑ | [HalfJump](abilities/HalfJump/) | Прыжок |
| ↑ + к сопернику вплотную | [JumpOver](abilities/JumpOver/) | Перепрыгивание |
| □ | [SnoutJab](abilities/SnoutJab/) | Тычок носом |
| △ | [TailSlap](abilities/TailSlap/) | Боковой удар хвостом |
| ✕ | [SneakerSweep](abilities/SneakerSweep/) | Низкая подсечка |
| ○ | [FrontKick](abilities/FrontKick/) | Удар кроссовком |
| Попадание | [HitWeak](abilities/HitWeak/) | Слабое попадание |
| Попадание | [HitMedium](abilities/HitMedium/) | Среднее попадание |
| Попадание | [HitStrong](abilities/HitStrong/) | Сильное попадание |
| Попадание подсечкой | [ThrownOver](abilities/ThrownOver/) | Реакция на переброс |

Все клипы проверены покадровым проигрыванием в Blender 4.3.2 после импорта GLB в пустую сцену. Пакет подготовлен для подключения к игровому ростеру.

## Способности

- [Укус в прыжке](abilities/LeapBite/)
- [Удар хвостом в стойке](abilities/HandstandTailStrike/)
- [Тройной удар с разворотом](abilities/TripleSpinRush/)
- [Двойной удар в сальто](abilities/TwistFlipKick/)
