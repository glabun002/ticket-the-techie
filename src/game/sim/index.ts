import type { Game } from '../types';
import { updateRound } from './round';
import { updateFx } from './scoring';
import { updateSpawns } from './targets';
import { updateTickets } from './tickets';
import { updateVehicles } from './vehicles';
import { updateWind } from './wind';

/** Advance the whole simulation by dt seconds. Runs in every phase so the street stays alive. */
export function stepGame(g: Game, dt: number) {
  g.clock += dt;
  updateRound(g, dt);
  updateSpawns(g, dt);
  updateVehicles(g, dt);
  updateWind(g, dt);
  updateTickets(g, dt);
  updateFx(g, dt);
}
