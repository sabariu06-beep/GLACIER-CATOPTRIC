/**
 * Glacier Catoptric - Glacier Environment Scene
 * Features:
 *  - Sky gradient with soft aurora ribbons
 *  - Layered snowy mountain ranges with sunlit & shaded facets
 *  - Distant glaciers and crystalline ice spires
 *  - Ice platforms with snow caps and faceted undersides
 *  - Deep crevasses with animated rising cold mist
 *  - Multi-depth animated snowfall with wind sway
 *  - Movable player prism orb and live mirror reflection beam
 */

class GlacierScene {
  constructor() {
    this.time = 0;

    this.player = {
      x: 300,
      y: 350,
      radius: 22,
      speed: 320,
    };

    this.mirror = {
      x1: 760,
      y1: 200,
      x2: 910,
      y2: 490,
    };

    // Multi-layered snow particles
    this.snow = [];
    // Rising crevasse mist puffs
    this.mist = [];

    // Static environment layout (1280x720 virtual world)
    this.farMountains = [
      { x: -40, y: 470 },
      { x: 110, y: 260 },
      { x: 250, y: 380 },
      { x: 420, y: 200 },
      { x: 590, y: 355 },
      { x: 760, y: 215 },
      { x: 930, y: 340 },
      { x: 1110, y: 190 },
      { x: 1320, y: 440 },
    ];

    this.midMountains = [
      { x: -30, y: 530 },
      { x: 170, y: 330 },
      { x: 340, y: 445 },
      { x: 520, y: 295 },
      { x: 710, y: 430 },
      { x: 890, y: 310 },
      { x: 1060, y: 425 },
      { x: 1210, y: 300 },
      { x: 1320, y: 520 },
    ];

    this.glacierSpires = [
      { x: 60, y: 540, w: 95, h: 175 },
      { x: 195, y: 560, w: 68, h: 125 },
      { x: 1045, y: 550, w: 105, h: 190 },
      { x: 1165, y: 560, w: 80, h: 145 },
    ];

    this.platforms = [
      { x: 105, y: 465, w: 260, h: 34, depth: 52 },
      { x: 485, y: 415, w: 210, h: 30, depth: 46 },
      { x: 875, y: 385, w: 245, h: 32, depth: 50 },
      { x: 615, y: 555, w: 195, h: 28, depth: 42 },
    ];

    // Floor shelves separated by deep crevasses
    this.floorShelves = [
      { x: 0, w: 345, y: 630 },
      { x: 495, w: 315, y: 642 },
      { x: 965, w: 315, y: 626 },
    ];

    this.crevasses = [
      { x: 345, w: 150, y: 630 },
      { x: 810, w: 155, y: 632 },
    ];
  }

  init(engine) {
    this.reset(engine);
  }

  reset(engine) {
    this.time = 0;
    this.player.x = engine.virtualWidth * 0.22;
    this.player.y = 420;

    // Far, mid, and near snowfall layers
    this.snow = Array.from({ length: 120 }, () => {
      const layer = Math.random();
      const speedMul = layer < 0.45 ? 0.55 : layer < 0.8 ? 1.0 : 1.65;
      return {
        x: Math.random() * engine.virtualWidth,
        y: Math.random() * engine.virtualHeight,
        r: (layer < 0.45 ? 0.9 : layer < 0.8 ? 1.6 : 2.5) + Math.random() * 1.1,
        vy: (26 + Math.random() * 28) * speedMul,
        drift: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        alpha: layer < 0.45 ? 0.3 : layer < 0.8 ? 0.58 : 0.85,
      };
    });

    // Cold mist rising from the crevasses
    this.mist = [];
    for (const c of this.crevasses) {
      for (let i = 0; i < 6; i++) {
        this.mist.push({
          crevasse: c,
          x: c.x + Math.random() * c.w,
          y: c.y + Math.random() * 90,
          r: 28 + Math.random() * 40,
          vy: 10 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.08 + Math.random() * 0.1,
        });
      }
    }
  }

