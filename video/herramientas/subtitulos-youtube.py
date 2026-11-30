import os, textwrap
# Subtítulos para YouTube (frases completas) en es, en, pt, fr, hi y zh-Hans → salidayoutubeloveLyrics.<idioma>.srt.
# Tiempos tomados de salidaloveLyrics-video.srt: si cambia el montaje, actualizar T (y las frases si cambia la voz).
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'salida', 'youtube')
os.makedirs(OUT, exist_ok=True)
# (inicio, fin) de cada frase, sacados de loveLyrics-video.srt (tiempos por palabra de la voz)
T = [(0.000, 6.267), (6.267, 7.977), (8.127, 10.300), (10.300, 12.350), (12.520, 13.830),
     (13.833, 17.350), (17.350, 20.403), (21.133, 25.200), (25.200, 28.833), (28.833, 34.063),
     (34.167, 38.497), (38.827, 42.833), (42.833, 46.163), (46.273, 46.867), (46.867, 49.317),
     (49.407, 51.057), (51.507, 54.137)]
# «|» parte una frase larga en dos subtítulos (tiempo repartido por caracteres)
L = {
'es': ["¿Alguna vez usaste MiniLyrics, esa aplicación que se usaba con Winamp|para poder ver la letra de las canciones mientras se reproducían?",
 "MiniLyrics lo hacía con Winamp.", "Hoy escucho música en YouTube y nada lo hace.", "Las que hay te abren otra ventana.",
 "Yo solo quería las letras.", "Bueno, así que gracias al poder de la IA hice loveLyrics,",
 "un complemento para Edge y Chrome que hace exactamente lo que hacía MiniLyrics.",
 "Pones una canción y te saca el título, el artista y la letra, sin buscar nada.",
 "Puedes minimizar el navegador y ponerte a hacer otra cosa, y las letras siguen ahí.",
 "También la puedes arrastrar a una esquina, al centro, donde quieras,|o pasarla a otra pantalla si es que tienes.",
 "Solo me demoré unas 4 horas,|y la mayoría fue solo ajustando lo que no me gustaba.",
 "En plata solo me salió mi suscripción a Claude,|así que básicamente no me salió nada.",
 "Reconoce la canción, te muestra la letra y se queda encima.", "Eso es todo.",
 "Ya lo puedes descargar desde mi repositorio en GitHub.", "Soy Franco Díaz, el EU Maker.",
 "Si te gustó, siempre puedes invitarme un café."],
'en': ["Have you ever used MiniLyrics, that app people used with Winamp|to see the lyrics of songs while they played?",
 "MiniLyrics did it with Winamp.", "Today I listen to music on YouTube and nothing does it.", "The ones out there open another window.",
 "I just wanted the lyrics.", "So, thanks to the power of AI, I made loveLyrics,",
 "an extension for Edge and Chrome that does exactly what MiniLyrics did.",
 "You play a song and it shows you the title, the artist and the lyrics, without searching for anything.",
 "You can minimize the browser and do something else, and the lyrics stay right there.",
 "You can also drag them to a corner, to the center, wherever you want,|or move them to another screen if you have one.",
 "It only took me about 4 hours,|and most of it was just tweaking what I didn't like.",
 "Money-wise, it only cost me my Claude subscription,|so basically it cost me nothing.",
 "It recognizes the song, shows you the lyrics and stays on top.", "That's it.",
 "You can download it now from my GitHub repository.", "I'm Franco Díaz, the EU Maker.",
 "If you liked it, you can always buy me a coffee."],
'pt': ["Você já usou o MiniLyrics, aquele aplicativo que se usava com o Winamp|para ver a letra das músicas enquanto tocavam?",
 "O MiniLyrics fazia isso com o Winamp.", "Hoje eu ouço música no YouTube e nada faz isso.", "Os que existem abrem outra janela.",
 "Eu só queria as letras.", "Então, graças ao poder da IA, eu fiz o loveLyrics,",
 "uma extensão para Edge e Chrome que faz exatamente o que o MiniLyrics fazia.",
 "Você coloca uma música e ele mostra o título, o artista e a letra, sem procurar nada.",
 "Você pode minimizar o navegador e fazer outra coisa, e as letras continuam ali.",
 "Você também pode arrastá-las para um canto, para o centro, onde quiser,|ou passá-las para outra tela, se tiver.",
 "Levei só umas 4 horas,|e a maior parte foi só ajustando o que eu não gostava.",
 "Em dinheiro, só me custou a minha assinatura do Claude,|então basicamente não me custou nada.",
 "Ele reconhece a música, mostra a letra e fica por cima.", "É isso.",
 "Você já pode baixar no meu repositório no GitHub.", "Eu sou Franco Díaz, o EU Maker.",
 "Se gostou, você sempre pode me pagar um café."],
'fr': ["Tu as déjà utilisé MiniLyrics, cette appli qu'on utilisait avec Winamp|pour voir les paroles des chansons pendant leur lecture\u00a0?",
 "MiniLyrics le faisait avec Winamp.", "Aujourd'hui, j'écoute de la musique sur YouTube et rien ne le fait.",
 "Ceux qui existent t'ouvrent une autre fenêtre.", "Je voulais juste les paroles.",
 "Alors, grâce à la puissance de l'IA, j'ai créé loveLyrics,",
 "une extension pour Edge et Chrome qui fait exactement ce que faisait MiniLyrics.",
 "Tu lances une chanson et il t'affiche le titre, l'artiste et les paroles, sans rien chercher.",
 "Tu peux réduire le navigateur et faire autre chose, et les paroles restent là.",
 "Tu peux aussi les faire glisser dans un coin, au centre, où tu veux,|ou les passer sur un autre écran si tu en as un.",
 "Ça ne m'a pris qu'environ 4 heures,|et j'ai surtout ajusté ce qui ne me plaisait pas.",
 "Côté argent, ça m'a seulement coûté mon abonnement à Claude,|donc en gros, ça ne m'a rien coûté.",
 "Il reconnaît la chanson, t'affiche les paroles et reste au premier plan.", "C'est tout.",
 "Tu peux déjà le télécharger depuis mon dépôt GitHub.", "Je suis Franco Díaz, l'EU Maker.",
 "Si ça t'a plu, tu peux toujours m'offrir un café."],
'hi': ["क्या आपने कभी MiniLyrics इस्तेमाल किया है, वो ऐप जो Winamp के साथ|गानों के बजते समय उनके बोल देखने के लिए इस्तेमाल होता था?",
 "MiniLyrics ये काम Winamp के साथ करता था।", "आज मैं YouTube पर गाने सुनता हूँ और कोई भी ऐसा नहीं करता।",
 "जो मौजूद हैं, वो एक और विंडो खोल देते हैं।", "मुझे बस गानों के बोल चाहिए थे।",
 "तो, AI की ताकत की बदौलत मैंने loveLyrics बनाया,",
 "Edge और Chrome के लिए एक एक्सटेंशन, जो बिल्कुल वही करता है जो MiniLyrics करता था।",
 "आप कोई गाना चलाते हैं और ये बिना कुछ खोजे टाइटल, आर्टिस्ट और बोल दिखा देता है।",
 "आप ब्राउज़र को मिनिमाइज़ करके कुछ और कर सकते हैं, और बोल वहीं रहते हैं।",
 "आप इन्हें किसी कोने में, बीच में, जहाँ चाहें खींच सकते हैं,|या अगर आपके पास दूसरी स्क्रीन है तो वहाँ ले जा सकते हैं।",
 "मुझे सिर्फ़ करीब 4 घंटे लगे,|और ज़्यादातर समय बस वो चीज़ें ठीक करने में गया जो मुझे पसंद नहीं थीं।",
 "पैसों की बात करें तो सिर्फ़ मेरा Claude सब्सक्रिप्शन लगा,|यानी असल में कुछ भी खर्च नहीं हुआ।",
 "ये गाना पहचानता है, बोल दिखाता है और सबसे ऊपर रहता है।", "बस इतना ही।",
 "आप इसे अभी मेरी GitHub रिपॉज़िटरी से डाउनलोड कर सकते हैं।", "मैं Franco Díaz हूँ, EU Maker।",
 "अगर आपको पसंद आया, तो आप कभी भी मुझे एक कॉफ़ी पिला सकते हैं।"],
'zh-Hans': ["你用过 MiniLyrics 吗？就是以前配合 Winamp 使用的那个软件，|能在播放歌曲时看到歌词。",
 "MiniLyrics 以前是配合 Winamp 用的。", "现在我在 YouTube 上听音乐，却没有任何工具能做到。",
 "现有的工具都会再打开一个窗口。", "我只想要歌词而已。", "所以，借助 AI 的力量，我做了 loveLyrics，",
 "一个适用于 Edge 和 Chrome 的扩展，功能和当年的 MiniLyrics 一模一样。",
 "播放一首歌，它就会显示歌名、歌手和歌词，什么都不用搜。",
 "你可以把浏览器最小化去做别的事，歌词依然在那里。",
 "你还可以把它拖到角落、中间，任何你想要的位置，|如果有第二块屏幕，也可以移过去。",
 "我只花了大约 4 个小时，|大部分时间只是在调整我不满意的地方。",
 "花钱方面，只有我的 Claude 订阅费，|所以基本上没花什么钱。",
 "它能识别歌曲、显示歌词，并始终置顶。", "就这些。",
 "现在就可以从我的 GitHub 仓库下载。", "我是 Franco Díaz，EU Maker。",
 "如果你喜欢，随时可以请我喝杯咖啡。"],
}
def ts(s):
    ms = round(s * 1000); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
