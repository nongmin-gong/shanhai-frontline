/* Automated Unit & Headless Combat Verification for 山海诡线 (SHAN HAI FRONTLINE) */
const assert = require('assert');
const path = require('path');

// Load modules into globalThis.SHF just like index.html
require(path.join(__dirname, '../src/audio/sound.js'));
require(path.join(__dirname, '../src/data/factions.js'));
require(path.join(__dirname, '../src/data/relics.js'));
require(path.join(__dirname, '../src/data/cards.js'));
require(path.join(__dirname, '../src/data/encounters.js'));
require(path.join(__dirname, '../src/data/events.js'));
require(path.join(__dirname, '../src/ui/artwork.js'));
require(path.join(__dirname, '../src/ui/fx.js'));
require(path.join(__dirname, '../src/engine/progression.js'));
require(path.join(__dirname, '../src/engine/combat.js'));
require(path.join(__dirname, '../src/engine/campaign.js'));

const SHF = globalThis.SHF;

console.log('1. Verifying data integrity (factions, cards, relics, encounters, SVG art)...');
const collectible = SHF.getCollectibleCards();
assert(collectible.length >= 48, `Expected >=48 collectible cards, got ${collectible.length}`);

// Check every faction starter card & relic exists
for (const f of Object.values(SHF.FACTIONS)) {
  assert(SHF.RELICS[f.starterRelic], `Missing starter relic ${f.starterRelic}`);
  for (const cid of [...f.starterMain, ...f.starterAlly]) {
    assert(SHF.CARDS[cid], `Missing starter card ${cid} in faction ${f.id}`);
  }
}

// Check every encounter deck card exists
for (const enc of Object.values(SHF.ENCOUNTERS)) {
  for (const cid of enc.deck) {
    assert(SHF.CARDS[cid], `Missing card ${cid} in encounter ${enc.id}`);
  }
  if (enc.passiveHook && enc.passiveHook.cardId) {
    assert(SHF.CARDS[enc.passiveHook.cardId], `Missing passive summon card ${enc.passiveHook.cardId}`);
  }
}

// Check SVG artwork renders validly for every card
for (const c of Object.values(SHF.CARDS)) {
  const svg = SHF.renderArtSVG(c.artId, c.faction);
  assert(svg.includes('<svg') && svg.includes('</svg>'), `Invalid SVG for card ${c.id}`);
}
console.log(`   OK! Verified ${collectible.length} collectible cards, ${Object.keys(SHF.CARDS).length} total cards, ${Object.keys(SHF.RELICS).length} relics, ${Object.keys(SHF.ENCOUNTERS).length} encounters.`);

