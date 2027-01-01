// Экраны и пульты части 6: раунд «Их разыскивают», пульт покера и пульт драки на крышах.
const bi = (ru, en) => ({ ru, en });

// ---------- плакат «разыскивается» на состаренной бумаге
const paper = (a, x, o = {}) => `<div class="wp ${o.c || ''}" style="--r:${o.r || 0}deg;--w:${o.w || 560}px"><i class="nail"></i><div class="wt">${a.bb('РАЗЫСКИВАЕТСЯ', 'WANTED')}</div><div class="wi6"><img src="/${a.esc(x.img)}"></div>${o.small ? `<div class="wn">${a.esc(x.name || '?')}</div>` : `<div class="wc">«${a.b(x.crime)}»</div><div class="wr">$ ${x.pay || 500}</div>`}</div>`;

const stage = {
  wanted(s, first, a) {
    if (s.st === 'show' || s.st === 'guess') {
      if (s.st === 'show') { a.music('calm', .12); a.sfx('boom', .6); }
      const c = a.$('.wwall'); // плакат уже висит: при переходе к догадкам не перерисовываем его заново
      if (s.st === 'guess' && c) { a.$('.wside').innerHTML = `<h1 class="slam" style="font-size:96px">${a.b(s.q)}</h1><div class="row wf">${s.opts.map(x => a.pl(x.face, 122)).join('')}</div>${a.tm}<div class="p" style="font-size:30px;opacity:.8">${a.bb('Ткни в подозреваемого на телефоне', 'Tap the suspect on your phone')}</div>`; return; }
      return a.pg(`<div class="wwall"><div class="wpin slam">${paper(a, s, { r: -3, w: 640 })}</div><div class="wside"><div style="opacity:.6;font-size:30px">${s.i} / ${s.n}</div>${s.st === 'guess' ? `<h1 style="font-size:96px">${a.b(s.q)}</h1>${a.tm}` : `<div class="wob" style="font-size:190px">🕵️</div>`}</div></div>`, 'wall6');
    }
    if (s.st === 'res') { a.sfx(s.hit.length ? 'airhorn' : 'trombone', .6); return a.pg(`<div class="wwall"><div class="wpin">${paper(a, s, { r: -3, w: 640 })}<div class="stamp slam">${s.hit.length ? a.bb('ОПОЗНАН', 'IDENTIFIED') : a.bb('НЕ ОПОЗНАН', 'NO IDEA')}</div></div><div class="wside"><div class="slam">${a.av(s.who, 330)}</div><h1 style="font-size:78px">${a.esc(a.P(s.who).name)}</h1>${s.hit.length ? `<div class="p">${a.bb('Опознали', 'Identified by')}</div><div class="row">${s.hit.map(i => a.av(i, 92)).join('')}</div>` : `<div class="p">${a.bb('Мать родная не узнала бы', 'Not even their own mother')}</div>`}<div class="p" style="font-size:30px;opacity:.85">${a.bb('Художник', 'Artist')}: ${a.esc(a.P(s.by).name)}</div></div></div>`, 'wall6'); }
    if (s.st === 'wall') { a.music('fun', .25); const n = s.posters.length, w = n > 6 ? 300 : n > 4 ? 340 : 400; return a.pg(`<h2>${a.b(s.q)}</h2><div class="wgrid" style="--k:${n > 4 ? Math.ceil(n / 2) : n}">${s.posters.map((x, i) => `<div class="pop" style="--d:${i * .12}s;position:relative">${paper(a, x, { r: [-3, 2, -1, 3][i % 4], w, small: 1 })}<b class="wnum">${i + 1}</b></div>`).join('')}</div>${a.tm}`, 'wall6 wi'); }
    a.sfx('crowd'); a.party(12); a.pg(`<div class="wwall"><div class="wpin slam">${paper(a, { ...s, crime: s.crime }, { r: 2, w: 640, c: 'gold6' })}</div><div class="wside"><h2>${a.bb('Лучший плакат Севера', 'Best poster in the North')}</h2>${a.av(s.who, 300)}<h1 style="font-size:78px">${a.esc(a.P(s.who).name)}</h1><div class="p">${a.bb('На портрете', 'Starring')}: ${a.esc(s.name)}</div>${a.votes(s.v, s.x)}</div></div>`, 'wall6');
  },
};

// ---------- телефон
const phone = {
  // рисование: в нашем раунде над холстом висит лицо того, кого рисуешь
  draw(s, a) { if (a.got()) return a.ok(); const q = s.ask ? s.ask[a.me] : s.q; if (!q) return a.look(); return `<div style="display:flex;align-items:center;gap:12px;justify-content:center">${s.of ? a.av(s.of[a.me], 54) : ''}<h2>${a.esc(a.T(q))} ${s.of ? '🤫' : ''}</h2></div>${a.timer}<canvas id="cv" width="600" height="600" style="max-height:48vh;max-width:48vh"></canvas><div class="pal" id="pal"></div>${a.send()}`; },
  wanted(s, a) {
    if (s.st === 'guess') return s.by === a.me ? a.W('🤐', a.t('Это твой рисунок. Молчи и делай честное лицо', 'This is your drawing. Stay quiet and look innocent')) : `<h2 class="mid">${a.t('Кто на плакате?', 'Who is on the poster?')}</h2>${a.timer}${a.faceGrid(s.opts.map(x => x.face))}`;
    if (s.st === 'wall') return a.H2(s.q) + a.optList(s.opts);
    const g = (s.gains || {})[a.me]; return g && s.st === 'res' ? a.W('🎯', `<span style="font-size:44px;color:#6dff9d">+${g}</span>`) : a.look();
  },
};

