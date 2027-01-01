// Одна большая кнопка в двух играх: «хватай» зелёная с огурцом, «прыг» оранжевая с бегуном, чтобы не путать.
const LOOK = { grab: ['linear-gradient(160deg,#9ade1c,#2f8a2a)', '#0d2a08'], jump: ['linear-gradient(160deg,#ffb030,#e8324f)', '#fff'] };
export default {
  pads: {
    tap(c, s, api) {
      const [bg, ink] = LOOK[c.look] || ['var(--c)', '#071a2c']; api.box(`<div class="key" id="F" style="background:${bg};color:${ink};font-size:54px;text-align:center"><div><div style="font-size:150px;line-height:1.15">${c.icon || '👆'}</div>${api.esc(api.T(c.l))}</div></div>`);
      const f = api.$('#F'); api.ev(f, 'pointerdown', e => { e.preventDefault(); api.tap('T'); api.vib(15); f.classList.add('dn'); setTimeout(() => f.classList.remove('dn'), 90); });
    },
  },
};
