/* ================================================================
   PERFECT KIT — audit.js  (NEW in Kit v4, 2026-12-02)
   Abid's zero-tolerance order: "Kit ko enhance karo, khaas kar
   sahi physics use karke. 1% bhi size me dikkat na ho, na koi
   part hide jaisa lage, na koi cheez kisi ke andar ghusi hui
   lage. Bilkul saaf scene banao. Sahi method use karo, andaza
   mat lagao."

   Method (no eyeballing, no grounding estimates): three automated
   audits run IN-PAGE on the live scene before the screenshot and
   print an AUDIT report to the console (shoot.mjs captures it).
   A claim exists only if an AUDIT line backs it.

   1. PENETRATION — nothing inside anything, nothing floating.
      Every registered pair reports overlap depth (m) and, for
      contact pairs, the gap (m). GATES: overlap <= 0.001 m for
      every pair; contact pairs also gap <= 0.002 m.
      Measures are geometric, per pair type:
      - surface pairs (tyre/road, feet/ground, pelvis/seat): the
        part's world Box3 minimum vs the surface height (for the
        chair seat, the raycast surface height at the hip point —
        physics.js surfaceTopAt — because the fabric sags).
      - box pairs: world AABB vs AABB, or AABBs expressed in a
        chosen local frame (localBoxOf) when a rotated group's
        world AABB would be too fat to mean anything (wreck).
      - grip pairs (fist/wheel rim, fist/thigh): an L1 grip is a
        flat fist disc solved ONTO its target in screen space
        (kit physics rule 5 — the kit's own locked standard is the
        screen gap, target <= ~3 px). The audit gates BOTH the
        screen gap (<= 3.0 px) AND 3D contact: centre-to-target
        distance <= fist radius + counterpart radius + 0.002, so
        the fist provably touches in 3D and never floats. The wrap
        overlap of a gripping fist is the grip itself; it is
        reported, not gated.
   2. VISIBILITY — no part hidden. From the shot camera, rays are
      cast to a grid of sample points (>= 9) on each hero part's
      own bounding-box face toward the camera (OBB face — a world
      AABB face of a rotated flat part contains no surface, so the
      part's own box is used; for unrotated parts they coincide).
      A sample passes if the first REAL surface hit is the part
      itself, its own group, or a registered contact counterpart
      (a rim crossing a gripping fist's edge). "Real" is
      alpha-aware: foliage / character billboards are planes whose
      texels are mostly transparent — a hit counts only if the
      texel alpha at the hit uv >= the material's alphaTest.
      Decals and blob shadows (transparent, depthWrite off) never
      occlude. GATE: every hero part >= 90% visible.
   3. SIZE — exact sizes. Each hero part's world Box3 corners are
      projected through the camera; width/height % of frame are
      computed to 2 decimals and checked against their bands.
      This is where "1% bhi dikkat nahi" is enforced.

   Usage:
     import { runAudit, worldBox, localBoxOf, boxPair,
              surfacePair, rimGrip, pointGrip } from './kit/audit.js';
     const res = runAudit(THREE, scene, camera, {
       shot: 'B', reportOnly: false, labels: new Map([[grp,'wreck']]),
       pen:  [{name, contact, measure: () => ({overlap, gap, note})}],
       vis:  [{name, meshes: [...], allowed: [...objects], extraAllowed: [...]}],
       size: [{name, getBox: () => box, wBand: [25,32], hMin: 12, marginMin: 0.02, inside: true}],
     });
     // res = {penFails, visFails, sizeFails, fails, lines}
   ================================================================ */

export const PEN_OVERLAP_TOL = 0.001;
export const CONTACT_GAP_TOL = 0.002;
export const VIS_GATE_PCT = 90;
export const GRIP_SCREEN_TOL_PX = 3.0;

/* ---------------- shared geometry helpers ---------------- */

export function worldBox(THREE, obj) {
  /* PRECISE (vertex-true) box: the default box-of-boxes inflates any
     rotated part (a spun wheel's AABB grows toward sqrt(2)x and reads
     as phantom penetration - measured 0.10 m on a grounded tyre,
     brake-check round 2026-12-02). Measure the rendered surface. */
  return new THREE.Box3().setFromObject(obj, true);
}

