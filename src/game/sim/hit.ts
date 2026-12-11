import { HITBOX_FORGIVENESS, MAGNET_MARGIN } from '../constants';
import type { Game, Vehicle } from '../types';
import { isMuni, isTarget } from './targets';

/** Where a citation ends up: tucked under the windshield wiper (or on a bot's lid). */
export function wiperAnchor(v: Vehicle) {
  switch (v.kind) {
    case 'bot':
      return { x: v.x, y: v.y - v.h * 0.78 };
    case 'shuttle':
      return { x: v.x + v.dir * (v.w / 2 - 9), y: v.y - v.h * 0.52 };
    case 'suv':
      return { x: v.x + v.dir * v.w * 0.22, y: v.y - v.h * 0.72 };
    default:
      return { x: v.x + v.dir * v.w * 0.17, y: v.y - v.h * 0.7 };
  }
}

/** Distance from a point to a vehicle's body box scaled by `grow`; 0 means inside. */
function outside(v: Vehicle, px: number, py: number, grow: number) {
  const dx = Math.abs(px - v.x) - (v.w / 2) * grow;
  const dy = Math.abs(py - (v.y - v.h / 2)) - (v.h / 2) * grow;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
}

export interface Hit {
  v: Vehicle;
  /** True when the point was a near-miss that only wiper magnetism can save. */
  near: boolean;
}

/**
 * What a ticket landing at (px, py) would hit.
 * Techies get a hitbox 45% larger than they are drawn, plus a magnet margin around that.
 * Muni keeps its true outline, so forgiveness never turns into an unfair penalty.
 * When boxes overlap, the vehicle nearer the player (larger y) wins, as it would visually.
 */
export function pickHit(g: Game, px: number, py: number): Hit | null {
  let direct: Vehicle | null = null;
  let near: Vehicle | null = null;
  let nearDist = MAGNET_MARGIN;
  for (const v of g.vehicles) {
    if (v.ticketed) continue;
    const target = isTarget(v);
    if (!target && !isMuni(v)) continue;
    const d = outside(v, px, py, target ? HITBOX_FORGIVENESS : 1);
    if (d === 0) {
      if (!direct || v.y > direct.y) direct = v;
    } else if (target && d < nearDist) {
      near = v;
      nearDist = d;
    }
  }
  if (direct) return { v: direct, near: false };
  return near ? { v: near, near: true } : null;
}
