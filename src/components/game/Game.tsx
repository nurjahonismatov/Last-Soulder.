import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Scene } from "./Scene";
import { Hud } from "./Hud";
import { attachInput } from "./input";
import { reg } from "./registry";
import { G, bump, settings } from "@/game/state";
import { loadSettings } from "@/game/save";

export default function Game() {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [menu, setMenu] = useState<"main" | "pause" | null>("main");
  const [ready, setReady] = useState(false);
  useEffect(() => { loadSettings(); bump(); }, []);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    reg.dom = el;
    return attachInput(el, setBox, () => {
      if (G.status === "playing") { G.status = "paused"; setMenu("pause"); }
      else if (G.status === "paused") { G.status = "playing"; setMenu(null); }
      bump();
    });
  }, []);
  const dpr: [number, number] = settings.quality === "low" ? [0.6, 1] : settings.quality === "medium" ? [1, 1.25] : [1, 2];
  return <div className="fixed inset-0 overflow-hidden bg-background">
    <div ref={wrap} className="absolute inset-0" data-scene-ready={ready ? "" : undefined}>
      <Canvas shadows={settings.quality !== "low"} dpr={dpr} camera={{ fov: 50, near: 0.5, far: 900, position: [40, 40, 40] }}
        gl={{ antialias: settings.quality !== "low", toneMapping: THREE.ACESFilmicToneMapping }}
        onCreated={() => requestAnimationFrame(() => setReady(true))}>
        <Scene seed={G.seed} />
      </Canvas>
    </div>
    {box ? <div className="pointer-events-none absolute border border-primary bg-primary/10" style={{ left: Math.min(box.x0, box.x1), top: Math.min(box.y0, box.y1), width: Math.abs(box.x1 - box.x0), height: Math.abs(box.y1 - box.y0) }} /> : null}
    <Hud menu={menu} setMenu={setMenu} />
  </div>;
}