console.log('2. Verifying KARDS Frontline, Deploy/OP Cost, Beast vs Titan, Artillery, Aerial, Guard, Ambush, Countermeasures...');
{
  const run = SHF.Campaign.createNewRun('dahuang', 'kunlun');
  const enc = SHF.ENCOUNTERS.en_mountain_bandits;
  const engine = new SHF.CombatEngine(run, enc);
  const s = engine.state;

  // Give plenty of kredits for controlled rule verification
  s.playerMaxKredits = 10;
  s.playerKredits = 10;
  s.playerSupport = [];
  s.enemySupport = [];
  s.frontline = [];
  s.frontlineOwner = 'none';

  // Test A: Ground Beast in Support cannot hit enemy HQ; after advancing it CAN, but Beast cannot attack same turn it moved
  const beast = engine._summonToken('player', 'kl_qinglong_guard');
  beast.summoningSick = false;
  assert.strictEqual(engine.getValidAttackTargets(beast).length, 0, 'Ground unit in support with empty frontline must have 0 targets');
  assert.strictEqual(engine.canUnitMove(beast), true, 'Beast should be able to move into empty frontline');

  const kBefore = s.playerKredits;
  assert.strictEqual(engine.moveToFrontline(beast.uid), true, 'Beast moveToFrontline should succeed');
  assert.strictEqual(s.frontlineOwner, 'player', 'Frontline owner must become player');
  assert.strictEqual(s.playerKredits, kBefore - 1, 'Move must spend OP cost (1)');
  assert.strictEqual(engine.canUnitAttack(beast), false, 'Beast (Infantry) must NOT attack on the same turn it moved');

  // Test B: Titan CAN Move AND Attack in the same turn!
  const titan = engine._summonToken('player', 'dh_taotie_whelp');
  titan.summoningSick = false;
  assert.strictEqual(engine.moveToFrontline(titan.uid), true, 'Titan should advance into player-controlled frontline');
  assert.strictEqual(engine.canUnitAttack(titan), true, 'Titan (Tank) MUST be able to attack after moving in the same turn!');
  const hpBefore = s.enemyHp;
  assert.strictEqual(engine.attack(titan.uid, { type: 'hq', side: 'enemy' }), true, 'Titan in frontline attacks Enemy HQ');
  assert.strictEqual(s.enemyHp, hpBefore - engine.getEffectiveAtk(titan), 'Enemy HQ took Titan damage');

  // Test C: Guard in Enemy Support blocks attacking Enemy HQ
  const enemyGuard = engine._summonToken('enemy', 'kl_luwu');
  const enemyBack = engine._summonToken('enemy', 'kl_bifang');
  titan.attacksThisTurn = 0; // reset to test targeting
  const targetsWithGuard = engine.getValidAttackTargets(titan);
  assert.strictEqual(targetsWithGuard.length, 1, 'Guard must force targeting only the Guard unit in that line');
  assert.strictEqual(targetsWithGuard[0].uid, enemyGuard.uid, 'Only Guard unit is targetable');

  // Test D: Artillery attacks from Support Line with 0 retaliation vs non-Artillery!
  const arty = engine._summonToken('player', 'kl_bifang');
  arty.summoningSick = false;
  const pvArty = engine.previewCombat(arty, { type: 'unit', uid: enemyGuard.uid });
  assert.strictEqual(pvArty.noRetaliation, true, 'Artillery must take 0 retaliation from non-artillery Guard');
  const artyHpBefore = arty.hp;
  assert.strictEqual(engine.attack(arty.uid, { type: 'unit', uid: enemyGuard.uid }), true);
  assert.strictEqual(arty.hp, artyHpBefore, 'Artillery took 0 combat damage');

  // Test E: Aerial attacks from Support Line with 0 retaliation vs ground non-ambush!
  const air = engine._summonToken('player', 'dh_qiongqi_cub');
  air.summoningSick = false;
  const pvAir = engine.previewCombat(air, { type: 'unit', uid: enemyGuard.uid });
  assert.strictEqual(pvAir.noRetaliation, true, 'Aerial must take 0 retaliation from ground unit without ambush');

  // Test F: Ambush strikes FIRST and takes 0 damage if attacker dies!
  s.enemySupport = [];
  const ambushFox = engine._summonToken('enemy', 'dh_jiuwei_stalker'); // 3/2 Ambush
  const fragile = engine._summonToken('player', 'dh_qiongqi_cub'); // 2/1 Aerial
  fragile.summoningSick = false;
  const pvAmbush = engine.previewCombat(fragile, { type: 'unit', uid: ambushFox.uid });
  assert.strictEqual(pvAmbush.ambushFirst, true, 'Ambush must strike first even against aerial');
  assert.strictEqual(pvAmbush.killsTarget, false, 'Fragile attacker dies before dealing damage');
  engine.attack(fragile.uid, { type: 'unit', uid: ambushFox.uid });
  assert.strictEqual(ambushFox.hp, 2, 'Ambush defender took 0 damage because attacker died first');
  assert.strictEqual(engine.findUnit(fragile.uid), null, 'Fragile attacker died to ambush');

  // Test G: Countermeasure triggers when enemy attacks HQ (+ Xingtian frontline deathrattle!)
  s.frontline = [];
  s.frontlineOwner = 'enemy';
  const attackerEn = engine._summonToken('enemy', 'dh_xingtian_guard'); // 4/3, deathrattle: 2 dmg to HQ if in frontline
  s.enemySupport = [];
  attackerEn.zone = 'frontline';
  attackerEn.summoningSick = false;
  s.frontline.push(attackerEn);
  s.playerSupport = [];
  s.playerCounters = [SHF.createCardInstance('kl_counter_aegis')]; // negate attack + 3 dmg + pin
  s.activeSide = 'enemy';
  s.enemyKredits = 5;
  const pHpBefore = s.playerHp;
  engine.attack(attackerEn.uid, { type: 'hq', side: 'player' });
  // 4-dmg attack negated by Bagua Aegis; 3-dmg smite kills Xingtian Guard; Xingtian frontline deathrattle deals 2 dmg
  assert.strictEqual(s.playerHp, pHpBefore - 2, 'Bagua Aegis negated the 4-dmg attack; only Xingtian 2-dmg deathrattle landed');
  assert.strictEqual(engine.findUnit(attackerEn.uid), null, '3 dmg from Bagua Aegis must kill 3-HP Xingtian Guard');

  // Verify Bagua Aegis takes 0 total damage vs normal non-deathrattle attacker
  const normalEn = engine._summonToken('enemy', 'kl_luwu'); // 2/4
  s.enemySupport = [];
  normalEn.zone = 'frontline';
  normalEn.summoningSick = false;
  s.frontline = [normalEn];
  s.frontlineOwner = 'enemy';
  s.playerCounters = [SHF.createCardInstance('kl_counter_aegis')];
  const pHpBefore2 = s.playerHp;
  engine.attack(normalEn.uid, { type: 'hq', side: 'player' });
  assert.strictEqual(s.playerHp, pHpBefore2, 'Bagua Aegis completely negated HQ attack (0 dmg taken)');
  assert.strictEqual(normalEn.hp, 1, 'Normal attacker survived with 4 - 3 = 1 HP');
  assert.strictEqual(normalEn.pinned, true, 'Bagua Aegis pinned the surviving attacker');
}
console.log('   OK! All KARDS tactical rules passed!');

