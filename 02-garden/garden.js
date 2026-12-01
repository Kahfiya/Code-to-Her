(() => {
  "use strict";

  const BG_COLOR = "#04050a";
  const FONT_FAMILY = '"Consolas", "Cascadia Mono", "Courier New", monospace';
  const params = new URLSearchParams((window.location && window.location.search) || "");
  const isPreview = params.get("preview") === "1";
  const colorChoice = (params.get("color") || "default").toLowerCase();
  const demoT = parseFloat(params.get("t") || "");
  const rawName = (params.get("to") || params.get("name") || "").trim().slice(0, 32);

  const QUOTE_LINE_1 = rawName
    ? `If I had a single flower for every time I think about ${rawName}, I could walk forever in my garden.`
    : "If I had a single flower for every time I think about you, I could walk forever in my garden.";
  const QUOTE_LINE_2 = rawName
    ? `this is what happens when I hyperfixate — blooming forever for ${rawName} ♥`
    : "this is what happens when I hyperfixate lmao — blooming forever for u ♥";

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const R = createRng(303777);
  const uniform = (a, b) => a + R() * (b - a);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const easeInOut = (x) => {
    const c = clamp(x, 0, 1);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  };
  const easeOutBack = (x) => {
    const c = clamp(x, 0, 1);
    const u = c - 1;
    return 1 + 2.1 * u * u * u + 1.1 * u * u;
  };

  const STEM = 0;
  const WRAP = 1;
  const WRAP_WHITE = 2;
  const LEAF = 3;
  const RED = 4;
  const GOLD = 5;
  const CORAL = 6;
  const PINK = 7;
  const INDIGO = 8;
  const CREAM = 9;
  const CENTER = 10;

  // High-contrast solid horizontal ASCII strokes matching video density & volume
  const RAMPS = {
    [STEM]: " .+*%o",
    [WRAP]: " :-==xX%#",
    [WRAP_WHITE]: " :=*#%@@@",
    [LEAF]: " --==xxXX#",
    [RED]: " :-=+*#%@8",
    [GOLD]: " :-=xX%@#O",
    [CORAL]: " :-=+*#%@8",
    [PINK]: " :-=+xX%#@",
    [INDIGO]: " :-=+*#%@",
    [CREAM]: " :-=+*#%@8",
    [CENTER]: " .oO@8#",
  };

  const PALETTES = {
    [STEM]: ["#14532d", "#166534", "#15803d", "#22c55e", "#4ade80"],
    [WRAP]: ["#9f1239", "#be123c", "#f43f5e", "#fb7185", "#fda4af"],
    [WRAP_WHITE]: ["#cbd5e1", "#e2e8f0", "#f8fafc", "#ffffff"],
    [LEAF]: ["#15803d", "#16a34a", "#22c55e", "#4ade80", "#86efac"],
    [RED]: ["#7f1d1d", "#b91c1c", "#ef4444", "#f87171", "#fecaca"],
    [GOLD]: ["#92400e", "#d97706", "#f59e0b", "#fbbf24", "#fde047", "#fef9c3"],
    [CORAL]: ["#9a3412", "#ea580c", "#fb923c", "#fdba74", "#ffedd5"],
    [PINK]: ["#831843", "#db2777", "#ec4899", "#f472b6", "#fbcfe8"],
    [INDIGO]: ["#3b0764", "#6d28d9", "#7c3aed", "#8b5cf6", "#c4b5fd", "#f3e8ff"],
    [CREAM]: ["#94a3b8", "#cbd5e1", "#e2e8f0", "#f8fafc", "#ffffff"],
    [CENTER]: ["#92400e", "#f59e0b", "#fbbf24", "#fef08a"],
  };

  const GARDEN_COLOR_THEMES = {
    crimson: {
      wrap: ["#7f1d1d", "#b91c1c", "#dc2626", "#f87171", "#fecaca"],
      blooms: [
        ["#7f1d1d", "#b91c1c", "#dc2626", "#ef4444", "#fca5a5"],
        ["#881337", "#be123c", "#e11d48", "#fb7185", "#fecdd3", "#ffe4e6"],
        ["#991b1b", "#dc2626", "#f87171", "#fca5a5", "#fee2e2"],
      ],
    },
    pink: {
      wrap: ["#831843", "#be185d", "#ec4899", "#f9a8d4", "#fce7f3"],
      blooms: [
        ["#9d174d", "#db2777", "#ec4899", "#f472b6", "#fbcfe8"],
        ["#831843", "#be185d", "#f472b6", "#f9a8d4", "#fce7f3", "#fdf2f8"],
        ["#9f1239", "#e11d48", "#fb7185", "#fda4af", "#ffe4e6"],
      ],
    },
    lilac: {
      wrap: ["#4c1d95", "#6d28d9", "#8b5cf6", "#c4b5fd", "#ede9fe"],
      blooms: [
        ["#4c1d95", "#6d28d9", "#7c3aed", "#a78bfa", "#ddd6fe"],
        ["#701a75", "#a21caf", "#c026d3", "#e879f9", "#f5d0fe", "#fae8ff"],
        ["#5b21b6", "#8b5cf6", "#c084fc", "#d8b4fe", "#f3e8ff"],
      ],
    },
    blue: {
      wrap: ["#1e3a8a", "#1d4ed8", "#3b82f6", "#93c5fd", "#dbeafe"],
      blooms: [
        ["#1e3a8a", "#1d4ed8", "#2563eb", "#60a5fa", "#bfdbfe"],
        ["#0c4a6e", "#0284c7", "#0ea5e9", "#38bdf8", "#7dd3fc", "#e0f2fe"],
        ["#1e40af", "#3b82f6", "#60a5fa", "#93c5fd", "#eff6ff"],
      ],
    },
    gold: {
      wrap: ["#78350f", "#b45309", "#d97706", "#fbbf24", "#fef08a"],
      blooms: [
        ["#92400e", "#d97706", "#f59e0b", "#fbbf24", "#fef08a"],
        ["#78350f", "#b45309", "#f59e0b", "#fde047", "#fef9c3", "#fefce8"],
        ["#b45309", "#ea580c", "#fb923c", "#fdba74", "#ffedd5"],
      ],
    },
    sunset: {
      wrap: ["#9a3412", "#c2410c", "#ea580c", "#fb923c", "#fed7aa"],
      blooms: [
        ["#9a3412", "#ea580c", "#f97316", "#fb923c", "#ffedd5"],
        ["#9f1239", "#e11d48", "#fb7185", "#fda4af", "#fecdd3", "#fff1f2"],
        ["#b45309", "#d97706", "#fbbf24", "#fde68a", "#fef3c7"],
      ],
    },
  };
  if (GARDEN_COLOR_THEMES[colorChoice]) {
    const th = GARDEN_COLOR_THEMES[colorChoice];
    PALETTES[WRAP] = th.wrap;
    PALETTES[RED] = th.blooms[0];
    PALETTES[GOLD] = th.blooms[1];
    PALETTES[CORAL] = th.blooms[2];
    PALETTES[PINK] = th.blooms[1];
    PALETTES[INDIGO] = th.blooms[0];
    PALETTES[CREAM] = th.blooms[2];
  }

  function makeBasis(dir) {
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const f = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
    const upRef = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const rx = f[1] * upRef[2] - f[2] * upRef[1];
    const ry = f[2] * upRef[0] - f[0] * upRef[2];
    const rz = f[0] * upRef[1] - f[1] * upRef[0];
    const rl = Math.hypot(rx, ry, rz) || 1;
    const u = [rx / rl, ry / rl, rz / rl];
    const v = [
      f[1] * u[2] - f[2] * u[1],
      f[2] * u[0] - f[0] * u[2],
      f[0] * u[1] - f[1] * u[0],
    ];
    return { f, u, v };
  }

  function buildScene() {
    const pts = [];
    const P = (x, y, z, n, mat, shade = -1, order = 0, part = "flower", cx = 0, cy = 0, cz = 0) => {
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      pts.push({
        x, y, z,
        nx: n[0] / len, ny: n[1] / len, nz: n[2] / len,
        mat, shade, order, part, cx, cy, cz,
      });
    };

    const By = -0.40;
    const Br = 0.072;
    const Ty = 0.12;
    const Tr = 0.42;

    const onCone = (xo, y, zOff = 0.015) => {
      const v = clamp((y - By) / (Ty - By), 0, 1);
      const r = Br + Math.pow(v, 0.85) * (Tr - Br) + zOff;
      const th = xo / Math.max(0.05, r);
      return [r * Math.sin(th), y, r * Math.cos(th), Math.sin(th), -0.2, Math.cos(th)];
    };

    // 1. Slim tapered stems stopping cleanly inside lower cone wrap
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const y = -0.78 + t * (By + 0.01 - -0.78);
      const rad = 0.032 + Math.sin(t * Math.PI) * 0.014 + t * 0.016;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + t * 0.3;
        P(Math.cos(a) * rad, y, Math.sin(a) * rad, [Math.cos(a), 0, Math.sin(a)], STEM, 0.34 + 0.52 * Math.cos(a), 0.1 + t * 0.4, "stem");
      }
    }

    // 2. Wide pleated wrapper cone (dense mesh prevents back-side bleed-through)
    const rings = 42;
    const segs = 104;
    for (let i = 0; i < rings; i++) {
      const v = i / (rings - 1);
      const y = By + v * (Ty - By);
      const r = Br + Math.pow(v, 0.88) * (Tr - Br);
      for (let j = 0; j < segs; j++) {
        const ph = (j / segs) * Math.PI * 2;
        const pleat = Math.sin(ph * 8);
        const rr = r + 0.022 * pleat * (0.25 + v * 0.75);
        const isTissue = v > 0.62 && Math.sin(ph * 3 + 0.5) > -0.15;
        const shade = clamp(0.36 + 0.44 * Math.sin(ph + 0.5) + 0.22 * pleat, 0.12, 1);
        P(rr * Math.cos(ph), y, rr * Math.sin(ph), [Math.cos(ph), -0.22, Math.sin(ph)], isTissue ? WRAP_WHITE : WRAP, shade, 0.12 + v * 0.65, "wrap");
      }
    }

    for (const yy of [-0.43, -0.455]) {
      for (let j = 0; j < 26; j++) {
        const ph = (j / 26) * Math.PI * 2;
        P(0.072 * Math.cos(ph), yy, 0.072 * Math.sin(ph), [Math.cos(ph), 0, Math.sin(ph)], CREAM, 0.85, 0.4, "wrap");
      }
    }

    // 2b. Satin waist bow + looped ribbon knot around wrapper collar
    const bowColMat = WRAP;
    for (let j = 0; j < 48; j++) {
      const ph = (j / 48) * Math.PI * 2;
      for (const dy of [-0.012, 0.012]) {
        P((Br + 0.016) * Math.cos(ph), By + dy, (Br + 0.016) * Math.sin(ph), [Math.cos(ph), 0, Math.sin(ph)], bowColMat, 0.82, 0.35, "wrap");
      }
    }
    const knotZ = Br + 0.025;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 40; j++) {
        const a = (j / 40) * Math.PI * 2;
        const lx = side * (0.056 + 0.042 * Math.cos(a));
        const ly = 0.026 * Math.sin(a) + 0.014;
        P(lx, By + ly, knotZ + 0.015 * Math.sin(a * 0.5), [side * 0.25, 0.1, 0.96], bowColMat, 0.90, 0.42, "wrap");
      }
    }

    // 3. Broad, Voluminous 16-Bloom Composition with Distinct Individual Silhouettes & Shadow Creases
    const blooms = [
      // Hero lower-front focal golden flower + coral/crimson right-front companion
      { pos: [-0.08, -0.02, 0.32], dir: [-0.10, 0.12, 0.99], r: 0.27, mat: GOLD },
      { pos: [0.22, 0.04, 0.28], dir: [0.30, 0.15, 0.94], r: 0.24, mat: PINK },
      // Wide left wing: golden sunburst, blue-violet & peach blooms fanning well clear of cone
      { pos: [-0.58, 0.18, 0.08], dir: [-0.90, 0.18, 0.40], r: 0.26, mat: INDIGO },
      { pos: [-0.46, 0.44, 0.08], dir: [-0.70, 0.42, 0.58], r: 0.24, mat: GOLD },
      { pos: [-0.34, 0.06, 0.24], dir: [-0.54, 0.12, 0.83], r: 0.23, mat: RED },
      // Mid-upper rich centerpiece blooms (distinct separation)
      { pos: [-0.16, 0.28, 0.26], dir: [-0.20, 0.32, 0.93], r: 0.25, mat: CORAL },
      { pos: [0.14, 0.30, 0.24], dir: [0.18, 0.34, 0.92], r: 0.25, mat: CREAM },
      // Wide right wing: luminous blush/ivory, golden, and deep blue-violet blooms
      { pos: [0.46, 0.16, 0.18], dir: [0.74, 0.18, 0.65], r: 0.24, mat: GOLD },
      { pos: [0.60, 0.20, 0.02], dir: [0.92, 0.20, 0.32], r: 0.25, mat: INDIGO },
      { pos: [0.42, 0.44, 0.10], dir: [0.64, 0.44, 0.63], r: 0.23, mat: RED },
      // Upper crown blooms giving bold height + fullness below lavender crest
      { pos: [-0.12, 0.54, 0.12], dir: [-0.16, 0.66, 0.73], r: 0.24, mat: GOLD },
      { pos: [0.18, 0.54, 0.10], dir: [0.24, 0.66, 0.71], r: 0.23, mat: PINK },
      // Full 360-degree back hemisphere
      { pos: [0.00, 0.04, -0.32], dir: [0.00, 0.16, -0.98], r: 0.26, mat: GOLD },
      { pos: [-0.38, 0.20, -0.26], dir: [-0.56, 0.22, -0.80], r: 0.25, mat: RED },
      { pos: [0.38, 0.20, -0.26], dir: [0.56, 0.22, -0.80], r: 0.25, mat: CREAM },
      { pos: [0.00, 0.38, -0.26], dir: [0.00, 0.42, -0.90], r: 0.24, mat: PINK },
    ];

    for (let flIdx = 0; flIdx < blooms.length; flIdx++) {
      const fl = blooms[flIdx];
      const baseRank = (flIdx / Math.max(1, blooms.length - 1)) * 0.56;
      const { f, u, v } = makeBasis(fl.dir);
      const [cx, cy, cz] = fl.pos;
      const R0 = fl.r;

      // Filled dark opaque backing disc behind each bloom prevents any back leaves/stems poking through!
      for (const rFrac of [0.30, 0.50, 0.70, 0.88]) {
        const nPts = Math.round(rFrac * 68);
        const rr = R0 * rFrac;
        for (let i = 0; i < nPts; i++) {
          const th = (i / nPts) * Math.PI * 2;
          P(
            cx + (u[0] * Math.cos(th) + v[0] * Math.sin(th)) * rr - f[0] * R0 * 0.035,
            cy + (u[1] * Math.cos(th) + v[1] * Math.sin(th)) * rr - f[1] * R0 * 0.035,
            cz + (u[2] * Math.cos(th) + v[2] * Math.sin(th)) * rr - f[2] * R0 * 0.035,
            f, fl.mat, 0.06, baseRank, "flower", cx, cy, cz
          );
        }
      }

      // Bold golden stamen center dome
      for (let i = 0; i < 56; i++) {
        const a = i * 2.39996;
        const rr = R0 * 0.25 * Math.sqrt((i + 0.5) / 56);
        const dome = R0 * (0.34 - 0.12 * (rr / (R0 * 0.25)) ** 2);
        P(
          cx + u[0] * Math.cos(a) * rr + v[0] * Math.sin(a) * rr + f[0] * dome,
          cy + u[1] * Math.cos(a) * rr + v[1] * Math.sin(a) * rr + f[1] * dome,
          cz + u[2] * Math.cos(a) * rr + v[2] * Math.sin(a) * rr + f[2] * dome,
          f, CENTER, clamp(0.56 + (1 - rr / (R0 * 0.28)) * 0.44, 0, 1), baseRank + 0.02, "flower", cx, cy, cz
        );
      }

      // 3 distinct sculpted petal tiers with deep inner-cup crease and bright outward curl
      const layers = [
        { count: 5, rIn: R0 * 0.18, len: R0 * 0.34, wid: R0 * 0.22, cup: R0 * 0.26, off: 0.12 },
        { count: 7, rIn: R0 * 0.30, len: R0 * 0.44, wid: R0 * 0.25, cup: R0 * 0.17, off: 0.56 },
        { count: 9, rIn: R0 * 0.44, len: R0 * 0.48, wid: R0 * 0.27, cup: R0 * 0.06, off: 1.04 },
      ];
      for (let li = 0; li < layers.length; li++) {
        const lyr = layers[li];
        for (let k = 0; k < lyr.count; k++) {
          const th = (k / lyr.count) * Math.PI * 2 + lyr.off;
          const du = Math.cos(th), dv = Math.sin(th);
          const pu = -dv, pv = du;
          for (let rs = 0; rs <= 9; rs++) {
            const rt = rs / 9;
            const d = lyr.rIn + rt * lyr.len;
            const hw = lyr.wid * Math.sin(Math.pow(rt, 0.62) * Math.PI * 0.94);
            const ws = Math.max(2, Math.round(hw * 115));
            const cup = Math.sin(rt * Math.PI * 0.84) * lyr.cup;
            const curl = 0.015 * Math.sin(th * 3 + rt * 4) * R0;
            for (let w = -ws; w <= ws; w++) {
              const wt = w / ws;
              const lu = du * d + pu * wt * hw;
              const lv = dv * d + pv * wt * hw;
              const creaseDark = rt < 0.18 ? 0.14 : 0.0;
              const rimHi = Math.abs(wt) > 0.72 || rt > 0.82 ? 0.18 : 0.0;
              const shade = clamp(0.24 + li * 0.14 + Math.pow(rt, 1.05) * 0.48 + rimHi - creaseDark, 0.08, 1);
              P(
                cx + u[0] * lu + v[0] * lv + f[0] * (cup + curl),
                cy + u[1] * lu + v[1] * lv + f[1] * (cup + curl),
                cz + u[2] * lu + v[2] * lv + f[2] * (cup + curl),
                [f[0] * 0.55 + (u[0] * du + v[0] * dv) * 0.45, f[1] * 0.55 + (u[1] * du + v[1] * dv) * 0.45 + 0.18, f[2] * 0.55 + (u[2] * du + v[2] * dv) * 0.45],
                fl.mat, shade, baseRank + 0.04 + li * 0.06 + rt * 0.05, "flower", cx, cy, cz
              );
            }
          }
        }
      }
    }

    // 4. Full Arched Lavender & Lilac Blossom Plumes rising smoothly in later crown stage
    const sprays = [
      { bx: -0.26, by: 0.50, bz: 0.06, dx: -0.34, dy: 0.92, dz: 0.14, bend: -0.14, len: 0.42 },
      { bx: -0.05, by: 0.54, bz: 0.04, dx: -0.06, dy: 0.98, dz: 0.16, bend: -0.04, len: 0.46 },
      { bx: 0.20, by: 0.50, bz: 0.05, dx: 0.28, dy: 0.94, dz: 0.16, bend: 0.12, len: 0.42 },
      { bx: -0.52, by: 0.36, bz: -0.02, dx: -0.72, dy: 0.68, dz: 0.08, bend: -0.16, len: 0.36 },
      { bx: 0.52, by: 0.36, bz: -0.02, dx: 0.72, dy: 0.68, dz: 0.08, bend: 0.16, len: 0.36 },
      { bx: 0.02, by: 0.50, bz: -0.16, dx: 0.04, dy: 0.95, dz: -0.28, bend: 0.05, len: 0.44 },
    ];
    for (const sp of sprays) {
      const { f, u } = makeBasis([sp.dx, sp.dy, sp.dz]);
      for (let i = 0; i <= 26; i++) {
        const lt = i / 26;
        const arch = sp.bend * lt * lt;
        const cluster = 0.068 * (1 - lt * 0.48) * (0.60 + 0.40 * Math.abs(Math.sin(lt * Math.PI * 7)));
        const ws = Math.max(2, Math.round(cluster * 105));
        for (let w = -ws; w <= ws; w++) {
          const wt = w / ws;
          const floret = i % 3 === 0 ? 0.94 : clamp(0.45 + (1 - Math.abs(wt)) * 0.38 + lt * 0.2, 0.18, 1);
          P(
            sp.bx + f[0] * lt * sp.len + u[0] * wt * cluster + arch,
            sp.by + f[1] * lt * sp.len + u[1] * wt * cluster,
            sp.bz + f[2] * lt * sp.len + u[2] * wt * cluster,
            [u[0] * wt * 0.4, 0.45, 0.85], INDIGO, floret, 0.58 + lt * 0.26, "flower", sp.bx, sp.by, sp.bz
          );
        }
      }
    }

    // 5. Radially Outward Collar Leaves lying flat around wrapper rim & angled down below every bloom
    const rimLeaves = [];
    for (let li = 0; li < 8; li++) {
      const a = (li / 8) * Math.PI * 2 + 0.38;
      const ca = Math.cos(a), sa = Math.sin(a);
      rimLeaves.push({
        bx: ca * 0.43,
        by: -0.02,
        bz: sa * 0.43,
        dx: ca * 0.90,
        dy: -0.36,
        dz: sa * 0.90,
        len: li % 2 === 0 ? 0.29 : 0.23,
        wid: 0.050,
        droop: -0.08,
      });
    }
    for (const lf of rimLeaves) {
      const dl = Math.hypot(lf.dx, lf.dy, lf.dz) || 1;
      const fx = lf.dx / dl, fy = lf.dy / dl, fz = lf.dz / dl;
      // Keep leaf blade horizontally flat tangentially around the bouquet collar (never standing vertically)
      const ul = Math.hypot(fz, fx) || 1;
      const ux = fz / ul, uy = 0, uz = -fx / ul;
      const vx = fy * uz - fz * uy, vy = fz * ux - fx * uz, vz = fx * uy - fy * ux;
      for (let i = 0; i <= 26; i++) {
        const lt = i / 26;
        const hw = lf.wid * Math.sin(Math.pow(lt, 0.60) * Math.PI) * (1 - 0.20 * lt);
        const ws = Math.max(2, Math.round(hw * 115));
        for (let w = -ws; w <= ws; w++) {
          const wt = w / ws;
          const cup = (1 - wt * wt) * 0.018;
          P(
            lf.bx + fx * lt * lf.len + ux * wt * hw + vx * cup,
            lf.by + fy * lt * lf.len + uy * wt * hw + vy * cup + lf.droop * lt * lt,
            lf.bz + fz * lt * lf.len + uz * wt * hw + vz * cup,
            [ux * wt * 0.4 + vx * 0.7, uy * wt * 0.4 + vy * 0.7 + 0.2, Math.abs(vz) + 0.5],
            LEAF, clamp(0.45 + (1 - Math.abs(wt)) * 0.44 + (1 - lt) * 0.08, 0.2, 0.98), 0.50 + lt * 0.24, "flower", lf.bx, lf.by, lf.bz
          );
        }
      }
    }

    const babies = Array.from({ length: 130 }, () => {
      const a = uniform(0, Math.PI * 2);
      const el = uniform(0.12, 1.48);
      const rr = uniform(0.58, 0.84);
      return { x: rr * Math.cos(a) * Math.cos(el), y: 0.18 + rr * Math.sin(el), z: rr * Math.sin(a) * Math.cos(el), ph: uniform(0, 6.28) };
    });

    const flies = Array.from({ length: 20 }, (_, idx) => ({
      rad: uniform(0.68, 1.12),
      y0: uniform(-0.22, 0.84),
      ang: (idx / 20) * Math.PI * 2,
      sp: uniform(0.28, 0.65) * (idx % 2 === 0 ? 1 : -1),
      ph: uniform(0, 6.28),
    }));

    const stars = Array.from({ length: 135 }, () => ({
      x: uniform(0.01, 0.99),
      y: uniform(0.02, 0.92),
      r: R(),
      sp: uniform(0.02, 0.055),
      ph: uniform(0, 6.28),
      falling: R() > 0.66,
    }));

    return { pts, babies, flies, stars, onCone, By };
  }

  const wrap = document.getElementById("wrap");
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scene = buildScene();

  let L = null;
  let chars = new Uint16Array(0);
  let colors = [];
  let zbuf = new Float32Array(0);
  let pointerX = 0;
  let pointerY = 0;
  const bursts = [];

  if (window.addEventListener) {
    window.addEventListener("pointermove", (e) => {
      if (!L) return;
      pointerX = (e.clientX / L.W - 0.5) * 2;
      pointerY = (e.clientY / L.H - 0.5) * 2;
    });
    window.addEventListener("pointerdown", (e) => {
      if (!L) return;
      const glyphs = ["♥", "*", "+", "."];
      const cols = ["#f43f5e", "#fde047", "#fb7185", "#c4b5fd"];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        bursts.push({
          x: e.clientX / L.W,
          y: e.clientY / L.H,
          vx: Math.cos(a) * 0.13,
          vy: Math.sin(a) * 0.13 - 0.11,
          life: 1.0,
          glyph: glyphs[i % glyphs.length],
          col: cols[i % cols.length],
        });
      }
    });
  }

  let lastW = 0;
  let lastH = 0;
  let auraGrad = null;
  function layout(force) {
    const W = Math.max(1, wrap.clientWidth || window.innerWidth);
    const H = Math.max(1, wrap.clientHeight || window.innerHeight);
    if (!force && lastW && Math.abs(W - lastW) < 12 && Math.abs(H - lastH) < 72) return;
    lastW = W;
    lastH = H;
    const dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.25 : 1.75);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCols = W < 640 ? 74 : 112;
    const targetRows = W < 640 ? 48 : 66;
    const fontSize = Math.max(6.8, Math.min(11.6, Math.min(W / (targetCols * 0.62), H / (targetRows * 1.12))));
    ctx.font = "700 " + fontSize.toFixed(2) + "px " + FONT_FAMILY;
    ctx.textBaseline = "top";
    const cw = Math.max(5.0, ctx.measureText("M").width * 0.98);
    const ch = Math.max(9.0, fontSize * 1.12);
    const cols = Math.max(54, Math.floor(W / cw));
    const rows = Math.max(36, Math.floor(H / ch));
    const ox = Math.floor((W - cols * cw) * 0.5);
    const oy = Math.floor((H - rows * ch) * 0.5);
    L = { W, H, fontSize, cw, ch, cols, rows, ox, oy };
    if (ctx.createRadialGradient) {
      auraGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.48, Math.max(W, H) * 0.52);
      auraGrad.addColorStop(0, "#190a1e");
      auraGrad.addColorStop(0.52, "#090714");
      auraGrad.addColorStop(1, BG_COLOR);
    } else {
      auraGrad = BG_COLOR;
    }
    const total = cols * rows;
    chars = new Uint16Array(total);
    colors = new Array(total);
    zbuf = new Float32Array(total);
    if (isPreview && !force) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", () => layout(false));
  layout(true);

  function put(col, row, ch, color, z) {
    if (col < 0 || col >= L.cols || row < 0 || row >= L.rows) return;
    const idx = row * L.cols + col;
    if (z >= zbuf[idx]) {
      zbuf[idx] = z;
      chars[idx] = ch.charCodeAt(0);
      colors[idx] = color;
    }
  }

  function putStr(col, row, str, color, z) {
    for (let i = 0; i < str.length; i++) {
      if (str[i] !== " ") put(col + i, row, str[i], color, z);
    }
  }

  let t0 = null;
  let lastT = null;
  let lastRenderMs = 0;
  function frame(now) {
    if (t0 === null) {
      t0 = isPreview ? now - 7600 : !isNaN(demoT) ? now - demoT * 1000 : now;
      lastT = now;
    }
    if (!isPreview && L.W < 640 && lastRenderMs && now - lastRenderMs < 32) {
      requestAnimationFrame(frame);
      return;
    }
    lastRenderMs = now;
    const t = (now - t0) / 1000;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    chars.fill(0);
    zbuf.fill(-1e9);

    for (const st of scene.stars) {
      if (st.falling) {
        st.y += st.sp * dt;
        if (st.y > 0.94) {
          st.y = 0.02;
          st.x = uniform(0.02, 0.98);
        }
      }
      const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + st.ph);
      if (!st.falling && tw < 0.25) continue;
      const ch = st.falling ? (st.r > 0.84 ? "▼" : "*") : (tw > 0.82 ? "+" : ".");
      const colr = st.falling ? (st.r > 0.84 ? "#fda4af" : "#f8fafc") : (tw > 0.78 ? "#ffffff" : "#94a3b8");
      put(Math.round(st.x * L.cols), Math.round(st.y * L.rows), ch, colr, -50);
    }

    // Grand unhurried ~7s staged choreography: stems -> pleated cone -> staggered 3D bloom wave -> constellation
    const stemProg = easeInOut(t / 1.75);
    const wrapProg = easeInOut((t - 1.0) / 2.0);
    const flowerProg = easeOut((t - 2.2) / 4.4);
    const constelProg = easeOut((t - 4.8) / 1.8);

    const yaw = t * 0.24 + pointerX * 0.35;
    const pitch = 0.14 - pointerY * 0.10;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    const centerCol = Math.floor(L.cols / 2);
    const scaleRows = Math.min(L.rows * 0.54, (L.cols / 2.45) * 0.92);
    const scaleCols = scaleRows * (L.ch / L.cw);
    const centerRow = Math.round(L.rows * 0.48);

    const project = (x, y, z) => {
      const rx = x * cosY + z * sinY;
      const rz0 = -x * sinY + z * cosY;
      const ry = y * cosP - rz0 * sinP;
      const rz = y * sinP + rz0 * cosP;
      const persp = 1 / (1 - rz * 0.22);
      return [
        Math.round(centerCol + rx * scaleCols * persp),
        Math.round(centerRow - ry * scaleRows * persp),
        rz,
      ];
    };

    for (const p of scene.pts) {
      let x = p.x, y = p.y, z = p.z;
      if (p.part === "stem") {
        if (p.order > stemProg) continue;
      } else if (p.part === "wrap") {
        if (p.order > wrapProg) continue;
      } else {
        if (flowerProg <= p.order) continue;
        const localP = clamp((flowerProg - p.order) / 0.24, 0, 1);
        const k = 0.14 + 0.86 * easeOutBack(localP);
        x = p.cx + (p.x - p.cx) * k;
        y = p.cy + (p.y - p.cy) * k;
        z = p.cz + (p.z - p.cz) * k;
      }

      const [col, row, rz] = project(x, y, z);
      const rnx = p.nx * cosY + p.nz * sinY;
      const rnz0 = -p.nx * sinY + p.nz * cosY;
      const rny = p.ny * cosP - rnz0 * sinP;
      const rnz = p.ny * sinP + rnz0 * cosP;

      const dot = clamp(-0.45 * rnx + 0.55 * rny + 0.70 * rnz, 0.08, 1);
      const lum = p.shade >= 0 ? clamp(p.shade * 0.65 + dot * 0.35, 0.08, 1) : clamp(dot * 0.8 + 0.2, 0.1, 1);
      const ramp = RAMPS[p.mat];
      const pal = PALETTES[p.mat];
      const ch = ramp[Math.min(ramp.length - 1, Math.max(1, Math.floor(lum * (ramp.length - 0.01))))];
      const colr = pal[Math.min(pal.length - 1, Math.floor(lum * (pal.length - 0.01)))];
      put(col, row, ch, colr, rz);
    }

    if (wrapProg > 0.35) {
      const K = clamp((wrapProg - 0.35) / 0.65, 0, 1);
      const ribPal = PALETTES[WRAP];
      const ribC1 = ribPal[Math.min(ribPal.length - 1, 3)];
      const ribC2 = ribPal[Math.min(ribPal.length - 1, 2)];
      const ribC3 = ribPal[ribPal.length - 1];
      const nu = 16;
      for (const side of [-1, 1]) {
        for (let i = 0; i < nu; i++) {
          const u = i / (nu - 1);
          const sway = 0.022 * Math.sin(t * 2.2 + side * 0.9 + u * 2.0) * u;
          const xo = side * (0.036 + 0.052 * u) + sway;
          const y = scene.By - 0.04 - 0.24 * u * K;
          for (let j = 0; j < 4; j++) {
            const v = (j / 3) * 2 - 1;
            const [bx, by, bz] = scene.onCone(xo + 0.018 * v, y, 0.018);
            const [col, row, rz] = project(bx, by, bz);
            put(col, row, j % 2 === 0 ? "#" : "=", ribC1, rz + 0.05);
          }
        }
      }
      for (let k = 0; k < 4; k++) {
        const side = k % 2 === 0 ? -1 : 1;
        const ph = k * 1.3;
        for (let i = 0; i < 12; i++) {
          const u = i / 11;
          const sway = 0.025 * Math.sin(t * 1.9 + i * 0.5 + ph);
          const xo = side * (0.04 + 0.014 * u) + sway;
          const y = scene.By - 0.05 - 0.20 * u * K;
          const [bx, by, bz] = scene.onCone(xo, y, 0.024 + 0.015 * Math.cos(u * Math.PI * 6));
          const [col, row, rz] = project(bx, by, bz);
          put(col, row, "~", k < 2 ? ribC3 : ribC2, rz + 0.06);
        }
      }
    }

    if (constelProg > 0.02) {
      const nBab = Math.floor(scene.babies.length * constelProg);
      for (let i = 0; i < nBab; i++) {
        const bb = scene.babies[i];
        if (Math.sin(t * 2.2 + bb.ph) < 0) continue;
        const [col, row, rz] = project(bb.x, bb.y, bb.z);
        put(col, row, ".", "#e2e8f0", rz);
      }
      const nFl = Math.floor(scene.flies.length * constelProg);
      for (let i = 0; i < nFl; i++) {
        const fl = scene.flies[i];
        const a = fl.ang + t * fl.sp;
        const fx = Math.cos(a) * fl.rad;
        const fz = Math.sin(a) * fl.rad;
        const fy = fl.y0 + Math.sin(t * 1.4 + fl.ph) * 0.08;
        const [col, row, rz] = project(fx, fy, fz);
        put(col, row, Math.sin(t * 3.8 + fl.ph) > 0 ? "*" : "+", "#fde047", rz);
      }
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 0.14 * dt;
      b.life -= dt * 0.9;
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      putStr(Math.round(b.x * L.cols), Math.round(b.y * L.rows), b.glyph, b.col, 60);
    }

    ctx.fillStyle = auraGrad || BG_COLOR;
    ctx.fillRect(0, 0, L.W, L.H);
    ctx.font = "700 " + L.fontSize.toFixed(2) + "px " + FONT_FAMILY;

    let lastC = "";
    for (let r = 0; r < L.rows; r++) {
      const y = L.oy + r * L.ch;
      const base = r * L.cols;
      for (let c = 0; c < L.cols; c++) {
        const code = chars[base + c];
        if (code === 0) continue;
        if (colors[base + c] !== lastC) {
          lastC = colors[base + c];
          ctx.fillStyle = lastC;
        }
        ctx.fillText(String.fromCharCode(code), L.ox + c * L.cw, y);
      }
    }

    if (!isPreview && t > 1.0) {
      const typed1 = Math.min(QUOTE_LINE_1.length, Math.floor(((t - 1.0) / 2.2) * QUOTE_LINE_1.length));
      const typed2 = t > 2.2 ? Math.min(QUOTE_LINE_2.length, Math.floor(((t - 2.2) / 1.8) * QUOTE_LINE_2.length)) : 0;
      ctx.save();
      ctx.textAlign = "center";
      const qSize = Math.max(10.5, Math.min(13.5, L.W / 76));
      ctx.font = "600 " + qSize.toFixed(1) + "px " + FONT_FAMILY;
      const drawLine = (str, yPos, color) => {
        ctx.fillStyle = color;
        if (L.W >= 640 || str.length <= 48) {
          ctx.fillText(str, L.W / 2, yPos, L.W * 0.94);
          return;
        }
        const sp = str.lastIndexOf(" ", 48);
        const cut = sp > 12 ? sp : 48;
        ctx.fillText(str.slice(0, cut).trim(), L.W / 2, yPos - qSize * 1.15, L.W * 0.92);
        ctx.fillText(str.slice(cut).trim(), L.W / 2, yPos, L.W * 0.92);
      };
      drawLine(QUOTE_LINE_1.slice(0, typed1), L.H - qSize * 3.3, "#f43f5e");
      if (typed2 > 0) {
        drawLine(QUOTE_LINE_2.slice(0, typed2), L.H - qSize * 1.35, "#fda4af");
      }
      ctx.restore();
    }

    if (!isPreview) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
