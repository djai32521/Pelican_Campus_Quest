/* 펠리컨 캠퍼스 퀘스트 — Three.js 3D 자전거 오픈월드 + Gemini 퀘스트 생성
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다. 캠퍼스와 학교 이름은 모두 가상입니다. */
import * as THREE from "three";

const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const qs = new URLSearchParams(location.search);
const DEMO = qs.has("demo");
const state = {
  lang: qs.get("lang") || localStorage.getItem("pcq.lang") || "ko",
  key: localStorage.getItem("pcq.key") || "",
  model: localStorage.getItem("pcq.model") || "gemini-2.5-flash",
  custom: JSON.parse(localStorage.getItem("pcq.custom") || "[]"),
  best: JSON.parse(localStorage.getItem("pcq.best") || "{}"),
};
const t = (k) => I18N[state.lang][k] ?? k;
const lmName = (k) => I18N[state.lang].lm[k] || k;
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2800); }
function say(msg, ms = 3200) { const el = $("#bubble"); el.textContent = msg; el.classList.add("on"); clearTimeout(say.h); say.h = setTimeout(() => el.classList.remove("on"), ms); }

/* ---------- Gemini 호출 ---------- */
async function gemini(parts, schema, temperature = 0.9) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": state.key },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(text) : text;
}

/* ---------- 캠퍼스 데이터 (가상의 펠리컨 베이 대학교) ---------- */
const LM = {
  gate: { spot: [0, 150], desc: "south main gate arch, bike racks" },
  plaza: { spot: [0, 14], desc: "central clock tower plaza where the two main roads cross" },
  library: { spot: [-60, -28], desc: "red-brick central library, north-west" },
  science: { spot: [60, -27], desc: "glass science hall with labs and a fish tank, north-east" },
  dorm: { spot: [-36, 55], desc: "tall dormitory towers, south-west" },
  stadium: { spot: [64, 26], desc: "Pelican Stadium, oval sports arena, south-east" },
  lake: { spot: [-62, -100], desc: "Pelican Lake where wild pelicans live, far north-west" },
  cafe: { spot: [-40, 90], desc: "small campus café with a terrace, south" },
};
const LM_KEYS = Object.keys(LM);
const QUEST_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" }, intro: { type: "STRING", description: "2 sentences, spoken by Pelly the guide pelican" },
    steps: { type: "ARRAY", items: { type: "OBJECT", properties: {
      landmark: { type: "STRING", enum: LM_KEYS }, item: { type: "STRING", description: "what to collect, short noun" },
      emoji: { type: "STRING", description: "one emoji for the item" }, count: { type: "INTEGER", description: "3 to 6" },
      line: { type: "STRING", description: "one cheerful sentence Pelly says when this step is done" },
    }, required: ["landmark", "item", "emoji", "count", "line"] } },
    outro: { type: "STRING" },
  },
  required: ["title", "intro", "steps", "outro"],
};

/* ---------- Three.js 기본 ---------- */
const canvas = $("#gl");
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); }
catch (e) { $("#loading").textContent = t("webglFail"); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#bfe3f5");
scene.fog = new THREE.Fog("#cfe9f5", 120, 330);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 800);
scene.add(new THREE.HemisphereLight("#e8f6ff", "#5e8a4a", 1.1));
const sun = new THREE.DirectionalLight("#fff3dc", 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
}
const colliders = []; // {x,z,hx,hz} 박스 또는 {x,z,r} 원
const minimapShapes = [];

// 땅·길
mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), M("#8cc56f"), 0, 0, 0, false);
const road = M("#6b7280", { roughness: 0.95 });
const roadLine = M("#f8fafc");
function roadSeg(x, z, w, d) {
  mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), road, x, 0.02, z, false);
  minimapShapes.push({ k: "road", x, z, w, d });
  const horiz = w > d, len = horiz ? w : d;
  for (let s = -len / 2 + 3; s < len / 2 - 2; s += 8) mesh(new THREE.PlaneGeometry(horiz ? 3 : 0.3, horiz ? 0.3 : 3).rotateX(-Math.PI / 2), roadLine, horiz ? x + s : x, 0.03, horiz ? z : z + s, false);
}
roadSeg(0, 0, 10, 340); roadSeg(0, 0, 260, 10);
roadSeg(0, -125, 260, 8); roadSeg(0, 125, 260, 8); roadSeg(-125, 0, 8, 258); roadSeg(125, 0, 8, 258);
// 광장
mesh(new THREE.CircleGeometry(22, 48).rotateX(-Math.PI / 2), M("#e7d8bf"), 0, 0.04, 0, false);
minimapShapes.push({ k: "plaza", x: 0, z: 0, r: 22 });