console.log('3. Verifying SAN thresholds (Divine / Eldritch / 0 SAN feedback) & Campaign Map generation...');
{
  const run = SHF.Campaign.createNewRun('rlyeh', 'carcosa');
  const engine = new SHF.CombatEngine(run, SHF.ENCOUNTERS.boss_xiangliu);
  const s = engine.state;
  s.san = 20; // Awakened!
  const deepOne = engine._summonToken('player', 'rl_deep_one');
  assert.strictEqual(engine.getEffectiveOpCost(deepOne, 'attack'), 0, 'Deep One has 0 OP');
  const byakhee = engine._summonToken('player', 'rl_byakhee');
  assert.strictEqual(engine.getEffectiveOpCost(byakhee, 'attack'), 0, 'Rlyeh main passive reduces Rlyeh OP by 1 when SAN <= 30');

  // 0 SAN end of turn penalty
  s.san = 0;
  const hpBefore = s.playerHp;
  engine.endTurn('player');
  assert.strictEqual(s.playerHp, hpBefore - 2, '0 SAN must inflict 2 mental collapse damage at end of turn');

  // Verify all 3 Act maps generate with valid reachability from row 0 to row 5 Boss
  for (let act = 1; act <= 3; act++) {
    const map = SHF.Campaign.generateActMap(act);
    assert.strictEqual(map.rows.length, 6);
    assert.strictEqual(map.rows[5].length, 1);
    assert.strictEqual(map.rows[5][0].type, 'boss');
    for (let r = 0; r < 5; r++) {
      for (const n of map.rows[r]) {
        assert(n.nextIds.length >= 1, `Node ${n.id} has no forward edges`);
      }
    }
  }
}
console.log('   OK! SAN mechanics & 3-Act Map generation passed!');

