import { HOODS } from '../game/constants';
import type { HoodId } from '../game/types';

const PREFS = 'ttt.prefs.v1';
const BEST = 'ttt.best.v1';

export interface Prefs {
  initials: string;
  hood: HoodId;
}

export function loadPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS) ?? '{}') as Partial<Prefs>;
    const hood = HOODS.some((h) => h.id === raw.hood) ? (raw.hood as HoodId) : 'mission';
    const initials = typeof raw.initials === 'string' ? cleanInitials(raw.initials) : '';
    return { initials, hood };
  } catch {
    return { initials: '', hood: 'mission' };
  }
}

export function savePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(PREFS, JSON.stringify(prefs));
  } catch {
    // Private mode or storage disabled: the game still works, it just forgets.
  }
}

export function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score: number) {
  try {
    localStorage.setItem(BEST, String(score));
  } catch {
    // see savePrefs
  }
}

export const cleanInitials = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3);
