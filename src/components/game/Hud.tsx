import { useState } from "react";
import { BUILDINGS, BUILD_ORDER, RES_LIST, RES_LABEL, TECHS, UNITS, VICTORY_WAVE, type BuildingCat, type UnitType } from "@/game/config";
import { G, newGame, popCap, settings, storageCap, ui, bump, type Quality } from "@/game/state";
import { canAfford, costText, demolish, isUnlocked, orderUnits, recruit, repairBuilding, repairCost, startResearch, startWaveNow, techAvailable, upgradeBuilding, upgradeCost, upgradeUnits } from "@/game/actions";
import { hasSave, loadGame, saveGame, saveSettings } from "@/game/save";
import { initAudio, setMusic, sfx } from "@/game/audio";
import { focusSelected, goHome } from "./input";
import { useGameVersion } from "./Scene";

const panel = "rounded-lg border border-border bg-card/85 text-card-foreground backdrop-blur shadow-lg";
const btn = "rounded-md border border-border bg-secondary px-2 py-1 text-xs font-semibold text-secondary-foreground hover:bg-primary hover:text-primary-foreground disabled:opacity-40 disabled:hover:bg-secondary disabled:hover:text-secondary-foreground";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const CATS: { id: BuildingCat; label: string }[] = [{ id: "economy", label: "Economy" }, { id: "military", label: "Military" }, { id: "defense", label: "Defense" }, { id: "magic", label: "Magic" }];

function TopBar({ onPause, onResearch }: { onPause: () => void; onResearch: () => void }) {
  const cap = storageCap();
  return <div className="pointer-events-auto absolute left-2 right-2 top-2 flex flex-wrap items-center gap-2">
    <div className={`${panel} flex flex-wrap gap-3 px-3 py-2 text-sm`}>
      {RES_LIST.map((r) => <span key={r}><span className="text-muted-foreground">{RES_LABEL[r]}</span> <b>{Math.floor(G.res[r])}</b>{r !== "crystal" ? <span className="text-xs text-muted-foreground">/{cap}</span> : null}</span>)}
      <span><span className="text-muted-foreground">Pop</span> <b>{G.units.length}/{popCap()}</b></span>
    </div>
    <div className={`${panel} px-4 py-2 text-center`}>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Wave {G.wave}/{VICTORY_WAVE}{G.endless ? "+" : ""}</div>
      {G.phase === "prep" ? <div className="font-display text-xl font-bold text-primary">{fmt(G.timer)}</div> : <div className="font-display text-xl font-bold text-destructive">ATTACK! {G.enemies.length} left</div>}
    </div>
    {G.phase === "prep" ? <button className={btn} onClick={startWaveNow}>Start wave now</button> : null}
    <div className="ml-auto flex gap-2">
      <button className={btn} onClick={onResearch}>Research{G.researching ? ` (${Math.floor((G.researching.t / G.researching.dur) * 100)}%)` : ""}</button>
      <button className={btn} onClick={goHome}>Castle (H)</button>
      <button className={btn} onClick={onPause}>Menu (Esc)</button>
    </div>
  </div>;
}

function BuildMenu() {
  const [cat, setCat] = useState<BuildingCat>("economy");
  return <div className={`${panel} pointer-events-auto w-72 p-2`}>
    <div className="mb-2 flex gap-1">{CATS.map((c) => <button key={c.id} className={`${btn} ${cat === c.id ? "bg-primary text-primary-foreground" : ""}`} onClick={() => setCat(c.id)}>{c.label}</button>)}</div>
    <div className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto">
      {BUILD_ORDER.filter((t) => BUILDINGS[t].cat === cat).map((t) => {
        const d = BUILDINGS[t]; const un = isUnlocked(t); const ok = canAfford(d.cost);
        return <button key={t} disabled={!un} title={d.desc} className={`${btn} text-left ${ui.placing === t ? "bg-primary text-primary-foreground" : ""}`}
          onClick={() => { ui.placing = ui.placing === t ? null : t; ui.wallStart = null; sfx("click"); bump(); }}>
          <div>{d.name}</div><div className={`text-[10px] font-normal ${ok ? "text-muted-foreground" : "text-destructive"}`}>{un ? costText(d.cost) || "free" : `Needs ${TECHS[d.requires!]?.name}`}</div>
        </button>;
      })}
    </div>
    {ui.placing ? <p className="mt-2 text-[11px] text-muted-foreground">{BUILDINGS[ui.placing].segment ? "Click start point, then end point. " : "Click to place. R rotates. "}Esc cancels.</p> : null}
  </div>;
}