// 건물
function labelSprite(text, scale = 1) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.roundRect(8, 16, 496, 96, 48); g.fill();
  g.fillStyle = "#1c1917"; g.font = "bold 52px 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, sizeAttenuation: false }));
  s.scale.set(0.2 * scale, 0.05 * scale, 1); s.renderOrder = 10; return s;
}
const labels = [];
function addLabel(key, x, y, z) { const s = labelSprite(lmName(key)); s.position.set(x, y, z); s.userData.key = key; scene.add(s); labels.push(s); }
function windowsTex(base, win, cols, rows) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = win;
  const cw = 256 / cols, rh = 256 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillRect(i * cw + cw * 0.22, j * rh + rh * 0.25, cw * 0.56, rh * 0.5);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function building(x, z, w, d, h, base, win, roof, cols = 8, rows = 4) {
  const mat = new THREE.MeshStandardMaterial({ map: windowsTex(base, win, cols, rows), roughness: 0.8 });
  mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, M(roof), M(roof), mat, mat], x, h / 2, z);
  mesh(new THREE.BoxGeometry(w + 1, 0.8, d + 1), M(roof), x, h + 0.4, z);
  colliders.push({ x, z, hx: w / 2, hz: d / 2 });
  minimapShapes.push({ k: "bld", x, z, w, d });
}
building(-60, -50, 36, 22, 14, "#b45343", "#fde68a", "#7c2d12", 10, 4); addLabel("library", -60, 20, -50);
mesh(new THREE.CylinderGeometry(5, 5, 4, 24, 1, false, 0, Math.PI), M("#7c2d12"), -60, 15, -50); // 도서관 돔
building(60, -50, 30, 30, 18, "#7dd3fc", "#e0f2fe", "#0c4a6e", 6, 6); addLabel("science", 60, 24, -50);
building(-62, 46, 18, 16, 24, "#fef3c7", "#60a5fa", "#a16207", 4, 8); building(-62, 70, 18, 16, 20, "#fef3c7", "#60a5fa", "#a16207", 4, 7);
addLabel("dorm", -62, 30, 58);
building(-40, 106, 16, 12, 6, "#fda4af", "#fff7ed", "#9f1239", 4, 2); addLabel("cafe", -40, 12, 106);
for (const [ux, uz] of [[-46, 96], [-40, 96], [-34, 96]]) { // 카페 파라솔
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6), M("#57534e"), ux, 1.3, uz);
  mesh(new THREE.ConeGeometry(2, 0.9, 8), M(["#f97316", "#fde047", "#22c55e"][Math.round((ux + 46) / 6)]), ux, 2.8, uz);
}
// 시계탑
mesh(new THREE.BoxGeometry(6, 26, 6), M("#e7e5e4"), 0, 13, 0); mesh(new THREE.ConeGeometry(5.2, 8, 4).rotateY(Math.PI / 4), M("#991b1b"), 0, 30, 0);
for (let i = 0; i < 4; i++) {
  const f = mesh(new THREE.CircleGeometry(2.1, 32), M("#fff"), Math.sin(i * Math.PI / 2) * 3.02, 21, Math.cos(i * Math.PI / 2) * 3.02, false); f.rotation.y = i * Math.PI / 2;
}
const hands = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group(); g.position.set(Math.sin(i * Math.PI / 2) * 3.06, 21, Math.cos(i * Math.PI / 2) * 3.06); g.rotation.y = i * Math.PI / 2; scene.add(g);
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.05), M("#111")); h1.geometry.translate(0, 0.7, 0); g.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 0.05), M("#111")); h2.geometry.translate(0, 0.45, 0); g.add(h2);
  hands.push([h1, h2]);
}
colliders.push({ x: 0, z: 0, r: 3.6 }); addLabel("plaza", 0, 37, 0);
// 스타디움
const stadium = mesh(new THREE.CylinderGeometry(26, 28, 9, 48, 1, true), M("#e2e8f0", { side: THREE.DoubleSide }), 66, 4.5, 62);
mesh(new THREE.CircleGeometry(25, 48).rotateX(-Math.PI / 2), M("#4ade80"), 66, 0.05, 62, false);
mesh(new THREE.TorusGeometry(26.5, 0.6, 8, 48).rotateX(Math.PI / 2), M("#f97316"), 66, 9, 62);
colliders.push({ x: 66, z: 62, r: 28 }); minimapShapes.push({ k: "stad", x: 66, z: 62, r: 28 }); addLabel("stadium", 66, 16, 62);
void stadium;
// 호수
mesh(new THREE.CircleGeometry(20, 48).rotateX(-Math.PI / 2), M("#38bdf8", { roughness: 0.2, metalness: 0.1 }), -90, 0.06, -100, false);
mesh(new THREE.RingGeometry(20, 22, 48).rotateX(-Math.PI / 2), M("#e7d8bf"), -90, 0.05, -100, false);
colliders.push({ x: -90, z: -100, r: 20 }); minimapShapes.push({ k: "lake", x: -90, z: -100, r: 20 }); addLabel("lake", -90, 10, -100);
// 정문
for (const gx of [-9, 9]) { mesh(new THREE.BoxGeometry(2.4, 10, 2.4), M("#a8a29e"), gx, 5, 160); colliders.push({ x: gx, z: 160, hx: 1.3, hz: 1.3 }); }
mesh(new THREE.BoxGeometry(22, 2.2, 2.6), M("#7c2d12"), 0, 10.6, 160);
addLabel("gate", 0, 15, 160);