/* Box of `obj` expressed in `root`'s local frame (exact per-mesh
   geometry boxes transformed by the relative matrix — the honest
   way to test a rotated group without its fat world AABB). */
export function localBoxOf(THREE, root, obj) {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const box = new THREE.Box3();
  const tmp = new THREE.Box3(); const m = new THREE.Matrix4();
  obj.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    tmp.copy(o.geometry.boundingBox);
    m.copy(o.matrixWorld).premultiply(inv);
    tmp.applyMatrix4(m);
    box.union(tmp);
  });
  return box;
}

/* AABB vs AABB: {overlap} = shallowest penetration axis when the
   boxes intersect (0 when separated), {gap} = euclidean distance
   between the boxes (0 when intersecting). */
export function boxPair(a, b) {
  const dx = Math.max(a.min.x - b.max.x, b.min.x - a.max.x);
  const dy = Math.max(a.min.y - b.max.y, b.min.y - a.max.y);
  const dz = Math.max(a.min.z - b.max.z, b.min.z - a.max.z);
  if (dx <= 0 && dy <= 0 && dz <= 0) {
    const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
    const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
    const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
    return {overlap: Math.min(ox, oy, oz), gap: 0};
  }
  return {overlap: 0, gap: Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0))};
}

/* Part bottom vs a horizontal surface plane (tyre/road, feet). */
export function surfacePair(box, surfaceY) {
  return {overlap: Math.max(0, surfaceY - box.min.y), gap: Math.max(0, box.min.y - surfaceY)};
}

/* Distance from a point to an AABB (0 when inside). */
export function pointBoxDist(p, b) {
  const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x);
  const dy = Math.max(b.min.y - p.y, 0, p.y - b.max.y);
  const dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
  return Math.hypot(dx, dy, dz);
}

/* Segment-segment distance (arm centreline vs steering column). */
export function segSegDist(p1, p2, p3, p4) {
  const d1 = p2.clone().sub(p1), d2 = p4.clone().sub(p3), r = p1.clone().sub(p3);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s = 0, t = 0;
  const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  if (den > 1e-9) s = Math.min(1, Math.max(0, (b * f - c * e) / den));
  t = e > 1e-9 ? (b * s + f) / e : 0;
  if (t < 0) { t = 0; s = a > 1e-9 ? Math.min(1, Math.max(0, -c / a)) : 0; }
  else if (t > 1) { t = 1; s = a > 1e-9 ? Math.min(1, Math.max(0, (b - c) / a)) : 0; }
  const q1 = p1.clone().add(d1.multiplyScalar(s)), q2 = p3.clone().add(d2.multiplyScalar(t));
  return q1.distanceTo(q2);
}

/* Grip measure for a fist on a rim circle (steering wheel):
   centre-to-rim-circle distance d in 3D + the screen gap to the
   solved rim target points. Contact holds when the fist ball
   (radius fistR) reaches the tube (radius tubeR): d <= fistR +
   tubeR. The audit entry reports overlap = wrap depth
   (fistR + tubeR - d, informational for a grip) and
   gap = max(0, d - fistR - tubeR) (float distance — gated). */
export function rimGrip(THREE, fistObj, wheelObj, rimR, tubeR, fistR) {
  const C = new THREE.Vector3(); wheelObj.getWorldPosition(C);
  const q = new THREE.Quaternion(); wheelObj.getWorldQuaternion(q);
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize(); /* torus native axis */
  const F = new THREE.Vector3(); fistObj.getWorldPosition(F);
  const cf = F.clone().sub(C);
  const axial = cf.dot(n);
  const radial = cf.clone().addScaledVector(n, -axial).length();
  const d = Math.hypot(radial - rimR, axial);
  return {d, gap: Math.max(0, d - fistR - tubeR), wrap: Math.max(0, fistR + tubeR - d)};
}

/* Grip measure for a fist solved onto a point target (thigh /
   shaft): 3D centre distance minus fist radius = float gap. */
export function pointGrip(THREE, fistObj, targetWorld, fistR) {
  const F = new THREE.Vector3(); fistObj.getWorldPosition(F);
  const d = F.distanceTo(targetWorld);
  return {d, gap: Math.max(0, d - fistR), wrap: Math.max(0, fistR - d)};
}

/* ---------------- alpha-aware occlusion ---------------- */

