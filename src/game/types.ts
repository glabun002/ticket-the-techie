export type Phase = 'attract' | 'playing' | 'over';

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

export interface Game {
  phase: Phase;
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
  wind: { mph: number; target: number; timer: number };
  fogLevel: number;
  fogAnnounced: boolean;
  timers: { traffic: number; target: number; muni: number };
  lastTick: number;
  sfx: Sfx[];
  nextId: number;
}

export interface RoundResult {
  initials: string;
  hood: HoodId;
  score: number;
  hits: number;
  tosses: number;
  bestStreak: number;
  tows: number;
  muniHits: number;
}
