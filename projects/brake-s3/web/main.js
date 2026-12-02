/* ================================================================
   BRAKE-CHECK / DASHCAM — coded three.js remake of ref_95 (62.30 s)
   L1 kit characters + Perfect Kit v4 vehicles/props + audit gates.
   Voice: the reference's own narration (post). Cuts on segments.json
   clauses. Frame contract for render-studio: canvas #c,
   window.renderFrame(f), window.ready. Tracking export:
   window.__TRACK (per frame hero car + scammer head screen data).
   ================================================================ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/addons/geometries/RoundedBoxGeometry.js';
import { createVehicleSystem } from './kit/vehicle.js';
import { makeTree, makeBush } from './kit/trees.js';
import { buildBoard, buildSignPost } from './kit/props.js';
import { partMinY, seatSolve, surfaceTopAt, placeOnSurface, groundVehicle, screenDistPx } from './kit/physics.js';
import { runAudit, worldBox, localBoxOf, boxPair, surfacePair, rimGrip, pointGrip, segSegDist, paintedBox } from './kit/audit.js';

const W = 1080, H = 1920, FPS = 30, DUR = 62.30, TOTAL = 1869;
const params = new URLSearchParams(location.search);
/* STYLE: one of S1..S5 — baked per bundle via window.__STYLE in index.html,
   or ?style= for local proofing. Every style re-stages hook, camera
   language and acting IN THE SCENE (not post). */
const STYLE = params.get('style') || window.__STYLE || 'S2';
const SCALE = parseFloat(params.get('scale') || '1');   /* local preview cost control only; bundles use 1 */
const PROOF = params.get('proof');           // 'hook' | 'money' | 'dash'
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
renderer.setSize(Math.round(W * SCALE), Math.round(H * SCALE)); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, W / H, 0.1, 4000);
scene.fog = new THREE.Fog(0xa7bccb, 120, 900);

let seed = 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  if (opts.srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
function box(w, h, d, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  (parent || scene).add(m); return m;
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
/* deterministic keyframe track: pts = [[t, v], ...] linear between */
function track(pts) { return (t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) { if (t <= pts[i][0]) { const [t1, v1] = pts[i - 1], [t2, v2] = pts[i]; return lerp(v1, v2, (t - t1) / Math.max(1e-6, t2 - t1)); } } return pts[pts.length - 1][1]; }; }

/* ---------- sky + lights (grade-driven) ---------- */
const SUN_DIR = new THREE.Vector3(0.38, 0.62, 0.52).normalize();
const skyUni = { sunDir: {value: SUN_DIR}, uTop: {value: new THREE.Color(0x2a5f9e)}, uMid: {value: new THREE.Color(0x6fa3d8)}, uHor: {value: new THREE.Color(0xbcd3e6)}, uSunCol: {value: new THREE.Color(0xffe9c4)} };
const skyMat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUni,
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec3 vDir; uniform vec3 sunDir, uTop, uMid, uHor, uSunCol;
    void main(){ float h = clamp(vDir.y, -0.08, 1.0);
      vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.22, h)); col = mix(col, uTop, smoothstep(0.18, 0.75, h));
      float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
      col += uSunCol * (pow(s, 3000.0) * 0.9 + pow(s, 120.0) * 0.13 + pow(s, 10.0) * 0.10);
      gl_FragColor = vec4(col, 1.0); }`});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 20), skyMat));
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyOnly = new THREE.Scene(); skyOnly.add(new THREE.Mesh(new THREE.SphereGeometry(50, 40, 20), skyMat));
  scene.environment = pmrem.fromScene(skyOnly, 0.04).texture; scene.environmentIntensity = 0.5; pmrem.dispose();
}
const sun = new THREE.DirectionalLight(0xffdfae, 3.0);
sun.position.copy(SUN_DIR).multiplyScalar(600); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
sun.shadow.camera.near = 200; sun.shadow.camera.far = 1400; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.5; sun.shadow.radius = 4;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xbdd0e4, 0x33473c, 0.35); scene.add(hemi);
const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35); fill.position.set(-250, 300, 700); scene.add(fill);

/* colour arc of the reference: bright day -> purple dusk -> night -> warm office -> grey rain */
const GRADES = {
  day:    {top: 0x2a5f9e, mid: 0x6fa3d8, hor: 0xbcd3e6, sunCol: 0xffe9c4, sunI: 3.0, sunC: 0xffdfae, hemiI: 0.35, fog: 0xa7bccb, fogN: 120, fogF: 900, exp: 1.06, amb: 0.5},
  dusk:   {top: 0x3b2d6e, mid: 0x7a4d9e, hor: 0xe88ca0, sunCol: 0xff9a5c, sunI: 1.5, sunC: 0xffb37a, hemiI: 0.22, fog: 0x6a5583, fogN: 90, fogF: 620, exp: 1.02, amb: 0.35},
  night:  {top: 0x060d24, mid: 0x10224a, hor: 0x27355c, sunCol: 0x8fb4ff, sunI: 0.55, sunC: 0xaac4ff, hemiI: 0.12, fog: 0x0a1428, fogN: 60, fogF: 420, exp: 1.0, amb: 0.22},
  office: {top: 0x87b5d9, mid: 0xa8c8e2, hor: 0xd8e6f0, sunCol: 0xffe9c4, sunI: 1.6, sunC: 0xffe2b0, hemiI: 0.5, fog: 0xc8d4de, fogN: 200, fogF: 1500, exp: 1.05, amb: 0.6},
  home:   {top: 0x1c2a52, mid: 0x35477a, hor: 0x6a5a7a, sunCol: 0xffc98a, sunI: 0.9, sunC: 0xffd2a0, hemiI: 0.3, fog: 0x2c3550, fogN: 120, fogF: 900, exp: 1.03, amb: 0.4},
  rain:   {top: 0x51606e, mid: 0x76828c, hor: 0xa8b2b5, sunCol: 0xd8dee2, sunI: 1.1, sunC: 0xcfd8de, hemiI: 0.32, fog: 0x8a979e, fogN: 45, fogF: 380, exp: 1.0, amb: 0.38},
};
let curGrade = '';
function applyGrade(name) {
  if (name === curGrade) return; curGrade = name;
  const g = GRADES[name];
  skyUni.uTop.value.setHex(g.top); skyUni.uMid.value.setHex(g.mid); skyUni.uHor.value.setHex(g.hor); skyUni.uSunCol.value.setHex(g.sunCol);
  sun.intensity = g.sunI; sun.color.setHex(g.sunC); hemi.intensity = g.hemiI;
  scene.fog.color.setHex(g.fog); scene.fog.near = g.fogN; scene.fog.far = g.fogF;
  renderer.toneMappingExposure = g.exp; scene.environmentIntensity = g.amb;
  roadMat.color.setHex(name === 'rain' ? 0x5a5e60 : 0xffffff);
  for (const c of ALL_CARS) c.userData.lights.visible = (name === 'dusk' || name === 'night' || name === 'rain' || name === 'home');
}
/* camera shake: impact kick, damped — driven by absolute time */
const IMPACTS = [2.95, 31.0, 48.05];
function shakeAmp(t) { let a = 0; for (const ti of IMPACTS) { const d = t - ti; if (d >= 0 && d < 0.45) a = Math.max(a, (1 - d / 0.45) * 0.055); } return a; }
function applyCam(px, py, pz, lx, ly, lz, t, fov = 58) {
  const a = shakeAmp(t);
  const ox = a * Math.sin(t * 91.7) * 1.4, oy = a * Math.sin(t * 113.3 + 2.0), oz = a * Math.sin(t * 79.1 + 4.0);
  camera.position.set(px + ox, py + oy, pz + oz);
  camera.lookAt(lx + ox * 0.6, ly + oy * 0.6, lz);
  camera.fov = fov; camera.updateProjectionMatrix();
  /* sun shadow follows the action so shadows stay crisp in every set */
  sun.position.set(px + SUN_DIR.x * 600, SUN_DIR.y * 600, pz + SUN_DIR.z * 600);
  sun.target.position.set(px, 0, pz);
}
const L1_INK = '#241726', L1_FACE = '#fdf9f6', L1_LIMB = '#3a2a2c', L1_SHADE = '#cfc3d6';
const SK = {T: 0.18, S: 0.18, FH: 0.035, HX: 0.06, NECK: 0.49, HC: 0.205, SX: 0.135, SY: 0.375, UA: 0.215, FA: 0.2, RX: 0.258, RY: 0.252, TOP: 0.56, BOT: 0.075};
const L1_OUT = 0.0135, L1_LIMB_INK = 0.0105;
const L1_LOOKS = {
  man:      {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'part',  hat: 'cap',    hatCol: '#5a5866', outfit: 'overalls', main: '#ece0c6', second: '#4f7fa0', accent: '#f2b234', bigArms: true, mustache: true, wide: 1.18, shoe: '#3a2620'},
  youngman: {skin: '#f0d2b6', hair: '#2a1f1a', hairStyle: 'slick', hat: 'boater', hatCol: '#e8c878', hatBand: '#d0532f', outfit: 'vest', main: '#f2b234', second: '#f4ead6', accent: '#2f6f73', pants: '#384a6b', shoe: '#3a2620'},
};
const L1_SHAPES = {
  man:      {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13},
  youngman: {w: 1.0,  h: 1.0,  jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2},
};
const L1_EXPR = {neutral: {e: 'lid', b: 'flat', m: 'line'}, happy: {e: 'happy', b: 'up', m: 'smile'}, determined: {e: 'lid', b: 'angry', m: 'line'},
  grin: {e: 'lid', b: 'up', m: 'grin'}, smug: {e: 'lid', b: 'flat', m: 'smug'}, pain: {e: 'squeezed', b: 'angry', m: 'wavy'},
  shock: {e: 'wide', b: 'up', m: 'open'}, worried: {e: 'lid', b: 'up', m: 'wavy'}, dead: {e: 'lid', b: 'flat', m: 'line'}, closed: {e: 'closed', b: 'flat', m: 'smile'}};
const _l1cl = (x, a, b) => Math.min(b, Math.max(a, x));
/* rig.tsx ik(): 2-bone IK, returns [upper rotation, elbow rotation] */
function l1ik(tx, ty, sx, sy, L1, L2, bend) {
  const dx = tx - sx, dy = ty - sy, d = _l1cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(_l1cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(_l1cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}
/* charparts brush(): filled tapered stroke along a quadratic curve */
function l1brush(g, p0, c, p1, w0, wm, w1, col = L1_INK) {
  const N = 18, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    const x = a * p0[0] + b * c[0] + d * p1[0], y = a * p0[1] + b * c[1] + d * p1[1];
    const tx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), ty = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), n = Math.hypot(tx, ty) || 1;
    const tp = t < 0.42 ? t / 0.42 * 0.5 : 0.5 + (t - 0.42) / 0.58 * 0.5;
    const w = (tp < 0.5 ? w0 + (wm - w0) * Math.sin(Math.PI * tp) : w1 + (wm - w1) * Math.sin(Math.PI * tp)) / 2;
    L.push([x - (ty / n) * w, y + (tx / n) * w]); R.push([x + (ty / n) * w, y - (tx / n) * w]);
  }
  g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L.slice(1)) g.lineTo(p[0], p[1]); for (const p of R.reverse()) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = col; g.fill();
  if (w0 > 0.004) { g.beginPath(); g.arc(p0[0], p0[1], w0 / 2, 0, 7); g.fill(); }
  if (w1 > 0.004) { g.beginPath(); g.arc(p1[0], p1[1], w1 / 2, 0, 7); g.fill(); }
}
const _l1cache = new Map();
function l1mk(key, w, h, ax, ay, ppm, draw) {
  if (_l1cache.has(key)) return _l1cache.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(w * ppm); c.height = Math.ceil(h * ppm);
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(ax * ppm, ay * ppm); g.scale(ppm, ppm); draw(g);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const p = {key, tex, w, h, ax, ay}; _l1cache.set(key, p); return p;
}
function l1poly(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); }
function l1ell(g, x, y, rx, ry, rot = 0) { g.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, Math.PI * 2); }
function l1InkStroke(g, w = L1_OUT) { g.lineWidth = w; g.strokeStyle = L1_INK; g.stroke(); }
function l1FillInk(g, col, w = L1_OUT) { g.fillStyle = col; g.fill(); l1InkStroke(g, w); }
function l1InkUnder(g, pathFn, k = 1) { g.save(); g.translate(0.0025 * k, 0.0035 * k); g.beginPath(); pathFn(); g.lineWidth = L1_OUT * 0.6; g.strokeStyle = L1_INK; g.stroke(); g.fillStyle = L1_INK; g.fill(); g.restore(); }
function l1CelBand(g, pathFn, dx, dy, col = L1_SHADE) {
  g.save(); g.beginPath(); pathFn(); g.clip(); g.globalCompositeOperation = 'multiply';
  g.beginPath(); pathFn(); g.translate(dx, dy); pathFn(); g.translate(-dx, -dy);
  g.fillStyle = col; g.fill('evenodd'); g.restore();
}
/* headPts() front view: superellipse ball with jaw widening + shear */
function l1HeadPts(who, rx, ry) {
  const S = L1_SHAPES[who], out = [], n = S.sq, N = 72, sk = S.sk;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    x *= rx * S.w * (1 + S.jaw * y); y *= ry * S.h; x += sk * rx * (y / ry);
    out.push([x, y]);
  }
  return out;
}
function l1HeadTex(who) {
  const L = L1_LOOKS[who], rx = SK.RX, ry = SK.RY;
  return l1mk(`head:${who}:front`, rx * 2.8, ry * 3.0, rx * 1.4, ry * 1.6, 1150, (g) => {
    const hp = l1HeadPts(who, rx, ry), P = () => l1poly(g, hp);
    l1InkUnder(g, P);
    g.beginPath(); P(); g.fillStyle = L1_FACE; g.fill();
    l1CelBand(g, P, 0.03, -0.035, '#ebe7ee');
    g.beginPath(); P(); l1InkStroke(g);
    /* hairFront (part/slick, under a hat): off-centre parting, swooped fringe, pointed sideburns */
    const hi = L.hairStyle === 'slick' ? 0.08 : 0.24, k = 1.03;
    const H = () => {
      g.moveTo(-rx * 1.0, ry * (0.06 - hi)); g.lineTo(-rx * k, -ry * 0.08); g.ellipse(0, -ry * 0.08, rx * k, ry * k, 0, Math.PI, Math.PI * 2);
      g.lineTo(rx * 0.99, ry * (0.04 - hi)); g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
      g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi));
      g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
      g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi));
      g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
      g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1.0, ry * (0.06 - hi));
      g.closePath();
    };
    g.beginPath(); H(); g.fillStyle = L.hair; g.fill();
    l1CelBand(g, H, 0.03, 0.02, '#c9bccc');
    g.beginPath(); H(); l1InkStroke(g);
    g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.55)';
    l1brush(g, [-rx * 0.26, -ry * 0.86], [rx * 0.25, -ry * 0.82], [rx * 0.62, -ry * 0.48], 0.002, 0.009, 0.001, 'rgba(36,23,38,.55)');
    l1brush(g, [-rx * 0.05, -ry * 1.0], [rx * 0.5, -ry * 0.92], [rx * 0.86, -ry * 0.55], 0.002, 0.007, 0.001, 'rgba(36,23,38,.55)');
  });
}
function l1HeadBackTex(who) {
  const L = L1_LOOKS[who], rx = SK.RX, ry = SK.RY;
  return l1mk(`head:${who}:back`, rx * 2.8, ry * 3.0, rx * 1.4, ry * 1.6, 1150, (g) => {
    const hp = l1HeadPts(who, rx, ry), P = () => l1poly(g, hp);
    l1InkUnder(g, P);
    /* back of the head: hair over the whole disc, skin only at the
       nape wedge + ears — without this plate a rear camera sees the
       face texture mirrored through the DoubleSide head plate */
    g.beginPath(); P(); g.fillStyle = L.hair; g.fill();
    l1CelBand(g, P, 0.03, -0.035, '#c9bccc');
    g.save(); g.beginPath(); P(); g.clip();
    g.beginPath(); g.ellipse(0, ry * 1.02, rx * 0.52, ry * 0.52, 0, 0, Math.PI * 2); g.fillStyle = L1_FACE; g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * rx * 1.0, ry * 0.28, rx * 0.13, ry * 0.20, 0, 0, Math.PI * 2); g.fillStyle = L1_FACE; g.fill(); g.lineWidth = L1_OUT * 0.7; g.strokeStyle = L1_INK; g.stroke(); }
    g.restore();
    g.beginPath(); P(); l1InkStroke(g);
    g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.45)';
    l1brush(g, [-rx * 0.55, -ry * 0.55], [0, -ry * 0.30], [rx * 0.55, -ry * 0.55], 0.002, 0.008, 0.001, 'rgba(36,23,38,.45)');
    l1brush(g, [-rx * 0.62, -ry * 0.05], [0, ry * 0.18], [rx * 0.62, -ry * 0.05], 0.002, 0.007, 0.001, 'rgba(36,23,38,.35)');
  });
}
function l1EyesTex(kind) {
  return l1mk(`eyes:${kind}:0`, 0.32, 0.16, 0.16, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * 0.075;
      if (kind === 'happy') { l1brush(g, [x - 0.026, 0.0075], [x, -0.0315], [x + 0.026, 0.0075], 0.004, 0.013, 0.004); continue; }
      if (kind === 'closed') { l1brush(g, [x - 0.026, -0.004], [x, 0.014], [x + 0.026, -0.004], 0.004, 0.012, 0.004); continue; }
      if (kind === 'squeezed') { /* > < pain eyes: two strokes meeting at the nose side */
        if (s < 0) { l1brush(g, [x - 0.028, -0.02], [x + 0.004, 0.002], [x - 0.028, 0.024], 0.004, 0.012, 0.004); }
        else { l1brush(g, [x + 0.028, -0.02], [x - 0.004, 0.002], [x + 0.028, 0.024], 0.004, 0.012, 0.004); }
        continue; }
      if (kind === 'wide') { g.beginPath(); l1ell(g, x, 0.006, 0.026, 0.034); g.fillStyle = L1_INK; g.fill(); g.beginPath(); l1ell(g, x + 0.008, -0.006, 0.008, 0.01); g.fillStyle = '#fff'; g.fill(); continue; }
      /* 'lid' — RC deadpan: tall black oval under a flat lid bar */
      g.save(); g.beginPath(); g.moveTo(x - 0.05, -0.006 + s * 0.002); g.lineTo(x + 0.05, -0.006 - s * 0.002); g.lineTo(x + 0.05, 0.06); g.lineTo(x - 0.05, 0.06); g.closePath(); g.clip();
      g.beginPath(); l1ell(g, x, 0.004, 0.0205, 0.03); g.fillStyle = L1_INK; g.fill(); g.restore();
      l1brush(g, [x - s * 0.031, -0.0075], [x, -0.0075], [x + s * 0.031, -0.0055], 0.009, 0.0095, 0.004);
    }
  });
}
function l1BrowsTex(kind) {
  return l1mk(`brows3:${kind}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.022, o = s * 0.134, W0 = 0.029, WM = 0.026, W1 = 0.011;
      const b = (y0, cy, y1, w0 = W0) => l1brush(g, [i, y0], [(i + o) / 2, cy], [o, y1], w0, WM, W1);
      if (kind === 'flat') b(0.01, -0.004, -0.004);
      else if (kind === 'up') b(0.002, -0.026, -0.002);
      else if (kind === 'angry') b(0.022, 0.002, -0.014, 0.028);
    }
  });
}
function l1MouthTex(kind) {
  return l1mk(`mouth2:${kind}:M`, 0.28, 0.2, 0.14, 0.08, 1300, (g) => {
    if (kind === 'smile') l1brush(g, [-0.03, -0.002], [0.0, 0.024], [0.036, -0.016], 0.004, 0.0115, 0.005);
    else if (kind === 'smug') l1brush(g, [-0.026, 0.004], [0.008, 0.02], [0.042, -0.02], 0.004, 0.0115, 0.005);
    else if (kind === 'grin') { /* teeth grin: white rounded box, ink outline, tooth seams */
      g.beginPath(); g.moveTo(-0.042, -0.012); g.quadraticCurveTo(0, 0.026, 0.046, -0.014); g.quadraticCurveTo(0.03, 0.03, 0, 0.032); g.quadraticCurveTo(-0.032, 0.03, -0.042, -0.012); g.closePath();
      g.fillStyle = '#ffffff'; g.fill(); l1InkStroke(g, 0.007);
      g.lineWidth = 0.0035; g.strokeStyle = 'rgba(36,23,38,.6)';
      for (const tx of [-0.02, 0.002, 0.024]) { g.beginPath(); g.moveTo(tx, -0.008); g.lineTo(tx + 0.002, 0.024); g.stroke(); }
    }
    else if (kind === 'open') { g.beginPath(); l1ell(g, 0.002, 0.012, 0.016, 0.02); g.fillStyle = L1_INK; g.fill(); }
    else if (kind === 'wavy') { g.beginPath(); g.moveTo(-0.03, 0.008); g.quadraticCurveTo(-0.015, -0.008, 0, 0.008); g.quadraticCurveTo(0.015, 0.024, 0.032, 0.006); g.lineWidth = 0.009; g.strokeStyle = L1_INK; g.stroke(); }
    else l1brush(g, [-0.024, 0.005], [0.004, 0.008], [0.03, -0.005], 0.004, 0.0105, 0.005);   /* 'line' */
  });
}
function l1AccTex(who) {
  const L = L1_LOOKS[who];
  return l1mk(`acc2:${who}`, 0.44, 0.32, 0.22, 0.16, 1200, (g) => {
    if (L.shades) { /* sunglasses parked on the forehead — drawn in acc space (head centre 0,0; forehead ~y -0.115) */
      g.save(); g.translate(0, -0.118); g.rotate(-0.03);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.018, -0.016); g.lineTo(s * 0.088, -0.016); g.lineTo(s * 0.082, 0.02); g.quadraticCurveTo(s * 0.05, 0.03, s * 0.024, 0.018); g.closePath(); g.fillStyle = '#20242a'; g.fill(); l1InkStroke(g, 0.006); }
      g.beginPath(); g.moveTo(-0.02, -0.014); g.quadraticCurveTo(0, -0.02, 0.02, -0.014); g.lineWidth = 0.006; g.strokeStyle = L1_INK; g.stroke();
      g.restore();
    }
    if (L.mustache) {
      const P = () => { g.moveTo(0, 0.045); g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065); g.quadraticCurveTo(-0.035, 0.062, 0, 0.07); g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065); g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045); g.closePath(); };
      g.beginPath(); P(); l1FillInk(g, L.hair, 0.007);
    }
  });
}
function l1CheekTex(amp) {
  const q = Math.round(Math.min(1.8, Math.max(0, amp)) * 20) / 20, q1 = Math.min(q, 1), qx = Math.max(0, q - 1);
  return l1mk(`accCheek:${q.toFixed(2)}`, 0.44, 0.32, 0.22, 0.16, 1200, (g) => {
    for (const s of [-1, 1]) {
      const cx = s * (0.128 + 0.006 * qx), cy = 0.060 - 0.016 * q1 - 0.007 * qx;
      const rx = 0.028 + 0.017 * q1 + 0.015 * qx, ry = 0.016 + 0.012 * q1 + 0.011 * qx;
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const gr = g.createRadialGradient(0, 0, 0.5, 0, 0, rx);
      gr.addColorStop(0, `rgba(228,104,92,${0.10 + 0.30 * q1 + 0.09 * qx})`); gr.addColorStop(0.62, `rgba(230,116,100,${0.06 + 0.17 * q1 + 0.05 * qx})`); gr.addColorStop(1, 'rgba(230,116,100,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
    }
  });
}
function l1HatTex(who) {
  const L = L1_LOOKS[who]; if (!L.hat) return null;
  const rx = SK.RX, ry = SK.RY, col = L.hatCol, band = L.hatBand ?? L1_INK, by0 = -ry * 0.58, tilt = L1_SHAPES[who].tilt;
  return l1mk(`hat:${who}:front`, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    const by = L.hat === 'cap' ? by0 + 0.01 : by0;
    g.translate(0, by); g.rotate(tilt); g.translate(0, -by);
    if (L.hat === 'cap') {
      const C = () => { g.moveTo(-rx * 1.08, by + 0.02); g.bezierCurveTo(-rx * 1.24, by - 0.17, rx * 1.1, by - 0.21, rx * 1.14, by - 0.0); g.quadraticCurveTo(0, by + 0.05, -rx * 1.08, by + 0.02); g.closePath(); };
      l1InkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); l1CelBand(g, C, 0.04, 0.02, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.004; g.strokeStyle = 'rgba(36,23,38,.35)';
      for (const a of [-0.6, -0.2, 0.2, 0.6]) { g.beginPath(); g.moveTo(0, by - 0.13); g.lineTo(a * rx * 1.4, by + 0.03); g.stroke(); } g.restore();
      g.beginPath(); C(); l1InkStroke(g);
      g.beginPath(); g.arc(0, by - 0.13, 0.016, 0, 7); l1FillInk(g, col, 0.006);
      g.beginPath(); g.moveTo(-rx * 0.8, by + 0.02); g.quadraticCurveTo(0, by - 0.005, rx * 0.8, by + 0.02); g.lineTo(rx * 0.66, by + 0.06); g.quadraticCurveTo(0, by + 0.09, -rx * 0.66, by + 0.06); g.closePath(); l1FillInk(g, col);
    } else if (L.hat === 'boater') {
      const lens = (half) => { g.beginPath(); g.moveTo(-rx * 1.34, by - 0.012); g.quadraticCurveTo(0, by - 0.032 * 1.9, rx * 1.34, by - 0.012); g.quadraticCurveTo(0, by + 0.032 * 2.1, -rx * 1.34, by - 0.012); g.closePath(); l1FillInk(g, col); };
      lens(false);
      const C = () => { g.moveTo(-rx * 0.74, by); g.lineTo(-rx * 0.66, by - 0.125); g.lineTo(rx * 0.66, by - 0.125); g.lineTo(rx * 0.74, by); g.closePath(); };
      l1InkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill();
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.062, rx * 2, 0.042);
      g.lineWidth = 0.004; g.strokeStyle = 'rgba(122,59,34,.45)'; for (let x = -rx * 0.7; x < rx * 0.7; x += 0.02) { g.beginPath(); g.moveTo(x, by - 0.125); g.lineTo(x + 0.01, by - 0.062); g.stroke(); } g.restore();
      g.beginPath(); C(); l1InkStroke(g);
      g.beginPath(); l1ell(g, 0, by - 0.125, rx * 0.66, 0.026); l1FillInk(g, col);
      lens(true);
    }
  });
}
/* sack silhouette (body) — port of sackPts/sackFor/bodyDims, front view */
function l1SackPts(top, bot, S) {
  const N = 48, h = bot - top, side = (sgn) => {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N; let w;
      if (u < S.my) { const k = u / S.my; w = S.t + (S.m - S.t) * Math.sin(k * Math.PI / 2); }
      else { const k = (u - S.my) / (1 - S.my); w = S.m + (S.b - S.m) * (1 - Math.cos(k * Math.PI / 2)); }
      const rs = Math.min(S.us * h, w), rb = Math.min(S.ub * h, w);
      if (u < S.us) w -= rs * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / S.us, 2))));
      if (u > 1 - S.ub) w -= rb * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + S.ub) / S.ub, 2))));
      w = Math.max(0, w);
      pts.push([sgn * w + S.lean * (1 - u), top + u * h]);
    }
    return pts;
  };
  const R = side(1), Lf = side(-1).reverse(), hem = [];
  for (let i = 1; i < 8; i++) { const x = R[N][0] + (Lf[0][0] - R[N][0]) * (i / 8); hem.push([x, bot + S.hem * Math.sin(Math.PI * i / 8)]); }
  return [...R, ...hem, ...Lf];
}
function l1BodyTex(who) {
  const L = L1_LOOKS[who], wd = (L.wide ?? 1) * 0.84;
  const wt = 0.36 * wd, wb = 0.41 * wd, top = -SK.TOP, bot = SK.BOT, W = Math.max(wt, wb) * 1.3 + 0.1, ln = L1_SHAPES[who].lean;
  const sack = L.outfit === 'overalls'
    ? {t: wt / 2 * 1.04, m: wb / 2 * 1.05, my: 0.45, b: wb / 2 * 0.9, us: 0.17, ub: 0.14, hem: 0.004, lean: ln, fr: 0, bk: 0}
    : {t: wt / 2 * 0.98, m: wb / 2 * 1.02, my: 0.58, b: wb / 2 * 0.9, us: 0.26, ub: 0.16, hem: 0.004, lean: ln, fr: 0, bk: 0};
  const pts = l1SackPts(top, bot, sack);
  return l1mk(`body:${who}:front`, W, SK.TOP + SK.BOT + 0.1, W / 2, SK.TOP + 0.04, 900, (g) => {
    const P = () => l1poly(g, pts);
    l1InkUnder(g, P);
    g.beginPath(); P(); g.fillStyle = L.main; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    const thin = 0.0075;
    const lineP = (pp, w = thin, col = L1_INK) => { g.beginPath(); g.moveTo(pp[0][0], pp[0][1]); for (const p of pp.slice(1)) g.lineTo(p[0], p[1]); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    if (L.outfit === 'overalls') {
      for (let x = -0.3; x < 0.3; x += 0.06) lineP([[x, top], [x, 0]], 0.006, 'rgba(208,83,47,.22)');
      for (let y = top; y < 0; y += 0.06) lineP([[-0.3, y], [0.3, y]], 0.006, 'rgba(208,83,47,.22)');
      g.fillStyle = L.second; g.fillRect(-0.5, -0.17, 1, bot + 0.1 + 0.17); lineP([[-0.5, -0.17], [0.5, -0.17]]);
      const strap = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 0.05; g.strokeStyle = L1_INK; g.stroke(); g.lineWidth = 0.035; g.strokeStyle = L.second; g.stroke(); };
      strap(-0.10, top + 0.19, -0.14, top + 0.0); strap(0.10, top + 0.19, 0.14, top + 0.0);
      g.beginPath(); g.rect(-0.12, top + 0.17, 0.24, 0.23); l1FillInk(g, L.second, thin);
      g.beginPath(); g.rect(-0.055, top + 0.23, 0.11, 0.08); g.setLineDash([0.008, 0.007]); g.lineWidth = 0.004; g.strokeStyle = '#e8c060'; g.stroke(); g.setLineDash([]);
      for (const x of [-0.10, 0.10]) { g.beginPath(); g.arc(x, top + 0.19, 0.014, 0, 7); l1FillInk(g, L.accent, 0.005); }
      lineP([[0, -0.1], [0, bot]], 0.005, 'rgba(36,23,38,.45)');
    } else { /* vest: cream shirt, mustard vest, bow tie, trousers */
      g.fillStyle = L.second; g.fillRect(-0.5, top - 0.1, 1, 0.85);
      g.fillStyle = L.pants; g.fillRect(-0.5, -0.075, 1, bot + 0.1 + 0.075); lineP([[-0.5, -0.075], [0.5, -0.075]]);
      const V = () => { g.moveTo(-0.5, top + 0.06); g.lineTo(-0.07, top + 0.04); g.lineTo(0, top + 0.21); g.lineTo(0.07, top + 0.04); g.lineTo(0.5, top + 0.06); g.lineTo(0.5, -0.07); g.lineTo(0.05, -0.07); g.lineTo(0, -0.04); g.lineTo(-0.05, -0.07); g.lineTo(-0.5, -0.07); g.closePath(); };
      g.beginPath(); V(); g.fillStyle = L.main; g.fill(); g.lineWidth = thin; g.strokeStyle = L1_INK; g.stroke();
      g.save(); g.beginPath(); V(); g.clip(); for (let x = -0.3; x < 0.3; x += 0.022) lineP([[x, top], [x, 0]], 0.003, 'rgba(36,23,38,.12)'); g.restore();
      for (const y of [top + 0.26, top + 0.33, top + 0.4]) { g.beginPath(); g.arc(0, y, 0.009, 0, 7); l1FillInk(g, '#f4ead6', 0.004); }
      const bx = 0;
      g.beginPath(); g.moveTo(bx, top + 0.045); g.lineTo(bx - 0.05, top + 0.02); g.lineTo(bx - 0.05, top + 0.075); g.closePath(); l1FillInk(g, L.accent, 0.006);
      g.beginPath(); g.moveTo(bx, top + 0.045); g.lineTo(bx + 0.05, top + 0.02); g.lineTo(bx + 0.05, top + 0.075); g.closePath(); l1FillInk(g, L.accent, 0.006);
      g.beginPath(); g.arc(bx, top + 0.047, 0.013, 0, 7); l1FillInk(g, L.accent, 0.005);
      lineP([[-0.5, -0.06], [0.5, -0.06]], 0.016, '#5a3a24'); g.fillStyle = '#e8c060'; g.fillRect(-0.014, -0.069, 0.028, 0.018);
    }
    g.restore();
    l1CelBand(g, P, 0.035, -0.02);
    g.beginPath(); P(); l1InkStroke(g);
  });
}
/* limbs: tapered sticks (dark) / big bare arms (FACE) — one canvas, ink grown under fill */
const L1_LIMB_W = {leg: [0.032, 0.028], shin: [0.028, 0.023], arm: [0.027, 0.023], fore: [0.023, 0.019], bigU: [0.095, 0.08], bigF: [0.082, 0.062]};
function l1LimbTex(kind, len, skinCol) {
  const [w, w1] = L1_LIMB_W[kind], col = (kind === 'bigU' || kind === 'bigF') ? skinCol : L1_LIMB;
  const Wd = w + 0.13, H = len + 0.08;
  return l1mk(`limb:${kind}:${len.toFixed(3)}:${col}`, Wd, H, Wd / 2, 0.04, 900, (g) => {
    const seg = (grow, ox, oy, c) => {
      g.beginPath();
      g.moveTo(-w / 2 - grow + ox, oy); g.lineTo(w / 2 + grow + ox, oy); g.lineTo(w1 / 2 + grow + ox, len + oy); g.lineTo(-w1 / 2 - grow + ox, len + oy); g.closePath();
      g.fillStyle = c; g.fill();
      g.beginPath(); g.arc(ox, oy, w / 2 + grow, 0, 7); g.fill();
      g.beginPath(); g.arc(ox, len + oy, w1 / 2 + grow, 0, 7); g.fill();
    };
    seg(L1_LIMB_INK * 0.6, -L1_LIMB_INK * 0.38, L1_LIMB_INK * 0.6, L1_INK);
    seg(L1_LIMB_INK * 0.58, L1_LIMB_INK * 0.38, -L1_LIMB_INK * 0.55, L1_INK);
    seg(0, 0, 0, col);
    if (kind === 'bigU') { g.beginPath(); l1ell(g, 0.012, len * 0.45, 0.058, 0.08); g.fillStyle = col; g.fill();
      g.save(); g.beginPath(); g.rect(-0.09, -0.05, 0.19, 0.115); g.clip(); seg(0.002, 0, 0, '#ece0c6');
      g.beginPath(); g.moveTo(-w / 2 - 0.004, 0.055); g.quadraticCurveTo(0, 0.07, w / 2 + 0.004, 0.055); g.lineWidth = 0.008; g.strokeStyle = L1_INK; g.stroke(); g.restore(); }
    if (kind === 'bigF') { g.beginPath(); l1ell(g, 0.006, len * 0.4, 0.048, 0.062); g.fillStyle = col; g.fill(); }
  });
}
/* fist hand — kit grip hand: a ball fist centred on the grip point; finger-curl
   grooves added so the wrap over a rim/bar reads at crop size */
