"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { ArcadeGame } from "../data/arcade";
import { bindBoxTurn } from "./boxTurn";
import styles from "./GameBoxShelf.module.css";

const gameHref = (game: ArcadeGame) => game.id === "orbital-smash" && game.playUrl ? game.playUrl : `/play/?game=${encodeURIComponent(game.id)}`;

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

export function GameBoxShelf({ games, selectedId }: { games: ArcadeGame[]; selectedId: string }) {
  const [pickedId, setPickedId] = useState<string>();
  const [back, setBack] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const boxView = useRef<HTMLDivElement>(null);
  const turn = useRef<ReturnType<typeof bindBoxTurn> | null>(null);
  const heading = useId();
  const box = useId();
  const picked = games.find(game => game.id === pickedId);
  const status = (game: ArcadeGame) => game.playUrl ? "Playable" : game.id === "daho" ? "Archive" : "Preview";
  useEffect(() => {
    if (picked && !dialog.current?.open) dialog.current?.showModal();
    if (!picked && dialog.current?.open) dialog.current.close();
  }, [picked]);

  useEffect(() => {
    if (!pickedId || !scene.current || !boxView.current) return;
    const view = bindBoxTurn(scene.current, boxView.current, setBack);
    turn.current = view;
    return () => { view.destroy(); turn.current = null; };
  }, [pickedId]);

  return <>
    <ul className={styles.grid}>
      {games.map(game => (
        <li key={game.id}>
          <button className={styles.pick} type="button" data-selected={game.id === selectedId}
            aria-label={`Inspect box for ${game.title}`} aria-haspopup="dialog" onClick={() => { setBack(false); setPickedId(game.id); }}>
            <span className={styles.package}>
              <span className={styles.shelfSpine} aria-hidden="true">{game.title}<Panel key={game.boxArt?.spine} src={game.boxArt?.spine} className={styles.spineArt} /></span>
              <Cover key={game.cover} game={game} sizes="(max-width: 600px) 45vw, 20vw" />
            </span>
            <span className={styles.label}><span>{game.genre}</span><strong>{game.title}</strong></span>
          </button>
          <div className={styles.quick}>{game.playUrl
            ? <Link aria-label={`Play ${game.title}`} href={gameHref(game)}>Play ↗</Link>
            : <span>{status(game)}</span>}</div>
        </li>
      ))}
    </ul>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={heading} onClose={() => setPickedId(undefined)}>
      {picked && <>
        <header className={styles.header}>
          <h2 id={heading}>{picked.title}</h2>
          <button type="button" autoFocus onClick={() => dialog.current?.close()}>Close</button>
        </header>
        <div className={styles.scene} ref={scene}>
          <div id={box} className={styles.case} ref={boxView}>
            <div className={styles.front} data-box-front aria-hidden={back}><Cover key={picked.boxArt?.front || picked.cover} game={{...picked, cover: picked.boxArt?.front || picked.cover}} eager sizes="(max-width: 600px) 90vw, 500px" /></div>
            <span className={styles.boxSpine} aria-hidden="true">{picked.title}<Panel key={picked.boxArt?.spine} src={picked.boxArt?.spine} className={styles.spineArt} /></span>
            <div className={styles.back} data-box-back aria-hidden={!back}>
              <span>{picked.genre} · {status(picked)}</span>
              <h3>{picked.title}</h3>
              {picked.tagline && <strong>{picked.tagline}</strong>}
              <p>{picked.description || "No description yet."}</p>
              <Panel key={picked.boxArt?.back} src={picked.boxArt?.back} className={styles.backArt} />
            </div>
          </div>
        </div>
        <p className={styles.dragHint}>Drag the box to turn it over</p>
        <footer className={styles.footer}>
          <button type="button" aria-controls={box} aria-pressed={back} onClick={() => turn.current?.flip()}>{back ? "Show front cover" : "Show back cover"}</button>
          <Link href={gameHref(picked)}>{picked.playUrl ? "Play game ↗" : "View game ↗"}</Link>
        </footer>
      </>}
    </dialog>
  </>;
}
