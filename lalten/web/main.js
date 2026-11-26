// "LALTEN" - 40 s silent emotional short. An old father lights a lantern in the window every night for his son.
// Tonight the oil runs out and the light dies. Then, far down the dark lane, a new light starts walking toward the house.
// Built on Story Library v6.2: real shadows, practical lights, 3D faces, IK hands/arms/legs, Performer acting, Cine camera, QA.
import * as THREE from 'three';
import * as C from './core.js';
import { box, cyl, sph } from '../../web/models.js';
import { painted, canvasTex } from '../../web/tex.js';
import { Person, SKIN, FACES } from './person.js';
import { mkLook, mixLook, applyLook, flicker } from '../../web/looks.js';
import { Terrain, Colliders, Path, separate, place, EASE, sstep, clamp, lerp } from '../../web/motion.js';
import { applyTimeline, onSurface } from '../../web/acting.js';
import { Performer } from '../../web/perform.js';
import { Cine, T as CT } from '../../web/cine.js';
import { makeLantern, makeBag, handOnProp, propInHand } from '../../web/props.js';
import { createQA } from '../../web/qa.js';
const { stage, dofU, FPS, PX } = C;
export const DURATION = 40;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tm = (hex, o = {}) => C.toon({ color: new THREE.Color(hex), ...o });
const W = new THREE.Group(); stage.world.add(W); W.add(C.makeSky());

// ================= LOOKS: dusk -> deep moonlit night (moon shines in through the window from behind the old man) =================
const DUSK = mkLook({ sun: [0.3, 0.3, -0.9], lit: '#8f7fa6', shade: '#2a2a4c', ambSky: '#a9b2e6', ambGnd: '#a58c80', rim: '#ff9a62', rimDir: [0.3, 0.2, -0.9], fog: '#2b2a4c', fogR: [18, 120],
  sky: ['#0b1236', '#332f68', '#c8765c', '#2a2040'], lo: '#dfeaff', hi: '#fff0d8', contrast: 1.12, vig: 0.5, glow: 0.5, grain: 0.03, desat: 0.04 });
const NIGHT = mkLook({ sun: [0.22, 0.42, -0.88], lit: '#5d78bf', shade: '#161a36', ambSky: '#a2b2f2', ambGnd: '#8c8096', rim: '#9fc0ff', rimDir: [0.3, 0.25, -0.9], rimPow: 2.2, fog: '#0b1224', fogR: [22, 130],
  sky: ['#02040c', '#060c24', '#142044', '#04060e'], lo: '#d5e4ff', hi: '#ffe8cf', contrast: 1.2, vig: 0.62, glow: 0.62, grain: 0.04, desat: 0.05, shadow: 0.78 });

