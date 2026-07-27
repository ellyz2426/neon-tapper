// Neon Tapper VR — Audio System (procedural)
import { createSystem } from '@iwsdk/core';
import { gameState } from './game-state.js';

let audioCtx: AudioContext | null = null;
function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq: number, dur: number, vol = 0.15, type: OscillatorType = 'square') {
  if (!gameState.soundEnabled) return;
  try {
    const ctx = getCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch {}
}

const sfx: Record<string, () => void> = {
  serve() { tone(880, 0.08, 0.12); setTimeout(() => tone(1100, 0.06, 0.1), 40); },
  serve_hit() { tone(660, 0.1, 0.15, 'triangle'); setTimeout(() => tone(880, 0.1, 0.12, 'triangle'), 50); setTimeout(() => tone(1100, 0.08, 0.1, 'triangle'), 100); },
  catch() { tone(440, 0.08, 0.15, 'triangle'); setTimeout(() => tone(660, 0.1, 0.12, 'triangle'), 60); },
  fail() { tone(220, 0.2, 0.2, 'sawtooth'); setTimeout(() => tone(165, 0.3, 0.15, 'sawtooth'), 100); },
  switch() { tone(440, 0.04, 0.08); },
  tip() { tone(1320, 0.06, 0.12, 'sine'); setTimeout(() => tone(1760, 0.08, 0.1, 'sine'), 50); setTimeout(() => tone(2200, 0.06, 0.08, 'sine'), 100); },
  mug_slide() { tone(330, 0.1, 0.08, 'sawtooth'); },
  level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.15, 0.12, 'triangle'), i * 100)); },
  gameover() { [440, 392, 349, 294, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, 0.15, 'sawtooth'), i * 150)); },
  achievement() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.12, 0.1, 'triangle'), i * 80)); },
};

let musicOsc1: OscillatorNode | null = null;
let musicOsc2: OscillatorNode | null = null;
let musicGain: GainNode | null = null;

function startMusic() {
  if (!gameState.musicEnabled || musicOsc1) return;
  try {
    const ctx = getCtx();
    musicGain = ctx.createGain(); musicGain.gain.value = 0.03; musicGain.connect(ctx.destination);
    musicOsc1 = ctx.createOscillator(); musicOsc1.type = 'sine'; musicOsc1.frequency.value = 55; musicOsc1.connect(musicGain); musicOsc1.start();
    musicOsc2 = ctx.createOscillator(); musicOsc2.type = 'sine'; musicOsc2.frequency.value = 82.5; musicOsc2.connect(musicGain); musicOsc2.start();
  } catch {}
}

function stopMusic() {
  try { musicOsc1?.stop(); musicOsc2?.stop(); } catch {}
  musicOsc1 = null; musicOsc2 = null; musicGain = null;
}

export class AudioSystem extends createSystem({}) {
  private musicPlaying = false;
  private lastAction = '';

  init() {}

  update() {
    const a = gameState.sfxAction;
    if (a && a !== this.lastAction) {
      if (sfx[a]) sfx[a]();
      this.lastAction = a;
      gameState.sfxAction = '';
    } else if (!a) {
      this.lastAction = '';
    }

    if (gameState.screen === 'playing' && !this.musicPlaying && gameState.musicEnabled) { startMusic(); this.musicPlaying = true; }
    if ((gameState.screen !== 'playing' || !gameState.musicEnabled) && this.musicPlaying) { stopMusic(); this.musicPlaying = false; }
  }
}
