let currentIdx = 0,
  selectedMode = "normal",
  quizIdx = 0,
  score = 0,
  selectedAnswer = null,
  activeAudio = null,
  audioPlaying = false,
  interiorViewIdx = -1,
  infoCardOpen = true,
  vrBuilt = false,
  vrPanel = null,
  exitArmedUntil = 0,
  exitArmTimer = null;

const $ = (id) => document.getElementById(id);
const locations = window.TOUR_LOCATIONS;
const quizData = window.TOUR_QUIZ;
const UI_CFG = window.TOUR_UI || {};
const L = Object.assign({ distance: 1.9, dockPitch: -30, arrowYaw: 34, arrowPitch: -9, panelDistance: 1.8, followAngle: 50 }, UI_CFG.layout || {});
const pad2 = (n) => String(n).padStart(2, "0");
const isVR = () => selectedMode === "vr";

/* ------------------------------------------------------------------ */
/* Landing                                                              */
/* ------------------------------------------------------------------ */
function selectMode(mode) {
  selectedMode = mode;
  $("btn-mode-normal").classList.toggle("is-active", mode === "normal");
  $("btn-mode-vr").classList.toggle("is-active", mode === "vr");
  $("btn-mode-normal").setAttribute("aria-pressed", String(mode === "normal"));
  $("btn-mode-vr").setAttribute("aria-pressed", String(mode === "vr"));
}

function startTour() {
  const inVR = isVR();
  $("landing-screen").classList.add("is-hidden");
  $("tour-ui").classList.remove("is-hidden");
  infoCardOpen = window.innerWidth > 600;
  $("info-modal").classList.toggle("is-hidden", !infoCardOpen);
  $("vr-notice").classList.toggle("is-hidden", !inVR);
  document.body.classList.toggle("vr-active", inVR);

  const scene = $("vr-scene");
  const go = () => {
    buildVRUI();
    const cursor = $("gaze-cursor");
    cursor.setAttribute("visible", inVR);
    cursor.setAttribute("raycaster", "enabled", inVR);
    $("gaze-center-dot").setAttribute("visible", inVR);
    $("vr-hud").setAttribute("visible", inVR);
    $("vr-panels").setAttribute("visible", inVR);
    showVRPanel(null);
    scene.setAttribute("vr-mode-ui", `enabled: ${inVR}`);
    loadLocation(0);
    if (inVR) {
      const snap = () => requestAnimationFrame(() => requestAnimationFrame(() => $("vr-hud").components["hud-follow"].faceCamera()));
      snap();
      if (scene.enterVR) {
        scene.addEventListener("enter-vr", snap, { once: true });
        try {
          const p = scene.enterVR();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* perangkat tidak mendukung WebXR: tetap jalan mode gaze layar penuh */ }
      }
    }
  };
  if (scene.hasLoaded) go();
  else scene.addEventListener("loaded", go, { once: true });
}

/* ------------------------------------------------------------------ */
/* Lokasi                                                               */
/* ------------------------------------------------------------------ */
function loadLocation(index) {
  stopAudio();
  currentIdx = Math.max(0, Math.min(index, locations.length - 1));
  interiorViewIdx = -1;
  const loc = locations[currentIdx];
  const sky = $("sky-bg");
  sky.setAttribute("color", loc.sky);
  sky.removeAttribute("src");
  sky.setAttribute("src", loc.panorama);
  sky.setAttribute("panorama-exposure", "brightness", loc.brightness || 1.25);

  $("location-counter").textContent = `${pad2(loc.id)} / ${pad2(locations.length)}`;
  $("location-name").textContent = loc.name;
  updateNavButtons();
  renderLocationList();
  renderSceneControls();
  updatePovButtons();
  openInfoModal();
  updateVRHud();
  playNarration();
}

function updateNavButtons() {
  const prev = locations[currentIdx - 1];
  const next = locations[currentIdx + 1];
  const isLast = !next;
  $("btn-prev").disabled = !prev;
  $("prev-name").textContent = prev ? prev.short : "Awal tour";
  $("next-kicker").textContent = isLast ? "Selesai" : "Berikutnya";
  $("next-name").textContent = isLast ? "Ikuti kuis" : next.short;
  $("btn-next").classList.toggle("is-finish", isLast);
}

