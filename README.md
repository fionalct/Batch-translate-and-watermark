# Batch Translate & Watermark

**批次圖片翻譯 ＋ 可拖拉雙行水印** — a single-file browser tool that uses **your own Gemini API key** to translate the text in manga pages / images, redraw the translation in place, stamp a draggable two-line watermark, and download everything as a ZIP.

**▶ Try it online: [chameleonatelier.com/tools/batch-translate](https://chameleonatelier.com/tools/batch-translate)** (works in Hong Kong and other regions where the Gemini API is not available)

![Screenshot](docs/screenshot.png)

## Features

- **Batch translation** — select many images at once; each is sent to a Gemini image model which translates the text and redraws it on the image
- **Two-line watermark** — drag it directly on the preview; adjust size, colour, outline, opacity, angle; centre or tiled mode
- **Watermark-only mode** — add watermarks without calling the API
- **ZIP download** or per-image download
- **Auto downscale** — large images are resized (long side 2048px) before upload
- **Settings remembered** in your browser; API key saved only if you tick "remember"
- No build step, no server, no account — just one HTML file

## Requirements

- A **paid (billing-enabled) Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey).
  Free-tier keys have **no quota for image-generation models** and will return `429`.
  You are billed by Google directly.
- Supported models: `gemini-3.1-flash-image` (default — fast, cheaper, ~15s per page), `gemini-3-pro-image` (best quality, ~20s per page), `gemini-2.5-flash-image`.

## Usage

### Option A — online (easiest)

Open [chameleonatelier.com/tools/batch-translate](https://chameleonatelier.com/tools/batch-translate), paste your key, choose images, click **Start batch translate**.

### Option B — run locally

1. Download [`index.html`](index.html) (or clone this repo)
2. Double-click it to open in Chrome / Edge / Firefox
3. Paste your API key, choose images, start

Locally the tool calls `generativelanguage.googleapis.com` **directly**. If you are in a region where the Gemini API is not available (you'll see *"User location is not supported"*), use Option A or deploy your own relay (below).

### Option C — host it on GitHub Pages

Repo **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**. The tool will be served at `https://<your-username>.github.io/Batch-translate-and-watermark/`.

## Self-hosting the relay (optional)

The [`relay/`](relay/) folder is a tiny Netlify Function that forwards requests to Google from a US region. It only forwards image-model `generateContent` calls, accepts the key only via the `x-goog-api-key` header, caps request size at 6MB, and stores nothing.

```bash
cd relay
npx netlify login
npx netlify deploy --prod
```

Then in the tool open **進階：轉發端點** and enter your relay URL, e.g. `https://your-relay.netlify.app`.

To restrict who can use your relay, set the `ALLOWED_ORIGINS` environment variable in Netlify (comma-separated), e.g. `https://you.github.io,null` (`null` = the HTML opened from a local file). If unset, any origin is allowed.

Limits: Netlify functions stop after **30 seconds**. `gemini-3.1-flash-image` takes ~15s and `gemini-3-pro-image` ~20s per page; if you hit timeouts, use smaller images or try again later.

## Privacy

Your API key and images never leave your browser except in the request to Google (directly, or through the relay you choose). The hosted relay used by the online version does not log or store keys or images.

## License

[MIT](LICENSE)

---

Made by [Chameleon Atelier](https://chameleonatelier.com) · also check out [ShelfTrack](https://shelftrack.net), a manga & web-novel tracker with AI translation.
