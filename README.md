# Ticket the Techie

A 45-second browser arcade game: flick SFMTA citations onto double-parked San Francisco tech
vehicles before your shift ends. Play solo, or put it on a TV and let the room join from their
phones. Built at Supabase Builder Day, San Francisco (2026-12-10).

All work in this repo was done during the event's build window. Commit history is the timeline.

## Play

```sh
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

Without the two env vars the game still runs: Solo mode keeps scores on the device, and the
leaderboard and Party Mode are switched off.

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

## Party Mode (phones to a big screen)

1. On the laptop or TV, press **Host Party Mode**. You get a four-letter San Francisco room code
   and a QR code pointing at `<origin>?room=CODE&role=pad`.
2. Each phone that scans it becomes a touch controller, and nothing else: the page is locked
   against scrolling, pull-to-refresh and text selection, with the launch point 22% above the
   bottom edge so it clears the home-swipe bar.
3. The first 8 phones get a neon color, a launcher on the kerb and a dashed aim ring on the big
   screen. Releasing the drag throws immediately; the phone flashes, chimes and buzzes when its
   ticket lands.
4. Phone number 9 and beyond join **Karl the Fog Crowd Mode**: a foghorn button whose taps are
   batched every 2 seconds into extra wind on the big screen.
5. At the end of the shift the big screen ranks the officers, posts one leaderboard row per phone
   that scored, and offers a downloadable **SFMTA Violation Citation** PNG (Solo rounds too).

**Always joinable.** Every desktop session hosts a room in the background from the moment it
loads. A compact QR code, the room code and a phone count sit in the top-right corner on the title
screen and during shifts (tuck it away with `×`, bring it back with `Join via QR`). Scan it in the
middle of someone's Solo shift and you drop straight onto the street in the next free neon seat:
the clock keeps running and the mouse keeps throwing from the cart in the middle.

Phones must be able to reach the host's origin, so open the big screen from a deployed URL or the
dev server's LAN address (it listens on the LAN), not `localhost`. The lobby warns you if you forget.

One Realtime lesson baked into the design: the server closes a channel whose client calls
`track()` too often (`Client presence rate limit exceeded`). So presence only says who is in the
room, and anything that changes often, like the seating chart, goes over Broadcast.

## How Supabase is used

| Feature | Supabase piece |
| --- | --- |
| Identity without a sign-up form | Anonymous sign-in on boot |
| Scores | `scores` table; RLS allows an insert only where `auth.uid() = user_id` |
| SF Neighborhood Enforcement War | `city_totals`, incremented by a `SECURITY DEFINER` trigger after each score insert; clients can only read it |
| Live Top 10 and bar chart | Realtime `postgres_changes` on both tables, unsubscribed while the tab is hidden |
| Lobby roster (who is in the room) | Realtime Presence on `room:CODE:state`, tracked once per device |
| Seating chart, round clock, scores | Realtime Broadcast on `room:CODE:state`, once a second and on every change |
| Aim (8 Hz), throws, foghorn taps, hit feedback | Realtime Broadcast on `room:CODE:pad:PLAYER_ID` |

The schema, policies, trigger and publication setup are in [`supabase/schema.sql`](supabase/schema.sql).

## Stack

Vite, React, TypeScript, HTML5 Canvas, Web Audio, `@supabase/supabase-js`, `qrcode`.
There are no image or audio files: every pixel is drawn on canvas and every sound is synthesized.

## Layout

```
supabase/schema.sql    tables, RLS, trigger, realtime publication
src/
  App.tsx              phase state, overlays, score submission
  main.tsx             routes ?room=CODE&role=pad to the phone controller
  lib/supabase.ts      Supabase client and anonymous sign-in (null when not configured)
  net/
    scores.ts          submit scores, fetch and watch the leaderboard
    room.ts            room codes, channel names, message shapes
    host.ts            big-screen side of a party room
    pad.ts             phone side of a party room
  ui/                  Start card, Results card, Leaderboard, Party lobby, phone Pad,
                       citation receipt, canvas host, localStorage
  game/
    constants.ts       tuning: lanes, points, ranges, wind
    types.ts           shared types
    excuses.ts         what the double-parkers say
    input.ts           drag / flick aiming (shared by Solo and the phone pad)
    audio.ts           Web Audio synth
    debug.ts           dev-only ?demo, ?warp=N and ?host=CODE hooks
    sim/               simulation: round clock, spawning, vehicles, tickets, hits, scoring,
                       wind, party players
    render/            canvas renderer: sky, street, vehicles, bubbles, toss, fog, HUD
```

The simulation never touches the DOM and the renderer never changes game state, so either can be
tested or replaced on its own.
