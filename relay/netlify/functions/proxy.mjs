// Self-hostable Gemini relay for Batch Translate & Watermark.
// Use it when the Gemini API is not available in your region (e.g. Hong Kong):
// Netlify Functions run in a US region, so Google sees a supported location.
//
// Hardening: origin allowlist (ALLOWED_ORIGINS env), only image-model
// generateContent is forwarded, body size cap, API key accepted only via header.
const PREFIX = '/.netlify/functions/proxy';
// Netlify sync functions: 6MB request limit, 30s execution limit
const MAX_BODY = 6 * 1024 * 1024;
const PATH_RE = /^\/v1beta\/models\/(gemini-[a-z0-9.-]*image[a-z0-9.-]*):generateContent$/;

// Comma-separated list, e.g. "https://you.github.io,null" ("null" = opened from file://).
// Unset = allow any origin (anyone who finds your relay URL can use it with their own key).
const ALLOWED = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const originAllowed = (o) => !ALLOWED.length || ALLOWED.includes(o);

function cors(origin) {
  return {
    'access-control-allow-origin': ALLOWED.length ? origin : '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type, x-goog-api-key',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

function deny(status, message, origin) {
  return new Response(JSON.stringify({ error: { code: status, message } }), {
    status,
    headers: { 'content-type': 'application/json', ...(origin !== undefined ? cors(origin) : {}) },
  });
}

export default async (req) => {
  const origin = req.headers.get('origin') || '';
  if (!originAllowed(origin)) return deny(403, 'Origin not allowed');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== 'POST') return deny(405, 'Method not allowed', origin);

  const url = new URL(req.url);
  const path = url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : url.pathname;
  if (!PATH_RE.test(path)) return deny(403, 'Only image-model generateContent is allowed', origin);

  const key = req.headers.get('x-goog-api-key');
  if (!key || key.length > 200) return deny(401, 'Missing x-goog-api-key header', origin);
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY) return deny(413, 'Request too large (max 6MB)', origin);
  const body = await req.arrayBuffer();
  if (body.byteLength > MAX_BODY) return deny(413, 'Request too large (max 6MB)', origin);

  // Heartbeat: send a space every 5s while waiting so the connection is not
  // dropped as idle (leading whitespace is still valid JSON). Status is fixed
  // at 200; upstream errors are returned in the JSON "error" field.
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const hb = setInterval(() => ctrl.enqueue(enc.encode(' ')), 5000);
      try {
        const upstream = await fetch(`https://generativelanguage.googleapis.com${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
          body,
        });
        const text = await upstream.text();
        clearInterval(hb);
        ctrl.enqueue(enc.encode(text.trim().startsWith('{') ? text : JSON.stringify({
          error: { code: upstream.status, message: text.slice(0, 500) },
        })));
      } catch (e) {
        clearInterval(hb);
        ctrl.enqueue(enc.encode(JSON.stringify({ error: { code: 502, message: String(e && e.message) } })));
      }
      ctrl.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { ...cors(origin), 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
};
