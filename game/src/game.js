"use strict";
/* Lantern Lane — Spot the Difference.
   An original spot-the-difference game: three hand-drawn (in code) scenes,
   each shown twice with a handful of quiet changes hidden in the twin.
   Click either picture to mark a difference. No libraries, no network. */

const W = 612, H = 566;
const cvL = document.getElementById("cv-left");
const cvR = document.getElementById("cv-right");
const ctxL = cvL.getContext("2d");
const ctxR = cvR.getContext("2d");
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const SEED = parseInt(params.get("seed") || "7", 10) || 7;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- tiny drawing helpers ---------- */
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
function tri(c, x1, y1, x2, y2, x3, y3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
}
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; circ(c, x, y, r); c.fill();
}
function stars(c, seed, n, ymax, t, color) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * ymax, r = 0.8 + rnd() * 1.7;
    const tw = 0.55 + 0.45 * Math.sin(t * 0.0016 + i * 1.7);
    c.globalAlpha = tw * (0.45 + rnd() * 0.55);
    c.fillStyle = color || "#fff6d8";
    circ(c, x, y, r); c.fill();
    if (r > 2.1) { // four-point sparkle on the bright ones
      c.globalAlpha *= 0.7;
      tri(c, x, y - r * 3.4, x + r * 0.8, y, x - r * 0.8, y); c.fill();
      tri(c, x, y + r * 3.4, x + r * 0.8, y, x - r * 0.8, y); c.fill();
    }
  }
  c.globalAlpha = 1;
}
function lantern(c, x, y, r, body, rib) {
  glow(c, x, y, r * 2.6, "rgba(255,170,60,0.20)");
  c.strokeStyle = "rgba(30,16,8,0.85)"; c.lineWidth = 2;
  line(c, x, y - r - 16, x, y - r + 2);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r * 1.15);
  g.addColorStop(0, "#fff3c4"); g.addColorStop(0.45, body); g.addColorStop(1, rib);
  c.fillStyle = g; ell(c, x, y, r, r * 0.86); c.fill();
  c.strokeStyle = "rgba(90,30,5,0.35)"; c.lineWidth = 1.4;
  for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(f) * r + 1.5, r * 0.86, 0, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = "#6e2a10";
  rr(c, x - r * 0.34, y - r * 0.98, r * 0.68, 6, 2); c.fill();
  rr(c, x - r * 0.34, y + r * 0.86, r * 0.68, 6, 2); c.fill();
  c.strokeStyle = "#c0392b"; c.lineWidth = 2.4;
  for (let i = -2; i <= 2; i++) line(c, x + i * 3.4, y + r * 0.92 + 5, x + i * 4.6, y + r * 0.92 + 22);
  c.fillStyle = "#ffd98c"; circ(c, x, y + r * 0.92 + 26, 3.4); c.fill();
}
function person(c, x, y, s, coat, skin, hat) {
  // a market-goer seen from behind-ish: coat, head, hat, shopping bag
  c.fillStyle = "rgba(0,0,0,0.30)"; ell(c, x, y + 2, 20 * s, 5 * s); c.fill();
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(x - 15 * s, y); c.quadraticCurveTo(x - 17 * s, y - 46 * s, x - 8 * s, y - 58 * s);
  c.lineTo(x + 8 * s, y - 58 * s); c.quadraticCurveTo(x + 17 * s, y - 46 * s, x + 15 * s, y);
  c.closePath(); c.fill();
  c.fillStyle = "rgba(255,255,255,0.16)";
  rr(c, x - 3 * s, y - 56 * s, 6 * s, 50 * s, 3 * s); c.fill();
  c.fillStyle = skin; circ(c, x, y - 66 * s, 10.5 * s); c.fill();
  c.fillStyle = hat;
  ell(c, x, y - 71 * s, 15 * s, 4.6 * s); c.fill();
  c.beginPath(); c.arc(x, y - 71 * s, 10 * s, Math.PI, 0); c.fill();
  c.strokeStyle = coat; c.lineWidth = 7 * s; c.lineCap = "round";
  line(c, x + 12 * s, y - 50 * s, x + 22 * s, y - 26 * s);
  c.fillStyle = "#e8dcc0"; rr(c, x + 15 * s, y - 27 * s, 15 * s, 18 * s, 2); c.fill();
  c.strokeStyle = "#a68b5b"; c.lineWidth = 2;
  c.beginPath(); c.arc(x + 22.5 * s, y - 27 * s, 5 * s, Math.PI, 0); c.stroke();
}
function crate(c, x, y, s, tone) {
  c.fillStyle = tone; rr(c, x, y, 46 * s, 34 * s, 3); c.fill();
  c.strokeStyle = "rgba(60,35,10,0.55)"; c.lineWidth = 2;
  rr(c, x + 2, y + 2, 46 * s - 4, 34 * s - 4, 2); c.stroke();
  line(c, x + 2, y + 11 * s, x + 46 * s - 2, y + 11 * s);
  line(c, x + 2, y + 22 * s, x + 46 * s - 2, y + 22 * s);
  line(c, x + 2, y + 2, x + 46 * s - 2, y + 34 * s - 2);
}
function cat(c, x, y, s, fur) {
  c.fillStyle = "rgba(0,0,0,0.3)"; ell(c, x, y + 2, 24 * s, 5 * s); c.fill();
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x + 16 * s, y - 8 * s);
  c.quadraticCurveTo(x + 34 * s, y - 12 * s, x + 30 * s, y - 34 * s); c.stroke();
  c.fillStyle = fur; ell(c, x, y - 14 * s, 20 * s, 15 * s); c.fill();
  circ(c, x - 14 * s, y - 30 * s, 12 * s); c.fill();
  tri(c, x - 24 * s, y - 38 * s, x - 20 * s, y - 50 * s, x - 13 * s, y - 40 * s); c.fill();
  tri(c, x - 10 * s, y - 41 * s, x - 4 * s, y - 51 * s, x - 1 * s, y - 39 * s); c.fill();
  c.fillStyle = "#ffb7c9";
  tri(c, x - 21 * s, y - 40 * s, x - 19.5 * s, y - 46 * s, x - 15 * s, y - 40 * s); c.fill();
  c.fillStyle = "#ffe9a8";
  ell(c, x - 18 * s, y - 31 * s, 2.6 * s, 3.4 * s); c.fill();
  ell(c, x - 9 * s, y - 31 * s, 2.6 * s, 3.4 * s); c.fill();
  c.fillStyle = "#241a30";
  ell(c, x - 18 * s, y - 31 * s, 1.1 * s, 2.6 * s); c.fill();
  ell(c, x - 9 * s, y - 31 * s, 1.1 * s, 2.6 * s); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.2;
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++)
    line(c, x - 14 * s + d * 6 * s, y - 25 * s + i * 2.4 * s, x - 14 * s + d * 17 * s, y - 27 * s + i * 3.4 * s);
}

