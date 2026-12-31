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
