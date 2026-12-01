(() => {
  "use strict";

  const BG_COLOR = "#020409";
  const FONT_WEIGHT = "700";
  const FONT_FAMILY = '"Consolas", "Cascadia Mono", "Courier New", monospace';
  const bouquetParams = new URLSearchParams((window.location && window.location.search) || "");
  const isPreview = bouquetParams.get("preview") === "1";
  const colorChoice = (bouquetParams.get("color") || "default").toLowerCase();
  const rawName = (bouquetParams.get("to") || bouquetParams.get("name") || "").trim().slice(0, 32);
  const MESSAGE_TEXT = rawName ? `Picked these blooms just for ${rawName} :3` : "Picked these blooms just for u :3";

  // Deterministic PRNG for consistent bouquet geometry
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const R = createRng(20261127);
  const uniform = (a, b) => a + R() * (b - a);

  // Surface material types
  const STEM = 0;
  const WRAP = 1;
  const RIBBON = 2;
  const LEAF = 3;
  const PETAL_BLUE = 4;
  const PETAL_LILAC = 5;
  const CENTER = 6;

  // Ramps tuned to match the video's textured ASCII shading
  const RAMPS = {
    [STEM]: " .:-=+*",
    [WRAP]: " .,:;-=+#",
    [RIBBON]: " .:-=+*#",
    [LEAF]: " .:-=xXXXX",
    [PETAL_BLUE]: " .:+*#%#",
    [PETAL_LILAC]: " .:+*#%#",
    [CENTER]: " .o0@o@",
  };

  const PALETTES = {
    [STEM]: ["#2d5e3e", "#468959", "#65b87c", "#92e4a5", "#bbf7c8"],
    [WRAP]: ["#3b2312", "#663d1e", "#945a2c", "#c27a3c", "#e69e54", "#f7c27d"],
    [RIBBON]: ["#4f46e5", "#6366f1", "#818cf8", "#a5b4fc", "#e0e7ff"],
    [LEAF]: ["#3f7d58", "#5ca377", "#7bc996", "#a1e6b6", "#c9f7d5"],
    // Luminous royal blue -> sky cyan -> bright ice blue (stays visible even in shadow folds)
    [PETAL_BLUE]: ["#2563eb", "#3b82f6", "#60a5fa", "#38bdf8", "#7dd3fc", "#e0f2fe"],
    // Luminous violet-lilac -> orchid -> soft pastel lavender
    [PETAL_LILAC]: ["#8b5cf6", "#a855f7", "#c084fc", "#d8b4fe", "#e9d5ff", "#f5f3ff"],
    [CENTER]: ["#d97706", "#f59e0b", "#fbbf24", "#fde047", "#fef08a"],
  };

  const BOUQUET_COLOR_THEMES = {
    crimson: {
      blue: ["#991b1b", "#dc2626", "#ef4444", "#f87171", "#fca5a5", "#fee2e2"],
      lilac: ["#9f1239", "#be123c", "#e11d48", "#fb7185", "#fda4af", "#ffe4e6"],
      ribbon: ["#be123c", "#e11d48", "#f43f5e", "#fda4af", "#ffe4e6"],
    },
    pink: {
      blue: ["#be185d", "#db2777", "#ec4899", "#f472b6", "#f9a8d4", "#fce7f3"],
      lilac: ["#9d174d", "#e11d48", "#fb7185", "#fda4af", "#fbcfe8", "#fdf2f8"],
      ribbon: ["#db2777", "#ec4899", "#f472b6", "#fbcfe8", "#fdf2f8"],
    },
    lilac: {
      blue: ["#6d28d9", "#7c3aed", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ede9fe"],
      lilac: ["#86198f", "#a855f7", "#c084fc", "#d8b4fe", "#e9d5ff", "#faf5ff"],
      ribbon: ["#7c3aed", "#8b5cf6", "#a78bfa", "#ddd6fe", "#f5f3ff"],
    },
    blue: {
      blue: ["#1d4ed8", "#2563eb", "#3b82f6", "#60a5fa", "#93c5fd", "#dbeafe"],
      lilac: ["#0369a1", "#0284c7", "#0ea5e9", "#38bdf8", "#7dd3fc", "#e0f2fe"],
      ribbon: ["#2563eb", "#3b82f6", "#60a5fa", "#bae6fd", "#eff6ff"],
    },
    gold: {
      blue: ["#b45309", "#d97706", "#f59e0b", "#fbbf24", "#fde047", "#fef9c3"],
      lilac: ["#c2410c", "#ea580c", "#fb923c", "#fdba74", "#fed7aa", "#fff7ed"],
      ribbon: ["#d97706", "#f59e0b", "#fbbf24", "#fde68a", "#fefce8"],
    },
    sunset: {
      blue: ["#c2410c", "#ea580c", "#f97316", "#fb923c", "#fdba74", "#ffedd5"],
      lilac: ["#be123c", "#e11d48", "#fb7185", "#fda4af", "#fecdd3", "#fff1f2"],
      ribbon: ["#ea580c", "#f97316", "#fb7185", "#fdba74", "#fff1f2"],
    },
  };
  if (BOUQUET_COLOR_THEMES[colorChoice]) {
    const th = BOUQUET_COLOR_THEMES[colorChoice];
    PALETTES[PETAL_BLUE] = th.blue;
    PALETTES[PETAL_LILAC] = th.lilac;
    PALETTES[RIBBON] = th.ribbon;
  }

  function buildScene() {
    const pts = [];
    const groups = [];

    const addGroup = (start, dur) => {
      const id = groups.length;
      groups.push({ start, dur });
      return id;
    };

    const gStem = addGroup(0.0, 0.55);
    const gWrap = addGroup(0.08, 0.85);
    const gRibbon = addGroup(1.05, 0.70);
    const gStalks = addGroup(0.45, 0.90);
    const gLeaves = addGroup(1.75, 0.80);
    const gCenters = addGroup(1.25, 0.55);
    const gPetals = addGroup(1.45, 1.05);

    const P = (x, y, z, n, mat, group, shadeHint = -1, order = 0, flIdx = -1) => {
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      pts.push({
        x,
        y,
        z,
        nx: n[0] / len,
        ny: n[1] / len,
        nz: n[2] / len,
        mat,
        group,
        shadeHint,
        order,
        flIdx,
      });
    };

    const By = -0.26;
    const Br = 0.082;
    const Ty = 0.16;
    const Tr = 0.35;
    const C = [0.0, 0.42, 0.04];

    // 1. Lower bundled stems below the wrapper cone
    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      const y = -0.49 + t * (By + 0.02 - -0.49);
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + t * 0.35;
        const rad = 0.016 + (k % 2) * 0.011;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        P(x, y, z, [Math.cos(ang), 0.1, Math.sin(ang)], STEM, gStem, -1, t);
      }
    }

    // 2. Wrapper cone with vertical paper ribs & pleat creases
    const rings = 30;
    const segs = 42;
    for (let i = 0; i < rings; i++) {
      const v = i / (rings - 1);
      const y = By + v * (Ty - By);
      const r = Br + Math.pow(v, 0.92) * (Tr - Br);
      const backLift = v > 0.72 ? (v - 0.72) * 0.11 : 0;
      for (let j = 0; j < segs; j++) {
        const ph = (j / segs) * Math.PI * 2;
        const rib = 0.012 * Math.sin(ph * 8) * v;
        const rr = r + rib;
        const x = rr * Math.cos(ph);
        const z = rr * Math.sin(ph);
        const yy = y + backLift * Math.max(0, -Math.sin(ph));
        const nx = Math.cos(ph) + 0.25 * Math.cos(ph * 8);
        const nz = Math.sin(ph);
        const ribShade = j % 3 === 0 ? 0.55 : 0.25;
        P(x, yy, z, [nx, -0.30, nz], WRAP, gWrap, -1 + ribShade * 0.0001, v);
      }
    }

    // Wrapper neck ribbon collar + front bow & short tails
    for (let j = 0; j < 60; j++) {
      const ph = (j / 60) * Math.PI * 2;
      for (const dy of [-0.008, 0.008]) {
        P(
          (Br + 0.012) * Math.cos(ph),
          By + dy,
          (Br + 0.012) * Math.sin(ph),
          [Math.cos(ph), 0, Math.sin(ph)],
          RIBBON,
          gRibbon,
          -1,
          (j / 60) * 0.45
        );
      }
    }

    const knot = [0.0, By, Br + 0.018];
    for (const side of [-1, 1]) {
      for (let j = 0; j < 44; j++) {
        const a = (j / 44) * 2 * Math.PI;
        const lx = side * (0.042 + 0.032 * Math.cos(a));
        const ly = 0.018 * Math.sin(a) + 0.01 * (0.04 + 0.03 * Math.cos(a));
        P(
          knot[0] + lx,
          knot[1] + ly,
          knot[2] + 0.012 * Math.sin(a * 0.5),
          [side * 0.2, 0.1, 0.98],
          RIBBON,
          gRibbon,
          -1,
          0.40 + (j / 44) * 0.35
        );
      }
      for (let j = 0; j < 18; j++) {
        const t = j / 17;
        P(
          knot[0] + side * (0.025 + 0.04 * t),
          knot[1] - 0.08 * t,
          knot[2] + 0.01 * Math.sin(t * Math.PI),
          [side * 0.2, 0.0, 0.98],
          RIBBON,
          gRibbon,
          -1,
          0.65 + t * 0.35
        );
      }
    }
    for (const dx of [-0.008, 0.0, 0.008]) {
      P(dx, By, knot[2] + 0.02, [0, 0, 1], RIBBON, gRibbon, -1, 0.35);
    }

    // 3. Lush, voluminous blooms with clear lobed silhouette & no hollow gaps
    const flowers = [
      // Top hero bloom
      { pos: [-0.01, 0.71, 0.04], dir: [-0.02, 0.28, 0.96], scale: 1.06, mat: PETAL_BLUE, alt: PETAL_LILAC },
      // Upper-right & upper-left blooms flaring outward
      { pos: [0.38, 0.54, 0.08], dir: [0.42, 0.24, 0.87], scale: 0.98, mat: PETAL_LILAC, alt: PETAL_BLUE },
      { pos: [-0.39, 0.52, 0.10], dir: [-0.44, 0.22, 0.87], scale: 0.98, mat: PETAL_LILAC, alt: PETAL_BLUE },
      // Outer-right & outer-left blooms framing the sides
      { pos: [0.54, 0.29, 0.18], dir: [0.56, 0.14, 0.82], scale: 0.94, mat: PETAL_BLUE, alt: PETAL_LILAC },
      { pos: [-0.54, 0.28, 0.19], dir: [-0.56, 0.14, 0.82], scale: 0.94, mat: PETAL_BLUE, alt: PETAL_LILAC },
      // Prominent front blooms + central cushion filling the heart cleanly
      { pos: [-0.15, 0.34, 0.29], dir: [-0.16, 0.16, 0.97], scale: 0.92, mat: PETAL_LILAC, alt: PETAL_BLUE },
      { pos: [0.18, 0.33, 0.28], dir: [0.18, 0.15, 0.97], scale: 0.90, mat: PETAL_BLUE, alt: PETAL_LILAC },
      { pos: [0.01, 0.49, 0.14], dir: [0.02, 0.22, 0.97], scale: 0.82, mat: PETAL_LILAC, alt: PETAL_BLUE },
    ];

    // Inner stalks growing from wrapper base to each flower head
    for (let flIdx = 0; flIdx < flowers.length; flIdx++) {
      const fl = flowers[flIdx];
      const [fx, fy, fz] = fl.pos;
      const steps = 26;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const sx = fx * Math.pow(t, 0.85);
        const sy = By + 0.04 + t * (fy - (By + 0.04));
        const sz = fz * Math.pow(t, 0.9) - 0.14;
        P(sx, sy, sz, [0, 0.2, 1], STEM, gStalks, -1, t);
      }
    }

    const makeBasis = (dir) => {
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
    };

    for (let flIdx = 0; flIdx < flowers.length; flIdx++) {
      const fl = flowers[flIdx];
      const { f, u, v } = makeBasis(fl.dir);
      const s = fl.scale;
      const [cx, cy, cz] = fl.pos;

      // Golden flower center cluster (bold & proud so every bloom reads immediately)
      const centerPts = 58;
      for (let i = 0; i < centerPts; i++) {
        const a = i * 2.39996;
        const rr = 0.062 * s * Math.sqrt((i + 0.5) / centerPts);
        const dome = (0.082 - 0.024 * (rr / (0.064 * s)) ** 2) * s;
        const px = cx + u[0] * Math.cos(a) * rr + v[0] * Math.sin(a) * rr + f[0] * dome;
        const py = cy + u[1] * Math.cos(a) * rr + v[1] * Math.sin(a) * rr + f[1] * dome;
        const pz = cz + u[2] * Math.cos(a) * rr + v[2] * Math.sin(a) * rr + f[2] * dome;
        P(
          px,
          py,
          pz,
          [
            f[0] * 0.7 + u[0] * Math.cos(a) * 0.4,
            f[1] * 0.7 + u[1] * Math.cos(a) * 0.4 + 0.3,
            f[2] * 0.7 + u[2] * Math.cos(a) * 0.4,
          ],
          CENTER,
          gCenters,
          0.74 + 0.26 * (1 - rr / (0.064 * s)),
          (rr / (0.064 * s)) * 0.28,
          flIdx
        );
      }

      // 3 sculpted petal rings with distinct outer petal lobes & dark inner cup shadow
      const ringConfigs = [
        { count: 6, rIn: 0.056, len: 0.066, wid: 0.036, cup: 0.056, offset: 0.2 },
        { count: 7, rIn: 0.086, len: 0.095, wid: 0.044, cup: 0.036, offset: 0.62 },
        { count: 8, rIn: 0.115, len: 0.118, wid: 0.046, cup: 0.012, offset: 1.05 },
      ];

      for (let layer = 0; layer < ringConfigs.length; layer++) {
        const cfg = ringConfigs[layer];
        const mat = layer === 2 ? fl.alt : fl.mat;

        for (let k = 0; k < cfg.count; k++) {
          const theta = (k / cfg.count) * Math.PI * 2 + cfg.offset;
          const dirU = Math.cos(theta);
          const dirV = Math.sin(theta);
          const perpU = -dirV;
          const perpV = dirU;

          for (let rStep = 0; rStep <= 9; rStep++) {
            const rt = rStep / 9;
            const dist = (cfg.rIn + rt * cfg.len) * s;
            const halfW = cfg.wid * s * Math.sin(Math.pow(rt, 0.62) * Math.PI * 0.94);
            const curl = Math.sin(rt * Math.PI * 0.85) * cfg.cup * s;
            const wSteps = Math.max(2, Math.round(halfW * 105));

            for (let wStep = -wSteps; wStep <= wSteps; wStep++) {
              const wt = wSteps === 0 ? 0 : wStep / wSteps;
              const off = wt * halfW;
              const waveZ = 0.010 * Math.sin(theta * 3 + rt * 4) * s;
              const localU = dirU * dist + perpU * off;
              const localV = dirV * dist + perpV * off;
              const px = cx + u[0] * localU + v[0] * localV + f[0] * (curl + waveZ);
              const py = cy + u[1] * localU + v[1] * localV + f[1] * (curl + waveZ);
              const pz = cz + u[2] * localU + v[2] * localV + f[2] * (curl + waveZ);

              const norm = [
                f[0] * 0.45 + (u[0] * dirU + v[0] * dirV) * 0.55,
                f[1] * 0.45 + (u[1] * dirU + v[1] * dirV) * 0.55 + 0.18,
                f[2] * 0.45 + (u[2] * dirU + v[2] * dirV) * 0.55,
              ];

              const edgeHighlight = Math.abs(wt) > 0.66 || rt > 0.86 ? 0.18 : 0.0;
              const layerShade = 0.22 + Math.pow(rt, 1.12) * 0.60 + edgeHighlight + layer * 0.06;
              const radialOrder = 0.25 + (layer * 0.24) + rt * 0.27;
              P(px, py, pz, norm, mat, gPetals, Math.min(1, layerShade), radialOrder, flIdx);
            }
          }
        }
      }
    }

    // 4. Real leaf-shaped blades facing outward toward the viewer (width in XY plane)
    const leafSpecs = [
      // Left 3 distinct curved leaf blades (upper tuck, mid-outer with curved tip, lower-front)
      { base: [-0.21, 0.15, 0.19], dir: [-0.90, 0.20, 0.38], len: 0.31, wid: 0.052, droop: -0.04 },
      { base: [-0.18, 0.09, 0.28], dir: [-0.96, 0.02, 0.28], len: 0.42, wid: 0.056, droop: -0.08 },
      { base: [-0.07, 0.00, 0.34], dir: [-0.88, -0.22, 0.42], len: 0.28, wid: 0.058, droop: -0.04 },
      // Right 3 distinct curved leaf blades
      { base: [0.21, 0.15, 0.19], dir: [0.90, 0.20, 0.38], len: 0.31, wid: 0.052, droop: -0.04 },
      { base: [0.18, 0.09, 0.28], dir: [0.96, 0.02, 0.28], len: 0.42, wid: 0.056, droop: -0.08 },
      { base: [0.07, 0.00, 0.34], dir: [0.88, -0.22, 0.42], len: 0.28, wid: 0.058, droop: -0.04 },
    ];

    for (const lf of leafSpecs) {
      const dl = Math.hypot(lf.dir[0], lf.dir[1], lf.dir[2]) || 1;
      const f = [lf.dir[0] / dl, lf.dir[1] / dl, lf.dir[2] / dl];
      // Cross with +Z so leaf blade width lies in the XY screen plane (visible face-on)
      const wx = f[1];
      const wy = -f[0];
      const wl = Math.hypot(wx, wy) || 1;
      const u = [wx / wl, wy / wl, 0];
      const v = [
        f[1] * u[2] - f[2] * u[1],
        f[2] * u[0] - f[0] * u[2],
        f[0] * u[1] - f[1] * u[0],
      ];

      const [bx, by, bz] = lf.base;
      for (let i = 0; i <= 24; i++) {
        const lt = i / 24;
        const along = lt * lf.len;
        const droop = lf.droop * lt * lt;
        // Almond / teardrop leaf silhouette: narrow base -> full belly -> pointed tip
        const halfW = lf.wid * Math.sin(Math.pow(lt, 0.62) * Math.PI) * (1 - 0.25 * lt);
        const wSteps = Math.max(1, Math.round(halfW * 115));
        for (let w = -wSteps; w <= wSteps; w++) {
          const wt = wSteps === 0 ? 0 : w / wSteps;
          const across = wt * halfW;
          const cup = (1 - wt * wt) * 0.018;
          const px = bx + f[0] * along + u[0] * across + v[0] * cup;
          const py = by + f[1] * along + u[1] * across + v[1] * cup + droop;
          const pz = bz + f[2] * along + u[2] * across + v[2] * cup;
          // Bright midrib/blade XXXXX, darker edges === / xxx
          const leafShade = 0.52 + (1 - Math.abs(wt)) * 0.36 + (1 - lt) * 0.08;
          P(
            px,
            py,
            pz,
            [u[0] * wt * 0.45 + v[0] * 0.7, u[1] * wt * 0.45 + v[1] * 0.7 + 0.2, Math.abs(v[2]) + 0.5],
            LEAF,
            gLeaves,
            Math.min(0.98, leafShade),
            lt
          );
        }
      }
    }

    // 5. Baby's breath + sparkles (fade in by rank)
    const babies = [];
    const NB = 150;
    for (let i = 0; i < NB; i++) {
      const a = R() * 2 * Math.PI;
      const el = uniform(0.20, 1.42);
      const rr = uniform(0.42, 0.62);
      babies.push({
        x: rr * Math.cos(a) * Math.cos(el),
        y: C[1] + rr * Math.sin(el) - 0.04,
        z: rr * Math.sin(a) * Math.cos(el),
        phase: uniform(0, 6.28),
        rank: i / NB,
      });
    }

    const sparkles = [];
    const NS = 40;
    for (let i = 0; i < NS; i++) {
      const a = R() * 2 * Math.PI;
      const rr = uniform(0.75, 0.95);
      sparkles.push({
        x: rr * Math.cos(a),
        y: uniform(-0.3, 1.0),
        z: rr * Math.sin(a),
        phase: uniform(0, 6.28),
        speed: uniform(1.5, 4.0),
      });
    }

    return { pts, groups, flowers, babies, sparkles, neck: knot, By, gStalks };
  }

  // =========================================================================
  // Floating decorations that drift up behind the bouquet
  // =========================================================================
  const PINKS = colorChoice !== "default" ? PALETTES[PETAL_LILAC].slice(1, 5) : ["#d8b4fe", "#c084fc", "#e9d5ff", "#a855f7"];
  const GOLDS = ["#ffd27a", "#ffe08a", "#fff0b8", "#ffcf70"];
  const CYANS = colorChoice !== "default" ? PALETTES[PETAL_BLUE].slice(1, 5) : ["#60a5fa", "#8fcbf6", "#a9dbfb", "#c4e8ff"];
  const HEART_COLORS = colorChoice !== "default" ? PALETTES[PETAL_LILAC].slice(1, 4) : ["#c084fc", "#a855f7", "#e879f9"];

  const BIG_HEART = [
    " _   _ ",
    "( \\ / )",
    " \\   / ",
    "  \\ /  ",
    "   v   ",
  ];
  const MID_HEART = [
    "/\\/\\",
    "\\  /",
    " \\/ ",
  ];
  const BURST = [
    " + ",
    "+*+",
    " + ",
  ];

  const PARTICLE_KINDS = [
    { n: 3, art: BIG_HEART, colors: PINKS, speed: [0.022, 0.040], sway: 0.012, twinkle: false },
    { n: 5, art: MID_HEART, colors: PINKS.concat(HEART_COLORS), speed: [0.022, 0.045], sway: 0.010, twinkle: false },
    { n: 10, art: ["<3"], colors: HEART_COLORS.concat(PINKS, CYANS), speed: [0.024, 0.048], sway: 0.008, twinkle: false },
    { n: 4, art: BURST, colors: GOLDS, speed: [0.020, 0.042], sway: 0.005, twinkle: true },
    { n: 9, art: ["*"], colors: GOLDS, speed: [0.020, 0.050], sway: 0.005, twinkle: true },
    { n: 7, art: ["+"], colors: CYANS, speed: [0.025, 0.052], sway: 0.005, twinkle: true },
    { n: 5, art: ["x"], colors: PINKS, speed: [0.025, 0.052], sway: 0.006, twinkle: false },
    { n: 8, art: ["o"], colors: CYANS, speed: [0.025, 0.060], sway: 0.006, twinkle: false },
    { n: 4, art: ["O"], colors: CYANS, speed: [0.025, 0.045], sway: 0.006, twinkle: false },
    { n: 5, art: ["(@)"], colors: PINKS, speed: [0.025, 0.048], sway: 0.007, twinkle: false },
    { n: 8, art: ["~"], colors: ["#e9d5ff", "#c4e8ff"], speed: [0.022, 0.045], sway: 0.008, twinkle: false },
    { n: 6, art: ["."], colors: GOLDS.concat(CYANS), speed: [0.025, 0.048], sway: 0.004, twinkle: true },
  ];

  let particles = [];
  const rnd = (a, b) => a + Math.random() * (b - a);

  function resetParticles() {
    particles = [];
    for (const k of PARTICLE_KINDS) {
      for (let i = 0; i < k.n; i++) {
        particles.push({
          k,
          x: Math.random(),
          y: rnd(0, 1.15),
          sp: rnd(k.speed[0], k.speed[1]),
          phase: rnd(0, 6.28),
          ci: (Math.random() * k.colors.length) | 0,
          appear: rnd(3.0, 9.0),
        });
      }
    }
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.y -= p.sp * dt;
      if (p.y < -0.12) {
        p.y = 1.1 + Math.random() * 0.1;
        p.x = Math.random();
        p.ci = (Math.random() * p.k.colors.length) | 0;
      }
    }
  }

  resetParticles();

  // =========================================================================
  // Canvas & character grid layout
  // =========================================================================
  const wrap = document.getElementById("wrap");
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scene = buildScene();
  const G = new Float32Array(scene.groups.length);

  let L = null;
  let chars = new Uint16Array(0);
  let colors = [];
  let zbuf = new Float32Array(0);

  // Interactive pointer parallax & tap-to-burst hearts
  let pointerX = 0;
  let pointerY = 0;
  let happyUntil = 0;
  const tapBursts = [];

  if (window.addEventListener) {
    window.addEventListener("pointermove", (e) => {
      if (!L) return;
      pointerX = (e.clientX / L.W - 0.5) * 2;
      pointerY = (e.clientY / L.H - 0.5) * 2;
    });
    window.addEventListener("pointerdown", (e) => {
      if (!L) return;
      happyUntil = performance.now() / 1000 + 1.2;
      const nx = e.clientX / L.W;
      const ny = e.clientY / L.H;
      const glyphs = ["<3", "♥", "*", "+"];
      const palette = ["#d8b4fe", "#c084fc", "#93c5fd", "#fbcfe8", "#fde047"];
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 0.14 + Math.random() * 0.18;
        tapBursts.push({
          x: nx,
          y: ny,
          vx: Math.cos(ang) * spd * 0.5,
          vy: Math.sin(ang) * spd - 0.14,
          life: 1.0,
          glyph: glyphs[i % glyphs.length],
          color: palette[i % palette.length],
        });
      }
    });
  }

  const fontStr = (px) => FONT_WEIGHT + " " + px.toFixed(2) + "px " + FONT_FAMILY;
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

    const isSmall = W < 640;
    const fontSize = isSmall
      ? Math.max(6.8, Math.min(11.5, Math.min(W / (88 * 0.60), H / (58 * 1.12))))
      : Math.max(10, Math.min(16, Math.min(W / 68, H / 52)));
    ctx.font = fontStr(fontSize);
    ctx.textBaseline = "top";
    const cw = Math.max(isSmall ? 3.8 : 6, ctx.measureText("M").width);
    const ch = Math.max(isSmall ? 7.8 : 10, fontSize * 1.12);
    const cols = Math.max(isSmall ? 68 : 40, Math.floor(W / cw));
    const rows = Math.max(30, Math.floor(H / ch));
    const ox = Math.floor((W - cols * cw) * 0.5);
    const oy = Math.floor((H - rows * ch) * 0.5);

    L = { W, H, dpr, isSmall, fontSize, cw, ch, cols, rows, ox, oy };
    if (ctx.createRadialGradient) {
      auraGrad = ctx.createRadialGradient(W * 0.5, H * 0.44, 10, W * 0.5, H * 0.48, Math.max(W, H) * 0.52);
      auraGrad.addColorStop(0, "#120c26");
      auraGrad.addColorStop(0.55, "#070916");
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

  // =========================================================================
  // Cat mascot ASCII art at the bottom
  // =========================================================================
  const CAT_LINES = [
    "     ..   ..     ",
    "   ..       ..   ",
    "  .           .  ",
    " (   /\\___/\\   ) ",
    "(   (  owo  )   )",
    " (   \\_____/   ) ",
    "  .           .  ",
    "   ..       ..   ",
    "     (     )     ",
    "     (  <3 )--   ",
    "      \\___/      ",
    "     (_) (_)     ",
  ];

  function putChar(col, row, ch, color, z = 999) {
    if (col < 0 || col >= L.cols || row < 0 || row >= L.rows) return;
    const idx = row * L.cols + col;
    if (z >= zbuf[idx]) {
      zbuf[idx] = z;
      chars[idx] = ch.charCodeAt(0);
      colors[idx] = color;
    }
  }

  function putText(startCol, row, text, color, z = 999) {
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch !== " ") {
        putChar(startCol + i, row, ch, color, z);
      }
    }
  }

  const easeOutCubic = (x) => {
    const c = Math.max(0, Math.min(1, x));
    return 1 - Math.pow(1 - c, 3);
  };

  function drawParticles(t) {
    for (const p of particles) {
      if (t < p.appear) continue;
      const alpha = Math.min(1, (t - p.appear) / 0.9);

      const swayX = Math.sin(t * 1.4 + p.phase) * p.k.sway;
      const baseCol = Math.round((p.x + swayX) * L.cols);
      const baseRow = Math.round(p.y * L.rows);

      let colorIdx = p.ci;
      if (p.k.twinkle) {
        const pulse = Math.sin(t * 4.0 + p.phase);
        if (pulse < -0.55) continue;
        colorIdx = (p.ci + Math.floor(t * 2.2 + p.phase)) % p.k.colors.length;
      }
      const color = p.k.colors[colorIdx];
      if (alpha < 0.35) {
        putChar(baseCol, baseRow, ".", color, -50);
        continue;
      }
      if (alpha < 0.65) {
        putChar(baseCol, baseRow, "+", color, -50);
        continue;
      }
      const art = p.k.art;
      const halfH = Math.floor(art.length / 2);

      for (let r = 0; r < art.length; r++) {
        const line = art[r];
        const halfW = Math.floor(line.length / 2);
        for (let c = 0; c < line.length; c++) {
          if (line[c] !== " ") {
            putChar(baseCol + c - halfW, baseRow + r - halfH, line[c], color, -50);
          }
        }
      }
    }
  }

  function drawBouquet(t, centerCol, centerRow, scaleRows) {
    const yaw = Math.sin(t * 0.38) * 0.34 + pointerX * 0.22;
    const pitch = 0.08 + Math.sin(t * 0.25) * 0.04 - pointerY * 0.12;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const light = [-0.65, 0.55, 0.52];
    const lightLen = Math.hypot(light[0], light[1], light[2]);
    const lx = light[0] / lightLen;
    const ly = light[1] / lightLen;
    const lz = light[2] / lightLen;

    const aspect = L.ch / L.cw;
    const scaleCols = scaleRows * aspect;

    // Precompute per-flower radial bloom progress (staggered like the video)
    const flowerBlooms = scene.flowers.map((_, idx) => {
      const stagger = idx * 0.09;
      return easeOutCubic((t - (1.22 + stagger)) / 1.05);
    });

    // Draw glowing flower buds riding at the tips of growing stalks (0.45s -> 1.55s)
    const stalkU = easeOutCubic(G[scene.gStalks]);
    if (stalkU > 0.05 && t < 1.85) {
      for (let i = 0; i < scene.flowers.length; i++) {
        if (flowerBlooms[i] > 0.25) continue;
        const [fx, fy, fz] = scene.flowers[i].pos;
        const bx = fx * Math.pow(stalkU, 0.85);
        const by = scene.By + 0.04 + stalkU * (fy - (scene.By + 0.04));
        const bz = fz * Math.pow(stalkU, 0.9) + 0.02;
        const rx = bx * cosY + bz * sinY;
        const rz0 = -bx * sinY + bz * cosY;
        const ry = by * cosP - rz0 * sinP;
        const rz = by * sinP + rz0 * cosP;
        const persp = 1 / (1 - rz * 0.22);
        const col = Math.round(centerCol + rx * scaleCols * persp);
        const row = Math.round(centerRow - ry * scaleRows * persp);
        const budColor = i % 2 === 0 ? "#93c5fd" : "#d8b4fe";
        putChar(col, row - 1, "#", "#e0f2fe", rz + 0.15);
        putChar(col - 1, row, "*", budColor, rz + 0.15);
        putChar(col, row, "@", "#fde047", rz + 0.16);
        putChar(col + 1, row, "*", budColor, rz + 0.15);
      }
    }

    // Project 3D scene points with per-component growth & radial flower blooming
    for (let i = 0; i < scene.pts.length; i++) {
      const p = scene.pts[i];
      let px = p.x;
      let py = p.y;
      let pz = p.z;
      let prog = easeOutCubic(G[p.group]);

      if (p.flIdx >= 0) {
        const bloom = flowerBlooms[p.flIdx];
        if (bloom <= 0.01) continue;
        prog = bloom;
        if (p.order > bloom * 1.05) continue;
        const flPos = scene.flowers[p.flIdx].pos;
        const expand = 0.26 + 0.74 * bloom;
        px = flPos[0] + (p.x - flPos[0]) * expand;
        py = flPos[1] + (p.y - flPos[1]) * expand;
        pz = flPos[2] + (p.z - flPos[2]) * expand;
      } else {
        if (prog <= 0.01) continue;
        if (p.order > prog) continue;
      }

      const rx = px * cosY + pz * sinY;
      const rz0 = -px * sinY + pz * cosY;
      const ry = py * cosP - rz0 * sinP;
      const rz = py * sinP + rz0 * cosP;

      const rnx = p.nx * cosY + p.nz * sinY;
      const rnz0 = -p.nx * sinY + p.nz * cosY;
      const rny = p.ny * cosP - rnz0 * sinP;
      const rnz = p.ny * sinP + rnz0 * cosP;

      const persp = 1 / (1 - rz * 0.22);
      const col = Math.round(centerCol + rx * scaleCols * persp);
      const row = Math.round(centerRow - ry * scaleRows * persp);

      const rawDot = rnx * lx + rny * ly + rnz * lz;
      const ndotl =
        p.shadeHint >= 0
          ? Math.max(0.08, Math.min(1, p.shadeHint * 0.72 + Math.max(0, rawDot) * 0.28))
          : Math.max(0.08, Math.min(1, rawDot * 0.60 + 0.38));

      const ramp = RAMPS[p.mat];
      const pal = PALETTES[p.mat];
      const cIdx = Math.min(ramp.length - 1, Math.max(1, Math.floor(ndotl * (ramp.length - 0.01))));
      const pIdx = Math.min(pal.length - 1, Math.floor(ndotl * (pal.length - 0.01)));
      const fade = Math.min(1, (prog - p.order) / 0.22);
      const ch = fade < 0.35 ? "." : fade < 0.65 && ramp.length > 3 ? ramp[2] : ramp[cIdx];

      putChar(col, row, ch, pal[pIdx], rz);
    }

    // Project baby's breath
    const babyStart = 1.9;
    const babyProgress = Math.max(0, Math.min(1, (t - babyStart) / 1.6));
    if (babyProgress > 0) {
      for (const b of scene.babies) {
        if (b.rank > babyProgress) continue;
        const rx = b.x * cosY + b.z * sinY;
        const rz0 = -b.x * sinY + b.z * cosY;
        const ry = b.y * cosP - rz0 * sinP;
        const rz = b.y * sinP + rz0 * cosP;
        const persp = 1 / (1 - rz * 0.22);
        const col = Math.round(centerCol + rx * scaleCols * persp);
        const row = Math.round(centerRow - ry * scaleRows * persp);
        const tw = Math.sin(t * 2.5 + b.phase);
        const ch = tw > 0.55 ? "*" : tw > -0.2 ? "+" : ".";
        const colr = tw > 0.35 ? "#f5f3ff" : "#d8ecff";
        putChar(col, row, ch, colr, rz + 0.05);
      }
    }

    // Project orbiting bouquet sparkles
    if (t > 1.7) {
      for (const sp of scene.sparkles) {
        const pulse = Math.sin(t * sp.speed + sp.phase);
        if (pulse < 0.1) continue;
        const rx = sp.x * cosY + sp.z * sinY;
        const rz0 = -sp.x * sinY + sp.z * cosY;
        const ry = sp.y * cosP - rz0 * sinP;
        const rz = sp.y * sinP + rz0 * cosP;
        const persp = 1 / (1 - rz * 0.22);
        const col = Math.round(centerCol + rx * scaleCols * persp);
        const row = Math.round(centerRow - ry * scaleRows * persp);
        const ch = pulse > 0.75 ? "*" : pulse > 0.45 ? "+" : ".";
        putChar(col, row, ch, pulse > 0.7 ? "#fff6d6" : "#e9d5ff", rz + 0.08);
      }
    }
  }

  const TYPE_START = 3.8;
  const TYPE_DUR = 5.4;

  function getTypedCaption(t) {
    if (t <= TYPE_START) return "";
    const charCount = Math.min(
      MESSAGE_TEXT.length,
      Math.floor(((t - TYPE_START) / TYPE_DUR) * MESSAGE_TEXT.length)
    );
    return charCount > 0 ? MESSAGE_TEXT.slice(0, charCount) : "";
  }

  function drawCatAndCaption(t, centerCol, neckRow, absNowSec) {
    if (t > 0.35) {
      putText(centerCol - 1, neckRow, "(I)", "#eef6ff", 20);
    }

    const catProg = Math.max(0, Math.min(1, (t - 0.7) / 1.15));
    if (catProg > 0) {
      const startRow = neckRow + 1;
      const catLeft = centerCol - Math.floor(CAT_LINES[0].length / 2);
      const visibleRows = Math.ceil(catProg * CAT_LINES.length);

      // Cute blinking & happy >w< reaction on click/tap
      const isHappy = absNowSec < happyUntil;
      const blinkCycle = t % 4.2;
      const isBlink = blinkCycle > 3.9;
      const faceStr = isHappy ? ">w<" : isBlink ? "^w^" : "owo";
      const tailFrames = ["--", "-~", "~~", "~-"];
      const tailStr = tailFrames[Math.floor(t * 4) % tailFrames.length];

      for (let r = 0; r < visibleRows && r < CAT_LINES.length; r++) {
        let line = CAT_LINES[r];
        if (r === 4) line = line.replace("owo", faceStr);
        if (r === 9) line = line.replace("--", tailStr);
        const firstNonSpace = line.search(/\S/);
        const lastNonSpace = line.search(/\S\s*$/);
        for (let c = -1; c <= line.length; c++) {
          const ch = c >= 0 && c < line.length ? line[c] : " ";
          if (ch === " ") {
            if (firstNonSpace >= 0 && c >= firstNonSpace - 1 && c <= lastNonSpace + 1) {
              putChar(catLeft + c, startRow + r, " ", BG_COLOR, 24);
            }
            continue;
          }
          let color = "#d8e6f8";
          if (r === 4 && c >= 7 && c <= 9) {
            color = c === 8 ? "#d8b4fe" : isHappy ? "#f472b6" : "#ffd27a";
          } else if (r === 9 && (c === 8 || c === 9)) {
            color = isHappy ? "#f472b6" : "#c084fc";
          }
          putChar(catLeft + c, startRow + r, ch, color, 25);
        }
      }

      if (catProg >= 0.85) {
        const wiggle = Math.sin(t * 5.2) > 0 ? 0 : 1;
        const wigColor = Math.sin(t * 3.0) > 0 ? "#a9dbfb" : "#e9d5ff";
        putText(catLeft - 3 - wiggle, startRow + 4, "((", wigColor, 25);
        putText(catLeft + CAT_LINES[0].length + 1 + wiggle, startRow + 4, "))", wigColor, 25);
      }
    }

    if (!L.isSmall) {
      const shown = getTypedCaption(t);
      if (shown) {
        const msgRow = neckRow + 1 + CAT_LINES.length + 1;
        const msgCol = centerCol - Math.floor(MESSAGE_TEXT.length / 2);
        putChar(msgCol - 1, msgRow, " ", BG_COLOR, 29);
        for (let i = 0; i < shown.length; i++) {
          putChar(msgCol + i, msgRow, shown[i], "#d8b4fe", 30);
        }
        putChar(msgCol + shown.length, msgRow, " ", BG_COLOR, 29);
      }
    }
  }

  // =========================================================================
  // Main render loop
  // =========================================================================
  let startTime = null;
  let lastTime = null;
  let lastRenderMs = 0;

  function frame(now) {
    if (startTime === null) {
      startTime = isPreview ? now - 9500 : now;
      lastTime = now;
    }
    if (!isPreview && L.W < 640 && lastRenderMs && now - lastRenderMs < 32) {
      requestAnimationFrame(frame);
      return;
    }
    lastRenderMs = now;
    const t = (now - startTime) / 1000;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    updateParticles(dt);

    for (let i = 0; i < scene.groups.length; i++) {
      const g = scene.groups[i];
      G[i] = Math.max(0, Math.min(1, (t - g.start) / g.dur));
    }

    chars.fill(0);
    zbuf.fill(-1e9);

    const centerCol = Math.floor(L.cols / 2);
    const isPortrait = L.H > L.W * 1.15;
    const aspect = L.ch / L.cw;
    const scaleRows = Math.min(
      L.rows * (isPortrait ? 0.34 : 0.44),
      (L.cols * 0.50) / aspect
    );
    const bouquetCenterRow = isPortrait
      ? Math.round(L.rows * 0.46 - 0.14 * scaleRows)
      : Math.round(L.rows * 0.44);
    const neckRow = Math.round(bouquetCenterRow + 0.50 * scaleRows);

    drawParticles(t);
    drawBouquet(t, centerCol, bouquetCenterRow, scaleRows);
    drawCatAndCaption(t, centerCol, neckRow, now / 1000);

    // Update & render interactive tap-to-burst hearts
    for (let i = tapBursts.length - 1; i >= 0; i--) {
      const b = tapBursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 0.12 * dt;
      b.life -= dt * 0.9;
      if (b.life <= 0) {
        tapBursts.splice(i, 1);
        continue;
      }
      putText(Math.round(b.x * L.cols), Math.round(b.y * L.rows), b.glyph, b.color, 60);
    }

    // Subtle dreamy midnight-lilac radial aura behind the bouquet (cached in layout)
    ctx.fillStyle = auraGrad || BG_COLOR;
    ctx.fillRect(0, 0, L.W, L.H);
    ctx.font = fontStr(L.fontSize);

    let lastColor = "";
    for (let r = 0; r < L.rows; r++) {
      const y = L.oy + r * L.ch;
      const base = r * L.cols;
      for (let c = 0; c < L.cols; c++) {
        const code = chars[base + c];
        if (code === 0) continue;
        const colr = colors[base + c];
        if (colr !== lastColor) {
          ctx.fillStyle = colr;
          lastColor = colr;
        }
        ctx.fillText(String.fromCharCode(code), L.ox + c * L.cw, y);
      }
    }

    if (L.isSmall) {
      const shown = getTypedCaption(t);
      if (shown) {
        const msgSize = Math.max(12, Math.min(14.5, L.W / 29));
        const baseY = Math.min(
          L.H - msgSize * 2.4,
          L.oy + (neckRow + 1 + CAT_LINES.length + 2.2) * L.ch
        );
        ctx.save();
        ctx.font = FONT_WEIGHT + " " + msgSize.toFixed(1) + "px " + FONT_FAMILY;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#d8b4fe";
        ctx.shadowColor = BG_COLOR;
        ctx.shadowBlur = 8;
        const maxLineW = L.W * 0.88;
        if (ctx.measureText(MESSAGE_TEXT).width <= maxLineW) {
          ctx.fillText(shown, L.W * 0.5, baseY, maxLineW);
        } else {
          const mid = Math.floor(MESSAGE_TEXT.length * 0.55);
          const sp = MESSAGE_TEXT.lastIndexOf(" ", mid + 6);
          const cut = sp > 8 ? sp : mid;
          const line1 = MESSAGE_TEXT.slice(0, cut).trimEnd();
          const line2Start = cut + (MESSAGE_TEXT[cut] === " " ? 1 : 0);
          const line2 = MESSAGE_TEXT.slice(line2Start).trimStart();
          ctx.fillText(shown.slice(0, Math.min(shown.length, line1.length)), L.W * 0.5, baseY, maxLineW);
          if (shown.length > line2Start) {
            const l2Shown = line2.slice(0, shown.length - line2Start);
            if (l2Shown) {
              ctx.fillText(l2Shown, L.W * 0.5, baseY + msgSize * 1.45, maxLineW);
            }
          }
        }
        ctx.restore();
      }
    }

    if (!isPreview) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
