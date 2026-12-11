import {
  MAGNET_FROM,
  MAX_RANGE,
  MIN_RANGE,
  ORIGIN_Y,
  TOSS_COOLDOWN,
  WIND_ACCEL,
} from '../constants';
import type { Aim, Game, Player, Ticket } from '../types';
import { pickHit, wiperAnchor } from './hit';
import { resolveLanding } from './scoring';
import { clamp, smooth } from './state';
import { isTarget } from './targets';

/** Solo tosses come from the cart at centre; party players are spread along the kerb. */
export function tossOrigin(g: Game, p?: Player | null) {
  const mid = g.view.w / 2;
  if (!p) return { x: mid, y: ORIGIN_Y };
  // The cart keeps the middle of the kerb; phones line up on either side of it.
  const gap = 96;
  const n = g.players.length;
  const i = g.players.indexOf(p);
  const left = Math.ceil(n / 2);
  const span = mid - gap - 40;
  const x = i < left ? 40 + (span * (i + 1)) / (left + 1) : mid + gap + (span * (i - left + 1)) / (n - left + 1);
  return { x: clamp(x, 50, g.view.w - 50), y: ORIGIN_Y };
}

/** Where a toss with this aim lands in still air. This is what the dashed ring shows. */
export function landingPoint(g: Game, aim: Aim, p?: Player | null) {
  const o = tossOrigin(g, p);
  const dist = MIN_RANGE + aim.power * (MAX_RANGE - MIN_RANGE);
  return {
    x: o.x + Math.sin(aim.angle) * dist,
    y: o.y - Math.cos(aim.angle) * dist,
    dist,
  };
}

/** Peak height of the arc for a toss of this length. */
export const apexFor = (dist: number) => 50 + dist * 0.26;

export function tossTicket(g: Game, aim: Aim, p: Player | null = null): boolean {
  if (g.phase !== 'playing' || g.timeLeft <= 0) return false;
  if (p ? g.clock - p.lastToss < TOSS_COOLDOWN : g.cooldown > 0) return false;
  const o = tossOrigin(g, p);
  const l = landingPoint(g, aim, p);
  g.tickets.push({
    id: g.nextId++,
    sx: o.x,
    sy: o.y,
    tx: l.x,
    ty: l.y,
    t: 0,
    dur: 0.5 + (l.dist / MAX_RANGE) * 0.45,
    apex: apexFor(l.dist),
    windX: 0,
    windV: 0,
    spin: Math.random() * 6,
    magnet: null,
    owner: p?.id ?? null,
    color: p?.color ?? null,
    x: o.x,
    y: o.y,
    z: 0,
  });
  g.tosses++;
  if (p) {
    p.tosses++;
    p.lastToss = g.clock;
  } else {
    g.local.tosses++;
    g.cooldown = TOSS_COOLDOWN;
  }
  g.sfx.push({ name: 'toss' });
  return true;
}

function fly(g: Game, k: Ticket, dt: number) {
  k.t += dt / k.dur;
  // Wind pushes sideways for the whole flight, so the path curves rather than shifts.
  k.windV += g.wind.mph * WIND_ACCEL * dt;
  k.windX += k.windV * dt;
  k.spin += dt * 10;
  const t = Math.min(k.t, 1);
  k.x = k.sx + (k.tx - k.sx) * t + k.windX;
  k.y = k.sy + (k.ty - k.sy) * t;
  k.z = 4 * k.apex * t * (1 - t);
  if (t >= MAGNET_FROM) steer(g, k, t);
}

/**
 * Windshield-wiper magnetism. Past the top of the arc, predict where the ticket
 * will come down; if that is on a techie, or a near-miss beside one, lock on and
 * curve the rest of the flight onto its wiper.
 */
function steer(g: Game, k: Ticket, t: number) {
  if (!k.magnet) {
    const rem = (1 - t) * k.dur;
    const landX = k.tx + k.windX + k.windV * rem + 0.5 * g.wind.mph * WIND_ACCEL * rem * rem;
    const hit = pickHit(g, landX, k.ty);
    if (hit && isTarget(hit.v)) k.magnet = { id: hit.v.id, from: t, near: hit.near };
  }
  if (!k.magnet) return;
  const lock = k.magnet;
  const v = g.vehicles.find((o) => o.id === lock.id && !o.ticketed);
  if (!v) {
    k.magnet = null;
    return;
  }
  const a = wiperAnchor(v);
  const pull = smooth((t - lock.from) / (1 - lock.from));
  k.x += (a.x - k.x) * pull;
  k.y += (a.y - k.y) * pull;
}

export function updateTickets(g: Game, dt: number) {
  g.cooldown = Math.max(0, g.cooldown - dt);
  for (const k of g.tickets) {
    fly(g, k, dt);
    if (k.t >= 1) resolveLanding(g, k);
  }
  g.tickets = g.tickets.filter((k) => k.t < 1);
  for (const l of g.litter) l.age += dt;
  g.litter = g.litter.filter((l) => l.age < 2.2);
}