  updateAmbient(dt, engine) {
    this.time += dt;
    const w = engine.virtualWidth;
    const h = engine.virtualHeight;

    // Animate snowfall with gentle wind sway
    for (const p of this.snow) {
      const sway = Math.sin(this.time * 1.1 + p.phase) * p.drift;
      p.x += (sway - 12) * dt;
      p.y += p.vy * dt;

      if (p.y > h + 8) {
        p.y = -8;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
    }

    // Animate rising crevasse mist
    for (const m of this.mist) {
      m.y -= m.vy * dt;
      m.x += Math.sin(this.time * 0.6 + m.phase) * 8 * dt;
      if (m.y < m.crevasse.y - 34) {
        m.y = h + 25;
        m.x = m.crevasse.x + 12 + Math.random() * (m.crevasse.w - 24);
      }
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

    this._renderSky(ctx, w, h);
    this._renderAurora(ctx, w);
    this._renderMountainRange(ctx, this.farMountains, h, "#163957", "#235378", "#c8ecff", 0.38);
    this._renderMountainRange(ctx, this.midMountains, h, "#102d47", "#1b4568", "#dff5ff", 0.55);
    this._renderGlacierSpires(ctx);
    this._renderCrevasses(ctx, h);
    this._renderFloorShelves(ctx, h);
    this._renderPlatforms(ctx);

    // Light reflection beam & glacier mirror
    this._renderBeam(ctx, engine);
    this._renderMirror(ctx);

    // Player prism orb
    this._renderPlayer(ctx);

    // Foreground snowfall
    this._renderSnow(ctx);
  }

  _renderSky(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#051120");
    sky.addColorStop(0.38, "#0c2845");
    sky.addColorStop(0.75, "#154063");
    sky.addColorStop(1, "#0b2236");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Crisp winter moon glow
    const moonX = 990;
    const moonY = 120;
    const halo = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 150);
    halo.addColorStop(0, "rgba(220, 248, 255, 0.55)");
    halo.addColorStop(0.35, "rgba(120, 210, 255, 0.16)");
    halo.addColorStop(1, "rgba(120, 210, 255, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e8f9ff";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  _renderAurora(ctx, w) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const wave = Math.sin(this.time * 0.45) * 18;
    const grad = ctx.createLinearGradient(0, 40, w, 220);
    grad.addColorStop(0, "rgba(62, 232, 210, 0)");
    grad.addColorStop(0.3, "rgba(72, 232, 215, 0.14)");
    grad.addColorStop(0.6, "rgba(96, 184, 255, 0.12)");
    grad.addColorStop(1, "rgba(96, 184, 255, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.bezierCurveTo(w * 0.25, 40 + wave, w * 0.55, 190 - wave, w, 85);
    ctx.lineTo(w, 210);
    ctx.bezierCurveTo(w * 0.55, 290 - wave, w * 0.25, 150 + wave, 0, 220);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _renderMountainRange(ctx, points, h, shadowColor, lightColor, snowColor, snowRatio) {
    // Base silhouette
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.moveTo(points[0].x, h);
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.lineTo(points[points.length - 1].x, h);
    ctx.closePath();
    ctx.fill();

    // Sunlit right slopes & snow caps for each peak
    for (let i = 1; i < points.length - 1; i += 2) {
      const left = points[i - 1];
      const peak = points[i];
      const right = points[i + 1];

      // Lit facet
      ctx.fillStyle = lightColor;
      ctx.beginPath();
      ctx.moveTo(peak.x, peak.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(peak.x + (right.x - peak.x) * 0.2, h);
      ctx.lineTo(peak.x - 10, h);
      ctx.closePath();
      ctx.fill();

      // Snow cap
      const lx = peak.x + (left.x - peak.x) * snowRatio;
      const ly = peak.y + (left.y - peak.y) * snowRatio;
      const rx = peak.x + (right.x - peak.x) * snowRatio;
      const ry = peak.y + (right.y - peak.y) * snowRatio;

      ctx.fillStyle = snowColor;
      ctx.beginPath();
      ctx.moveTo(peak.x, peak.y);
      ctx.lineTo(rx, ry);
      ctx.lineTo((peak.x + rx) * 0.5, peak.y + (ry - peak.y) * 0.72);
      ctx.lineTo(peak.x, peak.y + (ry - peak.y) * 0.95);
      ctx.lineTo((peak.x + lx) * 0.5, peak.y + (ly - peak.y) * 0.65);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
    }
  }

  _renderGlacierSpires(ctx) {
    for (const s of this.glacierSpires) {
      const grad = ctx.createLinearGradient(s.x, s.y - s.h, s.x + s.w, s.y);
      grad.addColorStop(0, "rgba(185, 240, 255, 0.78)");
      grad.addColorStop(0.55, "rgba(86, 178, 224, 0.55)");
      grad.addColorStop(1, "rgba(28, 86, 130, 0.7)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + 40);
      ctx.lineTo(s.x + s.w * 0.35, s.y - s.h);
      ctx.lineTo(s.x + s.w * 0.65, s.y - s.h * 0.78);
      ctx.lineTo(s.x + s.w, s.y + 40);
      ctx.closePath();
      ctx.fill();

      // Highlight facet edge
      ctx.strokeStyle = "rgba(235, 252, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x + s.w * 0.35, s.y - s.h);
      ctx.lineTo(s.x + s.w * 0.48, s.y + 30);
      ctx.stroke();
    }
  }

  _renderCrevasses(ctx, h) {
    for (const c of this.crevasses) {
      const abyss = ctx.createLinearGradient(c.x, c.y, c.x, h);
      abyss.addColorStop(0, "#05192b");
      abyss.addColorStop(0.5, "#03101d");
      abyss.addColorStop(1, "#020912");
      ctx.fillStyle = abyss;
      ctx.fillRect(c.x, c.y - 6, c.w, h - c.y + 12);

      // Subtle glowing blue ice depth lines
      const glow = ctx.createLinearGradient(c.x, c.y, c.x, h);
      glow.addColorStop(0, "rgba(92, 225, 230, 0.2)");
      glow.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(c.x + 12, c.y, c.w - 24, h - c.y);

      // Jagged inner walls
      ctx.fillStyle = "#0e3a59";
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + 22, c.y + 38);
      ctx.lineTo(c.x + 10, c.y + 72);
      ctx.lineTo(c.x + 28, h);
      ctx.lineTo(c.x, h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(c.x + c.w, c.y);
      ctx.lineTo(c.x + c.w - 24, c.y + 34);
      ctx.lineTo(c.x + c.w - 12, c.y + 68);
      ctx.lineTo(c.x + c.w - 26, h);
      ctx.lineTo(c.x + c.w, h);
      ctx.closePath();
      ctx.fill();
    }

    // Rising cold mist inside crevasses
    for (const m of this.mist) {
      const grad = ctx.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r);
      grad.addColorStop(0, `rgba(170, 238, 255, ${m.alpha})`);
      grad.addColorStop(1, "rgba(170, 238, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderFloorShelves(ctx, h) {
    for (const s of this.floorShelves) {
      // Deep glacier base
      const body = ctx.createLinearGradient(s.x, s.y, s.x, h);
      body.addColorStop(0, "#1f6a91");
      body.addColorStop(0.4, "#134566");
      body.addColorStop(1, "#0b283f");
      ctx.fillStyle = body;
      ctx.fillRect(s.x, s.y, s.w, h - s.y);

      // Snow top rim
      ctx.fillStyle = "#dff6ff";
      ctx.fillRect(s.x, s.y, s.w, 12);

      // Soft ice lip highlight
      ctx.fillStyle = "rgba(110, 224, 245, 0.45)";
      ctx.fillRect(s.x, s.y + 12, s.w, 6);
    }
  }

  _renderPlatforms(ctx) {
    for (const p of this.platforms) {
      // Faceted crystalline underside
      const under = ctx.createLinearGradient(p.x, p.y + p.h, p.x, p.y + p.h + p.depth);
      under.addColorStop(0, "rgba(92, 200, 235, 0.85)");
      under.addColorStop(0.5, "rgba(38, 122, 168, 0.8)");
      under.addColorStop(1, "rgba(14, 52, 82, 0.15)");

      ctx.fillStyle = under;
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y + p.h);
      ctx.lineTo(p.x + p.w * 0.25, p.y + p.h + p.depth * 0.78);
      ctx.lineTo(p.x + p.w * 0.42, p.y + p.h + p.depth * 0.42);
      ctx.lineTo(p.x + p.w * 0.62, p.y + p.h + p.depth);
      ctx.lineTo(p.x + p.w * 0.82, p.y + p.h + p.depth * 0.55);
      ctx.lineTo(p.x + p.w - 12, p.y + p.h);
      ctx.closePath();
      ctx.fill();

      // Main ice slab
      const slab = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      slab.addColorStop(0, "#5bc8e8");
      slab.addColorStop(1, "#1e6e99");
      ctx.fillStyle = slab;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();

      // Crisp snow cap
      ctx.fillStyle = "#eafaff";
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 10, [8, 8, 3, 3]);
      ctx.fill();

      // Top rim specular highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x + 14, p.y + 18);
      ctx.lineTo(p.x + p.w - 18, p.y + 18);
      ctx.stroke();
    }
  }

  _renderMirror(ctx) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(120, 232, 255, 0.28)";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(this.mirror.x1, this.mirror.y1);
    ctx.lineTo(this.mirror.x2, this.mirror.y2);
    ctx.stroke();

    ctx.strokeStyle = "#c9f6ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(this.mirror.x1, this.mirror.y1);
    ctx.lineTo(this.mirror.x2, this.mirror.y2);
    ctx.stroke();
    ctx.restore();
  }

  _renderPlayer(ctx) {
    const { x, y, radius } = this.player;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 2.4);
    glow.addColorStop(0, "rgba(125, 240, 255, 0.9)");
    glow.addColorStop(0.5, "rgba(92, 225, 230, 0.3)");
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
  }

  _renderSnow(ctx) {
    for (const p of this.snow) {
      ctx.fillStyle = `rgba(232, 248, 255, ${p.alpha})`;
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

      this._strokeBeam(ctx, ox, oy, hx, hy, "#5ce1e6");

      const mx = this.mirror.x2 - this.mirror.x1;
      const my = this.mirror.y2 - this.mirror.y1;
      const mLen = Math.hypot(mx, my);
      let nx = -my / mLen;
      let ny = mx / mLen;
      if (dirX * nx + dirY * ny > 0) {
        nx = -nx;
        ny = -ny;
      }

      const dot = dirX * nx + dirY * ny;
      const rx = dirX - 2 * dot * nx;
      const ry = dirY - 2 * dot * ny;

      this._strokeBeam(ctx, hx, hy, hx + rx * 900, hy + ry * 900, "#9be8ff");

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
