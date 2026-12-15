"use client";
import {useEffect,useRef,useState} from "react";
import styles from "./ConsoleArcade.module.css";

export type DockState = "empty"|"held"|"inserting"|"ready";
type Load={state:DockState; title?:string; cover?:string; fallbackCover?:string};
type V=[number,number,number];
type Part={offset:number;count:number;material:V;kind:number;cart?:boolean;power?:boolean};
const norm=(v:V):V=>{const n=Math.hypot(...v)||1;return v.map(c=>c/n) as V;};
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function consoleMesh(){
 const vx:number[]=[],parts:Part[]=[];
 function box(center:V,size:V,bevel:number,material:V,kind=0,cart=false,power=false){
  const [x,y,z]=center,[w,h,d]=size;
  const start=vx.length/6;
  const ring=(yy:number,b:number):V[]=>{
   const r=Math.min(bevel,w/6,d/6),X=w/2-b,Z=d/2-b, corners:V[]=[];
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const a=(i*90+j*45)*Math.PI/180;
    corners.push([x+(X-r)*Math.sign(Math.cos((i*90+45)*Math.PI/180))+r*Math.cos(a),y+yy,z+(Z-r)*Math.sign(Math.sin((i*90+45)*Math.PI/180))+r*Math.sin(a)]);
   }return corners;
  };
  const delta=Math.min(bevel/2,h/3);
  const rings=[ring(-h/2,delta),ring(-h/2+delta,0),ring(h/2-delta,0),ring(h/2,delta)];
  function tri(a:V,b:V,c:V){
   const n=norm(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])vx.push(...p,...n);
  }
  for(let k=0;k<3;k++)for(let i=0;i<12;i++){
   const j=(i+1)%12,a=rings[k],b=rings[k+1];tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j]);
  }
  for(let i=0;i<12;i++){const j=(i+1)%12;tri([x,y-h/2,z],rings[0][i],rings[0][j]);tri([x,y+h/2,z],rings[3][j],rings[3][i]);}
  parts.push({offset:start,count:vx.length/6-start,material,kind,cart,power});
 }
 const rubber:V=[.035,.056,.071],jade:V=[.32,.49,.47],cream:V=[.73,.76,.62],panel:V=[.092,.18,.20],rust:V=[.97,.37,.125],steel:V=[.30,.43,.42];
 for(const x of [-1.84,1.84])for(const z of [-.98,1.08])box([x,-.65,z],[.48,.17,.42],.11,rubber);
 box([0,-.50,0],[4.67,.32,2.83],.24,rubber,1);
 box([0,-.275,0],[4.81,.22,2.96],.23,steel,2);
 box([0,.045,0],[4.92,.51,3.01],.25,jade,1);
 box([0,.324,0],[4.84,.16,2.92],.23,cream,2);
 box([1.45,.425,-.47],[1.52,.09,1.64],.13,panel,1);
 for(let i=0;i<9;i++)box([.87+i*.145,.481,-.52],[.075,.045,1.26],.018,i%2?steel:jade,2);
 box([-.60,.445,-.32],[2.52,.10,.69],.09,panel);
 box([-.60,.502,-.32],[2.12,.024,.36],.025,rubber);
 for(const z of [-.60,-.06])box([-.60,.52,z],[2.35,.04,.08],.021,steel,2);
 box([.97,.421,.82],[.65,.09,.52],.085,panel);
 box([.97,.478,.82],[.53,.12,.39],.075,rust,1);
 box([1.75,.419,.88],[.34,.10,.30],.08,steel,2);
 box([1.75,.478,.88],[.21,.025,.18],.05,[.18,.80,.65],3,false,true);
 box([-.82,-.03,1.515],[2.32,.32,.095],.065,panel);
 box([-.82,-.03,1.581],[2.02,.215,.025],.038,[.09,.45,.44],4,false,true);
 for(const x of [1.02,1.6]) {
  box([x,-.07,1.53],[.36,.21,.10],.045,rubber);
  box([x,-.07,1.587],[.22,.10,.020],.02,steel,2);
 }
 for(const x of [-2.0,2.0])for(const z of [-1.13,1.13])box([x,.423,z],[.12,.032,.12],.04,steel,2);
 box([-.60,1.12,-.32],[2.03,1.21,.245],.10,[.16,.21,.20],1,true);
 box([-.60,1.26,-.172],[1.83,.72,.067],.045,rust,5,true);
 box([-.60,.715,-.155],[1.42,.27,.069],.035,panel,1,true);
 for(let i=0;i<8;i++)box([-1.10+i*.14,.716,-.111],[.047,.17,.025],.01,steel,2,true);
 return {data:new Float32Array(vx),parts};
}
function renderConsole(canvas:HTMLCanvasElement, current:{current:Load}, reduced:MediaQueryList){
 const context=canvas.getContext("webgl",{alpha:true,premultipliedAlpha:false,antialias:true,powerPreference:"low-power",preserveDrawingBuffer:false});
 if(!context)return;
 const gl:WebGLRenderingContext=context;
 const shader=(type:number,src:string)=>{
  const s=gl.createShader(type);if(!s)throw Error("shader");
  gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error("shader compile");}
  return s;
 };
 const vert=shader(gl.VERTEX_SHADER,"attribute vec3 p,n;uniform mat4 view; uniform vec3 shift; varying vec3 pt,nrm,local;void main(){pt=p+shift;nrm=n;local=p;gl_Position=view*vec4(pt,1.0);}");
 const frag=shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 uniform vec3 base,eye; uniform float kind,lit; uniform sampler2D label;
 varying vec3 pt,nrm,local;
 float hash(vec3 p){return fract(sin(dot(p,vec3(17.17,31.97,6.09)))*1532.77);}
 void main(){
  float grain=hash(floor(pt*180.));
  float bumps=kind==2.?sin(pt.x*164.+pt.z*121.)*.032:(grain-.5)*.055;
  vec3 n=normalize(nrm+vec3(bumps,0.,bumps));
  vec3 l=normalize(vec3(-3.,4.,3.5)),r=normalize(vec3(4.,2.,-3.));
  float main=max(0.,dot(n,l)),rim=max(0.,dot(n,r));
  float spec=pow(max(0.,dot(n,normalize(l+normalize(eye-pt)))),kind==2.?32.:58.);
  vec3 color=base*(.35+.73*main+.27*rim)+(0.13+step(1.5,kind)*.15)*spec;
  color+=vec3(.037,.081,.120)*rim;
  if(kind==3.)color=mix(color,color+vec3(.18,.9,.56),lit);
  if(kind==4.){
   float scan=0.8+0.2*sin(pt.y*460.);
   float bars=step(.4,fract((pt.x+pt.y*.42)*6.));
   color=base*(.22+.86*lit*scan*(.62+.47*bars));
  }
  if(kind==5.){
   float loom=step(.48,fract((pt.x+pt.y)*7.));
   color*=.86+.14*loom;
   if(nrm.z>.55){
    vec2 uv=vec2((local.x+1.515)/1.83,(local.y-.90)/.72);
    color=texture2D(label,clamp(uv,0.,1.)).rgb*(.53+.60*main+.18*rim)+spec*.16;
   }
  }
  gl_FragColor=vec4(max(color+(grain-.5)*.032,0.),1.);
 }`);
 const program=gl.createProgram();if(!program)throw Error("program");
 gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
 gl.deleteShader(vert);gl.deleteShader(frag);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error("link");}
 gl.useProgram(program);
 const mesh=consoleMesh(), buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
 for(const [key,offset] of [["p",0],["n",12]] as const){const a=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset);}
 const u=(key:string)=>gl.getUniformLocation(program,key);
 const view=u("view"),material=u("base"),pos=u("shift"),type=u("kind"),lit=u("lit"),camera=u("eye");
 const label=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,label);gl.uniform1i(u("label"),0);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);
 const labelCanvas=document.createElement("canvas");labelCanvas.width=384;labelCanvas.height=152;
 const pen=labelCanvas.getContext("2d");
 let labelKey="",disposed=false;
 function labelPaint(item:Load,image?:HTMLImageElement){
  if(!pen||disposed)return;
  const gradient=pen.createLinearGradient(0,0,384,152);
  gradient.addColorStop(0,"#fe8553");gradient.addColorStop(1,"#a64727");
  pen.fillStyle=gradient;pen.fillRect(0,0,384,152);
  if(image && image.naturalWidth / image.naturalHeight >= 1.45){
   pen.fillStyle="#202326";pen.fillRect(0,0,384,152);
   const scale=Math.min(372/image.naturalWidth,140/image.naturalHeight);
   const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
   pen.drawImage(image,(384-w)/2,(152-h)/2,w,h);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labelCanvas);
   return;
  }
  if(image){
   const a=Math.min(image.naturalWidth,Math.round(image.naturalHeight*1.03));
   const b=Math.min(image.naturalHeight,Math.round(image.naturalWidth/1.03));
   pen.drawImage(image,(image.naturalWidth-a)/2,(image.naturalHeight-b)*.27,a,b,232,8,145,136);
  }
  pen.fillStyle="#202b28";pen.fillRect(7,8,image?219:370,136);
  pen.strokeStyle="#628474";pen.strokeRect(11,12,image?211:362,128);
  pen.fillStyle="#a2d0bc";pen.font="bold 14px monospace";pen.fillText("GG/01  GAME PAK",22,38);
  pen.fillStyle="#f9efdc";pen.font="bold 28px Impact, sans-serif";
  const words=(item.title||"GOOSE GAMES").toUpperCase().split(/\s+/);
  const max=image?192:330;let row="",y=76;
  for(const word of words){
   if(row&&pen.measureText(row+" "+word).width>max){pen.fillText(row,22,y,max);y+=31;row="";if(y>132)break;}
   row+=(row?" ":"")+word;
  }
  if(row&&y<=132)pen.fillText(row,22,y,max);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labelCanvas);
 }
 function syncLabel(item:Load){
  const next=[item.title,item.cover,item.fallbackCover].join("|");
  if(next===labelKey)return;
  labelKey=next;labelPaint(item);
  function loadArt(src?: string, fallback?: string){
   if(!src)return;
   const candidate=new Image();candidate.crossOrigin="anonymous";candidate.referrerPolicy="no-referrer";
   candidate.onload=()=>{if(!disposed&&labelKey===next){labelPaint(item,candidate);request();}};
   candidate.onerror=()=>{if(!disposed&&labelKey===next&&fallback!==src)loadArt(fallback);};
   candidate.src=src;
  }
  loadArt(item.cover,item.fallbackCover);
 }
 gl.enable(gl.DEPTH_TEST);
 let raf=0,turn=0,then=performance.now(),last:DockState=current.current.state;
 function paint(t:number){
  raf=0;
  if(last!==current.current.state){then=t;last=current.current.state;}
  syncLabel(current.current);
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.6,window.devicePixelRatio||1);
  if(!w||!h)return;
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height); gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const eye:V=[4.4+turn,4.25,7.9],target:V=[0,.2,0];
  const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
  const sx=Math.min(.345,h/w*.48), sy=sx*w/h;
  gl.uniformMatrix4fv(view,false,new Float32Array([
   x[0]*sx,y[0]*sy,-z[0]*.07,0,x[1]*sx,y[1]*sy,-z[1]*.07,0,
   x[2]*sx,y[2]*sy,-z[2]*.07,0,-dot(x,target)*sx,-dot(y,target)*sy,dot(z,target)*.07,1]));
  gl.uniform3fv(camera,eye);
  const f=reduced.matches?1:Math.min(1,(t-then)/600),ease=1-(1-f)**3;
  const powered=last==="ready"||last==="inserting"&&f>.73;
  for(const a of mesh.parts){
   if(a.cart&&last==="empty")continue;
   const dy=last==="held"?.44:last==="inserting"?.44-.72*ease:-.28;
   gl.uniform3f(pos,0,a.cart?dy:0,0);
   gl.uniform3fv(material,a.material);gl.uniform1f(type,a.kind);gl.uniform1f(lit,a.power&&powered?1:0);
   gl.drawArrays(gl.TRIANGLES,a.offset,a.count);
  }
  if(last==="inserting"&&f<1)raf=requestAnimationFrame(paint);
 }
 const request=()=>{if(!raf)raf=requestAnimationFrame(paint);};
 const observer=new ResizeObserver(request);observer.observe(canvas);
 const move=(e:PointerEvent)=>{if(e.pointerType==="mouse"&&!reduced.matches){turn=(e.offsetX/canvas.clientWidth-.5)*2;request();}};
 const reset=()=>{turn=0;request();};
 canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerleave",reset);
 reduced.addEventListener("change",reset);
 request();
 return {request,dispose(){if(disposed)return;disposed=true;gl.deleteTexture(label);cancelAnimationFrame(raf);observer.disconnect();canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerleave",reset);reduced.removeEventListener("change",reset);gl.deleteProgram(program);gl.deleteBuffer(buffer);}};
}

export function ConsoleCanvas({state,title,cover,fallbackCover}:Load){
 const canvas=useRef<HTMLCanvasElement>(null),current=useRef({state,title,cover,fallbackCover}),refresh=useRef<(()=>void)|null>(null);
 const [available,setAvailable]=useState(false);
 useEffect(()=>{current.current={state,title,cover,fallbackCover};refresh.current?.();},[state,title,cover,fallbackCover]);
 useEffect(()=>{
  const element=canvas.current;
  if(!element)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let renderer:ReturnType<typeof renderConsole>;
  function start(){try{renderer=renderConsole(element!,current,reduced);refresh.current=renderer?.request??null;setAvailable(Boolean(renderer));}catch{setAvailable(false);}}
  function lost(e:Event){e.preventDefault();renderer?.dispose();refresh.current=null;setAvailable(false);}
  start();element.addEventListener("webglcontextlost",lost);element.addEventListener("webglcontextrestored",start);
  return()=>{element.removeEventListener("webglcontextlost",lost);element.removeEventListener("webglcontextrestored",start);renderer?.dispose();refresh.current=null;};
 },[]);
 return <div className={styles.render} data-renderer={available?"webgl":"static"} aria-hidden="true">
  {!available&&<div className={styles.staticDeck} data-powered={state==="ready"}><div className={styles.staticVents}/><div className={styles.staticSlot}/>{state!=="empty"&&<div data-state={state} className={styles.staticCart}/>}<i/><b/></div>}
  <canvas ref={canvas} style={{visibility:available?"visible":"hidden"}} />
 </div>;
}
