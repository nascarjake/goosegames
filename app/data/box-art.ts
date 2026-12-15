import type { ArcadeGame } from "./arcade";
import art from "../../public/arcade/box-art/index.json";

const data = art as {
  boxes: Record<string, { front?: string; back?: string; spine?: string; inside?: string; source?: string }>;
  additions: ArcadeGame[];
};

// Owner-published Spawn clip metadata, used only when the live catalog has no trailer.
const officialSpawnClips: Record<string, string> = {
  "core-breach": "de153f7122b3c40832b5ad0e75cfca17f9223958ede4ca2b18663ce7f10a99dc",
  "reversi-retreat": "3f8225c0f86733e60eec93badf2ea508c43f71350c60dabe4d41692e657ca504",
  "spawn-garage": "e068c6449de3f9037d2692ad8fb39c44079a423a9f040fea93fd82f662d88344",
};
function withOfficialTrailer(game: ArcadeGame): ArcadeGame {
  const clip = officialSpawnClips[game.id];
  if (!clip || game.video) return game;
  const src = "https://spawnfile.io/dev/magic-assets/v5/values/" + clip + ".mp4";
  return { ...game, video: { type: "mp4", src, externalUrl: src } };
}

export const arcadeEntries = data.additions;
const href = (name?: string) => name ? `/arcade/box-art/${name}` : undefined;
const isOrbitalSpawn = (url?: string) => /^https:\/\/(?:www\.)?spawn\.co\/@theflying314\/orbital-smash(?:\/play)?\/?(?:\?.*)?$/i.test(url ?? "");

export function canonicalGames(games: ArcadeGame[]): ArcadeGame[] {
  // Never use a title match or merge other game editions by accident.
  const classic = games.some(game => game.id === "orbital-smash" && !isOrbitalSpawn(game.playUrl));
  return games.filter(game => !classic || !isOrbitalSpawn(game.playUrl));
}

function spawnShareImage(playUrl?: string): string | undefined {
  if (!playUrl) return;
  try {
    const url = new URL(playUrl);
    if (url.protocol !== "https:" || !["spawn.co", "www.spawn.co"].includes(url.hostname)) return;
    const match = url.pathname.match(/^\/@([a-z0-9_-]+)\/([a-z0-9_-]+)(?:\/play)?\/?$/i);
    if (!match) return;
    const params = new URLSearchParams({ owner: match[1], game: match[2], pic: "face" });
    return "https://www.spawn.co/api/og/box?" + params;
  } catch { return; }
}

export function withBoxArt(entry: ArcadeGame, fromCatalog = false): ArcadeGame {
  const game = withOfficialTrailer(entry);
  const parts = data.boxes[game.id];
  const media = game.screenshots ?? [];
  const face = (role: "back" | "spine" | "inside") => fromCatalog
    ? media.find((image) => image.id?.startsWith(`box-${role}-`))?.src
    : undefined;
  const managedFront = fromCatalog && /^https:\/\/(?:jakedoesdev\.com\/api\/games\/media\/games\/|(?:[a-z0-9-]+\.)?spawnfile\.io\/|www\.spawn\.co\/api\/og\/)/i.test(game.cover);
  const front = managedFront ? game.cover : href(parts?.front) ?? game.cover;
  const back = face("back") ?? href(parts?.back);
  const spine = face("spine") ?? href(parts?.spine);
  const inside = face("inside") ?? parts?.inside;
  const share = media.find((image) => /^box-(?:share|social|preview)-/.test(image.id ?? ""))?.src;
  const banner = media.find((image) => image.id?.startsWith("box-banner-"))?.src;
  const cartridgeArt = share ?? spawnShareImage(game.playUrl) ?? banner;
  const cleaned = game.id === "orbital-smash" ? {
    ...game, playUrl: "https://orbitalsmash.com/", embedUrl: undefined, controlsHint: undefined,
    tagline: "One orbit. Two ways to play.",
    description: "Swing a chain through the swarm in the original Orbital Smash, or take the fight into V2 on Spawn. Choose an edition at OrbitalSmash.com.",
  } : game;
  if (!parts && !back && !spine && !inside) return { ...cleaned, cartridgeArt };
  return {
    ...cleaned, cartridgeArt, cover: front || cleaned.cover,
    screenshots: fromCatalog ? media.filter((image) => !/^box-(?:back|spine|inside)-/.test(image.id ?? "")) : media,
    boxArt: { front, back, spine, inside, source: parts?.source ?? "goosegames" },
  };
}
