import { useCallback, useEffect, useMemo, useState } from 'react';
import { CurrentRoundView } from './components/CurrentRoundView';
import { LeaderboardView } from './components/LeaderboardView';
import { ResetModal } from './components/ResetModal';
import { ScheduleView } from './components/ScheduleView';
import { SetupScreen } from './components/SetupScreen';
import { TimerBar } from './components/TimerBar';
import type { ActiveTab, Player, TimerState, TournamentConfig, TournamentState } from './types/tournament';
import { calculateStandings, countCompletedRounds } from './utils/leaderboard';
import {
  canUseChampionshipFinale,
  createDefaultPlayerNames,
  DEFAULT_CONFIG,
  generateFinaleRound,
  generateSchedule,
  parsePlayerNames,
} from './utils/scheduler';
import {
  clearTournamentState,
  loadTournamentState,
  saveTournamentState,
  STATE_VERSION,
} from './utils/storage';

function createInitialTimer(roundMinutes: number, isMuted = false): TimerState {
  const durationMs = roundMinutes * 60 * 1000;
  return {
    durationMs,
    remainingMs: durationMs,
    isRunning: false,
    endTimestamp: null,
    hasFinished: false,
    isMuted,
  };
}

function createInitialState(
  config: TournamentConfig = DEFAULT_CONFIG,
  rawPlayerInput: string = createDefaultPlayerNames(DEFAULT_CONFIG.playerCount).join('\n'),
): TournamentState {
  return {
    version: STATE_VERSION,
    phase: 'setup',
    config,
    rawPlayerInput,
    players: [],
    rounds: [],
    currentRoundIndex: 0,
    activeTab: 'round',
    timer: createInitialTimer(config.roundMinutes),
    startedAt: null,
  };
}

