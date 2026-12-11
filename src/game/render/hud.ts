import { MAX_MULT } from '../constants';
import { nextMultiplier } from '../sim/scoring';
import type { Game } from '../types';

type Ctx = CanvasRenderingContext2D;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const DIM = 'rgba(255,247,234,0.66)';

export function drawFloaters(c: Ctx, g: Game) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  for (const f of g.floaters) {
    const k = f.age / f.life;
    const pop = Math.min(1, f.age / 0.12);
    c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    c.font = `900 ${f.size * (0.7 + pop * 0.3)}px ${FONT}`;
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(16,10,34,0.88)';
    c.strokeText(f.text, f.x, f.y);
    c.fillStyle = f.color;
    c.fillText(f.text, f.x, f.y);
  }
  c.globalAlpha = 1;
}

export function drawBanner(c: Ctx, g: Game) {
  const b = g.banner;
  if (!b) return;
  const pop = Math.min(1, b.age / 0.22);
  const overshoot = 1 + Math.sin(pop * Math.PI) * 0.12;
  const size = Math.min(36, g.view.w / (b.text.length * 0.7));
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, (b.life - b.age) / 0.3));
  c.translate(g.view.w / 2, 176);
  c.scale(pop * overshoot, pop * overshoot);
  c.rotate(-0.03);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = '#160f2e';
  c.font = `900 ${size}px ${FONT}`;
  c.lineWidth = 7;
  c.strokeText(b.text, 0, 0);
  c.fillStyle = b.color;
  c.fillText(b.text, 0, 0);
  c.font = `800 ${size * 0.5}px ${FONT}`;
  c.lineWidth = 5;
  c.strokeText(b.sub, 0, size * 0.95);
  c.fillStyle = '#ffffff';
  c.fillText(b.sub, 0, size * 0.95);
  c.restore();
}

function drawWind(c: Ctx, g: Game) {
  const mph = Math.round(Math.abs(g.wind.mph));
  const w = 108;
  const h = 22;
  const x = g.view.w / 2 - w / 2;
  const y = 66;
  const mid = y + h / 2;
  c.fillStyle = mph < 1 ? 'rgba(255,255,255,0.12)' : 'rgba(170,215,255,0.3)';
  c.beginPath();
  c.roundRect(x, y, w, h, 11);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 11px ${FONT}`;
  c.fillStyle = '#fff7ea';
  if (mph < 1) {
    c.fillText('WIND CALM', g.view.w / 2, mid + 0.5);
    return;
  }
  c.fillText(`${mph} MPH`, g.view.w / 2, mid + 0.5);
  // Chevrons sit on the side the wind is blowing toward; a second one appears in strong gusts.
  const dir = Math.sign(g.wind.mph);
  for (let i = 0; i < (mph > 12 ? 2 : 1); i++) {
    const ax = g.view.w / 2 + dir * (36 + i * 8);
    c.beginPath();
    c.moveTo(ax + dir * 6, mid);
    c.lineTo(ax - dir * 2, mid - 5.5);
    c.lineTo(ax - dir * 2, mid + 5.5);
    c.fill();
  }
}

export function drawHud(c: Ctx, g: Game) {
  if (g.phase === 'attract') return;
  const W = g.view.w;
  const scrim = c.createLinearGradient(0, 0, 0, 100);
  scrim.addColorStop(0, 'rgba(12,8,28,0.72)');
  scrim.addColorStop(1, 'rgba(12,8,28,0)');
  c.fillStyle = scrim;
  c.fillRect(0, 0, W, 100);
  c.textBaseline = 'alphabetic';

  c.textAlign = 'left';
  c.fillStyle = DIM;
  c.font = `700 10px ${FONT}`;
  c.fillText(g.mode === 'party' ? 'TEAM SCORE' : 'SCORE', 16, 24);
  c.fillStyle = '#fff7ea';
  c.font = `900 28px ${FONT}`;
  c.fillText((g.mode === 'party' ? g.score : g.local.score).toLocaleString(), 16, 52);

  const urgent = g.phase === 'playing' && g.timeLeft <= 10;
  const pulse = urgent ? 1 + Math.max(0, Math.sin(g.clock * 10)) * 0.08 : 1;
  c.textAlign = 'center';
  c.fillStyle = DIM;
  c.font = `700 10px ${FONT}`;
  c.fillText('SHIFT ENDS', W / 2, 24);
  c.fillStyle = urgent ? '#ff5a4a' : '#fff7ea';
  c.font = `900 ${32 * pulse}px ${FONT}`;
  c.fillText(`0:${String(Math.ceil(g.timeLeft)).padStart(2, '0')}`, W / 2, 54);

  if (g.mode === 'party') {
    // Streaks are per player in party mode and shown at each launcher instead.
    c.textAlign = 'right';
    c.fillStyle = DIM;
    c.font = `700 10px ${FONT}`;
    c.fillText('OFFICERS', W - 16, 24);
    c.fillStyle = '#fff7ea';
    c.font = `900 28px ${FONT}`;
    c.fillText(String(g.players.length + 1), W - 16, 52);
    drawWind(c, g);
    return;
  }

  const mult = nextMultiplier(g.local);
  const hue = mult >= MAX_MULT ? '#ffd166' : mult > 1 ? '#ff7a1a' : '#fff7ea';
  c.textAlign = 'right';
  c.fillStyle = DIM;
  c.font = `700 10px ${FONT}`;
  c.fillText('STREAK', W - 16, 24);
  c.fillStyle = hue;
  c.font = `900 28px ${FONT}`;
  c.fillText(`×${mult}`, W - 16, 52);
  for (let i = 0; i < MAX_MULT; i++) {
    c.fillStyle = i < mult ? hue : 'rgba(255,255,255,0.2)';
    c.fillRect(W - 16 - (MAX_MULT - i) * 9 + 2, 60, 7, 4);
  }

  drawWind(c, g);
}