// 나무 (인스턴싱)
const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const blocked = (x, z, pad = 0) => colliders.some((c) => c.r ? Math.hypot(x - c.x, z - c.z) < c.r + pad : Math.abs(x - c.x) < c.hx + pad && Math.abs(z - c.z) < c.hz + pad);
const onRoad = (x, z, pad = 0) => minimapShapes.some((s) => (s.k === "road" && Math.abs(x - s.x) < s.w / 2 + pad && Math.abs(z - s.z) < s.d / 2 + pad) || (s.k === "plaza" && Math.hypot(x, z) < 24 + pad));
const trees = [];
while (trees.length < 170) {
  const x = (rng() - 0.5) * 340, z = (rng() - 0.5) * 340;
  if (blocked(x, z, 4) || onRoad(x, z, 3) || Object.values(LM).some((l) => Math.hypot(x - l.spot[0], z - l.spot[1]) < 16)) continue;
  trees.push([x, z, 0.8 + rng() * 0.7]);
}
const trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 3), M("#7c5a3a"), trees.length);
const leafI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 1), M("#3f9a4a", { flatShading: true }), trees.length);
const mtx = new THREE.Matrix4();
trees.forEach(([x, z, s], i) => {
  trunkI.setMatrixAt(i, mtx.compose(new THREE.Vector3(x, 1.5 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
  leafI.setMatrixAt(i, mtx.compose(new THREE.Vector3(x, 4.4 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.1, s)));
  leafI.setColorAt(i, new THREE.Color().setHSL(0.27 + rng() * 0.08, 0.5, 0.32 + rng() * 0.1));
  colliders.push({ x, z, r: 0.7 * s });
});
for (const im of [trunkI, leafI]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }

// 펠리컨
function makePelican() {
  const g = new THREE.Group();
  const white = M("#fafaf9"), orange = M("#fb923c"), dark = M("#292524");
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), white); body.scale.set(0.8, 0.7, 1.4); g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.2), white); neck.position.set(0, 0.7, 1.0); neck.rotation.x = 0.5; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), white); head.position.set(0, 1.25, 1.35); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.8, 8), orange); beak.rotation.x = Math.PI / 2 + 0.25; beak.position.set(0, 1.05, 2.2); g.add(beak);
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), orange); pouch.scale.set(0.8, 0.7, 2); pouch.position.set(0, 0.85, 2.0); g.add(pouch);
  for (const sx of [-0.18, 0.18]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06), dark); e.position.set(sx, 1.36, 1.6); g.add(e); }
  const wings = [-1, 1].map((sd) => {
    const p = new THREE.Group(); p.position.set(sd * 0.6, 0.2, 0);
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.0), white); w.position.x = sd * 1.3; p.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.09, 0.9), dark); tip.position.x = sd * 2.4; p.add(tip);
    g.add(p); return p;
  });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.wings = wings; return g;
}
const pelicans = [];
for (let i = 0; i < 6; i++) { const p = makePelican(); p.userData.a = (i / 6) * Math.PI * 2; p.userData.r = 14 + (i % 3) * 7; p.userData.h = 12 + (i % 2) * 5; scene.add(p); pelicans.push(p); }
for (const [px, pz, ry] of [[-68, -96, -1.2], [-70, -106, -1.6], [-72, -90, -0.8]]) { const p = makePelican(); p.position.set(px, 1.3, pz); p.rotation.y = ry; p.scale.setScalar(0.9); p.userData.stand = true; scene.add(p); pelicans.push(p); }

