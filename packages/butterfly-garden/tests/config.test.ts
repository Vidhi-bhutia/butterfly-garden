import { describe, expect, it } from "vitest";
import { defaultConfig, mergeConfig, validateConfig } from "../src/config";
import { SPECIES_NAMES, THEMES, SPECIES } from "../src/species";

describe("butterfly-garden configuration", () => {
  it("provides the documented defaults", () => {
    expect(defaultConfig.count).toBe(20);
    expect(defaultConfig.theme).toBe("garden");
    expect(defaultConfig.style).toBe("luxury");
    expect(defaultConfig.size).toEqual({ min: 54, max: 54 });
    expect(defaultConfig.colors).toHaveLength(3);
  });

  it("merges nested configuration without losing defaults", () => {
    const merged = mergeConfig(defaultConfig, { size: { max: 80 }, effects: { wingGlow: false } });
    expect(merged.size).toEqual({ min: 54, max: 80 });
    expect(merged.effects.wingGlow).toBe(false);
    expect(merged.movement.depth).toBe(true);
  });

  it("rejects invalid count and size values", () => {
    expect(() => validateConfig({ ...defaultConfig, count: -1 })).toThrow();
    expect(() => validateConfig({ ...defaultConfig, size: { min: 100, max: 50 } })).toThrow();
  });

  it("contains all twelve distinct species", () => {
    expect(SPECIES_NAMES).toHaveLength(12);
    expect(new Set(SPECIES_NAMES.map((name) => SPECIES[name].shape)).size).toBeGreaterThan(10);
    expect(THEMES.garden).toEqual(["sapphire", "emerald", "ruby"]);
  });
});
