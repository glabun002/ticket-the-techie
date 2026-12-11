import type { Hood, HoodId, LaneId, MuniKind, TargetKind } from './types';

/** The world is always this tall; its width follows the viewport aspect. */
export const WORLD_H = 800;

// Round
export const ROUND_SECONDS = 45;
export const CALM_SECONDS = 20;
export const MAX_WIND_MPH = 20;
/** Lateral push on a ticket in flight, world units/s² per mph of wind. */
export const WIND_ACCEL = 8.5;

// Street layout (world units, y grows downward)
export const HORIZON_Y = 222;
export const ROAD_TOP = 246;
export const ROAD_BOTTOM = 522;
export const CENTER_LINE_Y = 362;
export const TRANSIT_TOP = 372;
export const TRANSIT_BOTTOM = 430;
export const BIKE_TOP = 452;
export const BIKE_BOTTOM = 510;
export const NEAR_LIGHT_Y = 540;

export interface LaneSpec {
  /** Ground line when parked or cruising. */
  y: number;
  /** Ground line while pulling in or out, so arrivals pass parked vehicles. */
  passY: number;
  dir: 1 | -1;
  scale: number;
}

export const LANES: Record<LaneId, LaneSpec> = {
  far: { y: 288, passY: 288, dir: -1, scale: 0.8 },
  shuttle: { y: 350, passY: 366, dir: -1, scale: 0.88 },
  muni: { y: 420, passY: 420, dir: 1, scale: 0.94 },
  bike: { y: 498, passY: 458, dir: 1, scale: 1 },
  walk: { y: 590, passY: 604, dir: 1, scale: 1.05 },
};
export const MERGE_DIST = 130;

// Tossing
export const DRAG_FULL_PX = 160;
export const MIN_DRAG_PX = 14;
export const MIN_RANGE = 60;
export const MAX_RANGE = 600;
export const MAX_AIM_ANGLE = 1.08;
export const ORIGIN_Y = 706;
export const TOSS_COOLDOWN = 0.2;

// Scoring
export const HITBOX_FORGIVENESS = 1.45;
export const MAGNET_MARGIN = 34;
export const MAGNET_FROM = 0.55;
export const MAX_MULT = 5;
export const TOW_COUNT = 3;
export const TOW_BONUS = 500;
export const MUNI_PENALTY = 150;
export const TICKETED_LINGER = 3.4;

export interface TargetSpec {
  label: string;
  points: number;
  w: number;
  h: number;
  lane: LaneId;
  dwell: [number, number];
  cruise: number;
  weight: number;
}

export const TARGETS: Record<TargetKind, TargetSpec> = {
  rideshare: { label: 'Matcha rideshare', points: 100, w: 118, h: 50, lane: 'bike', dwell: [4.6, 6.6], cruise: 230, weight: 36 },
  suv: { label: 'Series-A SUV', points: 200, w: 134, h: 62, lane: 'bike', dwell: [3.8, 5.6], cruise: 240, weight: 28 },
  bot: { label: 'Sidewalk delivery bot', points: 300, w: 44, h: 42, lane: 'walk', dwell: [3.2, 4.6], cruise: 110, weight: 18 },
  shuttle: { label: 'Tech commuter shuttle', points: 350, w: 190, h: 82, lane: 'shuttle', dwell: [2.6, 3.6], cruise: 210, weight: 18 },
};

export const MUNI: Record<MuniKind, { w: number; h: number; speed: number }> = {
  bus: { w: 200, h: 78, speed: 120 },
  streetcar: { w: 176, h: 84, speed: 96 },
};

export const HOODS: Hood[] = [
  { id: 'presidio', name: 'Presidio', street: 'Lincoln Blvd', sky: ['#161339', '#5b2a6e', '#ff8a4c'], accent: '#ff6b4a' },
  { id: 'mission', name: 'Mission', street: 'Valencia St', sky: ['#1b1338', '#8a2f6b', '#ffb347'], accent: '#ff5fa2' },
  { id: 'northbeach', name: 'North Beach', street: 'Columbus Ave', sky: ['#141a3c', '#6a3a7a', '#ff9d5c'], accent: '#5fe0a0' },
  { id: 'soma', name: 'SoMa', street: 'Folsom St', sky: ['#10162f', '#3d3a80', '#f58a66'], accent: '#4fb7ff' },
  { id: 'hayes', name: 'Hayes Valley', street: 'Hayes St', sky: ['#1c1436', '#7a3a78', '#ffa86b'], accent: '#ffd166' },
  { id: 'castro', name: 'Castro', street: 'Castro St', sky: ['#1a1238', '#7b2d8b', '#ff8fa3'], accent: '#c77dff' },
];

export const hoodById = (id: HoodId): Hood => HOODS.find((h) => h.id === id) ?? HOODS[0];
