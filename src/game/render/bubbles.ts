import type { Game, Vehicle } from '../types';

type Ctx = CanvasRenderingContext2D;

const MAX_W = 148;
const LINE_H = 14;

function wrap(c: Ctx, text: string): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > MAX_W) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawBubble(c: Ctx, v: Vehicle, worldW: number) {
  const b = v.bubble;
  if (!b || b.age < 0) return;
  const pop = Math.min(1, b.age / 0.16);
  const fade = Math.min(1, (b.life - b.age) / 0.3);

  c.font = '700 11.5px system-ui, -apple-system, sans-serif';
  const lines = wrap(c, b.text);
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 18;
  const h = lines.length * LINE_H + 11;
  const tipX = v.x;
  const tipY = v.y - v.h - (v.kind === 'bot' ? 26 : 8);
  const x = Math.max(6, Math.min(worldW - w - 6, tipX - w / 2));
  const y = tipY - 9 - h;

  c.save();
  c.globalAlpha = Math.max(0, fade);
  c.translate(tipX, tipY);
  c.scale(0.6 + pop * 0.4, 0.6 + pop * 0.4);
  c.translate(-tipX, -tipY);
  c.fillStyle = b.angry ? '#ffe3dc' : '#fffdf5';
  c.strokeStyle = b.angry ? '#d6452f' : '#1b1433';
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(x, y, w, h, 9);
  c.fill();
  c.stroke();
  // tail
  const tx = Math.max(x + 12, Math.min(x + w - 12, tipX));
  c.beginPath();
  c.moveTo(tx - 6, y + h - 1);
  c.lineTo(tipX, tipY);
  c.lineTo(tx + 6, y + h - 1);
  c.fill();
  c.stroke();
  c.fillRect(tx - 5, y + h - 2.4, 10, 2.4);
  c.fillStyle = b.angry ? '#8a1f10' : '#1b1433';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, x + w / 2, y + 6 + LINE_H * (i + 0.5)));
  c.restore();
}

export function drawBubbles(c: Ctx, g: Game) {
  for (const v of g.vehicles) if (v.bubble) drawBubble(c, v, g.view.w);
}
