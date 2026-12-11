import { NEAR_LIGHT_Y } from '../constants';
import type { Game } from '../types';
import { drawBackdrop } from './backdrop';
import { drawBubbles } from './bubbles';
import { drawFog } from './fog';
import { drawBanner, drawFloaters, drawHud } from './hud';
import { drawNearLight, nearLightXs } from './street';
import { drawAim, drawCart, drawLitter, drawTickets } from './toss';
import { drawVehicle } from './vehicles';

export function renderGame(ctx: CanvasRenderingContext2D, g: Game, dpr: number) {
  const { w, scale } = g.view;
  const k = scale * dpr;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  drawBackdrop(ctx, g, dpr);
  if (g.shake > 0) {
    // Jolt the street (not the HUD) on tow-truck bonuses and Muni mistakes.
    const amp = g.shake * 14;
    ctx.translate(Math.sin(g.clock * 90) * amp, Math.cos(g.clock * 70) * amp * 0.6);
  }

  // Depth pass: far lanes first, then the near streetlights, then the sidewalk.
  const sorted = [...g.vehicles].sort((a, b) => a.y - b.y);
  for (const v of sorted) if (v.y < NEAR_LIGHT_Y) drawVehicle(ctx, v, g.clock);
  for (const x of nearLightXs(w)) drawNearLight(ctx, x, w, g.clock);
  for (const v of sorted) if (v.y >= NEAR_LIGHT_Y) drawVehicle(ctx, v, g.clock);

  drawLitter(ctx, g);
  drawBubbles(ctx, g);
  drawCart(ctx, g);
  drawFog(ctx, g);
  drawAim(ctx, g);
  drawTickets(ctx, g);
  drawFloaters(ctx, g);
  drawBanner(ctx, g);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  drawHud(ctx, g);
}
