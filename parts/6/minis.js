// Мини-игры части 6: синие Деда Мороза против красных Санты. Общее лежит в kit.js, каждая игра – в своём файле.
import { style as st, sceneArena } from '/part/kit.js';
import { tug } from '/part/games/tug.js';
import { fight } from '/part/games/fight.js';
import { basket } from '/part/games/basket.js';
import { race } from '/part/games/race.js';
import { fort } from '/part/games/fort.js';
import { goatBoss } from '/part/games/goat.js';

export const style = st;
export const scene = {
  default: sceneArena, tug: sceneArena,
  fight: { sky: ['#1a1f66', '#6a5ab8'], fog: [40, 95], sun: ['#ffe2bc', 1.75], amb: .8, rim: ['#8aa0ff', 1.2], air: 'snow', bloom: .32 },
  basket: { sky: ['#2a2470', '#e08a7a'], fog: [45, 110], sun: ['#ffd3a0', 1.9], amb: .8, rim: ['#ff9a7a', 1.2], air: 'snow', bloom: .34 },
  race: { sky: ['#123a8a', '#9cc4ff'], fog: [60, 150], sun: ['#fff0d8', 1.9], amb: .85, rim: ['#a0c0ff', 1], air: 'snow', bloom: .24 },
  fort: { sky: ['#0a0f3a', '#3a3a88'], fog: [42, 100], sun: ['#ffe0b8', 1.55], amb: .75, rim: ['#8aa0ff', 1.3], air: 'snow', bloom: .4 },
  goat: { ...sceneArena, sky: ['#1a0c3c', '#6a3a8a'] },
};
export const GAMES = { tug, fight, basket, race, fort, goat: goatBoss };
