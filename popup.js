const fileInput = document.getElementById('file');
const loadBtn = document.getElementById('load');
const removeBtn = document.getElementById('remove');
const statusEl = document.getElementById('status');
const langEl = document.getElementById('lang');
const offsetEl = document.getElementById('offset');

function setStatus(text) {
  statusEl.textContent = text;
}

async function getActiveTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab found');
  return tab.id;
}

async function ensureInjected(tabId) {
  if (!chrome.scripting?.executeScript) return;
  await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    files: ['srtToVtt.js', 'contentScript.js'],
  });
}

async function sendToTab(message) {
  const tabId = await getActiveTabId();
  await ensureInjected(tabId);
  return await chrome.tabs.sendMessage(tabId, message);
}

function humanizeSendMessageError(err) {
  const msg = String(err?.message || err || '');
  if (/Receiving end does not exist/i.test(msg)) {
    return 'Could not reach the page. Try reloading the tab, then click the extension again.';
  }
  if (/message port closed/i.test(msg)) {
    return 'No video found to attach subtitles to (it may be inside a protected player).';
  }
  return msg || 'Failed to talk to the page.';
}

function normalizeLang(value) {
  const trimmed = String(value || '').trim();
  return trimmed || 'en';
}

function parseOffsetSeconds(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

loadBtn.addEventListener('click', async () => {
  try {
    const file = fileInput.files?.[0];
    if (!file) {
      setStatus('Pick a subtitle file first.');
      return;
    }

    setStatus('Reading file…');
    const text = await file.text();

    const lang = normalizeLang(langEl.value);
    const offsetSeconds = parseOffsetSeconds(offsetEl.value);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const format = ext === 'vtt' ? 'vtt' : 'srt';

    setStatus('Sending to page…');
    const resp = await sendToTab({
      type: 'SUBTITLE_LOADER_LOAD',
      text,
      format,
      filename: file.name,
      lang,
      offsetSeconds,
    });

    if (resp?.ok) setStatus(resp.message || 'Loaded.');
    else setStatus(resp?.message || 'Failed to load subtitles.');
  } catch (err) {
    setStatus(humanizeSendMessageError(err));
  }
});

removeBtn.addEventListener('click', async () => {
  try {
    setStatus('Removing…');
    const resp = await sendToTab({ type: 'SUBTITLE_LOADER_REMOVE' });
    if (resp?.ok) setStatus(resp.message || 'Removed.');
    else setStatus(resp?.message || 'Failed to remove.' );
  } catch (err) {
    setStatus(humanizeSendMessageError(err));
  }
});