function l1HandTex(big, skinCol) {
  const r = big ? 0.048 : 0.03, col = big ? skinCol : L1_LIMB, Wd = r * 3.4 + 0.04, H = r * 3.4 + 0.1;
  return l1mk(`hand:fist:${big}:${col}`, Wd, H, Wd / 2, r * 1.7 + 0.02, 900, (g) => {
    g.beginPath(); g.arc(-0.004, 0.014, r + L1_LIMB_INK * 0.6, 0, 7); g.fillStyle = L1_INK; g.fill();
    g.beginPath(); g.arc(0.004, 0.002, r + L1_LIMB_INK * 0.58, 0, 7); g.fillStyle = L1_INK; g.fill();
    g.beginPath(); g.arc(0, 0.008, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = big ? 0.011 : L1_LIMB_INK; g.strokeStyle = L1_INK; g.stroke();
    g.lineWidth = 0.0045; g.strokeStyle = 'rgba(36,23,38,0.55)';
    for (const dx of [-0.52, 0, 0.52]) { g.beginPath(); g.arc(dx * r, 0.008 + r * 0.18, r * 0.44, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); }
    g.beginPath(); g.arc(-r * 0.72, 0.008 - r * 0.3, r * 0.34, Math.PI * 0.9, Math.PI * 1.7); g.stroke();   /* thumb curl */
  });
}
function l1FootTex(col) {
  return l1mk(`foot2:front:${col}:1`, 0.26, 0.12, 0.11, 0.05, 900, (g) => {
    const ps = [[-0.024, -0.002], [0.024, -0.002], [0.044, 0.026], [0.03, 0.034], [-0.03, 0.034], [-0.044, 0.026]];
    g.save(); g.translate(0.004, 0.006); g.beginPath(); l1poly(g, ps); g.fillStyle = L1_INK; g.fill(); g.restore();
    g.beginPath(); l1poly(g, ps); l1FillInk(g, col, L1_LIMB_INK);
    g.beginPath(); g.moveTo(0, -0.012); g.lineTo(0, 0.004); g.lineWidth = 0.025; g.strokeStyle = col; g.stroke();
  });
}
/* ---- assembly (rig.tsx Character, front view) ---- */
const _l1unit = new THREE.PlaneGeometry(1, 1);
const _l1mats = new Map();
function l1Mat(p, face) {
  const k = p.key + (face ? ':F' : ':B');
  if (!_l1mats.has(k)) { const m = new THREE.MeshBasicMaterial({map: p.tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: !face}); _l1mats.set(k, m); }
  return _l1mats.get(k);
}
function l1Part(p, o = {}) {
  const m = new THREE.Mesh(_l1unit, l1Mat(p, !!o.face));
  m.position.set(p.w / 2 - p.ax + (o.x || 0), p.ay - p.h / 2 + (o.y || 0), o.z || 0);
  m.scale.set(p.w, p.h, 1);
  return m;
}
function l1Arm(big, skinCol, z) {
  const ua = new THREE.Group();
  ua.add(l1Part(l1LimbTex(big ? 'bigU' : 'arm', SK.UA, skinCol), {z}));
  const fore = new THREE.Group(); fore.position.set(0, -SK.UA, 0); ua.add(fore);
  fore.add(l1Part(l1LimbTex(big ? 'bigF' : 'fore', SK.FA, skinCol), {z: z + 0.001}));
  const hand = new THREE.Group(); hand.position.set(0, -SK.FA, 0); fore.add(hand);
  hand.add(l1Part(l1HandTex(big, skinCol), {z: z + 0.002}));
  return {group: ua, fore, hand};
}
function l1Leg(L, s, lift, z, far) {
  const th = new THREE.Group();
  const thP = l1Part(l1LimbTex('leg', SK.T, L.skin), {z}); thP.scale.y *= (1 - lift); th.add(thP);
  th.rotation.z = s * 0.16 * (lift > 0.5 ? 1 : 0.22);
  const shin = new THREE.Group(); shin.position.set(0, -SK.T * (1 - lift), 0); th.add(shin);
  shin.add(l1Part(l1LimbTex('shin', SK.S, L.skin), {z: z + 0.001}));
  const foot = new THREE.Group(); foot.position.set(0, -SK.S, 0); foot.rotation.z = -th.rotation.z; /* ankle counter-flex: the stance tilt otherwise swings the toe-offset foot plane so one foot's low corner sits 2.1 mm above the other (measured, money proof) — feet stay flat on the floor */ shin.add(foot);
  foot.add(l1Part(l1FootTex(L.shoe ?? '#2a1d1a'), {z: z + 0.002}));
  return th;
}
/* solve one arm onto a target in the character (inner) frame — rig armIK/applyGrip core */
function l1SolveArm(arm, s, tx, ty, bend = 1) {
  const [a, b] = l1ik(s * tx, ty, SK.SX, SK.SY, SK.UA, SK.FA, bend);   /* rig solve(): ik always in canonical +SX frame; mirroring via s on tx + render rotation */
  arm.group.rotation.z = s * a; arm.fore.rotation.z = s * b; arm.hand.rotation.z = 0;
}
function buildL1Char(who, opts = {}) {
  const L = L1_LOOKS[who], S = opts.S ?? 1.3, big = !!L.bigArms, ex = L1_EXPR[opts.expr ?? 'neutral'];
  const seated = !!opts.seated, hipY = seated ? 0 : (SK.T + SK.S + SK.FH);
  const root = new THREE.Group();
  const inner = new THREE.Group(); inner.scale.set(S, S, S); root.add(inner);
  const hips = new THREE.Group(); hips.position.y = hipY; inner.add(hips);
  if (!seated) { /* kit blob contact shadow */
    const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false}));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.scale.set(0.27, 0.15, 1); inner.add(blob);
  }
  const lift = seated ? 0.82 : 0;
  const legL = l1Leg(L, -1, lift, 0, true); legL.position.set(-SK.HX, 0, 0); hips.add(legL);
  const legR = l1Leg(L, 1, lift, 0.0004, false); legR.position.set(SK.HX, 0, 0.0004); hips.add(legR);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(l1Part(l1BodyTex(who), {z: 0.012}));
  /* V3 fix: big arms/hands take the look's OWN skin colour — passing L1_FACE
     (near-white) made the sheriff's arms read as white bandages in shot C */
  const armL = l1Arm(big, L.skin ?? L1_FACE, 0.02); armL.group.position.set(-SK.SX, SK.SY, 0.02); torso.add(armL.group);
  const armR = l1Arm(big, L.skin ?? L1_FACE, 0.026); armR.group.position.set(SK.SX, SK.SY, 0.026); torso.add(armR.group);
  const turn = opts.turn ?? 0.22, look = opts.look ?? 0.3;
  const neck = new THREE.Group(); neck.position.set(0, SK.NECK, 0.036); torso.add(neck);
  const headG = new THREE.Group(); headG.position.set(0, SK.HC, 0); neck.add(headG);
  headG.add(l1Part(l1HeadTex(who), {face: true}));
  const faceG = new THREE.Group(); faceG.position.set(0.16 * turn, 0, 0.002); faceG.scale.set(1 - 0.22 * Math.abs(turn), 1, 1); headG.add(faceG);
  const cheekAmp = opts.expr === 'happy' ? 0.55 : 0.12;
  faceG.add(l1Part(l1CheekTex(cheekAmp), {z: 0.0008, face: true}));
  faceG.add(l1Part(l1EyesTex(ex.e), {x: look * 0.024, y: -0.004, z: 0.001, face: true}));
  faceG.add(l1Part(l1BrowsTex(ex.b), {x: look * 0.014, y: 0.066, z: 0.0015, face: true}));
  faceG.add(l1Part(l1MouthTex(ex.m), {x: look * 0.016, y: -0.112, z: 0.001, face: true}));
  faceG.add(l1Part(l1AccTex(who), {z: 0.002, face: true}));
  const hat = l1HatTex(who); if (hat) headG.add(l1Part(hat, {z: 0.006}));
  headG.add(l1Part(l1HeadBackTex(who), {z: -0.004})); /* back-of-head plate: rear cameras (interior drivers, over-shoulder point) must not see the mirrored face */
  headG.rotation.z = opts.headTilt ?? 0.03;
  return {group: root, inner, hips, armL, armR, headG, who, S, userData: {}};
}
/* hero + fleet drivers: the kit `man` (flat cap, mustache, overalls, big arms), seated */
function buildL1DriverSeated() {
  return buildL1Char('man', {seated: true, expr: 'determined', S: 1.42, turn: 0.22, look: 0.3, headTilt: 0.02});
}
/* bridge spotter/flagman: the kit `youngman`, full body, both hands gripping a flag pole */
let SPOTTER = null;
function buildL1Spotter() {
  const c = buildL1Char('youngman', {seated: false, expr: 'happy', S: 1.3, turn: -0.28, look: -0.45, headTilt: -0.02});
  /* flag pole in his plane at local x +0.30 (inner frame), ground to 2.0 m */
  const poleTex = l1mk('flagpole', 0.09, 2.06, 0.045, 0.03, 600, (g) => {
    g.fillStyle = L1_INK; g.fillRect(-0.026, -0.006, 0.052, 2.02);
    g.fillStyle = '#6b4423'; g.fillRect(-0.028, 0, 0.056, 2.0);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-0.014, 0, 0.008, 2.0);
  });
  const pole = l1Part(poleTex, {x: 0.30, y: -0.395 + 1.0, z: 0.014}); c.inner.add(pole);
  const flagTex = l1mk('flag:orange', 0.68, 0.46, 0.03, 0.23, 700, (g) => {
    const P = () => { g.moveTo(0, -0.19); g.quadraticCurveTo(0.3, -0.26, 0.62, -0.15); g.quadraticCurveTo(0.64, 0.02, 0.6, 0.14); g.quadraticCurveTo(0.3, 0.05, 0, 0.17); g.closePath(); };
    l1InkUnder(g, P, 0.7);
    g.beginPath(); P(); g.fillStyle = '#d0532f'; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(0.16, -0.05, 0.07, 0.16, 0.3, 0, 7); g.fill();
    g.fillStyle = 'rgba(36,23,38,0.16)'; g.beginPath(); g.ellipse(0.42, 0.02, 0.06, 0.15, 0.3, 0, 7); g.fill();
    g.restore();
    g.beginPath(); P(); l1InkStroke(g, 0.011);
    g.beginPath(); g.arc(0.3, -0.02, 0.055, 0, 7); g.fillStyle = '#f4ead6'; g.fill(); l1InkStroke(g, 0.007);
  });
  const flag = l1Part(flagTex, {x: 0.315, y: -0.395 + 1.76, z: 0.013}); c.inner.add(flag);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({color: 0xf2b234}));
  fin.position.set(0.30, 2.02, 0.014); c.inner.add(fin);
  /* both hands ON the pole (kit grip targets, inner/hip frame): right upper, left lower */
  l1SolveArm(c.armR, 1, 0.30, 0.685, 1);
  l1SolveArm(c.armL, -1, 0.30, 0.42, 1);
  return c;
}
const DRIVERS = [];
/* yaw every character to the camera (kit root behaviour), then solve the
   drivers' arms onto the steering-wheel rim via applyGrip's parallax:
   each rim point is slid along the camera ray onto the character plane. */
