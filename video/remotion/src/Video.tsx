// Vídeo de presentación de loveLyrics (receta video-proyecto v4). Lee el guion de src/guion.json (copiado de la tabla de la
// tarjeta nyje7q del planificador por herramientas/guion.js; voz y tiempos de cada palabra por herramientas/voz.py) y los
// clips de public/capturas/<clip>.mp4 + .json (cortados de las tomas de OBS por herramientas/cortar.js, con el ratón).
// Una escena = una fila del guion; dentro, 2-3 planos de 1,5-3 s. La misma composición sirve en vertical (1080x1920) y en
// horizontal (1920x1080): las medidas salen de useVideoConfig(). Props: ids = escenas que entran (corte de 15 s), pad.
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
const TRANS = guion.trans ?? 8;
// marca: degradado del logo (rosa → violeta), fondo morado muy oscuro, tipografía Outfit (OFL, public/fuentes)
export const C = {rosa: '#e8457c', rosaClaro: '#ff6eb4', violeta: '#7c3aed', lila: '#c084fc', fondo: '#12061f'};
const FUENTE = 'Outfit, "Segoe UI", Arial, sans-serif';
const fuente = new FontFace('Outfit', `url(${staticFile('fuentes/Outfit.ttf')}) format('truetype')`, {weight: '100 900'});
const esperaFuente = delayRender('fuente Outfit');
fuente.load().then(() => { document.fonts.add(fuente); continueRender(esperaFuente); }, () => continueRender(esperaFuente));

// ---------- tiempos (los mismos en herramientas/tiempos.js) ----------
type Escena = (typeof guion.escenas)[number];
const nn = (n: number) => String(n).padStart(2, '0');
export const framesDe = (e: Escena, pad = 0.35) => Math.round(Math.max(e.vozSeg + pad, 1.5) * FPS);
const entrada = (e: Escena) => (e.anim === 'corte' ? null : e.anim === 'deslizar' ? 'slide' : 'fade');
const escenasDe = (ids?: number[]) => (ids ? ids.map((i) => guion.escenas.find((e) => e.escena === i)!) : guion.escenas);
export const duracionTotal = (ids?: number[], pad?: number) =>
  escenasDe(ids).reduce((a, e, i) => a + framesDe(e, pad) - (i > 0 && entrada(e) ? TRANS : 0), 0);
// inicio y fin de cada escena en el vídeo (para subir la música en el logo)
const inicios = (ids?: number[], pad?: number) => {
  let t = 0;
  return escenasDe(ids).map((e, i) => {
    if (i > 0 && entrada(e)) t -= TRANS;
    const r = {e, ini: t, fin: t + framesDe(e, pad)}; t += framesDe(e, pad); return r;
  });
};

// ---------- medidas según la orientación ----------
const useL = () => {
  const {width: W, height: H} = useVideoConfig();
  const v = H > W;
  return {W, H, v, cardW: v ? 1000 : 1150, cardY: v ? 860 : 545, tituloY: v ? 170 : 50, tituloTam: v ? 104 : 76,
    subY: v ? 1420 : H - 105, subTam: v ? 74 : 58};
};
const EscenaFrames = React.createContext<number | null>(null);
const useEscenaFrames = () => React.useContext(EscenaFrames);