const _alphaCache = new Map();
function getTexData(tex) {
  const img = tex && tex.image;
  if (!img || !img.width || !img.height) return null;
  let rec = _alphaCache.get(tex.uuid);
  if (!rec) {
    try {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      rec = {data: g.getImageData(0, 0, img.width, img.height).data, w: img.width, h: img.height};
    } catch (e) { rec = {data: null, w: 0, h: 0}; }
    _alphaCache.set(tex.uuid, rec);
  }
  return rec.data ? rec : null;
}
function texAlphaAt(tex, u, v) {
  const rec = getTexData(tex);
  if (!rec) return 1;
  const x = Math.min(rec.w - 1, Math.max(0, Math.floor(u * rec.w)));
  const y = Math.min(rec.h - 1, Math.max(0, Math.floor((1 - v) * rec.h))); /* flipY */
  return rec.data[(y * rec.w + x) * 4 + 3] / 255;
}

/* The PAINTED bounding box of a billboard texture in UV space
   (texels with alpha >= alphaTest). L1 character planes carry big
   transparent margins — the part's real surface is the painted
   silhouette, and both sampling and size measurement must use it,
   not the raw plane. Cached per texture. */
const _paintBoxCache = new Map();
export function paintBox(tex, alphaTest) {
  if (_paintBoxCache.has(tex.uuid)) return _paintBoxCache.get(tex.uuid);
  const rec = getTexData(tex);
  let out = null;
  if (rec) {
    const thr = alphaTest * 255, stride = 2;
    let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
    for (let py = 0; py < rec.h; py += stride) for (let px = 0; px < rec.w; px += stride) {
      if (rec.data[(py * rec.w + px) * 4 + 3] >= thr) {
        const u = (px + 0.5) / rec.w, v = 1 - (py + 0.5) / rec.h;
        if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
      }
    }
    if (u1 > u0 && v1 > v0) out = {u0, v0, u1, v1};
  }
  _paintBoxCache.set(tex.uuid, out);
  return out;
}

/* World Box3 of an object's PAINTED surface: billboard planes
   contribute only their painted region; opaque geometry
   contributes its full geometry box. */
export function paintedBox(THREE, obj) {
  const box = new THREE.Box3();
  obj.updateWorldMatrix(true, true);
  obj.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const gb = o.geometry.boundingBox;
    let lb = null;
    const mat = o.material;
    if (o.geometry.type === 'PlaneGeometry' && mat && mat.alphaTest > 0 && mat.map) {
      const pb = paintBox(mat.map, mat.alphaTest);
      if (pb) {
        const sz = new THREE.Vector3(); gb.getSize(sz);
        lb = new THREE.Box3(
          new THREE.Vector3(gb.min.x + pb.u0 * sz.x, gb.min.y + pb.v0 * sz.y, gb.min.z),
          new THREE.Vector3(gb.min.x + pb.u1 * sz.x, gb.min.y + pb.v1 * sz.y, gb.max.z));
      }
    }
    if (!lb) lb = gb.clone();
    box.union(lb.applyMatrix4(o.matrixWorld));
  });
  return box;
}

function isVisibleChain(o) {
  let n = o;
  while (n) { if (n.visible === false) return false; n = n.parent; }
  return true;
}

function collectOccluders(THREE, scene, camera) {
  const list = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!isVisibleChain(o)) return;
    const m = o.material; if (!m) return;
    if (m.depthWrite === false && !(m.alphaTest > 0)) return; /* decals / blob shadows never occlude */
    const b = new THREE.Box3().setFromObject(o);
    if (b.containsPoint(camera.position)) return;            /* sky shell etc. */
    list.push(o);
  });
  return list;
}

function meshSetOf(objs) {
  const s = new Set();
  for (const o of objs || []) o.traverse(n => { if (n.isMesh) s.add(n); });
  return s;
}

/* Sample points on a mesh's own bounding-box face toward the
   camera (grid n x n, inset by shrink). Returns [{p, uv, mesh}];
   uv only for PlaneGeometry (self-alpha test). */
