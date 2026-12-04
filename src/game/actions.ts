// Player commands. Every command checks costs/requirements and reports failure honestly.
import { BUILDINGS, TECHS, UNITS, UPGRADE_COST, type BuildingType, type Cost, type Res, type UnitType } from "./config";
import { G, addBuilding, bump, notify, popCap, spawnUnit, ui, type Order } from "./state";
import { sfx } from "./audio";

export function canAfford(c: Cost) { return (Object.keys(c) as Res[]).every((k) => G.res[k] >= (c[k] ?? 0)); }
export function pay(c: Cost) { for (const k of Object.keys(c) as Res[]) G.res[k] -= c[k] ?? 0; }
export function costText(c: Cost) { return (Object.keys(c) as Res[]).map((k) => `${c[k]} ${k}`).join(", "); }

export function isUnlocked(t: BuildingType) { const r = BUILDINGS[t].requires; return !r || G.research.includes(r); }

export function placementValid(t: BuildingType, x: number, z: number) {
  const d = BUILDINGS[t];
  const w = G.world;
  if (Math.hypot(x, z) > 96) return false;
  if (w.isWater(x, z)) return false;
  const h0 = w.height(x, z);
  const rr = d.radius;
  for (const [ox, oz] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr]] as const) {
    const h = w.height(x + ox, z + oz);
    if (Math.abs(h - h0) > (d.segment ? 1.6 : 1.3) || h < 0.25) return false;
  }
  for (const b of G.buildings) {
    const bd = BUILDINGS[b.type];
    const min = d.segment && bd.segment ? 1.4 : rr + bd.radius - 0.2;
    if (Math.hypot(b.x - x, b.z - z) < min) return false;
  }
  for (let i = 0; i < w.trees.length; i++) {
    const tr = w.trees[i]!;
    if ((G.treeHp[i] ?? 0) > 0 && Math.abs(tr.x - x) < rr + 1 && Math.abs(tr.z - z) < rr + 1 && Math.hypot(tr.x - x, tr.z - z) < rr + 0.8) return false;
  }
  for (let i = 0; i < w.rocks.length; i++) {
    const r = w.rocks[i]!;
    if ((G.rockAmt[i] ?? 0) > 0 && Math.hypot(r.x - x, r.z - z) < rr + 1.2) return false;
  }
  return true;
}

function assignBuilders(id: number, n: number) {
  const b = G.buildings.find((q) => q.id === id); if (!b) return;
  const ws = G.units.filter((u) => u.type === "worker" && u.order.kind !== "build").sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z)).slice(0, n);
  for (const w of ws) w.order = { kind: "build", id };
}

export function placeBuilding(t: BuildingType, x: number, z: number, rot: number) {
  const d = BUILDINGS[t];
  if (!isUnlocked(t)) { notify(`${d.name} requires ${TECHS[d.requires!]?.name}.`, "bad"); sfx("error"); return false; }
  if (!canAfford(d.cost)) { notify(`Not enough resources for ${d.name}.`, "bad"); sfx("error"); return false; }
  if (!placementValid(t, x, z)) { sfx("error"); return false; }
  pay(d.cost);
  const b = addBuilding(t, x, z, rot);
  assignBuilders(b.id, 2);
  sfx("place"); bump();
  return true;
}

export function wallPoints(ax: number, az: number, bx: number, bz: number) {
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / 2.6));
  const rot = Math.atan2(bx - ax, bz - az);
  const pts: { x: number; z: number; rot: number }[] = [];
  for (let i = 1; i <= n; i++) pts.push({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, rot });
  return pts;
}

export function placeWall(t: BuildingType, ax: number, az: number, bx: number, bz: number) {
  const d = BUILDINGS[t];
  if (!isUnlocked(t)) { notify(`${d.name} requires ${TECHS[d.requires!]?.name}.`, "bad"); sfx("error"); return 0; }
  let placed = 0;
  let firstId = -1;
  for (const p of wallPoints(ax, az, bx, bz)) {
    if (!canAfford(d.cost)) { notify("Ran out of resources while building the wall.", "bad"); break; }
    if (!placementValid(t, p.x, p.z)) continue;
    pay(d.cost);
    const b = addBuilding(t, p.x, p.z, p.rot);
    if (firstId < 0) firstId = b.id;
    placed++;
  }
  if (placed) { if (firstId > 0) assignBuilders(firstId, 3); sfx("place"); bump(); } else sfx("error");
  return placed;
}

export function recruit(bid: number, t: UnitType) {
  const b = G.buildings.find((q) => q.id === bid);
  const d = UNITS[t];
  if (!b || !b.built || b.type !== d.from) return false;
  if (G.units.length >= popCap()) { notify("Population limit reached. Build houses.", "bad"); sfx("error"); return false; }
  if (!canAfford(d.cost)) { notify(`Not enough resources for ${d.name}.`, "bad"); sfx("error"); return false; }
  pay(d.cost);
  const a = Math.random() * Math.PI * 2;
  const r = BUILDINGS[b.type].radius + 1.5;
  const u = spawnUnit(t, b.x + Math.cos(a) * r, b.z + Math.sin(a) * r);
  u.homeX = u.x; u.homeZ = u.z;
  sfx("recruit"); sfx("voice", 0.3); notify(`${d.name} recruited.`, "good");
  return true;
}