// ================= SET: a mud-brick village room, open on the camera side. Geometry and colliders come from the same numbers. =================
const T = new Terrain(0); const COL = new Colliders();
const mudTex = painted('stucco', { base: [150, 116, 84], seed: 11 }), mudTex2 = painted('stucco', { base: [112, 84, 62], seed: 5 });
const mud = (w, h) => tm(0xffffff, { map: mudTex, repeat: [Math.max(1, w / 1.3), Math.max(1, h / 1.3)] });
const wood = tm(0x4a3220), woodD = tm(0x2e1d12);
const floorM = tm(0xffffff, { map: painted('dirt', { base: [104, 78, 56], seed: 4 }), repeat: [3, 3] });
const wall = (w, h, d, x, y, z) => { const m = box(w, h, d, mud(Math.max(w, d), h), x, y, z); W.add(m); return m; };
W.add(box(4.9, 0.4, 4.7, floorM, 0, -0.2, 0.0));                                   // room floor, top = 0
W.add(box(300, 1, 300, tm(0x1a1f18), 0, -0.52, 0));                                // outside ground (top -0.02)
W.add(box(3.0, 0.02, 70, tm(0xffffff, { map: painted('dirt', { base: [90, 74, 58], seed: 9 }), repeat: [1, 20] }), -0.35, -0.012, -38));   // the lane
// back wall (z -2.25 .. -1.75) with a window opening x -0.55..0.55, y 1.03..2.05
wall(1.9, 3.0, 0.5, -1.5, 1.5, -2.0); wall(1.9, 3.0, 0.5, 1.5, 1.5, -2.0); wall(1.1, 1.0, 0.5, 0, 0.5, -2.0); wall(1.1, 0.95, 0.5, 0, 2.525, -2.0);
W.add(box(1.14, 0.03, 0.56, wood, 0, 1.015, -2.0));                                // sill plank (top 1.03)
for (const [w, h, d, x, y, z] of [[0.07, 1.1, 0.5, -0.585, 1.55, -2.0], [0.07, 1.1, 0.5, 0.585, 1.55, -2.0], [1.24, 0.07, 0.5, 0, 2.085, -2.0]]) W.add(box(w, h, d, woodD, x, y, z));
for (const s of [-1, 1]) { const sh = box(0.56, 1.06, 0.04, wood, s * 0.9, 1.55, -2.5); sh.rotation.y = s * 0.0 + Math.PI / 2 * 0 ; sh.rotation.y = Math.PI / 2; sh.position.set(s * 0.62, 1.55, -2.55); W.add(sh); }   // shutters swung open outside
wall(0.3, 3.0, 4.5, -2.3, 1.5, 0); wall(0.3, 3.0, 1.8, 2.3, 1.5, -1.35); wall(0.3, 3.0, 1.7, 2.3, 1.5, 1.4); wall(0.3, 0.9, 1.0, 2.3, 2.55, 0.05);   // side walls + door opening z -0.45..0.55
for (const [w, h, d, x, y, z] of [[0.08, 2.1, 0.08, 2.3, 1.05, -0.49], [0.08, 2.1, 0.08, 2.3, 1.05, 0.59]]) W.add(box(w, h, d, woodD, x, y, z));
W.add(box(5.0, 0.22, 4.7, tm(0xffffff, { map: mudTex2, repeat: [3, 3] }), 0, 3.05, 0));   // ceiling slab
for (let i = 0; i < 6; i++) W.add(box(5.0, 0.17, 0.13, woodD, 0, 2.89, -1.9 + i * 0.8));   // beams across
// colliders (same extents as the meshes)
COL.box(-1.5, -2.0, 1.9, 0.5, 0); COL.box(1.5, -2.0, 1.9, 0.5, 0); COL.box(0, -2.0, 1.1, 0.5, 0, 1.03); COL.box(0, -2.0, 1.1, 0.5, 0, 3.2, 2.05);
COL.box(-2.3, 0, 0.3, 4.5, 0); COL.box(2.3, -1.35, 0.3, 1.8, 0); COL.box(2.3, 1.4, 0.3, 1.7, 0); COL.box(2.3, 0.05, 0.3, 1.0, 0, 3.2, 2.1); COL.box(0, 0, 5.0, 4.7, 0, 3.3, 2.9);
// ---- furniture and life ----
const rope = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a1c12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b89a6a'; g.lineWidth = 7; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 22 + 8); g.lineTo(w, i * 22 + 8); g.stroke(); g.beginPath(); g.moveTo(i * 22 + 8, 0); g.lineTo(i * 22 + 8, h); g.stroke(); } });
const charpai = new THREE.Group(); charpai.position.set(-1.55, 0, 0.3); W.add(charpai);
for (const [x, z] of [[-0.45, -0.92], [0.45, -0.92], [-0.45, 0.92], [0.45, 0.92]]) charpai.add(box(0.09, 0.42, 0.09, wood, x, 0.21, z));
charpai.add(box(0.98, 0.06, 0.07, wood, 0, 0.4, -0.95)); charpai.add(box(0.98, 0.06, 0.07, wood, 0, 0.4, 0.95)); charpai.add(box(0.07, 0.06, 1.9, wood, -0.48, 0.4, 0)); charpai.add(box(0.07, 0.06, 1.9, wood, 0.48, 0.4, 0));
charpai.add(box(0.88, 0.02, 1.84, tm(0xffffff, { map: rope }), 0, 0.41, 0));
charpai.add(box(0.8, 0.12, 0.95, tm(0x7a2e30), 0, 0.5, 0.45, 0.04)); charpai.add(box(0.5, 0.1, 0.32, tm(0xe2dccb), 0, 0.48, -0.65, 0.05));   // the son's bed: folded quilt + pillow, waiting
COL.box(-1.55, 0.3, 1.0, 1.95, 0, 0.62);
const table = new THREE.Group(); table.position.set(1.55, 0, -0.95); W.add(table);
table.add(box(0.8, 0.05, 0.56, wood, 0, 0.42, 0)); for (const [x, z] of [[-0.35, -0.23], [0.35, -0.23], [-0.35, 0.23], [0.35, 0.23]]) table.add(box(0.06, 0.4, 0.06, wood, x, 0.2, z));
table.add(cyl(0.14, 0.14, 0.018, tm(0xb8b2a0), -0.2, 0.455, 0.0)); table.add(cyl(0.14, 0.14, 0.018, tm(0xb8b2a0), 0.2, 0.455, 0.05));
{ const dome = sph(0.15, tm(0xcfc7b0), 0.2, 0.47, 0.05); dome.scale.y = 0.55; table.add(dome); } table.add(cyl(0.035, 0.03, 0.08, tm(0xc9c2b0), -0.2, 0.5, -0.12));   // a covered dish kept for the son, plus an empty plate
COL.box(1.55, -0.95, 0.8, 0.56, 0, 0.46);
for (const [x, z, r, h] of [[1.78, -1.5, 0.27, 0.62], [1.3, -1.55, 0.2, 0.46], [-1.8, -1.55, 0.3, 0.7]]) { const p = sph(r, tm(0x8a4a30), x, h / 2, z); p.scale.y = h / (2 * r); W.add(p); W.add(cyl(r * 0.5, r * 0.62, 0.07, tm(0x7a3e28), x, h - 0.01, z)); COL.cyl(x, z, r * 0.85, h); }
{ const ph = canvasTex(128, 160, (g, w, h) => { g.fillStyle = '#c8b48a'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a5a7a'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#7a5a40'; g.beginPath(); g.arc(46, 58, 14, 0, 7); g.fill(); g.fillRect(34, 72, 24, 46); g.beginPath(); g.arc(88, 78, 10, 0, 7); g.fill(); g.fillRect(80, 90, 16, 30); });
  const fr = box(0.04, 0.4, 0.32, woodD, -2.12, 1.6, 0.3); W.add(fr); const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.32), tm(0xffffff, { map: ph })); pic.rotation.y = Math.PI / 2; pic.position.set(-2.095, 1.6, 0.3); W.add(pic); }   // an old photo of father and boy
