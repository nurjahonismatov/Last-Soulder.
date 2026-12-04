import { memo, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BUILDINGS, type BuildingType } from "@/game/config";
import { G, ui } from "@/game/state";
import { mats } from "./materials";
import { Banner, Box, Crenels, Cyl, Flame, GableRoof, Smoke, Sph, Torch, noRay } from "./parts";
import { HealthBar } from "./HealthBar";

export function BuildingModel({ type, lit = true }: { type: BuildingType; lit?: boolean }) {
  const m = mats();
  switch (type) {
    case "castle": return <group>
      <Box p={[0, 0.4, 0]} s={[11, 0.8, 11]} m={m.darkStone} />
      <Box p={[0, 4.5, 0]} s={[6, 8, 6]} m={m.stoneM} />
      <Box p={[0, 9, 0]} s={[6.6, 1, 6.6]} m={m.darkStone} />
      <Crenels y={9.9} rad={3.6} n={16} m={m.stoneM} size={0.6} />
      <Cyl p={[0, 11.2, 0]} a={[0, 3, 3.4, 4]} r={[0, Math.PI / 4, 0]} m={m.slate} />
      {[[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]].map(([x, z], i) => <group key={i} position={[x!, 0, z!]}>
        <Cyl p={[0, 5, 0]} a={[1.3, 1.5, 10, 12]} m={m.stoneM} />
        <Cyl p={[0, 10.2, 0]} a={[1.6, 1.4, 0.6, 12]} m={m.darkStone} />
        <Cyl p={[0, 12, 0]} a={[0, 1.8, 3, 12]} m={m.slate} />
        <Banner p={[0, 13.3, 0]} m={i % 2 ? m.banner : m.bannerBlue} />
        {[0.3, 2].map((y, k) => <Box key={k} p={[0, 5 + y * 2, 1.45]} s={[0.25, 0.7, 0.1]} m={m.windowGlow} shadow={false} />)}
      </group>)}
      {/* curtain walls */}
      {[0, 1, 2, 3].map((i) => <group key={i} rotation-y={(i * Math.PI) / 2}><Box p={[0, 2.5, 4.4]} s={[6.5, 5, 1.2]} m={m.stoneM} /><Crenels y={5.3} rad={0} n={1} m={m.stoneM} /></group>)}
      <Box p={[0, 1.8, 5.05]} s={[2.4, 3.2, 0.2]} m={m.darkWood} />
      <Box p={[0, 3.6, 5.1]} s={[2.8, 0.4, 0.3]} m={m.darkMetal} />
      <Box p={[0, 6.5, 3.05]} s={[1, 1.5, 0.1]} m={m.windowGlow} shadow={false} />
      <Torch p={[-1.8, 0.8, 5.6]} light={lit} /><Torch p={[1.8, 0.8, 5.6]} light={lit} />
      <Smoke p={[1.8, 10, -1.8]} />
    </group>;
    case "house_wood": return <group>
      <Box p={[0, 0.15, 0]} s={[3.4, 0.3, 3.4]} m={m.darkStone} />
      <Box p={[0, 1.3, 0]} s={[3, 2, 3]} m={m.wood} />
      {[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([x, z], i) => <Box key={i} p={[x!, 1.3, z!]} s={[0.22, 2.1, 0.22]} m={m.darkWood} />)}
      <GableRoof p={[0, 2.3, 0]} w={3.8} h={1.7} d={3.6} m={m.thatchM} />
      <Box p={[0, 0.95, 1.52]} s={[0.8, 1.3, 0.06]} m={m.darkWood} />
      <Box p={[1.52, 1.5, 0.4]} s={[0.06, 0.55, 0.55]} m={m.windowGlow} shadow={false} />
      <Box p={[-1, 3.2, -0.6]} s={[0.45, 1.6, 0.45]} m={m.stoneM} />
      <Smoke p={[-1, 4, -0.6]} scale={0.7} />
    </group>;
    case "house_stone": return <group>
      <Box p={[0, 1, 0]} s={[3.6, 2, 3.4]} m={m.stoneM} />
      <Box p={[0, 2.6, 0]} s={[3.8, 1.2, 3.6]} m={m.wood} />
      <GableRoof p={[0, 3.2, 0]} w={4.3} h={2} d={4} m={m.roofM} />
      <Box p={[0, 0.8, 1.72]} s={[0.9, 1.5, 0.06]} m={m.darkWood} />
      {[-1, 1].map((x) => <Box key={x} p={[x, 2.6, 1.82]} s={[0.55, 0.55, 0.06]} m={m.windowGlow} shadow={false} />)}
      <Box p={[1.2, 4.3, 0]} s={[0.5, 1.8, 0.5]} m={m.stoneM} />
      <Smoke p={[1.2, 5.2, 0]} scale={0.7} />
    </group>;
    case "farm": return <group>
      <Box p={[0, 0.06, 0]} s={[7, 0.12, 6]} m={m.soil} shadow={false} />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, c) => <Box key={`${r}-${c}`} p={[-3 + c, 0.35, -2.3 + r * 0.9]} s={[0.5, 0.5 + ((r + c) % 3) * 0.12, 0.3]} m={(r + c) % 4 === 0 ? m.cropsG : m.crops} shadow={false} />))}
      <group position={[2.8, 0, -2.6]}><Box p={[0, 0.9, 0]} s={[1.8, 1.8, 1.6]} m={m.wood} /><GableRoof p={[0, 1.8, 0]} w={2.2} h={1} d={1.8} m={m.roofM} /></group>
      {Array.from({ length: 8 }, (_, i) => <Cyl key={i} p={[-3.6 + i, 0.4, 3.1]} a={[0.05, 0.06, 0.8, 4]} m={m.darkWood} />)}
      <Box p={[0, 0.6, 3.1]} s={[7.4, 0.08, 0.06]} m={m.darkWood} />
    </group>;
    case "lumber_mill": return <group>
      <Box p={[0, 1.2, -0.6]} s={[4, 2.4, 2.6]} m={m.wood} />
      <GableRoof p={[0, 2.4, -0.6]} w={4.6} h={1.3} d={3} m={m.roofM} r={[0, Math.PI / 2, 0]} />
      {[0, 1, 2].map((i) => <Cyl key={i} p={[-1 + i * 0.5, 0.3 + (i % 2) * 0.4, 1.8]} a={[0.28, 0.28, 3, 8]} r={[0, 0, Math.PI / 2]} m={m.barkM} />)}
      <SawWheel p={[2.2, 1.2, 0.5]} />
    </group>;
    case "mine": return <group>
      <mesh position={[0, 0.2, -0.5]} material={m.darkStone} castShadow receiveShadow raycast={noRay} scale={[2.8, 1.8, 2.4]}><dodecahedronGeometry args={[1, 1]} /></mesh>
      <Box p={[0, 1, 1.4]} s={[1.8, 2, 0.2]} m={m.dark} shadow={false} />
      {[-1, 1].map((x) => <Box key={x} p={[x, 1.1, 1.6]} s={[0.25, 2.2, 0.25]} m={m.darkWood} />)}
      <Box p={[0, 2.25, 1.6]} s={[2.4, 0.25, 0.3]} m={m.darkWood} />
      <group position={[1.6, 0, 2.4]}><Box p={[0, 0.5, 0]} s={[0.9, 0.5, 1.2]} m={m.darkMetal} />{[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z], i) => <Cyl key={i} p={[x!, 0.18, z!]} a={[0.16, 0.16, 0.08, 8]} r={[0, 0, Math.PI / 2]} m={m.darkWood} />)}<Sph p={[0, 0.85, 0]} r={0.35} m={m.darkStone} /></group>
      <Torch p={[-1.3, 0, 1.9]} />
    </group>;
    case "storage": return <group>
      <Box p={[0, 1.4, 0]} s={[4.4, 2.8, 3.4]} m={m.wood} />
      <GableRoof p={[0, 2.8, 0]} w={5} h={1.5} d={3.8} m={m.roofM} r={[0, Math.PI / 2, 0]} />
      <Box p={[0, 1.1, 1.72]} s={[1.6, 2, 0.06]} m={m.darkWood} />
      {[[-2.6, 1.6], [-2.6, 0.6], [2.7, 1.2]].map(([x, z], i) => <Box key={i} p={[x!, 0.35, z!]} s={[0.7, 0.7, 0.7]} m={m.darkWood} />)}
      <Cyl p={[2.7, 0.45, -0.2]} a={[0.35, 0.3, 0.9, 10]} m={m.darkWood} />
    </group>;
    case "barracks": return <group>
      <Box p={[0, 0.2, 0]} s={[7, 0.4, 5]} m={m.darkStone} />
      <Box p={[0, 1.6, -0.5]} s={[6, 2.6, 3.4]} m={m.stoneM} />
      <GableRoof p={[0, 2.9, -0.5]} w={6.6} h={1.6} d={4} m={m.slate} r={[0, 0, 0]} />
      <Box p={[0, 1.2, 1.25]} s={[1.2, 1.9, 0.08]} m={m.darkWood} />
      {[-2, 2].map((x) => <Banner key={x} p={[x, 0.4, 1.8]} m={m.banner} />)}
      <group position={[2.6, 0.4, 1.9]}><Box p={[0, 0.6, 0]} s={[1.4, 0.08, 0.1]} m={m.darkWood} />{[-0.5, 0, 0.5].map((x) => <Box key={x} p={[x, 0.55, 0.05]} s={[0.06, 1.1, 0.04]} m={m.metal} />)}</group>
    </group>;
    case "blacksmith": return <group>
      <Box p={[0, 1.2, -0.4]} s={[4, 2.4, 3]} m={m.stoneM} />
      <GableRoof p={[0, 2.4, -0.4]} w={4.6} h={1.2} d={3.4} m={m.roofM} />
      <Box p={[1.2, 3.5, -1]} s={[0.8, 2.6, 0.8]} m={m.darkStone} />
      <Smoke p={[1.2, 4.8, -1]} />
      <Box p={[-0.8, 0.6, 1.6]} s={[1.4, 1.2, 1]} m={m.darkStone} />
      <Box p={[-0.8, 1.22, 1.6]} s={[1, 0.06, 0.7]} m={m.fire} shadow={false} />
      <Flame p={[-0.8, 1.3, 1.6]} s={1.4} />
      <group position={[1, 0, 1.8]}><Box p={[0, 0.35, 0]} s={[0.4, 0.7, 0.4]} m={m.darkWood} /><Box p={[0, 0.8, 0]} s={[0.8, 0.25, 0.35]} m={m.darkMetal} /></group>
    </group>;
    case "healing": return <group>
      <Cyl p={[0, 0.2, 0]} a={[2.6, 2.8, 0.4, 16]} m={m.stoneM} />
      {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <Cyl key={i} p={[Math.cos(a) * 2.1, 1.7, Math.sin(a) * 2.1]} a={[0.18, 0.22, 2.8, 8]} m={m.stoneM} />; })}
      <Cyl p={[0, 3.3, 0]} a={[2.5, 2.5, 0.35, 16]} m={m.stoneM} />
      <Cyl p={[0, 4.2, 0]} a={[0, 2.4, 1.6, 16]} m={m.slate} />
      <Floater p={[0, 1.6, 0]} m={m.heal} />
    </group>;
    case "wall_wood": return <group>
      {[-1.2, -0.6, 0, 0.6, 1.2].map((z, i) => <group key={i} position={[0, 0, z]}><Cyl p={[0, 1.4, 0]} a={[0.3, 0.32, 2.8, 7]} m={m.barkM} /><Cyl p={[0, 3.05, 0]} a={[0, 0.3, 0.5, 7]} m={m.darkWood} /></group>)}
      <Box p={[0.32, 1.9, 0]} s={[0.1, 0.18, 3]} m={m.darkWood} />
    </group>;
    case "wall_stone": return <group>
      <Box p={[0, 1.6, 0]} s={[1.6, 3.2, 2.9]} m={m.stoneM} />
      <Box p={[0, 3.3, 0]} s={[1.8, 0.25, 3]} m={m.darkStone} />
      {[-1, 0, 1].map((z) => <Box key={z} p={[0.55, 3.7, z * 0.95]} s={[0.5, 0.6, 0.55]} m={m.stoneM} />)}
    </group>;
    case "lava_moat": return <group>
      <Box p={[0, -0.05, 0]} s={[2.6, 0.3, 3]} m={m.darkStone} shadow={false} />
      <mesh position={[0, 0.12, 0]} rotation-x={-Math.PI / 2} material={m.lava} raycast={noRay}><planeGeometry args={[2.1, 3]} /></mesh>
      <Embers />
    </group>;
    case "trap": return <group>
      <Box p={[0, 0.05, 0]} s={[2, 0.1, 2]} m={m.darkWood} shadow={false} />
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[((i % 3) - 1) * 0.6, 0.25, (Math.floor(i / 3) - 1) * 0.6]} material={m.metal} raycast={noRay}><coneGeometry args={[0.1, 0.45, 5]} /></mesh>)}
    </group>;
    case "watchtower": return <group>
      {[[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].map(([x, z], i) => <Cyl key={i} p={[x!, 3, z!]} a={[0.14, 0.18, 6, 6]} r={[-z! * 0.04, 0, x! * 0.04]} m={m.barkM} />)}
      <Box p={[0, 6.1, 0]} s={[2.6, 0.2, 2.6]} m={m.wood} />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[Math.sin((i * Math.PI) / 2) * 1.25, 6.6, Math.cos((i * Math.PI) / 2) * 1.25]} r={[0, (i * Math.PI) / 2, 0]} s={[2.6, 0.8, 0.1]} m={m.wood} />)}
      <Cyl p={[0, 8, 0]} a={[0, 2.1, 1.5, 4]} r={[0, Math.PI / 4, 0]} m={m.thatchM} />
      {[0, 1, 2, 3].map((i) => <Cyl key={i} p={[Math.sin((i * Math.PI) / 2 + 0.78) * 1.2, 7, Math.cos((i * Math.PI) / 2 + 0.78) * 1.2]} a={[0.06, 0.06, 1.2, 4]} m={m.darkWood} />)}
    </group>;
    case "archer_tower": return <group>
      <Cyl p={[0, 3.5, 0]} a={[1.5, 1.9, 7, 12]} m={m.stoneM} />
      <Cyl p={[0, 7.2, 0]} a={[2, 1.6, 0.6, 12]} m={m.darkStone} />
      <Crenels y={7.8} rad={1.8} n={10} m={m.stoneM} />
      {[0, 1, 2].map((i) => <Box key={i} p={[Math.sin(i * 2.1) * 1.62, 4 + i, Math.cos(i * 2.1) * 1.62]} r={[0, i * 2.1, 0]} s={[0.15, 0.6, 0.08]} m={m.dark} shadow={false} />)}
      <Banner p={[0, 7.5, 0]} m={m.banner} />
    </group>;
    case "catapult": return <CatapultModel />;
    case "magic_tower": return <group>
      <Cyl p={[0, 4.5, 0]} a={[1.1, 1.7, 9, 8]} m={m.darkStone} />
      <Cyl p={[0, 9.3, 0]} a={[1.6, 1.2, 0.6, 8]} m={m.stoneM} />
      {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 1.4, 10.3, Math.sin(a) * 1.4]} rotation-z={Math.cos(a) * 0.3} rotation-x={-Math.sin(a) * 0.3} material={m.darkStone} castShadow raycast={noRay}><coneGeometry args={[0.2, 1.6, 5]} /></mesh>; })}
      <Floater p={[0, 11, 0]} m={m.crystal} big />
      {[2, 5, 7].map((y, i) => <Box key={i} p={[0, y, 1.35 - y * 0.03]} s={[0.3, 0.7, 0.1]} m={m.crystal} shadow={false} />)}
    </group>;
    case "dragon_nest": return <group>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 3.3, 0.6, Math.sin(a) * 3.3]} rotation={[a, a * 2, 0]} scale={[1.2, 1 + (i % 3) * 0.4, 1]} material={m.darkStone} castShadow receiveShadow raycast={noRay}><dodecahedronGeometry args={[1, 0]} /></mesh>; })}
      <Cyl p={[0, 0.5, 0]} a={[2.8, 3, 0.6, 14]} m={m.thatchM} />
      {Array.from({ length: 10 }, (_, i) => <Cyl key={i} p={[Math.cos(i) * 2.2, 0.9, Math.sin(i) * 2.2]} a={[0.06, 0.06, 2.4, 4]} r={[0.3, i, 1.3]} m={m.darkWood} />)}
      <Box p={[0, 6, -3.8]} s={[0.4, 12, 0.4]} m={m.darkStone} />
      <Banner p={[0, 11, -3.8]} m={m.banner} />
    </group>;
  }
}

