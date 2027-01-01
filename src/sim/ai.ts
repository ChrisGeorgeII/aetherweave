import {
  beginCast,
  createCombatEntity,
  queueElement,
  type CombatEntity,
} from './combat';
import type { ElementId } from './elements';

export type ConstructArchetype = 'parry_dummy' | 'ember_sentinel' | 'mist_stalker' | 'sanctum_archon';

export interface ConstructAI {
  entity: CombatEntity;
  archetype: ConstructArchetype;
  thinkTimer: number;
  queuePlan: ElementId[];
  orbChargeTimer: number;
  /** Enforces anti-spam cooldown for boss Higher/Multi-Step signature Arts */
  signatureCooldown: number;
  homeX: number;
  homeZ: number;
  active: boolean;
}

export function createConstructAI(
  archetype: ConstructArchetype,
  x: number,
  z: number
): ConstructAI {
  if (archetype === 'parry_dummy') {
    return {
      entity: createCombatEntity({
        id: 'parry_dummy',
        name: 'Parry Training Dummy',
        isPlayer: false,
        isBoss: false,
        x,
        z,
        hp: 9999,
        mana: 100,
        level: 1,
        loadout: ['fire', 'earth', 'water', 'air'],
      }),
      archetype,
      thinkTimer: 2.5,
      queuePlan: [],
      orbChargeTimer: 0,
      signatureCooldown: 999,
      homeX: x,
      homeZ: z,
      active: true,
    };
  }

  if (archetype === 'ember_sentinel') {
    return {
      entity: createCombatEntity({
        id: 'ember_sentinel',
        name: 'Ember Sentinel (Standard)',
        isPlayer: false,
        isBoss: false,
        x,
        z,
        hp: 130,
        mana: 100,
        level: 1,
        loadout: ['fire', 'earth', 'air', 'water'],
      }),
      archetype,
      thinkTimer: 1.6,
      queuePlan: [],
      orbChargeTimer: 0,
      signatureCooldown: 999, // Standard NPCs never use Higher/Multi-Step Arts
      homeX: x,
      homeZ: z,
      active: true,
    };
  }

  if (archetype === 'mist_stalker') {
    return {
      entity: createCombatEntity({
        id: 'mist_stalker',
        name: 'Mist Stalker (Standard)',
        isPlayer: false,
        isBoss: false,
        x,
        z,
        hp: 150,
        mana: 100,
        level: 2,
        loadout: ['water', 'air', 'earth', 'fire'],
      }),
      archetype,
      thinkTimer: 1.4,
      queuePlan: [],
      orbChargeTimer: 0,
      signatureCooldown: 999, // Standard NPCs never use Higher/Multi-Step Arts
      homeX: x,
      homeZ: z,
      active: true,
    };
  }

  // Sanctum Archon (Boss): Baseline Primal attacks + rare, long-cooldown Higher/Multi-Step signature
  return {
    entity: createCombatEntity({
      id: 'sanctum_archon',
      name: 'Sanctum Archon (Boss)',
      isPlayer: false,
      isBoss: true,
      x,
      z,
      hp: 260,
      mana: 140,
      level: 5,
      loadout: ['fire', 'earth', 'air', 'arcane'],
    }),
    archetype,
    thinkTimer: 1.8,
    queuePlan: [],
    orbChargeTimer: 0,
    signatureCooldown: 10.0, // Wait at least 10s before any rare Boss signature Art
    homeX: x,
    homeZ: z,
    active: true,
  };
}

/**
 * Picks the next spell sequence for an AI Construct.
 * Strictly obeys the Anti-Spam Pacing Rule:
 * - Standard Constructs ONLY pick basic 1-element pulses or occasional 2-element Primal pairs.
 * - Boss Constructs use Primal baseline attacks and ONLY rarely trigger a Higher/Multi-Step Art
 *   when `signatureCooldown <= 0`.
 */
