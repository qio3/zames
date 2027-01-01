// Часть 6. Дикий, Дикий Север: снежный вестерн-ограбление. Тексты, данные раундов и программа.
const B = (ru, en) => ({ ru, en }), L = a => a.map(x => B(...x));

exports.head = {
  title: B('Замес', 'Zames'), num: 6, sub: B('ДИКИЙ, ДИКИЙ СЕВЕР', 'THE WILD WILD NORTH'),
  theme: { bg: 'radial-gradient(75% 85% at 50% 108%,#ff9a3d,#b8441f 38%,#4a1a3c 72%,#1b0b26)', gold: '#ffcf4a', red: '#ff5a3c', en: '#ffe3a0', ink: '#33170c', chip: '#5a2a1c', phone: 'radial-gradient(120% 80% at 50% 110%,#c4561f,#4a1a3c 60%,#1b0b26)' },
  meetName: B('Сходка в салуне', 'Saloon Showdown'), scoreTitle: B('Добыча банды', 'The Gang’s Loot'), missionName: B('Подготовка ограбления', 'Heist preparation'), champion: B('Гроза Севера', 'Terror of the North'),
};

// ---------- аукцион: ящики, отцепленные от поезда
const lots = [
  [['Золотой унитаз губернатора', 'The governor’s golden toilet'], ['Блестит. Пахнет историей.', 'Shiny. Smells of history.'], ['Чистое золото. Смыть его пока не удалось никому.', 'Solid gold. Nobody has managed to flush it yet.'], '🚽', { pts: 1300 }],
  [['Медведь Степан', 'Stepan the bear'], ['Внутри кто-то храпит.', 'Somebody is snoring inside.'], ['Проснулся. Голодный. Съел часть твоей добычи и шляпу.', 'He woke up hungry. He ate some of your loot and a hat.'], '🐻', { pts: -500 }],
  [['Динамит с часиками', 'Dynamite with a little clock'], ['Тикает. Наверное, будильник.', 'It ticks. Probably an alarm clock.'], ['Это был не будильник. Досталось всем, кто стоял рядом.', 'It was not an alarm clock. Everyone nearby got some.'], '🧨', { all: -200 }],
  [['Накладная борода шерифа', 'The sheriff’s fake beard'], ['Мягкое, кудрявое, с крошками.', 'Soft, curly, full of crumbs.'], ['В такой бороде тебя не узнают. Один сосед уже остался без кошелька.', 'Nobody recognises you in it. One neighbour is already missing a wallet.'], '🧔', { steal: .2 }],
  [['Бабушкины огурцы 1812 года', 'Grandma’s pickles, vintage 1812'], ['Булькает и пахнет укропом.', 'It gurgles and smells of dill.'], ['Пережили Наполеона, переживут и тебя. Угостил всю банду.', 'They survived Napoleon. You shared them with the whole gang.'], '🥒', { pts: 500, all: 150 }],
  [['Карта сокровищ на салфетке', 'A treasure map on a napkin'], ['Шуршит. Местами жирное.', 'It rustles. Greasy in places.'], ['Крестик оказался настоящим! Банда получает звезду.', 'The X was real! The gang gets a star.'], '🗺️', { star: 1 }],
  [['Бухгалтерия кротов', 'The moles’ bookkeeping'], ['Тяжёлый чемодан. Кто-то рыл к нему ход.', 'A heavy case. Somebody dug a tunnel to it.'], ['Тебе перепало. Но заодно ты оплатил кротам отпуск.', 'You got a cut. You also paid for the moles’ vacation.'], '💼', { pts: 400, pot: 500 }],
  [['Банджист, которого нельзя остановить', 'A banjo player nobody can stop'], ['Там кто-то тихо играет.', 'Somebody is softly playing in there.'], ['Играет третьи сутки. Все скинулись тебе, лишь бы ты его увёз.', 'Day three of the same song. Everyone paid you to take him away.'], '🪕', { pts: 700, all: -100 }],
  [['Воздух', 'Air'], ['Лёгкий ящик. Подозрительно лёгкий.', 'A light box. Suspiciously light.'], ['Зато горный, выдержанный, тысяча восемьсот девяносто девятого года.', 'But it is aged mountain air from 1899.'], '📦', {}],
  [['Конь в разобранном виде', 'A flat-pack horse'], ['Гремит, как мешок с деталями.', 'It rattles like a bag of parts.'], ['Инструкция на шведском, одна нога лишняя. Продал на запчасти.', 'Swedish manual, one leg left over. You sold it for parts.'], '🐴', { pts: 300 }],
  [['Сейф в сейфе', 'A safe inside a safe'], ['Тяжёлый, как характер дона.', 'As heavy as the don’s temper.'], ['А в нём третий сейф. А в нём наконец-то деньги!', 'And a third safe in that one. And finally, money!'], '🔐', { pts: 1500 }],
  [['Попугай дона Козлеоне', 'Don Kozleone’s parrot'], ['Ругается сквозь доски.', 'It swears through the planks.'], ['Знает все пароли в городе. Один из них пригодился.', 'It knows every password in town. One came in handy.'], '🦜', { steal: .15 }],
  [['Годовой запас холодца', 'A year’s supply of meat jelly'], ['Дрожит, даже когда никто не трогает.', 'It wobbles even when nobody touches it.'], ['Растаял у камина и затопил салун. Платят все.', 'It melted by the fire and flooded the saloon. Everybody pays.'], '🍮', { pts: -150, all: -150 }],
  [['Усы в ассортименте', 'Assorted moustaches'], ['Щекочется через щель.', 'It tickles through the crack.'], ['Двенадцать пар. Модники Севера разобрали их за минуту.', 'Twelve pairs. Northern dandies bought them all in a minute.'], '🥸', { pts: 900 }],
].map(([n, h, d, icon, fx]) => ({ n: B(...n), hint: B(...h), d: B(...d), icon, fx }));