function SawWheel({ p }: { p: [number, number, number] }) {
  const r = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (r.current) r.current.rotation.x += dt * 1.5; });
  return <mesh ref={r} position={p} rotation-z={Math.PI / 2} material={mats().darkWood} castShadow raycast={noRay}><cylinderGeometry args={[1.1, 1.1, 0.2, 12]} /></mesh>;
}
function Floater({ p, m, big = false }: { p: [number, number, number]; m: THREE.Material; big?: boolean }) {
  const r = useRef<THREE.Mesh>(null);
  useFrame((st) => { if (r.current) { r.current.rotation.y = st.clock.elapsedTime; r.current.position.y = p[1] + Math.sin(st.clock.elapsedTime * 1.5) * 0.25; } });
  return <mesh ref={r} position={p} material={m} raycast={noRay}><octahedronGeometry args={[big ? 0.7 : 0.5, 0]} /></mesh>;
}
function Embers() {
  const g = useRef<THREE.Group>(null);
  const seeds = useMemo(() => Array.from({ length: 6 }, () => [Math.random() - 0.5, Math.random() - 0.5, Math.random()]), []);
  useFrame((st) => {
    g.current?.children.forEach((c, i) => {
      const s = seeds[i]!; const t = (st.clock.elapsedTime * 0.5 + s[2]!) % 1;
      c.position.set(s[0]! * 2, 0.2 + t * 2.5, s[1]! * 2.6); c.scale.setScalar(1 - t);
    });
  });
  return <group ref={g}>{seeds.map((_, i) => <mesh key={i} material={mats().fire} raycast={noRay}><boxGeometry args={[0.08, 0.08, 0.08]} /></mesh>)}</group>;
}
function CatapultModel({ arm }: { arm?: React.RefObject<THREE.Group | null> }) {
  const m = mats();
  return <group>
    {[-0.9, 0.9].map((x) => <Box key={x} p={[x, 0.4, 0]} s={[0.25, 0.25, 3.2]} m={m.wood} />)}
    {[-0.9, 0.9].map((x) => <Box key={`u${x}`} p={[x, 1.2, -0.3]} s={[0.22, 1.8, 0.22]} m={m.wood} r={[0.25, 0, 0]} />)}
    <Box p={[0, 1.9, -0.5]} s={[2, 0.2, 0.2]} m={m.darkWood} />
    {[[-1.1, -1.2], [1.1, -1.2], [-1.1, 1.2], [1.1, 1.2]].map(([x, z], i) => <Cyl key={i} p={[x!, 0.4, z!]} a={[0.4, 0.4, 0.15, 10]} r={[0, 0, Math.PI / 2]} m={m.darkWood} />)}
    <group ref={arm} position={[0, 0.8, 0.2]} name="arm">
      <Box p={[0, 1.1, 0]} s={[0.18, 2.6, 0.18]} m={m.darkWood} />
      <Box p={[0, 2.4, 0]} s={[0.6, 0.15, 0.6]} m={m.darkWood} />
    </group>
  </group>;
}

