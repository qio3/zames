// Часть 6. Дикий, Дикий Север: снежный вестерн-ограбление. Тексты, данные раундов и программа.
const B = (ru, en) => ({ ru, en }), L = a => a.map(x => B(...x));

exports.head = {
  title: B('Замес', 'Zames'), num: 6, sub: B('ДИКИЙ, ДИКИЙ СЕВЕР', 'THE WILD WILD NORTH'),
  theme: { bg: 'radial-gradient(75% 85% at 50% 108%,#ff9a3d,#b8441f 38%,#4a1a3c 72%,#1b0b26)', gold: '#ffcf4a', red: '#ff5a3c', en: '#ffe3a0', ink: '#33170c', chip: '#5a2a1c', phone: 'radial-gradient(120% 80% at 50% 110%,#c4561f,#4a1a3c 60%,#1b0b26)' },
  meetName: B('Сходка в салуне', 'Saloon Showdown'), scoreTitle: B('Добыча банды', 'The Gang’s Loot'), missionName: B('Подготовка ограбления', 'Heist preparation'), champion: B('Гроза Севера', 'Top Gun'),
};

// ---------- аукцион: ящики, отцепленные от поезда
const lots = [
  [['Золотой унитаз губернатора', 'The governor’s golden toilet'], ['Блестит. Пахнет историей.', 'Shiny. Smells of history.'], ['Чистое золото. Смыть его пока не удалось никому.', 'Solid gold. Nobody has managed to flush it yet.'], '🚽', { pts: 1300 }],
  [['Медведь Степан', 'Stepan the bear'], ['Внутри кто-то храпит.', 'Somebody is snoring inside.'], ['Проснулся. Голодный. Съел часть твоей добычи и шляпу.', 'He woke up hungry. He ate some of your loot and a hat.'], '🐻', { pts: -500 }],
  [['Динамит с часиками', 'Dynamite with a little clock'], ['Тикает. Наверное, будильник.', 'It ticks. Probably an alarm clock.'], ['Это был не будильник. Досталось всем, кто стоял рядом.', 'It was not an alarm clock. Everyone nearby got some.'], '🧨', { all: -200 }],
  [['Накладная борода шерифа', 'The sheriff’s fake beard'], ['Мягкое, кудрявое, с крошками.', 'Soft, curly, full of crumbs.'], ['В такой бороде тебя не узнают. Один сосед уже остался без кошелька.', 'Nobody recognises you in it. One neighbour is already missing a wallet.'], '🧔', { steal: .2 }],
  [['Бабушкины огурцы 1812 года', 'Grandma’s pickles, vintage 1812'], ['Булькает и пахнет укропом.', 'It gurgles and smells of dill.'], ['Пережили Наполеона, переживут и тебя. Угостил всю банду.', 'They survived Napoleon. You shared them with the whole gang.'], '🥒', { pts: 500, all: 150 }],
  [['Карта сокровищ на салфетке', 'A treasure map on a napkin'], ['Шуршит. Местами жирное.', 'It rustles. Greasy in places.'], ['Крестик оказался настоящим! Банда получает звезду.', 'The X was real! The gang gets a star.'], '🗺️', { star: 1 }],
  [['Бухгалтерия кротов', 'The moles’ bookkeeping'], ['Тяжёлый чемодан. Кто-то рыл к нему ход.', 'A heavy case. Somebody dug a tunnel to it.'], ['Тебе перепало. Но заодно на твои деньги кроты едут в отпуск.', 'You got a cut. You also paid for the moles’ vacation.'], '💼', { pts: 400, pot: 500 }],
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

// ---------- письмо дону: каждый пишет свою строчку и не видит чужих
const LET = [
  ['Дорогая Козлеоне!', 'Dear Kozleone!', 'Начни письмо козе, которой никто никогда не писал', 'Begin a letter to a goat nobody has ever written to'],
  ['Мы вас уважаем:', 'We respect you:', 'За что её можно уважать?', 'What is there to respect her for?'],
  ['Признаёмся честно:', 'An honest confession:', 'Признайся ей в чём-нибудь', 'Confess something to her'],
  ['Подарок уже готов:', 'Your present is ready:', 'Что ты ей подаришь?', 'What is your present for her?'],
  ['На Новый год желаем:', 'For the New Year we wish you:', 'Пожелай ей что-нибудь', 'Wish her something'],
  ['И одна просьба:', 'And one request:', 'О чём бы её попросить?', 'What would you ask her for?'],
  ['Приходите к нам, потому что', 'Come over, because', 'Зачем ей приходить к вам за стол?', 'Why should she come to your table?'],
  ['P. S.', 'P. S.', 'Напиши постскриптум, от которого она прослезится', 'Write a postscript that will make her cry'],
], LORD = [0, 6, 1, 3, 4, 2, 7, 5];

// ---------- мешок на дело: что кладут честные, и что кладут кроты
const BAG = [
  { k: 'tnt', icon: '🧨', n: B('Динамит', 'Dynamite'), d: B('Громко, зато от души', 'Loud, but from the heart'), r: B('полетит в Козлотрон первым', 'goes first, straight at the Kozlotron') },
  { k: 'pie', icon: '🥧', n: B('Пирог', 'A pie'), d: B('На голодный желудок не грабят', 'Nobody robs on an empty stomach'), r: B('дрезина выдержит больше', 'the handcar will last longer') },
  { k: 'rope', icon: '🪢', n: B('Верёвка', 'A rope'), d: B('Верёвка всегда пригодится', 'You always need a rope'), r: B('накинем на рога', 'we will throw it on the horns') },
  { k: 'brick', icon: '🧱', n: B('Кирпич', 'A brick'), d: B('Банде скажешь, что это сыр. Дон доплатит', 'Tell them it is cheese. The don pays extra'), r: B('просто кирпич. Дрезине тяжело', 'just a brick. The handcar groans') },
];

// ---------- что помнят следующие части
exports.chronicle = r => {
  const c = r.champ, l = r.last && r.last !== r.champ ? r.last : null, T = r.traitors || [], f = r.flags || {}, ch = r.ch || {};
  const END = {
    express: B('Золото не берут вообще. Угоняют поезд и развозят подарки по всему Северу. Я проверяла, они трезвые.', 'They refuse the gold, steal the train and deliver presents all over the North. I checked, they are sober.'),
    nap: B('Потом банда съедает двадцать пирогов и засыпает на медведе. До апреля.', 'Then the gang eats twenty pies and falls asleep on a bear. Until April.'),
    postcard: B('Дон уезжает с чемоданами и шлёт открытку. Тепло ей там, понимаете ли.', 'The don leaves with the suitcases and sends a postcard. It is warm there, she says.'),
    family: B('Дону пишут письмо. Первое за сто лет. Она плачет и просится в банду.', 'They write the don a letter. Her first in a hundred years. She cries and asks to join the gang.'),
    jail: B('Дон за решёткой. Читает почту и жалуется, что в оливье мало горошка.', 'The don is behind bars, reading mail and complaining there are too few peas in the salad.'),
    rush: B('Золото ваше. Только оно шоколадное. Праздника нет, зато сладко.', 'The gold is yours. Except it is chocolate. No party, but very sweet.'),
    moles: B(`${T.length ? T.join(' и ') : 'Кроты'}: вот кто курит морковку на крыше, пока банда едет в клетке.`, `${T.length ? T.join(' and ') : 'The moles'} smoking carrots on the roof while the gang rides in a cage.`),
    cage: f.don === 'friend' ? B('Поезд ушёл, банда едет в тюремном вагоне. Зато с козой и оливье.', 'The train got away, the gang rides in the prison car. At least with a goat and a salad.') : B('Поезд ушёл, банда едет в тюремном вагоне. Оливье отобрали. Петь запретили.', 'The train got away, the gang rides in the prison car. Salad confiscated. Singing banned.'),
  };
  return {
    facts: ['1899 год, снежный вестерн, город Мандарин-Сити', 'дон Козлеоне, коза, крёстная мать мафии, украла праздник на бронепоезде', ch.bank === 'dig' ? 'банк взяли подкопом' : ch.bank === 'ram' ? 'в банк въехали на паровозе' : '', ch.loot === 'gold' ? 'взяли золото, а письма бросили' : ch.loot === 'letters' ? 'вместо золота взяли чужие письма Санте' : '', r.each && r.each.purse && r.each.purse.length ? `монеты в карман тайком: ${r.each.purse.join(', ')}` : '', `концовка: ${r.endN ? r.endN.ru : r.end}`, f.don === 'friend' ? 'дон теперь подруга' : f.don === 'rich' ? 'дон уехала с деньгами' : f.don === 'jail' ? 'дон в тюрьме' : ''].filter(Boolean),
    say: [
      B(`Тысяча восемьсот девяносто девятый. ${ch.bank === 'ram' ? 'В банк заезжают на паровозе. Без рельсов.' : 'Банк берут подкопом. По уши в глине.'} ${c ? `Добыча у игрока ${c}.` : ''}`, `Eighteen ninety-nine. ${ch.bank === 'ram' ? 'They drive a locomotive into the bank. No rails.' : 'They tunnel into the bank, mud up to the ears.'} ${c ? `${c} gets the loot.` : ''}`),
      END[r.end] || END.cage,
      r.end !== 'moles' && T.length ? B(`${T.join(' и ')}: портрет на каждом столбе. Крот. Цена – две морковки.`, `${T.join(' and ')}: a poster on every pole. A mole. The price is two carrots.`) : l ? B(`${l} чистит сапоги всей банде. Говорит, медитация.`, `${l} polishes boots for the whole gang and calls it meditation.`) : null,
    ].filter(Boolean),
  };
};

exports.make = R => {
  const M = () => R.mem, ch = () => R.mem.ch || {}, fl = k => R.saga && R.saga.flag ? R.saga.flag(k) : undefined, bag = k => (R.mem.bag || {})[k] || 0, rank = () => [...(R.live() || [])].sort((a, b) => b.score - a.score);
  return {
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
    track: { n: B('Рельсы кончились', 'Out of Track'), icon: '🛤️', ctl: { t: 'stick', l: B('БЕЙ', 'HIT') }, how: B('Руби ёлки, хватай шпалы и клади перед паровозом. Он не остановится.', 'Chop trees, grab the ties and lay them ahead of the train. It will not stop.'), nosab: ['lag'],
      sab: { coal: { n: B('Подкинуть угля', 'Shovel more coal'), icon: '🔥', cost: 2, all: true }, goat: { n: B('Натравить козу-шпалоеда', 'Sic the tie-eating goat'), icon: '🐐', cost: 2 } } },
    brawl: { n: B('Мордобой на крышах', 'Rooftop Rumble'), icon: '👊', ctl: { t: 'brawl' }, how: B('Сбрасывай коз-охранников с поезда. Чем больше урон, тем дальше летят. И ты тоже.', 'Knock the goat guards off the train. More damage, longer flight. Yours too.'), nosab: [],
      sab: { split: { n: B('Отцепить вагон', 'Uncouple the car'), icon: '🔗', cost: 2, all: true }, ice: { n: B('Скользкая крыша', 'Icy roof'), icon: '🧊', cost: 2, all: true } } },
    kozlotron: { n: B('БОСС: Козлотрон', 'BOSS: The Kozlotron'), icon: '🚂', ctl: { t: 'aim', l: B('ОГОНЬ', 'FIRE') }, how: B('У каждого свой пост: пушка, котёл, щит, ремонт. Посты меняются!', 'Everyone has a post: gun, boiler, shield, repairs. Posts rotate!'),
      evil: [{ k: 'ram', n: B('Таран', 'Ram'), icon: '🐏', cd: 9 }, { k: 'goats', n: B('Десант коз', 'Goat paratroopers'), icon: '🪂', cd: 6 }, { k: 'dyn', n: B('Динамит в котёл', 'Dynamite in the boiler'), icon: '🧨', cd: 10 }, { k: 'tunnel', n: B('Тоннель', 'Tunnel'), icon: '🌑', cd: 14 }] },
    letter: { n: B('Письмо без адреса', 'A Letter to Nobody'), icon: '✉️', how: B('Напишите козе письмо всем столом. Каждый видит только свою строчку.', 'Write the goat a letter together. Everyone sees only their own line.') },
    wanted: { n: B('Их разыскивают', 'Wanted'), icon: '📜', how: B('Нарисуй портрет того, кто тебе достался, и придумай ему преступление.', 'Draw the person you were given and invent their crime.') },
    auction: { n: B('Ящики с поезда', 'Crates off the Train'), icon: '📦', how: B('Что внутри, никто не знает. Ставь втёмную.', 'Nobody knows what’s inside. Bid blind.') },
    croc: { n: B('Немое кино', 'Silent Movie'), icon: '🎞️', how: B('Звук изобретут позже. Показывай без слов, остальные угадывают.', 'Sound isn’t invented yet. Act it out while the others guess.') },
    pitch: { n: B('Чудо-товар', 'Snake Oil'), icon: '🧴', how: B('Врачей нет, зато есть ты. Продай городу своё снадобье.', 'There are no doctors, but there’s you. Sell the town your remedy.') },
  },

  // Две развилки: как взять банк (bank) и что из него вынести (loot). За вечер играется пять мини-игр и босс
  program: [
    { k: 'recap' }, { k: 'cut', c: 'intro' }, { k: 'roles' }, { k: 'saloon', if: () => ['friend', 'salad'].includes(fl('graf')) }, { k: 'mini', g: 'noon' }, { k: 'wanted' },
    { k: 'choice', c: 'bank' }, { k: 'pitch', if: m => m.ch.bank === 'dig' }, { k: 'croc', n: 2, if: m => m.ch.bank === 'ram' }, { k: 'mini', g: 'liars' }, { k: 'meet' },
    { k: 'cut', c: 'plan' }, { k: 'mini', g: 'dig', if: m => m.ch.bank === 'dig' }, { k: 'mini', g: 'track', if: m => m.ch.bank === 'ram' }, { k: 'choice', c: 'purse' }, { k: 'choice', c: 'loot' },
    { k: 'auction', n: 2, if: m => m.ch.loot === 'gold' }, { k: 'mini', g: 'carts', if: m => m.ch.loot === 'gold' }, { k: 'letter', if: m => m.ch.loot === 'letters' }, { k: 'mini', g: 'lasso', if: m => m.ch.loot === 'letters' }, { k: 'scores' }, { k: 'meet' },
    { k: 'choice', c: 'ticket' }, { k: 'bag' }, { k: 'talk', c: 'bear' }, { k: 'mini', g: 'brawl' }, { k: 'meet' }, { k: 'toast' },
    { k: 'cut', c: 'train' }, { k: 'talk', c: 'don' }, { k: 'cut', c: 'rise' }, { k: 'mini', g: 'kozlotron', boss: true }, { k: 'cut', c: 'final' }, { k: 'ending' },
  ],
  need: .6,
  // сценам нужны плакаты, письмо, содержимое мешка, пассажир первого класса и ответ на вопрос «хорошо ли подготовились»
  cutMem: () => ({ posters: R.mem.posters || [], ok: R.stars.max ? R.stars.got / R.stars.max >= .6 : true, letter: R.mem.letter || null, bag: R.mem.bag || {}, pass: R.mem.pass || null, greedy: ((R.mem.each || {}).purse || []).length }),
  miniMem: () => ({ bag: R.mem.bag || {}, pass: R.mem.pass || null, greedy: ((R.mem.each || {}).purse || []).length, letter: !!R.mem.letter }),

  data: {
    lots, croc, pitchA, pitchB,
    words: L([['валенок', 'felt boot'], ['самовар', 'samovar'], ['лошадь', 'horse'], ['кальсоны', 'long johns'], ['морковка', 'carrot'], ['шериф', 'sheriff'], ['холодец', 'jelly'], ['борода', 'beard'], ['огурец', 'pickle'], ['тёща', 'mother-in-law'], ['усы', 'moustache'], ['телеграмма', 'telegram'], ['банджо', 'banjo'], ['ипотека', 'mortgage'], ['пельмени', 'dumplings'], ['кактус', 'cactus'], ['баня', 'sauna']]),
  },

  choices: {
    bank: { icon: '🏦', mode: 'all', say: 'ch_bank', q: B('Как берём банк?', 'How do we take the bank?'), p: B('Внутри её билет, её золото и что-то ещё', 'Her ticket, her gold and something else are inside'), opts: [
      { k: 'dig', icon: '⛏️', n: B('Тихо, снизу', 'Quietly, from below'), d: B('Подкоп. По уши в глине, зато интеллигентно', 'A tunnel. Mud up to the ears, but classy'), spirit: 3, say: 'ch_bank_dig' },
      { k: 'ram', icon: '🚂', n: B('Громко, через стену', 'Loudly, through the wall'), d: B('Паровоз есть. Рельсов нет. Тормозов не было никогда', 'We have a train. No rails. Never had brakes'), spirit: 3, say: 'ch_bank_ram' }] },
    purse: { icon: '🪙', mode: 'each', say: 'ch_purse', sayGood: 'ch_purse_good', sayBad: 'ch_purse_bad', q: B('Лопнул мешок монет. Никто не смотрит', 'A sack of coins bursts open. Nobody is looking'), p: B('Карманы у всех глубокие', 'Everybody has deep pockets'), opts: [
      { k: 'share', icon: '🤝', n: B('Ссыпать в общий мешок', 'Put it in the common sack'), d: B('Бандит, но с принципами', 'A bandit with principles'), spirit: 2 },
      { k: 'grab', icon: '🤏', n: B('Набить карманы', 'Fill your pockets'), d: B('Совесть не звенит', 'Conscience does not jingle'), pts: 450, spirit: -3 }],
      after() { const l = (M().each || {}).purse || []; l.forEach(id => { if (R.roles.is(id, 'traitor')) { R.roles.pay(150); R.roles.note(id, B('Дон ценит твою жадность: +150 в кассу', 'The don admires your greed: +150 to the fund'), '🥕'); } }); } },
    loot: { icon: '⚖️', mode: 'all', say: 'ch_loot', q: B('Две кучи, а рук не хватает', 'Two piles and not enough hands'), p: B('Унести можно что-то одно', 'You can only carry one of them'), opts: [
      { k: 'gold', icon: '🧈', n: B('Золото!', 'The gold!'), d: B('Тяжёлое. Зато блестит', 'Heavy, but shiny'), spirit: -3, say: 'ch_loot_gold' },
      { k: 'letters', icon: '✉️', n: B('Чужие письма Санте', 'Other people’s letters to Santa'), d: B('Спрятаны почему-то глубже золота', 'Hidden deeper than the gold, for some reason'), spirit: 6, say: 'ch_loot_letters' }] },
    ticket: { icon: '🎫', mode: 'solo', who: 'last', say: 'ch_ticket', q: B('Один билет в первый класс. Кто едет?', 'One first-class ticket. Who rides?'), p: B('Остальные поедут на дрезине «Бабушка». Там сквозит', 'The rest take the handcar, Old Granny. It is draughty'),
      // имя самого богатого подставляется в момент вопроса
      get opts() { const L = rank(), t = L[0] && L[0].name || '?'; if (L[0]) M().tk = L[0].id; return [
        { k: 'me', icon: '🦵', n: B('Я! Ноги болят', 'Me! My feet hurt'), d: B('Свой человек в поезде. Очень свой', 'A friend on the inside. A very close friend'), pts: 300, spirit: -4, say: 'ch_ticket_me' },
        { k: 'top', icon: '🎩', n: B(`${t}: пусть едет`, `Let ${t} ride`), d: B('Самый толстый кошелёк. Там сойдёт за своего', 'The fattest wallet. They will blend in'), spirit: 3, say: 'ch_ticket_top' },
        { k: 'pies', icon: '🥧', n: B('Обменять на ящик пирогов', 'Trade it for a crate of pies'), d: B('Двадцать штук. С капустой', 'Twenty of them. Cabbage'), spirit: 6, say: 'ch_ticket_pies' }]; },
      after(_, k) { const id = k === 'me' ? R.S.who : k === 'top' ? M().tk : null; M().pass = id; if (!id) return; R.fact(`Первым классом едет ${R.name(id)}`); if (R.roles.is(id, 'traitor')) { R.roles.pay(300); R.roles.note(id, B('Крот в первом классе! Дон доволен: +300 в кассу', 'A mole in first class! The don is pleased: +300 to the fund'), '🎫', 7000); } } },
  },

  talks: {
    bear: { icon: '🐻', who: B('Машинист Потапыч', 'Potapych, the engine driver'), voice: 'bear', turns: 1, need: .55, get mood() { return -.12 + (ch().ticket === 'pies' ? .2 : 0) + Math.min(.15, bag('pie') * .05); },
      goal: B('Уговорите машиниста притормаживать на поворотах', 'Talk the driver into braking on the turns'), start: 'tk_bear', win: 'tk_bear_win', lose: 'tk_bear_lose',
      persona: 'Ты – Потапыч, бурый медведь, машинист бронепоезда дона Козлеоне. Двадцать зим подряд тебе не дают впасть в спячку: то рейс, то аврал, то Новый год. Говоришь медленно, зеваешь, теряешь мысль посреди фразы, всё сравниваешь с берлогой, мёдом и апрелем. Боишься будильников и начальства. Тайно мечтаешь проспать до весны и чтобы кто-нибудь подоткнул тебе одеяло. Любишь мёд, колыбельные и пироги. Терпеть не можешь, когда орут и торопят.',
      knows: () => `Сейчас 31 декабря 1899 года, станция Мандарин-Сити.${ch().ticket === 'pies' ? ' У компании с собой ящик пирогов, ты чуешь запах.' : ''}${bag('pie') ? ' В их мешке пироги.' : ''}${fl('clara') === 'stays' ? ' По твоей кабине летает призрак горничной Клара и протирает рычаги. Тебе щекотно.' : ''}`,
      bank: {
        up: [B('Тёплые слова. Почти как берлога. Ладно, слушаю дальше.', 'Warm words. Almost a den. All right, go on.'), B('Вот это я понимаю, разговор. Без будильника.', 'Now that is a conversation. No alarm clock in it.'), B('Вы первые за двадцать зим спросили, как я сплю.', 'You are the first in twenty winters to ask how I sleep.'), B('Ох. Я бы вас усыновил, да лапы заняты.', 'Oh. I would adopt you, but my paws are full.'), B('Пахнет мёдом. Или это совесть. Продолжайте.', 'It smells of honey. Or conscience. Go on.'), B('Хорошо говорите. Меня аж в сон потянуло, а это комплимент.', 'You talk well. I got sleepy, and that is a compliment.')],
        mid: [B('М-м? Я моргнул. Минут на пять.', 'Hm? I blinked. For about five minutes.'), B('Слова хорошие. Одеяла в них нет.', 'Nice words. No blanket in them, though.'), B('Это всё? У меня дед в берлоге и то длиннее рычал.', 'Is that all? My grandpa growled longer in his sleep.'), B('Подумаю. Думаю я медленно, до апреля.', 'I will think about it. I think slowly. Until April.'), B('Может быть. А может, пирог.', 'Maybe. Or maybe a pie.'), B('Повторите, только тише. И с мёдом.', 'Say it again, quietly. With honey.')],
        down: [B('Не орите. Я и так двадцать лет не сплю.', 'Do not shout. I have not slept for twenty years as it is.'), B('Это был будильник? Ненавижу будильники.', 'Was that an alarm clock? I hate alarm clocks.'), B('Я сейчас проснусь окончательно. Вам не понравится.', 'I am about to wake up completely. You will not like it.'), B('Вас бы в берлогу да без телефона.', 'You belong in a den. Without your phone.'), B('Грубо. Поеду быстрее, чтобы вас не слышать.', 'Rude. I will drive faster so I cannot hear you.'), B('Такие слова даже улей не говорит, когда я лезу.', 'Even a beehive is more polite when I climb in.')] } },
    don: { icon: '🐐', who: B('Дон Козлеоне', 'Don Kozleone'), voice: 'don', turns: 2, need: .55, get mood() { return ch().loot === 'letters' ? .05 : -.4; },
      get goal() { return ch().loot === 'letters' ? B('Докажите дону, что письмо написано от души', 'Prove to the don that the letter is sincere') : B('Уговорите дона разойтись мирно', 'Talk the don into parting in peace'); },
      get start() { return ch().loot === 'letters' ? 'tk_don_mail' : 'tk_don_gold'; }, get win() { return ch().loot === 'letters' ? 'tk_don_win' : 'tk_don_rich'; }, lose: 'tk_don_lose', get flag() { return ['don', ch().loot === 'letters' ? 'friend' : 'rich']; }, flagBad: ['don', 'rich'],
      persona: 'Ты – дон Козлеоне, коза, крёстная мать мафии «Коза Ностра», стоишь на крыше своего поезда. Говоришь о себе в женском роде, тихо, с достоинством, на «вы», с долгими паузами, любишь слова про уважение, семью и бабушку. Сто лет крадёшь и читаешь чужие письма Санте, потому что тебе самой никто ни разу не написал. Боишься, что кто-то это заметит, и прячешь обиду за угрозами. Тайно хочешь, чтобы тебя позвали за стол. Любишь морковь, бабушку и вежливость; ненавидишь лесть, суету и слово «козёл».',
      knows: m => ch().loot === 'letters' ? `Эти люди ограбили твой банк, но золото не тронули, взяли письма. И написали тебе первое в жизни письмо. В нём: ${(m.letter || []).map(x => `${x.pre.ru} ${x.t.ru}`).join(' ') || 'всего пара строк, но тебе'}. Ты держишь его в копытах и стараешься не показать, что растрогана.` : `Эти люди ограбили твой банк и везут твоё золото на дрезине «Бабушка». Письма, которые ты сто лет прячешь, они видели и бросили.${((m.each || {}).purse || []).length ? ' Часть монет они распихали по карманам, ты слышишь, как звенит.' : ''} Ты в бешенстве, но бабушка учила сначала выслушать.`,
      bank: {
        up: [B('Вы говорите, как моя бабушка. А она дурного не говорила. Почти.', 'You talk like my grandmother. She never said a bad word. Almost never.'), B('Уважение. Давно не слышала. Думала, вымерло.', 'Respect. I had not heard any for a while. I thought it was extinct.'), B('Осторожнее. Ещё одна такая фраза, и я достану платок.', 'Careful. One more line like that and I will need a handkerchief.'), B('Мне сто лет никто так не говорил. Я бы запомнила.', 'Nobody has talked to me like that in a hundred years. I would remember.'), B('Сядьте. Нет, стойте. Нет, продолжайте.', 'Sit down. No, stand up. No, go on.'), B('За такие слова в моей семье наливают компот.', 'In my family, words like that earn you a glass of kompot.')],
        mid: [B('Я вас услышала. Это не значит, что вы правы.', 'I heard you. It does not mean you are right.'), B('Красиво. Но копыто пока на рычаге.', 'Pretty. But my hoof is still on the lever.'), B('Бабушка учила: сначала дослушай, потом бодай.', 'Grandma taught me: hear them out, then headbutt.'), B('Хм. Морковь гаснет, пока вы говорите.', 'Hm. My carrot is going out while you talk.'), B('Допустим. А теперь то же самое, но с душой.', 'Fine. Now say it again, with feeling.'), B('Вы либо очень смелые, либо очень пьяные. Я пока не решила.', 'You are either very brave or very drunk. I have not decided.')],
        down: [B('Лесть. Этим мне сапоги чистят, а я сапог не ношу.', 'Flattery. People polish my boots with it, and I do not wear boots.'), B('Вы сейчас назвали меня козлом? Мне показалось?', 'Did you just call me a billy goat? Or did I mishear?'), B('За меньшее у меня люди доили кактус.', 'I made people milk a cactus for less than that.'), B('Неуважение. Запишу. В чёрную книжечку. Она в шубе.', 'Disrespect. I will write it down. In the black book. It is in the coat.'), B('Бабушка бы вас забодала ещё на станции.', 'Grandma would have butted you back at the station.'), B('Ещё слово, и поезд встанет на дыбы. Буквально.', 'One more word and this train will rear up. Literally.')] } },
  },
  toast: { who: B('Борода', 'Beard the barman'), icon: '🧔', voice: 'barman', q: B('На посошок! За что пьём? Одно слово', 'One for the road! What do we drink to? One word'), persona: 'Ты – Борода, хриплый бармен салуна «Последний мандарин», 1899 год. Старый жулик с добрым сердцем: говоришь коротко, с прищуром, вспоминаешь клиентов, дуэли и долги, сравниваешь жизнь с разбавленным виски.', get about() { return `Банда сейчас поедет догонять бронепоезд дона Козлеоне на ржавой дрезине «Бабушка».${ch().loot === 'letters' ? ' Вместо золота они взяли чужие письма.' : ch().loot === 'gold' ? ' Дрезина просела от золота.' : ''}`; } },

  endings: [
    { k: 'moles', icon: '🐀', good: -1, n: B('Кроты на крыше', 'Moles on the Roof'), d: B('Банда едет в клетке, а крыша пахнет жареной морковкой.', 'The gang rides in a cage while the roof smells of roasted carrots.'), hint: B('Кто-то рыл не туда', 'Somebody was digging the other way'), get flag() { return [['don', ch().talk_don === 'good' && ch().loot === 'letters' ? 'friend' : 'rich'], ['train', 'lost']]; }, if: c => !c.won && c.evil },
    { k: 'nap', icon: '🐻', good: 1, n: B('Спячка', 'Hibernation'), d: B('Двадцать пирогов, один медведь и пробуждение в апреле.', 'Twenty pies, one bear, and everybody wakes up in April.'), hint: B('Пироги. Слишком много пирогов', 'Pies. Far too many pies'), flag: [['don', 'friend'], ['train', 'ours']], if: c => c.won && c.ch.ticket === 'pies' && c.ch.talk_bear === 'good' && ((c.mem && c.mem.bag || {}).pie || 0) * 2 > Object.values(c.mem && c.mem.bag || { x: 1 }).reduce((a, b) => a + b, 0) },
    { k: 'express', icon: '🚂', good: 2, n: B('Ночной экспресс', 'The Night Express'), d: B('Золото осталось в банке. Подарки получил весь Север, а одно письмо – лично дон.', 'The gold stayed in the bank. The whole North got presents, and the don got a letter of her own.'), hint: B('Письма, честность и сонный медведь', 'Letters, honesty and a sleepy bear'), flag: [['don', 'friend'], ['train', 'ours']], if: c => c.won && c.ch.loot === 'letters' && c.ch.talk_don === 'good' && c.ch.talk_bear === 'good' && c.ch.purse !== 'greedy' && c.spirit >= 50 },
    { k: 'family', icon: '✉️', good: 1, n: B('Первое письмо', 'The First Letter'), d: B('Дон прочла его восемь раз и попросилась в банду.', 'The don read it eight times and asked to join the gang.'), hint: B('Сто лет почты, и ни строчки ей', 'A hundred years of mail and not a line for her'), flag: [['don', 'friend'], ['train', 'ours']], if: c => c.won && c.ch.loot === 'letters' && c.ch.talk_don === 'good' },
    { k: 'rush', icon: '🍫', good: 0, n: B('Золотая лихорадка', 'Gold Fever'), d: B('Золото ваше. Праздника нет, и слитки подозрительно тают.', 'The gold is yours. The party is off, and the bars are melting suspiciously.'), hint: B('Карманы звенят, а радости нет', 'Jingling pockets and no joy'), flag: [['don', 'rich'], ['train', 'lost']], if: c => c.won && c.ch.loot === 'gold' && c.ch.purse === 'greedy' },
    { k: 'postcard', icon: '🏖️', good: 1, n: B('Открытка с юга', 'A Postcard from the South'), d: B('Дон уехала с семью чемоданами. А потом пришла почта.', 'The don left with seven suitcases. Then the mail arrived.'), hint: B('Ограбить козу и расстаться друзьями', 'Rob a goat and part as friends'), flag: [['don', 'rich'], ['train', 'ours']], if: c => c.won && c.ch.loot === 'gold' && c.ch.talk_don === 'good' },
    { k: 'jail', icon: '⚖️', good: 1, n: B('Коза за решёткой', 'The Goat Behind Bars'), d: B('Ёлка вернулась на площадь. Дон смотрит на неё в клеточку.', 'The tree is back on the square. The don enjoys it through the bars.'), hint: B('Победить проще, чем договориться', 'Winning is easier than making peace'), flag: [['don', 'jail'], ['train', 'ours']], if: c => c.won },
    { k: 'cage', icon: '🥗', good: -1, n: B('В тесноте', 'A Tight Squeeze'), d: B('Поезд ушёл. Банда тоже ушла, но в тюремном вагоне.', 'The train got away. So did the gang, in its prison car.'), hint: B('Кротов поймали, а поезд – нет', 'The moles were caught. The train was not'), flag: ['train', 'lost'] },
  ],

  rounds: {
    // ---- привет из прошлой части: граф открыл кредит или живой оливье сбежал с кухни
    async saloon() {
      const g = {}, ok = fl('graf') === 'friend'; if (ok) R.ids().forEach(id => R.gain(id, 100, g));
      R.set(ok ? { phase: 'info', icon: '🥃', h: B('За счёт графа Винегретова', 'On Count Vinegretov’s tab'), p: B('По сотне каждому на подготовку. Вернёте в следующем веке', 'A hundred each for the preparations. Pay it back next century'), gains: g } : { phase: 'info', icon: '🥗', h: B('Живой оливье сбежал через кухню', 'The living salad escaped through the kitchen'), p: B('С ложками. Борода запишет ложки на вас: вы же знакомы', 'With the spoons. Beard puts the spoons on your bill: you two know each other') });
      R.say(ok ? 'sal_graf' : 'sal_salad', 300); await R.wait(6500); R.spirit(ok ? 6 : -4, ok ? B('Друзья графа', 'Friends of the Count') : B('Ложек жалко', 'We miss the spoons'));
    },
    // ---- письмо козе, которой никто не писал: у каждого своя строчка, чужих не видно
    async letter() {
      const LIB = require('../../core/rounds.js')(R, { names: {}, data: {} })._, l = R.shuffle(R.ids()), n = l.length, N = B('Письмо без адреса', 'A Letter to Nobody'); if (!n) return;
      const idx = l.map((_, i) => i < 8 ? LORD[i] : 8), job = Object.fromEntries(l.map((id, i) => [id, idx[i]])), of = id => LET[job[id]] || ['P. P. S.', 'P. P. S.', 'Допиши что-нибудь на полях', 'Scribble something in the margin'];
      const c = await R.collect({ phase: 'text', kind: 'letter', icon: '✉️', q: B('Пишем дону Козлеоне', 'Writing to Don Kozleone'), hint: B('Каждому своя строчка. Чужих не видно', 'One line each. You cannot see the others'), qs: Object.fromEntries(l.map(id => [id, B(`${of(id)[2]}. «${of(id)[0]} …»`, `${of(id)[3]}. “${of(id)[1]} …”`)])) }, 45000, { acc: 'text', ids: l, speak: 1, max: 80 });
      R.set({ phase: 'wait', q: N }); const P = []; for (const id of l.filter(id => c.picks[id]).sort((a, b) => job[a] - job[b])) P.push({ id, pre: B(of(id)[0], of(id)[1]), ...(await R.line(c.pr[id], c.picks[id])) });
      if (!P.length) { R.team(0, N); return LIB.info({ icon: '🦗', h: B('Пустой лист. Козе не привыкать', 'A blank page. The goat is used to it') }, 3500); }
      const L = P.map(x => ({ id: x.id, pre: x.pre, t: x.tr })); R.set({ phase: 'letter', st: 'read', i: 0, n: P.length, lines: L }); await R.wait(1600);
      for (let i = 0; i < P.length; i++) { R.set({ phase: 'letter', st: 'read', i: i + 1, n: P.length, lines: L }); R.play(P[i].url); await R.wait((P[i].dur + 1.3) * 1000 * R.FAST); }
      const g = {}; P.forEach(x => R.gain(x.id, 150, g)); let b = P[0];
      if (P.length > 1) { const v = await R.collect({ phase: 'pick', kind: 'letter', q: B('От какой строчки коза растает?', 'Which line will melt the goat?'), opts: P.map(x => ({ n: x.tr, sub: x.pre })) }, 20000, { own: P.map(x => x.id) }), T = R.tally(v.picks, P.length), mx = Math.max(...T.map(x => x.n)); P.forEach((x, i) => { R.gain(x.id, T[i].n * 220 + (mx && T[i].n === mx ? 300 : 0), g); }); b = P[T.findIndex(x => x.n === mx)]; }
      R.mem.letter = P.map(x => ({ id: x.id, name: R.name(x.id), pre: x.pre, t: x.tr, best: x === b ? 1 : 0 })); R.quote(R.name(b.id), b.orig); R.fact(`Банда пишет дону Козлеоне письмо, лучшая строчка у игрока ${R.name(b.id)}: «${String(b.orig).slice(0, 70)}»`);
      R.set({ phase: 'letter', st: 'seal', who: b.id, lines: L, gains: g }); R.tree({ k: 'snow' }); R.say('let_seal', 400); await R.wait(6500); R.tree(null); R.team(P.length / n, N); await LIB.gains(B('Соавторы письма', 'Co-authors of the letter'), g, 4500);
    },
    // ---- мешок на дело: каждый тайком кладёт одну вещь. У кротов в списке есть кирпич
    async bag() {
      const l = R.ids(), N = B('Мешок на дело', 'The bag for the job'); if (!l.length) return; const T = id => R.roles.is(id, 'traitor') && !R.roles.reveal()[id].jail, can = Object.fromEntries(l.map(id => [id, T(id) ? [3, 1, 0] : [0, 1, 2]])), base = { phase: 'bag', opts: BAG.map(x => ({ icon: x.icon, n: x.n, d: x.d })), can };
      R.set({ ...base, st: 'intro' }); R.say('bag'); await R.wait(Math.max(4200, R.durOf('bag') * 1000 + 500)); const c = await R.collect({ ...base, st: 'ask' }, 20000, { acc: 'num', ids: l, check: (id, v) => (can[id] || []).includes(v) }), k = [0, 0, 0, 0]; l.forEach(id => { const v = c.picks[id] ?? can[id][1]; k[v]++; if (v === 3) { R.roles.pay(200); R.roles.clue('brick', id, { icon: '🧱', n: B('Кирпич в общем мешке', 'A brick in the common bag') }); } });
      R.mem.bag = Object.fromEntries(BAG.map((x, i) => [x.k, k[i]])); const items = BAG.map((x, i) => ({ k: x.k, icon: x.icon, n: x.n, r: x.r, c: k[i] })).filter(x => x.c), g = {}; if (!k[3]) l.forEach(id => R.gain(id, 100, g));
      for (let i = 1; i <= items.length; i++) { R.set({ ...base, st: 'res', i, items }); await R.wait(items[i - 1].k === 'brick' ? 2600 : 1700); } R.say(k[3] ? 'bag_brick' : 'bag_ok'); R.tree({ k: k[3] ? 'alarm' : 'party' }); R.set({ ...base, st: 'res', i: items.length, items, fin: 1, gains: g }); R.fact(`В мешок на дело сложили: ${items.map(x => `${x.n.ru.toLowerCase()} ${x.c}`).join(', ')}${k[3] ? '. Кто-то подложил кирпич' : ''}`); await R.wait(5600); R.tree(null); R.team(1 - k[3] / l.length * 2, N, 1);
    },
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
};
};
