import type { PageTheme } from "../lib/game-page-theme";
import { arcadeEntries, withBoxArt } from "./box-art";
import catalogExtras from "./catalog-extras.json";

export type ArcadeGame = {
  id: string;
  title: string;
  genre: string;
  cover: string;
  boxArt?: { front?: string; spine?: string; back?: string; inside?: string; source?: string };
  cartridgeArt?: string;
  pageTheme?: PageTheme;
  tagline: string;
  description: string;
  screenshots: { id?: string; src: string; alt: string }[];
  playUrl?: string;
  embedUrl?: string;
  controlsHint?: string;
  video?: {
    type: "mp4" | "youtube";
    src: string;
    externalUrl: string;
    embedNotice?: string;
  };
  caseStudy?: string;
};

const cover = (id: string) => `/arcade/${id}-cover.webp`;
const shots = (id: string, captions: string[]) =>
  captions.map((alt, i) => ({
    src: `/arcade/screenshots/${id}-${i + 1}.webp`,
    alt,
  }));

// Launch only user-supplied public URLs. Covers are promotional illustrations;
// screenshots are authentic captures.
const baseGames: ArcadeGame[] = [
  {
    id: "im-tired",
    title: "I'm Tired",
    genre: "Physics sandbox",
    cover: "/arcade/im-tired-spawn-cover.webp",
    tagline: "One push. How far can you roll?",
    description: "You’re an empty rubber tire at the top of a mountain. Give it one push and see how far the terrain takes you.",
    playUrl: "https://www.spawn.co/@theflying314/i-m-tired",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/im-tired.mp4", "externalUrl": "/arcade/videos/im-tired.mp4"},
  },
  {
    id: "daho",
    title: "Daho",
    genre: "Strategy board game",
    cover: "/arcade/daho-spawn-cover.webp",
    tagline: "Place a tile. Start a chain reaction.",
    description: "Place a numbered tile beside your rival’s. Lower adjacent tiles flip to your side and can capture others in turn.",
    playUrl: "https://www.spawn.co/@theflying314/daho",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/daho.mp4", "externalUrl": "/arcade/videos/daho.mp4"},
    caseStudy: "https://jakedoesdev.com/universe/#daho",
  },
  {
    id: "bridge-builder",
    title: "Bridge Builder",
    genre: "Engineering sandbox",
    cover: "/arcade/bridge-builder-spawn-cover.webp",
    tagline: "Build it, test it, fix what snaps.",
    description: "Draw a toy bridge and send a truck across it. See exactly what broke, change the design, and try again.",
    playUrl: "https://www.spawn.co/@theflying314/bridge-builder",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/bridge-builder.mp4", "externalUrl": "/arcade/videos/bridge-builder.mp4"},
  },
  {
    id: "land-ho",
    title: "Land Ho!",
    genre: "Physics sandbox",
    cover: "/arcade/land-ho-spawn-cover.webp",
    tagline: "Big ship. Bad parking.",
    description: "Take the helm of an oversized cruise liner, line up your approach, and send empty waterfront attractions tumbling for a chain-reaction score. Spend the haul on ships and upgrades in the Shipyard.",
    playUrl: "https://www.spawn.co/@theflying314/land-ho",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/land-ho.mp4", "externalUrl": "/arcade/videos/land-ho.mp4"},
  },
  {
    id: "prime-time-tower",
    title: "Prime Time Tower",
    genre: "TV station management",
    cover: "/arcade/prime-time-tower-spawn-cover.webp",
    tagline: "Your station. Your schedule.",
    description: "Run a TV station one floor at a time. Build out the tower, program the evening lineup, watch the ratings, and greenlight AI-generated originals that other stations can air.",
    playUrl: "https://www.spawn.co/@theflying314/prime-time-tower",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/prime-time-tower.mp4", "externalUrl": "/arcade/videos/prime-time-tower.mp4"},
  },
  {
    id: "spawn-flight-simulator",
    title: "Spawn Flight Simulator",
    genre: "Flight sim · In development",
    cover: "/arcade/spawn-flight-simulator-spawn-cover.webp",
    tagline: "A work-in-progress flight over Chicago.",
    description: "Take a small trainer up from Meigs Field and explore a Chicago built with OpenStreetMap data. This is a playable work in progress, not a finished release.",
    playUrl: "https://www.spawn.co/@theflying314/spawn-flight-simulator",
    screenshots: [],
    video: {"type": "mp4", "src": "/arcade/videos/spawn-flight-simulator.mp4", "externalUrl": "/arcade/videos/spawn-flight-simulator.mp4"},
    caseStudy: "https://goosegames.dev/updates/flight-simulator-devlog/",
  },
  {
    id: "glitter-doll-studio",
    title: "Glitter Doll Studio",
    genre: "Dress-up studio",
    cover: cover("glitter-doll-studio"),
    tagline: "Dress up. Shine bright.",
    description:
      "Dress three dolls from a sparkly wardrobe, then send them down the runway and into the photo studio.",
    playUrl: "https://www.spawn.co/@theflying314/glitter-doll-studio/play?c=1qa7jtd",
    screenshots: [],
  },
  {
    id: "demolition-derby",
    title: "Demolition Derby",
    genre: "Arcade racing",
    cover: cover("demolition-derby"),
    tagline: "Full contact. No mercy.",
    description: "Race hard, trade paint, and keep your car running in a full-contact arcade racer. Take on a pack of rivals across circuits and a demolition bowl, then head back to the garage to choose your next ride.\n\nFeatures:\n- Race against AI rivals or battle to be the last car running.\n- Choose from six cars with distinct handling and durability.\n- Explore circuits, a demolition arena, and experimental tracks.\n- Damage and detach body panels as you collide; collect repairs to stay in the fight.\n- Customize your car and switch between chase, cockpit, hood, and roof cameras.",
    playUrl: "https://nascarjake.github.io/demolition-derby-play/",
    embedUrl: "https://nascarjake.github.io/demolition-derby-play/",
    controlsHint: "WASD or arrow keys to drive; Space to slide; V to change camera.",
    screenshots: [],
  },
  {
    id: "municipal",
    title: "MUNICIPAL",
    genre: "Traffic strategy",
    cover: cover("municipal"),
    tagline: "Your streets. Your signal plan.",
    description: "Take charge of a real-world neighborhood and turn its daily gridlock into a better commute. Tune signals, reshape intersections, and compare your plan against the original.\n\nFeatures:\n- Explore real OpenStreetMap districts in 3D.\n- Reprogram fixed-time and detector-actuated signals.\n- Add lanes and turn bays or switch between signals and stop signs.\n- Test changes against matched traffic simulations, informed by available counts.",
    playUrl: "https://nascarjake.github.io/traffic-manager/",
    embedUrl: "https://nascarjake.github.io/traffic-manager/",
    controlsHint: "Mouse to inspect and edit; drag to orbit, scroll to zoom.",
    screenshots: [],
  },
  {
    id: "orbital-smash",
    title: "Orbital Smash",
    genre: "Physics survival",
    cover: cover("orbital-smash"),
    tagline: "Swing the chain. Smash the swarm.",
    description:
      "Build momentum and swing through a swarm in this orbital physics arcade game.",
    playUrl: "https://orbitalsmash.com",
    embedUrl: "https://nascarjake.github.io/orbital-smash/",
    screenshots: [],
    video: {
      type: "mp4",
      src: "https://nascarjake.github.io/orbital-smash/assets/OrbitalSmash-preview-eg-k7ubP.mp4",
      externalUrl:
        "https://nascarjake.github.io/orbital-smash/assets/OrbitalSmash-preview-eg-k7ubP.mp4",
    },
  },
  {
    id: "revo",
    title: "REFLEX",
    genre: "Rhythm",
    cover: cover("revo"),
    tagline: "Your keys. Your music.",
    description:
      "A keyboard rhythm game with multiple key layouts, difficulty levels, and a library of music to explore.",
    playUrl: "https://nascarjake.github.io/measure-web/",
    embedUrl: "https://nascarjake.github.io/measure-web/",
    screenshots: shots("revo", [
      "REFLEX music library with track selection, key layouts, and difficulty settings.",
    ]),
  },
  {
    id: "downbeat",
    title: "Downbeat",
    genre: "Skate + rhythm",
    cover: cover("downbeat"),
    tagline: "Your song. Your line.",
    description:
      "An arcade skate mixtape. Bring your music, find your flow, and thread tricks through the city.",
    playUrl: "https://nascarjake.github.io/measure-web/downbeat/",
    embedUrl: "https://nascarjake.github.io/measure-web/downbeat/",
    screenshots: shots("downbeat", [
      "Downbeat title screen with a skater and an urban half-pipe.",
      "Downbeat downhill skating gameplay with timing gates and trick scoring.",
    ]),
  },
  {
    id: "dye-day",
    title: "Dye Day!",
    genre: "Creative studio",
    cover: cover("dye-day"),
    tagline: "Fold it. Tie it. Make it yours.",
    description:
      "A playful tie-dye studio. Choose a fold, tie your shirt, splash on color, and finish a one-of-a-kind tee for the worldwide clothesline.",
    playUrl: "https://tyedye.jakedoesdev.com",
    embedUrl: "https://tyedye.jakedoesdev.com",
    controlsHint: "Mouse or touch controls.",
    screenshots: [],
  },
  {
    id: "rack-ruin",
    playUrl: "https://nascarjake.github.io/rack-web/",
    embedUrl: "https://nascarjake.github.io/rack-web/",
    title: "Rack & Ruin",
    genre: "Roguelike pool",
    cover: cover("rack-ruin"),
    tagline: "One more rack. One more run.",
    description:
      "A roguelike pool gauntlet with classic billiards, shop twists, and changing tables.",
    screenshots: shots("rack-ruin", [
      "Rack & Ruin title menu with Ruin Run and Classic Pool modes.",
      "Rack & Ruin green-felt eight-ball table with an active pocket multiplier.",
      "Rack & Ruin blue-felt table with glowing modified pool balls.",
    ]),
    video: {
      type: "youtube",
      src: "https://www.youtube-nocookie.com/embed/Qb1iRTERCVA?start=1971",
      externalUrl: "https://youtu.be/Qb1iRTERCVA?t=1971",
    },
  },
  {
    id: "pinfall",
    playUrl: "https://nascarjake.github.io/bowling-web/",
    embedUrl: "https://nascarjake.github.io/bowling-web/",
    title: "Pinfall",
    genre: "Roguelike bowling",
    cover: cover("pinfall"),
    tagline: "Ten pins. Strange lanes.",
    description:
      "Bowling with roguelike routes, shops, special pins, boss lanes, and a daily lineup.",
    screenshots: shots("pinfall", [
      "Pinfall player hub with roguelike runs, ten-pin mode, and a daily lineup.",
    ]),
  },
  {
    id: "netrunner",
    playUrl: "https://nascarjake.github.io/netrunner/",
    embedUrl: "https://nascarjake.github.io/netrunner/",
    title: "Netrunner",
    genre: "Network strategy",
    cover: cover("netrunner"),
    tagline: "Keep the packets moving.",
    description:
      "Wire up server blades, manage network upgrades, and hold your infrastructure together through escalating attack waves.",
    screenshots: shots("netrunner", [
      "Netrunner server blades linked by blue network cables carrying data packets.",
      "Netrunner telemetry panel with rack thermals, diagnostic logs, and attack-wave status.",
    ]),
  },
  {
    id: "rift-riot",
    playUrl: "https://nascarjake.github.io/fight-web/",
    embedUrl: "https://nascarjake.github.io/fight-web/",
    title: "Rift Riot",
    genre: "Fighting",
    cover: cover("rift-riot"),
    tagline: "Find your opening. Make it count.",
    description:
      "An arena fighter with CPU and local versus modes, an arcade circuit, and a combat lab for exploring moves frame by frame.",
    screenshots: shots("rift-riot", [
      "Rift Riot main menu featuring Ivy and versus, local, and arcade modes.",
      "Rift Riot fighter selection featuring Rook and the character roster.",
      "Rift Riot fight between Raijin and Sora in a neon-lit street arena.",
      "Rift Riot combat lab showing hitboxes, frame data, and move properties.",
    ]),
  },
  {
    id: "millionaire",
    title: "Millionaire",
    genre: "AI trivia",
    cover: cover("millionaire"),
    tagline: "Fifteen questions. Your moment.",
    description:
      "A Who Wants to Be a Millionaire-inspired trivia game with a virtual studio and lifelines. The linked build offers practice mode; AI mode requires a hosted server.",
    playUrl: "https://nascarjake.github.io/trivia/",
    embedUrl: "https://nascarjake.github.io/trivia/",
    screenshots: shots("millionaire", [
      "Millionaire virtual quiz studio with a music question, lifelines, and the prize ladder.",
    ]),
  },
  {
    id: "fortune-quest",
    title: "Fortune Quest",
    genre: "Roguelike slots",
    cover: cover("fortune-quest"),
    tagline: "Give fortune another spin.",
    description:
      "A roguelike slot game. Take a look at the gameplay preview for a spin through Fortune Quest.",
    screenshots: [],
    video: {
      type: "youtube",
      src: "https://www.youtube-nocookie.com/embed/kJRTlCn5-xA",
      externalUrl: "https://youtu.be/kJRTlCn5-xA",
      embedNotice:
        "This preview is age-restricted by YouTube and must be watched there.",
    },
  },
];

// First-paint fallback; successful catalog reads always use the live portal order.
const initialOrder = ["core-breach", "reversi-retreat", "spawn-garage"];
const initialRank = (id: string) => initialOrder.includes(id) ? initialOrder.indexOf(id) : initialOrder.length;
export const arcadeGames = [...baseGames, ...arcadeEntries, ...catalogExtras as ArcadeGame[]]
  .sort((a, b) => initialRank(a.id) - initialRank(b.id)).map((entry) => withBoxArt(entry));

const staticGameIds = new Set(arcadeGames.map(game => game.id));
export function gamePageHref(id: string): string {
  return staticGameIds.has(id) ? `/games/${encodeURIComponent(id)}/` : `/play/?game=${encodeURIComponent(id)}`;
}

export const studioCartridge: ArcadeGame = {
  id: "goose",
  title: "Goose Games",
  genre: "The studio",
  cover: cover("goose"),
  tagline: "Silly games. Serious code.",
  description:
    `${arcadeGames.length} games. Plenty of curiosity. Browse the cartridges, watch real gameplay, or load a browser game right here.`,
  screenshots: [],
  playUrl: "https://goosegames.dev",
};

export const arcadeCartridges = [studioCartridge, ...arcadeGames];