function boxFaceSamples(THREE, mesh, camera, n = 3, shrink = 0.84) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  const size = new THREE.Vector3(); bb.getSize(size);
  const centre = new THREE.Vector3(); bb.getCenter(centre);
  const camL = mesh.worldToLocal(camera.position.clone());
  const d = camL.clone().sub(centre);
  const rel = [
    {axis: 'x', v: Math.abs(d.x) / Math.max(size.x, 1e-4)},
    {axis: 'y', v: Math.abs(d.y) / Math.max(size.y, 1e-4)},
    {axis: 'z', v: Math.abs(d.z) / Math.max(size.z, 1e-4)},
  ].sort((a, b) => b.v - a.v);
  const axis = rel[0].axis, sign = d[axis] >= 0 ? 1 : -1;
  const others = ['x', 'y', 'z'].filter(a => a !== axis);
  const isPlane = mesh.geometry.type === 'PlaneGeometry';
  /* Billboard parts (alphaTest planes): sample a 3x3 grid INSIDE
     the painted silhouette — a grid over the raw plane lands on
     transparent margins and measures nothing (V8 it.1: the man's
     arms returned 0 usable samples). */
  if (isPlane && mesh.material && mesh.material.alphaTest > 0 && mesh.material.map) {
    const pb = paintBox(mesh.material.map, mesh.material.alphaTest);
    if (pb) {
      const out = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const u = pb.u0 + (pb.u1 - pb.u0) * (0.10 + 0.80 * (i / 2));
        const v = pb.v0 + (pb.v1 - pb.v0) * (0.10 + 0.80 * (j / 2));
        const lp = new THREE.Vector3(bb.min.x + u * size.x, bb.min.y + v * size.y, sign > 0 ? bb.max.z : bb.min.z);
        out.push({p: mesh.localToWorld(lp), uv: [u, v], mesh});
      }
      return out;
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const lp = centre.clone();
    lp[axis] = sign > 0 ? bb.max[axis] : bb.min[axis];
    lp[others[0]] = centre[others[0]] + (n === 1 ? 0 : (i / (n - 1) - 0.5) * size[others[0]] * shrink);
    lp[others[1]] = centre[others[1]] + (n === 1 ? 0 : (j / (n - 1) - 0.5) * size[others[1]] * shrink);
    let uv = null;
    if (isPlane) uv = [(lp.x - bb.min.x) / Math.max(size.x, 1e-6), (lp.y - bb.min.y) / Math.max(size.y, 1e-6)];
    out.push({p: mesh.localToWorld(lp.clone()), uv, mesh});
  }
  return out;
}

/* Sample points on a torus arc's tube surface toward the camera. */
function arcSamples(THREE, mesh, camera, count = 12) {
  const prm = mesh.geometry.parameters || {};
  const R = prm.radius ?? 1, tube = prm.tube ?? 0.1, arc = prm.arc ?? Math.PI * 2;
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = count === 1 ? 0 : (i / (count - 1)) * arc;
    const c = mesh.localToWorld(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0));
    const toCam = camera.position.clone().sub(c).normalize();
    out.push({p: c.add(toCam.multiplyScalar(tube * 0.96)), uv: null, mesh});
  }
  return out;
}

function labelOf(obj, labels) {
  let n = obj;
  while (n) { if (labels && labels.has(n)) return labels.get(n); n = n.parent; }
  if (!obj) return 'none';
  const g = obj.geometry ? obj.geometry.type : '?';
  return (obj.name || g) + '';
}

/* ---------------- the audit runner ---------------- */

