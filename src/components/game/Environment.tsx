import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { G, settings } from "@/game/state";
import { MAP_HALF } from "@/game/world";
import { addWind, mats, windUniform } from "./materials";
import { reg } from "./registry";
import { mulberry32 } from "@/game/noise";

const noRay = () => null;

export function Terrain() {
  const w = G.world;
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const seg = 200;
    const g = new THREE.PlaneGeometry(MAP_HALF * 2 + 40, MAP_HALF * 2 + 40, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const grassA = new THREE.Color("#4f7a2c"), grassB = new THREE.Color("#7a8f3a"), dirt = new THREE.Color("#6b5236"), rock = new THREE.Color("#6f6a64"), sand = new THREE.Color("#a99a72"), snow = new THREE.Color("#e8eef2"), forest = new THREE.Color("#2f4f1f");
    const rnd = mulberry32(w.seed);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = w.height(x, z);
      p.setY(i, h);
      const sl = Math.abs(w.height(x + 1, z) - h) + Math.abs(w.height(x, z + 1) - h);
      const r = Math.hypot(x, z);
      c.copy(grassA).lerp(grassB, (Math.sin(x * 0.11) * Math.cos(z * 0.09) + 1) * 0.35 + rnd() * 0.15);
      if (r > 40) c.lerp(forest, Math.min(1, (r - 40) / 30) * 0.6);
      if (r < 30) c.lerp(dirt, Math.max(0, 0.45 - Math.abs(r - 14) * 0.03) * (0.6 + rnd() * 0.4));
      if (h < 0.7) c.lerp(sand, Math.min(1, (0.7 - h) * 1.2));
      if (h < -0.3) c.lerp(dirt, 0.6);
      if (sl > 0.9) c.lerp(rock, Math.min(1, (sl - 0.9) * 1.2));
      if (h > 16) c.lerp(rock, Math.min(1, (h - 16) / 4));
      if (h > 24) c.lerp(snow, Math.min(1, (h - 24) / 4));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [w]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, map: mats().ground, roughness: 0.95 }), []);
  useEffect(() => { reg.terrain = ref.current; return () => { reg.terrain = null; }; }, [geo]);
  return <mesh ref={ref} geometry={geo} material={mat} receiveShadow />;
}

export function Water() {
  const m = mats();
  useFrame((_, dt) => { m.waterN.offset.x += dt * 0.01; m.waterN.offset.y += dt * 0.006; });
  return <mesh rotation-x={-Math.PI / 2} position-y={0} material={m.water} raycast={noRay} receiveShadow>
    <planeGeometry args={[MAP_HALF * 2 + 40, MAP_HALF * 2 + 40]} />
  </mesh>;
}

function jag(g: THREE.BufferGeometry, amt: number, seed: number) {
  const r = mulberry32(seed);
  const p = g.attributes.position as THREE.BufferAttribute;
  const map = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let v = map.get(k); if (v === undefined) { v = (r() - 0.5) * amt; map.set(k, v); }
    p.setXYZ(i, p.getX(i) * (1 + v), p.getY(i) + v * 0.5, p.getZ(i) * (1 + v));
  }
  g.computeVertexNormals();
  return g;
}

