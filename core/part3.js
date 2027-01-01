// Третья часть игралась на своём движке (archive/part3). Здесь её пересказ для Саги.
const B = (ru, en) => ({ ru, en: en ?? ru });
exports.head = { sub: B('КРАМПУС УКРАЛ РОЖДЕСТВО', 'KRAMPUS STOLE CHRISTMAS'), num: 3 };
exports.chronicle = r => ({
  facts: ['Крампус украл Рождество и выключил ёлку', 'компания собрала колокол, красный нос Рудольфа и звезду', r.won ? 'Крампуса победили, и он признался, что его ни разу не звали на Новый год; его позвали за стол резать салат' : 'Крампус победил, но радости не было: его ни разу не звали на Новый год', 'коза раньше была злодейкой, теперь стажёр у хороших', `победитель ${r.champ}`, `последнее место ${r.last}`],
  say: [
    B('Третья часть. Крампус крадёт Рождество и выключает ёлку. Обиделся: его сто лет не зовут за стол.', 'Part three. Krampus steals Christmas and switches off the tree. He is hurt: nobody has invited him in a hundred years.'),
    r.champ ? B(`${r.champ} спасает праздник и забирает корону. ${r.last && r.last !== r.champ ? `${r.last} спасает тарелки. В раковине.` : ''}`, `${r.champ} saves the day and takes the crown. ${r.last && r.last !== r.champ ? `${r.last} saves the plates. In the sink.` : ''}`) : null,
    r.won ? B('Рогатого сажают за стол и дают нож. Для салата! Для салата, я сказала!', 'They sit the horned one at the table and give him a knife. For the salad! I said for the salad!') : B('Рогатый побеждает и плачет в оливье. Солёный вышел салат.', 'The horned one wins and cries into the salad. It came out salty.'),
  ],
});
