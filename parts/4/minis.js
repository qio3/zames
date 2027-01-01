// Часть 4 «Пропал Дед Мороз»: пять мини-игр и босс. Каждая игра в своём файле, общие декорации – kit.js
import rope from '/part/games/rope.js';
import snowball from '/part/games/snowball.js';
import hush from '/part/games/hush.js';
import catchGifts from '/part/games/catch.js';
import rink from '/part/games/rink.js';
import baba from '/part/games/baba.js';
import { style, NIGHT } from '/part/kit.js';
export { style };
export const scene = { default: NIGHT, catch: { ...NIGHT, sky: ['#080d38', '#47389a'], fog: [60, 150] }, baba: { ...NIGHT, sky: ['#0a0f3c', '#57358a'] }, hush: { ...NIGHT, sky: ['#08102f', '#2f4690'] } };
export const GAMES = { rope, snowball, hush, catch: catchGifts, rink, baba };