function Selection() {
  if (ui.selBuilding != null) {
    const b = G.buildings.find((q) => q.id === ui.selBuilding); if (!b) return null;
    const d = BUILDINGS[b.type];
    const recruits = (Object.keys(UNITS) as UnitType[]).filter((u) => UNITS[u].from === b.type);
    const uc = upgradeCost(b.id); const rc = repairCost(b.id);
    return <div className={`${panel} pointer-events-auto w-80 p-3 text-sm`}>
      <div className="font-display text-lg font-bold">{d.name} <span className="text-xs text-muted-foreground">Lv {b.level}</span></div>
      <div className="text-xs text-muted-foreground">{d.desc}</div>
      <div className="my-1 text-xs">HP {Math.ceil(b.hp)}/{Math.ceil(b.maxHp)} {b.built ? "" : `· building ${Math.floor(b.progress * 100)}%`}</div>
      {b.built && recruits.length ? <div className="mb-2 flex flex-wrap gap-1">{recruits.map((u) => <button key={u} className={btn} title={UNITS[u].desc} disabled={!canAfford(UNITS[u].cost)} onClick={() => { recruit(b.id, u); bump(); }}>{UNITS[u].name}<span className="block text-[10px] font-normal">{costText(UNITS[u].cost)}</span></button>)}</div> : null}
      <div className="flex flex-wrap gap-1">
        {b.built && !d.segment ? <button className={btn} disabled={!canAfford(uc)} onClick={() => { upgradeBuilding(b.id); bump(); }}>Upgrade ({costText(uc)})</button> : null}
        {b.hp < b.maxHp && b.built ? <button className={btn} disabled={!canAfford(rc)} onClick={() => { repairBuilding(b.id); bump(); }}>Repair ({costText(rc)})</button> : null}
        {b.type !== "castle" ? <button className={btn} onClick={() => { demolish(b.id); bump(); }}>Demolish</button> : null}
      </div>
    </div>;
  }
  if (ui.selUnits.length) {
    const us = G.units.filter((u) => ui.selUnits.includes(u.id));
    const counts: Record<string, number> = {}; us.forEach((u) => { counts[UNITS[u.type].name] = (counts[UNITS[u.type].name] ?? 0) + 1; });
    const lvl = Math.min(...us.map((u) => u.level));
    const mode = (m: typeof ui.cmdMode) => { ui.cmdMode = m; ui.patrolA = null; bump(); };
    return <div className={`${panel} pointer-events-auto w-80 p-3 text-sm`}>
      <div className="font-display text-lg font-bold">{us.length} selected</div>
      <div className="text-xs text-muted-foreground">{Object.entries(counts).map(([k, v]) => `${v}× ${k}`).join(", ")}</div>
      <div className="mt-2 flex flex-wrap gap-1">
        {(["move", "guard", "follow", "patrol"] as const).map((m) => <button key={m} className={`${btn} capitalize ${ui.cmdMode === m ? "bg-primary text-primary-foreground" : ""}`} onClick={() => mode(m)}>{m}</button>)}
        <button className={btn} onClick={() => { orderUnits(ui.selUnits, { kind: "none" }); bump(); }}>Stop</button>
        <button className={btn} onClick={focusSelected}>Focus (F)</button>
        <button className={btn} onClick={() => { upgradeUnits(ui.selUnits); bump(); }}>Train (Lv {lvl}→{lvl + 1})</button>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Right-click ground to move, a tree/rock to gather (workers), a building to build/garrison, a monster to attack.</p>
    </div>;
  }
  if (ui.selEnemy != null) {
    const e = G.enemies.find((q) => q.id === ui.selEnemy); if (!e) return null;
    return <div className={`${panel} pointer-events-auto w-60 p-3 text-sm`}><b>{e.type}</b><div className="text-xs">HP {Math.ceil(e.hp)}/{Math.ceil(e.maxHp)}</div></div>;
  }
  return null;
}

function Research({ onClose }: { onClose: () => void }) {
  return <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-background/50">
    <div className={`${panel} max-h-[80vh] w-[min(720px,92vw)] overflow-y-auto p-4`}>
      <div className="mb-3 flex items-center"><h2 className="font-display text-2xl font-bold">Research</h2><button className={`${btn} ml-auto`} onClick={onClose}>Close</button></div>
      <div className="grid gap-2 sm:grid-cols-2">{Object.entries(TECHS).map(([id, t]) => {
        const done = G.research.includes(id); const av = techAvailable(id); const active = G.researching?.id === id;
        return <div key={id} className="rounded-md border border-border p-2 text-sm">
          <div className="flex"><b>{t.name}</b><span className="ml-auto text-[10px] text-muted-foreground">{t.cat}</span></div>
          <div className="text-xs text-muted-foreground">{t.desc}</div>
          <div className="mt-1 flex items-center gap-2 text-xs">{costText(t.cost)}
            {done ? <span className="ml-auto text-primary">Done</span> : active ? <span className="ml-auto">{Math.floor((G.researching!.t / G.researching!.dur) * 100)}%</span> :
              <button className={`${btn} ml-auto`} disabled={!av.ok || !!G.researching || !canAfford(t.cost)} title={av.why} onClick={() => startResearch(id)}>{av.ok ? "Research" : av.why}</button>}
          </div>
        </div>;
      })}</div>
    </div>
  </div>;
}

function Notices() {
  return <div className="pointer-events-none absolute left-1/2 top-20 flex -translate-x-1/2 flex-col items-center gap-1">
    {G.notices.filter((n) => G.time - n.t < 6).map((n) => <div key={n.id} className={`${panel} px-3 py-1 text-sm ${n.tone === "bad" ? "text-destructive" : n.tone === "good" ? "text-primary" : ""}`}>{n.text}</div>)}
  </div>;
}

