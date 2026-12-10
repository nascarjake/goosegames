import type { ArcadeGame } from "./arcade";
import art from "../../public/arcade/box-art/index.json";

const data = art as {
  boxes: Record<string, { front?: string; back?: string; spine?: string; source?: string }>;
  additions: ArcadeGame[];
};

export const arcadeEntries = data.additions;
const href = (name?: string) => name ? `/arcade/box-art/${name}` : undefined;
const isOrbitalSpawn = (url?: string) => /^https:\/\/(?:www\.)?spawn\.co\/@theflying314\/orbital-smash(?:\/play)?\/?(?:\?.*)?$/i.test(url ?? "");

export function canonicalGames(games: ArcadeGame[]): ArcadeGame[] {
  // Never use a title match or merge other game editions by accident.
  const classic = games.some(game => game.id === "orbital-smash" && !isOrbitalSpawn(game.playUrl));
  return games.filter(game => !classic || !isOrbitalSpawn(game.playUrl));
}

export function withBoxArt(game: ArcadeGame): ArcadeGame {
  const parts = data.boxes[game.id];
  const front = href(parts?.front);
  const cleaned = game.id === "orbital-smash" ? {
    ...game, playUrl: "https://orbitalsmash.com/", embedUrl: undefined, controlsHint: undefined,
    tagline: "One orbit. Two ways to play.",
    description: "Swing a chain through the swarm in the original Orbital Smash, or take the fight into V2 on Spawn. Choose an edition at OrbitalSmash.com.",
  } : game;
  return parts ? {
    ...cleaned, cover: front ?? cleaned.cover,
    boxArt: { front, back: href(parts.back), spine: href(parts.spine), source: parts.source },
  } : cleaned;
}
