// DOM input -> camera / selection / commands. Browser-only, attached from GameView's effect.
import * as THREE from "three";
import { BUILDINGS } from "@/game/config";
import { G, bump, settings, ui } from "@/game/state";
import { commandDragon, orderUnits, placeBuilding, placeWall, placementValid } from "@/game/actions";
import { initAudio, sfx } from "@/game/audio";
import { cam, reg } from "./registry";

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();

export function groundAt(clientX: number, clientY: number) {
  const c = reg.camera, t = reg.terrain, d = reg.dom;
  if (!c || !t || !d) return null;
  const r = d.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, c);
  const hit = ray.intersectObject(t, false)[0];
  return hit ? { x: hit.point.x, z: hit.point.z } : null;
}
const snap = (v: number) => (settings.grid ? Math.round(v / 2) * 2 : v);

export function pick(x: number, z: number) {
  let best: { kind: "unit" | "enemy" | "building" | "tree" | "rock"; id: number; d: number } | null = null;
  const consider = (kind: NonNullable<typeof best>["kind"], id: number, d: number, r: number) => { if (d < r && (!best || d / r < best.d)) best = { kind, id, d: d / r }; };
  for (const u of G.units) consider("unit", u.id, Math.hypot(u.x - x, u.z - z), 1.3);
  for (const e of G.enemies) consider("enemy", e.id, Math.hypot(e.x - x, e.z - z), 1.2 + 0.5 * (e.type === "boss" ? 3 : 1));
  for (const b of G.buildings) consider("building", b.id, Math.hypot(b.x - x, b.z - z) * 1.6, BUILDINGS[b.type].radius * 1.6 + 0.6);
  if (!best) {
    const w = G.world;
    for (let i = 0; i < w.trees.length; i++) { const t = w.trees[i]!; if ((G.treeHp[i] ?? 0) <= 0) continue; if (Math.abs(t.x - x) > 2 || Math.abs(t.z - z) > 2) continue; consider("tree", i, Math.hypot(t.x - x, t.z - z), 1.8); }
    for (let i = 0; i < w.rocks.length; i++) { const r = w.rocks[i]!; if ((G.rockAmt[i] ?? 0) <= 0) continue; consider("rock", i, Math.hypot(r.x - x, r.z - z), 2); }
  }
  return best as { kind: "unit" | "enemy" | "building" | "tree" | "rock"; id: number; d: number } | null;
}

export function clearSelection() { ui.selUnits = []; ui.selBuilding = null; ui.selEnemy = null; ui.selNode = null; ui.cmdMode = null; }

export function focusSelected() {
  if (ui.selUnits.length) { const u = G.units.find((q) => q.id === ui.selUnits[0]); if (u) ui.focus = { x: u.x, z: u.z, dist: 22 }; }
  else if (ui.selBuilding) { const b = G.buildings.find((q) => q.id === ui.selBuilding); if (b) ui.focus = { x: b.x, z: b.z, dist: 30 }; }
  else if (ui.selEnemy) { const e = G.enemies.find((q) => q.id === ui.selEnemy); if (e) ui.focus = { x: e.x, z: e.z, dist: 22 }; }
  setTimeout(() => { ui.focus = null; }, 900);
}
export function goHome() { ui.focus = { x: 0, z: 8, dist: 55 }; cam.pitch = 0.75; setTimeout(() => { ui.focus = null; }, 900); }

