import type {
  CourtMatch,
  Player,
  PlayerStanding,
  Round,
  TournamentConfig,
} from '../types/tournament';

export const DEFAULT_CONFIG: TournamentConfig = {
  playerCount: 11,
  courts: 2,
  rounds: 8,
  roundMinutes: 10,
  championshipFinale: true,
};

export function createDefaultPlayerNames(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `Player ${i + 1}`);
}

export function parsePlayerNames(rawInput: string): string[] {
  return rawInput
    .split(/[\n,]+/)
    .map((name) => name.trim())
    .filter((name) => name.length > 0);
}

export function canUseChampionshipFinale(config: TournamentConfig): boolean {
  return config.playerCount >= 8 && config.courts >= 2 && config.rounds >= 2;
}

function pairKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function getPairCount(map: Map<string, number>, a: number, b: number): number {
  return map.get(pairKey(a, b)) ?? 0;
}

function incrementPairCount(map: Map<string, number>, a: number, b: number): void {
  const key = pairKey(a, b);
  map.set(key, (map.get(key) ?? 0) + 1);
}

interface CandidateSplit {
  courts: Array<{
    teamA: [number, number];
    teamB: [number, number];
  }>;
  penalty: number;
}

const THREE_PAIRINGS_OF_FOUR: Array<[[number, number], [number, number]]> = [
  [
    [0, 1],
    [2, 3],
  ],
  [
    [0, 2],
    [1, 3],
  ],
  [
    [0, 3],
    [1, 2],
  ],
];

function scoreCourt(
  teamA: [number, number],
  teamB: [number, number],
  courtIndex: number,
  partnerCounts: Map<string, number>,
  opponentCounts: Map<string, number>,
  courtCounts: number[][],
): number {
  const pA = getPairCount(partnerCounts, teamA[0], teamA[1]);
  const pB = getPairCount(partnerCounts, teamB[0], teamB[1]);

  // Heavily penalize repeat partnerships (quadratic so 3rd repeat is far worse than 2nd)
  let penalty = (pA * pA + pB * pB) * 1000;

  // Moderately penalize repeat opponents
  const opponents: Array<[number, number]> = [
    [teamA[0], teamB[0]],
    [teamA[0], teamB[1]],
    [teamA[1], teamB[0]],
    [teamA[1], teamB[1]],
  ];
  for (const [x, y] of opponents) {
    const opp = getPairCount(opponentCounts, x, y);
    penalty += opp * opp * 30;
  }

  // Gentle nudge to spread court assignments
  for (const playerIdx of [teamA[0], teamA[1], teamB[0], teamB[1]]) {
    penalty += (courtCounts[playerIdx]?.[courtIndex] ?? 0) * 1;
  }

  return penalty;
}

function findBestSplitForOneCourt(
  active: number[],
  partnerCounts: Map<string, number>,
  opponentCounts: Map<string, number>,
  courtCounts: number[][],
): CandidateSplit {
  let best: CandidateSplit | null = null;

  for (const [[a0, a1], [b0, b1]] of THREE_PAIRINGS_OF_FOUR) {
    const teamA: [number, number] = [active[a0], active[a1]];
    const teamB: [number, number] = [active[b0], active[b1]];
    const penalty = scoreCourt(
      teamA,
      teamB,
      0,
      partnerCounts,
      opponentCounts,
      courtCounts,
    );
    if (!best || penalty < best.penalty) {
      best = { courts: [{ teamA, teamB }], penalty };
    }
  }

  return best!;
}