W.add(box(1.7, 0.006, 2.3, tm(0x5c4a3a, { map: painted('flat', { base: [200, 190, 175], seed: 3 }), repeat: [2, 3] }), 0.3, 0.003, 0.2));   // floor mat
// ---- outside: lane, trees, far houses with lit windows, stars, moon ----
const leaf = tm(0x12261a), bark = tm(0x1e1610);
for (const [x, z, s] of [[-4.2, -9, 1.0], [5.6, -12, 1.2], [-6.6, -21, 1.4], [7.2, -27, 1.3], [-3.2, -33, 1.1]]) { W.add(cyl(0.18 * s, 0.26 * s, 3.4 * s, bark, x, 1.7 * s, z)); for (const [dx, dy, dz, r] of [[0, 4.2, 0, 1.5], [1.1, 3.6, 0.4, 1.1], [-1.0, 3.7, -0.3, 1.2], [0.2, 5.0, 0.3, 0.9]]) W.add(sph(r * s, leaf, x + dx * s, dy * s, z + dz * s)); }
for (const [x, z, w, d] of [[-12, -38, 5, 4], [9, -44, 6, 4.5], [-4, -52, 7, 4], [16, -58, 5, 4]]) { W.add(box(w, 2.6, d, tm(0x2a2420), x, 1.3, z)); W.add(box(w + 0.4, 0.3, d + 0.4, tm(0x1a1614), x, 2.75, z)); W.add(box(0.7, 0.6, 0.06, tm(0xffb560, { unlit: 1, noInk: 1 }), x + w * 0.2, 1.5, z + d / 2 + 0.03)); }
{ const st = tm(0xdfe8ff, { unlit: 1, noInk: 1 }); for (let i = 0; i < 160; i++) { const a = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, b = (Math.sin(i * 78.233 + 3) * 12345.6789 % 1 + 1) % 1, az = (a - 0.5) * 3.4, el = 0.12 + b * 1.1, R = 130; W.add(sph(0.2 + (i % 5) * 0.06, st, Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, -Math.cos(az) * Math.cos(el) * R, 6, 4)); }
  const moon = sph(4.2, tm(0xeaf0ff, { unlit: 1, emis: 0.8, noInk: 1 }), 0.22 * 120, 0.42 * 120, -0.88 * 120, 20, 14); W.add(moon); }

