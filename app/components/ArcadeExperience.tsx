"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { arcadeGames, studioCartridge } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { Icon } from "./WorkbenchIcons";
import { WorkbenchShell, WorkspaceToolbar } from "./WorkbenchShell";
import { ArcadeScreen } from "./ArcadeScreen";
import { ArcadeMedia, type ArcadeMediaHandle } from "./ArcadeMedia";
import styles from "./ArcadeExperience.module.css";

function Screws() {
  return (
    <>
      <i className={styles.screw} />
      <i className={styles.screw} />
      <i className={styles.screw} />
      <i className={styles.screw} />
    </>
  );
}

export function ArcadeExperience() {
  const games = useGameCatalog(arcadeGames);
  const cartridges = [
    {
      ...studioCartridge,
      description: `${games.length} games. Plenty of curiosity. Browse the cartridges, watch real gameplay, or load a browser game right here.`,
    },
    ...games,
  ];
  const [selected, setSelected] = useState(0);
  const [sound, setSound] = useState(false);
  const [honks, setHonks] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [inserted, setInserted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const insertTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const media = useRef<ArcadeMediaHandle>(null);
  const cabinet = useRef<HTMLElement>(null);
  const cartridge = cartridges[selected];
  const running = remaining > 0;
  const shelfStart = Math.min(
    Math.floor(selected / 3) * 3,
    Math.max(0, cartridges.length - 3),
  );
  const visibleCartridges = cartridges.slice(shelfStart, shelfStart + 3);

  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  useEffect(
    () => () => {
      if (insertTimer.current) clearTimeout(insertTimer.current);
      void audio.current?.close();
    },
    [],
  );

  function select(index: number) {
    setSelected((index + cartridges.length) % cartridges.length);
    setRemaining(0);
    setInserted(false);
    setAnnouncement("");
  }
  function playSound() {
    if (!sound) return;
    const context = audio.current ?? new AudioContext();
    audio.current = context;
    void context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(360, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      180,
      context.currentTime + 0.16,
    );
    gain.gain.setValueAtTime(0.07, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.21);
  }
  function insertCartridge() {
    setInserted(true);
    setHonks((count) => count + 1);
    setAnnouncement(
      `${cartridge.title} inserted. ${selected === 0 ? "Welcome to the arcade." : "Opening preview."}`,
    );
    if (selected !== 0) media.current?.open();
    playSound();
    if (insertTimer.current) clearTimeout(insertTimer.current);
    insertTimer.current = setTimeout(() => setInserted(false), 400);
  }
  function demo() {
    if (selected !== 0) {
      media.current?.open();
      return;
    }
    setRemaining(running ? 0 : 10);
    setAnnouncement(
      running
        ? "Demo stopped."
        : `Playing a ten-second ${cartridge.title} visual demo.`,
    );
    if (!running) playSound();
  }

  return (
    <WorkbenchShell section="arcade">
      <WorkspaceToolbar label="Goose Games Arcade">
        <span className="toolbar-label">PICK A CARTRIDGE. PRESS START.</span>
        <a
          className="toolbar-link"
          href="https://goosegames.dev"
          target="_blank"
          rel="noreferrer"
        >
          GooseGames.dev <Icon name="external" size={13} />
        </a>
      </WorkspaceToolbar>
      <div className="arcade-hero">
        <div className="hero-copy">
          <p className="eyebrow">SMALL STUDIO. BIG PLAY ENERGY.</p>
          <h2>INSERT CURIOSITY.<br /><em>PRESS PLAY.</em></h2>
          <p>A collection of curious little games. Swing a chain, sink a shot, find your rhythm. There’s always another run.</p>
          <a href="#collection">Find your next game <span aria-hidden="true">↓</span></a>
          <div className="hero-stats"><span><strong>{games.length}</strong>GAMES & EXPERIMENTS</span><span><strong>{games.filter(game => game.playUrl).length}</strong>PLAY IN YOUR BROWSER</span></div>
        </div>
      <div className={styles.stage}>
        <div className={styles.blueStripe} aria-hidden="true" />
        <div className={styles.yellowStripe} aria-hidden="true" />
        <section
          ref={cabinet}
          tabIndex={-1}
          className={styles.machine}
          aria-label="Goose Games arcade cabinet"
        >
          <div className={styles.outerShell} aria-hidden="true" />
          <header className={styles.marquee}>
            <span className={styles.marqueeBolt} />
            <h1>ARCADE MODE</h1>
            <p>
              SAME SKILLS.
              <br />
              MORE FUN.
            </p>
            <span className={styles.slashes} aria-hidden="true">
              {"///"}
            </span>
          </header>
          <div className={styles.marqueeRail}>
            <i />
            <span>
              GAMES <b>✦</b> EXPERIMENTS <b>✦</b> PLAYABLE IDEAS
            </span>
          </div>
          <div className={styles.shelf}>
            <div
              className={styles.cartridges}
              role="group"
              aria-label="Choose a cartridge"
            >
              {visibleCartridges.map((item, slot) => {
                const index = shelfStart + slot;
                return (
                  <button
                    key={item.id}
                    className={styles.cartridge}
                    data-selected={selected === index}
                    data-inserted={selected === index && inserted}
                    onClick={() => select(index)}
                    aria-pressed={selected === index}
                    aria-label={`Select ${item.title}`}
                  >
                    <span className={styles.cartridgeNotch} />
                    <span className={styles.labelFrame}>
                      <Image
                        src={item.cover}
                        alt=""
                        fill
                        sizes="(max-width: 620px) 29vw, (max-width: 1100px) 21vw, 25vw"
                        priority
                        unoptimized
                      />
                    </span>
                    <span
                      className={styles.cartridgeStatus}
                      data-game={item.id}
                    >
                      <i />
                      {item.id === "goose"
                        ? "STUDIO"
                        : item.embedUrl
                          ? "PLAY"
                          : item.id === "daho"
                            ? "ARCHIVE"
                            : "PREVIEW"}
                    </span>
                    {selected === index && (
                      <span className={styles.selectedLabel}>SELECTED</span>
                    )}
                    <span className={styles.cartridgeScrew} />
                  </button>
                );
              })}
            </div>
            <button
              className={`${styles.shelfArrow} ${styles.arrowLeft}`}
              onClick={() => select(selected - 1)}
              aria-label="Previous cartridge"
            >
              ‹
            </button>
            <button
              className={`${styles.shelfArrow} ${styles.arrowRight}`}
              onClick={() => select(selected + 1)}
              aria-label="Next cartridge"
            >
              ›
            </button>
          </div>
          <div className={styles.console}>
            <div className={styles.consoleTop}>
              <Screws />
              <div className={styles.nowPlaying}>
                <p className={styles.nowLabel}>
                  {selected === 0
                    ? "NOW PLAYING"
                    : cartridge.genre.toUpperCase()}
                </p>
                <h2>{cartridge.title}</h2>
                <p className={styles.tagline}>{cartridge.tagline}</p>
                <p className={styles.description}>{cartridge.description}</p>
                {selected !== 0 ? (
                  <Link
                    className={styles.playLink}
                    href={`/play/?game=${encodeURIComponent(cartridge.id)}`}
                  >
                    {cartridge.playUrl ? "PLAY GAME" : "VIEW GAME"}{" "}
                    <Icon name="external" size={18} />
                  </Link>
                ) : (
                  <a className={styles.playLink} href="#collection">BROWSE THE GAMES <Icon name="arrow" size={18} /></a>
                )}
                {cartridge.caseStudy && (
                  <Link className={styles.caseStudy} href={cartridge.caseStudy}>
                    Read the project story <Icon name="arrow" size={15} />
                  </Link>
                )}
                {selected !== 0 && !cartridge.playUrl && (
                  <p className={styles.availability}>
                    {cartridge.id === "daho"
                      ? "Archive entry · screenshots to follow."
                      : "Preview available · no public play link yet."}
                  </p>
                )}
              </div>
              <div className={styles.monitor}>
                <Screws />
                {selected === 0 ? (
                  <div className={styles.monitorGlass}>
                    <ArcadeScreen
                      selected={cartridge.id}
                      running={running}
                      honks={honks}
                    />
                    <span className={styles.scanlines} />
                  </div>
                ) : (
                  <ArcadeMedia
                    key={cartridge.id}
                    game={cartridge}
                    ref={media}
                  />
                )}
              </div>
            </div>
            <div className={styles.controls}>
              <button className={styles.insertButton} onClick={insertCartridge}>
                <span className={styles.redButton} />
                INSERT CARTRIDGE
              </button>
              <button
                className={styles.demoButton}
                onClick={demo}
                aria-pressed={selected === 0 ? running : undefined}
              >
                <span className={styles.silverButton} />
                {selected === 0
                  ? running
                    ? `STOP · ${remaining}s`
                    : "10 SEC DEMO"
                  : "VIEW PREVIEW"}
              </button>
              <div className={styles.lampBoard}>
                <div>
                  <span>{selected === 0 ? "CANVAS" : "MEDIA"}</span>
                  <i data-lit="true" />
                  <i data-lit="true" />
                  <i data-lit={running} />
                  <i />
                </div>
                <button
                  aria-pressed={sound}
                  aria-label={sound ? "Turn sound off" : "Turn sound on"}
                  onClick={() => setSound(!sound)}
                >
                  <span>AUDIO</span>
                  <i data-lit={sound} />
                  <i data-lit={sound} />
                  <i />
                  <small>{sound ? "ON" : "OFF"}</small>
                </button>
              </div>
              <span className={styles.signoff} aria-hidden="true">
                GOOD
                <br />
                GAMES
                <br />
                BETTER
                <br />
                SOFTWARE.
              </span>
            </div>
          </div>
          <div className={styles.bottomPlinth} aria-hidden="true" />
        </section>
        <span className={styles.stageSignature}>BUILT WITH CURIOSITY ↗</span>
        <p className={styles.announcement} role="status">
          {announcement}
        </p>
      </div>
      </div>
      <div className={styles.belowCabinet}>
        <span>
          {String(selected + 1).padStart(2, "0")} / {cartridges.length}{" "}
          CARTRIDGES · {games.length} REAL GAMES
        </span>
        <Link href="#collection">
          Browse the collection <Icon name="arrow" size={15} />
        </Link>
      </div>
      <section id="collection" className={styles.gameLibrary} aria-label="Game library">
        <div className={styles.libraryHeader}>
          <div>
            <p className="eyebrow">THE CARTRIDGE COLLECTION</p>
            <h2>Available Games:</h2>
          </div>
          <span>{games.length} games / made with curiosity</span>
        </div>
        <div className={styles.libraryGrid}>
          {games.map((game, index) => (
            <article key={game.id} data-selected={selected === index + 1}>
              <Link
                href={`/play/?game=${encodeURIComponent(game.id)}`}
                aria-label={`Browse ${game.title}`}
              >
                <span className={styles.libraryCover}>
                  <Image
                    src={game.cover}
                    alt={`${game.title} illustrated cartridge cover`}
                    fill
                    unoptimized
                    sizes="(max-width: 620px) 42vw, 18vw"
                  />
                </span>
                <span className={styles.libraryGenre}>{game.genre}</span>
                <h3>{game.title}</h3>
              </Link>
              <div className={styles.libraryLinks}>
                {game.playUrl ? (
                  <Link href={`/play/?game=${encodeURIComponent(game.id)}`}>Play game ↗</Link>
                ) : (
                  <span>{game.id === "daho" ? "Archive" : "Preview"}</span>
                )}
                <span>
                  {game.screenshots.length
                    ? `${game.screenshots.length} photos`
                    : game.video
                      ? "Video"
                      : game.embedUrl
                        ? "Play here"
                        : game.playUrl
                          ? "Opens in new tab"
                          : "Concept cover"}
                </span>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.libraryNote}>
          Illustrated covers up front. Original gameplay screenshots and videos
          inside. Browser games load on demand; other entries are previews, not
          playable releases.
        </p>
      </section>
    </WorkbenchShell>
  );
}
