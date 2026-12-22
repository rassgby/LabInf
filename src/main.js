import { Engine, Scene, ArcRotateCamera, Vector3, Color4, DefaultRenderingPipeline, SSAO2RenderingPipeline, ImageProcessingConfiguration } from '@babylonjs/core';
import { initMaterials, M, pbr, label, txt } from './materials.js';
import { buildRoom, roomMaterials, lighting, BENCH } from './room.js';
import { Lab } from './lab.js';
import { Audio } from './audio.js';
import { PCScreen, Board } from './screens.js';
import { Controls } from './controls.js';
import { UI } from './ui.js';
import { Walk } from './walk.js';
import { setupXR } from './xr.js';
import { Trace } from './trace.js';
import { Social } from './social.js';
import { Presence } from './presence.js';
import { LabShare } from './share.js';
import * as R from './rules.js';

const q = new URLSearchParams(location.search), step = (t) => { document.getElementById('loadt').textContent = t; return new Promise((r) => setTimeout(r, 20)); };
export async function run(session) {
  if (import.meta.env.DEV && q.has('emu')) { const { XRDevice, metaQuest3 } = await import('iwer'); const d = new XRDevice(metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrdev = d; }
  const canvas = document.getElementById('c'); const lowQ = q.get('q') === 'low' || (matchMedia('(pointer:coarse)').matches && !q.has('q')); // casques et mobiles : qualité allégée
  const engine = new Engine(canvas, true, { stencil: false, powerPreference: 'high-performance', xrCompatible: true, audioEngine: false }, false); if (engine.webGLVersion < 2) throw new Error('Ce navigateur ne prend pas en charge WebGL 2.');
  const dpr = () => engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio || 1, lowQ ? 1.25 : 2)); dpr();
  const scene = new Scene(engine); scene.clearColor = new Color4(0.08, 0.09, 0.1, 1); scene.skipPointerMovePicking = true;
  const ip = scene.imageProcessingConfiguration; ip.toneMappingEnabled = true; ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES; ip.exposure = 1.15; ip.contrast = 1.12;
  const cam = new ArcRotateCamera('cam', -Math.PI / 2, 1.2, 1.6, new Vector3(-0.1, 1.06, 0), scene); cam.minZ = 0.02; cam.maxZ = 30; cam.fov = 0.8; cam.lowerRadiusLimit = 0.13; cam.upperRadiusLimit = 3.2; cam.upperBetaLimit = 1.62; cam.lowerBetaLimit = 0.02; cam.wheelDeltaPercentage = 0.012; cam.pinchDeltaPercentage = 0.01; cam.panningSensibility = 2600; cam.angularSensibilityX = cam.angularSensibilityY = 620; cam.inertia = 0.82; cam.panningInertia = 0.7; cam.attachControl(true); cam.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');

  await step('Matériaux et textures…'); initMaterials(scene); roomMaterials(); M.cloth = pbr('cloth', { r: 0.95 }); M.ipa = label('ipa', 512, 480, (c, w, h) => { c.fillStyle = '#f4f6f7'; c.fillRect(0, 0, w, h); c.fillStyle = '#2467a6'; c.fillRect(0, 0, w, 120); txt(c, 'ALCOOL', w / 2, 62, 72, { a: 'center', w: 800 }); txt(c, 'isopropylique', w / 2, 175, 52, { a: 'center', c: '#1b2327' }); txt(c, '99 %', w / 2, 280, 110, { a: 'center', c: '#2467a6', w: 800 }); txt(c, 'Inflammable', w / 2, 400, 44, { a: 'center', c: '#a8261d', w: 700 }); }); M.ipa.backFaceCulling = false;
  const audio = new Audio(); const lab0 = {}; const screen = new PCScreen(scene, lab0);
  await step('Construction de la salle…'); const room = buildRoom(scene, !lowQ); const light = await lighting(scene, room, !lowQ);
  await step('Assemblage du PC…'); const lab = new Lab(scene, audio); screen.lab = lab; const trace = (lab.trace = new Trace(scene, lab));
  let ui, viewI = 0;
  const board = new Board(scene, lab, (id) => { const [k] = id.split(':'); if (k === 'check' && controls.xr && lab.mode !== 'instruction') {
    if (['panne', 'examen'].includes(lab.mode)) return lab.emit('msg', 'Contrôle désactivé dans cette séance.', 'info');
    const L = R.inspect(lab.s); lab.emit('msg', L.length ? `${L.length} point(s) à corriger. ${L[0].text}` : 'Montage complet : rien ne manque.', L.length ? 'warn' : 'ok'); if (L[0]) lab.mark(L[0].target, 6);
  } else ui.act(id); });
  const casters = [...lab.meshes(), ...room.meshes].filter((m) => m.castShadow !== false && !['wall', 'floor', 'ceil', 'led', 'hit', 'glass'].includes(m.material?.name)); casters.forEach((m) => light.sh.addShadowCaster(m, false)); Object.values(lab.screws).forEach((s) => s.meshes.forEach((m) => light.sh.addShadowCaster(m, false)));

  // ------------------------------------------------ caméra
  let fly = null, walk = null, xr = null; const go = (t, a, b, r, d = 0.9) => { walk?.stop(); let da = a - cam.alpha; da = Math.atan2(Math.sin(da), Math.cos(da)); fly = { t: 0, d, t0: cam.target.clone(), t1: t, a0: cam.alpha, a1: cam.alpha + da, b0: cam.beta, b1: b, r0: cam.radius, r1: r }; cam.inertialAlphaOffset = cam.inertialBetaOffset = cam.inertialRadiusOffset = 0; };
  const nar = () => (innerWidth < innerHeight ? 1.7 : 1);
  const V = { trace: () => { const wide = innerWidth > 900, r = Math.max(0.92, Math.min(1.85, (wide ? 1.3 : 1) * innerHeight / innerWidth)); go(new Vector3(wide ? -0.47 - r * 0.1 : -0.435, wide ? 1.2 : 1.2 + r * 0.16, 0.12), -Math.PI / 2, 1.08, r); }, all: () => go(new Vector3(-0.12, 1.0, -0.03), -Math.PI / 2 - 0.03, 1.02, 1.72 * nar()), pc: () => (lab.s.upright ? go(new Vector3(-0.45, 1.15, 0), -Math.PI / 2 - 0.12, 1.32, 0.86 * nar()) : go(new Vector3(-0.45, 0.98, 0), -Math.PI / 2, 0.42, 0.78 * nar())), rear: () => go(new Vector3(-0.66, lab.s.upright ? 1.12 : 1.0, 0.0), Math.PI + 0.35, 1.15, 0.75 * nar()), mat: () => go(new Vector3(0.3, 0.92, -0.19), -Math.PI / 2, 0.55, 0.95 * nar()), screen: () => go(new Vector3(0.35, 1.2, 0.36), -Math.PI / 2, 1.5, 0.62 * nar()) };
  const names = { trace: 'Trajet de l’instruction', all: 'Vue d’ensemble', pc: 'Boîtier', rear: 'Face arrière', mat: 'Pièces sur l’établi', screen: 'Écran' };
  const hooks = {
    view: (k) => { if (!k) { const l = lab.mode === 'instruction' ? ['trace', 'pc'] : Object.keys(V).filter((x) => x !== 'trace'); viewI = (viewI + 1) % l.length; k = l[viewI]; ui.toast(names[k], 'info'); } V[k](); }, home: () => { viewI = 0; lab.mode === 'instruction' ? V.trace() : V.all(); }, bios: () => (screen.bios = !screen.bios), vr: () => { audio.init(); xr?.enter(); },
    walk: () => (walk.on ? hooks.home() : walk.start()),
    focus: (t) => { if (!t || walk.on) return; if (t.kind === 'screw' && ['psu', 'fan'].includes(t.id.split(':')[0]) || t.kind === 'psuSwitch' || (t.kind === 'cable' && ['cord', 'hdmi'].includes(t.id))) return V.rear(); const p = lab.targetPos(t); if (p) go(p.clone(), -Math.PI / 2, lab.s.upright ? 1.2 : 0.55, 0.5 * nar()); },
    bootView: (r) => { if (r.power && !controls.xr) { ui.toast(r.ok ? 'Démarrage…' : 'Sous tension : observez les ventilateurs, les voyants et l’écran.', 'info'); if (!walk.on) go(new Vector3(-0.06, 1.12, 0.1), -Math.PI / 2, 1.28, 1.45 * nar()); } else if (!r.power) ui.toast(r.symptom, 'warn'); },
  };
  ui = new UI(lab, hooks); const controls = new Controls(scene, cam, lab, ui); ui.board = board;
  walk = new Walk(cam, { onChange: (v) => { fly = null; ui.walking(v); }, blocked: () => !!ui.modal || controls.xr, still: () => !!fly || !!controls.part || !!controls.cab || (!!controls.hover && controls.hover.kind !== 'case') });
  canvas.addEventListener('pointerdown', () => { audio.init(); fly = null; }); canvas.addEventListener('wheel', () => (fly = null), { passive: true }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  lab.on('done', (k) => { if (k === 'tilt' && !controls.xr && !walk.on) V.pc(); });

  // ------------------------------------------------ rendu
  if (!lowQ) {
    const pp = new DefaultRenderingPipeline('pp', true, scene, [cam]); pp.samples = 4; pp.bloomEnabled = true; pp.bloomThreshold = 0.95; pp.bloomWeight = 0.22; pp.bloomKernel = 48; pp.bloomScale = 0.5; pp.sharpenEnabled = true; pp.sharpen.edgeAmount = 0.16; pp.sharpen.colorAmount = 1; pp.imageProcessing.vignetteEnabled = true; pp.imageProcessing.vignetteWeight = 1.1;
    if (q.get('ao') !== '0') { const ao = new SSAO2RenderingPipeline('ao', scene, { ssaoRatio: 0.5, blurRatio: 1 }, [cam]); ao.radius = 0.05; ao.totalStrength = 0.95; ao.base = 0.08; ao.samples = 16; ao.maxZ = 6; ao.minZAspect = 0.5; ao.expensiveBlur = true; window.__ao = ao; }
  }
  scene.onBeforeRenderObservable.add(() => { const dt = Math.min(0.05, engine.getDeltaTime() / 1000); if (fly) { fly.t = Math.min(1, fly.t + dt / fly.d); const e = fly.t * fly.t * (3 - 2 * fly.t), L = (a, b) => a + (b - a) * e; cam.target = Vector3.Lerp(fly.t0, fly.t1, e); cam.alpha = L(fly.a0, fly.a1); cam.beta = L(fly.b0, fly.b1); cam.radius = L(fly.r0, fly.r1); if (fly.t >= 1) fly = null; } walk.update(dt); const t = cam.target; if (!walk.on && !fly) { t.x = Math.max(-1.4, Math.min(1.4, t.x)); t.y = Math.max(0.85, Math.min(1.9, t.y)); t.z = Math.max(-0.6, Math.min(0.55, t.z)); } screen.update(dt); board.update(); ui.frame(); });
  await step('Éclairage et reflets…'); window.__scene = scene; engine.runRenderLoop(() => scene.render()); await Promise.race([scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]); addEventListener('resize', () => { dpr(); engine.resize(); }); await light.bakeEnv();
  Object.assign(window, { __lab: lab, __scene: scene, __ui: ui, __cam: cam, __V: V, __engine: engine, __light: light, __go: go, __walk: walk, __trace: trace });
  lab.start('libre'); V.all();
  const social = new Social(session, ui), presence = new Presence(scene, session, { hold: () => { const id = [...lab.held][0]; return id ? { id, p: lab.parts[id].node.position, q: lab.parts[id].node.rotationQuaternion } : null; }, onHold: (id, p) => lab.remoteHold(id, p), hands: () => (controls.xr ? [...(xr?.hands || [])].map((h) => h.anchor.position) : []) });
  const share = new LabShare(lab, trace, session, ui, social, presence), past = session.start((e, live) => share.apply(e, live)); share.live = true; share.base = share.flat(); hooks.home(); window.__s = session; window.__pr = presence;
  if (!past) { if (q.get('mode')) lab.start(q.get('mode')); else if (session.isHost) ui.menu(); else ui.toast('L’hôte n’a pas encore choisi de séance. En attendant, l’atelier est libre.', 'info'); }
  const L = document.getElementById('load'); L.style.opacity = 0; setTimeout(() => L.remove(), 550);
  try { xr = await setupXR(scene, lab, ui, board, controls, light, engine); window.__xr = xr; if (xr) ui.root.querySelector('[data-a=vr]').hidden = false; } catch (e) { console.warn('WebXR indisponible', e); }
}
