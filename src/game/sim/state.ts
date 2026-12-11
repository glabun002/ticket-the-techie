import { ROUND_SECONDS, WORLD_H } from '../constants';
import type { FogPuff, Game, GameMode, HoodId, RoundResult } from '../types';

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const smooth = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};

function makeFog(w: number): FogPuff[] {
  return Array.from({ length: 22 }, () => ({
    x: rand(-120, w + 120),
    y: rand(150, 640),
    r: rand(90, 190),
    drift: rand(8, 26),
    alpha: rand(0.35, 0.8),
  }));
}

export function createGame(hood: HoodId): Game {
  return {
    phase: 'attract',
    mode: 'solo',
    players: [],
    padFx: [],
    hood,
    initials: 'SFM',
    view: { w: 400, h: WORLD_H, scale: 1 },
    clock: 0,
    elapsed: 0,
    timeLeft: ROUND_SECONDS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    hits: 0,
    tosses: 0,
    tows: 0,
    muniHits: 0,
    vehicles: [],
    tickets: [],
    litter: [],
    floaters: [],
    fog: makeFog(400),
    banner: null,
    aim: null,
    cooldown: 0,
    shake: 0,
    wind: { mph: 0, target: 0, timer: 0, boost: 0 },
    fogLevel: 0,
    fogAnnounced: false,
    timers: { traffic: 0, target: 0.6, muni: 5 },
    lastTick: ROUND_SECONDS,
    sfx: [],
    nextId: 1,
  };
}

/** Fit the fixed-height world to a viewport measured in CSS pixels. */
export function setView(g: Game, cssW: number, cssH: number) {
  const scale = cssH / WORLD_H;
  const w = cssW / scale;
  if (Math.abs(w - g.view.w) > 1) g.fog = makeFog(w);
  g.view = { w, h: WORLD_H, scale };
}

export function startRound(g: Game, initials: string, hood: HoodId, mode: GameMode = 'solo') {
  g.phase = 'playing';
  g.mode = mode;
  if (mode === 'solo') g.players = [];
  for (const p of g.players) {
    Object.assign(p, { score: 0, streak: 0, bestStreak: 0, hits: 0, tosses: 0, muniHits: 0 });
    p.aim = p.aimTarget = null;
    p.lastToss = -1;
  }
  g.padFx = [];
  g.initials = initials;
  g.hood = hood;
  g.elapsed = 0;
  g.timeLeft = ROUND_SECONDS;
  g.lastTick = ROUND_SECONDS;
  g.score = 0;
  g.streak = 0;
  g.bestStreak = 0;
  g.hits = 0;
  g.tosses = 0;
  g.tows = 0;
  g.muniHits = 0;
  // Keep ambient traffic rolling; clear everything that could be scored.
  g.vehicles = g.vehicles.filter((v) => v.kind === 'traffic');
  g.tickets = [];
  g.litter = [];
  g.floaters = [];
  g.banner = null;
  g.aim = null;
  g.cooldown = 0;
  g.shake = 0;
  g.wind = { mph: 0, target: 0, timer: 0, boost: 0 };
  g.fogLevel = 0;
  g.fogAnnounced = false;
  g.timers.target = 0.1;
  g.timers.muni = 5;
  g.sfx.push({ name: 'start' });
}

export function summarize(g: Game): RoundResult {
  return {
    mode: g.mode,
    players: g.players.map((p) => ({
      id: p.id,
      initials: p.initials,
      color: p.color,
      score: p.score,
      hits: p.hits,
      tosses: p.tosses,
      bestStreak: p.bestStreak,
    })),
    initials: g.initials,
    hood: g.hood,
    score: g.score,
    hits: g.hits,
    tosses: g.tosses,
    bestStreak: g.bestStreak,
    tows: g.tows,
    muniHits: g.muniHits,
  };
}
