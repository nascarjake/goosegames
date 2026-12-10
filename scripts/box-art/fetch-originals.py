import re,subprocess,json,concurrent.futures,html
from pathlib import Path
from PIL import Image
base=Path('/tmp/spawn-box-faces-20261210')
def fetch(url):return subprocess.check_output(['curl','-fLs','--retry','1','--max-time','28',url])
origin='https://www.spawn.co'
owner='/@theflying314'
(initial:=base/'raw').mkdir(parents=True,exist_ok=True)
def process(slug):
 try:
  b=fetch(origin+owner+'/'+slug)
  (initial/(slug+'.html')).write_bytes(b);s=b.decode(); m={a:html.unescape(z) for a,z in re.findall('<meta property="(og:[^"]+)" content="([^"]*)"',s)}
  if not m.get('og:url'): return slug,{'error':'Missing own page metadata'}
  p=s.replace(r'\"','"')
  info={'url':m['og:url'],'title':re.sub(r' \| Spawn$','',m.get('og:title','')),'description':m.get('og:description','')}
  for key in ['custom_thumbnail_url','front_print','back_art_url','inside_spread_url','name','display_name','game_description']:
   q=re.search(r'"'+key+r'"\s*:\s*("(?:[^"\\]|\\.)*"|null|\{.{0,150}?\})',p)
   if q:
    try: info[key]=json.loads(q.group(1))
    except ValueError: info[key+'_raw']=q.group(1)
  if info.get('title','').startswith('Play '):info['title']=info['title'][5:]
  for key,out in [('custom_thumbnail_url','wrap'),('back_art_url','back')]:
   if info.get(key):
    f=initial/(slug+'-'+out+'.webp');f.write_bytes(fetch(info[key]))
    im=Image.open(f); info[out+'_size']=im.size
    im.thumbnail((460,460));im.save(initial/(slug+'-'+out+'-thumb.png'))
  return slug,info
 except Exception as e: return slug,{'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 def req(path,file):
  try: return (initial/file).write_bytes(fetch(path))
  except Exception as e: print(path,e)
 res=pool.submit(req,origin+owner,'profile.html')
 cat=pool.submit(req,'https://jakedoesdev.com/api/games','catalog.json')
 slugs=['core-breach','reversi-retreat','spawn-garage','orbital-smash','bridge-builder','i-m-tired','daho','land-ho','prime-time-tower','spawn-flight-simulator','butter-up','dance-dance-spawn','go-garden','glitter-doll-studio','spawn-garage-2']
 data=dict(pool.map(process,slugs))
(base/'originals.json').write_text(json.dumps(data,indent=2))
for k,v in data.items():print(k,v)
