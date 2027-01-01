// Мини-игры «Орбиты». Каждая лежит в своём файле games/*.js, здесь только свет, небо и общий список.
// peek() в играх отдаёт внутреннее состояние: им пользуются автотесты, на игру не влияет.
import { style } from '/part/kit.js';
import { couriers } from '/part/games/couriers.js';
import { panel } from '/part/games/panel.js';
import { planets } from '/part/games/planets.js';
import { crowd } from '/part/games/crowd.js';
import { weld } from '/part/games/weld.js';
import { billiard } from '/part/games/billiard.js';
import { feed } from '/part/games/feed.js';
import { ded } from '/part/games/ded.js';
const sp = { sky: ['#0a0726', '#1c1250'], fog: [70, 190], air: null, sun: ['#fff0d8', 1.7], rim: ['#ff6ad0', 1.5], amb: .75, env: .3, bloom: .42 };
export { style };
export const scene = { default: sp, couriers: { ...sp, amb: .9, fov: 42 }, panel: { ...sp, amb: .5, sun: ['#ffe2c0', 1.1] }, feed: { ...sp, amb: .8, sun: ['#fff0dc', 1.5] } };
export const GAMES = { couriers, panel, planets, crowd, weld, billiard, feed, core: ded };
