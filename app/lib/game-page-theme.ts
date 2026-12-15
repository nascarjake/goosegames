export type PageTheme = {
  hero?: string;
  wordmark?: string;
  avatar?: string;
  logo?: string;
  accent?: string;
  background?: string;
  font?: "serif" | "arcade" | "mono" | "sans";
  clips?: { src: string; poster?: string; title: string; aspect: "wide" | "tall"; group: string }[];
};

const hex = /^#[0-9a-f]{6}$/i;
export function safeThemeAsset(value: unknown, mediaOrigin: string) {
  if (typeof value !== "string" || !value || value.length > 2000) return undefined;
  if (/^\/arcade\/[a-z0-9._/-]+$/i.test(value) && !value.includes("..") && !value.includes("//")) return value;
  if (/^\/api\/games\/media\/[a-z0-9._/-]+$/i.test(value) && !value.includes("..") && !value.includes("//")) return new URL(value, mediaOrigin).href;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Invalid or local references do not leave Studio. */ }
  return undefined;
}

export function parsePageTheme(raw: unknown, mediaOrigin: string): PageTheme | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const source = raw as Record<string, unknown>;
  const theme: PageTheme = {};
  for (const role of ["hero", "wordmark", "avatar", "logo"] as const) {
    const asset = safeThemeAsset(source[role], mediaOrigin);
    if (asset) theme[role] = asset;
  }
  if (typeof source.accent === "string" && hex.test(source.accent)) theme.accent = source.accent;
  if (typeof source.background === "string" && hex.test(source.background)) theme.background = source.background;
  if (source.font === "serif" || source.font === "arcade" || source.font === "mono" || source.font === "sans") theme.font = source.font;
  if (Array.isArray(source.clips)) {
    const clips: NonNullable<PageTheme["clips"]> = [], seen = new Set<string>();
    for (const clip of source.clips.slice(0, 24)) {
      if (!clip || typeof clip !== "object") continue;
      const { group, aspect } = clip;
      if (typeof group !== "string" || !/^\d{2}$/.test(group) || (aspect !== "wide" && aspect !== "tall")) continue;
      const src = safeThemeAsset(clip.src, mediaOrigin);
      if (!src || seen.has(group + aspect)) continue;
      seen.add(group + aspect);
      clips.push({ group, aspect, src, poster: safeThemeAsset(clip.poster, mediaOrigin), title: typeof clip.title === "string" ? clip.title.trim().slice(0, 120) || `Clip ${Number(group)}` : `Clip ${Number(group)}` });
      if (clips.length === 12) break;
    }
    if (clips.length) theme.clips = clips;
  }
  return Object.keys(theme).length ? theme : undefined;
}

export function accentText(hexAccent: string) {
  const rgb = hexAccent.slice(1).match(/../g)!.map(pair => {
    const c = parseInt(pair, 16) / 255;
    return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  });
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2] >= .179 ? "#000000" : "#ffffff";
}

type Palette = Required<Pick<PageTheme, "accent" | "background" | "font">>;
export function fallbackPalette(id: string, genre: string): Palette {
  if (id === "presidential-clicker-3000" || id === "presidential-clicker") return { accent: "#edb75a", background: "#402318", font: "serif" };
  if (id === "tetris-royale" || /rhythm|music|neon|retro/.test(genre.toLowerCase())) return { accent: "#55e4f5", background: "#2c1950", font: "arcade" };
  if (/engineering|simulator|management|flight/.test(genre.toLowerCase())) return { accent: "#fabe5d", background: "#173b43", font: "mono" };
  if (/casual|puzzle|dress-up|garden|life/.test(genre.toLowerCase())) return { accent: "#ffa1bf", background: "#4c294a", font: "sans" };
  if (/strategy|board|billiards|adventure/.test(genre.toLowerCase())) return { accent: "#edc27c", background: "#344035", font: "serif" };
  return { accent: "#a4bfff", background: "#24364f", font: "arcade" };
}
