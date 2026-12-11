import { DRAG_FULL_PX, MAX_AIM_ANGLE, MIN_DRAG_PX } from './constants';
import { clamp } from './sim/state';
import { tossTicket } from './sim/tickets';
import type { Aim, Game } from './types';

/** A drag shorter than this many ms counts as a flick and gets a little extra carry. */
export const FLICK_MS = 220;

/**
 * Turn a drag vector (CSS pixels, y down) into an aim, or null when it is too
 * short or not upward. Power is in CSS pixels so 100% is always a 160px drag,
 * on the big screen and on a phone controller alike.
 */
export function aimFromDrag(dx: number, dy: number): Aim | null {
  const len = Math.hypot(dx, dy);
  if (len < MIN_DRAG_PX || dy > -4) return null;
  return {
    angle: clamp(Math.atan2(dx, -dy), -MAX_AIM_ANGLE, MAX_AIM_ANGLE),
    power: clamp(len / DRAG_FULL_PX, 0, 1),
  };
}

export const flickBoost = (aim: Aim): Aim => ({ ...aim, power: Math.min(1, aim.power * 1.2 + 0.06) });

/** Solo input: drag up (or flick) anywhere on the canvas to aim; release to toss. */
export function attachInput(canvas: HTMLCanvasElement, g: Game, onGesture: () => void) {
  let start: { x: number; y: number; t: number; id: number } | null = null;

  const read = (e: PointerEvent) => (start ? aimFromDrag(e.clientX - start.x, e.clientY - start.y) : null);

  const down = (e: PointerEvent) => {
    onGesture();
    // In party mode the big screen is a display; phones do the throwing.
    if (g.phase !== 'playing' || g.mode === 'party') return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
    g.aim = null;
  };

  const move = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    g.aim = g.phase === 'playing' ? read(e) : null;
  };

  const up = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const aim = read(e);
    if (aim) tossTicket(g, performance.now() - start.t < FLICK_MS ? flickBoost(aim) : aim);
    start = null;
    g.aim = null;
  };

  const cancel = () => {
    start = null;
    g.aim = null;
  };

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', cancel);
  };
}
