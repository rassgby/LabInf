// Branche les salles partagées sur un serveur HTTP (Vite en développement, server/index.js en production).
import { WebSocketServer } from 'ws';
import { networkInterfaces } from 'node:os';
import { Hub } from './hub.js';

export const lan = () => Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map((i) => i.address);
export function attachRooms(http) {
  const hub = new Hub({ lan }), wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 });
  http.on('upgrade', (req, socket, head) => {
    if (new URL(req.url, 'http://x').pathname !== '/salles') return; // les autres connexions (Vite) suivent leur cours
    let ok = false; try { ok = new URL(req.headers.origin).host === req.headers.host; } catch { /* origine absente ou invalide */ } if (!ok) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      let tokens = 120, last = Date.now(); const conn = { room: null, id: null, send: (o) => { if (ws.readyState === 1 && (o.t !== 'see' || ws.bufferedAmount < 2e5)) ws.send(JSON.stringify(o)); } }; ws.alive = true;
      ws.on('message', (d) => { const n = Date.now(); tokens = Math.min(120, tokens + ((n - last) / 1000) * 60); last = n; if (--tokens < 0) return; let m; try { m = JSON.parse(d); } catch { return; } try { hub.receive(conn, m); } catch (e) { console.error('Salle :', e); } });
      ws.on('pong', () => (ws.alive = true)); ws.on('close', () => hub.closed(conn)); ws.on('error', () => {});
    });
  });
  const t = setInterval(() => { hub.sweep(); for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20e3); t.unref(); http.on('close', () => { clearInterval(t); for (const ws of wss.clients) ws.terminate(); });
  return hub;
}
