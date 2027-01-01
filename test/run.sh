#!/bin/bash
# Прогон части с ботами: PART=4 test/run.sh <порт> <с раунда> <метка> <сек> [скорость ожиданий] [1 = только этот раунд]
# Окружение: NOMIX=0 (с раундами абсурда, номера сдвинутся), N=7 ботов (плюс «человек»), SKIP=1, TESTROLE=1, DBG=<сек> (звать dbg() игры), RAF=33 (мс на кадр, бережёт видеокарту), SAVEF=<файл сохранения>
cd "$(dirname "$0")/.."; mkdir -p live; PY=core/venv/bin/python3; [ -x $PY ] && $PY -c "import playwright" 2>/dev/null || PY=$(command -v python || command -v python3); O=test/out/p${PART:-0}/$3-$(date +%H%M%S); mkdir -p $O; echo "$O" > test/out/p${PART:-0}/$3.last; export TTS=${TTS:-http://127.0.0.1:2032}
# очередь: не больше трёх прогонов сразу, чтобы не душить видеокарту
SLOT=""; while [ -z "$SLOT" ]; do for i in ${SLOTS:-1 2 3}; do if mkdir "live/slot$i" 2>/dev/null; then SLOT="live/slot$i"; break; fi; if [ -n "$(find "live/slot$i" -maxdepth 0 -mmin +6 2>/dev/null)" ]; then rmdir "live/slot$i" 2>/dev/null; fi; done; [ -z "$SLOT" ] && sleep 2; done; trap 'rmdir "$SLOT" 2>/dev/null' EXIT
PORT=$1 NOTREE=1 NOMIX=${NOMIX:-1} FAST=${5:-1.5} SAVE=${SAVEF:-$O/$3-save.json} SAGA=${SAGAF:-$O/$3-saga.json} node core/server.js > $O/$3-srv.log 2>&1 & S=$!
sleep .8; PYTHONIOENCODING=utf-8 $PY test/shots.py $1 $4 $3 $O > $O/$3-shots.log 2>&1 & P=$!; sleep 1.5; node test/bots.js $1 ${N:-7} $2 $6 > $O/$3-bots.log 2>&1 & B=$!; wait $P; kill $S $B 2>/dev/null; cat $O/$3-shots.log; grep -v '^Замес' $O/$3-srv.log | head -20
