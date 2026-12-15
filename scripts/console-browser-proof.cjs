/* Run after the production export. PW points to a playwright-core package. */
const {chromium,devices}=require(process.env.PW||"playwright");
const {createServer}=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve("out"),target=process.env.PROOF_DIR;
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 let f=path.resolve(root,"."+url.pathname);
 if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isDirectory()||f===root)f=path.join(f,"index.html");
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.statusCode=404;res.end();return;}
 const types={".js":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp",".woff2":"font/woff2",".txt":"text/plain",".wav":"audio/wav",".mp4":"video/mp4",".svg":"image/svg+xml"};
 res.setHeader("content-type",types[path.extname(f)]||"application/octet-stream");res.end(fs.readFileSync(f));
});
const destination="https://www.spawn.co/@theflying314/core-breach";
const depot=[
 ["core-breach","Core Breach",destination],["reversi-retreat","Reversi Retreat","https://www.spawn.co/@theflying314/reversi-retreat"],
 ["spawn-garage","Spawn Garage","https://www.spawn.co/@theflying314/spawn-garage"],["i-m-tired","I’m Tired","https://www.spawn.co/@theflying314/i-m-tired"],
 ["orbital-smash","Orbital Smash","https://orbitalsmash.com/"],["archive-example","Archive Example",null]
].map(([id,title,playUrl])=>({id,title,genre:"Arcade",cover:"/arcade/box-art/"+(id==="archive-example"?"core-breach":id==="i-m-tired"?"im-tired":id)+"-front.webp",tagline:"An original Goose Games cartridge.",description:"Brought to you by the Goose Games arcade.",screenshots:id==="core-breach"?[{id:"box-inside-fixture",src:"/arcade/box-art/core-breach-back.webp",alt:"Test liner"}]:[],availability:playUrl?"playable":"archive",...(id==="core-breach"?{video:{type:"mp4",src:"/arcade/videos/im-tired.mp4",externalUrl:"/arcade/videos/im-tired.mp4"}}:{}),playUrl}));
async function hydrate(p,base){
 await p.context().route("https://jakedoesdev.com/api/games",r=>r.fulfill({json:{games:depot},headers:{"access-control-allow-origin":"*"}}));
 await p.context().route("https://www.spawn.co/**",r=>r.fulfill({body:"Fixture game launch"}));
 await p.context().route(url=>url.hostname==="www.spawn.co"&&url.pathname==="/api/og/box",r=>r.fulfill({path:path.join(root,"arcade/box-art/core-breach-front.webp"),contentType:"image/webp"}));
 await p.goto(base);
 await p.getByRole("button",{name:"Open Archive Example box"}).waitFor();
}
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:["--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-first-run"]});
 const base="http://127.0.0.1:"+server.address().port;
 const errors=[];
 const snap=async(p,f)=>{if(target)await p.screenshot({path:path.join(target,f),fullPage:false,animations:"disabled"});};
 try{
  const desktop=await browser.newPage({viewport:{width:1365,height:920},deviceScaleFactor:1});
  desktop.on("pageerror",e=>errors.push(e.message));
  await desktop.addInitScript(()=>document.addEventListener("playing",e=>{if(e.target instanceof HTMLAudioElement&&e.target.src.endsWith("/audio/case-open.wav")) window.caseAudioPlayed=(window.caseAudioPlayed||0)+1;},true));
  await hydrate(desktop,base);
  await desktop.locator('[data-renderer="webgl"]').waitFor();
  const first=desktop.getByRole("button",{name:"Open Core Breach box"});
  const box=first.locator("[data-box-front]");
  await box.locator("img").evaluate(e=>e.decode());
  await snap(desktop,"Goose Console - Arcade.png");
  const b=await box.boundingBox();
  await desktop.mouse.move(b.x+b.width*.75,b.y+b.height*.5);await desktop.mouse.down();
  await desktop.mouse.move(b.x+b.width*.2,b.y+b.height*.5,{steps:5});await desktop.mouse.up();
  assert.equal(await first.getAttribute("aria-expanded"),"false");
  await desktop.evaluate(()=>window.scrollTo({top:520,behavior:"instant"}));
  const before=await desktop.evaluate(()=>scrollY);
  await first.press("Enter");
  const modal=desktop.getByRole("dialog");
  await modal.getByRole("heading",{name:"Core Breach"}).waitFor();
  await modal.locator('[class*="caseLift"]').waitFor();
  const liftFrames=await modal.locator('[class*="caseLift"]').evaluate(el=>el.getAnimations()[0]?.effect.getKeyframes().map(k=>k.transform));
  assert.ok(liftFrames?.length===3&&liftFrames[0]!==liftFrames[2],"selected box flies from the shelf to the case");
  await modal.locator('[class*="caseLift"]').waitFor({state:"detached"});
  assert.equal(await modal.locator('[data-liner]').count(),2,"both halves preserve the supplied liner");
  assert.match(await modal.locator('[class*="cartridgeSeat"] [class*="wideSticker"] img').getAttribute("src"),/api\/og\/box.*owner=theflying314.*game=core-breach/);
  assert.equal(await desktop.evaluate(()=>scrollY),before,"opening a case keeps the shelf in place");
  await modal.getByLabel("Core Breach trailer").waitFor();
  assert.equal(await modal.locator("video").count(),1);
  await desktop.waitForFunction(()=>window.caseAudioPlayed>=1);
  const lid=modal.locator('[class*="hingeLid"]');
  const keyframes=await lid.evaluate(el=>el.getAnimations()[0]?.effect.getKeyframes().map(k=>k.transform));
  assert.ok(keyframes?.includes("rotateY(179deg)")&&keyframes.includes("rotateY(0deg)"),"front lid swings open");
  assert.ok(await modal.locator('[class*="sleevePaper"]').getByText("Brought to you by the Goose Games arcade.").isVisible(),"notes are inside the case");
  assert.ok(await modal.locator('[class*="tray"]').getByRole("button",{name:"Insert cartridge"}).isVisible(),"action is inside the tray");
  assert.equal(await modal.locator('[class*="casePanel"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  const film=await modal.locator("video").boundingBox(), opened=await modal.locator('[aria-label$="opened game case"]').boundingBox();
  assert.ok(film.width>opened.width,"trailer gets most of the available width");
  assert.ok(await modal.getByRole("heading",{name:"Core Breach"}).evaluate(el=>el.getBoundingClientRect().width<=1),"title is accessible but not displayed above the trailer");
  await modal.getByRole("button",{name:/Next: Reversi Retreat/}).click();
  await modal.getByRole("heading",{name:"Reversi Retreat"}).waitFor();
  assert.equal(await modal.getByLabel("Core Breach trailer").count(),0,"browsing removes the old trailer");
  await desktop.keyboard.press("ArrowLeft");
  await modal.getByRole("heading",{name:"Core Breach"}).waitFor();
  await snap(desktop,"Goose Console - Open Case.png");
  await desktop.mouse.click(3,3);
  await modal.waitFor({state:"hidden"});
  assert.equal(await desktop.evaluate(()=>scrollY),before,"clicking away restores browsing position");
  assert.equal(await first.evaluate(e=>document.activeElement===e),true);
  await desktop.getByLabel("Sort games").selectOption("title");
  await first.click();
  await modal.getByRole("button",{name:"Next: I’m Tired"}).waitFor();
  await desktop.keyboard.press("Escape");
  await modal.waitFor({state:"hidden"});
  await first.click();
  await modal.locator('[class*="caseLift"]').waitFor({state:"detached"});
  const insert=modal.getByRole("button",{name:"Insert cartridge"});
  await insert.click();
  assert.equal(await desktop.evaluate(()=>scrollY),0,"insert snaps to top immediately");
  await desktop.locator("dialog[data-leaving=true]").waitFor();
  await desktop.locator('dialog [class*="flyer"]').waitFor();
  await desktop.getByText("READING CARTRIDGE").waitFor();
  const play=desktop.getByRole("link",{name:"Play Core Breach in a new tab"});
  await play.waitFor();
  await modal.waitFor({state:"hidden"});
  assert.equal(await play.getAttribute("href"),destination);
  const buttonRect=await play.boundingBox(), consoleRect=await desktop.locator('[data-renderer]').first().boundingBox();
  assert.ok(buttonRect.x+buttonRect.width<consoleRect.x,"Play Game is on the left of the console");
  const [popup]=await Promise.all([desktop.waitForEvent("popup"),play.click()]);
  await popup.waitForLoadState();
  assert.equal(popup.url(),destination);
  await popup.close();
  await snap(desktop,"Goose Console - Ready to Play.png");
  await desktop.getByRole("button",{name:/Eject/}).click();
  await desktop.getByText("SLOT EMPTY").waitFor();
  await desktop.getByRole("button",{name:"Open Archive Example box"}).click();
  await modal.getByText("PREVIEW ONLY").waitFor();
  assert.equal(await modal.getByRole("button",{name:"Insert cartridge"}).count(),0);

  const mobile=await browser.newContext({...devices["iPhone 13"],reducedMotion:"reduce",deviceScaleFactor:1});
  // Deliberately disable WebGL, entirely separate from the rendering assertion above.
  await mobile.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith("webgl")?null:old.call(this,type,...args);};});
  const phone=await mobile.newPage();
  await hydrate(phone,base);
  await phone.locator('[data-renderer="static"]').waitFor();
  const wide=await phone.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1);
  assert.ok(wide,"mobile page must fit viewport");
  await phone.getByRole("button",{name:"Open Core Breach box"}).tap();
  const phoneCase=phone.getByRole("dialog");
  await phoneCase.waitFor();
  assert.equal(await phoneCase.evaluate(e=>e.scrollTop),0,"mobile case opens at the top");
  assert.ok(await phoneCase.evaluate(e=>e.scrollWidth<=innerWidth+1),"mobile case must fit viewport");
  assert.equal(await phoneCase.locator('[class*="caseLift"]').count(),0);
  assert.deepEqual(await phoneCase.locator('[class*="hingeLid"]').evaluate(el=>el.getAnimations().length),0);
  await snap(phone,"Goose Console - Phone Case.png");
  await phone.getByRole("button",{name:"Insert cartridge"}).tap();
  await phone.getByRole("link",{name:"Play Core Breach in a new tab"}).waitFor();
  await snap(phone,"Goose Console - Phone.png");
  assert.deepEqual(errors,[]);
  if(process.env.PROOF_CATALOG&&target){
   const catalog=JSON.parse(fs.readFileSync(process.env.PROOF_CATALOG,"utf8"));
   for(const small of [false,true]){
    const live=await browser.newPage(small?{...devices["iPhone 13"],reducedMotion:"reduce",deviceScaleFactor:1}:{viewport:{width:1536,height:960},deviceScaleFactor:1});
    await live.route("https://jakedoesdev.com/api/games",r=>r.fulfill({json:catalog,headers:{"access-control-allow-origin":"*"}}));
    await live.goto(base);
    const open=live.getByRole("button",{name:/^open want fries with that\?? box$/i});
    if(small)await open.tap();else await open.click();
    const d=live.getByRole("dialog");await d.locator("video").waitFor();
    await d.locator('[class*="caseLift"]').waitFor({state:"detached"});
    assert.match(await d.locator('[class*="caseCopy"]').innerText(),/Sunny/i);
    const halves=await d.locator('[data-liner] img').evaluateAll(async es=>Promise.all(es.map(async e=>{await e.decode();return e.currentSrc;})));
    assert.equal(halves.length,2);assert.equal(halves[0],halves[1]);assert.match(halves[0],/inside-spread/);
    const art=await d.locator('[class*="cartridgeSeat"] [class*="wideSticker"] img').evaluate(async im=>{await im.decode();return [im.currentSrc,im.naturalWidth,im.naturalHeight];});
    assert.match(art[0],/\/api\/og\/box/);assert.deepEqual(art.slice(1),[1200,630]);
    await d.locator("video").evaluate(v=>new Promise(resolve=>{if(v.readyState>2)resolve();else {v.addEventListener("loadeddata",resolve,{once:true});setTimeout(resolve,3600);}}));
    await snap(live,small?"GooseGames - Spawn liner mobile.png":"GooseGames - Spawn liner desktop.png");
    await live.close();
   }
  }
  console.log("PASS: catalog fixture; WebGL; drag to flip; dimmed case; trailer; neighbors follow sort; click-away/Escape; preserves shelf scroll; insert snaps to top and flies to console; Play left and correct new tab; archive; mobile touch; reduced-motion WebGL fallback.");
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
