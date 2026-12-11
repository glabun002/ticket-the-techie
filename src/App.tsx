import { useEffect, useRef, useState } from 'react';
import { synth } from './game/audio';
import { DEMO } from './game/debug';
import { createGame, startRound } from './game/sim/state';
import type { Game, HoodId, Phase, RoundResult } from './game/types';
import { GameCanvas } from './ui/GameCanvas';
import { ResultsCard } from './ui/ResultsCard';
import { StartCard } from './ui/StartCard';
import { loadBest, loadPrefs, saveBest, savePrefs } from './ui/storage';

export default function App() {
  const [prefs] = useState(loadPrefs);
  const [phase, setPhase] = useState<Phase>('attract');
  const [initials, setInitials] = useState(prefs.initials);
  const [hood, setHood] = useState<HoodId>(prefs.hood);
  const [best, setBest] = useState(loadBest);
  const [result, setResult] = useState<RoundResult | null>(null);
  /** Personal best going into the round just played, so the card can announce a new one. */
  const [priorBest, setPriorBest] = useState(best);
  const [muted, setMuted] = useState(false);

  const gameRef = useRef<Game | null>(null);
  if (!gameRef.current) gameRef.current = createGame(prefs.hood);
  const game = gameRef.current;

  const pickHood = (next: HoodId) => {
    setHood(next);
    game.hood = next; // repaint the street behind the card right away
  };

  const start = () => {
    savePrefs({ initials, hood });
    startRound(game, initials, hood);
    setResult(null);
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
      {phase === 'attract' && (
        <StartCard
          initials={initials}
          hood={hood}
          best={best}
          onInitials={setInitials}
          onHood={pickHood}
          onStart={start}
        />
      )}
      {phase === 'over' && result && (
        <ResultsCard result={result} best={priorBest} onAgain={start} onMenu={menu} />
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
