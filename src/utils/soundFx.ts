// Cute synthesized Web Audio API sound effects inspired by Cardcaptor Sakura celesta, star chimes & sakura petals

let sharedCtx: AudioContext | null = null;
let globalSoundEnabled = true;

export function setGlobalSoundEnabled(enabled: boolean): void {
  globalSoundEnabled = enabled;
}

export function getGlobalSoundEnabled(): boolean {
  return globalSoundEnabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    sharedCtx = new AudioContextClass();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export type SoundEffectType =
  | 'tap'
  | 'pop'
  | 'swipe'
  | 'expand'
  | 'card'
  | 'sakura_bloom'
  | 'success'
  | 'celebrate'
  | 'delete'
  | 'nav'
  | 'filter'
  | 'close'
  | 'star_wand'
  | 'check_on'
  | 'check_off'
  | 'countdown_tick'
  | 'countdown_urgent'
  | 'rest_done'
  | 'pocket_open'
  | 'pocket_close'
  | 'pocket_minus'
  | 'pocket_plus'
  | 'pocket_done';

interface BellNote {
  freq: number;
  delay: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
  shimmer?: boolean;
}

function playBellSequence(ctx: AudioContext, notes: BellNote[]): void {
  const baseTime = ctx.currentTime;
  notes.forEach(({ freq, delay, duration, gain: peakGain, type = 'sine', shimmer = true }) => {
    const start = baseTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    env.gain.setValueAtTime(0.0008, start);
    env.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);

    if (shimmer) {
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, start);
      overGain.gain.setValueAtTime(0.0005, start);
      overGain.gain.linearRampToValueAtTime(peakGain * 0.28, start + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0005, start + duration * 0.72);
      overtone.connect(overGain);
      overGain.connect(ctx.destination);
      overtone.start(start);
      overtone.stop(start + duration * 0.75);
    }
  });
}

// Gentle pentatonic pitches for cute musical tap variations (C6, D6, E6, G6, A6)
const PENTATONIC_TAPS = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
let tapCursor = 0;

