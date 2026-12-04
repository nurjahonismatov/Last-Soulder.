// Game data: buildings, units, enemies, techs. Plain data, tune here.
export type Res = "wood" | "stone" | "iron" | "food" | "crystal";
export type Cost = Partial<Record<Res, number>>;
export const RES_LIST: Res[] = ["wood", "stone", "iron", "food", "crystal"];
export const RES_LABEL: Record<Res, string> = { wood: "Wood", stone: "Stone", iron: "Iron", food: "Food", crystal: "Crystals" };

export const PREP_SECONDS = 300;
export const VICTORY_WAVE = 10;

export type BuildingType =
  | "castle" | "house_wood" | "house_stone" | "wall_wood" | "wall_stone" | "watchtower" | "archer_tower"
  | "barracks" | "blacksmith" | "farm" | "lumber_mill" | "mine" | "storage" | "magic_tower" | "dragon_nest"
  | "healing" | "lava_moat" | "trap" | "catapult";

export type BuildingCat = "economy" | "military" | "defense" | "magic";

export interface BuildingDef {
  name: string; cat: BuildingCat; cost: Cost; hp: number; build: number; radius: number;
  desc: string; requires?: string; segment?: boolean; blocks?: boolean;
  pop?: number; storage?: number; produce?: Partial<Record<Res, number>>;
  attack?: { range: number; dmg: number; rate: number; kind: "arrow" | "magic" | "rock" };
}

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  castle: { name: "Main Castle", cat: "economy", cost: {}, hp: 3000, build: 1, radius: 6, blocks: true, pop: 8, storage: 400, desc: "Heart of the fortress. If it falls, the game is lost.", attack: { range: 20, dmg: 14, rate: 1.2, kind: "arrow" } },
  house_wood: { name: "Wooden House", cat: "economy", cost: { wood: 40 }, hp: 300, build: 12, radius: 2.4, blocks: true, pop: 4, desc: "+4 population." },
  house_stone: { name: "Stone House", cat: "economy", cost: { wood: 30, stone: 50 }, hp: 700, build: 20, radius: 2.6, blocks: true, pop: 8, desc: "+8 population, sturdy.", requires: "masonry" },
  farm: { name: "Farm", cat: "economy", cost: { wood: 50 }, hp: 250, build: 14, radius: 3.6, produce: { food: 0.8 }, desc: "Produces food over time." },
  lumber_mill: { name: "Lumber Mill", cat: "economy", cost: { wood: 60, stone: 20 }, hp: 400, build: 18, radius: 3, produce: { wood: 0.5 }, blocks: true, desc: "Produces wood and acts as a drop-off point." },
  mine: { name: "Mine", cat: "economy", cost: { wood: 70, stone: 30 }, hp: 450, build: 20, radius: 3, produce: { stone: 0.35, iron: 0.15 }, blocks: true, desc: "Produces stone and iron. Drop-off point." },
  storage: { name: "Storage", cat: "economy", cost: { wood: 80 }, hp: 500, build: 15, radius: 3, storage: 300, blocks: true, desc: "+300 storage for each resource. Drop-off point." },
  barracks: { name: "Barracks", cat: "military", cost: { wood: 90, stone: 40 }, hp: 700, build: 22, radius: 3.6, blocks: true, desc: "Recruit swordsmen and archers." },
  blacksmith: { name: "Blacksmith", cat: "military", cost: { wood: 60, stone: 60, iron: 10 }, hp: 600, build: 22, radius: 3, blocks: true, desc: "Recruit guardians. Unlocks weapon & armor research." },
  healing: { name: "Healing Shrine", cat: "military", cost: { wood: 40, stone: 40, crystal: 5 }, hp: 400, build: 18, radius: 2.6, blocks: true, desc: "Heals friendly units nearby." },
  wall_wood: { name: "Wooden Wall", cat: "defense", cost: { wood: 6 }, hp: 260, build: 3, radius: 1.6, segment: true, blocks: true, desc: "Cheap palisade. Draw by clicking points." },
  wall_stone: { name: "Stone Wall", cat: "defense", cost: { stone: 10 }, hp: 900, build: 6, radius: 1.6, segment: true, blocks: true, desc: "Strong stone wall. Draw by clicking points.", requires: "masonry" },
  lava_moat: { name: "Lava Moat", cat: "defense", cost: { stone: 8, crystal: 1 }, hp: 9999, build: 5, radius: 1.6, segment: true, desc: "Burning lava channel. Damages and slows monsters.", requires: "lava" },
  trap: { name: "Spike Trap", cat: "defense", cost: { wood: 15, iron: 5 }, hp: 9999, build: 4, radius: 1.2, desc: "Hidden spikes that strike monsters." },
  watchtower: { name: "Watchtower", cat: "defense", cost: { wood: 50 }, hp: 350, build: 12, radius: 1.8, blocks: true, desc: "Light arrow fire.", attack: { range: 16, dmg: 6, rate: 1.4, kind: "arrow" } },
  archer_tower: { name: "Archer Tower", cat: "defense", cost: { wood: 60, stone: 50 }, hp: 650, build: 18, radius: 2, blocks: true, desc: "Shoots arrows. Garrison archers for more fire.", attack: { range: 22, dmg: 12, rate: 1.0, kind: "arrow" } },
  catapult: { name: "Catapult", cat: "defense", cost: { wood: 80, iron: 20 }, hp: 400, build: 18, radius: 2.2, blocks: true, desc: "Long range splash boulders.", attack: { range: 34, dmg: 30, rate: 0.25, kind: "rock" }, requires: "siege" },
  magic_tower: { name: "Magic Tower", cat: "magic", cost: { stone: 80, crystal: 15 }, hp: 700, build: 24, radius: 2.2, blocks: true, desc: "Arcane bolts. Recruit mages.", attack: { range: 26, dmg: 22, rate: 0.8, kind: "magic" }, requires: "arcana" },
  dragon_nest: { name: "Dragon Nest", cat: "magic", cost: { stone: 150, iron: 60, crystal: 40 }, hp: 1200, build: 40, radius: 4, blocks: true, desc: "Hatches your dragon. Recruit dragon riders.", requires: "dragonlore" },
};

