import * as THREE from 'three';
import { ELEMENTS, type ElementId } from '../sim/elements';
import type { CombatEntity } from '../sim/combat';
import { createCelMaterial } from './celMaterial';

/**
 * Stylized low-poly Hooded Spellweaver with 3D Orbiting Element Orbs
 * and directional Block Ward. Shared by Player and Mirror-System PvE Constructs.
 */
export class WeaverRig {
  readonly group = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private shieldMesh: THREE.Mesh;
  private lockRing: THREE.Mesh;
  private orbGroup = new THREE.Group();
  private orbMeshes: THREE.Mesh[] = [];
  private orbGeo = new THREE.IcosahedronGeometry(0.22, 1);

  constructor(cloakColor: number, trimColor: number, scale = 1) {
    this.group.scale.setScalar(scale);

    // Robe / Cloak body
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.45, 7),
      createCelMaterial(cloakColor)
    );
    robe.position.y = 0.72;
    robe.castShadow = true;
    this.bodyGroup.add(robe);

    // Mantle / Shoulder trim
    const mantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.56, 0.35, 7),
      createCelMaterial(trimColor)
    );
    mantle.position.y = 1.28;
    mantle.castShadow = true;
    this.bodyGroup.add(mantle);

    // Hooded Head
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.58, 7),
      createCelMaterial(cloakColor)
    );
    hood.position.y = 1.72;
    hood.castShadow = true;
    this.bodyGroup.add(hood);

    // Glowing Eyes inside hood
    const eyes = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.08),
      createCelMaterial(0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 0.9 })
    );
    eyes.position.set(0, 1.62, 0.25);
    this.bodyGroup.add(eyes);

    this.group.add(this.bodyGroup);

    // Elemental Block Ward (front translucent hex-disc)
    this.shieldMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.1, 6),
      createCelMaterial(0x38bdf8, {
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.shieldMesh.rotation.x = Math.PI / 2;
    this.shieldMesh.position.set(0, 1.1, 0.92);
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    // Lock-On Target Ground Ring (shown on locked enemy)
    this.lockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    this.lockRing.rotation.x = -Math.PI / 2;
    this.lockRing.position.y = 0.08;
    this.lockRing.visible = false;
    this.group.add(this.lockRing);

    // Orbiting Element Orbs Container
    this.orbGroup.position.y = 1.38;
    this.group.add(this.orbGroup);
  }

  setLockedOn(locked: boolean): void {
    this.lockRing.visible = locked;
  }

  sync(entity: CombatEntity, timeSec: number): void {
    this.group.position.set(entity.x, entity.y, entity.z);
    this.group.rotation.y = entity.facingYaw;

    // Gentle hover/breathing bob; tilt if Guard Broken
    if (entity.guardBreakTimer > 0) {
      this.bodyGroup.rotation.z = Math.sin(timeSec * 24) * 0.22;
      this.bodyGroup.position.y = 0;
    } else {
      this.bodyGroup.rotation.z = 0;
      this.bodyGroup.position.y = Math.sin(timeSec * 3.2) * 0.05;
    }

    // Block Ward visibility
    this.shieldMesh.visible = entity.isBlocking || entity.wardTimer > 0;
    if (entity.wardTimer > 0 && !entity.isBlocking) {
      this.shieldMesh.scale.setScalar(1.35);
    } else {
      this.shieldMesh.scale.setScalar(1.0);
    }

    this.syncOrbitingOrbs(entity.queuedElements, timeSec);
  }

  private syncOrbitingOrbs(queued: ElementId[], timeSec: number): void {
    while (this.orbMeshes.length < queued.length) {
      const mesh = new THREE.Mesh(
        this.orbGeo,
        createCelMaterial(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.75 })
      );
      this.orbGroup.add(mesh);
      this.orbMeshes.push(mesh);
    }

    for (let i = 0; i < this.orbMeshes.length; i++) {
      const mesh = this.orbMeshes[i];
      if (i >= queued.length) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const def = ELEMENTS[queued[i]];
      const mat = mesh.material as THREE.MeshToonMaterial;
      mat.color.setHex(def.hex);
      mat.emissive.setHex(def.hex);

      const angle = timeSec * 2.4 + (i / Math.max(1, queued.length)) * Math.PI * 2;
      const radius = 0.95 + (def.tier === 'higher' ? 0.14 : 0);
      mesh.position.set(
        Math.cos(angle) * radius,
        Math.sin(timeSec * 3.5 + i) * 0.18 + 0.25,
        Math.sin(angle) * radius
      );
      mesh.scale.setScalar(def.tier === 'higher' ? 1.25 : 0.95);
    }
  }
}
