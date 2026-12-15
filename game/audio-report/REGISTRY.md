# 64 атаки · звуковой реестр

На записи сначала идут четыре обычные атаки, затем четыре специальных. В каждой строке указаны время события в миллисекундах от начала приёма, слой, ключ семпла и линейный уровень до микшера. В [JSON](registry.json) дополнительно даны имена файлов, позиции в банках, скорости, панорама, число вариантов, параметры приёма и окна трейлов.

Снимок получен с шагом 1/60 в сцене с попаданием. Метки времени служат для проверки. Движок отслеживает фактическую фазу анимации, запуск снаряда и каждое подтверждение урона. Прерывание прекращает будущие фазы движения. Выпущенный снаряд сохраняет собственную проверку контакта. Уже запущенные короткие семплы затухают естественно. При смене сцены за 45 мс останавливаются все источники. Варианты меняются циклически. Уровни приведены без общих шагов и отдельного звука приземления жертвы броска.

## [Бурбалони](fighter-1.mp3)

### 00 с · 1b1 · Тычок носом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1232
- 16.67 · Whoosh · air × 0.1863
- 16.67 · Character · 1b1 × 0.09003
- 83.33 · Impact · crack × 0.1443
- 83.33 · Character · 1b1 × 0.2262
- 83.33 · Body · body × 0.1299
- 133.33 · Tail · air × 0.02925

### 01 с · 1b2 · Шлепок лапой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1274
- 33.33 · Whoosh · air × 0.1948
- 33.33 · Character · 1b2 × 0.09388
- 100 · Impact · crack × 0.1628
- 100 · Character · 1b2 × 0.2552
- 100 · Body · body × 0.1529
- 166.67 · Tail · air × 0.033

### 02 с · 1b3 · Низкая подсечка · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1342
- 16.67 · Whoosh · air × 0.2084
- 16.67 · Character · 1b3 × 0.1
- 116.67 · Impact · crack × 0.1924
- 116.67 · Character · 1b3 × 0.3016
- 116.67 · Body · body × 0.1928
- 116.67 · Ground · land × 0.1196
- 183.33 · Tail · air × 0.039

### 03 с · 1b4 · Толчок скорлупой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1436
- 50 · Whoosh · air × 0.2271
- 50 · Character · 1b4 × 0.1085
- 133.33 · Impact · crack × 0.2331
- 133.33 · Character · 1b4 × 0.3654
- 133.33 · Body · body × 0.2537
- 133.33 · Tail · sig0 × 0.1008
- 216.67 · Tail · air × 0.04725

### 04 с · 1s1 · Укус в прыжке · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1529
- 16.67 · Voice · vox0 × 0.17
- 116.67 · Whoosh · air × 0.2458
- 116.67 · Character · 1s1 × 0.117
- 433.33 · Impact · crack × 0.2738
- 433.33 · Character · 1s1 × 0.4292
- 433.33 · Body · body × 0.3216
- 433.33 · Tail · sig0 × 0.1184
- 500 · Tail · air × 0.0555

### 07 с · 1s2 · Перекат · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1631
- 16.67 · Voice · vox0 × 0.17
- 200 · Whoosh · air × 0.2662
- 200 · Character · 1s2 × 0.1262
- 250 · Impact · crack × 0.3182
- 250 · Character · 1s2 × 0.4988
- 250 · Body · body × 0.4037
- 250 · Tail · sig0 × 0.1376
- 250 · Ground · land × 0.1978

### 10 с · 1s3 · Комета · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox0 × 0.23
- 100 · Whoosh · air × 0.32
- 100 · Character · sig0 × 0.14
- 633.33 · Impact · crack × 0.3528
- 633.33 · Body · body × 0.4077
- 633.33 · Character · sig0 × 0.4234
- 633.33 · Tail · sig0 × 0.1098

### 13 с · 1s4 · Бросок кокоса · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1469
- 550 · Whoosh · air × 0.2339
- 550 · Character · 1s4 × 0.1116
- 550 · Tail · sig0 × 0.05025
- 550 · Impact · crack × 0.2479
- 550 · Character · 1s4 × 0.3886
- 550 · Body · body × 0.2776
- 550 · Tail · sig0 × 0.1072

