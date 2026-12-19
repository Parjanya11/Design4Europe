// Local preview server.
//
//   npm run serve            then open http://localhost:8000
//
// Serves the site from the repo root and stands in for the Netlify
// Functions with FAKE data from ./fixtures, so the page renders fully
// without touching the live signature store. Nothing here is deployed.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
};

// Stand-ins for the functions. Shapes match the real responses.
const FUNCTIONS = {
  'GET /.netlify/functions/signatories': async () => [200, await readFile(path.join(FIXTURES, 'signatories.json'))],
  'POST /.netlify/functions/signon': async () => [200, JSON.stringify({ ok: true, fake: true })],
};

// Apply the same response headers as production, read from netlify.toml,
// so a Content Security Policy problem shows up locally first. Handles the
// [[headers]] / for / [headers.values] shape used in that file.
async function loadHeaderRules() {
  const toml = await readFile(path.join(ROOT, 'netlify.toml'), 'utf8');
  const rules = [];
  for (const block of toml.split('[[headers]]').slice(1)) {
    const pattern = block.match(/for\s*=\s*"([^"]+)"/)?.[1];
    if (!pattern) continue;
    const values = {};
    for (const m of block.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)) {
      if (m[1] !== 'for') values[m[1]] = m[2];
    }
    rules.push({ test: matcher(pattern), values });
  }
  return rules;
}

// Netlify patterns use * as the only wildcard: match each part literally.
function matcher(pattern) {
  const parts = pattern.split('*');
  return (p) => {
    if (!p.startsWith(parts[0])) return false;
    let at = parts[0].length;
    for (const part of parts.slice(1)) {
      const i = p.indexOf(part, at);
      if (i === -1) return false;
      at = i + part.length;
    }
    return parts.length > 1 || at === p.length;
  };
}

// Paths that netlify.toml answers with a forced 404 (docs, tools, parked
// markup): the local preview refuses them too.
async function loadHiddenPaths() {
  const toml = await readFile(path.join(ROOT, 'netlify.toml'), 'utf8');
  return toml.split('[[redirects]]').slice(1)
    .filter((b) => /status\s*=\s*404/.test(b) && /force\s*=\s*true/.test(b))
    .map((b) => b.match(/from\s*=\s*"([^"]+)"/)?.[1])
    .filter(Boolean)
    .map(matcher);
}

export async function startServer(port = 8000) {
  const headerRules = await loadHeaderRules();
  const hidden = await loadHiddenPaths();
  const headersFor = (pathname) =>
    Object.assign({}, ...headerRules.filter((r) => r.test(pathname)).map((r) => r.values));

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const fn = FUNCTIONS[`${req.method} ${url.pathname}`];
    if (fn) {
      const [status, body] = await fn();
      res.writeHead(status, { ...headersFor(url.pathname), 'content-type': 'application/json; charset=utf-8' });
      return res.end(body);
    }
    if (url.pathname.startsWith('/.netlify/')) {
      res.writeHead(404, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: 'Not available in local preview' }));
    }
    if (hidden.some((test) => test(decodeURIComponent(url.pathname)))) {
      res.writeHead(404, headersFor(url.pathname)); return res.end('Not found');
    }
    // Mirrors the /in-detail rewrite in netlify.toml.
    if (url.pathname === '/in-detail') url.pathname = '/in-detail.html';
    let file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { ...headersFor(url.pathname), 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('Not found');
    }
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 8000;
  await startServer(port);
  console.log(`Local preview on http://localhost:${port}  (functions answer with fake data)`);
}