function renderLocationList() {
  $("location-list").innerHTML = locations
    .map((loc, i) => `<button class="location-choice ${i === currentIdx ? "is-current" : ""}" type="button" onclick="goToLocation(${i})"><span>${pad2(loc.id)}</span><strong>${loc.short}</strong></button>`)
    .join("");
  if (vrBuilt) renderVRLocationMenu();
}

function goToLocation(index) {
  loadLocation(index);
  $("location-drawer").classList.add("is-hidden");
  showVRPanel(null);
}

function toggleLocationDrawer() {
  $("location-drawer").classList.toggle("is-hidden");
}

function renderSceneControls() {
  $("scene-hotspots").innerHTML = "";
  $("scene-portals").innerHTML = "";
}

function updatePovButtons() {
  const views = locations[currentIdx].interiorPanoramas || [];
  $("btn-interior").classList.toggle("is-hidden", views.length === 0);
  $("btn-interior").textContent = interiorViewIdx < 0 ? "Lihat POV dalam" : `POV dalam ${interiorViewIdx + 1}/${views.length}`;
  $("btn-main-view").classList.toggle("is-hidden", interiorViewIdx < 0);
  if (vrBuilt) layoutVRDock();
}

function setPanorama(path, brightness) {
  const image = new Image();
  image.onload = () => {
    $("sky-bg").setAttribute("src", path);
    $("sky-bg").setAttribute("panorama-exposure", "brightness", brightness || 1.25);
  };
  image.onerror = () => {
    if (isVR()) flashVRMessage("Panorama belum tersedia");
    else alert(`Panorama belum tersedia: ${path}`);
  };
  image.src = path;
}

function nextInteriorView() {
  const views = locations[currentIdx].interiorPanoramas || [];
  if (!views.length) return;
  interiorViewIdx = (interiorViewIdx + 1) % views.length;
  setPanorama(views[interiorViewIdx], locations[currentIdx].brightness);
  updatePovButtons();
}

function returnMainView() {
  interiorViewIdx = -1;
  setPanorama(locations[currentIdx].panorama, locations[currentIdx].brightness);
  updatePovButtons();
}

function nextLocation() {
  if (currentIdx < locations.length - 1) loadLocation(currentIdx + 1);
  else openQuiz();
}

function prevLocation() {
  if (currentIdx > 0) loadLocation(currentIdx - 1);
}

/* ------------------------------------------------------------------ */
/* Kartu cerita (layar biasa)                                           */
/* ------------------------------------------------------------------ */
function openInfoModal() {
  const loc = locations[currentIdx];
  $("info-title").textContent = `${loc.id}. ${loc.name}`;
  $("info-desc").textContent = loc.description;
}

function toggleInfoCard(force) {
  infoCardOpen = typeof force === "boolean" ? force : !infoCardOpen;
  $("info-modal").classList.toggle("is-hidden", !infoCardOpen);
  $("btn-info-toggle").classList.toggle("is-active", infoCardOpen);
}

/* ------------------------------------------------------------------ */
/* Audio                                                                */
/* ------------------------------------------------------------------ */
function toggleAudio() {
  if (audioPlaying) stopAudio();
  else playNarration();
}

function setVRAudioButton(playing) {
  const b = $("vr-btn-audio");
  if (b) b.setAttribute("gaze-button", { label: playing ? "Hentikan narasi" : "Putar narasi", icon: playing ? "pause" : "play" });
}

function playNarration() {
  const loc = locations[currentIdx];
  if (!loc.audio) return;
  activeAudio = new Audio(loc.audio);
  activeAudio.preload = "auto";
  activeAudio.addEventListener("ended", () => stopAudio(), { once: true });
  activeAudio.addEventListener("error", () => {
    if ($("audio-status")) $("audio-status").textContent = "Narasi lokasi ini tidak dapat dimuat.";
    stopAudio(false);
  }, { once: true });
  activeAudio.play().then(() => {
    audioPlaying = true;
    $("btn-audio").textContent = "Ⅱ Hentikan narasi";
    $("audio-status").textContent = "Narasi sedang diputar";
    setVRAudioButton(true);
  }).catch(() => {
    audioPlaying = false;
    $("audio-status").textContent = "Tekan Putar narasi untuk memulai.";
    setVRAudioButton(false);
  });
}

