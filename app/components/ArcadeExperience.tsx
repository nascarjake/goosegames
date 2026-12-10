"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { arcadeGames, studioCartridge } from "../data/arcade";
import { useGameCatalog } from "../lib/game-catalog";
import { Icon } from "./WorkbenchIcons";
import { WorkbenchShell, WorkspaceToolbar } from "./WorkbenchShell";
import { GameBoxShelf } from "./GameBoxShelf";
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
  const activeIndex = Math.min(selected, cartridges.length - 1);
  const cartridge = cartridges[activeIndex];
  const running = remaining > 0;
  const shelfStart = Math.min(
    Math.floor(activeIndex / 3) * 3,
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
      `${cartridge.title} inserted. ${activeIndex === 0 ? "Welcome to the arcade." : "Opening preview."}`,
    );
    if (activeIndex !== 0) media.current?.open();
    playSound();
    if (insertTimer.current) clearTimeout(insertTimer.current);
    insertTimer.current = setTimeout(() => setInserted(false), 400);
  }
  function demo() {
    if (activeIndex !== 0) {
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
                    data-selected={activeIndex === index}
                    data-inserted={activeIndex === index && inserted}
                    onClick={() => select(index)}
                    aria-pressed={activeIndex === index}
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
                    {activeIndex === index && (
                      <span className={styles.selectedLabel}>SELECTED</span>
                    )}
                    <span className={styles.cartridgeScrew} />
                  </button>
                );
              })}
            </div>
            <button
              className={`${styles.shelfArrow} ${styles.arrowLeft}`}
              onClick={() => select(activeIndex - 1)}
              aria-label="Previous cartridge"
            >
              ‹
            </button>
            <button
              className={`${styles.shelfArrow} ${styles.arrowRight}`}
              onClick={() => select(activeIndex + 1)}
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
                  {activeIndex === 0
                    ? "NOW PLAYING"
                    : cartridge.genre.toUpperCase()}
                </p>
                <h2>{cartridge.title}</h2>
                <p className={styles.tagline}>{cartridge.tagline}</p>
                <p className={styles.description}>{cartridge.description}</p>
                {activeIndex !== 0 ? (
                  <Link
                    className={styles.playLink}
                    href={cartridge.id === "orbital-smash" && cartridge.playUrl ? cartridge.playUrl : `/play/?game=${encodeURIComponent(cartridge.id)}`}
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
                {activeIndex !== 0 && !cartridge.playUrl && (
                  <p className={styles.availability}>
                    {cartridge.id === "daho"
                      ? "Archive entry · screenshots to follow."
                      : "Preview available · no public play link yet."}
                  </p>
                )}
              </div>
              <div className={styles.monitor}>
                <Screws />
                {activeIndex === 0 ? (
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
                aria-pressed={activeIndex === 0 ? running : undefined}
              >
                <span className={styles.silverButton} />
                {activeIndex === 0
                  ? running
                    ? `STOP · ${remaining}s`
                    : "10 SEC DEMO"
                  : "VIEW PREVIEW"}
              </button>
              <div className={styles.lampBoard}>
                <div>
                  <span>{activeIndex === 0 ? "CANVAS" : "MEDIA"}</span>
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
          {String(activeIndex + 1).padStart(2, "0")} / {cartridges.length}{" "}
          CARTRIDGES · {games.length} REAL GAMES
        </span>
        <Link href="#collection">
          Browse the collection <Icon name="arrow" size={15} />
        </Link>
      </div>
      <section id="collection" className={styles.gameLibrary} aria-label="Game library">
        <div className={styles.libraryHeader}>
          <div>
            <p className="eyebrow">THE GAME BOX COLLECTION</p>
            <h2>Browse the box shelf</h2>
          </div>
          <span>{games.length} games / made with curiosity</span>
        </div>
        <GameBoxShelf games={games} selectedId={cartridge.id} />
        <p className={styles.libraryNote}>
          Pick up a box to see its front, spine, and back. Playable games still have a quick Play link.
        </p>
      </section>
    </WorkbenchShell>
  );
}
