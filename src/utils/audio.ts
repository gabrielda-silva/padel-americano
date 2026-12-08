let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext) {
    audioContext = new AudioCtx();
  }
  return audioContext;
}

/**
 * Call inside a user gesture (e.g. Start button tap) so mobile browsers allow
 * playing the end-of-round chime later when the countdown hits 00:00.
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore autoplay errors on locked contexts
    });
  }
}

/**
 * Plays a loud, outdoor-audible 3-pulse chime + final long whistle tone using Web Audio API.
 */
export function playTimesUpChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore if resume fails
    });
  }

  const now = ctx.currentTime;
  const notes: Array<{ start: number; duration: number; freq: number; gain: number }> = [
    { start: 0.0, duration: 0.22, freq: 880, gain: 0.7 },
    { start: 0.3, duration: 0.22, freq: 880, gain: 0.7 },
    { start: 0.6, duration: 0.22, freq: 1174.66, gain: 0.75 },
    { start: 0.92, duration: 0.65, freq: 1318.51, gain: 0.85 },
  ];

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(note.freq, now + note.start);

    amp.gain.setValueAtTime(0.001, now + note.start);
    amp.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now + note.start);
    osc.stop(now + note.start + note.duration + 0.03);
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([250, 120, 250, 120, 500]);
  }
}
