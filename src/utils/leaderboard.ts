import type { Player, PlayerStanding, Round } from '../types/tournament';

export function isMatchScored(scoreA: number | null, scoreB: number | null): boolean {
  return scoreA !== null && scoreB !== null;
}

export function isRoundScored(round: Round): boolean {
  if (round.isPendingFinale || round.matches.length === 0) {
    return false;
  }
  return round.matches.every((m) => isMatchScored(m.scoreA, m.scoreB));
}

export function countCompletedRounds(rounds: Round[]): number {
  return rounds.filter(isRoundScored).length;
}

export function calculateStandings(players: Player[], rounds: Round[]): PlayerStanding[] {
  const stats = new Map<
    string,
    {
      name: string;
      totalPoints: number;
      pointsAgainst: number;
      gamesPlayed: number;
      sitOuts: number;
    }
  >();

  for (const player of players) {
    stats.set(player.id, {
      name: player.name,
      totalPoints: 0,
      pointsAgainst: 0,
      gamesPlayed: 0,
      sitOuts: 0,
    });
  }

  for (const round of rounds) {
    if (round.isPendingFinale) continue;

    let roundHasAnyScore = false;

    for (const match of round.matches) {
      if (!isMatchScored(match.scoreA, match.scoreB)) continue;
      roundHasAnyScore = true;

      const scoreA = match.scoreA!;
      const scoreB = match.scoreB!;

      for (const id of match.teamA) {
        const entry = stats.get(id);
        if (entry) {
          entry.totalPoints += scoreA;
          entry.pointsAgainst += scoreB;
          entry.gamesPlayed += 1;
        }
      }

      for (const id of match.teamB) {
        const entry = stats.get(id);
        if (entry) {
          entry.totalPoints += scoreB;
          entry.pointsAgainst += scoreA;
          entry.gamesPlayed += 1;
        }
      }
    }

    // Count sit-outs for rounds that have started/scored so live sit-out counts stay accurate
    if (roundHasAnyScore) {
      for (const id of round.restingPlayerIds) {
        const entry = stats.get(id);
        if (entry) {
          entry.sitOuts += 1;
        }
      }
    }
  }

  const rows: Omit<PlayerStanding, 'rank'>[] = players.map((player) => {
    const entry = stats.get(player.id)!;
    const avgPoints = entry.gamesPlayed > 0 ? entry.totalPoints / entry.gamesPlayed : 0;
    return {
      playerId: player.id,
      name: entry.name,
      totalPoints: entry.totalPoints,
      pointsAgainst: entry.pointsAgainst,
      pointDiff: entry.totalPoints - entry.pointsAgainst,
      gamesPlayed: entry.gamesPlayed,
      sitOuts: entry.sitOuts,
      avgPoints,
    };
  });

  rows.sort((a, b) => {
    // Primary: Average Points Per Game Played (descending)
    if (Math.abs(b.avgPoints - a.avgPoints) > 1e-9) {
      return b.avgPoints - a.avgPoints;
    }
    // Tie-breaker 1: Total Points (descending)
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    // Tie-breaker 2: Point Differential (descending)
    if (b.pointDiff !== a.pointDiff) {
      return b.pointDiff - a.pointDiff;
    }
    // Tie-breaker 3: Alphabetical
    return a.name.localeCompare(b.name);
  });

  return rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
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
    return `${prefix} ${row.name} — ${avg} avg (${row.totalPoints} pts | ${row.gamesPlayed}G | ${row.sitOuts} rest)`;
  });

  return [header, divider, ...lines].join('\n');
}
