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
import { Leaderboard } from './ui/Leaderboard';
import { PartyLobby } from './ui/PartyLobby';
import { downloadCitation } from './ui/receipt';
import { ResultsCard } from './ui/ResultsCard';
import { StartCard } from './ui/StartCard';
import { loadBest, loadPrefs, saveBest, savePrefs } from './ui/storage';

type Saved = 'saving' | 'saved' | 'local';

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
  /** Room code while hosting party mode, otherwise null. */
  const [party, setParty] = useState<string | null>(import.meta.env.DEV && HOST_CODE ? HOST_CODE : null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);

  const gameRef = useRef<Game | null>(null);
  if (!gameRef.current) gameRef.current = createGame(prefs.hood);
  const game = gameRef.current;

  // Sign in anonymously as soon as the app boots, so the first score can post without a wait.
  useEffect(() => {
    void ensureUser();
  }, []);

  // Hosting: open the room's Realtime channels for as long as party mode is on.
  useEffect(() => {
    if (!party) return;
    game.mode = 'party';
    const close = hostRoom(party, game, setRoster);
    return () => {
      close();
      game.mode = 'solo';
    };
  }, [party, game]);

  const pickHood = (next: HoodId) => {
    setHood(next);
    game.hood = next; // repaint the street behind the card right away
  };

  const start = () => {
    if (party) {
      startRound(game, 'SFM', hood, 'party');
    } else {
      savePrefs({ initials, hood });
      startRound(game, initials, hood);
    }
    setResult(null);
    setShowBoard(false);
    setPhase('playing');
  };

  const finish = (round: RoundResult) => {
    setResult(round);
    setPhase('over');

    let entries: ScoreEntry[];
    if (round.mode === 'party') {
      // The big screen posts one row per phone that scored.
      entries = round.players
        .filter((p) => p.score > 0)
        .map((p) => ({ initials: p.initials, hood: round.hood, score: p.score, hits: p.hits }));
    } else {
      setPriorBest(best);
      if (round.score > best) {
        setBest(round.score);
        saveBest(round.score);
      }
      entries = round.score > 0 ? [{ initials: round.initials, hood: round.hood, score: round.score, hits: round.hits }] : [];
    }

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
    if (DEMO && phase === 'attract' && !party && !result) {
      startRound(game, 'DEV', game.hood);
      setPhase('playing');
    }
    if (AUTO_GO && party && phase === 'attract' && !result && roster.some((r) => r.slot >= 0)) start();
  });

  return (
    <>
      <GameCanvas game={game} onRoundOver={finish} />
      {phase === 'attract' && !party && !showBoard && (
        <StartCard
          initials={initials}
          hood={hood}
          best={best}
          onInitials={setInitials}
          onHood={pickHood}
          onStart={start}
          onBoard={() => setShowBoard(true)}
          onParty={supabase ? () => setParty(makeRoomCode()) : undefined}
        />
      )}
      {phase === 'attract' && !party && showBoard && (
        <div className="overlay">
          <div className="cards">
            <Leaderboard onClose={() => setShowBoard(false)} />
          </div>
        </div>
      )}
      {phase === 'attract' && party && (
        <PartyLobby code={party} hood={hood} roster={roster} onStart={start} onExit={() => setParty(null)} />
      )}
      {phase === 'playing' && party && (
        <div className="room-badge">
          Join room <b>{party}</b>
        </div>
      )}
      {phase === 'over' && result && (
        <div className="overlay">
          <div className="cards">
            <ResultsCard
              result={result}
              best={priorBest}
              saved={saved}
              onAgain={start}
              onMenu={menu}
              menuLabel={party ? 'Back to the lobby' : 'Change initials or beat'}
              onCitation={() => void downloadCitation(result, party)}
            />
            <Leaderboard
              mine={result.mode === 'solo' ? { initials: result.initials, score: result.score } : null}
              refresh={saved}
            />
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
