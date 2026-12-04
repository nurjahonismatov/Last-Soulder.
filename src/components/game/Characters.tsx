import { memo, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ENEMIES, UNITS, type EnemyType, type UnitType } from "@/game/config";
import { G, ui } from "@/game/state";
import { mats } from "./materials";
import { HealthBar } from "./HealthBar";
import { noRay } from "./parts";

const matCache = new Map<string, THREE.Material>();
function col(c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const k = c + JSON.stringify(o);
  let m = matCache.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }); matCache.set(k, m); }
  return m;
}
const glow = (c: string) => { const k = "glow" + c; let m = matCache.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); matCache.set(k, m); } return m; };

type Look = { body: string; legs: string; skin: string; helm?: "cap" | "helm" | "hood" | "great" | "none"; weapon: "axe" | "sword" | "bow" | "staff" | "mace" | "claws" | "spear" | "none"; shield?: "round" | "tower"; scale?: number; hunch?: number; eyes?: string; bulk?: number };
const UNIT_LOOK: Record<UnitType, Look> = {
  worker: { body: "#8a6a3e", legs: "#4b3b2a", skin: "#e0b48c", helm: "cap", weapon: "axe" },
  swordsman: { body: "#8e1f22", legs: "#3a3a40", skin: "#e0b48c", helm: "helm", weapon: "sword", shield: "round" },
  archer: { body: "#2f5a2a", legs: "#4b3b2a", skin: "#e0b48c", helm: "hood", weapon: "bow" },
  guardian: { body: "#7c8590", legs: "#4a4f57", skin: "#e0b48c", helm: "great", weapon: "mace", shield: "tower", bulk: 1.25 },
  mage: { body: "#3b2a7a", legs: "#2a1f55", skin: "#e0b48c", helm: "hood", weapon: "staff" },
  rider: { body: "#8e1f22", legs: "#3a3a40", skin: "#e0b48c", helm: "helm", weapon: "spear" },
};
const ENEMY_LOOK: Record<EnemyType, Look> = {
  zombie: { body: "#4d5a3c", legs: "#3a3328", skin: "#7d9b6a", helm: "none", weapon: "claws", hunch: 0.35, eyes: "#ff3b1f" },
  runner: { body: "#3d2f2a", legs: "#2a201c", skin: "#5c4a40", helm: "none", weapon: "claws", hunch: 0.7, eyes: "#ffd21f" },
  armored: { body: "#4a4f57", legs: "#2e3238", skin: "#6b7d5c", helm: "great", weapon: "sword", shield: "round", hunch: 0.15, eyes: "#ff3b1f" },
  brute: { body: "#5a6b3a", legs: "#3d4a28", skin: "#6f8a4a", helm: "none", weapon: "mace", hunch: 0.3, eyes: "#ff7a1f", bulk: 1.5 },
  wraith: { body: "#1d1830", legs: "#1d1830", skin: "#b9a8ff", helm: "hood", weapon: "claws", eyes: "#7df9ff" },
  boss: { body: "#3b2a1c", legs: "#2b1e14", skin: "#4a3a26", helm: "none", weapon: "claws", hunch: 0.2, eyes: "#ff2200", bulk: 1.4 },
};

