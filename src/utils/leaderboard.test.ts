import { describe, expect, it } from 'vitest';
import type { Player, Round } from '../types/tournament';
import { calculateStandings, formatStandingsForShare } from './leaderboard';

describe('leaderboard', () => {
  const players: Player[] = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Ben' },
    { id: 'p3', name: 'Carlos' },
    { id: 'p4', name: 'Dana' },
    { id: 'p5', name: 'Eli' },
  ];

  it('ranks by Average Points Per Game Played rather than raw Total Points', () => {
    const rounds: Round[] = [
      {
        roundNumber: 1,
        matches: [
          {
            courtNumber: 1,
            teamA: ['p1', 'p2'],
            teamB: ['p3', 'p4'],
            scoreA: 12,
            scoreB: 8,
          },
        ],
        restingPlayerIds: ['p5'],
      },
      {
        roundNumber: 2,
        matches: [
          {
            courtNumber: 1,
            teamA: ['p5', 'p3'],
            teamB: ['p1', 'p4'],
            scoreA: 15,
            scoreB: 5,
          },
        ],
        restingPlayerIds: ['p2'],
      },
    ];

    const standings = calculateStandings(players, rounds);

    // Eli played 1 game and scored 15 -> avg 15.00 (Rank 1)
    // Ben played 1 game and scored 12 -> avg 12.00 (Rank 2)
    // Carlos played 2 games and scored 8 + 15 = 23 -> avg 11.50 (Rank 3, even though highest total pts!)
    // Ana played 2 games and scored 12 + 5 = 17 -> avg 8.50 (Rank 4)
    // Dana played 2 games and scored 8 + 5 = 13 -> avg 6.50 (Rank 5)
    expect(standings.map((s) => s.name)).toEqual(['Eli', 'Ben', 'Carlos', 'Ana', 'Dana']);
    expect(standings[0].avgPoints).toBe(15);
    expect(standings[0].sitOuts).toBe(1);
    expect(standings[2].totalPoints).toBe(23);
    expect(standings[2].gamesPlayed).toBe(2);
    expect(standings[2].avgPoints).toBe(11.5);
  });

  it('formats a clean WhatsApp/Slack standings summary', () => {
    const standings = calculateStandings(players, []);
    const text = formatStandingsForShare(standings, 0, 8);
    expect(text).toContain('Padel Americano Standings (After 0/8 Rounds)');
    expect(text).toContain('🥇 Ana — 0.00 avg');
    expect(text).toContain('4. Dana — 0.00 avg');
  });
});
