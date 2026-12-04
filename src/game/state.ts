// Mutable game state (per-frame) + a throttled snapshot store for React UI.
import { BUILDINGS, PREP_SECONDS, type BuildingType, type EnemyType, type Res, type UnitType, UNITS } from "./config";
import { createWorld, type WorldGen } from "./world";

export interface Building { id: number; type: BuildingType; x: number; z: number; rot: number; hp: number; maxHp: number; level: number; progress: number; built: boolean; cd: number; trapCd: number }
export type Order =
  | { kind: "none" }
  | { kind: "move"; x: number; z: number }
  | { kind: "guard"; id: number }
  | { kind: "follow"; id: number }
  | { kind: "patrol"; ax: number; az: number; bx: number; bz: number; leg: 0 | 1 }
  | { kind: "gather"; node: number; nodeKind: "tree" | "rock" }
  | { kind: "build"; id: number };
export interface Unit {
  id: number; type: UnitType; x: number; z: number; y: number; face: number; hp: number; maxHp: number; level: number; xp: number;
  order: Order; state: string; targetId: number; cd: number; carry: number; carryRes: Res | null; work: number; anim: number; speed: number;
  homeX: number; homeZ: number; moving: boolean; garrison: number;
}
export interface Enemy { id: number; type: EnemyType; x: number; z: number; face: number; hp: number; maxHp: number; targetId: number; targetKind: "b" | "u" | ""; cd: number; anim: number; spawnT: number; slow: number; retarget: number; attacking: boolean }
export interface Projectile { id: number; kind: "arrow" | "magic" | "rock" | "fire"; fx: number; fy: number; fz: number; tx: number; ty: number; tz: number; t: number; dur: number; targetId: number; dmg: number; splash: number; arc: number }
export interface Fx { id: number; kind: "hit" | "spawn" | "boom" | "chop" | "build" | "heal" | "fire"; x: number; y: number; z: number; t: number }
export interface Dragon { hatched: boolean; x: number; y: number; z: number; face: number; hp: number; maxHp: number; level: number; state: "nest" | "fly" | "attack" | "land"; targetId: number; cd: number; flap: number; cmdX: number | null; cmdZ: number | null; respawn: number }

export type Weather = "sunny" | "cloudy" | "rain" | "heavyrain" | "fog" | "snow" | "storm";
export type Quality = "low" | "medium" | "high" | "ultra";
export interface Settings { quality: Quality; master: number; music: number; sfx: number; muted: boolean; grid: boolean }

export interface GameState {
  seed: number; world: WorldGen; time: number; phase: "prep" | "attack"; timer: number; wave: number;
  res: Record<Res, number>; treeHp: Float32Array; rockAmt: Float32Array; treeVersion: number; rockVersion: number;
  buildings: Building[]; units: Unit[]; enemies: Enemy[]; projectiles: Projectile[]; fx: Fx[];
  spawnQueue: { type: EnemyType; at: number; spawn: number }[];
  research: string[]; researching: { id: string; t: number; dur: number } | null;
  dragon: Dragon; dayT: number; weather: Weather; weatherT: number; lightning: number;
  nextId: number; status: "menu" | "playing" | "paused" | "defeat" | "victory"; endless: boolean;
  kills: number; notices: { id: number; text: string; tone: "info" | "good" | "bad"; t: number }[];
}

export const settings: Settings = { quality: "high", master: 0.7, music: 0.5, sfx: 0.8, muted: false, grid: true };

export interface UiState {
  placing: BuildingType | null; rot: number; wallStart: { x: number; z: number } | null;
  selUnits: number[]; selBuilding: number | null; selEnemy: number | null; selNode: { kind: "tree" | "rock"; i: number } | null;
  cmdMode: "move" | "guard" | "follow" | "patrol" | null; patrolA: { x: number; z: number } | null;
  focus: { x: number; z: number; dist?: number } | null; hover: { x: number; z: number; valid: boolean } | null;
}
export const ui: UiState = { placing: null, rot: 0, wallStart: null, selUnits: [], selBuilding: null, selEnemy: null, selNode: null, cmdMode: null, patrolA: null, focus: null, hover: null };

export let G: GameState = makeState(1234, false);

