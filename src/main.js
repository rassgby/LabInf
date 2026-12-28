import { Engine, Scene, ArcRotateCamera, Vector3, Color3, Color4, PointLight, DefaultRenderingPipeline, SSAO2RenderingPipeline, ImageProcessingConfiguration } from './babylon.js';
import { initMaterials, M, pbr, label, txt } from './materials.js';
import { buildRoom, roomMaterials, lighting } from './room.js';
import { Copies } from './copies.js';
import { Atelier } from './atelier.js';
import { TABLES } from './tables.js';
import { Lab } from './lab.js';
import { Audio } from './audio.js';
import { PCScreen, Board } from './screens.js';
import { Controls } from './controls.js';
import { UI } from './ui.js';
import { Walk, setPlan } from './walk.js';
import { Passage } from './porte.js';
import { ARRIVEE } from './batiment.js';
import { addEventListener, setTimeout, enPartant } from './vie.js';
import { Cutaway } from './cutaway.js';
import { Zoom, fit } from './zoom.js';
import { setupXR } from './xr.js';
import { HEADSET } from './vr.js';
import { Trace } from './trace.js';
import { Social } from './social.js';
import { Presence } from './presence.js';
import { LabShare } from './share.js';
import { Coach, Card, Moves } from './tuto.js';
import * as R from './rules.js';

