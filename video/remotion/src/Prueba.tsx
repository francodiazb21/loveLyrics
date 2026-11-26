import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';

const Titulo = ({texto, fondo}: {texto: string; fondo: string}) => {
  const frame = useCurrentFrame(), {fps, height} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 200}});
  const zoom = interpolate(frame, [0, 60], [1, 1.08], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: fondo, justifyContent: 'center', alignItems: 'center', transform: `scale(${zoom})`}}>
      <div style={{color: 'white', fontFamily: 'Segoe UI, sans-serif', fontWeight: 700, fontSize: height / 12,
        opacity: s, transform: `translateY(${(1 - s) * 60}px)`}}>{texto}</div>
    </AbsoluteFill>
  );
};

export const Prueba = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={51}><Titulo texto="Remotion funciona" fondo="#1d2433" /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence durationInFrames={51}><Titulo texto="Listo para el montaje" fondo="#3b2f6b" /></TransitionSeries.Sequence>
  </TransitionSeries>
);
