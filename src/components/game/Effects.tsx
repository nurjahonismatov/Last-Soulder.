import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { G, settings } from "@/game/state";
import { lavaUniform, nightUniform, mats } from "./materials";
import { cam } from "./registry";
import { noRay } from "./parts";

const POOL = 140;
export function Projectiles() {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => ({
    arrow: new THREE.MeshStandardMaterial({ color: "#d9c39a" }),
    magic: new THREE.MeshBasicMaterial({ color: "#b88cff", toneMapped: false }),
    fire: new THREE.MeshBasicMaterial({ color: "#ff8a1c", toneMapped: false, transparent: true, opacity: 0.9 }),
    rock: mats().darkStone,
  }), []);
  const geos = useMemo(() => ({ arrow: new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4).rotateX(Math.PI / 2), ball: new THREE.IcosahedronGeometry(0.3, 1) }), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const kids = g.current?.children as THREE.Mesh[] | undefined;
    if (!kids) return;
    for (let i = 0; i < POOL; i++) {
      const mesh = kids[i]!; const p = G.projectiles[i];
      if (!p) { mesh.visible = false; continue; }
      mesh.visible = true;
      const t = p.t;
      const x = p.fx + (p.tx - p.fx) * t, z = p.fz + (p.tz - p.fz) * t, y = p.fy + (p.ty - p.fy) * t + Math.sin(t * Math.PI) * p.arc;
      if (p.kind === "arrow") {
        mesh.geometry = geos.arrow; mesh.material = m.arrow; mesh.scale.setScalar(1);
        const t2 = Math.min(1, t + 0.02);
        v.set(p.fx + (p.tx - p.fx) * t2, p.fy + (p.ty - p.fy) * t2 + Math.sin(t2 * Math.PI) * p.arc, p.fz + (p.tz - p.fz) * t2);
        mesh.position.set(x, y, z); mesh.lookAt(v);
      } else {
        mesh.geometry = geos.ball; mesh.position.set(x, y, z);
        mesh.material = p.kind === "magic" ? m.magic : p.kind === "fire" ? m.fire : m.rock;
        mesh.scale.setScalar(p.kind === "fire" ? 0.8 + t * 2.2 : p.kind === "rock" ? 1.4 : 0.8);
      }
    }
  });
  return <group ref={g}>{Array.from({ length: POOL }, (_, i) => <mesh key={i} visible={false} raycast={noRay} />)}</group>;
}

const FXPOOL = 80;
export function FxLayer() {
  const g = useRef<THREE.Group>(null);
  const mats2 = useMemo(() => {
    const mk = (c: string) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    return { hit: mk("#ffd27a"), spawn: mk("#a24dff"), boom: mk("#ff7a2a"), chop: mk("#c8a46a"), build: mk("#fff1b0"), heal: mk("#6dff9a"), fire: mk("#ff5a1a") };
  }, []);
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  useFrame(() => {
    const kids = g.current?.children as THREE.Mesh[] | undefined;
    if (!kids) return;
    const list = G.fx.slice(-FXPOOL);
    for (let i = 0; i < FXPOOL; i++) {
      const mesh = kids[i]!; const f = list[i];
      if (!f) { mesh.visible = false; continue; }
      mesh.visible = true; mesh.geometry = geo;
      const mat = mats2[f.kind]; mesh.material = mat;
      const size = { hit: 0.5, spawn: 3, boom: 3, chop: 0.5, build: 3, heal: 1, fire: 1.2 }[f.kind];
      mesh.scale.setScalar(0.1 + f.t * size);
      mesh.position.set(f.x, f.y + (f.kind === "chop" || f.kind === "fire" ? f.t * 1.5 : 0), f.z);
      mat.opacity = Math.max(0, 1 - f.t) * 0.8;
    }
  });
  return <group ref={g}>{Array.from({ length: FXPOOL }, (_, i) => <mesh key={i} visible={false} raycast={noRay} />)}</group>;
}