## [Бомбардиро](fighter-2.mp3)

### 00 с · 2b1 · Тычок рылом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.124
- 16.67 · Whoosh · air × 0.188
- 16.67 · Character · 2b1 × 0.0908
- 83.33 · Impact · crack × 0.148
- 83.33 · Character · 2b1 × 0.232
- 83.33 · Body · body × 0.1344
- 133.33 · Tail · air × 0.03

### 01 с · 2b2 · Щелчок челюстью · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1333
- 33.33 · Whoosh · air × 0.2067
- 33.33 · Character · 2b2 × 0.09927
- 116.67 · Impact · crack × 0.1887
- 116.67 · Character · 2b2 × 0.2958
- 116.67 · Body · body × 0.1876
- 166.67 · Tail · air × 0.03825

### 02 с · 2b3 · Толчок крылом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1427
- 33.33 · Whoosh · air × 0.2254
- 33.33 · Character · 2b3 × 0.1077
- 133.33 · Impact · crack × 0.2294
- 133.33 · Character · 2b3 × 0.3596
- 133.33 · Body · body × 0.2479
- 133.33 · Tail · sig1 × 0.0992
- 200 · Tail · air × 0.0465

### 03 с · 2b4 · Подбив рылом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1376
- 33.33 · Whoosh · air × 0.2152
- 33.33 · Character · 2b4 × 0.1031
- 116.67 · Impact · crack × 0.2072
- 116.67 · Character · 2b4 × 0.3248
- 116.67 · Body · body × 0.2141
- 116.67 · Tail · sig1 × 0.0896
- 183.33 · Tail · air × 0.042

### 04 с · 2s1 · Укус · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1614
- 16.67 · Voice · vox1 × 0.17
- 66.67 · Whoosh · air × 0.2628
- 66.67 · Character · 2s1 × 0.1247
- 400 · Impact · crack × 0.3108
- 400 · Character · 2s1 × 0.4872
- 400 · Body · body × 0.3894
- 400 · Tail · sig1 × 0.1344
- 466.67 · Tail · air × 0.063

### 07 с · 2s2 · Удар хвостом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1682
- 16.67 · Voice · vox1 × 0.17
- 66.67 · Whoosh · air × 0.2764
- 66.67 · Character · 2s2 × 0.1308
- 533.33 · Impact · crack × 0.3404
- 533.33 · Character · 2s2 × 0.5336
- 533.33 · Body · body × 0.4479
- 533.33 · Tail · sig1 × 0.1472
- 650 · Tail · air × 0.069

### 10 с · 2s3 · Тяжёлая ракета · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox1 × 0.23
- 300 · Whoosh · air × 0.42
- 300 · Character · sig1 × 0.33
- 833.33 · Impact · crack × 0.4725
- 833.33 · Body · body × 0.546
- 833.33 · Character · sig1 × 0.567
- 833.33 · Tail · sig1 × 0.147

### 13 с · 2s4 · Ракетный залп · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1308
- 150 · Whoosh · air × 0.17
- 150 · Character · 2s4 × 0.1
- 266.67 · Whoosh · air × 0.17
- 266.67 · Character · 2s4 × 0.1
- 416.67 · Impact · crack × 0.1474
- 416.67 · Character · 2s4 × 0.2311
- 416.67 · Body · body × 0.1431
- 466.67 · Whoosh · air × 0.17
- 466.67 · Character · 2s4 × 0.1
- 516.67 · Impact · crack × 0.1474
- 516.67 · Character · 2s4 × 0.2311
- 516.67 · Body · body × 0.1431
- 566.67 · Whoosh · air × 0.17
- 566.67 · Character · 2s4 × 0.1
- 566.67 · Tail · sig1 × 0.095
- 616.67 · Impact · crack × 0.1474
- 616.67 · Character · 2s4 × 0.2311
- 616.67 · Body · body × 0.1431
- 716.67 · Impact · crack × 0.1474
- 716.67 · Character · 2s4 × 0.2311
- 716.67 · Body · body × 0.1431

## [Сахур](fighter-3.mp3)

