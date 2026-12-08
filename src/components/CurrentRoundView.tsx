import type { Player, Round } from '../types/tournament';
import { isMatchScored, isRoundComplete } from '../utils/leaderboard';
import { isValidMatchScore, TARGET_SCORE } from '../utils/scoring';

interface CurrentRoundViewProps {
  rounds: Round[];
  currentRoundIndex: number;
  viewingRoundIndex: number;
  playersById: Map<string, Player>;
  onViewRound: (index: number) => void;
  onUpdateScore: (
    roundIndex: number,
    courtIndex: number,
    team: 'A' | 'B',
    score: number | null,
  ) => void;
  onGenerateFinale: () => void;
  onEndRound: () => void;
  onNextRound: () => void;
}

interface ScoreStepperProps {
  label: string;
  value: number | null;
  disabled: boolean;
  onChange: (next: number | null) => void;
}

function ScoreStepper({ label, value, disabled, onChange }: ScoreStepperProps) {
  const numeric = value ?? 0;

  return (
    <div className={`score-stepper ${disabled ? 'is-disabled' : ''}`}>
      <button
        type="button"
        className="btn-score-step"
        disabled={disabled}
        onClick={() => onChange(Math.max(0, numeric - 1))}
        aria-label={`Decrease score for ${label}`}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={TARGET_SCORE}
        disabled={disabled}
        className="score-input"
        aria-label={`Score for ${label}`}
        placeholder="0"
        value={value === null ? '' : value}
        onChange={(e) => {
          const raw = e.target.value.trim();
          if (raw === '') {
            onChange(null);
            return;
          }
          const parsed = parseInt(raw, 10);
          if (!Number.isNaN(parsed)) {
            onChange(Math.max(0, Math.min(TARGET_SCORE, parsed)));
          }
        }}
      />
      <button
        type="button"
        className="btn-score-step btn-score-plus"
        disabled={disabled}
        onClick={() => onChange(Math.min(TARGET_SCORE, value === null ? 1 : numeric + 1))}
        aria-label={`Increase score for ${label}`}
      >
        +
      </button>
    </div>
  );
}

