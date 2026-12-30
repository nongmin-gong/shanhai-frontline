/* KARDS-Inspired Tactical Frontline Combat Engine for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const MAX_SUPPORT = 4;
  const MAX_FRONTLINE = 5;
  const MAX_HAND = 8;
  const MAX_KREDITS = 12;
  const MAX_COUNTERS = 3;

  const ALTAR_SKILLS = {
    kunlun: {
      id: 'kunlun',
      name: '瑶池灵光',
      cost: 2,
      desc: '老家回复 2 生命与 8 理智，随机 1 名己方单位 +0/+1。'
    },
    dahuang: {
      id: 'dahuang',
      name: '荒古战吼',
      cost: 2,
      desc: '随机 1 名己方单位（优先前线）获得 +2/+0；若敌方有前线则对敌前线全体造成 1 伤。'
    },
    rlyeh: {
      id: 'rlyeh',
      name: '拉莱耶呼唤',
      cost: 1,
      sanCost: 6,
      desc: '损失 6 理智，在己方后阵召唤 1 只 1/2 镇守【深渊触须】。'
    },
    carcosa: {
      id: 'carcosa',
      name: '苍白低语',
      cost: 2,
      eldritchCost: 1,
      desc: '抽 1 张牌并随机【压制】1 名敌方单位（晦蚀理智≤40 时仅耗 1 灵力！）。'
    }
  };

  const BATTLE_RESONANCES = [
    {
      id: 'frontline_wall',
      name: '前线铁壁',
      desc: '我方前线单位攻 +1！',
      tone: 'kunlun',
      check: (s) => s.frontlineOwner === 'player' && s.frontline.length >= 2
    },
    {
      id: 'air_artillery',
      name: '空炮协同',
      desc: '我方所有咒炮与翼魇攻 +1！',
      tone: 'kunlun',
      check: (s, allies) =>
        allies.some((u) => u.unitClass === 'artillery') && allies.some((u) => u.unitClass === 'aerial')
    },
    {
      id: 'abyss_swarm',
      name: '深渊狂潮',
      desc: '我方全员攻 +1！',
      tone: 'eldritch',
      check: (s, allies) => s.san <= 35 && allies.length >= 3
    },
    {
      id: 'divine_harmony',
      name: '天命三清',
      desc: '回合末老家额外 +1 命、理智 +3！',
      tone: 'kunlun',
      check: (s, allies) => s.san >= 75 && allies.length >= 2
    }
  ];

  const BOSS_PHASE2_CONFIG = {
    boss_xiangliu: {
      title: '九首毒潮 · 二阶段觉醒',
      quote: '「断我四首，犹有五毒吞天！山海俱朽！」',
      effectText: '召唤 1 只【相柳毒首】并侵蚀我方 8 点理智！'
    },
    boss_kunpeng: {
      title: '扶摇九万里 · 二阶段觉醒',
      quote: '「北冥怒涛起，鲲化鹏翼遮天蔽日！」',
      effectText: '敌方获得 +2 灵力并对我方全体单位造成 1 点飓风伤害！'
    },
    boss_azathoth_dijiang: {
      title: '原初混沌裂界 · 二阶段觉醒',
      quote: '「无面无目，万象归墟！听那盲痴之笛！」',
      effectText: '召唤 1 只【深渊回响】并侵蚀 10 点理智、敌方全体单位 +1/+0！'
    },
    default: {
      title: '境主狂暴 · 二阶段觉醒',
      quote: '「凡人，休想踏过此界！」',
      effectText: '敌方获得 +1 灵力并强化敌方全体单位 +1/+0！'
    }
  };

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  class CombatEngine {
    constructor(runState, encounter, onEvent = null) {
      this.run = runState;
      this.encounter = encounter;
      this.onEvent = onEvent || (() => {});

      const mainFaction = SHF.FACTIONS[runState.mainFaction];
      const mutators = [...((runState && runState.mutators) || [])];
      const manaSurgeHp = mutators.includes('mana_surge') ? 6 : 0;

      this.state = {
        turn: 0,
        activeSide: 'player', // 'player' | 'enemy'
        phase: 'playing', // 'playing' | 'victory' | 'defeat'
        mainFaction: runState.mainFaction,
        allyFaction: runState.allyFaction,
        relics: [...runState.relics],
        mutators,
        stats: {
          totalDmgDealt: 0,
          unitsKilled: 0,
          frontlinesCaptured: 0,
          cardsPlayed: 0,
          comboStreak: 0,
          maxCombo: 0,
          unitDamage: {}
        },
        bossPhase2Triggered: false,
        firstDeployBlitzPlayer: false,
        firstDeployBlitzEnemy: false,

        // Player state
        playerHp: runState.hp,
        playerMaxHp: runState.maxHp,
        san: runState.san,
        playerKredits: 0,
        playerMaxKredits: 0,
        playerDeck: shuffle(runState.deck.map((c) => ({ ...c, keywords: [...c.keywords] }))),
        playerHand: [],
        playerDiscard: [],
        playerSupport: [],
        playerCounters: [],
        playerMovedFrontlineThisTurn: false,
        playerUsedFreeMoveThisTurn: false,
        playerCastOrderThisTurn: false,
        playerFirstSpellDiscountAvailable: runState.relics.includes('yellow_sign_pendant'),
        altarSkillUsedThisTurn: false,
        activeResonanceIds: [],
        mulliganAvailable: false,
        goldEarnedThisBattle: 0,

        // Enemy state
        enemyName: encounter.name,
        enemyTitle: encounter.title,
        enemyArtId: encounter.artId,
        enemyPassiveName: encounter.passiveName,
        enemyPassiveDesc: encounter.passiveDesc,
        enemyHp: encounter.hqHp + ((runState && runState.ascension) || 0) * 3 + manaSurgeHp,
        enemyMaxHp: encounter.hqHp + ((runState && runState.ascension) || 0) * 3 + manaSurgeHp,
        enemyKredits: 0,
        enemyMaxKredits: Math.max(0, (encounter.startKredits || 1) - 1),
        enemyDeck: shuffle(
          encounter.deck.map((cid, idx) => SHF.createCardInstance(cid, false, 'en_' + idx + '_' + cid))
        ),
        enemyHand: [],
        enemyDiscard: [],
        enemySupport: [],
        enemyEnteredFrontlineOnce: false,

        // Shared Contested Frontline (The soul of KARDS!)
        frontline: [],
        frontlineOwner: 'none', // 'none' | 'player' | 'enemy'

        log: [],
        lastFatalCause: '',
        nextUid: 1,
        mainFactionInfo: mainFaction
      };

      this._initBattle();
    }

    hasRelic(id) {
      return this.state.relics.includes(id);
    }

    hasMutator(id) {
      return this.state.mutators.includes(id);
    }

    _recordPlayerCombo() {
      const st = this.state.stats;
      st.comboStreak += 1;
      if (st.comboStreak > st.maxCombo) {
        st.maxCombo = st.comboStreak;
      }
      if (st.comboStreak >= 2) {
        this.emit('combo', { streak: st.comboStreak });
      }
    }

    _recordPlayerDamage(amount, sourceUnit = null) {
      if (amount <= 0) return;
      const st = this.state.stats;
      st.totalDmgDealt += amount;
      if (sourceUnit && sourceUnit.owner === 'player') {
        const prev = st.unitDamage[sourceUnit.id] ? st.unitDamage[sourceUnit.id].dmg : 0;
        st.unitDamage[sourceUnit.id] = {
          id: sourceUnit.id,
          name: sourceUnit.name,
          rarity: sourceUnit.rarity || 'common',
          artId: sourceUnit.artId,
          faction: sourceUnit.faction,
          dmg: prev + amount
        };
      }
    }

    hasKeyword(unit, kw) {
      return unit && unit.keywords && unit.keywords.includes(kw);
    }

    emit(type, payload = {}) {
      this.onEvent(type, payload, this.state);
    }

    addLog(text, tone = 'info') {
      this.state.log.unshift({ text, tone, turn: this.state.turn });
      if (this.state.log.length > 40) this.state.log.pop();
    }

    emitTrigger(title, detail = '', tone = 'gold') {
      this.emit('trigger', { title, detail, tone });
    }

    _initBattle() {
      const s = this.state;
      const manaSpring = (this.run && this.run.talents && this.run.talents.mana_spring) || 0;

      // Starting relic & talent bonuses
      if (this.hasRelic('shanhai_scroll')) {
        s.playerMaxKredits = 1; // becomes 2 on turn 1
      }
      if (manaSpring >= 3) {
        s.playerMaxKredits += 1;
      }

      // Carcosa main passive: start with Hidden Veil countermeasure
      if (s.mainFaction === 'carcosa') {
        const veil = SHF.createCardInstance('cc_counter_veil', false, 'passive_veil');
        s.playerCounters.push(veil);
        this.addLog('【双月剧幕】开局自动布设诡契：黄衣迷障。', 'carcosa');
      }

      // Enemy passive opening summons
      const hook = this.encounter.passiveHook;
      if (hook && (hook.type === 'startSummon' || hook.type === 'startSummonAndSan' || hook.type === 'startAndIntervalSummon' || hook.type === 'finalBossChaos')) {
        this._summonToken('enemy', hook.cardId, 'support');
      }

      // Initial hands (4 for player [+1 at mana_spring Lv2, +1 at eldritch_tide], 4 for enemy)
      const playerInitDraw =
        4 + (manaSpring >= 2 ? 1 : 0) + (this.hasMutator('eldritch_tide') ? 1 : 0);
      for (let i = 0; i < playerInitDraw; i++) this.drawCard('player', false);
      for (let i = 0; i < 4; i++) this.drawCard('enemy', false);
      if (this.hasMutator('eldritch_tide')) {
        this.addLog('【疯魔低语】首回合额外抽取 1 张起始手牌！', 'eldritch');
      }

      // Start player turn 1
      this.startTurn('player');

      if (manaSpring >= 1) {
        s.playerKredits += 1;
        this.addLog('【灵枢初启】首回合额外 +1 当前灵力！', 'kunlun');
      }

      // Jade compass bonus after turn 1 kredit fill
      if (this.hasRelic('jade_compass')) {
        s.playerKredits += 1;
        this.modifySan(5, false);
        this.addLog('【昆仑玉璋】首回合额外 +1 灵力，理智 +5。', 'kunlun');
      }

      s.mulliganAvailable = true;
    }

    _createUnitFromCard(card, owner, zone = 'support') {
      const uid = 'u_' + (this.state.nextUid++);
      const unit = {
        uid,
        id: card.id,
        name: card.name,
        faction: card.faction,
        unitClass: card.unitClass,
        rarity: card.rarity || 'common',
        star: card.star || 1,
        cost: card.cost,
        opCost: card.opCost,
        atk: card.atk,
        baseAtk: card.atk,
        hp: card.hp,
        maxHp: card.hp,
        armor: card.armor || 0,
        keywords: [...(card.keywords || [])],
        artId: card.artId,
        desc: card.desc,
        upgraded: !!card.upgraded,
        owner,
        zone,
        summoningSick: !card.keywords.includes('blitz'),
        movedThisTurn: false,
        attacksThisTurn: 0,
        pinned: false,
        tempAtkBonus: 0,
        tempOpDiscount: 0,
        tempBlitz: false,
        onDeploy: card.onDeploy ? { ...card.onDeploy } : null,
        onAttack: card.onAttack ? { ...card.onAttack } : null,
        onKill: card.onKill ? { ...card.onKill } : null,
        onDeath: card.onDeath ? { ...card.onDeath } : null,
        onTurnEnd: card.onTurnEnd ? { ...card.onTurnEnd } : null,
        onAllyOrder: card.onAllyOrder ? { ...card.onAllyOrder } : null,
        frontlineBonus: card.frontlineBonus ? { ...card.frontlineBonus } : null,
        eldritchAuraAtk: card.eldritchAuraAtk || 0
      };
      if (this.hasMutator('iron_fortress') && this.hasKeyword(unit, 'guard')) {
        unit.hp += 2;
        unit.maxHp += 2;
        unit.armor += 1;
      }
      return unit;
    }

    _summonToken(owner, cardId, zone = 'support') {
      const lane = owner === 'player' ? this.state.playerSupport : this.state.enemySupport;
      if (zone === 'support' && lane.length >= MAX_SUPPORT) return null;
      const card = SHF.createCardInstance(cardId);
      const unit = this._createUnitFromCard(card, owner, 'support');
      if (owner === 'player' && this.hasRelic('yu_bronze_ding') && this.hasKeyword(unit, 'guard')) {
        unit.hp += 2;
        unit.maxHp += 2;
        unit.armor += 1;
      }
      lane.push(unit);
      this.emit('summon', { unit });
      return unit;
    }

    getAllUnits(owner = null) {
      const all = [
        ...this.state.playerSupport,
        ...this.state.frontline,
        ...this.state.enemySupport
      ];
      return owner ? all.filter((u) => u.owner === owner) : all;
    }

    findUnit(uid) {
      return this.getAllUnits().find((u) => u.uid === uid) || null;
    }

    getEffectiveDeployCost(card, owner = 'player') {
      let c = card.cost;
      if (owner === 'player') {
        if (card.discountIfFrontline && this.state.frontlineOwner === 'player') {
          c -= card.discountIfFrontline;
        }
        if (card.discountIfEldritch && this.state.san <= 40) {
          c -= card.discountIfEldritch;
        }
        if (
          this.state.playerFirstSpellDiscountAvailable &&
          (card.unitClass === 'order' || card.unitClass === 'countermeasure')
        ) {
          c -= 1;
        }
        if (
          this.hasRelic('azathoth_flute') &&
          card.unitClass !== 'order' &&
          card.unitClass !== 'countermeasure' &&
          card.cost >= 4
        ) {
          c -= 1;
        }
      }
      return Math.max(0, c);
    }

    getEffectiveOpCost(unit, actionType = 'attack') {
      let op = unit.opCost - (unit.tempOpDiscount || 0);
      if (unit.owner === 'player') {
        if (this.state.mainFaction === 'rlyeh' && this.state.san <= 30 && unit.faction === 'rlyeh') {
          op -= 1;
        }
        if (actionType === 'move' && this.hasRelic('silver_key') && !this.state.playerUsedFreeMoveThisTurn) {
          return 0;
        }
      }
      return Math.max(0, op);
    }

    getEffectiveAtk(unit) {
      let a = unit.atk + (unit.tempAtkBonus || 0);
      if (unit.frontlineBonus && unit.zone === 'frontline') {
        a += unit.frontlineBonus.atk || 0;
      }
      if (unit.eldritchAuraAtk && this.state.san <= 40) {
        a += unit.eldritchAuraAtk;
      }
      if (unit.zone === 'frontline' && this.hasMutator('frontline_fury')) {
        a += 2;
      }
      if (unit.owner === 'player') {
        if (unit.zone === 'frontline' && this.hasRelic('xingtian_drum')) a += 1;
        if ((unit.unitClass === 'artillery' || unit.unitClass === 'aerial') && this.hasRelic('houyi_bowstring')) {
          a += 1;
        }
        const activeIds = new Set(this.getActiveResonances().map((r) => r.id));
        if (unit.zone === 'frontline' && activeIds.has('frontline_wall')) a += 1;
        if ((unit.unitClass === 'artillery' || unit.unitClass === 'aerial') && activeIds.has('air_artillery')) {
          a += 1;
        }
        if (activeIds.has('abyss_swarm')) a += 1;
      } else {
        if (
          unit.zone === 'frontline' &&
          this.encounter.passiveHook &&
          this.encounter.passiveHook.type === 'frontlineAtkAndSummon'
        ) {
          a += 1;
        }
      }
      return Math.max(0, a);
    }

    modifySan(delta, fromCardOrPassive = true) {
      const s = this.state;
      const prev = s.san;
      s.san = Math.max(0, Math.min(100, s.san + delta));
      const actual = s.san - prev;
      if (actual !== 0) {
        this.emit('sanChange', { delta: actual, san: s.san });
      }
      if (delta < 0 && fromCardOrPassive && this.hasRelic('rlyeh_obsidian')) {
        this._damageHQ('enemy', 1, '拉莱耶黑曜印');
      }
      if (prev > 24 && s.san <= 24) {
        this.addLog('理智跌破临界！已进入【狂启】状态，旧日之力躁动觉醒！', 'eldritch');
        this.emit('madnessAwaken', { san: s.san });
      }
      this._syncResonances(true);
    }

    /** Compute currently active player battlefield resonance combos. */
    getActiveResonances() {
      const s = this.state;
      const allies = this.getAllUnits('player');
      return BATTLE_RESONANCES
        .filter((r) => r.check(s, allies))
        .map(({ id, name, desc, tone }) => ({ id, name, desc, tone }));
    }

    _syncResonances(emitNew = true) {
      const s = this.state;
      const active = this.getActiveResonances();
      const prevSet = new Set(s.activeResonanceIds || []);
      if (emitNew && s.phase === 'playing' && s.turn > 0) {
        active.forEach((r) => {
          if (!prevSet.has(r.id)) {
            this.addLog(`✦ 战阵共鸣激活：【${r.name}】${r.desc}`, r.tone);
            this.emitTrigger(`✦ 战阵共鸣激活：${r.name}`, r.desc, r.tone);
          }
        });
      }
      s.activeResonanceIds = active.map((r) => r.id);
    }

    drawCard(side, triggerEvent = true) {
      const s = this.state;
      const deck = side === 'player' ? s.playerDeck : s.enemyDeck;
      const hand = side === 'player' ? s.playerHand : s.enemyHand;
      const discard = side === 'player' ? s.playerDiscard : s.enemyDiscard;

      if (deck.length === 0) {
        if (discard.length === 0) return null;
        // Reshuffle discard pile back into deck (classic roguelike deckbuilder!)
        const reshuffled = shuffle(discard);
        discard.length = 0;
        deck.push(...reshuffled);
        if (side === 'player') {
          this.addLog('牌库已耗尽，弃牌堆已重洗入牌库。', 'info');
        }
      }

      const card = deck.pop();
      if (!card) return null;

      if (hand.length >= MAX_HAND) {
        discard.push(card);
        if (side === 'player') {
          this.addLog(`手牌已满，【${card.name}】进入弃牌堆。`, 'warn');
        }
        return null;
      }

      hand.push(card);
      if (triggerEvent) this.emit('draw', { side, card });
      return card;
    }

    startTurn(side) {
      const s = this.state;
      if (s.phase !== 'playing') return;

      s.activeSide = side;
      if (side === 'player') {
        s.turn += 1;
        s.stats.comboStreak = 0;
        s.playerMaxKredits = Math.min(MAX_KREDITS, s.playerMaxKredits + 1);
        if (s.turn === 1 && this.hasMutator('mana_surge')) {
          s.playerMaxKredits = Math.min(MAX_KREDITS, s.playerMaxKredits + 1);
          this.addLog('【灵力沸腾】每回合最大灵力与当前灵力额外 +1！', 'gold');
        }
        s.playerKredits = s.playerMaxKredits;
        s.playerMovedFrontlineThisTurn = false;
        s.playerUsedFreeMoveThisTurn = false;
        s.playerCastOrderThisTurn = false;
        s.altarSkillUsedThisTurn = false;

        // R'lyeh Awakening bonus kredit
        if (s.mainFaction === 'rlyeh' && s.san <= 30) {
          s.playerKredits += 1;
          this.addLog('【旧日低语】狂启状态下额外获得 +1 点灵力，深渊单位驭行费 -1！', 'eldritch');
        }

        // Elder Sign Charm heal at low SAN
        if (this.hasRelic('elder_sign_charm') && s.san < 25 && s.playerHp < s.playerMaxHp) {
          s.playerHp = Math.min(s.playerMaxHp, s.playerHp + 1);
          this.addLog('【旧印星芒符】抵御疯狂并回复 1 点祭坛生命。', 'kunlun');
        }

        // Refresh player units
        this.getAllUnits('player').forEach((u) => {
          u.summoningSick = false;
          u.movedThisTurn = false;
          u.attacksThisTurn = 0;
          u.tempAtkBonus = 0;
          u.tempOpDiscount = 0;
          u.tempBlitz = false;
        });

        // Draw 1 (or 2 with Necronomicon)
        this.drawCard('player');
        if (this.hasRelic('necronomicon_page')) {
          this.drawCard('player');
          this.modifySan(-4, true);
          this.addLog('【死灵之书残页】额外抽 1 张牌，理智 -4。', 'eldritch');
        }

        this.addLog(`━━ 第 ${s.turn} 回合 · 你的行动（灵力 ${s.playerKredits}/${s.playerMaxKredits}）━━`, 'turn');
        this.emit('turnStart', { side: 'player', turn: s.turn });
      } else {
        s.enemyMaxKredits = Math.min(MAX_KREDITS, s.enemyMaxKredits + 1);
        s.enemyKredits = s.enemyMaxKredits;

        this.getAllUnits('enemy').forEach((u) => {
          u.summoningSick = false;
          u.movedThisTurn = false;
          u.attacksThisTurn = 0;
          u.tempAtkBonus = 0;
          u.tempOpDiscount = 0;
          u.tempBlitz = false;
        });

        this.drawCard('enemy');

        // Trigger Enemy Commander Passives on Enemy Turn Start
        this._triggerEnemyStartPassives();

        this.addLog(`── 第 ${s.turn} 回合 · 敌军【${s.enemyName}】行动（灵力 ${s.enemyKredits}）──`, 'enemy');
        this.emit('turnStart', { side: 'enemy', turn: s.turn });
      }
    }

    _triggerEnemyStartPassives() {
      const s = this.state;
      const hook = this.encounter.passiveHook;
      if (!hook) return;

      if (hook.type === 'turnSummon' && s.turn === hook.turn) {
        const u = this._summonToken('enemy', hook.cardId);
        if (u) {
          this.addLog(`【${s.enemyPassiveName}】召唤了 ${u.name}！`, 'enemy');
          this.emitTrigger(`敌方天赋 · ${s.enemyPassiveName}`, `在敌方后阵召唤了【${u.name}】`, 'enemy');
        }
      } else if (
        (hook.type === 'everyNTurnsSummon' || hook.type === 'frontlineAtkAndSummon' || hook.type === 'startAndIntervalSummon') &&
        s.turn % hook.interval === 0
      ) {
        const u = this._summonToken('enemy', hook.cardId);
        if (u) {
          this.addLog(`【${s.enemyPassiveName}】在敌方后阵召唤了 ${u.name}！`, 'enemy');
          this.emitTrigger(`敌方天赋 · ${s.enemyPassiveName}`, `召唤【${u.name}】支援后阵`, 'enemy');
        }
      } else if (hook.type === 'finalBossChaos' && s.turn % hook.interval === 0) {
        const u = this._summonToken('enemy', hook.cardId);
        this.modifySan(-hook.sanLoss, false);
        this.addLog(`【${s.enemyPassiveName}】魔笛震荡，理智 -${hook.sanLoss}${u ? `，并召唤了 ${u.name}` : ''}！`, 'eldritch');
        this.emitTrigger(`终极境主 · ${s.enemyPassiveName}`, `理智 -${hook.sanLoss}${u ? `，召唤【${u.name}】` : ''}`, 'eldritch');
      } else if ((hook.type === 'everyNTurnsSan' || hook.type === 'startSummonAndSan') && s.turn % hook.interval === 0) {
        this.modifySan(-hook.amount, false);
        this.addLog(`【${s.enemyPassiveName}】精神污染侵袭，理智 -${hook.amount}！`, 'eldritch');
        this.emitTrigger(`敌方天赋 · ${s.enemyPassiveName}`, `精神污染！你的理智 -${hook.amount}`, 'eldritch');
      }
    }

    endTurn(side) {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== side) return;

      if (side === 'player') {
        s.mulliganAvailable = false;
        // End-of-turn unit effects
        this.getAllUnits('player').forEach((u) => {
          if (u.onTurnEnd) {
            if (u.onTurnEnd.type === 'restoreSanAndHQ') {
              this.modifySan(u.onTurnEnd.san, false);
              this._healHQ('player', u.onTurnEnd.hq);
              this.addLog(`【${u.name}】回复 ${u.onTurnEnd.san} 理智与 ${u.onTurnEnd.hq} 祭坛生命。`, 'kunlun');
            } else if (u.onTurnEnd.type === 'selfHeal') {
              const healed = Math.min(u.maxHp - u.hp, u.onTurnEnd.amount);
              if (healed > 0) {
                u.hp += healed;
                this.addLog(`【${u.name}】再生回复 ${healed} 点生命。`, 'eldritch');
              }
            } else if (u.onTurnEnd.type === 'hitHQ') {
              this._damageHQ('enemy', u.onTurnEnd.dmg, u.name, u);
            } else if (u.onTurnEnd.type === 'panguTurnEnd' && this.state.san >= 60) {
              const summoned = this._summonToken('player', 'kl_luwu', 'support');
              if (summoned) {
                this.addLog(`【${u.name}】天命清明，唤出【${summoned.name}】镇守后阵！`, 'kunlun');
                this.emit('mythicTrigger', { unit: u, summoned, type: 'panguTurnEnd' });
                this.emitTrigger(`神话共鸣 · ${u.name}`, `理智≥60：自动唤出【${summoned.name}】护阵`, 'kunlun');
              }
            }
          }
          // Unpin player units after they spent their turn pinned
          u.pinned = false;
        });

        // Kunlun main passive
        if (s.mainFaction === 'kunlun' && s.san >= 60) {
          this._healHQ('player', 1);
          const allies = this.getAllUnits('player');
          if (allies.length > 0) {
            const pick = allies[Math.floor(Math.random() * allies.length)];
            pick.hp += 1;
            pick.maxHp += 1;
            this.addLog(`【天命青铜印】回复 1 祭坛生命，${pick.name} 获得 +0/+1。`, 'kunlun');
            this.emitTrigger('天命青铜印触发', `理智清明！祭坛 +1命，${pick.name} +0/+1`, 'kunlun');
          } else {
            this.addLog('【天命青铜印】回复 1 祭坛生命。', 'kunlun');
            this.emitTrigger('天命青铜印触发', '理智清明！祭坛回复 1 点生命', 'kunlun');
          }
        }

        // 0 SAN mental collapse feedback
        if (s.san === 0 && !this.hasRelic('elder_sign_charm')) {
          this._damageHQ('player', 2, '理智崩毁反噬');
          this.emitTrigger('⚠ 理智归零反噬', '识海崩溃，己方祭坛受到 2 点伤害！', 'danger');
        }

        // Divine Harmony Battlefield Resonance (end-of-turn)
        if (this.getActiveResonances().some((r) => r.id === 'divine_harmony')) {
          this._healHQ('player', 1);
          this.modifySan(3, false);
          this.addLog('【天命三清】战阵清明共鸣：祭坛额外 +1 命，理智 +3！', 'kunlun');
          this.emitTrigger('战阵共鸣 · 天命三清', '回合末老家额外 +1 命、理智 +3！', 'kunlun');
        }

        this._checkWinLoss();
        if (s.phase === 'playing') {
          this.startTurn('enemy');
        }
      } else {
        // Enemy end of turn hooks
        this.getAllUnits('enemy').forEach((u) => {
          if (u.onTurnEnd) {
            if (u.onTurnEnd.type === 'drainPlayerSan') {
              this.modifySan(-u.onTurnEnd.amount, false);
              this.addLog(`【${u.name}】诡音回荡，你的理智 -${u.onTurnEnd.amount}！`, 'eldritch');
            } else if (u.onTurnEnd.type === 'selfHeal') {
              u.hp = Math.min(u.maxHp, u.hp + u.onTurnEnd.amount);
            } else if (u.onTurnEnd.type === 'hitHQ') {
              this._damageHQ('player', u.onTurnEnd.dmg, u.name);
            }
          }
          u.pinned = false;
        });

        this._checkWinLoss();
        if (s.phase === 'playing') {
          this.startTurn('player');
        }
      }
    }

    // ==================== VALIDATION HELPERS ====================
    canPlayCard(side, handIndex) {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== side) return false;
      const hand = side === 'player' ? s.playerHand : s.enemyHand;
      const card = hand[handIndex];
      if (!card) return false;
      const kredits = side === 'player' ? s.playerKredits : s.enemyKredits;
      const cost = this.getEffectiveDeployCost(card, side);
      if (kredits < cost) return false;

      if (card.unitClass === 'countermeasure') {
        if (side !== 'player') return false;
        return s.playerCounters.length < MAX_COUNTERS;
      }
      if (card.unitClass === 'order') {
        const targets = this.getValidOrderTargets(side, card);
        return card.targetType === 'none' || targets.length > 0;
      }
      // Unit deployment requires free slot in owner's Support Line
      const lane = side === 'player' ? s.playerSupport : s.enemySupport;
      return lane.length < MAX_SUPPORT;
    }

    getValidOrderTargets(side, card) {
      if (card.unitClass !== 'order') return [];
      const opp = side === 'player' ? 'enemy' : 'player';
      if (card.targetType === 'none') return [{ type: 'global' }];
      if (card.targetType === 'allyUnit') {
        return this.getAllUnits(side).map((u) => ({ type: 'unit', uid: u.uid }));
      }
      if (card.targetType === 'enemyUnit') {
        return this.getAllUnits(opp).map((u) => ({ type: 'unit', uid: u.uid }));
      }
      if (card.targetType === 'enemyAny') {
        return [
          ...this.getAllUnits(opp).map((u) => ({ type: 'unit', uid: u.uid })),
          { type: 'hq', side: opp }
        ];
      }
      return [];
    }

    canUnitMove(unit) {
      const s = this.state;
      if (!unit || s.phase !== 'playing' || unit.owner !== s.activeSide) return false;
      if (unit.zone !== 'support') return false;
      if (unit.pinned) return false;
      if (unit.summoningSick && !unit.tempBlitz) return false;
      if (unit.movedThisTurn) return false;
      if (unit.unitClass !== 'titan' && unit.attacksThisTurn > 0) return false;
      if (s.frontlineOwner !== 'none' && s.frontlineOwner !== unit.owner) return false;
      if (s.frontline.length >= MAX_FRONTLINE) return false;
      const kredits = unit.owner === 'player' ? s.playerKredits : s.enemyKredits;
      return kredits >= this.getEffectiveOpCost(unit, 'move');
    }

    canUnitAttack(unit) {
      const s = this.state;
      if (!unit || s.phase !== 'playing' || unit.owner !== s.activeSide) return false;
      if (unit.pinned) return false;
      if (unit.summoningSick && !unit.tempBlitz) return false;
      if (this.getEffectiveAtk(unit) <= 0) return false;
      const maxAttacks = this.hasKeyword(unit, 'fury') ? 2 : 1;
      if (unit.attacksThisTurn >= maxAttacks) return false;
      if (unit.unitClass !== 'titan' && unit.movedThisTurn) return false;
      const kredits = unit.owner === 'player' ? s.playerKredits : s.enemyKredits;
      if (kredits < this.getEffectiveOpCost(unit, 'attack')) return false;
      return this.getValidAttackTargets(unit).length > 0;
    }

    getValidAttackTargets(unit) {
      const s = this.state;
      const opp = unit.owner === 'player' ? 'enemy' : 'player';
      const oppFront = s.frontlineOwner === opp ? s.frontline : [];
      const oppSupp = opp === 'enemy' ? s.enemySupport : s.playerSupport;

      const targets = [];
      const isRangedOrAir = unit.unitClass === 'artillery' || unit.unitClass === 'aerial';

      if (isRangedOrAir) {
        // Can strike Frontline units (respecting Guard in Frontline)
        if (oppFront.length > 0) {
          const frontGuards = oppFront.filter((u) => this.hasKeyword(u, 'guard'));
          const frontPool = frontGuards.length > 0 ? frontGuards : oppFront;
          frontPool.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
        }
        // Can strike Support Line & HQ (respecting Guard in Support Line)
        const suppGuards = oppSupp.filter((u) => this.hasKeyword(u, 'guard'));
        if (suppGuards.length > 0) {
          suppGuards.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
        } else {
          oppSupp.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
          targets.push({ type: 'hq', side: opp });
        }
      } else {
        // Ground unit (beast / titan): MUST strike adjacent line!
        if (unit.zone === 'support') {
          // Only adjacent to Frontline!
          if (oppFront.length > 0) {
            const frontGuards = oppFront.filter((u) => this.hasKeyword(u, 'guard'));
            const frontPool = frontGuards.length > 0 ? frontGuards : oppFront;
            frontPool.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
          }
        } else if (unit.zone === 'frontline') {
          // Adjacent to Enemy Support Line & Enemy HQ!
          const suppGuards = oppSupp.filter((u) => this.hasKeyword(u, 'guard'));
          if (suppGuards.length > 0) {
            suppGuards.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
          } else {
            oppSupp.forEach((u) => targets.push({ type: 'unit', uid: u.uid }));
            targets.push({ type: 'hq', side: opp });
          }
        }
      }

      return targets;
    }

    previewCombat(attacker, target) {
      const atkDmg = this.getEffectiveAtk(attacker);
      if (target.type === 'hq') {
        return { deal: atkDmg, take: 0, noRetaliation: true, ambushFirst: false };
      }
      const def = this.findUnit(target.uid);
      if (!def) return { deal: 0, take: 0, noRetaliation: true, ambushFirst: false };

      const defAtk = this.getEffectiveAtk(def);
      const canRetaliate =
        !(attacker.unitClass === 'artillery' && def.unitClass !== 'artillery') &&
        !(
          attacker.unitClass === 'aerial' &&
          def.unitClass !== 'aerial' &&
          def.unitClass !== 'artillery' &&
          !this.hasKeyword(def, 'ambush')
        );

      const deal = Math.max(0, atkDmg - (def.armor || 0));
      const take = canRetaliate ? Math.max(0, defAtk - (attacker.armor || 0)) : 0;
      const ambushFirst = canRetaliate && this.hasKeyword(def, 'ambush');
      return {
        deal,
        take,
        noRetaliation: !canRetaliate,
        ambushFirst,
        killsTarget: ambushFirst && take >= attacker.hp ? false : deal >= def.hp,
        attackerDies: take >= attacker.hp
      };
    }

    // ==================== PLAYER & ENEMY ACTIONS ====================
    playCard(side, handIndex, target = null) {
      const s = this.state;
      if (!this.canPlayCard(side, handIndex)) return false;

      const hand = side === 'player' ? s.playerHand : s.enemyHand;
      const discard = side === 'player' ? s.playerDiscard : s.enemyDiscard;
      const card = hand[handIndex];
      const cost = this.getEffectiveDeployCost(card, side);

      if (side === 'player') {
        s.mulliganAvailable = false;
        s.playerKredits -= cost;
        if (
          s.playerFirstSpellDiscountAvailable &&
          (card.unitClass === 'order' || card.unitClass === 'countermeasure')
        ) {
          s.playerFirstSpellDiscountAvailable = false;
        }
        if (
          this.hasRelic('azathoth_flute') &&
          card.unitClass !== 'order' &&
          card.unitClass !== 'countermeasure' &&
          card.cost >= 4
        ) {
          this.modifySan(-5, true);
        }
      } else {
        s.enemyKredits -= cost;
      }

      hand.splice(handIndex, 1);
      if (side === 'player') {
        s.stats.cardsPlayed += 1;
        this._recordPlayerCombo();
      }

      if (card.unitClass === 'countermeasure') {
        s.playerCounters.push(card);
        this.addLog(`布设隐藏诡契：【${card.name}】（触发条件待命）。`, 'carcosa');
        this.emit('playCounter', { card });
        return true;
      }

      if (card.unitClass === 'order') {
        discard.push(card);
        this._resolveOrder(side, card, target);
        if (side === 'player') {
          if (s.mainFaction === 'carcosa' && !s.playerCastOrderThisTurn) {
            s.playerCastOrderThisTurn = true;
            this.drawCard('player');
            this.addLog('【双月剧幕】本回合首次施放敕令，额外抽 1 张牌！', 'carcosa');
          }
          this.getAllUnits('player').forEach((u) => {
            if (u.onAllyOrder) {
              u.atk += u.onAllyOrder.atk;
              u.hp += u.onAllyOrder.hp;
              u.maxHp += u.onAllyOrder.hp;
              this.addLog(`【${u.name}】聆听敕令获得 +${u.onAllyOrder.atk}/+${u.onAllyOrder.hp}！`, 'carcosa');
            }
          });
        }
        this._processDeaths();
        this._syncResonances(true);
        this._checkWinLoss();
        return true;
      }

      // Unit Deployment onto Support Line
      const lane = side === 'player' ? s.playerSupport : s.enemySupport;
      const unit = this._createUnitFromCard(card, side, 'support');
      if (side === 'player' && this.hasRelic('yu_bronze_ding') && this.hasKeyword(unit, 'guard')) {
        unit.hp += 2;
        unit.maxHp += 2;
        unit.armor += 1;
      }
      if (s.turn === 1 && this.hasMutator('quick_blitz')) {
        if (side === 'player' && !s.firstDeployBlitzPlayer) {
          s.firstDeployBlitzPlayer = true;
          unit.summoningSick = false;
          unit.tempBlitz = true;
          this.addLog(`【疾风突袭】${unit.name} 获得首回合【迅袭】！`, 'kunlun');
        } else if (side === 'enemy' && !s.firstDeployBlitzEnemy) {
          s.firstDeployBlitzEnemy = true;
          unit.summoningSick = false;
          unit.tempBlitz = true;
          this.addLog(`【疾风突袭】敌方 ${unit.name} 获得首回合【迅袭】！`, 'enemy');
        }
      }
      lane.push(unit);
      this.addLog(
        `${side === 'player' ? '部署' : '敌方部署'}【${unit.name}】(${unit.atk}/${unit.hp}) 至后阵。`,
        side === 'player' ? 'info' : 'enemy'
      );
      this.emit('deploy', { side, unit });
      if (card.rarity === 'legendary' || card.rarity === 'mythic') {
        this.emit('grandEntrance', { side, unit, card });
      }

      // Boss Kunpeng passive: enemy aerials drain SAN
      if (side === 'enemy' && this.encounter.id === 'boss_kunpeng' && unit.unitClass === 'aerial') {
        this.modifySan(-4, false);
        this.addLog(`【垂天冥翼】${unit.name} 展翼遮天，你的理智 -4！`, 'eldritch');
      }

      // Trigger onDeploy abilities
      this._resolveOnDeploy(unit);

      // Trigger Player Countermeasures on enemy deploy
      if (side === 'enemy') {
        this._checkCountermeasures('onEnemyDeploy', { unit });
      }

      this._processDeaths();
      this._syncResonances(true);
      this._checkWinLoss();
      return true;
    }

    _resolveOnDeploy(unit) {
      const eff = unit.onDeploy;
      if (!eff) return;
      const side = unit.owner;
      const opp = side === 'player' ? 'enemy' : 'player';
      const isDivine = this.state.san >= 60;
      const isEldritch = this.state.san <= 40;

      if (eff.type === 'divineBuff' && side === 'player' && isDivine) {
        unit.hp += eff.hp;
        unit.maxHp += eff.hp;
        unit.armor += eff.armor;
        this.addLog(`【天命】${unit.name} 获得 +0/+${eff.hp} 与甲胄 ${eff.armor}！`, 'kunlun');
        this.emitTrigger(`天命触发 · ${unit.name}`, `理智≥60：获得 +0/+${eff.hp} 与甲胄 ${eff.armor}`, 'kunlun');
      } else if (eff.type === 'aoeEnemyFrontline') {
        const dmg = side === 'player' && isDivine ? eff.divineDmg : eff.dmg;
        const oppFront = this.state.frontlineOwner === opp ? this.state.frontline : [];
        oppFront.forEach((t) => this._damageUnit(t, dmg, unit.name, unit));
        if (oppFront.length > 0) {
          this.addLog(`【${unit.name}】雷击轰鸣，对所有敌方前线造成 ${dmg} 点伤害！`, 'kunlun');
          this.emitTrigger(`入场技 · ${unit.name}`, `天雷轰击敌方全体前线 -${dmg}`, 'kunlun');
        }
      } else if (eff.type === 'kunlunMiracle' && side === 'player') {
        this._healHQ('player', eff.hq);
        this.modifySan(eff.san, false);
        this.getAllUnits('player').forEach((u) => {
          u.atk += eff.atk;
          u.hp += eff.hp;
          u.maxHp += eff.hp;
        });
        this.addLog(`【西王母神谕】回复 ${eff.hq} 生命与 ${eff.san} 理智，全军 +1/+1！`, 'kunlun');
        this.emitTrigger('神谕降临 · 西王母', `回血 +${eff.hq}、理智 +${eff.san}，全军 +1/+1`, 'kunlun');
      } else if (eff.type === 'devourStrike') {
        const oppUnits = this.getAllUnits(opp);
        if (oppUnits.length > 0) {
          const t = oppUnits[Math.floor(Math.random() * oppUnits.length)];
          this._damageUnit(t, eff.dmg, unit.name, unit);
          this.addLog(`【${unit.name}】张开饕餮巨口吞噬 ${t.name}，造成 ${eff.dmg} 点伤害！`, 'dahuang');
          this.emitTrigger(`吞噬入场 · ${unit.name}`, `撕咬 ${t.name} 造成 ${eff.dmg} 伤害`, 'dahuang');
          if (t.hp <= 0) {
            unit.atk += eff.buffAtk;
            unit.hp += eff.buffHp;
            unit.maxHp += eff.buffHp;
            this.addLog(`【${unit.name}】吞噬成功，获得 +${eff.buffAtk}/+${eff.buffHp}！`, 'dahuang');
          }
        }
      } else if (eff.type === 'sanLossAndEldritchBuff') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        if (isEldritch) {
          unit.atk += eff.atk;
          unit.hp += eff.hp;
          unit.maxHp += eff.hp;
          this.addLog(`【晦蚀】${unit.name} 受深渊滋养获得 +${eff.atk}/+${eff.hp}！`, 'eldritch');
          this.emitTrigger(`晦蚀异化 · ${unit.name}`, `理智≤40：获得 +${eff.atk}/+${eff.hp}`, 'eldritch');
        }
      } else if (eff.type === 'starspawnArrival') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        this.getAllUnits(opp).forEach((t) => {
          this._damageUnit(t, eff.dmg, unit.name, unit);
          t.pinned = true;
        });
        this.addLog(`【星之眷族】旧日降临！敌方全军受到 ${eff.dmg} 点伤害并被【压制】！`, 'eldritch');
        this.emitTrigger('旧日降临 · 星之眷族', `敌方全军 -${eff.dmg} 并被【压制】！`, 'eldritch');
      } else if (eff.type === 'sanLossAndDraw') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        for (let i = 0; i < eff.draw; i++) this.drawCard(side);
      } else if (eff.type === 'dagonCall') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        this._summonToken(side, 'rl_deep_one');
        if (isEldritch) {
          this.getAllUnits(side).forEach((u) => {
            u.atk += 1;
            u.hp += 1;
            u.maxHp += 1;
          });
          this.addLog('【晦蚀】海父号令深渊，己方全军 +1/+1！', 'eldritch');
        }
      } else if (eff.type === 'draw') {
        for (let i = 0; i < eff.count; i++) this.drawCard(side);
      } else if (eff.type === 'sanLoss') {
        if (side === 'player') this.modifySan(-eff.amount, true);
      } else if (eff.type === 'nyarlaArrival') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        this.getAllUnits(opp).forEach((t) => (t.pinned = true));
        if (isEldritch) {
          unit.atk += eff.atk;
          unit.hp += eff.hp;
          unit.maxHp += eff.hp;
        }
        this.addLog(`【伏行混沌】千面幻影压制了所有敌方单位！`, 'carcosa');
      } else if (eff.type === 'hasturArrival') {
        if (side === 'player') {
          this.modifySan(-eff.sanLoss, true);
          if (this.state.playerCounters.length < MAX_COUNTERS) {
            this.state.playerCounters.push(SHF.createCardInstance('cc_counter_veil'));
            this.addLog('【黄衣之王】降临并布设了【黄衣迷障】！', 'carcosa');
          }
        }
      } else if (eff.type === 'panguArrival') {
        if (side === 'player') {
          this._healHQ('player', eff.hq);
          this.modifySan(eff.san, false);
        }
        this.getAllUnits(opp).forEach((t) => this._damageUnit(t, eff.dmg, unit.name, unit));
        this.getAllUnits(side).forEach((u) => {
          if (u.uid !== unit.uid) {
            u.atk += eff.buffAtk;
            u.hp += eff.buffHp;
            u.maxHp += eff.buffHp;
          }
        });
        this.addLog(`【盘古·开天不周尊】太初降临！回血 +${eff.hq}、理智 +${eff.san}，敌方全军 -${eff.dmg}，其他友军 +${eff.buffAtk}/+${eff.buffHp}！`, 'kunlun');
        this.emitTrigger('至高神话 · 盘古开天', `老家 +${eff.hq}、理智 +${eff.san}，敌军 -${eff.dmg}，友军 +${eff.buffAtk}/+${eff.buffHp}`, 'kunlun');
      } else if (eff.type === 'cthulhuArrival') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        this.getAllUnits(opp).forEach((t) => {
          this._damageUnit(t, eff.dmg, unit.name, unit);
          t.pinned = true;
        });
        for (let i = 0; i < 2; i++) {
          this._summonToken(side, 'tok_tentacle', 'support');
        }
        this.addLog(`【克苏鲁·拉莱耶苏醒】梦魇降临！敌方全军 -${eff.dmg} 并被【压制】，唤出 2 只深渊触须！`, 'eldritch');
        this.emitTrigger('至高神话 · 拉莱耶苏醒', `敌方全军 -${eff.dmg} 并被压制，召唤 2 只深渊触须`, 'eldritch');
      }
    }

    _resolveOrder(side, card, target) {
      const eff = card.orderEffect;
      if (!eff) return;
      const opp = side === 'player' ? 'enemy' : 'player';
      const isDivine = this.state.san >= 60;
      const isEldritch = this.state.san <= 40;

      this.emit('orderCast', { side, card, target });

      if (eff.type === 'damage') {
        const dmg = side === 'player' && isDivine && eff.divineAmount ? eff.divineAmount : eff.amount;
        if (target && target.type === 'hq') {
          this._damageHQ(target.side, dmg, card.name);
        } else if (target && target.type === 'unit') {
          const u = this.findUnit(target.uid);
          if (u) this._damageUnit(u, dmg, card.name);
        }
      } else if (eff.type === 'buffAndMend') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          u.atk += eff.atk;
          u.hp += eff.hp;
          u.maxHp += eff.hp;
        }
        if (side === 'player') {
          this.modifySan(eff.san, false);
          this._healHQ('player', eff.hq);
        }
        this.addLog(`施放【${card.name}】强化友军并回复理智与生命。`, 'kunlun');
      } else if (eff.type === 'destroyFrontlineBonus') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          const wasFront = u.zone === 'frontline';
          u.hp = 0;
          this.addLog(`【后羿落日箭】一箭贯日，消灭了 ${u.name}！`, 'kunlun');
          if (wasFront && side === 'player') {
            this.state.playerKredits += 1;
            this.drawCard('player');
            this.addLog('命中前线要害！回复 1 点灵力并抽 1 张牌！', 'kunlun');
          }
        }
      } else if (eff.type === 'bloodRush') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          u.tempAtkBonus += eff.atk;
          u.tempBlitz = true;
          u.tempOpDiscount += 1;
          this.addLog(`【${card.name}】${u.name} 本回合获得迅袭、+${eff.atk}攻、驭行费 -1！`, 'dahuang');
        }
      } else if (eff.type === 'frontlineRoar') {
        const oppFront = this.state.frontlineOwner === opp ? this.state.frontline : [];
        oppFront.forEach((u) => this._damageUnit(u, eff.dmg, card.name));
        const allyFront = this.state.frontlineOwner === side ? this.state.frontline : [];
        allyFront.forEach((u) => {
          u.atk += eff.atk;
          u.hp += eff.hp;
          u.maxHp += eff.hp;
        });
        this.addLog(`【${card.name}】震撼中央界线！`, 'dahuang');
      } else if (eff.type === 'devourOrder') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          this._damageUnit(u, eff.dmg, card.name);
          if (u.hp <= 0) {
            for (let i = 0; i < eff.drawOnKill; i++) this.drawCard(side);
            this.addLog(`【${card.name}】击杀 ${u.name}，抽 ${eff.drawOnKill} 张牌！`, 'dahuang');
          }
        }
      } else if (eff.type === 'abyssalTide') {
        if (side === 'player') this.modifySan(-eff.sanLoss, true);
        const dmg = this.state.san <= 40 ? eff.eldritchDmg : eff.dmg;
        this.getAllUnits(opp).forEach((u) => this._damageUnit(u, dmg, card.name));
        this.addLog(`【${card.name}】黑潮席卷全场，所有敌方单位受到 ${dmg} 点伤害！`, 'eldritch');
      } else if (eff.type === 'forbiddenChant') {
        if (side === 'player') {
          this.modifySan(-eff.sanLoss, true);
          this.state.playerKredits += eff.kredits;
        }
        for (let i = 0; i < eff.draw; i++) this.drawCard(side);
        this.addLog(`【${card.name}】理智 -${eff.sanLoss}，抽 ${eff.draw} 牌并获得 +${eff.kredits} 灵力！`, 'eldritch');
      } else if (eff.type === 'snareAndSummon') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          this._damageUnit(u, eff.dmg, card.name);
          u.pinned = true;
        }
        this._summonToken(side, eff.tokenId);
        this.addLog(`【${card.name}】缠缚压制目标并唤出深渊触须！`, 'eldritch');
      } else if (eff.type === 'yellowWhisper') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          this._damageUnit(u, eff.dmg, card.name);
          u.pinned = true;
        }
        if (isEldritch) this.drawCard(side);
        this.addLog(`【${card.name}】压制目标并造成 ${eff.dmg} 点精神打击！`, 'carcosa');
      } else if (eff.type === 'sanityAnchor') {
        if (side === 'player') {
          this.modifySan(eff.san, false);
          this.drawCard('player');
          if (this.state.san >= 60) {
            this.state.playerKredits += 1;
            this.addLog('【理智锚定仪】清明共振，额外获得 +1 灵力！', 'kunlun');
          }
        }
      } else if (eff.type === 'nonEuclideanWarp') {
        const u = target ? this.findUnit(target.uid) : null;
        if (u) {
          u.atk += eff.atk;
          u.hp += eff.hp;
          u.maxHp += eff.hp;
          u.movedThisTurn = false;
          u.attacksThisTurn = 0;
          u.summoningSick = false;
          u.pinned = false;
          this.addLog(`【非欧折跃】${u.name} 获得 +2/+2 并重置了行动！`, 'carcosa');
        }
      }
    }

    moveToFrontline(unitUid) {
      const s = this.state;
      const unit = this.findUnit(unitUid);
      if (!this.canUnitMove(unit)) return false;

      const op = this.getEffectiveOpCost(unit, 'move');
      if (unit.owner === 'player') {
        s.mulliganAvailable = false;
        if (this.hasRelic('silver_key') && !s.playerUsedFreeMoveThisTurn) {
          s.playerUsedFreeMoveThisTurn = true;
        }
        s.playerKredits -= op;
      } else {
        s.enemyKredits -= op;
      }

      const lane = unit.owner === 'player' ? s.playerSupport : s.enemySupport;
      const idx = lane.findIndex((u) => u.uid === unit.uid);
      if (idx >= 0) lane.splice(idx, 1);

      const capturedNew = s.frontlineOwner !== unit.owner;
      unit.zone = 'frontline';
      unit.movedThisTurn = true;
      s.frontlineOwner = unit.owner;
      s.frontline.push(unit);

      this.addLog(
        `${unit.owner === 'player' ? '【进军界线】' : '【敌军抢占界线】'}${unit.name} 踏入中央界线（消耗 ${op} 灵力）！`,
        unit.owner === 'player' ? 'turn' : 'enemy'
      );
      this.emit('advance', { unit, capturedNew });
      if (unit.owner === 'player') {
        this._recordPlayerCombo();
        if (capturedNew) {
          s.stats.frontlinesCaptured += 1;
          if (SHF.Progression && typeof SHF.Progression.recordStat === 'function') {
            SHF.Progression.recordStat('frontlinesCaptured', 1);
          }
        }
      }

      // Dahuang Main Passive: first unit to enter frontline each turn gets +1/+1
      if (unit.owner === 'player' && s.mainFaction === 'dahuang' && !s.playerMovedFrontlineThisTurn) {
        s.playerMovedFrontlineThisTurn = true;
        unit.atk += 1;
        unit.hp += 1;
        unit.maxHp += 1;
        this.addLog(`【蛮荒压境】${unit.name} 夺线冲锋，获得 +1/+1！`, 'dahuang');
        this.emitTrigger('蛮荒压境触发', `${unit.name} 首次进军前线，获得 +1/+1！`, 'dahuang');
      }

      // Enemy enters frontline -> check Moon Mirror relic & Countermeasures!
      if (unit.owner === 'enemy') {
        if (!s.enemyEnteredFrontlineOnce && this.hasRelic('moon_mirror')) {
          s.enemyEnteredFrontlineOnce = true;
          this._damageUnit(unit, 2, '昆仑照妖镜');
          this.addLog(`【昆仑照妖镜】天雷劈向首个越界之敌 ${unit.name}，造成 2 点伤害！`, 'kunlun');
          this.emitTrigger('遗物 · 昆仑照妖镜', `天雷劈向越界之敌 ${unit.name}（-2）`, 'kunlun');
        }
        this._checkCountermeasures('onEnemyEnterFrontline', { unit });
      }

      this._processDeaths();
      this._syncResonances(true);
      this._checkWinLoss();
      return true;
    }

    attack(attackerUid, target) {
      const s = this.state;
      const attacker = this.findUnit(attackerUid);
      if (!this.canUnitAttack(attacker)) return false;

      const valid = this.getValidAttackTargets(attacker);
      const isLegal = valid.some(
        (t) => t.type === target.type && (t.type === 'hq' ? t.side === target.side : t.uid === target.uid)
      );
      if (!isLegal) return false;

      const op = this.getEffectiveOpCost(attacker, 'attack');
      if (attacker.owner === 'player') {
        s.mulliganAvailable = false;
        s.playerKredits -= op;
        this._recordPlayerCombo();
      } else {
        s.enemyKredits -= op;
      }
      attacker.attacksThisTurn += 1;

      // Countermeasure checks before enemy attack lands
      if (attacker.owner === 'enemy') {
        let negated = false;
        if (target.type === 'hq') {
          negated = this._checkCountermeasures('onEnemyAttackHQ', { unit: attacker });
        }
        if (!negated) {
          negated = this._checkCountermeasures('onEnemyAttack', { unit: attacker });
        }
        this._processDeaths();
        if (negated || attacker.hp <= 0) {
          this._checkWinLoss();
          return true;
        }
      }

      this.emit('attack', { attacker, target });

      if (target.type === 'hq') {
        const dmg = this.getEffectiveAtk(attacker);
        this._damageHQ(target.side, dmg, attacker.name, attacker);
        this._resolveOnAttack(attacker, null);
      } else {
        const def = this.findUnit(target.uid);
        if (def) {
          const preview = this.previewCombat(attacker, target);
          if (preview.ambushFirst) {
            this.addLog(`【伏击触发】${def.name} 抢先反击 ${attacker.name}，造成 ${preview.take} 点伤害！`, 'carcosa');
            this._damageUnit(attacker, preview.take, def.name, def);
            if (attacker.hp > 0) {
              this._damageUnit(def, preview.deal, attacker.name, attacker);
            } else {
              this.addLog(`${attacker.name} 被伏击秒杀，未能造成伤害！`, 'warn');
            }
          } else {
            this._damageUnit(def, preview.deal, attacker.name, attacker);
            if (!preview.noRetaliation && preview.take > 0) {
              this._damageUnit(attacker, preview.take, def.name, def);
            } else if (preview.noRetaliation) {
              this.addLog(
                `【${attacker.unitClass === 'artillery' ? '远距炮击' : '制空突袭'}】${attacker.name} 无伤打击 ${def.name}（-${preview.deal}）！`,
                'info'
              );
            }
          }
          this._resolveOnAttack(attacker, def);
        }
      }

      this._processDeaths();
      this._syncResonances(true);
      this._checkWinLoss();
      return true;
    }

    _resolveOnAttack(attacker, defenderUnit) {
      const eff = attacker.onAttack;
      if (!eff) return;
      const opp = attacker.owner === 'player' ? 'enemy' : 'player';

      if (eff.type === 'divineSan' && attacker.owner === 'player' && this.state.san >= 60) {
        this.modifySan(eff.amount, false);
      } else if (eff.type === 'burnHQ' && defenderUnit) {
        this._damageHQ(opp, eff.amount, attacker.name + '·天火', attacker);
      } else if (eff.type === 'pinTarget' && defenderUnit && defenderUnit.hp > 0) {
        defenderUnit.pinned = true;
        this.addLog(`【${attacker.name}】压制了 ${defenderUnit.name}！`, 'carcosa');
      } else if (eff.type === 'pinAndEldritchAoe') {
        if (defenderUnit && defenderUnit.hp > 0) defenderUnit.pinned = true;
        if (this.state.san <= 40) {
          this.getAllUnits(opp).forEach((u) => {
            if (!defenderUnit || u.uid !== defenderUnit.uid) {
              this._damageUnit(u, eff.aoe, attacker.name + '·溟火', attacker);
            }
          });
        }
      } else if (eff.type === 'sanLoss' && attacker.owner === 'player') {
        this.modifySan(-eff.amount, true);
      } else if (eff.type === 'drainPlayerSan' && attacker.owner === 'enemy') {
        this.modifySan(-eff.amount, false);
        this.addLog(`【${attacker.name}】毒雾侵袭，你的理智 -${eff.amount}！`, 'eldritch');
      } else if (eff.type === 'dijiangStorm') {
        this.getAllUnits(opp).forEach((u) => {
          this._damageUnit(u, eff.aoe, attacker.name + '·混沌星爆', attacker);
        });
        this.getAllUnits(attacker.owner).forEach((u) => {
          u.atk += eff.buff;
          u.hp += eff.buff;
          u.maxHp += eff.buff;
        });
        this.addLog(`【${attacker.name}】掀起混沌星爆：敌方全军 -${eff.aoe}，友军全体 +${eff.buff}/+${eff.buff}！`, 'dahuang');
        this.emit('mythicTrigger', { unit: attacker, type: 'dijiangStorm' });
        this.emitTrigger(`混沌星爆 · ${attacker.name}`, `敌方全军 -${eff.aoe}，友军全体 +${eff.buff}/+${eff.buff}`, 'dahuang');
      }
    }

    _checkCountermeasures(triggerType, ctx) {
      const s = this.state;
      const idx = s.playerCounters.findIndex((c) => c.trigger === triggerType);
      if (idx < 0) return false;

      const card = s.playerCounters.splice(idx, 1)[0];
      s.playerDiscard.push(card);
      const eff = card.counterEffect;
      let negated = false;

      this.addLog(`⚡ 诡契触发：【${card.name}】！`, 'carcosa');
      this.emit('counterTrigger', { card, target: ctx.unit });

      if (eff.type === 'negateAndSmite') {
        negated = true;
        if (ctx.unit) {
          this._damageUnit(ctx.unit, eff.dmg, card.name);
          if (eff.pin) ctx.unit.pinned = true;
        }
      } else if (eff.type === 'frontlineTrap') {
        if (ctx.unit) this._damageUnit(ctx.unit, eff.dmg, card.name);
        this._summonToken('player', eff.summonId);
      } else if (eff.type === 'drownDeploy') {
        if (ctx.unit) {
          this._damageUnit(ctx.unit, eff.dmg, card.name);
          ctx.unit.pinned = true;
        }
        this.modifySan(-eff.sanLoss, true);
      } else if (eff.type === 'weakenAttacker') {
        if (ctx.unit) {
          ctx.unit.atk = Math.max(1, ctx.unit.atk - eff.reduceAtk);
        }
        for (let i = 0; i < (eff.draw || 0); i++) this.drawCard('player');
      } else if (eff.type === 'gazeDeploy') {
        if (ctx.unit) {
          this._damageUnit(ctx.unit, eff.dmg, card.name);
          ctx.unit.pinned = true;
        }
      }
      return negated;
    }

    _damageUnit(unit, amount, sourceName = '', killerUnit = null) {
      if (!unit || amount <= 0) return;
      unit.hp -= amount;
      if (unit.owner === 'enemy' && (!killerUnit || killerUnit.owner === 'player')) {
        this._recordPlayerDamage(amount, killerUnit);
      }
      if (unit.hp <= 0 && killerUnit) {
        unit._killedBy = killerUnit;
      }
      this.emit('unitDamaged', { unit, amount, sourceName });
    }

    _damageHQ(side, amount, sourceName = '', sourceUnit = null) {
      if (amount <= 0) return;
      const s = this.state;
      if (side === 'player') {
        s.playerHp = Math.max(0, s.playerHp - amount);
        this.addLog(`你的祭坛受到【${sourceName}】${amount} 点伤害（剩余 ${s.playerHp}）！`, 'danger');
        if (s.playerHp <= 0 && !s.lastFatalCause) {
          s.lastFatalCause = `己方祭坛受到【${sourceName}】${amount} 点致命打击而崩塌`;
        }
      } else {
        s.enemyHp = Math.max(0, s.enemyHp - amount);
        if (!sourceUnit || sourceUnit.owner === 'player') {
          this._recordPlayerDamage(amount, sourceUnit);
        }
        this.addLog(`敌方祭坛受到【${sourceName}】${amount} 点伤害（剩余 ${s.enemyHp}）！`, 'turn');
        if (s.enemyHp <= 0 && !s.lastFatalCause) {
          s.lastFatalCause = `你以【${sourceName}】的 ${amount} 点打击摧毁了【${s.enemyName}】祭坛`;
        }
      }
      this.emit('hqDamaged', { side, amount, sourceName });

      if (
        side === 'enemy' &&
        this.encounter.tier === 'boss' &&
        !s.bossPhase2Triggered &&
        s.enemyHp > 0 &&
        s.enemyHp <= Math.ceil(s.enemyMaxHp / 2)
      ) {
        this._triggerBossPhase2();
      }
    }

    _triggerBossPhase2() {
      const s = this.state;
      s.bossPhase2Triggered = true;
      const bossId = this.encounter.id;
      const cfg = BOSS_PHASE2_CONFIG[bossId] || BOSS_PHASE2_CONFIG.default;

      if (bossId === 'boss_xiangliu') {
        this._summonToken('enemy', 'tok_hydra_head', 'support');
        this.modifySan(-8, false);
      } else if (bossId === 'boss_kunpeng') {
        s.enemyKredits += 2;
        this.getAllUnits('player').forEach((u) => {
          this._damageUnit(u, 1, s.enemyName + '·二阶段飓风');
        });
        this._processDeaths();
      } else if (bossId === 'boss_azathoth_dijiang') {
        const echo = this._summonToken('enemy', 'tok_chaos_flute', 'support');
        if (echo) echo.name = '深渊回响';
        this.modifySan(-10, false);
        this.getAllUnits('enemy').forEach((u) => {
          u.atk += 1;
        });
      } else {
        s.enemyKredits += 1;
        this.getAllUnits('enemy').forEach((u) => {
          u.atk += 1;
        });
      }

      this.addLog(`🔥 【${cfg.title}】${s.enemyName}：${cfg.quote}（${cfg.effectText}）`, 'danger');
      this.emit('bossPhase2', {
        bossName: s.enemyName,
        title: cfg.title,
        quote: cfg.quote,
        effectText: cfg.effectText
      });
    }

    _healHQ(side, amount) {
      if (amount <= 0) return;
      const s = this.state;
      if (side === 'player') {
        s.playerHp = Math.min(s.playerMaxHp, s.playerHp + amount);
      } else {
        s.enemyHp = Math.min(s.enemyMaxHp, s.enemyHp + amount);
      }
      this.emit('hqHealed', { side, amount });
    }

    _processDeaths() {
      const s = this.state;
      const dead = [];
      const sweep = (arr) => {
        for (let i = arr.length - 1; i >= 0; i--) {
          if (arr[i].hp <= 0) {
            dead.push(arr[i]);
            arr.splice(i, 1);
          }
        }
      };

      sweep(s.playerSupport);
      sweep(s.enemySupport);
      sweep(s.frontline);

      if (s.frontline.length === 0) {
        s.frontlineOwner = 'none';
      }

      dead.forEach((u) => {
        if (u.owner === 'enemy') s.stats.unitsKilled += 1;
        this.emit('unitDied', { unit: u });
        this.addLog(`【${u.name}】阵亡。`, u.owner === 'enemy' ? 'info' : 'warn');

        // Send player non-token cards to discard pile so roguelike reshuffle works
        if (u.owner === 'player' && SHF.CARDS[u.id] && SHF.CARDS[u.id].rarity !== 'token') {
          s.playerDiscard.push(SHF.createCardInstance(u.id, u.upgraded));
        }

        // Taotie Cauldron relic on enemy unit death
        if (u.owner === 'enemy' && this.hasRelic('taotie_cauldron')) {
          s.goldEarnedThisBattle += 4;
          const allies = this.getAllUnits('player');
          if (allies.length > 0) {
            const pick = allies[Math.floor(Math.random() * allies.length)];
            pick.atk += 1;
          }
        }

        // Killer onKill effects
        const killer = u._killedBy;
        if (killer && killer.hp > 0 && killer.onKill) {
          if (killer.onKill.type === 'selfBuff') {
            killer.atk += killer.onKill.atk;
            killer.hp += killer.onKill.hp;
            killer.maxHp += killer.onKill.hp;
            this.addLog(`【${killer.name}】吞噬击杀，永久获得 +${killer.onKill.atk}/+${killer.onKill.hp}！`, 'dahuang');
            this.emitTrigger(`击杀强化 · ${killer.name}`, `吞噬 ${u.name}，永久 +${killer.onKill.atk}/+${killer.onKill.hp}`, 'dahuang');
          } else if (killer.onKill.type === 'sanAndDraw' && killer.owner === 'player') {
            this.modifySan(killer.onKill.san, false);
            for (let k = 0; k < killer.onKill.draw; k++) this.drawCard('player');
            this.addLog(`【${killer.name}】击杀猎物，理智 +${killer.onKill.san} 并抽 1 牌！`, 'dahuang');
            this.emitTrigger(`击杀奖赏 · ${killer.name}`, `理智 +${killer.onKill.san} 并抽 1 张牌`, 'dahuang');
          }
        }

        // Deathrattle (onDeath)
        if (u.onDeath) {
          const opp = u.owner === 'player' ? 'enemy' : 'player';
          if (u.onDeath.type === 'frontlineHitHQ' && u.zone === 'frontline') {
            this._damageHQ(opp, u.onDeath.dmg, u.name + '·断首余威', u);
            this.emitTrigger(`亡语触发 · ${u.name}`, `前线战死余威：对祭坛造成 ${u.onDeath.dmg} 点伤害`, 'dahuang');
          } else if (u.onDeath.type === 'summonTokens') {
            for (let c = 0; c < u.onDeath.count; c++) {
              this._summonToken(u.owner, u.onDeath.tokenId);
            }
            this.addLog(`【${u.name}】分裂化出 ${u.onDeath.count} 只衍生物！`, 'eldritch');
            this.emitTrigger(`分裂亡语 · ${u.name}`, `阵亡分裂出 ${u.onDeath.count} 只深渊触须`, 'eldritch');
          } else if (u.onDeath.type === 'hitHQ') {
            this._damageHQ(opp, u.onDeath.dmg, u.name + '·亡语', u);
            this.emitTrigger(`亡语触发 · ${u.name}`, `对祭坛造成 ${u.onDeath.dmg} 点精神伤害`, 'carcosa');
          }
        }
      });
      this._syncResonances(true);
    }

    _checkWinLoss() {
      const s = this.state;
      if (s.phase !== 'playing') return;
      if (s.enemyHp <= 0) {
        s.phase = 'victory';
        this.addLog(`🏆 胜局已定！成功镇压【${s.enemyName}】！`, 'turn');
        this.emit('battleEnd', { result: 'victory' });
      } else if (s.playerHp <= 0) {
        s.phase = 'defeat';
        this.addLog('💀 己方祭坛崩塌，征途止步于此……', 'danger');
        this.emit('battleEnd', { result: 'defeat' });
      }
    }

    // ==================== ALTAR SKILLS, MULLIGAN & ENEMY INTENT ====================
    /** Get current kredit cost of the player's Pantheon Altar active ritual. */
    getAltarSkillCost() {
      const s = this.state;
      const skill = ALTAR_SKILLS[s.mainFaction];
      if (!skill) return 99;
      if (skill.eldritchCost !== undefined && s.san <= 40) {
        return skill.eldritchCost;
      }
      return skill.cost;
    }

    /** Check whether the player can activate their Pantheon Altar ritual this turn. */
    canUseAltarSkill() {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== 'player') return false;
      if (s.altarSkillUsedThisTurn) return false;
      const skill = ALTAR_SKILLS[s.mainFaction];
      if (!skill) return false;
      if (s.playerKredits < this.getAltarSkillCost()) return false;
      if (skill.id === 'rlyeh' && s.playerSupport.length >= MAX_SUPPORT) return false;
      return true;
    }

    /** Execute the player's Pantheon Altar ritual once per turn. */
    useAltarSkill() {
      const s = this.state;
      if (!this.canUseAltarSkill()) return false;

      s.mulliganAvailable = false;
      const skill = ALTAR_SKILLS[s.mainFaction];
      const cost = this.getAltarSkillCost();
      s.playerKredits -= cost;
      s.altarSkillUsedThisTurn = true;
      this._recordPlayerCombo();

      this.emit('orderCast', {
        side: 'player',
        card: { id: 'altar_' + skill.id, name: skill.name, faction: s.mainFaction, unitClass: 'order' },
        target: { type: 'global' }
      });

      if (skill.id === 'kunlun') {
        this._healHQ('player', 2);
        this.modifySan(8, false);
        const allies = this.getAllUnits('player');
        let detail = '老家 +2 生命、理智 +8';
        if (allies.length > 0) {
          const pick = allies[Math.floor(Math.random() * allies.length)];
          pick.hp += 1;
          pick.maxHp += 1;
          detail += `，${pick.name} 获得 +0/+1`;
        }
        this.addLog(`【${skill.name}】${detail}。`, 'kunlun');
        this.emitTrigger(`神坛秘仪 · ${skill.name}`, detail, 'kunlun');
      } else if (skill.id === 'dahuang') {
        const frontAllies = s.frontlineOwner === 'player' ? s.frontline : [];
        const pool = frontAllies.length > 0 ? frontAllies : this.getAllUnits('player');
        const parts = [];
        if (pool.length > 0) {
          const pick = pool[Math.floor(Math.random() * pool.length)];
          pick.atk += 2;
          parts.push(`${pick.name} 获得 +2/+0`);
        }
        const oppFront = s.frontlineOwner === 'enemy' ? s.frontline : [];
        if (oppFront.length > 0) {
          oppFront.forEach((t) => this._damageUnit(t, 1, skill.name));
          parts.push('敌前线全体 -1 血');
        }
        const detail = parts.length > 0 ? parts.join('，') : '战吼震荡天地';
        this.addLog(`【${skill.name}】${detail}！`, 'dahuang');
        this.emitTrigger(`神坛秘仪 · ${skill.name}`, detail, 'dahuang');
      } else if (skill.id === 'rlyeh') {
        const sanCost = skill.sanCost || 6;
        this.modifySan(-sanCost, true);
        const summoned = this._summonToken('player', 'tok_tentacle', 'support');
        const detail = `理智 -${sanCost}${summoned ? '，后阵唤出【深渊触须】(1/2 镇守)' : ''}`;
        this.addLog(`【${skill.name}】${detail}。`, 'eldritch');
        this.emitTrigger(`神坛秘仪 · ${skill.name}`, detail, 'eldritch');
      } else if (skill.id === 'carcosa') {
        this.drawCard('player');
        const enemies = this.getAllUnits('enemy');
        let detail = '抽 1 张牌';
        if (enemies.length > 0) {
          const unpinned = enemies.filter((u) => !u.pinned);
          const pool = unpinned.length > 0 ? unpinned : enemies;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          pick.pinned = true;
          detail += `，【压制】${pick.name}`;
        }
        this.addLog(`【${skill.name}】${detail}。`, 'carcosa');
        this.emitTrigger(`神坛秘仪 · ${skill.name}`, detail, 'carcosa');
      }

      this._processDeaths();
      this._syncResonances(true);
      this._checkWinLoss();
      return true;
    }

    /** KARDS-style starting hand mulligan: replace selected hand indices with fresh draws. */
    mulliganSwap(indices = []) {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== 'player' || !s.mulliganAvailable) return false;

      const uniqueValid = [...new Set(
        (Array.isArray(indices) ? indices : []).filter(
          (i) => Number.isInteger(i) && i >= 0 && i < s.playerHand.length
        )
      )].sort((a, b) => b - a);

      const swapCount = uniqueValid.length;
      if (swapCount > 0) {
        for (const idx of uniqueValid) {
          const [removed] = s.playerHand.splice(idx, 1);
          if (removed) s.playerDeck.push(removed);
        }
        s.playerDeck = shuffle(s.playerDeck);
        for (let i = 0; i < swapCount; i++) {
          this.drawCard('player', false);
        }
      }

      s.mulliganAvailable = false;
      this.addLog(`完成起手调度，替换了 ${swapCount} 张手牌。`, 'info');
      this.emit('mulligan', { replacedCount: swapCount });
      return true;
    }

    /** Slay-the-Spire style countdown intent for the enemy encounter's passive hook. */
    getEnemyIntent() {
      const s = this.state;
      const hook = this.encounter && this.encounter.passiveHook;
      const turn = s.turn;
      const fallback = { text: `敌方手牌 ${s.enemyHand.length} · 蓄势中`, urgent: false };

      if (!hook || turn <= 0) return fallback;

      const getCardName = (cardId) =>
        (SHF.CARDS && SHF.CARDS[cardId] && SHF.CARDS[cardId].name) || cardId;

      if (hook.type === 'turnSummon') {
        const cardName = getCardName(hook.cardId);
        if (turn < hook.turn) {
          const diff = hook.turn - turn;
          return { text: `${diff}回合后召唤【${cardName}】`, urgent: diff === 1 };
        }
        if (turn === hook.turn) {
          return { text: `本回合将召唤【${cardName}】`, urgent: true };
        }
        return fallback;
      }

      if (
        hook.type === 'everyNTurnsSummon' ||
        hook.type === 'frontlineAtkAndSummon' ||
        hook.type === 'startAndIntervalSummon'
      ) {
        const rem = (hook.interval - (turn % hook.interval)) % hook.interval;
        const cardName = getCardName(hook.cardId);
        if (rem === 0) {
          return { text: `本回合将召唤【${cardName}】`, urgent: true };
        }
        return { text: `${rem}回合后召唤【${cardName}】`, urgent: false };
      }

      if (hook.type === 'finalBossChaos') {
        const rem = (hook.interval - (turn % hook.interval)) % hook.interval;
        const cardName = getCardName(hook.cardId);
        if (rem === 0) {
          return { text: `本回合召唤【${cardName}】并蚀理智 -${hook.sanLoss}`, urgent: true };
        }
        return { text: `${rem}回合后混沌震荡（-${hook.sanLoss}理智）`, urgent: false };
      }

      if (hook.type === 'everyNTurnsSan' || hook.type === 'startSummonAndSan') {
        const rem = (hook.interval - (turn % hook.interval)) % hook.interval;
        if (rem === 0) {
          return { text: `本回合将侵蚀理智 -${hook.amount}`, urgent: true };
        }
        return { text: `${rem}回合后侵蚀理智 -${hook.amount}`, urgent: false };
      }

      return fallback;
    }

    /** Compute post-battle telemetry & MVP scorecard summary. */
    getMvpSummary() {
      const st = this.state.stats;
      let mvpUnit = null;
      for (const entry of Object.values(st.unitDamage || {})) {
        if (!mvpUnit || entry.dmg > mvpUnit.dmg) {
          mvpUnit = { ...entry };
        }
      }
      return {
        totalDmgDealt: st.totalDmgDealt || 0,
        unitsKilled: st.unitsKilled || 0,
        frontlinesCaptured: st.frontlinesCaptured || 0,
        cardsPlayed: st.cardsPlayed || 0,
        maxCombo: st.maxCombo || 0,
        mvpUnit
      };
    }

    /** Detect if ready player units on board can deal lethal damage to Enemy HQ with available Kredits. */
    hasLethalOnBoard() {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== 'player' || s.enemyHp <= 0) {
        return { lethal: false, totalDamage: 0, enemyHp: s.enemyHp };
      }

      const candidates = this.getAllUnits('player')
        .filter((u) => {
          if (!this.canUnitAttack(u)) return false;
          const targets = this.getValidAttackTargets(u);
          return targets.some((t) => t.type === 'hq' && t.side === 'enemy');
        })
        .map((u) => {
          const maxAttacks = this.hasKeyword(u, 'fury') ? 2 : 1;
          return {
            unit: u,
            effAtk: this.getEffectiveAtk(u),
            opCost: this.getEffectiveOpCost(u, 'attack'),
            remainingAttacks: Math.max(0, maxAttacks - (u.attacksThisTurn || 0))
          };
        })
        .sort((a, b) => {
          if (a.opCost === 0 && b.opCost !== 0) return -1;
          if (b.opCost === 0 && a.opCost !== 0) return 1;
          if (a.opCost === 0 && b.opCost === 0) return b.effAtk - a.effAtk;
          const ratioA = a.effAtk / Math.max(0.5, a.opCost);
          const ratioB = b.effAtk / Math.max(0.5, b.opCost);
          if (ratioB !== ratioA) return ratioB - ratioA;
          return b.effAtk - a.effAtk;
        });

      let remainingKredits = s.playerKredits;
      let totalDamage = 0;
      for (const item of candidates) {
        if (item.effAtk <= 0) continue;
        for (let a = 0; a < item.remainingAttacks; a++) {
          if (remainingKredits >= item.opCost) {
            remainingKredits -= item.opCost;
            totalDamage += item.effAtk;
          } else {
            break;
          }
        }
      }

      return {
        lethal: totalDamage >= s.enemyHp,
        totalDamage,
        enemyHp: s.enemyHp
      };
    }

    // ==================== STEP-BY-STEP TACTICAL ENEMY AI ====================
    // Plans ONE best action for enemy without mutating state yet (so UI can animate before impact!)
    planEnemyAction() {
      const s = this.state;
      if (s.phase !== 'playing' || s.activeSide !== 'enemy') return null;

      // 1. Check lethal direct HQ attacks with any ready enemy unit
      const readyUnits = this.getAllUnits('enemy').filter((u) => this.canUnitAttack(u));
      for (const u of readyUnits) {
        const targets = this.getValidAttackTargets(u);
        const hqTarget = targets.find((t) => t.type === 'hq');
        if (hqTarget && this.getEffectiveAtk(u) >= s.playerHp) {
          return { type: 'attack', attackerUid: u.uid, target: hqTarget };
        }
      }

      // 2. Play damaging/buffing Orders if high value
      for (let i = 0; i < s.enemyHand.length; i++) {
        const card = s.enemyHand[i];
        if (card.unitClass === 'order' && this.canPlayCard('enemy', i)) {
          const targets = this.getValidOrderTargets('enemy', card);
          if (card.targetType === 'none') {
            if (this.getAllUnits('player').length > 0 || card.orderEffect.type === 'frontlineRoar') {
              return { type: 'playCard', handIndex: i, target: { type: 'global' } };
            }
          } else if (card.targetType === 'enemyUnit' || card.targetType === 'enemyAny') {
            const unitTargets = targets
              .filter((t) => t.type === 'unit')
              .map((t) => this.findUnit(t.uid))
              .filter(Boolean)
              .sort((a, b) => (b.zone === 'frontline' ? 5 : 0) + this.getEffectiveAtk(b) - ((a.zone === 'frontline' ? 5 : 0) + this.getEffectiveAtk(a)));
            if (unitTargets.length > 0) {
              return { type: 'playCard', handIndex: i, target: { type: 'unit', uid: unitTargets[0].uid } };
            }
            const hqT = targets.find((t) => t.type === 'hq');
            if (hqT) {
              return { type: 'playCard', handIndex: i, target: hqT };
            }
          } else if (card.targetType === 'allyUnit' && targets.length > 0) {
            return { type: 'playCard', handIndex: i, target: targets[0] };
          }
        }
      }

      // 3. Advance ground units into Frontline if available (keep Artillery safely in Support!)
      const movers = this.state.enemySupport
        .filter((u) => this.canUnitMove(u) && u.unitClass !== 'artillery')
        .sort((a, b) => b.hp + b.atk - (a.hp + a.atk));
      if (movers.length > 0) {
        const groundMover = movers.find((u) => u.unitClass === 'titan' || u.unitClass === 'beast');
        if (groundMover) {
          return { type: 'move', unitUid: groundMover.uid };
        }
      }

      // 4. Deploy best playable unit from hand
      const playableUnits = s.enemyHand
        .map((card, idx) => ({ card, idx }))
        .filter(({ card, idx }) => card.unitClass !== 'order' && card.unitClass !== 'countermeasure' && this.canPlayCard('enemy', idx))
        .sort((a, b) => b.card.cost - a.card.cost);

      if (playableUnits.length > 0) {
        return { type: 'playCard', handIndex: playableUnits[0].idx, target: null };
      }

      // 5. Attack with ready units using tactical target scoring
      const attackers = this.getAllUnits('enemy').filter((u) => this.canUnitAttack(u));
      if (attackers.length > 0) {
        let bestAction = null;
        let bestScore = -999;

        for (const u of attackers) {
          const targets = this.getValidAttackTargets(u);
          for (const t of targets) {
            const p = this.previewCombat(u, t);
            let score = 0;
            if (t.type === 'hq') {
              score = p.deal * 3.2 + (s.playerHp <= 8 ? 8 : 0);
            } else {
              const def = this.findUnit(t.uid);
              const defVal = this.getEffectiveAtk(def) * 2 + def.hp + (def.zone === 'frontline' ? 4 : 0) + (def.unitClass === 'artillery' ? 4 : 0);
              const selfVal = this.getEffectiveAtk(u) * 1.8 + u.hp;
              if (p.killsTarget && !p.attackerDies) {
                score = defVal * 2.5 + 10;
              } else if (p.killsTarget && p.attackerDies) {
                score = defVal - selfVal + (def.zone === 'frontline' ? 5 : 2);
              } else if (!p.attackerDies) {
                score = p.deal * 2 + (p.noRetaliation ? 5 : 0) - p.take;
              } else {
                score = p.deal * 1.4 - selfVal * 1.2 + (def.zone === 'frontline' ? 2 : -4);
              }
            }
            if (score > bestScore) {
              bestScore = score;
              bestAction = { type: 'attack', attackerUid: u.uid, target: t };
            }
          }
        }

        if (bestAction && bestScore > -1.5) {
          return bestAction;
        }
      }

      return null;
    }

    executeEnemyAction(plan) {
      if (!plan) return false;
      if (plan.type === 'attack') return this.attack(plan.attackerUid, plan.target);
      if (plan.type === 'move') return this.moveToFrontline(plan.unitUid);
      if (plan.type === 'playCard') return this.playCard('enemy', plan.handIndex, plan.target);
      return false;
    }

    stepEnemyAI() {
      const plan = this.planEnemyAction();
      if (!plan) return false;
      return this.executeEnemyAction(plan);
    }
  }

  SHF.CombatEngine = CombatEngine;
  SHF.ALTAR_SKILLS = ALTAR_SKILLS;
  SHF.BOSS_PHASE2_CONFIG = BOSS_PHASE2_CONFIG;
  SHF.COMBAT_CONSTANTS = { MAX_SUPPORT, MAX_FRONTLINE, MAX_HAND, MAX_KREDITS, MAX_COUNTERS };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CombatEngine,
      ALTAR_SKILLS,
      BOSS_PHASE2_CONFIG,
      MAX_SUPPORT,
      MAX_FRONTLINE,
      MAX_HAND,
      MAX_KREDITS,
      MAX_COUNTERS
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
