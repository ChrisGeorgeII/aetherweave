import { ELEMENTS, getSequenceSpaceCost, type ElementId } from './elements';
import { scanSequence, type ExecutionStep } from './patternScanner';

export interface ActiveCastChain {
  steps: ExecutionStep[];
  currentIndex: number;
  stepTimer: number;
}

export interface CombatEntity {
  id: string;
  name: string;
  isPlayer: boolean;
  isBoss: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facingYaw: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  level: number;
  xp: number;
  maxBarSpace: number;
  loadout: [ElementId, ElementId, ElementId, ElementId];
  queuedElements: ElementId[];
  reservedMana: number;
  isBlocking: boolean;
  blockStartTime: number;
  guardBreakTimer: number;
  dodgeTimer: number;
  wardTimer: number;
  slowTimer: number;
  rootTimer: number;
  knockbackVx: number;
  knockbackVz: number;
  hazardTickTimer: number;
  activeCast: ActiveCastChain | null;
}

export const PERFECT_BLOCK_WINDOW_SEC = 0.28;
export const BASE_MANA_REGEN_PER_SEC = 14;
export const BLOCKING_MANA_REGEN_PER_SEC = 7.5;
export const CLEAR_MANA_REFUND_RATIO = 0.8;
export const PERFECT_BLOCK_MANA_BURST = 28;
export const MAX_LEVEL = 9;

export function maxBarSpaceForLevel(level: number): number {
  return Math.min(12, Math.max(4, 3 + level)); // Lv1 = 4 ... Lv9 = 12
}

export function xpRequiredForNextLevel(level: number): number {
  return 100 + (level - 1) * 75;
}

export function createCombatEntity(params: {
  id: string;
  name: string;
  isPlayer: boolean;
  isBoss?: boolean;
  x: number;
  z: number;
  hp?: number;
  mana?: number;
  level?: number;
  loadout: [ElementId, ElementId, ElementId, ElementId];
}): CombatEntity {
  const level = params.level ?? 1;
  return {
    id: params.id,
    name: params.name,
    isPlayer: params.isPlayer,
    isBoss: Boolean(params.isBoss),
    x: params.x,
    y: 0,
    z: params.z,
    vx: 0,
    vy: 0,
    vz: 0,
    facingYaw: 0,
    hp: params.hp ?? 100,
    maxHp: params.hp ?? 100,
    mana: params.mana ?? 100,
    maxMana: params.mana ?? 100,
    level,
    xp: 0,
    maxBarSpace: maxBarSpaceForLevel(level),
    loadout: [...params.loadout] as [ElementId, ElementId, ElementId, ElementId],
    queuedElements: [],
    reservedMana: 0,
    isBlocking: false,
    blockStartTime: -99,
    guardBreakTimer: 0,
    dodgeTimer: 0,
    wardTimer: 0,
    slowTimer: 0,
    rootTimer: 0,
    knockbackVx: 0,
    knockbackVz: 0,
    hazardTickTimer: 0,
    activeCast: null,
  };
}

export function queueElement(entity: CombatEntity, element: ElementId): boolean {
  if (entity.guardBreakTimer > 0 || entity.activeCast !== null) return false;
  const def = ELEMENTS[element];
  const usedSpace = getSequenceSpaceCost(entity.queuedElements);
  if (usedSpace + def.spaceCost > entity.maxBarSpace) return false;
  if (entity.mana < def.manaCost) return false;

  entity.queuedElements.push(element);
  entity.mana -= def.manaCost;
  entity.reservedMana += def.manaCost;
  return true;
}

export function clearQueuedBar(entity: CombatEntity): number {
  if (entity.queuedElements.length === 0) return 0;
  const refund = Math.round(entity.reservedMana * CLEAR_MANA_REFUND_RATIO);
  entity.mana = Math.min(entity.maxMana, entity.mana + refund);
  entity.queuedElements = [];
  entity.reservedMana = 0;
  return refund;
}

