(function () {
// Graphic-noir stick-figure kit. Everything drawn is a pure function of film time.
const INK = "#07070D", PAPER = "#F6EFE0", RED = "#E8262D", AMBER = "#FFB52E", TEAL = "#1FA3A3", COAT = "#C8964A", PURPLE = "#8B4FD9";
let T = 0, boil = 0, n = 0, uid = 0;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix2 = (p, q, u) => [mix(p[0], q[0], u), mix(p[1], q[1], u)];
const pop = (a, t, d = 0.3) => { const u = clamp((t - a) / d) - 1; return u === -1 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; };
const hash = (k) => { const x = Math.sin(k * 127.1 + 11.3) * 43758.5453; return x - Math.floor(x); };
const jit = (p, a) => [p[0] + (hash(++n + boil * 311) - 0.5) * a, p[1] + (hash(++n + boil * 311) - 0.5) * a];
const f = (v) => v.toFixed(1);
function d(pts, closed, a = 3) {
  const q = pts.map((p) => jit(p, a)), L = q.length, at = (i) => (closed ? q[(i + L) % L] : q[clamp(i, 0, L - 1)]);
  let s = `M${f(q[0][0])} ${f(q[0][1])}`;
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    s += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return s + (closed ? "Z" : "");
}
const sty = (o, w) => `fill="${o.fill || "none"}" stroke="${o.c || INK}" stroke-width="${o.w ?? w}" opacity="${o.o ?? 1}" stroke-linecap="round" stroke-linejoin="round"`;
const path = (pts, o = {}) => `<path d="${d(pts, o.closed, o.j)}" ${sty(o, 9)}/>`;
const poly = (pts, o = {}) => `<path d="M${pts.map((p) => { const q = jit(p, o.j ?? 3); return f(q[0]) + " " + f(q[1]); }).join("L")}Z" ${sty({ ...o, fill: o.fill || PAPER }, 8)}/>`;
const oval = (x, y, rx, ry, o = {}) => path([...Array(8)].map((_, i) => [x + rx * Math.cos(i * Math.PI / 4), y + ry * Math.sin(i * Math.PI / 4)]), { closed: true, j: Math.min(3, rx / 8), ...o });
const ell = (x, y, rx, ry, c, o = 1) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(Math.max(0, ry))}" fill="${c}" opacity="${o}"/>`;
const rect = (x, y, w, h, c, o = 1, r = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c}" opacity="${o}"/>`;
const g = (tr, s, o = 1) => `<g transform="${tr}" opacity="${o}">${s}</g>`;
const at = (x, y, s, rot, body) => g(`translate(${f(x)} ${f(y)}) rotate(${f(rot || 0)}) scale(${(s || 1).toFixed(3)})`, body);
const zoom = (k, x, y, s) => g(`translate(${x} ${y}) scale(${k.toFixed(4)}) translate(${-x} ${-y})`, s);
const text = (x, y, size, s, c = PAPER, o = 1, extra = "") => `<text x="${x}" y="${y}" font-family="Bangers" font-size="${size}" text-anchor="middle" fill="${c}" opacity="${o}" ${extra}>${s}</text>`;
const clip = (shape, body) => { const id = "k" + ++uid; return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`; };

// --- light and weather ---
const DEFS = `<defs><radialGradient id="vig" cx=".47" cy=".46" r=".72"><stop offset=".45" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".9"/></radialGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD678" stop-opacity=".95"/><stop offset="1" stop-color="${AMBER}" stop-opacity=".18"/></linearGradient>
<pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="7" cy="7" r="4.2" fill="${INK}"/></pattern></defs>`;
const bg = (c) => rect(-300, -300, 1700, 2600, c);
const vignette = () => `<rect width="1080" height="1920" fill="url(#vig)"/>`;
const halftone = (x, y, w, h, o = 0.35) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#dots)" opacity="${o}"/>`;
const cone = (x, y, w0, w1, h, sway = 0) => `<polygon points="${x - w0},${y} ${x + w0},${y} ${f(x + w1 + sway)},${y + h} ${f(x - w1 + sway)},${y + h}" fill="url(#cone)"/>`;
const blinds = (c = AMBER, o = 0.3, dx = 0) => [...Array(13)].map((_, i) => `<polygon points="${-200 + dx},${250 + i * 105} ${1300 + dx},${40 + i * 105} ${1300 + dx},${90 + i * 105} ${-200 + dx},${300 + i * 105}" fill="${c}" opacity="${o}"/>`).join("");
const burst = (x, y, c, t, k = 18) => [...Array(k)].map((_, i) => { const a = (i / k) * 2 * Math.PI + t * 0.12, b = a + Math.PI / k; return `<polygon points="${x},${y} ${f(x + 1700 * Math.cos(a))},${f(y + 1700 * Math.sin(a))} ${f(x + 1700 * Math.cos(b))},${f(y + 1700 * Math.sin(b))}" fill="${c}"/>`; }).join("");
function rain(t, o = 0.5, k = 70) {
  let s = "";
  for (let i = 0; i < k; i++) { const v = 1500 + 900 * hash(i), y = ((hash(i + 99) * 2100 + t * v) % 2100) - 120, x = hash(i + 7) * 1300 - y * 0.12, l = 50 + 60 * hash(i + 3); s += `M${f(x)} ${f(y)}l${f(-l * 0.12)} ${f(l)}`; }
  return `<path d="${s}" stroke="#BFD4FF" stroke-width="4" opacity="${o}" stroke-linecap="round"/>`;
}
function city(c = "#0A0D1C", win = AMBER) {
  let s = "", x = -40;
  for (let i = 0; i < 9; i++) {
    const w = 100 + 60 * hash(i + 40), h = 520 + 420 * hash(i + 60); s += rect(x, 1500 - h, w + 2, h + 100, c);
    for (let r = 0; r < 9; r++) for (let q = 0; q < 3; q++) if (hash(i * 31 + r * 7 + q) > 0.72) s += rect(x + 18 + q * 34, 1530 - h + r * 58, 18, 28, win, 0.85);
    x += w;
  }
  return s;
}
const lamp = (x, y, sway) => at(x, y, 1, sway, path([[0, -700], [0, -40]], { c: INK, w: 8, j: 0 }) + poly([[-28, -44], [28, -44], [78, 12], [-78, 12]], { fill: RED }) + ell(0, 14, 40, 14, "#FFF3C4"));
const stamp = (t, t0, a, b) => { if (t < t0) return ""; const k = 1 + 2.2 * (1 - ss(t0, t0 + 0.14, t)); return at(500, 1115, k, -9, `<rect x="-330" y="-98" width="660" height="170" rx="14" fill="${INK}" stroke="${RED}" stroke-width="14"/>` + text(0, 38, b.length > 5 ? 134 : 158, a + " " + b, RED, 1, 'letter-spacing="6"')); };
const title = (lines) => lines.map((l, i) => text(500, 1100 + i * 140, 160, l, i ? RED : PAPER, 1, `stroke="${INK}" stroke-width="26" paint-order="stroke" stroke-linejoin="round" letter-spacing="5"`)).join("");

// --- people ---
function limb(sh, hand, bend = 1, L = 82) {
  const dx = hand[0] - sh[0], dy = hand[1] - sh[1], k = Math.hypot(dx, dy) || 1, D = Math.min(k, 2 * L - 1), h = Math.sqrt(L * L - D * D / 4);
  const e = [sh[0] + dx / k * D / 2 - dy / k * h * bend, sh[1] + dy / k * D / 2 + dx / k * h * bend], p = [sh, mix2(sh, e, 0.85), mix2(e, hand, 0.15), hand];
  return path(p, { w: 20, j: 0 }) + path(p, { w: 11, c: PAPER, j: 2 });
}
const legs = (o, y) => [-1, 1].map((k) => { const a = o.step ? Math.sin(o.step + (k > 0 ? Math.PI : 0)) : 0, ft = [k * 28 + a * 46, 372 - Math.max(0, Math.cos(o.step ? o.step + (k > 0 ? Math.PI : 0) : Math.PI)) * 26], p = [[k * 20, y], [k * 24 + a * 30, 310], ft]; return path(p, { w: 20 }) + path(p, { w: 11, c: PAPER }) + ell(ft[0] + (o.step ? 12 : k * 10), ft[1] + 2, 24, 11, INK); }).join("");
const mouth = (o, x = 0) => o.talk ? oval(x, 28, 15, 4 + 12 * Math.abs(Math.sin(T * 12)), { fill: RED, w: 6 }) : o.gasp ? oval(x, 30, 12, 17, { fill: RED, w: 6 }) : (() => { const m = (o.smile || 0) * 9; return path([[x - 17, 28 - m * 0.6], [x, 28 + m * 0.6], [x + 17, 28 - m * 0.6]], { w: 7, j: 1.5 }); })();
const HEAD = '<circle r="58"/>';
const hat = () => poly([[-47, -44], [-40, -112], [-12, -100], [12, -100], [40, -112], [47, -44]], { fill: "#3A3550" }) + poly([[-48, -66], [48, -66], [50, -44], [-50, -44]], { fill: RED, w: 5 }) + path([[-98, -36], [-50, -54], [0, -57], [50, -54], [98, -36], [50, -28], [0, -26], [-50, -28]], { closed: true, fill: "#3A3550", w: 8 });

// The detective: fedora, trench coat, eyes glowing in the hat's shadow
function det(o) {
  const br = Math.sin(T * 2.1) * 2, lx = (o.look || 0) * 10, ly = (o.lookY || 0) * 6; let s = "";
  if (!o.noLegs) s += legs(o, 225);
  s += poly([[-40, 12], [40, 12], [40, 120], [74, 252], [-74, 252], [-40, 120]], { fill: COAT }) + clip(`<path d="M8 12L40 12L40 120L74 252L8 252Z"/>`, halftone(0, 0, 90, 260, 0.5));
  s += poly([[-13, 10], [13, 10], [20, 74], [0, 96], [-20, 74]], { fill: RED, w: 6 }) + poly([[-44, 116], [44, 116], [46, 138], [-46, 138]], { fill: "#5A3B1C", w: 6 });
  s += poly([[-46, 26], [-34, -16], [-6, 22], [-26, 58]], { fill: COAT, w: 7 }) + poly([[46, 26], [34, -16], [6, 22], [26, 58]], { fill: COAT, w: 7 });
  let h = oval(0, 0, 60, 60, { fill: PAPER }) + clip(HEAD, halftone(16, -60, 50, 130, 0.45) + (o.noHat ? "" : rect(-70, -70, 140, 72 + ly, INK, 0.93)));
  for (const k of [-1, 1]) {
    const x = k * 23 + lx, y = -12 + ly, w = o.wide || 0, sq = o.squint || 0, bl = (T + 0.9) % 3.1 < 0.12 && !w ? 0.1 : 1;
    if (o.noHat) h += o.shut ? path([[x - 11, y], [x, y + 6], [x + 11, y]], { w: 7 }) : ell(x, y, 7, 9 * bl, INK);
    else h += ell(x, y, 11 + 6 * w, (9 + 9 * w) * (1 - 0.6 * sq) * bl, PAPER) + (w > 0.3 ? ell(x + lx * 0.3, y, 5, 6, INK) : "");
  }
  h += mouth(o, lx * 0.6);
  if (o.crumbs) for (let i = 0; i < 13; i++) { const a = 0.1 + i * 0.235, r = 24 + 14 * hash(i + 5); h += ell(r * Math.cos(a) * 1.15, 26 + r * 0.7 * Math.sin(a) - (i % 3) * 5, 4 + 3 * hash(i), 4 + 2 * hash(i + 9), i % 2 ? "#B4681F" : "#E09A3E"); }
  if (o.noHat) h += path([[0, -58], [6, -82], [20, -86]], { w: 6 }); else h += hat();
  s += at(0, -62 + br, 1, o.tilt, h);
  if (o.mid) s += o.mid;
  s += limb([-38, 32], o.lh || [-62, 158], o.lb ?? 1) + limb([38, 32], o.rh || [62, 158], o.rb ?? -1);
  return at(o.x, o.y, o.s, 0, s);
}
function person(o) {
  const br = Math.sin(T * 2.3 + 1) * 2, lx = (o.look || 0) * 9; let s = "";
  if (o.legs) s += legs(o, 150);
  s += poly([[-34, 12], [34, 12], [46, 165], [-46, 165]], { fill: o.shirt }) + clip(`<path d="M6 12L34 12L46 165L6 165Z"/>`, halftone(0, 0, 60, 170, 0.45));
  let h = oval(0, 0, 60, 60, { fill: PAPER }) + clip(HEAD, halftone(18, -60, 50, 130, 0.4));
  for (const k of [-1, 1]) {
    const x = k * 22 + lx, bl = (T + 1.7) % 2.7 < 0.12 ? 0.1 : 1;
    if (o.narrow > 0.3) h += path([[x - 13, -16 + k * 4], [x + 13, -16 - k * 4]], { w: 6 }) + ell(x, -7, 8, 5, INK); else h += ell(x, -10, 7, 10 * bl, INK);
    if (o.glasses) h += oval(x, -9, 20, 19, { w: 5, c: PURPLE });
  }
  h += mouth(o, lx * 0.6);
  if (o.hair === "gran") h += oval(0, -76, 26, 22, { fill: "#C9CCDA" }) + path([[-58, -22], [-40, -50], [0, -62], [40, -50], [58, -22]], { w: 24 }) + path([[-58, -22], [-40, -50], [0, -62], [40, -50], [58, -22]], { w: 13, c: "#C9CCDA" });
  if (o.hair === "cap") h += path([[-60, -20], [-48, -58], [0, -78], [48, -58], [60, -20], [0, -32]], { closed: true, fill: TEAL }) + path([[-64, -20], [0, -32], [64, -20]], { w: 12 });
  if (o.sweat) for (const k of [0, 1]) { const u = (T * 0.9 + k * 0.5) % 1; h += ell(-50 + k * 104, -30 + u * 70, 6, 10, "#7CC7FF", 1 - u); }
  s += at(0, -62 + br, 1, o.tilt, h) + limb([-32, 32], o.lh || [-56, 150], o.lb ?? 1) + limb([32, 32], o.rh || [56, 150], o.rb ?? -1);
  return at(o.x, o.y, o.s, 0, s);
}

// --- props ---
function biscuit(x, y, s, bite) {
  const p = [...Array(18)].map((_, i) => { const a = i / 18 * 2 * Math.PI, m = Math.abs(((a + 0.9 + Math.PI) % (2 * Math.PI)) - Math.PI), r = 50 - (bite ? 34 * bite * (1 - ss(0.35, 0.8, m)) : 0); return [r * Math.cos(a), r * Math.sin(a)]; });
  return at(x, y, s, 0, path(p, { closed: true, fill: "#E09A3E", j: 1 }) + [[-20, -14], [-4, 16], [-26, 14], [18, 24], [-2, -30]].map((q) => ell(q[0], q[1], 7, 6, "#5B2E12")).join(""));
}
const crumb = (x, y, i, k = 1) => ell(x, y + 3, 13 * k, 6 * k, INK, 0.6) + poly([[x - 11 * k, y], [x - 3 * k, y - (9 + 6 * hash(i)) * k], [x + 10 * k, y - 4 * k], [x + 6 * k, y + 5 * k]], { fill: i % 2 ? "#E09A3E" : "#C27A28", w: 4, j: 1 });
function phone(o) {
  const dead = o.dead, y = -10; let s = "";
  if (!o.noLimbs) s += limb([-70, 0], o.lh || [-128, 60], 1, 50) + limb([70, 0], o.rh || [128, 60], -1, 50) + limb([-34, 120], [-46, 200], 1, 46) + limb([34, 120], [46, 200], -1, 46);
  s += `<rect x="-82" y="-135" width="164" height="270" rx="26" fill="${INK}" stroke="${PAPER}" stroke-width="8"/>` + rect(-66, -116, 132, 232, dead ? "#15151F" : o.screen || "#D9E8FF", 1, 14);
  if (!dead) s += `<rect x="-34" y="-100" width="62" height="30" rx="6" fill="none" stroke="${INK}" stroke-width="5"/>` + rect(30, -92, 7, 14, INK) + rect(-29, -95, 9, 20, Math.sin(T * 9) > -0.3 ? RED : "#7A1518");
  const c = dead ? PAPER : INK;
  for (const k of [-1, 1]) s += dead ? path([[k * 28 - 11, y - 11], [k * 28 + 11, y + 11]], { c, w: 7 }) + path([[k * 28 + 11, y - 11], [k * 28 - 11, y + 11]], { c, w: 7 }) : o.happy ? path([[k * 28 - 12, y + 4], [k * 28, y - 9], [k * 28 + 12, y + 4]], { c, w: 7 }) : ell(k * 28, y, 8, 11, c) + (o.flat ? path([[k * 28 - 14, y - 9], [k * 28 + 14, y - 9]], { c, w: 7 }) : path([[k * 28 - 12, y - 24 - 6 * k], [k * 28 + 12, y - 24 + 6 * k]], { c, w: 6 }));
  s += g("translate(0 14)", dead ? path([[-16, 28], [16, 28]], { c, w: 7 }) : mouth({ talk: o.talk, smile: o.happy ? 1.6 : o.flat ? 0 : -0.9 }));
  if (o.pct) s += text(0, 104, 46, o.pct, RED);
  if (o.tear) { const u = (T * 0.7) % 1; s += ell(38, 12 + u * 60, 7, 11, "#2C7BFF", 1 - u * 0.6); }
  return at(o.x, o.y, o.s, o.rot, s);
}
const cat = (o) => at(o.x, o.y, o.s, 0,
  path([[70, 120], [150, 110], [170 + 10 * Math.sin(T * 2), 40], [130 + 22 * Math.sin(T * 2), -20]], { w: 24 }) + path([[-60, 130], [-74, 40], [-40, -40], [30, -46], [78, 30], [84, 130]], { closed: true, fill: INK }) +
  at(-8, -84, 1, o.tilt || 0, poly([[-62, -20], [-58, -92], [-18, -56]], { fill: INK }) + poly([[62, -20], [58, -92], [18, -56]], { fill: INK }) + oval(0, 0, 68, 58, { fill: INK }) +
    [-1, 1].map((k) => ell(k * 28 + (o.look || 0) * 4, -6, 17, 17 * (1 - 0.55 * (o.bored ?? 1)), AMBER) + ell(k * 28 + (o.look || 0) * 9, -6, 4, 15 * (1 - 0.5 * (o.bored ?? 1)), INK) + path([[k * 22, 18], [k * 84, 10]], { c: PAPER, w: 3 }) + path([[k * 22, 24], [k * 82, 30]], { c: PAPER, w: 3 })).join("") + poly([[-7, 12], [7, 12], [0, 20]], { fill: RED, w: 2 }) + (o.meow ? oval(0, 34, 12, 12, { fill: RED, w: 2 }) : path([[-10, 28], [0, 24], [10, 28]], { c: PAPER, w: 4 }))) +
  (o.paw ? path([[40, 40], [90, 60], o.paw], { w: 28 }) + ell(o.paw[0], o.paw[1], 18, 15, INK) : ""));
const mug = (x, y, rot) => at(x, y, 1.3, rot, path([[26, -44], [54, -34], [26, -14]], { w: 12 }) + poly([[-32, -62], [32, -62], [27, 0], [-27, 0]], { fill: RED }) + rect(-14, -46, 10, 32, PAPER, 0.5));
const tableTop = (y, c = "#6B3A1E") => poly([[-60, y], [1140, y], [1140, y + 52], [-60, y + 52]], { fill: c }) + rect(-60, y + 56, 1200, 1000, "#0A0C14");

function film(shots, dur) {
  return (svg, t) => { T = t; boil = Math.floor(t * 7 + 1e-6) % 50; n = 0; uid = 0; let i = shots.length - 1; while (i && t < shots[i][0]) i--; const a = shots[i][0], b = i + 1 < shots.length ? shots[i + 1][0] : dur; svg.innerHTML = DEFS + shots[i][1](t, a, b, clamp((t - a) / (b - a))); };
}
const CUE = {"b1": 0.5, "b2": 3.1, "b3": 6.15, "b4": 8.6, "b5": 10.25, "b6": 11.9, "b7": 13.5, "b8": 14.8, "b9": 17.75, "b10": 19.4, "b11": 22.5, "b12": 25.95, "b13": 29.7}, DUR = 31.5;
const street = (t, flash) => bg(flash ? PAPER : "#1B2F66") + (flash ? "" : ell(190, 660, 86, 86, "#F3E7C2") + ell(225, 640, 80, 80, "#1B2F66")) + city(flash ? INK : "#0C1024", flash ? PAPER : AMBER) + rect(-100, 1330, 1300, 800, INK);
const SHOTS = [
  [0, (t, a, b, u) => { // rain-soaked street
    const fl = (t > 2.02 && t < 2.12) || (t > 2.3 && t < 2.36);
    let s = street(t, fl) + (fl ? "" : cone(720, 640, 20, 330, 720)) + ell(690, 1350, 340, 34, AMBER, 0.55);
    s += path([[930, 1370], [930, 640], [880, 590], [730, 600]], { w: 18 }) + poly([[680, 600], [760, 600], [786, 644], [654, 644]], { fill: RED }) + ell(720, 646, 44, 12, "#FFF3C4");
    s += det({ x: 560, y: 800, s: 1.4, look: mix(-0.6, 0.6, ss(1, 1.7, t)), lh: [-46, 128], rh: [46, 128], lb: 1, rb: -1 }) + rain(t, 0.55);
    return zoom(mix(1, 1.08, u), 560, 850, s) + vignette() + title(["The Last", "Biscuit"]); }],
  [2.9, (t, a, b, u) => { // the empty plate
    let s = bg("#0F4650") + blinds("#1FA3A3", 0.28) + cone(500, 200, 50, 430, 920);
    s += det({ x: 500, y: 830, s: 1.5, noLegs: true, tilt: 4 * Math.sin(t * 1.3), lookY: 1, wide: ss(4.2, 4.5, t) * 0.8, gasp: t > 4.4, lh: [-120, 178], rh: [120, 178] });
    s += tableTop(1110) + ell(500, 1128, 210, 34, INK, 0.5) + oval(500, 1112, 200, 36, { fill: PAPER }) + oval(500, 1108, 130, 20, { w: 5, c: "#9FB0C8" });
    s += [0, 1, 2].map((i) => crumb(465 + i * 38, 1110 + (i % 2) * 8, i, 0.8)).join("") + text(500, 1218, 70, "R.I.P.", RED, ss(4.6, 4.8, t));
    return zoom(mix(1, 1.1, u), 500, 980, s) + vignette(); }],
  [6.0, (t) => { // three suspects slam in as comic panels
    const P = [["#0F6B70", 6.3], ["#B4570F", 6.75], ["#A3151C", 7.2]]; let s = bg(INK);
    P.forEach(([c, t0], i) => {
      const x = 74 + i * 288, k = 1 - ss(t0 - 0.16, t0, t), y = (i % 2 ? 1 : -1) * k * 1500, sh = t > t0 && t < t0 + 0.15 ? Math.sin(t * 90) * 8 : 0;
      const pts = `${x + 24},600 ${x + 278},600 ${x + 254},1250 ${x},1250`;
      const who = i === 0 ? person({ x: x + 138, y: 940, s: 1.1, shirt: TEAL, hair: "cap", legs: true, look: Math.sin(t * 5), sweat: true })
        : i === 1 ? person({ x: x + 138, y: 940, s: 1.1, shirt: PURPLE, hair: "gran", glasses: true, legs: true, smile: 1 }) : cat({ x: x + 122, y: 1070, s: 0.98, bored: 1 });
      s += g(`translate(${f(sh)} ${f(y)})`, clip(`<polygon points="${pts}"/>`, rect(x - 10, 590, 310, 680, c) + cone(x + 138, 560, 30, 150, 640) + who) + `<polygon points="${pts}" fill="none" stroke="${PAPER}" stroke-width="12" stroke-linejoin="round"/>`);
    });
    return s; }],
  [8.2, (t, a, b, u) => { // the flatmate
    const sw = Math.sin(t * 2.4) * 13, rev = ss(CUE.b5 - 0.15, CUE.b5 + 0.1, t);
    let s = bg("#A34A12") + halftone(-10, 0, 1100, 1920, 0.4) + cone(500, 596, 50, 420, 724, -sw * 14) + lamp(500, 590, sw * 0.5);
    s += person({ x: 500, y: 850, s: 1.35, shirt: TEAL, hair: "cap", sweat: true, talk: t > CUE.b4 && t < CUE.b4 + 1.1, look: rev ? Math.sin(t * 9) * 1.2 : 0, tilt: 3 * Math.sin(t * 5), lh: t < CUE.b5 ? [-108, -10 + 12 * Math.sin(t * 13)] : [-90, 140], rh: t < CUE.b5 ? [108, -10 + 12 * Math.cos(t * 13)] : [90, 140], lb: t < CUE.b5 ? -1 : 1, rb: t < CUE.b5 ? 1 : -1 });
    s += poly([[120, 1050], [880, 1050], [900, 1092], [100, 1092]], { fill: "#6B3A1E" }) + rect(-60, 1096, 1200, 900, "#1A0C06");
    if (rev > 0) { // what is under the table
      s += ell(500, 1185, 420 * rev, 100 * rev, "#FFD678", 0.95);
      const cake = (x, c) => poly([[x - 62, 1160], [x + 62, 1160], [x + 62, 1240], [x - 62, 1240]], { fill: "#E09A3E" }) + path([[x - 62, 1160], [x - 40, 1186], [x - 14, 1164], [x + 14, 1188], [x + 40, 1164], [x + 62, 1160]], { fill: c, w: 6 }) + ell(x, 1146, 13, 13, RED);
      const nut = (x, y, c) => oval(x, y, 44, 34, { fill: c }) + oval(x, y, 14, 10, { fill: "#FFD678", w: 6 });
      s += g(`translate(0 ${f(40 * (1 - rev))})`, cake(500, "#FF8FC0") + cake(300, PAPER) + nut(690, 1210, "#FF8FC0") + nut(700, 1150, "#8A4B20"), rev);
    }
    return zoom(mix(1, 1.05, u), 500, 950, s) + vignette(); }],
  [11.6, (t, a, b, u) => { // gran
    const nar = t > CUE.b7 - 0.15 ? 1 : 0, k = Math.sin(t * 14) * 9 * (1 - nar);
    let s = bg("#4A1F7A") + blinds(PURPLE, 0.45, 40) + cone(500, 300, 40, 380, 900);
    s += path([[210, 1260], [200, 900], [270, 690], [500, 640], [730, 690], [800, 900], [790, 1260]], { fill: RED, closed: true, w: 12 }) + halftone(520, 660, 250, 600, 0.35);
    s += person({ x: 500, y: 880, s: 1.45, shirt: PURPLE, hair: "gran", glasses: true, smile: nar ? 0.4 : 1.2, narrow: nar, talk: t > CUE.b6 && t < CUE.b6 + 1.3, lh: [-34, 108 + k], rh: [34, 108 - k] });
    s += path([[430, 1040 + k], [580, 960 + k]], { c: PAPER, w: 9 }) + path([[570, 1040 - k], [420, 960 - k]], { c: PAPER, w: 9 }) + path([[420, 1070], [470, 1050], [530, 1050], [580, 1070], [600, 1190], [400, 1190]], { closed: true, fill: TEAL });
    if (nar) { const q = pop(CUE.b7, t, 0.25); for (const [x, y] of [[582, 958], [418, 958]]) s += at(x, y, q, t * 60, poly([[0, -46], [8, -8], [46, 0], [8, 8], [0, 46], [-8, 8], [-46, 0], [-8, -8]], { w: 0, fill: "#FFF7D6" })); }
    s += [240, 760].map((x) => poly([[x - 60, 1010], [x + 60, 1010], [x + 60, 1300], [x - 60, 1300]], { fill: "#A3151C" })).join("");
    return zoom(mix(1, 1.05, u) + 0.1 * ss(CUE.b7 - 0.1, CUE.b7 + 0.1, t), 500, 850, s) + vignette(); }],
  [14.6, (t, a, b, u) => { // the cat
    const p = ss(15.3, 16.65, t), fall = clamp((t - 16.65) / 0.38), mx = 660 + p * 130;
    let s = bg("#A3151C") + ell(420, 830, 270, 270, "#FFE9B0") + ell(340, 760, 34, 26, "#EBCB83") + ell(500, 960, 46, 30, "#EBCB83") + halftone(-10, 0, 1100, 1920, 0.18);
    s += cat({ x: 430, y: 975, s: 1.22, bored: 1, look: t < 15.2 ? 0 : t < 16.7 ? 1.2 : 0, tilt: t > 18.4 ? -8 : 4 * p, meow: t > 18.45 && t < 19, paw: t < 16.95 ? [mix(130, 246, p) - 36, 96] : null });
    s += poly([[-60, 1138], [800, 1138], [800, 1190], [-60, 1190]], { fill: "#6B3A1E" }) + rect(-60, 1194, 830, 900, INK, 0.75);
    if (fall < 1) s += mug(mx + fall * 30, 1136 + fall * fall * 900, fall * 140);
    if (t > 17.0 && t < 17.7) { const q = (t - 17) / 0.7; s += [...Array(9)].map((_, i) => { const an = -2.9 + i * 0.33; return at(840 + Math.cos(an) * q * 330, 1500 + Math.sin(an) * q * 620 + q * q * 420, 1, q * 400 + i * 40, poly([[-20, -14], [18, -8], [4, 20]], { fill: RED })); }).join(""); }
    if (t > 17.0 && t < 17.75) s += text(660, 1030, 150, "SMASH!", AMBER, 1, `stroke="${INK}" stroke-width="20" paint-order="stroke" transform="rotate(-8 660 1030)"`);
    return zoom(mix(1, 1.04, u) + (t > 17 && t < 17.15 ? 0.02 * Math.sin(t * 120) : 0), 450, 900, s) + vignette(); }],
  [19.2, (t, a, b, u) => { // the magnifying glass
    const big = ss(19.5, 19.8, t), c = t > 20.6, dx = c ? 0 : 26 * Math.sin(t * 5);
    let s = bg("#1B2F66") + blinds(AMBER, 0.42) + det({ x: 500, y: 900, s: 1.75, noLegs: true, look: -0.2, gasp: c, lh: [-80, 170], rh: [92, 30], rb: 1 });
    s += path([[610, 860], [680, 960]], { w: 40 }) + path([[610, 860], [680, 960]], { w: 22, c: "#6B3A1E" });
    s += at(552, 768, big, 0, oval(0, 0, 124, 124, { fill: "#D9F0FF", w: 30 }) + oval(0, 0, 124, 124, { w: 14, c: AMBER }) + ell(0, 0, 92, c ? 92 : 58, PAPER) + ell(dx, c ? 26 : 0, c ? 30 : 44, c ? 30 : 44, "#1FA3A3") + ell(dx, c ? 26 : 0, c ? 14 : 22, c ? 14 : 22, INK) + path([[-70, -70], [-40, -92]], { c: PAPER, w: 12 }));
    s += rect(-60, 1130, 1200, 1000, "#140D1A") + cone(500, 1120, 40, 460, 260);
    for (let i = 0; i < 9; i++) s += crumb(140 + i * 88, 1196 + 22 * Math.sin(i * 1.7), i, 1.5 * pop(20.5 + i * 0.07, t, 0.2));
    return zoom(mix(1, 1.07, u), 520, 850, s) + vignette(); }],
  [21.8, (t, a, b, u) => { // following the trail
    const sc = (t - a) * 330, m = 1080 + 900 - sc, near = ss(24.5, 25.1, t); let s = bg("#5B2A0A") + blinds(AMBER, 0.4);
    s += rect(-60, 1240, 1200, 900, INK) + ell(430, 1250, 420, 26, AMBER, 0.5);
    for (let i = 0; i < 22; i++) { const x = 480 + i * 74 - sc; if (x > 440 && x < m + 40) s += crumb(x, 1246 + 10 * Math.sin(i * 2), i, 1.25); }
    s += rect(m - 20, 640, 250, 620, INK) + `<rect x="${f(m)}" y="660" width="210" height="580" rx="20" fill="#9CC9E8" stroke="${AMBER}" stroke-width="22"/>` + path([[m + 50, 900], [m + 130, 760]], { c: PAPER, w: 12 });
    s += det({ x: 400, y: 850 + Math.abs(Math.sin(t * 7)) * -10 * (1 - near), s: 1.05, step: near > 0.6 ? 0 : t * 7 + 0.01, look: 1.2, lookY: near ? 0 : 1, tilt: 7, rh: [118, 70], rb: -1 });
    s += at(400 + 134, 850 + 40, 0.42, 30, oval(0, 0, 100, 100, { fill: "#D9F0FF", w: 34 }) + path([[0, 104], [0, 220]], { w: 44 }));
    return s + vignette(); }],
  [25.4, (t, a, b, u) => { // the mirror
    const k = 1 + 0.35 * (1 - ss(25.4, 25.6, t)); let r = rect(0, 500, 1080, 1000, "#7FB4DA") + burst(500, 880, "#A9D3EE", t, 14);
    r += det({ x: 500, y: 1010, s: 2.1, noLegs: true, wide: 1, crumbs: true, gasp: t < 26.7, look: t > 26.9 ? 1 : 0, rh: [100, 24], lh: [-80, 170], rb: 1 }) + biscuit(738, 1040, 1.35, 1);
    let s = bg("#A3151C") + burst(500, 880, RED, t) + `<rect x="170" y="600" width="670" height="680" rx="60" fill="${INK}" stroke="${INK}" stroke-width="70"/>` + clip('<rect x="170" y="600" width="670" height="680" rx="60"/>', r) + `<rect x="170" y="600" width="670" height="680" rx="60" fill="none" stroke="${AMBER}" stroke-width="30"/>`;
    return zoom(k * mix(1, 1.07, u), 500, 900, s) + vignette(); }],
  [28, (t, a, b, u) => { // destroying the evidence
    const e = ss(28, 28.35, t) * (1 - ss(28.75, 29.05, t)), ch = t > 28.4 && t < 29.6 ? Math.sin(t * 24) : 0;
    let s = bg("#1B2F66") + blinds(AMBER, 0.45);
    s += det({ x: 500, y: 850, s: 1.6, noLegs: true, crumbs: true, wide: 0.35, look: t < 28.4 ? 0 : Math.sin(t * 3.2) * 1.3, gasp: e > 0.7 && t < 28.5, smile: ch * 0.9 + (t > 29.7 ? 0.9 : 0), lh: [-80, 170], rh: mix2([104, 60], [44, -26], e), rb: 1 });
    if (t < 28.62) s += biscuit(...mix2([500 + 166, 940], [500 + 66, 812], e), 0.9, 1);
    if (t > 28.45) s += [...Array(8)].map((_, i) => { const q = clamp((t - 28.45 - i * 0.08) / 0.7); return q > 0 && q < 1 ? crumb(500 + (hash(i) - 0.5) * 130 * (1 + q), 800 + q * q * 420, i, 0.8) : ""; }).join("");
    return zoom(mix(1, 1.05, u), 500, 850, s) + rain(t, 0.25, 40) + vignette() + stamp(t, CUE.b13 - 0.05, "Case", "Closed"); }],
];
window.drawArt = film(SHOTS, DUR);
})();
