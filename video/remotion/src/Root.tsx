import {Composition, Still} from 'remotion';
import {Prueba} from './Prueba';
import {Video, Portada, FPS, duracionTotal} from './Video';
import {Cancion} from './Cancion';

// Todo sale del mismo guion (src/guion.json) y de los mismos clips:
//   Video      presentación vertical 1080x1920 (TikTok, Reels, Shorts)
//   Horizontal la misma en 1920x1080 (YouTube, web)
//   Corto      corte de ~15 s: gancho, la letra al momento y el cierre (escenas 1, 5 y 10, con menos aire)
//   Portada / PortadaH  miniaturas 1080x1920 y 1920x1080
//   Cancion    vídeo de la canción de demostración que se reproduce en video\demo\ al grabar (96 s, sin sonido)
//   Prueba     composición de ejemplo del proyecto base
const CORTO = {ids: [1, 5, 10], pad: 0.15};
export const RemotionRoot = () => (<>
  <Composition id="Video" component={Video} durationInFrames={duracionTotal()} fps={FPS} width={1080} height={1920} defaultProps={{}} />
  <Composition id="Horizontal" component={Video} durationInFrames={duracionTotal()} fps={FPS} width={1920} height={1080} defaultProps={{}} />
  <Composition id="Corto" component={Video} durationInFrames={duracionTotal(CORTO.ids, CORTO.pad)} fps={FPS} width={1080} height={1920}
    defaultProps={CORTO} />
  <Still id="Portada" component={Portada} width={1080} height={1920} />
  <Still id="PortadaH" component={Portada} width={1920} height={1080} />
  <Composition id="Cancion" component={Cancion} durationInFrames={96 * 30} fps={30} width={1920} height={1080} />
  <Composition id="Prueba" component={Prueba} durationInFrames={90} fps={30} width={1920} height={1080} />
</>);
