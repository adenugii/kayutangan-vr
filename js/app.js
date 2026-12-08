let currentIdx = 0,
  selectedMode = "normal",
  quizIdx = 0,
  score = 0,
  selectedAnswer = null,
  activeAudio = null,
  audioPlaying = false,
  interiorViewIdx = -1;
const $ = (id) => document.getElementById(id);
const locations = window.TOUR_LOCATIONS;
const quizData = window.TOUR_QUIZ;
function selectMode(mode) {
  selectedMode = mode;
  $("btn-mode-normal").classList.toggle("is-active", mode === "normal");
  $("btn-mode-vr").classList.toggle("is-active", mode === "vr");
  $("btn-mode-normal").setAttribute("aria-pressed", String(mode === "normal"));
  $("btn-mode-vr").setAttribute("aria-pressed", String(mode === "vr"));
}
function startTour() {
  $("landing-screen").classList.add("is-hidden");
  $("tour-ui").classList.remove("is-hidden");
  $("info-modal").classList.remove("is-hidden");
  $("vr-notice").classList.toggle("is-hidden", selectedMode !== "vr");
  document.body.classList.toggle("vr-active", selectedMode === "vr");
  const scene = $("vr-scene");
  const inVR = selectedMode === "vr";
  $("gaze-cursor").setAttribute("visible", inVR);
  $("vr-hud").setAttribute("visible", inVR);
  $("vr-quiz-panel").setAttribute("visible", false);
  $("vr-score-panel").setAttribute("visible", false);
  scene.setAttribute("vr-mode-ui", `enabled: ${inVR}`);
  loadLocation(0);
  if (inVR && scene.enterVR) {
    scene.addEventListener("enter-vr", () => {
      requestAnimationFrame(() => {
        const yaw = $("tour-camera").object3D.rotation.y;
        $("vr-hud").object3D.rotation.set(0, yaw, 0);
      });
    }, { once: true });
    scene.enterVR();
  }
}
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
  $("location-counter").textContent = `${String(loc.id).padStart(2, "0")} / ${String(locations.length).padStart(2, "0")}`;
  $("location-name").textContent = loc.name;
  $("btn-prev").disabled = currentIdx === 0;
  $("btn-prev").style.opacity = currentIdx === 0 ? ".45" : "1";
  $("btn-next").innerHTML = currentIdx === locations.length - 1 ? "Selesai & Kuis →" : "<span>Berikutnya</span> →";
  renderLocationList();
  renderSceneControls();
  updatePovButtons();
  openInfoModal();
  updateVRHud();
  playNarration();
}
function renderLocationList() {
  $("location-list").innerHTML = locations.map((loc, i) => `<button class="location-choice ${i === currentIdx ? "is-current" : ""}" type="button" onclick="goToLocation(${i})"><span>${String(loc.id).padStart(2, "0")}</span><strong>${loc.short}</strong></button>`).join("");
  $("vr-location-menu").innerHTML = '<a-plane width="2.2" height="1.78" material="shader: flat; src: #vr-card-surface; transparent: true" position="0 0 -0.02"></a-plane><a-text value="JELAJAHI LOKASI" align="left" position="-0.93 0.69 0.01" width="1.55" color="#80583d"></a-text><a-entity class="clickable vr-gaze-button" position="0.94 0.68 0" gaze-action="action: locations"><a-plane class="clickable" width="0.3" height="0.3" material="shader: flat; src: #vr-button-surface; transparent: true"></a-plane><a-text value="×" align="center" position="0 0 0.012" width="0.24" color="#fff7ec"></a-text></a-entity>' + locations.map((loc, i) => {
    const x = i % 2 === 0 ? -0.53 : 0.53;
    const y = 0.43 - Math.floor(i / 2) * 0.36;
    return `<a-entity class="clickable vr-gaze-button" position="${x} ${y} 0" gaze-action="action: location; value: ${i}"><a-plane class="clickable" width="1.0" height="0.31" material="shader: flat; src: #vr-button-surface; transparent: true" color="${i === currentIdx ? "#e5c49b" : "#ffffff"}"></a-plane><a-text value="${String(loc.id).padStart(2, "0")}  ${loc.short}" align="center" position="0 0 0.012" width="0.94" color="#fff8ef" wrap-count="20"></a-text></a-entity>`;
  }).join("");
}
function goToLocation(index) {
  loadLocation(index);
  $("location-drawer").classList.add("is-hidden");
  $("vr-location-menu").setAttribute("visible", false);
}
function toggleLocationDrawer() {
  $("location-drawer").classList.toggle("is-hidden");
  if (selectedMode === "vr") toggleVRLocations();
}
function toggleVRLocations() {
  const menu = $("vr-location-menu");
  const isOpen = menu.getAttribute("visible") === true || menu.getAttribute("visible") === "true";
  const opening = !isOpen;
  menu.setAttribute("visible", opening);
  document.querySelectorAll(".vr-main-control").forEach((button) => button.setAttribute("visible", !opening));
  $("vr-info-card").setAttribute("visible", false);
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
  $("vr-btn-pov").setAttribute("visible", views.length > 0);
  $("vr-btn-main-view").setAttribute("visible", interiorViewIdx >= 0);
}
function setPanorama(path, brightness) {
  const image = new Image();
  image.onload = () => {
    $("sky-bg").setAttribute("src", path);
    $("sky-bg").setAttribute("panorama-exposure", "brightness", brightness || 1.25);
  };
  image.onerror = () => alert(`Panorama belum tersedia: ${path}`);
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
function updateVRHud() {
  const loc = locations[currentIdx];
  $("vr-location-label").setAttribute("value", `${String(loc.id).padStart(2, "0")} / ${locations.length}  ${loc.name}`);
  $("vr-info-title").setAttribute("value", `${loc.id}. ${loc.name}`);
  $("vr-info-description").setAttribute("value", loc.description);
  $("vr-info-card").setAttribute("visible", false);
  $("vr-location-menu").setAttribute("visible", false);
  document.querySelectorAll(".vr-main-control").forEach((button) => button.setAttribute("visible", true));
}
function toggleVRInfo() {
  const panel = $("vr-info-card");
  const isOpen = panel.getAttribute("visible") === true || panel.getAttribute("visible") === "true";
  panel.setAttribute("visible", !isOpen);
  $("vr-location-menu").setAttribute("visible", false);
}
function nextLocation() {
  if (currentIdx < locations.length - 1) loadLocation(currentIdx + 1);
  else openQuiz();
}
function prevLocation() {
  if (currentIdx > 0) loadLocation(currentIdx - 1);
}
function openInfoModal() {
  const loc = locations[currentIdx];
  $("info-title").textContent = `${loc.id}. ${loc.name}`;
  $("info-desc").textContent = loc.description;
}
function closeInfoModal() { stopAudio(); }
function toggleAudio() {
  if (audioPlaying) stopAudio();
  else playNarration();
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
    if ($("btn-audio")) $("btn-audio").textContent = "Ⅱ Hentikan narasi";
    if ($("audio-status")) $("audio-status").textContent = "Narasi sedang diputar";
    $("vr-audio-label").setAttribute("value", "Stop audio");
  }).catch(() => {
    audioPlaying = false;
    if ($("audio-status")) $("audio-status").textContent = "Tekan Putar narasi untuk memulai.";
    $("vr-audio-label").setAttribute("value", "Audio");
  });
}
function stopAudio(reset = true) {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  audioPlaying = false;
  if ($("btn-audio")) $("btn-audio").textContent = "▶ Putar narasi";
  if (reset && $("audio-status")) $("audio-status").textContent = "Narasi otomatis per lokasi";
  if ($("vr-audio-label")) $("vr-audio-label").setAttribute("value", "Audio");
}
function openQuiz() {
  stopAudio();
  quizIdx = 0;
  score = 0;
  selectedAnswer = null;
  $("location-drawer").classList.add("is-hidden");
  $("vr-hud").setAttribute("visible", false);
  $("vr-score-panel").setAttribute("visible", false);
  $("vr-quiz-panel").setAttribute("visible", selectedMode === "vr");
  $("quiz-container").classList.remove("is-hidden");
  $("score-container").classList.add("is-hidden");
  $("quiz-modal").classList.toggle("is-hidden", selectedMode === "vr");
  renderQuizQuestion();
}
function renderQuizQuestion() {
  const item = quizData[quizIdx];
  $("quiz-progress").textContent = `SOAL ${quizIdx + 1} / ${quizData.length}`;
  $("quiz-progress-count").textContent = `${Math.round(((quizIdx + 1) / quizData.length) * 100)}%`;
  $("quiz-progress-bar").style.width = `${((quizIdx + 1) / quizData.length) * 100}%`;
  $("quiz-question").textContent = item.question;
  $("quiz-feedback").textContent = "";
  $("quiz-next").classList.add("is-hidden");
  $("vr-quiz-next").setAttribute("visible", false);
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
  renderVRQuizQuestion(item);
}
function renderVRQuizQuestion(item) {
  $("vr-quiz-question").setAttribute("value", item.question);
  $("vr-quiz-feedback").setAttribute("value", "");
  $("vr-quiz-options").innerHTML = item.options.map((option, i) => {
    const x = i % 2 === 0 ? -0.57 : 0.57;
    const y = i < 2 ? 0.12 : -0.30;
    return `<a-entity class="clickable vr-gaze-button" position="${x} ${y} 0" gaze-action="action: answer; value: ${i}"><a-plane class="clickable" width="1.06" height="0.36" material="shader: flat; src: #vr-button-surface; transparent: true"></a-plane><a-text value="${option}" align="center" position="0 0 0.012" width="1.0" color="#fff7ec" wrap-count="24"></a-text></a-entity>`;
  }).join("");
}
function chooseAnswer(i) {
  if (selectedAnswer !== null) return;
  selectedAnswer = i;
  const item = quizData[quizIdx];
  const buttons = [...$("quiz-options").querySelectorAll("button")];
  buttons.forEach((b, n) => {
    b.disabled = true;
    if (n === item.answer) b.classList.add("is-correct");
    else if (n === i) b.classList.add("is-wrong");
  });
  const feedback = i === item.answer ? "Benar! Jawabanmu tepat." : "Belum tepat. Yuk, ingat kembali cerita Kayutangan.";
  $("quiz-feedback").textContent = feedback;
  $("vr-quiz-feedback").setAttribute("value", feedback);
  if (i === item.answer) score++;
  $("quiz-next").classList.remove("is-hidden");
  $("vr-quiz-next").setAttribute("visible", selectedMode === "vr");
}
function advanceQuiz() {
  quizIdx++;
  selectedAnswer = null;
  if (quizIdx < quizData.length) renderQuizQuestion();
  else showFinalScore();
}
function showFinalScore() {
  const pct = Math.round((score / quizData.length) * 100);
  $("quiz-container").classList.add("is-hidden");
  $("score-container").classList.remove("is-hidden");
  $("score-text").textContent = `Skor ${pct} / 100`;
  $("score-title").textContent = pct >= 80 ? "Pemandu Kayutangan" : pct >= 60 ? "Penjelajah Heritage" : "Terus jelajahi Kayutangan!";
  $("vr-quiz-panel").setAttribute("visible", false);
  $("vr-score-panel").setAttribute("visible", selectedMode === "vr");
  $("vr-score-title").setAttribute("value", `Skor ${pct}/100 · ${$("score-title").textContent}`);
  if (selectedMode === "vr") $("quiz-modal").classList.add("is-hidden");
}
function restartTour() {
  $("quiz-modal").classList.add("is-hidden");
  $("vr-quiz-panel").setAttribute("visible", false);
  $("vr-score-panel").setAttribute("visible", false);
  $("vr-hud").setAttribute("visible", selectedMode === "vr");
  loadLocation(0);
}
function exitTour() {
  stopAudio();
  $("quiz-modal").classList.add("is-hidden");
  $("tour-ui").classList.add("is-hidden");
  $("info-modal").classList.add("is-hidden");
  $("location-drawer").classList.add("is-hidden");
  $("vr-notice").classList.add("is-hidden");
  $("vr-hud").setAttribute("visible", false);
  $("vr-quiz-panel").setAttribute("visible", false);
  $("vr-score-panel").setAttribute("visible", false);
  document.body.classList.remove("vr-active");
  $("landing-screen").classList.remove("is-hidden");
  const scene = $("vr-scene");
  if (scene.exitVR && scene.is("vr-mode")) scene.exitVR();
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("location-drawer").classList.contains("is-hidden")) toggleLocationDrawer();
});
