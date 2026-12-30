import * as THREE from 'three';
import type { SanctumPuzzle } from '../sim/puzzles';
import { createCelMaterial } from './celMaterial';

export interface WorldInteractable {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  action: 'loadout' | 'summon_ember' | 'summon_mist' | 'summon_archon';
}

export class WorldBuilder {
  readonly group = new THREE.Group();
  readonly interactables: WorldInteractable[] = [];
  private puzzleMeshes = new Map<string, { crystal: THREE.Mesh; ring: THREE.Mesh }>();

  constructor(scene: THREE.Scene, puzzles: SanctumPuzzle[]) {
    this.buildSanctumPlatforms();
    this.buildInteractables();
    this.buildPuzzleMonuments(puzzles);
    scene.add(this.group);
  }

  private addFloor(x: number, z: number, w: number, d: number, color: number): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), createCelMaterial(color));
    mesh.position.set(x, -0.6, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private addPillar(x: number, z: number, height: number, color: number): void {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.85, height, 6),
      createCelMaterial(color)
    );
    mesh.position.set(x, height / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private buildSanctumPlatforms(): void {
    // Center: The Nexus Courtyard (30m x 30m)
    this.addFloor(0, 0, 32, 32, 0xcbd5e1);

    // North: The Sparring Arena (36m x 36m)
    this.addFloor(0, -34, 36, 36, 0x94a3b8);
    // Decorative arena ring pillars
    for (const [px, pz] of [
      [-12, -26],
      [12, -26],
      [-12, -42],
      [12, -42],
    ]) {
      this.addPillar(px, pz, 4.8, 0x64748b);
    }

    // East: Forge & Glacier Wing
    this.addFloor(34, 0, 36, 16, 0x7c2d12);
    this.addFloor(24, 0, 6, 16, 0x0ea5e9); // Canal strip

    // West: Overgrown Abyss Wing
    this.addFloor(-34, 0, 36, 16, 0x14532d);

    // South: Twilight Prism Wing
    this.addFloor(0, 34, 16, 36, 0x312e81);

    // Corner decorative obelisks in Nexus
    for (const [px, pz] of [
      [-13, -13],
      [13, -13],
      [-13, 13],
      [13, 13],
    ]) {
      this.addPillar(px, pz, 5.5, 0xe2e8f0);
    }
  }

  private buildInteractables(): void {
    // Loadout & Grimoire Shrine (Center-West of Nexus)
    const shrine = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      createCelMaterial(0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.55 })
    );
    shrine.position.set(-7, 1.6, 5);
    shrine.castShadow = true;
    this.group.add(shrine);

    this.interactables.push({
      id: 'loadout_shrine',
      label: 'Open Loadout & Grimoire Shrine',
      x: -7,
      z: 5,
      radius: 3.5,
      action: 'loadout',
    });

    // North Arena Summoning Pedestals (3 Constructs)
    const pedestals: Array<{
      x: number;
      z: number;
      color: number;
      label: string;
      action: WorldInteractable['action'];
    }> = [
      {
        x: -7,
        z: -21,
        color: 0xf97316,
        label: 'Summon Ember Sentinel (Standard)',
        action: 'summon_ember',
      },
      {
        x: 0,
        z: -21,
        color: 0x38bdf8,
        label: 'Summon Mist Stalker (Standard)',
        action: 'summon_mist',
      },
      {
        x: 7,
        z: -21,
        color: 0xa855f7,
        label: 'Summon Sanctum Archon (Boss)',
        action: 'summon_archon',
      },
    ];

    for (const p of pedestals) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.1, 1.2, 6),
        createCelMaterial(0x475569)
      );
      base.position.set(p.x, 0.6, p.z);
      this.group.add(base);

      const orb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.45, 0),
        createCelMaterial(p.color, { emissive: p.color, emissiveIntensity: 0.7 })
      );
      orb.position.set(p.x, 1.7, p.z);
      this.group.add(orb);

      this.interactables.push({
        id: p.action,
        label: p.label,
        x: p.x,
        z: p.z,
        radius: 3.0,
        action: p.action,
      });
    }
  }

  private buildPuzzleMonuments(puzzles: SanctumPuzzle[]): void {
    for (const p of puzzles) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(p.radius * 0.55, p.radius * 0.72, 20),
        new THREE.MeshBasicMaterial({
          color: p.solved ? 0x4ade80 : p.keystoneColorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, 0.06, p.z);
      this.group.add(ring);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(p.id === 'nexus_apex_monument' ? 1.5 : 0.85, 0),
        createCelMaterial(p.solved ? 0x4ade80 : p.keystoneColorHex, {
          emissive: p.solved ? 0x22c55e : p.keystoneColorHex,
          emissiveIntensity: p.solved ? 0.9 : 0.35,
        })
      );
      crystal.position.set(p.x, p.id === 'nexus_apex_monument' ? 2.4 : 1.5, p.z);
      crystal.castShadow = true;
      this.group.add(crystal);

      this.puzzleMeshes.set(p.id, { crystal, ring });
    }
  }

  syncPuzzles(puzzles: SanctumPuzzle[], timeSec: number): void {
    for (const p of puzzles) {
      const entry = this.puzzleMeshes.get(p.id);
      if (!entry) continue;
      entry.crystal.rotation.y = timeSec * (p.solved ? 1.8 : 0.6);
      if (p.solved) {
        const mat = entry.crystal.material as THREE.MeshToonMaterial;
        mat.color.setHex(0x4ade80);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 0.9;
        (entry.ring.material as THREE.MeshBasicMaterial).color.setHex(0x4ade80);
      }
    }
  }
}
