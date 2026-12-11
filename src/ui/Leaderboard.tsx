import { useEffect, useRef, useState } from 'react';
import { HOODS } from '../game/constants';
import { supabase } from '../lib/supabase';
import { type Board, fetchBoard, watchBoard } from '../net/scores';
import './board.css';

interface Props {
  /** Highlight rows matching the round just played. */
  mine?: { initials: string; score: number } | null;
  onClose?: () => void;
  /** Change this to force a refetch, e.g. when this round's scores have just been posted. */
  refresh?: unknown;
}

const accentFor = (name: string) => HOODS.find((h) => h.name === name)?.accent ?? '#ff7a1a';

export function Leaderboard({ mine, onClose, refresh: refreshKey }: Props) {
  const [board, setBoard] = useState<Board | null>(null);
  const [status, setStatus] = useState<'loading' | 'live' | 'offline'>(supabase ? 'loading' : 'offline');

  // A brand-new postgres_changes subscription can miss an insert made while it is still
  // warming up, so the caller can also ask for a refetch directly.
  const reload = useRef<() => void>(() => {});
  useEffect(() => reload.current(), [refreshKey]);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    let timer = 0;
    const load = async () => {
      const next = await fetchBoard();
      if (!alive) return;
      if (next) {
        setBoard(next);
        setStatus('live');
      } else {
        setStatus((s) => (s === 'live' ? s : 'offline'));
      }
    };
    // Coalesce bursts: one score insert fires both a scores and a city_totals change.
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(load, 200);
    };
    reload.current = refresh;
    void load();
    const stop = watchBoard(refresh);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      stop();
    };
  }, []);

  const totals = [...(board?.totals ?? [])].sort((a, b) => b.total_score - a.total_score);
  const max = Math.max(1, ...totals.map((t) => t.total_score));

  return (
    <section className="card board">
      <header className="board-head">
        <h2>Top 10</h2>
        <span className={`live ${status}`}>
          {status === 'live' ? 'Live' : status === 'loading' ? 'Loading' : 'Offline'}
        </span>
      </header>

      {status === 'offline' && <p className="board-empty">Leaderboard unavailable. Scores stay on this device.</p>}
      {status === 'live' && board?.top.length === 0 && <p className="board-empty">No citations yet. Be the first.</p>}

      <ol className="top">
        {board?.top.map((row, i) => (
          <li key={row.id} className={mine && row.initials === mine.initials && row.score === mine.score ? 'me' : undefined}>
            <span className="pos">{i + 1}</span>
            <span className="who">{row.initials}</span>
            <span className="where">{row.neighborhood}</span>
            <span className="pts">{row.score.toLocaleString()}</span>
          </li>
        ))}
      </ol>

      <h3>SF Neighborhood Enforcement War</h3>
      <ul className="war">
        {totals.map((t) => (
          <li key={t.neighborhood}>
            <span className="war-name">{t.neighborhood}</span>
            <span className="war-track">
              <span
                className="war-bar"
                style={{ width: `${(t.total_score / max) * 100}%`, background: accentFor(t.neighborhood) }}
              />
            </span>
            <span className="war-pts">{t.total_score.toLocaleString()}</span>
          </li>
        ))}
      </ul>

      {onClose && (
        <button className="link" type="button" onClick={onClose}>
          Back
        </button>
      )}
    </section>
  );
}