function stopAudio(reset = true) {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  audioPlaying = false;
  $("btn-audio").textContent = "▶ Putar narasi";
  if (reset) $("audio-status").textContent = "Narasi otomatis per lokasi";
  setVRAudioButton(false);
}

/* ------------------------------------------------------------------ */
/* Kuis                                                                 */
/* ------------------------------------------------------------------ */
function openQuiz() {
  stopAudio();
  quizIdx = 0;
  score = 0;
  selectedAnswer = null;
  $("location-drawer").classList.add("is-hidden");
  $("quiz-container").classList.remove("is-hidden");
  $("score-container").classList.add("is-hidden");
  $("closing-container").classList.add("is-hidden");
  $("quiz-modal").classList.toggle("is-hidden", isVR());
  renderQuizQuestion();
  if (isVR()) showVRPanel("quiz");
}

function renderQuizQuestion() {
  const item = quizData[quizIdx];
  $("quiz-progress").textContent = `SOAL ${quizIdx + 1} / ${quizData.length}`;
  $("quiz-progress-count").textContent = `${Math.round(((quizIdx + 1) / quizData.length) * 100)}%`;
  $("quiz-progress-bar").style.width = `${((quizIdx + 1) / quizData.length) * 100}%`;
  $("quiz-question").textContent = item.question;
  $("quiz-feedback").textContent = "";
  $("quiz-next").classList.add("is-hidden");
  $("quiz-next").textContent = quizIdx === quizData.length - 1 ? "Lihat hasil →" : "Lanjut →";
  $("quiz-options").innerHTML = "";
  item.options.forEach((option, i) => {
    const b = document.createElement("button");
    b.className = "quiz-option";
    b.type = "button";
    b.textContent = option;
    b.addEventListener("click", () => chooseAnswer(i));
    $("quiz-options").appendChild(b);
  });
  if (vrBuilt) renderVRQuizQuestion(item);
}

function chooseAnswer(i) {
  if (selectedAnswer !== null) return;
  selectedAnswer = i;
  const item = quizData[quizIdx];
  [...$("quiz-options").querySelectorAll("button")].forEach((b, n) => {
    b.disabled = true;
    if (n === item.answer) b.classList.add("is-correct");
    else if (n === i) b.classList.add("is-wrong");
  });
  const correct = i === item.answer;
  const feedback = correct ? "Benar! Jawabanmu tepat." : "Belum tepat. Yuk, ingat kembali cerita Kayutangan.";
  $("quiz-feedback").textContent = feedback;
  if (correct) score++;
  $("quiz-next").classList.remove("is-hidden");

  if (vrBuilt) {
    document.querySelectorAll("#vr-quiz-options [gaze-button]").forEach((b, n) => {
      const variant = n === item.answer ? "correct" : n === i ? "wrong" : "light";
      b.setAttribute("gaze-button", { variant, disabled: true });
    });
    $("vr-quiz-feedback").setAttribute("text", "value", vrSafe(feedback));
    $("vr-quiz-feedback").setAttribute("text", "color", correct ? "#2f4a2e" : "#6b2f22");
    const next = $("vr-quiz-next");
    next.setAttribute("gaze-button", "label", quizIdx === quizData.length - 1 ? "Lihat hasil" : "Lanjut");
    next.setAttribute("visible", true);
    armGaze();
  }
}

function advanceQuiz() {
  quizIdx++;
  selectedAnswer = null;
  if (quizIdx < quizData.length) {
    renderQuizQuestion();
    if (isVR()) armGaze(600);
  } else showFinalScore();
}

