import { describe, expect, it } from 'vitest';
import type { Player, Round } from '../types/tournament';
import { calculateStandings, formatStandingsForShare, isRoundComplete } from './leaderboard';

describe('leaderboard', () => {
  const players: Player[] = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Ben' },
    { id: 'p3', name: 'Carlos' },
    { id: 'p4', name: 'Dana' },
    { id: 'p5', name: 'Eli' },
  ];

  it('ranks by normalised average points per game, not raw total points', () => {
    const rounds: Round[] = [
      {
        roundNumber: 1,
        isClosed: true,
        matches: [
          { courtNumber: 1, teamA: ['p1', 'p2'], teamB: ['p3', 'p4'], scoreA: 12, scoreB: 8 },
        ],
        restingPlayerIds: ['p5'],
      },
      {
        roundNumber: 2,
        isClosed: true,
        matches: [
          { courtNumber: 1, teamA: ['p5', 'p3'], teamB: ['p1', 'p4'], scoreA: 15, scoreB: 5 },
        ],
        restingPlayerIds: ['p2'],
      },
    ];

    const standings = calculateStandings(players, rounds);

    // Normalised: R1 12-8 -> 16-10.67, R2 15-5 -> 16-5.33
    // Eli 16 (1 game), Ben 16 (1 game), Carlos 13.33 (80/3 pts over 2), Ana 10.67, Dana 8
    expect(standings.map((s) => s.name)).toEqual(['Eli', 'Ben', 'Carlos', 'Ana', 'Dana']);
    expect(standings[0].avgPoints).toBeCloseTo(16, 10);
    expect(standings[0].sitOuts).toBe(1);
    expect(standings[2].gamesPlayed).toBe(2);
    expect(standings[2].totalPoints).toBeCloseTo(80 / 3, 10);
    expect(standings[2].avgPoints).toBeCloseTo(40 / 3, 10);
  });

  it('does not count sit-outs for rounds that are not complete yet', () => {
    const rounds: Round[] = [
      {
        roundNumber: 1,
        isClosed: false,
        matches: [
          { courtNumber: 1, teamA: ['p1', 'p2'], teamB: ['p3', 'p4'], scoreA: 16, scoreB: 4 },
        ],
        restingPlayerIds: ['p5'],
      },
    ];

    const standings = calculateStandings(players, rounds);
    expect(standings.find((s) => s.name === 'Eli')?.sitOuts).toBe(0);
    expect(standings.find((s) => s.name === 'Ana')?.gamesPlayed).toBe(1);
  });

  it('treats a round as complete only when closed and fully scored', () => {
    const scoredMatch = {
      courtNumber: 1,
      teamA: ['p1', 'p2'] as [string, string],
      teamB: ['p3', 'p4'] as [string, string],
      scoreA: 16,
      scoreB: 4,
    };
    const unscoredMatch = { ...scoredMatch, courtNumber: 2, scoreA: null, scoreB: null };

    expect(isRoundComplete({ roundNumber: 1, matches: [scoredMatch], restingPlayerIds: [], isClosed: true })).toBe(true);
    expect(isRoundComplete({ roundNumber: 1, matches: [scoredMatch], restingPlayerIds: [] })).toBe(false);
    expect(
      isRoundComplete({ roundNumber: 1, matches: [scoredMatch, unscoredMatch], restingPlayerIds: [], isClosed: true }),
    ).toBe(false);
  });

  it('formats a clean WhatsApp/Slack standings summary', () => {
    const standings = calculateStandings(players, []);
    const text = formatStandingsForShare(standings, 0, 8);
    expect(text).toContain('Padel Americano Standings (After 0/8 Rounds)');
    expect(text).toContain('🥇 Ana — 0.00 avg');
    expect(text).toContain('4. Dana — 0.00 avg');
  });
});