console.log('4. Simulating full AI vs Auto-Player battles across all 4 Main Factions & all 3 Act Bosses...');
{
  const pairs = [
    ['kunlun', 'dahuang', 'en_mountain_bandits'],
    ['dahuang', 'rlyeh', 'boss_xiangliu'],
    ['rlyeh', 'carcosa', 'boss_kunpeng'],
    ['carcosa', 'kunlun', 'boss_azathoth_dijiang']
  ];

  for (const [mainF, allyF, encId] of pairs) {
    const run = SHF.Campaign.createNewRun(mainF, allyF);
    const engine = new SHF.CombatEngine(run, SHF.ENCOUNTERS[encId]);
    let safety = 0;
    while (engine.state.phase === 'playing' && safety < 40) {
      safety++;
      if (engine.state.activeSide === 'player') {
        // Auto-player plays playable cards, advances, attacks
        for (let guard = 0; guard < 12 && engine.state.phase === 'playing'; guard++) {
          let did = false;
          for (let i = 0; i < engine.state.playerHand.length; i++) {
            if (engine.canPlayCard('player', i)) {
              const card = engine.state.playerHand[i];
              let target = { type: 'global' };
              if (card.unitClass === 'order') {
                const ts = engine.getValidOrderTargets('player', card);
                target = ts[0] || null;
              }
              if (engine.playCard('player', i, target)) { did = true; break; }
            }
          }
          if (did) continue;
          const mover = engine.state.playerSupport.find((u) => engine.canUnitMove(u) && u.unitClass !== 'artillery');
          if (mover && engine.moveToFrontline(mover.uid)) continue;
          const atk = engine.getAllUnits('player').find((u) => engine.canUnitAttack(u));
          if (atk) {
            const ts = engine.getValidAttackTargets(atk);
            if (ts.length > 0 && engine.attack(atk.uid, ts[0])) continue;
          }
          break;
        }
        if (engine.state.phase === 'playing') engine.endTurn('player');
      } else {
        for (let guard = 0; guard < 15 && engine.state.phase === 'playing'; guard++) {
          if (!engine.stepEnemyAI()) break;
        }
        if (engine.state.phase === 'playing') engine.endTurn('enemy');
      }
    }
    assert(engine.state.turn >= 2, `Battle ${encId} ended abnormally fast`);
    console.log(`   Simulated ${mainF}×${allyF} vs ${encId}: ${engine.state.phase} on turn ${engine.state.turn} (PlayerHP=${engine.state.playerHp}, EnemyHP=${engine.state.enemyHp}, SAN=${engine.state.san})`);
  }
}

