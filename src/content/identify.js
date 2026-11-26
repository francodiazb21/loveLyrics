// Identifica la canción del vídeo actual a partir del título, el canal y mediaSession.
globalThis.LL = globalThis.LL || {};

(() => {
  const JUNK = /\b(official|oficial|video|v[ií]deo|videoclip|audio|lyrics?|letras?|lyric video|visuali[sz]er|hd|hq|4k|remaster(ed)?|mv|m\/v|clip|en vivo|live|explicit|color coded)\b/i;
  const SEP = /\s+[-–—~]\s+/;

  function cleanTitle(t) {
    return (t || '')
      // grupos entre paréntesis/corchetes con palabras de relleno
      .replace(/[([【「]([^)\]】」]*)[)\]】」]/g, (m, inner) => (JUNK.test(inner) ? ' ' : m))
      // segmentos tras "|" con relleno
      .split(/\s*[|｜]\s*/).filter((seg, i) => i === 0 || !JUNK.test(seg)).join(' - ')
      .replace(/\b(official|oficial)\s+(music\s+)?(video|v[ií]deo|audio|lyric video)\b/gi, ' ')
      .replace(/["“”«»]/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/[\s\-–—]+$/, '')
      .trim();
  }

  const stripFeat = (t) => (t || '')
    .replace(/\s*[([]\s*(feat\.?|ft\.?|featuring)\s+[^)\]]*[)\]]/gi, '')
    .replace(/\s+(feat\.?|ft\.?|featuring)\s+.*$/i, '')
    .trim();

  const cleanChannel = (c) => (c || '')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\s*-\s*Tema$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\b(official|oficial)\b/gi, '')
    .trim();

  const text = (sel) => document.querySelector(sel)?.textContent?.trim() || '';

  function rawInfo() {
    const md = navigator.mediaSession?.metadata;
    if (location.hostname === 'music.youtube.com') {
      return {
        title: md?.title || text('ytmusic-player-bar .title'),
        artist: md?.artist || text('ytmusic-player-bar .byline a'),
        music: true
      };
    }
    const title = text('ytd-watch-metadata h1') || md?.title || document.title.replace(/\s*-\s*YouTube$/, '');
    const channel = text('ytd-watch-metadata ytd-channel-name a') || text('#owner #channel-name a') || md?.artist || '';
    return { title, artist: channel, music: false };
  }

  LL.videoId = () => {
    try { return new URL(location.href).searchParams.get('v'); } catch { return null; }
  };

  LL.identify = function () {
    const videoId = LL.videoId();
    if (!videoId) return null;
    const raw = rawInfo();
    if (!raw.title) return null;

    const queries = [];
    const add = (artist, track) => {
      track = (track || '').trim(); artist = (artist || '').trim();
      if (!track) return;
      if (!queries.some((q) => q.artist === artist && q.track === track)) queries.push(artist ? { artist, track } : { track });
    };

    let artist, track;
    const channel = cleanChannel(raw.artist);
    if (raw.music) {
      artist = raw.artist.split(/\s*[•,&]\s*/)[0];
      track = stripFeat(cleanTitle(raw.title));
      add(artist, track);
      add('', `${artist} ${track}`);
    } else {
      const title = cleanTitle(raw.title);
      const parts = title.split(SEP);
      if (parts.length >= 2) {
        artist = parts[0];
        track = stripFeat(parts.slice(1).join(' - '));
        add(artist, track);
        add(channel, track);
        add('', `${artist} ${track}`);
        add(track, artist); // por si viene «Canción - Artista»
      } else {
        artist = channel;
        track = stripFeat(title);
        add(channel, track);
        add('', `${channel} ${track}`);
        add('', track);
      }
    }
    return { videoId, rawTitle: raw.title, channel: raw.artist, artist, track, queries };
  };
})();
