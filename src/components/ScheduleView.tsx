import type { Player, Round } from '../types/tournament';
import { isMatchScored, isRoundComplete } from '../utils/leaderboard';
import { TARGET_SCORE } from '../utils/scoring';

interface ScheduleViewProps {
  rounds: Round[];
  currentRoundIndex: number;
  playersById: Map<string, Player>;
  onSelectRound: (index: number) => void;
}

export function ScheduleView({
  rounds,
  currentRoundIndex,
  playersById,
  onSelectRound,
}: ScheduleViewProps) {
  const getName = (id: string) => playersById.get(id)?.name ?? id;

  return (
    <div className="schedule-view">
      <div className="section-heading-row">
        <h2>Full Schedule</h2>
        <span className="section-hint">Tap a played round to correct its scores</span>
      </div>

      <div className="schedule-list">
        {rounds.map((round, idx) => {
          const complete = isRoundComplete(round);
          const isCurrent = idx === currentRoundIndex;
          const isUpcoming = idx > currentRoundIndex;

          return (
            <button
              key={round.roundNumber}
              type="button"
              disabled={isUpcoming}
              className={`schedule-card ${isCurrent ? 'schedule-card-current' : ''} ${
                complete ? 'schedule-card-complete' : ''
              }`}
              onClick={() => onSelectRound(idx)}
            >
              <div className="schedule-card-header">
                <span className="schedule-round-label">
                  {round.isFinale ? `🏆 Round ${round.roundNumber} — Finale` : `Round ${round.roundNumber}`}
                </span>
                <span className={`schedule-badge ${complete ? 'badge-done' : isCurrent ? 'badge-live' : ''}`}>
                  {round.isPendingFinale
                    ? 'Pending Standings'
                    : complete
                      ? '✓ Scored'
                      : isCurrent
                        ? round.isClosed
                          ? 'Enter Scores'
                          : 'In Play'
                        : 'Upcoming'}
                </span>
              </div>

              {round.isPendingFinale ? (
                <p className="schedule-pending-text">
                  1st &amp; 4th vs 2nd &amp; 3rd (Court 1) • 5th &amp; 8th vs 6th &amp; 7th (Court 2)
                </p>
              ) : (
                <div className="schedule-matches">
                  {round.matches.map((match) => {
                    const scored = isMatchScored(match.scoreA, match.scoreB);
                    const timedOut =
                      scored && Math.max(match.scoreA!, match.scoreB!) < TARGET_SCORE;
                    return (
                      <div key={match.courtNumber} className="schedule-match-row">
                        <span className="schedule-court-tag">C{match.courtNumber}</span>
                        <span className="schedule-teams">
                          <strong>
                            {getName(match.teamA[0])} &amp; {getName(match.teamA[1])}
                          </strong>
                          <span className="schedule-vs">vs</span>
                          <strong>
                            {getName(match.teamB[0])} &amp; {getName(match.teamB[1])}
                          </strong>
                        </span>
                        <span className="schedule-score">
                          {scored ? `${match.scoreA} – ${match.scoreB}` : '—'}
                          {timedOut && <span className="schedule-timeout" title="Cut short by timer"> ⏱</span>}
                        </span>
                      </div>
                    );
                  })}

                  {round.restingPlayerIds.length > 0 && (
                    <div className="schedule-resting">
                      🥤 Rest: {round.restingPlayerIds.map(getName).join(', ')}
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
