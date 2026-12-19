import type { SpeciesName, ThemeName } from "./types";

export interface SpeciesDefinition {
  name: SpeciesName;
  label: string;
  primary: string;
  secondary: string;
  description: string;
  shape: number;
  tail: boolean;
}

export const SPECIES: Record<SpeciesName, SpeciesDefinition> = {
  "rose-quartz": { name: "rose-quartz", label: "Rose Quartz", primary: "#F4B6C2", secondary: "#D7B98E", description: "Rounded, delicate rose wings.", shape: 0, tail: false },
  amethyst: { name: "amethyst", label: "Amethyst", primary: "#A78BFA", secondary: "#C0C4CE", description: "Elongated violet wings with silver detail.", shape: 1, tail: false },
  sapphire: { name: "sapphire", label: "Sapphire", primary: "#4169E1", secondary: "#172554", description: "Broad iridescent blue wings.", shape: 2, tail: false },
  aquamarine: { name: "aquamarine", label: "Aquamarine", primary: "#7DD3FC", secondary: "#F8F5F0", description: "Translucent sea-blue wings.", shape: 3, tail: true },
  emerald: { name: "emerald", label: "Emerald", primary: "#10B981", secondary: "#C9A86A", description: "Elegant elongated wings with tails.", shape: 4, tail: true },
  moonstone: { name: "moonstone", label: "Moonstone", primary: "#F8F5F0", secondary: "#BFC4CC", description: "Ivory wings with a pearl edge.", shape: 5, tail: false },
  obsidian: { name: "obsidian", label: "Obsidian", primary: "#252525", secondary: "#C9A86A", description: "Dark velvet wings traced in gold.", shape: 6, tail: false },
  citrine: { name: "citrine", label: "Citrine", primary: "#F5D76E", secondary: "#D97706", description: "Warm yellow wings with amber borders.", shape: 7, tail: false },
  amber: { name: "amber", label: "Amber", primary: "#F59E62", secondary: "#9A3412", description: "Monarch-inspired patterned wings.", shape: 8, tail: false },
  ruby: { name: "ruby", label: "Ruby", primary: "#BE3455", secondary: "#651B32", description: "Deep red ornamental wings.", shape: 9, tail: true },
  champagne: { name: "champagne", label: "Champagne", primary: "#E6CCA0", secondary: "#FFF7E8", description: "Elegant ivory champagne detailing.", shape: 10, tail: false },
  opal: { name: "opal", label: "Opal", primary: "#C8B8FF", secondary: "#FDE68A", description: "Angle-shifting pastel iridescence.", shape: 11, tail: true }
};

export const SPECIES_NAMES = Object.keys(SPECIES) as SpeciesName[];

export const THEMES: Record<ThemeName, SpeciesName[]> = {
  "old-money": ["champagne", "emerald", "moonstone", "citrine"],
  royal: ["sapphire", "ruby", "amethyst", "champagne"],
  silk: ["rose-quartz", "moonstone", "champagne"],
  midnight: ["obsidian", "sapphire", "moonstone", "amethyst"],
  garden: ["rose-quartz", "sapphire", "emerald", "citrine", "amber", "opal"],
  crystal: ["aquamarine", "opal", "moonstone", "amethyst"],
  romance: ["ruby", "rose-quartz", "champagne"],
  rainbow: SPECIES_NAMES,
  monochrome: ["sapphire", "amethyst", "moonstone"],
  custom: SPECIES_NAMES
};
