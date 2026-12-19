/**
 * Custom GLSL shaders for the upgraded 3D Milky Way Barred Spiral Galaxy:
 * 1. Differential Galactic Rotation Star Shader (flat rotation curve driven by galaxy mass)
 * 2. Volumetric Ray-Marched Galactic Interstellar Cloud & Dust Lane Disk Shader
 *    (dense molecular clouds, H II emission, blue reflection dust, dark occluding lanes)
 * 3. Sagittarius A* Supermassive Black Hole & Relativistic Lensed Accretion Shader
 */

// ---------------------------------------------------------------------------
// 1. DIFFERENTIAL ROTATION STELLAR POPULATION SHADER
// ---------------------------------------------------------------------------

export const GALAXY_STAR_VERTEX = /* glsl */ `
  attribute float aRadius;
  attribute float aBaseAngle;
  attribute float aHeight;
  attribute float aSize;
  attribute float aBrightness;
  attribute float aPhase;
  attribute float aEcc;
  attribute float aPopKind; // 0: disk/arm, 1: bar/bulge, 2: halo/globular
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos;

    // Flat galactic rotation curve: v(r) = vMax * r / sqrt(r^2 + rCore^2)
    // Inner stars exhibit higher angular rate; outer disk maintains flatter orbital speed
    // modeling the combined gravitational potential of the entire Milky Way (NOT Sgr A* alone).
    float r = max(0.05, aRadius);
    if (aPopKind < 0.5) {
      // Spiral disk & arms: smooth differential rotation + subtle radial epicyclic oscillation
      float omega = 0.085 / sqrt(r * r * 0.018 + 0.55);
      float ang = aBaseAngle + uTime * omega * 0.42;
      float rOsc = r + sin(uTime * 0.14 + aPhase) * aEcc;
      float zOsc = aHeight + sin(uTime * 0.19 + aPhase * 1.7) * 0.12;
      pos = vec3(cos(ang) * rOsc, zOsc, sin(ang) * rOsc);
    } else if (aPopKind < 1.5) {
      // Central galactic bar & bulge: slightly faster rigid/pattern-speed rotation matching bar tilt
      float barAng = 0.47 + uTime * 0.022;
      float ca = cos(barAng);
      float sa = sin(barAng);
      float lx = position.x;
      float lz = position.z;
      float wx = lx * ca - lz * sa;
      float wz = lx * sa + lz * ca;
      // Gentle internal streaming swirl
      float swirl = sin(uTime * 0.35 + aPhase) * 0.18;
      pos = vec3(wx + swirl * 0.4, aHeight, wz - swirl * 0.4);
    } else {
      // Spherical stellar halo: slower inclined 3D orbits
      float omegaH = 0.025 / sqrt(r * 0.08 + 1.0);
      float angH = aBaseAngle + uTime * omegaH * 0.5;
      pos = vec3(cos(angH) * r, aHeight + sin(angH * 2.0 + aPhase) * (r * 0.08), sin(angH) * r);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(1.0, -mvPos.z);
    // Subtle realistic twinkle modulated per star phase
    float twinkle = 0.90 + 0.10 * sin(uTime * (0.9 + aPhase * 0.2) + aPhase * 6.28);
    float ptSize = aSize * uPixelRatio * (135.0 / dist);
    gl_PointSize = clamp(ptSize, 0.9, 14.0);

    vColor = aColor * twinkle;
    vAlpha = clamp(aBrightness * smoothstep(2.2, 6.0, dist), 0.12, 1.0);
  }
`;

export const GALAXY_STAR_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp hot pinpoint core + soft Airy halo falloff (zero square particles!)
    float core = exp(-d * d * 42.0);
    float halo = exp(-d * d * 9.5) * 0.42;
    float intensity = core + halo;
    vec3 finalCol = mix(vColor, vec3(1.0, 0.98, 0.96), core * 0.55) * intensity;
    float alpha = clamp(intensity * vAlpha, 0.0, 1.0);

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

// ---------------------------------------------------------------------------
// 2. VOLUMETRIC 3D GALACTIC INTERSTELLAR CLOUDS & DUST LANES (RAY-MARCHED)
// ---------------------------------------------------------------------------

