import { useEffect, useRef } from 'react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

/**
 * 100% procedural Web Audio API space soundscape.
 * Disabled by default until the visitor explicitly enables it.
 * Zero external audio files or 404 risks.
 */

let sharedCtx: AudioContext | null = null;
let sharedMasterGain: GainNode | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    sharedCtx = new AudioCtor();
  }
  return sharedCtx;
}

export function getSharedAudioContext(): AudioContext | null {
  return ensureContext();
}

export function getSharedMasterGain(): GainNode | null {
  return sharedMasterGain;
}

/**
 * Plays a delicate, spatially panned harmonic chime scaled to the astronomical feature kind.
 * Completely silent unless audio is explicitly enabled and unmuted by the user.
 */
export function playSpatialFeatureChime(
  kind: 'star' | 'cloud' | 'pillar' | 'filament' | 'core' | 'cavity' | 'dust' | 'rim',
  worldX = 0,
) {
  const { audioEnabled, audioMuted, audioVolume } = useOrbitalStore.getState();
  if (!audioEnabled || audioMuted) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const pan = Math.max(-0.85, Math.min(0.85, worldX / 8.0));

  let baseFreq = 523.25; // C5
  let harmRatio = 1.5;   // pure fifth
  let dur = 1.35;
  let peak = 0.055;

  if (kind === 'star' || kind === 'core') {
    baseFreq = 659.25; // E5 crystalline
    harmRatio = 1.5;
    dur = 1.75;
    peak = 0.05;
  } else if (kind === 'pillar' || kind === 'dust') {
    baseFreq = 196.0; // G3 warm resonant
    harmRatio = 1.498;
    dur = 1.85;
    peak = 0.065;
  } else if (kind === 'filament' || kind === 'rim') {
    baseFreq = 587.33; // D5 delicate shimmer
    harmRatio = 2.0;
    dur = 1.3;
    peak = 0.04;
  } else {
    baseFreq = 329.63; // E4 airy cloud/cavity
    harmRatio = 1.5;
    dur = 1.6;
    peak = 0.048;
  }

  const out: AudioNode = ctx.destination;
  const gain = ctx.createGain();
  const vol = Math.max(0.001, audioVolume * peak);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(kind === 'dust' || kind === 'pillar' ? 680 : 1900, now);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, now);
    gain.connect(filter);
    filter.connect(panner);
    panner.connect(out);
  } else {
    gain.connect(filter);
    filter.connect(out);
  }

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const osc2Gain = ctx.createGain();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(baseFreq, now);
  osc2.frequency.setValueAtTime(baseFreq * harmRatio, now);
  osc2Gain.gain.setValueAtTime(0.32, now);

  osc1.connect(gain);
  osc2.connect(osc2Gain);
  osc2Gain.connect(gain);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + dur + 0.08);
  osc2.stop(now + dur + 0.08);
}

export function playSubtleTone(freq = 520, duration = 0.08) {
  const { audioEnabled, audioMuted, audioVolume } = useOrbitalStore.getState();
  if (!audioEnabled || audioMuted) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + duration);

  const vol = Math.max(0.001, audioVolume * 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function AudioSystem() {
  const audioEnabled = useOrbitalStore((s) => s.audioEnabled);
  const audioMuted = useOrbitalStore((s) => s.audioMuted);
  const audioVolume = useOrbitalStore((s) => s.audioVolume);

  const masterGainRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<AudioNode[]>([]);
  const runningRef = useRef(false);

  useEffect(() => {
    if (audioEnabled && !runningRef.current) {
      const ctx = ensureContext();
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      masterGainRef.current = master;
      sharedMasterGain = master;

      // Deep harmonic sub-drone (warm fifth chord: C1/G1/D2)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, ctx.currentTime);
      filter.Q.setValueAtTime(1.2, ctx.currentTime);
      filter.connect(master);

      const freqs = [49, 73.42, 98, 146.83];
      const created: AudioNode[] = [filter, master];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);

        oscGain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.09, ctx.currentTime);

        // Slow LFO breathing modulation
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.045 + idx * 0.017, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.025, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);
        lfo.start();

        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();

        created.push(osc, oscGain, lfo, lfoGain);
      });

      // Soft filtered cosmic wind noise bed
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(320, ctx.currentTime);
      noiseFilter.Q.setValueAtTime(0.6, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, ctx.currentTime);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();

      created.push(noise, noiseFilter, noiseGain);
      nodesRef.current = created;
      runningRef.current = true;
    }

    const master = masterGainRef.current;
    const ctx = sharedCtx;
    if (master && ctx) {
      const target = audioEnabled && !audioMuted ? audioVolume * 0.34 : 0.0001;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.35);
    }
  }, [audioEnabled, audioMuted, audioVolume]);

  useEffect(() => {
    return () => {
      nodesRef.current.forEach((n) => {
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
      nodesRef.current = [];
      sharedMasterGain = null;
      runningRef.current = false;
    };
  }, []);

  return null;
}
