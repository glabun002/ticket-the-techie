import { HORIZON_Y, ROAD_TOP } from '../constants';
import type { Hood } from '../types';

type Ctx = CanvasRenderingContext2D;

/** Deterministic 0..1 noise so the skyline is identical every frame and every repaint. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function paintSky(c: Ctx, W: number, hood: Hood) {
  const sky = c.createLinearGradient(0, 0, 0, ROAD_TOP);
  sky.addColorStop(0, hood.sky[0]);
  sky.addColorStop(0.55, hood.sky[1]);
  sky.addColorStop(1, hood.sky[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, W, ROAD_TOP);

  const sx = W * 0.74;
  const sy = HORIZON_Y - 10;
  const sun = c.createRadialGradient(sx, sy, 4, sx, sy, 180);
  sun.addColorStop(0, 'rgba(255,238,196,0.95)');
  sun.addColorStop(0.12, 'rgba(255,190,110,0.7)');
  sun.addColorStop(1, 'rgba(255,150,90,0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, W, ROAD_TOP);

  c.fillStyle = '#fff';
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.2 + hash(i + 99) * 0.6;
    c.fillRect(hash(i) * W, hash(i + 50) * 120, 1.4, 1.4);
  }
  c.globalAlpha = 1;

  // Twin Peaks-ish ridge
  c.fillStyle = '#2a1f4a';
  c.beginPath();
  c.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= W + 20; x += 20) {
    c.lineTo(x, HORIZON_Y - 46 - Math.sin(x * 0.006 + 1) * 22 - Math.sin(x * 0.017) * 9);
  }
  c.lineTo(W + 20, HORIZON_Y);
  c.fill();

  paintLandmark(c, W, hood);
  paintBuildings(c, W, hood);
}

function paintBuildings(c: Ctx, W: number, hood: Hood) {
  const tall = hood.id === 'soma' ? 112 : 60;
  let x = -10;
  for (let i = 0; x < W + 10; i++) {
    const bw = 26 + hash(i * 3.1) * 34;
    const bh = 34 + hash(i * 7.7 + 2) * tall;
    const top = HORIZON_Y + 2 - bh;
    c.fillStyle = i % 2 ? '#1c1533' : '#231a3f';
    c.fillRect(x, top, bw, bh + 4);
    if (hood.id !== 'soma' && hash(i * 5.3) > 0.55) {
      c.beginPath();
      c.moveTo(x, top + 0.5);
      c.lineTo(x + bw / 2, top - 12);
      c.lineTo(x + bw, top + 0.5);
      c.fill();
    }
    for (let wy = top + 7; wy < HORIZON_Y - 6; wy += 11) {
      for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
        const lit = hash(wx * 1.3 + wy * 2.1 + i);
        if (lit < 0.55) continue;
        c.fillStyle = lit > 0.92 ? hood.accent : 'rgba(255,214,140,0.85)';
        c.fillRect(wx, wy, 4, 5);
      }
    }
    x += bw + 2;
  }
}

function sutro(c: Ctx, x: number, base: number) {
  c.strokeStyle = '#d8d3e6';
  c.lineWidth = 2;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(x + s * 13, base);
    c.lineTo(x + s * 5, base - 62);
    c.lineTo(x + s * 9, base - 122);
  }
  c.moveTo(x, base - 30);
  c.lineTo(x, base - 132);
  for (const [y, half] of [[30, 9], [62, 5], [96, 7]]) {
    c.moveTo(x - half, base - y);
    c.lineTo(x + half, base - y);
  }
  c.stroke();
  c.fillStyle = '#ff5a4a';
  for (const dx of [-9, 0, 9]) c.fillRect(x + dx - 1.5, base - (dx ? 125 : 135), 3, 3);
}

function paintLandmark(c: Ctx, W: number, hood: Hood) {
  const x = W * 0.27;
  const base = HORIZON_Y;
  c.save();
  switch (hood.id) {
    case 'presidio': {
      // Golden Gate Bridge
      c.fillStyle = c.strokeStyle = '#d2492f';
      c.lineWidth = 2.5;
      for (const tx of [x - 80, x + 80]) {
        c.fillRect(tx - 6, base - 150, 4, 150);
        c.fillRect(tx + 2, base - 150, 4, 150);
        for (let y = base - 142; y < base - 64; y += 26) c.fillRect(tx - 6, y, 12, 3);
      }
      c.beginPath();
      c.moveTo(x - 210, base - 66);
      c.quadraticCurveTo(x - 140, base - 70, x - 80, base - 150);
      c.quadraticCurveTo(x, base - 44, x + 80, base - 150);
      c.quadraticCurveTo(x + 140, base - 70, x + 210, base - 66);
      c.stroke();
      c.fillRect(x - 230, base - 62, 460, 5);
      break;
    }
    case 'northbeach': {
      // Coit Tower on Telegraph Hill, Transamerica Pyramid behind
      c.fillStyle = '#2a1f4a';
      c.beginPath();
      c.ellipse(x, base, 90, 52, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#efe6d2';
      c.fillRect(x - 7, base - 112, 14, 64);
      c.fillRect(x - 9, base - 118, 18, 7);
      c.fillStyle = '#1a1533';
      for (let i = -1; i <= 1; i++) c.fillRect(x + i * 5 - 1.2, base - 108, 2.4, 8);
      c.fillStyle = '#241c42';
      c.beginPath();
      c.moveTo(x + 96, base);
      c.lineTo(x + 122, base - 176);
      c.lineTo(x + 148, base);
      c.fill();
      c.fillRect(x + 104, base - 70, 36, 5);
      break;
    }
    case 'soma': {
      // Salesforce Tower
      c.fillStyle = '#2b2552';
      c.beginPath();
      c.moveTo(x - 20, base);
      c.lineTo(x - 20, base - 150);
      c.quadraticCurveTo(x - 18, base - 196, x, base - 200);
      c.quadraticCurveTo(x + 18, base - 196, x + 20, base - 150);
      c.lineTo(x + 20, base);
      c.fill();
      c.fillStyle = hood.accent;
      c.globalAlpha = 0.85;
      c.fillRect(x - 15, base - 186, 30, 12);
      c.globalAlpha = 1;
      break;
    }
    case 'hayes': {
      // City Hall dome
      c.fillStyle = '#e9dcc0';
      c.fillRect(x - 56, base - 44, 112, 44);
      c.fillRect(x - 22, base - 70, 44, 28);
      c.beginPath();
      c.arc(x, base - 70, 24, Math.PI, 0);
      c.fill();
      c.fillRect(x - 3, base - 110, 6, 18);
      c.fillStyle = '#ffd166';
      c.fillRect(x - 1.5, base - 118, 3, 9);
      c.fillStyle = '#3a2f5c';
      for (let i = -4; i <= 4; i++) c.fillRect(x + i * 12 - 2, base - 36, 4, 26);
      break;
    }
    case 'castro': {
      sutro(c, x, base - 58);
      // Rainbow flag at Harvey Milk Plaza
      c.fillStyle = '#d8d3e6';
      c.fillRect(x + 108, base - 128, 2.5, 128);
      ['#e63946', '#f4a261', '#ffd166', '#52b788', '#4895ef', '#9d4edd'].forEach((col, i) => {
        c.fillStyle = col;
        c.fillRect(x + 111, base - 126 + i * 5, 44, 5);
      });
      break;
    }
    default:
      sutro(c, x, base - 58);
  }
  c.restore();
}