function leftClick(x: number, z: number, shift: boolean) {
  if (ui.cmdMode && ui.selUnits.length) {
    const p = pick(x, z);
    if (ui.cmdMode === "move") orderUnits(ui.selUnits, { kind: "move", x, z });
    else if (ui.cmdMode === "guard") { if (p?.kind === "building") orderUnits(ui.selUnits, { kind: "guard", id: p.id }); else { sfx("error"); return; } }
    else if (ui.cmdMode === "follow") { if (p?.kind === "unit" && !ui.selUnits.includes(p.id)) orderUnits(ui.selUnits, { kind: "follow", id: p.id }); else { sfx("error"); return; } }
    else if (ui.cmdMode === "patrol") {
      const us = G.units.filter((u) => ui.selUnits.includes(u.id));
      const ax = us.reduce((s, u) => s + u.x, 0) / us.length, az = us.reduce((s, u) => s + u.z, 0) / us.length;
      orderUnits(ui.selUnits, { kind: "patrol", ax, az, bx: x, bz: z, leg: 1 });
    }
    ui.cmdMode = null; bump(); return;
  }
  if (ui.placing) {
    const t = ui.placing; const sx = snap(x), sz = snap(z);
    if (BUILDINGS[t].segment) {
      if (!ui.wallStart) { ui.wallStart = { x: sx, z: sz }; sfx("click"); }
      else { const n = placeWall(t, ui.wallStart.x, ui.wallStart.z, sx, sz); if (n) ui.wallStart = { x: sx, z: sz }; }
    } else {
      const ok = placeBuilding(t, sx, sz, ui.rot);
      if (ok && !shift) ui.placing = null;
    }
    bump(); return;
  }
  const p = pick(x, z);
  if (!shift) clearSelection();
  if (p?.kind === "unit") { if (shift && ui.selUnits.includes(p.id)) ui.selUnits = ui.selUnits.filter((i) => i !== p.id); else ui.selUnits = [...ui.selUnits, p.id]; sfx("voice", 0.3); }
  else if (p?.kind === "enemy") ui.selEnemy = p.id;
  else if (p?.kind === "building") ui.selBuilding = p.id;
  else if (p?.kind === "tree" || p?.kind === "rock") ui.selNode = { kind: p.kind, i: p.id };
  sfx("click"); bump();
}

function rightClick(x: number, z: number) {
  if (ui.placing) { if (ui.wallStart) ui.wallStart = null; else ui.placing = null; bump(); return; }
  if (ui.cmdMode) { ui.cmdMode = null; bump(); return; }
  const nest = ui.selBuilding ? G.buildings.find((b) => b.id === ui.selBuilding && b.type === "dragon_nest") : null;
  if (nest) { commandDragon(x, z); return; }
  if (!ui.selUnits.length) return;
  const p = pick(x, z);
  const sel = G.units.filter((u) => ui.selUnits.includes(u.id));
  const workers = sel.filter((u) => u.type === "worker").map((u) => u.id);
  const soldiers = sel.filter((u) => u.type !== "worker").map((u) => u.id);
  if (p?.kind === "enemy") { for (const u of sel) { u.targetId = p.id; if (u.type === "worker") u.order = { kind: "move", x, z }; } sfx("voice", 0.3); }
  else if ((p?.kind === "tree" || p?.kind === "rock") && workers.length) { for (const id of workers) { const u = G.units.find((q) => q.id === id)!; u.order = { kind: "gather", node: p.id, nodeKind: p.kind }; } if (soldiers.length) orderUnits(soldiers, { kind: "move", x, z }); sfx("voice", 0.3); }
  else if (p?.kind === "building") {
    const b = G.buildings.find((q) => q.id === p.id)!;
    if (workers.length && !b.built) for (const id of workers) { const u = G.units.find((q) => q.id === id)!; u.order = { kind: "build", id: b.id }; }
    else if (workers.length) orderUnits(workers, { kind: "move", x, z });
    if (soldiers.length) orderUnits(soldiers, { kind: "guard", id: b.id });
    sfx("voice", 0.3);
  } else orderUnits(ui.selUnits, { kind: "move", x, z });
  G.fx.push({ id: G.nextId++, kind: "heal", x, y: G.world.height(x, z) + 0.2, z, t: 0.3 });
  bump();
}

