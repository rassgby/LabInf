// Mode casque : mains gantées, saisie proche ou à distance, outils tenus, vibrations, messages.
import { MeshBuilder, TransformNode, Vector3, Quaternion, Matrix, Ray, DynamicTexture, StandardMaterial, Color3 } from './babylon.js';
import * as R from './rules.js';
import { Geo } from './geo.js';
import { resolve } from './walk.js';
import { SALLE } from './tables.js';
import { M, FONT } from './materials.js';
import { Comfort, handPose, outputCanvasOptions, wristFor } from './vr.js';

const H = Math.PI / 2, SNAP = 0.055;
/** Gant articulé */
export const makeGlove = (scene, side) => {
    const root = new TransformNode('glove_' + side, scene), s = side === 'left' ? 1 : -1, g = new Geo(), c = '#2b3f52', c2 = '#1b2732';
    g.box(M.rubber, [0.03, 0.082, 0.092], [-s * 0.024, 0.004, -0.006], { c, b: 0.012 }); g.cyl(M.rubber, 0.062, 0.05, [-s * 0.022, -0.002, -0.072], { ax: 'z', c: c2, t: 18 }); g.torus(M.gloss, 0.064, 0.008, [-s * 0.022, -0.002, -0.093], { ax: 'z', c: '#f2b705' }); const ms = g.build('gl', root, scene, null, { noCast: true }); const F = [];
    const finger = (y, z, l, thumb) => { const k = new TransformNode('f', scene); k.parent = root; k.position.set(-s * (thumb ? 0.012 : 0.024), y, z); const a = new Geo(); a.cyl(M.rubber, 0.019, l * 0.55, [0, 0, l * 0.27], { ax: 'z', c, t: 12 }); a.sphere(M.rubber, 0.0205, [0, 0, l * 0.55], { c, t: 8 }); ms.push(...a.build('fa', k, scene, null, { noCast: true })); const t = new TransformNode('t', scene); t.parent = k; t.position.z = l * 0.55; const b = new Geo(); b.cyl(M.rubber, 0.018, l * 0.42, [0, 0, l * 0.21], { ax: 'z', c, t: 12, dt: 0.0165 }); b.sphere(M.rubber, 0.0172, [0, 0, l * 0.42], { c: c2, t: 8 }); ms.push(...b.build('fb', t, scene, null, { noCast: true })); F.push({ k, t, thumb }); };
    [0.034, 0.012, -0.01, -0.031].forEach((y, i) => finger(y, 0.04, [0.076, 0.084, 0.078, 0.062][i])); finger(0.046, -0.02, 0.07, true); ms.forEach((m) => { m.isPickable = false; });
    return { root, pose(v) { for (const f of F) { if (f.thumb) { f.k.rotation.set(-0.35, s * (0.25 + v * 0.35), 0); f.t.rotation.y = s * v * 0.5; } else { f.k.rotation.y = s * (0.2 + v * 0.95); f.t.rotation.y = s * (0.25 + v * 1.0); } } } };
  };