function showFinalScore() {
  const pct = Math.round((score / quizData.length) * 100);
  const title = pct >= 80 ? "Pemandu Kayutangan" : pct >= 60 ? "Penjelajah Heritage" : "Terus jelajahi Kayutangan!";
  $("quiz-container").classList.add("is-hidden");
  $("score-container").classList.remove("is-hidden");
  $("score-text").textContent = `Skor ${pct} / 100`;
  $("score-title").textContent = title;
  if (vrBuilt) {
    $("vr-score-number").setAttribute("text", "value", `Skor ${pct} / 100`);
    $("vr-score-title").setAttribute("text", "value", vrSafe(title));
  }
  if (isVR()) {
    $("quiz-modal").classList.add("is-hidden");
    showVRPanel("score");
  }
}

function openClosingPage() {
  $("score-container").classList.add("is-hidden");
  $("closing-container").classList.remove("is-hidden");
  $("quiz-modal").classList.toggle("is-hidden", isVR());
  if (isVR()) showVRPanel("closing");
}

function restartTour() {
  $("quiz-modal").classList.add("is-hidden");
  $("closing-container").classList.add("is-hidden");
  showVRPanel(null);
  loadLocation(0);
}

function exitTour() {
  stopAudio();
  $("quiz-modal").classList.add("is-hidden");
  $("closing-container").classList.add("is-hidden");
  $("tour-ui").classList.add("is-hidden");
  $("info-modal").classList.add("is-hidden");
  $("location-drawer").classList.add("is-hidden");
  $("vr-notice").classList.add("is-hidden");
  $("vr-hud").setAttribute("visible", false);
  $("vr-panels").setAttribute("visible", false);
  $("gaze-cursor").setAttribute("visible", false);
  $("gaze-cursor").setAttribute("raycaster", "enabled", false);
  $("gaze-center-dot").setAttribute("visible", false);
  document.body.classList.remove("vr-active");
  $("landing-screen").classList.remove("is-hidden");
  const scene = $("vr-scene");
  if (scene.exitVR && scene.is("vr-mode")) scene.exitVR();
}

/* ==================================================================
   MODE VR CARDBOARD - HUD berbasis gaze
   Prinsip tata letak:
   1. Titik tengah pandangan dibiarkan kosong -> tidak ada klik tak sengaja
      saat user hanya melihat-lihat panorama.
   2. Panah Sebelumnya/Berikutnya di kiri/kanan (menoleh = navigasi).
   3. Menu sekunder di "dock" bawah (menunduk ~30 derajat, posisi leher nyaman).
   4. Panel muncul di depan arah pandang; tombolnya di tepi bawah panel,
      bukan di tengah, dan fuse dijeda sebentar setiap panel berganti.
   5. Tombol "Keluar" perlu ditatap 2x (konfirmasi).
   ================================================================== */
function el(tag, attrs = {}, parent) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "id") e.id = v;
    else e.setAttribute(k, v);
  });
  if (parent) parent.appendChild(e);
  return e;
}

function gazeButton(parent, id, cfg, pos) {
  const e = document.createElement("a-entity");
  if (id) e.id = id;
  e.setAttribute("gaze-button", cfg);
  if (pos) e.setAttribute("position", pos);
  parent.appendChild(e);
  return e;
}

const DOCK = { w: 1.96, h: 0.68, btnW: 0.38, btnH: 0.33, gap: 0.09 };

