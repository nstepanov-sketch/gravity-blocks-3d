(function (global) {
  const GB = (global.GB = global.GB || {});

  const BOARD_SIZE = 10;
  const MAX_CHARGES = 3;
  const GEMS_PER_CHARGE = 5;
  const SAVE_KEY = "gb_santi_classic_v2";

  // Classic Microsoft Gravity Blocks polyominoes (no rotation)
  const SHAPES = [
    // Weight controls draw frequency
    { id: "dot", w: 7, cells: [[0,0]] },
    { id: "h2", w: 8, cells: [[0,0],[0,1]] },
    { id: "v2", w: 8, cells: [[0,0],[1,0]] },
    { id: "h3", w: 8, cells: [[0,0],[0,1],[0,2]] },
    { id: "v3", w: 8, cells: [[0,0],[1,0],[2,0]] },
    { id: "h4", w: 6, cells: [[0,0],[0,1],[0,2],[0,3]] },
    { id: "v4", w: 6, cells: [[0,0],[1,0],[2,0],[3,0]] },
    { id: "h5", w: 4, cells: [[0,0],[0,1],[0,2],[0,3],[0,4]] },
    { id: "v5", w: 4, cells: [[0,0],[1,0],[2,0],[3,0],[4,0]] },
    { id: "sq2", w: 9, cells: [[0,0],[0,1],[1,0],[1,1]] },
    { id: "sq3", w: 3, cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]] },
    // Small corners (3 cells)
    { id: "c3_tl", w: 6, cells: [[0,0],[0,1],[1,0]] },
    { id: "c3_tr", w: 6, cells: [[0,0],[0,1],[1,1]] },
    { id: "c3_bl", w: 6, cells: [[0,0],[1,0],[1,1]] },
    { id: "c3_br", w: 6, cells: [[0,1],[1,0],[1,1]] },
    // L / J tetrominoes
    { id: "l4_a", w: 5, cells: [[0,0],[1,0],[2,0],[2,1]] },
    { id: "l4_b", w: 5, cells: [[0,1],[1,1],[2,1],[2,0]] },
    { id: "l4_c", w: 5, cells: [[0,0],[0,1],[0,2],[1,0]] },
    { id: "l4_d", w: 5, cells: [[0,0],[0,1],[0,2],[1,2]] },
    // T tetrominoes
    { id: "t4_d", w: 5, cells: [[0,0],[0,1],[0,2],[1,1]] },
    { id: "t4_u", w: 5, cells: [[1,0],[1,1],[1,2],[0,1]] },
    { id: "t4_r", w: 4, cells: [[0,0],[1,0],[2,0],[1,1]] },
    { id: "t4_l", w: 4, cells: [[0,1],[1,1],[2,1],[1,0]] },
    // S / Z tetrominoes
    { id: "s4", w: 4, cells: [[0,1],[0,2],[1,0],[1,1]] },
    { id: "z4", w: 4, cells: [[0,0],[0,1],[1,1],[1,2]] },
    // Plus (signature Microsoft Gravity Blocks shape!)
    { id: "plus", w: 5, cells: [[0,1],[1,0],[1,1],[1,2],[2,1]] },
    // Big 3x3 L-corners
    { id: "L5_a", w: 3, cells: [[0,0],[1,0],[2,0],[2,1],[2,2]] },
    { id: "L5_b", w: 3, cells: [[0,2],[1,2],[2,2],[2,1],[2,0]] },
    { id: "L5_c", w: 3, cells: [[0,0],[0,1],[0,2],[1,0],[2,0]] },
    { id: "L5_d", w: 3, cells: [[0,0],[0,1],[0,2],[1,2],[2,2]] }
  ];

  const TOTAL_WEIGHT = SHAPES.reduce((s, x) => s + x.w, 0);

  function pickShape(maxCells) {
    for (let tries = 0; tries < 10; tries++) {
      let r = Math.random() * TOTAL_WEIGHT;
      for (const sh of SHAPES) {
        r -= sh.w;
        if (r <= 0) {
          if (!maxCells || sh.cells.length <= maxCells) return sh;
          break;
        }
      }
    }
    return SHAPES[0];
  }

  let nextPieceUid = 1;

  function createPiece(level, forceSimple) {
    const sh = pickShape(forceSimple ? 4 : null);
    const colorIdx = Math.floor(Math.random() * 3);
    const maxR = Math.max(...sh.cells.map((c) => c[0]));
    const maxC = Math.max(...sh.cells.map((c) => c[1]));
    const cells = sh.cells.map(([r, c]) => ({ r, c, gem: false, bomb: false, vine: 0 }));

    // Embed 1 (or occasionally 2 on big shapes) Diamond Jewels
    const gemChance = sh.cells.length === 1 ? 0.45 : 0.72;
    if (Math.random() < gemChance) {
      const idx = Math.floor(Math.random() * cells.length);
      cells[idx].gem = true;
      if (cells.length >= 5 && Math.random() < 0.35) {
        const idx2 = (idx + 2) % cells.length;
        cells[idx2].gem = true;
      }
    }
    // Occasional Bomb on level >= 2
    if (level >= 2 && cells.length >= 3 && Math.random() < 0.14) {
      const candidates = cells.filter((x) => !x.gem);
      if (candidates.length) {
        candidates[Math.floor(Math.random() * candidates.length)].bomb = true;
      }
    }
    // Occasional Vine on level >= 3
    if (level >= 3 && cells.length >= 4 && Math.random() < Math.min(0.22, 0.06 + level * 0.02)) {
      const candidates = cells.filter((x) => !x.gem && !x.bomb);
      if (candidates.length) {
        candidates[Math.floor(Math.random() * candidates.length)].vine = 1;
      }
    }

    return {
      uid: nextPieceUid++,
      shapeId: sh.id,
      rows: maxR + 1,
      cols: maxC + 1,
      colorIdx,
      cells
    };
  }

  const MISSION_TEMPLATES = [
    { type: "clear_lines", targets: [4, 6, 10], xp: [50, 75, 110] },
    { type: "collect_gems", targets: [6, 10, 15], xp: [60, 85, 120] },
    { type: "double_clear", targets: [1, 2, 3], xp: [70, 100, 140] },
    { type: "use_gravity", targets: [1, 2, 3], xp: [60, 90, 130] },
    { type: "score_points", targets: [500, 1500, 3000], xp: [65, 95, 140] }
  ];

  function createMission(tierIdx, excludeTypes) {
    const pool = MISSION_TEMPLATES.filter((m) => !excludeTypes.includes(m.type));
    const tpl = pool[Math.floor(Math.random() * pool.length)] || MISSION_TEMPLATES[0];
    const t = Math.min(2, Math.max(0, tierIdx));
    return {
      id: "m_" + Math.random().toString(36).slice(2, 8),
      type: tpl.type,
      target: tpl.targets[t],
      progress: 0,
      xp: tpl.xp[t],
      done: false
    };
  }

  class GravityBlocksEngine {
    constructor() {
      this.size = BOARD_SIZE;
      this.settings = {
        lang: "ru",
        worldId: "skyspring",
        blockStyle: "crystal",
        sfx: true,
        musicMode: "cup"
      };
      this.bestScore = 0;
      this.xp = 0;
      this.xpLevel = 1;
      this.resetGame(false, false);
    }

    levelGemTarget(lvl) {
      return 8 + lvl * 2; // Level 1 = 10, Level 2 = 12, etc.
    }

    xpForNextLevel(xpLvl) {
      return 150 + (xpLvl - 1) * 100;
    }

    resetGame(keepMeta = true, persist = true) {
      if (!keepMeta) {
        this.bestScore = this.bestScore || 0;
        this.xp = this.xp || 0;
        this.xpLevel = this.xpLevel || 1;
      }
      this.board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
      this.score = 0;
      this.level = 1;
      this.levelGems = 0;
      this.levelGoal = this.levelGemTarget(1);
      this.multiplier = 1;
      this.dryStreak = 0;
      this.gravityCharges = 1; // Start with 1 ready charge so player can feel the signature twist early!
      this.gravityProgress = 0;
      this.gameOver = false;

      // Seed a few welcoming starter blocks at the bottom with 2 Jewels so the board feels alive immediately
      this._seedStarterBoard();

      // Starting Hold piece (1x4 vertical bar, matching classic feel!)
      this.hold = {
        uid: nextPieceUid++,
        shapeId: "v4",
        rows: 4,
        cols: 1,
        colorIdx: 0,
        cells: [
          { r: 0, c: 0, gem: false, bomb: false, vine: 0 },
          { r: 1, c: 0, gem: false, bomb: false, vine: 0 },
          { r: 2, c: 0, gem: true, bomb: false, vine: 0 },
          { r: 3, c: 0, gem: false, bomb: false, vine: 0 }
        ]
      };
      this.tray = [createPiece(1, true), createPiece(1, false), createPiece(1, true)];
      this.missions = [];
      for (let i = 0; i < 3; i++) {
        this.missions.push(createMission(0, this.missions.map((m) => m.type)));
      }
      if (persist) this.save();
    }

    _seedStarterBoard() {
      // Gentle scattered foundation along bottom 3 rows with gaps (never a full row)
      const pattern = [
        [9, 0, 0, false], [9, 1, 0, true], [9, 2, 0, false], [9, 4, 1, false], [9, 5, 1, true], [9, 7, 2, false], [9, 8, 2, false],
        [8, 1, 0, false], [8, 2, 1, false], [8, 5, 1, false], [8, 7, 2, false],
        [7, 5, 2, true]
      ];
      for (const [r, c, col, gem] of pattern) {
        this.board[r][c] = { colorIdx: col, gem, bomb: false, vine: 0 };
      }
    }

    canPlace(piece, baseR, baseC) {
      if (!piece) return false;
      for (const cell of piece.cells) {
        const r = baseR + cell.r;
        const c = baseC + cell.c;
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
        if (this.board[r][c] !== null) return false;
      }
      return true;
    }

    canFitAnywhere(piece) {
      if (!piece) return false;
      for (let r = 0; r <= BOARD_SIZE - piece.rows; r++) {
        for (let c = 0; c <= BOARD_SIZE - piece.cols; c++) {
          if (this.canPlace(piece, r, c)) return true;
        }
      }
      return false;
    }

    previewClear(piece, baseR, baseC) {
      if (!this.canPlace(piece, baseR, baseC)) return { rows: [], cols: [] };
      const occ = new Set(piece.cells.map((x) => `${baseR + x.r},${baseC + x.c}`));
      const rows = [];
      const cols = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        let full = true;
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (!this.board[r][c] && !occ.has(`${r},${c}`)) { full = false; break; }
        }
        if (full) rows.push(r);
      }
      for (let c = 0; c < BOARD_SIZE; c++) {
        let full = true;
        for (let r = 0; r < BOARD_SIZE; r++) {
          if (!this.board[r][c] && !occ.has(`${r},${c}`)) { full = false; break; }
        }
        if (full) cols.push(c);
      }
      return { rows, cols };
    }

    swapWithHold(trayIndex) {
      if (trayIndex < 0 || trayIndex >= 3 || !this.tray[trayIndex]) return false;
      const incoming = this.tray[trayIndex];
      const prevHold = this.hold;
      this.hold = incoming;
      this.tray[trayIndex] = prevHold;
      // If all tray slots are now null, refill
      if (this.tray.every((p) => p === null)) {
        this._refillTray();
      }
      this._checkGameOver();
      this.save();
      return true;
    }

    placePiece(source, trayIndex, baseR, baseC) {
      const piece = source === "hold" ? this.hold : this.tray[trayIndex];
      if (!piece || !this.canPlace(piece, baseR, baseC)) return null;

      // Commit piece onto board
      const placedCells = [];
      for (const cell of piece.cells) {
        const r = baseR + cell.r;
        const c = baseC + cell.c;
        this.board[r][c] = {
          colorIdx: piece.colorIdx,
          gem: !!cell.gem,
          bomb: !!cell.bomb,
          vine: cell.vine || 0
        };
        placedCells.push({ r, c, colorIdx: piece.colorIdx });
      }

      // Placement score
      const placePts = piece.cells.length * 2 * this.multiplier;
      this.score += placePts;

      const clearResult = this._resolveLineClears(false);

      if (clearResult.linesCleared === 0) {
        this.dryStreak++;
        if (this.dryStreak >= 3) {
          this.multiplier = 1;
        }
      } else {
        this.dryStreak = 0;
      }

      // ORIGINAL GRAVITY BLOCKS RULE: Immediately refill the used slot from the top "Next" box!
      const refilledSlot = source === "hold" ? -1 : trayIndex;
      if (source === "hold") {
        this.hold = this._spawnNextPiece();
      } else {
        this.tray[trayIndex] = this.hold || this._spawnNextPiece();
        this.hold = this._spawnNextPiece();
      }

      // Ensure all 3 slots remain populated
      for (let i = 0; i < 3; i++) {
        if (!this.tray[i]) this.tray[i] = this._spawnNextPiece();
      }

      this._updateMission("score_points", clearResult.pointsEarned + placePts, true);
      if (this.score > this.bestScore) this.bestScore = this.score;

      this._checkGameOver();
      this.save();

      return {
        placedCells,
        placePts,
        refilledSlot,
        ...clearResult,
        gameOver: this.gameOver
      };
    }

    _spawnNextPiece() {
      const emptyCount = this._countEmpty();
      const tight = emptyCount < 28;
      let next = createPiece(this.level, tight);
      // If all 3 current tray pieces struggle to fit on a packed board, bias Next toward a helpful compact piece
      const activeFit = this.tray.some((p) => p && this.canFitAnywhere(p));
      if (!activeFit && emptyCount > 0 && !this.canFitAnywhere(next)) {
        next = {
          uid: nextPieceUid++,
          shapeId: "dot",
          rows: 1,
          cols: 1,
          colorIdx: Math.floor(Math.random() * 3),
          cells: [{ r: 0, c: 0, gem: true, bomb: false, vine: 0 }]
        };
      }
      return next;
    }

    _refillTray() {
      for (let i = 0; i < 3; i++) {
        this.tray[i] = this._spawnNextPiece();
      }
    }

    _countEmpty() {
      let n = 0;
      for (let r = 0; r < BOARD_SIZE; r++)
        for (let c = 0; c < BOARD_SIZE; c++)
          if (!this.board[r][c]) n++;
      return n;
    }

    _resolveLineClears(isCascade) {
      const fullRows = [];
      const fullCols = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        if (this.board[r].every((cell) => cell !== null)) fullRows.push(r);
      }
      for (let c = 0; c < BOARD_SIZE; c++) {
        let full = true;
        for (let r = 0; r < BOARD_SIZE; r++) {
          if (!this.board[r][c]) { full = false; break; }
        }
        if (full) fullCols.push(c);
      }

      const linesCleared = fullRows.length + fullCols.length;
      if (linesCleared === 0) {
        return {
          linesCleared: 0,
          fullRows: [],
          fullCols: [],
          clearedCells: [],
          bombBlasts: [],
          gemsCollected: [],
          vinesCleared: 0,
          pointsEarned: 0,
          leveledUp: false,
          completedMissions: []
        };
      }

      // Collect target cells
      const targetSet = new Set();
      for (const r of fullRows) for (let c = 0; c < BOARD_SIZE; c++) targetSet.add(`${r},${c}`);
      for (const c of fullCols) for (let r = 0; r < BOARD_SIZE; r++) targetSet.add(`${r},${c}`);

      // Detect bombs inside cleared lines -> expand 3x3!
      const bombBlasts = [];
      const bombExtra = new Set();
      for (const key of targetSet) {
        const [r, c] = key.split(",").map(Number);
        const cell = this.board[r][c];
        if (cell && cell.bomb) {
          bombBlasts.push({ r, c });
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && this.board[nr][nc]) {
                bombExtra.add(`${nr},${nc}`);
              }
            }
          }
        }
      }

      const clearedCells = [];
      const gemsCollected = [];
      let vinesCleared = 0;

      // Process line targets (vines take 1 hit unless also hit by a bomb!)
      const allKeys = new Set([...targetSet, ...bombExtra]);
      for (const key of allKeys) {
        const [r, c] = key.split(",").map(Number);
        const cell = this.board[r][c];
        if (!cell) continue;
        const fromBomb = bombExtra.has(key);
        if (cell.vine > 0 && !fromBomb) {
          cell.vine -= 1;
          vinesCleared++;
          clearedCells.push({ r, c, colorIdx: cell.colorIdx, vineOnly: true });
        } else {
          if (cell.vine > 0) vinesCleared++;
          if (cell.gem) gemsCollected.push({ r, c });
          clearedCells.push({ r, c, colorIdx: cell.colorIdx, vineOnly: false, fromBomb });
          this.board[r][c] = null;
        }
      }

      // Multiplier ramp
      this.multiplier = Math.min(25, this.multiplier + linesCleared + (isCascade ? 2 : 0));

      const baseLinePts = linesCleared * 40 + (linesCleared >= 2 ? (linesCleared - 1) * 55 : 0);
      const gemPts = gemsCollected.length * 25;
      const bombPts = bombBlasts.length * 60;
      const pointsEarned = (baseLinePts + gemPts + bombPts) * this.multiplier;
      this.score += pointsEarned;

      // Apply gems -> Level Progress & Gravity Charge!
      let leveledUp = false;
      for (let i = 0; i < gemsCollected.length; i++) {
        this.levelGems++;
        if (this.gravityCharges < MAX_CHARGES) {
          this.gravityProgress++;
          if (this.gravityProgress >= GEMS_PER_CHARGE) {
            this.gravityProgress = 0;
            this.gravityCharges++;
          }
        }
        if (this.levelGems >= this.levelGoal) {
          this.levelGems = 0;
          this.level++;
          this.levelGoal = this.levelGemTarget(this.level);
          leveledUp = true;
          this._addXp(100);
          // Bonus: grant +1 gravity charge on level up if not full!
          if (this.gravityCharges < MAX_CHARGES) this.gravityCharges++;
        }
      }

      // Missions
      const completedMissions = [];
      completedMissions.push(...this._updateMission("clear_lines", linesCleared));
      if (gemsCollected.length) completedMissions.push(...this._updateMission("collect_gems", gemsCollected.length));
      if (linesCleared >= 2) completedMissions.push(...this._updateMission("double_clear", 1));
      if (vinesCleared) completedMissions.push(...this._updateMission("clear_vines", vinesCleared));

      return {
        linesCleared,
        fullRows,
        fullCols,
        clearedRows: fullRows,
        clearedCols: fullCols,
        clearedCells,
        bombBlasts,
        gemsCollected,
        vinesCleared,
        pointsEarned,
        leveledUp,
        completedMissions
      };
    }

    activateGravityCharge() {
      if (this.gravityCharges <= 0) return null;
      this.gravityCharges--;

      // Drop all unlocked blocks downward per column; Vine blocks stay locked as shelves!
      const dropMoves = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        let writeRow = BOARD_SIZE - 1;
        for (let r = BOARD_SIZE - 1; r >= 0; r--) {
          const cell = this.board[r][c];
          if (!cell) continue;
          if (cell.vine > 0) {
            // Locked in place! Everything above must stop above this vine cell
            writeRow = r - 1;
          } else {
            if (r !== writeRow) {
              this.board[writeRow][c] = cell;
              this.board[r][c] = null;
              dropMoves.push({ fromR: r, toR: writeRow, c, cell });
            }
            writeRow--;
          }
        }
      }

      // Resolve chained cascades (if clearing lines creates new space or triggers another clear)
      const cascades = [];
      let totalPoints = 0;
      let anyLeveledUp = false;
      const completedMissions = this._updateMission("use_gravity", 1);

      let stepClear = this._resolveLineClears(true);
      while (stepClear.linesCleared > 0) {
        cascades.push(stepClear);
        totalPoints += stepClear.pointsEarned;
        if (stepClear.leveledUp) anyLeveledUp = true;
        completedMissions.push(...stepClear.completedMissions);

        // After cascade clears, settle unlocked blocks once more to allow multi-wave cascades!
        const subMoves = [];
        for (let c = 0; c < BOARD_SIZE; c++) {
          let w = BOARD_SIZE - 1;
          for (let r = BOARD_SIZE - 1; r >= 0; r--) {
            const cell = this.board[r][c];
            if (!cell) continue;
            if (cell.vine > 0) { w = r - 1; }
            else {
              if (r !== w) {
                this.board[w][c] = cell;
                this.board[r][c] = null;
                subMoves.push({ fromR: r, toR: w, c, cell });
              }
              w--;
            }
          }
        }
        stepClear.subMoves = subMoves;
        if (subMoves.length === 0) break;
        stepClear = this._resolveLineClears(true);
      }

      this._updateMission("score_points", totalPoints, true);
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.dryStreak = 0;
      this._checkGameOver();
      this.save();

      return {
        dropMoves,
        cascades,
        totalPoints,
        leveledUp: anyLeveledUp,
        completedMissions,
        gameOver: this.gameOver
      };
    }

    _updateMission(type, amount, silent) {
      const done = [];
      for (let i = 0; i < this.missions.length; i++) {
        const m = this.missions[i];
        if (m.type === type && !m.done) {
          m.progress = Math.min(m.target, m.progress + amount);
          if (m.progress >= m.target) {
            m.done = true;
            this._addXp(m.xp);
            done.push({ ...m });
            // Replace with a fresh mission
            const activeTypes = this.missions.map((x) => x.type);
            const tier = Math.min(2, Math.floor((this.xpLevel - 1) / 2));
            this.missions[i] = createMission(tier, activeTypes);
          }
        }
      }
      return done;
    }

    _addXp(amount) {
      this.xp += amount;
      while (this.xp >= this.xpForNextLevel(this.xpLevel)) {
        this.xp -= this.xpForNextLevel(this.xpLevel);
        this.xpLevel++;
      }
    }

    _checkGameOver() {
      const available = [...this.tray.filter(Boolean)];
      if (this.hold) available.push(this.hold);
      const anyFits = available.some((p) => this.canFitAnywhere(p));
      // Can still save yourself if you have a Gravity Charge!
      this.gameOver = !anyFits && this.gravityCharges <= 0;
    }

    save() {
      try {
        const payload = {
          settings: this.settings,
          bestScore: this.bestScore,
          xp: this.xp,
          xpLevel: this.xpLevel,
          board: this.board,
          score: this.score,
          level: this.level,
          levelGems: this.levelGems,
          levelGoal: this.levelGoal,
          multiplier: this.multiplier,
          dryStreak: this.dryStreak,
          gravityCharges: this.gravityCharges,
          gravityProgress: this.gravityProgress,
          gameOver: this.gameOver,
          hold: this.hold,
          tray: this.tray,
          missions: this.missions
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch {}
    }

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || !Array.isArray(d.board) || d.board.length !== BOARD_SIZE) return false;
        this.settings = { ...this.settings, ...(d.settings || {}) };
        this.bestScore = d.bestScore || 0;
        this.xp = d.xp || 0;
        this.xpLevel = d.xpLevel || 1;
        this.board = d.board;
        this.score = d.score || 0;
        this.level = d.level || 1;
        this.levelGems = d.levelGems || 0;
        this.levelGoal = d.levelGoal || this.levelGemTarget(this.level);
        this.multiplier = d.multiplier || 1;
        this.dryStreak = d.dryStreak || 0;
        this.gravityCharges = typeof d.gravityCharges === "number" ? d.gravityCharges : 1;
        this.gravityProgress = d.gravityProgress || 0;
        this.gameOver = !!d.gameOver;
        this.hold = d.hold || this._spawnNextPiece();
        this.tray = Array.isArray(d.tray) && d.tray.length === 3
          ? d.tray.map((p) => p || this._spawnNextPiece())
          : [this._spawnNextPiece(), this._spawnNextPiece(), this._spawnNextPiece()];
        this.missions = Array.isArray(d.missions) && d.missions.length === 3 ? d.missions : this.missions;
        this._checkGameOver();
        return true;
      } catch {
        return false;
      }
    }
  }

  GB.GravityBlocksEngine = GravityBlocksEngine;
  GB.BOARD_SIZE = BOARD_SIZE;
  GB.MAX_CHARGES = MAX_CHARGES;
  GB.GEMS_PER_CHARGE = GEMS_PER_CHARGE;
})(window);