// ---------- немое кино
const croc = L([
  ['ковбой без лошади', 'cowboy without a horse'], ['лошадь без ковбоя', 'horse without a cowboy'], ['дуэль на сосульках', 'icicle duel'], ['застрял в дверях салуна', 'stuck in the saloon doors'], ['коза курит сигару', 'goat smoking a cigar'], ['ограбление бабушки', 'robbing a grandma'],
  ['бабушка грабит банк', 'grandma robs a bank'], ['пьяный снеговик', 'drunk snowman'], ['кактус в гирлянде', 'cactus in fairy lights'], ['лизнул качели', 'licked a frozen swing'], ['шериф танцует', 'dancing sheriff'], ['укус змеи', 'snake bite'],
  ['крот', 'mole'], ['динамит в штанах', 'dynamite in the pants'], ['дойка быка', 'milking a bull'], ['селфи с медведем', 'selfie with a bear'], ['сапог не снимается', 'boot won’t come off'], ['кража ёлки', 'stealing a Christmas tree'],
  ['перекати-поле', 'tumbleweed'], ['телеграмма', 'telegram'], ['лассо на тёщу', 'lasso on a mother-in-law'], ['баня', 'sauna'], ['золотая лихорадка', 'gold rush'], ['подкоп ложкой', 'digging with a spoon'],
  ['оленья упряжка', 'reindeer sleigh'], ['конь боится мыши', 'horse scared of a mouse'], ['похмелье первого января', 'January first hangover'], ['Санта в тюрьме', 'Santa in jail'], ['пингвин на родео', 'penguin at a rodeo'], ['пирог в лицо', 'pie in the face'],
  ['побег из тюрьмы', 'prison break'], ['поезд не остановился', 'missed the train'], ['стрижка барана', 'sheep shearing'], ['индюк убежал', 'runaway turkey'], ['игра на банджо', 'playing banjo'], ['вор застрял в трубе', 'burglar stuck in the chimney'],
  ['прятаться за кактусом', 'hiding behind a cactus'], ['холодец', 'meat jelly'], ['укротить пылесос', 'taming a vacuum cleaner'], ['подарок не тот', 'wrong present'], ['усы отклеились', 'the moustache fell off'], ['сон верхом', 'sleeping on horseback'],
  ['проиграл штаны в покер', 'lost his pants at poker'], ['бой с пуховиком', 'fighting a puffer jacket'], ['открыть шампанское', 'opening champagne'], ['оливье кончился', 'out of potato salad'], ['снежный человек', 'yeti'], ['мороженое на морозе', 'ice cream in the frost'],
  ['гадалка всё видит', 'fortune teller sees all'], ['кот украл рыбу', 'cat stole the fish'],
]);

