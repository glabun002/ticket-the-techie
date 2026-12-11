import { box, label, lights, shadow, wheels } from './cars';

type Ctx = CanvasRenderingContext2D;

// Same convention as cars.ts: facing +x, ground line at y = 0.

export function bot(c: Ctx, w: number, h: number, clock: number) {
  shadow(c, w);
  c.fillStyle = '#0e0c18';
  for (const x of [-w * 0.34, 0, w * 0.34]) {
    c.beginPath();
    c.arc(x, -4, 5, 0, Math.PI * 2);
    c.fill();
  }
  box(c, -w / 2, -h * 0.74, w, h * 0.62, 8, '#f4f1fa');
  c.fillStyle = '#19b6a3';
  c.fillRect(-w / 2, -h * 0.44, w, 5);
  box(c, -w / 2 + 2, -h * 0.82, w - 4, 7, 3, '#cfc9e0');
  c.fillStyle = Math.sin(clock * 5) > -0.8 ? '#19f0ff' : '#0c6f78';
  c.fillRect(w / 2 - 10, -h * 0.64, 6, 4);
  c.strokeStyle = '#c9c4da';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-w * 0.36, -h * 0.78);
  c.lineTo(-w * 0.36, -h * 1.5);
  c.stroke();
  c.fillStyle = '#ff7a1a';
  c.beginPath();
  c.moveTo(-w * 0.36, -h * 1.5);
  c.lineTo(-w * 0.36 + 12, -h * 1.42);
  c.lineTo(-w * 0.36, -h * 1.34);
  c.fill();
}

export function shuttle(c: Ctx, w: number, h: number, dir: number) {
  shadow(c, w);
  box(c, -w / 2, -h, w, h * 0.92, 10, '#f2f3f7');
  box(c, -w / 2 + 6, -h * 0.9, w - 24, h * 0.3, 5, '#141a2e');
  box(c, -w / 2 + 6, -h * 0.54, w - 44, h * 0.2, 4, '#1b2440');
  c.fillStyle = '#86bfe8';
  c.beginPath();
  c.moveTo(w / 2 - 15, -h * 0.9);
  c.lineTo(w / 2 - 3, -h * 0.82);
  c.lineTo(w / 2 - 3, -h * 0.4);
  c.lineTo(w / 2 - 15, -h * 0.4);
  c.fill();
  c.strokeStyle = '#3b7bff';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-w / 2 + 8, -h * 0.2);
  c.quadraticCurveTo(0, -h * 0.34, w / 2 - 10, -h * 0.18);
  c.stroke();
  label(c, 'WI-FI ONBOARD', -w * 0.08, -h * 0.75, dir, '700 7px system-ui, sans-serif', 'rgba(255,255,255,0.55)');
  wheels(c, h * 0.15, [-w * 0.33, -w * 0.21, w * 0.32]);
  lights(c, w, -h * 0.22);
}

export function muniBus(c: Ctx, w: number, h: number, dir: number) {
  shadow(c, w);
  box(c, -w / 2, -h, w, h * 0.92, 8, '#dfe1e8');
  c.fillStyle = '#c8102e';
  c.fillRect(-w / 2, -h * 0.4, w, h * 0.13);
  const pane = (w - 46) / 6;
  c.fillStyle = '#243150';
  for (let i = 0; i < 6; i++) c.fillRect(-w / 2 + 10 + i * pane, -h * 0.86, pane - 4, h * 0.36);
  c.fillStyle = '#86bfe8';
  c.fillRect(w / 2 - 20, -h * 0.86, 15, h * 0.42);
  box(c, w / 2 - 66, -h * 0.99, 44, 9, 2, '#0c0f1a');
  label(c, '38 GEARY', w / 2 - 44, -h * 0.99 + 5, dir, '800 6.5px system-ui, sans-serif', '#ffb03a');
  label(c, 'MUNI', -w * 0.18, -h * 0.335, dir, '900 8px system-ui, sans-serif', '#ffffff');
  wheels(c, h * 0.15, [-w * 0.32, w * 0.3]);
  lights(c, w, -h * 0.2);
}

export function streetcar(c: Ctx, w: number, h: number, dir: number) {
  shadow(c, w);
  c.strokeStyle = '#17132a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-w * 0.08, -h);
  c.lineTo(-w * 0.36, -h - 30);
  c.stroke();
  box(c, -w / 2, -h, w, h * 0.56, 14, '#f3e7c4');
  box(c, -w / 2, -h * 0.56, w, h * 0.5, 9, '#1f7a52');
  c.fillStyle = '#e8b93a';
  c.fillRect(-w / 2, -h * 0.58, w, 3);
  const pane = (w - 30) / 7;
  c.fillStyle = '#2a3654';
  for (let i = 0; i < 7; i++) c.fillRect(-w / 2 + 14 + i * pane, -h * 0.9, pane - 4, h * 0.27);
  label(c, 'F MARKET', 0, -h * 0.36, dir, '800 8px system-ui, sans-serif', '#f3e7c4');
  c.fillStyle = '#fff3c4';
  c.beginPath();
  c.arc(w / 2 - 5, -h * 0.3, 4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#17132a';
  c.fillRect(-w * 0.36, -8, w * 0.2, 8);
  c.fillRect(w * 0.16, -8, w * 0.2, 8);
}

export function towTruck(c: Ctx, w: number, h: number, clock: number) {
  shadow(c, w);
  c.fillStyle = '#3a3550';
  c.fillRect(-w / 2, -h * 0.5, w * 0.62, h * 0.26);
  box(c, w * 0.08, -h, w * 0.4, h * 0.78, 6, '#f2b632');
  c.fillStyle = '#a9dcff';
  c.fillRect(w * 0.28, -h * 0.9, w * 0.16, h * 0.3);
  c.strokeStyle = '#f2b632';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-w * 0.06, -h * 0.5);
  c.lineTo(-w * 0.44, -h * 1.05);
  c.stroke();
  c.fillStyle = Math.sin(clock * 16) > 0 ? '#ffd166' : '#ff5a4a';
  c.fillRect(w * 0.2, -h - 5, 12, 5);
  wheels(c, h * 0.2, [-w * 0.3, w * 0.3]);
  lights(c, w, -h * 0.36);
}