console.log('5. Verifying 5-tier rarity pyramid, Gacha pity, Collection star-up, Talents, Quests, & 3 Apex Mythics...');
{
  const byR = { common: 0, rare: 0, epic: 0, legendary: 0, mythic: 0 };
  SHF.getCollectibleCards().forEach((c) => {
    assert(byR[c.rarity] !== undefined, `Unexpected rarity ${c.rarity} on ${c.id}`);
    byR[c.rarity] += 1;
  });
  console.log('   Rarity pyramid:', byR);
  assert(byR.common > byR.rare && byR.rare > byR.epic && byR.epic > byR.legendary && byR.legendary > byR.mythic, 'Rarity pyramid must strictly narrow toward Mythic!');
  assert.strictEqual(byR.mythic, 3, 'Exactly 3 Apex Mythic cards');

  // Verify cardback SVGs render cleanly for all 5 rarities
  for (const r of Object.keys(byR)) {
    const svg = SHF.renderCardBackSVG(r);
    assert(svg.includes('<svg') && svg.includes('</svg>'), `Invalid cardback SVG for ${r}`);
  }

  // Test 10-pull guarantee & pity
  const prof = SHF.Progression.getProfile();
  assert(prof.talismans >= 10, 'Welcome gift must include >=10 talismans for instant 10-pull');
  const tenRes = SHF.Progression.rollGacha(10);
  assert.strictEqual(tenRes.ok, true);
  assert.strictEqual(tenRes.results.length, 10);
  const hasEpicPlus = tenRes.results.some((r) => ['epic', 'legendary', 'mythic'].includes(r.rarity));
  assert.strictEqual(hasEpicPlus, true, '10-pull must guarantee at least 1 Epic+');

  // Test 60-pull Mythic hard pity
  prof.talismans += 100;
  prof.pityMythic = 59;
  const pityRes = SHF.Progression.rollGacha(1);
  assert.strictEqual(pityRes.results[0].rarity, 'mythic', '60th pull must hard-pity Mythic');

  // Test Crafting, Star Awakening, Loadout Carry-In & Talents (deterministic regardless of random pity pick)
  prof.dust += 5000;
  prof.essence += 500;
  const unownedMythic = ['my_pangu_pillar', 'my_cthulhu_dream', 'my_dijiang_chaos'].find(
    (id) => !SHF.Progression.getCardProgress(id).owned
  );
  assert(unownedMythic, 'At least 1 Mythic should still be unowned for craft test');
  const craftRes = SHF.Progression.craftCard(unownedMythic);
  assert.strictEqual(craftRes.ok, true);
  assert.strictEqual(SHF.Progression.getCardStar(unownedMythic), 1);
  const upRes = SHF.Progression.upgradeCardStar(unownedMythic, true);
  assert.strictEqual(upRes.ok, true);
  assert.strictEqual(upRes.star, 2);

  const loadRes = SHF.Progression.toggleLoadoutCard(unownedMythic);
  assert.strictEqual(loadRes.ok, true);
  assert.strictEqual(loadRes.equipped, true);

  const tRes = SHF.Progression.upgradeTalent('pillar_hp');
  assert.strictEqual(tRes.ok, true);

  const runWithMeta = SHF.Campaign.createNewRun('kunlun', 'dahuang');
  assert(runWithMeta.deck.some((c) => c.id === unownedMythic), 'Equipped Mythic loadout card must be in starting run deck!');
  assert.strictEqual(runWithMeta.maxHp, SHF.FACTIONS.kunlun.hqHp + 2, 'pillar_hp talent must boost starting maxHp by +2');

  // Test all 3 Apex Mythic abilities in CombatEngine
  const eng = new SHF.CombatEngine(runWithMeta, SHF.ENCOUNTERS.boss_xiangliu);
  eng.state.playerMaxKredits = 12;
  eng.state.playerKredits = 12;
  eng.state.san = 35; // Eldritch discount active for Cthulhu!
  const cthulhuCard = SHF.createCardInstance('my_cthulhu_dream');
  assert.strictEqual(eng.getEffectiveDeployCost(cthulhuCard, 'player'), 5, 'Cthulhu costs 5 when SAN <= 40');

  eng.state.playerHand = [
    SHF.createCardInstance('my_pangu_pillar'),
    cthulhuCard,
    SHF.createCardInstance('my_dijiang_chaos')
  ];
  eng.state.playerSupport = [];
  const en1 = eng._createUnitFromCard(SHF.createCardInstance('kl_luwu'), 'enemy', 'support'); // 4 HP Guard
  const en2 = eng._createUnitFromCard(SHF.createCardInstance('kl_luwu'), 'enemy', 'support'); // 4 HP Guard
  eng.state.enemySupport = [en1, en2];

  assert.strictEqual(eng.playCard('player', 0), true, 'Deploy Pangu Mythic');
  assert.strictEqual(eng.state.enemySupport[0].hp, 1, 'Pangu arrival dealt 3 AoE to 4-HP enemies');

  eng.state.playerKredits = 12;
  assert.strictEqual(eng.playCard('player', 1), true, 'Deploy Dijiang Mythic');
  const dijiang = eng.state.playerSupport.find((u) => u.id === 'my_dijiang_chaos');
  assert(dijiang && eng.canUnitAttack(dijiang), 'Dijiang has Blitz + Aerial and can attack immediately');
  assert.strictEqual(eng.attack(dijiang.uid, { type: 'unit', uid: en1.uid }), true, 'Dijiang storm attack on Guard');
  assert.strictEqual(eng.state.enemySupport.length, 0, 'Dijiang direct strike + 1 AoE storm finished BOTH 1-HP enemies!');
}

