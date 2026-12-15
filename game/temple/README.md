# Jungle Temple · просмотр для согласования

[Бойцы в лаборатории](report/match.jpg) · [Общий вид](report/temple.jpg) · [Редактируемая сцена High](JungleTemple.blend)

Из корня репозитория запустить `python3 -m http.server 8889 --directory game`.

- Лаборатория открывается по адресу `http://localhost:8889/assets/temple/`.
- В игре `http://localhost:8889/assets/` нажать кнопку «Арена» в главном меню. Сразу с храмом можно открыть `/assets/?arena=temple&quality=High`. Доступны Low, High и Ultra. Выбор действует до перезагрузки. По умолчанию остаётся крыша.
- В лаборатории R показывает крышу. В парном режиме и при сравнении с ползунком крыша всегда слева. Кнопка «Камера боя» сбрасывает поворот и смещения. Для общего вида выбрать «Без бойцов», масштаб 0,6 и смещение Y около 1. Для проверки конкретного удара выбрать бойца, цель и атаку, нажать «Выполнить» и «Пуск». Доступны покадровый режим, серийный показ, переключение 30/60 и полноэкранный просмотр.
- A показывает упрощённый макет, B собранную сетку High, C детальную сетку для оценки силуэтов, D игровую сетку выбранного профиля. У High этапы B и D совпадают. E добавляет карты рельефа и AO, F материалы и отражения, G освещение, H движение и огонь, I дымку, локальное свечение и лучи. Смена этапа выгружает предыдущую модель. Карта 4K и модель C доступны по запросу.
- Лаборатория наследует вариант E материалов бойцов из Visual Quality Lab. Обычная игра сохраняет собственные материалы. Сцену и камеру рендерит существующий Three.js. Перемещения ограничивает штатный код игры. Объект COLLISION в Blender служит ориентиром и исключён из GLB.

## Метод

Пользователь подтвердил отсутствие модели. По панораме создан процедурный набор деталей. Скрипт строит пол, круглую инкрустацию, парные статуи с коронами, колонны, арки, лестницы, чаши, мост, скалы и растительность. Уровни детализации строятся из одних размеров с разной плотностью профилей, фасок, сфер и листьев. В файле Blender упакованы текстуры, сохранена камера и свет. Анимация эффектов выполняется в игре.

| Вариант | Треугольники GLB | Атлас света по умолчанию |
|---|---:|---|
| A | 48 336 | — |
| Low | 64 376 | 1024 |
| High | 109 910 | 2048 |
| Ultra | 166 546 | 2048 |
| C | 334 338 | — |

Cycles переносит тангенциальные нормали и AO с детализированного каменного модуля на плоскость. Декор и статуи используют тот же модуль. Резьба и черты статуй частично выполнены геометрией. Уникальной запечки каждой статуи с C на D нет. Для второго UV используется проекция сверху на настил и с боевого ракурса на архитектуру. Два ортографических рендера Cycles с нейтральными материалами дают атлас освещения. Это приближение допускает наложение скрытых поверхностей и ошибки при большом лабораторном повороте. Динамические объекты исключены. Статический рассеянный свет ослаблен в шейдере. Карта окружения для PMREM синтезирована по палитре джунглей. Блики чаш стилизованы, отражения бойцов отсутствуют.

## Воспроизведение

Blender 4.3.2 с Cycles, Python 3 с Pillow, NumPy и SciPy. Из корня репозитория выполнить

```sh
tools=game/temple/tools
assets=game/assets/temple
scratch=$(mktemp -d)
for level in block low high ultra reference
do
  blender -b -t 2 -P "$tools/assemble_arena.py" -- "$level" "$assets"
done
blender -b -t 2 -P "$tools/bake_normals.py" -- "$assets"
blender -b -t 2 -P "$tools/assemble_arena.py" -- high "$scratch" bake
python3 "$tools/finish.py" "$scratch"
blender -b "$scratch/JungleTemple.blend" -P "$tools/studio.py" -- game/temple/JungleTemple.blend
python3 "$tools/validate_arena.py"
```

Сборка вызывает export_arena.py и при флаге bake запускает bake_lighting.py. Временная папка содержит нейтральную сцену и проекции. Для тестов нужен Chromium и Python Playwright, путь задаёт CHROMIUM. При запущенном сервере из game/temple выполнить

```sh
python3 tools/combat.py
python3 tools/gallery.py
python3 tools/live.py
SAMPLES=6 python3 tools/bench.py
python3 tools/report.py
```

[Результаты и ограничения](report/README.md)

## Visual Polish

Отдельная [галерея с роликом](polish/index.html) и [отчёт](polish/README.md) относятся к ветке feature/jungle-temple-visual-polish. Геометрия взята из исходной сборки. В прежней лаборатории /assets/temple/ появился ряд пресетов и кнопка «До ↔ после». В разделе «Свет, отражения и эффекты» доступны 14 параметров, пять схем света, варианты отражений, экспозиция и тональная компрессия. Стадии сборки A–I остались в отдельном блоке. Для просмотра в игре выбрать храм через главное меню. Дополнительный проход отражения доступен только в лаборатории.

Повторная запечка выполняется из корня репозитория после подготовки JungleTemple.blend. Нужны прежние зависимости и ffmpeg с libx264 для записи видео.

```sh
scratch=$(mktemp -d)
blender -b game/temple/JungleTemple.blend -t 2 -P game/temple/tools/relight.py -- game/temple/polish
blender -b game/temple/JungleTemple.blend -t 2 -P game/temple/tools/relight.py -- "$scratch" E
python3 game/temple/tools/surfaces.py "$scratch"
cd game/temple
export LAB=http://127.0.0.1:8889/assets/temple/
python3 tools/polish_test.py
python3 tools/polish_views.py
python3 tools/film.py
OUTPUT=polish python3 tools/live.py
COMBAT_OUT=polish/combat.csv python3 tools/combat.py
python3 tools/endurance.py
python3 tools/check_polish.py
python3 tools/polish_report.py
```

Запускать браузерные тесты последовательно на машинах с ограниченной памятью. Время подготовки карты 2K зависит от CPU и выбранного числа сэмплов.