function Settings() {
  const [, f] = useState(0);
  const set = (fn: () => void) => { fn(); saveSettings(); f((x) => x + 1); bump(); };
  return <div className="space-y-2 text-sm">
    <div className="flex items-center gap-2">Quality {(["low", "medium", "high", "ultra"] as Quality[]).map((q) => <button key={q} className={`${btn} ${settings.quality === q ? "bg-primary text-primary-foreground" : ""}`} onClick={() => set(() => { settings.quality = q; })}>{q}</button>)}</div>
    {(["master", "music", "sfx"] as const).map((k) => <label key={k} className="flex items-center gap-2 capitalize">{k}<input type="range" min={0} max={1} step={0.05} value={settings[k]} onChange={(e) => set(() => { settings[k] = Number(e.target.value); })} className="flex-1" /></label>)}
    <label className="flex items-center gap-2"><input type="checkbox" checked={settings.muted} onChange={(e) => set(() => { settings.muted = e.target.checked; })} /> Mute</label>
  </div>;
}

function Menu({ kind, onClose }: { kind: "main" | "pause" | "defeat" | "victory"; onClose: () => void }) {
  const [msg, setMsg] = useState("");
  const [showSettings, setShow] = useState(false);
  const start = () => { initAudio(); newGame(); setMusic("prep"); sfx("horn"); onClose(); };
  return <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-background/40">
    <div className={`${panel} w-[min(440px,92vw)] p-6 text-center`}>
      {kind === "main" ? <><h1 className="font-display text-4xl font-black tracking-wide text-primary">FOREST</h1><h2 className="font-display text-2xl font-bold">LAST FORTRESS</h2><p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">Build your fortress. Defend your world. Survive the night.</p></> : null}
      {kind === "pause" ? <h2 className="font-display text-3xl font-bold">Paused</h2> : null}
      {kind === "defeat" ? <><h2 className="font-display text-3xl font-bold text-destructive">The castle has fallen</h2><p className="text-sm">You survived to wave {G.wave} · {G.kills} monsters slain</p></> : null}
      {kind === "victory" ? <><h2 className="font-display text-3xl font-bold text-primary">Victory!</h2><p className="text-sm">The forest is safe. {G.kills} monsters slain.</p></> : null}
      <div className="mt-5 flex flex-col gap-2">
        {kind === "pause" ? <button className={`${btn} py-2 text-sm`} onClick={onClose}>Resume</button> : null}
        {kind === "victory" ? <button className={`${btn} py-2 text-sm`} onClick={() => { G.endless = true; G.status = "playing"; onClose(); }}>Continue (endless)</button> : null}
        <button className={`${btn} py-2 text-sm`} onClick={start}>New game</button>
        {kind === "pause" ? <button className={`${btn} py-2 text-sm`} onClick={() => { const r = saveGame(); setMsg(r.ok ? "Game saved." : `Save failed: ${r.error}`); }}>Save game</button> : null}
        <button className={`${btn} py-2 text-sm`} disabled={!hasSave()} onClick={() => { initAudio(); const r = loadGame(); if (r.ok) onClose(); else setMsg(`Load failed: ${r.error}`); }}>Load game</button>
        <button className={`${btn} py-2 text-sm`} onClick={() => setShow(!showSettings)}>Settings</button>
      </div>
      {showSettings ? <div className="mt-3 text-left"><Settings /></div> : null}
      {msg ? <p className="mt-3 text-sm">{msg}</p> : null}
      {kind === "main" ? <p className="mt-4 text-[11px] text-muted-foreground">WASD move · Q/E rotate · wheel zoom · right-drag orbit · middle-drag pan · left-drag select · right-click command</p> : null}
    </div>
  </div>;
}

export function Hud({ menu, setMenu }: { menu: "main" | "pause" | null; setMenu: (m: "main" | "pause" | null) => void }) {
  useGameVersion();
  const [research, setResearch] = useState(false);
  const close = () => { if (G.status === "paused") G.status = "playing"; setMenu(null); bump(); };
  const pause = () => { if (G.status === "playing") G.status = "paused"; setMenu("pause"); bump(); };
  const end = G.status === "defeat" ? "defeat" : G.status === "victory" ? "victory" : null;
  const playing = G.status === "playing" || G.status === "paused";
  return <div className="pointer-events-none absolute inset-0 select-none">
    {playing || end ? <>
      <TopBar onPause={pause} onResearch={() => setResearch(true)} />
      <Notices />
      <div className="absolute bottom-2 left-2"><BuildMenu /></div>
      <div className="absolute bottom-2 right-2"><Selection /></div>
    </> : null}
    {research ? <Research onClose={() => setResearch(false)} /> : null}
    {menu === "main" || G.status === "menu" ? <Menu kind="main" onClose={close} /> : menu === "pause" ? <Menu kind="pause" onClose={close} /> : end ? <Menu kind={end} onClose={close} /> : null}
  </div>;
}
