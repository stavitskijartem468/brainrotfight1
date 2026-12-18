"""Publish paired counts, separating incomplete rounds and invalid placements."""
from pathlib import Path
import json,os,collections,csv
os.chdir(Path(__file__).resolve().parent)
all_rows=[v for line in Path('rounds.ndjson').read_text().splitlines() for v in json.loads(line)]
groups=collections.defaultdict(list)
invalid=[]
for row in all_rows:
    a,b,r,sa,sb,g,side,seed,h0,h1,ticks,winner,*error=row
    if error:invalid.append(row)
    groups[a,b].append(None if winner not in (0,1) else winner^(r%2))
with open('matchups.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['A','B','rounds','winsA','winsB','excluded','winPctA','screen'])
    for (a,b),rows in sorted(groups.items()):
        u=rows.count(0);v=rows.count(1)
        p=100*u/(u+v) if u+v else None
        screen='insufficient'
        if u+v>=950:
            d=abs(p-50)
            screen='48–52' if d<=2 else '45–55' if d<=5 else '40–60' if d<=10 else '35–65' if d<=15 else 'outside 35–65'
        w.writerow([a+1,b+1,len(rows),u,v,rows.count(None),round(p,2) if p!=None else '',screen])
Path('invalid.json').write_text(json.dumps(invalid,indent=1))
print('rounds',len(all_rows),'errors',len(invalid))
names=['Капибара','Крокодило','Сахур','Акула','Балерина','Слон','Триппи','Патапим']
def rate(rows,win):
    valid=[r for r in rows if r[11] in (0,1)]
    count=sum(win(r) for r in valid)
    return (str(round(100*count/len(valid),2))+'%' if valid else '—')+f' ({count}/{len(valid)})'
def slot(r,i):
    return int(r[r[2]%2]!=i)
def slots(rows):
    return rate(rows,lambda r:r[11]==0)
with open('tournament.md','w') as f:
    def line(s=''):print(s,file=f)
    line('# Автоматические бои')
    line()
    line(f'Проверено {len(all_rows)} раундов. Ошибок размещения броска — {len(invalid)}. Без решения по времени — {sum(r[11]==None and len(r)==12 for r in all_rows)}. Двойной нокаут — {sum(r[11]==2 for r in all_rows)}.')
    line()
    line(f'Победы первого слота — {slots(all_rows)}. При старте первого слота слева — {slots([r for r in all_rows if r[6]==1])}, справа — {slots([r for r in all_rows if r[6]==-1])}.')
    line()
    line('При перестановке слотов меняются очерёдность обработки и распределение общей случайной последовательности между ботами. Для изоляции причин потребуется повтор с фиксированными командами для каждого бойца. Сравнение ниже показывает чувствительность к условиям эксперимента.')
    line()
    line('| Боец | Слот 1 | Слот 2 | Один стиль у обоих | Разные стили |')
    line('|---|---:|---:|---:|---:|')
    for i,name in enumerate(names):
        rows=[r for r in all_rows if i in r[:2]]
        tests=[lambda r:slot(r,i)==0,lambda r:slot(r,i)==1,lambda r:r[3]==r[4],lambda r:r[3]!=r[4]]
        line('| '+name+' | '+' | '.join(rate([r for r in rows if keep(r)],lambda r:r[11]==slot(r,i)) for keep in tests)+' |')
    line()
    line('## Пары для перепроверки')
    line()
    line('В таблице сохранён порядок номеров персонажей. Проценты указаны для побед первого названного бойца в решённых раундах. Сопоставьте общий показатель с парой одинаковых стратегий и обеими позициями в очереди симуляции.')
    line()
    line('| Пара | Все | Один стиль | Слот 1 | Слот 2 |')
    line('|---|---:|---:|---:|---:|')
    for a,b in groups:
        rows=[r for r in all_rows if r[:2]==[a,b]]
        tests=[lambda r:True,lambda r:r[3]==r[4],lambda r:slot(r,a)==0,lambda r:slot(r,a)==1]
        line('| '+names[a]+' / '+names[b]+' | '+' | '.join(rate([r for r in rows if keep(r)],lambda r:r[11]==slot(r,a)) for keep in tests)+' |')
    line()
    line('Повторы стратегий, общий генератор команд, ограничения времени и исключённые ошибки бросков влияют на результаты. Для переноса на PvP нужны отдельные данные реальных матчей при сопоставимом навыке.')