const q = new URLSearchParams(location.search), step = (t) => { document.getElementById('loadt').textContent = t; return new Promise((r) => setTimeout(r, 20)); };
/** Table donnée à l'arrivée : la sienne après un rechargement, sinon une par participant dans l'ordre d'arrivée */
function maPlace(s) { try { const [c, k] = sessionStorage.getItem('table').split(':'); if (c && c === s.room.code && TABLES[+k]) return +k; } catch { /* première arrivée */ } return Math.max(0, s.members.findIndex((m) => m.id === s.you)) % TABLES.length; }
export async function run(session) {
  const audio = new Audio();
  if (import.meta.env.DEV && q.has('emu') && !window.__xrdev) { const { XRDevice, metaQuest3 } = await import('iwer'); const d = new XRDevice(metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrdev = d; }
  const canvas = document.getElementById('c'); const lowQ = q.get('q') === 'low' || ((HEADSET || matchMedia('(pointer:coarse)').matches) && !q.has('q')); // casques et mobiles : qualité allégée
  const engine = new Engine(canvas, true, { stencil: false, powerPreference: 'high-performance', xrCompatible: true, audioEngine: false, loseContextOnDispose: true }, false); if (engine.webGLVersion < 2) throw new Error('Ce navigateur ne prend pas en charge WebGL 2.');
  const dpr = () => engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio || 1, lowQ ? 1.25 : 2)); dpr();
  const scene = new Scene(engine); enPartant(() => { engine.stopRenderLoop(); audio.close(); scene.dispose(); engine.dispose(); }); setPlan(); scene.clearColor = new Color4(0.08, 0.09, 0.1, 1); scene.skipPointerMovePicking = true;
  const ip = scene.imageProcessingConfiguration; ip.toneMappingEnabled = true; ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES; ip.exposure = 1.15; ip.contrast = 1.12;
  const cam = new ArcRotateCamera('cam', -Math.PI / 2, 1.2, 1.6, new Vector3(-0.1, 1.06, 0), scene); cam.minZ = 0.02; cam.maxZ = 30; cam.fov = 0.8; cam.lowerRadiusLimit = 0.13; cam.upperRadiusLimit = 3.2; cam.upperBetaLimit = 1.62; cam.lowerBetaLimit = 0.02; cam.pinchDeltaPercentage = 0.01; cam.panningSensibility = 2600; cam.angularSensibilityX = cam.angularSensibilityY = 620; cam.inertia = 0.82; cam.panningInertia = 0.7; cam.attachControl(true); cam.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');

  await step('Matériaux et textures…'); initMaterials(scene); roomMaterials(); M.cloth = pbr('cloth', { r: 0.95 }); M.ipa = label('ipa', 512, 480, (c, w, h) => { c.fillStyle = '#f4f6f7'; c.fillRect(0, 0, w, h); c.fillStyle = '#2467a6'; c.fillRect(0, 0, w, 120); txt(c, 'ALCOOL', w / 2, 62, 72, { a: 'center', w: 800 }); txt(c, 'isopropylique', w / 2, 175, 52, { a: 'center', c: '#1b2327' }); txt(c, '99 %', w / 2, 280, 110, { a: 'center', c: '#2467a6', w: 800 }); txt(c, 'Inflammable', w / 2, 400, 44, { a: 'center', c: '#a8261d', w: 700 }); }); M.ipa.backFaceCulling = false;
  const lab0 = {}; const screen = new PCScreen(scene, lab0);
  await step('Construction de la salle…'); const room = buildRoom(scene, !lowQ, session.bat); const light = await lighting(scene, room, !lowQ);
  await step('Assemblage du PC…'); const lab = new Lab(scene, audio); screen.lab = lab; const trace = (lab.trace = new Trace(scene, lab));
  // lampe d’atelier au-dessus de l’ouverture : suit le boîtier (couché ou debout) pour éclairer l’intérieur, sans ombre
  const lamp = new PointLight('caseLamp', new Vector3(0, 0.8, 0), scene); lamp.parent = lab.caseNode; lamp.intensity = 2.4; lamp.range = 1.3; lamp.diffuse = new Color3(1, 0.97, 0.92); lamp.specular = Color3.Black(); for (const l of [light.key, light.fill]) l.specular = l.diffuse.scale(0.2); // pas de reflets éblouissants sur le métal
  const metals = [...new Set(lab.meshes().map((m) => m.material))].filter((m) => m?.metallic >= 0.5); let glare = 1;
  const KEY = light.key.intensity, soft = (k) => { const up = lab.s.upright; lamp.intensity += ((up ? 1.7 : 0.35) - lamp.intensity) * k; light.key.intensity += (KEY * (up ? 1 : 0.68) - light.key.intensity) * k; const g = glare + ((up ? 1 : 0.42) - glare) * k; if (Math.abs(g - glare) > 1e-4) { glare = g; for (const m of metals) m.environmentIntensity = g; } }; // couché, le plafonnier tape droit dans le boîtier : on l'adoucit
  light.lamp = lamp; lamp.excludedMeshes = lab.meshes().filter((m) => ['glass', 'psuL', 'hddL'].includes(m.material?.name)); // ni reflet sur la vitre, ni étiquettes brûlées
  const cutaway = new Cutaway(lab);
  let ui, atelier, viewI = 0;
  const board = new Board(scene, lab, (id) => { const [k] = id.split(':'); if (k === 'check' && controls.xr && lab.mode !== 'instruction') { ui.coach.did('check');
    if (['panne', 'examen'].includes(lab.mode)) return lab.emit('msg', 'Contrôle désactivé dans cette séance.', 'info');
    const L = R.inspect(lab.s); lab.emit('msg', L.length ? `${L.length} point(s) à corriger. ${L[0].text}` : 'Montage complet : rien ne manque.', L.length ? 'warn' : 'ok'); if (L[0]) lab.mark(L[0].target, 6);
  } else ui.act(id); });
  const casters = [...lab.meshes(), ...room.meshes].filter((m) => m.castShadow !== false && !['wall', 'floor', 'ceil', 'led', 'hit', 'glass'].includes(m.material?.name)); casters.forEach((m) => light.sh.addShadowCaster(m, false)); Object.values(lab.screws).forEach((s) => s.meshes.forEach((m) => light.sh.addShadowCaster(m, false))); await step('Installation des 20 tables…'); const copies = new Copies(scene, room, lab, !lowQ); board.table = () => atelier?.k ?? 0;

  // ------------------------------------------------ caméra
  // On est toujours une personne debout dans la salle : une vue est une place où se tenir et se pencher (walk.js), jamais une caméra qui tourne autour du PC
  let walk = null, xr = null, passage = null, net = false; const go = (t, a, b, r, bras) => { if (!controls.xr) walk.regarder(t.asArray(), a, b, r, { net, bras }); };
  const nar = () => (innerWidth < innerHeight ? 1.7 : 1);
  const V = { trace: () => { const wide = innerWidth > 900, r = Math.max(0.92, Math.min(1.85, (wide ? 1.3 : 1) * innerHeight / innerWidth)); go(new Vector3(wide ? -0.47 - r * 0.1 : -0.435, wide ? 1.2 : 1.2 + r * 0.16, 0.12), -Math.PI / 2, 1.08, r); }, all: () => go(new Vector3(-0.12, 1.0, -0.03), -Math.PI / 2 - 0.03, 1.02, 1.72 * nar()), pc: () => (lab.s.upright ? go(new Vector3(-0.45, 1.15, 0), -Math.PI / 2 - 0.12, 1.32, 0.86 * nar()) : go(new Vector3(-0.45, 0.98, 0), -Math.PI / 2, 0.42, 0.78 * nar())), rear: () => go(new Vector3(-0.66, lab.s.upright ? 1.12 : 1.0, 0.0), Math.PI + 0.35, 1.15, 0.75 * nar()), mat: () => go(new Vector3(0.3, 0.92, -0.19), -Math.PI / 2, 0.55, 0.95 * nar()), screen: () => go(new Vector3(0.35, 1.2, 0.36), -Math.PI / 2, 1.5, 0.62 * nar()) };
  // tout l'intérieur d'un coup d'œil : face à l'ouverture (à l'aplomb si le boîtier est couché), cadré entre les panneaux
  V.inside = () => {
    const wide = innerWidth > 900, st = document.getElementById(ui.root.classList.contains('seul') ? 'tuto' : 'steps').getBoundingClientRect(), bar = document.getElementById('bar').getBoundingClientRect(), z = { l: wide ? st.right + 16 : 10, r: innerWidth - (wide ? 84 : 10), t: wide ? 74 : st.bottom + 10, b: bar.top - 12 };
    const { dist, dx, dy } = fit(0.5, z, innerWidth, innerHeight), up = lab.s.upright, c = Vector3.TransformCoordinates(new Vector3(0, 0.11, 0), lab.caseNode.computeWorldMatrix(true)); // plus près que le bord : 0,11 m de fond à l'ouverture
    c.x -= dx; if (up) c.y -= dy; else c.z -= dy; go(c, -Math.PI / 2, up ? Math.PI / 2 : 0.02, dist + 0.11);
  };
  V.plat = () => (lab.s.upright ? V.all() : go(new Vector3(-0.16, 0.95, -0.04), -Math.PI / 2, 0.3, 1.25 * nar())); // boîtier couché et tapis vus d'en haut : on voit la pièce et sa place
  const names = { inside: 'Intérieur du boîtier', trace: 'Trajet de l’instruction', all: 'Vue d’ensemble', pc: 'Boîtier', rear: 'Face arrière', mat: 'Pièces sur l’établi', screen: 'Écran' };
  const hooks = {
    view: (k) => { if (!k) { const l = lab.mode === 'instruction' ? ['trace', 'pc'] : ['all', 'inside', 'pc', 'rear', 'mat', 'screen']; viewI = (viewI + 1) % l.length; k = l[viewI]; ui.toast(names[k], 'info'); } V[k](); }, home: () => { viewI = 0; lab.mode === 'instruction' ? V.trace() : V.all(); }, bios: () => (screen.bios = !screen.bios), vr: () => { audio.init(); xr?.enter(); },
    zoom: (k) => { // + sur une étape guidée ou une pièce choisie : on va droit dessus
      const t = k > 0 && (lab.markT || ui.sel), p = t && lab.targetPos(t); if (!p) return zoom.push(k * 0.45);
      walk.lookAt(p, Math.max(0.12, 1.1 * Vector3.Distance(p, cam.position) * Math.tan(cam.fov / 2)));
    },
    walk: () => (walk.seat ? walk.lever() : hooks.home()), // se relever, ou revenir à sa table
    focus: (t) => {
      if (!t) return; const p = lab.targetPos(t), screw = t.kind === 'screw', back = (screw && ['psu', 'fan', 'panel'].includes(t.id.split(':')[0])) || t.kind === 'psuSwitch' || (t.kind === 'cable' && ['cord', 'hdmi'].includes(t.id) && t.end !== 'a');
      if (p && t.kind === 'cable' && t.end === 'a' && ['cord', 'hdmi'].includes(t.id)) return t.id === 'hdmi' ? go(p.clone(), Math.PI - 0.3, 1.3, 0.45 * nar(), 1.3) : go(p.clone(), -Math.PI / 2 + 0.3, 1.2, 0.6 * nar()); // prise murale ; dos de l'écran : on passe la tête derrière
      if (back) return p ? go(p.clone(), Math.PI + 0.35, 1.15, (screw ? 0.34 : 0.5) * nar()) : V.rear(); if (!p) return;
      go(p.clone(), -Math.PI / 2, lab.s.upright ? 1.2 : 0.55, (screw ? 0.28 : 0.5) * nar());
    },
    bootView: (r) => { if (r.power && !controls.xr) { ui.toast(r.ok ? 'Démarrage…' : 'Sous tension : observez les ventilateurs, les voyants et l’écran.', 'info'); if (walk.seat) go(new Vector3(-0.06, 1.12, 0.1), -Math.PI / 2, 1.28, 1.45 * nar()); } else if (!r.power) ui.toast(r.symptom, 'warn'); },
  };
  ui = new UI(lab, hooks); const controls = new Controls(scene, cam, lab, ui); ui.board = board; ui.bat = session.bat;
  walk = new Walk(cam, { onChange: () => {}, blocked: () => !!ui.modal || controls.xr || !!passage?.en, still: () => !!controls.part || !!controls.cab || (!!controls.hover && controls.hover.kind !== 'case') });
  if (session.bat) ui.passage = controls.passage = passage = new Passage({ cam, walk, portes: room.portes, bat: session.bat, audio, dire: (t) => ui.toast(t, 'info'), modal: () => !!ui.modal || controls.xr });
  atelier = ui.atelier = new Atelier({ lab, room, copies, light, cam, walk, ui, controls, passage: () => passage, xr: () => xr, vue: () => hooks.home() });
  const zoom = atelier.zoom = new Zoom(scene, cam, walk, { blocked: () => !!ui.modal || controls.xr, onUse: () => {} });
  canvas.addEventListener('pointerdown', () => { audio.init(); walk.aim = null; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ------------------------------------------------ tutoriel
  let aimed = ''; const coach = (ui.coach = board.coach = new Coach({
    ctx: () => ({ lab, ui, trace }), appareil: () => (controls.xr ? 'casque' : matchMedia('(pointer:coarse)').matches ? 'doigt' : 'souris'), libre: () => lab.mode === 'libre', hote: () => session.isHost,
    cible: (t) => { const j = JSON.stringify(t); if (j !== aimed) { aimed = j; lab.setGuide(t); } }, montre: (m, t) => (V[m] ? V[m]() : hooks.focus(t)), son: () => audio.ok(), change: (e) => { card.draw(); board.dirty = true; if (e && controls.xr && !coach.ok) lab.emit('msg', `${e.t}. Lisez le tableau mural.`, 'info'); },
  })), card = new Card(ui.root, coach), moves = new Moves(coach); let cardT = 0;
  atelier.coach = coach; for (const k of ['remove', 'install', 'screw']) lab.on('done', (d, id) => d === k && coach.did(k, { id }));
  const guide = (dt) => { moves.tick(dt, scene.activeCamera, walk, zoom, false, controls.xr); coach.tick(dt); if (coach.on && (cardT += dt) > 0.12) { cardT = 0; card.draw(); } };

  let settle = false; // le boîtier bascule : on cadre une fois qu'il est posé
  lab.on('done', (k) => { if (k === 'tilt' && !controls.xr && walk.seat) settle = true; });

  // ------------------------------------------------ rendu
  if (!lowQ) {
    const pp = new DefaultRenderingPipeline('pp', true, scene, [cam]); pp.samples = 4; pp.bloomEnabled = true; pp.bloomThreshold = 0.95; pp.bloomWeight = 0.12; pp.bloomKernel = 48; pp.bloomScale = 0.5; pp.sharpenEnabled = true; pp.sharpen.edgeAmount = 0.16; pp.sharpen.colorAmount = 1; pp.imageProcessing.vignetteEnabled = true; pp.imageProcessing.vignetteWeight = 1.1;
    if (q.get('ao') !== '0') { const ao = new SSAO2RenderingPipeline('ao', scene, { ssaoRatio: 0.5, blurRatio: 1 }, [cam]); ao.radius = 0.05; ao.totalStrength = 0.95; ao.base = 0.08; ao.samples = 16; ao.maxZ = 6; ao.minZAspect = 0.5; ao.expensiveBlur = true; window.__ao = ao; }
  }
  scene.onBeforeRenderObservable.add(() => { const dt = Math.min(0.05, engine.getDeltaTime() / 1000); passage?.tick(dt); walk.update(dt); atelier.tick(dt); if (!controls.xr) zoom.update(dt); if (settle && !lab.tilting) { settle = false; if (walk.seat && !controls.xr) lab.s.upright ? V.pc() : V.inside(); } soft(Math.min(1, dt * 4));
    cutaway.update(dt, scene.activeCamera.globalPosition, controls.xr); ui.posture(!!walk.seat); screen.update(controls.xr ? dt / 4 : dt); /* en casque, redessiner l'écran moins souvent évite des à-coups */ board.update(); ui.frame(); guide(dt); });
  await step('Éclairage et reflets…'); window.__scene = scene; engine.runRenderLoop(() => scene.render()); await Promise.race([scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]); const fitView = () => { dpr(); engine.resize(); }; addEventListener('resize', fitView); const ro = new ResizeObserver(fitView); ro.observe(engine.getRenderingCanvas()); enPartant(() => ro.disconnect()); /* rattrape aussi un changement de taille survenu pendant le chargement */ await light.bakeEnv();
  Object.assign(window, { __lab: lab, __scene: scene, __ui: ui, __cam: cam, __V: V, __engine: engine, __light: light, __go: go, __walk: walk, __trace: trace, __at: atelier });
  lab.start('libre');
  const social = new Social(session, ui), presence = new Presence(scene, session, { repere: () => atelier.ici, table: () => atelier.k, hold: () => { const id = [...lab.held][0]; return id ? { id, p: lab.parts[id].node.position, q: lab.parts[id].node.rotationQuaternion } : null; }, onHold: (id, p) => lab.remoteHold(id, p), hands: () => (controls.xr ? [...(xr?.hands || [])].map((h) => h.anchor.position) : []) });
  atelier.pres = presence; atelier.moi = () => session.me; const share = new LabShare(lab, trace, session, ui, social, presence, atelier), past = session.start((e, live) => share.apply(e, live)); share.live = true; share.arrive(); if (!session.bat) atelier.bascule(maPlace(session)); atelier.garde = (k) => { try { sessionStorage.setItem('table', `${session.room.code}:${k}`); } catch { /* stockage refusé */ } }; net = true; hooks.home(); net = false; if (session.bat) { { const p = ARRIVEE.architecture, o = atelier.ici; walk.placer({ ...p, x: p.x - o.x, z: p.z - o.z }); } session.sortie = async () => { if (controls.xr) await xr?.quitter?.(); }; if (session.bat.commun.muet) ui.act('mute'); } window.__s = session; window.__pr = presence;
  if (past && share.tuto) coach.start('architecture'); if (!past) { if (q.has('tuto') && session.isHost) ui.act('mode:tuto'); else if (q.get('mode')) lab.start(q.get('mode')); else if (session.isHost) ui.menu(); else ui.toast('L’hôte n’a pas encore choisi de séance. En attendant, l’atelier est libre.', 'info'); }
  const L = document.getElementById('load'); L.style.opacity = 0; setTimeout(() => L.remove(), 550);
  try { xr = await setupXR(scene, lab, ui, board, controls, light, engine, room.room); window.__xr = xr; if (xr) ui.root.querySelector('[data-a=vr]').hidden = false; } catch (e) { console.warn('WebXR indisponible', e); }
}
