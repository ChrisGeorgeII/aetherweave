import { describe, expect, it } from 'vitest';
import {
  applyImpulse,
  applyIncomingDamage,
  beginCast,
  clearQueuedBar,
  createCombatEntity,
  grantXp,
  queueElement,
  setBlocking,
  stepCombatEntity,
  triggerDodge,
  triggerJump,
} from '../src/sim/combat';

describe('Combat, Mana-as-Guard, Perfect Block & Bar Growth', () => {
  it('enforces Bar Space limits (Primal=1, Higher=2) and grows from 4 to 12 with leveling', () => {
    const player = createCombatEntity({
      id: 'p1',
      name: 'Weaver',
      isPlayer: true,
      x: 0,
      z: 0,
      level: 1,
      loadout: ['fire', 'earth', 'light', 'arcane'],
    });
    expect(player.maxBarSpace).toBe(4);
    expect(queueElement(player, 'light')).toBe(true); // 2 space
    expect(queueElement(player, 'arcane')).toBe(true); // 4 space total
    expect(queueElement(player, 'fire')).toBe(false); // Exceeds 4 space!

    grantXp(player, 10000);
    expect(player.level).toBe(9);
    expect(player.maxBarSpace).toBe(12);
  });

  it('refunds 80% mana on Clear', () => {
    const player = createCombatEntity({
      id: 'p1',
      name: 'Weaver',
      isPlayer: true,
      x: 0,
      z: 0,
      mana: 100,
      loadout: ['fire', 'earth', 'water', 'air'],
    });
    queueElement(player, 'fire');
    queueElement(player, 'earth');
    expect(player.mana).toBe(80);
    const refund = clearQueuedBar(player);
    expect(refund).toBe(16);
    expect(player.mana).toBe(96);
  });

  it('triggers Perfect Block (0 dmg, +Mana burst) and Mana-as-Guard Break on empty mana', () => {
    const player = createCombatEntity({
      id: 'p1',
      name: 'Weaver',
      isPlayer: true,
      x: 0,
      z: 0,
      mana: 50,
      loadout: ['fire', 'earth', 'water', 'air'],
    });

    // Perfect Block within 0.28s window
    setBlocking(player, true, 10.0);
    const parry = applyIncomingDamage(player, 30, 25, 10.15);
    expect(parry.perfectBlocked).toBe(true);
    expect(parry.actualDamage).toBe(0);
    expect(parry.manaRestored).toBeGreaterThan(0);

    // Normal Block after window drains mana and triggers Guard Break when depleted
    player.mana = 15;
    const normal = applyIncomingDamage(player, 30, 25, 11.0);
    expect(normal.perfectBlocked).toBe(false);
    expect(normal.blocked).toBe(true);
    expect(normal.guardBroken).toBe(true);
    expect(player.guardBreakTimer).toBeGreaterThan(0);
  });

  it('allows Dodge-Cancel and Block-Cancel out of an active cast chain', () => {
    const player = createCombatEntity({
      id: 'p1',
      name: 'Weaver',
      isPlayer: true,
      x: 0,
      z: 0,
      loadout: ['fire', 'earth', 'water', 'air'],
    });
    queueElement(player, 'fire');
    queueElement(player, 'earth');
    beginCast(player);
    expect(player.activeCast).not.toBeNull();

    triggerDodge(player, 1, 0);
    expect(player.activeCast).toBeNull();

    player.dodgeTimer = 0;
    queueElement(player, 'fire');
    beginCast(player);
    setBlocking(player, true, 2.0);
    expect(player.activeCast).toBeNull();
  });

  it('allows Jump when grounded or on a spell wall/pillar, blocks mid-air and rooted jumps', () => {
    const player = createCombatEntity({
      id: 'p1',
      name: 'Weaver',
      isPlayer: true,
      x: 0,
      z: 0,
      loadout: ['fire', 'earth', 'water', 'air'],
    });

    expect(triggerJump(player, 0)).toBe(true);
    expect(player.vy).toBeGreaterThan(8);
    // Already ascending: cannot double-jump
    expect(triggerJump(player, 0)).toBe(false);

    // Landed on a Magma Wall at y = 2.5
    player.y = 2.5;
    player.vy = 0;
    expect(triggerJump(player, 2.5)).toBe(true);

    // Rooted cannot jump or dodge
    player.y = 0;
    player.vy = 0;
    player.rootTimer = 2.0;
    expect(triggerJump(player, 0)).toBe(false);
    expect(triggerDodge(player, 1, 0)).toBe(false);
  });

  it('applies and smoothly decays knockback/pull impulses during stepCombatEntity', () => {
    const enemy = createCombatEntity({
      id: 'e1',
      name: 'Construct',
      isPlayer: false,
      x: 0,
      z: 0,
      loadout: ['fire', 'earth', 'water', 'air'],
    });

    applyImpulse(enemy, 10, 0, 8.5);
    expect(enemy.vy).toBe(8.5);
    stepCombatEntity(enemy, 0.1, () => {});
    expect(enemy.x).toBeGreaterThan(0.5);
    expect(enemy.knockbackVx).toBeLessThan(10);
  });
});
