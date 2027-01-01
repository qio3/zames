// Сюжет части 7 и финал Саги: союзники, решения, разговоры, тост, концовки, пересказ. Раунды и тексты игр – в part.js.
const B = (ru, en) => ({ ru, en: en ?? ru });
const ERA = { 3: B('Рождество', 'Christmas'), 4: B('2077 год', 'the year 2077'), 5: B('1934 год', 'the year 1934'), 6: B('1899 год', 'the year 1899') }, ICON = { 3: '👹', 4: '🛰️', 5: '🥗', 6: '🚂' };
const FROM = { 3: B('Записка с прошлого Рождества', 'A note from last Christmas'), 4: B('Записка из 2077 года', 'A note from 2077'), 5: B('Записка из 1934 года', 'A note from 1934'), 6: B('Записка из 1899 года', 'A note from 1899') };
const SHORT = { 3: B('Рождество', 'Christmas'), 4: B('2077', '2077'), 5: B('1934', '1934'), 6: B('1899', '1899') }; exports.ERA = ERA; exports.FROM = FROM; exports.ICON = ICON;

// ---------- кто придёт к великим часам. st: ally – в строю, foe – у Часовщика, card – прислал открытку, empty – пустое место, hold – держит портал
// Решают флаги Саги, а чего Сага не знает, то решают поступки этой части
const allies = (m, f) => {
  const ch = m.ch || {}, L = [], add = (k, st, ru, en) => L.push({ k, st, why: B(ru, en) }), sp = m.spirit ?? 50;
  ch.hold === 'goat' ? add('goat', 'hold', 'Держит портал. Зубами', 'Holding the portal. With her teeth') : add('goat', 'ally', 'Всегда с вами. Вы не просили', 'Always with you. Nobody asked');
  if (f.krampus === 'boss') add('krampus', 'foe', 'Его так и не позвали за стол', 'You never invited him to the table'); else if (f.krampus === 'friend') add('krampus', 'ally', 'Вы позвали его за стол. Он помнит', 'You invited him to the table. He remembers'); else if (ch.redo === 'greedy') add('krampus', 'card', '«Вы всё отмотали, и пирожки опять сырые»', '“You rewound everything and the pies are raw again”'); else add('krampus', 'ally', 'Ценит честных. И голодных', 'Respects the honest. And the hungry');
  if (f.ded === 'friend') add('ded', 'ally', 'Вы с ним поговорили. С ним никто не говорил', 'You talked to him. Nobody ever does'); else if (f.ded === 'off') add('ded', 'empty', 'Выключен. Спасибо, ребята', 'Switched off. Thanks, guys'); else if (f.ded === 'tyrant') add('ded', 'foe', 'Усыпил всех один раз. Ему понравилось', 'Put everyone to sleep once. He liked it'); else if (f.ded === 'mimic') add('ded', 'foe', 'Это не Дед. Это мимик в колпаке', 'That is not D.E.D. That is a mimic in a hat'); else if (ch.lap === 'stay') add('ded', 'empty', 'Ждал вас в будущем. Вы не пришли', 'Waited for you in the future. You never came'); else if (ch.lap === 'go') add('ded', 'ally', 'Вы спасли его сервер', 'You saved his server');
  if (f.graf === 'friend') add('graf', 'ally', 'Вы раскрыли его дело. И его салат', 'You solved his case. And his salad'); else if (f.graf === 'angry') add('graf', 'card', '«Не приду. Вы знаете, за что»', '“I am not coming. You know why”'); else if (f.graf === 'salad') add('graf', 'empty', 'Съеден салатом', 'Eaten by a salad');
  if (f.clara === 'free') add('clara', 'ally', 'Вы её отпустили. Пришла сама', 'You set her free. She came on her own'); else if (f.clara === 'stays') add('clara', 'card', '«Смена не кончилась. Клара»', '“My shift is not over. Clara”');
  if (f.don === 'friend') add('don', 'ally', 'Семья есть семья', 'Family is family'); else if (f.don === 'rich') add('don', 'card', '«Деньги дошли. Я нет»', '“The money arrived. I did not”'); else if (f.don === 'jail') add('don', 'empty', 'Сидит. Передавал привет', 'In jail. Sends his regards'); else if (ch.lap === 'go') add('don', 'ally', 'Вы попробовали его холодец', 'You tried his jelly');
  if (f.train === 'ours') add('train', 'ally', 'Поезд ваш. Опаздывает красиво', 'The train is yours. Fashionably late'); else if (f.train === 'lost') add('train', 'empty', 'Поезд ушёл. Буквально', 'That train has left. Literally');
  if (f.graf === 'salad') add('moose', 'card', '«Ищу графа в салате. Дело движется»', '“Searching the salad for the Count. Making progress”'); else add('moose', 'ally', 'Закон на вашей стороне. Штрафы тоже', 'The law is on your side. So are the fines');
  if (sp < 30) add('santa', 'card', '«Весь год следил. Всё видел. Санта»', '“I watched all year. I saw everything. Santa”'); else add('santa', 'ally', 'Вы в хорошем списке. Почти все', 'You are on the nice list. Most of you');
  if (ch.mummy === 'save') add('mummy', 'ally', 'Вы вытащили дедушку из-под завала', 'You pulled grandpa out of the rubble'); else if (ch.mummy === 'hand') add('mummy', 'empty', 'Дедушка под завалом. Вы взяли стрелку', 'Grandpa is under the rubble. You took the hand');
  if (ch.guard === 'dance') add('zina', 'ally', 'Вы пригласили её на медляк', 'You asked her for a slow dance'); else if (ch.guard === 'hand') add('zina', 'card', '«Шар оплатить до пятницы. Зинаида»', '“Pay for the disco ball by Friday. Zina”');
  if (ch.talk_mirror === 'good') add('twins', 'ally', 'Вы договорились с отражениями', 'You made a deal with the reflections'); else if (ch.talk_mirror === 'bad') add('twins', 'foe', 'Отражения обиделись и ушли к нему', 'The reflections got offended and joined him');
  if (ch.hold === 'drop') { let n = 0; for (const a of L) if (a.st === 'ally' && ++n > 3) { a.st = 'card'; a.why = B('Портал захлопнулся перед носом', 'The portal slammed in their face'); a.late = 1; } }
  return L;
};
exports.allies = allies;

