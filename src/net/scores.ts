import type { RealtimeChannel } from '@supabase/supabase-js';
import { hoodById } from '../game/constants';
import type { HoodId } from '../game/types';
import { ensureUser, supabase } from '../lib/supabase';

export interface ScoreRow {
  id: string;
  initials: string;
  neighborhood: string;
  score: number;
  tickets_landed: number;
  created_at: string;
}

export interface CityTotal {
  neighborhood: string;
  total_score: number;
  total_tickets: number;
}

export interface Board {
  top: ScoreRow[];
  totals: CityTotal[];
}

export interface ScoreEntry {
  initials: string;
  hood: HoodId;
  score: number;
  hits: number;
}

/** Post one row per entry as this browser's anonymous user. False means it stayed local. */
export async function submitScores(entries: ScoreEntry[]): Promise<boolean> {
  if (!supabase || entries.length === 0) return false;
  const userId = await ensureUser();
  if (!userId) return false;
  const rows = entries.map((e) => ({
    user_id: userId,
    initials: e.initials.slice(0, 3) || 'SFM',
    neighborhood: hoodById(e.hood).name,
    // Clamp to the table's check constraints so a freak round is recorded rather than rejected.
    score: Math.max(0, Math.min(50000, Math.round(e.score))),
    tickets_landed: Math.max(0, Math.min(300, Math.round(e.hits))),
  }));
  const { error } = await supabase.from('scores').insert(rows);
  if (error) {
    console.warn('[supabase] score submit failed:', error.message);
    return false;
  }
  return true;
}

export async function fetchBoard(): Promise<Board | null> {
  if (!supabase) return null;
  const [top, totals] = await Promise.all([
    supabase
      .from('scores')
      .select('id, initials, neighborhood, score, tickets_landed, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(10),
    supabase.from('city_totals').select('neighborhood, total_score, total_tickets'),
  ]);
  if (top.error || totals.error) return null;
  return { top: top.data as ScoreRow[], totals: totals.data as CityTotal[] };
}

/**
 * Call `onChange` whenever scores or neighborhood totals change.
 * The postgres_changes listeners are dropped while the tab is hidden and
 * re-created (with a catch-up call) when it becomes visible again.
 */
export function watchBoard(onChange: () => void): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  let channel: RealtimeChannel | null = null;

  const open = () => {
    if (channel || document.hidden) return;
    channel = client
      .channel(`board:${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'scores' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'city_totals' }, onChange)
      .subscribe();
  };
  const close = () => {
    if (!channel) return;
    void client.removeChannel(channel);
    channel = null;
  };
  const onVisibility = () => {
    if (document.hidden) {
      close();
    } else {
      open();
      onChange();
    }
  };

  document.addEventListener('visibilitychange', onVisibility);
  open();
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    close();
  };
}
