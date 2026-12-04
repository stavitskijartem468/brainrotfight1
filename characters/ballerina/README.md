# Балерина

[Общий GLB](Ballerina.glb) · [Все движения сбоку](Movements.mp4) · [Контроллеры](moves.mjs) · [Исходная модель](https://github.com/stavitskijartem468/brainrotfight1/releases/tag/untagged-70e9e09556dbdaebb3b8)

Исходник 20261203165142_2a73fb12.glb. Высота 1,151 единицы. Вперёд +Z, вверх +Y, опора под носком. Плечи, локти, кисти, бёдра, колени и стопы анимированы отдельными суставами. Наклон стопы и перенос веса записаны в GLB.

| Ввод | Движение | Клип |
|---|---|---|
| Нейтраль | [Стойка на пуантах](abilities/Idle/) | `Idle` |
| К сопернику | [Шаг вперёд](abilities/WalkForward/) | `WalkForward` |
| От соперника | [Отход назад](abilities/WalkBackward/) | `WalkBackward` |
| ↓ | [Прижимание к полу](abilities/GroundPress/) | `GroundPress` |
| ↑ | [Соте](abilities/HalfJump/) | `HalfJump` |
| ↑ + к сопернику в упор | [Гран жете — перепрыгивание](abilities/JumpOver/) | `JumpOver` |
| □ | [Удар ладонью](abilities/PalmTap/) | `PalmTap` |
| △ | [Пируэт](abilities/Pirouette/) | `Pirouette` |
| ✕ | [Низкая подсечка](abilities/LowBrush/) | `LowBrush` |
| ○ | [Батман](abilities/Battement/) | `Battement` |
| Попадание | [Слабое попадание](abilities/HitWeak/) | `HitWeak` |
| Попадание | [Среднее попадание](abilities/HitMedium/) | `HitMedium` |
| Попадание | [Сильное попадание](abilities/HitStrong/) | `HitStrong` |
| Сбивание с ног | [Переброс](abilities/ThrownOver/) | `ThrownOver` |

## Спецприёмы

Каждый спецприём хранится в отдельном GLB. Для подключения загрузите файл из `specials[index].asset` относительно папки балерины, выберите указанный клип и вызовите `startSpecial(index)` из [moves.mjs](moves.mjs).

| Слот | Индекс | Приём | GLB и имя клипа | Видео |
|---|---|---|---|---|
| 1 | 0 | [Три гран жете](abilities/TripleJete/) | [TripleJete](abilities/TripleJete/TripleJete.glb) | [MP4](abilities/TripleJete/Preview.mp4) |
| 2 | 1 | [Прыжок с ударом чашкой](abilities/CupSideLeap/) | [CupSideLeap](abilities/CupSideLeap/CupSideLeap.glb) | [MP4](abilities/CupSideLeap/Preview.mp4) |
| 3 | 2 | [Танец бабочек](abilities/ButterflySwarm/) | [ButterflySwarm](abilities/ButterflySwarm/ButterflySwarm.glb) | [MP4](abilities/ButterflySwarm/Preview.mp4) |
| 4 | 3 | [Пять оборотов с ударом ногой](abilities/FiveTurnKick/) | [FiveTurnKick](abilities/FiveTurnKick/FiveTurnKick.glb) | [MP4](abilities/FiveTurnKick/Preview.mp4) |
