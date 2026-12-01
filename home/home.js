(() => {
  "use strict";

  // Keep clean /home URL when opened at root "/"
  if (window.location.pathname === "/") {
    window.history.replaceState(null, "", "/home");
  }

  const TEMPLATES = [
    {
      id: "01-bouquet",
      tag: "3D ASCII",
      slug: "bouquet",
      title: "Lilac & Blue Dream Bouquet",
      desc: "Buket 3D ungu lilac & biru dengan kucing berkedip (>w< saat diklik) dan partikel hati interaktif.",
      accent: "#c084fc",
      ascii: [
        "    #%# *#%#    ",
        "  #o@o#%#%o@o#  ",
        "   XXXX==XXXX   ",
        "     \\::::/     ",
        "     (>w<)      ",
      ].join("\n"),
    },
    {
      id: "02-garden",
      tag: "3D ASCII",
      slug: "garden",
      title: "Midnight Starlight Garden",
      desc: "Buket bunga mekar berputar 3D di taman kunang-kunang malam lengkap dengan puisi romantis.",
      accent: "#fb7185",
      ascii: [
        "   *#%#  #%#*   ",
        "  #*o@*##*o@*#  ",
        " ===XXXXXXXX=== ",
        "   \\::::::::/   ",
        "    '--++--'    ",
      ].join("\n"),
    },
    {
      id: "04-rose",
      tag: "Letter · Click",
      slug: "rose",
      title: "Special Letter Rose",
      desc: "Surat pos bersegel lilin hati yang terbakar saat diklik lalu mekar menjadi mawar merah bersinar biru.",
      accent: "#f87171",
      ascii: [
        "   .@@@@@@@@.   ",
        "  @@@@@@@@@@@@  ",
        "   '@@@@@@@@'   ",
        "     \\ || /     ",
        "    ==\\||/==    ",
      ].join("\n"),
    },
    {
      id: "05-teddy",
      tag: "Pointillist · Click",
      slug: "teddy",
      title: "Starlit Pointillist Teddy",
      desc: "Kotak kado bertitik padat yang dibuka klik lalu membentuk beruang lembut memeluk hati di tepi danau malam.",
      accent: "#c084fc",
    },
  ];

  const COLOR_OPTIONS = [
    { id: "default", label: "Asli", swatch: "linear-gradient(135deg, #c084fc, #60a5fa, #fb7185)" },
    { id: "crimson", label: "Merah", swatch: "linear-gradient(135deg, #dc2626, #fca5a5)" },
    { id: "pink", label: "Pink", swatch: "linear-gradient(135deg, #ec4899, #fbcfe8)" },
    { id: "lilac", label: "Ungu", swatch: "linear-gradient(135deg, #8b5cf6, #e9d5ff)" },
    { id: "blue", label: "Biru", swatch: "linear-gradient(135deg, #2563eb, #bae6fd)" },
    { id: "gold", label: "Emas", swatch: "linear-gradient(135deg, #f59e0b, #fef08a)" },
    { id: "sunset", label: "Senja", swatch: "linear-gradient(135deg, #f97316, #fda4af)" },
  ];

  const grid = document.getElementById("template-grid");
  const backdrop = document.getElementById("modal-backdrop");
  const closeBtn = document.getElementById("modal-close");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");
  const form = document.getElementById("personalize-form");
  const nameInput = document.getElementById("recipient-input");
  const colorPicker = document.getElementById("color-picker");
  const previewText = document.getElementById("link-preview-text");
  const copyBtn = document.getElementById("copy-link-btn");

  let activeTemplate = null;
  let selectedColor = "default";

  function buildTargetUrl(tpl, rawName, colorId, absolute = false) {
    const cleanName = (rawName || "").trim();
    const qs = new URLSearchParams();
    if (cleanName) qs.set("to", cleanName);
    if (colorId && colorId !== "default") qs.set("color", colorId);
    const queryStr = qs.toString();
    const path = "/" + tpl.slug + (queryStr ? "?" + queryStr : "");
    return absolute ? window.location.origin + path : path;
  }

  function updateLinkPreview() {
    if (!activeTemplate) return;
    previewText.textContent = buildTargetUrl(activeTemplate, nameInput.value, selectedColor, true);
  }

  function renderColorPicker() {
    colorPicker.innerHTML = "";
    for (const opt of COLOR_OPTIONS) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "color-chip" + (opt.id === selectedColor ? " is-active" : "");
      chip.setAttribute("role", "radio");
      chip.setAttribute("aria-checked", opt.id === selectedColor ? "true" : "false");
      chip.innerHTML = `<span class="color-dot" style="background:${opt.swatch}"></span><span>${opt.label}</span>`;
      chip.addEventListener("click", () => {
        selectedColor = opt.id;
        renderColorPicker();
        updateLinkPreview();
      });
      colorPicker.appendChild(chip);
    }
  }

  function openModal(tpl) {
    activeTemplate = tpl;
    selectedColor = "default";
    modalBadge.textContent = "/" + tpl.slug;
    modalTitle.textContent = tpl.title;
    modalDesc.textContent = tpl.desc;
    nameInput.value = "";
    copyBtn.textContent = "Salin Link";
    renderColorPicker();
    updateLinkPreview();
    backdrop.hidden = false;
    nameInput.focus();
  }

  function closeModal() {
    backdrop.hidden = true;
    activeTemplate = null;
  }

  for (const tpl of TEMPLATES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "card";
    btn.innerHTML = `
      <div class="card-preview">
        <iframe
          class="card-iframe"
          src="/${tpl.slug}?preview=1"
          title="Preview ${tpl.title}"
          tabindex="-1"
          loading="lazy"
          aria-hidden="true"
        ></iframe>
      </div>
      <div class="card-meta">
        <span class="card-route">/${tpl.slug}</span>
        <span class="card-num">${tpl.tag}</span>
      </div>
      <div class="card-title">${tpl.title}</div>
      <div class="card-desc">${tpl.desc}</div>
      <div class="card-cta">Pilih template &rarr;</div>
    `;
    btn.addEventListener("click", () => openModal(tpl));
    grid.appendChild(btn);
  }

  function fitPreviews() {
    const boxes = document.querySelectorAll(".card-preview");
    for (const box of boxes) {
      const iframe = box.querySelector(".card-iframe");
      if (!iframe) continue;
      const scale = Math.min(box.clientWidth / 680, box.clientHeight / 540) * 1.12;
      iframe.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
    }
  }

  window.addEventListener("resize", fitPreviews);
  fitPreviews();

  nameInput.addEventListener("input", updateLinkPreview);

  closeBtn.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) closeModal();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeTemplate) return;
    window.location.href = buildTargetUrl(activeTemplate, nameInput.value, selectedColor, false);
  });

  copyBtn.addEventListener("click", async () => {
    if (!activeTemplate) return;
    const url = buildTargetUrl(activeTemplate, nameInput.value, selectedColor, true);
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = "Tersalin!";
      setTimeout(() => {
        copyBtn.textContent = "Salin Link";
      }, 1600);
    } catch {
      previewText.textContent = url;
    }
  });
})();
