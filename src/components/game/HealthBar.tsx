import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";

const noRay = () => null;
export function HealthBar({ y, get, w = 1.2, enemy = false }: { y: number; get: () => { hp: number; max: number; show: boolean } | null; w?: number; enemy?: boolean }) {
  const g = useRef<THREE.Group>(null);
  const fg = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    const s = get();
    if (!g.current || !fg.current) return;
    g.current.visible = !!s && s.show;
    if (!s || !s.show) return;
    g.current.quaternion.copy(camera.quaternion);
    const f = Math.max(0, Math.min(1, s.hp / s.max));
    fg.current.scale.x = Math.max(0.001, f);
    fg.current.position.x = (-w * (1 - f)) / 2;
    (fg.current.material as THREE.MeshBasicMaterial).color.setHSL(enemy ? 0.0 : f * 0.33, 0.85, 0.5);
  });
  return <group ref={g} position-y={y}>
    <mesh raycast={noRay}><planeGeometry args={[w + 0.08, 0.2]} /><meshBasicMaterial color="#120d08" transparent opacity={0.75} depthTest={false} /></mesh>
    <mesh ref={fg} position-z={0.001} raycast={noRay} renderOrder={2}><planeGeometry args={[w, 0.13]} /><meshBasicMaterial color="#5f5" depthTest={false} toneMapped={false} /></mesh>
  </group>;
}
