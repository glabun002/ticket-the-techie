import type { Game } from '../types';
import { updateTickets } from './tickets';
import { updateVehicles } from './vehicles';

/** Advance the whole simulation by dt seconds. Runs in every phase so the street stays alive. */
export function stepGame(g: Game, dt: number) {
  g.clock += dt;
  updateVehicles(g, dt);
  updateTickets(g, dt);
}
