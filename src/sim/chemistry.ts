export type SurfaceState =
  | 'dry'
  | 'wet'
  | 'burning'
  | 'frozen'
  | 'lava'
  | 'vines'
  | 'shadow'
  | 'arcane_charged'
  | 'stone';

export type CloudState = 'none' | 'steam' | 'mist' | 'ash' | 'radiant_dust' | 'arcane_field';

export interface ChemistryCell {
  gx: number;
  gz: number;
  surface: SurfaceState;
  surfaceTTL: number;
  cloud: CloudState;
  cloudTTL: number;
  persistent: boolean;
}

export interface ChemistryReactionEvent {
  label: string;
  x: number;
  z: number;
  surface?: SurfaceState;
  cloud?: CloudState;
}

const DEFAULT_COMBAT_TTL = 11; // 8–15s combat persistence window

export class ChemistryGrid {
  readonly cellSize: number;
  private cells = new Map<string, ChemistryCell>();
  private tickAccumulator = 0;

  constructor(cellSize = 2) {
    this.cellSize = cellSize;
  }

  private key(gx: number, gz: number): string {
    return `${gx},${gz}`;
  }

  worldToGrid(x: number, z: number): { gx: number; gz: number } {
    return {
      gx: Math.round(x / this.cellSize),
      gz: Math.round(z / this.cellSize),
    };
  }

  gridToWorld(gx: number, gz: number): { x: number; z: number } {
    return {
      x: gx * this.cellSize,
      z: gz * this.cellSize,
    };
  }

  getCellAtWorld(x: number, z: number): ChemistryCell | undefined {
    const { gx, gz } = this.worldToGrid(x, z);
    return this.cells.get(this.key(gx, gz));
  }

  getAllActiveCells(): ChemistryCell[] {
    return Array.from(this.cells.values());
  }

  /**
   * Applies an elemental surface or cloud to a radius in world coordinates,
   * triggering Deep Systemic Chemistry reactions immediately!
   */
  applyEffect(
    x: number,
    z: number,
    radius: number,
    options: {
      surface?: SurfaceState;
      cloud?: CloudState;
      persistent?: boolean;
      ttl?: number;
      purgeShadow?: boolean;
    }
  ): ChemistryReactionEvent[] {
    const reactions: ChemistryReactionEvent[] = [];
    const rCells = Math.max(0, Math.ceil(radius / this.cellSize));
    const center = this.worldToGrid(x, z);
    const ttl = options.ttl ?? DEFAULT_COMBAT_TTL;

    for (let dx = -rCells; dx <= rCells; dx++) {
      for (let dz = -rCells; dz <= rCells; dz++) {
        if (dx * dx + dz * dz > (rCells + 0.35) * (rCells + 0.35)) continue;
        const gx = center.gx + dx;
        const gz = center.gz + dz;
        const k = this.key(gx, gz);
        const existing = this.cells.get(k) ?? {
          gx,
          gz,
          surface: 'dry' as SurfaceState,
          surfaceTTL: 0,
          cloud: 'none' as CloudState,
          cloudTTL: 0,
          persistent: Boolean(options.persistent),
        };

        const worldPos = this.gridToWorld(gx, gz);
        if (options.persistent) {
          existing.persistent = true;
        }

        // Purge Shadow reaction (Light on Shadow)
        if (options.purgeShadow && existing.surface === 'shadow') {
          existing.surface = 'dry';
          existing.surfaceTTL = 0;
          existing.cloud = 'radiant_dust';
          existing.cloudTTL = ttl;
          if (dx === 0 && dz === 0) {
            reactions.push({
              label: 'Radiant Purge!',
              x: worldPos.x,
              z: worldPos.z,
              cloud: 'radiant_dust',
            });
          }
        }

        // Surface Reactions
        if (options.surface) {
          const incoming = options.surface;
          const prev = existing.surface;

          if ((prev === 'lava' && incoming === 'wet') || (prev === 'wet' && incoming === 'lava')) {
            existing.surface = 'stone';
            existing.surfaceTTL = ttl + 3;
            existing.cloud = 'steam';
            existing.cloudTTL = ttl;
            if (dx === 0 && dz === 0) {
              reactions.push({
                label: 'Obsidian Cool + Steam!',
                x: worldPos.x,
                z: worldPos.z,
                surface: 'stone',
                cloud: 'steam',
              });
            }
          } else if (
            (prev === 'vines' && (incoming === 'burning' || incoming === 'lava')) ||
            ((prev === 'burning' || prev === 'lava') && incoming === 'vines')
          ) {
            existing.surface = 'burning';
            existing.surfaceTTL = ttl;
            existing.cloud = 'ash';
            existing.cloudTTL = ttl * 0.7;
            if (dx === 0 && dz === 0) {
              reactions.push({
                label: 'Wildfire Ignition!',
                x: worldPos.x,
                z: worldPos.z,
                surface: 'burning',
              });
            }
          } else if (prev === 'frozen' && (incoming === 'burning' || incoming === 'lava')) {
            existing.surface = 'wet';
            existing.surfaceTTL = ttl;
            existing.cloud = 'steam';
            existing.cloudTTL = ttl * 0.7;
            if (dx === 0 && dz === 0) {
              reactions.push({
                label: 'Flash Melt!',
                x: worldPos.x,
                z: worldPos.z,
                surface: 'wet',
                cloud: 'steam',
              });
            }
          } else if (prev === 'wet' && incoming === 'frozen') {
            existing.surface = 'frozen';
            existing.surfaceTTL = ttl + 2;
            if (dx === 0 && dz === 0) {
              reactions.push({
                label: 'Flash Freeze!',
                x: worldPos.x,
                z: worldPos.z,
                surface: 'frozen',
              });
            }
          } else if (prev === 'burning' && incoming === 'wet') {
            existing.surface = 'wet';
            existing.surfaceTTL = ttl;
            existing.cloud = 'steam';
            existing.cloudTTL = ttl;
            if (dx === 0 && dz === 0) {
              reactions.push({
                label: 'Steam Quench!',
                x: worldPos.x,
                z: worldPos.z,
                cloud: 'steam',
              });
            }
          } else {
            existing.surface = incoming;
            existing.surfaceTTL = ttl;
          }
        }

        if (options.cloud) {
          existing.cloud = options.cloud;
          existing.cloudTTL = ttl;
        }

        if (existing.surface !== 'dry' || existing.cloud !== 'none') {
          this.cells.set(k, existing);
        }
      }
    }

    return reactions;
  }

