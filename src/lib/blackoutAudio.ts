// Lightweight Web Audio API sound effects for Blackout Deck (no external audio files)

import type { BlackoutCardType } from './blackoutDeckData';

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

/** Crisp card flick / snap sound when drawing a normal or duel card */
export function playCardDrawSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Short filtered noise burst to emulate card paper snap
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.085);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1600, now);
    bandpass.frequency.exponentialRampToValueAtTime(650, now + 0.08);
    bandpass.Q.value = 1.4;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    // Warm crisp flip tone
    const osc = ctx.createOscillator();
    const toneGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now + 0.02);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.13);

    toneGain.gain.setValueAtTime(0.001, now + 0.02);
    toneGain.gain.linearRampToValueAtTime(0.1, now + 0.04);
    toneGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);

    osc.connect(toneGain);
    toneGain.connect(ctx.destination);

    noise.start(now);
    osc.start(now + 0.02);
    osc.stop(now + 0.2);
  } catch {
    // Ignore autoplay / unsupported audio errors
  }
}

/** Sharp twin metallic chime for 1v1 Duel cards */
export function playDuelSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [587.33, 880]; // D5 -> A5
    notes.forEach((freq, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.16);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Eerie descending minor synth chime for Curse cards */
export function playCurseSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [440, 415.3, 329.63]; // A4 -> G#4 -> E4 spooky descent
    notes.forEach((freq, i) => {
      const start = now + i * 0.1;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, start + 0.28);

      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq / 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.35);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      sub.start(start);
      osc.stop(start + 0.37);
      sub.stop(start + 0.37);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Dramatic bass impact + rising alert synth for Chaos cards */
export function playChaosSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low drop
    const bass = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const bassGain = ctx.createGain();

    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(190, now);
    bass.frequency.exponentialRampToValueAtTime(48, now + 0.42);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.42);

    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    bassGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.46);

    bass.connect(filter);
    filter.connect(bassGain);
    bassGain.connect(ctx.destination);

    // Rising tension sting
    const sting = ctx.createOscillator();
    const stingGain = ctx.createGain();
    sting.type = 'square';
    sting.frequency.setValueAtTime(310, now + 0.05);
    sting.frequency.exponentialRampToValueAtTime(620, now + 0.24);

    stingGain.gain.setValueAtTime(0.001, now + 0.05);
    stingGain.gain.linearRampToValueAtTime(0.065, now + 0.075);
    stingGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);

    sting.connect(stingGain);
    stingGain.connect(ctx.destination);

    bass.start(now);
    bass.stop(now + 0.48);
    sting.start(now + 0.05);
    sting.stop(now + 0.34);
  } catch {
    // Ignore audio errors
  }
}

/** Quick cascading riffle clicks when shuffling the deck */
export function playShuffleSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 5; i++) {
      const start = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 + i * 65, start);
      osc.frequency.exponentialRampToValueAtTime(150, start + 0.035);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.045);
    }
  } catch {
    // Ignore audio errors
  }
}

/** Play the appropriate Web Audio cue for a drawn card type */
export function playBlackoutCardSound(type: BlackoutCardType): void {
  switch (type) {
    case 'curse':
      playCurseSound();
      break;
    case 'chaos':
      playChaosSound();
      break;
    case 'duel':
      playDuelSound();
      break;
    case 'instant':
    default:
      playCardDrawSound();
      break;
  }
}

/** Tactile mobile vibration when drawing high-drama cards (curse / chaos) */
export function triggerBlackoutVibration(type: BlackoutCardType): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (type === 'chaos') {
      navigator.vibrate([110, 45, 110, 45, 180]);
    } else if (type === 'curse') {
      navigator.vibrate([90, 50, 140]);
    }
  } catch {
    // Ignore if unsupported
  }
}
