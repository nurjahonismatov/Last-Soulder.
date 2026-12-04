import { useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { BUILDINGS } from "@/game/config";
import { G, getVersion, settings, subscribe, ui } from "@/game/state";
import { step } from "@/game/sim";
import { tickAudio } from "@/game/audio";
import { placementValid, wallPoints } from "@/game/actions";
import { Forest, Grass, Landmarks, Rocks, Terrain, Water } from "./Environment";
import { BuildingModel, BuildingView } from "./Buildings";
import { DragonView, EnemyView, UnitView } from "./Characters";
import { FxLayer, Projectiles, SkyAndLight, Weather } from "./Effects";
import { cam, reg } from "./registry";
import { noRay } from "./parts";
import { nightUniform } from "./materials";

export function useGameVersion() { return useSyncExternalStore(subscribe, getVersion, getVersion); }

function Stepper() {
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    step(d);
    const r = Math.hypot(cam.cx - G.world.riverX(cam.cz), 0);
    tickAudio(d, { wind: G.weather === "storm" || G.weather === "heavyrain" ? 1 : 0.4 + cam.cdist / 200, rain: G.weather === "heavyrain" || G.weather === "storm" ? 1 : G.weather === "rain" ? 0.5 : 0, water: Math.max(0, 1 - r / 40), day: 1 - nightUniform.value });
  }, -1);
  return null;
}

function CameraRig() {
  const { camera } = useThree();
  reg.camera = camera as THREE.PerspectiveCamera;
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const k = cam.keys;
    const sp = cam.dist * 0.9 * dt;
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
    // forward = away from camera
    if (k.has("w") || k.has("arrowup")) { cam.tx -= fx * sp; cam.tz -= fz * sp; ui.focus = null; }
    if (k.has("s") || k.has("arrowdown")) { cam.tx += fx * sp; cam.tz += fz * sp; ui.focus = null; }
    if (k.has("a") || k.has("arrowleft")) { cam.tx -= fz * sp; cam.tz += fx * sp; ui.focus = null; }
    if (k.has("d") || k.has("arrowright")) { cam.tx += fz * sp; cam.tz -= fx * sp; ui.focus = null; }
    if (k.has("q")) cam.yaw += dt * 1.6;
    if (k.has("e")) cam.yaw -= dt * 1.6;
    if (G.status === "menu" && cam.orbit) { cam.yaw += dt * 0.05; }
    if (ui.focus) { cam.tx = ui.focus.x; cam.tz = ui.focus.z; if (ui.focus.dist) cam.dist = ui.focus.dist; }
    const lim = 100; cam.tx = Math.max(-lim, Math.min(lim, cam.tx)); cam.tz = Math.max(-lim, Math.min(lim, cam.tz));
    cam.dist = Math.max(8, Math.min(140, cam.dist)); cam.pitch = Math.max(0.12, Math.min(1.45, cam.pitch));
    const s = 1 - Math.exp(-dt * 6);
    cam.cx += (cam.tx - cam.cx) * s; cam.cz += (cam.tz - cam.cz) * s;
    cam.cyaw += (cam.yaw - cam.cyaw) * s; cam.cpitch += (cam.pitch - cam.cpitch) * s; cam.cdist += (cam.dist - cam.cdist) * s;
    const ty = Math.max(0, G.world.height(cam.cx, cam.cz));
    const px = cam.cx + Math.sin(cam.cyaw) * Math.cos(cam.cpitch) * cam.cdist;
    const pz = cam.cz + Math.cos(cam.cyaw) * Math.cos(cam.cpitch) * cam.cdist;
    let py = ty + Math.sin(cam.cpitch) * cam.cdist;
    const ground = Math.max(0, G.world.height(px, pz)) + 2;
    if (py < ground) py = ground;
    camera.position.set(px, py, pz);
    camera.lookAt(cam.cx, ty + 1, cam.cz);
  });
  return null;
}

function PlacementGhost() {
  const g = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Mesh>(null);
  const segs = useRef<THREE.Group>(null);
  const v = useGameVersion();
  void v;
  const type = ui.placing;
  const matOk = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5cff7a", transparent: true, opacity: 0.35, depthWrite: false }), []);
  const matBad = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff4a4a", transparent: true, opacity: 0.4, depthWrite: false }), []);
  useFrame(() => {
    if (!g.current || !type) return;
    const h = ui.hover;
    g.current.visible = !!h;
    if (!h) return;
    const def = BUILDINGS[type];
    const segMode = def.segment && ui.wallStart;
    g.current.position.set(h.x, G.world.height(h.x, h.z), h.z);
    g.current.rotation.y = ui.rot;
    if (disc.current) { disc.current.material = h.valid ? matOk : matBad; disc.current.visible = !segMode; }
    if (segs.current) {
      const kids = segs.current.children as THREE.Mesh[];
      const pts = segMode && ui.wallStart ? wallPoints(ui.wallStart.x, ui.wallStart.z, h.x, h.z) : [];
      kids.forEach((k, i) => {
        const p = pts[i];
        if (!p) { k.visible = false; return; }
        k.visible = true; k.position.set(p.x, G.world.height(p.x, p.z) + 1.2, p.z); k.rotation.y = p.rot;
        k.material = placementValid(type, p.x, p.z) ? matOk : matBad;
      });
    }
  });
  if (!type) return null;
  const def = BUILDINGS[type];
  return <>
    <group ref={g}>
      <mesh ref={disc} rotation-x={-Math.PI / 2} position-y={0.1} raycast={noRay}><circleGeometry args={[def.radius, 32]} /></mesh>
      {!def.segment || !ui.wallStart ? <group><BuildingModel type={type} lit={false} /></group> : null}
    </group>
    <group ref={segs}>{Array.from({ length: 60 }, (_, i) => <mesh key={i} visible={false} raycast={noRay}><boxGeometry args={[1.4, 2.4, 2.6]} /></mesh>)}</group>
  </>;
}

function Entities() {
  useGameVersion();
  return <>
    {G.buildings.map((b) => <BuildingView key={b.id} id={b.id} />)}
    {G.units.map((u) => <UnitView key={u.id} id={u.id} />)}
    {G.enemies.map((e) => <EnemyView key={e.id} id={e.id} />)}
  </>;
}

export function Scene({ seed }: { seed: number }) {
  return <>
    <Stepper />
    <CameraRig />
    <SkyAndLight />
    <Environment resolution={64}>
      <Lightformer intensity={1.6} position={[0, 6, 0]} scale={[12, 12, 1]} rotation-x={Math.PI / 2} />
      <Lightformer intensity={0.8} color="#ffd9a8" position={[-6, 2, -2]} rotation-y={Math.PI / 2} scale={[20, 2, 1]} />
      <Lightformer intensity={0.6} color="#9fc4ff" position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[20, 2, 1]} />
    </Environment>
    <group key={seed}>
      <Terrain />
      <Water />
      <Forest />
      <Grass />
      <Rocks />
      <Landmarks />
    </group>
    <Entities />
    <DragonView />
    <Projectiles />
    <FxLayer />
    <Weather />
    <PlacementGhost />
    {settings.quality === "ultra" ? null : null}
  </>;
}
