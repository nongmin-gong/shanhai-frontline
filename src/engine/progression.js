/* Meta-Progression, Collection Awakening, Gacha, Talents & Quests Engine for 山海诡线 */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const PROFILE_KEY = 'shanhai_frontline_profile_v1';

  const STAR_SHARD_COST = { 1: 2, 2: 3, 3: 5, 4: 8 };

  const STAR_BONUS_DESC = {
    1: '已解锁（可加入战前王牌秘匣与远征卡池）',
    2: '精炼（单位生命+1 / 法术伤害+1）',
    3: '灵化（开局自动以强化版【+】登场）',
    4: '圣痕（单位攻击+1 / 回复理智+6，解锁流光边框）',
    5: '太初圆满（单位驭行费-1 / 法术召唤费-1）'
  };

  const TALENT_DEFS = {
    pillar_hp: {
      id: 'pillar_hp',
      name: '不周根基',
      maxLv: 5,
      baseCost: 40,
      step: 35,
      desc: '初始老家最大生命 +2/级'
    },
    mana_spring: {
      id: 'mana_spring',
      name: '灵枢初启',
      maxLv: 3,
      baseCost: 60,
      step: 60,
      desc: 'Lv1首回合+1当前灵力 / Lv2额外+1起手牌 / Lv3首回合最大灵力+1'
    },
    san_anchor: {
      id: 'san_anchor',
      name: '识海定锚',
      maxLv: 5,
      baseCost: 40,
      step: 35,
      desc: '战后自动回血 +1/级 且初始理智 +4/级'
    },
    market_vip: {
      id: 'market_vip',
      name: '鬼市贵客',
      maxLv: 4,
      baseCost: 45,
      step: 40,
      desc: '开局初始玄玉 +20/级'
    },
    vault_slots: {
      id: 'vault_slots',
      name: '王牌秘匣',
      maxLv: 2,
      baseCost: 70,
      step: 90,
      desc: '战前可携带的【王牌秘匣】卡槽 +1/级（1→3槽）'
    },
    fortune_star: {
      id: 'fortune_star',
      name: '祈愿福缘',
      maxLv: 4,
      baseCost: 50,
      step: 50,
      desc: '战斗与通关掉落灵韵与星辉尘 +20%/级'
    }
  };

  const QUEST_DEFS = [
    {
      id: 'q_first_blood',
      title: '初试锋芒',
      desc: '累计赢得 1 场战斗',
      target: 1,
      getProgress: (p) => p.stats.battlesWon || 0,
      rewards: { talismans: 2, essence: 30, dust: 20 }
    },
    {
      id: 'q_frontline_king',
      title: '界线霸主',
      desc: '累计抢占中央界线 10 次',
      target: 10,
      getProgress: (p) => p.stats.frontlinesCaptured || 0,
      rewards: { talismans: 2, essence: 40, dust: 40 }
    },
    {
      id: 'q_boss1',
      title: '斩蛇不周',
      desc: '击败第一境首领【相柳】',
      target: 1,
      getProgress: (p) => p.stats.boss1Slain || 0,
      rewards: { talismans: 3, essence: 60, dust: 40 }
    },
    {
      id: 'q_boss2',
      title: '破浪归墟',
      desc: '击败第二境首领【太古鲲鹏】',
      target: 1,
      getProgress: (p) => p.stats.boss2Slain || 0,
      rewards: { talismans: 4, essence: 90, dust: 60 }
    },
    {
      id: 'q_first_clear',
      title: '昆仑破晓',
      desc: '通关完整三境远征 1 次',
      target: 1,
      getProgress: (p) => p.stats.runsCleared || 0,
      rewards: { talismans: 6, essence: 120, dust: 150 }
    },
    {
      id: 'q_veteran',
      title: '百战神将',
      desc: '累计赢得 15 场战斗',
      target: 15,
      getProgress: (p) => p.stats.battlesWon || 0,
      rewards: { talismans: 4, essence: 80, dust: 80 }
    },
    {
      id: 'q_gacha_10',
      title: '初次问卦',
      desc: '累计唤灵抽卡 10 次',
      target: 10,
      getProgress: (p) => p.stats.totalPulls || 0,
      rewards: { talismans: 3, essence: 50, dust: 60 }
    },
    {
      id: 'q_collector_30',
      title: '山海图鉴',
      desc: '解锁至少 30 张不同卡牌',
      target: 30,
      getProgress: (_p, stats) => stats.owned,
      rewards: { talismans: 4, essence: 80, dust: 120 }
    },
    {
      id: 'q_star_awakener',
      title: '太初星辉',
      desc: '将任意 1 张卡牌觉醒至 3★ 或以上',
      target: 1,
      getProgress: (_p, stats) => stats.threeStarOrAbove,
      rewards: { talismans: 3, essence: 80, dust: 60 }
    }
  ];

  const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary', 'mythic'];

  const GACHA_BANNERS = {
    pangu_up: {
      id: 'pangu_up',
      name: '太初开天 · 盘古UP',
      short: '盘古 UP',
      featuredMythic: 'my_pangu_pillar',
      upLegendaries: ['kl_xuwangmu', 'dh_taotie_elder'],
      accent: '#52ffd9',
      subtitle: '神话出货 70% 为【盘古·开天不周尊】，昆仑/大荒传奇概率提升！'
    },
    cthulhu_up: {
      id: 'cthulhu_up',
      name: '拉莱耶苏醒 · 克苏鲁UP',
      short: '克苏鲁 UP',
      featuredMythic: 'my_cthulhu_dream',
      upLegendaries: ['rl_starspawn', 'cc_hastur_avatar'],
      accent: '#a882ff',
      subtitle: '神话出货 70% 为【克苏鲁·拉莱耶苏醒】，深渊/黄衣传奇概率提升！'
    },
    dijiang_up: {
      id: 'dijiang_up',
      name: '原初混沌 · 帝江UP',
      short: '帝江 UP',
      featuredMythic: 'my_dijiang_chaos',
      upLegendaries: ['dh_taotie_elder', 'cc_nyarlathotep'],
      accent: '#ff7ca0',
      subtitle: '神话出货 70% 为【帝江·原初六翼混沌】，大荒/秘教传奇概率提升！'
    }
  };

  const DAILY_BLESSING_REWARDS = { talismans: 2, essence: 35, dust: 30 };

  const SEVEN_DAY_REWARDS = [
    { day: 1, label: '初启赐福', talismans: 2, essence: 35, dust: 30 },
    { day: 2, label: '灵韵滋养', talismans: 2, essence: 60, dust: 40 },
    { day: 3, label: '星尘满匣', talismans: 3, essence: 50, dust: 80 },
    { day: 4, label: '双倍灵枢', talismans: 3, essence: 90, dust: 60 },
    { day: 5, label: '秘境星图', talismans: 4, essence: 80, dust: 100 },
    { day: 6, label: '太古遗辉', talismans: 5, essence: 110, dust: 120 },
    { day: 7, label: '十连星渊大礼!', talismans: 10, essence: 150, dust: 200, jackpot: true }
  ];

  const DAILY_TRIAL_REWARDS = { talismans: 4, essence: 80, dust: 100 };

  const COLLECTION_MILESTONES = [
    { id: 'cm_26', target: 26, rewards: { talismans: 2, dust: 60 } },
    { id: 'cm_32', target: 32, rewards: { talismans: 3, dust: 100 } },
    { id: 'cm_38', target: 38, rewards: { talismans: 5, dust: 150 } },
    { id: 'cm_45', target: 45, rewards: { talismans: 8, dust: 220 } },
    { id: 'cm_51', target: 51, rewards: { talismans: 12, dust: 400, essence: 200 } }
  ];

  let _cachedProfile = null;

  function _getStarterCardIds() {
    const ids = new Set();
    if (SHF.FACTIONS) {
      Object.values(SHF.FACTIONS).forEach((f) => {
        (f.starterMain || []).forEach((id) => ids.add(id));
        (f.starterAlly || []).forEach((id) => ids.add(id));
      });
    }
    return Array.from(ids);
  }

  function _createDefaultProfile() {
    const collection = {};
    _getStarterCardIds().forEach((id) => {
      collection[id] = { shards: 0, star: 1 };
    });

    const talents = {};
    Object.keys(TALENT_DEFS).forEach((k) => {
      talents[k] = 0;
    });

    return {
      version: 1,
      talismans: 12,
      dust: 120,
      essence: 80,
      pityLegendary: 0,
      pityMythic: 0,
      collection,
      loadout: [],
      talents,
      stats: {
        battlesWon: 0,
        frontlinesCaptured: 0,
        boss1Slain: 0,
        boss2Slain: 0,
        runsCleared: 0,
        totalPulls: 0,
        dailyClaims: 0
      },
      claimedQuests: {},
      claimedMilestones: {},
      lastDailyDate: '',
      dailyCycleCount: 0,
      lastDailyTrialDate: '',
      pullHistory: [],
      ascensionUnlocked: 0,
      selectedAscension: 0
    };
  }

  function _normalizeProfile(raw) {
    const base = _createDefaultProfile();
    const p = Object.assign({}, base, raw || {});
    p.collection = Object.assign({}, base.collection, (raw && raw.collection) || {});
    // Ensure all starter cards remain unlocked at >= 1★
    _getStarterCardIds().forEach((id) => {
      if (!p.collection[id] || p.collection[id].star < 1) {
        p.collection[id] = { shards: 0, star: 1 };
      }
    });
    p.talents = Object.assign({}, base.talents, (raw && raw.talents) || {});
    p.stats = Object.assign({}, base.stats, (raw && raw.stats) || {});
    p.stats.dailyClaims = Math.max(0, Number(p.stats.dailyClaims) || 0);
    p.claimedQuests = Object.assign({}, (raw && raw.claimedQuests) || {});
    p.claimedMilestones = Object.assign({}, (raw && raw.claimedMilestones) || {});
    p.lastDailyDate = typeof p.lastDailyDate === 'string' ? p.lastDailyDate : '';
    p.dailyCycleCount = Math.max(0, Math.floor(Number(p.dailyCycleCount) || 0));
    p.lastDailyTrialDate = typeof p.lastDailyTrialDate === 'string' ? p.lastDailyTrialDate : '';
    p.pullHistory = Array.isArray(p.pullHistory)
      ? p.pullHistory
          .filter((entry) => entry && typeof entry === 'object' && typeof entry.cardId === 'string')
          .slice(0, 60)
          .map((entry) => ({
            cardId: entry.cardId,
            cardName: typeof entry.cardName === 'string' ? entry.cardName : '',
            rarity: typeof entry.rarity === 'string' ? entry.rarity : 'common',
            bannerId: typeof entry.bannerId === 'string' ? entry.bannerId : 'pangu_up',
            pityTriggered: !!entry.pityTriggered,
            isNew: !!entry.isNew,
            ts: Number(entry.ts) || 0
          }))
      : [];
    p.loadout = Array.isArray(p.loadout)
      ? p.loadout.filter((id) => p.collection[id] && SHF.CARDS && SHF.CARDS[id] && SHF.CARDS[id].rarity !== 'token')
      : [];
    p.talismans = Math.max(0, Number(p.talismans) || 0);
    p.dust = Math.max(0, Number(p.dust) || 0);
    p.essence = Math.max(0, Number(p.essence) || 0);
    p.pityLegendary = Math.max(0, Number(p.pityLegendary) || 0);
    p.pityMythic = Math.max(0, Number(p.pityMythic) || 0);
    p.ascensionUnlocked = Math.max(0, Math.min(5, Number(p.ascensionUnlocked) || 0));
    p.selectedAscension = Math.max(0, Math.min(p.ascensionUnlocked, Number(p.selectedAscension) || 0));
    return p;
  }

  function getProfile() {
    if (_cachedProfile) return _cachedProfile;
    let loaded = null;
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (raw) loaded = JSON.parse(raw);
      }
    } catch (_) {}
    _cachedProfile = _normalizeProfile(loaded);
    saveProfile(_cachedProfile);
    return _cachedProfile;
  }

  function saveProfile(profile = null) {
    if (profile && profile !== _cachedProfile) {
      _cachedProfile = _normalizeProfile(profile);
    }
    if (!_cachedProfile) _cachedProfile = _createDefaultProfile();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(_cachedProfile));
      }
    } catch (_) {}
    return _cachedProfile;
  }

  function _getShardDustCost(rarity) {
    const meta = SHF.RARITY_META && SHF.RARITY_META[rarity];
    if (!meta) return 20;
    return Math.max(10, Math.round(meta.craftCost * 0.5));
  }

  function getCardStar(cardId) {
    const p = getProfile();
    const entry = p.collection[cardId];
    return entry ? entry.star : 0;
  }

  function getCardProgress(cardId) {
    const p = getProfile();
    const card = SHF.CARDS && SHF.CARDS[cardId];
    const entry = p.collection[cardId];
    if (!entry) {
      const craftCost = card && SHF.RARITY_META && SHF.RARITY_META[card.rarity]
        ? SHF.RARITY_META[card.rarity].craftCost
        : 0;
      return {
        owned: false,
        star: 0,
        shards: 0,
        nextShards: 0,
        dustUpgradeCost: craftCost
      };
    }

    const star = entry.star;
    const shards = entry.shards || 0;
    const nextShards = star < 5 ? STAR_SHARD_COST[star] : 0;
    const missing = star < 5 ? Math.max(0, nextShards - shards) : 0;
    const dustUpgradeCost = star < 5 && card
      ? missing * _getShardDustCost(card.rarity)
      : 0;

    return {
      owned: true,
      star,
      shards,
      nextShards,
      dustUpgradeCost
    };
  }

  function upgradeCardStar(cardId, useDust = false) {
    const p = getProfile();
    const entry = p.collection[cardId];
    if (!entry) return { ok: false, reason: '尚未解锁该卡牌' };
    if (entry.star >= 5) return { ok: false, reason: '已达到最高 5★' };

    const needed = STAR_SHARD_COST[entry.star];
    if (entry.shards >= needed) {
      entry.shards -= needed;
      entry.star += 1;
      saveProfile(p);
      return { ok: true, cardId, star: entry.star, usedDust: 0 };
    }

    if (!useDust) {
      return { ok: false, reason: '碎片不足' };
    }

    const prog = getCardProgress(cardId);
    if (p.dust < prog.dustUpgradeCost) {
      return { ok: false, reason: '星辉尘不足' };
    }

    p.dust -= prog.dustUpgradeCost;
    entry.shards = 0;
    entry.star += 1;
    saveProfile(p);
    return { ok: true, cardId, star: entry.star, usedDust: prog.dustUpgradeCost };
  }

  function craftCard(cardId) {
    const p = getProfile();
    const card = SHF.CARDS && SHF.CARDS[cardId];
    if (!card || card.rarity === 'token') return { ok: false, reason: '该卡牌不可合成' };
    if (p.collection[cardId]) return { ok: false, reason: '已拥有该卡牌' };

    const meta = SHF.RARITY_META[card.rarity];
    const cost = meta ? meta.craftCost : 40;
    if (p.dust < cost) return { ok: false, reason: '星辉尘不足' };

    p.dust -= cost;
    p.collection[cardId] = { shards: 0, star: 1 };
    saveProfile(p);
    return { ok: true, cardId, cost, star: 1 };
  }

  function getCollectionStats() {
    const p = getProfile();
    const collectible = SHF.getCollectibleCards ? SHF.getCollectibleCards() : [];
    let owned = 0;
    let totalStars = 0;
    let threeStarOrAbove = 0;
    let fiveStarCount = 0;
    const byRarity = {};
    RARITY_ORDER.forEach((r) => {
      byRarity[r] = { total: 0, owned: 0 };
    });

    collectible.forEach((c) => {
      if (byRarity[c.rarity]) byRarity[c.rarity].total += 1;
      const entry = p.collection[c.id];
      if (entry && entry.star >= 1) {
        owned += 1;
        totalStars += entry.star;
        if (entry.star >= 3) threeStarOrAbove += 1;
        if (entry.star >= 5) fiveStarCount += 1;
        if (byRarity[c.rarity]) byRarity[c.rarity].owned += 1;
      }
    });

    return {
      total: collectible.length,
      owned,
      totalStars,
      maxStars: collectible.length * 5,
      threeStarOrAbove,
      fiveStarCount,
      byRarity
    };
  }

  function _rollRarityWeighted() {
    const weights = RARITY_ORDER.map((r) => ({
      rarity: r,
      weight: (SHF.RARITY_META && SHF.RARITY_META[r] && SHF.RARITY_META[r].weight) || 0
    }));
    const total = weights.reduce((acc, w) => acc + w.weight, 0);
    let roll = Math.random() * total;
    for (const w of weights) {
      roll -= w.weight;
      if (roll <= 0) return w.rarity;
    }
    return 'common';
  }

  function _pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function _pickGachaCard(allCollectible, rarity, banner) {
    const pool = allCollectible.filter((c) => c.rarity === rarity);
    if (pool.length === 0) return _pickRandom(allCollectible);

    if (rarity === 'mythic' && banner && banner.featuredMythic) {
      const featured = pool.find((c) => c.id === banner.featuredMythic);
      const others = pool.filter((c) => c.id !== banner.featuredMythic);
      if (featured) {
        if (others.length === 0 || Math.random() < 0.7) return featured;
        return _pickRandom(others);
      }
    }

    if (rarity === 'legendary' && banner && Array.isArray(banner.upLegendaries) && banner.upLegendaries.length > 0) {
      const upPool = pool.filter((c) => banner.upLegendaries.includes(c.id));
      if (upPool.length > 0 && Math.random() < 0.65) {
        return _pickRandom(upPool);
      }
    }

    return _pickRandom(pool);
  }

  function rollGacha(count = 1, bannerId = 'pangu_up') {
    const p = getProfile();
    const banner = (bannerId && GACHA_BANNERS[bannerId]) || null;
    const pulls = Math.max(1, Math.floor(count));
    if (p.talismans < pulls) {
      return {
        ok: false,
        reason: '唤灵符不足',
        results: [],
        maxRarity: 'common',
        totalDustGained: 0
      };
    }

    p.talismans -= pulls;
    const allCollectible = SHF.getCollectibleCards();
    const results = [];
    let totalDustGained = 0;
    let maxRank = 0;
    let maxRarity = 'common';
    let hasEpicPlusInTen = false;

    for (let i = 0; i < pulls; i++) {
      if (i % 10 === 0) hasEpicPlusInTen = false;

      p.pityLegendary += 1;
      p.pityMythic += 1;
      p.stats.totalPulls = (p.stats.totalPulls || 0) + 1;

      let rarity = null;
      let pityTriggered = false;

      if (p.pityMythic >= 60) {
        rarity = 'mythic';
        pityTriggered = 'mythic';
      } else if (p.pityLegendary >= 30) {
        const legW = SHF.RARITY_META.legendary.weight;
        const mythW = SHF.RARITY_META.mythic.weight;
        rarity = Math.random() < mythW / (legW + mythW) ? 'mythic' : 'legendary';
        pityTriggered = 'legendary';
      } else {
        rarity = _rollRarityWeighted();
      }

      if (RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf('epic')) {
        hasEpicPlusInTen = true;
      }

      // 10-pull guarantee: if none of the 10 pulls are epic+, upgrade the 10th pull to epic
      if (pulls >= 10 && i % 10 === 9 && !hasEpicPlusInTen) {
        rarity = 'epic';
        hasEpicPlusInTen = true;
        if (!pityTriggered) pityTriggered = 'tenPull';
      }

      if (rarity === 'mythic') {
        p.pityMythic = 0;
        p.pityLegendary = 0;
      } else if (rarity === 'legendary') {
        p.pityLegendary = 0;
      }

      const card = _pickGachaCard(allCollectible, rarity, banner);
      const dupeDust = SHF.RARITY_META[rarity].dupeDust;

      let isNew = false;
      let prevStar = 0;
      let newStar = 1;
      let autoStarred = false;
      let dustGained = 0;

      const existing = p.collection[card.id];
      if (!existing) {
        p.collection[card.id] = { shards: 0, star: 1 };
        isNew = true;
        prevStar = 0;
        newStar = 1;
      } else if (existing.star < 5) {
        prevStar = existing.star;
        existing.shards += 1;
        while (existing.star < 5 && existing.shards >= STAR_SHARD_COST[existing.star]) {
          existing.shards -= STAR_SHARD_COST[existing.star];
          existing.star += 1;
          autoStarred = true;
        }
        newStar = existing.star;
        dustGained = Math.floor(dupeDust / 2);
        p.dust += dustGained;
      } else {
        prevStar = 5;
        newStar = 5;
        dustGained = dupeDust;
        p.dust += dustGained;
      }

      totalDustGained += dustGained;
      const rank = SHF.RARITY_META[rarity].rank;
      if (rank > maxRank) {
        maxRank = rank;
        maxRarity = rarity;
      }

      if (!Array.isArray(p.pullHistory)) p.pullHistory = [];
      p.pullHistory.unshift({
        cardId: card.id,
        cardName: card.name,
        rarity,
        bannerId: banner ? banner.id : 'pangu_up',
        pityTriggered: !!pityTriggered,
        isNew,
        ts: Date.now()
      });
      if (p.pullHistory.length > 60) {
        p.pullHistory.length = 60;
      }

      results.push({
        card,
        rarity,
        isNew,
        prevStar,
        newStar,
        autoStarred,
        dustGained,
        pityTriggered
      });
    }

    saveProfile(p);
    return {
      ok: true,
      bannerId: banner ? banner.id : null,
      results,
      maxRarity,
      totalDustGained
    };
  }

  function getPullHistory() {
    const p = getProfile();
    return Array.isArray(p.pullHistory) ? p.pullHistory.map((item) => ({ ...item })) : [];
  }

  function getLoadoutLimit() {
    const p = getProfile();
    return Math.min(3, 1 + (p.talents.vault_slots || 0));
  }

  function toggleLoadoutCard(cardId) {
    const p = getProfile();
    const idx = p.loadout.indexOf(cardId);
    if (idx >= 0) {
      p.loadout.splice(idx, 1);
      saveProfile(p);
      return { ok: true, equipped: false, loadout: [...p.loadout] };
    }

    if (!p.collection[cardId]) {
      return { ok: false, reason: '尚未解锁该卡牌' };
    }
    const card = SHF.CARDS && SHF.CARDS[cardId];
    if (!card || card.rarity === 'token') {
      return { ok: false, reason: '该卡牌不可放入秘匣' };
    }
    const limit = getLoadoutLimit();
    if (p.loadout.length >= limit) {
      return { ok: false, reason: `王牌秘匣已满（上限 ${limit} 张）` };
    }

    p.loadout.push(cardId);
    saveProfile(p);
    return { ok: true, equipped: true, loadout: [...p.loadout] };
  }

  function getTalentCost(talentId) {
    const p = getProfile();
    const def = TALENT_DEFS[talentId];
    if (!def) return null;
    const lv = p.talents[talentId] || 0;
    if (lv >= def.maxLv) return null;
    return def.baseCost + lv * def.step;
  }

  function upgradeTalent(talentId) {
    const p = getProfile();
    const def = TALENT_DEFS[talentId];
    if (!def) return { ok: false, reason: '未知天赋' };
    const lv = p.talents[talentId] || 0;
    if (lv >= def.maxLv) return { ok: false, reason: '已满级' };

    const cost = getTalentCost(talentId);
    if (p.essence < cost) return { ok: false, reason: '灵韵不足' };

    p.essence -= cost;
    p.talents[talentId] = lv + 1;
    saveProfile(p);
    return { ok: true, talentId, level: lv + 1, cost };
  }

  function recordStat(key, delta = 1) {
    const p = getProfile();
    p.stats[key] = (p.stats[key] || 0) + delta;
    saveProfile(p);
    return p.stats[key];
  }

  function getQuests() {
    const p = getProfile();
    const colStats = getCollectionStats();
    return QUEST_DEFS.map((q) => {
      const rawProgress = q.getProgress(p, colStats);
      const progress = Math.min(q.target, rawProgress);
      const completed = rawProgress >= q.target;
      const claimed = !!p.claimedQuests[q.id];
      return {
        id: q.id,
        title: q.title,
        desc: q.desc,
        target: q.target,
        progress,
        completed,
        claimed,
        claimable: completed && !claimed,
        rewards: { ...q.rewards }
      };
    });
  }

  function _grantRewards(profile, rewards) {
    if (!rewards) return;
    profile.talismans += rewards.talismans || 0;
    profile.essence += rewards.essence || 0;
    profile.dust += rewards.dust || 0;
  }

  function _getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function canClaimDailyBlessing() {
    const p = getProfile();
    return p.lastDailyDate !== _getTodayStr();
  }

  function getDailyLoginStatus() {
    const p = getProfile();
    const canClaim = canClaimDailyBlessing();
    const cycleCount = p.dailyCycleCount || 0;
    const claimedDaysInCycle = cycleCount % SEVEN_DAY_REWARDS.length;
    const nextDay = claimedDaysInCycle + 1;
    const allSevenClaimedToday = !canClaim && cycleCount > 0 && claimedDaysInCycle === 0;

    const days = SEVEN_DAY_REWARDS.map((d) => {
      let status = 'locked';
      if (allSevenClaimedToday || d.day <= claimedDaysInCycle) {
        status = 'claimed';
      } else if (canClaim && d.day === nextDay) {
        status = 'today';
      }
      return { ...d, status };
    });

    return {
      canClaim,
      nextDay,
      claimedDaysInCycle,
      totalClaims: p.stats.dailyClaims || 0,
      days
    };
  }

  function claimDailyBlessing() {
    const p = getProfile();
    const today = _getTodayStr();
    if (p.lastDailyDate === today) {
      return { ok: false, reason: '今日星辉赐福已领取，明日再来' };
    }
    const idx = (p.dailyCycleCount || 0) % SEVEN_DAY_REWARDS.length;
    const def = SEVEN_DAY_REWARDS[idx];
    const rewards = {
      talismans: def.talismans,
      essence: def.essence,
      dust: def.dust
    };
    p.lastDailyDate = today;
    p.dailyCycleCount = (p.dailyCycleCount || 0) + 1;
    _grantRewards(p, rewards);
    p.stats.dailyClaims = (p.stats.dailyClaims || 0) + 1;
    saveProfile(p);
    return {
      ok: true,
      day: def.day,
      rewards,
      label: def.label,
      jackpot: !!def.jackpot
    };
  }

  function canClaimDailyTrialReward() {
    const p = getProfile();
    return p.lastDailyTrialDate !== _getTodayStr();
  }

  function claimDailyTrialReward() {
    const p = getProfile();
    if (!canClaimDailyTrialReward()) {
      return { ok: false, reason: '今日试炼首通奖励已领取' };
    }
    p.lastDailyTrialDate = _getTodayStr();
    const rewards = { ...DAILY_TRIAL_REWARDS };
    _grantRewards(p, rewards);
    saveProfile(p);
    return { ok: true, rewards };
  }

  function getCollectionMilestones() {
    const p = getProfile();
    const colStats = getCollectionStats();
    return COLLECTION_MILESTONES.map((m) => {
      const completed = colStats.owned >= m.target;
      const claimed = !!p.claimedMilestones[m.id];
      return {
        id: m.id,
        target: m.target,
        owned: colStats.owned,
        completed,
        claimed,
        claimable: completed && !claimed,
        rewards: { ...m.rewards }
      };
    });
  }

  function claimCollectionMilestone(milestoneId) {
    const p = getProfile();
    const milestone = getCollectionMilestones().find((m) => m.id === milestoneId);
    if (!milestone) return { ok: false, reason: '图鉴里程碑不存在' };
    if (milestone.claimed) return { ok: false, reason: '宝箱已领取' };
    if (!milestone.completed) return { ok: false, reason: '尚未达成解锁条件' };

    p.claimedMilestones[milestoneId] = true;
    _grantRewards(p, milestone.rewards);
    saveProfile(p);
    return { ok: true, milestoneId, rewards: { ...milestone.rewards } };
  }

  function getClaimableMilestoneCount() {
    return getCollectionMilestones().filter((m) => m.claimable).length;
  }

  function claimQuest(questId) {
    const p = getProfile();
    const quest = getQuests().find((q) => q.id === questId);
    if (!quest) return { ok: false, reason: '任务不存在' };
    if (quest.claimed) return { ok: false, reason: '奖励已领取' };
    if (!quest.completed) return { ok: false, reason: '尚未达成条件' };

    p.claimedQuests[questId] = true;
    _grantRewards(p, quest.rewards);
    saveProfile(p);

    return { ok: true, questId, rewards: { ...quest.rewards } };
  }

  function getClaimableQuestCount() {
    return getQuests().filter((q) => q.claimable).length;
  }

  function setAscension(lv) {
    const p = getProfile();
    const target = Math.floor(Number(lv) || 0);
    if (target < 0 || target > p.ascensionUnlocked) {
      return { ok: false, reason: '尚未解锁该蚀境难度' };
    }
    p.selectedAscension = target;
    saveProfile(p);
    return { ok: true, selectedAscension: target };
  }

  function awardBattleRewards(tier = 'normal', act = 1, isFinalClear = false) {
    const p = getProfile();
    const asc = p.selectedAscension || 0;
    const fortuneLv = p.talents.fortune_star || 0;
    const fortuneMult = 1 + fortuneLv * 0.2;
    const ascMult = 1 + asc * 0.15;

    let baseTalismans = 1;
    let baseEssence = 10 + act * 4;
    let baseDust = 8 + act * 3;

    if (tier === 'elite') {
      baseTalismans = 2;
      baseEssence = 22 + act * 6;
      baseDust = 18 + act * 5;
    } else if (tier === 'boss') {
      baseTalismans = 3 + (isFinalClear ? 4 : 0) + (asc >= 3 ? 1 : 0);
      baseEssence = 35 + act * 10 + (isFinalClear ? 45 : 0);
      baseDust = 30 + act * 8 + (isFinalClear ? 40 : 0);
    }

    const talismans = baseTalismans;
    const essence = Math.round(baseEssence * ascMult * fortuneMult);
    const dust = Math.round(baseDust * ascMult * fortuneMult);

    p.talismans += talismans;
    p.essence += essence;
    p.dust += dust;

    // Update progression statistics & ascension unlocks
    p.stats.battlesWon = (p.stats.battlesWon || 0) + 1;
    if (tier === 'boss' && act === 1) {
      p.stats.boss1Slain = (p.stats.boss1Slain || 0) + 1;
    } else if (tier === 'boss' && act === 2) {
      p.stats.boss2Slain = (p.stats.boss2Slain || 0) + 1;
    }
    if (isFinalClear) {
      p.stats.runsCleared = (p.stats.runsCleared || 0) + 1;
      if (asc >= p.ascensionUnlocked && p.ascensionUnlocked < 5) {
        p.ascensionUnlocked += 1;
      }
    }

    saveProfile(p);
    return { talismans, essence, dust };
  }

  function awardDefeatConsolation(battlesWon = 0, act = 1) {
    const p = getProfile();
    const fortuneMult = 1 + (p.talents.fortune_star || 0) * 0.2;
    const essence = Math.round((12 + battlesWon * 7 + (act - 1) * 10) * fortuneMult);
    const dust = Math.round((8 + battlesWon * 4) * fortuneMult);
    p.essence += essence;
    p.dust += dust;
    saveProfile(p);
    return { essence, dust };
  }

  SHF.Progression = {
    PROFILE_KEY,
    STAR_SHARD_COST,
    STAR_BONUS_DESC,
    TALENT_DEFS,
    QUEST_DEFS,
    GACHA_BANNERS,
    DAILY_BLESSING_REWARDS,
    SEVEN_DAY_REWARDS,
    DAILY_TRIAL_REWARDS,
    COLLECTION_MILESTONES,
    getProfile,
    saveProfile,
    getCardProgress,
    getCardStar,
    upgradeCardStar,
    craftCard,
    getCollectionStats,
    rollGacha,
    getPullHistory,
    getLoadoutLimit,
    toggleLoadoutCard,
    getTalentCost,
    upgradeTalent,
    recordStat,
    canClaimDailyBlessing,
    getDailyLoginStatus,
    claimDailyBlessing,
    canClaimDailyTrialReward,
    claimDailyTrialReward,
    getCollectionMilestones,
    claimCollectionMilestone,
    getClaimableMilestoneCount,
    getQuests,
    claimQuest,
    getClaimableQuestCount,
    setAscension,
    awardBattleRewards,
    awardDefeatConsolation
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SHF.Progression;
  }
})(typeof window !== 'undefined' ? window : globalThis);
