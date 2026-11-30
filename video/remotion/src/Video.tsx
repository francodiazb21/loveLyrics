// Vídeo de presentación de loveLyrics, guion v5 (tarjeta nyje7q del planificador): la voz REAL del propio Franco en las
// diez escenas —a cámara en 1, 4 y 8 (sus tomas, public/camara/escena-NN.mp4) y en off en las demás, todo del mismo micro—
// sobre capturas de la letra ARRIBA y en TRES líneas (public/capturas/<clip>.mp4 + .json, cortados de las tomas de OBS por
// herramientas/cortar.js) y composiciones propias. Guion en src/guion.json (herramientas/guion.js + voz-franco.py).
// Ritmo (tarjeta «Ritmo»): cada escena dura su voz + 0,25 s (la 10, + 0,5 s de cola) y las transiciones son de 0,3 s.
// Música de fondo libre de derechos con ducking (tarjeta «Música de fondo»); sin efectos.
// La misma composición sirve en vertical (1080x1920) y en horizontal (1920x1080). Props: ids = escenas que entran, pad.
import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import guion from './guion.json';
import gancho from '../public/capturas/gancho.json';
import letra from '../public/capturas/letra.json';
import icono from '../public/capturas/icono.json';
import pestanas from '../public/capturas/pestanas.json';
import minimizar from '../public/capturas/minimizar.json';
import encima from '../public/capturas/encima.json';
import arrastre from '../public/capturas/arrastre.json';

export const FPS = 30;
const TRANS = guion.trans ?? 9;
// marca: degradado del logo (rosa → violeta), fondo morado muy oscuro, tipografía Outfit (OFL, public/fuentes)
export const C = {rosa: '#e8457c', rosaClaro: '#ff6eb4', violeta: '#7c3aed', lila: '#c084fc', fondo: '#12061f'};
const FUENTE = 'Outfit, "Segoe UI", Arial, sans-serif';
const fuente = new FontFace('Outfit', `url(${staticFile('fuentes/Outfit.ttf')}) format('truetype')`, {weight: '100 900'});
const esperaFuente = delayRender('fuente Outfit');
fuente.load().then(() => { document.fonts.add(fuente); continueRender(esperaFuente); }, () => continueRender(esperaFuente));

// ---------- tiempos (los mismos en herramientas/tiempos.js) ----------
type Palabra = {t: number; d: number; w: string};
type Escena = {escena: number; dur: number; texto: string; voz: string; anim: string; vozSeg: number; palabras: Palabra[];
  camara?: string; camSeg?: number};
const ESC = guion.escenas as unknown as Escena[];
const nn = (n: number) => String(n).padStart(2, '0');
// la voz (ya recortada a 0,15 s de aire delante y 0,25 s detrás) + 0,25 s; el cierre (10), + 0,5 s de cola; con pad (corte corto): voz + pad
export const framesDe = (e: Escena, pad?: number) =>
  Math.round(Math.max(e.vozSeg + (pad ?? (e.escena === 10 ? 0.5 : 0.25)), 1.5) * FPS);
const entrada = (e: Escena) => (e.anim === 'corte' ? null : e.anim === 'deslizar' ? 'slide' : 'fade');
const escenasDe = (ids?: number[]) => (ids ? ids.map((i) => ESC.find((e) => e.escena === i)!) : ESC);
export const duracionTotal = (ids?: number[], pad?: number) =>
  escenasDe(ids).reduce((a, e, i) => a + framesDe(e, pad) - (i > 0 && entrada(e) ? TRANS : 0), 0);
// fotograma en que empieza cada escena en el vídeo final
const inicios = (tl: Escena[], pad?: number) => {
  let t = 0;
  return tl.map((e, i) => { if (i > 0 && entrada(e)) t -= TRANS; const a = t; t += framesDe(e, pad); return a; });
};
// momento (s) en que se dice una palabra de la escena (para que lo que aparece en pantalla vaya con la voz)
const cuando = (e: Escena, w: string, def: number) =>
  e.palabras.find((p) => p.w.toLowerCase().replace(/[^\wáéíóúñ]/g, '') === w)?.t ?? def;

// ---------- medidas según la orientación ----------
const useL = () => {
  const {width: W, height: H} = useVideoConfig();
  const v = H > W;
  return {W, H, v, cardW: v ? 1000 : 1150, tituloY: v ? 150 : 50, tituloTam: v ? 100 : 76, subTam: v ? 70 : 56};
};
const EscenaFrames = React.createContext<number>(0);
const useEscenaFrames = () => React.useContext(EscenaFrames);
const ease = (x: number) => 0.5 - Math.cos(Math.min(1, Math.max(0, x)) * Math.PI) / 2;
const ent = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

