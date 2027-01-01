// Поддельное состояние игры для проверочных страниц
export const COLORS = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#e056fd', '#18dcff', '#ff7eb6', '#c4e538', '#f5f6fa', '#b8860b', '#00b894', '#a29bfe'], NAMES = ['Бот Аня', 'Бот Боря', 'Бот Вика', 'Бот Глеб', 'Бот Даша', 'Бот Егор', 'Бот Жора', 'Бот Зина', 'Бот Инна', 'Бот Кеша', 'Бот Лида', 'Бот Миша'], EMO = ['🐸', '🦄', '🤡', '🤶', '💀', '⛄', '🎅', '🐐', '🦌', '🍊', '👽', '🎄'];
export const players = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: NAMES[i], color: COLORS[i], emoji: EMO[i], face: i % 3 === 1 ? 0 : 1, on: true, score: 300 * ((i * 5) % 8) + 200 })), B = (ru, en) => ({ ru, en });
export const toys = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, by: 'p' + i, name: NAMES[i], color: COLORS[i], art: `toys/t${i}.png` }));
const P = { 3: [2, 'Крампус за столом'], 4: [1, 'Орбита спасена'], 5: [2, 'Последний оливье'], 6: [1, 'Поезд наш'], 7: [2, 'Полночь пробила'] };
export const saga = k => k === 'empty' ? { parts: {}, toys: [], flags: {} } : { parts: Object.fromEntries(Object.entries(P).filter(([n]) => k === 'full' || k === 'bad' || +n < 5).map(([n, [g, t]], i) => [n, { end: 'x', good: k === 'bad' && i % 2 ? -1 : g, endN: B(t, t), champ: NAMES[i] }])), toys: [], flags: {} };
export const state = (n, k = 'empty', t = 0, s = { phase: 'lobby' }) => ({ now: Date.now(), part: '4', meta: { title: B('Замес', 'Zames'), sub: B('Орбита', 'Orbit') }, players: players(n), s, stars: { got: 7, max: 12 }, saga: { ...saga(k), toys: toys(t) } });
export const Q = new URLSearchParams(location.search);
