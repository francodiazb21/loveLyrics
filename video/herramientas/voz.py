# Narración con edge-tts: remotion\public\voz\escena-NN.mp3 por escena de remotion\src\guion.json y, en el mismo guion.json,
# vozSeg (duración) y palabras [{t, d, w}] (inicio y duración de cada palabra, en segundos) para los subtítulos palabra
# por palabra. La línea de órdenes de edge-tts 7.3 (--write-subtitles) solo da frases enteras; la biblioteca da cada
# palabra con boundary="WordBoundary", por eso esto va en Python.
#   uv run --with edge-tts==7.3.1 python voz.py [escena…]       (sin números: todas)
# Voz: VOZ=es-MX-JorgeNeural  VELOCIDAD=+5%   (otra voz: edge-tts --list-voices; la propia o de pago: ver LEEME.md)
import asyncio, json, os, sys, subprocess
from pathlib import Path
import edge_tts

V = Path(__file__).resolve().parent.parent
GUION = V / 'remotion' / 'src' / 'guion.json'
SALIDA = V / 'remotion' / 'public' / 'voz'
VOZ = os.environ.get('VOZ', 'es-MX-JorgeNeural')
VELOCIDAD = os.environ.get('VELOCIDAD', '+5%')
FFBIN = Path(os.environ['LOCALAPPDATA']) / 'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin'
FFPROBE = str(FFBIN / 'ffprobe.exe') if (FFBIN / 'ffprobe.exe').exists() else 'ffprobe'

async def una(e):
    mp3 = SALIDA / f"escena-{e['escena']:02d}.mp3"
    c = edge_tts.Communicate(e['voz'], VOZ, rate=VELOCIDAD, boundary='WordBoundary')
    palabras = []
    with open(mp3, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                palabras.append({'t': round(ch['offset'] / 1e7, 3), 'd': round(ch['duration'] / 1e7, 3), 'w': ch['text']})
    dur = float(subprocess.check_output([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp3)]))
    e['vozSeg'] = round(dur, 3)
    e['palabras'] = palabras
    print(f"{e['escena']:02d}\t{e['dur']}\t{dur:.2f} s\t{len(palabras)} palabras")

async def main():
    g = json.loads(GUION.read_text(encoding='utf-8'))
    SALIDA.mkdir(parents=True, exist_ok=True)
    pedidas = {int(a) for a in sys.argv[1:]}
    for e in g['escenas']:
        if e.get('voz') and (not pedidas or e['escena'] in pedidas):
            await una(e)
    g['voz'] = {'motor': 'edge-tts', 'voz': VOZ, 'velocidad': VELOCIDAD}
    GUION.write_text(json.dumps(g, ensure_ascii=False, indent=2), encoding='utf-8')

asyncio.run(main())
