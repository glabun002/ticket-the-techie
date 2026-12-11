import { MAX_RANGE, MIN_RANGE, ORIGIN_Y, TOSS_COOLDOWN, WIND_ACCEL } from '../constants';
import type { Aim, Game, Ticket } from '../types';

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
}

function land(g: Game, k: Ticket) {
  g.litter.push({ x: k.x, y: k.y, rot: k.spin, age: 0 });
}

export function updateTickets(g: Game, dt: number) {
  g.cooldown = Math.max(0, g.cooldown - dt);
  for (const k of g.tickets) {
    fly(g, k, dt);
    if (k.t >= 1) land(g, k);
  }
  g.tickets = g.tickets.filter((k) => k.t < 1);
  for (const l of g.litter) l.age += dt;
  g.litter = g.litter.filter((l) => l.age < 2.2);
}