// ---------- clips con cámara, cursor resaltado y clics ----------
type Clip = {dur: number; marcas: Record<string, number>; cursor: number[][]};
const CLIPS: Record<string, Clip> = {gancho, letra, icono, pestanas, minimizar, encima, arrastre} as any;
type Rect = {x: number; y: number; w: number};
// posición del ratón en el clip, suavizada (media de los últimos 0,4 s) para que la cámara no tiemble
const ratonEn = (c: Clip, t: number, suave = 0.4): [number, number] | null => {
  const ps = c.cursor.filter((p) => p[0] <= t && p[0] >= t - suave);
  if (!ps.length) { const p = [...c.cursor].reverse().find((q) => q[0] <= t) || c.cursor[0]; return p ? [p[1], p[2]] : null; }
  return [ps.reduce((a, p) => a + p[1], 0) / ps.length, ps.reduce((a, p) => a + p[2], 0) / ps.length];
};
const pulsaciones = (c: Clip) => c.cursor.filter((p, i) => p[3] && !(c.cursor[i - 1]?.[3])).map((p) => p[0]);
const ease = (x: number) => 0.5 - Math.cos(Math.min(1, Math.max(0, x)) * Math.PI) / 2;
const mezcla = (a: Rect, b: Rect, p: number): Rect => ({x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p});
// cámara: rectángulo fijo, de uno a otro (acercamiento suave), o siguiendo al ratón con un acercamiento
type Cam = Rect | ((p: number, t: number, raton: [number, number] | null) => Rect);
const de = (a: Rect, b: Rect): Cam => (p) => mezcla(a, b, ease(p));
const sigue = (desde: Rect, zoom: number, ar: number): Cam => (p, _t, r) => {
  const w = 1920 / zoom, h = w * ar;
  const obj = r ? {x: r[0] - w / 2, y: r[1] - h / 2, w} : {x: desde.x + (desde.w - w) / 2, y: desde.y, w};
  return mezcla(desde, obj, ease(p * 2.5));
};

const Toma: React.FC<{clip: string; desde?: number; vel?: number; cam: Cam; ar?: number; w?: number; filtro?: string;
  cursor?: boolean; radio?: number; dur?: number;
  encima?: (pos: (x: number, y: number) => [number, number], t: number, k: number) => React.ReactNode}> =
  ({clip, desde = 0, vel = 1, cam, ar, w, filtro, cursor = true, radio = 34, dur = 60, encima: sobre}) => {
    const f = useCurrentFrame(), L = useL();
    const W = w ?? L.cardW, AR = ar ?? (L.v ? 0.72 : 0.5625), H = W * AR;
    const c = CLIPS[clip], t = desde + (f / FPS) * vel;
    const r0 = typeof cam === 'function' ? cam(Math.min(1, f / (dur * FPS)), t, ratonEn(c, t)) : cam;
    // la cámara no sale de la captura y respeta la proporción del plano
    const cw = Math.min(1920, Math.max(200, r0.w)), ch = cw * AR;
    const x = Math.min(1920 - cw, Math.max(0, r0.x)), y = Math.min(Math.max(0, 1080 - ch), Math.max(0, r0.y));
    const k = W / cw;
    const pos = (px: number, py: number): [number, number] => [(px - x) * k, (py - y) * k];
    const rc = ratonEn(c, t, 0.08);
    const clicT = pulsaciones(c).filter((s) => s <= t && t - s < 0.7).pop();
    return (
      <div style={{width: W, height: H, borderRadius: radio, overflow: 'hidden', position: 'relative', background: '#000',
        boxShadow: `0 40px 90px rgba(0,0,0,.6), 0 0 0 3px rgba(255,255,255,.07), 0 0 60px ${C.violeta}55`}}>
        <OffthreadVideo src={staticFile(`capturas/${clip}.mp4`)} muted startFrom={Math.round(desde * FPS)} playbackRate={vel}
          style={{position: 'absolute', left: -x * k, top: -y * k, width: 1920 * k, height: 1080 * k, maxWidth: 'none', filter: filtro}} />
        {sobre ? sobre(pos, t, k) : null}
        {cursor && rc ? (() => {
          const [px, py] = pos(rc[0], rc[1]);
          if (px < -40 || py < -40 || px > W + 40 || py > H + 40) return null;
          const onda = clicT != null ? (t - clicT) / 0.7 : -1;
          return (<>
            <div style={{position: 'absolute', left: px - 34, top: py - 34, width: 68, height: 68, borderRadius: '50%',
              background: `${C.rosaClaro}44`, border: `4px solid ${C.rosaClaro}`, boxShadow: `0 0 24px ${C.rosa}`}} />
            {onda >= 0 ? <div style={{position: 'absolute', left: px - 34 - 90 * onda, top: py - 34 - 90 * onda,
              width: 68 + 180 * onda, height: 68 + 180 * onda, borderRadius: '50%', border: `6px solid ${C.rosaClaro}`,
              opacity: 1 - onda}} /> : null}
          </>);
        })() : null}
      </div>
    );
  };

