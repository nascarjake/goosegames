"use client";

import { useEffect, useState } from "react";
import { parsePageTheme } from "./game-page-theme";
import type { ArcadeGame } from "../data/arcade";
import { canonicalGames, withBoxArt } from "../data/box-art";

const catalogUrl =
  process.env.NEXT_PUBLIC_GOOSE_GAMES_CATALOG_URL ??
  "https://jakedoesdev.com/api/games";
const catalogOrigin = new URL(catalogUrl).origin;

type CatalogResponse = { games?: unknown };

function resolveMediaUrl(value: string): string {
  return value.startsWith("/api/") ? `${catalogOrigin}${value}` : value;
}

function normalizeGame(game: ArcadeGame): ArcadeGame {
  return {
    ...game,
    cover: resolveMediaUrl(game.cover),
    pageTheme: parsePageTheme(game.pageTheme, catalogOrigin),
    screenshots: game.screenshots.map((screenshot) => ({
      ...screenshot,
      src: resolveMediaUrl(screenshot.src),
    })),
    video: game.video
      ? {
          ...game.video,
          src: resolveMediaUrl(game.video.src),
          externalUrl: resolveMediaUrl(game.video.externalUrl),
        }
      : undefined,
  };
}

/**
 * GitHub Pages serves the interface statically; the published game catalog is
 * fetched from the portfolio Worker so the project manager remains the source
 * of truth between Pages deployments.
 */
export function useGameCatalog(fallback: ArcadeGame[]): ArcadeGame[] {
  const [games, setGames] = useState(fallback);

  useEffect(() => {
    const controller = new AbortController();
    fetchGameCatalog(controller.signal).then((catalog) => {
      if (catalog) setGames(catalog);
    }).catch(() => undefined);
    return () => controller.abort();
  }, [fallback]);

  return games;
}

async function fetchGameCatalog(signal: AbortSignal): Promise<ArcadeGame[] | null> {
  const response = await fetch(catalogUrl, { signal });
  if (!response.ok) throw new Error("Game catalog unavailable");
  const payload = await response.json() as CatalogResponse;
  // An empty catalog is valid. Use the static fallback only when the API is unavailable or malformed.
  return Array.isArray(payload.games) ? canonicalGames(payload.games as ArcadeGame[]).map(normalizeGame).map((entry) => withBoxArt(entry, true)) : null;
}

// Static detail pages can still show videos added through the live catalog.
export function useGameVideo(game: ArcadeGame, enabled: boolean): ArcadeGame["video"] {
  const [entry, setEntry] = useState<ArcadeGame>();
  useEffect(() => {
    const controller = new AbortController();
    if (!enabled) return;
    fetchGameCatalog(controller.signal).then((catalog) => {
      if (!controller.signal.aborted) setEntry(catalog?.find((item) => item.id === game.id));
    }).catch(() => undefined);
    return () => controller.abort();
  }, [game.id, enabled]);
  return entry?.id === game.id ? entry.video : game.video;
}