// Animated humanoid; refs updated by parent per frame
function Humanoid({ look, rig }: { look: Look; rig: React.RefObject<Record<string, THREE.Object3D | null>> }) {
  const m = mats();
  const bulk = look.bulk ?? 1;
  const set = (k: string) => (o: THREE.Object3D | null) => { rig.current[k] = o; };
  const body = col(look.body), legs = col(look.legs), skin = col(look.skin);
  return <group ref={set("root")}>
    <group ref={set("legL")} position={[-0.14 * bulk, 0.75, 0]}><mesh position-y={-0.37} material={legs} castShadow raycast={noRay}><boxGeometry args={[0.17 * bulk, 0.75, 0.2]} /></mesh></group>
    <group ref={set("legR")} position={[0.14 * bulk, 0.75, 0]}><mesh position-y={-0.37} material={legs} castShadow raycast={noRay}><boxGeometry args={[0.17 * bulk, 0.75, 0.2]} /></mesh></group>
    <group ref={set("torso")} position-y={0.75}>
      <mesh position-y={0.32} material={body} castShadow raycast={noRay}><boxGeometry args={[0.5 * bulk, 0.66, 0.3 * bulk]} /></mesh>
      <mesh position-y={0.04} material={m.darkWood} raycast={noRay}><boxGeometry args={[0.52 * bulk, 0.08, 0.32 * bulk]} /></mesh>
      <group position-y={0.82}>
        <mesh material={skin} castShadow raycast={noRay}><sphereGeometry args={[0.17, 10, 8]} /></mesh>
        {look.helm === "cap" && <mesh position-y={0.08} material={col("#6b4a2a")} raycast={noRay}><sphereGeometry args={[0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>}
        {look.helm === "helm" && <><mesh position-y={0.05} material={m.metal} raycast={noRay}><sphereGeometry args={[0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 1.8]} /></mesh><mesh position={[0, 0.25, 0]} material={m.banner} raycast={noRay}><boxGeometry args={[0.04, 0.12, 0.25]} /></mesh></>}
        {look.helm === "hood" && <mesh position-y={0.04} material={body} raycast={noRay}><coneGeometry args={[0.22, 0.5, 8]} /></mesh>}
        {look.helm === "great" && <mesh material={m.metal} raycast={noRay}><cylinderGeometry args={[0.2, 0.2, 0.36, 10]} /></mesh>}
        {look.eyes && <>{[-0.06, 0.06].map((x) => <mesh key={x} position={[x, 0.02, 0.16]} material={glow(look.eyes!)} raycast={noRay}><sphereGeometry args={[0.035, 6, 4]} /></mesh>)}</>}
      </group>
      <group ref={set("armL")} position={[-0.32 * bulk, 0.6, 0]}>
        <mesh position-y={-0.28} material={body} castShadow raycast={noRay}><boxGeometry args={[0.14 * bulk, 0.6, 0.15]} /></mesh>
        {look.shield === "round" && <mesh position={[-0.08, -0.35, 0.12]} rotation-y={Math.PI / 2} material={m.wood} raycast={noRay}><cylinderGeometry args={[0.3, 0.3, 0.05, 12]} /></mesh>}
        {look.shield === "tower" && <mesh position={[-0.1, -0.35, 0.15]} material={m.metal} raycast={noRay}><boxGeometry args={[0.06, 0.9, 0.55]} /></mesh>}
        {look.weapon === "bow" && <mesh position={[0, -0.55, 0.1]} rotation-x={Math.PI / 2} material={m.darkWood} raycast={noRay}><torusGeometry args={[0.45, 0.025, 4, 12, Math.PI]} /></mesh>}
      </group>
      <group ref={set("armR")} position={[0.32 * bulk, 0.6, 0]}>
        <mesh position-y={-0.28} material={body} castShadow raycast={noRay}><boxGeometry args={[0.14 * bulk, 0.6, 0.15]} /></mesh>
        <group position={[0, -0.55, 0.05]} rotation-x={Math.PI / 2}>
          {look.weapon === "axe" && <><mesh position-y={0.25} material={m.darkWood} raycast={noRay}><cylinderGeometry args={[0.025, 0.025, 0.7, 4]} /></mesh><mesh position={[0.08, 0.52, 0]} material={m.metal} raycast={noRay}><boxGeometry args={[0.18, 0.14, 0.03]} /></mesh></>}
          {look.weapon === "sword" && <><mesh position-y={0.45} material={m.metal} raycast={noRay}><boxGeometry args={[0.06, 0.8, 0.02]} /></mesh><mesh position-y={0.05} material={m.gold} raycast={noRay}><boxGeometry args={[0.22, 0.04, 0.04]} /></mesh></>}
          {look.weapon === "mace" && <><mesh position-y={0.3} material={m.darkWood} raycast={noRay}><cylinderGeometry args={[0.03, 0.03, 0.7, 4]} /></mesh><mesh position-y={0.65} material={m.darkMetal} raycast={noRay}><icosahedronGeometry args={[0.13 * bulk, 0]} /></mesh></>}
          {look.weapon === "staff" && <><mesh position-y={0.2} material={m.darkWood} raycast={noRay}><cylinderGeometry args={[0.025, 0.03, 1.4, 4]} /></mesh><mesh position-y={0.95} material={m.crystal} raycast={noRay}><octahedronGeometry args={[0.1, 0]} /></mesh></>}
          {look.weapon === "spear" && <><mesh position-y={0.4} material={m.darkWood} raycast={noRay}><cylinderGeometry args={[0.025, 0.025, 1.8, 4]} /></mesh><mesh position-y={1.35} material={m.metal} raycast={noRay}><coneGeometry args={[0.06, 0.25, 4]} /></mesh></>}
          {look.weapon === "claws" && <mesh position-y={0.08} material={glow("#ddd")} raycast={noRay}><coneGeometry args={[0.06, 0.2, 4]} /></mesh>}
        </group>
      </group>
    </group>
  </group>;
}

function animate(rig: Record<string, THREE.Object3D | null>, st: { moving: boolean; run: boolean; attack: number; work: string; t: number; hunch: number }) {
  const { legL, legR, armL, armR, torso } = rig;
  if (!legL || !legR || !armL || !armR || !torso) return;
  const f = st.run ? 11 : 7.5;
  const sw = st.moving ? Math.sin(st.t * f) * (st.run ? 0.9 : 0.6) : 0;
  legL.rotation.x = sw; legR.rotation.x = -sw;
  armL.rotation.x = -sw * 0.7; armR.rotation.x = sw * 0.7;
  torso.rotation.x = st.hunch + (st.run ? 0.15 : 0);
  torso.position.y = 0.75 + (st.moving ? Math.abs(Math.sin(st.t * f)) * 0.05 : Math.sin(st.t * 2) * 0.01);
  if (st.work === "chop" || st.work === "mine" || st.work === "work") {
    const k = Math.sin(st.t * 8);
    armR.rotation.x = -1.6 + k * 1.1; armL.rotation.x = -1.2 + k * 0.6;
  }
  if (st.attack < 0.4) { const a = st.attack / 0.4; armR.rotation.x = -2.4 + a * 2.6; }
  else if (st.work === "attack") armR.rotation.x = -0.6;
}

export const UnitView = memo(function UnitView({ id }: { id: number }) {
  const u0 = G.units.find((u) => u.id === id);
  const type = u0?.type ?? "worker";
  const look = UNIT_LOOK[type];
  const g = useRef<THREE.Group>(null);
  const rig = useRef<Record<string, THREE.Object3D | null>>({});
  const ring = useRef<THREE.Mesh>(null);
  const carry = useRef<THREE.Mesh>(null);
  const mount = useRef<THREE.Group>(null);
  const getHp = useMemo(() => () => { const u = G.units.find((q) => q.id === id); return u ? { hp: u.hp, max: u.maxHp, show: u.hp < u.maxHp || ui.selUnits.includes(id) } : null; }, [id]);
  useFrame((_, dt) => {
    const u = G.units.find((q) => q.id === id);
    if (!u || !g.current) return;
    u.anim += dt;
    const gy = u.garrison >= 0 ? u.y + (G.buildings.find((b) => b.id === u.garrison)?.type === "watchtower" ? 6.2 : 7.4) : u.y;
    g.current.position.set(u.x, gy, u.z);
    g.current.rotation.y = u.face;
    const atk = u.state === "attack" ? u.anim : 9;
    animate(rig.current, { moving: u.moving, run: u.state === "run" || type === "rider", attack: atk, work: u.state, t: G.time + id, hunch: 0 });
    if (ring.current) ring.current.visible = ui.selUnits.includes(id);
    if (carry.current) { carry.current.visible = u.carry > 0; carry.current.material = u.carryRes === "wood" ? mats().barkM : u.carryRes === "crystal" ? mats().crystal : mats().darkStone; }
    if (mount.current) { const t = G.time * 10; mount.current.children.forEach((c, i) => { if (i < 4) c.rotation.x = u.moving ? Math.sin(t + (i % 2) * Math.PI) * 0.7 : 0; }); }
  });
  if (!u0) return null;
  const s = type === "guardian" ? 1.1 : 1;
  return <group ref={g}>
    <group scale={s} position-y={type === "rider" ? 1.0 : 0}><Humanoid look={look} rig={rig} /></group>
    {type === "rider" && <group ref={mount}>
      {[[-0.25, -0.5], [0.25, -0.5], [-0.25, 0.6], [0.25, 0.6]].map(([x, z], i) => <group key={i} position={[x!, 0.9, z!]}><mesh position-y={-0.45} material={col("#3a1d14")} castShadow raycast={noRay}><boxGeometry args={[0.16, 0.9, 0.16]} /></mesh></group>)}
      <mesh position={[0, 1.1, 0]} material={col("#5a2a18", { roughness: 0.5 })} castShadow raycast={noRay}><boxGeometry args={[0.6, 0.55, 1.6]} /></mesh>
      <mesh position={[0, 1.6, 0.95]} rotation-x={-0.6} material={col("#5a2a18", { roughness: 0.5 })} castShadow raycast={noRay}><boxGeometry args={[0.3, 0.8, 0.35]} /></mesh>
      <mesh position={[0, 1.95, 1.3]} material={col("#5a2a18")} raycast={noRay}><boxGeometry args={[0.3, 0.3, 0.55]} /></mesh>
      {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 2.05, 1.56]} material={glow("#ffb000")} raycast={noRay}><sphereGeometry args={[0.04, 4, 4]} /></mesh>)}
      <mesh position={[0, 1.2, -1.2]} rotation-x={0.8} material={col("#5a2a18")} raycast={noRay}><coneGeometry args={[0.15, 1.2, 5]} /></mesh>
    </group>}
    <mesh ref={carry} position={[0, 1.55, -0.25]} material={mats().barkM} raycast={noRay}><boxGeometry args={[0.35, 0.3, 0.3]} /></mesh>
    <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.06} raycast={noRay}><ringGeometry args={[0.55, 0.72, 24]} /><meshBasicMaterial color="#7dff7d" transparent opacity={0.9} toneMapped={false} /></mesh>
    <HealthBar y={type === "rider" ? 3.4 : 2.3} get={getHp} w={1} />
  </group>;
});

