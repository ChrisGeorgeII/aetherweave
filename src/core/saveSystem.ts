import type { ElementId } from '../sim/elements';

export interface SaveData {
  version: 1;
  level: number;
  xp: number;
  loadout: [ElementId, ElementId, ElementId, ElementId];
  discoveredSpells: string[];
  solvedPuzzles: string[];
  quality: 'auto' | 'native4k' | 'performance';
  volume: number;
  sensitivity: number;
}

const STORAGE_KEY = 'aetherweave_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    level: 1,
    xp: 0,
    loadout: ['fire', 'water', 'earth', 'air'],
    discoveredSpells: [],
    solvedPuzzles: [],
    quality: 'auto',
    volume: 0.65,
    sensitivity: 1.0,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...createDefaultSave(),
      ...parsed,
      version: 1,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private-browsing errors cleanly
  }
}

export function encodeSaveCode(data: SaveData): string {
  const json = JSON.stringify(data);
  return btoa(unescape(encodeURIComponent(json)));
}

export function decodeSaveCode(code: string): SaveData | null {
  try {
    const json = decodeURIComponent(escape(atob(code.trim())));
    const parsed = JSON.parse(json) as Partial<SaveData>;
    if (parsed.version !== 1 || !Array.isArray(parsed.loadout) || parsed.loadout.length !== 4) {
      return null;
    }
    return {
      ...createDefaultSave(),
      ...parsed,
      version: 1,
    };
  } catch {
    return null;
  }
}
