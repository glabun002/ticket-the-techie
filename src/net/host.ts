import type { RealtimeChannel } from '@supabase/supabase-js';
import { crowdGust, MAX_PLAYERS, NEON, playerThrow, setPlayerAim, syncPlayers } from '../game/sim/party';
import type { Aim, Game } from '../game/types';
import { supabase } from '../lib/supabase';
import { cleanInitials } from '../ui/storage';
import { type PadPresence, padTopic, type Presence, type RoundMsg, stateTopic } from './room';

export interface RosterEntry {
  id: string;
  initials: string;
  /** 0..7 for a controller, -1 for Crowd Mode. */
  slot: number;
  color: string | null;
}

/**
 * Host side of a party room. Seats the first 8 phones as controllers (the rest
 * become the crowd), feeds their aim and throws into the game, and sends hit
 * feedback and round state back. Returns a function that tears it all down.
 *
 * Presence is tracked exactly once. Realtime closes a channel whose client
 * tracks presence too often, so the seating chart (which changes with every
 * phone that joins) travels over Broadcast instead.
 */
export function hostRoom(
  code: string,
  game: Game,
  onRoster: (roster: RosterEntry[]) => void,
  /** Called when another big screen already hosts this code, so the caller can pick a new one. */
  onTaken?: () => void,
): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  const seats = new Map<string, number>();
  const pads = new Map<string, RealtimeChannel>();
  let seatsChanged = false;
  let trackedAt = -Infinity;
  let announced = false;
  let taken = false;
  let fallback = 0;

  const state = client.channel(stateTopic(code), { config: { presence: { key: 'host' } } });
  // Ask the channel itself rather than remembering the last subscribe status: a join that
  // times out and then recovers on its own must not leave the host silent.
  const joined = () => String(state.state) === 'joined';
  const announce = () => {
    if (!joined()) return;
    trackedAt = performance.now();
    announced = true;
    void state.track({ role: 'host' });
  };

  const openPad = (id: string) => {
    const channel = client
      .channel(padTopic(code, id), { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'aim' }, ({ payload }) => setPlayerAim(game, id, payload as Aim))
      .on('broadcast', { event: 'end' }, () => setPlayerAim(game, id, null))
      .on('broadcast', { event: 'throw' }, ({ payload }) => playerThrow(game, id, payload as Aim))
      .on('broadcast', { event: 'horn' }, ({ payload }) => crowdGust(game, (payload as { n?: number })?.n ?? 0));
    channel.subscribe();
    pads.set(id, channel);
  };

  const freeSlot = () => {
    const taken = new Set(seats.values());
    for (let s = 0; s < MAX_PLAYERS; s++) if (!taken.has(s)) return s;
    return -1;
  };

  const sync = () => {
    if (taken) return;
    if (!announced) {
      // First look at the room. If another big screen already hosts this code, ask for a new
      // one rather than fight over the seating; otherwise claim it.
      if (state.presenceState<Presence>().host?.length) {
        taken = true;
        onTaken?.();
        return;
      }
      announce();
    }
    // Presence payloads come from other browsers: keep only well-formed phones, oldest first.
    const phones = Object.values(state.presenceState<Presence>())
      .flat()
      .filter((m): m is (typeof m) & PadPresence => m.role === 'pad' && typeof m.id === 'string')
      .sort((a, b) => (Number(a.joinedAt) || 0) - (Number(b.joinedAt) || 0));
    const present = new Map(phones.map((m) => [m.id, m]));

    for (const id of [...seats.keys()]) {
      if (present.has(id)) continue;
      seats.delete(id);
      const channel = pads.get(id);
      if (channel) void client.removeChannel(channel);
      pads.delete(id);
      seatsChanged = true;
    }
    for (const id of present.keys()) {
      if (!seats.has(id)) {
        seats.set(id, freeSlot());
        openPad(id);
        seatsChanged = true;
      } else if (seats.get(id) === -1) {
        // A controller left: promote the longest-waiting crowd member into the free seat.
        const slot = freeSlot();
        if (slot >= 0) {
          seats.set(id, slot);
          seatsChanged = true;
        }
      }
    }

    const roster: RosterEntry[] = [...present.values()].map((m) => {
      const slot = seats.get(m.id) ?? -1;
      return {
        id: m.id,
        initials: cleanInitials(String(m.initials ?? '')) || 'SFM',
        slot,
        color: slot >= 0 ? NEON[slot] : null,
      };
    });
    syncPlayers(game, roster);
    onRoster(roster);
  };

  state.on('presence', { event: 'sync' }, sync).subscribe((status) => {
    if (status !== 'SUBSCRIBED') return;
    // Normally the first presence sync claims the room; this covers a sync that never comes.
    window.clearTimeout(fallback);
    fallback = window.setTimeout(() => {
      if (!announced && !taken) announce();
    }, 2500);
  });

  // Outbound: per-phone hit feedback as it happens; round state and the seating chart once a
  // second, and straight away whenever the phase or the seating changes.
  let lastPhase = game.phase;
  let lastRound = 0;
  const timer = window.setInterval(() => {
    for (const fx of game.padFx.splice(0)) {
      void pads.get(fx.player)?.send({ type: 'broadcast', event: 'fx', payload: fx });
    }
    const now = performance.now();
    if (!joined() || taken) return;
    // Self-heal, sparingly: if our presence has dropped out (say, after a reconnect), put it back.
    if (announced && now - trackedAt > 10000 && !state.presenceState<Presence>().host?.length) announce();
    // An idle cabinet stays quiet on the wire: nothing is broadcast until a phone is in the room.
    if (seats.size === 0 && !seatsChanged) return;
    if (!seatsChanged && game.phase === lastPhase && now - lastRound < 1000) return;
    seatsChanged = false;
    lastPhase = game.phase;
    lastRound = now;
    const msg: RoundMsg = {
      phase: game.phase,
      timeLeft: Math.ceil(game.timeLeft),
      scores: Object.fromEntries(game.players.map((p) => [p.id, p.score])),
      seats: Object.fromEntries(seats),
    };
    void state.send({ type: 'broadcast', event: 'round', payload: msg });
  }, 50);

  return () => {
    window.clearInterval(timer);
    window.clearTimeout(fallback);
    for (const channel of pads.values()) void client.removeChannel(channel);
    void client.removeChannel(state);
    syncPlayers(game, []);
    onRoster([]);
  };
}
