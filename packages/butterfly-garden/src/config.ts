import { THEMES } from "./species.js";
import type { ButterflyConfig, ConfigUpdate } from "./types";

export const defaultConfig: ButterflyConfig = {
  container: "body",
  count: 20,
  style: "luxury",
  theme: "garden",
  species: THEMES.garden,
  colors: ["#253858", "#315C4C", "#5D3445"],
  size: { min: 54, max: 54 },
  movement: { speed: 1, depth: true, gliding: true, naturalVariation: true },
  resting: {
    enabled: true,
    duration: [3000, 8000],
    elements: ["button", "img", "h1", "h2", ".card", "[data-butterfly-perch]"]
  },
  interaction: { clickScatter: true, scatterRadius: 180, scatterStrength: 1, scrollDisturbance: true },
  effects: { wingGlow: true, glowIntensity: 0.25, glowRadius: 4 },
  performance: { maxFPS: 60, adaptiveQuality: true, pauseWhenHidden: true, respectReducedMotion: true },
  zIndex: 9999,
  autoStart: true
};

export function mergeConfig(base: ButterflyConfig, update: ConfigUpdate): ButterflyConfig {
  return {
    ...base,
    ...update,
    size: { ...base.size, ...update.size },
    movement: { ...base.movement, ...update.movement },
    resting: { ...base.resting, ...update.resting },
    interaction: { ...base.interaction, ...update.interaction },
    effects: { ...base.effects, ...update.effects },
    performance: { ...base.performance, ...update.performance }
  };
}

export function validateConfig(config: ButterflyConfig): void {
  if (!Number.isInteger(config.count) || config.count < 0 || config.count > 100)
    throw new Error("Butterfly Garden: count must be an integer between 0 and 100.");
  if (config.size.min < 8 || config.size.max > 300 || config.size.min > config.size.max)
    throw new Error("Butterfly Garden: size.min and size.max must be valid values between 8 and 300.");
  if (config.movement.speed < 0.1 || config.movement.speed > 4)
    throw new Error("Butterfly Garden: movement.speed must be between 0.1 and 4.");
  if (config.resting.duration[0] < 500 || config.resting.duration[0] > config.resting.duration[1])
    throw new Error("Butterfly Garden: resting.duration must contain valid ascending millisecond values.");
  if (config.interaction.scatterRadius < 20)
    throw new Error("Butterfly Garden: interaction.scatterRadius must be at least 20.");
  if (config.colors.some((c) => !isValidCssColor(c)))
    throw new Error("Butterfly Garden: every custom color must be a valid CSS color.");
}

export function isValidCssColor(color: string): boolean {
  if (typeof document === "undefined") return /^#[0-9a-f]{3,8}$/i.test(color) || /^(rgb|hsl)a?\(.+\)$/i.test(color);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return false;
  context.fillStyle = "#000000";
  context.fillStyle = color;
  return context.fillStyle !== "#000000";
}

export function speciesForTheme(theme: ButterflyConfig["theme"]): ButterflyConfig["species"] {
  return THEMES[theme];
}
