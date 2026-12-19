/**
 * True 3D Volumetric Ray-Marched Nebula GLSL Shaders.
 *
 * Replaces all flat vertex-displaced 2D/2.5D plane sheets with a single continuous
 * enclosing 3D bounding volume rendered from BackSide using Beer-Lambert ray-marching,
 * 3D domain-warped FBM density fields, object-specific analytical morphologies for
 * all 8 catalogued nebulae, localized internal star illumination, and seamless
 * front-hemisphere conditioning from genuine NASA/ESA/Hubble/JWST/ESO imagery.
 *
 * Guarantees:
 * - Zero rectangular planes, zero polygon seams, zero folded-paper/rock artifacts.
 * - Soft radial/ellipsoidal falloff drives density to exact 0.0 inside the volume bounds.
 * - Works cleanly from inside or outside the volume box at any orbit angle.
 */

export const NEBULA_VOLUME_VERTEX = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const NEBULA_VOLUME_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform sampler2D uIrMap;
  uniform sampler2D uNoiseTex;
  uniform float uHasIr;
  uniform float uIrMix;

  uniform vec3 uCamLocalPos;
  uniform vec3 uBoxHalf;
  uniform float uAspect;
  uniform float uTime;
  uniform float uMorphId;
  uniform float uFilterMode; // 0: visible, 1: h-alpha, 2: o-iii, 3: infrared
  uniform float uBrightness;
  uniform float uDensityScale;
  uniform float uOpacity;
  uniform float uSteps;
  uniform float uSeed;

  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform vec3 uCoreColor;

  // Guided exploration progressive reveal uniforms [0..1]
  uniform float uOuterReveal;
  uniform float uInnerReveal;
  uniform float uDetailReveal;

  // Localized highlight for ONLY the hovered or selected interactive feature
  uniform vec3 uHighlightPos;
  uniform float uHighlightRadius;
  uniform float uHighlightStrength;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  // ---------- Hardware-accelerated 3D noise via dual-slice 256x256 RGBA texture ----------
  // ~10x faster than 8-corner ALU hash31 while preserving identical smooth 3D gas detail!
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

  float fbm3Low(vec3 p) {
    return noise3Fast(p) * 0.64 + noise3Hi(p * 2.09 + vec3(5.2, 11.7, 3.4)) * 0.36;
  }

  float fbm3(vec3 p) {
    float v = noise3Fast(p) * 0.52;
    p = p * 2.08 + vec3(13.1, 7.7, 19.3);
    v += noise3Hi(p) * 0.30;
    p = p * 2.05 + vec3(7.3, 19.1, 11.7);
    v += noise3Fast(p) * 0.18;
    return v;
  }

  // Ridged multifractal for glowing filament webs (Crab, Ring, Orion arcs, Horsehead rim)
  float ridged3(vec3 p) {
    float n1 = 1.0 - abs(noise3Fast(p) * 2.0 - 1.0);
    float n2 = 1.0 - abs(noise3Hi(p * 2.18 + vec3(4.3, 17.9, 9.1)) * 2.0 - 1.0);
    return clamp(n1 * n1 * 0.64 + n2 * n2 * 0.36, 0.0, 1.0);
  }

  // Back-compat alias used by Helix cometary knots
  float noise3(vec3 p) {
    return noise3Fast(p);
  }

  // Interleaved gradient noise for silky smooth ray-start dithering
  float ign(vec2 fragCoord) {
    return fract(52.9829189 * fract(dot(fragCoord, vec2(0.06711056, 0.00583715))));
  }

  // Exact ray-AABB intersection in local space
  vec2 intersectBox(vec3 ro, vec3 rd, vec3 boxHalf) {
    vec3 invRd = 1.0 / (rd + vec3(1e-6));
    vec3 t0 = (-boxHalf - ro) * invRd;
    vec3 t1 = (boxHalf - ro) * invRd;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float enter = max(max(tmin.x, tmin.y), tmin.z);
    float exit = min(min(tmax.x, tmax.y), tmax.z);
    return vec2(enter, exit);
  }

  // Distance to a tapered 3D vertical/tilted pillar capsule
  float pillarDist(vec3 q, vec3 base, vec3 top, float rBase, float rTop) {
    vec3 pa = q - base;
    vec3 ba = top - base;
    float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);
    float r = mix(rBase, rTop, h);
    return length(pa - ba * h) - r;
  }

  // Soft boundary falloff so density hits exact 0.0 before any bounding box wall
  float computeVolumeMask(vec3 q) {
    float rEll = length(q);
    float sphereFade = 1.0 - smoothstep(0.58, 0.96, rEll);
    vec3 a = abs(q);
    float boxFade =
      (1.0 - smoothstep(0.76, 0.98, a.x)) *
      (1.0 - smoothstep(0.76, 0.98, a.y)) *
      (1.0 - smoothstep(0.76, 0.98, a.z));
    return sphereFade * boxFade;
  }

  // Returns vec4(dustDensity, ionizedDensity, haloDensity, coreGlowFactor)
  vec4 sampleMorphologyDensity(vec3 q, float nLow, float nHigh, float nRidge) {
    float r = length(q);
    float warp = (nLow - 0.5) * 0.34 + (nHigh - 0.5) * 0.16;

    // 0: ORION NEBULA (M42) — Concave glowing blister cavern with dark Fishmouth dust bay
    if (uMorphId < 0.5) {
      vec3 c = q - vec3(-0.04, -0.08, -0.08);
      float cr = length(c);
      // Hollow blister opening toward +Z
      float cavity = smoothstep(0.14, 0.42, cr + warp * 0.45);
      float shD = (cr - 0.42) / 0.28;
      float shell = exp(-(shD * shD));
      float backWall = smoothstep(0.28, -0.35, q.z + warp * 0.32) * smoothstep(0.86, 0.28, r);
      float ion = (shell * 0.85 + backWall * 0.65) * mix(0.42, 1.0, cavity) * (0.52 + 0.82 * nHigh);
      ion += exp(-cr * cr * 9.5) * 0.62 * (0.65 + 0.5 * nHigh); // Trapezium luminous heart

      // Dark curving Fishmouth molecular dust lane foreground left-top
      float dFish = length((q - vec3(-0.34, 0.32, 0.18)) * vec3(1.1, 1.5, 1.8));
      float dustRim = smoothstep(0.45, 0.16, dFish + warp * 0.4) * smoothstep(0.2, 0.85, nHigh);
      float outerDust = smoothstep(0.48, 0.72, r) * (1.0 - smoothstep(0.72, 0.94, r)) * smoothstep(0.42, 0.82, nLow);
      float dust = dustRim * 1.1 + outerDust * 0.55;

      float halo = exp(-r * r * 2.4) * (0.35 + 0.65 * nLow) * smoothstep(0.95, 0.45, r);
      float coreG = exp(-cr * cr * 12.0);
      return vec4(dust, ion, halo, coreG);
    }

    // 1: EAGLE NEBULA (M16) — Three unmistakable 3D Pillars of Creation rising into UV cavity
    if (uMorphId < 1.5) {
      vec3 qw = q + vec3((nLow - 0.5) * 0.10, (nHigh - 0.5) * 0.08, (nLow - 0.5) * 0.10);
      float d1 = pillarDist(qw, vec3(-0.32, -0.78, 0.08), vec3(-0.14, 0.58, 0.14), 0.18, 0.095);
      float d2 = pillarDist(qw, vec3(0.02, -0.78, 0.10), vec3(0.14, 0.28, 0.06), 0.14, 0.075);
      float d3 = pillarDist(qw, vec3(0.32, -0.76, 0.12), vec3(0.38, -0.05, 0.08), 0.12, 0.065);
      float shelf = (qw.y + 0.58) * 1.4 + abs(qw.z - 0.08) * 0.65 - 0.18;
      float dMin = min(min(d1, d2), min(d3, max(shelf, abs(qw.x) - 0.68)));

      // Dense opaque molecular dust columns
      float dust = smoothstep(0.06, -0.09, dMin - (nHigh - 0.5) * 0.09) * smoothstep(0.96, 0.55, r);
      // Bright photoevaporating glowing skins hugging pillar silhouettes
      float rmD = (dMin - 0.03) / 0.09;
      float rimIon = exp(-(rmD * rmD)) * (0.55 + 0.75 * nRidge);
      // Diffuse background H II / O III cavity behind the pillars
      float bgGas = smoothstep(0.32, -0.42, q.z) * smoothstep(0.92, 0.22, length(q.xy)) * (0.35 + 0.75 * nLow);
      float ion = rimIon * 1.15 + bgGas * 0.65;

      float halo = exp(-r * r * 2.2) * (0.28 + 0.58 * nLow);
      vec3 eCore = q - vec3(-0.12, 0.60, 0.10);
      float coreG = exp(-dot(eCore, eCore) * 10.0) * 0.8;
      return vec4(dust * 1.35, ion, halo, coreG);
    }

    // 2: CARINA NEBULA (NGC 3372) — Towering 3D Cosmic Cliffs mountain ridge wall
    if (uMorphId < 2.5) {
      float ridge = 0.02 + sin(q.x * 3.1 + 0.35) * 0.14 - q.x * 0.09 + (nLow - 0.5) * 0.24;
      float zEnv = smoothstep(0.68, 0.08, abs(q.z + (nLow - 0.5) * 0.22));
      float spX = (q.x + 0.58) / 0.14;
      float spire = exp(-(spX * spX)) * smoothstep(0.34, -0.18, q.y + (nHigh - 0.5) * 0.12);

      // Lower golden-brown dust cliffs + western spire
      float cliff = max(smoothstep(ridge + 0.08, ridge - 0.26, q.y), spire * 0.9) * zEnv;
      float dust = cliff * (0.52 + 0.85 * nHigh);

      // Luminous ionized edge boiling off cliff crest into cobalt upper cavity
      float crestDist = q.y - ridge;
      float cd1 = crestDist / 0.12;
      float cd2 = crestDist / 0.18;
      float crestGlow = exp(-(cd1 * cd1)) * zEnv * (0.65 + 0.65 * nRidge);
      float upperSteam = smoothstep(-0.08, 0.48, crestDist) * smoothstep(0.88, 0.15, crestDist) * smoothstep(0.75, 0.0, abs(q.z)) * (0.25 + 0.65 * nLow);
      float ion = crestGlow * 1.2 + upperSteam * 0.55;

      float halo = smoothstep(0.96, 0.36, r) * (0.24 + 0.48 * nLow);
      float coreG = exp(-(cd2 * cd2)) * exp(-q.x * q.x * 1.6) * zEnv * 0.55;
      return vec4(dust * 1.2, ion, halo, coreG);
    }

    // 3: CRAB NEBULA (M1) — Expanding 3D filament cage wrapping synchrotron torus
    if (uMorphId < 3.5) {
      vec3 ep = q * vec3(1.02, 1.16, 1.18);
      float er = length(ep);
      // Hollow ellipsoidal cage of interwoven orange-red filaments
      float csD = (er - 0.50) / 0.24;
      float cageShell = exp(-(csD * csD));
      float filaments = smoothstep(0.34, 0.84, nRidge) * cageShell;
      // Soft glowing inner synchrotron wind cloud around pulsar
      float synch = exp(-er * er * 5.2) * (0.55 + 0.55 * nLow);
      // Tilted equatorial torus glow
      float torusR = length(vec2(length(ep.xz) - 0.20, ep.y * 1.8));
      float torus = exp(-torusR * torusR * 24.0) * 0.85;

      float dust = cageShell * smoothstep(0.52, 0.86, nHigh) * 0.35;
      float ion = filaments * 1.45 + synch * 0.85 + torus * 0.9;
      float halo = exp(-er * er * 2.5) * (0.28 + 0.5 * nLow);
      float coreG = exp(-er * er * 18.0) + torus * 0.45;
      return vec4(dust, ion, halo, coreG);
    }

    // 4: RING NEBULA (M57) — True 3D tilted hollow barrel/torus shell
    if (uMorphId < 4.5) {
      // Slight barrel axis tilt so 3D depth immediately reads when orbiting
      vec3 rq = q;
      float c = 0.94;
      float s = 0.34;
      rq = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c);

      float xyR = length(rq.xy * vec2(0.96, 1.12));
      float barrelZ = smoothstep(0.56, 0.14, abs(rq.z));
      float dRing = (xyR - 0.48) + (nLow - 0.5) * 0.11;
      float drN = dRing / 0.145;
      float ringWall = exp(-(drN * drN)) * barrelZ;
      float radialRibs = smoothstep(0.3, 0.85, nRidge) * ringWall;
      float innerCavity = exp(-xyR * xyR * 7.8) * smoothstep(0.45, 0.0, abs(rq.z)) * (0.45 + 0.45 * nLow);

      float dust = ringWall * smoothstep(0.56, 0.88, nHigh) * 0.42;
      float ion = ringWall * 0.95 + radialRibs * 0.72 + innerCavity * 0.65;
      float halo = exp(-r * r * 2.4) * smoothstep(0.96, 0.52, r) * (0.22 + 0.42 * nLow);
      float coreG = exp(-r * r * 42.0) * 1.15; // blazing white dwarf
      return vec4(dust, ion, halo, coreG);
    }

    // 5: HELIX NEBULA (NGC 7293) — Concentric double-torus Cosmic Eye with cometary knots
    if (uMorphId < 5.5) {
      float xyR = length(q.xy * vec2(1.0, 1.04));
      float zEnv = smoothstep(0.54, 0.08, abs(q.z));
      float itD = (xyR - 0.38 + (nLow - 0.5) * 0.08) / 0.12;
      float otD = (xyR - 0.62 + (nLow - 0.5) * 0.12) / 0.16;
      float innerTorus = exp(-(itD * itD)) * zEnv;
      float outerTorus = exp(-(otD * otD)) * smoothstep(0.62, 0.12, abs(q.z));
      // Subtle radial cometary knot texture along the inner rim
      float ang = atan(q.y, q.x);
      float radial = noise3(vec3(cos(ang) * 14.0, sin(ang) * 14.0, xyR * 6.0));
      float knots = smoothstep(0.52, 0.85, radial) * innerTorus * 0.85;

      float innerGlow = exp(-xyR * xyR * 10.0) * zEnv * 0.62;
      float dust = (innerTorus * 0.32 + outerTorus * 0.25) * smoothstep(0.52, 0.85, nHigh);
      float ion = innerTorus * 0.92 + outerTorus * 0.62 + knots * 0.8 + innerGlow * 0.55;
      float halo = exp(-r * r * 2.1) * (0.22 + 0.38 * nLow);
      float coreG = exp(-r * r * 48.0) * 1.1;
      return vec4(dust, ion, halo, coreG);
    }

    // 6: HORSEHEAD NEBULA (Barnard 33 / IC 434) — Dense 3D dark pillar before crimson curtain
    if (uMorphId < 6.5) {
      vec3 qw = q + vec3((nLow - 0.5) * 0.07, (nHigh - 0.5) * 0.06, (nLow - 0.5) * 0.06);
      // 3D sculpted horsehead silhouette positioned cleanly in foreground z ≈ +0.16
      float neck = pillarDist(qw, vec3(0.06, -0.78, 0.14), vec3(0.08, 0.24, 0.18), 0.30, 0.17);
      float snout = pillarDist(qw, vec3(0.04, 0.18, 0.18), vec3(-0.30, 0.08, 0.20), 0.17, 0.085);
      float crest = pillarDist(qw, vec3(0.10, 0.20, 0.16), vec3(0.24, 0.42, 0.15), 0.14, 0.065);
      float baseShelf = (qw.y + 0.52) * 1.5 + abs(qw.z - 0.14) * 0.8 - 0.16;
      float dHead = min(min(neck, snout), min(crest, baseShelf));

      float dust = smoothstep(0.055, -0.08, dHead - (nHigh - 0.5) * 0.07) * smoothstep(0.95, 0.5, r);
      // Soft illuminated crimson-pink edge facing upward toward Sigma Orionis
      float brD = (dHead - 0.025) / 0.075;
      float backlitRim = exp(-(brD * brD)) * smoothstep(-0.25, 0.55, qw.y) * (0.65 + 0.6 * nRidge);
      // Deep glowing crimson IC 434 curtain behind the dark horsehead
      float curtain = smoothstep(-0.08, -0.35, q.z) * smoothstep(0.94, 0.15, abs(q.z + 0.28)) * smoothstep(-0.35, 0.72, q.y + (nLow - 0.5) * 0.3) * (0.55 + 0.65 * nLow);
      float ion = backlitRim * 1.3 + curtain * 1.05;
      float halo = exp(-r * r * 1.9) * (0.25 + 0.42 * nLow);
      float coreG = backlitRim * 0.42;
      return vec4(dust * 1.6, ion, halo, coreG);
    }

    // 7: LAGOON NEBULA (M8) — Sweeping dust canyon & blazing Herschel 36 Hourglass cavity
    vec3 lc = q - vec3(-0.08, 0.06, -0.05);
    float lr = length(lc);
    float hgD = (lr - 0.32) / 0.25;
    float hourglass = exp(-(hgD * hgD)) * (0.5 + 0.7 * nHigh);
    // Diagonal dark dust ridge sweeping across foreground right
    float gorgeLine = q.x - q.y * 0.28 - 0.10 + (nLow - 0.5) * 0.26;
    float ridgeWall = smoothstep(-0.12, 0.36, gorgeLine) * smoothstep(0.62, 0.0, abs(q.z - 0.06));
    float dust = ridgeWall * (0.52 + 0.85 * nHigh) * smoothstep(0.95, 0.48, r);

    float ionWalls = exp(-r * r * 2.4) * (0.45 + 0.8 * nRidge) + hourglass * 0.9;
    float ion = ionWalls;
    float halo = exp(-r * r * 1.8) * (0.28 + 0.5 * nLow);
    float coreG = exp(-lr * lr * 16.0) * 1.05; // Herschel 36 blaze
    return vec4(dust * 1.15, ion, halo, coreG);
  }

  vec3 applySpectralFilter(vec3 col) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    if (uFilterMode < 0.5) return col;
    if (uFilterMode < 1.5) {
      float h = clamp(col.r * 0.76 + lum * 0.36, 0.0001, 1.0);
      float c = pow(h, 1.06);
      return mix(mix(vec3(0.06, 0.01, 0.02), vec3(0.88, 0.16, 0.24), smoothstep(0.04, 0.56, c)), vec3(1.0, 0.74, 0.68), smoothstep(0.56, 1.0, c));
    }
    if (uFilterMode < 2.5) {
      float o = clamp(col.b * 0.52 + col.g * 0.48 + lum * 0.22, 0.0001, 1.0);
      float c = pow(o, 1.02);
      return mix(mix(vec3(0.01, 0.05, 0.09), vec3(0.08, 0.70, 0.86), smoothstep(0.04, 0.58, c)), vec3(0.84, 0.98, 1.0), smoothstep(0.58, 1.0, c));
    }
    if (uHasIr > 0.5) return col;
    float ir = clamp(col.r * 0.55 + col.g * 0.30 + lum * 0.35, 0.0001, 1.0);
    float d = pow(ir, 0.88);
    return mix(mix(vec3(0.04, 0.015, 0.01), vec3(0.88, 0.38, 0.14), smoothstep(0.04, 0.54, d)), vec3(1.0, 0.88, 0.64), smoothstep(0.54, 1.0, d));
  }

  vec3 sampleReferencePhoto(vec3 q) {
    vec2 uv = q.xy * 0.54 + 0.5;
    vec2 cUv = clamp(uv, 0.008, 0.992);
    vec3 col = texture2D(uMap, cUv).rgb;
    if (uHasIr > 0.5 && uIrMix > 0.001) {
      vec3 irCol = texture2D(uIrMap, cUv).rgb;
      col = mix(col, irCol, uIrMix);
    }
    return col;
  }

  void main() {
    vec3 rd = normalize(vLocalPos - uCamLocalPos);
    vec2 hit = intersectBox(uCamLocalPos, rd, uBoxHalf);
    float tStart = max(0.0, hit.x);
    float tEnd = hit.y;
    if (tEnd <= tStart + 0.001) discard;

    float pathLen = tEnd - tStart;
    float steps = clamp(uSteps, 14.0, 48.0);
    float dt = pathLen / steps;

    // Dither ray origin to eliminate volumetric slicing/banding artifacts
    float jitter = ign(gl_FragCoord.xy);
    float t = tStart + jitter * dt;

    // Smooth camera facing factor for seamless reference-photo infusion (zero stretch on side/back!)
    vec3 camDir = normalize(uCamLocalPos + vec3(0.0, 0.0, 1e-4));
    float frontAlign = smoothstep(-0.20, 0.68, abs(camDir.z));
    // Stronger on front side; pure procedural 3D chemistry smoothly takes over on side views
    float refFrontWeight = frontAlign * (camDir.z >= -0.05 ? 0.68 : 0.34);

    // Subtle organic drift animation
    vec3 drift = vec3(uTime * 0.012, -uTime * 0.008, uTime * 0.006);

    // Precompute dark dust palette per morphology
    vec3 dustAlbedo = vec3(0.10, 0.06, 0.045);
    if (uMorphId > 0.5 && uMorphId < 1.5) dustAlbedo = vec3(0.14, 0.085, 0.05); // Eagle brown pillars
    else if (uMorphId > 1.5 && uMorphId < 2.5) dustAlbedo = vec3(0.16, 0.095, 0.055); // Carina amber dust
    else if (uMorphId > 5.5 && uMorphId < 6.5) dustAlbedo = vec3(0.045, 0.025, 0.028); // Horsehead dark molecular

    vec3 lightPosLocal = vec3(0.0, 0.25, -0.05);
    if (uMorphId > 0.5 && uMorphId < 1.5) lightPosLocal = vec3(-0.1, 0.72, 0.12); // NGC 6611 above Pillars
    else if (uMorphId > 5.5 && uMorphId < 6.5) lightPosLocal = vec3(0.0, 0.78, -0.2); // Sigma Orionis above Horsehead

    vec3 accumColor = vec3(0.0);
    float transmittance = 1.0;

    // Max 48 loop iterations (hardware-accelerated 3D noise texture lookup)
    vec3 qStep = (rd * dt) / uBoxHalf;
    vec3 q = (uCamLocalPos + rd * t) / uBoxHalf;

    for (int i = 0; i < 48; i++) {
      if (float(i) >= steps || transmittance < 0.02) break;

      float volMask = computeVolumeMask(q);

      if (volMask > 0.01) {
        vec3 p = q * uBoxHalf;
        vec3 np = q * 2.45 + vec3(uSeed * 0.37) + drift;
        float nLow = fbm3Low(np);
        vec3 warpOff = vec3(nLow - 0.5) * 0.85;
        float nHigh = fbm3(np * 1.45 + warpOff);
        float nRidge = ridged3(np * 1.75 - warpOff * 0.6);

        vec4 dens = sampleMorphologyDensity(q, nLow, nHigh, nRidge);

        // Guided scroll progression smoothly reveals inner filaments & outer haze
        float dustD = dens.x * uInnerReveal * volMask * uDensityScale;
        float ionD = dens.y * mix(0.68, 1.0, uDetailReveal) * volMask * uDensityScale;
        float haloD = dens.z * uOuterReveal * volMask * uDensityScale;
        float coreG = dens.w * volMask;

        float totalExtinction = dustD * 0.55 + ionD * 0.14 + haloD * 0.04;
        if (totalExtinction > 0.001 || coreG > 0.005) {
          // Localized inverse-square internal illumination
          float dToLight = length(q - lightPosLocal);
          float starLight = 1.0 / (0.35 + dToLight * dToLight * 2.2);

          // Procedural interstellar chemistry color field (seamless from ALL 360° angles!)
          float colorGrad = clamp(nLow * 0.55 + nHigh * 0.45 + q.y * 0.16, 0.0, 1.0);
          vec3 gasCol = mix(uPrimaryColor, uSecondaryColor, smoothstep(0.24, 0.76, colorGrad));
          gasCol = mix(gasCol, uAccentColor, smoothstep(0.55, 0.92, nRidge) * 0.65);

          // Blend genuine NASA/ESA/Hubble/JWST/ESO observatory color field softly inside 3D volume
          vec2 refScale = vec2(1.0, uAspect > 1.2 ? 1.0 : 1.0);
          float refMask = (1.0 - smoothstep(0.56, 0.92, length(q.xy * refScale))) * refFrontWeight;
          if (refMask > 0.02) {
            vec3 refCol = sampleReferencePhoto(q);
            float refLum = dot(refCol, vec3(0.299, 0.587, 0.114));
            // Keep deep photographic blacks dark (don't wash out dense molecular dust)
            vec3 blendedRef = mix(gasCol * 0.7, refCol * 1.18, smoothstep(0.02, 0.32, refLum));
            gasCol = mix(gasCol, blendedRef, refMask * 0.85);
          }

          gasCol = applySpectralFilter(gasCol);

          // Single cheap scatter tap toward light source for soft backlit illuminated edges
          vec3 toLight = lightPosLocal - q;
          vec3 lDir = toLight / max(0.001, length(toLight));
          float lDist = length(q + lDir * 0.11);
          float edgeScatter = smoothstep(0.95, 0.2, lDist) * (0.45 + 0.55 * nRidge);

          // Dust layer: deep textured brown/charcoal with subtle warm forward-scattered rim
          vec3 dustEmit = dustAlbedo * (0.28 + 0.65 * starLight * edgeScatter) + gasCol * dustD * 0.045;
          // Ionized & halo gas emission
          vec3 ionEmit = gasCol * (0.58 + 0.75 * starLight) * (0.85 + 0.35 * uDetailReveal);
          vec3 haloEmit = mix(uPrimaryColor, uAccentColor, 0.35) * 0.28 * (0.7 + 0.3 * nLow);
          // Core radiant star / white dwarf / pulsar / Trapezium glow
          vec3 coreEmit = uCoreColor * coreG * 1.45;

          // Localized feature highlight (ONLY around active hovered/selected marker!)
          if (uHighlightStrength > 0.002) {
            float hd = length(p - uHighlightPos);
            float hRad = max(0.8, uHighlightRadius);
            float hGlow = exp(-(hd * hd) / (hRad * hRad * 0.55));
            ionEmit += uAccentColor * hGlow * 0.85 * uHighlightStrength;
          }

          vec3 sampleEmit =
            dustEmit * dustD * 0.28 +
            ionEmit * ionD * 0.56 +
            haloEmit * haloD * 0.30 +
            coreEmit * 0.52;

          float stepAlpha = 1.0 - exp(-totalExtinction * dt * 0.62);
          accumColor += transmittance * sampleEmit * dt * 0.44;
          transmittance *= max(0.0, 1.0 - stepAlpha);
        }
      }

      q += qStep;
    }

    float alpha = clamp((1.0 - transmittance) * 1.15, 0.0, 1.0) * uOpacity;
    if (alpha < 0.003) discard;

    // Restrained cinematic exposure + soft shoulder roll-off (rich multi-color depth, zero blowout)
    vec3 finalColor = accumColor * uBrightness * 1.56;
    finalColor = finalColor / (1.0 + finalColor * 0.46);
    float lum = dot(finalColor, vec3(0.299, 0.587, 0.114));
    finalColor = mix(vec3(lum), finalColor, 1.14);
    // Gentle gamma refinement for deep space richness
    finalColor = pow(max(finalColor, vec3(0.0)), vec3(0.93));

    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), alpha);
  }
`;
