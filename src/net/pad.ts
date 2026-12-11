import type { Aim, PadFx } from '../game/types';
import { supabase } from '../lib/supabase';
import { padTopic, type Presence, type RoundMsg, stateTopic } from './room';

export interface Seat {
  /** 0..7 controller slot, -1 for Crowd Mode, null until the host has seated this phone. */
  slot: number | null;
  hostPresent: boolean;
}

export interface PadHandlers {
  onSeat: (seat: Seat) => void;
  onStatus: (online: boolean) => void;
  onRound: (msg: RoundMsg) => void;
  onFx: (fx: PadFx) => void;
}

export interface PadRoom {
  aim: (aim: Aim) => void;
  end: () => void;
  throwNow: (aim: Aim) => void;
  horn: (taps: number) => void;
  rename: (initials: string) => void;
  close: () => void;
}

/** Realtime closes a channel whose client tracks presence too often, so space the calls out. */
const TRACK_GAP_MS = 5000;

/** Phone side of a party room: announce ourselves, learn our seat, stream aim, receive feedback. */
export function joinRoom(code: string, me: { id: string; initials: string }, on: PadHandlers): PadRoom | null {
  if (!supabase) return null;
  const client = supabase;
  const joinedAt = Date.now();
  let initials = me.initials;

  const state = client.channel(stateTopic(code), { config: { presence: { key: me.id } } });
  const pad = client.channel(padTopic(code, me.id), { config: { broadcast: { self: false } } });
  const joined = () => String(state.state) === 'joined';

  let trackedAt = -Infinity;
  let trackTimer = 0;
  const announce = () => {
    window.clearTimeout(trackTimer);
    trackTimer = window.setTimeout(
      () => {
        if (!joined()) return;
        trackedAt = performance.now();
        void state.track({ role: 'pad', id: me.id, initials, joinedAt });
      },
      Math.max(0, trackedAt + TRACK_GAP_MS - performance.now()),
    );
  };

  let seat: Seat = { slot: null, hostPresent: false };
  const setSeat = (next: Seat) => {
    if (next.slot === seat.slot && next.hostPresent === seat.hostPresent) return;
    seat = next;
    on.onSeat(seat);
  };

  state
    .on('presence', { event: 'sync' }, () => {
      // Presence says whether the big screen is there; the seat itself comes with its broadcasts.
      const host = (state.presenceState<Presence>().host ?? []).some((m) => m.role === 'host');
      setSeat(host ? { hostPresent: true, slot: seat.slot } : { hostPresent: false, slot: null });
    })
    .on('broadcast', { event: 'round' }, ({ payload }) => {
      const msg = payload as RoundMsg;
      const slot = msg.seats?.[me.id];
      setSeat({ hostPresent: true, slot: typeof slot === 'number' ? slot : null });
      on.onRound(msg);
    })
    .subscribe((status) => {
      on.onStatus(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') announce();
    });

  pad.on('broadcast', { event: 'fx' }, ({ payload }) => on.onFx(payload as PadFx)).subscribe();

  // Self-heal: after a reconnect, put our presence back so the host seats us again.
  const heal = window.setInterval(() => {
    if (!joined()) return;
    on.onStatus(true);
    if (!state.presenceState<Presence>()[me.id]?.length) announce();
  }, 10000);

  const send = (event: string, payload: object) => void pad.send({ type: 'broadcast', event, payload });

  return {
    aim: (aim) => send('aim', aim),
    end: () => send('end', {}),
    throwNow: (aim) => send('throw', aim),
    horn: (taps) => send('horn', { n: taps }),
    rename: (next) => {
      initials = next;
      announce();
    },
    close: () => {
      window.clearInterval(heal);
      window.clearTimeout(trackTimer);
      void client.removeChannel(state);
      void client.removeChannel(pad);
    },
  };
}