/** salle : nœud qui porte la salle ; il glisse quand on change de table */
export async function setupXR(scene, lab, ui, board, controls, light, engine, salle) {
  if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-vr').catch(() => false))) return null;
  const { x0, x1, z0, z1 } = SALLE, floor = MeshBuilder.CreateGround('xrFloor', { width: x1 - x0 - 0.4, height: z1 - z0 - 0.4 }, scene); floor.parent = salle; floor.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); floor.visibility = 0; floor.isPickable = true;
  const { WebXRDefaultExperience } = await import('./babylon-xr.js'), xr = await WebXRDefaultExperience.CreateAsync(scene, {
    floorMeshes: [floor], teleportationOptions: { forceHandedness: 'right' }, outputCanvasOptions: { ...outputCanvasOptions } /* Babylon y inscrit la toile : une copie par lieu */, disableDefaultUI: true, disableNearInteraction: true, inputOptions: { doNotLoadControllerMeshes: true, disableOnlineControllerRepository: true },
    handSupportOptions: { handMeshes: { disableDefaultMeshes: true }, jointMeshes: { scaleFactor: 0.85 } },
  });
  if (!xr.baseExperience) return null;
  xr.pointerSelection.displayLaserPointer = true; xr.pointerSelection.displaySelectionMesh = false;
  const hands = new Set(); const base = xr.baseExperience;

  // --- message flottant devant l'utilisateur
  const ht = new DynamicTexture('hud', { width: 1024, height: 200 }, scene, true); ht.hasAlpha = true; const hm = new StandardMaterial('hudM', scene); hm.diffuseTexture = ht; hm.opacityTexture = ht; hm.disableLighting = true; hm.emissiveColor = Color3.White(); const hud = MeshBuilder.CreatePlane('hudP', { width: 0.62, height: 0.121 }, scene); hud.material = hm; hud.isPickable = false; hud.renderingGroupId = 1; hud.setEnabled(false); let hudT = 0;
  const say = (t, k) => { if (!controls.xr) return; const c = ht.getContext(); c.clearRect(0, 0, 1024, 200); c.fillStyle = { danger: '#a8261d', warn: '#8a5200', esd: '#8a5200', ok: '#15693f' }[k] || '#1d3f55'; c.beginPath(); c.roundRect(4, 4, 1016, 192, 22); c.fill(); c.fillStyle = '#fff'; c.font = `600 38px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = ['']; for (const w of t.split(' ')) { if (c.measureText(L.at(-1) + w).width > 940) L.push(''); L[L.length - 1] += w + ' '; } L.slice(0, 3).forEach((l, i) => c.fillText(l.trim(), 512, 102 + (i - (Math.min(3, L.length) - 1) / 2) * 50)); ht.update(true); hud.setEnabled(true); hudT = 4.5; };
  lab.on('msg', say);
  lab.on('boot', (r) => setTimeout(() => { if (!controls.xr || !lab.boot) return; const hide = ['panne', 'examen'].includes(lab.mode); say(r.ok ? (r.warnings.length ? (hide ? 'Le PC démarre, mais quelque chose reste à corriger.' : r.warnings[0].text) : 'Le PC démarre parfaitement.') : hide ? r.symptom : r.symptom + ' ' + r.cause, r.ok && !r.warnings.length ? 'ok' : 'warn'); }, r.ok ? 11000 : 4500));

  const glove = (side) => makeGlove(scene, side);

  // --- recherche de l'objet à saisir
  const tmp = new Vector3();
  function nearest(p, h) {
    let best = null; const s = lab.s, add = (d, meta, max, bias = 0) => { if (d < max && (!best || d + bias < best.w)) best = { w: d + bias, meta }; };
    for (const id in lab.parts) { if (lab.held.has(id) || lab.parts[id].seating) continue; const q = lab.parts[id], inv = q.node.computeWorldMatrix(true).clone().invert(); Vector3.TransformCoordinatesToRef(p, inv, tmp); const d = Math.hypot(tmp.x - Math.max(q.lo.x, Math.min(q.hi.x, tmp.x)), tmp.y - Math.max(q.lo.y, Math.min(q.hi.y, tmp.y)), tmp.z - Math.max(q.lo.z, Math.min(q.hi.z, tmp.z))); add(d, { kind: 'part', id }, 0.07, q.size.length() * 0.09); }
    for (const k in lab.screws) { const c = lab.screws[k]; if (c.busy || !s.parts[c.part]) continue; if (h.tool !== 'driver' && !c.thumb) continue; Vector3.TransformCoordinatesToRef(c.pos, lab.parts[c.part].node.getWorldMatrix(), tmp); add(Vector3.Distance(h.tip(), tmp), { kind: 'screw', id: k }, h.tool === 'driver' ? SNAP : 0.045, -0.05); }
    if (h.tool === 'hand') for (const k in lab.cables) for (const end of R.endsOf(k)) add(Vector3.Distance(p, lab.cables[k].plug(end).position), { kind: 'cable', id: k, end }, 0.065, -0.012);
    if (h.tool === 'hand') for (const k in lab.tools) { const t = lab.tools[k]; if (t.hand || !t.node.isEnabled()) continue; add(Vector3.Distance(p, t.node.getAbsolutePosition().add(k === 'driver' ? new Vector3(0, 0, 0.12).applyRotationQuaternion(Quaternion.Identity()) : Vector3.Zero())), { kind: 'tool', id: k }, 0.11, -0.03); }
    add(Vector3.Distance(p, lab.parts.motherboard.lever.getAbsolutePosition().add(new Vector3(0, lab.s.lever === 'open' ? 0.04 : 0, -0.05))), { kind: 'lever' }, 0.045, -0.015);
    add(Vector3.Distance(p, lab.parts.psu.switch.getAbsolutePosition()), { kind: 'psuSwitch' }, 0.045, -0.02); add(Vector3.Distance(p, lab.case.button.getAbsolutePosition()), { kind: 'power' }, 0.045, -0.02); return best?.meta;
  }
  const pulse = (h, v, ms) => { try { h.src.motionController?.pulse(v, ms); } catch { /* sans vibreur */ } };
  const at = (z, x) => ({ p: new Vector3(0, 0, z), q: Quaternion.FromEulerAngles(x, 0, 0) }), HOLD = { driver: at(0.16, -H), paste: at(0.1, -H), wipe: at(0.07, H) }, told = new Set();
  const USE = { driver: 'Tournevis en main. Approchez la pointe d’une vis : il s’aligne. Gâchette pour visser ou dévisser, bouton A ou X pour ranger.', paste: 'Seringue en main. Approchez-la du processeur, puis gâchette. Bouton A ou X pour ranger.', wipe: 'Chiffon en main. Approchez-le du processeur, puis gâchette. Bouton A ou X pour ranger.' };
  const setTool = (h, id) => { // outil physiquement dans la main
    if (h.tool !== 'hand') { const t = lab.tools[h.tool]; t.hand = false; lab._toolHome(h.tool); } for (const o of hands) if (o !== h && o.tool === id && id !== 'hand') { lab.tools[id].hand = false; o.tool = 'hand'; }
    h.tool = id; lab.tool = id; lab.emit('tool', id); if (id !== 'hand') { const t = lab.tools[id]; t.hand = true; t.node.parent = h.wrist; t.node.position = HOLD[id].p.clone(); t.node.rotationQuaternion = HOLD[id].q.clone(); if (!told.has(id)) { told.add(id); say(USE[id], 'info'); } } pulse(h, 0.4, 40); lab.audio.tap();
  };
  function press(h) {
    if (h.part || h.cab) return; h.closed = true; const p = h.pos(); let far = false, d = h.snap ? { kind: 'screw', id: h.snap } : nearest(p, h);
    if (!d) { const ray = h.ray(), r = scene.pickWithRay(ray, (m) => m.isPickable && m.isEnabled() && m.metadata); if (r?.hit && r.distance < 5) { d = r.pickedMesh.metadata; if (d.kind === 'cable' && !d.end) d = { ...d, end: lab.cables[d.id].endAt(r.pickedPoint) }; far = true; if (d.kind === 'cy') { if (lab.trace.click(d.id, r.getTextureCoordinates())) pulse(h, 0.5, 40); return; } if (d.kind === 'board') { if (board.click(r.getTextureCoordinates())) { pulse(h, 0.5, 40); lab.audio.tap(); } return; } } }
    if (!d) return; pulse(h, 0.35, 30);
    if (lab.mode !== 'instruction' && lab.pasteAt(d, h.tool, far ? null : p)) { lab.usePaste(h.tool); return; }
    switch (d.kind) {
      case 'part': if (d.id === 'cpu' && ['paste', 'wipe'].includes(h.tool)) { lab.usePaste(h.tool); return; } if (h.tool !== 'hand') { say('Rangez l’outil (bouton A ou X) pour saisir une pièce.', 'info'); return; }
        if (lab.grab(d.id)) { h.part = d.id; const n = lab.parts[d.id].node; lab.parts[d.id].app = null; if (far) { h.off = null; } else { const inv = h.anchor.computeWorldMatrix(true).clone().invert(); h.off = Matrix.Compose(Vector3.One(), n.rotationQuaternion, n.position).multiply(inv); } } break;
      case 'screw': lab.tool = h.tool; lab.screw(d.id); break; case 'cable': if (h.tool === 'hand' && lab.grabCable(d.id, d.end)) { h.cab = d.id; h.end = d.end; } break;
      case 'tool': d.id === 'strap' ? lab.strap() : setTool(h, d.id); break; case 'lever': lab.lever(); break; case 'psuSwitch': lab.psuSwitch(); break; case 'power': lab.power(); break; case 'porte': controls.passage?.franchir(d.id); break; case 'table': ui.atelier.aller(d.id); break;
    }
  }
  const SYM = { battery: 'axis', fan: 'fan', cooler: 'half' };
  function angle(id, q, w) { const rel = Quaternion.Inverse(w).multiply(q), up = Vector3.Up().applyRotationQuaternion(rel), rt = Vector3.Right().applyRotationQuaternion(rel), fw = Vector3.Forward().applyRotationQuaternion(rel), ac = (v) => Math.acos(Math.max(-1, Math.min(1, v))); if (SYM[id] === 'axis') return ac(up.y); if (SYM[id] === 'fan') return ac(rt.x); if (SYM[id] === 'half') return Math.max(ac(up.y), ac(Math.abs(fw.z))); return Math.max(ac(up.y), ac(fw.z)); }
  function slotNear(h) { const n = lab.parts[h.part].node; let b = null; for (const s of lab.freeSlots(h.part)) { const w = lab.slotWorld(s), d = Vector3.Distance(w.p, n.position), a = angle(h.part, n.rotationQuaternion, w.q); if (d < 0.11 && (!b || d < b.d)) b = { s, d, a }; } return b; }
  function release(h) {
    h.closed = false; if (h.part) { const id = h.part, b = slotNear(h); h.part = null; if (b && b.a < 0.9) { if (lab.place(id, b.s)) pulse(h, 0.9, 90); } else if (b) { lab.stats.errors++; say(id.startsWith('ram') || id === 'cpu' ? 'Mauvais sens : regardez le détrompeur et retournez la pièce.' : 'Orientation incorrecte : alignez la pièce avec la silhouette.', 'warn'); lab.audio.error(); lab.toHome(id); } else lab.drop(id); }
    if (h.cab) { const id = h.cab; h.cab = null; const p = lab.cables[id].cur[h.end === 'a' ? 'A' : 'B'].p, n = lab.portNear(id, h.end, (w) => { const d = Vector3.Distance(w.p, p); return d < 0.075 ? d : null; }); if (n && !n.ok) { lab.releaseCable(id, h.end, false); lab.stats.errors++; lab.audio.error(); say(`Ce port attend : ${R.cableName(n.k, n.end)}.`, 'warn'); } else { lab.releaseCable(id, h.end, !!n); if (n) pulse(h, 0.8, 70); } }
  }

  xr.input.onControllerAddedObservable.add((src) => {
    const side = src.inputSource.handedness || 'right', isHand = !!src.inputSource.hand, anchor = new TransformNode('anchor_' + side, scene); anchor.rotationQuaternion = Quaternion.Identity(); const wrist = new TransformNode('wrist_' + side, scene); wrist.rotationQuaternion = Quaternion.Identity(); /* main visible : l'ancre, ou l'axe de la vis quand le tournevis est engagé */ const gl = isHand ? null : glove(side); if (gl) gl.root.parent = wrist;
    const h = { src, side, anchor, wrist, snap: null, k: 0, tool: 'hand', closed: false, curl: 0, gl, pos: () => Vector3.TransformCoordinates(new Vector3(0, 0, isHand ? 0 : 0.05), anchor.computeWorldMatrix(true)), tip: () => (h.tool === 'hand' ? h.pos() : Vector3.TransformCoordinates(HOLD[h.tool].p, anchor.computeWorldMatrix(true))), ray: () => { const r = new Ray(Vector3.Zero(), Vector3.Forward(), 6); src.getWorldPointerRayToRef(r); return r; } }; hands.add(h);
    src.onMotionControllerInitObservable.add((mc) => {
      for (const t of ['trigger', 'squeeze']) for (const c of mc.getAllComponentsOfType(t)) c.onButtonStateChangedObservable.add(() => { if (!c.changes.pressed) return; if (c.pressed) { if (t === 'trigger' || h.tool === 'hand') press(h); /* outil en main : serrer la poignée le tient, seule la gâchette agit */ } else if (![...mc.getAllComponentsOfType('trigger'), ...mc.getAllComponentsOfType('squeeze')].some((k) => k.pressed)) release(h); });
      for (const id of ['a-button', 'x-button', 'b-button', 'y-button']) mc.getComponent(id)?.onButtonStateChangedObservable.add((c) => { if (c.changes.pressed && c.pressed && h.tool !== 'hand') setTool(h, 'hand'); });
    });
    src.onDisposeObservable.add(() => { release(h); if (h.tool !== 'hand') setTool(h, 'hand'); hands.delete(h); gl?.root.dispose(); wrist.dispose(); anchor.dispose(); });
  });
  lab.on('start', () => { for (const h of hands) { h.part = null; h.cab = null; } }); lab.on('tool', (id) => { if (!controls.xr) return; const h = [...hands].find((q) => q.side === 'right') || [...hands][0]; if (h && h.tool !== id && ![...hands].some((q) => q.tool === id)) setTool(h, id); });

  /** La pointe du tournevis près d'une vis : la lame se met dans l'axe, y reste et tourne avec elle ; la main suit */
  function engage(h, dt) {
    const A = h.anchor, W = h.wrist, T = HOLD.driver; let to = null;
    if (h.tool === 'driver') {
      const tip = h.tip(), head = (k) => { const c = lab.screws[k], n = lab.parts[c.part].node.getWorldMatrix(); return Vector3.TransformCoordinates(c.pos, n); }; let key = null, m = SNAP;
      for (const k in lab.screws) { const c = lab.screws[k]; if (c.thumb || !lab.s.parts[c.part] || (c.busy && k !== h.snap)) continue; const d = Vector3.Distance(tip, head(k)) - (k === h.snap ? 0.025 : 0); if (d < m) { m = d; key = k; } }
      if (key !== h.snap) { h.snap = key; if (key) pulse(h, 0.3, 25); }
      if (key) { const c = lab.screws[key], q = new Quaternion(); lab.parts[c.part].node.getWorldMatrix().decompose(undefined, q); let r = q.multiply(c.rot); const up = Vector3.Up().applyRotationQuaternion(r), base = head(key), on = c.busy && Vector3.Distance(c.node.absolutePosition, base) < 0.012; if (on) r = c.node.absoluteRotationQuaternion.clone(); to = wristFor((on ? c.node.absolutePosition : base).add(up.scale(0.0026)), r, T.p, T.q); if (!on) { const y = Vector3.Up().applyRotationQuaternion(A.rotationQuaternion), a = Vector3.Up().applyRotationQuaternion(to.q), x = Vector3.Right().applyRotationQuaternion(to.q); const s = Math.atan2(-Vector3.Dot(y, x), Vector3.Dot(y, a)); to = wristFor(base.add(up.scale(0.0026)), Quaternion.RotationAxis(up, -s).multiply(r), T.p, T.q); } } // la main garde son roulis
    } else h.snap = null;
    h.k += ((to ? 1 : 0) - h.k) * (1 - Math.exp(-dt * 16)); if (h.k < 0.01 && !to) h.k = 0; if (to) h.last = to; const g = h.k ? h.last : null;
    W.position.copyFrom(g ? Vector3.Lerp(A.position, g.p, h.k) : A.position); W.rotationQuaternion.copyFrom(g ? Quaternion.Slerp(A.rotationQuaternion, g.q, h.k) : A.rotationQuaternion);
  }
  let stir = 0; for (const e of ['change', 'done', 'tool']) lab.on(e, () => (stir = performance.now()));
  const comfort = new Comfort(xr, scene, light, { say: (t) => say(t, 'info'), busy: () => lab.tweens.size > 0 || performance.now() - stir < 900 || [...hands].some((h) => h.part || h.cab || h.tool !== 'hand') });
  scene.onBeforeRenderObservable.add(() => {
    if (!controls.xr) return; const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
    if (hudT > 0) { hudT -= dt; const cam = xr.baseExperience.camera, f = cam.getForwardRay().direction, to = cam.globalPosition.add(f.scale(1.05)).add(cam.getDirection(Vector3.Up()).scale(0.24)); /* au-dessus du regard : ne cache ni les mains ni la pièce */ hud.position = hud.position.lengthSquared() < 0.01 || Vector3.Distance(hud.position, to) > 1.5 ? to : Vector3.Lerp(hud.position, to, 1 - Math.exp(-dt * 6)); hud.lookAt(hud.position.add(hud.position.subtract(cam.globalPosition))); if (hudT <= 0) hud.setEnabled(false); }
    // joystick gauche : marche dans la direction du regard
    const stick = [...hands].find((h) => h.side === 'left')?.src.motionController?.getComponentOfType('thumbstick')?.axes;
    if (stick && Math.hypot(stick.x, stick.y) > 0.15) {
      const cam = base.camera, f = cam.getForwardRay().direction, l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l, sp = 1.5 * dt, q = { x: cam.position.x + (fz * stick.x - fx * stick.y) * sp, z: cam.position.z + (-fx * stick.x - fz * stick.y) * sp }; resolve(q); cam.position.x = q.x; cam.position.z = q.z;
    }
    const L = [...hands].find((h) => h.side === 'left'), key = (id) => !!L?.src.motionController?.getComponent(id)?.pressed; comfort.tick(dt, L?.tool === 'hand' ? key('y-button') - key('x-button') : 0);
    let hover = null;
    for (const h of hands) {
      handPose(h.src, h.anchor.rotationQuaternion, h.anchor.position); h.anchor.computeWorldMatrix(true); engage(h, dt); h.curl += ((h.closed || h.tool !== 'hand' ? 1 : 0) - h.curl) * Math.min(1, dt * 16); h.gl?.pose(h.curl * (h.part ? 0.7 : 1));
      if (h.part) {
        const n = lab.parts[h.part].node; if (h.off) h.off.multiply(h.anchor.getWorldMatrix()).decompose(undefined, n.rotationQuaternion, n.position);
        else { const w = lab.freeSlots(h.part)[0], q = w ? lab.slotWorld(w).q : Quaternion.Identity(), c = new Vector3(); lab.parts[h.part].center.rotateByQuaternionToRef(q, c); const to = h.pos().subtract(c); n.position = Vector3.Lerp(n.position, to, 1 - Math.exp(-dt * 14)); n.rotationQuaternion = Quaternion.Slerp(n.rotationQuaternion, q, 1 - Math.exp(-dt * 14)); if (Vector3.Distance(n.position, to) < 0.006) h.off = Matrix.Compose(Vector3.One(), n.rotationQuaternion, n.position).multiply(h.anchor.getWorldMatrix().clone().invert()); }
        const b = slotNear(h), ok = b && b.a < 0.9 ? b.s : null; if (ok !== h.hot) { h.hot = ok; if (ok) pulse(h, 0.3, 25); } lab.hotSlot(h.part, ok);
      } else if (h.cab) { const q = lab.cables[h.cab].drag, m = h.anchor.rotationQuaternion.multiply(Quaternion.FromEulerAngles(-H, 0, 0)); q.p = h.pos(); q.q = m; const n = lab.portNear(h.cab, h.end, (w) => { const d = Vector3.Distance(w.p, q.p); return d < 0.06 ? d : null; }); if (n?.ok) { const w = lab.cables[h.cab].portPose(h.end); q.p = w.p.add(Vector3.Up().applyRotationQuaternion(w.q).scale(0.015)); q.q = w.q; if (!h.hot) pulse(h, 0.3, 25); h.hot = true; } else h.hot = false; }
      else hover = (h.snap && { kind: 'screw', id: h.snap }) || nearest(h.pos(), h) || hover;
    }
    controls.setHover(hover);
  });
  xr.teleportation?.onAfterCameraTeleport?.add(() => { const c = base.camera.position, q = resolve({ x: c.x, z: c.z }); c.x = q.x; c.z = q.z; });
  base.onStateChangedObservable.add((st) => { // 2 = IN_XR, 3 = NOT_IN_XR
    controls.xr = st === 2; if (st === 2) { controls.setHover(null); comfort.start(); const cy = lab.mode === 'instruction', x = cy ? -0.42 : 0, W = ui.atelier.walk, c = W.cam; // on garde sa place et son regard ; penché sur sa table, on se tient devant elle
      if (W.on && !W.seat && !W.auto) { const y = base.camera.position.y; base.camera.position.set(c.target.x, y, c.target.z); base.camera.setTarget(new Vector3(c.target.x - Math.cos(c.alpha), y, c.target.z - Math.sin(c.alpha))); } else { base.camera.position.set(x, base.camera.position.y, cy ? -0.75 : -0.95); base.camera.setTarget(new Vector3(x, 1.2, 0.4)); } base.camera.minZ = 0.03; say(cy ? 'Visez le bloc qui envoie, gâchette, puis celui qui reçoit.' : 'Bienvenue. Approchez la main d’une pièce et serrez la gâchette. Trop bas ou trop haut ? Gardez Y ou X appuyé, manette gauche.', 'info'); } if (st === 3) { const p = base.camera.position, f = base.camera.getForwardRay(1).direction; ui.atelier.walk.placer({ ...resolve({ x: p.x, z: p.z }), a: Math.atan2(-f.z, -f.x) }); comfort.stop(); hud.setEnabled(false); for (const k in lab.tools) { lab.tools[k].hand = false; lab._toolHome(k); } lab.setTool('hand'); }
  });
  lab.on('start', (m) => controls.xr && m === 'instruction' && say('Visez le bloc qui envoie, gâchette, puis celui qui reçoit.', 'info'));
  const glisse = (dx, dz) => { base.camera.position.addInPlaceFromFloats(dx, 0, dz); hud.position.addInPlaceFromFloats(dx, 0, dz); };
  /** Se tenir devant l'établi */
  const devant = () => { const c = base.camera.position; c.x = -0.15; c.z = -0.95; };
  return { xr, hands, glisse, devant, enter: () => base.enterXRAsync('immersive-vr', 'local-floor', xr.renderTarget), quitter: () => base.exitXRAsync() };
}