function poseCharacters() {
  camera.updateMatrixWorld();
  const camPos = camera.position.clone();
  const yawOf = (wp) => Math.atan2(camPos.x - wp.x, camPos.z - wp.z);
  const quatYaw = (q) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
  for (const d of DRIVERS) {
    const grp = d.char.group;
    grp.updateWorldMatrix(true, false);
    const wp = new THREE.Vector3(); grp.getWorldPosition(wp);
    const tq = new THREE.Quaternion(); d.truck.getWorldQuaternion(tq);
    d.wheel.updateWorldMatrix(true, false);
    const rimW = [68, 112].map(deg => { const a = deg * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * 0.40, Math.sin(a) * 0.40, 0).applyMatrix4(d.wheel.matrixWorld); });
    /* grip search over the rig's real DOF: seat slide (the driver shifts
       on his cushion, +/-0.09 inner units) x rim-target assignment.
       Solve every candidate, MEASURE both fists' screen distance to the
       rim points (the audit's own measure), keep the best. Measured
       root cause (hook proof, vic): from shot B's front-3/4 camera BOTH
       rim points project onto the LEFT half of the far driver's plane
       (tg x = -0.34 / -0.33), so his right shoulder faces a 0.461
       cross-body reach vs the 0.415 arm — 10.5 px short in EVERY bend /
       assignment / yaw (yaw moved the targets <0.01). Sliding the
       driver 0.09 toward that side puts both targets inside reach
       (0.37 / 0.15). Elbow bends don't move a saturated hand, so bends
       stay at the V8 elbow-down read (L +1 / R -1). The zero-slide
       default wins near-ties (<=0.5 px) against frame popping; the
       slide is horizontal, so the pelvis/seat audit (min Y) is
       untouched. */
    const projS = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * 1080, (0.5 - p.y * 0.5) * 1920]; };
    const rimS = rimW.map(projS);
    const score = () => {
      grp.updateWorldMatrix(true, true);
      const hL = new THREE.Vector3(), hR = new THREE.Vector3();
      d.char.armL.hand.getWorldPosition(hL); d.char.armR.hand.getWorldPosition(hR);
      const sL = projS(hL), sR = projS(hR);
      const g = (s) => Math.min(Math.hypot(s[0] - rimS[0][0], s[1] - rimS[0][1]), Math.hypot(s[0] - rimS[1][0], s[1] - rimS[1][1]));
      /* hard constraint, the audit's own clause: a fist centre inside
         the rim tube core (rimDist < tube 0.05) is penetration, not a
         grip — sliding the seat at an oblique camera also drags the
         solved fist along the view ray toward the rim, so feasibility
         is checked per candidate, not assumed. */
      const dMin = Math.min(rimGrip(THREE, d.char.armL.hand, d.wheel, 0.40, 0.05, 0.048 * d.char.S).d, rimGrip(THREE, d.char.armR.hand, d.wheel, 0.40, 0.05, 0.048 * d.char.S).d);
      return {sc: Math.max(g(sL), g(sR)), feas: dMin >= 0.055, dMin};
    };
    const basePos = d.char.basePos || grp.position.clone();
    let best = null, bestScore = Infinity, bestFeas = false, bestDMin = -1;
    for (const shiftX of [0, -0.02, -0.05, -0.08, -0.11, -0.14, 0.03, 0.06, 0.09]) for (const shiftZ of [0, 0.05, 0.10]) {
      const yaw0 = yawOf(wp) - quatYaw(tq);
      const bx = Math.cos(yaw0), bz = -Math.sin(yaw0);
      const fx = Math.sin(yaw0), fz = Math.cos(yaw0);
      grp.position.set(basePos.x + bx * shiftX + fx * shiftZ, basePos.y, basePos.z + bz * shiftX + fz * shiftZ);
      grp.rotation.y = yaw0;
      grp.updateWorldMatrix(true, true);
      const wpS = new THREE.Vector3(); grp.getWorldPosition(wpS);
      const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(grp.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const tg = rimW.map(G => {
        const dir = G.clone().sub(camPos), den = dir.dot(nrm);
        let P = G.clone();
        if (Math.abs(den) > 1e-6) { const t = wpS.clone().sub(camPos).dot(nrm) / den; P = camPos.clone().add(dir.multiplyScalar(t)); }
        return d.char.inner.worldToLocal(P.clone());
      });
      tg.sort((a, b) => a.x - b.x);
      for (const a of [[0, 1], [1, 0]]) {
        l1SolveArm(d.char.armL, -1, tg[a[0]].x, tg[a[0]].y, 1);
        l1SolveArm(d.char.armR, 1, tg[a[1]].x, tg[a[1]].y, -1);
        const r = score();
        const better = best == null
          || (r.feas && !bestFeas)
          || (r.feas === bestFeas && (r.feas ? r.sc < bestScore - 0.5 : (r.dMin > bestDMin + 0.005 || (Math.abs(r.dMin - bestDMin) <= 0.005 && r.sc < bestScore - 0.5))));
        if (better) { bestScore = r.sc; bestFeas = r.feas; bestDMin = r.dMin; best = {shiftX, shiftZ, yaw0, tg, a}; }
      }
    }
    {
      const bx = Math.cos(best.yaw0), bz = -Math.sin(best.yaw0);
      const fx = Math.sin(best.yaw0), fz = Math.cos(best.yaw0);
      grp.position.set(basePos.x + bx * best.shiftX + fx * best.shiftZ, basePos.y, basePos.z + bz * best.shiftX + fz * best.shiftZ);
      grp.rotation.y = best.yaw0;
      grp.updateWorldMatrix(true, true);
      l1SolveArm(d.char.armL, -1, best.tg[best.a[0]].x, best.tg[best.a[0]].y, 1);
      l1SolveArm(d.char.armR, 1, best.tg[best.a[1]].x, best.tg[best.a[1]].y, -1);
      grp.updateWorldMatrix(true, true);
    }
    if (d.num === '01') {
      const proj = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * 1080, (0.5 - p.y * 0.5) * 1920]; };
      const hL = new THREE.Vector3(), hR = new THREE.Vector3(), hd = new THREE.Vector3();
      d.char.armL.hand.getWorldPosition(hL); d.char.armR.hand.getWorldPosition(hR); d.char.headG.getWorldPosition(hd);
      const sL = proj(hL), sR = proj(hR), rL = proj(rimW[0]), rR = proj(rimW[1]);
      const gapL = Math.min(Math.hypot(sL[0] - rL[0], sL[1] - rL[1]), Math.hypot(sL[0] - rR[0], sL[1] - rR[1]));
      const gapR = Math.min(Math.hypot(sR[0] - rL[0], sR[1] - rL[1]), Math.hypot(sR[0] - rR[0], sR[1] - rR[1]));
      const hp = proj(hd);
      console.log(`GRIP01 screenGapPx L=${gapL.toFixed(1)} R=${gapR.toFixed(1)} gap3d L=${hL.distanceTo(rimW[0]).toFixed(3)}/${hL.distanceTo(rimW[1]).toFixed(3)} R=${hR.distanceTo(rimW[0]).toFixed(3)}/${hR.distanceTo(rimW[1]).toFixed(3)}`);
      console.log(`CHAR_PX driverHead ${hp[0].toFixed(0)} ${hp[1].toFixed(0)}`);
    }
  }
  if (SPOTTER) {
    const grp = SPOTTER.group;
    grp.updateWorldMatrix(true, false);
    const wp = new THREE.Vector3(); grp.getWorldPosition(wp);
    grp.rotation.y = yawOf(wp);
    grp.updateWorldMatrix(true, true);
    const hd = new THREE.Vector3(); SPOTTER.headG.getWorldPosition(hd);
    const p = hd.clone().project(camera);
    console.log(`CHAR_PX spotterHead ${((p.x * 0.5 + 0.5) * 1080).toFixed(0)} ${((0.5 - p.y * 0.5) * 1920).toFixed(0)}`);
    const fL = new THREE.Vector3(), fR = new THREE.Vector3();
    SPOTTER.armL.hand.getWorldPosition(fL); SPOTTER.armR.hand.getWorldPosition(fR);
    console.log(`SPOTTER hands world L(${fL.x.toFixed(2)},${fL.y.toFixed(2)},${fL.z.toFixed(2)}) R(${fR.x.toFixed(2)},${fR.y.toFixed(2)},${fR.z.toFixed(2)}) base(${wp.x.toFixed(2)},${wp.y.toFixed(2)},${wp.z.toFixed(2)})`);
  }
}





/* ================= looks for this film (L1 kit system) ================= */
L1_LOOKS.scammer = {skin: '#f0d2b6', hair: '#4a2e1c', hairStyle: 'part', outfit: 'vest', main: '#f5c81e', second: '#f4ead6', accent: '#241726', pants: '#4a4238', shoe: '#3a2620', shades: true};
L1_SHAPES.scammer = {w: 1.0, h: 1.0, jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2};
L1_LOOKS.victim = {skin: '#f2d6bd', hair: '#7a4a22', hairStyle: 'part', outfit: 'vest', main: '#3f9e4d', second: '#f4ead6', accent: '#2f6f73', pants: '#384a6b', shoe: '#3a2620'};
L1_SHAPES.victim = {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13};
L1_LOOKS.agent = {skin: '#f2d6bd', hair: '#1e1a24', hairStyle: 'slick', outfit: 'vest', main: '#2e3d5c', second: '#eef0f2', accent: '#b03030', pants: '#2a3040', shoe: '#241d1a'};
L1_SHAPES.agent = {w: 1.0, h: 1.0, jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2};
L1_LOOKS.trooper = {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'part', hat: 'cap', hatCol: '#6b5a34', outfit: 'vest', main: '#707a72', second: '#e8dfc8', accent: '#c9a227', bigArms: true, mustache: true, wide: 1.18, pants: '#3d4a33', shoe: '#3a2620'};
L1_SHAPES.trooper = {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13};
L1_LOOKS.quiet = {skin: '#eed3b8', hair: '#23202a', hairStyle: 'slick', outfit: 'vest', main: '#a02c3a', second: '#f4ead6', accent: '#384a6b', pants: '#33383f', shoe: '#2a1d1a'};
L1_SHAPES.quiet = {w: 1.0, h: 1.0, jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2};
L1_LOOKS.kid = {skin: '#f0d2b6', hair: '#2a1f1a', hairStyle: 'slick', outfit: 'vest', main: '#39b54a', second: '#f4ead6', accent: '#f2b234', pants: '#384a6b', shoe: '#3a2620'};
L1_SHAPES.kid = {w: 1.0, h: 1.0, jaw: -0.03, sq: 2.2, sk: 0.04, lean: -0.022, tilt: -0.2};
L1_LOOKS.buddy = {skin: '#e8c39a', hair: '#14100e', hairStyle: 'part', hat: 'cap', hatCol: '#22242a', outfit: 'overalls', main: '#4a4f57', second: '#22242a', accent: '#f2b234', bigArms: true, wide: 1.18, shoe: '#241d1a'};
L1_SHAPES.buddy = {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13};
L1_LOOKS.phoneguy = {skin: '#f2d6bd', hair: '#3a2a20', hairStyle: 'part', outfit: 'vest', main: '#8a8f98', second: '#f4ead6', accent: '#2f6f73', pants: '#384a6b', shoe: '#3a2620'};
L1_SHAPES.phoneguy = {w: 1.05, h: 0.97, jaw: 0.12, sq: 2.45, sk: 0.02, lean: 0.0, tilt: -0.13};

const charLegMinY = (c) => Math.min(partMinY(THREE, c.hips.children[0]), partMinY(THREE, c.hips.children[1]));
const charPelvisMinY = (c) => partMinY(THREE, c.hips.children[2].children[0]);
function l1Parts(c) {
  const torsoG = c.hips.children[2];
  const legMeshes = (leg) => [leg.children[0], leg.children[1].children[0]];
  const footMesh = (leg) => leg.children[1].children[1].children[0];
  return {headG: c.headG, head: c.headG.children[0], torsoG, torso: torsoG.children[0],
    armL: [c.armL.group.children[0], c.armL.fore.children[0]], armR: [c.armR.group.children[0], c.armR.fore.children[0]],
    handL: c.armL.hand.children[0], handR: c.armR.hand.children[0], handLG: c.armL.hand, handRG: c.armR.hand,
    legL: legMeshes(c.hips.children[0]), legR: legMeshes(c.hips.children[1]),
    footL: footMesh(c.hips.children[0]), footR: footMesh(c.hips.children[1])};
}
function yawChar(c, wx, wz) { const wp = new THREE.Vector3(); c.group.getWorldPosition(wp); c.group.rotation.y = Math.atan2(wx - wp.x, wz - wp.z); c.group.updateWorldMatrix(true, true); }
/* expression variants: extra eyes/brows/mouth plates in the face group, toggled.
   faceG = headG.children[1]; its children: [cheek, eyes, brows, mouth, acc]. */
function addExprVariants(c, exprNames) {
  const faceG = c.headG.children[1];
  const base = {eyes: faceG.children[1], brows: faceG.children[2], mouth: faceG.children[3]};
  const sets = {__base: base};
  const look = c.userData.look ?? 0.3;
  for (const name of exprNames) {
    const ex = L1_EXPR[name]; if (!ex) continue;
    const eyes = l1Part(l1EyesTex(ex.e), {x: look * 0.024, y: -0.004, z: 0.0012, face: true});
    const brows = l1Part(l1BrowsTex(ex.b), {x: look * 0.014, y: 0.066, z: 0.0017, face: true});
    const mouth = l1Part(l1MouthTex(ex.m), {x: look * 0.016, y: -0.112, z: 0.0012, face: true});
    eyes.visible = brows.visible = mouth.visible = false;
    faceG.add(eyes, brows, mouth);
    sets[name] = {eyes, brows, mouth};
  }
  c.userData.exprSets = sets; c.userData.exprCur = '__base';
  return c;
}
function setExpr(c, name) {
  const sets = c.userData.exprSets; if (!sets) return;
  const cur = sets[c.userData.exprCur] || sets.__base;
  cur.eyes.visible = cur.brows.visible = cur.mouth.visible = false;
  const nxt = sets[name] || sets.__base;
  nxt.eyes.visible = nxt.brows.visible = nxt.mouth.visible = true;
  c.userData.exprCur = name;
}
function mkChar(who, opts = {}) { const c = buildL1Char(who, opts); c.userData.look = opts.look ?? 0.3; if (opts.exprs) addExprVariants(c, opts.exprs); return c; }

/* ================= CHARACTER MOTION SYSTEM (shared by all 5 styles) ======
   Real gait for the L1 billboard rig, per the character-body-movement
   standard: the stance foot is WORLD-FIXED because phase is driven by
   measured hip travel (phase advances PI per stride length travelled, so
   hip travel == stride length by construction — gliding is impossible),
   knee bend peaks mid-swing, pelvis bob runs 2 beats per cycle, weight
   shifts over the stance foot, shoulders counter-rotate, the head lags,
   and free arms counter-swing with an elbow pump. All walk math runs in
   INNER units (world distance / char S). */
const WALK = {stride: 0.30, liftAmp: 0.34, kneeAmp: 0.80, bobAmp: 0.020, swayAmp: 0.016, armAmp: 0.85};
function walkInit(c) {
  if (c.userData.walkInit) return;
  c.userData.walkInit = true;
  c.userData.walkPhase = 0; c.userData.walkLast = null;
  c.userData.hipBaseY = c.hips.position.y; c.userData.hipBaseX = c.hips.position.x;
  c.userData.legParts = [c.hips.children[0], c.hips.children[1]].map(th => ({th, shin: th.children[1], foot: th.children[1].children[1], thMesh: th.children[0], thBaseScaleY: th.children[0].scale.y}));
  c.userData.torsoG = c.hips.children[2];
  c.userData.torsoBaseY = c.hips.children[2].position.y;
  c.userData.headBaseTilt = c.headG.rotation.z;
  c.userData.headTiltX = 0; c.userData.hunch = 0;
}
/* one leg at cycle position u in [0,1). Stance (u<0.5): foot offset sweeps
   +stride/2 -> -stride/2 LINEARLY (exactly ground speed = no glide), foot
   flat, knee straight. Swing (u>=0.5): smoothstep return, lift + knee peak. */
function walkLeg(P, u, amp, splay) {
  const st = WALK.stride * amp, legLen = SK.T + SK.S;
  let off, lift = 0, knee = 0;
  if (u < 0.5) { off = st * (0.5 - 2 * u); }
  else { const k = (u - 0.5) * 2, sm = k * k * (3 - 2 * k); off = -st / 2 + st * sm; lift = WALK.liftAmp * Math.sin(Math.PI * k) * amp; knee = WALK.kneeAmp * Math.sin(Math.PI * k) * amp; }
  const th = Math.asin(Math.max(-0.6, Math.min(0.6, off / legLen)));
  P.th.rotation.z = splay + th;
  P.shin.rotation.z = -knee * Math.sign(th || 1) * 0.55 - knee * 0.30;
  const liftNow = lift * 0.62;
  P.thMesh.scale.y = P.thBaseScaleY * (1 - liftNow); P.shin.position.y = -SK.T * (1 - liftNow);
  P.foot.rotation.z = -P.th.rotation.z;
  return th;
}
/* advance + pose the walk from the character's ACTUAL travel since the
   last call. opts: {limp 0..1, busyL, busyR, armScale, speedHint} */
const _wv = new THREE.Vector3();
function walkDrive(c, opts = {}) {
  walkInit(c);
  c.group.getWorldPosition(_wv);
  let dist = 0;
  if (c.userData.walkLast) dist = Math.hypot(_wv.x - c.userData.walkLast.x, _wv.z - c.userData.walkLast.z);
  if (dist > 1.0) dist = 0;   /* shot-change teleport: not travel, phase must not leap */
  if (dist > 0.002 && c.userData.walkLast) c.userData.walkDir = {x: (_wv.x - c.userData.walkLast.x) / dist, z: (_wv.z - c.userData.walkLast.z) / dist};
  c.userData.walkLast = _wv.clone();
  const dInner = dist / c.S;
  c.userData.walkPhase += (dInner / WALK.stride) * Math.PI;
  const ph = c.userData.walkPhase, u = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
  const limp = opts.limp || 0;
  const thL = walkLeg(c.userData.legParts[0], u, 1, -0.03);
  const thR = walkLeg(c.userData.legParts[1], (u + 0.5) % 1, 1 - 0.45 * limp, 0.03);
  /* pelvis: bob 2 beats/cycle + extra dip while the bad (R) leg holds weight */
  c.hips.position.y = c.userData.hipBaseY - WALK.bobAmp * (0.5 - 0.5 * Math.cos(2 * ph)) - limp * 0.020 * Math.max(0, -Math.sin(ph));
  c.hips.position.x = c.userData.hipBaseX - WALK.swayAmp * (1 + 0.9 * limp) * Math.sin(ph);
  /* shoulders counter-rotate against the pelvis; limp adds a rolling sway */
  c.userData.torsoG.rotation.z = -0.055 * Math.sin(ph) + limp * 0.075 * Math.sin(ph) + (opts.lean || 0);
  /* head lags the stride, plus whatever the gesture layer asked for */
  c.headG.rotation.z = c.userData.headBaseTilt + 0.035 * Math.sin(ph - 0.7) + (c.userData.headTiltX || 0);
  /* arms counter-swing (opposite arm to the forward leg), elbow pump */
  const aS = (opts.armScale ?? 1) * WALK.armAmp;
  if (!opts.busyR) { c.armR.group.rotation.z = -thL * aS + 0.05; c.armR.fore.rotation.z = -0.22 - 0.20 * Math.max(0, Math.sin(ph + Math.PI)); }
  if (!opts.busyL) { c.armL.group.rotation.z = -thR * aS - 0.05; c.armL.fore.rotation.z = -0.22 - 0.20 * Math.max(0, Math.sin(ph)); }
  return {phase: ph, dist};
}
/* yaw for a WALKING character: the leg sweep lives in his local X, so his
   facing decides whether the stance foot can cancel his travel. Facing
   the camera while travelling sideways = glide (measured: stance drift
   ~= hip speed). Blend travel-yaw -> camera-yaw: near-frontal approaches
   (<1 rad apart) face the camera; bigger angles split the difference,
   which puts the sweep axis ~parallel to travel (profile-walk staging)
   while the face plates (setLook) still play to camera. */
function yawWalk(c, camX, camZ) {
  const wp = new THREE.Vector3(); c.group.getWorldPosition(wp);
  const camYaw = Math.atan2(camX - wp.x, camZ - wp.z);
  const d = c.userData.walkDir;
  if (!d) { c.group.rotation.y = camYaw; c.group.updateWorldMatrix(true, true); return; }
  const tYaw = Math.atan2(d.x, d.z);
  let diff = tYaw - camYaw;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  /* face the camera, biased toward travel by at most 0.85 rad: the
     billboard stays readable (never edge-on) while the sweep axis ends
     up within ~25 deg of travel for away-walks, so the stance foot can
     still cancel the travel (no glide). */
  c.group.rotation.y = camYaw + Math.max(-0.85, Math.min(0.85, diff));
  c.group.updateWorldMatrix(true, true);
}
/* return a walker to a clean standing pose (legs/hips/torso/head; arms left
   to the shot's gesture calls) */
function poseStand(c) {
  walkInit(c);
  c.userData.walkLast = null;
  walkLeg(c.userData.legParts[0], 0.25, 0, -0.03); walkLeg(c.userData.legParts[1], 0.75, 0, 0.03);
  for (const P of c.userData.legParts) { P.thMesh.scale.y = P.thBaseScaleY; P.shin.position.y = -SK.T; }
  c.hips.position.y = c.userData.hipBaseY; c.hips.position.x = c.userData.hipBaseX;
  c.userData.torsoG.rotation.z = 0; c.userData.torsoG.rotation.x = 0; c.userData.torsoG.position.y = c.userData.torsoBaseY;
  c.headG.rotation.z = c.userData.headBaseTilt + (c.userData.headTiltX || 0);
}
/* head turn + gaze at runtime: mirrors buildL1Char's face-plate offsets so
   a character can turn toward whoever/whatever the voice names, per beat */
