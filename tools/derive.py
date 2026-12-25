#!/usr/bin/env python3
"""data/events-2026.json の tour (公演・ツアー名) と slot (公演回) を付け直す。

イベントを追加・修正したあとに実行する:  python3 tools/derive.py   (-v で全公演を表示)

- tour はタイトルの末尾から「大阪公演」「Day1」「昼公演」「第2部」などを取り除いたもの
- slot は同じ公演・同じ日の中での順番 (昼・1部 = 1、夜・2部 = 2 …)
- タイトルからうまく決まらないものは tools/overrides.json (id → {tour, slot}) で上書きする
- 最後に id の重複と、(tour, 日付, slot, 会場) が同じになる公演がないかを確かめる (あれば終了コード 1)
"""
import json, re, collections, sys, pathlib
TOOLS=pathlib.Path(__file__).resolve().parent
P=TOOLS.parent/'data'/'events-2026.json'
OVERRIDES=TOOLS/'overrides.json'
doc=json.load(open(P,encoding='utf-8')); evs=doc['events']
TAILS=[r'\s*(Day|DAY)\.?\s?\d$', r'\s*\d日目$', r'\s*(昼|夜)(公演|の部)$', r'\s*第?[\d一二三四](部|回目)$', r'\s*第\d回公演$',
       r'\s*\d(st|nd|rd|th)[ .]?(STAGE|Stage|show)$', r'\s*\d{1,2}:\d{2}(公演|回)?$', r'\s*本番[①-⑳]?$', r'\s*[①-⑳](公演)?$', r'\s*第[一二三四]場$', r'\s*前夜祭SP$', r'\s*(初日|千秋楽)$', r'\s*\d+月\d+日公演$',
       r'\s*[一-龥ァ-ヶー]{2,7}公演$', r'\s*(Bloom Garden Party|Bloom|Garden|Party) Stage$', r'\s*(BAND|SOLO) side$',
       r'\s*(Yokohama|Nara|Osaka|Tokyo) (Live|Talk)$', r'\s(東京|大阪|名古屋|埼玉|池袋|六本木)$']
def base(t):
    while True:
        for pat in TAILS:
            n=re.sub(pat,'',t)
            if n!=t: t=n; break
        else: return t.strip()
def token(t):
    # (種別, 値): explicit=そのまま公演回に使う / seq=同じ日の中で順番を付ける
    m=re.search(r'(昼|夜)(公演|の部)',t)
    if m: return ('explicit', 1 if m.group(1)=='昼' else 2)
    k=re.search(r'第?([一二三四])(部|回目)',t)
    if k: return ('explicit', '一二三四'.index(k.group(1))+1)
    m=re.search(r'第?(\d)(部|回目)(?!公演)',t) or re.search(r'(\d)(st|nd|rd|th)[ .]?(STAGE|Stage|show)',t)
    if m: return ('explicit', int(m.group(1)))
    m=re.search(r'第(\d)回公演',t)
    if m: return ('seq', int(m.group(1)))
    m=re.search(r'(\d{1,2}):(\d{2})(公演|回)?$',t)
    if m: return ('seq', int(m.group(1))*60+int(m.group(2)))
    m=re.search(r'([①-⑳])',t)
    if m: return ('seq', ord(m.group(1))-0x245f)
    m=re.search(r'第([一二三四])場',t)
    if m: return ('explicit', '一二三四'.index(m.group(1))+1)
    return (None, 0)
for e in evs:
    e.pop('tour',None); e.pop('slot',None)
    e['tour']=base(e['title'])
byday=collections.defaultdict(list)
for e in evs: byday[(e['tour'],e['date'])].append(e)
for (tour,date),lst in byday.items():
    toks=[token(e['title']) for e in lst]
    if all(k=='explicit' for k,_ in toks):
        for e,(k,v) in zip(lst,toks): e['slot']=v
    elif len(lst)>1:
        order=sorted(range(len(lst)), key=lambda i:(toks[i][1], lst[i]['title']))
        for n,i in enumerate(order,1): lst[i]['slot']=n
# 手動・LL-Fans 由来の上書き (公演名と公演回)
if OVERRIDES.exists():
    OV=json.load(open(OVERRIDES,encoding='utf-8'))
    for e in evs:
        o=OV.get(e['id'])
        if not o: continue
        e['tour']=o['tour']
        if o.get('slot'): e['slot']=o['slot']
        else: e.pop('slot',None)
KEYS=['id','date','title','series','kind','venue','pref','cast','tour','slot']
with open(P,'w',encoding='utf-8') as f:
    f.write('{\n  "year": %d,\n  "note": %s,\n  "events": [\n' % (doc['year'], json.dumps(doc['note'],ensure_ascii=False)))
    f.write(',\n'.join('    '+json.dumps({k:e[k] for k in KEYS if k in e},ensure_ascii=False) for e in evs))
    f.write('\n  ]\n}\n')
tours=collections.defaultdict(list)
for e in evs: tours[e['tour']].append(e)
print(len(evs),'events',len(tours),'tours')
if '-v' in sys.argv:
    for t,lst in tours.items():
        print(f'[{len(lst)}] {t}')
        for e in lst: print('      ',e['date'][5:],e.get('slot','-'),'|',e['title'][len(t):].strip() or '(同名)')
# 検証: id の重複と、絞り込みで区別できない公演
ids=collections.Counter(e['id'] for e in evs)
dup_ids=[i for i,n in ids.items() if n>1]
keys=collections.defaultdict(list)
for e in evs: keys[(e['tour'],e['date'],e.get('slot',''),e['venue'])].append(e['id'])
same=[v for v in keys.values() if len(v)>1]
if dup_ids: print('id が重複:',dup_ids)
if same: print('公演名・日付・公演回・会場が同じ:',same)
sys.exit(1 if dup_ids or same else 0)
