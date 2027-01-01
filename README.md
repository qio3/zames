# Замес

Игра для вечеринки: один телевизор, от 3 до 8 друзей, у каждого телефон. Телефон становится пультом, на экране идёт история с 3D-играми, рисунками, дуэлями фраз и предателями.

*Party game for one TV and 3–8 phones: 3D mini-games, secret roles, drawings, jokes read aloud. Russian and English.*

Ставить на телефоны ничего не нужно: игроки сканируют код с экрана, делают селфи и попадают в игру со своими лицами.

| | |
|---|---|
| ![Орбита: пульты на мостике](docs/img/part4.jpg) | ![Отель: официанты с башнями посуды](docs/img/part5.jpg) |
| ![Дикий Север: покер лжецов](docs/img/part6.jpg) | ![Петля полуночи: дискотека-87](docs/img/part7.jpg) |

## Части

| | Сюжет | Предатели |
|---|---|---|
| **4. Орбита** | Новый год 2077 на космической станции. Бортовой компьютер отменил полночь | Мимики |
| **5. Отель «Последний оливье»** | Метель, отель, хозяин лицом в салате. Расследование с доской улик | Убийцы |
| **6. Дикий, дикий Север** | Банда неудачников грабит бронепоезд козьей мафии | Кроты |
| **7. Петля полуночи** | 31 декабря зациклилось. Прыжки по эпохам и финал всей истории | Двойники из зеркала |

Часть идёт 25–30 минут без остановок, со спорами и перекурами дольше: 6 мини-игр, босс, 4–5 творческих раундов, три собрания и катсцены. Первые три части лежат в [`archive/`](archive).

## Тайные роли

- **Предатель** портит игры колодой диверсий, подменяет чужие ответы, подставляет невиновных и копит чёрную кассу. Кого не посадили до финала, тот сам управляет боссом.
- **Детектив** раз в акт проверяет одного игрока, **телохранитель** отбивает диверсии, **репортёр** получает правдивые факты.
- **Шут** мечтает сесть в тюрьму.
- Если всех предателей поймали, злодей тайно предлагает сделку кому-то из честных.

## Запуск

Нужен Mac или компьютер с Windows и видеокартой, [Chrome](https://www.google.com/chrome/) и телевизор: кабелем HDMI или Android TV / Chromecast по Wi-Fi. Телефоны – в той же сети Wi-Fi.

```
git clone https://github.com/qio3/zames.git && cd zames
bash setup.sh                                            # Mac
powershell -ExecutionPolicy Bypass -File setup.ps1       # Windows
```

Установка ставит недостающее и озвучивает реплики. Что готово, а чего нет, покажет `node core/doctor.js`.

```
node core/start.js 4          # на весь экран телевизора по HDMI
node core/start.js 4 --tv     # на Android TV или Chromecast по Wi-Fi, телевизор найдётся сам
node core/start.js 4 --window # в обычном окне
```

Число – номер части, её можно сменить и в лобби. То же двойным щелчком: `Играть.command` на Mac, `Играть.cmd` на Windows. Ведущий – тот, кто зашёл первым: у него пауза, пропуск и выбор раунда. Игра сохраняется сама. Остановить – Ctrl+C.

Если поручаете запуск агенту, дайте ему [AGENTS.md](AGENTS.md): там же ответы, что делать, когда нет звука или телефоны не заходят.

### Голос, песни, модель

- **Озвучка ведущего и героев** делается один раз, её запускает установка: `python core/gen.py 4 --ru`. Без неё реплики идут субтитрами. Английский текст всегда есть в субтитрах, с `--en` у установки диктор говорит и по-английски.
- **Ответы игроков вслух** читает `core/ttsd.py`, русские и английские – каждый своим голосом. Озвучивает их интернет-голос Microsoft Edge, фразы уходят туда. Без интернета на Mac читает системный голос.
- **Песен и звуков в открытом виде нет**, права на них у авторов. Список треков каждой части лежит в `parts/N/songs.json`: положите свои файлы в `parts/N/music/<id>.mp3`. Без файлов играет простая встроенная музыка. Команда `node core/songs.js get` ставит личный архив автора, он под паролем.
- **Герои отвечают** живыми фразами через [DeepSeek](https://platform.deepseek.com). Ключ игра спросит при первом запуске, он хранится только на этом компьютере. С ключом имена и фразы игроков уходят в DeepSeek, без него герои отвечают заготовками. Без интернета их может заменить местная модель: `bash setup.sh --local-llm`.
- **На другой компьютер** песни, озвучку и сохранения переносит `node core/pack.js --share`.

### In English

One TV, 3–8 phones, no apps to install. The story is in Russian with English subtitles; a player who picks English gets an English phone screen, and answers are read aloud in both languages.

```
git clone https://github.com/qio3/zames.git && cd zames
bash setup.sh                  # Mac; on Windows: powershell -ExecutionPolicy Bypass -File setup.ps1
node core/start.js 4           # full screen on the TV over HDMI, parts 4–7
node core/start.js 4 --tv      # Android TV or Chromecast over Wi-Fi
```

On first start the game asks for a [DeepSeek](https://platform.deepseek.com) API key so that the characters can talk. Press Enter to play without it. With a key, names and phrases of the players are sent to DeepSeek. Phrases read aloud go to the Microsoft Edge online voice with or without a key.

Players: connect to the same Wi-Fi, scan the code on the TV, choose English, take a silly selfie, press the button. The first one in is the host and starts the game. Something is wrong? See the English part of [AGENTS.md](AGENTS.md).

## Сделать свою часть

Скопируйте `parts/0` и прочитайте [docs/PART.md](docs/PART.md). Движок даёт 17 пультов, 13 творческих раундов, роли, собрания, 3D-сцену, катсцены и ботов для проверки.

```
PART=0 N=7 bash test/run.sh 2201 0 a 60
```

## Из чего сделано

Node.js, [three.js](https://threejs.org), WebSocket, WebRTC. Шрифт [Unbounded](https://fonts.google.com/specimen/Unbounded) (лицензия OFL). Юмор взрослый, местами с крепким словом.
