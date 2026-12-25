// The catalog publishes collaboration credit in its description, not a separate field.
// Require the exact credit line and a matching canonical Spawn URL before linking it.
export function gameCreator(game: { description: string; playUrl?: string }) {
  const credit = game.description.match(/(?:^|\n)A collaboration with Jake Clark \(Goose Games\)\. Original creator: @([a-z0-9_-]+)\.\s*$/i);
  if (credit) {
    try {
      const url = new URL(game.playUrl ?? "");
      const owner = url.pathname.match(/^\/@([a-z0-9_-]+)\/[a-z0-9_-]+(?:\/play)?\/?$/i)?.[1];
      if (url.protocol === "https:" && ["spawn.co", "www.spawn.co"].includes(url.hostname) && !url.username && !url.password && !url.port && owner?.toLowerCase() === credit[1].toLowerCase()) {
        return { label: `@${owner}`, href: `https://www.spawn.co/@${owner}` };
      }
    } catch { /* Fall through to an honest, unlinked label. */ }
    return { label: "Unverified creator" };
  }
  if (/A collaboration with Jake Clark \(Goose Games\)|Original creator:/i.test(game.description)) return { label: "Unverified creator" };
  return { label: "Goose Games", href: "https://jakedoesdev.com" };
}

// Confirmed development roles for the two collaborations. Do not infer other roles.
export function gooseDevelopment(game: { id: string; description: string; playUrl?: string }) {
  const creator = gameCreator(game);
  if (game.id === "mech-wreck-shift" && creator.label.toLowerCase() === "@longthunder") return "Took over development";
  if (game.id === "spin-theory" && creator.label.toLowerCase() === "@neverever") return "Substantial co-development";
  return undefined;
}
