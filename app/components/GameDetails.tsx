"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { accentText, fallbackPalette, safeThemeAsset } from "../lib/game-page-theme";
import { useSearchParams } from "next/navigation";
import { arcadeGames, gamePageHref } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { gameCreator, gooseDevelopment } from "../lib/game-creator";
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
  return <GameFeature key={game.id} game={game} games={games} />;
}

type Entry = (typeof arcadeGames)[number];
function GameFeature({game,games}: {game: Entry; games: Entry[]}) {
  const index = games.indexOf(game);
  const moreGames = [1, 2, 3].map(offset => games[(index + offset) % games.length]).filter(item => item.id !== game.id);
  const play = game.playUrl ?? game.embedUrl;
  const creator = gameCreator(game);
  const development = gooseDevelopment(game);
  const { hero, wordmark, avatar, logo, clips = [], ...custom } = game.pageTheme ?? {};
  const theme = { ...fallbackPalette(game.id, game.genre), ...custom };
  const art = hero || safeThemeAsset(game.cartridgeArt, "https://jakedoesdev.com") || safeThemeAsset(game.screenshots[0]?.src, "https://jakedoesdev.com") || safeThemeAsset(game.cover, "https://jakedoesdev.com");
  const [choice,setChoice] = useState("");
  const [failedMark,setFailedMark] = useState<string>();
  const [failedArt,setFailedArt] = useState<string>();
  const [failedAvatar,setFailedAvatar] = useState<string>();
  const [failedLogo,setFailedLogo] = useState<string>();
  const current = clips.find(clip => clip.src === choice);
  const defaultClip = !game.video ? clips.find(clip=>clip.aspect === "wide") ?? clips[0] : undefined;
  const clip = current ?? defaultClip;
  const activeGame = clip ? { ...game, video: { type: "mp4" as const, src: clip.src, externalUrl: clip.src } } : game;
  const displayMark = wordmark && failedMark !== wordmark;
  const vars = { "--game-accent": theme.accent, "--game-accent-text": accentText(theme.accent), "--game-background": theme.background } as CSSProperties;
  return <WorkbenchShell compact><div className={styles.themed} style={vars} data-font={theme.font} data-game-theme={game.id}><div className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Breadcrumb"><Link href="/#collection">← All games</Link><span>/</span><span>{game.title}</span></nav>
    <header className={styles.featureHero} data-has-art={!!art}>
      {art && failedArt !== art && <Image src={art} alt="" fill unoptimized sizes="(max-width: 900px) 100vw, 1400px" className={styles.heroArt} onError={()=>setFailedArt(art)} />}
      <div className={styles.heroCopy}>
        <p className={styles.featureLabel}>{logo && failedLogo !== logo && <Image src={logo} alt="" width={40} height={40} unoptimized onError={()=>setFailedLogo(logo)} />}<span>GOOSE GAMES / {game.genre}</span></p>
        <h1>{displayMark ? <><span className={styles.srOnly}>{game.title}</span><Image src={wordmark} alt="" width={550} height={124} unoptimized onError={()=>setFailedMark(wordmark)} className={styles.featureMark} /></> : game.title}</h1>
        {game.tagline && <p className={styles.featureTagline}>{game.tagline}</p>}
      </div>
    </header>
    <div className={styles.showcase}>
      <div className={styles.launchArea}>
        {play ? <a className={styles.bigPlay} href={play} target="_blank" rel="noopener noreferrer" aria-label={`Play ${game.title} in a new tab`}><span className={styles.playGlyph} aria-hidden="true">▶</span><span>Play Now<small>OPENS IN A NEW TAB</small></span><span className={styles.launchArrow} aria-hidden="true">↗</span></a>
          : <p className={styles.previewOnly}>Preview only · No public playable build is available.</p>}
      </div>
      <div className={styles.mainPlayer}>
        <GamePlayer key={activeGame.video?.src ?? game.id} game={activeGame} poster={clip?.poster ?? art} portrait={clip?.aspect === "tall"} previewOnly />
        {clips.length > 0 && <section className={styles.clips} aria-label="Gameplay clips">
          <div className={styles.clipHeader}><h2>Gameplay clips</h2>{game.video && <button type="button" onClick={()=>setChoice("")} aria-pressed={!current}>Main trailer</button>}</div>
          <ul>{clips.map(item => <li key={item.src + item.aspect}><button type="button" onClick={()=>setChoice(item.src)} aria-pressed={clip?.src === item.src}>
            {item.poster && <Image src={item.poster} width={160} height={90} unoptimized alt="" loading="lazy" />}
            <span>{item.title.replace(/\s*[·|–-]\s*(?:16:9|9:16)$/, "")} <small>{item.aspect === "tall" ? "9:16" : "16:9"}</small></span>
          </button></li>)}</ul>
        </section>}
      </div>
      <aside className={styles.gameCard + " " + styles.boxAside} aria-label="Game box">
        <GameBoxViewer key={game.id} game={game} />
        {avatar && failedAvatar !== avatar && <div className={styles.avatar}><Image src={avatar} width={52} height={52} unoptimized alt="" onError={()=>setFailedAvatar(avatar)} /><span>From the game</span></div>}
        <div className={styles.cardBody}>
          <dl><div><dt>Genre</dt><dd>{game.genre}</dd></div><div><dt>{development ? "Original creator" : "Creator"}</dt><dd>{creator.href ? <a href={creator.href} target="_blank" rel="noreferrer">{creator.label} ↗</a> : creator.label}</dd></div>{development && <div><dt>Development</dt><dd><a href="https://jakedoesdev.com" target="_blank" rel="noreferrer">Goose Games ↗</a><br />{development}</dd></div>}</dl>
          {game.caseStudy && <a className={styles.story} href={game.caseStudy} target="_blank" rel="noreferrer">Read the project story ↗</a>}
        </div>
      </aside>
      <div className={styles.detailDescription}>
        <section className={styles.about} aria-labelledby="about-game"><p className="eyebrow">THE GAME</p><h2 id="about-game">{game.tagline}</h2><GameDescription description={game.description} className={styles.featureList} />{game.controlsHint && <p className={styles.controlNote}>{game.controlsHint}</p>}</section>
        <GameGallery game={game} />
      </div>
    </div>
    <section className={styles.more} aria-labelledby="more-games"><div><p className="eyebrow">KEEP EXPLORING</p><h2 id="more-games">Another cartridge?</h2><Link href="/#collection">View all {games.length} games ↗</Link></div><div className={styles.moreGrid}>{moreGames.map(item => <Link key={item.id} href={gamePageHref(item.id)}><Image src={item.cover} alt="" width={160} height={240} unoptimized /><span><small>{item.genre}</small><strong>{item.title}</strong></span></Link>)}</div></section>
  </div></div></WorkbenchShell>;
}
