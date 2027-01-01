import type { ElementId } from './elements';
import type { SpellDelivery, SpellRecipe } from './recipes';
import type { SurfaceState, CloudState } from './chemistry';

export interface ActiveProjectile {
  id: string;
  casterId: string;
  recipeId?: string;
  name: string;
  delivery: SpellDelivery;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  guardDamage: number;
  colorHex: number;
  ttl: number;
  maxTtl: number;
  puzzleTag?: string;
  surfaceOut?: SurfaceState;
  cloudOut?: CloudState;
  purgeShadow?: boolean;
  hitEntityIds: Set<string>;
  reflectsProjectiles?: boolean;
  blocksMovement?: boolean;
  platformTopY?: number;
  /** Positive pushes away from projectile/caster; negative pulls toward projectile center */
  knockback?: number;
  launchUp?: number;
  slowDuration?: number;
  rootDuration?: number;
}

let projCounter = 0;

export function spawnRecipeProjectile(params: {
  casterId: string;
  recipe: SpellRecipe;
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
}): ActiveProjectile {
  const { recipe, casterId, x, y, z, dirX, dirZ } = params;
  const len = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / len;
  const nz = dirZ / len;
  projCounter += 1;

  const isWall = recipe.delivery === 'wall' || recipe.delivery === 'pillar';
  const isProjectile = recipe.delivery === 'projectile' || recipe.delivery === 'cone';
  const isBeam = recipe.delivery === 'beam';
  const speed = isProjectile ? 18 : isBeam ? 42 : 0;

  const spawnDist = isWall ? 3.5 : recipe.delivery === 'aoe' ? Math.min(7, recipe.range * 0.6) : 1.4;

  const knockbackByRecipe: Record<string, number> = {
    scalding_steam: 11,
    heatwave_surge: 13,
    pyroclastic_surge: 16,
    sandstorm_vortex: -11,
    gravity_well: -14,
    eclipse_rift: -12,
  };

  const slowByRecipe: Record<string, number> = {
    frost_gale: 3.5,
    mudslide_quake: 3.0,
    chrono_ripple: 4.5,
  };

  const rootByRecipe: Record<string, number> = {
    bramble_snare: 2.8,
  };

  const launchUpByRecipe: Record<string, number> = {
    boiling_geyser: 8.5,
    updraft_pillar: 9.5,
  };

  const platformTopY =
    recipe.delivery === 'pillar' ? 3.2 : recipe.delivery === 'wall' ? 2.5 : undefined;

  return {
    id: `proj_${projCounter}`,
    casterId,
    recipeId: recipe.id,
    name: recipe.name,
    delivery: recipe.delivery,
    x: x + nx * spawnDist,
    y: y + 1.1,
    z: z + nz * spawnDist,
    vx: nx * speed,
    vz: nz * speed,
    radius: recipe.radius,
    damage: recipe.damage,
    guardDamage: recipe.guardDamage,
    colorHex: recipe.colorHex,
    ttl: isWall ? 8.0 : recipe.delivery === 'aoe' ? 1.2 : isBeam ? 0.45 : 1.4,
    maxTtl: isWall ? 8.0 : recipe.delivery === 'aoe' ? 1.2 : isBeam ? 0.45 : 1.4,
    puzzleTag: recipe.puzzleTag,
    surfaceOut: recipe.surfaceOut,
    cloudOut: recipe.cloudOut,
    purgeShadow: recipe.id === 'prism_flash' || recipe.id === 'sanctuary_well',
    hitEntityIds: new Set(),
    reflectsProjectiles: recipe.id === 'aegis_mirror',
    blocksMovement: isWall,
    platformTopY,
    knockback: knockbackByRecipe[recipe.id],
    launchUp: launchUpByRecipe[recipe.id],
    slowDuration: slowByRecipe[recipe.id],
    rootDuration: rootByRecipe[recipe.id],
  };
}

export function spawnBasicPulse(params: {
  casterId: string;
  element: ElementId;
  colorHex: number;
  damage: number;
  guardDamage: number;
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
}): ActiveProjectile {
  const len = Math.hypot(params.dirX, params.dirZ) || 1;
  const nx = params.dirX / len;
  const nz = params.dirZ / len;
  projCounter += 1;

  const surfaceByEl: Partial<Record<ElementId, SurfaceState>> = {
    fire: 'burning',
    water: 'wet',
    nature: 'vines',
    dark: 'shadow',
    arcane: 'arcane_charged',
  };

  return {
    id: `pulse_${projCounter}`,
    casterId: params.casterId,
    name: `${params.element.toUpperCase()} Pulse`,
    delivery: 'projectile',
    x: params.x + nx * 1.2,
    y: params.y + 1.1,
    z: params.z + nz * 1.2,
    vx: nx * 21,
    vz: nz * 21,
    radius: 1.0,
    damage: params.damage,
    guardDamage: params.guardDamage,
    colorHex: params.colorHex,
    ttl: 0.95,
    maxTtl: 0.95,
    puzzleTag: params.element === 'fire' ? 'ignite_briars' : undefined,
    surfaceOut: surfaceByEl[params.element],
    purgeShadow: params.element === 'light',
    hitEntityIds: new Set(),
  };
}
