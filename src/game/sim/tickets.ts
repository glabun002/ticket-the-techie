import {
  MAGNET_FROM,
  MAX_RANGE,
  MIN_RANGE,
  ORIGIN_Y,
  TOSS_COOLDOWN,
  WIND_ACCEL,
} from '../constants';
import type { Aim, Game, Ticket } from '../types';
import { pickHit, wiperAnchor } from './hit';
import { resolveLanding } from './scoring';
import { smooth } from './state';
import { isTarget } from './targets';

export const tossOrigin = (g: Game) => ({ x: g.view.w / 2, y: ORIGIN_Y });

/** Where a toss with this aim lands in still air. This is what the dashed ring shows. */
export function landingPoint(g: Game, aim: Aim) {
  const o = tossOrigin(g);
  const dist = MIN_RANGE + aim.power * (MAX_RANGE - MIN_RANGE);
  return {
    x: o.x + Math.sin(aim.angle) * dist,
    y: o.y - Math.cos(aim.angle) * dist,
    dist,
  };
}

/** Peak height of the arc for a toss of this length. */
export const apexFor = (dist: number) => 50 + dist * 0.26;

export function tossTicket(g: Game, aim: Aim): boolean {
  if (g.phase !== 'playing' || g.timeLeft <= 0 || g.cooldown > 0) return false;
  const o = tossOrigin(g);
  const l = landingPoint(g, aim);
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
    x: o.x,
    y: o.y,
    z: 0,
  });
  g.tosses++;
  g.cooldown = TOSS_COOLDOWN;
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
