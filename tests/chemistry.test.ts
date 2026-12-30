import { describe, expect, it } from 'vitest';
import { ChemistryGrid } from '../src/sim/chemistry';

describe('Deep Systemic Chemistry Grid', () => {
  it('cools Lava with Water into solid Stone + Steam cloud', () => {
    const grid = new ChemistryGrid(2);
    grid.applyEffect(0, 0, 1, { surface: 'lava' });
    const reactions = grid.applyEffect(0, 0, 1, { surface: 'wet' });
    const cell = grid.getCellAtWorld(0, 0);

    expect(reactions.some((r) => r.label.includes('Obsidian'))).toBe(true);
    expect(cell?.surface).toBe('stone');
    expect(cell?.cloud).toBe('steam');
  });

  it('ignites Vines with Fire and spreads Wildfire to adjacent Vine tiles on 10 Hz tick', () => {
    const grid = new ChemistryGrid(2);
    grid.applyEffect(0, 0, 0, { surface: 'vines', persistent: true });
    grid.applyEffect(2, 0, 0, { surface: 'vines', persistent: true });

    grid.applyEffect(0, 0, 0, { surface: 'burning' });
    expect(grid.getCellAtWorld(0, 0)?.surface).toBe('burning');

    const spreadReactions = grid.step(0.15);
    expect(spreadReactions.some((r) => r.label.includes('Wildfire'))).toBe(true);
    expect(grid.getCellAtWorld(2, 0)?.surface).toBe('burning');
  });

  it('purges Shadow tiles with Light', () => {
    const grid = new ChemistryGrid(2);
    grid.applyEffect(4, 4, 0, { surface: 'shadow' });
    const reactions = grid.applyEffect(4, 4, 0, { purgeShadow: true });
    expect(reactions.some((r) => r.label.includes('Radiant Purge'))).toBe(true);
    expect(grid.getCellAtWorld(4, 4)?.surface).toBe('dry');
    expect(grid.getCellAtWorld(4, 4)?.cloud).toBe('radiant_dust');
  });

  it('decays combat surfaces after TTL while keeping persistent puzzle surfaces intact', () => {
    const grid = new ChemistryGrid(2);
    grid.applyEffect(0, 0, 0, { surface: 'lava', ttl: 1.0, persistent: false });
    grid.applyEffect(10, 10, 0, { surface: 'frozen', persistent: true });

    grid.step(1.5);
    expect(grid.getCellAtWorld(0, 0)).toBeUndefined();
    expect(grid.getCellAtWorld(10, 10)?.surface).toBe('frozen');
  });
});