const pads = {
  // покер лжецов: отметь 1–3 карты и положи, либо кричи «врёшь». Вне хода гадаешь, врёт ли сосед; вылетел – ставки и помидоры
  poker(c, s, a) {
    const t = a.t, T = a.T, my = c.st === 'turn', out = c.st === 'out', sel = new Set(), head = c.r ? `<div class="pkr">${t('На столе', 'On the table')}: <b>${c.ri} ${a.esc(T(c.r))}</b></div>` : '';
    const face = id => a.av(id, 40);
    if (out) { a.box(`<div class="list" style="gap:10px;padding-top:4px"><h2 class="mid">🥧 ${t('Ты в сливках. Теперь ты зритель с помидорами', 'You got creamed. Now you are a spectator with tomatoes')}</h2>${c.bet ? `<div class="pill mid">${t('Твоя ставка', 'Your bet')}: <b>${a.esc(a.P(c.bet).name)}</b></div>` : `<div class="dim mid">${t('Кто пересидит всех?', 'Who will survive?')}</div>`}<div class="gr">${(c.alive || []).map(id => `<button data-h="${id}">${a.av(id)}${a.esc(a.P(id).name)}<span style="font-size:24px">${c.bet ? '🍅' : '💰'}</span></button>`).join('')}</div></div>`); a.each(a.app, '[data-h]', d => { a.tap(c.bet ? 'TOM' : 'BET', { d: d.h }); a.vib(25); }); return; }
    const last = c.last ? `<div class="pkl">${face(c.last.id)} <span>${a.esc(a.P(c.last.id).name)}: <b>${c.last.n} × ${c.ri}</b></span></div>` : '';
    const act = my ? `<div class="pka"><button id="put" class="big" disabled>${t('Положить', 'Play')}</button>${c.last ? `<button id="lie" class="big lie6">${t('ВРЁШЬ!', 'LIAR!')}</button>` : ''}</div>` : c.last && c.last.id !== a.me ? `<div class="pka"><button id="g1" class="gs6 ${c.g === 1 ? 'sel' : ''}">🤥 ${t('Врёт', 'Lying')}</button><button id="g0" class="gs6 ${c.g === 0 ? 'sel' : ''}">😇 ${t('Честно', 'Honest')}</button></div><div class="dim mid">${t('Угадаешь – получишь очко', 'Guess right, get a point')}</div>` : `<div class="dim mid" style="padding:16px">${c.st === 'look' ? t('Сейчас раздадут', 'Dealing soon') : t('Сохраняй каменное лицо', 'Keep a poker face')}</div>`;
    a.box(`<div class="col" style="gap:9px">${head}${my ? `<h2 class="mid hot6">${t('ТВОЙ ХОД! Выбери 1–3 карты', 'YOUR TURN! Pick 1–3 cards')}</h2>` : c.who ? `<h2 class="mid" style="font-size:16px;opacity:.85">${t('Ходит', 'Playing')}: ${a.esc(a.P(c.who).name)}</h2>` : ''}${last}<div class="pkh ${my ? '' : 'dim6'}">${c.cards.map(x => `<button data-h="${x.i}" class="pkc ${x.ok ? 'ok' : ''}"><span>${x.icon}</span><small>${a.esc(T(x.n))}</small></button>`).join('')}</div>${act}</div>`);
    if (my) { a.vib([40, 40, 40]); a.each(a.app, '[data-h]', (d, b) => { const i = +d.h; if (sel.has(i)) sel.delete(i); else if (sel.size < 3) sel.add(i); b.classList.toggle('up', sel.has(i)); a.$('#put').disabled = !sel.size; a.$('#put').textContent = sel.size ? `${t('Положить', 'Play')} ${sel.size}` : t('Положить', 'Play'); a.vib(12); }); a.$('#put').onclick = () => { if (sel.size) { a.tap('PUT', { d: [...sel] }); a.$('#put').disabled = true; } }; }
    for (const [i, k] of [['#lie', 'LIE'], ['#g1', 'G1'], ['#g0', 'G0']]) { const e = a.$(i); if (e) e.onclick = () => { a.tap(k); a.vib(30); if (k !== 'LIE') { a.app.querySelectorAll('.gs6').forEach(x => x.classList.toggle('sel', x === e)); } }; }
  },
  // драка: бег, прыжок, лечь, удар
  brawl(c, s, a) {
    a.box(`<div class="col" style="flex:1.15"><div style="flex:1.5;display:flex;gap:10px"><div class="key" id="A" style="font-size:54px">◀</div><div class="key" id="Z" style="font-size:54px">▶</div></div><div class="key" id="D6" style="flex:.6;font-size:28px">⬇ ${a.t('лечь', 'duck')}</div></div><div class="col"><div class="key blu" id="J6" style="font-size:30px">⬆<small>${a.t('прыжок', 'jump')}</small></div><div class="key red" id="H6" style="font-size:44px;flex:1.3">${c.w || '👊'}<small>${a.t('удар', 'hit')}</small></div></div>`);
    const p = a.pad(); a.LR(a.$('#A'), a.$('#Z')); a.hold(a.$('#J6'), () => a.tap('J')); a.hold(a.$('#H6'), () => a.tap('H')); a.hold(a.$('#D6'), () => { a.pad().y = 1; a.sendPad(1); }, () => { a.pad().y = 0; a.sendPad(1); });
  },
};

