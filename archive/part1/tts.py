# голос Деда Мороза для вопросов: python tts.py
import asyncio,json,os,edge_tts,re
T={}
g=lambda f:json.load(open('data/'+f,encoding='utf-8')) if os.path.exists('data/'+f) else []
for i,q in enumerate(g('memes.json')): T[f'memes_{i}']=q['q']
for i,q in enumerate(g('quiz.json')): T[f'quiz_{i}']=q['q']
for i,q in enumerate(g('number.json')): T[f'number_{i}']=q['q']
for i,q in enumerate(g('who.json')): T[f'who_{i}']=q
for i,q in enumerate(g('jokes.json')): T[f'joke_{i}']=q.replace('…','...')
for i,q in enumerate(g('calls.json')): T[f'call_{i}']='Алло! Это Дед Мороз. Есть дело. '+q
T.update({'title_tree':'Битва за ёлку! Настоящую, блядь, ёлку! Смотрите на неё и жмите!','title_bomb':'Горячая коза! Перекинь другому, пока не ебануло!','title_call':'Тихо, блядь! Кому-то сейчас позвонит Дед Мороз.','call_ok':'Охуенно! Подарок будет. Может быть.','call_no':'Слабовато. Уголь тоже подарок.','pause':'Пауза. Наливайте, я подожду.','back':'Ну что, продолжаем позориться?','title_race':'Кто первый до оливье! Шевелите, блядь, ногами, салат стынет!','title_sumo':'Ледяное побоище! Дружба дружбой, а льдина, сука, одна.','title_red':'Дед Мороз смотрит! Дёрнешься - пиздец тебе.','title_snow':'Снежная бойня! Ебашьте как в детстве, только метко.','title_rain':'Мандариновый дождь! Мандарины ловим. Петарды, блядь, не ловим!','title_gifts':'Коза и подарки! Коза бодает богатых. Социальная, сука, справедливость.','title_quizmemes':'Мемный экзамен! Проверим, кто весь год нихуя не делал и сидел в телефоне.','title_quizquiz':'Новогодний квиз! Наконец-то пригодится ваше высшее, мать его, образование.','title_melody':'Угадай мелодию! Подпевать можно, подсказывать нельзя.','title_who':'Кто из нас! Голосуем честно, обижаемся, блядь, завтра.','title_caption':'Подпиши мем! Чем стыднее, тем смешнее.','title_joke':'Добей фразу! Сейчас узнаем, кто тут совсем ебанутый.','title_number':'Плюс минус лапоть! Угадайте число. Ну хоть примерно, ёпта.',
'hello':'Хо-хо-хо! Доставайте телефоны, сканируйте код на экране. Кто последний, тот моет посуду!','podium':'Внимание, блядь, внимание! Чемпион этого года определён! Остальным тоже спасибо, вы создавали массовку.','scores_0':'Посмотрим, кто сегодня тащит, а кто нихуя.','scores_1':'Таблица позора и славы!','scores_2':'Кто внизу, тот режет колбасу.','scores_3':'Лидер, не расслабляй булки. Коза уже выехала.','none_0':'Ни одного верного ответа. Пиздец, горжусь вами.','none_1':'Никто не угадал. Поколение потеряно.','all_0':'Охуеть! Все угадали! Подозрительно.','joined_0':'О, ещё один!','joined_1':'Заходи, не стесняйся!','joined_2':'Ну и лицо! Красота!','hack_1':'Ме-е-е! Это коза. Ваш телевизор захвачен. Не дёргайтесь, сучки.','hack_2':'Лидер слишком, сука, богатый. Забираю очки и отдаю бедным. Чао!','show_1':'А теперь... насладимся новогодней атмосферой.','show_2':'Выключите свет.','vote':'А теперь голосуем за самое смешное!','newyear':'С Новым годом, дорогие друзья! С новым, блядь, счастьем! Ура!'})
import sys
FORCE=set(sys.argv[1:])
async def one(k,t,s):
    f=f'voice/{k}.mp3'
    if os.path.exists(f) and os.path.getsize(f)>2000 and k not in FORCE: return
    async with s:
        for _ in range(8):
            try: await edge_tts.Communicate(t,*(('ru-RU-SvetlanaNeural',) if k.startswith('hack') else ('ru-RU-DmitryNeural',)),rate='+12%' if k.startswith('hack') else '-12%' if k.startswith('show') else '+6%',pitch='+55Hz' if k.startswith('hack') else '-22Hz').save(f+'.part'); assert os.path.getsize(f+'.part')>2000; os.replace(f+'.part',f); return
            except Exception as e: err=e; await asyncio.sleep(1.5)
        print('FAIL',k,str(err)[:40])
async def main():
    os.makedirs('voice',exist_ok=True); s=asyncio.Semaphore(3); await asyncio.gather(*(one(k,t,s) for k,t in T.items())); print('voices',len(os.listdir('voice')),'of',len(T))
asyncio.run(main())
