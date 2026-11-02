const LOGO_WIDTHS = [128, 256, 512];

/**
 * The provider serves logos at any width through the `w` query value, up from the 48 it links to.
 * Asking for double the display size keeps posters sharp; a few fixed widths keep the browser cache useful.
 */
export function logoAt(url: string, px: number): string {
  const width = LOGO_WIDTHS.find((w) => w >= px * 2) ?? 512;
  return /[?&]w=\d+/.test(url) ? url.replace(/([?&]w=)\d+/, `$1${width}`) : url;
}

const TEAM_COLORS = ["#d81b60", "#1565e0", "#0a9a5b", "#f26a00", "#7b2ff7", "#008fb3", "#c98500", "#d32f2f"] as const;

function colorIndex(key: string): number {
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 9973;
  return hash % TEAM_COLORS.length;
}

/** The same team keeps the same colour on every screen. */
export function teamColor(key: string): string {
  return TEAM_COLORS[colorIndex(key)] ?? TEAM_COLORS[0];
}

/** Two teams that hash to one colour would make a blank poster, so the second moves along. */
export function matchColors(a: string | undefined, b: string | undefined): [string, string] {
  const first = colorIndex(a ?? "a");
  let second = colorIndex(b ?? "b");
  if (second === first) second = (second + 3) % TEAM_COLORS.length;
  return [TEAM_COLORS[first] ?? TEAM_COLORS[0], TEAM_COLORS[second] ?? TEAM_COLORS[1]];
}
