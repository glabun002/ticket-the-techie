import { hoodById } from '../game/constants';
import type { RoundResult } from '../game/types';

interface Props {
  result: RoundResult;
  /** Personal best before this round (Solo only). */
  best: number;
  /** Whether the score reached the shared leaderboard. */
  saved: 'saving' | 'saved' | 'local';
  onAgain: () => void;
  onMenu: () => void;
  menuLabel: string;
  /** Download the "SFMTA Violation Citation" receipt for this round. */
  onCitation?: () => void;
}

function rankFor(score: number) {
  if (score >= 16000) return 'Scourge of Sand Hill Road';
  if (score >= 10000) return 'Citation Machine';
  if (score >= 5000) return 'Curb Enforcer';
  if (score >= 2000) return 'Meter Reader';
  return 'Trainee, Day One';
}

export function ResultsCard({ result, best, saved, onAgain, onMenu, menuLabel, onCitation }: Props) {
  const party = result.mode === 'party';
  const accuracy = result.tosses ? Math.round((result.hits / result.tosses) * 100) : 0;
  const isBest = !party && result.score > best && result.score > 0;
  const ranked = [...result.players].sort((a, b) => b.score - a.score);

  return (
    <div className="card results">
      <p className="eyebrow">
        Shift over · {hoodById(result.hood).name} · {party ? 'Party' : result.initials}
      </p>
      <p className="score">{result.score.toLocaleString()}</p>
      <p className="rank">
        {party ? 'Team total' : rankFor(result.score)}
        {!party && (
          <span className={isBest ? 'best new' : 'best'}>
            {isBest ? 'New personal best!' : `Your best ${Math.max(best, result.score).toLocaleString()}`}
          </span>
        )}
      </p>

      <dl className="stats">
        <div>
          <dt>Citations</dt>
          <dd>{result.hits}</dd>
        </div>
        <div>
          <dt>Accuracy</dt>
          <dd>{accuracy}%</dd>
        </div>
        <div>
          <dt>{party ? 'Officers' : 'Best streak'}</dt>
          <dd>{party ? result.players.length : result.bestStreak}</dd>
        </div>
        <div>
          <dt>Tow trucks</dt>
          <dd>{result.tows}</dd>
        </div>
      </dl>

      {party && (
        <ol className="podium">
          {ranked.map((p, i) => (
            <li key={p.id}>
              <span>{i + 1}</span>
              <span className="who" style={{ color: p.color }}>
                {p.initials}
              </span>
              <span className="detail">
                {p.hits} citations · streak {p.bestStreak}
              </span>
              <span className="pts">{p.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}

      {result.muniHits > 0 && (
        <p className="shame">
          {party ? 'Someone' : 'You'} ticketed Muni {result.muniHits === 1 ? 'once' : `${result.muniHits} times`}.
          The 38 Geary remembers.
        </p>
      )}

      <button className="go" type="button" onClick={onAgain}>
        Play again
      </button>
      {onCitation && (
        <button className="ghost wide" type="button" onClick={onCitation}>
          Download citation (PNG)
        </button>
      )}
      <button className="link" type="button" onClick={onMenu}>
        {menuLabel}
      </button>
      <p className={`submit-note ${saved}`}>
        {saved === 'saved'
          ? 'Posted to the city leaderboard'
          : saved === 'saving'
            ? 'Posting to the leaderboard...'
            : 'Not posted: score kept on this device'}
      </p>
    </div>
  );
}
