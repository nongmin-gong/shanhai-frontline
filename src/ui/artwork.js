/* Bespoke Shan Hai Jing Woodblock × Lovecraftian Gold-Ink SVG Artwork Engine */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const PALETTES = {
    kunlun: { bg1: '#0d2224', bg2: '#071014', accent: '#45d4b0', gold: '#e5c478', glow: '#299c80' },
    dahuang: { bg1: '#2b1210', bg2: '#0d0709', accent: '#ef6044', gold: '#e3b25d', glow: '#b83227' },
    rlyeh: { bg1: '#15122e', bg2: '#070914', accent: '#8e74ff', gold: '#3dd4be', glow: '#5339b8' },
    carcosa: { bg1: '#281f0d', bg2: '#0d0b08', accent: '#f0c659', gold: '#d89b38', glow: '#a87d28' }
  };

  let _svgIdSeq = 0;

  function _rarityUnderlay(rarity, p, uid) {
    if (rarity === 'mythic') {
      return `
        <!-- Mythic Iridescent Cosmic-Gold Astrolabe & Starlight (Zero-Filter GPU-Crisp Halos) -->
        <g opacity="0.95">
          <circle cx="80" cy="56" r="54" fill="url(#mythicHalo_${uid})" opacity="0.46" />
          <!-- Layered soft-opacity sacred astrolabe glow rings -->
          <g fill="none">
            <circle cx="80" cy="56" r="46" stroke="url(#mythicIris_${uid})" stroke-opacity="0.18" stroke-width="4.4" />
            <circle cx="80" cy="56" r="46" stroke="url(#mythicIris_${uid})" stroke-opacity="0.88" stroke-width="1.35" stroke-dasharray="10 4 2 4" />
            <circle cx="80" cy="56" r="39" stroke="#ffe58f" stroke-opacity="0.16" stroke-width="3.2" />
            <circle cx="80" cy="56" r="39" stroke="#ffe58f" stroke-opacity="0.72" stroke-width="0.9" stroke-dasharray="3 5" />
            <circle cx="80" cy="56" r="31" stroke="#5cfce0" stroke-opacity="0.24" stroke-width="0.8" stroke-dasharray="2 3" />
            <!-- Static ornate interlocking hexagram sacred geometry -->
            <polygon points="80,8 122,80 38,80" stroke="url(#mythicIris_${uid})" stroke-opacity="0.16" stroke-width="3" />
            <polygon points="80,8 122,80 38,80" stroke="url(#mythicIris_${uid})" stroke-opacity="0.52" stroke-width="0.85" />
            <polygon points="80,104 122,32 38,32" stroke="#5cfce0" stroke-opacity="0.15" stroke-width="3" />
            <polygon points="80,104 122,32 38,32" stroke="#5cfce0" stroke-opacity="0.45" stroke-width="0.8" />
          </g>
          <!-- Cardinal Astrolabe Ticks -->
          <g stroke="#ffe89e" stroke-opacity="0.6" stroke-width="1">
            <line x1="80" y1="6" x2="80" y2="12" />
            <line x1="80" y1="100" x2="80" y2="106" />
            <line x1="30" y1="56" x2="36" y2="56" />
            <line x1="124" y1="56" x2="130" y2="56" />
          </g>
          <!-- Luminous Cosmic Starlight Sparkles with Layered Halos -->
          <g>
            <circle cx="20" cy="24" r="6" fill="#fff8d6" opacity="0.14" />
            <circle cx="20" cy="24" r="3.4" fill="#fff8d6" opacity="0.28" />
            <path d="M20 18 L21.6 22.4 L26 24 L21.6 25.6 L20 30 L18.4 25.6 L14 24 L18.4 22.4 Z" fill="#fff8d6" />

            <circle cx="140" cy="21" r="5.5" fill="#63ffe0" opacity="0.15" />
            <circle cx="140" cy="21" r="3" fill="#63ffe0" opacity="0.3" />
            <path d="M140 16 L141.4 19.6 L145 21 L141.4 22.4 L140 26 L138.6 22.4 L135 21 L138.6 19.6 Z" fill="#63ffe0" />

            <circle cx="136" cy="93" r="5.2" fill="#ff7aa8" opacity="0.16" />
            <circle cx="136" cy="93" r="2.8" fill="#ff7aa8" opacity="0.3" />
            <path d="M136 88 L137.3 91.7 L141 93 L137.3 94.3 L136 98 L134.7 94.3 L131 93 L134.7 91.7 Z" fill="#ff7aa8" />

            <circle cx="24" cy="90.5" r="4.8" fill="#fff8d6" opacity="0.15" />
            <path d="M24 86 L25.2 89.2 L28.5 90.5 L25.2 91.8 L24 95 L22.8 91.8 L19.5 90.5 L22.8 89.2 Z" fill="#fff8d6" />

            <circle cx="52" cy="14" r="3.2" fill="#ffe89e" opacity="0.22" />
            <circle cx="52" cy="14" r="1.2" fill="#ffe89e" />
            <circle cx="110" cy="15" r="3" fill="#68ffe5" opacity="0.22" />
            <circle cx="110" cy="15" r="1.1" fill="#68ffe5" />
          </g>
        </g>
      `;
    }

    if (rarity === 'legendary') {
      return `
        <!-- Legendary Radiant Sunray Glow -->
        <g opacity="0.85">
          <circle cx="80" cy="54" r="48" fill="url(#legSun_${uid})" opacity="0.34" />
          <g stroke="#ffe085" stroke-opacity="0.22" stroke-width="1.4" stroke-linecap="round">
            <line x1="80" y1="6" x2="80" y2="20" />
            <line x1="80" y1="92" x2="80" y2="108" />
            <line x1="22" y1="56" x2="38" y2="56" />
            <line x1="122" y1="56" x2="138" y2="56" />
            <line x1="36" y1="18" x2="48" y2="29" />
            <line x1="124" y1="18" x2="112" y2="29" />
            <line x1="36" y1="94" x2="48" y2="83" />
            <line x1="124" y1="94" x2="112" y2="83" />
          </g>
          <circle cx="80" cy="56" r="43" fill="none" stroke="url(#gold_${uid})" stroke-opacity="0.45" stroke-width="1.1" stroke-dasharray="6 3" />
        </g>
      `;
    }

    if (rarity === 'epic') {
      return `
        <!-- Epic Arcane Amethyst Corner Wisps -->
        <g opacity="0.8" fill="none" stroke-linecap="round">
          <path d="M6 34 C14 20 20 12 36 8" stroke="#b97aff" stroke-opacity="0.55" stroke-width="1.6" />
          <path d="M10 44 C18 30 28 20 46 14" stroke="#e2a8ff" stroke-opacity="0.28" stroke-width="1" />
          <path d="M154 34 C146 20 140 12 124 8" stroke="#b97aff" stroke-opacity="0.55" stroke-width="1.6" />
          <path d="M150 44 C142 30 132 20 114 14" stroke="#e2a8ff" stroke-opacity="0.28" stroke-width="1" />
          <path d="M6 84 C16 98 22 106 38 110" stroke="#9e63ff" stroke-opacity="0.5" stroke-width="1.5" />
          <path d="M154 84 C144 98 138 106 122 110" stroke="#9e63ff" stroke-opacity="0.5" stroke-width="1.5" />
          <circle cx="14" cy="14" r="1.5" fill="#d8a8ff" />
          <circle cx="146" cy="14" r="1.5" fill="#d8a8ff" />
          <circle cx="14" cy="102" r="1.3" fill="#b478ff" />
          <circle cx="146" cy="102" r="1.3" fill="#b478ff" />
        </g>
      `;
    }

    return '';
  }

  function _rarityOverlay(rarity, p, uid) {
    if (rarity === 'mythic') {
      return `
        <!-- Mythic Prismatic Filigree Corner Frame -->
        <g fill="none" stroke="url(#mythicIris_${uid})" stroke-width="1.3" opacity="0.88">
          <path d="M5 20 L5 5 L22 5 M9 14 L9 9 L16 9" />
          <path d="M155 20 L155 5 L138 5 M151 14 L151 9 L144 9" />
          <path d="M5 96 L5 111 L22 111 M9 102 L9 107 L16 107" />
          <path d="M155 96 L155 111 L138 111 M151 102 L151 107 L144 107" />
          <circle cx="5" cy="5" r="1.6" fill="#fff4c4" stroke="none" />
          <circle cx="155" cy="5" r="1.6" fill="#68ffe5" stroke="none" />
          <circle cx="5" cy="111" r="1.6" fill="#ff739b" stroke="none" />
          <circle cx="155" cy="111" r="1.6" fill="#fff4c4" stroke="none" />
        </g>
      `;
    }

    if (rarity === 'legendary') {
      return `
        <!-- Legendary Ornate Imperial-Gold Filigree Corner Frame -->
        <g fill="none" stroke="url(#gold_${uid})" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
          <path d="M5 22 L5 5 L24 5 M9 17 L9 9 L18 9 M5 13 Q13 13 13 5" stroke-width="1.35" />
          <path d="M155 22 L155 5 L136 5 M151 17 L151 9 L142 9 M155 13 Q147 13 147 5" stroke-width="1.35" />
          <path d="M5 94 L5 111 L24 111 M9 99 L9 107 L18 107 M5 103 Q13 103 13 111" stroke-width="1.35" />
          <path d="M155 94 L155 111 L136 111 M151 99 L151 107 L142 107 M155 103 Q147 103 147 111" stroke-width="1.35" />
          <polygon points="80,2 84,5 80,8 76,5" fill="#ffe794" stroke="none" />
          <polygon points="80,108 84,111 80,114 76,111" fill="#ffe794" stroke="none" />
        </g>
      `;
    }

    return '';
  }

  function renderArtSVG(artId, faction = 'kunlun', rarity = 'common') {
    const p = PALETTES[faction] || PALETTES.kunlun;
    const r = rarity || 'common';
    const uid = String(artId || 'art') + '_' + (++_svgIdSeq);
    const sceneFn = ART_SCENES[artId] || ART_SCENES.order_thunder;
    const inner = sceneFn(p, uid, r);
    const auraBoost = r === 'mythic' ? '0.48' : r === 'legendary' ? '0.42' : r === 'epic' ? '0.38' : '0.34';

    return `
      <svg class="card-art-svg" viewBox="0 0 160 116" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="bg_${uid}" cx="50%" cy="38%" r="72%">
            <stop offset="0%" stop-color="${p.bg1}" />
            <stop offset="100%" stop-color="${p.bg2}" />
          </radialGradient>
          <radialGradient id="aura_${uid}" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="${p.accent}" stop-opacity="${auraBoost}" />
            <stop offset="65%" stop-color="${p.glow}" stop-opacity="0.12" />
            <stop offset="100%" stop-color="${p.bg2}" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="gold_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff0ba" />
            <stop offset="45%" stop-color="${p.gold}" />
            <stop offset="100%" stop-color="#8a6428" />
          </linearGradient>
          <linearGradient id="mythicIris_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff5e84" />
            <stop offset="48%" stop-color="#ffe680" />
            <stop offset="100%" stop-color="#4fffe0" />
          </linearGradient>
          <radialGradient id="mythicHalo_${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffe89e" stop-opacity="0.65" />
            <stop offset="55%" stop-color="#ff5c8a" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#45ffd8" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="legSun_${uid}" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="#ffe999" stop-opacity="0.72" />
            <stop offset="55%" stop-color="#e5a93c" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#e5a93c" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="160" height="116" fill="url(#bg_${uid})" />
        <rect width="160" height="116" fill="url(#aura_${uid})" />
        <!-- Subtle woodblock mountain mist & starfield -->
        <g opacity="0.24">
          <path d="M0 95 Q30 72 60 88 T120 80 T160 92 L160 116 L0 116 Z" fill="${p.glow}" />
          <circle cx="24" cy="20" r="1.2" fill="${p.gold}" />
          <circle cx="136" cy="18" r="1.4" fill="${p.gold}" />
          <circle cx="118" cy="34" r="0.9" fill="#fff" />
          <circle cx="42" cy="30" r="0.8" fill="#fff" />
        </g>
        <!-- Subtle bronze ritual halo -->
        <circle cx="80" cy="56" r="44" fill="none" stroke="${p.gold}" stroke-opacity="0.16" stroke-width="0.9" stroke-dasharray="4 3" />
        <circle cx="80" cy="56" r="36" fill="none" stroke="${p.accent}" stroke-opacity="0.14" stroke-width="0.7" />
        ${_rarityUnderlay(r, p, uid)}
        ${inner}
        ${_rarityOverlay(r, p, uid)}
        <!-- Fine ink vignette -->
        <rect width="160" height="116" fill="none" stroke="#000" stroke-opacity="0.45" stroke-width="4" />
      </svg>
    `;
  }

  function renderCardBackSVG(rarity = 'common') {
    const r = rarity || 'common';
    const uid = 'cardback_' + r + '_' + (++_svgIdSeq);

    const themes = {
      common: {
        c1: '#c29963', c2: '#7a5934', bg1: '#1a1510', bg2: '#080706',
        rim: '#9c7848', glow: '#b88c52', ringOp: '0.45'
      },
      rare: {
        c1: '#6be6ff', c2: '#2d8bb8', bg1: '#0e1d2b', bg2: '#050912',
        rim: '#48b8d6', glow: '#54f0d0', ringOp: '0.68'
      },
      epic: {
        c1: '#d299ff', c2: '#7b3fd9', bg1: '#1e1033', bg2: '#080512',
        rim: '#a66bff', glow: '#e07aff', ringOp: '0.78'
      },
      legendary: {
        c1: '#fff0a8', c2: '#d48d24', bg1: '#291c0a', bg2: '#0b0805',
        rim: '#f2c15a', glow: '#ffd966', ringOp: '0.88'
      },
      mythic: {
        c1: '#ffe685', c2: '#ff4f7a', bg1: '#240c1f', bg2: '#06070d',
        rim: '#ffe17d', glow: '#52ffe0', ringOp: '0.96'
      }
    };
    const t = themes[r] || themes.common;

    let centralSeal = '';
    if (r === 'common') {
      // Antique bronze Bagua-knot talisman seal
      centralSeal = `
        <g stroke="url(#cbGold_${uid})" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="80,68 110,80 122,110 110,140 80,152 50,140 38,110 50,80" fill="#120e0a" fill-opacity="0.72" stroke-width="1.6" />
          <circle cx="80" cy="110" r="24" stroke-opacity="0.7" stroke-width="1.1" stroke-dasharray="4 3" />
          <rect x="64" y="94" width="32" height="32" transform="rotate(45 80 110)" stroke-width="1.3" />
          <circle cx="80" cy="110" r="10" fill="#211810" stroke-width="1.5" />
          <circle cx="80" cy="110" r="3.5" fill="${t.c1}" stroke="none" />
        </g>
      `;
    } else if (r === 'rare') {
      // Glowing sapphire jade star seal (layered soft-opacity halos)
      centralSeal = `
        <g>
          <circle cx="80" cy="110" r="46" fill="url(#cbSealGlow_${uid})" opacity="0.52" />
          <circle cx="80" cy="110" r="38" fill="none" stroke="${t.glow}" stroke-opacity="0.18" stroke-width="4.2" />
          <circle cx="80" cy="110" r="38" fill="none" stroke="${t.glow}" stroke-opacity="0.5" stroke-width="1.2" stroke-dasharray="5 3" />
          <circle cx="80" cy="110" r="28" fill="#081a24" fill-opacity="0.86" stroke="${t.c1}" stroke-width="1.6" />
          <polygon points="80,74 87,103 116,110 87,117 80,146 73,117 44,110 73,103" fill="${t.glow}" fill-opacity="0.18" />
          <polygon points="80,74 87,103 116,110 87,117 80,146 73,117 44,110 73,103" fill="url(#cbSeal_${uid})" fill-opacity="0.76" stroke="#d9fbff" stroke-width="1.1" />
          <polygon points="80,88 94,110 80,132 66,110" fill="#0b2430" stroke="${t.glow}" stroke-width="1.2" />
          <circle cx="80" cy="110" r="8" fill="#54f0d0" opacity="0.24" />
          <circle cx="80" cy="110" r="4.5" fill="#e6ffff" />
        </g>
      `;
    } else if (r === 'epic') {
      // Blazing violet eldritch eye seal (layered soft-opacity halos)
      centralSeal = `
        <g>
          <circle cx="80" cy="110" r="48" fill="url(#cbSealGlow_${uid})" opacity="0.58" />
          <circle cx="80" cy="110" r="40" fill="none" stroke="${t.c1}" stroke-opacity="0.16" stroke-width="4" />
          <circle cx="80" cy="110" r="40" fill="none" stroke="${t.c1}" stroke-opacity="0.48" stroke-width="1.2" stroke-dasharray="3 4" />
          <path d="M50 76 C68 62 92 62 110 76 M50 144 C68 158 92 158 110 144" fill="none" stroke="${t.glow}" stroke-opacity="0.25" stroke-width="4" stroke-linecap="round" />
          <path d="M50 76 C68 62 92 62 110 76 M50 144 C68 158 92 158 110 144" fill="none" stroke="${t.glow}" stroke-width="1.4" stroke-linecap="round" />
          <path d="M36 110 Q80 72 124 110 Q80 148 36 110 Z" fill="#10061f" stroke="${t.c1}" stroke-opacity="0.28" stroke-width="4.8" />
          <path d="M36 110 Q80 72 124 110 Q80 148 36 110 Z" fill="#10061f" stroke="${t.c1}" stroke-width="1.8" />
          <circle cx="80" cy="110" r="20" fill="${t.glow}" opacity="0.2" />
          <circle cx="80" cy="110" r="16" fill="url(#cbSeal_${uid})" fill-opacity="0.88" stroke="#f0d6ff" stroke-width="1.1" />
          <ellipse cx="80" cy="110" rx="4.2" ry="14" fill="#07020f" stroke="#ffd4ff" stroke-width="0.9" />
          <circle cx="80" cy="110" r="5" fill="#fff5ff" opacity="0.22" />
          <circle cx="80" cy="110" r="2.2" fill="#fff5ff" />
        </g>
      `;
    } else if (r === 'legendary') {
      // Radiant imperial gold sun-wheel seal with filigree rays
      centralSeal = `
        <g>
          <circle cx="80" cy="110" r="50" fill="url(#cbSealGlow_${uid})" opacity="0.68" />
          <g stroke="#ffe794" stroke-linecap="round" opacity="0.9">
            <line x1="80" y1="62" x2="80" y2="76" stroke-width="1.8" />
            <line x1="80" y1="144" x2="80" y2="158" stroke-width="1.8" />
            <line x1="32" y1="110" x2="46" y2="110" stroke-width="1.8" />
            <line x1="114" y1="110" x2="128" y2="110" stroke-width="1.8" />
            <line x1="46" y1="76" x2="57" y2="87" stroke-width="1.4" />
            <line x1="114" y1="76" x2="103" y2="87" stroke-width="1.4" />
            <line x1="46" y1="144" x2="57" y2="133" stroke-width="1.4" />
            <line x1="114" y1="144" x2="103" y2="133" stroke-width="1.4" />
          </g>
          <circle cx="80" cy="110" r="34" fill="none" stroke="#ffdf7a" stroke-opacity="0.22" stroke-width="5" />
          <circle cx="80" cy="110" r="34" fill="#1c1206" fill-opacity="0.86" stroke="url(#cbGold_${uid})" stroke-width="1.8" />
          <circle cx="80" cy="110" r="26" fill="none" stroke="#ffdf7a" stroke-opacity="0.72" stroke-width="1" stroke-dasharray="6 3" />
          <polygon points="80,82 90,100 108,110 90,120 80,138 70,120 52,110 70,100" fill="url(#cbSeal_${uid})" fill-opacity="0.88" stroke="#fff7d1" stroke-width="1.2" />
          <circle cx="80" cy="110" r="12" fill="#ffe794" opacity="0.2" />
          <circle cx="80" cy="110" r="9" fill="#2b1906" stroke="#fff2b8" stroke-width="1.4" />
          <circle cx="80" cy="110" r="4" fill="#fffbe0" />
        </g>
      `;
    } else {
      // Mythic: static museum-grade multi-layered prismatic cosmic astrolabe seal (0 filters, 0 SMIL animations)
      centralSeal = `
        <g>
          <circle cx="80" cy="110" r="56" fill="url(#cbMythicHalo_${uid})" opacity="0.72" />
          <circle cx="80" cy="110" r="44" fill="none" stroke="url(#cbMythic_${uid})" stroke-opacity="0.2" stroke-width="5" />
          <circle cx="80" cy="110" r="44" fill="none" stroke="url(#cbMythic_${uid})" stroke-width="1.4" stroke-dasharray="10 4 2 4" />
          <circle cx="80" cy="110" r="37" fill="none" stroke="#5cfce0" stroke-opacity="0.2" stroke-width="3.6" />
          <circle cx="80" cy="110" r="37" fill="none" stroke="#5cfce0" stroke-opacity="0.82" stroke-width="1.1" stroke-dasharray="4 4" />
          <circle cx="80" cy="110" r="30" fill="#140716" fill-opacity="0.9" stroke="#ffe68c" stroke-opacity="0.28" stroke-width="4.4" />
          <circle cx="80" cy="110" r="30" fill="none" stroke="#ffe68c" stroke-width="1.6" />
          <polygon points="80,74 111,128 49,128" fill="none" stroke="#ff5e88" stroke-opacity="0.24" stroke-width="3.4" />
          <polygon points="80,74 111,128 49,128" fill="none" stroke="#ff5e88" stroke-width="1.2" />
          <polygon points="80,146 111,92 49,92" fill="none" stroke="#52ffe0" stroke-opacity="0.22" stroke-width="3.4" />
          <polygon points="80,146 111,92 49,92" fill="none" stroke="#52ffe0" stroke-width="1.2" />
          <g stroke="#fff2b8" stroke-opacity="0.7" stroke-width="1.1" stroke-linecap="round">
            <line x1="80" y1="60" x2="80" y2="68" />
            <line x1="80" y1="152" x2="80" y2="160" />
            <line x1="30" y1="110" x2="38" y2="110" />
            <line x1="122" y1="110" x2="130" y2="110" />
          </g>
          <circle cx="80" cy="110" r="19" fill="url(#cbMythic_${uid})" opacity="0.24" />
          <circle cx="80" cy="110" r="14" fill="url(#cbMythic_${uid})" fill-opacity="0.9" stroke="#fff7d4" stroke-width="1.3" />
          <circle cx="80" cy="110" r="8.5" fill="#ffffff" opacity="0.25" />
          <circle cx="80" cy="110" r="5.5" fill="#ffffff" />
        </g>
      `;
    }

    return `
      <svg class="card-back-svg" viewBox="0 0 160 220" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="cbBg_${uid}" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stop-color="${t.bg1}" />
            <stop offset="100%" stop-color="${t.bg2}" />
          </radialGradient>
          <radialGradient id="cbAura_${uid}" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stop-color="${t.glow}" stop-opacity="${t.ringOp}" />
            <stop offset="55%" stop-color="${t.c2}" stop-opacity="0.16" />
            <stop offset="100%" stop-color="${t.bg2}" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="cbGold_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f7e2a8" />
            <stop offset="50%" stop-color="${t.rim}" />
            <stop offset="100%" stop-color="${t.c2}" />
          </linearGradient>
          <linearGradient id="cbSeal_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${t.c1}" />
            <stop offset="100%" stop-color="${t.c2}" />
          </linearGradient>
          <linearGradient id="cbMythic_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff4d79" />
            <stop offset="50%" stop-color="#ffe885" />
            <stop offset="100%" stop-color="#48ffe0" />
          </linearGradient>
          <radialGradient id="cbSealGlow_${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${t.c1}" stop-opacity="0.55" />
            <stop offset="45%" stop-color="${t.glow}" stop-opacity="0.24" />
            <stop offset="100%" stop-color="${t.bg2}" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="cbMythicHalo_${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffe885" stop-opacity="0.65" />
            <stop offset="42%" stop-color="#ff4d79" stop-opacity="0.34" />
            <stop offset="76%" stop-color="#48ffe0" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#06070d" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Obsidian Stone Base -->
        <rect width="160" height="220" rx="8" fill="url(#cbBg_${uid})" />
        <rect width="160" height="220" rx="8" fill="url(#cbAura_${uid})" />

        <!-- Archaic Woodblock Cloud & Mountain Horizon Pattern -->
        <g opacity="0.2" stroke="${t.rim}" fill="none" stroke-width="0.8">
          <path d="M16 48 Q48 36 80 48 T144 48" />
          <path d="M16 172 Q48 184 80 172 T144 172" />
          <path d="M22 194 Q50 178 80 190 T138 194" />
          <path d="M22 26 Q50 42 80 30 T138 26" />
        </g>

        <!-- Outer Bronze & Gold Ritual Frame -->
        <rect x="8" y="8" width="144" height="204" rx="5" fill="none" stroke="url(#cbGold_${uid})" stroke-width="1.8" />
        <rect x="14" y="14" width="132" height="192" rx="3" fill="none" stroke="${t.rim}" stroke-opacity="0.45" stroke-width="0.9" stroke-dasharray="4 2" />

        <!-- Shan Hai Jing Fretwork Corner Brackets -->
        <g fill="none" stroke="url(#cbGold_${uid})" stroke-width="1.4" stroke-linecap="square">
          <path d="M14 32 L14 14 L32 14 M19 26 L19 19 L26 19" />
          <path d="M146 32 L146 14 L128 14 M141 26 L141 19 L134 19" />
          <path d="M14 188 L14 206 L32 206 M19 194 L19 201 L26 201" />
          <path d="M146 188 L146 206 L128 206 M141 194 L141 201 L134 201" />
        </g>

        <!-- Top & Bottom Sacred Pillars / Axis -->
        <g stroke="${t.rim}" stroke-opacity="0.55" stroke-width="1.1">
          <line x1="80" y1="18" x2="80" y2="56" />
          <line x1="80" y1="164" x2="80" y2="202" />
          <circle cx="80" cy="34" r="5" fill="#0d0b10" stroke="${t.c1}" stroke-width="1.1" />
          <circle cx="80" cy="186" r="5" fill="#0d0b10" stroke="${t.c1}" stroke-width="1.1" />
        </g>

        <!-- Central Rarity Ritual Seal -->
        ${centralSeal}

        <!-- Subtle Constellation Dots -->
        <g fill="${t.c1}" opacity="0.65">
          <circle cx="32" cy="56" r="1.1" />
          <circle cx="128" cy="56" r="1.1" />
          <circle cx="32" cy="164" r="1.1" />
          <circle cx="128" cy="164" r="1.1" />
        </g>

        <!-- Deep Ink Vignette -->
        <rect width="160" height="220" rx="8" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="4" />
      </svg>
    `;
  }

  const ART_SCENES = {
    // 陆吾：昆仑九尾虎神
    luwu: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Radiating nine spirit tails -->
        <path d="M80 78 C50 75 26 52 20 28 C34 40 48 56 68 64" fill="${p.glow}" fill-opacity="0.28" stroke-width="1.3"/>
        <path d="M80 78 C110 75 134 52 140 28 C126 40 112 56 92 64" fill="${p.glow}" fill-opacity="0.28" stroke-width="1.3"/>
        <path d="M80 74 C44 62 32 34 38 14 C48 32 60 50 74 58" fill="none" stroke="${p.accent}" stroke-width="1.4"/>
        <path d="M80 74 C116 62 128 34 122 14 C112 32 100 50 86 58" fill="none" stroke="${p.accent}" stroke-width="1.4"/>
        <!-- Armored guardian torso -->
        <path d="M56 108 L62 66 L80 56 L98 66 L104 108 Z" fill="#102226" stroke-width="1.6"/>
        <path d="M62 72 L80 82 L98 72 M66 86 L80 94 L94 86" fill="none" stroke-width="1.2"/>
        <!-- Tiger Deity Head + Bronze Crown -->
        <polygon points="80,22 72,34 88,34" fill="${p.gold}" stroke="none"/>
        <path d="M62 42 L68 30 L80 34 L92 30 L98 42 L94 58 L80 65 L66 58 Z" fill="#172d30" stroke-width="1.7"/>
        <path d="M70 46 L76 48 L70 50 Z M90 46 L84 48 L90 50 Z" fill="${p.accent}" stroke="none"/>
        <path d="M74 57 Q80 61 86 57" fill="none" stroke="${p.gold}" stroke-width="1.5"/>
        <!-- Jade rune on chest -->
        <polygon points="80,68 85,75 80,82 75,75" fill="${p.accent}" stroke="${p.gold}" stroke-width="1"/>
      </g>
    `,

    // 青龙禁卫
    qinglong: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <path d="M22 92 C36 60 56 32 82 36 C106 40 112 68 94 78 C78 86 64 70 76 58" fill="none" stroke="${p.accent}" stroke-width="5.5" stroke-opacity="0.35"/>
        <path d="M22 92 C36 60 56 32 82 36 C106 40 112 68 94 78 C78 86 64 70 76 58" fill="none" stroke="${p.accent}" stroke-width="2.2"/>
        <!-- Halberd & Shield -->
        <line x1="118" y1="16" x2="112" y2="108" stroke="${p.gold}" stroke-width="2"/>
        <path d="M118 22 C132 26 132 42 116 44 Z" fill="${p.accent}" fill-opacity="0.4" stroke="${p.gold}" stroke-width="1.4"/>
        <!-- Dragon head -->
        <path d="M72 52 L88 44 L96 54 L84 62 Z" fill="#102926" stroke-width="1.6"/>
        <path d="M78 44 L72 28 M84 44 L86 26" stroke="${p.gold}" stroke-width="1.4"/>
        <circle cx="84" cy="52" r="2.2" fill="#fff2a6" stroke="none"/>
      </g>
    `,

    // 昆仑司羿：神射手
    archer: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <!-- Great Kunlun Bow -->
        <path d="M52 22 C96 28 102 86 52 96" fill="none" stroke="${p.gold}" stroke-width="2.6"/>
        <line x1="52" y1="22" x2="40" y2="59" stroke="#e8e2cc" stroke-opacity="0.7" stroke-width="1"/>
        <line x1="52" y1="96" x2="40" y2="59" stroke="#e8e2cc" stroke-opacity="0.7" stroke-width="1"/>
        <!-- Blazing Jade Arrow -->
        <line x1="36" y1="59" x2="136" y2="59" stroke="${p.accent}" stroke-width="2.4"/>
        <polygon points="142,59 126,52 130,59 126,66" fill="#fff4b8" stroke="${p.gold}" stroke-width="1"/>
        <!-- Radiant target rings -->
        <circle cx="122" cy="59" r="14" fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1.2"/>
        <circle cx="122" cy="59" r="22" fill="none" stroke="${p.gold}" stroke-opacity="0.25" stroke-width="1" stroke-dasharray="3 3"/>
      </g>
    `,

    // 毕方天火：独足火鹤
    bifang: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Blazing arcs of fireballs -->
        <path d="M88 46 Q116 26 142 36" fill="none" stroke="#ff6c38" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="136" cy="34" r="6.5" fill="#ff5a2a" stroke="#ffe082" stroke-width="1.5"/>
        <circle cx="116" cy="30" r="4" fill="#ff8438" stroke="none"/>
        <!-- Wings -->
        <path d="M76 58 C54 30 28 24 18 40 C34 46 46 56 64 68 Z" fill="#8f2518" fill-opacity="0.75" stroke="${p.gold}" stroke-width="1.5"/>
        <path d="M82 56 C100 32 122 36 128 52 C110 54 98 62 84 68 Z" fill="#215e52" fill-opacity="0.8" stroke="${p.gold}" stroke-width="1.5"/>
        <!-- Crane neck & crest -->
        <path d="M74 68 C70 50 78 36 86 30 C92 26 98 28 106 32 L92 36 C86 42 84 56 84 72 Z" fill="#183834" stroke-width="1.5"/>
        <circle cx="88" cy="32" r="2" fill="#ffe169" stroke="none"/>
        <!-- Single mythic leg -->
        <line x1="78" y1="74" x2="78" y2="104" stroke="${p.gold}" stroke-width="2.2"/>
        <path d="M70 104 L78 99 L87 104" fill="none" stroke-width="1.6"/>
      </g>
    `,

    // 应龙驭雷：翼龙 (Key Boss — AAA Enriched)
    yinglong: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Stormy Kunlun peaks & rolling river waves -->
        <path d="M0 92 L24 72 L46 86 L72 68 L104 88 L134 70 L160 88 L160 116 L0 116 Z" fill="#091a1c" stroke="${p.gold}" stroke-opacity="0.28" stroke-width="0.9" />
        <path d="M0 102 Q24 94 48 102 T96 102 T144 102 T160 100" fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1.3" />
        <!-- Sacred Bagua thunder-seal behind head -->
        <polygon points="80,10 102,19 111,41 102,63 80,72 58,63 49,41 58,19" fill="none" stroke="${p.gold}" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="4 2" />
        <!-- Forked Celestial Lightning Bolts (Layered Soft-Opacity Plasma Glow) -->
        <g>
          <polyline points="20,10 34,32 26,37 44,64" fill="none" stroke="#52ffd9" stroke-opacity="0.24" stroke-width="5.5" />
          <polyline points="140,12 124,35 132,40 116,66" fill="none" stroke="#52ffd9" stroke-opacity="0.24" stroke-width="5.5" />
          <polyline points="20,10 34,32 26,37 44,64" fill="none" stroke="#96ffea" stroke-width="2" />
          <polyline points="140,12 124,35 132,40 116,66" fill="none" stroke="#96ffea" stroke-width="2" />
          <polyline points="34,32 45,30 40,42" fill="none" stroke="#fff0a6" stroke-width="1.1" />
        </g>
        <!-- Sweeping Imperial Dragon Wings with feather ribs -->
        <path d="M76 58 C52 22 20 18 8 44 C28 46 46 56 64 76 Z" fill="#133a36" fill-opacity="0.9" stroke="${p.gold}" stroke-width="1.6" />
        <path d="M70 54 C48 32 28 30 16 42 M68 60 C46 42 32 44 22 50" fill="none" stroke="${p.accent}" stroke-opacity="0.55" stroke-width="1" />
        <path d="M84 58 C108 22 140 18 152 44 C132 46 114 56 96 76 Z" fill="#133a36" fill-opacity="0.9" stroke="${p.gold}" stroke-width="1.6" />
        <path d="M90 54 C112 32 132 30 144 42 M92 60 C114 42 128 44 138 50" fill="none" stroke="${p.accent}" stroke-opacity="0.55" stroke-width="1" />
        <!-- Coiling Dragon Body with Gold Dorsal Spines -->
        <path d="M48 106 C58 82 102 86 98 64 C94 46 66 48 76 30" fill="none" stroke="${p.gold}" stroke-width="7" stroke-opacity="0.3" />
        <path d="M48 106 C58 82 102 86 98 64 C94 46 66 48 76 30" fill="none" stroke="#184a43" stroke-width="4.5" />
        <path d="M48 106 C58 82 102 86 98 64 C94 46 66 48 76 30" fill="none" stroke="${p.accent}" stroke-width="1.8" stroke-dasharray="3 2" />
        <!-- Horned Dragon Head + Whiskers -->
        <path d="M66 28 L80 18 L94 28 L88 44 L72 44 Z" fill="#1a3d38" stroke="${p.gold}" stroke-width="1.7" />
        <path d="M72 21 L62 8 M88 21 L98 8" stroke="${p.gold}" stroke-width="1.8" />
        <path d="M68 38 C56 42 52 34 46 38 M92 38 C104 42 108 34 114 38" fill="none" stroke="#ffe599" stroke-width="1.1" />
        <!-- Glowing Dragon Eyes & Thunder Pearl (Layered Halos) -->
        <g>
          <circle cx="75" cy="32" r="5" fill="#fff6b8" opacity="0.22" />
          <circle cx="85" cy="32" r="5" fill="#fff6b8" opacity="0.22" />
          <polygon points="72,30 78,32 74,35" fill="#fff6b8" />
          <polygon points="88,30 82,32 86,35" fill="#fff6b8" />
          <circle cx="80" cy="68" r="10.5" fill="#52ffd9" opacity="0.16" />
          <circle cx="80" cy="68" r="7.8" fill="#52ffd9" opacity="0.28" />
          <circle cx="80" cy="68" r="5.5" fill="#52ffd9" fill-opacity="0.52" stroke="#fff0a6" stroke-width="1.2" />
          <circle cx="80" cy="68" r="2.3" fill="#ffffff" />
        </g>
      </g>
    `,

    // 监兵白虎
    baihu: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <path d="M36 96 C46 58 62 42 80 42 C98 42 114 58 124 96 Z" fill="#1d2b30" stroke-width="1.6"/>
        <path d="M52 46 L60 24 L80 34 L100 24 L108 46 L98 68 L80 76 L62 68 Z" fill="#dce7e8" fill-opacity="0.16" stroke="#e4eef0" stroke-width="1.8"/>
        <!-- Tiger forehead 王 stripes -->
        <path d="M72 40 L88 40 M74 45 L86 45 M80 36 L80 48" stroke="${p.gold}" stroke-width="1.5"/>
        <polygon points="66,52 75,54 68,57" fill="${p.accent}" stroke="none"/>
        <polygon points="94,52 85,54 92,57" fill="${p.accent}" stroke="none"/>
        <path d="M70 65 L75 72 L80 66 L85 72 L90 65" fill="none" stroke="#fff" stroke-width="1.4"/>
      </g>
    `,

    // 玄武镇渊
    xuanwu: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <!-- Ancient bronze tortoise shell dome -->
        <path d="M30 88 C32 46 54 34 80 34 C106 34 128 46 130 88 Z" fill="#10292d" stroke-width="2"/>
        <!-- Hexagonal shell runes -->
        <polygon points="80,44 96,54 96,72 80,82 64,72 64,54" fill="${p.glow}" fill-opacity="0.28" stroke-width="1.4"/>
        <line x1="80" y1="34" x2="80" y2="44" stroke-width="1.2"/>
        <line x1="64" y1="54" x2="38" y2="58" stroke-width="1.2"/>
        <line x1="96" y1="54" x2="122" y2="58" stroke-width="1.2"/>
        <!-- Coiling Black Serpent around shell -->
        <path d="M40 94 C36 62 56 26 84 22 C110 18 126 42 118 68" fill="none" stroke="${p.accent}" stroke-width="3.2"/>
        <polygon points="118,68 126,64 122,76" fill="${p.accent}" stroke="none"/>
      </g>
    `,

    // 西王母神谕 (Legendary — AAA Enriched)
    xuwangmu: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Kunlun snowy peaks & Jade Pool mist ripples -->
        <path d="M0 94 L28 74 L52 88 L80 68 L108 88 L132 74 L160 94 L160 116 L0 116 Z" fill="#0b1f22" stroke="${p.gold}" stroke-opacity="0.28" stroke-width="0.9" />
        <ellipse cx="80" cy="106" rx="56" ry="7" fill="none" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1" />
        <!-- Multi-ringed Jade-Gold Sheng Sacred Geometry Halo (Layered Soft Halos) -->
        <g>
          <circle cx="80" cy="44" r="30" fill="none" stroke="${p.gold}" stroke-opacity="0.18" stroke-width="4.5" />
          <circle cx="80" cy="44" r="30" fill="${p.accent}" fill-opacity="0.12" stroke="url(#gold_${uid})" stroke-width="1.5" />
          <circle cx="80" cy="44" r="37" fill="none" stroke="${p.gold}" stroke-opacity="0.55" stroke-width="0.9" stroke-dasharray="2 4" />
          <circle cx="80" cy="14" r="4.5" fill="#ffe794" opacity="0.24" />
          <circle cx="80" cy="14" r="2" fill="#ffe794" />
          <circle cx="50" cy="44" r="4.2" fill="#68ffe0" opacity="0.22" />
          <circle cx="50" cy="44" r="1.8" fill="#68ffe0" />
          <circle cx="110" cy="44" r="4.2" fill="#68ffe0" opacity="0.22" />
          <circle cx="110" cy="44" r="1.8" fill="#68ffe0" />
        </g>
        <!-- Flowing Celestial Silk Ribbons (飞天绶带) -->
        <path d="M16 90 C36 52 58 68 80 60 C102 52 124 68 144 90" fill="none" stroke="${p.accent}" stroke-width="2.4" />
        <path d="M22 98 C42 66 58 76 80 70 C102 64 118 76 138 98" fill="none" stroke="${p.gold}" stroke-opacity="0.7" stroke-width="1.3" />
        <!-- Imperial Layered Robes & Phoenix Collar -->
        <path d="M52 110 L65 56 L80 48 L95 56 L108 110 Z" fill="#102b2d" stroke="url(#gold_${uid})" stroke-width="1.7" />
        <path d="M68 60 L80 76 L92 60 M63 78 L80 94 L97 78" fill="none" stroke="${p.gold}" stroke-width="1.2" />
        <path d="M72 52 L80 62 L88 52" fill="${p.accent}" fill-opacity="0.35" stroke="${p.gold}" stroke-width="1.1" />
        <!-- Sovereign Face & Iconic Jade Sheng Crown (玉胜) -->
        <circle cx="80" cy="39" r="9.5" fill="#193b3a" stroke="${p.gold}" stroke-width="1.5" />
        <path d="M60 30 L74 22 L80 26 L86 22 L100 30 M80 12 L80 25" fill="none" stroke="#ffe58f" stroke-width="1.8" />
        <polygon points="80,14 84,20 80,26 76,20" fill="${p.accent}" stroke="#ffe99c" stroke-width="1" />
        <!-- Glowing Crown Jewel, Serene Eyes & Elixir Orb -->
        <g>
          <circle cx="76.5" cy="38.5" r="3" fill="#fff6c4" opacity="0.25" />
          <circle cx="83.5" cy="38.5" r="3" fill="#fff6c4" opacity="0.25" />
          <circle cx="76.5" cy="38.5" r="1.3" fill="#fff6c4" />
          <circle cx="83.5" cy="38.5" r="1.3" fill="#fff6c4" />
          <circle cx="80" cy="79" r="9.5" fill="#52ffd9" opacity="0.18" />
          <circle cx="80" cy="79" r="6.8" fill="#52ffd9" opacity="0.32" />
          <circle cx="80" cy="79" r="4.8" fill="#52ffd9" fill-opacity="0.6" stroke="#fff2b5" stroke-width="1.2" />
          <circle cx="80" cy="79" r="2" fill="#ffffff" />
        </g>
        <!-- Floating Kunlun Talisman Runes -->
        <g stroke="${p.gold}" stroke-opacity="0.55" stroke-width="1">
          <path d="M30 28 L36 28 M33 25 L33 34" />
          <path d="M124 28 L130 28 M127 25 L127 34" />
        </g>
      </g>
    `,

    // 饕餮：青铜巨兽 (Legendary — AAA Enriched)
    taotie: (p, uid) => `
      <g stroke-linejoin="round" stroke-linecap="round">
        <!-- Molten Cauldron Haze & Cloud-Thunder Fretwork (云雷纹) -->
        <rect x="20" y="16" width="120" height="86" fill="none" stroke="${p.gold}" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="6 3" />
        <path d="M14 96 L36 86 L56 96 L104 96 L124 86 L146 96" fill="none" stroke="#ff6238" stroke-opacity="0.35" stroke-width="1.3" />
        <!-- Massive Bronze Curved Horns with Carved Spiral Filigree -->
        <path d="M52 46 C24 38 14 14 35 10 C49 8 58 26 62 38" fill="#3b1511" stroke="url(#gold_${uid})" stroke-width="2.1" />
        <path d="M36 22 C28 22 28 30 35 30" fill="none" stroke="${p.gold}" stroke-width="1.2" />
        <path d="M108 46 C136 38 146 14 125 10 C111 8 102 26 98 38" fill="#3b1511" stroke="url(#gold_${uid})" stroke-width="2.1" />
        <path d="M124 22 C132 22 132 30 125 30" fill="none" stroke="${p.gold}" stroke-width="1.2" />
        <!-- Layered Shang-Zhou Bronze Ritual Mask Face -->
        <path d="M40 42 L80 28 L120 42 L112 88 L80 105 L48 88 Z" fill="#210b0b" stroke="url(#gold_${uid})" stroke-width="2.1" />
        <path d="M50 45 L80 35 L110 45 M80 28 L80 46" fill="none" stroke="${p.gold}" stroke-opacity="0.65" stroke-width="1.3" />
        <!-- Forehead Cauldron Crest -->
        <polygon points="80,36 86,44 80,52 74,44" fill="#ff5533" stroke="#ffe18c" stroke-width="1.1" />
        <!-- Glowing Furnace Eyes (Layered Soft Ember Halos) -->
        <g>
          <circle cx="63" cy="57" r="11" fill="#ff4726" opacity="0.22" />
          <circle cx="97" cy="57" r="11" fill="#ff4726" opacity="0.22" />
          <path d="M52 54 L73 50 L70 64 L54 64 Z" fill="#ff4726" stroke="#ffd878" stroke-width="1.2" />
          <path d="M108 54 L87 50 L90 64 L106 64 Z" fill="#ff4726" stroke="#ffd878" stroke-width="1.2" />
          <circle cx="63" cy="57" r="4.5" fill="#fff7bf" opacity="0.3" />
          <circle cx="97" cy="57" r="4.5" fill="#fff7bf" opacity="0.3" />
          <circle cx="63" cy="57" r="2.6" fill="#fff7bf" />
          <circle cx="97" cy="57" r="2.6" fill="#fff7bf" />
        </g>
        <!-- Devouring Fanged Maw & Swallowed Spirit Wisps -->
        <path d="M54 74 L106 74 L97 96 L63 96 Z" fill="#070203" stroke="${p.accent}" stroke-width="1.6" />
        <polyline points="57,74 63,85 69,74 75,86 80,75 85,86 91,74 97,85 103,74" fill="none" stroke="#fae5c3" stroke-width="1.7" />
        <path d="M26 78 Q46 72 64 84 M134 78 Q114 72 96 84" fill="none" stroke="#ff7242" stroke-opacity="0.65" stroke-width="1.3" stroke-dasharray="3 2" />
      </g>
    `,

    // 刑天：无首战神
    xingtian: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round" stroke-linejoin="round">
        <!-- Giant Bronze Battle Axe (戚) -->
        <line x1="122" y1="16" x2="112" y2="106" stroke="${p.gold}" stroke-width="2.5"/>
        <path d="M120 20 C144 24 146 56 116 62 L118 40 Z" fill="#6b1f18" stroke-width="1.8"/>
        <!-- Bronze Shield (干) -->
        <path d="M22 44 L48 36 L52 88 L26 92 Z" fill="#2c1714" stroke-width="1.8"/>
        <circle cx="37" cy="64" r="7" fill="none" stroke="${p.accent}" stroke-width="1.5"/>
        <!-- Headless Muscular Torso -->
        <path d="M54 108 L52 44 C64 38 96 38 108 44 L106 108 Z" fill="#291210" stroke-width="2"/>
        <!-- Glowing Chest Eyes & Fierce Belly Mouth -->
        <polygon points="62,58 74,56 70,64" fill="#ffcf54" stroke="none"/>
        <polygon points="98,58 86,56 90,64" fill="#ffcf54" stroke="none"/>
        <path d="M66 80 Q80 72 94 80 Q80 94 66 80 Z" fill="#0d0304" stroke="${p.accent}" stroke-width="1.6"/>
        <polyline points="70,80 75,85 80,79 85,85 90,80" fill="none" stroke="#fff0d0" stroke-width="1.3"/>
      </g>
    `,

    // 穷奇：翼虎
    qiongqi: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <!-- Demonic Bat-Feather Wings -->
        <path d="M74 58 L20 20 L32 48 L18 64 L66 72 Z" fill="#4f1714" fill-opacity="0.88" stroke-width="1.6"/>
        <path d="M86 58 L140 20 L128 48 L142 64 L94 72 Z" fill="#4f1714" fill-opacity="0.88" stroke-width="1.6"/>
        <!-- Fierce Leaping Beast Silhouette -->
        <path d="M62 46 L72 30 L80 40 L88 30 L98 46 L94 74 L80 86 L66 74 Z" fill="#1e0b0c" stroke-width="1.8"/>
        <polygon points="68,52 77,55 70,58" fill="#ff6a33" stroke="none"/>
        <polygon points="92,52 83,55 90,58" fill="#ff6a33" stroke="none"/>
        <!-- Slash lines -->
        <path d="M36 96 L124 84 M46 104 L118 96" stroke="${p.accent}" stroke-width="1.6" stroke-opacity="0.7"/>
      </g>
    `,

    // 九尾狐：青丘妖狐
    jiuwei: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <!-- Pale Moon behind -->
        <circle cx="80" cy="40" r="24" fill="#ffeec2" fill-opacity="0.16" stroke="${p.gold}" stroke-opacity="0.5" stroke-width="1.2"/>
        <!-- Flowing Nine Tails fan -->
        <path d="M80 88 C48 80 20 56 18 26 M80 88 C52 70 36 40 44 16 M80 88 C64 62 60 32 70 12" fill="none" stroke="#e6ddd0" stroke-opacity="0.7" stroke-width="2.2"/>
        <path d="M80 88 C112 80 140 56 142 26 M80 88 C108 70 124 40 116 16 M80 88 C96 62 100 32 90 12" fill="none" stroke="#e6ddd0" stroke-opacity="0.7" stroke-width="2.2"/>
        <!-- Sleek Fox Head -->
        <path d="M62 48 L66 28 L76 42 L84 42 L94 28 L98 48 L80 72 Z" fill="#21161b" stroke="#f0e5d4" stroke-width="1.7"/>
        <path d="M69 52 L76 55 L70 57 Z M91 52 L84 55 L90 57 Z" fill="${p.accent}" stroke="none"/>
        <!-- Ghostly Fox-Fire Wisps -->
        <circle cx="34" cy="76" r="4" fill="#70f5d8" stroke="none" opacity="0.8"/>
        <circle cx="126" cy="74" r="4" fill="#70f5d8" stroke="none" opacity="0.8"/>
      </g>
    `,

    // 烛九阴
    zhuyin: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <!-- Giant Vertical Celestial Eye of Day/Night -->
        <path d="M22 56 Q80 14 138 56 Q80 98 22 56 Z" fill="#1b0a12" stroke="${p.gold}" stroke-width="2"/>
        <circle cx="80" cy="56" r="22" fill="#9c2620" fill-opacity="0.75" stroke="${p.accent}" stroke-width="1.5"/>
        <ellipse cx="80" cy="56" rx="6" ry="20" fill="#080306" stroke="#ffdb7a" stroke-width="1.3"/>
        <circle cx="80" cy="56" r="3" fill="#fff0a6" stroke="none"/>
        <!-- Serpent coils above and below -->
        <path d="M18 24 Q80 4 142 24 M18 88 Q80 108 142 88" fill="none" stroke="${p.accent}" stroke-width="2.2" stroke-opacity="0.65"/>
      </g>
    `,

    // 深潜者
    deepone: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <!-- Churning Abyssal Waves -->
        <path d="M0 88 Q25 74 50 88 T100 88 T160 86 L160 116 L0 116 Z" fill="#0d2a33" stroke="${p.gold}" stroke-opacity="0.5"/>
        <!-- Coral-Bronze Harpoon -->
        <line x1="122" y1="14" x2="108" y2="104" stroke="${p.gold}" stroke-width="2.2"/>
        <polygon points="122,10 114,26 122,22 130,26" fill="${p.gold}" stroke="none"/>
        <!-- Fish-Humanoid Head with Gill Crests -->
        <path d="M56 46 C54 26 70 20 80 20 C90 20 106 26 104 46 L96 74 L64 74 Z" fill="#132c33" stroke="${p.accent}" stroke-width="1.8"/>
        <path d="M56 42 L42 36 L48 52 M104 42 L118 36 L112 52" fill="#1d444d" stroke-width="1.3"/>
        <!-- Bulging Bioluminescent Eyes -->
        <circle cx="68" cy="42" r="5" fill="#4af5d4" stroke="#081a1e" stroke-width="1.5"/>
        <circle cx="92" cy="42" r="5" fill="#4af5d4" stroke="#081a1e" stroke-width="1.5"/>
        <circle cx="68" cy="42" r="1.8" fill="#050d10" stroke="none"/>
        <circle cx="92" cy="42" r="1.8" fill="#050d10" stroke="none"/>
      </g>
    `,

    // 拜亚基 / 米戈：星间飞魇
    byakhee: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <!-- Tattered Cosmic Wings -->
        <path d="M80 54 L14 18 L34 46 L16 68 L58 66 Z" fill="#211842" stroke="${p.accent}" stroke-width="1.6"/>
        <path d="M80 54 L146 18 L126 46 L144 68 L102 66 Z" fill="#211842" stroke="${p.accent}" stroke-width="1.6"/>
        <!-- Eldritch Skeletal Body -->
        <path d="M70 30 L80 20 L90 30 L86 78 L80 96 L74 78 Z" fill="#120d26" stroke="${p.gold}" stroke-width="1.6"/>
        <circle cx="76" cy="36" r="2.3" fill="#4af5d4" stroke="none"/>
        <circle cx="84" cy="36" r="2.3" fill="#4af5d4" stroke="none"/>
        <circle cx="80" cy="42" r="1.8" fill="#b388ff" stroke="none"/>
      </g>
    `,

    // 修格斯：多眼原质
    shoggoth: (p) => `
      <g stroke="${p.accent}" stroke-linecap="round">
        <!-- Amorphous Bubbling Protoplasmic Mass -->
        <path d="M26 96 C18 68 34 38 56 32 C68 18 96 18 108 36 C132 42 142 70 132 96 Z" fill="#15102b" stroke-width="2"/>
        <!-- Writhing Pseudopods -->
        <path d="M40 44 C26 28 18 32 14 20 M120 46 C136 28 144 34 148 18" fill="none" stroke="${p.gold}" stroke-width="2.4"/>
        <!-- Clusters of Eerie Luminous Eyes -->
        <circle cx="58" cy="52" r="6.5" fill="#45f2ce" stroke="#080712" stroke-width="1.4"/>
        <circle cx="58" cy="52" r="2.2" fill="#080712" stroke="none"/>
        <circle cx="86" cy="44" r="8" fill="#b084ff" stroke="#080712" stroke-width="1.5"/>
        <circle cx="86" cy="44" r="3" fill="#080712" stroke="none"/>
        <circle cx="106" cy="64" r="6" fill="#45f2ce" stroke="#080712" stroke-width="1.4"/>
        <circle cx="106" cy="64" r="2" fill="#080712" stroke="none"/>
        <circle cx="72" cy="72" r="5" fill="#ffe17d" stroke="#080712" stroke-width="1.2"/>
        <circle cx="72" cy="72" r="1.8" fill="#080712" stroke="none"/>
        <circle cx="44" cy="74" r="4" fill="#b084ff" stroke="none"/>
      </g>
    `,

    // 星之眷族 (Legendary — AAA Enriched)
    starspawn: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Deep-Sea Trench Waves & Sunken Monoliths -->
        <path d="M12 104 L18 68 L30 74 L26 108 Z M148 104 L142 66 L130 72 L134 108 Z" fill="#0b0f26" stroke="${p.gold}" stroke-opacity="0.3" stroke-width="0.9" />
        <path d="M0 98 Q30 88 60 98 T120 98 T160 96 L160 116 L0 116 Z" fill="#0b172b" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="1" />
        <!-- Eldritch Sacred Geometry Halo -->
        <circle cx="80" cy="44" r="34" fill="none" stroke="${p.accent}" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="3 4" />
        <polygon points="80,10 110,62 50,62" fill="none" stroke="${p.gold}" stroke-opacity="0.28" stroke-width="0.9" />
        <!-- Towering Webbed Dragon-like Eldritch Wings -->
        <path d="M68 58 L12 12 L24 64 L58 78 Z" fill="#181238" stroke="${p.accent}" stroke-width="1.6" />
        <path d="M66 56 L22 36 M64 62 L24 52" fill="none" stroke="${p.gold}" stroke-opacity="0.45" stroke-width="1" />
        <path d="M92 58 L148 12 L136 64 L102 78 Z" fill="#181238" stroke="${p.accent}" stroke-width="1.6" />
        <path d="M94 56 L138 36 M96 62 L136 52" fill="none" stroke="${p.gold}" stroke-opacity="0.45" stroke-width="1" />
        <!-- Armored Shoulders & Great Cephalopod Head -->
        <path d="M56 76 L64 56 L96 56 L104 76 Z" fill="#122130" stroke="${p.gold}" stroke-width="1.3" />
        <path d="M58 44 C58 16 102 16 102 44 L96 62 L64 62 Z" fill="#0f2830" stroke="url(#gold_${uid})" stroke-width="1.9" />
        <path d="M70 24 Q80 30 90 24 M65 32 Q80 37 95 32" fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1" />
        <!-- Six Luminous Abyssal Eyes -->
        <g>
          <circle cx="69" cy="39" r="5.5" fill="#52ffd9" opacity="0.24" />
          <circle cx="91" cy="39" r="5.5" fill="#52ffd9" opacity="0.24" />
          <circle cx="74" cy="46" r="4.2" fill="#b485ff" opacity="0.24" />
          <circle cx="86" cy="46" r="4.2" fill="#b485ff" opacity="0.24" />
          <circle cx="80" cy="34" r="3.8" fill="#52ffd9" opacity="0.22" />
          <circle cx="69" cy="39" r="2.7" fill="#52ffd9" />
          <circle cx="91" cy="39" r="2.7" fill="#52ffd9" />
          <circle cx="74" cy="46" r="2.1" fill="#b485ff" />
          <circle cx="86" cy="46" r="2.1" fill="#b485ff" />
          <circle cx="80" cy="34" r="1.8" fill="#52ffd9" />
        </g>
        <!-- Multi-layered Writhing Beard Tentacles -->
        <path d="M64 59 C52 76 56 96 44 108 M72 62 C68 82 72 98 66 110 M80 62 C80 84 80 100 80 112 M88 62 C92 82 88 98 94 110 M96 59 C108 76 104 96 116 108" fill="none" stroke="url(#gold_${uid})" stroke-width="2.4" />
        <path d="M68 61 C60 80 62 96 54 106 M92 61 C100 80 98 96 106 106" fill="none" stroke="#52ffd9" stroke-opacity="0.55" stroke-width="1.2" />
      </g>
    `,

    // 廷达罗斯猎犬
    tindalos: (p) => `
      <g stroke="${p.gold}" stroke-linejoin="round">
        <!-- Sharp Non-Euclidean Fracture Angles -->
        <polyline points="12,18 68,48 22,98" fill="none" stroke="${p.gold}" stroke-width="2"/>
        <polyline points="148,14 96,52 138,102" fill="none" stroke="${p.gold}" stroke-width="2"/>
        <polygon points="80,10 116,56 80,106 44,56" fill="#21180d" fill-opacity="0.7" stroke="${p.accent}" stroke-width="1.3"/>
        <!-- Lean Angular Hound Head leaping forward -->
        <path d="M56 44 L66 26 L76 42 L84 42 L94 26 L104 44 L92 78 L80 90 L68 78 Z" fill="#14111a" stroke="#ffe599" stroke-width="1.7"/>
        <polygon points="66,52 76,56 68,60" fill="#5ce8ff" stroke="none"/>
        <polygon points="94,52 84,56 92,60" fill="#5ce8ff" stroke="none"/>
        <path d="M72 72 L80 82 L88 72" fill="none" stroke="#5ce8ff" stroke-width="1.6"/>
      </g>
    `,

    // 黄衣之王 / 卡尔克萨 (Legendary — AAA Enriched)
    hastur: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Black Towers of Lost Carcosa & Lake Hali Ripples -->
        <path d="M12 104 L18 64 L28 72 L30 104 Z M130 104 L134 58 L146 68 L148 104 Z" fill="#140f06" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="0.9" />
        <path d="M0 102 Q40 96 80 102 T160 102" fill="none" stroke="${p.accent}" stroke-opacity="0.38" stroke-width="1.1" />
        <!-- Twin Pale Moons of Carcosa -->
        <circle cx="40" cy="22" r="10" fill="#f7e49c" fill-opacity="0.22" stroke="${p.gold}" stroke-width="1.2" />
        <circle cx="122" cy="24" r="6.5" fill="#f7e49c" fill-opacity="0.18" stroke="${p.gold}" stroke-width="1" />
        <!-- Radiant Yellow Sign Mandala Halo -->
        <g>
          <circle cx="80" cy="48" r="28" fill="none" stroke="${p.accent}" stroke-opacity="0.18" stroke-width="4.5" />
          <circle cx="80" cy="48" r="28" fill="none" stroke="${p.accent}" stroke-opacity="0.65" stroke-width="1.3" />
          <circle cx="80" cy="48" r="35" fill="none" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="0.9" stroke-dasharray="4 3" />
        </g>
        <!-- Multi-layered Tattered Ochre Robes dissolving into mist -->
        <path d="M80 18 L104 42 L120 110 L102 98 L90 112 L80 100 L70 112 L58 98 L40 110 L56 42 Z" fill="#2b1e08" stroke="url(#gold_${uid})" stroke-width="1.8" />
        <path d="M62 52 L50 102 M98 52 L110 102 M72 48 L66 96 M88 48 L94 96" fill="none" stroke="#c9942c" stroke-opacity="0.55" stroke-width="1.1" />
        <!-- Faceless Pallid Mask Void & Faint Amber Pinprick Eyes -->
        <ellipse cx="80" cy="40" rx="10" ry="13.5" fill="#070503" stroke="url(#gold_${uid})" stroke-width="1.6" />
        <circle cx="76.5" cy="39" r="2.8" fill="#ffe680" opacity="0.24" />
        <circle cx="83.5" cy="39" r="2.8" fill="#ffe680" opacity="0.24" />
        <circle cx="76.5" cy="39" r="1.2" fill="#ffe680" />
        <circle cx="83.5" cy="39" r="1.2" fill="#ffe680" />
        <!-- Glowing Yellow Sign Rune -->
        <g>
          <circle cx="80" cy="76" r="12" fill="#ffea78" opacity="0.14" />
          <path d="M80 60 C68 67 70 84 80 90 C90 84 92 67 80 60 M68 76 L92 76" fill="none" stroke="#ffea78" stroke-opacity="0.24" stroke-width="5.2" />
          <path d="M80 60 C68 67 70 84 80 90 C90 84 92 67 80 60 M68 76 L92 76" fill="none" stroke="#ffea78" stroke-width="1.9" />
          <circle cx="80" cy="76" r="4.8" fill="#fff7cc" opacity="0.28" />
          <circle cx="80" cy="76" r="2.2" fill="#fff7cc" />
        </g>
      </g>
    `,

    // 奈亚拉托提普：伏行混沌 (Legendary — AAA Enriched)
    nyarla: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Inverted Obsidian Pyramids & Blood-Eclipsed Sky -->
        <polygon points="24,18 40,18 32,38" fill="#170b24" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="0.9" />
        <polygon points="120,18 136,18 128,38" fill="#170b24" stroke="${p.gold}" stroke-opacity="0.35" stroke-width="0.9" />
        <circle cx="80" cy="34" r="28" fill="none" stroke="#ff3b5c" stroke-opacity="0.38" stroke-width="1.2" stroke-dasharray="5 3" />
        <!-- Golden Threads connecting Three Orbiting Masks -->
        <path d="M40 54 Q60 44 80 64 Q100 44 120 54" fill="none" stroke="${p.gold}" stroke-opacity="0.5" stroke-width="1" stroke-dasharray="2 2" />
        <!-- Tall Pharaonic / Faceless Herald Silhouette -->
        <path d="M48 110 L64 46 L80 32 L96 46 L112 110 Z" fill="#140b21" stroke="url(#gold_${uid})" stroke-width="1.9" />
        <path d="M64 62 L80 78 L96 62 M58 84 L80 98 L102 84" fill="none" stroke="${p.gold}" stroke-opacity="0.65" stroke-width="1.2" />
        <!-- Single Bloody Cosmic Tendril Crown erupting skyward -->
        <g>
          <path d="M80 42 C70 22 90 16 80 4 C94 14 98 28 84 42" fill="none" stroke="#ff4d6d" stroke-opacity="0.24" stroke-width="5" />
          <path d="M80 42 C70 22 90 16 80 4 C94 14 98 28 84 42" fill="#9c1d38" stroke="#ff6382" stroke-width="1.6" />
          <path d="M76 34 C66 20 68 12 64 8 M85 32 C94 20 96 14 100 10" fill="none" stroke="#ff4d6d" stroke-width="1.2" />
        </g>
        <!-- Three Orbiting Masks (Weeping, Laughing, Void) -->
        <g>
          <ellipse cx="39" cy="54" rx="8.5" ry="11.5" fill="#1c122e" stroke="url(#gold_${uid})" stroke-width="1.4" />
          <path d="M35 51 L38 52 M43 51 L40 52 M36 58 Q39 55 42 58" fill="none" stroke="#ff88a0" stroke-width="1.1" />
          <ellipse cx="121" cy="54" rx="8.5" ry="11.5" fill="#1c122e" stroke="url(#gold_${uid})" stroke-width="1.4" />
          <path d="M117 52 L120 51 M125 52 L122 51 M118 57 Q121 61 124 57" fill="none" stroke="#ffe17d" stroke-width="1.1" />
        </g>
        <!-- Blazing Crimson-Gold Third Eye Core -->
        <g>
          <circle cx="80" cy="64" r="13.5" fill="#ff2e55" opacity="0.18" />
          <circle cx="80" cy="64" r="9.8" fill="#ff2e55" opacity="0.32" />
          <circle cx="80" cy="64" r="6.8" fill="#ff2e55" stroke="#ffe57a" stroke-width="1.5" />
          <ellipse cx="80" cy="64" rx="2" ry="5.5" fill="#fff8d6" />
        </g>
      </g>
    `,

    // 相柳九首 (Act 1 Boss — AAA Enriched: all 9 distinct serpent heads!)
    xiangliu: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Flooded Toxic Swamp-Sea Waves & Shattered Cliffs -->
        <path d="M0 92 Q28 80 56 92 T112 92 T160 90 L160 116 L0 116 Z" fill="#091f1c" stroke="${p.accent}" stroke-opacity="0.4" stroke-width="1.1" />
        <circle cx="80" cy="56" r="42" fill="none" stroke="#36cc9e" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="5 3" />
        <!-- Coiling Nine Serpent Necks (layered back-to-front) -->
        <path d="M80 110 C48 92 20 74 16 48 M80 110 C56 86 32 58 34 30 M80 110 C66 80 48 48 52 18 M80 110 C74 78 66 44 68 14" fill="none" stroke="#22755f" stroke-width="3.2" />
        <path d="M80 110 C112 92 140 74 144 48 M80 110 C104 86 128 58 126 30 M80 110 C94 80 112 48 108 18 M80 110 C86 78 94 44 92 14" fill="none" stroke="#22755f" stroke-width="3.2" />
        <path d="M80 110 L80 30" fill="none" stroke="${p.accent}" stroke-width="4.2" />
        <!-- 9 Distinct Horned Serpent Heads with Glowing Poison Eyes -->
        ${[[16,46],[34,29],[52,18],[68,14],[80,28],[92,14],[108,18],[126,29],[144,46]].map(([x, y], idx) => `
          <g>
            <path d="M${x - 4} ${y - 5} L${x - 6} ${y - 10} M${x + 4} ${y - 5} L${x + 6} ${y - 10}" stroke="${p.gold}" stroke-width="1" />
            <circle cx="${x}" cy="${y}" r="${idx === 4 ? '7.2' : '5.8'}" fill="#112624" stroke="url(#gold_${uid})" stroke-width="1.35" />
            <g>
              <circle cx="${x - 2}" cy="${y - 1}" r="2.8" fill="#ff4c3b" opacity="0.28" />
              <circle cx="${x + 2}" cy="${y - 1}" r="2.8" fill="#ff4c3b" opacity="0.28" />
              <circle cx="${x - 2}" cy="${y - 1}" r="1.4" fill="#ff4c3b" />
              <circle cx="${x + 2}" cy="${y - 1}" r="1.4" fill="#ff4c3b" />
            </g>
            <path d="M${x} ${y + 5} L${x - 1.5} ${y + 9} M${x} ${y + 5} L${x + 1.5} ${y + 9}" stroke="#ff6b57" stroke-width="0.9" />
          </g>
        `).join('')}
      </g>
    `,

    // 鲲鹏巨影 (Act 2 Boss — AAA Enriched)
    kunpeng: (p, uid) => `
      <g stroke-linejoin="round" stroke-linecap="round">
        <!-- North Sea (北溟) Abyssal Whirlpool Vortex -->
        <ellipse cx="80" cy="98" rx="68" ry="14" fill="#091329" fill-opacity="0.7" stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="6 3" />
        <ellipse cx="80" cy="98" rx="44" ry="8" fill="none" stroke="${p.gold}" stroke-opacity="0.6" stroke-width="1.1" />
        <ellipse cx="80" cy="98" rx="22" ry="4" fill="none" stroke="#52ffd9" stroke-opacity="0.7" stroke-width="1" />
        <!-- Celestial Wind-Spiral Rings -->
        <path d="M18 28 Q48 16 80 28 T142 28" fill="none" stroke="${p.gold}" stroke-opacity="0.28" stroke-width="1" />
        <!-- Colossal Sky-Covering Wings with Gold Feather-Fin Blades -->
        <path d="M80 56 C44 12 10 18 4 50 C26 52 48 64 70 86 Z" fill="#13224a" stroke="url(#gold_${uid})" stroke-width="1.8" />
        <path d="M70 54 C44 28 22 30 12 44 M68 62 C44 42 28 46 20 54" fill="none" stroke="${p.accent}" stroke-opacity="0.55" stroke-width="1.1" />
        <path d="M80 56 C116 12 150 18 156 50 C134 52 112 64 90 86 Z" fill="#13224a" stroke="url(#gold_${uid})" stroke-width="1.8" />
        <path d="M90 54 C116 28 138 30 148 44 M92 62 C116 42 132 46 140 54" fill="none" stroke="${p.accent}" stroke-opacity="0.55" stroke-width="1.1" />
        <!-- Whale-Roc Leviathan Body with Constellation Scales -->
        <path d="M62 38 C70 20 90 20 98 38 L93 92 L80 105 L67 92 Z" fill="#0b152e" stroke="${p.accent}" stroke-width="2" />
        <path d="M70 54 L80 62 L90 54 M71 68 L80 76 L89 68" fill="none" stroke="${p.gold}" stroke-opacity="0.65" stroke-width="1.2" />
        <circle cx="80" cy="48" r="1.4" fill="#ffe794" />
        <circle cx="75" cy="59" r="1.2" fill="#52ffd9" />
        <circle cx="85" cy="59" r="1.2" fill="#52ffd9" />
        <!-- Fierce Glowing Leviathan Eyes -->
        <g>
          <circle cx="73" cy="43" r="6.5" fill="#52ffd9" opacity="0.2" />
          <circle cx="87" cy="43" r="6.5" fill="#52ffd9" opacity="0.2" />
          <circle cx="73" cy="43" r="4.5" fill="#52ffd9" opacity="0.34" />
          <circle cx="87" cy="43" r="4.5" fill="#52ffd9" opacity="0.34" />
          <circle cx="73" cy="43" r="3" fill="#52ffd9" />
          <circle cx="87" cy="43" r="3" fill="#52ffd9" />
          <circle cx="73" cy="43" r="1.2" fill="#ffffff" />
          <circle cx="87" cy="43" r="1.2" fill="#ffffff" />
        </g>
      </g>
    `,

    // 帝江·盲目痴愚之核 (Final Boss — AAA Enriched)
    azathoth: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Fractured Spacetime Shards -->
        <polygon points="18,16 32,24 22,34" fill="#2b0b1a" stroke="${p.gold}" stroke-opacity="0.4" stroke-width="0.9" />
        <polygon points="142,16 128,24 138,34" fill="#2b0b1a" stroke="${p.gold}" stroke-opacity="0.4" stroke-width="0.9" />
        <!-- Shattered Concentric Astrolabe Rings -->
        <ellipse cx="80" cy="58" rx="60" ry="20" transform="rotate(-18 80 58)" fill="none" stroke="url(#gold_${uid})" stroke-width="1.6" />
        <ellipse cx="80" cy="58" rx="60" ry="20" transform="rotate(24 80 58)" fill="none" stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="6 3" />
        <circle cx="80" cy="58" r="42" fill="none" stroke="#ff5c7c" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="2 4" />
        <!-- Six Crimson-Dark Wings of Dijiang with Gold Ribs -->
        <path d="M66 54 L14 20 L28 54 Z M66 60 L10 66 L34 82 Z M68 65 L30 102 L58 84 Z" fill="#591126" stroke="${p.gold}" stroke-width="1.4" />
        <path d="M94 54 L146 20 L132 54 Z M94 60 L150 66 L126 82 Z M92 65 L130 102 L102 84 Z" fill="#591126" stroke="${p.gold}" stroke-width="1.4" />
        <!-- Faceless Pulsing Nuclear Chaos Core (Layered Halos) -->
        <g>
          <circle cx="80" cy="58" r="31" fill="#ff5c7c" opacity="0.14" />
          <circle cx="80" cy="58" r="25.5" fill="#ffcf6e" opacity="0.22" />
          <circle cx="80" cy="58" r="21" fill="#180412" stroke="#ffcf6e" stroke-width="2.2" />
          <circle cx="80" cy="58" r="13.5" fill="#e63e5c" fill-opacity="0.78" />
          <circle cx="80" cy="58" r="8.5" fill="#fff7d6" opacity="0.24" />
          <circle cx="80" cy="58" r="5.5" fill="#fff7d6" />
          <!-- Eerie Blind Eyes along outer shell -->
          <circle cx="66" cy="48" r="3.4" fill="#ffe17d" opacity="0.25" />
          <circle cx="94" cy="48" r="3.4" fill="#ffe17d" opacity="0.25" />
          <circle cx="80" cy="74" r="3.4" fill="#ff7396" opacity="0.25" />
          <circle cx="66" cy="48" r="1.8" fill="#ffe17d" />
          <circle cx="94" cy="48" r="1.8" fill="#ffe17d" />
          <circle cx="80" cy="74" r="1.8" fill="#ff7396" />
        </g>
      </g>
    `,

    // 至高神话 ①：盘古·开天不周尊 (Mythic — AAA Enriched)
    pangu: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Splitting Heaven (Golden Clouds) & Earth (Surging Sea Waves & Buzhou Peaks) -->
        <path d="M0 30 Q80 8 160 30 L160 0 L0 0 Z" fill="#ffe085" fill-opacity="0.18" />
        <path d="M12 18 Q28 10 44 18 T76 18 M88 16 Q106 8 124 16 T152 16" fill="none" stroke="#ffe599" stroke-opacity="0.4" stroke-width="1.1" />
        <path d="M0 94 L22 78 L46 92 L72 76 L96 90 L126 76 L160 94 L160 116 L0 116 Z" fill="#0d2b29" stroke="#4fffe0" stroke-opacity="0.32" stroke-width="1" />
        <path d="M0 102 Q26 94 52 102 T104 102 T156 102" fill="none" stroke="#52ffd9" stroke-opacity="0.55" stroke-width="1.3" />
        <!-- Sacred Solar-Lunar Bagua Astrolabe -->
        <circle cx="80" cy="54" r="40" fill="none" stroke="#ffe48f" stroke-opacity="0.8" stroke-width="1.4" stroke-dasharray="6 3" />
        <polygon points="80,14 114,34 114,74 80,94 46,74 46,34" fill="none" stroke="#63ffe0" stroke-opacity="0.32" stroke-width="0.9" />
        <g>
          <circle cx="30" cy="23" r="16" fill="#ffcf54" opacity="0.16" />
          <circle cx="30" cy="23" r="13" fill="#ffcf54" opacity="0.28" />
          <circle cx="30" cy="23" r="10.5" fill="#ffcf54" fill-opacity="0.62" stroke="#fff4c4" stroke-width="1.4" />
          <circle cx="30" cy="23" r="4" fill="#fffbe0" />
          <circle cx="130" cy="23" r="15" fill="#5ce8d4" opacity="0.16" />
          <circle cx="130" cy="23" r="12" fill="#5ce8d4" opacity="0.28" />
          <circle cx="130" cy="23" r="9.5" fill="#5ce8d4" fill-opacity="0.52" stroke="#d9fff8" stroke-width="1.4" />
          <circle cx="130" cy="23" r="3.5" fill="#e6ffff" />
        </g>
        <!-- Colossal Creation Axe cleaving sky with golden rift -->
        <g>
          <line x1="22" y1="104" x2="132" y2="16" stroke="#ffe794" stroke-opacity="0.22" stroke-width="7.5" />
          <line x1="22" y1="104" x2="132" y2="16" stroke="#ffe794" stroke-width="3.2" />
          <path d="M114 8 C144 12 150 48 118 58 L107 32 Z" fill="#ffcf54" opacity="0.24" stroke="#fff7d6" stroke-opacity="0.25" stroke-width="5" />
          <path d="M114 8 C144 12 150 48 118 58 L107 32 Z" fill="#f0b643" fill-opacity="0.88" stroke="#fff7d6" stroke-width="1.8" />
          <path d="M122 18 C134 24 134 40 120 46" fill="none" stroke="#fffbe6" stroke-width="1.2" />
        </g>
        <!-- Primordial Titan Silhouette in Bronze-Jade Mountain Armor -->
        <path d="M50 112 L56 50 L80 38 L104 50 L110 112 Z" fill="#102729" stroke="#ffe085" stroke-width="2" />
        <path d="M60 56 L80 68 L100 56 M58 76 L80 88 L102 76" fill="none" stroke="#ffe085" stroke-opacity="0.7" stroke-width="1.2" />
        <circle cx="80" cy="32" r="12" fill="#18383a" stroke="#fff1ba" stroke-width="1.8" />
        <!-- Solar Gold & Lunar Cyan Eyes + Jade Core -->
        <g>
          <circle cx="75.5" cy="31" r="4.4" fill="#fff2a6" opacity="0.25" />
          <circle cx="84.5" cy="31" r="4.4" fill="#68ffe0" opacity="0.25" />
          <circle cx="75.5" cy="31" r="2.2" fill="#fff2a6" />
          <circle cx="84.5" cy="31" r="2.2" fill="#68ffe0" />
          <polygon points="80,22 82,26 80,28 78,26" fill="#fff7cc" />
          <circle cx="80" cy="68" r="13" fill="#68ffe0" opacity="0.2" />
          <polygon points="80,53 89,68 80,83 71,68" fill="#68ffe0" fill-opacity="0.88" stroke="#fff5cc" stroke-width="1.4" />
        </g>
      </g>
    `,

    // 至高神话 ②：克苏鲁·拉莱耶苏醒 (Mythic — AAA Enriched)
    cthulhu_lord: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Sunken Non-Euclidean R'lyeh Monoliths & Abyssal Waves -->
        <path d="M8 108 L18 52 L34 62 L28 108 Z M152 108 L142 48 L126 58 L132 108 Z" fill="#0d0e29" stroke="#4fffe0" stroke-opacity="0.35" stroke-width="1" />
        <path d="M0 98 Q32 86 64 98 T128 98 T160 96 L160 116 L0 116 Z" fill="#091b24" stroke="#4fffe0" stroke-opacity="0.45" stroke-width="1.1" />
        <!-- Cosmic Star Alignment Heptagram & Eldritch Runes -->
        <circle cx="80" cy="46" r="43" fill="none" stroke="#4fffe0" stroke-opacity="0.42" stroke-width="1.3" stroke-dasharray="3 4" />
        <polygon points="80,5 118,75 42,75" fill="none" stroke="#c275ff" stroke-opacity="0.52" stroke-width="1.2" />
        <polygon points="80,87 118,17 42,17" fill="none" stroke="#ffe185" stroke-opacity="0.3" stroke-width="0.9" />
        <!-- Colossal Abyssal Wings with Ribbed Membranes -->
        <path d="M62 56 L4 8 L16 66 L54 82 Z" fill="#140e36" stroke="#4fffe0" stroke-width="1.8" />
        <path d="M58 54 L16 28 M56 62 L20 50" fill="none" stroke="#c275ff" stroke-opacity="0.55" stroke-width="1.1" />
        <path d="M98 56 L156 8 L144 66 L106 82 Z" fill="#140e36" stroke="#4fffe0" stroke-width="1.8" />
        <path d="M102 54 L144 28 M104 62 L140 50" fill="none" stroke="#c275ff" stroke-opacity="0.55" stroke-width="1.1" />
        <!-- Armored Shoulders & Crowned Great Old One Head -->
        <path d="M54 78 L64 58 L96 58 L106 78 Z" fill="#0b2029" stroke="#ffe185" stroke-width="1.3" />
        <path d="M53 42 C53 10 107 10 107 42 L98 66 L62 66 Z" fill="#0b272e" stroke="#ffe185" stroke-width="2" />
        <path d="M66 20 Q80 28 94 20 M60 29 Q80 36 100 29" fill="none" stroke="#4fffe0" stroke-opacity="0.45" stroke-width="1" />
        <!-- Six Luminous Emerald & Crimson-Gold Eyes -->
        <g>
          <circle cx="69" cy="38" r="7" fill="#52ffd9" opacity="0.2" />
          <circle cx="91" cy="38" r="7" fill="#52ffd9" opacity="0.2" />
          <polygon points="63,34 76,38 65,44" fill="#52ffd9" />
          <polygon points="97,34 84,38 95,44" fill="#52ffd9" />
          <circle cx="71" cy="48" r="4.2" fill="#52ffd9" opacity="0.22" />
          <circle cx="89" cy="48" r="4.2" fill="#52ffd9" opacity="0.22" />
          <circle cx="71" cy="48" r="2.1" fill="#52ffd9" />
          <circle cx="89" cy="48" r="2.1" fill="#52ffd9" />
          <circle cx="80" cy="26" r="8.5" fill="#ff5c7c" opacity="0.22" />
          <circle cx="80" cy="26" r="6" fill="#ff5c7c" opacity="0.34" />
          <circle cx="80" cy="26" r="4.2" fill="#ff5c7c" stroke="#fff0b8" stroke-width="1.2" />
          <circle cx="80" cy="26" r="1.6" fill="#fffbe6" />
        </g>
        <!-- Multi-layered Writhing Cosmic Beard Tentacles -->
        <path d="M62 62 C46 80 50 98 36 112 M71 64 C66 84 72 98 64 114 M80 64 C80 86 80 100 80 115 M89 64 C94 84 88 98 96 114 M98 62 C114 80 110 98 124 112" fill="none" stroke="#4fffe0" stroke-width="2.6" />
        <path d="M66 63 C56 82 60 98 50 112 M94 63 C104 82 100 98 110 112" fill="none" stroke="#ffe185" stroke-opacity="0.65" stroke-width="1.3" />
      </g>
    `,

    // 至高神话 ③：帝江·原初六翼混沌 (Mythic — AAA Enriched)
    dijiang_mythic: (p, uid) => `
      <g stroke-linecap="round" stroke-linejoin="round">
        <!-- Floating Inverted Kunlun Shards & Spatial Rifts -->
        <polygon points="18,14 34,20 24,34" fill="#2b0b1a" stroke="#ffe185" stroke-opacity="0.45" stroke-width="0.9" />
        <polygon points="142,14 126,20 136,34" fill="#2b0b1a" stroke="#ffe185" stroke-opacity="0.45" stroke-width="0.9" />
        <path d="M0 100 Q40 88 80 100 T160 100" fill="none" stroke="#ff5c7c" stroke-opacity="0.35" stroke-width="1.2" />
        <!-- Tri-axis Prismatic Shattered Chaos Astrolabe Rings (Layered Halos) -->
        <g>
          <ellipse cx="80" cy="58" rx="65" ry="22" transform="rotate(-22 80 58)" fill="none" stroke="#ffcf54" stroke-opacity="0.2" stroke-width="4.8" />
          <ellipse cx="80" cy="58" rx="65" ry="22" transform="rotate(22 80 58)" fill="none" stroke="#ff5c7c" stroke-opacity="0.2" stroke-width="4.8" />
          <ellipse cx="80" cy="58" rx="65" ry="22" transform="rotate(-22 80 58)" fill="none" stroke="#ffcf54" stroke-width="1.8" />
          <ellipse cx="80" cy="58" rx="65" ry="22" transform="rotate(22 80 58)" fill="none" stroke="#ff5c7c" stroke-width="1.8" />
          <ellipse cx="80" cy="58" rx="46" ry="46" fill="none" stroke="#63f5dc" stroke-opacity="0.5" stroke-width="1.2" stroke-dasharray="5 3" />
        </g>
        <!-- Six Blazing Crimson-Gold Wings with Plumage Layers -->
        <path d="M64 52 L8 12 L26 52 Z M64 58 L4 66 L32 82 Z M66 64 L24 108 L58 84 Z" fill="#82182c" fill-opacity="0.92" stroke="#ffe185" stroke-width="1.5" />
        <path d="M58 48 L22 24 M58 60 L18 68 M60 68 L36 96" fill="none" stroke="#ffb3c1" stroke-opacity="0.6" stroke-width="1" />
        <path d="M96 52 L152 12 L134 52 Z M96 58 L156 66 L128 82 Z M94 64 L136 108 L102 84 Z" fill="#82182c" fill-opacity="0.92" stroke="#ffe185" stroke-width="1.5" />
        <path d="M102 48 L138 24 M102 60 L142 68 M100 68 L124 96" fill="none" stroke="#ffb3c1" stroke-opacity="0.6" stroke-width="1" />
        <!-- Faceless Radiant Chaos Orb with Orbiting Seal Runes (Layered Halos) -->
        <g>
          <circle cx="80" cy="58" r="34" fill="#ff4769" opacity="0.16" />
          <circle cx="80" cy="58" r="28" fill="#ffcf54" opacity="0.24" />
          <circle cx="80" cy="58" r="23" fill="#210612" stroke="#fff0b0" stroke-width="2.4" />
          <circle cx="80" cy="58" r="15" fill="#ff4769" fill-opacity="0.88" />
          <circle cx="80" cy="58" r="9" fill="#ffcf54" fill-opacity="0.7" />
          <circle cx="80" cy="58" r="5" fill="#fffbe6" />
        </g>
        <g stroke="#fff0b0" stroke-width="1.1" opacity="0.85">
          <path d="M80 28 L80 33 M80 83 L80 88 M50 58 L55 58 M105 58 L110 58" />
        </g>
      </g>
    `,

    // 敕令与诡契法阵
    order_thunder: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="80,14 118,58 80,102 42,58" fill="${p.glow}" fill-opacity="0.22" stroke-width="1.6"/>
        <polyline points="86,16 64,56 84,56 68,100 100,48 80,48 94,18" fill="#ffe985" fill-opacity="0.8" stroke="#fff7d1" stroke-width="1.6"/>
      </g>
    `,
    order_jade: (p) => `
      <g stroke="${p.gold}">
        <circle cx="80" cy="58" r="32" fill="${p.accent}" fill-opacity="0.18" stroke="${p.accent}" stroke-width="2"/>
        <circle cx="80" cy="58" r="14" fill="${p.bg2}" stroke="${p.gold}" stroke-width="2"/>
        <path d="M80 20 L80 38 M80 78 L80 96 M42 58 L60 58 M100 58 L118 58" stroke="${p.gold}" stroke-width="1.8"/>
      </g>
    `,
    order_arrow: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <circle cx="114" cy="36" r="18" fill="#d9462b" fill-opacity="0.65" stroke="#ffcf6e" stroke-width="1.8"/>
        <line x1="22" y1="92" x2="128" y2="28" stroke="#fff1b0" stroke-width="3"/>
        <polygon points="134,24 116,28 124,38" fill="#fff1b0" stroke="none"/>
      </g>
    `,
    order_rush: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <path d="M22 74 Q64 46 134 38" fill="none" stroke="${p.accent}" stroke-width="4"/>
        <path d="M28 88 Q74 64 138 58" fill="none" stroke="${p.gold}" stroke-width="2.5"/>
        <polygon points="142,38 118,28 124,48" fill="${p.accent}" stroke="none"/>
      </g>
    `,
    order_roar: (p) => `
      <g stroke="${p.gold}" fill="none">
        <circle cx="80" cy="58" r="14" stroke="${p.accent}" stroke-width="2.8"/>
        <circle cx="80" cy="58" r="28" stroke="${p.gold}" stroke-width="2" stroke-dasharray="8 4"/>
        <circle cx="80" cy="58" r="42" stroke="${p.accent}" stroke-opacity="0.55" stroke-width="1.5"/>
      </g>
    `,
    order_blood: (p) => `
      <g stroke="${p.gold}">
        <path d="M80 18 C104 48 110 74 80 96 C50 74 56 48 80 18 Z" fill="#9c1b22" fill-opacity="0.8" stroke="${p.gold}" stroke-width="1.8"/>
        <polygon points="80,44 92,66 68,66" fill="none" stroke="#ffcf70" stroke-width="1.5"/>
      </g>
    `,
    order_abyss: (p) => `
      <g stroke="${p.gold}" fill="none">
        <path d="M12 72 Q46 38 80 72 T148 72" stroke="${p.accent}" stroke-width="3"/>
        <path d="M12 54 Q46 20 80 54 T148 54" stroke="${p.gold}" stroke-width="2" stroke-opacity="0.8"/>
        <circle cx="80" cy="58" r="16" fill="#0b081a" stroke="#52ffd9" stroke-width="2"/>
        <ellipse cx="80" cy="58" rx="4" ry="12" fill="#52ffd9" stroke="none"/>
      </g>
    `,
    order_whisper: (p) => `
      <g stroke="${p.gold}" fill="none">
        <path d="M80 58 m-40 0 a40 40 0 1 0 80 0 a30 30 0 1 0 -60 0 a18 18 0 1 0 36 0" stroke="${p.accent}" stroke-width="2.2"/>
        <circle cx="80" cy="58" r="5" fill="#52ffd9" stroke="none"/>
      </g>
    `,
    order_yellow: (p) => `
      <g stroke="${p.gold}" fill="none">
        <rect x="44" y="18" width="72" height="80" rx="4" fill="#21180a" stroke="${p.gold}" stroke-width="1.8"/>
        <path d="M80 34 C66 44 68 68 80 78 C92 68 94 44 80 34 M64 58 L96 58" stroke="#ffe16e" stroke-width="2.2"/>
      </g>
    `,
    counter_bagua: (p) => `
      <g stroke="${p.gold}" fill="none">
        <polygon points="80,16 110,28 122,58 110,88 80,100 50,88 38,58 50,28" fill="#0e2624" stroke="${p.gold}" stroke-width="2"/>
        <circle cx="80" cy="58" r="16" stroke="${p.accent}" stroke-width="2"/>
        <path d="M80 42 A8 8 0 0 1 80 58 A8 8 0 0 0 80 74" stroke="#fff3c4" stroke-width="1.8"/>
        <circle cx="80" cy="50" r="2.2" fill="#fff3c4" stroke="none"/>
        <circle cx="80" cy="66" r="2.2" fill="${p.accent}" stroke="none"/>
      </g>
    `,
    counter_ambush: (p) => `
      <g stroke="${p.gold}" stroke-linecap="round">
        <line x1="34" y1="24" x2="126" y2="92" stroke="#ff5c42" stroke-width="3"/>
        <line x1="126" y1="24" x2="34" y2="92" stroke="#ff5c42" stroke-width="3"/>
        <polygon points="80,26 106,58 80,90 54,58" fill="#1c0b0c" fill-opacity="0.7" stroke="${p.gold}" stroke-width="1.8"/>
      </g>
    `,
    counter_abyss: (p) => `
      <g stroke="${p.gold}" fill="none">
        <polygon points="80,16 122,88 38,88" fill="#130e2b" stroke="${p.accent}" stroke-width="2"/>
        <circle cx="80" cy="64" r="14" stroke="#52ffd9" stroke-width="1.8"/>
        <circle cx="80" cy="64" r="5" fill="#52ffd9" stroke="none"/>
      </g>
    `,
    counter_yellow: (p) => `
      <g stroke="${p.gold}" fill="none">
        <polygon points="80,16 124,58 80,100 36,58" fill="#211809" stroke="${p.accent}" stroke-width="2"/>
        <ellipse cx="80" cy="58" rx="22" ry="12" stroke="#ffe16e" stroke-width="1.8"/>
        <circle cx="80" cy="58" r="5" fill="#ffe16e" stroke="none"/>
      </g>
    `
  };

  SHF.renderArtSVG = renderArtSVG;
  SHF.renderCardBackSVG = renderCardBackSVG;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { renderArtSVG, renderCardBackSVG };
  }
})(typeof window !== 'undefined' ? window : globalThis);
