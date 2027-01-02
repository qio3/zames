# Замес

Игра для вечеринки: один телевизор, от 3 до 8 друзей, у каждого телефон. Простые 3D-игры с джойстиком, мемы, рисунки, дуэли фраз и ведущий, который подкалывает вас по именам. Юмор взрослый, с матом.

*Party game for one TV and 3–8 phones, in the spirit of Jackbox: simple 3D mini-games, memes, drawings, finish-the-phrase duels and a host that roasts you by name. Russian with full English text.*

Ставить на телефоны ничего не нужно: игроки сканируют код с экрана, делают селфи и попадают в игру со своими лицами.

| | |
|---|---|
| ![Козы крутят гирлянду, игроки прыгают](docs/img/rope.jpg) | ![Каток: спихни друга в прорубь](docs/img/rink.jpg) |
| ![Подарки падают с неба, башни растут на головах](docs/img/catch.jpg) | ![Кино из эмодзи](docs/img/emoji.jpg) |
| ![Автосалон: гонка на нарисованных машинах](docs/img/cars.jpg) | ![Кто тут Гринч: в темноте видны только глаза](docs/img/imp.jpg) |
| ![Удивительное рядом: зверь на старой плёнке](docs/img/beast.jpg) | ![Дед Мороз нашёлся в бане](docs/img/bath.jpg) |

## Четыре вечеринки

| | О чём | Мини-игры | Босс |
|---|---|---|---|
| **4. Пропал Дед Мороз** | Оливье готов, шампанское потеет, а Деда нет. Ищем до полуночи | скакалка из гирлянды, снежный ком, спящий медведь, подарки с неба, каток | Снежная баба |
| **5. Корпоратив** | Начальник не отпускает с работы до боя курантов | стулья, горячая хлопушка, официант с холодцом, танцпол, нарезка оливье | Начальник |
| **6. Дед Мороз против Санты** | Две команды, один мешок подарков | перетяни мешок, снежки без правил, мандарины из рогатки, сани, ком в чужую крепость | Мега-коза |
| **7. Первое января** | Проснулись. Что вчера было, не помнит никто | за рассолом, заткни будильник, гость в коридоре, пол – оливье, кто моет посуду | Холодильник |

Между играми в каждой части:

- **Вопросы:** мемы, кино из эмодзи, «правда или пиздёж», угадай мелодию, угадай число, чья это рожа, кто из вас.
- **Фразы и рисунки:** продолжи фразу, словесные дуэли, подпиши картинку, испорченный телефон, фоторобот. Ответы читает голос.
- **«Уломай».** Каждый пишет одну фразу, вахтёрша слушает и отвечает вслух. Кто врал душевнее, тот победил.
- **«Автосалон».** Каждый рисует кузов и одно колесо, потом все едут на этом гонку. Круглое катится ровно, квадратное скачет.
- **«Кто тут Гринч?»** Один из вас в темноте замораживает остальных. Видно только глаза. Включили свет – спорьте и голосуйте.
- **«Удивительное рядом».** Зверь, которого не было, и диктор старой кинохроники, который знает о нём всё.
- **Награды** в конце: каждому свой титул за то, что он натворил.
- **Сцена после титров.** Лицо чемпиона натягивают на звезду, второго – на снеговика, третьего – на козу. Последний жарится на вертеле, остальные смотрят. Так двор и выглядит до следующей партии.

Часть идёт 40–50 минут. Игру можно поставить на паузу и продолжить в другой день. Первые три части и прежняя сюжетная версия лежат в [`archive/`](archive).

## Запуск

