// Stick-figure art. Every drawing is a pure function of film time t (seconds),
// so any frame can be sought and re-rendered identically.
(function () {
  const INK = "#1b1b1b", BG = "#FFFFFF", BLUE = "#1F5EFF", RED = "#F2453D", MOUTH = "#7A1E2C", TONGUE = "#FF8FA0";
  // Cast: skin, hair and shirt colours stay with a character in every scene
  const HERO = { skin: "#FFD9B0", hc: "#C4561E", shirt: "#FF9838" }, ANA = { skin: "#C98A5E", hc: "#3A2230", shirt: "#F2628F" },
    SAM = { skin: "#FFE0C4", hc: "#D98A00", shirt: "#35B57C" }, BOSS = { skin: "#8D5A3B", hc: "#5B2A86", shirt: "#8E6BE8" },
    PROF = { skin: "#FFD9B0", hc: "#7D8AA5" }, DOC = { skin: "#A86F48", hc: "#B3261E" };
  const hex = (a, b, u) => "#" + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), u)).toString(16).padStart(2, "0")).join("");
  let T = 0, boil = 0, n = 0;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
  const mix = (a, b, u) => a + (b - a) * u;
  const mix2 = (p, q, u) => [mix(p[0], q[0], u), mix(p[1], q[1], u)];
  const back = (a, b, t) => { const u = clamp((t - a) / (b - a)) - 1; return u === -1 ? 0 : 1 + 2.7 * u * u * u + 1.7 * u * u; };
  // yawn / gesture envelope: up, hold, down
  const env = (t, t0, up = 0.7, hold = 0.8, down = 0.55) => ss(t0, t0 + up, t) * (1 - ss(t0 + up + hold, t0 + up + hold + down, t));
  const rnd = (k) => { const x = Math.sin(k * 127.1 + boil * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
  const jit = (p, a) => [p[0] + rnd(++n) * a, p[1] + rnd(++n) * a];
  const f = (v) => v.toFixed(1);

  function d(pts, closed, a = 3) {
    const q = pts.map((p) => jit(p, a)), L = q.length;
    const at = (i) => (closed ? q[(i + L) % L] : q[clamp(i, 0, L - 1)]);
    let s = `M${f(q[0][0])} ${f(q[0][1])}`;
    for (let i = 0; i < (closed ? L : L - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      s += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return s + (closed ? "Z" : "");
  }
  const path = (pts, o = {}) =>
    `<path d="${d(pts, o.closed, o.j)}" fill="${o.fill || "none"}" stroke="${o.c || INK}" stroke-width="${o.w || 9}" opacity="${o.o ?? 1}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const seg = (pts, o = {}) => pts.slice(1).map((p, i) => path([pts[i], p], o)).join("");
  const poly = (pts, o = {}) => {
    const q = pts.map((p) => jit(p, 3));
    return `<path d="M${q.map((p) => f(p[0]) + " " + f(p[1])).join("L")}Z" fill="${o.fill || BG}" stroke="${o.c || INK}" stroke-width="${o.w || 9}" stroke-linejoin="round"/>`;
  };
  const oval = (x, y, rx, ry, o = {}) => {
    const p = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.push([x + rx * Math.cos(a), y + ry * Math.sin(a)]); }
    return path(p, { closed: true, j: Math.min(3, rx / 8), ...o });
  };
  const g = (tr, s, o = 1) => `<g transform="${tr}" opacity="${o}">${s}</g>`;
  const text = (x, y, size, s, o = 1, c = INK, rot = 0) =>
    `<text x="${x}" y="${y}" font-family="Kalam" font-weight="700" font-size="${size}" text-anchor="middle" fill="${c}" opacity="${o}" transform="rotate(${rot} ${x} ${y})">${s}</text>`;

  function arm(sh, hand, bend, o) {
    const L = 82, dx = hand[0] - sh[0], dy = hand[1] - sh[1], D = Math.min(Math.hypot(dx, dy), 2 * L - 1) || 1;
    const h = Math.sqrt(L * L - (D * D) / 4), k = Math.hypot(dx, dy) || 1;
    const e = [sh[0] + (dx / k) * (D / 2) - (dy / k) * h * bend, sh[1] + (dy / k) * (D / 2) + (dx / k) * h * bend];
    return path([sh, mix2(sh, e, 0.85), mix2(e, hand, 0.15), hand], o);
  }

  // Face centred on 0,0 with radius r=60
  function face(o) {
    const Y = o.yawn || 0, lx = (o.look || 0) * 9, ly = (o.lookY || 0) * 7;
    const blink = o.blink ?? ((T + 1.3 + (o.seed || 0) * 0.77) % 2.9 < 0.13 ? 1 : 0);
    const droop = o.droop || 0; let s = "";
    const ry = 60 + 12 * Y;
    s += oval(0, 4 * Y, 60, ry, { fill: o.skin || BG }) + [-1, 1].map((k) => `<ellipse cx="${k * 38}" cy="${f(16 + 6 * Y)}" rx="11" ry="7" fill="#FF6F6F" opacity=".45"/>`).join("");
    for (const k of [-1, 1]) {
      const x = k * 22 + lx, y = -10 + ly - 6 * Y;
      if (Y > 0.35) s += path([[x - 11, y + 3], [x, y - 7], [x + 11, y + 3]], { w: 7, j: 1.5 });
      else if (blink || droop > 0.95) s += path([[x - 11, y], [x, y + 6], [x + 11, y]], { w: 7, j: 1.5 });
      else {
        s += `<ellipse cx="${f(x)}" cy="${f(y + 3 * droop)}" rx="7" ry="${f(9 * (1 - 0.55 * droop))}" fill="${INK}"/>`;
        if (droop > 0.25) s += path([[x - 13, y - 5 + 4 * droop], [x + 13, y - 5 + 4 * droop]], { w: 6, j: 1.5 });
      }
      if (o.glasses) s += oval(x, y, 19, 18, { w: 5, c: BLUE });
      const by = y - 24 - 9 * Y - 8 * (o.brow || 0);
      if (o.brow !== undefined || Y > 0.1) s += path([[x - 12, by + k * (o.angry || 0) * -7], [x + 12, by + k * (o.angry || 0) * 7]], { w: 6, j: 1.5 });
    }
    if (o.glasses) s += path([[-3 + lx, -10 + ly - 6 * Y], [3 + lx, -10 + ly - 6 * Y]], { w: 5, j: 1 });
    if (Y > 0.06) s += oval(lx * 0.6, 24 + 10 * Y, 10 + 12 * Y, 3 + 25 * Y, { fill: MOUTH, w: 6 }) + (Y > 0.6 ? `<ellipse cx="${f(lx * 0.6)}" cy="${f(24 + 26 * Y)}" rx="12" ry="7" fill="${TONGUE}"/>` : "");
    else if (o.talk) s += oval(lx * 0.6, 26, 13, 3 + 10 * Math.abs(Math.sin(T * 11 + (o.seed || 0))), { fill: MOUTH, w: 6 });
    else { const m = (o.smile || 0) * 9; s += path([[-15 + lx, 26 - m * 0.6], [lx, 26 + m * 0.6], [15 + lx, 26 - m * 0.6]], { w: 7, j: 1.5 }); }
    const hy = -10 * Y;
    if (o.hair === "bun") s += oval(0, -76 + hy, 19, 17, { fill: o.hc, w: 5 }) + path([[-46, -40 + hy], [0, -60 + hy], [46, -40 + hy]], { w: 11, c: o.hc });
    if (o.hair === "spikes") for (const k of [-2, -1, 0, 1, 2]) s += path([[k * 16, -58 + Math.abs(k) * 5 + hy], [k * 21, -84 + Math.abs(k) * 7 + hy]], { w: 9, c: o.hc });
    if (o.hair === "tuft") s += path([[-2, -60 + hy], [4, -82 + hy], [18, -78 + hy]], { w: 9, c: o.hc }) + path([[2, -60 + hy], [-10, -78 + hy]], { w: 9, c: o.hc });
    if (o.hair === "bob") s += path([[-58, 26], [-68, -20 + hy], [-36, -62 + hy], [0, -70 + hy], [36, -62 + hy], [68, -20 + hy], [58, 26]], { w: 19, c: o.hc });
    if (o.hair === "wild") for (const k of [-1, 1]) s += path([[k * 50, -32], [k * 78, -44], [k * 66, -22], [k * 88, -14], [k * 62, 2]], { w: 9, c: o.hc });
    return s;
  }

  // Figure: x,y is the neck; hands are local coordinates.
  function fig(o) {
    const Y = o.yawn || 0, br = Math.sin(T * 2.2 + (o.seed || 0)) * 2.5; let s = "";
    const hip = [0, o.seated ? 145 : 185];
    if (o.legs) s += path([hip, [-26, 275], [-34, 370]], {}) + path([hip, [26, 275], [34, 370]], {}) + path([[-34, 370], [-58, 372]], {}) + path([[34, 370], [58, 372]], {});
    if (o.coat) s += poly([[-34, 14], [34, 14], [62, 232], [-62, 232]], { w: 8 }) + path([[0, 40], [0, 230]], { w: 5 }) + path([[22, 110], [44, 110]], { w: 5 });
    else s += path([[0, 0], [hip[0] * 0.4, 90], hip], {});
    if (o.shirt) s += poly([[-30, 12], [30, 12], [38, 148], [-38, 148]], { fill: o.shirt, w: 8 });
    if (o.tie) s += poly([[-9, 18], [9, 18], [17, 84], [0, 104], [-17, 84]], { fill: BLUE, c: BLUE, w: 4 });
    const head = g(`translate(0 ${f(-62 + br - 6 * Y)}) rotate(${f(o.tilt || 0)} 0 50)`, face(o));
    const ls = [o.coat || o.shirt ? -29 : -4, 26 + br], rs = [o.coat || o.shirt ? 29 : 4, 26 + br];
    const arms = arm(ls, o.lh || [-52, 150], o.lb ?? 1, {}) + arm(rs, o.rh || [52, 150], o.rb ?? -1, {});
    s += o.armsBehind ? arms + head : head + arms;
    return g(`translate(${f(o.x)} ${f(o.y)}) scale(${o.s || 1})`, s);
  }

  // A yawn: one blue curl of breath travelling from a to b
  function wisp(a, b, u, o = {}) {
    if (u <= 0 || u >= 1) return "";
    const pts = [], hd = u * 1.6, r = (o.r || 34) * 1.75, k = o.loops || 2;
    for (let i = 0; i <= 40; i++) {
      const v = hd - 0.6 + (i / 40) * 0.6; if (v < 0 || v > 1) continue;
      const m = mix2(a, b, v), an = v * Math.PI * 2 * k, q = r * Math.sin(v * Math.PI);
      pts.push([m[0] + Math.sin(an) * q, m[1] - (o.arc || 90) * Math.sin(v * Math.PI) + (1 - Math.cos(an)) * q]);
    }
    return pts.length > 2 ? path(pts, { c: BLUE, w: o.w || 11, j: 1.5 }) : "";
  }

  const clock = (x, y, h, Y = 0) => {
    let s = oval(0, 0, 62, 62 + 6 * Y, { fill: "#7FD9D2" });
    if (Y > 0.05) return g(`translate(${x} ${y})`, s + path([[-32, -14], [-22, -22], [-12, -14]], { w: 6, j: 1 }) + path([[12, -14], [22, -22], [32, -14]], { w: 6, j: 1 }) + oval(0, 20, 8 + 9 * Y, 3 + 20 * Y, { fill: MOUTH, w: 5 }));
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; s += path([[46 * Math.cos(a), 46 * Math.sin(a)], [53 * Math.cos(a), 53 * Math.sin(a)]], { w: 5, j: 1 }); }
    const m = h * Math.PI * 2, hh = m / 12 + 4.4;
    s += path([[0, 0], [38 * Math.sin(m), -38 * Math.cos(m)]], { w: 6, j: 1 }) + path([[0, 0], [24 * Math.sin(hh), -24 * Math.cos(hh)]], { w: 8, j: 1 });
    return g(`translate(${x} ${y})`, s);
  };
  const board = (u) => {
    let s = poly([[-125, -120], [125, -120], [125, 70], [-125, 70]]) + path([[-70, 70], [-100, 300]]) + path([[70, 70], [100, 300]]);
    s += path([[-95, -90], [-95, 42], [98, 42]], { w: 6 });
    const pts = []; for (let i = 0; i <= 14 * u; i++) pts.push([-80 + i * 12, -10 + (i % 2 ? 5 : -5)]);
    return s + (pts.length > 1 ? path(pts, { w: 8, c: RED }) : "");
  };
  const table = (y) => poly([[60, y], [1020, y], [1060, y + 56], [20, y + 56]], { fill: "#D08F55" }) + path([[130, y + 56], [130, y + 330]]) + path([[950, y + 56], [950, y + 330]]);
  const mug = (x, y) => poly([[x - 24, y - 48], [x + 24, y - 48], [x + 20, y], [x - 20, y]], { w: 7, fill: RED }) + path([[x + 24, y - 38], [x + 44, y - 26], [x + 22, y - 12]], { w: 7 });
  const floor = (y, c) => `<rect x="-300" y="${y}" width="1700" height="900" fill="${c}"/>` + path([[70, y], [400, y + 3], [700, y - 2], [1010, y]], { w: 7 });
  const zoom = (s, k, cx = 540, cy = 1000) => g(`translate(${cx} ${cy}) scale(${k.toFixed(4)}) translate(${-cx} ${-cy})`, s);
  const settle = (t, t0) => 1 + 0.06 * (1 - ss(t0, t0 + 0.4, t));

  // 1. The boring meeting -------------------------------------------------
  function meeting(t, w) {
    // w: yawn amounts {hero, left, right, boss, clock}
    const nod = 5 * Math.sin(t * 1.7), Y = w.hero, wag = Math.sin(t * 7) * 14 * (1 - w.boss);
    let s = floor(1640, "#F3C27A") + clock(800, 735, t * 0.5, w.clock);
    s += g("translate(285 835)", board(ss(-0.6, 2.4, t % 16)));
    s += fig({ x: 620, y: 830, s: 0.92, hair: "bob", seed: 1, ...BOSS, armsBehind: w.boss > 0.4, talk: w.boss < 0.05, yawn: w.boss, tilt: -6 * w.boss, look: -0.4 * (1 - w.boss), lh: mix2([-105, 30 + wag], [-92, -125], w.boss), rh: mix2([52, 140], [92, -125], w.boss), legs: true });
    s += fig({ x: 215, y: 1190, seated: true, seed: 2, hair: "bun", ...ANA, droop: 0.6 * (1 - w.left), yawn: w.left, tilt: 8 - 14 * w.left, look: 0.5 * (1 - w.left), lh: [-70, 118], rh: mix2([62, 118], [66, -34], w.left), rb: mix(-1, 1, w.left) });
    s += fig({ x: 760, y: 1190, seated: true, seed: 3, hair: "spikes", ...SAM, droop: 0.7 * (1 - w.right), yawn: w.right, tilt: -8 + 14 * w.right, look: -0.5 * (1 - w.right), rh: [70, 118], lh: mix2([-62, 118], [-66, -34], w.right), lb: mix(1, -1, w.right) });
    s += fig({ x: 480, y: 1150, s: 1.18, seated: true, seed: 0, hair: "tuft", ...HERO, tie: true, armsBehind: Y > 0.3, droop: 0.75 * (1 - Y), yawn: Y, tilt: mix(12 + nod * 0.6, -6, Y), lh: mix2([-66, 128], [-112, -140], Y), rh: mix2([62, -30], [112, -140], Y), lb: 1, rb: mix(1, -1, Y) });
    s += table(1310);
    s += mug(340, 1334) + poly([[590, 1322], [710, 1322], [725, 1350], [575, 1350]], { w: 6 });
    return s;
  }
  function s1(t) { return zoom(meeting(t, { hero: 0.9 * ss(2.35, 3.0, t), left: 0, right: 0, boss: 0, clock: 0 }), mix(1, 1.09, t / 3), 490, 1080); }

  // 2. Contagious ---------------------------------------------------------
  function s2(t) {
    const a = 0.9 * (1 - ss(4.1, 4.7, t)) + 0.1 * ss(3, 3.3, t) * (1 - ss(4.1, 4.7, t)), b = env(t, 6.75, 0.6, 0.9, 0.5);
    const saw = ss(5.75, 6.0, t), bob = 6 * Math.sin(t * 2);
    let s = floor(1610, "#8FD6B8");
    s += fig({ x: 290, y: 1000, s: 1.6, armsBehind: a > 0.3, seed: 0, hair: "tuft", ...HERO, tie: true, legs: true, yawn: a, droop: 0.35, tilt: -8 * a + 3 * (1 - a), look: 0.7 * (1 - a), smile: 0.8 * (1 - a), lh: mix2([-46, 150], [-108, -135], a), rh: mix2([46, 150], [108, -135], a) });
    s += fig({ x: 690, y: 1000, s: 1.6, seed: 5, hair: "bun", ...ANA, legs: true, yawn: b, tilt: 7 * b - 4 * saw * (1 - b), look: -1 * saw * (1 - b), smile: 0.4 * (1 - saw), brow: saw * (1 - b) * 0.9, droop: 0.35 * ss(8, 8.4, t), blink: t > 5.7 && t < 6.7 ? 0 : undefined, lh: mix2([-46, 150], [-67, -34], b), rh: [46, 150], lb: mix(1, -1, b) });
    s += wisp([300, 960], [655, 930], (t - 3.7) / 2.9, { arc: 190, r: 46 });
    s += wisp([690, 960], [520, 880], (t - 7.5) / 1.5, { arc: 120, r: 46 });
    const R = 1500 * Math.pow(ss(8.45, 9.0, t), 2);
    if (R > 1) s += `<circle cx="540" cy="880" r="${f(R)}" fill="${BLUE}"/>`;
    return zoom(s, settle(t, 3));
  }

  // 3. Cooling the brain ----------------------------------------------------
  function s3(t) {
    const Y = env(t, 10.3, 0.55, 1.5, 0.5), cool = ss(11.0, 12.2, t), hot = 1 - cool, cx = 450, cy = 1010;
    const r = 235, wob = hot * Math.sin(t * 30) * 2.5; let s = "";
    let h = path([[-70, r - 20], [-74, r + 110], [0, r + 150], [74, r + 110], [70, r - 20]], { w: 13, fill: HERO.skin }) + path([[-74, r + 92], [-250, r + 170], [-330, r + 420], [-360, r + 900], [360, r + 900], [330, r + 420], [250, r + 170], [74, r + 92], [0, r + 135]], { w: 13, fill: HERO.shirt, closed: true });
    h += poly([[-22, r + 120], [22, r + 120], [44, r + 300], [0, r + 350], [-44, r + 300]], { fill: BLUE, c: BLUE });
    h += oval(0, 14 * Y, r, r + 22 * Y, { fill: HERO.skin, w: 14 });
    const brain = [[-150, -58], [-158, -110], [-120, -158], [-62, -172], [-20, -190], [30, -186], [72, -172], [124, -152], [158, -106], [148, -58], [90, -44], [30, -52], [-30, -44], [-90, -48]];
    const bd = d(brain, true, 4), top = mix(-30, -200, cool);
    h += `<clipPath id="bc"><path d="${bd}"/></clipPath><path d="${bd}" fill="#FF9DB4"/><g clip-path="url(#bc)"><rect x="-200" y="${f(top)}" width="400" height="260" fill="${BLUE}"/></g><path d="${bd}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>`;
    const fc = cool > 0.6 ? BG : INK;
    h += path([[0, -186], [6, -130], [-6, -90], [0, -50]], { w: 7, c: fc });
    for (const k of [-1, 1]) h += path([[k * 120, -132], [k * 84, -118], [k * 96, -92], [k * 50, -88]], { w: 7, c: fc }) + path([[k * 36, -160], [k * 52, -138], [k * 34, -120]], { w: 7, c: fc });
    for (const k of [-1, 1]) {
      const x = k * 78;
      if (Y > 0.3) h += path([[x - 34, 24], [x, 2], [x + 34, 24]], { w: 12 });
      else if (t > 12.1) h += path([[x - 32, 18], [x, -4], [x + 32, 18]], { w: 12 });
      else h += `<ellipse cx="${x}" cy="24" rx="15" ry="11" fill="${INK}"/>` + path([[x - 32, 10], [x + 32, 10]], { w: 11 });
    }
    if (Y > 0.05) h += oval(0, 118 + 14 * Y, 26 + 34 * Y, 6 + 66 * Y, { fill: MOUTH, w: 10 }) + (Y > 0.5 ? `<ellipse cx="0" cy="${f(118 + 58 * Y)}" rx="34" ry="${f(18 * Y)}" fill="${TONGUE}"/>` : "");
    else { const m = t > 12 ? 20 : -10; h += path([[-46, 122 - m], [0, 122 + m * 0.6], [46, 122 - m]], { w: 12 }); }
    h = path([[-34, -r + 6], [-6, -r - 52], [30, -r - 44]], { w: 24, c: HERO.hc }) + path([[6, -r + 6], [-34, -r - 40]], { w: 24, c: HERO.hc }) + h;
    s += g(`translate(${f(cx + wob)} ${cy}) rotate(${f(-3 * Y)})`, h);
    // heat lines and sweat, fading as the brain cools
    if (hot > 0.02) for (let i = 0; i < 5; i++) {
      const x = cx - 180 + i * 90, up = ((t * 0.9 + i * 0.37) % 1) * 34, y = cy - r - 34 + Math.abs(i - 2) * 26 - up;
      s += path([[x, y], [x + 13, y - 20], [x - 11, y - 42], [x + 6, y - 64]], { w: 11, c: RED, o: hot * (1 - up / 60) });
    }
    if (hot > 0.3) { const q = (t * 0.8) % 1; s += path([[cx - 215, cy - 60 + q * 150], [cx - 230, cy - 32 + q * 150], [cx - 214, cy - 22 + q * 150], [cx - 200, cy - 32 + q * 150]], { closed: true, w: 7, fill: "#8CCBFF", o: hot * (1 - q) }); }
    // cool air in
    for (let i = 0; i < 4; i++) s += wisp([[60, 1130], [790, 1480], [90, 1420], [620, 1560]][i], [cx, cy + 140], (t - 10.6 - i * 0.24) / 1.1, { arc: 30 + i * 12, r: 34, w: 12 });
    // thermometer
    const lv = mix(-250, -70, cool), th = `<rect x="-24" y="-290" width="48" height="300" rx="24" fill="${BG}" stroke="${INK}" stroke-width="9"/><rect x="-9" y="${f(lv)}" width="18" height="${f(30 - lv)}" rx="6" fill="${hex(RED, BLUE, cool)}"/>` + oval(0, 32, 42, 42, { fill: hex(RED, BLUE, cool) }) + [0, 1, 2, 3].map((i) => path([[36, -240 + i * 55], [56, -240 + i * 55]], { w: 6, j: 1.5 })).join("");
    s += g(`translate(770 1130) scale(${back(9.35, 9.75, t).toFixed(3)})`, th);
    s = zoom(s, mix(1, 1.04, ss(9, 13, t)), cx, cy);
    const R = 1500 * Math.pow(1 - ss(9.0, 9.4, t), 2);
    if (R > 1) s += `<circle cx="540" cy="880" r="${f(R)}" fill="${BLUE}"/>`;
    return s;
  }

  // Scientists ------------------------------------------------------------
  const bubble = (x, y, k, tail, inner) => k <= 0 ? "" : g(`translate(${x} ${y}) scale(${k.toFixed(3)})`,
    path([[-112, 0], [-84, -66], [0, -84], [84, -66], [112, 0], [84, 62], [0, 78], [-84, 62]], { closed: true, fill: BG, w: 8 }) + path([[tail * 6, 80], [tail * 34, 122], [tail * 40, 70]], { w: 8, fill: BG }) + inner);
  function lab(t, o) {
    const A = Math.sin(t * 9) * 16, B = Math.sin(t * 8 + 2) * 16, ya = o.ya || 0, yb = o.yb || 0, sh = o.shrug || 0;
    let s = floor(1610, "#C3B2F0");
    s += poly([[415, 1400], [585, 1400], [600, 1434], [400, 1434]], { w: 8, fill: "#FFC93C" }) + path([[500, 1434], [500, 1606]]);
    s += path([[482, 1290], [482, 1330], [448, 1396], [552, 1396], [518, 1330], [518, 1290]], { w: 8, fill: BG }) + poly([[470, 1362], [530, 1362], [546, 1390], [454, 1390]], { w: 4, fill: "#35B57C", c: "#35B57C" });
    s += fig({ x: 245, y: 1080, s: 1.4, armsBehind: ya > 0.4, seed: 7, hair: "wild", ...PROF, glasses: true, coat: true, legs: true, talk: o.ta, yawn: ya, look: 0.9 * (1 - ya), brow: 0.2, angry: ya || sh ? 0 : 0.8, tilt: 4 - 10 * ya, lh: mix2(mix2([-70, 150], [-105, 40], sh), [-110, -130], ya), rh: mix2(mix2([112, 40 + (o.ta ? A : 30)], [105, 40], sh), [105, -130], ya) });
    s += fig({ x: 745, y: 1080, s: 1.4, seed: 9, hair: "bun", ...DOC, glasses: true, coat: true, legs: true, talk: o.tb, yawn: yb, look: -0.9 * (1 - yb), brow: 0.2, angry: yb || sh ? 0 : 0.8, tilt: -4 + 10 * yb, rh: mix2([70, 150], [105, 40], sh), lh: mix2(mix2([-112, 40 + (o.tb ? B : 30)], [-105, 40], sh), [-67, -34], yb), lb: mix(1, -1, yb) });
    return s;
  }
  function s3b(t) {
    let s = lab(t, { ta: t < 14.35, tb: t > 14.2 });
    const snow = [0, 1, 2].map((i) => { const a = (i * Math.PI) / 3; return [0, 1].map((h) => { const b = a + h * Math.PI, q = (R, da) => [R * Math.cos(b + da), R * Math.sin(b + da)]; return path([[0, 0], q(52, 0)], { c: BLUE, w: 8, j: 1.5 }) + path([q(46, 0.42), q(28, 0), q(46, -0.42)], { c: BLUE, w: 7, j: 1 }); }).join(""); }).join("");
    s += bubble(290, 775, back(13.15, 13.45, t), -1, snow) + bubble(618, 770, back(14.2, 14.5, t), 1, text(0, 34, 104, "?", 1, RED));
    return zoom(s, settle(t, 12.75) * mix(1, 1.03, ss(12.75, 16, t)));
  }

  // 4. The whole room --------------------------------------------------------
  const H = 16.35;
  function s4(t) {
    const w = { hero: env(t, H, 0.7, 2.6, 0.7), left: env(t, H + 1.25, 0.6, 1.6, 0.6), right: env(t, H + 1.55, 0.6, 1.2, 0.6), boss: env(t, H + 1.95, 0.6, 1.2, 0.6), clock: ss(H + 2.7, H + 3.2, t) };
    let s = meeting(t, w);
    s += wisp([480, 1090], [215, 1120], (t - H - 0.5) / 1.3, { arc: 60, r: 34 }) + wisp([480, 1090], [760, 1120], (t - H - 0.75) / 1.3, { arc: 60, r: 34 });
    s += wisp([490, 1080], [620, 790], (t - H - 1.05) / 1.4, { arc: 20, r: 44 }) + wisp([620, 780], [800, 750], (t - H - 2.1) / 1.2, { arc: 60, r: 30 });
    const L = [["y", 330, 604, 70], ["a", 385, 590, 82], ["a", 444, 575, 96], ["a", 508, 560, 110], ["a", 578, 545, 122], ["w", 662, 530, 132], ["n", 748, 515, 138]];
    L.forEach((l, i) => { const a = H + 0.35 + i * 0.13, k = ss(a, a + 0.15, t) * (1 - ss(H + 3.9, H + 4.2, t)); if (k > 0) s += text(l[1], l[2] + 14 * (1 - k) + 5 * Math.sin(t * 4 + i), l[3], l[0], k, BLUE, -6); });
    return zoom(s, settle(t, 16) * mix(1.09, 1, ss(16, 18.6, t)), 490, 1080);
  }

  // 5. Payoff, then end card ---------------------------------------------------
  function s5(t) {
    const ya = ss(22.1, 22.75, t), yb = ss(22.3, 22.95, t);
    return zoom(lab(t, { shrug: ss(21.1, 21.4, t), ya, yb, ta: 0, tb: 0 }), settle(t, 21));
  }
  function s6(t) {
    const br = 5 * Math.sin((t - 23) * 2.6); let s = floor(1640, "#8FB4F2");
    s += path([[270, 1306], [300, 1200], [400, 1150], [600, 1150], [700, 1200], [730, 1306]], { w: 13, fill: HERO.shirt });
    s += table(1310);
    s += g(`translate(500 ${f(1190 - br)}) rotate(7) scale(1.75)`, face({ ...HERO, hair: "tuft", blink: 1, smile: 0.9 }));
    s += path([[268, 1306], [360, 1322], [500, 1304], [640, 1288]], { w: 13 }) + path([[732, 1306], [640, 1322], [500, 1304], [360, 1288]], { w: 13 });
    s += poly([[560, 1330], [588, 1330], [598, 1424], [574, 1456], [550, 1424]], { fill: BLUE, c: BLUE, w: 4 });
    s += mug(850, 1336);
    for (let i = 0; i < 3; i++) { const u = ((t - 22.95) * 0.55 + i / 3) % 1; s += text(640 + 24 * Math.sin(u * 5) + u * 70, 1060 - u * 260, 50 + 60 * u, "z", Math.sin(u * Math.PI), BLUE, -8); }
    const u = ss(23.75, 24.15, t);
    if (u > 0) { const p = []; for (let i = 0; i <= 12 * u; i++) p.push([222 + i * 47, 578 + (i % 2 ? 7 : -3)]); if (p.length > 1) s += path(p, { c: BLUE, w: 12 }); }
    return zoom(s, settle(t, 22.95));
  }

  window.drawArt = function (svg, t) {
    T = t; boil = Math.floor(t * 7 + 1e-6) % 50; n = 0;
    const wall = t < 3 || (t >= 16 && t < 21) ? "#FFEDB5" : t < 9 ? "#D2F3E4" : t < 12.75 ? hex("#FFD0BF", "#CFE6FF", ss(11, 12.2, t)) : t < 22.95 ? "#E9E0FF" : "#CFE0FF";
    svg.innerHTML = `<rect width="1080" height="1920" fill="${wall}"/>` + (t < 3 ? s1(t) : t < 9 ? s2(t) : t < 12.75 ? s3(t) : t < 16 ? s3b(t) : t < 21 ? s4(t) : t < 22.95 ? s5(t) : s6(t));
  };
})();