### 00 с · 3b1 · Боковой удар · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1351
- 33.33 · Whoosh · air × 0.2101
- 33.33 · Character · 3b1 × 0.1008
- 116.67 · Impact · crack × 0.1961
- 116.67 · Character · 3b1 × 0.3074
- 116.67 · Body · body × 0.1981
- 183.33 · Tail · air × 0.03975

### 01 с · 3b2 · Удар сверху · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1436
- 50 · Whoosh · air × 0.2271
- 50 · Character · 3b2 × 0.1085
- 150 · Impact · crack × 0.2331
- 150 · Character · 3b2 × 0.3654
- 150 · Body · body × 0.2537
- 150 · Tail · sig2 × 0.1008
- 200 · Tail · air × 0.04725

### 02 с · 3b3 · Удар головой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1274
- 33.33 · Whoosh · air × 0.1948
- 33.33 · Character · 3b3 × 0.09388
- 116.67 · Impact · crack × 0.1628
- 116.67 · Character · 3b3 × 0.2552
- 116.67 · Body · body × 0.1529
- 166.67 · Tail · air × 0.033

### 03 с · 3b4 · Удар ногой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1316
- 33.33 · Whoosh · air × 0.2033
- 33.33 · Character · 3b4 × 0.09773
- 133.33 · Impact · crack × 0.1813
- 133.33 · Character · 3b4 × 0.2842
- 133.33 · Body · body × 0.1774
- 200 · Tail · air × 0.03675

### 04 с · 3s1 · Подача · IMPLEMENTED

- 16.67 · Anticipation · step × 0.152
- 16.67 · Voice · vox2 × 0.17
- 200 · Whoosh · air × 0.2441
- 200 · Character · 3s1 × 0.1162
- 416.67 · Impact · crack × 0.2701
- 416.67 · Character · 3s1 × 0.4234
- 416.67 · Body · body × 0.3151
- 416.67 · Tail · sig2 × 0.1168
- 483.33 · Tail · air × 0.05475

### 07 с · 3s2 · Гигантская бита · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox2 × 0.23
- 250 · Whoosh · air × 0.32
- 566.67 · Impact · crack × 0.495
- 566.67 · Body · body × 0.572
- 566.67 · Character · sig2 × 0.594
- 566.67 · Tail · sig2 × 0.154

### 10 с · 3s3 · Три оборота в прыжке · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1682
- 16.67 · Voice · vox2 × 0.17
- 166.67 · Whoosh · air × 0.2764
- 166.67 · Character · 3s3 × 0.1308
- 166.67 · Impact · crack × 0.3404
- 166.67 · Character · 3s3 × 0.5336
- 166.67 · Body · body × 0.4479
- 166.67 · Tail · sig2 × 0.1472
- 166.67 · Ground · land × 0.2116

### 13 с · 3s4 · Вращение с битой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1316
- 183.33 · Whoosh · air × 0.2033
- 183.33 · Character · 3s4 × 0.09773
- 183.33 · Impact · crack × 0.1505
- 183.33 · Character · 3s4 × 0.2359
- 183.33 · Body · body × 0.1473
- 483.33 · Whoosh · air × 0.2033
- 483.33 · Character · 3s4 × 0.09773
- 483.33 · Impact · crack × 0.1505
- 483.33 · Character · 3s4 × 0.2359
- 483.33 · Body · body × 0.1473
- 783.33 · Whoosh · air × 0.2033
- 783.33 · Character · 3s4 × 0.09773
- 783.33 · Impact · crack × 0.1505
- 783.33 · Character · 3s4 × 0.2359
- 783.33 · Body · body × 0.1473
- 1083.33 · Whoosh · air × 0.2033
- 1083.33 · Character · 3s4 × 0.09773
- 1083.33 · Impact · crack × 0.1505
- 1083.33 · Character · 3s4 × 0.2359
- 1083.33 · Body · body × 0.1473
- 1383.33 · Whoosh · air × 0.2033
- 1383.33 · Character · 3s4 × 0.09773
- 1383.33 · Impact · crack × 0.1505
- 1383.33 · Character · 3s4 × 0.2359
- 1383.33 · Body · body × 0.1473
- 1683.33 · Tail · air × 0.03675