/* ---------- 자전거 ---------- */
function makeBike() {
  const g = new THREE.Group(), frame = M("#f97316", { metalness: 0.3, roughness: 0.4 }), black = M("#1c1917"), skin = M("#f2c6a0");
  const wheels = [0.95, -0.95].map((z) => {
    const w = new THREE.Group(); w.position.set(0, 0.62, z);
    w.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 8, 24).rotateY(Math.PI / 2), black));
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.05, 0.03), M("#d6d3d1")); sp.rotation.x = (i * Math.PI) / 4; w.add(sp); }
    g.add(w); return w;
  });
  const bar = (len, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len), frame); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); };
  bar(1.5, 0, 1.05, 0.15, 1.2); bar(1.1, 0, 0.95, -0.55, -0.5); bar(1.0, 0, 1.15, 0.85, -0.35); bar(0.9, 0, 0.9, -0.2, 0);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9), black); hb.rotation.z = Math.PI / 2; hb.position.set(0, 1.62, 0.95); g.add(hb);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.45), M("#d6a35c")); basket.position.set(0, 1.45, 1.3); g.add(basket);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.5), black); seat.position.set(0, 1.55, -0.55); g.add(seat);
  const rider = new THREE.Group(); g.add(rider);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 4, 10), M("#2563eb")); torso.position.set(0, 2.15, -0.25); torso.rotation.x = 0.45; rider.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skin); head.position.set(0, 2.75, 0.05); rider.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M("#facc15")); helmet.position.set(0, 2.8, 0.05); rider.add(helmet);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.25), M("#16a34a")); bag.position.set(0, 2.2, -0.6); bag.rotation.x = 0.45; rider.add(bag);
  for (const sx of [-0.25, 0.25]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.7), M("#2563eb")); arm.position.set(sx, 2.0, 0.5); arm.rotation.x = 1.0; rider.add(arm);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.7), M("#334155")); leg.position.set(sx * 0.8, 1.2, -0.1); leg.rotation.x = 0.3; rider.add(leg); leg.userData.side = sx;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  g.userData = { wheels, rider };
  return g;
}
const bike = makeBike(); scene.add(bike);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 4).rotateX(Math.PI / 2), M("#f97316", { emissive: "#f97316", emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
scene.add(arrow);
const P = { x: 0, z: 112, h: 0, v: 0, lean: 0, dist: 0, spin: 0 };

/* ---------- 수집 아이템 ---------- */
const texCache = {};
function emojiTex(e) {
  if (texCache[e]) return texCache[e];
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.lineWidth = 8; g.strokeStyle = "#f97316"; g.stroke();
  g.font = "72px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return (texCache[e] = tx);
}
let items = [];
const ringGeo = new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2);
function spawnItem(x, z, emoji) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(emoji) })); s.scale.set(2.4, 2.4, 1); s.position.set(x, 2, z);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#f97316", transparent: true, opacity: 0.7 })); ring.position.set(x, 0.08, z);
  scene.add(s, ring); const it = { x, z, s, ring, ph: rng() * 6 }; items.push(it); return it;
}
function clearItems() { items.forEach((i) => { scene.remove(i.s, i.ring); i.s.material.dispose(); i.ring.material.dispose(); }); items = []; }
function freeSpot(cx, cz, rad) {
  for (let k = 0; k < 200; k++) {
    const a = rng() * Math.PI * 2, r = 3 + rng() * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (!blocked(x, z, 2) && Math.abs(x) < 170 && Math.abs(z) < 170 && items.every((i) => Math.hypot(i.x - x, i.z - z) > 3.5)) return [x, z];
  }
  return [cx + (rng() - 0.5) * 6, cz + (rng() - 0.5) * 6];
}