export const BUILD_ORDER: BuildingType[] = [
  "house_wood", "house_stone", "farm", "lumber_mill", "mine", "storage",
  "barracks", "blacksmith", "healing",
  "wall_wood", "wall_stone", "lava_moat", "trap", "watchtower", "archer_tower", "catapult",
  "magic_tower", "dragon_nest",
];

export type UnitType = "worker" | "swordsman" | "archer" | "guardian" | "mage" | "rider";
export interface UnitDef { name: string; cost: Cost; hp: number; atk: number; range: number; rate: number; speed: number; from: BuildingType; desc: string; armor: number }
export const UNITS: Record<UnitType, UnitDef> = {
  worker: { name: "Worker", cost: { food: 25 }, hp: 60, atk: 4, range: 1.4, rate: 1, speed: 4.2, from: "castle", desc: "Gathers resources and constructs.", armor: 0 },
  swordsman: { name: "Swordsman", cost: { food: 40, iron: 10 }, hp: 160, atk: 14, range: 1.7, rate: 1.1, speed: 4.4, from: "barracks", desc: "Close-range defender.", armor: 2 },
  archer: { name: "Archer", cost: { food: 35, wood: 25 }, hp: 90, atk: 10, range: 16, rate: 1.1, speed: 4.6, from: "barracks", desc: "Ranged defender. Can garrison towers.", armor: 0 },
  guardian: { name: "Guardian", cost: { food: 60, iron: 35 }, hp: 380, atk: 18, range: 1.9, rate: 0.8, speed: 3.4, from: "blacksmith", desc: "Heavy armored defender.", armor: 6 },
  mage: { name: "Mage", cost: { food: 50, crystal: 8 }, hp: 100, atk: 26, range: 18, rate: 0.7, speed: 4, from: "magic_tower", desc: "Arcane splash attacks.", armor: 0 },
  rider: { name: "Dragon Rider", cost: { food: 90, iron: 40, crystal: 20 }, hp: 420, atk: 30, range: 6, rate: 0.9, speed: 7.5, from: "dragon_nest", desc: "Fast mounted elite. Burns foes.", armor: 4 },
};