function buildVRUI() {
  if (vrBuilt) return;
  vrBuilt = true;
  const fuse = UI_CFG.fuseTimeout || 1200;
  const cursor = $("gaze-cursor");
  cursor.setAttribute("cursor", "fuseTimeout", fuse);
  cursor.setAttribute("animation__progress", "dur", fuse);
  $("vr-hud").setAttribute("hud-follow", "followAngle", L.followAngle);

  const hud = $("vr-hud");

  /* --- Panah kiri / kanan --- */
  const prevWrap = el("a-entity", { id: "vr-prev-wrap" }, hud);
  placeOnSphere(prevWrap, -L.arrowYaw, L.arrowPitch, L.distance);
  gazeButton(prevWrap, "vr-btn-prev", {
    action: "prev", layout: "arrow", image: "#img-arrow-prev", label: "SEBELUMNYA", sublabel: "",
    width: 0.62, height: 0.7, variant: "light", textSize: 0.044,
  });
  const nextWrap = el("a-entity", { id: "vr-next-wrap" }, hud);
  placeOnSphere(nextWrap, L.arrowYaw, L.arrowPitch, L.distance);
  gazeButton(nextWrap, "vr-btn-next", {
    action: "next", layout: "arrow", image: "#img-arrow-next", label: "BERIKUTNYA", sublabel: "",
    width: 0.62, height: 0.7, variant: "light", textSize: 0.044,
  });

  /* --- Dock bawah --- */
  const dock = el("a-entity", { id: "vr-dock" }, hud);
  placeOnSphere(dock, 0, L.dockPitch, L.distance);
  const tray = el("a-entity", { id: "vr-dock-tray", "vr-card": `width: ${DOCK.w}; height: ${DOCK.h}; variant: tray; alpha: 0.82` }, dock);
  tray.setAttribute("position", "0 0 -0.01");
  const title = makeVRText("", { size: 0.042, maxWidth: DOCK.w - 0.56, color: "#fff7ec", y: DOCK.h / 2 - 0.15 });
  title.id = "vr-location-label";
  dock.appendChild(title);
  const counter = makeVRText("", { size: 0.034, maxWidth: 0.3, color: "#e5c8a6", align: "left", x: -DOCK.w / 2 + 0.15, y: DOCK.h / 2 - 0.1 });
  counter.id = "vr-location-counter";
  dock.appendChild(counter);
  const row = el("a-entity", { id: "vr-dock-row", position: "0 -0.04 0.01" }, dock);
  const stack = { layout: "stack", width: DOCK.btnW, height: DOCK.btnH, textSize: 0.036 };
  gazeButton(row, "vr-btn-info", Object.assign({ action: "info", icon: "info", label: "CERITA" }, stack));
  gazeButton(row, "vr-btn-locations", Object.assign({ action: "locations", icon: "pin", label: "LOKASI" }, stack));
  gazeButton(row, "vr-btn-pov", Object.assign({ action: "pov", icon: "eye", label: "POV DALAM" }, stack));
  gazeButton(row, "vr-btn-exit", Object.assign({ action: "exit", icon: "door", label: "KELUAR" }, stack));
  const hint = makeVRText("Tatap tombol hingga garis terisi penuh", { size: 0.026, maxWidth: DOCK.w - 0.2, color: "#c7a27d", y: -DOCK.h / 2 + 0.045 });
  hint.id = "vr-dock-hint";
  dock.appendChild(hint);

  /* --- Panel-panel --- */
  const panels = $("vr-panels");
  const D = L.panelDistance;

  // Panel cerita
  const info = el("a-entity", { id: "vr-panel-info", visible: "false", position: `0 -0.04 ${-D}` }, panels);
  el("a-entity", { "vr-card": "width: 2.04; height: 1.32; alpha: 0.995" }, info);
  info.appendChild(makeVRText("CERITA KAYUTANGAN", { size: 0.035, maxWidth: 1.25, color: "#9a704e", align: "left", x: -0.9, y: 0.53 }));
  const infoTitle = makeVRText("", { size: 0.07, maxWidth: 1.82, color: "#33271f", align: "left", x: -0.9, y: 0.36 });
  infoTitle.id = "vr-info-title";
  info.appendChild(infoTitle);
  const infoDesc = makeVRText("", { size: 0.044, maxWidth: 1.82, color: "#4a3a2e", align: "left", baseline: "top", x: -0.9, y: 0.22 });
  infoDesc.id = "vr-info-description";
  info.appendChild(infoDesc);
  gazeButton(info, "vr-btn-audio", { action: "audio", icon: "play", label: "Putar narasi", width: 0.9, height: 0.3, variant: "primary", textSize: 0.048 }, "-0.47 -0.47 0.012");
  gazeButton(info, null, { action: "close", icon: "close", label: "Tutup", width: 0.7, height: 0.3, variant: "light", textSize: 0.048 }, "0.47 -0.47 0.012");

  // Panel daftar lokasi
  const locMenu = el("a-entity", { id: "vr-panel-locations", visible: "false", position: `0 -0.25 ${-(D + 0.50)}` }, panels);
  el("a-entity", { "vr-card": "width: 2.1; height: 1.86" }, locMenu);
  locMenu.appendChild(makeVRText("PILIH LOKASI", { size: 0.04, maxWidth: 1.2, color: "#80583d", align: "left", x: -0.92, y: 0.74 }));
  gazeButton(locMenu, null, { action: "close", icon: "close", label: "Tutup", width: 0.5, height: 0.22, variant: "light", textSize: 0.036 }, "0.72 0.74 0.012");
  el("a-entity", { id: "vr-location-grid", position: "0 0 0.012" }, locMenu);

  // Panel kuis
  const quiz = el("a-entity", { id: "vr-panel-quiz", visible: "false", position: `0 0 ${-D}` }, panels);
  el("a-entity", { "vr-card": "width: 2.24; height: 1.86" }, quiz);
  const qProg = makeVRText("", { size: 0.034, maxWidth: 1.6, color: "#80583d", y: 0.77 });
  qProg.id = "vr-quiz-progress";
  quiz.appendChild(qProg);
  const qBarBg = el("a-entity", { geometry: "primitive: plane; width: 1.6; height: 0.016", material: "shader: flat; color: #e9dece", position: "0 0.7 0.006" }, quiz);
  const qBarRoot = el("a-entity", { id: "vr-quiz-bar", position: "-0.8 0.7 0.008", scale: "0.2 1 1" }, quiz);
  el("a-entity", { geometry: "primitive: plane; width: 1.6; height: 0.016", material: "shader: flat; color: #80583d", position: "0.8 0 0" }, qBarRoot);
  const qText = makeVRText("", { size: 0.054, maxWidth: 1.9, color: "#33271f", y: 0.5 });
  qText.id = "vr-quiz-question";
  quiz.appendChild(qText);
  el("a-entity", { id: "vr-quiz-options", position: "0 0 0.012" }, quiz);
  const qFeed = makeVRText("", { size: 0.04, maxWidth: 1.9, color: "#80583d", y: -0.5 });
  qFeed.id = "vr-quiz-feedback";
  quiz.appendChild(qFeed);
  const qNext = gazeButton(quiz, "vr-quiz-next", { action: "quiz-next", icon: "next", label: "Lanjut", width: 0.7, height: 0.25, variant: "primary", textSize: 0.042 }, "0 -0.74 0.012");
  qNext.setAttribute("visible", false);

  // Panel skor
  const scoreP = el("a-entity", { id: "vr-panel-score", visible: "false", position: `0 0 ${-D}` }, panels);
  el("a-entity", { "vr-card": "width: 1.9; height: 1.2" }, scoreP);
  scoreP.appendChild(makeVRText("TOUR SELESAI", { size: 0.036, maxWidth: 1.4, color: "#80583d", y: 0.44 }));
  scoreP.appendChild(makeVRText("Terima kasih sudah menjelajah.", { size: 0.05, maxWidth: 1.6, color: "#33271f", y: 0.3 }));
  const sNum = makeVRText("", { size: 0.085, maxWidth: 1.6, color: "#80583d", y: 0.1 });
  sNum.id = "vr-score-number";
  scoreP.appendChild(sNum);
  const sTitle = makeVRText("", { size: 0.04, maxWidth: 1.6, color: "#887969", y: -0.06 });
  sTitle.id = "vr-score-title";
  scoreP.appendChild(sTitle);
  gazeButton(scoreP, null, { action: "restart", icon: "restart", label: "Ulangi", width: 0.66, height: 0.25, variant: "primary", textSize: 0.04 }, "-0.42 -0.38 0.012");
  gazeButton(scoreP, null, { action: "closing", icon: "next", label: "Penutup", width: 0.66, height: 0.25, variant: "light", textSize: 0.04 }, "0.42 -0.38 0.012");

  // Halaman penutup dengan foto gerbang kampung dan ajakan pelestarian.
  const closing = el("a-entity", { id: "vr-panel-closing", visible: "false", position: `0 0 ${-D}` }, panels);
  el("a-entity", { "vr-card": "width: 2.08; height: 1.92; alpha: 0.99" }, closing);
  const gatePhoto = makePlane(1.76, 0.88, "#img-closing-gate", 0.01);
  gatePhoto.setAttribute("position", "0 0.40 0.01");
  closing.appendChild(gatePhoto);
  closing.appendChild(makeVRText("PENUTUP", { size: 0.038, maxWidth: 1.5, color: "#80583d", y: -0.17 }));
  closing.appendChild(makeVRText("Ayo kunjungi dan jaga Kayutangan", { size: 0.052, maxWidth: 1.82, color: "#33271f", y: -0.43 }));
  gazeButton(closing, null, { action: "exit-now", icon: "door", label: "Kembali ke menu", width: 1.18, height: 0.3, variant: "primary", textSize: 0.042 }, "0 -0.78 0.012");

  // Pesan singkat (mis. panorama belum ada)
  const toast = el("a-entity", { id: "vr-toast", visible: "false" }, hud);
  placeOnSphere(toast, 0, 12, L.distance);
  el("a-entity", { "vr-card": "width: 1.2; height: 0.2; variant: tray; alpha: 0.85" }, toast);
  const toastText = makeVRText("", { size: 0.038, maxWidth: 1.1, color: "#fff7ec" });
  toastText.id = "vr-toast-text";
  toast.appendChild(toastText);

  renderVRLocationMenu();
  layoutVRDock();
}

