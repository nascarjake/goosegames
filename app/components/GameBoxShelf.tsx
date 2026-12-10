"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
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

export function GameBoxShelf({ games, selectedId }: { games: ArcadeGame[]; selectedId: string }) {
  return <ul className={styles.grid}>
    {games.map(game => <li key={game.id}>
      <Link className={styles.pick} href={gamePageHref(game.id)} prefetch={false} data-selected={game.id === selectedId} aria-label={game.title}>
        <span className={styles.package}>
          <span className={styles.shelfSpine} aria-hidden="true">{game.boxArt?.spine ? <Panel key={game.boxArt.spine} src={game.boxArt.spine} className={styles.spineArt} /> : game.title}</span>
          <Cover key={game.cover} game={game} sizes="(max-width: 600px) 45vw, 20vw" />
        </span>
      </Link>
    </li>)}
  </ul>;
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
