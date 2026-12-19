/**
 * Custom GLSL shaders for:
 * - Directional Rayleigh-inspired planetary atmospheric scattering
 * - Smooth BackSide outer limb glow halo
 * - Earth night-side city lights masked by solar terminator
 * - Analytic planet shadow across planetary rings (works even without shadow maps)
 * - Twinkling spectral starfield
 * - Volumetric-style drifting nebula clouds
 * - Solar photosphere granulation
 * - Gravitational lensing ring shimmer (Deep Space core)
 * - Shooting star streak shader
 */

export const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunDirection;
  uniform float uIntensity;
  uniform float uPower;

  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 normal = normalize(vNormal);
    vec3 sunDir = normalize(uSunDirection);

    float ndotv = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - ndotv, uPower);

    float ndotl = dot(normal, sunDir);
    float sunFactor = smoothstep(-0.32, 0.58, ndotl);
    // Warm amber-rose twilight band right across the solar terminator
    float twilight = smoothstep(-0.32, 0.04, ndotl) * (1.0 - smoothstep(0.04, 0.38, ndotl));
    // Subtle backlit forward scattering when looking toward the sun past the limb
    float forwardScatter = pow(max(dot(-viewDir, sunDir), 0.0), 4.0) * 0.35;

    vec3 sunsetTint = mix(uColor, vec3(0.98, 0.56, 0.38), twilight * 0.32);
    float alpha = fresnel * (0.09 + 0.91 * sunFactor + forwardScatter) * uIntensity;

    gl_FragColor = vec4(sunsetTint * (0.85 + 0.72 * sunFactor), clamp(alpha, 0.0, 0.92));
  }
`;

export const outerGlowVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const outerGlowFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunDirection;
  uniform float uIntensity;

  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 normal = normalize(vNormal);
    // On a BackSide sphere of radius ~1.18R, -normal faces the camera.
    // Smooth falloff from planet limb outward to zero at sphere edge.
    float ndotv = max(dot(-normal, viewDir), 0.0);
    float halo = pow(ndotv, 5.2) * 1.45;
    float edgeFade = smoothstep(0.02, 0.36, ndotv);

    float ndotl = dot(normal, normalize(uSunDirection));
    float sunFactor = smoothstep(-0.45, 0.65, ndotl);
    float alpha = halo * edgeFade * (0.08 + 0.92 * sunFactor) * uIntensity * 0.68;

    gl_FragColor = vec4(uColor * (0.85 + 0.35 * sunFactor), clamp(alpha, 0.0, 0.52));
  }
`;

export const nightLightsVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nightLightsFragmentShader = /* glsl */ `
  uniform sampler2D uLightsMap;
  uniform vec3 uSunDirection;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vec3 sunDir = normalize(uSunDirection);
    float nightMask = smoothstep(0.12, -0.24, dot(normalize(vWorldNormal), sunDir));
    vec3 city = texture2D(uLightsMap, vUv).rgb;
    float lum = max(city.r, max(city.g, city.b));
    vec3 col = city * vec3(1.18, 0.9, 0.6) * 1.55;
    gl_FragColor = vec4(col, lum * nightMask * uOpacity);
  }
`;

export const ringVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPosition = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const ringFragmentShader = /* glsl */ `
  uniform sampler2D uRingMap;
  uniform vec3 uSunDirection;
  uniform vec3 uPlanetCenter;
  uniform float uPlanetRadius;

  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main() {
    vec4 tex = texture2D(uRingMap, vUv);
    if (tex.a < 0.01) discard;

    vec3 sunDir = normalize(uSunDirection);
    // Analytic ray-sphere occlusion so Saturn cleanly casts a crisp soft-edged shadow across its rings
    vec3 toPlanet = uPlanetCenter - vWorldPosition;
    float proj = dot(toPlanet, sunDir);
    float shadow = 1.0;
    if (proj > 0.0) {
      vec3 closest = toPlanet - sunDir * proj;
      float dist = length(closest);
      shadow = smoothstep(uPlanetRadius * 0.95, uPlanetRadius * 1.06, dist);
      // Very subtle cool ambient scatter on shadow side so rings remain dimly readable
      shadow = mix(0.14, 1.0, shadow);
    }

    // Back-scatter vs front-scatter subtle phase brightness
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float phase = 0.85 + 0.25 * max(dot(viewDir, -sunDir), 0.0);
    float ringSide = 0.84 + 0.16 * abs(dot(normalize(vWorldNormal), sunDir));

    vec3 col = tex.rgb * shadow * phase * ringSide * vec3(1.03, 0.99, 0.94);
    gl_FragColor = vec4(col, tex.a * 0.94);
  }
`;

export const starfieldVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aHero;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vHero;

  void main() {
    vColor = aColor;
    vHero = aHero;
    float wave = sin(uTime * aSpeed + aPhase) * 0.5 + 0.5;
    float shimmer = sin(uTime * (aSpeed * 2.13) + aPhase * 1.7) * 0.5 + 0.5;
    vTwinkle = 0.68 + 0.32 * (wave * 0.65 + shimmer * 0.35);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = max(-mvPosition.z, 1.0);
    float scaleBoost = mix(185.0, 230.0, aHero);
    gl_PointSize = clamp(aSize * uPixelRatio * (scaleBoost / dist), 1.0, 14.0);
  }
