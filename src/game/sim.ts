// Fixed-order simulation step. Plain TS: no React, no three.js.
import { BUILDINGS, ENEMIES, PREP_SECONDS, TECHS, UNITS, VICTORY_WAVE, waveComposition, type Res } from "./config";
import { G, bump, notify, storageCap, type Building, type Enemy, type Unit, type Weather } from "./state";
import { setMusic, sfx } from "./audio";

let uiTick = 0;
const has = (t: string) => G.research.includes(t);

export function step(dt: number) {
  if (G.status !== "playing") return;
  G.time += dt;
  phaseAndSky(dt);
  economy(dt);
  const bMap = new Map<number, Building>(); for (const b of G.buildings) bMap.set(b.id, b);
  const uMap = new Map<number, Unit>(); for (const u of G.units) uMap.set(u.id, u);
  const eMap = new Map<number, Enemy>(); for (const e of G.enemies) eMap.set(e.id, e);
  spawning(dt);
  for (const u of G.units) unitStep(u, dt, bMap, uMap, eMap);
  for (const e of G.enemies) enemyStep(e, dt, bMap, uMap);
  towers(dt, eMap);
  dragonStep(dt, eMap);
  projectiles(dt, eMap);
  cleanup();
  uiTick += dt;
  if (uiTick > 0.25) { uiTick = 0; bump(); }
}

// ---------- phase, day/night, weather ----------
function phaseAndSky(dt: number) {
  if (G.phase === "prep") {
    G.timer -= dt;
    const target = 0.27 + 0.5 * (1 - G.timer / PREP_SECONDS);
    if (G.dayT > 0.9 || G.dayT < 0.2) { G.dayT += dt * 0.03; if (G.dayT >= 1.27) G.dayT -= 1; if (G.dayT > 0.25 && G.dayT < 0.3) G.dayT = target; }
    else G.dayT += (target - G.dayT) * Math.min(1, dt * 0.5);
    if (G.timer <= 30 && G.timer + dt > 30) { notify("30 seconds until the attack!", "bad"); sfx("horn", 2); }
    if (G.timer <= 0) startWave();
  } else {
    G.dayT = Math.min(1.18, G.dayT + dt / 260);
    if (G.spawnQueue.length === 0 && G.enemies.length === 0) endWave();
  }
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    const night = G.phase === "attack";
    const pool: Weather[] = night ? ["cloudy", "fog", "rain", "storm", "snow", "sunny"] : ["sunny", "sunny", "cloudy", "rain", "fog", "heavyrain", "snow"];
    G.weather = pool[Math.floor(Math.random() * pool.length)]!;
    G.weatherT = 70 + Math.random() * 80;
  }
  if (G.weather === "storm" && Math.random() < dt * 0.12) { G.lightning = 1; setTimeout(() => sfx("thunder", 1), 400); }
  G.lightning = Math.max(0, G.lightning - dt * 3);
  if (G.researching) {
    G.researching.t += dt;
    if (G.researching.t >= G.researching.dur) {
      const id = G.researching.id; G.research.push(id); G.researching = null;
      notify(`Research complete: ${TECHS[id]?.name}`, "good"); sfx("victory");
      if (id === "dragonscale") { G.dragon.maxHp *= 1.8; G.dragon.hp = G.dragon.maxHp; }
    }
  }
}

function startWave() {
  G.phase = "attack"; G.timer = 0;
  const comp = waveComposition(G.wave);
  const sp = G.world.spawns;
  const active = sp.slice(0, Math.min(sp.length, 1 + Math.floor(G.wave / 2)));
  comp.forEach((type, i) => G.spawnQueue.push({ type, at: G.time + 2 + i * (type === "boss" ? 3 : 1.1), spawn: i % active.length }));
  notify(`Wave ${G.wave} emerges from the forest!`, "bad");
  sfx("horn", 1); setMusic("attack");
}

function endWave() {
  const w = G.wave;
  const reward: Partial<Record<Res, number>> = { wood: 60 + w * 25, stone: 40 + w * 15, iron: 10 + w * 8, food: 50 + w * 15, crystal: 2 + w * 2 };
  addRes(reward);
  notify(`Wave ${w} survived! Rewards collected.`, "good"); sfx("victory");
  G.wave++; G.phase = "prep"; G.timer = PREP_SECONDS; setMusic("prep");
  for (const u of G.units) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.5);
  if (w >= VICTORY_WAVE && !G.endless) { G.status = "victory"; }
  bump();
}