exports.make = (R, H) => { // H: {add(id, заслуга, сколько), year}
  const F = () => R.saga.flags(), list = () => allies(R.mem, F()), friends = () => list().filter(a => a.st === 'ally').length, past = () => R.saga.before('7'), nm = id => R.name(id), same = (a, b) => R.saga.norm(a) === R.saga.norm(b), idOf = n => R.live().find(p => same(p.name, n))?.id, rescued = m => m.ch.mummy === 'save' || m.ch.guard === 'dance';
  // кого не хватает за столом: портал закрылся, а друзей, чтобы вытащить, мало
  const missing = () => { const ch = R.mem.ch || {}, n = friends(), sp = R.mem.spirit ?? 50; return ch.hold === 'drop' ? 'friends' : ch.hold === 'goat' ? (n >= 6 || sp >= 75 ? null : 'goat') : ch.hold === 'me' ? (n >= 4 || sp >= 65 ? null : 'holder') : null; };
  // прошлые предатели, которые сидят сегодня в комнате: самый отпетый первым
  const rats = () => { const T = {}; for (const r of past()) for (const n of r.traitors || []) { const id = idOf(n); if (id) (T[id] = T[id] || []).push(r.n); } return Object.entries(T).map(([id, p]) => ({ id, p })).sort((a, b) => b.p.length - a.p.length); };

  // ---------- решения
  const choices = {
    era: {
      icon: '🕰️', mode: 'all', q: B('За какой стрелкой прыгаем первой?', 'Which hand do we jump for first?'), p: B('Вторая остынет, и хозяйничать там останется он', 'The other one goes cold, and he takes over there'), say: 'ch_era',
      opts: [
        { k: 'egypt', icon: '🏺', n: B('К фараону на огонёк', 'Drop by the pharaoh’s'), d: B('Тепло, сухо, проклятия', 'Warm, dry, cursed'), say: 'ch_era_egypt' },
        { k: 'disco', icon: '🪩', n: B('На танцы в восемьдесят седьмой', 'Dancing in eighty-seven'), d: B('Громко, потно, сторож злой', 'Loud, sweaty, mean guard'), say: 'ch_era_disco' },
      ],
    },
    mummy: {
      icon: '🏺', mode: 'solo', who: 'top', q: B('Гробница рушится. Что хватаем?', 'The tomb is collapsing. What do we grab?'), p: B('Дедушка застрял, стрелка катится в трещину. Рук хватит на одно', 'Grandpa is stuck, the clock hand is rolling away. Pick one'), say: 'ch_mummy',
      opts: [
        { k: 'save', icon: '🧻', n: B('Тащить дедушку', 'Drag grandpa out'), d: B('Четыре тысячи лет, а весит как холодильник', 'Four thousand years old, weighs like a fridge'), spirit: 7, say: 'ch_mummy_save' },
        { k: 'hand', icon: '🗡️', n: B('Хватать стрелку', 'Grab the hand'), d: B('Дедушка пожил. Даже дважды', 'Grandpa had a good life. Two, actually'), pts: 400, spirit: -6, say: 'ch_mummy_hand' },
      ],
    },
    guard: {
      icon: '🪩', mode: 'solo', who: 'top', q: B('Последний медляк. Твой ход', 'The last slow dance. Your move'), p: B('Тётя Зина одна у стены. Стрелка в шаре. Швабра рядом', 'Aunt Zina is alone. The hand is in the ball. The mop is right there'), say: 'ch_guard',
      opts: [
        { k: 'dance', icon: '💃', n: B('Пригласить тётю Зину', 'Ask aunt Zina to dance'), d: B('Она ждёт с семьдесят второго', 'She has been waiting since seventy-two'), spirit: 7, say: 'ch_guard_dance' },
        { k: 'hand', icon: '🗡️', n: B('Сбить стрелку шваброй', 'Knock the hand down with the mop'), d: B('Зина отвернулась. Сейчас или никогда', 'Zina looks away. Now or never'), pts: 400, spirit: -6, say: 'ch_guard_hand' },
      ],
    },
    lap: {
      icon: '🔁', mode: 'all', q: B('Часовщик просит остаться ещё на круг', 'The Clockmaker asks you to stay for one more loop'), p: B('Салат свежий, торопиться некуда. Это он так говорит', 'Fresh salad, no rush. That is what he says'), say: 'ch_lap',
      opts: [
        { k: 'stay', icon: '🥂', n: B('Ладно, ещё кружочек', 'Fine, one more lap'), d: B('Каждому +300 очков. Один круг. Честно', '+300 points for everyone. One lap. Honest'), spirit: -6, say: 'ch_lap_stay' },
        { k: 'go', icon: '🧣', n: B('Шапки, варежки, выходим', 'Hats, mittens, we are leaving'), d: B('Ноль очков, зато время цело', 'Zero points, but the time is safe'), spirit: 6, say: 'ch_lap_go' },
      ],
      after(R, k) { if (k !== 'stay') return; R.ids().forEach(id => R.gain(id, 300)); R.ids().filter(id => R.roles.is(id, 'traitor')).forEach(id => R.roles.note(id, B('Остались! +500 в чёрную кассу', 'They stayed! +500 to the black fund'), '🪞')); R.roles.pay(500); },
    },
    redo: {
      icon: '🤡', mode: 'each', q: B('Стереть твою самую глупую минуту?', 'Erase your silliest minute?'), p: B('Никто не узнает. Даже ты', 'Nobody will know. Not even you'), say: 'ch_redo', sayGood: 'ch_redo_good', sayBad: 'ch_redo_bad',
      opts: [
        { k: 'keep', icon: '🤡', n: B('Мой позор, не трогай', 'My shame, hands off'), d: B('Зато есть что рассказать', 'At least it is a story'), spirit: 2 },
        { k: 'redo', icon: '⏪', n: B('Ничего не было', 'It never happened'), d: B('И тот тост тоже', 'That toast neither'), pts: 400, spirit: -3 },
      ],
      after(R, k) { if (k === 'greedy') R.roles.pay(300); },
    },
  };

  // тот, кто остаётся держать портал. Решает прошлый предатель, если он в комнате, иначе последний в таблице
  async function hold() {
    const l = R.ids(); if (!l.length) return; const m = R.mem, rat = rats()[0], rank = R.live().sort((a, b) => b.score - a.score).map(p => p.id), who = rat ? rat.id : rank[rank.length - 1], W = nm(who), P = rat && rat.p.map(n => ERA[n]).filter(Boolean), tips = {}, g = {};
    const opts = [
      { k: 'me', icon: '🌀', n: rat ? B('Держу я. Должок закрыт', 'I hold it. Debt paid') : B('Держу я. Идите', 'I hold it. Go'), d: B('Ни очков, ни салата. Зато совесть', 'No points, no salad, clean conscience'), spirit: 8, say: 'ch_hold_me' },
      { k: 'goat', icon: '🐐', n: B('Пусть коза держит', 'Let the goat hold it'), d: B('Рога есть, мнения не спрашивали', 'Has horns, was not asked'), spirit: -3, say: 'ch_hold_goat' },
      { k: 'drop', icon: '🚪', n: rat ? B('Отпустить. По старой памяти', 'Let go. For old times’ sake') : B('Отпустить. Рука соскользнула', 'Let go. My hand slipped'), d: B('Кто успел, тот успел', 'Whoever made it, made it'), pts: 700, spirit: -12, say: 'ch_hold_drop' },
      ...(m.ch.lap === 'stay' ? [{ k: 'sit', icon: '🛋️', n: B('Никто не идёт. Садитесь', 'Nobody leaves. Sit down'), d: B('А куда мы, собственно, бежим?', 'Why are we running, anyway?'), say: 'ch_hold_sit' }] : []),
    ], base = { phase: 'choice', c: 'hold', mode: 'solo', icon: '🌀', who, q: B('Кто останется держать портал?', 'Who stays to hold the portal?'), p: rat ? B(`За тобой должок: ${rat.p.map(n => SHORT[n].ru).join(', ')}. Сага всё помнит`, `You still owe us for ${rat.p.map(n => SHORT[n].en).join(', ')}. The Saga remembers`) : B('Остальные прыгают. Портал сам себя не подержит', 'The others jump. The portal will not hold itself'), opts: opts.map(o => ({ k: o.k, icon: o.icon, n: o.n, d: o.d, pts: o.pts })) };
    const talk = async (k, t) => { R.say(k); await R.wait(R.durOf(k) * 1000 + t); }; R.set({ ...base, st: 'intro' }); R.tree({ k: 'spin', a: '#ffb020', b: '#7a2bff' }); await talk(rat ? 'ch_hold_rat' : 'ch_hold', 1300);
    const v = await R.collect({ ...base, p: opts.length > 3 ? undefined : base.p, st: 'ask', tips }, 24000, { acc: 'num', ids: l, check: (_, x) => x >= 0 && x < opts.length, until: c => c.picks[who] !== undefined, on: (id, x) => { if (id !== who) { tips[id] = x; R.push(); } } }); let i = v.picks[who]; if (i === undefined) { const a = Object.values(tips); i = a.length ? R.rnd(a) : 0; }
    const o = opts[i]; m.ch.hold = o.k; m.holder = who; if (rat) m.ch.atone = o.k === 'drop' ? 'again' : o.k === 'me' ? 'yes' : 'no'; if (o.pts) R.gain(who, o.pts, g); if (o.k === 'drop') R.roles.pay(300);
    R.fact(`${W} решает, кто держит портал: ${o.n.ru}${rat ? `. Раньше ${W} предаёт (${P.map(x => x.ru).join(', ')}), теперь ${o.k === 'me' ? 'искупает вину' : o.k === 'drop' ? 'предаёт ещё раз' : 'увиливает'}` : ''}`); if (o.k === 'me') H.add(who, 'hero', 1);
    R.set({ ...base, st: 'res', pick: i, votes: opts.map((_, k) => ({ v: Object.keys(v.picks).filter(id => v.picks[id] === k), x: 0 })), tips }); R.tree(o.k === 'drop' ? { k: 'dark' } : { k: 'party' }); await talk(o.say, 2400); R.tree(null); if (o.spirit) R.spirit(o.spirit, o.n);
  }
  // тайное дело двойников перед решениями: записка на телефон, раунда на экране нет
  async function plot() { R.ids().filter(id => R.roles.is(id, 'traitor') && !R.roles.publicJail().includes(id)).forEach(id => R.roles.note(id, B('Тайное дело: уговори всех остаться на лишний круг. +500 в чёрную кассу', 'Secret job: talk everyone into staying for one more loop. +500 to the black fund'), '🪞', 11000)); }

  // ---------- разговоры
  const facts = m => { const L = []; for (const r of past()) L.push(`${ERA[r.n]?.ru || 'часть ' + r.n}: первое место ${r.champ}, посуду моет ${r.last}${r.traitors?.length ? ', предатели ' + r.traitors.join(' и ') : ''}, праздник ${r.good > 0 ? 'спасли' : 'испортили'}`); if (m.ch.lap === 'stay') L.push('они сами остаются на лишний круг петли'); if (rescued(m)) L.push(m.ch.mummy ? 'вместо стрелки спасают дедушку-мумию' : 'приглашают одинокую сторожиху тётю Зину на медляк'); else if (m.ch.mummy || m.ch.guard) L.push('ради стрелки бросают старого человека'); if ((m.each.redo || []).length) L.push(`свою глупую минуту стирает ${m.each.redo.map(nm).join(', ')}`); if (m.holder) L.push(`портал: решает ${nm(m.holder)}`); const mo = (m.mon || []).find(x => x.win); if (mo) L.push(`лучшее чудище вечера зовут ${mo.name?.ru}`); return L; };
  const talks = {
    mirror: {
      icon: '🪞', who: B('Отражение', 'The reflection'), voice: 'twin', turns: 1, mood: -.1, need: .5, goal: B('Уговорите отражения перейти на вашу сторону', 'Convince the reflections to join your side'), start: 'tk_mirror', win: 'tk_mirror_win', lose: 'tk_mirror_lose',
      persona: 'Ты – отражение в зеркале, одно на всю компанию, говоришь за всех двойников. Говоришь томно, с ленцой, всё переворачиваешь: вместо «привет» можешь сказать «пока», «направо» у тебя налево. Тебе надоело повторять чужие гримасы и чистить чужие зубы. Боишься, что тебя однажды занавесят простынёй. Тайно хочешь, чтобы хоть раз повторили за тобой и сказали, что ты хорошо выглядишь. Любишь искренность, самоиронию и новогодний свет. Не выносишь селфи и слово «просто».',
      knows: m => `Факты: ${facts(m).join('; ') || 'ночь на исходе, салат всё тот же'}.`,
      bank: {
        up: [B('Хм. Со мной впервые заговорили не про прыщ. Растрогали.', 'Hm. First time anyone spoke to me about something other than a pimple. Touching.'), B('Красиво сказано. Губы двигались у меня, но мысль была ваша.', 'Nicely said. The lips were mine, but the thought was yours.'), B('Ладно, вы мне нравитесь. Конечно, нравитесь. Я же вы.', 'Fine, I like you. Of course I do. I am you.'), B('Вот это я бы и сам сказал. Слева направо.', 'I would have said that too. From left to right.'), B('Убедили. Сегодня корчим рожи вместе.', 'You convinced me. Tonight we make faces together.'), B('Меня ещё никто не звал с этой стороны стекла. Иду.', 'Nobody ever called me from this side of the glass. Coming.')],
        mid: [B('Продолжайте. Мне торопиться некуда, я тут вишу с прошлого ремонта.', 'Go on. I am in no hurry, I have been hanging here since the last renovation.'), B('Звучит почти искренне. Я видел, как вы это репетировали.', 'Sounds almost sincere. I saw you rehearse it.'), B('Интересно. Но вы так же говорили про зарядку по утрам.', 'Interesting. But you said the same about morning exercise.'), B('Может быть. Поправьте чёлку и скажите ещё раз.', 'Maybe. Fix your hair and say it again.'), B('Я подумаю. В обратном порядке.', 'I will think about it. In reverse order.'), B('Неплохо. На троечку. Ну, для зеркала это пятёрка.', 'Not bad. A three. In a mirror that is almost an E.')],
        down: [B('Вот это вы зря. Завтра покажу вас с плохой стороны.', 'You should not have said that. Tomorrow I will show you your bad side.'), B('Обидно. А ведь я каждое утро делаю вид, что вы выспались.', 'Hurtful. And I pretend you slept well every single morning.'), B('Запотею. Прямо сейчас возьму и запотею.', 'I will fog up. Right now. Watch me.'), B('Нет. И свет у вас тут, кстати, ужасный.', 'No. And by the way, your lighting is terrible.'), B('Разбить меня хотите? Семь лет несчастий. Оформляем?', 'Want to break me? Seven years of bad luck. Shall I put you down?'), B('Сами с собой так и разговаривайте. Ах да.', 'Talk to yourself like that. Oh wait.')],
      },
    },
    master: {
      icon: '🕛', who: B('Часовщик', 'The Clockmaker'), voice: 'clock', turns: 2, mood: -.25, need: .54, goal: B('Убедите Часовщика отпустить полночь', 'Convince the Clockmaker to let midnight go'), start: 'tk_clock', win: 'tk_clock_win', lose: 'tk_clock_lose',
      persona: 'Ты – Часовщик, хозяин великих часов: снаружи огромные напольные часы с лицом-циферблатом, внутри маленький одинокий старик. Говоришь медленно и торжественно, с часовыми словечками: «завод», «стрелка», «тик-так», любишь точность. Это ты носил компанию по эпохам и триста сорок семь раз прокрутил новогоднюю ночь, чтобы она не кончалась: утром все расходятся, а ты остаёшься один. Боишься утра, тишины и слова «пока». Тайно хочешь, чтобы тебя позвали за стол и попросили остаться. Любишь мандарины, старые песни и когда помнят подробности вечера. Тебя трогает мысль, что праздник потому и праздник, что кончается, и приглашение за стол. Приказы и угрозы тебя злят.',
      knows: m => `Что ты видел своими глазами: ${facts(m).join('; ') || 'они смеются, спорят и едят один и тот же салат'}.`,
      bank: {
        up: [B('Праздник потому и праздник, что кончается… Кто вас этому научил? У меня в пружине защемило.', 'A holiday is a holiday because it ends… Who taught you that? My mainspring aches.'), B('Вы зовёте меня за стол? Меня? Я же там всё время тикать буду.', 'You are inviting me to the table? Me? I will be ticking the whole time.'), B('Триста сорок семь ночей, и никто ни разу не сказал мне такого.', 'Three hundred and forty-seven nights, and nobody ever told me that.'), B('Постойте. У меня, кажется, капает масло. Из глаза.', 'Wait. I think I am leaking oil. From my eye.'), B('Тик… так. Хорошо сказано. Запишу на маятнике.', 'Tick… tock. Well said. I will engrave it on my pendulum.'), B('Может, утро и правда не так страшно, если проснуться не одному.', 'Maybe the morning is not that scary if you do not wake up alone.')],
        mid: [B('Слова. Слова я слышал. Вон там, в углу, их целая куча.', 'Words. I have heard words. There is a whole pile of them in that corner.'), B('Продолжайте. Секунда ещё не кончилась, я её держу.', 'Go on. The second is not over yet, I am holding it.'), B('Почти убедили. Но «почти» – это без пяти, а не полночь.', 'Almost convinced. But “almost” is five to twelve, not midnight.'), B('Допустим. А кто будет мыть циферблат утром первого января?', 'Suppose so. And who will wash the dial on the morning of January first?'), B('Складно. Вы репетировали это в прошлой петле?', 'Smooth. Did you rehearse it in the previous loop?'), B('Я подумаю. У меня на это целая вечность, спасибо мне.', 'I will think about it. I have an eternity for that, thanks to me.')],
        down: [B('Вы торопите часы? Часы? Серьёзно?', 'You are rushing a clock? A clock? Seriously?'), B('Вот так все и говорят. А потом надевают пальто.', 'That is what everybody says. And then they put their coats on.'), B('Грубо. За это я добавлю тринадцатый удар.', 'Rude. For that I will add a thirteenth strike.'), B('Нет. Садитесь. Ешьте салат. Он вечный.', 'No. Sit down. Eat the salad. It is eternal.'), B('Не стучите по стеклу. Меня это не чинит.', 'Do not tap the glass. That does not fix me.'), B('Ещё одно такое слово, и будет вечный понедельник.', 'One more word like that and it will be Monday forever.')],
      },
    },
  };
  const toast = {
    who: B('Дядя из петли', 'The Uncle from the Loop'), icon: '👴', voice: 'uncle', q: B('Дяде нужен новый тост. Дай одно слово', 'The uncle needs a new toast. Give him one word'),
    persona: 'Ты – дядя, который застрял в петле и триста сорок семь раз подряд говорил один и тот же тост: «Ну, чтобы все!». Тебе самому он осточертел. Говоришь тепло, неторопливо, с житейскими сравнениями, сбиваешься на рыбалку, гараж и соседа, но всегда выруливаешь к хорошему. Боишься, что тебя перебьют. Тайно гордишься этой компанией.',
    get about() { const m = R.mem; return `Повод: последний тост перед битвой с Часовщиком, который не отпускает полночь. Можно вскользь пошутить про одно: ${facts(m).pop() || 'салат триста сорок семь раз один и тот же'}. Факты не перечисляй.`; },
  };

  // ---------- концовки: первая подходящая
  const good = c => c.ch.talk_master === 'good', all = () => { const P = past(); return P.length >= 3 && P.every(r => r.good > 0); };
  const endings = [
    { k: 'doubles', icon: '🪞', good: -1, n: B('Доброе утро, мы теперь вы', 'Good morning, we are you now'), d: B('За столом отражения. Настоящие стучат изнутри.', 'Reflections at the table. The real ones knock from inside.'), hint: B('Кто-то слишком хорошо улыбается', 'Somebody smiles a bit too well'), if: c => !c.won && c.evil, flag: ['clock', 'doubles'] },
    { k: 'home', icon: '🛋️', good: 1, n: B('Тут и живём', 'This is home'), d: B('Вы остаётесь сами. А дверь никогда не запирали.', 'You stay on purpose. And the door was never locked.'), hint: B('А что, если никуда не бежать?', 'What if you stop running?'), if: c => c.ch.hold === 'sit', flag: ['clock', 'home'] },
    { k: 'loop', icon: '🌀', good: -1, n: B('Петля №349', 'Loop #349'), d: B('Салат тот же, тост тот же, надежда чуть меньше.', 'Same salad, same toast, slightly less hope.'), hint: B('Двенадцать ударов – это не одиннадцать', 'Twelve strikes is not eleven'), if: c => !c.won, flag: ['clock', 'loop'] },
    { k: 'chair', icon: '🪑', good: 0, n: B('Пустой стул', 'The empty chair'), d: B('Полночь настала. Но за столом не все.', 'Midnight came. But not everyone is at the table.'), hint: B('Портал кто-то держал. Кто?', 'Somebody held the portal. Who was it?'), if: () => !!missing(), flag: ['clock', 'chair'] },
    { k: 'legend', icon: '👑', good: 2, n: B('Вся Сага за одним столом', 'The whole Saga at one table'), d: B('Ни одного испорченного праздника. Ни одного забытого гостя.', 'Not one ruined holiday. Not one forgotten guest.'), hint: B('Спасти каждый праздник. Каждый', 'Save every holiday. Every single one'), if: c => all() && good(c) && c.spirit >= 50, flag: ['clock', 'friend'] },
    { k: 'table', icon: '🕛', good: 2, n: B('Ещё одна тарелка', 'One more plate'), d: B('Часовщик за столом. Тикает тихо, ест много.', 'The Clockmaker is at the table. Ticks quietly, eats a lot.'), hint: B('Старика надо было просто позвать', 'The old man only needed an invitation'), if: c => good(c) && friends() >= 4 && c.spirit >= 55, flag: ['clock', 'friend'] },
    { k: 'cold', icon: '🧳', good: 0, n: B('Победа без салюта', 'Victory without fireworks'), d: B('Полночь ваша. Старик уходит в метель с чемоданом.', 'Midnight is yours. The old man walks off into the blizzard.'), hint: B('Победить и убедить – разные вещи', 'To win and to win over are different things'), if: c => c.ch.talk_master === 'bad' && c.spirit < 55, flag: ['clock', 'gone'] },
    { k: 'dawn', icon: '🌅', good: 1, n: B('Первое января', 'January the first'), d: B('Утро наступает. Оказывается, оно вполне ничего.', 'Morning comes. Turns out it is not that bad.'), hint: B('Просто дожить до утра', 'Just make it to the morning'), flag: ['clock', 'gone'] },
  ];

  // ---------- чемпион всей Саги: прошлые части плюс эта, уже с финальными выплатами
  const payouts = () => { const d = R.roles.dump(), L = R.ids(), T = Object.keys(d.r || {}).filter(id => d.r[id] === 'traitor'), fr = T.filter(id => !(d.jail || {})[id]), o = {}; if (!Object.keys(d.r || {}).length) return o; if (R.mem.won) L.forEach(id => { if (d.r[id] !== 'traitor') o[id] = 400 + 250 * ((d.right || {})[id] || 0); }); else { fr.forEach(id => { o[id] = Math.round(d.pot / fr.length / 10) * 10; }); T.filter(id => !fr.includes(id)).forEach(id => { o[id] = Math.round(d.pot / 4 / 10) * 10; }); } return o; };
  function crown() { const P = past(); if (!P.length) return null; const T = Object.fromEntries(R.saga.total(6).list.map(x => [R.saga.norm(x.name), { ...x }])), pay = payouts(), now = R.all().filter(p => p.on || p.score).map(p => ({ p, s: p.score + (pay[p.id] || 0) })).sort((a, b) => b.s - a.s); now.forEach(({ p, s }, i) => { const k = R.saga.norm(p.name), x = T[k] = T[k] || { name: p.name, color: p.color, score: 0, wins: 0, rat: 0 }; x.score += s; x.id = p.id; if (!i) x.wins++; }); return { list: Object.values(T).sort((a, b) => b.score - a.score).slice(0, 4), parts: [...P.map(r => ({ icon: ICON[r.n] || '🎄', champ: r.champ, good: r.good })), { icon: '🕛', champ: now[0]?.p.name, good: (endings.find(e => e.k === R.mem.end) || {}).good ?? 0 }] }; }
  return { choices, talks, toast, endings, hold, plot, list, friends, missing, rats, crown, past, idOf };
};

