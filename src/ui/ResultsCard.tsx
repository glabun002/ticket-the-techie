import { hoodById } from '../game/constants';
import type { RoundResult } from '../game/types';

interface Props {
  result: RoundResult;
  /** Personal best before this round. */
  best: number;
  onAgain: () => void;
  onMenu: () => void;
}

function rankFor(score: number) {
  if (score >= 9000) return 'Scourge of Sand Hill Road';
  if (score >= 6000) return 'Citation Machine';
  if (score >= 3500) return 'Curb Enforcer';
  if (score >= 1500) return 'Meter Reader';
  return 'Trainee, Day One';
}

export function ResultsCard({ result, best, onAgain, onMenu }: Props) {
  const accuracy = result.tosses ? Math.round((result.hits / result.tosses) * 100) : 0;
  const isBest = result.score > best;
  return (
    <div className="overlay">
      <div className="card results">
        <p className="eyebrow">
          Shift over · {hoodById(result.hood).name} · {result.initials}
        </p>
        <p className="score">{result.score.toLocaleString()}</p>
        <p className="rank">
          {rankFor(result.score)}
          <span className={isBest ? 'best new' : 'best'}>
            {isBest && result.score > 0 ? 'New personal best!' : `Your best ${Math.max(best, result.score).toLocaleString()}`}
          </span>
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
            <dt>Best streak</dt>
            <dd>{result.bestStreak}</dd>
          </div>
          <div>
            <dt>Tow trucks</dt>
            <dd>{result.tows}</dd>
          </div>
        </dl>

        {result.muniHits > 0 && (
          <p className="shame">
            You ticketed Muni {result.muniHits === 1 ? 'once' : `${result.muniHits} times`}. The 38 Geary
            remembers.
          </p>
        )}

        <button className="go" type="button" onClick={onAgain}>
          Play again
        </button>
        <button className="link" type="button" onClick={onMenu}>
          Change initials or beat
        </button>
      </div>
    </div>
  );
}