export type EnemyType = "zombie" | "runner" | "armored" | "brute" | "wraith" | "boss";
export interface EnemyDef { name: string; hp: number; atk: number; speed: number; rate: number; armor: number; scale: number; reward: number }
export const ENEMIES: Record<EnemyType, EnemyDef> = {
  zombie: { name: "Ghoul", hp: 70, atk: 8, speed: 2.1, rate: 1, armor: 0, scale: 1, reward: 4 },
  runner: { name: "Feral Runner", hp: 50, atk: 7, speed: 4.4, rate: 1.4, armor: 0, scale: 0.85, reward: 4 },
  armored: { name: "Iron Husk", hp: 170, atk: 12, speed: 1.8, rate: 0.9, armor: 5, scale: 1.1, reward: 8 },
  brute: { name: "Forest Troll", hp: 520, atk: 34, speed: 1.6, rate: 0.6, armor: 3, scale: 1.9, reward: 20 },
  wraith: { name: "Shade Wraith", hp: 110, atk: 14, speed: 3.2, rate: 1, armor: 1, scale: 1, reward: 10 },
  boss: { name: "Elder Rotwood", hp: 3200, atk: 70, speed: 1.4, rate: 0.5, armor: 8, scale: 3.4, reward: 150 },
};

export function waveComposition(wave: number): EnemyType[] {
  const list: EnemyType[] = [];
  const add = (t: EnemyType, n: number) => { for (let i = 0; i < n; i++) list.push(t); };
  const s = 1 + (wave - 1) * 0.35;
  add("zombie", Math.round(6 * s));
  if (wave >= 2) add("runner", Math.round(4 * s));
  if (wave >= 3) add("armored", Math.round(2 * s));
  if (wave >= 4) add("brute", Math.floor(wave / 2));
  if (wave >= 4) add("wraith", Math.round(wave * 0.8));
  if (wave % 5 === 0) add("boss", Math.max(1, wave / 5));
  return list;
}

export interface TechDef { name: string; cat: string; cost: Cost; requires?: string[]; building?: BuildingType; desc: string }
export const TECHS: Record<string, TechDef> = {
  masonry: { name: "Masonry", cat: "Construction", cost: { wood: 60, stone: 40 }, desc: "Unlocks stone houses and stone walls." },
  carpentry: { name: "Carpentry", cat: "Construction", cost: { wood: 120 }, desc: "Construction 40% faster; walls +25% HP." },
  tools: { name: "Iron Tools", cat: "Resources", cost: { wood: 50, iron: 15 }, desc: "Workers carry +60% per trip." },
  farming: { name: "Crop Rotation", cat: "Resources", cost: { wood: 80, food: 40 }, desc: "Farms produce +75% food." },
  blades: { name: "Tempered Blades", cat: "Weapons", cost: { iron: 40, wood: 30 }, building: "blacksmith", desc: "All soldiers +30% attack." },
  bows: { name: "Longbows", cat: "Weapons", cost: { wood: 90, iron: 10 }, desc: "Archers & towers +4 range, +20% dmg." },
  plate: { name: "Plate Armor", cat: "Armor", cost: { iron: 60 }, building: "blacksmith", desc: "Soldiers +3 armor, +25% HP." },
  siege: { name: "Siege Engineering", cat: "Defense", cost: { wood: 100, iron: 30 }, requires: ["masonry"], desc: "Unlocks catapults. Towers +25% HP." },
  lava: { name: "Lava Channeling", cat: "Defense", cost: { stone: 80, crystal: 10 }, requires: ["masonry"], desc: "Unlocks the lava moat." },
  arcana: { name: "Arcana", cat: "Magic", cost: { crystal: 12, stone: 40 }, desc: "Unlocks magic towers and mages." },
  storms: { name: "Storm Sigils", cat: "Magic", cost: { crystal: 30 }, requires: ["arcana"], desc: "Magic bolts chain and +40% dmg." },
  dragonlore: { name: "Dragon Lore", cat: "Dragon", cost: { crystal: 25, iron: 40 }, requires: ["arcana"], desc: "Unlocks the dragon nest." },
  dragonfire: { name: "Inferno Breath", cat: "Dragon", cost: { crystal: 40, iron: 40 }, requires: ["dragonlore"], desc: "Dragon fire +60% dmg and wider." },
  dragonscale: { name: "Dragon Scales", cat: "Dragon", cost: { crystal: 30, iron: 60 }, requires: ["dragonlore"], desc: "Dragon +80% HP and regenerates." },
};

export const UPGRADE_COST = (base: Cost, level: number): Cost => {
  const c: Cost = {};
  for (const k of Object.keys(base) as Res[]) c[k] = Math.round((base[k] ?? 0) * 0.8 * level + 20);
  if (!Object.keys(base).length) { c.stone = 150 * level; c.iron = 40 * level; }
  return c;
};
