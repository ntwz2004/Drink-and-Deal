// Lightweight Web Audio API sound effects (no external audio assets required)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/** Soft crystalline ping when tapping a safe shot glass */
export function playSafeSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(988, now + 0.09);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(1320, now);
    harmonic.frequency.exponentialRampToValueAtTime(1480, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

    osc.connect(gain);
    harmonic.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.3);
    harmonic.stop(now + 0.3);
  } catch {
    // Ignore audio errors when blocked by autoplay policies
  }
}

/** Dramatic low boom + short buzzer when hitting a trap shot glass */
export function playTrapSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Low impact boom
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sawtooth';
    boomOsc.frequency.setValueAtTime(165, now);
    boomOsc.frequency.exponentialRampToValueAtTime(42, now + 0.38);

    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    // Filter to keep the boom warm and punchy instead of harsh
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.38);

    boomOsc.connect(filter);
    filter.connect(boomGain);
    boomGain.connect(ctx.destination);

    // Short descending warning buzzer
    const buzzOsc = ctx.createOscillator();
    const buzzGain = ctx.createGain();
    buzzOsc.type = 'square';
    buzzOsc.frequency.setValueAtTime(280, now + 0.04);
    buzzOsc.frequency.linearRampToValueAtTime(190, now + 0.24);

    buzzGain.gain.setValueAtTime(0.001, now + 0.04);
    buzzGain.gain.linearRampToValueAtTime(0.07, now + 0.06);
    buzzGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

    buzzOsc.connect(buzzGain);
    buzzGain.connect(ctx.destination);

    boomOsc.start(now);
    boomOsc.stop(now + 0.45);
    buzzOsc.start(now + 0.04);
    buzzOsc.stop(now + 0.3);
  } catch {
    // Ignore audio errors
  }
}

/** Gentle double-beep vibration on supported mobile devices */
export function triggerTrapVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([110, 55, 190]);
    }
  } catch {
    // Ignore if unsupported
  }
}