// ---------- шарлатаны и их чудо-товары
const pitchA = L([['Эликсир', 'Elixir'], ['Мазь', 'Ointment'], ['Пилюли', 'Pills'], ['Капли', 'Drops'], ['Настойка', 'Tincture'], ['Порошок', 'Powder'], ['Электрический пояс', 'Electric belt'], ['Целебный дым', 'Healing smoke'], ['Сироп', 'Syrup'], ['Пластырь', 'Plaster'], ['Бальзам', 'Balm'], ['Микстура', 'Potion'], ['Чудо-свечи', 'Miracle candles'], ['Заряженная вода', 'Charged water']]);
const pitchB = L([['от тёщи', 'against mothers-in-law'], ['для роста усов за ночь', 'for overnight moustache growth'], ['от понедельников', 'against Mondays'], ['из слёз шерифа', 'made of sheriff’s tears'], ['для разговора с лошадьми', 'for talking to horses'], ['от честности', 'against honesty'], ['чтобы не стареть, но толстеть', 'to stop aging and start gaining'], ['от икоты у коней', 'against horse hiccups'], ['для храбрости перед зеркалом', 'for courage in front of a mirror'], ['от бывших', 'against exes'], ['из перетёртых подков', 'made of ground horseshoes'], ['для вечного похмелья', 'for an eternal hangover'], ['чтобы тебя все боялись', 'so that everyone fears you'], ['от пения соседей', 'against singing neighbours']]);

