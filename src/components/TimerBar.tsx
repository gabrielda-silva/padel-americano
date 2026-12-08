import { useEffect, useRef, useState } from 'react';
import type { TimerState } from '../types/tournament';
import { playTimesUpChime, unlockAudio } from '../utils/audio';

interface TimerBarProps {
  timer: TimerState;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onToggleMute: () => void;
  onFinish: () => void;
  onDismissAlert: () => void;
  isRoundClosed: boolean;
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.ceil(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function TimerBar({
  timer,
  onStart,
  onPause,
  onReset,
  onToggleMute,
  onFinish,
  onDismissAlert,
  isRoundClosed,
}: TimerBarProps) {
  const [displayMs, setDisplayMs] = useState<number>(() => {
    if (timer.isRunning && timer.endTimestamp !== null) {
      return Math.max(0, timer.endTimestamp - Date.now());
    }
    return timer.remainingMs;
  });

  const finishedRef = useRef(timer.hasFinished);
  finishedRef.current = timer.hasFinished;

  // Drift-free interval synced to endTimestamp so locking phone or refreshing stays accurate
  useEffect(() => {
    if (!timer.isRunning || timer.endTimestamp === null) {
      setDisplayMs(timer.remainingMs);
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, timer.endTimestamp! - Date.now());
      setDisplayMs(remaining);
      if (remaining <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        if (!timer.isMuted) {
          playTimesUpChime();
        }
        onFinish();
      }
    };

    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [timer.isRunning, timer.endTimestamp, timer.remainingMs, timer.isMuted, onFinish]);

  // Progressive enhancement: keep screen awake on mobile while timer is actively running
  useEffect(() => {
    if (!timer.isRunning) return;
    let wakeLock: { release: () => Promise<void> } | null = null;

    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };

    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLock = sentinel;
        })
        .catch(() => {
          // Ignore wake lock rejection
        });
    }

    return () => {
      wakeLock?.release().catch(() => {});
    };
  }, [timer.isRunning]);

  const progressPct =
    timer.durationMs > 0 ? Math.max(0, Math.min(100, (displayMs / timer.durationMs) * 100)) : 0;
  const isLow = displayMs > 0 && displayMs <= 60_000;

  return (
    <section className={`timer-card ${timer.hasFinished ? 'timer-finished' : ''}`}>
      {timer.hasFinished && (
        <div className="times-up-banner" role="alert">
          <div className="times-up-text">
            <strong>TIME&apos;S UP!</strong> Finish the current point
          </div>
          <button type="button" className="btn-dismiss" onClick={onDismissAlert}>
            Dismiss
          </button>
        </div>
      )}

      <div className="timer-top-row">
        <span className="timer-label">
          {timer.isRunning
            ? '● LIVE ROUND TIMER'
            : isRoundClosed
              ? 'ROUND ENDED'
              : timer.hasFinished
                ? 'ROUND COMPLETE'
                : 'ROUND TIMER'}
        </span>
        <div className="timer-sound-controls">
          <button
            type="button"
            className="btn-icon-chip"
            onClick={() => {
              unlockAudio();
              playTimesUpChime();
            }}
            title="Test end-of-round chime"
          >
            🔔 Test
          </button>
          <button
            type="button"
            className="btn-icon-chip"
            onClick={onToggleMute}
            aria-label={timer.isMuted ? 'Unmute chime' : 'Mute chime'}
          >
            {timer.isMuted ? '🔇 Muted' : '🔊 On'}
          </button>
        </div>
      </div>

      <div
        className={`timer-digits ${isLow ? 'timer-low' : ''} ${timer.hasFinished ? 'timer-zero' : ''}`}
      >
        {formatClock(displayMs)}
      </div>

      <div className="timer-progress-track" aria-hidden="true">
        <div className="timer-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="timer-controls">
        {!timer.isRunning ? (
          <button
            type="button"
            className="btn-timer btn-timer-start"
            disabled={isRoundClosed}
            onClick={() => {
              unlockAudio();
              onStart();
            }}
          >
            ▶ {displayMs === timer.durationMs ? 'Start' : displayMs === 0 ? 'Restart' : 'Resume'}
          </button>
        ) : (
          <button type="button" className="btn-timer btn-timer-pause" onClick={onPause}>
            ⏸ Pause
          </button>
        )}
        <button type="button" className="btn-timer btn-timer-reset" onClick={onReset}>
          ↺ Reset
        </button>
      </div>
    </section>
  );
}
