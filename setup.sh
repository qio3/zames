#!/bin/bash
# Установка на Mac: bash setup.sh [--no-voice] [--en] [--parts "4 5"] [--local-llm [--model <имя>]]
# --local-llm – запасной вариант без интернета: Ollama и модель по объёму памяти (4–10 ГБ). Обычно герои отвечают через DeepSeek, ключ спросит игра
# --en – озвучить диктора и по-английски (вдвое дольше; без этого английский текст идёт субтитрами)
# Ставит недостающее без sudo: Node.js, ffmpeg, Python, библиотеки, озвучку частей.
# Запускать можно сколько угодно раз: готовое не трогает, недостающее доделывает.
cd "$(dirname "$0")" || exit 1
LLM=0; VOICE=1; LANGS=--ru; MODEL="${LLM_MODEL:-}"; PARTS=""; BAD=()
while [ $# -gt 0 ]; do
  case "$1" in
    --local-llm) LLM=1;; --no-voice) VOICE=0;; --en) LANGS="";; --model) MODEL="$2"; shift;; --parts) PARTS="$2"; shift;;
    *) echo "Не знаю параметра $1. Есть: --no-voice --en --parts \"4 5\" --local-llm --model <имя>"; exit 1;;
  esac; shift
done
[ "$(uname)" = Darwin ] || { echo "Это установка для Mac. На Windows: powershell -ExecutionPolicy Bypass -File setup.ps1"; exit 1; }

step() { printf '\n\033[1m%s\033[0m\n' "$1"; }
have() { command -v "$1" >/dev/null 2>&1; }
for d in /opt/homebrew/bin /usr/local/bin; do case ":$PATH:" in *":$d:"*) ;; *) [ -d "$d" ] && PATH="$PATH:$d";; esac; done; export PATH
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_ENV_HINTS=1 HOMEBREW_NO_INSTALL_CLEANUP=1

need_brew() { # $1 – что ставим
  have brew && return 0
  echo "Для $1 нужен Homebrew. Его установка спросит пароль от Mac, поэтому выполните её сами в «Терминале»:"
  echo; echo '  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'; echo
  echo "Потом снова: bash setup.sh"; exit 1
}
brew_get() { need_brew "$1"; brew install "$1" || { echo "Не поставилось: $1"; BAD+=("$1"); return 1; }; }

step "Node.js"
node_ok() { have node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; }
node_ok || { brew_get node; hash -r; have brew && PATH="$(brew --prefix)/opt/node/bin:$PATH"; }
node_ok || { echo "Без Node.js 20+ дальше нельзя."; exit 1; }
node -v

step "Библиотеки игры"
npm install --no-audit --no-fund || BAD+=("npm install")

step "ffmpeg"
have ffmpeg && have ffprobe || brew_get ffmpeg
have ffmpeg && ffmpeg -version | head -1

step "Python"
# подходит 3.11 и новее
py_ok() { [ -n "$1" ] && "$1" -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; }
find_py() { local p; for p in python3.13 python3.12 python3.14 python3.11 python3; do p="$(command -v $p)"; [ "$p" = /usr/bin/python3 ] && ! xcode-select -p >/dev/null 2>&1 && continue; py_ok "$p" && { echo "$p"; return; }; done; }
if ! py_ok core/venv/bin/python3; then
  PY="$(find_py)"; [ -n "$PY" ] || { brew_get python@3.13; hash -r; PY="$(find_py)"; }
  [ -n "$PY" ] && "$PY" -m venv --clear core/venv
fi
if py_ok core/venv/bin/python3; then
  core/venv/bin/python3 -V
  core/venv/bin/python3 -m pip install -q --disable-pip-version-check edge-tts aiohttp pychromecast || BAD+=("библиотеки Python")
else echo "Нет Python: не будет голоса и вывода на телевизор по Wi-Fi."; BAD+=("Python"); fi

step "Chrome"
CHROME="$(node -p 'require("./core/env.js").findChrome()||""')"
if [ -n "$CHROME" ]; then echo "$CHROME"; else echo "Chrome не найден. Поставьте с https://www.google.com/chrome/ или командой: brew install --cask google-chrome"; BAD+=("Chrome"); fi

if [ $VOICE = 1 ] && py_ok core/venv/bin/python3 && have ffmpeg; then
  step "Озвучка: по несколько минут на часть, нужен интернет"
  for n in ${PARTS:-$(ls parts | grep -vx 0)}; do core/venv/bin/python3 core/gen.py "$n" $LANGS || BAD+=("озвучка части $n"); done
fi

if [ $LLM = 1 ]; then
  step "Местная модель"
  ollama_bin() { node -p 'require("./core/env.js").findOllama()||""'; }
  OLLAMA="$(ollama_bin)"; [ -n "$OLLAMA" ] || { brew_get ollama; OLLAMA="$(ollama_bin)"; }
  if [ -n "$OLLAMA" ]; then
    [ -n "$MODEL" ] || MODEL="$(node -p 'require("./core/env.js").pickModel().model')"
    SIZE="$(LLM_MODEL="$MODEL" node -p 'require("./core/env.js").pickModel().size')"; FREE="$(df -g . | awk 'NR==2{print $4}')"
    up() { curl -fs -m 3 http://127.0.0.1:11434/api/version >/dev/null; }; OWN=""; mkdir -p live
    if ! up; then "$OLLAMA" serve >> live/ollama.log 2>&1 & OWN=$!; for _ in $(seq 40); do up && break; sleep .5; done; fi
    if "$OLLAMA" list 2>/dev/null | awk 'NR>1{print $1}' | grep -qxF "$MODEL"; then echo "$MODEL уже есть"
    elif [ "$FREE" -lt $((SIZE + 5)) ]; then echo "Для $MODEL нужно $SIZE ГБ и запас, свободно $FREE ГБ. Освободите место и запустите ещё раз."; BAD+=("модель $MODEL")
    else echo "Скачиваю $MODEL, около $SIZE ГБ"; if [ -t 1 ]; then "$OLLAMA" pull "$MODEL"; else "$OLLAMA" pull "$MODEL" > live/pull.log 2>&1; fi && echo "$MODEL готова" || { tail -c 300 live/pull.log 2>/dev/null; BAD+=("модель $MODEL"); }; fi
    [ -n "$OWN" ] && kill "$OWN" 2>/dev/null && wait "$OWN" 2>/dev/null
  fi
fi

step "Проверка"
node core/doctor.js; OK=$?
[ ${#BAD[@]} = 0 ] || { printf '\nНе получилось: '; printf '%s; ' "${BAD[@]}"; echo; echo "Запустите bash setup.sh ещё раз: готовое он пропустит."; exit 1; }
exit $OK
