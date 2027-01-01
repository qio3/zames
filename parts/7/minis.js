// Мини-игры части 7 «Первое января». Каждая в своём файле games/*.js, реквизит в kit.js.
import { style as st } from '/part/kit.js';
import draw from '/part/games/draw.js';
import alarms from '/part/games/alarms.js';
import corridor from '/part/games/corridor.js';
import lights from '/part/games/lights.js';
import sumo from '/part/games/sumo.js';
import fridge from '/part/games/fridge.js';

export const style = st;
export const styles = { sumo: { ...st, hat: null } };
const room = { sky: ['#2b2f78', '#ffb89a'], fog: [60, 140], sun: ['#ffe2b8', 1.7], amb: .75, rim: ['#8a9bff', 1], air: null, bloom: .32 };
export const scene = { default: room, draw: room, alarms: room, corridor: { ...room, fog: [38, 78], sky: ['#3a1f4a', '#4a2a50'] }, lights: { ...room, sky: ['#2b3f8f', '#8a7fd0'], air: 'snow' }, sumo: { ...room, sun: ['#ffe2b8', 1.35], amb: .6, bloom: .2 }, fridge: { ...room, sun: ['#dfe8ff', 1.35], amb: .6, bloom: .24, rim: ['#60c8ff', 1.6] } };
export const GAMES = { draw, alarms, corridor, lights, sumo, fridge };
