/* Ancient Relics (上古遗物) for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const RELICS = {
    jade_compass: {
      id: 'jade_compass',
      name: '昆仑玉璋',
      rarity: 'starter',
      icon: '🧭',
      desc: '每场战斗开始时，额外获得 +1 点当前灵力，并回复 5 点理智。'
    },
    xingtian_drum: {
      id: 'xingtian_drum',
      name: '刑天夔牛鼓',
      rarity: 'starter',
      icon: '🥁',
      desc: '当你控制中央界线时，所有位于前线的己方单位攻击力 +1。'
    },
    rlyeh_obsidian: {
      id: 'rlyeh_obsidian',
      name: '拉莱耶黑曜印',
      rarity: 'starter',
      icon: '🔮',
      desc: '每当你因己方牌损失理智时，对敌方祭坛造成 1 点精神伤害。'
    },
    yellow_sign_pendant: {
      id: 'yellow_sign_pendant',
      name: '苍白黄印坠',
      rarity: 'starter',
      icon: '⚜️',
      desc: '每场战斗你的第一张诡契或敕令消耗减少 1 点灵力。'
    },
    nuwa_stone: {
      id: 'nuwa_stone',
      name: '女娲五色石',
      rarity: 'rare',
      icon: '💎',
      desc: '每场战斗胜利后，祭坛回复 4 点生命，理智回复 12 点。'
    },
    necronomicon_page: {
      id: 'necronomicon_page',
      name: '死灵之书残页',
      rarity: 'rare',
      icon: '📜',
      desc: '每回合开始时额外抽 1 张牌，但损失 4 点理智。'
    },
    yu_bronze_ding: {
      id: 'yu_bronze_ding',
      name: '禹王九州鼎',
      rarity: 'rare',
      icon: '🏺',
      desc: '己方所有拥有【镇守】的单位部署时获得 +0/+2 与 甲胄 1。'
    },
    elder_sign_charm: {
      id: 'elder_sign_charm',
      name: '旧印星芒符',
      rarity: 'common',
      icon: '✴️',
      desc: '理智归零时的反噬伤害无效，且每回合开始若理智 < 25，回复 1 点祭坛生命。'
    },
    houyi_bowstring: {
      id: 'houyi_bowstring',
      name: '落日弓弦',
      rarity: 'rare',
      icon: '🏹',
      desc: '己方所有【咒炮】与【翼魇】单位的攻击力 +1。'
    },
    shanhai_scroll: {
      id: 'shanhai_scroll',
      name: '山海青铜图录',
      rarity: 'common',
      icon: '🗺️',
      desc: '每场战斗第 1 回合开始时，最大灵力上限直接 +1（起始 2 灵力）。'
    },
    silver_key: {
      id: 'silver_key',
      name: '银之匙',
      rarity: 'mythic',
      icon: '🗝️',
      desc: '每回合你的第一次【进军中央界线】行动完全免费（驭行费视为 0）。'
    },
    taotie_cauldron: {
      id: 'taotie_cauldron',
      name: '饕餮青铜鼎',
      rarity: 'common',
      icon: '🔥',
      desc: '每当一名敌方单位在战斗中被消灭，你获得 4 枚玄玉，且随机一名己方单位 +1/+0。'
    },
    moon_mirror: {
      id: 'moon_mirror',
      name: '昆仑照妖镜',
      rarity: 'common',
      icon: '🪞',
      desc: '敌方单位首次进入中央界线时，受到 2 点天雷伤害。'
    },
    azathoth_flute: {
      id: 'azathoth_flute',
      name: '痴愚魔笛',
      rarity: 'mythic',
      icon: '🪈',
      desc: '所有单位召唤费 ≥ 4 的卡牌费用 -1；但每打出一张将损失 5 点理智。'
    }
  };

  SHF.RELICS = RELICS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RELICS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