/* ---------- scene 1: Lantern Lane (night market) ---------- */
function drawLane(c, twin, t) {
  const D = (id) => twin; // every listed difference is live in the twin
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#141038"); g.addColorStop(0.45, "#2c1e5e");
  g.addColorStop(0.72, "#4a2560"); g.addColorStop(1, "#2a1838");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  stars(c, 101, 90, 250, t);
  // moon (difference: full -> crescent)
  glow(c, 516, 74, 78, "rgba(255,240,190,0.30)");
  c.fillStyle = "#f7ead0"; circ(c, 516, 74, 34); c.fill();
  c.fillStyle = "rgba(210,190,150,0.5)";
  circ(c, 504, 62, 6); c.fill(); circ(c, 528, 88, 4.5); c.fill(); circ(c, 512, 92, 3.4); c.fill();
  if (D("moon")) {
    c.fillStyle = "#1d1547"; circ(c, 534, 64, 30); c.fill();
  }
  // far rooftops
  c.fillStyle = "#1d1547";
  const roofs = [[-10, 238, 150], [120, 218, 130], [238, 244, 120], [348, 222, 140], [478, 240, 150]];
  for (const [x, y, w] of roofs) {
    c.fillRect(x, y, w, 150);
    tri(c, x - 8, y + 4, x + w / 2, y - 34, x + w + 8, y + 4); c.fill();
  }
  const rnd = mulberry32(55);
  for (let i = 0; i < 46; i++) { // tiny lit windows in the distance
    const x = rnd() * W, y = 236 + rnd() * 110;
    c.fillStyle = rnd() > 0.35 ? "rgba(255,205,110,0.85)" : "rgba(140,170,255,0.5)";
    c.fillRect(x, y, 5, 7);
  }
  // side buildings
  c.fillStyle = "#3a2450"; c.fillRect(0, 150, 128, 300);
  c.fillStyle = "#33204a"; c.fillRect(492, 168, 120, 282);
  c.fillStyle = "#241638";
  tri(c, -14, 156, 64, 104, 142, 156); c.fill();
  tri(c, 478, 174, 552, 124, 626, 174); c.fill();
  c.strokeStyle = "rgba(255,190,110,0.25)"; c.lineWidth = 2;
  line(c, -14, 156, 64, 104); line(c, 64, 104, 142, 156);
  // left building windows (one is a difference: lit -> dark)
  const win = (x, y, lit) => {
    c.fillStyle = "#1c1233"; rr(c, x - 3, y - 3, 38, 50, 4); c.fill();
    if (lit) { glow(c, x + 16, y + 22, 44, "rgba(255,190,90,0.35)"); c.fillStyle = "#ffcf7d"; }
    else c.fillStyle = "#2c2a52";
    rr(c, x, y, 32, 44, 3); c.fill();
    c.strokeStyle = "rgba(28,18,51,0.9)"; c.lineWidth = 3;
    line(c, x + 16, y, x + 16, y + 44); line(c, x, y + 22, x + 32, y + 22);
    if (lit) { c.fillStyle = "rgba(120,60,20,0.55)"; c.fillRect(x + 3, y + 3, 10, 38); c.fillRect(x + 19, y + 3, 10, 38); }
  };
  win(26, 196, true);
  win(68, 264, !D("window"));
  win(24, 330, true);
  win(528, 216, true);
  win(528, 300, false);
  // string lights across the lane
  const stringLights = (x1, y1, x2, y2, sag, n, seed) => {
    const r2 = mulberry32(seed);
    c.strokeStyle = "rgba(16,10,30,0.9)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke();
    const cols = ["#ffb84d", "#ff7a6b", "#7fe0c3", "#ffd98c", "#a8c8ff"];
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const x = lerp(lerp(x1, (x1 + x2) / 2, u), lerp((x1 + x2) / 2, x2, u), u);
      const y = lerp(lerp(y1, Math.max(y1, y2) + sag, u), lerp(Math.max(y1, y2) + sag, y2, u), u);
      const col = cols[Math.floor(r2() * cols.length)];
      glow(c, x, y + 7, 17, "rgba(255,190,90,0.28)");
      c.fillStyle = col; ell(c, x, y + 7, 4.6, 6); c.fill();
      c.fillStyle = "rgba(255,255,255,0.85)"; circ(c, x - 1.4, y + 4.6, 1.5); c.fill();
    }
  };
  stringLights(6, 128, 606, 108, 74, 15, 7);
  stringLights(0, 196, 612, 182, 58, 13, 21);
  // hanging lanterns (the big red one is a difference: red -> teal)
  lantern(c, 128, 150, 34, D("biglantern") ? "#2ec4b6" : "#e64533", D("biglantern") ? "#147d74" : "#8f1d10");
  lantern(c, 252, 118, 22, "#ffb84d", "#c96a12");
  lantern(c, 392, 132, 26, "#ff8fab", "#b03a5e");
  lantern(c, 468, 104, 18, "#ffd166", "#c98a12");
  lantern(c, 196, 196, 17, "#ff7a6b", "#a83226");
  lantern(c, 452, 200, 19, "#ffb84d", "#c96a12");
  // shop sign (difference: the character changes)
  glow(c, 306, 196, 62, "rgba(255,190,90,0.25)");
  c.fillStyle = "#5a2d16"; rr(c, 268, 158, 76, 76, 10); c.fill();
  c.fillStyle = "#f7e3b0"; rr(c, 274, 164, 64, 64, 7); c.fill();
  c.strokeStyle = "#b03a2e"; c.lineWidth = 3; rr(c, 279, 169, 54, 54, 5); c.stroke();
  c.fillStyle = "#a5281b";
  c.font = "700 44px 'Noto Serif CJK SC', 'Songti SC', serif";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(D("sign") ? "酒" : "茶", 306, 198);
  c.strokeStyle = "rgba(20,12,6,0.9)"; c.lineWidth = 3;
  line(c, 282, 158, 282, 128); line(c, 330, 158, 330, 128);
  // the lane vanishing between the stalls: archway glow + far crowd
  glow(c, 306, 356, 120, "rgba(255,180,90,0.30)");
  c.fillStyle = "#241638";
  c.beginPath();
  c.moveTo(252, 440); c.lineTo(252, 330); c.quadraticCurveTo(306, 282, 360, 330);
  c.lineTo(360, 440); c.lineTo(338, 440); c.lineTo(338, 344);
  c.quadraticCurveTo(306, 312, 274, 344); c.lineTo(274, 440); c.closePath(); c.fill();
  c.strokeStyle = "rgba(255,190,110,0.5)"; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(252, 440); c.lineTo(252, 330);
  c.quadraticCurveTo(306, 282, 360, 330); c.lineTo(360, 440); c.stroke();
  lantern(c, 306, 322, 15, "#e64533", "#8f1d10");
  const crowd = mulberry32(17);
  for (let i = 0; i < 9; i++) {
    const px = 282 + crowd() * 50, py = 408 + crowd() * 26, s = 0.34 + crowd() * 0.2;
    c.fillStyle = "rgba(24,14,44,0.85)";
    circ(c, px, py - 44 * s * 2, 9 * s * 2); c.fill();
    rr(c, px - 11 * s * 2, py - 38 * s * 2, 22 * s * 2, 40 * s * 2, 8); c.fill();
  }
  stringLights(120, 268, 492, 258, 44, 11, 37);
  // ground: cobbled lane with warm pools of light
  g = c.createLinearGradient(0, 430, 0, H);
  g.addColorStop(0, "#3d2a4a"); g.addColorStop(1, "#1e1430");
  c.fillStyle = g; c.fillRect(0, 430, W, H - 430);
  const r3 = mulberry32(9);
  for (let row = 0; row < 7; row++) {
    const y = 442 + row * 18, s = 0.7 + row * 0.14;
    for (let x = -10; x < W + 20; x += 44 * s) {
      c.fillStyle = `rgba(${120 + r3() * 60},${90 + r3() * 40},${140 + r3() * 50},0.20)`;
      ell(c, x + (row % 2) * 20 + r3() * 8, y, 20 * s, 7.5 * s); c.fill();
    }
  }
  glow(c, 180, 500, 150, "rgba(255,170,70,0.16)");
  glow(c, 450, 505, 150, "rgba(255,140,90,0.14)");
  // market stalls
  const stall = (x, y, w, stripe, goods) => {
    c.fillStyle = "#4a2c18"; c.fillRect(x, y + 58, w, 66);
    c.strokeStyle = "rgba(20,10,4,0.55)"; c.lineWidth = 2;
    for (let px = x + 21; px < x + w; px += 21) line(c, px, y + 62, px, y + 122);
    c.fillStyle = "rgba(255,214,140,0.16)"; c.fillRect(x, y + 58, w, 7);
    // menu board + hanging price tags on the stall front
    c.fillStyle = "#f7e3b0"; rr(c, x + w / 2 - 30, y + 76, 60, 34, 4); c.fill();
    c.strokeStyle = "#8a5a2e"; c.lineWidth = 2.4; rr(c, x + w / 2 - 30, y + 76, 60, 34, 4); c.stroke();
    c.fillStyle = "#a5281b"; c.font = "700 19px 'Noto Serif CJK SC', serif";
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(x < 300 ? "夜市" : "小吃", x + w / 2, y + 94);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ["#ff7a6b", "#ffd166", "#7fe0c3", "#a8c8ff"][i];
      rr(c, x + 12 + i * 13, y + 70, 9, 15, 2); c.fill();
      rr(c, x + w - 21 - i * 13, y + 70, 9, 15, 2); c.fill();
    }
    c.fillStyle = "#5d3a20"; c.fillRect(x - 4, y + 52, w + 8, 10);
    for (let i = 0; i < 8; i++) { // goods heaped on the counter
      c.fillStyle = goods[i % goods.length];
      circ(c, x + 14 + i * (w - 24) / 7, y + 44 - (i % 2) * 7, 9.5); c.fill();
      circ(c, x + 20 + i * (w - 24) / 7, y + 50, 7.5); c.fill();
      c.fillStyle = "rgba(255,255,255,0.4)"; circ(c, x + 11 + i * (w - 24) / 7, y + 40 - (i % 2) * 7, 2.8); c.fill();
    }
    // striped awning with scalloped edge
    const aw = w + 26, ax = x - 13;
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? "#f7ead0" : stripe;
      const sx = ax + (aw / 9) * i;
      c.beginPath();
      c.moveTo(sx, y + 34); c.lineTo(sx + aw / 9 * 0.32, y - 12);
      c.lineTo(sx + aw / 9 * 1.32, y - 12); c.lineTo(sx + aw / 9, y + 34);
      c.closePath(); c.fill();
      c.beginPath(); c.arc(sx + aw / 18, y + 34, aw / 18, 0, Math.PI); c.fill();
    }
    c.strokeStyle = "rgba(40,20,8,0.8)"; c.lineWidth = 4;
    line(c, x + 4, y + 30, x + 4, y + 124); line(c, x + w - 4, y + 30, x + w - 4, y + 124);
    glow(c, x + w / 2, y + 44, w * 0.62, "rgba(255,190,90,0.20)");
  };
  stall(120, 330, 168, "#c0392b", ["#ffb84d", "#ff7a6b", "#ffe9a8", "#7fe0c3"]);
  stall(356, 330, 168, D("awning") ? "#2e6fb7" : "#c0392b", ["#a8e063", "#ffd166", "#ff8fab", "#f7ead0"]);
  // steam over the left stall's pots
  c.strokeStyle = "rgba(255,246,230,0.55)"; c.lineWidth = 3.4; c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const x = 168 + i * 34, ph = Math.sin(t * 0.002 + i * 2.1) * 5;
    c.beginPath(); c.moveTo(x, 368);
    c.bezierCurveTo(x - 8 + ph, 348, x + 9 - ph, 336, x + ph, 316); c.stroke();
  }
  c.fillStyle = "#2c2c38";
  ell(c, 168, 374, 24, 9); c.fill(); ell(c, 202, 374, 24, 9); c.fill(); ell(c, 236, 374, 24, 9); c.fill();
  c.fillStyle = "#45455a";
  ell(c, 168, 371, 24, 8); c.fill(); ell(c, 202, 371, 24, 8); c.fill(); ell(c, 236, 371, 24, 8); c.fill();
  // crate stack (difference: top crate gone in the twin)
  crate(c, 34, 500, 1.15, "#8a5a2e");
  crate(c, 92, 500, 1.15, "#7a4e26");
  if (!D("crates")) crate(c, 62, 462, 1.15, "#96662f");
  crate(c, 528, 502, 1.1, "#8a5a2e");
  // balloons by the right stall (difference: the pink one is gone)
  const balloon = (x, y, col) => {
    c.strokeStyle = "rgba(240,230,210,0.8)"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(556, 452);
    c.quadraticCurveTo(x + 8, (y + 452) / 2, x, y + 26); c.stroke();
    const bg = c.createRadialGradient(x - 7, y - 9, 3, x, y, 26);
    bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.35, col); bg.addColorStop(1, col);
    c.fillStyle = bg; ell(c, x, y, 19, 24); c.fill();
    tri(c, x - 4, y + 23, x + 4, y + 23, x, y + 30); c.fillStyle = col; c.fill();
  };
  balloon(528, 378, "#ffd166");
  balloon(566, 362, "#7fe0c3");
  if (!D("balloon")) balloon(548, 338, "#ff8fab");
  c.fillStyle = "#5d3a20"; rr(c, 542, 448, 28, 34, 4); c.fill();
  // people in the lane
  person(c, 322, 522, 1.06, "#2e6fb7", "#f2c49b", "#e64533");
  person(c, 238, 536, 0.92, "#7d4fa3", "#e8b08a", "#ffd166");
  person(c, 424, 530, 0.98, "#2a9d8f", "#f2c49b", "#264653");
  // the lane cat by the right stall (difference: absent in the twin)
  glow(c, 500, 478, 52, "rgba(255,190,90,0.20)");
  if (!D("cat")) cat(c, 500, 504, 1.12, "#7a6aa8");
  else crate(c, 476, 470, 1.1, "#7a4e26");
  // hanging price tags / bunting under the sign
  const r4 = mulberry32(31);
  for (let i = 0; i < 7; i++) {
    const x = 258 + i * 16, y = 252 + Math.sin(i * 0.9) * 4;
    c.fillStyle = ["#ff7a6b", "#ffd166", "#7fe0c3", "#a8c8ff"][i % 4];
    tri(c, x, y, x + 13, y, x + 6.5, y + 15 + r4() * 4); c.fill();
  }
  // vignette
  g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.85);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(5,2,18,0.42)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* ---------- scene 2: Harbor Dawn ---------- */
