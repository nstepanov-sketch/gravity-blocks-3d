(function (global) {
  const GB = (global.GB = global.GB || {});

  class GravityRenderer {
    constructor(canvas, bgCanvas, engine, audio, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.bgCanvas = bgCanvas;
      this.bgCtx = bgCanvas.getContext("2d");
      this.engine = engine;
      this.audio = audio;
      this.callbacks = callbacks || {};

      this.dpr = Math.min(window.devicePixelRatio || 1, 3);
      this.layout = null;
      this.spriteCache = new Map();
      this.cachedKey = "";

      // Interactive drag state
      this.drag = null; // { source:'tray'|'hold', trayIndex, piece, ptrX, ptrY, grabOffX, grabOffY, isTouch, snapR, snapC, valid, preview }

      // Visual animation layers
      this.particles = [];
      this.ambient = [];
      this.floatingTexts = [];
      this.flyingGems = [];
      this.flashLines = []; // { type:'row'|'col', idx, life }
      this.fallingBlocks = []; // { fromR, toR, c, cell, progress, delay }
      this.gravityWave = null; // { progress: 0..1 }
      this.shake = 0;
      this.time = 0;

      this._initAmbient();
      this._bindPointer();
    }

    _initAmbient() {
      this.ambient = [];
      for (let i = 0; i < 34; i++) {
        this.ambient.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.5 + Math.random() * 3.5,
          vx: (Math.random() - 0.5) * 0.00045,
          vy: (Math.random() - 0.5) * 0.00055,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 3);

      // Ambient full-viewport sky particle canvas
      const bw = window.innerWidth;
      const bh = window.innerHeight;
      this.bgCanvas.width = Math.round(bw * this.dpr);
      this.bgCanvas.height = Math.round(bh * this.dpr);
      this.bgCanvas.style.width = bw + "px";
      this.bgCanvas.style.height = bh + "px";

      // Main playfield canvas (board + hold + 3-piece tray)
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const cw = Math.max(280, Math.floor(rect.width));
      const ch = Math.max(280, Math.floor(rect.height));
      this.canvas.width = Math.round(cw * this.dpr);
      this.canvas.height = Math.round(ch * this.dpr);
      this.canvas.style.width = cw + "px";
      this.canvas.style.height = ch + "px";

      const isPortrait = ch > cw * 1.05;
      this.layout = this._computeLayout(cw, ch, isPortrait);
      this.spriteCache.clear();
    }

    _computeLayout(w, h, isPortrait) {
      const pad = Math.max(10, Math.min(w, h) * 0.025);
      if (!isPortrait) {
        // Classic Microsoft Gravity Blocks Landscape layout:
        // Left: 10x10 board, Right: Sidebar with top Hold slot + 3 vertical Tray slots
        const gap = Math.max(14, w * 0.026);
        const sideW = Math.min(Math.max(150, w * 0.255), 290);
        const maxBoardW = w - sideW - gap - pad * 2;
        const maxBoardH = h - pad * 2;
        const boardPx = Math.floor(Math.min(maxBoardW, maxBoardH) / 10) * 10;
        const totalW = boardPx + gap + sideW;
        const startX = Math.floor((w - totalW) / 2);
        const startY = Math.floor((h - boardPx) / 2);

        const board = { x: startX, y: startY, size: boardPx, cell: boardPx / 10 };
        const sideX = board.x + board.size + gap;
        const holdH = Math.floor(boardPx * 0.235);
        const hold = { x: sideX, y: startY, w: sideW, h: holdH };
        const trayY = hold.y + hold.h + Math.max(10, Math.floor(boardPx * 0.025));
        const trayH = boardPx - (trayY - startY);
        const slotH = trayH / 3;
        const trayRect = { x: sideX, y: trayY, w: sideW, h: trayH };
        const slots = [0, 1, 2].map((i) => ({
          x: sideX,
          y: trayY + i * slotH,
          w: sideW,
          h: slotH
        }));
        return { isPortrait: false, w, h, board, hold, trayRect, slots };
      } else {
        // Portrait iPhone / Tablet layout:
        // Top: full-width 10x10 board, Bottom: Horizontal bar with Hold (left) + 3 Tray slots (right)
        const gap = Math.max(10, h * 0.02);
        const trayH = Math.min(Math.max(108, h * 0.22), 180);
        const maxBoardW = w - pad * 2;
        const maxBoardH = h - trayH - gap - pad * 2;
        const boardPx = Math.floor(Math.min(maxBoardW, maxBoardH) / 10) * 10;
        const totalH = boardPx + gap + trayH;
        const startX = Math.floor((w - boardPx) / 2);
        const startY = Math.floor((h - totalH) / 2);

        const board = { x: startX, y: startY, size: boardPx, cell: boardPx / 10 };
        const bottomY = board.y + board.size + gap;
        const holdW = Math.floor(boardPx * 0.235);
        const innerGap = 8;
        const hold = { x: board.x, y: bottomY, w: holdW, h: trayH };
        const trayX = hold.x + hold.w + innerGap;
        const trayW = boardPx - holdW - innerGap;
        const slotW = trayW / 3;
        const trayRect = { x: trayX, y: bottomY, w: trayW, h: trayH };
        const slots = [0, 1, 2].map((i) => ({
          x: trayX + i * slotW,
          y: bottomY,
          w: slotW,
          h: trayH
        }));
        return { isPortrait: true, w, h, board, hold, trayRect, slots };
      }
    }

    // Pre-rendered HiDPI 3D beveled crystal tile with world-specific carved rune!
    _getTileSprite(world, colorIdx, cellPx) {
      const px = Math.max(16, Math.round(cellPx * this.dpr));
      const key = `${world.id}_${colorIdx}_${px}`;
      if (this.spriteCache.has(key)) return this.spriteCache.get(key);

      const off = document.createElement("canvas");
      off.width = px;
      off.height = px;
      const c = off.getContext("2d");
      const pal = world.tiles[colorIdx % world.tiles.length];
      const b = Math.max(2, Math.round(px * 0.145)); // bevel width
      const m = Math.max(1, Math.round(px * 0.03)); // subtle margin

      const x0 = m, y0 = m, x1 = px - m, y1 = px - m;
      const ix0 = x0 + b, iy0 = y0 + b, ix1 = x1 - b, iy1 = y1 - b;

      // Top bevel (brightest highlight)
      c.fillStyle = pal.top;
      c.beginPath();
      c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(ix1, iy0); c.lineTo(ix0, iy0);
      c.closePath(); c.fill();

      // Left bevel
      c.fillStyle = pal.left;
      c.beginPath();
      c.moveTo(x0, y0); c.lineTo(ix0, iy0); c.lineTo(ix0, iy1); c.lineTo(x0, y1);
      c.closePath(); c.fill();

      // Right bevel
      c.fillStyle = pal.right;
      c.beginPath();
      c.moveTo(x1, y0); c.lineTo(x1, y1); c.lineTo(ix1, iy1); c.lineTo(ix1, iy0);
      c.closePath(); c.fill();

      // Bottom bevel (deepest shadow)
      c.fillStyle = pal.bottom;
      c.beginPath();
      c.moveTo(x0, y1); c.lineTo(ix0, iy1); c.lineTo(ix1, iy1); c.lineTo(x1, y1);
      c.closePath(); c.fill();

      // Center face with subtle diagonal crystal gradient
      const fg = c.createLinearGradient(ix0, iy0, ix1, iy1);
      fg.addColorStop(0, pal.top);
      fg.addColorStop(0.55, pal.face);
      fg.addColorStop(1, pal.right);
      c.fillStyle = fg;
      c.fillRect(ix0, iy0, ix1 - ix0, iy1 - iy0);

      // Subtle pyramidal diagonal facet cross-sheen (signature Microsoft Gravity Blocks look!)
      c.fillStyle = "rgba(255,255,255,0.16)";
      c.beginPath();
      c.moveTo(ix0, iy0); c.lineTo(ix1, iy0); c.lineTo((ix0 + ix1) / 2, (iy0 + iy1) / 2);
      c.closePath(); c.fill();

      c.fillStyle = "rgba(0,0,0,0.06)";
      c.beginPath();
      c.moveTo(ix0, iy1); c.lineTo(ix1, iy1); c.lineTo((ix0 + ix1) / 2, (iy0 + iy1) / 2);
      c.closePath(); c.fill();

      // Carved world motif emblem in the center face
      c.save();
      c.strokeStyle = pal.rune;
      c.fillStyle = pal.rune;
      c.globalAlpha = 0.28;
      c.lineWidth = Math.max(1.2, px * 0.042);
      c.lineCap = "round";
      c.lineJoin = "round";
      const cx = px / 2, cy = px / 2, r = (ix1 - ix0) * 0.34;
      this._drawMotif(c, world.motif, cx, cy, r);
      c.restore();

      // Crisp specular highlight line at top-left edge
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.lineWidth = Math.max(1, px * 0.025);
      c.beginPath();
      c.moveTo(x0 + 1, y1 - 2); c.lineTo(x0 + 1, y0 + 1); c.lineTo(x1 - 2, y0 + 1);
      c.stroke();

      // Outer crisp dark border seam
      c.strokeStyle = "rgba(15,23,42,0.34)";
      c.lineWidth = Math.max(1, px * 0.025);
      c.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);

      this.spriteCache.set(key, off);
      return off;
    }

    _drawMotif(c, motif, cx, cy, r) {
      if (motif === "paw") {
        c.beginPath(); c.ellipse(cx, cy + r * 0.32, r * 0.52, r * 0.4, 0, 0, Math.PI * 2); c.fill();
        [[-0.52, -0.25], [-0.18, -0.52], [0.18, -0.52], [0.52, -0.25]].forEach(([dx, dy]) => {
          c.beginPath(); c.arc(cx + dx * r, cy + dy * r, r * 0.2, 0, Math.PI * 2); c.fill();
        });
      } else if (motif === "snowflake") {
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3;
          c.beginPath();
          c.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
          c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          c.stroke();
        }
      } else if (motif === "star" || motif === "compass") {
        c.beginPath();
        const pts = motif === "compass" ? 4 : 5;
        for (let i = 0; i < pts * 2; i++) {
          const rad = i % 2 === 0 ? r : r * 0.42;
          const a = (i * Math.PI) / pts - Math.PI / 2;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.stroke();
      } else if (motif === "sun") {
        c.beginPath(); c.arc(cx, cy, r * 0.45, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65);
          c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          c.stroke();
        }
      } else if (motif === "flame") {
        c.beginPath();
        c.moveTo(cx, cy - r);
        c.quadraticCurveTo(cx + r * 0.9, cy, cx, cy + r * 0.9);
        c.quadraticCurveTo(cx - r * 0.9, cy, cx, cy - r);
        c.stroke();
      } else if (motif === "wave") {
        c.beginPath();
        c.moveTo(cx - r, cy + r * 0.2);
        c.quadraticCurveTo(cx - r * 0.4, cy - r * 0.7, cx, cy);
        c.quadraticCurveTo(cx + r * 0.4, cy + r * 0.7, cx + r, cy - r * 0.2);
        c.stroke();
      } else if (motif === "blossom") {
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          c.beginPath();
          c.arc(cx + Math.cos(a) * r * 0.48, cy + Math.sin(a) * r * 0.48, r * 0.3, 0, Math.PI * 2);
          c.stroke();
        }
      } else if (motif === "moon") {
        c.beginPath(); c.arc(cx, cy, r * 0.75, 0.3, Math.PI * 1.7); c.stroke();
        c.beginPath(); c.arc(cx + r * 0.4, cy - r * 0.2, r * 0.16, 0, Math.PI * 2); c.fill();
      } else if (motif === "orbit") {
        c.beginPath(); c.arc(cx, cy, r * 0.42, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.ellipse(cx, cy, r, r * 0.38, -0.45, 0, Math.PI * 2); c.stroke();
      } else if (motif === "leaf") {
        c.beginPath();
        c.moveTo(cx - r * 0.8, cy + r * 0.8);
        c.quadraticCurveTo(cx - r * 0.6, cy - r * 0.6, cx + r * 0.8, cy - r * 0.8);
        c.quadraticCurveTo(cx + r * 0.6, cy + r * 0.6, cx - r * 0.8, cy + r * 0.8);
        c.stroke();
      } else {
        // Aztec temple geometric chevron (signature Microsoft Skyspring look!)
        c.beginPath();
        c.moveTo(cx - r * 0.9, cy + r * 0.65);
        c.lineTo(cx, cy - r * 0.65);
        c.lineTo(cx + r * 0.9, cy + r * 0.65);
        c.closePath(); c.stroke();
        c.beginPath();
        c.moveTo(cx - r * 0.45, cy + r * 0.65);
        c.lineTo(cx, cy);
        c.lineTo(cx + r * 0.45, cy + r * 0.65);
        c.stroke();
      }
    }

    _drawTileOverlays(ctx, x, y, cellPx, cell, pulse) {
      // Vines lock overlay
      if (cell.vine > 0) {
        ctx.save();
        ctx.strokeStyle = "#15803d";
        ctx.lineWidth = Math.max(2.5, cellPx * 0.09);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x + cellPx * 0.12, y + cellPx * 0.28);
        ctx.bezierCurveTo(x + cellPx * 0.4, y + cellPx * 0.15, x + cellPx * 0.65, y + cellPx * 0.5, x + cellPx * 0.88, y + cellPx * 0.3);
        ctx.moveTo(x + cellPx * 0.14, y + cellPx * 0.74);
        ctx.bezierCurveTo(x + cellPx * 0.45, y + cellPx * 0.88, x + cellPx * 0.62, y + cellPx * 0.52, x + cellPx * 0.88, y + cellPx * 0.75);
        ctx.stroke();

        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = Math.max(1.3, cellPx * 0.04);
        ctx.stroke();

        // Cute glossy vine leaves
        ctx.fillStyle = "#22c55e";
        [[0.28, 0.24], [0.7, 0.36], [0.32, 0.75], [0.74, 0.68]].forEach(([lx, ly]) => {
          ctx.beginPath();
          ctx.ellipse(x + cellPx * lx, y + cellPx * ly, cellPx * 0.1, cellPx * 0.06, -0.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // Glowing Faceted Diamond Jewel ◆
      if (cell.gem) {
        const cx = x + cellPx / 2;
        const cy = y + cellPx / 2;
        const r = cellPx * (0.29 + 0.025 * Math.sin(pulse * 4 + x));
        ctx.save();
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = cellPx * 0.22;

        // Outer diamond
        const dg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        dg.addColorStop(0, "#ffffff");
        dg.addColorStop(0.55, "#e0f2fe");
        dg.addColorStop(1, "#7dd3fc");
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#0369a1";
        ctx.lineWidth = Math.max(1.2, cellPx * 0.042);
        ctx.stroke();

        // Inner highlight facet
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 0.58);
        ctx.lineTo(cx + r * 0.45, cy - r * 0.06);
        ctx.lineTo(cx, cy + r * 0.12);
        ctx.lineTo(cx - r * 0.45, cy - r * 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Pulsing Rescue Bomb
      if (cell.bomb) {
        const cx = x + cellPx / 2;
        const cy = y + cellPx * 0.54;
        const r = cellPx * 0.27;
        ctx.save();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = Math.max(1.5, cellPx * 0.05);
        ctx.stroke();
        // Specular glint
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
        // Sparkling fuse
        const sparkR = cellPx * (0.1 + 0.04 * Math.sin(pulse * 12));
        ctx.fillStyle = "#fde047";
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = cellPx * 0.25;
        ctx.beginPath(); ctx.arc(cx + r * 0.35, cy - r * 1.05, sparkR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    _drawCell(ctx, world, x, y, cellPx, cell, alpha = 1) {
      const sprite = this._getTileSprite(world, cell.colorIdx, cellPx);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x, y, cellPx, cellPx);
      this._drawTileOverlays(ctx, x, y, cellPx, cell, this.time);
      ctx.restore();
    }

    _drawPieceInRect(ctx, world, piece, rect, alpha = 1, maxCellCap = null) {
      if (!piece) return null;
      const pad = Math.min(rect.w, rect.h) * 0.14;
      const availW = rect.w - pad * 2;
      const availH = rect.h - pad * 2;
      const maxDim = Math.max(piece.cols, piece.rows, 3.2);
      let cellPx = Math.min(availW / maxDim, availH / maxDim);
      if (maxCellCap) cellPx = Math.min(cellPx, maxCellCap);
      const pw = piece.cols * cellPx;
      const ph = piece.rows * cellPx;
      const ox = rect.x + (rect.w - pw) / 2;
      const oy = rect.y + (rect.h - ph) / 2;
      for (const cell of piece.cells) {
        this._drawCell(
          ctx,
          world,
          ox + cell.c * cellPx,
          oy + cell.r * cellPx,
          cellPx,
          { colorIdx: piece.colorIdx, gem: cell.gem, bomb: cell.bomb, vine: cell.vine },
          alpha
        );
      }
      return { ox, oy, pw, ph, cellPx };
    }

    // Pointer / Touch Drag-and-Drop (Works seamlessly on 5K Mouse, iPad, and iPhone!)
    _bindPointer() {
      const toLocal = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      };

      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.layout || this.engine.gameOver || this.gravityWave) return;
        const pt = toLocal(e);
        const isTouch = e.pointerType === "touch";

        // Check Hold slot
        const h = this.layout.hold;
        if (pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h) {
          const piece = this.engine.hold;
          if (piece) {
            this.canvas.setPointerCapture(e.pointerId);
            this.audio.pickup();
            this._startDrag("hold", -1, piece, pt.x, pt.y, isTouch);
          }
          return;
        }

        // Check 3 Tray slots
        for (let i = 0; i < 3; i++) {
          const s = this.layout.slots[i];
          if (pt.x >= s.x && pt.x <= s.x + s.w && pt.y >= s.y && pt.y <= s.y + s.h) {
            const piece = this.engine.tray[i];
            if (!piece) return;
            // Allow dragging even if it doesn't fit on board so the player can drop it into Hold!
            this.canvas.setPointerCapture(e.pointerId);
            this.audio.pickup();
            this._startDrag("tray", i, piece, pt.x, pt.y, isTouch);
            return;
          }
        }
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.drag) return;
        const pt = toLocal(e);
        this.drag.ptrX = pt.x;
        this.drag.ptrY = pt.y;
        this._updateDragSnap();
      });

      const endDrag = (e) => {
        if (!this.drag) return;
        const d = this.drag;
        this.drag = null;

        // Check if dropped onto the Hold slot (from tray)
        const h = this.layout.hold;
        if (
          d.source === "tray" &&
          d.ptrX >= h.x - 10 && d.ptrX <= h.x + h.w + 10 &&
          d.ptrY >= h.y - 10 && d.ptrY <= h.y + h.h + 10
        ) {
          this.engine.swapWithHold(d.trayIndex);
          this.audio.holdSwap();
          if (this.callbacks.onStateChange) this.callbacks.onStateChange();
          return;
        }

        // Check valid board placement
        if (d.valid && d.snapR !== null && d.snapC !== null) {
          const res = this.engine.placePiece(d.source, d.trayIndex, d.snapR, d.snapC);
          if (res) {
            this.audio.place();
            this._triggerPlaceEffects(res);
            if (this.callbacks.onStateChange) this.callbacks.onStateChange(res);
            return;
          }
        }
        this.audio.invalid();
      };

      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }

    _startDrag(source, trayIndex, piece, x, y, isTouch) {
      this.drag = {
        source,
        trayIndex,
        piece,
        ptrX: x,
        ptrY: y,
        isTouch,
        snapR: null,
        snapC: null,
        valid: false,
        preview: { rows: [], cols: [] },
        overHold: false
      };
      this._updateDragSnap();
    }

    _updateDragSnap() {
      const d = this.drag;
      if (!d || !this.layout) return;
      const b = this.layout.board;
      const liftY = d.isTouch ? Math.max(66, b.cell * 1.75) : 0;
      const pieceW = d.piece.cols * b.cell;
      const pieceH = d.piece.rows * b.cell;
      const topLeftX = d.ptrX - pieceW / 2;
      const topLeftY = d.ptrY - liftY - pieceH / 2;

      const c = Math.round((topLeftX - b.x) / b.cell);
      const r = Math.round((topLeftY - b.y) / b.cell);

      const h = this.layout.hold;
      d.overHold = d.source === "tray" && d.ptrX >= h.x - 10 && d.ptrX <= h.x + h.w + 10 && d.ptrY >= h.y - 10 && d.ptrY <= h.y + h.h + 10;

      if (this.engine.canPlace(d.piece, r, c)) {
        d.snapR = r;
        d.snapC = c;
        d.valid = true;
        d.preview = this.engine.previewClear(d.piece, r, c);
      } else {
        d.snapR = null;
        d.snapC = null;
        d.valid = false;
        d.preview = { rows: [], cols: [] };
      }
    }

    _triggerPlaceEffects(res) {
      const world = GB.getWorld(this.engine.settings.worldId);
      const b = this.layout.board;

      if (res.linesCleared > 0) {
        this.audio.clearLines(res.linesCleared, this.engine.multiplier);
        this.shake = Math.min(9, 3 + res.linesCleared * 2);

        for (const r of res.fullRows) this.flashLines.push({ type: "row", idx: r, life: 1 });
        for (const c of res.fullCols) this.flashLines.push({ type: "col", idx: c, life: 1 });

        for (const cell of res.clearedCells) {
          const px = b.x + (cell.c + 0.5) * b.cell;
          const py = b.y + (cell.r + 0.5) * b.cell;
          const col = world.tiles[cell.colorIdx % 3].face;
          this._spawnShards(px, py, cell.fromBomb ? "#fb923c" : col, cell.vineOnly ? 5 : 9);
        }

        if (res.bombBlasts.length) {
          this.audio.bomb();
          for (const bb of res.bombBlasts) {
            this._spawnShards(b.x + (bb.c + 0.5) * b.cell, b.y + (bb.r + 0.5) * b.cell, "#f97316", 24);
          }
          this._addCallout(GB.t(this.engine.settings.lang, "bombBlast"), b.x + b.size / 2, b.y + b.size * 0.38, "#fb923c");
        }

        // Flying Diamond Jewels up toward the Level bar!
        res.gemsCollected.forEach((g, idx) => {
          this.audio.gemCollect(idx);
          this.flyingGems.push({
            x: b.x + (g.c + 0.5) * b.cell,
            y: b.y + (g.r + 0.5) * b.cell,
            tx: b.x + b.size * 0.25,
            ty: b.y - 12,
            t: 0,
            delay: idx * 0.06
          });
        });

        // Floating Combo Callout
        const lang = this.engine.settings.lang;
        let label = `+${res.pointsEarned}`;
        if (res.linesCleared === 2) label = `${GB.t(lang, "comboDouble")} +${res.pointsEarned}`;
        else if (res.linesCleared === 3) label = `${GB.t(lang, "comboTriple")} +${res.pointsEarned}`;
        else if (res.linesCleared >= 4) label = `${GB.t(lang, "comboMega", { n: res.linesCleared })} +${res.pointsEarned}`;
        this._addCallout(label, b.x + b.size / 2, b.y + b.size * 0.46, "#fde047");

        if (res.leveledUp) {
          this.audio.levelUp();
          this._addCallout(GB.t(lang, "levelCompleteBanner", { n: this.engine.level - 1 }), b.x + b.size / 2, b.y + b.size * 0.28, "#38bdf8");
        }
      }
    }

    triggerGravityAnimation(gravRes) {
      if (!gravRes) return;
      const b = this.layout.board;
      this.audio.gravityWave();
      this.gravityWave = { progress: 0 };
      this.shake = 7;

      const lang = this.engine.settings.lang;
      this._addCallout(GB.t(lang, "gravityActivated"), b.x + b.size / 2, b.y + b.size * 0.25, "#fde047");

      // Staggered falling block animation
      this.fallingBlocks = gravRes.dropMoves.map((m) => ({
        ...m,
        progress: 0,
        delay: m.fromR * 0.025 + Math.random() * 0.04
      }));

      // Golden sparkle curtain across board
      for (let i = 0; i < 42; i++) {
        this._spawnShards(b.x + Math.random() * b.size, b.y + Math.random() * b.size * 0.6, "#fde047", 1);
      }

      // Schedule cascade celebration callouts right after blocks slam down!
      gravRes.cascades.forEach((cas, idx) => {
        setTimeout(() => {
          this._triggerPlaceEffects(cas);
          if (idx >= 1) {
            this._addCallout(GB.t(this.engine.settings.lang, "cascadeCallout", { n: idx + 1 }), b.x + b.size / 2, b.y + b.size * 0.34, "#67e8f9");
          }
          if (this.callbacks.onStateChange) this.callbacks.onStateChange(cas);
        }, 420 + idx * 340);
      });
    }

    _spawnShards(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 5.2;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 2.0,
          size: 3 + Math.random() * 5.5,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
          color,
          life: 1
        });
      }
    }

    _addCallout(text, x, y, color) {
      this.floatingTexts.push({ text, x, y, color, life: 1 });
    }

    render(dt) {
      this.time += dt;
      const world = GB.getWorld(this.engine.settings.worldId);
      this._renderAmbient(world, dt);

      if (!this.layout) return;
      const ctx = this.ctx;
      const L = this.layout;
      const b = L.board;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, L.w, L.h);

      // Subtle impact screen shake
      if (this.shake > 0.1) {
        const sx = (Math.random() - 0.5) * this.shake;
        const sy = (Math.random() - 0.5) * this.shake;
        ctx.translate(sx, sy);
        this.shake *= 0.86;
      } else {
        this.shake = 0;
      }

      // 1. Draw recessed 10x10 Board Panel
      this._drawBoardBase(ctx, world, b);

      // 2. Draw Hold Slot & 3-Piece Sidebar Panel
      this._drawSidebarBase(ctx, world, L);

      // 3. Draw Grid Tiles (skipping currently animating falling targets so they animate cleanly!)
      const animTargets = new Set();
      if (this.fallingBlocks.length) {
        for (const fb of this.fallingBlocks) {
          if (fb.progress < 1) animTargets.add(`${fb.toR},${fb.c}`);
        }
      }

      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const cell = this.engine.board[r][c];
          if (!cell || animTargets.has(`${r},${c}`)) continue;
          this._drawCell(ctx, world, b.x + c * b.cell, b.y + r * b.cell, b.cell, cell, 1);
        }
      }

      // 4. Draw Falling Gravity Blocks with smooth ease-in + micro bounce
      if (this.fallingBlocks.length) {
        let anyActive = false;
        for (const fb of this.fallingBlocks) {
          if (fb.delay > 0) {
            fb.delay -= dt;
            anyActive = true;
            this._drawCell(ctx, world, b.x + fb.c * b.cell, b.y + fb.fromR * b.cell, b.cell, fb.cell, 1);
            continue;
          }
          fb.progress = Math.min(1, fb.progress + dt * 2.9);
          if (fb.progress < 1) anyActive = true;
          const t = fb.progress;
          // Cubic gravity acceleration + gentle landing bounce
          const eased = t < 0.85 ? Math.pow(t / 0.85, 2.4) : 1 - Math.sin(((t - 0.85) / 0.15) * Math.PI) * 0.04;
          const curR = fb.fromR + (fb.toR - fb.fromR) * eased;
          this._drawCell(ctx, world, b.x + fb.c * b.cell, b.y + curR * b.cell, b.cell, fb.cell, 1);
        }
        if (!anyActive) this.fallingBlocks = [];
      }

      // 5. Ghost Snap Preview + Live Pre-Clear Row/Col Golden Highlight!
      if (this.drag && this.drag.valid) {
        const d = this.drag;
        // Illuminate rows & columns that WILL clear!
        ctx.save();
        ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
        ctx.strokeStyle = "rgba(253, 224, 71, 0.85)";
        ctx.lineWidth = 2.5;
        for (const rr of d.preview.rows) {
          ctx.fillRect(b.x, b.y + rr * b.cell, b.size, b.cell);
          ctx.strokeRect(b.x + 1, b.y + rr * b.cell + 1, b.size - 2, b.cell - 2);
        }
        for (const cc of d.preview.cols) {
          ctx.fillRect(b.x + cc * b.cell, b.y, b.cell, b.size);
          ctx.strokeRect(b.x + cc * b.cell + 1, b.y + 1, b.cell - 2, b.size - 2);
        }
        ctx.restore();

        // Translucent Ghost Piece snapped to grid
        for (const cell of d.piece.cells) {
          this._drawCell(
            ctx,
            world,
            b.x + (d.snapC + cell.c) * b.cell,
            b.y + (d.snapR + cell.r) * b.cell,
            b.cell,
            { colorIdx: d.piece.colorIdx, gem: cell.gem, bomb: cell.bomb, vine: cell.vine },
            0.46
          );
        }
      }

      // 6. Line Clear Flash Beams
      this.flashLines = this.flashLines.filter((fl) => fl.life > 0);
      for (const fl of this.flashLines) {
        fl.life -= dt * 3.0;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fl.life);
        ctx.fillStyle = "#fef9c3";
        ctx.shadowColor = world.waveColor;
        ctx.shadowBlur = 18;
        if (fl.type === "row") ctx.fillRect(b.x, b.y + fl.idx * b.cell, b.size, b.cell);
        else ctx.fillRect(b.x + fl.idx * b.cell, b.y, b.cell, b.size);
        ctx.restore();
      }

      // 7. Signature Golden Gravity Charge Sweeping Wave (matching Microsoft screenshot!)
      if (this.gravityWave) {
        this.gravityWave.progress += dt * 1.75;
        const p = this.gravityWave.progress;
        if (p >= 1) {
          this.gravityWave = null;
        } else {
          const waveY = b.y + p * b.size;
          ctx.save();
          ctx.beginPath();
          ctx.rect(b.x, b.y, b.size, b.size);
          ctx.clip();

          // Luminous golden curtain above wave crest
          const grad = ctx.createLinearGradient(0, Math.max(b.y, waveY - b.size * 0.45), 0, waveY + 12);
          grad.addColorStop(0, "rgba(253, 224, 71, 0)");
          grad.addColorStop(0.75, "rgba(250, 204, 21, 0.58)");
          grad.addColorStop(0.95, "rgba(255, 255, 255, 0.92)");
          grad.addColorStop(1, "rgba(253, 224, 71, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(b.x, b.y, b.size, waveY - b.y + 12);

          // Glowing golden inner board frame pulse
          ctx.strokeStyle = world.waveColor;
          ctx.lineWidth = 10;
          ctx.shadowColor = world.waveColor;
          ctx.shadowBlur = 24;
          ctx.strokeRect(b.x + 2, b.y + 2, b.size - 4, b.size - 4);
          ctx.restore();
        }
      }

      // 8. Draw Hold Piece & 3 Tray Pieces
      if (this.engine.hold && !(this.drag && this.drag.source === "hold")) {
        const fits = this.engine.canFitAnywhere(this.engine.hold);
        this._drawPieceInRect(ctx, world, this.engine.hold, L.hold, fits ? 1 : 0.42, b.cell * 0.62);
      }
      for (let i = 0; i < 3; i++) {
        const piece = this.engine.tray[i];
        if (!piece || (this.drag && this.drag.source === "tray" && this.drag.trayIndex === i)) continue;
        const fits = this.engine.canFitAnywhere(piece);
        this._drawPieceInRect(ctx, world, piece, L.slots[i], fits ? 1 : 0.36, b.cell * 0.68);
      }

      // 9. Draw Actively Dragged Piece (full board cell scale + drop shadow!)
      if (this.drag) {
        const d = this.drag;
        const liftY = d.isTouch ? Math.max(66, b.cell * 1.75) : 0;
        const cellSz = d.overHold ? b.cell * 0.64 : b.cell;
        const pw = d.piece.cols * cellSz;
        const ph = d.piece.rows * cellSz;
        const ox = d.ptrX - pw / 2;
        const oy = d.ptrY - liftY - ph / 2;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 8;
        for (const cell of d.piece.cells) {
          this._drawCell(
            ctx,
            world,
            ox + cell.c * cellSz,
            oy + cell.r * cellSz,
            cellSz,
            { colorIdx: d.piece.colorIdx, gem: cell.gem, bomb: cell.bomb, vine: cell.vine },
            0.96
          );
        }
        ctx.restore();
      }

      // 10. Flying Diamond Jewels
      this.flyingGems = this.flyingGems.filter((g) => g.t < 1);
      for (const g of this.flyingGems) {
        if (g.delay > 0) { g.delay -= dt; continue; }
        g.t = Math.min(1, g.t + dt * 2.1);
        const e = 1 - Math.pow(1 - g.t, 3);
        const cx = g.x + (g.tx - g.x) * e;
        const cy = g.y + (g.ty - g.y) * e - Math.sin(g.t * Math.PI) * 32;
        const r = Math.max(7, b.cell * 0.25) * (1 - g.t * 0.35);
        ctx.save();
        ctx.fillStyle = "#e0f2fe";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 11. Crystal Burst Particles
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;
        p.rot += p.vrot;
        p.life -= dt * 1.9;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // 12. Floating Score / Combo / Gravity Callouts
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
      for (const ft of this.floatingTexts) {
        ft.y -= dt * 42;
        ft.life -= dt * 0.85;
        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.max(0, ft.life * 1.4));
        const fontPx = Math.max(18, Math.round(b.cell * 0.56));
        ctx.font = `900 ${fontPx}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(15,23,42,0.9)";
        ctx.lineWidth = Math.max(4, fontPx * 0.2);
        ctx.lineJoin = "round";
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawBoardBase(ctx, world, b) {
      // Sculpted outer stone rim glow when Gravity Charge is ready!
      const ready = this.engine.gravityCharges > 0;
      ctx.save();
      this._roundRect(ctx, b.x - 6, b.y - 6, b.size + 12, b.size + 12, 12);
      ctx.fillStyle = world.boardBg;
      ctx.fill();
      ctx.lineWidth = ready ? 5 : 4;
      ctx.strokeStyle = ready
        ? `rgba(250, 204, 21, ${0.72 + 0.25 * Math.sin(this.time * 4)})`
        : world.frameDark;
      if (ready) {
        ctx.shadowColor = world.waveColor;
        ctx.shadowBlur = 18;
      }
      ctx.stroke();
      ctx.restore();

      // Recessed 10x10 subtle checkerboard cells
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? world.boardCellA : world.boardCellB;
          ctx.fillRect(b.x + c * b.cell + 0.5, b.y + r * b.cell + 0.5, b.cell - 1, b.cell - 1);
        }
      }
    }

    _drawSidebarBase(ctx, world, L) {
      // Glowing blue Hold Slot (matching Microsoft Gravity Blocks!)
      const h = L.hold;
      const highlightHold = this.drag && this.drag.overHold;
      ctx.save();
      this._roundRect(ctx, h.x, h.y, h.w, h.h, 12);
      const hg = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
      hg.addColorStop(0, highlightHold ? "#2563eb" : "#1d4ed8");
      hg.addColorStop(1, highlightHold ? "#1e40af" : "#172554");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.lineWidth = highlightHold ? 4 : 3;
      ctx.strokeStyle = highlightHold ? "#fde047" : "#38bdf8";
      ctx.shadowColor = highlightHold ? "#fde047" : "#38bdf8";
      ctx.shadowBlur = highlightHold ? 16 : 10;
      ctx.stroke();
      ctx.restore();

      // Subtle Hold label when empty
      if (!this.engine.hold) {
        ctx.save();
        ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
        ctx.font = `800 ${Math.max(11, Math.round(L.board.cell * 0.28))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(GB.t(this.engine.settings.lang, "hold").toUpperCase(), h.x + h.w / 2, h.y + h.h / 2);
        ctx.restore();
      }

      // Recessed 3-piece tray panel
      const tr = L.trayRect;
      ctx.save();
      this._roundRect(ctx, tr.x, tr.y, tr.w, tr.h, 12);
      ctx.fillStyle = world.sidebarBg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = world.frameDark;
      ctx.stroke();
      ctx.restore();
    }

    _renderAmbient(world, dt) {
      const ctx = this.bgCtx;
      const w = this.bgCanvas.width / this.dpr;
      const h = this.bgCanvas.height / this.dpr;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, w, h);

      for (const p of this.ambient) {
        if (world.particleType === "snow" || world.particleType === "petal" || world.particleType === "leaf") {
          p.y += 0.00035 + p.r * 0.00005;
          p.x += Math.sin(this.time * 1.4 + p.phase) * 0.00025;
        } else if (world.particleType === "bubble" || world.particleType === "ember") {
          p.y -= 0.0004 + p.r * 0.00006;
          p.x += Math.sin(this.time * 1.6 + p.phase) * 0.0002;
        } else {
          p.x += p.vx;
          p.y += p.vy;
        }
        if (p.y > 1.04) { p.y = -0.04; p.x = Math.random(); }
        if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
        if (p.x > 1.04) p.x = -0.04;
        if (p.x < -0.04) p.x = 1.04;

        const px = p.x * w;
        const py = p.y * h;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4 + p.phase);
        ctx.fillStyle = world.particleColor;
        ctx.globalAlpha = world.particleType === "firefly" || world.particleType === "star" ? 0.25 + pulse * 0.75 : 0.55;
        ctx.beginPath();
        if (world.particleType === "petal") {
          ctx.ellipse(px, py, p.r * 1.4, p.r * 0.8, this.time + p.phase, 0, Math.PI * 2);
        } else {
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  GB.GravityRenderer = GravityRenderer;
})(window);