export const BuildingView = memo(function BuildingView({ id }: { id: number }) {
  const g = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const scaff = useRef<THREE.Group>(null);
  const sel = useRef<THREE.Mesh>(null);
  const b0 = G.buildings.find((b) => b.id === id);
  const type = b0?.type ?? "house_wood";
  const def = BUILDINGS[type];
  const y0 = b0 ? G.world.height(b0.x, b0.z) : 0;
  const getHp = useMemo(() => () => { const b = G.buildings.find((q) => q.id === id); return b ? { hp: b.hp, max: b.maxHp, show: (b.hp < b.maxHp * 0.999 && b.built && def.hp < 9999) || ui.selBuilding === id } : null; }, [id, def.hp]);
  useFrame((st) => {
    const b = G.buildings.find((q) => q.id === id);
    if (!b || !inner.current) return;
    const p = b.built ? 1 : b.progress;
    inner.current.scale.y = Math.max(0.04, p);
    if (scaff.current) scaff.current.visible = !b.built;
    if (sel.current) sel.current.visible = ui.selBuilding === id;
    if (type === "catapult") { const arm = inner.current.getObjectByName("arm"); if (arm) arm.rotation.x = b.cd > 3.2 ? -1.2 : -0.2 + Math.max(0, 0.6 - b.cd) * 0; }
    if (type === "trap") inner.current.position.y = b.trapCd > 3.2 ? 0 : -0.25;
    if (!b.built) inner.current.position.y = Math.sin(st.clock.elapsedTime * 20) * 0.01;
  });
  if (!b0) return null;
  const r = def.radius;
  return <group ref={g} position={[b0.x, y0, b0.z]}>
    <group rotation-y={b0.rot}>
      <group ref={inner}>
        <BuildingModel type={type} />
      </group>
      <group ref={scaff}>
        {[[-r * 0.8, -r * 0.8], [r * 0.8, -r * 0.8], [-r * 0.8, r * 0.8], [r * 0.8, r * 0.8]].map(([x, z], i) => <Cyl key={i} p={[x!, 1.6, z!]} a={[0.07, 0.07, 3.2, 4]} m={mats().wood} />)}
        <Box p={[0, 3.1, r * 0.8]} s={[r * 1.6, 0.1, 0.1]} m={mats().wood} />
        <Box p={[0, 3.1, -r * 0.8]} s={[r * 1.6, 0.1, 0.1]} m={mats().wood} />
      </group>
    </group>
    <mesh ref={sel} rotation-x={-Math.PI / 2} position-y={0.15} raycast={noRay}><ringGeometry args={[r + 0.3, r + 0.6, 40]} /><meshBasicMaterial color="#f2c14e" transparent opacity={0.85} toneMapped={false} /></mesh>
    <HealthBar y={def.segment ? 4.2 : type === "castle" ? 15 : 6} get={getHp} w={type === "castle" ? 5 : 2} />
  </group>;
});
