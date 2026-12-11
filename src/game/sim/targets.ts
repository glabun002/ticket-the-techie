import { LANES, MUNI, ORIGIN_Y, TARGETS } from '../constants';
import { EXCUSES, MUNI_PLEAS } from '../excuses';
import type { Game, MuniKind, TargetKind, Vehicle } from '../types';
import { pick, rand } from './state';
import { addVehicle } from './vehicles';

const KINDS = Object.keys(TARGETS) as TargetKind[];
const TOTAL_WEIGHT = KINDS.reduce((sum, k) => sum + TARGETS[k].weight, 0);

export const isTarget = (v: Vehicle) => v.kind in TARGETS;
export const isMuni = (v: Vehicle) => v.kind === 'bus' || v.kind === 'streetcar';

function rollKind(): TargetKind {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const k of KINDS) {
    roll -= TARGETS[k].weight;
    if (roll <= 0) return k;
  }
  return 'rideshare';
}

/** A double-parker drives in along the passing line and pulls over at a free spot. */
function spawnTarget(g: Game) {
  const kind = rollKind();
  const spec = TARGETS[kind];
  const lane = LANES[spec.lane];
  const w = spec.w * lane.scale;
  const h = spec.h * lane.scale;
  // Stay inside the screen and inside what a full-power toss can reach.
  const reach = (ORIGIN_Y - lane.y + 70) * 1.5;
  const half = Math.max(24, Math.min(g.view.w / 2 - w / 2 - 12, g.mode === 'party' ? Infinity : reach));

  for (let attempt = 0; attempt < 6; attempt++) {
    const stopX = g.view.w / 2 + rand(-half, half);
    const blocked = g.vehicles.some(
      (o) =>
        o.lane === spec.lane &&
        o.state !== 'leaving' &&
        o.state !== 'cruising' &&
        Math.abs(o.stopX - stopX) < (o.w + w) / 2 + 22,
    );
    if (blocked) continue;
    const dir = spec.lane === 'walk' ? (Math.random() < 0.5 ? 1 : -1) : lane.dir;
    addVehicle(g, {
      kind,
      lane: spec.lane,
      x: dir > 0 ? -w / 2 - 24 : g.view.w + w / 2 + 24,
      w,
      h,
      dir,
      cruise: spec.cruise,
      state: 'arriving',
      stopX,
      dwell: rand(spec.dwell[0], spec.dwell[1]),
      excuse: pick(EXCUSES[kind]),
    });
    return;
  }
}

/** Muni rolls straight through the red transit lane. Ticket it and you pay. */
function spawnMuni(g: Game) {
  const kind: MuniKind = Math.random() < 0.58 ? 'bus' : 'streetcar';
  const lane = LANES.muni;
  const w = MUNI[kind].w * lane.scale;
  const dir = Math.random() < 0.7 ? lane.dir : ((-lane.dir) as 1 | -1);
  const v = addVehicle(g, {
    kind,
    lane: 'muni',
    x: dir > 0 ? -w / 2 - 24 : g.view.w + w / 2 + 24,
    w,
    h: MUNI[kind].h * lane.scale,
    dir,
    cruise: MUNI[kind].speed,
    state: 'cruising',
  });
  v.bubble = { text: pick(MUNI_PLEAS[kind]), age: -0.9, life: 3.2, angry: false };
}

export function updateSpawns(g: Game, dt: number) {
  const playing = g.phase === 'playing';

  g.timers.target -= dt;
  if (g.timers.target <= 0) {
    const waiting = g.vehicles.filter((v) => isTarget(v) && v.state !== 'leaving').length;
    // More officers on the kerb means more double-parkers to go round.
    const extra = g.mode === 'party' ? Math.min(4, Math.ceil(g.players.length / 2)) : 0;
    const cap = (!playing ? 3 : g.elapsed < 10 ? 3 : g.elapsed < 26 ? 4 : 5) + extra;
    if (waiting < cap) spawnTarget(g);
    g.timers.target = playing ? rand(0.55, 1.25) : rand(1.1, 2.2);
  }

  g.timers.muni -= dt;
  if (g.timers.muni <= 0) {
    if (!g.vehicles.some(isMuni)) spawnMuni(g);
    g.timers.muni = rand(5.5, 9);
  }
}
