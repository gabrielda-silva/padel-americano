import type { Player, PlayerStanding, Round } from '../types/tournament';
import { normalizeMatchScores } from './scoring';

interface PlayerTally {
  name: string;
  totalPoints: number;
  pointsAgainst: number;
  gamesPlayed: number;
  sitOuts: number;
}

type StandingRow = Omit<PlayerStanding, 'rank'>;

export function isMatchScored(scoreA: number | null, scoreB: number | null): boolean {
  return scoreA !== null && scoreB !== null;
}

export function isRoundScored(round: Round): boolean {
  if (round.isPendingFinale || round.matches.length === 0) {
    return false;
  }
  return round.matches.every((match) => isMatchScored(match.scoreA, match.scoreB));
}

/** A round is complete once its timer has ended (or it was closed) and every court is scored. */
export function isRoundComplete(round: Round): boolean {
  return round.isClosed === true && isRoundScored(round);
}

export function countCompletedRounds(rounds: Round[]): number {
  return rounds.filter(isRoundComplete).length;
}

/** Whole numbers as-is; normalised decimals shown to one place. */
export function formatPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function recordGame(tally: PlayerTally, pointsFor: number, pointsAgainst: number): void {
  tally.totalPoints += pointsFor;
  tally.pointsAgainst += pointsAgainst;
  tally.gamesPlayed += 1;
}

function compareStandings(a: StandingRow, b: StandingRow): number {
  if (Math.abs(b.avgPoints - a.avgPoints) > 1e-9) {
    return b.avgPoints - a.avgPoints;
  }
  if (Math.abs(b.totalPoints - a.totalPoints) > 1e-9) {
    return b.totalPoints - a.totalPoints;
  }
  if (b.pointDiff !== a.pointDiff) {
    return b.pointDiff - a.pointDiff;
  }
  return a.name.localeCompare(b.name);
}

/** Points are normalised to TARGET_SCORE per game, so averages stay comparable across timed-out games. */
export function calculateStandings(players: Player[], rounds: Round[]): PlayerStanding[] {
  const tallies = new Map<string, PlayerTally>();
  for (const player of players) {
    tallies.set(player.id, {
      name: player.name,
      totalPoints: 0,
      pointsAgainst: 0,
      gamesPlayed: 0,
      sitOuts: 0,
    });
  }

  for (const round of rounds) {
    if (round.isPendingFinale) continue;

    for (const match of round.matches) {
      if (!isMatchScored(match.scoreA, match.scoreB)) continue;

      const points = normalizeMatchScores(match.scoreA!, match.scoreB!);

      for (const id of match.teamA) {
        const tally = tallies.get(id);
        if (tally) recordGame(tally, points.teamA, points.teamB);
      }
      for (const id of match.teamB) {
        const tally = tallies.get(id);
        if (tally) recordGame(tally, points.teamB, points.teamA);
      }
    }

    if (isRoundComplete(round)) {
      for (const id of round.restingPlayerIds) {
        const tally = tallies.get(id);
        if (tally) tally.sitOuts += 1;
      }
    }
  }

  const rows: StandingRow[] = players.map((player) => {
    const tally = tallies.get(player.id)!;
    return {
      playerId: player.id,
      name: tally.name,
      totalPoints: tally.totalPoints,
      pointsAgainst: tally.pointsAgainst,
      pointDiff: tally.totalPoints - tally.pointsAgainst,
      gamesPlayed: tally.gamesPlayed,
      sitOuts: tally.sitOuts,
      avgPoints: tally.gamesPlayed > 0 ? tally.totalPoints / tally.gamesPlayed : 0,
    };
  });

  rows.sort(compareStandings);

  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

export function formatStandingsForShare(
  standings: PlayerStanding[],
  completedRounds: number,
  totalRounds: number,
): string {
  const medals = ['🥇', '🥈', '🥉'];
  const header = `🎾 Padel Americano Standings (After ${completedRounds}/${totalRounds} Rounds)`;
  const divider = '━━━━━━━━━━━━━━━━━━━━';

  const lines = standings.map((row) => {
    const prefix = row.rank <= 3 ? medals[row.rank - 1] : `${row.rank}.`;
    const avg = row.avgPoints.toFixed(2);
    return `${prefix} ${row.name} — ${avg} avg (${formatPoints(row.totalPoints)} pts | ${row.gamesPlayed}G | ${row.sitOuts} rest)`;
  });

  return [header, divider, ...lines].join('\n');
}
