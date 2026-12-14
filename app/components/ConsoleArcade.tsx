"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { arcadeGames, gamePageHref, type ArcadeGame } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { GameBoxShelf } from "./GameBoxShelf";
import { ConsoleCanvas, type DockState } from "./ConsoleCanvas";
import { WorkbenchShell } from "./WorkbenchShell";
import styles from "./ConsoleArcade.module.css";

const phases=["Open box","Take cartridge","Insert & play"];
const slotFor=(s:DockState)=>s==="ready"?"CARTRIDGE READY":s==="inserting"?"READING CARTRIDGE":s==="held"?"CARTRIDGE IN HAND":"SLOT EMPTY";
function choosePlay(game:ArcadeGame|undefined){
 const raw=game?.playUrl||game?.embedUrl;
 try{const u=new URL(raw||"");return u.protocol==="https:"?u.href:undefined;}catch{return;}
}
export function ConsoleArcade(){
 const games=useGameCatalog(arcadeGames);
 const [selected,setSelected]=useState<string|null>(null),[state,setState]=useState<DockState>("empty");
 const [highlight,setHighlight]=useState(false),[spreadFailed,setSpreadFailed]=useState(false);
 const stage=useRef<HTMLElement>(null), insertButton=useRef<HTMLButtonElement>(null),ejectButton=useRef<HTMLButtonElement>(null), takeButton=useRef<HTMLButtonElement>(null), powerButton=useRef<HTMLAnchorElement>(null), origin=useRef<HTMLButtonElement|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const game=games.find(item=>item.id===selected);
 const play=choosePlay(game);
 const motion=()=>!matchMedia("(prefers-reduced-motion: reduce)").matches;
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function goToDock(target:HTMLElement|null){
  target?.focus({preventScroll:true});
  if(stage.current){
   const b=stage.current.getBoundingClientRect();
   if(b.top<0||b.top>innerHeight*.5)stage.current.scrollIntoView({block:"start",behavior:"instant"});
  }
 }
 function open(item:ArcadeGame, button:HTMLButtonElement){
  if(timer.current)clearTimeout(timer.current);
  origin.current=button;
  setSelected(item.id);setState("empty");setSpreadFailed(false);setHighlight(false);
  requestAnimationFrame(()=>goToDock(stage.current));
 }
 function close(){
  if(timer.current)clearTimeout(timer.current);
  setSelected(null);setState("empty");setHighlight(false);
  origin.current?.focus({preventScroll:true});
  if(origin.current){const b=origin.current.getBoundingClientRect();if(b.top<0||b.bottom>innerHeight)origin.current.scrollIntoView({block:"nearest",behavior:"instant"});}
 }
 function take(){
  if(!play||state!=="empty")return;
  setState("held");requestAnimationFrame(()=>insertButton.current?.focus({preventScroll:false}));
 }
 function insert(force=false){
  if(!play||(!force&&state!=="held")||state==="ready"||state==="inserting")return;
  setHighlight(false);setState("inserting");
  const ready=()=>{setState("ready");requestAnimationFrame(()=>powerButton.current?.focus({preventScroll:false}));};
  if(motion())timer.current=setTimeout(ready,640);else ready();
 }
 function eject(){
  if(timer.current)clearTimeout(timer.current);
  setState("empty");requestAnimationFrame(()=>takeButton.current?.focus({preventScroll:false}));
 }
 const step=state==="ready"||state==="inserting"?2:state==="held"?1:0;
 const trailer=game?.video?.type==="mp4"&&!game.video.embedNotice?game.video.src:null;
 return <WorkbenchShell section="console-arcade">
  <div className={styles.room}>
   <section ref={stage} tabIndex={-1} id="goose-console-workbench" className={styles.dock} aria-label="Goose 01 console workbench" onKeyDown={e=>{if(e.key==="Escape"&&game)close();}}>
    <div className={styles.dockContent}>
     {!game?<div className={styles.intro}>
      <p className={styles.kicker}><i/> THE GOOSE GAMES ARCADE</p>
      <h1>GOOD<br/>{" "}GAME<span>.</span><br/><em>BAD GOOSE<span>.</span></em></h1>
      <p className={styles.lead}>A shelf of odd little games. Pick a box, pull the cartridge, and fire up the console.</p>
      <a className={styles.primary} href="#collection">Browse the boxes <span aria-hidden="true">↓</span></a>
     </div>:<div className={styles.caseDetails}>
      <div className={styles.caseTop}><p className={styles.kicker}>OPEN CASE / {game.genre}</p><button onClick={close} type="button" className={styles.secondary}>Close case <span aria-hidden="true">×</span></button></div>
      <h1 className={styles.gameTitle}>{game.title}</h1>
      <p className={styles.caseCopy}>{game.tagline || game.description}</p>
      <div className={styles.caseOpen} data-state={state} aria-label={game.title+" opened game case"}>
       {game.boxArt?.inside&&!spreadFailed&&<Image className={styles.spread} src={game.boxArt.inside} alt="" fill sizes="(max-width: 700px) 90vw, 550px" unoptimized onError={()=>setSpreadFailed(true)}/>}
       <div className={styles.leaf} data-inside={Boolean(game.boxArt?.inside&&!spreadFailed)}>
        {game.boxArt?.inside&&!spreadFailed ? null:
           <><small>GOOSE GAMES / INSTRUCTIONS</small><strong>{game.title}</strong><p>{game.description}</p></>}
       </div>
       <div className={styles.tray}>
        {play&&state==="empty"?<button ref={takeButton} type="button" className={styles.take} draggable
         onDragStart={e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("application/x-goose-cartridge",game.id);}}
         onDragEnd={()=>setHighlight(false)}
         onClick={take}>
         <span className={styles.sticker}><Image src={game.cover} alt="" fill sizes="150px" unoptimized /><span>GOOSE / 01</span></span><strong>Take cartridge ↗</strong>
        </button>:<span className={styles.trayText}>{play?"CARTRIDGE OUT":"PREVIEW ONLY"}</span>}
       </div>
      </div>
      <div className={styles.mediaLinks}>
       <Link href={gamePageHref(game.id)} prefetch={false}>Game page ↗</Link>
       {trailer&&<details><summary>Watch trailer</summary><video src={trailer} controls playsInline preload="none" poster={game.screenshots[0]?.src||game.cover} /></details>}
      </div>
     </div>}
    </div>
    <div className={styles.display} data-state={state}>
     <div className={styles.hardware} data-hover={highlight} onDragOver={e=>{
      if(game&&play&&state==="empty"&&e.dataTransfer.types.includes("application/x-goose-cartridge")){e.preventDefault();e.dataTransfer.dropEffect="move";setHighlight(true);}
     }} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node&&e.currentTarget.contains(e.relatedTarget)))setHighlight(false);}} onDrop={e=>{
      if(game&&play&&state==="empty"&&e.dataTransfer.getData("application/x-goose-cartridge")===game.id){e.preventDefault();insert(true);}setHighlight(false);
     }}>
      <p className={styles.model}>GG/01 <span>HOME ARCADE SYSTEM</span></p>
      <span className={styles.hardwareNo} aria-hidden="true">01<br/>/ AC</span>
      <ConsoleCanvas state={state} title={game?.title} cover={game?.boxArt?.front||game?.cover}/>
      <div className={styles.screen} role="status" aria-live="polite">
       <i/><span>{slotFor(state)}</span><span className={styles.screenTitle}>{state==="ready"?game?.title:state==="held"?"Insert to boot":state==="inserting"?"Booting…":"Standby"}</span>
      </div>
     </div>
     <div className={styles.displayControls}>
      <ol className={styles.steps} aria-label="Console steps">{phases.map((p,i)=><li key={p} aria-current={i===step?"step":undefined}><span>{i+1}</span>{p}</li>)}</ol>
      {state==="held"&&<button ref={insertButton} className={styles.primary} onClick={()=>insert()} type="button">Insert cartridge <span aria-hidden="true">↓</span></button>}
      {state==="inserting"&&<span className={styles.booting} aria-hidden="true">STARTING SYSTEM…</span>}
      {state==="ready"&&play&&<div className={styles.launch}>
       <a ref={powerButton} className={styles.primary} href={play} target="_blank" rel="noopener noreferrer" aria-label={"Play "+game?.title+" in a new tab"}>Play now <span aria-hidden="true">↗</span></a>
       <button ref={ejectButton} className={styles.secondary} onClick={eject} type="button">Eject <span aria-hidden="true">⏏</span></button>
      </div>}
     </div>
    </div>
   </section>
   <section id="collection" className={styles.collection} aria-label="Game library">
    <div className={styles.collectionTitle}><div><p className={styles.kicker}><i/> THE COLLECTION</p><h2>Pick a box.</h2></div><p>{games.length} games <span aria-hidden="true">/</span> Drag a case to turn it over.</p></div>
    <GameBoxShelf games={games} selectedId={selected||""} onSelect={open}/>
   </section>
  </div>
 </WorkbenchShell>;
}
