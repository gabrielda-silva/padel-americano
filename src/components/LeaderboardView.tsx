import { useState } from 'react';
import type { PlayerStanding } from '../types/tournament';
import { formatPoints, formatStandingsForShare } from '../utils/leaderboard';

interface LeaderboardViewProps {
  standings: PlayerStanding[];
  completedRounds: number;
  totalRounds: number;
}

export function LeaderboardView({
  standings,
  completedRounds,
  totalRounds,
}: LeaderboardViewProps) {
  const [copied, setCopied] = useState(false);
  const [fallbackText, setFallbackText] = useState<string | null>(null);

  const handleShare = async () => {
    const text = formatStandingsForShare(standings, completedRounds, totalRounds);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
        return;
      }
    } catch {
      // Fall through to manual copy modal
    }
    setFallbackText(text);
  };

  return (
    <div className="leaderboard-view">
      <div className="section-heading-row">
        <div>
          <h2>Live Leaderboard</h2>
          <span className="section-hint">
            Ranked by Avg Pts/Game • {completedRounds}/{totalRounds} rounds scored
          </span>
        </div>
        <button type="button" className="btn-share" onClick={handleShare}>
          {copied ? '✓ Copied!' : '📋 Share'}
        </button>
      </div>

      <section className="card leaderboard-card">
        <div className="table-scroll">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th className="col-rank">#</th>
                <th className="col-name">Player</th>
                <th className="col-num col-avg">Avg</th>
                <th className="col-num">Pts</th>
                <th className="col-num">GP</th>
                <th className="col-num">Rest</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.playerId} className={row.rank <= 3 ? `rank-top-${row.rank}` : ''}>
                  <td className="col-rank">
                    {row.rank === 1
                      ? '🥇'
                      : row.rank === 2
                        ? '🥈'
                        : row.rank === 3
                          ? '🥉'
                          : row.rank}
                  </td>
                  <td className="col-name">
                    <span className="player-name-cell">{row.name}</span>
                  </td>
                  <td className="col-num col-avg">{row.avgPoints.toFixed(2)}</td>
                  <td className="col-num">{formatPoints(row.totalPoints)}</td>
                  <td className="col-num">{row.gamesPlayed}</td>
                  <td className="col-num">{row.sitOuts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="leaderboard-footnote">
          Games cut short by the timer are scaled so the higher score counts as 16. Tie-breakers: Total Points → Point Differential → Name.
        </p>
      </section>

      {fallbackText && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Copy Standings">
          <div className="modal-card">
            <h3>Copy Standings</h3>
            <p className="field-hint">
              Select and copy the text below to paste into WhatsApp or Slack:
            </p>
            <textarea
              className="players-textarea"
              rows={10}
              readOnly
              value={fallbackText}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className="btn-primary"
              onClick={() => setFallbackText(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
