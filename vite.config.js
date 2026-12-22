import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { attachRooms } from './server/ws.js';

// « npm run dev » : http://localhost:5173, et http://<ip-du-poste>:5173 pour les invités du même réseau
// « npm run vr »  : https://<ip-du-poste>:5443 (casque sur le même Wi-Fi ; WebXR exige HTTPS)
const rooms = { name: 'salles-partagees', configureServer: (s) => { attachRooms(s.httpServer); }, configurePreviewServer: (s) => { attachRooms(s.httpServer); } };
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [rooms, ...(mode === 'vr' ? [basicSsl()] : [])],
  server: { host: true, port: mode === 'vr' ? 5443 : 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 12000 },
}));
