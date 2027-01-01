// Мини-игры корпоратива: каждая в своём файле в games/, здесь свет и список.
import { style as office } from '/part/office.js';
import chairs from '/part/games/chairs.js';
import bomb from '/part/games/bomb.js';
import waiter from '/part/games/waiter.js';
import disco from '/part/games/disco.js';
import olivie from '/part/games/olivie.js';
import chief from '/part/games/chief.js';
export const style = office;
const L = { sky: ['#0c1036', '#3a2a6a'], fog: [45, 130], sun: ['#ffe0b4', 1.55], amb: .75, env: .35, rim: ['#ff7ac0', .9], air: 'snow' };
export const scene = {
  default: L, chairs: { ...L, air: null }, bomb: { ...L, air: null }, olivie: { ...L, air: null, rim: ['#8ad0ff', .8] },
  waiter: { ...L, fog: [30, 80], air: null }, disco: { ...L, sun: ['#d8c8ff', 1.1], amb: .55, air: 'snow', bloom: .4 }, chief: { ...L, sun: ['#ffe0b4', 1.7], fog: [50, 140] },
};
export const GAMES = { chairs, bomb, waiter, disco, olivie, chief };
