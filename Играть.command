#!/bin/bash
# Двойной щелчок запускает игру: на телевизоре по Wi-Fi, если он выбран в config.json, иначе на экране по HDMI
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if command -v node >/dev/null; then node core/start.js --auto "$@"; else echo "Игра ещё не установлена. Выполните в этой папке: bash setup.sh"; fi
echo; read -r -p "Нажмите Enter, чтобы закрыть окно "
