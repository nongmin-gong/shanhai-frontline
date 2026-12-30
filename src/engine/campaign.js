/* Roguelike Campaign Manager, 3-Act Branching Map & Save System for 山海诡线 */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const SAVE_KEY = 'shanhai_frontline_save_v1';
  const META_KEY = 'shanhai_frontline_meta_v1';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const DAILY_MUTATORS = {
    mana_surge: {
      id: 'mana_surge',
      name: '⚡ 灵力沸腾',
      desc: '每回合起始最大灵力与当前灵力额外 +1，但敌方祭坛生命 +6。',
      tone: 'gold'
    },
    eldritch_tide: {
      id: 'eldritch_tide',
      name: '👁️ 疯魔低语',
      desc: '初始理智设为 35（开局即触发晦蚀效果），且每场战斗首回合多抽 1 张牌。',
      tone: 'eldritch'
    },
    frontline_fury: {
      id: 'frontline_fury',
      name: '⚔️ 界线血战',
      desc: '双方处于中央界线的所有单位攻击力额外 +2！',
      tone: 'dahuang'
    },
    mythic_blessing: {
      id: 'mythic_blessing',
      name: '🌟 群神降临',
      desc: '远征开局随机赐予 1 张【至高神话】卡牌直接加入你的初始牌库！',
      tone: 'mythic'
    },
    iron_fortress: {
      id: 'iron_fortress',
      name: '🛡️ 铜墙铁壁',
      desc: '双方所有【镇守】单位部署时额外获得 +0/+2 与甲胄 1。',
      tone: 'kunlun'
    },
    quick_blitz: {
      id: 'quick_blitz',
      name: '🌪️ 疾风突袭',
      desc: '双方首回合部署的第一个单位自动获得【迅袭】！',
      tone: 'kunlun'
    }
  };

  const DAILY_TRIAL_TITLES = [
    '蚀界日试 · 灵潮狂涌',
    '归墟日试 · 狂启裂界',
    '不周日试 · 铁壁血战',
    '星渊日试 · 群神降临',
    '太初日试 · 疾风破阵',
    '黄衣日试 · 秘境轮回',
    '天命日试 · 万象归墟',
    '荒古日试 · 血线争夺'
  ];

  function _getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function _hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function _createSeededRng(seedStr) {
    let a = _hashString(String(seedStr));
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailyTrialInfo(dateOverride = null) {
    const dateKey = dateOverride || _getTodayStr();
    const rng = _createSeededRng('shf_daily_' + dateKey);

    const factionIds = Object.keys(SHF.FACTIONS || { kunlun: 1, dahuang: 1, rlyeh: 1, carcosa: 1 });
    const mainFaction = factionIds[Math.floor(rng() * factionIds.length)];
    const allyPool = factionIds.filter((f) => f !== mainFaction);
    const allyFaction = allyPool[Math.floor(rng() * allyPool.length)];

    const title = DAILY_TRIAL_TITLES[Math.floor(rng() * DAILY_TRIAL_TITLES.length)];

    const mutatorPool = Object.keys(DAILY_MUTATORS);
    for (let i = mutatorPool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [mutatorPool[i], mutatorPool[j]] = [mutatorPool[j], mutatorPool[i]];
    }
    const mutatorIds = mutatorPool.slice(0, 2);
    const mutators = mutatorIds.map((id) => DAILY_MUTATORS[id]);

    return {
      dateKey,
      title,
      mainFaction,
      allyFaction,
      mutatorIds,
      mutators,
      rewards: { talismans: 4, essence: 80, dust: 100 }
    };
  }

  function _getCardStar(cardId) {
    if (SHF.Progression && typeof SHF.Progression.getCardStar === 'function') {
      return Math.max(1, SHF.Progression.getCardStar(cardId));
    }
    return 1;
  }

  function createNewRun(mainFactionId, allyFactionId, options = {}) {
    const main = SHF.FACTIONS[mainFactionId];
    const ally = SHF.FACTIONS[allyFactionId];
    if (!main || !ally) throw new Error('Invalid factions');

    const opts = options || {};
    const mutators = Array.isArray(opts.mutators) ? [...opts.mutators] : [];
    const isDailyTrial = !!opts.isDailyTrial;
    const dailyDateKey = opts.dailyDateKey || '';

    const prog =
      SHF.Progression && typeof SHF.Progression.getProfile === 'function'
        ? SHF.Progression.getProfile()
        : null;
    const talents = prog && prog.talents ? { ...prog.talents } : {};
    const ascension = prog ? prog.selectedAscension || 0 : 0;

    const starterCardIds = [...main.starterMain, ...ally.starterAlly];
    const deck = starterCardIds.map((id, i) =>
      SHF.createCardInstance(id, false, 'deck_' + i + '_' + id, _getCardStar(id))
    );

    if (prog && Array.isArray(prog.loadout)) {
      const limit = SHF.Progression.getLoadoutLimit ? SHF.Progression.getLoadoutLimit() : 3;
      prog.loadout.slice(0, limit).forEach((id, idx) => {
        if (SHF.CARDS && SHF.CARDS[id] && SHF.CARDS[id].rarity !== 'token') {
          deck.push(
            SHF.createCardInstance(id, false, 'loadout_' + idx + '_' + id, _getCardStar(id))
          );
        }
      });
    }

    if (mutators.includes('mythic_blessing')) {
      const mythics = ['my_pangu_pillar', 'my_cthulhu_dream', 'my_dijiang_chaos'];
      const rng = dailyDateKey ? _createSeededRng(dailyDateKey + '_mythic') : Math.random;
      const mythicId = mythics[Math.floor(rng() * mythics.length)];
      if (SHF.CARDS && SHF.CARDS[mythicId]) {
        deck.push(
          SHF.createCardInstance(mythicId, false, 'mutator_mythic_' + mythicId, _getCardStar(mythicId))
        );
      }
    }

    const maxHp = main.hqHp + (talents.pillar_hp || 0) * 2;
    const startSan = mutators.includes('eldritch_tide')
      ? 35
      : Math.min(100, main.startSan + (talents.san_anchor || 0) * 4);
    const startGold = 45 + (talents.market_vip || 0) * 20;

    const run = {
      mainFaction: mainFactionId,
      allyFaction: allyFactionId,
      hp: maxHp,
      maxHp,
      san: startSan,
      gold: startGold,
      talents,
      ascension,
      isDailyTrial,
      dailyDateKey,
      mutators,
      relics: [main.starterRelic],
      deck,
      act: 1,
      map: generateActMap(1),
      currentRow: -1,
      currentNodeId: null,
      visitedNodes: [],
      battlesWon: 0,
      elitesSlain: 0,
      seenEvents: []
    };

    saveRun(run);
    return run;
  }

  function generateActMap(actNum) {
    const actDef = SHF.ACTS[actNum - 1];
    // 6 rows per Act:
    // Row 0: 2 starting battles
    // Row 1: 3 nodes (battle / event / shop)
    // Row 2: 3 nodes (elite / battle / campfire)
    // Row 3: 3 nodes (event / shop / battle)
    // Row 4: 2 nodes (campfire / elite)
    // Row 5: 1 Act Boss node
    const rowConfigs = [
      ['battle', 'battle'],
      ['battle', 'event', 'battle'],
      ['elite', 'campfire', 'event'],
      ['shop', 'battle', 'elite'],
      ['campfire', 'campfire'],
      ['boss']
    ];

    const rows = rowConfigs.map((types, rIdx) => {
      // Shuffle non-first/last rows for roguelike variety
      const ordered = rIdx > 0 && rIdx < 4 ? [...types].sort(() => Math.random() - 0.5) : types;
      return ordered.map((type, cIdx) => {
        let encounterId = null;
        if (type === 'battle') encounterId = pickRandom(actDef.normalPool);
        else if (type === 'elite') encounterId = pickRandom(actDef.elitePool);
        else if (type === 'boss') encounterId = actDef.bossId;

        return {
          id: `a${actNum}_r${rIdx}_c${cIdx}`,
          row: rIdx,
          col: cIdx,
          type, // 'battle' | 'elite' | 'campfire' | 'event' | 'shop' | 'boss'
          encounterId,
          nextIds: []
        };
      });
    });

    // Connect edges cleanly so every node connects forward and every forward node is reachable
    for (let r = 0; r < rows.length - 1; r++) {
      const curr = rows[r];
      const next = rows[r + 1];
      curr.forEach((node, idx) => {
        if (next.length === 1) {
          node.nextIds.push(next[0].id);
        } else {
          const ratio = curr.length === 1 ? 0.5 : idx / (curr.length - 1);
          const center = Math.round(ratio * (next.length - 1));
          const candidates = new Set([center]);
          if (center > 0 && Math.random() < 0.65) candidates.add(center - 1);
          if (center < next.length - 1 && Math.random() < 0.65) candidates.add(center + 1);
          node.nextIds = Array.from(candidates)
            .sort((a, b) => a - b)
            .map((ci) => next[ci].id);
        }
      });
      // Guarantee every node in next row has at least 1 parent
      next.forEach((nNode, nIdx) => {
        const hasParent = curr.some((cNode) => cNode.nextIds.includes(nNode.id));
        if (!hasParent) {
          const nearest = Math.min(curr.length - 1, Math.round((nIdx / Math.max(1, next.length - 1)) * (curr.length - 1)));
          curr[nearest].nextIds.push(nNode.id);
        }
      });
    }

    return { act: actNum, rows };
  }

  function getAvailableNodes(run) {
    if (!run || !run.map) return [];
    if (run.currentRow < 0) {
      return run.map.rows[0].map((n) => n.id);
    }
    const currNode = findMapNode(run.map, run.currentNodeId);
    return currNode ? currNode.nextIds : [];
  }

  function findMapNode(map, nodeId) {
    for (const row of map.rows) {
      for (const n of row) {
        if (n.id === nodeId) return n;
      }
    }
    return null;
  }

  function rollCardChoices(run, tier = 'normal', count = 3) {
    const allowedFactions = [run.mainFaction, run.allyFaction];
    const pool = SHF.getCollectibleCards(allowedFactions);

    const picked = [];
    const usedIds = new Set();

    for (let i = 0; i < count; i++) {
      const r = Math.random();
      let desiredRarities;
      if (tier === 'boss') {
        desiredRarities = r < 0.14 ? ['mythic'] : r < 0.58 ? ['legendary'] : ['epic'];
      } else if (tier === 'elite') {
        desiredRarities = r < 0.05 ? ['mythic'] : r < 0.25 ? ['legendary'] : r < 0.65 ? ['epic'] : ['rare'];
      } else {
        desiredRarities = r < 0.02 ? ['mythic'] : r < 0.1 ? ['legendary'] : r < 0.3 ? ['epic'] : r < 0.64 ? ['rare'] : ['common'];
      }

      let candidates = pool.filter((c) => desiredRarities.includes(c.rarity) && !usedIds.has(c.id));
      if (candidates.length === 0) {
        candidates = pool.filter((c) => !usedIds.has(c.id));
      }
      if (candidates.length === 0) break;

      const chosen = pickRandom(candidates);
      usedIds.add(chosen.id);
      const upgraded = tier === 'boss' && Math.random() < 0.35;
      picked.push(SHF.createCardInstance(chosen.id, upgraded, null, _getCardStar(chosen.id)));
    }

    return picked;
  }

  function rollNewRelic(run) {
    const owned = new Set(run.relics);
    const pool = Object.values(SHF.RELICS).filter((r) => r.rarity !== 'starter' && !owned.has(r.id));
    if (pool.length === 0) return null;
    return pickRandom(pool);
  }

  const SHOP_CARD_PRICES = {
    common: 25,
    rare: 40,
    epic: 65,
    legendary: 95,
    mythic: 140
  };

  function generateShopInventory(run) {
    const cards = rollCardChoices(run, 'elite', 4).map((c) => ({
      card: c,
      price: SHOP_CARD_PRICES[c.rarity] || 40,
      sold: false
    }));
    const relic = rollNewRelic(run);
    return {
      cards,
      relic: relic ? { relic, price: relic.rarity === 'mythic' ? 110 : 75, sold: false } : null,
      purgePrice: 35,
      purgedUsed: false
    };
  }

  function pickMysteryEvent(run) {
    const unseen = SHF.EVENTS.filter((e) => !run.seenEvents.includes(e.id));
    const pool = unseen.length > 0 ? unseen : SHF.EVENTS;
    const ev = pickRandom(pool);
    if (!run.seenEvents.includes(ev.id)) run.seenEvents.push(ev.id);
    return ev;
  }

  function saveRun(run) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SAVE_KEY, JSON.stringify(run));
      }
    } catch (_) {}
  }

  function loadRun() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SAVE_KEY);
        return raw ? JSON.parse(raw) : null;
      }
    } catch (_) {}
    return null;
  }

  function clearSavedRun() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(SAVE_KEY);
      }
    } catch (_) {}
  }

  function loadMeta() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(META_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch (_) {}
    return { runs: 0, victories: 0, bestAct: 1, history: [] };
  }

  function recordRunResult(run, victory) {
    const meta = loadMeta();
    meta.runs += 1;
    if (victory) meta.victories += 1;
    meta.bestAct = Math.max(meta.bestAct, run.act);
    meta.history.unshift({
      date: new Date().toLocaleDateString('zh-CN'),
      main: SHF.FACTIONS[run.mainFaction].name,
      ally: SHF.FACTIONS[run.allyFaction].name,
      act: run.act,
      battlesWon: run.battlesWon,
      victory
    });
    meta.history = meta.history.slice(0, 10);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(META_KEY, JSON.stringify(meta));
      }
    } catch (_) {}
    clearSavedRun();
    return meta;
  }

  SHF.DAILY_MUTATORS = DAILY_MUTATORS;
  SHF.Campaign = {
    createNewRun,
    getDailyTrialInfo,
    generateActMap,
    getAvailableNodes,
    findMapNode,
    rollCardChoices,
    rollNewRelic,
    generateShopInventory,
    pickMysteryEvent,
    saveRun,
    loadRun,
    clearSavedRun,
    loadMeta,
    recordRunResult,
    randInt
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SHF.Campaign;
  }
})(typeof window !== 'undefined' ? window : globalThis);
