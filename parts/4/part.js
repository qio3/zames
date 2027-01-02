// Часть 4 «Пропал Дед Мороз»: тексты раундов и программа вечера. Квизы и картинки лежат в data/ и pics/.
const B = (ru, en) => ({ ru, en }), L = a => a.map(x => B(...x));
exports.head = {
  title: B('Замес', 'Zames'), num: 4, sub: B('ПРОПАЛ ДЕД МОРОЗ', 'SANTA IS MISSING'), simple: true, ver: 2,
  theme: { bg: 'radial-gradient(75% 85% at 50% -12%,#3f6fd8,#1c2f86 46%,#0a1038)', gold: '#ffd34d', red: '#ff4a5e', en: '#9fe4ff', ink: '#0f1c4a', chip: '#21348f', phone: 'radial-gradient(120% 80% at 50% 0,#2f56b8,#0a1038 72%)' },
  scoreTitle: B('Кто тут главный', 'Who is the boss'), champion: B('Чемпион двора', 'Yard champion'),
};
exports.chronicle = r => ({ facts: ['ищем пропавшего Деда Мороза, а он парится в бане'], say: [B(`Деда Мороза ищем всем двором, а корону забирает ${r.champ}.`, `The whole yard looks for Santa, and ${r.champ} takes the crown.`)] });

// ---------- «продолжи фразу». {} – имя игрока, только в именительном падеже
const jokes = L([
  ['{} опаздывает на Новый год, потому что…', '{} is late for New Year because…'],
  ['В полночь {} достаёт из штанов…', 'At midnight {} pulls out of their pants…'],
  ['{} загадывает под куранты…', 'As the clock strikes, {} wishes for…'],
  ['Первое января, полдень. {} просыпается и видит рядом…', 'January 1st, noon. {} wakes up next to…'],
  ['{} танцует так, будто…', '{} dances as if…'],
  ['В три часа ночи {} пишет бывшим: «…»', 'At 3 a.m. {} texts an ex: “…”'],
  ['{} гуглит тридцать первого декабря: «как…»', 'On December 31st {} googles: “how to…”'],
  ['{} в подарочной упаковке – это…', '{} in gift wrapping is…'],
  ['Дед Мороз смотрит, как живёт {}, и говорит: «…»', 'Santa sees how {} lives and says: “…”'],
  ['{} выходит на балкон и орёт на весь район: «…»', '{} steps onto the balcony and yells to the whole block: “…”'],
  ['{} обещает с первого января больше никогда не…', '{} swears that from January 1st there will be no more…'],
  ['Дед Мороз пропал, потому что задолжал…', 'Santa is missing because he owes…'],
  ['В 1974 году в каждой советской квартире жил…', 'In 1974 every Soviet apartment was home to…'],
  ['{} – редкое животное. Питается исключительно…', '{} is a rare animal. It feeds exclusively on…'],
  ['Учёные вскрыли холодильник. Внутри {} и…', 'Scientists opened the fridge. Inside were {} and…'],
  ['Ковёр на стене шепчет: «…»', 'The carpet on the wall whispers: “…”'],
  ['Черемша вышла из леса и потребовала…', 'The Cheremsha came out of the woods and demanded…'],
  ['{} сдаёт анализы. Врач молча достаёт…', '{} takes a medical test. The doctor silently takes out…'],
  ['Тридцать первого декабря {} официально признают…', 'On December 31st {} is officially declared…'],
  ['На гербе нашей компании изображены {} и…', 'The coat of arms of our company shows {} and…'],
  ['Самый хреновый подарок под ёлкой – это…', 'The crappiest present under the tree is…'],
  ['Снегурочка бросает Деда Мороза ради…', 'The Snow Maiden leaves Santa for…'],
  ['В оливье этого года вместо колбасы…', 'In this year’s salad there is no sausage, there is…'],
  ['Новый год точно удался, если утром в ванной…', 'New Year was a success if in the morning the bathtub has…'],
  ['Сосед стучит по батарее, потому что мы…', 'The neighbour bangs on the pipe because we…'],
  ['Лучший тост года: «Выпьем за то, чтобы…»', 'The toast of the year: “Let’s drink to…”'],
  ['Если бы ёлка умела говорить, она бы сказала…', 'If the Christmas tree could talk, it would say…'],
  ['В бане под Новый год категорически нельзя…', 'In the sauna on New Year’s Eve you must never…'],
  ['Худшее, что можно ляпнуть под бой курантов, – это…', 'The worst thing to blurt out as the clock strikes is…'],
  ['Мандарины кончились. Закусываем теперь…', 'We are out of tangerines. Now we snack on…'],
  ['Скорая приезжает на Новый год, а там…', 'The ambulance arrives on New Year’s Eve and finds…'],
  ['Стриптизёр в костюме Деда Мороза снимает бороду, а там…', 'A stripper in a Santa suit takes off the beard, and it’s…'],
  ['Первого января в холодильнике остаются только селёдка и…', 'On January 1st the fridge holds only a herring and…'],
  ['Мама звонит в полночь и спрашивает: «…»', 'Mom calls at midnight and asks: “…”'],
  ['Главное правило корпоратива: никогда не…', 'The main rule of the office party: never…'],
  ['Вместо салюта в этом году мы запускаем в небо…', 'Instead of fireworks this year we launch…'],
  ['Коза заходит в бар и говорит: «…»', 'A goat walks into a bar and says: “…”'],
  ['Звук, от которого трезвеет вся компания, – это…', 'The sound that sobers up the whole party is…'],
  ['Дед Мороз не приносит подарки тем, кто…', 'Santa brings nothing to those who…'],
  ['На дне мешка Деда Мороза всегда лежит…', 'At the bottom of Santa’s sack there is always…'],
]);

