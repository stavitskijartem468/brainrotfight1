# Слон-кактус

[Общий GLB](abilities/WalkForward/CactusElephant.glb) · [Видео всех движений](Movements.mp4) · [Контроллеры](moves.mjs)

Вперёд +X, вверх +Y, высота 0,582 единицы. Плоскость подошв задаёт уровень пола. В GLB записаны позы и развороты. Положение на арене, высоту полёта и отброс ведут контроллеры. Для перехода из JumpOver и ThrownOver передайте конечное направление взгляда в стойку один раз. Для реакции попадания используйте возврат к текущему вводу, вспышку поверх корпуса на 0,10 с и масштаб 1 / 2 / 4 по силе удара.

| Ввод или событие | Клип | Длительность, с |
|---|---|---|
| Нейтраль | [Idle](abilities/Idle/) | 1,28 |
| К сопернику | [WalkForward](abilities/WalkForward/) | 0,64 |
| От соперника | [WalkBackward](abilities/WalkBackward/) | 0,64 |
| ↓ | [GroundPress](abilities/GroundPress/) | 0,16 |
| ↑ | [HalfJump](abilities/HalfJump/) | 0,60 |
| ↑ + к сопернику в упор | [JumpOver](abilities/JumpOver/) | 0,68 |
| □ | [TrunkJab](abilities/TrunkJab/) | 0,22 |
| △ | [TuskLift](abilities/TuskLift/) | 0,25 |
| ✕ | [SandalSweep](abilities/SandalSweep/) | 0,24 |
| ○ | [CactusCheck](abilities/CactusCheck/) | 0,26 |
| Событие | [HitWeak](abilities/HitWeak/) | 0,18 |
| Событие | [HitMedium](abilities/HitMedium/) | 0,32 |
| Событие | [HitStrong](abilities/HitStrong/) | 0,50 |
| Сбит с ног | [ThrownOver](abilities/ThrownOver/) | 0,68 |
| Атакующий при перебросе | [LowTripStrike](abilities/LowTripStrike/) | 0,24 |

**Спецприём 1 — [Бросок колючки](abilities/ThornPitch/)**. Клип `ThornPitch`, контроллер `startThornPitch()`.

**Спецприём 2 — [Скользящая подсечка](abilities/SandalSlide/)**. Клип `SandalSlide`, контроллер `startSandalSlide()`.

**Спецприём 3 — [Падение на бок](abilities/SideDrop/)**. Клип `SideDrop`, контроллер `startSideDrop()`.

**Спецприём 4 — [Цветение кактуса](abilities/CactusBloom/)**. Клип `CactusBloom`, контроллер `startCactusBloom()`.