/* ---------- 게임 상태 ---------- */
const G = { mode: "idle", quest: null, step: 0, got: 0, t: 0, dist0: 0, total: 0, done: 0 };
function allQuests() { return [...SAMPLE_QUESTS[state.lang].map((q) => ({ ...q, sample: true })), ...state.custom]; }
function startQuest(q) {
  clearItems(); Object.assign(G, { mode: "quest", quest: q, step: 0, got: 0, t: 0, dist0: P.dist, done: 0 });
  G.total = q.steps.reduce((a, s) => a + s.count, 0);
  spawnStep(); closeBoard(); renderHud(); say(q.intro, 5200);
}
function spawnStep() {
  clearItems(); G.got = 0;
  const st = G.quest.steps[G.step], [cx, cz] = LM[st.landmark]?.spot || LM.plaza.spot;
  for (let i = 0; i < st.count; i++) { const [x, z] = freeSpot(cx, cz, 12); spawnItem(x, z, st.emoji || "⭐"); }
}
function startFree() {
  clearItems(); Object.assign(G, { mode: "free", quest: null, step: 0, got: 0, t: 0, dist0: P.dist, total: 15, done: 0 });
  for (let i = 0; i < 15; i++) { const [x, z] = freeSpot(0, 0, 150); spawnItem(x, z, "🪶"); }
  closeBoard(); renderHud(); say(t("freeSub"));
}
function collect(it) {
  scene.remove(it.s, it.ring); items = items.filter((i) => i !== it); G.got++; G.done++; beep(880 + G.got * 80);
  if (G.mode === "free") { if (!items.length) finish(); renderHud(); return; }
  const st = G.quest.steps[G.step];
  if (G.got >= st.count) {
    G.step++; say(st.line); beep(1320, 0.25);
    if (G.step >= G.quest.steps.length) return finish();
    spawnStep();
  }
  renderHud();
}
function finish() {
  const time = G.t, dist = P.dist - G.dist0, id = G.quest?.id || "free";
  const prev = state.best[id]; if (!prev || time < prev) { state.best[id] = time; localStorage.setItem("pcq.best", JSON.stringify(state.best)); }
  G.mode = "done"; renderHud();
  $("#doneTitle").textContent = "🏆 " + (G.quest ? G.quest.title : t("freeTitle"));
  $("#doneOutro").textContent = G.quest ? G.quest.outro : t("freeDone");
  $("#doneStats").innerHTML = [[t("time"), fmtT(time)], [t("dist"), Math.round(dist) + " m"], [t("best"), fmtT(state.best[id])]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  $("#doneDlg").showModal(); review(time, dist);
}
async function review(time, dist) {
  const box = $("#doneReview"), name = G.quest ? G.quest.title : t("freeTitle");
  const fallback = state.lang === "ko"
    ? `${fmtT(time)} 만에 ${Math.round(dist)}m를 달렸어요! ${time < 90 ? "바람처럼 빨랐어요. 다음엔 부스트를 아껴 코너에서 써 보세요." : "여유로운 라이딩이었네요. 미니맵의 주황 점을 따라가면 더 빨라져요."} 끼룩!`
    : `${Math.round(dist)} m in ${fmtT(time)}! ${time < 90 ? "Fast as the wind. Next time save your boost for the corners." : "A relaxed ride. Follow the orange dots on the minimap to go faster."} Squawk!`;
  if (!state.key) { box.textContent = fallback; return; }
  box.textContent = t("reviewing");
  try {
    box.textContent = await gemini([{ text: `You are Pelly, a cheerful guide pelican at the fictional Pelican Bay University. A player just finished the bike quest "${name}" in ${Math.round(time)} seconds, riding ${Math.round(dist)} meters (best ${Math.round(state.best[G.quest?.id || "free"])} s). Reply in ${t("lang")} with 2 short sentences: a playful comment on the run and one concrete riding tip. No markdown.` }]);
  } catch (e) { box.textContent = fallback; }
}

/* ---------- AI: 퀘스트 생성 · 가이드 채팅 ---------- */
async function genQuest() {
  const theme = $("#genIn").value.trim() || $("#genIn").placeholder.replace(/^(예|e\.g\.)[:.]?\s*/, "");
  const msg = $("#genMsg");
  if (!state.key && !DEMO) { toast(t("needKey")); openKey(); return; }
  msg.textContent = t("genning"); $("#genBtn").disabled = true;
  try {
    let q;
    if (!state.key) { await new Promise((r) => setTimeout(r, 900)); q = structuredClone(DEMO_GEN[state.lang]); msg.textContent = t("demoNote"); }
    else {
      q = await gemini([{ text: `Design a short bike collection quest for a cozy open-world game set on the fictional campus "Pelican Bay University".
Theme from the player: "${theme}".
Landmarks you may use (use the enum keys): ${LM_KEYS.map((k) => `${k} = ${LM[k].desc}`).join("; ")}.
Rules: 3 or 4 steps, each at a different landmark when possible, count 3-6 per step, one emoji per item, playful but kind tone, no real brands or real universities.
Write all text in ${t("lang")}.` }], QUEST_SCHEMA);
      msg.textContent = "";
    }
    q.steps = (q.steps || []).filter((s) => LM[s.landmark]).map((s) => ({ ...s, count: Math.min(6, Math.max(3, Math.round(s.count) || 4)) })).slice(0, 5);
    if (!q.steps.length) throw new Error("empty quest");
    q.id = "ai_" + Date.now(); q.ai = true;
    state.custom.unshift(q); state.custom = state.custom.slice(0, 8); localStorage.setItem("pcq.custom", JSON.stringify(state.custom));
    renderBoard(); toast("✨ " + q.title);
  } catch (e) { msg.textContent = `${t("fail")}: ${e.message}`; }
  $("#genBtn").disabled = false;
}
const chatLog = [];
function demoAnswer(q) {
  const ALIAS = { gate: ["정문", "gate"], plaza: ["광장", "시계탑", "plaza", "clock"], library: ["도서관", "library", "책"], science: ["과학", "science", "lab"], dorm: ["기숙사", "dorm"], stadium: ["스타디움", "경기장", "stadium"], lake: ["호수", "lake"], cafe: ["카페", "커피", "cafe", "café", "coffee"] };
  const ko = state.lang === "ko", lq = q.toLowerCase(), hit = LM_KEYS.find((k) => ALIAS[k].some((a) => lq.includes(a)));
  if (hit) return ko ? `${lmName(hit)}는 미니맵에서 찾아봐요! 시계탑 광장에서 출발하면 ${({ library: "북서쪽", science: "북동쪽", dorm: "남서쪽", stadium: "남동쪽", lake: "북서쪽 끝", cafe: "남쪽", gate: "남쪽 끝", plaza: "바로 그 자리" })[hit]}이에요. 끼룩!` : `Check the minimap! From the Clock Tower Plaza, the ${lmName(hit)} is ${({ library: "north-west", science: "north-east", dorm: "south-west", stadium: "south-east", lake: "at the far north-west", cafe: "to the south", gate: "at the south end", plaza: "right there" })[hit]}. Squawk!`;
  return ko ? "펠리컨 베이 대학교는 시계탑 광장을 중심으로 도서관·과학관·기숙사·스타디움이 둘러싸고 있어요. Shift로 부스트하면 금방이에요!" : "Pelican Bay University is laid out around the Clock Tower Plaza, with the library, science hall, dorms and stadium all around. Hold Shift to boost!";
}
async function ask(e) {
  e.preventDefault();
  const q = $("#chatIn").value.trim(); if (!q) return; $("#chatIn").value = "";
  addChat(q, true);
  if (!state.key) { if (!DEMO) { toast(t("needKey")); addChat(demoAnswer(q)); return; } addChat(demoAnswer(q)); return; }
  const el = addChat("…");
  try {
    const where = `Player is at x=${Math.round(P.x)}, z=${Math.round(P.z)} (north is -z). Landmarks: ${LM_KEYS.map((k) => `${k}(${LM[k].spot.join(",")}): ${LM[k].desc}`).join("; ")}.`;
    el.textContent = await gemini([{ text: `You are Pelly, the friendly guide pelican of the fictional Pelican Bay University in a cozy bike game. ${where}
Current quest: ${G.quest ? G.quest.title + " / step: " + (G.quest.steps[G.step]?.item || "-") + " at " + (G.quest.steps[G.step]?.landmark || "-") : G.mode}.
Answer in ${t("lang")}, max 2 short sentences, give directions using north/south/east/west when asked. No markdown.
Recent chat: ${JSON.stringify(chatLog.slice(-6))}
Player: ${q}` }], null, 0.7);
  } catch (err) { el.textContent = `${t("fail")}: ${err.message}`; }
}
function addChat(text, me = false) {
  chatLog.push({ me, text }); const el = document.createElement("div"); el.className = "m" + (me ? " me" : ""); el.textContent = text;
  $("#chatLog").append(el); $("#chatLog").scrollTop = 1e6; return el;
}

/* ---------- 효과음 (WebAudio) ---------- */
let actx;
function beep(f = 880, d = 0.12) {
  try {
    actx ||= new AudioContext(); if (actx.state === "suspended") actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(); o.type = "triangle"; o.frequency.value = f;
    g.gain.setValueAtTime(0.12, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  } catch { /* 오디오 불가 환경 무시 */ }
}
const bell = () => { beep(1568, 0.3); setTimeout(() => beep(2093, 0.4), 120); };

/* ---------- 입력 ---------- */
const keys = {};
const KM = { KeyW: "gas", ArrowUp: "gas", KeyS: "brake", ArrowDown: "brake", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "boost", ShiftRight: "boost" };
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (KM[e.code]) { keys[KM[e.code]] = true; e.preventDefault(); }
  if (e.code === "Space") { bell(); e.preventDefault(); }
  if (e.code === "KeyM") toggleBoard();
});
addEventListener("keyup", (e) => { if (KM[e.code]) keys[KM[e.code]] = false; });
addEventListener("blur", () => Object.keys(keys).forEach((k) => (keys[k] = false)));
document.querySelectorAll("#touch button").forEach((b) => {
  const k = b.dataset.k, on = (v) => (e) => { e.preventDefault(); keys[k] = v; b.classList.toggle("on", v); };
  b.addEventListener("pointerdown", on(true)); b.addEventListener("pointerup", on(false)); b.addEventListener("pointerleave", on(false)); b.addEventListener("pointercancel", on(false));
});

