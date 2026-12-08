import { useMemo } from 'react';
import type { TournamentConfig } from '../types/tournament';
import {
  canUseChampionshipFinale,
  createDefaultPlayerNames,
  parsePlayerNames,
} from '../utils/scheduler';

interface SetupScreenProps {
  config: TournamentConfig;
  rawPlayerInput: string;
  onConfigChange: (next: TournamentConfig) => void;
  onRawPlayerInputChange: (next: string) => void;
  onStart: () => void;
}

export function SetupScreen({
  config,
  rawPlayerInput,
  onConfigChange,
  onRawPlayerInputChange,
  onStart,
}: SetupScreenProps) {
  const parsedNames = useMemo(() => parsePlayerNames(rawPlayerInput), [rawPlayerInput]);
  const maxCourts = Math.max(1, Math.floor(Math.max(4, parsedNames.length) / 4));
  const finaleEligible = canUseChampionshipFinale({
    ...config,
    playerCount: parsedNames.length,
  });

  const validationError = useMemo(() => {
    if (parsedNames.length < 4) {
      return 'Enter at least 4 players to start a tournament.';
    }
    if (config.courts < 1 || config.courts * 4 > parsedNames.length) {
      return `${config.courts} court${config.courts > 1 ? 's' : ''} requires at least ${config.courts * 4} players.`;
    }
    if (config.rounds < 1 || config.rounds > 30) {
      return 'Rounds must be between 1 and 30.';
    }
    if (config.roundMinutes < 1 || config.roundMinutes > 60) {
      return 'Round duration must be between 1 and 60 minutes.';
    }
    const lowerSet = new Set(parsedNames.map((n) => n.toLowerCase()));
    if (lowerSet.size !== parsedNames.length) {
      return 'Duplicate player names found — make each name unique.';
    }
    return null;
  }, [parsedNames, config]);

  const handlePlayerCountChange = (newCount: number) => {
    const clamped = Math.max(4, Math.min(32, newCount));
    const currentNames = parsePlayerNames(rawPlayerInput);
    let updatedNames: string[];
    if (currentNames.length < clamped) {
      updatedNames = [
        ...currentNames,
        ...Array.from(
          { length: clamped - currentNames.length },
          (_, i) => `Player ${currentNames.length + i + 1}`,
        ),
      ];
    } else {
      updatedNames = currentNames.slice(0, clamped);
    }

    const nextCourts = Math.min(config.courts, Math.max(1, Math.floor(clamped / 4)));
    onRawPlayerInputChange(updatedNames.join('\n'));
    onConfigChange({
      ...config,
      playerCount: clamped,
      courts: nextCourts,
    });
  };

  const restingPerRound = Math.max(0, parsedNames.length - config.courts * 4);

  return (
    <div className="setup-container">
      <header className="hero-header">
        <div className="hero-badge">🎾 TIMED AMERICANO</div>
        <div className="hero-title-row">
          <img src="./favicon.svg" alt="" className="hero-logo" aria-hidden="true" />
          <h1>Padel Tournament</h1>
        </div>
        <p className="hero-subtitle">
          Fair odd-number rotation, live countdown timer &amp; instant standings — 100% offline.
        </p>
      </header>

      <section className="card">
        <h2 className="card-title">Tournament Settings</h2>

        <div className="settings-grid">
          <div className="setting-field">
            <label htmlFor="player-count">Players</label>
            <div className="stepper-control">
              <button
                type="button"
                className="btn-step"
                onClick={() => handlePlayerCountChange(parsedNames.length - 1)}
                disabled={parsedNames.length <= 4}
                aria-label="Decrease players"
              >
                −
              </button>
              <input
                id="player-count"
                type="number"
                inputMode="numeric"
                min={4}
                max={32}
                value={parsedNames.length}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) handlePlayerCountChange(val);
                }}
              />
              <button
                type="button"
                className="btn-step"
                onClick={() => handlePlayerCountChange(parsedNames.length + 1)}
                disabled={parsedNames.length >= 32}
                aria-label="Increase players"
              >
                +
              </button>
            </div>
          </div>

          <div className="setting-field">
            <label htmlFor="court-count">Courts</label>
            <div className="stepper-control">
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({ ...config, courts: Math.max(1, config.courts - 1) })
                }
                disabled={config.courts <= 1}
                aria-label="Decrease courts"
              >
                −
              </button>
              <input
                id="court-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={maxCourts}
                value={config.courts}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onConfigChange({
                      ...config,
                      courts: Math.max(1, Math.min(maxCourts, val)),
                    });
                  }
                }}
              />
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({ ...config, courts: Math.min(maxCourts, config.courts + 1) })
                }
                disabled={config.courts >= maxCourts}
                aria-label="Increase courts"
              >
                +
              </button>
            </div>
          </div>

          <div className="setting-field">
            <label htmlFor="round-count">Rounds</label>
            <div className="stepper-control">
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({ ...config, rounds: Math.max(1, config.rounds - 1) })
                }
                disabled={config.rounds <= 1}
                aria-label="Decrease rounds"
              >
                −
              </button>
              <input
                id="round-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={config.rounds}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onConfigChange({ ...config, rounds: Math.max(1, Math.min(30, val)) });
                  }
                }}
              />
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({ ...config, rounds: Math.min(30, config.rounds + 1) })
                }
                disabled={config.rounds >= 30}
                aria-label="Increase rounds"
              >
                +
              </button>
            </div>
          </div>

          <div className="setting-field">
            <label htmlFor="round-minutes">Mins / Round</label>
            <div className="stepper-control">
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({
                    ...config,
                    roundMinutes: Math.max(1, config.roundMinutes - 1),
                  })
                }
                disabled={config.roundMinutes <= 1}
                aria-label="Decrease minutes"
              >
                −
              </button>
              <input
                id="round-minutes"
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
                value={config.roundMinutes}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onConfigChange({
                      ...config,
                      roundMinutes: Math.max(1, Math.min(60, val)),
                    });
                  }
                }}
              />
              <button
                type="button"
                className="btn-step"
                onClick={() =>
                  onConfigChange({
                    ...config,
                    roundMinutes: Math.min(60, config.roundMinutes + 1),
                  })
                }
                disabled={config.roundMinutes >= 60}
                aria-label="Increase minutes"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="summary-strip">
          <span>
            <strong>{config.courts * 4}</strong> playing / round
          </span>
          <span>•</span>
          <span>
            <strong>{restingPerRound}</strong> resting / round
          </span>
          <span>•</span>
          <span>
            <strong>~{config.rounds * config.roundMinutes} min</strong> play time
          </span>
        </div>

        <label className={`toggle-card ${!finaleEligible ? 'toggle-disabled' : ''}`}>
          <div className="toggle-text">
            <span className="toggle-title">
              🏆 Round {config.rounds} Championship Finale
            </span>
            <span className="toggle-desc">
              {finaleEligible
                ? 'Pairs 1st & 4th vs 2nd & 3rd on Court 1, and 5th & 8th vs 6th & 7th on Court 2 from live standings.'
                : 'Requires at least 8 players, 2 courts, and 2 rounds.'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={finaleEligible && config.championshipFinale}
            disabled={!finaleEligible}
            onChange={(e) =>
              onConfigChange({ ...config, championshipFinale: e.target.checked })
            }
          />
        </label>
      </section>

      <section className="card">
        <div className="card-header-row">
          <h2 className="card-title">Player Names</h2>
          <span className="pill-count">{parsedNames.length} players</span>
        </div>
        <p className="field-hint">
          Enter or paste names (one per line or comma-separated). Pre-filled so you can test right away.
        </p>
        <textarea
          className="players-textarea"
          rows={Math.min(12, Math.max(6, parsedNames.length))}
          value={rawPlayerInput}
          onChange={(e) => {
            const val = e.target.value;
            onRawPlayerInputChange(val);
            const names = parsePlayerNames(val);
            if (names.length >= 4) {
              const nextCourts = Math.min(config.courts, Math.max(1, Math.floor(names.length / 4)));
              onConfigChange({
                ...config,
                playerCount: names.length,
                courts: nextCourts,
              });
            }
          }}
          placeholder={createDefaultPlayerNames(11).join('\n')}
          spellCheck={false}
        />
        <div className="quick-actions-row">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onRawPlayerInputChange(createDefaultPlayerNames(11).join('\n'))}
          >
            Fill 11 Defaults
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onRawPlayerInputChange('')}
          >
            Clear List
          </button>
        </div>
      </section>

      {validationError && (
        <div className="error-banner" role="alert">
          {validationError}
        </div>
      )}

      <button
        type="button"
        className="btn-primary btn-start"
        disabled={Boolean(validationError)}
        onClick={onStart}
      >
        Start Tournament ({config.rounds} Rounds)
      </button>
    </div>
  );
}
