export type SpeciesName =
  | "rose-quartz" | "amethyst" | "sapphire" | "aquamarine"
  | "emerald" | "moonstone" | "obsidian" | "citrine"
  | "amber" | "ruby" | "champagne" | "opal";

export type AppearanceStyle = "realistic" | "pastel" | "fantasy" | "3d" | "luxury";
export type ThemeName = "old-money" | "royal" | "silk" | "midnight" | "garden" | "crystal" | "romance" | "rainbow" | "monochrome" | "custom";
export type ButterflyState =
  | "ENTERING" | "FLYING" | "GLIDING" | "APPROACHING_PERCH"
  | "LANDING" | "RESTING" | "TAKING_OFF" | "SCATTERING" | "LEAVING";

export interface ButterflySize { min: number; max: number }
export interface ButterflyConfig {
  container: HTMLElement | string;
  count: number;
  style: AppearanceStyle;
  theme: ThemeName;
  species: SpeciesName[];
  colors: string[];
  size: ButterflySize;
  movement: { speed: number; depth: boolean; gliding: boolean; naturalVariation: boolean };
  resting: { enabled: boolean; duration: [number, number]; elements: string[] };
  interaction: { clickScatter: boolean; scatterRadius: number; scatterStrength: number; scrollDisturbance: boolean };
  effects: { wingGlow: boolean; glowIntensity: number; glowRadius: number };
  performance: { maxFPS: number; adaptiveQuality: boolean; pauseWhenHidden: boolean; respectReducedMotion: boolean };
  zIndex: number;
  autoStart: boolean;
}

export type ConfigUpdate = Partial<Omit<ButterflyConfig, "size" | "movement" | "resting" | "interaction" | "effects" | "performance">> &
  { size?: Partial<ButterflySize>; movement?: Partial<ButterflyConfig["movement"]>; resting?: Partial<ButterflyConfig["resting"]>; interaction?: Partial<ButterflyConfig["interaction"]>; effects?: Partial<ButterflyConfig["effects"]>; performance?: Partial<ButterflyConfig["performance"]> };

export type ButterflyEvent = "ready" | "land" | "takeoff" | "scatter";
export type ButterflyEventPayload = { butterflyId?: number; x?: number; y?: number; radius?: number };
export type ButterflyEventCallback = (payload: ButterflyEventPayload) => void;

export interface ButterflyStats {
  count: number;
  flying: number;
  resting: number;
  fps: number;
  hidden: boolean;
}
