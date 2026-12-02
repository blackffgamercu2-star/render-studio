/* ================================================================
   PERFECT KIT — physics.js  (NEW in Kit v3, 2026-12-02)
   Abid's #1 complaint, verbatim sense: "Sabse badi problem physics
   nahi hai — kursi me kamar ghus gaya hai, gaadi me baitha hai to
   kaisa baitha hai, kaha dekhna chahiye; road aur tyre ki pakad,
   haath se cheezon ki pakad — repos se dekh kar fix karo."

   Repo grounding:
   - threejs-skills physics/jolt-driving: a wheel is placed at its
     mount MINUS the suspension rest length; the tyre's contact patch
     is what grounds the vehicle (wheelContacts), never the body.
     Kit wheel outer radius = 0.92 per unit s (torus 0.66 + tube
     0.26), so hub centre == surface + 0.92*s at rest.
   - threejs-skills character/character-model: limbs hang from
     JOINTS (hip / knee / shoulder). A seated pose is solved FROM
     THE HIP JOINT — pelvis position first, legs follow.
   - custom-skills character-body-movement: the object shapes the
     grip; contact shadows where fingers touch; feet planted
     world-fixed, never gliding/floating.

   LOCKED CONTACT RULES (v3):
   1. SITTING = ZERO PENETRATION. Pelvis bottom rests exactly ON the
      seat surface (fabric top / cushion top). Solve order:
        hipY = surfaceY - legMinY        (feet flat on the surface)
        seatTopY = hipY + pelvisMinY     (pelvis ON the seat)
      where legMinY / pelvisMinY are the character's measured Box3
      minima relative to its group origin (negative numbers). If the
      seat's own height disagrees, RESIZE/MOVE THE SEAT (or the
      vehicle's cushion in vehicle.js), never sink the character.
      L1 seated reference (MEASURED on the real rig, V6 round):
        legMin ~= -0.3025 * S, pelvisMin ~= -0.135 * S
      (texture-plane + ink extents included — a hand-derived pair,
      -0.252 / -0.079, under-read both and sank a driver 0.08 into
      his cushion). Still MEASURE with partMinY() per character.
   2. FEET FLAT. Standing or seated, both soles on the surface plane
      (|diff| <= 0.01 m), contact shadow underneath.
   3. TYRE CONTACT. Every wheel: centreY - 0.92*s*scale - surfaceY
      must be |diff| <= 0.01 m. groundVehicle() enforces it by
      nudging each wheel at its mount (suspension compression),
      which is also how a crashed car's wheels stay grounded while
      its body tilts. A loose tyre is placed by its Box3 bottom.
   4. GAZE. Every character looks at what the beat is about, set via
      the L1 build opts (turn = head/face yaw, look = eye shift):
      planter -> the approaching car / his tree; tow guy -> the
      tree/road where crashes happen; driver -> straight ahead at
      the road/tree through the windshield. Never default-to-camera.
   5. GRIPS AFTER SEATS. Any seat move invalidates arm reach: re-run
      the grip solver AFTER seating, and log the screen gap
      (target <= ~3 px). Move the seat/wheel relationship if reach
      falls short — never stretch an arm.

   All helpers take THREE first (kit convention) and LOG their
   measurements with console.log so a proof render carries its own
   numbers (same pattern as the GRIP01 solver log).
   ================================================================ */

export const WHEEL_OUTER_R_PER_S = 0.92;   // torus R 0.66 + tube 0.26, per unit wheel scale s
export const CONTACT_TOL_M = 0.01;
export const L1_SEATED_REF = {legMinPerS: -0.3025, pelvisMinPerS: -0.135}; /* measured, V6 */

/* Box3 minimum Y of an object, in world units (call after
   updateMatrixWorld). For a character part measured with the group
   at y=0 this is the offset relative to the group origin. */
export function partMinY(THREE, obj) {
  return new THREE.Box3().setFromObject(obj, true).min.y;
}
export function partMaxY(THREE, obj) {
  return new THREE.Box3().setFromObject(obj, true).max.y;
}

