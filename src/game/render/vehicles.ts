import type { Vehicle } from '../types';
import { sedan, suv } from './cars';
import { bot, muniBus, shuttle, streetcar, towTruck } from './fleet';
import { drawTicketShape } from './toss';

type Ctx = CanvasRenderingContext2D;

const TRAFFIC = ['#c9495a', '#4a7bd0', '#e8c547', '#d9d4e6', '#3f8f7b', '#8a5fd0'];
const MATCHA = ['#a9cf6e', '#8fc25a', '#b7d98a'];
const SUV = ['#1d1f2b', '#2a2d3a', '#11131c', '#3b3340'];

function body(c: Ctx, v: Vehicle, clock: number) {
  switch (v.kind) {
    case 'rideshare':
      sedan(c, v.w, v.h, MATCHA[v.variant % MATCHA.length], '#e9fbd6');
      // glowing rideshare beacon on the dash
      c.fillStyle = '#ff5fa2';
      c.fillRect(v.w * 0.13, -v.h * 0.72, 7, 4);
      break;
    case 'suv':
      suv(c, v.w, v.h, SUV[v.variant % SUV.length]);
      c.fillStyle = '#ffd166';
      c.font = '900 10px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('A', -v.w * 0.08, -v.h * 0.26);
      break;
    case 'bot':
      bot(c, v.w, v.h, clock + v.id);
      break;
    case 'shuttle':
      shuttle(c, v.w, v.h, v.dir);
      break;
    case 'bus':
      muniBus(c, v.w, v.h, v.dir);
      break;
    case 'streetcar':
      streetcar(c, v.w, v.h, v.dir);
      break;
    case 'tow':
      towTruck(c, v.w, v.h, clock);
      break;
    default:
      sedan(c, v.w, v.h, TRAFFIC[v.variant % TRAFFIC.length]);
  }
}

export function drawVehicle(c: Ctx, v: Vehicle, clock: number) {
  c.save();
  const idle = v.state === 'parked' ? Math.sin(clock * 9 + v.id) * 0.5 : 0;
  c.translate(v.x, v.y + idle);
  c.scale(v.dir, 1);
  body(c, v, clock);

  // Hazards: the universal signal for "I'll only be a minute".
  if (v.state === 'parked' && v.kind !== 'bot' && Math.sin(clock * 13 + v.id) > 0) {
    c.fillStyle = '#ffb02e';
    c.fillRect(v.w / 2 - 6, -v.h * 0.58, 6, 5);
    c.fillRect(-v.w / 2, -v.h * 0.58, 6, 5);
  }
  c.restore();

  if (v.stuck) drawTicketShape(c, v.x + v.stuck.ox, v.y + v.stuck.oy, v.stuck.rot, 0.82);
}