function drawHarbor(c, twin, t) {
  const D = () => twin;
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#7fb2e0"); g.addColorStop(0.34, "#f6c98b");
  g.addColorStop(0.55, "#ffb27d"); g.addColorStop(0.58, "#2e7fa8"); g.addColorStop(1, "#155e82");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // rising sun (difference: rays gone in the twin)
  glow(c, 306, 318, 190, "rgba(255,190,90,0.5)");
  if (!D("sunrays")) {
    c.strokeStyle = "rgba(255,214,120,0.75)"; c.lineWidth = 5; c.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      line(c, 306 + Math.cos(a) * 62, 318 + Math.sin(a) * 62,
              306 + Math.cos(a) * 88, 318 + Math.sin(a) * 88);
    }
  }
  g = c.createRadialGradient(306, 306, 6, 306, 318, 56);
  g.addColorStop(0, "#fff6d8"); g.addColorStop(0.7, "#ffd166"); g.addColorStop(1, "#ff9d4d");
  c.fillStyle = g; circ(c, 306, 318, 54); c.fill();
  // clouds
  const cloud = (x, y, s, col) => {
    c.fillStyle = col;
    ell(c, x, y, 52 * s, 17 * s); c.fill();
    ell(c, x - 30 * s, y + 6 * s, 34 * s, 13 * s); c.fill();
    ell(c, x + 34 * s, y + 5 * s, 38 * s, 14 * s); c.fill();
    ell(c, x + 4 * s, y - 12 * s, 34 * s, 16 * s); c.fill();
  };
  cloud(120, 84, 1, "rgba(255,240,225,0.92)");
  cloud(452, 62, 0.8, "rgba(255,235,220,0.88)");
  cloud(548, 138, 0.66, "rgba(255,225,205,0.85)");
  cloud(196, 168, 0.6, "rgba(255,230,210,0.8)");
  // gulls (difference: one gull missing in the twin)
  const gull = (x, y, s, flap) => {
    c.strokeStyle = "#33506b"; c.lineWidth = 3 * s; c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - 16 * s, y - flap * s);
    c.quadraticCurveTo(x - 6 * s, y + 4 * s, x, y);
    c.quadraticCurveTo(x + 6 * s, y + 4 * s, x + 16 * s, y - flap * s);
    c.stroke();
  };
  const fl = Math.sin(t * 0.004) * 3;
  gull(150, 150, 1, 6 + fl); gull(206, 122, 0.8, 4 - fl); gull(418, 128, 0.9, 5 + fl);
  if (!D("gull")) gull(478, 168, 1.05, 7 - fl);
  gull(96, 196, 0.7, 4 + fl);
  // headland + lighthouse (difference: stripe colour)
  c.fillStyle = "#4a6b57";
  c.beginPath(); c.moveTo(0, 330); c.quadraticCurveTo(70, 252, 168, 300);
  c.quadraticCurveTo(212, 322, 226, 336); c.lineTo(0, 336); c.closePath(); c.fill();
  c.fillStyle = "#3c5a48";
  c.beginPath(); c.moveTo(0, 336); c.quadraticCurveTo(90, 292, 226, 336); c.closePath(); c.fill();
  const lx = 118, ly = 300;
  c.fillStyle = "#f4f1e6";
  c.beginPath(); c.moveTo(lx - 21, ly); c.lineTo(lx - 14, ly - 118); c.lineTo(lx + 14, ly - 118); c.lineTo(lx + 21, ly); c.closePath(); c.fill();
  c.fillStyle = D("lighthouse") ? "#2e6fb7" : "#d64541";
  for (const [yy, hh] of [[ly - 96, 24], [ly - 52, 24], [ly - 14, 14]]) {
    const f1 = (ly - yy) / 118, f2 = (ly - yy - hh) / 118;
    c.beginPath();
    c.moveTo(lx - lerp(21, 14, f1), yy); c.lineTo(lx + lerp(21, 14, f1), yy);
    c.lineTo(lx + lerp(21, 14, f2), yy - hh); c.lineTo(lx - lerp(21, 14, f2), yy - hh);
    c.closePath(); c.fill();
  }
  c.fillStyle = "#2c3e50"; rr(c, lx - 19, ly - 128, 38, 10, 3); c.fill();
  glow(c, lx, ly - 140, 40, "rgba(255,230,150,0.55)");
  c.fillStyle = "#ffe9a8"; rr(c, lx - 11, ly - 152, 22, 24, 3); c.fill();
  c.strokeStyle = "#2c3e50"; c.lineWidth = 3; rr(c, lx - 11, ly - 152, 22, 24, 3); c.stroke();
  c.fillStyle = "#2c3e50"; tri(c, lx - 16, ly - 152, lx, ly - 172, lx + 16, ly - 152); c.fill();
  c.fillStyle = "#5a3a22"; rr(c, lx - 7, ly - 30, 14, 30, 6); c.fill();
  // sea sparkle + sun path
  const rnd = mulberry32(77);
  for (let i = 0; i < 130; i++) {
    const x = rnd() * W, y = 344 + rnd() * 190;
    const near = 1 - Math.min(1, Math.abs(x - 306) / 190);
    c.fillStyle = `rgba(255,${205 + rnd() * 40},${130 + rnd() * 60},${0.16 + near * 0.55 * rnd()})`;
    ell(c, x, y, 7 + rnd() * 20 * (0.4 + near), 2.1); c.fill();
  }
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 2.4; c.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const y = 356 + i * 12.5, off = Math.sin(t * 0.0012 + i * 1.9) * 9;
    for (let x = 8; x < W; x += 74) {
      c.beginPath(); c.moveTo(x + off, y);
      c.quadraticCurveTo(x + 17 + off, y - 4.5, x + 34 + off, y); c.stroke();
    }
  }
  // fishing boats (difference: the near sail's colour)
  const boat = (x, y, s, hull, sail) => {
    c.fillStyle = "rgba(10,50,80,0.35)"; ell(c, x, y + 16 * s, 62 * s, 7 * s); c.fill();
    c.strokeStyle = "#5a3a22"; c.lineWidth = 4.4 * s; c.lineCap = "round";
    line(c, x, y - 4 * s, x, y - 104 * s);
    c.fillStyle = sail;
    c.beginPath(); c.moveTo(x + 4 * s, y - 100 * s);
    c.quadraticCurveTo(x + 46 * s, y - 58 * s, x + 40 * s, y - 12 * s);
    c.lineTo(x + 4 * s, y - 12 * s); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.88)";
    c.beginPath(); c.moveTo(x - 4 * s, y - 92 * s);
    c.quadraticCurveTo(x - 34 * s, y - 56 * s, x - 30 * s, y - 12 * s);
    c.lineTo(x - 4 * s, y - 12 * s); c.closePath(); c.fill();
    c.fillStyle = hull;
    c.beginPath();
    c.moveTo(x - 56 * s, y - 8 * s); c.lineTo(x + 56 * s, y - 8 * s);
    c.quadraticCurveTo(x + 44 * s, y + 16 * s, x + 20 * s, y + 18 * s);
    c.lineTo(x - 24 * s, y + 18 * s); c.quadraticCurveTo(x - 48 * s, y + 14 * s, x - 56 * s, y - 8 * s);
    c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(x - 56 * s, y - 12 * s, 112 * s, 5 * s);
    c.fillStyle = "#f2c49b"; circ(c, x - 18 * s, y - 22 * s, 7.5 * s); c.fill();
    c.fillStyle = "#e8b13c"; ell(c, x - 18 * s, y - 27 * s, 11 * s, 3.6 * s); c.fill();
    c.fillStyle = "#33506b"; rr(c, x - 25 * s, y - 16 * s, 14 * s, 12 * s, 3); c.fill();
  };
  boat(452, 428, 1.06, "#b03a2e", D("sail") ? "#2a9d8f" : "#f6e3b8");
  // mast pennant (difference: its colour)
  c.fillStyle = D("flag") ? "#7d4fa3" : "#d64541";
  c.beginPath();
  c.moveTo(452, 316); c.quadraticCurveTo(474, 310 + Math.sin(t * 0.006) * 3, 488, 320);
  c.quadraticCurveTo(472, 326, 452, 330); c.closePath(); c.fill();
  boat(196, 392, 0.72, "#2e6fb7", "#ffffff");
  boat(540, 366, 0.5, "#7d4fa3", "#ffe9a8");
  // buoy (difference: red -> green)
  const bx = 322, by = 486 + Math.sin(t * 0.0022) * 3;
  c.fillStyle = "rgba(10,50,80,0.4)"; ell(c, bx, by + 20, 30, 5.5); c.fill();
  c.fillStyle = D("buoy") ? "#27ae60" : "#d64541";
  tri(c, bx - 17, by + 16, bx, by - 26, bx + 17, by + 16); c.fill();
  c.fillStyle = "#f4f1e6"; c.fillRect(bx - 11, by - 2, 22, 8);
  glow(c, bx, by - 30, 20, "rgba(255,220,130,0.6)");
  c.fillStyle = "#ffd166"; circ(c, bx, by - 30, 5); c.fill();
  // dock in the foreground
  c.fillStyle = "#6b4423"; c.fillRect(0, 516, W, 50);
  c.fillStyle = "#7d5229";
  for (let x = 0; x < W; x += 62) c.fillRect(x + 2, 518, 58, 46);
  c.strokeStyle = "rgba(46,28,12,0.7)"; c.lineWidth = 2;
  for (let x = 0; x <= W; x += 62) line(c, x, 516, x, 566);
  line(c, 0, 534, W, 534);
  for (const px of [70, 300, 540]) { c.fillStyle = "#4a2c18"; rr(c, px, 492, 13, 34, 4); c.fill(); }
  // crates, barrels, coiled rope, fish sign (difference: sign fish flipped colour)
  crate(c, 26, 476, 1.05, "#96662f"); crate(c, 76, 476, 1.05, "#8a5a2e");
  const barrel = (x, y) => {
    c.fillStyle = "#7a4e26"; rr(c, x, y, 36, 44, 9); c.fill();
    c.strokeStyle = "#3c3c48"; c.lineWidth = 3.4;
    line(c, x + 1, y + 10, x + 35, y + 10); line(c, x + 1, y + 34, x + 35, y + 34);
    c.strokeStyle = "rgba(60,35,10,0.6)"; c.lineWidth = 1.8;
    line(c, x + 12, y + 2, x + 12, y + 42); line(c, x + 24, y + 2, x + 24, y + 42);
  };
  if (!D("barrel")) barrel(486, 472); // difference: this barrel is gone in the twin
  barrel(526, 472);
  c.strokeStyle = "#c9a86a"; c.lineWidth = 5;
  for (const r of [17, 12, 7]) { c.beginPath(); c.ellipse(196, 510, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = "#4a2c18"; c.fillRect(390, 448, 7, 70);
  c.fillStyle = "#f7e3b0"; rr(c, 356, 404, 76, 48, 7); c.fill();
  c.strokeStyle = "#8a5a2e"; c.lineWidth = 3; rr(c, 356, 404, 76, 48, 7); c.stroke();
  c.fillStyle = D("fishsign") ? "#d64541" : "#2e7fa8";
  ell(c, 388, 428, 21, 10.5); c.fill();
  tri(c, 406, 428, 420, 417, 420, 439); c.fill();
  c.fillStyle = "#fff"; circ(c, 378, 425, 3.4); c.fill();
  c.fillStyle = "#1c2b3a"; circ(c, 378, 425, 1.8); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 2;
  c.beginPath(); c.arc(390, 428, 8, -1.1, 1.1); c.stroke();
  // harbour cat watching the boats (same in both)
  cat(c, 140, 516, 0.82, "#5a4632");
  g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.88);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(20,30,60,0.30)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* ---------- scene 3: Forest Cabin ---------- */
function drawCabin(c, twin, t) {
  const D = () => twin;
  let g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0e2a3a"); g.addColorStop(0.5, "#17404a"); g.addColorStop(1, "#0d2b26");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  stars(c, 303, 110, 300, t, "#eafff2");
  // crescent moon (difference: an extra star sits in its crook in the twin)
  glow(c, 92, 78, 70, "rgba(220,255,235,0.28)");
  c.fillStyle = "#f2f7e2"; circ(c, 92, 78, 30); c.fill();
  c.fillStyle = "#12333f"; circ(c, 108, 68, 26); c.fill();
  if (D("moonstar")) {
    c.fillStyle = "#ffe9a8";
    const sx = 104, sy = 86;
    tri(c, sx, sy - 11, sx + 3, sy - 3, sx - 3, sy - 3); c.fill();
    tri(c, sx, sy + 11, sx + 3, sy + 3, sx - 3, sy + 3); c.fill();
    tri(c, sx - 11, sy, sx - 3, sy + 3, sx - 3, sy - 3); c.fill();
    tri(c, sx + 11, sy, sx + 3, sy + 3, sx + 3, sy - 3); c.fill();
    circ(c, sx, sy, 3.4); c.fill();
  }
  // layered pine ridges
  const pine = (x, y, s, col) => {
    c.fillStyle = "#3a2818"; c.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s);
    c.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      const wdt = (46 - i * 11) * s, yy = y - 14 * s - i * 30 * s;
      tri(c, x - wdt / 2, yy, x, yy - 44 * s, x + wdt / 2, yy); c.fill();
    }
  };
  const ridge = (baseY, col, seed, smin, smax) => {
    const rnd = mulberry32(seed);
    c.fillStyle = col; c.fillRect(0, baseY, W, H - baseY);
    for (let x = -16; x < W + 20; x += 34 + rnd() * 26)
      pine(x, baseY + 8 + rnd() * 16, smin + rnd() * (smax - smin), col);
  };
  ridge(300, "#1a453c", 41, 0.8, 1.25);
  ridge(368, "#12362e", 43, 1.0, 1.55);
  // clearing
  g = c.createLinearGradient(0, 428, 0, H);
  g.addColorStop(0, "#1d4a38"); g.addColorStop(1, "#0f2e22");
  c.fillStyle = g; c.fillRect(0, 428, W, H - 428);
  const rnd = mulberry32(61);
  for (let i = 0; i < 240; i++) { // grass flecks
    const x = rnd() * W, y = 436 + rnd() * 124;
    c.strokeStyle = `rgba(${90 + rnd() * 80},${190 + rnd() * 50},${110 + rnd() * 40},0.5)`;
    c.lineWidth = 1.8;
    line(c, x, y, x + (rnd() - 0.5) * 5, y - 6 - rnd() * 7);
  }
  // stone path to the door
  for (let i = 0; i < 6; i++) {
    const y = 486 + i * 14, s = 0.62 + i * 0.13;
    c.fillStyle = i % 2 ? "#8b93a0" : "#79828f";
    ell(c, 306 + Math.sin(i * 1.6) * 13, y, 30 * s, 8.5 * s); c.fill();
    c.fillStyle = "rgba(255,255,255,0.22)";
    ell(c, 298 + Math.sin(i * 1.6) * 13, y - 2.5, 16 * s, 4 * s); c.fill();
  }
  // the cabin
  const cx = 196, cy = 300, cw = 220, ch = 168;
  glow(c, cx + cw / 2, cy + 84, 210, "rgba(255,190,90,0.16)");
  c.fillStyle = "rgba(0,0,0,0.35)"; ell(c, cx + cw / 2, cy + ch + 8, cw * 0.62, 14); c.fill();
  for (let i = 0; i < 7; i++) { // log walls
    c.fillStyle = i % 2 ? "#6e4525" : "#7d5229";
    rr(c, cx, cy + i * 24, cw, 23, 9); c.fill();
    c.fillStyle = "rgba(255,220,170,0.13)"; rr(c, cx + 4, cy + i * 24 + 3, cw - 8, 6, 3); c.fill();
    c.fillStyle = "#96662f";
    circ(c, cx + 2, cy + i * 24 + 11.5, 10); c.fill();
    circ(c, cx + cw - 2, cy + i * 24 + 11.5, 10); c.fill();
    c.strokeStyle = "rgba(60,35,10,0.6)"; c.lineWidth = 1.6;
    circ(c, cx + 2, cy + i * 24 + 11.5, 5.5); c.stroke();
    circ(c, cx + cw - 2, cy + i * 24 + 11.5, 5.5); c.stroke();
  }
  // roof with shingles
  c.fillStyle = "#4a2c3a";
  tri(c, cx - 34, cy + 8, cx + cw / 2, cy - 96, cx + cw + 34, cy + 8); c.fill();
  c.save();
  tri(c, cx - 34, cy + 8, cx + cw / 2, cy - 96, cx + cw + 34, cy + 8); c.clip();
  for (let row = 0; row < 6; row++) {
    c.fillStyle = row % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.16)";
    c.fillRect(cx - 40, cy - 92 + row * 17, cw + 80, 9);
    for (let x = cx - 30 + (row % 2) * 17; x < cx + cw + 34; x += 34) {
      c.strokeStyle = "rgba(0,0,0,0.30)"; c.lineWidth = 2;
      line(c, x, cy - 92 + row * 17, x, cy - 75 + row * 17);
    }
  }
  c.restore();
  c.strokeStyle = "#2e1a24"; c.lineWidth = 5; c.lineCap = "round";
  line(c, cx - 34, cy + 8, cx + cw / 2, cy - 96);
  line(c, cx + cw / 2, cy - 96, cx + cw + 34, cy + 8);
  // chimney + smoke rings (difference: one ring fewer in the twin)
  c.fillStyle = "#7a4a3a"; rr(c, cx + cw - 58, cy - 96, 30, 58, 3); c.fill();
  c.fillStyle = "#8f5a46"; rr(c, cx + cw - 62, cy - 102, 38, 12, 3); c.fill();
  c.strokeStyle = "rgba(0,0,0,0.28)"; c.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) line(c, cx + cw - 58, cy - 82 + i * 13, cx + cw - 28, cy - 82 + i * 13);
  const rings = D("smoke") ? 2 : 3;
  for (let i = 0; i < rings; i++) {
    const yy = cy - 122 - i * 30 - Math.sin(t * 0.0016 + i) * 3;
    const xx = cx + cw - 43 + i * 15 + Math.sin(t * 0.0011 + i * 2) * 4;
    c.strokeStyle = `rgba(240,248,244,${0.75 - i * 0.18})`; c.lineWidth = 4.4 - i * 0.7;
    c.beginPath(); c.ellipse(xx, yy, 11 + i * 6, 7.5 + i * 4, -0.24, 0, Math.PI * 2); c.stroke();
  }
  // round attic window
  glow(c, cx + cw / 2, cy - 34, 40, "rgba(255,205,110,0.4)");
  c.fillStyle = "#ffcf7d"; circ(c, cx + cw / 2, cy - 34, 17); c.fill();
  c.strokeStyle = "#3a2412"; c.lineWidth = 4; circ(c, cx + cw / 2, cy - 34, 17); c.stroke();
  c.lineWidth = 3;
  line(c, cx + cw / 2 - 17, cy - 34, cx + cw / 2 + 17, cy - 34);
  line(c, cx + cw / 2, cy - 51, cx + cw / 2, cy - 17);
  // door (difference: door colour) + wreath
  c.fillStyle = "#3a2412"; rr(c, cx + 88, cy + 66, 48, 102, 20); c.fill();
  c.fillStyle = D("door") ? "#7d3fa3" : "#2a7f6f";
  rr(c, cx + 92, cy + 70, 40, 98, 17); c.fill();
  c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 2;
  line(c, cx + 105, cy + 76, cx + 105, cy + 162);
  line(c, cx + 119, cy + 76, cx + 119, cy + 162);
  c.strokeStyle = "#2e7d46"; c.lineWidth = 6;
  circ(c, cx + 112, cy + 102, 13); c.stroke();
  c.fillStyle = "#d64541";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    circ(c, cx + 112 + Math.cos(a) * 13, cy + 102 + Math.sin(a) * 13, 3.2); c.fill();
  }
  c.fillStyle = "#ffd166"; circ(c, cx + 126, cy + 122, 4.4); c.fill();
  // windows with curtains (difference: left window dark in the twin)
  const cwin = (x, y, lit) => {
    c.fillStyle = "#3a2412"; rr(c, x - 4, y - 4, 54, 62, 6); c.fill();
    if (lit) glow(c, x + 23, y + 27, 52, "rgba(255,195,95,0.42)");
    c.fillStyle = lit ? "#ffd98c" : "#22384a"; rr(c, x, y, 46, 54, 4); c.fill();
    if (lit) {
      c.fillStyle = "rgba(176,58,94,0.85)";
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 15, y); c.quadraticCurveTo(x + 8, y + 27, x + 13, y + 54); c.lineTo(x, y + 54); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x + 46, y); c.lineTo(x + 31, y); c.quadraticCurveTo(x + 38, y + 27, x + 33, y + 54); c.lineTo(x + 46, y + 54); c.closePath(); c.fill();
    }
    c.strokeStyle = "#3a2412"; c.lineWidth = 3.4;
    line(c, x + 23, y, x + 23, y + 54); line(c, x, y + 27, x + 46, y + 27);
    c.fillStyle = "#5d3a20"; rr(c, x - 6, y + 56, 58, 8, 3); c.fill();
    for (let i = 0; i < 5; i++) { // flower box
      c.fillStyle = ["#ff8fab", "#ffd166", "#ff7a6b"][i % 3];
      circ(c, x + 2 + i * 11, y + 53, 4.6); c.fill();
      c.fillStyle = "#2e7d46"; ell(c, x + 6 + i * 11, y + 56, 4.6, 2.6, 0.5); c.fill();
    }
  };
  cwin(cx + 22, cy + 74, !D("cabinwindow"));
  cwin(cx + cw - 68, cy + 74, true);
  // firewood stack
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - (row === 2 ? 1 : 0); i++) {
    const x = cx + cw + 22 + i * 21 + row * 9, y = cy + 150 - row * 19;
    c.fillStyle = "#8a5a2e"; circ(c, x, y, 10); c.fill();
    c.strokeStyle = "#5d3a1a"; c.lineWidth = 2; circ(c, x, y, 6); c.stroke();
    circ(c, x, y, 2.6); c.stroke();
  }
  // fence (difference: a missing plank in the twin)
  const fence = (x0, x1, y, gapAt) => {
    c.fillStyle = "#5d4630";
    c.fillRect(x0, y + 14, x1 - x0, 6); c.fillRect(x0, y + 34, x1 - x0, 6);
    for (let x = x0; x < x1; x += 26) {
      if (gapAt !== null && Math.abs(x - gapAt) < 13) continue;
      c.fillStyle = "#6e543a";
      c.beginPath();
      c.moveTo(x, y + 52); c.lineTo(x, y + 8); c.lineTo(x + 7, y); c.lineTo(x + 14, y + 8); c.lineTo(x + 14, y + 52);
      c.closePath(); c.fill();
    }
  };
  fence(14, 182, 452, D("fence") ? 96 : null);
  fence(438, 602, 452, null);
  // owl on a branch (difference: asleep — eyes shut — in the twin)
  c.strokeStyle = "#3a2818"; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(430, 150); c.quadraticCurveTo(510, 168, 612, 138); c.stroke();
  pine(588, 300, 1.9, "#0f2e26");
  const ox = 512, oy = 128;
  c.fillStyle = "#8a6742"; ell(c, ox, oy, 21, 26); c.fill();
  c.fillStyle = "#c9a86a"; ell(c, ox, oy + 9, 14, 17); c.fill();
  c.fillStyle = "#8a6742";
  tri(c, ox - 19, oy - 18, ox - 15, oy - 33, ox - 6, oy - 21); c.fill();
  tri(c, ox + 19, oy - 18, ox + 15, oy - 33, ox + 6, oy - 21); c.fill();
  c.fillStyle = "#e8dcc0";
  circ(c, ox - 9, oy - 12, 8.6); c.fill(); circ(c, ox + 9, oy - 12, 8.6); c.fill();
  if (D("owl")) {
    c.strokeStyle = "#3a2818"; c.lineWidth = 2.6;
    c.beginPath(); c.arc(ox - 9, oy - 14, 5, 0.25, Math.PI - 0.25); c.stroke();
    c.beginPath(); c.arc(ox + 9, oy - 14, 5, 0.25, Math.PI - 0.25); c.stroke();
  } else {
    c.fillStyle = "#ffb84d"; circ(c, ox - 9, oy - 12, 5.6); c.fill(); circ(c, ox + 9, oy - 12, 5.6); c.fill();
    c.fillStyle = "#1c1410"; circ(c, ox - 9, oy - 12, 2.9); c.fill(); circ(c, ox + 9, oy - 12, 2.9); c.fill();
    c.fillStyle = "#fff"; circ(c, ox - 10.4, oy - 13.6, 1.2); c.fill(); circ(c, ox + 7.6, oy - 13.6, 1.2); c.fill();
  }
  c.fillStyle = "#e8a13c"; tri(c, ox - 4.6, oy - 3, ox + 4.6, oy - 3, ox, oy + 3.4); c.fill();
  c.strokeStyle = "#6e4e2e"; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(ox - 8 + (i % 2) * 16, oy + 4 + Math.floor(i / 2) * 11, 5.4, 0.3, Math.PI - 0.3); c.stroke(); }
  c.strokeStyle = "#e8a13c"; c.lineWidth = 3.2;
  line(c, ox - 8, oy + 25, ox - 8, oy + 31); line(c, ox + 8, oy + 25, ox + 8, oy + 31);
  // mushrooms (difference: the small one is gone in the twin)
  const shroom = (x, y, s) => {
    c.fillStyle = "#f2e6ce"; rr(c, x - 5 * s, y - 15 * s, 10 * s, 16 * s, 4 * s); c.fill();
    c.fillStyle = "#d64541";
    c.beginPath(); c.arc(x, y - 13 * s, 17 * s, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = "#fff3e0";
    circ(c, x - 8 * s, y - 20 * s, 3.2 * s); c.fill();
    circ(c, x + 4 * s, y - 25 * s, 2.6 * s); c.fill();
    circ(c, x + 10 * s, y - 17 * s, 2.2 * s); c.fill();
  };
  shroom(92, 536, 1.15);
  if (!D("mushroom")) shroom(132, 544, 0.72);
  shroom(540, 540, 0.95);
  // deer at the treeline (difference: spots gone in the twin)
  const dx = 112, dy = 448;
  c.fillStyle = "rgba(0,0,0,0.3)"; ell(c, dx, dy + 4, 44, 6.5); c.fill();
  c.strokeStyle = "#9a6a44"; c.lineWidth = 7; c.lineCap = "round";
  line(c, dx - 26, dy - 34, dx - 28, dy); line(c, dx - 14, dy - 34, dx - 12, dy);
  line(c, dx + 22, dy - 34, dx + 24, dy); line(c, dx + 33, dy - 34, dx + 36, dy);
  c.fillStyle = "#a8744c"; ell(c, dx, dy - 46, 42, 21); c.fill();
  c.beginPath(); c.moveTo(dx + 30, dy - 56); c.quadraticCurveTo(dx + 48, dy - 84, dx + 56, dy - 92);
  c.lineTo(dx + 68, dy - 84); c.quadraticCurveTo(dx + 54, dy - 66, dx + 44, dy - 44); c.closePath(); c.fill();
  ell(c, dx + 66, dy - 90, 14, 10, 0.4); c.fill();
  c.fillStyle = "#c9a86a"; ell(c, dx + 76, dy - 84, 7, 5.4, 0.4); c.fill();
  c.fillStyle = "#241a12"; circ(c, dx + 81, dy - 87, 3); c.fill();
  circ(c, dx + 62, dy - 94, 3.2); c.fill();
  c.fillStyle = "#a8744c"; ell(c, dx + 50, dy - 102, 10, 4.6, -0.7); c.fill();
  c.strokeStyle = "#e8dcc0"; c.lineWidth = 3.4;
  for (const sgn of [-1, 1]) {
    c.beginPath(); c.moveTo(dx + 58 + sgn * 3, dy - 100);
    c.quadraticCurveTo(dx + 52 + sgn * 10, dy - 122, dx + 58 + sgn * 16, dy - 134); c.stroke();
    line(c, dx + 54 + sgn * 8, dy - 118, dx + 46 + sgn * 8, dy - 128);
    line(c, dx + 57 + sgn * 13, dy - 128, dx + 60 + sgn * 20, dy - 140);
  }
  if (!D("deer")) {
    c.fillStyle = "rgba(255,246,230,0.85)";
    for (const [sx, sy, sr] of [[-26, -56, 4], [-8, -44, 3.4], [10, -58, 4.2], [22, -42, 3], [-18, -38, 2.8], [2, -50, 2.6]])
      { circ(c, dx + sx, dy + sy, sr); c.fill(); }
  }
  c.fillStyle = "#f2e6ce"; ell(c, dx - 42, dy - 52, 8, 11, 0.5); c.fill();
  // fireflies (difference: a bright one by the door only in the twin)
  const fr = mulberry32(97);
  for (let i = 0; i < 26; i++) {
    const x = fr() * W, y = 330 + fr() * 210;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0016 + i * 2.3));
    c.globalAlpha = a;
    glow(c, x, y, 11, "rgba(220,255,150,0.5)");
    c.fillStyle = "#eaff9a"; circ(c, x, y, 2.1); c.fill();
  }
  c.globalAlpha = 1;
  if (D("firefly")) {
    glow(c, 356, 392, 26, "rgba(220,255,150,0.75)");
    c.fillStyle = "#f4ffb0"; circ(c, 356, 392, 4.2); c.fill();
  }
  // foreground pines framing the shot
  pine(26, 566, 2.3, "#0a241e");
  pine(596, 572, 2.5, "#0a241e");
  g = c.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, H * 0.86);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(2,14,12,0.45)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* ---------- levels & differences ---------- */
