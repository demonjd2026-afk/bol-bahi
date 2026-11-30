// Dependency-free static server for Bol Bahi. It serves the built app, sends the
// right content type for JavaScript modules, and exposes a health check for Docker.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAssist } from './assist.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

const headers = {
  'Cache-Control': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

// Reads a small JSON body and refuses anything larger than the limit.
function readJson(request, limit = 2048) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        // Answer 413 without keeping the data, and cut off a caller that keeps sending.
        chunks.length = 0;
        reject(Object.assign(new Error('too large'), { status: 413 }));
        if (size > 64 * limit) request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('bad json'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

// The assist endpoint answers only the app's own pages, never another site's script.
function sameOrigin(request) {
  const site = request.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return false;
  const origin = request.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

export function createApp(root, options = {}) {
  const base = resolve(root);
  const assist = createAssist(options);
  return createServer(async (request, response) => {
    const send = (status, body, type = 'text/plain; charset=utf-8') => {
      const secure = request.headers['x-forwarded-proto'] === 'https'
        ? { 'Strict-Transport-Security': 'max-age=31536000' } : {};
      response.writeHead(status, { ...headers, ...secure, 'Content-Type': type, 'Content-Length': Buffer.byteLength(body) });
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    const json = (status, body) => send(status, JSON.stringify(body), 'application/json; charset=utf-8');
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
      return send(400, 'Bad request');
    }
    if (path === '/api/interpret') {
      if (request.method !== 'POST') return json(405, { ok: false, reason: 'method' });
      if (!sameOrigin(request)) return json(403, { ok: false, reason: 'origin' });
      if (!/^application\/json\b/.test(request.headers['content-type'] ?? '')) return json(415, { ok: false, reason: 'type' });
      try {
        const body = await readJson(request);
        // Behind a proxy such as Render the caller's address is the first forwarded hop.
        const client = String(request.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || request.socket.remoteAddress || 'unknown';
        const result = await assist.interpret(body ?? {}, client);
        return json(result.status, result.body);
      } catch (error) {
        return json(error.status ?? 400, { ok: false, reason: 'bad-request' });
      }
    }
    if (!['GET', 'HEAD'].includes(request.method)) return send(405, 'Method not allowed');
    if (path === '/api/status') return json(200, { assist: assist.enabled });
    if (path === '/healthz') return send(200, 'ok');
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(join(base, normalize(path)));
    // Never serve anything outside the app folder, and never a dotfile.
    if ((file !== base && !file.startsWith(base + sep)) || path.split('/').some(part => part.startsWith('.'))) {
      return send(404, 'Not found');
    }
    try {
      if (!(await stat(file)).isFile()) return send(404, 'Not found');
      send(200, await readFile(file), types[extname(file)] ?? 'application/octet-stream');
    } catch {
      send(404, 'Not found');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? fileURLToPath(new URL('.', import.meta.url));
  const port = Number(process.env.PORT) || 8080;
  const host = process.env.HOST ?? '0.0.0.0';
  const server = createApp(root).listen(port, host, () => {
    console.log(`Bol Bahi is running. Open http://localhost:${port}/`);
  });
  // Drop callers that open a connection and send nothing.
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
}
