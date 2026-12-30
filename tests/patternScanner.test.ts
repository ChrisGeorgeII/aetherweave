import { describe, expect, it } from 'vitest';
import { SPELL_RECIPES } from '../src/sim/recipes';
import { previewSequence, scanSequence } from '../src/sim/patternScanner';

describe('Pattern Scanner (Legend of Legaia Sequential Rules)', () => {
  it('recognizes all 25 starter recipes accurately', () => {
    expect(SPELL_RECIPES).toHaveLength(25);
    for (const recipe of SPELL_RECIPES) {
      const steps = scanSequence(recipe.sequence);
      expect(steps).toHaveLength(1);
      expect(steps[0].kind).toBe('recipe');
      if (steps[0].kind === 'recipe') {
        expect(steps[0].recipe.id).toBe(recipe.id);
      }
    }
  });

  it('distinguishes element order (Fire -> Earth vs Earth -> Fire)', () => {
    const fe = scanSequence(['fire', 'earth']);
    const ef = scanSequence(['earth', 'fire']);
    expect(fe[0].kind === 'recipe' && fe[0].recipe.id).toBe('lava_bolt');
    expect(ef[0].kind === 'recipe' && ef[0].recipe.id).toBe('magma_wall');
  });

  it('supports overlapping Legaia Chain Arts (Fire -> Earth -> Fire)', () => {
    const steps = scanSequence(['fire', 'earth', 'fire']);
    expect(steps).toHaveLength(2);
    expect(steps[0].kind === 'recipe' && steps[0].recipe.id).toBe('lava_bolt');
    expect(steps[1].kind === 'recipe' && steps[1].recipe.id).toBe('magma_wall');
    expect(steps[1].kind === 'recipe' && steps[1].isChainOverlap).toBe(true);
  });

  it('emits basic elemental pulses for unmatched elements so casts never fizzle', () => {
    const steps = scanSequence(['fire', 'fire']);
    expect(steps).toHaveLength(2);
    expect(steps[0].kind).toBe('pulse');
    expect(steps[1].kind).toBe('pulse');
  });

  it('produces matched index highlights and preview text', () => {
    const preview = previewSequence(['fire', 'earth', 'air']);
    expect(preview.previewText).toContain('Pyroclastic Surge');
    expect(preview.matchedIndices.size).toBe(3);
  });
});