function setLook(c, turn, look) {
  const faceG = c.headG.children[1]; if (!faceG) return;
  if (!faceG.userData.baseX) {
    faceG.userData.baseX = [1, 2, 3].map(i => faceG.children[i].position.x - (c.userData.look ?? 0.3) * [0.024, 0.014, 0.016][i - 1]);
    faceG.userData.varBase = [];
    for (let i = 5; i + 2 < faceG.children.length + 1 && i < faceG.children.length; i += 3) {
      faceG.userData.varBase.push([0, 1, 2].map(j => faceG.children[i + j] ? faceG.children[i + j].position.x - (c.userData.look ?? 0.3) * [0.024, 0.014, 0.016][j] : 0));
    }
  }
  faceG.position.x = 0.16 * turn; faceG.scale.x = 1 - 0.22 * Math.abs(turn);
  const F = [0.024, 0.014, 0.016];
  for (let j = 0; j < 3; j++) faceG.children[1 + j].position.x = faceG.userData.baseX[j] + look * F[j];
  faceG.userData.varBase.forEach((bases, vi) => { for (let j = 0; j < 3; j++) { const m = faceG.children[5 + vi * 3 + j]; if (m) m.position.x = bases[j] + look * F[j]; } });
}
/* gesture layer: posture values the walk/stand poses honour */
function setPosture(c, tiltX, hunch) {
  walkInit(c);
  c.userData.headTiltX = tiltX || 0; c.userData.hunch = hunch || 0;
  c.headG.rotation.z = c.userData.headBaseTilt + (c.userData.headTiltX || 0);
  c.userData.torsoG.position.y = c.userData.torsoBaseY - 0.035 * (c.userData.hunch || 0);
  c.userData.torsoG.rotation.x = 0.10 * (c.userData.hunch || 0);
}
/* the neck clutch, full body: hand to neck + head tilt + shoulder hunch */
function clutchNeck(c, amt = 1) { armTo(c, 1, 0.11, 0.60, -1); setPosture(c, -0.15 * amt, 0.55 * amt); }

/* ================= world: highway + house + garage + office ================= */
const steelTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8b9096'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 110 + (rnd() * 60) | 0; g.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; g.fillRect(rnd() * w, rnd() * h, 6, 1); } }, {srgb: true});
const VS = createVehicleSystem(THREE, RoundedBoxGeometry, {rnd, canvasTex, steelTexture: steelTex});

const roadTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#3d3f42'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 15000; i++) { const v = 48 + (rnd() * 34) | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.fillStyle = '#e8e6da'; g.fillRect(14, 0, 7, h); g.fillRect(w - 21, 0, 7, h);           /* edge lines */
  g.fillStyle = '#e9c33c'; g.fillRect(w / 2 - 4, 0, 8, h);                                /* centre double-yellow -> drawn as single band */
  g.fillStyle = '#3d3f42'; g.fillRect(w / 2 - 1, 0, 2, h);
  g.fillStyle = '#e8e6da'; for (let y = 0; y < h; y += 128) { g.fillRect(w * 0.27 - 3, y, 6, 62); g.fillRect(w * 0.73 - 3, y, 6, 62); } /* lane dashes */
}, {srgb: true, repeat: [1, 30]});
const roadMat = new THREE.MeshStandardMaterial({map: roadTex, roughness: 0.94, metalness: 0, envMapIntensity: 0.35});
const road = new THREE.Mesh(new THREE.PlaneGeometry(15, 960), roadMat);
road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -120); road.receiveShadow = true; scene.add(road);
const grassMat = new THREE.MeshStandardMaterial({color: 0x4a7038, roughness: 1, envMapIntensity: 0.25});
for (const sx of [-1, 1]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(700, 960), grassMat); gr.rotation.x = -Math.PI / 2; gr.position.set(sx * (7.5 + 350), -0.02, -120); gr.receiveShadow = true; scene.add(gr); }
/* guardrail right, median left */
{
  const railMat = new THREE.MeshStandardMaterial({color: 0x9aa2a8, roughness: 0.4, metalness: 0.85, envMapIntensity: 0.8});
  const rail = box(0.08, 0.32, 900, railMat, 8.6, 0.75, -120, scene, false); rail.receiveShadow = true;
  const postG = new THREE.BoxGeometry(0.14, 0.75, 0.14);
  const posts = new THREE.InstancedMesh(postG, railMat, 90);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) { m4.setPosition(8.6, 0.37, -560 + i * 10); posts.setMatrixAt(i, m4); }
  scene.add(posts);
  const concMat = new THREE.MeshStandardMaterial({color: 0x8f9296, roughness: 0.9});
  box(0.5, 0.85, 900, concMat, -8.4, 0.42, -120, scene, false).receiveShadow = true;
}
/* trees + houses along the road */
const barkMat = new THREE.MeshStandardMaterial({color: 0x5a4632, roughness: 1});
for (let i = 0; i < 34; i++) {
  const side = i % 2 ? 1 : -1, x = side * (16 + rnd() * 26), z = 130 - i * 15 - rnd() * 8;
  if (Math.abs(x) < 14) continue;
  const tr = makeTree(THREE, {type: i % 3 ? 'broadleaf' : 'pine', scale: 0.9 + rnd() * 0.7, seed: 40 + i, barkMaterial: barkMat});
  tr.position.set(x, 0, z); tr.rotation.y = rnd() * 6.28; scene.add(tr);
}
const houseWallMat = new THREE.MeshStandardMaterial({color: 0xd8cfc0, roughness: 0.95});
const roofMat = new THREE.MeshStandardMaterial({color: 0x6e4a3a, roughness: 1});
const winMat = new THREE.MeshStandardMaterial({color: 0x2c3844, roughness: 0.2, metalness: 0.4, emissive: 0xffc46a, emissiveIntensity: 0});
function miniHouse(x, z, w = 11) {
  const g = new THREE.Group();
  box(w, 3.6, 7, houseWallMat, 0, 1.8, 0, g);
  const roof = box(w + 1.2, 0.18, 8.2, roofMat, 0, 4.6, 0, g); roof.rotation.z = 0.0;
  const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.4, w + 1.0, 3, 1), roofMat);
  prism.rotation.z = Math.PI / 2; prism.rotation.x = Math.PI; prism.position.y = 4.4; prism.castShadow = true; g.add(prism);
  for (const wx of [-w / 4, w / 4]) { const win = box(1.3, 1.2, 0.1, winMat, wx, 2.0, -3.55, g, false); win.name = 'houseWin'; }
  g.position.set(x, 0, z); scene.add(g); return g;
}
for (let i = 0; i < 6; i++) miniHouse(38 + (i % 2) * 16, 60 - i * 42);
/* overhead gantry sign (day-shot depth) */
{
  const postMat = new THREE.MeshStandardMaterial({color: 0x707880, roughness: 0.5, metalness: 0.7});
  box(0.3, 6.4, 0.3, postMat, -8.2, 3.2, -70, scene); box(0.3, 6.4, 0.3, postMat, 8.2, 3.2, -70, scene);
  box(17, 0.3, 0.3, postMat, 0, 6.3, -70, scene);
  const signTex = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#14532d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('Downtown  EXIT 12', w / 2, 68); g.font = 'bold 40px Arial'; g.fillText('Riverside  1 MILE', w / 2, 126); }, {srgb: true});
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.4), new THREE.MeshStandardMaterial({map: signTex, roughness: 0.6}));
  sign.position.set(0, 4.9, -69.8); sign.rotation.y = Math.PI; scene.add(sign);
}
/* ---- house set (insurance montage) at x=150 ---- */
const HOUSE = new THREE.Group(); HOUSE.position.set(150, 0, -40); scene.add(HOUSE);
{
  box(13, 5.2, 0.5, houseWallMat, 0, 2.6, 4, HOUSE);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.6, 14, 3, 1), roofMat); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.position.set(0, 5.6, 4); roof.castShadow = true; HOUSE.add(roof);
  box(3.4, 3.0, 0.24, new THREE.MeshStandardMaterial({color: 0xb9c0c6, roughness: 0.6}), -3.6, 1.5, 3.7, HOUSE);  /* garage door */
  for (const wx of [1.8, 4.4]) box(1.5, 1.4, 0.15, winMat, wx, 3.1, 3.72, HOUSE, false);
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 17), new THREE.MeshStandardMaterial({color: 0x9a9da0, roughness: 0.95}));
  drive.rotation.x = -Math.PI / 2; drive.position.set(-3.4, 0.01, -4.5); drive.receiveShadow = true; HOUSE.add(drive);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), grassMat); lawn.rotation.x = -Math.PI / 2; lawn.position.set(2, -0.01, -3); lawn.receiveShadow = true; HOUSE.add(lawn);
  const tr = makeTree(THREE, {type: 'broadleaf', scale: 1.15, seed: 7, barkMaterial: barkMat}); tr.position.set(8.5, 0, -6); HOUSE.add(tr);
}
/* ---- garage set (money) at x=150, z=30 ---- */
const GARAGE = new THREE.Group(); GARAGE.position.set(150, 0, 32); scene.add(GARAGE);
const garWallMat = new THREE.MeshStandardMaterial({color: 0xb8b0a2, roughness: 0.95});
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(15, 12), new THREE.MeshStandardMaterial({color: 0x8d8d90, roughness: 0.9}));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; GARAGE.add(fl);
  box(15, 4.6, 0.4, garWallMat, 0, 2.3, 6, GARAGE);
  box(0.4, 4.6, 12, garWallMat, -7.5, 2.3, 0, GARAGE); box(0.4, 4.6, 12, garWallMat, 7.5, 2.3, 0, GARAGE);
  box(15, 0.35, 12.6, garWallMat, 0, 4.75, 0, GARAGE);
  const lamp = new THREE.PointLight(0xffd9a0, 60, 22, 1.8); lamp.position.set(0, 4.1, 0); GARAGE.add(lamp); GARAGE.userData.lamp = lamp;
}
/* ---- office set at x=-150 ---- */
const OFFICE = new THREE.Group(); OFFICE.position.set(-150, 0, -40); scene.add(OFFICE);
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshStandardMaterial({color: 0x7a6a58, roughness: 0.9}));
  fl.rotation.x = -Math.PI / 2; fl.position.y = 0.001; fl.receiveShadow = true; OFFICE.add(fl);
  const wallM = new THREE.MeshStandardMaterial({color: 0xcfc4ae, roughness: 0.95});
  box(13, 4.4, 0.4, wallM, 0, 2.2, 4.5, OFFICE);
  box(0.4, 4.4, 9, wallM, -6.5, 2.2, 0, OFFICE); box(0.4, 4.4, 9, wallM, 6.5, 2.2, 0, OFFICE);
  const cityTex = canvasTex(512, 320, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#7fb2dd'); grad.addColorStop(1, '#cfe4f2'); g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const bw = 22 + rnd() * 46, bh = 90 + rnd() * 190, bx = rnd() * (w - bw); g.fillStyle = `rgb(${120 + rnd() * 60 | 0},${130 + rnd() * 50 | 0},${150 + rnd() * 50 | 0})`; g.fillRect(bx, h - bh, bw, bh); g.fillStyle = 'rgba(255,240,190,0.85)'; for (let wy = h - bh + 8; wy < h - 10; wy += 13) for (let wx = bx + 4; wx < bx + bw - 5; wx += 10) if (rnd() > 0.45) g.fillRect(wx, wy, 5, 7); }
  }, {srgb: true});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.0), new THREE.MeshBasicMaterial({map: cityTex}));
  win.position.set(1.6, 2.3, 4.28); win.rotation.y = Math.PI; OFFICE.add(win);
  /* framed photos of the scammer on the left wall (the office gag) */
  for (let i = 0; i < 3; i++) {
    const ft = canvasTex(128, 160, (g, w, h) => { g.fillStyle = '#3a4a5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0272d'; g.fillRect(8, 96, 112, 34); g.fillStyle = '#fdf9f6'; g.beginPath(); g.arc(64, 52, 24, 0, 7); g.fill(); g.fillStyle = '#f5c81e'; g.fillRect(42, 74, 44, 26); g.fillStyle = '#241726'; g.fillRect(30, 128, 68, 5); }, {srgb: true});
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshStandardMaterial({map: ft, roughness: 0.5}));
    fr.position.set(-6.28, 3.1 - i * 0.0, -2.4 + i * 1.6); fr.rotation.y = Math.PI / 2; OFFICE.add(fr);
    const fb = box(0.06, 1.17, 0.97, new THREE.MeshStandardMaterial({color: 0x5a4028, roughness: 0.7}), -6.32, 3.1, -2.4 + i * 1.6, OFFICE, false); fb.rotation.y = 0;
  }
  const deskM = new THREE.MeshStandardMaterial({color: 0x6e4f30, roughness: 0.6});
  box(3.4, 0.12, 1.5, deskM, 0, 1.06, 1.4, OFFICE); box(0.14, 1.0, 1.3, deskM, -1.55, 0.53, 1.4, OFFICE); box(0.14, 1.0, 1.3, deskM, 1.55, 0.53, 1.4, OFFICE);
  OFFICE.userData.deskTop = 1.12;
  /* desk sign */
  const signT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#e8c860'; g.fillRect(0, 0, w, h); g.fillStyle = '#241726'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('NECK INJURIES', w / 2, 70); g.fillText('THIS YEAR', w / 2, 122); g.font = 'bold 96px Arial'; g.fillText('5', w / 2, 224); }, {srgb: true});
  const ds = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.46), new THREE.MeshStandardMaterial({map: signT, roughness: 0.5}));
  ds.position.set(-1.05, 1.36, 1.15); ds.rotation.x = -0.28; ds.rotation.y = Math.PI + 0.3; OFFICE.add(ds); OFFICE.userData.deskSign = ds;
  /* office chair for the agent */
  const chM = new THREE.MeshStandardMaterial({color: 0x33383f, roughness: 0.8});
  box(0.62, 0.09, 0.6, chM, 0, 0.62, 2.35, OFFICE); box(0.62, 0.85, 0.09, chM, 0, 1.25, 2.62, OFFICE); box(0.08, 0.6, 0.08, chM, 0, 0.3, 2.35, OFFICE);
  OFFICE.userData.chairSeat = 0.665;
}

/* ================= vehicles + drivers ================= */
const ALL_CARS = [];
function mkCar(type, color, opts = {}) {
  /* openRoof default ON for sedans: the L1 billboard driver at S=1.42 has
     head top ~2.18 vs the 1.46 roof panel - the panel sliced through his
     head in every exterior shot (hook proof 2026-12-02). The line's
     established read (tree cruiser, passed) is the open cabin. */
  const car = VS.buildVehicle({type, color, colorCss: opts.css || '#888', crumple: !!opts.crumple, openRoof: opts.openRoof ?? (type === 'car')});
  car.userData.spin = 0; car.userData.dist = 0;
  /* headlight glow pair (visible in dark grades) */
  const lg = new THREE.Group();
  const lampM = new THREE.MeshBasicMaterial({color: 0xffeebb, transparent: true, opacity: 0.95});
  for (const sx of [-0.62, 0.62]) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), lampM); s.position.set(sx, 0.78, -2.33); s.rotation.y = Math.PI; lg.add(s); }
  const beam = new THREE.SpotLight(0xffe6b0, 0, 30, 0.5, 0.6, 1.2); beam.position.set(0, 0.8, -2.2); beam.target.position.set(0, 0.2, -14); lg.add(beam); lg.add(beam.target);
  lg.visible = false; car.add(lg); car.userData.lights = lg; car.userData.beam = beam;
  scene.add(car); ALL_CARS.push(car);
  groundVehicle(THREE, car, 0, 'mkCar');
  return car;
}
const ALL_DRIVERS = [];
function addDriver(car, who, opts = {}) {
  const c = mkChar(who, {seated: true, S: 1.42, ...opts});
  ALL_DRIVERS.push(c);
  c.group.position.copy(car.userData.driverSeat);
  /* seat rail (outer frame, -Z = toward the wheel): real seats slide.
     vic's driver sits 0.06 forward on his rail — from shot B's oblique
     camera his far fist fell 10.5 px short of the rim inside L1 arm
     reach while the near car's driver (same parts) measured 0.3 px. */
  if (opts.railZ) c.group.position.z += opts.railZ;
  car.add(c.group);
  /* seat settle (kit rule 1, measured): each look's torso plate bottom
     differs by mm, so nudge THIS driver until his measured pelvis
     bottom rests exactly on the cushion top (hook audit read +0.0013 /
     +0.0049 penetration with the shared constant). */
  if (car.userData.seatCushionTop != null) {
    car.updateWorldMatrix(true, true);
    const pb = charPelvisMinY(c);
    const target = car.position.y + car.userData.seatCushionTop;
    c.group.position.y += (target - pb);
    car.updateWorldMatrix(true, true);
    console.log(`SEAT ${who} pelvisSettle shift=${(target - pb).toFixed(4)} pelvisBottom=${charPelvisMinY(c).toFixed(4)} cushionTop=${target.toFixed(4)}`);
  }
  c.basePos = c.group.position.clone(); /* grip solver slides from here */
  car.userData.driver = c; return c;
}
function brakeLights(car, on) {
  if (!car.userData.brakes) {
    const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({color: 0xff2213});
    for (const sx of [-0.62, 0.62]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.04), m); b.position.set(sx, 0.86, 2.33); g.add(b); }
    car.add(g); car.userData.brakes = g;
  }
  car.userData.brakes.visible = !!on;
}
const scamRed = mkCar('car', 0xd8232a); const scamDriver = addDriver(scamRed, 'scammer', {expr: 'grin', exprs: ['smug', 'pain', 'shock'], turn: 0.22, look: 0.3});
const vicWhite = mkCar('car', 0xe9e9e6); const vicDriver = addDriver(vicWhite, 'victim', {expr: 'worried', turn: 0.15, look: 0.2});
const scamBlue = mkCar('car', 0x2456c8); const scamDriverB = addDriver(scamBlue, 'scammer', {expr: 'smug', turn: 0.3, look: 0.45});
const phoneCar = mkCar('car', 0x8a8f98); const phoneDriver = addDriver(phoneCar, 'phoneguy', {expr: 'neutral', turn: 0.1, look: 0.1});
const kidGreen = mkCar('car', 0x2fae4e); const kidDriver = addDriver(kidGreen, 'kid', {expr: 'worried', S: 1.3, turn: 0.2, look: 0.3});
const tailCar = mkCar('car', 0x35477a); addDriver(tailCar, 'phoneguy', {expr: 'neutral'});
const buddyCar = mkCar('car', 0x17181c); addDriver(buddyCar, 'buddy', {expr: 'determined', turn: 0.2, look: 0.3});
const niceLime = mkCar('car', 0xa4d233); const niceDriver = addDriver(niceLime, 'scammer', {expr: 'grin'});
const niceLimeW = mkCar('car', 0xa4d233, {crumple: true}); niceLimeW.visible = false;
const vanWhite = mkCar('truck', 0xe9e9e6); addDriver(vanWhite, 'phoneguy', {expr: 'neutral'});
const quietOld = mkCar('car', 0x6e625a); const quietDriver = addDriver(quietOld, 'quiet', {expr: 'dead', turn: 0.05, look: 0.08});
for (const c of ALL_CARS) brakeLights(c, false);
/* phone in the phone-guy's hand */
const phoneMesh = (() => { const p = box(0.075, 0.15, 0.02, new THREE.MeshStandardMaterial({color: 0x14161a, roughness: 0.4}), 0, 0, 0.03, phoneDriver.armR.hand, false); return p; })();
/* dashcam: the little box taped to the quiet guy's windshield */
const dashcam = new THREE.Group();
{
  const body = box(0.19, 0.11, 0.06, new THREE.MeshStandardMaterial({color: 0x14161a, roughness: 0.45}), 0, 0, 0, dashcam);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.03, 16), new THREE.MeshStandardMaterial({color: 0x0a0f16, roughness: 0.15, metalness: 0.6}));
  lens.rotation.x = Math.PI / 2; lens.position.set(0.03, 0, -0.045); dashcam.add(lens);
  const ledM = new THREE.MeshBasicMaterial({color: 0xff2a1a});
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), ledM); led.position.set(-0.055, 0.028, -0.032); dashcam.add(led);
  dashcam.userData.led = ledM;
  const tape = box(0.05, 0.1, 0.012, new THREE.MeshStandardMaterial({color: 0xc8c2b4, roughness: 0.9}), 0, 0.1, 0.01, dashcam, false);
  dashcam.position.set(0.30, 1.24, -1.08); dashcam.rotation.x = 0.18;
  quietOld.add(dashcam);
}
/* windshield wiper on the quiet car (crosses the dashcam POV) */
const wiper = (() => {
  const g = new THREE.Group();
  box(0.035, 0.62, 0.02, new THREE.MeshStandardMaterial({color: 0x1c1e22, roughness: 0.6}), 0, 0.31, 0, g, false);
  g.position.set(0.1, 0.92, -1.32); g.rotation.x = -0.42; quietOld.add(g); return g;
})();
/* brake pedal (S1/S5 hook grammar: the stomp must be SEEN). A plate on a
   short arm in the driver's footwell; pressPedal(car, k) drives it. */
function addPedal(car) {
  const g = new THREE.Group();
  const arm = box(0.05, 0.30, 0.05, new THREE.MeshStandardMaterial({color: 0x2a2c30, roughness: 0.5, metalness: 0.6}), 0, -0.13, 0, g, false);
  const plate = box(0.16, 0.05, 0.11, new THREE.MeshStandardMaterial({color: 0x17181c, roughness: 0.7}), 0, -0.28, -0.02, g, false);
  g.position.set(0.30, 0.86, -1.24); g.rotation.x = -0.5;
  car.add(g); car.userData.pedal = g; return g;
}
addPedal(scamRed); addPedal(quietOld); addPedal(scamBlue);
function pressPedal(car, k) { if (car.userData.pedal) car.userData.pedal.rotation.x = -0.5 + 0.38 * k; }
/* S4 parallax fence rows: a near post line both sides of the road so the
   pure side camera gets three depth layers (fence / road / trees+houses) */
const fenceG = new THREE.Group();
{
  const postM = new THREE.MeshStandardMaterial({color: 0x6a5138, roughness: 1});
  const postGeo = new THREE.BoxGeometry(0.12, 1.05, 0.12);
  const n = 110, posts = new THREE.InstancedMesh(postGeo, postM, n * 2);
  const m4 = new THREE.Matrix4(); let idx = 0;
  for (const sx of [-10.8, 10.8]) for (let i = 0; i < n; i++) { m4.setPosition(sx, 0.52, 150 - i * 6.3); posts.setMatrixAt(idx++, m4); }
  fenceG.add(posts);
  const wireM = new THREE.MeshStandardMaterial({color: 0x3c3f45, roughness: 0.6, metalness: 0.5});
  for (const sx of [-10.8, 10.8]) { box(0.03, 0.05, 700, wireM, sx, 0.98, -120, fenceG, false); box(0.03, 0.05, 700, wireM, sx, 0.62, -120, fenceG, false); }
  fenceG.visible = false; scene.add(fenceG);
}
/* speed streaks (S2/S5 fast driving): thin stretched boxes streaming past
   the hero car; speedLines(zBase, speed, t) re-seats them each frame */
