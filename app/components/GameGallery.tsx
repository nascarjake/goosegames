"use client";

import Image from "next/image";
import { useState } from "react";
import type { ArcadeGame } from "../data/arcade";
import styles from "./GamePlayer.module.css";

export function GameGallery({ game }: { game: ArcadeGame }) {
  const [selected, setSelected] = useState(0);
  return <>
    {game.screenshots.length > 0 && <section className={styles.gallery} aria-labelledby="screenshots-heading"><p className="eyebrow">A LOOK INSIDE</p><h2 id="screenshots-heading">Screenshots</h2><figure><div className={styles.screenshot}><Image src={game.screenshots[selected].src} alt={game.screenshots[selected].alt} fill sizes="(max-width: 900px) 100vw, 70vw" /></div><figcaption>{game.screenshots[selected].alt}</figcaption></figure>{game.screenshots.length > 1 && <div className={styles.thumbnails}>{game.screenshots.map((shot, index) => <button key={shot.src} onClick={() => setSelected(index)} aria-label={`Show screenshot ${index + 1}: ${shot.alt}`} aria-pressed={index === selected}><Image src={shot.src} alt="" width={160} height={90} /></button>)}</div>}</section>}
  </>;
}