/* The seat solve (rule 1). legMinY/pelvisMinY are measured minima
   relative to the character group origin (negative). Returns the
   group Y that puts feet flat, and the seat-surface Y the pelvis
   then needs — the seat must be built/scaled to that height. */
export function seatSolve(surfaceY, legMinY, pelvisMinY) {
  const hipY = surfaceY - legMinY;
  return {hipY, seatTopY: hipY + pelvisMinY};
}

/* Surface height under a world (x,z): raycast straight down onto a
   specific mesh (e.g. a chair's seat fabric). Returns world Y or
   null. The mesh's world matrix must be current. */
export function surfaceTopAt(THREE, mesh, worldX, worldZ) {
  const rc = new THREE.Raycaster(new THREE.Vector3(worldX, 50, worldZ), new THREE.Vector3(0, -1, 0), 0, 100);
  const hit = rc.intersectObject(mesh, false)[0];
  return hit ? hit.point.y : null;
}

/* Place any object so its Box3 bottom rests exactly on surfaceY
   (loose tyres, props). Returns the applied shift. */
export function placeOnSurface(THREE, obj, surfaceY, label = 'obj') {
  obj.updateWorldMatrix(true, true);
  const minY = partMinY(THREE, obj);
  const shift = surfaceY - minY;
  obj.position.y += shift;
  obj.updateWorldMatrix(true, true);
  const after = partMinY(THREE, obj);
  console.log(`CONTACT ${label} bottomDiff=${(after - surfaceY).toFixed(4)}m (shift ${shift >= 0 ? '+' : ''}${shift.toFixed(3)})`);
  return shift;
}

/* Enforce rule 3 on a kit vehicle. vehicle.userData.wheels =
   [{mesh, s}] (vehicle.js v3). Each wheel is nudged along its
   parent-frame Y (suspension travel) until its tyre bottom touches
   surfaceY. Logs one line per wheel with the FINAL diff.
   KIT v4 (V8 audit round): convergence is on the MEASURED Box3
   bottom — the rendered surface — not the v3 centre-minus-radius
   formula. The formula misjudges tilted + non-uniformly scaled
   chains (the crashed sedan's tyres sat 12-22 mm INTO the road by
   Box3 while the formula read 0.0000) and ignores torus vertex
   quantization (the tow truck's rendered bottom floats ~4 mm
   above the ideal torus bottom at the formula height). Passes
   iterate the Box3 minimum to |diff| <= 0.0003 m; the gain is the
   parent chain's world Y response, clamped for safety. */
export function groundVehicle(THREE, vehicle, surfaceY, label = 'vehicle', quiet = false) {
  const wheels = vehicle.userData.wheels || [];
  vehicle.updateWorldMatrix(true, true);
  for (let pass = 0; pass < 6; pass++) {
    for (const w of wheels) {
      const b = new THREE.Box3().setFromObject(w.mesh, true);
      const diff = b.min.y - surfaceY;
      if (Math.abs(diff) > 0.0003) {
        const gain = Math.min(2.5, Math.max(0.4, w.mesh.parent ? w.mesh.parent.matrixWorld.elements[5] : 1));
        w.mesh.position.y -= diff / gain;
      }
    }
    vehicle.updateWorldMatrix(true, true);
  }
  wheels.forEach((w, i) => {
    const diff = new THREE.Box3().setFromObject(w.mesh, true).min.y - surfaceY;
    if (!quiet) console.log(`WHEEL ${label}[${i}] contactDiff=${diff >= 0 ? '+' : ''}${diff.toFixed(4)}m`);
  });
  return wheels.length;
}

/* Screen-space distance (px, 1080x1920 page) between two world
   points — the grip-gap measure used by the L1 applyGrip log. */
export function screenDistPx(THREE, camera, a, b, W = 1080, H = 1920) {
  const p = (v) => { const q = v.clone().project(camera); return [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H]; };
  const pa = p(a), pb = p(b);
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
}
