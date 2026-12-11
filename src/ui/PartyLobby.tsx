import QRCode from 'qrcode';
import { useEffect, useRef } from 'react';
import { hoodById } from '../game/constants';
import { MAX_PLAYERS, NEON } from '../game/sim/party';
import type { HoodId } from '../game/types';
import type { RosterEntry } from '../net/host';
import { joinUrl } from '../net/room';
import './party.css';

interface Props {
  code: string;
  hood: HoodId;
  roster: RosterEntry[];
  onStart: () => void;
  onExit: () => void;
}

export function PartyLobby({ code, hood, roster, onStart, onExit }: Props) {
  const qr = useRef<HTMLCanvasElement>(null);
  const url = joinUrl(code);

  useEffect(() => {
    if (!qr.current) return;
    void QRCode.toCanvas(qr.current, url, {
      width: 208,
      margin: 1,
      color: { dark: '#1b1433', light: '#fff7ea' },
    });
  }, [url]);

  // A QR code pointing at localhost only works on this machine.
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const players = roster.filter((r) => r.slot >= 0);
  const crowd = roster.length - players.length;

  return (
    <div className="overlay">
      <div className="card lobby">
        <div className="lobby-qr">
          <canvas ref={qr} width={208} height={208} aria-label={`QR code to join room ${code}`} />
        </div>
        <div className="lobby-main">
          <p className="eyebrow">Party mode · {hoodById(hood).name}</p>
          <p className="lobby-code" aria-label={`Room code ${code}`}>
            {code}
          </p>
          <p className="lobby-url">
            {local
              ? "Phones can't reach localhost. Open this page from your LAN address or a deployed URL, then host again."
              : 'Scan to turn your phone into a ticket launcher'}
          </p>

          <ul className="seats">
            {Array.from({ length: MAX_PLAYERS }, (_, slot) => {
              const p = players.find((r) => r.slot === slot);
              return (
                <li
                  key={slot}
                  className={p ? 'seat taken' : 'seat'}
                  style={{ borderColor: NEON[slot], color: NEON[slot], boxShadow: p ? `0 0 12px ${NEON[slot]}` : undefined }}
                >
                  {p ? p.initials : slot + 1}
                </li>
              );
            })}
          </ul>
          <p className="lobby-count">
            {players.length} of {MAX_PLAYERS} controllers
            {crowd > 0 ? ` · ${crowd} in Karl the Fog's crowd` : ''}
          </p>

          <button className="go" type="button" disabled={players.length === 0} onClick={onStart}>
            {players.length === 0 ? 'Waiting for players' : 'Start shift'}
          </button>
          <button className="link" type="button" onClick={onExit}>
            Exit party mode
          </button>
        </div>
      </div>
    </div>
  );
}