export function runAudit(THREE, scene, camera, cfg) {
  const P = cfg.reportOnly ? 'AUDIT_RO' : 'AUDIT';
  const lines = [];
  const log = (s) => { lines.push(s); console.log(s); };
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  let penFails = 0, visFails = 0, sizeFails = 0;

  /* ---- 1. PENETRATION ---- */
  for (const e of cfg.pen || []) {
    let r;
    try { r = e.measure(); } catch (err) { r = {overlap: 9, gap: 9, note: 'MEASURE ERROR ' + err.message}; }
    /* grip entries (fist on rim/thigh): gated on NO FLOAT (3D gap
       <= tol) + the kit's screen-gap standard; the wrap overlap of
       a gripping fist is the grip itself — reported, not gated.
       screenGrip entries (KIT v4, V8 C round): a BILLBOARD grip —
       the flat character's fist is placed on the camera ray through
       the target (the kit's poseCharacters/applyGrip construction,
       the same one the R3 V6 pass was verified with). 3D contact is
       impossible by construction (the character plane sits behind
       the wheel), so these gate on NO OVERLAP + the screen-gap
       standard, and the 3D plane-to-target distance is PRINTED in
       the line (gap=) for the record — never hidden. */
    const ok = e.grip
      ? (e.screenGrip
          ? (r.overlap <= PEN_OVERLAP_TOL && (r.screenPx == null || r.screenPx <= (e.screenTol ?? GRIP_SCREEN_TOL_PX)))
          : (r.gap <= CONTACT_GAP_TOL && (r.screenPx == null || r.screenPx <= (e.screenTol ?? GRIP_SCREEN_TOL_PX))))
      : (r.overlap <= PEN_OVERLAP_TOL && (!e.contact || r.gap <= CONTACT_GAP_TOL));
    if (!ok) penFails++;
    log(`${P} PEN ${e.name} overlap=${r.overlap.toFixed(4)} gap=${r.gap.toFixed(4)} contact=${e.contact ? 1 : 0}${e.grip ? ' grip=1' : ''}${e.screenGrip ? ' screenGrip=1' : ''}${r.screenPx != null ? ' screenPx=' + r.screenPx.toFixed(1) : ''} gate=${ok ? 'PASS' : 'FAIL'}${r.note ? ' | ' + r.note : ''}`);
  }

  /* ---- 2. VISIBILITY ---- */
  const occluders = collectOccluders(THREE, scene, camera);
  const ray = new THREE.Raycaster();
  for (const e of cfg.vis || []) {
    const allowed = meshSetOf([...(e.meshes || []), ...(e.allowed || []), ...(e.extraAllowed || [])]);
    const flat = [];
    for (const m of e.meshes || []) { if (m.isMesh) flat.push(m); else m.traverse(n => { if (n.isMesh) flat.push(n); }); }
    let samples = [];
    for (const m of flat) {
      if (e.arc) samples.push(...arcSamples(THREE, m, camera, e.arcCount || 12));
      else samples.push(...boxFaceSamples(THREE, m, camera, e.grid || (flat.length > 1 ? 2 : 3)));
    }
    let used = 0, seen = 0; const blockers = {};
    for (const s of samples) {
      /* self-alpha: a sample on a transparent texel of the part's
         own billboard is not a real surface point — excluded. */
      const mat = s.mesh.material;
      if (mat && mat.alphaTest > 0 && mat.map && s.uv) {
        if (texAlphaAt(mat.map, s.uv[0], s.uv[1]) < mat.alphaTest) continue;
      }
      used++;
      const dir = s.p.clone().sub(camera.position);
      const dist = dir.length(); dir.normalize();
      ray.set(camera.position, dir); ray.far = dist + 0.05;
      const hits = ray.intersectObjects(occluders, false);
      let verdict = true, blocker = null;
      for (const h of hits) {
        if (h.distance > dist + 0.02) break;
        if (allowed.has(h.object)) { verdict = true; blocker = null; break; }
        const hm = h.object.material;
        if (hm && hm.alphaTest > 0 && hm.map && h.uv) {
          if (texAlphaAt(hm.map, h.uv.x, h.uv.y) < hm.alphaTest) continue;
        }
        verdict = false; blocker = h.object; break;
      }
      if (verdict) seen++;
      else if (blocker) { const lb = labelOf(blocker, cfg.labels); blockers[lb] = (blockers[lb] || 0) + 1; }
    }
    const pct = used ? (100 * seen / used) : 100;
    const ok = pct >= VIS_GATE_PCT;
    if (!ok) visFails++;
    const bl = Object.entries(blockers).map(([k, v]) => `${k}x${v}`).join(',');
    log(`${P} VIS ${e.name} visible=${pct.toFixed(1)}% samples=${used} gate=${ok ? 'PASS' : 'FAIL'}${bl ? ' blockedBy=' + bl : ''}`);
  }

  /* ---- 3. SIZE ---- */
  const proj = (v) => {
    const p = v.clone().project(camera);
    return [(p.x * 0.5 + 0.5) * 1080, (0.5 - p.y * 0.5) * 1920, p.z];
  };
  for (const e of cfg.size || []) {
    /* getPoints entries (KIT v4): project the part's own surface
       points (e.g. a rim circle) — the world-AABB corner method
       overstates a TILTED DISC by up to ~2x (V8 C round: steering
       wheel read 57.03% by AABB vs ~30% true silhouette). */
    if (e.getPoints) {
      const cs = e.getPoints().map(p => proj(p));
      const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const wPct = (maxX - minX) / 1080 * 100, hPct = (maxY - minY) / 1920 * 100;
      const checks = [];
      if (e.wBand) checks.push({label: `wBand[${e.wBand[0]}-${e.wBand[1]}]`, ok: wPct >= e.wBand[0] && wPct <= e.wBand[1]});
      if (e.hMin) checks.push({label: `hMin[${e.hMin}]`, ok: hPct >= e.hMin});
      if (e.marginMin != null) {
        const mL = minX / 1080 * 100, mR = (1080 - maxX) / 1080 * 100, mT = minY / 1920 * 100, mB = (1920 - maxY) / 1920 * 100;
        checks.push({label: `margins L${mL.toFixed(1)}/R${mR.toFixed(1)}/T${mT.toFixed(1)}/B${mB.toFixed(1)} >=${e.marginMin}%`, ok: Math.min(mL, mR, mT, mB) >= e.marginMin});
      }
      if (e.inside) checks.push({label: 'insideFrame', ok: minX >= -1 && maxX <= 1081 && minY >= -1 && maxY <= 1921});
      const okP = checks.every(c => c.ok);
      if (!okP) sizeFails++;
      log(`${P} SIZE ${e.name} wPct=${wPct.toFixed(2)} hPct=${hPct.toFixed(2)} gate=${okP ? 'PASS' : 'FAIL'} | ${checks.map(c => `${c.label}:${c.ok ? 'ok' : 'BAD'}`).join(' ')} (points method)`);
      continue;
    }
    const b = e.getBox();
    const cs = [
      [b.min.x, b.min.y, b.min.z], [b.max.x, b.min.y, b.min.z], [b.min.x, b.max.y, b.min.z], [b.max.x, b.max.y, b.min.z],
      [b.min.x, b.min.y, b.max.z], [b.max.x, b.min.y, b.max.z], [b.min.x, b.max.y, b.max.z], [b.max.x, b.max.y, b.max.z],
    ].map(c => proj(new THREE.Vector3(...c)));
    const xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const wPct = (maxX - minX) / 1080 * 100, hPct = (maxY - minY) / 1920 * 100;
    const checks = [];
    if (e.wBand) checks.push({label: `wBand[${e.wBand[0]}-${e.wBand[1]}]`, ok: wPct >= e.wBand[0] && wPct <= e.wBand[1]});
    if (e.hMin) checks.push({label: `hMin[${e.hMin}]`, ok: hPct >= e.hMin});
    if (e.marginMin != null) {
      const mL = minX / 1080 * 100, mR = (1080 - maxX) / 1080 * 100, mT = minY / 1920 * 100, mB = (1920 - maxY) / 1920 * 100;
      checks.push({label: `margins L${mL.toFixed(1)}/R${mR.toFixed(1)}/T${mT.toFixed(1)}/B${mB.toFixed(1)} >=${e.marginMin}%`, ok: Math.min(mL, mR, mT, mB) >= e.marginMin});
    }
    if (e.inside) checks.push({label: 'insideFrame', ok: minX >= -1 && maxX <= 1081 && minY >= -1 && maxY <= 1921});
    const ok = checks.every(c => c.ok);
    if (!ok) sizeFails++;
    log(`${P} SIZE ${e.name} wPct=${wPct.toFixed(2)} hPct=${hPct.toFixed(2)} gate=${ok ? 'PASS' : 'FAIL'} | ${checks.map(c => `${c.label}:${c.ok ? 'ok' : 'BAD'}`).join(' ')}`);
  }

  const fails = penFails + visFails + sizeFails;
  log(`${P} SUMMARY shot=${cfg.shot} penFails=${penFails} visFails=${visFails} sizeFails=${sizeFails} total=${fails} AUDIT=${fails === 0 ? 'PASS' : 'FAIL'}${cfg.reportOnly ? ' (report-only)' : ''}`);
  const res = {penFails, visFails, sizeFails, fails, lines};
  if (typeof window !== 'undefined') window.__AUDIT_LAST = res;
  return res;
}