/* ---------- 물리 · 카메라 ---------- */
function resolve() {
  const R = 1.1; let hit = false;
  for (const c of colliders) {
    if (c.r) {
      const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = c.r + R;
      if (d < m && d > 0.001) { P.x = c.x + (dx / d) * m; P.z = c.z + (dz / d) * m; hit = true; }
    } else {
      const dx = P.x - c.x, dz = P.z - c.z, ox = c.hx + R - Math.abs(dx), oz = c.hz + R - Math.abs(dz);
      if (ox > 0 && oz > 0) { if (ox < oz) P.x += Math.sign(dx) * ox; else P.z += Math.sign(dz) * oz; hit = true; }
    }
  }
  P.x = Math.max(-175, Math.min(175, P.x)); P.z = Math.max(-175, Math.min(175, P.z));
  if (hit) P.v *= 0.6;
}
const camPos = new THREE.Vector3(0, 6.5, 101), camLook = new THREE.Vector3();
function step(dt) {
  const boost = keys.boost ? 1.6 : 1, maxV = 15 * boost;
  if (keys.gas) P.v += 11 * boost * dt; else if (keys.brake) P.v -= (P.v > 0 ? 24 : 6) * dt; else P.v -= Math.sign(P.v) * Math.min(Math.abs(P.v), 3 * dt);
  P.v = Math.max(-4, Math.min(maxV, P.v));
  const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), turn = steer * Math.min(1, Math.abs(P.v) / 4) * 1.9 * Math.sign(P.v || 1);
  P.h += turn * dt; P.lean += (-steer * Math.min(1, P.v / 10) * 0.35 - P.lean) * Math.min(1, dt * 6);
  const ox = P.x, oz = P.z;
  P.x += Math.sin(P.h) * P.v * dt; P.z += Math.cos(P.h) * P.v * dt; resolve();
  P.dist += Math.hypot(P.x - ox, P.z - oz); P.spin += (P.v * dt) / 0.55;
  bike.position.set(P.x, 0, P.z); bike.rotation.set(0, P.h, 0); bike.rotateZ(P.lean);
  bike.userData.wheels.forEach((w) => (w.rotation.x = P.spin));
  bike.userData.rider.children.forEach((c) => { if (c.userData.side) c.rotation.x = 0.3 + Math.sin(P.spin * 0.5 + (c.userData.side > 0 ? 0 : Math.PI)) * 0.35; });
  // 카메라: 뒤쪽 위에서 따라감
  const back = new THREE.Vector3(P.x - Math.sin(P.h) * 12.5, 7.5, P.z - Math.cos(P.h) * 12.5);
  camPos.lerp(back, Math.min(1, dt * 3.2)); camera.position.copy(camPos);
  camLook.lerp(new THREE.Vector3(P.x + Math.sin(P.h) * 7, 2.2, P.z + Math.cos(P.h) * 7), Math.min(1, dt * 6)); camera.lookAt(camLook);
  sun.position.set(P.x + 60, 110, P.z + 40); sun.target.position.set(P.x, 0, P.z);
}
function target() {
  if (!items.length) return null;
  let best = null, bd = 1e9; for (const i of items) { const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < bd) { bd = d; best = i; } }
  return best;
}

