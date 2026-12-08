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
AFRAME.registerComponent("gaze-action", {
  schema: { action: { type: "string" }, value: { type: "number", default: -1 } },
  init: function () {
    const surface = this.el.querySelector("a-plane");
    const baseColor = surface && surface.getAttribute("color");
    this.el.addEventListener("mouseenter", () => {
      if (surface) surface.setAttribute("color", "#c79b6b");
      this.el.setAttribute("scale", "1.045 1.045 1");
    });
    this.el.addEventListener("mouseleave", () => {
      if (surface && baseColor) surface.setAttribute("color", baseColor);
      this.el.setAttribute("scale", "1 1 1");
    });
    this.el.addEventListener("click", () => {
      const { action, value } = this.data;
      if (action === "prev") window.prevLocation();
      else if (action === "next") window.nextLocation();
      else if (action === "info") window.toggleVRInfo();
      else if (action === "locations") window.toggleVRLocations();
      else if (action === "audio") window.toggleAudio();
      else if (action === "exit") window.exitTour();
      else if (action === "pov") window.nextInteriorView();
      else if (action === "main-view") window.returnMainView();
      else if (action === "location") window.goToLocation(value);
      else if (action === "answer") window.chooseAnswer(value);
      else if (action === "quiz-next") window.advanceQuiz();
      else if (action === "restart") window.restartTour();
    });
  },
});