/* Susun ulang tombol dock (POV hanya muncul bila lokasi punya panorama dalam) */
function layoutVRDock() {
  const views = locations[currentIdx].interiorPanoramas || [];
  const pov = $("vr-btn-pov");
  const hasPov = views.length > 0;
  pov.setAttribute("visible", hasPov);
  if (hasPov) {
    let label = "POV DALAM", action = "pov", icon = "eye";
    if (interiorViewIdx >= 0 && interiorViewIdx < views.length - 1) label = `DALAM ${interiorViewIdx + 2}/${views.length}`;
    else if (interiorViewIdx >= 0) { label = "KELUAR"; action = "main-view"; icon = "sun"; }
    if (views.length > 1 && interiorViewIdx < 0) label = `DALAM 1/${views.length}`;
    pov.setAttribute("gaze-button", { label, action, icon });
  }
  const ids = ["vr-btn-info", "vr-btn-locations"].concat(hasPov ? ["vr-btn-pov"] : []).concat(["vr-btn-exit"]);
  const total = ids.length * DOCK.btnW + (ids.length - 1) * DOCK.gap;
  ids.forEach((id, i) => {
    const x = -total / 2 + DOCK.btnW / 2 + i * (DOCK.btnW + DOCK.gap);
    $(id).setAttribute("position", `${x.toFixed(3)} 0 0`);
  });
}

