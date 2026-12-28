// Reçoit les volumes d'une salle et les range pour Blender. Une salle, puis s'arrête. Voir README.md.
import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const cors = { 'access-control-allow-origin': 'http://localhost:5173' };
const srv = createServer((q, r) => {
  const nom = q.url.slice(1); if (q.method !== 'POST' || !/^[a-z]+$/.test(nom)) { r.writeHead(404, cors).end(); return; }
  const l = []; q.on('data', (d) => l.push(d)); q.on('end', () => { const b = Buffer.concat(l); writeFileSync(fileURLToPath(new URL(`scene-${nom}.json`, import.meta.url)), b); r.writeHead(200, cors).end('ok'); console.log(`scene-${nom}.json : ${Math.round(b.length / 1024)} Ko`); srv.close(); });
}).listen(5199, '127.0.0.1', () => console.log('En attente. Ouvrez http://localhost:5173/?solo=bigdata&export'));
