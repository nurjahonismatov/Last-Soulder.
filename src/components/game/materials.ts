// Shared procedural textures + materials (lazy: created on first use in the browser).
import * as THREE from "three";

export const windUniform = { value: 0 };
export const nightUniform = { value: 0 }; // 0 day .. 1 night
export const lavaUniform = { value: 0 };

function canvasTex(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const c = cv.getContext("2d")!;
  draw(c, size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function noiseFill(c: CanvasRenderingContext2D, s: number, base: [number, number, number], vari: number, dots = 6000, sz = 2) {
  c.fillStyle = `rgb(${base.join(",")})`; c.fillRect(0, 0, s, s);
  for (let i = 0; i < dots; i++) {
    const v = rand(-vari, vari);
    c.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`;
    c.fillRect(rand(0, s), rand(0, s), rand(1, sz), rand(1, sz));
  }
}

let M: ReturnType<typeof build> | null = null;
export function mats() { if (!M) M = build(); return M; }

function build() {
  const ground = canvasTex(512, (c, s) => {
    noiseFill(c, s, [128, 128, 128], 60, 30000, 3);
    for (let i = 0; i < 1600; i++) { c.strokeStyle = `rgba(${rand(150, 230)},${rand(150, 230)},${rand(150, 230)},0.25)`; c.beginPath(); const x = rand(0, s), y = rand(0, s); c.moveTo(x, y); c.lineTo(x + rand(-3, 3), y - rand(3, 9)); c.stroke(); }
  }, 46);
  ground.colorSpace = THREE.NoColorSpace;
  const planks = canvasTex(256, (c, s) => {
    noiseFill(c, s, [120, 82, 50], 18, 4000, 2);
    for (let y = 0; y < s; y += 32) { c.fillStyle = "rgba(40,24,12,0.7)"; c.fillRect(0, y, s, 3); for (let x = (y / 32) % 2 ? 0 : 60; x < s; x += 120) c.fillRect(x, y, 3, 32); }
    for (let i = 0; i < 200; i++) { c.strokeStyle = "rgba(60,36,18,0.25)"; c.beginPath(); const y = rand(0, s); c.moveTo(0, y); c.bezierCurveTo(s / 3, y + rand(-4, 4), (2 * s) / 3, y + rand(-4, 4), s, y); c.stroke(); }
  });
  const bark = canvasTex(256, (c, s) => {
    noiseFill(c, s, [84, 60, 42], 20, 3000, 2);
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(30,20,12,${rand(0.3, 0.7)})`; c.lineWidth = rand(1, 4); c.beginPath(); const x = rand(0, s); c.moveTo(x, 0); c.bezierCurveTo(x + rand(-8, 8), s / 3, x + rand(-8, 8), (2 * s) / 3, x + rand(-6, 6), s); c.stroke(); }
  });
  const stone = canvasTex(256, (c, s) => {
    noiseFill(c, s, [140, 136, 128], 25, 6000, 3);
    const rows = 8, h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -h * 0.7 : 0;
      while (x < s) { const w = h * rand(1.2, 2); c.fillStyle = `rgba(${rand(90, 170)},${rand(88, 165)},${rand(80, 155)},0.35)`; c.fillRect(x + 2, r * h + 2, w - 4, h - 4); c.strokeStyle = "rgba(40,38,34,0.85)"; c.lineWidth = 3; c.strokeRect(x, r * h, w, h); x += w; }
    }
  });
  const roof = canvasTex(256, (c, s) => {
    noiseFill(c, s, [128, 52, 38], 16, 3000, 2);
    for (let y = 0; y < s; y += 22) for (let x = (y / 22) % 2 ? -14 : 0; x < s; x += 28) { c.fillStyle = `rgba(${rand(90, 160)},${rand(40, 60)},${rand(30, 45)},0.6)`; c.beginPath(); c.ellipse(x + 14, y + 16, 13, 10, 0, 0, Math.PI); c.fill(); c.strokeStyle = "rgba(40,15,10,0.6)"; c.stroke(); }
  });
  const thatch = canvasTex(256, (c, s) => {
    noiseFill(c, s, [170, 140, 80], 25, 2000, 2);
    for (let i = 0; i < 2500; i++) { c.strokeStyle = `rgba(${rand(110, 210)},${rand(90, 170)},${rand(40, 90)},0.6)`; c.beginPath(); const x = rand(0, s), y = rand(0, s); c.moveTo(x, y); c.lineTo(x + rand(-2, 2), y + rand(8, 20)); c.stroke(); }
  });
  const leaves = canvasTex(128, (c, s) => {
    noiseFill(c, s, [200, 200, 200], 70, 2500, 4);
  });
  leaves.colorSpace = THREE.NoColorSpace;
  const waterN = canvasTex(256, (c, s) => {
    c.fillStyle = "rgb(128,128,255)"; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${rand(90, 170)},${rand(90, 170)},255,0.35)`; c.beginPath(); c.ellipse(rand(0, s), rand(0, s), rand(4, 20), rand(2, 8), rand(0, 3), 0, Math.PI * 2); c.fill(); }
  }, 18);
  waterN.colorSpace = THREE.NoColorSpace;

  const wood = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ map: bark, color: "#6b4a33", roughness: 0.95 });
  const barkM = new THREE.MeshStandardMaterial({ map: bark, roughness: 1 });
  const stoneM = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.9 });
  const darkStone = new THREE.MeshStandardMaterial({ map: stone, color: "#8a8790", roughness: 0.95 });
  const roofM = new THREE.MeshStandardMaterial({ map: roof, roughness: 0.75 });
  const slate = new THREE.MeshStandardMaterial({ map: roof, color: "#7f8fa6", roughness: 0.7 });
  const thatchM = new THREE.MeshStandardMaterial({ map: thatch, roughness: 1 });
  const metal = new THREE.MeshStandardMaterial({ color: "#9aa3ad", metalness: 0.85, roughness: 0.32 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#4a4f57", metalness: 0.8, roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ color: "#d4a640", metalness: 0.9, roughness: 0.3 });
  const banner = new THREE.MeshStandardMaterial({ color: "#8e1f22", roughness: 0.8, side: THREE.DoubleSide });
  const bannerBlue = new THREE.MeshStandardMaterial({ color: "#1f3f8e", roughness: 0.8, side: THREE.DoubleSide });
  const windowGlow = new THREE.MeshStandardMaterial({ color: "#2a1a0a", emissive: "#ffb347", emissiveIntensity: 0.2 });
  const fire = new THREE.MeshBasicMaterial({ color: "#ffaa33", toneMapped: false });
  const crystal = new THREE.MeshStandardMaterial({ color: "#7d6bff", emissive: "#6a4dff", emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.1, toneMapped: false });
  const heal = new THREE.MeshStandardMaterial({ color: "#7dffb0", emissive: "#3dff8a", emissiveIntensity: 1.5, toneMapped: false });
  const dark = new THREE.MeshStandardMaterial({ color: "#0d0b0a", roughness: 1 });
  const smoke = new THREE.MeshStandardMaterial({ color: "#bdb7b0", transparent: true, opacity: 0.35, depthWrite: false, roughness: 1 });
  const crops = new THREE.MeshStandardMaterial({ color: "#c9a93a", roughness: 0.9 });
  const cropsG = new THREE.MeshStandardMaterial({ color: "#6f9a35", roughness: 0.9 });
  const soil = new THREE.MeshStandardMaterial({ color: "#5a3f28", roughness: 1 });

  const lava = new THREE.ShaderMaterial({
    uniforms: { uTime: lavaUniform },
    toneMapped: false,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=vW.xz*0.8; float t=uTime*0.35;
        float v=n(p+vec2(t,t*0.6))*0.6+n(p*2.3-vec2(t*1.3,0.))*0.3+n(p*5.-t)*0.1;
        float crack=smoothstep(0.42,0.5,v)*(1.-smoothstep(0.5,0.62,v));
        vec3 c=mix(vec3(1.6,0.25,0.02),vec3(3.2,1.3,0.15),v);
        c=mix(c,vec3(0.15,0.03,0.01),crack*0.85);
        gl_FragColor=vec4(c,1.); }`,
  });

  const water = new THREE.MeshPhysicalMaterial({ color: "#2f6c78", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, normalMap: waterN, normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 1, clearcoatRoughness: 0.1 });

  return { ground, leaves, wood, darkWood, barkM, stoneM, darkStone, roofM, slate, thatchM, metal, darkMetal, gold, banner, bannerBlue, windowGlow, fire, crystal, heal, dark, smoke, crops, cropsG, soil, lava, water, waterN };
}

// Inject wind sway into a (possibly instanced) standard material
export function addWind(mat: THREE.Material, k: number) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windUniform;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float hh = max(position.y, 0.0);
      #ifdef USE_INSTANCING
        vec4 wp0 = instanceMatrix * vec4(0.,0.,0.,1.);
      #else
        vec4 wp0 = vec4(0.);
      #endif
      float sway = sin(uTime*1.7 + wp0.x*0.35 + wp0.z*0.21)*0.6 + sin(uTime*3.3 + wp0.z*0.8)*0.25;
      transformed.x += sway * hh * hh * ${k.toFixed(4)};
      transformed.z += cos(uTime*1.3 + wp0.x*0.27) * hh * hh * ${(k * 0.6).toFixed(4)};`,
    );
  };
  mat.customProgramCacheKey = () => "wind" + k;
}
