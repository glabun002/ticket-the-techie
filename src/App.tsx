import { useRef } from 'react';
import { createGame } from './game/sim/state';
import type { Game } from './game/types';
import { GameCanvas } from './ui/GameCanvas';

export default function App() {
  const gameRef = useRef<Game | null>(null);
  if (!gameRef.current) gameRef.current = createGame('mission');
  const game = gameRef.current;

  return <GameCanvas game={game} onRoundOver={() => {}} />;
}
