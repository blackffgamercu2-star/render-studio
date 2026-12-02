/* ================================================================
   PERFECT KIT — trees.js
   Foliage system extracted VERBATIM (values + layouts) from the
   user-approved source: ~/workspace/soldiers-real3d/video.html
   ROUND 8 tree block (lines ~421-620) — the leaf-cluster recipe
   Abid passed on 2026-11-20 ("scene3 recipe") and approved again
   2026-12-02 from the soldiers films' last frame.

   Recipe: procedural leaf-cluster alpha texture (~470 individually
   gradient-shaded leaves per 512 canvas card), alphaTest 0.42 cuts
   the card to a real leafy silhouette; one cluster = 3 crossed
   planes; clusters sit ON branch tips + crown of a merged-geometry
   wood skeleton (trunk + tapered branch cylinders), with per-cluster
   colour/scale/rotation variation. NO blob/cone canopies.

   Usage:
     import { makeTree, makeBush, leafClusterTexture } from './trees.js';
     const tree = makeTree(THREE, {type:'broadleaf', scale:1.9, seed:7,
                                  barkMaterial: myBarkPBRMaterial});
     scene.add(tree);
   Textures are cached per (slim, seed) so a whole scene shares them.
   ================================================================ */

/* seeded LCG — same family as the source (own seed, global untouched) */
function lcg(seed0) {
  let sd = seed0 >>> 0 || 1;
  return () => (sd = (sd * 16807) % 2147483647) / 2147483647;
}

/* ---- source: video.html lines 425-455 (leafClusterTexture) ---- */
const _texCache = new Map();
export function leafClusterTexture(THREE, slim = false, seed0 = 1234) {
  const key = (slim ? 'n' : 'b') + seed0;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  let sd = seed0; const lrnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 470; i++) {
    const ang = lrnd() * Math.PI * 2, rr = Math.pow(lrnd(), 0.6) * 212;
    const x = 256 + Math.cos(ang) * rr, y = 256 + Math.sin(ang) * rr * 0.92;
    const L = 15 + lrnd() * 20, Wd = L * (slim ? 0.16 : 0.42), rot = lrnd() * Math.PI;
    const hue = 96 + lrnd() * 22, li = 17 + lrnd() * 15;
    g.save(); g.translate(x, y); g.rotate(rot);
    const gr = g.createLinearGradient(-L / 2, 0, L / 2, 0);
    gr.addColorStop(0, 'hsl(' + hue + ',40%,' + li + '%)');
    gr.addColorStop(1, 'hsl(' + (hue + 16) + ',46%,' + (li + 9) + '%)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -Wd, L / 2, 0); g.quadraticCurveTo(0, Wd, -L / 2, 0); g.fill();
    g.strokeStyle = 'rgba(18,38,14,0.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  _texCache.set(key, t);
  return t;
}

/* ---- source helpers: video.html M4 / mergeGeos / cylBetween ---- */
function M4(THREE, x, y, z, ex = 0, ey = 0, ez = 0, s = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(ex, ey, ez)),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
}
function mergeGeos(THREE, list) { // list of [geometry, matrix] -> one merged BufferGeometry
  const P = [], N = [], U = [];
  const nm = new THREE.Matrix3();
  for (const [g0, m] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    nm.getNormalMatrix(m);
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
      w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(w.x, w.y, w.z);
      U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return geo;
}
function cylBetween(THREE, a, b, r1, r2, seg = 7) { // tapered cylinder spanning a->b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = new THREE.Vector3().subVectors(B, A), len = d.length();
  const g = new THREE.CylinderGeometry(r2, r1, len, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return [g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))];
}

/* ---- source: video.html clusterCardGeo — 3 crossed planes per cluster ---- */
export function clusterCardGeo(THREE, yOff = 0) {
  return mergeGeos(THREE, [
    [new THREE.PlaneGeometry(1, 1), M4(THREE, 0, yOff, 0)],
    [new THREE.PlaneGeometry(1, 1), M4(THREE, 0, yOff, 0, 0, Math.PI / 3)],
    [new THREE.PlaneGeometry(1, 1), M4(THREE, 0, yOff, 0, 0, 2 * Math.PI / 3)],
  ]);
}

