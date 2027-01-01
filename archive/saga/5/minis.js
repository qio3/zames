// Мини-игры отеля. Каждая лежит в своём файле в games/, здесь только свет, костюмы и список.
import { style as hotel } from '/part/hotel.js';
import chairs from '/part/games/chairs.js';
import kitchen from '/part/games/kitchen.js';
import waiter from '/part/games/waiter.js';
import ghosts from '/part/games/ghosts.js';
import safe from '/part/games/safe.js';
import chandelier from '/part/games/chandelier.js';
import corridor from '/part/games/corridor.js';
import salad from '/part/games/salad.js';
export const style = hotel;
export const scene = {
  default: { sky: ['#0a0c1a', '#1c1730'], fog: [45, 120], sun: ['#ffdcae', 1.5], amb: .6, env: .3, rim: ['#7aa0ff', .9], air: 'dust' },
  chairs: { sky: ['#0a0810', '#1e1018'], fog: [45, 110], sun: ['#ffd7a0', 1.35], amb: .55, env: .35, rim: ['#8aa8ff', .8], air: 'dust' },
  kitchen: { sky: ['#10100c', '#241a14'], fog: [40, 90], sun: ['#ffe2b8', 1.5], amb: .7, env: .35, rim: ['#9fd0ff', .35], air: null },
  waiter: { sky: ['#0c0810', '#2a1420'], fog: [26, 66], sun: ['#ffdcb0', 1.35], amb: .65, env: .3, rim: ['#8aa8ff', .8], air: 'dust' },
  ghosts: { sky: ['#03040a', '#060812'], fog: [50, 120], sun: ['#7f9cff', .42], amb: .25, env: .08, rim: ['#5a78ff', .35], air: null, bloom: .5 },
  safe: { sky: ['#08080c', '#14161c'], fog: [40, 90], sun: ['#ffe0b0', 1.25], amb: .55, env: .5, rim: ['#7fb0ff', .35], air: 'dust' },
  chandelier: { sky: ['#0b0a18', '#2a1a2c'], fog: [34, 90], sun: ['#ffdfb0', 1.35], amb: .6, env: .35, rim: ['#8fb0ff', .35], air: 'dust' },
  corridor: { sky: ['#0c0810', '#2a1420'], fog: [34, 80], sun: ['#ffdcb0', 1.2], amb: .62, env: .32, rim: ['#8aa8ff', .5], air: null, bloom: .2 },
  salad: { sky: ['#0a0810', '#241420'], fog: [40, 100], sun: ['#ffd9a8', 1.5], amb: .55, env: .35, rim: ['#9ab8ff', 1], air: 'dust' },
};
export const GAMES = { chairs, kitchen, waiter, ghosts, safe, chandelier, corridor, salad };