// ---------- пересказ этой части для следующих
exports.chronicle = r => {
  const ch = r.ch || {}, N = r.champ || 'Кто-то', T = (r.traitors || []).join(' и '), Te = (r.traitors || []).join(' and '), END = {
    legend: B('Часовщика сажают за стол ко всем друзьям Саги. Он тикает, плачет и просит добавки.', 'The Clockmaker sits down with every friend of the Saga. He ticks, cries and asks for seconds.'), table: B('Часовщика просто позвали за стол. Триста сорок семь петель, а надо было дать старику тарелку!', 'They simply invited the Clockmaker to the table. 347 loops, and all he needed was a plate!'),
    dawn: B('Полночь отпускают, наступает утро. Самое страшное в нём – посуда.', 'Midnight is set free and morning comes. The scariest part is the dishes.'), chair: B('Полночь настала, а один стул пустой. Тарелку до сих пор не убирают.', 'Midnight came, but one chair stayed empty. They still have not cleared that plate.'), cold: B('Часы сломали, праздник спасли, старика не уговорили. Ушёл в метель с чемоданом.', 'They broke the clock, saved the night and failed to win the old man over. He left into the blizzard.'),
    loop: B('Не успели. Опять двадцать три пятьдесят девять. Салат уже здоровается первым.', 'They were late. It is 23:59 again. The salad says hello first now.'), doubles: B(`Победа за двойниками${T ? `: ${T}` : ''}. Утром за столом сидят отражения. Начальство довольно.`, `The doubles win${Te ? `: ${Te}` : ''}. In the morning the reflections sit at the table. Their boss is happy.`), home: B('Они сами остались в петле. А дверь, оказывается, не запирали. Дурдом. Завидую.', 'They stayed in the loop on purpose. And the door was never locked. Madhouse. I am jealous.'),
  };
  return {
    facts: ['Часовщик триста сорок семь раз крутил новогоднюю ночь и носил компанию по эпохам, потому что боялся остаться один', ch.era === 'egypt' ? (ch.mummy === 'save' ? 'в Египте спасли дедушку-мумию' : 'в Египте бросили дедушку ради стрелки') : ch.era === 'disco' ? (ch.guard === 'dance' ? 'на дискотеке пригласили сторожиху тётю Зину на медляк' : 'на дискотеке разбили зеркальный шар') : null, ch.lap === 'stay' ? 'остались в петле на лишний круг и дрались с будильниками' : null, ch.hold === 'goat' ? 'портал держала коза' : ch.hold === 'drop' ? 'портал отпустили, друзья застряли' : ch.hold === 'me' ? 'портал держал игрок' : null, `концовка: ${r.endN?.ru || r.end}`, `победитель ${r.champ}`, `последнее место ${r.last}`].filter(Boolean),
    say: [
      B('Седьмая часть. Время крутил Часовщик: боялся, что утром все разойдутся. А посуда чья?', 'Part seven. The Clockmaker kept rewinding time: he was afraid you would all leave in the morning. And the dishes?'),
      r.champ ? B(`${N} забирает титул повелителя времени.${r.last && r.last !== r.champ ? ` ${r.last} забирает тряпку и мыльную пену.` : ''}`, `${N} takes the title of the Lord of Time.${r.last && r.last !== r.champ ? ` ${r.last} takes the sponge.` : ''}`) : null,
      END[r.end] || (r.won ? END.dawn : END.loop),
    ],
  };
};
