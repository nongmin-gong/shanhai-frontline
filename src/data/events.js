/* Mystery Narrative Events (山海奇遇) for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const EVENTS = [
    {
      id: 'ev_faceless_merchant',
      title: '不周残碑前的无面商客',
      artId: 'nyarla',
      text: '浓雾之中，一名身着黑金长袍、面孔宛如平滑玉璧的旅人向你展开一卷漆黑竹简。“用少许神智，换取足以撕裂界线的旧日遗物，如何？”',
      choices: [
        {
          label: '献出理智，换取上古遗物',
          hint: '损失 18 点理智，随机获得 1 件遗物',
          effect: { type: 'loseSanGainRelic', sanLoss: 18 }
        },
        {
          label: '以 40 玄玉购入稀有秘卷',
          hint: '消耗 40 玄玉，随机获得 1 张稀有/神话卡牌',
          reqGold: 40,
          effect: { type: 'buyRareCard', cost: 40 }
        },
        {
          label: '默念清心诀，转身离去',
          hint: '回复 12 点理智与 2 点祭坛生命',
          effect: { type: 'healAndSan', hq: 2, san: 12 }
        }
      ]
    },
    {
      id: 'ev_xingtian_altar',
      title: '断斧遗冢 · 刑天战鼓',
      artId: 'xingtian',
      text: '荒丘之上插着一柄青铜巨斧，斧刃尚有余温。隐约听见沉闷如雷的战鼓声从地底传来，令你手中的兽灵躁动不安。',
      choices: [
        {
          label: '以血祭斧，淬炼卡组',
          hint: '祭坛损失 4 点生命，随机祭炼强化卡组中 2 张卡牌',
          effect: { type: 'hpForUpgrades', hpLoss: 4, count: 2 }
        },
        {
          label: '收编战魂入阵',
          hint: '获得一张【刑天战魂+】加入卡组，损失 8 点理智',
          effect: { type: 'addCard', cardId: 'dh_xingtian_guard', upgraded: true, sanLoss: 8 }
        },
        {
          label: '恭敬叩拜后离去',
          hint: '获得 30 枚玄玉',
          effect: { type: 'gainGold', amount: 30 }
        }
      ]
    },
    {
      id: 'ev_guixu_eye',
      title: '凝视归墟海眼',
      artId: 'starspawn',
      text: '海面裂开一道幽蓝漩涡，仿佛一只巨大的青铜竖瞳正从深渊回望着你。非欧几里得的几何涟漪在水中翻涌，直刺识海深处。',
      choices: [
        {
          label: '直视深渊，铭记禁忌星图',
          hint: '损失 22 点理智，获得 1 张神话卡牌与 35 玄玉',
          effect: { type: 'gazeAbyss', sanLoss: 22, gold: 35 }
        },
        {
          label: '焚毁一张冗余旧牌献祭海眼',
          hint: '从卡组移除 1 张随机低费普通牌，回复 15 点理智',
          effect: { type: 'purgeWeakCard', sanGain: 15 }
        },
        {
          label: '闭目凝神，守住识海',
          hint: '回复 25 点理智',
          effect: { type: 'healAndSan', hq: 0, san: 25 }
        }
      ]
    },
    {
      id: 'ev_kunlun_spring',
      title: '瑶池灵泉残脉',
      artId: 'xuwangmu',
      text: '石缝间渗出一汪散发玉光的清泉，周围寸草不生却唯有几株不死草静静摇曳。',
      choices: [
        {
          label: '痛饮灵泉，重塑元神',
          hint: '回复 8 点祭坛生命，回复 25 点理智',
          effect: { type: 'healAndSan', hq: 8, san: 25 }
        },
        {
          label: '汲泉水拓印天命符',
          hint: '最大祭坛生命永久 +3，并回复 3 点生命',
          effect: { type: 'maxHpUp', amount: 3 }
        },
        {
          label: '采撷灵石换取盘缠',
          hint: '获得 45 枚玄玉',
          effect: { type: 'gainGold', amount: 45 }
        }
      ]
    },
    {
      id: 'ev_yellow_script',
      title: '残破戏台与《黄衣之王》',
      artId: 'hastur',
      text: '荒村戏台上，几张泛黄的宣纸在无风中自行翻页，戏文竟以篆书刻画着山海异兽跪拜苍白双月的奇景。',
      choices: [
        {
          label: '诵读第二幕秘词',
          hint: '获得【《黄衣之王》残幕+】与【黄衣迷障+】，损失 14 点理智',
          effect: { type: 'yellowGift', sanLoss: 14 }
        },
        {
          label: '点火焚毁戏台',
          hint: '回复 15 点理智，获得 28 玄玉',
          effect: { type: 'goldAndSan', gold: 28, san: 15 }
        }
      ]
    }
  ];

  SHF.EVENTS = EVENTS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EVENTS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
