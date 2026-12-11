import { hoodById } from '../game/constants';
import type { RoundResult } from '../game/types';

const W = 720;
const INK = '#1b1433';
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

type Ctx = CanvasRenderingContext2D;

function field(c: Ctx, label: string, value: string, x: number, y: number) {
  c.textAlign = 'left';
  c.fillStyle = 'rgba(27,20,51,0.55)';
  c.font = `700 15px ${FONT}`;
  c.fillText(label, x, y);
  c.fillStyle = INK;
  c.font = `800 26px ${MONO}`;
  c.fillText(value, x, y + 32);
}

function paint(c: Ctx, r: RoundResult, room: string | null, id: string, H: number) {
  const party = r.mode === 'party';
  const now = new Date();

  // orange ticket stock with a cream face
  c.fillStyle = '#ff7a1a';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff4e0';
  c.beginPath();
  c.roundRect(20, 20, W - 40, H - 40, 20);
  c.fill();

  // header band
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(20, 20, W - 40, 150, [20, 20, 0, 0]);
  c.fill();
  c.textAlign = 'left';
  c.fillStyle = '#8fd6a1';
  c.font = `800 16px ${FONT}`;
  c.fillText('TICKET THE TECHIE  ·  ENFORCEMENT DIVISION', 52, 66);
  c.fillStyle = '#fff4e0';
  c.font = `900 46px ${FONT}`;
  c.fillText('SFMTA VIOLATION', 52, 116);
  c.fillStyle = '#ff7a1a';
  c.fillText('CITATION', 52 + c.measureText('SFMTA VIOLATION ').width, 116);
  c.fillStyle = 'rgba(255,244,224,0.7)';
  c.font = `700 15px ${MONO}`;
  c.fillText(`NO. ${id}`, 52, 148);

  field(c, 'OFFICER', party ? `ROOM ${room ?? '----'}` : r.initials, 52, 214);
  field(c, 'BEAT', hoodById(r.hood).name.toUpperCase(), 300, 214);
  field(c, 'DATE', now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase(), 52, 296);
  field(c, 'SHIFT', '45 SECONDS', 300, 296);
  field(c, 'TIME', now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), 530, 296);

  c.strokeStyle = 'rgba(27,20,51,0.35)';
  c.setLineDash([8, 8]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(52, 362);
  c.lineTo(W - 52, 362);
  c.stroke();
  c.setLineDash([]);

  c.fillStyle = 'rgba(27,20,51,0.55)';
  c.font = `700 15px ${FONT}`;
  c.fillText('VIOLATION', 52, 400);
  c.fillStyle = INK;
  c.font = `800 22px ${FONT}`;
  c.fillText('Double parking in a bike lane while disrupting', 52, 432);

  c.fillStyle = 'rgba(27,20,51,0.55)';
  c.font = `700 15px ${FONT}`;
  c.fillText(party ? 'TEAM ENFORCEMENT SCORE' : 'ENFORCEMENT SCORE', 52, 490);
  c.fillStyle = '#e25e00';
  c.font = `900 118px ${FONT}`;
  c.fillText(r.score.toLocaleString(), 48, 600);

  const accuracy = r.tosses ? Math.round((r.hits / r.tosses) * 100) : 0;
  const stats: [string, string][] = [
    ['CITATIONS', String(r.hits)],
    ['ACCURACY', `${accuracy}%`],
    [party ? 'OFFICERS' : 'BEST STREAK', String(party ? r.players.length : r.bestStreak)],
    ['TOW TRUCKS', String(r.tows)],
  ];
  stats.forEach(([label, value], i) => field(c, label, value, 52 + i * 160, 660));

  let y = 760;
  if (party) {
    [...r.players]
      .sort((a, b) => b.score - a.score)
      .forEach((p, i) => {
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(64, y - 8, 10, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = INK;
        c.textAlign = 'left';
        c.font = `800 24px ${MONO}`;
        c.fillText(`${i + 1}. ${p.initials}`, 88, y);
        c.font = `600 18px ${FONT}`;
        c.fillText(`${p.hits} citations`, 250, y);
        c.textAlign = 'right';
        c.font = `800 24px ${MONO}`;
        c.fillText(p.score.toLocaleString(), W - 52, y);
        y += 44;
      });
    y += 10;
  }

  c.textAlign = 'left';
  if (r.muniHits > 0) {
    c.fillStyle = '#b3261e';
    c.font = `700 17px ${FONT}`;
    c.fillText(`Also ticketed Muni ${r.muniHits}x. Internal Affairs has been notified.`, 52, y);
  }

  // barcode + disclaimer
  let x = 52;
  c.fillStyle = INK;
  for (let i = 0; x < W - 52; i++) {
    const w = 2 + ((id.charCodeAt(i % id.length) + i * 7) % 5);
    if (i % 2 === 0) c.fillRect(x, H - 128, w, 46);
    x += w;
  }
  c.fillStyle = 'rgba(27,20,51,0.6)';
  c.font = `600 14px ${FONT}`;
  c.fillText('Novelty receipt from a game. Not a real citation. Nothing is owed and no vehicles were towed.', 52, H - 52);
}

/**
 * Render the round as an "SFMTA Violation Citation" on an offscreen canvas
 * (never added to the page) and hand it to the browser as a PNG download.
 */
export async function downloadCitation(result: RoundResult, room: string | null) {
  const H = 900 + (result.mode === 'party' ? result.players.length * 44 + 10 : 0);
  const id = `TTT-${Date.now().toString(36).toUpperCase()}`;

  let blob: Blob | null = null;
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(W, H);
    const c = canvas.getContext('2d');
    if (c) {
      paint(c as unknown as Ctx, result, room, id, H);
      blob = await canvas.convertToBlob({ type: 'image/png' });
    }
  }
  if (!blob) {
    // Older browsers: a detached <canvas> does the same job.
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');
    if (!c) return;
    paint(c, result, room, id, H);
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  }
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sfmta-citation-${id}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