export function makeState(seed: number, playing: boolean): GameState {
  const world = createWorld(seed);
  const s: GameState = {
    seed, world, time: 0, phase: "prep", timer: PREP_SECONDS, wave: 1,
    res: { wood: 150, stone: 60, iron: 10, food: 120, crystal: 0 },
    treeHp: new Float32Array(world.trees.length).fill(1).map((_, i) => 30 + (world.trees[i]?.s ?? 1) * 20),
    rockAmt: new Float32Array(world.rocks.length).map((_, i) => { const r = world.rocks[i]; return r?.type === "crystal" ? 25 : r?.type === "iron" ? 80 : 120; }),
    treeVersion: 1, rockVersion: 1, buildings: [], units: [], enemies: [], projectiles: [], fx: [], spawnQueue: [],
    research: [], researching: null,
    dragon: { hatched: false, x: 0, y: 0, z: 0, face: 0, hp: 900, maxHp: 900, level: 1, state: "nest", targetId: -1, cd: 0, flap: 0, cmdX: null, cmdZ: null, respawn: 0 },
    dayT: 0.25, weather: "sunny", weatherT: 80, lightning: 0, nextId: 1, status: playing ? "playing" : "menu", endless: false, kills: 0, notices: [],
  };
  return s;
}

export function setState(s: GameState) { G = s; resetUi(); bump(); }
export function resetUi() { Object.assign(ui, { placing: null, wallStart: null, selUnits: [], selBuilding: null, selEnemy: null, selNode: null, cmdMode: null, patrolA: null, hover: null }); }

export function newGame(seed = Math.floor(Math.random() * 1e9)) {
  const s = makeState(seed, true);
  G = s;
  const c = addBuilding("castle", 0, 0, 0, true);
  void c;
  for (let i = 0; i < 5; i++) spawnUnit("worker", 4 + i * 1.2, 8);
  spawnUnit("swordsman", -5, 8); spawnUnit("swordsman", -6.5, 8); spawnUnit("archer", -8, 8);
  // starter torches/houses
  addBuilding("house_wood", 10, -8, 0.4, true);
  addBuilding("farm", -12, -9, 0, true);
  resetUi();
  notify("The forest stirs. Prepare your defenses.", "info");
  bump();
}

export function addBuilding(type: BuildingType, x: number, z: number, rot: number, instant = false) {
  const d = BUILDINGS[type];
  const hpMul = (type.startsWith("wall") && G.research.includes("carpentry") ? 1.25 : 1) * (d.attack && G.research.includes("siege") ? 1.25 : 1);
  const b: Building = { id: G.nextId++, type, x, z, rot, maxHp: d.hp * hpMul, hp: instant ? d.hp * hpMul : d.hp * hpMul * 0.1, level: 1, progress: instant ? 1 : 0, built: instant, cd: 0, trapCd: 0 };
  G.buildings.push(b);
  return b;
}

export function spawnUnit(type: UnitType, x: number, z: number) {
  const d = UNITS[type];
  const soldier = type !== "worker";
  const hpMul = soldier && G.research.includes("plate") ? 1.25 : 1;
  const u: Unit = { id: G.nextId++, type, x, z, y: G.world.height(x, z), face: 0, hp: d.hp * hpMul, maxHp: d.hp * hpMul, level: 1, xp: 0, order: { kind: "none" }, state: "idle", targetId: -1, cd: 0, carry: 0, carryRes: null, work: 0, anim: Math.random() * 10, speed: d.speed, homeX: x, homeZ: z, moving: false, garrison: -1 };
  G.units.push(u);
  return u;
}

export function notify(text: string, tone: "info" | "good" | "bad" = "info") {
  G.notices.push({ id: G.nextId++, text, tone, t: G.time });
  if (G.notices.length > 5) G.notices.shift();
  bump();
}

export function storageCap() {
  let c = 0;
  for (const b of G.buildings) if (b.built) c += (BUILDINGS[b.type].storage ?? 0) * (b.type === "castle" ? b.level : 1);
  return c;
}
export function popCap() {
  let c = 0;
  for (const b of G.buildings) if (b.built) c += BUILDINGS[b.type].pop ?? 0;
  return c;
}

// --- snapshot store for React ---
let version = 0;
const listeners = new Set<() => void>();
export function bump() { version++; listeners.forEach((l) => l()); }
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
export function getVersion() { return version; }
