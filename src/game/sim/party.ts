import { MAX_AIM_ANGLE } from '../constants';
import type { Aim, Game, Player } from '../types';
import { clamp } from './state';
import { tossTicket } from './tickets';

export const MAX_PLAYERS = 8;
/** One neon color per controller slot. */
export const NEON = ['#ff3df2', '#39ff14', '#00e5ff', '#fff01f', '#ff8a1f', '#b56bff', '#ff4d6d', '#3dffc5'];

const CROWD_BOOST_MAX = 12;
/** A ring disappears if its phone goes quiet for this long (dropped connection, locked screen). */
const AIM_STALE_S = 1.5;

export interface Seat {
  id: string;
  slot: number;
  initials: string;
}

/** Reconcile the player list with the lobby roster, keeping tallies for players who stay. */
export function syncPlayers(g: Game, seats: Seat[]) {
  const next: Player[] = [];
  for (const s of [...seats].sort((a, b) => a.slot - b.slot)) {
    if (s.slot < 0 || s.slot >= MAX_PLAYERS) continue;
    const p: Player = g.players.find((o) => o.id === s.id) ?? {
      id: s.id,
      slot: s.slot,
      initials: s.initials,
      color: NEON[s.slot],
      score: 0,
      streak: 0,
      bestStreak: 0,
      hits: 0,
      tosses: 0,
      muniHits: 0,
      aim: null,
      aimTarget: null,
      aimAt: 0,
      lastToss: -1,
    };
    p.slot = s.slot;
    p.initials = s.initials;
    p.color = NEON[s.slot];
    next.push(p);
  }
  g.players = next;
  // With phones on the kerb the shift plays as a party; without them it is a plain Solo shift.
  // This can flip mid-round: a phone that scans in simply joins the street.
  g.mode = next.length > 0 ? 'party' : 'solo';
}

// Aim arrives over the network, so never trust its shape or range.
const sane = (aim: Aim): Aim => ({
  angle: clamp(Number(aim?.angle) || 0, -MAX_AIM_ANGLE, MAX_AIM_ANGLE),
  power: clamp(Number(aim?.power) || 0, 0, 1),
});

export function setPlayerAim(g: Game, id: string, aim: Aim | null) {
  const p = g.players.find((o) => o.id === id);
  if (!p) return;
  p.aimTarget = aim ? sane(aim) : null;
  p.aimAt = g.clock;
}

/** A phone released its drag: throw right away, without waiting for the ring to catch up. */
export function playerThrow(g: Game, id: string, aim: Aim) {
  const p = g.players.find((o) => o.id === id);
  if (!p) return;
  p.aimTarget = p.aim = null;
  tossTicket(g, sane(aim), p);
}

/** Ease every ring toward its phone's latest aim, so 8 updates a second look like 60. */
export function updatePlayers(g: Game, dt: number) {
  const k = Math.min(1, dt * 16);
  for (const p of g.players) {
    if (p.aimTarget && g.clock - p.aimAt > AIM_STALE_S) p.aimTarget = null;
    if (!p.aimTarget) {
      p.aim = null;
    } else if (!p.aim) {
      p.aim = { ...p.aimTarget };
    } else {
      p.aim.angle += (p.aimTarget.angle - p.aim.angle) * k;
      p.aim.power += (p.aimTarget.power - p.aim.power) * k;
    }
  }
}

/** Karl the Fog Crowd Mode: a batch of foghorn taps from the audience kicks up a gust. */
export function crowdGust(g: Game, taps: number) {
  if (g.phase !== 'playing') return;
  const n = clamp(Math.round(Number(taps) || 0), 0, 40);
  if (n <= 0) return;
  g.wind.boost = Math.min(CROWD_BOOST_MAX, g.wind.boost + n * 1.2);
  g.wind.timer = 0; // roll a new gust on the next frame
  g.banner ??= {
    text: 'THE CROWD SUMMONS KARL',
    sub: `${n} FOGHORN${n === 1 ? '' : 'S'}`,
    color: '#cfe9ff',
    age: 0,
    life: 1.6,
  };
  g.sfx.push({ name: 'foghorn' });
}
