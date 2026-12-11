import { HOODS } from '../game/constants';
import type { HoodId } from '../game/types';
import { cleanInitials } from './storage';

interface Props {
  initials: string;
  hood: HoodId;
  best: number;
  onInitials: (value: string) => void;
  onHood: (hood: HoodId) => void;
  onStart: () => void;
  onBoard: () => void;
  /** Omitted when Supabase is not configured: party mode needs Realtime. */
  onParty?: () => void;
}

export function StartCard({ initials, hood, best, onInitials, onHood, onStart, onBoard, onParty }: Props) {
  const ready = initials.length === 3;
  return (
    <div className="overlay">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onStart();
        }}
      >
        <p className="eyebrow">SFMTA · Swing shift</p>
        <h1 className="title">
          Ticket the <span>Techie</span>
        </h1>
        <p className="lede">45 seconds. Flick citations onto double-parked tech. Leave Muni alone.</p>

        <div className="row">
          <label className="field initials-field">
            <span className="field-label">Initials</span>
            <input
              className="initials"
              value={initials}
              onChange={(e) => onInitials(cleanInitials(e.target.value))}
              maxLength={3}
              placeholder="AAA"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Three-letter initials"
            />
          </label>
          <fieldset className="field hood-field">
            <legend className="field-label">Beat</legend>
            <div className="hoods">
              {HOODS.map((h) => (
                <button
                  type="button"
                  key={h.id}
                  className={h.id === hood ? 'chip on' : 'chip'}
                  aria-pressed={h.id === hood}
                  onClick={() => onHood(h.id)}
                >
                  {h.name}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <button className="go" type="submit" disabled={!ready}>
          {ready ? 'Start shift' : 'Enter 3 initials'}
        </button>
        <div className="secondary">
          <button className="ghost" type="button" onClick={onParty} disabled={!onParty}>
            Host Party Mode
          </button>
          <button className="ghost" type="button" onClick={onBoard}>
            Leaderboard
          </button>
        </div>
        <p className="hint">
          Drag up and release to toss
          {best > 0 ? ` · Your best ${best.toLocaleString()}` : ''}
        </p>
      </form>
    </div>
  );
}
