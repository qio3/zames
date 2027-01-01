// Языковая модель для разговоров, тостов, шуток и перевода. Основная – DeepSeek по API (ключ вставляют один раз, страница /key),
// запасная без интернета – Ollama, если она установлена. Ничего нет – ask() вернёт null, игра идёт на заготовках.
// Ключ лежит в live/deepseek.key и никогда не попадает в журнал, ответы сервера и репозиторий.
const fs = require('fs'), path = require('path');
module.exports = (cfg = {}, busy = () => false, file = path.join(__dirname, '../live/deepseek.key')) => {
  const OFF = cfg === false || cfg?.off || process.env.NOLLM; cfg = cfg || {}; const DS = (process.env.DEEPSEEK_URL || cfg.url || 'https://api.deepseek.com').replace(/\/$/, ''), OL = cfg.ollama || 'http://127.0.0.1:11434', DM = cfg.model || 'deepseek-flash';
  const PREF = (() => { try { const j = JSON.parse(fs.readFileSync(path.join(__dirname, 'models.json'), 'utf8')); return (Array.isArray(j) ? j : j.models || []).map(x => x.model || x); } catch { return ['gemma4:e4b', 'gemma4:12b', 'qwen3.5:4b']; } })();
  const readKey = () => (process.env.DEEPSEEK_API_KEY || (() => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } })()).trim();
  let key = '', kind = null, model = null, state = 'none', vision = false, tried = 0, think = true, run = 0; const Q = [], stat = { n: 0, bad: 0, ms: 0 }; // state: none | ok | bad (ключ не подошёл) | empty (кончились деньги) | net (нет связи)

  async function http(base, p, body, ms, k) { // ошибки – без тела запроса: в нём бывает ключ
    let r; try { r = await fetch(base + p, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(k ? { Authorization: 'Bearer ' + k } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) }); } catch (e) { throw Object.assign(new Error(e.name === 'TimeoutError' ? 'долго' : 'нет связи'), { net: 1 }); }
    const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error('ответ ' + r.status), { code: r.status, text: String(j?.error?.message || j?.error || '').slice(0, 120) }); return j;
  }
  const mark = e => { state = e.code === 401 ? 'bad' : e.code === 402 ? 'empty' : e.net ? 'net' : state; };
  async function check(k) { try { const M = await http(DS, '/models', null, 9000, k); vision = ((M.data || []).find(m => m.id === DM)?.input_modalities || []).includes('image'); const b = await http(DS, '/user/balance', null, 9000, k).catch(() => null); return b && b.is_available === false ? 'empty' : 'ok'; } catch (e) { return e.code === 401 ? 'bad' : 'net'; } }
  async function probe() {
    if (OFF) return; tried = Date.now(); const k = readKey(); if (k && (k !== key || state !== 'ok')) { key = k; state = await check(k); }
    if (k && state === 'ok') { if (kind !== 'ds') { kind = 'ds'; model = DM; console.log('Модель: DeepSeek'); } return; } if (!k) { key = ''; state = 'none'; }
    try { const L = (await http(OL, '/api/tags', null, 1500)).models.map(m => m.name), m = PREF.map(n => L.find(x => x === n || x === n + ':latest')).find(Boolean) || null; if (m !== model) { model = m; kind = m ? 'ol' : null; if (m) { console.log('Модель:', m); ask({ sys: 'Отвечай одним словом.', user: 'Привет', max: 8, bg: true, ms: 90000 }); } } } catch { model = null; kind = null; }
  }
  // ключ со страницы /key: проверить, сохранить, вернуть состояние. Сам ключ обратно не отдаётся
  async function setKey(k) { k = String(k || '').trim(); if (!/^[\x21-\x7e]{16,200}$/.test(k)) return 'bad'; const s = await check(k); if (s === 'bad') return s; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, k, { mode: 0o600 }); try { fs.chmodSync(file, 0o600); } catch { } key = ''; state = 'none'; await probe(); return s; }

  // образец ответа по схеме: DeepSeek понимает json_object и пример в подсказке
  const sample = s => s.type === 'object' ? '{' + Object.entries(s.properties).map(([k, v]) => JSON.stringify(k) + ': ' + sample(v)).join(', ') + '}' : s.type === 'array' ? `[${sample(s.items)}]` : s.type === 'integer' || s.type === 'number' ? (s.minimum !== undefined ? `число от ${s.minimum} до ${s.maximum}` : 'число') : '"строка"';
  const parse = t => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  async function cloud(o, again) {
    let pic = null; if (o.image && vision) try { pic = `data:image/${/png$/.test(o.image) ? 'png' : 'jpeg'};base64,` + fs.readFileSync(o.image).toString('base64'); } catch { }
    const sys = (o.sys || '') + (o.schema ? `\nОтветь только объектом json такого вида: ${sample(o.schema)}` : ''), r = await http(DS, '/chat/completions', { model: DM, thinking: { type: 'disabled' }, temperature: o.temp === undefined ? 1.1 : Math.min(1.3, o.temp + .25), max_tokens: (o.max || 220) * 2, ...(o.schema ? { response_format: { type: 'json_object' } } : {}), messages: [{ role: 'system', content: sys }, { role: 'user', content: pic ? [{ type: 'text', text: o.user }, { type: 'image_url', image_url: { url: pic } }] : o.user }] }, o.ms || 15000, key).catch(e => { if (pic && e.code >= 400 && e.code < 500 && ![401, 402, 429].includes(e.code)) { vision = false; return null; } throw e; }), t = r?.choices?.[0]?.message?.content || ''; if (!r) return cloud({ ...o, image: undefined });
    if (!o.schema) return t.trim(); try { return parse(t); } catch (e) { if (again) throw new Error('пустой ответ'); return cloud(o, 1); } // иногда вместо json приходят пробелы
  }
  async function local(o) { const b = { model, stream: false, keep_alive: '3h', ...(think ? { think: false } : {}), ...(o.schema ? { format: o.schema } : {}), options: { temperature: o.temp ?? .85, top_p: .92, repeat_penalty: 1.08, num_predict: o.max || 220, num_ctx: 4096 }, messages: [{ role: 'system', content: o.sys || '' }, { role: 'user', content: o.user }] }; let r; try { r = await http(OL, '/api/chat', b, o.ms || 15000); } catch (e) { if (think && /think/i.test(e.text || '')) { think = false; return local(o); } throw e; } const t = r.message?.content || ''; return o.schema ? parse(t) : t.trim(); }
  async function pump() {
    const max = kind === 'ds' ? 5 : 1; while (run < max && Q.length) { let i = Q.findIndex(x => !x.bg); if (i < 0 && (kind === 'ds' || !busy())) i = Q.length ? 0 : -1; if (i < 0) { setTimeout(pump, 700); return; } const o = Q.splice(i, 1)[0]; if (o.till && Date.now() > o.till) { o.done(null); continue; } run++; const t0 = Date.now(); // своя видеокарта занята игрой – фоновое подождёт; облаку всё равно
      (kind === 'ds' ? cloud(o) : kind ? local(o) : Promise.resolve(null)).then(v => { stat.n++; stat.ms += Date.now() - t0; return v; }, e => { stat.bad++; if (kind === 'ds') { mark(e); if (state !== 'ok' && state !== 'net') { kind = null; model = null; probe(); } } console.log('модель:', e.message); return null; }).then(v => { run--; o.done(v); pump(); }); }
  }
  // {sys, user, schema?, max, temp, ms, bg} -> объект по схеме, строка или null
  function ask(o) { if (OFF || !kind) { if (!OFF && Date.now() - tried > 20000) probe(); return Promise.resolve(null); } return new Promise(res => { let t = null; const done = v => { clearTimeout(t); res(v); }; if (!o.bg) t = setTimeout(() => res(null), (o.ms || 15000) + 800); Q.push({ ...o, done, till: o.bg ? 0 : Date.now() + (o.ms || 15000) }); pump(); }); } // срочный вопрос не ждёт дольше своего срока, даже если модель занята

  // чистая реплика: по-русски, без разметки, эмодзи, иероглифов и мусора. Не подошло – null
  function clean(t, max = 240, o = {}) {
    t = String(t || '').replace(/[*_#`~<>|\\{}[\]]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim(); if (/^["«][^"«»]+["»]$/.test(t)) t = t.slice(1, -1).trim();
    if (!t || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0600-\u06ff\u0e00-\u0e7f]/.test(t)) return null; const cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 4 || lat > cyr * .25) return null; if (!/[.!?…»)]$/.test(t)) { const p = Math.max(t.lastIndexOf('.'), t.lastIndexOf('!'), t.lastIndexOf('?')); if (p > 24) t = t.slice(0, p + 1); else if (o.whole) return null; else t += '.'; } // оборванная фраза
    if (t.length > max) { const c = t.slice(0, max), p = Math.max(c.lastIndexOf('.'), c.lastIndexOf('!'), c.lastIndexOf('?'), c.lastIndexOf('…')); if (p < max * .4) return null; t = c.slice(0, p + 1); } return t;
  }
  // английский перевод: латиница, без разметки; не подошло – null
  const cleanEn = (t, max = 260) => { t = String(t || '').replace(/[*_#`~<>|\\{}[\]]/g, '').replace(/\s+/g, ' ').trim(); if (/^["“][^"“”]+["”]$/.test(t)) t = t.slice(1, -1); return t && !/[а-яё\u3040-\u9fff]/i.test(t) && t.length <= max ? t : null; };
  probe(); setInterval(() => { if (!kind || (state !== 'ok' && readKey())) probe(); else if (kind === 'ol' && readKey()) probe(); }, 12000).unref?.();
  return { ask, clean, cleanEn, probe, setKey, get ok() { return !!kind; }, get model() { return model; }, get state() { return state; }, get kind() { return kind; }, get vision() { return vision && kind === 'ds'; }, stat };
};