/* ---------- 미니맵 ---------- */
const mini = $("#mini"), mg = mini.getContext("2d");
function drawMini() {
  const W = mini.width, S = W / 200; // 반경 100m 범위
  mg.save(); mg.fillStyle = "#86c06c"; mg.fillRect(0, 0, W, W);
  mg.translate(W / 2, W / 2); mg.rotate(P.h + Math.PI); mg.scale(S, S); mg.translate(-P.x, -P.z);
  for (const s of minimapShapes) {
    if (s.k === "road") { mg.fillStyle = "#9ca3af"; mg.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d); }
    if (s.k === "bld") { mg.fillStyle = "#57534e"; mg.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d); }
    if (s.r) { mg.fillStyle = { plaza: "#e7d8bf", lake: "#38bdf8", stad: "#e2e8f0" }[s.k]; mg.beginPath(); mg.arc(s.x, s.z, s.r, 0, 7); mg.fill(); }
  }
  mg.fillStyle = "#f97316"; for (const i of items) { mg.beginPath(); mg.arc(i.x, i.z, 3.2, 0, 7); mg.fill(); }
  mg.restore();
  mg.fillStyle = "#1d4ed8"; mg.beginPath(); mg.moveTo(W / 2, W / 2 - 9); mg.lineTo(W / 2 + 7, W / 2 + 7); mg.lineTo(W / 2, W / 2 + 3); mg.lineTo(W / 2 - 7, W / 2 + 7); mg.fill();
}

/* ---------- HUD · 보드 ---------- */
function renderHud() {
  const q = G.quest, card = $("#qcard");
  if (G.mode === "idle") card.innerHTML = "";
  else if (G.mode === "free" || (G.mode === "done" && !q)) card.innerHTML = `<div class="qt">🚲 ${esc(t("freeTitle"))}</div><div class="qs">🪶 ${esc(t("freeGoal"))} <b>${G.done}/15</b></div><div class="pg"><i style="width:${(G.done / 15) * 100}%"></i></div>`;
  else {
    const st = q.steps[Math.min(G.step, q.steps.length - 1)], fin = G.mode === "done";
    card.innerHTML = `<div class="qt">${esc(q.title)}</div>
      <div class="qs">${fin ? "🏆 " + esc(t("doneTitle")) : `📍 ${esc(t("goTo"))} <b>${esc(lmName(st.landmark))}</b> · ${esc(st.emoji)} ${esc(st.item)} <b>${G.got}/${st.count}</b>`}</div>
      <div class="dots">${q.steps.map((_, i) => `<span class="${i < G.step ? "on" : i === G.step && !fin ? "cur" : ""}"></span>`).join("")}</div>`;
  }
}
function renderStats() {
  $("#stats").innerHTML = [[t("time"), fmtT(G.t)], [t("speed"), Math.round(Math.abs(P.v) * 3.6) + "<small>km/h</small>"], [t("items"), G.mode === "idle" ? "-" : `${G.done}/${G.total}`]]
    .map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
}
function renderBoard() {
  $("#qlist").innerHTML = allQuests().map((q, i) => `<button class="qi" data-i="${i}"><span class="tag ${q.ai ? "ai" : ""}">${q.ai ? t("ai") : t("sample")}</span><b>${esc(q.title)}</b>
    <span class="meta">${q.steps.length} ${t("steps")} · ${q.steps.map((s) => esc(lmName(s.landmark))).join(" → ")}${state.best[q.id] ? ` · ${t("best")} ${fmtT(state.best[q.id])}` : ""}</span>
    <span class="em">${q.steps.map((s) => esc(s.emoji)).join(" ")}</span></button>`).join("");
}
function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  labels.forEach((s) => { const n = labelSprite(lmName(s.userData.key)); s.material.map.dispose(); s.material.map = n.material.map; s.material.needsUpdate = true; });
  renderBoard(); renderHud(); renderStats();
  if (!$("#chatLog").children.length) addChat(t("hello"));
}
const openBoard = () => $("#board").classList.add("open");
const closeBoard = () => $("#board").classList.remove("open");
const toggleBoard = () => $("#board").classList.toggle("open");