// ================= PEOPLE =================
const A_SPEC = { skin: SKIN.tan, face: { ...FACES.long, age: 0.85 }, hair: '#cfcac0', browColor: '#b4afa4', hairStyle: 'gray', hat: '#e4dfcd', hatStyle: 'topi', kameez: { color: '#c9bfa5', len: 0.66 }, top: '#c9bfa5', baggy: true, bottom: '#b4a98d', shoe: '#2a2018', eyeColor: '#3a2616', bags: true, wrinkles: 1.0, browW: 30, headScale: 1.05, build: { w: 0.98, arm: 0.92, belly: 0.06 }, height: 0.88, seed: 3 };
const B_SPEC = { skin: SKIN.wheatish, face: { ...FACES.oval, eyeSize: 1.06 }, hair: '#120d0b', hairStyle: 'side', coat: '#3b4658', straightCoat: true, top: '#8a8f9c', noTie: true, bottom: '#26272e', shoe: '#2a1c14', eyeColor: '#2e2218', build: { w: 0.94, arm: 0.95 }, height: 0.93, seed: 11 };
const A = new Person(A_SPEC), B = new Person(B_SPEC); W.add(A.root); W.add(B.root);
const L1 = makeLantern(), L2 = makeLantern(); W.add(L1.group); W.add(L2.group); const BAG = makeBag({ color: '#4a3a2c' }); W.add(BAG.group);
for (const L of [L1, L2]) { L.glowMesh.material = L.glowMesh.material.clone(); }   // each lantern needs its own glow colour
const L1_REST = V(0.1, 1.03 + 0.118, -1.97), TMP = V();
const WIN_FAR = V(0.1, 1.5, -9), TABLE_PT = V(1.55, 0.5, -0.95), L2_HEAD = () => L2.group.getWorldPosition(V());
const headA = () => A.headWorld(), headB = () => B.headWorld();
const perfA = new Performer(3, { energy: 0.85 }).beats([
  { t: 0, emo: 'tired' }, { t: 4.4, emo: 'hopeful', lookAt: V(0.1, 1.45, -4) }, { t: 7.6, emo: 'hopeful', lookAt: WIN_FAR }, { t: 9.4, emo: 'calm', lookAt: TABLE_PT }, { t: 10.6, emo: 'pensive', lookAt: WIN_FAR },
  { t: 11.8, emo: 'sad' }, { t: 14.0, emo: 'cry' }, { t: 16.2, emo: 'sad' }, { t: 17.3, emo: 'worried', lookAt: () => L1.group.position }, { t: 19.4, emo: 'afraid', lookAt: () => L1.group.position },
  { t: 21.6, emo: 'grief', trans: 0.5 }, { t: 23.8, emo: 'defeated' }, { t: 25.0, emo: 'cry' }, { t: 26.0, emo: 'curious', trans: 0.3, lookAt: L2_HEAD }, { t: 27.1, emo: 'shock', trans: 0.2, lookAt: L2_HEAD },
  { t: 28.2, emo: 'hopeful', lookAt: L2_HEAD }, { t: 29.7, emo: 'joy', trans: 0.2 }, { t: 31.0, emo: 'hopeful', lookAt: V(3.6, 1.5, 0.05) }, { t: 33.4, emo: 'shock', trans: 0.2, lookAt: headB },
  { t: 35.4, emo: 'cry', trans: 0.25, lookAt: headB }, { t: 37.0, emo: 'joy', lookAt: headB }, { t: 38.6, emo: 'relief', lookAt: headB }]);
