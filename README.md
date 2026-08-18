# Subtitle Loader (Chrome/Edge extension)

Load a local subtitle file (`.srt` or `.vtt`) and attach it to the current page’s HTML5 `<video>` as an external subtitle track.

## Features

- Load `.srt` and `.vtt` subtitle files
- Converts SRT → WebVTT in the browser
- Optional subtitle offset (seconds)
- Works on most sites that use standard HTML5 video

## Install (unpacked)

1. Open `edge://extensions` (or `chrome://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select one of these folders:
	- Repo root (this folder)
	- `extension/` (same extension files, just nested)

## Usage

1. Open the page with the movie/video
2. Click the extension icon
3. Choose a subtitle file (`.srt` or `.vtt`)
4. Set **Language** (e.g. `en`) and optional **Offset (seconds)**
5. Click **Load subtitles**

To remove subtitles, click **Remove**.

## Compatibility notes

This extension works when the site uses an accessible HTML5 `<video>` element.

It may not work on:
- DRM/protected players (Widevine/EME)
- Players rendered without a normal `<video>` element
- Some heavily sandboxed cross-origin iframe setups

## Development

- The extension code lives in `extension/`
- Load `extension/` as an unpacked extension to test

## Privacy

All subtitle processing is local in your browser.

## License

No license is included yet. If you plan to publish this publicly, add a license file (e.g. MIT) in the repo root.