export function chooseNextPlan(ai: ConstructAI, rng: () => number = Math.random): ElementId[] {
  if (ai.archetype === 'parry_dummy') {
    return ['fire'];
  }

  if (ai.archetype === 'ember_sentinel') {
    const roll = rng();
    if (roll < 0.55) return ['fire'];
    if (roll < 0.8) return ['earth'];
    return ['fire', 'earth']; // Occasional telegraphed Lava Bolt (Tier 1 Primal)
  }

  if (ai.archetype === 'mist_stalker') {
    const roll = rng();
    if (roll < 0.5) return ['water'];
    if (roll < 0.78) return ['air'];
    return ['water', 'air']; // Occasional Frost Gale (Tier 1 Primal)
  }

  // Sanctum Archon (Boss)
  if (ai.entity.isBoss && ai.signatureCooldown <= 0) {
    ai.signatureCooldown = 14.0; // Long 14-second cooldown between Boss signature Arts
    return rng() < 0.5 ? ['fire', 'earth', 'air'] : ['arcane', 'earth'];
  }

  const roll = rng();
  if (roll < 0.45) return ['fire'];
  if (roll < 0.75) return ['earth'];
  return ['fire', 'earth'];
}

export function stepConstructAI(
  ai: ConstructAI,
  player: CombatEntity,
  dt: number,
  rng: () => number = Math.random
): { castTriggered: boolean } {
  if (!ai.active || ai.entity.hp <= 0) return { castTriggered: false };

  const dx = player.x - ai.entity.x;
  const dz = player.z - ai.entity.z;
  const dist = Math.hypot(dx, dz);

  // Face the player cleanly
  if (dist > 0.1) {
    ai.entity.facingYaw = Math.atan2(dx, dz);
  }

  // Keep parry dummy stationary and only active when player is nearby in Nexus
  if (ai.archetype === 'parry_dummy') {
    if (dist > 14) {
      ai.entity.queuedElements = [];
      ai.queuePlan = [];
      return { castTriggered: false };
    }
  } else {
    // Gentle spacing movement inside the North Sparring Arena (respects Root & Slow)
    if (ai.entity.guardBreakTimer <= 0 && ai.entity.rootTimer <= 0 && !ai.entity.activeCast) {
      const slowMult = ai.entity.slowTimer > 0 ? 0.45 : 1.0;
      const desiredDist = ai.archetype === 'mist_stalker' ? 8 : 10;
      if (dist > desiredDist + 2 && dist < 28) {
        ai.entity.x += (dx / dist) * 3.2 * slowMult * dt;
        ai.entity.z += (dz / dist) * 3.2 * slowMult * dt;
      } else if (dist < desiredDist - 2) {
        ai.entity.x -= (dx / dist) * 2.4 * slowMult * dt;
        ai.entity.z -= (dz / dist) * 2.4 * slowMult * dt;
      }
    }
  }

  if (ai.entity.isBoss && ai.signatureCooldown > 0) {
    ai.signatureCooldown = Math.max(0, ai.signatureCooldown - dt);
  }

  // If actively charging a planned sequence, queue one orb every 0.55s so the player can READ it!
  if (ai.queuePlan.length > 0) {
    ai.orbChargeTimer -= dt;
    if (ai.orbChargeTimer <= 0) {
      const nextEl = ai.queuePlan.shift()!;
      queueElement(ai.entity, nextEl);
      ai.orbChargeTimer = 0.55;
      if (ai.queuePlan.length === 0) {
        // Brief readable telegraph pause before firing
        ai.thinkTimer = 0.45;
      }
    }
    return { castTriggered: false };
  }

  // Fire queued elements after telegraph pause
  if (ai.entity.queuedElements.length > 0 && !ai.entity.activeCast) {
    ai.thinkTimer -= dt;
    if (ai.thinkTimer <= 0) {
      const steps = beginCast(ai.entity);
      ai.thinkTimer = ai.archetype === 'parry_dummy' ? 3.2 : 2.4;
      return { castTriggered: Boolean(steps) };
    }
    return { castTriggered: false };
  }

  // Decide next attack when idle
  if (!ai.entity.activeCast && dist < 24) {
    ai.thinkTimer -= dt;
    if (ai.thinkTimer <= 0) {
      ai.queuePlan = chooseNextPlan(ai, rng);
      ai.orbChargeTimer = 0.25;
    }
  }

  return { castTriggered: false };
}
