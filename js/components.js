/* =========================================================================
   Kayutangan 360 - komponen A-Frame
   - panorama-exposure : mengatur kecerahan panorama
   - vr-card           : panel/kartu latar (tidak bisa diklik)
   - gaze-button       : tombol VR untuk gaze controller (hover, progress bar
                         fuse, area tatap lebih lebar, otomatis non-aktif saat
                         tersembunyi)
   - hud-follow        : HUD mengikuti posisi mata & berputar pelan mengikuti
                         arah kepala bila user menoleh terlalu jauh
   ========================================================================= */

const UI = window.TOUR_UI || {};
const FUSE_MS = UI.fuseTimeout || 1200;

/* Palet warna mengikuti css/style.css (paper, brown, gold, dll). */
const VR_PALETTE = {
  primary: { fill: "#80583d", stroke: "#c7a27d", hoverFill: "#6b4631", hoverStroke: "#f0d6b1", text: "#fff7ec", sub: "#f0d6b1", bar: "#f0d6b1" },
  light:   { fill: "#fffdf9", stroke: "#d7c4aa", hoverFill: "#f3e6d3", hoverStroke: "#80583d", text: "#493326", sub: "#9a704e", bar: "#80583d" },
  current: { fill: "#e9dece", stroke: "#80583d", hoverFill: "#e2d1ba", hoverStroke: "#5d3d2c", text: "#5d3d2c", sub: "#80583d", bar: "#80583d" },
  correct: { fill: "#eef5ec", stroke: "#71936f", hoverFill: "#eef5ec", hoverStroke: "#71936f", text: "#2f4a2e", sub: "#2f4a2e", bar: "#71936f" },
  wrong:   { fill: "#fbefec", stroke: "#c17b6b", hoverFill: "#fbefec", hoverStroke: "#c17b6b", text: "#6b2f22", sub: "#6b2f22", bar: "#c17b6b" },
  danger:  { fill: "#c17b6b", stroke: "#f0d6b1", hoverFill: "#a9614f", hoverStroke: "#fff7ec", text: "#fff7ec", sub: "#fff7ec", bar: "#fff7ec" },
  card:    { fill: "#f4eee4", stroke: "#d7c4aa", text: "#33271f" },
  tray:    { fill: "#271e18", stroke: "#80583d", text: "#fff7ec" },
};