const streakG = new THREE.Group();
{
  const sm = new THREE.MeshBasicMaterial({color: 0xdfeaf2, transparent: true, opacity: 0.34, depthWrite: false});
  for (let i = 0; i < 42; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.6 + rnd() * 2.4), sm);
    s.userData.seed = [(rnd() - 0.5) * 30, 0.3 + rnd() * 3.2, rnd()];
    streakG.add(s);
  }
  streakG.visible = false; scene.add(streakG);
}
function speedLines(zBase, speed, t) {
  streakG.visible = true;
  for (const s of streakG.children) { const sd = s.userData.seed; s.position.set(sd[0] < 0 ? sd[0] - 4 : sd[0] + 4, sd[1], zBase + ((sd[2] * 90 + t * speed * 2.6) % 90) - 45); }
}

/* ================= standing cast + props ================= */
const scamStand = mkChar('scammer', {expr: 'grin', exprs: ['pain', 'smug', 'shock', 'neutral'], S: 1.5, turn: -0.2, look: -0.3}); scene.add(scamStand.group);
const vicStand = mkChar('victim', {expr: 'worried', S: 1.45, turn: 0.25, look: 0.3}); scene.add(vicStand.group);
const agentStand = mkChar('agent', {expr: 'neutral', exprs: ['determined'], S: 1.45, turn: 0.1, look: 0.15}); scene.add(agentStand.group);
const trooperStand = mkChar('trooper', {expr: 'determined', S: 1.5, turn: -0.15, look: -0.2}); scene.add(trooperStand.group);
const agentSeated = mkChar('agent', {seated: true, expr: 'neutral', exprs: ['determined'], S: 1.42, turn: 0.12, look: 0.18});
agentSeated.group.position.set(0, OFFICE.userData.chairSeat + 0.19, 2.35); OFFICE.add(agentSeated.group);
/* handset in the agent's right hand + base on the desk */
const handset = box(0.05, 0.2, 0.045, new THREE.MeshStandardMaterial({color: 0x1c1e22, roughness: 0.5}), 0, 0.02, 0.03, agentSeated.armR.hand, false);
box(0.3, 0.07, 0.24, handset.material, 0.9, 1.16, 1.35, OFFICE);
/* scammer's phone for the "weak neck" cutaway */
const scamPhone = box(0.075, 0.15, 0.02, new THREE.MeshStandardMaterial({color: 0x14161a, roughness: 0.4}), 0, 0, 0.03, scamStand.armR.hand, false); scamPhone.visible = false;
/* money: bill texture, stacks, piles, falling rain */
const billTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#3e7d3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#57a047'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#2c5c2a'; g.beginPath(); g.arc(w / 2, h / 2, 30, 0, 7); g.fill(); g.fillStyle = '#d8ecc8'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('$', w / 2, h / 2 + 16); g.font = 'bold 26px Arial'; g.fillText('100', 34, 36); g.fillText('100', w - 34, h - 16); }, {srgb: true});
const stackTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4c8a44'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let y = 6; y < h; y += 9) g.fillRect(0, y, w, 2); g.fillStyle = '#e8e4da'; g.fillRect(w / 2 - 9, 0, 18, h); }, {srgb: true});
const stackMat = new THREE.MeshStandardMaterial({map: stackTex, roughness: 0.85});
function cashPile(parent, cx, cz, n, spread, hMax) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, r = Math.pow(rnd(), 1.6) * spread;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.17), stackMat);
    b.position.set(cx + Math.cos(a) * r, 0.05 + Math.pow(rnd(), 2) * hMax * (1 - r / (spread + 0.001)), cz + Math.sin(a) * r);
    b.rotation.y = rnd() * 3.14; b.castShadow = true; g.add(b);
  }
  parent.add(g); return g;
}
const garagePiles = [cashPile(GARAGE, -4.4, 3.4, 42, 1.7, 0.8), cashPile(GARAGE, 4.6, 3.6, 38, 1.5, 0.7), cashPile(GARAGE, -5.2, -2.5, 26, 1.2, 0.5)];
const housePile = cashPile(HOUSE, 3.4, -1.5, 20, 0.9, 0.45);
const billMat = new THREE.MeshBasicMaterial({map: billTex, side: THREE.DoubleSide, transparent: true, opacity: 0.96});
const rainBills = new THREE.Group();
{
  const bg = new THREE.PlaneGeometry(0.3, 0.15);
  for (let i = 0; i < 110; i++) {
    const m = new THREE.Mesh(bg, billMat);
    m.userData.seed = [rnd() * 12 - 6, rnd() * 4.4, rnd() * 10 - 5, 0.5 + rnd() * 0.9, rnd() * 6.28];
    rainBills.add(m);
  }
  GARAGE.add(rainBills); rainBills.visible = false;
}
/* hospital bed + briefcase + big check (insurance montage) */
const bed = new THREE.Group();
{
  const frameM = new THREE.MeshStandardMaterial({color: 0xb9c4cc, roughness: 0.4, metalness: 0.6});
  box(1.0, 0.12, 2.2, frameM, 0, 0.55, 0, bed); box(1.0, 0.5, 0.08, frameM, 0, 0.85, -1.1, bed); box(1.0, 0.35, 0.08, frameM, 0, 0.75, 1.1, bed);
  box(0.94, 0.16, 2.1, new THREE.MeshStandardMaterial({color: 0xe8eef2, roughness: 0.9}), 0, 0.68, 0, bed);
  box(0.7, 0.1, 0.4, new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.9}), 0, 0.8, -0.8, bed);
  box(0.96, 0.07, 1.2, new THREE.MeshStandardMaterial({color: 0x7fb2d9, roughness: 0.9}), 0, 0.76, 0.42, bed);
  for (const [lx, lz] of [[-0.42, -1.0], [0.42, -1.0], [-0.42, 1.0], [0.42, 1.0]]) box(0.06, 0.5, 0.06, frameM, lx, 0.25, lz, bed);
  bed.visible = false; scene.add(bed);
}
const briefcase = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0x7a4a22, roughness: 0.55}); box(0.46, 0.34, 0.11, m, 0, 0, 0, g); box(0.2, 0.05, 0.04, new THREE.MeshStandardMaterial({color: 0x3a2a1a, roughness: 0.5}), 0, 0.2, 0, g); g.visible = false; scene.add(g); return g; })();
const bigCheck = (() => {
  const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f4f7ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f6f73'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#241726'; g.font = 'bold 30px Arial'; g.fillText('INSURANCE PAYOUT', 28, 52); g.font = '26px Arial'; g.fillText('Pay to the order of:  MR. NECK', 28, 108); g.font = 'bold 54px Arial'; g.fillText('$10,000', 28, 182); g.font = '24px Arial'; g.fillText('pain & suffering', 250, 182); g.beginPath(); g.moveTo(28, 218); g.lineTo(300, 218); g.lineWidth = 3; g.stroke(); }, {srgb: true});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.52), new THREE.MeshStandardMaterial({map: t, side: THREE.DoubleSide, roughness: 0.7}));
  m.visible = false; scene.add(m); return m;
})();
/* dust bursts at impacts */
function makeBurst(n = 70) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({color: 0xcbb894, size: 0.16, transparent: true, opacity: 0, depthWrite: false});
  const pts = new THREE.Points(geo, mat); pts.visible = false; pts.frustumCulled = false;
  pts.userData = {n, vel: Array.from({length: n}, () => [(rnd() - 0.5) * 3.4, rnd() * 2.6 + 0.6, (rnd() - 0.5) * 3.4]), pos};
  scene.add(pts); return pts;
}
function fireBurst(pts, x, y, z, t, t0) {
  const age = t - t0; if (age < 0 || age > 0.7) { pts.visible = false; return; }
  pts.visible = true; const {n, vel, pos} = pts.userData;
  for (let i = 0; i < n; i++) { pos[i * 3] = x + vel[i][0] * age; pos[i * 3 + 1] = Math.max(0.03, y + vel[i][1] * age - 2.6 * age * age); pos[i * 3 + 2] = z + vel[i][2] * age; }
  pts.geometry.attributes.position.needsUpdate = true;
  pts.material.opacity = 0.55 * (1 - age / 0.7);
}
const burst1 = makeBurst(), burst2 = makeBurst(50), burst3 = makeBurst(50);
/* rain streaks (final act) */
const rainPts = (() => {
  const n = 1300, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * 46; pos[i * 3 + 1] = rnd() * 16; pos[i * 3 + 2] = (rnd() - 0.5) * 46; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const streak = canvasTex(16, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(220,232,240,0)'); gr.addColorStop(0.5, 'rgba(220,232,240,0.75)'); gr.addColorStop(1, 'rgba(220,232,240,0)'); g.fillStyle = gr; g.fillRect(6, 0, 4, h); }, {srgb: true});
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({map: streak, size: 0.55, transparent: true, opacity: 0.55, depthWrite: false}));
  pts.visible = false; pts.frustumCulled = false; scene.add(pts); return pts;
})();
function updateRain(t, cx, cz) {
  rainPts.visible = true; rainPts.position.set(cx, 0, cz);
  const pos = rainPts.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - 0.55; if (y < 0) y = 16; pos.setY(i, y); }
  pos.needsUpdate = true;
}

/* ================= film timeline ================= */
const scenePileJ = cashPile(scene, 5.2, -17.5, 30, 1.35, 0.6); scenePileJ.visible = false;
const bandage = box(0.34, 0.085, 0.03, new THREE.MeshStandardMaterial({color: 0xf4f1e8, roughness: 0.85}), 0, 0.145, 0.028, scamStand.headG, false); bandage.visible = false;
const crackPlane = (() => {
  const t = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(240,248,252,0.9)'; g.lineWidth = 2; const cx = 150, cy = 90; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (40 + (i % 3) * 22), cy + Math.sin(a) * (34 + (i % 4) * 16)); g.stroke(); } for (const r of [16, 30, 46]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; } }, {srgb: true});
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0.85, depthWrite: false}));
  m.position.set(0.18, 1.16, -1.24); m.rotation.x = -0.1; m.visible = false; vicWhite.add(m); return m;
})();
const notepad = box(0.16, 0.22, 0.02, new THREE.MeshStandardMaterial({color: 0xf0ead8, roughness: 0.9}), 0, 0, 0.03, trooperStand.armL.hand, false);
const bowProp = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({color: 0xc0272d, roughness: 0.35}); const t1 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 18), m); t1.rotation.z = 0.6; t1.position.x = -0.13; const t2 = t1.clone(); t2.rotation.z = -0.6; t2.position.x = 0.13; g.add(t1, t2); g.visible = false; niceLime.add(g); g.position.set(0, 1.52, 0.2); return g; })();

const STANDERS = [scamStand, vicStand, agentStand, trooperStand];
function hideAll() {
  streakG.visible = false;
  for (const s of STANDERS) setPosture(s, 0, 0);   /* gesture layer resets per shot; the shot re-applies its own */
  for (const c of ALL_CARS) c.visible = false;
  /* driver visibility is PER-SHOT state: reset every driver visible here;
     a shot that needs its driver hidden (POV shots N/R, exit shots C/D)
     sets it false inside its own function, after this reset. Without the
     reset, shot N's POV hide leaked forward and quiet stayed invisible
     through P/Q/S in sequential renders (fresh-page proofs can't see it;
     the tracking pass caught it — head data null for the whole rain act). */
  for (const d of ALL_DRIVERS) d.group.visible = true;
  for (const s of STANDERS) { s.group.visible = false; s.group.rotation.set(0, 0, 0); }
  bed.visible = false; briefcase.visible = false; bigCheck.visible = false; bandage.visible = false;
  scamPhone.visible = false; rainBills.visible = false; rainPts.visible = false; scenePileJ.visible = false;
  crackPlane.visible = false; bowProp.visible = false;
  burst1.visible = burst2.visible = burst3.visible = false;
  for (const c of ALL_CARS) c.userData.speed = 0;
}
function showCar(car, x, z, ry = 0) { car.visible = true; car.position.set(x, car.position.y, z); car.rotation.set(0, ry, 0); return car; }
function spinWheels(car, dt) {
  car.userData.dist = (car.userData.dist || 0) + (car.userData.speed || 0) * dt;
  for (const w of car.userData.wheels || []) w.mesh.rotation.z = -car.userData.dist / (0.92 * w.s);
}
function solveDrivers(pairs) { DRIVERS.length = 0; for (const p of pairs) DRIVERS.push(p); poseCharacters(); }
function solveWithCam(pairs, camPos, look) {
  const sp = camera.position.clone(), sq = camera.quaternion.clone();
  camera.position.copy(camPos); camera.lookAt(look); camera.updateMatrixWorld();
  solveDrivers(pairs); camera.position.copy(sp); camera.quaternion.copy(sq); camera.updateMatrixWorld();
}
function standAt(c, x, z, groundY = 0) { c.group.visible = true; c.group.position.set(x, 0, z); c.group.updateWorldMatrix(true, true); c.group.position.y = groundY - charLegMinY(c); return c; }
function armTo(c, side, tx, ty, bend = 1) { if (side < 0) l1SolveArm(c.armL, -1, tx, ty, bend); else l1SolveArm(c.armR, 1, tx, ty, bend); }
function bothArms(c, lx, ly, rx, ry) { armTo(c, -1, lx, ly, 1); armTo(c, 1, rx, ry, -1); }
const D2R = Math.PI / 180;

/* ================= SHOTS — 5 STYLES =================
   Same voice, same beats, same world. What changes per style is IN THE
   SCENE: hook staging, camera language, character acting. STYLE:
   S1 INTERIOR POV · S2 ACTION TRACKING · S3 AERIAL CRANE ·
   S4 SIDE STAGE · S5 HYPER ACTING. Walking characters are driven by
   walkDrive (phase from measured travel); gestures land AFTER the walk
   call so a busy arm (neck clutch, phone, point) overrides the swing. */