const perfB = new Performer(11, { energy: 1.0 }).beats([{ t: 24.8, emo: 'tired' }, { t: 28.0, emo: 'hopeful' }, { t: 32.0, emo: 'nervous', lookAt: V(2.0, 1.5, 0.05) }, { t: 33.6, emo: 'shy', lookAt: headA }, { t: 35.4, emo: 'cry', trans: 0.3, lookAt: headA }, { t: 37.1, emo: 'joy', lookAt: headA }, { t: 38.8, emo: 'relief', lookAt: headA }]);

// ================= PATHS =================
const pA = new Path(0, [{ p: [3.7, 0.05] }, { p: [2.4, 0.05], v: 0.95 }, { p: [0.45, -0.15], v: 0.95 }, { p: [0.0, -1.28], v: 0.8, wait: 24.85, face: Math.PI }, { p: [0.55, -0.2], v: 1.9 }, { p: [1.15, 0.05], v: 1.9, wait: 20, face: Math.PI / 2 }], 40, 1.17, T);
const pB = new Path(24.8, [{ p: [-0.35, -15.5] }, { p: [-0.35, -5.2], v: 2.2 }, { p: [4.3, -3.3], v: 2.2 }, { p: [4.3, 0.05], v: 2.2 }, { p: [1.77, 0.05], v: 1.6, wait: 20, face: -Math.PI / 2 }], 40, 1.17, T);
const env = { terrain: T, colliders: COL, r: 0.21 };