function renderVRLocationMenu() {
  const grid = $("vr-location-grid");
  if (!grid) return;
  grid.innerHTML = "";
  const w = 0.94, h = 0.3, colX = 0.52, top = 0.43, step = 0.38;
  locations.forEach((loc, i) => {
    const x = i % 2 === 0 ? -colX : colX;
    const y = top - Math.floor(i / 2) * step;
    gazeButton(grid, null, {
      action: "location", value: i, label: `${pad2(loc.id)}   ${loc.short}`, align: "center",
      width: w, height: h, textSize: 0.042, variant: i === currentIdx ? "current" : "primary",
    }, `${x} ${y.toFixed(3)} 0`);
  });
}

function renderVRQuizQuestion(item) {
  $("vr-quiz-progress").setAttribute("text", "value", `SOAL ${quizIdx + 1} / ${quizData.length}`);
  $("vr-quiz-bar").object3D.scale.x = Math.max(0.001, (quizIdx + 1) / quizData.length);
  $("vr-quiz-question").setAttribute("text", "value", vrSafe(item.question));
  $("vr-quiz-feedback").setAttribute("text", "value", "");
  $("vr-quiz-next").setAttribute("visible", false);
  const wrap = $("vr-quiz-options");
  wrap.innerHTML = "";
  const w = 0.98, h = 0.3;
  item.options.forEach((option, i) => {
    const x = i % 2 === 0 ? -0.53 : 0.53;
    const y = i < 2 ? 0.17 : -0.2;
    const letter = String.fromCharCode(65 + i);
    gazeButton(wrap, null, { action: "answer", value: i, label: `${letter}.  ${option}`, align: "left", width: w, height: h, textSize: 0.038, variant: "light" }, `${x} ${y} 0`);
  });
}

