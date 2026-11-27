from collections import Counter, defaultdict
from pathlib import Path
import csv
import io
import json
import re
import sys
import zipfile

archive, target = sys.argv[1:]
root = Path(target) / 'data'
for folder in ('dictionary','relations','details'):
    (root / folder).mkdir(parents=True, exist_ok=True)
z = zipfile.ZipFile(archive)
prefix = 'wordlink-main/'
names = z.namelist()
word_pattern = re.compile(r"^[a-z][a-z'-]*(?: [a-z][a-z'-]*)*$")
def key(value):
    return ' '.join(value.lower().replace('’',"'").split())
def valid(word):
    return len(word) <= 60 and bool(word_pattern.fullmatch(word))
def bucket(word):
    return ''.join(re.findall('[a-z]', word))[:2].ljust(2,'_')
def json_file(path, data):
    (root / path).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def rows(path, headers=True):
    with z.open(prefix + path) as raw, io.TextIOWrapper(raw,encoding='utf-8-sig',errors='replace',newline='') as text:
        yield from (csv.DictReader(text) if headers else csv.reader(text))
def meaning(text):
    text=text.replace('\\n','\n').strip()
    return text

lexicon={}
for pos,columns in enumerate(rows('data/ecdict_extracted.csv',False)):
    if pos==0 or len(columns)<3: continue
    word=key(columns[0])
    if not valid(word) or not columns[2].strip(): continue
    lexicon.setdefault(word,[meaning(columns[2])[:1600],columns[1].strip()[:100],columns[4][:550] if len(columns)>4 else ''])

books=[]
catalog={}
for file in sorted(names):
    if not file.startswith(prefix+'data/word_library/') or not file.endswith('.csv'): continue
    title=Path(file).stem
    if title.endswith('\u4e71\u5e8f'):
        continue
    title=re.sub(r'^\d+-','',title).removesuffix('-\u987a\u5e8f')
    if '/EAP/' in file: title='EAP '+title
    collected={}
    for position,columns in enumerate(rows(file[len(prefix):],False)):
        if position==0 or len(columns)<2: continue
        word=key(columns[1])
        if not valid(word): continue
        if len(columns)>2 and word not in lexicon and columns[2].strip():
            lexicon[word]=[meaning(columns[2])[:1600],'','']
        collected[word]=True
        if word in lexicon: catalog[word]=[lexicon[word][0].split('\n')[0][:150],lexicon[word][1]]
    if collected: books.append({'id':'outline-'+str(len(books)+1),'name':title,'words':list(collected)})

edges=defaultdict(set)
relation_kinds={'inflection':'family','derivative':'family','near_synonym':'near','spelling_similar':'similar'}
def add_edge(kind, left, right):
    a,b=key(left),key(right)
    if a==b or not valid(a) or not valid(b): return
    edges[a].add((kind,b))
    edges[b].add((kind,a))
for row in rows('data/word_relation_edges.csv'):
    kind=relation_kinds.get(row['relation_type'])
    if kind: add_edge(kind,row['word'],row['target'])
for row in rows('data/word_fission_data.csv'):
    if row.get('word') and row.get('synonym'): add_edge('synonym',row['word'],row['synonym'])

details=defaultdict(dict)
warnings=Counter()
for name in names:
    if not name.startswith(prefix+'data/word_chinese/') or not name.endswith('.json'): continue
    try:
        record=json.loads(z.read(name))
        word=key(record.get('word') or '')
        if not valid(word): continue
        defs=[[str(item.get(part) or '')[:600] for part in ('pos','explanation_en','explanation_cn','example_en','example_cn')]
            for item in (record.get('definitions') or [])[:6] if isinstance(item,dict)]
        comparisons=[[key(item.get('word_to_compare') or ''),str(item.get('analysis') or '')[:650]]
            for item in (record.get('comparison') or [])[:6] if isinstance(item,dict)]
        forms=[[k,str(v)[:75]] for k,v in (record.get('forms') or {}).items()] if isinstance(record.get('forms'),dict) else []
        concise=str(record.get('concise_definition') or '')[:240]
        if word not in lexicon and concise: lexicon[word]=[concise,'','']
        if word in lexicon and (defs or comparisons or forms):
            details[bucket(word)][word]=[defs,comparisons,forms]
    except (AttributeError,TypeError,UnicodeError,ValueError):
        warnings['invalid_detail']+=1
for book in books:
    book['words']=[word for word in book['words'] if word in lexicon]
    for word in book['words']:
        catalog[word]=[lexicon[word][0].split('\n')[0][:150],lexicon[word][1]]

dict_buckets=defaultdict(dict)
for word,record in sorted(lexicon.items()): dict_buckets[bucket(word)][word]=record
rel_buckets=defaultdict(dict)
for word,links in edges.items(): rel_buckets[bucket(word)][word]=sorted(links)
for name,batches in [('dictionary',dict_buckets),('relations',rel_buckets),('details',details)]:
    for index,data in batches.items(): json_file(f'{name}/{index}.json',data)
summary={'words':len(lexicon),'relations':sum(map(len,edges.values()))//2,'books':len(books),'details':sum(map(len,details.values())),
    'buckets':{name:sorted(rows) for name,rows in [('dictionary',dict_buckets),('relations',rel_buckets),('details',details)]}}
json_file('relation-coverage.json',sorted(word for word in edges if word not in lexicon))
json_file('catalogue.json',{'summary':summary,'books':books,'words':catalog})
print(json.dumps({'words':summary['words'],'relations':summary['relations'],'books':[(b['id'],len(b['words'])) for b in books],
    'details':summary['details'],'warnings':warnings},ensure_ascii=True))
