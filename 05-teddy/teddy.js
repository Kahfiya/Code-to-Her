(() => {
  "use strict";

  const FONT_FAMILY = '"Cascadia Mono", "Consolas", system-ui, sans-serif';
  const params = new URLSearchParams((window.location && window.location.search) || "");
  const isPreview = params.get("preview") === "1";
  const colorChoice = (params.get("color") || "default").toLowerCase();
  const demoOpenT = params.get("demo");
  const rawName = (params.get("to") || params.get("name") || "").trim().slice(0, 32);
  const PROMPT_TEXT = rawName ? `A gift for ${rawName} — click to open ♥` : "Click the gift to open ♥";
  const CAPTION = rawName
    ? `Sending the warmest bear hug to ${rawName} ♥`
    : "Sending the warmest bear hug to you ♥";

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const ss = (x, a, b) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const easeInOut = (x) => {
    const c = clamp(x, 0, 1);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  };

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Pointillism engine helpers (inspired directly by Carcus0013/engine/pointillism.py) ----
  function mixRgb(a, b, w) {
    const k = clamp(w, 0, 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }

  function rgbStr(c, alpha = 1) {
    const r = clamp(Math.round(c[0]), 0, 255);
    const g = clamp(Math.round(c[1]), 0, 255);
    const b = clamp(Math.round(c[2]), 0, 255);
    return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
  }

  function makeGauss(rng) {
    return () => {
      const u = Math.max(1e-6, rng());
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rng());
    };
  }

  function samplePalette(rng, gauss, pal, g, spread = 0.45, jitter = 0.06) {
    const idx = clamp(Math.round(clamp(g, 0, 1) * (pal.length - 1) + gauss() * spread), 0, pal.length - 1);
    const base = pal[idx];
    const j = 1 + gauss() * jitter;
    return [clamp(base[0] * j, 0, 255), clamp(base[1] * j, 0, 255), clamp(base[2] * j, 0, 255)];
  }

  function gradientAt(stops, t) {
    if (t <= stops[0][0]) return stops[0][1];
    if (t >= stops[stops.length - 1][0]) return stops[stops.length - 1][1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [t0, c0] = stops[i];
      const [t1, c1] = stops[i + 1];
      if (t <= t1) return mixRgb(c0, c1, (t - t0) / Math.max(1e-6, t1 - t0));
    }
    return stops[stops.length - 1][1];
  }

  // Palettes matching Carcus0013 natural organic pointillism
  const PAL_BLUE = [[44, 58, 114], [64, 88, 158], [92, 124, 202], [130, 166, 236], [180, 206, 250]];
  let PAL_CORAL = [[142, 60, 78], [180, 82, 98], [214, 112, 120], [236, 146, 142], [248, 186, 178]];
  const PAL_CREAM = [[196, 206, 230], [224, 230, 244], [246, 242, 234]];
  let PAL_HEART = [[126, 22, 24], [166, 36, 34], [204, 54, 40], [230, 80, 52], [246, 114, 72]];
  let PAL_NOSE = [[156, 32, 34], [198, 52, 46], [232, 82, 68]];
  let PAL_BOX = [[136, 56, 78], [168, 78, 100], [198, 102, 122], [224, 138, 154], [242, 182, 194]];
  const PAL_RIB = [[108, 132, 174], [150, 180, 222], [194, 220, 248], [240, 246, 255]];

  const TEDDY_THEMES = {
    crimson: {
      heart: [[127, 29, 29], [165, 36, 36], [205, 48, 48], [235, 76, 76], [252, 132, 132]],
      box: [[120, 28, 40], [158, 38, 54], [196, 52, 72], [224, 86, 104], [246, 142, 156]],
    },
    pink: {
      heart: [[148, 28, 78], [186, 48, 104], [219, 72, 132], [242, 114, 168], [252, 176, 210]],
      box: [[142, 42, 88], [180, 62, 114], [214, 90, 144], [238, 132, 178], [252, 188, 218]],
    },
    lilac: {
      heart: [[91, 33, 140], [124, 58, 186], [154, 88, 222], [192, 132, 246], [228, 194, 254]],
      box: [[88, 42, 136], [118, 66, 176], [152, 98, 210], [186, 142, 236], [224, 198, 250]],
    },
    blue: {
      heart: [[29, 78, 176], [37, 99, 214], [59, 130, 246], [96, 165, 250], [168, 212, 255]],
      box: [[30, 64, 138], [42, 90, 180], [64, 124, 216], [108, 164, 240], [176, 214, 252]],
    },
    gold: {
      heart: [[146, 76, 14], [188, 108, 18], [226, 148, 28], [246, 188, 64], [254, 226, 128]],
      box: [[138, 74, 22], [176, 106, 34], [214, 144, 52], [238, 184, 92], [252, 222, 152]],
    },
    sunset: {
      heart: [[164, 48, 32], [202, 74, 46], [236, 106, 68], [248, 142, 98], [254, 188, 146]],
      box: [[154, 52, 46], [192, 78, 64], [226, 112, 92], [244, 148, 126], [254, 194, 174]],
    },
  };
  if (TEDDY_THEMES[colorChoice]) {
    PAL_HEART = TEDDY_THEMES[colorChoice].heart;
    PAL_BOX = TEDDY_THEMES[colorChoice].box;
    PAL_CORAL = TEDDY_THEMES[colorChoice].box;
    PAL_NOSE = TEDDY_THEMES[colorChoice].heart.slice(1, 4);
  }

  const SKY_STOPS = [
    [0.0, [14, 22, 46]],
    [0.42, [28, 42, 80]],
    [0.72, [48, 64, 108]],
    [1.0, [26, 40, 68]],
  ];
  const CLOUD_LIT = [[224, 232, 248], [194, 206, 232]];
  const CLOUD_SHADE = [[74, 90, 136], [96, 114, 162]];
  const TREE_PAL = [[28, 52, 48], [38, 68, 58], [52, 86, 70], [22, 40, 38]];
  const WATER_STOPS = [
    [0.0, [36, 54, 88]],
    [0.45, [46, 68, 106]],
    [1.0, [28, 46, 78]],
  ];

  const LIGHT_DIR = (() => {
    const lx = -0.38, ly = -0.54, lz = 0.75; // canvas Y points down, so sun is upper-left
    const n = Math.hypot(lx, ly, lz);
    return [lx / n, ly / n, lz / n];
  })();

  function shadeColor(rng, gauss, pal, nx, ny, nz, bias = 0) {
    const dot = clamp(nx * LIGHT_DIR[0] + ny * LIGHT_DIR[1] + nz * LIGHT_DIR[2], -0.45, 1.0);
    const rim = Math.pow(clamp(1 - Math.abs(nz), 0, 1), 2.0) * 0.20;
    const g = clamp(0.42 + 0.54 * dot + bias + rim, 0, 1);
    let col = samplePalette(rng, gauss, pal, g, 0.42, 0.055);
    const warm = Math.pow(clamp(dot, 0, 1), 2.1) * 0.16;
    if (warm > 0.01) col = mixRgb(col, [255, 244, 232], warm);
    return col;
  }

  // ---- Dense Zero-Gap Pointillist Sprite Builder ----
  // Renders a silky undercoat + thousands of overlapping stamped round dots onto an offscreen canvas
  function makeSpriteCanvas(sizePx, drawFn) {
    const c = document.createElement("canvas");
    c.width = sizePx;
    c.height = sizePx;
    const g = c.getContext("2d");
    drawFn(g, sizePx);
    return c;
  }

  function stampDotsBatch(ctx, dots) {
    // Sort far to near like pointillism.py paint()
    dots.sort((a, b) => a.z - b.z);
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      ctx.fillStyle = rgbStr(d.col);
      ctx.beginPath();
      ctx.arc(d.px, d.py, d.rad, 0, TAU);
      ctx.fill();
    }
  }

  function pushEllipsoidDots(rng, gauss, dots, cx, cy, sizePx, rx, ry, rz, pal, count, bias, postColor = null, tilt = 0) {
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const rBase = sizePx * 0.5;
    // Pass 1: Large overlapping foundation dots so 0% dark holes exist anywhere inside shape
    const baseCount = Math.max(120, Math.floor(count * 0.16));
    for (let i = 0; i < baseCount; i++) {
      const phi = rng() * TAU;
      const rr = Math.sqrt(rng()) * 0.94;
      const dx = rr * Math.cos(phi), dy = rr * Math.sin(phi);
      const dz = Math.sqrt(Math.max(0.05, 1 - dx * dx - dy * dy));
      const sx = dx * rx, sy = dy * ry;
      const lx = sx * ct - sy * st, ly = sx * st + sy * ct;
      let nx = (lx * ct + ly * st) / (rx * rx), ny = (-lx * st + ly * ct) / (ry * ry);
      const nl = Math.hypot(nx, ny, dz / rz) || 1;
      let col = shadeColor(rng, gauss, pal, (nx * ct - ny * st) / nl, (nx * st + ny * ct) / nl, (dz / rz) / nl, bias - 0.12);
      if (postColor) col = postColor(cx + lx, cy + ly, dz, nx / nl, ny / nl, dz / nl, col);
      dots.push({
        px: rBase + (cx + lx) * rBase,
        py: rBase - (cy + ly) * rBase,
        z: dz * rz - 0.05,
        rad: (sizePx / 520) * (3.8 + rng() * 3.2),
        col,
      });
    }
    // Pass 2: Dense fine impressionist pointillism texture on top
    for (let i = 0; i < count; i++) {
      const phi = rng() * TAU;
      const rr = Math.sqrt(rng()) * 0.995;
      const dx = rr * Math.cos(phi), dy = rr * Math.sin(phi);
      const dz = Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy));
      const sx = dx * rx, sy = dy * ry, sz = dz * rz;
      const lx = sx * ct - sy * st, ly = sx * st + sy * ct;
      let nx0 = (lx * ct + ly * st) / (rx * rx), ny0 = (-lx * st + ly * ct) / (ry * ry);
      let nx = nx0 * ct - ny0 * st, ny = -(nx0 * st + ny0 * ct), nz = sz / (rz * rz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      let col = shadeColor(rng, gauss, pal, nx, ny, nz, bias);
      if (postColor) col = postColor(cx + lx, cy + ly, sz, nx, -ny, nz, col);
      dots.push({
        px: rBase + (cx + lx) * rBase,
        py: rBase - (cy + ly) * rBase,
        z: sz + rng() * 0.015,
        rad: (sizePx / 520) * (1.45 + rng() * 1.95),
        col,
      });
    }
  }

  // Pre-build high-density zero-gap Pointillist Sprites (560x560 crisp sprites -> smooth & 0 holes!)
  const SPR_SIZE = 560;

  const teddyBaseSprite = makeSpriteCanvas(SPR_SIZE, (ctx, sz) => {
    const rng = createRng(9011);
    const gauss = makeGauss(rng);
    const dots = [];
    const h = sz * 0.5;

    // 1. Torso & Belly (deep overlapping plush underpaint + fine dots)
    pushEllipsoidDots(rng, gauss, dots, 0, -0.08, sz, 0.37, 0.32, 0.25, PAL_BLUE, 5200, 0.0, (x, y, z, nx, ny, nz, col) => {
      if (y < -0.18 && nz > 0.30) {
        return mixRgb(col, samplePalette(rng, gauss, PAL_CREAM, 0.68, 0.3, 0.04), ss(-y, 0.18, 0.34) * 0.72);
      }
      return col;
    });

    // 2. Outstretched Arms (seamless from blue shoulders to coral paws)
    for (const side of [-1, 1]) {
      pushEllipsoidDots(rng, gauss, dots, side * 0.35, -0.07, sz, 0.24, 0.118, 0.125, PAL_CORAL, 1650, 0.02, (x, y, z, nx, ny, nz, col) => {
        const sh = ss(0.42 - Math.abs(x), 0.0, 0.18) * ss(y, -0.10, 0.04);
        return sh > 0.02 ? mixRgb(col, samplePalette(rng, gauss, PAL_BLUE, 0.62, 0.35, 0.04), sh * 0.85) : col;
      }, side * -0.28);
    }

    // 3. Wide Plump Sitting Feet (pale cream top sheen -> rosy coral bottom)
    for (const side of [-1, 1]) {
      pushEllipsoidDots(rng, gauss, dots, side * 0.235, -0.40, sz, 0.255, 0.125, 0.15, PAL_CORAL, 2000, 0.02, (x, y, z, nx, ny, nz, col) => {
        const pad = ss(ny, 0.12, 0.68) * ss(nz, 0.15, 0.72);
        return pad > 0.02 ? mixRgb(col, samplePalette(rng, gauss, PAL_CREAM, 0.72, 0.3, 0.04), pad * 0.72) : col;
      }, side * -0.10);
    }

    // 4. Cushioned Head + Outer/Inner Ears (seamlessly overlapping chest top)
    pushEllipsoidDots(rng, gauss, dots, 0, 0.30, sz, 0.34, 0.21, 0.24, PAL_BLUE, 4400, 0.05);
    for (const side of [-1, 1]) {
      pushEllipsoidDots(rng, gauss, dots, side * 0.215, 0.47, sz, 0.105, 0.085, 0.075, PAL_BLUE, 750, 0.02);
      pushEllipsoidDots(rng, gauss, dots, side * 0.215, 0.47, sz, 0.058, 0.048, 0.04, PAL_CORAL, 280, 0.04);
    }

    // 5. Snout + Nose strictly layered in front of head front
    const snoutStart = dots.length;
    pushEllipsoidDots(rng, gauss, dots, 0, 0.256, sz, 0.092, 0.052, 0.05, PAL_CREAM, 450, 0.10);
    for (let i = snoutStart; i < dots.length; i++) dots[i].z += 0.26;
    const noseStart = dots.length;
    pushEllipsoidDots(rng, gauss, dots, 0, 0.268, sz, 0.045, 0.025, 0.03, PAL_NOSE, 240, 0.14);
    for (let i = noseStart; i < dots.length; i++) dots[i].z += 0.34;

    stampDotsBatch(ctx, dots);

    // Glossy obsidian eyes with soft pointillist glints
    for (const side of [-1, 1]) {
      const ex = h + side * 0.078 * h;
      const ey = h - 0.315 * h;
      for (let i = 0; i < 45; i++) {
        const a = rng() * TAU, rr = Math.sqrt(rng()) * 0.025 * h;
        ctx.fillStyle = rgbStr([16 + rng() * 14, 18 + rng() * 16, 30 + rng() * 20]);
        ctx.beginPath();
        ctx.arc(ex + Math.cos(a) * rr, ey + Math.sin(a) * rr, (sz / 520) * (1.5 + rng() * 1.6), 0, TAU);
        ctx.fill();
      }
      // Crisp bright eye highlight glint
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 0.007 * h, ey - 0.008 * h, (sz / 520) * 2.5, 0, TAU);
      ctx.fill();
    }
  });

  // Separate dense Heart + Glowing "I LOVE YOU" Sprite (so heart pulses with heartbeat independently!)
  const heartSprite = makeSpriteCanvas(SPR_SIZE, (ctx, sz) => {
    const rng = createRng(9022);
    const gauss = makeGauss(rng);
    const dots = [];
    const h = sz * 0.5;

    // Undercoat + 5,200 lush crimson-coral dots filling 100% of heart without any gap
    for (let pass = 0; pass < 2; pass++) {
      const count = pass === 0 ? 750 : 4600;
      for (let i = 0; i < count; i++) {
        const u = -1 + rng() * 2;
        const ax = Math.abs(u);
        const top = Math.sqrt(Math.max(0, 1 - Math.pow((ax - 0.5) / 0.5, 2))) * 0.36 + 0.54;
        const bot = -0.92 + Math.pow(ax, 1.38) * 1.46;
        let vr = rng();
        if (pass === 1 && rng() < 0.14) vr = rng() < 0.5 ? rng() * 0.08 : 0.92 + rng() * 0.08;
        const v = bot + vr * (top - bot);
        const edgeDist = Math.max(0, Math.min(top - v, v - bot, 1 - ax));
        const bulge = Math.sqrt(edgeDist) * 0.13;

        const x = u * 0.34;
        const y = v * 0.255 - 0.04;
        let nx = u * 0.44, ny = -(v - 0.05) * 0.40, nz = Math.max(0.35, 1 - Math.hypot(nx, ny) * 0.5);
        const nl = Math.hypot(nx, ny, nz) || 1;
        const inTextBand = Math.abs(x) < 0.25 && y > -0.10 && y < 0.05;
        const col = shadeColor(rng, gauss, PAL_HEART, nx / nl, ny / nl, nz / nl, (pass === 0 ? -0.18 : 0.06) + (inTextBand ? -0.18 : 0));
        dots.push({
          px: h + x * h,
          py: h - y * h,
          z: 0.2 + bulge + pass * 0.05 + rng() * 0.01,
          rad: (sz / 520) * (pass === 0 ? 3.8 + rng() * 3.0 : 1.55 + rng() * 2.1),
          col,
        });
      }
    }
    stampDotsBatch(ctx, dots);

    // Crisp luminous dot-painted "I LOVE YOU" embedded seamlessly in heart surface
    const MINI_FONT = {
      I: ["111", "010", "010", "010", "111"],
      L: ["100", "100", "100", "100", "111"],
      O: ["111", "101", "101", "101", "111"],
      V: ["101", "101", "101", "101", "010"],
      E: ["111", "100", "110", "100", "111"],
      Y: ["101", "101", "010", "010", "010"],
      U: ["101", "101", "101", "101", "111"],
      " ": ["0", "0", "0", "0", "0"],
    };
    const phrase = "I LOVE YOU";
    const glyphs = [...phrase].map((c) => MINI_FONT[c] || MINI_FONT[" "]);
    const totalCols = glyphs.reduce((acc, g) => acc + g[0].length + 1, -1);
    const stepX = 0.0135 * h, stepY = 0.0185 * h;
    let cx = h - totalCols * 0.5 * stepX;
    for (const g of glyphs) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === "1") {
            const gx = cx + c * stepX;
            const gy = h + 0.025 * h + (r - 2) * stepY;
            // Warm glow dot halo + bright pearl-white stipple cluster
            ctx.fillStyle = "rgba(255, 225, 190, 0.32)";
            ctx.beginPath();
            ctx.arc(gx, gy, (sz / 520) * 5.2, 0, TAU);
            ctx.fill();
            for (let k = 0; k < 5; k++) {
              ctx.fillStyle = k === 0 ? "#ffffff" : "rgba(255, 248, 240, 0.94)";
              ctx.beginPath();
              ctx.arc(gx + (rng() - 0.5) * 3.0, gy + (rng() - 0.5) * 3.0, (sz / 520) * (1.4 + rng() * 1.1), 0, TAU);
              ctx.fill();
            }
          }
        }
      }
      cx += (g[0].length + 1) * stepX;
    }
  });

  // Zero-gap Dense Pointillist Gift Box Sprite (body + ribbon + bow)
  const boxSprite = makeSpriteCanvas(SPR_SIZE, (ctx, sz) => {
    const rng = createRng(9033);
    const gauss = makeGauss(rng);
    const dots = [];
    const h = sz * 0.5;

    // Box undercoat + 5,200 lush satin dots
    for (let pass = 0; pass < 2; pass++) {
      const count = pass === 0 ? 900 : 4800;
      for (let i = 0; i < count; i++) {
        const u = -1 + rng() * 2;
        const ax = Math.abs(u);
        const topRoof = 0.09 - Math.pow(ax, 1.35) * 0.09;
        const botV = -0.35 + Math.pow(ax, 1.85) * 0.12;
        const v = botV + rng() * (topRoof + 0.085 - botV);
        if (ax > 0.90 && (v > topRoof - 0.035 || v < botV + 0.04)) continue;

        const x = u * 0.34, y = v;
        const isTopLid = y > topRoof - 0.032;
        const isRimShadow = Math.abs(y - (topRoof - 0.036)) < 0.020;
        const onRibbonFront = Math.abs(ax - 0.42) < 0.12;
        const onLidCross = isTopLid && (ax < 0.22 || Math.abs(y - (topRoof - 0.005)) < 0.026);
        const isRibbon = (onRibbonFront || onLidCross) && !isRimShadow;

        const stripe = Math.sin(y * 44) * 0.08;
        let g = (isTopLid ? 0.74 : (u < 0 ? 0.64 : 0.46) - ax * 0.18 + stripe) - (pass === 0 ? 0.16 : 0);
        if (isRimShadow) g -= 0.28;
        const col = samplePalette(rng, gauss, isRibbon ? PAL_RIB : PAL_BOX, clamp(g, 0, 1), 0.40, 0.06);
        dots.push({
          px: h + x * h,
          py: h - y * h,
          z: (1 - ax * 0.6) * 0.2 + pass * 0.05 + rng() * 0.01,
          rad: (sz / 520) * (pass === 0 ? 4.0 + rng() * 3.0 : 1.5 + rng() * 2.1),
          col,
        });
      }
    }

    // Plush Bunny-ear Ribbon Bow + Center Knot (100% solid stippled satin ribbon!)
    for (let i = 0; i < 1600; i++) {
      const side = i < 720 ? -1 : i < 1440 ? 1 : 0;
      let x, y, shade;
      if (side !== 0) {
        const phi = rng() * TAU;
        const rr = Math.sqrt(rng());
        const lx = rr * Math.cos(phi) * 0.128;
        const ly = rr * Math.sin(phi) * 0.162;
        const tilt = side * -0.40;
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        x = side * 0.135 + lx * ct - ly * st;
        y = 0.20 + lx * st + ly * ct;
        const fold = Math.abs(lx) < 0.036 && ly < 0.05;
        shade = clamp(0.84 - rr * 0.42 - (fold ? 0.34 : 0), 0.12, 1);
      } else {
        const phi = rng() * TAU;
        const rr = Math.sqrt(rng());
        x = rr * Math.cos(phi) * 0.075;
        y = 0.095 + rr * Math.sin(phi) * 0.054;
        shade = clamp(0.95 - rr * 0.32, 0.2, 1);
      }
      dots.push({
        px: h + x * h,
        py: h - y * h,
        z: 0.45 + shade * 0.08 + rng() * 0.01,
        rad: (sz / 520) * (1.5 + rng() * 2.1),
        col: samplePalette(rng, gauss, PAL_RIB, shade, 0.35, 0.05),
      });
    }
    stampDotsBatch(ctx, dots);
  });

  // ---- Pointillist Full-Canvas Backdrop (Night Sky + Clouds + Moon + Lake Trees + Reflections like Lotus.py!) ----
  let backdropCanvas = null;
  function buildBackdrop(W, H) {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    const rng = createRng(7741);
    const gauss = makeGauss(rng);

    const horizonY = H * 0.68;

    // 1. Vertical gradient base + dense stippled sky dots (100% Canvas filled, 0 empty black void!)
    const grad = g.createLinearGradient(0, 0, 0, horizonY);
    for (const [stop, col] of SKY_STOPS) grad.addColorStop(stop, rgbStr(col));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, horizonY + 2);

    const denseCap = W < 640 || isPreview ? 0.42 : 1.0;
    const skyCount = Math.min(Math.round(28000 * denseCap), Math.floor(W * horizonY * 0.048 * denseCap));
    for (let i = 0; i < skyCount; i++) {
      const px = rng() * W;
      const py = rng() * horizonY;
      const col = gradientAt(SKY_STOPS, clamp(py / horizonY + gauss() * 0.04, 0, 1));
      const jit = 1 + gauss() * 0.08;
      g.fillStyle = rgbStr([col[0] * jit, col[1] * jit, col[2] * jit]);
      g.beginPath();
      g.arc(px, py, 1.3 + rng() * 2.0, 0, TAU);
      g.fill();
    }

    // 2. Moon + subtle moonlit halo in upper right (inspired directly by Lotus.py / Sakura.py!)
    const mx = W * 0.80, my = H * 0.22, mr = Math.min(W, H) * 0.036;
    const halo = g.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.5);
    halo.addColorStop(0, "rgba(255, 248, 224, 0.35)");
    halo.addColorStop(0.45, "rgba(180, 200, 240, 0.12)");
    halo.addColorStop(1, "rgba(28, 42, 80, 0)");
    g.fillStyle = halo;
    g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    for (let i = 0; i < 420; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * mr;
      const px = mx + Math.cos(a) * rr, py = my + Math.sin(a) * rr;
      const sea = Math.sin(px * 0.14) * Math.cos(py * 0.11) > 0.35 ? 0.88 : 1.0;
      g.fillStyle = rgbStr([255 * sea, 248 * sea, 224 * sea]);
      g.beginPath();
      g.arc(px, py, 1.1 + rng() * 1.4, 0, TAU);
      g.fill();
    }

    // 3. Streaked Pointillist Clouds lit from below (cloud_streaks() style)
    const clouds = [
      [0.24, 0.14, 0.26, 0.018, 950],
      [0.68, 0.23, 0.24, 0.015, 850],
      [0.36, 0.33, 0.20, 0.013, 650],
    ];
    for (const [cx, cy, rw, rh, n] of clouds) {
      for (let i = 0; i < n; i++) {
        const u = (rng() - 0.5) * 2;
        const v = gauss() * 0.45;
        if (Math.abs(u) > 1) continue;
        const taper = Math.sqrt(Math.max(0, 1 - u * u));
        const px = (cx + u * rw) * W;
        const py = (cy + v * rh * taper) * H;
        const isLit = v > -0.1;
        const pal = isLit ? CLOUD_LIT : CLOUD_SHADE;
        const col = samplePalette(rng, gauss, pal, clamp(0.5 + v * 0.4, 0, 1), 0.4, 0.06);
        g.fillStyle = rgbStr(col, 0.85);
        g.beginPath();
        g.arc(px, py, 1.2 + rng() * 1.9, 0, TAU);
        g.fill();
      }
    }

    // 4. Distant Stippled Foliage Ridge along horizon
    const treeH = H * 0.055;
    const treeCount = W < 640 || isPreview ? 1800 : 4200;
    for (let i = 0; i < treeCount; i++) {
      const px = rng() * W;
      const wave = Math.sin(px * 0.018) * 6 + Math.sin(px * 0.05) * 3;
      const py = horizonY - rng() * treeH + wave * 0.5;
      const col = samplePalette(rng, gauss, TREE_PAL, clamp(1 - (horizonY - py) / treeH, 0, 1), 0.45, 0.07);
      g.fillStyle = rgbStr(col);
      g.beginPath();
      g.arc(px, py, 1.4 + rng() * 2.2, 0, TAU);
      g.fill();
    }

    // 5. Shimmering Water Meadow below horizon + vertical moon & foliage reflection dots
    const wGrad = g.createLinearGradient(0, horizonY, 0, H);
    for (const [stop, col] of WATER_STOPS) wGrad.addColorStop(stop, rgbStr(col));
    g.fillStyle = wGrad;
    g.fillRect(0, horizonY, W, H - horizonY);

    const waterCount = Math.min(Math.round(18000 * denseCap), Math.floor(W * (H - horizonY) * 0.05 * denseCap));
    for (let i = 0; i < waterCount; i++) {
      const px = rng() * W;
      const py = horizonY + rng() * (H - horizonY);
      const frac = (py - horizonY) / Math.max(1, H - horizonY);
      let col = gradientAt(WATER_STOPS, clamp(frac + gauss() * 0.05, 0, 1));
      // Reflection of foliage band near top of water
      if (frac < 0.16 && rng() < 0.65) {
        col = mixRgb(col, samplePalette(rng, gauss, TREE_PAL, 0.4, 0.3, 0.05), 0.6);
      }
      // Shimmering vertical moon reflection column
      const ripple = Math.sin(py * 0.18) * 14 * (0.4 + frac);
      if (Math.abs(px - (mx + ripple)) < mr * (0.8 + frac * 1.4) && rng() < 0.35) {
        col = mixRgb(col, [248, 240, 210], 0.55 * (1 - frac * 0.6));
      }
      const jit = 1 + gauss() * 0.07;
      g.fillStyle = rgbStr([col[0] * jit, col[1] * jit, col[2] * jit]);
      g.beginPath();
      g.arc(px, py, 1.3 + rng() * 2.1, 0, TAU);
      g.fill();
    }

    // Subtle stars across upper sky
    for (let i = 0; i < 110; i++) {
      const px = rng() * W, py = rng() * horizonY * 0.65;
      g.fillStyle = "rgba(255, 250, 235, 0.78)";
      g.beginPath();
      g.arc(px, py, 0.9 + rng() * 1.1, 0, TAU);
      g.fill();
    }

    backdropCanvas = c;
  }

  // ---- Scatter particles used strictly during the 0.65s..2.0s box-to-teddy morph ----
  const morpRng = createRng(4411);
  const morphParticles = Array.from({ length: 420 }, (_, i) => {
    const pal = i % 3 === 0 ? PAL_BLUE : i % 3 === 1 ? PAL_CORAL : PAL_HEART;
    return {
      tx: (morpRng() - 0.5) * 0.75,
      ty: (morpRng() - 0.5) * 0.85,
      dx: (morpRng() - 0.5) * 1.5,
      dy: (morpRng() - 0.5) * 1.3,
      ph: morpRng() * TAU,
      col: pal[i % pal.length],
      rad: 1.8 + morpRng() * 2.2,
    };
  });

  // Drifting golden & periwinkle fireflies / water glints over the scene
  const ffRng = createRng(8821);
  const fireflies = Array.from({ length: 48 }, (_, i) => ({
    x: ffRng(),
    y: 0.18 + ffRng() * 0.72,
    vx: (ffRng() - 0.5) * 0.015,
    vy: (ffRng() - 0.5) * 0.012,
    ph: ffRng() * TAU,
    sp: 1.8 + ffRng() * 2.8,
    rad: 2.2 + ffRng() * 2.2,
    warm: i % 3 !== 0,
  }));

  function makeGlowSprite(rgb) {
    const c = document.createElement("canvas");
    c.width = 32; c.height = 32;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    grad.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
    grad.addColorStop(0.35, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.40)`);
    grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  const GLOW_GOLD = makeGlowSprite([255, 236, 180]);
  const GLOW_PINK = makeGlowSprite([255, 130, 175]);
  const GLOW_BLUE = makeGlowSprite([160, 206, 255]);
  const GLOW_WARM = makeGlowSprite([255, 110, 82]);

  const wrap = document.getElementById("wrap");
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d", { alpha: false });

  let W = 800, H = 600, S = 520, dpr = 1;
  let pointerX = 0, pointerY = 0;
  let openedAt = null;
  let pendingOpen = false;
  let hugUntil = 0;
  const bursts = [];

  let lastW = 0, lastH = 0;
  let groundGradCache = null;

  function layout(force) {
    const nW = Math.max(1, wrap.clientWidth || window.innerWidth);
    const nH = Math.max(1, wrap.clientHeight || window.innerHeight);
    if (!force && lastW && Math.abs(nW - lastW) < 12 && Math.abs(nH - lastH) < 72) return;
    lastW = nW;
    lastH = nH;
    W = nW;
    H = nH;
    dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.25 : 1.75);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W, H) * (isPreview ? 0.78 : 0.76);
    const cx0 = W * 0.5, cy0 = H * 0.46;
    groundGradCache = ctx.createRadialGradient(cx0, cy0 + S * 0.46, S * 0.05, cx0, cy0 + S * 0.46, S * 0.44);
    groundGradCache.addColorStop(0, "rgba(8, 12, 24, 0.55)");
    groundGradCache.addColorStop(1, "rgba(8, 12, 24, 0)");
    buildBackdrop(W, H);
    if (isPreview && !force) requestAnimationFrame(frame);
  }
  window.addEventListener("resize", () => layout(false));
  layout(true);

  function triggerClick(clientX, clientY) {
    if (openedAt === null && !pendingOpen) {
      pendingOpen = true;
      return;
    }
    const nowSec = performance.now() / 1000;
    hugUntil = nowSec + 1.5;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU + (Math.random() - 0.5) * 0.2;
      const sp = 0.08 + Math.random() * 0.22;
      bursts.push({
        x: clientX / W,
        y: clientY / H,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.10,
        life: 1.0,
        rad: 2.0 + Math.random() * 2.2,
        spr: i % 3 === 0 ? GLOW_PINK : i % 3 === 1 ? GLOW_GOLD : GLOW_BLUE,
      });
    }
  }

  window.addEventListener("pointermove", (e) => {
    pointerX = (e.clientX / W - 0.5) * 2;
    pointerY = (e.clientY / H - 0.5) * 2;
  });
  window.addEventListener("pointerdown", (e) => {
    triggerClick(e.clientX, e.clientY);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      triggerClick(W * 0.5, H * 0.5);
    }
  });

  let t0 = null;
  let lastT = null;
  let lastRenderMs = 0;

  function frame(now) {
    if (!isPreview && W < 640 && lastRenderMs && now - lastRenderMs < 32) {
      requestAnimationFrame(frame);
      return;
    }
    lastRenderMs = now;
    const nowSec = now / 1000;
    if (t0 === null) {
      t0 = nowSec;
      lastT = nowSec;
      if (demoOpenT !== null) {
        const dtArg = parseFloat(demoOpenT);
        openedAt = Number.isFinite(dtArg) ? nowSec - dtArg : nowSec;
      } else if (isPreview) {
        openedAt = nowSec - 5.2;
      }
    }
    if (pendingOpen && openedAt === null) {
      openedAt = nowSec;
      pendingOpen = false;
    }

    const t = nowSec - t0;
    const dt = Math.min(0.05, Math.max(0, nowSec - lastT));
    lastT = nowSec;
    const sinceOpen = openedAt === null ? -1 : Math.max(0, nowSec - openedAt);
    const dotScale = clamp(S / 520, 0.72, 1.5);
    const cx0 = W * 0.5;
    const cy0 = H * 0.46;

    // 1. Full Pointillist Night Sky, Clouds, Moon & Lake Backdrop (zero empty void!)
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    if (backdropCanvas) {
      ctx.drawImage(backdropCanvas, 0, 0, W, H);
    }

    // Soft atmospheric shadow halo underneath bear/box grounded on water edge (cached in layout)
    ctx.fillStyle = groundGradCache;
    ctx.fillRect(cx0 - S * 0.5, cy0 + S * 0.25, S, S * 0.42);

    // 2. Closed / Opening Pointillist Gift Box
    if (sinceOpen < 1.35) {
      const openT = Math.max(0, sinceOpen);
      const floatY = openT <= 0 ? Math.sin(t * 2.4) * S * 0.015 : 0;
      const boxScale = 1 + (openT > 0.35 ? ss(openT, 0.35, 1.1) * 0.14 : 0);
      const fade = openT > 0.75 ? clamp(1 - (openT - 0.75) / 0.55, 0, 1) : 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(cx0, cy0 - floatY);
      ctx.scale(boxScale, boxScale);
      const drawW = S * 1.15;
      ctx.drawImage(boxSprite, -drawW * 0.5, -drawW * 0.5, drawW, drawW);
      ctx.restore();

      if (openT < 0.35) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.42 * (0.7 + 0.3 * Math.sin(t * 3.5));
        ctx.drawImage(GLOW_BLUE, cx0 - S * 0.20, cy0 - 0.18 * S - S * 0.20, S * 0.40, S * 0.40);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
    }

    // 3. Swirling Pointillist Sparkle Morph (0.45s..1.75s)
    if (sinceOpen > 0.42 && sinceOpen < 1.85) {
      const form = easeOut((sinceOpen - 0.65) / 1.15);
      const scatter = 1 - form;
      const a = ss(sinceOpen, 0.42, 0.75) * (1 - ss(sinceOpen, 1.35, 1.85));
      ctx.globalAlpha = a * 0.92;
      for (let i = 0; i < morphParticles.length; i++) {
        const p = morphParticles[i];
        const sw = scatter * (2.8 + p.ph);
        const px = cx0 + (p.tx + (p.dx * Math.cos(sw) - p.dy * Math.sin(sw)) * scatter) * S;
        const py = cy0 - (p.ty + (p.dy * Math.cos(sw) + p.dx * Math.sin(sw)) * scatter) * S;
        ctx.fillStyle = rgbStr(p.col);
        ctx.beginPath();
        ctx.arc(px, py, p.rad * dotScale, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 4. Dense Zero-Gap Pointillist 3D Teddy Bear + Pulsing Heart
    if (sinceOpen >= 0.72) {
      const form = easeOut((sinceOpen - 0.72) / 1.15);
      const activeT = Math.max(0, sinceOpen - 0.72);
      const swayX = (Math.sin(activeT * 0.8) * 0.014 + pointerX * 0.025) * S;
      const swayY = (Math.sin(t * 2.2) * 0.010 + pointerY * 0.016) * S;
      const tilt = Math.sin(activeT * 0.7) * 0.025 + pointerX * 0.03;

      const heartbeat = 1 + Math.max(0, Math.sin(t * 3.8)) * 0.045;
      const isHugging = nowSec < hugUntil;
      const hScale = isHugging ? 1.07 : heartbeat;

      const drawW = S * 1.12;
      // Soft inverted water reflection below bear's feet (matching Lotus pond reflection!)
      ctx.save();
      ctx.globalAlpha = 0.22 * form;
      ctx.translate(cx0 + swayX, H * 0.68 + S * 0.20);
      ctx.scale(1, -0.34);
      ctx.drawImage(teddyBaseSprite, -drawW * 0.5, -drawW * 0.5, drawW, drawW);
      ctx.drawImage(heartSprite, -drawW * 0.5, -drawW * 0.5, drawW, drawW);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = form;
      ctx.translate(cx0 + swayX, cy0 + swayY);
      ctx.rotate(tilt);

      // Draw 100% solid pointillist bear body
      ctx.drawImage(teddyBaseSprite, -drawW * 0.5, -drawW * 0.5, drawW, drawW);

      // Soft blushing cheeks & subtle heart warm aura (additive glow)
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.25 * form;
      for (const sx of [-0.17, 0.17]) {
        const gx = sx * drawW * 0.5;
        const gy = -0.26 * drawW * 0.5;
        const gs = 44 * dotScale;
        ctx.drawImage(GLOW_PINK, gx - gs * 0.5, gy - gs * 0.5, gs, gs);
      }

      // Beating crimson pointillist heart + glowing "I LOVE YOU"
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = form;
      ctx.save();
      ctx.translate(0, 0.04 * drawW * 0.5);
      ctx.scale(hScale, hScale);
      ctx.translate(0, -0.04 * drawW * 0.5);
      ctx.drawImage(heartSprite, -drawW * 0.5, -drawW * 0.5, drawW, drawW);
      ctx.restore();

      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (0.14 + (hScale - 1) * 1.2) * form;
      ctx.drawImage(GLOW_WARM, -S * 0.22, -S * 0.18, S * 0.44, S * 0.44);
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    // 5. Floating Fireflies & Water Glints (like Firefly Meadow & Lotus glints)
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      f.x = (f.x + f.vx * dt + 1) % 1;
      f.y = clamp(f.y + f.vy * dt, 0.12, 0.94);
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * f.sp + f.ph), 2);
      ctx.globalAlpha = tw * 0.78;
      const gs = f.rad * 5.2 * dotScale;
      ctx.drawImage(f.warm ? GLOW_GOLD : GLOW_BLUE, f.x * W - gs * 0.5, f.y * H - gs * 0.5, gs, gs);
    }

    // Interactive click/hug glow bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 0.15 * dt;
      b.life -= dt * 0.85;
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = b.life * 0.85;
      const gs = b.rad * 6 * dotScale;
      ctx.drawImage(b.spr, b.x * W - gs * 0.5, b.y * H - gs * 0.5, gs, gs);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;

    // 6. Clean Prompt / Dedication Caption with soft pill contrast over night meadow water
    ctx.save();
    ctx.textAlign = "center";
    const msgSize = Math.max(12, Math.min(15, W / 62));
    ctx.font = "600 " + msgSize.toFixed(1) + "px " + FONT_FAMILY;
    const msg =
      openedAt === null
        ? PROMPT_TEXT
        : sinceOpen > 2.2
        ? CAPTION.slice(0, Math.min(CAPTION.length, Math.floor(((sinceOpen - 2.2) / 2.2) * CAPTION.length)))
        : "";
    if (msg) {
      const alpha = openedAt === null ? 0.72 + 0.28 * Math.sin(t * 3.0) : 0.96;
      ctx.globalAlpha = alpha;
      const yPos = H - msgSize * 2.1;
      const padX = 16;
      const tw = ctx.measureText(msg).width;
      ctx.fillStyle = "rgba(8, 12, 26, 0.58)";
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - tw * 0.5 - padX, yPos - msgSize * 0.9, tw + padX * 2, msgSize * 1.45, 999);
      ctx.fill();
      ctx.fillStyle = "#fce7f3";
      ctx.fillText(msg, W * 0.5, yPos + msgSize * 0.18, W * 0.9);
    }
    ctx.restore();

    if (!isPreview) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
