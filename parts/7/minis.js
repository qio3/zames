// Мини-игры части 7. Каждая лежит в своём файле g-*.js, общий реквизит в kit.js.
import { ST } from '/part/kit.js';
import { climb } from '/part/g-climb.js';
import { pyramid } from '/part/g-pyramid.js';
import { disco } from '/part/g-disco.js';
import { typer } from '/part/g-typer.js';
import { monsters } from '/part/g-monsters.js';
import { tug } from '/part/g-tug.js';
import { horde } from '/part/g-horde.js';
import { clock } from '/part/g-clock.js';

export const style = ST.travel;
export const styles = { climb: ST.stone, monsters: ST.stone, pyramid: ST.egypt, disco: ST.ussr, typer: ST.neon, tug: ST.travel, horde: {}, clock: ST.egypt };
export const scene = {
  default: { sky: ['#1a0a44', '#5a2a9a'], air: 'stars' },
  climb: { sky: ['#1a0806', '#6a2410'], fog: [34, 80], sun: ['#ffc890', 1.7], amb: .75, rim: ['#ff6a20', 1.6], air: 'dust', bloom: .42 },
  pyramid: { sky: ['#07040f', '#1a1028'], fog: [40, 90], sun: ['#a8a0ff', .42], amb: .24, env: .12, rim: ['#8a5aff', .9], air: 'dust', bloom: .55 },
  disco: { sky: ['#12061c', '#2a1038'], sun: ['#ffe0f0', .95], amb: .55, rim: ['#ff4fd0', 1.3], air: null, bloom: .4 },
  typer: { sky: ['#05041c', '#4a1278'], fog: [45, 120], sun: ['#c0d0ff', 1.15], amb: .6, rim: ['#ff4fd0', 1.5], air: 'rain', bloom: .45 },
  monsters: { sky: ['#f0d9a8', '#c99a5c'], sun: ['#fff2d8', 1.9], amb: .9, rim: ['#ffd090', .8], air: null, bloom: .2 },
  tug: { sky: ['#0e0530', '#5a2aa8'], sun: ['#ffe0b0', 1.6], amb: .7, rim: ['#b06aff', 1.5], air: 'stars', bloom: .42 },
  horde: { sky: ['#0a0620', '#2a1450'], fog: [44, 90], sun: ['#ffd9a8', 1.35], amb: .5, rim: ['#8a6aff', 1.2], air: null, bloom: .46 },
  clock: { sky: ['#4a1f6a', '#ff9a50'], fog: [60, 150], sun: ['#ffc080', 2], amb: .7, rim: ['#b06aff', 1.5], air: 'dust', bloom: .42 },
};
export const GAMES = { climb, pyramid, disco, typer, monsters, tug, horde, clock };