## [Тралалеро](fighter-4.mp3)

### 00 с · 4b1 · Тычок носом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1308
- 16.67 · Whoosh · air × 0.2016
- 16.67 · Character · 4b1 × 0.09696
- 100 · Impact · crack × 0.1776
- 100 · Character · 4b1 × 0.2784
- 100 · Body · body × 0.1724
- 150 · Tail · air × 0.036

### 01 с · 4b2 · Удар хвостом · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Whoosh · air × 0.32
- 116.67 · Impact · crack × 0.3285
- 116.67 · Body · body × 0.3796
- 116.67 · Character · sig3 × 0.3942
- 116.67 · Tail · sig3 × 0.1022

### 02 с · 4b3 · Низкая подсечка · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1368
- 33.33 · Whoosh · air × 0.2135
- 33.33 · Character · 4b3 × 0.1023
- 116.67 · Impact · crack × 0.2035
- 116.67 · Character · 4b3 × 0.319
- 116.67 · Body · body × 0.2087
- 116.67 · Tail · sig3 × 0.088
- 116.67 · Ground · land × 0.1265
- 183.33 · Tail · air × 0.04125

### 03 с · 4b4 · Удар кроссовком · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1419
- 33.33 · Whoosh · air × 0.2237
- 33.33 · Character · 4b4 × 0.107
- 116.67 · Impact · crack × 0.2257
- 116.67 · Character · 4b4 × 0.3538
- 116.67 · Body · body × 0.2421
- 116.67 · Tail · sig3 × 0.0976
- 183.33 · Tail · air × 0.04575

### 04 с · 4s1 · Укус в прыжке · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1555
- 16.67 · Voice · vox3 × 0.17
- 100 · Whoosh · air × 0.2509
- 100 · Character · 4s1 × 0.1193
- 483.33 · Impact · crack × 0.2849
- 483.33 · Character · 4s1 × 0.4466
- 483.33 · Body · body × 0.3413
- 483.33 · Tail · sig3 × 0.1232
- 566.67 · Tail · air × 0.05775

### 07 с · 4s2 · Хвост в стойке · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1657
- 16.67 · Voice · vox3 × 0.17
- 83.33 · Whoosh · air × 0.2713
- 83.33 · Character · 4s2 × 0.1285
- 550 · Impact · crack × 0.3293
- 550 · Character · 4s2 × 0.5162
- 550 · Body · body × 0.4255
- 550 · Tail · sig3 × 0.1424
- 600 · Tail · air × 0.06675

### 10 с · 4s3 · Тройной разворот · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1359
- 166.67 · Whoosh · air × 0.2118
- 166.67 · Character · 4s3 × 0.1016
- 350 · Impact · crack × 0.1658
- 350 · Character · 4s3 × 0.26
- 350 · Body · body × 0.1688
- 466.67 · Whoosh · air × 0.2118
- 466.67 · Character · 4s3 × 0.1016
- 550 · Impact · crack × 0.1658
- 550 · Character · 4s3 × 0.26
- 550 · Body · body × 0.1688
- 666.67 · Whoosh · air × 0.2118
- 666.67 · Character · 4s3 × 0.1016
- 750 · Impact · crack × 0.1658
- 750 · Character · 4s3 × 0.26
- 750 · Body · body × 0.1688
- 816.67 · Tail · air × 0.0405

### 13 с · 4s4 · Двойное сальто · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1478
- 33.33 · Whoosh · air × 0.2356
- 33.33 · Character · 4s4 × 0.1124
- 566.67 · Whoosh · air × 0.2356
- 566.67 · Character · 4s4 × 0.1124
- 833.33 · Impact · crack × 0.2516
- 833.33 · Character · 4s4 × 0.3944
- 833.33 · Body · body × 0.2837
- 833.33 · Tail · sig3 × 0.1088
- 883.33 · Tail · air × 0.051

## [Балерина](fighter-5.mp3)

### 00 с · 5b1 · Пируэт · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1265
- 16.67 · Whoosh · air × 0.1931
- 16.67 · Character · 5b1 × 0.09311
- 83.33 · Impact · crack × 0.1591
- 83.33 · Character · 5b1 × 0.2494
- 83.33 · Body · body × 0.1482
- 216.67 · Tail · air × 0.03225

