# Voz del vídeo con la voz REAL del propio Franco en las diez escenas (guion v5: «Reparto: qué se graba a cámara y qué no»).
# Cada fila de la tabla de la tarjeta nyje7q trae su grabación en la columna «adjuntos» (rutas desde CEREBRO\Diseno):
#  - .mp4 = toma a CÁMARA (escenas 1, 4 y 8): el vídeo va sin sonido a remotion\public\camara\escena-NN.mp4 y el sonido
#    limpio a remotion\public\voz\escena-NN.mp3, los dos cortados igual.
#  - .wav/.mp3 = voz EN OFF grabada con el mismo micro: solo remotion\public\voz\escena-NN.mp3.
#  - sin adjunto: respaldo con la voz clonada de ..\voz-originales\escena-NN.mp3 (ElevenLabs, v4).
# Corte (tarjeta «Ritmo»): el aire se mide con silencedetect y se deja ANTES s antes de la primera palabra (0,1 s en la
# escena 1: la voz arranca en 0,1 s) y DESPUES s tras la última. Mismo perfil a todas (reducción de ruido, paso alto,
# compresión suave, −16 LUFS). Tiempos de cada palabra (subtítulos) con faster-whisper, alineados con DICHO (lo que se dijo
# de verdad, corregido a mano: whisper oye «Ethicron» por «Edge y Chrome» o «Gizcub» por «GitHub»).
# Escribe en remotion\src\guion.json, por escena: origen, vozSeg, dicho, palabras [{t, d, w}] y, en las de cámara,
# camara y camSeg.
#   uv run --with faster-whisper python voz-franco.py [escena…]       (sin números: todas)
import difflib, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np

V = Path(__file__).resolve().parent.parent
GUION = V / 'remotion' / 'src' / 'guion.json'
PUB = V / 'remotion' / 'public'
ORIG = V / 'voz-originales'
DISENO = V.parent.parent / 'CEREBRO' / 'Diseno'
FFBIN = Path(os.environ['LOCALAPPDATA']) / 'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin'
FF = str(FFBIN / 'ffmpeg.exe') if (FFBIN / 'ffmpeg.exe').exists() else 'ffmpeg'
FFPROBE = str(FFBIN / 'ffprobe.exe') if (FFBIN / 'ffprobe.exe').exists() else 'ffprobe'

# Lo que se dijo en cada grabación (transcrito con faster-whisper y corregido a mano). En 1, 4 y 8 no es la columna «voz»
# de la tabla (las tomas a cámara se improvisaron) y en 6, 7 y 10 hay cambios; la regla es usar el material grabado.
DICHO = {
    1: '¿Alguna vez usaste MiniLyrics, esa aplicación que se usaba con Winamp para poder ver la letra de las canciones mientras se reproducían?',
    2: 'MiniLyrics lo hacía con Winamp. Hoy escucho música en YouTube y nada lo hace.',
    3: 'Las que hay te abren otra ventana. Yo solo quería las letras.',
    4: 'Bueno, así que gracias al poder de la IA hice loveLyrics, un complemento para Edge y Chrome que hace exactamente lo que hacía MiniLyrics.',
    5: 'Pones una canción y te saca el título, el artista y la letra, sin buscar nada.',
    6: 'Puedes minimizar el navegador y ponerte a hacer otra cosa, y las letras siguen ahí.',
    7: 'También la puedes arrastrar a una esquina, al centro, donde quieras, o pasarla a otra pantalla si es que tienes.',
    8: 'Solo me demoré unas 4 horas, y la mayoría fue solo ajustando lo que no me gustaba. En plata solo me salió mi suscripción a Claude, así que básicamente no me salió nada.',
    9: 'Reconoce la canción, te muestra la letra y se queda encima. Eso es todo.',
    10: 'Ya lo puedes descargar desde mi repositorio en GitHub. Soy Franco Díaz, el EU Maker. Si te gustó, siempre puedes invitarme un café.',
}
ANTES, DESPUES = 0.15, 0.25    # aire antes de la primera palabra y después de la última (s); «Ritmo»: máx. 0,2 y 0,3
ANTES_1 = 0.1                  # escena 1: la voz arranca en 0,1 s

LIMPIA = 'afftdn=nf=-25,highpass=f=80,lowpass=f=14000,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2'
NORMA = 'loudnorm=I=-16:TP=-1.5:LRA=7'

def dur(f):
    return float(subprocess.check_output([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)]))

def pcm(f, ini=0.0, t=None):
    a = [FF, '-v', 'error', '-ss', f'{ini:.3f}'] + (['-t', f'{t:.3f}'] if t else []) + ['-i', str(f), '-ac', '1', '-ar', '16000', '-f', 's16le', '-']
    return np.frombuffer(subprocess.check_output(a), dtype=np.int16).astype(np.float32) / 32768

_modelo = None
def palabras_whisper(audio):
    global _modelo
    if _modelo is None:
        from faster_whisper import WhisperModel
        _modelo = WhisperModel('small', device='cpu', compute_type='int8')
    segs, _ = _modelo.transcribe(audio, language='es', word_timestamps=True)
    return [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]

norm = lambda w: re.sub(r'[^\wáéíóúñü]', '', w.lower())