function addRes(r: Partial<Record<Res, number>>) {
  const cap = storageCap();
  for (const k of Object.keys(r) as Res[]) G.res[k] = Math.min(cap, G.res[k] + (r[k] ?? 0));
}

// ---------- economy ----------
function economy(dt: number) {
  const cap = storageCap();
  for (const b of G.buildings) {
    if (!b.built) continue;
    const p = BUILDINGS[b.type].produce;
    if (p) for (const k of Object.keys(p) as Res[]) {
      let rate = (p[k] ?? 0) * (1 + (b.level - 1) * 0.5);
      if (k === "food" && has("farming")) rate *= 1.75;
      G.res[k] = Math.min(cap, G.res[k] + rate * dt);
    }
    if (b.type === "healing") for (const u of G.units) if (Math.hypot(u.x - b.x, u.z - b.z) < 12 && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 10 * b.level * dt);
  }
  if (G.dragon.hatched && has("dragonscale") && G.dragon.hp > 0) G.dragon.hp = Math.min(G.dragon.maxHp, G.dragon.hp + 6 * dt);
}

// ---------- helpers ----------
const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
function moveTo(o: { x: number; z: number; face: number }, tx: number, tz: number, speed: number, dt: number, stop = 0.3) {
  const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
  if (d <= stop) return true;
  let s = speed;
  if (G.world.isWater(o.x, o.z)) s *= 0.45;
  const st = Math.min(d - stop * 0.5, s * dt);
  o.x += (dx / d) * st; o.z += (dz / d) * st;
  const tf = Math.atan2(dx, dz);
  let df = tf - o.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
  o.face += df * Math.min(1, dt * 10);
  return false;
}
function face(o: { x: number; z: number; face: number }, tx: number, tz: number) { o.face = Math.atan2(tx - o.x, tz - o.z); }

export function unitAtk(u: Unit) {
  let a = UNITS[u.type].atk * (1 + 0.15 * (u.level - 1));
  if (u.type !== "worker" && has("blades")) a *= 1.3;
  if (u.type === "archer" && has("bows")) a *= 1.2;
  if (u.type === "mage" && has("storms")) a *= 1.4;
  return a;
}
function unitRange(u: Unit) { let r = UNITS[u.type].range; if (u.type === "archer" && has("bows")) r += 4; if (u.garrison >= 0) r += 5; return r; }
function armorOf(u: Unit) { return UNITS[u.type].armor + (u.type !== "worker" && has("plate") ? 3 : 0) + (u.level - 1); }

function damageEnemy(e: Enemy, dmg: number, by?: Unit) {
  if (e.hp <= 0) return;
  e.hp -= Math.max(1, dmg - ENEMIES[e.type].armor);
  G.fx.push({ id: G.nextId++, kind: "hit", x: e.x, y: G.world.height(e.x, e.z) + 1.2 * ENEMIES[e.type].scale, z: e.z, t: 0 });
  if (e.hp <= 0) {
    G.kills++;
    sfx("death", 0.1);
    if (by) { by.xp += ENEMIES[e.type].reward * 3; while (by.xp >= by.level * 60 && by.level < 5) { by.xp -= by.level * 60; by.level++; by.maxHp *= 1.1; by.hp = by.maxHp; notify(`${UNITS[by.type].name} reached level ${by.level}!`, "good"); } }
    addRes({ food: ENEMIES[e.type].reward * 0.5, crystal: e.type === "boss" ? 20 : e.type === "wraith" ? 1 : 0 });
    if (e.type === "boss") notify("The Elder Rotwood has fallen!", "good");
  }
}
function splash(x: number, z: number, r: number, dmg: number, by?: Unit) {
  for (const e of G.enemies) if (e.hp > 0 && dist(x, z, e.x, e.z) < r) damageEnemy(e, dmg, by);
}