export const GALAXY_CLOUD_VERTEX = /* glsl */ `
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const GALAXY_CLOUD_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uNoiseTex;
  uniform vec3 uCamLocalPos;
  uniform vec3 uBoxHalf;
  uniform float uTime;
  uniform float uSteps;

  varying vec3 vLocalPos;

  // Fast hardware-interpolated dual-slice 3D noise (same 1-tap trick as Nebulae!)
  float noise3Fast(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = (p.xy + vec2(37.0, 17.0) * p.z) + f.xy;
    vec2 rg = texture2D(uNoiseTex, (uv + 0.5) * (1.0 / 256.0)).rg;
    return mix(rg.x, rg.y, f.z);
  }

  float noise3Hi(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = (p.xy + vec2(37.0, 17.0) * p.z) + f.xy;
    vec2 ba = texture2D(uNoiseTex, (uv + 0.5) * (1.0 / 256.0)).ba;
    return mix(ba.x, ba.y, f.z);
  }

  float fbm3(vec3 p) {
    return noise3Fast(p) * 0.58 + noise3Hi(p * 2.13 + vec3(5.3, 11.7, 3.1)) * 0.42;
  }

  float ign(vec2 fc) {
    return fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715))));
  }

  vec2 intersectBox(vec3 ro, vec3 rd, vec3 bh) {
    vec3 invRd = 1.0 / (rd + vec3(1e-6));
    vec3 t0 = (-bh - ro) * invRd;
    vec3 t1 = (bh - ro) * invRd;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    return vec2(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
  }

  void main() {
    vec3 rd = normalize(vLocalPos - uCamLocalPos);
    vec2 hit = intersectBox(uCamLocalPos, rd, uBoxHalf);
    float tStart = max(0.0, hit.x);
    float tEnd = hit.y;
    if (tEnd <= tStart + 0.01) discard;

    float pathLen = tEnd - tStart;
    float steps = clamp(uSteps, 12.0, 28.0);
    float dt = pathLen / steps;
    float t = tStart + ign(gl_FragCoord.xy) * dt;

    vec3 stepVec = rd * dt;
    vec3 p = uCamLocalPos + rd * t;

    float barAng = 0.47 + uTime * 0.022;
    float cBar = cos(-barAng);
    float sBar = sin(-barAng);

    vec3 accum = vec3(0.0);
    float trans = 1.0;

    for (int i = 0; i < 28; i++) {
      if (float(i) >= steps || trans < 0.06) break;

      float r = length(p.xz);
      // Soft vertical disk profile tapering naturally outward
      float diskHalfH = 0.72 + exp(-r * 0.11) * 2.1;
      float vertMask = exp(-((p.y * p.y) / max(0.18, diskHalfH * diskHalfH)));
      float radMask = smoothstep(50.0, 14.0, r) * smoothstep(0.6, 2.5, r);

      if (vertMask > 0.04 && radMask > 0.01) {
        // Sample 3D FBM slightly sheared by rotation
        float shearAng = -uTime * (0.036 / sqrt(r * r * 0.018 + 0.55));
        float cs = cos(shearAng);
        float ss = sin(shearAng);
        vec2 rp = vec2(p.x * cs - p.z * ss, p.x * ss + p.z * cs);

        vec3 np = vec3(rp.x * 0.075, p.y * 0.28, rp.y * 0.075);
        float n1 = fbm3(np);
        float n2 = noise3Hi(np * 2.4 + vec3(n1 - 0.5) * 1.4);

        // 4 logarithmic spiral arms matching star distribution EXACTLY!
        float ang = atan(rp.y, rp.x);
        float logSpiral = log(r * 0.35 + 1.0) * 1.95;
        float armPhase = (ang - logSpiral) * 4.0;
        float armWave = 0.5 + 0.5 * cos(armPhase + (n1 - 0.5) * 1.35);
        float armMask = pow(max(armWave, 0.0001), 2.3);

        // Central elongated galactic bar glow & dust lanes
        vec2 bp = vec2(p.x * cBar - p.z * sBar, p.x * sBar + p.z * cBar);
        float barMask = exp(-((bp.x * bp.x) / 62.0 + (bp.y * bp.y) / 11.0)) * vertMask;

        // Leading-edge dark molecular dust lanes shifted slightly inside spiral crest
        float dustWave = 0.5 + 0.5 * cos(armPhase - 0.55 + (n2 - 0.5) * 1.8);
        float dustD = pow(max(dustWave, 0.0001), 3.6) * smoothstep(0.32, 0.78, n2) * vertMask * radMask * 0.62;
        dustD += smoothstep(0.55, 0.85, n2) * barMask * 0.28;

        // Ionized H II magenta/crimson pockets nestled along spiral crests
        float h2D = armMask * smoothstep(0.56, 0.88, n2) * smoothstep(38.0, 9.0, r) * vertMask * 0.42;
        // Blue reflection nebulosity enveloping young arm ridges
        float blueD = armMask * (0.28 + 0.72 * n1) * vertMask * radMask * 0.46;
        // Diffuse galactic background haze (warm core -> sapphire/violet arms)
        float hazeD = (barMask * 0.75 + exp(-r * r * 0.0032) * 0.24) * vertMask * (0.4 + 0.6 * n1);

        // Balanced astronomical emission & dust palette — complements stars cleanly
        vec3 colDust = vec3(0.032, 0.022, 0.036);
        vec3 colH2 = vec3(0.92, 0.22, 0.48);
        vec3 colBlue = vec3(0.18, 0.52, 0.98);
        vec3 colWarm = vec3(1.0, 0.78, 0.42);
        vec3 colViolet = vec3(0.48, 0.28, 0.88);

        vec3 coreTint = mix(colWarm, colViolet, smoothstep(6.0, 26.0, r));
        vec3 emit =
          colDust * dustD * 0.25 +
          colH2 * h2D * 1.28 +
          colBlue * blueD * 0.64 +
          coreTint * hazeD * 0.68;

        float ext = dustD * 0.68 + h2D * 0.14 + blueD * 0.09 + hazeD * 0.08;
        float stepTau = ext * dt * 0.42;
        float stepA = 1.0 - exp(-stepTau);
        accum += trans * emit * dt * 0.22;
        trans *= max(0.0, 1.0 - stepA);
      }

      p += stepVec;
    }

    float alpha = clamp(1.0 - trans, 0.0, 0.72);
    if (alpha < 0.005) discard;
    // Soft roll-off on premultiplied emission, then un-premultiply for straight-alpha NormalBlending
    // so GPU computes exact radiative transfer: accum + bg * (1.0 - alpha).
    vec3 tonedAccum = accum / (1.0 + accum * 0.75);
    vec3 outCol = tonedAccum / max(alpha, 0.06);
    gl_FragColor = vec4(clamp(outCol, 0.0, 1.35), alpha);
  }
`;