function findBestSplitForTwoCourts(
  active: number[],
  partnerCounts: Map<string, number>,
  opponentCounts: Map<string, number>,
  courtCounts: number[][],
): CandidateSplit {
  // Exhaustively evaluate all C(8,4)/2 = 35 ways to split 8 players into two groups of 4,
  // times 3 team pairings per court = 315 unique splits (instant in < 1ms).
  let best: CandidateSplit | null = null;

  // Fix active[0] in group 1 to avoid symmetric duplicate group splits,
  // but test both court assignments (group1->C1, group2->C2 and vice-versa).
  for (let i = 1; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      for (let k = j + 1; k < 8; k++) {
        const g1 = [active[0], active[i], active[j], active[k]];
        const g1Set = new Set([0, i, j, k]);
        const g2: number[] = [];
        for (let idx = 1; idx < 8; idx++) {
          if (!g1Set.has(idx)) g2.push(active[idx]);
        }

        // Best pairing for g1 on court 0 and court 1
        let bestG1C0: { teamA: [number, number]; teamB: [number, number]; penalty: number } | null = null;
        let bestG1C1: { teamA: [number, number]; teamB: [number, number]; penalty: number } | null = null;
        for (const [[a0, a1], [b0, b1]] of THREE_PAIRINGS_OF_FOUR) {
          const teamA: [number, number] = [g1[a0], g1[a1]];
          const teamB: [number, number] = [g1[b0], g1[b1]];
          const p0 = scoreCourt(teamA, teamB, 0, partnerCounts, opponentCounts, courtCounts);
          const p1 = scoreCourt(teamA, teamB, 1, partnerCounts, opponentCounts, courtCounts);
          if (!bestG1C0 || p0 < bestG1C0.penalty) bestG1C0 = { teamA, teamB, penalty: p0 };
          if (!bestG1C1 || p1 < bestG1C1.penalty) bestG1C1 = { teamA, teamB, penalty: p1 };
        }

        let bestG2C0: { teamA: [number, number]; teamB: [number, number]; penalty: number } | null = null;
        let bestG2C1: { teamA: [number, number]; teamB: [number, number]; penalty: number } | null = null;
        for (const [[a0, a1], [b0, b1]] of THREE_PAIRINGS_OF_FOUR) {
          const teamA: [number, number] = [g2[a0], g2[a1]];
          const teamB: [number, number] = [g2[b0], g2[b1]];
          const p0 = scoreCourt(teamA, teamB, 0, partnerCounts, opponentCounts, courtCounts);
          const p1 = scoreCourt(teamA, teamB, 1, partnerCounts, opponentCounts, courtCounts);
          if (!bestG2C0 || p0 < bestG2C0.penalty) bestG2C0 = { teamA, teamB, penalty: p0 };
          if (!bestG2C1 || p1 < bestG2C1.penalty) bestG2C1 = { teamA, teamB, penalty: p1 };
        }

        const totalA = bestG1C0!.penalty + bestG2C1!.penalty;
        if (!best || totalA < best.penalty) {
          best = {
            courts: [
              { teamA: bestG1C0!.teamA, teamB: bestG1C0!.teamB },
              { teamA: bestG2C1!.teamA, teamB: bestG2C1!.teamB },
            ],
            penalty: totalA,
          };
        }

        const totalB = bestG2C0!.penalty + bestG1C1!.penalty;
        if (!best || totalB < best.penalty) {
          best = {
            courts: [
              { teamA: bestG2C0!.teamA, teamB: bestG2C0!.teamB },
              { teamA: bestG1C1!.teamA, teamB: bestG1C1!.teamB },
            ],
            penalty: totalB,
          };
        }
      }
    }
  }

  return best!;
}

function deterministicShuffle(arr: number[], seed: number): number[] {
  const copy = [...arr];
  let s = seed | 0;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    const j = Math.abs(s) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function findBestSplitForManyCourts(
  active: number[],
  courtCount: number,
  partnerCounts: Map<string, number>,
  opponentCounts: Map<string, number>,
  courtCounts: number[][],
  roundSeed: number,
): CandidateSplit {
  let best: CandidateSplit | null = null;
  const attempts = 400;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const order = deterministicShuffle(active, roundSeed * 997 + attempt * 31 + 7);
    const courts: CandidateSplit['courts'] = [];
    let totalPenalty = 0;

    for (let c = 0; c < courtCount; c++) {
      const slice = order.slice(c * 4, c * 4 + 4);
      let bestCourt: { teamA: [number, number]; teamB: [number, number]; penalty: number } | null =
        null;
      for (const [[a0, a1], [b0, b1]] of THREE_PAIRINGS_OF_FOUR) {
        const teamA: [number, number] = [slice[a0], slice[a1]];
        const teamB: [number, number] = [slice[b0], slice[b1]];
        const p = scoreCourt(teamA, teamB, c, partnerCounts, opponentCounts, courtCounts);
        if (!bestCourt || p < bestCourt.penalty) {
          bestCourt = { teamA, teamB, penalty: p };
        }
      }
      courts.push({ teamA: bestCourt!.teamA, teamB: bestCourt!.teamB });
      totalPenalty += bestCourt!.penalty;
    }

    if (!best || totalPenalty < best.penalty) {
      best = { courts, penalty: totalPenalty };
      if (totalPenalty === 0) break;
    }
  }

  return best!;
}

function selectRestingPlayers(
  playerCount: number,
  restingCount: number,
  sitOutCounts: number[],
  lastSitOutRound: number[],
  roundIndex: number,
): Set<number> {
  if (restingCount <= 0) {
    return new Set();
  }

  const indices = Array.from({ length: playerCount }, (_, i) => i);

  // Sort strictly by lowest sit-out count first so nobody sits out twice
  // before everyone has sat out once (maxSitOuts - minSitOuts <= 1).
  // Secondary tie-breakers:
  // 1) Avoid sitting out in back-to-back rounds when possible
  // 2) Prefer players who have gone longest since their last sit-out
  // 3) Rotate starting offset each round so sit-out order feels natural
  indices.sort((a, b) => {
    if (sitOutCounts[a] !== sitOutCounts[b]) {
      return sitOutCounts[a] - sitOutCounts[b];
    }
    const aSatLast = lastSitOutRound[a] === roundIndex - 1 ? 1 : 0;
    const bSatLast = lastSitOutRound[b] === roundIndex - 1 ? 1 : 0;
    if (aSatLast !== bSatLast) {
      return aSatLast - bSatLast;
    }
    if (lastSitOutRound[a] !== lastSitOutRound[b]) {
      return lastSitOutRound[a] - lastSitOutRound[b];
    }
    const aRot = (a + roundIndex * 3) % playerCount;
    const bRot = (b + roundIndex * 3) % playerCount;
    return aRot - bRot;
  });

  return new Set(indices.slice(0, restingCount));
}