### 01 с · 5b2 · Гран жете · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1368
- 150 · Whoosh · air × 0.2135
- 150 · Character · 5b2 × 0.1023
- 383.33 · Impact · crack × 0.2035
- 383.33 · Character · 5b2 × 0.319
- 383.33 · Body · body × 0.2087
- 383.33 · Tail · sig4 × 0.088
- 433.33 · Tail · air × 0.04125

### 02 с · 5b3 · Фуэте · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1342
- 183.33 · Whoosh · air × 0.2084
- 183.33 · Character · 5b3 × 0.1
- 500 · Impact · crack × 0.1924
- 500 · Character · 5b3 × 0.3016
- 500 · Body · body × 0.1928
- 533.33 · Tail · air × 0.039

### 03 с · 5b4 · Реверанс · IMPLEMENTED

- 16.67 · Anticipation · step × 0.141
- 316.67 · Whoosh · air × 0.222
- 316.67 · Character · 5b4 × 0.1062
- 466.67 · Impact · crack × 0.222
- 466.67 · Character · 5b4 × 0.348
- 466.67 · Body · body × 0.2364
- 466.67 · Tail · sig4 × 0.096
- 483.33 · Tail · air × 0.045

### 04 с · 5s1 · Три гран жете · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1384
- 166.67 · Whoosh · air × 0.2169
- 166.67 · Character · 5s1 × 0.1039
- 366.67 · Impact · crack × 0.175
- 366.67 · Character · 5s1 × 0.2744
- 366.67 · Body · body × 0.1823
- 733.33 · Whoosh · air × 0.2169
- 733.33 · Character · 5s1 × 0.1039
- 900 · Impact · crack × 0.175
- 900 · Character · 5s1 × 0.2744
- 900 · Body · body × 0.1823
- 1250 · Whoosh · air × 0.2169
- 1250 · Character · 5s1 × 0.1039
- 1416.67 · Impact · crack × 0.175
- 1416.67 · Character · 5s1 × 0.2744
- 1416.67 · Body · body × 0.1823
- 1483.33 · Tail · air × 0.04275

### 07 с · 5s2 · Прыжок с ударом чашкой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1648
- 16.67 · Voice · vox4 × 0.17
- 200 · Whoosh · air × 0.2696
- 200 · Character · 5s2 × 0.1278
- 383.33 · Impact · crack × 0.3256
- 383.33 · Character · 5s2 × 0.5104
- 383.33 · Body · body × 0.4182
- 383.33 · Tail · sig4 × 0.1408
- 433.33 · Tail · air × 0.066

### 10 с · 5s3 · Танец бабочек · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1401
- 383.33 · Whoosh · air × 0.2203
- 383.33 · Character · 5s3 × 0.1054
- 383.33 · Tail · sig4 × 0.04425
- 400 · Impact · crack × 0.2183
- 400 · Character · 5s3 × 0.3422
- 400 · Body · body × 0.2307
- 400 · Tail · sig4 × 0.0944

### 13 с · 5s4 · Пять оборотов с ударом прямой ногой · REFERENCE

- 16.67 · Anticipation · step × 0.126
- 16.67 · Voice · vox4 × 0.23
- 233.33 · Whoosh · air × 0.224
- 233.33 · Character · sig4 × 0.098
- 566.67 · Impact · crack × 0.1512
- 566.67 · Body · body × 0.1747
- 566.67 · Character · sig4 × 0.1814
- 566.67 · Tail · sig4 × 0.04704
- 683.33 · Whoosh · air × 0.224
- 683.33 · Character · sig4 × 0.098
- 816.67 · Impact · crack × 0.1512
- 816.67 · Body · body × 0.1747
- 816.67 · Character · sig4 × 0.1814
- 816.67 · Tail · sig4 × 0.04704
- 950 · Whoosh · air × 0.224
- 950 · Character · sig4 × 0.098
- 1083.33 · Impact · crack × 0.1512
- 1083.33 · Body · body × 0.1747
- 1083.33 · Character · sig4 × 0.1814
- 1083.33 · Tail · sig4 × 0.04704
- 1200 · Whoosh · air × 0.224
- 1200 · Character · sig4 × 0.098
- 1350 · Impact · crack × 0.1512
- 1350 · Body · body × 0.1747
- 1350 · Character · sig4 × 0.1814
- 1350 · Tail · sig4 × 0.04704
- 1466.67 · Whoosh · air × 0.224
- 1466.67 · Character · sig4 × 0.098
- 1600 · Impact · crack × 0.1512
- 1600 · Body · body × 0.1747
- 1600 · Character · sig4 × 0.1814
- 1600 · Tail · sig4 × 0.04704

