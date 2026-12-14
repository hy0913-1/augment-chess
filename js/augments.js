// Silver / Gold / Prism Augments inspired by LoL Arena & ARAM Augments (60 Total)

export const AUGMENT_TIERS = {
  silver: { label: '실버', color: '#cbd5e1', badge: 'SILVER' },
  gold: { label: '골드', color: '#fbbf24', badge: 'GOLD' },
  prism: { label: '프리즘', color: '#e879f9', badge: 'PRISM' }
};

export const AUGMENTS = [
  // ================= SILVER (10) =================
  {
    id: 'swift_pawns',
    tier: 'silver',
    icon: '🐎',
    name: '기병 돌격',
    desc: '모든 폰이 첫 이동 여부와 관계없이 앞으로 2칸 전진할 수 있습니다.'
  },
  {
    id: 'ghost',
    tier: 'silver',
    icon: '👻',
    name: '유체화',
    desc: '룩과 비숍이 이동 경로에 있는 아군 기물 1개를 통과해 이동할 수 있습니다.'
  },
  {
    id: 'retreat',
    tier: 'silver',
    icon: '↩️',
    name: '전술적 후퇴',
    desc: '모든 폰이 뒤로 1칸 후퇴할 수 있습니다. (단, 후퇴로는 잡기 불가)'
  },
  {
    id: 'phalanx',
    tier: 'silver',
    icon: '🛡️',
    name: '측면 보병',
    desc: '모든 폰이 좌우 옆 빈 칸으로도 1칸 이동할 수 있습니다. (이동 전용)'
  },
  {
    id: 'vanguard',
    tier: 'silver',
    icon: '🚩',
    name: '선봉대 진군',
    desc: '획득 즉시 앞 칸이 비어 있는 내 모든 폰이 자동으로 1칸 전진합니다.'
  },
  {
    id: 'royal_step',
    tier: 'silver',
    icon: '👟',
    name: '신속한 발걸음',
    desc: '킹이 직선 또는 대각선으로 최대 2칸까지 이동할 수 있습니다. (기물 통과 불가)'
  },
  {
    id: 'bishop_sidestep',
    tier: 'silver',
    icon: '📐',
    name: '측면 견제',
    desc: '비숍이 기존 대각선 이동에 더해 상하좌우 인접 1칸도 이동·공격할 수 있습니다.'
  },
  {
    id: 'knight_dash',
    tier: 'silver',
    icon: '⚡',
    name: '직선 돌파',
    desc: '나이트가 L자 이동에 더해 상하좌우로 정확히 2칸 직선 이동·공격도 가능합니다.'
  },
  {
    id: 'bounty_hunter',
    tier: 'silver',
    icon: '💰',
    name: '현상금 사냥꾼',
    desc: '상대 기물을 잡을 때마다 리롤 +1회(최대 +2) 및 체스 시계 +15초를 얻습니다.'
  },
  {
    id: 'iron_pawn',
    tier: 'silver',
    icon: '🪨',
    name: '강철 방패',
    desc: '내 폰이 상대 폰의 대각선 공격에 잡히지 않습니다. (다른 기물로는 포획 가능)'
  },
  {
    id: 'diagonal_pawn',
    tier: 'silver',
    icon: '↗️',
    name: '대각선 행군',
    desc: '모든 폰이 앞 대각선 빈 칸으로도 1칸 전진 이동할 수 있습니다.'
  },
  {
    id: 'long_knight',
    tier: 'silver',
    icon: '🦄',
    name: '장거리 기병',
    desc: '나이트가 기존 이동에 더해 3×1 장거리 L자 점프 이동·공격도 가능합니다.'
  },
  {
    id: 'reinforcements',
    tier: 'silver',
    icon: '📯',
    name: '지원군',
    desc: '획득 즉시 내 킹 주변 빈 칸에 아군 폰 2기를 소환합니다.'
  },
  {
    id: 'agile_rook',
    tier: 'silver',
    icon: '🦀',
    name: '기민한 룩',
    desc: '룩이 직선 이동에 더해 대각선 인접 1칸으로도 이동·공격할 수 있습니다.'
  },
  {
    id: 'lucky_reroll',
    tier: 'silver',
    icon: '🎲',
    name: '도박사의 주사위',
    desc: '즉시 리롤 +3회를 얻고, 상대 기물을 잡을 때마다 35% 확률로 리롤 +1회를 얻습니다.'
  },
  {
    id: 'pawn_sprint',
    tier: 'silver',
    icon: '💨',
    name: '전력 질주',
    desc: '모든 폰이 앞이 비어 있으면 최대 3칸까지 직진 전진할 수 있습니다.'
  },
  {
    id: 'bishop_summon',
    tier: 'silver',
    icon: '⛪',
    name: '비숍 지원',
    desc: '획득 즉시 내 킹 주변 빈 칸에 아군 비숍 1기를 소환합니다.'
  },
  {
    id: 'knight_shield',
    tier: 'silver',
    icon: '🪖',
    name: '기마 방어',
    desc: '내 모든 나이트가 상대 폰의 공격에 잡히지 않습니다.'
  },
  {
    id: 'rook_ally_pawns',
    tier: 'silver',
    icon: '🧱',
    name: '성벽 돌진',
    desc: '내 룩이 직선 이동 시 경로에 있는 아군 폰은 몇 개든 통과해 이동할 수 있습니다.'
  },
  {
    id: 'second_wind',
    tier: 'silver',
    icon: '🌬️',
    name: '재정비',
    desc: '획득 즉시 리롤 +2회 및 체스 시계 +45초를 얻습니다.'
  },

  // ================= GOLD (10) =================
  {
    id: 'zhonya',
    tier: 'gold',
    icon: '⏳',
    name: '존야의 모래시계',
    desc: '내 킹이 체크메이트 당할 위기에 1회 한정으로 무적 발동해 살아남습니다.'
  },
  {
    id: 'shockwave',
    tier: 'gold',
    icon: '💥',
    name: '충격파',
    desc: '나이트가 상대 기물을 잡으면 착지 칸 상하좌우의 적 폰을 모두 함께 제거합니다.'
  },
  {
    id: 'flash',
    tier: 'gold',
    icon: '✨',
    name: '점멸',
    desc: '4턴마다 액티브 스킬 사용 가능: 내 기물 1개를 인접 빈 칸으로 1칸 무료 이동 후 턴을 진행합니다.',
    active: true,
    cooldown: 4
  },
  {
    id: 'rook_charge',
    tier: 'gold',
    icon: '🚂',
    name: '공성 전차',
    desc: '룩이 상대 폰을 잡은 뒤 멈추지 않고 그 뒤 칸까지 직진해 이동·공격할 수 있습니다.'
  },
  {
    id: 'sniper_bishop',
    tier: 'gold',
    icon: '🎯',
    name: '저격수',
    desc: '비숍이 대각선 이동 시 아군·적군 구분 없이 기물 1개를 뛰어넘어 이동·공격할 수 있습니다.'
  },
  {
    id: 'vampiric_queen',
    tier: 'gold',
    icon: '🦇',
    name: '피의 소환',
    desc: '퀸이 상대 기물을 잡으면 착지 칸 주변의 가장 가까운 빈 칸에 내 폰 1기를 소환합니다.'
  },
  {
    id: 'martyr',
    tier: 'gold',
    icon: '💣',
    name: '최후의 저항',
    desc: '내 퀸 또는 룩이 상대에게 잡히면, 공격한 상대 기물(킹 제외)도 함께 제거됩니다.'
  },
  {
    id: 'midas_touch',
    tier: 'gold',
    icon: '🪙',
    name: '미다스의 손',
    desc: '상대 주요 기물(폰 제외)을 잡을 때마다 가장 전진한 내 폰 1기가 나이트로 진화합니다.'
  },
  {
    id: 'teleport_swap',
    tier: 'gold',
    icon: '🔄',
    name: '위치 변환',
    desc: '5턴마다 액티브 스킬 사용 가능: 내 킹과 아군 룩 또는 나이트의 위치를 맞바꿉니다. (턴 소모 없음)',
    active: true,
    cooldown: 5
  },
  {
    id: 'early_promotion',
    tier: 'gold',
    icon: '👑',
    name: '조기 승급',
    desc: '폰이 끝줄에 도달하기 2칸 전(백 6행 / 흑 3행)에 도착해도 즉시 승급합니다.'
  },
  {
    id: 'berserk_pawn',
    tier: 'gold',
    icon: '🪓',
    name: '광전사 폰',
    desc: '모든 폰이 앞 대각선뿐 아니라 좌우 옆 칸의 적 기물도 공격·포획할 수 있습니다.'
  },
  {
    id: 'king_immune_pawn',
    tier: 'gold',
    icon: '🛡️',
    name: '왕의 위엄',
    desc: '내 킹이 상대 폰의 공격을 받지 않으며, 상대 폰에게 잡히지 않습니다.'
  },
  {
    id: 'cannon_rook',
    tier: 'gold',
    icon: '💣',
    name: '대포',
    desc: '룩이 직선상의 기물 1개를 뛰어넘어 그 뒤에 있는 적 기물을 포획할 수 있습니다.'
  },
  {
    id: 'phoenix_queen',
    tier: 'gold',
    icon: '🔥',
    name: '불사조의 여왕',
    desc: '내 퀸이 처음 잡힐 때 1회 한정으로 킹 주변에 비숍 1기 + 나이트 1기로 분열 부활합니다.'
  },
  {
    id: 'bloodlust',
    tier: 'gold',
    icon: '🍷',
    name: '피의 축제',
    desc: '상대 기물을 잡을 때마다 내 모든 스킬 쿨타임이 1턴 감소하고 시계 +15초를 얻습니다.'
  },
  {
    id: 'juggernaut',
    tier: 'gold',
    icon: '🦏',
    name: '무한 돌진',
    desc: '내 룩이 상대 기물을 잡을 때마다 킹 주변 빈 칸에 아군 폰 1기를 소환합니다.'
  },
  {
    id: 'poison_pawn',
    tier: 'gold',
    icon: '☠️',
    name: '맹독의 손길',
    desc: '내 폰이 상대 기물(킹 제외)에게 잡히면, 그 폰을 잡은 상대 기물도 함께 제거됩니다.'
  },
  {
    id: 'pawn_swap',
    tier: 'gold',
    icon: '🥷',
    name: '그림자 발걸음',
    desc: '3턴마다 액티브 스킬 사용 가능: 내 킹과 아군 폰 1기의 위치를 맞바꿉니다. (턴 소모 없음)',
    active: true,
    cooldown: 3
  },
  {
    id: 'arcane_bishop',
    tier: 'gold',
    icon: '💫',
    name: '마법 탄환',
    desc: '내 비숍이 기물을 잡으면 착지 칸 상하좌우의 적 폰 1기를 추가로 제거합니다.'
  },
  {
    id: 'promotion_master',
    tier: 'gold',
    icon: '🌟',
    name: '영웅의 길',
    desc: '내 폰이 승급할 때마다 킹 주변 빈 칸에 아군 나이트 1기를 추가로 소환합니다.'
  },

  // ================= PRISM (10) =================
  {
    id: 'double_action',
    tier: 'prism',
    icon: '⚔️',
    name: '더블 액션',
    desc: '4턴마다 한 턴에 서로 다른 두 기물을 연속으로 이동할 수 있습니다.'
  },
  {
    id: 'royal_guard',
    tier: 'prism',
    icon: '🏰',
    name: '왕의 친위대',
    desc: '즉시 내 킹 주변 빈 칸에 아군 나이트를 최대 2기 소환합니다.'
  },
  {
    id: 'archmage',
    tier: 'prism',
    icon: '🔮',
    name: '비숍의 각성',
    desc: '내 모든 비숍이 나이트처럼 L자 이동·공격도 함께 사용할 수 있습니다.'
  },
  {
    id: 'amazon_queen',
    tier: 'prism',
    icon: '👸',
    name: '여왕의 분노',
    desc: '내 퀸이 기존 이동에 더해 나이트처럼 L자 점프 이동·공격도 사용할 수 있습니다.'
  },
  {
    id: 'atomic_knight',
    tier: 'prism',
    icon: '☢️',
    name: '원자 기병',
    desc: '내 나이트가 기물을 잡거나 잡히면, 해당 칸 주변 8칸의 모든 기물(킹 제외)이 폭발합니다.'
  },
  {
    id: 'shadow_clone',
    tier: 'prism',
    icon: '👥',
    name: '그림자 분신',
    desc: '내 룩 또는 비숍이 처음 잡힐 때 1회 한정으로 내 킹 주변 빈 칸에 폰 2기를 소환합니다.'
  },
  {
    id: 'immortal_rook',
    tier: 'prism',
    icon: '🏯',
    name: '불멸의 성채',
    desc: '내 룩이 처음 잡힐 때 1회 한정으로 파괴되지 않고 내 킹 주변 빈 칸으로 귀환합니다.'
  },
  {
    id: 'clone_army',
    tier: 'prism',
    icon: '🪖',
    name: '무한 증식',
    desc: '4턴마다 내 턴이 끝날 때 내 킹 주변 빈 칸에 아군 폰 1기가 자동으로 소환됩니다.'
  },
  {
    id: 'warlord_king',
    tier: 'prism',
    icon: '🦁',
    name: '전장의 군주',
    desc: '내 킹이 나이트처럼 L자 점프 이동·공격도 함께 사용할 수 있습니다.'
  },
  {
    id: 'executioner',
    tier: 'prism',
    icon: '🩸',
    name: '처형자',
    desc: '상대 기물을 잡은 기물은 50% 확률로 그 턴에 즉시 1회 추가 이동할 수 있습니다. (연속 포획 불가)'
  },
  {
    id: 'mirror_army',
    tier: 'prism',
    icon: '🪞',
    name: '거울 소환',
    desc: '4턴마다 상대 주요 기물(폰·킹 제외)을 잡으면 같은 종류의 아군 기물을 킹 주변에 소환합니다.'
  },
  {
    id: 'blink_knight',
    tier: 'prism',
    icon: '🌌',
    name: '차원 기병',
    desc: '내 나이트가 보드 위 어느 빈 칸으로든 거리 제한 없이 순간이동할 수 있습니다. (이동 전용)'
  },
  {
    id: 'holy_nova',
    tier: 'prism',
    icon: '☀️',
    name: '신성 폭발',
    desc: '5턴마다 액티브 스킬 사용 가능: 내 킹 주변 8칸의 모든 적 기물(킹 제외)을 즉시 제거합니다.',
    active: true,
    cooldown: 5
  },
  {
    id: 'elite_vanguard',
    tier: 'prism',
    icon: '🎖️',
    name: '정예 승급',
    desc: '즉시 가장 전진한 내 폰 최대 2기가 룩 1기, 나이트 1기로 진화합니다.'
  },
  {
    id: 'time_lord',
    tier: 'prism',
    icon: '⏱️',
    name: '초월적 가속',
    desc: '즉시 모든 쿨타임이 초기화되며, 이후 내 모든 스킬·증강 쿨타임이 2배 빠르게 감소합니다.'
  },
  {
    id: 'king_slayer',
    tier: 'prism',
    icon: '🗡️',
    name: '거인 학살자',
    desc: '내 폰이 상대 퀸·룩을 잡으면 즉시 1회 추가 이동(비포획) 및 리롤 +1회를 얻습니다.'
  },
  {
    id: 'necro_king',
    tier: 'prism',
    icon: '💀',
    name: '강령술사',
    desc: '내 주요 기물(폰 제외)이 잡힐 때마다 50% 확률로 킹 주변에 폰 1기가 부활합니다.'
  },
  {
    id: 'royal_decree',
    tier: 'prism',
    icon: '📜',
    name: '왕의 칙령',
    desc: '즉시 내 모든 폰이 1칸 전진하고, 가장 중앙에 가까운 내 폰 1기가 퀸으로 승급합니다.'
  },
  {
    id: 'omni_rook',
    tier: 'prism',
    icon: '🏛️',
    name: '초월 성채',
    desc: '내 모든 룩이 퀸처럼 대각선 이동·공격도 함께 사용할 수 있습니다.'
  },
  {
    id: 'chaos_mutate',
    tier: 'prism',
    icon: '🌀',
    name: '혼돈의 소용돌이',
    desc: '획득 즉시 상대의 퀸·킹을 제외한 주요 기물 중 무작위 2기를 폰으로 변이시킵니다.'
  }
];

export function getAugmentById(id) {
  return AUGMENTS.find((a) => a.id === id) || null;
}

export function rollAugmentChoices(ownedIds = [], count = 3, forcedTier = null) {
  const pool = AUGMENTS.filter((a) => !ownedIds.includes(a.id));
  if (pool.length === 0) return [];

  const pickOne = (candidates) => candidates[Math.floor(Math.random() * candidates.length)];
  const chosen = [];
  const used = new Set();

  for (let i = 0; i < count && used.size < pool.length; i++) {
    let tier = forcedTier;
    if (!tier) {
      const r = Math.random();
      tier = r < 0.45 ? 'silver' : r < 0.80 ? 'gold' : 'prism';
    }
    let candidates = pool.filter((a) => a.tier === tier && !used.has(a.id));
    if (candidates.length === 0) {
      candidates = pool.filter((a) => !used.has(a.id));
    }
    const picked = pickOne(candidates);
    used.add(picked.id);
    chosen.push(picked);
  }
  return chosen;
}