// ---------------------------------------------------------------------------
// 3. SAGITTARIUS A* — ILLUSTRATIVE SUPERMASSIVE BLACK HOLE & LENSING
// ---------------------------------------------------------------------------

export const SGR_A_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SGR_A_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // Centered coordinates in [-1, 1]
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    // Event horizon shadow radius
    float rShadow = 0.215;
    float shadowMask = smoothstep(rShadow - 0.015, rShadow + 0.028, r);

    // Thin razor photon ring right outside the shadow
    float prD = (r - (rShadow + 0.022)) / 0.022;
    float photonRing = exp(-(prD * prD));

    // Gravitationally lensed upper & lower arches bending light from behind the disk
    float lensedY = abs(p.y) - 0.04;
    float archR = length(vec2(p.x * 0.92, lensedY * 1.15));
    float archD = (archR - 0.29) / 0.085;
    float lensedArch = exp(-(archD * archD)) * smoothstep(0.02, 0.26, abs(p.y));

    // Relativistic equatorial accretion disk swirling with subtle FBM filaments
    float ang = atan(p.y, p.x);
    float swirl = vnoise(vec2(r * 16.0 - uTime * 0.35, ang * 2.5 + r * 6.0 - uTime * 0.5));
    float swirl2 = vnoise(vec2(r * 28.0, ang * 4.5 - uTime * 0.8));
    float diskBand = exp(-((p.y * p.y) / (0.0045 + r * r * 0.018))) * smoothstep(0.18, 0.32, r) * smoothstep(0.95, 0.35, r);

    // Subtle Doppler beaming (approaching left-lower side slightly brighter & hotter)
    float doppler = 0.72 + 0.42 * smoothstep(-0.6, 0.5, -p.x * 0.8 + p.y * 0.15);

    vec3 hotCol = vec3(1.0, 0.92, 0.74);
    vec3 warmCol = vec3(1.0, 0.56, 0.22);
    vec3 deepCol = vec3(0.55, 0.18, 0.06);

    float diskTex = 0.55 + 0.45 * (swirl * 0.65 + swirl2 * 0.35);
    vec3 diskCol = mix(deepCol, warmCol, smoothstep(0.85, 0.32, r));
    diskCol = mix(diskCol, hotCol, smoothstep(0.42, 0.22, r) * doppler);

    vec3 col =
      diskCol * diskBand * diskTex * doppler * 1.45 +
      mix(warmCol, hotCol, 0.55) * lensedArch * (0.48 + 0.32 * swirl) * doppler +
      hotCol * photonRing * 1.15;

    // Soft outer amber-violet corona fading seamlessly into galactic core
    float halo = exp(-r * r * 8.5) * 0.30;
    vec3 coronaTint = mix(warmCol, vec3(0.50, 0.34, 1.0), smoothstep(0.32, 0.88, r) * 0.42);
    col += coronaTint * halo * shadowMask;

    // Inside the dark shadow, emit exact black & solid alpha to cleanly occlude behind!
    float alpha = clamp(max(1.0 - shadowMask, length(col) * 1.05) * (1.0 - smoothstep(0.75, 1.0, r)), 0.0, 1.0);
    col *= shadowMask;
    col = col / (1.0 + col * 0.45);

    gl_FragColor = vec4(col, alpha);
  }
`;
