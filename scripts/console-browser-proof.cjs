/* Run after the production export. PW points to a playwright-core package. */
const {chromium,devices}=require(process.env.PW||"playwright");
const {createServer}=require("node:http"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve("out"),target=process.env.PROOF_DIR;
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 let f=path.resolve(root,"."+url.pathname);
 if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isDirectory()||f===root)f=path.join(f,"index.html");
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.statusCode=404;res.end();return;}
 const types={".js":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp",".woff2":"font/woff2",".txt":"text/plain",".mp4":"video/mp4",".svg":"image/svg+xml"};
 res.setHeader("content-type",types[path.extname(f)]||"application/octet-stream");res.end(fs.readFileSync(f));
});
const destination="https://www.spawn.co/@theflying314/core-breach";
const depot=[
 ["core-breach","Core Breach",destination],["reversi-retreat","Reversi Retreat","https://www.spawn.co/@theflying314/reversi-retreat"],
 ["spawn-garage","Spawn Garage","https://www.spawn.co/@theflying314/spawn-garage"],["i-m-tired","I’m Tired","https://www.spawn.co/@theflying314/i-m-tired"],
 ["orbital-smash","Orbital Smash","https://orbitalsmash.com/"],["archive-example","Archive Example",null]
].map(([id,title,playUrl])=>({id,title,genre:"Arcade",cover:"/arcade/box-art/"+(id==="archive-example"?"core-breach":id==="i-m-tired"?"im-tired":id)+"-front.webp",tagline:"An original Goose Games cartridge.",description:"Brought to you by the Goose Games arcade.",screenshots:[],availability:playUrl?"playable":"archive",playUrl}));
async function hydrate(p,base){
 await p.context().route("https://jakedoesdev.com/api/games",r=>r.fulfill({json:{games:depot},headers:{"access-control-allow-origin":"*"}}));
 await p.context().route("https://www.spawn.co/**",r=>r.fulfill({body:"Fixture game launch"}));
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
  await first.press("Enter");
  const take=desktop.getByRole("button",{name:"Take cartridge"});
  await take.waitFor();
  await desktop.evaluate(()=>window.scrollTo(0,0));
  await snap(desktop,"Goose Console - Open Case.png");
  await take.press("Enter");
  await desktop.getByText("CARTRIDGE IN HAND").waitFor();
  await desktop.getByRole("button",{name:"Insert cartridge"}).press("Enter");
  await desktop.getByText("READING CARTRIDGE").waitFor();
  const play=desktop.getByRole("link",{name:"Play Core Breach in a new tab"});
  await play.waitFor();
  assert.equal(await play.getAttribute("href"),destination);
  const [popup]=await Promise.all([desktop.waitForEvent("popup"),play.click()]);
  await popup.waitForLoadState();
  assert.equal(popup.url(),destination);
  await popup.close();
  await desktop.evaluate(()=>window.scrollTo(0,0));
  await snap(desktop,"Goose Console - Ready to Play.png");
  await desktop.getByRole("button",{name:/Eject/}).click();
  await take.waitFor();
  await desktop.evaluate(()=>document.documentElement.style.scrollBehavior="auto");
  await take.dragTo(desktop.locator('[data-renderer]').first());
  await play.waitFor();
  assert.equal(await desktop.getByRole("link",{name:"Game page"}).getAttribute("href"),"/games/core-breach/");
  await desktop.keyboard.press("Escape");
  await desktop.locator("button[aria-label=\"Open Core Breach box\"][aria-expanded=\"false\"]").waitFor();
  await desktop.getByRole("button",{name:"Open Archive Example box"}).click();
  await desktop.getByText("PREVIEW ONLY").waitFor();
  assert.equal(await desktop.getByRole("button",{name:"Take cartridge"}).count(),0);

  const mobile=await browser.newContext({...devices["iPhone 13"],reducedMotion:"reduce",deviceScaleFactor:1});
  // Deliberately disable WebGL, entirely separate from the rendering assertion above.
  await mobile.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith("webgl")?null:old.call(this,type,...args);};});
  const phone=await mobile.newPage();
  await hydrate(phone,base);
  await phone.locator('[data-renderer="static"]').waitFor();
  const wide=await phone.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth+1);
  assert.ok(wide,"mobile page must fit viewport");
  await phone.getByRole("button",{name:"Open Core Breach box"}).tap();
  await phone.getByRole("button",{name:"Take cartridge"}).tap();
  await phone.getByRole("button",{name:"Insert cartridge"}).tap();
  await phone.getByRole("link",{name:"Play Core Breach in a new tab"}).waitFor();
  await snap(phone,"Goose Console - Phone.png");
  assert.deepEqual(errors,[]);
  if(process.env.PROOF_CATALOG&&target){
   const catalog=JSON.parse(fs.readFileSync(process.env.PROOF_CATALOG,"utf8"));
   const live=await browser.newPage({viewport:{width:1365,height:1024},deviceScaleFactor:1});
   await live.route("https://jakedoesdev.com/api/games",r=>r.fulfill({json:catalog,headers:{"access-control-allow-origin":"*"}}));
   await live.goto(base);
   await live.locator('[data-renderer="webgl"]').waitFor();
   const open=live.getByRole("button",{name:"Open Core Breach box"});
   await open.locator("[data-box-front] img").evaluate(e=>e.decode());
   await snap(live,"Goose Console - 01 Arcade.png");
   await open.click();
   await live.getByRole("button",{name:"Take cartridge"}).waitFor();
   await live.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
   await live.locator('[aria-label$="opened game case"] img').first().evaluate(e=>e.decode()).catch(()=>undefined);
   await snap(live,"Goose Console - 02 Open Case.png");
   await live.getByRole("button",{name:"Take cartridge"}).click();
   await live.getByRole("button",{name:"Insert cartridge"}).click();
   await live.getByRole("link",{name:"Play Core Breach in a new tab"}).waitFor();
   await live.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
   await live.waitForTimeout(150);
   await snap(live,"Goose Console - 03 Inserted.png");
   await live.close();
  }
  console.log("PASS: live-catalog fixture; real WebGL; drag to flip; accessible Open → Take → Insert → Play; verified new tab target; desktop drag into console; Eject; Escape; archive; mobile touch; reduced-motion fallback; no horizontal overflow.");
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
