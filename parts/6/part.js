// Часть 6 «Дед Мороз против Санты». Синие за Деда Мороза, красные за Санту, состав команд один на всю партию.
const B = (ru, en) => ({ ru, en: en ?? ru }); let R0 = null, settle = () => { };
exports.head = {
  title: B('Замес', 'Zames'), num: '6', sub: B('ДЕД МОРОЗ ПРОТИВ САНТЫ', 'DED MOROZ VS SANTA'), simple: true, ver: 2,
  theme: { bg: 'linear-gradient(100deg,#0c3fb0 0%,#1a2a78 42%,#6a1434 58%,#b4142c 100%)', gold: '#ffd34d', red: '#ff5a6e', en: '#ffe9a8', ink: '#14204a', chip: '#1c2a66', phone: 'linear-gradient(170deg,#123a9c,#3a1a58 55%,#a01830)' },
  scoreTitle: B('Кто главный на ёлке', 'Who rules the tree'), champion: B('Главный по ёлке', 'The ruler of the tree'),
  // команды видны сцене и телефонам: of – кто за кого, w – счёт побед. Сервер читает их при каждой рассылке состояния,
  // поэтому здесь же засчитывается победа: итог мини-игры попадает сюда сразу, что бы движок ни поставил следующим раундом
  teams: { get of() { return (R0 && R0.mem.team) || {}; }, get w() { settle(); return (R0 && R0.mem.tw) || [0, 0]; } },
};
exports.chronicle = r => ({ facts: [r.won ? 'Деды помирились и танцуют' : 'Деды сидят в козьем загоне'], say: [B(`Деды спорят за ёлку, а чемпион – ${r.champ}.`, `The grandpas fight for the tree, and the champion is ${r.champ}.`)] });