console.log('6. Verifying Altar Active Skills, Battlefield Resonances, KARDS Mulligan, Enemy Intent, UP Banners, Daily Blessing & Vault Milestones...');
{
  // A. Mulligan + Enemy Intent + Altar Active Skills across all 4 Pantheons
  for (const factionId of ['kunlun', 'dahuang', 'rlyeh', 'carcosa']) {
    const allyId = factionId === 'kunlun' ? 'dahuang' : 'kunlun';
    const r = SHF.Campaign.createNewRun(factionId, allyId);
    const eng = new SHF.CombatEngine(r, SHF.ENCOUNTERS.boss_xiangliu);
    assert.strictEqual(eng.state.mulliganAvailable, true, 'Mulligan must be available at start of Turn 1');
    const handLenBefore = eng.state.playerHand.length;
    assert.strictEqual(eng.mulliganSwap([0, 1]), true, 'Mulligan swap should succeed once');
    assert.strictEqual(eng.state.playerHand.length, handLenBefore, 'Hand size preserved after mulligan');
    assert.strictEqual(eng.state.mulliganAvailable, false, 'Mulligan cannot be used twice');
    assert.strictEqual(eng.mulliganSwap([0]), false, 'Second mulligan attempt must fail');

    const intent = eng.getEnemyIntent();
    assert(intent && typeof intent.text === 'string' && intent.text.length > 0, 'Enemy intent must return countdown text');

    eng.state.playerMaxKredits = 5;
    eng.state.playerKredits = 5;
    eng.state.playerSupport = [];
    if (factionId === 'carcosa') eng.state.san = 30;
    const expectedCost = factionId === 'carcosa' ? 1 : SHF.ALTAR_SKILLS[factionId].cost;
    assert.strictEqual(eng.getAltarSkillCost(), expectedCost, `Altar skill cost for ${factionId}`);
    assert.strictEqual(eng.canUseAltarSkill(), true, `Altar skill should be ready for ${factionId}`);
    const kBefore = eng.state.playerKredits;
    assert.strictEqual(eng.useAltarSkill(), true, `useAltarSkill must succeed for ${factionId}`);
    assert.strictEqual(eng.state.playerKredits, kBefore - expectedCost, 'Altar skill must deduct kredit cost');
    assert.strictEqual(eng.canUseAltarSkill(), false, 'Altar skill is once per turn');
  }

  // B. Live Battlefield Resonances (Frontline Wall & Air+Artillery)
  const r2 = SHF.Campaign.createNewRun('kunlun', 'dahuang');
  const eng2 = new SHF.CombatEngine(r2, SHF.ENCOUNTERS.en_mountain_bandits);
  eng2.state.playerSupport = [];
  eng2.state.frontline = [];
  eng2.state.frontlineOwner = 'player';
  const f1 = eng2._createUnitFromCard(SHF.createCardInstance('kl_luwu'), 'player', 'frontline');
  eng2.state.frontline.push(f1);
  const atkSingle = eng2.getEffectiveAtk(f1);
  const f2 = eng2._createUnitFromCard(SHF.createCardInstance('kl_luwu'), 'player', 'frontline');
  eng2.state.frontline.push(f2);
  const resFront = eng2.getActiveResonances();
  assert(resFront.some((x) => x.id === 'frontline_wall'), '2 player frontline units must activate frontline_wall resonance');
  assert.strictEqual(eng2.getEffectiveAtk(f1), atkSingle + 1, 'frontline_wall resonance must grant +1 ATK to frontline units');

  const arty = eng2._summonToken('player', 'kl_bifang');
  const air = eng2._summonToken('player', 'dh_qiongqi_cub');
  const resAir = eng2.getActiveResonances();
  assert(resAir.some((x) => x.id === 'air_artillery'), 'Artillery + Aerial must activate air_artillery resonance');
  assert.strictEqual(eng2.getEffectiveAtk(arty), arty.baseAtk + 1, 'air_artillery must grant +1 ATK to Artillery');
  assert.strictEqual(eng2.getEffectiveAtk(air), air.baseAtk + 1, 'air_artillery must grant +1 ATK to Aerial');

  // C. Rotating UP Banners, Daily Free Blessing & Vault Collection Milestones
  assert.strictEqual(Object.keys(SHF.Progression.GACHA_BANNERS).length, 3, 'Must expose 3 rotating Mythic UP banners');
  const prof = SHF.Progression.getProfile();
  prof.talismans += 20;
  const bannerRes = SHF.Progression.rollGacha(1, 'cthulhu_up');
  assert.strictEqual(bannerRes.ok, true);
  assert.strictEqual(bannerRes.bannerId, 'cthulhu_up', 'rollGacha must record selected bannerId');

  // Daily Blessing: claimable once per day
  prof.lastDailyDate = '';
  assert.strictEqual(SHF.Progression.canClaimDailyBlessing(), true);
  const tBefore = prof.talismans;
  const daily1 = SHF.Progression.claimDailyBlessing();
  assert.strictEqual(daily1.ok, true);
  assert.strictEqual(prof.talismans, tBefore + SHF.Progression.DAILY_BLESSING_REWARDS.talismans);
  assert.strictEqual(SHF.Progression.canClaimDailyBlessing(), false);
  assert.strictEqual(SHF.Progression.claimDailyBlessing().ok, false, 'Cannot double-claim daily blessing');

  // Collection Milestones: ensure 26-card chest becomes claimable and grants rewards once
  const allCollectible = SHF.getCollectibleCards();
  for (let i = 0; i < 28 && i < allCollectible.length; i++) {
    if (!prof.collection[allCollectible[i].id]) {
      prof.collection[allCollectible[i].id] = { shards: 0, star: 1 };
    }
  }
  const msList = SHF.Progression.getCollectionMilestones();
  assert.strictEqual(msList.length, 5, 'Should have 5 Vault collection milestones');
  const cm26 = msList.find((m) => m.id === 'cm_26');
  assert.strictEqual(cm26.claimable, true, 'cm_26 milestone must be claimable with >=26 cards');
  const tBeforeMs = prof.talismans;
  const claimMs = SHF.Progression.claimCollectionMilestone('cm_26');
  assert.strictEqual(claimMs.ok, true);
  assert.strictEqual(prof.talismans, tBeforeMs + cm26.rewards.talismans);
  assert.strictEqual(SHF.Progression.claimCollectionMilestone('cm_26').ok, false, 'Cannot double-claim milestone');
}
console.log('   OK! Altar skills, resonances, mulligan, intent, UP banners, daily blessing & vault milestones verified!');

