# Android 1.1.2 — снимок для доработки анимаций

Этот каталог фиксирует версию 1.1.2 (versionCode 4, package ID game.brainrot.arena).
Исходный снимок assets из APK зафиксирован в коммите c9db6af. Изменения рабочего рендера перечислены ниже.

## Крокодил

- Исходная модель с клипами и морфами — [Bite.glb](../characters/crocodile/abilities/bite/Bite.glb).
- Облегчённая модель, реально загружаемая Android — [assets/models/croc.glb](assets/models/croc.glb).
- Игровые тайминги, смещения и попадания — [moves.js](assets/moves.js) и [controllers.js](assets/controllers.js).
- Привязка клипов, деформация хвоста, морфы челюсти и наложение реакций — [models.js](assets/models.js).
- Ввод, дистанция контакта и переходы — [game.js](assets/game.js) и [sticks.js](assets/sticks.js).

| Ввод | Движение в APK |
| --- | --- |
| Левый стик по горизонтали | Перемещение в Hover |
| ↓, ↑, ↑ + вперёд вплотную | GroundPress, HalfJump, JumpOver |
| □, △, ✕, ○ (отдельно) | SnoutJab, JawSnap, WingCheck, SnoutLift |
| □ △ ○ | Укус с весами морфов челюсти и головы |
| △ ○ ✕ | Разворот, изгиб хвоста и крен по контроллеру |
| ✕ □ △ | Тяжёлая ракета с фазами падения и тяги |
| ○ ✕ □ | Залп из четырёх ракет |
| Получение удара | HitWeak, HitMedium, HitStrong |
| Переброс соперником | ThrownOver |

При доработке сохраняйте точные имена клипов, морфов и узлов либо указывайте новые имена вместе с изменениями адаптера. Для процедурных приёмов сверяйте и исходные параметры в characters/crocodile/abilities, и их фактическое применение в assets/moves.js.

## Сборка

Из game запустите `./build-ota.ps1 -VersionCode 4 -VersionName 1.1.2`, передав `-AndroidPlayer` при другом расположении SDK из Unity. Для подписи поверх установленной игры нужен локальный out/debug.jks с тем же сертификатом. Хранилище ключей не входит в этот снимок.

Актуальный список движений обоих бойцов — [Вики движений](MOVEMENTS.md).