`;

export const starfieldFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vHero;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float r2 = dot(center, center);
    if (r2 > 0.25) discard;

    float d = sqrt(r2);
    float core = max(0.0, 1.0 - r2 * 22.0);
    core = core * core * core;
    float halo = max(0.0, 1.0 - d * 2.0);
    halo = halo * halo * 0.36;

    // Whisper-soft optical diffraction cross-spikes on brightest hero stars only
    float spikeX = exp(-abs(center.y) * 28.0) * exp(-abs(center.x) * 5.2);
    float spikeY = exp(-abs(center.x) * 28.0) * exp(-abs(center.y) * 5.2);
    float spikes = (spikeX + spikeY) * vHero * 0.42;

    float alpha = (core + halo + spikes) * vTwinkle;
    vec3 finalColor = mix(vColor, vec3(1.0), clamp(core * 0.68 + spikes * 0.3, 0.0, 1.0));
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
  }
`;

export const nebulaVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nebulaFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uSeed;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05 + vec2(1.3, 2.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float dist = length(centered);
    float radial = smoothstep(1.0, 0.08, dist);
    if (radial <= 0.001) discard;

    vec2 p = centered * 2.15 + vec2(uSeed * 3.17, uSeed * -1.93);
    float drift = uTime * 0.011;
    float q = fbm(p + vec2(drift, -drift * 0.6));
    float r = fbm(p + q * 1.48 + vec2(-drift * 0.4, drift * 0.7));

    float cloud = smoothstep(0.28, 0.84, r) * radial * radial;
    vec3 col = mix(uColorA, uColorB, smoothstep(0.22, 0.78, q));

    // Subtle luminous filament ridges
    col += mix(uColorB, vec3(0.75, 0.88, 1.0), 0.35) * pow(max(r - 0.5, 0.0), 2.3) * 0.85;

    gl_FragColor = vec4(col, cloud * uOpacity);
  }
`;

export const sunVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vPosition = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const sunFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), u.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), u.x),
        u.y
      ),
      mix(
        mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), u.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), u.x),
        u.y
      ),
      u.z
    );
  }

  void main() {
    vec3 p = normalize(vPosition) * 4.2;
    float gran = noise(p + vec3(uTime * 0.05, -uTime * 0.03, 0.0)) * 0.6
               + noise(p * 2.5 - vec3(0.0, uTime * 0.08, uTime * 0.04)) * 0.4;
    float spotsRaw = noise(normalize(vPosition) * 2.8 + vec3(uTime * 0.015, 0.0, 0.0));
    float sunspot = smoothstep(0.24, 0.14, spotsRaw) * (1.0 - abs(normalize(vPosition).y));

    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float limb = max(dot(normalize(vNormal), viewDir), 0.0);

    vec3 coreCol = vec3(1.0, 0.96, 0.88);
    vec3 midCol = vec3(1.0, 0.72, 0.34);
    vec3 edgeCol = vec3(0.92, 0.34, 0.12);
    vec3 umbraCol = vec3(0.22, 0.07, 0.03);

    vec3 col = mix(edgeCol, midCol, smoothstep(0.0, 0.52, limb));
    col = mix(col, coreCol, smoothstep(0.32, 0.92, limb * (0.72 + 0.52 * gran)));
    col = mix(col, umbraCol, sunspot * 0.72);

    gl_FragColor = vec4(col * 1.18, 1.0);
  }
`;

export const lensingRingVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const lensingRingFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);

    float arc1 = exp(-pow((r - 0.52) * 14.0, 2.0));
    float arc2 = exp(-pow((r - 0.68) * 18.0, 2.0)) * 0.45;
    float ripple = 0.68 + 0.32 * sin(ang * 4.0 + uTime * 0.28) * cos(ang * 2.0 - uTime * 0.19);
    float alpha = (arc1 + arc2) * ripple * 0.22;

    vec3 col = mix(vec3(0.45, 0.62, 1.0), vec3(0.88, 0.78, 1.0), smoothstep(0.45, 0.75, r));
    gl_FragColor = vec4(col, alpha);
  }
`;

export const accretionDiskVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const accretionDiskFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r < 0.27 || r > 1.0) discard;

    float ang = atan(p.y, p.x);
    float swirl1 = sin(ang * 5.0 - r * 22.0 + uTime * 0.9) * 0.5 + 0.5;
    float swirl2 = sin(ang * 9.0 + r * 34.0 + uTime * 1.4) * 0.5 + 0.5;
    float streak = swirl1 * 0.6 + swirl2 * 0.4;

    float innerHot = smoothstep(0.27, 0.34, r) * (1.0 - smoothstep(0.36, 0.98, r));
    float outerFade = smoothstep(1.0, 0.56, r);
    // Subtle relativistic Doppler brightening on approaching side (-x)
    float doppler = 0.74 + 0.42 * smoothstep(0.6, -0.7, p.x);

    vec3 hotCol = vec3(1.0, 0.94, 0.8);
    vec3 midCol = vec3(1.0, 0.62, 0.26);
    vec3 coolCol = vec3(0.68, 0.22, 0.14);

    vec3 col = mix(coolCol, midCol, smoothstep(0.95, 0.42, r));
    col = mix(col, hotCol, smoothstep(0.5, 0.29, r));
    col *= (0.72 + 0.55 * streak) * doppler;

    float alpha = clamp(innerHot * 1.35 * outerFade * (0.65 + 0.35 * streak), 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;
