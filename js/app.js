(function (global) {
  const GB = (global.GB = global.GB || {});

  class GravityBlocksApp {
    constructor() {
      this.engine = new GB.GravityBlocksEngine();
      this.engine.load();

      this.audio = new GB.SoundEngine();
      this.audio.sfxEnabled = this.engine.settings.sfx;

      this.activeCup = GB.getWorld(this.engine.settings.worldId).cup;
      this.toastTimer = null;

      this.renderer = new GB.GravityRenderer(
        document.getElementById("playfield"),
        document.getElementById("bgParticles"),
        this.engine,
        this.audio,
        {
          onStateChange: (res) => this.onStateChange(res)
        }
      );

      this._bindUI();
      this.applyWorld(this.engine.settings.worldId, false);
      this.applyLanguage();
      this.updateHUD();
      this.renderer.resize();

      window.addEventListener("resize", () => this.renderer.resize());
      window.addEventListener("orientationchange", () => setTimeout(() => this.renderer.resize(), 120));

      this._lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this._lastTime) / 1000);
        this._lastTime = now;
        this.renderer.render(dt);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    _bindUI() {
      document.getElementById("menuBtn").addEventListener("click", () => {
        this.audio.click();
        this.openModal("menuModal");
      });
      document.getElementById("worldsBtn").addEventListener("click", () => {
        this.audio.click();
        this.openWorlds();
      });
      document.getElementById("missionsBtn").addEventListener("click", () => {
        this.audio.click();
        this.renderMissionsModal();
        this.openModal("missionsModal");
      });
      document.getElementById("fsBtn").addEventListener("click", () => {
        this.audio.click();
        this.toggleFullscreen();
      });
      document.getElementById("gravityBtn").addEventListener("click", () => {
        if (this.engine.gravityCharges <= 0 || this.renderer.gravityWave || this.engine.gameOver) return;
        const gravRes = this.engine.activateGravityCharge();
        if (gravRes) {
          this.renderer.triggerGravityAnimation(gravRes);
          this.onStateChange(gravRes);
        }
      });

      // Click outside modal card closes modal (except Game Over)
      ["menuModal", "worldsModal", "missionsModal", "helpModal"].forEach((id) => {
        const el = document.getElementById(id);
        el.addEventListener("click", (e) => {
          if (e.target === el) this.closeModals();
        });
      });

      // Keyboard shortcut: G or Space triggers Gravity Charge if ready; Esc closes modals
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.closeModals();
        if ((e.key === "g" || e.key === "G") && !document.querySelector(".modal-backdrop.open")) {
          document.getElementById("gravityBtn").click();
        }
      });
    }

    onStateChange(res) {
      this.updateHUD();
      if (res && res.completedMissions && res.completedMissions.length) {
        for (const m of res.completedMissions) {
          this.showToast(GB.t(this.engine.settings.lang, "missionDone", { xp: m.xp }));
        }
      }
      if (this.engine.gameOver) {
        setTimeout(() => this.showGameOver(), 550);
      }
    }

    updateHUD() {
      const e = this.engine;
      const lang = e.settings.lang;
      const world = GB.getWorld(e.settings.worldId);

      document.getElementById("xpLevelBadge").textContent = e.xpLevel;
      document.getElementById("levelLabel").textContent = GB.t(lang, "level", { n: e.level });
      document.getElementById("xpShortLabel").textContent = GB.t(lang, "xpShort", { n: e.xp });

      const remaining = Math.max(0, e.levelGoal - e.levelGems);
      const pct = Math.min(100, Math.round((e.levelGems / e.levelGoal) * 100));
      document.getElementById("levelBarFill").style.width = `${Math.max(6, pct)}%`;
      document.getElementById("levelBarText").textContent = `◆ ${GB.t(lang, "moreToComplete", { n: remaining })}`;

      document.getElementById("multBadge").textContent = GB.t(lang, "multiplier", { n: e.multiplier });
      document.getElementById("scoreValue").textContent = e.score.toLocaleString();
      document.getElementById("worldPill").textContent = `🗺️ ${world.name[lang] || world.name.en}`;

      // Gravity Charge button + 3 charge pips
      const gBtn = document.getElementById("gravityBtn");
      const ready = e.gravityCharges > 0;
      gBtn.classList.toggle("ready", ready);
      document.getElementById("gravityBtnLabel").textContent = ready
        ? GB.t(lang, "useGravityCharge")
        : GB.t(lang, "chargeGravityHint");

      for (let i = 0; i < GB.MAX_CHARGES; i++) {
        const pip = document.getElementById(`pip${i}`);
        const fill = pip.querySelector(".pip-fill");
        if (i < e.gravityCharges) {
          pip.classList.add("full");
          fill.style.width = "100%";
        } else if (i === e.gravityCharges) {
          pip.classList.remove("full");
          fill.style.width = `${Math.round((e.gravityProgress / GB.GEMS_PER_CHARGE) * 100)}%`;
        } else {
          pip.classList.remove("full");
          fill.style.width = "0%";
        }
      }

      // 3 Mission indicator pips
      for (let i = 0; i < 3; i++) {
        const m = e.missions[i];
        document.getElementById(`mdot${i}`).classList.toggle("has-progress", !!(m && m.progress > 0));
      }

      // Audio toggle labels inside Menu
      const onStr = GB.t(lang, "on");
      const offStr = GB.t(lang, "off");
      const sfxBtn = document.getElementById("sfxToggleBtn");
      sfxBtn.textContent = `🔊 ${GB.t(lang, "sfx")}: ${e.settings.sfx ? onStr : offStr}`;
      sfxBtn.classList.toggle("active", e.settings.sfx);

      const musBtn = document.getElementById("musicToggleBtn");
      musBtn.textContent = `🎵 ${GB.t(lang, "music")}: ${this.audio.musicEnabled ? onStr : offStr}`;
      musBtn.classList.toggle("active", this.audio.musicEnabled);
    }

    applyWorld(worldId, save = true) {
      const w = GB.getWorld(worldId);
      this.engine.settings.worldId = w.id;
      this.activeCup = w.cup;
      document.getElementById("worldBg").style.backgroundImage = `url("${w.bg}")`;
      const root = document.documentElement.style;
      root.setProperty("--frame-outer", w.frameOuter);
      root.setProperty("--frame-mid", w.frameMid);
      root.setProperty("--frame-dark", w.frameDark);
      this.renderer.spriteCache.clear();
      if (save) this.engine.save();
      this.updateHUD();
    }

    applyLanguage() {
      const lang = this.engine.settings.lang;
      document.documentElement.lang = lang;
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        el.textContent = GB.t(lang, el.dataset.i18n);
      });
      document.querySelectorAll("[data-lang]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.lang === lang);
      });
      // Populate rules list
      const rules = (GB.I18N[lang] || GB.I18N.en).rules;
      const ul = document.getElementById("rulesList");
      ul.innerHTML = rules.map((r) => `<li>${r}</li>`).join("");
      this.updateHUD();
    }

    setLang(lang) {
      this.audio.click();
      this.engine.settings.lang = lang;
      this.engine.save();
      this.applyLanguage();
      if (document.getElementById("worldsModal").classList.contains("open")) this.renderWorldsModal();
      if (document.getElementById("missionsModal").classList.contains("open")) this.renderMissionsModal();
    }

    toggleSfx() {
      this.engine.settings.sfx = !this.engine.settings.sfx;
      this.audio.sfxEnabled = this.engine.settings.sfx;
      this.engine.save();
      if (this.engine.settings.sfx) this.audio.click();
      this.updateHUD();
    }

    toggleMusic() {
      this.audio.click();
      this.audio.setMusic(!this.audio.musicEnabled);
      this.engine.settings.music = this.audio.musicEnabled;
      this.engine.save();
      this.updateHUD();
    }

    openModal(id) {
      this.closeModals();
      document.getElementById(id).classList.add("open");
    }

    closeModals() {
      document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.remove("open"));
    }

    openWorlds() {
      this.renderWorldsModal();
      this.openModal("worldsModal");
    }

    renderWorldsModal() {
      const lang = this.engine.settings.lang;
      const curId = this.engine.settings.worldId;

      // Render 3 Mario Kart-style Cup Tabs
      const tabsEl = document.getElementById("cupTabs");
      tabsEl.innerHTML = "";
      GB.CUPS.forEach((cup) => {
        const btn = document.createElement("button");
        btn.className = `cup-tab ${cup.id === this.activeCup ? "active" : ""}`;
        btn.innerHTML = `
          <div class="cup-tab-title"><span>${cup.icon}</span><span>${cup.name[lang] || cup.name.en}</span></div>
          <div class="cup-tab-desc">${cup.desc[lang] || cup.desc.en}</div>
        `;
        btn.onclick = () => {
          this.audio.click();
          this.activeCup = cup.id;
          this.renderWorldsModal();
        };
        tabsEl.appendChild(btn);
      });

      // Render the 4 worlds in the selected Cup
      const gridEl = document.getElementById("worldsGrid");
      gridEl.innerHTML = "";
      const worlds = GB.WORLDS.filter((w) => w.cup === this.activeCup);
      worlds.forEach((w) => {
        const selected = w.id === curId;
        const card = document.createElement("div");
        card.className = `world-card ${selected ? "selected" : ""}`;
        const swatches = w.tiles.map((t) => `<span class="swatch" style="background:${t.face}"></span>`).join("");
        card.innerHTML = `
          <img class="world-thumb" src="${w.thumb}" alt="${w.name[lang] || w.name.en}" />
          <span class="world-tag">${w.tag[lang] || w.tag.en}</span>
          ${selected ? `<span class="world-check">✓ ${GB.t(lang, "activeWorld")}</span>` : ""}
          <div class="world-info">
            <div class="world-name">${w.name[lang] || w.name.en}</div>
            <div class="world-swatches">${swatches}</div>
          </div>
        `;
        card.onclick = () => {
          this.audio.holdSwap();
          this.applyWorld(w.id, true);
          this.renderWorldsModal();
          setTimeout(() => this.closeModals(), 180);
        };
        gridEl.appendChild(card);
      });
    }

    renderMissionsModal() {
      const lang = this.engine.settings.lang;
      const mDict = (GB.I18N[lang] || GB.I18N.en).missionTypes;
      const list = document.getElementById("missionsList");
      list.innerHTML = this.engine.missions.map((m) => {
        const title = (mDict[m.type] || m.type).replace("{target}", m.target);
        const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
        return `
          <div class="mission-item">
            <div class="mission-top">
              <span>${title}</span>
              <span style="color:#fde047;">${m.progress} / ${m.target} • +${m.xp} XP</span>
            </div>
            <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join("");
    }

    openHowToPlay() {
      this.audio.click();
      this.openModal("helpModal");
    }

    confirmNewGame() {
      this.audio.click();
      this.engine.resetGame(true);
      this.renderer.drag = null;
      this.renderer.fallingBlocks = [];
      this.renderer.gravityWave = null;
      this.updateHUD();
      this.closeModals();
    }

    showGameOver() {
      const lang = this.engine.settings.lang;
      document.getElementById("goTitle").textContent = GB.t(lang, "gameOverTitle");
      document.getElementById("goBody").textContent = GB.t(lang, "gameOverBody", {
        score: this.engine.score.toLocaleString(),
        best: this.engine.bestScore.toLocaleString()
      });
      this.openModal("gameOverModal");
    }

    restartAfterGameOver() {
      this.confirmNewGame();
    }

    toggleFullscreen() {
      const docEl = document.documentElement;
      if (!document.fullscreenElement) {
        if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
      } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      }
    }

    showToast(msg) {
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.classList.add("show");
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    GB.app = new GravityBlocksApp();
  });
})(window);
