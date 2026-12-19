import { useEffect, useRef } from 'react';
import { getNebulaById } from '@/src/data/nebulaData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getLiveNebulaScrollProgress,
  isNebulaInMotion,
} from '@/src/utils/nebulaScrollState';
import { getSharedAudioContext, getSharedMasterGain } from './AudioSystem';

interface NebulaSonicProfile {
  /** Root chord frequencies in Hz: [sub, fifth, middle, shimmer] */
  chord: [number, number, number, number];
  /** Ambient filter warmth (Hz) */
  baseCutoff: number;
  /** Stereo shimmer drift speed (Hz) */
  driftRate: number;
  /** Subtle pulsar heartbeat rate (0 = none) */
  pulseHz?: number;
}

const SONIC_PROFILES: Record<string, NebulaSonicProfile> = {
  'orion-m42': {
    chord: [73.42, 110.0, 174.61, 329.63], // D2 · A2 · F3 · E4 (warm luminous wonder)
    baseCutoff: 420,
    driftRate: 0.08,
  },
  'eagle-m16': {
    chord: [69.3, 103.83, 164.81, 246.94], // C#2 · G#2 · E3 · B3 (monumental dust pillars)
    baseCutoff: 340,
    driftRate: 0.055,
  },
  'carina-ngc3372': {
    chord: [82.41, 123.47, 196.0, 369.99], // E2 · B2 · G3 · F#4 (vast open cliffs)
    baseCutoff: 480,
    driftRate: 0.075,
  },
  'crab-m1': {
    chord: [55.0, 82.41, 130.81, 261.63], // A1 · E2 · C3 · C4 (electric pulsar tension)
    baseCutoff: 520,
    driftRate: 0.12,
    pulseHz: 1.45,
  },
  'ring-m57': {
    chord: [98.0, 146.83, 220.0, 493.88], // G2 · D3 · A3 · B4 (hollow glass torus)
    baseCutoff: 540,
    driftRate: 0.09,
  },
  'helix-ngc7293': {
    chord: [92.5, 138.59, 220.0, 415.3], // F#2 · C#3 · A3 · G#4 (deep concentric stillness)
    baseCutoff: 390,
    driftRate: 0.06,
  },
  'horsehead-ic434': {
    chord: [65.41, 98.0, 155.56, 293.66], // C2 · G2 · Eb3 · D4 (velvet dark dust cloud)
    baseCutoff: 280,
    driftRate: 0.045,
  },
  'lagoon-m8': {
    chord: [103.83, 155.56, 261.63, 392.0], // Ab2 · Eb3 · C4 · G4 (radiant warm canyon)
    baseCutoff: 450,
    driftRate: 0.07,
  },
};

/**
 * Spatial adaptive Web Audio soundscape engine for Nebulas exploration.
 *
 * - Runs completely outside React render cycles via a lean 50ms interval.
 * - Cross-fades 4 procedural layers as scroll progress sweeps from outer diffuse haze
 *   through dense molecular dust, ionized emission shimmer, and into the stellar core.
 * - Dynamically pans the crystalline shimmer layer in stereo toward the currently
 *   selected/hovered feature's actual X coordinate in the nebula.
 * - Adds a subtle breath swell while actively scrolling or orbiting.
 * - Completely silent until the user explicitly enables Audio via ORBITAL's toggle.
 */