// ---------- испорченный телефон: что рисовать
const phrases = L([
  ['Снеговик загорает на пляже', 'A snowman sunbathing on the beach'], ['Дед Мороз застрял в трубе кверху задом', 'Santa stuck in a chimney upside down'], ['Ёлка убегает от мужика с топором', 'A Christmas tree running from a man with an axe'],
  ['Коза жарит шашлык', 'A goat grilling kebabs'], ['Пингвин парится в бане с веником', 'A penguin in a sauna with a birch broom'], ['Кот спит в тазу с оливье', 'A cat asleep in a bowl of salad'],
  ['Олень за рулём такси', 'A reindeer driving a taxi'], ['Бабушка едет верхом на медведе', 'A grandma riding a bear'], ['Дед Мороз удирает от полиции на самокате', 'Santa fleeing the police on a scooter'],
  ['Мандарин на приёме у стоматолога', 'A tangerine at the dentist'], ['Снегурочка качается в спортзале', 'The Snow Maiden lifting weights at the gym'], ['Акула в костюме снежинки', 'A shark in a snowflake costume'],
  ['Черемша получает паспорт', 'The Cheremsha gets its passport'], ['Чайник женится на пылесосе', 'A kettle marrying a vacuum cleaner'], ['Батон на приёме у начальника', 'A loaf of bread in the boss’s office'], ['Лось сдаёт экзамен по вождению', 'A moose taking a driving test'],
  ['Холодильник обнимает человека', 'A fridge hugging a human'], ['Петух поёт в караоке', 'A rooster singing karaoke'], ['Снеговик моется в горячей ванне', 'A snowman in a hot bath'], ['Голубь работает курьером', 'A pigeon working as a courier'],
]);

const who = L([
  ['Кто из вас первым засыпает лицом в салате?', 'Who falls asleep face down in the salad first?'], ['Кто из вас тайком съедает все мандарины?', 'Who secretly eats all the tangerines?'], ['Кто из вас украл Деда Мороза и не признаётся?', 'Who stole Santa and won’t admit it?'],
  ['Кто из вас в три ночи пишет бывшим?', 'Who texts their ex at 3 a.m.?'], ['Кто из вас включает свою музыку и не отдаёт телефон?', 'Who plays their own music and won’t give up the phone?'], ['Кто из вас выживет, если кончится доставка?', 'Who survives when food delivery is gone?'],
  ['Кто из вас обещает «по одной» и врёт?', 'Who says “just one drink” and lies?'], ['Кто из вас спалит квартиру бенгальским огнём?', 'Who burns the flat down with a sparkler?'], ['Кто из вас пойдёт за хлебом и вернётся второго января?', 'Who goes out for bread and comes back on January 2nd?'],
  ['Кто из вас на самом деле три козы в пальто?', 'Who is actually three goats in a coat?'], ['Кого из вас ковёр на стене узнаёт в лицо?', 'Whose face does the carpet on the wall recognise?'], ['Кто из вас в прошлой жизни работал табуреткой?', 'Who was a stool in a past life?'],
  ['Кто из вас знает, где Черемша, но молчит?', 'Who knows where the Cheremsha is and stays silent?'], ['Кому из вас батарея отвечает, когда по ней стучат?', 'Whom does the radiator answer when they knock on it?'],
  ['Кто из вас передарит ваш же подарок?', 'Who regifts your own present back to you?'], ['Кто из вас заплачет под «Иронию судьбы»?', 'Who cries at an old New Year movie?'], ['Кому из вас больше всех идёт костюм козы?', 'Who would look best in a goat costume?'],
  ['Кто из вас сейчас вообще не понимает, что происходит?', 'Who has no idea what is going on right now?'], ['Кто из вас подерётся с надувным Дедом Морозом?', 'Who gets into a fight with an inflatable Santa?'], ['Кто из вас ходит в шапке, только если позвонила мама?', 'Who wears a hat only after mom calls?'],
]);

