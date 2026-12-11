type Ctx = CanvasRenderingContext2D;

// Every vehicle is drawn facing +x with its ground line at y = 0.

export function shadow(c: Ctx, w: number) {
  c.fillStyle = 'rgba(8,6,20,0.4)';
  c.beginPath();
  c.ellipse(0, 1, w * 0.54, 5.5, 0, 0, Math.PI * 2);
  c.fill();
}

export function wheels(c: Ctx, r: number, xs: number[]) {
  for (const x of xs) {
    c.fillStyle = '#0e0c18';
    c.beginPath();
    c.arc(x, -r + 1, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#8f8aa6';
    c.beginPath();
    c.arc(x, -r + 1, r * 0.42, 0, Math.PI * 2);
    c.fill();
  }
}

export function lights(c: Ctx, w: number, y: number, beam = true) {
  c.fillStyle = '#fff3c4';
  c.fillRect(w / 2 - 5, y - 3, 5, 6);
  c.fillStyle = '#ff4d4d';
  c.fillRect(-w / 2, y - 3, 4, 6);
  if (!beam) return;
  const g = c.createLinearGradient(w / 2, 0, w / 2 + 50, 0);
  g.addColorStop(0, 'rgba(255,240,180,0.34)');
  g.addColorStop(1, 'rgba(255,240,180,0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(w / 2, y - 3);
  c.lineTo(w / 2 + 50, y - 12);
  c.lineTo(w / 2 + 50, y + 15);
  c.lineTo(w / 2, y + 3);
  c.fill();
}

export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function poly(c: Ctx, fill: string, pts: number[]) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
}

export function sedan(c: Ctx, w: number, h: number, body: string, glass = '#a9dcff') {
  shadow(c, w);
  box(c, -w / 2, -h * 0.62, w, h * 0.5, h * 0.16, body);
  poly(c, body, [-w * 0.36, -h * 0.58, -w * 0.22, -h, w * 0.14, -h, w * 0.32, -h * 0.58]);
  poly(c, glass, [-w * 0.3, -h * 0.6, -w * 0.2, -h * 0.93, -w * 0.03, -h * 0.93, -w * 0.03, -h * 0.6]);
  poly(c, glass, [w * 0.01, -h * 0.6, w * 0.01, -h * 0.93, w * 0.12, -h * 0.93, w * 0.26, -h * 0.6]);
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.fillRect(-w / 2 + 5, -h * 0.5, w - 10, 1.5);
  wheels(c, h * 0.19, [-w * 0.29, w * 0.29]);
  lights(c, w, -h * 0.42);
}

export function suv(c: Ctx, w: number, h: number, body: string) {
  shadow(c, w);
  box(c, -w / 2, -h * 0.66, w, h * 0.55, 7, body);
  poly(c, body, [-w * 0.46, -h * 0.62, -w * 0.42, -h, w * 0.2, -h, w * 0.36, -h * 0.62]);
  c.fillStyle = '#77738a';
  c.fillRect(-w * 0.38, -h - 3, w * 0.52, 2.5);
  const tint = '#4a5a82';
  poly(c, tint, [-w * 0.41, -h * 0.64, -w * 0.38, -h * 0.94, -w * 0.2, -h * 0.94, -w * 0.2, -h * 0.64]);
  poly(c, tint, [-w * 0.17, -h * 0.64, -w * 0.17, -h * 0.94, w * 0.01, -h * 0.94, w * 0.01, -h * 0.64]);
  poly(c, '#8fc3ec', [w * 0.04, -h * 0.64, w * 0.04, -h * 0.94, w * 0.18, -h * 0.94, w * 0.31, -h * 0.64]);
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(-w / 2 + 4, -h * 0.42, w - 8, 1.5);
  wheels(c, h * 0.2, [-w * 0.3, w * 0.3]);
  lights(c, w, -h * 0.48);
}

/** Mirror-safe label: un-flips text on vehicles travelling right-to-left. */
export function label(c: Ctx, text: string, x: number, y: number, dir: number, font: string, fill: string) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.font = font;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = fill;
  c.fillText(text, 0, 0);
  c.restore();
}