function dropOff(u: Unit, bMap: Map<number, Building>): Building | null {
  void bMap;
  let best: Building | null = null, bd = 1e9;
  for (const b of G.buildings) {
    if (!b.built) continue;
    if (!(b.type === "castle" || b.type === "storage" || b.type === "lumber_mill" || b.type === "mine")) continue;
    const d = dist(u.x, u.z, b.x, b.z); if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function findNode(u: Unit, pref: "tree" | "rock", rockType?: string): { node: number; kind: "tree" | "rock" } | null {
  const w = G.world; let best = -1, bd = 1e9;
  if (pref === "tree") {
    for (let i = 0; i < w.trees.length; i++) { if ((G.treeHp[i] ?? 0) <= 0) continue; const t = w.trees[i]!; const d = dist(u.x, u.z, t.x, t.z); if (d < bd) { bd = d; best = i; } }
  } else {
    for (let i = 0; i < w.rocks.length; i++) { if ((G.rockAmt[i] ?? 0) <= 0) continue; const r = w.rocks[i]!; if (rockType && r.type !== rockType) continue; const d = dist(u.x, u.z, r.x, r.z); if (d < bd) { bd = d; best = i; } }
  }
  return best >= 0 && bd < 120 ? { node: best, kind: pref } : null;
}

// ---------- units ----------
function nearestEnemy(x: number, z: number, r: number) {
  let best: Enemy | null = null, bd = r;
  for (const e of G.enemies) { if (e.hp <= 0 || e.spawnT < 1.2) continue; const d = dist(x, z, e.x, e.z); if (d < bd) { bd = d; best = e; } }
  return best;
}

function unitStep(u: Unit, dt: number, bMap: Map<number, Building>, uMap: Map<number, Unit>, eMap: Map<number, Enemy>) {
  u.cd -= dt; u.moving = false;
  const def = UNITS[u.type];
  if (u.type === "worker") return workerStep(u, dt, bMap);
  // anchor
  let ax = u.homeX, az = u.homeZ, leash = 16;
  const o = u.order;
  if (o.kind === "move") { ax = o.x; az = o.z; leash = 10; }
  else if (o.kind === "guard") {
    const b = bMap.get(o.id);
    if (!b) { u.order = { kind: "none" }; u.garrison = -1; }
    else {
      ax = b.x; az = b.z; leash = 14;
      if (u.type === "archer" && (b.type === "archer_tower" || b.type === "watchtower") && b.built) {
        if (u.garrison === b.id || dist(u.x, u.z, b.x, b.z) < 2.6) {
          const n = G.units.filter((q) => q.garrison === b.id).length;
          if (u.garrison === b.id || n < 3) { u.garrison = b.id; u.x = b.x; u.z = b.z; }
        }
      }
    }
  } else if (o.kind === "follow") {
    const f = uMap.get(o.id); if (!f) u.order = { kind: "none" }; else { ax = f.x - Math.sin(f.face) * 2; az = f.z - Math.cos(f.face) * 2; leash = 12; }
  } else if (o.kind === "patrol") {
    ax = o.leg === 0 ? o.ax : o.bx; az = o.leg === 0 ? o.az : o.bz; leash = 14;
    if (dist(u.x, u.z, ax, az) < 1.2) o.leg = o.leg === 0 ? 1 : 0;
  }
  const range = unitRange(u);
  let target = eMap.get(u.targetId);
  if (!target || target.hp <= 0 || dist(target.x, target.z, ax, az) > leash + range) {
    target = nearestEnemy(u.x, u.z, range + (u.garrison >= 0 ? 0 : 10)) ?? undefined;
    u.targetId = target ? target.id : -1;
  }
  if (target) {
    const d = dist(u.x, u.z, target.x, target.z) - ENEMIES[target.type].scale * 0.5;
    if (d > range) { if (u.garrison < 0) { moveTo(u, target.x, target.z, u.speed * 1.25, dt, range * 0.9); u.moving = true; u.state = "run"; } }
    else {
      face(u, target.x, target.z); u.state = "attack";
      if (u.cd <= 0) {
        u.cd = 1 / def.rate; u.anim = 0;
        const atk = unitAtk(u);
        const y = G.world.height(u.x, u.z) + (u.garrison >= 0 ? 7 : 1.4);
        const ty = G.world.height(target.x, target.z) + 1;
        if (u.type === "archer") { G.projectiles.push({ id: G.nextId++, kind: "arrow", fx: u.x, fy: y, fz: u.z, tx: target.x, ty, tz: target.z, t: 0, dur: 0.15 + d / 30, targetId: target.id, dmg: atk, splash: 0, arc: 1.5 }); sfx("arrow"); }
        else if (u.type === "mage") { G.projectiles.push({ id: G.nextId++, kind: "magic", fx: u.x, fy: y + 0.5, fz: u.z, tx: target.x, ty, tz: target.z, t: 0, dur: 0.2 + d / 22, targetId: target.id, dmg: atk, splash: 2.5, arc: 0.5 }); sfx("magic"); }
        else if (u.type === "rider") { G.projectiles.push({ id: G.nextId++, kind: "fire", fx: u.x, fy: y + 1, fz: u.z, tx: target.x, ty, tz: target.z, t: 0, dur: 0.3, targetId: target.id, dmg: atk, splash: 2.2, arc: 0 }); sfx("roar", 2); }
        else { damageEnemy(target, atk, u); sfx("hit"); }
      }
    }
  } else if (u.garrison < 0) {
    if (!moveTo(u, ax, az, u.speed, dt, 0.6)) { u.moving = true; u.state = "walk"; } else u.state = "idle";
  } else u.state = "idle";
  u.y = G.world.height(u.x, u.z);
}

function workerStep(u: Unit, dt: number, bMap: Map<number, Building>) {
  const o = u.order;
  // flee from very close enemies? workers fight back if hit and enemy adjacent
  if (o.kind === "move") { if (moveTo(u, o.x, o.z, u.speed, dt, 0.5)) { u.order = { kind: "none" }; u.state = "idle"; u.work = -6; } else { u.moving = true; u.state = "walk"; } }
  else if (o.kind === "build") {
    const b = bMap.get(o.id);
    if (!b || b.built) { u.order = { kind: "none" }; return; }
    const r = BUILDINGS[b.type].radius + 1.2;
    if (dist(u.x, u.z, b.x, b.z) > r) { moveTo(u, b.x, b.z, u.speed, dt, r - 0.2); u.moving = true; u.state = "walk"; }
    else {
      face(u, b.x, b.z); u.state = "work";
      const rate = (has("carpentry") ? 1.4 : 1) / BUILDINGS[b.type].build;
      b.progress = Math.min(1, b.progress + rate * dt);
      b.hp = Math.min(b.maxHp, b.hp + b.maxHp * rate * dt * 0.9);
      if (Math.random() < dt * 3) sfx("build", 0.15);
      if (b.progress >= 1) {
        b.built = true; b.hp = Math.max(b.hp, b.maxHp * 0.9);
        G.fx.push({ id: G.nextId++, kind: "build", x: b.x, y: G.world.height(b.x, b.z) + 2, z: b.z, t: 0 });
        if (!BUILDINGS[b.type].segment) notify(`${BUILDINGS[b.type].name} completed.`, "good");
        if (b.type === "dragon_nest" && !G.dragon.hatched) hatchDragon(b);
        // continue with neighboring unfinished segment
        const next = G.buildings.filter((q) => !q.built && BUILDINGS[q.type].segment).sort((a, c) => dist(u.x, u.z, a.x, a.z) - dist(u.x, u.z, c.x, c.z))[0];
        u.order = next && dist(u.x, u.z, next.x, next.z) < 30 ? { kind: "build", id: next.id } : { kind: "none" };
      }
    }
  } else if (o.kind === "gather") {
    const w = G.world;
    const node = o.nodeKind === "tree" ? w.trees[o.node] : w.rocks[o.node];
    const amt = o.nodeKind === "tree" ? G.treeHp[o.node] ?? 0 : G.rockAmt[o.node] ?? 0;
    const capCarry = has("tools") ? 16 : 10;
    if (u.carry >= capCarry || (u.carry > 0 && (amt <= 0 || !node))) {
      const d = dropOff(u, bMap);
      if (!d) { u.order = { kind: "none" }; return; }
      const r = BUILDINGS[d.type].radius + 1;
      if (dist(u.x, u.z, d.x, d.z) > r) { moveTo(u, d.x, d.z, u.speed, dt, r - 0.2); u.moving = true; u.state = "carry"; }
      else { if (u.carryRes) addRes({ [u.carryRes]: u.carry }); u.carry = 0; }
      return;
    }
    if (!node || amt <= 0) {
      const rt = o.nodeKind === "rock" && node ? (node as { type: string }).type : undefined;
      const n = findNode(u, o.nodeKind, rt);
      u.order = n ? { kind: "gather", node: n.node, nodeKind: n.kind } : { kind: "none" };
      return;
    }
    if (dist(u.x, u.z, node.x, node.z) > 1.6) { moveTo(u, node.x, node.z, u.speed, dt, 1.4); u.moving = true; u.state = "walk"; }
    else {
      face(u, node.x, node.z); u.state = o.nodeKind === "tree" ? "chop" : "mine";
      u.work += dt;
      if (u.work > 0.8) {
        u.work = 0; u.anim = 0;
        const res: Res = o.nodeKind === "tree" ? "wood" : ((node as { type: Res | "crystal" }).type as Res);
        const gain = res === "crystal" ? 1 : 2.5;
        u.carryRes = res; u.carry += gain;
        if (o.nodeKind === "tree") { G.treeHp[o.node] = amt - gain; sfx("chop"); if (amt - gain <= 0) { G.treeVersion++; sfx("hit"); } }
        else { G.rockAmt[o.node] = amt - gain; sfx("mine"); if (amt - gain <= 0) G.rockVersion++; }
        G.fx.push({ id: G.nextId++, kind: "chop", x: node.x, y: G.world.height(node.x, node.z) + 1, z: node.z, t: 0 });
      }
    }
  } else {
    u.state = "idle"; u.work += dt;
    if (u.work > 1) {
      u.work = 0;
      const pending = G.buildings.filter((b) => !b.built).sort((a, c) => dist(u.x, u.z, a.x, a.z) - dist(u.x, u.z, c.x, c.z))[0];
      if (pending) { u.order = { kind: "build", id: pending.id }; return; }
      // balance gathering by lowest stock
      const opts: { k: "tree" | "rock"; t?: string; v: number }[] = [{ k: "tree", v: G.res.wood }, { k: "rock", t: "stone", v: G.res.stone * 1.3 }, { k: "rock", t: "iron", v: G.res.iron * 3 }];
      if (has("arcana") || G.res.crystal < 20) opts.push({ k: "rock", t: "crystal", v: G.res.crystal * 8 + 60 });
      opts.sort((a, b) => a.v - b.v);
      for (const op of opts) { const n = findNode(u, op.k, op.t); if (n) { u.order = { kind: "gather", node: n.node, nodeKind: n.kind }; break; } }
    }
  }
  u.y = G.world.height(u.x, u.z);
}

// ---------- enemies ----------
function spawning(dt: number) {
  void dt;
  while (G.spawnQueue.length && G.spawnQueue[0]!.at <= G.time) {
    const q = G.spawnQueue.shift()!;
    const sp = G.world.spawns[q.spawn]!;
    const def = ENEMIES[q.type];
    const a = Math.random() * 6.28, r = Math.random() * 4;
    const hpMul = 1 + Math.max(0, G.wave - 5) * 0.15;
    G.enemies.push({ id: G.nextId++, type: q.type, x: sp.x + Math.cos(a) * r, z: sp.z + Math.sin(a) * r, face: Math.atan2(-sp.x, -sp.z), hp: def.hp * hpMul, maxHp: def.hp * hpMul, targetId: -1, targetKind: "", cd: 0, anim: Math.random() * 5, spawnT: 0, slow: 1, retarget: 0, attacking: false });
    G.fx.push({ id: G.nextId++, kind: "spawn", x: sp.x, y: G.world.height(sp.x, sp.z), z: sp.z, t: 0 });
    if (q.type === "boss") { notify("A BOSS approaches: Elder Rotwood!", "bad"); sfx("roar", 1); }
    else sfx("growl", 0.5);
  }
}

function enemyStep(e: Enemy, dt: number, bMap: Map<number, Building>, uMap: Map<number, Unit>) {
  const def = ENEMIES[e.type];
  e.spawnT += dt; e.cd -= dt; e.attacking = false; e.slow = 1;
  if (e.spawnT < 1.5 || e.hp <= 0) return;
  // hazards
  for (const b of G.buildings) {
    if (!b.built) continue;
    if (b.type === "lava_moat" && Math.abs(b.x - e.x) < 2 && Math.abs(b.z - e.z) < 2 && dist(b.x, b.z, e.x, e.z) < 1.9) { damageEnemy(e, (22 + 10 * b.level) * dt + ENEMIES[e.type].armor); e.slow = 0.45; if (Math.random() < dt * 4) G.fx.push({ id: G.nextId++, kind: "fire", x: e.x, y: G.world.height(e.x, e.z) + 0.5, z: e.z, t: 0 }); }
    if (b.type === "trap" && b.trapCd <= 0 && dist(b.x, b.z, e.x, e.z) < 1.5) { b.trapCd = 4; damageEnemy(e, 70 * b.level); sfx("hit"); }
  }
  e.retarget -= dt;
  let tb = e.targetKind === "b" ? bMap.get(e.targetId) : undefined;
  let tu = e.targetKind === "u" ? uMap.get(e.targetId) : undefined;
  if (tu && (tu.hp <= 0 || tu.garrison >= 0)) tu = undefined;
  if (e.retarget <= 0 || (!tb && !tu)) {
    e.retarget = 1 + Math.random() * 0.5;
    let best: Unit | undefined, bd = 7 + def.scale;
    for (const u of G.units) { if (u.garrison >= 0) continue; const d = dist(e.x, e.z, u.x, u.z); if (d < bd) { bd = d; best = u; } }
    if (best) { tu = best; tb = undefined; e.targetKind = "u"; e.targetId = best.id; }
    else if (!tb) {
      let bb: Building | undefined, bs = 1e9;
      for (const b of G.buildings) { if (b.type === "lava_moat" || b.type === "trap") continue; const s = dist(e.x, e.z, b.x, b.z) - (b.type === "castle" ? 25 : 0); if (s < bs) { bs = s; bb = b; } }
      if (bb) { tb = bb; tu = undefined; e.targetKind = "b"; e.targetId = bb.id; }
    }
  }
  const tx = tu ? tu.x : tb ? tb.x : 0, tz = tu ? tu.z : tb ? tb.z : 0;
  const reach = (tu ? 1.2 : tb ? BUILDINGS[tb.type].radius + 0.6 : 2) + def.scale * 0.5;
  const d = dist(e.x, e.z, tx, tz);
  if (d > reach) {
    const px = e.x, pz = e.z;
    moveTo(e, tx, tz, def.speed * e.slow * (e.type === "wraith" && G.dayT > 0.8 ? 1.2 : 1), dt, reach);
    // blocked by a structure?
    for (const b of G.buildings) {
      if (!BUILDINGS[b.type].blocks || b === tb) continue;
      const r = BUILDINGS[b.type].radius + def.scale * 0.35;
      if (Math.abs(b.x - e.x) < r && Math.abs(b.z - e.z) < r && dist(b.x, b.z, e.x, e.z) < r) { e.x = px; e.z = pz; e.targetKind = "b"; e.targetId = b.id; e.retarget = 3; break; }
    }
    // separation
    for (const o of G.enemies) { if (o === e) continue; const dx = e.x - o.x, dz = e.z - o.z; const dd = dx * dx + dz * dz; const m = (def.scale + ENEMIES[o.type].scale) * 0.45; if (dd < m * m && dd > 0.0001) { const k = (m - Math.sqrt(dd)) * 0.5; e.x += (dx / Math.sqrt(dd)) * k; e.z += (dz / Math.sqrt(dd)) * k; } }
  } else {
    face(e, tx, tz); e.attacking = true;
    if (e.cd <= 0) {
      e.cd = 1 / def.rate; e.anim = 0;
      const dmg = def.atk * (1 + Math.max(0, G.wave - 5) * 0.08);
      if (tu) { tu.hp -= Math.max(1, dmg - armorOf(tu)); sfx("hit"); if (e.type === "boss") for (const u of G.units) if (u !== tu && dist(u.x, u.z, e.x, e.z) < 5) u.hp -= dmg * 0.5; }
      else if (tb) { tb.hp -= dmg; sfx("hit", 0.15); G.fx.push({ id: G.nextId++, kind: "hit", x: e.x + (tx - e.x) * 0.6, y: G.world.height(tx, tz) + 1.5, z: e.z + (tz - e.z) * 0.6, t: 0 }); }
      if (G.dragon.hatched && G.dragon.respawn <= 0 && (e.type === "boss" || e.type === "wraith") && dist(e.x, e.z, G.dragon.x, G.dragon.z) < 9) G.dragon.hp -= dmg * 0.4;
    }
  }
}

// ---------- towers ----------
function towers(dt: number, eMap: Map<number, Enemy>) {
  void eMap;
  for (const b of G.buildings) {
    b.trapCd -= dt;
    const a = BUILDINGS[b.type].attack;
    if (!a || !b.built) continue;
    b.cd -= dt;
    if (b.cd > 0) continue;
    const range = a.range + (a.kind === "arrow" && has("bows") ? 4 : 0);
    const t = nearestEnemy(b.x, b.z, range);
    if (!t) continue;
    if (a.kind === "rock" && dist(b.x, b.z, t.x, t.z) < 6) continue;
    const garrison = G.units.filter((u) => u.garrison === b.id).length;
    b.cd = 1 / a.rate;
    let dmg = a.dmg * (1 + (b.level - 1) * 0.4) * (1 + garrison * 0.6);
    if (a.kind === "arrow" && has("bows")) dmg *= 1.2;
    if (a.kind === "magic" && has("storms")) dmg *= 1.4;
    const by = G.world.height(b.x, b.z) + (b.type === "castle" ? 12 : b.type === "catapult" ? 2 : 8);
    const d = dist(b.x, b.z, t.x, t.z);
    G.projectiles.push({ id: G.nextId++, kind: a.kind, fx: b.x, fy: by, fz: b.z, tx: t.x, ty: G.world.height(t.x, t.z) + 1, tz: t.z, t: 0, dur: a.kind === "rock" ? 1.4 + d / 40 : 0.2 + d / 28, targetId: t.id, dmg, splash: a.kind === "rock" ? 4 : a.kind === "magic" ? (has("storms") ? 4 : 2) : 0, arc: a.kind === "rock" ? 10 : a.kind === "arrow" ? 2 : 1 });
    sfx(a.kind === "magic" ? "magic" : a.kind === "rock" ? "boom" : "arrow", 0.08);
  }
}

// ---------- dragon ----------
function hatchDragon(nest: Building) {
  const d = G.dragon;
  d.hatched = true; d.x = nest.x; d.z = nest.z; d.y = G.world.height(nest.x, nest.z) + 2.5; d.state = "nest"; d.hp = d.maxHp;
  notify("Your dragon has hatched! Select the nest to command it.", "good"); sfx("roar", 1);
}
function dragonStep(dt: number, eMap: Map<number, Enemy>) {
  const d = G.dragon;
  if (!d.hatched) return;
  const nest = G.buildings.find((b) => b.type === "dragon_nest" && b.built);
  if (!nest) { d.hatched = false; return; }
  d.flap += dt;
  if (d.respawn > 0) { d.respawn -= dt; d.x = nest.x; d.z = nest.z; d.y = G.world.height(nest.x, nest.z) + 2.5; if (d.respawn <= 0) { d.hp = d.maxHp; notify("Your dragon has recovered.", "good"); } return; }
  if (d.hp <= 0) { d.respawn = 60; d.state = "nest"; notify("Your dragon was wounded and returns to its nest.", "bad"); return; }
  const lvl = 1 + (d.level - 1) * 0.4;
  let t = eMap.get(d.targetId);
  if (!t || t.hp <= 0) { t = nearestEnemy(d.cmdX ?? 0, d.cmdZ ?? 0, d.cmdX !== null ? 30 : 75) ?? undefined; d.targetId = t ? t.id : -1; }
  const groundAt = (x: number, z: number) => G.world.height(x, z);
  if (t) {
    d.state = "attack";
    const ang = G.time * 0.6;
    const tx = t.x + Math.cos(ang) * 9, tz = t.z + Math.sin(ang) * 9;
    moveTo(d, tx, tz, 14, dt, 0.5);
    d.y += (groundAt(d.x, d.z) + 11 - d.y) * Math.min(1, dt * 2);
    d.cd -= dt;
    if (d.cd <= 0 && dist(d.x, d.z, t.x, t.z) < 16) {
      d.cd = 1.6;
      const dmg = 45 * lvl * (has("dragonfire") ? 1.6 : 1);
      G.projectiles.push({ id: G.nextId++, kind: "fire", fx: d.x, fy: d.y, fz: d.z, tx: t.x, ty: groundAt(t.x, t.z) + 0.5, tz: t.z, t: 0, dur: 0.5, targetId: t.id, dmg, splash: has("dragonfire") ? 5 : 3.5, arc: 0 });
      sfx("roar", 3);
    }
  } else if (d.cmdX !== null && d.cmdZ !== null) {
    d.state = "fly";
    if (moveTo(d, d.cmdX, d.cmdZ, 14, dt, 2)) { d.cmdX = null; d.cmdZ = null; }
    d.y += (groundAt(d.x, d.z) + 14 - d.y) * Math.min(1, dt * 2);
  } else if (G.phase === "attack") {
    d.state = "fly";
    const ang = G.time * 0.3;
    moveTo(d, Math.cos(ang) * 28, Math.sin(ang) * 28, 10, dt, 0.5);
    d.y += (groundAt(d.x, d.z) + 18 - d.y) * Math.min(1, dt);
  } else {
    const ny = groundAt(nest.x, nest.z) + 2.5;
    const arrived = moveTo(d, nest.x, nest.z, 9, dt, 0.3);
    d.y += ((arrived ? ny : ny + 10) - d.y) * Math.min(1, dt * 1.5);
    d.state = arrived && Math.abs(d.y - ny) < 0.5 ? "nest" : "land";
  }
}

// ---------- projectiles & cleanup ----------
function projectiles(dt: number, eMap: Map<number, Enemy>) {
  for (const p of G.projectiles) {
    const t = eMap.get(p.targetId);
    if (t && t.hp > 0 && p.kind !== "rock") { p.tx = t.x; p.tz = t.z; }
    p.t += dt / p.dur;
    if (p.t >= 1) {
      if (p.splash > 0) {
        splash(p.tx, p.tz, p.splash, p.dmg);
        G.fx.push({ id: G.nextId++, kind: p.kind === "magic" ? "spawn" : p.kind === "fire" ? "fire" : "boom", x: p.tx, y: p.ty, z: p.tz, t: 0 });
        if (p.kind === "rock") sfx("boom", 0.2);
      } else if (t) damageEnemy(t, p.dmg);
    }
  }
  G.projectiles = G.projectiles.filter((p) => p.t < 1);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < 1);
  if (G.fx.length > 200) G.fx.splice(0, G.fx.length - 200);
}

function cleanup() {
  const before = G.units.length + G.buildings.length + G.enemies.length;
  const deadUnits = G.units.filter((u) => u.hp <= 0);
  if (deadUnits.length) { sfx("death"); notify(`${deadUnits.length} unit(s) fell in battle.`, "bad"); }
  G.units = G.units.filter((u) => u.hp > 0);
  const castle = G.buildings.find((b) => b.type === "castle");
  for (const b of G.buildings) if (b.hp <= 0 && b.type !== "castle") { G.fx.push({ id: G.nextId++, kind: "boom", x: b.x, y: G.world.height(b.x, b.z) + 1, z: b.z, t: 0 }); if (!BUILDINGS[b.type].segment) notify(`${BUILDINGS[b.type].name} destroyed!`, "bad"); }
  G.buildings = G.buildings.filter((b) => b.hp > 0 || b.type === "castle");
  for (const u of G.units) if (u.garrison >= 0 && !G.buildings.some((b) => b.id === u.garrison)) u.garrison = -1;
  G.enemies = G.enemies.filter((e) => e.hp > 0);
  if (castle && castle.hp <= 0) { G.status = "defeat"; setMusic("menu"); sfx("horn"); }
  if (G.units.length + G.buildings.length + G.enemies.length !== before) bump();
}
