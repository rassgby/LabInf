// Confort en casque, commun aux trois salles : taille réglable, main dans l'axe de la manette, éclairage frontal, qualité adaptée.
import { Vector3, Quaternion, Color3 } from '@babylonjs/core';

const UA = globalThis.navigator?.userAgent || '', KEY = 'vr.taille';
/** Navigateur d'un casque autonome : toujours la version allégée, même s'il ne se déclare pas tactile */
export const HEADSET = /OculusBrowser|\bQuest\b|\bPico\b|Wolvic/i.test(UA);
/** Netteté de l'image : le Quest 2 garde la définition de base, les suivants ont de la marge */
const SCALE = /Quest 3/i.test(UA) ? 1.25 : 1, EYE = 1.7, LOW = 1.2, HIGH = 2.2;
export const outputCanvasOptions = { canvasOptions: { antialias: true, depth: true, stencil: false, alpha: false, framebufferScaleFactor: SCALE } };

/** Hauteur des yeux voulue : le réglage gardé, sinon au moins celle d'un adulte debout (assis ou sol mal réglé, on ne se retrouve pas sous l'établi) */
export const eyeHeight = (real, saved) => (Number.isFinite(saved) && saved >= LOW && saved <= HIGH ? saved : Math.max(EYE, Math.min(HIGH, real || EYE)));

/** Pose de la main : position de la poignée, orientation du rayon. La « poignée » WebXR suit le manche, incliné de 45° : tout pointerait vers le plafond */
export function handPose(src, q, p) {
  if (src.inputSource.hand || !src.grip) { (src.grip || src.pointer).computeWorldMatrix(true).decompose(undefined, q, p); return; }
  src.pointer.computeWorldMatrix(true).decompose(undefined, q); p.copyFrom(src.grip.computeWorldMatrix(true).getTranslation());
}

export class Comfort {
  /** busy() : vrai quand quelque chose bouge (les ombres sont alors recalculées). say(texte) : message dans le casque */
  constructor(xr, scene, light, { busy, say }) {
    Object.assign(this, { xr, scene, light, busy, say }); this.cam = xr.baseExperience.camera; this.sm = xr.baseExperience.sessionManager; this.up = 0; this.on = false;
    xr.teleportation?.onAfterCameraTeleport?.add(() => { this.cam.position.y += this.up; }); // Babylon repart de la taille réelle
  }
  get shadows() { return this.light.sh.getShadowMap(); }
  start() {
    const { light: L, sm } = this, f = L.fill; Object.assign(this, { on: true, up: 0, wait: 0.5, awake: 1, sh: 0, slow: 0, level: 0, n: 0, t: 0 });
    this.keep = { hemi: L.hemi.intensity, i: f.intensity, a: f.angle, e: f.exponent, p: f.position.clone(), d: f.direction.clone(), s: f.specular.clone() };
    L.hemi.intensity *= 1.5; f.intensity = 1.1; f.angle = 1.5; f.exponent = 1; f.specular = Color3.Black(); // la lumière d'appoint devient une lampe frontale : on voit dans le boîtier et les baies
    this.shadows.refreshRate = 0; sm.fixedFoveation = 0.4; const r = sm.session?.supportedFrameRates; if (r && [...r].includes(72)) sm.updateTargetFrameRate(72).catch(() => {}); // 72 images tenues valent mieux que 90 manquées
  }
  stop() {
    if (!this.on) return; this.on = false; const { light: L, keep: k } = this, f = L.fill; L.hemi.intensity = k.hemi; f.intensity = k.i; f.angle = k.a; f.exponent = k.e; f.position.copyFrom(k.p); f.direction.copyFrom(k.d); f.specular = k.s; L.key.shadowEnabled = true; this.shadows.refreshRate = 1;
  }
  /** dir : 1 plus grand, -1 plus petit (bouton gardé appuyé) */
  tick(dt, dir = 0) {
    if (!this.on) return; const c = this.cam;
    if (this.wait > 0) { if ((this.wait -= dt) <= 0) { this.base = c.position.y; let s = NaN; try { s = parseFloat(localStorage.getItem(KEY)); } catch { /* stockage refusé */ } const y = eyeHeight(this.base, s); this.up = y - this.base; c.position.y = y; } }
    else if (dir) { const y = Math.max(LOW, Math.min(HIGH, this.base + this.up + dir * dt * 0.35)), d = y - this.base - this.up; this.up += d; c.position.y += d; this.moved = y; }
    else if (this.moved) { try { localStorage.setItem(KEY, this.moved.toFixed(2)); } catch { /* stockage refusé */ } this.say(`Hauteur des yeux : ${this.moved.toFixed(2).replace('.', ',')} m. Gardée pour la prochaine fois.`); this.moved = 0; }
    const f = this.light.fill; f.position.copyFrom(c.globalPosition); f.direction.copyFrom(c.getForwardRay(1).direction);
    this.awake = this.busy() ? 0.6 : this.awake - dt; if (this.awake > 0 && (this.sh -= dt) <= 0) { this.sh = 0.12; this.shadows.resetRefreshCounter(); } // ombres : seulement quand ça bouge
    this.watch(dt);
  }
  /** Trop lent plusieurs secondes de suite : on allège d'un cran, sans jamais revenir en arrière dans la séance */
  watch() {
    const now = performance.now(); this.n++; if (!this.t) { this.t = now; this.n = 0; return; } const s = (now - this.t) / 1000; if (s < 2) return; const fps = this.n / s; this.t = now; this.n = 0; this.slow = fps < 58 && fps > 5 ? this.slow + 1 : 0;
    if (this.slow < 2 || this.level > 1) return; this.slow = 0; this.level++; if (this.level === 1) this.sm.fixedFoveation = 1; else this.light.key.shadowEnabled = false;
  }
}
/** Place « wrist » pour que l'outil, tenu à la pose locale (lp, lq), se retrouve à la pose monde (p, q) */
export function wristFor(p, q, lp, lq) { const Q = q.multiply(Quaternion.Inverse(lq)); return { q: Q, p: p.subtract(lp.rotateByQuaternionToRef(Q, new Vector3())) }; }
