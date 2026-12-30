export type ElementId =
  | 'fire'
  | 'water'
  | 'earth'
  | 'air'
  | 'light'
  | 'dark'
  | 'nature'
  | 'arcane';

export type ElementTier = 'primal' | 'higher';

export interface ElementDef {
  id: ElementId;
  name: string;
  shortLabel: string;
  tier: ElementTier;
  spaceCost: 1 | 2;
  manaCost: number;
  color: string;
  hex: number;
  /** Harmonic pitch (Hz) for Web Audio procedural chime */
  pitchHz: number;
  description: string;
}

export const ELEMENTS: Record<ElementId, ElementDef> = {
  fire: {
    id: 'fire',
    name: 'Fire',
    shortLabel: 'FIR',
    tier: 'primal',
    spaceCost: 1,
    manaCost: 10,
    color: '#f97316',
    hex: 0xf97316,
    pitchHz: 293.66, // D4
    description: 'Ignition, burst damage, melting, heat propulsion.',
  },
  water: {
    id: 'water',
    name: 'Water',
    shortLabel: 'WAT',
    tier: 'primal',
    spaceCost: 1,
    manaCost: 10,
    color: '#38bdf8',
    hex: 0x38bdf8,
    pitchHz: 329.63, // E4
    description: 'Flow, knockback, cleansing, cooling and freezing.',
  },
  earth: {
    id: 'earth',
    name: 'Earth',
    shortLabel: 'EAR',
    tier: 'primal',
    spaceCost: 1,
    manaCost: 10,
    color: '#d97706',
    hex: 0xd97706,
    pitchHz: 261.63, // C4
    description: 'Barriers, heavy guard break, armor, stone pillars.',
  },
  air: {
    id: 'air',
    name: 'Air',
    shortLabel: 'AIR',
    tier: 'primal',
    spaceCost: 1,
    manaCost: 10,
    color: '#a7f3d0',
    hex: 0xa7f3d0,
    pitchHz: 392.0, // G4
    description: 'Speed, dashes, launches, gusts and deflection.',
  },
  light: {
    id: 'light',
    name: 'Light',
    shortLabel: 'LGT',
    tier: 'higher',
    spaceCost: 2,
    manaCost: 20,
    color: '#fef08a',
    hex: 0xfef08a,
    pitchHz: 523.25, // C5
    description: 'Wards, revelation, piercing beams, purification.',
  },
  dark: {
    id: 'dark',
    name: 'Dark',
    shortLabel: 'DRK',
    tier: 'higher',
    spaceCost: 2,
    manaCost: 20,
    color: '#a855f7',
    hex: 0xa855f7,
    pitchHz: 220.0, // A3
    description: 'Stealth, gravity pull, shadow blinks, void rifts.',
  },
  nature: {
    id: 'nature',
    name: 'Nature',
    shortLabel: 'NAT',
    tier: 'higher',
    spaceCost: 2,
    manaCost: 20,
    color: '#4ade80',
    hex: 0x4ade80,
    pitchHz: 440.0, // A4
    description: 'Healing, living vine bridges, roots and regeneration.',
  },
  arcane: {
    id: 'arcane',
    name: 'Arcane',
    shortLabel: 'ARC',
    tier: 'higher',
    spaceCost: 2,
    manaCost: 20,
    color: '#60a5fa',
    hex: 0x60a5fa,
    pitchHz: 587.33, // D5
    description: 'Time-slow, mirrors, reflection, mana manipulation.',
  },
};

export const ELEMENT_ORDER: ElementId[] = [
  'fire',
  'water',
  'earth',
  'air',
  'light',
  'dark',
  'nature',
  'arcane',
];

export interface ArchetypePreset {
  name: string;
  elements: [ElementId, ElementId, ElementId, ElementId];
  summary: string;
}

export const ARCHETYPE_PRESETS: ArchetypePreset[] = [
  {
    name: 'Primal Weaver',
    elements: ['fire', 'water', 'earth', 'air'],
    summary: 'All 12 Primal combos — ideal for East Wing & starter mastery.',
  },
  {
    name: 'Twilight Druid',
    elements: ['nature', 'water', 'earth', 'fire'],
    summary: 'Vine bridges, snares, wildfire chemistry — ideal for West Wing.',
  },
  {
    name: 'Prism Seer',
    elements: ['light', 'dark', 'arcane', 'air'],
    summary: 'Flash, blinks, mirrors & beams — ideal for South Wing.',
  },
  {
    name: 'Sanctuary Warden',
    elements: ['water', 'nature', 'light', 'arcane'],
    summary: 'Healing sanctuaries, chrono ripples & radiant shields.',
  },
];

export function getSequenceSpaceCost(seq: ElementId[]): number {
  return seq.reduce((sum, el) => sum + ELEMENTS[el].spaceCost, 0);
}

export function getSequenceManaCost(seq: ElementId[]): number {
  return seq.reduce((sum, el) => sum + ELEMENTS[el].manaCost, 0);
}