// ================= FRAME SETUP =================
const sillTarget = (s) => V(s * 0.34, 1.07, -1.68), cupR = V(0.27, 1.2, -1.9), cupL = V(-0.07, 1.2, -1.9);
function setup(f) {
  const t = f / FPS; const sa = pA.at(t), sb = pB.at(t);
  const cr = separate([{ id: 'a', x: sa.x, z: sa.z, vx: Math.sin(sa.yaw) * sa.speed, vz: Math.cos(sa.yaw) * sa.speed, r: 0.27 }, { id: 'b', x: sb.x, z: sb.z, vx: Math.sin(sb.yaw) * sb.speed, vz: Math.cos(sb.yaw) * sb.speed, r: 0.27 }]);
  const ra = place(A, pA, t, env, cr.a), rb = place(B, pB, t, env, cr.b);
  B.root.visible = t >= 24.6; L2.group.visible = t >= 24.6; BAG.group.visible = t >= 24.6;
  // ---------- B: the son (walks the lane, comes around the house, stops at the door) ----------
  const fB = perfB.at(t, { walking: rb.speed > 0.25, handsFree: false }); const pb = { ...rb.pose, ...fB, t };
  if (rb.speed > 0.25) { pb.armL = { f: 7 + 6 * Math.sin((rb.pose.walk || 0) * 2 * Math.PI), o: 20, b: 28 }; pb.armR = { f: 4, o: 22, b: 10 }; } else { pb.armL = { f: 8, o: 20, b: 28 }; pb.armR = { f: 4, o: 22, b: 10 }; }
  pb.twist = (fB.twist || 0) + cr.b.twist; pb.head = { ...pb.head, pitch: (pb.head.pitch || 0) + 22 * sstep(34.5, 35.1, t), roll: (pb.head.roll || 0) + 8 * sstep(34.5, 35.1, t) }; B.update(pb); propInHand(B, 'L', L2, 'bail'); propInHand(B, 'R', BAG, 'handle');
  // ---------- A: the father ----------
  const walking = ra.speed > 0.25;
  const fA = perfA.at(t, { walking, handsFree: false }); const pa = { ...ra.pose, ...fA, t }; pa.twist = (fA.twist || 0) + cr.a.twist; pa.lean = (pa.lean || 0) - 9 * sstep(34.5, 35.1, t) * (1 - sstep(37.0, 37.6, t)); pa.head = { ...pa.head, pitch: (pa.head.pitch || 0) - 10 * sstep(34.5, 35.1, t) * (1 - sstep(37.0, 37.6, t)), roll: (pa.head.roll || 0) - 9 * sstep(35.2, 35.9, t), yaw: (pa.head.yaw || 0) + 14 * sstep(35.2, 35.9, t) };
  const hold = t < 5.3, placing = t >= 5.3 && t < 6.7;
  if (hold) pa.armL = { f: 8 + (walking ? 7 * Math.sin((ra.pose.walk || 0) * 2 * Math.PI) : 0), o: 19, b: 26 };
  applyTimeline(pa, [[11.2, 'heart', 'R', 0.4, 1.6, 0.5], [12.4, 'eyes', 'L', 0.4, 1.0, 0.5], [26.6, 'mouth', 'L', 0.3, 1.0, 0.5], [32.3, 'heart', 'L', 0.3, 1.1, 0.4]], t, 0);
  if (hold) { A.update({ ...pa }); propInHand(A, 'L', L1, 'bail'); }
  if (placing) { A.update({ ...pa }); propInHand(A, 'L', L1, 'bail'); const u = EASE.inOut(clamp((t - 5.3) / 1.2, 0, 1)); const p0 = L1.group.position.clone(), q0 = L1.group.quaternion.clone();
    TMP.copy(L1_REST).lerp(p0, 1 - u); TMP.y += Math.sin(Math.PI * u) * 0.05; L1.group.position.copy(TMP); L1.group.quaternion.copy(q0).slerp(new THREE.Quaternion(), u); }
  if (t >= 6.7) { L1.group.position.copy(L1_REST); L1.group.quaternion.identity(); }
  if (placing) handOnProp(A, 'L', L1, 'bail', pa, 1); else if (t >= 6.7 && t < 7.3) handOnProp(A, 'L', L1, 'bail', pa, 1 - sstep(6.7, 7.3, t));
  const cup = sstep(17.3, 18.1, t) * (1 - sstep(21.9, 22.7, t));
  const sill = clamp(sstep(7.6, 8.3, t) * (1 - sstep(10.8, 11.3, t)) + sstep(14.0, 14.6, t) * (1 - sstep(17.0, 17.4, t)), 0, 1);
  if (sill > 0.002 && cup < 0.002) { pa.handL = onSurface(sillTarget(1), sill, { dir: [0, 0, 1], pn: [0, -1, 0] }); pa.handR = onSurface(sillTarget(-1), sill, { dir: [0, 0, 1], pn: [0, -1, 0] }); pa.gripL = pa.gripR = { curl: 0.2, thumb: 0.3 }; }
  if (cup > 0.002) { pa.handL = onSurface(cupR, cup, { dir: [0, 0, 1], pn: [1, 0, 0] }); pa.handR = onSurface(cupL, cup, { dir: [0, 0, 1], pn: [-1, 0, 0] }); pa.gripL = pa.gripR = { curl: 0.45, thumb: 0.5 }; }
  const emb = sstep(35.2, 35.9, t);   // hands go to his son's shoulders
  if (emb > 0.002) { pa.handL = onSurface(B.shoulderWorld('R').add(V(0, -0.2, 0)), emb, { dir: [0, 0, 1], pn: [0, -1, 0] }); pa.handR = onSurface(B.shoulderWorld('L').add(V(0, -0.2, 0)), emb, { dir: [0, 0, 1], pn: [0, -1, 0] }); pa.gripL = pa.gripR = { curl: 0.35, thumb: 0.4 }; }
  A.update(pa); if (hold) propInHand(A, 'L', L1, 'bail');
  return { t, ra, rb };
}
// ================= CAMERA: fast-enough, always framed, no cuts; slow and close for the emotional beats =================
const WA = CT.walker(pA, T, 1.35);
const CINE = new Cine({ env: { colliders: COL, terrain: T }, blend: 0.6 });
const faceFromWindow = (t0, t1, o) => CINE.shot(t0, t1, { rig: 'push', at: CT.head(A), az: [180, 172], el: [3, 4], ...o });
CINE.shot(0.0, 3.6, { rig: 'track', at: WA, lag: 0.25, size: 2.3, az: [88, 68], el: [6, 10], fov: 34, shake: 0.5, ease: 'lin' })
  .shot(3.6, 6.0, { rig: 'orbit', at: CT.chest(A), size: 'ms', az: [62, 84], el: [6, 8], fov: 30, shake: 0.4 })
  .shot(6.0, 9.0, { cut: true, rig: 'push', at: CT.head(A), size: ['mcu', 'cu'], az: [178, 168], el: [4, 3], fov: [30, 26], shake: 0.3, ease: 'inOut' })
  .shot(9.0, 12.0, { cut: true, rig: 'crane', at: CT.body(A), size: 'fs', az: [28, 8], el: [5, 24], fov: 38, shake: 0.35 })
  .shot(12.0, 17.0, { cut: true, rig: 'push', at: CT.head(A), size: ['mcu', 'cu'], az: [172, 186], el: [3, 2], fov: [28, 24], shake: 0.3, ease: 'inOut' })
  .shot(17.0, 19.6, { rig: 'push', at: CT.obj(L1.group), size: ['ms', 'mcu'], az: [168, 178], el: [10, 6], fov: 28, shake: 0.25 })
  .shot(19.6, 22.2, { rig: 'push', at: CT.eyes(A), size: ['mcu', 0.55], az: [176, 172], el: [-6, -3], fov: [26, 24], shake: 0.25, ease: 'inOut' })
  .shot(22.2, 25.2, { cut: true, rig: 'crane', at: CT.body(A), size: ['fs', 'ws'], az: [14, -14], el: [6, 26], fov: 38, shake: 0.2, ease: 'inOut' })
  .shot(25.2, 28.0, { rig: 'ots', at: () => L2_HEAD().setY(1.0), from: CT.head(A), fov: 26, shake: 0.2, ease: 'lin' })
  .shot(28.0, 29.4, { cut: true, rig: 'push', at: CT.eyes(A), size: ['mcu', 'cu'], az: [174, 178], el: [2, 2], fov: [26, 24], shake: 0.3, ease: 'inOut' })
  .shot(29.4, 32.2, { cut: true, rig: 'track', at: WA, lag: 0.2, size: 1.5, az: [-52, -30], el: [6, 8], fov: 34, shake: 0.6, ease: 'lin' })
  .shot(32.2, 34.9, { rig: 'ots', at: CT.head(B), from: CT.head(A), fov: 32, shake: 0.3, ease: 'lin' })
  .shot(34.9, 37.6, { rig: 'orbit', at: CT.mid(CT.head(A), CT.head(B)), size: 1.75, az: [-14, 8], el: [3, 5], fov: [30, 28], shake: 0.25, ease: 'inOut' })
  .shot(37.6, 40.0, { rig: 'crane', at: CT.pt(1.45, 1.35, 0.05), size: ['fs', 2.9], az: [-58, -40], el: [4, 14], fov: [34, 38], shake: 0.2, ease: 'inOut' });
