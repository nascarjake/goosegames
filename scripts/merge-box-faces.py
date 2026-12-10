from pathlib import Path
from PIL import Image
import json, sys, shutil
root,official=map(Path,sys.argv[1:3]); out=root/'public/arcade/box-art'
b=json.loads((root/'generated-boxes.json').read_text())
meta=json.loads((official/'originals.json').read_text())
# Index order is independent of names: these are the published slugs and catalog IDs.
keys={'im-tired':'i-m-tired','daho':'daho','bridge-builder':'bridge-builder','land-ho':'land-ho','prime-time-tower':'prime-time-tower','spawn-flight-simulator':'spawn-flight-simulator','butter-up':'butter-up','dance-dance-spawn':'dance-dance-spawn','go-garden':'go-garden','glitter-doll-studio':'glitter-doll-studio','orbital-smash':'orbital-smash','core-breach':'core-breach','reversi-retreat':'reversi-retreat','spawn-garage':'spawn-garage'}
manifest=json.loads((official/'manifest.json').read_text())
spec={
'core-breach':('Core Breach','Six-axis action','Rescue the miners. Take out the reactor. Get out.','Fly a mining gunship through robot-held mines with six degrees of freedom. Rescue miners, destroy the reactor, and escape.'),
'reversi-retreat':('Reversi Retreat','Strategy puzzle','Make your next move in the mountains.','Play Reversi in an alpine valley with friendly bots, an in-game coach, and ranked games with friends.'),
'spawn-garage':('Spawn Garage','Driving simulator','Pick a car. Take it to the airfield.','Pick a car from the garage and drive it around the airfield. Try the cars, tune your driving, and explore their handling.')}
def copy_part(game,slug,key,record):
    file=Path(record[key])
    if file.is_absolute() and file.is_file(): return file
    for d in (official,official/'faces',official/'raw',official/'out'):
        q=d/file
        if q.is_file(): return q
    raise ValueError(str((game,slug,key,file)))
for game,slug in keys.items():
    wrap=manifest[slug]
    row={'source':'spawn','sourcePage':meta[slug]['url']}
    fallback=[]
    for k in ('front','spine','back'):
        if wrap.get(k):
            file=copy_part(game,slug,k,wrap)
            with Image.open(file) as im:
                im.verify()
            name=f'{game}-{k}.webp'
            if file.suffix=='.webp':
                shutil.copyfile(file,out/name)
            else:
                with Image.open(file) as im:im.save(out/name,'WEBP',quality=95)
            row[k]=name
        else: fallback.append(k)
    if fallback:
        sys.path.insert(0,str(root/'scripts'))
        from importlib.machinery import SourceFileLoader
        engine=SourceFileLoader('boxrender',str(root/'scripts/render-box-art.py')).load_module()
        live=next((g for g in json.loads((root/'catalog-source.json').read_text())['games'] if g['id']==game),None)
        title, genre, tagline, description = spec.get(game,(meta[slug]['name'], 'Spawn game', '', 'Play on Spawn.'))
        g=live or dict(id=game,title=title,genre=genre,tagline=tagline,description=description,playUrl=meta[slug]['url'])
        img=Image.open(out/row['front']).convert('RGB') if row.get('front') else engine.load_local(g.get('cover') or '')
        # Preserve any existing original plate before generating missing sibling faces.
        existing={k:(out/v).read_bytes() for k,v in row.items() if k in ('front','spine','back')}
        render=engine.render(g,img)
        for k,v in existing.items():(out/row[k]).write_bytes(v)
        for k in fallback:
            if render.get(k): row[k]=render[k]
        row['fallback']=fallback
    b[game]=row
new=[dict(id=id,title=title,genre=genre,tagline=tagline,description=desc,cover='/arcade/box-art/'+b[id]['front'],playUrl=b[id]['sourcePage'],screenshots=[]) for id,(title,genre,tagline,desc) in spec.items()]
(out/'index.json').write_text(json.dumps(dict(boxes=b,additions=new),ensure_ascii=False,indent=2)+'\n')
print(len(b),sum(r['source']=='spawn' for r in b.values()),[(k,r.get('fallback')) for k,r in b.items() if r.get('fallback')])
def sqls(x):return "'"+str(x).replace("'","''")+"'"
def url(k):return 'https://goosegames.dev/arcade/box-art/'+b[k]['front']
sql=['-- Apply only after the clean GooseGames deployment serves the versioned artwork.', '-- These game slugs were confirmed absent in the live catalog before preparation.']
for i,g in enumerate(new):
    sql.append('INSERT INTO games (id,sort_order,title,genre,tagline,description,cover_url,cover_alt,play_url,availability,published) VALUES ('+', '.join([sqls(g['id']),str(60+i),*map(sqls,(g['title'],g['genre'],g['tagline'],g['description'],url(g['id']),g['title']+' official Spawn front cover',g['playUrl'],'playable')), '1'])+') ON CONFLICT(id) DO NOTHING;')
for k in keys:
    if k in spec or k=='orbital-smash':continue
    # Guard every existing listing by the cover value observed during this run.
    source=next((g for g in json.loads((root/'catalog-source.json').read_text())['games'] if g['id']==k),None)
    if not source: continue
    sql.append('UPDATE games SET cover_url = '+sqls(url(k))+', cover_alt = '+sqls(source['title']+' official Spawn front cover')+', updated_at = CURRENT_TIMESTAMP, version=version+1 WHERE id='+sqls(k)+' AND cover_storage_key IS NULL AND cover_url='+sqls(source['cover'])+';')
sql.append("UPDATE games SET cover_url = "+sqls(url('orbital-smash'))+", cover_alt = 'Orbital Smash V2 official Spawn front cover', play_url='https://orbitalsmash.com/', embed_url=NULL, controls_hint=NULL, tagline='One orbit. Two ways to play.', description='Swing a chain through the swarm in the original Orbital Smash, or take the fight into V2 on Spawn. Choose an edition at OrbitalSmash.com.', updated_at=CURRENT_TIMESTAMP, version=version+1 WHERE id='orbital-smash' AND version=3 AND play_url='https://orbitalsmash.com';")
(root/'catalog-additions.sql').write_text('\n'.join(sql)+'\n')
