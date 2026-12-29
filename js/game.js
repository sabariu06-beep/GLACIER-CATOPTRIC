/**
 * Glacier Catoptric - Glacier Environment, Platformer & Parabolic Reflectors
 * Features:
 *  - Arctic sky, sun/moon glow, aurora, layered mountains, glacier spires
 *  - Ice platforms, floor shelves, crevasses with rising mist, animated snowfall
 *  - Player movement, gravity, jumping (coyote time + jump buffer), collisions
 *  - Adjustable parabolic catoptric reflectors that focus & redirect sunlight
 *    via Q/E tilt controls, Tab/1-3 selection, or direct mouse/touch drag
 */

class GlacierScene {
  constructor(sfx = null) {
    this.time = 0;
    this.level = 1;
    this.sfx = sfx;

    // Physics constants
    this.gravity = 1550;
    this.maxFallSpeed = 980;
    this.moveAccel = 1850;
    this.airAccel = 1250;
    this.maxSpeedX = 330;
    this.groundFriction = 6.2;
    this.airDrag = 1.6;
    this.jumpSpeed = 620;
    this.coyoteDuration = 0.12;
    this.jumpBufferDuration = 0.12;

    this.spawn = { x: 145, y: 560 };

    this.player = {
      x: this.spawn.x,
      y: this.spawn.y,
      vx: 0,
      vy: 0,
      radius: 22,
      grounded: false,
      facing: 1,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      scaleX: 1,
      scaleY: 1,
    };

    // Incoming sunlight direction (unit vector pointing down-left from the upper right)
    const sdx = -0.36;
    const sdy = 0.933;
    const slen = Math.hypot(sdx, sdy);
    this.sunDir = { x: sdx / slen, y: sdy / slen };
    this.sunPos = { x: 1020, y: 112 };

    // Adjustable parabolic catoptric reflectors
    // angle = facing normal angle in radians (0 = right, -PI/2 = up, PI = left)
    this.reflectors = [
      {
        id: 1,
        x: 235,
        y: 440,
        halfAperture: 54,
        focalLength: 62,
        angle: -Math.PI * 0.42, // Tilted upward-right
        minAngle: -Math.PI * 0.88,
        maxAngle: -Math.PI * 0.08,
      },
      {
        id: 2,
        x: 590,
        y: 390,
        halfAperture: 58,
        focalLength: 68,
        angle: -Math.PI * 0.62, // Tilted upward-left
        minAngle: -Math.PI * 0.92,
        maxAngle: -Math.PI * 0.1,
      },
      {
        id: 3,
        x: 995,
        y: 360,
        halfAperture: 54,
        focalLength: 62,
        angle: -Math.PI * 0.72, // Tilted left-upward
        minAngle: -Math.PI * 0.92,
        maxAngle: -Math.PI * 0.12,
      },
      {
        id: 4,
        x: 660,
        y: 610,
        halfAperture: 46,
        focalLength: 54,
        angle: -Math.PI * 0.5, // Straight up
        minAngle: -Math.PI * 0.9,
        maxAngle: -Math.PI * 0.1,
      },
    ];

    this.selectedReflector = 0;
    this.tiltSpeed = 1.45; // rad/s
    this.draggingReflector = -1;

    // Dual solar receivers: BOTH must be activated to complete each level
    this.receivers = [
      {
        label: "A",
        x: 712,
        y: 522,
        radius: 25,
        charge: 0,
        chargeRate: 0.44,
        decayRate: 0.14,
        hitRays: 0,
        activated: false,
      },
      {
        label: "B",
        x: 1170,
        y: 540,
        radius: 25,
        charge: 0,
        chargeRate: 0.44,
        decayRate: 0.14,
        hitRays: 0,
        activated: false,
      },
    ];
    this.completeDelay = 0;

    this.snow = [];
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

    // Extra split-lane skyway platforms used in Level 2 & 3
    this.level2ExtraPlatforms = [
      { x: 255, y: 315, w: 185, h: 26, depth: 36 },
      { x: 660, y: 270, w: 200, h: 26, depth: 36 },
    ];

    // Moving snow cornices with animated sinusoidal patrol patterns
    this.movingCornices = [
      {
        baseX: 350,
        baseY: 540,
        x: 350,
        y: 540,
        dx: 0,
        dy: 0,
        w: 118,
        h: 22,
        rangeX: 68,
        rangeY: 0,
        speed: 1.2,
        phase: 0,
      },
      {
        baseX: 845,
        baseY: 485,
        x: 845,
        y: 485,
        dx: 0,
        dy: 0,
        w: 110,
        h: 22,
        rangeX: 0,
        rangeY: 54,
        speed: 1.35,
        phase: 1.4,
      },
    ];

    // Temporary timed ice pathways (cycle: solid -> flashing warning -> vanished)
    this.timedPathways = [
      { x: 405, y: 472, w: 112, h: 20, period: 5.5, phase: 0.0, active: true, warning: false },
      { x: 742, y: 382, w: 118, h: 20, period: 6.0, phase: 2.2, active: true, warning: false },
    ];

    // Timed frost geyser obstacles rising from the crevasses
    this.timedObstacles = [
      { x: 388, y: 470, w: 34, h: 170, period: 4.4, phase: 0.0, active: false, telegraph: false },
      { x: 912, y: 465, w: 34, h: 175, period: 4.8, phase: 2.0, active: false, telegraph: false },
    ];

    this.floorShelves = [
      { x: 0, w: 260, y: 630 },
      { x: 550, w: 220, y: 636 },
      { x: 1070, w: 210, y: 622 },
    ];

    // Wide crevasses (> max jump reach ~264px) requiring polarity-block ice bridges
    this.crevasses = [
      { x: 260, w: 290, y: 630 },
      { x: 770, w: 300, y: 628 },
    ];

    // Polarity blocks: positioned so the player must drag them toward crevasse edges
    this.polarityBlocks = [
      { x: 42, y: 582, w: 48, h: 48, polarity: "+" },
      { x: 690, y: 588, w: 48, h: 48, polarity: "-" },
      { x: 920, y: 337, w: 48, h: 48, polarity: "+" },
      { x: 1185, y: 574, w: 48, h: 48, polarity: "-" },
    ];
    this.selectedBlock = -1;
    this.draggingBlock = -1;
    this.dragOffset = { x: 0, y: 0 };
    this.dragOrigin = { x: 0, y: 0 };
    this.dragValid = true;

    // Auto-generated glowing ice bridges connecting opposite polarity blocks
    this.bridges = [];
    this.maxBridgeDist = 380;
  }

  init(engine) {
    this.reset(engine);
  }

  reset(engine) {
    this.time = 0;
    this.loadLevel(this.level, engine);
  }