// ================= QA =================
const qa = createQA({ actors: [{ name: 'A', P: A, r: 0.26 }, { name: 'B', P: B, r: 0.26 }], terrain: T, colliders: COL,
  props: [{ name: 'lantern1', group: L1.group, r: 0.06, holder: A }, { name: 'lantern2', group: L2.group, r: 0.06, holder: B }],
  mustSee: [{ name: 'A head', t0: 0.5, t1: 3.4, targets: [() => CT.head(A)()], margin: 0.97 }, { name: 'A face', t0: 6.4, t1: 9.0, targets: [() => CT.head(A)()], margin: 0.97 }, { name: 'A face', t0: 12.4, t1: 16.8, targets: [() => CT.head(A)()], margin: 0.97 },
    { name: 'A eyes', t0: 20.0, t1: 22.0, targets: [() => CT.eyes(A)()], margin: 0.97 }, { name: 'A eyes', t0: 28.4, t1: 29.8, targets: [() => CT.eyes(A)()], margin: 0.97 }, { name: 'both', t0: 35.2, t1: 37.4, targets: [() => CT.head(A)(), () => CT.head(B)()], margin: 0.97 }],
  grips: [{ P: A, hand: 'L', prop: L1, grip: 'bail', active: (t) => t < 6.5 }, { P: B, hand: 'L', prop: L2, grip: 'bail', active: (t) => t > 24.8 }] });
