/* ================================================================
   PERFECT KIT — props.js  (NEW in Kit v2, 2026-12-02)
   Prop builders written for the Target Fixation enhancement round
   (user: "gadi kaha hai, character kaha hai, object kaha hai — ye
   sab repo diya tha 4, usse enhance karo").

   Discipline (bpy_skill references/modeling.md, adapted to three.js):
   every prop is built from its REAL PARTS with real proportions in
   metres, bevelled/rounded where the real object is, and composed
   from physically distinct materials (material-composition skill):
   wood / steel / chrome / painted metal / woven fabric / emissive
   bulbs are separate materials, never one flat colour, and NOTHING
   is a bare box/plane primitive standing in for a shaped part.

   All builders take THREE first (same convention as trees.js),
   return a THREE.Group with origin at the prop's ground point,
   facing +Z unless noted, and cast real shadows.

   Usage:
     import { buildShovel, buildLawnChair, buildBoard,
              buildArrowSign, buildSignPost } from './props.js';
   ================================================================ */

function makeCanvasTex(THREE, w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function blobPlane(THREE, w, d, opacity = 0.32) {
  const tex = makeCanvasTex(THREE, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.72, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({map: tex, transparent: true, opacity, depthWrite: false}));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.015;
  return m;
}
function tube(THREE, mat, p1, p2, r) {
  const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true;
  return m;
}
function bx(THREE, w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}

/* ---------------- SHOVEL ----------------
   Real parts: spade blade (extruded outline, centre rib, rolled top
   edge), steel socket, wooden shaft, D-grip (half-torus + grip bar).
   Origin at the blade tip; total height ~1.31 m; thin in Z so it can
   live in an L1 character's plane with his hands on the shaft. */
export function buildShovel(THREE, opts = {}) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({color: 0x8d9299, roughness: 0.38, metalness: 0.9, envMapIntensity: 0.9});
  const steelDark = new THREE.MeshStandardMaterial({color: 0x4a4d52, roughness: 0.5, metalness: 0.8, envMapIntensity: 0.6});
  const woodTex = makeCanvasTex(THREE, 64, 256, (c, w, h) => {
    c.fillStyle = '#8a6a42'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(70,48,24,${0.10 + Math.random() * 0.16})`; c.fillRect(Math.random() * w, 0, 1.6, h); }
    for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(230,205,160,0.13)'; c.fillRect(Math.random() * w, 0, 1.2, h); }
  });
  const wood = new THREE.MeshStandardMaterial({map: woodTex, roughness: 0.82, metalness: 0, envMapIntensity: 0.3});
  const gripMat = new THREE.MeshStandardMaterial({color: 0x2b2b30, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.4});
  /* blade — extruded spade outline */
  const sh = new THREE.Shape();
  sh.moveTo(-0.078, 0.315); sh.lineTo(0.078, 0.315); sh.lineTo(0.066, 0.11);
  sh.quadraticCurveTo(0.05, 0.03, 0, 0.0); sh.quadraticCurveTo(-0.05, 0.03, -0.066, 0.11); sh.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(sh, {depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2});
  bladeGeo.translate(0, 0, -0.007);
  const blade = new THREE.Mesh(bladeGeo, steel); blade.castShadow = true; g.add(blade);
  const rib = bx(THREE, 0.018, 0.24, 0.02, steelDark, 0, 0.17, 0.004, g); rib.castShadow = false;
  bx(THREE, 0.165, 0.022, 0.03, steelDark, 0, 0.318, 0, g);           // rolled top edge
  /* socket + shaft + D-grip */
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.031, 0.13, 10), steelDark);
  socket.position.y = 0.375; socket.castShadow = true; g.add(socket);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.76, 10), wood);
  shaft.position.y = 0.79; shaft.castShadow = true; g.add(shaft);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.115, 8), gripMat);
  bar.rotation.z = Math.PI / 2; bar.position.y = 1.175; g.add(bar);
  const dGrip = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0155, 8, 18, Math.PI), gripMat);
  dGrip.position.y = 1.175; dGrip.castShadow = true; g.add(dGrip);
  if (opts.shadow !== false) g.add(blobPlane(THREE, 0.55, 0.4, 0.25));
  return g;
}

/* ---------------- FOLDING LAWN CHAIR -> DECK CHAIR (Kit v3.1) ----------------
   Real parts: aluminium tube X-frames (both sides), cross bars,
   armrests, and WOVEN FABRIC seat + backrest (striped canvas tex,
   seat sagging under weight between the rails). Origin at ground
   centre; seat faces -Z. Seat height 0.48 (physics-locked, see below).
   DECK-CHAIR RULE (v3.1, measured-fix round): the SEAT height comes
   from the physics seat solve (zero penetration + feet flat) and is
   NOT negotiable — but the BACKREST height is independent of it.
   The backrest therefore rises to the sitter's SHOULDER height
   (opts.backTopY, local units, default 2.02) and is wider than the
   seat (0.94 vs 0.64) with splayed uprights, so it reads as a real
   deck-chair back behind the sitter instead of a sliver under him.
   (v2's backrest also leaned the WRONG way — rotation.x -0.42 tipped
   its top FORWARD over the seat; v3.1 leans it back, +0.42.) */
export function buildLawnChair(THREE, opts = {}) {
  const g = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({color: 0xb9bdc2, roughness: 0.32, metalness: 0.9, envMapIntensity: 0.9});
  const fabricCol = opts.fabric || '#2f6f73';
  const fabricTex = makeCanvasTex(THREE, 256, 256, (c, w, h) => {
    c.fillStyle = fabricCol; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(244,234,214,0.85)'; c.fillRect(x + 10, 0, 11, h); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  });
  fabricTex.wrapS = fabricTex.wrapT = THREE.RepeatWrapping;
  const fabric = new THREE.MeshStandardMaterial({map: fabricTex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.25});
  /* v3.1 deck-chair back line: leans BACK at 0.42 rad; z on the line
     at height y. Backrest top (opts.backTopY) is a free parameter —
     set it so the top edge clears the sitter's shoulder line. */
  const backTopY = opts.backTopY ?? 2.02;
  const backLean = 0.42;
  const backZAt = (y) => 0.15 + (y - 0.50) * Math.tan(backLean);
  for (const sx of [-0.33, 0.33]) {
    g.add(tube(THREE, alu, [sx, 0.02, -0.31], [sx, 0.50, 0.10], 0.021));   // X leg front
    g.add(tube(THREE, alu, [sx, 0.02, 0.33], [sx, 0.56, -0.13], 0.021));   // X leg back
    g.add(tube(THREE, alu, [sx, 0.50, backZAt(0.50)], [sx * 1.42, backTopY, backZAt(backTopY)], 0.021)); // back upright (splayed, to shoulder height)
    g.add(tube(THREE, alu, [sx, 0.60, -0.24], [sx, 0.64, 0.16], 0.019));   // armrest
    g.add(tube(THREE, alu, [sx, 0.56, -0.13], [sx, 0.60, -0.24], 0.017));  // armrest support
  }
  for (const zz of [-0.13, 0.10]) g.add(tube(THREE, alu, [-0.33, 0.50, zz], [0.33, 0.50, zz], 0.017)); // seat rails
  g.add(tube(THREE, alu, [-0.47, backTopY, backZAt(backTopY)], [0.47, backTopY, backZAt(backTopY)], 0.017)); // back top rail
  /* seat fabric with a real sag curve */
  const seatGeo = new THREE.PlaneGeometry(0.64, 0.46, 1, 6);
  seatGeo.rotateX(-Math.PI / 2);
  {
    const p = seatGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, -0.055 * Math.sin(Math.PI * (z + 0.23) / 0.46)); }
    seatGeo.computeVertexNormals();
  }
  const seat = new THREE.Mesh(seatGeo, fabric); seat.position.set(0, 0.50, -0.015); seat.castShadow = true; seat.name = 'seatSurface'; g.add(seat);
  /* backrest fabric — v3.1: WIDE (0.94, wider than the sitter's
     torso) and TALL: spans the back line from just above the seat
     (y 0.52) to backTopY, leaning BACK (+0.42) with a slight body
     curve. Top edge lands at local (backTopY, backZAt(backTopY)). */
  const backLen = (backTopY - 0.52) / Math.cos(backLean);
  const backGeo = new THREE.PlaneGeometry(0.94, backLen, 1, 8);
  {
    const p = backGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, 0.045 * Math.sin(Math.PI * (y + backLen / 2) / backLen)); }
    backGeo.computeVertexNormals();
  }
  const backCY = (0.52 + backTopY) / 2;
  const back = new THREE.Mesh(backGeo, fabric); back.position.set(0, backCY, backZAt(backCY)); back.rotation.x = backLean; back.castShadow = true; back.name = 'backrest'; g.add(back);
  if (opts.shadow !== false) g.add(blobPlane(THREE, 1.05, 1.0, 0.30));
  return g;
}

/* ---------------- NOTICE BOARD on posts ----------------
   Panel (framed, slight bevel via layered boxes) on TWO wooden posts
   that reach the ground — v4's board floated. Text drawn by the
   caller's draw(g,w,h) onto the panel texture. Origin at ground,
   panel centre at opts.height (default 2.25). */
export function buildBoard(THREE, opts = {}) {
  const g = new THREE.Group();
  const W = opts.width || 3.6, H = opts.height || 1.75, CY = opts.centreY || 2.25;
  const postMat = new THREE.MeshStandardMaterial({color: 0x6e5136, roughness: 0.85, envMapIntensity: 0.25});
  const frameMat = new THREE.MeshStandardMaterial({color: 0x7e1d22, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.4});
  for (const px of [-W * 0.36, W * 0.36]) {
    const post = bx(THREE, 0.13, CY + H * 0.28, 0.09, postMat, px, (CY + H * 0.28) / 2, -0.10, g);
    post.rotation.x = 0.03;
  }
  bx(THREE, W + 0.14, H + 0.14, 0.06, frameMat, 0, CY, -0.045, g);
  const tex = makeCanvasTex(THREE, 1024, 512, opts.draw || (() => {}));
  const panel = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.07),
    new THREE.MeshStandardMaterial({map: tex, roughness: 0.65, envMapIntensity: 0.35}));
  panel.position.set(0, CY, 0); panel.castShadow = true; panel.receiveShadow = true; g.add(panel);
  if (opts.shadow !== false) g.add(blobPlane(THREE, W * 0.9, 0.8, 0.22));
  return g;
}

/* ---------------- GIANT FLASHING ARROW SIGN ----------------
   The full C: torus arc + cone head + 13 lit bulbs on the front face
   + two steel mounting bolts. Arc in the XY plane facing +Z, origin
   at the arc centre. Default R 1.9 so the whole C reads at distance;
   span covers the TOP (start -0.9 rad, sweep 4.6 rad CCW), head at
   the start end pointing DOWN. */
export function buildArrowSign(THREE, opts = {}) {
  const g = new THREE.Group();
  const R = opts.radius || 1.9, TUBE = opts.tube || 0.36, A0 = -0.9, LEN = 4.6;
  const arrowMat = new THREE.MeshStandardMaterial({color: 0xa8232a, roughness: 0.38, metalness: 0.15, emissive: 0x3d0505, emissiveIntensity: 0.55, envMapIntensity: 0.65});
  const darkMetal = new THREE.MeshStandardMaterial({color: 0x24272b, roughness: 0.55, metalness: 0.65});
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R, TUBE, 14, 56, LEN), arrowMat);
  arc.rotation.z = A0; arc.castShadow = true; g.add(arc);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.3, 16), arrowMat);
  head.position.set(Math.cos(A0) * R, Math.sin(A0) * R - 0.58, 0); head.rotation.z = Math.PI; head.castShadow = true; g.add(head);
  const bulbMat = new THREE.MeshStandardMaterial({color: 0xffd98a, emissive: 0xffb52e, emissiveIntensity: 2.4, roughness: 0.3});
  const bulbRim = new THREE.MeshStandardMaterial({color: 0x5a3a10, roughness: 0.5, metalness: 0.4});
  for (let i = 0; i <= 12; i++) {
    const a = A0 + (i / 12) * LEN;
    const rimB = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 12), bulbRim);
    rimB.rotation.x = Math.PI / 2; rimB.position.set(Math.cos(a) * R, Math.sin(a) * R, TUBE * 0.92); g.add(rimB);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), bulbMat);
    b.position.set(Math.cos(a) * R, Math.sin(a) * R, TUBE + 0.03); g.add(b);
  }
  /* KIT v4 CLEAN-SCENE FIX: the mounting bolts used to sit at
     z -0.1 / nut z +0.28 — embedded in the tube's FRONT face, where
     they read as two BLACK SQUARES stuck on the red arc (Abid's
     V7 catch). The whole bolt assembly now lives BEHIND the tube
     (bolt centre z -0.62, tip inside the tube's back; hex nut at
     z -0.45, fully behind the tube's -0.32 back surface at that
     radius) — a real rear mount, invisible from the front. */
  for (const bxp of [-1.35, 1.35]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), darkMetal);
    bolt.rotation.x = Math.PI / 2; bolt.position.set(bxp, R * 0.82, -0.62); g.add(bolt);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 6), darkMetal);
    nut.rotation.x = Math.PI / 2; nut.position.set(bxp, R * 0.82, -0.45); g.add(nut);
  }
  return g;
}

/* ---------------- SMALL ROAD SIGN on a post ----------------
   Galvanised post + rounded plate with painted legend (canvas). */
export function buildSignPost(THREE, opts = {}) {
  const g = new THREE.Group();
  const galv = new THREE.MeshStandardMaterial({color: 0x9aa0a4, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.7});
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 10), galv);
  post.position.y = 0.85; post.castShadow = true; g.add(post);
  const tex = makeCanvasTex(THREE, 512, 320, (c, w, h) => {
    c.fillStyle = opts.bg || '#274b73'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e8e6da'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#f2efe4'; c.textAlign = 'center';
    const lines = opts.lines || ['TOW AWAY', 'ZONE'];
    c.font = `bold ${lines.length > 1 ? 92 : 110}px Arial`;
    lines.forEach((ln, i) => c.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 108 + 34));
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.66, 0.05),
    new THREE.MeshStandardMaterial({map: tex, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.5}));
  plate.position.y = 1.62; plate.castShadow = true; g.add(plate);
  bx(THREE, 1.05, 0.66, 0.03, galv, 0, 1.62, -0.035, g);
  if (opts.shadow !== false) g.add(blobPlane(THREE, 0.6, 0.5, 0.22));
  return g;
}
