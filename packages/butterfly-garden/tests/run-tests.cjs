const assert = require("node:assert/strict");
const pkg = require("../dist/cjs/butterfly-garden.cjs");

assert.equal(pkg.defaultConfig.count, 12);
assert.equal(pkg.defaultConfig.theme, "garden");
assert.equal(pkg.defaultConfig.style, "luxury");
assert.deepEqual(pkg.defaultConfig.size, { min: 20, max: 65 });

const merged = pkg.mergeConfig(pkg.defaultConfig, {
  size: { max: 80 },
  effects: { wingGlow: false }
});
assert.deepEqual(merged.size, { min: 20, max: 80 });
assert.equal(merged.effects.wingGlow, false);
assert.equal(merged.movement.depth, true);

assert.throws(() => pkg.validateConfig({ ...pkg.defaultConfig, count: -1 }));
assert.throws(() => pkg.validateConfig({ ...pkg.defaultConfig, size: { min: 100, max: 50 } }));

assert.equal(pkg.SPECIES_NAMES.length, 12);
assert.equal(new Set(pkg.SPECIES_NAMES.map((name) => pkg.SPECIES[name].shape)).size, 12);
assert.ok(pkg.THEMES.garden.length >= 6);

console.log("9 configuration and species tests passed.");