export function Weather() {
  const rain = useRef<THREE.LineSegments>(null);
  const snow = useRef<THREE.Points>(null);
  const flies = useRef<THREE.Points>(null);
  const N = settings.quality === "low" ? 1200 : settings.quality === "ultra" ? 6000 : 3500;
  const data = useMemo(() => {
    const rp = new Float32Array(N * 6), sp = new Float32Array(N * 3), fp = new Float32Array(400 * 3);
    for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 90, y = Math.random() * 40, z = (Math.random() - 0.5) * 90; rp.set([x, y, z, x, y - 0.8, z], i * 6); sp.set([x, y, z], i * 3); }
    for (let i = 0; i < 400; i++) { const a = Math.random() * 6.28, r = 20 + Math.random() * 60; const x = Math.cos(a) * r, z = Math.sin(a) * r; fp.set([x, G.world.height(x, z) + 0.5 + Math.random() * 2.5, z], i * 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
    return { rg, sg, fg, base: fp.slice() };
  }, [N]);
  const fm = useMemo(() => new THREE.PointsMaterial({ color: "#d8ff7a", size: 0.25, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  useFrame((st, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const w = G.weather;
    const isRain = w === "rain" || w === "heavyrain" || w === "storm";
    const amount = w === "heavyrain" || w === "storm" ? 1 : w === "rain" ? 0.5 : 0;
    if (rain.current) {
      rain.current.visible = isRain;
      rain.current.position.set(cam.cx, 0, cam.cz);
      if (isRain) {
        const p = data.rg.attributes.position as THREE.BufferAttribute; const a = p.array as Float32Array;
        const lim = Math.floor(N * amount);
        for (let i = 0; i < N; i++) {
          let y = a[i * 6 + 1]! - dt * 40; if (y < -50) y = Math.random() * 40; else if (y < 0) y += 40;
          a[i * 6 + 1] = i < lim ? y : -100; a[i * 6 + 4] = i < lim ? y - 0.9 : -100;
          a[i * 6 + 3] = a[i * 6]! + 0.15;
        }
        p.needsUpdate = true;
      }
    }
    if (snow.current) {
      snow.current.visible = w === "snow";
      snow.current.position.set(cam.cx, 0, cam.cz);
      if (w === "snow") {
        const p = data.sg.attributes.position as THREE.BufferAttribute; const a = p.array as Float32Array;
        for (let i = 0; i < N; i++) { let y = a[i * 3 + 1]! - dt * 3; if (y < 0) y += 40; a[i * 3 + 1] = y; a[i * 3] = a[i * 3]! + Math.sin(st.clock.elapsedTime + i) * dt * 0.5; }
        p.needsUpdate = true;
      }
    }
    if (flies.current) {
      const p = data.fg.attributes.position as THREE.BufferAttribute; const a = p.array as Float32Array;
      const t = st.clock.elapsedTime;
      for (let i = 0; i < 400; i++) { a[i * 3] = data.base[i * 3]! + Math.sin(t * 0.5 + i) * 1.2; a[i * 3 + 1] = data.base[i * 3 + 1]! + Math.sin(t * 0.8 + i * 3) * 0.5; a[i * 3 + 2] = data.base[i * 3 + 2]! + Math.cos(t * 0.4 + i) * 1.2; }
      p.needsUpdate = true;
      fm.opacity = 0.2 + nightUniform.value * 0.8; fm.color.set(nightUniform.value > 0.5 ? "#d8ff7a" : "#fff6c8"); fm.size = nightUniform.value > 0.5 ? 0.3 : 0.12;
    }
  });
  return <group>
    <lineSegments ref={rain} geometry={data.rg} frustumCulled={false} raycast={noRay}><lineBasicMaterial color="#a8c4d8" transparent opacity={0.45} /></lineSegments>
    <points ref={snow} geometry={data.sg} frustumCulled={false} raycast={noRay}><pointsMaterial color="#ffffff" size={0.18} transparent opacity={0.9} /></points>
    <points ref={flies} geometry={data.fg} material={fm} frustumCulled={false} raycast={noRay} />
  </group>;
}

export function SkyAndLight() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene } = useThree();
  const tmp = useMemo(() => ({ c: new THREE.Color(), fog: new THREE.Color(), sky: new THREE.Color(), dayFog: new THREE.Color("#a9c2c9"), dusk: new THREE.Color("#c98a5a"), night: new THREE.Color("#0c1424"), daySky: new THREE.Color("#7fb2d9"), orange: new THREE.Color("#ff9a4a"), grey: new THREE.Color("#7c8590"), flash: new THREE.Color("#e8eeff"), fogGrey: new THREE.Color("#8d969c") }), []);
  const smoothT = useRef(G.dayT);
  const q = settings.quality;
  useFrame((st, dt) => {
    lavaUniform.value = st.clock.elapsedTime;
    const target = ((G.dayT % 1) + 1) % 1; let cur = smoothT.current;
    if (target - cur > 0.5) cur += 1; if (cur - target > 0.5) cur -= 1;
    cur += (target - cur) * Math.min(1, dt * 1.5); smoothT.current = ((cur % 1) + 1) % 1;
    const t = smoothT.current;
    const ang = (t - 0.25) * Math.PI * 2;
    const elev = Math.sin(ang);
    const dayK = THREE.MathUtils.smoothstep(elev, -0.15, 0.25);
    const duskK = Math.max(0, 1 - Math.abs(elev) * 4);
    nightUniform.value = 1 - dayK;
    const w = G.weather;
    const overcast = w === "cloudy" ? 0.4 : w === "rain" ? 0.55 : w === "heavyrain" || w === "storm" ? 0.7 : w === "fog" ? 0.5 : w === "snow" ? 0.45 : 0;
    const s = sun.current, h = hemi.current;
    if (s && h) {
      const useMoon = elev < 0;
      const a = useMoon ? ang + Math.PI : ang;
      s.position.set(cam.cx + Math.cos(a) * 60, Math.abs(Math.sin(a)) * 70 + 12, cam.cz + 30);
      s.target.position.set(cam.cx, 0, cam.cz); s.target.updateMatrixWorld();
      if (useMoon) { s.color.set("#8fa8ff"); s.intensity = 0.7 * (1 - overcast * 0.6); }
      else { tmp.c.set("#fff1d6").lerp(tmp.orange, duskK); s.color.copy(tmp.c); s.intensity = (0.4 + dayK * 2.6) * (1 - overcast * 0.65); }
      h.intensity = (0.35 + dayK * 0.7) * (1 - overcast * 0.3) + G.lightning * 3;
      h.color.set(dayK > 0.5 ? "#cfe6ff" : "#6676b0"); h.groundColor.set(dayK > 0.5 ? "#4a5a2a" : "#1a2028");
    }
    tmp.sky.copy(tmp.night).lerp(tmp.daySky, dayK).lerp(tmp.dusk, duskK * 0.6).lerp(tmp.grey, overcast * dayK * 0.7);
    if (G.lightning > 0) tmp.sky.lerp(tmp.flash, G.lightning * 0.7);
    scene.background = tmp.sky;
    tmp.fog.copy(tmp.night).lerp(tmp.dayFog, dayK).lerp(tmp.dusk, duskK * 0.5).lerp(tmp.fogGrey, overcast * dayK * 0.5);
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) { fog.color.copy(tmp.fog); const td = (w === "fog" ? 0.02 : w === "heavyrain" || w === "storm" ? 0.014 : w === "snow" ? 0.011 : 0.0055) + (1 - dayK) * 0.003; fog.density += (td - fog.density) * Math.min(1, dt); }
    mats().windowGlow.emissiveIntensity = 0.2 + nightUniform.value * 2.5;
  });
  const mapSize = q === "ultra" ? 4096 : q === "high" ? 2048 : 1024;
  return <>
    <fogExp2 attach="fog" args={["#a9c2c9", 0.0055]} />
    <hemisphereLight ref={hemi} args={["#cfe6ff", "#4a5a2a", 0.8]} />
    <directionalLight ref={sun} castShadow={q !== "low"} intensity={2.5} shadow-mapSize={[mapSize, mapSize]} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-far={220} shadow-bias={-0.0004} shadow-normalBias={0.04} />
  </>;
}
