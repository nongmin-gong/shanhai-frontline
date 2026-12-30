/* Act Definitions, Enemy Commanders & Bosses for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const ACTS = [
    {
      act: 1,
      name: '第一境 · 不周残墟',
      subtitle: '倾颓的天柱之下，山海妖兽正被旧日黑雾吞噬',
      themeColor: '#38b596',
      bossId: 'boss_xiangliu',
      normalPool: ['en_mountain_bandits', 'en_coastal_deep', 'en_corrupted_hunters'],
      elitePool: ['el_xingtian_remnant', 'el_dagon_vanguard']
    },
    {
      act: 2,
      name: '第二境 · 归墟海眼',
      subtitle: '无底之谷连接拉莱耶沉渊，巨影在黑潮中翻涌',
      themeColor: '#7c62e8',
      bossId: 'boss_kunpeng',
      normalPool: ['en_abyss_swarm', 'en_carcosa_troupe', 'en_sunken_artillery'],
      elitePool: ['el_shoggoth_nest', 'el_tindalos_pack']
    },
    {
      act: 3,
      name: '第三境 · 昆仑裂穹',
      subtitle: '天庭崩解于混沌笛音，盲目痴愚之核占据苍穹',
      themeColor: '#d94d38',
      bossId: 'boss_azathoth_dijiang',
      normalPool: ['en_fallen_celestials', 'en_outer_heralds'],
      elitePool: ['el_nyarla_court', 'el_taotie_avatar']
    }
  ];

  const ENCOUNTERS = {
    // ==================== ACT 1 NORMAL ====================
    en_mountain_bandits: {
      id: 'en_mountain_bandits',
      name: '不周山魅群',
      title: '迷雾前哨',
      tier: 'normal',
      act: 1,
      hqHp: 14,
      startKredits: 1,
      artId: 'luwu',
      passiveName: '山岚迷阵',
      passiveDesc: '第 2 回合开始时，在敌方后阵召唤 1 只【山鬼巡卒】。',
      passiveHook: { type: 'turnSummon', turn: 2, cardId: 'tok_shan_spirit' },
      rewardGold: [24, 32],
      deck: [
        'tok_shan_spirit', 'tok_shan_spirit', 'tok_shan_spirit',
        'en_corrupted_boar', 'en_corrupted_boar',
        'dh_qiongqi_cub', 'dh_qiongqi_cub',
        'kl_spirit_archer', 'dh_taotie_whelp',
        'kl_qinglong_guard', 'dh_blood_rush', 'kl_kunlun_thunder'
      ]
    },
    en_coastal_deep: {
      id: 'en_coastal_deep',
      name: '东海深潜哨队',
      title: '黑潮先遣',
      tier: 'normal',
      act: 1,
      hqHp: 15,
      startKredits: 1,
      artId: 'deepone',
      passiveName: '腥潮侵蚀',
      passiveDesc: '敌方每第 2 回合结束使你损失 4 点理智。',
      passiveHook: { type: 'everyNTurnsSan', interval: 2, amount: 4 },
      rewardGold: [26, 34],
      deck: [
        'rl_deep_one', 'rl_deep_one', 'rl_deep_one',
        'tok_tentacle', 'tok_tentacle',
        'rl_byakhee', 'rl_byakhee',
        'rl_dagon_priest', 'rl_shoggoth_spawn',
        'rl_abyssal_tide', 'rl_tentacle_snare', 'en_corrupted_boar'
      ]
    },
    en_corrupted_hunters: {
      id: 'en_corrupted_hunters',
      name: '青丘蚀影猎团',
      title: '林间伏兵',
      tier: 'normal',
      act: 1,
      hqHp: 15,
      startKredits: 1,
      artId: 'jiuwei',
      passiveName: '孤影伏击',
      passiveDesc: '战斗开始时，敌方后阵已潜伏 1 只【山鬼巡卒】。',
      passiveHook: { type: 'startSummon', cardId: 'tok_shan_spirit' },
      rewardGold: [26, 35],
      deck: [
        'dh_jiuwei_stalker', 'dh_jiuwei_stalker',
        'cc_tindalos_pup', 'cc_tindalos_pup',
        'dh_qiongqi_cub', 'dh_qiongqi_cub',
        'kl_bifang', 'dh_xingtian_guard',
        'cc_nameless_cultist', 'dh_wild_roar', 'kl_kunlun_thunder', 'dh_taotie_whelp'
      ]
    },

    // ==================== ACT 1 ELITE ====================
    el_xingtian_remnant: {
      id: 'el_xingtian_remnant',
      name: '狂化刑天残部',
      title: '凶煞精英 · 断首战神',
      tier: 'elite',
      act: 1,
      hqHp: 19,
      startKredits: 2,
      artId: 'xingtian',
      passiveName: '猛志固常在',
      passiveDesc: '敌方控制中央界线时，敌方所有前线单位获得 +1/+0；每 3 回合召唤 1 只【穷奇残影】。',
      passiveHook: { type: 'frontlineAtkAndSummon', interval: 3, cardId: 'tok_qiongqi_echo' },
      rewardGold: [45, 58],
      deck: [
        'dh_xingtian_guard', 'dh_xingtian_guard',
        'dh_taotie_whelp', 'dh_taotie_whelp',
        'dh_qiongqi_cub', 'dh_qiongqi_cub',
        'dh_xingtian_axe', 'dh_jiuwei_stalker',
        'dh_wild_roar', 'dh_blood_rush', 'en_corrupted_boar', 'kl_bifang'
      ]
    },
    el_dagon_vanguard: {
      id: 'el_dagon_vanguard',
      name: '达贡祭祀舰队',
      title: '凶煞精英 · 潮汐咒炮',
      tier: 'elite',
      act: 1,
      hqHp: 18,
      startKredits: 2,
      artId: 'starspawn',
      passiveName: '深海炮鸣',
      passiveDesc: '每场战斗开局敌方后阵自带 1 只【深渊触须】，且每 2 回合玩家理智 -5。',
      passiveHook: { type: 'startSummonAndSan', cardId: 'tok_tentacle', interval: 2, amount: 5 },
      rewardGold: [45, 58],
      deck: [
        'rl_deep_one', 'rl_deep_one',
        'rl_dagon_priest', 'rl_dagon_priest',
        'rl_shoggoth_spawn', 'rl_shoggoth_spawn',
        'rl_byakhee', 'rl_deep_tyrant',
        'rl_abyssal_tide', 'rl_tentacle_snare', 'en_void_cannon', 'kl_luwu'
      ]
    },

    // ==================== ACT 1 BOSS ====================
    boss_xiangliu: {
      id: 'boss_xiangliu',
      name: '相柳 · 深渊九首',
      title: '第一境境主 · 共工毒臣',
      tier: 'boss',
      act: 1,
      hqHp: 24,
      startKredits: 2,
      artId: 'xiangliu',
      passiveName: '九首毒泽',
      passiveDesc: '每第 2 回合开始在敌方后阵滋生 1 只咒炮【相柳毒首】，攻击会持续侵蚀你的理智！',
      passiveHook: { type: 'everyNTurnsSummon', interval: 2, cardId: 'tok_hydra_head' },
      rewardGold: [75, 90],
      deck: [
        'tok_hydra_head', 'tok_hydra_head',
        'rl_shoggoth_spawn', 'rl_shoggoth_spawn',
        'rl_deep_one', 'rl_deep_one',
        'dh_taotie_whelp', 'dh_xingtian_guard',
        'rl_dagon_priest', 'rl_abyssal_tide',
        'rl_tentacle_snare', 'dh_wild_roar', 'en_corrupted_boar', 'rl_byakhee'
      ]
    },

    // ==================== ACT 2 NORMAL ====================
    en_abyss_swarm: {
      id: 'en_abyss_swarm',
      name: '归墟触渊狂潮',
      title: '无底暗流',
      tier: 'normal',
      act: 2,
      hqHp: 20,
      startKredits: 2,
      artId: 'shoggoth',
      passiveName: '无尽触腕',
      passiveDesc: '敌方第 1 回合开局自带 1 只【深渊触须】。',
      passiveHook: { type: 'startSummon', cardId: 'tok_tentacle' },
      rewardGold: [32, 42],
      deck: [
        'rl_deep_one', 'rl_deep_one', 'rl_deep_one',
        'rl_shoggoth_spawn', 'rl_shoggoth_spawn',
        'rl_byakhee', 'rl_byakhee',
        'rl_deep_tyrant', 'rl_shoggoth_lord',
        'rl_abyssal_tide', 'rl_tentacle_snare', 'en_guixu_leviathan'
      ]
    },
    en_carcosa_troupe: {
      id: 'en_carcosa_troupe',
      name: '黄衣巡演剧团',
      title: '苍白歌者',
      tier: 'normal',
      act: 2,
      hqHp: 19,
      startKredits: 2,
      artId: 'hastur',
      passiveName: '诡异剧幕',
      passiveDesc: '敌方每 2 回合随机压制 1 名无镇守的己方前线单位，并使理智 -4。',
      passiveHook: { type: 'everyNTurnsSan', interval: 2, amount: 4 },
      rewardGold: [34, 44],
      deck: [
        'cc_nameless_cultist', 'cc_nameless_cultist',
        'cc_tindalos_pup', 'cc_tindalos_pup',
        'cc_pallid_mask', 'cc_pallid_mask',
        'cc_carcosa_chorus', 'cc_tindalos_alpha',
        'cc_yellow_whisper', 'cc_yellow_whisper',
        'en_void_cannon', 'rl_mi_go'
      ]
    },
    en_sunken_artillery: {
      id: 'en_sunken_artillery',
      name: '沉渊星陨炮阵',
      title: '远程封锁',
      tier: 'normal',
      act: 2,
      hqHp: 20,
      startKredits: 2,
      artId: 'bifang',
      passiveName: '炮火覆盖',
      passiveDesc: '开局敌方后阵存在 1 名【青龙禁卫】镇守护卫炮台。',
      passiveHook: { type: 'startSummon', cardId: 'kl_qinglong_guard' },
      rewardGold: [34, 44],
      deck: [
        'en_void_cannon', 'en_void_cannon',
        'kl_bifang', 'kl_bifang',
        'kl_luwu', 'kl_luwu',
        'en_guixu_leviathan', 'kl_baihu',
        'kl_kunlun_thunder', 'rl_dagon_priest', 'cc_pallid_mask', 'dh_jiuwei_stalker'
      ]
    },

    // ==================== ACT 2 ELITE ====================
    el_shoggoth_nest: {
      id: 'el_shoggoth_nest',
      name: '原质修格斯母巢',
      title: '凶煞精英 · 泰克利利',
      tier: 'elite',
      act: 2,
      hqHp: 24,
      startKredits: 2,
      artId: 'shoggoth',
      passiveName: '原生质分裂',
      passiveDesc: '每第 2 回合开始在敌方后阵召唤 1 只【深渊触须】，且所有敌方巨神额外拥有 +0/+1。',
      passiveHook: { type: 'everyNTurnsSummon', interval: 2, cardId: 'tok_tentacle' },
      rewardGold: [55, 70],
      deck: [
        'rl_shoggoth_spawn', 'rl_shoggoth_spawn',
        'rl_shoggoth_lord', 'rl_shoggoth_lord',
        'en_guixu_leviathan', 'en_guixu_leviathan',
        'rl_deep_one', 'rl_deep_one',
        'rl_dagon_priest', 'rl_abyssal_tide', 'rl_starspawn', 'rl_tentacle_snare'
      ]
    },
    el_tindalos_pack: {
      id: 'el_tindalos_pack',
      name: '廷达罗斯折角猎群',
      title: '凶煞精英 · 维度猎手',
      tier: 'elite',
      act: 2,
      hqHp: 22,
      startKredits: 3,
      artId: 'tindalos',
      passiveName: '尖角突袭',
      passiveDesc: '开局敌方后阵即有一只【廷达罗斯裂角犬】随时跃入前线！',
      passiveHook: { type: 'startSummon', cardId: 'cc_tindalos_pup' },
      rewardGold: [55, 70],
      deck: [
        'cc_tindalos_pup', 'cc_tindalos_pup',
        'cc_tindalos_alpha', 'cc_tindalos_alpha',
        'dh_qiongqi_lord', 'rl_mi_go', 'rl_byakhee', 'rl_byakhee',
        'cc_yellow_whisper', 'dh_blood_rush', 'en_void_cannon', 'dh_jiuwei_stalker'
      ]
    },

    // ==================== ACT 2 BOSS ====================
    boss_kunpeng: {
      id: 'boss_kunpeng',
      name: '鲲鹏 · 拉莱耶巨影',
      title: '第二境境主 · 北冥沉渊主宰',
      tier: 'boss',
      act: 2,
      hqHp: 28,
      startKredits: 3,
      artId: 'kunpeng',
      passiveName: '垂天冥翼',
      passiveDesc: '每第 3 回合开始召唤 1 只迅袭翼魇【归墟冥鲲影】，且所有敌方翼魇登场时使你损失 4 点理智！',
      passiveHook: { type: 'everyNTurnsSummon', interval: 3, cardId: 'tok_kunpeng_fin' },
      rewardGold: [95, 115],
      deck: [
        'tok_kunpeng_fin', 'tok_kunpeng_fin',
        'en_guixu_leviathan', 'en_guixu_leviathan',
        'rl_starspawn', 'rl_byakhee', 'rl_byakhee',
        'rl_shoggoth_lord', 'rl_dagon_priest',
        'en_void_cannon', 'rl_abyssal_tide', 'rl_tentacle_snare',
        'kl_yinglong', 'rl_deep_tyrant'
      ]
    },

    // ==================== ACT 3 NORMAL ====================
    en_fallen_celestials: {
      id: 'en_fallen_celestials',
      name: '堕落昆仑天军',
      title: '疯魔仙卫',
      tier: 'normal',
      act: 3,
      hqHp: 24,
      startKredits: 3,
      artId: 'yinglong',
      passiveName: '破碎天规',
      passiveDesc: '开局自带 1 名【陆吾镇岳】护卫祭坛。',
      passiveHook: { type: 'startSummon', cardId: 'kl_luwu' },
      rewardGold: [42, 54],
      deck: [
        'en_fallen_xian', 'en_fallen_xian',
        'kl_baihu', 'kl_xuanwu', 'kl_yinglong',
        'kl_bifang', 'kl_bifang', 'kl_luwu',
        'kl_kunlun_thunder', 'kl_kunlun_thunder', 'dh_xingtian_axe', 'en_void_cannon'
      ]
    },
    en_outer_heralds: {
      id: 'en_outer_heralds',
      name: '外神传道使团',
      title: '星渊回响',
      tier: 'normal',
      act: 3,
      hqHp: 24,
      startKredits: 3,
      artId: 'nyarla',
      passiveName: '星辰正位',
      passiveDesc: '每第 2 回合开始使玩家损失 6 点理智。',
      passiveHook: { type: 'everyNTurnsSan', interval: 2, amount: 6 },
      rewardGold: [42, 54],
      deck: [
        'tok_chaos_flute', 'tok_chaos_flute',
        'cc_nyarlathotep', 'cc_pallid_mask', 'cc_tindalos_alpha',
        'rl_starspawn', 'rl_mi_go', 'en_void_cannon', 'en_void_cannon',
        'cc_yellow_whisper', 'rl_abyssal_tide', 'rl_shoggoth_spawn'
      ]
    },

    // ==================== ACT 3 ELITE ====================
    el_nyarla_court: {
      id: 'el_nyarla_court',
      name: '奈亚拉托提普百面仪仗',
      title: '凶煞精英 · 伏行之混沌',
      tier: 'elite',
      act: 3,
      hqHp: 27,
      startKredits: 3,
      artId: 'nyarla',
      passiveName: '千面幻戏',
      passiveDesc: '开局自带 1 只【盲目魔笛灵】，每第 3 回合再召唤 1 只。',
      passiveHook: { type: 'startAndIntervalSummon', cardId: 'tok_chaos_flute', interval: 3 },
      rewardGold: [65, 85],
      deck: [
        'cc_nyarlathotep', 'cc_hastur_avatar',
        'cc_tindalos_alpha', 'cc_tindalos_alpha',
        'cc_pallid_mask', 'cc_carcosa_chorus',
        'en_void_cannon', 'en_void_cannon',
        'cc_yellow_whisper', 'rl_mi_go', 'en_fallen_xian', 'tok_chaos_flute'
      ]
    },
    el_taotie_avatar: {
      id: 'el_taotie_avatar',
      name: '四凶合相 · 饕餮吞天',
      title: '凶煞精英 · 灭世饥荒',
      tier: 'elite',
      act: 3,
      hqHp: 28,
      startKredits: 3,
      artId: 'taotie',
      passiveName: '吞山食海',
      passiveDesc: '敌方控制中央界线时，敌方前线所有单位获得 +1/+0，每 3 回合召唤【穷奇残影】。',
      passiveHook: { type: 'frontlineAtkAndSummon', interval: 3, cardId: 'tok_qiongqi_echo' },
      rewardGold: [65, 85],
      deck: [
        'dh_taotie_elder', 'dh_zhuyin',
        'dh_qiongqi_lord', 'dh_qiongqi_lord',
        'dh_xingtian_axe', 'dh_xingtian_guard', 'dh_xingtian_guard',
        'dh_taotie_whelp', 'dh_wild_roar', 'dh_blood_rush', 'en_fallen_xian', 'kl_baihu'
      ]
    },

    // ==================== ACT 3 FINAL BOSS ====================
    boss_azathoth_dijiang: {
      id: 'boss_azathoth_dijiang',
      name: '帝江 · 盲目痴愚之核',
      title: '终极境主 · 天山六翼混沌核',
      tier: 'boss',
      act: 3,
      hqHp: 34,
      startKredits: 3,
      artId: 'azathoth',
      passiveName: '浑沌无面 · 魔笛永奏',
      passiveDesc: '开局伴生【盲目魔笛灵】；每第 2 回合在敌方后阵召唤【盲目魔笛灵】并震慑全场使你损失 5 点理智！',
      passiveHook: { type: 'finalBossChaos', interval: 2, cardId: 'tok_chaos_flute', sanLoss: 5 },
      rewardGold: [150, 150],
      deck: [
        'tok_chaos_flute', 'tok_chaos_flute',
        'en_void_cannon', 'en_void_cannon',
        'en_fallen_xian', 'en_fallen_xian',
        'rl_starspawn', 'cc_hastur_avatar',
        'dh_taotie_elder', 'dh_zhuyin',
        'cc_tindalos_alpha', 'kl_yinglong',
        'rl_abyssal_tide', 'dh_wild_roar', 'cc_yellow_whisper', 'kl_xuanwu'
      ]
    }
  };

  SHF.ACTS = ACTS;
  SHF.ENCOUNTERS = ENCOUNTERS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ACTS, ENCOUNTERS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
