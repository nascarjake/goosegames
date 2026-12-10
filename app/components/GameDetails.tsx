"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { arcadeGames, gamePageHref } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { GameGallery } from "./GameGallery";
import { GameDescription } from "./GameDescription";
import { GamePlayer } from "./GamePlayer";
import { GameBoxViewer } from "./GameBoxShelf";
import { WorkbenchShell } from "./WorkbenchShell";
import styles from "../games/[slug]/page.module.css";

export function GameDetailsFromQuery() {
  const searchParams = useSearchParams();
  return <GameDetails gameId={searchParams.get("game")} />;
}

export function GameDetails({ gameId }: { gameId: string | null }) {
  const games = useGameCatalog(arcadeGames);
  const game = games.find((item) => item.id === gameId);
  if (!game) {
    return <WorkbenchShell compact><div className={styles.page}><nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/#collection">← All games</Link></nav><header className={styles.heading}><div><p className="eyebrow">GOOSE GAMES</p><h1>Cartridge not found</h1><p>Try the arcade collection for the latest published catalog.</p></div></header></div></WorkbenchShell>;
  }
  const index = games.indexOf(game);
  const moreGames = [1, 2, 3].map(offset => games[(index + offset) % games.length]).filter(item => item.id !== game.id);
  const play = game.playUrl ?? game.embedUrl;
  return <WorkbenchShell compact><div className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/#collection">← All games</Link><span>/</span><span>{game.title}</span></nav>
    <header className={styles.heading}><div><p className="eyebrow">GOOSE GAMES / {game.genre}</p><h1>{game.title}</h1><p>{game.tagline}</p></div></header>
    <div className={styles.showcase}>
      <div className={styles.launchArea}>
        {play ? <a className={styles.bigPlay} href={play} target="_blank" rel="noopener noreferrer" aria-label={`Play ${game.title} in a new tab`}><span className={styles.playGlyph} aria-hidden="true">▶</span><span>Play Now<small>OPENS IN A NEW TAB</small></span><span className={styles.launchArrow} aria-hidden="true">↗</span></a>
          : <p className={styles.previewOnly}>Preview only · No public playable build is available.</p>}
      </div>
      <div className={styles.mainPlayer}>
        <GamePlayer key={game.id} game={game} previewOnly />
      </div>
      <aside className={styles.gameCard + " " + styles.boxAside} aria-label="Game box">
        <GameBoxViewer key={game.id} game={game} />
        <div className={styles.cardBody}>
          <dl><div><dt>Genre</dt><dd>{game.genre}</dd></div><div><dt>Creator</dt><dd><a href="https://jakedoesdev.com" target="_blank" rel="noreferrer">Goose Games ↗</a></dd></div></dl>
          {game.caseStudy && <a className={styles.story} href={game.caseStudy} target="_blank" rel="noreferrer">Read the project story ↗</a>}
        </div>
      </aside>
      <div className={styles.detailDescription}>
        <section className={styles.about} aria-labelledby="about-game"><p className="eyebrow">THE GAME</p><h2 id="about-game">{game.tagline}</h2><GameDescription description={game.description} className={styles.featureList} />{game.controlsHint && <p className={styles.controlNote}>{game.controlsHint}</p>}</section>
        <GameGallery game={game} />
      </div>
    </div>
    <section className={styles.more} aria-labelledby="more-games"><div><p className="eyebrow">KEEP EXPLORING</p><h2 id="more-games">Another cartridge?</h2><Link href="/#collection">View all {games.length} games ↗</Link></div><div className={styles.moreGrid}>{moreGames.map(item => <Link key={item.id} href={gamePageHref(item.id)}><Image src={item.cover} alt="" width={160} height={240} unoptimized /><span><small>{item.genre}</small><strong>{item.title}</strong></span></Link>)}</div></section>
  </div></WorkbenchShell>;
}