export function generateSchedule(players: Player[], config: TournamentConfig): Round[] {
  const playerCount = players.length;
  const maxUsableCourts = Math.floor(playerCount / 4);
  const effectiveCourts = Math.max(1, Math.min(config.courts, maxUsableCourts));
  const activePerRound = effectiveCourts * 4;
  const restingPerRound = Math.max(0, playerCount - activePerRound);
  const useFinale = config.championshipFinale && canUseChampionshipFinale({
    ...config,
    playerCount,
    courts: effectiveCourts,
  });

  const regularRoundsCount = useFinale ? config.rounds - 1 : config.rounds;

  const sitOutCounts = new Array<number>(playerCount).fill(0);
  const lastSitOutRound = new Array<number>(playerCount).fill(-10);
  const partnerCounts = new Map<string, number>();
  const opponentCounts = new Map<string, number>();
  const courtCounts = Array.from({ length: playerCount }, () =>
    new Array<number>(effectiveCourts).fill(0),
  );

  const rounds: Round[] = [];

  for (let r = 0; r < regularRoundsCount; r++) {
    const restingSet = selectRestingPlayers(
      playerCount,
      restingPerRound,
      sitOutCounts,
      lastSitOutRound,
      r,
    );

    const active: number[] = [];
    const restingPlayerIds: string[] = [];

    for (let i = 0; i < playerCount; i++) {
      if (restingSet.has(i)) {
        sitOutCounts[i] += 1;
        lastSitOutRound[i] = r;
        restingPlayerIds.push(players[i].id);
      } else {
        active.push(i);
      }
    }

    let split: CandidateSplit;
    if (effectiveCourts === 1) {
      split = findBestSplitForOneCourt(active, partnerCounts, opponentCounts, courtCounts);
    } else if (effectiveCourts === 2) {
      split = findBestSplitForTwoCourts(active, partnerCounts, opponentCounts, courtCounts);
    } else {
      split = findBestSplitForManyCourts(
        active,
        effectiveCourts,
        partnerCounts,
        opponentCounts,
        courtCounts,
        r + 1,
      );
    }

    const matches: CourtMatch[] = split.courts.map((court, idx) => {
      const [a0, a1] = court.teamA;
      const [b0, b1] = court.teamB;

      incrementPairCount(partnerCounts, a0, a1);
      incrementPairCount(partnerCounts, b0, b1);

      incrementPairCount(opponentCounts, a0, b0);
      incrementPairCount(opponentCounts, a0, b1);
      incrementPairCount(opponentCounts, a1, b0);
      incrementPairCount(opponentCounts, a1, b1);

      courtCounts[a0][idx] += 1;
      courtCounts[a1][idx] += 1;
      courtCounts[b0][idx] += 1;
      courtCounts[b1][idx] += 1;

      return {
        courtNumber: idx + 1,
        teamA: [players[a0].id, players[a1].id],
        teamB: [players[b0].id, players[b1].id],
        scoreA: null,
        scoreB: null,
      };
    });

    rounds.push({
      roundNumber: r + 1,
      matches,
      restingPlayerIds,
    });
  }

  if (useFinale) {
    rounds.push({
      roundNumber: config.rounds,
      matches: [],
      restingPlayerIds: [],
      isFinale: true,
      isPendingFinale: true,
    });
  }

  return rounds;
}

export function generateFinaleRound(
  roundNumber: number,
  standings: PlayerStanding[],
  courts: number,
): Round {
  const effectiveCourts = Math.max(1, Math.min(courts, Math.floor(standings.length / 4)));
  const matches: CourtMatch[] = [];

  for (let c = 0; c < effectiveCourts; c++) {
    const base = c * 4;
    // Championship pairing: 1st & 4th vs 2nd & 3rd on Court 1; 5th & 8th vs 6th & 7th on Court 2, etc.
    const p1 = standings[base].playerId;
    const p2 = standings[base + 1].playerId;
    const p3 = standings[base + 2].playerId;
    const p4 = standings[base + 3].playerId;

    matches.push({
      courtNumber: c + 1,
      teamA: [p1, p4],
      teamB: [p2, p3],
      scoreA: null,
      scoreB: null,
    });
  }

  const restingPlayerIds = standings.slice(effectiveCourts * 4).map((s) => s.playerId);

  return {
    roundNumber,
    matches,
    restingPlayerIds,
    isFinale: true,
    isPendingFinale: false,
  };
}