export function beginCast(entity: CombatEntity): ExecutionStep[] | null {
  if (entity.guardBreakTimer > 0 || entity.activeCast !== null) return null;
  if (entity.queuedElements.length === 0) return null;

  const steps = scanSequence(entity.queuedElements);
  entity.queuedElements = [];
  entity.reservedMana = 0;
  entity.activeCast = {
    steps,
    currentIndex: 0,
    stepTimer: 0.05, // Small crisp wind-up before first step fires
  };
  return steps;
}

export function cancelActiveCast(entity: CombatEntity): boolean {
  if (!entity.activeCast) return false;
  entity.activeCast = null;
  return true;
}

export function setBlocking(entity: CombatEntity, blocking: boolean, simTime: number): void {
  if (entity.guardBreakTimer > 0) {
    entity.isBlocking = false;
    return;
  }
  if (blocking && !entity.isBlocking) {
    entity.blockStartTime = simTime;
    // Block-Cancel: raising Block aborts an active cast chain safely
    if (entity.activeCast) {
      cancelActiveCast(entity);
    }
  }
  entity.isBlocking = blocking;
}

export function triggerJump(entity: CombatEntity, groundY = 0): boolean {
  if (entity.guardBreakTimer > 0 || entity.rootTimer > 0) return false;
  if (entity.y > groundY + 0.14 || entity.vy > 0.15) return false;
  entity.vy = 9.2;
  return true;
}

export function applyImpulse(entity: CombatEntity, ix: number, iz: number, upVy = 0): void {
  entity.knockbackVx += ix;
  entity.knockbackVz += iz;
  if (upVy > 0) {
    entity.vy = Math.max(entity.vy, upVy);
  }
}

export function triggerDodge(entity: CombatEntity, dirX: number, dirZ: number): boolean {
  if (entity.guardBreakTimer > 0 || entity.dodgeTimer > 0 || entity.rootTimer > 0) return false;
  // Dodge-Cancel: dodging immediately aborts an active cast chain
  if (entity.activeCast) {
    cancelActiveCast(entity);
  }
  entity.isBlocking = false;
  entity.dodgeTimer = 0.28;
  const len = Math.hypot(dirX, dirZ) || 1;
  entity.vx = (dirX / len) * 17;
  entity.vz = (dirZ / len) * 17;
  return true;
}

export interface DamageResult {
  actualDamage: number;
  blocked: boolean;
  perfectBlocked: boolean;
  guardBroken: boolean;
  manaRestored: number;
}

/**
 * Resolves incoming damage against Mana-as-Guard and Perfect Block.
 */
export function applyIncomingDamage(
  defender: CombatEntity,
  rawDamage: number,
  guardDrain: number,
  simTime: number
): DamageResult {
  if (defender.dodgeTimer > 0.08) {
    // Brief dodge i-frames
    return { actualDamage: 0, blocked: false, perfectBlocked: false, guardBroken: false, manaRestored: 0 };
  }

  const wardMult = defender.wardTimer > 0 ? 0.55 : 1.0;

  if (defender.isBlocking && defender.guardBreakTimer <= 0) {
    const timeSinceBlock = simTime - defender.blockStartTime;
    if (timeSinceBlock <= PERFECT_BLOCK_WINDOW_SEC) {
      // Perfect Block: 0 damage, 0 mana cost, +Mana burst!
      defender.mana = Math.min(defender.maxMana, defender.mana + PERFECT_BLOCK_MANA_BURST);
      return {
        actualDamage: 0,
        blocked: true,
        perfectBlocked: true,
        guardBroken: false,
        manaRestored: PERFECT_BLOCK_MANA_BURST,
      };
    }

    // Normal Block (Mana-as-Guard): ~80% mitigation, drains Mana
    const reducedDamage = Math.round(rawDamage * 0.2 * wardMult);
    defender.hp = Math.max(0, defender.hp - reducedDamage);
    defender.mana -= guardDrain;

    let guardBroken = false;
    if (defender.mana <= 0) {
      defender.mana = 0;
      defender.isBlocking = false;
      defender.guardBreakTimer = 1.6;
      guardBroken = true;
    }

    return {
      actualDamage: reducedDamage,
      blocked: true,
      perfectBlocked: false,
      guardBroken,
      manaRestored: 0,
    };
  }

  const finalDmg = Math.round(rawDamage * wardMult);
  defender.hp = Math.max(0, defender.hp - finalDmg);
  return {
    actualDamage: finalDmg,
    blocked: false,
    perfectBlocked: false,
    guardBroken: false,
    manaRestored: 0,
  };
}

