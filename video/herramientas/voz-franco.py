# Voz del vídeo con la voz del propio Franco (guion v4: tarjeta «Reparto: qué se graba a cámara y qué no»):
#  - Escenas a CÁMARA (columna «adjuntos» de la tabla de la tarjeta nyje7q, p. ej. adjuntos/1.mp4, en CEREBRO\Diseno):
#    voz real. Se corta la toma desde la primera palabra hasta la última (+ aire), el vídeo va sin sonido a
#    remotion\public\camara\escena-NN.mp4 y el sonido limpio a remotion\public\voz\escena-NN.mp3.
#  - Escenas en OFF: voz clonada «Franco» de ElevenLabs, generada una vez (MCP de ElevenLabs, eleven_multilingual_v2) y
#    guardada en video\voz-originales\escena-NN.mp3; aquí solo se procesa → remotion\public\voz\escena-NN.mp3.
# Las dos pasan por el mismo perfil (paso alto, compresión suave, −16 LUFS) para que el salto de timbre se note menos.
# Tiempos de cada palabra (subtítulos) con faster-whisper, alineados con el texto bueno (la columna «voz» en las escenas
# en off; lo que se dijo de verdad, DICHO, en las de cámara: whisper oye «Ethicron» por «Edge y Chrome»).
# Escribe en remotion\src\guion.json, por escena: origen, vozSeg, palabras [{t, d, w}] y, en las de cámara, camara,
# camSeg y dicho.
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
VOZ_ID = '2bdqNezuQZs1QUKDc7EK'   # voz clonada «Franco» (ElevenLabs, categoría cloned, es-chilean)

# Lo que se dijo en cada toma a cámara (transcrito y corregido a mano). No es la columna «voz» de la tabla: las tomas
# se grabaron improvisando y la regla es usar el material grabado (ver guion.md).
DICHO = {
    1: '¿Alguna vez usaste MiniLyrics, esa aplicación que se usaba con Winamp para poder ver la letra de las canciones mientras se reproducían?',
    4: 'Bueno, así que gracias al poder de la IA hice loveLyrics, un complemento para Edge y Chrome que hace exactamente lo que hacía MiniLyrics.',
    8: 'Solo me demoré unas 4 horas, y en la mayoría fue solo ajustando lo que no me gustaba. En plata solo me salió mi suscripción a Claude, así que básicamente no me salió nada.',
}
ANTES, DESPUES = 0.2, 0.45     # aire antes de la primera palabra y después de la última (s)

LIMPIA = 'highpass=f=80,lowpass=f=14000,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2'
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
    return DISENO / a[0].strip() if a and a[0].strip().lower().endswith('.mp4') else None

def camara(e):
    n = e['escena']; toma = adjunto(e)
    oidas = palabras_whisper(pcm(toma))
    ini = max(0.0, oidas[0][0] - ANTES)
    fin_voz = oidas[-1][1] + DESPUES
    total = dur(toma)
    largo = min(total - ini, max(e['dur'], fin_voz - ini) + 0.6)   # el vídeo un poco más largo que la escena
    (PUB / 'camara').mkdir(parents=True, exist_ok=True)
    mp4 = PUB / 'camara' / f'escena-{n:02d}.mp4'
    subprocess.check_call([FF, '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-t', f'{largo:.3f}', '-i', str(toma), '-an',
                           '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', str(mp4)])
    sale = fin_voz - ini
    mp3 = PUB / 'voz' / f'escena-{n:02d}.mp3'
    subprocess.check_call([FF, '-v', 'error', '-y', '-ss', f'{ini:.3f}', '-t', f'{largo:.3f}', '-i', str(toma), '-vn',
        '-af', f'afftdn=nf=-25,{LIMPIA},{NORMA},afade=t=out:st={sale - 0.2:.3f}:d=0.3', '-ar', '44100', '-b:a', '192k', str(mp3)])
    e.update(origen='real', camara=f'camara/escena-{n:02d}.mp4', camSeg=round(largo, 3), vozSeg=round(sale, 3),
             dicho=DICHO[n], palabras=alinea(DICHO[n], [(s - ini, t - ini, w) for s, t, w in oidas]))
    print(f'{n:02d}\tcámara\t{toma.name} {ini:.2f}-{ini + largo:.2f} s\tvoz {sale:.2f} s\t{" ".join(w for _, _, w in oidas)}')

def off(e):
    n = e['escena']; orig = ORIG / f'escena-{n:02d}.mp3'
    if not orig.exists(): raise SystemExit(f'Falta {orig}: generarla con ElevenLabs (voz {VOZ_ID}) con el texto de la columna voz')
    mp3 = PUB / 'voz' / f'escena-{n:02d}.mp3'
    subprocess.check_call([FF, '-v', 'error', '-y', '-i', str(orig), '-af', f'{LIMPIA},{NORMA}', '-ar', '44100', '-b:a', '192k', str(mp3)])
    oidas = palabras_whisper(pcm(mp3))
    for k in ('camara', 'camSeg', 'dicho'): e.pop(k, None)
    e.update(origen='eleven:Franco', vozSeg=round(dur(mp3), 3), palabras=alinea(e['voz'], oidas))
    print(f'{n:02d}\toff\t{e["vozSeg"]:.2f} s (escena {e["dur"]} s)\toída: {" ".join(w for _, _, w in oidas)}')

g = json.loads(GUION.read_text(encoding='utf-8'))
pedidas = {int(a) for a in sys.argv[1:]}
(PUB / 'voz').mkdir(parents=True, exist_ok=True)
for e in g['escenas']:
    if pedidas and e['escena'] not in pedidas: continue
    camara(e) if adjunto(e) else off(e)
g['voz'] = {'motor': 'ElevenLabs (off) + voz real (cámara)', 'voz': 'Franco', 'voice_id': VOZ_ID, 'modelo': 'eleven_multilingual_v2'}
GUION.write_text(json.dumps(g, ensure_ascii=False, indent=2), encoding='utf-8')
