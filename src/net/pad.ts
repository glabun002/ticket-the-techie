import type { Aim, PadFx } from '../game/types';
import { supabase } from '../lib/supabase';
import { type HostPresence, padTopic, type Presence, type RoundMsg, stateTopic } from './room';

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

/** Phone side of a party room: announce ourselves, learn our seat, stream aim, receive feedback. */
export function joinRoom(code: string, me: { id: string; initials: string }, on: PadHandlers): PadRoom | null {
  if (!supabase) return null;
  const client = supabase;
  const joinedAt = Date.now();
  let initials = me.initials;

  const state = client.channel(stateTopic(code), { config: { presence: { key: me.id } } });
  const pad = client.channel(padTopic(code, me.id), { config: { broadcast: { self: false } } });

  const joined = () => String(state.state) === 'joined';
  const announce = () => {
    if (joined()) void state.track({ role: 'pad', id: me.id, initials, joinedAt });
  };

  // The seat arrives two ways: the host's presence payload, and its once-a-second round broadcast.
  let seat: Seat = { slot: null, hostPresent: false };
  const setSeat = (next: Seat) => {
    if (next.slot === seat.slot && next.hostPresent === seat.hostPresent) return;
    seat = next;
    on.onSeat(seat);
  };

  state
    .on('presence', { event: 'sync' }, () => {
      const host = (state.presenceState<Presence>().host ?? []).find((m) => m.role === 'host') as
        | HostPresence
        | undefined;
      if (!host) return setSeat({ hostPresent: false, slot: null });
      const slot = host.seats?.[me.id];
      setSeat({ hostPresent: true, slot: typeof slot === 'number' ? slot : seat.slot });
    })
    .on('broadcast', { event: 'round' }, ({ payload }) => {
      const msg = payload as RoundMsg;
      const slot = msg.seats?.[me.id];
      if (typeof slot === 'number') setSeat({ hostPresent: true, slot });
      on.onRound(msg);
    })
    .subscribe((status) => {
      on.onStatus(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') announce();
    });

  // Self-heal: after a reconnect or a missed update, put our presence back so the host seats us.
  const heal = window.setInterval(() => {
    if (!joined()) return;
    on.onStatus(true);
    if (!state.presenceState<Presence>()[me.id]?.length) announce();
  }, 2000);

  pad.on('broadcast', { event: 'fx' }, ({ payload }) => on.onFx(payload as PadFx)).subscribe();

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
      void client.removeChannel(state);
      void client.removeChannel(pad);
    },
  };
}
