import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import { synth } from '../game/audio';
import { aimFromDrag, FLICK_MS, flickBoost } from '../game/input';
import { NEON } from '../game/sim/party';
import type { Aim, PadFx } from '../game/types';
import { joinRoom, type PadRoom, type Seat } from '../net/pad';
import type { RoundMsg } from '../net/room';
import { cleanInitials, loadPrefs, savePrefs } from './storage';
import './pad.css';

const AIM_HZ = 8;
const HORN_BATCH_MS = 2000;

/** Stable per tab. Not crypto.randomUUID: that needs HTTPS, and LAN dev servers are plain HTTP. */
function padId() {
  const key = 'ttt.pad.id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}

const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
const randomTag = () => pick('BCDFGHJKLMNPRSTVWZ') + pick('AEIOU') + pick('BCDFGHJKLMNPRSTVWZ');

function fxLabel(fx: PadFx) {
  const mult = fx.mult > 1 ? ` ×${fx.mult}` : '';
  switch (fx.kind) {
    case 'hit':
      return `+${fx.points}${mult}`;
    case 'snag':
      return `WIPER SNAG! +${fx.points}${mult}`;
    case 'tow':
      return `TOW TRUCK! +${fx.points}`;
    case 'muni':
      return `THAT WAS MUNI ${fx.points}`;
    default:
      return 'MISS';
  }
}

/** The phone controller: the only thing rendered at ?room=CODE&role=pad. */
export function Pad({ code }: { code: string }) {
  const [me] = useState(() => ({ id: padId(), initials: loadPrefs().initials || randomTag() }));
  const [initials, setInitials] = useState(me.initials);
  const [seat, setSeat] = useState<Seat>({ slot: null, hostPresent: false });
  const [online, setOnline] = useState(false);
  const [round, setRound] = useState<RoundMsg | null>(null);
  const [score, setScore] = useState(0);
  const [fx, setFx] = useState<(PadFx & { key: number }) | null>(null);
  const [aim, setAim] = useState<Aim | null>(null);
  const [launches, setLaunches] = useState(0);
  const [taps, setTaps] = useState(0);

  const room = useRef<PadRoom | null>(null);
  const live = useRef({
    start: null as { x: number; y: number; t: number; id: number } | null,
    aim: null as Aim | null,
    sent: false,
    taps: 0,
  });

  useEffect(() => {
    const r = joinRoom(code, me, {
      onSeat: setSeat,
      onStatus: setOnline,
      onRound: (msg) => {
        setRound(msg);
        const mine = msg.scores?.[me.id];
        if (typeof mine === 'number') setScore(mine);
      },
      onFx: (f) => {
        // Impact feedback: flash, chime, and a buzz where the phone supports it.
        setFx({ ...f, key: performance.now() });
        setScore(f.score);
        synth.play({ name: f.kind, n: f.mult });
        if (f.kind !== 'miss') navigator.vibrate?.(f.kind === 'muni' ? [60, 40, 120] : 35);
      },
    });
    room.current = r;

    // Aim goes out at a steady 8Hz while dragging; the big screen eases between samples.
    const aimTimer = window.setInterval(() => {
      if (!live.current.aim) return;
      r?.aim(live.current.aim);
      live.current.sent = true;
    }, 1000 / AIM_HZ);
    // Crowd foghorn taps are batched into one message every 2 seconds.
    const hornTimer = window.setInterval(() => {
      if (live.current.taps === 0) return;
      r?.horn(live.current.taps);
      live.current.taps = 0;
      setTaps(0);
    }, HORN_BATCH_MS);

    return () => {
      window.clearInterval(aimTimer);
      window.clearInterval(hornTimer);
      r?.close();
    };
  }, [code, me]);

  const rename = (value: string) => {
    const next = cleanInitials(value);
    setInitials(next);
    if (next.length !== 3) return;
    room.current?.rename(next);
    savePrefs({ ...loadPrefs(), initials: next });
  };

  const seated = seat.slot !== null && seat.slot >= 0;
  const crowd = seat.slot === -1;
  const color = seated ? NEON[seat.slot as number] : '#cfe9ff';

  const stop = () => {
    if (live.current.sent) room.current?.end();
    live.current.start = null;
    live.current.aim = null;
    live.current.sent = false;
    setAim(null);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    synth.unlock();
    if (!seated) return;
    live.current.start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current.start;
    if (!s || e.pointerId !== s.id) return;
    const next = aimFromDrag(e.clientX - s.x, e.clientY - s.y);
    if (!next && live.current.sent) {
      room.current?.end();
      live.current.sent = false;
    }
    live.current.aim = next;
    setAim(next);
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current.start;
    if (!s || e.pointerId !== s.id) return;
    const final = aimFromDrag(e.clientX - s.x, e.clientY - s.y);
    if (final) {
      // Fire immediately on release; do not wait for the next 8Hz tick.
      room.current?.throwNow(performance.now() - s.t < FLICK_MS ? flickBoost(final) : final);
      live.current.sent = false;
      synth.play({ name: 'toss' });
      setLaunches((n) => n + 1);
    }
    stop();
  };

  const honk = () => {
    synth.unlock();
    synth.play({ name: 'honk' });
    live.current.taps++;
    setTaps(live.current.taps);
  };

  const status = !online
    ? 'Connecting...'
    : !seat.hostPresent
      ? `Waiting for the big screen to open room ${code}`
      : seat.slot === null
        ? 'Finding you a seat...'
        : round?.phase === 'playing'
          ? `${round.timeLeft}s left${crowd ? '' : ' · drag up and release'}`
          : round?.phase === 'over'
            ? 'Shift over. Look at the big screen'
            : "You're in. Waiting for the host to start";

  return (
    <div className="pad" style={{ '--me': color } as CSSProperties}>
      <header className="pad-top">
        <div className="pad-room">
          Room <b>{code}</b>
        </div>
        <input
          className="pad-name"
          value={initials}
          onChange={(e) => rename(e.target.value)}
          maxLength={3}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Your three-letter initials"
        />
        <div className="pad-score">{crowd ? 'Crowd' : score.toLocaleString()}</div>
      </header>
      <p className="pad-status">{status}</p>

      {crowd ? (
        <div className="pad-crowd">
          <p className="pad-crowd-title">Karl the Fog Crowd Mode</p>
          <p className="pad-crowd-copy">
            All 8 launchers are taken. Hammer the foghorn to whip up the wind on the big screen.
          </p>
          <button className="horn" type="button" onPointerDown={honk}>
            Foghorn
            <small>{taps > 0 ? `${taps} queued` : 'tap!'}</small>
          </button>
        </div>
      ) : (
        <div
          className="pad-surface"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={stop}
        >
          <div className="pad-zone" />
          {aim && (
            <div
              className="pad-arrow"
              style={{ height: `${aim.power * 44}%`, transform: `translateX(-50%) rotate(${aim.angle}rad)` }}
            >
              <span className="pad-ring" />
              <span className="pad-power">{Math.round(aim.power * 100)}%</span>
            </div>
          )}
          <div
            className="pad-ticket"
            style={
              aim
                ? {
                    transform: `translate(-50%, 50%) translate(${-Math.sin(aim.angle) * aim.power * 22}px, ${
                      Math.cos(aim.angle) * aim.power * 22
                    }px) rotate(${aim.angle}rad)`,
                  }
                : undefined
            }
          />
          {launches > 0 && <div key={launches} className="pad-ticket fly" />}
          <p className="pad-hint">{seated ? 'Drag up anywhere, then let go' : ''}</p>
        </div>
      )}

      {fx && (
        <div key={fx.key} className={`pad-flash ${fx.kind}`}>
          <span>{fxLabel(fx)}</span>
        </div>
      )}
    </div>
  );
}
