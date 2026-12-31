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
