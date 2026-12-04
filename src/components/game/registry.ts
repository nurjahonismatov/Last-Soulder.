import type * as THREE from "three";
// Non-React handles shared between the scene and DOM input.
export const reg: { camera: THREE.PerspectiveCamera | null; terrain: THREE.Mesh | null; dom: HTMLElement | null } = { camera: null, terrain: null, dom: null };
export const cam = { tx: 0, tz: 10, yaw: 0.6, pitch: 0.75, dist: 55, cx: 0, cz: 10, cyaw: 0.6, cpitch: 0.75, cdist: 55, keys: new Set<string>(), orbit: true };
