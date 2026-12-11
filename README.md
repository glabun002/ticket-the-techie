# Ticket the Techie

A 45-second browser arcade game: flick SFMTA citations onto double-parked San Francisco tech
vehicles before your shift ends. Built at Supabase Builder Day, San Francisco (2026-12-10).

All work in this repo was done during the event's build window. Commit history is the timeline.

## Play

```sh
npm install
npm run dev
```

Drag up anywhere and release (or flick) to toss. A 160px drag is full power; the dashed ring
shows where the ticket lands in still air.

| Target | Points |
| --- | --- |
| Matcha rideshare | 100 |
| Series-A SUV | 200 |
| Sidewalk delivery bot | 300 |
| Tech commuter shuttle | 350 |
| Muni bus or heritage streetcar | -150 and your streak resets |

- Consecutive hits build a streak multiplier up to 5x. A miss resets it.
- Three ticketed vehicles on screen at once: **TOW TRUCK DISPATCHED!** for +500.
- Hitboxes are 45% larger than the vehicles look, and near-misses get pulled onto the windshield wiper.
- The air is calm for 20 seconds. Then Karl the Fog rolls in with gusts up to about 20 mph that
  curve tickets in flight.

## Stack

Vite, React, TypeScript, HTML5 Canvas, Web Audio, `@supabase/supabase-js`, `qrcode`.
There are no image or audio files: every pixel is drawn on canvas and every sound is synthesized.

## Layout

```
src/
  App.tsx              phase state, overlays
  ui/                  Start card, Results card, canvas host, localStorage
  lib/supabase.ts      Supabase client (null until configured; unused in Solo mode)
  game/
    constants.ts       tuning: lanes, points, ranges, wind
    types.ts           shared types
    excuses.ts         what the double-parkers say
    input.ts           drag / flick aiming
    audio.ts           Web Audio synth
    debug.ts           dev-only ?demo and ?warp=N hooks
    sim/               simulation: round clock, spawning, vehicles, tickets, hits, scoring, wind
    render/            canvas renderer: sky, street, vehicles, bubbles, toss, fog, HUD
```

The simulation never touches the DOM and the renderer never changes game state, so either can be
tested or replaced on its own.