export function NebulaAudioEngine() {
  const mode = useOrbitalStore((s) => s.mode);
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const audioEnabled = useOrbitalStore((s) => s.audioEnabled);
  const audioMuted = useOrbitalStore((s) => s.audioMuted);

  const oscsRef = useRef<OscillatorNode[]>([]);
  const layerGainsRef = useRef<{
    bus: GainNode;
    dust: GainNode;
    ion: GainNode;
    core: GainNode;
    wind: GainNode;
    dustFilter: BiquadFilterNode;
    ionFilter: BiquadFilterNode;
    windFilter: BiquadFilterNode;
    panner: StereoPannerNode | null;
    windPanner: StereoPannerNode | null;
    pulseGain: GainNode | null;
  } | null>(null);
  const allNodesRef = useRef<AudioNode[]>([]);

  // Build spatial nebula audio bus ONLY while in Nebulas mode with Audio enabled
  useEffect(() => {
    if (mode !== 'nebulas' || !audioEnabled) return;
    const ctx = getSharedAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const out: AudioNode = getSharedMasterGain() ?? ctx.destination;
    const profile = SONIC_PROFILES[activeNebulaId] ?? SONIC_PROFILES['orion-m42'];
    const now = ctx.currentTime;

    const created: AudioNode[] = [];
    const oscs: OscillatorNode[] = [];

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.connect(out);
    created.push(bus);

    // Stereo panners (gracefully fall back if unsupported)
    const canPan = typeof ctx.createStereoPanner === 'function';
    const panner = canPan ? ctx.createStereoPanner() : null;
    const windPanner = canPan ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(0, now);
      panner.connect(bus);
      created.push(panner);
    }
    if (windPanner) {
      windPanner.pan.setValueAtTime(0, now);
      windPanner.connect(bus);
      created.push(windPanner);
    }

    // Layer 1: Dense Molecular Dust (warm sub/fifth low-pass drone)
    const dustFilter = ctx.createBiquadFilter();
    dustFilter.type = 'lowpass';
    dustFilter.frequency.setValueAtTime(profile.baseCutoff * 0.65, now);
    dustFilter.Q.setValueAtTime(1.1, now);
    const dustGain = ctx.createGain();
    dustGain.gain.setValueAtTime(0.18, now);
    dustFilter.connect(dustGain);
    dustGain.connect(bus);
    created.push(dustFilter, dustGain);

    // Layer 2: Ionized Emission Shimmer (airy middle/high dyad, stereo-panned to features!)
    const ionFilter = ctx.createBiquadFilter();
    ionFilter.type = 'lowpass';
    ionFilter.frequency.setValueAtTime(profile.baseCutoff * 1.9, now);
    ionFilter.Q.setValueAtTime(0.9, now);
    const ionGain = ctx.createGain();
    ionGain.gain.setValueAtTime(0.08, now);
    ionFilter.connect(ionGain);
    ionGain.connect(panner ?? bus);
    created.push(ionFilter, ionGain);

    // Layer 3: Deep Stellar Core Resonance (intimate warm harmonic glow)
    const coreGain = ctx.createGain();
    coreGain.gain.setValueAtTime(0.0001, now);
    coreGain.connect(panner ?? bus);
    created.push(coreGain);

    // Oscillators matched to nebula chord
    const [f0, f1, f2, f3] = profile.chord;
    const specs: Array<{ f: number; type: OscillatorType; detune: number; dest: AudioNode; amp: number }> = [
      { f: f0, type: 'sine', detune: -2, dest: dustFilter, amp: 0.42 },
      { f: f1, type: 'triangle', detune: 3, dest: dustFilter, amp: 0.18 },
      { f: f2, type: 'sine', detune: -5, dest: ionFilter, amp: 0.16 },
      { f: f2 * 1.003, type: 'sine', detune: 6, dest: ionFilter, amp: 0.11 },
      { f: f3, type: 'sine', detune: -3, dest: coreGain, amp: 0.13 },
    ];

    specs.forEach((sp) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = sp.type;
      osc.frequency.setValueAtTime(sp.f, now);
      osc.detune.setValueAtTime(sp.detune, now);
      g.gain.setValueAtTime(sp.amp, now);
      osc.connect(g);
      g.connect(sp.dest);
      osc.start(now);
      oscs.push(osc);
      created.push(osc, g);
    });

    // Optional ultra-subtle Crab Pulsar rhythmic sub-pulse
    let pulseGain: GainNode | null = null;
    if (profile.pulseHz) {
      const pOsc = ctx.createOscillator();
      pOsc.type = 'sine';
      pOsc.frequency.setValueAtTime(f0 * 2, now);
      pulseGain = ctx.createGain();
      pulseGain.gain.setValueAtTime(0.0001, now);
      pOsc.connect(pulseGain);
      pulseGain.connect(bus);
      pOsc.start(now);
      oscs.push(pOsc);
      created.push(pOsc, pulseGain);
    }

    // Layer 4: Outer Diffuse Haze (gentle filtered stereo cosmic wind)
    const bufLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 2.0;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(360, now);
    windFilter.Q.setValueAtTime(0.75, now);
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.16, now);

    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(windPanner ?? bus);
    noiseSrc.start(now);
    created.push(noiseSrc, windFilter, windGain);

    oscsRef.current = oscs;
    allNodesRef.current = created;
    layerGainsRef.current = {
      bus,
      dust: dustGain,
      ion: ionGain,
      core: coreGain,
      wind: windGain,
      dustFilter,
      ionFilter,
      windFilter,
      panner,
      windPanner,
      pulseGain,
    };

    // Gentle fade-in to avoid abrupt starts
    const targetBus = audioMuted ? 0.0001 : 0.72;
    bus.gain.setTargetAtTime(targetBus, now, 0.45);

    const startedAt = performance.now();

    // Lean 50ms modulation loop synced smoothly to scroll progress, features, and motion
    const timer = window.setInterval(() => {
      const nodes = layerGainsRef.current;
      const c = getSharedAudioContext();
      if (!nodes || !c || c.state !== 'running') return;

      const store = useOrbitalStore.getState();
      const tNow = c.currentTime;
      const elapsed = (performance.now() - startedAt) / 1000;
      const muted = !store.audioEnabled || store.audioMuted;

      nodes.bus.gain.setTargetAtTime(muted ? 0.0001 : 0.72, tNow, 0.25);
      if (muted) return;

      const p = getLiveNebulaScrollProgress();
      const moving = isNebulaInMotion();
      const breath = moving ? 1.0 : 0.0;

      // Cross-fade 4 atmospheric layers naturally along the 6-stage scroll journey
      const windLevel = 0.20 * (1.0 - p * 0.48) + breath * 0.06;
      const dustLevel = 0.14 + Math.sin(p * Math.PI) * 0.18;
      const ionLevel = 0.08 + smoothBell(p, 0.56, 0.34) * 0.22 + breath * 0.05;
      const coreLevel = 0.02 + Math.pow(Math.max(0, (p - 0.35) / 0.65), 1.45) * 0.26;

      nodes.wind.gain.setTargetAtTime(windLevel, tNow, 0.18);
      nodes.dust.gain.setTargetAtTime(dustLevel, tNow, 0.18);
      nodes.ion.gain.setTargetAtTime(ionLevel, tNow, 0.18);
      nodes.core.gain.setTargetAtTime(coreLevel, tNow, 0.2);

      // Filter sweeps open softly during motion & deeper stages
      nodes.dustFilter.frequency.setTargetAtTime(
        profile.baseCutoff * (0.58 + p * 0.42) + breath * 95,
        tNow,
        0.22,
      );
      nodes.ionFilter.frequency.setTargetAtTime(
        profile.baseCutoff * (1.5 + p * 1.4) + breath * 260,
        tNow,
        0.22,
      );
      nodes.windFilter.frequency.setTargetAtTime(
        280 + p * 260 + Math.sin(elapsed * 0.22) * 55 + breath * 220,
        tNow,
        0.2,
      );

      // Subtle spatial stereo panning toward selected/hovered feature X coordinate
      const featId = store.selectedNebulaFeatureId ?? store.hoveredNebulaFeatureId;
      let targetPan = Math.sin(elapsed * profile.driftRate) * 0.22;
      if (featId) {
        const neb = getNebulaById(store.activeNebulaId);
        const feat = neb.features.find((f) => f.id === featId);
        if (feat) {
          targetPan = Math.max(-0.82, Math.min(0.82, feat.position[0] / 7.5));
        }
      }
      if (nodes.panner) {
        nodes.panner.pan.setTargetAtTime(targetPan, tNow, 0.3);
      }
      if (nodes.windPanner) {
        nodes.windPanner.pan.setTargetAtTime(
          Math.cos(elapsed * profile.driftRate * 0.7) * 0.35,
          tNow,
          0.45,
        );
      }

      // Ultra-gentle Crab Pulsar heartbeat growing subtly closer at deep stages
      if (nodes.pulseGain && profile.pulseHz) {
        const phase = (elapsed * profile.pulseHz) % 1;
        const beat = Math.exp(-phase * 14.0);
        const amp = (0.015 + p * 0.055) * beat;
        nodes.pulseGain.gain.setTargetAtTime(amp, tNow, 0.03);
      }
    }, 50);

    return () => {
      window.clearInterval(timer);
      const c = getSharedAudioContext();
      if (layerGainsRef.current && c) {
        try {
          layerGainsRef.current.bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
        } catch {
          // ignore
        }
      }
      window.setTimeout(() => {
        created.forEach((n) => {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            try {
              (n as OscillatorNode).stop();
            } catch {
              // already stopped
            }
          }
          try {
            n.disconnect();
          } catch {
            // ignore
          }
        });
      }, 280);
      oscsRef.current = [];
      allNodesRef.current = [];
      layerGainsRef.current = null;
    };
  }, [mode, activeNebulaId, audioEnabled, audioMuted]);

  return null;
}

function smoothBell(x: number, center: number, width: number): number {
  const d = (x - center) / Math.max(0.01, width);
  return Math.exp(-(d * d));
}
