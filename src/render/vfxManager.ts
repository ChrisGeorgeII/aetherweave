import * as THREE from 'three';
import type { ActiveProjectile } from '../sim/projectiles';
import type { ChemistryGrid, CloudState, SurfaceState } from '../sim/chemistry';
import { createCelMaterial } from './celMaterial';

const SURFACE_COLORS: Record<SurfaceState, number> = {
  dry: 0x000000,
  wet: 0x0284c7,
  burning: 0xf97316,
  frozen: 0x7dd3fc,
  lava: 0xdc2626,
  vines: 0x16a34a,
  shadow: 0x581c87,
  arcane_charged: 0x6366f1,
  stone: 0x57534e,
};

const CLOUD_COLORS: Record<CloudState, number> = {
  none: 0x000000,
  steam: 0xe2e8f0,
  mist: 0xbae6fd,
  ash: 0x78716c,
  radiant_dust: 0xfef08a,
  arcane_field: 0x818cf8,
};

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  ttl: number;
}

const MAX_CHEM_INSTANCES = 400;

export class VfxManager {
  private scene: THREE.Scene;
  private projMeshes = new Map<string, THREE.Mesh>();
  private bursts: BurstParticle[] = [];

  // InstancedMesh for 2.5D Deep Systemic Chemistry (2 draw calls total!)
  private surfaceInstanced: THREE.InstancedMesh;
  private cloudInstanced: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  private tempColor = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    const surfaceGeo = new THREE.BoxGeometry(1.9, 0.14, 1.9);
    const surfaceMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.72,
    });
    this.surfaceInstanced = new THREE.InstancedMesh(surfaceGeo, surfaceMat, MAX_CHEM_INSTANCES);
    this.surfaceInstanced.count = 0;
    this.surfaceInstanced.frustumCulled = false;
    this.scene.add(this.surfaceInstanced);

    const cloudGeo = new THREE.IcosahedronGeometry(0.95, 0);
    const cloudMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.36,
    });
    this.cloudInstanced = new THREE.InstancedMesh(cloudGeo, cloudMat, MAX_CHEM_INSTANCES);
    this.cloudInstanced.count = 0;
    this.cloudInstanced.frustumCulled = false;
    this.scene.add(this.cloudInstanced);
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count = 8): void {
    const geo = new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        geo,
        createCelMaterial(colorHex, { emissive: colorHex, emissiveIntensity: 0.85 })
      );
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.5 + Math.random() * 4.5;
      this.bursts.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 3.5,
        vz: Math.sin(ang) * spd,
        ttl: 0.45 + Math.random() * 0.25,
      });
    }
  }

  syncProjectiles(projectiles: ActiveProjectile[]): void {
    const aliveIds = new Set<string>();
    for (const p of projectiles) {
      aliveIds.add(p.id);
      let mesh = this.projMeshes.get(p.id);
      if (!mesh) {
        let geo: THREE.BufferGeometry;
        if (p.delivery === 'wall') {
          geo = new THREE.BoxGeometry(p.radius * 1.4, 2.6, 0.7);
        } else if (p.delivery === 'pillar') {
          geo = new THREE.CylinderGeometry(1.1, 1.3, 3.2, 7);
        } else if (p.delivery === 'aoe' || p.delivery === 'self_ward') {
          geo = new THREE.CylinderGeometry(p.radius, p.radius, 0.35, 16);
        } else if (p.delivery === 'beam') {
          geo = new THREE.CylinderGeometry(0.28, 0.28, 3.5, 8);
          geo.rotateX(Math.PI / 2);
        } else {
          geo = new THREE.IcosahedronGeometry(Math.min(0.85, p.radius * 0.38), 1);
        }

        mesh = new THREE.Mesh(
          geo,
          createCelMaterial(p.colorHex, {
            emissive: p.colorHex,
            emissiveIntensity: 0.65,
            transparent: p.delivery === 'aoe' || p.delivery === 'self_ward',
            opacity: p.delivery === 'aoe' || p.delivery === 'self_ward' ? 0.55 : 0.95,
          })
        );
        this.scene.add(mesh);
        this.projMeshes.set(p.id, mesh);
      }

      mesh.position.set(p.x, p.delivery === 'aoe' || p.delivery === 'self_ward' ? 0.22 : p.y, p.z);
      if (Math.hypot(p.vx, p.vz) > 0.1) {
        mesh.rotation.y = Math.atan2(p.vx, p.vz);
      }
    }

    for (const [id, mesh] of this.projMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.projMeshes.delete(id);
      }
    }
  }

  syncChemistry(grid: ChemistryGrid, timeSec: number): void {
    const cells = grid.getAllActiveCells();
    let sCount = 0;
    let cCount = 0;

    for (const cell of cells) {
      const world = grid.gridToWorld(cell.gx, cell.gz);
      if (cell.surface !== 'dry' && sCount < MAX_CHEM_INSTANCES) {
        this.dummy.position.set(world.x, 0.07, world.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.surfaceInstanced.setMatrixAt(sCount, this.dummy.matrix);
        this.tempColor.setHex(SURFACE_COLORS[cell.surface]);
        this.surfaceInstanced.setColorAt(sCount, this.tempColor);
        sCount++;
      }

      if (cell.cloud !== 'none' && cCount < MAX_CHEM_INSTANCES) {
        this.dummy.position.set(
          world.x,
          1.35 + Math.sin(timeSec * 2 + cell.gx + cell.gz) * 0.22,
          world.z
        );
        this.dummy.rotation.set(0, timeSec * 0.5, 0);
        this.dummy.scale.setScalar(1.0 + Math.sin(timeSec * 1.5 + cell.gx) * 0.1);
        this.dummy.updateMatrix();
        this.cloudInstanced.setMatrixAt(cCount, this.dummy.matrix);
        this.tempColor.setHex(CLOUD_COLORS[cell.cloud]);
        this.cloudInstanced.setColorAt(cCount, this.tempColor);
        cCount++;
      }
    }

    this.surfaceInstanced.count = sCount;
    this.surfaceInstanced.instanceMatrix.needsUpdate = true;
    if (this.surfaceInstanced.instanceColor) {
      this.surfaceInstanced.instanceColor.needsUpdate = true;
    }

    this.cloudInstanced.count = cCount;
    this.cloudInstanced.instanceMatrix.needsUpdate = true;
    if (this.cloudInstanced.instanceColor) {
      this.cloudInstanced.instanceColor.needsUpdate = true;
    }
  }

  stepBursts(dt: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.ttl -= dt;
      if (b.ttl <= 0) {
        this.scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      b.vy -= 9.5 * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y = Math.max(0.1, b.mesh.position.y + b.vy * dt);
      b.mesh.position.z += b.vz * dt;
      b.mesh.scale.setScalar(Math.max(0.1, b.ttl * 2));
    }
  }
}
