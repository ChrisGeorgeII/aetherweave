import * as THREE from 'three';

let sharedGradientMap: THREE.DataTexture | null = null;

function getToonGradient(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  // 4-step crisp cel-shading ramp
  const colors = new Uint8Array([
    65, 65, 65, 255,
    130, 130, 130, 255,
    200, 200, 200, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export function createCelMaterial(
  color: number,
  options?: { emissive?: number; emissiveIntensity?: number; transparent?: boolean; opacity?: number }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  });
}