function updateVRHud() {
  if (!vrBuilt) return;
  const loc = locations[currentIdx];
  const prev = locations[currentIdx - 1];
  const next = locations[currentIdx + 1];
  $("vr-location-counter").setAttribute("text", "value", `${pad2(loc.id)} / ${pad2(locations.length)}`);
  $("vr-location-label").setAttribute("text", "value", vrSafe(loc.name).toUpperCase());
  $("vr-info-title").setAttribute("text", "value", vrSafe(`${loc.id}. ${loc.name}`));
  $("vr-info-description").setAttribute("text", "value", vrSafe(loc.description));
  $("vr-btn-prev").setAttribute("gaze-button", { sublabel: prev ? prev.short : "Awal tour", disabled: !prev });
  $("vr-btn-next").setAttribute("gaze-button", { label: next ? "BERIKUTNYA" : "SELESAI", sublabel: next ? next.short : "Ikuti kuis" });
  disarmExit();
}

/* Tampilkan satu panel VR (atau null untuk kembali ke HUD) */
function showVRPanel(name) {
  if (!vrBuilt) return;
  vrPanel = name;
  ["info", "locations", "quiz", "score", "closing"].forEach((n) => $(`vr-panel-${n}`).setAttribute("visible", n === name));
  const inVR = isVR();
  $("vr-hud").setAttribute("visible", inVR && !name);
  $("vr-panels").setAttribute("visible", inVR && !!name);
  if (name) $("vr-panels").components["hud-follow"].faceCamera();
  else $("vr-hud").components["hud-follow"].faceCamera();
  disarmExit();
  if (inVR) armGaze();
}

function disarmExit() {
  exitArmedUntil = 0;
  clearTimeout(exitArmTimer);
  const b = $("vr-btn-exit");
  if (b) b.setAttribute("gaze-button", { label: "KELUAR", variant: "primary" });
}

function flashVRMessage(msg) {
  if (!vrBuilt) return;
  $("vr-toast-text").setAttribute("text", "value", vrSafe(msg));
  $("vr-toast").setAttribute("visible", true);
  clearTimeout(flashVRMessage.t);
  flashVRMessage.t = setTimeout(() => $("vr-toast").setAttribute("visible", false), 2200);
}

/* Semua aksi tombol gaze */
window.handleGazeAction = function (action, value) {
  switch (action) {
    case "prev": prevLocation(); break;
    case "next": nextLocation(); break;
    case "info": showVRPanel("info"); break;
    case "locations": renderVRLocationMenu(); showVRPanel("locations"); break;
    case "closing": showVRPanel("closing"); break;
    case "close": showVRPanel(null); break;
    case "audio": toggleAudio(); break;
    case "pov": nextInteriorView(); break;
    case "main-view": returnMainView(); break;
    case "location": goToLocation(value); break;
    case "answer": chooseAnswer(value); break;
    case "quiz-next": advanceQuiz(); break;
    case "restart": restartTour(); break;
    case "exit-now": exitTour(); break;
    case "exit":
      if (Date.now() < exitArmedUntil) { exitTour(); break; }
      exitArmedUntil = Date.now() + 4000;
      $("vr-btn-exit").setAttribute("gaze-button", { label: "YAKIN?", variant: "danger" });
      clearTimeout(exitArmTimer);
      exitArmTimer = setTimeout(disarmExit, 4000);
      break;
  }
};

window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("location-drawer").classList.contains("is-hidden")) toggleLocationDrawer();
  else if (vrPanel) showVRPanel(null);
});
