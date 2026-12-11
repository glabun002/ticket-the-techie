export type Phase = 'attract' | 'playing' | 'over';
export type GameMode = 'solo' | 'party';

export type HoodId = 'presidio' | 'mission' | 'northbeach' | 'soma' | 'hayes' | 'castro';
export type LaneId = 'far' | 'shuttle' | 'muni' | 'bike' | 'walk';

export type TargetKind = 'rideshare' | 'suv' | 'bot' | 'shuttle';
export type MuniKind = 'bus' | 'streetcar';
export type VehicleKind = TargetKind | MuniKind | 'traffic' | 'tow';
export type VehicleState = 'cruising' | 'arriving' | 'parked' | 'leaving';

export type SfxName =
  | 'toss'
  | 'hit'
  | 'snag'
  | 'miss'
  | 'muni'
  | 'tow'
  | 'tick'
  | 'start'
  | 'over'
  | 'foghorn'
  | 'honk'
  | 'gust';

export interface Hood {
  id: HoodId;
  name: string;
  street: string;
  /** Dusk sky gradient: zenith, mid, horizon. */
  sky: [string, string, string];
  accent: string;
}

export interface Bubble {
  text: string;
  age: number;
  life: number;
  angry: boolean;
}

export interface Vehicle {
  id: number;
  kind: VehicleKind;
  lane: LaneId;
  /** Centre x and ground-line y, in world units. */
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 1 | -1;
  cruise: number;
  speed: number;
  state: VehicleState;
  stopX: number;
  dwell: number;
  ticketed: boolean;
  /** Already counted toward a tow-truck bonus. */
  towed: boolean;
  excuse: string;
  bubble: Bubble | null;
  /** Where the citation is stuck, relative to (x, y). */
  stuck: { ox: number; oy: number; rot: number } | null;
  variant: number;
  age: number;
}

export interface Ticket {
  id: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  /** Flight progress 0..1. */
  t: number;
  dur: number;
  apex: number;
  windX: number;
  windV: number;
  spin: number;
  magnet: { id: number; from: number; near: boolean } | null;
  /** Party mode: the player who tossed it, and their neon color. */
  owner: string | null;
  color: string | null;
  x: number;
  y: number;
  z: number;
}

export interface Litter {
  x: number;
  y: number;
  rot: number;
  age: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  age: number;
  life: number;
}

export interface Banner {
  text: string;
  sub: string;
  color: string;
  age: number;
  life: number;
}

export interface FogPuff {
  x: number;
  y: number;
  r: number;
  drift: number;
  alpha: number;
}

export interface Aim {
  /** Radians from straight up; positive leans right. */
  angle: number;
  /** 0..1 */
  power: number;
}

export interface Sfx {
  name: SfxName;
  n?: number;
}

export interface View {
  /** World size: height is fixed, width follows the viewport aspect. */
  w: number;
  h: number;
  /** CSS pixels per world unit. */
  scale: number;
}

/** Everything that is scored. The Game itself is the tally in Solo mode and the team total in Party mode. */
export interface Tally {
  score: number;
  streak: number;
  bestStreak: number;
  hits: number;
  tosses: number;
  muniHits: number;
}

/** A phone controller seated in a party room. */
export interface Player extends Tally {
  id: string;
  /** 0..7: picks the neon color. */
  slot: number;
  initials: string;
  color: string;
  /** Smoothed aim that is drawn; eases toward aimTarget every frame. */
  aim: Aim | null;
  /** Latest aim received from the phone (about 8 per second). */
  aimTarget: Aim | null;
  aimAt: number;
  lastToss: number;
}

export type PadFxKind = 'hit' | 'snag' | 'miss' | 'muni' | 'tow';

/** Feedback for one phone: what its ticket just did. */
export interface PadFx {
  player: string;
  kind: PadFxKind;
  points: number;
  mult: number;
  score: number;
}

export interface PlayerResult {
  id: string;
  initials: string;
  color: string;
  score: number;
  hits: number;
  tosses: number;
  bestStreak: number;
}

export interface Game {
  phase: Phase;
  mode: GameMode;
  /** The mouse or trackpad player at the big screen. `score`, `hits` and `tosses` on the game are the whole room's totals. */
  local: Tally;
  players: Player[];
  padFx: PadFx[];
  hood: HoodId;
  initials: string;
  view: View;
  clock: number;
  elapsed: number;
  timeLeft: number;
  score: number;
  streak: number;
  bestStreak: number;
  hits: number;
  tosses: number;
  tows: number;
  muniHits: number;
  vehicles: Vehicle[];
  tickets: Ticket[];
  litter: Litter[];
  floaters: Floater[];
  fog: FogPuff[];
  banner: Banner | null;
  aim: Aim | null;
  cooldown: number;
  shake: number;
  /** boost: extra mph whipped up by Crowd Mode foghorns; decays on its own. */
  wind: { mph: number; target: number; timer: number; boost: number };
  fogLevel: number;
  fogAnnounced: boolean;
  timers: { traffic: number; target: number; muni: number };
  lastTick: number;
  sfx: Sfx[];
  nextId: number;
}

export interface RoundResult {
  mode: GameMode;
  /** The big screen's own mouse or trackpad player's score; `score` is the whole room's. */
  localScore: number;
  players: PlayerResult[];
  initials: string;
  hood: HoodId;
  score: number;
  hits: number;
  tosses: number;
  bestStreak: number;
  tows: number;
  muniHits: number;
}
