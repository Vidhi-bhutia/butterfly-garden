const assert = require("node:assert/strict");
const pkg = require("../dist/cjs/butterfly-garden.cjs");

assert.equal(pkg.defaultConfig.count, 20);
assert.equal(pkg.defaultConfig.theme, "garden");
assert.equal(pkg.defaultConfig.style, "luxury");
assert.deepEqual(pkg.defaultConfig.size, { min: 54, max: 54 });
assert.deepEqual(pkg.defaultConfig.species, ["sapphire", "emerald", "ruby"]);
assert.deepEqual(pkg.defaultConfig.colors, ["#253858", "#315C4C", "#5D3445"]);

const merged = pkg.mergeConfig(pkg.defaultConfig, {
  size: { max: 80 },
  effects: { wingGlow: false }
});
assert.deepEqual(merged.size, { min: 54, max: 80 });
assert.equal(merged.effects.wingGlow, false);
assert.equal(merged.movement.depth, true);

assert.throws(() => pkg.validateConfig({ ...pkg.defaultConfig, count: -1 }));
assert.throws(() => pkg.validateConfig({ ...pkg.defaultConfig, size: { min: 100, max: 50 } }));

assert.equal(pkg.SPECIES_NAMES.length, 12);
assert.equal(new Set(pkg.SPECIES_NAMES.map((name) => pkg.SPECIES[name].shape)).size, 12);
assert.equal(pkg.THEMES.garden.length, 3);

console.log("9 configuration and species tests passed.");
