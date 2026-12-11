import { ROUND_SECONDS } from '../constants';
import type { Game } from '../types';

/** The 45-second shift clock. */
export function updateRound(g: Game, dt: number) {
  if (g.phase !== 'playing') return;
  g.elapsed += dt;
  g.timeLeft = Math.max(0, ROUND_SECONDS - g.elapsed);

  const secs = Math.ceil(g.timeLeft);
  if (secs !== g.lastTick) {
    g.lastTick = secs;
    if (secs > 0 && secs <= 5) g.sfx.push({ name: 'tick' });
  }

  if (g.timeLeft > 0) return;
  // No new tosses, but citations already in the air get to land and score.
  g.aim = null;
  if (g.tickets.length === 0) {
    g.phase = 'over';
    g.sfx.push({ name: 'over' });
  }
}
