/**
 * Runtime WebGL and device capability probes.
 * isSoftwareGl is checked solely via the GPU renderer string so rendering cost
 * can be tuned without altering scene content, layout, or UI.
 */

export type QualityPresetInput =
  | 'cinematic'
  | 'high'
  | 'balanced'
  | 'performance'
  | 'medium'
  | 'low';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768 || navigator.maxTouchPoints > 1;
}

export function getQualitySettings(quality: QualityPresetInput, isSoftwareGl: boolean) {
  const normalized =
    quality === 'medium' ? 'balanced' : quality === 'low' ? 'performance' : quality;

  if (isSoftwareGl || normalized === 'performance') {
    return {
      dpr: 1,
      starCount: 2200,
      dustCount: 400,
      nebulaLayers: 6,
      reliefSegments: 48,
      parallaxSteps: 2,
      veilLayers: 1,
      sphereSegments: 40,
      textureSize: 512,
      asteroidCount: 160,
      grainEnabled: false,
      shadowMapEnabled: false,
      shootingStarsEnabled: false,
      lensingEnabled: false,
    };
  }
  if (normalized === 'balanced') {
    return {
      dpr: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.25),
      starCount: 4400,
      dustCount: 800,
      nebulaLayers: 10,
      reliefSegments: 80,
      parallaxSteps: 4,
      veilLayers: 2,
      sphereSegments: 52,
      textureSize: 512,
      asteroidCount: 240,
      grainEnabled: false,
      shadowMapEnabled: false,
      shootingStarsEnabled: true,
      lensingEnabled: true,
    };
  }
  if (normalized === 'cinematic') {
    return {
      dpr: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2.0),
      starCount: 9000,
      dustCount: 1600,
      nebulaLayers: 14,
      reliefSegments: 144,
      parallaxSteps: 8,
      veilLayers: 3,
      sphereSegments: 72,
      textureSize: 1024,
      asteroidCount: 420,
      grainEnabled: true,
      shadowMapEnabled: false,
      shootingStarsEnabled: true,
      lensingEnabled: true,
    };
  }
  return {
    dpr: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.5),
    starCount: 7200,
    dustCount: 1400,
    nebulaLayers: 12,
    reliefSegments: 112,
    parallaxSteps: 6,
    veilLayers: 3,
    sphereSegments: 64,
    textureSize: 512,
    asteroidCount: 380,
    grainEnabled: true,
    shadowMapEnabled: false,
    shootingStarsEnabled: true,
    lensingEnabled: true,
  };
}
