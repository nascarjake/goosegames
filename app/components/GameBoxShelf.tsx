"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gamePageHref, type ArcadeGame } from "../data/arcade";
import { bindBoxTurn } from "./boxTurn";
import styles from "./GameBoxShelf.module.css";

function Panel({ src, className }: { src?: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <Image className={className} src={src} alt="" fill sizes="400px" unoptimized onError={() => setFailed(true)} />;
}

function Cover({ game, sizes, eager = false }: { game: ArcadeGame; sizes: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <span className={styles.art}>
      {!loaded && <span className={styles.fallback} aria-hidden="true">{game.title}</span>}
      {game.cover && !broken && <Image src={game.cover} alt="" fill sizes={sizes} loading={eager ? "eager" : "lazy"} unoptimized onLoad={() => setLoaded(true)} onError={() => setBroken(true)} />}
    </span>
  );
}

type ShelfSort = "curated" | "title" | "reverse";
type Preview = { game: ArcadeGame; x: number; y: number; width: number };

export function GameBoxShelf({ games, selectedId }: { games: ArcadeGame[]; selectedId: string }) {
  const [sort, setSort] = useState<ShelfSort>("curated");
  const [preview, setPreview] = useState<Preview | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function dismiss() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setPreview(null);
  }

  useEffect(() => {
    const close = () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
      setPreview(null);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, { passive: true, capture: true });
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, []);

  function open(game: ArcadeGame, target: HTMLElement, pointer: boolean) {
    dismiss();
    if (!matchMedia("(min-width: 760px) and (min-height: 430px)").matches ||
        (pointer && !matchMedia("(any-hover: hover) and (any-pointer: fine)").matches)) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      const bounds = target.getBoundingClientRect();
      if (!target.isConnected || (!pointer && !target.matches(":focus-visible"))) return;
      const width = 300;
      const beside = bounds.right + width + 12 <= window.innerWidth - 12;
      const x = Math.max(12, Math.min(window.innerWidth - width - 12, beside ? bounds.right + 10 : bounds.left - width - 10));
      const y = Math.max(12, Math.min(window.innerHeight - 375, bounds.top + 4));
      setPreview({ game, x, y, width });
    }, pointer ? 320 : 0);
  }

  const ordered = sort === "curated" ? games : [...games].sort((a, b) =>
    (sort === "title" ? 1 : -1) * a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
  );

  return <>
    <div className={styles.shelfTools}><label>Sort games <select value={sort} onChange={event => {
      dismiss();
      setSort(event.target.value as ShelfSort);
    }}><option value="curated">Arcade order</option><option value="title">Title A–Z</option><option value="reverse">Title Z–A</option></select></label></div>
    <ul className={styles.grid}>
      {ordered.map(game => <li key={game.id}>
        <Link className={styles.pick} href={gamePageHref(game.id)} prefetch={false} data-selected={game.id === selectedId} aria-label={game.title}
          onPointerEnter={event => { if (event.pointerType === "mouse") open(game, event.currentTarget, true); }}
          onPointerLeave={dismiss} onBlur={dismiss} onClick={dismiss}
          onFocus={event => { if (event.currentTarget.matches(":focus-visible")) open(game, event.currentTarget, false); }}>
          <span className={styles.package}>
            <span className={styles.shelfSpine} aria-hidden="true">{game.boxArt?.spine ? <Panel key={game.boxArt.spine} src={game.boxArt.spine} className={styles.spineArt} /> : game.title}</span>
            <Cover key={game.cover} game={game} sizes="(max-width: 600px) 45vw, 20vw" />
          </span>
        </Link>
      </li>)}
    </ul>
    {preview && createPortal(<ShelfPreview key={preview.game.id} {...preview} />, document.body)}
  </>;
}

function ShelfPreview({ game, x, y, width }: Preview) {
  const [failed, setFailed] = useState(false);
  const clip = game.video?.type === "mp4" && game.video.src && !game.video.embedNotice;
  const still = game.screenshots[0]?.src || game.cover;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return <aside className={styles.hoverPreview} aria-hidden="true" style={{ left: x, top: y, width }}>
    <div className={styles.hoverMedia}>
      {clip && !failed && !reduceMotion ? <video src={game.video?.src} poster={still} muted playsInline autoPlay loop preload="metadata" onError={() => setFailed(true)} />
        : still && <Panel src={still} className={styles.hoverStill} />}
    </div>
    <div className={styles.hoverCopy}>
      <span>{game.genre}</span><h3>{game.title}</h3>
      <p>{game.tagline || game.description}</p>
    </div>
  </aside>;
}

export function GameBoxViewer({ game }: { game: ArcadeGame }) {
  const [back, setBack] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const boxView = useRef<HTMLDivElement>(null);
  const turn = useRef<ReturnType<typeof bindBoxTurn> | null>(null);
  const box = useId();
  useEffect(() => {
    if (!scene.current || !boxView.current) return;
    const view = bindBoxTurn(scene.current, boxView.current, setBack);
    turn.current = view;
    return () => { view.destroy(); turn.current = null; };
  }, [game.id]);
  return <div className={styles.inlineViewer}>
    <div className={styles.scene} ref={scene}>
      <div id={box} className={styles.case} ref={boxView}>
        <div className={styles.front} data-box-front aria-hidden={back}><Cover key={game.boxArt?.front || game.cover} game={{...game, cover: game.boxArt?.front || game.cover}} eager sizes="(max-width: 600px) 70vw, 265px" /></div>
        <span className={styles.boxSpine} aria-hidden="true">{game.title}<Panel key={game.boxArt?.spine} src={game.boxArt?.spine} className={styles.spineArt} /></span>
        <div className={styles.back} data-box-back aria-hidden={!back}>
          <span>{game.genre}</span><h3>{game.title}</h3>{game.tagline && <strong>{game.tagline}</strong>}
          <p>{game.description || "No description yet."}</p>
          <Panel key={game.boxArt?.back} src={game.boxArt?.back} className={styles.backArt} />
        </div>
      </div>
    </div>
    <p className={styles.dragHint}>Drag to turn the box</p>
    <div className={styles.inlineControls}><button type="button" aria-controls={box} aria-pressed={back} onClick={() => turn.current?.flip()}>{back ? "Show front cover" : "Show back cover"}</button></div>
  </div>;
}
