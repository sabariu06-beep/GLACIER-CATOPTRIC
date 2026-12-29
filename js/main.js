(() => {
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const levelValue = document.getElementById("levelValue");
  const fpsValue = document.getElementById("fpsValue");
  const stateValue = document.getElementById("stateValue");
  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const completeOverlay = document.getElementById("completeOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");

  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const replayLevelBtn = document.getElementById("replayLevelBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const debugBtn = document.getElementById("debugBtn");
  const soundBtn = document.getElementById("soundBtn");
  const levelBtns = document.querySelectorAll(".level-btn");

  const sfx = new SoundFX();
  const scene = new GlacierScene(sfx);

  const syncUI = (state) => {
    levelValue.textContent = String(scene.level);
    stateValue.textContent =
      state === "levelComplete"
        ? "COMPLETE"
        : state === "victory"
        ? "VICTORY"
        : state.toUpperCase();
    menuOverlay.classList.toggle("hidden", state !== "menu");
    pauseOverlay.classList.toggle("hidden", state !== "paused");
    completeOverlay.classList.toggle("hidden", state !== "levelComplete");
    victoryOverlay.classList.toggle("hidden", state !== "victory");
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

  engine.setScene(scene);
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

  nextLevelBtn.addEventListener("click", () => {
    const next = Math.min(5, scene.level + 1);
    scene.loadLevel(next, engine);
    engine.setState("playing");
    syncUI(engine.state);
  });

  replayLevelBtn.addEventListener("click", () => {
    engine.restart();
  });

  playAgainBtn.addEventListener("click", () => {
    scene.loadLevel(1, engine);
    engine.setState("playing");
    syncUI(engine.state);
  });

  pauseBtn.addEventListener("click", () => {
    engine.togglePause();
  });

  debugBtn.addEventListener("click", () => {
    engine.toggleDebug();
  });

  soundBtn.addEventListener("click", () => {
    const muted = sfx.toggleMute();
    soundBtn.textContent = muted ? "MUTE" : "SFX";
  });

  levelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lvl = Number(btn.getAttribute("data-level")) || 1;
      scene.loadLevel(lvl, engine);
      engine.setState("playing");
      syncUI(engine.state);
    });
  });
})();
