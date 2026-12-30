/* Pantheon / Faction Definitions for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const FACTIONS = {
    kunlun: {
      id: 'kunlun',
      name: '昆仑神庭',
      subtitle: '山海正统 · 镇守与咒炮',
      sigil: '玉',
      color: '#38b596',
      glow: 'rgba(56, 181, 150, 0.35)',
      hqName: '昆仑瑶池祭坛',
      hqHp: 22,
      startSan: 80,
      passiveName: '天命青铜印',
      passiveDesc: '回合结束时，若理智 ≥ 60，祭坛回复 1 点生命，且随机 1 名己方单位获得 +0/+1。',
      starterRelic: 'jade_compass',
      artId: 'luwu',
      description: '以山海正神与天火咒炮守御阵线，维持清明理智可触发强力【天命】共鸣，攻守稳健。',
      starterMain: [
        'kl_luwu', 'kl_luwu',
        'kl_qinglong_guard', 'kl_qinglong_guard',
        'kl_bifang', 'kl_bifang',
        'kl_spirit_archer', 'kl_spirit_archer',
        'kl_kunlun_thunder', 'kl_jade_blessing'
      ],
      starterAlly: [
        'kl_luwu', 'kl_bifang', 'kl_spirit_archer', 'kl_kunlun_thunder'
      ]
    },
    dahuang: {
      id: 'dahuang',
      name: '大荒凶兽',
      subtitle: '山海四凶 · 迅袭与巨神',
      sigil: '凶',
      color: '#d94d38',
      glow: 'rgba(217, 77, 56, 0.35)',
      hqName: '不周荒古祭台',
      hqHp: 24,
      startSan: 65,
      passiveName: '蛮荒压境',
      passiveDesc: '每回合首次有己方单位进军中央界线时，该单位立即获得 +1/+1。',
      starterRelic: 'xingtian_drum',
      artId: 'taotie',
      description: '擅长以高机动【迅袭】凶兽与双动【巨神】抢占中央界线，用狂暴近战碾压敌军。',
      starterMain: [
        'dh_qiongqi_cub', 'dh_qiongqi_cub',
        'dh_taotie_whelp', 'dh_taotie_whelp',
        'dh_xingtian_guard', 'dh_xingtian_guard',
        'dh_jiuwei_stalker', 'dh_jiuwei_stalker',
        'dh_blood_rush', 'dh_wild_roar'
      ],
      starterAlly: [
        'dh_qiongqi_cub', 'dh_taotie_whelp', 'dh_jiuwei_stalker', 'dh_blood_rush'
      ]
    },
    rlyeh: {
      id: 'rlyeh',
      name: '深渊旧日',
      subtitle: '克苏鲁眷族 · 晦蚀与狂启',
      sigil: '渊',
      color: '#7c62e8',
      glow: 'rgba(124, 98, 232, 0.38)',
      hqName: '拉莱耶沉没碑',
      hqHp: 20,
      startSan: 55,
      passiveName: '旧日低语',
      passiveDesc: '理智 ≤ 30 时进入【狂启】：所有深渊旧日单位的驭行费 -1（最低为 0），每回合获得 1 点灵力。',
      starterRelic: 'rlyeh_obsidian',
      artId: 'starspawn',
      description: '主动拥抱疯狂！以低费深潜者群与【伏击】猎手迅速铺场，在低理智下引爆恐怖的旧日神威。',
      starterMain: [
        'rl_deep_one', 'rl_deep_one', 'rl_deep_one',
        'rl_byakhee', 'rl_byakhee',
        'rl_shoggoth_spawn', 'rl_shoggoth_spawn',
        'rl_abyssal_tide', 'rl_forbidden_chant',
        'rl_tentacle_snare'
      ],
      starterAlly: [
        'rl_deep_one', 'rl_byakhee', 'rl_abyssal_tide', 'rl_forbidden_chant'
      ]
    },
    carcosa: {
      id: 'carcosa',
      name: '黄衣秘教',
      subtitle: '不可名状 · 诡契与敕令',
      sigil: '诡',
      color: '#d9ac4a',
      glow: 'rgba(217, 172, 74, 0.36)',
      hqName: '卡尔克萨苍白座',
      hqHp: 20,
      startSan: 60,
      passiveName: '双月剧幕',
      passiveDesc: '每场战斗开始时自动布设一张【黄衣迷障】诡契；每回合首次施放敕令时抽 1 张牌。',
      starterRelic: 'yellow_sign_pendant',
      artId: 'hastur',
      description: '通过【压制】冻结敌军前线、布设隐藏【诡契】反制强敌，以精妙法术与猎犬伏击操控全局。',
      starterMain: [
        'cc_nameless_cultist', 'cc_nameless_cultist',
        'cc_tindalos_pup', 'cc_tindalos_pup',
        'cc_pallid_mask', 'cc_pallid_mask',
        'cc_yellow_whisper', 'cc_yellow_whisper',
        'cc_counter_veil', 'cc_counter_gaze'
      ],
      starterAlly: [
        'cc_nameless_cultist', 'cc_tindalos_pup', 'cc_yellow_whisper', 'cc_counter_veil'
      ]
    }
  };

  const UNIT_CLASSES = {
    beast: {
      id: 'beast',
      name: '异兽',
      plain: '近战单位',
      category: 'unit',
      short: '近战',
      desc: '【单位牌 · 近战】部署到己方后阵。必须先进军中间【中央界线】，才能攻击敌方后阵与老家；每回合移动或攻击 1 次。'
    },
    titan: {
      id: 'titan',
      name: '巨神',
      plain: '双动重装',
      category: 'unit',
      short: '双动',
      desc: '【单位牌 · 双动重装】部署到己方后阵。比普通近战更强：同一回合内可以先【进军前线】，再【立即攻击】（分别支付驭行费）！'
    },
    artillery: {
      id: 'artillery',
      name: '咒炮',
      plain: '远程单位',
      category: 'unit',
      short: '远程',
      desc: '【单位牌 · 远程炮火】留在己方后阵即可直接轰击全场任意敌人或敌方老家，且不会受到非远程单位的反击！'
    },
    aerial: {
      id: 'aerial',
      name: '翼魇',
      plain: '空袭单位',
      category: 'unit',
      short: '空袭',
      desc: '【单位牌 · 飞行空袭】可越过中央界线直接袭击任意敌人或老家，且普通地面单位无法反击（仅空袭/远程/伏击可反击）！'
    },
    order: {
      id: 'order',
      name: '敕令',
      plain: '一次性法术',
      category: 'spell',
      short: '法术',
      desc: '【法术牌 · 一次性效果】不上场作战，打出后立即产生伤害、强化、抽牌或压制效果，随后进入弃牌堆。'
    },
    countermeasure: {
      id: 'countermeasure',
      name: '诡契',
      plain: '隐藏陷阱',
      category: 'trap',
      short: '陷阱',
      desc: '【陷阱牌 · 暗置反制】不上场作战，打出后暗置在己方老家旁；当敌方回合满足条件时自动触发反制！'
    }
  };

  const KEYWORDS = {
    blitz: { name: '迅袭', color: '#e87846', desc: '部署当回合即可立即移动或攻击。' },
    guard: { name: '镇守', color: '#45b89a', desc: '保护同战线的友军与祭坛；敌方攻击该战线时必须优先以镇守单位为目标。' },
    ambush: { name: '伏击', color: '#a875f5', desc: '受到攻击时抢先造成伤害；若击杀攻击者，自身不受伤害。' },
    fury: { name: '狂袭', color: '#e84855', desc: '每回合最多可发动 2 次攻击（每次仍需支付驭行费）。' },
    heavyArmor: { name: '甲胄', color: '#c8a45e', desc: '每次受到战斗伤害时，减免对应点数的伤害。' },
    divine: { name: '天命', color: '#61d9b5', desc: '理智 ≥ 60（清明）时触发额外强化效果。' },
    eldritch: { name: '晦蚀', color: '#9c78ff', desc: '理智 ≤ 40（混沌/狂启）时触发异化强化效果。' },
    pin: { name: '压制', color: '#d4a843', desc: '被压制的单位下回合无法移动或攻击。' }
  };

  SHF.FACTIONS = FACTIONS;
  SHF.UNIT_CLASSES = UNIT_CLASSES;
  SHF.KEYWORDS = KEYWORDS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FACTIONS, UNIT_CLASSES, KEYWORDS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
