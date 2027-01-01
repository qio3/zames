// Мини-игры части 6. Каждая лежит в своём файле в games/, общий реквизит – в props.js
import noon from './games/noon.js';
import lasso from './games/lasso.js';
import carts from './games/carts.js';
import liars from './games/liars.js';
import dig from './games/dig.js';
import track from './games/track.js';
import brawl from './games/brawl.js';
import kozlotron from './games/kozlotron.js';
import { style, SUNSET, INSIDE, two } from './props.js';

export { style };
export const scene = {
  default: SUNSET, noon: SUNSET, lasso: { ...SUNSET, amb: .9 },
  carts: { ...INSIDE, sky: ['#120a10', '#241418'], fog: [30, 62], amb: .8, sun: ['#ffd8b0', 1.2], air: 'dust' },
  liars: { ...INSIDE, amb: .5, sun: ['#ffcf98', .9] },
  dig: { ...SUNSET, amb: 1, sun: ['#ffd0a0', 1.9], fov: 44 },
  track: { ...SUNSET, amb: .9 },
  brawl: { ...SUNSET, sky: ['#3a2468', '#ff7e48'] }, kozlotron: { ...SUNSET, fog: [70, 190] },
};
// всплывающие выкрики становятся двуязычными сами: пары лежат в props.js
const both = game => (o, B, ps) => { const pop = B.pop; B.pop = (t, ...a) => pop(two(t), ...a); return game(o, B, ps); };
export const GAMES = Object.fromEntries(Object.entries({ noon, lasso, carts, liars, dig, track, brawl, kozlotron }).map(([k, g]) => [k, both(g)]));
