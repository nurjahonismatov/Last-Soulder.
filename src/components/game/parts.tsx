import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mats, nightUniform } from "./materials";

export const noRay = () => null;
type V3 = [number, number, number];

export function Box({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean }) {
  return <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow raycast={noRay}><boxGeometry args={s} /></mesh>;
}
export function Cyl({ p, a, m, r, shadow = true }: { p: V3; a: [number, number, number, number]; m: THREE.Material; r?: V3; shadow?: boolean }) {
  return <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow raycast={noRay}><cylinderGeometry args={a} /></mesh>;
}
export function Sph({ p, r, m, seg = 10 }: { p: V3; r: number; m: THREE.Material; seg?: number }) {
  return <mesh position={p} material={m} castShadow raycast={noRay}><sphereGeometry args={[r, seg, seg]} /></mesh>;
}

const prismCache = new Map<string, THREE.BufferGeometry>();
export function GableRoof({ p, w, h, d, m, r }: { p: V3; w: number; h: number; d: number; m: THREE.Material; r?: V3 }) {
  const key = `${w}-${h}-${d}`;
  let g = prismCache.get(key);
  if (!g) {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
    g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    prismCache.set(key, g);
  }
  return <mesh position={p} rotation={r} geometry={g} material={m} castShadow receiveShadow raycast={noRay} />;
}

export function Crenels({ y, rad, n, m, size = 0.45 }: { y: number; rad: number; n: number; m: THREE.Material; size?: number }) {
  return <>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <Box key={i} p={[Math.cos(a) * rad, y, Math.sin(a) * rad]} s={[size, size * 1.2, size]} r={[0, -a, 0]} m={m} />; })}</>;
}

export function Smoke({ p, scale = 1 }: { p: V3; scale?: number }) {
  const g = useRef<THREE.Group>(null);
  const m = mats();
  useFrame((st) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      const t = (st.clock.elapsedTime * 0.35 + i / 5) % 1;
      c.position.set(Math.sin(t * 4 + i) * 0.3 * t, t * 4 * scale, t * 0.6);
      c.scale.setScalar((0.25 + t * 0.9) * scale);
    });
  });
  return <group ref={g} position={p}>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={m.smoke} raycast={noRay}><icosahedronGeometry args={[0.6, 0]} /></mesh>)}</group>;
}

export function Flame({ p, s = 1, light = false }: { p: V3; s?: number; light?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const lr = useRef<THREE.PointLight>(null);
  const off = useMemo(() => Math.random() * 10, []);
  useFrame((st) => {
    const t = st.clock.elapsedTime + off;
    const f = 0.85 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.08;
    if (ref.current) ref.current.scale.set(s * f, s * (1 + Math.sin(t * 9) * 0.15), s * f);
    if (lr.current) lr.current.intensity = (2 + nightUniform.value * 14) * f;
  });
  return <group position={p}>
    <mesh ref={ref} material={mats().fire} raycast={noRay}><coneGeometry args={[0.16, 0.5, 6]} /></mesh>
    {light && <pointLight ref={lr} color="#ff9a3c" distance={14} decay={1.6} position={[0, 0.4, 0]} />}
  </group>;
}

export function Torch({ p, light = false }: { p: V3; light?: boolean }) {
  const m = mats();
  return <group position={p}><Cyl p={[0, 0.8, 0]} a={[0.06, 0.08, 1.6, 5]} m={m.darkWood} /><Cyl p={[0, 1.62, 0]} a={[0.12, 0.08, 0.15, 6]} m={m.darkMetal} /><Flame p={[0, 1.9, 0]} light={light} /></group>;
}

export function Banner({ p, m }: { p: V3; m: THREE.Material }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((st) => { if (ref.current) ref.current.rotation.y = Math.sin(st.clock.elapsedTime * 2 + p[0]) * 0.25; });
  const mm = mats();
  return <group position={p}><Cyl p={[0, 1, 0]} a={[0.04, 0.04, 2, 4]} m={mm.darkWood} /><mesh ref={ref} position={[0.4, 1.6, 0]} material={m} raycast={noRay}><planeGeometry args={[0.8, 0.9]} /></mesh><Sph p={[0, 2.05, 0]} r={0.07} m={mm.gold} /></group>;
}

export function Group({ children, p, r }: { children: ReactNode; p?: V3; r?: V3 }) { return <group position={p} rotation={r}>{children}</group>; }
