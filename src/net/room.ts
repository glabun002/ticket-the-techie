import type { Phase } from '../game/types';

// Realtime channel layout for a party room:
//   room:CODE:state           Presence roster (host + every phone) and the host's round broadcasts
//   room:CODE:pad:PLAYER_ID   Broadcast, one per phone: aim / throw / foghorn up, hit feedback down

export const stateTopic = (code: string) => `room:${code}:state`;
export const padTopic = (code: string, playerId: string) => `room:${code}:pad:${playerId}`;

export interface PadPresence {
  role: 'pad';
  id: string;
  initials: string;
  joinedAt: number;
}

export interface HostPresence {
  role: 'host';
  /** Phone id -> controller slot 0..7, or -1 for Karl the Fog Crowd Mode. */
  seats: Record<string, number>;
}

export type Presence = PadPresence | HostPresence;

/** Sent by the host on the state channel about once a second and on every phase change. */
export interface RoundMsg {
  phase: Phase;
  timeLeft: number;
  scores: Record<string, number>;
  /** The seating chart again, so a phone gets its seat even if a presence update is slow to arrive. */
  seats: Record<string, number>;
}

/** Four-letter San Francisco words: streets, landmarks, weather. Easy to shout across a room. */
const WORDS = [
  'KARL', 'MUNI', 'BART', 'COIT', 'PIER', 'NOPA', 'SOMA', 'FOGS', 'POLK', 'TURK',
  'CLAY', 'PINE', 'BUSH', 'POST', 'HYDE', 'KING', 'FELL', 'PAGE', 'COLE', 'OTIS',
  'MAIN', 'DORE', 'LYON', 'EDDY', 'HAWK', 'SEAL', 'FORT', 'MINT', 'DOME', 'CRAB',
  'SOUR', 'TWIN', 'PEAK', 'GATE', 'BAYS', 'MIST', 'HAZE', 'HILL', 'TRAM', 'DOCK',
  'SURF', 'REEF', 'GULL', 'KELP', 'TACO', 'BELL', 'WIND', 'OAKS',
];

export const makeRoomCode = () => WORDS[Math.floor(Math.random() * WORDS.length)];

export const cleanRoomCode = (raw: string) =>
  raw
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);

/** The link a phone scans to become a controller for this room. */
export const joinUrl = (code: string) => `${window.location.origin}?room=${code}&role=pad`;