// ---------- clips de pantalla (1920x1080 de la Kamvas 13) con cámara y cursor resaltado ----------
type Clip = {dur: number; marcas: Record<string, number>; cursor: number[][]};
const CLIPS: Record<string, Clip> = {gancho, letra, icono, pestanas, minimizar, encima, arrastre} as any;
type Rect = {x: number; y: number; w: number};
const ratonEn = (c: Clip, t: number, suave = 0.08): [number, number] | null => {
  const ps = c.cursor.filter((p) => p[0] <= t && p[0] >= t - suave);
  if (!ps.length) { const p = [...c.cursor].reverse().find((q) => q[0] <= t) || c.cursor[0]; return p ? [p[1], p[2]] : null; }
  return [ps.reduce((a, p) => a + p[1], 0) / ps.length, ps.reduce((a, p) => a + p[2], 0) / ps.length];
};
const pulsaciones = (c: Clip) => c.cursor.filter((p, i) => p[3] && !(c.cursor[i - 1]?.[3])).map((p) => p[0]);
const mezcla = (a: Rect, b: Rect, p: number): Rect => ({x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p});
// cámara: rectángulo fijo o de uno a otro a lo largo del plano (acercamiento lento)
type Cam = Rect | ((p: number) => Rect);
const de = (a: Rect, b: Rect): Cam => (p) => mezcla(a, b, ease(p));

const Toma: React.FC<{clip: string; desde?: number; vel?: number; cam: Cam; ar: number; w: number; filtro?: string;
  cursor?: boolean; radio?: number; dur?: number; sombra?: boolean;
  encima?: (pos: (x: number, y: number) => [number, number], t: number) => React.ReactNode}> =
  ({clip, desde = 0, vel = 1, cam, ar, w: W, filtro, cursor = true, radio = 30, dur = 60, sombra = true, encima: sobre}) => {
    const f = useCurrentFrame();
    const H = W * ar, c = CLIPS[clip], t = desde + (f / FPS) * vel;
    const r0 = typeof cam === 'function' ? cam(Math.min(1, f / (dur * FPS))) : cam;
    const cw = Math.min(1920, Math.max(200, r0.w, 0)), ch = cw * ar;
    const cwOk = ch > 1080 ? 1080 / ar : cw;
    const x = Math.min(1920 - cwOk, Math.max(0, r0.x)), y = Math.min(Math.max(0, 1080 - cwOk * ar), Math.max(0, r0.y));
    const k = W / cwOk;
    const pos = (px: number, py: number): [number, number] => [(px - x) * k, (py - y) * k];
    const rc = ratonEn(c, t);
    const clicT = pulsaciones(c).filter((s) => s <= t && t - s < 0.7).pop();
    return (
      <div style={{width: W, height: H, borderRadius: radio, overflow: 'hidden', position: 'relative', background: '#000',
        boxShadow: sombra ? `0 40px 90px rgba(0,0,0,.6), 0 0 0 3px rgba(255,255,255,.08), 0 0 60px ${C.violeta}55` : undefined}}>
        <OffthreadVideo src={staticFile(`capturas/${clip}.mp4`)} muted startFrom={Math.round(desde * FPS)} playbackRate={vel}
          style={{position: 'absolute', left: -x * k, top: -y * k, width: 1920 * k, height: 1080 * k, maxWidth: 'none', filter: filtro}} />
        {sobre ? sobre(pos, t) : null}
        {cursor && rc ? (() => {
          const [px, py] = pos(rc[0], rc[1]);
          if (px < -40 || py < -40 || px > W + 40 || py > H + 40) return null;
          const onda = clicT != null ? (t - clicT) / 0.7 : -1;
          return (<>
            <div style={{position: 'absolute', left: px - 30, top: py - 30, width: 60, height: 60, borderRadius: '50%',
              background: `${C.rosaClaro}44`, border: `4px solid ${C.rosaClaro}`, boxShadow: `0 0 24px ${C.rosa}`}} />
            {onda >= 0 ? <div style={{position: 'absolute', left: px - 30 - 80 * onda, top: py - 30 - 80 * onda,
              width: 60 + 160 * onda, height: 60 + 160 * onda, borderRadius: '50%', border: `6px solid ${C.rosaClaro}`,
              opacity: 1 - onda}} /> : null}
          </>);
        })() : null}
      </div>
    );
  };

// ---------- regiones de las capturas (px de la toma 1920x1080; la letra del usuario: x 540-1790, y 20-330) ----------
const PANTALLA: Rect = {x: 0, y: 0, w: 1920};
const LETRA: Rect = {x: 560, y: 18, w: 1240};           // las tres líneas de la letra, arriba
const LETRA_CERCA: Rect = {x: 640, y: 70, w: 1080};     // la frase del momento
const ICONO_PX: [number, number] = [1696, 93];
const TITULO_POPUP: Rect = {x: 1222, y: 118, w: 480};    // ventana del complemento: «loveLyrics · Aurora Demo – Brilla en la pantalla · LRCLIB»
const TAREAS_PX: [number, number] = [1228, 1044];

// ---------- piezas ----------
const Fondo: React.FC<{gris?: boolean; opacidad?: number}> = ({gris, opacidad = 1}) => {
  const f = useCurrentFrame(), L = useL();
  if (gris) return <AbsoluteFill style={{background: 'linear-gradient(160deg,#1c1b22,#060608)', opacity: opacidad}} />;
  const a = Math.sin(f / 70), b = Math.cos(f / 85);
  return (
    <AbsoluteFill style={{background: C.fondo, overflow: 'hidden', opacity: opacidad}}>
      <div style={{position: 'absolute', left: L.W * (0.1 + 0.06 * a) - 500, top: L.H * 0.2 - 500, width: 1000, height: 1000,
        borderRadius: '50%', background: C.rosa, filter: 'blur(220px)', opacity: 0.4}} />
      <div style={{position: 'absolute', left: L.W * (0.85 + 0.05 * b) - 550, top: L.H * 0.75 - 550, width: 1100, height: 1100,
        borderRadius: '50%', background: C.violeta, filter: 'blur(240px)', opacity: 0.5}} />
    </AbsoluteFill>
  );
};

