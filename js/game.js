/**
 * Glacier Catoptric - Starter Scene
 * Demonstrates the responsive engine with:
 *  - Player prism orb (WASD / Arrow movement)
 *  - Light ray aimed toward the mouse/touch pointer
 *  - Mirror reflection off a glacier crystal wall
 *  - Ambient drifting snow particles
 */

class GlacierScene {
  constructor() {
    this.player = {
      x: 320,
      y: 360,
      radius: 22,
      speed: 320,
    };

    this.mirror = {
      x1: 760,
      y1: 180,
      x2: 920,
      y2: 520,
    };

    this.snow = [];
  }

  init(engine) {
    this.reset(engine);
  }

  reset(engine) {
    this.player.x = engine.virtualWidth * 0.25;
    this.player.y = engine.virtualHeight * 0.5;

    this.snow = Array.from({ length: 65 }, () => ({
      x: Math.random() * engine.virtualWidth,
      y: Math.random() * engine.virtualHeight,
      r: 1 + Math.random() * 2.5,
      vx: -12 + Math.random() * 24,
      vy: 24 + Math.random() * 48,
      alpha: 0.2 + Math.random() * 0.55,
    }));
  }

  updateAmbient(dt, engine) {
    for (const p of this.snow) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > engine.virtualHeight + 6) {
        p.y = -6;
        p.x = Math.random() * engine.virtualWidth;
      }
      if (p.x < -6) p.x = engine.virtualWidth + 6;
      if (p.x > engine.virtualWidth + 6) p.x = -6;
    }
  }

  update(dt, engine) {
    this.updateAmbient(dt, engine);

    let dx = 0;
    let dy = 0;
    if (engine.input.isDown("KeyW", "ArrowUp")) dy -= 1;
    if (engine.input.isDown("KeyS", "ArrowDown")) dy += 1;
    if (engine.input.isDown("KeyA", "ArrowLeft")) dx -= 1;
    if (engine.input.isDown("KeyD", "ArrowRight")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      this.player.x += dx * this.player.speed * dt;
      this.player.y += dy * this.player.speed * dt;
    }

    const pad = this.player.radius + 16;
    this.player.x = Math.max(pad, Math.min(engine.virtualWidth - pad, this.player.x));
    this.player.y = Math.max(pad, Math.min(engine.virtualHeight - pad, this.player.y));
  }

  render(ctx, engine) {
    const w = engine.virtualWidth;
    const h = engine.virtualHeight;

    // Glacier sky/ice gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b2238");
    bg.addColorStop(0.55, "#0d2b45");
    bg.addColorStop(1, "#081929");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = "rgba(155, 224, 255, 0.06)";
    ctx.lineWidth = 1;
    const step = 64;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Light ray with reflection off the glacier mirror
    this._renderBeam(ctx, engine);

    // Glacier mirror segment
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(120, 232, 255, 0.25)";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(this.mirror.x1, this.mirror.y1);
    ctx.lineTo(this.mirror.x2, this.mirror.y2);
    ctx.stroke();

    ctx.strokeStyle = "#b9f3ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(this.mirror.x1, this.mirror.y1);
    ctx.lineTo(this.mirror.x2, this.mirror.y2);
    ctx.stroke();
    ctx.restore();

    // Player prism orb
    const { x, y, radius } = this.player;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 2.4);
    glow.addColorStop(0, "rgba(125, 240, 255, 0.85)");
    glow.addColorStop(0.5, "rgba(92, 225, 230, 0.28)");
    glow.addColorStop(1, "rgba(92, 225, 230, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e4fbff";
    ctx.strokeStyle = "#5ce1e6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Falling snow
    for (const p of this.snow) {
      ctx.fillStyle = `rgba(220, 245, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderBeam(ctx, engine) {
    const ox = this.player.x;
    const oy = this.player.y;
    let dirX = engine.input.pointer.x - ox;
    let dirY = engine.input.pointer.y - oy;
    const len = Math.hypot(dirX, dirY);
    if (len < 1) {
      dirX = 1;
      dirY = 0;
    } else {
      dirX /= len;
      dirY /= len;
    }

    const maxDist = 1600;
    const hit = this._intersectSegment(
      ox,
      oy,
      dirX,
      dirY,
      this.mirror.x1,
      this.mirror.y1,
      this.mirror.x2,
      this.mirror.y2
    );

    ctx.save();
    ctx.lineCap = "round";

    if (hit && hit.t > 0 && hit.t < maxDist) {
      const hx = ox + dirX * hit.t;
      const hy = oy + dirY * hit.t;

      // Primary beam
      this._strokeBeam(ctx, ox, oy, hx, hy, "#5ce1e6");

      // Mirror normal
      const mx = this.mirror.x2 - this.mirror.x1;
      const my = this.mirror.y2 - this.mirror.y1;
      const mLen = Math.hypot(mx, my);
      let nx = -my / mLen;
      let ny = mx / mLen;
      if (dirX * nx + dirY * ny > 0) {
        nx = -nx;
        ny = -ny;
      }

      // Reflected direction: r = d - 2(d·n)n
      const dot = dirX * nx + dirY * ny;
      const rx = dirX - 2 * dot * nx;
      const ry = dirY - 2 * dot * ny;

      this._strokeBeam(ctx, hx, hy, hx + rx * 900, hy + ry * 900, "#9be8ff");

      // Hit spark
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this._strokeBeam(ctx, ox, oy, ox + dirX * maxDist, oy + dirY * maxDist, "#5ce1e6");
    }

    ctx.restore();
  }

  _strokeBeam(ctx, x1, y1, x2, y2, color) {
    ctx.strokeStyle = "rgba(92, 225, 230, 0.22)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  _intersectSegment(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;

    const qx = x1 - ox;
    const qy = y1 - oy;
    const t = (qx * sy - qy * sx) / denom;
    const u = (qx * dy - qy * dx) / denom;

    if (t >= 0 && u >= 0 && u <= 1) {
      return { t, u };
    }
    return null;
  }
}
