"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { arcadeGames, gamePageHref, type ArcadeGame } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { GameBoxShelf, orderShelfGames, type ShelfSort } from "./GameBoxShelf";
import { ConsoleCanvas, type DockState } from "./ConsoleCanvas";
import { WorkbenchShell } from "./WorkbenchShell";
import styles from "./ConsoleArcade.module.css";

const motion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

function choosePlay(game: ArcadeGame | null | undefined) {
  try {
    const url = new URL(game?.playUrl || game?.embedUrl || "");
    return url.protocol === "https:" ? url.href : undefined;
  } catch { return undefined; }
}

function CaseTrailer({game, leaving}: {game: ArcadeGame; leaving: boolean}) {
  const [failed, setFailed] = useState(false);
  const video = game.video;
  const still = game.screenshots[0]?.src || game.cover;
  return <div className={styles.mediaFrame} aria-label="Game preview">
    {!leaving && video?.type === "mp4" && !video.embedNotice && !failed ?
      <video src={video.src} poster={still} aria-label={game.title + " trailer"} muted autoPlay playsInline controls preload="metadata" onError={() => setFailed(true)}/> :
      !leaving && video?.type === "youtube" && !video.embedNotice ?
        <iframe title={game.title + " trailer"} src={video.src} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/> :
        still && <Image src={still} alt="" fill sizes="(max-width: 760px) 93vw, 740px" unoptimized />}
    {!leaving && video && (video.embedNotice || failed) && <a href={video.externalUrl} target="_blank" rel="noopener noreferrer" className={styles.trailerLink}>Open trailer ↗</a>}
  </div>;
}

function Neighbor({game, side, onClick}: {game: ArcadeGame; side: "previous" | "next"; onClick: () => void}) {
  return <button type="button" className={styles.neighbor} data-side={side} onClick={onClick} aria-label={(side === "previous" ? "Previous: " : "Next: ") + game.title}>
    <span className={styles.neighborCover}><Image src={game.boxArt?.front || game.cover} alt="" fill sizes="110px" unoptimized/></span>
    <span className={styles.neighborArrow} aria-hidden="true">{side === "previous" ? "←" : "→"}</span>
    <span className={styles.neighborTitle}>{game.title}</span>
  </button>;
}

function Cartridge({game}: {game: ArcadeGame}) {
  return <span className={styles.cartridge}>
    <span className={styles.sticker}>
      <span className={styles.cartridgeArt}><Image src={game.boxArt?.front || game.cover} alt="" fill sizes="72px" unoptimized/></span>
      <span className={styles.cartridgeType}><small>GOOSE GAMES / 01</small><strong>{game.title}</strong><small>GAME PAK</small></span>
    </span>
  </span>;
}

