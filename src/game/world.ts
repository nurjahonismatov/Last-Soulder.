// Procedural map: heightfield, river, lake, resource + spawn placement.
import { makeNoise, mulberry32, smoothstep } from "./noise";

export const MAP_HALF = 110;
export const WATER_Y = 0;

export type WorldGen = ReturnType<typeof createWorld>;

export function createWorld(seed: number) {
  const { fbm } = makeNoise(seed);
  const rnd = mulberry32(seed * 7 + 3);
  const riverSide = rnd() < 0.5 ? -1 : 1;
  const riverOff = 34 + rnd() * 10;
  const riverPhase = rnd() * 6;
  const lakeAng = rnd() * Math.PI * 2;
  const lake = { x: Math.cos(lakeAng) * 52, z: Math.sin(lakeAng) * 52, r: 11 + rnd() * 5 };
  const riverX = (z: number) => riverSide * riverOff + Math.sin(z * 0.045 + riverPhase) * 12;

  function height(x: number, z: number) {
    const r = Math.hypot(x, z);
    let h = 1.6 + (fbm(x * 0.018 + 10, z * 0.018 - 4) - 0.5) * 9;
    h += (fbm(x * 0.07, z * 0.07, 2) - 0.5) * 1.2;
    // mountains at the rim
    h += smoothstep(72, 108, r) * (14 + fbm(x * 0.03, z * 0.03) * 22);
    // flat fortress plateau
    const flat = 1 - smoothstep(22, 42, r);
    h = h * (1 - flat) + 1.4 * flat;
    // river
    const d = Math.abs(x - riverX(z));
    const rv = 1 - smoothstep(2.5, 8, d);
    if (r > 30) h = h * (1 - rv) + -1.8 * rv;
    // lake
    const ld = Math.hypot(x - lake.x, z - lake.z);
    const lv = 1 - smoothstep(lake.r * 0.6, lake.r, ld);
    h = h * (1 - lv) + -2.2 * lv;
    return h;
  }

  const isWater = (x: number, z: number) => height(x, z) < WATER_Y + 0.3;

  // Resources
  const trees: { x: number; z: number; s: number; kind: number; rot: number }[] = [];
  for (let i = 0; i < 4200 && trees.length < 1700; i++) {
    const x = (rnd() * 2 - 1) * (MAP_HALF - 6), z = (rnd() * 2 - 1) * (MAP_HALF - 6);
    const r = Math.hypot(x, z);
    if (r < 24) continue;
    const dens = smoothstep(26, 60, r) * 0.85 + fbm(x * 0.04 + 50, z * 0.04) * 0.5 - 0.25;
    if (rnd() > dens) continue;
    const h = height(x, z);
    if (h < 0.6 || h > 20) continue;
    trees.push({ x, z, s: 0.8 + rnd() * 0.7, kind: rnd() < 0.62 ? 0 : 1, rot: rnd() * 6.28 });
  }
  const rocks: { x: number; z: number; s: number; type: "stone" | "iron" | "crystal"; rot: number }[] = [];
  const cluster = (type: "stone" | "iron" | "crystal", count: number, minR: number, maxR: number, per: number) => {
    for (let c = 0; c < count; c++) {
      let cx = 0, cz = 0, ok = false;
      for (let t = 0; t < 40 && !ok; t++) {
        const a = rnd() * Math.PI * 2, rr = minR + rnd() * (maxR - minR);
        cx = Math.cos(a) * rr; cz = Math.sin(a) * rr;
        ok = !isWater(cx, cz) && height(cx, cz) < 18;
      }
      if (!ok) continue;
      for (let k = 0; k < per; k++) {
        const x = cx + (rnd() - 0.5) * 7, z = cz + (rnd() - 0.5) * 7;
        if (isWater(x, z)) continue;
        rocks.push({ x, z, s: 0.8 + rnd() * 0.9, type, rot: rnd() * 6.28 });
      }
    }
  };
  cluster("stone", 9, 28, 70, 5);
  cluster("iron", 6, 45, 80, 4);
  cluster("crystal", 4, 55, 85, 3);

  // Ruins near crystals, spawn points at the forest rim
  const ruins = rocks.filter((r) => r.type === "crystal").filter((_, i) => i % 3 === 0).map((r) => ({ x: r.x + 4, z: r.z + 3 }));
  const spawns: { x: number; z: number }[] = [];
  const base = rnd() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = base + (i * Math.PI) / 2 + (rnd() - 0.5) * 0.5;
    let rr = 86;
    while (rr > 60 && (isWater(Math.cos(a) * rr, Math.sin(a) * rr) || height(Math.cos(a) * rr, Math.sin(a) * rr) > 14)) rr -= 3;
    spawns.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr });
  }
  return { seed, height, isWater, trees, rocks, ruins, spawns, riverX, lake };
}