export function attachInput(el: HTMLElement, setBox: (b: { x0: number; y0: number; x1: number; y1: number } | null) => void, onEsc: () => void) {
  let down: { b: number; x: number; y: number; moved: boolean; shift: boolean } | null = null;
  let lastX = 0, lastY = 0;
  const onDown = (e: PointerEvent) => {
    if (G.status !== "playing") return;
    initAudio();
    el.setPointerCapture(e.pointerId);
    down = { b: e.button, x: e.clientX, y: e.clientY, moved: false, shift: e.shiftKey };
    lastX = e.clientX; lastY = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    if (G.status === "playing" && ui.placing) {
      const g = groundAt(e.clientX, e.clientY);
      if (g) { const x = snap(g.x), z = snap(g.z); ui.hover = { x, z, valid: placementValid(ui.placing, x, z) }; }
    }
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true;
    if (!down.moved) return;
    if (down.b === 2 || (down.b === 0 && e.altKey)) { cam.yaw -= dx * 0.006; cam.pitch += dy * 0.005; }
    else if (down.b === 1) { const s = cam.dist * 0.0022; const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); cam.tx -= (dx * fz + dy * fx) * s; cam.tz -= (-dx * fx + dy * fz) * s; ui.focus = null; }
    else if (down.b === 0 && !ui.placing) { const r = el.getBoundingClientRect(); setBox({ x0: down.x - r.left, y0: down.y - r.top, x1: e.clientX - r.left, y1: e.clientY - r.top }); }
  };
  const onUp = (e: PointerEvent) => {
    if (!down) return;
    const d = down; down = null;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (G.status !== "playing") return;
    if (!d.moved) {
      const g = groundAt(e.clientX, e.clientY); if (!g) return;
      if (d.b === 0) leftClick(g.x, g.z, d.shift); else if (d.b === 2) rightClick(g.x, g.z);
    } else if (d.b === 0 && !ui.placing && !e.altKey) {
      const r = el.getBoundingClientRect();
      const x0 = Math.min(d.x, e.clientX) - r.left, x1 = Math.max(d.x, e.clientX) - r.left, y0 = Math.min(d.y, e.clientY) - r.top, y1 = Math.max(d.y, e.clientY) - r.top;
      const c = reg.camera; const v = new THREE.Vector3();
      if (c) {
        const ids = G.units.filter((u) => { v.set(u.x, u.y + 1, u.z).project(c); const sx = ((v.x + 1) / 2) * r.width, sy = ((1 - v.y) / 2) * r.height; return v.z < 1 && sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1; }).map((u) => u.id);
        if (!d.shift) clearSelection();
        ui.selUnits = Array.from(new Set([...ui.selUnits, ...ids]));
        if (ids.length) sfx("voice", 0.3);
        bump();
      }
      setBox(null);
    }
    setBox(null);
  };
  const onWheel = (e: WheelEvent) => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); };
  const onDbl = (e: MouseEvent) => {
    const g = groundAt(e.clientX, e.clientY); if (!g) return;
    const p = pick(g.x, g.z);
    if (p?.kind === "unit") {
      const u = G.units.find((q) => q.id === p.id)!;
      // select all of same type on screen-ish
      ui.selUnits = G.units.filter((q) => q.type === u.type && Math.hypot(q.x - u.x, q.z - u.z) < 25).map((q) => q.id);
      ui.focus = { x: u.x, z: u.z, dist: 20 }; setTimeout(() => { ui.focus = null; }, 900); bump();
    } else if (p?.kind === "building") { const b = G.buildings.find((q) => q.id === p.id)!; ui.focus = { x: b.x, z: b.z, dist: 28 }; setTimeout(() => { ui.focus = null; }, 900); }
  };
  const ctx = (e: Event) => e.preventDefault();
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === "INPUT") return;
    const k = e.key.toLowerCase();
    if (e.type === "keyup") { cam.keys.delete(k); return; }
    if (G.status !== "playing" && k !== "escape") return;
    cam.keys.add(k);
    if (k === "escape") {
      if (ui.placing || ui.cmdMode || ui.wallStart) { ui.placing = null; ui.cmdMode = null; ui.wallStart = null; bump(); }
      else onEsc();
    } else if (k === "r") { ui.rot += Math.PI / 4; }
    else if (k === "f") focusSelected();
    else if (k === "h") goHome();
    else if (k === "g") { settings.grid = !settings.grid; bump(); }
  };
  const blur = () => cam.keys.clear();
  el.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("dblclick", onDbl);
  el.addEventListener("contextmenu", ctx);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", blur);
  return () => {
    el.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp);
    el.removeEventListener("wheel", onWheel); el.removeEventListener("dblclick", onDbl); el.removeEventListener("contextmenu", ctx);
    window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKey); window.removeEventListener("blur", blur);
  };
}
