export const TARGET_SCORE = 16;

export interface MatchPoints {
  teamA: number;
  teamB: number;
}

function isValidTeamScore(score: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= TARGET_SCORE;
}

/** First to 16, no deuce. Both teams can't reach 16, and any score above 16 is invalid. */
export function isValidMatchScore(scoreA: number, scoreB: number): boolean {
  return (
    isValidTeamScore(scoreA) &&
    isValidTeamScore(scoreB) &&
    !(scoreA === TARGET_SCORE && scoreB === TARGET_SCORE)
  );
}

/**
 * Scales a game so its highest score counts as TARGET_SCORE, so games cut short by the
 * timer compare fairly with full games. A 0-0 game stays 0-0.
 */
export function normalizeMatchScores(scoreA: number, scoreB: number): MatchPoints {
  const highestScore = Math.max(scoreA, scoreB);
  if (highestScore <= 0) {
    return { teamA: 0, teamB: 0 };
  }
  const scaleFactor = TARGET_SCORE / highestScore;
  return { teamA: scoreA * scaleFactor, teamB: scoreB * scaleFactor };
}
