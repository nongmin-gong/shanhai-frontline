/* Complete Card Roster for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const RARITY_META = {
    common: {
      id: 'common',
      name: '普通',
      color: '#aeb8c9',
      glow: 'rgba(174, 184, 201, 0.35)',
      weight: 55,
      craftCost: 40,
      dupeDust: 10,
      rank: 1
    },
    rare: {
      id: 'rare',
      name: '稀有',
      color: '#4ea8ff',
      glow: 'rgba(78, 168, 255, 0.45)',
      weight: 27,
      craftCost: 100,
      dupeDust: 25,
      rank: 2
    },
    epic: {
      id: 'epic',
      name: '史诗',
      color: '#c275ff',
      glow: 'rgba(194, 117, 255, 0.55)',
      weight: 12,
      craftCost: 260,
      dupeDust: 65,
      rank: 3
    },
    legendary: {
      id: 'legendary',
      name: '传奇',
      color: '#ffca45',
      glow: 'rgba(255, 202, 69, 0.65)',
      weight: 4.5,
      craftCost: 600,
      dupeDust: 180,
      rank: 4
    },
    mythic: {
      id: 'mythic',
      name: '神话',
      color: '#ff5c7c',
      glow: 'rgba(255, 92, 124, 0.85)',
      weight: 1.5,
      craftCost: 1200,
      dupeDust: 400,
      rank: 5
    }
  };

  const CARDS = {
    // ==================== 昆仑神庭 (KUNLUN CELESTIALS) ====================
    kl_luwu: {
      id: 'kl_luwu',
      name: '陆吾镇岳',
      faction: 'kunlun',
      unitClass: 'beast',
      rarity: 'common',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 4,
      armor: 0,
      keywords: ['guard', 'divine'],
      artId: 'luwu',
      desc: '镇守。天命(理智≥60)：部署时获得 +0/+1 与甲胄 1。',
      onDeploy: { type: 'divineBuff', hp: 1, armor: 1 }
    },
    kl_qinglong_guard: {
      id: 'kl_qinglong_guard',
      name: '青龙禁卫',
      faction: 'kunlun',
      unitClass: 'beast',
      rarity: 'common',
      cost: 1,
      opCost: 1,
      atk: 1,
      hp: 3,
      armor: 0,
      keywords: ['guard'],
      artId: 'qinglong',
      desc: '镇守。位于中央界线时获得 +1/+0。',
      frontlineBonus: { atk: 1, hp: 0 }
    },
    kl_spirit_archer: {
      id: 'kl_spirit_archer',
      name: '昆仑司羿',
      faction: 'kunlun',
      unitClass: 'artillery',
      rarity: 'common',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 2,
      armor: 0,
      keywords: ['divine'],
      artId: 'archer',
      desc: '咒炮(后阵直击全场，无视近战反击)。天命：每次攻击回复 4 点理智。',
      onAttack: { type: 'divineSan', amount: 4 }
    },
    kl_bifang: {
      id: 'kl_bifang',
      name: '毕方天火',
      faction: 'kunlun',
      unitClass: 'artillery',
      rarity: 'rare',
      cost: 3,
      opCost: 2,
      atk: 3,
      hp: 2,
      armor: 0,
      keywords: [],
      artId: 'bifang',
      desc: '咒炮。攻击敌方单位时，同时对敌方祭坛造成 1 点天火灼烧。',
      onAttack: { type: 'burnHQ', amount: 1 }
    },
    kl_yinglong: {
      id: 'kl_yinglong',
      name: '应龙驭雷',
      faction: 'kunlun',
      unitClass: 'aerial',
      rarity: 'epic',
      cost: 5,
      opCost: 2,
      atk: 4,
      hp: 5,
      armor: 0,
      keywords: ['blitz', 'divine'],
      artId: 'yinglong',
      desc: '翼魇、迅袭。部署时对所有敌方前线单位造成 2 点雷击；天命：改为 3 点。',
      onDeploy: { type: 'aoeEnemyFrontline', dmg: 2, divineDmg: 3 }
    },
    kl_baihu: {
      id: 'kl_baihu',
      name: '监兵白虎',
      faction: 'kunlun',
      unitClass: 'titan',
      rarity: 'rare',
      cost: 4,
      opCost: 2,
      atk: 4,
      hp: 4,
      armor: 1,
      keywords: ['guard', 'heavyArmor'],
      artId: 'baihu',
      desc: '巨神(同回合可进军并攻击)、镇守、甲胄 1。'
    },
    kl_xuanwu: {
      id: 'kl_xuanwu',
      name: '玄武镇渊',
      faction: 'kunlun',
      unitClass: 'titan',
      rarity: 'epic',
      cost: 4,
      opCost: 1,
      atk: 2,
      hp: 7,
      armor: 2,
      keywords: ['guard', 'heavyArmor'],
      artId: 'xuanwu',
      desc: '巨神、镇守、甲胄 2。回合结束时回复 6 点理智与 1 点祭坛生命。',
      onTurnEnd: { type: 'restoreSanAndHQ', san: 6, hq: 1 }
    },
    kl_xuwangmu: {
      id: 'kl_xuwangmu',
      name: '西王母神谕',
      faction: 'kunlun',
      unitClass: 'aerial',
      rarity: 'legendary',
      cost: 6,
      opCost: 2,
      atk: 5,
      hp: 6,
      armor: 0,
      keywords: ['guard', 'divine'],
      artId: 'xuwangmu',
      desc: '【传奇】翼魇、镇守。部署时回复 5 点老家生命与 20 点理智，所有己方单位获得 +1/+1。',
      onDeploy: { type: 'kunlunMiracle', hq: 5, san: 20, atk: 1, hp: 1 }
    },
    kl_kunlun_thunder: {
      id: 'kl_kunlun_thunder',
      name: '昆仑天雷敕',
      faction: 'kunlun',
      unitClass: 'order',
      rarity: 'common',
      cost: 2,
      opCost: 0,
      targetType: 'enemyAny',
      keywords: ['divine'],
      artId: 'order_thunder',
      desc: '对任意敌方目标造成 3 点雷击伤害；天命(理智≥60)：改为 4 点伤害。',
      orderEffect: { type: 'damage', amount: 3, divineAmount: 4 }
    },
    kl_jade_blessing: {
      id: 'kl_jade_blessing',
      name: '瑶池清心诀',
      faction: 'kunlun',
      unitClass: 'order',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      targetType: 'allyUnit',
      keywords: [],
      artId: 'order_jade',
      desc: '使 1 名友军获得 +1/+2，回复 12 点理智与 2 点祭坛生命。',
      orderEffect: { type: 'buffAndMend', atk: 1, hp: 2, san: 12, hq: 2 }
    },
    kl_houyi_arrow: {
      id: 'kl_houyi_arrow',
      name: '后羿落日箭',
      faction: 'kunlun',
      unitClass: 'order',
      rarity: 'epic',
      cost: 4,
      opCost: 0,
      targetType: 'enemyUnit',
      keywords: [],
      artId: 'order_arrow',
      desc: '直接消灭 1 名敌方单位；若其位于中央界线，则回复 1 点当前灵力并抽 1 张牌。',
      orderEffect: { type: 'destroyFrontlineBonus' }
    },
    kl_counter_aegis: {
      id: 'kl_counter_aegis',
      name: '八卦镇魔阵',
      faction: 'kunlun',
      unitClass: 'countermeasure',
      rarity: 'rare',
      cost: 2,
      opCost: 0,
      trigger: 'onEnemyAttackHQ',
      keywords: [],
      artId: 'counter_bagua',
      desc: '诡契：敌方攻击你的祭坛时触发，抵消此次攻击，对其造成 3 点伤害并压制。',
      counterEffect: { type: 'negateAndSmite', dmg: 3, pin: true }
    },

    // ==================== 大荒凶兽 (PRIMORDIAL BEASTS) ====================
    dh_qiongqi_cub: {
      id: 'dh_qiongqi_cub',
      name: '穷奇幼煞',
      faction: 'dahuang',
      unitClass: 'aerial',
      rarity: 'common',
      cost: 1,
      opCost: 1,
      atk: 2,
      hp: 1,
      armor: 0,
      keywords: ['blitz'],
      artId: 'qiongqi',
      desc: '翼魇、迅袭。可越过前线直取敌方咒炮或祭坛。'
    },
    dh_taotie_whelp: {
      id: 'dh_taotie_whelp',
      name: '饕餮吞噬者',
      faction: 'dahuang',
      unitClass: 'titan',
      rarity: 'common',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 3,
      armor: 0,
      keywords: [],
      artId: 'taotie',
      desc: '巨神(同回合可进军并攻击)。每消灭 1 名敌方单位，永久获得 +1/+1。',
      onKill: { type: 'selfBuff', atk: 1, hp: 1 }
    },
    dh_xingtian_guard: {
      id: 'dh_xingtian_guard',
      name: '刑天战魂',
      faction: 'dahuang',
      unitClass: 'beast',
      rarity: 'common',
      cost: 3,
      opCost: 1,
      atk: 4,
      hp: 3,
      armor: 0,
      keywords: ['blitz'],
      artId: 'xingtian',
      desc: '迅袭。阵亡时若位于中央界线，对敌方祭坛造成 2 点斧气冲击。',
      onDeath: { type: 'frontlineHitHQ', dmg: 2 }
    },
    dh_jiuwei_stalker: {
      id: 'dh_jiuwei_stalker',
      name: '青丘九尾',
      faction: 'dahuang',
      unitClass: 'beast',
      rarity: 'rare',
      cost: 2,
      opCost: 1,
      atk: 3,
      hp: 2,
      armor: 0,
      keywords: ['ambush'],
      artId: 'jiuwei',
      desc: '伏击(受击先手打击)。击杀敌方单位时回复 8 点理智并抽 1 张牌。',
      onKill: { type: 'sanAndDraw', san: 8, draw: 1 }
    },
    dh_qiongqi_lord: {
      id: 'dh_qiongqi_lord',
      name: '穷奇狂翼',
      faction: 'dahuang',
      unitClass: 'aerial',
      rarity: 'epic',
      cost: 4,
      opCost: 2,
      atk: 4,
      hp: 3,
      armor: 0,
      keywords: ['blitz', 'fury'],
      artId: 'qiongqi',
      desc: '翼魇、迅袭、狂袭(每回合可发动 2 次空袭)。'
    },
    dh_taotie_elder: {
      id: 'dh_taotie_elder',
      name: '上古饕餮',
      faction: 'dahuang',
      unitClass: 'titan',
      rarity: 'legendary',
      cost: 6,
      opCost: 2,
      atk: 6,
      hp: 6,
      armor: 1,
      keywords: ['heavyArmor', 'fury'],
      artId: 'taotie',
      desc: '【传奇】巨神、甲胄 1、狂袭。部署时对敌方随机单位造成 4 点吞噬伤害，若击杀则自身 +2/+2。',
      onDeploy: { type: 'devourStrike', dmg: 4, buffAtk: 2, buffHp: 2 }
    },
    dh_zhuyin: {
      id: 'dh_zhuyin',
      name: '烛九阴·溟瞳',
      faction: 'dahuang',
      unitClass: 'artillery',
      rarity: 'epic',
      cost: 5,
      opCost: 2,
      atk: 4,
      hp: 4,
      armor: 0,
      keywords: ['eldritch'],
      artId: 'zhuyin',
      desc: '咒炮。攻击时压制目标；晦蚀(理智≤40)：同时对所有敌方单位造成 1 点冥火伤害。',
      onAttack: { type: 'pinAndEldritchAoe', aoe: 1 }
    },
    dh_xingtian_axe: {
      id: 'dh_xingtian_axe',
      name: '刑天干戚猛士',
      faction: 'dahuang',
      unitClass: 'beast',
      rarity: 'rare',
      cost: 4,
      opCost: 1,
      atk: 5,
      hp: 4,
      armor: 0,
      keywords: ['ambush'],
      artId: 'xingtian',
      desc: '伏击。若己方控制中央界线，部署费用 -1。',
      discountIfFrontline: 1
    },
    dh_blood_rush: {
      id: 'dh_blood_rush',
      name: '大荒奔袭',
      faction: 'dahuang',
      unitClass: 'order',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      targetType: 'allyUnit',
      keywords: [],
      artId: 'order_rush',
      desc: '使 1 名友军本回合获得【迅袭】与 +2/+0，且本回合驭行费 -1（最低 0）。',
      orderEffect: { type: 'bloodRush', atk: 2 }
    },
    dh_wild_roar: {
      id: 'dh_wild_roar',
      name: '兽潮撼界',
      faction: 'dahuang',
      unitClass: 'order',
      rarity: 'rare',
      cost: 3,
      opCost: 0,
      targetType: 'none',
      keywords: [],
      artId: 'order_roar',
      desc: '对所有敌方前线单位造成 2 点伤害；我方所有前线单位获得 +1/+1。',
      orderEffect: { type: 'frontlineRoar', dmg: 2, atk: 1, hp: 1 }
    },
    dh_devour_ritual: {
      id: 'dh_devour_ritual',
      name: '血祭饕餮',
      faction: 'dahuang',
      unitClass: 'order',
      rarity: 'rare',
      cost: 2,
      opCost: 0,
      targetType: 'enemyUnit',
      keywords: [],
      artId: 'order_blood',
      desc: '损失 6 点理智，对 1 名敌方单位造成 3 点伤害；若击杀则抽 2 张牌。',
      orderEffect: { type: 'devourOrder', dmg: 3, sanLoss: 6, drawOnKill: 2 }
    },
    dh_counter_ambush: {
      id: 'dh_counter_ambush',
      name: '绝壑伏杀',
      faction: 'dahuang',
      unitClass: 'countermeasure',
      rarity: 'rare',
      cost: 2,
      opCost: 0,
      trigger: 'onEnemyEnterFrontline',
      keywords: [],
      artId: 'counter_ambush',
      desc: '诡契：敌方单位进军中央界线时触发，对其造成 3 点伤害，并在我方后阵召唤 1 只 2/1【穷奇残影】。',
      counterEffect: { type: 'frontlineTrap', dmg: 3, summonId: 'tok_qiongqi_echo' }
    },

    // ==================== 深渊旧日 (R'LYEH ABYSS) ====================
    rl_deep_one: {
      id: 'rl_deep_one',
      name: '深潜者猎手',
      faction: 'rlyeh',
      unitClass: 'beast',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      atk: 2,
      hp: 1,
      armor: 0,
      keywords: ['eldritch'],
      artId: 'deepone',
      desc: '0 驭行费！部署时损失 4 点理智；晦蚀(理智≤40)：部署时获得 +1/+1。',
      onDeploy: { type: 'sanLossAndEldritchBuff', sanLoss: 4, atk: 1, hp: 1 }
    },
    rl_byakhee: {
      id: 'rl_byakhee',
      name: '星间拜亚基',
      faction: 'rlyeh',
      unitClass: 'aerial',
      rarity: 'common',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 2,
      armor: 0,
      keywords: ['blitz', 'eldritch'],
      artId: 'byakhee',
      desc: '翼魇、迅袭。部署时损失 5 点理智；晦蚀：获得 +1/+0。',
      onDeploy: { type: 'sanLossAndEldritchBuff', sanLoss: 5, atk: 1, hp: 0 }
    },
    rl_shoggoth_spawn: {
      id: 'rl_shoggoth_spawn',
      name: '修格斯幼体',
      faction: 'rlyeh',
      unitClass: 'titan',
      rarity: 'common',
      cost: 3,
      opCost: 1,
      atk: 3,
      hp: 4,
      armor: 0,
      keywords: ['guard'],
      artId: 'shoggoth',
      desc: '巨神、镇守。阵亡时在己方后阵分裂召唤 2 只 1/2 镇守【深渊触须】。',
      onDeath: { type: 'summonTokens', tokenId: 'tok_tentacle', count: 2 }
    },
    rl_dagon_priest: {
      id: 'rl_dagon_priest',
      name: '达贡祭司',
      faction: 'rlyeh',
      unitClass: 'artillery',
      rarity: 'rare',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 3,
      armor: 0,
      keywords: ['eldritch'],
      artId: 'deepone',
      desc: '咒炮。晦蚀(理智≤40)：攻击力 +2；每次攻击损失 3 点理智。',
      eldritchAuraAtk: 2,
      onAttack: { type: 'sanLoss', amount: 3 }
    },
    rl_starspawn: {
      id: 'rl_starspawn',
      name: '星之眷族',
      faction: 'rlyeh',
      unitClass: 'titan',
      rarity: 'legendary',
      cost: 6,
      opCost: 2,
      atk: 6,
      hp: 7,
      armor: 1,
      keywords: ['guard', 'heavyArmor', 'eldritch'],
      artId: 'starspawn',
      desc: '【传奇】巨神、镇守、甲胄 1。部署时损失 15 点理智，对所有敌方单位造成 2 点伤害并压制。',
      onDeploy: { type: 'starspawnArrival', sanLoss: 15, dmg: 2 }
    },
    rl_mi_go: {
      id: 'rl_mi_go',
      name: '米·戈脑罐收集者',
      faction: 'rlyeh',
      unitClass: 'aerial',
      rarity: 'rare',
      cost: 3,
      opCost: 1,
      atk: 3,
      hp: 2,
      armor: 0,
      keywords: ['ambush'],
      artId: 'byakhee',
      desc: '翼魇、伏击。部署时损失 6 点理智并抽 1 张牌。',
      onDeploy: { type: 'sanLossAndDraw', sanLoss: 6, draw: 1 }
    },
    rl_shoggoth_lord: {
      id: 'rl_shoggoth_lord',
      name: '原质修格斯',
      faction: 'rlyeh',
      unitClass: 'titan',
      rarity: 'epic',
      cost: 5,
      opCost: 2,
      atk: 4,
      hp: 7,
      armor: 1,
      keywords: ['heavyArmor', 'eldritch'],
      artId: 'shoggoth',
      desc: '巨神、甲胄 1。回合结束回复 2 点生命；晦蚀：拥有 +2/+0。',
      eldritchAuraAtk: 2,
      onTurnEnd: { type: 'selfHeal', amount: 2 }
    },
    rl_deep_tyrant: {
      id: 'rl_deep_tyrant',
      name: '海父达贡先锋',
      faction: 'rlyeh',
      unitClass: 'beast',
      rarity: 'epic',
      cost: 4,
      opCost: 1,
      atk: 4,
      hp: 4,
      armor: 0,
      keywords: ['blitz', 'eldritch'],
      artId: 'starspawn',
      desc: '迅袭。部署时损失 6 点理智，在后阵召唤 1 只【深潜者猎手】；晦蚀：己方全场 +1/+1。',
      onDeploy: { type: 'dagonCall', sanLoss: 6 }
    },
    rl_abyssal_tide: {
      id: 'rl_abyssal_tide',
      name: '拉莱耶沉渊潮',
      faction: 'rlyeh',
      unitClass: 'order',
      rarity: 'common',
      cost: 2,
      opCost: 0,
      targetType: 'none',
      keywords: ['eldritch'],
      artId: 'order_abyss',
      desc: '损失 8 点理智，对所有敌方单位造成 1 点伤害；晦蚀(理智≤40)：改为 2 点伤害。',
      orderEffect: { type: 'abyssalTide', sanLoss: 8, dmg: 1, eldritchDmg: 2 }
    },
    rl_forbidden_chant: {
      id: 'rl_forbidden_chant',
      name: '旧日呓语',
      faction: 'rlyeh',
      unitClass: 'order',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      targetType: 'none',
      keywords: [],
      artId: 'order_whisper',
      desc: '损失 10 点理智，抽 2 张牌并获得 1 点当前灵力。',
      orderEffect: { type: 'forbiddenChant', sanLoss: 10, draw: 2, kredits: 1 }
    },
    rl_tentacle_snare: {
      id: 'rl_tentacle_snare',
      name: '渊海缠缚',
      faction: 'rlyeh',
      unitClass: 'order',
      rarity: 'common',
      cost: 2,
      opCost: 0,
      targetType: 'enemyUnit',
      keywords: [],
      artId: 'order_abyss',
      desc: '压制目标敌方单位并造成 2 点伤害；在我方后阵召唤 1 只 1/2 镇守【深渊触须】。',
      orderEffect: { type: 'snareAndSummon', dmg: 2, tokenId: 'tok_tentacle' }
    },
    rl_counter_drown: {
      id: 'rl_counter_drown',
      name: '归墟噬潮',
      faction: 'rlyeh',
      unitClass: 'countermeasure',
      rarity: 'rare',
      cost: 2,
      opCost: 0,
      trigger: 'onEnemyDeploy',
      keywords: [],
      artId: 'counter_abyss',
      desc: '诡契：敌方部署单位时触发，对其造成 2 点伤害并压制，同时损失 5 点理智。',
      counterEffect: { type: 'drownDeploy', dmg: 2, sanLoss: 5 }
    },

    // ==================== 黄衣秘教 (CARCOSA CULT) ====================
    cc_nameless_cultist: {
      id: 'cc_nameless_cultist',
      name: '无名黄袍信徒',
      faction: 'carcosa',
      unitClass: 'beast',
      rarity: 'common',
      cost: 1,
      opCost: 1,
      atk: 1,
      hp: 2,
      armor: 0,
      keywords: [],
      artId: 'hastur',
      desc: '部署时抽 1 张牌；阵亡时对敌方祭坛造成 1 点精神伤害。',
      onDeploy: { type: 'draw', count: 1 },
      onDeath: { type: 'hitHQ', dmg: 1 }
    },
    cc_tindalos_pup: {
      id: 'cc_tindalos_pup',
      name: '廷达罗斯裂角犬',
      faction: 'carcosa',
      unitClass: 'beast',
      rarity: 'common',
      cost: 2,
      opCost: 1,
      atk: 3,
      hp: 2,
      armor: 0,
      keywords: ['blitz', 'ambush'],
      artId: 'tindalos',
      desc: '迅袭、伏击。从几何夹角突袭的致命猎犬。'
    },
    cc_pallid_mask: {
      id: 'cc_pallid_mask',
      name: '苍白假面伶人',
      faction: 'carcosa',
      unitClass: 'artillery',
      rarity: 'common',
      cost: 3,
      opCost: 1,
      atk: 2,
      hp: 3,
      armor: 0,
      keywords: [],
      artId: 'hastur',
      desc: '咒炮。被此单位攻击命中的敌方单位将被【压制】1 回合。',
      onAttack: { type: 'pinTarget' }
    },
    cc_carcosa_chorus: {
      id: 'cc_carcosa_chorus',
      name: '卡尔克萨咏唱者',
      faction: 'carcosa',
      unitClass: 'beast',
      rarity: 'rare',
      cost: 3,
      opCost: 1,
      atk: 2,
      hp: 4,
      armor: 0,
      keywords: ['guard'],
      artId: 'hastur',
      desc: '镇守。每当你施放一张敕令，此单位永久获得 +1/+1。',
      onAllyOrder: { atk: 1, hp: 1 }
    },
    cc_tindalos_alpha: {
      id: 'cc_tindalos_alpha',
      name: '廷达罗斯噬时犬',
      faction: 'carcosa',
      unitClass: 'titan',
      rarity: 'epic',
      cost: 4,
      opCost: 1,
      atk: 4,
      hp: 3,
      armor: 0,
      keywords: ['blitz', 'ambush', 'fury'],
      artId: 'tindalos',
      desc: '巨神、迅袭、伏击、狂袭。部署时损失 8 点理智。',
      onDeploy: { type: 'sanLoss', amount: 8 }
    },
    cc_nyarlathotep: {
      id: 'cc_nyarlathotep',
      name: '伏行混沌·千面使',
      faction: 'carcosa',
      unitClass: 'aerial',
      rarity: 'legendary',
      cost: 5,
      opCost: 1,
      atk: 4,
      hp: 5,
      armor: 0,
      keywords: ['ambush', 'eldritch'],
      artId: 'nyarla',
      desc: '【传奇】翼魇、伏击。部署时压制所有敌方单位，损失 10 点理智；晦蚀：获得 +2/+1。',
      onDeploy: { type: 'nyarlaArrival', sanLoss: 10, atk: 2, hp: 1 }
    },
    cc_hastur_avatar: {
      id: 'cc_hastur_avatar',
      name: '黄衣之王·哈斯塔',
      faction: 'carcosa',
      unitClass: 'artillery',
      rarity: 'legendary',
      cost: 6,
      opCost: 2,
      atk: 5,
      hp: 6,
      armor: 0,
      keywords: ['eldritch'],
      artId: 'hastur',
      desc: '【传奇】咒炮。部署时损失 12 点理智并布设【黄衣迷障】；回合结束对敌方祭坛造成 2 点精神伤害。',
      onDeploy: { type: 'hasturArrival', sanLoss: 12 },
      onTurnEnd: { type: 'hitHQ', dmg: 2 }
    },
    cc_yellow_whisper: {
      id: 'cc_yellow_whisper',
      name: '《黄衣之王》残幕',
      faction: 'carcosa',
      unitClass: 'order',
      rarity: 'common',
      cost: 2,
      opCost: 0,
      targetType: 'enemyUnit',
      keywords: ['eldritch'],
      artId: 'order_yellow',
      desc: '压制 1 名敌方单位并造成 2 点伤害；晦蚀(理智≤40)：额外抽 1 张牌。',
      orderEffect: { type: 'yellowWhisper', dmg: 2 }
    },
    cc_sanity_mend: {
      id: 'cc_sanity_mend',
      name: '理智锚定仪',
      faction: 'carcosa',
      unitClass: 'order',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      targetType: 'none',
      keywords: ['divine'],
      artId: 'order_jade',
      desc: '回复 22 点理智并抽 1 张牌；天命(理智≥60)：额外获得 1 点当前灵力。',
      orderEffect: { type: 'sanityAnchor', san: 22 }
    },
    cc_mirror_geometry: {
      id: 'cc_mirror_geometry',
      name: '非欧折跃',
      faction: 'carcosa',
      unitClass: 'order',
      rarity: 'epic',
      cost: 2,
      opCost: 0,
      targetType: 'allyUnit',
      keywords: [],
      artId: 'order_yellow',
      desc: '使 1 名友军获得 +2/+2，并重置其本回合行动次数与压制状态！',
      orderEffect: { type: 'nonEuclideanWarp', atk: 2, hp: 2 }
    },
    cc_counter_veil: {
      id: 'cc_counter_veil',
      name: '黄衣迷障',
      faction: 'carcosa',
      unitClass: 'countermeasure',
      rarity: 'common',
      cost: 1,
      opCost: 0,
      trigger: 'onEnemyAttack',
      keywords: [],
      artId: 'counter_yellow',
      desc: '诡契：敌方单位发动攻击时触发，使其攻击力永久 -2（最低 1），我方抽 1 张牌。',
      counterEffect: { type: 'weakenAttacker', reduceAtk: 2, draw: 1 }
    },
    cc_counter_gaze: {
      id: 'cc_counter_gaze',
      name: '不可名状的凝视',
      faction: 'carcosa',
      unitClass: 'countermeasure',
      rarity: 'rare',
      cost: 2,
      opCost: 0,
      trigger: 'onEnemyDeploy',
      keywords: [],
      artId: 'counter_yellow',
      desc: '诡契：敌方部署单位时触发，对其造成 3 点精神伤害并压制。',
      counterEffect: { type: 'gazeDeploy', dmg: 3 }
    },

    // ==================== 至高神话 (3 APEX MYTHIC DEITIES — RAREST OF ALL!) ====================
    my_pangu_pillar: {
      id: 'my_pangu_pillar',
      name: '盘古·开天不周尊',
      faction: 'kunlun',
      unitClass: 'titan',
      rarity: 'mythic',
      cost: 7,
      opCost: 2,
      atk: 7,
      hp: 9,
      armor: 2,
      keywords: ['guard', 'heavyArmor', 'divine'],
      artId: 'pangu',
      desc: '【至高神话】巨神、镇守、甲胄 2。降临：回 6 老家命与 25 理智，敌方全军 -3，友军全体 +2/+2！回合末若理智≥60，自动唤出【陆吾镇岳】护阵！',
      onDeploy: { type: 'panguArrival', hq: 6, san: 25, dmg: 3, buffAtk: 2, buffHp: 2 },
      onTurnEnd: { type: 'panguTurnEnd' }
    },
    my_cthulhu_dream: {
      id: 'my_cthulhu_dream',
      name: '克苏鲁·拉莱耶苏醒',
      faction: 'rlyeh',
      unitClass: 'titan',
      rarity: 'mythic',
      cost: 7,
      opCost: 1,
      atk: 8,
      hp: 10,
      armor: 2,
      keywords: ['guard', 'heavyArmor', 'eldritch'],
      artId: 'cthulhu_lord',
      desc: '【至高神话】巨神、镇守、甲胄 2。晦蚀(理智≤40)时费用 -2！降临：压制并重创敌方全军(-3)，召唤 2 只深渊触须；每回合末对敌老家造成 3 点梦魇直伤！',
      discountIfEldritch: 2,
      onDeploy: { type: 'cthulhuArrival', sanLoss: 18, dmg: 3 },
      onTurnEnd: { type: 'hitHQ', dmg: 3 }
    },
    my_dijiang_chaos: {
      id: 'my_dijiang_chaos',
      name: '帝江·原初六翼混沌',
      faction: 'dahuang',
      unitClass: 'aerial',
      rarity: 'mythic',
      cost: 7,
      opCost: 1,
      atk: 7,
      hp: 8,
      armor: 1,
      keywords: ['blitz', 'fury', 'ambush', 'heavyArmor'],
      artId: 'dijiang_mythic',
      desc: '【至高神话】翼魇、迅袭、狂袭(2连击)、伏击、甲胄 1。每次攻击掀起混沌星爆：敌方全军 -1，我方全军 +1/+1！',
      onAttack: { type: 'dijiangStorm', aoe: 1, buff: 1 }
    },

    // ==================== 衍生物 & 敌方专属 (TOKENS & ENEMY CARDS) ====================
    tok_tentacle: {
      id: 'tok_tentacle',
      name: '深渊触须',
      faction: 'rlyeh',
      unitClass: 'beast',
      rarity: 'token',
      cost: 1,
      opCost: 0,
      atk: 1,
      hp: 2,
      armor: 0,
      keywords: ['guard'],
      artId: 'shoggoth',
      desc: '衍生物。镇守，0 驭行费。'
    },
    tok_qiongqi_echo: {
      id: 'tok_qiongqi_echo',
      name: '穷奇残影',
      faction: 'dahuang',
      unitClass: 'aerial',
      rarity: 'token',
      cost: 1,
      opCost: 0,
      atk: 2,
      hp: 1,
      armor: 0,
      keywords: ['blitz'],
      artId: 'qiongqi',
      desc: '衍生物。翼魇、迅袭，0 驭行费。'
    },
    tok_shan_spirit: {
      id: 'tok_shan_spirit',
      name: '山鬼巡卒',
      faction: 'dahuang',
      unitClass: 'beast',
      rarity: 'token',
      cost: 1,
      opCost: 1,
      atk: 2,
      hp: 2,
      armor: 0,
      keywords: [],
      artId: 'luwu',
      desc: '游荡于不周残墟的山魅。'
    },
    tok_hydra_head: {
      id: 'tok_hydra_head',
      name: '相柳毒首',
      faction: 'rlyeh',
      unitClass: 'artillery',
      rarity: 'token',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 2,
      armor: 0,
      keywords: [],
      artId: 'xiangliu',
      desc: '咒炮。相柳断首所化的喷毒蛇首，每次攻击使玩家损失 4 点理智。',
      onAttack: { type: 'drainPlayerSan', amount: 4 }
    },
    tok_kunpeng_fin: {
      id: 'tok_kunpeng_fin',
      name: '归墟冥鲲影',
      faction: 'rlyeh',
      unitClass: 'aerial',
      rarity: 'token',
      cost: 3,
      opCost: 1,
      atk: 3,
      hp: 3,
      armor: 0,
      keywords: ['blitz'],
      artId: 'kunpeng',
      desc: '翼魇、迅袭。自归墟海眼腾跃而出的巨影。'
    },
    tok_chaos_flute: {
      id: 'tok_chaos_flute',
      name: '盲目魔笛灵',
      faction: 'carcosa',
      unitClass: 'aerial',
      rarity: 'token',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 3,
      armor: 0,
      keywords: ['ambush'],
      artId: 'azathoth',
      desc: '翼魇、伏击。吹奏乱序音律，回合结束使玩家损失 5 点理智。',
      onTurnEnd: { type: 'drainPlayerSan', amount: 5 }
    },
    en_corrupted_boar: {
      id: 'en_corrupted_boar',
      name: '蚀化当康',
      faction: 'dahuang',
      unitClass: 'beast',
      rarity: 'token',
      cost: 2,
      opCost: 1,
      atk: 2,
      hp: 3,
      armor: 0,
      keywords: ['guard'],
      artId: 'taotie',
      desc: '镇守。被旧日黑雾浸染的山海灵猪。'
    },
    en_guixu_leviathan: {
      id: 'en_guixu_leviathan',
      name: '海眼玄鲸',
      faction: 'rlyeh',
      unitClass: 'titan',
      rarity: 'token',
      cost: 4,
      opCost: 2,
      atk: 4,
      hp: 5,
      armor: 1,
      keywords: ['guard', 'heavyArmor'],
      artId: 'kunpeng',
      desc: '巨神、镇守、甲胄 1。守护归墟深海的巨兽。'
    },
    en_fallen_xian: {
      id: 'en_fallen_xian',
      name: '堕落金仙卫',
      faction: 'kunlun',
      unitClass: 'titan',
      rarity: 'token',
      cost: 4,
      opCost: 1,
      atk: 4,
      hp: 4,
      armor: 1,
      keywords: ['blitz', 'heavyArmor'],
      artId: 'yinglong',
      desc: '巨神、迅袭、甲胄 1。理智崩毁的昆仑守卫。'
    },
    en_void_cannon: {
      id: 'en_void_cannon',
      name: '星陨咒炮台',
      faction: 'carcosa',
      unitClass: 'artillery',
      rarity: 'token',
      cost: 3,
      opCost: 1,
      atk: 3,
      hp: 3,
      armor: 0,
      keywords: [],
      artId: 'azathoth',
      desc: '咒炮。轰击全场并侵蚀 5 点理智。',
      onAttack: { type: 'drainPlayerSan', amount: 5 }
    }
  };

  function createCardInstance(cardId, upgraded = false, uidSeed = null, starLevel = 1) {
    const base = CARDS[cardId];
    if (!base) throw new Error('Unknown cardId: ' + cardId);
    // 3★+ cards auto-arrive upgraded in runs!
    const effectiveUpgraded = !!upgraded || starLevel >= 3;
    const uid = uidSeed || (cardId + '_' + Math.random().toString(36).slice(2, 9));
    const inst = {
      uid,
      id: base.id,
      name: effectiveUpgraded ? base.name + '+' : base.name,
      faction: base.faction,
      unitClass: base.unitClass,
      rarity: base.rarity,
      star: Math.max(1, Math.min(5, starLevel || 1)),
      cost: base.cost,
      opCost: base.opCost,
      atk: base.atk || 0,
      hp: base.hp || 0,
      armor: base.armor || 0,
      keywords: [...(base.keywords || [])],
      artId: base.artId,
      desc: base.desc,
      targetType: base.targetType,
      trigger: base.trigger,
      upgraded: effectiveUpgraded,
      // Copy special hooks
      onDeploy: base.onDeploy ? { ...base.onDeploy } : null,
      onAttack: base.onAttack ? { ...base.onAttack } : null,
      onKill: base.onKill ? { ...base.onKill } : null,
      onDeath: base.onDeath ? { ...base.onDeath } : null,
      onTurnEnd: base.onTurnEnd ? { ...base.onTurnEnd } : null,
      onAllyOrder: base.onAllyOrder ? { ...base.onAllyOrder } : null,
      orderEffect: base.orderEffect ? { ...base.orderEffect } : null,
      counterEffect: base.counterEffect ? { ...base.counterEffect } : null,
      frontlineBonus: base.frontlineBonus ? { ...base.frontlineBonus } : null,
      eldritchAuraAtk: base.eldritchAuraAtk || 0,
      discountIfFrontline: base.discountIfFrontline || 0,
      discountIfEldritch: base.discountIfEldritch || 0
    };

    const isUnit = inst.unitClass !== 'order' && inst.unitClass !== 'countermeasure';

    if (effectiveUpgraded) {
      if (!isUnit) {
        if (inst.cost > 1) {
          inst.cost -= 1;
        } else if (inst.orderEffect && inst.orderEffect.amount) {
          inst.orderEffect.amount += 1;
          if (inst.orderEffect.divineAmount) inst.orderEffect.divineAmount += 1;
        } else if (inst.orderEffect && inst.orderEffect.dmg) {
          inst.orderEffect.dmg += 1;
        } else if (inst.orderEffect && inst.orderEffect.atk) {
          inst.orderEffect.atk += 1;
        } else if (inst.counterEffect && inst.counterEffect.dmg) {
          inst.counterEffect.dmg += 2;
        }
      } else {
        inst.atk += 1;
        inst.hp += 1;
        if (inst.opCost >= 2) inst.opCost -= 1;
      }
    }

    // Permanent Collection Star Awakening bonuses (2★..5★)
    if (starLevel >= 2) {
      if (isUnit) inst.hp += 1;
      else if (inst.orderEffect && inst.orderEffect.dmg) inst.orderEffect.dmg += 1;
      else if (inst.orderEffect && inst.orderEffect.amount) inst.orderEffect.amount += 1;
    }
    if (starLevel >= 4) {
      if (isUnit) inst.atk += 1;
      else if (inst.orderEffect && inst.orderEffect.san) inst.orderEffect.san += 6;
    }
    if (starLevel >= 5) {
      if (isUnit) inst.opCost = Math.max(0, inst.opCost - 1);
      else inst.cost = Math.max(0, inst.cost - 1);
    }

    return inst;
  }

  function getCollectibleCards(factions = null) {
    return Object.values(CARDS).filter((c) => {
      if (c.rarity === 'token') return false;
      if (factions && !factions.includes(c.faction)) return false;
      return true;
    });
  }

  SHF.RARITY_META = RARITY_META;
  SHF.CARDS = CARDS;
  SHF.createCardInstance = createCardInstance;
  SHF.getCollectibleCards = getCollectibleCards;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RARITY_META, CARDS, createCardInstance, getCollectibleCards };
  }
})(typeof window !== 'undefined' ? window : globalThis);
