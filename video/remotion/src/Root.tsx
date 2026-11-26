import {Composition} from 'remotion';
import {Prueba} from './Prueba';
import {Video, FPS, duracionTotal} from './Video';

// Video = presentación de loveLyrics, 1080x1920 (vertical) a 30 fps; duración = escenas menos transiciones.
// Prueba = composición de ejemplo del proyecto base.
export const RemotionRoot = () => (<>
  <Composition id="Video" component={Video} durationInFrames={duracionTotal()} fps={FPS} width={1080} height={1920} />
  <Composition id="Prueba" component={Prueba} durationInFrames={90} fps={30} width={1920} height={1080} />
</>);