/* ---- SHOT A 0.00-1.55: the hook, brake stomp at 0.76 ---- */
function shotA(t) {
  const scamZ = track([[0, 0], [0.76, -15.2], [1.55, -20.7]])(t);
  const gap = track([[0, 9.5], [1.55, 5.6]])(t);
  showCar(scamRed, 1.9, scamZ);
  if (STYLE !== 'S4') showCar(vicWhite, 1.9, scamZ + gap);   /* S4: the victim slides in from the frame edge in B */
  scamRed.userData.speed = t < 0.76 ? 20 : 8; vicWhite.userData.speed = 20;
  brakeLights(scamRed, t >= 0.72);
  pressPedal(scamRed, clamp01((t - 0.70) / 0.12) * (t > 1.3 ? 0.4 : 1));
  scamRed.rotation.x = t > 0.76 ? -0.018 * Math.min(1, (t - 0.76) * 4) : 0;
  setExpr(scamDriver, t < 0.7 ? '__base' : 'smug');
  if (STYLE === 'S1') {          /* interior, low enough to SEE the pedal stomp */
    const pk = clamp01(t / 1.55);
    const camL = scamRed.localToWorld(new THREE.Vector3(lerp(-0.72, -0.60, pk), lerp(1.44, 1.40, pk), lerp(1.18, 1.02, pk)));
    const lookL = scamRed.localToWorld(new THREE.Vector3(0.34, 1.02, -0.95));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 57);
  } else if (STYLE === 'S2') {   /* low front-3/4 chase at speed */
    speedLines(scamZ, 20, t);
    applyCam(1.9 - 4.8, 1.02, scamZ - 7.6, 1.9, 0.92, scamZ + 2.0, t, 57);
  } else if (STYLE === 'S3') {   /* crane dive from high behind */
    const k = easeInOut(clamp01(t / 1.55));
    applyCam(1.9 - lerp(8.5, 6.0, k), lerp(13.5, 4.4, k), scamZ - lerp(17, 9, k), 1.9, 0.8, scamZ + 1, t, 57);
  } else if (STYLE === 'S4') {   /* pure side stage: scammer alone, braking */
    applyCam(-12.2, 1.5, scamZ + 0.4, 1.9, 0.9, scamZ, t, 56);
  } else {                       /* S5: 3 quick cuts — face / pedal / reaction */
    if (t < 0.50) { const camL = scamRed.localToWorld(new THREE.Vector3(-0.98, 1.80, 0.58)); const lk = scamRed.localToWorld(new THREE.Vector3(0.44, 1.70, -0.05)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 50); }
    else if (t < 1.08) { const camL = scamRed.localToWorld(new THREE.Vector3(-0.06, 0.98, -0.30)); const lk = scamRed.localToWorld(new THREE.Vector3(0.30, 0.52, -1.26)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 55); }
    else { const camL = scamRed.localToWorld(new THREE.Vector3(-0.88, 1.76, 0.62)); const lk = scamRed.localToWorld(new THREE.Vector3(0.44, 1.68, -0.05)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 50); }
  }
  solveDrivers([{char: scamDriver, wheel: scamRed.userData.wheel, truck: scamRed, num: '01'}]);
}
/* ---- SHOT B 1.55-4.38: IMPACT 1 at 2.95 ---- */
function shotB(t) {
  const scamZ = track([[1.55, -20.7], [2.95, -26.2], [3.08, -26.9], [4.38, -27.6]])(t);
  const gap = track([[1.55, 5.6], [2.95, 4.64], [3.1, 4.92], [4.38, 5.05]])(t);
  showCar(scamRed, 1.9, scamZ); showCar(vicWhite, 1.9, scamZ + gap, -0.20);
  scamRed.userData.speed = 4; vicWhite.userData.speed = 5;
  brakeLights(scamRed, true);
  const kick = t >= 2.95 ? Math.exp(-(t - 2.95) * 7) : 0;
  scamRed.rotation.x = -0.02 * kick; vicWhite.rotation.x = 0.028 * kick;
  fireBurst(burst1, 1.9, 0.45, scamZ + 2.35, t, 2.95);
  const midZ = scamZ + gap / 2;
  if (STYLE === 'S1') {          /* felt from inside the victim's car */
    vicDriver.group.visible = false;
    if (t >= 2.95) crackPlane.visible = true;
    const camL = vicWhite.localToWorld(new THREE.Vector3(0.46, 1.90, 0.42));
    const lookL = vicWhite.localToWorld(new THREE.Vector3(0.28, 1.12, -14));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 57);
    solveDrivers([{char: scamDriver, wheel: scamRed.userData.wheel, truck: scamRed, num: '01'}]);
    return;
  }
  if (STYLE === 'S2') { speedLines(scamZ, 16, t); applyCam(lerp(-12.6, -10.6, clamp01((t - 1.55) / 2.83)), 1.45, midZ + track([[1.55, 1.2], [2.95, 2.6], [4.38, 3.6]])(t), 1.9, 0.8, midZ - 0.6, t, 56); }
  else if (STYLE === 'S3') { const k = clamp01((t - 1.55) / 2.83); applyCam(-9.5, lerp(9.5, 5.2, easeInOut(k)), midZ + 2.0, 1.9, 0.7, midZ, t, 57); }
  else if (STYLE === 'S4') { applyCam(-11.4, 1.35, midZ + 1.5, 1.9, 0.8, midZ + 1.5, t, 57); }
  else if (STYLE === 'S5') { applyCam(lerp(-10.8, -9.4, clamp01((t - 1.55) / 2.83)), 1.6, midZ + track([[1.55, 1.2], [2.95, 2.4], [4.38, 3.2]])(t), 1.9, 0.85, midZ - 0.6, t, 54); }
  else { const camX = lerp(-13.5, -11.5, clamp01((t - 1.55) / 2.83)); const camRelZ = track([[1.55, 1.2], [2.95, 2.6], [4.38, 3.6]])(t); applyCam(camX, 1.75, midZ + camRelZ, 1.9, 0.8, midZ - 0.6, t, 56); }
  solveDrivers([{char: scamDriver, wheel: scamRed.userData.wheel, truck: scamRed, num: '01'}, {char: vicDriver, wheel: vicWhite.userData.wheel, truck: vicWhite, num: '02'}]);
}
/* ---- SHOT C 4.64-6.90: victim POV family — scammer climbs out, starts the act ---- */
function shotC(t) {
  showCar(scamRed, 1.9, -27.6); showCar(vicWhite, 1.9, -22.55);
  brakeLights(scamRed, false); crackPlane.visible = (STYLE === 'S1' || STYLE === 'S2');
  vicDriver.group.visible = false;
  /* he steps out from behind his car and WALKS into the open (real gait) */
  const stepK = easeOut(clamp01((t - 5.0) / 0.85));
  let sx, sz;
  if (STYLE === 'S4') { sx = lerp(2.5, -1.7, stepK); sz = lerp(-29.2, -27.9, stepK); }   /* walks ACROSS the stage */
  else { sx = lerp(2.5, 0.55, stepK); sz = -29.2; }
  standAt(scamStand, sx, sz);
  scamStand.group.visible = t >= 4.95;
  if (t >= 4.95) walkDrive(scamStand, {busyR: t >= 5.42});
  setExpr(scamStand, t >= 5.42 ? 'pain' : 'smug');
  if (t >= 5.42) clutchNeck(scamStand, STYLE === 'S5' ? 1.3 : 1); else { armTo(scamStand, 1, 0.34, 0.02, -1); setPosture(scamStand, 0, 0); }
  setLook(scamStand, -0.35, -0.4);
  let cam;
  if (STYLE === 'S3') { applyCam(-6.5, 7.5, -36.5, 1.2, 0.8, -27.6, t, 56); cam = [-6.5, -36.5]; }
  else if (STYLE === 'S4') { applyCam(-10.2, 1.5, -28.6, 0.6, 1.0, -28.4, t, 55); cam = [-10.2, -28.6]; }
  else if (STYLE === 'S5') { applyCam(sx - 2.4, 1.7, sz - 3.1, sx, 1.32, sz, t, 52); cam = [sx - 2.4, sz - 3.1]; }
  else { const camL = vicWhite.localToWorld(new THREE.Vector3(0.44, 1.72, 0.32)); const lookL = vicWhite.localToWorld(new THREE.Vector3(0.24, 1.0, -14)); applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 57); cam = [camL.x, camL.z]; }
  if (t < 5.42) yawWalk(scamStand, cam[0], cam[1]); else yawChar(scamStand, cam[0], cam[1]);
}
/* ---- SHOT D 6.90-10.12: the limp — a real asymmetric gait, all styles ---- */
function shotD(t) {
  showCar(scamRed, 1.9, -27.6); showCar(vicWhite, 1.9, -22.55);
  vicDriver.group.visible = false; scamDriver.group.visible = false;
  const k = clamp01((t - 6.9) / 2.6);
  let sx, sz;
  if (STYLE === 'S1') { sx = lerp(0.55, 2.85, easeInOut(k)); sz = lerp(-30.6, -25.95, easeInOut(k)); }        /* limps TOWARD the victim/us */
  else if (STYLE === 'S4') { sx = lerp(-2.7, 2.35, easeInOut(k)); sz = lerp(-25.2, -24.9, easeInOut(k)); }   /* long lateral cross, camera-side of the cars (never occluded) */
  else { sx = lerp(0.55, 2.2, easeInOut(k)); sz = lerp(-30.6, -26.4, easeInOut(k)); }
  standAt(scamStand, sx, sz);
  const walking = k < 1;
  if (walking) walkDrive(scamStand, {limp: STYLE === 'S5' ? 1.0 : 0.85, busyR: true});
  else poseStand(scamStand);
  setExpr(scamStand, 'pain'); clutchNeck(scamStand, STYLE === 'S5' ? 1.35 : 1);
  armTo(scamStand, -1, 0.36, 0.0, 1);
  setLook(scamStand, 0.3, 0.35);
  const vicX = STYLE === 'S4' ? 4.35 : 3.6, vicZ = STYLE === 'S4' ? -26.7 : -24.6;
  standAt(vicStand, vicX, vicZ); setExpr(vicStand, '__base'); poseStand(vicStand);
  if (t > 9.4 && STYLE !== 'S4') vicStand.group.position.x += (t - 9.4) * 0.22;
  let cam;
  if (STYLE === 'S1') { applyCam(vicX - 0.95, 1.98, vicZ - 1.75, sx, 1.12, sz, t, 55); cam = [vicX - 0.95, vicZ - 1.75]; }   /* over the victim's shoulder */
  else if (STYLE === 'S2') { applyCam(sx - 3.6, 1.55, sz - 3.4, sx, 1.02, sz, t, 55); cam = [sx - 3.6, sz - 3.4]; }          /* dolly alongside */
  else if (STYLE === 'S3') { const kk = clamp01((t - 6.9) / 3.22); applyCam(lerp(-7, -3.5, kk), lerp(8.5, 2.7, easeInOut(kk)), lerp(-36, -31, kk), sx, 0.9, sz, t, 56); cam = [-3.5, -31]; }
  else if (STYLE === 'S4') { applyCam(-10.6, 1.5, -25.4, 0.7, 1.0, -25.4, t, 55); cam = [-10.6, -25.4]; }
  else if (k < 0.45) { applyCam(sx - 2.2, 1.66, sz - 2.6, sx, 1.34, sz, t, 52); cam = [sx - 2.2, sz - 2.6]; }                 /* S5 close on the acting */
  else { applyCam(vicX + 2.2, 1.85, vicZ + 2.6, sx, 1.3, sz, t, 52); cam = [vicX + 2.2, vicZ + 2.6]; }                          /* S5 mid-beat CUT: over the victim's shoulder as he arrives */
  if (walking) yawWalk(scamStand, cam[0], cam[1]); else yawChar(scamStand, cam[0], cam[1]);
  yawChar(vicStand, cam[0], cam[1]);
}
/* ---- SHOT E 10.38-15.70: house montage (car / doctor / check), cuts on nouns ---- */
function shotE(t) {
  const H = (v) => HOUSE.localToWorld(v);
  if (t < 12.35) { /* E1: the fixed car, proud owner */
    const car = showCar(scamRed, 0, 0); car.position.copy(H(new THREE.Vector3(-3.4, 0, -6))); car.rotation.y = 0.55; groundVehicle(THREE, car, 0, 'E1');
    scamDriver.group.visible = false;
    standAt(scamStand, 0, 0); scamStand.group.position.copy(H(new THREE.Vector3(-1.2, 0, -7.6)));
    scamStand.group.position.y = -charLegMinY(scamStand);
    poseStand(scamStand); setExpr(scamStand, 'smug'); bothArms(scamStand, -0.3, 0.1, 0.3, 0.1); setLook(scamStand, 0.25, 0.3);
    let cp;
    if (STYLE === 'S3') cp = H(new THREE.Vector3(6.5, 5.6, -14.5));
    else if (STYLE === 'S4') cp = H(new THREE.Vector3(-10.5, 1.5, -6.6));
    else if (STYLE === 'S5') cp = H(new THREE.Vector3(1.8, 1.55, -11.8));
    else if (STYLE === 'S1') cp = H(new THREE.Vector3(2.4, 1.5, -11.6));
    else cp = H(new THREE.Vector3(3.4, 1.6, -13.5));
    const lk = H(new THREE.Vector3(-2.4, 1.0, -6.4));
    applyCam(cp.x, cp.y, cp.z, lk.x, 1.0, lk.z, t, 55);
    yawChar(scamStand, cp.x, cp.z);
  } else if (t < 13.60) { /* E2: hospital bed on the lawn */
    bed.visible = true; bed.position.copy(H(new THREE.Vector3(3.4, 0, -2.5))); bed.rotation.y = -0.5;
    scamStand.group.visible = true;
    const bp = H(new THREE.Vector3(3.4, 0, -2.5));
    scamStand.group.position.set(bp.x, bp.y + 0.86, bp.z); scamStand.group.rotation.set(-1.22, 0.9, 0);
    bandage.visible = true; setExpr(scamStand, '__base');
    bothArms(scamStand, -0.34, 0.05, 0.34, 0.05);
    let cp;
    if (STYLE === 'S3') cp = H(new THREE.Vector3(8.2, 5.0, -9.5));
    else if (STYLE === 'S4') cp = H(new THREE.Vector3(-4.5, 1.5, -7.8));
    else if (STYLE === 'S5') cp = H(new THREE.Vector3(6.1, 1.55, -6.6));
    else cp = H(new THREE.Vector3(6.8, 1.7, -7.6));
    applyCam(cp.x, cp.y, cp.z, bp.x, bp.y + 0.8, bp.z, t, 55);
  } else { /* E3: the fat check */
    standAt(scamStand, 0, 0); scamStand.group.position.copy(H(new THREE.Vector3(0.6, 0, -3.2))); scamStand.group.position.y = -charLegMinY(scamStand);
    poseStand(scamStand); setExpr(scamStand, '__base'); bothArms(scamStand, -0.3, 0.12, 0.42, 0.34); setLook(scamStand, 0.45, 0.5);
    standAt(agentStand, 0, 0); agentStand.group.position.copy(H(new THREE.Vector3(2.6, 0, -3.6))); agentStand.group.position.y = -charLegMinY(agentStand);
    poseStand(agentStand); armTo(agentStand, -1, -0.34, 0.3, 1); armTo(agentStand, 1, 0.3, 0.05, -1); setLook(agentStand, -0.45, -0.5);
    briefcase.visible = true; const hp = new THREE.Vector3(); agentStand.armL.hand.getWorldPosition(hp);
    briefcase.position.copy(hp).add(new THREE.Vector3(0, -0.22, 0.05)); briefcase.rotation.y = 0.6;
    bigCheck.visible = true; const cp2 = H(new THREE.Vector3(1.5, 0, -3.4));
    bigCheck.position.set(cp2.x + 0.55, cp2.y + 1.15, cp2.z + 0.1); bigCheck.rotation.y = 2.6;
    housePile.visible = true;
    let cp;
    if (STYLE === 'S3') cp = H(new THREE.Vector3(3.6, 2.7, -9.6));
    else if (STYLE === 'S4') cp = H(new THREE.Vector3(-5.6, 1.55, -3.6));
    else if (STYLE === 'S5') cp = H(new THREE.Vector3(1.7, 1.6, -6.9));
    else cp = H(new THREE.Vector3(1.6, 1.65, -8.6));
    const lk = H(new THREE.Vector3(1.5, 1.1, -3.4));
    applyCam(cp.x, cp.y, cp.z, lk.x, lk.y, lk.z, t, STYLE === 'S5' ? 52 : 54);
    yawChar(scamStand, cp.x, cp.z); yawChar(agentStand, cp.x, cp.z);
  }
}
/* ---- SHOT F 15.94-18.50: next week, different car ---- */
function shotF(t) {
  const z = track([[15.94, 26], [18.5, -20]])(t);
  showCar(scamBlue, 1.9, z); scamBlue.userData.speed = 18;
  showCar(tailCar, -2.1, track([[15.94, -70], [18.5, 24]])(t)); tailCar.userData.speed = 30; tailCar.rotation.y = Math.PI;
  setExpr(scamDriverB, 'smug');
  if (STYLE === 'S1') {
    const camL = scamBlue.localToWorld(new THREE.Vector3(-0.58, 1.62, 0.75));
    const lookL = scamBlue.localToWorld(new THREE.Vector3(0.4, 1.25, -7));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 56);
  } else if (STYLE === 'S3') { applyCam(1.9 - 8.5, 5.6, z - 3.2, 1.9, 0.8, z, t, 57); }
  else if (STYLE === 'S5') { applyCam(1.9 - 4.6, 1.72, z - 1.9, 1.9, 1.32, z, t, 54); speedLines(z, 18, t); }
  else { if (STYLE === 'S2') speedLines(z, 18, t); applyCam(1.9 - 7.4, 1.65, z - 2.5, 1.9, 0.95, z - 0.5, t, 56); }
  solveDrivers([{char: scamDriverB, wheel: scamBlue.userData.wheel, truck: scamBlue, num: '01'}]);
}
/* ---- SHOT G 18.66-23.88: dusk — he picks them carefully ---- */
function shotG(t) {
  if (t < 19.75) { /* G1 in traffic */
    const z = track([[18.66, 14], [19.75, -6]])(t);
    showCar(scamRed, 1.9, z); scamRed.userData.speed = 17;
    showCar(phoneCar, -2.0, z + 7); phoneCar.userData.speed = 17;
    showCar(kidGreen, 5.6, z - 12); kidGreen.userData.speed = 16;
    if (STYLE === 'S1') { const camL = scamRed.localToWorld(new THREE.Vector3(-0.58, 1.6, 0.72)); const lk = scamRed.localToWorld(new THREE.Vector3(0.35, 1.2, -7)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 56); }
    else if (STYLE === 'S3') applyCam(1.4, 6.6, z - 9.5, 1.9, 0.8, z + 1, t, 57);
    else if (STYLE === 'S4') applyCam(1.9 - 11.2, 1.5, z - 2, 1.9, 0.9, z + 2, t, 56);
    else if (STYLE === 'S5') applyCam(1.9 - 4.3, 1.7, z - 4.4, 1.9, 1.25, z, t, 54);
    else { speedLines(z, 17, t); applyCam(1.4, 1.5, z - 10.5, 1.9, 0.9, z + 1, t, 57); }
    solveDrivers([{char: scamDriver, wheel: scamRed.userData.wheel, truck: scamRed, num: '01'}]);
  } else if (t < 20.75) { /* G2 the phone guy */
    const z = track([[19.75, -6], [20.75, -22]])(t);
    showCar(phoneCar, -0.6, z); phoneCar.userData.speed = 17;
    armTo(phoneDriver, 1, 0.27, 0.63, -1); armTo(phoneDriver, -1, -0.3, 0.08, 1);
    phoneDriver.group.rotation.y = 0.5;
    setLook(phoneDriver, 0.55, 0.6);   /* eyes on the phone, not the road */
    if (STYLE === 'S1') { const camL = phoneCar.localToWorld(new THREE.Vector3(-0.52, 1.58, 0.68)); const lk = phoneCar.localToWorld(new THREE.Vector3(0.35, 1.15, -6)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 56); }
    else if (STYLE === 'S3') applyCam(-0.6 - 4.6, 4.6, z - 4.8, -0.6, 0.9, z, t, 56);
    else if (STYLE === 'S4') applyCam(-0.6 - 8.6, 1.5, z - 1.2, -0.6, 0.95, z, t, 56);
    else if (STYLE === 'S5') applyCam(-0.6 - 3.1, 1.66, z - 2.6, -0.6, 1.3, z, t, 53);
    else applyCam(-0.6 - 5.2, 1.6, z - 5.4, -0.6, 1.0, z, t, 56);
  } else if (t < 22.30) { /* G3 the kid */
    const z = track([[20.75, 2], [22.3, -22]])(t);
    showCar(kidGreen, 1.9, z); kidGreen.userData.speed = 16;
    setLook(kidDriver, 0.1, 0.15);
    if (STYLE === 'S1') { const camL = kidGreen.localToWorld(new THREE.Vector3(-0.52, 1.56, 0.68)); const lk = kidGreen.localToWorld(new THREE.Vector3(0.35, 1.15, -6)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 56); }
    else if (STYLE === 'S3') applyCam(1.9 - 4.8, 4.6, z - 4.2, 1.9, 0.9, z, t, 56);
    else if (STYLE === 'S4') applyCam(1.9 - 8.8, 1.5, z - 1.2, 1.9, 0.95, z, t, 56);
    else if (STYLE === 'S5') applyCam(1.9 - 3.2, 1.64, z - 2.7, 1.9, 1.28, z, t, 53);
    else applyCam(1.9 - 5.6, 1.55, z - 4.6, 1.9, 0.95, z, t, 56);
    solveDrivers([{char: kidDriver, wheel: kidGreen.userData.wheel, truck: kidGreen, num: '01'}]);
  } else { /* G4 the tailgater, too close */
    const z = track([[22.3, 6], [23.88, -12]])(t);
    showCar(scamRed, 1.9, z); scamRed.userData.speed = 15;
    showCar(tailCar, 1.9, z + 5.1); tailCar.userData.speed = 15;
    if (STYLE === 'S1') { const camL = tailCar.localToWorld(new THREE.Vector3(0.44, 1.52, 0.35)); const lk = tailCar.localToWorld(new THREE.Vector3(0.25, 0.95, -13)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 57); }
    else if (STYLE === 'S3') applyCam(1.9 - 5.2, 5.2, z - 5.6, 1.9, 0.8, z + 3.0, t, 57);
    else if (STYLE === 'S4') applyCam(1.9 - 10.6, 1.45, z + 0.6, 1.9, 0.85, z + 2.6, t, 56);
    else if (STYLE === 'S5') applyCam(1.9 - 3.9, 1.5, z - 5.2, 1.9, 1.0, z + 3.2, t, 55);
    else applyCam(1.9 - 4.4, 1.35, z - 6.4, 1.9, 0.8, z + 3.4, t, 58);
    solveDrivers([{char: scamDriver, wheel: scamRed.userData.wheel, truck: scamRed, num: '01'}, {char: tailCar.userData.driver, wheel: tailCar.userData.wheel, truck: tailCar, num: '02'}]);
  }
}
/* ---- SHOT H 24.16-27.68: the buddy blocks beside (boxing-in) ---- */
function shotH(t) {
  const z = track([[24.16, 16], [27.68, -30]])(t);
  showCar(scamRed, 1.9, z - 12); scamRed.userData.speed = 15;
  showCar(kidGreen, 1.9, z); kidGreen.userData.speed = 15;
  const swerve = (t > 26.55 && t < 27.25) ? Math.sin((t - 26.55) / 0.7 * Math.PI) * 0.55 : 0;
  kidGreen.position.x = 1.9 - swerve;
  showCar(buddyCar, -2.0, z + 0.4 - swerve * 0.4); buddyCar.userData.speed = 15;
  if (STYLE === 'S1') {          /* boxed-in, felt from the victim's seat */
    const camL = kidGreen.localToWorld(new THREE.Vector3(-0.58, 1.6, 0.72));
    const lookL = kidGreen.localToWorld(new THREE.Vector3(-1.6, 1.0, -7));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 56);
  } else if (STYLE === 'S3') { applyCam(-8.6, 9.6, z - 8.5, 0.2, 0.4, z - 2, t, 57); }   /* the box reads from above */
  else if (STYLE === 'S4') { applyCam(-13.6, 1.7, z - 1, 0.2, 0.8, z - 1, t, 56); }
  else if (STYLE === 'S5') { const pk = (t > 26.55 && t < 27.25) ? 0.7 : 0; applyCam(1.9 - 4.3 + pk, 1.8, z - 3.6 + pk, 1.9, 1.28, z, t, 54); }
  else applyCam(-7.8, 2.6, z - 9, 0.4, 0.6, z - 2, t, 57);
  solveDrivers([{char: kidDriver, wheel: kidGreen.userData.wheel, truck: kidGreen, num: '01'}, {char: buddyCar.userData.driver, wheel: buddyCar.userData.wheel, truck: buddyCar, num: '02'}]);
}
/* ---- SHOT I 27.68-29.30: money floods in — the dance, full body ---- */
function shotI(t) {
  const G = (v) => GARAGE.localToWorld(v);
  GARAGE.userData.lamp.intensity = 60;
  const nice = showCar(niceLime, 0, 0); nice.position.copy(G(new THREE.Vector3(4.4, 0, 2.6))); nice.rotation.y = -0.5; groundVehicle(THREE, nice, 0, 'I'); niceDriver.group.visible = false;
  standAt(scamStand, 0, 0); const sp = G(new THREE.Vector3(-0.6, 0, -0.6)); scamStand.group.position.set(sp.x, 0, sp.z); scamStand.group.updateWorldMatrix(true, true);
  /* dance: bounce + torso rock + arm waves. The bounce is a real CROUCH —
     knees bend (thigh −0.31k, shin +0.62k) so the leg's vertical reach
     shortens by exactly the group dip 0.72·(1−cos 0.31k): feet stay
     planted on the floor, zero penetration (the money proof gates it). */
  const dp = (t - 27.68) * 7.3;
  poseStand(scamStand);
  const ck = Math.abs(Math.sin(dp)), LP = scamStand.userData.legParts, ca = 0.31 * ck;
  LP[0].th.rotation.z = -ca; LP[1].th.rotation.z = ca;          /* knees out (in-plane crouch) */
  LP[0].shin.rotation.z = ca; LP[1].shin.rotation.z = -ca;      /* shins back to vertical */
  LP[0].foot.rotation.z = LP[1].foot.rotation.z = 0;            /* feet flat */
  scamStand.group.position.y = -charLegMinY(scamStand);         /* measured: feet exactly on the floor */
  scamStand.userData.torsoG.rotation.z = 0.085 * Math.sin(dp);
  scamStand.headG.rotation.z = scamStand.userData.headBaseTilt + 0.05 * Math.sin(dp - 0.8);
  setExpr(scamStand, '__base'); setLook(scamStand, -0.15, -0.2);
  const wob = Math.sin(dp) * 0.3;
  bothArms(scamStand, -0.42 + wob * 0.2, 0.52 + Math.sin(dp) * 0.14, 0.42 - wob * 0.2, 0.52 + Math.cos(dp) * 0.14);
  rainBills.visible = true;
  for (const b of rainBills.children) { const s = b.userData.seed; const y = 4.3 - ((t * s[3] + s[1]) % 4.3); b.position.set(s[0], y, s[2]); b.rotation.set(t * 1.7 + s[4], s[4], t * 1.3); }
  let cp;
  if (STYLE === 'S2') cp = G(new THREE.Vector3(Math.sin(t * 0.9) * 3.4 - 0.4, 1.7, -6.9));         /* orbiting push */
  else if (STYLE === 'S3') cp = G(new THREE.Vector3(-0.4, lerp(4.6, 2.3, clamp01((t - 27.68) / 1.62)), -7.4));
  else if (STYLE === 'S5') cp = G(new THREE.Vector3(-0.5, 1.55, -4.7));                            /* dance full-frame */
  else if (STYLE === 'S1') cp = G(new THREE.Vector3(-0.4, 1.62, -6.3));
  else cp = G(new THREE.Vector3(-0.4, 1.75, -7.6));
  const lk = G(new THREE.Vector3(-0.4, 1.15, 0.5));
  applyCam(cp.x, cp.y, cp.z, lk.x, lk.y, lk.z, t, STYLE === 'S5' ? 52 : 55);
  yawChar(scamStand, cp.x, cp.z);
}
/* ---- SHOT J 29.30-31.76: a nicer car, just to crash it too (IMPACT 31.0) ---- */
let jSwapped = false;
function shotJ(t) {
  if (t < 31.0 && jSwapped) { jSwapped = false; niceLimeW.visible = false; niceLimeW.remove(niceDriver.group); niceLime.add(niceDriver.group); niceDriver.group.position.copy(niceLime.userData.driverSeat); }
  scenePileJ.visible = true;
  const zN = track([[29.3, 2], [31.0, -6.2], [31.76, -6.9]])(t);
  const gap = track([[29.3, 10], [31.0, 4.9], [31.76, 5.3]])(t);
  if (t >= 31.0 && !jSwapped) { jSwapped = true; niceLimeW.position.copy(niceLime.position); niceLimeW.rotation.copy(niceLime.rotation); niceLimeW.visible = true; niceLime.visible = false; niceDriver.group.parent?.remove(niceDriver.group); niceLimeW.add(niceDriver.group); niceDriver.group.position.copy(niceLimeW.userData.driverSeat); }
  const active = t < 31.0 ? niceLime : niceLimeW;
  if (t < 31.0) { showCar(niceLime, 1.9, zN); showCar(vanWhite, 1.9, zN + gap); }
  else { niceLimeW.visible = true; niceLimeW.position.set(1.9, niceLimeW.position.y, zN); showCar(vanWhite, 1.9, zN + gap); }
  brakeLights(niceLime, t > 30.4 && t < 31.0); brakeLights(niceLimeW, t >= 31.0);
  pressPedal(niceLime, 0); /* lime has no pedal prop; no-op guard */
  fireBurst(burst3, 1.9, 0.5, zN + 2.4, t, 31.0);
  if (STYLE === 'S1') {          /* the second crash, felt from inside */
    const camL = active.localToWorld(new THREE.Vector3(-0.58, 1.6, 0.72));
    const lookL = active.localToWorld(new THREE.Vector3(0.35, 1.1, -8));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 56);
  } else if (STYLE === 'S3') applyCam(-6.5, 6.2, zN - 7.5, 2.0, 0.6, zN + 1, t, 57);
  else if (STYLE === 'S4') applyCam(-12.6, 1.5, zN - 0.5, 1.9, 0.8, zN + 1, t, 56);
  else if (STYLE === 'S5') applyCam(1.9 - 4.4, 1.72, zN - 2.3, 1.9, 1.25, zN, t, 54);
  else { speedLines(zN, 14, t); applyCam(-4.6, 1.15, zN - 8.5, 2.2, 0.7, zN + 1.5, t, 57); }
  if (t < 31.0) solveDrivers([{char: niceDriver, wheel: niceLime.userData.wheel, truck: niceLime, num: '01'}]);
}
/* ---- SHOT K 31.96-36.68: the insurance company calls ---- */
function shotK(t) {
  const O = (v) => OFFICE.localToWorld(v);
  agentSeated.group.visible = true;
  const ringing = t < 34.36;
  if (ringing) { armTo(agentSeated, 1, 0.3, 0.02, -1); setExpr(agentSeated, '__base'); }
  else { armTo(agentSeated, 1, 0.27, 0.63, -1); setExpr(agentSeated, t > 34.8 ? 'determined' : '__base'); }
  armTo(agentSeated, -1, -0.3, 0.05, 1);
  setLook(agentSeated, 0.05, 0.1);
  const k = clamp01((t - 31.96) / 4.72);
  let cp, fov = 54;
  if (STYLE === 'S3') cp = O(new THREE.Vector3(lerp(2.6, 0.7, easeInOut(k)), lerp(3.6, 1.72, easeInOut(k)), lerp(-4.4, -2.5, easeInOut(k))));
  else if (STYLE === 'S5' && t >= 34.36) { cp = O(new THREE.Vector3(0.55, 1.85, -0.85)); fov = 50; }   /* internal cut to the face + the sign */
  else cp = O(new THREE.Vector3(lerp(1.3, 0.7, k), 1.72, lerp(-3.4, -2.5, k)));
  const lk = O(new THREE.Vector3(0, 1.78, 2.3));
  applyCam(cp.x, cp.y, cp.z, lk.x, lk.y, lk.z, t, fov);
  agentSeated.group.rotation.y = Math.atan2(cp.x - O(new THREE.Vector3(0, 0, 2.35)).x, cp.z - O(new THREE.Vector3(0, 0, 2.35)).z);
}
/* ---- SHOT L 36.86-38.56: "really weak neck" ---- */
function shotL(t) {
  const G = (v) => GARAGE.localToWorld(v);
  GARAGE.userData.lamp.intensity = 60;
  standAt(scamStand, 0, 0); const sp = G(new THREE.Vector3(-1.4, 0, 0.6)); scamStand.group.position.set(sp.x, 0, sp.z); scamStand.group.updateWorldMatrix(true, true);
  scamStand.group.position.y = -charLegMinY(scamStand);
  poseStand(scamStand);
  scamPhone.visible = true;
  armTo(scamStand, 1, 0.27, 0.64, -1);   /* phone to ear */
  if (t > 37.65) {                        /* the shrug + neck rub */
    if (STYLE === 'S5') { armTo(scamStand, -1, -0.34, 0.46, 1); setPosture(scamStand, -0.05, 0.3); }
    else armTo(scamStand, -1, -0.11, 0.60, 1);
    setExpr(scamStand, 'smug');
  } else { armTo(scamStand, -1, 0.34, 0.02, 1); setExpr(scamStand, '__base'); setPosture(scamStand, 0, 0); }
  setLook(scamStand, -0.1, -0.15);
  let cp;
  if (STYLE === 'S3') cp = G(new THREE.Vector3(-3.6, 3.3, -5.4));
  else if (STYLE === 'S4') cp = G(new THREE.Vector3(-6.4, 1.55, -3.2));
  else if (STYLE === 'S5') cp = G(new THREE.Vector3(-2.95, 1.62, -3.7));
  else if (STYLE === 'S1') cp = G(new THREE.Vector3(-3.0, 1.6, -4.0));
  else cp = G(new THREE.Vector3(-3.6, 1.65, -4.6));
  const lk = G(new THREE.Vector3(-1.4, 1.2, 0.6));
  applyCam(cp.x, cp.y, cp.z, lk.x, lk.y, lk.z, t, STYLE === 'S5' ? 52 : 55);
  yawChar(scamStand, cp.x, cp.z);
}
/* ---- SHOT M 38.84-43.26: his word against the guy who hit him ---- */
function shotM(t) {
  const G = (v) => GARAGE.localToWorld(v);
  GARAGE.userData.lamp.intensity = 60;
  const wreck = showCar(niceLimeW, 0, 0); wreck.position.copy(G(new THREE.Vector3(4.3, 0, 3.1))); wreck.rotation.y = -0.45; groundVehicle(THREE, wreck, 0, 'M'); niceDriver.group.visible = false;
  standAt(scamStand, 0, 0); const sp = G(new THREE.Vector3(-1.7, 0, 0.4)); scamStand.group.position.set(sp.x, 0, sp.z); scamStand.group.updateWorldMatrix(true, true);
  scamStand.group.position.y = -charLegMinY(scamStand);
  poseStand(scamStand);
  setExpr(scamStand, 'worried');
  const plead = STYLE === 'S5' ? 0.05 * Math.sin(t * 2.6) : 0;   /* supplication bob */
  bothArms(scamStand, -0.31, 0.24 + plead, 0.31, 0.24 - plead);
  setLook(scamStand, 0.5, 0.55);   /* pleading up at the trooper */
  standAt(trooperStand, 0, 0); const tp = G(new THREE.Vector3(1.9, 0, 0.7)); trooperStand.group.position.set(tp.x, 0, tp.z); trooperStand.group.updateWorldMatrix(true, true);
  trooperStand.group.position.y = -charLegMinY(trooperStand);
  poseStand(trooperStand);
  armTo(trooperStand, -1, -0.06, 0.16, 1); armTo(trooperStand, 1, 0.14, 0.2, -1);
  setLook(trooperStand, -0.5, -0.55);
  const k = clamp01((t - 38.84) / 4.42);
  let cp;
  if (STYLE === 'S1') cp = G(new THREE.Vector3(1.15, 1.86, -2.3));          /* over the trooper's shoulder */
  else if (STYLE === 'S3') cp = G(new THREE.Vector3(0.2, lerp(5.6, 2.3, easeInOut(k)), -7.6));
  else if (STYLE === 'S4') cp = G(new THREE.Vector3(-6.6, 1.6, -5.4));
  else if (STYLE === 'S5') cp = G(new THREE.Vector3(0.1, 1.66, -5.7));
  else cp = G(new THREE.Vector3(lerp(0.2, 0.1, k), 1.7, lerp(-7.4, -6.4, k)));
  const lk = G(new THREE.Vector3(0.1, 1.1, 0.8));
  applyCam(cp.x, cp.y, cp.z, lk.x, lk.y, lk.z, t, STYLE === 'S5' ? 52 : 55);
  yawChar(scamStand, cp.x, cp.z); yawChar(trooperStand, cp.x, cp.z);
}
/* ---- SHOT N 43.52-46.66: one rainy morning ---- */
function shotN(t) {
  const qz = track([[43.52, 26], [46.66, -8]])(t);
  showCar(quietOld, 1.9, qz); quietOld.userData.speed = 11;
  showCar(scamRed, 1.9, qz - 9.5); scamRed.userData.speed = 11;
  brakeLights(scamRed, t > 46.15);
  wiper.rotation.z = Math.sin(t * 2.4) * 0.55;
  updateRain(t, 1.9, qz - 6);
  if (STYLE === 'S1') {
    quietDriver.group.visible = false;
    const camL = quietOld.localToWorld(new THREE.Vector3(0.44, 1.72, 0.30));
    const lookL = quietOld.localToWorld(new THREE.Vector3(0.28, 1.0, -16));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 58);
    return;
  }
  if (STYLE === 'S2') applyCam(1.9 - 3.4, 2.0, qz + 8.6, 1.9, 0.9, qz - 6, t, 57);
  else if (STYLE === 'S3') applyCam(1.9 - 5.5, 7.6, qz + 7.5, 1.9, 0.6, qz - 8, t, 57);
  else if (STYLE === 'S4') applyCam(-12.9, 1.6, qz - 1, 1.9, 0.85, qz - 1, t, 56);
  else applyCam(1.9 - 3.9, 1.72, qz - 4.6, 1.9, 1.32, qz, t, 54);
  solveDrivers([{char: quietDriver, wheel: quietOld.userData.wheel, truck: quietOld, num: '01'}]);
}
/* ---- SHOT O 46.94-49.72: brake-slam 2 (IMPACT 48.05) + the exit, in rain ---- */
function shotO(t) {
  const sz = track([[46.94, -14], [48.05, -21.5], [49.72, -22.6]])(t);
  const gap = track([[46.94, 9.0], [48.05, 4.64], [48.2, 4.85], [49.72, 4.95]])(t);
  showCar(scamRed, 1.9, sz); showCar(quietOld, 1.9, sz + gap);
  scamRed.userData.speed = t < 48.05 ? 10 : 0; quietOld.userData.speed = t < 48.05 ? 10 : 0;
  brakeLights(scamRed, t >= 47.45);
  pressPedal(scamRed, clamp01((t - 47.4) / 0.12));
  const kick = t >= 48.05 ? Math.exp(-(t - 48.05) * 7) : 0;
  scamRed.rotation.x = -0.016 * kick; quietOld.rotation.x = 0.02 * kick;
  burst2.material.color.setHex(0xbcccd4);
  fireBurst(burst2, 1.9, 0.4, sz + 2.35, t, 48.05);
  updateRain(t, 1.9, sz);
  if (t >= 48.35) {
    const ex = STYLE === 'S4' ? lerp(3.4, 0.2, easeOut(clamp01((t - 48.35) / 0.8))) : lerp(2.4, 0.5, easeOut(clamp01((t - 48.35) / 0.7)));
    standAt(scamStand, ex, sz - 1.2);
    walkDrive(scamStand, {limp: 0.7, busyR: true});
    setExpr(scamStand, 'pain'); clutchNeck(scamStand, STYLE === 'S5' ? 1.3 : 1);
    setLook(scamStand, 0.4, 0.45);
  }
  if (STYLE === 'S1') {
    quietDriver.group.visible = false;
    const camL = quietOld.localToWorld(new THREE.Vector3(0.44, 1.72, 0.30));
    const lookL = quietOld.localToWorld(new THREE.Vector3(0.26, 1.0, -14));
    applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, 57);
    if (scamStand.group.visible) { if (t < 49.1) yawWalk(scamStand, camL.x, camL.z); else yawChar(scamStand, camL.x, camL.z); }
    return;
  }
  if (STYLE === 'S3') applyCam(-7.5, 6.6, sz - 7.5, 1.9, 0.7, sz + 1, t, 56);
  else if (STYLE === 'S4') applyCam(-13.3, 1.6, sz + 0.5, 1.9, 0.85, sz + 0.5, t, 56);
  else if (STYLE === 'S5') {
    if (t < 48.35) { const camL = scamRed.localToWorld(new THREE.Vector3(-0.9, 1.78, 0.6)); const lk = scamRed.localToWorld(new THREE.Vector3(0.44, 1.66, -0.05)); applyCam(camL.x, camL.y, camL.z, lk.x, lk.y, lk.z, t, 51); }
    else applyCam(0.5 - 2.3, 1.68, sz - 3.4, 0.5, 1.3, sz - 1.2, t, 52);
  }
  else applyCam(-5.6, 1.8, sz - 6.5, 1.9, 0.85, sz + 1.5, t, 56);
  solveDrivers([{char: quietDriver, wheel: quietOld.userData.wheel, truck: quietOld, num: '01'}]);
  if (scamStand.group.visible) { if (t < 49.1) yawWalk(scamStand, camera.position.x, camera.position.z); else yawChar(scamStand, camera.position.x, camera.position.z); }
}
/* ---- SHOT P 49.90-52.52: the quiet guy doesn't yell, doesn't get out ---- */
function shotP(t) {
  const sz = -22.6, qz = sz + 4.95;
  showCar(scamRed, 1.9, sz); showCar(quietOld, 1.9, qz);
  updateRain(t, 1.9, qz);
  wiper.rotation.z = Math.sin(t * 2.4) * 0.55;
  const vCam = quietOld.localToWorld(new THREE.Vector3(2.6, 1.8, -3.2)), vLook = quietOld.localToWorld(new THREE.Vector3(0.4, 1.05, -0.2));
  solveWithCam([{char: quietDriver, wheel: quietOld.userData.wheel, truck: quietOld, num: '01'}], vCam, vLook);
  standAt(scamStand, 3.45, qz - 0.5); poseStand(scamStand); setExpr(scamStand, 'pain'); clutchNeck(scamStand, 1);
  scamStand.group.position.y += Math.sin(t * 9.0) * 0.008;
  setLook(scamStand, -0.5, -0.55); setLook(quietDriver, 0.02, 0.05);   /* deadpan: he barely looks */
  const k = clamp01((t - 49.90) / 2.62);
  let camL, lookL, fov = 55;
  if (STYLE === 'S3') { camL = quietOld.localToWorld(new THREE.Vector3(lerp(-1.5, -0.55, easeInOut(k)), lerp(2.7, 1.58, easeInOut(k)), lerp(3.9, 0.62, easeInOut(k)))); lookL = quietOld.localToWorld(new THREE.Vector3(0.5, 1.3, -0.4)); }
  else if (STYLE === 'S4') { camL = quietOld.localToWorld(new THREE.Vector3(-7.6, 1.5, -0.4)); lookL = quietOld.localToWorld(new THREE.Vector3(0.45, 1.25, -0.3)); }
  else if (STYLE === 'S5') { camL = quietOld.localToWorld(new THREE.Vector3(-2.05, 1.68, 0.75)); lookL = quietOld.localToWorld(new THREE.Vector3(0.44, 1.48, -0.1)); fov = 50; }
  else { camL = quietOld.localToWorld(new THREE.Vector3(-0.55, 1.58, 0.62)); lookL = quietOld.localToWorld(new THREE.Vector3(0.5, 1.3, -0.4)); }
  applyCam(camL.x, camL.y, camL.z, lookL.x, lookL.y, lookL.z, t, fov);
  yawChar(scamStand, camL.x, camL.z);
}
/* ---- SHOT Q 52.66-54.98: he just points at a little box (point is SOLVED) ---- */
function shotQ(t) {
  const sz = -22.6, qz = sz + 4.95;
  showCar(scamRed, 1.9, sz); showCar(quietOld, 1.9, qz);
  updateRain(t, 1.9, qz);
  const k = clamp01((t - 52.66) / 2.32);
  let camL, fov = 55;
  if (STYLE === 'S3') camL = quietOld.localToWorld(new THREE.Vector3(lerp(2.6, 1.95, easeInOut(k)), lerp(3.1, 1.82, easeInOut(k)), lerp(4.6, 3.05, easeInOut(k))));
  else if (STYLE === 'S4') camL = quietOld.localToWorld(new THREE.Vector3(1.3, 2.2, -3.6));
  else if (STYLE === 'S5') { camL = quietOld.localToWorld(new THREE.Vector3(lerp(2.30, 2.00, k), lerp(1.86, 1.76, k), lerp(3.00, 2.60, k))); fov = 50; }
  else camL = quietOld.localToWorld(new THREE.Vector3(lerp(2.20, 1.95, k), lerp(1.90, 1.82, k), lerp(3.40, 3.05, k)));
  const dcW = new THREE.Vector3(); dashcam.getWorldPosition(dcW);
  const qHead = quietOld.localToWorld(new THREE.Vector3(0.44, 1.80, -0.05));
  const lt = qHead.clone().lerp(dcW, 0.10 + easeInOut(k) * 0.45);
  solveWithCam([{char: quietDriver, wheel: quietOld.userData.wheel, truck: quietOld, num: '01'}], camL, lt);
  if (t >= 52.8) {
    /* the point, solved from THIS style's camera: intersect the camera's
       ray to the dashcam with quiet's plane, fist on it, reach-clamped */
    const grp = quietDriver.group; grp.updateWorldMatrix(true, true);
    const wp = new THREE.Vector3(); grp.getWorldPosition(wp);
    const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(grp.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const dir = dcW.clone().sub(camL), den = dir.dot(nrm);
    let P = dcW.clone();
    if (Math.abs(den) > 1e-6) { const tt = wp.clone().sub(camL).dot(nrm) / den; P = camL.clone().add(dir.multiplyScalar(tt)); }
    const lp = quietDriver.inner.worldToLocal(P.clone());
    let dx = lp.x - SK.SX, dy = lp.y - SK.SY; const dd = Math.hypot(dx, dy);
    if (dd > 0.40) { lp.x = SK.SX + dx / dd * 0.40; lp.y = SK.SY + dy / dd * 0.40; }
    l1SolveArm(quietDriver.armR, 1, lp.x, lp.y, -1);
    grp.updateWorldMatrix(true, true);
  }
  standAt(scamStand, 3.3, qz - 2.6); poseStand(scamStand); setExpr(scamStand, t >= 54.15 ? 'shock' : 'smug');
  armTo(scamStand, 1, 0.34, 0.02, -1); armTo(scamStand, -1, -0.34, 0.02, 1);
  setLook(scamStand, -0.55, -0.6); setLook(quietDriver, 0.3, 0.35);
  applyCam(camL.x, camL.y, camL.z, lt.x, lt.y, lt.z, t, fov);
  yawChar(scamStand, camL.x, camL.z);
}
/* ---- SHOT R 54.98-59.80: dashcam reveal — it filmed an empty road ---- */
function shotR(t) {
  const qz = track([[54.98, 8], [59.8, -38]])(t);
  const gap = track([[54.98, 9.0], [57.86, 8.2], [59.8, 10.5]])(t);
  showCar(quietOld, 1.9, qz); showCar(scamRed, 1.9, qz - gap);
  quietOld.userData.speed = 9; scamRed.userData.speed = t < 57.8 ? 9 : 4;
  quietDriver.group.visible = false; scamDriver.group.visible = false;
  brakeLights(scamRed, t >= 57.8);
  pressPedal(scamRed, clamp01((t - 57.75) / 0.12));
  wiper.rotation.z = Math.sin(t * 2.4) * 0.55;
  updateRain(t, 1.9, qz - 5);
  const camW = new THREE.Vector3(); dashcam.getWorldPosition(camW);
  const lookW = quietOld.localToWorld(new THREE.Vector3(0.25, 0.72, -30));
  applyCam(camW.x, camW.y, camW.z, lookW.x, lookW.y, lookW.z, t, STYLE === 'S5' ? lerp(74, 67, clamp01((t - 54.98) / 4.82)) : 74);
}
/* ---- SHOT S 60.04-62.30: and that's how the dashcam was invented ---- */
function shotS(t) {
  const qz = -17.65;
  showCar(quietOld, 1.9, qz); showCar(scamRed, 1.9, qz - 10.5);
  scamDriver.group.visible = false;
  updateRain(t, 1.9, qz);
  const vCam = quietOld.localToWorld(new THREE.Vector3(2.6, 1.8, -3.2)), vLook = quietOld.localToWorld(new THREE.Vector3(0.4, 1.05, -0.2));
  solveWithCam([{char: quietDriver, wheel: quietOld.userData.wheel, truck: quietOld, num: '01'}], vCam, vLook);
  setLook(quietDriver, 0.02, 0.05);
  dashcam.userData.led.color.setRGB(0.65 + 0.35 * Math.sin(t * 4.2), 0.06, 0.04);
  const k = clamp01((t - 60.04) / 2.26);
  let camL, fov = 52;
  if (STYLE === 'S3') camL = quietOld.localToWorld(new THREE.Vector3(lerp(-0.25, 0.32, k), lerp(1.34, 2.15, k), lerp(1.15, 1.95, k)));
  else if (STYLE === 'S4') camL = quietOld.localToWorld(new THREE.Vector3(-2.7, 1.46, -1.55));
  else camL = quietOld.localToWorld(new THREE.Vector3(lerp(-0.25, 0.02, k), lerp(1.34, 1.3, k), lerp(1.15, 0.72, k)));
  if (STYLE === 'S5') fov = lerp(52, 46, k);
  const dcW = new THREE.Vector3(); dashcam.getWorldPosition(dcW);
  const lt = quietOld.localToWorld(new THREE.Vector3(0.44, 1.5, 0.1)).lerp(dcW, 0.45 + 0.3 * k);
  applyCam(camL.x, camL.y, camL.z, lt.x, lt.y, lt.z, t, fov);
}
/* S5 in-scene speed ramps: piecewise time warp, identity at every shot
   boundary AND at the synced impact/stomp instants (the voice never
   drifts) — approach runs fast, the impact itself breathes in slow-mo,
   then a catch-up stretch pays the time back inside the same shot. */
function warpS5(t) {
  if (t < 1.55) return track([[0, 0], [0.45, 0.55], [0.76, 0.76], [1.55, 1.55]])(t);
  if (t < 4.38) return track([[1.55, 1.55], [2.55, 2.72], [2.95, 2.95], [3.60, 3.75], [4.38, 4.38]])(t);
  if (t >= 46.94 && t < 49.72) return track([[46.94, 46.94], [47.60, 47.78], [48.05, 48.05], [48.70, 48.85], [49.72, 49.72]])(t);
  return t;
}

const SHOTS = [
  [0.00, 1.55, shotA], [1.55, 4.38, shotB], [4.64, 6.90, shotC], [6.90, 10.12, shotD],
  [10.38, 15.70, shotE], [15.94, 18.50, shotF], [18.66, 23.88, shotG], [24.16, 27.68, shotH],
  [27.68, 29.30, shotI], [29.30, 31.76, shotJ], [31.96, 36.68, shotK], [36.86, 38.56, shotL],
  [38.84, 43.26, shotM], [43.52, 46.66, shotN], [46.94, 49.72, shotO], [49.90, 52.52, shotP],
  [52.66, 54.98, shotQ], [54.98, 59.80, shotR], [60.04, 62.31, shotS],
];
function gradeAt(t) {
  if (t < 18.66) return 'day'; if (t < 27.68) return 'dusk'; if (t < 31.96) return 'night';
  if (t < 36.86) return 'office'; if (t < 38.84) return 'home'; if (t < 43.52) return 'night'; return 'rain';
}
function poseScene(t) {
  hideAll();
  applyGrade(gradeAt(t));
  fenceG.visible = (STYLE === 'S4');
  if (t < 43.52) GARAGE.userData.lamp.intensity = 0;
  for (const c of ALL_CARS) { c.userData.speed = c.userData.speed || 0; }
  const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1];
  s[2](STYLE === 'S5' ? warpS5(t) : t);   /* S5 ramps live in the scene; warp is identity at shot + impact boundaries */
  for (const c of ALL_CARS) if (c.visible) spinWheels(c, 1 / FPS);
  /* suspension (kit rule 3, pose-time): shots pitch/roll cars for impact
     and braking; a rigid pitch would drive one axle into the road and
     float the other by ~1 cm. Re-ground every visible car's wheels on
     their measured boxes after the pose, exactly as Jolt suspension
     keeps the contact patch planted while the body moves. */
  for (const c of ALL_CARS) if (c.visible) groundVehicle(THREE, c, 0, 'pose', true);
  scene.updateMatrixWorld(true);
}
/* ---------- tracking export (real subject positions, per frame) ---------- */
window.__TRACK = [];
function projBox(obj) {
  const b = new THREE.Box3().setFromObject(obj); if (b.isEmpty()) return null;
  const pts = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera));
  const xs = pts.map(p => (p.x * 0.5 + 0.5)), ys = pts.map(p => (0.5 - p.y * 0.5));
  return {x: +((Math.min(...xs) + Math.max(...xs)) / 2).toFixed(4), y: +((Math.min(...ys) + Math.max(...ys)) / 2).toFixed(4), w: +(Math.max(...xs) - Math.min(...xs)).toFixed(4), h: +(Math.max(...ys) - Math.min(...ys)).toFixed(4)};
}
function heroAt(t) {
  if (t < 1.55) return [scamRed, scamDriver];
  if (t < 4.38) return [scamRed, scamDriver];
  if (t < 10.12) return [scamRed, scamStand];
  if (t < 15.70) return [null, scamStand];
  if (t < 18.50) return [scamBlue, scamDriverB];
  if (t < 19.75) return [scamRed, scamDriver];
  if (t < 20.75) return [phoneCar, phoneDriver];
  if (t < 23.88) return [kidGreen, kidDriver];
  if (t < 27.68) return [kidGreen, kidDriver];
  if (t < 29.30) return [null, scamStand];
  if (t < 31.76) return [t < 31.0 ? niceLime : niceLimeW, niceDriver];
  if (t < 36.68) return [null, agentSeated];
  if (t < 43.26) return [null, scamStand];
  if (t < 49.72) return [scamRed, scamDriver];
  if (t < 59.80) return [quietOld, quietDriver];
  return [quietOld, quietDriver];
}
function computeTrack(f, t) {
  const [car, chr] = heroAt(t);
  const rec = {f, t: +t.toFixed(3), hero: car && car.visible ? projBox(car) : null, head: chr && chr.group.visible ? projBox(chr.headG) : null};
  window.__TRACK[f] = rec; return rec;
}
window.trackFrame = (f) => { const t = f / FPS; poseScene(t); return computeTrack(f, t); };
window.renderFrame = (f) => { const t = f / FPS; poseScene(t); computeTrack(f, t); renderer.render(scene, camera); };
window.__TRACKJSON = () => JSON.stringify(window.__TRACK.filter(Boolean));
/* WALK CHECK (diagnostic): sample the shot-D limp walk at 30 Hz and report
   phase + thigh angles + foot world positions — limbs must alternate and
   the stance foot must hold still against the ground while planted. */