window.qa = (f) => qa.check(f);
window.dbgPos = () => ({ A: A.root.position.toArray().map(v => +v.toFixed(2)), B: B.root.position.toArray().map(v => +v.toFixed(2)) });
const dimGlow = (L, k) => { const u = L.glowMesh.material.uniforms.uColor.value; u.setRGB(lerp(0.1, 1.0, k), lerp(0.07, 0.81, k), lerp(0.05, 0.5, k)); };
window.renderFrame = function (f) {
  const { t } = setup(f); const cam = CINE.at(t);
  // practical lights: father's lantern (dies 17.3 -> 21.9, comes back at the very end), the son's lantern (lit when he appears)
  const dyingK = sstep(17.3, 21.9, t), back = sstep(38.4, 39.8, t) * 0.75;
  const flick = flicker(t, 2.0, 0.14 + 0.55 * sstep(16.8, 21.0, t)) * (1 - 0.4 * dyingK * Math.abs(Math.sin(t * 21)));
  const k1 = clamp((1 - Math.pow(dyingK, 1.4)) * 1 + back, 0, 1.2); const I1 = clamp(k1 * flick, 0, 1.3);
  const lw1 = L1.group.localToWorld(V(...L1.lightLocal)), lw2 = L2.group.localToWorld(V(...L2.lightLocal));
  const I2 = sstep(24.7, 25.6, t) * flicker(t, 5.0, 0.12);
  dimGlow(L1, clamp(I1, 0.05, 1)); dimGlow(L2, sstep(24.7, 25.4, t));
  const look = mixLook(DUSK, NIGHT, sstep(1.5, 10.5, t)); const FILL = 0.55 + 0.65 * sstep(1.5, 10.5, t);
  applyLook(look, { shadowCenter: [clamp(cam.look[0], -2, 3), 1.2, clamp(cam.look[2], -3, 1)], shadowSize: 9, pl: [
    { pos: lw1.toArray(), col: [1.0 * 1.2 * I1, 0.62 * 1.2 * I1, 0.28 * 1.2 * I1], range: 5.2 },
    { pos: lw2.toArray(), col: [1.0 * 1.15 * I2, 0.62 * 1.15 * I2, 0.28 * 1.15 * I2], range: 7.5 + 4 * sstep(26, 30, t) },
    { pos: [0.4, 2.5, 0.7], col: [0.34 * FILL, 0.44 * FILL, 0.78 * FILL], range: 7.5 },
    { pos: [-1.3, 1.9, -0.6], col: [0.22 * FILL, 0.28 * FILL, 0.5 * FILL], range: 5.5 }] });
  C.setCam({ pos: cam.pos, look: cam.look, fov: cam.fov, roll: cam.roll, near: 0.05, far: 600 });
  dofU.uFocus.value = cam.focus; dofU.uAper.value = cam.ap * PX; dofU.uMaxC.value = 14 * PX; dofU.uTime.value = f * 0.37;
  dofU.uFade.value = 0; dofU.uFlash.value = 0;     // no fades: every transition is a camera move
  C.drawFrame(); return 'ok';
};
window.ready = true;