/* Membuat permukaan rounded-rect (SVG) sesuai rasio tombol agar sudut tidak gepeng. */
const surfaceCache = {};
function roundedSurface(w, h, fill, stroke, opts = {}) {
  const key = [w, h, fill, stroke, opts.alpha, opts.strokeW, opts.radius].join("|");
  if (surfaceCache[key]) return surfaceCache[key];
  const px = 420; // piksel per meter
  const W = Math.round(w * px), H = Math.round(h * px);
  const sw = opts.strokeW || 7;
  const r = Math.min(H / 2, (opts.radius || 0.07) * px);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect x="${sw / 2}" y="${sw / 2}" width="${W - sw}" height="${H - sw}" rx="${r}" fill="${fill}" fill-opacity="${opts.alpha == null ? 1 : opts.alpha}" stroke="${stroke}" stroke-width="${sw}"/></svg>`;
  surfaceCache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return surfaceCache[key];
}

/* Ikon garis (SVG) - warnanya otomatis mengikuti warna teks tombol. */
const VR_ICON_PATHS = {
  info: '<circle cx="24" cy="24" r="19"/><path d="M24 21v12"/><circle cx="24" cy="14.5" r="1.2" fill="C"/>',
  pin: '<path d="M24 43s-13-12.5-13-22a13 13 0 0 1 26 0c0 9.5-13 22-13 22z"/><circle cx="24" cy="21" r="4.5"/>',
  eye: '<path d="M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24z"/><circle cx="24" cy="24" r="5.5"/>',
  door: '<path d="M21 8H10v32h11"/><path d="M29 15l9 9-9 9"/><path d="M38 24H19"/>',
  close: '<path d="M13 13l22 22M35 13L13 35"/>',
  play: '<path d="M17 11v26l20-13z" fill="C"/>',
  pause: '<path d="M18 12v24M30 12v24"/>',
  next: '<path d="M10 24h28M28 14l10 10-10 10"/>',
  restart: '<path d="M37 24a13 13 0 1 1-3.8-9.2"/><path d="M37 9v8h-8"/>',
  sun: '<circle cx="24" cy="24" r="8"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5"/>',
};
const iconCache = {};
function vrIcon(name, color) {
  if (!name) return "";
  if (name[0] === "#" || name.startsWith("data:") || name.includes("/")) return name;
  const key = name + color;
  if (iconCache[key]) return iconCache[key];
  const body = (VR_ICON_PATHS[name] || "").replace(/"C"/g, `"${color}"`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 48 48" fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  iconCache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return iconCache[key];
}

/* Font bawaan A-Frame hanya ASCII: ganti tanda kutip melengkung, dll. */
function vrSafe(text) {
  return String(text == null ? "" : text)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7E\n]/g, "");
}
window.vrSafe = vrSafe;

/* size = tinggi huruf kapital (meter). Di jarak ~1.9 m, 0.04 = nyaman dibaca. */
function makeText(value, o = {}) {
  const e = document.createElement("a-entity");
  const maxWidth = o.maxWidth || 1;
  const size = o.size || 0.05;
  const align = o.align || "center";
  const attr = {
    value: vrSafe(value),
    align,
    anchor: o.anchor || align,
    baseline: o.baseline || "center",
    color: o.color || "#33271f",
    width: maxWidth,
    wrapCount: Math.max(4, maxWidth / size),
  };
  if (o.lineHeight) attr.lineHeight = o.lineHeight;
  e.setAttribute("text", attr);
  /* baseline "center" di A-Frame membuat huruf tampak sedikit turun: dikoreksi */
  const nudge = attr.baseline === "center" ? size * 1.22 : 0; // diukur dari bounding box glyph Roboto
  e.setAttribute("position", `${o.x || 0} ${((o.y || 0) + nudge).toFixed(4)} ${o.z == null ? 0.006 : o.z}`);
  return e;
}
window.makeVRText = makeText;

function makePlane(w, h, src, z = 0, extra = {}) {
  const e = document.createElement("a-entity");
  e.setAttribute("geometry", { primitive: "plane", width: w, height: h });
  e.setAttribute("material", Object.assign({ shader: "flat", src, transparent: true, alphaTest: 0.01 }, extra));
  e.setAttribute("position", `0 0 ${z}`);
  return e;
}

/* Hitung posisi + rotasi agar elemen menghadap user.
   yaw positif = kanan, pitch positif = atas, dist = jarak (meter). */
function placeOnSphere(el, yawDeg, pitchDeg, dist) {
  const t = THREE.MathUtils.degToRad(-yawDeg);
  const p = THREE.MathUtils.degToRad(pitchDeg);
  const x = -dist * Math.cos(p) * Math.sin(t);
  const y = dist * Math.sin(p);
  const z = -dist * Math.cos(p) * Math.cos(t);
  el.setAttribute("position", `${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)}`);
  el.setAttribute("rotation", `${pitchDeg} ${-yawDeg} 0`);
}
window.placeOnSphere = placeOnSphere;

let raycasterRefreshQueued = false;
function refreshGazeRaycaster() {
  if (raycasterRefreshQueued) return;
  raycasterRefreshQueued = true;
  requestAnimationFrame(() => {
    raycasterRefreshQueued = false;
    const cursor = document.getElementById("gaze-cursor");
    const rc = cursor && cursor.components && cursor.components.raycaster;
    if (rc && rc.refreshObjects) rc.refreshObjects();
  });
}

/* Setelah panel berganti, tombol baru bisa saja muncul tepat di bawah titik
   tatap. Fuse dimatikan sebentar agar tidak terpilih tanpa sengaja:
   user harus memalingkan pandangan lalu menatap lagi. */
let armTimer = null;
window.armGaze = function (ms = 450) {
  const cursor = document.getElementById("gaze-cursor");
  if (!cursor) return;
  cursor.setAttribute("cursor", "fuse", false);
  clearTimeout(armTimer);
  armTimer = setTimeout(() => cursor.setAttribute("cursor", "fuse", true), ms);
};

AFRAME.registerComponent("panorama-exposure", {
  schema: { brightness: { type: "number", default: 1.25 } },
  init: function () {
    this.applyExposure = this.applyExposure.bind(this);
    this.el.addEventListener("object3dset", this.applyExposure);
    this.el.addEventListener("materialtextureloaded", this.applyExposure);
  },
  update: function () { this.applyExposure(); },
  applyExposure: function () {
    const mesh = this.el.getObject3D("mesh");
    const material = mesh && mesh.material;
    if (material && material.color) {
      material.color.setRGB(this.data.brightness, this.data.brightness, this.data.brightness);
      material.needsUpdate = true;
    }
  },
});

/* Kartu latar: <a-entity vr-card="width: 2; height: 1.2; variant: card"> */
AFRAME.registerComponent("vr-card", {
  schema: {
    width: { default: 1 },
    height: { default: 1 },
    variant: { default: "card" },
    alpha: { default: 0.97 },
  },
  update: function () {
    const d = this.data;
    const c = VR_PALETTE[d.variant] || VR_PALETTE.card;
    this.el.setAttribute("geometry", { primitive: "plane", width: d.width, height: d.height });
    this.el.setAttribute("material", {
      shader: "flat", transparent: true, alphaTest: 0.01,
      src: roundedSurface(d.width, d.height, c.fill, c.stroke, { alpha: d.alpha, strokeW: 5, radius: 0.09 }),
    });
  },
});

/* Tombol gaze.
   layout: "label" (ikon + teks satu baris), "stack" (ikon di atas teks),
           "arrow" (gambar panah besar + label + sub-label tujuan) */
AFRAME.registerComponent("gaze-button", {
  schema: {
    action: { type: "string" },
    value: { type: "number", default: -1 },
    label: { type: "string", default: "" },
    sublabel: { type: "string", default: "" },
    icon: { type: "string", default: "" },
    image: { type: "string", default: "" },
    width: { default: 0.6 },
    height: { default: 0.26 },
    variant: { default: "primary" },
    layout: { default: "label" },
    align: { default: "center" },
    textSize: { default: 0.052 },
    disabled: { default: false },
  },
  init: function () {
    this.hovered = false;
    this.fuseStart = 0;
    this.active = null;
    this.scaleNow = 1;
    this.el.addEventListener("mouseenter", () => {
      if (!this.active) return;
      this.hovered = true;
      window.__gazeBusy = true;
      this.paint();
    });
    this.el.addEventListener("mouseleave", () => {
      this.hovered = false;
      this.fuseStart = 0;
      window.__gazeBusy = false;
      this.paint();
    });
    this.el.addEventListener("fusing", () => {
      if (this.active) this.fuseStart = performance.now();
    });
    this.el.addEventListener("click", (evt) => {
      if (!this.active) return;
      evt.stopPropagation && evt.stopPropagation();
      this.fuseStart = 0;
      this.flash = performance.now();
      if (window.handleGazeAction) window.handleGazeAction(this.data.action, this.data.value, this.el);
    });
  },
  update: function () {
    this.build();
    this.active = null; // paksa cek ulang status klik
    if (this.data.disabled) this.hovered = false;
  },
  build: function () {
    const d = this.data;
    const el = this.el;
    [...el.children].forEach((child) => { if (child.dataset && child.dataset.gazePart && child !== this.hit) el.removeChild(child); });
    const c = VR_PALETTE[d.variant] || VR_PALETTE.primary;
    this.colors = c;

    this.surface = makePlane(d.width, d.height, roundedSurface(d.width, d.height, c.fill, c.stroke), 0);
    this.surfaceHover = makePlane(d.width, d.height, roundedSurface(d.width, d.height, c.hoverFill, c.hoverStroke, { strokeW: 12 }), 0.001);
    this.surfaceHover.setAttribute("visible", false);
    const content = document.createElement("a-entity");
    content.setAttribute("position", "0 0 0.008");
    this.content = content;

    const iconSize = Math.min(d.height * (d.layout === "stack" ? 0.34 : 0.42), 0.11);
    if (d.layout === "arrow") {
      const img = Math.min(d.width * 0.62, d.height * 0.5);
      if (d.image) {
        const pic = makePlane(img, img, vrIcon(d.image, c.text), 0);
        pic.setAttribute("position", `0 ${(d.height / 2 - img / 2 - 0.04).toFixed(3)} 0`);
        content.appendChild(pic);
      }
      content.appendChild(makeText(d.label, { size: d.textSize, maxWidth: d.width - 0.06, color: c.text, y: -d.height / 2 + 0.2 }));
      if (d.sublabel) content.appendChild(makeText(d.sublabel, { size: d.textSize * 0.72, maxWidth: d.width - 0.05, color: c.sub, y: -d.height / 2 + 0.122 }));
    } else if (d.layout === "stack") {
      if (d.icon) {
        const ic = makePlane(iconSize, iconSize, vrIcon(d.icon, c.text), 0);
        ic.setAttribute("position", `0 ${(d.height * 0.19).toFixed(3)} 0`);
        content.appendChild(ic);
      }
      content.appendChild(makeText(d.label, { size: d.textSize, maxWidth: d.width - 0.03, color: c.text, y: d.icon ? -d.height * 0.17 : 0 }));
    } else {
      /* Ikon + teks satu baris, dikelompokkan di tengah (atau rata kiri) */
      const gap = d.icon ? 0.035 : 0;
      const iconW = d.icon ? iconSize : 0;
      const textW = Math.min(d.width - 0.1 - iconW - gap, vrSafe(d.label).length * d.textSize * 0.86);
      const groupW = iconW + gap + textW;
      const startX = d.align === "left" ? -d.width / 2 + 0.07 : -groupW / 2;
      if (d.icon) {
        const ic = makePlane(iconSize, iconSize, vrIcon(d.icon, c.text), 0);
        ic.setAttribute("position", `${(startX + iconW / 2).toFixed(3)} 0 0`);
        content.appendChild(ic);
      }
      const textLeft = startX + iconW + gap;
      content.appendChild(makeText(d.label, {
        size: d.textSize, maxWidth: Math.max(0.1, d.width / 2 - 0.04 - textLeft),
        color: c.text, align: "left", x: textLeft,
      }));
    }

    /* Progress bar fuse di bagian bawah tombol */
    const barW = d.width - 0.14;
    const barY = (-d.height / 2 + 0.052).toFixed(3);
    this.barTrack = document.createElement("a-entity");
    this.barTrack.setAttribute("geometry", { primitive: "plane", width: barW, height: 0.022 });
    this.barTrack.setAttribute("material", { shader: "flat", color: c.bar, opacity: 0.25, transparent: true });
    this.barTrack.setAttribute("position", `0 ${barY} 0.011`);
    this.barTrack.setAttribute("visible", false);
    this.barRoot = document.createElement("a-entity");
    this.barRoot.setAttribute("position", `${(-barW / 2).toFixed(3)} ${barY} 0.013`);
    this.barRoot.setAttribute("scale", "0.001 1 1");
    this.barRoot.setAttribute("visible", false);
    const bar = document.createElement("a-entity");
    bar.setAttribute("geometry", { primitive: "plane", width: barW, height: 0.022 });
    bar.setAttribute("material", { shader: "flat", color: c.bar });
    bar.setAttribute("position", `${(barW / 2).toFixed(3)} 0 0`);
    this.barRoot.appendChild(bar);

    /* Area tatap sedikit lebih besar dari tombol (lebih toleran) */
    /* Dibuat sekali saja: bila label berubah saat sedang ditatap,
       cursor tidak menganggapnya elemen baru (tidak memicu fuse ulang). */
    if (!this.hit) {
      this.hit = document.createElement("a-entity");
      this.hit.setAttribute("material", { visible: false });
      this.hit.setAttribute("position", "0 0 0.02");
      this.hit.dataset.gazePart = "1";
      el.appendChild(this.hit);
    }
    this.hit.setAttribute("geometry", { primitive: "plane", width: d.width + 0.04, height: d.height + 0.04 });

    [this.surface, this.surfaceHover, content, this.barTrack, this.barRoot].forEach((part) => {
      part.dataset.gazePart = "1";
      el.insertBefore(part, this.hit);
    });
    this.fuseStart = 0;
    this.paint();
  },
  paint: function () {
    if (!this.surfaceHover) return;
    const v = this.data.variant;
    const dim = this.data.disabled && v !== "correct" && v !== "wrong";
    this.surfaceHover.setAttribute("visible", this.hovered && !this.data.disabled);
    this.surface.setAttribute("material", "opacity", dim ? 0.45 : 1);
    if (this.content) {
      this.content.querySelectorAll("[geometry]").forEach((p) => p.setAttribute("material", "opacity", dim ? 0.3 : 1));
      this.content.querySelectorAll("[text]").forEach((t) => t.setAttribute("text", "opacity", dim ? 0.45 : 1));
    }
    this.barTrack.object3D.visible = this.hovered && !this.data.disabled;
    if (!this.hovered) {
      this.barRoot.setAttribute("visible", false);
      this.barRoot.object3D.scale.x = 0.001;
    }
  },
  isShown: function () {
    let o = this.el.object3D;
    while (o) {
      if (!o.visible) return false;
      o = o.parent;
    }
    return true;
  },
  tick: function (t, dt) {
    if (!this.hit) return;
    const shouldBeActive = !this.data.disabled && this.isShown();
    if (shouldBeActive !== this.active) {
      this.active = shouldBeActive;
      this.hit.classList.toggle("clickable", shouldBeActive);
      if (!shouldBeActive && this.hovered) {
        this.hovered = false;
        window.__gazeBusy = false;
      }
      this.paint();
      refreshGazeRaycaster();
    }
    if (this.fuseStart && this.hovered) {
      const p = Math.min(1, (performance.now() - this.fuseStart) / FUSE_MS);
      this.barRoot.object3D.visible = true;
      this.barRoot.object3D.scale.x = Math.max(0.001, p);
    }
    const target = this.hovered ? 1.06 : 1;
    this.scaleNow += (target - this.scaleNow) * Math.min(1, (dt || 16) / 90);
    this.el.object3D.scale.set(this.scaleNow, this.scaleNow, 1);
  },
});

/* HUD mengikuti posisi mata kamera.
   mode "dock"  : ikut berputar pelan bila user menoleh > followAngle derajat
   mode "static": hanya ikut posisi; arah diatur saat panel dibuka (faceCamera) */
AFRAME.registerComponent("hud-follow", {
  schema: {
    mode: { default: "dock" },
    followAngle: { default: 50 },
    speed: { default: 3.2 },
  },
  init: function () {
    this.camPos = new THREE.Vector3();
    this.dir = new THREE.Vector3();
    this.yaw = 0;
    this.targetYaw = null;
  },
  camera: function () {
    const camEl = document.getElementById("tour-camera");
    return camEl && camEl.getObject3D("camera");
  },
  cameraYaw: function () {
    const cam = this.camera();
    if (!cam) return 0;
    cam.getWorldDirection(this.dir);
    return Math.atan2(-this.dir.x, -this.dir.z);
  },
  faceCamera: function () {
    this.yaw = this.cameraYaw();
    this.targetYaw = null;
    this.el.object3D.rotation.y = this.yaw;
  },
  tick: function (t, dt) {
    const cam = this.camera();
    if (!cam) return;
    cam.getWorldPosition(this.camPos);
    this.el.object3D.position.copy(this.camPos);
    if (this.data.mode !== "dock" || !this.el.object3D.visible) return;
    const camYaw = this.cameraYaw();
    let diff = Math.atan2(Math.sin(camYaw - this.yaw), Math.cos(camYaw - this.yaw));
    if (this.targetYaw === null && Math.abs(diff) > THREE.MathUtils.degToRad(this.data.followAngle) && !window.__gazeBusy) {
      this.targetYaw = camYaw;
    }
    if (this.targetYaw !== null) {
      const d2 = Math.atan2(Math.sin(this.targetYaw - this.yaw), Math.cos(this.targetYaw - this.yaw));
      const step = d2 * Math.min(1, ((dt || 16) / 1000) * this.data.speed);
      this.yaw += step;
      if (Math.abs(d2) < 0.01) {
        this.yaw = this.targetYaw;
        this.targetYaw = null;
      }
      this.el.object3D.rotation.y = this.yaw;
    }
  },
});