def alinea(texto, oidas):
    """Reparte los tiempos de las palabras oídas por whisper entre las palabras del texto bueno."""
    buenas = texto.split()
    a, b = [norm(w) for w in buenas], [norm(w[2]) for w in oidas]
    res = [None] * len(buenas)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == 'equal':
            for k in range(i2 - i1): res[i1 + k] = (oidas[j1 + k][0], oidas[j1 + k][1])
        elif op == 'replace':
            t0, t1 = oidas[j1][0], oidas[j2 - 1][1]
            pesos = [len(buenas[k]) + 1 for k in range(i1, i2)]
            tot, acc = sum(pesos), t0
            for k, p in zip(range(i1, i2), pesos):
                d = (t1 - t0) * p / tot; res[k] = (acc, acc + d); acc += d
    # palabras sin pareja (whisper no las oyó): entre la anterior y la siguiente
    for k in range(len(res)):
        if res[k] is None:
            prev = next((res[i][1] for i in range(k - 1, -1, -1) if res[i]), 0.0)
            sig = next((res[i][0] for i in range(k + 1, len(res)) if res[i]), prev + 0.25)
            res[k] = (prev, max(prev + 0.05, min(sig, prev + 0.3)))
    return [{'t': round(t, 3), 'd': round(max(0.05, e - t), 3), 'w': w} for (t, e), w in zip(res, buenas)]

def adjunto(e):
    a = (e.get('adjuntos') or '').strip().splitlines()
    return DISENO / a[0].strip() if a and a[0].strip() else None

def limites(f):
    """Primer y último instante con voz (silencedetect a −40 dB)."""
    total = dur(f)
    log = subprocess.run([FF, '-hide_banner', '-i', str(f), '-af', 'silencedetect=noise=-40dB:d=0.12', '-f', 'null', '-'],
                         capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    ini_s = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]
    fin_s = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    habla0 = fin_s[0] if ini_s and ini_s[0] < 0.05 and fin_s else 0.0
    habla1 = ini_s[-1] if ini_s and ini_s[-1] > habla0 and (len(fin_s) < len(ini_s) or fin_s[-1] > total - 0.05) else total
    return habla0, habla1, total

def corta(e, f):
    n = e['escena']
    h0, h1, total = limites(f)
    ini = max(0.0, h0 - (ANTES_1 if n == 1 else ANTES))
    sale = min(total, h1 + DESPUES) - ini
    mp3 = PUB / 'voz' / f'escena-{n:02d}.mp3'
    subprocess.check_call([FF, '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-t', f'{sale:.3f}', '-i', str(f), '-vn',
        '-af', f'{LIMPIA},{NORMA},afade=t=in:d=0.03,afade=t=out:st={max(0, sale - 0.12):.3f}:d=0.12', '-ar', '44100', '-b:a', '192k', str(mp3)])
    oidas = palabras_whisper(pcm(mp3))
    e.update(vozSeg=round(dur(mp3), 3), dicho=DICHO[n], palabras=alinea(DICHO[n], oidas))
    return ini, sale, total, oidas

def camara(e, toma):
    n = e['escena']
    ini, sale, total, oidas = corta(e, toma)
    largo = min(total - ini, sale + 0.8)   # el vídeo un poco más largo que la voz (la escena dura voz + 0,25 s)
    (PUB / 'camara').mkdir(parents=True, exist_ok=True)
    subprocess.check_call([FF, '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-t', f'{largo:.3f}', '-i', str(toma), '-an',
                           '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30',
                           str(PUB / 'camara' / f'escena-{n:02d}.mp4')])
    e.update(origen='real (cámara)', camara=f'camara/escena-{n:02d}.mp4', camSeg=round(largo, 3))
    print(f'{n:02d}\tcámara\t{toma.name} {ini:.2f}-{ini + sale:.2f} s\tvoz {sale:.2f} s\t{" ".join(w for _, _, w in oidas)}')

def real_off(e, f):
    n = e['escena']
    ini, sale, _, oidas = corta(e, f)
    for k in ('camara', 'camSeg'): e.pop(k, None)
    e.update(origen='real (off)')
    print(f'{n:02d}\toff\t{f.name} {ini:.2f}-{ini + sale:.2f} s\tvoz {sale:.2f} s\t{" ".join(w for _, _, w in oidas)}')

def clonada(e):
    n = e['escena']; orig = ORIG / f'escena-{n:02d}.mp3'
    if not orig.exists(): raise SystemExit(f'Escena {n}: sin grabación en «adjuntos» ni {orig}')
    mp3 = PUB / 'voz' / f'escena-{n:02d}.mp3'
    subprocess.check_call([FF, '-v', 'error', '-y', '-i', str(orig), '-af', f'{LIMPIA},{NORMA}', '-ar', '44100', '-b:a', '192k', str(mp3)])
    for k in ('camara', 'camSeg', 'dicho'): e.pop(k, None)
    e.update(origen='eleven:Franco', vozSeg=round(dur(mp3), 3), palabras=alinea(e['voz'], palabras_whisper(pcm(mp3))))
    print(f'{n:02d}\tclonada\t{e["vozSeg"]:.2f} s')

sys.stdout.reconfigure(encoding='utf-8')
g = json.loads(GUION.read_text(encoding='utf-8'))
pedidas = {int(a) for a in sys.argv[1:]}
(PUB / 'voz').mkdir(parents=True, exist_ok=True)
for e in g['escenas']:
    if pedidas and e['escena'] not in pedidas: continue
    f = adjunto(e)
    if f and f.suffix.lower() == '.mp4': camara(e, f)
    elif f: real_off(e, f)
    else: clonada(e)
g['voz'] = {'motor': 'voz real de Franco (micro de pedestal USB): tomas a cámara y grabaciones en off de la columna «adjuntos»'}
GUION.write_text(json.dumps(g, ensure_ascii=False, indent=2), encoding='utf-8')
