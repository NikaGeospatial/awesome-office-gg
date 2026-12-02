export interface PlayerRange {
  min: number;
  max: number;
}

/** Keep individual headcounts easy to select, even when a public lobby holds 1,000 players. */
export function playerStops(ranges: PlayerRange[]): number[] {
  const largest = Math.max(1, ...ranges.map(({ max }) => max));
  const smallGroups = Array.from({ length: Math.min(40, largest) }, (_, i) => i + 1);
  return [...new Set([...smallGroups, ...ranges.flatMap(({ min, max }) => [min, max])])].sort((a, b) => a - b);
}

export function fitsPlayerRange(game: PlayerRange, team: PlayerRange): boolean {
  return game.min <= team.min && game.max >= team.max;
}

/** A deterministic draw from a fresh 32-bit seed supplied by the browser. */
export function seededGameIndex(count: number, seed: number): number {
  const span = 2 ** 32;
  const limit = span - (span % count);
  let sample = seed >>> 0;
  // Reject the incomplete bucket so a modulo operation gives each game the same chance.
  while (true) {
    sample = (sample + 0x9e3779b9) >>> 0;
    let mixed = Math.imul(sample ^ (sample >>> 16), 0x85ebca6b);
    mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
    mixed = (mixed ^ (mixed >>> 16)) >>> 0;
    if (mixed < limit) return mixed % count;
  }
}
