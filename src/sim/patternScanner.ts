import { ELEMENTS, type ElementId } from './elements';
import { SPELL_RECIPES, type SpellRecipe } from './recipes';

export type ExecutionStep =
  | {
      kind: 'recipe';
      recipe: SpellRecipe;
      startIndex: number;
      endIndex: number;
      isChainOverlap: boolean;
    }
  | {
      kind: 'pulse';
      element: ElementId;
      index: number;
      damage: number;
      guardDamage: number;
    };

interface TrieNode {
  children: Partial<Record<ElementId, TrieNode>>;
  recipe?: SpellRecipe;
}

function buildTrie(recipes: SpellRecipe[]): TrieNode {
  const root: TrieNode = { children: {} };
  for (const recipe of recipes) {
    let node = root;
    for (const el of recipe.sequence) {
      if (!node.children[el]) {
        node.children[el] = { children: {} };
      }
      node = node.children[el]!;
    }
    node.recipe = recipe;
  }
  return root;
}

const RECIPE_TRIE = buildTrie(SPELL_RECIPES);

function findLongestMatch(queue: ElementId[], start: number): { recipe: SpellRecipe; length: number } | null {
  let node: TrieNode | undefined = RECIPE_TRIE;
  let best: { recipe: SpellRecipe; length: number } | null = null;

  for (let i = start; i < queue.length; i++) {
    node = node.children[queue[i]];
    if (!node) break;
    if (node.recipe) {
      best = { recipe: node.recipe, length: i - start + 1 };
    }
  }
  return best;
}

/**
 * Legend of Legaia-style Pattern Scanner:
 * - Reads left-to-right greedily matching the longest ordered recipe.
 * - Supports 1-element overlapping Chain Arts (e.g. [Fire, Earth, Fire] => Lava Bolt -> Magma Wall
 *   when the tail element of Art A seeds a valid Art B!).
 * - Any unmatched element emits a fast Basic Elemental Pulse so casts never fizzle.
 */
export function scanSequence(queue: ElementId[]): ExecutionStep[] {
  const steps: ExecutionStep[] = [];
  let i = 0;

  while (i < queue.length) {
    const match = findLongestMatch(queue, i);
    if (match) {
      const endIndex = i + match.length - 1;
      steps.push({
        kind: 'recipe',
        recipe: match.recipe,
        startIndex: i,
        endIndex,
        isChainOverlap: false,
      });

      // Check for 1-element Legaia Chain Overlap: if advancing to endIndex (reusing the tail element)
      // starts a new valid recipe AND advancing to endIndex + 1 does NOT start an equally long or longer recipe,
      // allow the overlapping Chain Art!
      const nextIndex = endIndex + 1;
      if (nextIndex < queue.length) {
        const directNext = findLongestMatch(queue, nextIndex);
        const overlapNext = findLongestMatch(queue, endIndex);
        if (overlapNext && (!directNext || overlapNext.length > directNext.length)) {
          steps.push({
            kind: 'recipe',
            recipe: overlapNext.recipe,
            startIndex: endIndex,
            endIndex: endIndex + overlapNext.length - 1,
            isChainOverlap: true,
          });
          i = endIndex + overlapNext.length;
          continue;
        }
      }

      i = nextIndex;
    } else {
      const el = queue[i];
      const def = ELEMENTS[el];
      steps.push({
        kind: 'pulse',
        element: el,
        index: i,
        damage: def.tier === 'higher' ? 14 : 9,
        guardDamage: def.tier === 'higher' ? 12 : 7,
      });
      i += 1;
    }
  }

  return steps;
}

/**
 * Returns the set of bar indices currently participating in matched recipes,
 * plus a human-readable preview label for the Tactical Spell Bar HUD.
 */
export function previewSequence(queue: ElementId[]): {
  steps: ExecutionStep[];
  matchedIndices: Set<number>;
  previewText: string;
} {
  const steps = scanSequence(queue);
  const matchedIndices = new Set<number>();
  const names: string[] = [];

  for (const step of steps) {
    if (step.kind === 'recipe') {
      for (let idx = step.startIndex; idx <= step.endIndex; idx++) {
        matchedIndices.add(idx);
      }
      names.push(step.isChainOverlap ? `⚡${step.recipe.name}` : step.recipe.name);
    } else {
      names.push(`${ELEMENTS[step.element].name} Pulse`);
    }
  }

  return {
    steps,
    matchedIndices,
    previewText: names.join('  →  '),
  };
}
