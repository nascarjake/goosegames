"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ArcadeGame } from "../data/arcade";
import styles from "./GamePlayer.module.css";
import { useGameVideo } from "../lib/game-catalog";

type ModelTool = { name: string; description: string; inputSchema: object; annotations: { readOnlyHint: boolean }; execute: (input: unknown) => Promise<unknown> };
type ModelDocument = Document & { modelContext?: { registerTool: (tool: ModelTool, options: { signal: AbortSignal }) => void | Promise<void> } };

function youtubeAutoplay(src: string) {
  const url = new URL(src);
  url.searchParams.set("autoplay", "1");
  url.searchParams.set("mute", "1");
  url.searchParams.set("playsinline", "1");
  return url.href;
}

export function GamePlayer({ game, refreshVideo = false, previewOnly = false, poster, portrait = false }: { game: ArcadeGame; refreshVideo?: boolean; previewOnly?: boolean; poster?: string; portrait?: boolean }) {
  const video = useGameVideo(game, refreshVideo);
  const [failedVideo, setFailedVideo] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const screen = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  function start() { setLoading(true); setFailed(false); setPlaying(true); }
  function stop() { setPlaying(false); setLoading(false); setFailed(false); }
  useEffect(() => {
    const onFullscreen = () => setFullscreen(document.fullscreenElement === screen.current);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);
  useEffect(() => {
    if (!loading) return;
    const timeout = setTimeout(() => { setLoading(false); setNotice("Taking a while? You can open the game in a new tab below."); }, 15000);
    return () => clearTimeout(timeout);
  }, [loading]);
  useEffect(() => {
    const context = (document as ModelDocument).modelContext;
    if (previewOnly || !game.embedUrl || !context?.registerTool) return;
    const lifecycle = new AbortController();
    try {
      void Promise.resolve(context.registerTool({
        name: "set_game_playback",
        description: `Start or stop the ${game.title} browser game on this page. Starting loads the game's external host.`,
        inputSchema: { type: "object", properties: { action: { type: "string", enum: ["start", "stop"] } }, required: ["action"], additionalProperties: false },
        annotations: { readOnlyHint: false },
        async execute(input) {
          if (!input || typeof input !== "object" || !("action" in input) || !["start", "stop"].includes(String(input.action)) || Object.keys(input).length !== 1) throw new Error("Choose action start or stop.");
          const action = input.action;
          if (action === "start") start(); else stop();
          await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
          return { game: game.id, state: action === "start" ? "started" : "stopped" };
        },
      }, { signal: lifecycle.signal })).catch(() => {});
    } catch { /* Standard browsers can use the visible controls. */ }
    return () => lifecycle.abort();
  }, [game.id, game.title, game.embedUrl, previewOnly]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (screen.current?.requestFullscreen) await screen.current.requestFullscreen();
      else setNotice("Fullscreen is unavailable in this browser. Open the game in a new tab for more space.");
    } catch { setNotice("Fullscreen is unavailable. You can open the game in a new tab."); }
  }

  return <section className={styles.machine} aria-label={`${game.title} player`}>
    <div className={styles.rail}><span><i /> {playing ? "NOW PLAYING" : video ? "GAME TRAILER" : game.playUrl ? "READY PLAYER ONE" : "IN THE SHOWCASE"}</span><span>GOOSE GAMES</span></div>
    <div className={styles.screen} ref={screen}>
      <div className={styles.viewport} data-media={video && !playing ? "trailer" : undefined} data-portrait={portrait && !playing ? "true" : undefined}>
        {playing && game.embedUrl ? <>
          <iframe ref={frame} title={`Play ${game.title}`} src={game.embedUrl} allow="autoplay; fullscreen; gamepad" allowFullScreen sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-downloads" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => { setLoading(false); frame.current?.focus(); }} onError={() => { setLoading(false); setFailed(true); }} />
          {loading && <p className={styles.loading} role="status">Loading {game.title}…</p>}
          {failed && <div className={styles.failure} role="alert"><p>The game couldn’t load here.</p><a href={game.playUrl ?? game.embedUrl} target="_blank" rel="noreferrer">Open the game in a new tab ↗</a></div>}
        </> : video ? (
          video.embedNotice || failedVideo === video.src ? (
            <div className={styles.failure}>
              <p>{video.embedNotice || "The trailer couldn’t load here."}</p>
              <a href={video.externalUrl} target="_blank" rel="noreferrer">Watch trailer in a new tab ↗</a>
            </div>
          ) : video.type === "mp4" ? (
            <video key={video.src} src={video.src} poster={poster} controls autoPlay muted playsInline preload="metadata"
              aria-label={`${game.title} trailer`} onError={() => setFailedVideo(video.src)} />
          ) : (
            <iframe title={`${game.title} trailer`} src={youtubeAutoplay(video.src)}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin" />
          )
        ) : <div className={styles.poster}>
          <Image src={poster || game.screenshots[0]?.src || game.cover} alt="" fill sizes="(max-width: 900px) 100vw, 75vw" className={styles.backdrop} unoptimized priority />
          <div><p>{game.genre}</p><h2>{game.title}</h2>{previewOnly ? <span className={styles.archive}>NO TRAILER YET</span> : game.embedUrl ? <button onClick={start}><span aria-hidden="true">▶</span> Play game</button> : game.playUrl ? <a href={game.playUrl} target="_blank" rel="noreferrer">Play game ↗</a> : <span className={styles.archive}>FROM THE ARCHIVE</span>}<small>{previewOnly ? null : game.embedUrl ? "Loads when you press play." : game.playUrl ? "Opens in a new tab." : game.id === "daho" ? "An idea worth keeping." : "Take a look inside the game."}</small></div>
        </div>}
      </div>
      <div className={styles.controls}><span>{playing ? game.title : video ? "TRAILER" : "PICK A GAME. MAKE A LITTLE TIME."}</span><div>{playing && <button onClick={stop}>Stop game</button>}{!previewOnly && !playing && video && game.embedUrl && <button onClick={start}>Play here</button>}<button onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen ↙" : "Fullscreen ↗"}</button></div></div>
    </div>
    <div className={styles.footnote}>{previewOnly ? <p>{video ? "Trailer preview" : "Game artwork"}</p> : game.playUrl ? <><p>Game not loading? <a href={game.playUrl} target="_blank" rel="noreferrer">Play in a new tab ↗</a></p><span>Hosted by the game’s creator</span></> : <p>No public browser build available.</p>}{video && !video.embedNotice && failedVideo !== video.src && <a href={video.externalUrl} target="_blank" rel="noreferrer">Open trailer ↗</a>}</div>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
  </section>;
}
