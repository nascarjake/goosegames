from pathlib import Path
from PIL import Image,ImageDraw
import json,re,shutil
base=Path('/tmp/spawn-box-faces-20261210')
raw=base/'raw'
faces=base/'faces'
faces.mkdir(exist_ok=True)
data=json.loads((base/'originals.json').read_text())
manifest={}
for slug,d in data.items():
 if d.get('error'):continue
 s=(raw/(slug+'.html')).read_text().replace(r'\"','"')
 title=d['title'].removesuffix(' on Spawn')
 description=re.sub(r' \d[\d,]* versions? over [^.]+\.$','',d['description'])
 matches=re.findall(r'"description"\s*:\s*("(?:[^"\\]|\\.)*")',s)
 for match in matches:
  try:
   candidate=json.loads(match)
   if candidate and description.startswith(candidate[:50]):description=candidate;break
  except ValueError:pass
 genre=re.search(r'"genre_tags"\s*:\s*(\[[^\]]*\])',s)
 im=Image.open(raw/(slug+'-wrap.webp')).convert('RGB')
 b=Image.open(raw/(slug+'-back.webp'))
 assert im.size==(1024,1536) and b.size==(780,1170),(slug,im.size,b.size)
 pix=im.load(); fold=max(range(94,116),key=lambda x:sum(sum(abs(a-b) for a,b in zip(pix[x-1,y],pix[x,y])) for y in range(im.height)))
 # Keep every pixel of both panels and preserve actual illustration proportions.
 front=faces/(slug+'-front.webp')
 spine=faces/(slug+'-spine.webp')
 back=faces/(slug+'-back.webp')
 im.crop((fold,0,im.width,im.height)).save(front,'WEBP',quality=92,method=6)
 im.crop((0,0,fold,im.height)).save(spine,'WEBP',quality=94,method=6)
 shutil.copyfile(raw/(slug+'-back.webp'),back)
 manifest[slug]={'url':d['url'],'title':title,'description':description,'genres':json.loads(genre.group(1)) if genre else [],
                 'front':str(front.relative_to(base)), 'spine':str(spine.relative_to(base)),'back':str(back.relative_to(base)),
                 'foldX':fold,'width':im.width,'height':im.height,'sourceWrap':d['custom_thumbnail_url'],'sourceBack':d['back_art_url']}
manifest['im-tired']=manifest['i-m-tired']
manifest['prime-time-tower-tv-tycoon']=manifest['prime-time-tower']
(base/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
sheet=Image.new('RGB',(4*235,4*285),(20,22,35)); draw=ImageDraw.Draw(sheet)
for i,slug in enumerate(data):
 if slug not in manifest: continue
 x=i%4*235;y=i//4*285
 v=manifest[slug]
 draw.text((x+2,y+1),v['title'],fill='white')
 for n,side in enumerate(('spine','front','back')):
  im=Image.open(base/v[side]); im.thumbnail((19 if n==0 else 96,245))
  sheet.paste(im,(x+(0,19,116)[n],y+21))
sheet.save(base/'contact.png')
print(len(data),'source listings',len(manifest),'keys',sum(f.stat().st_size for f in faces.iterdir()),'bytes')
