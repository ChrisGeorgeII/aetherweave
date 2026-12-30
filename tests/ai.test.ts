import { describe, expect, it } from 'vitest';
import { chooseNextPlan, createConstructAI } from '../src/sim/ai';
import { ELEMENTS } from '../src/sim/elements';

describe('Mirror-System AI Anti-Spam Pacing Rules', () => {
  it('ensures Standard Constructs never use Higher-Element or Multi-Step (3+) Arts', () => {
    const ember = createConstructAI('ember_sentinel', 0, -30);
    const mist = createConstructAI('mist_stalker', 0, -30);

    for (let i = 0; i < 100; i++) {
      const ePlan = chooseNextPlan(ember, () => i / 100);
      const mPlan = chooseNextPlan(mist, () => i / 100);

      expect(ePlan.length).toBeLessThanOrEqual(2);
      expect(mPlan.length).toBeLessThanOrEqual(2);
      for (const el of [...ePlan, ...mPlan]) {
        expect(ELEMENTS[el].tier).toBe('primal');
      }
    }
  });

  it('allows Boss Constructs to use Higher/Multi-Step Arts ONLY when signatureCooldown <= 0 and resets cooldown', () => {
    const boss = createConstructAI('sanctum_archon', 0, -30);
    // While on cooldown, boss stays strictly Primal (<= 2)
    expect(boss.signatureCooldown).toBeGreaterThan(0);
    const baseline = chooseNextPlan(boss, () => 0.9);
    expect(baseline.length).toBeLessThanOrEqual(2);
    expect(baseline.every((el) => ELEMENTS[el].tier === 'primal')).toBe(true);

    // Once cooldown reaches 0, boss triggers a signature Art and resets to a long cooldown
    boss.signatureCooldown = 0;
    const sig = chooseNextPlan(boss, () => 0.2);
    expect(sig.length === 3 || sig.some((el) => ELEMENTS[el].tier === 'higher')).toBe(true);
    expect(boss.signatureCooldown).toBeGreaterThanOrEqual(10);
  });
});
