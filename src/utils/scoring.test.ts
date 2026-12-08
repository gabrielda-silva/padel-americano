import { describe, expect, it } from 'vitest';
import { isValidMatchScore, normalizeMatchScores } from './scoring';

describe('isValidMatchScore', () => {
  it.each([
    [16, 0],
    [16, 15],
    [3, 16],
    [14, 11],
    [0, 0],
  ])('accepts %i-%i', (scoreA, scoreB) => {
    expect(isValidMatchScore(scoreA, scoreB)).toBe(true);
  });

  it.each([
    [16, 16],
    [17, 3],
    [-1, 2],
    [4.5, 1],
  ])('rejects %s-%s', (scoreA, scoreB) => {
    expect(isValidMatchScore(scoreA, scoreB)).toBe(false);
  });
});

describe('normalizeMatchScores', () => {
  it('leaves a completed first-to-16 game unchanged', () => {
    expect(normalizeMatchScores(16, 4)).toEqual({ teamA: 16, teamB: 4 });
  });

  it('scales a timed-out 14-11 game so the leader is worth 16', () => {
    const result = normalizeMatchScores(14, 11);
    expect(result.teamA).toBe(16);
    expect(result.teamB).toBeCloseTo((11 * 16) / 14, 10);
  });

  it('scales the team on the right side the same way', () => {
    expect(normalizeMatchScores(8, 4)).toEqual({ teamA: 16, teamB: 8 });
  });

  it('keeps a 0-0 game at zero for both teams', () => {
    expect(normalizeMatchScores(0, 0)).toEqual({ teamA: 0, teamB: 0 });
  });
});
