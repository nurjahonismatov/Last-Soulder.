// LocalStorage save/load. Returns real success/failure.
import { G, makeState, setState, settings, type GameState } from "./state";
import { applyVolumes, setMusic } from "./audio";

const KEY = "forest-last-fortress-save-v1";
const SKEY = "forest-last-fortress-settings";

export function hasSave() { try { return !!localStorage.getItem(KEY); } catch { return false; } }

export function saveGame(): { ok: boolean; error?: string } {
  try {
    const { world: _w, treeHp, rockAmt, ...rest } = G;
    void _w;
    const data = { ...rest, treeHp: Array.from(treeHp), rockAmt: Array.from(rockAmt), status: "playing", savedAt: Date.now() };
    const json = JSON.stringify(data);
    localStorage.setItem(KEY, json);
    if (localStorage.getItem(KEY) !== json) return { ok: false, error: "Verification failed" };
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Unknown error" }; }
}

export function loadGame(): { ok: boolean; error?: string } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ok: false, error: "No save found" };
    const d = JSON.parse(raw) as Omit<GameState, "world" | "treeHp" | "rockAmt"> & { treeHp: number[]; rockAmt: number[] };
    const s = makeState(d.seed, true);
    const merged: GameState = { ...s, ...d, world: s.world, treeHp: Float32Array.from(d.treeHp), rockAmt: Float32Array.from(d.rockAmt), status: "playing", notices: [] } as GameState;
    setState(merged);
    setMusic(merged.phase);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Corrupt save" }; }
}

export function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch { /* ignore */ } applyVolumes(); }
export function loadSettings() { try { const r = localStorage.getItem(SKEY); if (r) Object.assign(settings, JSON.parse(r)); } catch { /* ignore */ } }
