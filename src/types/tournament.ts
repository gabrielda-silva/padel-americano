export interface Player {
  id: string;
  name: string;
}

export interface TournamentConfig {
  playerCount: number;
  courts: number;
  rounds: number;
  roundMinutes: number;
  championshipFinale: boolean;
}

export interface CourtMatch {
  courtNumber: number;
  teamA: [string, string];
  teamB: [string, string];
  scoreA: number | null;
  scoreB: number | null;
}

export interface Round {
  roundNumber: number;
  matches: CourtMatch[];
  restingPlayerIds: string[];
  isFinale?: boolean;
  isPendingFinale?: boolean;
  /** Set when the timer hits 00:00 or the host ends the round. Scores unlock only after this. */
  isClosed?: boolean;
}

export interface TimerState {
  durationMs: number;
  remainingMs: number;
  isRunning: boolean;
  endTimestamp: number | null;
  hasFinished: boolean;
  isMuted: boolean;
}

export type ActiveTab = 'round' | 'schedule' | 'leaderboard';

export interface TournamentState {
  version: number;
  phase: 'setup' | 'active';
  config: TournamentConfig;
  rawPlayerInput: string;
  players: Player[];
  rounds: Round[];
  /** The round being played; its timer is the one shown. */
  currentRoundIndex: number;
  /** The round shown on the Current Round tab. Can be a past round for corrections. */
  viewingRoundIndex: number;
  activeTab: ActiveTab;
  timer: TimerState;
  startedAt: number | null;
}

export interface PlayerStanding {
  rank: number;
  playerId: string;
  name: string;
  totalPoints: number;
  pointsAgainst: number;
  pointDiff: number;
  gamesPlayed: number;
  sitOuts: number;
  avgPoints: number;
}
