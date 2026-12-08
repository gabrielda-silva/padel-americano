import { describe, expect, it } from 'vitest';
import type { Player, PlayerStanding, TournamentConfig } from '../types/tournament';
import {
  canUseChampionshipFinale,
  createDefaultPlayerNames,
  DEFAULT_CONFIG,
  generateFinaleRound,
  generateSchedule,
  parsePlayerNames,
} from './scheduler';

function makePlayers(count: number): Player[] {
  return createDefaultPlayerNames(count).map((name, i) => ({
    id: `p${i + 1}`,
    name,
  }));
}

describe('scheduler', () => {
  it('parses player names from newlines and commas', () => {
    const parsed = parsePlayerNames('Alice, Bob\nCharlie\n  Dave  , , Eve');
    expect(parsed).toEqual(['Alice', 'Bob', 'Charlie', 'Dave', 'Eve']);
  });

  it('generates 8 balanced rounds for 11 players on 2 courts without finale', () => {
    const players = makePlayers(11);
    const config: TournamentConfig = {
      ...DEFAULT_CONFIG,
      championshipFinale: false,
    };

    const rounds = generateSchedule(players, config);
    expect(rounds).toHaveLength(8);

    const sitOuts = new Map<string, number>(players.map((p) => [p.id, 0]));
    const partnerCounts = new Map<string, number>();

    for (const round of rounds) {
      expect(round.matches).toHaveLength(2);
      expect(round.restingPlayerIds).toHaveLength(3);

      // Every player appears exactly once per round (either playing or resting)
      const seen = new Set<string>(round.restingPlayerIds);
      for (const m of round.matches) {
        for (const id of [...m.teamA, ...m.teamB]) {
          expect(seen.has(id)).toBe(false);
          seen.add(id);
        }

        const pairA = [...m.teamA].sort().join(':');
        const pairB = [...m.teamB].sort().join(':');
        partnerCounts.set(pairA, (partnerCounts.get(pairA) ?? 0) + 1);
        partnerCounts.set(pairB, (partnerCounts.get(pairB) ?? 0) + 1);
      }
      expect(seen.size).toBe(11);

      // Track cumulative sit-outs and assert fairness invariant AT EVERY ROUND:
      // nobody sits out twice before everyone sits out once
      for (const id of round.restingPlayerIds) {
        sitOuts.set(id, (sitOuts.get(id) ?? 0) + 1);
      }
      const counts = [...sitOuts.values()];
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }

    // Over 8 rounds: 24 sit-outs across 11 players -> 9 sit out 2x, 2 sit out 3x
    const finalSitOuts = [...sitOuts.values()].sort((a, b) => a - b);
    expect(finalSitOuts).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3]);

    // Check partner rotation quality: with 11 players & 8 rounds (32 partnerships out of 55 possible pairs),
    // there should be zero repeat partners!
    const maxPartnerRepeats = Math.max(...partnerCounts.values());
    expect(maxPartnerRepeats).toBe(1);
  });

  it('creates a pending Round 8 when Championship Finale is enabled', () => {
    const players = makePlayers(11);
    const rounds = generateSchedule(players, { ...DEFAULT_CONFIG, championshipFinale: true });

    expect(rounds).toHaveLength(8);
    expect(rounds.slice(0, 7).every((r) => !r.isFinale && r.matches.length === 2)).toBe(true);
    expect(rounds[7].isFinale).toBe(true);
    expect(rounds[7].isPendingFinale).toBe(true);
    expect(rounds[7].matches).toHaveLength(0);
  });

  it('pairs 1st & 4th vs 2nd & 3rd on Court 1 and 5th & 8th vs 6th & 7th on Court 2 in Finale', () => {
    const standings: PlayerStanding[] = Array.from({ length: 11 }, (_, i) => ({
      rank: i + 1,
      playerId: `p${i + 1}`,
      name: `Player ${i + 1}`,
      totalPoints: 100 - i * 5,
      pointsAgainst: 50,
      pointDiff: 50 - i * 5,
      gamesPlayed: 5,
      sitOuts: 2,
      avgPoints: (100 - i * 5) / 5,
    }));

    const finale = generateFinaleRound(8, standings, 2);
    expect(finale.roundNumber).toBe(8);
    expect(finale.isFinale).toBe(true);
    expect(finale.isPendingFinale).toBe(false);
    expect(finale.matches).toHaveLength(2);

    // Court 1: 1st & 4th vs 2nd & 3rd
    expect(finale.matches[0].teamA).toEqual(['p1', 'p4']);
    expect(finale.matches[0].teamB).toEqual(['p2', 'p3']);

    // Court 2: 5th & 8th vs 6th & 7th
    expect(finale.matches[1].teamA).toEqual(['p5', 'p8']);
    expect(finale.matches[1].teamB).toEqual(['p6', 'p7']);

    // Resting: 9th, 10th, 11th
    expect(finale.restingPlayerIds).toEqual(['p9', 'p10', 'p11']);
  });

  it('auto-disables Championship Finale when fewer than 8 players or fewer than 2 courts', () => {
    expect(
      canUseChampionshipFinale({ ...DEFAULT_CONFIG, playerCount: 7, courts: 2, rounds: 8 }),
    ).toBe(false);
    expect(
      canUseChampionshipFinale({ ...DEFAULT_CONFIG, playerCount: 11, courts: 1, rounds: 8 }),
    ).toBe(false);
    expect(
      canUseChampionshipFinale({ ...DEFAULT_CONFIG, playerCount: 8, courts: 2, rounds: 2 }),
    ).toBe(true);
  });
});
