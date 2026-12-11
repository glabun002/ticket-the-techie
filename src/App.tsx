import { useRef, useState } from 'react';
import { createGame, startRound } from './game/sim/state';
import type { Game, HoodId, Phase, RoundResult } from './game/types';
import { GameCanvas } from './ui/GameCanvas';
import { StartCard } from './ui/StartCard';
import { loadBest, loadPrefs, savePrefs } from './ui/storage';

export default function App() {
  const [prefs] = useState(loadPrefs);
  const [phase, setPhase] = useState<Phase>('attract');
  const [initials, setInitials] = useState(prefs.initials);
  const [hood, setHood] = useState<HoodId>(prefs.hood);
  const [best] = useState(loadBest);
  const [, setResult] = useState<RoundResult | null>(null);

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

  const finish = (result: RoundResult) => {
    setResult(result);
    setPhase('over');
  };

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
    </>
  );
}