exports.make = R => {
  R0 = R; const NM = ['синие', 'красные'];
  // раздаёт команды: новенький идёт туда, где меньше людей, при равенстве – туда, где меньше побед
  const deal = () => { const m = R.mem, T = m.team = m.team || {}, w = m.tw = m.tw || [0, 0], on = R.ids(), n = [0, 1].map(s => on.filter(id => T[id] === s).length); for (const id of R.shuffle(on.filter(id => T[id] === undefined))) { const s = n[0] !== n[1] ? (n[0] < n[1] ? 0 : 1) : w[0] !== w[1] ? (w[0] < w[1] ? 0 : 1) : Math.random() < .5 ? 0 : 1; T[id] = s; n[s]++; } return { team: { ...T }, tw: [...w] }; };
  // командные очки: победителям по 600, при ничьей всем по 300. Один итог засчитывается один раз (s.paid)
  settle = () => { const s = R.S; if (s && s.phase === 'minires' && !s.boss && !s.paid) { s.paid = 1; const N = Object.entries(s.note || {}), tw = N.length ? N[0][1].tw : undefined; if (tw !== undefined) { deal(); for (const [id, x] of N) if (tw < 0 || x.tm === tw) R.gain(id, tw < 0 ? 300 : 600); if (tw >= 0) { R.mem.tw = R.mem.tw.map((v, i) => v + (i === tw)); R.fact(`Мини-игру выигрывают ${NM[tw]}. Счёт команд: синие ${R.mem.tw[0]}, красные ${R.mem.tw[1]}`); } } } };
  const P = [
    { k: 'last' }, { k: 'cut', c: 'intro' }, { k: 'mini', g: 'tug' }, { k: 'mempic', n: 4 }, { k: 'duel' }, { k: 'mini', g: 'fight' }, { k: 'emoji', n: 3 }, { k: 'caption', t: 'memcap', n: 2, src: 'meme' }, { k: 'scores' },
    { k: 'mini', g: 'basket' }, { k: 'number', n: 3 }, { k: 'phone' }, { k: 'mini', g: 'race' }, { k: 'persuade' }, { k: 'tf', n: 4 }, { k: 'joke', n: 1 }, { k: 'scores' },
    { k: 'mug' }, { k: 'mini', g: 'fort' }, { k: 'simon' }, { k: 'melody', n: 4 }, { k: 'who', n: 3 }, { k: 'mini', g: 'goat', boss: true }, { k: 'cut', c: 'final' },
  ];
  return {
    names: {
      tug: { n: B('Перетяни мешок', 'Tug of Sack'), icon: '💪', ctl: { t: 'tap', l: B('ТЯНИ!', 'PULL!'), icon: '💪' }, how: B('Долби по кнопке! Слабаки летят мордой в оливье', 'Mash the button! Losers fly face first into the salad') },
      fight: { n: B('Снежки без правил', 'Snowball Brawl'), icon: '❄️', ctl: { t: 'stick', l: B('КИДАЙ', 'THROW') }, how: B('Бегай и кидай. Кончились сердца – сидишь в сугробе', 'Run and throw. No hearts left – into the snowdrift') },
      basket: { n: B('Мандарины в мешок', 'Mandarins in the Sack'), icon: '🍊', ctl: { t: 'sling', l: B('ТЯНИ ВНИЗ', 'PULL DOWN'), icon: '🍊' }, how: B('Пали из рогатки в мешок своего деда', 'Slingshot mandarins into your own grandpa’s sack') },
      race: { n: B('Сани, сука, сани', 'Sleds, Damn It'), icon: '🛷', ctl: { t: 'stick', l: B('ТУРБО', 'TURBO') }, how: B('Гони с горы, жми турбо, не целуй сугробы', 'Race downhill, hit turbo, do not kiss the snowdrifts') },
      fort: { n: B('Снежный ком', 'The Big Snowball'), icon: '☃️', ctl: { t: 'stick', l: B('РЫВОК', 'DASH') }, how: B('Всей толпой закати ком в чужую крепость', 'Roll the ball into the enemy fort, all together') },
      goat: { n: B('БОСС: Мега-коза', 'BOSS: Mega Goat'), icon: '🐐', ctl: { t: 'lrb', l: B('ОГОНЬ', 'FIRE') }, how: B('Теперь все вместе! Кидай снежки, беги из красного', 'All together now! Throw snowballs, run from red') },
      quiz: { n: B('Кто тут самый умный', 'Who Is the Smart One'), icon: '🧠', how: B('Жми правильный ответ. Быстрее – больше очков', 'Tap the right answer. Faster means more points') },
      duel: { n: B('Словесная дуэль', 'Word Duel'), icon: '⚔️', how: B('Двое добивают одну фразу, остальные судят', 'Two finish one phrase, the rest are judges') },
      emoji: { n: B('Ребус для пьяных', 'Drunk Emoji'), icon: '🍿', how: B('Угадай фильм или песню по эмодзи', 'Guess the film or song from emojis') },
      caption: { n: B('Подпиши этот позор', 'Caption This Shame'), icon: '✍️', how: B('Придумай подпись. Чем стыднее, тем лучше', 'Write a caption. The more shameful, the better') },
      number: { n: B('Пальцем в небо', 'Wild Guess'), icon: '🎯', how: B('Угадай число. Кто ближе, тот и красава', 'Guess the number. The closest one is the legend') },
      phone: { n: B('Испорченный телефон', 'Broken Telephone'), icon: '📞', how: B('Фраза, рисунок, отгадка. Дальше стыдно всем', 'Phrase, drawing, guess. Then shame for everyone') },
      persuade: { n: B('Фейсконтроль', 'Face Control'), icon: '🕶️', how: B('Одна фраза охраннику. Ври так, чтобы поверил!', 'One phrase to the bouncer. Lie so that he believes you!') },
      tf: { n: B('Правда или пиздёж', 'True or Bullshit'), icon: '🤥', how: B('Было такое или коза придумала? Жми быстро', 'Did it happen or did the goat make it up? Be quick') },
      joke: { n: B('Продолжи фразу', 'Finish the Phrase'), icon: '🤡', how: B('Допиши фразу. Голос зачитает, краснеть разрешается', 'Finish the phrase. It is read aloud, blushing allowed') },
      mug: { n: B('Портрет козы', 'Portrait of the Goat'), icon: '🎨', how: B('Нарисуй самую страшную козу. Лучшая придёт за вами', 'Draw the scariest goat. The best one will come for you') },
      simon: { n: B('Гирлянда базарит', 'The Garland Talks'), icon: '🎄', how: B('Запомни цвета и повтори по порядку', 'Remember the colours and repeat them in order') },
      melody: { n: B('Угадай мелодию', 'Name That Tune'), icon: '🎧', how: B('Слушай и жми. Подпевать обязательно', 'Listen and tap. Singing along is mandatory') },
      who: { n: B('Кто из вас…', 'Which One of You…'), icon: '👉', how: B('Ткни в друга. Без обид, но все запомнят', 'Point at a friend. No offence, but all will remember') },
    },
    noimp: 1, program: P,
    miniMem: () => ({ ...deal(), mug: R.mem.mug }), cutMem: () => deal(), scoreLines: 4,
    data: {
      quiz: R.J('data/quiz.json', []), emoji: R.J('data/emoji.json', []), tf: R.J('data/tf.json', []), number: R.J('data/number.json', []), memes: R.J('data/memes.json', []),
      mug: { icon: '🐐', q: B('Нарисуй самую страшную козу', 'Draw the scariest goat'), vote: B('Какая коза страшнее?', 'Which goat is the scariest?'), win: B('Она ещё вернётся. Ночью.', 'She will be back. At night.') },
      persuade: {
        who: B('Охранник Валера', 'Valera the bouncer'), icon: '🕶️', voice: 'low', goal: B('Уломай Валеру пустить тебя на вечеринку дедов', 'Talk Valera into letting you into the party'),
        start: B('Стоять! Вход только с бородой. Борода где?', 'Stop! Beards only. Where is your beard?'),
        persona: 'Ты – охранник Валера на фейсконтроле новогодней вечеринки Деда Мороза и Санты. Говоришь басом, коротко, по-охранницки: «не положено», «старший сказал», «сюда нельзя, отсюда тоже». Пускаешь только бородатых, весёлых и со своей закуской. Тайно мечтаешь танцевать на корпоративах, обожаешь холодец, маму и комплименты бицепсу. Ведёшься на наглое враньё с серьёзным лицом, на еду и на душевный разговор, злишься на «ты знаешь, кто я такой» и на деньги.',
        win: B('Ладно, проходи. Холодец слева, танцпол справа. Я тебя не видел.', 'Fine, go in. Jelly on the left, dance floor on the right. I never saw you.'), lose: B('Не сегодня. Иди домой, бороду отращивай.', 'Not today. Go home and grow a beard.'),
      },
      jokes: [
        B('{} опаздывает на Новый год, потому что…', '{} is late for New Year because…'), B('{} получает от Деда Мороза в подарок…', '{} gets a present from Ded Moroz:…'), B('Санта застревает в трубе, и {} кричит ему:…', 'Santa is stuck in the chimney and {} shouts:…'), B('{} загадывает под куранты…', 'At midnight {} wishes for…'),
        B('{} открывает холодильник в три ночи, а там…', '{} opens the fridge at 3 am and finds…'), B('Если {} выпьет ещё одну, то…', 'If {} has one more drink, then…'), B('Самая страшная тайна, которую скрывает {}:…', 'The darkest secret of {} is…'), B('{} с 1974 года хранит на балконе…', 'Since 1974 {} has been keeping on the balcony…'),
        B('{} гладит козу, а коза думает:…', '{} pets the goat, and the goat thinks:…'), B('{} просыпается первого января, а рядом…', '{} wakes up on January 1st next to…'),
        B('Снегурочка уходит от деда, потому что он…', 'Snegurochka leaves grandpa because he…'), B('Лучшее, что можно найти в оливье первого января, – это…', 'The best thing to find in the salad on January 1st is…'), B('Дед Мороз не приходит. Вместо него приходит…', 'Ded Moroz does not come. Instead comes…'), B('Тост, после которого все молча расходятся:…', 'A toast after which everybody leaves in silence:…'),
        B('Олени Санты объявляют забастовку и требуют…', 'Santa’s reindeer go on strike and demand…'), B('В каждой третьей квартире, включая пустые, живёт…', 'In every third flat, including the empty ones, there lives…'), B('Под бородой у Деда Мороза спрятано…', 'Under his beard Ded Moroz hides…'), B('Сосед стучит в стену, потому что мы…', 'The neighbour bangs on the wall because we…'),
        B('По данным горсовета, {} на треть состоит из…', 'According to the city council, one third of {} is made of…'), B('Учёные вскрыли оливье. Внутри оказалось…', 'Scientists opened the salad. Inside they found…'), B('Снеговик приходит на почту и молча требует…', 'A snowman comes to the post office and silently demands…'), B('Валенок признан совершеннолетним. Первым делом он…', 'A felt boot is declared an adult. The first thing it does:…'),
        B('{} приходит ночью к лифтёру и шепчет:…', '{} visits the lift operator at night and whispers:…'), B('Санта плохо говорит по-русски, но знает слово…', 'Santa speaks bad Russian but knows the word…'), B('Завод выпустил четыре тысячи тёплых…', 'The factory has produced four thousand warm…'), B('Мандарины кончились. Переходим на…', 'We ran out of mandarins. Now we switch to…'),
        B('Дед Мороз сдан в ремонт. Причина:…', 'Ded Moroz was sent for repairs. Reason:…'), B('Мама звонит в полночь и спрашивает:…', 'Mum calls at midnight and asks:…'), B('В 1983 году мандарин отказался от…', 'In 1983 the mandarin refused…'), B('Секретный ингредиент бабушкиного холодца:…', 'The secret ingredient of grandma’s meat jelly:…'),
      ],
      phrases: [
        B('Дед Мороз застрял в лифте с козой', 'Ded Moroz is stuck in a lift with a goat'), B('Санта сдаёт экзамен на права', 'Santa takes a driving test'), B('Снеговик загорает в Сочи', 'A snowman sunbathing at the seaside'), B('Пельмень охраняет пустую квартиру', 'A dumpling guarding an empty flat'), B('Холодильник ведёт собрание валенков', 'A fridge chairing a meeting of felt boots'),
        B('Кот ворует колбасу у Деда Мороза', 'A cat stealing sausage from Ded Moroz'), B('Бухгалтер доит снеговика', 'An accountant milking a snowman'), B('Самовар на дискотеке', 'A samovar at a disco'), B('Пингвин продаёт мороженое полицейскому', 'A penguin selling ice cream to a policeman'), B('Селёдка под шубой спит под шубой', 'A herring sleeping under a fur coat'),
        B('Коза получает паспорт табуретки', 'A goat receiving the passport of a stool'), B('Коза играет на гитаре в бане', 'A goat playing guitar in a sauna'), B('Три мандарина несут дядю в поликлинику', 'Three mandarins carrying an uncle to the clinic'), B('Валенок убегает от носка', 'A felt boot running away from a sock'), B('Два деда дерутся за мандарин', 'Two grandpas fighting over a mandarin'), B('Голубь ворует шашлык', 'A pigeon stealing a barbecue'),
      ],
      who: [
        B('Кто уснёт лицом в салат?', 'Who will fall asleep face down in the salad?'), B('Кто продаст друзей за мандарин?', 'Who would sell their friends for a mandarin?'), B('Кто первого января напишет бывшим?', 'Who will text an ex on January 1st?'), B('Кто украдёт ёлку и скажет, что так и было?', 'Who would steal the tree and deny it?'),
        B('Кто станцует на столе после третьей?', 'Who will dance on the table after the third drink?'), B('Кто проспит бой курантов?', 'Who will sleep through the midnight chimes?'), B('Кто съест весь холодец ночью?', 'Who will eat all the meat jelly at night?'), B('Кто с 1974 года стоит в гардеробе под номером 12?', 'Who has been in the cloakroom under number 12 since 1974?'),
        B('Кто подарит подаренное в прошлом году?', 'Who will regift last year’s present?'), B('Кто по документам – снегоуборочная машина?', 'Who is officially registered as a snowplough?'), B('Кто на самом деле два пингвина в пальто?', 'Who is really two penguins in a coat?'), B('Кто поёт в караоке так, что плачет коза?', 'Whose karaoke makes the goat cry?'),
        B('Кто живёт в каждой третьей квартире, включая пустые?', 'Who lives in every third flat, including the empty ones?'), B('Кто скажет «я не пью» и выпьет больше всех?', 'Who says “I do not drink” and drinks the most?'), B('Кто придёт на час и останется до третьего?', 'Who comes for an hour and stays until January 3rd?'), B('Кого боится холодильник?', 'Who is the fridge afraid of?'),
      ],
    },
  };
};
