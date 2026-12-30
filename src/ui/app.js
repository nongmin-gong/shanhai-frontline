/* Main UI Controller, Unified Drag-and-Drop, Animations, Inspector & Coach for 山海诡线 */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const COACH_KEY = 'shanhai_frontline_coach_done_v1';
  const BRIEFED_KEY = 'shanhai_frontline_briefed_v1';

  const NODE_META = {
    battle: { icon: '⚔️', label: '妖氛遭遇' },
    elite: { icon: '💀', label: '凶煞精英' },
    campfire: { icon: '🔥', label: '祭坛休整' },
    event: { icon: '❓', label: '山海奇遇' },
    shop: { icon: '🏮', label: '鬼市商铺' },
    boss: { icon: '👁️', label: '境主决战' }
  };

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  class GameApp {
    constructor() {
      this.topBar = document.getElementById('top-bar');
      this.stage = document.getElementById('stage');
      this.fxLayer = document.getElementById('fx-layer');
      this.modalRoot = document.getElementById('modal-root');
      this.appRoot = document.getElementById('app');
      this.audioPopover = document.getElementById('audio-popover');
      this.portraitGate = document.getElementById('portrait-rotate-gate');

      if (SHF.fx) SHF.fx.mount();
      if (SHF.ambient) {
        const ambCanvas = document.getElementById('ambient-canvas');
        if (ambCanvas) SHF.ambient.mount(ambCanvas);
      }

      this.audioPopoverOpen = false;
      try {
        if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('shanhai_portrait_dismissed') === '1') {
          this.appRoot.classList.add('allow-portrait');
        }
      } catch (_) {}
      this._renderPortraitGate();

      // Screens: 'title' | 'gacha' | 'vault' | 'talents' | 'map' | 'battle' | 'reward' | 'campfire' | 'shop' | 'event' | 'gameover'
      this.screen = 'title';
      this._lastRenderedScreen = null;
      this.selectedMain = 'kunlun';
      this.selectedAlly = 'dahuang';

      // Gacha & Vault UI states
      this.gachaPack = null; // { results, revealed: Set<number>, maxRarity, totalDustGained }
      this.gachaBusy = false;
      this.selectedBanner = 'pangu_up';
      this.vaultRarityFilter = 'all';
      this.vaultFactionFilter = 'all';

      this.run = null;
      this.combat = null;
      this.activeNode = null;
      this.enemyTurnRunning = false;
      this.animating = false;
      this.battleSpeed = 1; // 1 | 2

      // Battle selection state
      this.selHandIdx = null;
      this.selUnitUid = null;
      this.mobileLogOpen = false;
      this.battleEndAcknowledged = false;
      this.mulliganMarked = new Set();
      this.mulliganDismissed = false;

      // Coach & First-Battle Quick Briefing tracking
      this.coachDismissed = this._loadFlag(COACH_KEY);
      this.briefingSeen = this._loadFlag(BRIEFED_KEY);
      this.coachFlags = { deployed: false, advanced: false, attacked: false };

      // Drag state
      this._drag = null;
      this._suppressClickUntil = 0;

      // Subscreen states
      this.rewardData = null;
      this.shopData = null;
      this.eventData = null;
      this.eventResultText = null;
      this.gameOverVictory = false;

      this._bindGlobalEvents();
      this.render();
    }

    _loadFlag(key) {
      try {
        return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
      } catch (_) {
        return false;
      }
    }

    _saveFlag(key, val) {
      try {
        if (typeof localStorage !== 'undefined') {
          if (val) localStorage.setItem(key, '1');
          else localStorage.removeItem(key);
        }
      } catch (_) {}
    }

    _saveCoachDone(done) {
      this.coachDismissed = done;
      this._saveFlag(COACH_KEY, done);
    }

    _pace(ms) {
      return this.battleSpeed === 2 ? Math.max(120, Math.round(ms * 0.5)) : ms;
    }

    _bindGlobalEvents() {
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (!this.modalRoot.classList.contains('hidden')) {
            this.closeModal();
            return;
          }
          if (this.screen === 'battle') {
            this.selHandIdx = null;
            this.selUnitUid = null;
            this.render();
          }
        } else if (e.code === 'Space' && this.screen === 'battle' && this.modalRoot.classList.contains('hidden')) {
          e.preventDefault();
          if (
            this.combat &&
            this.combat.state.activeSide === 'player' &&
            !(this.combat.state.mulliganAvailable && !this.mulliganDismissed) &&
            !this.enemyTurnRunning &&
            !this.animating
          ) {
            this.onEndPlayerTurn();
          }
        }
      });

      window.addEventListener('contextmenu', (e) => {
        if (this.screen === 'battle' && (this.selHandIdx !== null || this.selUnitUid !== null)) {
          e.preventDefault();
          this.selHandIdx = null;
          this.selUnitUid = null;
          this.render();
        }
      });

      window.addEventListener('resize', () => {
        if (this.screen === 'map' && this.run) {
          const visited = new Set(this.run.visitedNodes);
          const available = new Set(SHF.Campaign.getAvailableNodes(this.run));
          this._drawMapEdges(this.run.map, visited, available);
        }
      });

      // Global Pointer Move/Up for unified Drag-and-Drop (PC mouse + Mobile touch)
      window.addEventListener('pointermove', (e) => this._onPointerMove(e), { passive: false });
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', () => this._cancelDrag());

      // Unlock Web Audio + start adaptive BGM cleanly on first interaction
      const unlockAudio = () => {
        SHF.sound.init();
        this._syncAtmosphereAndBgm();
        window.removeEventListener('touchstart', unlockAudio);
        window.removeEventListener('pointerdown', unlockAudio);
      };
      window.addEventListener('touchstart', unlockAudio, { passive: true });
      window.addEventListener('pointerdown', unlockAudio, { passive: true });

      // Close audio popover when clicking outside
      window.addEventListener('click', (e) => {
        if (
          this.audioPopoverOpen &&
          this.audioPopover &&
          !this.audioPopover.contains(e.target) &&
          !e.target.closest('#btn-mute') &&
          !e.target.closest('#btn-hub-audio')
        ) {
          this.audioPopoverOpen = false;
          this.renderAudioPopover();
        }
      });
    }

    _ico(name, cls = '') {
      return SHF.icon ? SHF.icon(name, cls) : '';
    }

    dismissPortraitGate() {
      this.appRoot.classList.add('allow-portrait');
      if (this.portraitGate) {
        this.portraitGate.style.display = 'none';
      }
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('shanhai_portrait_dismissed', '1');
        }
      } catch (_) {}
    }

    _renderPortraitGate() {
      if (!this.portraitGate) return;
      this.portraitGate.innerHTML = `
        <div class="portrait-gate-card">
          <div class="portrait-rotate-icon">${this._ico('rotatePhone')}</div>
          <div class="portrait-gate-title">建议横屏游玩</div>
          <div class="portrait-gate-desc">
            横屏视野更宽，开全屏体验更好。
          </div>
          <div class="portrait-gate-actions">
            <button class="btn btn-primary" id="btn-gate-landscape">${this._ico('fullscreen')} 开启全屏横屏（体验更好）</button>
            <button class="btn btn-portrait-allow" id="btn-gate-portrait">先竖屏玩</button>
          </div>
        </div>
      `;

      // Clicking dark backdrop outside card also cleanly dismisses so user is never trapped
      this.portraitGate.onclick = (e) => {
        if (e.target === this.portraitGate) {
          this.dismissPortraitGate();
        }
      };

      const landBtn = document.getElementById('btn-gate-landscape');
      if (landBtn) {
        landBtn.onclick = async () => {
          SHF.sound.playUiClick();
          // Always dismiss gate immediately so user NEVER gets stuck on browsers that block orientation.lock (iOS Safari / HTTP LAN / OS rotation lock)!
          this.dismissPortraitGate();
          await this.enterFullscreenLandscape(true);
          setTimeout(() => {
            if (window.innerHeight > window.innerWidth) {
              this.showToast('已进入游戏。如果没自动横屏，把手机横过来就行。');
            }
          }, 260);
        };
      }
      const allowBtn = document.getElementById('btn-gate-portrait');
      if (allowBtn) {
        allowBtn.onclick = () => {
          SHF.sound.playUiClick();
          this.dismissPortraitGate();
        };
      }
    }

    async enterFullscreenLandscape(silent = false) {
      let orientationLocked = false;
      try {
        const docEl = document.documentElement;
        if (!document.fullscreenElement) {
          const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
          if (req) await req.call(docEl).catch(() => {});
        }
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          await screen.orientation.lock('landscape');
          orientationLocked = true;
        }
      } catch (_) {
        orientationLocked = false;
      }
      if (!orientationLocked && !silent && window.innerHeight > window.innerWidth) {
        this.showToast('浏览器限制自动旋转，关掉方向锁定把手机横过来就行。');
      }
      return orientationLocked;
    }

    async toggleFullscreen() {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await this.enterFullscreenLandscape();
        }
      } catch (_) {}
    }

    renderAudioPopover() {
      if (!this.audioPopover) return;
      if (!this.audioPopoverOpen) {
        this.audioPopover.classList.add('hidden');
        return;
      }
      const prefs = SHF.sound.getPrefs();
      const volPct = Math.round((prefs.masterVolume || 0.75) * 100);

      this.audioPopover.classList.remove('hidden');
      this.audioPopover.innerHTML = `
        <div class="audio-popover-header">
          <span>${this._ico('music')} 设置</span>
          <button class="btn btn-sm" id="btn-close-audio" style="padding:1px 6px">✕</button>
        </div>
        <div class="audio-popover-row">
          <span>背景音乐</span>
          <div class="audio-pill-group">
            <button class="audio-pill-btn ${prefs.bgmEnabled && !prefs.muted ? 'active' : ''}" id="btn-tog-bgm">
              ${prefs.bgmEnabled && !prefs.muted ? '开' : '关'}
            </button>
          </div>
        </div>
        <div class="audio-popover-row">
          <span>音效</span>
          <div class="audio-pill-group">
            <button class="audio-pill-btn ${prefs.sfxEnabled && !prefs.muted ? 'active' : ''}" id="btn-tog-sfx">
              ${prefs.sfxEnabled && !prefs.muted ? '开' : '关'}
            </button>
          </div>
        </div>
        <div class="audio-popover-row" style="flex-direction:column;align-items:stretch;gap:5px">
          <div style="display:flex;justify-content:space-between;font-size:11.5px">
            <span>音量</span>
            <strong style="color:var(--gold)" id="lbl-master-vol">${volPct}%</strong>
          </div>
          <input type="range" id="rng-master-vol" min="0" max="100" value="${volPct}" />
        </div>
        <div class="audio-popover-actions">
          <button class="btn btn-sm" id="btn-pop-fullscreen">${this._ico('fullscreen')} 全屏横屏（体验更好）</button>
        </div>
      `;

      document.getElementById('btn-close-audio').onclick = () => {
        this.audioPopoverOpen = false;
        this.renderAudioPopover();
      };
      document.getElementById('btn-tog-bgm').onclick = () => {
        if (SHF.sound.muted) SHF.sound.toggleMute();
        else SHF.sound.toggleBgm();
        this._syncAtmosphereAndBgm();
        SHF.sound.playUiClick();
        this.renderAudioPopover();
        this.renderTopBar();
      };
      document.getElementById('btn-tog-sfx').onclick = () => {
        if (SHF.sound.muted) SHF.sound.toggleMute();
        else SHF.sound.toggleSfx();
        SHF.sound.playUiClick();
        this.renderAudioPopover();
        this.renderTopBar();
      };
      const rng = document.getElementById('rng-master-vol');
      rng.oninput = () => {
        const val = Number(rng.value) / 100;
        SHF.sound.setMasterVolume(val);
        const lbl = document.getElementById('lbl-master-vol');
        if (lbl) lbl.textContent = rng.value + '%';
      };
      document.getElementById('btn-pop-fullscreen').onclick = () => {
        SHF.sound.playUiClick();
        this.toggleFullscreen();
      };
    }

    _syncAtmosphereAndBgm() {
      const liveSan =
        this.screen === 'battle' && this.combat
          ? this.combat.state.san
          : this.run
          ? this.run.san
          : 75;
      const mode =
        this.screen === 'gacha'
          ? 'gacha'
          : this.screen === 'battle'
          ? 'battle'
          : this.screen === 'map'
          ? 'map'
          : 'lobby';

      if (SHF.ambient) {
        SHF.ambient.setMode(mode);
        SHF.ambient.setSan(liveSan);
      }
      if (SHF.sound && SHF.sound.ctx) {
        SHF.sound.setBgmScene(mode, liveSan);
      }
    }

    isTouchCompact() {
      return (
        window.innerWidth <= 900 ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches)
      );
    }

    // ==================== ZERO SCROLL-JUMP SNAPSHOT & RESTORE ====================
    _captureScrollPositions() {
      const snap = {};
      const singleSelectors = ['.title-screen', '.hub-screen', '.map-canvas-wrap', '.center-screen', '.hand-cards', '.log-box'];
      for (const sel of singleSelectors) {
        const el = this.stage.querySelector(sel);
        if (el) snap[sel] = { top: el.scrollTop, left: el.scrollLeft };
      }
      const slots = this.stage.querySelectorAll('.slots-row');
      if (slots.length > 0) {
        snap._slots = Array.from(slots).map((el) => ({ top: el.scrollTop, left: el.scrollLeft }));
      }
      return snap;
    }

    _restoreScrollPositions(snap) {
      if (!snap) return;
      for (const [sel, pos] of Object.entries(snap)) {
        if (sel === '_slots') continue;
        const el = this.stage.querySelector(sel);
        if (el) {
          el.scrollTop = pos.top;
          el.scrollLeft = pos.left;
        }
      }
      if (snap._slots) {
        const slots = this.stage.querySelectorAll('.slots-row');
        slots.forEach((el, i) => {
          if (snap._slots[i]) {
            el.scrollTop = snap._slots[i].top;
            el.scrollLeft = snap._slots[i].left;
          }
        });
      }
    }

    showToast(msg) {
      const el = document.createElement('div');
      el.className = 'toast-banner';
      el.textContent = msg;
      this.fxLayer.querySelectorAll('.toast-banner').forEach((t) => t.remove());
      this.fxLayer.appendChild(el);
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 2400);
    }

    spawnFloatPop(selector, text, cls = 'dmg') {
      const target = selector ? document.querySelector(selector) : null;
      const el = document.createElement('div');
      let downCls = '';
      if (target) {
        const r = target.getBoundingClientRect();
        el.style.left = r.left + r.width / 2 + 'px';
        if (r.top < 72) {
          el.style.top = r.bottom + 4 + 'px';
          downCls = ' pop-down';
        } else {
          el.style.top = r.top + r.height * 0.35 + 'px';
        }
      } else {
        el.style.left = '45%';
        el.style.top = '45%';
      }
      el.className = `float-pop ${cls}${downCls}`;
      el.textContent = text;
      this.fxLayer.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 980);
    }

    updateSanAtmosphere(san) {
      this.appRoot.classList.remove('san-eldritch', 'san-awakened');
      if (san === null || san === undefined) return;
      if (san <= 24) this.appRoot.classList.add('san-awakened');
      else if (san <= 40) this.appRoot.classList.add('san-eldritch');
    }

    getSanDescriptor(san) {
      if (san >= 60) return { label: '清明·天命', short: '天命', cls: 'divine' };
      if (san > 40) return { label: '微晦·平稳', short: '平稳', cls: '' };
      if (san > 24) return { label: '晦蚀·异化', short: '晦蚀', cls: '' };
      return { label: '狂启·疯魔', short: '狂启', cls: 'awakened' };
    }

    // ==================== RENDER ROOT (SCROLL-SAFE) ====================
    render() {
      const sameScreen = this._lastRenderedScreen === this.screen;
      const scrollSnap = sameScreen ? this._captureScrollPositions() : null;
      this._lastRenderedScreen = this.screen;

      const liveSan =
        this.screen === 'battle' && this.combat
          ? this.combat.state.san
          : this.run
          ? this.run.san
          : null;
      this.updateSanAtmosphere(liveSan);
      this._syncAtmosphereAndBgm();

      this.renderTopBar();

      if (this.screen === 'title') this.renderTitle();
      else if (this.screen === 'gacha') this.renderGacha();
      else if (this.screen === 'vault') this.renderVault();
      else if (this.screen === 'talents') this.renderTalents();
      else if (this.screen === 'map') this.renderMap();
      else if (this.screen === 'battle') this.renderBattle();
      else if (this.screen === 'reward') this.renderReward();
      else if (this.screen === 'campfire') this.renderCampfire();
      else if (this.screen === 'shop') this.renderShop();
      else if (this.screen === 'event') this.renderEvent();
      else if (this.screen === 'gameover') this.renderGameOver();

      if (scrollSnap) {
        this._restoreScrollPositions(scrollSnap);
      }
    }

    renderTopBar() {
      if (['title', 'gacha', 'vault', 'talents'].includes(this.screen)) {
        this.topBar.classList.add('hidden');
        return;
      }
      this.topBar.classList.remove('hidden');

      const r = this.run;
      const hp = this.screen === 'battle' && this.combat ? this.combat.state.playerHp : r.hp;
      const maxHp = this.screen === 'battle' && this.combat ? this.combat.state.playerMaxHp : r.maxHp;
      const san = this.screen === 'battle' && this.combat ? this.combat.state.san : r.san;
      const sanMeta = this.getSanDescriptor(san);
      const actInfo = SHF.ACTS[r.act - 1];
      const mainF = SHF.FACTIONS[r.mainFaction];
      const allyF = SHF.FACTIONS[r.allyFaction];

      const relicsHtml = r.relics
        .map((rid) => {
          const rel = SHF.RELICS[rid];
          if (!rel) return '';
          return `<div class="relic-pip" data-relic-id="${rid}" title="${rel.name}：${rel.desc}">${rel.icon}</div>`;
        })
        .join('');

      this.topBar.innerHTML = `
        <div class="top-left">
          <span class="brand-mini">山海诡线</span>
          <span class="act-pill">${actInfo.name}</span>
          ${r.isDailyTrial ? `<span class="act-pill" id="hud-daily-mutators" style="border-color:#ff7a68;color:#ffb4a8;cursor:pointer" title="点击查看今日异变试炼词条">🔥 每日试炼</span>` : ''}
          <span class="act-pill" style="border-color:${mainF.color}66;color:${mainF.color}">${mainF.name}</span>
          <span class="act-pill" style="border-color:${allyF.color}66;color:${allyF.color}">盟·${allyF.name}</span>
        </div>
        <div class="top-center">
          <div class="stat-chip hp" id="hud-hp-chip" title="点击查看胜负与生命规则">${this._ico('hp')} ${hp}/${maxHp}</div>
          <div class="stat-chip san ${sanMeta.cls}" id="hud-san-chip" title="点击查看理智值作用说明">
            ${this._ico('san')} ${san} <span class="san-tag">${sanMeta.short}</span>
          </div>
          <div class="stat-chip gold" id="hud-gold-chip" title="点击查看玄玉用途">${this._ico('gold')} ${r.gold}</div>
          <div class="relic-strip">${relicsHtml}</div>
        </div>
        <div class="top-right">
          ${this.screen === 'battle' ? `<button class="speed-btn ${this.battleSpeed === 2 ? 'fast' : ''}" id="btn-battle-speed" title="切换战斗动画与敌军推演倍速（1x / 2x）">⚡ ${this.battleSpeed}x</button>` : ''}
          <button class="btn btn-sm" id="btn-deck">${this._ico('deck')} 卡组(${r.deck.length})</button>
          <button class="btn btn-sm desktop-only" id="btn-compendium">${this._ico('vault')} 图鉴</button>
          <button class="btn btn-sm desktop-only" id="btn-rules">${this._ico('rules')} 速览</button>
          <button class="btn btn-sm" id="btn-mute" title="音量与背景配乐设置">${SHF.sound.muted ? this._ico('soundOff') : this._ico('soundOn')}</button>
          <button class="btn btn-sm desktop-only" id="btn-fullscreen" title="全屏 / 横屏模式">${this._ico('fullscreen')}</button>
          <button class="btn btn-sm desktop-only" id="btn-home">${this._ico('home')} 大厅</button>
          <button class="btn btn-sm mobile-only" id="btn-mobile-menu">${this._ico('menu')}</button>
        </div>
      `;

      const speedBtn = document.getElementById('btn-battle-speed');
      if (speedBtn) {
        speedBtn.onclick = () => {
          SHF.sound.playUiClick();
          this.battleSpeed = this.battleSpeed === 1 ? 2 : 1;
          if (SHF.fx && SHF.fx.setSpeedScale) {
            SHF.fx.setSpeedScale(this.battleSpeed === 2 ? 0.56 : 1);
          }
          this.showToast(`⚡ 已切换至 ${this.battleSpeed}x 战斗推演速度`);
          this.render();
        };
      }
      document.getElementById('btn-deck').onclick = () => { SHF.sound.playUiClick(); this.openDeckModal(); };
      document.getElementById('btn-compendium').onclick = () => { SHF.sound.playUiClick(); this.openCompendiumModal(); };
      document.getElementById('btn-rules').onclick = () => { SHF.sound.playUiClick(); this.openRulesModal(); };
      document.getElementById('btn-mute').onclick = (e) => {
        e.stopPropagation();
        SHF.sound.playUiClick();
        this.audioPopoverOpen = !this.audioPopoverOpen;
        this.renderAudioPopover();
      };
      const fsBtn = document.getElementById('btn-fullscreen');
      if (fsBtn) fsBtn.onclick = () => { SHF.sound.playUiClick(); this.toggleFullscreen(); };
      document.getElementById('btn-home').onclick = () => {
        SHF.sound.playUiClick();
        this.screen = 'title';
        this.render();
      };
      const mobMenu = document.getElementById('btn-mobile-menu');
      if (mobMenu) mobMenu.onclick = () => { SHF.sound.playUiClick(); this.openMobileMenuModal(); };

      this.topBar.querySelectorAll('.relic-pip[data-relic-id]').forEach((el) => {
        el.onclick = () => {
          const rel = SHF.RELICS[el.dataset.relicId];
          if (rel) this.showToast(`${rel.icon} ${rel.name}：${rel.desc}`);
        };
      });
      const hpChip = document.getElementById('hud-hp-chip');
      if (hpChip) hpChip.onclick = () => this.openVitalGuideModal('hp');
      const sanChip = document.getElementById('hud-san-chip');
      if (sanChip) sanChip.onclick = () => this.openSanGuideModal();
      const goldChip = document.getElementById('hud-gold-chip');
      if (goldChip) goldChip.onclick = () => this.openVitalGuideModal('gold');
      const dailyChip = document.getElementById('hud-daily-mutators');
      if (dailyChip && r.mutators && r.mutators.length > 0) {
        dailyChip.onclick = () => {
          const text = r.mutators
            .map((mid) => {
              const m = SHF.DAILY_MUTATORS && SHF.DAILY_MUTATORS[mid];
              return m ? `${m.name}：${m.desc}` : mid;
            })
            .join(' ｜ ');
          this.showToast(`🔥 今日异变：${text}`);
        };
      }
    }

    // ==================== HUB NAVIGATION BAR (TITLE / GACHA / VAULT / TALENTS) ====================
    _renderHubNavHtml(active) {
      const p = SHF.Progression.getProfile();
      const claimable = SHF.Progression.getClaimableQuestCount();
      const canDaily = SHF.Progression.canClaimDailyBlessing();
      const claimableMilestones = SHF.Progression.getClaimableMilestoneCount();
      const stats = SHF.Progression.getCollectionStats();

      return `
        <nav class="hub-nav-bar">
          <div class="hub-tabs">
            <button class="hub-tab-btn ${active === 'title' ? 'active' : ''}" data-hub-tab="title">${this._ico('sword')} 远征编队</button>
            <button class="hub-tab-btn gacha-btn ${active === 'gacha' ? 'active' : ''}" data-hub-tab="gacha">
              ${this._ico('gacha')} 星渊祈愿
              ${canDaily ? `<span class="notif-dot">礼</span>` : p.talismans >= 10 ? `<span class="notif-dot">${Math.floor(p.talismans / 10)}×10</span>` : ''}
            </button>
            <button class="hub-tab-btn ${active === 'vault' ? 'active' : ''}" data-hub-tab="vault">
              ${this._ico('vault')} 万象藏馆 (${stats.owned}/${stats.total})
              ${claimableMilestones > 0 ? `<span class="notif-dot">${claimableMilestones}</span>` : ''}
            </button>
            <button class="hub-tab-btn ${active === 'talents' ? 'active' : ''}" data-hub-tab="talents">
              ${this._ico('talent')} 神格与悬赏
              ${claimable > 0 ? `<span class="notif-dot">${claimable}</span>` : ''}
            </button>
          </div>
          <div class="currency-strip">
            <span class="curr-pill" title="祈愿符：用于【星渊祈愿】抽取史诗/传奇/至高神话卡牌！">${this._ico('talisman')} ${p.talismans}</span>
            <span class="curr-pill" title="星辉尘：用于在【万象藏馆】合成缺失卡牌或升星！">${this._ico('dust')} ${p.dust}</span>
            <span class="curr-pill" title="灵韵：用于在【神格养成】永久升级祭坛天赋！">${this._ico('essence')} ${p.essence}</span>
            <button class="btn btn-sm" id="btn-hub-audio" title="音乐与音效设置">${SHF.sound.muted ? this._ico('soundOff') : this._ico('soundOn')}</button>
            <button class="btn btn-sm" id="btn-hub-fs" title="全屏横屏模式">${this._ico('fullscreen')}</button>
          </div>
        </nav>
      `;
    }

    _bindHubNavEvents() {
      this.stage.querySelectorAll('[data-hub-tab]').forEach((btn) => {
        btn.onclick = () => {
          const target = btn.dataset.hubTab;
          if (target === this.screen) return;
          SHF.sound.playUiClick();
          this.screen = target;
          this.render();
        };
      });
      const hubAudio = document.getElementById('btn-hub-audio');
      if (hubAudio) {
        hubAudio.onclick = (e) => {
          e.stopPropagation();
          SHF.sound.playUiClick();
          this.audioPopoverOpen = !this.audioPopoverOpen;
          this.renderAudioPopover();
        };
      }
      const hubFs = document.getElementById('btn-hub-fs');
      if (hubFs) {
        hubFs.onclick = () => {
          SHF.sound.playUiClick();
          this.toggleFullscreen();
        };
      }
    }

    // ==================== SCREEN 1: TITLE & FACTION SETUP ====================
    renderTitle() {
      const saved = SHF.Campaign.loadRun();
      const meta = SHF.Campaign.loadMeta();
      const p = SHF.Progression.getProfile();
      const factions = Object.values(SHF.FACTIONS);
      const mainF = SHF.FACTIONS[this.selectedMain];
      const allyF = SHF.FACTIONS[this.selectedAlly];

      const renderFactionCard = (f, role) => {
        const isSelected = role === 'main' ? this.selectedMain === f.id : this.selectedAlly === f.id;
        const isDisabled = role === 'ally' && this.selectedMain === f.id;
        return `
          <div class="faction-card ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}"
               style="--faction-accent:${f.color}"
               data-role="${role}" data-fid="${f.id}">
            <div class="faction-art-wrap">
              ${SHF.renderArtSVG(f.artId, f.id, 'legendary')}
              <span class="faction-sigil-badge" style="color:${f.color}">${f.sigil}</span>
            </div>
            <div class="faction-body">
              <div class="faction-name-row">
                <span class="faction-name" style="color:${f.color}">${f.name}</span>
                <span class="faction-sub">${f.subtitle}</span>
              </div>
              <div class="faction-passive">
                ${role === 'main' ? `<strong>老家 ${f.hqHp + (p.talents.pillar_hp || 0) * 2}命 · 理智 ${Math.min(100, f.startSan + (p.talents.san_anchor || 0) * 4)}</strong>｜${f.passiveDesc}` : f.description}
              </div>
            </div>
          </div>
        `;
      };

      const loadoutIds = p.loadout || [];
      const loadoutLimit = SHF.Progression.getLoadoutLimit();
      const starterIds = [...mainF.starterMain, ...allyF.starterAlly, ...loadoutIds];
      const starterCards = starterIds.map((id) => SHF.CARDS[id]).filter(Boolean);
      const unitCount = starterCards.filter((c) => c.unitClass !== 'order' && c.unitClass !== 'countermeasure').length;
      const spellCount = starterCards.filter((c) => c.unitClass === 'order').length;
      const trapCount = starterCards.filter((c) => c.unitClass === 'countermeasure').length;

      const loadoutNames = loadoutIds.map((id) => SHF.CARDS[id]?.name).filter(Boolean).join('、');

      const dailyTrial = SHF.Campaign.getDailyTrialInfo ? SHF.Campaign.getDailyTrialInfo() : null;
      const canDailyTrialReward = SHF.Progression.canClaimDailyTrialReward ? SHF.Progression.canClaimDailyTrialReward() : false;
      const presets = [
        { id: 'kl_dh', main: 'kunlun', ally: 'dahuang', label: '🛡️ 昆仑·天命铁壁', tag: '新手推荐', note: '高理智回血守线 + 巨兽反推，稳健容错高' },
        { id: 'dh_kl', main: 'dahuang', ally: 'kunlun', label: '⚔️ 大荒·界线狂潮', tag: '前线强攻', note: '高速抢占中央界线 + 迅袭巨兽压死敌阵' },
        { id: 'rl_cc', main: 'rlyeh', ally: 'carcosa', label: '👁️ 拉莱耶·深渊疯魔', tag: '低理智爆发', note: '主动压低理智触发 0 费深渊狂潮与高爆发' },
        { id: 'cc_rl', main: 'carcosa', ally: 'rlyeh', label: '🎭 黄衣·诡契控场', tag: '陷阱咒杀', note: '隐藏诡契反制 + 苍白低语过牌压制掌控全场' }
      ];

      this.stage.innerHTML = `
        <div class="title-screen">
          ${this._renderHubNavHtml('title')}

          <div class="hero-header">
            <div class="hero-kicker">SHAN HAI × CTHULHU · CARD ROGUELIKE</div>
            <h1 class="hero-title">山海诡线</h1>
            <p class="hero-sub">山海 × 克苏鲁 · 三线战棋肉鸽（击破敌方老家即胜）</p>
          </div>

          ${
            dailyTrial
              ? `
                <section class="daily-trial-card">
                  <div class="daily-trial-left">
                    <div class="daily-trial-head">
                      <strong class="daily-trial-name">🔥 每日试炼 · ${dailyTrial.title}</strong>
                      <span class="daily-trial-meta">${SHF.FACTIONS[dailyTrial.mainFaction].name}×${SHF.FACTIONS[dailyTrial.allyFaction].name}</span>
                    </div>
                    <div class="mutator-pills">
                      ${dailyTrial.mutators
                        .map((m) => `<span class="mutator-pill ${m.tone || 'gold'}" title="${m.desc}">${m.name}<span class="mutator-full-desc">：${m.desc}</span></span>`)
                        .join('')}
                    </div>
                  </div>
                  <div class="daily-trial-right">
                    <span class="daily-trial-reward" style="color:${canDailyTrialReward ? '#ffe299' : '#8fdcc6'}">
                      ${canDailyTrialReward ? `首通 🎫+${dailyTrial.rewards.talismans}` : '✓ 今日已领'}
                    </span>
                    <button class="btn btn-primary btn-sm" id="btn-start-daily-trial">🔥 挑战试炼</button>
                  </div>
                </section>
              `
              : ''
          }

          <div class="preset-bar">
            <span class="preset-label">推荐流派：</span>
            ${presets
              .map((pr) => {
                const isAct = this.selectedMain === pr.main && this.selectedAlly === pr.ally;
                return `<button class="preset-chip ${isAct ? 'active' : ''}" data-preset-main="${pr.main}" data-preset-ally="${pr.ally}" data-preset-note="${pr.note}" title="${pr.note}">
                          <span>${pr.label}</span>
                          <small style="opacity:0.78;font-size:10px">[${pr.tag}]</small>
                        </button>`;
              })
              .join('')}
          </div>

          <div class="setup-grid">
            <section class="setup-panel">
              <div class="setup-panel-title">
                <span>一、主脉神系</span>
                <small>决定老家血量、天赋与 10 张核心牌</small>
              </div>
              <div class="faction-grid">
                ${factions.map((f) => renderFactionCard(f, 'main')).join('')}
              </div>
            </section>

            <section class="setup-panel">
              <div class="setup-panel-title">
                <span>二、盟脉神系</span>
                <small>加入 4 张盟军牌并解锁该系选牌</small>
              </div>
              <div class="faction-grid">
                ${factions.map((f) => renderFactionCard(f, 'ally')).join('')}
              </div>
            </section>
          </div>

          <div class="launch-bar">
            <div class="launch-summary">
              <h3>${mainF.name} × ${allyF.name} <small style="font-weight:500;color:var(--text-muted)">(${starterIds.length}张 · 秘匣${loadoutIds.length}/${loadoutLimit})</small></h3>
              <p class="launch-detail-line">
                单位 ${unitCount} · 法术 ${spellCount}${trapCount > 0 ? ` · 陷阱 ${trapCount}` : ''} ｜ 秘匣：${loadoutNames || '空（可在藏馆装配）'}
              </p>
              <div class="ascension-bar" style="margin-top:3px">
                <span>🔥 蚀度：</span>
                <button class="btn btn-sm" id="btn-asc-dec" ${p.selectedAscension <= 0 ? 'disabled' : ''}>－</button>
                <strong style="color:var(--gold)">${p.selectedAscension}/${p.ascensionUnlocked}</strong>
                <button class="btn btn-sm" id="btn-asc-inc" ${p.selectedAscension >= p.ascensionUnlocked ? 'disabled' : ''}>＋</button>
                <small class="asc-meta" style="color:var(--text-muted)">（胜绩 ${meta.victories}/${meta.runs}）</small>
              </div>
            </div>
            <div class="launch-actions">
              <button class="btn" id="btn-preview-starter">👀 看卡组(${starterIds.length})</button>
              <button class="btn" id="btn-title-rules">📖 速览</button>
              ${saved ? `<button class="btn" id="btn-continue">▶ 继续第${saved.act}境</button>` : ''}
              <button class="btn btn-primary" id="btn-start-run">⚔️ 开启远征</button>
            </div>
          </div>
        </div>
      `;

      this._bindHubNavEvents();

      const dailyTrialBtn = document.getElementById('btn-start-daily-trial');
      if (dailyTrialBtn && dailyTrial) {
        dailyTrialBtn.onclick = () => {
          SHF.sound.playTurnGong();
          this.run = SHF.Campaign.createNewRun(dailyTrial.mainFaction, dailyTrial.allyFaction, {
            isDailyTrial: true,
            dailyDateKey: dailyTrial.dateKey,
            mutators: dailyTrial.mutatorIds
          });
          this.showToast(`🔥 已进入今日异变试炼【${dailyTrial.title}】！`);
          this.screen = 'map';
          this.render();
        };
      }

      this.stage.querySelectorAll('.preset-chip[data-preset-main]').forEach((chip) => {
        chip.onclick = () => {
          SHF.sound.playCardDraw();
          this.selectedMain = chip.dataset.presetMain;
          this.selectedAlly = chip.dataset.presetAlly;
          this.showToast(`已切换流派：${chip.dataset.presetNote}`);
          this.render();
        };
      });

      this.stage.querySelectorAll('.faction-card').forEach((card) => {
        card.onclick = () => {
          if (card.classList.contains('disabled')) return;
          const role = card.dataset.role;
          const fid = card.dataset.fid;
          SHF.sound.playCardDraw();
          if (role === 'main') {
            this.selectedMain = fid;
            if (this.selectedAlly === fid) {
              this.selectedAlly = Object.keys(SHF.FACTIONS).find((k) => k !== fid);
            }
          } else {
            this.selectedAlly = fid;
          }
          this.render();
        };
      });

      document.getElementById('btn-asc-dec').onclick = () => {
        SHF.Progression.setAscension(p.selectedAscension - 1);
        this.render();
      };
      document.getElementById('btn-asc-inc').onclick = () => {
        SHF.Progression.setAscension(p.selectedAscension + 1);
        this.render();
      };

      document.getElementById('btn-preview-starter').onclick = () => {
        const previewDeck = starterIds
          .map((id) => SHF.createCardInstance(id, false, null, SHF.Progression.getCardStar(id)))
          .sort((a, b) => a.cost - b.cost);
        const html = `
          <p style="font-size:13px;color:#d6ceb8;line-height:1.6">
            这是 <strong>${mainF.name}（10张）+ ${allyF.name}（4张）${loadoutIds.length > 0 ? ` + 王牌秘匣（${loadoutIds.length}张）` : ''}</strong> 组成的初始卡组，所有卡牌均已自动应用你在【万象藏馆】中养成的星级加成！
          </p>
          <div class="deck-grid">
            ${previewDeck.map((c) => this._renderFullCard(c, { large: false })).join('')}
          </div>
        `;
        this.openModal(`初始远征牌库预览（共 ${previewDeck.length} 张）`, html);
      };
      document.getElementById('btn-title-rules').onclick = () => this.openQuickBriefingModal(false);
      if (saved) {
        document.getElementById('btn-continue').onclick = () => {
          SHF.sound.playTurnGong();
          this.run = saved;
          this.screen = 'map';
          this.render();
        };
      }
      document.getElementById('btn-start-run').onclick = () => {
        SHF.sound.playTurnGong();
        this.run = SHF.Campaign.createNewRun(this.selectedMain, this.selectedAlly);
        this.screen = 'map';
        this.render();
      };
    }

    // ==================== SCREEN: 🌟 星渊祈愿（五档抽卡仪式） ====================
    renderGacha() {
      const p = SHF.Progression.getProfile();
      const banners = Object.values(SHF.Progression.GACHA_BANNERS || {});
      const activeBanner =
        (SHF.Progression.GACHA_BANNERS && SHF.Progression.GACHA_BANNERS[this.selectedBanner]) ||
        banners[0] ||
        {
          id: 'pangu_up',
          name: '太初开天 · 盘古UP',
          short: '盘古 UP',
          featuredMythic: 'my_pangu_pillar',
          upLegendaries: ['kl_xuwangmu', 'dh_taotie_elder'],
          accent: '#52ffd9',
          subtitle: '神话出货 70% 为【盘古·开天不周尊】，昆仑/大荒传奇概率提升！'
        };
      const loginStatus = SHF.Progression.getDailyLoginStatus
        ? SHF.Progression.getDailyLoginStatus()
        : { canClaim: SHF.Progression.canClaimDailyBlessing(), nextDay: 1, totalClaims: 0, days: [] };
      const canDaily = loginStatus.canClaim;
      const todayDef =
        (loginStatus.days && loginStatus.days.find((d) => d.status === 'today')) ||
        SHF.Progression.DAILY_BLESSING_REWARDS;

      const allMythicIds = ['my_pangu_pillar', 'my_cthulhu_dream', 'my_dijiang_chaos'];
      const orderedMythicIds = [
        activeBanner.featuredMythic,
        ...allMythicIds.filter((id) => id !== activeBanner.featuredMythic)
      ];
      const mythics = orderedMythicIds.map((id) =>
        SHF.createCardInstance(id, false, null, SHF.Progression.getCardStar(id))
      );
      const upLegNames = (activeBanner.upLegendaries || [])
        .map((id) => (SHF.CARDS[id] ? `【${SHF.CARDS[id].name}】` : ''))
        .filter(Boolean)
        .join('、');

      const pack = this.gachaPack;
      const allRevealed = pack ? pack.revealed.size >= pack.results.length : false;

      let revealHtml = '';
      if (pack) {
        const isSingle = pack.results.length === 1;
        revealHtml = `
          <div class="gacha-reveal-stage">
            <div style="text-align:center">
              <h3 style="font-family:var(--font-display);font-size:20px;color:var(--gold);letter-spacing:2px">
                ${
                  allRevealed
                    ? '✨ 星渊赐福 · 揭晓完毕 ✨'
                    : isSingle
                    ? '👇 点击上方封印卡背揭晓结果'
                    : '👇 点击闪烁卡背逐张揭晓，或点下方「一键全翻」'
                }
              </h3>
              <p style="font-size:12px;color:var(--text-muted);margin-top:4px">
                剩余祈愿符：<strong style="color:#ff9ab5">${p.talismans}</strong> ｜ 距传奇保底 <strong>${Math.max(1, 30 - p.pityLegendary)}</strong> 抽 ｜ 距神话保底 <strong style="color:#ff8aa8">${Math.max(1, 60 - p.pityMythic)}</strong> 抽
              </p>
            </div>

            <div class="gacha-reveal-grid ${isSingle ? 'single' : ''}">
              ${pack.results
                .map((item, idx) => {
                  const isOpen = pack.revealed.has(idx);
                  const hintTxt =
                    item.rarity === 'mythic'
                      ? '⚡ 神话波动!'
                      : item.rarity === 'legendary'
                      ? '✦ 金光涌动!'
                      : item.rarity === 'epic'
                      ? '◆ 紫气升腾'
                      : '点击翻开';
                  const cardInst = SHF.createCardInstance(item.card.id, false, null, item.newStar);
                  return `
                    <div class="flip-slot ${isOpen ? 'revealed' : ''}" data-flip-idx="${idx}" data-inspect-card="${item.card.id}">
                      <div class="flip-card-3d">
                        <div class="flip-card-inner ${isOpen ? 'is-flipped' : ''}">
                          <div class="flip-face flip-face-back">
                            <div class="card-back-wrap glow-${item.rarity}">
                              ${SHF.renderCardBackSVG(item.rarity)}
                              <span class="flip-hint-tag">${hintTxt}</span>
                            </div>
                          </div>
                          <div class="flip-face flip-face-front">
                            ${this._renderFullCard(cardInst, { large: isSingle })}
                          </div>
                        </div>
                      </div>
                      <div class="reveal-badge-row" style="${isOpen ? '' : 'visibility:hidden'}">
                        ${item.isNew ? `<span class="new-tag">NEW!</span>` : ''}
                        ${item.autoStarred ? `<span class="star-up-tag">⬆ 升至 ${item.newStar}★</span>` : !item.isNew ? `<span style="color:#d6ceb8">碎片 +1</span>` : ''}
                        ${item.dustGained > 0 ? `<span style="color:#7ef2d4">+${item.dustGained}尘</span>` : ''}
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>

            <div class="gacha-pull-bar">
              ${
                !allRevealed
                  ? isSingle
                    ? `<button class="btn" id="btn-gacha-back">返回祈愿坛</button>`
                    : `<button class="btn btn-primary" id="btn-flip-all" style="padding:10px 24px;font-size:15px">✨ 一键全翻</button>`
                  : `<button class="btn" id="btn-gacha-back">返回祈愿坛</button>
                     <button class="btn" id="btn-gacha-to-vault">${this._ico('vault')} 前往藏馆装配</button>
                     <button class="btn btn-primary" id="btn-pull-1-again" style="padding:10px 18px;font-size:14.5px" ${p.talismans < 1 || this.gachaBusy ? 'disabled' : ''}>🎴 再抽一次 (1符)</button>
                     <button class="btn btn-pull-10" id="btn-pull-10-again" ${p.talismans < 10 || this.gachaBusy ? 'disabled' : ''}>🌟 再来十连 (10符)</button>`
              }
            </div>
          </div>
        `;
      }

      const legPct = Math.min(100, Math.round((p.pityLegendary / 30) * 100));
      const mythPct = Math.min(100, Math.round((p.pityMythic / 60) * 100));

      this.stage.innerHTML = `
        <div class="hub-screen">
          ${this._renderHubNavHtml('gacha')}

          ${
            pack
              ? revealHtml
              : `
                <div class="daily-blessing-bar ${canDaily ? '' : 'claimed'}" style="flex-direction:column;align-items:stretch;gap:6px">
                  <div class="daily-blessing-head">
                    <div class="daily-blessing-info">
                      <div class="daily-blessing-title">
                        ${
                          canDaily
                            ? `🎁 七日签到 · 第 ${loginStatus.nextDay} 天（+${todayDef.talismans}符 / +${todayDef.dust}尘）`
                            : `✓ 今日已签到（累计 ${loginStatus.totalClaims || 1} 天 · 第7天送十连）`
                        }
                      </div>
                      <div class="daily-blessing-sub">
                        满 7 天送 10 祈愿符（免费十连）
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                      <button class="btn btn-sm landscape-checkin-btn" id="btn-open-7day">📅 7日表</button>
                      ${
                        canDaily
                          ? `<button class="btn btn-primary btn-sm" id="btn-claim-daily">🎁 领取</button>`
                          : `<span class="btn btn-sm" style="opacity:0.65;pointer-events:none">已签</span>`
                      }
                    </div>
                  </div>
                  ${
                    loginStatus.days && loginStatus.days.length > 0
                      ? `
                        <div class="seven-day-strip">
                          ${loginStatus.days
                            .map((d) => {
                              const cls = `${d.status === 'claimed' ? 'claimed' : d.status === 'today' ? 'today' : ''} ${d.jackpot ? 'jackpot' : ''}`;
                              const mark = d.status === 'claimed' ? '✅' : d.jackpot ? '🌟' : d.status === 'today' ? '🎁' : '🔒';
                              return `
                                <div class="day-cell ${cls}" ${d.status === 'today' ? 'id="day-cell-today" style="cursor:pointer"' : ''} title="${d.label}：+${d.talismans}符 / +${d.essence}灵韵 / +${d.dust}尘">
                                  <span>${mark} 第${d.day}天</span>
                                  <strong>🎫×${d.talismans}</strong>
                                  <span style="font-size:9.5px;opacity:0.84">${d.jackpot ? '免费十连!' : `+${d.dust}尘`}</span>
                                </div>
                              `;
                            })
                            .join('')}
                        </div>
                      `
                      : ''
                  }
                </div>

                <section class="gacha-banner-hero">
                  <div class="gacha-hero-top">
                    <div class="gacha-hero-info">
                      <div class="banner-tabs" style="margin-bottom:6px">
                        ${banners
                          .map(
                            (b) => `
                              <button class="banner-tab ${b.id === activeBanner.id ? 'active' : ''}" data-banner-id="${b.id}">
                                <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${b.accent};box-shadow:0 0 8px ${b.accent}"></span>
                                ${b.short}
                              </button>
                            `
                          )
                          .join('')}
                      </div>
                      <h2 class="gacha-title">${activeBanner.name}</h2>
                      <p class="gacha-sub-line">
                        ${activeBanner.subtitle}${upLegNames ? `（传奇UP：${upLegNames}）` : ''}
                      </p>
                      <p class="gacha-rates-line">
                        普通55% · <span style="color:#4ea8ff">稀有27%</span> · <span style="color:#c275ff">史诗12%</span> · <span style="color:#ffca45">传奇4.5%</span> · <span style="color:#ff7ca0">神话1.5%</span>（三池共享保底）
                      </p>
                    </div>
                    <div class="pity-bars">
                      <div class="pity-meter-card">
                        <div class="pity-meter-head"><span>✦ 传奇保底</span><strong>${p.pityLegendary}/30</strong></div>
                        <div class="pity-track"><div class="pity-fill" style="width:${legPct}%"></div></div>
                      </div>
                      <div class="pity-meter-card mythic">
                        <div class="pity-meter-head"><span>⚡ 神话保底</span><strong>${p.pityMythic}/60</strong></div>
                        <div class="pity-track"><div class="pity-fill mythic" style="width:${mythPct}%"></div></div>
                      </div>
                    </div>
                  </div>

                  <div class="gacha-showcase-hint">
                    首位为当期 <strong style="color:${activeBanner.accent}">70% UP 神话</strong>，点卡面看技能
                  </div>

                  <div class="mythic-showcase-row">
                    ${mythics
                      .map((c, idx) => `
                        <div class="mythic-showcase-item ${idx === 0 ? 'featured' : 'secondary'}">
                          ${idx === 0 ? `<span class="up-tag-pill" style="border-color:${activeBanner.accent};color:${activeBanner.accent}">★ 当期 70% UP</span>` : `<span class="up-tag-sub">常驻神话</span>`}
                          ${this._renderFullCard(c, { large: true, dataAttr: `data-inspect-card="${c.id}"` })}
                        </div>
                      `)
                      .join('')}
                  </div>

                  <div class="gacha-pull-bar">
                    <button class="btn" id="btn-gacha-history" title="查看最近 60 抽记录与概率">📜 记录与概率</button>
                    <button class="btn btn-primary" id="btn-pull-1" style="padding:10px 20px;font-size:14.5px" ${p.talismans < 1 || this.gachaBusy ? 'disabled' : ''}>
                      🎴 单抽 (1符)
                    </button>
                    <button class="btn btn-pull-10" id="btn-pull-10" ${p.talismans < 10 || this.gachaBusy ? 'disabled' : ''}>
                      🌟 十连 (10符 · 必出史诗+)
                    </button>
                  </div>
                  ${
                    p.talismans < 1
                      ? `<p class="gacha-low-hint">祈愿符不足，打远征或领【神格悬赏 / 图鉴宝箱】可免费获得。</p>`
                      : ''
                  }
                </section>
              `
          }
        </div>
      `;

      this._bindHubNavEvents();

      this.stage.querySelectorAll('.banner-tab[data-banner-id]').forEach((tab) => {
        tab.onclick = () => {
          if (tab.dataset.bannerId === this.selectedBanner) return;
          SHF.sound.playUiClick();
          this.selectedBanner = tab.dataset.bannerId;
          this.render();
        };
      });

      const doClaimDaily = () => {
        const res = SHF.Progression.claimDailyBlessing();
        if (!res.ok) {
          this.showToast(res.reason);
        } else {
          SHF.sound.playReveal(res.jackpot ? 'mythic' : 'legendary');
          this.showToast(
            `🎁 第 ${res.day || 1} 天签到成功（${res.label || '每日赐福'}）：+${res.rewards.talismans}祈愿符 / +${res.rewards.essence}灵韵 / +${res.rewards.dust}星辉尘！`
          );
          this.render();
        }
      };
      const dailyBtn = document.getElementById('btn-claim-daily');
      if (dailyBtn) dailyBtn.onclick = doClaimDaily;
      const dayTodayCell = document.getElementById('day-cell-today');
      if (dayTodayCell) dayTodayCell.onclick = doClaimDaily;
      const open7DayBtn = document.getElementById('btn-open-7day');
      if (open7DayBtn) open7DayBtn.onclick = () => { SHF.sound.playUiClick(); this.openSevenDayModal(); };
      const historyBtn = document.getElementById('btn-gacha-history');
      if (historyBtn) historyBtn.onclick = () => { SHF.sound.playUiClick(); this.openGachaHistoryModal(); };

      // Showcase card click-to-inspect (non-flip slots)
      this.stage.querySelectorAll('.mythic-showcase-row [data-inspect-card]').forEach((el) => {
        el.onclick = () => {
          SHF.sound.playUiClick();
          const cid = el.dataset.inspectCard;
          const card = SHF.createCardInstance(cid, false, null, SHF.Progression.getCardStar(cid));
          this.openCardInspectModal(card);
        };
      });

      const triggerPull = async (count) => {
        if (this.gachaBusy) return;
        const res = SHF.Progression.rollGacha(count, activeBanner.id);
        if (!res.ok) {
          this.showToast(res.reason || '祈愿符不足！');
          return;
        }
        this.gachaBusy = true;
        if (SHF.ambient) {
          SHF.ambient.pulseImpact(res.maxRarity === 'mythic' ? '#ff5c7c' : res.maxRarity === 'legendary' ? '#ffca45' : '#c275ff');
        }
        await SHF.fx.playGachaMeteor(res.maxRarity);
        this.gachaPack = {
          results: res.results,
          revealed: new Set(),
          maxRarity: res.maxRarity,
          totalDustGained: res.totalDustGained
        };
        this.gachaBusy = false;
        this.render();
      };

      const btn1 = document.getElementById('btn-pull-1');
      if (btn1) btn1.onclick = () => triggerPull(1);
      const btn1Again = document.getElementById('btn-pull-1-again');
      if (btn1Again) btn1Again.onclick = () => triggerPull(1);
      const btn10 = document.getElementById('btn-pull-10');
      if (btn10) btn10.onclick = () => triggerPull(10);
      const btn10Again = document.getElementById('btn-pull-10-again');
      if (btn10Again) btn10Again.onclick = () => triggerPull(10);

      // True 3D In-Place Card Flip (no innerHTML wipe during flip -> silky 60fps rotateY!)
      const flipSingleInPlace = (slotEl, idx) => {
        if (!this.gachaPack || this.gachaPack.revealed.has(idx)) return false;
        const item = this.gachaPack.results[idx];
        this.gachaPack.revealed.add(idx);
        const inner = slotEl.querySelector('.flip-card-inner');
        if (inner) inner.classList.add('is-flipped');
        slotEl.classList.add('revealed');
        const badgeRow = slotEl.querySelector('.reveal-badge-row');
        if (badgeRow) badgeRow.style.visibility = 'visible';

        SHF.sound.playReveal(item.rarity);
        SHF.fx.playCardFlipBurst(slotEl, item.rarity);
        if (SHF.ambient && (item.rarity === 'mythic' || item.rarity === 'legendary')) {
          SHF.ambient.pulseImpact(item.rarity === 'mythic' ? '#ff5c7c' : '#ffca45');
        }
        if (item.rarity === 'mythic') {
          SHF.fx.pushCallout(`⚡ 至高神话降临：${item.card.name}！`, '已收录入万象藏馆，可立即装入王牌秘匣带进战斗！', 'mythic');
        } else if (item.rarity === 'legendary') {
          SHF.fx.pushCallout(`✦ 耀金传奇出世：${item.card.name}！`, item.isNew ? '解锁全新传奇卡牌！' : '碎片与星辉尘已入库！', 'gold');
        }
        return true;
      };

      this.stage.querySelectorAll('.flip-slot[data-flip-idx]').forEach((slotEl) => {
        slotEl.onclick = () => {
          const idx = Number(slotEl.dataset.flipIdx);
          if (!this.gachaPack) return;
          if (this.gachaPack.revealed.has(idx)) {
            SHF.sound.playUiClick();
            const cid = slotEl.dataset.inspectCard;
            const card = SHF.createCardInstance(cid, false, null, SHF.Progression.getCardStar(cid));
            this.openCardInspectModal(card);
            return;
          }
          flipSingleInPlace(slotEl, idx);
          if (this.gachaPack.revealed.size >= this.gachaPack.results.length) {
            setTimeout(() => this.render(), 620);
          }
        };
      });

      // Cascading 3D Reveal All button!
      const flipAllBtn = document.getElementById('btn-flip-all');
      if (flipAllBtn) {
        flipAllBtn.onclick = async () => {
          if (!this.gachaPack || this.gachaBusy) return;
          this.gachaBusy = true;
          const packRef = this.gachaPack;
          for (let i = 0; i < packRef.results.length; i++) {
            if (packRef.revealed.has(i)) continue;
            const item = packRef.results[i];
            const el = this.stage.querySelector(`.flip-slot[data-flip-idx="${i}"]`);
            if (el) flipSingleInPlace(el, i);
            await sleep(item.rarity === 'mythic' ? 620 : item.rarity === 'legendary' ? 440 : item.rarity === 'epic' ? 240 : 120);
          }
          await sleep(450);
          this.gachaBusy = false;
          this.render();
        };
      }

      const backBtn = document.getElementById('btn-gacha-back');
      if (backBtn) backBtn.onclick = () => { this.gachaPack = null; this.render(); };
      const toVaultBtn = document.getElementById('btn-gacha-to-vault');
      if (toVaultBtn) toVaultBtn.onclick = () => { this.gachaPack = null; this.screen = 'vault'; this.render(); };
    }

    // ==================== SCREEN: 🏛️ 万象藏馆 & 升星养成 & 王牌秘匣 ====================
    renderVault() {
      const p = SHF.Progression.getProfile();
      const stats = SHF.Progression.getCollectionStats();
      const limit = SHF.Progression.getLoadoutLimit();
      const loadout = p.loadout || [];

      const rarities = ['all', 'mythic', 'legendary', 'epic', 'rare', 'common'];
      const factions = ['all', 'kunlun', 'dahuang', 'rlyeh', 'carcosa'];

      const allCards = SHF.getCollectibleCards()
        .filter((c) => (this.vaultRarityFilter === 'all' || c.rarity === this.vaultRarityFilter))
        .filter((c) => (this.vaultFactionFilter === 'all' || c.faction === this.vaultFactionFilter))
        .sort((a, b) => SHF.RARITY_META[b.rarity].rank - SHF.RARITY_META[a.rarity].rank || a.cost - b.cost);

      const loadoutChipsHtml = Array.from({ length: limit }, (_, i) => {
        const cid = loadout[i];
        if (!cid || !SHF.CARDS[cid]) {
          return `<span class="loadout-chip empty">＋ 王牌槽 ${i + 1}（点击下方已拥有卡牌装入）</span>`;
        }
        const c = SHF.CARDS[cid];
        const rColor = SHF.RARITY_META[c.rarity].color;
        return `<button class="loadout-chip" data-unequip-id="${cid}" style="border-color:${rColor}">
                  <span style="color:${rColor}">✦ ${c.name}</span> ✕
                </button>`;
      }).join('');

      const milestones = SHF.Progression.getCollectionMilestones();
      const milestoneHtml = `
        <div class="milestone-bar">
          <div class="milestone-header">
            <span><strong style="font-family:var(--font-display);color:var(--gold);font-size:14px">🏆 图鉴收集里程碑宝箱</strong>（已收录 <strong>${stats.owned}/${stats.total}</strong> 张）</span>
            <span style="font-size:11.5px;color:var(--text-muted)">点亮图鉴即可开启对应里程碑宝箱领祈愿符与星辉尘！</span>
          </div>
          <div class="milestone-track">
            ${milestones
              .map((m) => {
                const cls = m.claimed ? 'claimed' : m.claimable ? 'claimable' : '';
                const ico = m.claimed ? '✅' : m.claimable ? '🎁' : '🔒';
                const rewTxt = `+${m.rewards.talismans}符/+${m.rewards.dust}尘${m.rewards.essence ? `/+${m.rewards.essence}韵` : ''}`;
                return `
                  <button class="milestone-chest ${cls}" data-milestone-id="${m.id}" title="收集满 ${m.target} 张解锁：${rewTxt}">
                    <span style="font-size:15px">${ico}</span>
                    <span>${m.target} 张</span>
                    <span style="font-size:10px;opacity:0.86">${m.claimed ? '已领取' : m.claimable ? '点击领取!' : `+${m.rewards.talismans}符`}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;

      this.stage.innerHTML = `
        <div class="hub-screen">
          ${this._renderHubNavHtml('vault')}

          <div class="vault-top-grid">
            ${milestoneHtml}
            <div class="vault-loadout-bar">
              <div>
                <strong style="font-family:var(--font-display);font-size:14px;color:var(--gold)">🎒 战前王牌秘匣（${loadout.length}/${limit} 槽）</strong>
                <div class="vault-loadout-sub">
                  装入的牌会直接带进下一次远征开局（升级神格最多 3 槽）
                </div>
              </div>
              <div class="loadout-chips">${loadoutChipsHtml}</div>
            </div>
          </div>

          <div class="filter-bar">
            <div class="filter-pills">
              ${rarities
                .map((r) => {
                  const label =
                    r === 'all'
                      ? `全部品质 (${stats.owned}/${stats.total})`
                      : `${SHF.RARITY_META[r].name} (${stats.byRarity[r].owned}/${stats.byRarity[r].total})`;
                  return `<button class="btn btn-sm ${this.vaultRarityFilter === r ? 'btn-primary' : ''}" data-rfilter="${r}">${label}</button>`;
                })
                .join('')}
            </div>
            <div class="filter-pills">
              ${factions
                .map((f) => {
                  const label = f === 'all' ? '全神系' : SHF.FACTIONS[f].name;
                  return `<button class="btn btn-sm ${this.vaultFactionFilter === f ? 'btn-primary' : ''}" data-ffilter="${f}">${label}</button>`;
                })
                .join('')}
            </div>
          </div>

          <div class="vault-grid">
            ${allCards
              .map((base) => {
                const prog = SHF.Progression.getCardProgress(base.id);
                const rMeta = SHF.RARITY_META[base.rarity];
                const cardInst = SHF.createCardInstance(base.id, false, null, Math.max(1, prog.star));
                const inLoadout = loadout.includes(base.id);
                const starsTxt = prog.owned ? '★'.repeat(prog.star) + '☆'.repeat(5 - prog.star) : '未解锁';

                return `
                  <div class="vault-item ${prog.owned ? '' : 'locked'}">
                    <div data-vault-inspect="${base.id}">
                      ${this._renderFullCard(cardInst, { large: false })}
                    </div>
                    <div class="vault-meta">
                      <span style="color:${rMeta.color};font-weight:700">${rMeta.name} · ${starsTxt}</span>
                      ${
                        prog.owned && prog.star < 5
                          ? `<span style="font-size:10.5px;color:var(--text-muted)">碎片 ${prog.shards}/${prog.nextShards}</span>`
                          : prog.owned
                          ? `<span style="font-size:10.5px;color:#ffe078">★ 满阶圆满</span>`
                          : `<span style="font-size:10.5px;color:var(--text-muted)">未解锁 · 可合成</span>`
                      }
                      <div class="vault-actions">
                        ${
                          prog.owned
                            ? `
                              <button class="btn btn-sm ${inLoadout ? 'btn-danger' : ''}" data-toggle-loadout="${base.id}">
                                ${inLoadout ? '卸下' : '🎒 携行'}
                              </button>
                              ${
                                prog.star < 5
                                  ? prog.shards >= prog.nextShards
                                    ? `<button class="btn btn-sm btn-primary" data-star-up="${base.id}" data-use-dust="0">⬆ 碎片升星</button>`
                                    : `<button class="btn btn-sm" data-star-up="${base.id}" data-use-dust="1" ${p.dust < prog.dustUpgradeCost ? 'disabled' : ''}>✨${prog.dustUpgradeCost}尘升星</button>`
                                  : ''
                              }
                            `
                            : `<button class="btn btn-sm ${p.dust >= rMeta.craftCost ? 'btn-primary' : ''}" data-craft-card="${base.id}" ${p.dust < rMeta.craftCost ? 'disabled' : ''}>
                                 🔨 ${rMeta.craftCost}尘合成
                               </button>`
                        }
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;

      this._bindHubNavEvents();

      this.stage.querySelectorAll('.milestone-chest[data-milestone-id]').forEach((btn) => {
        btn.onclick = () => {
          const mid = btn.dataset.milestoneId;
          const m = milestones.find((x) => x.id === mid);
          if (!m || m.claimed) return;
          if (!m.claimable) {
            this.showToast(`收集满 ${m.target} 张卡牌即可开启此宝箱（当前 ${stats.owned}/${m.target}）！`);
            return;
          }
          const res = SHF.Progression.claimCollectionMilestone(mid);
          if (res.ok) {
            SHF.sound.playReveal('legendary');
            const r = res.rewards;
            this.showToast(`🎁 开启 ${m.target} 张图鉴宝箱：+${r.talismans} 祈愿符 · +${r.dust} 星辉尘${r.essence ? ` · +${r.essence} 灵韵` : ''}！`);
            this.render();
          }
        };
      });

      this.stage.querySelectorAll('[data-rfilter]').forEach((b) => {
        b.onclick = () => { this.vaultRarityFilter = b.dataset.rfilter; this.render(); };
      });
      this.stage.querySelectorAll('[data-ffilter]').forEach((b) => {
        b.onclick = () => { this.vaultFactionFilter = b.dataset.ffilter; this.render(); };
      });
      this.stage.querySelectorAll('[data-unequip-id]').forEach((b) => {
        b.onclick = () => {
          SHF.Progression.toggleLoadoutCard(b.dataset.unequipId);
          SHF.sound.playCardDraw();
          this.render();
        };
      });
      this.stage.querySelectorAll('[data-toggle-loadout]').forEach((b) => {
        b.onclick = () => {
          const res = SHF.Progression.toggleLoadoutCard(b.dataset.toggleLoadout);
          if (!res.ok) this.showToast(res.reason);
          else {
            SHF.sound.playDeploy();
            this.showToast(res.equipped ? '已装入战前王牌秘匣！' : '已从王牌秘匣卸下。');
          }
          this.render();
        };
      });
      this.stage.querySelectorAll('[data-star-up]').forEach((b) => {
        b.onclick = () => {
          const useDust = b.dataset.useDust === '1';
          const res = SHF.Progression.upgradeCardStar(b.dataset.starUp, useDust);
          if (!res.ok) this.showToast(res.reason);
          else {
            SHF.sound.playLevelUp();
            this.showToast(`✨ 觉醒成功！升至 ${res.star}★（${SHF.Progression.STAR_BONUS_DESC[res.star]}）`);
          }
          this.render();
        };
      });
      this.stage.querySelectorAll('[data-craft-card]').forEach((b) => {
        b.onclick = () => {
          const res = SHF.Progression.craftCard(b.dataset.craftCard);
          if (!res.ok) this.showToast(res.reason);
          else {
            const c = SHF.CARDS[b.dataset.craftCard];
            SHF.sound.playReveal(c.rarity);
            this.showToast(`🔨 成功合成【${c.name}】！可立即装入王牌秘匣！`);
          }
          this.render();
        };
      });
      this.stage.querySelectorAll('[data-vault-inspect]').forEach((el) => {
        el.onclick = () => {
          const cid = el.dataset.vaultInspect;
          const prog = SHF.Progression.getCardProgress(cid);
          const cardInst = SHF.createCardInstance(cid, false, null, Math.max(1, prog.star));
          const starNote = `当前养成星级：${prog.owned ? prog.star + '★' : '未拥有'} ｜ 2★生命+1 · 3★自动强化+ · 4★攻击+1流光 · 5★减费圆满`;
          this.openCardInspectModal(cardInst, starNote);
        };
      });
    }

    // ==================== SCREEN: ⚡ 神格养成 & 里程碑悬赏 ====================
    renderTalents() {
      const p = SHF.Progression.getProfile();
      const talents = Object.values(SHF.Progression.TALENT_DEFS);
      const quests = SHF.Progression.getQuests();
      const claimableQuests = quests.filter((q) => q.claimable);

      this.stage.innerHTML = `
        <div class="hub-screen">
          ${this._renderHubNavHtml('talents')}

          <div class="talents-quests-grid">
            <section class="setup-panel">
              <div class="setup-panel-title">
                <span>⚡ 祭坛神格养成</span>
                <small>持有 🔮 ${p.essence} 灵韵 · 永久生效</small>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${talents
                  .map((t) => {
                    const lv = p.talents[t.id] || 0;
                    const maxed = lv >= t.maxLv;
                    const cost = SHF.Progression.getTalentCost(t.id);
                    const pipsHtml = Array.from(
                      { length: t.maxLv },
                      (_, idx) => `<span class="talent-pip ${idx < lv ? 'filled' : ''}"></span>`
                    ).join('');
                    return `
                      <div class="talent-card-item ${maxed ? 'maxed' : ''}">
                        <div style="flex:1;min-width:0">
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                            <span style="font-family:var(--font-display);font-size:14.5px;color:var(--gold);font-weight:700">${t.name}</span>
                            <div class="talent-pips" title="等级 ${lv}/${t.maxLv}">${pipsHtml}</div>
                            <span style="font-size:11px;color:#7ef2d4;font-weight:700">${lv}/${t.maxLv}</span>
                          </div>
                          <div style="font-size:11.5px;color:#cfc8b8;margin-top:3px">${t.desc}</div>
                        </div>
                        <button class="btn btn-sm ${!maxed && p.essence >= cost ? 'btn-primary' : ''}"
                                data-up-talent="${t.id}" ${maxed || p.essence < cost ? 'disabled' : ''}>
                          ${maxed ? '满级' : `🔮 ${cost}`}
                        </button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>

            <section class="setup-panel">
              <div class="setup-panel-title">
                <span>📜 远征里程碑悬赏</span>
                ${
                  claimableQuests.length >= 2
                    ? `<button class="btn btn-sm btn-primary" id="btn-claim-all-quests">🎁 一键全领 (${claimableQuests.length})</button>`
                    : `<small>完成领 🎫 祈愿符 / 🔮 灵韵 / ✨ 尘</small>`
                }
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${quests
                  .map((q) => {
                    const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                    return `
                      <div class="quest-card-item ${q.claimable ? 'claimable' : ''} ${q.claimed ? 'claimed' : ''}">
                        <div style="flex:1;min-width:0">
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                            <span style="font-family:var(--font-display);font-size:14px;color:#fff4dc;font-weight:700">${q.title}</span>
                            <span style="font-size:11px;color:var(--gold);font-family:var(--font-mono)">${q.progress}/${q.target}</span>
                          </div>
                          <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">${q.desc}</div>
                          <div class="quest-progress-track"><div class="quest-progress-fill" style="width:${pct}%"></div></div>
                          <div style="font-size:11px;color:#7ef2d4;margin-top:3px">
                            ${q.rewards.talismans ? `🎫+${q.rewards.talismans} ` : ''}${q.rewards.essence ? `🔮+${q.rewards.essence} ` : ''}${q.rewards.dust ? `✨+${q.rewards.dust}` : ''}
                          </div>
                        </div>
                        <button class="btn btn-sm ${q.claimable ? 'btn-primary' : ''}"
                                data-claim-quest="${q.id}" ${!q.claimable ? 'disabled' : ''}>
                          ${q.claimed ? '已领' : q.claimable ? '🎁 领取' : '进行中'}
                        </button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          </div>
        </div>
      `;

      this._bindHubNavEvents();

      const claimAllBtn = document.getElementById('btn-claim-all-quests');
      if (claimAllBtn) {
        claimAllBtn.onclick = () => {
          let tSum = 0;
          let eSum = 0;
          let dSum = 0;
          let cnt = 0;
          claimableQuests.forEach((q) => {
            const res = SHF.Progression.claimQuest(q.id);
            if (res.ok) {
              cnt++;
              tSum += res.rewards.talismans || 0;
              eSum += res.rewards.essence || 0;
              dSum += res.rewards.dust || 0;
            }
          });
          if (cnt > 0) {
            SHF.sound.playReveal('legendary');
            this.showToast(`🎁 一键领取 ${cnt} 项悬赏：🎫+${tSum} 祈愿符 · 🔮+${eSum} 灵韵 · ✨+${dSum} 星辉尘！`);
            this.render();
          }
        };
      }

      this.stage.querySelectorAll('[data-up-talent]').forEach((btn) => {
        btn.onclick = () => {
          const res = SHF.Progression.upgradeTalent(btn.dataset.upTalent);
          if (!res.ok) this.showToast(res.reason);
          else {
            SHF.sound.playLevelUp();
            this.showToast(`⚡ 神格升级成功！当前 Lv.${res.level}`);
          }
          this.render();
        };
      });

      this.stage.querySelectorAll('[data-claim-quest]').forEach((btn) => {
        btn.onclick = () => {
          const res = SHF.Progression.claimQuest(btn.dataset.claimQuest);
          if (!res.ok) this.showToast(res.reason);
          else {
            SHF.sound.playReveal('legendary');
            const rw = res.rewards;
            this.showToast(`🎁 领取成功！获得 🎫+${rw.talismans || 0} 祈愿符 🔮+${rw.essence || 0} 灵韵 ✨+${rw.dust || 0} 尘`);
          }
          this.render();
        };
      });
    }

    // ==================== SCREEN 2: 3-ACT BRANCHING MAP ====================
    renderMap() {
      const r = this.run;
      const actInfo = SHF.ACTS[r.act - 1];
      const available = new Set(SHF.Campaign.getAvailableNodes(r));
      const visited = new Set(r.visitedNodes);

      const colsHtml = r.map.rows
        .map((row, rIdx) => {
          const nodesHtml = row
            .map((node) => {
              const meta = NODE_META[node.type];
              const isAvail = available.has(node.id);
              const isVis = visited.has(node.id);
              const isCurr = r.currentNodeId === node.id;
              let sub = '';
              if (node.encounterId && SHF.ENCOUNTERS[node.encounterId]) {
                const encInfo = SHF.ENCOUNTERS[node.encounterId];
                const shortName = encInfo.name.split('·')[0].trim();
                sub = node.type === 'boss' ? `${shortName} ♥${encInfo.hqHp + ((r.ascension || 0) * 3)}` : encInfo.name;
              }
              return `
                <div class="map-node ${node.type} ${isAvail ? 'available' : ''} ${isVis ? 'visited' : ''} ${isCurr ? 'current' : ''}"
                     data-node-id="${node.id}">
                  ${isCurr ? `<span class="map-node-pill curr">当前</span>` : isAvail ? `<span class="map-node-pill next">可选</span>` : ''}
                  <span class="map-node-icon">${meta.icon}</span>
                  <span class="map-node-label">${meta.label}</span>
                  ${sub ? `<span class="map-node-sub">${sub}</span>` : ''}
                </div>
              `;
            })
            .join('');
          return `
            <div class="map-col">
              <span class="map-col-label">${rIdx === 5 ? '境主决战' : `第 ${rIdx + 1} 程`}</span>
              ${nodesHtml}
            </div>
          `;
        })
        .join('');

      this.stage.innerHTML = `
        <div class="map-screen">
          <div class="map-header">
            <div>
              <h2>${actInfo.name}</h2>
              <p>${actInfo.subtitle}</p>
            </div>
            <div style="font-size:13px;color:var(--gold)">
              选择发光的前方节点推进远征
            </div>
          </div>

          <div class="map-canvas-wrap" id="map-canvas-wrap">
            <div class="map-inner" id="map-inner">
              <svg class="map-svg-edges" id="map-svg-edges"></svg>
              <div class="map-columns">${colsHtml}</div>
            </div>
          </div>

          <div class="map-legend">
            <div class="map-legend-items">
              <span>⚔️ 妖氛遭遇：常规战线交锋</span>
              <span>💀 凶煞精英：高额玄玉 + 必掉遗物</span>
              <span>🔥 祭坛休整：回血 / 涤荡理智 / 祭炼升级</span>
              <span>❓ 山海奇遇：随机秘闻抉择</span>
              <span>🏮 鬼市商铺：购牌、购遗物、焚牌</span>
              <span>👁️ 境主决战：击败进入下一境</span>
            </div>
            <span>已胜 ${r.battlesWon} 战</span>
          </div>
        </div>
      `;

      this.stage.querySelectorAll('.map-node.available').forEach((el) => {
        el.onclick = () => this.enterMapNode(el.dataset.nodeId);
      });

      const redraw = () => this._drawMapEdges(r.map, visited, available);
      requestAnimationFrame(() => requestAnimationFrame(redraw));
      if (this._mapResizeObs) {
        this._mapResizeObs.disconnect();
        this._mapResizeObs = null;
      }
      const inner = document.getElementById('map-inner');
      if (inner && typeof ResizeObserver !== 'undefined') {
        this._mapResizeObs = new ResizeObserver(redraw);
        this._mapResizeObs.observe(inner);
      }
    }

    _drawMapEdges(map, visited, available) {
      const inner = document.getElementById('map-inner');
      const svg = document.getElementById('map-svg-edges');
      if (!inner || !svg) return;
      const rect = inner.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
      svg.setAttribute('width', String(rect.width));
      svg.setAttribute('height', String(rect.height));

      const coords = {};
      inner.querySelectorAll('.map-node').forEach((el) => {
        const nr = el.getBoundingClientRect();
        coords[el.dataset.nodeId] = {
          x: nr.left - rect.left + nr.width / 2,
          y: nr.top - rect.top + nr.height / 2
        };
      });

      let paths = '';
      map.rows.forEach((row) => {
        row.forEach((node) => {
          const from = coords[node.id];
          if (!from) return;
          node.nextIds.forEach((nid) => {
            const to = coords[nid];
            if (!to) return;
            const isNextAvail = node.id === this.run.currentNodeId && available.has(nid);
            const isActive = isNextAvail || (visited.has(node.id) && visited.has(nid));
            const color = isNextAvail ? '#62f0cc' : isActive ? '#e4c173' : 'rgba(206, 169, 98, 0.22)';
            const width = isNextAvail ? 3 : isActive ? 2.4 : 1.4;
            const cls = isNextAvail ? 'class="map-edge-flow"' : '';
            const dash = isNextAvail ? 'stroke-dasharray="7 5"' : isActive ? '' : 'stroke-dasharray="5 5"';
            const isHorizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
            let d;
            if (isHorizontal) {
              const mx = (from.x + to.x) / 2;
              d = `M${from.x},${from.y} C${mx},${from.y} ${mx},${to.y} ${to.x},${to.y}`;
            } else {
              const my = (from.y + to.y) / 2;
              d = `M${from.x},${from.y} C${from.x},${my} ${to.x},${my} ${to.x},${to.y}`;
            }
            paths += `<path ${cls} d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${dash}/>`;
          });
        });
      });

      svg.innerHTML = paths;
    }

    enterMapNode(nodeId) {
      const node = SHF.Campaign.findMapNode(this.run.map, nodeId);
      if (!node) return;

      this.activeNode = node;
      this.run.currentRow = node.row;
      this.run.currentNodeId = node.id;
      if (!this.run.visitedNodes.includes(node.id)) {
        this.run.visitedNodes.push(node.id);
      }
      SHF.Campaign.saveRun(this.run);

      if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
        const enc = SHF.ENCOUNTERS[node.encounterId];
        this.startBattle(enc);
      } else if (node.type === 'campfire') {
        SHF.sound.playOrder();
        this.screen = 'campfire';
        this.render();
      } else if (node.type === 'shop') {
        SHF.sound.playCardDraw();
        this.shopData = SHF.Campaign.generateShopInventory(this.run);
        this.screen = 'shop';
        this.render();
      } else if (node.type === 'event') {
        SHF.sound.playOrder();
        this.eventData = SHF.Campaign.pickMysteryEvent(this.run);
        this.eventResultText = null;
        this.screen = 'event';
        this.render();
      }
    }

    // ==================== SCREEN 3: KARDS TACTICAL BATTLEFIELD ====================
    startBattle(encounter) {
      this.selHandIdx = null;
      this.selUnitUid = null;
      this.enemyTurnRunning = false;
      this.animating = false;
      this.mobileLogOpen = false;
      this.battleEndAcknowledged = false;
      this.mulliganMarked = new Set();
      this.mulliganDismissed = false;
      this._lastLethalNotified = false;
      this._pendingDeployFx = [];
      this._pendingAdvanceFx = [];
      if (SHF.fx && SHF.fx.setSpeedScale) {
        SHF.fx.setSpeedScale(this.battleSpeed === 2 ? 0.56 : 1);
      }
      this.coachFlags = { deployed: false, advanced: false, attacked: false };

      this.combat = new SHF.CombatEngine(this.run, encounter, (evType, payload) => {
        if (evType === 'deploy') {
          SHF.sound.playDeploy();
          if (payload.unit) {
            this._pendingDeployFx.push({ uid: payload.unit.uid, faction: payload.unit.faction, rarity: payload.unit.rarity });
          }
          if (payload.side === 'enemy' && payload.unit) {
            SHF.fx.pushCallout(`敌方部署 · ${payload.unit.name}`, `${payload.unit.atk}/${payload.unit.hp}（点击可查看敌方牌效果）`, 'enemy');
          }
        } else if (evType === 'advance') {
          SHF.sound.playAdvance();
          if (payload.unit) {
            this._pendingAdvanceFx.push({ uid: payload.unit.uid, owner: payload.unit.owner });
          }
          if (payload.capturedNew) {
            SHF.fx.pushCallout(
              payload.unit.owner === 'player' ? '▲ 己方成功夺取中央界线！' : '⚠ 敌军抢占中央界线！',
              payload.unit.owner === 'player'
                ? '前线近战单位现在可以直接攻击敌方后阵与祭坛'
                : '须先消灭敌方前线部队，才能重新推进',
              payload.unit.owner === 'player' ? 'kunlun' : 'enemy'
            );
          }
        } else if (evType === 'attack') {
          SHF.sound.playAttack(payload.attacker ? payload.attacker.unitClass : 'beast');
        } else if (evType === 'orderCast') {
          SHF.sound.playOrder();
        } else if (evType === 'trigger') {
          SHF.fx.pushCallout(payload.title, payload.detail, payload.tone || 'gold');
        } else if (evType === 'mythicTrigger') {
          SHF.fx.playMythicTrigger(payload.unit, payload.detail || '');
        } else if (evType === 'unitDamaged' && payload.unit) {
          const popCls = payload.amount >= 4 ? 'dmg crit' : 'dmg';
          this.spawnFloatPop(`.unit-tile[data-unit-uid="${payload.unit.uid}"]`, `-${payload.amount}${payload.amount >= 4 ? '!' : ''}`, popCls);
          if (payload.amount >= 4 && SHF.fx && SHF.fx.triggerScreenShake) SHF.fx.triggerScreenShake('sm');
        } else if (evType === 'unitDied' && payload.unit) {
          if (SHF.fx && typeof SHF.fx.playDeathShatter === 'function') {
            SHF.fx.playDeathShatter(`.unit-tile[data-unit-uid="${payload.unit.uid}"]`, payload.unit.faction);
          }
          if (SHF.fx && SHF.fx.triggerScreenShake) SHF.fx.triggerScreenShake('sm');
        } else if (evType === 'hqDamaged') {
          const sel = payload.side === 'enemy' ? '#enemy-hq' : '#player-hq';
          const popCls = payload.amount >= 4 ? 'dmg crit' : 'dmg';
          this.spawnFloatPop(sel, `-${payload.amount}${payload.amount >= 4 ? '!' : ''}`, popCls);
          if (SHF.fx && SHF.fx.triggerScreenShake) SHF.fx.triggerScreenShake(payload.amount >= 4 ? 'lg' : 'md');
          if (SHF.ambient && payload.amount >= 3) SHF.ambient.pulseImpact('#ff5242');
        } else if (evType === 'combo' && payload.streak >= 2) {
          if (SHF.sound && SHF.sound.playComboChime) SHF.sound.playComboChime(payload.streak);
          if (SHF.fx && SHF.fx.showComboBadge) SHF.fx.showComboBadge(payload.streak);
        } else if (evType === 'bossPhase2') {
          if (SHF.sound && SHF.sound.playBossEnrage) SHF.sound.playBossEnrage();
          if (SHF.ambient) SHF.ambient.pulseImpact('#ff3a54');
          if (SHF.fx && SHF.fx.playBossPhase2CutIn) {
            SHF.fx.playBossPhase2CutIn(payload.bossName, payload.title, payload.quote, payload.effectText);
          }
        } else if (evType === 'hqHealed') {
          const sel = payload.side === 'enemy' ? '#enemy-hq' : '#player-hq';
          this.spawnFloatPop(sel, `+${payload.amount}`, 'heal');
        } else if (evType === 'sanChange' && Math.abs(payload.delta) >= 3) {
          this.spawnFloatPop('.stat-chip.san', `${payload.delta > 0 ? '+' : ''}${payload.delta} SAN`, 'san');
        } else if (evType === 'counterTrigger') {
          SHF.sound.playCounterTrigger();
          SHF.fx.pushCallout(`⚡ 诡契触发：${payload.card.name}`, payload.card.desc, 'carcosa');
        } else if (evType === 'madnessAwaken') {
          SHF.sound.playMadnessWhisper();
          SHF.fx.pushCallout('👁️ 理智跌破临界：狂启觉醒！', '晦蚀效果全面激发；理智归零时回合末将受反噬', 'eldritch');
        } else if (evType === 'turnStart') {
          this._lastLethalNotified = false;
          if (payload.side === 'player') {
            SHF.sound.playTurnGong();
            SHF.fx.showTurnBanner(`你的回合 · 第 ${payload.turn} 回合`, `灵力回满并抽牌（目标：击破敌方祭坛）`, 'player');
          } else {
            SHF.fx.showTurnBanner(`敌军回合 · ${encounter.name}`, '观察敌方部署、进军与攻势', 'enemy');
          }
        }
      });

      this.screen = 'battle';
      this.render();

      // First time entering combat: pop a super-clear 3-card visual briefing so player immediately knows HOW TO WIN, card types, starting hand, and SAN!
      if (!this.briefingSeen) {
        this.briefingSeen = true;
        this._saveFlag(BRIEFED_KEY, true);
        this.openQuickBriefingModal(true);
      }
    }

    // Dynamic First-Battle Interactive Coach (Teaches KARDS rules by doing!)
    getCoachTip() {
      if (this.coachDismissed || !this.combat) return null;
      const c = this.combat;
      const s = c.state;
      if (s.phase !== 'playing') return null;

      if (s.activeSide !== 'player' || this.enemyTurnRunning) {
        return { step: '观战', text: '敌军正在行动中……点击场上任意敌方卡牌可随时查看它的技能和词条！' };
      }

      const playableHandIdx = s.playerHand.findIndex((_, i) => c.canPlayCard('player', i));
      const movableUnit = s.playerSupport.find((u) => c.canUnitMove(u));
      const attackableUnit = c.getAllUnits('player').find((u) => c.canUnitAttack(u));

      if (!this.coachFlags.deployed && playableHandIdx >= 0) {
        const card = s.playerHand[playableHandIdx];
        return {
          step: '第 1 步 · 部署',
          text: `<strong>向上拖动</strong>下方发光的【${card.name}】到战场（或点击两次），消耗左上角大数字灵力出牌！`
        };
      }
      if (!this.coachFlags.advanced && movableUnit) {
        return {
          step: '第 2 步 · 抢占界线',
          text: `<strong>拖动【${movableUnit.name}】进中间的【中央界线】</strong>（支付「驭${c.getEffectiveOpCost(movableUnit, 'move')}」灵力）！近战单位只有占领前线才能打敌方祭坛。`
        };
      }
      if (!this.coachFlags.attacked && attackableUnit) {
        return {
          step: '第 3 步 · 发动攻击',
          text: `<strong>拖动发光单位【${attackableUnit.name}】指向敌人或敌方祭坛</strong>发起攻击！咒炮/翼魇可在后阵直接打击全场。`
        };
      }
      if (playableHandIdx < 0 && !movableUnit && !attackableUnit) {
        return {
          step: '回合结束',
          text: '本回合可用灵力或行动已用完（新部署单位下回合就绪）。点击<strong>【结束回合】</strong>查看敌军出招！'
        };
      }
      if (this.coachFlags.deployed && (this.coachFlags.advanced || this.coachFlags.attacked)) {
        return {
          step: '核心诀窍',
          text: '很好！点击任意<strong>敌方单位</strong>可查技能；记住「召唤费」和「驭X 行动费」共用灵力！'
        };
      }
      return null;
    }

    renderBattle() {
      const c = this.combat;
      const s = c.state;

      const selectedCard = this.selHandIdx !== null ? s.playerHand[this.selHandIdx] : null;
      const selectedUnit = this.selUnitUid ? c.findUnit(this.selUnitUid) : null;

      let canDeployUnit = false;
      let orderTargetSet = new Set();
      let orderTargetHQ = null;

      if (selectedCard && s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating) {
        if (selectedCard.unitClass === 'order') {
          const ts = c.getValidOrderTargets('player', selectedCard);
          ts.forEach((t) => {
            if (t.type === 'unit') orderTargetSet.add(t.uid);
            if (t.type === 'hq') orderTargetHQ = t.side;
          });
        } else if (selectedCard.unitClass !== 'countermeasure') {
          canDeployUnit = c.canPlayCard('player', this.selHandIdx);
        }
      }

      let canSelectedAdvance = false;
      let attackTargetUnitSet = new Set();
      let attackTargetEnemyHQ = false;

      if (selectedUnit && s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating) {
        canSelectedAdvance = c.canUnitMove(selectedUnit);
        if (c.canUnitAttack(selectedUnit)) {
          c.getValidAttackTargets(selectedUnit).forEach((t) => {
            if (t.type === 'unit') attackTargetUnitSet.add(t.uid);
            if (t.type === 'hq' && t.side === 'enemy') attackTargetEnemyHQ = true;
          });
        }
      }

      const hasAnyAction =
        s.activeSide === 'player' &&
        !this.enemyTurnRunning &&
        s.phase === 'playing' &&
        (c.canUseAltarSkill() ||
          s.playerHand.some((_, idx) => c.canPlayCard('player', idx)) ||
          c.getAllUnits('player').some((u) => c.canUnitMove(u) || c.canUnitAttack(u)));

      const renderUnitTile = (u) => {
        const effAtk = c.getEffectiveAtk(u);
        const effOp = c.getEffectiveOpCost(u, 'attack');
        const clsInfo = SHF.UNIT_CLASSES[u.unitClass];
        const canAct =
          u.owner === 'player' &&
          s.activeSide === 'player' &&
          !this.enemyTurnRunning &&
          !this.animating &&
          (c.canUnitMove(u) || c.canUnitAttack(u));
        const isSel = this.selUnitUid === u.uid;
        const isEnemyAtkTarget = attackTargetUnitSet.has(u.uid);
        const isOrderTarget = orderTargetSet.has(u.uid);
        const isAllyOrderTarget = isOrderTarget && u.owner === 'player';
        const isEnemyOrderTarget = isOrderTarget && u.owner === 'enemy';

        let previewHtml = '';
        if (isEnemyAtkTarget && selectedUnit) {
          const pv = c.previewCombat(selectedUnit, { type: 'unit', uid: u.uid });
          let txt = `造成 ${pv.deal}`;
          if (pv.noRetaliation) txt += ' · 无伤';
          else if (pv.ambushFirst) txt += ` · ⚠伏击受${pv.take}`;
          else txt += ` / 受${pv.take}`;
          if (pv.killsTarget) txt += ' ☠';
          previewHtml = `<div class="preview-badge">${txt}</div>`;
        }

        // Crisp unit readiness chip ONLY when unit cannot act yet (ready units already glow jade cleanly without cluttering art!)
        let statusChip = '';
        if (u.owner === 'player' && !u.pinned && !canAct) {
          if (u.summoningSick && !u.tempBlitz) statusChip = `<span class="unit-status-chip">待命</span>`;
          else if (u.attacksThisTurn > 0 || (u.movedThisTurn && u.unitClass !== 'titan')) {
            statusChip = `<span class="unit-status-chip">已行动</span>`;
          }
        }

        const kwHtml = u.keywords
          .map((k) => {
            const kd = SHF.KEYWORDS[k];
            return kd ? `<span class="kw-mini" style="color:${kd.color}">${kd.name}</span>` : '';
          })
          .join('');

        const uRarity = (SHF.CARDS[u.id] && SHF.CARDS[u.id].rarity) || 'common';
        return `
          <div class="unit-tile ${u.owner}-unit rarity-${uRarity} ${canAct ? 'ready' : ''} ${isSel ? 'selected' : ''}
                      ${isEnemyAtkTarget || isEnemyOrderTarget ? 'targetable' : ''}
                      ${isAllyOrderTarget ? 'targetable-ally' : ''}
                      ${u.pinned ? 'pinned' : ''}"
               data-unit-uid="${u.uid}"
               data-owner="${u.owner}">
            ${previewHtml}
            <div class="unit-tile-inner">
              <div class="unit-art">
                ${SHF.renderArtSVG(u.artId, u.faction, uRarity)}
                <div class="unit-top-left">
                  <span class="op-pill ${effOp === 0 ? 'free' : ''}" title="驭行费：移动或攻击消耗的灵力">驭${effOp}</span>
                </div>
                ${statusChip}
                <span class="class-badge" title="${clsInfo.name}：${clsInfo.desc}">${clsInfo.short}</span>
                ${u.armor > 0 ? `<span class="armor-tag" title="甲胄：每次战斗伤害减免 ${u.armor}">甲${u.armor}</span>` : ''}
                <div class="unit-kw-strip">${kwHtml}</div>
                ${u.pinned ? `<div class="pin-banner"><span>压制中</span></div>` : ''}
              </div>
              <div class="unit-footer">
                <span class="stat-orb atk ${effAtk > u.baseAtk ? 'buffed' : ''}">${effAtk}</span>
                <span class="unit-name-mini">${u.name}</span>
                <span class="stat-orb hp ${u.hp < u.maxHp ? 'damaged' : ''}">${u.hp}</span>
              </div>
            </div>
          </div>
        `;
      };

      const flLabel =
        s.frontlineOwner === 'player'
          ? '✦ 己方控线'
          : s.frontlineOwner === 'enemy'
          ? '✦ 敌方控线'
          : '◈ 界线空置';
      const flDesc =
        s.frontlineOwner === 'player'
          ? '前线单位可直接进攻敌方后阵与祭坛，敌军无法推进'
          : s.frontlineOwner === 'enemy'
          ? '须先消灭敌方前线部队方可夺回中央界线'
          : '拖入己方后阵单位（付驭行费）即可抢占前线';

      const moveOpCost = selectedUnit ? c.getEffectiveOpCost(selectedUnit, 'move') : 0;

      let enemyHqPreview = '';
      if (attackTargetEnemyHQ && selectedUnit) {
        const dmg = c.getEffectiveAtk(selectedUnit);
        enemyHqPreview = `<div class="preview-badge">直击祭坛 -${dmg}${dmg >= s.enemyHp ? ' 🏆斩杀!' : ''}</div>`;
      }

      const orbsHtml = Array.from({ length: Math.max(s.playerMaxKredits, s.playerKredits) }, (_, i) =>
        `<span class="k-orb ${i < s.playerKredits ? 'filled' : ''}"></span>`
      ).join('');

      let inspTitle = '战术提示';
      let inspBody = '拖牌上场，拖发光单位进军或进攻；点敌方单位看技能。';
      if (selectedCard) {
        inspTitle = `${selectedCard.name} · ${SHF.UNIT_CLASSES[selectedCard.unitClass].name}`;
        inspBody =
          selectedCard.unitClass === 'order'
            ? `${selectedCard.desc}<br/><strong style="color:var(--jade)">拖向或点击高亮目标施放此敕令！</strong>`
            : `${selectedCard.desc}<br/><strong style="color:var(--jade)">拖入或点击发光的【己方后阵】部署！</strong>`;
      } else if (selectedUnit) {
        const cls = SHF.UNIT_CLASSES[selectedUnit.unitClass];
        inspTitle = `${selectedUnit.name}（${cls.name}）`;
        inspBody = `${selectedUnit.desc}<br/><span style="color:var(--gold)">驭行费：${c.getEffectiveOpCost(selectedUnit, 'attack')} 灵力</span>` +
          (canSelectedAdvance ? `<br/><strong style="color:var(--jade)">▲ 可拖入或点击中央界线进军（耗 ${moveOpCost} 灵力）</strong>` : '') +
          (attackTargetUnitSet.size > 0 || attackTargetEnemyHQ ? `<br/><strong style="color:#ff8b7a">⚔ 可拖向或点击红框目标发动攻击</strong>` : '');
      }

      const countersHtml = s.playerCounters
        .map((cm) => `<span class="counter-chip" title="${cm.name}：${cm.desc}">诡契·${cm.name}</span>`)
        .join('');

      const coach = this.getCoachTip();
      const coachHtml = coach
        ? `
          <div class="coach-bar" id="coach-bar">
            <span class="coach-text"><strong>💡 ${coach.step}：</strong>${coach.text}</span>
            <button class="btn btn-sm" id="btn-dismiss-coach" style="flex-shrink:0">知道了</button>
          </div>
        `
        : '';

      const enemyIntent = c.getEnemyIntent();
      const resonances = c.getActiveResonances();
      const resonanceHtml =
        resonances.length > 0
          ? `
            <div class="resonance-strip" id="resonance-strip">
              ${resonances
                .map((r) => {
                  const chipTone = r.tone === 'eldritch' ? 'abyss' : r.tone === 'kunlun' ? 'jade' : 'gold';
                  return `<span class="resonance-chip ${chipTone}" title="${r.name}：${r.desc}">✦ ${r.name} · ${r.desc}</span>`;
                })
                .join('')}
            </div>
          `
          : '';

      const altarSkill = SHF.ALTAR_SKILLS && SHF.ALTAR_SKILLS[s.mainFaction];
      const altarCost = c.getAltarSkillCost();
      const altarUsed = !!s.altarSkillUsedThisTurn;
      const altarReady = !this.enemyTurnRunning && !this.animating && c.canUseAltarSkill();
      const altarSkillDesktopHtml = altarSkill
        ? `
          <button class="altar-skill-btn ${altarUsed ? 'used' : altarReady ? 'ready' : ''}"
                  id="btn-altar-skill"
                  ${altarReady ? '' : 'disabled'}
                  title="神坛主动秘仪（每回合 1 次）：${altarSkill.desc}">
            <span class="altar-skill-cost">${altarCost}</span>
            <span class="altar-skill-main">
              <span class="altar-skill-name">${altarUsed ? '✓ ' : '✦ '}${altarSkill.name}</span>
              <span class="altar-skill-sub">${altarUsed ? '本回合已施放' : altarSkill.desc}</span>
            </span>
          </button>
        `
        : '';
      const altarSkillMobileHtml = altarSkill
        ? `
          <button class="altar-skill-btn ${altarUsed ? 'used' : altarReady ? 'ready' : ''}"
                  id="btn-mob-altar-skill"
                  ${altarReady ? '' : 'disabled'}
                  title="${altarSkill.name}：${altarSkill.desc}">
            <span class="altar-skill-cost">${altarCost}</span>
            <span class="altar-skill-name">${altarSkill.name}</span>
          </button>
        `
        : '';

      let mulliganOverlayHtml = '';
      if (s.mulliganAvailable && !this.mulliganDismissed && s.phase === 'playing') {
        const markCount = this.mulliganMarked.size;
        mulliganOverlayHtml = `
          <div class="mulligan-overlay" id="mulligan-overlay">
            <div class="mulligan-panel">
              <div class="mulligan-header">
                <div class="mulligan-title">🎴 起手调度 · 替换手牌</div>
                <div class="mulligan-sub">敌方首领：<strong>${s.enemyName}</strong>（${enemyIntent.text}）</div>
                <div class="mulligan-hint">点击不想要的高费牌标记【替换】，将洗回牌库并重抽等量新牌（仅开局 1 次）</div>
              </div>
              <div class="mulligan-cards-row">
                ${s.playerHand
                  .map((card, idx) => {
                    const marked = this.mulliganMarked.has(idx);
                    return `
                      <div class="mulligan-card-wrap ${marked ? 'marked-swap' : ''}" data-mulligan-idx="${idx}">
                        ${this._renderFullCard(card, { large: false })}
                        <span class="swap-stamp">🔄 替换</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
              <div class="mulligan-actions">
                <button class="btn" id="btn-mulligan-keep">⚔️ 保留起手直接开战</button>
                <button class="btn btn-primary" id="btn-mulligan-swap">
                  ${markCount > 0 ? `🔄 替换已选 (${markCount}张) 并开战` : '✓ 确认起手开战'}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      let mobileHint = '向上拖动手牌出牌；拖动发光单位进军或攻击；点击敌方卡牌查效果';
      let mobileConfirmLabel = '';
      if (selectedCard) {
        const isGlobalInstant =
          selectedCard.unitClass === 'countermeasure' ||
          (selectedCard.unitClass === 'order' && selectedCard.targetType === 'none');
        if (isGlobalInstant) {
          mobileHint = `<strong>${selectedCard.name}</strong>：${selectedCard.desc}`;
          mobileConfirmLabel = selectedCard.unitClass === 'countermeasure' ? '布设诡契' : '施放敕令';
        } else if (selectedCard.unitClass === 'order') {
          mobileHint = `<strong>${selectedCard.name}</strong>：${selectedCard.desc}（拖向或点击高亮目标）`;
        } else {
          mobileHint = `<strong>${selectedCard.name}</strong>：${selectedCard.desc}`;
          mobileConfirmLabel = '部署至后阵';
        }
      } else if (selectedUnit) {
        mobileHint = `<strong>${selectedUnit.name}</strong>（驭${c.getEffectiveOpCost(selectedUnit, 'attack')}）：${selectedUnit.desc}`;
      } else if (s.activeSide !== 'player' || this.enemyTurnRunning) {
        mobileHint = `敌军【${s.enemyName}】正在行动中…点击敌方单位可查看效果`;
      }

      const mobileLogDrawerHtml = this.mobileLogOpen
        ? `
          <div class="mobile-log-backdrop" id="mobile-log-backdrop">
            <div class="mobile-log-sheet">
              <div style="display:flex;align-items:center;justify-content:space-between">
                <strong style="font-family:var(--font-display);color:var(--gold);font-size:15px">📜 实时战报与局势</strong>
                <button class="btn btn-sm" id="btn-close-mob-log">✕ 关闭</button>
              </div>
              <div style="font-size:12px;color:#d6ceb8;line-height:1.45">
                <div><strong>敌方天赋：</strong>${s.enemyPassiveName} — ${s.enemyPassiveDesc}</div>
                <div><strong>我方天赋：</strong>${s.mainFactionInfo.passiveName} — ${s.mainFactionInfo.passiveDesc}</div>
              </div>
              <div class="log-box">
                ${s.log.map((l) => `<div class="log-line ${l.tone}">${l.text}</div>`).join('')}
              </div>
            </div>
          </div>
        `
        : '';

      // Explicit Battle Outcome Overlay right ON TOP of final battlefield so the match NEVER vanishes abruptly!
      let battleEndOverlayHtml = '';
      if (s.phase !== 'playing' && !this.battleEndAcknowledged) {
        const isWin = s.phase === 'victory';
        const mvp = c.getMvpSummary ? c.getMvpSummary() : null;
        const mvpHtml = mvp
          ? `
            <div class="mvp-scorecard">
              ${
                mvp.mvpUnit
                  ? `
                    <div class="mvp-unit-banner">
                      <span>🏅 本场 MVP 王牌：<strong>${mvp.mvpUnit.name}</strong></span>
                      <span style="color:#ffd978;font-weight:800">累计输出 ${mvp.mvpUnit.dmg} 伤</span>
                    </div>
                  `
                  : ''
              }
              <div class="mvp-stats-grid">
                <div class="mvp-stat-cell"><span>总造成伤害</span><strong>${mvp.totalDmgDealt}</strong></div>
                <div class="mvp-stat-cell"><span>击杀敌军</span><strong>${mvp.unitsKilled}</strong></div>
                <div class="mvp-stat-cell"><span>夺线次数</span><strong>${mvp.frontlinesCaptured}</strong></div>
                <div class="mvp-stat-cell"><span>最高连击</span><strong>×${mvp.maxCombo}</strong></div>
              </div>
            </div>
          `
          : '';
        battleEndOverlayHtml = `
          <div class="battle-end-overlay">
            <div class="battle-end-card ${isWin ? 'victory' : 'defeat'}">
              <h2>${isWin ? '🏆 战线告捷！' : '💀 祭坛崩塌'}</h2>
              <div class="battle-end-reason">
                ${s.lastFatalCause || (isWin ? `成功镇压【${s.enemyName}】！` : '己方祭坛生命值归零。')}
              </div>
              <div style="font-size:12px;color:var(--text-muted)">
                共历经 ${s.turn} 回合 ｜ 剩余生命 ${s.playerHp}/${s.playerMaxHp} ｜ 当前理智 ${s.san}
              </div>
              ${mvpHtml}
              <div style="display:flex;justify-content:center;gap:10px;margin-top:4px">
                <button class="btn btn-primary" id="btn-battle-continue" style="padding:10px 24px;font-size:15px">
                  ${isWin ? '领取战利品 →' : '查看远征结算 →'}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      const lethalInfo =
        !this.enemyTurnRunning && !this.animating && s.phase === 'playing' && c.hasLethalOnBoard
          ? c.hasLethalOnBoard()
          : { lethal: false, totalDamage: 0 };
      if (lethalInfo.lethal && !this._lastLethalNotified) {
        this._lastLethalNotified = true;
        if (SHF.sound && SHF.sound.playLethalPing) SHF.sound.playLethalPing();
      } else if (!lethalInfo.lethal) {
        this._lastLethalNotified = false;
      }
      const lethalBadgeHtml = lethalInfo.lethal
        ? `<div class="lethal-badge" id="lethal-badge" title="当前场上就绪单位本回合可直接打出 ${lethalInfo.totalDamage} 点伤害击破敌方祭坛！">☠ 斩杀就绪 (${lethalInfo.totalDamage}伤)</div>`
        : '';

      const enemyHpPct = Math.max(0, Math.min(100, Math.round((s.enemyHp / Math.max(1, s.enemyMaxHp)) * 100)));
      const playerHpPct = Math.max(0, Math.min(100, Math.round((s.playerHp / Math.max(1, s.playerMaxHp)) * 100)));
      const isBossBattle = c.encounter && c.encounter.tier === 'boss';

      this.stage.innerHTML = `
        <div class="battle-screen">
          <!-- DEDICATED LEFT HERO ALTAR COLUMN (Desktop & Landscape); lifts into full-width strips on Portrait -->
          <aside class="altar-column" id="altar-column">
            <div class="hq-card enemy-hq ${attackTargetEnemyHQ || orderTargetHQ === 'enemy' ? 'targetable' : ''}" id="enemy-hq">
              ${lethalBadgeHtml}
              ${enemyHqPreview}
              <div class="hq-art-bg">${SHF.renderArtSVG(s.enemyArtId, 'rlyeh')}</div>
              <div class="hq-content">
                <div class="hq-head-wrap">
                  <div class="hq-title-row">
                    <div style="min-width:0">
                      <span class="hq-role-tag enemy">🎯 敌方祭坛</span>
                      <div class="hq-name">${s.enemyName}</div>
                      <div class="hq-sub">${s.enemyTitle}</div>
                    </div>
                    <div class="hq-hp-badge" title="敌方老家生命：打到 0 即赢得本场战斗！">${s.enemyHp}</div>
                  </div>
                  <div class="hq-hp-bar" title="${isBossBattle ? '境主血量（过半 50% 刻度将触发二阶段狂暴！）' : `敌方生命 ${s.enemyHp}/${s.enemyMaxHp}`}">
                    <div class="hq-hp-fill enemy" style="width:${enemyHpPct}%"></div>
                    ${isBossBattle ? `<span class="boss-p2-notch ${s.bossPhase2Triggered ? 'triggered' : ''}" title="50% 二阶段狂暴线"></span>` : ''}
                  </div>
                </div>
                <div class="hq-bottom-stack">
                  <div class="hq-meta-row">
                    <span>灵 ${s.enemyKredits}/${s.enemyMaxKredits}</span>
                    <span>手牌 ${s.enemyHand.length}</span>
                  </div>
                  <div class="enemy-intent-chip ${enemyIntent.urgent ? 'urgent' : ''}" id="enemy-intent-chip" title="敌方首领天赋触发倒计时预告（点击查看首领详情）">
                    ${enemyIntent.urgent ? '⚠' : '⏳'} ${enemyIntent.text}
                  </div>
                  <div class="hq-passive-pill" id="enemy-passive-pill" title="${s.enemyPassiveName}：${s.enemyPassiveDesc}">
                    ✦ ${s.enemyPassiveName}
                  </div>
                </div>
              </div>
            </div>

            <div class="frontline-banner owner-${s.frontlineOwner} ${canSelectedAdvance ? 'can-advance-here' : ''}" id="frontline-banner" title="${flDesc}">
              <div class="frontline-status">${flLabel}</div>
              <div class="frontline-desc">${flDesc}</div>
            </div>

            <div class="hq-card player-hq ${orderTargetHQ === 'player' ? 'targetable-ally' : ''}" id="player-hq">
              <div class="hq-art-bg">${SHF.renderArtSVG(s.mainFactionInfo.artId, s.mainFaction)}</div>
              <div class="hq-content">
                <div class="hq-head-wrap">
                  <div class="hq-title-row">
                    <div style="min-width:0">
                      <span class="hq-role-tag player">🛡️ 我方祭坛</span>
                      <div class="hq-name">${s.mainFactionInfo.hqName}</div>
                      <div class="hq-sub">${s.mainFactionInfo.name}</div>
                    </div>
                    <div class="hq-hp-badge" title="我方老家生命：归零则失败">${s.playerHp}</div>
                  </div>
                  <div class="hq-hp-bar" title="我方生命 ${s.playerHp}/${s.playerMaxHp}">
                    <div class="hq-hp-fill player" style="width:${playerHpPct}%"></div>
                  </div>
                </div>
                <div class="hq-bottom-stack">
                  <div class="counters-row">${countersHtml || '<span class="hq-empty-counter">无暗置诡契</span>'}</div>
                  <div class="hq-passive-pill" id="player-passive-pill" title="${s.mainFactionInfo.passiveName}：${s.mainFactionInfo.passiveDesc}">
                    ✦ ${s.mainFactionInfo.passiveName}
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <!-- CENTER PURE THREE-LANE KARDS BATTLEFIELD -->
          <div class="board-area" id="board-area">
            ${coachHtml}
            ${resonanceHtml}
            <!-- ROW 1: ENEMY SUPPORT LINE -->
            <div class="lane-row enemy-support" id="enemy-support-row">
              <span class="lane-corner-tag">敌方后阵</span>
              <div class="slots-row">
                ${s.enemySupport.map(renderUnitTile).join('')}
                ${s.enemySupport.length === 0 ? `<span class="empty-slot-hint">敌方后阵空虚</span>` : ''}
              </div>
            </div>

            <!-- ROW 2: THE CONTESTED FRONTLINE -->
            <div class="lane-row frontline owner-${s.frontlineOwner} ${canSelectedAdvance ? 'can-advance-here' : ''}" id="frontline-row">
              <span class="lane-corner-tag">${flLabel}</span>
              <div class="slots-row">
                ${s.frontline.map(renderUnitTile).join('')}
                ${
                  canSelectedAdvance
                    ? `<button class="advance-cta" id="btn-advance-frontline">
                         <span>▲ 进军界线</span>
                         <small>消耗 ${moveOpCost} 灵力</small>
                       </button>`
                    : s.frontline.length === 0
                    ? `<span class="empty-slot-hint">中央界线 · 拖入单位抢占（最多 5 单位）</span>`
                    : ''
                }
              </div>
            </div>

            <!-- ROW 3: PLAYER SUPPORT LINE -->
            <div class="lane-row player-support ${canDeployUnit ? 'can-deploy-here' : ''}" id="player-support-row">
              <span class="lane-corner-tag">己方后阵</span>
              <div class="slots-row">
                ${s.playerSupport.map(renderUnitTile).join('')}
                ${
                  canDeployUnit
                    ? `<button class="advance-cta" id="btn-deploy-support">
                         <span>＋ 部署至此</span>
                         <small>召唤 ${selectedCard.name}</small>
                       </button>`
                    : s.playerSupport.length === 0
                    ? `<span class="empty-slot-hint">己方后阵 · 拖入手牌召唤单位</span>`
                    : ''
                }
              </div>
            </div>
          </div>

          <!-- MOBILE TACTICAL HINT & ACTION STRIP (Shown on portrait; hint auto-hides when idle for max board space!) -->
          <div class="mobile-hint-bar ${!selectedCard && !selectedUnit && s.activeSide === 'player' && !this.enemyTurnRunning ? 'idle-hidden' : ''}">
            <span class="mobile-hint-text">${mobileHint}</span>
            ${selectedUnit ? `<button class="btn btn-sm" id="btn-mob-inspect">🔍 详情</button>` : ''}
            ${mobileConfirmLabel ? `<button class="btn btn-sm btn-primary" id="btn-mob-confirm">${mobileConfirmLabel}</button>` : ''}
            ${selectedCard || selectedUnit ? `<button class="btn btn-sm" id="btn-mob-cancel">取消</button>` : ''}
          </div>

          <div class="mobile-action-bar">
            <div class="mob-kredits">
              <span>⚡</span>
              <span class="mob-kredits-num">${s.playerKredits}/${s.playerMaxKredits}</span>
              <span class="mob-piles" title="点击查看剩余牌库">牌${s.playerDeck.length}/弃${s.playerDiscard.length}</span>
            </div>
            <div class="mob-action-btns">
              ${altarSkillMobileHtml}
              <button class="btn btn-sm" id="btn-mob-log" title="实时战报">📜</button>
              <button class="btn btn-primary mob-end-btn ${!hasAnyAction && s.activeSide === 'player' ? 'suggest-end' : ''}"
                      id="btn-mob-end-turn"
                      ${s.activeSide !== 'player' || this.enemyTurnRunning || this.animating || s.phase !== 'playing' ? 'disabled' : ''}>
                ${s.activeSide === 'player' && !this.enemyTurnRunning ? '结束回合' : '敌军回合'}
              </button>
            </div>
          </div>

          <!-- RIGHT TACTICAL SIDEBAR (Desktop & Mobile Landscape) -->
          <aside class="tactical-sidebar">
            <div class="kredits-box">
              <div class="kredits-header">
                <span class="kredits-label">灵力 · R${s.turn}</span>
                <span class="kredits-val">${s.playerKredits}/${s.playerMaxKredits}</span>
              </div>
              <div class="kredits-orbs">${orbsHtml}</div>
            </div>

            ${altarSkillDesktopHtml}

            <button class="btn btn-primary end-turn-btn ${!hasAnyAction && s.activeSide === 'player' ? 'suggest-end' : ''}"
                    id="btn-end-turn"
                    title="结束本回合（电脑端可按 Space 键）"
                    ${s.activeSide !== 'player' || this.enemyTurnRunning || this.animating || s.phase !== 'playing' ? 'disabled' : ''}>
              ${s.activeSide === 'player' && !this.enemyTurnRunning ? '结束回合<span class="desktop-only"> (Space)</span>' : '敌军回合…'}
            </button>

            <div class="inspector-box" id="inspector-box">
              <div class="inspector-title">
                <span>${inspTitle}</span>
                ${selectedUnit ? `<button class="btn btn-sm" id="btn-desk-inspect" style="padding:1px 6px;font-size:11px">🔍 详情</button>` : ''}
              </div>
              <div>${inspBody}</div>
            </div>

            <div class="log-section-head"><span>📜 实时战报</span><small>最新在前</small></div>
            <div class="log-box" id="combat-log">
              ${s.log.map((l) => `<div class="log-line ${l.tone}">${l.text}</div>`).join('')}
            </div>

            <button class="btn btn-sm sidebar-log-btn mobile-only" id="btn-sidebar-log">${this._ico('rules')} 实时战报</button>
          </aside>

          <!-- BOTTOM HAND TRAY -->
          <div class="hand-tray" id="hand-tray">
            <div class="pile-badge clickable" id="btn-pile-deck" title="点击查看牌库剩余卡牌（按费用排序，不剧透抽牌顺序）">
              <span>牌库</span>
              <strong>${s.playerDeck.length}</strong>
            </div>

            <div class="hand-cards ${s.playerHand.length >= 7 ? 'crowded' : s.playerHand.length >= 5 ? 'snug' : ''}">
              ${s.playerHand.map((card, idx) => this._renderFullCard(card, { handIdx: idx })).join('')}
            </div>

            <div class="pile-badge clickable" id="btn-pile-discard" title="点击查看弃牌堆卡牌">
              <span>弃牌</span>
              <strong>${s.playerDiscard.length}</strong>
            </div>
          </div>
        </div>
        ${mobileLogDrawerHtml}
        ${mulliganOverlayHtml}
        ${battleEndOverlayHtml}
      `;

      // Adjust board-area grid rows cleanly when coach banner and/or resonance strip are present
      const boardArea = document.getElementById('board-area');
      if (boardArea) {
        const autoPrefix = `${coach ? 'auto ' : ''}${resonances.length > 0 ? 'auto ' : ''}`;
        boardArea.style.gridTemplateRows = `${autoPrefix}1fr 1.05fr 1fr`;
      }

      this._bindBattleEvents();

      // Fire tactile post-render Deploy Slam & Frontline Advance Rush effects!
      if (this._pendingDeployFx && this._pendingDeployFx.length > 0) {
        const list = this._pendingDeployFx.splice(0);
        requestAnimationFrame(() => {
          list.forEach((item) => {
            if (SHF.fx && SHF.fx.playDeployImpact) SHF.fx.playDeployImpact(item.uid, item.faction, item.rarity);
          });
        });
      }
      if (this._pendingAdvanceFx && this._pendingAdvanceFx.length > 0) {
        const list = this._pendingAdvanceFx.splice(0);
        requestAnimationFrame(() => {
          list.forEach((item) => {
            if (SHF.fx && SHF.fx.playAdvanceRush) SHF.fx.playAdvanceRush(item.uid, item.owner);
          });
        });
      }
    }

    _renderFullCard(card, opts = {}) {
      const { handIdx = null, large = false } = opts;
      const clsInfo = SHF.UNIT_CLASSES[card.unitClass];
      const isUnit = card.unitClass !== 'order' && card.unitClass !== 'countermeasure';
      const kindCls = isUnit ? 'kind-unit' : card.unitClass === 'order' ? 'kind-spell' : 'kind-trap';
      const topRightLabel = isUnit
        ? `${clsInfo.short}·${clsInfo.name}`
        : card.unitClass === 'order'
        ? '✨ 法术'
        : '👁️ 陷阱';

      let effCost = card.cost;
      let playable = false;
      let selected = false;
      if (handIdx !== null && this.combat) {
        effCost = this.combat.getEffectiveDeployCost(card, 'player');
        playable = !this.enemyTurnRunning && !this.animating && this.combat.canPlayCard('player', handIdx);
        selected = this.selHandIdx === handIdx;
      }

      const discounted = effCost < card.cost;
      const rMeta = SHF.RARITY_META[card.rarity] || SHF.RARITY_META.common;
      const starLevel = card.star || 1;
      const starPips = starLevel >= 2 ? `<span class="card-stars-bar">${'★'.repeat(starLevel)}</span>` : '';

      return `
        <div class="full-card ${kindCls} ${large ? 'large' : ''} rarity-${card.rarity} ${starLevel >= 4 ? 'star-foil' : ''}
                    ${handIdx !== null ? (playable ? 'playable' : 'unplayable') : ''}
                    ${selected ? 'selected' : ''}"
             ${handIdx !== null ? `data-hand-idx="${handIdx}"` : ''}
             ${opts.dataAttr || ''}>
          <div class="card-art-frame">
            ${SHF.renderArtSVG(card.artId, card.faction, card.rarity)}
            <div class="kards-cost-stack">
              <span class="deploy-cost-orb ${discounted ? 'discounted' : ''}" title="打出/召唤所需灵力">${effCost}</span>
              ${isUnit ? `<span class="op-cost-sub" title="驭行费：单位进军或攻击消耗的灵力">驭${card.opCost}</span>` : ''}
            </div>
            <span class="class-badge" title="${clsInfo.plain}：${clsInfo.desc}">${topRightLabel}</span>
            ${card.rarity !== 'common' && card.rarity !== 'token' ? `<span class="rarity-gem-dot" style="color:${rMeta.color}">${rMeta.name}</span>` : ''}
            ${starPips}
          </div>
          <div class="card-body">
            <div class="card-name">${card.name}</div>
            <div class="card-desc">${card.desc}</div>
            <div class="card-bottom-stats">
              ${
                isUnit
                  ? `<span class="stat-orb atk" title="攻击力">${card.atk}</span>
                     <span class="card-type-label">单位·${clsInfo.short}</span>
                     <span class="stat-orb hp" title="生命值">${card.hp}</span>`
                  : card.unitClass === 'order'
                  ? `<span class="card-kind-pill spell">✨ 一次性法术</span>`
                  : `<span class="card-kind-pill trap">👁️ 隐藏陷阱</span>`
              }
            </div>
          </div>
        </div>
      `;
    }

    // ==================== CHOREOGRAPHED PLAYER ACTIONS ====================
    async performPlayCard(handIdx, target = null) {
      if (this.animating || this.enemyTurnRunning || !this.combat) return false;
      const c = this.combat;
      const card = c.state.playerHand[handIdx];
      if (!card || !c.canPlayCard('player', handIdx)) return false;

      this.animating = true;
      this.selHandIdx = null;
      this.selUnitUid = null;

      if (card.unitClass === 'order') {
        SHF.sound.playOrder();
        await SHF.fx.playCardReveal(card, 'player', target);
      } else if (card.rarity === 'mythic' || card.rarity === 'legendary') {
        if (SHF.ambient) SHF.ambient.pulseImpact(card.rarity === 'mythic' ? '#ff5c7c' : '#ffca45');
        await SHF.fx.playGrandEntrance(card, 'player');
      }

      const ok = c.playCard('player', handIdx, target);
      if (ok) {
        this.coachFlags.deployed = true;
      }
      this.animating = false;
      this._afterActionCheck();
      return ok;
    }

    async performAdvance(unitUid) {
      if (this.animating || this.enemyTurnRunning || !this.combat) return false;
      const c = this.combat;
      const ok = c.moveToFrontline(unitUid);
      if (ok) {
        this.coachFlags.advanced = true;
        const u = c.findUnit(unitUid);
        if (!u || !c.canUnitAttack(u)) {
          this.selUnitUid = null;
        }
        this._afterActionCheck();
      }
      return ok;
    }

    async performAttack(attackerUid, target) {
      if (this.animating || this.enemyTurnRunning || !this.combat) return false;
      const c = this.combat;
      const attacker = c.findUnit(attackerUid);
      if (!attacker || !c.canUnitAttack(attacker)) return false;
      const legal = c
        .getValidAttackTargets(attacker)
        .some((t) => t.type === target.type && (t.type === 'hq' ? t.side === target.side : t.uid === target.uid));
      if (!legal) return false;

      this.animating = true;
      const preview = c.previewCombat(attacker, target);
      if (target.type === 'hq' && target.side === 'enemy' && preview.deal >= c.state.enemyHp) {
        preview.isLethal = true;
      }
      SHF.sound.playAttack(attacker.unitClass);
      await SHF.fx.playAttackSequence(attacker, target, preview);

      c.attack(attackerUid, target);
      this.coachFlags.attacked = true;
      if (this.coachFlags.deployed && this.coachFlags.attacked && !this.coachDismissed && c.state.turn >= 2) {
        this._saveCoachDone(true);
      }

      const afterUnit = c.findUnit(attackerUid);
      if (!afterUnit || (!c.canUnitAttack(afterUnit) && !c.canUnitMove(afterUnit))) {
        this.selUnitUid = null;
      }

      this.animating = false;
      this._afterActionCheck();
      return true;
    }

    // ==================== UNIFIED DRAG-AND-DROP (PC MOUSE + MOBILE TOUCH) ====================
    _startHandDrag(e, handIdx, cardEl) {
      if (e.button !== undefined && e.button !== 0) return;
      const c = this.combat;
      if (!c || c.state.activeSide !== 'player' || this.enemyTurnRunning || this.animating) return;
      if (!c.canPlayCard('player', handIdx)) return;

      const card = c.state.playerHand[handIdx];
      const rect = cardEl.getBoundingClientRect();
      this._drag = {
        kind: 'hand',
        handIdx,
        card,
        cardEl,
        pointerId: e.pointerId,
        pointerType: e.pointerType || 'mouse',
        startX: e.clientX,
        startY: e.clientY,
        originX: rect.left + rect.width / 2,
        originY: rect.top + rect.height / 2,
        active: false,
        abortedForScroll: false,
        hoverTarget: null,
        hoverZone: null
      };
    }

    _startUnitDrag(e, unitUid, unitEl) {
      if (e.button !== undefined && e.button !== 0) return;
      const c = this.combat;
      if (!c || c.state.activeSide !== 'player' || this.enemyTurnRunning || this.animating) return;
      const unit = c.findUnit(unitUid);
      if (!unit || unit.owner !== 'player') return;
      if (!c.canUnitMove(unit) && !c.canUnitAttack(unit)) return;

      const rect = unitEl.getBoundingClientRect();
      this._drag = {
        kind: 'unit',
        unitUid,
        unit,
        unitEl,
        pointerId: e.pointerId,
        pointerType: e.pointerType || 'mouse',
        startX: e.clientX,
        startY: e.clientY,
        originX: rect.left + rect.width / 2,
        originY: rect.top + rect.height / 2,
        active: false,
        abortedForScroll: false,
        hoverTarget: null,
        hoverZone: null
      };
    }

    _onPointerMove(e) {
      const d = this._drag;
      if (!d || d.abortedForScroll || e.pointerId !== d.pointerId) return;

      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      const dist = Math.hypot(dx, dy);

      if (!d.active) {
        if (d.kind === 'hand' && d.pointerType === 'touch') {
          // Horizontal swipe in mobile hand tray = smooth native hand scrolling!
          if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            d.abortedForScroll = true;
            return;
          }
          // Upward drag = lift card out of hand to play!
          if (dy < -16 && Math.abs(dy) >= Math.abs(dx) * 0.85) {
            this._activateDrag(d, e);
          } else {
            return;
          }
        } else {
          if (dist < 11) return;
          this._activateDrag(d, e);
        }
      }

      e.preventDefault();
      this._updateDragVisuals(d, e.clientX, e.clientY);
    }

    _activateDrag(d, e) {
      d.active = true;
      const c = this.combat;
      if (d.kind === 'hand') {
        d.cardEl.classList.add('dragging-source');
        const isTargetedOrder = d.card.unitClass === 'order' && d.card.targetType !== 'none';
        if (!isTargetedOrder) {
          SHF.fx.showDragGhost(this._renderFullCard(d.card), e.clientX, e.clientY);
        } else {
          // Highlight valid targets right in the DOM without re-rendering!
          d.validTargets = c.getValidOrderTargets('player', d.card);
          d.validTargets.forEach((t) => {
            const el =
              t.type === 'hq'
                ? document.getElementById(t.side === 'enemy' ? 'enemy-hq' : 'player-hq')
                : document.querySelector(`.unit-tile[data-unit-uid="${t.uid}"]`);
            if (el) el.classList.add(t.side === 'player' || d.card.targetType === 'allyUnit' ? 'targetable-ally' : 'targetable');
          });
        }
      } else if (d.kind === 'unit') {
        d.unitEl.classList.add('dragging-source');
        d.canMove = c.canUnitMove(d.unit);
        d.validTargets = c.canUnitAttack(d.unit) ? c.getValidAttackTargets(d.unit) : [];
        if (d.canMove) {
          const fl = document.getElementById('frontline-row');
          if (fl) fl.classList.add('can-advance-here');
        }
        d.validTargets.forEach((t) => {
          const el =
            t.type === 'hq'
              ? document.getElementById('enemy-hq')
              : document.querySelector(`.unit-tile[data-unit-uid="${t.uid}"]`);
          if (el) el.classList.add('targetable');
        });
      }
    }

    _clearDragHighlights() {
      document.querySelectorAll('.drop-hover-active').forEach((el) => el.classList.remove('drop-hover-active'));
      document.querySelectorAll('.drop-target-hover').forEach((el) => el.classList.remove('drop-target-hover'));
    }

    _hitTestTarget(x, y, validTargets) {
      if (!validTargets || validTargets.length === 0) return null;
      for (const t of validTargets) {
        const el =
          t.type === 'hq'
            ? document.getElementById(t.side === 'enemy' ? 'enemy-hq' : 'player-hq')
            : document.querySelector(`.unit-tile[data-unit-uid="${t.uid}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
          return { target: t, el };
        }
      }
      return null;
    }

    _updateDragVisuals(d, x, y) {
      this._clearDragHighlights();
      const c = this.combat;
      d.hoverTarget = null;
      d.hoverZone = null;

      if (d.kind === 'hand') {
        const isTargetedOrder = d.card.unitClass === 'order' && d.card.targetType !== 'none';
        if (isTargetedOrder) {
          const hit = this._hitTestTarget(x, y, d.validTargets);
          const color = d.card.targetType === 'allyUnit' ? '#62f0cc' : '#ff6352';
          let label = `拖向高亮目标施放【${d.card.name}】`;
          if (hit) {
            d.hoverTarget = hit.target;
            hit.el.classList.add('drop-target-hover');
            label = `松手施放【${d.card.name}】`;
          }
          SHF.fx.drawAimArrow(d.originX, d.originY, x, y, color, label);
        } else {
          SHF.fx.moveDragGhost(x, y);
          const handEl = document.getElementById('hand-tray');
          const handTop = handEl ? handEl.getBoundingClientRect().top : window.innerHeight - 170;
          if (y < handTop - 10) {
            d.hoverZone = 'play';
            const zoneEl =
              d.card.unitClass === 'order' || d.card.unitClass === 'countermeasure'
                ? document.getElementById('board-area')
                : document.getElementById('player-support-row');
            if (zoneEl) zoneEl.classList.add('drop-hover-active');
          }
        }
      } else if (d.kind === 'unit') {
        // Priority 1: legal attack target under pointer
        const hit = this._hitTestTarget(x, y, d.validTargets);
        if (hit) {
          d.hoverTarget = hit.target;
          hit.el.classList.add('drop-target-hover');
          const pv = c.previewCombat(d.unit, hit.target);
          let label =
            hit.target.type === 'hq'
              ? `⚔ 直击祭坛 -${pv.deal}${pv.deal >= c.state.enemyHp ? ' 🏆斩杀!' : ''}`
              : `⚔ 造成 ${pv.deal}${pv.noRetaliation ? ' · 无伤' : pv.ambushFirst ? ` · ⚠伏击受${pv.take}` : ` / 受${pv.take}`}${pv.killsTarget ? ' ☠' : ''}`;
          SHF.fx.drawAimArrow(d.originX, d.originY, x, y, '#ff5b47', label);
          return;
        }

        // Priority 2: Frontline advance zone under pointer
        if (d.canMove) {
          const fl = document.getElementById('frontline-row');
          if (fl) {
            const r = fl.getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
              d.hoverZone = 'frontline';
              fl.classList.add('drop-hover-active');
              const op = c.getEffectiveOpCost(d.unit, 'move');
              SHF.fx.drawAimArrow(d.originX, d.originY, x, y, '#62f0cc', `▲ 松手进军中央界线（耗 ${op} 灵力）`);
              return;
            }
          }
        }

        // Neutral aiming line
        const hint = d.canMove && d.validTargets.length > 0
          ? '拖入中央界线进军，或指向红框目标攻击'
          : d.canMove
          ? '拖入中间【中央界线】抢占前线'
          : '指向红框敌人或敌方祭坛攻击';
        SHF.fx.drawAimArrow(d.originX, d.originY, x, y, '#e4c173', hint);
      }
    }

    _onPointerUp(e) {
      const d = this._drag;
      if (!d || e.pointerId !== d.pointerId) return;
      this._drag = null;

      if (!d.active) return;

      this._suppressClickUntil = Date.now() + 120;
      SHF.fx.clearDragVisuals();
      this._clearDragHighlights();

      if (d.kind === 'hand') {
        if (d.hoverTarget) {
          this.performPlayCard(d.handIdx, d.hoverTarget);
        } else if (d.hoverZone === 'play') {
          const target =
            d.card.unitClass === 'order' || d.card.unitClass === 'countermeasure'
              ? { type: 'global' }
              : null;
          this.performPlayCard(d.handIdx, target);
        } else {
          this.render();
        }
      } else if (d.kind === 'unit') {
        if (d.hoverTarget) {
          this.performAttack(d.unitUid, d.hoverTarget);
        } else if (d.hoverZone === 'frontline') {
          this.performAdvance(d.unitUid);
        } else {
          this.render();
        }
      }
    }

    _cancelDrag() {
      if (!this._drag) return;
      const wasActive = this._drag.active;
      this._drag = null;
      SHF.fx.clearDragVisuals();
      this._clearDragHighlights();
      if (wasActive && this.screen === 'battle') this.render();
    }

    // ==================== BATTLE EVENT BINDINGS ====================
    _bindBattleEvents() {
      const c = this.combat;
      const s = c.state;

      // Battle End Continue button
      const continueEndBtn = document.getElementById('btn-battle-continue');
      if (continueEndBtn) {
        continueEndBtn.onclick = () => {
          this.battleEndAcknowledged = true;
          if (s.phase === 'victory') this._handleBattleVictory();
          else this._handleBattleDefeat();
        };
      }

      // Coach dismiss
      const dismissCoach = document.getElementById('btn-dismiss-coach');
      if (dismissCoach) {
        dismissCoach.onclick = () => {
          this._saveCoachDone(true);
          this.render();
        };
      }

      // End turn button (Desktop & Mobile)
      const endBtn = document.getElementById('btn-end-turn');
      if (endBtn) endBtn.onclick = () => this.onEndPlayerTurn();
      const mobEndBtn = document.getElementById('btn-mob-end-turn');
      if (mobEndBtn) mobEndBtn.onclick = () => this.onEndPlayerTurn();

      // Pantheon Altar Active Ritual Skill button (Desktop & Mobile)
      const triggerAltarSkill = () => {
        if (this.enemyTurnRunning || this.animating || !c.canUseAltarSkill()) return;
        this.selHandIdx = null;
        this.selUnitUid = null;
        if (c.useAltarSkill()) {
          if (SHF.ambient) SHF.ambient.pulseImpact('#62f0cc');
          this._afterActionCheck();
        }
      };
      const altarBtn = document.getElementById('btn-altar-skill');
      if (altarBtn) altarBtn.onclick = triggerAltarSkill;
      const mobAltarBtn = document.getElementById('btn-mob-altar-skill');
      if (mobAltarBtn) mobAltarBtn.onclick = triggerAltarSkill;

      // KARDS Opening Hand Mulligan Overlay events
      const mulliganOverlay = document.getElementById('mulligan-overlay');
      if (mulliganOverlay) {
        const swapBtn = document.getElementById('btn-mulligan-swap');
        const keepBtn = document.getElementById('btn-mulligan-keep');
        mulliganOverlay.querySelectorAll('.mulligan-card-wrap[data-mulligan-idx]').forEach((wrap) => {
          wrap.onclick = () => {
            const idx = Number(wrap.dataset.mulliganIdx);
            SHF.sound.playCardHover();
            if (this.mulliganMarked.has(idx)) {
              this.mulliganMarked.delete(idx);
              wrap.classList.remove('marked-swap');
            } else {
              this.mulliganMarked.add(idx);
              wrap.classList.add('marked-swap');
            }
            if (swapBtn) {
              const cnt = this.mulliganMarked.size;
              swapBtn.textContent = cnt > 0 ? `🔄 替换已选 (${cnt}张) 并开战` : '✓ 确认起手开战';
            }
          };
        });
        const finishMulligan = (indices) => {
          c.mulliganSwap(indices);
          this.mulliganDismissed = true;
          this.mulliganMarked.clear();
          SHF.sound.playCardDraw();
          if (indices.length > 0) {
            this.showToast(`🎴 已替换 ${indices.length} 张手牌，战斗打响！`);
          }
          this.render();
        };
        if (swapBtn) swapBtn.onclick = () => finishMulligan(Array.from(this.mulliganMarked));
        if (keepBtn) keepBtn.onclick = () => finishMulligan([]);
      }

      const enemyIntentChip = document.getElementById('enemy-intent-chip');
      if (enemyIntentChip) {
        enemyIntentChip.onclick = (e) => {
          e.stopPropagation();
          this.openHQInspectModal('enemy');
        };
      }

      // Clickable Draw Pile & Discard Pile viewers (Slay-the-Spire style!)
      const deckPileBtn = document.getElementById('btn-pile-deck');
      if (deckPileBtn) deckPileBtn.onclick = () => { SHF.sound.playUiClick(); this.openBattlePileModal('deck'); };
      const discardPileBtn = document.getElementById('btn-pile-discard');
      if (discardPileBtn) discardPileBtn.onclick = () => { SHF.sound.playUiClick(); this.openBattlePileModal('discard'); };
      const mobPilesEl = this.stage.querySelector('.mob-piles');
      if (mobPilesEl) {
        mobPilesEl.style.cursor = 'pointer';
        mobPilesEl.onclick = () => { SHF.sound.playUiClick(); this.openBattlePileModal('deck'); };
      }

      // Mobile & Landscape Sidebar log sheet buttons
      const mobLogBtn = document.getElementById('btn-mob-log');
      if (mobLogBtn) mobLogBtn.onclick = () => { SHF.sound.playUiClick(); this.mobileLogOpen = true; this.render(); };
      const sideLogBtn = document.getElementById('btn-sidebar-log');
      if (sideLogBtn) sideLogBtn.onclick = () => { SHF.sound.playUiClick(); this.mobileLogOpen = true; this.render(); };
      const closeMobLog = document.getElementById('btn-close-mob-log');
      if (closeMobLog) closeMobLog.onclick = () => { this.mobileLogOpen = false; this.render(); };
      const mobBackdrop = document.getElementById('mobile-log-backdrop');
      if (mobBackdrop) {
        mobBackdrop.onclick = (e) => {
          if (e.target === mobBackdrop) { this.mobileLogOpen = false; this.render(); }
        };
      }
      const mobCancel = document.getElementById('btn-mob-cancel');
      if (mobCancel) mobCancel.onclick = () => { this.selHandIdx = null; this.selUnitUid = null; this.render(); };

      const openSelectedUnitDetail = () => {
        if (this.selUnitUid) {
          const u = c.findUnit(this.selUnitUid);
          if (u) this.openUnitInspectModal(u);
        }
      };
      const mobInspect = document.getElementById('btn-mob-inspect');
      if (mobInspect) mobInspect.onclick = openSelectedUnitDetail;
      const deskInspect = document.getElementById('btn-desk-inspect');
      if (deskInspect) deskInspect.onclick = openSelectedUnitDetail;

      const mobConfirm = document.getElementById('btn-mob-confirm');
      if (mobConfirm) {
        mobConfirm.onclick = () => {
          if (this.selHandIdx !== null && c.canPlayCard('player', this.selHandIdx)) {
            const card = s.playerHand[this.selHandIdx];
            const isGlobal =
              card.unitClass === 'countermeasure' ||
              (card.unitClass === 'order' && card.targetType === 'none');
            this.performPlayCard(this.selHandIdx, isGlobal ? { type: 'global' } : null);
          }
        };
      }

      // HQ Passive pills & HQ Inspect click
      const enPass = document.getElementById('enemy-passive-pill');
      if (enPass) {
        enPass.onclick = (e) => {
          e.stopPropagation();
          this.openHQInspectModal('enemy');
        };
      }
      const plPass = document.getElementById('player-passive-pill');
      if (plPass) {
        plPass.onclick = (e) => {
          e.stopPropagation();
          this.openHQInspectModal('player');
        };
      }

      // Deploy CTA or Support row click
      const deployBtn = document.getElementById('btn-deploy-support');
      const supportRow = document.getElementById('player-support-row');
      const doDeploy = () => {
        if (this.selHandIdx !== null && c.canPlayCard('player', this.selHandIdx)) {
          const card = s.playerHand[this.selHandIdx];
          if (card.unitClass !== 'order' && card.unitClass !== 'countermeasure') {
            this.performPlayCard(this.selHandIdx);
          }
        }
      };
      if (deployBtn) deployBtn.onclick = (e) => { e.stopPropagation(); doDeploy(); };
      if (supportRow && supportRow.classList.contains('can-deploy-here')) {
        supportRow.onclick = () => doDeploy();
      }

      // Advance to Frontline CTA or clicking Frontline row / Frontline banner
      const doAdvance = () => {
        if (this.selUnitUid) this.performAdvance(this.selUnitUid);
      };
      const advBtn = document.getElementById('btn-advance-frontline');
      const flRow = document.getElementById('frontline-row');
      const flBanner = document.getElementById('frontline-banner');
      if (advBtn) advBtn.onclick = (e) => { e.stopPropagation(); doAdvance(); };
      if (flRow && flRow.classList.contains('can-advance-here')) {
        flRow.onclick = () => doAdvance();
      }
      if (flBanner && flBanner.classList.contains('can-advance-here')) {
        flBanner.onclick = () => doAdvance();
      }

      // Enemy HQ click (attack, order target, OR inspect enemy commander!)
      const enemyHqEl = document.getElementById('enemy-hq');
      if (enemyHqEl) {
        enemyHqEl.onclick = () => {
          if (Date.now() < this._suppressClickUntil) return;
          if (s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating) {
            if (this.selHandIdx !== null) {
              const card = s.playerHand[this.selHandIdx];
              if (card && card.unitClass === 'order' && card.targetType === 'enemyAny') {
                this.performPlayCard(this.selHandIdx, { type: 'hq', side: 'enemy' });
                return;
              }
            }
            if (this.selUnitUid) {
              const attacker = c.findUnit(this.selUnitUid);
              if (attacker && c.canUnitAttack(attacker)) {
                const canHitHq = c.getValidAttackTargets(attacker).some((t) => t.type === 'hq' && t.side === 'enemy');
                if (canHitHq) {
                  this.performAttack(this.selUnitUid, { type: 'hq', side: 'enemy' });
                  return;
                }
              }
            }
          }
          // Otherwise inspect Enemy HQ details!
          this.openHQInspectModal('enemy');
        };
      }

      // Player HQ click -> inspect Player Altar & Countermeasures!
      const playerHqEl = document.getElementById('player-hq');
      if (playerHqEl) {
        playerHqEl.onclick = (e) => {
          e.stopPropagation();
          this.openHQInspectModal('player');
        };
      }

      // Hand cards: drag-to-play + click-to-select/inspect!
      this.stage.querySelectorAll('.full-card[data-hand-idx]').forEach((el) => {
        const idx = Number(el.dataset.handIdx);
        const card = s.playerHand[idx];

        el.onpointerdown = (e) => this._startHandDrag(e, idx, el);

        el.onmouseenter = () => {
          if (!card) return;
          SHF.sound.playCardHover();
          const cls = SHF.UNIT_CLASSES[card.unitClass];
          const box = document.getElementById('inspector-box');
          if (box) {
            box.innerHTML = `<div class="inspector-title"><span>${card.name}</span><small>${cls.name}</small></div>
              <div>${card.desc}</div>
              <div style="margin-top:5px;color:var(--gold-dim);font-size:11px">${cls.desc}</div>`;
          }
        };

        el.onclick = () => {
          if (Date.now() < this._suppressClickUntil) return;
          if (s.activeSide !== 'player' || this.enemyTurnRunning || this.animating) {
            this.openCardInspectModal(card);
            return;
          }
          if (!c.canPlayCard('player', idx)) {
            // Clicking an unplayable card opens its full inspection detail so player learns why/what it does!
            this.openCardInspectModal(card, '当前灵力不足，或没有可用空位 / 目标');
            return;
          }
          this.selUnitUid = null;

          const isGlobalInstant =
            card.unitClass === 'countermeasure' || (card.unitClass === 'order' && card.targetType === 'none');

          if (isGlobalInstant && (!this.isTouchCompact() || this.selHandIdx === idx)) {
            this.performPlayCard(idx, { type: 'global' });
            return;
          }

          if (this.selHandIdx === idx && card.unitClass !== 'order') {
            this.performPlayCard(idx);
            return;
          }

          this.selHandIdx = this.selHandIdx === idx ? null : idx;
          this.render();
        };
      });

      // Unit tiles: drag-to-advance/attack + click to select OR inspect enemy/ally card!
      this.stage.querySelectorAll('.unit-tile[data-unit-uid]').forEach((el) => {
        const uid = el.dataset.unitUid;
        const unit = c.findUnit(uid);
        if (!unit) return;

        if (unit.owner === 'player') {
          el.onpointerdown = (e) => this._startUnitDrag(e, uid, el);
        }

        el.onmouseenter = () => {
          const cls = SHF.UNIT_CLASSES[unit.unitClass];
          const kwDesc = unit.keywords
            .map((k) => (SHF.KEYWORDS[k] ? `<b>${SHF.KEYWORDS[k].name}</b>：${SHF.KEYWORDS[k].desc}` : ''))
            .filter(Boolean)
            .join('<br/>');
          const box = document.getElementById('inspector-box');
          if (box) {
            box.innerHTML = `<div class="inspector-title"><span>${unit.owner === 'enemy' ? '敌·' : ''}${unit.name}</span><small>${cls.name} · 驭${c.getEffectiveOpCost(unit, 'attack')}</small></div>
              <div>${unit.desc}</div>
              ${kwDesc ? `<div style="margin-top:4px;font-size:11px;color:#b8c7d9">${kwDesc}</div>` : ''}`;
          }
        };

        el.onclick = (e) => {
          e.stopPropagation();
          if (Date.now() < this._suppressClickUntil) return;

          // Case 1: Casting a targeted Order from hand
          if (this.selHandIdx !== null && s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating) {
            const card = s.playerHand[this.selHandIdx];
            if (card && card.unitClass === 'order') {
              const valid = c.getValidOrderTargets('player', card);
              if (valid.some((t) => t.type === 'unit' && t.uid === uid)) {
                this.performPlayCard(this.selHandIdx, { type: 'unit', uid });
                return;
              }
            }
          }

          // Case 2: Selected player unit attacking an enemy unit
          if (this.selUnitUid && unit.owner === 'enemy' && s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating) {
            const attacker = c.findUnit(this.selUnitUid);
            if (attacker && c.canUnitAttack(attacker)) {
              const legal = c.getValidAttackTargets(attacker).some((t) => t.type === 'unit' && t.uid === uid);
              if (legal) {
                this.performAttack(this.selUnitUid, { type: 'unit', uid });
                return;
              }
            }
          }

          // Case 3: Clicking ANY Enemy Unit (not attacking it) -> Open Full Enemy Card Inspector!
          if (unit.owner === 'enemy') {
            this.openUnitInspectModal(unit);
            return;
          }

          // Case 4: Clicking Ally Unit
          if (unit.owner === 'player') {
            this.selHandIdx = null;
            if (s.activeSide === 'player' && !this.enemyTurnRunning && !this.animating && (c.canUnitMove(unit) || c.canUnitAttack(unit))) {
              this.selUnitUid = this.selUnitUid === uid ? null : uid;
              this.render();
            } else {
              // If ally unit cannot act right now (summoning sickness / exhausted / enemy turn), show full detail & reason!
              this.openUnitInspectModal(unit);
            }
          }
        };
      });
    }

    // ==================== CHOREOGRAPHED ENEMY AI TURN ====================
    onEndPlayerTurn() {
      if (!this.combat || this.combat.state.activeSide !== 'player' || this.enemyTurnRunning || this.animating) return;
      this.selHandIdx = null;
      this.selUnitUid = null;
      this.combat.endTurn('player');
      this._afterActionCheck();

      if (this.combat && this.combat.state.phase === 'playing' && this.combat.state.activeSide === 'enemy') {
        this._runEnemyTurnChoreography();
      }
    }

    async _runEnemyTurnChoreography() {
      this.enemyTurnRunning = true;
      this.render();
      await sleep(this._pace(720));

      let safety = 0;
      while (
        this.combat &&
        this.combat.state.phase === 'playing' &&
        this.combat.state.activeSide === 'enemy' &&
        safety < 16
      ) {
        safety++;
        const plan = this.combat.planEnemyAction();
        if (!plan) break;

        if (plan.type === 'attack') {
          const attacker = this.combat.findUnit(plan.attackerUid);
          if (attacker) {
            const preview = this.combat.previewCombat(attacker, plan.target);
            if (plan.target.type === 'hq' && plan.target.side === 'player' && preview.deal >= this.combat.state.playerHp) {
              preview.isLethal = true;
            }
            const targetName =
              plan.target.type === 'hq'
                ? '你的祭坛'
                : (this.combat.findUnit(plan.target.uid)?.name || '己方单位');
            SHF.fx.pushCallout(`⚔ 敌军进攻 · ${attacker.name}`, `攻击【${targetName}】`, 'enemy');
            SHF.sound.playAttack(attacker.unitClass);
            await SHF.fx.playAttackSequence(attacker, plan.target, preview);
          }
          this.combat.executeEnemyAction(plan);
          this.render();
          await sleep(this._pace(520));
        } else if (plan.type === 'playCard') {
          const card = this.combat.state.enemyHand[plan.handIndex];
          if (card && card.unitClass === 'order') {
            SHF.sound.playOrder();
            await SHF.fx.playCardReveal(card, 'enemy', plan.target);
          } else if (card && (card.rarity === 'mythic' || card.rarity === 'legendary')) {
            await SHF.fx.playGrandEntrance(card, 'enemy');
          }
          this.combat.executeEnemyAction(plan);
          this.render();
          await sleep(this._pace(520));
        } else if (plan.type === 'move') {
          this.combat.executeEnemyAction(plan);
          this.render();
          await sleep(this._pace(520));
        }
      }

      if (this.combat && this.combat.state.phase === 'playing' && this.combat.state.activeSide === 'enemy') {
        await sleep(this._pace(320));
        this.combat.endTurn('enemy');
      }

      this.enemyTurnRunning = false;
      this._afterActionCheck();
    }

    _afterActionCheck() {
      if (!this.combat) return;
      const s = this.combat.state;
      if (s.phase === 'victory') {
        SHF.sound.playVictory();
      } else if (s.phase === 'defeat') {
        SHF.sound.playDefeat();
      }
      // Always render battle screen first — if phase !== 'playing', the explicit Battle End Overlay displays over the final board!
      this.render();
    }

    _handleBattleVictory() {
      const s = this.combat.state;
      const enc = this.combat.encounter;

      this.run.hp = Math.max(1, s.playerHp);
      this.run.san = s.san;
      this.run.battlesWon += 1;
      if (enc.tier === 'elite') this.run.elitesSlain += 1;

      if (this.run.relics.includes('nuwa_stone')) {
        this.run.hp = Math.min(this.run.maxHp, this.run.hp + 4);
        this.run.san = Math.min(100, this.run.san + 12);
      }

      // Sanctuary Talent: san_anchor post-battle heal!
      const anchorLv = (this.run.talents && this.run.talents.san_anchor) || 0;
      if (anchorLv > 0) {
        this.run.hp = Math.min(this.run.maxHp, this.run.hp + anchorLv);
      }

      const baseGold = SHF.Campaign.randInt(enc.rewardGold[0], enc.rewardGold[1]);
      const totalGold = baseGold + (s.goldEarnedThisBattle || 0);
      this.run.gold += totalGold;

      const isFinalClear = enc.tier === 'boss' && this.run.act >= 3;
      const metaLoot = SHF.Progression.awardBattleRewards(enc.tier, this.run.act, isFinalClear);
      this.lastMetaLoot = metaLoot;
      this.lastDailyTrialLoot = null;

      if (isFinalClear) {
        if (this.run.isDailyTrial && SHF.Progression.canClaimDailyTrialReward && SHF.Progression.canClaimDailyTrialReward()) {
          const dtRes = SHF.Progression.claimDailyTrialReward();
          if (dtRes.ok) this.lastDailyTrialLoot = dtRes.rewards;
        }
        SHF.Campaign.recordRunResult(this.run, true);
        this.gameOverVictory = true;
        this.screen = 'gameover';
        this.render();
        return;
      }

      let newRelic = null;
      if (enc.tier === 'elite' || enc.tier === 'boss') {
        newRelic = SHF.Campaign.rollNewRelic(this.run);
        if (newRelic) this.run.relics.push(newRelic.id);
      }

      const isBoss = enc.tier === 'boss';
      if (isBoss) {
        this.run.hp = Math.min(this.run.maxHp, this.run.hp + 6);
        this.run.san = Math.min(100, this.run.san + 20);
      }

      this.rewardData = {
        gold: totalGold,
        metaLoot,
        relic: newRelic,
        isBoss,
        tier: enc.tier,
        rerollCost: 20,
        cards: SHF.Campaign.rollCardChoices(this.run, enc.tier, 3)
      };

      SHF.Campaign.saveRun(this.run);
      this.screen = 'reward';
      this.render();
    }

    _handleBattleDefeat() {
      this.lastDefeatLoot = SHF.Progression.awardDefeatConsolation(this.run.battlesWon, this.run.act);
      SHF.Campaign.recordRunResult(this.run, false);
      this.gameOverVictory = false;
      this.screen = 'gameover';
      this.render();
    }

    // ==================== CARD / UNIT / HQ INSPECTOR MODALS ====================
    openUnitInspectModal(unit) {
      const c = this.combat;
      const cls = SHF.UNIT_CLASSES[unit.unitClass];
      const effAtk = c ? c.getEffectiveAtk(unit) : unit.atk;
      const effOp = c ? c.getEffectiveOpCost(unit, 'attack') : unit.opCost;
      const zoneText =
        unit.zone === 'frontline'
          ? '中央界线（可直接攻击对方后阵与祭坛）'
          : unit.owner === 'enemy'
          ? '敌方后阵'
          : '己方后阵';

      const statusNotes = [];
      if (unit.pinned) statusNotes.push('🔒 当前处于【压制】状态，本回合无法移动或攻击');
      else if (unit.summoningSick && !unit.tempBlitz) statusNotes.push('⏳ 刚部署待命中（下回合方可行动，拥有【迅袭】除外）');
      else if (unit.owner === 'player' && c) {
        if (c.canUnitMove(unit) || c.canUnitAttack(unit)) statusNotes.push('✅ 已就绪：可拖动或点击执行进军 / 攻击');
        else if (unit.attacksThisTurn > 0 || (unit.movedThisTurn && unit.unitClass !== 'titan')) statusNotes.push('💤 本回合已行动完毕');
        else statusNotes.push('⚡ 当前灵力不足支付驭行费，或缺少合法攻击目标');
      }
      if (unit.armor > 0) statusNotes.push(`🛡️ 拥有甲胄 ${unit.armor}（每次战斗伤害 -${unit.armor}）`);

      const kwBlocks = unit.keywords
        .map((k) => {
          const kd = SHF.KEYWORDS[k];
          return kd ? `<div><strong style="color:${kd.color}">【${kd.name}】</strong>${kd.desc}</div>` : '';
        })
        .join('');

      const cardPreviewObj = {
        ...unit,
        atk: effAtk,
        opCost: effOp,
        rarity: (SHF.CARDS[unit.id] && SHF.CARDS[unit.id].rarity) || 'common'
      };

      const html = `
        <div class="inspect-grid">
          <div>${this._renderFullCard(cardPreviewObj, { large: true })}</div>
          <div class="inspect-details">
            <div class="inspect-section">
              <h4>${unit.owner === 'enemy' ? '敌方单位' : '己方单位'} · 战线状态</h4>
              <div>位置：<strong>${zoneText}</strong></div>
              <div>当前攻/命：<strong>${effAtk} / ${unit.hp}</strong>（上限 ${unit.maxHp}）｜ 驭行费：<strong>${effOp} 灵力</strong></div>
              ${statusNotes.map((n) => `<div style="margin-top:4px;color:#ffe299">${n}</div>`).join('')}
            </div>
            <div class="inspect-section">
              <h4>兵种规则 · ${cls.name}</h4>
              <div>${cls.desc}</div>
            </div>
            <div class="inspect-section">
              <h4>卡牌效果与词条解析</h4>
              <div style="margin-bottom:6px;color:#fff4dc">${unit.desc}</div>
              ${kwBlocks || '<div style="color:var(--text-muted)">无额外特殊词条</div>'}
            </div>
          </div>
        </div>
      `;
      this.openModal(`${unit.owner === 'enemy' ? '敌方卡牌详情' : '单位详情'} · ${unit.name}`, html);
    }

    openCardInspectModal(card, note = '') {
      const cls = SHF.UNIT_CLASSES[card.unitClass];
      const kwBlocks = (card.keywords || [])
        .map((k) => {
          const kd = SHF.KEYWORDS[k];
          return kd ? `<div><strong style="color:${kd.color}">【${kd.name}】</strong>${kd.desc}</div>` : '';
        })
        .join('');
      const html = `
        <div class="inspect-grid">
          <div>${this._renderFullCard(card, { large: true })}</div>
          <div class="inspect-details">
            ${note ? `<div class="inspect-section" style="border-color:var(--crimson);color:#ffb2a8"><strong>提示：</strong>${note}</div>` : ''}
            <div class="inspect-section">
              <h4>类型 · ${cls.name}</h4>
              <div>${cls.desc}</div>
            </div>
            <div class="inspect-section">
              <h4>效果与词条说明</h4>
              <div style="margin-bottom:6px;color:#fff4dc">${card.desc}</div>
              ${kwBlocks || '<div style="color:var(--text-muted)">无额外特殊词条</div>'}
            </div>
          </div>
        </div>
      `;
      this.openModal(`卡牌详情 · ${card.name}`, html);
    }

    openHQInspectModal(side) {
      if (!this.combat) return;
      const s = this.combat.state;
      if (side === 'enemy') {
        const intent = this.combat.getEnemyIntent();
        const html = `
          <div class="inspect-section">
            <h4>敌方首领 · ${s.enemyName}（${s.enemyTitle}）</h4>
            <div>剩余生命：<strong>${s.enemyHp} / ${s.enemyMaxHp}</strong> ｜ 灵力：${s.enemyKredits}/${s.enemyMaxKredits} ｜ 手牌：${s.enemyHand.length} 张</div>
            <div style="margin-top:5px;color:${intent.urgent ? '#ff8e7a' : '#ffe299'}"><strong>${intent.urgent ? '⚠ 即将触发：' : '⏳ 下次触发预告：'}</strong>${intent.text}</div>
          </div>
          <div class="inspect-section">
            <h4>首领专属天赋 · ${s.enemyPassiveName}</h4>
            <div>${s.enemyPassiveDesc}</div>
          </div>
          <div class="inspect-section">
            <h4>如何击破敌方祭坛？</h4>
            <div>① 让地面单位抢占【中央界线】后直接进攻敌方祭坛（须先清除敌方后阵的【镇守】单位）；<br/>② 使用【咒炮】、【翼魇】或直伤【敕令】远程打击！</div>
          </div>
        `;
        this.openModal(`敌方祭坛情报 · ${s.enemyName}`, html);
      } else {
        const counters = s.playerCounters.length > 0
          ? s.playerCounters.map((cm) => `<div>⚜️ <strong>${cm.name}</strong>：${cm.desc}</div>`).join('')
          : '<div style="color:var(--text-muted)">当前未布设隐藏诡契。</div>';
        const html = `
          <div class="inspect-section">
            <h4>己方祭坛 · ${s.mainFactionInfo.hqName}</h4>
            <div>剩余生命：<strong>${s.playerHp} / ${s.playerMaxHp}</strong> ｜ 当前理智：<strong>${s.san}/100</strong>（${this.getSanDescriptor(s.san).label}）</div>
          </div>
          <div class="inspect-section">
            <h4>主脉天赋 · ${s.mainFactionInfo.passiveName}</h4>
            <div>${s.mainFactionInfo.passiveDesc}</div>
          </div>
          <div class="inspect-section">
            <h4>已暗置的隐藏诡契（${s.playerCounters.length}/3）</h4>
            ${counters}
          </div>
        `;
        this.openModal(`己方祭坛详情 · ${s.mainFactionInfo.hqName}`, html);
      }
    }

    // ==================== SCREEN 4: POST-BATTLE REWARD DRAFT ====================
    renderReward() {
      const rw = this.rewardData;
      this.stage.innerHTML = `
        <div class="center-screen">
          <div class="panel-card">
            <div class="panel-heading">
              <h2>${rw.isBoss ? '🏆 境主伏诛 · 界线重铸' : '⚔️ 战线告捷 · 战利品'}</h2>
              <p>
                局内战利：<strong style="color:var(--gold)">+${rw.gold} 玄玉</strong>
                ${rw.metaLoot ? ` ｜ 永久成长：<strong style="color:#ff9ab5">🎫 +${rw.metaLoot.talismans} 祈愿符</strong> · <strong style="color:#c8a2ff">🔮 +${rw.metaLoot.essence} 灵韵</strong> · <strong style="color:#7ef2d4">✨ +${rw.metaLoot.dust} 星辉尘</strong>` : ''}
                ${rw.relic ? `<br/>获得上古遗物 <strong style="color:#7ef2d4">${rw.relic.icon} ${rw.relic.name}</strong>（${rw.relic.desc}）` : ''}
                ${rw.isBoss ? '<br/>休整回复 6 点生命与 20 点理智，即将迈入下一境！' : ''}
              </p>
            </div>

            <div style="text-align:center;font-size:13.5px;color:#d6ceb8">
              从下方三张秘卷中择一纳入你的远征牌库：
            </div>

            <div class="draft-row">
              ${rw.cards
                .map((card, i) =>
                  this._renderFullCard(card, { large: true, dataAttr: `data-draft-idx="${i}"` })
                )
                .join('')}
            </div>

            <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap">
              <button class="btn reroll-btn" id="btn-reroll-draft" ${this.run.gold < (rw.rerollCost || 20) ? 'disabled' : ''}>
                🎲 刷新秘卷（耗 ${rw.rerollCost || 20} 玄玉 · 持有 ${this.run.gold}）
              </button>
              <button class="btn" id="btn-skip-draft">跳过选牌（额外获得 +15 玄玉）</button>
            </div>
          </div>
        </div>
      `;

      const finishReward = () => {
        if (rw.isBoss) {
          this.run.act += 1;
          this.run.map = SHF.Campaign.generateActMap(this.run.act);
          this.run.currentRow = -1;
          this.run.currentNodeId = null;
          this.run.visitedNodes = [];
        }
        SHF.Campaign.saveRun(this.run);
        this.screen = 'map';
        this.render();
      };

      const rerollBtn = document.getElementById('btn-reroll-draft');
      if (rerollBtn) {
        rerollBtn.onclick = () => {
          const cost = rw.rerollCost || 20;
          if (this.run.gold < cost) {
            this.showToast('玄玉不足，无法刷新秘卷！');
            return;
          }
          this.run.gold -= cost;
          rw.cards = SHF.Campaign.rollCardChoices(this.run, rw.tier || 'normal', 3);
          rw.rerollCost = cost + 10;
          SHF.sound.playCardDraw();
          SHF.Campaign.saveRun(this.run);
          this.showToast(`🎲 已消耗 ${cost} 玄玉刷新 3 张全新秘卷！`);
          this.render();
        };
      }

      this.stage.querySelectorAll('.full-card[data-draft-idx]').forEach((el) => {
        el.onclick = () => {
          const picked = rw.cards[Number(el.dataset.draftIdx)];
          SHF.sound.playCardDraw();
          this.run.deck.push(picked);
          this.showToast(`已将【${picked.name}】纳入牌库！`);
          finishReward();
        };
      });

      document.getElementById('btn-skip-draft').onclick = () => {
        this.run.gold += 15;
        this.showToast('跳过选牌，获得 +15 玄玉。');
        finishReward();
      };
    }

    // ==================== SCREEN 5: ALTAR CAMPFIRE ====================
    renderCampfire() {
      const r = this.run;
      const upgradable = r.deck.filter((c) => !c.upgraded);

      this.stage.innerHTML = `
        <div class="center-screen">
          <div class="panel-card">
            <div class="panel-heading">
              <h2>🔥 荒古祭坛 · 休整时刻</h2>
              <p>篝火照亮残破的青铜石碑，你可以择一项仪式重整旗鼓。</p>
            </div>

            <div class="choice-cards-grid">
              <div class="ritual-option" id="camp-heal">
                <span class="ritual-icon">❤️</span>
                <h3>修补祭坛</h3>
                <p>回复 <strong>8 点</strong>祭坛生命值（当前 ${r.hp}/${r.maxHp}）。</p>
              </div>

              <div class="ritual-option" id="camp-san">
                <span class="ritual-icon">🧠</span>
                <h3>涤荡识海</h3>
                <p>回复 <strong>35 点</strong>理智值（当前 ${r.san}/100），重归清明或远离失控。</p>
              </div>

              <div class="ritual-option ${upgradable.length === 0 ? 'disabled' : ''}" id="camp-forge">
                <span class="ritual-icon">⚒️</span>
                <h3>青铜祭炼</h3>
                <p>选择牌库中 1 张卡牌强化为 <strong>+</strong>（单位 +1/+1 且高驭行费 -1；法咒减费或增伤）。</p>
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('camp-heal').onclick = () => {
        SHF.sound.playOrder();
        r.hp = Math.min(r.maxHp, r.hp + 8);
        SHF.Campaign.saveRun(r);
        this.showToast('祭坛回复 8 点生命！');
        this.screen = 'map';
        this.render();
      };

      document.getElementById('camp-san').onclick = () => {
        SHF.sound.playOrder();
        r.san = Math.min(100, r.san + 35);
        SHF.Campaign.saveRun(r);
        this.showToast('识海清明，理智回复 35 点！');
        this.screen = 'map';
        this.render();
      };

      if (upgradable.length > 0) {
        document.getElementById('camp-forge').onclick = () => {
          this.openCardPickerModal('选择一张卡牌进行青铜祭炼（升级为 +）', upgradable, (chosen) => {
            const idx = r.deck.findIndex((c) => c.uid === chosen.uid);
            if (idx >= 0) {
              r.deck[idx] = SHF.createCardInstance(chosen.id, true, chosen.uid);
              SHF.sound.playDeploy();
              this.showToast(`祭炼完成！【${r.deck[idx].name}】已强化！`);
              SHF.Campaign.saveRun(r);
              this.closeModal();
              this.screen = 'map';
              this.render();
            }
          });
        };
      }
    }

    // ==================== SCREEN 6: BLACK MARKET SHOP ====================
    renderShop() {
      const r = this.run;
      const shop = this.shopData;

      this.stage.innerHTML = `
        <div class="center-screen">
          <div class="panel-card">
            <div class="panel-heading">
              <h2>🏮 鬼市商铺 · 幽冥秘宝</h2>
              <p>青灯摇曳间，无面掌柜摆出了四卷孤本与一件古物。当前拥有 <strong style="color:var(--gold)">💠 ${r.gold} 玄玉</strong></p>
            </div>

            <div class="draft-row">
              ${shop.cards
                .map((item, idx) => `
                  <div class="shop-item-wrap">
                    <div style="${item.sold ? 'opacity:0.25;pointer-events:none' : ''}">
                      ${this._renderFullCard(item.card, { large: false, dataAttr: `data-shop-card="${idx}"` })}
                    </div>
                    <button class="btn btn-sm ${item.sold || r.gold < item.price ? '' : 'btn-primary'}"
                            data-buy-card="${idx}" ${item.sold || r.gold < item.price ? 'disabled' : ''}>
                      ${item.sold ? '已售罄' : `💠 ${item.price} 购入`}
                    </button>
                  </div>
                `)
                .join('')}
            </div>

            <div class="choice-cards-grid">
              ${
                shop.relic
                  ? `<div class="ritual-option ${shop.relic.sold || r.gold < shop.relic.price ? 'disabled' : ''}" id="shop-buy-relic">
                       <span class="ritual-icon">${shop.relic.relic.icon}</span>
                       <h3>${shop.relic.relic.name}</h3>
                       <p>${shop.relic.relic.desc}</p>
                       <span class="shop-price-tag">${shop.relic.sold ? '已入手' : `💠 ${shop.relic.price} 玄玉`}</span>
                     </div>`
                  : ''
              }
              <div class="ritual-option ${shop.purgedUsed || r.gold < shop.purgePrice || r.deck.length <= 6 ? 'disabled' : ''}" id="shop-purge">
                <span class="ritual-icon">🔥</span>
                <h3>焚毁冗余卡牌</h3>
                <p>从牌库中永久移除 1 张卡牌，让核心连招更流畅。</p>
                <span class="shop-price-tag">${shop.purgedUsed ? '本次已使用' : `💠 ${shop.purgePrice} 玄玉`}</span>
              </div>
            </div>

            <div style="display:flex;justify-content:center">
              <button class="btn btn-primary" id="btn-leave-shop">离开鬼市，返回舆图</button>
            </div>
          </div>
        </div>
      `;

      this.stage.querySelectorAll('[data-buy-card]').forEach((btn) => {
        btn.onclick = () => {
          const item = shop.cards[Number(btn.dataset.buyCard)];
          if (!item || item.sold || r.gold < item.price) return;
          r.gold -= item.price;
          item.sold = true;
          r.deck.push(item.card);
          SHF.sound.playCardDraw();
          SHF.Campaign.saveRun(r);
          this.showToast(`购入【${item.card.name}】！`);
          this.render();
        };
      });

      const relicBtn = document.getElementById('shop-buy-relic');
      if (relicBtn && shop.relic && !shop.relic.sold && r.gold >= shop.relic.price) {
        relicBtn.onclick = () => {
          r.gold -= shop.relic.price;
          shop.relic.sold = true;
          r.relics.push(shop.relic.relic.id);
          SHF.sound.playOrder();
          SHF.Campaign.saveRun(r);
          this.showToast(`获得遗物【${shop.relic.relic.name}】！`);
          this.render();
        };
      }

      const purgeBtn = document.getElementById('shop-purge');
      if (purgeBtn && !shop.purgedUsed && r.gold >= shop.purgePrice && r.deck.length > 6) {
        purgeBtn.onclick = () => {
          this.openCardPickerModal('选择一张卡牌永久焚毁', r.deck, (chosen) => {
            r.gold -= shop.purgePrice;
            shop.purgedUsed = true;
            r.deck = r.deck.filter((c) => c.uid !== chosen.uid);
            SHF.sound.playDeploy();
            SHF.Campaign.saveRun(r);
            this.showToast(`已焚毁【${chosen.name}】！`);
            this.closeModal();
            this.render();
          });
        };
      }

      document.getElementById('btn-leave-shop').onclick = () => {
        this.screen = 'map';
        this.render();
      };
    }

    // ==================== SCREEN 7: MYSTERY EVENT ====================
    renderEvent() {
      const ev = this.eventData;
      const r = this.run;

      this.stage.innerHTML = `
        <div class="center-screen">
          <div class="panel-card">
            <div class="panel-heading">
              <h2>❓ ${ev.title}</h2>
            </div>

            <div class="event-layout">
              <div class="event-art-box">${SHF.renderArtSVG(ev.artId, r.mainFaction)}</div>
              <div>
                <p style="font-size:14.5px;line-height:1.75;color:#e4dcc8">${ev.text}</p>
                ${
                  this.eventResultText
                    ? `<div style="margin-top:16px;padding:12px;border-radius:8px;border:1px solid var(--jade);background:rgba(60,194,160,0.12);color:#a4ffe6;font-size:13.5px">
                         ${this.eventResultText}
                       </div>
                       <div style="margin-top:14px">
                         <button class="btn btn-primary" id="btn-event-done">继续前行</button>
                       </div>`
                    : `<div class="event-choices">
                         ${ev.choices
                           .map((ch, idx) => {
                             const disabled = ch.reqGold && r.gold < ch.reqGold;
                             return `
                               <button class="event-choice-btn" data-ev-choice="${idx}" ${disabled ? 'disabled' : ''}>
                                 <strong>${ch.label}</strong>
                                 <small>${ch.hint}${disabled ? '（玄玉不足）' : ''}</small>
                               </button>
                             `;
                           })
                           .join('')}
                       </div>`
                }
              </div>
            </div>
          </div>
        </div>
      `;

      if (this.eventResultText) {
        document.getElementById('btn-event-done').onclick = () => {
          this.screen = 'map';
          this.render();
        };
      } else {
        this.stage.querySelectorAll('[data-ev-choice]').forEach((btn) => {
          btn.onclick = () => this._resolveEventChoice(ev.choices[Number(btn.dataset.evChoice)]);
        });
      }
    }

    _resolveEventChoice(choice) {
      const r = this.run;
      const eff = choice.effect;
      SHF.sound.playOrder();

      if (eff.type === 'loseSanGainRelic') {
        r.san = Math.max(0, r.san - eff.sanLoss);
        const rel = SHF.Campaign.rollNewRelic(r);
        if (rel) {
          r.relics.push(rel.id);
          this.eventResultText = `理智 -${eff.sanLoss}。你从无面商客手中接过了【${rel.icon} ${rel.name}】：${rel.desc}`;
        } else {
          r.gold += 60;
          this.eventResultText = `理智 -${eff.sanLoss}。你已集齐所有遗物，商客改赠 60 枚玄玉。`;
        }
      } else if (eff.type === 'buyRareCard') {
        r.gold -= eff.cost;
        const card = SHF.Campaign.rollCardChoices(r, 'boss', 1)[0];
        if (card) r.deck.push(card);
        this.eventResultText = `消耗 ${eff.cost} 玄玉，习得秘卷【${card.name}】！`;
      } else if (eff.type === 'healAndSan') {
        r.hp = Math.min(r.maxHp, r.hp + (eff.hq || 0));
        r.san = Math.min(100, r.san + (eff.san || 0));
        this.eventResultText = `心神宁定：回复 ${eff.hq || 0} 点生命与 ${eff.san || 0} 点理智。`;
      } else if (eff.type === 'hpForUpgrades') {
        r.hp = Math.max(1, r.hp - eff.hpLoss);
        const pool = r.deck.filter((c) => !c.upgraded);
        const upgradedNames = [];
        for (let i = 0; i < eff.count && pool.length > 0; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          const pick = pool.splice(idx, 1)[0];
          const dIdx = r.deck.findIndex((c) => c.uid === pick.uid);
          if (dIdx >= 0) {
            r.deck[dIdx] = SHF.createCardInstance(pick.id, true, pick.uid);
            upgradedNames.push(r.deck[dIdx].name);
          }
        }
        this.eventResultText = `鲜血浸染斧刃（生命 -${eff.hpLoss}），淬炼强化了：${upgradedNames.join('、') || '无可用目标'}！`;
      } else if (eff.type === 'addCard') {
        r.san = Math.max(0, r.san - (eff.sanLoss || 0));
        const card = SHF.createCardInstance(eff.cardId, eff.upgraded);
        r.deck.push(card);
        this.eventResultText = `理智 -${eff.sanLoss || 0}，【${card.name}】已誓死效忠你的阵线！`;
      } else if (eff.type === 'gainGold') {
        r.gold += eff.amount;
        this.eventResultText = `你收获了 ${eff.amount} 枚玄玉。`;
      } else if (eff.type === 'gazeAbyss') {
        r.san = Math.max(0, r.san - eff.sanLoss);
        r.gold += eff.gold;
        const card = SHF.Campaign.rollCardChoices(r, 'boss', 1)[0];
        if (card) r.deck.push(card);
        this.eventResultText = `深渊回望于你！理智 -${eff.sanLoss}，获得 ${eff.gold} 玄玉与高阶秘卷【${card.name}】！`;
      } else if (eff.type === 'purgeWeakCard') {
        r.san = Math.min(100, r.san + eff.sanGain);
        const commons = r.deck.filter((c) => c.rarity === 'common');
        if (commons.length > 0 && r.deck.length > 6) {
          const drop = commons[Math.floor(Math.random() * commons.length)];
          r.deck = r.deck.filter((c) => c.uid !== drop.uid);
          this.eventResultText = `海眼吞噬了【${drop.name}】，你的牌库更精炼，理智 +${eff.sanGain}！`;
        } else {
          this.eventResultText = `海眼平息，你的理智回复 ${eff.sanGain} 点。`;
        }
      } else if (eff.type === 'maxHpUp') {
        r.maxHp += eff.amount;
        r.hp += eff.amount;
        this.eventResultText = `灵泉重塑祭坛！最大生命永久 +${eff.amount}（当前 ${r.hp}/${r.maxHp}）。`;
      } else if (eff.type === 'yellowGift') {
        r.san = Math.max(0, r.san - eff.sanLoss);
        r.deck.push(SHF.createCardInstance('cc_yellow_whisper', true));
        r.deck.push(SHF.createCardInstance('cc_counter_veil', true));
        this.eventResultText = `剧幕落下，理智 -${eff.sanLoss}。获得【《黄衣之王》残幕+】与【黄衣迷障+】！`;
      } else if (eff.type === 'goldAndSan') {
        r.gold += eff.gold;
        r.san = Math.min(100, r.san + eff.san);
        this.eventResultText = `烈火焚尽诡剧！获得 ${eff.gold} 玄玉，理智 +${eff.san}。`;
      }

      SHF.Campaign.saveRun(r);
      this.render();
    }

    // ==================== SCREEN 8: VICTORY / DEFEAT ====================
    renderGameOver() {
      const r = this.run;
      const win = this.gameOverVictory;
      const loot = win ? this.lastMetaLoot : this.lastDefeatLoot;

      this.stage.innerHTML = `
        <div class="center-screen">
          <div class="panel-card" style="text-align:center;max-width:660px">
            <div class="panel-heading">
              <h2>${win ? '🏆 镇封帝江 · 三境平定！' : '💀 祭坛倾覆 · 薪火永存'}</h2>
              <p>
                ${
                  win
                    ? '你以山海神威与旧日秘法重铸了昆仑界线，盲目痴愚之核归于沉寂！'
                    : `你的编队止步于第 ${r.act} 境，但此战积蓄的灵韵与星尘已永久汇入祭坛！`
                }
              </p>
            </div>

            ${
              loot
                ? `<div style="padding:10px 14px;border-radius:9px;border:1px solid var(--border-gold);background:rgba(28,22,16,0.75);font-size:13.5px;color:#fff3d4">
                     本局永久收获：
                     ${loot.talismans ? `<strong style="color:#ff9ab5">🎫 +${loot.talismans} 祈愿符</strong> · ` : ''}
                     <strong style="color:#c8a2ff">🔮 +${loot.essence || 0} 灵韵</strong> ·
                     <strong style="color:#7ef2d4">✨ +${loot.dust || 0} 星辉尘</strong>
                     ${
                       this.lastDailyTrialLoot
                         ? `<div style="margin-top:5px;color:#ffe28a">🔥 每日异变试炼首通大奖：🎫 +${this.lastDailyTrialLoot.talismans} 祈愿符 · 🔮 +${this.lastDailyTrialLoot.essence} 灵韵 · ✨ +${this.lastDailyTrialLoot.dust} 星辉尘！</div>`
                         : ''
                     }
                   </div>`
                : ''
            }

            <div class="choice-cards-grid">
              <div class="ritual-option" style="cursor:default">
                <h3>主盟编队</h3>
                <p>${SHF.FACTIONS[r.mainFaction].name} × ${SHF.FACTIONS[r.allyFaction].name}</p>
              </div>
              <div class="ritual-option" style="cursor:default">
                <h3>远征战绩</h3>
                <p>抵达第 ${r.act} 境 · 胜 ${r.battlesWon} 战 · 斩精英 ${r.elitesSlain}</p>
              </div>
              <div class="ritual-option" style="cursor:default">
                <h3>最终构筑</h3>
                <p>牌库 ${r.deck.length} 张 · 遗物 ${r.relics.length} 件</p>
              </div>
            </div>

            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
              <button class="btn" id="btn-over-talents">${this._ico('talent')} 去升级神格</button>
              <button class="btn" id="btn-over-gacha">${this._ico('gacha')} 去星渊祈愿</button>
              <button class="btn btn-primary" id="btn-new-journey">${this._ico('sword')} 重新编组远征</button>
            </div>
          </div>
        </div>
      `;

      const resetTo = (targetScreen) => {
        SHF.sound.playUiClick();
        this.run = null;
        this.combat = null;
        this.screen = targetScreen;
        this.render();
      };
      document.getElementById('btn-over-talents').onclick = () => resetTo('talents');
      document.getElementById('btn-over-gacha').onclick = () => resetTo('gacha');
      document.getElementById('btn-new-journey').onclick = () => resetTo('title');
    }

    // ==================== MODALS: MENU, DECK, PICKER, COMPENDIUM, RULES ====================
    openModal(title, bodyHtml) {
      this.modalRoot.classList.remove('hidden');
      this.modalRoot.innerHTML = `
        <div class="modal-window">
          <div class="modal-header">
            <h3>${title}</h3>
            <button class="btn btn-sm" id="modal-close-btn">✕ 关闭</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      `;
      document.getElementById('modal-close-btn').onclick = () => this.closeModal();
      this.modalRoot.onclick = (e) => {
        if (e.target === this.modalRoot) this.closeModal();
      };
    }

    closeModal() {
      this.modalRoot.classList.add('hidden');
      this.modalRoot.innerHTML = '';
    }

    openBattlePileModal(kind = 'deck') {
      if (!this.combat) return;
      const s = this.combat.state;
      const isDeck = kind === 'deck';
      const rawList = isDeck ? s.playerDeck : s.playerDiscard;
      // Sort Draw Pile by cost (Slay-the-Spire style) so players check remaining outs without spoiling draw order
      const list = isDeck ? [...rawList].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name)) : [...rawList].reverse();
      const title = isDeck ? `🃏 剩余牌库（${list.length} 张）` : `♻️ 弃牌堆（${list.length} 张）`;
      const hint = isDeck
        ? '已按灵力费用排序展示（不剧透下一张抽牌顺序）；牌库抽空时弃牌堆将自动重洗入牌库。点击卡面可查看详情。'
        : '按最近弃置顺序展示（最新在前）。牌库抽空时将自动重洗回到牌库。点击卡面可查看详情。';

      const bodyHtml = `
        <p style="font-size:12.5px;color:var(--text-muted);line-height:1.5">${hint}</p>
        ${
          list.length === 0
            ? `<div style="text-align:center;padding:28px 10px;color:var(--text-muted);font-size:14px">${isDeck ? '当前牌库已空，下次抽牌将自动重洗弃牌堆。' : '当前弃牌堆为空。'}</div>`
            : `<div class="deck-grid">
                 ${list.map((c, idx) => this._renderFullCard(c, { large: false, dataAttr: `data-pile-idx="${idx}"` })).join('')}
               </div>`
        }
      `;
      this.openModal(title, bodyHtml);
      this.modalRoot.querySelectorAll('[data-pile-idx]').forEach((el) => {
        el.onclick = () => {
          const card = list[Number(el.dataset.pileIdx)];
          if (card) this.openCardInspectModal(card);
        };
      });
    }

    openSevenDayModal() {
      const loginStatus = SHF.Progression.getDailyLoginStatus();
      const bodyHtml = `
        <p style="font-size:12.5px;color:#d6ceb8;line-height:1.5">
          累计签到 <strong>${loginStatus.totalClaims || 0}</strong> 天，每签满 7 天送 <strong>10 祈愿符（免费十连）</strong>！
        </p>
        <div class="seven-day-strip" style="display:grid !important">
          ${loginStatus.days
            .map((d) => {
              const cls = `${d.status === 'claimed' ? 'claimed' : d.status === 'today' ? 'today' : ''} ${d.jackpot ? 'jackpot' : ''}`;
              const mark = d.status === 'claimed' ? '✅' : d.jackpot ? '🌟' : d.status === 'today' ? '🎁' : '🔒';
              return `
                <div class="day-cell ${cls}">
                  <span>${mark} 第${d.day}天</span>
                  <strong>🎫×${d.talismans}</strong>
                  <span style="font-size:10px;opacity:0.85">+${d.essence}韵 · +${d.dust}尘</span>
                </div>
              `;
            })
            .join('')}
        </div>
        ${
          loginStatus.canClaim
            ? `<div style="display:flex;justify-content:center"><button class="btn btn-primary" id="btn-modal-claim-7day">🎁 领取第 ${loginStatus.nextDay} 天奖励</button></div>`
            : `<div style="text-align:center;font-size:12px;color:#8fdcc6">✓ 今日奖励已领取，明天记得再来！</div>`
        }
      `;
      this.openModal('📅 七日星渊签到', bodyHtml);
      const claimBtn = document.getElementById('btn-modal-claim-7day');
      if (claimBtn) {
        claimBtn.onclick = () => {
          const res = SHF.Progression.claimDailyBlessing();
          if (res.ok) {
            SHF.sound.playReveal(res.jackpot ? 'mythic' : 'legendary');
            this.showToast(`🎁 第 ${res.day} 天签到成功：+${res.rewards.talismans}符 / +${res.rewards.essence}韵 / +${res.rewards.dust}尘！`);
            this.closeModal();
            this.render();
          }
        };
      }
    }

    openGachaHistoryModal() {
      const p = SHF.Progression.getProfile();
      const history = SHF.Progression.getPullHistory ? SHF.Progression.getPullHistory() : [];
      const banners = SHF.Progression.GACHA_BANNERS || {};
      const stats = SHF.Progression.getCollectionStats();
      const rateRows = [
        { rarity: 'mythic', label: '至高神话', rate: '1.5%', count: stats.byRarity.mythic.total, note: '60抽硬保底 · 当期UP 70%' },
        { rarity: 'legendary', label: '耀金传奇', rate: '4.5%', count: stats.byRarity.legendary.total, note: '30抽硬保底 · UP双传奇65%' },
        { rarity: 'epic', label: '紫霄史诗', rate: '12.0%', count: stats.byRarity.epic.total, note: '十连必出史诗及以上' },
        { rarity: 'rare', label: '沧溟稀有', rate: '27.0%', count: stats.byRarity.rare.total, note: '重复自动积碎片升星' },
        { rarity: 'common', label: '凡尘普通', rate: '55.0%', count: stats.byRarity.common.total, note: '高性价比基础战力' }
      ];

      const fmtTime = (ts) => {
        if (!ts) return '';
        const d = new Date(ts);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}:${ss}`;
      };

      const bodyHtml = `
        <div class="inspect-section">
          <h4>📊 五档金字塔概率公示 & 当前保底进度（三池共享保底）</h4>
          <div style="font-size:12px;color:#d6ceb8;margin-bottom:8px">
            累计已唤灵 <strong>${p.stats.totalPulls || 0}</strong> 次 ｜ 传奇保底进度 <strong style="color:#ffca45">${p.pityLegendary}/30</strong> ｜ 神话保底进度 <strong style="color:#ff7ca0">${p.pityMythic}/60</strong>
          </div>
          <div class="rate-pyramid-grid">
            ${rateRows
              .map(
                (r) => `
                  <div class="rate-pill rarity-${r.rarity}">
                    <span style="color:${SHF.RARITY_META[r.rarity].color};font-weight:700">${r.label}（${r.count}种）</span>
                    <strong>${r.rate}</strong>
                    <span style="font-size:10.5px;color:var(--text-muted)">${r.note}</span>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="inspect-section">
          <h4>📜 最近唤灵记录（最多展示最新 60 抽）</h4>
          ${
            history.length === 0
              ? `<div style="text-align:center;padding:20px 10px;color:var(--text-muted)">暂无唤灵记录，快去体验一次星渊祈愿吧！</div>`
              : `<div class="pull-history-list">
                   ${history
                     .map((h) => {
                       const rMeta = SHF.RARITY_META[h.rarity] || SHF.RARITY_META.common;
                       const bShort = (banners[h.bannerId] && banners[h.bannerId].short) || '盘古 UP';
                       return `
                         <div class="pull-history-row rarity-${h.rarity}">
                           <div style="display:flex;align-items:center;gap:8px;min-width:0">
                             <span style="color:${rMeta.color};font-weight:800;white-space:nowrap">[${rMeta.name}]</span>
                             <strong style="color:#fff4dc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.cardName}</strong>
                             ${h.isNew ? `<span class="new-tag">NEW</span>` : ''}
                             ${h.pityTriggered ? `<span style="font-size:10px;padding:1px 6px;border-radius:999px;background:rgba(255,202,69,0.2);border:1px solid #ffca45;color:#ffe494">保底</span>` : ''}
                           </div>
                           <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-muted);flex-shrink:0">
                             <span>${bShort}</span>
                             <span>${fmtTime(h.ts)}</span>
                           </div>
                         </div>
                       `;
                     })
                     .join('')}
                 </div>`
          }
        </div>
      `;
      this.openModal('📜 星渊祈愿记录与概率公示', bodyHtml);
    }

    openMobileMenuModal() {
      if (!this.run) return;
      const r = this.run;
      const actInfo = SHF.ACTS[r.act - 1];
      const mainF = SHF.FACTIONS[r.mainFaction];
      const allyF = SHF.FACTIONS[r.allyFaction];
      const sanMeta = this.getSanDescriptor(this.screen === 'battle' && this.combat ? this.combat.state.san : r.san);

      const relicsList = r.relics
        .map((rid) => {
          const rel = SHF.RELICS[rid];
          return rel ? `<div style="font-size:12.5px;color:#d6ceb8">${rel.icon} <strong>${rel.name}</strong>：${rel.desc}</div>` : '';
        })
        .join('');

      const html = `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="rule-card">
            <h4>${actInfo.name} · ${mainF.name} × ${allyF.name}</h4>
            <p>理智状态：<strong>${sanMeta.label}</strong> ｜ 主脉天赋：${mainF.passiveDesc}</p>
          </div>
          <div class="rule-card">
            <h4>已持有遗物（${r.relics.length}）</h4>
            <div style="display:flex;flex-direction:column;gap:6px">${relicsList}</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <button class="btn" id="mob-menu-rules">📖 兵法规则</button>
            <button class="btn" id="mob-menu-comp">📜 山海图鉴</button>
            <button class="btn" id="mob-menu-deck">🃏 查看牌库</button>
            <button class="btn btn-danger" id="mob-menu-home">🏠 返回主页</button>
          </div>
        </div>
      `;
      this.openModal('远征菜单', html);
      document.getElementById('mob-menu-rules').onclick = () => this.openRulesModal();
      document.getElementById('mob-menu-comp').onclick = () => this.openCompendiumModal();
      document.getElementById('mob-menu-deck').onclick = () => this.openDeckModal();
      document.getElementById('mob-menu-home').onclick = () => {
        this.closeModal();
        this.screen = 'title';
        this.render();
      };
    }

    openDeckModal() {
      if (!this.run) return;
      const sorted = [...this.run.deck].sort((a, b) => a.cost - b.cost);
      const html = `
        <p style="font-size:12.5px;color:var(--text-muted)">点击任意卡牌可查看完整效果与词条详解。</p>
        <div class="deck-grid">
          ${sorted.map((c, i) => this._renderFullCard(c, { large: false, dataAttr: `data-modal-card="${i}"` })).join('')}
        </div>
      `;
      this.openModal(`当前远征牌库（共 ${sorted.length} 张）`, html);
      this.modalRoot.querySelectorAll('[data-modal-card]').forEach((el) => {
        el.onclick = () => {
          SHF.sound.playUiClick();
          this.openCardInspectModal(sorted[Number(el.dataset.modalCard)]);
        };
      });
    }

    openCardPickerModal(title, cards, onPick) {
      const html = `
        <div class="deck-grid">
          ${cards.map((c, i) => this._renderFullCard(c, { large: false, dataAttr: `data-pick-idx="${i}"` })).join('')}
        </div>
      `;
      this.openModal(title, html);
      this.modalRoot.querySelectorAll('[data-pick-idx]').forEach((el) => {
        el.onclick = () => onPick(cards[Number(el.dataset.pickIdx)]);
      });
    }

    openCompendiumModal() {
      const all = SHF.getCollectibleCards().sort((a, b) => SHF.RARITY_META[b.rarity].rank - SHF.RARITY_META[a.rarity].rank || a.cost - b.cost);
      const html = `
        <p style="font-size:13px;color:var(--text-muted)">
          收录四大神系共 <strong>${all.length}</strong> 张山海经 × 克苏鲁秘卷，以及 ${Object.keys(SHF.RELICS).length} 件上古遗物。点击任意卡牌查看详情。
        </p>
        <div class="deck-grid">
          ${all.map((c) => this._renderFullCard(SHF.createCardInstance(c.id, false, null, SHF.Progression.getCardStar(c.id)), { large: false, dataAttr: `data-comp-cid="${c.id}"` })).join('')}
        </div>
      `;
      this.openModal('山海诡录 · 全卡牌图鉴', html);
      this.modalRoot.querySelectorAll('[data-comp-cid]').forEach((el) => {
        el.onclick = () => {
          SHF.sound.playUiClick();
          const cid = el.dataset.compCid;
          this.openCardInspectModal(SHF.createCardInstance(cid, false, null, SHF.Progression.getCardStar(cid)));
        };
      });
    }

    // ==================== QUICK-START BRIEFING & LIVE STATUS GUIDES ====================
    openQuickBriefingModal(isBattleStart = false) {
      const inBattle = this.screen === 'battle' && this.combat;
      const deckSize = this.run ? this.run.deck.length : 14;
      const handSize = inBattle ? this.combat.state.playerHand.length : 5;
      const enemyName = inBattle ? this.combat.state.enemyName : '敌方首领';
      const enemyHp = inBattle ? this.combat.state.enemyHp : 14;

      const html = `
        <div class="briefing-grid">
          <div class="briefing-card">
            <h4>🎯 ① 怎么赢得战斗？</h4>
            <p><strong>把左上角【${enemyName}】老家血量（${enemyHp}）打到 0 即胜利！</strong>保住左下角我方老家血量不归零。</p>
            <ul>
              <li><strong>近战单位（异兽/巨神）</strong>刚下场在「己方后阵」，必须先拖到中间<strong>【中央界线】</strong>抢占前线，才能打到敌方后阵与老家！</li>
              <li><strong>远程（咒炮）/ 空袭（翼魇）</strong>可以无视前线，直接攻击全场任意目标！</li>
            </ul>
          </div>

          <div class="briefing-card">
            <h4>🃏 ② 手牌怎么来的？分哪三类？</h4>
            <p>你选的<strong>主脉+盟脉</strong>组成了 <strong>${deckSize} 张牌库</strong>，开局自动从中抽取 <strong>${handSize} 张初始手牌</strong>，之后每回合自动再抽 1 张！</p>
            <div class="briefing-tag-row">
              <div class="briefing-badge-item">
                <span class="mini-cat-tag unit">金框·单位</span>
                <span>左下<strong>攻</strong>/右下<strong>命</strong>。拖到战场召唤上场作战，移动或攻击需付左上角「驭X」灵力。</span>
              </div>
              <div class="briefing-badge-item">
                <span class="mini-cat-tag spell">蓝框·法术</span>
                <span>无攻命，<strong>一次性效果牌</strong>（伤害/强化/抽牌），拖出释放后直接进弃牌堆。</span>
              </div>
              <div class="briefing-badge-item">
                <span class="mini-cat-tag trap">紫框·陷阱</span>
                <span>无攻命，暗置在老家旁，<strong>敌方回合</strong>触发条件时自动反制！</span>
              </div>
            </div>
          </div>

          <div class="briefing-card">
            <h4>🧠 ③ 顶部状态栏 & 理智是什么？</h4>
            <ul>
              <li><strong>⚡ 灵力</strong>：每回合 +1 并回满，用来打出手牌以及支付单位「驭X」行动费。</li>
              <li><strong>❤️ 生命</strong>：我方老家血量，跨战斗继承（可在火堆/遗物回复）。</li>
              <li><strong>🧠 理智（SAN，0~100）</strong>：
                <br/>• <span style="color:#7ef2d4">≥60 清明天命</span>：山海神明牌触发强化/回血；
                <br/>• <span style="color:#c8a2ff">≤40 晦蚀 / ≤24 狂启</span>：克苏鲁旧日牌暴走增伤或减费；
                <br/>• <span style="color:#ff8578">归零反噬</span>：0 理智时回合末老家掉 2 血！
              </li>
              <li><strong>💠 玄玉</strong>：货币，用于在地图【鬼市商铺】买牌、买遗物或删牌。</li>
            </ul>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:10px;margin-top:4px;flex-wrap:wrap">
          <button class="btn btn-primary" id="btn-briefing-go" style="padding:10px 26px;font-size:15px">
            ${isBattleStart ? '⚔️ 明白了，开始战斗！' : '明白了，返回游戏'}
          </button>
          <button class="btn" id="btn-briefing-san">🧠 查看当前理智区间</button>
        </div>
      `;
      this.openModal('30 秒上手速览 · 一图看懂《山海诡线》', html);
      document.getElementById('btn-briefing-go').onclick = () => this.closeModal();
      document.getElementById('btn-briefing-san').onclick = () => this.openSanGuideModal();
    }

    openSanGuideModal() {
      const san =
        this.screen === 'battle' && this.combat
          ? this.combat.state.san
          : this.run
          ? this.run.san
          : 70;
      const meta = this.getSanDescriptor(san);
      const isDivine = san >= 60;
      const isEldritch = san <= 40 && san > 24;
      const isAwakened = san <= 24;

      const html = `
        <div class="san-spectrum-wrap">
          <div style="font-size:13.5px;color:#e6decb;line-height:1.6">
            当前理智值：<strong style="font-size:18px;color:var(--gold)">🧠 ${san} / 100</strong>（状态：<strong>${meta.label}</strong>）<br/>
            理智是融合<strong>《山海经》正神秩序</strong>与<strong>克苏鲁旧日疯狂</strong>的核心仪表盘——你既可以保持高理智走「天命流」，也可以故意压低理智走高风险高回报的「狂启流」！
          </div>

          <div>
            <div class="san-bar-track">
              <div class="san-bar-marker" style="left:${san}%"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);padding:0 4px">
              <span>0 (反噬)</span>
              <span>24 (狂启线)</span>
              <span>40 (晦蚀线)</span>
              <span>60 (天命线)</span>
              <span>100 (清明)</span>
            </div>
          </div>

          <div class="san-zones-grid">
            <div class="san-zone-box ${isAwakened ? 'active' : ''}">
              <strong style="color:#d6a4ff">🟣 0 ~ 24 · 狂启疯魔 ${isAwakened ? '（当前生效）' : ''}</strong>
              同时激活所有【晦蚀】效果！深渊旧日主脉进入狂启：深渊单位驭行费 -1 且每回合 +1 灵力。<br/>
              <span style="color:#ff8070">⚠ 风险：理智跌到 0 时，每回合结束我方老家会受 2 点反噬伤害！</span>
            </div>
            <div class="san-zone-box ${isEldritch ? 'active' : ''}">
              <strong style="color:#a890ff">🔮 25 ~ 40 · 晦蚀异化 ${isEldritch ? '（当前生效）' : ''}</strong>
              激活所有卡牌上的<strong>【晦蚀】</strong>词条（克苏鲁眷族、浊瞳等单位获得额外攻命、群体伤害或额外抽牌），暂无反噬风险！
            </div>
            <div class="san-zone-box ${isDivine ? 'active' : ''}">
              <strong style="color:#7ef2d4">🟢 60 ~ 100 · 清明天命 ${isDivine ? '（当前生效）' : ''}</strong>
              激活所有卡牌上的<strong>【天命】</strong>词条（昆仑正神获得额外甲胄、高额雷击、理智回复；昆仑主脉回合末自动回血并强化友军）！
            </div>
          </div>

          <div style="font-size:12px;color:var(--text-muted)">
            💡 如何调节理智？打出深渊/黄衣禁咒或受到敌方精神攻击会<strong>降低理智</strong>；打出瑶池清心诀、理智锚定仪、玄武镇渊或在地图【🔥 祭坛休整】选「涤荡识海」可<strong>回复理智</strong>。
          </div>
        </div>
      `;
      this.openModal('理智值（SAN）机制详解', html);
    }

    openVitalGuideModal(kind) {
      if (kind === 'hp') {
        const hp = this.screen === 'battle' && this.combat ? this.combat.state.playerHp : this.run.hp;
        const maxHp = this.screen === 'battle' && this.combat ? this.combat.state.playerMaxHp : this.run.maxHp;
        this.openModal('❤️ 祭坛生命值与胜负规则', `
          <div class="inspect-section">
            <h4>当前生命：${hp} / ${maxHp}</h4>
            <div>• <strong>如何获胜？</strong>将左上角<strong>【敌方老家（祭坛）】</strong>的生命打到 0 即赢得该场战斗！打通全部 3 境的境主即可通关远征。</div>
            <div style="margin-top:6px">• <strong>如何战败？</strong>左下角我方老家生命归零则本轮远征结束。</div>
            <div style="margin-top:6px">• <strong>如何回血？</strong>肉鸽模式中血量会跨战斗继承；你可以通过【🔥 祭坛休整】、击败境主、山海奇遇或昆仑/遗物效果回复生命。</div>
          </div>
        `);
      } else {
        this.openModal('💠 玄玉（远征货币）', `
          <div class="inspect-section">
            <h4>当前持有：💠 ${this.run.gold} 枚玄玉</h4>
            <div>• 每场战斗胜利、奇遇事件或跳过战后选牌均可获得玄玉。</div>
            <div style="margin-top:6px">• 在地图上进入<strong>【🏮 鬼市商铺】</strong>时，可用玄玉购买强力稀有牌、上古遗物，或<strong>焚毁牌库中不需要的牌</strong>让抽牌更精准！</div>
          </div>
        `);
      }
    }

    openRulesModal() {
      const html = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="font-size:13px;color:#e4dcc8">三步上手：<strong>① 拖动手牌部署 ② 拖单位进中央界线 ③ 拖单位指向敌人攻击</strong></span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm" id="btn-open-briefing">📖 打开30秒速览</button>
            <button class="btn btn-sm" id="btn-open-san-guide">🧠 理智详解</button>
            <button class="btn btn-sm btn-primary" id="btn-reset-coach">💡 重开实战引导</button>
          </div>
        </div>
        <div class="rules-grid">
          <div class="rule-card">
            <h4>一、胜负目标与【中央界线】争夺</h4>
            <ul>
              <li><strong>获胜方式</strong>：把敌方老家（祭坛）血量打到 0 即胜利！</li>
              <li>战场分为<strong>己方后阵</strong>、<strong>中央界线</strong>、<strong>敌方后阵</strong>三线；中央界线同时只能由一方占领！</li>
              <li>近战单位（异兽/巨神）必须先<strong>进军中央界线</strong>，才能攻击敌方后阵与敌方老家！</li>
            </ul>
          </div>
          <div class="rule-card">
            <h4>二、为什么有两类数字？召唤费 vs 驭行费</h4>
            <ul>
              <li>每回合最大灵力 +1（最高 12），并回满当前灵力。</li>
              <li>卡牌左上角大数字为<strong>打出/召唤费</strong>，下方「驭X」为<strong>驭行费</strong>。</li>
              <li>每次让单位<strong>进军界线</strong>或<strong>发动攻击</strong>，均须支付对应驭行费！</li>
            </ul>
          </div>
          <div class="rule-card">
            <h4>三、三类手牌 & 四大兵种</h4>
            <ul>
              <li><strong>金框·单位牌</strong>（有左下攻/右下命）：分<strong>近战·异兽</strong>、<strong>双动·巨神</strong>（同回合可进军再攻击）、<strong>远程·咒炮</strong>（后阵无伤轰全场）、<strong>空袭·翼魇</strong>（无视前线，地面无法反击）。</li>
              <li><strong>蓝框·法术牌（敕令）</strong>：一次性效果牌，不上场，释放后进弃牌堆。</li>
              <li><strong>紫虚框·陷阱牌（诡契）</strong>：暗置老家旁，敌方回合自动触发反制。</li>
            </ul>
          </div>
          <div class="rule-card">
            <h4>四、山海天命 × 克苏鲁理智 (SAN)</h4>
            <ul>
              <li><strong>清明（SAN ≥ 60）</strong>：激活【天命】强化与昆仑护佑。</li>
              <li><strong>晦蚀（SAN ≤ 40）</strong>：激活克苏鲁【晦蚀】异化光环与高额增伤。</li>
              <li><strong>狂启（SAN ≤ 24）</strong>：旧日全面觉醒；但理智归零时回合末将受 2 点反噬伤害！</li>
            </ul>
          </div>
        </div>
      `;
      this.openModal('战线兵法指南（KARDS × 山海克苏鲁）', html);
      document.getElementById('btn-open-briefing').onclick = () => this.openQuickBriefingModal(false);
      document.getElementById('btn-open-san-guide').onclick = () => this.openSanGuideModal();
      const resetBtn = document.getElementById('btn-reset-coach');
      if (resetBtn) {
        resetBtn.onclick = () => {
          this._saveCoachDone(false);
          this.coachFlags = { deployed: false, advanced: false, attacked: false };
          this.closeModal();
          this.showToast('已重新开启战场实战引导！');
          if (this.screen === 'battle') this.render();
        };
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      SHF.app = new GameApp();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