export const EnemyView = memo(function EnemyView({ id }: { id: number }) {
  const e0 = G.enemies.find((e) => e.id === id);
  const type = e0?.type ?? "zombie";
  const look = ENEMY_LOOK[type];
  const def = ENEMIES[type];
  const g = useRef<THREE.Group>(null);
  const rig = useRef<Record<string, THREE.Object3D | null>>({});
  const ring = useRef<THREE.Mesh>(null);
  const getHp = useMemo(() => () => { const e = G.enemies.find((q) => q.id === id); return e ? { hp: e.hp, max: e.maxHp, show: e.hp < e.maxHp || type === "boss" || ui.selEnemy === id } : null; }, [id, type]);
  useFrame((_, dt) => {
    const e = G.enemies.find((q) => q.id === id);
    if (!e || !g.current) return;
    e.anim += dt;
    const rise = Math.min(1, e.spawnT / 1.5);
    const y = G.world.height(e.x, e.z);
    g.current.position.set(e.x, y - (1 - rise) * 2 * def.scale + (type === "wraith" ? 0.4 + Math.sin(G.time * 2 + id) * 0.2 : 0), e.z);
    g.current.rotation.y = e.face;
    animate(rig.current, { moving: !e.attacking && rise >= 1, run: def.speed > 3, attack: e.attacking ? e.anim : 9, work: e.attacking ? "attack" : "", t: G.time * (type === "runner" ? 1.4 : 1) + id, hunch: look.hunch ?? 0 });
    if (ring.current) ring.current.visible = ui.selEnemy === id;
  });
  if (!e0) return null;
  return <group ref={g}>
    <group scale={def.scale}>
      {type === "wraith" ? <WraithBody /> : <Humanoid look={look} rig={rig} />}
      {type === "boss" && <group>
        {[[-0.5, 2.2, 0.6], [0.5, 2.2, -0.6], [0, 2.4, 0], [0.4, 2.0, 0.8]].map((p, i) => <mesh key={i} position={p as [number, number, number]} rotation-z={(i - 1.5) * 0.5} material={mats().barkM} raycast={noRay}><coneGeometry args={[0.06, 0.8, 4]} /></mesh>)}
        <mesh position={[0, 1.4, -0.2]} material={col("#2e4a1c", { flatShading: true })} raycast={noRay}><icosahedronGeometry args={[0.55, 0]} /></mesh>
        <pointLight color="#ff3300" intensity={6} distance={8} position={[0, 1.8, 0.6]} />
      </group>}
      {type === "brute" && <mesh position={[0, 1.55, -0.1]} material={col("#4a5a2e", { flatShading: true })} raycast={noRay}><icosahedronGeometry args={[0.38, 0]} /></mesh>}
    </group>
    <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.06} raycast={noRay}><ringGeometry args={[0.6 * def.scale, 0.78 * def.scale, 24]} /><meshBasicMaterial color="#ff4040" transparent opacity={0.9} toneMapped={false} /></mesh>
    <HealthBar y={2.3 * def.scale + 0.3} get={getHp} w={type === "boss" ? 4 : 1} enemy />
  </group>;
});

