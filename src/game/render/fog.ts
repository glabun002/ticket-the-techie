import type { Game } from '../types';
import { hash } from './sky';

type Ctx = CanvasRenderingContext2D;

let sprite: HTMLCanvasElement | null = null;

/** One soft puff, painted once and stamped many times. */
function puff() {
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = sprite.height = 128;
  const c = sprite.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(236,242,255,0.55)');
  g.addColorStop(0.5, 'rgba(226,234,250,0.22)');
  g.addColorStop(1, 'rgba(226,234,250,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return sprite;
}

// Streak positions integrate wind over time so a shifting gust never makes them jump.
let streakPhase = 0;
let lastClock = 0;

export function drawFog(c: Ctx, g: Game) {
  const mph = g.wind.mph;
  streakPhase += mph * Math.min(0.1, Math.max(0, g.clock - lastClock)) * 30;
  lastClock = g.clock;
  if (g.fogLevel <= 0) return;

  const img = puff();
  for (const p of g.fog) {
    c.globalAlpha = p.alpha * g.fogLevel * 0.62;
    c.drawImage(img, p.x - p.r, p.y - p.r * 0.55, p.r * 2, p.r * 1.1);
  }

  // Wind streaks: thin lines racing downwind, longer and brighter in stronger gusts.
  if (Math.abs(mph) > 2) {
    const span = g.view.w + 160;
    const len = 12 + Math.abs(mph) * 2.4;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.4;
    c.lineCap = 'round';
    c.globalAlpha = Math.min(0.55, Math.abs(mph) / 28) * g.fogLevel;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const raw = hash(i + 20) * span + streakPhase * (0.7 + hash(i) * 0.6);
      const x = (((raw % span) + span) % span) - 80;
      const y = 240 + hash(i + 40) * 400;
      c.moveTo(x, y);
      c.lineTo(x - Math.sign(mph) * len, y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}
