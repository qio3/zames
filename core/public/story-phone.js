// Сюжетные раунды на телефоне: решения, разговор, тост, чоканье, концовка, светошоу.
export default api => {
  const { esc, t, T, P, av, answer, got, sel, W, look, ok, H2, send, ta, timer, ev, vib } = api, me = () => api.me, $ = api.$;
  const line = (id, max, ph) => `<input id="${id}" maxlength="${max}" autocomplete="off" placeholder="${ph}" style="font-size:24px;text-align:center;padding:20px">`;
  const views = {
    choice(s) {
      if (s.st === 'intro') return W(s.icon || '🔀', esc(T(s.q))); if (s.st === 'res') return s.mode === 'each' ? look() : W(s.opts[s.pick]?.icon || '🔀', esc(T(s.opts[s.pick]?.n)));
      const mine = s.mode !== 'solo' || s.who === me(), head = s.mode === 'solo' ? (mine ? t('Решаешь ты!', 'You decide!') : t(`Подскажи: решает ${P(s.who).name}`, `Advise: ${P(s.who).name} decides`)) : s.mode === 'each' ? t('Только за себя. Никто не увидит', 'Just for you. Nobody will see') : '';
      return `${head ? `<div class="pill mid">${s.mode === 'each' ? '🤫 ' : ''}<b>${esc(head)}</b></div>` : ''}${H2(s.q)}<div class="ans one ${got() ? 'off' : ''}">${s.opts.map((o, i) => `<button data-a="${i}" class="${sel(i)}"><span style="font-size:38px">${o.icon || ''}</span><br>${esc(T(o.n))}${o.d ? `<div class="dim" style="font-size:14px;font-weight:500">${esc(T(o.d))}</div>` : ''}${o.pts ? `<div style="color:#fff6a8">${o.pts > 0 ? '+' : ''}${o.pts}</div>` : ''}</button>`).join('')}</div>`;
    },
    talk(s) {
      if (s.st === 'ask') return got() ? ok() + api.tamHtml() : `<div class="pill">🎯 <b>${esc(T(s.goal))}</b></div>${s.last ? `<div class="dim mid">«${esc(T(s.last))}»</div>` : ''}${timer}${api.wordHtml()}${ta('tx', 3, 90)}${send()}${api.tamHtml()}`;
      if (s.st === 'reply') return s.best === me() ? W('🏆', t('Твоя фраза сработала!', 'Your line worked!'), `<h2 style="color:#6dff9d">+${s.gains[me()] || 0}</h2>`) : s.worst === me() ? W('🙈', t('Это было лишнее', 'That did not help')) : W('👂', t('Слушай ответ', 'Listen to the reply')); if (s.st === 'res') return W(s.ok ? '🎉' : '💔', s.ok ? t('Уговорили!', 'Convinced!') : t('Не вышло', 'No luck')); return W(s.icon || '🗣️', esc(T(s.who)));
    },
    toast(s) {
      if (s.st === 'ask') return got() ? ok() : `<div class="c" style="flex:none"><div style="font-size:84px">🥂</div></div>${H2(s.q)}${api.wordHtml()}${line('tx', 22, t('одно слово', 'one word'))}${send()}`;
      if (s.st === 'clink') return got() ? W('🥂', t('Дзынь!', 'Clink!')) : `<button id="gls" class="key red" style="flex:1;font-size:150px">🥂<small style="font-size:22px">${t('Жми ровно на «ДЗЫНЬ!»', 'Tap exactly on “CLINK!”')}</small></button>`;
      if (s.st === 'res') { const g = s.gains[me()]; return g ? W('🥂', `<span style="color:#6dff9d;font-size:44px">+${g}</span>`) : W('🍷', t('Мимо бокала', 'You missed the glass')); } return W('🥂', t('Слушай тост', 'Listen to the toast'));
    },
    ending(s) { if (s.st === 'card') return W(s.icon || '🎬', esc(T(s.n))); const x = (s.items || []).find(x => x.id === me()); return x && x.t ? W('📜', esc(P(me()).name + ' ' + t(x.t, x.e || x.t))) : W('📜', t('Сейчас узнаешь свою судьбу', 'Your fate is coming')); },
    lights(s) { return s.st === 'up' ? W('📱', t('Подними телефон экраном к друзьям. Яркость на максимум!', 'Raise your phone, screen to your friends. Full brightness!')) : ''; },
    recap() { return W('📖', t('Слушай и вспоминай', 'Listen and remember')); },
  };
  function after(s) { const g = $('#gls'); if (g) ev(g, 'pointerdown', e => { e.preventDefault(); vib([30, 30, 120]); answer(Math.round(api.now() - s.at)); }); const x = $('#tx'); if (x && x.tagName === 'INPUT') x.onkeydown = e => { if (e.key === 'Enter') { x.blur(); $('#tok')?.click(); } }; }
  return { views, after };
};
