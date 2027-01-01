// Часть-песочница: самый короткий рабочий пример. Скопируй папку, чтобы сделать свою часть.
const B = (ru, en) => ({ ru, en });
exports.head = { title: B('Песочница', 'Sandbox'), num: '', sub: B('ШАБЛОН ЧАСТИ', 'PART TEMPLATE'), theme: {} };
exports.make = R => ({
  roles: {}, // имена ролей под сюжет: {traitor: {icon, n, goal}, ...}
  names: {
    coins: { n: B('Монетный дождь', 'Coin Rain'), icon: '🪙', ctl: { t: 'stick', l: B('РЫВОК', 'DASH') }, how: B('Веди пальцем, собирай монеты. Вместе нужно набрать сотню.', 'Drag to move, collect coins. The crew needs a hundred.'), sab: { bomb: { n: B('Бомба под ноги', 'Bomb at the feet'), icon: '💣', cost: 2 } } },
    blob: { n: B('БОСС: Клякса', 'BOSS: The Blob'), icon: '👾', ctl: { t: 'lrb', l: B('ОГОНЬ', 'FIRE') }, how: B('Стрелки – уворачивайся, огонь держи.', 'Arrows to dodge, hold to fire.'), evil: [{ k: 'drop', n: B('Уронить каплю', 'Drop a blob'), icon: '💧', cd: 2 }, { k: 'wave', n: B('Волна', 'Wave'), icon: '🌊', cd: 7 }] },
    cards: { n: B('Карты', 'Cards'), icon: '🃏', how: B('Выбери самую смешную карту.', 'Pick the funniest card.') },
    spyword: { n: B('Чужое слово', 'Odd Word'), icon: '🕵️', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    fakeart: { n: B('Фальшивый художник', 'Fake Artist'), icon: '🎨', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    photo: { n: B('Фотоохота', 'Photo Hunt'), icon: '📸', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    sync: { n: B('Синхрон', 'In Sync'), icon: '🧠', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    bluff: { n: B('Блеф', 'Bluff'), icon: '🤥', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    court: { n: B('Суд', 'Court'), icon: '⚖️', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    lie: { n: B('Правда или ложь', 'True or Lie'), icon: '😇', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    chain: { n: B('Цепочка', 'Chain'), icon: '📜', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    pitch: { n: B('Стартап', 'Startup'), icon: '💡', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    croc: { n: B('Крокодил', 'Charades'), icon: '🐊', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    auction: { n: B('Чёрный ящик', 'Black Box'), icon: '📦', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
    dub: { n: B('Дубляж', 'Dubbing'), icon: '🎬', how: B('Раунд из библиотеки движка.', 'A round from the engine library.') },
  },
  // Все раунды библиотеки подряд: удобно смотреть, что умеет движок
  program: [{ k: 'cut', c: 'intro' }, { k: 'roles' }, { k: 'mini', g: 'coins' }, { k: 'cards', n: 1 }, { k: 'meet' }, { k: 'mini', g: 'blob', boss: true }, { k: 'cut', c: 'final' }, { k: 'spyword' }, { k: 'fakeart' }, { k: 'photo' }, { k: 'sync', n: 2 }, { k: 'bluff', n: 1 }, { k: 'court' }, { k: 'lie', n: 2 }, { k: 'chain' }, { k: 'pitch' }, { k: 'croc', n: 2 }, { k: 'auction', n: 2 }, { k: 'dub' }],
  need: .5, // доля звёзд, которой хватает команде для хорошей концовки
  data: {
    cardsq: [B('Лучший подарок – это ___.', 'The best gift is ___.'), B('Почему опоздал? Из-за ___.', 'Why late? Because of ___.')], cardsa: [B('носок', 'a sock'), B('тёща', 'my mother-in-law'), B('пельмени', 'dumplings'), B('кот в сапогах', 'a cat in boots'), B('ипотека', 'a mortgage'), B('бабушкин борщ', 'grandma’s soup'), B('танк', 'a tank'), B('тишина', 'silence')],
    spy: [{ a: B('пельмени', 'dumplings'), b: B('вареники', 'pierogi') }, { a: B('снеговик', 'snowman'), b: B('пугало', 'scarecrow') }], fakeart: [{ w: B('ёлка', 'Christmas tree'), c: B('праздник', 'holiday') }, { w: B('холодильник', 'fridge'), c: B('кухня', 'kitchen') }], photo: [B('Самая подозрительная вещь в комнате', 'The most suspicious thing in the room')], sync: [B('Домашнее животное', 'A pet'), B('Что лежит под ёлкой?', 'What is under the tree?'), B('Главный салат стола', 'The main salad')],
    bluff: [{ q: B('В Швеции на Рождество вся страна ежегодно смотрит по телевизору…', 'Every Christmas the whole of Sweden watches on TV…'), a: B('Дональда Дака', 'Donald Duck'), f: B('Традиция с 1959 года', 'A tradition since 1959') }], court: [B('{} обвиняется в краже последнего бутерброда.', '{} is accused of stealing the last sandwich.')], sentence: [B('До конца раунда говорить только шёпотом', 'Whisper until the end of the round')], lie: [B('Самая странная вещь, которую ты ел', 'The strangest thing you ever ate')], chain: [B('В полночь холодильник открылся сам.', 'At midnight the fridge opened by itself.'), B('Сосед постучал и сказал одно слово.', 'The neighbour knocked and said one word.'), B('Кот вернулся с чужим паспортом.', 'The cat came back with somebody’s passport.')],
    pitchA: [B('Говорящий', 'Talking'), B('Надувной', 'Inflatable'), B('Вечный', 'Eternal'), B('Съедобный', 'Edible')], pitchB: [B('тапок', 'slipper'), B('чайник', 'kettle'), B('зонт', 'umbrella'), B('диван', 'sofa')], croc: [B('пингвин', 'penguin'), B('стоматолог', 'dentist'), B('лифт', 'elevator'), B('самовар', 'samovar')], lots: [{ n: B('Слиток золота', 'A gold bar'), hint: B('Тяжёлое и блестит', 'Heavy and shiny'), d: B('+900 очков', '+900 points'), icon: '🪙', fx: { pts: 900 } }, { n: B('Злая кошка', 'An angry cat'), hint: B('Шевелится', 'It moves'), d: B('−300 и царапины', '−300 and scratches'), icon: '🐈', fx: { pts: -300 } }],
    dub: [{ scene: 'talk', about: B('Коза и Санта делят последний мандарин', 'The goat and Santa split the last tangerine'), lines: [{ who: B('Коза', 'Goat'), ctx: B('требует мандарин', 'demands the tangerine'), def: B('Отдай мандарин!', 'Give me the tangerine!') }, { who: B('Санта', 'Santa'), ctx: B('отказывает с нелепым объяснением', 'refuses with a silly excuse'), def: B('Он мой сын.', 'It is my son.') }, { who: B('Коза', 'Goat'), ctx: B('угрожает', 'threatens'), def: B('Я знаю, где ты живёшь.', 'I know where you live.') }] }],
  },
  rounds: {}, // свои раунды: имя: async r => {...}, внутри доступен R
});
