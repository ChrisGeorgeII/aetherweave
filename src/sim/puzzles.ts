export type SanctumWing = 'nexus' | 'north' | 'east' | 'west' | 'south';

export interface SanctumPuzzle {
  id: string;
  wing: SanctumWing;
  title: string;
  requiredTag: string;
  hint: string;
  x: number;
  z: number;
  radius: number;
  solved: boolean;
  xpReward: number;
  keystoneColorHex: number;
}

export function createSanctumPuzzles(alreadySolved: string[] = []): SanctumPuzzle[] {
  const solvedSet = new Set(alreadySolved);

  const list: Omit<SanctumPuzzle, 'solved'>[] = [
    // East Wing: Forge & Glacier (Primal Trials)
    {
      id: 'east_ice_bridge',
      wing: 'east',
      title: 'Frozen Canal Bridge',
      requiredTag: 'freeze_bridge',
      hint: 'Cast Frost Gale (Water → Air) across the canal.',
      x: 24,
      z: 0,
      radius: 4.5,
      xpReward: 40,
      keystoneColorHex: 0x38bdf8,
    },
    {
      id: 'east_ice_gate',
      wing: 'east',
      title: 'Reinforced Glacier Gate',
      requiredTag: 'melt_ice',
      hint: 'Cast Lava Bolt (Fire → Earth) to melt the gate.',
      x: 34,
      z: 0,
      radius: 4.2,
      xpReward: 45,
      keystoneColorHex: 0xf97316,
    },
    {
      id: 'east_monolith',
      wing: 'east',
      title: 'East Keystone Monolith',
      requiredTag: 'shatter_monolith',
      hint: 'Cast Pyroclastic Surge (Fire → Earth → Air) to shatter the monolith.',
      x: 44,
      z: 0,
      radius: 4.5,
      xpReward: 80,
      keystoneColorHex: 0xef4444,
    },

    // West Wing: Overgrown Abyss (Nature / Water / Earth / Fire)
    {
      id: 'west_vine_chasm',
      wing: 'west',
      title: 'Living Vine Chasm',
      requiredTag: 'vine_bridge',
      hint: 'Cast Bloom Bridge (Nature → Water) to grow a vine span.',
      x: -24,
      z: 0,
      radius: 4.5,
      xpReward: 45,
      keystoneColorHex: 0x4ade80,
    },
    {
      id: 'west_briar_wall',
      wing: 'west',
      title: 'Deadwood Briar Barrier',
      requiredTag: 'ignite_briars',
      hint: 'Ignite the dry briars with Fire or Ember Jet (Fire → Air).',
      x: -34,
      z: 0,
      radius: 4.5,
      xpReward: 45,
      keystoneColorHex: 0xfb923c,
    },
    {
      id: 'west_corrupted_altar',
      wing: 'west',
      title: 'West Keystone Altar',
      requiredTag: 'purify_altar',
      hint: 'Cast Sanctuary Well (Water → Nature → Light) to purify the altar.',
      x: -44,
      z: 0,
      radius: 5.0,
      xpReward: 90,
      keystoneColorHex: 0x22c55e,
    },

    // South Wing: Twilight Prism (Light / Dark / Arcane / Air)
    {
      id: 'south_dark_hall',
      wing: 'south',
      title: 'Shadowed Rune Hall',
      requiredTag: 'reveal_runes',
      hint: 'Cast Prism Flash (Light → Air) to illuminate the hidden runes.',
      x: 0,
      z: 24,
      radius: 5.0,
      xpReward: 45,
      keystoneColorHex: 0xfef08a,
    },
    {
      id: 'south_laser_mirror',
      wing: 'south',
      title: 'Ancient Beam Receptor',
      requiredTag: 'reflect_laser',
      hint: 'Cast Aegis Mirror (Arcane → Earth) to redirect the crystal beam.',
      x: 0,
      z: 34,
      radius: 4.5,
      xpReward: 55,
      keystoneColorHex: 0x60a5fa,
    },
    {
      id: 'south_timed_vault',
      wing: 'south',
      title: 'South Keystone Vault',
      requiredTag: 'slow_gate',
      hint: 'Cast Chrono Ripple (Arcane → Water) to slow the vault gate.',
      x: 0,
      z: 44,
      radius: 5.0,
      xpReward: 90,
      keystoneColorHex: 0xa855f7,
    },

    // Central Nexus: Apex Monument
    {
      id: 'nexus_apex_monument',
      wing: 'nexus',
      title: 'Central Apex Monument',
      requiredTag: 'awaken_apex',
      hint: 'Cast Primordial Caldera (Earth → Nature → Water → Fire) at the Nexus Monument.',
      x: 0,
      z: -8,
      radius: 5.5,
      xpReward: 150,
      keystoneColorHex: 0xfbbf24,
    },
  ];

  return list.map((p) => ({
    ...p,
    solved: solvedSet.has(p.id),
  }));
}

export function trySolvePuzzleAt(
  puzzles: SanctumPuzzle[],
  x: number,
  z: number,
  puzzleTag?: string
): SanctumPuzzle | null {
  if (!puzzleTag) return null;
  for (const p of puzzles) {
    if (p.solved) continue;
    if (p.requiredTag !== puzzleTag) continue;
    const dist = Math.hypot(p.x - x, p.z - z);
    if (dist <= p.radius + 2.5) {
      p.solved = true;
      return p;
    }
  }
  return null;
}

export function getZoneNameAt(x: number, z: number): { wing: SanctumWing; label: string } {
  if (z < -17) return { wing: 'north', label: 'North — The Sparring Arena' };
  if (x > 17) return { wing: 'east', label: 'East — Forge & Glacier Wing' };
  if (x < -17) return { wing: 'west', label: 'West — Overgrown Abyss Wing' };
  if (z > 17) return { wing: 'south', label: 'South — Twilight Prism Wing' };
  return { wing: 'nexus', label: 'Center — The Nexus Courtyard' };
}
