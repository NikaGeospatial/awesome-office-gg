import { describe, expect, it } from "vitest";
import { fitsPlayerRange, playerStops, seededGameIndex } from "../src/lib/game-picker";

describe("team-size filtering", () => {
  it("requires the game to accommodate both ends of an uncertain headcount", () => {
    const team = { min: 6, max: 10 };
    expect(fitsPlayerRange({ min: 6, max: 10 }, team)).toBe(true);
    expect(fitsPlayerRange({ min: 2, max: 8 }, team)).toBe(false);
    expect(fitsPlayerRange({ min: 8, max: 12 }, team)).toBe(false);
  });

  it("handles a known headcount and games with a fixed party size", () => {
    const game = { min: 4, max: 4 };
    expect(fitsPlayerRange(game, { min: 4, max: 4 })).toBe(true);
    expect(fitsPlayerRange(game, { min: 3, max: 4 })).toBe(false);
  });

  it("gives small teams individual stops while preserving large lobby limits", () => {
    const stops = playerStops([{ min: 2, max: 8 }, { min: 50, max: 1000 }]);
    expect(stops).toEqual([...Array.from({ length: 40 }, (_, i) => i + 1), 50, 1000]);
  });
});

describe("seeded dice draw", () => {
  it("always picks the only option", () => {
    expect(seededGameIndex(1, 0)).toBe(0);
    expect(seededGameIndex(1, 0xffffffff)).toBe(0);
  });

  it("repeats a draw given the same seed and reaches every option across different seeds", () => {
    const seeds = Array.from({ length: 100 }, (_, i) => i);
    const draws = seeds.map((seed) => seededGameIndex(5, seed));
    expect(new Set(draws)).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(seeds.map((seed) => seededGameIndex(5, seed))).toEqual(draws);
  });
});
