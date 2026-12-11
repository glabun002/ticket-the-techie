import { ORIGIN_Y, TOSS_COOLDOWN } from '../constants';
import { nextMultiplier } from '../sim/scoring';
import { apexFor, landingPoint, tossOrigin } from '../sim/tickets';
import type { Aim, Game, Player } from '../types';

type Ctx = CanvasRenderingContext2D;

/** The orange citation. `flip` squashes it vertically to fake a tumble. */
export function drawTicketShape(c: Ctx, x: number, y: number, rot: number, size = 1, flip = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(size, size * flip);
  c.fillStyle = '#ff7a1a';
  c.strokeStyle = '#b84a00';
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(-7, -11, 14, 22, 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff4e0';
  c.fillRect(-4.5, -8, 9, 3);
  c.fillStyle = '#7a2f00';
  c.fillRect(-4.5, -2, 9, 1.4);
  c.fillRect(-4.5, 1.5, 9, 1.4);
  c.fillRect(-4.5, 5, 6, 1.4);
  c.restore();
}

export function drawLitter(c: Ctx, g: Game) {
  for (const l of g.litter) {
    c.globalAlpha = Math.max(0, 1 - l.age / 2.2) * 0.85;
    drawTicketShape(c, l.x, l.y, l.rot, 0.8, 0.45);
  }
  c.globalAlpha = 1;
}

export function drawTickets(c: Ctx, g: Game) {
  for (const k of g.tickets) {
    const t = Math.min(k.t, 1);
    c.fillStyle = `rgba(8,6,20,${0.34 - (k.z / k.apex) * 0.2})`;
    c.beginPath();
    c.ellipse(k.x, k.y + 3, 9, 3.5, 0, 0, Math.PI * 2);
    c.fill();
    if (k.color) {
      // Party mode: a neon halo says whose ticket this is.
      c.strokeStyle = k.color;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(k.x, k.y - k.z, 16, 0, Math.PI * 2);
      c.stroke();
    }
    const flip = Math.cos(k.spin * 1.3);
    drawTicketShape(c, k.x, k.y - k.z, k.spin * 0.5, 1.3 - t * 0.4, Math.abs(flip) < 0.3 ? 0.3 : flip);
  }
}

/** Dotted arc preview plus the dashed landing ring, in the player's color. */
function drawRing(c: Ctx, g: Game, aim: Aim, p: Player | null) {
  const o = tossOrigin(g, p);
  const l = landingPoint(g, aim, p);
  const apex = apexFor(l.dist);
  const hot = aim.power > 0.97;
  const color = p ? p.color : hot ? '#ffd166' : '#ffffff';

  c.fillStyle = color;
  c.globalAlpha = 0.75;
  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    c.beginPath();
    c.arc(o.x + (l.x - o.x) * t, o.y + (l.y - o.y) * t - 4 * apex * t * (1 - t), 2.1, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;

  c.save();
  c.translate(l.x, l.y);
  c.lineWidth = 5;
  c.strokeStyle = 'rgba(10,6,24,0.5)';
  c.setLineDash([8, 6]);
  c.lineDashOffset = -g.clock * 36;
  c.beginPath();
  c.arc(0, 0, 21, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2.8;
  c.strokeStyle = color;
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#ff7a1a';
  c.beginPath();
  c.arc(0, 0, 3.4, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.textBaseline = 'middle';
  if (p) {
    c.font = '900 12px ui-monospace, Menlo, monospace';
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(10,6,24,0.85)';
    c.strokeText(p.initials, l.x, l.y - 32);
    c.fillStyle = color;
    c.fillText(p.initials, l.x, l.y - 32);
  } else {
    c.font = '800 13px system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillStyle = hot ? '#ffd166' : 'rgba(255,255,255,0.9)';
    c.fillText(`${Math.round(aim.power * 100)}%`, o.x + 44, o.y + 4);
  }
}

export function drawAim(c: Ctx, g: Game) {
  // Phone rings also show before the shift, so players can see their phone is connected.
  if (g.phase !== 'over') for (const p of g.players) if (p.aim) drawRing(c, g, p.aim, p);
  if (g.phase === 'playing' && g.aim) drawRing(c, g, g.aim, null);
}

/** Party mode: a neon launcher per phone, with initials, score and streak. */
function drawLauncher(c: Ctx, g: Game, p: Player) {
  const o = tossOrigin(g, p);
  c.save();
  c.translate(o.x, o.y + 44);
  c.shadowColor = p.color;
  c.shadowBlur = 14;
  c.fillStyle = '#17122e';
  c.strokeStyle = p.color;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 22, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.shadowBlur = 0;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = p.color;
  c.font = '900 13px ui-monospace, Menlo, monospace';
  c.fillText(p.initials, 0, 1);
  c.fillStyle = '#fff7ea';
  c.font = '800 13px system-ui, sans-serif';
  const mult = nextMultiplier(p);
  c.fillText(`${p.score.toLocaleString()}${mult > 1 ? `  ×${mult}` : ''}`, 0, 38);
  c.restore();

  if (g.phase !== 'playing' || g.timeLeft <= 0 || g.clock - p.lastToss < TOSS_COOLDOWN) return;
  const pull = p.aim ? p.aim.power * 18 : 0;
  const a = p.aim?.angle ?? 0;
  drawTicketShape(c, o.x - Math.sin(a) * pull, ORIGIN_Y + Math.cos(a) * pull, a, 1.2);
}

/** Solo mode: the parking-enforcement cart you toss from, seen from behind. */
function drawSoloCart(c: Ctx, g: Game) {
  const x = g.view.w / 2;
  c.save();
  c.translate(x, ORIGIN_Y + 70);
  c.fillStyle = 'rgba(8,6,20,0.45)';
  c.beginPath();
  c.ellipse(0, 2, 44, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#0e0c18';
  c.fillRect(-36, -18, 11, 20);
  c.fillRect(25, -18, 11, 20);
  c.fillStyle = '#f2f0f7';
  c.beginPath();
  c.roundRect(-31, -58, 62, 52, 11);
  c.fill();
  c.fillStyle = '#26345e';
  c.beginPath();
  c.roundRect(-22, -51, 44, 19, 5);
  c.fill();
  c.fillStyle = '#ff7a1a';
  c.fillRect(-31, -26, 62, 6);
  c.fillStyle = '#1d6fd1';
  c.fillRect(-31, -19, 62, 2.5);
  c.fillStyle = '#ff4d4d';
  c.fillRect(-28, -13, 8, 4);
  c.fillRect(20, -13, 8, 4);
  c.fillStyle = '#26345e';
  c.font = '800 7px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('SFMTA', 0, -10.5);
  const blink = Math.sin(g.clock * 7) > 0;
  c.fillStyle = blink ? '#ffc94a' : '#a8741a';
  c.beginPath();
  c.arc(0, -58, 5, Math.PI, 0);
  c.fill();
  if (blink) {
    c.globalCompositeOperation = 'lighter';
    const glow = c.createRadialGradient(0, -60, 1, 0, -60, 26);
    glow.addColorStop(0, 'rgba(255,200,80,0.55)');
    glow.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = glow;
    c.fillRect(-26, -86, 52, 52);
  }
  c.restore();

  // The next citation, held ready at the toss origin; it draws back as you aim.
  if (g.phase !== 'playing' || g.cooldown > 0 || g.timeLeft <= 0) return;
  const pull = g.aim ? g.aim.power * 18 : 0;
  const a = g.aim?.angle ?? 0;
  drawTicketShape(c, x - Math.sin(a) * pull, ORIGIN_Y + Math.cos(a) * pull, a, 1.3);
}

export function drawCart(c: Ctx, g: Game) {
  // The cart is always there for the mouse; phones that join get a launcher on either side of it.
  drawSoloCart(c, g);
  for (const p of g.players) drawLauncher(c, g, p);
  if (g.mode !== 'party' || g.phase === 'attract') return;
  // In a party the HUD shows the team total, so the mouse player's own score sits by the cart.
  const mult = nextMultiplier(g.local);
  c.save();
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = '#ff9a4a';
  c.font = '900 12px ui-monospace, Menlo, monospace';
  c.fillText(g.initials, g.view.w / 2 + 46, ORIGIN_Y + 34);
  c.fillStyle = '#fff7ea';
  c.font = '800 13px system-ui, sans-serif';
  c.fillText(`${g.local.score.toLocaleString()}${mult > 1 ? `  ×${mult}` : ''}`, g.view.w / 2 + 46, ORIGIN_Y + 52);
  c.restore();
}
