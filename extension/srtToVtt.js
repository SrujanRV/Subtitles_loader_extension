// Exposed globally for the content script.
// Converts SRT (optionally with time offset) to WebVTT.

(function () {
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function pad3(n) {
    return String(n).padStart(3, '0');
  }

  function msToVttTime(ms) {
    const clamped = Math.max(0, Math.round(ms));
    const hours = Math.floor(clamped / 3600000);
    const minutes = Math.floor((clamped % 3600000) / 60000);
    const seconds = Math.floor((clamped % 60000) / 1000);
    const millis = clamped % 1000;
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${pad3(millis)}`;
  }

  function parseSrtTimeToMs(s) {
    // 00:01:02,345
    const m = String(s)
      .trim()
      .match(/^([0-9]{2,}):([0-9]{2}):([0-9]{2})([.,]([0-9]{1,3}))?$/);
    if (!m) return null;
    const hours = Number(m[1]);
    const minutes = Number(m[2]);
    const seconds = Number(m[3]);
    const frac = m[5] ? m[5].padEnd(3, '0').slice(0, 3) : '000';
    const millis = Number(frac);
    return hours * 3600000 + minutes * 60000 + seconds * 1000 + millis;
  }

  function guessAlreadyVtt(text) {
    return /^WEBVTT\b/i.test(String(text || '').trimStart());
  }

  function srtToVtt(srtText, offsetSeconds) {
    const raw = String(srtText || '').replace(/^\uFEFF/, '');
    if (guessAlreadyVtt(raw)) return raw;

    const offsetMs = Number.isFinite(Number(offsetSeconds))
      ? Number(offsetSeconds) * 1000
      : 0;

    const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = normalized.split(/\n{2,}/g);

    const out = ['WEBVTT', ''];

    for (const block of blocks) {
      const lines = block.split('\n').filter((l) => l !== '');
      if (lines.length === 0) continue;

      let i = 0;
      // Optional numeric cue index
      if (/^\d+$/.test(lines[i].trim())) i++;
      if (i >= lines.length) continue;

      const timeLine = lines[i].trim();
      const timeMatch = timeLine.match(
        /^(.+?)\s*-->\s*(.+?)(\s+.*)?$/
      );
      if (!timeMatch) continue;

      const startMs = parseSrtTimeToMs(timeMatch[1]);
      const endMs = parseSrtTimeToMs(timeMatch[2]);
      if (startMs === null || endMs === null) continue;

      const start = msToVttTime(startMs + offsetMs);
      const end = msToVttTime(endMs + offsetMs);
      const settings = timeMatch[3] ? timeMatch[3] : '';

      out.push(`${start} --> ${end}${settings}`.trimEnd());

      const textLines = lines.slice(i + 1);
      for (const t of textLines) out.push(t);
      out.push('');
    }

    return out.join('\n');
  }

  // Attach to global scope
  self.SubtitleLoaderSrtToVtt = { srtToVtt };
})();
