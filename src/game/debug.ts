import { cleanRoomCode } from '../net/room';
import { MAX_RANGE, MIN_RANGE } from './constants';
import { wiperAnchor } from './sim/hit';
import { clamp } from './sim/state';
import { isTarget } from './sim/targets';
import { tossOrigin, tossTicket } from './sim/tickets';
import type { Game } from './types';

/**
 * Development-only aids, reachable through the dev server's query string and
 * stripped from production builds (every call site is behind import.meta.env.DEV):
 *   ?demo      start a round immediately with an autoplayer
 *   ?warp=12   fast-forward the simulation 12 seconds before the first frame
 *   ?host=KARL open the party lobby with a fixed room code; add &go to start once a phone joins
 */
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

export const DEMO = params.has('demo');
export const WARP_SECONDS = Number(params.get('warp')) || 0;
export const HOST_CODE = cleanRoomCode(params.get('host') ?? '');
export const AUTO_GO = params.has('go');

/** Toss at the first parked, unticketed techie. Deliberately ignores wind. */
export function autoToss(g: Game) {
  if (g.phase !== 'playing' || g.cooldown > 0 || g.tickets.length > 0) return;
  const v = g.vehicles.find((o) => isTarget(o) && !o.ticketed && o.state === 'parked');
  if (!v) return;
  const o = tossOrigin(g);
  const a = wiperAnchor(v);
  const dx = a.x - o.x;
  const dy = a.y - o.y;
  tossTicket(g, {
    angle: Math.atan2(dx, -dy),
    power: clamp((Math.hypot(dx, dy) - MIN_RANGE) / (MAX_RANGE - MIN_RANGE), 0, 1),
  });
}