## [Лирили](fighter-6.mp3)

### 00 с · 6b1 · Тычок хоботом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1333
- 16.67 · Whoosh · air × 0.2067
- 16.67 · Character · 6b1 × 0.09927
- 116.67 · Impact · crack × 0.1887
- 116.67 · Character · 6b1 × 0.2958
- 116.67 · Body · body × 0.1876
- 166.67 · Tail · air × 0.03825

### 01 с · 6b2 · Подбив бивнями · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1393
- 33.33 · Whoosh · air × 0.2186
- 33.33 · Character · 6b2 × 0.1047
- 133.33 · Impact · crack × 0.2146
- 133.33 · Character · 6b2 × 0.3364
- 133.33 · Body · body × 0.2252
- 133.33 · Tail · sig5 × 0.0928
- 200 · Tail · air × 0.0435

### 02 с · 6b3 · Подсечка сандалией · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1401
- 33.33 · Whoosh · air × 0.2203
- 33.33 · Character · 6b3 × 0.1054
- 116.67 · Impact · crack × 0.2183
- 116.67 · Character · 6b3 × 0.3422
- 116.67 · Body · body × 0.2307
- 116.67 · Tail · sig5 × 0.0944
- 116.67 · Ground · land × 0.1357
- 183.33 · Tail · air × 0.04425

### 03 с · 6b4 · Толчок корпусом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1478
- 33.33 · Whoosh · air × 0.2356
- 33.33 · Character · 6b4 × 0.1124
- 133.33 · Impact · crack × 0.2516
- 133.33 · Character · 6b4 × 0.3944
- 133.33 · Body · body × 0.2837
- 133.33 · Tail · sig5 × 0.1088
- 200 · Tail · air × 0.051

### 04 с · 6s1 · Бросок колючки · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1512
- 16.67 · Voice · vox5 × 0.17
- 650 · Whoosh · air × 0.2424
- 650 · Character · 6s1 × 0.1154
- 950 · Impact · crack × 0.2664
- 950 · Character · 6s1 × 0.4176
- 950 · Body · body × 0.3087
- 950 · Tail · sig5 × 0.1152
- 1000 · Tail · air × 0.054

### 07 с · 6s2 · Скользящая подсечка · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1673
- 16.67 · Voice · vox5 × 0.17
- 283.33 · Whoosh · air × 0.2747
- 283.33 · Character · 6s2 × 0.1301
- 650 · Impact · crack × 0.3367
- 650 · Character · 6s2 × 0.5278
- 650 · Body · body × 0.4403
- 650 · Tail · sig5 × 0.1456
- 650 · Ground · land × 0.2093

### 10 с · 6s3 · Падение на бок · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox5 × 0.23
- 316.67 · Impact · crack × 0.495
- 316.67 · Body · body × 0.572
- 316.67 · Character · sig5 × 0.594
- 316.67 · Tail · sig5 × 0.154
- 316.67 · Ground · land × 0.32
- 333.33 · Whoosh · air × 0.32

### 13 с · 6s4 · Цветение кактуса · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1572
- 16.67 · Voice · vox5 × 0.17
- 183.33 · Whoosh · air × 0.2543
- 183.33 · Character · 6s4 × 0.1208
- 416.67 · Tail · air × 0.05925
- 566.67 · Impact · crack × 0.2923
- 566.67 · Character · 6s4 × 0.4582
- 566.67 · Body · body × 0.3548
- 566.67 · Tail · sig5 × 0.1264

