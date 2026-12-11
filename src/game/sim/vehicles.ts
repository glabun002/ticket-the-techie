import { LANES, MERGE_DIST } from '../constants';
import type { Game, Vehicle } from '../types';
import { rand, smooth } from './state';

type VehicleInit = Pick<Vehicle, 'kind' | 'lane' | 'x' | 'w' | 'h' | 'dir' | 'cruise' | 'state'> &
  Partial<Vehicle>;

export function addVehicle(g: Game, init: VehicleInit): Vehicle {
  const lane = LANES[init.lane];
  const v: Vehicle = {
    id: g.nextId++,
    y: init.state === 'cruising' ? lane.y : lane.passY,
    speed: init.cruise,
    stopX: init.x,
    dwell: 0,
    ticketed: false,
    towed: false,
    excuse: '',
    bubble: null,
    stuck: null,
    variant: Math.floor(Math.random() * 6),
    age: 0,
    ...init,
  };
  g.vehicles.push(v);
  return v;
}

/** Background traffic in the far lane: decorative, never ticketable. */
export function spawnTraffic(g: Game, x?: number) {
  const lane = LANES.far;
  const w = rand(84, 100) * lane.scale;
  addVehicle(g, {
    kind: 'traffic',
    lane: 'far',
    x: x ?? (lane.dir > 0 ? -w : g.view.w + w),
    w,
    h: rand(40, 46) * lane.scale,
    dir: lane.dir,
    cruise: rand(170, 200),
    state: 'cruising',
  });
}

function move(v: Vehicle, dt: number) {
  const lane = LANES[v.lane];
  v.age += dt;
  if (v.bubble) {
    v.bubble.age += dt;
    if (v.bubble.age > v.bubble.life) v.bubble = null;
  }

  if (v.state === 'cruising') {
    v.x += v.dir * v.cruise * dt;
    return;
  }

  if (v.state === 'arriving') {
    const dist = (v.stopX - v.x) * v.dir;
    v.speed = Math.min(v.cruise, Math.max(36, dist * 2.4));
    v.x += v.dir * Math.min(v.speed * dt, Math.max(dist, 0));
    v.y = lane.y + (lane.passY - lane.y) * smooth(dist / MERGE_DIST);
    if (dist <= 1) {
      v.state = 'parked';
      v.x = v.stopX;
      v.y = lane.y;
      v.speed = 0;
      if (v.excuse && !v.ticketed) v.bubble = { text: v.excuse, age: 0, life: 2.8, angry: false };
    }
    return;
  }

  if (v.state === 'parked') {
    v.dwell -= dt;
    if (v.dwell <= 0) v.state = 'leaving';
    return;
  }

  // leaving: pull out toward the passing line and accelerate away
  v.speed = Math.min(v.cruise * 1.15, v.speed + 280 * dt);
  v.x += v.dir * v.speed * dt;
  v.y = lane.y + (lane.passY - lane.y) * smooth(Math.abs(v.x - v.stopX) / MERGE_DIST);
}

const gone = (g: Game, v: Vehicle) =>
  v.state !== 'arriving' &&
  (v.dir > 0 ? v.x - v.w / 2 > g.view.w + 30 : v.x + v.w / 2 < -30);

export function updateVehicles(g: Game, dt: number) {
  g.timers.traffic -= dt;
  if (g.timers.traffic <= 0) {
    spawnTraffic(g);
    g.timers.traffic = rand(0.9, 2.3);
  }
  for (const v of g.vehicles) move(v, dt);
  g.vehicles = g.vehicles.filter((v) => !gone(g, v));
}

/** Put a few cars on the road so the street is alive on the very first frame. */
export function seedTraffic(g: Game) {
  for (let x = 60; x < g.view.w; x += rand(190, 320)) spawnTraffic(g, x);
}
