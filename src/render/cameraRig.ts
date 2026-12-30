import * as THREE from 'three';

export class CameraRig {
  yaw = Math.PI; // Facing North (-Z) initially
  pitch = 0.38;
  distance = 9.5;
  private currentPos = new THREE.Vector3(0, 6, 10);
  private currentLook = new THREE.Vector3(0, 1.5, 0);

  applyLookInput(lookX: number, lookY: number, dt: number): void {
    this.yaw -= lookX * dt * 1.8;
    this.pitch = Math.max(0.12, Math.min(1.15, this.pitch + lookY * dt * 1.4));
  }

  update(
    camera: THREE.PerspectiveCamera,
    playerPos: { x: number; y: number; z: number },
    lockTarget: { x: number; y: number; z: number } | null,
    dt: number
  ): void {
    if (lockTarget) {
      // Smoothly swing camera behind player looking toward the locked target
      const dx = lockTarget.x - playerPos.x;
      const dz = lockTarget.z - playerPos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 7);
    }

    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance + 2.0;

    const desiredPos = new THREE.Vector3(
      playerPos.x + Math.sin(this.yaw) * horiz,
      playerPos.y + vert,
      playerPos.z + Math.cos(this.yaw) * horiz
    );

    const desiredLook = lockTarget
      ? new THREE.Vector3(
          playerPos.x * 0.55 + lockTarget.x * 0.45,
          playerPos.y + 1.5,
          playerPos.z * 0.55 + lockTarget.z * 0.45
        )
      : new THREE.Vector3(playerPos.x, playerPos.y + 1.6, playerPos.z);

    const smooth = 1 - Math.exp(-10 * dt);
    this.currentPos.lerp(desiredPos, smooth);
    this.currentLook.lerp(desiredLook, smooth);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);
  }

  /** Forward XZ direction on the ground plane based on camera yaw */
  getForwardXZ(): { x: number; z: number } {
    return {
      x: -Math.sin(this.yaw),
      z: -Math.cos(this.yaw),
    };
  }

  getRightXZ(): { x: number; z: number } {
    return {
      x: Math.cos(this.yaw),
      z: -Math.sin(this.yaw),
    };
  }
}
