import {
  LANES,
  MAX_MULT,
  MUNI_PENALTY,
  TARGETS,
  TICKETED_LINGER,
  TOW_BONUS,
  TOW_COUNT,
} from '../constants';
import { MUNI_OUCH, REACTIONS } from '../excuses';
import type { Game, PadFxKind, Tally, TargetKind, Ticket, Vehicle } from '../types';
import { type Hit, pickHit, wiperAnchor } from './hit';
import { clamp, pick, rand } from './state';
import { isMuni, isTarget } from './targets';
import { addVehicle } from './vehicles';

/** The multiplier the next hit will earn: 1x, climbing one per consecutive hit to 5x. */
export const nextMultiplier = (t: Tally) => Math.min(MAX_MULT, t.streak + 1);

/** Who a ticket scores for: its party player, or the game itself in Solo mode. */
const credit = (g: Game, k: Ticket): Tally => (k.owner && g.players.find((p) => p.id === k.owner)) || g;

/** Queue feedback for the phone that threw this ticket. */
function notify(g: Game, k: Ticket, kind: PadFxKind, points: number, mult: number, who: Tally) {
  if (k.owner) g.padFx.push({ player: k.owner, kind, points, mult, score: who.score });
}

function floater(g: Game, x: number, y: number, text: string, color: string, size = 20, life = 1.1) {
  g.floaters.push({ x, y, text, color, size, age: 0, life });
}

const onScreen = (g: Game, v: Vehicle) => v.x + v.w / 2 > 0 && v.x - v.w / 2 < g.view.w;

/** Three ticketed techies on screen at once summons the tow truck. */
function checkTow(g: Game, k: Ticket, who: Tally) {
  const group = g.vehicles.filter((v) => v.ticketed && !v.towed && isTarget(v) && onScreen(g, v));
  if (group.length < TOW_COUNT) return;
  for (const v of group) v.towed = true;
  who.score += TOW_BONUS;
  if (who !== g) g.score += TOW_BONUS;
  g.tows++;
  g.banner = { text: 'TOW TRUCK DISPATCHED!', sub: `+${TOW_BONUS} BONUS`, color: '#ffd166', age: 0, life: 2.3 };
  g.shake = 0.35;
  g.sfx.push({ name: 'tow' });
  notify(g, k, 'tow', TOW_BONUS, 1, who);
  const lane = LANES.far;
  const w = 124 * lane.scale;
  addVehicle(g, {
    kind: 'tow',
    lane: 'far',
    x: g.view.w + w,
    w,
    h: 54 * lane.scale,
    dir: -1,
    cruise: 270,
    state: 'cruising',
  });
}

function ticketTarget(g: Game, v: Vehicle, near: boolean, k: Ticket) {
  const who = credit(g, k);
  const mult = nextMultiplier(who);
  const points = TARGETS[v.kind as TargetKind].points * mult;
  who.streak++;
  who.bestStreak = Math.max(who.bestStreak, who.streak);
  who.hits++;
  who.score += points;
  if (who !== g) {
    g.score += points;
    g.hits++;
  }

  const a = wiperAnchor(v);
  v.ticketed = true;
  v.stuck = { ox: a.x - v.x, oy: a.y - v.y, rot: rand(-0.5, 0.5) };
  // Ticketed drivers sit and fume for a moment, which is what makes a triple possible.
  if (v.state !== 'leaving') v.dwell = TICKETED_LINGER;
  v.bubble = { text: pick(REACTIONS[v.kind as TargetKind]), age: 0, life: 2, angry: true };

  floater(
    g,
    a.x,
    a.y - 28,
    mult > 1 ? `+${points} ×${mult}` : `+${points}`,
    k.color ?? (mult >= MAX_MULT ? '#ffd166' : '#ffffff'),
    19 + mult * 2,
  );
  if (near) floater(g, a.x, a.y - 54, 'WIPER SNAG!', '#8fd6a1', 13, 0.9);
  g.sfx.push({ name: near ? 'snag' : 'hit', n: mult });
  notify(g, k, near ? 'snag' : 'hit', points, mult, who);
  checkTow(g, k, who);
}

function ticketMuni(g: Game, v: Vehicle, k: Ticket) {
  const who = credit(g, k);
  const lost = Math.min(who.score, MUNI_PENALTY); // scores never go below zero
  who.score -= lost;
  who.streak = 0;
  who.muniHits++;
  if (who !== g) {
    g.score -= lost;
    g.muniHits++;
  }
  v.ticketed = true;
  v.stuck = {
    ox: clamp(k.x - v.x, -v.w / 2 + 8, v.w / 2 - 8),
    oy: clamp(k.y - v.y, -v.h + 10, -10),
    rot: rand(-0.6, 0.6),
  };
  v.bubble = { text: pick(MUNI_OUCH), age: 0, life: 2.2, angry: true };
  floater(g, k.x, k.y - 26, `-${MUNI_PENALTY}`, '#ff5a4a', 28, 1.3);
  floater(g, k.x, k.y - 58, 'STREAK RESET', '#ffb3a8', 12, 1.1);
  g.shake = 0.4;
  g.sfx.push({ name: 'muni' });
  notify(g, k, 'muni', -MUNI_PENALTY, 1, who);
}

function miss(g: Game, k: Ticket) {
  const who = credit(g, k);
  if (who.streak >= 2) floater(g, k.x, k.y - 20, 'STREAK LOST', '#ffb3a8', 12, 0.9);
  who.streak = 0;
  g.litter.push({ x: k.x, y: k.y, rot: k.spin, age: 0 });
  g.sfx.push({ name: 'miss' });
  notify(g, k, 'miss', 0, 1, who);
}

/** Called once per ticket, the moment it comes down. */
export function resolveLanding(g: Game, k: Ticket) {
  let hit: Hit | null = null;
  if (k.magnet) {
    const v = g.vehicles.find((o) => o.id === k.magnet!.id && !o.ticketed);
    if (v) hit = { v, near: k.magnet.near };
  }
  hit ??= pickHit(g, k.x, k.y);
  if (!hit) return miss(g, k);
  if (isMuni(hit.v)) return ticketMuni(g, hit.v, k);
  ticketTarget(g, hit.v, hit.near, k);
}

export function updateFx(g: Game, dt: number) {
  for (const f of g.floaters) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  g.floaters = g.floaters.filter((f) => f.age < f.life);
  if (g.banner) {
    g.banner.age += dt;
    if (g.banner.age > g.banner.life) g.banner = null;
  }
  g.shake = Math.max(0, g.shake - dt);
}