def envolver(t, lang):
    if lang == 'zh-Hans':
        if len(t) <= 22: return t
        cortes = [i + 1 for i, c in enumerate(t[:-1]) if c in '，？、']
        k = min(cortes, key=lambda i: abs(i - len(t) / 2)) if cortes else len(t) // 2
        return t[:k] + '\n' + t[k:].lstrip()
    return '\n'.join(textwrap.wrap(t, 44, break_long_words=False))
for lang, frases in L.items():
    assert len(frases) == len(T), lang
    cues = []
    for (a, b), f in zip(T, frases):
        partes = f.split('|'); tot = sum(len(p) for p in partes); t = a
        for i, p in enumerate(partes):
            fin = b if i == len(partes) - 1 else t + (b - a) * len(p) / tot
            cues.append((t, fin, p.strip())); t = fin
    srt = ''.join(f'{i}\n{ts(a)} --> {ts(b)}\n{envolver(p, lang)}\n\n' for i, (a, b, p) in enumerate(cues, 1))
    open(os.path.join(OUT, f'loveLyrics.{lang}.srt'), 'w', encoding='utf-8', newline='\n').write(srt)
    largo = max(len(l) for _, _, p in cues for l in envolver(p, lang).split('\n'))
    print(lang, len(cues), 'subtítulos, línea más larga', largo)