export function Forest() {
  const w = G.world;
  const m = mats();
  const refs = { pt: useRef<THREE.InstancedMesh>(null), pf: useRef<THREE.InstancedMesh>(null), ot: useRef<THREE.InstancedMesh>(null), of: useRef<THREE.InstancedMesh>(null) };
  const { pineTrunk, pineFol, oakTrunk, oakFol, folMat, folMat2, pines, oaks } = useMemo(() => {
    const pineTrunk = new THREE.CylinderGeometry(0.16, 0.32, 3, 7).translate(0, 1.5, 0);
    const cones = [0, 1, 2, 3].map((i) => jag(new THREE.ConeGeometry(1.9 - i * 0.38, 2.4, 9, 2).translate(0, 2.2 + i * 1.25, 0), 0.22, i + 1));
    const pineFol = mergeGeometries(cones)!;
    const oakTrunk = mergeGeometries([
      new THREE.CylinderGeometry(0.22, 0.42, 3.2, 8).translate(0, 1.6, 0),
      new THREE.CylinderGeometry(0.08, 0.14, 1.6, 5).rotateZ(0.9).translate(0.6, 2.8, 0),
      new THREE.CylinderGeometry(0.08, 0.14, 1.6, 5).rotateZ(-0.8).translate(-0.6, 2.9, 0.2),
    ])!;
    const blobs = [[0, 4, 0, 1.7], [1.1, 3.6, 0.3, 1.2], [-1, 3.7, -0.4, 1.3], [0.2, 4.9, 0.4, 1.1], [-0.3, 3.4, 1, 1.0]].map(([x, y, z, r], i) => jag(new THREE.IcosahedronGeometry(r!, 1).translate(x!, y!, z!), 0.25, i + 9));
    const oakFol = mergeGeometries(blobs)!;
    const folMat = new THREE.MeshStandardMaterial({ color: "#ffffff", map: m.leaves, roughness: 0.85, flatShading: true });
    const folMat2 = new THREE.MeshStandardMaterial({ color: "#ffffff", map: m.leaves, roughness: 0.8, flatShading: true });
    addWind(folMat, 0.012); addWind(folMat2, 0.01);
    const pines: number[] = [], oaks: number[] = [];
    w.trees.forEach((t, i) => (t.kind === 0 ? pines : oaks).push(i));
    return { pineTrunk, pineFol, oakTrunk, oakFol, folMat, folMat2, pines, oaks };
  }, [w, m]);

  const lastV = useRef(-1);
  useFrame(() => {
    if (lastV.current === G.treeVersion) return;
    const init = lastV.current < 0;
    lastV.current = G.treeVersion;
    const o = new THREE.Object3D(); const col = new THREE.Color();
    const fill = (ids: number[], trunk: THREE.InstancedMesh | null, fol: THREE.InstancedMesh | null, pine: boolean) => {
      if (!trunk || !fol) return;
      ids.forEach((ti, k) => {
        const t = w.trees[ti]!; const alive = (G.treeHp[ti] ?? 0) > 0;
        o.position.set(t.x, w.height(t.x, t.z) - 0.1, t.z); o.rotation.set(0, t.rot, 0);
        o.scale.set(t.s, alive ? t.s * (pine ? 1.25 : 1) : 0.12, t.s); o.updateMatrix(); trunk.setMatrixAt(k, o.matrix);
        o.scale.setScalar(alive ? t.s : 0); if (alive) o.scale.y = t.s * (pine ? 1.2 : 1); o.updateMatrix(); fol.setMatrixAt(k, o.matrix);
        if (init) {
          const v = (Math.sin(ti * 12.9898) * 43758.5453) % 1;
          if (pine) col.setHSL(0.3 + v * 0.04, 0.45, 0.17 + Math.abs(v) * 0.06); else col.setHSL(0.2 + v * 0.07, 0.5, 0.24 + Math.abs(v) * 0.08);
          fol.setColorAt(k, col);
        }
      });
      trunk.instanceMatrix.needsUpdate = true; fol.instanceMatrix.needsUpdate = true;
      if (fol.instanceColor) fol.instanceColor.needsUpdate = true;
      fol.computeBoundingSphere(); trunk.computeBoundingSphere();
    };
    fill(pines, refs.pt.current, refs.pf.current, true);
    fill(oaks, refs.ot.current, refs.of.current, false);
  });
  const sh = settings.quality !== "low";
  return <group>
    <instancedMesh ref={refs.pt} args={[pineTrunk, m.barkM, pines.length]} castShadow={sh} receiveShadow raycast={noRay} />
    <instancedMesh ref={refs.pf} args={[pineFol, folMat, pines.length]} castShadow={sh} receiveShadow raycast={noRay} />
    <instancedMesh ref={refs.ot} args={[oakTrunk, m.barkM, oaks.length]} castShadow={sh} receiveShadow raycast={noRay} />
    <instancedMesh ref={refs.of} args={[oakFol, folMat2, oaks.length]} castShadow={sh} receiveShadow raycast={noRay} />
  </group>;
}

