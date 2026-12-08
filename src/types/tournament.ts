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
  currentRoundIndex: number;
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
