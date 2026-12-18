import json,tarfile,re,pathlib
def load(name): return json.loads(pathlib.Path(name).read_text(encoding='utf-8-sig'))
chars={c['char'] for c in load('characters.json')}|{c['char'] for l in load('textbook.json')+load('lower.json') for c in l['cards']}
root=pathlib.Path('public/strokes')
root.mkdir(exist_ok=True)
data=tarfile.open('hanzi-writer-data-2.0.1.tgz')
names=tarfile.open('cnchar-order-3.2.6.tgz')
(root/'ARPHICPL.TXT').write_bytes(data.extractfile('package/ARPHICPL.TXT').read())
(root/'cnchar-license.txt').write_bytes(names.extractfile('package/LICENSE').read())
s=names.extractfile('package/cnchar.order.min.js').read().decode()
orders,table=[json.loads(t) for t in re.findall(r"JSON.parse\('(.*?)'\)",s) if '一' in t]
print({k:v['name'] for k,v in table.items()})
for char in sorted(chars):

 d=json.load(data.extractfile('package/'+char+'.json'))
 labels=[table[i]['name'] for i in orders.get(char,'')]
 if len(labels)!=len(d['strokes']):print(char,len(labels),len(d['strokes']))
 assert len(labels)==len(d['strokes'])==len(d['medians'])
 for i,n in enumerate(labels):
  if n=='竖折撇|竖折折': labels[i]='竖折撇'
  elif n=='点2': labels[i]='点'
  elif n=='横撇|横钩':
   labels[i]='横钩' if char in '今你写它宝家常歌空读院雪' or (char in '学字皮' and i<{'字':3,'学':5,'皮':3}[char]) else '横撇'
  elif n=='横折折折钩|横撇弯钩': labels[i]='横撇弯钩' if char=='院' else '横折折折钩'
  elif n=='斜钩|卧钩': labels[i]='卧钩' if char=='心' else '斜钩'
  elif n=='横折折|横折弯': labels[i]='横折弯'
 d['names']=labels
 (root/(char+'.json')).write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
names={c:load(root/(c+'.json'))['names'] for c in sorted(chars)}
pathlib.Path('strokeNames.json').write_text(json.dumps(names,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print(len(chars))