export function Grass() {
  const w = G.world;
  const count = { low: 0, medium: 9000, high: 18000, ultra: 32000 }[settings.quality];
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geo, mat } = useMemo(() => {
    const blade = new THREE.PlaneGeometry(0.12, 0.7, 1, 3).translate(0, 0.35, 0);
    const p = blade.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y / 0.75)); p.setZ(i, y * y * 0.25); }
    const b2 = blade.clone().rotateY(Math.PI / 3), b3 = blade.clone().rotateY(-Math.PI / 3);
    const geo = mergeGeometries([blade, b2, b3])!;
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, roughness: 0.9 });
    addWind(mat, 0.35);
    return { geo, mat };
  }, []);
  useEffect(() => {
    const im = ref.current; if (!im) return;
    const r = mulberry32(w.seed + 99); const o = new THREE.Object3D(); const c = new THREE.Color();
    let n = 0;
    for (let tries = 0; n < count && tries < count * 4; tries++) {
      const x = (r() * 2 - 1) * 80, z = (r() * 2 - 1) * 80;
      const h = w.height(x, z);
      if (h < 0.5 || h > 9) continue;
      if (Math.hypot(x, z) < 9) continue;
      o.position.set(x, h - 0.05, z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(1, 0.6 + r() * 1.1, 1); o.updateMatrix();
      im.setMatrixAt(n, o.matrix);
      c.setHSL(0.2 + r() * 0.08, 0.5, 0.22 + r() * 0.14); im.setColorAt(n, c);
      n++;
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [w, count]);
  useFrame((st) => { windUniform.value = st.clock.elapsedTime * (G.weather === "storm" || G.weather === "heavyrain" ? 1.8 : 1); });
  if (!count) return null;
  return <instancedMesh ref={ref} args={[geo, mat, count]} receiveShadow raycast={noRay} />;
}

export function Rocks() {
  const w = G.world;
  const m = mats();
  const types = ["stone", "iron", "crystal"] as const;
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const data = useMemo(() => {
    const rockGeo = jag(new THREE.DodecahedronGeometry(1, 1), 0.35, 5);
    const crystalGeo = mergeGeometries([0, 1, 2, 3, 4].map((i) => new THREE.OctahedronGeometry(0.45, 0).scale(1, 2.6, 1).rotateZ((i - 2) * 0.35).rotateY(i * 1.3).translate((i - 2) * 0.25, 0.9, (i % 2) * 0.3)))!;
    const stoneM = new THREE.MeshStandardMaterial({ map: mats().ground, color: "#8b8680", roughness: 0.9, flatShading: true });
    const ironM = new THREE.MeshStandardMaterial({ color: "#5d4a40", roughness: 0.6, metalness: 0.5, flatShading: true });
    return { rockGeo, crystalGeo, stoneM, ironM, idx: types.map((t) => w.rocks.map((r, i) => (r.type === t ? i : -1)).filter((i) => i >= 0)) };
  }, [w]);
  const lastV = useRef(-1);
  useFrame(() => {
    if (lastV.current === G.rockVersion) return;
    lastV.current = G.rockVersion;
    const o = new THREE.Object3D();
    data.idx.forEach((ids, ti) => {
      const im = refs[ti]!.current; if (!im) return;
      ids.forEach((ri, k) => {
        const r = w.rocks[ri]!; const alive = (G.rockAmt[ri] ?? 0) > 0;
        o.position.set(r.x, w.height(r.x, r.z) + (ti === 2 ? 0 : 0.2), r.z); o.rotation.set(ti === 2 ? 0 : r.rot * 0.3, r.rot, 0);
        o.scale.set(r.s * 1.2, r.s * (ti === 2 ? 1 : 0.8), r.s); if (!alive) o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    });
  });
  return <group>
    <instancedMesh ref={refs[0]} args={[data.rockGeo, data.stoneM, Math.max(1, data.idx[0]!.length)]} castShadow receiveShadow raycast={noRay} />
    <instancedMesh ref={refs[1]} args={[data.rockGeo, data.ironM, Math.max(1, data.idx[1]!.length)]} castShadow receiveShadow raycast={noRay} />
    <instancedMesh ref={refs[2]} args={[data.crystalGeo, m.crystal, Math.max(1, data.idx[2]!.length)]} raycast={noRay} />
    {/* iron ore veins */}
    {data.idx[1]!.filter((_, i) => i % 2 === 0).map((ri) => { const r = w.rocks[ri]!; return <mesh key={ri} position={[r.x, w.height(r.x, r.z) + 0.9 * r.s, r.z]} material={m.gold} raycast={noRay}><icosahedronGeometry args={[0.18 * r.s, 0]} /></mesh>; })}
  </group>;
}

export function Landmarks() {
  const w = G.world; const m = mats();
  return <group>
    {w.ruins.map((r, i) => {
      const h = w.height(r.x, r.z);
      return <group key={i} position={[r.x, h, r.z]} rotation-y={i}>
        {[0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2; const ht = k % 3 === 0 ? 1.2 : 3.5 - (k % 2); return <mesh key={k} position={[Math.cos(a) * 3, ht / 2, Math.sin(a) * 3]} material={m.darkStone} castShadow raycast={noRay}><cylinderGeometry args={[0.35, 0.42, ht, 8]} /></mesh>; })}
        <mesh position={[0, 0.15, 0]} material={m.darkStone} receiveShadow raycast={noRay}><cylinderGeometry args={[3.6, 3.8, 0.3, 12]} /></mesh>
        <mesh position={[0, 3.2, 1.5]} rotation-z={0.1} material={m.darkStone} castShadow raycast={noRay}><boxGeometry args={[4.5, 0.5, 0.8]} /></mesh>
      </group>;
    })}
    <group>
      {w.spawns.map((s, i) => {
        const h = w.height(s.x, s.z);
        return <group key={i} position={[s.x, h, s.z]} rotation-y={Math.atan2(-s.x, -s.z)}>
          {/* cave mouth */}
          <mesh position={[0, 1.5, -2.5]} material={m.darkStone} castShadow raycast={noRay}><torusGeometry args={[3, 1.4, 6, 10, Math.PI]} /></mesh>
          <mesh position={[0, 1.2, -3]} material={m.dark} raycast={noRay}><circleGeometry args={[2.6, 16, 0, Math.PI]} /></mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={0.08} raycast={noRay}><ringGeometry args={[2, 3.2, 32]} /><meshBasicMaterial color="#9b3dff" transparent opacity={0.55} toneMapped={false} /></mesh>
          <pointLight color="#8a3dff" intensity={18} distance={14} position={[0, 2, 0]} />
        </group>;
      })}
    </group>
  </group>;
}
