// Боты для проверки части 7: одиночную кнопку жмут реже, в драках бьют чаще. AI=1 – молчат, ими управляет проверочный скрипт.
const no = () => { }; exports.pads = process.env.AI ? { tap: no, stick: no, lrb: no } : {
  tap: (c, { inp }) => { if (Math.random() < .085) inp({ k: 'T' }); },
  stick: (c, { k, i, inp, a }) => inp({ x: Math.cos(a), y: Math.sin(a), b: k % 5 === i % 5 ? 1 : 0 }),
};