export function grantXp(entity: CombatEntity, amount: number): boolean {
  if (entity.level >= MAX_LEVEL) return false;
  entity.xp += amount;
  let leveledUp = false;
  while (entity.level < MAX_LEVEL && entity.xp >= xpRequiredForNextLevel(entity.level)) {
    entity.xp -= xpRequiredForNextLevel(entity.level);
    entity.level += 1;
    entity.maxBarSpace = maxBarSpaceForLevel(entity.level);
    entity.maxHp += 10;
    entity.hp = entity.maxHp;
    entity.maxMana += 10;
    entity.mana = entity.maxMana;
    leveledUp = true;
  }
  return leveledUp;
}

export function stepCombatEntity(
  entity: CombatEntity,
  dt: number,
  onStepFire: (step: ExecutionStep) => void
): void {
  // Timers
  if (entity.guardBreakTimer > 0) entity.guardBreakTimer = Math.max(0, entity.guardBreakTimer - dt);
  if (entity.dodgeTimer > 0) entity.dodgeTimer = Math.max(0, entity.dodgeTimer - dt);
  if (entity.wardTimer > 0) entity.wardTimer = Math.max(0, entity.wardTimer - dt);
  if (entity.slowTimer > 0) entity.slowTimer = Math.max(0, entity.slowTimer - dt);
  if (entity.rootTimer > 0) entity.rootTimer = Math.max(0, entity.rootTimer - dt);
  if (entity.hazardTickTimer > 0) entity.hazardTickTimer = Math.max(0, entity.hazardTickTimer - dt);

  // Knockback / Pull impulse decay
  if (Math.abs(entity.knockbackVx) > 0.05 || Math.abs(entity.knockbackVz) > 0.05) {
    entity.x += entity.knockbackVx * dt;
    entity.z += entity.knockbackVz * dt;
    const damp = Math.max(0, 1 - 6.5 * dt);
    entity.knockbackVx *= damp;
    entity.knockbackVz *= damp;
  } else {
    entity.knockbackVx = 0;
    entity.knockbackVz = 0;
  }

  // Passive Mana Regeneration (boosted slightly inside Radiant Ward, reduced while blocking)
  const wardBonus = entity.wardTimer > 0 ? 8 : 0;
  const regenRate =
    (entity.isBlocking ? BLOCKING_MANA_REGEN_PER_SEC : BASE_MANA_REGEN_PER_SEC) + wardBonus;
  if (entity.guardBreakTimer <= 0) {
    entity.mana = Math.min(entity.maxMana, entity.mana + regenRate * dt);
  }

  // Advance Active Cast Chain
  if (entity.activeCast) {
    const speedMult = entity.slowTimer > 0 ? 0.6 : 1.0;
    entity.activeCast.stepTimer -= dt * speedMult;
    if (entity.activeCast.stepTimer <= 0) {
      const step = entity.activeCast.steps[entity.activeCast.currentIndex];
      onStepFire(step);
      entity.activeCast.currentIndex += 1;
      if (entity.activeCast.currentIndex >= entity.activeCast.steps.length) {
        entity.activeCast = null;
      } else {
        entity.activeCast.stepTimer = 0.32;
      }
    }
  }
}
