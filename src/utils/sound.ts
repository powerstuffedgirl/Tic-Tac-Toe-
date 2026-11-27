// Procedural Web Audio sound effects for tactile tabletop feel

let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function isSoundMuted(): boolean {
  return muted;
}

/** Crisp ceramic/walnut placement click for Tic-Tac-Toe */
export function playTilePlace(isPlayerOne: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const baseFreq = isPlayerOne ? 420 : 340;
  const jitter = 1 + (Math.random() - 0.5) * 0.08;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq * jitter, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.075);

  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

/** Wooden token clack for Connect Four disc landing */
export function playDiscDrop(row: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  // Slight delay synced with disc landing at bottom of column
  const impactDelay = Math.min(0.24, 0.08 + row * 0.025);
  const now = ctx.currentTime + impactDelay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(240 + (5 - row) * 16, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);

  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  // Subtle secondary bounce tick
  const bounceTime = now + 0.065;
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(290, bounceTime);
  osc2.frequency.exponentialRampToValueAtTime(130, bounceTime + 0.045);

  gain2.gain.setValueAtTime(0.08, bounceTime);
  gain2.gain.exponentialRampToValueAtTime(0.001, bounceTime + 0.05);

  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(bounceTime);
  osc2.stop(bounceTime + 0.055);
}

/** Warm ascending brass-like triad on victory */
export function playVictoryChime(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}

/** Low resonant two-note cadence on defeat */
export function playDefeatTone(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [311.13, 233.08];
  notes.forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.14;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.34);
  });
}

/** Neutral balanced chime on draw */
export function playDrawTone(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [440, 440];
  notes.forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.12;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.2);
  });
}
