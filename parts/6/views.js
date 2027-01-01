// Экраны части 6: счёт команд в таблице, итог командной игры, цвет команды на телефоне.
const C = ['#2b7bff', '#ff2b40'], bi = (ru, en) => ({ ru, en }), NM = [bi('СИНИЕ', 'BLUE'), bi('КРАСНЫЕ', 'RED')], DD = [bi('за Деда Мороза', 'for Ded Moroz'), bi('за Санту', 'for Santa')];
const teams = D => (D && D.meta && D.meta.teams) || { of: {}, w: [0, 0] };
const big = (api, w, hot) => `<div class="t6">${[0, 1].map(s => `<div class="t6n" style="background:${C[s]}"><b>${api.b1(NM[s])}</b><i>${api.b1(DD[s])}</i></div>`).join(`<div class="t6s"><span class="${hot === 0 ? 'slam' : ''}">${w[0]}</span><em>:</em><span class="${hot === 1 ? 'slam' : ''}">${w[1]}</span></div>`)}</div>`;

let A = null; // телефон: рамка и ярлык своей команды, видны и во время игры
const badge = () => { const D = A && A.D; if (!D) return; const s = teams(D).of[A.me]; let e = document.getElementById('t6b'); if (s === undefined || D.s.phase === 'lobby') { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 't6b'; document.body.append(e); e.innerHTML = '<span></span>'; } if (e.dataset.s !== String(s)) { e.dataset.s = s; e.style.setProperty('--t', C[s]); e.firstChild.textContent = A.T(NM[s]); } };
export default {
  css: `.t6{display:flex;align-items:center;justify-content:center;gap:34px;width:100%}.t6n{border-radius:28px;padding:12px 40px;min-width:470px;box-shadow:0 12px 40px #0008}.t6n b{display:block;font-size:54px;font-weight:900;line-height:1.05}.t6n i{font-style:normal;font-size:25px;opacity:.85}.t6s{display:flex;align-items:center;gap:22px;font-size:128px;font-weight:900;line-height:1;text-shadow:0 8px 30px #000a}.t6s em{font-style:normal;opacity:.6}.t6s span{display:inline-block}
.r6{display:grid;grid-template-columns:1fr 1fr;gap:34px;width:100%}.r6>div{border-radius:40px;padding:22px 20px;display:flex;justify-content:center;flex-wrap:wrap;gap:12px 18px;align-content:center;min-height:470px}.r6 .pl{width:190px;gap:5px;font-size:27px}.r6 small{font-size:20px;min-height:24px;font-weight:600;line-height:1.1}.pl u{text-decoration:none;color:#fff;font-weight:900;font-size:34px;text-shadow:0 2px 8px #0008}
.b6{display:flex;flex-direction:column;gap:9px;align-items:center}.b6 .bar i{width:26px;height:58px;border-radius:12px;flex:none}
#t6b{position:fixed;inset:0;pointer-events:none;z-index:30;border:5px solid var(--t)}#t6b span{position:absolute;right:0;bottom:0;background:var(--t);color:#fff;font-weight:900;font-size:16px;padding:4px 16px;border-radius:12px 0 0 0}`,
  stage: {
    scores(s, first, api) {
      const D = api.D, t = teams(D), L = [...D.players].sort((a, b) => b.score - a.score).filter(p => p.on || p.score).slice(0, 10), mx = Math.max(1, ...L.map(p => p.score)), n = L.length > 7; api.music('lobby', .35);
      api.pg(`${big(api, t.w)}<div class="b6">${L.map(p => `<div class="bar">${t.of[p.id] === undefined ? '' : `<i style="background:${C[t.of[p.id]]}"></i>`}${api.av(p, n ? 62 : 74)}<b>${api.esc(p.name)}</b><div class="f" style="--c:${t.of[p.id] === undefined ? p.color : C[t.of[p.id]]};height:${n ? 46 : 54}px" data-w="${p.score / mx * 740}"></div><em>${p.score}</em></div>`).join('')}</div>`, 'wi'); requestAnimationFrame(() => requestAnimationFrame(() => api.ui.querySelectorAll('.f').forEach(f => { f.style.width = f.dataset.w + 'px'; })));
    },
    minires(s, first, api) {
      const N = s.note || {}, ids = s.ranks.flat(), tw = ids.length && N[ids[0]] ? N[ids[0]].tw : undefined, team = tw !== undefined, pay = id => Math.max(0, s.gains[id] || 0) + (team ? (tw < 0 ? 300 : N[id] && N[id].tm === tw ? 600 : 0) : 0), one = (id, j) => `<div class="pl pop" style="--d:${.15 + j * .1}s">${api.av(id, ids.length > 6 ? 118 : 140)}<span>${api.esc(api.P(id).name)}</span><small>${api.b1(N[id])}</small><u>+${pay(id)}</u></div>`;
      api.setBg(.3); api.sfx('fanfare', .7); api.party(10); if (!team) return api.pg(`<h1 class="slam" style="font-size:96px;color:${s.win ? '#6dff9d' : 'var(--red)'}">${s.win ? api.bb('КОЗА СДУЛАСЬ!', 'THE GOAT IS DONE!') : api.bb('КОЗА ВАС СОЖРАЛА', 'THE GOAT ATE YOU')}</h1><div class="row" style="gap:16px 20px">${ids.map(one).join('')}</div>`);
      const w = teams(api.D).w; api.pg(`<h1 class="slam" style="font-size:84px;text-shadow:0 0 50px ${tw < 0 ? '#fff' : C[tw]}">${tw < 0 ? api.bb('НИЧЬЯ!', 'A DRAW!') : api.bb(`${NM[tw].ru} ПОБЕЖДАЮТ!`, `${NM[tw].en} WINS!`)}</h1>${big(api, w, tw)}<div class="r6">${[0, 1].map(k => `<div style="background:${C[k]}${k === tw ? 'd8' : '55'};${k === tw ? 'box-shadow:0 0 60px ' + C[k] : ''}">${ids.filter(i => N[i].tm === k).map(one).join('')}</div>`).join('')}</div>`, 'wi');
    },
  },
  after(s, api) { if (!A) { A = api; setInterval(badge, 400); } badge(); },
};
