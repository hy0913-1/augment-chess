// 112 Creative Tactical Augments (38 Silver · 37 Gold · 37 Prism)
// Every augment bends chess geometry, status effects, formations, or battlefield terrain.

export const AUGMENT_TIERS = {
  silver: { label: '실버', color: '#cbd5e1', badge: 'SILVER' },
  gold: { label: '골드', color: '#fbbf24', badge: 'GOLD' },
  prism: { label: '프리즘', color: '#e879f9', badge: 'PRISM' }
};

export const AUGMENTS = [
  // =========================================================================
  // SILVER (34) — 기발한 기동 변칙 · 진형 시너지 · 지형 트릭
  // =========================================================================
  {
    id: 'swift_pawns',
    tier: 'silver',
    category: '기동',
    icon: '🐎',
    name: '기병 돌격',
    desc: '모든 폰이 첫 이동 여부와 관계없이 언제든 앞으로 2칸 전진할 수 있습니다.'
  },
  {
    id: 'ghost',
    tier: 'silver',
    category: '기동',
    icon: '👻',
    name: '유체화',
    desc: '룩과 비숍이 이동 경로에 있는 아군 기물 1개를 통과해 이동할 수 있습니다.'
  },
  {
    id: 'retreat',
    tier: 'silver',
    category: '기동',
    icon: '↩️',
    name: '전술적 후퇴',
    desc: '모든 폰이 뒤로 1칸 또는 뒤 대각선 빈 칸으로 1칸 후퇴할 수 있습니다. (비포획)'
  },
  {
    id: 'phalanx',
    tier: 'silver',
    category: '진형',
    icon: '🛡️',
    name: '팔랑크스 방진',
    desc: '폰이 좌우 빈 칸으로 1칸 이동 가능하며, 좌우에 아군 폰이 붙어 있으면 적 폰에게 잡히지 않습니다.'
  },
  {
    id: 'checkers_pawn',
    tier: 'silver',
    category: '특수기믹',
    icon: '🔴',
    name: '체커 도약',
    desc: '폰이 앞 대각선의 기물을 뛰어넘어 그 뒤 빈 칸으로 착지할 수 있으며, 적 폰을 넘으면 즉시 포획합니다!'
  },
  {
    id: 'royal_step',
    tier: 'silver',
    category: '기동',
    icon: '👟',
    name: '신속한 발걸음',
    desc: '킹이 직선 또는 대각선으로 최대 2칸까지 이동할 수 있습니다. (기물 통과 불가)'
  },
  {
    id: 'bishop_sidestep',
    tier: 'silver',
    category: '기동',
    icon: '📐',
    name: '색상 전환',
    desc: '비숍이 상하좌우 인접 1칸으로도 이동·공격할 수 있어 타일 색상을 자유롭게 바꿉니다.'
  },
  {
    id: 'knight_dash',
    tier: 'silver',
    category: '기동',
    icon: '⚡',
    name: '섬광 기병',
    desc: '나이트가 L자 이동에 더해 상하좌우 정확히 2칸 직선 점프 이동·공격도 가능합니다.'
  },
  {
    id: 'bounty_hunter',
    tier: 'silver',
    category: '전투',
    icon: '💰',
    name: '현상금 사냥꾼',
    desc: '적 기물을 잡을 때마다 증강 리롤 +1회(최대 5회) 및 체스 시계 +15초를 얻습니다.'
  },
  {
    id: 'iron_pawn',
    tier: 'silver',
    category: '진형',
    icon: '🪨',
    name: '강철 방패',
    desc: '내 모든 폰이 상대 폰의 공격에 절대 잡히지 않습니다.'
  },
  {
    id: 'diagonal_pawn',
    tier: 'silver',
    category: '기동',
    icon: '↗️',
    name: '사선 침투',
    desc: '모든 폰이 적이 없어도 앞 대각선 빈 칸으로 1칸 전진 이동할 수 있습니다.'
  },
  {
    id: 'long_knight',
    tier: 'silver',
    category: '기동',
    icon: '🦄',
    name: '천리마',
    desc: '나이트가 기존 L자 도약에 더해 3×1 장거리 L자 점프 이동·공격도 가능합니다.'
  },
  {
    id: 'torus_knight',
    tier: 'silver',
    category: '특수기믹',
    icon: '🌐',
    name: '차원 경계',
    desc: '나이트가 보드 좌우 끝(a열 ↔ h열)을 팩맨처럼 통과해 반대편으로 넘어다니며 공격합니다!'
  },
  {
    id: 'agile_rook',
    tier: 'silver',
    category: '기동',
    icon: '🦀',
    name: '측면 포격',
    desc: '룩이 직선 이동에 더해 대각선 인접 1칸으로도 이동·공격할 수 있습니다.'
  },
  {
    id: 'lucky_reroll',
    tier: 'silver',
    category: '특수기믹',
    icon: '🎲',
    name: '도박사의 주사위',
    desc: '즉시 리롤 +3회를 얻고, 기물 포획 시 35% 확률로 리롤 +1회 및 잡은 기물에 보호막(🛡️)이 생깁니다.'
  },
  {
    id: 'pawn_sprint',
    tier: 'silver',
    category: '기동',
    icon: '💨',
    name: '개척자 질주',
    desc: '아군 진영 절반에 있는 폰은 앞이 비어 있으면 한 번에 3칸까지 돌진할 수 있습니다.'
  },
  {
    id: 'ricochet_bishop',
    tier: 'silver',
    category: '특수기믹',
    icon: '🪃',
    name: '도탄 비숍',
    desc: '비숍이 대각선 이동 중 좌·우 보드 벽(a열·h열)에 부딪히면 90° 반사되어 계속 뻗어 나갑니다!'
  },
  {
    id: 'knight_shield',
    tier: 'silver',
    category: '진형',
    icon: '🪖',
    name: '기마 갑주',
    desc: '내 모든 나이트가 상대 폰의 공격에 잡히지 않습니다.'
  },
  {
    id: 'rook_ally_pawns',
    tier: 'silver',
    category: '기동',
    icon: '🧱',
    name: '성벽 투과',
    desc: '내 룩이 직선 이동 시 경로에 있는 아군 폰을 몇 개든 투명하게 통과해 이동·공격합니다.'
  },
  {
    id: 'hit_and_run',
    tier: 'silver',
    category: '전투',
    icon: '🪝',
    name: '치고 빠지기',
    desc: '나이트가 적 폰을 잡으면 포획 직후 원래 출발했던 칸으로 재빠르게 복귀합니다!'
  },
  {
    id: 'camel_knight',
    tier: 'silver',
    category: '기동',
    icon: '🐪',
    name: '낙타 기병',
    desc: '나이트가 요정 체스 기물 캐멀(Camel)처럼 3×2 초장거리 점프 이동·공격도 사용할 수 있습니다.'
  },
  {
    id: 'frog_king',
    tier: 'silver',
    category: '기동',
    icon: '🐸',
    name: '왕의 도약',
    desc: '킹이 인접한 아군 기물 1개를 개구리처럼 뛰어넘어 그 바로 뒤 빈 칸으로 이동할 수 있습니다.'
  },
  {
    id: 'pike_pawn',
    tier: 'silver',
    category: '전투',
    icon: '🔱',
    name: '장창 보병',
    desc: '폰이 앞 1칸이 비어 있을 때 정면 2칸 거리의 적 기물을 창으로 찔러 전진 포획할 수 있습니다!'
  },
  {
    id: 'elephant_bishop',
    tier: 'silver',
    category: '기동',
    icon: '🐘',
    name: '상(象)의 행보',
    desc: '비숍이 대각선 2칸 거리를 기물을 뛰어넘어 점프 이동·공격(알필 행마)할 수 있습니다.'
  },
  {
    id: 'twin_castling',
    tier: 'silver',
    category: '특수기믹',
    icon: '🏰',
    name: '자유 캐슬링',
    desc: '킹이나 룩이 이미 움직였더라도 시작 위치에서 사이가 비어 있고 안전하면 언제든 캐슬링할 수 있습니다.'
  },
  {
    id: 'bodyguard',
    tier: 'silver',
    category: '진형',
    icon: '💂',
    name: '근위대 결속',
    desc: '내 킹 주변 8칸 안에 붙어 있는 아군 기물은 적 폰과 나이트에게 잡히지 않습니다.'
  },
  {
    id: 'backstab',
    tier: 'silver',
    category: '전투',
    icon: '🗡️',
    name: '배후 암습',
    desc: '적 진영 절반으로 넘어간 내 폰은 뒤쪽 대각선에 있는 적 기물도 역공해 잡을 수 있습니다!'
  },
  {
    id: 'veteran_pawn',
    tier: 'silver',
    category: '전투',
    icon: '🎖️',
    name: '백전노장',
    desc: '적 기물을 누적 2회 잡아낸 폰은 끝줄에 가지 않아도 그 자리에서 즉시 나이트로 진화합니다!'
  },
  {
    id: 'frost_trap_silver',
    tier: 'silver',
    category: '지형/상태',
    icon: '❄️',
    name: '서리 덫',
    desc: '보드 중앙 빈 칸 3곳에 서리 덫을 설치합니다. 적이 밟으면 1턴 동안 빙결(이동 불가)됩니다!'
  },
  {
    id: 'portal_pair',
    tier: 'silver',
    category: '지형/상태',
    icon: '🌀',
    name: '웜홀 개방',
    desc: '보드 좌우에 연결된 차원문 한 쌍을 엽니다. 한쪽 차원문에 착지하면 반대편 차원문으로 즉시 이동합니다!'
  },
  {
    id: 'slipstream',
    tier: 'silver',
    category: '기동',
    icon: '🌊',
    name: '슬립스트림',
    desc: '폰이 바로 앞 칸에 있는 아군 기물 1개를 밟고 뛰어넘어 그 앞 빈 칸으로 전진할 수 있습니다.'
  },
  {
    id: 'corner_fortress',
    tier: 'silver',
    category: '진형',
    icon: '🗼',
    name: '측면 방벽',
    desc: '보드 양 끝 열(a열·h열)에 위치한 내 룩과 나이트는 적 비숍·퀸의 대각선 공격에 잡히지 않습니다.'
  },
  {
    id: 'magnetic_rook',
    tier: 'silver',
    category: '특수기믹',
    icon: '🧲',
    name: '자력 견인',
    desc: '룩이 이동을 마치면 상하좌우 2칸 거리에 떨어져 있던 아군 폰들을 룩 쪽으로 1칸씩 끌어당깁니다.'
  },
  {
    id: 'scout_flare',
    tier: 'silver',
    category: '특수기믹',
    icon: '🎯',
    name: '현상수배 표식',
    desc: '3턴마다 무작위 적 기물에 표식(🎯)을 찍습니다. 표식 기물을 잡으면 공격자에 보호막(🛡️)과 리롤 +2 부여!'
  },
  {
    id: 'conscription',
    tier: 'silver',
    category: '증원',
    icon: '📯',
    name: '징집령',
    desc: '즉시 본진 빈 칸에 아군 폰 2기를 배치하고, 이후 매 5턴마다 지원병 폰 1기가 본진에 계속 합류합니다!'
  },
  {
    id: 'squire_training',
    tier: 'silver',
    category: '증원',
    icon: '🛡️',
    name: '종자 육성',
    desc: '3턴마다 내 나이트·비숍이 중앙(3~6행)으로 진출하면 출발했던 자리에 호위 폰 1기를 남깁니다!'
  },
  {
    id: 'outpost_builder',
    tier: 'silver',
    category: '증원',
    icon: '🏕️',
    name: '전초기지 구축',
    desc: '즉시 내 킹 주변 빈 칸에 보호막(🛡️)을 가진 방패병 폰 2기와 비숍 1기를 함께 소환합니다!'
  },
  {
    id: 'mercenary_contract',
    tier: 'silver',
    category: '증원',
    icon: '🪙',
    name: '용병 고용 계약',
    desc: '즉시 리롤 +2회를 얻고, 증강 새로고침(리롤)을 누를 때마다 본진에 아군 나이트 또는 비숍 1기가 합류합니다!'
  },

  // =========================================================================
  // GOLD (33) — 전장 지배 · 보호막/빙결 · 합체 · 그랩 · 액티브 전술
  // =========================================================================
  {
    id: 'zhonya',
    tier: 'gold',
    category: '특수기믹',
    icon: '⏳',
    name: '존야의 모래시계',
    desc: '내 킹이 체크메이트 당할 위기에 1회 한정 황금 무적이 발동해 다음 내 턴까지 생존합니다.'
  },
  {
    id: 'shockwave',
    tier: 'gold',
    category: '전투',
    icon: '💥',
    name: '충격파',
    desc: '나이트가 적 기물을 잡으면 착지 칸 상하좌우의 적 폰을 모두 충격파로 날려 제거합니다.'
  },
  {
    id: 'flash',
    tier: 'gold',
    category: '액티브',
    icon: '✨',
    name: '점멸',
    desc: '[액티브 4턴] 내 기물 1개를 상하좌우 인접 빈 칸으로 무료 순간이동시킨 뒤 정상 턴을 진행합니다.',
    active: true,
    cooldown: 4,
    skillType: 'two_step',
    skillLabel: '✨ 점멸'
  },
  {
    id: 'rook_charge',
    tier: 'gold',
    category: '전투',
    icon: '🚂',
    name: '공성 전차',
    desc: '룩이 적 폰을 잡을 때 멈추지 않고 관통하여 그 뒤 칸까지 계속 직진 이동·공격할 수 있습니다.'
  },
  {
    id: 'sniper_bishop',
    tier: 'gold',
    category: '기동',
    icon: '🎯',
    name: '차원 저격수',
    desc: '비숍이 대각선 이동 시 아군·적군 구분 없이 기물 1개를 뛰어넘어 뒤쪽 표적을 저격합니다.'
  },
  {
    id: 'vampiric_queen',
    tier: 'gold',
    category: '전투',
    icon: '🦇',
    name: '피의 계약',
    desc: '퀸이 적 기물을 잡으면 퀸에게 1회용 보호막(🛡️)이 생기고 주변 빈 칸에 박쥐 폰 1기를 소환합니다.'
  },
  {
    id: 'martyr',
    tier: 'gold',
    category: '전투',
    icon: '💣',
    name: '최후의 저항',
    desc: '내 퀸 또는 룩이 적에게 잡히면 공격한 상대 기물(킹 제외)도 길동무로 함께 폭사합니다.'
  },
  {
    id: 'midas_touch',
    tier: 'gold',
    category: '전투',
    icon: '🪙',
    name: '미다스의 손',
    desc: '상대 주요 기물(폰 제외)을 잡을 때마다 가장 앞선 내 폰 1기가 황금 나이트로 즉시 변신합니다.'
  },
  {
    id: 'teleport_swap',
    tier: 'gold',
    category: '액티브',
    icon: '🔄',
    name: '위치 변환',
    desc: '[액티브 5턴] 내 킹과 아군 룩 또는 나이트의 위치를 즉시 맞바꿉니다. (턴 소모 없음)',
    active: true,
    cooldown: 5,
    skillType: 'target',
    skillLabel: '🔄 변환'
  },
  {
    id: 'early_promotion',
    tier: 'gold',
    category: '특수기믹',
    icon: '👑',
    name: '조기 대관식',
    desc: '폰이 끝줄 2칸 전(백 6행 / 흑 3행)에만 도달해도 그 자리에서 즉시 승급합니다.'
  },
  {
    id: 'berserk_pawn',
    tier: 'gold',
    category: '전투',
    icon: '🪓',
    name: '광전사 폰',
    desc: '내 모든 폰이 앞 대각선뿐 아니라 좌우 옆 칸에 붙은 적 기물도 도끼로 베어 포획합니다.'
  },
  {
    id: 'king_immune_pawn',
    tier: 'gold',
    category: '진형',
    icon: '👑',
    name: '왕의 위엄',
    desc: '내 킹이 상대 폰의 체크나 공격을 전혀 받지 않으며 적 폰 진영을 유유히 걸어 다닙니다.'
  },
  {
    id: 'cannon_rook',
    tier: 'gold',
    category: '특수기믹',
    icon: '🧨',
    name: '장기 화포(砲)',
    desc: '룩이 장기 포(砲)처럼 직선상의 기물 1개를 발판 삼아 뛰어넘어 그 뒤 적 기물을 포격합니다!'
  },
  {
    id: 'phoenix_queen',
    tier: 'gold',
    category: '특수기믹',
    icon: '🔥',
    name: '불사조의 여왕',
    desc: '내 퀸이 처음 잡힐 때 잿더미에서 분열하여 킹 주변에 비숍 1기 + 나이트 1기로 부활합니다.'
  },
  {
    id: 'bloodlust',
    tier: 'gold',
    category: '전투',
    icon: '🍷',
    name: '피의 축제',
    desc: '상대 기물을 잡을 때마다 내 모든 스킬 쿨타임이 1턴 감소하고 시계 +15초를 얻습니다.'
  },
  {
    id: 'juggernaut',
    tier: 'gold',
    category: '전투',
    icon: '🦏',
    name: '파괴전차',
    desc: '룩이 적 기물을 잡으면 착지점 좌우 옆 칸의 적 폰들을 함께 뭉개버리고 룩이 보호막(🛡️)을 얻습니다.'
  },
  {
    id: 'poison_pawn',
    tier: 'gold',
    category: '지형/상태',
    icon: '☠️',
    name: '맹독 포자',
    desc: '내 폰을 잡은 적 주요 기물은 맹독에 걸려 2턴 동안 빙결(이동 불가)되며, 적 폰이 잡으면 즉시 사망합니다!'
  },
  {
    id: 'pawn_swap',
    tier: 'gold',
    category: '액티브',
    icon: '🥷',
    name: '그림자 발걸음',
    desc: '[액티브 3턴] 내 킹과 원하는 아군 폰 1기의 위치를 은밀히 맞바꿉니다. (턴 소모 없음)',
    active: true,
    cooldown: 3,
    skillType: 'target',
    skillLabel: '🥷 발걸음'
  },
  {
    id: 'arcane_bishop',
    tier: 'gold',
    category: '전투',
    icon: '💫',
    name: '비전 공명',
    desc: '비숍이 적을 잡으면 대각선 1칸 이내의 적 폰 1기를 연쇄 소멸시키고 비숍에 보호막(🛡️)이 생깁니다.'
  },
  {
    id: 'promotion_master',
    tier: 'gold',
    category: '특수기믹',
    icon: '🌟',
    name: '영웅의 탄생',
    desc: '내 폰이 승급할 때마다 승급 기물에 보호막(🛡️)을 부여하고 킹 곁에 호위 나이트 1기를 소환합니다.'
  },
  {
    id: 'rocket_grab',
    tier: 'gold',
    category: '액티브',
    icon: '🦾',
    name: '마법공학 그랩',
    desc: '[액티브 4턴] 내 룩 또는 퀸을 클릭하면 직선상 가장 가까운 적 기물을 내 바로 앞 칸으로 끌어옵니다!',
    active: true,
    cooldown: 4,
    skillType: 'target',
    skillLabel: '🦾 그랩'
  },
  {
    id: 'pincer_attack',
    tier: 'gold',
    category: '전투',
    icon: '🦀',
    name: '협공 압살',
    desc: '내 기물이 이동해 적 기물(킹·퀸 제외)을 상하 또는 좌우 양쪽에서 아군 둘로 감싸면 즉시 압살해 제거합니다!'
  },
  {
    id: 'glacial_knight',
    tier: 'gold',
    category: '지형/상태',
    icon: '🧊',
    name: '혹한의 착지',
    desc: '나이트가 이동해 착지할 때마다 상하좌우 인접한 모든 적 기물(킹 제외)을 1턴 동안 빙결(❄️)시킵니다!'
  },
  {
    id: 'aegis_shield',
    tier: 'gold',
    category: '진형',
    icon: '🔰',
    name: '이지스의 가호',
    desc: '획득 즉시 내 퀸과 모든 룩에게 적의 포획 공격을 1회 튕겨내는 보호막(🛡️)을 부여합니다!'
  },
  {
    id: 'knockback_king',
    tier: 'gold',
    category: '전투',
    icon: '💨',
    name: '용의 분노',
    desc: '나이트 또는 킹이 적을 잡으면 주변 8칸의 적들을 바깥으로 1칸 밀쳐내며, 보드 밖으로 밀리면 장외 제거됩니다!'
  },
  {
    id: 'trojan_horse',
    tier: 'gold',
    category: '특수기믹',
    icon: '🐴',
    name: '트로이 목마',
    desc: '내 나이트가 잡히면(최대 2회) 목마 속에서 매복 중이던 아군 비숍 1기가 인접 빈 칸으로 튀어나옵니다!'
  },
  {
    id: 'minefield',
    tier: 'gold',
    category: '지형/상태',
    icon: '💣',
    name: '마법공학 지뢰밭',
    desc: '중앙 전장 빈 칸 3곳에 지뢰를 매설합니다. 적 기물(킹 제외)이 지뢰를 밟으면 즉시 폭사합니다!'
  },
  {
    id: 'archon_merge',
    tier: 'gold',
    category: '특수기믹',
    icon: '⚡',
    name: '집정관 합체',
    desc: '내 비숍을 인접한 아군 나이트 위로(또는 반대로) 이동시켜 둘을 보호막(🛡️)을 두른 퀸으로 합체시킵니다!'
  },
  {
    id: 'catapult',
    tier: 'gold',
    category: '기동',
    icon: '🏹',
    name: '공성 투석기',
    desc: '내 룩 바로 뒤 1칸에 서 있는 아군 폰·나이트를 룩 너머 전방 최대 4칸 빈 칸으로 사출할 수 있습니다!'
  },
  {
    id: 'chain_lightning',
    tier: 'gold',
    category: '지형/상태',
    icon: '🌩️',
    name: '연쇄 번개',
    desc: '룩·비숍이 적을 잡으면 착지점 주변 8칸의 적 주요 기물 1기를 감전시켜 1턴 빙결(❄️)시킵니다.'
  },
  {
    id: 'mirage_decoy',
    tier: 'gold',
    category: '액티브',
    icon: '🎭',
    name: '환영 분신',
    desc: '[액티브 4턴] 내 퀸 또는 나이트를 인접 빈 칸으로 옮기고 원래 자리에 환영 미끼 폰 1기를 남깁니다!',
    active: true,
    cooldown: 4,
    skillType: 'two_step',
    skillLabel: '🎭 분신'
  },
  {
    id: 'cursed_ground',
    tier: 'gold',
    category: '지형/상태',
    icon: '🕸️',
    name: '중력 늪지대',
    desc: '내 진영 3개 행 안에 있는 적 슬라이딩 기물(퀸·룩·비숍)은 한 번에 최대 2칸까지만 이동할 수 있습니다.'
  },
  {
    id: 'spell_thief',
    tier: 'gold',
    category: '특수기믹',
    icon: '🗝️',
    name: '주문 도둑',
    desc: '상대가 보유한 증강 중 내가 없는 증강 1개를 즉시 복제해 함께 획득합니다! (없으면 리롤 +3 & 보호막 부여)'
  },
  {
    id: 'cavalry_reinforce',
    tier: 'gold',
    category: '증원',
    icon: '🐎',
    name: '기병대 지속 증원',
    desc: '즉시 내 킹 주변에 나이트 1기를 소환하고, 이후 매 5턴마다 아군 나이트 1기가 전장에 추가 증원됩니다!'
  },
  {
    id: 'field_hospital',
    tier: 'gold',
    category: '증원',
    icon: '⛺',
    name: '야전 병원',
    desc: '내 나이트·비숍·룩이 잡힐 때마다 65% 확률로 전사하지 않고 본진 끝줄 빈 칸으로 후송(1턴 빙결)되어 생존합니다!'
  },
  {
    id: 'royal_barracks',
    tier: 'gold',
    category: '액티브',
    icon: '🏰',
    name: '왕립 병영',
    desc: '[액티브 4턴] 내 룩을 클릭하면 그 룩 주변 빈 칸에 나이트 또는 비숍 1기를 즉시 생산·배치합니다!',
    active: true,
    cooldown: 4,
    skillType: 'target',
    skillLabel: '🏰 병영'
  },
  {
    id: 'supply_drop',
    tier: 'gold',
    category: '증원',
    icon: '📦',
    name: '전략 보급 투하',
    desc: '획득 즉시 내 진영 빈 칸에 공성 룩 1기와 보호막(🛡️) 보병 폰 2기를 한꺼번에 투하합니다!'
  },

  // =========================================================================
  // PRISM (33) — 초월 기믹 · 보드 왜곡 · 궁극 액티브 · 압도적 시너지
  // =========================================================================
  {
    id: 'double_action',
    tier: 'prism',
    category: '기동',
    icon: '⚔️',
    name: '더블 액션',
    desc: '4턴마다 한 턴에 서로 다른 두 기물을 연속으로 이동해 파상공세를 펼칩니다.'
  },
  {
    id: 'royal_guard',
    tier: 'prism',
    category: '진형',
    icon: '🏰',
    name: '왕실 친위대',
    desc: '즉시 내 킹 주변 빈 칸에 보호막(🛡️)으로 무장한 정예 나이트 2기를 소환합니다.'
  },
  {
    id: 'archmage',
    tier: 'prism',
    category: '기동',
    icon: '🔮',
    name: '대마법사 비숍',
    desc: '내 모든 비숍이 대각선 행마와 나이트의 L자 도약 공격을 동시에 구사합니다.'
  },
  {
    id: 'amazon_queen',
    tier: 'prism',
    category: '전투',
    icon: '👸',
    name: '아마존 여왕',
    desc: '내 퀸이 나이트의 L자 점프까지 습득하여 사각지대 없는 최강의 기물이 됩니다.'
  },
  {
    id: 'atomic_knight',
    tier: 'prism',
    category: '전투',
    icon: '☢️',
    name: '원자 기병',
    desc: '내 나이트가 기물을 잡거나 잡히면 주변 8칸의 모든 기물(킹 제외)이 핵폭발로 증발합니다!'
  },
  {
    id: 'shadow_clone',
    tier: 'prism',
    category: '특수기믹',
    icon: '👥',
    name: '환영 여단',
    desc: '내 룩·비숍이 잡힐 때(최대 2회) 공격자를 1턴 빙결(❄️)시키고 내 킹 곁에 복수의 나이트를 소환합니다.'
  },
  {
    id: 'immortal_rook',
    tier: 'prism',
    category: '특수기믹',
    icon: '🏯',
    name: '불멸의 성채',
    desc: '내 룩이 파괴될 때(최대 2회) 소멸하지 않고 보호막(🛡️)을 두른 채 킹 주변으로 즉시 귀환합니다!'
  },
  {
    id: 'clone_army',
    tier: 'prism',
    category: '특수기믹',
    icon: '🧬',
    name: '균열 증식',
    desc: '4턴마다 보드 중앙에 가장 가까운 내 기물 옆에 보호막(🛡️) 폰을 생성하고 인접 적을 1턴 빙결시킵니다.'
  },
  {
    id: 'warlord_king',
    tier: 'prism',
    category: '기동',
    icon: '🦁',
    name: '전장의 군주',
    desc: '내 킹이 나이트처럼 L자 점프 이동·공격을 구사해 포위망을 단숨에 돌파합니다.'
  },
  {
    id: 'executioner',
    tier: 'prism',
    category: '전투',
    icon: '🩸',
    name: '처형자',
    desc: '상대 기물을 잡은 기물은 50% 확률로 그 턴에 즉시 1회 추가 이동할 수 있습니다. (비포획)'
  },
  {
    id: 'mirror_army',
    tier: 'prism',
    category: '특수기믹',
    icon: '🪞',
    name: '거울 복제',
    desc: '4턴마다 상대 주요 기물(폰·킹 제외)을 잡으면 빼앗은 기물과 동일한 아군 기물을 킹 곁에 소환합니다.'
  },
  {
    id: 'blink_knight',
    tier: 'prism',
    category: '기동',
    icon: '🌌',
    name: '차원 도약 기병',
    desc: '내 나이트가 보드 위 어느 빈 칸으로든 거리 제한 없이 단숨에 워프할 수 있습니다. (이동 전용)'
  },
  {
    id: 'holy_nova',
    tier: 'prism',
    category: '액티브',
    icon: '☀️',
    name: '신성 폭발',
    desc: '[액티브 5턴] 내 킹 주변 8칸에 접근한 모든 적 기물(킹 제외)을 빛의 폭발로 정화합니다!',
    active: true,
    cooldown: 5,
    skillType: 'instant',
    skillLabel: '☀️ 폭발'
  },
  {
    id: 'elite_vanguard',
    tier: 'prism',
    category: '전투',
    icon: '🎖️',
    name: '황금 기사단',
    desc: '즉시 내 폰 2기가 각각 보호막(🛡️)을 두른 정예 룩 1기와 정예 비숍 1기로 각성합니다!'
  },
  {
    id: 'time_lord',
    tier: 'prism',
    category: '특수기믹',
    icon: '⏱️',
    name: '시간의 지배자',
    desc: '즉시 모든 쿨타임이 초기화되며, 이후 내 모든 액티브·패시브 쿨타임이 2배 빠르게 회복됩니다.'
  },
  {
    id: 'king_slayer',
    tier: 'prism',
    category: '전투',
    icon: '🗡️',
    name: '거인 학살자',
    desc: '내 폰·나이트·비숍이 상대 퀸이나 룩을 잡으면 그 자리에서 즉시 한 단계 상위 기물(최대 퀸)로 진화합니다!'
  },
  {
    id: 'necro_king',
    tier: 'prism',
    category: '특수기믹',
    icon: '💀',
    name: '사령술의 군주',
    desc: '내가 적 주요 기물을 잡을 때마다 50% 확률로 처치한 위치 옆에 보호막(🛡️)을 가진 아군 망령 폰이 일어납니다!'
  },
  {
    id: 'royal_decree',
    tier: 'prism',
    category: '액티브',
    icon: '📜',
    name: '황제의 칙령',
    desc: '[액티브 5턴] 무작위 아군 기물 2개에 보호막(🛡️)을 하사하고 적 기물 2개를 1턴 빙결(❄️)시킵니다!',
    active: true,
    cooldown: 5,
    skillType: 'instant',
    skillLabel: '📜 칙령'
  },
  {
    id: 'omni_rook',
    tier: 'prism',
    category: '기동',
    icon: '🏛️',
    name: '초월 성채',
    desc: '내 모든 룩이 비숍의 대각선 슬라이드까지 얻어 사실상 퀸과 동일한 행마를 가집니다!'
  },
  {
    id: 'chaos_mutate',
    tier: 'prism',
    category: '특수기믹',
    icon: '🌀',
    name: '혼돈의 변이',
    desc: '획득 즉시 상대의 퀸·킹을 제외한 주요 기물 중 무작위 2기를 초라한 폰으로 퇴화시킵니다!'
  },
  {
    id: 'chronobreak',
    tier: 'prism',
    category: '액티브',
    icon: '⏪',
    name: '시간 역행',
    desc: '[액티브 5턴] 내 퀸(없으면 최고가치 기물)에 보호막(🛡️)을 씌워 본진 안전지대로 되돌리고 주변 적을 얼립니다!',
    active: true,
    cooldown: 5,
    skillType: 'instant',
    skillLabel: '⏪ 역행'
  },
  {
    id: 'skyfall',
    tier: 'prism',
    category: '액티브',
    icon: '☄️',
    name: '대강하',
    desc: '[액티브 5턴] 내 나이트 1기를 보드 원하는 빈 칸에 운석처럼 낙하시켜 주변 8칸 적을 모두 1턴 빙결시킵니다!',
    active: true,
    cooldown: 5,
    skillType: 'two_step',
    skillLabel: '☄️ 강하'
  },
  {
    id: 'mind_control',
    tier: 'prism',
    category: '액티브',
    icon: '🧠',
    name: '정신 지배',
    desc: '[액티브 6턴] 아군 진영 절반으로 넘어온 적 폰·나이트·비숍 중 1개를 클릭해 즉시 내 아군으로 전향시킵니다!',
    active: true,
    cooldown: 6,
    skillType: 'target',
    skillLabel: '🧠 세뇌'
  },
  {
    id: 'black_hole',
    tier: 'prism',
    category: '지형/상태',
    icon: '🕳️',
    name: '사건의 지평선',
    desc: '보드 정중앙에 블랙홀을 생성합니다! 매 내 턴 종료 시 주변 적을 끌어당기며 중심에 빠진 기물은 소멸합니다!'
  },
  {
    id: 'valkyrie_leap',
    tier: 'prism',
    category: '기동',
    icon: '🪽',
    name: '천상의 행군',
    desc: '내 모든 슬라이딩 기물(퀸·룩·비숍)이 경로상의 아군 기물을 최대 2개까지 자유롭게 통과해 이동·공격합니다!'
  },
  {
    id: 'soul_harvest',
    tier: 'prism',
    category: '전투',
    icon: '👻',
    name: '영혼 수확자',
    desc: '적 기물을 3기 처치할 때마다 영혼이 차올라 가장 앞선 내 폰 1기가 자동으로 퀸으로 승급합니다!'
  },
  {
    id: 'ice_age',
    tier: 'prism',
    category: '지형/상태',
    icon: '🌨️',
    name: '절대영도',
    desc: '획득 즉시 적의 모든 주요 기물을 1턴 빙결(❄️)시키고, 이후 매 5턴마다 적 무작위 기물 2기를 얼립니다!'
  },
  {
    id: 'divine_intervention',
    tier: 'prism',
    category: '진형',
    icon: '👼',
    name: '천상의 개입',
    desc: '내 주요 기물이 잡힐 위기에 처할 때마다 35% 확률로 죽음을 거부하고 공격자를 제자리로 튕겨냅니다!'
  },
  {
    id: 'laser_beam',
    tier: 'prism',
    category: '액티브',
    icon: '⚡',
    name: '마법공학 레이저',
    desc: '[액티브 6턴] 내 룩·퀸을 클릭하면 해당 세로줄 전체에 레이저를 쏴 적 폰을 증발시키고 주요 기물을 얼립니다!',
    active: true,
    cooldown: 6,
    skillType: 'target',
    skillLabel: '⚡ 레이저'
  },
  {
    id: 'hydra_pawn',
    tier: 'prism',
    category: '특수기믹',
    icon: '🐍',
    name: '히드라 군단',
    desc: '내 폰이 적에게 잡힐 때마다(최대 4회) 잘린 머리 좌우 빈 칸에서 새로운 아군 폰이 최대 2기 분열 증식합니다!'
  },
  {
    id: 'grandmaster_aura',
    tier: 'prism',
    category: '기동',
    icon: '♟️',
    name: '그랜드마스터',
    desc: '내 나이트가 대각선 최대 2칸 슬라이드를 얻고, 내 비숍이 상하좌우 최대 2칸 직선 슬라이드를 얻습니다!'
  },
  {
    id: 'doomsday_clock',
    tier: 'prism',
    category: '지형/상태',
    icon: '🕰️',
    name: '운명의 심판',
    desc: '매 4턴마다 적의 가장 가치가 높은 기물 1개에 벼락을 내려 한 단계 하위 기물(퀸→룩→비숍→폰)로 강등시킵니다!'
  },
  {
    id: 'ragnarok',
    tier: 'prism',
    category: '지형/상태',
    icon: '🌋',
    name: '라그나로크',
    desc: '전장 빈 칸 4곳에 화염 지뢰를 투하하고, 내 모든 주요 기물(퀸·룩·비숍·나이트)에 보호막(🛡️)을 부여합니다!'
  },
  {
    id: 'legion_gate',
    tier: 'prism',
    category: '증원',
    icon: '⛩️',
    name: '차원 군단문',
    desc: '즉시 나이트 1기를 소환하고, 매 3턴마다 본진에 [폰 → 나이트 → 비숍 → 룩] 순서로 지원군이 계속 소환됩니다!'
  },
  {
    id: 'undying_legion',
    tier: 'prism',
    category: '증원',
    icon: '⚰️',
    name: '불멸의 군세',
    desc: '즉시 나이트·비숍을 1기씩 소환하며, 내 주요 기물이 잡힐 때마다 킹 주변에 보호막(🛡️) 폰으로 끝없이 환생합니다!'
  },
  {
    id: 'twin_queens_guard',
    tier: 'prism',
    category: '증원',
    icon: '👑',
    name: '왕실 총동원령',
    desc: '획득 즉시 내 킹 주변 빈 칸에 보호막(🛡️)을 두른 정예 룩 1기, 비숍 1기, 나이트 1기를 동시 소환합니다!'
  },
  {
    id: 'resurrection_altar',
    tier: 'prism',
    category: '액티브',
    icon: '🕊️',
    name: '부활의 제단',
    desc: '[액티브 5턴] 지금까지 전사한 내 기물 중 가장 가치가 높은 기물 1기를 보호막(🛡️) 상태로 킹 곁에 부활시킵니다!',
    active: true,
    cooldown: 5,
    skillType: 'instant',
    skillLabel: '🕊️ 부활'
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
      tier = r < 0.44 ? 'silver' : r < 0.78 ? 'gold' : 'prism';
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