  loadLevel(levelNum, engine) {
    this.level = Math.max(1, Math.min(5, levelNum));
    this.selectedReflector = 0;
    this.selectedBlock = -1;
    this.draggingBlock = -1;
    this.draggingReflector = -1;
    this.bridges = [];

    if (this.level === 1) {
      this.spawn = { x: 145, y: 560 };
      this.receivers[0].x = 712;
      this.receivers[0].y = 522;
      this.receivers[1].x = 1170;
      this.receivers[1].y = 540;
      this.reflectors[0].angle = -Math.PI * 0.42;
      this.reflectors[1].angle = -Math.PI * 0.62;
      this.reflectors[2].angle = -Math.PI * 0.72;
      this.reflectors[3].angle = -Math.PI * 0.5;
      this.polarityBlocks = [
        { x: 42, y: 582, w: 48, h: 48, polarity: "+" },
        { x: 690, y: 588, w: 48, h: 48, polarity: "-" },
        { x: 920, y: 337, w: 48, h: 48, polarity: "+" },
        { x: 1185, y: 574, w: 48, h: 48, polarity: "-" },
      ];
    } else if (this.level === 2) {
      // Level 2: Split-lane puzzle with skyway & crevasse polarity bridges
      this.spawn = { x: 95, y: 560 };
      this.receivers[0].x = 395;
      this.receivers[0].y = 320;
      this.receivers[1].x = 1170;
      this.receivers[1].y = 540;
      this.reflectors[0].angle = -Math.PI * 0.75;
      this.reflectors[1].angle = -Math.PI * 0.35;
      this.reflectors[2].angle = -Math.PI * 0.8;
      this.reflectors[3].angle = -Math.PI * 0.55;
      this.polarityBlocks = [
        { x: 32, y: 582, w: 48, h: 48, polarity: "+" },
        { x: 615, y: 588, w: 48, h: 48, polarity: "-" },
        { x: 705, y: 588, w: 48, h: 48, polarity: "+" },
        { x: 1215, y: 574, w: 48, h: 48, polarity: "-" },
      ];
    } else if (this.level === 3) {
      // Level 3: Advanced multi-objective citadel combining all mechanics
      this.spawn = { x: 70, y: 560 };
      this.receivers[0].x = 760;
      this.receivers[0].y = 228;
      this.receivers[1].x = 1170;
      this.receivers[1].y = 540;
      this.reflectors[0].angle = -Math.PI * 0.82;
      this.reflectors[1].angle = -Math.PI * 0.25;
      this.reflectors[2].angle = -Math.PI * 0.85;
      this.reflectors[3].angle = -Math.PI * 0.22;
      this.polarityBlocks = [
        { x: 24, y: 582, w: 48, h: 48, polarity: "+" },
        { x: 565, y: 588, w: 48, h: 48, polarity: "-" },
        { x: 710, y: 588, w: 48, h: 48, polarity: "+" },
        { x: 1220, y: 574, w: 48, h: 48, polarity: "-" },
      ];
    } else if (this.level === 4) {
      // Level 4: Final grand infield challenge combining every mechanic
      this.spawn = { x: 64, y: 560 };
      this.receivers[0].x = 345;
      this.receivers[0].y = 262;
      this.receivers[1].x = 1188;
      this.receivers[1].y = 330;
      this.reflectors[0].angle = -Math.PI * 0.86;
      this.reflectors[1].angle = -Math.PI * 0.18;
      this.reflectors[2].angle = -Math.PI * 0.88;
      this.reflectors[3].angle = -Math.PI * 0.16;
      this.polarityBlocks = [
        { x: 22, y: 582, w: 48, h: 48, polarity: "+" },
        { x: 290, y: 267, w: 48, h: 48, polarity: "-" },
        { x: 565, y: 588, w: 48, h: 48, polarity: "-" },
        { x: 710, y: 588, w: 48, h: 48, polarity: "+" },
        { x: 890, y: 337, w: 48, h: 48, polarity: "+" },
        { x: 1212, y: 574, w: 48, h: 48, polarity: "-" },
      ];
    } else {
      // Level 5: Apex Sanctum — final release master puzzle
      this.spawn = { x: 58, y: 560 };
      this.receivers[0].x = 760;
      this.receivers[0].y = 228;
      this.receivers[1].x = 1188;
      this.receivers[1].y = 330;
      this.reflectors[0].angle = -Math.PI * 0.88;
      this.reflectors[1].angle = -Math.PI * 0.15;
      this.reflectors[2].angle = -Math.PI * 0.9;
      this.reflectors[3].angle = -Math.PI * 0.14;
      this.polarityBlocks = [
        { x: 20, y: 582, w: 48, h: 48, polarity: "+" },
        { x: 290, y: 267, w: 48, h: 48, polarity: "-" },
        { x: 565, y: 588, w: 48, h: 48, polarity: "-" },
        { x: 710, y: 588, w: 48, h: 48, polarity: "+" },
        { x: 890, y: 337, w: 48, h: 48, polarity: "+" },
        { x: 1212, y: 574, w: 48, h: 48, polarity: "-" },
      ];
    }

    this._respawnPlayer();

    for (const rec of this.receivers) {
      rec.charge = 0;
      rec.hitRays = 0;
      rec.activated = false;
    }
    this.completeDelay = 0;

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

  _respawnPlayer() {
    this.player.x = this.spawn.x;
    this.player.y = this.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.grounded = false;
    this.player.coyoteTimer = 0;
    this.player.jumpBufferTimer = 0;
    this.player.scaleX = 1;
    this.player.scaleY = 1;
  }

  onKeyDown(code, engine) {
    if (engine.state !== "playing") return;

    if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
      this.player.jumpBufferTimer = this.jumpBufferDuration;
    } else if (code === "Tab") {
      this.selectedReflector = (this.selectedReflector + 1) % this.reflectors.length;
    } else if (code === "KeyB") {
      this.selectedBlock = (this.selectedBlock + 1) % this.polarityBlocks.length;
    } else if (code === "Digit1") {
      this.selectedReflector = 0;
    } else if (code === "Digit2" && this.reflectors.length > 1) {
      this.selectedReflector = 1;
    } else if (code === "Digit3" && this.reflectors.length > 2) {
      this.selectedReflector = 2;
    } else if (code === "Digit4" && this.reflectors.length > 3) {
      this.selectedReflector = 3;
    }
  }

  updateAmbient(dt, engine) {
    this.time += dt;
    const w = engine.virtualWidth;
    const h = engine.virtualHeight;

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
    this._updateMovingCornices();
    this._updateTimedElements();
    this._updateBlockInteraction(engine);
    this._updateBridges();
    this._updateReflectors(dt, engine);
    this._updateReceiver(dt, engine);
    this._updatePlayer(dt, engine);
  }

  _updateTimedElements() {
    // Temporary pathways: 55% solid, 18% warning flash, 27% gone
    for (const tp of this.timedPathways) {
      const cycle = ((this.time + tp.phase) % tp.period) / tp.period;
      tp.active = cycle < 0.73;
      tp.warning = cycle >= 0.55 && cycle < 0.73;
      tp.progress = cycle < 0.73 ? 1 - cycle / 0.73 : 0;
    }

    // Timed frost geysers: 62% dormant, 14% telegraph, 24% active burst
    for (const ob of this.timedObstacles) {
      const cycle = ((this.time + ob.phase) % ob.period) / ob.period;
      ob.telegraph = cycle >= 0.62 && cycle < 0.76;
      ob.active = cycle >= 0.76;

      // Knock player upward/back if colliding with an active frost geyser
      if (ob.active) {
        const p = this.player;
        if (
          p.x + p.radius * 0.7 > ob.x &&
          p.x - p.radius * 0.7 < ob.x + ob.w &&
          p.y + p.radius * 0.7 > ob.y &&
          p.y - p.radius * 0.7 < ob.y + ob.h
        ) {
          p.vy = -490;
          p.vx = p.x < ob.x + ob.w * 0.5 ? -210 : 210;
          p.grounded = false;
        }
      }
    }
  }

  _updateMovingCornices() {
    for (const c of this.movingCornices) {
      const prevX = c.x;
      const prevY = c.y;
      c.x = c.baseX + Math.sin(this.time * c.speed + c.phase) * c.rangeX;
      c.y = c.baseY + Math.sin(this.time * c.speed + c.phase) * c.rangeY;
      c.dx = c.x - prevX;
      c.dy = c.y - prevY;
    }
  }

  _updateBridges() {
    const bridges = [];
    const blocks = this.polarityBlocks;

    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i];
        const b = blocks[j];
        const ax = a.x + a.w * 0.5;
        const ay = a.y + a.h * 0.5;
        const bx = b.x + b.w * 0.5;
        const by = b.y + b.h * 0.5;
        const dist = Math.hypot(bx - ax, by - ay);

