// Vídeo de presentación de loveLyrics (1080x1920, 30 fps). Lee el guion de src/guion.json (copiado de la tarjeta
// «Vídeo de presentación del proyecto» del planificador) y las capturas de public/capturas (toma de OBS en la Kamvas 13).
import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import guion from './guion.json';

export const FPS = 30;
export const TRANS = 12; // 0,4 s
const ROSA = '#ff6eb4', VIOLETA = '#7c3aed';
const FUENTE = '"Segoe UI", "Segoe UI Variable Display", Arial, sans-serif';

type Escena = (typeof guion.escenas)[number];
const nn = (n: number) => String(n).padStart(2, '0');
export const framesDe = (e: Escena) => Math.round(Math.max(e.dur, e.vozSeg + 0.3) * FPS);
// transición de ENTRADA de cada escena según su columna anim
const entrada = (e: Escena) => (e.anim === 'corte' ? null : e.anim === 'deslizar' ? 'slide' : 'fade');
export const duracionTotal = () =>
  guion.escenas.reduce((a, e, i) => a + framesDe(e) - (i > 0 && entrada(e) ? TRANS : 0), 0);

// ---------- piezas ----------
const Fondo: React.FC<{gris?: boolean}> = ({gris}) => {
  const f = useCurrentFrame();
  const a = 135 + Math.sin(f / 40) * 15;
  return <AbsoluteFill style={{background: gris ? 'linear-gradient(160deg,#1b1b1f,#050506)'
    : `linear-gradient(${a}deg, #3b0f5c 0%, #17052a 45%, #050208 100%)`}} />;
};

// Recorte de la captura (coordenadas en píxeles de la toma 1920x1080) dibujado en una tarjeta de ancho w
type Rect = {x: number; y: number; w: number; h: number};
const Recorte: React.FC<{src: string; r: Rect; w: number; desde?: number; filtro?: string; radio?: number;
  zoom?: number; sombra?: boolean}> = ({src, r, w, desde = 0, filtro, radio = 36, zoom = 1, sombra = true}) => {
  const k = w / r.w, h = r.h * k;
  return (
    <div style={{width: w, height: h, borderRadius: radio, overflow: 'hidden', position: 'relative',
      boxShadow: sombra ? '0 40px 90px rgba(0,0,0,.65), 0 0 0 2px rgba(255,255,255,.08)' : undefined,
      transform: `scale(${zoom})`}}>
      <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(desde * FPS)}
        style={{position: 'absolute', left: -r.x * k, top: -r.y * k, width: 1920 * k, height: 1080 * k,
          maxWidth: 'none', filter: filtro}} />
    </div>
  );
};

const Titular: React.FC<{texto: string; arriba?: boolean; retraso?: number; tam?: number}> = ({texto, arriba, retraso = 6, tam = 112}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const s = spring({frame: f - retraso, fps, config: {damping: 16, stiffness: 120}});
  return (
    <div style={{position: 'absolute', left: 60, right: 60, [arriba ? 'top' : 'bottom']: arriba ? 170 : 210,
      textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: tam, lineHeight: 1.05, color: 'white',
      letterSpacing: -2, opacity: s, transform: `translateY(${(1 - s) * 80}px) scale(${0.9 + 0.1 * s})`,
      textShadow: `0 6px 30px rgba(0,0,0,.6), 0 0 40px ${ROSA}88`}}>{texto}</div>
  );
};

const Etiqueta: React.FC<{texto: string; retraso: number; style?: React.CSSProperties}> = ({texto, retraso, style}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const s = spring({frame: f - retraso, fps, config: {damping: 14}});
  return <div style={{position: 'absolute', padding: '14px 34px', borderRadius: 999, background: 'rgba(255,255,255,.12)',
    border: `2px solid ${ROSA}`, color: 'white', fontFamily: FUENTE, fontWeight: 700, fontSize: 46, opacity: s,
    transform: `scale(${0.6 + 0.4 * s})`, backdropFilter: 'blur(8px)', ...style}}>{texto}</div>;
};

