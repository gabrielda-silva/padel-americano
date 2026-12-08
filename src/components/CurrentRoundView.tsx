import type { Player, Round } from '../types/tournament';
import { isMatchScored, isRoundScored } from '../utils/leaderboard';

interface CurrentRoundViewProps {
  rounds: Round[];
  currentRoundIndex: number;
  playersById: Map<string, Player>;
  onSelectRound: (index: number) => void;
  onUpdateScore: (
    roundIndex: number,
    courtIndex: number,
    team: 'A' | 'B',
    score: number | null,
  ) => void;
  onGenerateFinale: () => void;
  onNextRound: () => void;
}

interface ScoreStepperProps {
  label: string;
  value: number | null;
  onChange: (next: number | null) => void;
}

function ScoreStepper({ label, value, onChange }: ScoreStepperProps) {
  const numeric = value ?? 0;

  return (
    <div className="score-stepper">
      <button
        type="button"
        className="btn-score-step"
        onClick={() => onChange(Math.max(0, numeric - 1))}
        aria-label={`Decrease score for ${label}`}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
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
            onChange(Math.max(0, Math.min(99, parsed)));
          }
        }}
      />
      <button
        type="button"
        className="btn-score-step btn-score-plus"
        onClick={() => onChange(Math.min(99, value === null ? 1 : numeric + 1))}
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
  playersById,
  onSelectRound,
  onUpdateScore,
  onGenerateFinale,
  onNextRound,
}: CurrentRoundViewProps) {
  const round = rounds[currentRoundIndex];
  if (!round) return null;

  const getName = (id: string) => playersById.get(id)?.name ?? id;
  const roundComplete = isRoundScored(round);
  const isLastRound = currentRoundIndex === rounds.length - 1;
  const allPreviousRoundsScored = rounds
    .slice(0, currentRoundIndex)
    .every((r) => isRoundScored(r));

  return (
    <div className="round-view">
      <div className="round-nav-bar">
        <button
          type="button"
          className="btn-round-arrow"
          disabled={currentRoundIndex === 0}
          onClick={() => onSelectRound(currentRoundIndex - 1)}
          aria-label="Previous round"
        >
          ←
        </button>

        <div className="round-nav-title">
          <span className="round-badge">
            {round.isFinale ? '🏆 FINALE' : `ROUND ${round.roundNumber} OF ${rounds.length}`}
          </span>
          <span className={`round-status ${roundComplete ? 'status-done' : 'status-open'}`}>
            {round.isPendingFinale
              ? 'Awaiting Standings'
              : roundComplete
                ? '✓ Scores Saved'
                : 'Enter Scores'}
          </span>
        </div>

        <button
          type="button"
          className="btn-round-arrow"
          disabled={isLastRound}
          onClick={() => onSelectRound(currentRoundIndex + 1)}
          aria-label="Next round"
        >
          →
        </button>
      </div>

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
          {!allPreviousRoundsScored && (
            <div className="info-note">
              Tip: Finish entering scores for Rounds 1–{round.roundNumber - 1} first for accurate
              seeding (you can still generate now if needed).
            </div>
          )}
          <button type="button" className="btn-primary" onClick={onGenerateFinale}>
            Generate Finale Matchups
          </button>
        </section>
      ) : (
        <>
          {round.isFinale && (
            <div className="finale-banner">
              <span>🏆 Championship Finale seeded from live standings</span>
              <button type="button" className="btn-reseed" onClick={onGenerateFinale}>
                Re-seed
              </button>
            </div>
          )}

          <div className="courts-list">
            {round.matches.map((match, courtIdx) => {
              const scored = isMatchScored(match.scoreA, match.scoreB);
              const teamAWins = scored && match.scoreA! > match.scoreB!;
              const teamBWins = scored && match.scoreB! > match.scoreA!;

              return (
                <section
                  key={match.courtNumber}
                  className={`court-card ${scored ? 'court-card-scored' : ''}`}
                >
                  <div className="court-header">
                    <span className="court-title">
                      {round.isFinale && match.courtNumber === 1
                        ? '🏆 COURT 1 — CHAMPIONSHIP'
                        : `COURT ${match.courtNumber}`}
                    </span>
                    <span className="court-pill">{scored ? 'Scored' : 'In Play'}</span>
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
                        onChange={(val) => onUpdateScore(currentRoundIndex, courtIdx, 'A', val)}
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
                        onChange={(val) => onUpdateScore(currentRoundIndex, courtIdx, 'B', val)}
                      />
                    </div>
                  </div>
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

          {!isLastRound && (
            <button
              type="button"
              className={`btn-next-round ${roundComplete ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onNextRound}
            >
              {roundComplete
                ? `Advance to Round ${round.roundNumber + 1} →`
                : `Go to Round ${round.roundNumber + 1} →`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