export function CurrentRoundView({
  rounds,
  currentRoundIndex,
  viewingRoundIndex,
  playersById,
  onViewRound,
  onUpdateScore,
  onGenerateFinale,
  onEndRound,
  onNextRound,
}: CurrentRoundViewProps) {
  const round = rounds[viewingRoundIndex];
  if (!round) return null;

  const getName = (id: string) => playersById.get(id)?.name ?? id;
  const isPlayingRound = viewingRoundIndex === currentRoundIndex;
  const isLastRound = viewingRoundIndex === rounds.length - 1;
  const roundComplete = isRoundComplete(round);
  const scoresUnlocked = round.isClosed === true && !round.isPendingFinale;
  const canEndRound = isPlayingRound && !round.isClosed && !round.isPendingFinale;
  const canAdvance = isPlayingRound && roundComplete && !isLastRound;
  const canViewNext = viewingRoundIndex < currentRoundIndex;
  const isTournamentComplete = isPlayingRound && isLastRound && roundComplete;

  const statusText = round.isPendingFinale
    ? 'Awaiting Standings'
    : !round.isClosed
      ? 'In Play'
      : roundComplete
        ? '✓ Scores Saved'
        : 'Enter Scores';

  return (
    <div className="round-view">
      <div className="round-nav-bar">
        <button
          type="button"
          className="btn-round-arrow"
          disabled={viewingRoundIndex === 0}
          onClick={() => onViewRound(viewingRoundIndex - 1)}
          aria-label="Previous round"
        >
          ←
        </button>

        <div className="round-nav-title">
          <span className="round-badge">
            {round.isFinale ? '🏆 FINALE' : `ROUND ${round.roundNumber} OF ${rounds.length}`}
          </span>
          <span className={`round-status ${roundComplete ? 'status-done' : 'status-open'}`}>
            {statusText}
          </span>
        </div>

        <button
          type="button"
          className="btn-round-arrow"
          disabled={!canViewNext}
          onClick={() => onViewRound(viewingRoundIndex + 1)}
          aria-label="Next round"
        >
          →
        </button>
      </div>

      {!isPlayingRound && (
        <div className="info-note">
          Viewing a past round. You can correct its scores here.
        </div>
      )}

      {round.isPendingFinale ? (
        <section className="card finale-card">
          <div className="finale-icon">🏆</div>
          <h2>Championship Finale (Round {round.roundNumber})</h2>
          <p className="finale-desc">
            Seeds courts directly from the live leaderboard:
            <br />
            <strong>Court 1:</strong> 1st &amp; 4th vs 2nd &amp; 3rd
            <br />
            <strong>Court 2:</strong> 5th &amp; 8th vs 6th &amp; 7th
          </p>
          <button type="button" className="btn-primary" onClick={onGenerateFinale}>
            Generate Finale Matchups
          </button>
        </section>
      ) : (
        <>
          {round.isFinale && (
            <div className="finale-banner">
              <span>🏆 Championship Finale seeded from live standings</span>
              {!round.isClosed && (
                <button type="button" className="btn-reseed" onClick={onGenerateFinale}>
                  Re-seed
                </button>
              )}
            </div>
          )}

          {!scoresUnlocked && (
            <p className="round-hint">
              Scores unlock when the timer hits 00:00 or you tap End Round.
            </p>
          )}

          <div className="courts-list">
            {round.matches.map((match, courtIdx) => {
              const scored = isMatchScored(match.scoreA, match.scoreB);
              const scoreError =
                scored && !isValidMatchScore(match.scoreA!, match.scoreB!);
              const partiallyScored = !scored && (match.scoreA !== null || match.scoreB !== null);
              const teamAWins = scored && match.scoreA! > match.scoreB!;
              const teamBWins = scored && match.scoreB! > match.scoreA!;

              return (
                <section
                  key={match.courtNumber}
                  className={`court-card ${scored && !scoreError ? 'court-card-scored' : ''}`}
                >
                  <div className="court-header">
                    <span className="court-title">
                      {round.isFinale && match.courtNumber === 1
                        ? '🏆 COURT 1 — CHAMPIONSHIP'
                        : `COURT ${match.courtNumber}`}
                    </span>
                    <span className="court-pill">
                      {scored ? 'Scored' : scoresUnlocked ? 'Enter Score' : 'In Play'}
                    </span>
                  </div>

                  <div className="matchup-body">
                    <div className={`team-row ${teamAWins ? 'team-winner' : ''}`}>
                      <div className="team-names">
                        <span className="team-tag">TEAM A</span>
                        <div className="player-pair">
                          <span>{getName(match.teamA[0])}</span>
                          <span className="amp">&amp;</span>
                          <span>{getName(match.teamA[1])}</span>
                        </div>
                      </div>
                      <ScoreStepper
                        label={`Court ${match.courtNumber} Team A`}
                        value={match.scoreA}
                        disabled={!scoresUnlocked}
                        onChange={(val) => onUpdateScore(viewingRoundIndex, courtIdx, 'A', val)}
                      />
                    </div>

                    <div className="vs-divider">
                      <span>VS</span>
                    </div>

                    <div className={`team-row ${teamBWins ? 'team-winner' : ''}`}>
                      <div className="team-names">
                        <span className="team-tag">TEAM B</span>
                        <div className="player-pair">
                          <span>{getName(match.teamB[0])}</span>
                          <span className="amp">&amp;</span>
                          <span>{getName(match.teamB[1])}</span>
                        </div>
                      </div>
                      <ScoreStepper
                        label={`Court ${match.courtNumber} Team B`}
                        value={match.scoreB}
                        disabled={!scoresUnlocked}
                        onChange={(val) => onUpdateScore(viewingRoundIndex, courtIdx, 'B', val)}
                      />
                    </div>
                  </div>

                  {scoreError && (
                    <div className="score-warning" role="alert">
                      Both teams can&apos;t reach {TARGET_SCORE}. One team must be {TARGET_SCORE}, and the other below {TARGET_SCORE}.
                    </div>
                  )}
                  {partiallyScored && (
                    <div className="score-hint">Enter both scores to finish this court.</div>
                  )}
                </section>
              );
            })}
          </div>

          {round.restingPlayerIds.length > 0 && (
            <section className="resting-card">
              <div className="resting-header">🥤 Resting / Drinks</div>
              <div className="resting-chips">
                {round.restingPlayerIds.map((id) => (
                  <span key={id} className="resting-chip">
                    {getName(id)}
                  </span>
                ))}
              </div>
            </section>
          )}

          {canEndRound && (
            <button type="button" className="btn-end-round" onClick={onEndRound}>
              ⏹ End Round &amp; Enter Scores
            </button>
          )}

          {isPlayingRound && !isLastRound && (
            <button
              type="button"
              className={`btn-next-round ${canAdvance ? 'btn-primary' : 'btn-secondary'}`}
              disabled={!canAdvance}
              onClick={onNextRound}
            >
              {canAdvance
                ? `Advance to Round ${round.roundNumber + 1} →`
                : 'Enter all scores to advance'}
            </button>
          )}

          {isTournamentComplete && (
            <div className="info-note">
              Tournament complete. Check the Leaderboard and share the final standings.
            </div>
          )}
        </>
      )}
    </div>
  );
}