## [Триппи](fighter-7.mp3)

### 00 с · 7b1 · Хлёст хвостом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1333
- 50 · Whoosh · air × 0.2067
- 50 · Character · 7b1 × 0.09927
- 233.33 · Impact · crack × 0.1887
- 233.33 · Character · 7b1 × 0.2958
- 233.33 · Body · body × 0.1876
- 333.33 · Tail · air × 0.03825

### 01 с · 7b2 · Таран · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1419
- 33.33 · Whoosh · air × 0.2237
- 33.33 · Character · 7b2 × 0.107
- 150 · Impact · crack × 0.2257
- 150 · Character · 7b2 × 0.3538
- 150 · Body · body × 0.2421
- 150 · Tail · sig6 × 0.0976
- 200 · Tail · air × 0.04575

### 02 с · 7b3 · Удар когтями · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1342
- 66.67 · Whoosh · air × 0.2084
- 66.67 · Character · 7b3 × 0.1
- 166.67 · Impact · crack × 0.1924
- 166.67 · Character · 7b3 × 0.3016
- 166.67 · Body · body × 0.1928
- 233.33 · Tail · air × 0.039

### 03 с · 7b4 · Толчок брюхом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1444
- 66.67 · Whoosh · air × 0.2288
- 66.67 · Character · 7b4 × 0.1093
- 183.33 · Impact · crack × 0.2368
- 183.33 · Character · 7b4 × 0.3712
- 183.33 · Body · body × 0.2596
- 183.33 · Tail · sig6 × 0.1024
- 250 · Tail · air × 0.048

### 04 с · 7s1 · Пузырь · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1503
- 16.67 · Voice · vox6 × 0.17
- 583.33 · Whoosh · air × 0.2407
- 583.33 · Character · 7s1 × 0.1147
- 583.33 · Tail · sig6 × 0.05325
- 616.67 · Impact · crack × 0.2627
- 616.67 · Character · 7s1 × 0.4118
- 616.67 · Body · body × 0.3024
- 616.67 · Tail · sig6 × 0.1136

### 07 с · 7s2 · Удар правой лапой и хвостом · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1376
- 100 · Whoosh · air × 0.2152
- 100 · Character · 7s2 × 0.1031
- 433.33 · Impact · crack × 0.172
- 433.33 · Character · 7s2 × 0.2696
- 433.33 · Body · body × 0.1777
- 483.33 · Whoosh · air × 0.2152
- 483.33 · Character · 7s2 × 0.1031
- 650 · Impact · crack × 0.172
- 650 · Character · 7s2 × 0.2696
- 650 · Body · body × 0.1777
- 733.33 · Tail · air × 0.042

### 10 с · 7s3 · Плавучий бросок · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox6 × 0.23
- 183.33 · Whoosh · air × 0.32
- 583.33 · Impact · crack × 0.396
- 583.33 · Body · body × 0.4576
- 583.33 · Character · sig6 × 0.4752
- 583.33 · Tail · sig6 × 0.1232
- 583.33 · Ground · land × 0.32
- 683.33 · Whoosh · air × 0.32
- 833.33 · Impact · crack × 0.396
- 833.33 · Body · body × 0.4576
- 833.33 · Character · sig6 × 0.4752
- 833.33 · Tail · sig6 × 0.1232
- 833.33 · Ground · land × 0.32

### 13 с · 7s4 · Прыжок с хвоста · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1342
- 383.33 · Whoosh · air × 0.2084
- 383.33 · Character · 7s4 × 0.1
- 716.67 · Impact · crack × 0.1597
- 716.67 · Character · 7s4 × 0.2503
- 716.67 · Body · body × 0.16
- 866.67 · Whoosh · air × 0.2084
- 866.67 · Character · 7s4 × 0.1
- 966.67 · Impact · crack × 0.1597
- 966.67 · Character · 7s4 × 0.2503
- 966.67 · Body · body × 0.16
- 1016.67 · Whoosh · air × 0.2084
- 1016.67 · Character · 7s4 × 0.1
- 1133.33 · Impact · crack × 0.1597
- 1133.33 · Character · 7s4 × 0.2503
- 1133.33 · Body · body × 0.16
- 1183.33 · Tail · air × 0.039

