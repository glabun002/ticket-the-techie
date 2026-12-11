import { useEffect, useRef, useState } from 'react';
import { synth } from './game/audio';
import { DEMO } from './game/debug';
import { createGame, startRound } from './game/sim/state';
import type { Game, HoodId, Phase, RoundResult } from './game/types';
import { ensureUser } from './lib/supabase';
import { submitScores } from './net/scores';
import { GameCanvas } from './ui/GameCanvas';
import { Leaderboard } from './ui/Leaderboard';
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

  const gameRef = useRef<Game | null>(null);
  if (!gameRef.current) gameRef.current = createGame(prefs.hood);
  const game = gameRef.current;

  // Sign in anonymously as soon as the app boots, so the first score can post without a wait.
  useEffect(() => {
    void ensureUser();
  }, []);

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
    setPriorBest(best);
    if (round.score > best) {
      setBest(round.score);
      saveBest(round.score);
    }
    setResult(round);
    setPhase('over');

    // Dev autoplayer rounds and empty rounds never reach the shared leaderboard.
    const demo = import.meta.env.DEV && DEMO;
    if (demo || round.score <= 0) {
      setSaved('local');
      return;
    }
    setSaved('saving');
    void submitScores([{ initials: round.initials, hood: round.hood, score: round.score, hits: round.hits }]).then(
      (ok) => setSaved(ok ? 'saved' : 'local'),
    );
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
    if (import.meta.env.DEV && DEMO) {
      startRound(game, 'DEV', game.hood);
      setPhase('playing');
    }
  }, [game]);

  return (
    <>
      <GameCanvas game={game} onRoundOver={finish} />
      {phase === 'attract' && !showBoard && (
        <StartCard
          initials={initials}
          hood={hood}
          best={best}
          onInitials={setInitials}
          onHood={pickHood}
          onStart={start}
          onBoard={() => setShowBoard(true)}
        />
      )}
      {phase === 'attract' && showBoard && (
        <div className="overlay">
          <div className="cards">
            <Leaderboard onClose={() => setShowBoard(false)} />
          </div>
        </div>
      )}
      {phase === 'over' && result && (
        <div className="overlay">
          <div className="cards">
            <ResultsCard result={result} best={priorBest} saved={saved} onAgain={start} onMenu={menu} />
            <Leaderboard mine={{ initials: result.initials, score: result.score }} />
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