/* ---------- 루프 ---------- */
const clock = new THREE.Clock(); let frame = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 75 : 60; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
function loop() {
  const dt = Math.min(0.05, clock.getDelta()), now = clock.elapsedTime;
  step(dt);
  if (G.mode === "quest" || G.mode === "free") G.t += dt;
  for (const i of items) {
    i.s.position.y = 2 + Math.sin(now * 3 + i.ph) * 0.35; i.ring.rotation.y = now;
    if (Math.hypot(i.x - P.x, i.z - P.z) < 2.4) { collect(i); break; }
  }
  const tg = target();
  arrow.visible = !!tg;
  if (tg) { arrow.position.set(P.x, 3.9 + Math.sin(now * 4) * 0.12, P.z); arrow.lookAt(tg.x, 3.9, tg.z); }
  pelicans.forEach((p, i) => {
    const w = p.userData.wings, f = Math.sin(now * (p.userData.stand ? 1.2 : 5) + i) * (p.userData.stand ? 0.15 : 0.6);
    w[0].rotation.z = -f; w[1].rotation.z = f;
    if (!p.userData.stand) { const a = (p.userData.a += 0.003 + i * 0.0004); p.position.set(-90 + Math.cos(a) * p.userData.r, p.userData.h + Math.sin(now + i) * 0.8, -100 + Math.sin(a) * p.userData.r); p.rotation.y = -a; }
  });
  const d = new Date(); hands.forEach(([h1, h2]) => { h1.rotation.z = -(d.getMinutes() / 60) * Math.PI * 2; h2.rotation.z = -((d.getHours() % 12) / 12) * Math.PI * 2; });
  if (frame++ % 3 === 0) { drawMini(); renderStats(); }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

/* ---------- 이벤트 ---------- */
function openKey() { $("#keyIn").value = state.key; $("#modelIn").value = state.model; $("#keyDlg").showModal(); }
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); state.model = $("#modelIn").value.trim() || "gemini-2.5-flash";
  localStorage.setItem("pcq.key", state.key); localStorage.setItem("pcq.model", state.model); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("pcq.lang", state.lang); render(); };
$("#menuBtn").onclick = toggleBoard; $("#boardClose").onclick = closeBoard;
$("#freeBtn").onclick = startFree;
$("#qlist").onclick = (e) => { const b = e.target.closest(".qi"); if (b) startQuest(allQuests()[+b.dataset.i]); };
$("#genBtn").onclick = genQuest;
$("#chatForm").onsubmit = ask;
$("#doneRetry").onclick = () => { $("#doneDlg").close(); G.quest ? startQuest(G.quest) : startFree(); };
$("#doneBoard").onclick = () => { $("#doneDlg").close(); G.mode = "idle"; G.quest = null; renderHud(); openBoard(); };

// 스크린샷·영상 제작용 훅 (게임 진행에는 영향 없음)
window.__pcq = { P, G, keys, advance: (sec) => { for (let i = 0; i < sec * 30; i++) { step(1 / 30); G.t += G.mode === "quest" || G.mode === "free" ? 1 / 30 : 0; } }, startQuest, startFree, allQuests, closeBoard, openBoard, collect: () => items[0] && collect(items[0]), teleport: (x, z, h) => { Object.assign(P, { x, z, h, v: 0 }); camPos.set(x - Math.sin(h) * 12.5, 7.5, z - Math.cos(h) * 12.5); camLook.set(x, 1.8, z); } };

render();
if (DEMO) { toast(t("demoNote")); startQuest(allQuests()[0]); }
$("#loading").classList.add("off");
loop();