export function techAvailable(id: string) {
  const t = TECHS[id]!;
  if (G.research.includes(id)) return { ok: false, why: "Researched" };
  if (t.requires && !t.requires.every((r) => G.research.includes(r))) return { ok: false, why: `Needs ${t.requires.map((r) => TECHS[r]?.name).join(", ")}` };
  if (t.building && !G.buildings.some((b) => b.type === t.building && b.built)) return { ok: false, why: `Needs ${BUILDINGS[t.building].name}` };
  return { ok: true, why: "" };
}
export function startResearch(id: string) {
  const t = TECHS[id]!;
  if (G.researching) { notify("Already researching.", "bad"); sfx("error"); return false; }
  const av = techAvailable(id);
  if (!av.ok) { notify(av.why, "bad"); sfx("error"); return false; }
  if (!canAfford(t.cost)) { notify(`Not enough resources for ${t.name}.`, "bad"); sfx("error"); return false; }
  pay(t.cost);
  G.researching = { id, t: 0, dur: 25 };
  sfx("magic"); bump();
  return true;
}

export function upgradeCost(bid: number) {
  const b = G.buildings.find((q) => q.id === bid)!;
  return UPGRADE_COST(BUILDINGS[b.type].cost, b.level);
}
export function upgradeBuilding(bid: number) {
  const b = G.buildings.find((q) => q.id === bid);
  if (!b || !b.built) return false;
  if (b.level >= 3) { notify("Maximum level reached.", "bad"); return false; }
  const c = upgradeCost(bid);
  if (!canAfford(c)) { notify("Not enough resources to upgrade.", "bad"); sfx("error"); return false; }
  pay(c);
  b.level++; b.maxHp *= 1.4; b.hp = b.maxHp;
  sfx("build"); notify(`${BUILDINGS[b.type].name} upgraded to level ${b.level}.`, "good");
  return true;
}
export function repairCost(bid: number): Cost {
  const b = G.buildings.find((q) => q.id === bid)!;
  const miss = 1 - b.hp / b.maxHp;
  const c: Cost = {};
  const base = BUILDINGS[b.type].cost;
  const keys = Object.keys(base) as Res[];
  if (!keys.length) { c.stone = Math.ceil(miss * 200); return c; }
  for (const k of keys) c[k] = Math.ceil((base[k] ?? 0) * 0.5 * miss);
  return c;
}
export function repairBuilding(bid: number) {
  const b = G.buildings.find((q) => q.id === bid);
  if (!b || !b.built || b.hp >= b.maxHp) return false;
  const c = repairCost(bid);
  if (!canAfford(c)) { notify("Not enough resources to repair.", "bad"); sfx("error"); return false; }
  pay(c); b.hp = b.maxHp;
  G.fx.push({ id: G.nextId++, kind: "build", x: b.x, y: G.world.height(b.x, b.z) + 2, z: b.z, t: 0 });
  sfx("build"); bump();
  return true;
}
export function demolish(bid: number) {
  const b = G.buildings.find((q) => q.id === bid);
  if (!b || b.type === "castle") return false;
  const base = BUILDINGS[b.type].cost;
  for (const k of Object.keys(base) as Res[]) G.res[k] += Math.floor((base[k] ?? 0) * 0.5 * (b.built ? b.hp / b.maxHp : 1));
  G.buildings = G.buildings.filter((q) => q.id !== bid);
  ui.selBuilding = null; bump();
  return true;
}

export function unitUpgradeCost(level: number): Cost { return { food: 30 * level, iron: 15 * level }; }
export function upgradeUnits(ids: number[]) {
  let n = 0;
  for (const id of ids) {
    const u = G.units.find((q) => q.id === id);
    if (!u || u.level >= 5) continue;
    const c = unitUpgradeCost(u.level);
    if (!canAfford(c)) { notify("Not enough resources to train further.", "bad"); break; }
    pay(c); u.level++; u.maxHp *= 1.15; u.hp = u.maxHp; n++;
  }
  if (n) { sfx("recruit"); notify(`${n} unit(s) trained.`, "good"); }
  return n;
}

export function orderUnits(ids: number[], order: Order) {
  const us = G.units.filter((u) => ids.includes(u.id));
  us.forEach((u, i) => {
    u.garrison = -1;
    if (order.kind === "move") {
      const cols = Math.ceil(Math.sqrt(us.length));
      const ox = ((i % cols) - (cols - 1) / 2) * 1.6, oz = (Math.floor(i / cols) - (cols - 1) / 2) * 1.6;
      u.order = { kind: "move", x: order.x + ox, z: order.z + oz };
      u.homeX = order.x + ox; u.homeZ = order.z + oz;
    } else u.order = { ...order } as Order;
    u.targetId = -1; u.state = "idle";
  });
  if (us.length) sfx("voice", 0.25);
}

export function startWaveNow() { if (G.phase === "prep") G.timer = 0.01; }
export function commandDragon(x: number, z: number) { if (G.dragon.hatched && G.dragon.respawn <= 0) { G.dragon.cmdX = x; G.dragon.cmdZ = z; sfx("roar", 1); } }
