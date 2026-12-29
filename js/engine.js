/**
 * Glacier Catoptric - Core 2D Game Engine
 * Provides:
 *  - Responsive high-DPI canvas with virtual coordinate space
 *  - Fixed-timestep simulation loop
 *  - Keyboard & pointer/touch input manager
 *  - State management (menu, playing, paused)
 *  - Basic math helpers and debug overlay
 */

class InputManager {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.engine = engine;
    this.keys = new Set();
    this.pointer = {
      x: engine.virtualWidth * 0.5,
      y: engine.virtualHeight * 0.5,
      down: false,
      active: false,
    };

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space"
      ) {
        e.preventDefault();
      }
      this.keys.add(code);
      this.engine.handleKeyDown(code, e);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerMove = (e) => {
      this._updatePointer(e);
      this.pointer.active = true;
    };

    this._onPointerDown = (e) => {
      this._updatePointer(e);
      this.pointer.down = true;
      this.pointer.active = true;
    };

    this._onPointerUp = () => {
      this.pointer.down = false;
    };

    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    canvas.addEventListener("pointermove", this._onPointerMove);
    canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointerup", this._onPointerUp);
  }

  _updatePointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;
    const world = this.engine.screenToWorld(cssX, cssY);
    this.pointer.x = world.x;
    this.pointer.y = world.y;
  }

  isDown(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointerup", this._onPointerUp);
  }
}

class GameEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    // Virtual resolution (16:9 logical world)
    this.virtualWidth = options.width || 1280;
    this.virtualHeight = options.height || 720;
    this.fixedDt = 1 / (options.fixedFps || 60);
    this.maxFrameDt = 0.05;

    // Viewport transform cache
    this.view = {
      width: 0,
      height: 0,
      dpr: 1,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    };

    // Runtime state
    this.state = "menu"; // 'menu' | 'playing' | 'paused'
    this.debug = false;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.elapsed = 0;

    // FPS tracking
    this.fps = 60;
    this._frameCount = 0;
    this._fpsTimer = 0;

    // Active scene / callbacks
    this.scene = null;
    this.onStateChange = options.onStateChange || (() => {});
    this.onFpsUpdate = options.onFpsUpdate || (() => {});

    this.input = new InputManager(canvas, this);

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("orientationchange", this._onResize);

    this.resize();
  }

  setScene(scene) {
    this.scene = scene;
    if (scene && typeof scene.init === "function") {
      scene.init(this);
    }
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.onStateChange(nextState);
  }

  togglePause() {
    if (this.state === "playing") {
      this.setState("paused");
    } else if (this.state === "paused") {
      this.setState("playing");
      this.lastTime = performance.now();
    }
  }

  toggleDebug() {
    this.debug = !this.debug;
  }

  restart() {
    if (this.scene && typeof this.scene.reset === "function") {
      this.scene.reset(this);
    }
    this.accumulator = 0;
    this.elapsed = 0;
    this.setState("playing");
    this.lastTime = performance.now();
  }

  handleKeyDown(code, event) {
    if (code === "F3") {
      event.preventDefault();
      this.toggleDebug();
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      if (this.state === "playing" || this.state === "paused") {
        this.togglePause();
      }
      return;
    }
    if (this.scene && typeof this.scene.onKeyDown === "function") {
      this.scene.onKeyDown(code, this);
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));

    const scaleX = width / this.virtualWidth;
    const scaleY = height / this.virtualHeight;
    const scale = Math.min(scaleX, scaleY);

    this.view.width = width;
    this.view.height = height;
    this.view.dpr = dpr;
    this.view.scale = scale;
    this.view.offsetX = (width - this.virtualWidth * scale) * 0.5;
    this.view.offsetY = (height - this.virtualHeight * scale) * 0.5;
  }

  screenToWorld(cssX, cssY) {
    return {
      x: (cssX - this.view.offsetX) / this.view.scale,
      y: (cssY - this.view.offsetY) / this.view.scale,
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this._loop(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(now) {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxFrameDt);

    // FPS counter
    this._frameCount += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.4) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
      this.onFpsUpdate(this.fps);
    }

    // Fixed-timestep update when playing (or subtle ambient motion in menu)
    if (this.state === "playing") {
      this.accumulator += dt;
      while (this.accumulator >= this.fixedDt) {
        this.elapsed += this.fixedDt;
        if (this.scene && typeof this.scene.update === "function") {
          this.scene.update(this.fixedDt, this);
        }
        this.accumulator -= this.fixedDt;
      }
    } else if (this.state === "menu") {
      if (this.scene && typeof this.scene.updateAmbient === "function") {
        this.scene.updateAmbient(dt, this);
      }
    }

    this._render();
  }

  _render() {
    const ctx = this.ctx;
    const { width, height, dpr, scale, offsetX, offsetY } = this.view;

    // Clear full backing buffer
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#06111c";
    ctx.fillRect(0, 0, width, height);

    // Transform into virtual world coordinates
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to logical game bounds
    ctx.beginPath();
    ctx.rect(0, 0, this.virtualWidth, this.virtualHeight);
    ctx.clip();

    if (this.scene && typeof this.scene.render === "function") {
      this.scene.render(ctx, this);
    }

    if (this.debug) {
      this._renderDebug(ctx);
    }

    ctx.restore();
  }

  _renderDebug(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(92, 225, 230, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, this.virtualWidth - 2, this.virtualHeight - 2);

    ctx.fillStyle = "rgba(4, 15, 26, 0.78)";
    ctx.fillRect(16, 62, 250, 92);
    ctx.strokeStyle = "rgba(92, 225, 230, 0.35)";
    ctx.strokeRect(16, 62, 250, 92);

    ctx.fillStyle = "#aef1ff";
    ctx.font = "13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`FPS: ${this.fps}`, 28, 84);
    ctx.fillText(`World: ${this.virtualWidth}x${this.virtualHeight}`, 28, 104);
    ctx.fillText(
      `Pointer: ${Math.round(this.input.pointer.x)}, ${Math.round(this.input.pointer.y)}`,
      28,
      124
    );
    ctx.fillText(
      `Scale: ${this.view.scale.toFixed(2)}  DPR: ${this.view.dpr}`,
      28,
      144
    );
    ctx.restore();
  }
}