function WraithBody() {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a1f4a", emissive: "#4a2aaa", emissiveIntensity: 0.6, transparent: true, opacity: 0.75, roughness: 1 }), []);
  return <group>
    <mesh position-y={0.8} material={m} raycast={noRay}><coneGeometry args={[0.5, 1.8, 10, 1, true]} /></mesh>
    <mesh position-y={1.75} material={m} raycast={noRay}><sphereGeometry args={[0.25, 10, 8]} /></mesh>
    {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 1.78, 0.22]} material={glow("#7df9ff")} raycast={noRay}><sphereGeometry args={[0.045, 6, 4]} /></mesh>)}
  </group>;
}

export function DragonView() {
  const g = useRef<THREE.Group>(null);
  const wl = useRef<THREE.Group>(null), wr = useRef<THREE.Group>(null), neck = useRef<THREE.Group>(null), tail = useRef<THREE.Group>(null), jaw = useRef<THREE.Mesh>(null);
  const scale = useMemo(() => col("#7a1c14", { roughness: 0.45, metalness: 0.2, flatShading: true }), []);
  const belly = useMemo(() => col("#c9873a", { roughness: 0.6, flatShading: true }), []);
  const wing = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a1410", side: THREE.DoubleSide, roughness: 0.7 }), []);
  const wingGeo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.2, 0.6); s.lineTo(3.6, -0.6); s.lineTo(2.8, -0.4); s.lineTo(2.2, -1.4); s.lineTo(1.4, -0.9); s.lineTo(0.6, -1.6); s.lineTo(0, -0.6); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }, []);
  const getHp = useMemo(() => () => G.dragon.hatched && G.dragon.respawn <= 0 ? { hp: G.dragon.hp, max: G.dragon.maxHp, show: G.dragon.hp < G.dragon.maxHp } : null, []);
  useFrame((st) => {
    const d = G.dragon;
    if (!g.current) return;
    g.current.visible = d.hatched && d.respawn <= 0;
    if (!d.hatched) return;
    g.current.position.set(d.x, d.y, d.z);
    g.current.rotation.y = d.face;
    const flying = d.state !== "nest";
    const t = st.clock.elapsedTime;
    const flap = flying ? Math.sin(t * (d.state === "attack" ? 7 : 5)) * 0.8 : -0.9 + Math.sin(t * 0.8) * 0.05;
    if (wl.current) wl.current.rotation.z = flap; if (wr.current) wr.current.rotation.z = -flap;
    g.current.rotation.z = flying ? Math.sin(t * 0.7) * 0.12 : 0;
    g.current.rotation.x = flying ? -0.1 : 0;
    if (neck.current) neck.current.rotation.x = -0.4 + Math.sin(t * 1.3) * 0.12 + (d.state === "attack" && d.cd > 1.2 ? 0.5 : 0);
    if (tail.current) tail.current.rotation.y = Math.sin(t * 1.6) * 0.4;
    if (jaw.current) jaw.current.rotation.x = d.state === "attack" && d.cd > 1.1 ? 0.6 : 0.05;
  });
  return <group ref={g} visible={false} scale={1.5}>
    <mesh position-y={0} material={scale} castShadow raycast={noRay} scale={[0.9, 0.8, 1.9]}><icosahedronGeometry args={[0.8, 1]} /></mesh>
    <mesh position={[0, -0.35, 0.2]} material={belly} raycast={noRay} scale={[0.65, 0.4, 1.5]}><icosahedronGeometry args={[0.8, 1]} /></mesh>
    {[-0.5, 0.5].map((x) => [-0.8, 0.8].map((z) => <mesh key={`${x}${z}`} position={[x, -0.75, z]} material={scale} castShadow raycast={noRay}><boxGeometry args={[0.22, 0.8, 0.25]} /></mesh>))}
    <group ref={neck} position={[0, 0.3, 1.3]}>
      <mesh position={[0, 0.5, 0.4]} rotation-x={0.9} material={scale} castShadow raycast={noRay}><cylinderGeometry args={[0.22, 0.35, 1.5, 7]} /></mesh>
      <group position={[0, 1.0, 1.1]}>
        <mesh material={scale} castShadow raycast={noRay} scale={[0.5, 0.4, 0.9]}><icosahedronGeometry args={[0.6, 0]} /></mesh>
        <mesh ref={jaw} position={[0, -0.2, 0.2]} material={belly} raycast={noRay}><boxGeometry args={[0.35, 0.1, 0.7]} /></mesh>
        {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 0.32, -0.35]} rotation-x={-0.8} material={mats().darkStone} raycast={noRay}><coneGeometry args={[0.06, 0.5, 5]} /></mesh>)}
        {[-0.2, 0.2].map((x) => <mesh key={`e${x}`} position={[x, 0.12, 0.25]} material={glow("#ffd000")} raycast={noRay}><sphereGeometry args={[0.06, 5, 4]} /></mesh>)}
      </group>
    </group>
    <group ref={tail} position={[0, 0, -1.4]}>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0, -0.55 * i - 0.3]} material={scale} castShadow raycast={noRay}><coneGeometry args={[0.35 - i * 0.08, 0.8, 6]} /></mesh>)}
    </group>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, 0.65, 0.9 - i * 0.45]} material={mats().darkStone} raycast={noRay}><coneGeometry args={[0.08, 0.35, 4]} /></mesh>)}
    <group ref={wl} position={[0.5, 0.4, 0.3]}><mesh geometry={wingGeo} material={wing} castShadow raycast={noRay} /></group>
    <group ref={wr} position={[-0.5, 0.4, 0.3]} scale={[-1, 1, 1]}><mesh geometry={wingGeo} material={wing} castShadow raycast={noRay} /></group>
    <HealthBar y={2.4} get={getHp} w={2.5} />
  </group>;
}
