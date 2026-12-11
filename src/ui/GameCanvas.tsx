import { useEffect, useRef } from 'react';
import { synth } from '../game/audio';
import { autoToss, DEMO, WARP_SECONDS } from '../game/debug';
import { attachInput } from '../game/input';
import { renderGame } from '../game/render';
import { stepGame } from '../game/sim';
import { setView, summarize } from '../game/sim/state';
import { seedTraffic } from '../game/sim/vehicles';
import type { Game, RoundResult } from '../game/types';

interface Props {
  game: Game;
  onRoundOver: (result: RoundResult) => void;
}

export function GameCanvas({ game, onRoundOver }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const overRef = useRef(onRoundOver);
  overRef.current = onRoundOver;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      setView(game, window.innerWidth, window.innerHeight);
    };
    resize();
    window.addEventListener('resize', resize);
    if (game.vehicles.length === 0) seedTraffic(game);
    // Dev only: lets the end-to-end test script read game state from the page.
    if (import.meta.env.DEV) (window as unknown as { __ttt?: Game }).__ttt = game;
    // Browsers keep audio locked until a gesture, so the first touch anywhere unlocks the synth.
    const unlock = () => synth.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    const detachInput = attachInput(canvas, game, unlock);

    let raf = 0;
    let last = performance.now();
    let prev = game.phase;
    let warp = WARP_SECONDS;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (import.meta.env.DEV) {
        for (; warp > 0; warp -= 1 / 30) {
          if (DEMO) autoToss(game);
          stepGame(game, 1 / 30);
        }
        if (DEMO) autoToss(game);
      }
      stepGame(game, dt);
      if (prev === 'playing' && game.phase === 'over') overRef.current(summarize(game));
      prev = game.phase;
      for (const sfx of game.sfx) synth.play(sfx);
      game.sfx.length = 0;
      renderGame(ctx, game, dpr);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      detachInput();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('resize', resize);
    };
  }, [game]);

  return <canvas ref={ref} className="stage" />;
}
