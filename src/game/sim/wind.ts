import { CALM_SECONDS, MAX_WIND_MPH } from '../constants';
import type { Game } from '../types';
import { clamp, rand } from './state';

/**
 * Still air for the first 20 seconds, then Karl the Fog rolls in and brings
 * lateral gusts of up to ~20 mph that push tickets sideways in flight.
 */
export function updateWind(g: Game, dt: number) {
  const w = g.wind;
  // Crowd Mode foghorns (party) can whip up wind before the 20-second mark.
  const windy = g.phase === 'playing' && (g.elapsed >= CALM_SECONDS || w.boost > 0.5);
  w.boost = Math.max(0, w.boost - dt * 1.5);

  if (windy && !g.fogAnnounced) {
    g.fogAnnounced = true;
    g.banner = { text: 'KARL THE FOG ROLLS IN', sub: 'WATCH THE WIND', color: '#cfe9ff', age: 0, life: 2.4 };
    g.sfx.push({ name: 'foghorn' });
    w.timer = 0.5;
  }

  if (!windy) {
    w.target = 0;
  } else {
    w.timer -= dt;
    if (w.timer <= 0) {
      // Gusts build over the first few seconds, then swing between about 8 and 20 mph.
      const ramp = clamp((g.elapsed - CALM_SECONDS) / 6, 0, 1);
      const strength = rand(8, 12) + ramp * rand(2, 8) + w.boost;
      const prev = Math.sign(w.target) || (Math.random() < 0.5 ? -1 : 1);
      const dir = Math.random() < 0.35 ? -prev : prev;
      w.target = dir * Math.min(MAX_WIND_MPH + w.boost, strength);
      w.timer = rand(2.4, 4.2);
      g.sfx.push({ name: 'gust' });
    }
  }
  w.mph += (w.target - w.mph) * Math.min(1, dt * 1.6);
  if (w.target === 0 && Math.abs(w.mph) < 0.05) w.mph = 0;

  // Fog thickens once Karl arrives and burns off quickly after the shift.
  g.fogLevel += ((windy ? 1 : 0) - g.fogLevel) * Math.min(1, dt * (windy ? 0.5 : 1.4));
  if (g.fogLevel < 0.005) {
    g.fogLevel = 0;
    return;
  }
  for (const p of g.fog) {
    p.x += (p.drift + w.mph * 11) * dt;
    if (p.x - p.r > g.view.w) p.x = -p.r;
    else if (p.x + p.r < 0) p.x = g.view.w + p.r;
  }
}
