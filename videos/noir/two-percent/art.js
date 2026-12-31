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
const CUE = {"p1": 0.75, "p2": 3.9, "p3": 6.6, "p4": 8.95, "p5": 11.75, "p6": 13.4, "p7": 15.4, "p8": 17.45, "p9": 19.75, "p10": 21.9, "p11": 24.0, "p12": 26.2, "p13": 27.95}, DUR = 31.5;
const plugA = (x, y, sq, c = RED) => g(`translate(${f(x)} ${f(y)}) scale(1 ${sq.toFixed(3)})`, path([[-700, 0], [-420, 24], [-190, 0]], { w: 44, j: 0 }) + path([[-700, 0], [-420, 24], [-190, 0]], { w: 26, c, j: 0 }) + poly([[-200, -78], [40, -78], [40, 78], [-200, 78]], { fill: c, w: 12 }) + poly([[40, -52], [170, -52], [170, 52], [40, 52]], { fill: "#C9D3E6", w: 12 }) + rect(74, -34, 26, 20, INK) + rect(74, 14, 26, 20, INK) + rect(50, -46, 114, 12, PAPER) + path([[-110, -34], [-80, -52], [-50, -34]], { c: PAPER, w: 10, j: 0 }) + path([[-80, -50], [-80, 30]], { c: PAPER, w: 10, j: 0 }));
const SHOTS = [
  [0, (t, a, b, u) => { // the scene of the crime
    let s = bg("#1B2F66") + blinds("#5F8BFF", 0.35) + rect(-60, 960, 1200, 1200, "#101a38") + cone(330, 540, 30, 330, 520) + ell(330, 1050, 300, 46, AMBER, 0.6);
    s += det({ x: 700, y: 800, s: 1.3, look: -1.2, lookY: 1, tilt: -7, lh: [-66, 150], rh: [66, 150] });
    s += `<rect x="150" y="900" width="390" height="190" rx="40" transform="rotate(-6 345 995)" fill="none" stroke="${PAPER}" stroke-width="10" stroke-dasharray="34 20"/>` + phone({ x: 345, y: 990, s: 0.9, rot: 84, lh: [-120, -50], rh: [124, 40] });
    return zoom(mix(1, 1.06, u), 480, 950, s) + rain(t, 0.3, 45) + vignette() + title(["Two", "Percent"].map((x) => x)).replace(/y="1100"/, 'y="1150"').replace(/y="1240"/, 'y="1290"'); }],
  [3.6, (t, a, b, u) => { // last words
    let s = bg("#6E0F14") + burst(500, 880, "#8E151B", t) + ell(500, 880, 400 + 24 * Math.sin(t * 9), 400 + 24 * Math.sin(t * 9), RED, 0.5);
    s += phone({ x: 500, y: 900, s: 1.75, rot: 5 * Math.sin(t * 1.5), pct: "2%", tear: true, talk: t > CUE.p2 && t < CUE.p2 + 2.05, lh: [-60, 70], rh: mix2([128, 60], [150, -90], ss(4.6, 5, t)) });
    return zoom(mix(1, 1.08, u), 500, 880, s) + vignette(); }],
  [6.4, (t, a, b, u) => { // stay with me
    const fl = t > 8.02 && t < 8.12; let s = bg(fl ? PAPER : "#1B2F66") + city(fl ? INK : "#0C1024", fl ? PAPER : AMBER) + rect(-100, 1330, 1300, 900, INK);
    s += det({ x: 500, y: 845, s: 1.6, noLegs: true, wide: 0.7, lookY: 1, smile: -0.8, tilt: 5 * Math.sin(t * 2), lh: [-58, 150], rh: [58, 150], mid: phone({ x: 0, y: 150, s: 0.52, rot: -12 + 8 * Math.sin(t * 8), noLimbs: true }) });
    return zoom(mix(1, 1.1, u), 500, 900, s) + rain(t, 0.6) + vignette(); }],
  [8.4, (t, a, b, u) => { // the drawer of every cable
    const C = [RED, AMBER, TEAL, PAPER, PURPLE, "#FF8FC0"], o = ss(8.45, 8.7, t), dead = t > CUE.p5 - 0.1; let s = bg("#0F4650") + halftone(-10, 0, 1100, 1920, 0.3) + cone(500, 200, 60, 470, 1000);
    s += det({ x: 500, y: 850, s: 1.4, noLegs: true, wide: dead ? 0 : 0.8 * o, squint: dead ? 0.8 : 0, gasp: !dead && t > 8.7, lh: [-120, dead ? 160 : 60 + 24 * Math.sin(t * 11)], rh: [120, dead ? 160 : 60 + 24 * Math.cos(t * 11)] });
    for (let i = 0; i < 15; i++) {
      const k = ss(8.6 + i * 0.09, 9.2 + i * 0.13, t), x0 = 260 + (i * 37) % 480, dir = hash(i) - 0.5, h = (240 + 250 * hash(i + 20)) * k, w = 10 * Math.sin(t * 3 + i); if (k <= 0) continue;
      const p = [[x0, 1140], [x0 + 70 * dir + w, 1140 - h * 0.45], [x0 + 260 * dir - w, 1140 - h], [x0 + 420 * dir + w, 1140 - h * 0.72], [x0 + 470 * dir, 1140 - h * 0.35]], c = C[i % 6];
      s += path(p, { w: 24, j: 1 }) + path(p, { w: 13, c, j: 1 }) + at(...p[4], 1, dir * 40, poly([[-18, -8], [18, -8], [18, 34], [-18, 34]], { fill: c, w: 6 }) + rect(-10, 34, 20, 18, PAPER));
    }
    if (dead) s += path([[380, 690], [440, 640], [500, 668], [580, 634], [632, 700], [640, 860]], { w: 24 }) + path([[380, 690], [440, 640], [500, 668], [580, 634], [632, 700], [640, 860]], { w: 13, c: RED });
    s += g(`translate(0 ${f(60 * (1 - o))})`, poly([[150, 1130], [850, 1130], [890, 1320], [110, 1320]], { fill: "#6B3A1E", w: 12 }) + oval(500, 1220, 60, 18, { fill: AMBER }) + rect(-60, 1324, 1200, 800, INK, 0.85));
    return zoom(mix(1, 1.06, u), 500, 900, s) + vignette(); }],
  [13.2, (t, a, b, u) => { // the chosen cable
    let s = bg("#B4570F") + burst(640, 700, AMBER, t * 3) + ell(690, 700, 170, 170, "#FFF3C4", 0.75), r = ss(13.2, 13.5, t);
    s += det({ x: 440, y: 930, s: 1.55, look: 0.9, wide: 0.7, smile: 1.5, lh: [-70, 150], rh: mix2([90, 100], [146, -92], r), rb: -1 });
    const h = mix2([580, 1085], [666, 787], r), p = [h, [h[0] + 90, h[1] + 130], [h[0] + 40, h[1] + 270], [h[0] + 130, h[1] + 380]];
    s += path(p, { w: 26 }) + path(p, { w: 14, c: RED }) + at(h[0], h[1], 1.3, 10, poly([[-22, -70], [22, -70], [22, 10], [-22, 10]], { fill: RED }) + poly([[-14, -108], [14, -108], [14, -70], [-14, -70]], { fill: "#C9D3E6" }));
    return zoom(mix(1.05, 1.12, u), 540, 850, s) + vignette(); }],
  [14.6, (t, a, b, u) => { // one in two chance, three attempts
    const bump = (t0) => Math.max(0, 1 - Math.abs(t - t0) / 0.28), push = t < 19.0 ? 0.62 * (bump(15.1) + bump(17.2)) : ss(19.05, 19.4, t), x = 330 + 210 * push;
    const f1 = ss(16.35, 16.8, t), f2 = ss(18.55, 18.95, t), sq = Math.cos(Math.PI * (f1 + f2)), sh = (t > 15.1 && t < 15.25) || (t > 17.2 && t < 17.35) ? Math.sin(t * 100) * 10 : 0, win = t > 19.4;
    let s = bg(win ? "#B4570F" : "#0F4650") + (win ? burst(560, 1040, AMBER, t) : blinds(TEAL, 0.3));
    s += det({ x: 500, y: 830, s: 1.35, noLegs: true, look: 0.3, lookY: 1, squint: win ? 0.75 : 0.35 * f1 + 0.3 * f2, smile: win ? 0 : -0.8 - 0.4 * f1, tilt: 4 * Math.sin(t * 2), lh: [-130, 150], rh: [100, 170] });
    s += rect(-60, 940, 1200, 1200, win ? "#7A3405" : "#0A2C33") + path([[-60, 940], [540, 942], [1140, 940]], { w: 12 });
    s += g(`translate(${f(sh)} 0)`, plugA(x, 1080, Math.abs(sq) < 0.06 ? 0.06 : sq) + poly([[640, 960], [900, 960], [900, 1200], [640, 1200]], { fill: PAPER, w: 14 }) + halftone(790, 966, 104, 228, 0.35) + `<path d="M634 1016H664V1144H634Z" fill="${INK}"/>`);
    if (sh) s += text(520, 950, 130, "CLUNK", AMBER, 1, `stroke="${INK}" stroke-width="20" paint-order="stroke" transform="rotate(-7 520 950)"`);
    if (win && t < 20.1) s += text(520, 950, 130, "CLICK!", PAPER, 1, `stroke="${INK}" stroke-width="20" paint-order="stroke" transform="rotate(-7 520 950)"`);
    return zoom(mix(1, 1.05, u), 500, 950, s) + vignette(); }],
  [21.6, (t, a, b, u) => { // hope
    let s = bg("#C46A0A") + burst(500, 900, AMBER, t) + ell(500, 900, 330, 330, "#FFF3C4", 0.6);
    s += det({ x: 500, y: 845, s: 1.6, noLegs: true, smile: 1.6, tilt: 6 * Math.sin(t * 3), lookY: 1, lh: [-54, 146], rh: [54, 146], mid: phone({ x: 0, y: 140, s: 0.55, rot: 8 * Math.sin(t * 3), noLimbs: true, happy: true, screen: "#FFF3C4" }) });
    for (let i = 0; i < 6; i++) { const q = (t * 0.6 + i / 6) % 1, x = 200 + ((i * 263) % 600); s += at(x, 1160 - q * 480, 0.5 + 0.5 * q, 10 * Math.sin(t * 3 + i), path([[0, 30], [-36, -6], [-20, -34], [0, -16], [20, -34], [36, -6]], { closed: true, fill: RED }), Math.sin(q * Math.PI)); }
    return zoom(mix(1, 1.05, u), 500, 900, s) + vignette(); }],
  [23.8, (t, a, b, u) => { // the switch
    const o = ss(CUE.p12 - 0.05, CUE.p12 + 0.1, t); let s = bg("#0F4650") + halftone(-10, 0, 1100, 1920, 0.35) + cone(500, 100, 60, 520, 1250);
    s += `<rect x="230" y="680" width="540" height="480" rx="36" fill="${PAPER}" stroke="${INK}" stroke-width="14"/>` + ell(270, 720, 11, 11, "#8C93A5") + ell(730, 1120, 11, 11, "#8C93A5");
    const p = [[400, 1040], [400, 1250], [250, 1400], [100, 1700]]; s += path(p, { w: 40 }) + path(p, { w: 24, c: RED });
    s += `<path d="M300 860Q300 800 360 800H440Q500 800 500 860V1000Q500 1050 450 1050H350Q300 1050 300 1000Z" fill="#2B2B3A" stroke="${INK}" stroke-width="12"/>` + path([[340, 900], [460, 900]], { c: "#55556B", w: 10 }) + path([[340, 940], [460, 940]], { c: "#55556B", w: 10 });
    s += `<rect x="590" y="800" width="116" height="210" rx="16" fill="#DAD3C2" stroke="${INK}" stroke-width="11"/>` + rect(601, 808, 94, 98, "#FFFDF4", 1, 8) + rect(601, 906, 94, 96, "#B7AE99", 1, 8);
    s += text(648, 1100, 92, "OFF", RED, o) + (o > 0 ? oval(648, 940, 120 + 200 * (1 - o), 220 + 200 * (1 - o), { c: RED, w: 16 }) : "");
    return zoom(mix(1, 1.18, ss(23.8, 25.8, t)) + 0.1 * o, 600, 930, s) + vignette(); }],
  [27.6, (t, a, b, u) => { // goodbye
    const dead = t > 28.98, off = ss(29.2, 29.6, t); let s = bg("#1B2F66") + city();
    s += rect(-60, 1330, 1200, 900, INK);
    s += det({ x: 560, y: 830, s: 1.45, noHat: off > 0.02, shut: off > 0.5, look: -0.8, lookY: 1, smile: -0.9, tilt: -8 * off, wide: dead ? 0 : 0.6, lh: [-70, 150], rh: off > 0.02 ? mix2([40, -120], [26, 96], off) : [70, 150], rb: off > 0.02 ? 1 : -1 });
    if (off > 0.02) s += at(...mix2([560, 740], [560, 1010], off), 1.45 * 0.9, 10 * off, g("translate(0 60)", hat()));
    s += phone({ x: 285, y: 1010, s: 1.0, rot: dead ? mix(0, -14, ss(28.98, 29.3, t)) : 0, pct: dead ? "" : "0%", flat: true, dead, talk: t > CUE.p13 && t < CUE.p13 + 0.9, lh: dead ? [-90, 96] : [-128, 20], rh: dead ? [90, 96] : [128, 20] });
    return zoom(mix(1, 1.06, u), 480, 900, s) + rain(t, 0.6) + vignette() + stamp(t, 30.05, "Case", "Cold"); }],
];
window.drawArt = film(SHOTS, DUR);
})();
