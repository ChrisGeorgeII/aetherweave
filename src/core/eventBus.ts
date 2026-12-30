import type { ElementId } from '../sim/elements';
import type { SpellRecipe } from '../sim/recipes';
import type { SurfaceState, CloudState } from '../sim/chemistry';

export interface GameEvents {
  'element:queued': { element: ElementId; index: number; isMatch: boolean };
  'bar:cleared': { refundedMana: number };
  'spell:cast': {
    casterId: string;
    spellName: string;
    recipeId?: string;
    elements: ElementId[];
    x: number;
    y: number;
    z: number;
  };
  'spell:discovered': { recipe: SpellRecipe; xpGained: number };
  'combat:perfectBlock': { defenderId: string; manaRestored: number; x: number; y: number; z: number };
  'combat:guardBreak': { defenderId: string };
  'combat:hit': { targetId: string; damage: number; blocked: boolean; x: number; y: number; z: number };
  'progression:levelUp': { level: number; maxBarSpace: number };
  'puzzle:solved': { puzzleId: string; title: string; xpGained: number };
  'chemistry:reaction': {
    label: string;
    x: number;
    z: number;
    surface?: SurfaceState;
    cloud?: CloudState;
  };
  'toast:show': { message: string; variant?: 'default' | 'parry' };
}

type Listener<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof GameEvents, Set<Listener<unknown>>>();

  on<K extends keyof GameEvents>(event: K, listener: Listener<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<unknown>);
    return () => set?.delete(listener as Listener<unknown>);
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}
