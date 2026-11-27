// Vídeo de la canción de demostración «Aurora Demo – Brilla en la pantalla» (inventada) para la página video\demo\.
// Solo imagen (la página lo reproduce silenciado): ciudad de neón con ventanas que se encienden y un ecualizador a 120 ppm.
// Se renderiza una vez a ..\demo\cancion.mp4 (ver herramientas\LEEME.md). Sin letra: la letra la pone loveLyrics.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, random, interpolate} from 'remotion';

const BPM = 120;
const EDIFICIOS = Array.from({length: 22}, (_, i) => ({
  x: i * 92 - 20 + random('x' + i) * 30, w: 70 + random('w' + i) * 60, h: 220 + random('h' + i) * 430,
}));

export const Cancion: React.FC = () => {
  const f = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const t = f / fps, beat = (t * BPM) / 60, golpe = Math.exp(-(beat % 1) * 5); // 1 en cada pulso, cae rápido
  const tono = 260 + Math.sin(t / 9) * 40;
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 110%, hsl(${tono} 80% 28%) 0%, #0b0618 55%, #05030a 100%)`}}>
      {/* luna/sol de neón que late */}
      <div style={{position: 'absolute', left: width / 2 - 260, top: 120, width: 520, height: 520, borderRadius: '50%',
        background: 'linear-gradient(180deg, #ff6eb4, #7c3aed)', opacity: 0.85, transform: `scale(${1 + 0.04 * golpe})`,
        boxShadow: `0 0 ${120 + 80 * golpe}px #e8457c`,
        maskImage: 'repeating-linear-gradient(180deg, #000 0 26px, transparent 26px 36px)'}} />
      {/* rejilla del suelo que avanza */}
      <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
        {Array.from({length: 14}, (_, i) => {
          const y = 760 + Math.pow(((i + (t * 0.8) % 1) / 14), 2) * 360;
          return <line key={'h' + i} x1={0} x2={width} y1={y} y2={y} stroke="#e8457c" strokeOpacity={0.35} strokeWidth={2} />;
        })}
        {Array.from({length: 25}, (_, i) => (
          <line key={'v' + i} x1={width / 2 + (i - 12) * 40} y1={760} x2={width / 2 + (i - 12) * 260} y2={height}
            stroke="#7c3aed" strokeOpacity={0.4} strokeWidth={2} />
        ))}
      </svg>
      {/* edificios con ventanas */}
      {EDIFICIOS.map((e, i) => (
        <div key={i} style={{position: 'absolute', left: e.x, bottom: 320, width: e.w, height: e.h, background: '#0d0920',
          borderTop: '2px solid #2a1f4d'}}>
          {Array.from({length: Math.floor(e.h / 34) * 3}, (_, k) => {
            const on = random(`v${i}-${k}-${Math.floor(beat / 2 + random('o' + i + k) * 4)}`) > 0.55;
            return <div key={k} style={{position: 'absolute', left: 10 + (k % 3) * ((e.w - 20) / 3), top: 14 + Math.floor(k / 3) * 34,
              width: (e.w - 20) / 3 - 8, height: 16, background: on ? (k % 5 ? '#ffd27a' : '#ff6eb4') : '#1a1433', opacity: on ? 0.85 : 1}} />;
          })}
        </div>
      ))}
      {/* ecualizador */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 40, height: 220, display: 'flex', alignItems: 'flex-end',
        justifyContent: 'center', gap: 10}}>
        {Array.from({length: 48}, (_, i) => {
          const h = 30 + 170 * Math.abs(Math.sin(t * (2 + (i % 7) * 0.6) + i)) * (0.5 + 0.5 * golpe);
          return <div key={i} style={{width: 22, height: h, borderRadius: 6, background: 'linear-gradient(0deg, #7c3aed, #ff6eb4)',
            boxShadow: '0 0 18px #e8457c88'}} />;
        })}
      </div>
      <div style={{position: 'absolute', left: 48, top: 40, color: '#fff', opacity: interpolate(t % 96, [0, 1, 6, 7], [0, 0.9, 0.9, 0.35],
        {extrapolateRight: 'clamp'}), fontFamily: 'Segoe UI, sans-serif', fontSize: 34, fontWeight: 700, letterSpacing: 1}}>
        AURORA DEMO · <span style={{fontWeight: 400}}>Brilla en la pantalla</span>
      </div>
    </AbsoluteFill>
  );
};