// Círculo de luz que late sobre un punto (coordenadas dentro de la tarjeta)
const Aro: React.FC<{x: number; y: number; r: number; desde: number}> = ({x, y, r, desde}) => {
  const f = useCurrentFrame();
  if (f < desde) return null;
  const p = (f - desde) / 30;
  const o = interpolate(f - desde, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
  const rr = r * (1 + 0.12 * Math.sin(p * Math.PI * 2));
  return <div style={{position: 'absolute', left: x - rr, top: y - rr, width: rr * 2, height: rr * 2, borderRadius: '50%',
    border: `8px solid ${ROSA}`, boxShadow: `0 0 50px ${ROSA}, inset 0 0 30px ${ROSA}66`, opacity: o}} />;
};

const Centro: React.FC<{children: React.ReactNode; y?: number}> = ({children, y = 0}) => (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', transform: `translateY(${y}px)`}}>{children}</AbsoluteFill>
);

// ---------- escenas ----------
const LETRA: Rect = {x: 300, y: 330, w: 1320, h: 600};      // la letra flotando sobre el vídeo
const NAVEGADOR: Rect = {x: 0, y: 0, w: 1920, h: 1008};     // ventana entera sin la barra de tareas
const POPUP: Rect = {x: 1150, y: 100, w: 520, h: 330};      // ventana del icono: canción detectada

const E1 = () => {
  const f = useCurrentFrame(), durationInFrames = framesDe(guion.escenas[0]);
  const zoom = interpolate(f, [0, durationInFrames], [1, 1.08]);
  const golpe = interpolate(f, [0, 4, 14], [1.25, 0.96, 1], {extrapolateRight: 'clamp'});
  const halo = 0.55 + 0.25 * Math.sin(f / 5);
  return (<>
    <Fondo />
    <Centro y={-140}>
      <div style={{position: 'absolute', width: 1100, height: 700, borderRadius: '50%', background: ROSA,
        filter: 'blur(140px)', opacity: halo}} />
      <Recorte src="capturas/escena-01.mp4" r={LETRA} w={994} zoom={zoom * golpe} />
    </Centro>
    <Titular texto={guion.escenas[0].texto} retraso={2} />
  </>);
};

const E2 = () => {
  const f = useCurrentFrame(), durationInFrames = framesDe(guion.escenas[1]);
  const xIn = durationInFrames - 42;
  const s = interpolate(f, [xIn, xIn + 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const temblor = f > xIn ? Math.sin(f * 2.3) * 6 : 0;
  return (<>
    <Fondo gris />
    <Centro y={60}>
      <div style={{position: 'relative'}}>
        <div style={{position: 'absolute', left: 60, top: -120, opacity: .35, transform: 'rotate(-4deg)'}}>
          <Recorte src="capturas/escena-02.mp4" r={NAVEGADOR} w={900} filtro="grayscale(1) blur(2px)" /></div>
        <div style={{position: 'absolute', left: -40, top: -60, opacity: .6, transform: 'rotate(3deg)'}}>
          <Recorte src="capturas/escena-02.mp4" r={NAVEGADOR} w={940} filtro="grayscale(1) blur(1px)" /></div>
        <Recorte src="capturas/escena-02.mp4" r={NAVEGADOR} w={980} filtro="grayscale(1) contrast(1.1)" />
        <svg width={980} height={551} style={{position: 'absolute', left: 0, top: 0, transform: `translate(${temblor}px,${-temblor}px)`}}>
          <line x1={120} y1={60} x2={120 + 740 * s} y2={60 + 430 * s} stroke="#ff2d3d" strokeWidth={34} strokeLinecap="round" />
          <line x1={860} y1={60} x2={860 - 740 * s} y2={60 + 430 * s} stroke="#ff2d3d" strokeWidth={34} strokeLinecap="round" />
        </svg>
      </div>
    </Centro>
    <Titular texto={guion.escenas[1].texto} arriba />
  </>);
};

const BARRA: Rect = {x: 1480, y: 48, w: 440, h: 92}; // primer plano de la barra del navegador con el icono
const E3 = () => {
  const k = 994 / BARRA.w; // icono en (1642,94) de la toma
  return (<>
    <Fondo />
    <Centro y={60}>
      <div style={{position: 'relative'}}>
        <Recorte src="capturas/escena-03.mp4" r={BARRA} w={994} />
        <Aro x={(1642 - BARRA.x) * k} y={(94 - BARRA.y) * k} r={95} desde={20} />
      </div>
    </Centro>
    <Etiqueta texto="Edge" retraso={40} style={{left: 160, top: 1500}} />
    <Etiqueta texto="Chrome" retraso={50} style={{right: 160, top: 1500}} />
    <Titular texto={guion.escenas[2].texto} arriba />
  </>);
};

const E4 = () => {
  const f = useCurrentFrame(), durationInFrames = framesDe(guion.escenas[3]);
  const zoom = interpolate(f, [0, durationInFrames], [1, 1.08]);
  const k = 994 / POPUP.w;
  // subrayado bajo «Luis Fonsi – Despacito» (x 1184-1455, y 250 en la toma), con la palabra «identifica»
  const t0 = Math.round(1.6 * FPS);
  const u = interpolate(f, [t0, t0 + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (<>
    <Fondo />
    <Centro y={40}>
      <div style={{position: 'relative', transform: `scale(${zoom})`}}>
        <Recorte src="capturas/escena-04.mp4" r={POPUP} w={994} desde={0.5} />
        <div style={{position: 'absolute', left: (1184 - POPUP.x) * k, top: (252 - POPUP.y) * k,
          width: (1455 - 1184) * k * u, height: 10, borderRadius: 5, background: ROSA, boxShadow: `0 0 20px ${ROSA}`}} />
      </div>
    </Centro>
    <Titular texto={guion.escenas[3].texto} arriba />
  </>);
};

const E5 = () => (<>
  <AbsoluteFill><OffthreadVideo src={staticFile('capturas/escena-05.mp4')} muted
    style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(40px) brightness(.45) saturate(1.3)'}} /></AbsoluteFill>
  <Centro y={-60}><Recorte src="capturas/escena-05.mp4" r={LETRA} w={1020} /></Centro>
  <Titular texto={guion.escenas[4].texto} arriba />
</>);

const E6 = () => {
  const k = 1000 / NAVEGADOR.w;
  return (<>
    <Fondo />
    <Centro y={40}>
      <div style={{position: 'relative'}}>
        <Recorte src="capturas/escena-06.mp4" r={NAVEGADOR} w={1000} radio={24} />
        {/* una sola pestaña: no hay que cambiar de pestaña */}
        <Aro x={(230 - NAVEGADOR.x) * k} y={30 * k} r={56} desde={30} />
      </div>
    </Centro>
    <Titular texto={guion.escenas[5].texto} arriba />
  </>);
};

// Pantalla dividida: en vertical, tres franjas (icono · canción · letra) en vez de tres columnas estrechas
const E7 = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const franjas: {src: string; r: Rect; label: string; desde: number}[] = [
    {src: 'capturas/escena-03.mp4', r: {x: 1440, y: 52, w: 420, h: 90}, label: 'Reconoce', desde: 0.5},
    {src: 'capturas/escena-04.mp4', r: {x: 1162, y: 175, w: 470, h: 100}, label: 'Letra', desde: 1},
    {src: 'capturas/escena-05.mp4', r: {x: 330, y: 540, w: 1260, h: 270}, label: 'Flotante', desde: 0},
  ];
  return (<>
    <Fondo />
    {franjas.map((c, i) => {
      const s = spring({frame: f - i * 5, fps, config: {damping: 15}});
      const top = 470 + i * 450;
      return (<div key={i} style={{position: 'absolute', left: 43, top, opacity: s, transform: `translateX(${(1 - s) * 300}px)`}}>
        <Recorte src={c.src} r={c.r} w={994} desde={c.desde} radio={28} />
        <Etiqueta texto={c.label} retraso={10 + i * 5} style={{left: 0, top: 994 * c.r.h / c.r.w + 18, position: 'absolute'}} />
        {i < 2 ? <div style={{position: 'absolute', left: 0, right: 0, top: 425, height: 2, background: 'rgba(255,255,255,.15)'}} /> : null}
      </div>);
    })}
    <Titular texto={guion.escenas[6].texto} arriba tam={84} />
  </>);
};

const ANCHO8: Rect = {x: 700, y: 40, w: 1220, h: 960};
const E8 = () => {
  const k = 994 / ANCHO8.w;
  return (<>
    <Fondo />
    <Centro y={40}>
      <div style={{position: 'relative'}}>
        <Recorte src="capturas/escena-08.mp4" r={ANCHO8} w={994} />
        <Aro x={(1642 - ANCHO8.x) * k} y={(94 - ANCHO8.y) * k} r={50} desde={36} />
      </div>
    </Centro>
    <Etiqueta texto="Edge" retraso={30} style={{left: 160, bottom: 260}} />
    <Etiqueta texto="Chrome" retraso={40} style={{right: 160, bottom: 260}} />
    <Titular texto={guion.escenas[7].texto} arriba />
  </>);
};

const E9 = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const s = spring({frame: f - 4, fps, config: {damping: 9, stiffness: 90}});
  const anillo = interpolate(f, [0, 40], [0.3, 1.6], {extrapolateRight: 'clamp'});
  const brillo = interpolate(f, [0, 10, 40], [0, 1, 0.25], {extrapolateRight: 'clamp'});
  return (<>
    <AbsoluteFill style={{background: '#000'}} />
    <Centro y={-120}>
      <div style={{position: 'absolute', width: 700, height: 700, borderRadius: '50%', border: `14px solid ${ROSA}`,
        transform: `scale(${anillo})`, opacity: brillo, boxShadow: `0 0 120px ${ROSA}`}} />
      <Img src={staticFile('logo.png')} style={{width: 360 * s, height: 360 * s, filter: `drop-shadow(0 0 60px ${ROSA})`}} />
    </Centro>
    <Titular texto={guion.escenas[8].texto} tam={150} retraso={14} />
  </>);
};

const E10 = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig(), durationInFrames = framesDe(guion.escenas[9]);
  const s = spring({frame: f - 14, fps, config: {damping: 12}});
  const negro = interpolate(f, [durationInFrames - 15, durationInFrames], [0, 1], {extrapolateLeft: 'clamp'});
  return (<>
    <AbsoluteFill><OffthreadVideo src={staticFile('capturas/escena-06.mp4')} muted startFrom={30}
      style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(.4)'}} /></AbsoluteFill>
    <Img src={staticFile('logo.png')} style={{position: 'absolute', left: 440, top: 200, width: 200, height: 200}} />
    <div style={{position: 'absolute', left: 60, right: 60, top: 640, textAlign: 'center', color: 'white', fontFamily: FUENTE,
      fontWeight: 900, fontSize: 124, lineHeight: 1.05, textShadow: `0 0 40px ${ROSA}88`}}>
      <Linea t="Añádelo a tu" d={0} /><Linea t="navegador" d={6} />
    </div>
    <div style={{position: 'absolute', left: 190, right: 190, top: 1120, padding: '34px 0', borderRadius: 999, textAlign: 'center',
      background: `linear-gradient(90deg, ${ROSA}, ${VIOLETA})`, color: 'white', fontFamily: FUENTE, fontWeight: 800, fontSize: 52,
      transform: `scale(${s})`, boxShadow: `0 20px 60px ${ROSA}66`}}>＋ Edge · Chrome</div>
    <AbsoluteFill style={{background: '#000', opacity: negro}} />
  </>);
};
const Linea: React.FC<{t: string; d: number}> = ({t, d}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const s = spring({frame: f - d, fps, config: {damping: 16}});
  return <div style={{opacity: s, transform: `translateY(${(1 - s) * 60}px)`}}>{t}</div>;
};

const ESCENAS = [E1, E2, E3, E4, E5, E6, E7, E8, E9, E10];

export const Video: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <TransitionSeries>
      {guion.escenas.map((e, i) => {
        const C = ESCENAS[i];
        const t = i > 0 ? entrada(e) : null;
        return (
          <React.Fragment key={e.escena}>
            {t ? <TransitionSeries.Transition presentation={t === 'slide' ? slide({direction: 'from-right'}) : fade()}
              timing={linearTiming({durationInFrames: TRANS})} /> : null}
            <TransitionSeries.Sequence durationInFrames={framesDe(e)}>
              <C />
              <Audio src={staticFile(`voz/escena-${nn(e.escena)}.mp3`)} />
            </TransitionSeries.Sequence>
          </React.Fragment>
        );
      })}
    </TransitionSeries>
  </AbsoluteFill>
);