// ---------- piezas ----------
const Fondo: React.FC<{gris?: boolean}> = ({gris}) => {
  const f = useCurrentFrame(), L = useL();
  if (gris) return <AbsoluteFill style={{background: 'linear-gradient(160deg,#1c1b22,#060608)'}} />;
  const a = Math.sin(f / 50), b = Math.cos(f / 65);
  return (
    <AbsoluteFill style={{background: C.fondo, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: L.W * (0.1 + 0.08 * a) - 500, top: L.H * 0.2 - 500, width: 1000, height: 1000,
        borderRadius: '50%', background: C.rosa, filter: 'blur(220px)', opacity: 0.45}} />
      <div style={{position: 'absolute', left: L.W * (0.85 + 0.06 * b) - 550, top: L.H * 0.75 - 550, width: 1100, height: 1100,
        borderRadius: '50%', background: C.violeta, filter: 'blur(240px)', opacity: 0.55}} />
    </AbsoluteFill>
  );
};

const Titular: React.FC<{texto: string; retraso?: number; tam?: number}> = ({texto, retraso = 3, tam}) => {
  const f = useCurrentFrame(), L = useL();
  const s = spring({frame: f - retraso, fps: FPS, config: {damping: 15, stiffness: 140}});
  return (
    <div style={{position: 'absolute', left: L.v ? 60 : 90, right: L.v ? 60 : 90, top: L.tituloY, textAlign: 'center',
      fontFamily: FUENTE, fontWeight: 800, fontSize: tam ?? L.tituloTam, lineHeight: 1.04, color: 'white', letterSpacing: -1.5,
      opacity: s, transform: `translateY(${(1 - s) * 50}px) scale(${0.92 + 0.08 * s})`,
      textShadow: `0 6px 30px rgba(0,0,0,.55), 0 0 40px ${C.rosa}77`}}>{texto}</div>
  );
};

const Etiqueta: React.FC<{texto: string; retraso: number; style?: React.CSSProperties}> = ({texto, retraso, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - retraso, fps: FPS, config: {damping: 13}});
  return <div style={{position: 'absolute', padding: '12px 30px', borderRadius: 999, color: 'white', fontFamily: FUENTE,
    fontWeight: 700, fontSize: 42, opacity: s, transform: `scale(${0.6 + 0.4 * s})`, whiteSpace: 'nowrap',
    background: `linear-gradient(90deg, ${C.rosa}, ${C.violeta})`, boxShadow: `0 10px 30px ${C.rosa}66`, ...style}}>{texto}</div>;
};

// tarjeta centrada (los planos van dentro); entra con un pequeño golpe de escala en cada corte de plano
const Centro: React.FC<{children: React.ReactNode; dy?: number; golpe?: boolean}> = ({children, dy = 0, golpe = true}) => {
  const f = useCurrentFrame(), L = useL();
  const g = golpe ? interpolate(f, [0, 5], [1.035, 1], {extrapolateRight: 'clamp'}) : 1;
  return <div style={{position: 'absolute', left: 0, right: 0, top: L.cardY + dy, display: 'flex', justifyContent: 'center',
    transform: `translateY(-50%) scale(${g})`}}>{children}</div>;
};

// reparte la escena en planos: pesos → duraciones; cada plano recibe su número y su duración en segundos
const Planos: React.FC<{pesos: number[]; children: (i: number, dur: number) => React.ReactNode}> = ({pesos, children}) => {
  const cfg = useVideoConfig(), n = useEscenaFrames() ?? cfg.durationInFrames, tot = pesos.reduce((a, b) => a + b, 0);
  let a = 0;
  return (<>{pesos.map((p, i) => {
    const d = i === pesos.length - 1 ? n - a : Math.round((n * p) / tot);
    const el = <Sequence key={i} from={a} durationInFrames={d} layout="none">{children(i, d / FPS)}</Sequence>;
    a += d; return el;
  })}</>);
};

