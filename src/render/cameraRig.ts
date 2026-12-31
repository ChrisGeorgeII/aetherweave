import * as THREE from 'three';

/**
 * Over-the-Shoulder FPS/TPS Camera Rig:
 * - Offset slightly to the right so the Spellweaver never blocks the center crosshair.
 * - Instant, crisp mouse-aim response (no floaty lag) + smooth Xbox Right Stick aim.
 * - Optional Lock-On smoothly tracks locked target.
 */
export class CameraRig {
  yaw = 0; // Facing North (-Z) initially (0 = -Z forward)
  pitch = 0.14;
  distance = 6.2;
  shoulderOffset = 1.05;
  heightOffset = 2.05;

  applyLookInput(
    mouseLookX: number,
    mouseLookY: number,
    stickLookX: number,
    stickLookY: number,
    sensitivity: number,
    dt: number
  ): void {
    const mouseScale = 0.0024 * sensitivity;
    const stickScale = 1.15 * sensitivity * dt;

    this.yaw -= mouseLookX * mouseScale + stickLookX * stickScale;
    this.pitch = Math.max(
      -0.45,
      Math.min(0.85, this.pitch + mouseLookY * mouseScale + stickLookY * stickScale)
    );
  }

  update(
    camera: THREE.PerspectiveCamera,
    playerPos: { x: number; y: number; z: number },
    lockTarget: { x: number; y: number; z: number } | null,
    dt: number
  ): void {
    if (lockTarget) {
      const dx = lockTarget.x - playerPos.x;
      const dz = lockTarget.z - playerPos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 10);
    }

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const pivotX = playerPos.x + rightX * this.shoulderOffset;
    const pivotY = playerPos.y + this.heightOffset;
    const pivotZ = playerPos.z + rightZ * this.shoulderOffset;

    camera.position.set(
      pivotX - fwdX * horizDist,
      Math.max(0.6, pivotY + vertDist),
      pivotZ - fwdZ * horizDist
    );

    // Look straight ahead along the crosshair aim ray
    const aimDist = 32;
    const lookX = pivotX + fwdX * Math.cos(this.pitch) * aimDist;
    const lookY = pivotY - Math.sin(this.pitch) * aimDist;
    const lookZ = pivotZ + fwdZ * Math.cos(this.pitch) * aimDist;

    camera.lookAt(lookX, lookY, lookZ);
  }

  /** Forward XZ direction on the ground plane matching the crosshair */
  getForwardXZ(): { x: number; z: number } {
    return {
      x: -Math.sin(this.yaw),
      z: -Math.cos(this.yaw),
    };
  }

  /** Right XZ direction on the ground plane for FPS strafing */
  getRightXZ(): { x: number; z: number } {
    return {
      x: Math.cos(this.yaw),
      z: -Math.sin(this.yaw),
    };
  }

  /** Character facing yaw (Three.js rotation.y where +Z is 0) matching crosshair forward */
  getFacingYaw(): number {
    return Math.atan2(-Math.sin(this.yaw), -Math.cos(this.yaw));
  }
}