/* ---- source: video.html ROUND 8 wood skeletons + cluster layouts (verbatim) ---- */
function woodGeo(THREE, type) {
  if (type === 'pine') return mergeGeos(THREE, [
    cylBetween(THREE, [0, 0, 0], [0.03, 2.3, 0.01], 0.16, 0.095),
    cylBetween(THREE, [0.01, 1.95, 0], [0.52, 2.2, 0.10], 0.05, 0.024),
    cylBetween(THREE, [0.01, 1.95, 0], [-0.50, 2.18, -0.14], 0.05, 0.024),
    cylBetween(THREE, [0.02, 2.85, 0], [0.42, 3.05, -0.08], 0.04, 0.02),
    cylBetween(THREE, [0.02, 2.85, 0], [-0.40, 3.02, 0.16], 0.04, 0.02),
  ]);
  if (type === 'poplar') return mergeGeos(THREE, [cylBetween(THREE, [0, 0, 0], [0.02, 1.5, 0], 0.125, 0.085)]);
  if (type === 'bush') return mergeGeos(THREE, [
    cylBetween(THREE, [0, 0, 0], [-0.14, 0.42, 0.05], 0.055, 0.035),
    cylBetween(THREE, [0, 0, 0], [0.15, 0.48, -0.04], 0.055, 0.035),
    cylBetween(THREE, [0, 0, 0], [0.02, 0.52, 0.13], 0.05, 0.03),
  ]);
  /* broadleaf (default) */
  return mergeGeos(THREE, [
    cylBetween(THREE, [0, 0, 0], [0.06, 1.0, 0.02], 0.21, 0.155),
    cylBetween(THREE, [0.06, 1.0, 0.02], [0.16, 1.9, 0.05], 0.15, 0.10),
    cylBetween(THREE, [0.16, 1.9, 0.05], [-0.85, 2.9, 0.30], 0.09, 0.042),
    cylBetween(THREE, [0.16, 1.9, 0.05], [0.92, 3.1, -0.22], 0.09, 0.040),
    cylBetween(THREE, [0.16, 1.9, 0.05], [0.10, 3.35, 0.78], 0.08, 0.038),
    cylBetween(THREE, [0.16, 1.9, 0.05], [0.38, 3.0, -0.82], 0.07, 0.034),
  ]);
}
const CLUSTER_LAYOUTS = {
  broadleaf: [[-0.85, 2.95, 0.30, 2.5], [0.92, 3.15, -0.22, 2.5], [0.10, 3.40, 0.78, 2.3], [0.38, 3.05, -0.82, 2.3],
              [0.10, 3.75, 0, 3.1], [-0.35, 3.35, -0.40, 2.2], [0.55, 3.95, 0.30, 2.0]],
  pine: [[0.55, 2.05, 0, 2.4], [-0.55, 2.05, 0.20, 2.4], [0, 2.05, -0.55, 2.4],
         [0.45, 2.95, 0.10, 2.0], [-0.45, 2.95, -0.10, 2.0], [0.10, 2.95, 0.45, 2.0],
         [0.35, 3.75, 0, 1.6], [-0.35, 3.75, 0.10, 1.6], [0, 3.75, -0.35, 1.6], [0, 4.45, 0, 1.35]],
  poplar: [[0, 2.3, 0, 1.9], [0.05, 3.2, 0.02, 2.1], [-0.03, 4.1, 0, 1.8], [0, 4.9, 0, 1.45], [0.02, 2.75, 0.10, 1.6]],
  bush: [[-0.16, 0.78, 0.06, 1.15], [0.18, 0.88, -0.05, 1.25], [0.03, 1.02, 0.14, 1.05], [0.10, 0.64, -0.28, 0.9]],
};
/* source: video.html instance tint palettes */
const LEAF_TINTS = ['#ffffff', '#eef3da', '#dce8c2', '#f4efdc', '#d2e2c8', '#e6ecd2'];
const NEEDLE_TINT = 0xa8b890; // source needleMatC colour

/**
 * makeTree(THREE, opts) -> THREE.Group (base at origin, +Y up)
 * opts: type 'broadleaf'|'pine'|'poplar'|'bush' (default broadleaf),
 *       scale (default 1; unit broadleaf is ~5.4 m tall incl. cards),
 *       seed (per-tree variation), barkMaterial (THREE.Material; pass a
 *       photo-bark PBR material to match the source look — default is a
 *       plain bark-brown standard material),
 *       tint (THREE.Color/hex multiplier for all clusters),
 *       envMapIntensity (default 0.35, source value).
 */
export function makeTree(THREE, opts = {}) {
  const type = opts.type || 'broadleaf';
  const rnd = lcg((opts.seed ?? 7) * 7919 + 13);
  const grp = new THREE.Group();
  const barkMat = opts.barkMaterial || new THREE.MeshStandardMaterial({color: 0x6b4a2f, roughness: 1, metalness: 0, envMapIntensity: 0.3});
  const wood = new THREE.Mesh(woodGeo(THREE, type), barkMat);
  wood.castShadow = true; wood.receiveShadow = true;
  grp.add(wood);
  const slim = type === 'pine';
  const tex = slim ? leafClusterTexture(THREE, true, 777) : leafClusterTexture(THREE, false, 1234);
  const cardGeo = clusterCardGeo(THREE, 0);
  const env = opts.envMapIntensity ?? 0.35;
  for (const [cx, cy, cz, cs] of CLUSTER_LAYOUTS[type]) {
    const mat = new THREE.MeshStandardMaterial({map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: env});
    if (slim) mat.color.set(NEEDLE_TINT);
    if (opts.tint != null) mat.color.set(opts.tint);
    else if (!slim) {
      const c = new THREE.Color(LEAF_TINTS[(rnd() * LEAF_TINTS.length) | 0]);
      c.multiplyScalar(0.82 + rnd() * 0.3);
      mat.color.copy(c);
    }
    const m = new THREE.Mesh(cardGeo, mat);
    m.position.set(cx, cy, cz);
    m.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6.3, (rnd() - 0.5) * 0.35);
    const ls = cs * (0.85 + rnd() * 0.4);
    m.scale.set(ls, ls, ls);
    grp.add(m);
  }
  if (opts.scale) grp.scale.setScalar(opts.scale);
  grp.rotation.y = rnd() * 6.3;
  return grp;
}

/** makeBush(THREE, opts) — the source 'bush' species (short wood + 4 clusters). */
export function makeBush(THREE, opts = {}) {
  return makeTree(THREE, {...opts, type: 'bush'});
}