const LEVELS = [
  {
    name: "Lantern Lane", sub: "the night market", draw: drawLane, time: 150,
    diffs: [
      { id: "moon", x: 516, y: 74, r: 44, label: "The moon lost a bite" },
      { id: "biglantern", x: 128, y: 150, r: 46, label: "Big lantern turned teal" },
      { id: "sign", x: 306, y: 196, r: 48, label: "Tea shop became a wine shop" },
      { id: "window", x: 84, y: 286, r: 38, label: "A window went dark" },
      { id: "awning", x: 440, y: 332, r: 54, label: "Awning stripes turned blue" },
      { id: "balloon", x: 548, y: 338, r: 42, label: "The pink balloon floated away" },
      { id: "crates", x: 88, y: 482, r: 50, label: "Top crate is missing" },
      { id: "cat", x: 500, y: 472, r: 46, label: "The lane cat slipped off" },
    ],
  },
  {
    name: "Harbor Dawn", sub: "first light on the water", draw: drawHarbor, time: 150,
    diffs: [
      { id: "sunrays", x: 306, y: 318, r: 66, label: "The sun lost its rays" },
      { id: "gull", x: 478, y: 168, r: 36, label: "One gull flew off" },
      { id: "lighthouse", x: 118, y: 222, r: 54, label: "Lighthouse stripes turned blue" },
      { id: "sail", x: 478, y: 372, r: 54, label: "The big sail turned teal" },
      { id: "buoy", x: 322, y: 468, r: 42, label: "Buoy turned green" },
      { id: "fishsign", x: 394, y: 428, r: 46, label: "Sign fish turned red" },
      { id: "flag", x: 452, y: 318, r: 36, label: "Mast flag changed colour" },
      { id: "barrel", x: 504, y: 494, r: 40, label: "A barrel vanished" },
    ],
  },
  {
    name: "Forest Cabin", sub: "fireflies and pine shadow", draw: drawCabin, time: 180,
    diffs: [
      { id: "moonstar", x: 104, y: 86, r: 36, label: "A star nested in the moon" },
      { id: "smoke", x: 400, y: 122, r: 44, label: "One smoke ring fewer" },
      { id: "owl", x: 512, y: 128, r: 44, label: "The owl fell asleep" },
      { id: "door", x: 308, y: 398, r: 48, label: "The door turned purple" },
      { id: "cabinwindow", x: 241, y: 401, r: 44, label: "Left window went dark" },
      { id: "firefly", x: 356, y: 392, r: 38, label: "A bold firefly by the door" },
      { id: "fence", x: 103, y: 478, r: 42, label: "A fence plank is missing" },
      { id: "deer", x: 112, y: 402, r: 58, label: "The deer lost its spots" },
      { id: "mushroom", x: 132, y: 528, r: 36, label: "The small mushroom is gone" },
    ],
  },
];
const DIFFS = [
  { name: "Stroll", desc: "generous clock · 4 hints", timeMul: 1.35, hints: 4, penalty: 4, scoreMul: 1 },
  { name: "Keen Eye", desc: "fair clock · 3 hints", timeMul: 1, hints: 3, penalty: 6, scoreMul: 1.5 },
  { name: "Eagle", desc: "tight clock · 2 hints", timeMul: 0.72, hints: 2, penalty: 9, scoreMul: 2.2 },
];