## [Патапим](fighter-8.mp3)

### 00 с · 8b1 · Тычок веткой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1257
- 50 · Whoosh · air × 0.1914
- 50 · Character · 8b1 × 0.09234
- 150 · Impact · crack × 0.1554
- 150 · Character · 8b1 × 0.2436
- 150 · Body · body × 0.1436
- 200 · Tail · air × 0.0315

### 01 с · 8b2 · Удар снизу · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1376
- 50 · Whoosh · air × 0.2152
- 50 · Character · 8b2 × 0.1031
- 183.33 · Impact · crack × 0.2072
- 183.33 · Character · 8b2 × 0.3248
- 183.33 · Body · body × 0.2141
- 183.33 · Tail · sig7 × 0.0896
- 250 · Tail · air × 0.042

### 02 с · 8b3 · Низкая подсечка · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1393
- 66.67 · Whoosh · air × 0.2186
- 66.67 · Character · 8b3 × 0.1047
- 216.67 · Impact · crack × 0.2146
- 216.67 · Character · 8b3 × 0.3364
- 216.67 · Body · body × 0.2252
- 216.67 · Tail · sig7 × 0.0928
- 216.67 · Ground · land × 0.1334
- 266.67 · Tail · air × 0.0435

### 03 с · 8b4 · Толчок стопой · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1427
- 100 · Whoosh · air × 0.2254
- 100 · Character · 8b4 × 0.1077
- 233.33 · Impact · crack × 0.2294
- 233.33 · Character · 8b4 × 0.3596
- 233.33 · Body · body × 0.2479
- 233.33 · Tail · sig7 × 0.0992
- 300 · Tail · air × 0.0465

### 04 с · 8s1 · Тройной топот · IMPLEMENTED

- 16.67 · Anticipation · step × 0.141
- 383.33 · Whoosh · air × 0.222
- 383.33 · Character · 8s1 × 0.1062
- 683.33 · Impact · crack × 0.1843
- 683.33 · Character · 8s1 × 0.2888
- 683.33 · Body · body × 0.1962
- 683.33 · Ground · land × 0.1145
- 916.67 · Whoosh · air × 0.222
- 916.67 · Character · 8s1 × 0.1062
- 1033.33 · Impact · crack × 0.1843
- 1033.33 · Character · 8s1 × 0.2888
- 1033.33 · Body · body × 0.1962
- 1033.33 · Ground · land × 0.1145
- 1250 · Whoosh · air × 0.222
- 1250 · Character · 8s1 × 0.1062
- 1383.33 · Tail · air × 0.045

### 07 с · 8s2 · Лиственные хлысты · REFERENCE

- 16.67 · Anticipation · step × 0.18
- 16.67 · Voice · vox7 × 0.23
- 133.33 · Whoosh · air × 0.224
- 133.33 · Character · sig7 × 0.098
- 433.33 · Impact · crack × 0.414
- 433.33 · Body · body × 0.4784
- 433.33 · Character · sig7 × 0.4968
- 433.33 · Tail · sig7 × 0.1288

### 10 с · 8s3 · Удар с лианы · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1639
- 16.67 · Voice · vox7 × 0.17
- 300 · Whoosh · air × 0.2679
- 300 · Character · 8s3 × 0.127
- 650 · Impact · crack × 0.3219
- 650 · Character · 8s3 × 0.5046
- 650 · Body · body × 0.4109
- 650 · Tail · sig7 × 0.1392
- 800 · Tail · air × 0.06525

### 13 с · 8s4 · Корневые путы · IMPLEMENTED

- 16.67 · Anticipation · step × 0.1555
- 16.67 · Voice · vox7 × 0.17
- 283.33 · Whoosh · air × 0.2509
- 283.33 · Character · 8s4 × 0.1193
- 416.67 · Tail · air × 0.05775
- 650 · Impact · crack × 0.2849
- 650 · Character · 8s4 × 0.4466
- 650 · Body · body × 0.3413
- 650 · Tail · sig7 × 0.1232
- 650 · Ground · land × 0.1771
