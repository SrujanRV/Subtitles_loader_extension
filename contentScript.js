const SUBTITLE_TRACK_ID = 'subtitle-loader-track';
let lastObjectUrl = null;

function pickBestVideo() {
  const videos = Array.from(document.querySelectorAll('video'));
  if (videos.length === 0) return null;

  // Prefer a visible, reasonably large video.
  const scored = videos
    .map((v) => {
      const rect = v.getBoundingClientRect();
      const area = Math.max(0, rect.width) * Math.max(0, rect.height);
      const visible = area > 0 && rect.bottom > 0 && rect.right > 0;
      const score = (visible ? 1 : 0) * 1_000_000 + area;
      return { v, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.v || null;
}

function cleanupExistingTrack(video) {
  const existing = video.querySelector(`track#${SUBTITLE_TRACK_ID}`);
  if (existing) existing.remove();

  if (lastObjectUrl) {
    try {
      URL.revokeObjectURL(lastObjectUrl);
    } catch {
      // ignore
    }
    lastObjectUrl = null;
  }
}

function attachTrackToVideo({ video, vttText, filename, lang }) {
  cleanupExistingTrack(video);

  const blob = new Blob([vttText], { type: 'text/vtt' });
  const url = URL.createObjectURL(blob);
  lastObjectUrl = url;

  const track = document.createElement('track');
  track.id = SUBTITLE_TRACK_ID;
  track.kind = 'subtitles';
  track.label = filename || 'Subtitles';
  track.srclang = lang || 'en';
  track.src = url;
  track.default = true;

  video.appendChild(track);

  // Force showing mode when available.
  const tryShow = () => {
    try {
      if (track.track) track.track.mode = 'showing';
    } catch {
      // ignore
    }
  };
  tryShow();
  track.addEventListener('load', tryShow, { once: true });

  return track;
}

function normalizeNewlines(text) {
  return String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function vttWithOffset(vttText, offsetSeconds) {
  // Minimal approach: if user passed VTT, we won't rewrite cues.
  // (Offset is applied only when converting from SRT.)
  // Still ensure header exists.
  const normalized = normalizeNewlines(vttText);
  if (/^WEBVTT\b/i.test(normalized.trimStart())) return normalized;
  return `WEBVTT\n\n${normalized}`;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'SUBTITLE_LOADER_LOAD') {
      const video = pickBestVideo();
      if (!video) return;

      const filename = String(msg.filename || 'Subtitles');
      const lang = String(msg.lang || 'en');
      const offsetSeconds = Number(msg.offsetSeconds || 0);
      const format = msg.format === 'vtt' ? 'vtt' : 'srt';

      let vttText;
      if (format === 'vtt') {
        vttText = vttWithOffset(msg.text, offsetSeconds);
      } else {
        const converter = self.SubtitleLoaderSrtToVtt;
        if (!converter?.srtToVtt) {
          sendResponse({ ok: false, message: 'Converter not available.' });
          return;
        }
        vttText = converter.srtToVtt(msg.text, offsetSeconds);
      }

      attachTrackToVideo({ video, vttText, filename, lang });
      sendResponse({ ok: true, message: 'Subtitles attached to the page video.' });
      return;
    }

    if (msg.type === 'SUBTITLE_LOADER_REMOVE') {
      const video = pickBestVideo();
      if (!video) return;
      cleanupExistingTrack(video);
      sendResponse({ ok: true, message: 'Removed subtitles from the page video.' });
      return;
    }
  })().catch((err) => {
    sendResponse({ ok: false, message: String(err?.message || err) });
  });

  return true;
});
