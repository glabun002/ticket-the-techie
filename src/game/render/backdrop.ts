import { hoodById } from '../constants';
import type { Game } from '../types';
import { paintSky } from './sky';
import { paintStreet } from './street';

let cache: { key: string; canvas: HTMLCanvasElement } | null = null;

/**
 * The sky, skyline and street paint are static, so they are rendered once per
 * viewport size / neighborhood into an offscreen canvas and blitted each frame.
 */
export function drawBackdrop(ctx: CanvasRenderingContext2D, g: Game, dpr: number) {
  const { w, h, scale } = g.view;
  const key = `${w.toFixed(1)}|${scale.toFixed(4)}|${dpr}|${g.hood}`;
  if (!cache || cache.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * scale * dpr);
    canvas.height = Math.ceil(h * scale * dpr);
    const c = canvas.getContext('2d')!;
    c.scale(scale * dpr, scale * dpr);
    paintSky(c, w, hoodById(g.hood));
    paintStreet(c, w);
    cache = { key, canvas };
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cache.canvas, 0, 0);
  ctx.restore();
}