        if (dist <= this.maxBridgeDist) {
          const stable = a.polarity !== b.polarity;
          // Order left-to-right for easy walkable surface math
          if (ax <= bx) {
            bridges.push({
              x1: ax,
              y1: ay - 6,
              x2: bx,
              y2: by - 6,
              fromPos: a.polarity === "+",
              stable,
            });
          } else {
            bridges.push({
              x1: bx,
              y1: by - 6,
              x2: ax,
              y2: ay - 6,
              fromPos: b.polarity === "+",
              stable,
            });
          }
        }
      }
    }

    this.bridges = bridges;
  }

  _updateBlockInteraction(engine) {
    const input = engine.input;
    const px = input.pointer.x;
    const py = input.pointer.y;

    if (input.pointer.down) {
      // Begin dragging a polarity block if clicked directly on one
      if (this.draggingBlock === -1 && this.draggingReflector === -1) {
        for (let i = this.polarityBlocks.length - 1; i >= 0; i--) {
          const b = this.polarityBlocks[i];
          if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
            this.selectedBlock = i;
            this.draggingBlock = i;
            this.dragOffset.x = px - b.x;
            this.dragOffset.y = py - b.y;
            this.dragOrigin.x = b.x;
            this.dragOrigin.y = b.y;
            this.dragValid = true;
            break;
          }
        }
      }

      // Move the dragged block with bounds clamping and collision check
      if (this.draggingBlock !== -1) {
        const b = this.polarityBlocks[this.draggingBlock];
        b.x = Math.max(8, Math.min(engine.virtualWidth - b.w - 8, px - this.dragOffset.x));
        b.y = Math.max(8, Math.min(engine.virtualHeight - b.h - 8, py - this.dragOffset.y));
        this.dragValid = this._isBlockPlacementValid(this.draggingBlock);
      }
    } else if (this.draggingBlock !== -1) {
      const b = this.polarityBlocks[this.draggingBlock];
      if (!this.dragValid) {
        // Revert to last valid position if overlapping
        b.x = this.dragOrigin.x;
        b.y = this.dragOrigin.y;
      } else {
        // Gently snap down onto a nearby platform/shelf surface if within 36px
        const snapY = this._findSnapSurfaceY(b);
        if (snapY !== null) {
          b.y = snapY - b.h;
          if (!this._isBlockPlacementValid(this.draggingBlock)) {
            b.x = this.dragOrigin.x;
            b.y = this.dragOrigin.y;
          }
        }
      }
      this.draggingBlock = -1;
      this.dragValid = true;
    }
  }

  _isBlockPlacementValid(index) {
    const b = this.polarityBlocks[index];

    // Check overlap with other polarity blocks
    for (let i = 0; i < this.polarityBlocks.length; i++) {
      if (i === index) continue;
      const o = this.polarityBlocks[i];
      if (
        b.x < o.x + o.w &&
        b.x + b.w > o.x &&
        b.y < o.y + o.h &&
        b.y + b.h > o.y
      ) {
        return false;
      }
    }

    // Avoid overlapping any solar receiver core
    for (const rec of this.receivers) {
      const nearX = Math.max(b.x, Math.min(rec.x, b.x + b.w));
      const nearY = Math.max(b.y, Math.min(rec.y, b.y + b.h));
      if (Math.hypot(rec.x - nearX, rec.y - nearY) < rec.radius + 4) {
        return false;
      }
    }

    return true;
  }

  _findSnapSurfaceY(b) {
    const bottom = b.y + b.h;
    const surfaces = [...this.platforms, ...this.floorShelves];
    let bestY = null;
    let bestDist = 36;

    for (const s of surfaces) {
      const overlapX = b.x + b.w * 0.7 > s.x && b.x + b.w * 0.3 < s.x + s.w;
      const dist = s.y - bottom;
      if (overlapX && dist >= -6 && dist <= bestDist) {
        bestDist = dist;
        bestY = s.y;
      }
    }
    return bestY;
  }

  _getRequiredStableBridges() {
    if (this.level >= 4) return 3;
    if (this.level === 3) return 2;
    if (this.level === 2) return 1;
    return 0;
  }

  _updateReceiver(dt, engine) {
    const hitCounts = this._countReceiverHits();
    let allActivated = true;

    for (let i = 0; i < this.receivers.length; i++) {
      const rec = this.receivers[i];
      rec.hitRays = hitCounts[i];

      if (!rec.activated) {
        if (rec.hitRays > 0) {
          const gain = Math.min(2.2, 0.75 + rec.hitRays * 0.35) * rec.chargeRate * dt;
          rec.charge = Math.min(1, rec.charge + gain);
          if (rec.charge >= 1) {
            rec.activated = true;
            if (this.sfx) this.sfx.activate();
          }
        } else {
          rec.charge = Math.max(0, rec.charge - rec.decayRate * dt);
        }
      }

      if (!rec.activated) allActivated = false;
    }

    const stableBridges = this.bridges.filter((b) => b.stable).length;
    const bridgesReady = stableBridges >= this._getRequiredStableBridges();

    if (allActivated && bridgesReady) {
      if (this.completeDelay <= 0) {
        this.completeDelay = 0.65;
      } else {
        this.completeDelay -= dt;
        if (this.completeDelay <= 0) {
          if (this.sfx) this.sfx.victory();
          engine.setState(this.level >= 5 ? "victory" : "levelComplete");
        }
      }
    } else {
      this.completeDelay = 0;
    }
  }

  _countReceiverHits() {
    const hits = this.receivers.map(() => 0);
    const inX = this.sunDir.x;
    const inY = this.sunDir.y;

    for (const r of this.reflectors) {
      const cos = Math.cos(r.angle);
      const sin = Math.sin(r.angle);
      const tx = -sin;
      const ty = cos;
      const sampleCount = 5;

      for (let i = 0; i < sampleCount; i++) {
        const frac = (i / (sampleCount - 1)) * 2 - 1;
        const u = frac * (r.halfAperture * 0.88);
        const depth = (u * u) / (4 * r.focalLength);
        const hx = r.x + cos * depth + tx * u;
        const hy = r.y + sin * depth + ty * u;

        const nlx = 1;
        const nly = -u / (2 * r.focalLength);
        const nLen = Math.hypot(nlx, nly);
        const nx = cos * (nlx / nLen) + tx * (nly / nLen);
        const ny = sin * (nlx / nLen) + ty * (nly / nLen);

        const dot = inX * nx + inY * ny;
        if (dot >= 0) continue;

        const rx = inX - 2 * dot * nx;
        const ry = inY - 2 * dot * ny;
        const hit = this._traceReflectedRay(hx, hy, rx, ry, 900, this.reflectors.indexOf(r));
        if (hit.type === "receiver" && hit.receiverIndex >= 0) {
          hits[hit.receiverIndex] += 1;
        } else if (hit.type === "reflector" && hit.reflectorIndex >= 0) {
          // Chained master reflector bounce (2nd hop)
          const target = this.reflectors[hit.reflectorIndex];
          const bnx = Math.cos(target.angle);
          const bny = Math.sin(target.angle);
          const bdot = rx * bnx + ry * bny;
          if (bdot < 0) {
            const brx = rx - 2 * bdot * bnx;
            const bry = ry - 2 * bdot * bny;
            const bHit = this._traceReflectedRay(hit.hx, hit.hy, brx, bry, 900, hit.reflectorIndex);
            if (bHit.type === "receiver" && bHit.receiverIndex >= 0) {
              hits[bHit.receiverIndex] += 1;
            }
          }
        }
      }
    }
    return hits;
  }

  _traceReflectedRay(ox, oy, dx, dy, maxDist, skipReflectorIndex = -1) {
    let bestT = maxDist;
    let bestType = "none";
    let receiverIndex = -1;
    let reflectorIndex = -1;

    // 1. Check all solar receiver circles
    for (let i = 0; i < this.receivers.length; i++) {
      const rec = this.receivers[i];
      const recT = this._rayCircleHit(
        ox,
        oy,
        dx,
        dy,
        rec.x,
        rec.y,
        rec.radius + 2
      );
      if (recT !== null && recT >= 0 && recT < bestT) {
        bestT = recT;
        bestType = "receiver";
        receiverIndex = i;
        reflectorIndex = -1;
      }
    }

    // 2. Check other reflectors for chained master-reflector bounces
    for (let i = 0; i < this.reflectors.length; i++) {
      if (i === skipReflectorIndex) continue;
      const r = this.reflectors[i];
      const tx = -Math.sin(r.angle);
      const ty = Math.cos(r.angle);
      const x1 = r.x - tx * r.halfAperture;
      const y1 = r.y - ty * r.halfAperture;
      const x2 = r.x + tx * r.halfAperture;
      const y2 = r.y + ty * r.halfAperture;
      const t = this._raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2);
      if (t !== null && t > 8 && t < bestT) {
        bestT = t;
        bestType = "reflector";
        reflectorIndex = i;
        receiverIndex = -1;
      }
    }

    // 3. Check elevated ice platforms
    for (const p of this._getActivePlatforms()) {
      const t = this._rayAABBHit(ox, oy, dx, dy, p.x, p.y, p.w, p.h);
      if (t !== null && t > 2 && t < bestT) {
        bestT = t;
        bestType = "obstacle";
        receiverIndex = -1;
        reflectorIndex = -1;
      }
    }

    // 4. Check polarity blocks (movable light blockers)
    for (const b of this.polarityBlocks) {
      const t = this._rayAABBHit(ox, oy, dx, dy, b.x, b.y, b.w, b.h);
      if (t !== null && t > 2 && t < bestT) {
        bestT = t;
        bestType = "obstacle";
        receiverIndex = -1;
        reflectorIndex = -1;
      }
    }

    return {
      t: bestT,
      type: bestType,
      receiverIndex,
      reflectorIndex,
      hx: ox + dx * bestT,
      hy: oy + dy * bestT,
    };
  }

  _raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;
    const qx = x1 - ox;
    const qy = y1 - oy;
    const t = (qx * sy - qy * sx) / denom;
    const u = (qx * dy - qy * dx) / denom;
    if (t >= 0 && u >= 0 && u <= 1) return t;
    return null;
  }

  _rayAABBHit(ox, oy, dx, dy, x, y, w, h) {
    const invX = Math.abs(dx) > 1e-8 ? 1 / dx : Infinity;
    const invY = Math.abs(dy) > 1e-8 ? 1 / dy : Infinity;

    const tx1 = (x - ox) * invX;
    const tx2 = (x + w - ox) * invX;
    const tminX = Math.min(tx1, tx2);
    const tmaxX = Math.max(tx1, tx2);

    const ty1 = (y - oy) * invY;
    const ty2 = (y + h - oy) * invY;
    const tminY = Math.min(ty1, ty2);
    const tmaxY = Math.max(ty1, ty2);

    const tEnter = Math.max(tminX, tminY);
    const tExit = Math.min(tmaxX, tmaxY);

    if (tExit < 0 || tEnter > tExit) return null;
    return tEnter >= 0 ? tEnter : tExit;
  }

  _rayCircleHit(ox, oy, dx, dy, cx, cy, radius) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - radius * radius;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) * 0.5;
    if (t1 >= 0) return t1;
    const t2 = (-b + sqrtDisc) * 0.5;
    return t2 >= 0 ? t2 : null;
  }

  _updateReflectors(dt, engine) {
    const input = engine.input;
    const active = this.reflectors[this.selectedReflector];

    // Keyboard tilt controls (Q / [ tilt left, E / ] tilt right)
    if (active) {
      if (input.isDown("KeyQ", "BracketLeft")) {
        active.angle -= this.tiltSpeed * dt;
      }
      if (input.isDown("KeyE", "BracketRight")) {
        active.angle += this.tiltSpeed * dt;
      }
      active.angle = Math.max(active.minAngle, Math.min(active.maxAngle, active.angle));
    }

    // Pointer select & direct drag-to-tilt (skip if currently dragging a block)
    if (input.pointer.down && this.draggingBlock === -1) {
      if (this.draggingReflector === -1) {
        let bestIdx = -1;
        let bestDist = 76;
        for (let i = 0; i < this.reflectors.length; i++) {
          const r = this.reflectors[i];
          const d = Math.hypot(input.pointer.x - r.x, input.pointer.y - r.y);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (bestIdx !== -1) {
          this.selectedReflector = bestIdx;
          this.draggingReflector = bestIdx;
        }
      }

      if (this.draggingReflector !== -1) {
        const r = this.reflectors[this.draggingReflector];
        const aimAngle = Math.atan2(input.pointer.y - r.y, input.pointer.x - r.x);
        if (aimAngle < 0) {
          r.angle = Math.max(r.minAngle, Math.min(r.maxAngle, aimAngle));
        }
      }
    } else {
      this.draggingReflector = -1;
    }
  }

  _updatePlayer(dt, engine) {
    const p = this.player;
    const input = engine.input;

    let moveDir = 0;
    if (input.isDown("KeyA", "ArrowLeft")) moveDir -= 1;
    if (input.isDown("KeyD", "ArrowRight")) moveDir += 1;

    if (moveDir !== 0) {
      p.facing = moveDir;
      const accel = p.grounded ? this.moveAccel : this.airAccel;
      p.vx += moveDir * accel * dt;
      p.vx = Math.max(-this.maxSpeedX, Math.min(this.maxSpeedX, p.vx));
    } else {
      const drag = p.grounded ? this.groundFriction : this.airDrag;
      p.vx *= Math.max(0, 1 - drag * dt);
      if (Math.abs(p.vx) < 4) p.vx = 0;
    }

    if (p.grounded) {
      p.coyoteTimer = this.coyoteDuration;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -this.jumpSpeed;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.scaleX = 0.84;
      p.scaleY = 1.2;
      if (this.sfx) this.sfx.jump();
    }

    const holdingJump = input.isDown("Space", "KeyW", "ArrowUp");
    if (!holdingJump && p.vy < -180) {
      p.vy *= 0.92;
    }

    p.vy = Math.min(this.maxFallSpeed, p.vy + this.gravity * dt);

    p.x += p.vx * dt;
    const minX = p.radius;
    const maxX = engine.virtualWidth - p.radius;
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }

    const prevBottom = p.y + p.radius;
    const wasGrounded = p.grounded;
    p.y += p.vy * dt;
    const nextBottom = p.y + p.radius;
    p.grounded = false;

    if (p.vy >= 0) {
      const surfaces = this._getSolidSurfaces();
      for (const s of surfaces) {
        const withinX = p.x + p.radius * 0.65 > s.x && p.x - p.radius * 0.65 < s.x + s.w;
        if (withinX && prevBottom <= s.y + 8 && nextBottom >= s.y) {
          p.y = s.y - p.radius;
          p.vy = 0;
          p.grounded = true;
          // Carry player along if standing on a moving snow cornice
          if (s.dx || s.dy) {
            p.x += s.dx;
            p.y += s.dy;
          }
          if (!wasGrounded) {
            p.scaleX = 1.22;
            p.scaleY = 0.8;
          }
          break;
        }
      }

      // Also check ice bridges generated between polarity blocks
      if (!p.grounded) {
        for (const br of this.bridges) {
          const spanX = br.x2 - br.x1;
          if (spanX < 10) continue;
          if (p.x >= br.x1 && p.x <= br.x2) {
            const t = (p.x - br.x1) / spanX;
            const bridgeY = br.y1 + (br.y2 - br.y1) * t;
            if (prevBottom <= bridgeY + 12 && nextBottom >= bridgeY) {
              if (br.stable) {
                p.y = bridgeY - p.radius;
                p.vy = 0;
                p.grounded = true;
                if (!wasGrounded) {
                  p.scaleX = 1.22;
                  p.scaleY = 0.8;
                }
              } else {
                // Same-polarity unstable arc repels the player
                p.y = bridgeY - p.radius;
                p.vy = -340;
                p.grounded = false;
              }
              break;
            }
          }
        }
      }
    }

    if (p.y < p.radius) {
      p.y = p.radius;
      if (p.vy < 0) p.vy = 0;
    }

    if (p.y - p.radius > engine.virtualHeight + 70) {
      this._respawnPlayer();
    }

    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);
  }

  _getActivePlatforms() {
    const base =
      this.level >= 2
        ? [...this.platforms, ...this.level2ExtraPlatforms]
        : this.platforms;
    const activeTimed = this.timedPathways.filter((tp) => tp.active);
    return [...base, ...this.movingCornices, ...activeTimed];
  }

  _getSolidSurfaces() {
    return [...this._getActivePlatforms(), ...this.floorShelves, ...this.polarityBlocks];
  }

  render(ctx, engine) {
    const w = engine.virtualWidth;
    const h = engine.virtualHeight;

    this._renderSky(ctx, w, h);
    this._renderAurora(ctx, w);
    this._renderMountainRange(ctx, this.farMountains, h, "#163957", "#235378", "#c8ecff", 0.38);
    this._renderMountainRange(ctx, this.midMountains, h, "#102d47", "#1b4568", "#dff5ff", 0.55);
    this._renderGlacierSpires(ctx);
    if (this.level >= 4) {
      this._renderGlacierChamber(ctx, w, h);
    }
    this._renderCrevasses(ctx, h);
    this._renderFloorShelves(ctx, h);
    this._renderPlatforms(ctx);
    this._renderMovingCornices(ctx);
    this._renderTimedElements(ctx);
    this._renderIceBridges(ctx);
    this._renderPolarityBlocks(ctx);

    this._renderSunlightAndReflectors(ctx);
    this._renderSolarReceiver(ctx);
    this._renderPlayer(ctx, engine);
    this._renderSnow(ctx);
    if (this.level >= 4) {
      this._renderGlacierCoreConduit(ctx);
    }
    this._renderObjectives(ctx);
  }

  _renderSky(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#051120");
    sky.addColorStop(0.38, "#0c2845");
    sky.addColorStop(0.75, "#154063");
    sky.addColorStop(1, "#0b2236");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Arctic sun casting angled rays
    const { x: sx, y: sy } = this.sunPos;
    const halo = ctx.createRadialGradient(sx, sy, 14, sx, sy, 185);
    halo.addColorStop(0, "rgba(255, 245, 200, 0.92)");
    halo.addColorStop(0.28, "rgba(255, 214, 128, 0.36)");
    halo.addColorStop(0.6, "rgba(120, 210, 255, 0.12)");
    halo.addColorStop(1, "rgba(120, 210, 255, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 185, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff6d6";
    ctx.beginPath();
    ctx.arc(sx, sy, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  _renderAurora(ctx, w) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const wave = Math.sin(this.time * 0.45) * 18;
    const grad = ctx.createLinearGradient(0, 40, w, 220);
    grad.addColorStop(0, "rgba(62, 232, 210, 0)");
    grad.addColorStop(0.3, "rgba(72, 232, 215, 0.12)");
    grad.addColorStop(0.6, "rgba(96, 184, 255, 0.1)");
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
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.moveTo(points[0].x, h);
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.lineTo(points[points.length - 1].x, h);
    ctx.closePath();
    ctx.fill();

    for (let i = 1; i < points.length - 1; i += 2) {
      const left = points[i - 1];
      const peak = points[i];
      const right = points[i + 1];

      ctx.fillStyle = lightColor;
      ctx.beginPath();
      ctx.moveTo(peak.x, peak.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(peak.x + (right.x - peak.x) * 0.2, h);
      ctx.lineTo(peak.x - 10, h);
      ctx.closePath();
      ctx.fill();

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

  _renderGlacierChamber(ctx, w, h) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.1);

    ctx.save();

    // Subtle deep chamber vignette tint
    const chamberTint = ctx.createRadialGradient(w * 0.5, h * 0.45, 160, w * 0.5, h * 0.5, 760);
    chamberTint.addColorStop(0, "rgba(18, 72, 112, 0.08)");
    chamberTint.addColorStop(1, "rgba(4, 18, 34, 0.55)");
    ctx.fillStyle = chamberTint;
    ctx.fillRect(0, 0, w, h);

    // Towering frozen cathedral pillars & arch ribs
    ctx.strokeStyle = "rgba(110, 218, 250, 0.24)";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(70, h);
    ctx.quadraticCurveTo(95, 120, w * 0.5, -20);
    ctx.quadraticCurveTo(w - 95, 120, w - 70, h);
    ctx.stroke();

    ctx.strokeStyle = "rgba(215, 248, 255, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(74, h);
    ctx.quadraticCurveTo(100, 126, w * 0.5, -14);
    ctx.quadraticCurveTo(w - 100, 126, w - 74, h);
    ctx.stroke();

    // Hanging ceiling icicles across the vault
    ctx.fillStyle = "rgba(155, 232, 255, 0.55)";
    for (let i = 0; i < 18; i++) {
      const ix = 42 + i * 70;
      const ih = 28 + ((i * 37) % 58);
      const iw = 10 + (i % 3) * 5;
      ctx.beginPath();
      ctx.moveTo(ix - iw, 0);
      ctx.lineTo(ix, ih);
      ctx.lineTo(ix + iw, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing crystal clusters framing the chamber
    const clusters = [
      { x: 145, y: 630, color: "#5ce1e6", scale: 1.05 },
      { x: 640, y: 636, color: "#8a9eff", scale: 0.9 },
      { x: 1140, y: 622, color: "#5cf0d0", scale: 1.1 },
    ];

    for (const c of clusters) {
      const glow = ctx.createRadialGradient(c.x, c.y - 30, 8, c.x, c.y - 30, 110 * c.scale);
      glow.addColorStop(0, `${c.color}55`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(c.x, c.y - 30, 110 * c.scale, 0, Math.PI * 2);
      ctx.fill();

      const shards = [
        { dx: -22, h: 52, w: 14, tilt: -0.25 },
        { dx: 0, h: 82 + pulse * 4, w: 18, tilt: 0 },
        { dx: 24, h: 48, w: 13, tilt: 0.28 },
      ];

      for (const s of shards) {
        ctx.save();
        ctx.translate(c.x + s.dx * c.scale, c.y);
        ctx.rotate(s.tilt);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = 0.72 + pulse * 0.16;
        ctx.beginPath();
        ctx.moveTo(-s.w * c.scale, 0);
        ctx.lineTo(0, -s.h * c.scale);
        ctx.lineTo(s.w * c.scale, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -s.h * c.scale);
        ctx.lineTo(0, -6);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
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

      const glow = ctx.createLinearGradient(c.x, c.y, c.x, h);
      glow.addColorStop(0, "rgba(92, 225, 230, 0.2)");
      glow.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(c.x + 12, c.y, c.w - 24, h - c.y);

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
      const body = ctx.createLinearGradient(s.x, s.y, s.x, h);
      body.addColorStop(0, "#1f6a91");
      body.addColorStop(0.4, "#134566");
      body.addColorStop(1, "#0b283f");
      ctx.fillStyle = body;
      ctx.fillRect(s.x, s.y, s.w, h - s.y);

      ctx.fillStyle = "#dff6ff";
      ctx.fillRect(s.x, s.y, s.w, 12);

      ctx.fillStyle = "rgba(110, 224, 245, 0.45)";
      ctx.fillRect(s.x, s.y + 12, s.w, 6);
    }

    // Subtle dashed anchor hints near crevasse edges to signal bridge placement
    ctx.save();
    ctx.strokeStyle = "rgba(120, 232, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    const hints = [
      { x: 204, y: 582 },
      { x: 558, y: 588 },
      { x: 714, y: 588 },
      { x: 1078, y: 574 },
    ];
    for (const h of hints) {
      ctx.strokeRect(h.x, h.y, 48, 48);
    }
    ctx.restore();
  }

  _renderPlatforms(ctx) {
    const staticPlatforms =
      this.level >= 2
        ? [...this.platforms, ...this.level2ExtraPlatforms]
        : this.platforms;
    for (const p of staticPlatforms) {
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

      const slab = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      slab.addColorStop(0, "#5bc8e8");
      slab.addColorStop(1, "#1e6e99");
      ctx.fillStyle = slab;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();

      ctx.fillStyle = "#eafaff";
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 10, [8, 8, 3, 3]);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x + 14, p.y + 18);
      ctx.lineTo(p.x + p.w - 18, p.y + 18);
      ctx.stroke();
    }

    // Subtle split-lane signifiers in Level 2
    if (this.level === 2) {
      ctx.save();
      ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = "rgba(180, 240, 255, 0.58)";
      ctx.textAlign = "left";
      ctx.fillText("UPPER LANE → SOLAR A", 262, 304);
      ctx.fillText("LOWER LANE → SOLAR B", 560, 624);
      ctx.restore();
    }
  }

  _renderMovingCornices(ctx) {
    for (const c of this.movingCornices) {
      ctx.save();

      // Subtle dashed motion track
      ctx.strokeStyle = "rgba(180, 238, 255, 0.24)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(
        c.baseX - c.rangeX + c.w * 0.5,
        c.baseY - c.rangeY + c.h * 0.5
      );
      ctx.lineTo(
        c.baseX + c.rangeX + c.w * 0.5,
        c.baseY + c.rangeY + c.h * 0.5
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Small icicle teeth hanging beneath the cornice
      ctx.fillStyle = "rgba(130, 224, 248, 0.72)";
      const teeth = 5;
      for (let i = 0; i < teeth; i++) {
        const tx = c.x + 14 + (i * (c.w - 28)) / (teeth - 1);
        const th = 8 + (i % 2) * 8;
        ctx.beginPath();
        ctx.moveTo(tx - 6, c.y + c.h - 2);
        ctx.lineTo(tx, c.y + c.h + th);
        ctx.lineTo(tx + 6, c.y + c.h - 2);
        ctx.closePath();
        ctx.fill();
      }

      // Cornice ice body
      const grad = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
      grad.addColorStop(0, "#7ce2f7");
      grad.addColorStop(1, "#2a7da8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 7);
      ctx.fill();

      // Thick snow overhang cap
      ctx.fillStyle = "#f2fcff";
      ctx.beginPath();
      ctx.roundRect(c.x - 3, c.y - 2, c.w + 6, 9, [7, 7, 3, 3]);
      ctx.fill();

      ctx.restore();
    }
  }

  _renderTimedElements(ctx) {
    // 1. Temporary ice pathways
    for (const tp of this.timedPathways) {
      ctx.save();
      if (!tp.active) {
        // Faint dashed outline while reforming
        ctx.strokeStyle = "rgba(130, 224, 255, 0.25)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(tp.x, tp.y, tp.w, tp.h);
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      const blink = tp.warning ? (Math.sin(this.time * 26) > 0 ? 0.95 : 0.35) : 0.9;
      ctx.globalAlpha = blink;

      const grad = ctx.createLinearGradient(tp.x, tp.y, tp.x, tp.y + tp.h);
      grad.addColorStop(0, tp.warning ? "#ffd49e" : "#8ef0ff");
      grad.addColorStop(1, tp.warning ? "#c76c3a" : "#2d89b8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(tp.x, tp.y, tp.w, tp.h, 6);
      ctx.fill();

      // Remaining lifetime progress bar along top edge
      ctx.fillStyle = tp.warning ? "#ffe6a6" : "#ecfdff";
      ctx.fillRect(tp.x + 4, tp.y + 3, (tp.w - 8) * tp.progress, 4);
      ctx.restore();
    }

    // 2. Timed frost geysers rising from crevasses
    for (const ob of this.timedObstacles) {
      ctx.save();
      const baseY = ob.y + ob.h;
      if (ob.telegraph) {
        const alpha = 0.25 + 0.25 * Math.sin(this.time * 22);
        ctx.fillStyle = `rgba(120, 232, 255, ${alpha})`;
        ctx.fillRect(ob.x + 6, baseY - 26, ob.w - 12, 26);
      } else if (ob.active) {
        const grad = ctx.createLinearGradient(ob.x, baseY, ob.x, ob.y);
        grad.addColorStop(0, "rgba(180, 248, 255, 0.9)");
        grad.addColorStop(0.6, "rgba(92, 215, 255, 0.65)");
        grad.addColorStop(1, "rgba(220, 252, 255, 0.12)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 8);
        ctx.fill();

        // Inner bright frost core
        ctx.fillStyle = "rgba(240, 253, 255, 0.65)";
        ctx.fillRect(ob.x + ob.w * 0.35, ob.y + 10, ob.w * 0.3, ob.h - 10);
      }
      ctx.restore();
    }
  }

  _renderIceBridges(ctx) {
    for (const br of this.bridges) {
      ctx.save();
      ctx.lineCap = "round";

      const mx = (br.x1 + br.x2) * 0.5;
      const my = (br.y1 + br.y2) * 0.5;

      if (!br.stable) {
        // Same-polarity unstable arc: flickering red-magenta dashed line
        const jitter = Math.sin(this.time * 28) * 3;
        ctx.strokeStyle = "rgba(255, 86, 120, 0.25)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(br.x1, br.y1 + 5);
        ctx.lineTo(mx, my + 5 + jitter);
        ctx.lineTo(br.x2, br.y2 + 5);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 118, 148, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(br.x1, br.y1 + 5);
        ctx.lineTo(mx, my + 5 + jitter);
        ctx.lineTo(br.x2, br.y2 + 5);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff9eb3";
        ctx.fillText("UNSTABLE", mx, my - 8);
        ctx.restore();
        continue;
      }

      // Soft outer crystalline glow (stable opposite-polarity bridge)
      ctx.strokeStyle = "rgba(92, 232, 255, 0.25)";
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(br.x1, br.y1 + 6);
      ctx.lineTo(br.x2, br.y2 + 6);
      ctx.stroke();

      // Solid translucent ice deck
      const grad = ctx.createLinearGradient(br.x1, br.y1, br.x2, br.y2);
      if (br.fromPos) {
        grad.addColorStop(0, "rgba(255, 168, 112, 0.85)");
        grad.addColorStop(0.5, "rgba(148, 240, 255, 0.92)");
        grad.addColorStop(1, "rgba(86, 186, 255, 0.85)");
      } else {
        grad.addColorStop(0, "rgba(86, 186, 255, 0.85)");
        grad.addColorStop(0.5, "rgba(148, 240, 255, 0.92)");
        grad.addColorStop(1, "rgba(255, 168, 112, 0.85)");
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(br.x1, br.y1 + 5);
      ctx.lineTo(br.x2, br.y2 + 5);
      ctx.stroke();

      // Crisp bright top walking edge
      ctx.strokeStyle = "rgba(235, 253, 255, 0.95)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(br.x1, br.y1);
      ctx.lineTo(br.x2, br.y2);
      ctx.stroke();

      // Animated energy pulse traveling along the bridge
      const flow = (this.time * 0.6) % 1;
      const t = br.fromPos ? flow : 1 - flow;
      const px = br.x1 + (br.x2 - br.x1) * t;
      const py = br.y1 + (br.y2 - br.y1) * t;
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(px, py + 2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#b8f6ff";
      ctx.fillText("STABLE", mx, my - 8);

      ctx.restore();
    }
  }

  _renderPolarityBlocks(ctx) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.2);

    for (let i = 0; i < this.polarityBlocks.length; i++) {
      const b = this.polarityBlocks[i];
      const isSelected = i === this.selectedBlock;
      const isDragging = i === this.draggingBlock;
      const isPos = b.polarity === "+";
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;

      // Color palette by polarity
      const primary = isPos ? "#ff884d" : "#3fa9ff";
      const bright = isPos ? "#ffd29d" : "#9be8ff";
      const dark = isPos ? "#8f2f16" : "#124278";
      const glowColor = isPos
        ? `rgba(255, 136, 77, ${0.22 + pulse * 0.14})`
        : `rgba(63, 169, 255, ${0.22 + pulse * 0.14})`;

      ctx.save();

      // Valid / invalid placement outline while dragging or selected
      if (isDragging || isSelected) {
        ctx.strokeStyle = isDragging
          ? this.dragValid
            ? "rgba(92, 245, 195, 0.95)"
            : "rgba(255, 95, 95, 0.95)"
          : "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = isDragging ? 2.5 : 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.roundRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 11);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Soft outer polarity aura
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, b.w * 0.95);
      aura.addColorStop(0, glowColor);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, b.w * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Block body gradient
      const body = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      body.addColorStop(0, primary);
      body.addColorStop(1, dark);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();

      // Glowing border
      ctx.strokeStyle = bright;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Subtle inner top gloss
      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      ctx.beginPath();
      ctx.roundRect(b.x + 5, b.y + 4, b.w - 10, 9, 4);
      ctx.fill();

      // Polarity symbol (+ or −)
      ctx.strokeStyle = "#fff9f0";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      const arm = b.w * 0.22;

      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      if (isPos) {
        ctx.moveTo(cx, cy - arm);
        ctx.lineTo(cx, cy + arm);
      }
      ctx.stroke();

      // Connection link dots along the top edge for active stable bridges
      let linkCount = 0;
      for (const br of this.bridges) {
        if (!br.stable) continue;
        if (
          (Math.abs(br.x1 - cx) < 2 && Math.abs(br.y1 + 6 - cy) < 2) ||
          (Math.abs(br.x2 - cx) < 2 && Math.abs(br.y2 + 6 - cy) < 2)
        ) {
          linkCount += 1;
        }
      }
      if (linkCount > 0) {
        const spacing = 9;
        const startX = cx - ((linkCount - 1) * spacing) * 0.5;
        ctx.fillStyle = "#b8f6ff";
        for (let k = 0; k < linkCount; k++) {
          ctx.beginPath();
          ctx.arc(startX + k * spacing, b.y - 5, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  _renderSunlightAndReflectors(ctx) {
    // Draw rays for each parabolic reflector first
    for (let i = 0; i < this.reflectors.length; i++) {
      const r = this.reflectors[i];
      this._renderParabolicRays(ctx, r);
    }

    // Draw reflector dishes & mounts on top of the beams
    for (let i = 0; i < this.reflectors.length; i++) {
      const r = this.reflectors[i];
      const isSelected = i === this.selectedReflector;
      this._renderReflectorDish(ctx, r, isSelected);
    }
  }

  _renderParabolicRays(ctx, r) {
    const cos = Math.cos(r.angle);
    const sin = Math.sin(r.angle);
    // Tangent perpendicular to optical axis
    const tx = -sin;
    const ty = cos;

    const sampleCount = 5;
    const inX = this.sunDir.x;
    const inY = this.sunDir.y;

    ctx.save();
    ctx.lineCap = "round";

    for (let i = 0; i < sampleCount; i++) {
      const frac = sampleCount === 1 ? 0 : (i / (sampleCount - 1)) * 2 - 1;
      const u = frac * (r.halfAperture * 0.88);
      // Parabola local coordinates: x_local = u^2 / (4f), y_local = u
      const depth = (u * u) / (4 * r.focalLength);

      const hx = r.x + cos * depth + tx * u;
      const hy = r.y + sin * depth + ty * u;

      // Incoming sunlight ray from upper sky
      const sx = hx - inX * 520;
      const sy = hy - inY * 520;
      ctx.strokeStyle = "rgba(255, 224, 130, 0.14)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 240, 178, 0.52)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Local parabola inward normal: (1, -u / (2f)) normalized
      const nlx = 1;
      const nly = -u / (2 * r.focalLength);
      const nLen = Math.hypot(nlx, nly);
      const unx = nlx / nLen;
      const uny = nly / nLen;

      // Rotate normal into world space
      let nx = cos * unx + tx * uny;
      let ny = sin * unx + ty * uny;

      // Only reflect sunlight hitting the front concave side
      const dot = inX * nx + inY * ny;
      if (dot >= 0) continue;

      const rx = inX - 2 * dot * nx;
      const ry = inY - 2 * dot * ny;

      const trace = this._traceReflectedRay(hx, hy, rx, ry, 760, this.reflectors.indexOf(r));
      const ex = hx + rx * trace.t;
      const ey = hy + ry * trace.t;

      ctx.strokeStyle = "rgba(110, 232, 255, 0.16)";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 236, 150, 0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Crisp hit glint on the mirror
      ctx.fillStyle = "rgba(255, 252, 224, 0.9)";
      ctx.beginPath();
      ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Impact spark where reflected beam collides with an obstacle, reflector, or receiver
      if (trace.type !== "none") {
        ctx.fillStyle = trace.type === "receiver" ? "#fff6b3" : "#d8f6ff";
        ctx.beginPath();
        ctx.arc(ex, ey, trace.type === "receiver" ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw chained secondary bounce beam when hitting another master reflector
      if (trace.type === "reflector" && trace.reflectorIndex >= 0) {
        const target = this.reflectors[trace.reflectorIndex];
        const bnx = Math.cos(target.angle);
        const bny = Math.sin(target.angle);
        const bdot = rx * bnx + ry * bny;
        if (bdot < 0) {
          const brx = rx - 2 * bdot * bnx;
          const bry = ry - 2 * bdot * bny;
          const bTrace = this._traceReflectedRay(ex, ey, brx, bry, 760, trace.reflectorIndex);
          const bx2 = ex + brx * bTrace.t;
          const by2 = ey + bry * bTrace.t;

          ctx.strokeStyle = "rgba(255, 224, 120, 0.22)";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(bx2, by2);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 248, 196, 0.92)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(bx2, by2);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  _renderReflectorDish(ctx, r, isSelected) {
    // Support pedestal anchored down to the platform
    ctx.save();
    ctx.strokeStyle = "#194f73";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 4);
    ctx.lineTo(r.x, r.y + 25);
    ctx.stroke();

    ctx.fillStyle = "#2b739c";
    ctx.beginPath();
    ctx.roundRect(r.x - 18, r.y + 20, 36, 8, 3);
    ctx.fill();

    // Rotate to dish orientation
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle);

    // Selection halo ring
    if (isSelected) {
      ctx.strokeStyle = "rgba(92, 225, 230, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r.halfAperture + 10, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Build parabola curve points
    const steps = 20;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = ((i / steps) * 2 - 1) * r.halfAperture;
      const x = (u * u) / (4 * r.focalLength);
      pts.push({ x, y: u });
    }

    // Dish dark backing
    ctx.strokeStyle = isSelected ? "#1d6d96" : "#124969";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x - 3, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x - 3, pts[i].y);
    ctx.stroke();

    // Mirror reflective front surface
    ctx.strokeStyle = isSelected ? "#fff4bd" : "#c7f5ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // Focal point indicator
    ctx.fillStyle = isSelected ? "#ffe680" : "rgba(180, 240, 255, 0.65)";
    ctx.beginPath();
    ctx.arc(r.focalLength, 0, isSelected ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();

    // Pivot hub
    ctx.fillStyle = isSelected ? "#5ce1e6" : "#6ea8c9";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Compact badge showing dish number & tilt angle
    const deg = Math.round((r.angle * 180) / Math.PI);
    ctx.save();
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = isSelected ? "rgba(6, 22, 36, 0.88)" : "rgba(6, 22, 36, 0.6)";
    ctx.beginPath();
    ctx.roundRect(r.x - 34, r.y + 32, 68, 20, 6);
    ctx.fill();
    ctx.fillStyle = isSelected ? "#fff1b8" : "#bfeaff";
    ctx.fillText(`#${r.id} ${deg}°`, r.x, r.y + 46);
    ctx.restore();
  }

  _renderSolarReceiver(ctx) {
    for (const rec of this.receivers) {
      const active = rec.charge > 0.01;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * (rec.activated ? 10 : 4));

      // Pedestal
      ctx.save();
      ctx.fillStyle = "#164463";
      ctx.fillRect(rec.x - 10, rec.y + 14, 20, 22);
      ctx.fillStyle = "#2b739c";
      ctx.beginPath();
      ctx.roundRect(rec.x - 24, rec.y + 30, 48, 8, 3);
      ctx.fill();

      // Outer ambient glow
      const glowR = rec.radius * (rec.activated ? 2.8 + pulse * 0.4 : 1.7 + rec.charge * 1.0);
      const glow = ctx.createRadialGradient(rec.x, rec.y, 4, rec.x, rec.y, glowR);
      if (rec.activated || rec.hitRays > 0) {
        glow.addColorStop(0, `rgba(255, 240, 150, ${0.45 + rec.charge * 0.45})`);
        glow.addColorStop(0.5, `rgba(255, 196, 84, ${0.22 + rec.charge * 0.28})`);
        glow.addColorStop(1, "rgba(255, 196, 84, 0)");
      } else {
        glow.addColorStop(0, "rgba(92, 225, 230, 0.28)");
        glow.addColorStop(1, "rgba(92, 225, 230, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(rec.x, rec.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Receiver housing
      ctx.fillStyle = "#0e2d45";
      ctx.strokeStyle = active ? "#ffe07a" : "#67b7d4";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rec.x, rec.y, rec.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner solar core
      ctx.fillStyle = rec.activated
        ? "#fff7c2"
        : rec.hitRays > 0
        ? `rgba(255, 224, 118, ${0.35 + rec.charge * 0.65})`
        : "#1f5a7d";
      ctx.beginPath();
      ctx.arc(rec.x, rec.y, rec.radius * 0.56, 0, Math.PI * 2);
      ctx.fill();

      // Charge ring arc
      if (rec.charge > 0) {
        ctx.strokeStyle = rec.activated ? "#fff2a6" : "#ffcf5c";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(
          rec.x,
          rec.y,
          rec.radius + 7,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + Math.PI * 2 * rec.charge
        );
        ctx.stroke();
      }

      // Small status label
      ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = rec.activated ? "#fff5b8" : "#bfeaff";
      const pct = Math.round(rec.charge * 100);
      ctx.fillText(
        rec.activated ? `${rec.label} ONLINE` : `SOLAR ${rec.label} ${pct}%`,
        rec.x,
        rec.y - rec.radius - 13
      );

      ctx.restore();
    }
  }

  _renderPlayer(ctx, engine) {
    const p = this.player;

    if (p.grounded) {
      ctx.fillStyle = "rgba(4, 24, 42, 0.36)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + p.radius + 1, p.radius * 0.9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.radius * 2.4);
    glow.addColorStop(0, "rgba(125, 240, 255, 0.9)");
    glow.addColorStop(0.5, "rgba(92, 225, 230, 0.3)");
    glow.addColorStop(1, "rgba(92, 225, 230, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scaleX, p.scaleY);

    ctx.fillStyle = "#e4fbff";
    ctx.strokeStyle = "#5ce1e6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0e3e5c";
    ctx.beginPath();
    ctx.arc(p.facing * 7, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#bff7ff";
    ctx.beginPath();
    ctx.arc(p.facing * 8.5, -4.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (engine.debug) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 220, 120, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
      ctx.fillStyle = "#ffe596";
      ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(
        `vx:${Math.round(p.vx)} vy:${Math.round(p.vy)} ${p.grounded ? "GROUND" : "AIR"}`,
        p.x - 52,
        p.y - p.radius - 10
      );
      ctx.restore();
    }
  }

  _renderGlacierCoreConduit(ctx) {
    const recA = this.receivers[0];
    const recB = this.receivers[1];
    const coreX = 640;
    const coreY = 175;
    const power = (recA.charge + recB.charge) * 0.5;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * (power > 0.8 ? 8 : 2.5));

    ctx.save();
    // Energy conduits from both receivers converging into the central Glacier Core
    for (const rec of [recA, recB]) {
      ctx.strokeStyle = rec.activated
        ? "rgba(255, 240, 150, 0.72)"
        : `rgba(92, 225, 230, ${0.14 + rec.charge * 0.4})`;
      ctx.lineWidth = rec.activated ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(rec.x, rec.y);
      ctx.lineTo(coreX, coreY);
      ctx.stroke();
    }

    // Central Glacier Core diamond crystal
    const haloR = 34 + power * 42 + pulse * 10;
    const halo = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, haloR);
    halo.addColorStop(0, power > 0.9 ? "rgba(255, 250, 200, 0.95)" : "rgba(120, 235, 255, 0.55)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(coreX, coreY, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = power > 0.9 ? "#fff9cc" : "#8ef0ff";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(coreX, coreY - 22);
    ctx.lineTo(coreX + 16, coreY);
    ctx.lineTo(coreX, coreY + 22);
    ctx.lineTo(coreX - 16, coreY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = power > 0.9 ? "#fff5b8" : "#bfeaff";
    ctx.fillText(`CORE ${Math.round(power * 100)}%`, coreX, coreY - 30);
    ctx.restore();
  }

  _renderObjectives(ctx) {
    const recA = this.receivers[0];
    const recB = this.receivers[1];
    const stableCount = this.bridges.filter((b) => b.stable).length;
    const reqBridges = this._getRequiredStableBridges();
    const bridgesDone = stableCount >= reqBridges;

    ctx.save();
    ctx.fillStyle = "rgba(6, 22, 36, 0.76)";
    ctx.strokeStyle = "rgba(120, 220, 255, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(16, 618, 240, 88, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#9be8ff";
    ctx.fillText(`LEVEL ${this.level} OBJECTIVES`, 28, 638);

    ctx.fillStyle = recA.activated ? "#b6ffcf" : "#eafaff";
    ctx.fillText(
      `[${recA.activated ? "✓" : " "}] Solar A: ${Math.round(recA.charge * 100)}%`,
      28,
      658
    );

    ctx.fillStyle = recB.activated ? "#b6ffcf" : "#eafaff";
    ctx.fillText(
      `[${recB.activated ? "✓" : " "}] Solar B: ${Math.round(recB.charge * 100)}%`,
      28,
      676
    );

    ctx.fillStyle = bridgesDone ? "#b6ffcf" : "#ffe596";
    ctx.fillText(
      reqBridges > 0
        ? `[${bridgesDone ? "✓" : " "}] Stable Bridges: ${stableCount}/${reqBridges}`
        : `Stable Bridges: ${stableCount}`,
      28,
      694
    );

    if (stableCount >= 2) {
      ctx.fillStyle = "#8ef6ff";
      ctx.fillText("CHAIN LINK ACTIVE", 148, 638);
    }
    ctx.restore();
  }

  _renderSnow(ctx) {
    for (const p of this.snow) {
      ctx.fillStyle = `rgba(232, 248, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