  /**
   * Deterministic 10 Hz simulation step:
   * - Spreads Wildfire across adjacent Vines tiles.
   * - Decrements TTL on non-persistent combat tiles and cleans up expired cells.
   */
  step(dt: number): ChemistryReactionEvent[] {
    this.tickAccumulator += dt;
    const reactions: ChemistryReactionEvent[] = [];

    while (this.tickAccumulator >= 0.1) {
      this.tickAccumulator -= 0.1;
      const toIgnite: ChemistryCell[] = [];

      for (const cell of this.cells.values()) {
        // Wildfire spreads from burning/lava to adjacent vines
        if (cell.surface === 'burning' || cell.surface === 'lava') {
          const neighbors = [
            this.cells.get(this.key(cell.gx + 1, cell.gz)),
            this.cells.get(this.key(cell.gx - 1, cell.gz)),
            this.cells.get(this.key(cell.gx, cell.gz + 1)),
            this.cells.get(this.key(cell.gx, cell.gz - 1)),
          ];
          for (const n of neighbors) {
            if (n && n.surface === 'vines') {
              toIgnite.push(n);
            }
          }
        }

        // Decrement combat TTL (persistent puzzle tiles never expire)
        if (!cell.persistent) {
          if (cell.surface !== 'dry') {
            cell.surfaceTTL -= 0.1;
            if (cell.surfaceTTL <= 0) {
              cell.surface = 'dry';
              cell.surfaceTTL = 0;
            }
          }
          if (cell.cloud !== 'none') {
            cell.cloudTTL -= 0.1;
            if (cell.cloudTTL <= 0) {
              cell.cloud = 'none';
              cell.cloudTTL = 0;
            }
          }
        }
      }

      for (const n of toIgnite) {
        n.surface = 'burning';
        n.surfaceTTL = DEFAULT_COMBAT_TTL;
        n.persistent = false;
        const pos = this.gridToWorld(n.gx, n.gz);
        reactions.push({ label: 'Wildfire Spread!', x: pos.x, z: pos.z, surface: 'burning' });
      }

      // Prune empty non-persistent cells
      for (const [k, cell] of this.cells.entries()) {
        if (!cell.persistent && cell.surface === 'dry' && cell.cloud === 'none') {
          this.cells.delete(k);
        }
      }
    }

    return reactions;
  }

  clearNonPersistent(): void {
    for (const [k, cell] of this.cells.entries()) {
      if (!cell.persistent) {
        this.cells.delete(k);
      }
    }
  }
}