const Titular: React.FC<{texto: string; retraso?: number; tam?: number; izq?: number}> = ({texto, retraso = 4, tam, izq}) => {
  const f = useCurrentFrame(), L = useL();
  const s = spring({frame: f - retraso, fps: FPS, config: {damping: 18, stiffness: 110}});
  return (
    <div style={{position: 'absolute', left: izq ?? (L.v ? 60 : 90), right: L.v ? 60 : 90, top: L.tituloY, textAlign: 'center',
      fontFamily: FUENTE, fontWeight: 800, fontSize: tam ?? L.tituloTam, lineHeight: 1.04, color: 'white', letterSpacing: -1.5,
      opacity: s, transform: `translateY(${(1 - s) * 40}px)`,
      textShadow: `0 6px 30px rgba(0,0,0,.65), 0 0 40px ${C.rosa}77`}}>{texto}</div>
  );
};

const Etiqueta: React.FC<{texto: string; retraso: number; style?: React.CSSProperties}> = ({texto, retraso, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - retraso, fps: FPS, config: {damping: 16}});
  return <div style={{position: 'absolute', padding: '12px 30px', borderRadius: 999, color: 'white', fontFamily: FUENTE,
    fontWeight: 700, fontSize: 42, opacity: s, transform: `scale(${0.75 + 0.25 * s})`, whiteSpace: 'nowrap',
    background: `linear-gradient(90deg, ${C.rosa}, ${C.violeta})`, boxShadow: `0 10px 30px ${C.rosa}66`, ...style}}>{texto}</div>;
};

// pieza centrada en (cx, cy)
const En: React.FC<{cx: number; cy: number; children: React.ReactNode; style?: React.CSSProperties}> = ({cx, cy, children, style}) => (
  <div style={{position: 'absolute', left: cx, top: cy, transform: 'translate(-50%,-50%)', ...style}}>{children}</div>
);

// subtítulos palabra por palabra: grupos de hasta 3 palabras, la que suena resaltada
const Subtitulos: React.FC<{e: Escena; y: number}> = ({e, y}) => {
  const f = useCurrentFrame(), L = useL(), t = f / FPS;
  const ps = e.palabras || [];
  if (!ps.length) return null;
  const grupos: Palabra[][] = [];
  for (const p of ps) {
    const g = grupos[grupos.length - 1];
    const largo = g ? g.map((x) => x.w).join(' ').length + p.w.length : 0;
    if (!g || g.length >= 3 || largo > 20 || /[.,:;…?!]$/.test(g[g.length - 1].w)) grupos.push([p]); else g.push(p);
  }
  const gi = grupos.findIndex((g, i) => t >= g[0].t - 0.05 && (i === grupos.length - 1
    ? t <= g[g.length - 1].t + g[g.length - 1].d + 0.3 : t < grupos[i + 1][0].t - 0.05));
  if (gi < 0) return null;
  const g = grupos[gi], s = interpolate(t - g[0].t, [-0.05, 0.1], [0.9, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: y, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800,
      fontSize: L.subTam, lineHeight: 1.15, transform: `translateY(-50%) scale(${s})`, display: 'flex', flexWrap: 'wrap',
      justifyContent: 'center', columnGap: '0.45em'}}>
      {g.map((p, i) => {
        const on = t >= p.t - 0.03 && t < p.t + p.d + 0.12;
        return <span key={i} style={{display: 'inline-block', color: on ? C.rosaClaro : 'white',
          WebkitTextStroke: '10px #0a0410', paintOrder: 'stroke fill',
          textShadow: on ? `0 0 30px ${C.rosa}` : '0 4px 16px rgba(0,0,0,.7)'}}>{p.w}</span>;
      })}
    </div>
  );
};