/* ---------- game state ---------- */
const S = {
  mode: "title", // title | play | pause | clear | over | final
  level: 0, difficulty: 1,
  found: new Set(), score: 0, combo: 1, bestCombo: 1,
  timeLeft: 0, hints: 3, mistakes: 0, hintsUsed: 0,
  levelScore: 0, totalFound: 0, totalDiffs: 0,
  hintId: null, hintUntil: 0,
  wrong: [], particles: [], floaters: [],
  cursor: { x: 306, y: 283, side: 0, show: false },
  muted: false, startedAt: 0, elapsed: 0,
  results: [],
};
const level = () => LEVELS[S.level];
const diff = () => DIFFS[S.difficulty];

/* ---------- sound (procedural, no files) ---------- */
let AC = null;
function tone(freq, dur, type, vol, slideTo) {
  if (S.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, AC.currentTime + dur);
    gn.gain.setValueAtTime(vol || 0.12, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(gn).connect(AC.destination);
    o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* sound is a garnish, never a blocker */ }
}
const sndFound = (combo) => { tone(660 + combo * 60, 0.16, "sine", 0.14); setTimeout(() => tone(990 + combo * 60, 0.22, "sine", 0.12), 70); };
const sndWrong = () => tone(190, 0.2, "triangle", 0.12, 130);
const sndClear = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, "sine", 0.13), i * 110));