console.log('7. Verifying Boss Phase II Awakening, Live Lethal Detector, Combo/MVP Stats, Daily Mutator Trial, 7-Day Login & Pull History...');
{
  // A. Daily Mutator Trial determinism & run creation
  const dt1 = SHF.Campaign.getDailyTrialInfo('2026-12-30');
  const dt2 = SHF.Campaign.getDailyTrialInfo('2026-12-30');
  assert.strictEqual(dt1.title, dt2.title, 'Daily trial must be deterministic for same date');
  assert.strictEqual(dt1.mutatorIds.length, 2, 'Daily trial must have 2 distinct mutators');
  assert.notStrictEqual(dt1.mainFaction, dt1.allyFaction, 'Daily trial main and ally factions must differ');

  const trialRun = SHF.Campaign.createNewRun('kunlun', 'dahuang', {
    isDailyTrial: true,
    dailyDateKey: '2026-12-30',
    mutators: ['mana_surge', 'eldritch_tide', 'frontline_fury', 'mythic_blessing']
  });
  assert.strictEqual(trialRun.isDailyTrial, true);
  assert.strictEqual(trialRun.san, 35, 'eldritch_tide mutator must set starting SAN to 35');
  assert(
    trialRun.deck.some((c) => c.rarity === 'mythic'),
    'mythic_blessing mutator must grant a Mythic card in starting deck'
  );

  // B. Boss Phase II Awakening + Live Lethal Detector + Combo & MVP Scorecard
  const bossEng = new SHF.CombatEngine(trialRun, SHF.ENCOUNTERS.boss_xiangliu);
  let phase2Payload = null;
  let comboEvents = [];
  bossEng.onEvent = (type, payload) => {
    if (type === 'bossPhase2') phase2Payload = payload;
    if (type === 'combo') comboEvents.push(payload.streak);
  };
  bossEng.state.playerMaxKredits = 10;
  bossEng.state.playerKredits = 10;
  bossEng.state.enemySupport = [];
  bossEng.state.frontline = [];
  bossEng.state.frontlineOwner = 'player';
  // Trigger Boss Phase II by dropping boss HP below 50% (use non-fury unit so 1 hit doesn't one-shot Boss)
  const halfHp = Math.ceil(bossEng.state.enemyMaxHp / 2);
  const strikeUnit = bossEng._createUnitFromCard(SHF.createCardInstance('kl_luwu'), 'player', 'frontline');
  strikeUnit.summoningSick = false;
  strikeUnit.atk = Math.max(1, bossEng.state.enemyHp - halfHp);
  bossEng.state.frontline.push(strikeUnit);
  assert.strictEqual(bossEng.hasLethalOnBoard().lethal, false, 'Not lethal yet before boss drops lower');

  // Attack enemy HQ to cross 50% HP threshold and trigger Boss Phase II!
  assert.strictEqual(bossEng.attack(strikeUnit.uid, { type: 'hq', side: 'enemy' }), true);
  assert(phase2Payload !== null, 'Boss Phase II must trigger when Boss drops to <= 50% HP');
  assert.strictEqual(bossEng.state.bossPhase2Triggered, true);

  // Now drop Boss HP to 4 and test Live Lethal Detector (ignoring any Guard by clearing enemy support)
  bossEng.state.enemySupport = [];
  bossEng.state.enemyHp = 4;
  strikeUnit.attacksThisTurn = 0;
  const lethalCheck = bossEng.hasLethalOnBoard();
  assert.strictEqual(lethalCheck.lethal, true, 'hasLethalOnBoard must detect guaranteed lethal');
  assert(lethalCheck.totalDamage >= 4);

  // Verify Combo Streak & MVP Summary
  bossEng.useAltarSkill();
  assert(comboEvents.some((st) => st >= 2), 'Multiple player actions in a turn must emit combo streak >= 2');
  const mvp = bossEng.getMvpSummary();
  assert(mvp.totalDmgDealt > 0 && mvp.mvpUnit && mvp.mvpUnit.id === 'kl_luwu', 'MVP summary must identify top-damage unit');

  // C. 7-Day Login Calendar + Pull History + Daily Trial First-Clear Reward
  const prof = SHF.Progression.getProfile();
  prof.dailyCycleCount = 6; // Ready for Day 7 jackpot!
  prof.lastDailyDate = '';
  const loginBefore = SHF.Progression.getDailyLoginStatus();
  assert.strictEqual(loginBefore.nextDay, 7);
  assert.strictEqual(loginBefore.days[6].jackpot, true);
  const tBeforeDay7 = prof.talismans;
  const day7Res = SHF.Progression.claimDailyBlessing();
  assert.strictEqual(day7Res.ok, true);
  assert.strictEqual(day7Res.day, 7);
  assert.strictEqual(day7Res.jackpot, true);
  assert.strictEqual(prof.talismans, tBeforeDay7 + 10, 'Day 7 jackpot must grant 10 talismans (free 10-pull!)');

  // Pull history recorded cleanly
  const histBefore = SHF.Progression.getPullHistory().length;
  SHF.Progression.rollGacha(1, 'dijiang_up');
  const histAfter = SHF.Progression.getPullHistory();
  assert(histAfter.length >= Math.min(60, histBefore + 1), 'rollGacha must log into pullHistory');
  assert.strictEqual(histAfter[0].bannerId, 'dijiang_up');

  // Daily Trial first-clear reward once per day
  prof.lastDailyTrialDate = '';
  assert.strictEqual(SHF.Progression.canClaimDailyTrialReward(), true);
  const dtRew = SHF.Progression.claimDailyTrialReward();
  assert.strictEqual(dtRew.ok, true);
  assert.strictEqual(dtRew.rewards.talismans, 4);
  assert.strictEqual(SHF.Progression.claimDailyTrialReward().ok, false, 'Cannot double-claim daily trial reward');
}
console.log('   OK! Boss Phase II, Lethal, Combo/MVP, Daily Trial, 7-Day Login & Pull History verified!');

console.log('\nALL AUTOMATED VERIFICATION TESTS PASSED SUCCESSFULLY!');