// ---------- escenas a cámara: la toma del usuario (vertical) de fondo; en horizontal, como panel a la izquierda ----------
const Camara: React.FC<{e: Escena; zoom?: [number, number]}> = ({e, zoom = [1, 1.04]}) => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames();
  const z = interpolate(f, [0, n], zoom, {extrapolateRight: 'clamp'});
  const vid = <OffthreadVideo src={staticFile(e.camara!)} muted
    style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`, transformOrigin: '50% 35%'}} />;
  if (L.v) return (<>
    <AbsoluteFill>{vid}</AbsoluteFill>
    {/* oscurece arriba (titular) y abajo (sobreimpresión y subtítulos) para que se lean */}
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,4,16,.65) 0%, rgba(10,4,16,0) 22%, rgba(10,4,16,0) 55%, rgba(10,4,16,.7) 78%, rgba(10,4,16,.85) 100%)'}} />
  </>);
  return (<>
    <Fondo />
    <div style={{position: 'absolute', left: 90, top: 40, width: 562, height: 1000, borderRadius: 30, overflow: 'hidden',
      boxShadow: `0 30px 80px rgba(0,0,0,.6), 0 0 0 3px rgba(255,255,255,.08)`}}>{vid}</div>
  </>);
};
// dónde va la sobreimpresión en las escenas a cámara
const useSobre = () => {
  const L = useL();
  return L.v ? {cx: 540, cy: 1560, w: 960, subY: 1235, izq: undefined} : {cx: 1280, cy: 560, w: 1060, subY: L.H - 95, izq: 720};
};

// ---------- escenas ----------
type P = {e: Escena};

// 1 · Gancho: la letra (arriba, tres líneas, sobre el vídeo) a pantalla llena; en el segundo 1 entra Franco a cámara y la
// letra queda como sobreimpresión
const E1: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), S = useSobre();
  const p = ease(ent(f, 26, 44));
  const w = L.v ? 1040 + (S.w - 1040) * p : 1500 + (S.w - 1500) * p;
  const ar = 0.62 + (0.36 - 0.62) * p;
  const cx = L.v ? 540 : 960 + (S.cx - 960) * p, cy = (L.v ? 800 : 560) + (S.cy - (L.v ? 800 : 560)) * p;
  return (<>
    <Camara e={e} />
    <Fondo opacidad={1 - p} />
    <En cx={cx} cy={cy}><Toma clip="letra" desde={1.2} cam={de({x: 560, y: 0, w: 1240}, LETRA)} ar={ar} w={w} dur={2} cursor={false} /></En>
    <Titular texto={e.texto} retraso={2} izq={p > 0.5 ? S.izq : undefined} />
  </>);
};

// 2 · MiniLyrics + Winamp (capturas de archivo del usuario, pequeñas, en blanco y negro y desenfocadas) → el YouTube de hoy
const E2: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL();
  const hoy = Math.round(cuando(e, 'hoy', 1.8) * FPS) - 4;
  const archivo = {filter: 'grayscale(1) blur(1.2px) contrast(.9)', borderRadius: 10, boxShadow: '0 20px 50px rgba(0,0,0,.6)'};
  const a = spring({frame: f - 2, fps: FPS, config: {damping: 18}}), b = spring({frame: f - hoy, fps: FPS, config: {damping: 18}});
  return (<>
    <Fondo gris />
    <div style={{position: 'absolute', left: 0, right: 0, top: L.v ? 420 : 230, display: 'flex', justifyContent: 'center',
      alignItems: 'center', gap: 44, opacity: a * (1 - 0.35 * b), transform: `translateX(${L.v ? 0 : -430}px) scale(${L.v ? 1 : 0.9})`}}>
      <Img src={staticFile('archivo/winamp.png')} style={{width: 268, ...archivo}} />
      <Img src={staticFile('archivo/minilyrics.png')} style={{width: 459, ...archivo}} />
    </div>
    <Etiqueta texto="antes" retraso={6} style={{left: L.v ? 70 : 150, top: L.v ? 300 : 150, background: '#555', boxShadow: 'none'}} />
    <Sequence from={hoy} layout="none">
      <En cx={L.v ? 540 : 1430} cy={L.v ? 1190 : 560} style={{opacity: b, transform: `translate(-50%,-50%) translateX(${(1 - b) * 200}px)`}}>
        <Toma clip="letra" desde={2.5} cam={{x: 0, y: 0, w: 1920}} ar={0.5625} w={L.v ? 960 : 860} cursor={false} />
      </En>
      <Etiqueta texto="hoy" retraso={4} style={{left: L.v ? 70 : 1030, top: L.v ? 905 : 270}} />
    </Sequence>
    <Titular texto={e.texto} />
  </>);
};

// 3 · No quería otra ventana: una ventana flotante genérica (dibujada aquí, sin marca) con la letra dentro; un trazo rojo la
// tacha, el marco se desvanece y quedan solo las tres líneas de loveLyrics sobre la imagen (captura real)
const E3: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames();
  const W = L.v ? 1000 : 1150, H = W * 0.42, cy = L.v ? 900 : 590;
  const tacha = ent(f, 34, 48), sale = ent(f, 56, 78);
  const entra = spring({frame: f - 2, fps: FPS, config: {damping: 16}});
  const lineas = ['flotando encima, cerca de ti', 'Brilla en la pantalla, brilla sin parar', 'cada palabra sabe dónde estar'];
  return (<>
    <Fondo />
    <En cx={L.W / 2} cy={cy} style={{opacity: sale}}>
      <Toma clip="gancho" desde={1.5} cam={de({x: 520, y: 0, w: 1320}, LETRA)} ar={0.42} w={W} dur={n / FPS} cursor={false} />
    </En>
    <En cx={L.W / 2} cy={cy} style={{opacity: entra * (1 - sale), transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * entra})`}}>
      <div style={{width: W, height: H, borderRadius: 18, background: '#26232e', border: '3px solid #4a4656', overflow: 'hidden',
        boxShadow: '0 40px 90px rgba(0,0,0,.6)', fontFamily: FUENTE, position: 'relative'}}>
        <div style={{height: 64, background: '#34303d', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 14}}>
          <div style={{width: 240, height: 18, borderRadius: 9, background: '#5a5566'}} />
          <div style={{flex: 1}} />
          {['#8a8596', '#8a8596', '#c4505c'].map((c, i) => <div key={i} style={{width: 26, height: 26, borderRadius: 6, background: c}} />)}
        </div>
        <div style={{height: 50, background: '#2d2a35', borderBottom: '2px solid #3d3947'}} />
        <div style={{padding: '22px 30px', textAlign: 'center', color: '#d8d4e0', fontSize: W / 22, lineHeight: 1.6, fontWeight: 600}}>
          {lineas.map((l, i) => <div key={i} style={{opacity: i === 1 ? 1 : 0.45}}>{l}</div>)}
        </div>
      </div>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <line x1={-20} y1={H + 20} x2={-20 + (W + 40) * tacha} y2={H + 20 - (H + 40) * tacha} stroke="#ff2d3d" strokeWidth={26} strokeLinecap="round" />
      </svg>
    </En>
    <Titular texto={e.texto} />
  </>);
};