window.__walkCheck = () => {
  const rows = [];
  poseScene(6.94);
  for (let f = 209; f <= 302; f++) {
    const t = f / 30;
    poseScene(t);
    const c = scamStand, u = c.userData, lp = l1Parts(c);
    c.group.updateWorldMatrix(true, true);
    const fL = new THREE.Vector3(), fR = new THREE.Vector3();
    lp.footL.getWorldPosition(fL); lp.footR.getWorldPosition(fR);
    const gp = new THREE.Vector3(); c.group.getWorldPosition(gp);
    rows.push({t: +t.toFixed(3), phase: +(u.walkPhase || 0).toFixed(3),
      thL: +u.legParts[0].th.rotation.z.toFixed(3), thR: +u.legParts[1].th.rotation.z.toFixed(3),
      footL: [+fL.x.toFixed(3), +fL.y.toFixed(3), +fL.z.toFixed(3)],
      footR: [+fR.x.toFixed(3), +fR.y.toFixed(3), +fR.z.toFixed(3)],
      hip: [+gp.x.toFixed(3), +gp.z.toFixed(3)]});
  }
  return rows;
};

window.__diagLegLocal = (posed) => {
  if (posed) poseScene(28.50);
  const c = scamStand; c.group.updateWorldMatrix(true, true);
  const th = c.hips.children[0], mesh = th.children[0], shin = th.children[1];
  const f = (v) => +v.toFixed(4);
  return JSON.stringify({hipsY: f(c.hips.position.y), thPosY: f(th.position.y), thRotZ: f(th.rotation.z), meshPosY: f(mesh.position.y), meshScaleY: f(mesh.scale.y), shinPosY: f(shin.position.y), groupY: f(c.group.position.y)});
};
window.__diagBuild = () => {
  const c = scamStand; c.group.updateWorldMatrix(true, true);
  const p = l1Parts(c);
  const fb = new THREE.Box3().setFromObject(p.footL, true);
  const tb = new THREE.Box3().setFromObject(c.hips.children[0].children[0], true);
  return JSON.stringify({groupY: c.group.position.y, legMin: +charLegMinY(c).toFixed(4), footMin: +fb.min.y.toFixed(4), thighMin: +tb.min.y.toFixed(4), thighH: +(tb.max.y - tb.min.y).toFixed(3), footH: +(fb.max.y - fb.min.y).toFixed(3)});
};
window.__diagLeg = () => {
  poseScene(28.50);
  const c = scamStand; c.group.updateWorldMatrix(true, true);
  const out = [];
  c.hips.children[0].traverse(o => { const b = new THREE.Box3().setFromObject(o, true); out.push(`${o.type}:${o.name || '-'} minY=${b.min.y.toFixed(3)}`); });
  return out.join(' | ') + ' || groupY=' + c.group.position.y.toFixed(3) + ' hipsY=' + c.hips.position.y.toFixed(3) + ' innerScale=' + c.S;
};
window.__diagI = () => {
  poseScene(28.50);
  const c = scamStand; c.group.updateWorldMatrix(true, true);
  const b = new THREE.Box3().setFromObject(l1Parts(c).footL, true);
  const g = GARAGE.localToWorld(new THREE.Vector3(0, 0.02, 0));
  return JSON.stringify({groupY: +c.group.position.y.toFixed(4), footMinY: +b.min.y.toFixed(4), garageFloorY: +g.y.toFixed(4), garagePosY: GARAGE.position.y, thL: +c.userData.legParts[0].th.rotation.z.toFixed(3), shinL: +c.userData.legParts[0].shin.rotation.z.toFixed(3), legMinNow: +charLegMinY(c).toFixed(4)});
};