Нужен Mac или компьютер с Windows и видеокартой, [Chrome](https://www.google.com/chrome/) и телевизор: кабелем HDMI или Android TV / Chromecast по Wi-Fi. Телефоны – в той же сети Wi-Fi.

```
git clone https://github.com/qio3/zames.git && cd zames
bash setup.sh                                            # Mac
powershell -ExecutionPolicy Bypass -File setup.ps1       # Windows
```

Установка ставит недостающее. При каждом запуске игра сама забирает обновления из этого репозитория. Что готово, а чего нет, покажет `node core/doctor.js`.

```
node core/start.js 4          # на весь экран телевизора по HDMI
node core/start.js 4 --tv     # на Android TV или Chromecast по Wi-Fi, телевизор найдётся сам
node core/start.js 4 --window # в обычном окне
```

Число – номер части, её можно сменить и в лобби. То же двойным щелчком: `Играть.command` на Mac, `Играть.cmd` на Windows. Ведущий – тот, кто зашёл первым: у него пауза, пропуск и выбор раунда. Игра сохраняется сама. Остановить – Ctrl+C.

Если поручаете запуск агенту, дайте ему [AGENTS.md](AGENTS.md): там же ответы, что делать, когда нет звука или телефоны не заходят.

### Голос, песни, модель

- **Озвучка ведущего** уже лежит в репозитории. Английский текст идёт субтитрами, с `--en` у установки ведущий говорит и по-английски.
- **Голос.** Вопросы, факты и задания озвучены заранее и лежат в репозитории. Фразы игроков читает `core/ttsd.py`: местный нейроголос [Silero](https://github.com/snakers4/silero-models) или [Piper](https://github.com/OHF-Voice/piper1-gpl), интернет ему не нужен. Он ставится сам при первом запуске. Пока его нет, читает интернет-голос Microsoft Edge, и фразы уходят туда.
- **Песен и звуков в открытом виде нет**, права на них у авторов. Список треков каждой части лежит в `parts/N/songs.json`: положите свои файлы в `parts/N/music/<id>.mp3`. Без файлов играет простая встроенная музыка. Команда `node core/songs.js get` ставит личный архив автора, он под паролем.
- **Подколы, награды и «Уломай»** работают через [DeepSeek](https://platform.deepseek.com). Ключ игра спросит при первом запуске, он хранится только на этом компьютере. С ключом имена и фразы игроков уходят в DeepSeek, без него ведущий говорит заготовками, а вместо «Уломай» идёт «Продолжи фразу». Без интернета их может заменить местная модель: `bash setup.sh --local-llm`.
- **На другой компьютер** песни, озвучку и сохранения переносит `node core/pack.js --share`.

### In English

One TV, 3–8 phones, no apps to install. The host speaks Russian with English subtitles; a player who picks English gets an English phone screen, and answers are read aloud in both languages.

```
git clone https://github.com/qio3/zames.git && cd zames
bash setup.sh                  # Mac; on Windows: powershell -ExecutionPolicy Bypass -File setup.ps1
node core/start.js 4           # full screen on the TV over HDMI, parts 4–7
node core/start.js 4 --tv      # Android TV or Chromecast over Wi-Fi
```

On first start the game asks for a [DeepSeek](https://platform.deepseek.com) API key for jokes about the players, awards and the voice round. Press Enter to play without it. With a key, names and phrases of the players are sent to DeepSeek. Phrases read aloud go to the Microsoft Edge online voice with or without a key.

Players: connect to the same Wi-Fi, scan the code on the TV, choose English, take a silly selfie, press the button. The first one in is the host and starts the game. Something is wrong? See the English part of [AGENTS.md](AGENTS.md).

## Сделать свою часть

Скопируйте `parts/0` и прочитайте [docs/PART.md](docs/PART.md). Движок даёт пульты, двадцать готовых раундов ([docs/PARTY.md](docs/PARTY.md)), 3D-сцену, катсцены и ботов для проверки. Роли, предатели и ветки сюжета тоже есть, они описаны в [docs/STORY.md](docs/STORY.md).

```
PART=0 N=7 bash test/run.sh 2201 0 a 60
```

## Из чего сделано

Node.js, [three.js](https://threejs.org), WebSocket, WebRTC. Шрифт [Unbounded](https://fonts.google.com/specimen/Unbounded) (лицензия OFL). Юмор взрослый, местами с крепким словом.