/* ---------- HUD ---------- */
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function refreshHUD() {
  $("st-level").innerHTML = (S.level + 1) + '<span class="sub"> / 3</span>';
  $("st-found").innerHTML = S.found.size + '<span class="sub"> / ' + level().diffs.length + "</span>";
  $("st-time").textContent = fmtTime(S.timeLeft);
  $("st-timebox").classList.toggle("warn", S.mode === "play" && S.timeLeft <= 20);
  $("st-combo").textContent = "×" + S.combo;
  $("st-score").textContent = S.score.toLocaleString("en-US");
  $("btn-hint").textContent = "Hint · " + S.hints;
  $("btn-hint").disabled = S.mode !== "play" || S.hints <= 0;
  $("btn-pause").textContent = S.mode === "pause" ? "Resume" : "Pause";
  const pips = $("pips"); pips.innerHTML = "";
  level().diffs.forEach((d) => {
    const p = document.createElement("div");
    p.className = "pip" + (S.found.has(d.id) ? " on" : "");
    pips.appendChild(p);
  });
  const chips = $("chips"); chips.innerHTML = "";
  const foundList = level().diffs.filter((d) => S.found.has(d.id));
  if (!foundList.length) {
    const ch = document.createElement("div");
    ch.className = "chip empty";
    ch.textContent = level().name + " — " + level().diffs.length + " differences are hiding in the twin";
    chips.appendChild(ch);
  }
  for (const d of foundList) {
    const ch = document.createElement("div");
    ch.className = "chip"; ch.textContent = "✓ " + d.label;
    chips.appendChild(ch);
  }
}
function say(msg) { $("message").textContent = msg; }

