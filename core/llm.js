// Локальная языковая модель через Ollama (http://127.0.0.1:11434). Нет модели – ask() вернёт null, игра идёт на заготовках.
// Запросы идут по одному. Фоновые (bg) ждут, пока играют мини-игру: видеокарта нужнее картинке.
const http = require('http'), fs = require('fs'), path = require('path');
module.exports = (cfg = {}, busy = () => false) => {
  const U = new URL(cfg.url || 'http://127.0.0.1:11434'), OFF = cfg === false || cfg.off || process.env.NOLLM;
  const PREF = (() => { try { const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'models.json'), 'utf8')); return (Array.isArray(j) ? j : j.models || []).map(x => x.model || x); } catch { return ['gemma4:e4b', 'qwen3.5:9b', 'qwen3.5:4b']; } })();
  let model = null, think = true, run = null, tried = 0; const Q = [], stat = { n: 0, bad: 0, ms: 0 };

  const req = (p, body, ms) => new Promise((res, rej) => {
    const q = http.request({ hostname: U.hostname, port: U.port || 80, path: p, method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' } }, r => { let b = ''; r.setEncoding('utf8'); r.on('data', d => b += d); r.on('end', () => { try { const j = JSON.parse(b); r.statusCode < 400 ? res(j) : rej(new Error(j.error || r.statusCode)); } catch (e) { rej(e); } }); });
    const t = setTimeout(() => q.destroy(new Error('долго')), ms); q.on('close', () => clearTimeout(t)); q.on('error', rej); q.end(body && JSON.stringify(body));
  });
  // какая модель есть: заданная в настройках, иначе первая знакомая, иначе любая
  async function probe() {
    if (OFF) return; tried = Date.now(); try { const L = (await req('/api/tags', null, 2500)).models.map(m => m.name), has = n => L.find(x => x === n || x === n + ':latest'); const m = (cfg.model && has(cfg.model)) || PREF.map(has).find(Boolean) || L[0] || null; if (m !== model) { model = m; if (m) { console.log('Модель:', m); warm(); } } } catch { model = null; }
  }
  const warm = () => ask({ sys: 'Отвечай одним словом.', user: 'Привет', max: 8, bg: true, ms: 90000 }); // загрузить в память заранее
  const body = o => ({ model, stream: false, keep_alive: '3h', ...(think ? { think: false } : {}), ...(o.schema ? { format: o.schema } : {}), options: { temperature: o.temp ?? .85, top_p: .92, repeat_penalty: 1.08, num_predict: o.max || 220, num_ctx: 4096 }, messages: [{ role: 'system', content: o.sys || '' }, { role: 'user', content: o.user }] });
  async function go(o) {
    const t0 = Date.now(); let r; try { r = await req('/api/chat', body(o), o.ms || 15000); } catch (e) { if (think && /think/i.test(e.message)) { think = false; r = await req('/api/chat', body(o), o.ms || 15000); } else throw e; }
    stat.n++; stat.ms += Date.now() - t0; const t = r.message?.content || ''; if (!o.schema) return t.trim(); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  }
  async function pump() { if (run) return; const i = Q.findIndex(x => !x.bg || !busy()); if (i < 0) { if (Q.length) setTimeout(pump, 700); return; } const o = Q.splice(i, 1)[0]; if (o.till && Date.now() > o.till) { o.done(null); return pump(); } run = o; let v = null; try { v = model ? await go(o) : null; } catch (e) { stat.bad++; console.log('модель:', e.message); } run = null; o.done(v); pump(); }
  // {sys, user, schema?, max, temp, ms, bg} -> объект по схеме, строка или null
  function ask(o) { if (OFF || !model) { if (!OFF && Date.now() - tried > 20000) probe(); return Promise.resolve(null); } return new Promise(done => { Q.push({ ...o, done, till: o.bg ? 0 : Date.now() + (o.ms || 15000) }); pump(); }); }

  // чистая реплика: по-русски, без разметки, эмодзи, иероглифов и мусора. Не подошло – null
  function clean(t, max = 240, o = {}) {
    t = String(t || '').replace(/[*_#`~<>|\\{}[\]]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim(); if (/^["«][^"«»]+["»]$/.test(t)) t = t.slice(1, -1).trim();
    if (!t || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0600-\u06ff\u0e00-\u0e7f]/.test(t)) return null; const cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 4 || lat > cyr * .25) return null; if (!/[.!?…»)]$/.test(t)) { const p = Math.max(t.lastIndexOf('.'), t.lastIndexOf('!'), t.lastIndexOf('?')); if (p > 24) t = t.slice(0, p + 1); else if (o.whole) return null; else t += '.'; } // оборванная фраза
    if (t.length > max) { const c = t.slice(0, max), p = Math.max(c.lastIndexOf('.'), c.lastIndexOf('!'), c.lastIndexOf('?'), c.lastIndexOf('…')); if (p < max * .4) return null; t = c.slice(0, p + 1); } return t;
  }
  probe(); setInterval(() => { if (!model) probe(); }, 30000).unref?.();
  return { ask, clean, probe, get ok() { return !!model; }, get model() { return model; }, stat };
};
