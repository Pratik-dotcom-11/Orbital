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
  const mobile = isMobileViewport();
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  if (isSoftwareGl || normalized === 'performance') {
    return {
      dpr: 1,
      starCount: mobile ? 1400 : 2000,
      dustCount: mobile ? 220 : 340,
      nebulaLayers: mobile ? 4 : 6,
      reliefSegments: 40,
      parallaxSteps: 2,
      veilLayers: 1,
      sphereSegments: mobile ? 32 : 40,
      textureSize: 512,
      asteroidCount: mobile ? 100 : 150,
      grainEnabled: false,
      shadowMapEnabled: false,
      shootingStarsEnabled: false,
      lensingEnabled: false,
    };
  }
  if (normalized === 'balanced') {
    return {
      dpr: Math.min(rawDpr, mobile ? 1.0 : 1.2),
      starCount: mobile ? 2400 : 3800,
      dustCount: mobile ? 360 : 620,
      nebulaLayers: mobile ? 6 : 9,
      reliefSegments: mobile ? 52 : 76,
      parallaxSteps: mobile ? 3 : 4,
      veilLayers: mobile ? 1 : 2,
      sphereSegments: mobile ? 38 : 48,
      textureSize: 512,
      asteroidCount: mobile ? 130 : 220,
      grainEnabled: false,
      shadowMapEnabled: false,
      shootingStarsEnabled: !mobile,
      lensingEnabled: true,
    };
  }
  if (normalized === 'cinematic') {
    return {
      dpr: Math.min(rawDpr, mobile ? 1.2 : 1.65),
      starCount: mobile ? 3400 : 7200,
      dustCount: mobile ? 520 : 1200,
      nebulaLayers: mobile ? 8 : 12,
      reliefSegments: mobile ? 68 : 120,
      parallaxSteps: mobile ? 4 : 6,
      veilLayers: mobile ? 2 : 3,
      sphereSegments: mobile ? 44 : 64,
      textureSize: mobile ? 512 : 1024,
      asteroidCount: mobile ? 170 : 360,
      grainEnabled: !mobile,
      shadowMapEnabled: false,
      shootingStarsEnabled: true,
      lensingEnabled: true,
    };
  }
  return {
    dpr: Math.min(rawDpr, mobile ? 1.15 : 1.35),
    starCount: mobile ? 2900 : 5400,
    dustCount: mobile ? 440 : 960,
    nebulaLayers: mobile ? 7 : 10,
    reliefSegments: mobile ? 60 : 96,
    parallaxSteps: mobile ? 3 : 5,
    veilLayers: mobile ? 2 : 3,
    sphereSegments: mobile ? 40 : 56,
    textureSize: 512,
    asteroidCount: mobile ? 150 : 300,
    grainEnabled: !mobile,
    shadowMapEnabled: false,
    shootingStarsEnabled: true,
    lensingEnabled: true,
  };
}