/* ================= proofs + audit gates ================= */
function satLog() {
  const c2 = document.createElement('canvas'); c2.width = 135; c2.height = 240;
  const g2 = c2.getContext('2d'); g2.drawImage(renderer.domElement, 0, 0, 135, 240);
  const d = g2.getImageData(0, 0, 135, 240).data;
  let sat = 0, n = 0, white = 0, tot = 0;
  for (let i = 0; i < d.length; i += 16) { const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); sat += mx === 0 ? 0 : (mx - mn) / mx; n++; }
  for (let i = 0; i < d.length; i += 4) { tot++; if (d[i] >= 250 && d[i + 1] >= 250 && d[i + 2] >= 250) white++; }
  console.log('SATURATION_MEAN ' + (sat / n).toFixed(3)); console.log('WHITE_CLIP_PCT ' + (100 * white / tot).toFixed(2));
}
function tyrePens(car, roadY = 0) {
  return (car.userData.wheels || []).map((w, i) => ({name: `${car === scamRed ? 'scam' : 'car'}/tyre${i}-road`, contact: true, measure: () => surfacePair(worldBox(THREE, w.mesh), roadY)}));
}
function seatPens(car, chr, label) {
  const cushL = car.userData.seatCushionTop ?? 0.656;
  const p = l1Parts(chr);
  return [
    /* pelvis measured in the CAR's own frame (localBoxOf): seat and driver
       are one rigid system under the outer group, so this is pitch/yaw
       invariant. The old world-Y measure compared against a flat world
       cushion height and invented 1.6-5.2 mm of phantom penetration
       whenever a shot pitched the car (impact kick). */
    {name: `${label}/pelvis-cushion`, contact: true, measure: () => { const pb = localBoxOf(THREE, car, p.torso); return {overlap: Math.max(0, cushL - pb.min.y), gap: Math.max(0, pb.min.y - cushL), note: `carLocal cushionTop=${cushL.toFixed(4)} pelvisBottom=${pb.min.y.toFixed(4)}`}; }},
    {name: `${label}/fistL-wheelRim`, grip: true, screenGrip: true, contact: true, measure: () => { const g = rimGrip(THREE, chr.armL.hand, car.userData.wheel, 0.40, 0.05, 0.048 * chr.S); const hp = new THREE.Vector3(); chr.armL.hand.getWorldPosition(hp); const rp = [68, 112].map(dg => { const a = dg * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * 0.40, Math.sin(a) * 0.40, 0).applyMatrix4(car.userData.wheel.matrixWorld); }); return {overlap: Math.max(0, g.wrap - 0.048 * chr.S), gap: g.gap, screenPx: Math.min(...rp.map(r => screenDistPx(THREE, camera, hp, r))), note: `rimDist=${g.d.toFixed(4)} wrap=${g.wrap.toFixed(4)}`}; }},
    {name: `${label}/fistR-wheelRim`, grip: true, screenGrip: true, contact: true, measure: () => { const g = rimGrip(THREE, chr.armR.hand, car.userData.wheel, 0.40, 0.05, 0.048 * chr.S); const hp = new THREE.Vector3(); chr.armR.hand.getWorldPosition(hp); const rp = [68, 112].map(dg => { const a = dg * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * 0.40, Math.sin(a) * 0.40, 0).applyMatrix4(car.userData.wheel.matrixWorld); }); return {overlap: Math.max(0, g.wrap - 0.048 * chr.S), gap: g.gap, screenPx: Math.min(...rp.map(r => screenDistPx(THREE, camera, hp, r))), note: `rimDist=${g.d.toFixed(4)} wrap=${g.wrap.toFixed(4)}`}; }},
  ];
}
function proofMode() {
  let t, cfg;
  if (PROOF === 'hook') {
    t = 3.10; poseScene(t);
    const pS = l1Parts(scamDriver), pV = l1Parts(vicDriver);
    const nosePair = {name: 'vicNose-scamRear', contact: false, measure: () => boxPair(worldBox(THREE, vicWhite), worldBox(THREE, scamRed))};
    if (STYLE === 'S1') {   /* inside the victim's car: his driver IS the camera (hidden by design) */
      cfg = {shot: 'HOOK-S1', labels: new Map([[scamRed, 'scamCar'], [vicWhite, 'vicCar']]),
        pen: [...tyrePens(scamRed), ...tyrePens(vicWhite), ...seatPens(scamRed, scamDriver, 'scam'), nosePair],
        vis: [{name: 'scam/head', meshes: [pS.head], allowed: [scamDriver.group]},
          {name: 'scamCar/body', meshes: [scamRed], allowed: [scamRed, scamDriver.group]}, {name: 'vicCar/body', meshes: [vicWhite], allowed: [vicWhite, vicDriver.group]}],
        size: [{name: 'scamCar/width', getBox: () => worldBox(THREE, scamRed), wBand: [60, 175]}, {name: 'scam/headWidth', getBox: () => paintedBox(THREE, pS.headG), wBand: [3, 30]}]};
    } else {
      cfg = {shot: 'HOOK-' + STYLE, labels: new Map([[scamRed, 'scamCar'], [vicWhite, 'vicCar']]),
        pen: [...tyrePens(scamRed), ...tyrePens(vicWhite), ...seatPens(scamRed, scamDriver, 'scam'), ...seatPens(vicWhite, vicDriver, 'vic'), nosePair],
        vis: [{name: 'scam/head', meshes: [pS.head], allowed: [scamDriver.group]}, {name: 'vic/head', meshes: [pV.head], allowed: [vicDriver.group]},
          {name: 'scamCar/body', meshes: [scamRed], allowed: [scamRed, scamDriver.group]}, {name: 'vicCar/body', meshes: [vicWhite], allowed: [vicWhite, vicDriver.group]}],
        size: [{name: 'scamCar/width', getBox: () => worldBox(THREE, scamRed), wBand: STYLE === 'S3' ? [15, 75] : [30, 88]}, {name: 'scam/headWidth', getBox: () => paintedBox(THREE, pS.headG), wBand: STYLE === 'S3' ? [2, 14] : [3, 22]}]};
    }
  } else if (PROOF === 'money') {
    t = 28.50; poseScene(t);
    const p = l1Parts(scamStand);
    cfg = {shot: 'MONEY', labels: new Map([[scamStand.group, 'scammer'], [niceLime, 'limeCar']]),
      pen: [{name: 'scam/footL-garageFloor', contact: true, measure: () => surfacePair(worldBox(THREE, p.footL), 0)},
        {name: 'scam/footR-garageFloor', contact: true, measure: () => surfacePair(worldBox(THREE, p.footR), 0)},
        {name: 'scam-limeCar', contact: false, measure: () => boxPair(worldBox(THREE, scamStand.group), worldBox(THREE, niceLime))}],
      vis: [{name: 'scam/head', meshes: [p.head], allowed: [scamStand.group]}, {name: 'scam/torso', meshes: [p.torso], allowed: [scamStand.group]},
        {name: 'scam/armL', meshes: p.armL, allowed: [scamStand.group]}, {name: 'scam/armR', meshes: p.armR, allowed: [scamStand.group]}],
      size: [{name: 'scam/headWidth', getBox: () => paintedBox(THREE, p.headG), wBand: STYLE === 'S3' ? [6, 26] : (STYLE === 'S5' ? [14, 42] : [10, 32])}]};
  } else { /* dash */
    t = 53.60; poseScene(t);
    const p = l1Parts(quietDriver), pS = l1Parts(scamStand);
    cfg = {shot: 'DASH', labels: new Map([[quietOld, 'quietCar'], [dashcam, 'dashcam'], [scamStand.group, 'scammer']]),
      pen: [...tyrePens(quietOld), ...tyrePens(scamRed),
        {name: 'dashcam-windshieldMount', contact: true, measure: () => { const db = localBoxOf(THREE, quietOld, dashcam); return {overlap: 0, gap: Math.max(0, 1.30 - db.max.y), note: `dashcamTopLocal=${db.max.y.toFixed(3)} vs glasshouseTop~1.30 (taped at top of windshield)`}; }},
        {name: 'quiet/point-dashcam', grip: true, screenGrip: true, screenTol: 90, contact: false, measure: () => { const hp = new THREE.Vector3(); quietDriver.armR.hand.getWorldPosition(hp); const dc = new THREE.Vector3(); dashcam.getWorldPosition(dc); return {overlap: 0, gap: hp.distanceTo(dc), screenPx: screenDistPx(THREE, camera, hp, dc), note: 'pointing gesture: screen distance fist->dashcam'}; }}],
      vis: [{name: 'dashcam', meshes: [dashcam], allowed: [dashcam, quietOld]}, {name: 'quiet/head', meshes: [p.head], allowed: [quietDriver.group]},
        {name: 'scam/headOutside', meshes: [pS.head], allowed: [scamStand.group]}],
      size: [{name: 'dashcam/width', getBox: () => worldBox(THREE, dashcam), wBand: [2, 14]}, {name: 'quiet/headWidth', getBox: () => paintedBox(THREE, p.headG), wBand: STYLE === 'S3' ? [8, 32] : (STYLE === 'S5' ? [14, 48] : [12, 40])}]};
  }
  runAudit(THREE, scene, camera, cfg);
  renderer.render(scene, camera); satLog();
  console.log('PROOF_OK ' + PROOF + ' t=' + t);
}
/* ================= diagnostics (measurement only) ================= */
window.__diag = (t) => {
  if (t != null) poseScene(t);
  const out = [];
  for (const c of ALL_CARS) {
    if (!c.visible) continue;
    const ws = (c.userData.wheels || []).map(w => {
      const b = new THREE.Box3().setFromObject(w.mesh);
      const p = new THREE.Vector3(); w.mesh.getWorldPosition(p);
      return {minY: +b.min.y.toFixed(4), hubY: +p.y.toFixed(4), s: w.s, localY: +w.mesh.position.y.toFixed(4), rotZ: +w.mesh.rotation.z.toFixed(3)};
    });
    out.push({carY: +c.position.y.toFixed(4), rotX: +c.rotation.x.toFixed(4), innerScale: c.userData.inner ? +c.userData.inner.scale.y.toFixed(4) : null, wheels: ws});
  }
  return JSON.stringify(out, null, 1);
};
window.__wheelMat = () => {
  const c = ALL_CARS[0];
  const w = c.userData.wheels[0].mesh;
  const tor = w.children[0];
  scene.updateMatrixWorld(true);
  const m = tor.matrixWorld.elements.map(v => +v.toFixed(3));
  const wm = w.matrixWorld.elements.map(v => +v.toFixed(3));
  return JSON.stringify({torMat: m, wheelMat: wm, wheelPos: w.position.toArray().map(v => +v.toFixed(3)), wheelRot: [+w.rotation.x.toFixed(3), +w.rotation.y.toFixed(3), +w.rotation.z.toFixed(3)]}, null, 1);
};
window.__wheelBox = () => {
  const c = ALL_CARS[0];
  const w = c.userData.wheels[0].mesh;
  const tor = w.children[0];
  scene.updateMatrixWorld(true);
  tor.geometry.computeBoundingBox();
  const gb = tor.geometry.boundingBox;
  const mb = new THREE.Box3().setFromObject(tor);
  const ws = new THREE.Vector3(); tor.getWorldScale(ws);
  const wp = new THREE.Vector3(); tor.getWorldPosition(wp);
  return JSON.stringify({geoBoxSize: gb.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(4)), meshBoxSize: mb.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(4)), meshBoxY: [+mb.min.y.toFixed(4), +mb.max.y.toFixed(4)], worldScale: ws.toArray().map(v => +v.toFixed(4)), worldPos: wp.toArray().map(v => +v.toFixed(4)), wheelRotZ: +w.rotation.z.toFixed(3), torRot: [+tor.rotation.x.toFixed(3), +tor.rotation.y.toFixed(3), +tor.rotation.z.toFixed(3)]}, null, 1);
};
window.__wheelGeo = () => {
  const c = ALL_CARS[0];
  const w = c.userData.wheels[0].mesh;
  const tor = w.children[0];
  const chain = [];
  let o = w;
  while (o) { chain.push({type: o.type, name: o.name || '', scale: o.scale.toArray().map(v => +v.toFixed(4)), pos: o.position.toArray().map(v => +v.toFixed(3))}); o = o.parent; }
  return JSON.stringify({torusParams: tor.geometry.parameters, torScale: tor.scale.toArray(), chain}, null, 1);
};
window.__wheelKids = () => {
  const c = ALL_CARS.find(x => x.userData.wheels && x.userData.wheels.length);
  const w = c.userData.wheels[0].mesh;
  const res = [];
  const walk = (o, path) => {
    const b = new THREE.Box3().setFromObject(o);
    res.push({path, type: o.type, geo: o.geometry ? o.geometry.type : null, pos: o.position.toArray().map(v => +v.toFixed(3)), boxY: [+b.min.y.toFixed(4), +b.max.y.toFixed(4)], size: b.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(4))});
    o.children.forEach((ch, i) => walk(ch, path + '/' + i));
  };
  walk(w, 'wheel');
  return JSON.stringify(res, null, 1);
};
window.__legDiag = () => {
  poseScene(28.50);
  const p = l1Parts(scamStand);
  const fL = worldBox(THREE, p.footL), fR = worldBox(THREE, p.footR);
  const parts = (leg) => ({thigh: +partMinY(THREE, leg.children[0]).toFixed(4), shin: +partMinY(THREE, leg.children[1].children[0]).toFixed(4), foot: +partMinY(THREE, leg.children[1].children[1]).toFixed(4), thRotZ: +leg.rotation.z.toFixed(4), shinPosY: +leg.children[1].position.y.toFixed(4), footPosY: +leg.children[1].children[1].position.y.toFixed(4)});
  return JSON.stringify({footLmin: +fL.min.y.toFixed(4), footRmin: +fR.min.y.toFixed(4), L: parts(scamStand.hips.children[0]), R: parts(scamStand.hips.children[1])}, null, 1);
};
window.__dashDiag = () => {
  poseScene(53.60);
  const hw = new THREE.Vector3(); l1Parts(quietDriver).head.getWorldPosition(hw);
  const gw = new THREE.Vector3(); quietDriver.group.getWorldPosition(gw);
  const dw = new THREE.Vector3(); dashcam.getWorldPosition(dw);
  const fw = new THREE.Vector3(); quietDriver.armR.hand.getWorldPosition(fw);
  const sw = new THREE.Vector3(); l1Parts(scamStand).head.getWorldPosition(sw);
  return JSON.stringify({cam: camera.position.toArray().map(v => +v.toFixed(2)), headW: hw.toArray().map(v => +v.toFixed(2)), grpW: gw.toArray().map(v => +v.toFixed(2)), dashW: dw.toArray().map(v => +v.toFixed(2)), fistW: fw.toArray().map(v => +v.toFixed(2)), scamHeadW: sw.toArray().map(v => +v.toFixed(2)), carPos: quietOld.position.toArray().map(v => +v.toFixed(2))}, null, 1);
};
window.__gripScan = () => {
  poseScene(3.10);
  return JSON.stringify({vic: JSON.parse(__scanOne('02')), scam: JSON.parse(__scanOne('01'))}, null, 1);
};
window.__scanOne = (num) => {
  const d = DRIVERS.find(x => x.num === num);
  const grp = d.char.group;
  const camPos = camera.position.clone();
  const wp = new THREE.Vector3(); grp.getWorldPosition(wp);
  const tq = new THREE.Quaternion(); d.truck.getWorldQuaternion(tq);
  const quatYaw = (q) => Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
  const baseYaw = Math.atan2(camPos.x - wp.x, camPos.z - wp.z) - quatYaw(tq);
  const rimW = [68, 112].map(deg => { const a = deg * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * 0.40, Math.sin(a) * 0.40, 0).applyMatrix4(d.wheel.matrixWorld); });
  const projS = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * 1080, (0.5 - p.y * 0.5) * 1920]; };
  const rimS = rimW.map(projS);
  const out = [];
  for (const yawOff of [0, -0.05, 0.05, -0.10, 0.10, -0.16, 0.16, -0.24, 0.24]) {
    grp.rotation.y = baseYaw + yawOff;
    grp.updateWorldMatrix(true, true);
    const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(grp.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const tg = rimW.map(G => {
      const dir = G.clone().sub(camPos), den = dir.dot(nrm);
      let P = G.clone();
      if (Math.abs(den) > 1e-6) { const t = wp.clone().sub(camPos).dot(nrm) / den; P = camPos.clone().add(dir.multiplyScalar(t)); }
      return d.char.inner.worldToLocal(P.clone());
    });
    tg.sort((a, b) => a.x - b.x);
    const dL = Math.hypot(tg[0].x - (-SK.SX), tg[0].y - SK.SY), dR = Math.hypot(tg[1].x - SK.SX, tg[1].y - SK.SY);
    l1SolveArm(d.char.armL, -1, tg[0].x, tg[0].y, 1);
    l1SolveArm(d.char.armR, 1, tg[1].x, tg[1].y, -1);
    grp.updateWorldMatrix(true, true);
    const hL = new THREE.Vector3(), hR = new THREE.Vector3();
    d.char.armL.hand.getWorldPosition(hL); d.char.armR.hand.getWorldPosition(hR);
    const sL = projS(hL), sR = projS(hR);
    const g = (s) => Math.min(Math.hypot(s[0] - rimS[0][0], s[1] - rimS[0][1]), Math.hypot(s[0] - rimS[1][0], s[1] - rimS[1][1]));
    out.push({yawOff, tgL: [tg[0].x.toFixed(3), tg[0].y.toFixed(3)], tgR: [tg[1].x.toFixed(3), tg[1].y.toFixed(3)], distL: dL.toFixed(3), distR: dR.toFixed(3), reach: (SK.UA + SK.FA).toFixed(3), gL: g(sL).toFixed(1), gR: g(sR).toFixed(1)});
  }
  return JSON.stringify(out, null, 1);
};
/* ================= boot ================= */
try {
  if (PROOF) proofMode();
  else { poseScene(0); renderer.render(scene, camera); }
  window.ready = true; window.__READY = true;
} catch (e) { window.err = String(e && e.stack || e); console.error('PAGE ERROR: ' + window.err); }
