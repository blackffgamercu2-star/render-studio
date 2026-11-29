// TEMP split-gates driver: runs the engine gates' own checker functions section
// by section (same code paths as gates.ts; the FLOOR/CAMFACE loop is copied
// verbatim from gates.ts) and prints each section's verdict as it completes, so
// a verdict survives a killed run. Usage: SECTION=logic|floor|framing|grip.
import * as THREE from 'three';
import {TOTAL} from '../../engine/core/clock';
import {stage, velocities} from '../../engine/core/staging';
import {camAt, applyCam, oldF, charPts, ASPECT} from '../../engine/camera/camera';
import {check} from '../../engine/check/check_framing';
import {logic} from '../../engine/check/check_logic';
import {gripIssues} from '../../engine/check/check_grip';

const section = process.env.SECTION ?? 'all';
const HARD = new Set(['LOGIC', 'FLOOR', 'CAMIN', 'CAMFACE', 'CROP', 'OCCL', 'FGBLOCK', 'GRIP']);
const report = (name: string, issues: {kind: string; f: number; msg: string}[]) => {
  const hard = issues.filter((i) => HARD.has(i.kind));
  const groups = new Map<string, number>();
  for (const i of hard) groups.set(`${i.kind} ${i.msg.split(' ').slice(0, 2).join(' ')}`, (groups.get(i.kind) ?? 0) + 1);
  console.log(`SECTION ${name}: issues=${issues.length} hard=${hard.length}`);
  for (const i of hard.slice(0, 6)) console.log(`  HARD ${i.kind} f${i.f} ${i.msg}`);
};
if (section === 'logic' || section === 'all') report('logic', logic().map((i) => ({kind: 'LOGIC', f: i.f, msg: i.msg})));
if (section === 'floor' || section === 'all') {
  const out: {kind: string; f: number; msg: string}[] = [];
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  for (let fr = 0; fr < TOTAL; fr++) {
    const rt = fr / 30, f = oldF(rt), st = stage(f), vel = velocities(f, st), c = camAt(rt); applyCam(cam, c);
    st.people.forEach((p, i) => {
      if (!p.inCar && !p.sit && Math.abs(p.p[1]) > 0.02) out.push({kind: 'FLOOR', f: fr, msg: `${p.who} ${p.p[1] > 0 ? 'floating' : 'sunk'} y=${p.p[1].toFixed(2)}`});
      if (p.bg && Math.abs(p.p[0] - c.p.x) > 32) return;
      const q = charPts(p, f, c.p, vel[i]);
      if (q.basket && q.basket.y < -0.04) out.push({kind: 'FLOOR', f: fr, msg: `${p.who} basket sinks into the floor (bottom y=${q.basket.y.toFixed(2)})`});
      const d = q.head.distanceTo(c.p), n = q.head.clone().project(cam);
      if (d < 0.5 && n.z < 1 && Math.abs(n.x) < 1.3 && Math.abs(n.y) < 1.3) out.push({kind: 'CAMFACE', f: fr, msg: `camera ${d.toFixed(2)} m from ${p.who}'s head`});
    });
    st.carts.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', f: fr, msg: `cart ${j} y=${k.p[1].toFixed(2)}`}); });
    st.cars.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', f: fr, msg: `car ${j} y=${k.p[1].toFixed(2)}`}); });
  }
  report('floor', out);
}
if (section === 'framing' || section === 'all') report('framing', check(2, 0, TOTAL).map((i) => ({kind: i.kind, f: i.f, msg: i.msg})));
if (section === 'grip' || section === 'all') report('grip', gripIssues(2).map((i) => ({kind: 'GRIP', f: i.f, msg: i.msg})));
console.log('SECTION DONE', section);