export function ConsoleArcade() {
  const games = useGameCatalog(arcadeGames);
  const [sort, setSort] = useState<ShelfSort>("curated");
  const ordered = orderShelfGames(games, sort);
  const [caseGame, setCaseGame] = useState<ArcadeGame | null>(null);
  const [loaded, setLoaded] = useState<ArcadeGame | null>(null);
  const [state, setState] = useState<DockState>("empty");
  const [leaving, setLeaving] = useState(false);
  const [spreadFailed,setSpreadFailed] = useState(false);
  const sound = useRef<HTMLAudioElement | null>(null);

  function caseSnap() {
    const audio = sound.current;
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play().catch(() => {}); // Playback is optional if the browser blocks sound.
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const source = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const power = useRef<HTMLAnchorElement>(null);
  const origin = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flight = useRef<Animation | null>(null);
  const busy = useRef(false);
  const isOpen = !!caseGame;
  const index = ordered.findIndex(g => g.id === caseGame?.id);
  const neighbor = (dir: number) => ordered.length > 1 && index >= 0 ? ordered[(index + dir + ordered.length) % ordered.length] : undefined;
  const previous = neighbor(-1), next = neighbor(1);
  const play = choosePlay(loaded);

  useEffect(() => {
    const element = dialog.current;
    if (isOpen && element && !element.open) {
      element.showModal();
      heading.current?.focus({preventScroll:true});
      element.scrollTop = 0;
    } else if (!isOpen && element?.open) element.close();
  }, [isOpen]);
  useEffect(() => () => {
    flight.current?.cancel();
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function select(game: ArcadeGame, button: HTMLButtonElement) {
    if (busy.current) return;
    origin.current = button;
    caseSnap();
    setSpreadFailed(false);
    setCaseGame(game);
  }

  function browse(to: ArcadeGame | undefined) {
    if (busy.current || !to || to.id === caseGame?.id) return;
    caseSnap();
    setSpreadFailed(false);
    setCaseGame(to);
    requestAnimationFrame(() => {
      if (dialog.current) dialog.current.scrollTop = 0;
      heading.current?.focus({preventScroll:true});
    });
  }

  function dismiss() {
    if (busy.current) return;
    dialog.current?.close();
    setCaseGame(null);
    origin.current?.focus({preventScroll:true});
  }

  function insert() {
    if (busy.current || !caseGame || !choosePlay(caseGame)) return;
    busy.current = true;
    setLoaded(caseGame);
    const from = source.current?.getBoundingClientRect();
    setLeaving(true);
    setState("held");
    window.scrollTo({top:0,behavior:"instant"});

    const ready = () => {
      setState("ready");
      busy.current = false;
      requestAnimationFrame(() => power.current?.focus({preventScroll:true}));
    };
    const dock = (animate: boolean) => {
      dialog.current?.close();
      setCaseGame(null);
      setLeaving(false);
      window.scrollTo({top:0,behavior:"instant"});
      if (!animate) { ready(); return; }
      setState("inserting");
      timer.current = setTimeout(ready,630);
    };

    if (!motion() || !from || !flyer.current) { dock(false); return; }
    requestAnimationFrame(() => {
      const cart = flyer.current;
      const target = deck.current?.getBoundingClientRect();
      if (!cart || !target) { dock(false); return; }
      Object.assign(cart.style, {visibility:"visible",left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
      const x = target.left + target.width*.44 - from.left - from.width/2;
      const y = target.top + target.height*.21 - from.top - from.height/2;
      const scale = Math.min(1.18, target.width*.29/from.width);
      const animate = cart.animate([
        {transform:"translate3d(0,0,0) scale(1)",offset:0},
        {transform:"translate3d(0,-35px,0) scale(1.07) rotate(-6deg)",offset:.24},
        {transform:`translate3d(${x}px,${y}px,0) scale(${scale}) rotate(10deg)`,offset:.92},
        {transform:`translate3d(${x}px,${y}px,0) scale(${scale}) rotate(10deg)`,opacity:0,offset:1}
      ], {duration:640,easing:"cubic-bezier(.2,.75,.24,1)",fill:"forwards"});
      flight.current = animate;
      animate.finished.then(() => dock(true), () => {});
    });
  }

  function eject() {
    if (busy.current) return;
    setLoaded(null);
    setState("empty");
    requestAnimationFrame(() => document.getElementById("goose-browse")?.focus({preventScroll:true}));
  }

  return <WorkbenchShell section="console-arcade">
    <div className={styles.room}>
      <section id="goose-console-workbench" className={styles.dock} aria-label="Goose 01 console workbench">
        <div className={styles.dockContent}>
          {!loaded ? <div className={styles.intro}>
            <p className={styles.kicker}><i/> THE GOOSE GAMES ARCADE</p>
            <h1>GOOD<br/>{" "}GAME<span>.</span><br/><em>BAD GOOSE<span>.</span></em></h1>
            <p className={styles.lead}>A shelf of odd little games. Open a case, watch the trailer, then fire up the console.</p>
            <a id="goose-browse" className={styles.primary} href="#collection">Browse the boxes <span aria-hidden="true">↓</span></a>
          </div> : <div className={styles.nowPlaying}>
            <p className={styles.kicker}><i/> {state === "ready" ? "READY TO PLAY" : "LOADING CARTRIDGE"}</p>
            <h1 className={styles.gameTitle}>{loaded.title}</h1>
            <p className={styles.lead}>{loaded.tagline || loaded.description}</p>
            {state === "ready" && play ? <div className={styles.launch}>
              <a ref={power} className={styles.primary} href={play} target="_blank" rel="noopener noreferrer" aria-label={"Play " + loaded.title + " in a new tab"}>▶ Play Game <span aria-hidden="true">↗</span></a>
              <button className={styles.secondary} type="button" onClick={eject}>Eject <span aria-hidden="true">⏏</span></button>
            </div> : <p className={styles.booting} role="status">STARTING SYSTEM…</p>}
            {state === "ready" && <Link className={styles.more} href={gamePageHref(loaded.id)} prefetch={false}>Game page ↗</Link>}
          </div>}
        </div>
        <div className={styles.display} data-state={state}>
          <div ref={deck} className={styles.hardware}>
            <p className={styles.model}>GG/01 <span>HOME ARCADE SYSTEM</span></p>
            <span className={styles.hardwareNo} aria-hidden="true">01<br/>/ AC</span>
            <ConsoleCanvas state={state === "held" ? "empty" : state} title={loaded?.title} cover={loaded?.boxArt?.front || loaded?.cover}/>
            <div className={styles.screen} role="status"><i/><span>{state === "ready" ? "CARTRIDGE READY" : state === "inserting" ? "READING CARTRIDGE" : "SLOT EMPTY"}</span><span className={styles.screenTitle}>{loaded?.title || "Standby"}</span></div>
          </div>
          <div className={styles.displayControls}><ol className={styles.steps} aria-label="Console steps">
            {["Open box","Insert cartridge","Play game"].map((label,i)=><li key={label} aria-current={i===(state==="ready"?2:loaded?1:0)?"step":undefined}><span>{i+1}</span>{label}</li>)}
          </ol></div>
        </div>
      </section>
      <section id="collection" className={styles.collection} aria-label="Game library">
        <div className={styles.collectionTitle}><div><p className={styles.kicker}><i/> THE COLLECTION</p><h2>Pick a box.</h2></div><p>{games.length} games <span aria-hidden="true">/</span> Drag a case to turn it over.</p></div>
        <GameBoxShelf games={games} selectedId={caseGame?.id || loaded?.id || ""} onSelect={select} onSortChange={setSort} openId={caseGame?.id} caseDialogId="goose-case"/>
      </section>

      <audio ref={sound} src="/audio/case-open.wav" preload="auto" hidden />
      <dialog ref={dialog} id="goose-case" className={styles.dialog} data-leaving={leaving} aria-labelledby="goose-case-title"
        onCancel={e => {e.preventDefault(); dismiss();}}
        onClick={e => {if (e.target === e.currentTarget) dismiss();}}
        onKeyDown={e => {
          if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || (e.target instanceof Element && e.target.closest("video,iframe"))) return;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {e.preventDefault(); browse(e.key === "ArrowLeft" ? previous : next);}
        }}>
        {caseGame && <div className={styles.caseScene}>
          {previous && <Neighbor game={previous} side="previous" onClick={() => browse(previous)}/>}
          <article className={styles.casePanel} key={caseGame.id}>
            <header className={styles.caseTop}>
              <h2 ref={heading} tabIndex={-1} className={styles.srOnly} id="goose-case-title">{caseGame.title}</h2>
              <p className={styles.kicker}><i/> GAME CASE {index >= 0 ? String(index+1).padStart(2,"0")+" / "+ordered.length : ""}</p>
              <button onClick={dismiss} className={styles.caseClose} type="button">Close case <span aria-hidden="true">×</span></button>
            </header>
            <div className={styles.caseGrid}>
              <div className={styles.caseOpen} aria-label={caseGame.title + " opened game case"}>
                <div className={styles.hingeLid}>
                  <div className={styles.closedFace} aria-hidden="true">
                    <Image src={caseGame.boxArt?.front || caseGame.cover} alt="" fill sizes="300px" unoptimized/>
                  </div>
                  <div className={styles.leaf}>
                    {caseGame.boxArt?.inside && !spreadFailed && <div className={styles.sleeveArtwork} aria-hidden="true">
                      <Image src={caseGame.boxArt.inside} alt="" fill sizes="500px" unoptimized onError={() => setSpreadFailed(true)}/>
                    </div>}
                    <div className={styles.sleevePaper}>
                      <p className={styles.sleeveLabel}>GAME NOTES</p>
                      <p className={styles.caseCopy} tabIndex={0}>{caseGame.description || caseGame.tagline}</p>
                      <Link className={styles.sleeveLink} href={gamePageHref(caseGame.id)} prefetch={false}>Game page ↗</Link>
                    </div>
                  </div>
                </div>
                <div className={styles.tray}>
                  <div className={styles.recess}>
                    {choosePlay(caseGame) ? <div ref={source} className={styles.cartridgeSeat}><Cartridge game={caseGame}/></div> : <span className={styles.trayText}>PREVIEW ONLY</span>}
                  </div>
                  {choosePlay(caseGame) && <button className={styles.insert} type="button" onClick={insert} disabled={leaving}>Insert cartridge <span aria-hidden="true">↗</span></button>}
                </div>
              </div>
              <CaseTrailer game={caseGame} leaving={leaving}/>
            </div>
          </article>
          {next && <Neighbor game={next} side="next" onClick={() => browse(next)}/>}
        </div>}
        {caseGame && <div ref={flyer} className={styles.flyer} aria-hidden="true"><Cartridge game={caseGame}/></div>}
      </dialog>
    </div>
  </WorkbenchShell>;
}
