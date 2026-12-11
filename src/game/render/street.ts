import {
  BIKE_BOTTOM,
  BIKE_TOP,
  CENTER_LINE_Y,
  HORIZON_Y,
  NEAR_LIGHT_Y,
  ROAD_BOTTOM,
  ROAD_TOP,
  TRANSIT_BOTTOM,
  TRANSIT_TOP,
  WORLD_H,
} from '../constants';

type Ctx = CanvasRenderingContext2D;

/** Near-side streetlight positions: kept toward the edges so the throwing lane stays clear. */
export function nearLightXs(W: number): number[] {
  const xs = [30, W - 30];
  for (let x = 30 + 390; x < W - 230; x += 390) if (Math.abs(x - W / 2) > 170) xs.push(x);
  return xs;
}

function bikeSymbol(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = 'rgba(255,255,255,0.8)';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(-13, 5, 8, 0, Math.PI * 2);
  c.moveTo(21, 5);
  c.arc(13, 5, 8, 0, Math.PI * 2);
  c.moveTo(-13, 5);
  c.lineTo(-3, -7);
  c.lineTo(9, -7);
  c.lineTo(13, 5);
  c.moveTo(-3, -7);
  c.lineTo(1, 5);
  c.lineTo(9, -7);
  c.moveTo(9, -7);
  c.lineTo(11, -12);
  c.lineTo(15, -12);
  // direction chevron
  c.moveTo(34, -9);
  c.lineTo(44, 0);
  c.lineTo(34, 9);
  c.stroke();
  c.restore();
}

function farLight(c: Ctx, x: number) {
  const top = ROAD_TOP - 92;
  c.strokeStyle = '#191430';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x, ROAD_TOP - 2);
  c.lineTo(x, top + 8);
  c.quadraticCurveTo(x, top, x + 14, top);
  c.stroke();
  const glow = c.createRadialGradient(x + 15, top + 3, 1, x + 15, top + 3, 44);
  glow.addColorStop(0, 'rgba(255,226,160,0.95)');
  glow.addColorStop(0.2, 'rgba(255,200,120,0.35)');
  glow.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = glow;
  c.fillRect(x - 30, top - 42, 90, 90);
  pool(c, x + 15, ROAD_TOP + 24, 78, 20, 0.16);
}

function pool(c: Ctx, x: number, y: number, rx: number, ry: number, alpha: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 2, 0, 0, rx);
  g.addColorStop(0, `rgba(255,214,150,${alpha})`);
  g.addColorStop(1, 'rgba(255,214,150,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function dashes(c: Ctx, W: number, y: number, color: string) {
  c.fillStyle = color;
  for (let x = 8; x < W; x += 50) c.fillRect(x, y, 26, 2.5);
}

export function paintStreet(c: Ctx, W: number) {
  // far sidewalk + curb
  c.fillStyle = '#463e63';
  c.fillRect(0, HORIZON_Y, W, ROAD_TOP - HORIZON_Y);
  c.fillStyle = '#8a84a3';
  c.fillRect(0, ROAD_TOP - 3, W, 3);

  const road = c.createLinearGradient(0, ROAD_TOP, 0, ROAD_BOTTOM);
  road.addColorStop(0, '#2c2842');
  road.addColorStop(1, '#221f33');
  c.fillStyle = road;
  c.fillRect(0, ROAD_TOP, W, ROAD_BOTTOM - ROAD_TOP);

  dashes(c, W, 302, 'rgba(233,228,245,0.55)');
  c.fillStyle = '#e8b93a';
  c.fillRect(0, CENTER_LINE_Y - 3, W, 2.2);
  c.fillRect(0, CENTER_LINE_Y + 1.5, W, 2.2);

  // red transit lane with rails
  c.fillStyle = 'rgba(178,52,52,0.45)';
  c.fillRect(0, TRANSIT_TOP, W, TRANSIT_BOTTOM - TRANSIT_TOP);
  c.fillStyle = 'rgba(214,218,230,0.55)';
  c.fillRect(0, 406, W, 1.6);
  c.fillRect(0, 420, W, 1.6);
  c.fillStyle = 'rgba(255,255,255,0.5)';
  c.font = '800 13px system-ui, sans-serif';
  c.textAlign = 'center';
  for (let x = W / 2 - 420; x < W; x += 280) c.fillText('MUNI ONLY', x, TRANSIT_TOP + 22);

  // painted green bike lane
  c.fillStyle = '#2f9e5b';
  c.fillRect(0, BIKE_TOP, W, BIKE_BOTTOM - BIKE_TOP);
  c.fillStyle = 'rgba(12,60,34,0.22)';
  for (let x = 0; x < W; x += 14) c.fillRect(x, BIKE_TOP, 5, BIKE_BOTTOM - BIKE_TOP);
  c.fillStyle = '#f2eef9';
  c.fillRect(0, BIKE_TOP - 2.5, W, 2.5);
  c.fillRect(0, BIKE_BOTTOM, W, 2.5);
  for (let x = (W / 2) % 250; x < W; x += 250) bikeSymbol(c, x - 40, (BIKE_TOP + BIKE_BOTTOM) / 2);

  // curb + near sidewalk
  c.fillStyle = '#a7a1bd';
  c.fillRect(0, ROAD_BOTTOM, W, 5);
  c.fillStyle = '#5d5778';
  c.fillRect(0, ROAD_BOTTOM + 5, W, 4);
  const walk = c.createLinearGradient(0, ROAD_BOTTOM + 9, 0, WORLD_H);
  walk.addColorStop(0, '#514a6b');
  walk.addColorStop(1, '#2a2640');
  c.fillStyle = walk;
  c.fillRect(0, ROAD_BOTTOM + 9, W, WORLD_H - ROAD_BOTTOM - 9);
  c.strokeStyle = 'rgba(20,16,40,0.32)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let x = ((W / 2) % 96) - 192; x < W + 192; x += 96) {
    c.moveTo(x, ROAD_BOTTOM + 9);
    c.lineTo(W / 2 + (x - W / 2) * 1.5, WORLD_H);
  }
  c.moveTo(0, 646);
  c.lineTo(W, 646);
  c.stroke();

  for (let x = ((W / 2) % 230) - 115; x < W + 60; x += 230) farLight(c, x);
  for (const x of nearLightXs(W)) pool(c, x + (x < W / 2 ? 30 : -30), 500, 130, 34, 0.2);
}

/** Near-side streetlight, drawn in the depth pass so its pole overlaps the lanes behind it. */
export function drawNearLight(c: Ctx, x: number, W: number, clock: number) {
  const lean = x < W / 2 ? 1 : -1;
  const top = NEAR_LIGHT_Y - 246;
  c.strokeStyle = '#120e24';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, NEAR_LIGHT_Y);
  c.lineTo(x, top + 22);
  c.quadraticCurveTo(x, top, x + lean * 30, top);
  c.stroke();
  c.fillStyle = '#120e24';
  c.fillRect(x - 5, NEAR_LIGHT_Y - 8, 10, 10);
  const lx = x + lean * 32;
  const flicker = 0.92 + Math.sin(clock * 11 + x) * 0.04;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const glow = c.createRadialGradient(lx, top + 4, 1, lx, top + 4, 74);
  glow.addColorStop(0, `rgba(255,232,176,${flicker})`);
  glow.addColorStop(0.16, 'rgba(255,200,120,0.34)');
  glow.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = glow;
  c.fillRect(lx - 76, top - 72, 152, 152);
  c.restore();
}
