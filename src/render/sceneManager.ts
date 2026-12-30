import * as THREE from 'three';

export type QualityPreset = 'auto' | 'native4k' | 'performance';

export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  private quality: QualityPreset = 'auto';

  constructor(canvas: HTMLCanvasElement, initialQuality: QualityPreset = 'auto') {
    this.quality = initialQuality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e293b);
    this.scene.fog = new THREE.FogExp2(0x1e293b, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      260
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.applyResolution();

    // Stylized sunlit ancient ruins lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(32, 54, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 160;
    const d = 62;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);

    window.addEventListener('resize', () => this.applyResolution());
  }

  setQuality(quality: QualityPreset): void {
    this.quality = quality;
    this.applyResolution();
  }

  getQuality(): QualityPreset {
    return this.quality;
  }

  applyResolution(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const dpr = window.devicePixelRatio || 1;
    let targetDpr = Math.min(dpr, 2);
    if (this.quality === 'native4k') {
      targetDpr = dpr;
    } else if (this.quality === 'performance') {
      targetDpr = Math.min(dpr, 1) * 0.85;
    }

    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}

export function isFullscreenSupported(): boolean {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function toggleFullscreen(): Promise<boolean> {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };

  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      return false;
    } else {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
}