export function playSfx(type: SoundEffectType): void {
  if (!globalSoundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'tap') {
      const baseFreq = PENTATONIC_TAPS[tapCursor % PENTATONIC_TAPS.length];
      tapCursor = (tapCursor + 1) % PENTATONIC_TAPS.length;
      playBellSequence(ctx, [
        { freq: baseFreq, delay: 0, duration: 0.09, gain: 0.045, type: 'sine', shimmer: true },
      ]);
    } else if (type === 'nav') {
      // Crystal ribbon tab bell (G5 -> D6)
      playBellSequence(ctx, [
        { freq: 783.99, delay: 0, duration: 0.08, gain: 0.04, type: 'sine', shimmer: true },
        { freq: 1174.66, delay: 0.032, duration: 0.13, gain: 0.046, type: 'sine', shimmer: true },
      ]);
    } else if (type === 'filter') {
      // Crisp sugar-crystal pip (D6 -> A6)
      playBellSequence(ctx, [
        { freq: 1174.66, delay: 0, duration: 0.065, gain: 0.038, type: 'triangle', shimmer: true },
        { freq: 1760.0, delay: 0.025, duration: 0.10, gain: 0.04, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'close') {
      // Soft descending petal tuck (A5 -> E5)
      playBellSequence(ctx, [
        { freq: 880.0, delay: 0, duration: 0.075, gain: 0.036, type: 'sine', shimmer: false },
        { freq: 659.25, delay: 0.032, duration: 0.11, gain: 0.032, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'star_wand') {
      // Sparkly Star Wand twinkle cascade (C6 -> E6 -> G6 -> C7)
      playBellSequence(ctx, [
        { freq: 1046.5, delay: 0, duration: 0.12, gain: 0.042, type: 'triangle' },
        { freq: 1318.51, delay: 0.04, duration: 0.14, gain: 0.045, type: 'sine' },
        { freq: 1567.98, delay: 0.08, duration: 0.18, gain: 0.048, type: 'sine' },
        { freq: 2093.0, delay: 0.12, duration: 0.25, gain: 0.038, type: 'sine' },
      ]);
    } else if (type === 'check_on') {
      // Bright Sakura stamp pop (E5 -> A5 -> C#6)
      playBellSequence(ctx, [
        { freq: 659.25, delay: 0, duration: 0.08, gain: 0.045, type: 'triangle' },
        { freq: 880.0, delay: 0.035, duration: 0.11, gain: 0.052, type: 'sine' },
        { freq: 1108.73, delay: 0.07, duration: 0.16, gain: 0.05, type: 'sine' },
      ]);
    } else if (type === 'check_off') {
      // Gentle uncheck soft drop (C6 -> G5)
      playBellSequence(ctx, [
        { freq: 1046.5, delay: 0, duration: 0.07, gain: 0.036, type: 'sine', shimmer: false },
        { freq: 783.99, delay: 0.035, duration: 0.10, gain: 0.03, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'pop') {
      playBellSequence(ctx, [
        { freq: 698.46, delay: 0, duration: 0.085, gain: 0.05, type: 'triangle', shimmer: true },
        { freq: 1046.5, delay: 0.038, duration: 0.14, gain: 0.06, type: 'sine', shimmer: true },
      ]);
    } else if (type === 'swipe') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);

      playBellSequence(ctx, [
        { freq: 1567.98, delay: 0.04, duration: 0.16, gain: 0.03, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'expand') {
      playBellSequence(ctx, [
        { freq: 698.46, delay: 0, duration: 0.14, gain: 0.045 },
        { freq: 880.0, delay: 0.045, duration: 0.16, gain: 0.05 },
        { freq: 1046.5, delay: 0.09, duration: 0.18, gain: 0.055 },
        { freq: 1396.91, delay: 0.135, duration: 0.24, gain: 0.045 },
      ]);
    } else if (type === 'card') {
      playBellSequence(ctx, [
        { freq: 659.25, delay: 0, duration: 0.12, gain: 0.042, type: 'triangle' },
        { freq: 830.61, delay: 0.04, duration: 0.14, gain: 0.048, type: 'sine' },
        { freq: 987.77, delay: 0.08, duration: 0.16, gain: 0.048, type: 'sine' },
        { freq: 1318.51, delay: 0.12, duration: 0.22, gain: 0.042, type: 'sine' },
      ]);
    } else if (type === 'sakura_bloom') {
      playBellSequence(ctx, [
        { freq: 880.0, delay: 0, duration: 0.13, gain: 0.042 },
        { freq: 1108.73, delay: 0.04, duration: 0.15, gain: 0.045 },
        { freq: 1318.51, delay: 0.08, duration: 0.18, gain: 0.045 },
        { freq: 1760.0, delay: 0.12, duration: 0.26, gain: 0.036 },
      ]);
    } else if (type === 'success') {
      playBellSequence(ctx, [
        { freq: 523.25, delay: 0, duration: 0.16, gain: 0.055, type: 'triangle' },
        { freq: 659.25, delay: 0.055, duration: 0.18, gain: 0.06, type: 'sine' },
        { freq: 783.99, delay: 0.11, duration: 0.22, gain: 0.065, type: 'sine' },
        { freq: 1046.5, delay: 0.165, duration: 0.32, gain: 0.058, type: 'sine' },
      ]);
    } else if (type === 'celebrate') {
      playBellSequence(ctx, [
        { freq: 698.46, delay: 0, duration: 0.18, gain: 0.055, type: 'triangle' },
        { freq: 880.0, delay: 0.06, duration: 0.2, gain: 0.06 },
        { freq: 1046.5, delay: 0.12, duration: 0.22, gain: 0.065 },
        { freq: 1174.66, delay: 0.18, duration: 0.24, gain: 0.06 },
        { freq: 1396.91, delay: 0.24, duration: 0.3, gain: 0.065 },
        { freq: 1760.0, delay: 0.3, duration: 0.36, gain: 0.052 },
        { freq: 2093.0, delay: 0.36, duration: 0.44, gain: 0.042 },
      ]);
    } else if (type === 'delete') {
      playBellSequence(ctx, [
        { freq: 659.25, delay: 0, duration: 0.09, gain: 0.045, type: 'sine', shimmer: false },
        { freq: 493.88, delay: 0.05, duration: 0.14, gain: 0.04, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'countdown_tick') {
      // Soft antique pocket-watch escapement tick (warm wooden-brass pulse)
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.022);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1250, now);
      filter.Q.setValueAtTime(2.6, now);
      env.gain.setValueAtTime(0.0008, now);
      env.gain.linearRampToValueAtTime(0.055, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
      osc.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.042);
      playBellSequence(ctx, [
        { freq: 880.0, delay: 0, duration: 0.09, gain: 0.022, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'countdown_urgent') {
      // Warm antique parlor-bell strike for final 3 seconds
      playBellSequence(ctx, [
        { freq: 1174.66, delay: 0, duration: 0.16, gain: 0.058, type: 'sine', shimmer: true },
        { freq: 1760.0, delay: 0.004, duration: 0.12, gain: 0.026, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'rest_done' || type === 'pocket_done') {
      // Nostalgic antique music-box chime chord (warm slightly detuned bells)
      playBellSequence(ctx, [
        { freq: 523.25, delay: 0, duration: 0.42, gain: 0.046, type: 'sine', shimmer: true },
        { freq: 659.25, delay: 0.075, duration: 0.45, gain: 0.048, type: 'sine', shimmer: true },
        { freq: 783.99, delay: 0.15, duration: 0.48, gain: 0.05, type: 'sine', shimmer: true },
        { freq: 1046.5, delay: 0.225, duration: 0.62, gain: 0.046, type: 'sine', shimmer: true },
        { freq: 1049.2, delay: 0.228, duration: 0.56, gain: 0.02, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'pocket_open') {
      // Delicate watch clasp click + warm music-box fifth
      playBellSequence(ctx, [
        { freq: 659.25, delay: 0, duration: 0.26, gain: 0.036, type: 'sine', shimmer: true },
        { freq: 987.77, delay: 0.055, duration: 0.34, gain: 0.038, type: 'sine', shimmer: true },
        { freq: 990.1, delay: 0.058, duration: 0.3, gain: 0.016, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'pocket_close') {
      // Soft antique lid close (gentle descending fifth)
      playBellSequence(ctx, [
        { freq: 987.77, delay: 0, duration: 0.18, gain: 0.028, type: 'sine', shimmer: false },
        { freq: 659.25, delay: 0.05, duration: 0.24, gain: 0.024, type: 'sine', shimmer: false },
      ]);
    } else if (type === 'pocket_minus') {
      // Warm vintage music-box descending pluck
      playBellSequence(ctx, [
        { freq: 783.99, delay: 0, duration: 0.18, gain: 0.036, type: 'sine', shimmer: true },
        { freq: 587.33, delay: 0.048, duration: 0.26, gain: 0.034, type: 'sine', shimmer: true },
      ]);
    } else if (type === 'pocket_plus') {
      // Warm vintage music-box ascending pluck
      playBellSequence(ctx, [
        { freq: 587.33, delay: 0, duration: 0.18, gain: 0.034, type: 'sine', shimmer: true },
        { freq: 880.0, delay: 0.048, duration: 0.28, gain: 0.038, type: 'sine', shimmer: true },
      ]);
    }
  } catch {
    // AudioContext blocked or unsupported
  }
}