/* ---------- flow ---------- */
function startLevel(idx, keepScore) {
  S.level = idx;
  S.found = new Set();
  S.combo = 1; S.mistakes = 0; S.levelScore = 0;
  S.hints = diff().hints;
  S.timeLeft = Math.round(level().time * diff().timeMul);
  S.wrong = []; S.particles = []; S.floaters = []; S.hintId = null;
  S.mode = "play";
  hideOverlay();
  say(level().name + " — find " + level().diffs.length + " differences in the twin.");
  refreshHUD();
}
function startGame() {
  S.score = 0; S.totalFound = 0; S.bestCombo = 1; S.hintsUsed = 0; S.results = [];
  S.totalDiffs = LEVELS.reduce((a, l) => a + l.diffs.length, 0);
  S.startedAt = performance.now(); S.elapsed = 0;
  startLevel(0);
}
function levelCleared() {
  const timeBonus = Math.round(S.timeLeft) * 10;
  S.score += timeBonus; S.levelScore += timeBonus;
  S.results.push({ name: level().name, found: S.found.size, of: level().diffs.length, score: S.levelScore, bonus: timeBonus });
  S.mode = S.level >= LEVELS.length - 1 ? "final" : "clear";
  sndClear();
  refreshHUD();
  if (S.mode === "final") showFinal(); else showClear(timeBonus);
}
function timeUp() {
  S.results.push({ name: level().name, found: S.found.size, of: level().diffs.length, score: S.levelScore, bonus: 0 });
  S.mode = S.level >= LEVELS.length - 1 ? "final" : "over";
  tone(320, 0.5, "triangle", 0.13, 160);
  refreshHUD();
  if (S.mode === "final") showFinal(); else showOver();
}
function markAt(x, y) {
  if (S.mode !== "play") return;
  const hit = level().diffs.find((d) => !S.found.has(d.id) &&
    Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    S.found.add(hit.id);
    S.totalFound++;
    const pts = Math.round(100 * S.combo * diff().scoreMul);
    S.score += pts; S.levelScore += pts;
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    S.floaters.push({ x: hit.x, y: hit.y - 34, text: "+" + pts, until: performance.now() + 1100 });
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.2;
      S.particles.push({ x: hit.x, y: hit.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
        life: 1, col: ["#ffd166", "#ff8fab", "#7fe0c3", "#fff3d6"][i % 4] });
    }
    if (S.hintId === hit.id) S.hintId = null;
    say("✓ " + hit.label + "  (+" + pts + ")");
    sndFound(S.combo);
    S.combo = Math.min(8, S.combo + 1);
    refreshHUD();
    if (S.found.size >= level().diffs.length) setTimeout(levelCleared, 650);
  } else {
    S.mistakes++;
    S.combo = 1;
    S.timeLeft = Math.max(0, S.timeLeft - diff().penalty);
    S.wrong.push({ x, y, until: performance.now() + 700 });
    say("Not there — −" + diff().penalty + "s. Combo reset.");
    sndWrong();
    refreshHUD();
    if (S.timeLeft <= 0) timeUp();
  }
}
function useHint() {
  if (S.mode !== "play" || S.hints <= 0) return;
  const rest = level().diffs.filter((d) => !S.found.has(d.id));
  if (!rest.length) return;
  const pick = rest[Math.floor(Math.random() * rest.length)];
  S.hints--; S.hintsUsed++;
  S.hintId = pick.id; S.hintUntil = performance.now() + 2600;
  S.score = Math.max(0, S.score - 50);
  say("Hint: watch the pulsing ring… (−50)");
  tone(880, 0.18, "sine", 0.1, 1320);
  refreshHUD();
}

/* ---------- overlays ---------- */
const overlay = $("overlay");
function hideOverlay() { overlay.className = ""; overlay.innerHTML = ""; }
function showOverlay(html) { overlay.innerHTML = html; overlay.className = "show"; }
function showTitle() {
  S.mode = "title";
  const cards = DIFFS.map((d, i) =>
    `<div class="lv${i === S.difficulty ? " sel" : ""}" data-diff="${i}">
       <div class="n">${d.name}</div><div class="d">${d.desc}<br>score ×${d.scoreMul}</div>
     </div>`).join("");
  showOverlay(`<div class="card">
    <div class="kicker">Three scenes · twenty-five secrets</div>
    <h2>Lantern Lane</h2>
    <p>Every picture here has a twin — and the twin is lying about a few
    small things. Click either picture to mark what changed. Chain finds
    to grow your combo, mind the clock, and spend hints wisely.</p>
    <div class="levels">${cards}</div>
    <button class="big" id="ov-start">Start spotting</button>
    <p style="margin-top:12px;font-size:13px;color:#b9a8e8">
      Scene 1 · Lantern Lane &nbsp;→&nbsp; Scene 2 · Harbor Dawn &nbsp;→&nbsp; Scene 3 · Forest Cabin</p>
  </div>`);
  overlay.querySelectorAll(".lv").forEach((el) => {
    el.addEventListener("click", () => { S.difficulty = +el.dataset.diff; showTitle(); });
  });
  $("ov-start").addEventListener("click", startGame);
}
function starsHTML() {
  const ratio = S.totalDiffs ? S.totalFound / S.totalDiffs : 0;
  const n = ratio >= 0.95 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
  return "★".repeat(n) + '<span class="off">' + "★".repeat(3 - n) + "</span>";
}
function resultsTable() {
  return "<table>" + S.results.map((r) =>
    `<tr><td>${r.name} — ${r.found}/${r.of} found${r.bonus ? " · time bonus +" + r.bonus : ""}</td><td>${r.score.toLocaleString("en-US")}</td></tr>`
  ).join("") + `<tr><td><b>Final score</b> · best combo ×${S.bestCombo} · ${S.hintsUsed} hints used</td><td>${S.score.toLocaleString("en-US")}</td></tr></table>`;
}
function showClear(bonus) {
  showOverlay(`<div class="card">
    <div class="kicker">${level().name} — every secret found</div>
    <h2>Scene clear!</h2>
    <p>All ${level().diffs.length} differences spotted with ${fmtTime(S.timeLeft)} to spare.
    Time bonus <b style="color:#ffe9b0">+${bonus}</b>.</p>
    ${resultsTable()}
    <button class="big" id="ov-next">Next scene · ${LEVELS[S.level + 1].name}</button>
  </div>`);
  $("ov-next").addEventListener("click", () => startLevel(S.level + 1, true));
}
function showOver() {
  const missed = level().diffs.filter((d) => !S.found.has(d.id));
  showOverlay(`<div class="card">
    <div class="kicker">${level().name} — the clock ran out</div>
    <h2>Time's up</h2>
    <p>You found ${S.found.size} of ${level().diffs.length}. Still hiding:
    ${missed.map((d) => d.label.toLowerCase()).join("; ")}.</p>
    ${resultsTable()}
    <button class="big" id="ov-next">Carry on · ${LEVELS[S.level + 1].name}</button>
  </div>`);
  $("ov-next").addEventListener("click", () => startLevel(S.level + 1, true));
}
function showFinal() {
  const verdict = S.totalFound >= S.totalDiffs ? "A flawless eye — the twins never stood a chance."
    : S.totalFound >= S.totalDiffs * 0.7 ? "Sharp eyes. The lane keeps only a secret or two."
    : "The twins kept their secrets this time. Walk the lane again?";
  showOverlay(`<div class="card">
    <div class="kicker">Lantern Lane · Harbor Dawn · Forest Cabin</div>
    <h2>${S.totalFound} / ${S.totalDiffs} spotted</h2>
    <div class="stars">${starsHTML()}</div>
    <p>${verdict}</p>
    ${resultsTable()}
    <button class="big" id="ov-again">Play again</button>
  </div>`);
  $("ov-again").addEventListener("click", () => { S.level = 0; S.found = new Set(); showTitle(); refreshHUD(); });
}
function togglePause() {
  if (S.mode === "play") {
    S.mode = "pause";
    showOverlay(`<div class="card">
      <div class="kicker">${level().name}</div><h2>Paused</h2>
      <p>The lanterns wait. ${S.found.size} of ${level().diffs.length} found,
      ${fmtTime(S.timeLeft)} on the clock.</p>
      <button class="big" id="ov-resume">Resume</button></div>`);
    $("ov-resume").addEventListener("click", togglePause);
  } else if (S.mode === "pause") {
    S.mode = "play"; hideOverlay();
  }
  refreshHUD();
}