const wheel = L([
  ['Спой «В лесу родилась ёлочка» голосом из фильма ужасов', 'Sing any Christmas carol in a horror movie voice'], ['Скажи тост из трёх слов. Одно из них – «коза»', 'Make a three-word toast. One of the words is “goat”'], ['Изобрази Деда Мороза, которого выгнали из бани', 'Act out Santa being kicked out of a sauna'],
  ['Признайся в любви холодильнику. Пятнадцать секунд, со слезой', 'Confess your love to the fridge. Fifteen seconds, with tears'], ['Сходи на кухню лунной походкой и вернись с едой', 'Moonwalk to the kitchen and come back with food'], ['Прочитай любой детский стишок так, будто это угроза', 'Recite any nursery rhyme as if it were a threat'],
  ['Ты диктор советского радио. Сообщи стране, что кончились огурцы', 'You are a Soviet radio announcer. Tell the country the pickles are gone'], ['Представь гостям табуретку как своего нового мужа', 'Introduce a stool to the guests as your new husband'], ['Проведи экскурсию по чужим носкам. С датами', 'Give a guided tour of somebody’s socks. With dates'],
  ['Допроси мандарин. Он что-то знает', 'Interrogate a tangerine. It knows something'],
  ['Расскажи, как прошёл твой год, одними матюками', 'Sum up your year using only swear words'], ['Пробей куранты. Ртом. Все двенадцать раз', 'Strike midnight with your mouth. All twelve times'], ['Станцуй с соседом слева медляк без музыки', 'Slow dance with the person on your left, no music'],
  ['Покажи всем последнюю картинку из своей галереи', 'Show everybody the last picture in your gallery'], ['До следующей мини-игры говори голосом робота-пылесоса', 'Talk like a robot vacuum until the next mini-game'], ['Сделай комплимент каждому за столом. Быстро и неискренне', 'Compliment everyone at the table. Fast and insincerely'],
  ['Продай друзьям пустой стакан как квартиру в Москве', 'Sell your friends an empty glass as a luxury flat'], ['Изобрази, как каждый из гостей открывает шампанское', 'Show how each of the guests opens champagne'],
]);

