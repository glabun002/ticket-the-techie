import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import type { RosterEntry } from '../net/host';
import { joinUrl } from '../net/room';
import './join.css';

const QUIET = 2; // light modules around the code, so it scans against the dusk sky

/**
 * The always-on way in: a compact QR code, the room code and a phone count in the top-right
 * corner, below the HUD and above the street. It can be tucked away into a small pill.
 */
export function JoinBadge({ code, roster }: { code: string; roster: RosterEntry[] }) {
  const [open, setOpen] = useState(() => window.innerWidth >= 720);
  const qr = useRef<HTMLCanvasElement>(null);
  const url = joinUrl(code);
  const phones = roster.length;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

  useEffect(() => {
    const canvas = qr.current;
    if (!open || !canvas) return;
    // Whole CSS pixels per module, drawn at device resolution: small, but crisp enough to scan.
    const modules = QRCode.create(url, { errorCorrectionLevel: 'L' }).modules.size + QUIET * 2;
    const target = Math.min(116, Math.max(84, window.innerHeight * 0.14));
    const px = Math.max(2, Math.round(target / modules));
    const dpr = Math.ceil(window.devicePixelRatio || 1);
    void QRCode.toCanvas(canvas, url, {
      errorCorrectionLevel: 'L',
      margin: QUIET,
      scale: px * dpr,
      color: { dark: '#1b1433', light: '#fff7ea' },
    }).then(() => {
      canvas.style.width = canvas.style.height = `${modules * px}px`;
    });
  }, [open, url]);

  if (!open) {
    return (
      <button className="join-pill" type="button" onClick={() => setOpen(true)}>
        Join via QR
        {phones > 0 && <b>{phones}</b>}
      </button>
    );
  }

  return (
    <aside className="join" aria-label={`Scan to join room ${code} from a phone`}>
      <button className="join-x" type="button" aria-label="Hide the join code" onClick={() => setOpen(false)}>
        ×
      </button>
      <canvas ref={qr} />
      <div className="join-meta">
        <span className="join-code">{code}</span>
        <span className={phones > 0 ? 'join-count on' : 'join-count'}>
          {phones} {phones === 1 ? 'phone' : 'phones'}
        </span>
      </div>
      {local && <p className="join-warn">localhost: phones need the LAN or deployed URL</p>}
    </aside>
  );
}