/* ---------- rendering ---------- */
function drawMarkers(c, now) {
  for (const d of level().diffs) {
    if (!S.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now * 0.005) * 0.045;
    c.strokeStyle = "#ffd166"; c.lineWidth = 3.6;
    circ(c, d.x, d.y, d.r * 0.72 * pulse); c.stroke();
    c.strokeStyle = "rgba(255,209,102,0.4)"; c.lineWidth = 8;
    circ(c, d.x, d.y, d.r * 0.72 * pulse); c.stroke();
    c.fillStyle = "#ffd166"; circ(c, d.x + d.r * 0.51, d.y - d.r * 0.51, 11); c.fill();
    c.strokeStyle = "#7a4a00"; c.lineWidth = 2.6; c.lineCap = "round";
    const bx = d.x + d.r * 0.51, by = d.y - d.r * 0.51;
    line(c, bx - 5, by, bx - 1.4, by + 4); line(c, bx - 1.4, by + 4, bx + 5.6, by - 4.4);
  }
  if (S.hintId && now < S.hintUntil) {
    const d = level().diffs.find((v) => v.id === S.hintId);
    if (d) {
      const u = 1 - (S.hintUntil - now) / 2600;
      c.strokeStyle = `rgba(127,224,195,${0.95 - u * 0.5})`; c.lineWidth = 4;
      circ(c, d.x, d.y, d.r * (1.25 - u * 0.55)); c.stroke();
      glow(c, d.x, d.y, d.r * 1.15, "rgba(127,224,195,0.22)");
    }
  } else if (S.hintId) S.hintId = null;
  S.wrong = S.wrong.filter((w) => now < w.until);
  for (const w of S.wrong) {
    const a = clamp((w.until - now) / 700, 0, 1);
    c.strokeStyle = `rgba(255,90,80,${a})`; c.lineWidth = 5; c.lineCap = "round";
    line(c, w.x - 13, w.y - 13, w.x + 13, w.y + 13);
    line(c, w.x + 13, w.y - 13, w.x - 13, w.y + 13);
    circ(c, w.x, w.y, 20); c.stroke();
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const p of S.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.life -= 0.022;
    c.globalAlpha = clamp(p.life, 0, 1);
    c.fillStyle = p.col; circ(c, p.x, p.y, 3.1); c.fill();
  }
  c.globalAlpha = 1;
  S.floaters = S.floaters.filter((f) => now < f.until);
  for (const f of S.floaters) {
    const u = 1 - (f.until - now) / 1100;
    c.globalAlpha = 1 - u * u;
    c.font = "800 25px 'Segoe UI', Arial, sans-serif";
    c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 5; c.strokeStyle = "rgba(30,16,50,0.85)";
    c.strokeText(f.text, f.x, f.y - u * 34);
    c.fillStyle = "#ffe9a8"; c.fillText(f.text, f.x, f.y - u * 34);
  }
  c.globalAlpha = 1;
  if (S.cursor.show && S.mode === "play") {
    const { x, y } = S.cursor;
    c.strokeStyle = "rgba(255,233,176,0.95)"; c.lineWidth = 2.4;
    circ(c, x, y, 17); c.stroke();
    line(c, x - 25, y, x - 8, y); line(c, x + 8, y, x + 25, y);
    line(c, x, y - 25, x, y - 8); line(c, x, y + 8, x, y + 25);
    c.fillStyle = "#ffe9b0"; circ(c, x, y, 2.6); c.fill();
  }
}
let lastTs = 0, hudTick = 0;
function frame(ts) {
  const dt = Math.min(0.1, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  if (S.mode === "play" && !SHOT) {
    S.timeLeft -= dt; S.elapsed += dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; refreshHUD(); timeUp(); }
    else if (ts - hudTick > 200) { hudTick = ts; refreshHUD(); }
  }
  const t = SHOT ? 4200 : ts;
  level().draw(ctxL, false, t);
  level().draw(ctxR, true, t);
  drawMarkers(ctxL, ts);
  drawMarkers(ctxR, ts);
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function canvasPos(cv, ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
for (const [cv, side] of [[cvL, 0], [cvR, 1]]) {
  cv.addEventListener("click", (ev) => {
    const p = canvasPos(cv, ev);
    S.cursor = { x: p.x, y: p.y, side, show: false };
    markAt(p.x, p.y);
  });
  cv.addEventListener("mousemove", (ev) => {
    const p = canvasPos(cv, ev);
    S.cursor.x = p.x; S.cursor.y = p.y; S.cursor.side = side;
  });
}
$("btn-hint").addEventListener("click", useHint);
$("btn-pause").addEventListener("click", togglePause);
$("btn-restart").addEventListener("click", () => {
  if (S.mode === "title") return;
  S.score = Math.max(0, S.score - S.levelScore);
  S.totalFound -= S.found.size;
  startLevel(S.level, true);
});
document.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "m") { S.muted = !S.muted; say(S.muted ? "Sound off." : "Sound on."); return; }
  if (S.mode === "title" && (k === "enter" || k === " ")) { ev.preventDefault(); startGame(); return; }
  if ((S.mode === "clear" || S.mode === "over") && k === "enter") { startLevel(S.level + 1, true); return; }
  if (S.mode === "final" && k === "enter") { S.level = 0; S.found = new Set(); showTitle(); refreshHUD(); return; }
  if (k === "p" || k === "escape") { togglePause(); return; }
  if (S.mode !== "play") return;
  const step = ev.shiftKey ? 34 : 15;
  if (k.startsWith("arrow")) {
    ev.preventDefault();
    S.cursor.show = true;
    if (k === "arrowleft") S.cursor.x -= step;
    if (k === "arrowright") S.cursor.x += step;
    if (k === "arrowup") S.cursor.y -= step;
    if (k === "arrowdown") S.cursor.y += step;
    S.cursor.x = clamp(S.cursor.x, 8, W - 8);
    S.cursor.y = clamp(S.cursor.y, 8, H - 8);
  } else if (k === " " || k === "enter") {
    ev.preventDefault();
    markAt(S.cursor.x, S.cursor.y);
  } else if (k === "h") useHint();
  else if (k === "r") $("btn-restart").click();
});

/* ---------- boot / screenshot staging ---------- */
function stageShot() {
  S.difficulty = 1;
  S.totalDiffs = LEVELS.reduce((a, l) => a + l.diffs.length, 0);
  if (SHOT === "start") {
    S.level = 0; S.timeLeft = 150; S.hints = 3;
    showTitle(); refreshHUD();
  } else if (SHOT === "play") {
    S.level = 0; S.mode = "play";
    S.found = new Set(["moon", "biglantern", "sign", "balloon"]);
    S.totalFound = 4; S.score = 1450; S.levelScore = 1450; S.combo = 4; S.bestCombo = 4;
    S.timeLeft = 83; S.hints = 2; S.hintsUsed = 1;
    S.cursor = { x: 440, y: 332, side: 1, show: true };
    say("✓ The pink balloon floated away  (+450)");
    refreshHUD();
  } else if (SHOT === "harbor") {
    S.level = 1; S.mode = "play";
    S.found = new Set(["lighthouse", "sail", "gull"]);
    S.totalFound = 11; S.score = 3900; S.levelScore = 900; S.combo = 3; S.bestCombo = 5;
    S.timeLeft = 104; S.hints = 3;
    say("✓ The big sail turned teal  (+300)");
    refreshHUD();
  } else if (SHOT === "end") {
    S.level = 2; S.mode = "final";
    S.found = new Set(LEVELS[2].diffs.map((d) => d.id));
    S.totalFound = S.totalDiffs; S.score = 9850; S.combo = 1; S.bestCombo = 7;
    S.timeLeft = 41; S.hints = 1; S.hintsUsed = 2;
    S.results = [
      { name: "Lantern Lane", found: 8, of: 8, score: 3150, bonus: 830 },
      { name: "Harbor Dawn", found: 8, of: 8, score: 3200, bonus: 1040 },
      { name: "Forest Cabin", found: 9, of: 9, score: 3500, bonus: 410 },
    ];
    say("Every secret in the cabin, found.");
    refreshHUD(); showFinal();
  } else {
    S.level = 0; S.timeLeft = 150; S.hints = 3;
    showTitle(); refreshHUD();
  }
}
stageShot();
requestAnimationFrame(frame);
