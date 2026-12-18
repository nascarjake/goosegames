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

export type ShelfSort = "curated" | "title" | "reverse";
type Preview = { game: ArcadeGame; x: number; y: number; width: number };

export function orderShelfGames(games: ArcadeGame[], sort: ShelfSort) {
  return sort === "curated" ? games : [...games].sort((a,b) =>
    (sort === "title" ? 1 : -1) * a.title.localeCompare(b.title, undefined, {sensitivity:"base"}));
}
export function GameBoxShelf({ games, selectedId, onSelect, onSortChange, openId, caseDialogId }: {
  games: ArcadeGame[]; selectedId: string; onSelect?: (game: ArcadeGame, button: HTMLButtonElement) => void;
  onSortChange?: (sort: ShelfSort) => void; openId?: string; caseDialogId?: string;
}) {
  const [sort, setSort] = useState<ShelfSort>("curated");
  const [opened, setOpened] = useState<string | null>(null);
  const openedPanel = useRef<HTMLElement>(null);
  const openedButton = useRef<HTMLButtonElement | null>(null);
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

  const ordered = orderShelfGames(games, sort);

  return <>
    <div className={styles.shelfTools}><label>Sort games <select value={sort} onChange={event => {
      dismiss();
      const next = event.target.value as ShelfSort;
      setSort(next);
      onSortChange?.(next);
    }}><option value="curated">Arcade order</option><option value="title">Title A–Z</option><option value="reverse">Title Z–A</option></select></label></div>
    {opened && ordered.find(game => game.id === opened) && <OpenCase key={opened} game={ordered.find(game => game.id === opened)!} panel={openedPanel} close={() => { setOpened(null); openedButton.current?.focus({ preventScroll: true }); }} />}
    <ul className={styles.physicalGrid}>
      {ordered.map(game => <li key={game.id}>
        <ShelfCase game={game} selected={game.id === selectedId} expanded={onSelect ? (caseDialogId ? openId : selectedId) === game.id : opened === game.id} controls={caseDialogId ?? (onSelect ? "goose-console-workbench" : undefined)} dialog={!!caseDialogId}
          onPreview={(button, pointer) => { if (!opened) open(game, button, pointer); }}
          onDismiss={dismiss}
          onOpen={button => {
            dismiss();
            if (onSelect) { onSelect(game, button); return; }
            if (opened === game.id) { setOpened(null); return; }
            openedButton.current = button; setOpened(game.id);
            requestAnimationFrame(() => { openedPanel.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); openedPanel.current?.focus({ preventScroll: true }); });
          }} />
      </li>)}
    </ul>
    {preview && createPortal(<ShelfPreview key={preview.game.id} {...preview} />, document.body)}
  </>;
}

function BoxDragCue() {
  return <span className={styles.boxDragCue} data-case-drag-cue aria-hidden="true">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" focusable="false">
      <path d="M20 11a8 8 0 1 0-2.4 6" /><path d="M20 5v6h-6" />
    </svg>
    Click and drag
  </span>;
}

function ShelfCase({ game, selected, expanded, controls, dialog, onOpen, onPreview, onDismiss }: {
  game: ArcadeGame; selected: boolean; expanded: boolean; controls?: string; dialog: boolean;
  onOpen: (button: HTMLButtonElement) => void;
  onPreview: (button: HTMLButtonElement, pointer: boolean) => void; onDismiss: () => void;
}) {
  const scene = useRef<HTMLButtonElement>(null), box = useRef<HTMLSpanElement>(null);
  const turn = useRef<ReturnType<typeof bindBoxTurn> | null>(null);
  useEffect(() => {
    if (!scene.current || !box.current) return;
    const view = bindBoxTurn(scene.current, box.current, () => undefined, { fixedRatio: true, onDrag: onDismiss });
    turn.current = view;
    return () => { view.destroy(); turn.current = null; };
    // Instance geometry is attached to this keyed game card for its lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);
  return <button type="button" className={styles.physicalPick} ref={scene} aria-expanded={expanded} aria-controls={controls} aria-haspopup={dialog ? "dialog" : undefined}
    aria-label={`Open ${game.title} box`} data-selected={selected}
    onPointerEnter={e => { if (e.pointerType === "mouse") onPreview(e.currentTarget, true); }}
    onPointerLeave={onDismiss} onBlur={onDismiss}
    onFocus={e => { if (e.currentTarget.matches(":focus-visible")) onPreview(e.currentTarget, false); }}
    onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); onDismiss(); if (!e.repeat) turn.current?.flip(); } }}
    onClick={e => { if (!turn.current?.shouldSuppressClick(e.nativeEvent)) onOpen(e.currentTarget); }}>
    <BoxDragCue />
    <span ref={box} className={styles.physicalCase} aria-hidden="true">
      <span className={styles.physicalFront} data-box-front><Cover key={game.cover} game={game} sizes="200px" /></span>
      <span className={styles.physicalBack} data-box-back><span className={styles.fallback}>{game.title}</span><Panel src={game.boxArt?.back} className={styles.physicalBackArt} /></span>
      <span className={styles.physicalHinge}>{game.title}<Panel src={game.boxArt?.spine} className={styles.spineArt} /></span>
      <span className={styles.physicalOuterEdge} />
    </span>
  </button>;
}

function OpenCase({ game, panel, close }: { game: ArcadeGame; panel: React.RefObject<HTMLElement | null>; close: () => void }) {
  const [failed, setFailed] = useState(false);
  const still = game.screenshots[0]?.src || game.cover;
  const video = game.video?.type === "mp4" && !game.video.embedNotice ? game.video.src : null;
  const play = game.playUrl || game.embedUrl;
  return <section ref={panel} tabIndex={-1} className={styles.openStage} aria-label={`${game.title} opened game case`}
    onKeyDown={e => { if (e.key === "Escape") close(); }}>
    <div className={styles.stageTools}><strong>{game.title}</strong><button type="button" onClick={close}>Close case</button></div>
    <div className={styles.stageContent}>
      <div className={styles.openCase}>
        {game.boxArt?.inside ? <Panel src={game.boxArt.inside} className={styles.insideSpread} /> :
          <div className={styles.booklet}><Cover game={game} sizes="170px" /></div>}
        <div className={styles.cartridgeBay}>
          {play ? <a className={styles.cartridge} href={play} target="_blank" rel="noopener noreferrer" aria-label={`Play ${game.title} in a new tab`}>
            <span className={styles.cartSticker}><Panel src={game.cover} className={styles.cartArt} /></span>
            <span className={styles.cartRibs} aria-hidden="true" /><strong>▶ Play</strong>
          </a> : <span className={styles.cartUnavailable}>Preview only</span>}
        </div>
      </div>
      <div className={styles.stagePreview}>
        <div className={styles.stageMedia}>
          {video && !failed ? <video key={video} src={video} poster={still} muted autoPlay playsInline controls preload="metadata" onError={() => setFailed(true)} /> :
            <Panel src={still} className={styles.hoverStill} />}
        </div>
        <p>{game.tagline || game.description}</p>
        <Link href={gamePageHref(game.id)} prefetch={false}>Game page ↗</Link>
      </div>
    </div>
  </section>;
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
      <BoxDragCue />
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