// 4 · Así que lo hice: Franco a cámara; al decir «loveLyrics», sobreimpresión del navegador con el icono fijado y su
// ventana abriéndose (clic real), con las etiquetas Edge y Chrome
const E4: React.FC<P> = ({e}) => {
  const L = useL(), S = useSobre();
  const aparece = Math.round(cuando(e, 'lovelyrics', 2.5) * FPS) - 6;
  const clic = pulsaciones(icono)[0] ?? 2.3;
  const f = useCurrentFrame(), s = spring({frame: f - aparece, fps: FPS, config: {damping: 16}});
  const edge = Math.round(cuando(e, 'edge', 4) * FPS) - aparece;
  return (<>
    <Camara e={e} />
    <Sequence from={aparece} layout="none">
      <En cx={S.cx} cy={S.cy - (L.v ? 40 : 0)} style={{opacity: s, transform: `translate(-50%,-50%) translateY(${(1 - s) * 60}px)`}}>
        <Toma clip="icono" desde={clic - 1.4} cam={de({x: 980, y: 0, w: 940}, {x: ICONO_PX[0] - 520, y: 0, w: 760})} ar={0.42} w={S.w} dur={3} />
      </En>
      <Etiqueta texto="Edge" retraso={edge} style={{left: L.v ? 250 : 1000, top: L.v ? 1810 : 860}} />
      <Etiqueta texto="Chrome" retraso={edge + 6} style={{left: L.v ? 560 : 1320, top: L.v ? 1810 : 860}} />
    </Sequence>
    <Titular texto={e.texto} izq={S.izq} />
  </>);
};

