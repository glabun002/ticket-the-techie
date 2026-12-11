import type { Vehicle } from '../types';
import { sedan } from './cars';

type Ctx = CanvasRenderingContext2D;

const TRAFFIC = ['#c9495a', '#4a7bd0', '#e8c547', '#d9d4e6', '#3f8f7b', '#8a5fd0'];

export function drawVehicle(c: Ctx, v: Vehicle, clock: number) {
  c.save();
  const idle = v.state === 'parked' ? Math.sin(clock * 9 + v.id) * 0.5 : 0;
  c.translate(v.x, v.y + idle);
  c.scale(v.dir, 1);
  switch (v.kind) {
    default:
      sedan(c, v.w, v.h, TRAFFIC[v.variant % TRAFFIC.length]);
  }
  c.restore();
}