export function App() {
  const [state, setState] = useState<TournamentState>(() => {
    const saved = loadTournamentState();
    return saved ?? createInitialState();
  });
  const [showResetModal, setShowResetModal] = useState(false);

  // Auto-persist every state change to localStorage
  useEffect(() => {
    saveTournamentState(state);
  }, [state]);

  const playersById = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of state.players) {
      map.set(p.id, p);
    }
    return map;
  }, [state.players]);

  const standings = useMemo(
    () => calculateStandings(state.players, state.rounds),
    [state.players, state.rounds],
  );

  const completedRounds = useMemo(() => countCompletedRounds(state.rounds), [state.rounds]);

  const handleStartTournament = () => {
    const names = parsePlayerNames(state.rawPlayerInput);
    const players: Player[] = names.map((name, idx) => ({
      id: `p${idx + 1}`,
      name,
    }));

    const effectiveConfig: TournamentConfig = {
      ...state.config,
      playerCount: players.length,
      courts: Math.max(1, Math.min(state.config.courts, Math.floor(players.length / 4))),
      championshipFinale:
        state.config.championshipFinale &&
        canUseChampionshipFinale({ ...state.config, playerCount: players.length }),
    };

    const rounds = generateSchedule(players, effectiveConfig);

    setState({
      ...state,
      phase: 'active',
      config: effectiveConfig,
      players,
      rounds,
      currentRoundIndex: 0,
      activeTab: 'round',
      timer: createInitialTimer(effectiveConfig.roundMinutes, state.timer.isMuted),
      startedAt: Date.now(),
    });
  };

  const handleUpdateScore = (
    roundIndex: number,
    courtIndex: number,
    team: 'A' | 'B',
    score: number | null,
  ) => {
    setState((prev) => {
      const nextRounds = prev.rounds.map((round, rIdx) => {
        if (rIdx !== roundIndex) return round;
        const nextMatches = round.matches.map((match, cIdx) => {
          if (cIdx !== courtIndex) return match;
          if (team === 'A') {
            return {
              ...match,
              scoreA: score,
              scoreB: score !== null && match.scoreB === null ? 0 : match.scoreB,
            };
          }
          return {
            ...match,
            scoreB: score,
            scoreA: score !== null && match.scoreA === null ? 0 : match.scoreA,
          };
        });
        return { ...round, matches: nextMatches };
      });
      return { ...prev, rounds: nextRounds };
    });
  };

  const handleGenerateFinale = () => {
    setState((prev) => {
      const lastIdx = prev.rounds.length - 1;
      const lastRound = prev.rounds[lastIdx];
      if (!lastRound || !lastRound.isFinale) return prev;

      // Seed finale strictly from Rounds 1..(N-1) so re-seeding doesn't include Round N's own scores
      const preFinaleStandings = calculateStandings(prev.players, prev.rounds.slice(0, lastIdx));
      const seededFinale = generateFinaleRound(
        lastRound.roundNumber,
        preFinaleStandings,
        prev.config.courts,
      );

      const nextRounds = [...prev.rounds];
      nextRounds[lastIdx] = seededFinale;

      return { ...prev, rounds: nextRounds };
    });
  };

  const handleSelectRound = (index: number, switchToRoundTab = false) => {
    setState((prev) => ({
      ...prev,
      currentRoundIndex: Math.max(0, Math.min(prev.rounds.length - 1, index)),
      activeTab: switchToRoundTab ? 'round' : prev.activeTab,
    }));
  };

  const handleNextRound = () => {
    setState((prev) => {
      const nextIdx = Math.min(prev.rounds.length - 1, prev.currentRoundIndex + 1);
      return {
        ...prev,
        currentRoundIndex: nextIdx,
        timer: createInitialTimer(prev.config.roundMinutes, prev.timer.isMuted),
      };
    });
  };

  // Timer actions
  const handleTimerStart = () => {
    setState((prev) => {
      const baseRemaining =
        prev.timer.remainingMs <= 0 ? prev.timer.durationMs : prev.timer.remainingMs;
      return {
        ...prev,
        timer: {
          ...prev.timer,
          remainingMs: baseRemaining,
          isRunning: true,
          endTimestamp: Date.now() + baseRemaining,
          hasFinished: false,
        },
      };
    });
  };

  const handleTimerPause = () => {
    setState((prev) => {
      const remaining =
        prev.timer.isRunning && prev.timer.endTimestamp !== null
          ? Math.max(0, prev.timer.endTimestamp - Date.now())
          : prev.timer.remainingMs;
      return {
        ...prev,
        timer: {
          ...prev.timer,
          remainingMs: remaining,
          isRunning: false,
          endTimestamp: null,
        },
      };
    });
  };

  const handleTimerReset = () => {
    setState((prev) => ({
      ...prev,
      timer: createInitialTimer(prev.config.roundMinutes, prev.timer.isMuted),
    }));
  };

  const handleTimerToggleMute = () => {
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        isMuted: !prev.timer.isMuted,
      },
    }));
  };

  const handleTimerFinish = useCallback(() => {
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        remainingMs: 0,
        isRunning: false,
        endTimestamp: null,
        hasFinished: true,
      },
    }));
  }, []);

  const handleDismissAlert = () => {
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        hasFinished: false,
      },
    }));
  };

  const handleResetKeepPlayers = () => {
    clearTournamentState();
    setState(createInitialState(state.config, state.rawPlayerInput));
    setShowResetModal(false);
  };

  const handleFullReset = () => {
    clearTournamentState();
    setState(createInitialState());
    setShowResetModal(false);
  };

  if (state.phase === 'setup') {
    return (
      <main className="app-shell">
        <SetupScreen
          config={state.config}
          rawPlayerInput={state.rawPlayerInput}
          onConfigChange={(config) => setState((prev) => ({ ...prev, config }))}
          onRawPlayerInputChange={(rawPlayerInput) =>
            setState((prev) => ({ ...prev, rawPlayerInput }))
          }
          onStart={handleStartTournament}
        />
      </main>
    );
  }

  return (
    <div className="app-shell app-shell-active">
      <header className="top-bar">
        <div className="top-bar-brand">
          <span className="brand-dot" aria-hidden="true" />
          <div>
            <div className="top-bar-title">Padel Americano</div>
            <div className="top-bar-meta">
              {state.players.length} Players • {state.config.courts} Courts • {completedRounds}/
              {state.rounds.length} Scored
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn-reset-top"
          onClick={() => setShowResetModal(true)}
        >
          Reset
        </button>
      </header>

      <main className="main-content">
        <TimerBar
          timer={state.timer}
          onStart={handleTimerStart}
          onPause={handleTimerPause}
          onReset={handleTimerReset}
          onToggleMute={handleTimerToggleMute}
          onFinish={handleTimerFinish}
          onDismissAlert={handleDismissAlert}
        />

        {state.activeTab === 'round' && (
          <CurrentRoundView
            rounds={state.rounds}
            currentRoundIndex={state.currentRoundIndex}
            playersById={playersById}
            onSelectRound={(idx) => handleSelectRound(idx)}
            onUpdateScore={handleUpdateScore}
            onGenerateFinale={handleGenerateFinale}
            onNextRound={handleNextRound}
          />
        )}

        {state.activeTab === 'schedule' && (
          <ScheduleView
            rounds={state.rounds}
            currentRoundIndex={state.currentRoundIndex}
            playersById={playersById}
            onSelectRound={(idx) => handleSelectRound(idx, true)}
          />
        )}

        {state.activeTab === 'leaderboard' && (
          <LeaderboardView
            standings={standings}
            completedRounds={completedRounds}
            totalRounds={state.rounds.length}
          />
        )}
      </main>

      <nav className="bottom-tabs" aria-label="Tournament views">
        {(
          [
            { id: 'round', label: 'Current Round', icon: '🎾' },
            { id: 'schedule', label: 'Full Schedule', icon: '📅' },
            { id: 'leaderboard', label: 'Leaderboard', icon: '🏆' },
          ] as Array<{ id: ActiveTab; label: string; icon: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-button ${state.activeTab === tab.id ? 'tab-active' : ''}`}
            onClick={() => setState((prev) => ({ ...prev, activeTab: tab.id }))}
          >
            <span className="tab-icon" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      {showResetModal && (
        <ResetModal
          onKeepPlayers={handleResetKeepPlayers}
          onFullReset={handleFullReset}
          onCancel={() => setShowResetModal(false)}
        />
      )}
    </div>
  );
}

export default App;