// 5 · Reconoce la canción: arriba, la ventana del complemento con el título y el artista (subrayados); debajo, las tres
// líneas de la letra sobre el vídeo, con un acercamiento lento a la frase del momento
const E5: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames();
  const clic = pulsaciones(icono)[0] ?? 2.3;
  const s = spring({frame: f - 8, fps: FPS, config: {damping: 16}});
  return (<>
    <Fondo />
    <En cx={L.v ? 540 : 520} cy={L.v ? 540 : 600} style={{opacity: s, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * s})`}}>
      <Toma clip="icono" desde={clic + 2.6} cam={TITULO_POPUP} ar={0.3} w={L.v ? 900 : 760} cursor={false}
        encima={(pos) => <Subrayado pos={pos} />} />
    </En>
    <En cx={L.v ? 540 : 1330} cy={L.v ? 1050 : 600}>
      <Toma clip="letra" desde={0.5} cam={de(LETRA, LETRA_CERCA)} ar={L.v ? 0.55 : 0.6} w={L.v ? 1000 : 1000} dur={n / FPS} cursor={false} />
    </En>
    <Titular texto={e.texto} />
  </>);
};
const Subrayado: React.FC<{pos: (x: number, y: number) => [number, number]}> = ({pos}) => {
  const f = useCurrentFrame(), u = ent(f, 18, 36);
  const [x0, y] = pos(1238, 252), [x1] = pos(1622, 252);
  return <div style={{position: 'absolute', left: x0, top: y, width: (x1 - x0) * u, height: 8, borderRadius: 4,
    background: C.rosaClaro, boxShadow: `0 0 20px ${C.rosa}`}} />;
};

// 6 · Sigue encima de todo: el navegador se minimiza y la letra sigue arriba, sobre Paint; luego el ratón señala el
// navegador minimizado en la barra de tareas (corte de tarea)
const E6: React.FC<P> = ({e}) => {
  const L = useL(), n = useEscenaFrames(), corte = Math.round(n * 0.52);
  const tar = encima.marcas.tareas ?? 5.8;
  const W = L.v ? 1000 : 1150;
  return (<>
    <Fondo />
    <Sequence from={0} durationInFrames={corte} layout="none">
      <En cx={L.W / 2} cy={L.v ? 900 : 590}><Toma clip="minimizar" desde={0.1} cam={de(PANTALLA, {x: 420, y: 0, w: 1400})} ar={0.5625} w={W} dur={corte / FPS} cursor={false} /></En>
    </Sequence>
    <Sequence from={corte} layout="none">
      <En cx={L.W / 2} cy={L.v ? 900 : 590}><Toma clip="encima" desde={tar - 0.4} cam={PANTALLA} ar={0.5625} w={W}
        encima={(pos) => { const [x, y] = pos(TAREAS_PX[0], TAREAS_PX[1]); return <Etiqueta texto="navegador minimizado" retraso={14}
          style={{left: x - 230, top: y - 110, fontSize: 32, padding: '8px 22px'}} />; }} /></En>
    </Sequence>
    <Titular texto={e.texto} />
  </>);
};

// 7 · Muévela donde quieras: el arrastre real (modo «Mover»), de arriba al centro y abajo, con el trazo del recorrido
const E7: React.FC<P> = ({e}) => {
  const L = useL();
  return (<>
    <Fondo />
    <En cx={L.W / 2} cy={L.v ? 900 : 590}>
      <Toma clip="arrastre" desde={0.3} vel={1.3} cam={PANTALLA} ar={0.5625} w={L.v ? 1040 : 1150} encima={(pos, t) => <Trazo pos={pos} t={t} />} />
    </En>
    <Titular texto={e.texto} />
  </>);
};
const Trazo: React.FC<{pos: (x: number, y: number) => [number, number]; t: number}> = ({pos, t}) => {
  const pts = arrastre.cursor.filter((p) => p[3] && p[0] <= t).map((p) => pos(p[1], p[2]).join(','));
  return <svg style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible'}}>
    <polyline points={pts.join(' ')} fill="none" stroke={C.rosaClaro} strokeWidth={5} strokeDasharray="12 9" strokeLinecap="round"
      style={{filter: `drop-shadow(0 0 8px ${C.rosa})`}} /></svg>;
};

// 8 · 4 horas: Franco a cámara (plano más cerrado) y dos datos, extractos LITERALES de lo que dice, cuando los dice
const E8: React.FC<P> = ({e}) => {
  const L = useL(), S = useSobre();
  const h = Math.round(cuando(e, '4', 1.1) * FPS) - 3, sub = Math.round(cuando(e, 'suscripción', 6.3) * FPS) - 3;
  const dato = {fontSize: L.v ? 62 : 54, padding: '16px 40px', left: '50%', transform: 'translateX(-50%)'};
  return (<>
    <Camara e={e} zoom={[1.1, 1.15]} />
    <Dato texto="4 horas" retraso={h} style={{...dato, top: L.v ? 1430 : 420, ...(L.v ? {} : {left: S.cx})}} />
    <Dato texto="suscripción a Claude" retraso={sub} style={{...dato, top: L.v ? 1580 : 560, ...(L.v ? {} : {left: S.cx})}} />
    <Titular texto={e.texto} izq={S.izq} />
  </>);
};
const Dato: React.FC<{texto: string; retraso: number; style: React.CSSProperties}> = ({texto, retraso, style}) => {
  const f = useCurrentFrame(), s = spring({frame: f - retraso, fps: FPS, config: {damping: 16}});
  return <div style={{position: 'absolute', borderRadius: 22, color: 'white', fontFamily: FUENTE, fontWeight: 800, whiteSpace: 'nowrap',
    background: 'rgba(18,6,31,.78)', border: `3px solid ${C.rosaClaro}`, boxShadow: `0 0 40px ${C.rosa}55`,
    ...style, opacity: s, transform: `${style.transform ?? ''} translateY(${(1 - s) * 30}px)`}}>{texto}</div>;
};

// 9 · Resumen: tres columnas (icono del navegador · título y artista · la letra arriba sobre Paint) que entran escalonadas
// 0,15 s, con su etiqueta debajo
const E9: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL();
  const clic = pulsaciones(icono)[0] ?? 2.3;
  const etiquetas = e.texto.split('·').map((x) => x.trim());
  const cols = [
    {clip: 'icono', desde: clic - 0.4, cam: {x: 1440, y: 0, w: 480}},
    {clip: 'icono', desde: clic + 2.6, cam: {x: 1222, y: 100, w: 480}},
    {clip: 'encima', desde: 2, cam: {x: 920, y: 0, w: 500}},
  ];
  const w = L.v ? 310 : 500, ar = L.v ? 2.0 : 1.2, gap = L.v ? 30 : 60;
  const x0 = L.W / 2 - (3 * w + 2 * gap) / 2, top = L.v ? 420 : 120;
  return (<>
    <Fondo />
    {cols.map((c, i) => {
      const r = Math.round(i * 0.15 * FPS) + 4, s = spring({frame: f - r, fps: FPS, config: {damping: 16}});
      return (
        <div key={i} style={{position: 'absolute', left: x0 + i * (w + gap), top, opacity: s, transform: `translateY(${(1 - s) * 120}px)`}}>
          <Toma clip={c.clip} desde={c.desde} cam={c.cam} ar={ar} w={w} radio={24} cursor={false} />
          <div style={{marginTop: 26, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800, fontSize: L.v ? 54 : 50, color: 'white',
            textShadow: `0 0 30px ${C.rosa}`}}>{etiquetas[i] ?? ''}</div>
        </div>
      );
    })}
  </>);
};

// 10 · Cierre: logo, crédito, «Consíguelo en GitHub» con el logo de GitHub y el repositorio (ya se descarga de GitHub
// Releases; sin botón), y al pie, en UNA línea, «@francodiazb · ko-fi.com/eumaker» (Ko-fi cuando dice «invitarme un café»).
// Caja segura de TikTok/Reels: nada en los últimos 250 px de abajo ni en los 120 px de la derecha. Fundido a negro 0,5 s.
const GITHUB = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';
const Taza: React.FC<{tam: number}> = ({tam}) => (
  <svg width={tam} height={tam} viewBox="0 0 24 24" style={{verticalAlign: '-0.12em'}}>
    <path d="M3 8h13v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8z" fill="white" />
    <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="white" strokeWidth={2} />
    <path d="M9.5 15.2l-2.3-2.1a1.3 1.3 0 0 1 2.3-1.1 1.3 1.3 0 0 1 2.3 1.1z" fill={C.rosa} />
  </svg>
);
const E10: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames();
  const negro = interpolate(f, [n - 15, n], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const logo = spring({frame: f - 2, fps: FPS, config: {damping: 12}});
  const repo = spring({frame: f - (Math.round(cuando(e, 'repositorio', 1.4) * FPS) - 4), fps: FPS, config: {damping: 15}});
  const pie = spring({frame: f - (Math.round(cuando(e, 'franco', 2.8) * FPS) - 4), fps: FPS, config: {damping: 15}});
  const kofi = spring({frame: f - (Math.round(cuando(e, 'invitarme', 5.5) * FPS) - 4), fps: FPS, config: {damping: 15}});
  const grad = {background: `linear-gradient(90deg, ${C.rosaClaro}, ${C.lila})`, WebkitBackgroundClip: 'text', color: 'transparent'} as const;
  // vertical: columna de 120 px a 960 px (caja segura); horizontal: centrada
  const izq = L.v ? 120 : 160, der = L.v ? 120 : 160;
  const y = L.v ? {logo: 150, nombre: 340, linea: 590, repo: 880, pie: 1130} : {logo: 40, nombre: 200, linea: 380, repo: 640, pie: 830};
  return (<>
    <AbsoluteFill><OffthreadVideo src={staticFile('capturas/encima.mp4')} muted startFrom={30}
      style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(.3) saturate(1.3)'}} /></AbsoluteFill>
    <Img src={staticFile('logo.png')} style={{position: 'absolute', left: L.W / 2 - (L.v ? 90 : 75), top: y.logo, width: L.v ? 180 : 150,
      height: L.v ? 180 : 150, transform: `scale(${logo})`, filter: `drop-shadow(0 0 40px ${C.rosa})`}} />
    <div style={{position: 'absolute', left: izq, right: der, top: y.nombre, textAlign: 'center', color: 'white', fontFamily: FUENTE}}>
      <div style={{fontSize: L.v ? 92 : 80, fontWeight: 800, letterSpacing: -2}}>love<span style={grad}>Lyrics</span></div>
      <div style={{fontSize: L.v ? 38 : 34, fontWeight: 500, opacity: 0.85, marginTop: 6}}>Franco Díaz · una herramienta de EU Maker</div>
    </div>
    <div style={{position: 'absolute', left: izq, right: der, top: y.linea, textAlign: 'center', color: 'white', fontFamily: FUENTE,
      fontWeight: 800, fontSize: L.v ? 108 : 96, lineHeight: 1.05, textShadow: `0 0 40px ${C.rosa}88`}}>
      <Linea t="Consíguelo" d={6} />
      <div style={grad}><Linea t="en GitHub" d={11} /></div>
    </div>
    <div style={{position: 'absolute', left: izq, right: der, top: y.repo, display: 'flex', justifyContent: 'center',
      opacity: repo, transform: `translateY(${(1 - repo) * 40}px)`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: L.v ? '22px 34px' : '18px 30px', borderRadius: 28,
        background: 'rgba(13,17,23,.82)', border: '2px solid rgba(255,255,255,.25)', boxShadow: '0 20px 60px rgba(0,0,0,.5)',
        fontFamily: FUENTE, color: 'white', fontWeight: 700, fontSize: L.v ? 44 : 40}}>
        <svg width={L.v ? 66 : 58} height={L.v ? 66 : 58} viewBox="0 0 16 16"><path d={GITHUB} fill="white" /></svg>
        francodiazb21/loveLyrics
      </div>
    </div>
    <div style={{position: 'absolute', left: izq, right: der, top: y.pie, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: FUENTE,
      color: 'white', fontWeight: 700, fontSize: L.v ? 44 : 40, textShadow: '0 4px 20px rgba(0,0,0,.8)'}}>
      <span style={{display: 'inline-block', opacity: pie, transform: `translateY(${(1 - pie) * 30}px)`}}>@francodiazb</span>
      <span style={{display: 'inline-block', opacity: kofi, transform: `translateY(${(1 - kofi) * 30}px)`}}>
        &nbsp;·&nbsp;<Taza tam={L.v ? 46 : 42} /> <span style={grad}>ko-fi.com/eumaker</span></span>
    </div>
    <AbsoluteFill style={{background: '#000', opacity: negro}} />
  </>);
};
const Linea: React.FC<{t: string; d: number}> = ({t, d}) => {
  const f = useCurrentFrame(), s = spring({frame: f - d, fps: FPS, config: {damping: 16}});
  return <div style={{opacity: s, transform: `translateY(${(1 - s) * 50}px)`}}>{t}</div>;
};

const ESCENAS: Record<number, React.FC<P>> = {1: E1, 2: E2, 3: E3, 4: E4, 5: E5, 6: E6, 7: E7, 8: E8, 9: E9, 10: E10};
// altura de los subtítulos: en las escenas a cámara, bajo la barbilla; en las demás, bajo la captura
const subY = (e: Escena, v: boolean, H: number) => (!v ? H - 95 : e.camara ? 1235 : e.escena === 9 ? 1700 : e.escena === 5 ? 1500 : 1560);

// ---------- música de fondo («Electro Cabello», Kevin MacLeod, incompetech.com, CC BY 4.0; herramientas/efectos.cmd la baja) ----------
// Tarjeta «Música de fondo»: voz a −16 LUFS; música a −35 LUFS (−38 en las escenas a cámara, −33 en el resumen 9) y
// ducking de −4 dB mientras hay voz, que baja en 0,1 s y vuelve en 0,3 s. Entra con fundido de 0,4 s y sale en 1 s.
const MUSICA_LUFS = -10.8;   // medido con ebur128 sobre public/audio/musica.mp3
const nivelBase = (e: Escena) => (e.camara ? -38 : e.escena === 9 ? -33 : -35);
const envolvente = (tl: Escena[], pad: number | undefined, total: number) => {
  const ini = inicios(tl, pad), base = new Array(total).fill(-35), voz = new Array(total).fill(false);
  tl.forEach((e, i) => {
    for (let k = Math.max(0, ini[i] + (i > 0 ? Math.floor(TRANS / 2) : 0)); k < Math.min(total, ini[i] + framesDe(e, pad)); k++) base[k] = nivelBase(e);
    for (const p of e.palabras || []) {
      const a = ini[i] + Math.floor(p.t * FPS) - 2, b = ini[i] + Math.ceil((p.t + p.d) * FPS) + 2;
      for (let k = Math.max(0, a); k < Math.min(total, b); k++) voz[k] = true;
    }
  });
  const out: number[] = []; let db = base[0] - 4;
  for (let k = 0; k < total; k++) {
    const meta = base[k] - (voz[k] ? 4 : 0);
    db += meta < db ? Math.max(meta - db, -4 / 3) : Math.min(meta - db, 4 / 9);
    const fundido = Math.min(1, k / (0.4 * FPS), (total - k) / FPS);
    out.push(Math.pow(10, (db - MUSICA_LUFS) / 20) * Math.max(0, fundido));
  }
  return out;
};

export type VideoProps = {ids?: number[]; pad?: number};
export const Video: React.FC<VideoProps> = ({ids, pad}) => {
  const {width, height} = useVideoConfig();
  const tl = escenasDe(ids);
  const total = duracionTotal(ids, pad);
  const musica = React.useMemo(() => envolvente(tl, pad, total), [ids, pad]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile('audio/musica.mp3')} volume={(k) => musica[Math.min(musica.length - 1, Math.max(0, k))]} />
      <TransitionSeries>
        {tl.map((e, i) => {
          const Comp = ESCENAS[e.escena], t = i > 0 ? entrada(e) : null, n = framesDe(e, pad);
          return (
            <React.Fragment key={e.escena}>
              {t ? <TransitionSeries.Transition presentation={t === 'slide' ? slide({direction: 'from-right'}) : fade()}
                timing={linearTiming({durationInFrames: TRANS})} /> : null}
              <TransitionSeries.Sequence durationInFrames={n}>
                <EscenaFrames.Provider value={n}>
                  <Comp e={e} />
                  <Subtitulos e={e} y={subY(e, height > width, height)} />
                  <Audio src={staticFile(`voz/escena-${nn(e.escena)}.mp3`)} />
                </EscenaFrames.Provider>
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};

// Portada (miniatura): la letra arriba en tres líneas sobre Paint, el titular y el logo, en la orientación de la composición
export const Portada: React.FC = () => {
  const L = useL();
  return (
    <AbsoluteFill>
      <Fondo />
      <En cx={L.W / 2} cy={L.v ? 860 : 560}>
        <Toma clip="gancho" desde={2.4} cam={LETRA} cursor={false} w={L.v ? 1000 : 1150} ar={L.v ? 0.7 : 0.45} />
      </En>
      <div style={{position: 'absolute', left: 50, right: 50, top: L.v ? 150 : 40, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800,
        fontSize: L.v ? 120 : 96, lineHeight: 1.02, color: 'white', letterSpacing: -2, textShadow: `0 0 50px ${C.rosa}aa`}}>
        La letra, <span style={{background: `linear-gradient(90deg, ${C.rosaClaro}, ${C.lila})`, WebkitBackgroundClip: 'text',
          color: 'transparent'}}>encima de todo</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: L.v ? 260 : 40, display: 'flex', justifyContent: 'center',
        alignItems: 'center', gap: 26, fontFamily: FUENTE, fontWeight: 800, fontSize: L.v ? 96 : 72, color: 'white'}}>
        <Img src={staticFile('logo.png')} style={{width: L.v ? 130 : 100, height: L.v ? 130 : 100}} />loveLyrics
      </div>
    </AbsoluteFill>
  );
};
