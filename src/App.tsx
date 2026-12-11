import { useEffect, useRef, useState } from 'react';
import { synth } from './game/audio';
import { AUTO_GO, DEMO, HOST_CODE } from './game/debug';
import { createGame, startRound } from './game/sim/state';
import type { Game, HoodId, Phase, RoundResult } from './game/types';
import { ensureUser, supabase } from './lib/supabase';
import { hostRoom, type RosterEntry } from './net/host';
import { makeRoomCode } from './net/room';
import { type ScoreEntry, submitScores } from './net/scores';
import { GameCanvas } from './ui/GameCanvas';
import { JoinBadge } from './ui/JoinBadge';
import { Leaderboard } from './ui/Leaderboard';
import { PartyLobby } from './ui/PartyLobby';
import { downloadCitation } from './ui/receipt';
import { ResultsCard } from './ui/ResultsCard';
import { StartCard } from './ui/StartCard';
import { loadBest, loadPrefs, saveBest, savePrefs } from './ui/storage';

type Saved = 'saving' | 'saved' | 'local';

/** Dev only: ?host=CODE pins the room code and opens the lobby, for end-to-end tests. */
const DEV_ROOM = import.meta.env.DEV && HOST_CODE ? HOST_CODE : null;

export default function App() {
  const [prefs] = useState(loadPrefs);
  const [phase, setPhase] = useState<Phase>('attract');
  const [initials, setInitials] = useState(prefs.initials);
  const [hood, setHood] = useState<HoodId>(prefs.hood);
  const [best, setBest] = useState(loadBest);
  const [result, setResult] = useState<RoundResult | null>(null);
  /** Personal best going into the round just played, so the card can announce a new one. */
  const [priorBest, setPriorBest] = useState(best);
  const [saved, setSaved] = useState<Saved>('local');
  const [showBoard, setShowBoard] = useState(false);
  const [muted, setMuted] = useState(false);
  /** Every big-screen session hosts a room from the moment it loads, so phones can join any time. */
  const [room, setRoom] = useState<string | null>(() => (supabase ? (DEV_ROOM ?? makeRoomCode()) : null));
  /** The big-QR lobby card behind "Host Party Mode". The room exists either way. */
  const [lobby, setLobby] = useState(!!DEV_ROOM);
  const [roster, setRoster] = useState<RosterEntry[]>([]);

  const gameRef = useRef<Game | null>(null);
  if (!gameRef.current) gameRef.current = createGame(prefs.hood);
  const game = gameRef.current;

  // Sign in anonymously as soon as the app boots, so the first score can post without a wait.
  useEffect(() => {
    void ensureUser();
  }, []);

  // The background room: open for the whole session, on the title screen and through every shift.
  useEffect(() => {
    if (!room) return;
    return hostRoom(room, game, setRoster, () => setRoom(makeRoomCode()));
  }, [room, game]);

  const pickHood = (next: HoodId) => {
    setHood(next);
    game.hood = next; // repaint the street behind the card right away
  };

  const start = () => {
    savePrefs({ initials, hood });
    startRound(game, initials, hood);
    setResult(null);
    setShowBoard(false);
    setPhase('playing');
  };

  const finish = (round: RoundResult) => {
    setResult(round);
    setPhase('over');
    setPriorBest(best);
    if (round.localScore > best) {
      setBest(round.localScore);
      saveBest(round.localScore);
    }

    // With phones in the room the big screen posts a row for everyone who scored, mouse included.
    const entries: ScoreEntry[] =
      round.mode === 'party'
        ? round.players
            .filter((p) => p.score > 0)
            .map((p) => ({ initials: p.initials, hood: round.hood, score: p.score, hits: p.hits }))
        : round.score > 0
          ? [{ initials: round.initials, hood: round.hood, score: round.score, hits: round.hits }]
          : [];

    // Dev autoplayer rounds and empty rounds never reach the shared leaderboard.
    if ((import.meta.env.DEV && DEMO) || entries.length === 0) {
      setSaved('local');
      return;
    }
    setSaved('saving');
    void submitScores(entries).then((ok) => setSaved(ok ? 'saved' : 'local'));
  };

  const toggleMute = () => {
    synth.setMuted(!muted);
    setMuted(!muted);
  };

  const menu = () => {
    game.phase = 'attract';
    setPhase('attract');
  };

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (DEMO && phase === 'attract' && !lobby && !result) {
      startRound(game, 'DEV', game.hood);
      setPhase('playing');
    }
    if (AUTO_GO && lobby && phase === 'attract' && !result && roster.some((r) => r.slot >= 0)) start();
  });

  const inLobby = phase === 'attract' && lobby && !!room;

  return (
    <>
      <GameCanvas game={game} onRoundOver={finish} />
      {phase === 'attract' && !inLobby && !showBoard && (
        <StartCard
          initials={initials}
          hood={hood}
          best={best}
          onInitials={setInitials}
          onHood={pickHood}
          onStart={start}
          onBoard={() => setShowBoard(true)}
          onParty={room ? () => setLobby(true) : undefined}
        />
      )}
      {phase === 'attract' && !inLobby && showBoard && (
        <div className="overlay">
          <div className="cards">
            <Leaderboard onClose={() => setShowBoard(false)} />
          </div>
        </div>
      )}
      {inLobby && room && (
        <PartyLobby code={room} hood={hood} roster={roster} onStart={start} onExit={() => setLobby(false)} />
      )}
      {/* The lobby has its own big QR code; everywhere else the corner badge keeps the room joinable. */}
      {room && !inLobby && <JoinBadge code={room} roster={roster} />}
      {phase === 'over' && result && (
        <div className="overlay">
          <div className="cards">
            <ResultsCard
              result={result}
              best={priorBest}
              saved={saved}
              onAgain={start}
              onMenu={menu}
              menuLabel={lobby ? 'Back to the lobby' : 'Change initials or beat'}
              onCitation={() => void downloadCitation(result, room)}
            />
            <Leaderboard mine={{ initials: result.initials, score: result.localScore }} refresh={saved} />
          </div>
        </div>
      )}
      <button
        className="mute"
        type="button"
        aria-pressed={muted}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        onClick={toggleMute}
      >
        {muted ? 'Sound off' : 'Sound on'}
      </button>
    </>
  );
}