const css = `
.wall6{background:repeating-linear-gradient(90deg,#5a3418 0 150px,#4c2b13 150px 156px,#633a1c 156px 310px,#472810 310px 316px);inset:0;padding:30px 80px 40px}
.wwall{display:flex;align-items:center;justify-content:center;gap:90px;width:100%;height:100%}.wpin{position:relative;flex:none}.wside{width:880px;display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}.wf{gap:16px}.wf .pl{width:180px;font-size:24px}
.wp{width:var(--w);transform:rotate(var(--r));background:radial-gradient(circle at 20% 15%,#d9b56f88,#0000 30%),radial-gradient(circle at 85% 80%,#a8743a88,#0000 34%),#ecd6a2;color:#33170c;padding:calc(var(--w)*.045);border-radius:6px;box-shadow:0 24px 70px #000c,inset 0 0 90px #a8743a99;position:relative;text-align:center;font-weight:900;clip-path:polygon(1% 0,30% 1%,62% 0,99% 1%,100% 34%,99% 70%,100% 99%,66% 100%,34% 99%,0 100%,1% 62%,0 28%)}
.wp .nail{position:absolute;left:50%;top:8px;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#eee,#555)}.wt{font-size:calc(var(--w)*.073);letter-spacing:.02em;line-height:1.1;margin:calc(var(--w)*.02) 0;white-space:nowrap}.wt .e{font-size:.7em;color:#9a2410}.wi6{width:calc(var(--w)*.72);height:calc(var(--w)*.72);margin:0 auto;border:6px solid #33170c;overflow:hidden;background:#f2dfb2}.wi6 img{width:100%;height:100%;object-fit:cover;mix-blend-mode:multiply;filter:sepia(.35) contrast(1.05)}
.wc{font-size:calc(var(--w)*.052);line-height:1.15;margin-top:14px;overflow-wrap:anywhere}.wc .e{color:#9a2410;font-size:.86em}.wr{font-size:calc(var(--w)*.1);color:#9a2410;line-height:1.1}.wn{font-size:calc(var(--w)*.1);margin-top:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.gold6{outline:16px solid #ffcf4a;outline-offset:6px;clip-path:none}
.wgrid{display:grid;grid-template-columns:repeat(var(--k),auto);gap:16px 46px;justify-content:center;align-items:center}.wgrid .wp{padding-bottom:12px}.wnum{position:absolute;left:-16px;top:-10px;width:64px;height:64px;border-radius:50%;background:#9a2410;display:grid;place-items:center;font-size:34px;border:4px solid #ffcf4a}.stamp{position:absolute;left:-30px;right:-30px;top:44%;font-weight:900;font-size:74px;color:#d01818;border:12px solid #d01818;border-radius:18px;text-align:center;rotate:-14deg;background:#ecd6a2cc;line-height:1.1;padding:10px}
.pkr{background:#33170c;border:3px solid #ffcf4a;border-radius:16px;padding:9px;text-align:center;font-size:18px;font-weight:800}.pkr b{color:#ffcf4a;font-size:22px}.pkl{display:flex;align-items:center;justify-content:center;gap:9px;font-size:16px}.hot6{color:#ffcf4a;animation:h6 .6s infinite alternate}@keyframes h6{to{transform:scale(1.05)}}.pkh{flex:1;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-content:center;min-height:0}.dim6{opacity:.75}.pkc{width:30%;max-width:112px;aspect-ratio:.72;max-height:24vh;background:#fff6e0;color:#33170c;border-radius:14px;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;border:4px solid #c9a86a;transition:transform .12s}.pkc span{font-size:44px;line-height:1.1}.pkc small{font-size:12px;font-weight:800}.pkc.ok{border-color:#1fae4f;background:#eaffda}.pkc.up{transform:translateY(-12px) scale(1.05);outline:5px solid #ff5a3c}.pka{display:flex;gap:10px}.pka button{flex:1}.pka .big{font-size:20px;padding:20px 6px}.pka .big:disabled{opacity:.35}.lie6{background:linear-gradient(#ffcf4a,#e08a10);color:#33170c;box-shadow:0 6px 0 #8a5206}.gs6{font-weight:800;font-size:18px;padding:17px 6px}`;

// сцена подключает css сама, телефон – нет
if (document.querySelector('#app')) document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

export default { stage, phone, pads, css, after() { } };
