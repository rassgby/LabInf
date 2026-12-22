// Serveur de production : pages de dist/ et salles partagées sur le même port.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachRooms, lan } from './ws.js';

const root = join(fileURLToPath(new URL('..', import.meta.url)), 'dist'), port = +(process.env.PORT || 8080);
if (!existsSync(join(root, 'index.html'))) { console.error('Lancez d’abord : npm run build'); process.exit(1); }
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.json': 'application/json' };
const http = createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  let f = normalize(join(root, p)); if (f !== root && !f.startsWith(root + sep)) { res.writeHead(403).end(); return; } if (p === '/' || p === '') f = join(root, 'index.html');
  if (!existsSync(f) || !statSync(f).isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Page introuvable'); return; }
  res.writeHead(200, { 'content-type': TYPE[extname(f)] || 'application/octet-stream', 'cache-control': f.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff' }); if (req.method === 'HEAD') res.end(); else createReadStream(f).pipe(res);
});
attachRooms(http); http.listen(port, () => console.log(`Plateforme ouverte : http://localhost:${port}\n${lan().map((a) => `Même réseau        : http://${a}:${port}`).join('\n')}`));