exports.make = R => ({
  roles: {},
  names: {
    rope: { n: B('Гирлянда-скакалка', 'Garland Jump Rope'), icon: '🐐', ctl: { t: 'tap', l: B('ПРЫГ', 'JUMP'), icon: '⬆️' }, how: B('Козы крутят гирлянду. Прыгай вовремя, а то отхватишь!', 'Goats spin the lights. Jump in time or get whipped!') },
    snowball: { n: B('Снежный ком', 'Snowball'), icon: '☃️', ctl: { t: 'stick', l: B('РЫВОК', 'DASH') }, how: B('Катайся, жирей и дави тех, кто мельче!', 'Roll, get fat and crush anyone smaller!') },
    hush: { n: B('Тихо, медведь спит', 'Hush, the Bear Sleeps'), icon: '🐻', ctl: { t: 'hold', l: B('ДЕРЖИ', 'HOLD'), sec: 900 }, how: B('Держи – идёшь. Медведь обернулся – замри, блин!', 'Hold to walk. The bear turns – freeze, damn it!') },
    catch: { n: B('Лови подарки', 'Catch the Gifts'), icon: '🎁', ctl: { t: 'stick', l: B('ПРЫГ', 'JUMP') }, how: B('Лови подарки, беги от утюгов. У кого башня выше?', 'Catch gifts, dodge the irons. Tallest tower wins!') },
    rink: { n: B('Каток', 'The Rink'), icon: '⛸️', ctl: { t: 'stick', l: B('ТОЛЧОК', 'SHOVE') }, how: B('Спихни друзей в прорубь, пока не спихнули тебя!', 'Shove your friends into the water before they shove you!') },
    baba: { n: B('БОСС: Снежная баба', 'BOSS: The Snow Hag'), icon: '⛄', ctl: { t: 'lrb', l: B('СНЕЖОК', 'SNOWBALL') }, how: B('Все на бабу! Кидай снежки, беги из красных зон.', 'All against the hag! Throw snowballs, flee red zones.') },
    emoji: { n: B('Кино из эмодзи', 'Emoji Cinema'), icon: '🍿', how: B('Угадай фильм или песню. Быстрее – больше очков.', 'Guess the film or song. Faster means more points.') },
    duel: { n: B('Дуэль на языках', 'Battle of Tongues'), icon: '⚔️', how: B('Двое дописывают одну фразу, остальные судят.', 'Two finish the same phrase, the rest judge.') },
    memes: { n: B('Мемный экзамен', 'Meme Exam'), icon: '🐸', how: B('Русские мемы последних лет. Быстрее – больше очков.', 'Russian memes of recent years. Faster means more points.') },
    quiz: { n: B('Новогодний экзамен', 'New Year Exam'), icon: '🎄', how: B('Вопросы для трезвых. Отвечай быстро, сколько есть.', 'Questions for the sober. Answer fast anyway.') },
    caption: { n: B('Подпиши это', 'Caption This'), icon: '✍️', how: B('Придумай подпись. Самая смешная побеждает.', 'Write a caption. The funniest one wins.') },
    tf: { n: B('Правда или пиздёж', 'True or Bullshit'), icon: '🤥', how: B('Было на самом деле или коза придумала?', 'Did it really happen or did the goat make it up?') },
    phone: { n: B('Испорченный телефон', 'Broken Telephone'), icon: '☎️', how: B('Фраза, рисунок, отгадка. Потом все в ахуе.', 'Phrase, drawing, guess. Then everyone is shocked.') },
    micro: { n: B('Микро-пиздец', 'Micro Madness'), icon: '⚡', how: B('Восемь заданий по пять секунд. Не думай, жми!', 'Eight tasks, five seconds each. Do not think, tap!') },
    persuade: { n: B('Уломай вахтёршу', 'Sweet-Talk the Guard'), icon: '👵', how: B('Одна фраза, чтобы бабка пустила тебя в баню. Ври!', 'One phrase to make the granny let you in. Lie!') },
    mug: { n: B('Фоторобот', 'Police Sketch'), icon: '🚨', how: B('Нарисуй, кто украл Деда Мороза. Рожа пригодится!', 'Draw who stole Santa. We will need that face!') },
    melody: { n: B('Угадай мелодию', 'Name That Tune'), icon: '🎧', how: B('Что играет? Подпевать не запрещается.', 'What is playing? Singing along is allowed.') },
    who: { n: B('Кто из вас?', 'Who of You?'), icon: '🫵', how: B('Выбери друга, про которого это. Без обид!', 'Pick the friend it is about. No hard feelings!') },
    joke: { n: B('Продолжи фразу', 'Finish the Phrase'), icon: '🤡', how: B('Допиши одно слово или два. Краснеть разрешается.', 'Add a word or two. Blushing is allowed.') },
    wheel: { n: B('Колесо судьбы', 'Wheel of Doom'), icon: '🎡', how: B('Колесо выбирает жертву. Жертва не спорит.', 'The wheel picks a victim. The victim obeys.') },
  },
  program: [{ k: 'last' }, { k: 'cut', c: 'intro' }, { k: 'mini', g: 'rope' }, { k: 'emoji', n: 3 }, { k: 'duel' }, { k: 'mini', g: 'snowball' }, { k: 'memes', n: 4 }, { k: 'caption', n: 1 }, { k: 'scores' },
    { k: 'mini', g: 'hush' }, { k: 'tf', n: 4 }, { k: 'phone' }, { k: 'micro' }, { k: 'persuade' }, { k: 'mini', g: 'catch' }, { k: 'mug' }, { k: 'melody', n: 5 }, { k: 'scores' },
    { k: 'mini', g: 'rink' }, { k: 'who', n: 3 }, { k: 'joke', n: 1 }, { k: 'wheel' }, { k: 'mini', g: 'baba', boss: true }, { k: 'cut', c: 'final' }],
  data: {
    jokes, phrases, who, wheel,
    mug: { icon: '🚨', q: B('Нарисуй, кто украл Деда Мороза', 'Draw who stole Santa'), vote: B('Кого объявляем в розыск?', 'Who goes on the wanted list?'), win: B('Объявлен в розыск!', 'Wanted!') },
    persuade: {
      who: B('Вахтёрша бани', 'The bathhouse guard'), icon: '👵', voice: 'f', goal: B('Уломай вахтёршу пустить тебя в баню', 'Get the guard to let you into the sauna'), start: B('Куда прёшь в валенках? Санитарный час! Деда тут нет, и вас тут не стояло!', 'Where do you think you are going in those boots? Cleaning hour! No Santa here!'),
      persona: 'Ты – Зинаида Павловна, вахтёрша городской бани, тридцать лет на посту. Говоришь басовито, ворчливо, по-дворовому: «милок», «ишь ты», «вас тут не стояло», «по записи». Хочешь одного: чтобы никто не натоптал и не мешал смотреть «Голубой огонёк». Втайне прячешь в парилке Деда Мороза и злишься, когда о нём спрашивают. Ведёшься на мандарины, сериалы, комплименты причёске, жалобы на молодёжь и наглость с фантазией.',
      win: B('Ладно, заходи, артист. Тапочки надень! И дверь закрой, дует!', 'Fine, come in, you clown. Put the slippers on! And shut the door!'), lose: B('Не-а. Иди, милок, дома в тазике попарься!', 'Nope. Go home and steam yourself in a bucket, dear!'),
    },
  },
});
