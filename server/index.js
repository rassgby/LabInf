// Serveur de production : pages de dist/ et salles partagées sur le même port.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { attachRooms, lan } from './ws.js';

const root = join(fileURLToPath(new URL('..', import.meta.url)), 'dist'), port = +(process.env.PORT || 8080);
if (!existsSync(join(root, 'index.html'))) { console.error('Lancez d’abord : npm run build'); process.exit(1); }
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
// Textes compressés une seule fois, puis gardés en mémoire : le moteur 3D passe de 2 Mo à environ 0,5 Mo
const packed = new Map(), pack = { br: (b) => promisify(brotliCompress)(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), gzip: promisify(gzip) };
const compressed = (f, enc) => { const k = `${enc}:${f}:${statSync(f).mtimeMs}`; if (!packed.has(k)) packed.set(k, pack[enc](readFileSync(f))); return packed.get(k); };
const http = createServer(async (req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  let f = normalize(join(root, p)); if (f !== root && !f.startsWith(root + sep)) { res.writeHead(403).end(); return; } if (p === '/' || p === '') f = join(root, 'index.html');
  if (!existsSync(f) || !statSync(f).isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Page introuvable'); return; }
  const ext = extname(f), text = ['.html', '.js', '.css', '.svg', '.json', '.wasm', '.glb'].includes(ext), ok = String(req.headers['accept-encoding'] || ''), enc = text && (/\bbr\b/.test(ok) ? 'br' : /\bgzip\b/.test(ok) ? 'gzip' : '');
  const head = { 'content-type': TYPE[ext] || 'application/octet-stream', 'cache-control': f.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', ...(text ? { vary: 'accept-encoding' } : {}) };
  if (req.method === 'HEAD') { res.writeHead(200, head).end(); return; }
  if (enc) try { const b = await compressed(f, enc); res.writeHead(200, { ...head, 'content-encoding': enc, 'content-length': b.length }).end(b); return; } catch (e) { console.warn('Compression impossible', e); }
  res.writeHead(200, head); createReadStream(f).pipe(res);
});
attachRooms(http); http.listen(port, () => console.log(`Plateforme ouverte : http://localhost:${port}\n${lan().map((a) => `Même réseau        : http://${a}:${port}`).join('\n')}`));