// subtítulos palabra por palabra (tiempos de edge-tts): grupos de hasta 3 palabras, la que suena resaltada
const Subtitulos: React.FC<{e: Escena}> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), t = f / FPS;
  const ps = ((e as any).palabras || []) as {t: number; d: number; w: string}[];
  if (!ps.length) return null;
  const grupos: (typeof ps)[] = [];
  for (const p of ps) {
    const g = grupos[grupos.length - 1];
    const largo = g ? g.map((x) => x.w).join(' ').length + p.w.length : 0;
    if (!g || g.length >= 3 || largo > 20 || /[.,:;…?!]$/.test(g[g.length - 1].w)) grupos.push([p]); else g.push(p);
  }
  const gi = grupos.findIndex((g, i) => t >= g[0].t - 0.05 && (i === grupos.length - 1
    ? t <= g[g.length - 1].t + g[g.length - 1].d + 0.3 : t < grupos[i + 1][0].t - 0.05));
  if (gi < 0) return null;
  const g = grupos[gi], s = interpolate(t - g[0].t, [-0.05, 0.08], [0.85, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: L.subY, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800,
      fontSize: L.subTam, lineHeight: 1.15, transform: `translateY(-50%) scale(${s})`, display: 'flex', flexWrap: 'wrap',
      justifyContent: 'center', columnGap: '0.5em'}}>
      {g.map((p, i) => {
        const on = t >= p.t - 0.03 && t < p.t + p.d + 0.12;
        return <span key={i} style={{display: 'inline-block', color: on ? C.rosaClaro : 'white',
          transform: `scale(${on ? 1.06 : 1})`, WebkitTextStroke: '10px #0a0410', paintOrder: 'stroke fill',
          textShadow: on ? `0 0 30px ${C.rosa}` : '0 4px 16px rgba(0,0,0,.7)'}}>{p.w}</span>;
      })}
    </div>
  );
};

const Sfx: React.FC<{src: string; en?: number; vol?: number}> = ({src, en = 0, vol = 0.6}) => (
  <Sequence from={Math.max(0, Math.round(en))} layout="none"><Audio src={staticFile(`audio/${src}`)} volume={vol} /></Sequence>
);

// ---------- regiones de las capturas (px de la toma 1920x1080 de la Kamvas) ----------
const PANTALLA: Rect = {x: 0, y: 0, w: 1920};
const LETRA_PAINT: Rect = {x: 230, y: 190, w: 1460};     // la letra sobre Paint (x 210-1710, y 300-750)
const LETRA_LINEA: Rect = {x: 470, y: 330, w: 980};      // la frase del centro
const REPRODUCTOR: Rect = {x: 20, y: 150, w: 1700};      // el vídeo de la demo con la letra encima
const ICONO_PX: [number, number] = [1696, 93];
const VENTANA: Rect = {x: 1190, y: 100, w: 560};         // ventana del complemento (x 1230-1690)
const ENCONTRADA: Rect = {x: 1215, y: 170, w: 470};      // «Letra encontrada · Aurora Demo – Brilla en la pantalla · LRCLIB»
const BUSCADOR: Rect = {x: 380, y: 120, w: 1150};        // pestañas y cuadro de búsqueda
const TAREAS_PX: [number, number] = [1260, 1044];

