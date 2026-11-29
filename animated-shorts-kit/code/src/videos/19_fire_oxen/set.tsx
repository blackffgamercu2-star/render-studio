// Fire Oxen set: the Jimo world (world.tsx) + the staged herd + the checklist
// props (silk / reeds / blades, driven by the grip + assembly systems in stage.ts)
// + the gag sticks, oriented to the camera each frame so they sit across the
// soldiers' mouths in every shot that uses them. No kit town/grocery geometry —
// this topic's world is the siege (work.md: topic first, the world follows).
import React from 'react';
import * as THREE from 'three';
import {JimoWorld, Ox, SilkProp, ReedProp, BladeProp} from './world';
import {MOOD} from './look';
import {Fx} from './fx';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: string};

const stickGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8);
const stickMat = new THREE.MeshToonMaterial({color: '#c9a44e'});

/** one stick between the teeth: centred on the head point, horizontal, facing the camera */
const GagStick: React.FC<{p: [number, number, number]; cam: THREE.Vector3}> = ({p, cam}) => {
  const yaw = Math.atan2(cam.x - p[0], cam.z - p[2]);
  return <mesh geometry={stickGeo} material={stickMat} position={[p[0] + Math.sin(yaw) * 0.15, p[1], p[2] + Math.cos(yaw) * 0.15]}
    rotation={[0, yaw, Math.PI / 2]} />;
};

export const SetBefore: React.FC<P> = ({f, st, cam}) => {
  // firelight: two real point lights ride the herd's centroid while tails burn
  const lit = st.oxen.filter((o) => (o.lit ?? 0) > 0.05);
  const cx = lit.length ? lit.reduce((a, o) => a + o.p[0], 0) / lit.length : 0;
  const cz = lit.length ? lit.reduce((a, o) => a + o.p[2], 0) / lit.length : 0;
  const glow = lit.length ? Math.min(1, lit.reduce((a, o) => a + (o.lit ?? 0), 0) / 4) : 0;
  return (<>
    <JimoWorld f={f} mood={MOOD(f)} gateOpen={st.gateOpen} chaos={st.chaos} banners={st.banners} />
    {st.oxen.map((o, i) => <Ox key={i} o={o} f={f} />)}
    {st.silkP && <SilkProp p={st.silkP.p} ry={st.silkP.ry} draped={st.silkP.draped} />}
    {st.reedsP && <ReedProp p={st.reedsP.p} ry={st.reedsP.ry} rz={st.reedsP.up ? 0 : 1.25} />}
    {st.bladesP.map((b) => <BladeProp key={b.id} p={b.p} ry={b.ry} />)}
    {st.gags.map((g, i) => <GagStick key={i} p={g} cam={cam} />)}
    {glow > 0 && <pointLight position={[cx, 2.0, cz]} intensity={30 * glow} distance={16} decay={1.8} color="#ff8a3a" />}
    <Fx ev={st.fx} f={f} />
  </>);
};
export const SetAfter: React.FC<P> = () => null;