exports.make = R => ({
  roles: {
    traitor: { icon: '🐀', n: B('Крот', 'The Mole'), s: B('работает на мафию и роет яму банде', 'works for the mafia and digs the gang’s grave'), goal: B('Ты на жалованье у дона Козлеоне. Срывай дела банды и не попадайся: каждая потерянная звезда и каждая диверсия кладут деньги в чёрную кассу. Доберёшься до поезда на свободе – сядешь за штурвал Козлотрона и заберёшь кассу.', 'Don Kozleone pays your wages. Ruin the gang’s jobs and stay hidden: every lost star and every sabotage fills the black fund. Reach the train as a free rat and you drive the Kozlotron and take the fund.') },
    detective: { icon: '🧭', n: B('Следопыт', 'The Tracker'), s: B('раз в акт нюхает чужие следы', 'sniffs one trail per act'), goal: B('Раз в акт можешь проверить одного бандита: чист или подозрителен. От Городского пьяницы тоже разит подозрениями.', 'Once per act you can check one bandit: clean or suspicious. The Town Drunk smells suspicious too.') },
    guard: { icon: '🤠', n: B('Стрелок', 'The Gunslinger'), s: B('прикрывает от диверсий', 'covers a friend from sabotage'), goal: B('Перед каждым делом прикрой кого-то. Диверсия против него отскочит, оставит точную улику, а тебе – добычу.', 'Before every job cover someone. A sabotage against them bounces off, leaves hard evidence and earns you loot.') },
    jester: { icon: '🥴', n: B('Городской пьяница', 'The Town Drunk'), s: B('мечтает о тёплой камере', 'dreams of a warm cell'), goal: B('На улице мороз, а в камере печка и суп. Веди себя подозрительно! Посадят на сходке – получишь 1500.', 'It is freezing outside, and the cell has a stove and soup. Act suspicious! If the showdown jails you, you get 1500.') },
    reporter: { icon: '📠', n: B('Телеграфист', 'The Telegrapher'), s: B('перехватывает чужие депеши', 'intercepts telegrams'), goal: B('Перед каждой сходкой тебе приходит одна правдивая депеша про кротов. Делиться или нет, решай сам.', 'Before every showdown you receive one true telegram about the moles. Share it or keep it.') },
    citizen: { icon: '💰', n: B('Бандит', 'The Bandit'), s: B('честный бандит: верный голос дороже', 'an honest bandit: a correct vote pays double'), goal: B('Делай дела, собирай звёзды и ищи крота. Верный голос на сходке приносит тебе вдвое больше.', 'Do the jobs, earn stars and hunt the mole. A correct vote at a showdown pays you double.') },
  },

  names: {
    noon: { n: B('Ровно полдень', 'High Noon'), icon: '🕛', ctl: { t: 'tap', icon: '🔫', l: B('БАХ!', 'BANG!') }, how: B('Стреляй, только когда написано «ОГОНЬ!». Остальное – обман.', 'Shoot only when it says “FIRE!”. Everything else is a trick.'), nosab: ['lag', 'invert', 'drunk'],
      sab: { fake: { n: B('Ложный сигнал на телефон', 'False signal on the phone'), icon: '📳', cost: 1 }, saw: { n: B('Подпилить курок', 'File down the trigger'), icon: '🪚', cost: 2 } } },
    lasso: { n: B('Лассо', 'Lasso'), icon: '🪢', ctl: { t: 'sling', both: 1, icon: '🪢', l: B('Оттяни назад и отпусти', 'Pull back and let go') }, how: B('Поймал – тяни! Соседа тоже можно заарканить и обчистить.', 'Caught one? Pull! You can also rope a neighbour and rob them.'), nosab: ['lag'],
      sab: { cut: { n: B('Перерезать верёвку и открыть загон', 'Cut the rope and open the pen'), icon: '✂️', cost: 2 }, bull: { n: B('Натравить быка', 'Sic the bull on them'), icon: '🐂', cost: 2 } } },
    carts: { n: B('Вагонетки', 'Mine Carts'), icon: '⛏️', ctl: { t: 'swipe4', l: B('⬆⬇ соседний путь<br>➡ газ &nbsp; ⬅ тормоз', '⬆⬇ switch tracks<br>➡ gas &nbsp; ⬅ brake') }, how: B('Собирай золото, объезжай завалы, сталкивай соседей.', 'Grab gold, dodge the rubble, bump your neighbours.'), nosab: ['lag'],
      sab: { rail: { n: B('Перевести стрелку', 'Throw the switch'), icon: '🔀', cost: 1 }, dyn: { n: B('Динамит на пути', 'Dynamite on the track'), icon: '🧨', cost: 2 } } },
    liars: { n: B('Покер лжецов', 'Liar’s Poker'), icon: '🃏', ctl: { t: 'poker', st: 'look', cards: [] }, how: B('Клади карты рубашкой вверх и ври. Не веришь соседу – жми «ВРЁШЬ!». Кто неправ, садится под пироговую пушку.', 'Play cards face down and lie. Don’t believe it? Hit “LIAR!”. Whoever is wrong faces the pie cannon.'), nosab: ['lag', 'invert', 'drunk', 'swap', 'dark'],
      sab: { card: { n: B('Подменить карты', 'Swap their cards'), icon: '🎴', cost: 1 }, load: { n: B('Зарядить ещё один пирог', 'Load one more pie'), icon: '🥧', cost: 2 } } },
    dig: { n: B('Подкоп', 'The Tunnel Job'), icon: '🧨', ctl: { t: 'dpad', l: B('ДИНА-<br>МИТ', 'DYNA-<br>MITE') }, how: B('Рой к хранилищу, взорви стену и выноси слитки наверх. Не попадись охране!', 'Dig to the vault, blow the wall, carry the bars up. Avoid the guards!'), nosab: ['lag'],
      sab: { pipe: { n: B('Прорвать трубу', 'Burst the pipe'), icon: '🚰', cost: 2 }, cave: { n: B('Обвал', 'Cave-in'), icon: '🪨', cost: 2 } } },
    brawl: { n: B('Мордобой на крышах', 'Rooftop Rumble'), icon: '👊', ctl: { t: 'brawl' }, how: B('Сбрасывай коз-охранников с поезда. Чем больше урон, тем дальше летят. И ты тоже.', 'Knock the goat guards off the train. More damage, longer flight. Yours too.'), nosab: [],
      sab: { split: { n: B('Отцепить вагон', 'Uncouple the car'), icon: '🔗', cost: 2, all: true }, ice: { n: B('Скользкая крыша', 'Icy roof'), icon: '🧊', cost: 2, all: true } } },
    kozlotron: { n: B('БОСС: Козлотрон', 'BOSS: The Kozlotron'), icon: '🚂', ctl: { t: 'aim', l: B('ОГОНЬ', 'FIRE') }, how: B('У каждого свой пост: пушка, котёл, щит, ремонт. Посты меняются!', 'Everyone has a post: gun, boiler, shield, repairs. Posts rotate!'),
      evil: [{ k: 'ram', n: B('Таран', 'Ram'), icon: '🐏', cd: 9 }, { k: 'goats', n: B('Десант коз', 'Goat paratroopers'), icon: '🪂', cd: 6 }, { k: 'dyn', n: B('Динамит в котёл', 'Dynamite in the boiler'), icon: '🧨', cd: 10 }, { k: 'tunnel', n: B('Тоннель', 'Tunnel'), icon: '🌑', cd: 14 }] },
    wanted: { n: B('Их разыскивают', 'Wanted'), icon: '📜', how: B('Нарисуй портрет того, кто тебе достался, и придумай ему преступление.', 'Draw the person you were given and invent their crime.') },
    auction: { n: B('Ящики с поезда', 'Crates off the Train'), icon: '📦', how: B('Что внутри, никто не знает. Ставь втёмную.', 'Nobody knows what’s inside. Bid blind.') },
    croc: { n: B('Немое кино', 'Silent Movie'), icon: '🎞️', how: B('Звук изобретут позже. Показывай без слов, остальные угадывают.', 'Sound isn’t invented yet. Act it out while the others guess.') },
    pitch: { n: B('Чудо-товар', 'Snake Oil'), icon: '🧴', how: B('Врачей нет, зато есть ты. Продай городу своё снадобье.', 'There are no doctors, but there’s you. Sell the town your remedy.') },
  },

  program: [
    { k: 'cut', c: 'intro' }, { k: 'roles' }, { k: 'mini', g: 'noon' }, { k: 'wanted' }, { k: 'mini', g: 'lasso' }, { k: 'auction', n: 3 }, { k: 'meet' },
    { k: 'mini', g: 'carts' }, { k: 'croc', n: 3 }, { k: 'mini', g: 'liars' }, { k: 'scores' }, { k: 'meet' },
    { k: 'cut', c: 'plan' }, { k: 'mini', g: 'dig' }, { k: 'pitch' }, { k: 'mini', g: 'brawl' }, { k: 'meet' },
    { k: 'cut', c: 'train' }, { k: 'mini', g: 'kozlotron', boss: true }, { k: 'cut', c: 'final' },
  ],
  need: .6,
  // сценам нужны плакаты и ответ на вопрос «хорошо ли подготовились»
  cutMem: () => ({ posters: R.mem.posters || [], ok: R.stars.max ? R.stars.got / R.stars.max >= .6 : true }),

  data: {
    lots, croc, pitchA, pitchB,
    words: L([['валенок', 'felt boot'], ['самовар', 'samovar'], ['лошадь', 'horse'], ['кальсоны', 'long johns'], ['морковка', 'carrot'], ['шериф', 'sheriff'], ['холодец', 'jelly'], ['борода', 'beard'], ['огурец', 'pickle'], ['тёща', 'mother-in-law'], ['усы', 'moustache'], ['телеграмма', 'telegram'], ['банджо', 'banjo'], ['ипотека', 'mortgage'], ['пельмени', 'dumplings'], ['кактус', 'cactus'], ['баня', 'sauna']]),
  },

  rounds: {
    // ---- «Их разыскивают»: тайный портрет соседа, его преступление, стена плакатов, угадайка и голосование
    async wanted() {
      const LIB = require('../../core/rounds.js')(R, { names: {}, data: {} })._, l = R.shuffle(R.ids()), n = l.length, N = B('Их разыскивают', 'Wanted'); if (n < 3) return;
      const of = Object.fromEntries(l.map((id, i) => [id, l[(i + 1) % n]])), nm = id => R.name(id); // каждому достаётся следующий по кругу
      const d = await R.collect({ phase: 'draw', kind: 'wanted', icon: '🕵️', q: B('Портрет преступника', 'Portrait of a criminal'), hint: B('Имя в телефоне. Никому не говори, кого рисуешь', 'The name is on your phone. Tell nobody who it is'), bg: '#f2dfb2', of, ask: Object.fromEntries(l.map(id => [id, B(`Рисуй: ${nm(of[id])}`, `Draw: ${nm(of[id])}`)])) }, 65000, { acc: 'img' });
      const c = await R.collect({ phase: 'text', kind: 'wanted', icon: '⚖️', q: B('За что его разыскивают?', 'What is the crime?'), hint: B('Имя не пиши: остальные будут угадывать', 'Don’t write the name: others will guess'), pics: d.picks, qs: Object.fromEntries(l.map(id => [id, B(`За что разыскивается ${nm(of[id])}?`, `What is ${nm(of[id])} wanted for?`)])) }, 42000, { acc: 'text', speak: 1, max: 90 });
      R.set({ phase: 'wait', q: N }); const P = [];
      for (const id of R.shuffle(l)) if (d.picks[id]) { const t = c.picks[id] || R.rnd(['Слишком подозрительное молчание', 'Кража последнего мандарина']); P.push({ by: id, of: of[id], img: d.picks[id], ...(await R.line(c.pr[id], t)), pay: 50 + (Math.random() * 90 | 0) * 10 }); }
      if (!P.length) { R.team(0, N); return LIB.info({ icon: '🦗', h: B('Художники сбежали', 'The artists ran away') }, 3000); }
      const faces = R.ids(), g = {}; let ok = 0, all = 0;
      for (let i = 0; i < P.length; i++) { // по одному: плакат, голос, догадки
        const x = P[i], base = { phase: 'wanted', i: i + 1, n: P.length, img: x.img, crime: x.tr, pay: x.pay }, t = (x.dur + 1) * 1000; R.set({ ...base, st: 'show' }); await R.wait(1100); R.play(x.url);
        const v = await R.collect({ ...base, st: 'guess', q: B('Кто это?', 'Who is it?'), by: x.by, opts: faces.map(f => ({ face: f })) }, Math.max(13000, t + 6000), { ids: R.ids().filter(z => z !== x.by) }), T = R.tally(v.picks, faces.length), k = faces.indexOf(x.of), hit = T[k] ? T[k].v : [], gg = {};
        all += Object.keys(v.picks).length; ok += hit.length; hit.forEach(z => { R.gain(z, 200, gg); R.gain(x.by, 120, gg); }); for (const z in gg) g[z] = (g[z] || 0) + gg[z];
        R.set({ ...base, st: 'res', who: x.of, by: x.by, hit, gains: gg }); await R.wait(4600);
      }
      if (P.length > 1) { R.say('wall'); const v = await R.collect({ phase: 'wanted', st: 'wall', q: B('Какой плакат вешаем в рамку?', 'Which poster gets a frame?'), posters: P.map(x => ({ img: x.img, crime: x.tr, name: nm(x.of) })), opts: P.map(x => ({ n: B(nm(x.of)), img: x.img })) }, 22000, { own: P.map(x => x.by) }), T = R.tally(v.picks, P.length), mx = Math.max(...T.map(x => x.n)); P.forEach((x, i) => { x.v = T[i].v; x.x = T[i].x; R.gain(x.by, T[i].n * 250 + (mx && T[i].n === mx ? 300 : 0), g); }); }
      P.sort((a, b) => (b.v || []).length + (b.x || 0) - (a.v || []).length - (a.x || 0)); R.mem.posters = P.map(x => ({ img: x.img, name: nm(x.of), crime: x.tr, pay: x.pay }));
      R.set({ phase: 'wanted', st: 'best', who: P[0].by, name: nm(P[0].of), img: P[0].img, crime: P[0].tr, pay: P[0].pay, v: P[0].v || [], x: P[0].x || 0, gains: g }); await R.wait(6500); R.team(all ? ok / all * 1.35 : 0, N); await LIB.gains(B('Гонорары художникам и стукачам', 'Artist fees and snitch money'), g, 5500);
    },
  },
});
