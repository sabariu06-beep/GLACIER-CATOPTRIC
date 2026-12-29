(() => {
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const fpsValue = document.getElementById("fpsValue");
  const stateValue = document.getElementById("stateValue");
  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const completeOverlay = document.getElementById("completeOverlay");

  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const debugBtn = document.getElementById("debugBtn");

  const syncUI = (state) => {
    stateValue.textContent = state === "levelComplete" ? "COMPLETE" : state.toUpperCase();
    menuOverlay.classList.toggle("hidden", state !== "menu");
    pauseOverlay.classList.toggle("hidden", state !== "paused");
    completeOverlay.classList.toggle("hidden", state !== "levelComplete");
    hud.classList.toggle("hidden", state === "menu");
  };

  const engine = new GameEngine(canvas, {
    width: 1280,
    height: 720,
    fixedFps: 60,
    onStateChange: syncUI,
    onFpsUpdate: (fps) => {
      fpsValue.textContent = String(fps);
    },
  });

  engine.setScene(new GlacierScene());
  syncUI(engine.state);
  engine.start();

  startBtn.addEventListener("click", () => {
    engine.setState("playing");
  });

  resumeBtn.addEventListener("click", () => {
    engine.togglePause();
  });

  restartBtn.addEventListener("click", () => {
    engine.restart();
  });

  playAgainBtn.addEventListener("click", () => {
    engine.restart();
  });

  pauseBtn.addEventListener("click", () => {
    engine.togglePause();
  });

  debugBtn.addEventListener("click", () => {
    engine.toggleDebug();
  });
})();
