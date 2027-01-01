# Замес: памятка для агента

Домашняя игра: один экран (телевизор), 3–8 телефонов как пульты. Сервер на Node.js, сцена рисуется в Chrome на этом компьютере. Телефоны заходят по адресу `http://<адрес компьютера>:2027`, ставить на них ничего не нужно.

Ниже всё для Mac. На Windows то же самое, только вместо `bash setup.sh` – `powershell -ExecutionPolicy Bypass -File setup.ps1`.

## Поставить

```
bash setup.sh
```

Ставит недостающее без sudo: Node.js, ffmpeg, Python, библиотеки и озвучку частей 4–7. Идёт 5–15 минут, нужен интернет. Можно запускать повторно: готовое пропускает, недостающее доделывает. `--no-voice` – без озвучки, `--en` – диктор ещё и по-английски.

Человек нужен только здесь:

- **Нет Homebrew** – скрипт напечатает команду. Она спрашивает пароль от Mac, её выполняет человек.
- **Нет Chrome** – `brew install --cask google-chrome` или [google.com/chrome](https://www.google.com/chrome/).

## Ключ DeepSeek

Герои игры отвечают живыми фразами через DeepSeek. Ключ вставляет человек, один раз: в терминале при первом запуске, игра спросит сама, или в браузере этого компьютера на странице `http://127.0.0.1:2027/key`, когда игра запущена. Без ключа играть можно, герои отвечают заготовками.

Агенту: ключ не вводить, не просить прислать его в чат и не читать файл `live/deepseek.key`. Попросите человека вставить ключ самому. Есть он или нет, покажет `node core/doctor.js`.

Людям: с ключом имена и фразы игроков уходят в DeepSeek, без ключа – нет. Фразы, которые игра читает вслух, в любом случае озвучивает интернет-голос Microsoft Edge.

Запасной вариант без интернета: `bash setup.sh --local-llm` ставит Ollama и модель на 4–10 ГБ. Она работает, только когда ключа нет.

## Перенести песни, звуки и снимки

В репозитории их нет, и это нормально: без них играет простая музыка, идут субтитры. Если архив есть на другом компьютере, там:

```
node core/pack.js --share
```

Команда напечатает строку `node core/unpack.js http://…`, её выполнить здесь, до первого запуска игры. Можно и файлом с флешки: `node core/unpack.js <путь к zames-archive.tar>`. Сохранения, которые здесь новее, остаются, `--force` заменяет и их.

## Проверить

```
node core/doctor.js          # --json для разбора программой
node core/doctor.js --tv     # ещё и поискать телевизор в сети
```

✗ – играть нельзя, ! – можно, но чего-то не будет. К каждому пункту написано, чем исправить. Код выхода 0 – можно играть.

Проверка целиком, без людей: сервер, сцена, боты вместо телефонов, голос, остановка. Сохранения не трогает, снимки экрана и журналы кладёт в `test/out/chain-*`:

```
node test/chain.js --window        # или --hdmi, или --tv
```

## Запустить

По HDMI (лучше всего: самая чёткая картинка и нет задержки):

1. Подключите телевизор кабелем, Mac – к зарядке, крышку не закрывайте.
2. `node core/start.js 4` – число от 4 до 7, номер части. Без числа – та, что была в прошлый раз.
3. Игра сама откроется на телевизоре во весь экран. Если телевизор подключили позже, она переедет на него.

По Wi-Fi, на Android TV или Chromecast:

1. Включите телевизор, он должен быть в той же сети.
2. `node core/start.js 4 --tv`. Телевизор найдётся сам и запомнится в `config.json`.
3. Телевизоров несколько: `core/venv/bin/python3 core/cast.py --list`, выбрать – `core/venv/bin/python3 core/cast.py --pick 2`.
4. Не Android TV: откройте в браузере телевизора `http://<адрес компьютера>:2027/tv`.

Остановить – Ctrl+C или `node core/start.js --stop`. Mac не уснёт, пока игра запущена. Сервер, голос и сцена поднимаются сами, если упали.

Игра должна жить дольше, чем ваша сессия. Поэтому запускайте её в «Терминале», а не у себя: `open Играть.command` (или двойной щелчок в Finder). Ему же не нужно разрешение на локальную сеть. `Играть.command` выбирает `--tv`, если телевизор уже записан в `config.json`, иначе HDMI.

Дальше всё делают телефоны. Кто зашёл первым, тот ведущий: он выбирает часть, начинает, ставит паузу и пропускает.

## Если что-то не так

Журналы: `live/server.log`, `live/stage.log`, `live/tts.log`.

| Что видно | Что делать |
|---|---|
| Звук идёт из Mac, а не из телевизора | «Системные настройки» → «Звук» → «Выход» → выбрать телевизор. У телевизора по HDMI громкость меняется его пультом |
| Игра открылась не на том экране | `"screen": "часть названия экрана"` в `config.json` |
| Телефон не открывает адрес | Тот же Wi-Fi, что у компьютера? На iPhone часто включена другая сеть или мобильный интернет, VPN тоже мешает. Гостевая сеть и «изоляция клиентов» в роутере не пускают устройства друг к другу: нужна обычная сеть |
| Телефоны не заходят, сеть та же | Брандмауэр: «Системные настройки» → «Сеть» → «Брандмауэр» → «Параметры», для `node` – «Разрешить входящие подключения». Если macOS спросила сама – «Разрешить» |
| В адресе для телефонов не та сеть | `"ip": "правильный адрес"` в `config.json`, список покажет `node core/doctor.js` |
| Телевизор не находится | Включён ли, в той же ли сети. Если macOS спрашивает, можно ли искать устройства в локальной сети, – «Разрешить». Программе, из которой запущена игра, нужен доступ: «Системные настройки» → «Конфиденциальность и безопасность» → «Локальная сеть». Из «Терминала» он не нужен |
| На телевизоре «Коза ищет сигнал…» | Страница открылась, а поток не дошёл: «Локальная сеть» (см. выше) или брандмауэр |
| Картинка по Wi-Fi рывками | Компьютер – кабелем к роутеру или Wi-Fi 5 ГГц, а лучше HDMI |
| Порт занят | `node core/start.js --stop`, потом ещё раз. Другая программа – поменять `"port"` в `config.json` |
| Ответы игроков не читаются вслух | Нужен интернет; без него читает системный голос. Русский голос: «Системные настройки» → «Универсальный доступ» → «Устный контент» → «Системный голос», скачать Milena |
| Герои отвечают заготовками | Нет ключа DeepSeek или интернета: `node core/doctor.js`, строка про ключ |

## Где что лежит

- Сохранения: `live/save-<часть>.json`, игроки: `live/people.json`, снимки: `live/faces`, рисунки: `live/art`, история всех частей: `live/saga.json`. Начать часть заново можно из лобби с телефона ведущего.
- Настройки: `config.json`, образец – `config.example.json`. Без файла всё работает.
- Как устроена часть: [docs/PART.md](docs/PART.md), сюжет и память между частями: [docs/STORY.md](docs/STORY.md).

## Чего не делать

- Репозиторий открытый. Не добавляйте в коммиты ключ DeepSeek, `config.json`, `live/`, `core/venv`, песни, звуки, озвучку, снимки и имена игроков. `.gitignore` их уже закрывает, не обходите его через `git add -f`.
- Архив `live/zames-archive.tar` никуда не загружайте: внутри снимки гостей.
- Перед вечеринкой не обновляйте код: проверьте накануне и оставьте как есть.

## In English

A party game: one TV, 3–8 phones as controllers. Players who do not speak Russian can join: they pick English on their phone.

```
bash setup.sh                 # install what is missing, no sudo, safe to repeat
node core/doctor.js           # what is ready and how to fix the rest (in Russian; use --json)
node core/start.js 4          # part 4–7, full screen on the HDMI TV
node core/start.js 4 --tv     # Android TV or Chromecast over Wi-Fi, found automatically
```

- Start it in Terminal so it outlives your session: `open Играть.command`. Stop with Ctrl+C or `node core/start.js --stop`.
- On first start the game asks a human for a DeepSeek API key, Enter skips it. Agents: never type the key, never ask for it in chat, never read `live/deepseek.key`. The key page is `http://127.0.0.1:2027/key`, on this computer only. With a key, names and phrases of the players are sent to DeepSeek, without it they are not. Phrases read aloud are always sent to the Microsoft Edge online voice.
- Players: join the same Wi-Fi as the computer, scan the code on the TV, choose English, take a selfie. Nothing to install.
- No sound on the TV: System Settings → Sound → Output → the TV. Phones cannot connect: same Wi-Fi, not a guest network, allow incoming connections for `node` in the firewall. TV not found: allow Local Network access for your terminal app.
- Never commit `config.json`, `live/`, music, voices or photos: the repository is public.
