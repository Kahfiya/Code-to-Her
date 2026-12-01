(() => {
  "use strict";

  // 1:1 Web/Canvas port of iremcnar/specialLetter (letter.py)
  // Adapted for Code Gift with ?to= personalization, ?color= presets, ?preview=1 freeze, & mobile FPS protection.

  const FONT_FAMILY = '"Cascadia Mono", "Consolas", "Courier New", monospace';
  const params = new URLSearchParams((window.location && window.location.search) || "");
  const isPreview = params.get("preview") === "1";
  const colorChoice = (params.get("color") || "default").toLowerCase();
  const demoT = parseFloat(params.get("t") || "");
  const rawName = (params.get("to") || params.get("name") || "").trim().slice(0, 32);
  const PROMPT_TEXT = rawName ? `A letter for ${rawName} — click to open ♥` : "Click the letter to open ♥";
  const CAPTION = rawName
    ? `For ${rawName} — through fire & starlight, this rose blooms forever ♥`
    : "For You — through fire & starlight, this rose blooms forever ♥";

  const D2R = Math.PI / 180;
  const T_ENV_IN = 1.8;
  const T_CUR0 = 1.9;
  const T_CUR1 = 4.1;
  const T_CLICK = 4.55;
  const T_BURN = T_CLICK + 0.15;
  const T_SPREAD = 4.2;
  const T_R0 = T_BURN + 2.6;
  const T_FORM = 5.0;
  const T_GLOW = T_R0 + 2.0;
  const T_FIRE_END = T_BURN + T_SPREAD + 2.6;

  const BG = [0.010, 0.007, 0.012];
  const BG_HEX = "#030203";

  const clamp = (v, lo = 0.0, hi = 1.0) => (v < lo ? lo : v > hi ? hi : v);
  const ease = (t) => {
    const u = clamp(t);
    return u * u * (3 - 2 * u);
  };
  const pymod = (a, b) => ((a % b) + b) % b;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createRng(21021);
  const randRange = (a, b) => a + rng() * (b - a);

  const LV = 40;
  const HEX_CACHE = new Array(LV * LV * LV);
  function hexc(r, g, b) {
    const ir = Math.floor(clamp(r) * (LV - 0.01));
    const ig = Math.floor(clamp(g) * (LV - 0.01));
    const ib = Math.floor(clamp(b) * (LV - 0.01));
    const key = ir * LV * LV + ig * LV + ib;
    let s = HEX_CACHE[key];
    if (s === undefined) {
      const hr = Math.floor((ir * 255) / (LV - 1)).toString(16).padStart(2, "0");
      const hg = Math.floor((ig * 255) / (LV - 1)).toString(16).padStart(2, "0");
      const hb = Math.floor((ib * 255) / (LV - 1)).toString(16).padStart(2, "0");
      s = "#" + hr + hg + hb;
      HEX_CACHE[key] = s;
    }
    return s;
  }

  function rampLut(stops, n = 64) {
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1);
      for (let k = 0; k < stops.length - 1; k++) {
        const [a, ca] = stops[k];
        const [b, cb] = stops[k + 1];
        if (v <= b || k === stops.length - 2) {
          out[i] = mix(ca, cb, clamp((v - a) / Math.max(1e-6, b - a)));
          break;
        }
      }
    }
    return out;
  }

  const FIRE = [
    [0.00, [0.30, 0.01, 0.00]],
    [0.18, [0.78, 0.05, 0.01]],
    [0.38, [1.00, 0.24, 0.02]],
    [0.60, [1.00, 0.52, 0.05]],
    [0.80, [1.00, 0.80, 0.26]],
    [1.00, [1.00, 0.98, 0.82]],
  ];
  const LUT = rampLut(FIRE);

  const ROSE_COLOR_STOPS = {
    crimson: [
      [0.00, [0.10, 0.00, 0.02]],
      [0.22, [0.34, 0.01, 0.05]],
      [0.45, [0.66, 0.04, 0.09]],
      [0.68, [0.90, 0.09, 0.15]],
      [0.88, [1.00, 0.24, 0.26]],
      [1.00, [1.00, 0.55, 0.52]],
    ],
    pink: [
      [0.00, [0.12, 0.01, 0.06]],
      [0.22, [0.38, 0.04, 0.19]],
      [0.45, [0.72, 0.10, 0.38]],
      [0.68, [0.94, 0.24, 0.56]],
      [0.88, [1.00, 0.48, 0.72]],
      [1.00, [1.00, 0.78, 0.88]],
    ],
    lilac: [
      [0.00, [0.08, 0.02, 0.16]],
      [0.22, [0.24, 0.08, 0.44]],
      [0.45, [0.46, 0.20, 0.76]],
      [0.68, [0.66, 0.38, 0.94]],
      [0.88, [0.82, 0.62, 1.00]],
      [1.00, [0.94, 0.86, 1.00]],
    ],
    blue: [
      [0.00, [0.02, 0.05, 0.18]],
      [0.22, [0.06, 0.18, 0.52]],
      [0.45, [0.12, 0.40, 0.86]],
      [0.68, [0.24, 0.62, 0.98]],
      [0.88, [0.54, 0.82, 1.00]],
      [1.00, [0.86, 0.96, 1.00]],
    ],
    gold: [
      [0.00, [0.14, 0.05, 0.00]],
      [0.22, [0.42, 0.16, 0.01]],
      [0.45, [0.74, 0.38, 0.03]],
      [0.68, [0.96, 0.64, 0.08]],
      [0.88, [1.00, 0.84, 0.30]],
      [1.00, [1.00, 0.96, 0.72]],
    ],
    sunset: [
      [0.00, [0.16, 0.02, 0.02]],
      [0.22, [0.46, 0.08, 0.04]],
      [0.45, [0.82, 0.24, 0.08]],
      [0.68, [0.98, 0.42, 0.22]],
      [0.88, [1.00, 0.62, 0.48]],
      [1.00, [1.00, 0.84, 0.72]],
    ],
  };

  const REDS = ROSE_COLOR_STOPS[colorChoice] || ROSE_COLOR_STOPS.crimson;
  const RLUT = rampLut(REDS);
  const RCH = "-=+*#%&@8";
  const SMOKE_C = [0.50, 0.44, 0.44];

  const BLUES = [
    [0.00, [0.01, 0.03, 0.16]],
    [0.25, [0.03, 0.14, 0.52]],
    [0.50, [0.10, 0.38, 0.95]],
    [0.75, [0.50, 0.78, 1.00]],
    [1.00, [1.00, 1.00, 1.00]],
  ];
  const BLUE = rampLut(BLUES);

  const GLYPH = {
    F: ["###", "#..", "##.", "#..", "#.."],
    O: ["###", "#.#", "#.#", "#.#", "###"],
    R: ["##.", "#.#", "##.", "#.#", "#.#"],
    Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
    U: ["#.#", "#.#", "#.#", "#.#", "###"],
    " ": ["...", "...", "...", "...", "..."],
  };
  const TEXT = "FOR YOU";
  const TXT = ["", "", "", "", ""];
  for (let i = 0; i < TEXT.length; i++) {
    const ch = TEXT[i];
    for (let k = 0; k < 5; k++) {
      TXT[k] += GLYPH[ch][k] + (i < TEXT.length - 1 ? "." : "");
    }
  }
  const TW = TXT[0].length;

  const PAPER = "#%&@8";
  const FLAPC = [0.85, 0.67, 0.44];
  const BODYC = [0.73, 0.55, 0.34];
  const SIDEC = [0.66, 0.48, 0.29];
  const BOTC = [0.78, 0.60, 0.38];
  const INK = [0.14, 0.08, 0.05];
  const INKT = [0.24, 0.12, 0.06];
  const STRIPE = [
    [0.74, 0.17, 0.15],
    [0.93, 0.88, 0.76],
    [0.17, 0.29, 0.64],
  ];

  // Value noise lookup matching letter.py
  const _P = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = _P[i];
    _P[i] = _P[j];
    _P[j] = tmp;
  }
  const _N = Array.from({ length: 256 }, () => rng() * 2 - 1);

  function vn(x, y) {
    let xi = Math.floor(x);
    let yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    xi &= 255;
    yi &= 255;
    const x1 = (xi + 1) & 255;
    const y1 = (yi + 1) & 255;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = _N[_P[(_P[xi] + yi) & 255]];
    const b = _N[_P[(_P[x1] + yi) & 255]];
    const c = _N[_P[(_P[xi] + y1) & 255]];
    const d = _N[_P[(_P[x1] + y1) & 255]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function nz(t, a = 1.0) {
    return (Math.sin(t * 2.1 * a) + 0.7 * Math.sin(t * 3.3 * a + 1.7) + 0.4 * Math.sin(t * 5.7 * a + 0.6)) / 2.1;
  }

  function heartF(hx, hy, s) {
    const X = hx / s;
    const Y = (hy - 0.25) / s + 0.25;
    const t = X * X + Y * Y - 1;
    return t * t * t - X * X * Y * Y * Y;
  }

  const LAYERS = [
    [1.00, 6, 0.00, 0.19],
    [0.85, 5, 0.78, 0.18],
    [0.70, 5, 1.55, 0.16],
    [0.55, 4, 2.30, 0.14],
    [0.41, 3, 3.05, 0.12],
  ];
  const LBASE = [0.30, 0.36, 0.42, 0.48, 0.54];
  const SPIR_R = 0.25;

  const SEPALS = [
    [-0.58, 0.98, 210, 1.08, 0.14, -0.11],
    [-0.24, 1.08, 244, 0.96, 0.12, -0.08],
    [0.58, 0.98, -30, 1.08, 0.14, 0.11],
    [0.24, 1.08, -64, 0.96, 0.12, 0.08],
    [0.00, 1.14, 270, 0.80, 0.11, 0.00],
  ];
  const LEAVES = [
    [1.95, 148, 1.62, 0.38, 0.17],
    [2.55, 28, 1.55, 0.36, -0.15],
    [3.05, 152, 1.25, 0.30, 0.13],
    [3.55, 36, 1.10, 0.26, -0.11],
  ];
  const GREEN_D = [0.03, 0.14, 0.05];
  const GREEN_L = [0.14, 0.45, 0.18];

  function leafHit(x, y, ax, ay, ang, Llen, Wd, bend) {
    const ca = Math.cos(ang * D2R);
    const sa = Math.sin(ang * D2R);
    const dx = x - ax;
    const dy = y - ay;
    const s = (dx * ca - dy * sa) / Llen;
    if (s < 0 || s > 1) return null;
    const v = dx * sa + dy * ca - bend * Llen * s * s;
    const w = Wd * Math.sin(Math.PI * Math.pow(s, 0.7)) * (1 + 0.07 * Math.sin(s * 38));
    if (w <= 0.3 || Math.abs(v) > w) return null;
    return [s, v / w];
  }

  function layerB(k, th) {
    const [R, n, ph, amp] = LAYERS[k];
    const s = pymod(((th + ph) * n) / (2 * Math.PI), 1.0);
    return [R * (1 - amp * (1 - Math.pow(s, 0.55))), s];
  }

  const rch = (I) => RCH[Math.floor(clamp(0.20 + 0.80 * I) * (RCH.length - 0.01))];
  const contrast = (I) => clamp(0.52 + (I - 0.45) * 1.45);

  const LIGHTC = [0.55, 0.75, 1.0];
  const WHITE = [0.95, 0.98, 1.0];
  const BGRAMP = ".:-=+*#";
  const NB = 720;
  const RAYF = new Float32Array(NB);
  const RAYM = new Float32Array(NB);

  function bgTables(tt) {
    for (let i = 0; i < NB; i++) {
      const a = -Math.PI + (i + 0.5) * ((2 * Math.PI) / NB);
      const r1 = Math.pow(0.5 + 0.5 * Math.sin(a * 23 + 1.6 * Math.sin(a * 3 + tt * 0.15) + tt * 0.10), 6);
      const r2 = Math.pow(0.5 + 0.5 * Math.sin(a * 47 - tt * 0.12 + 1.5 * Math.sin(a * 5 - tt * 0.10)), 9);
      const r3 = Math.pow(0.5 + 0.5 * Math.sin(a * 11 + tt * 0.08), 4);
      RAYF[i] = 0.55 * r1 + 0.50 * r2 + 0.20 * r3;
      let mn = 0.0;
      for (let k = 0; k < 8; k++) {
        const d = Math.abs(pymod(a - (k * Math.PI) / 4 + Math.PI, 2 * Math.PI) - Math.PI);
        if (d < 0.3) {
          mn += (k % 2 === 0 ? 1.0 : 0.65) * Math.exp(-Math.pow(d / 0.045, 2)) * (0.88 + 0.12 * Math.sin(tt * 0.9 + k * 1.3));
        }
      }
      RAYM[i] = mn;
    }
  }

  function bisectRight(arr, x) {
    let lo = 0, hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid] <= x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  // ---- Build resolution-dependent scene buffers matching ROWS/COLS grid ----
  const wrap = document.getElementById("wrap");
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d", { alpha: false });

  let M = null;
  let lastViewW = 0;
  let lastViewH = 0;

  function buildGeometry(viewW, viewH) {
    const isSmall = viewW < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, isSmall ? 1.25 : 1.75);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetRows = isSmall ? 46 : 50;
    const fontSize = Math.max(7.2, Math.min(15.2, Math.min(viewH / (targetRows * 1.15), viewW / (62 * 0.58))));

    ctx.font = "700 " + fontSize.toFixed(2) + "px " + FONT_FAMILY;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    const CH = Math.max(8.5, fontSize * 1.15);
    const CW = Math.max(4.6, ctx.measureText("M").width);
    const COLS = Math.max(58, Math.floor(viewW / CW));
    const ROWS = Math.max(42, Math.floor(viewH / CH));
    const W = COLS * CW;
    const H = ROWS * CH;
    const MS = Math.min(W, H * 1.08);
    const S = MS / 640.0;
    const ox = Math.floor((viewW - W) * 0.5);
    const oy = Math.floor((viewH - H) * 0.5);

    // Deterministic per-cell noise grids
    const grRng = createRng(9121);
    const HS = Array.from({ length: ROWS }, () => Float32Array.from({ length: COLS }, () => grRng()));
    const HS2 = Array.from({ length: ROWS }, () => Float32Array.from({ length: COLS }, () => grRng()));

    const CX = W / 2.0;
    const EW = 0.74 * MS;
    const EH = 0.74 * EW;
    const ECY = 0.50 * H;
    const EX0 = CX - EW / 2;
    const EX1 = CX + EW / 2;
    const EY0 = ECY - EH / 2;
    const EY1 = ECY + EH / 2;
    const FLAP_H = 0.50 * EH;
    const TIPY = EY0 + FLAP_H;
    const HR = 0.062 * MS;
    const HCY = TIPY - 0.25 * HR;
    const XPL = CX - 0.17 * EW;
    const XPR = CX + 0.17 * EW;
    const YPL = EY0 + FLAP_H * (1 - (0.17 * EW) / (EW / 2));
    const IGX = CX;
    const IGY = HCY;

    const TC0 = Math.floor(CX / CW - TW);
    const TR0 = Math.floor((HCY + 1.2 * HR) / CH) + 2;
    const ink = (r, c) => {
      const px = Math.floor((c - TC0) / 2);
      const py = r - TR0;
      return c >= TC0 && px >= 0 && px < TW && py >= 0 && py < 5 && TXT[py][px] === "#";
    };

    const inSeal = (x, y) => {
      const hx_ = (x - CX) / HR;
      const hy_ = (HCY - y) / HR;
      return hx_ > -1.4 && hx_ < 1.4 && hy_ > -1.3 && hy_ < 1.6 && heartF(hx_, hy_, 1.0) <= 0;
    };

    const envStyle = (r, c, x, y, hs, hs2) => {
      if (x < EX0 || x > EX1 || y < EY0 || y > EY1) return null;
      const hx_ = (x - CX) / HR;
      const hy_ = (HCY - y) / HR;
      if (hx_ > -1.4 && hx_ < 1.4 && hy_ > -1.3 && hy_ < 1.6 && heartF(hx_, hy_, 1.0) <= 0) {
        const k = clamp(0.5 - 0.30 * hx_ + 0.28 * hy_);
        if (heartF(hx_, hy_, 0.90) > 0) return ["#", [0.50, 0.13, 0.28]];
        if (heartF(hx_, hy_, 0.70) > 0) return ["&%#"[Math.floor(hs * 3) % 3], mix([0.86, 0.40, 0.58], [1.0, 0.74, 0.86], k)];
        if (Math.pow(hx_ + 0.40, 2) + Math.pow(hy_ - 0.60, 2) < 0.045) return ["*", [1.0, 0.93, 0.97]];
        return [hs2 > 0.82 ? "%" : "@", mix([0.74, 0.24, 0.44], [0.97, 0.60, 0.76], k)];
      }
      if (ink(r, c)) return ["@", INKT];
      if (ink(r - 1, c - 1)) return ["%", [0.45, 0.29, 0.15]];
      const fh = FLAP_H * (1 - Math.abs(x - CX) / (EW / 2));
      const dfl = EY0 + fh - y;
      if (Math.abs(dfl) < 0.45 * CH) return [x < CX ? "\\" : "/", INK];
      let side = false;
      if (dfl < 0) {
        if (x <= XPL) {
          const yl = EY1 + ((YPL - EY1) * (x - EX0)) / (XPL - EX0);
          if (Math.abs(y - yl) < 0.45 * CH) return ["/", INK];
          side = y < yl;
        } else if (x >= XPR) {
          const yr = YPL + ((EY1 - YPL) * (x - XPR)) / (EX1 - XPR);
          if (Math.abs(y - yr) < 0.45 * CH) return ["\\", INK];
          side = y < yr;
        }
      }
      if (x < EX0 + 1.3 * CW || x > EX1 - 1.3 * CW || y < EY0 + 0.9 * CH || y > EY1 - 0.9 * CH) {
        return ["/", STRIPE[Math.floor(((c + r) % 6) / 2)]];
      }
      const base = dfl >= 0 ? FLAPC : side ? SIDEC : BOTC;
      let k = (1.06 - (0.20 * (y - EY0)) / EH) * (0.88 + 0.24 * hs2);
      if (dfl < 0 && dfl > -1.4 * CH) k *= 0.72 + (0.20 * (-dfl)) / (1.4 * CH);
      else if (dfl > 0.45 * CH && dfl < 1.4 * CH) k *= 1.07;
      return [PAPER[Math.floor(hs * PAPER.length) % PAPER.length], [base[0] * k, base[1] * k, base[2] * k]];
    };

    const raw = [];
    const SHD = [];
    for (let r = 0; r < ROWS; r++) {
      const y = (r + 0.5) * CH;
      for (let c = 0; c < COLS; c++) {
        const x = (c + 0.5) * CW;
        const s_ = envStyle(r, c, x, y, HS[r][c], HS2[r][c]);
        if (s_ !== null) {
          raw.push([r, c, s_[0], s_[1], x, y]);
        } else if (x >= EX0 + 0.9 * CW && x <= EX1 + 1.8 * CW && y >= EY0 + 0.8 * CH && y <= EY1 + 2.0 * CH) {
          SHD.push([r, c, x, y]);
        }
      }
    }
    let MAXD = 1e-6;
    for (const e of raw) {
      const d = Math.hypot(e[4] - IGX, e[5] - IGY);
      if (d > MAXD) MAXD = d;
    }

    const ENVC = [];
    const SEALC = [];
    for (const [r, c, ch, col, x, y] of raw) {
      const d = Math.hypot(x - IGX, y - IGY);
      const nzv = vn(x * 0.035 + 4, y * 0.035 + 9) * 0.5 + 0.5;
      const tb = T_SPREAD * Math.pow(d / MAXD, 0.92) + 0.6 * nzv * Math.min(1.0, d / (0.12 * H));
      ENVC.push([r, c, ch, col, tb, HS[r][c], HS2[r][c], x, y]);
      if (inSeal(x, y)) SEALC.push(r * COLS + c);
    }
    const ENV_SORTED = ENVC.slice().sort((a, b) => a[4] - b[4]);
    const TBS = ENV_SORTED.map((e) => e[4]);

    const SHDC = [];
    for (const [r, c, x, y] of SHD) {
      const d = Math.hypot(x - IGX, y - IGY);
      const tb = T_SPREAD * Math.pow(d / MAXD, 0.92);
      const ex = Math.max(0.0, x - EX1, EX0 - x);
      const ey = Math.max(0.0, y - EY1, EY0 - y);
      const f = 1 - clamp(Math.hypot(ex, ey) / (2.0 * CW));
      SHDC.push([r, c, f > 0.45 ? ":" : ".", sc([0.12, 0.08, 0.06], 0.35 + 0.65 * f), tb, HS[r][c]]);
    }

    const BED = [];
    const RB0 = Math.floor(EY1 / CH) + 1;
    for (const rr_ of [RB0, RB0 + 1]) {
      if (rr_ < 0 || rr_ >= ROWS) continue;
      for (let c = 0; c < COLS; c++) {
        const x = (c + 0.5) * CW;
        const u = 1 - Math.pow((x - CX) / (EW * 0.50), 2);
        if (u > 0.12) BED.push([rr_, c, Math.sqrt(u), HS[rr_][c], rr_ === RB0]);
      }
    }

    // ---- Rose sampling ----
    const RX = CX;
    const RR = 0.175 * MS;
    const RY = Math.max(RR * 1.35, 0.285 * H);
    const STEM_Y1 = Math.min(H - CH * 3.5, RY + 0.58 * MS);
    const HEAD_B = RY + 1.38 * RR;
    const TOP_Y = RY - 1.1 * RR;
    const STEM_HW = 0.80 * CW;
    const THORNS = [[RY + 0.30 * MS, 1], [RY + 0.40 * MS, -1], [RY + 0.48 * MS, 1]];
    const stemX = (y) => RX + 0.016 * MS * Math.sin((y - RY) / (0.17 * MS));

    const roseSample = (x, y) => {
      const dx = x - RX;
      const dy = y - RY;
      for (const [ax, ay, ang, Llen, Wd, bend] of SEPALS) {
        const h_ = leafHit(x, y, RX + ax * RR, RY + ay * RR, ang, Llen * RR, Wd * RR, bend);
        if (h_) return ["sepal", h_[0], h_[1]];
      }
      const ex = dx / RR;
      const ey = dy / (RR * 0.86);
      const uu = Math.hypot(ex, ey);
      if (uu <= 1.22) {
        const th = Math.atan2(ey, ex);
        const Rth = 1 + 0.068 * Math.cos(5 * th + 0.7) + 0.044 * Math.cos(8 * th + 2.1) + 0.025 * Math.sin(13 * th - 0.5);
        const u = uu / Rth;
        if (u <= 1.0) {
          if (u < SPIR_R) return ["spiral", u / SPIR_R, th];
          for (let k = LAYERS.length - 1; k >= 0; k--) {
            const [b] = layerB(k, th);
            if (u <= b) return ["petal", k, u, th];
          }
        }
      }
      const cx2 = dx / (RR * 0.78);
      const cy2 = (dy - RR * 0.70) / (RR * 0.74);
      if (cx2 * cx2 + cy2 * cy2 <= 1) return ["cup", cx2, cy2];
      const rx_ = dx / (RR * 0.20);
      const ry_ = (dy - RR * 1.42) / (RR * 0.18);
      if (rx_ * rx_ + ry_ * ry_ <= 1) return ["recept", rx_, ry_];
      if (y >= HEAD_B - 0.1 * RR && y <= STEM_Y1) {
        const sxv = stemX(y);
        if (Math.abs(x - sxv) <= STEM_HW) return ["stem", (x - sxv) / STEM_HW, y];
        for (const [ty, sg] of THORNS) {
          const f = (y - ty) / (0.028 * H);
          if (f >= 0 && f <= 1) {
            const e = (x - sxv) * sg - STEM_HW;
            if (e >= 0 && e <= 2.6 * CW * f) return ["thorn", sg];
          }
        }
        for (const [ay, ang, Llen, Wd, bend] of LEAVES) {
          const ayy = RY + ay * RR;
          const h_ = leafHit(x, y, stemX(ayy), ayy, ang, Llen * RR, Wd * RR, bend);
          if (h_) return ["leaf", h_[0], h_[1]];
        }
      }
      return null;
    };

    const thornTint = mix(RLUT[40], [0.62, 0.12, 0.08], 0.35);
    const sparkleCol = mix(RLUT[63], [1.0, 0.85, 0.85], 0.35);

    const roseStyle = (smp, hs, hs2) => {
      const kind = smp[0];
      if (kind === "spiral") {
        const u = smp[1], th = smp[2];
        const p = u * 2.6 + th / (2 * Math.PI);
        const f = p - Math.floor(p);
        let I = 0.26 + 0.62 * Math.pow(f, 1.3);
        if (f < 0.16) I *= 0.25 + f * 4.7;
        I *= 0.60 + 0.40 * u;
        I *= 0.74 + 0.52 * (0.5 + 0.5 * Math.cos(th + 2.36));
        I = contrast(clamp(I * (0.94 + 0.12 * hs)));
        return [rch(I), RLUT[Math.floor(I * 63)]];
      }
      if (kind === "petal") {
        const k = smp[1], u = smp[2], th = smp[3];
        const [b, s] = layerB(k, th);
        const w = u / b;
        let I = LBASE[k] + 0.30 * Math.pow(w, 2.0);
        if (w > 0.88) I += (0.34 * (w - 0.88)) / 0.12;
        const bn = k + 1 < LAYERS.length ? layerB(k + 1, th)[0] : SPIR_R;
        const g = u - bn;
        if (g < 0.10) I *= 0.25 + 7.5 * Math.max(0.0, g);
        if (s < 0.16) I *= 0.40 + 3.75 * s;
        else if (s > 0.92) I += 0.12;
        const lit = 0.5 + 0.5 * Math.cos(th + 2.36);
        I *= 0.72 + 0.56 * lit;
        I = contrast(clamp(I * (0.94 + 0.12 * hs)));
        if (hs2 > 0.985 && w > 0.5) return ["*", sparkleCol];
        return [rch(I), RLUT[Math.floor(I * 63)]];
      }
      if (kind === "cup") {
        const cx2 = smp[1], cy2 = smp[2];
        const seam = Math.abs(Math.sin((cx2 * 1.6 + cy2 * 0.4) * Math.PI * 1.5));
        let I = 0.36 + 0.20 * -cx2 + 0.08 * -cy2;
        I *= 0.55 + 0.45 * Math.pow(seam, 0.6);
        I *= 1 - 0.35 * (cx2 * cx2 + cy2 * cy2) * 0.8;
        I = contrast(clamp(I * (0.9 + 0.2 * hs)));
        return [rch(I), RLUT[Math.floor(I * 63)]];
      }
      if (kind === "recept") {
        return ["@", mix([0.06, 0.20, 0.08], [0.14, 0.42, 0.17], clamp(0.5 - 0.5 * smp[1]))];
      }
      if (kind === "stem") {
        return [hs < 0.85 ? "|" : ":", mix(GREEN_D, GREEN_L, clamp(0.5 - 0.5 * smp[1]))];
      }
      if (kind === "thorn") {
        return [smp[1] > 0 ? ">" : "<", thornTint];
      }
      const s = smp[1], v = smp[2];
      if (Math.abs(v) < 0.10) return [":", [0.22, 0.62, 0.28]];
      const vein = pymod(s * 7.0 - Math.abs(v) * 1.5, 1.0);
      if (vein < 0.10 && kind === "leaf") return [":", [0.17, 0.52, 0.22]];
      let t_ = Math.pow(clamp(1 - Math.abs(v)), 1.2) * 0.8 + 0.2 * hs;
      t_ *= 0.8 + 0.4 * (0.5 + 0.5 * v);
      return ["#%&"[Math.floor(hs * 3) % 3], mix(GREEN_D, GREEN_L, clamp(t_))];
    };

    const RAWR = [];
    const ROSEMASK = new Uint8Array(ROWS * COLS);
    for (let r = 0; r < ROWS; r++) {
      const y = (r + 0.5) * CH;
      for (let c = 0; c < COLS; c++) {
        const x = (c + 0.5) * CW;
        const smp = roseSample(x, y);
        if (smp !== null) {
          RAWR.push([r, c, smp, HS[r][c], HS2[r][c], x, y]);
          ROSEMASK[r * COLS + c] = 1;
        }
      }
    }

    const EDGE = new Uint8Array(ROWS * COLS);
    const HALO = new Uint8Array(ROWS * COLS);
    for (const [r_, c_] of RAWR) {
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r_ + dr, cc = c_ + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || !ROSEMASK[rr * COLS + cc]) {
          EDGE[r_ * COLS + c_] = 1;
        }
      }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r_ + dr, cc = c_ + dc;
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && !ROSEMASK[rr * COLS + cc]) {
            HALO[rr * COLS + cc] = 1;
          }
        }
      }
    }

    const ROSEC = [];
    for (const [r, c, smp, hs, hs2, x, y] of RAWR) {
      const [ch, col] = roseStyle(smp, hs, hs2);
      const key = clamp((y - TOP_Y) / (STEM_Y1 - TOP_Y));
      const tk_ = T_R0 + 0.1 + key * T_FORM + rng() * 0.40;
      ROSEC.push([tk_, r, c, ch.charCodeAt(0), col, x, y, EDGE[r * COLS + c] === 1, hs]);
    }

    const RP = [];
    for (const [tk_, , , , , x, y] of ROSEC) {
      const lim = tk_ - T_BURN - 0.85;
      const n = bisectRight(TBS, lim);
      const src = ENV_SORTED[Math.floor(rng() * Math.max(1, n))];
      const sx_ = src[7], sy_ = src[8];
      let ts = Math.max(T_BURN + src[4] + 0.1, tk_ - 2.2);
      ts = Math.min(ts, tk_ - 0.75);
      const dx_ = x - sx_, dy_ = y - sy_;
      const dd = Math.hypot(dx_, dy_) + 1e-6;
      RP.push([
        ts, tk_, sx_, sy_, x, y, -dy_ / dd, dx_ / dd,
        randRange(-0.12, 0.12) * dd, randRange(0.05, 0.13) * H, randRange(0, 6.28),
      ]);
    }

    // Background ray map entries (chunked 3-frame updates just like NCH=3 in letter.py)
    const BGE = [];
    for (let r = 0; r < ROWS; r++) {
      const y = (r + 0.5) * CH;
      for (let c = 0; c < COLS; c++) {
        if (ROSEMASK[r * COLS + c]) continue;
        const x = (c + 0.5) * CW;
        const dx_ = x - RX, dy_ = y - RY;
        const a_ = Math.atan2(dy_, dx_);
        const dn = Math.hypot(dx_, dy_) / (0.58 * Math.hypot(W * 0.45, H * 0.45));
        const ab = Math.floor(((a_ + Math.PI) / (2 * Math.PI)) * NB) % NB;
        BGE.push([r * COLS + c, ab, dn, HALO[r * COLS + c] === 1]);
      }
    }
    const BG_LEN = ROWS * COLS;
    const bgCh = new Uint16Array(BG_LEN);
    const bgCol = new Array(BG_LEN);

    const MOTES = Array.from({ length: 46 }, () => [
      randRange(0, W), randRange(0, H), randRange(0.01, 0.04) * H, randRange(0, 6.28), randRange(0.5, 1.0),
    ]);
    const PETALS = Array.from({ length: 14 }, () => [
      randRange(0, W), randRange(0, H), randRange(0.022, 0.052) * H, randRange(0, 6.28), randRange(0.7, 1.3),
    ]);
    const STARS = [];
    for (let i = 0; i < 60; i++) {
      const rr_ = Math.floor(rng() * ROWS), cc_ = Math.floor(rng() * COLS);
      if (!ROSEMASK[rr_ * COLS + cc_]) STARS.push([rr_, cc_, randRange(0, 6.28), randRange(0.6, 2.2)]);
    }

    // Cursor polygon rasterization
    const ARW = [[0.0, 0.0], [0.0, 0.86], [0.19, 0.69], [0.31, 0.99], [0.44, 0.93], [0.32, 0.65], [0.58, 0.65]];
    const PH_ = 0.21 * MS;
    const POLY = ARW.map(([x, y]) => [x * PH_, y * PH_]);
    const pip = (px, py) => {
      let ins = false;
      for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
        const [xi, yi] = POLY[i], [xj, yj] = POLY[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi) ins = !ins;
      }
      return ins;
    };
    const pdist = (px, py) => {
      let best = 1e9;
      for (let i = 0; i < POLY.length; i++) {
        const [ax, ay] = POLY[i], [bx, by] = POLY[(i + 1) % POLY.length];
        const vx = bx - ax, vy = by - ay;
        const L2 = vx * vx + vy * vy + 1e-9;
        const t_ = clamp(((px - ax) * vx + (py - ay) * vy) / L2);
        const d = Math.hypot(px - (ax + vx * t_), py - (ay + vy * t_));
        if (d < best) best = d;
      }
      return best;
    };

    const CUR_FILL = [], CUR_EDGE = [], CUR_GLOW = [], CUR_SHAD = [];
    const _occ = new Set();
    const _NC = Math.floor((0.58 * PH_) / CW) + 3;
    const _NR = Math.floor(PH_ / CH) + 3;
    for (let j = 0; j < _NR; j++) {
      for (let i = 0; i < _NC; i++) {
        let cin = 0, core = 0;
        for (const sy of [1 / 6, 3 / 6, 5 / 6]) {
          for (const sx of [1 / 6, 3 / 6, 5 / 6]) {
            const px = (i + sx) * CW, py = (j + sy) * CH;
            if (pip(px, py)) {
              cin++;
              if (pdist(px, py) > 0.9 * CW) core++;
            }
          }
        }
        const cxm = (i + 0.5) * CW, cym = (j + 0.5) * CH;
        const h_ = ((j * 7 + i * 13) % 10) / 10.0;
        if (core >= 5) {
          const t_ = clamp((cym / PH_) * 0.85 + (cxm / (0.58 * PH_)) * 0.15);
          let col = mix([0.52, 0.22, 0.97], [1.0, 0.42, 0.74], t_);
          const bev = pdist(cxm, cym) < 1.8 * CW;
          if (bev) col = mix(col, [1.0, 0.92, 1.0], 0.20);
          CUR_FILL.push([j, i, bev ? "%" : "@", col, h_]);
          _occ.add(j * 1000 + i);
        } else if (cin >= 3) {
          CUR_EDGE.push([j, i, h_]);
          _occ.add(j * 1000 + i);
        } else {
          const d = pdist(cxm, cym);
          if (d < 1.9 * CW) CUR_GLOW.push([j, i, 1 - d / (1.9 * CW), h_]);
        }
      }
    }
    for (const key of _occ) {
      const j = Math.floor(key / 1000), i = key % 1000;
      if (!_occ.has((j + 1) * 1000 + (i + 1))) CUR_SHAD.push([j + 1, i + 1]);
    }

    const HEAT = Array.from({ length: ROWS + 2 }, () => new Float32Array(COLS));

    M = {
      viewW, viewH, isSmall, fontSize, ox, oy, ROWS, COLS, W, H, MS, S, CW, CH,
      CX, ECY, EX0, EX1, EY0, EY1, IGX, IGY, RX, RY, RR,
      TGX: CX - 0.004 * MS,
      TGY: HCY - 0.015 * MS,
      ENVC, SEALC, SHDC, BED, ROSEMASK, ROSEC, RP,
      BGE, bgCh, bgCol, bgReady: false,
      MOTES, STARS,
      CUR_FILL, CUR_EDGE, CUR_GLOW, CUR_SHAD, PETALS,
      HEAT,
      sparks: [], smoke: [], bits: [], fireSrc: [],
      burst: false, clicked: false, hot: false, frameIdx: 0,
      gridCh: new Uint16Array(BG_LEN),
      gridR: new Float32Array(BG_LEN),
      gridG: new Float32Array(BG_LEN),
      gridB: new Float32Array(BG_LEN),
    };
  }

  function layout(force) {
    const W = Math.max(1, wrap.clientWidth || window.innerWidth);
    const H = Math.max(1, wrap.clientHeight || window.innerHeight);
    if (!force && lastViewW && Math.abs(W - lastViewW) < 12 && Math.abs(H - lastViewH) < 72) return;
    lastViewW = W;
    lastViewH = H;
    const prevReady = !!M;
    buildGeometry(W, H);
    if (isPreview && prevReady) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", () => layout(false));
  layout(true);

  const FSET = ["", ".'", ":.", "^'", "^*", "*(", "(+)", "%&", "#%", "#@", "@"];

  function resetState() {
    if (!M) return;
    M.burst = false;
    M.clicked = false;
    M.hot = false;
    M.sparks.length = 0;
    M.smoke.length = 0;
    M.bits.length = 0;
    M.bgCh.fill(0);
    M.bgReady = false;
    for (const row of M.HEAT) row.fill(0);
    for (const p of M.MOTES) p[1] = randRange(0, M.H);
  }

  function stepSimulation(t, dt, envTime = t, isOpened = true) {
    const { ROWS, COLS, W, H, S, CW, CH, CX, IGX, IGY, RX, RY, RR, TGX, TGY } = M;
    M.frameIdx++;

    const setCell = (idx, chCode, col) => {
      M.gridCh[idx] = chCode;
      M.gridR[idx] = col[0];
      M.gridG[idx] = col[1];
      M.gridB[idx] = col[2];
    };
    const setRC = (r, c, ch, col) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
      setCell(r * COLS + c, typeof ch === "number" ? ch : ch.charCodeAt(0), col);
    };

    M.gridCh.fill(0);

    const gt = ease((t - T_GLOW) / 4.8);
    if (gt > 0.003) {
      const NCH = 3;
      const chunk = M.frameIdx % NCH;
      if (chunk === 0 || !M.bgReady) {
        bgTables(t);
      }
      const startI = M.bgReady ? chunk : 0;
      const stepI = M.bgReady ? NCH : 1;
      for (let i = startI; i < M.BGE.length; i += stepI) {
        const [idx, ab, dn, halo] = M.BGE[i];
        const core = Math.exp(-dn * 2.8);
        const glow = Math.exp(-dn * 1.3);
        let I = (0.95 * core + 0.16 * glow + 0.62 * RAYF[ab] * Math.exp(-dn * 1.9) + 0.85 * RAYM[ab] * Math.exp(-dn * 1.05)) * gt;
        if (halo) I *= 0.22;
        if (I < 0.05) {
          M.bgCh[idx] = 0;
        } else {
          if (I > 1.3) I = 1.3;
          M.bgCh[idx] = BGRAMP.charCodeAt(Math.min(BGRAMP.length - 1, Math.floor(I * BGRAMP.length * 0.8)));
          M.bgCol[idx] = BLUE[Math.floor(clamp(I) * 63)];
        }
      }
      M.bgReady = true;
      for (let i = 0; i < M.bgCh.length; i++) {
        if (M.bgCh[i] !== 0) setCell(i, M.bgCh[i], M.bgCol[i]);
      }
    }

    // Ambient stars & floating light motes
    const base = 0.20 + 0.80 * gt;
    for (const [rr, cc, ph, sp] of M.STARS) {
      const v = 0.5 + 0.5 * Math.sin(t * sp + ph);
      if (v > 0.35) {
        const a = (base * (v - 0.35)) / 0.65;
        const ch = v > 0.9 ? "*" : v > 0.7 ? "+" : ".";
        setRC(rr, cc, ch, sc(mix([0.70, 0.85, 1.0], WHITE, v), 0.25 + 0.75 * a));
      }
    }
    if (gt >= 0.02) {
      for (const p of M.MOTES) {
        p[1] -= p[2] * dt;
        p[0] += 6 * S * Math.sin(t * 0.8 + p[3]) * dt;
        if (p[1] < -4) {
          p[1] = H + 4;
          p[0] = randRange(0, W);
        }
        const rr = Math.floor(p[1] / CH), cc = Math.floor(p[0] / CW);
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && !M.ROSEMASK[rr * COLS + cc]) {
          const v = gt * p[4] * (0.5 + 0.5 * Math.sin(t * 1.7 + p[3]));
          if (v > 0.12) {
            setRC(rr, cc, v < 0.5 ? "." : ":", sc(mix(LIGHTC, WHITE, p[4]), 0.4 + 0.6 * v));
          }
        }
      }
      if (t > T_GLOW + 1.0) {
        const ptFade = clamp((t - (T_GLOW + 1.0)) / 1.5) * gt;
        for (const pt of M.PETALS) {
          pt[1] += pt[2] * dt;
          pt[0] += 18 * S * Math.sin(t * 1.4 + pt[3]) * dt;
          if (pt[1] > H + 4) {
            pt[1] = -4;
            pt[0] = randRange(0, W);
          }
          const rr = Math.floor(pt[1] / CH), cc = Math.floor(pt[0] / CW);
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && !M.ROSEMASK[rr * COLS + cc]) {
            const lum = 0.55 + 0.35 * Math.sin(t * 2.2 + pt[3]);
            const colP = mix(RLUT[46], RLUT[63], lum);
            setRC(rr, cc, lum > 0.72 ? "*" : "~", sc(colP, 0.45 + 0.55 * ptFade));
          }
        }
      }
    }

    const tbn = t - T_BURN;
    const pin = clamp(t / T_ENV_IN);

    for (const [r, c, ch, col, tb, hs] of M.SHDC) {
      if (tbn - tb >= 0) continue;
      const vis = pin * 1.3 - hs * 0.5;
      if (vis > 0) setRC(r, c, ch, sc(col, Math.min(1.0, vis * 1.6)));
    }

    const front = [];
    M.fireSrc.length = 0;

    for (const [r, c, ch, baseCol, tb, hs, hs2, x, y] of M.ENVC) {
      const tau = tbn - tb;
      if (tau >= 1.35) continue;
      if (tau < 0) {
        const vis = pin * 1.3 - hs * 0.5;
        if (vis <= 0) continue;
        const k = Math.min(1.0, vis * 1.6);
        let col = baseCol;
        if (tbn > 0 && tau > -0.5) {
          const w = (tau + 0.5) * 2.0;
          col = mix(col, [0.30, 0.10, 0.03], w * 0.75);
          if (w > 0.6) col = mix(col, [1.0, 0.38, 0.05], (w - 0.6) * 1.3);
        }
        setRC(r, c, ch, [col[0] * k, col[1] * k, col[2] * k]);
        continue;
      }
      if (tau < 0.50) M.fireSrc.push([r, c, 0.72 + 0.28 * rng()]);
      else if (tau < 0.95) M.fireSrc.push([r, c, (0.45 + 0.15 * rng()) * (1 - (tau - 0.50) / 0.45)]);
      if (tau < 0.38) {
        const q = tau / 0.38;
        const T = clamp(0.98 - 0.62 * q + 0.14 * nz(t * 9 + hs * 20));
        const ch2 = (q < 0.6 ? "@#&%" : "#%=+")[Math.floor(hs2 * 4) % 4];
        setRC(r, c, ch2, LUT[Math.floor(T * 63)]);
        front.push([x, y]);
      } else {
        const a = 1 - (tau - 0.38) / 0.97;
        if (hs2 > Math.pow(a, 0.7)) continue;
        if (pymod(hs * 37.0 + t * 1.6, 1.0) > 0.84 - 0.08 * a) {
          setRC(r, c, "*", LUT[Math.floor(clamp(0.28 + 0.5 * a) * 63)]);
        } else {
          const kk = 0.45 + 0.9 * a;
          setRC(r, c, "%#="[Math.floor(hs * 3) % 3], [0.13 * kk, 0.07 * kk, 0.05 * kk]);
        }
      }
    }

    if (!isOpened && envTime > 0.6) {
      const pulse = 0.14 + 0.14 * Math.sin(envTime * 3.4);
      for (const idx of M.SEALC) {
        if (M.gridCh[idx] === 0) continue;
        const col = mix([M.gridR[idx], M.gridG[idx], M.gridB[idx]], [1.0, 0.88, 0.96], pulse);
        M.gridR[idx] = col[0];
        M.gridG[idx] = col[1];
        M.gridB[idx] = col[2];
      }
    } else if (isOpened && t >= T_CLICK && t < T_BURN + 0.02) {
      let mode = 0, mixK = 0;
      if (t >= T_CLICK + 0.20) {
        mode = 2;
        mixK = 0.7 * (1 - clamp((t - T_CLICK - 0.2) / 0.15));
      }
      for (const idx of M.SEALC) {
        if (M.gridCh[idx] === 0) continue;
        const col = [M.gridR[idx], M.gridG[idx], M.gridB[idx]];
        const outC = mode === 0 ? sc(col, 0.62) : mix(col, [1.0, 0.9, 0.8], mixK);
        M.gridR[idx] = outC[0];
        M.gridG[idx] = outC[1];
        M.gridB[idx] = outC[2];
      }
    }

    const bk = ease(clamp((t - (T_BURN + 0.25)) / 1.2)) * (1 - ease(clamp((t - (T_BURN + T_SPREAD + 0.6)) / 1.6)));
    if (bk > 0.01) {
      for (const [rr, cc, shp, hs, top] of M.BED) {
        const fl = 0.5 + 0.5 * Math.sin(t * 6 + hs * 40);
        const T = clamp(bk * shp * (0.25 + 0.45 * fl + 0.2 * hs));
        if (T > 0.08) setRC(rr, cc, "=%#@"[Math.floor(hs * 4) % 4], LUT[Math.floor(T * 63)]);
        if (top) M.fireSrc.push([rr, cc, bk * shp * (0.50 + 0.38 * rng())]);
        if (top && rng() < 0.5 * dt * 10 * bk * shp) front.push([(cc + 0.5) * CW, (rr + 0.5) * CH]);
      }
    }

    // Fire cellular automaton heat grid
    if (M.fireSrc.length > 0 || M.hot) {
      const last = COLS - 1;
      const fr = M.frameIdx;
      let anyhot = false;
      for (let r = 0; r < ROWS; r++) {
        const row = M.HEAT[r], b1 = M.HEAT[r + 1], b2 = M.HEAT[r + 2];
        for (let c = 0; c < COLS; c++) {
          const q = rng();
          let w = q < 0.27 ? c - 1 : q > 0.73 ? c + 1 : c;
          if (w < 0) w = 0;
          else if (w > last) w = last;
          const cl = c > 0 ? c - 1 : 0;
          const cr = c < last ? c + 1 : last;
          const v = (b1[w] * 2 + b1[cl] + b1[cr] + b2[c]) * 0.2 - (0.030 + 0.062 * ((q * 7.0) % 1.0));
          row[c] = v > 0 ? v : 0.0;
        }
      }
      for (const [r, c, v] of M.fireSrc) {
        if (v > M.HEAT[r][c]) M.HEAT[r][c] = v;
      }
      for (let r = 0; r < ROWS; r++) {
        const row = M.HEAT[r];
        for (let c = 0; c < COLS; c++) {
          const v = row[c];
          if (v > 0.10) {
            anyhot = true;
            const i = Math.min(10, Math.floor(v * 10.5));
            const s_ = FSET[i];
            setRC(r, c, s_[(c * 3 + r * 7 + fr) % s_.length], LUT[Math.floor(clamp(v) * 63)]);
          } else if (v > 0.01) {
            anyhot = true;
          }
        }
      }
      M.hot = anyhot;
    }

    // Settled Rose & glowing rim
    const rim = 0.65 * gt;
    for (const [tk_, r, c, chCode, baseCol, , , ed, hs] of M.ROSEC) {
      if (t < tk_) continue;
      let col = baseCol;
      let code = chCode;
      const heat = 1.0 - (t - tk_);
      if (heat > 0) {
        const hh = Math.pow(heat, 1.4);
        col = mix(col, LUT[Math.floor(clamp(0.35 + 0.65 * hh) * 63)], clamp(hh * 1.15));
        if (hh > 0.5) code = 64; // '@'
      } else if (ed && rim > 0.01) {
        col = mix(col, [0.72, 0.88, 1.0], rim);
        if (hs > 0.9 && Math.sin(t * 3 + hs * 40) > 0.85) {
          code = 42; // '*'
          col = [0.88, 0.96, 1.0];
        }
      }
      setRC(r, c, code, col);
    }

    // Flying embers carrying burning paper toward rose petals
    for (const f of M.RP) {
      const [ts, tk_, sx_, sy_, tx, ty, nx, ny, amp, lift, ph] = f;
      if (t < ts || t >= tk_) continue;
      const s = (t - ts) / (tk_ - ts);
      const trails = [[0.0, "*", 1.0], [0.06, "+", 0.8], [0.12, ".", 0.6]];
      for (const [lag, chh, dim] of trails) {
        const ss = s - lag;
        if (ss < 0) break;
        const e = ss * ss * (3 - 2 * ss);
        const sn = Math.sin(Math.PI * ss);
        const x_ = sx_ + (tx - sx_) * e + nx * amp * sn + 3.0 * S * Math.sin(ss * 13 + ph) * (1 - ss);
        const y_ = sy_ + (ty - sy_) * e + ny * amp * sn - lift * sn;
        const rr = Math.floor(y_ / CH), cc = Math.floor(x_ / CW);
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
          setRC(rr, cc, chh, LUT[Math.floor(clamp((0.45 + 0.55 * s) * dim) * 63)]);
        }
      }
    }

    if (t >= T_BURN && !M.burst) {
      M.burst = true;
      for (let i = 0; i < 150; i++) {
        const a_ = randRange(-170, -10) * D2R;
        const sp_ = randRange(100, 560) * S;
        M.sparks.push([IGX, IGY, Math.cos(a_) * sp_, Math.sin(a_) * sp_, 0.0, randRange(0.6, 1.6), -randRange(20, 120) * S]);
      }
    }
    if (front.length > 0 && t < T_FIRE_END) {
      const n = Math.floor(380 * dt * Math.min(1.0, front.length / 50.0) + rng());
      for (let i = 0; i < n; i++) {
        const [x_, y_] = front[Math.floor(rng() * front.length)];
        const a_ = randRange(-125, -55) * D2R;
        const sp_ = randRange(60, 360) * S;
        M.sparks.push([x_, y_, Math.cos(a_) * sp_, Math.sin(a_) * sp_, 0.0, randRange(0.7, 1.9), -randRange(25, 140) * S]);
      }
      if (rng() < 22 * dt) {
        const [x_, y_] = front[Math.floor(rng() * front.length)];
        M.smoke.push([x_, y_ - 0.05 * H, randRange(-6, 6) * S, -randRange(25, 55) * S, 0.0, randRange(1.8, 3.2), randRange(0, 6.28), SMOKE_C]);
      }
    }
    if (t > T_R0 + T_FORM && gt > 0.2) {
      const n = Math.floor(6 * dt + rng());
      for (let i = 0; i < n; i++) {
        M.sparks.push([
          RX + randRange(-0.9, 0.9) * RR, RY + randRange(-0.6, 0.9) * RR,
          randRange(-12, 12) * S, -randRange(25, 70) * S, 0.0, randRange(1.2, 2.4), -8 * S,
        ]);
      }
    }
    if (M.sparks.length > 1600) M.sparks.splice(0, M.sparks.length - 1600);

    let writeSp = 0;
    for (let i = 0; i < M.sparks.length; i++) {
      const s = M.sparks[i];
      s[4] += dt;
      if (s[4] >= s[5]) continue;
      s[2] = s[2] * (1 - 1.3 * dt) + 55 * S * Math.sin(s[4] * 7 + s[5] * 20) * dt;
      s[3] += s[6] * dt;
      s[0] += s[2] * dt;
      s[1] += s[3] * dt;
      const k = 1 - s[4] / s[5];
      setRC(Math.floor(s[1] / CH), Math.floor(s[0] / CW), k > 0.55 ? "*" : k > 0.30 ? "+" : ".", LUT[Math.floor(clamp(0.15 + 0.85 * k) * 63)]);
      M.sparks[writeSp++] = s;
    }
    M.sparks.length = writeSp;

    let writeSm = 0;
    for (let i = 0; i < M.smoke.length; i++) {
      const s = M.smoke[i];
      s[4] += dt;
      if (s[4] >= s[5]) continue;
      const k = s[4] / s[5];
      s[0] += (s[2] + 14 * S * Math.sin(s[4] * 2.2 + s[6])) * dt;
      s[1] += s[3] * dt;
      const al = Math.sin(Math.PI * k) * 0.5;
      const rr = Math.floor(s[1] / CH), cc = Math.floor(s[0] / CW);
      if (al > 0.10 && rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
        const idx = rr * COLS + cc;
        const ucol = M.gridCh[idx] !== 0 ? [M.gridR[idx], M.gridG[idx], M.gridB[idx]] : BG;
        setCell(idx, ".:;+".charCodeAt(Math.min(3, Math.floor(al * 7))), mix(ucol, s[7], al));
      }
      M.smoke[writeSm++] = s;
    }
    M.smoke.length = writeSm;

    // Click shockwave + rings + particles
    const clickAge = t - T_CLICK;
    if (!M.clicked && clickAge >= 0) {
      M.clicked = true;
      for (let i = 0; i < 52; i++) {
        const ang = randRange(0, 2 * Math.PI);
        const sp = randRange(120, 560) * S;
        M.bits.push([TGX, TGY, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.0, randRange(0.5, 1.1)]);
      }
    }
    if (clickAge >= 0 && clickAge <= 1.2) {
      if (clickAge < 0.25) {
        const k = clickAge / 0.25;
        const rad = 0.03 * H + 0.05 * H * k;
        for (let rr = Math.max(0, Math.floor((TGY - rad - CW) / CH)); rr < Math.min(ROWS, Math.floor((TGY + rad + CW) / CH) + 1); rr++) {
          const y = (rr + 0.5) * CH;
          for (let cc = Math.max(0, Math.floor((TGX - rad - CW) / CW)); cc < Math.min(COLS, Math.floor((TGX + rad + CW) / CW) + 1); cc++) {
            const x = (cc + 0.5) * CW;
            const d = Math.hypot(x - TGX, y - TGY);
            if (d < rad) {
              const v = (1 - k) * (1 - (d / rad) * 0.5);
              const idx = rr * COLS + cc;
              const col = mix([1.0, 0.9, 1.0], [0.85, 0.5, 1.0], k);
              const finCol = M.gridCh[idx] !== 0 ? mix([M.gridR[idx], M.gridG[idx], M.gridB[idx]], col, clamp(v * 1.3)) : sc(col, v);
              setCell(idx, (v > 0.5 ? "@" : "#").charCodeAt(0), finCol);
            }
          }
        }
      }
      const rings = [
        [0.0, [0.65, 0.30, 1.0], [1.0, 0.55, 0.9]],
        [0.13, [0.55, 0.25, 0.95], [1.0, 0.65, 0.95]],
        [0.26, [0.50, 0.30, 1.0], [1.0, 0.85, 1.0]],
      ];
      for (const [d0, c0_, c1_] of rings) {
        const aa = clickAge - d0;
        if (aa < 0 || aa > 0.9) continue;
        const k = aa / 0.9;
        const rad = 0.02 * H + 0.26 * H * (1 - Math.pow(1 - k, 2.2));
        const th = (1.7 - 1.0 * k) * CW;
        const al = Math.pow(1 - k, 1.2);
        const col = mix(c0_, c1_, k);
        for (let rr = Math.max(0, Math.floor((TGY - rad - th) / CH)); rr < Math.min(ROWS, Math.floor((TGY + rad + th) / CH) + 1); rr++) {
          const y = (rr + 0.5) * CH;
          for (let cc = Math.max(0, Math.floor((TGX - rad - th) / CW)); cc < Math.min(COLS, Math.floor((TGX + rad + th) / CW) + 1); cc++) {
            const q = Math.abs(Math.hypot((cc + 0.5) * CW - TGX, y - TGY) - rad) / th;
            if (q >= 1) continue;
            const v = (1 - q) * al * 1.5;
            const idx = rr * COLS + cc;
            let c2 = sc(col, clamp(v));
            if (M.gridCh[idx] !== 0) c2 = mix([M.gridR[idx], M.gridG[idx], M.gridB[idx]], col, clamp(v * 0.85));
            setCell(idx, (q < 0.35 ? "O" : q < 0.65 ? "o" : ".").charCodeAt(0), c2);
          }
        }
      }
      if (clickAge < 0.55) {
        const k = clickAge / 0.55;
        const l0 = 0.03 * H + 0.05 * H * k;
        const l1 = 0.06 * H + 0.24 * H * (1 - Math.pow(1 - k, 2));
        const steps = Math.floor((l1 - l0) / (CW * 0.9)) + 1;
        for (let n = 0; n < 14; n++) {
          const ang = (n * 2 * Math.PI) / 14 + 0.2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const chr_ = Math.abs(ca) > 0.92 ? "-" : Math.abs(sa) > 0.92 ? "|" : ca * sa > 0 ? "\\" : "/";
          for (let s_ = 0; s_ < steps; s_++) {
            const f = s_ / steps;
            const dist = l0 + (l1 - l0) * f;
            const rr = Math.floor((TGY + sa * dist) / CH), cc = Math.floor((TGX + ca * dist) / CW);
            if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
              setRC(rr, cc, chr_, sc(mix([1.0, 0.9, 1.0], [0.7, 0.35, 1.0], f), clamp((1 - k) * (1 - 0.6 * f) * 1.3)));
            }
          }
        }
      }
      let writeBt = 0;
      for (let i = 0; i < M.bits.length; i++) {
        const b = M.bits[i];
        b[4] += dt;
        if (b[4] >= b[5]) continue;
        b[2] *= 1 - 2.0 * dt;
        b[3] = b[3] * (1 - 2.0 * dt) + 60 * S * dt;
        b[0] += b[2] * dt;
        b[1] += b[3] * dt;
        const k = b[4] / b[5];
        setRC(Math.floor(b[1] / CH), Math.floor(b[0] / CW), k < 0.4 ? "*" : k < 0.7 ? "+" : ".", sc(mix([1.0, 0.92, 1.0], [0.62, 0.28, 0.95], k), 1 - 0.5 * k));
        M.bits[writeBt++] = b;
      }
      M.bits.length = writeBt;
    }

    // Only draw synthetic entrance cursor in non-interactive demo snapshots, never snapping after user click
    const curA = !isNaN(demoT) && isOpened ? clamp((t - T_CUR0) / 0.3) : 0;
    const bt = t - T_BURN;
    if (curA > 0 && bt <= 1.1) {
      const curPos = (tt) => {
        const s = clamp((tt - T_CUR0) / (T_CUR1 - T_CUR0));
        const k = 1 - Math.pow(1 - s, 3.5);
        const u = 1 - k;
        const p0x = 1.10 * W, p0y = 0.04 * H;
        const p1x = 0.95 * W, p1y = 0.80 * H;
        const p2x = 0.64 * W, p2y = 0.78 * H;
        return [
          u * u * u * p0x + 3 * u * u * k * p1x + 3 * u * k * k * p2x + k * k * k * TGX,
          u * u * u * p0y + 3 * u * u * k * p1y + 3 * u * k * k * p2y + k * k * k * TGY,
        ];
      };
      const [px, py] = curPos(t);
      let c0 = Math.floor(px / CW), r0 = Math.floor(py / CH);
      const press = t >= T_CLICK && t < T_CLICK + 0.20;
      if (press) { c0++; r0++; }
      const bkCur = bt > 0 ? clamp(bt) : 0.0;
      if (t > T_CUR0 && t < T_CUR1 + 0.15) {
        for (let q = 1; q < 11; q++) {
          const [tx_, ty_] = curPos(t - 0.05 * q);
          const rr = Math.floor(ty_ / CH), cc = Math.floor(tx_ / CW);
          if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
            const v = (1 - q / 11.0) * 0.8;
            setRC(rr, cc, q < 4 ? "+" : ".", [0.58 * v, 0.24 * v, 0.95 * v]);
          }
        }
      }
      for (const [j, i] of M.CUR_SHAD) {
        const rr = r0 + j, cc = c0 + i;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && bkCur < 0.5) {
          const idx = rr * COLS + cc;
          const ucol = M.gridCh[idx] !== 0 ? [M.gridR[idx], M.gridG[idx], M.gridB[idx]] : BG;
          setCell(idx, 58, mix(ucol, [0.03, 0.01, 0.06], 0.65 * curA)); // ':'
        }
      }
      for (const [j, i, g, hh] of M.CUR_GLOW) {
        const rr = r0 + j, cc = c0 + i;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && hh < 0.7 && bkCur < 0.6) {
          const v = curA * g * (1 - bkCur) * 0.85;
          setRC(rr, cc, g > 0.5 ? ":" : ".", [0.55 * v, 0.18 * v, 0.78 * v]);
        }
      }
      for (const [j, i, hh] of M.CUR_EDGE) {
        if (hh < bkCur) continue;
        const rr = r0 + j, cc = c0 + i;
        if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
          let col = press ? [1.0, 1.0, 1.0] : [0.98, 0.86, 1.0];
          if (bkCur > 0) col = mix(col, LUT[Math.floor(clamp(0.55 + 0.4 * (1 - hh)) * 63)], clamp(bkCur * 1.6));
          setRC(rr, cc, "#", sc(col, curA));
        }
      }
      for (const [j, i, ch, baseCol, hh] of M.CUR_FILL) {
        if (hh < bkCur) continue;
        const rr = r0 + j, cc = c0 + i;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        let col = press ? mix(baseCol, [1.0, 0.96, 1.0], 0.55) : baseCol;
        if (bkCur > 0) col = mix(col, LUT[Math.floor(clamp(0.55 + 0.4 * (1 - hh)) * 63)], clamp(bkCur * 1.6));
        setRC(rr, cc, ch, sc(col, curA));
      }
    }
  }

  let t0 = null;
  let lastT = null;
  let openedAt = null;
  let lastRenderMs = 0;

  function isInsideEnvelope(clientX, clientY) {
    if (!M) return false;
    const rect = canvas.getBoundingClientRect();
    const lx = clientX - rect.left - M.ox;
    const ly = clientY - rect.top - M.oy;
    const pad = 28;
    return lx >= M.EX0 - pad && lx <= M.EX1 + pad && ly >= M.EY0 - pad && ly <= M.EY1 + pad;
  }

  canvas.addEventListener("pointermove", (e) => {
    if (!M) return;
    if (openedAt === null && isInsideEnvelope(e.clientX, e.clientY)) {
      canvas.style.cursor = "pointer";
    } else {
      canvas.style.cursor = "default";
    }
  });

  // Letter stays sealed until clicked inside the envelope/seal; subsequent clicks NEVER restart!
  canvas.addEventListener("pointerdown", (e) => {
    if (!M) return;
    if (openedAt === null) {
      if (!isInsideEnvelope(e.clientX, e.clientY)) return;
      openedAt = performance.now();
      canvas.style.cursor = "default";
      if (isPreview) requestAnimationFrame(frame);
      return;
    }
    const openSec = (performance.now() - openedAt) / 1000;
    if (openSec > T_R0 - T_CLICK) {
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left - M.ox;
      const ly = e.clientY - rect.top - M.oy;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = randRange(40, 180) * M.S;
        M.sparks.push([lx, ly, Math.cos(a) * sp, Math.sin(a) * sp - 20 * M.S, 0.0, randRange(0.5, 1.1), -25 * M.S]);
      }
    }
  });

  window.addEventListener("keydown", (e) => {
    if ((e.key === "r" || e.key === "R") && M && !isPreview) {
      resetState();
      openedAt = null;
      t0 = performance.now();
      lastT = t0;
    }
  });

  function fastForwardTo(targetSec) {
    resetState();
    const stepDt = 1 / 30;
    const capped = Math.min(24, Math.max(0, targetSec));
    const simOpened = capped >= T_CLICK;
    let cur = capped > 13.5 ? T_GLOW + 0.2 : 0;
    if (capped > 13.5) {
      M.burst = true;
      M.clicked = true;
    }
    while (cur < capped) {
      const next = Math.min(capped, cur + stepDt);
      const simT = simOpened ? next : Math.min(T_ENV_IN + 0.05, next);
      stepSimulation(simT, next - cur || stepDt, next, simOpened);
      cur = next;
    }
    const finalSimT = simOpened ? capped : Math.min(T_ENV_IN + 0.05, capped);
    stepSimulation(finalSimT, stepDt, capped, simOpened);
  }

  function frame(now) {
    if (!isPreview && M.isSmall && lastRenderMs && now - lastRenderMs < 32) {
      requestAnimationFrame(frame);
      return;
    }
    lastRenderMs = now;

    if (t0 === null) {
      if (isPreview) {
        t0 = now - 16500;
        openedAt = now - (16500 - T_CLICK * 1000);
        lastT = now;
        fastForwardTo(16.5);
      } else if (!isNaN(demoT)) {
        t0 = now - demoT * 1000;
        openedAt = demoT >= T_CLICK ? now - (demoT - T_CLICK) * 1000 : null;
        lastT = now;
        fastForwardTo(demoT);
      } else {
        t0 = now;
        lastT = now;
      }
    } else {
      const envTime = (now - t0) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      const isOpened = openedAt !== null;
      const simT = isOpened ? T_CLICK + Math.max(0, (now - openedAt) / 1000) : Math.min(T_ENV_IN + 0.05, envTime);
      stepSimulation(simT, dt, envTime, isOpened);
    }

    const envNow = (now - t0) / 1000;
    const tNow = isPreview
      ? 16.5
      : !isNaN(demoT)
      ? demoT
      : openedAt !== null
      ? T_CLICK + Math.max(0, (now - openedAt) / 1000)
      : Math.min(T_ENV_IN + 0.05, envNow);

    ctx.fillStyle = BG_HEX;
    ctx.fillRect(0, 0, M.viewW, M.viewH);
    ctx.font = "700 " + M.fontSize.toFixed(2) + "px " + FONT_FAMILY;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let lastHex = "";
    const { ROWS, COLS, ox, oy, CW, CH, gridCh, gridR, gridG, gridB } = M;
    for (let r = 0; r < ROWS; r++) {
      const cy = oy + (r + 0.5) * CH;
      const base = r * COLS;
      for (let c = 0; c < COLS; c++) {
        const idx = base + c;
        const code = gridCh[idx];
        if (code === 0) continue;
        const hx = hexc(gridR[idx], gridG[idx], gridB[idx]);
        if (hx !== lastHex) {
          lastHex = hx;
          ctx.fillStyle = hx;
        }
        ctx.fillText(String.fromCharCode(code), ox + (c + 0.5) * CW, cy);
      }
    }

    if (!isPreview && openedAt === null && envNow > 0.8) {
      ctx.save();
      ctx.globalAlpha = 0.65 + 0.30 * Math.sin(envNow * 3.0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const pSize = Math.max(11, Math.min(14, M.viewW / 68));
      ctx.font = "600 " + pSize.toFixed(1) + "px " + FONT_FAMILY;
      ctx.fillStyle = "#fbcfe8";
      ctx.fillText(PROMPT_TEXT, M.viewW * 0.5, M.viewH - pSize * 1.9, M.viewW * 0.92);
      ctx.restore();
    } else if (CAPTION && !isPreview && tNow > T_GLOW + 0.8) {
      ctx.save();
      ctx.globalAlpha = clamp((tNow - (T_GLOW + 0.8)) / 1.5);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const cSize = Math.max(10.5, Math.min(14, M.viewW / 68));
      ctx.font = "600 " + cSize.toFixed(1) + "px " + FONT_FAMILY;
      ctx.fillStyle = "#e2e8f0";
      if (M.viewW < 540 && CAPTION.length > 42) {
        const sp = CAPTION.lastIndexOf(" ", 42);
        const cut = sp > 10 ? sp : 42;
        ctx.fillText(CAPTION.slice(0, cut).trim(), M.viewW * 0.5, M.viewH - cSize * 2.8, M.viewW * 0.92);
        ctx.fillText(CAPTION.slice(cut).trim(), M.viewW * 0.5, M.viewH - cSize * 1.4, M.viewW * 0.92);
      } else {
        ctx.fillText(CAPTION, M.viewW * 0.5, M.viewH - cSize * 1.9, M.viewW * 0.92);
      }
      ctx.restore();
    }

    if (!isPreview) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