// ---------- escenas ----------
type P = {e: Escena};
// 1 · Gancho: Paint vacío y, de golpe, la letra encima (golpe + destello); luego acercamiento a la frase
const E1: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), pop = Math.round((gancho.marcas.gancho ?? 0.6) * FPS);
  const flash = interpolate(f, [pop, pop + 2, pop + 10], [0, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const punch = interpolate(f, [pop, pop + 3, pop + 12], [1, 1.07, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (<>
    <Fondo />
    <div style={{transform: `scale(${punch})`, position: 'absolute', inset: 0}}>
      <Planos pesos={[1.9, 2.4]}>{(i, d) => i === 0
        ? <Centro golpe={false}><Toma clip="gancho" cam={LETRA_PAINT} dur={d} cursor={false} /></Centro>
        : <Centro><Toma clip="gancho" desde={1.9} cam={de(LETRA_PAINT, LETRA_LINEA)} dur={d} cursor={false} /></Centro>}
      </Planos>
    </div>
    <Titular texto={e.texto} retraso={pop} />
    <AbsoluteFill style={{background: 'white', opacity: flash}} />
    <Sfx src="golpe.wav" en={pop - 1} vol={0.9} />
  </>);
};

// 2 · Antes: pestañas y búsqueda en blanco y negro, detalle del cuadro de búsqueda y aspa roja
const E2: React.FC<P> = ({e}) => {
  const esc = pestanas.marcas.escribe ?? 2.8;
  return (<>
    <Fondo gris />
    <Planos pesos={[1.3, 1.6, 1.5]}>{(i, d) => i === 0
      ? <Centro><Toma clip="pestanas" desde={0.4} cam={PANTALLA} dur={d} filtro="grayscale(1)" cursor={false} /></Centro>
      : i === 1
        ? <Centro><Toma clip="pestanas" desde={esc + 0.3} cam={de(BUSCADOR, {x: 420, y: 150, w: 760})} dur={d} filtro="grayscale(1)" cursor={false} /></Centro>
        : <Centro><Aspa><Toma clip="pestanas" desde={esc + 4} cam={{x: 200, y: 100, w: 1500}} dur={d} filtro="grayscale(1) blur(1px)" cursor={false} /></Aspa></Centro>}
    </Planos>
    <Titular texto={e.texto} />
  </>);
};
const Aspa: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame(), L = useL(), W = L.cardW, H = W * (L.v ? 0.72 : 0.5625);
  const s = interpolate(f, [8, 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const tb = f > 16 ? Math.sin(f * 2.3) * 5 : 0;
  return (<div style={{position: 'relative'}}>{children}
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, transform: `translate(${tb}px,${-tb}px)`}}>
      <line x1={W * 0.15} y1={H * 0.15} x2={W * (0.15 + 0.7 * s)} y2={H * (0.15 + 0.7 * s)} stroke="#ff2d3d" strokeWidth={34} strokeLinecap="round" />
      <line x1={W * 0.85} y1={H * 0.15} x2={W * (0.85 - 0.7 * s)} y2={H * (0.15 + 0.7 * s)} stroke="#ff2d3d" strokeWidth={34} strokeLinecap="round" />
    </svg></div>);
};

// 3 · Complemento: el navegador con la demo y el ratón que va al icono; acercamiento al icono con el clic
const E3: React.FC<P> = ({e}) => {
  const clic = pulsaciones(icono)[0] ?? 2.2, L = useL(), n = useEscenaFrames()!;
  const p2 = Math.round((n * 2.1) / 4.7);
  return (<>
    <Fondo />
    <Planos pesos={[2.1, 2.6]}>{(i, d) => i === 0
      ? <Centro><Toma clip="icono" desde={clic - 2.1} cam={PANTALLA} dur={d} /></Centro>
      : <Centro><Toma clip="icono" desde={clic - 0.6} dur={d}
          cam={de({x: 1100, y: 0, w: 820}, {x: ICONO_PX[0] - 260, y: 0, w: 520})} /></Centro>}
    </Planos>
    <Sequence from={p2} layout="none">
      <Sfx src="clic.wav" en={0.6 * FPS} vol={0.8} />
      <Etiqueta texto="Edge" retraso={22} style={{left: L.v ? 170 : 520, top: L.v ? 1240 : 930}} />
      <Etiqueta texto="Chrome" retraso={30} style={{right: L.v ? 170 : 520, top: L.v ? 1240 : 930}} />
    </Sequence>
    <Titular texto={e.texto} />
  </>);
};

// 4 · Reconoce: la ventana del complemento y detalle de «Aurora Demo – Brilla en la pantalla» subrayado
const E4: React.FC<P> = ({e}) => {
  const clic = pulsaciones(icono)[0] ?? 2.2;
  return (<>
    <Fondo />
    <Planos pesos={[1.8, 2.3]}>{(i, d) => i === 0
      ? <Centro><Toma clip="icono" desde={clic + 0.6} cam={de({x: 900, y: 40, w: 1000}, VENTANA)} dur={d} cursor={false} /></Centro>
      : <Centro><Toma clip="icono" desde={clic + 2.4} cam={ENCONTRADA} dur={d} cursor={false}
          encima={(pos) => <Subrayado pos={pos} />} /></Centro>}
    </Planos>
    <Titular texto={e.texto} />
  </>);
};
const Subrayado: React.FC<{pos: (x: number, y: number) => [number, number]}> = ({pos}) => {
  const f = useCurrentFrame(), u = interpolate(f, [6, 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const [x0, y] = pos(1240, 246), [x1] = pos(1625, 246);
  return <div style={{position: 'absolute', left: x0, top: y, width: (x1 - x0) * u, height: 10, borderRadius: 5,
    background: C.rosaClaro, boxShadow: `0 0 20px ${C.rosa}`}} />;
};

// 5 · La letra al momento: la demo con la letra encima y acercamiento a la frase que suena
const E5: React.FC<P> = ({e}) => (<>
  <Fondo />
  <Planos pesos={[2.2, 2.6]}>{(i, d) => i === 0
    ? <Centro><Toma clip="letra" desde={0.5} cam={REPRODUCTOR} dur={d} cursor={false} /></Centro>
    : <Centro><Toma clip="letra" desde={3} cam={de({x: 300, y: 260, w: 1300}, {x: 420, y: 330, w: 1000})} dur={d} cursor={false} /></Centro>}
  </Planos>
  <Titular texto={e.texto} />
</>);

// 6 · Encima de todo: el navegador se minimiza y la letra sigue sobre Paint; el ratón baja al navegador de la barra
const E6: React.FC<P> = ({e}) => {
  const tar = encima.marcas.tareas ?? 5.8;
  return (<>
    <Fondo />
    <Planos pesos={[2.4, 3.3]}>{(i, d) => i === 0
      ? <Centro><Toma clip="minimizar" desde={0.2} cam={PANTALLA} dur={d} cursor={false} /></Centro>
      : <Centro><Toma clip="encima" desde={tar + 0.4} cam={de({x: 300, y: 250, w: 1500}, {x: TAREAS_PX[0] - 560, y: 400, w: 1120})} dur={d}
          encima={(pos) => { const [x, y] = pos(TAREAS_PX[0], TAREAS_PX[1]); return <Etiqueta texto="navegador minimizado" retraso={18}
            style={{left: x - 250, top: y - 120, fontSize: 34, padding: '8px 22px'}} />; }} /></Centro>}
    </Planos>
    <Titular texto={e.texto} />
  </>);
};

// 7 · Muévela: el arrastre (a 1,5x), primero la pantalla entera con el trazo y luego la cámara siguiendo al ratón
const E7: React.FC<P> = ({e}) => {
  const ar = useL().v ? 0.72 : 0.5625;
  return (<>
    <Fondo />
    <Planos pesos={[2.6, 3.4]}>{(i, d) => i === 0
      ? <Centro><Toma clip="arrastre" desde={0.4} vel={1.5} cam={PANTALLA} dur={d} encima={(pos, t) => <Trazo pos={pos} t={t} />} /></Centro>
      : <Centro><Toma clip="arrastre" desde={0.4 + 2.6 * 1.5} vel={1.5} cam={sigue(PANTALLA, 1.6, ar)} dur={d}
          encima={(pos, t) => <Trazo pos={pos} t={t} />} /></Centro>}
    </Planos>
    <Titular texto={e.texto} />
  </>);
};
const Trazo: React.FC<{pos: (x: number, y: number) => [number, number]; t: number}> = ({pos, t}) => {
  const pts = arrastre.cursor.filter((p) => p[3] && p[0] <= t).map((p) => pos(p[1], p[2]).join(','));
  return <svg style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible'}}>
    <polyline points={pts.join(' ')} fill="none" stroke={C.rosaClaro} strokeWidth={6} strokeDasharray="14 10" strokeLinecap="round"
      style={{filter: `drop-shadow(0 0 8px ${C.rosa})`}} /></svg>;
};

// 8 · Resumen: tres planos seguidos que se quedan apilados (reconoce · letra · siempre encima)
const E8: React.FC<P> = ({e}) => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames()!, paso = Math.round(n / 3);
  const clic = pulsaciones(icono)[0] ?? 2.2;
  const items = [
    {clip: 'icono', desde: clic - 0.5, cam: {x: ICONO_PX[0] - 330, y: 40, w: 660}, label: 'Reconoce'},
    {clip: 'icono', desde: clic + 2.4, cam: {x: 1205, y: 175, w: 500}, label: 'Letra al momento'},
    {clip: 'encima', desde: 1, cam: {x: 230, y: 290, w: 1460}, label: 'Siempre encima'},
  ];
  const w = L.v ? 980 : 580, ar = L.v ? 0.3 : 0.45;
  return (<>
    <Fondo />
    {items.map((it, i) => {
      const s = spring({frame: f - i * paso, fps: FPS, config: {damping: 15}});
      const top = L.v ? 380 + i * 330 : 400, left = L.v ? 50 : 40 + i * 620;
      return f < i * paso ? null : (
        <div key={i} style={{position: 'absolute', left, top, opacity: s, transform: `translateX(${(1 - s) * 240}px)`}}>
          <Sequence from={i * paso} layout="none">
            <Toma clip={it.clip} desde={it.desde} cam={it.cam} w={w} ar={ar} radio={26} cursor={false} />
          </Sequence>
          <Etiqueta texto={it.label} retraso={i * paso + 6} style={{left: 14, top: 14, fontSize: 34, padding: '6px 22px'}} />
          {i > 0 ? <Sfx src="zas.wav" en={i * paso} vol={0.35} /> : null}
        </div>
      );
    })}
    <Titular texto={e.texto} tam={L.v ? 80 : 64} />
  </>);
};

// 9 · Logo: anillo que se abre, logo con rebote y destello sonoro; luego el nombre
const E9: React.FC<P> = () => {
  const f = useCurrentFrame(), L = useL();
  const s = spring({frame: f - 4, fps: FPS, config: {damping: 9, stiffness: 90}});
  const anillo = interpolate(f, [0, 40], [0.3, 1.7], {extrapolateRight: 'clamp'});
  const brillo = interpolate(f, [0, 10, 40], [0, 1, 0.2], {extrapolateRight: 'clamp'});
  const tam = L.v ? 380 : 300;
  return (<>
    <Fondo />
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', transform: `translateY(${L.v ? -170 : -90}px)`}}>
      <div style={{position: 'absolute', width: 700, height: 700, borderRadius: '50%', border: `14px solid ${C.rosaClaro}`,
        transform: `scale(${anillo})`, opacity: brillo, boxShadow: `0 0 120px ${C.rosa}`}} />
      <Img src={staticFile('logo.png')} style={{width: tam * s, height: tam * s, filter: `drop-shadow(0 0 60px ${C.rosa})`}} />
    </AbsoluteFill>
    <div style={{position: 'absolute', left: 0, right: 0, top: L.v ? 1150 : 740, textAlign: 'center', fontFamily: FUENTE, fontWeight: 800,
      fontSize: L.v ? 150 : 120, color: 'white', letterSpacing: -3, opacity: spring({frame: f - 14, fps: FPS})}}>
      love<span style={{background: `linear-gradient(90deg, ${C.rosaClaro}, ${C.lila})`, WebkitBackgroundClip: 'text', color: 'transparent'}}>Lyrics</span>
    </div>
    <Sfx src="brillo.wav" en={3} vol={0.55} />
  </>);
};

// 10 · Cierre: «Muy pronto en Edge y Chrome» y la cuenta de TikTok (no está publicado: sin botón de instalar)
const E10: React.FC<P> = () => {
  const f = useCurrentFrame(), L = useL(), n = useEscenaFrames()!;
  const negro = interpolate(f, [n - 15, n], [0, 1], {extrapolateLeft: 'clamp'});
  const cuenta = Math.round(n * 0.42);
  const sc = spring({frame: f - cuenta, fps: FPS, config: {damping: 12}});
  return (<>
    <AbsoluteFill><OffthreadVideo src={staticFile('capturas/encima.mp4')} muted startFrom={30}
      style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(30px) brightness(.35) saturate(1.3)'}} /></AbsoluteFill>
    <Img src={staticFile('logo.png')} style={{position: 'absolute', left: L.W / 2 - 90, top: L.v ? 200 : 60, width: 180, height: 180}} />
    <div style={{position: 'absolute', left: 60, right: 60, top: L.v ? 470 : 280, textAlign: 'center', color: 'white', fontFamily: FUENTE,
      fontWeight: 800, fontSize: L.v ? 118 : 96, lineHeight: 1.05, textShadow: `0 0 40px ${C.rosa}88`}}>
      <Linea t="Muy pronto en" d={0} />
      <div style={{background: `linear-gradient(90deg, ${C.rosaClaro}, ${C.lila})`, WebkitBackgroundClip: 'text', color: 'transparent'}}>
        <Linea t="Edge y Chrome" d={5} /></div>
    </div>
    <div style={{position: 'absolute', left: L.W / 2 - (L.v ? 440 : 480), width: L.v ? 880 : 960, top: L.v ? 900 : 590,
      opacity: sc, transform: `scale(${0.8 + 0.2 * sc})`, borderRadius: 40, padding: '34px 40px', textAlign: 'center',
      background: 'rgba(255,255,255,.08)', border: `3px solid ${C.rosaClaro}`, backdropFilter: 'blur(10px)',
      boxShadow: `0 20px 60px rgba(0,0,0,.5), 0 0 50px ${C.rosa}55`, fontFamily: FUENTE, color: 'white'}}>
      <div style={{fontSize: L.v ? 54 : 46, fontWeight: 700}}>Sígueme en TikTok</div>
      <div style={{fontSize: L.v ? 86 : 74, fontWeight: 800, marginTop: 6, background: `linear-gradient(90deg, ${C.rosaClaro}, ${C.lila})`,
        WebkitBackgroundClip: 'text', color: 'transparent'}}>@francodiazb</div>
      <div style={{fontSize: L.v ? 40 : 34, fontWeight: 500, marginTop: 10, opacity: 0.85}}>un enfermero maker · pruébalo el primero</div>
    </div>
    <Sfx src="zas.wav" en={cuenta - 3} vol={0.4} />
    <AbsoluteFill style={{background: '#000', opacity: negro}} />
  </>);
};
const Linea: React.FC<{t: string; d: number}> = ({t, d}) => {
  const f = useCurrentFrame(), s = spring({frame: f - d, fps: FPS, config: {damping: 16}});
  return <div style={{opacity: s, transform: `translateY(${(1 - s) * 60}px)`}}>{t}</div>;
};

const ESCENAS: Record<number, React.FC<P>> = {1: E1, 2: E2, 3: E3, 4: E4, 5: E5, 6: E6, 7: E7, 8: E8, 9: E9, 10: E10};

export type VideoProps = {ids?: number[]; pad?: number};
export const Video: React.FC<VideoProps> = ({ids, pad}) => {
  const tl = inicios(ids, pad), total = duracionTotal(ids, pad);
  const logo = tl.find((x) => x.e.escena === 9);
  // música 18-20 dB bajo la voz (×0,045 ≈ −38 LUFS con la voz a −19), más alta en el logo; entra y sale con fundido
  const musica = (f: number) => {
    const base = logo && f >= logo.ini + 6 && f < logo.fin ? 0.09 : 0.045;
    return base * interpolate(f, [0, 4, total - 25, total], [0.6, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  };
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <TransitionSeries>
        {tl.map(({e}, i) => {
          const Comp = ESCENAS[e.escena], t = i > 0 ? entrada(e) : null, n = framesDe(e, pad);
          return (
            <React.Fragment key={e.escena}>
              {t ? <TransitionSeries.Transition presentation={t === 'slide' ? slide({direction: 'from-right'}) : fade()}
                timing={linearTiming({durationInFrames: TRANS})} /> : null}
              <TransitionSeries.Sequence durationInFrames={n}>
                <EscenaFrames.Provider value={n}>
                  <Comp e={e} />
                  <Subtitulos e={e} />
                  <Audio src={staticFile(`voz/escena-${nn(e.escena)}.mp3`)} />
                  {t ? <Sfx src="zas.wav" vol={0.45} /> : null}
                </EscenaFrames.Provider>
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}
      </TransitionSeries>
      <Audio src={staticFile('audio/musica.mp3')} volume={musica} />
    </AbsoluteFill>
  );
};

// Portada (miniatura): el gancho con la letra sobre Paint, el titular y el logo, en la orientación de la composición
export const Portada: React.FC = () => {
  const L = useL();
  return (
    <AbsoluteFill>
      <Fondo />
      <div style={{position: 'absolute', left: 0, right: 0, top: L.v ? 820 : 560, display: 'flex', justifyContent: 'center',
        transform: 'translateY(-50%)'}}>
        <Toma clip="gancho" desde={2.4} cam={LETRA_PAINT} cursor={false} w={L.v ? 1000 : 1150} ar={L.v ? 0.72 : 0.5} />
      </div>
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
