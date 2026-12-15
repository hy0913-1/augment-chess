import { getAugmentById, rollAugmentChoices } from './augments.js';

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const MAX_AUGMENTS = 6;
export const AUGMENT_INTERVAL = 5;

export function makePiece(type, color, extra = {}) {
  return {
    type,
    color,
    moved: false,
    shield: false,
    frozen: 0,
    kills: 0,
    marked: false,
    ...extra
  };
}

export function createInitialBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = makePiece(back[c], 'b');
    board[1][c] = makePiece('p', 'b');
    board[6][c] = makePiece('p', 'w');
    board[7][c] = makePiece(back[c], 'w');
  }
  return board;
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function oppColor(color) {
  return color === 'w' ? 'b' : 'w';
}

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1]
];

const LONG_KNIGHT_OFFSETS = [
  [-3, -1], [-3, 1], [-1, -3], [-1, 3],
  [1, -3], [1, 3], [3, -1], [3, 1]
];

const CAMEL_OFFSETS = [
  [-3, -2], [-3, 2], [-2, -3], [-2, 3],
  [2, -3], [2, 3], [3, -2], [3, 2]
];

export class AugmentChessEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.board = createInitialBoard();
    this.turn = 'w';
    this.plyCount = 0;
    this.turnCounts = { w: 0, b: 0 };
    this.augments = { w: [], b: [] };
    this.rerolls = { w: 2, b: 2 };
    this.augmentState = {
      w: this._initAugState(),
      b: this._initAugState()
    };
    this.traps = []; // { r, c, type: 'frost' | 'mine' | 'blackhole', owner: 'w'|'b' }
    this.portals = null; // [{ r, c }, { r, c }]
    this.enPassant = null;
    this.castling = {
      w: { k: true, q: true },
      b: { k: true, q: true }
    };
    this.captured = { w: [], b: [] };
    this.history = [];
    this.gameOver = null;
    this.pendingPromotion = null;
    this.pendingAugment = null;
    this.bonusMoveMode = null; // null | 'double_action' | 'executioner'
    this.bonusPiecePos = null;

    this.triggerAugmentDraft('w');
  }

  _initAugState() {
    return {
      zhonyaUsed: false,
      invulnerable: false,
      shadowCloneCount: 0,
      immortalRookCount: 0,
      trojanCount: 0,
      hydraCount: 0,
      phoenixUsed: false,
      totalKills: 0,
      squireCooldown: 0,
      legionStep: 0,
      barracksToggle: false,
      doubleActionCooldown: 0,
      mirrorCooldown: 0,
      cooldowns: {}, // active skill cooldowns by augment id
      usedThisTurn: {} // active skills used this turn
    };
  }

  hasAugment(color, id) {
    return this.augments[color].includes(id);
  }

  triggerAugmentDraft(color) {
    const owned = this.augments[color];
    if (owned.length >= MAX_AUGMENTS) return false;
    const choices = rollAugmentChoices(owned, 3);
    if (choices.length === 0) return false;
    this.pendingAugment = { color, choices };
    return true;
  }

  rerollAugmentDraft() {
    if (!this.pendingAugment) return false;
    const { color, choices } = this.pendingAugment;
    if (this.rerolls[color] <= 0) return false;
    this.rerolls[color]--;
    const exclude = [...this.augments[color], ...choices.map((c) => c.id)];
    let next = rollAugmentChoices(exclude, 3);
    if (next.length < 3) {
      next = rollAugmentChoices(this.augments[color], 3);
    }
    this.pendingAugment = { color, choices: next };

    let mercSpawned = null;
    if (this.hasAugment(color, 'mercenary_contract')) {
      const mType = Math.random() < 0.5 ? 'n' : 'b';
      if (this._spawnNearKing(color, mType, 1) > 0) {
        mercSpawned = mType;
      }
    }
    return { ok: true, mercSpawned };
  }

  pickAugment(augmentId) {
    if (!this.pendingAugment) return null;
    const { color } = this.pendingAugment;
    const aug = getAugmentById(augmentId);
    if (!aug) return null;

    this.augments[color].push(augmentId);
    this.pendingAugment = null;
    const effects = [];

    this._applyOnPickEffect(color, augmentId, effects);

    if (this.plyCount === 0 && color === 'w' && this.augments.b.length === 0) {
      this.triggerAugmentDraft('b');
    }

    return { aug, effects };
  }

  _applyOnPickEffect(color, augmentId, effects) {
    const aug = getAugmentById(augmentId);
    const enemy = oppColor(color);
    const label = color === 'w' ? '백' : '흑';

    if (aug?.active) {
      this.augmentState[color].cooldowns[augmentId] = 0;
    }

    if (augmentId === 'royal_guard') {
      const spawned = this._spawnNearKing(color, 'n', 2, { shield: true });
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${label} 왕실 친위대! 보호막 나이트 ${spawned}기 소환`
        });
      }
    } else if (augmentId === 'lucky_reroll') {
      this.rerolls[color] += 3;
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 도박사의 주사위! 리롤 +3회 획득`
      });
    } else if (augmentId === 'frost_trap_silver') {
      const placed = this._placeRandomTraps('frost', color, 3);
      if (placed > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `전장에 서리 덫 ${placed}개가 설치되었습니다!`
        });
      }
    } else if (augmentId === 'portal_pair') {
      if (!this.portals) {
        const left = this._findRandomEmpty([3, 4], [0, 1, 2]);
        const right = this._findRandomEmpty([3, 4], [5, 6, 7]);
        if (left && right) {
          this.portals = [left, right];
          effects.push({
            type: 'augment',
            color,
            icon: aug.icon,
            text: `웜홀 개방! ${FILES[left.c]}${8 - left.r} ↔ ${FILES[right.c]}${8 - right.r} 연결`
          });
        }
      }
    } else if (augmentId === 'scout_flare') {
      if (this._markRandomEnemy(color)) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: '적 기물에 현상수배 표식(🎯)이 찍혔습니다!'
        });
      }
    } else if (augmentId === 'aegis_shield') {
      let count = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && (p.type === 'q' || p.type === 'r')) {
            p.shield = true;
            count++;
          }
        }
      }
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 이지스의 가호! 퀸·룩 ${count}기에 보호막 부여`
      });
    } else if (augmentId === 'minefield') {
      const placed = this._placeRandomTraps('mine', color, 3);
      if (placed > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `전장에 마법공학 지뢰 ${placed}개가 매설되었습니다!`
        });
      }
    } else if (augmentId === 'spell_thief') {
      const stealable = this.augments[enemy].filter(
        (id) => !this.augments[color].includes(id) && id !== 'spell_thief'
      );
      if (stealable.length > 0) {
        const stolenId = stealable[Math.floor(Math.random() * stealable.length)];
        const stolenAug = getAugmentById(stolenId);
        this.augments[color].push(stolenId);
        effects.push({
          type: 'augment',
          color,
          icon: '🗝️',
          text: `주문 도둑! 상대의 [${stolenAug.name}] 증강을 복제했습니다!`
        });
        this._applyOnPickEffect(color, stolenId, effects);
      } else {
        this.rerolls[color] += 3;
        this._grantRandomShields(color, 2);
        effects.push({
          type: 'augment',
          color,
          icon: '🗝️',
          text: '주문 도둑! 복제할 증강이 없어 리롤 +3회 및 보호막 2개 획득!'
        });
      }
    } else if (augmentId === 'elite_vanguard') {
      const scanRows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      const upgrades = ['r', 'b'];
      let idx = 0;
      for (const r of scanRows) {
        for (let c = 0; c < 8 && idx < upgrades.length; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type === 'p') {
            this.board[r][c] = makePiece(upgrades[idx], color, { moved: true, shield: true });
            idx++;
          }
        }
        if (idx >= upgrades.length) break;
      }
      if (idx > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${label} 황금 기사단! 폰 ${idx}기가 보호막 룩·비숍으로 각성!`
        });
      }
    } else if (augmentId === 'time_lord') {
      const st = this.augmentState[color];
      st.doubleActionCooldown = 0;
      st.mirrorCooldown = 0;
      for (const k of Object.keys(st.cooldowns)) {
        st.cooldowns[k] = 0;
      }
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 시간의 지배자! 모든 쿨타임 초기화`
      });
    } else if (augmentId === 'chaos_mutate') {
      const targets = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === enemy && (p.type === 'r' || p.type === 'b' || p.type === 'n')) {
            targets.push({ r, c });
          }
        }
      }
      let mutated = 0;
      while (targets.length > 0 && mutated < 2) {
        const idx = Math.floor(Math.random() * targets.length);
        const pos = targets.splice(idx, 1)[0];
        this.board[pos.r][pos.c] = makePiece('p', enemy, { moved: true });
        mutated++;
      }
      if (mutated > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `혼돈의 변이! 상대 주요 기물 ${mutated}기가 폰으로 퇴화!`
        });
      }
    } else if (augmentId === 'black_hole') {
      const bhPos =
        this._findRandomEmpty([3, 4], [3, 4]) || this._findRandomEmpty([2, 3, 4, 5], [2, 3, 4, 5]);
      if (bhPos) {
        this.traps = this.traps.filter((t) => t.type !== 'blackhole');
        this.traps.push({ r: bhPos.r, c: bhPos.c, type: 'blackhole', owner: color });
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `사건의 지평선! ${FILES[bhPos.c]}${8 - bhPos.r}에 블랙홀 생성!`
        });
      }
    } else if (augmentId === 'ice_age') {
      let frozenCount = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === enemy && p.type !== 'k' && p.type !== 'p') {
            p.frozen = Math.max(p.frozen, 1);
            frozenCount++;
          }
        }
      }
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `절대영도! 적 주요 기물 ${frozenCount}기가 빙결되었습니다!`
      });
    } else if (augmentId === 'ragnarok') {
      const placed = this._placeRandomTraps('mine', color, 4);
      let shielded = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type !== 'k' && p.type !== 'p') {
            p.shield = true;
            shielded++;
          }
        }
      }
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `라그나로크! 지뢰 ${placed}개 투하 & 아군 주요 기물 ${shielded}기 보호막!`
      });
    } else if (augmentId === 'conscription') {
      const sp = this._spawnNearKing(color, 'p', 2);
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 징집령! 본진에 지원병 폰 ${sp}기 배치!`
      });
    } else if (augmentId === 'outpost_builder') {
      const spP = this._spawnNearKing(color, 'p', 2, { shield: true });
      const spB = this._spawnNearKing(color, 'b', 1);
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 전초기지 구축! 보호막 폰 ${spP}기 & 비숍 ${spB}기 합류!`
      });
    } else if (augmentId === 'mercenary_contract') {
      this.rerolls[color] += 2;
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 용병 고용 계약! 리롤 +2회 획득 (리롤마다 용병 합류)`
      });
    } else if (augmentId === 'cavalry_reinforce') {
      this._spawnNearKing(color, 'n', 1);
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 기병대 지속 증원! 선봉 나이트 1기 합류!`
      });
    } else if (augmentId === 'supply_drop') {
      const spR = this._spawnNearKing(color, 'r', 1);
      const spP = this._spawnNearKing(color, 'p', 2, { shield: true });
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 전략 보급 투하! 룩 ${spR}기 & 보호막 폰 ${spP}기 배치!`
      });
    } else if (augmentId === 'legion_gate') {
      this._spawnNearKing(color, 'n', 1);
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 차원 군단문 가동! 3턴마다 순차 지원군이 도착합니다!`
      });
    } else if (augmentId === 'undying_legion') {
      this._spawnNearKing(color, 'n', 1);
      this._spawnNearKing(color, 'b', 1);
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 불멸의 군세! 나이트·비숍 합류 및 전사자 환생 활성화!`
      });
    } else if (augmentId === 'twin_queens_guard') {
      this._spawnNearKing(color, 'r', 1, { shield: true });
      this._spawnNearKing(color, 'b', 1, { shield: true });
      this._spawnNearKing(color, 'n', 1, { shield: true });
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${label} 왕실 총동원령! 보호막 룩·비숍·나이트 3기 동시 소환!`
      });
    }
  }

  _findRandomEmpty(rows, cols) {
    const cands = [];
    for (const r of rows) {
      for (const c of cols) {
        if (!this.board[r][c] && !this.getTrapAt(r, c) && !this.isPortalAt(r, c)) {
          cands.push({ r, c });
        }
      }
    }
    if (cands.length === 0) return null;
    return cands[Math.floor(Math.random() * cands.length)];
  }

  _placeRandomTraps(type, owner, count) {
    let placed = 0;
    for (let i = 0; i < count; i++) {
      const pos = this._findRandomEmpty([2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6, 7]);
      if (!pos) break;
      this.traps.push({ r: pos.r, c: pos.c, type, owner });
      placed++;
    }
    return placed;
  }

  getTrapAt(r, c) {
    return this.traps.find((t) => t.r === r && t.c === c) || null;
  }

  isPortalAt(r, c) {
    if (!this.portals) return false;
    return this.portals.some((p) => p.r === r && p.c === c);
  }

  getOtherPortal(r, c) {
    if (!this.portals) return null;
    if (this.portals[0].r === r && this.portals[0].c === c) return this.portals[1];
    if (this.portals[1].r === r && this.portals[1].c === c) return this.portals[0];
    return null;
  }

  _markRandomEnemy(color) {
    const enemy = oppColor(color);
    const cands = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === enemy && p.type !== 'k' && !p.marked) {
          cands.push(p);
        }
      }
    }
    if (cands.length === 0) return false;
    cands[Math.floor(Math.random() * cands.length)].marked = true;
    return true;
  }

  _grantRandomShields(color, count) {
    const cands = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === color && p.type !== 'k' && !p.shield) {
          cands.push(p);
        }
      }
    }
    let given = 0;
    while (cands.length > 0 && given < count) {
      const idx = Math.floor(Math.random() * cands.length);
      cands.splice(idx, 1)[0].shield = true;
      given++;
    }
    return given;
  }

  _freezeRandomEnemies(color, count) {
    const enemy = oppColor(color);
    const cands = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === enemy && p.type !== 'k' && p.frozen === 0) {
          cands.push(p);
        }
      }
    }
    let frozen = 0;
    while (cands.length > 0 && frozen < count) {
      const idx = Math.floor(Math.random() * cands.length);
      cands.splice(idx, 1)[0].frozen = 1;
      frozen++;
    }
    return frozen;
  }

  findKing(color, board = this.board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === color && p.type === 'k') return { r, c };
      }
    }
    return null;
  }

  _spawnNearKing(color, pieceType, count, extra = {}) {
    const king = this.findKing(color);
    if (!king) return 0;
    const forward = color === 'w' ? -1 : 1;
    let spawned = 0;
    for (let dist = 1; dist <= 7 && spawned < count; dist++) {
      const candidates = [];
      for (let dr = -dist; dr <= dist; dr++) {
        for (let dc = -dist; dc <= dist; dc++) {
          if (Math.abs(dr) !== dist && Math.abs(dc) !== dist) continue;
          const nr = king.r + dr;
          const nc = king.c + dc;
          if (inBounds(nr, nc) && !this.board[nr][nc]) {
            const score = (dr * forward > 0 ? 0 : 10) + Math.abs(dc);
            candidates.push({ nr, nc, score });
          }
        }
      }
      candidates.sort((a, b) => a.score - b.score);
      for (const pos of candidates) {
        if (spawned >= count) break;
        this.board[pos.nr][pos.nc] = makePiece(pieceType, color, { moved: true, ...extra });
        spawned++;
      }
    }
    return spawned;
  }

  _spawnNearestEmpty(r, c, color, pieceType, extra = {}) {
    for (let dist = 1; dist <= 3; dist++) {
      for (let dr = -dist; dr <= dist; dr++) {
        for (let dc = -dist; dc <= dist; dc++) {
          if (Math.abs(dr) !== dist && Math.abs(dc) !== dist) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && !this.board[nr][nc]) {
            this.board[nr][nc] = makePiece(pieceType, color, { moved: true, ...extra });
            return { r: nr, c: nc };
          }
        }
      }
    }
    return null;
  }

  getPseudoMoves(r, c, board = this.board, forAttackCheck = false) {
    const piece = board[r][c];
    if (!piece) return [];
    if (!forAttackCheck && piece.frozen > 0) return [];

    const color = piece.color;
    const enemy = oppColor(color);
    const moves = [];
    const enemyKing = this.hasAugment(enemy, 'bodyguard') ? this.findKing(enemy, board) : null;

    const canCaptureTarget = (target, tr, tc, isDiagonalAttack = false) => {
      if (!target || target.color === color) return false;
      if (target.type === 'k' && this.augmentState[enemy].invulnerable) return false;
      if (piece.type === 'p' && target.type === 'k' && this.hasAugment(enemy, 'king_immune_pawn')) {
        return false;
      }
      if (piece.type === 'p' && target.type === 'n' && this.hasAugment(enemy, 'knight_shield')) {
        return false;
      }
      if (piece.type === 'p' && target.type === 'p') {
        if (this.hasAugment(enemy, 'iron_pawn')) return false;
        if (this.hasAugment(enemy, 'phalanx')) {
          const leftAlly = tc > 0 && board[tr][tc - 1]?.color === enemy && board[tr][tc - 1]?.type === 'p';
          const rightAlly = tc < 7 && board[tr][tc + 1]?.color === enemy && board[tr][tc + 1]?.type === 'p';
          if (leftAlly || rightAlly) return false;
        }
      }
      if (
        enemyKing &&
        target.type !== 'k' &&
        (piece.type === 'p' || piece.type === 'n') &&
        Math.max(Math.abs(tr - enemyKing.r), Math.abs(tc - enemyKing.c)) <= 1
      ) {
        return false;
      }
      if (
        isDiagonalAttack &&
        (piece.type === 'b' || piece.type === 'q') &&
        (target.type === 'r' || target.type === 'n') &&
        (tc === 0 || tc === 7) &&
        this.hasAugment(enemy, 'corner_fortress')
      ) {
        return false;
      }
      return true;
    };

    // Cursed ground check: sliding pieces inside enemy's back 3 ranks are capped at 2 steps
    let slideCap = 7;
    if (
      (piece.type === 'q' || piece.type === 'r' || piece.type === 'b') &&
      this.hasAugment(enemy, 'cursed_ground')
    ) {
      const inEnemySwamp = enemy === 'w' ? r >= 5 : r <= 2;
      if (inEnemySwamp) slideCap = 2;
    }

    const addSlide = (dirs, maxSteps = 7) => {
      const limit = Math.min(maxSteps, slideCap);
      const maxAllyPass =
        this.hasAugment(color, 'valkyrie_leap') && (piece.type === 'q' || piece.type === 'r' || piece.type === 'b')
          ? 2
          : this.hasAugment(color, 'ghost') && (piece.type === 'r' || piece.type === 'b')
          ? 1
          : 0;
      const canSniper = this.hasAugment(color, 'sniper_bishop') && piece.type === 'b';
      const canRookCharge = this.hasAugment(color, 'rook_charge') && piece.type === 'r';
      const canRookAllyPawns = this.hasAugment(color, 'rook_ally_pawns') && piece.type === 'r';

      for (const [dr, dc] of dirs) {
        const isDiag = dr !== 0 && dc !== 0;
        let alliesPassed = 0;
        let sniperPassed = false;
        let chargedPawnPos = null;

        for (let step = 1; step <= limit; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (!inBounds(nr, nc)) break;
          const target = board[nr][nc];

          if (!target) {
            moves.push({
              fromR: r,
              fromC: c,
              toR: nr,
              toC: nc,
              extraCapture: chargedPawnPos ? { ...chargedPawnPos } : null
            });
          } else if (target.color === color) {
            if (canRookAllyPawns && target.type === 'p' && !chargedPawnPos) {
              continue;
            }
            if (alliesPassed < maxAllyPass && !chargedPawnPos) {
              alliesPassed++;
              continue;
            }
            if (canSniper && !sniperPassed && !chargedPawnPos) {
              sniperPassed = true;
              continue;
            }
            break;
          } else {
            if (canCaptureTarget(target, nr, nc, isDiag)) {
              moves.push({
                fromR: r,
                fromC: c,
                toR: nr,
                toC: nc,
                capture: target,
                extraCapture: chargedPawnPos ? { ...chargedPawnPos } : null
              });
            }
            if (canSniper && !sniperPassed && !chargedPawnPos) {
              sniperPassed = true;
              continue;
            }
            if (canRookCharge && target.type === 'p' && !chargedPawnPos && !forAttackCheck && !target.shield) {
              chargedPawnPos = { r: nr, c: nc };
              continue;
            }
            break;
          }
        }
      }
    };

    const addJumps = (offsets, wrapCols = false) => {
      for (const [dr, dc] of offsets) {
        const nr = r + dr;
        const rawC = c + dc;
        const nc = wrapCols ? ((rawC % 8) + 8) % 8 : rawC;
        if (!inBounds(nr, nc)) continue;
        const isDiag = Math.abs(dr) === Math.abs(dc);
        const target = board[nr][nc];
        if (!target) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        } else if (canCaptureTarget(target, nr, nc, isDiag)) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target });
        }
      }
    };

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const inOwnHalf = color === 'w' ? r >= 4 : r <= 3;
      const inEnemyHalf = color === 'w' ? r <= 3 : r >= 4;
      const forward1 = r + dir;

      if (!forAttackCheck) {
        if (inBounds(forward1, c) && !board[forward1][c]) {
          moves.push({ fromR: r, fromC: c, toR: forward1, toC: c });
          const canDouble =
            r === startRow ||
            this.hasAugment(color, 'swift_pawns') ||
            (this.hasAugment(color, 'pawn_sprint') && inOwnHalf);
          const forward2 = r + dir * 2;
          if (canDouble && inBounds(forward2, c) && !board[forward2][c]) {
            moves.push({
              fromR: r,
              fromC: c,
              toR: forward2,
              toC: c,
              doublePawnPush: Math.abs(forward2 - r) === 2
            });
            const forward3 = r + dir * 3;
            if (
              this.hasAugment(color, 'pawn_sprint') &&
              inOwnHalf &&
              inBounds(forward3, c) &&
              !board[forward3][c]
            ) {
              moves.push({ fromR: r, fromC: c, toR: forward3, toC: c });
            }
          }
        }

        // Slipstream: jump over ally directly ahead
        if (
          this.hasAugment(color, 'slipstream') &&
          inBounds(forward1, c) &&
          board[forward1][c]?.color === color
        ) {
          const forward2 = r + dir * 2;
          if (inBounds(forward2, c) && !board[forward2][c]) {
            moves.push({ fromR: r, fromC: c, toR: forward2, toC: c });
          }
        }

        // Tactical retreat (back 1 or back-diagonal 1 empty)
        if (this.hasAugment(color, 'retreat')) {
          const back1 = r - dir;
          for (const dc of [0, -1, 1]) {
            const nc = c + dc;
            if (inBounds(back1, nc) && !board[back1][nc]) {
              moves.push({ fromR: r, fromC: c, toR: back1, toC: nc });
            }
          }
        }

        // Phalanx sideways step
        if (this.hasAugment(color, 'phalanx')) {
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (inBounds(r, nc) && !board[r][nc]) {
              moves.push({ fromR: r, fromC: c, toR: r, toC: nc });
            }
          }
        }

        // Diagonal Pawn forward-diagonal empty step
        if (this.hasAugment(color, 'diagonal_pawn')) {
          for (const dc of [-1, 1]) {
            const nr = r + dir;
            const nc = c + dc;
            if (inBounds(nr, nc) && !board[nr][nc]) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
          }
        }

        // Checkers Pawn jump
        if (this.hasAugment(color, 'checkers_pawn')) {
          for (const dc of [-1, 1]) {
            const midR = r + dir;
            const midC = c + dc;
            const landR = r + dir * 2;
            const landC = c + dc * 2;
            if (inBounds(landR, landC) && board[midR][midC] && !board[landR][landC]) {
              const midPiece = board[midR][midC];
              const canEatMid =
                midPiece.color === enemy &&
                midPiece.type === 'p' &&
                !midPiece.shield &&
                canCaptureTarget(midPiece, midR, midC, true);
              moves.push({
                fromR: r,
                fromC: c,
                toR: landR,
                toC: landC,
                extraCapture: canEatMid ? { r: midR, c: midC } : null
              });
            }
          }
        }

        // Catapult launch over friendly Rook directly ahead
        if (
          this.hasAugment(color, 'catapult') &&
          inBounds(forward1, c) &&
          board[forward1][c]?.color === color &&
          board[forward1][c]?.type === 'r'
        ) {
          for (let step = 2; step <= 4; step++) {
            const lr = r + dir * step;
            if (inBounds(lr, c) && !board[lr][c]) {
              moves.push({ fromR: r, fromC: c, toR: lr, toC: c });
            }
          }
        }
      }

      // Pike Pawn: spear capture 2 squares straight ahead if 1st square empty
      if (this.hasAugment(color, 'pike_pawn')) {
        const f2 = r + dir * 2;
        if (inBounds(f2, c) && !board[forward1]?.[c]) {
          const t2 = board[f2][c];
          if (forAttackCheck) {
            if (!t2 || canCaptureTarget(t2, f2, c, false)) {
              moves.push({ fromR: r, fromC: c, toR: f2, toC: c, capture: t2 || undefined });
            }
          } else if (canCaptureTarget(t2, f2, c, false)) {
            moves.push({ fromR: r, fromC: c, toR: f2, toC: c, capture: t2 });
          }
        }
      }

      // Berserk Pawn (sideways captures)
      if (this.hasAugment(color, 'berserk_pawn')) {
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r, nc)) continue;
          const target = board[r][nc];
          if (forAttackCheck) {
            if (!target || canCaptureTarget(target, r, nc, false)) {
              moves.push({ fromR: r, fromC: c, toR: r, toC: nc, capture: target || undefined });
            }
          } else if (canCaptureTarget(target, r, nc, false)) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: nc, capture: target });
          }
        }
      }

      // Backstab (backward diagonal captures in enemy half)
      if (this.hasAugment(color, 'backstab') && inEnemyHalf) {
        const backR = r - dir;
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(backR, nc)) continue;
          const target = board[backR][nc];
          if (forAttackCheck) {
            if (!target || canCaptureTarget(target, backR, nc, true)) {
              moves.push({ fromR: r, fromC: c, toR: backR, toC: nc, capture: target || undefined });
            }
          } else if (canCaptureTarget(target, backR, nc, true)) {
            moves.push({ fromR: r, fromC: c, toR: backR, toC: nc, capture: target });
          }
        }
      }

      // Standard diagonal captures + En Passant
      for (const dc of [-1, 1]) {
        const nr = r + dir;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (forAttackCheck) {
          if (!target || canCaptureTarget(target, nr, nc, true)) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target || undefined });
          }
        } else {
          if (canCaptureTarget(target, nr, nc, true)) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target });
          } else if (this.enPassant && this.enPassant.r === nr && this.enPassant.c === nc) {
            const epPawn = board[this.enPassant.pawnR][this.enPassant.pawnC];
            if (epPawn && !epPawn.shield && canCaptureTarget(epPawn, this.enPassant.pawnR, this.enPassant.pawnC, true)) {
              moves.push({
                fromR: r,
                fromC: c,
                toR: nr,
                toC: nc,
                capture: epPawn,
                enPassantCapture: { r: this.enPassant.pawnR, c: this.enPassant.pawnC }
              });
            }
          }
        }
      }
    } else if (piece.type === 'n') {
      const wrap = this.hasAugment(color, 'torus_knight');
      addJumps(KNIGHT_OFFSETS, wrap);
      if (this.hasAugment(color, 'knight_dash')) {
        addJumps([[-2, 0], [2, 0], [0, -2], [0, 2]], wrap);
      }
      if (this.hasAugment(color, 'long_knight')) {
        addJumps(LONG_KNIGHT_OFFSETS, wrap);
      }
      if (this.hasAugment(color, 'camel_knight')) {
        addJumps(CAMEL_OFFSETS, wrap);
      }
      if (this.hasAugment(color, 'grandmaster_aura')) {
        addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]], 2);
      }
      if (!forAttackCheck) {
        if (this.hasAugment(color, 'blink_knight')) {
          for (let rr = 0; rr < 8; rr++) {
            for (let cc = 0; cc < 8; cc++) {
              if (!board[rr][cc]) {
                moves.push({ fromR: r, fromC: c, toR: rr, toC: cc });
              }
            }
          }
        }
        // Catapult launch over friendly Rook directly ahead
        const dir = color === 'w' ? -1 : 1;
        if (
          this.hasAugment(color, 'catapult') &&
          inBounds(r + dir, c) &&
          board[r + dir][c]?.color === color &&
          board[r + dir][c]?.type === 'r'
        ) {
          for (let step = 2; step <= 4; step++) {
            const lr = r + dir * step;
            if (inBounds(lr, c) && !board[lr][c]) {
              moves.push({ fromR: r, fromC: c, toR: lr, toC: c });
            }
          }
        }
        // Archon Merge onto adjacent friendly Bishop
        if (this.hasAugment(color, 'archon_merge')) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (inBounds(nr, nc) && board[nr][nc]?.color === color && board[nr][nc]?.type === 'b') {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, mergeToQueen: true });
              }
            }
          }
        }
      }
    } else if (piece.type === 'b') {
      addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      if (this.hasAugment(color, 'bishop_sidestep')) {
        addJumps([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      }
      if (this.hasAugment(color, 'elephant_bishop')) {
        addJumps([[-2, -2], [-2, 2], [2, -2], [2, 2]]);
      }
      if (this.hasAugment(color, 'archmage')) {
        addJumps(KNIGHT_OFFSETS);
      }
      if (this.hasAugment(color, 'grandmaster_aura')) {
        addSlide([[-1, 0], [1, 0], [0, -1], [0, 1]], 2);
      }
      // Ricochet Bishop: bounce 90° off left/right walls (c === 0 or c === 7)
      if (this.hasAugment(color, 'ricochet_bishop')) {
        for (const [initDr, initDc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          let cr = r;
          let cc = c;
          let dr = initDr;
          let dc = initDc;
          let bounced = false;
          for (let step = 1; step <= slideCap; step++) {
            let nr = cr + dr;
            let nc = cc + dc;
            if (nc < 0 || nc > 7) {
              if (bounced) break;
              bounced = true;
              dc = -dc;
              nc = cc + dc;
            }
            if (!inBounds(nr, nc)) break;
            cr = nr;
            cc = nc;
            const target = board[cr][cc];
            if (!target) {
              if (bounced) {
                moves.push({ fromR: r, fromC: c, toR: cr, toC: cc });
              }
            } else {
              if (bounced && target.color !== color && canCaptureTarget(target, cr, cc, true)) {
                moves.push({ fromR: r, fromC: c, toR: cr, toC: cc, capture: target });
              }
              break;
            }
          }
        }
      }
      // Archon Merge onto adjacent friendly Knight
      if (!forAttackCheck && this.hasAugment(color, 'archon_merge')) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc) && board[nr][nc]?.color === color && board[nr][nc]?.type === 'n') {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, mergeToQueen: true });
            }
          }
        }
      }
    } else if (piece.type === 'r') {
      addSlide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      if (this.hasAugment(color, 'omni_rook')) {
        addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      }
      if (this.hasAugment(color, 'agile_rook')) {
        addJumps([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      }
      if (this.hasAugment(color, 'cannon_rook')) {
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          let screenFound = false;
          for (let step = 1; step <= 7; step++) {
            const nr = r + dr * step;
            const nc = c + dc * step;
            if (!inBounds(nr, nc)) break;
            const target = board[nr][nc];
            if (!screenFound) {
              if (target) screenFound = true;
            } else if (target) {
              if (canCaptureTarget(target, nr, nc, false)) {
                moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target });
              }
              break;
            }
          }
        }
      }
    } else if (piece.type === 'q') {
      addSlide([
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ]);
      if (this.hasAugment(color, 'amazon_queen')) {
        addJumps(KNIGHT_OFFSETS);
      }
    } else if (piece.type === 'k') {
      const maxK = this.hasAugment(color, 'royal_step') ? 2 : 1;
      addSlide(
        [
          [-1, 0], [1, 0], [0, -1], [0, 1],
          [-1, -1], [-1, 1], [1, -1], [1, 1]
        ],
        maxK
      );
      if (this.hasAugment(color, 'warlord_king')) {
        addJumps(KNIGHT_OFFSETS);
      }
      if (!forAttackCheck && this.hasAugment(color, 'frog_king')) {
        for (const [dr, dc] of [
          [-1, 0], [1, 0], [0, -1], [0, 1],
          [-1, -1], [-1, 1], [1, -1], [1, 1]
        ]) {
          const mr = r + dr;
          const mc = c + dc;
          const lr = r + dr * 2;
          const lc = c + dc * 2;
          if (inBounds(lr, lc) && board[mr][mc]?.color === color && !board[lr][lc]) {
            moves.push({ fromR: r, fromC: c, toR: lr, toC: lc });
          }
        }
      }
    }

    // Deduplicate moves by destination & special flags
    const seen = new Set();
    return moves.filter((m) => {
      const key = `${m.toR},${m.toC},${m.mergeToQueen ? 1 : 0},${m.extraCapture ? 1 : 0}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  isSquareAttacked(r, c, byColor, board = this.board) {
    for (let rr = 0; rr < 8; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        const p = board[rr][cc];
        if (!p || p.color !== byColor) continue;
        const moves = this.getPseudoMoves(rr, cc, board, true);
        if (moves.some((m) => m.toR === r && m.toC === c)) {
          return true;
        }
      }
    }
    return false;
  }

  isInCheck(color, board = this.board) {
    if (this.augmentState[color].invulnerable) return false;
    const king = this.findKing(color, board);
    if (!king) return false;
    return this.isSquareAttacked(king.r, king.c, oppColor(color), board);
  }

  _simulateMoveOnBoard(board, move) {
    const sim = cloneBoard(board);
    const piece = sim[move.fromR][move.fromC];
    const destTarget = sim[move.toR][move.toC];

    if (move.mergeToQueen) {
      sim[move.fromR][move.fromC] = null;
      sim[move.toR][move.toC] = makePiece('q', piece.color, { moved: true, shield: true });
      return sim;
    }

    // Shield bounce simulation: attacker bounces back to origin, target loses shield
    if (destTarget && destTarget.color !== piece.color && destTarget.shield) {
      sim[move.toR][move.toC] = { ...destTarget, shield: false };
      sim[move.fromR][move.fromC] = { ...piece, moved: true };
      return sim;
    }

    sim[move.fromR][move.fromC] = null;
    if (move.enPassantCapture) {
      sim[move.enPassantCapture.r][move.enPassantCapture.c] = null;
    }
    if (move.extraCapture) {
      sim[move.extraCapture.r][move.extraCapture.c] = null;
    }
    sim[move.toR][move.toC] = { ...piece, moved: true };
    if (move.castle) {
      const rook = sim[move.castle.rookFromR][move.castle.rookFromC];
      sim[move.castle.rookFromR][move.castle.rookFromC] = null;
      sim[move.castle.rookToR][move.castle.rookToC] = { ...rook, moved: true };
    }
    return sim;
  }

  getLegalMoves(r, c) {
    if (this.gameOver || this.pendingAugment || this.pendingPromotion) return [];
    const piece = this.board[r][c];
    if (!piece || piece.color !== this.turn || piece.frozen > 0) return [];

    if (this.bonusMoveMode === 'executioner') {
      if (!this.bonusPiecePos || this.bonusPiecePos.r !== r || this.bonusPiecePos.c !== c) {
        return [];
      }
    } else if (this.bonusMoveMode === 'double_action') {
      if (this.bonusPiecePos && this.bonusPiecePos.r === r && this.bonusPiecePos.c === c) {
        return [];
      }
    }

    let pseudo = this.getPseudoMoves(r, c, this.board, false);

    // Castling (including twin_castling)
    const freeCastle = this.hasAugment(piece.color, 'twin_castling');
    if (piece.type === 'k' && (!piece.moved || freeCastle) && !this.isInCheck(piece.color)) {
      const row = piece.color === 'w' ? 7 : 0;
      const enemy = oppColor(piece.color);
      if (r === row && c === 4) {
        if (
          (this.castling[piece.color].k || freeCastle) &&
          !this.board[row][5] &&
          !this.board[row][6] &&
          this.board[row][7]?.type === 'r' &&
          this.board[row][7]?.color === piece.color &&
          (!this.board[row][7]?.moved || freeCastle) &&
          !this.isSquareAttacked(row, 5, enemy) &&
          !this.isSquareAttacked(row, 6, enemy)
        ) {
          pseudo.push({
            fromR: row,
            fromC: 4,
            toR: row,
            toC: 6,
            castle: { rookFromR: row, rookFromC: 7, rookToR: row, rookToC: 5, side: 'k' }
          });
        }
        if (
          (this.castling[piece.color].q || freeCastle) &&
          !this.board[row][3] &&
          !this.board[row][2] &&
          !this.board[row][1] &&
          this.board[row][0]?.type === 'r' &&
          this.board[row][0]?.color === piece.color &&
          (!this.board[row][0]?.moved || freeCastle) &&
          !this.isSquareAttacked(row, 3, enemy) &&
          !this.isSquareAttacked(row, 2, enemy)
        ) {
          pseudo.push({
            fromR: row,
            fromC: 4,
            toR: row,
            toC: 2,
            castle: { rookFromR: row, rookFromC: 0, rookToR: row, rookToC: 3, side: 'q' }
          });
        }
      }
    }

    // Kings can NEVER move adjacent to the enemy King
    if (piece.type === 'k') {
      const enemyKing = this.findKing(oppColor(piece.color));
      if (enemyKing) {
        pseudo = pseudo.filter(
          (m) => Math.max(Math.abs(m.toR - enemyKing.r), Math.abs(m.toC - enemyKing.c)) > 1
        );
      }
    }

    // Kings are never directly captured
    pseudo = pseudo.filter((m) => m.capture?.type !== 'k');

    if (this.bonusMoveMode === 'executioner') {
      pseudo = pseudo.filter((m) => !m.capture && !m.extraCapture && !m.mergeToQueen);
    }

    return pseudo.filter((m) => {
      const sim = this._simulateMoveOnBoard(this.board, m);
      return !this.isInCheck(piece.color, sim);
    });
  }

  getAllLegalMoves(color) {
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.board[r][c]?.color === color) {
          all.push(...this.getLegalMoves(r, c));
        }
      }
    }
    return all;
  }

  _needsPromotion(piece, toR) {
    if (piece.type !== 'p') return false;
    if (piece.color === 'w') {
      return toR === 0 || (this.hasAugment('w', 'early_promotion') && toR <= 2);
    }
    return toR === 7 || (this.hasAugment('b', 'early_promotion') && toR >= 5);
  }

  applyMove(move, promoChoice = null) {
    const color = this.turn;
    const enemy = oppColor(color);
    const piece = this.board[move.fromR][move.fromC];
    if (!piece) return null;

    const effects = [];
    const capturedList = [];
    let isCapture = false;
    let landR = move.toR;
    let landC = move.toC;

    // 1. Archon Merge
    if (move.mergeToQueen) {
      this.board[move.fromR][move.fromC] = null;
      this.board[move.toR][move.toC] = makePiece('q', color, { moved: true, shield: true });
      effects.push({
        type: 'augment',
        color,
        icon: '⚡',
        text: '집정관 합체! 비숍과 나이트가 보호막 퀸으로 융합되었습니다!'
      });
      return this._finalizeMove(move, piece, false, null, effects, landR, landC);
    }

    const destTarget = this.board[move.toR][move.toC];

    // 2. Shield Bounce or Divine Intervention check
    if (destTarget && destTarget.color === enemy) {
      if (destTarget.shield) {
        destTarget.shield = false;
        piece.moved = true;
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '🛡️',
          text: '보호막이 공격을 튕겨내고 파괴되었습니다!'
        });
        return this._finalizeMove(move, piece, false, null, effects, move.fromR, move.fromC);
      }
      if (
        destTarget.type !== 'p' &&
        destTarget.type !== 'k' &&
        this.hasAugment(enemy, 'divine_intervention') &&
        Math.random() < 0.35 &&
        !this.isInCheck(color)
      ) {
        piece.moved = true;
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '👼',
          text: '천상의 개입! 죽음을 거부하고 공격자를 밀어냈습니다!'
        });
        return this._finalizeMove(move, piece, false, null, effects, move.fromR, move.fromC);
      }
    }

    // 3. Standard Move Execution
    this.board[move.fromR][move.fromC] = null;

    if (move.enPassantCapture) {
      const ep = this.board[move.enPassantCapture.r][move.enPassantCapture.c];
      if (ep) capturedList.push(ep);
      this.board[move.enPassantCapture.r][move.enPassantCapture.c] = null;
      isCapture = true;
    }

    if (move.extraCapture) {
      const ex = this.board[move.extraCapture.r][move.extraCapture.c];
      if (ex) capturedList.push(ex);
      this.board[move.extraCapture.r][move.extraCapture.c] = null;
      isCapture = true;
      effects.push({
        type: 'augment',
        color,
        icon: piece.type === 'p' ? '🔴' : '🚂',
        text: piece.type === 'p' ? '체커 도약 포획!' : '공성 전차 돌파 포획!'
      });
    }

    if (destTarget) {
      capturedList.push(destTarget);
      isCapture = true;
    }

    const movedPiece = {
      ...piece,
      moved: true,
      kills: (piece.kills || 0) + (isCapture ? 1 : 0)
    };
    this.board[landR][landC] = movedPiece;

    if (move.castle) {
      const rook = this.board[move.castle.rookFromR][move.castle.rookFromC];
      this.board[move.castle.rookFromR][move.castle.rookFromC] = null;
      this.board[move.castle.rookToR][move.castle.rookToC] = { ...rook, moved: true };
    }

    // Castling rights
    if (piece.type === 'k') {
      this.castling[color].k = false;
      this.castling[color].q = false;
    } else if (piece.type === 'r') {
      if (move.fromC === 0) this.castling[color].q = false;
      if (move.fromC === 7) this.castling[color].k = false;
    }
    if (destTarget?.type === 'r') {
      if (move.toC === 0) this.castling[enemy].q = false;
      if (move.toC === 7) this.castling[enemy].k = false;
    }

    // En Passant tracking
    if (piece.type === 'p' && move.doublePawnPush) {
      const midR = (move.fromR + move.toR) / 2;
      this.enPassant = { r: midR, c: move.toC, pawnR: move.toR, pawnC: move.toC };
    } else {
      this.enPassant = null;
    }

    // Record captures
    for (const cap of capturedList) {
      this.captured[color].push(cap.type);
    }
    if (capturedList.length > 0) {
      this.augmentState[color].totalKills += capturedList.length;
    }

    // Scout Flare marked bonus
    if (capturedList.some((c) => c.marked)) {
      this.rerolls[color] += 2;
      if (this.board[landR][landC]) this.board[landR][landC].shield = true;
      effects.push({
        type: 'augment',
        color,
        icon: '🎯',
        text: '현상수배 표적 처치! 보호막 획득 & 리롤 +2회!'
      });
    }

    // Bounty Hunter
    if (isCapture && this.hasAugment(color, 'bounty_hunter')) {
      if (this.rerolls[color] < 5) this.rerolls[color]++;
      effects.push({
        type: 'bounty',
        color,
        icon: '💰',
        text: '현상금 사냥꾼! +15초 & 리롤 +1'
      });
    }

    // Lucky Reroll
    if (isCapture && this.hasAugment(color, 'lucky_reroll') && Math.random() < 0.35) {
      this.rerolls[color]++;
      if (this.board[landR][landC]) this.board[landR][landC].shield = true;
      effects.push({
        type: 'augment',
        color,
        icon: '🎲',
        text: '도박사의 주사위 대성공! 리롤 +1 & 보호막!'
      });
    }

    // Bloodlust
    if (isCapture && this.hasAugment(color, 'bloodlust')) {
      const st = this.augmentState[color];
      if (st.doubleActionCooldown > 0) st.doubleActionCooldown--;
      if (st.mirrorCooldown > 0) st.mirrorCooldown--;
      for (const k of Object.keys(st.cooldowns)) {
        if (st.cooldowns[k] > 0) st.cooldowns[k]--;
      }
      effects.push({
        type: 'bounty',
        color,
        icon: '🍷',
        text: '피의 축제! 모든 쿨타임 -1턴 & 시계 +15초'
      });
    }

    // Juggernaut (Rook capture crushes left/right enemy pawns & shields Rook)
    if (isCapture && piece.type === 'r' && this.hasAugment(color, 'juggernaut')) {
      if (this.board[landR][landC]) this.board[landR][landC].shield = true;
      let crushed = 0;
      for (const dc of [-1, 1]) {
        const nc = landC + dc;
        if (inBounds(landR, nc) && this.board[landR][nc]?.color === enemy && this.board[landR][nc]?.type === 'p') {
          this.board[landR][nc] = null;
          this.captured[color].push('p');
          crushed++;
        }
      }
      effects.push({
        type: 'augment',
        color,
        icon: '🦏',
        text: crushed > 0 ? `파괴전차! 보호막 획득 & 측면 폰 ${crushed}기 분쇄!` : '파괴전차! 룩 보호막 획득!'
      });
    }

    // Arcane Bishop
    if (isCapture && piece.type === 'b' && this.hasAugment(color, 'arcane_bishop')) {
      if (this.board[landR][landC]) this.board[landR][landC].shield = true;
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const nr = landR + dr;
        const nc = landC + dc;
        if (inBounds(nr, nc) && this.board[nr][nc]?.color === enemy && this.board[nr][nc]?.type === 'p') {
          this.board[nr][nc] = null;
          this.captured[color].push('p');
          break;
        }
      }
      effects.push({
        type: 'augment',
        color,
        icon: '💫',
        text: '비전 공명! 비숍 보호막 획득 & 비전 연쇄!'
      });
    }

    // Chain Lightning (Rook/Bishop capture freezes 1 adjacent enemy major piece)
    if (isCapture && (piece.type === 'r' || piece.type === 'b') && this.hasAugment(color, 'chain_lightning')) {
      for (let dr = -1; dr <= 1; dr++) {
        let hit = false;
        for (let dc = -1; dc <= 1; dc++) {
          const nr = landR + dr;
          const nc = landC + dc;
          const p = inBounds(nr, nc) ? this.board[nr][nc] : null;
          if (p && p.color === enemy && p.type !== 'k') {
            p.frozen = Math.max(p.frozen, 1);
            effects.push({
              type: 'augment',
              color,
              icon: '🌩️',
              text: '연쇄 번개! 인접 적 기물 감전 빙결!'
            });
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }

    // Glacial Knight (Knight landing freezes orthogonal adjacent enemies)
    if (piece.type === 'n' && this.hasAugment(color, 'glacial_knight')) {
      let froze = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = landR + dr;
        const nc = landC + dc;
        const p = inBounds(nr, nc) ? this.board[nr][nc] : null;
        if (p && p.color === enemy && p.type !== 'k') {
          p.frozen = Math.max(p.frozen, 1);
          froze++;
        }
      }
      if (froze > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '🧊',
          text: `혹한의 착지! 주변 적 ${froze}기 빙결!`
        });
      }
    }

    // Knockback (Dragon's Rage)
    if (isCapture && (piece.type === 'n' || piece.type === 'k') && this.hasAugment(color, 'knockback_king')) {
      let pushed = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = landR + dr;
          const nc = landC + dc;
          const p = inBounds(nr, nc) ? this.board[nr][nc] : null;
          if (p && p.color === enemy && p.type !== 'k') {
            const pr = nr + dr;
            const pc = nc + dc;
            if (!inBounds(pr, pc)) {
              this.captured[color].push(p.type);
              this.board[nr][nc] = null;
              pushed++;
            } else if (!this.board[pr][pc]) {
              this.board[pr][pc] = p;
              this.board[nr][nc] = null;
              pushed++;
            }
          }
        }
      }
      if (pushed > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '💨',
          text: `용의 분노! 주변 적 ${pushed}기를 밀쳐냈습니다!`
        });
      }
    }

    // Shockwave
    if (isCapture && piece.type === 'n' && this.hasAugment(color, 'shockwave')) {
      let shocked = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = landR + dr;
        const nc = landC + dc;
        if (inBounds(nr, nc) && this.board[nr][nc]?.color === enemy && this.board[nr][nc]?.type === 'p') {
          this.board[nr][nc] = null;
          this.captured[color].push('p');
          shocked++;
        }
      }
      if (shocked > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '💥',
          text: `충격파! 주변 적 폰 ${shocked}기 제거`
        });
      }
    }

    // Vampiric Queen
    if (isCapture && piece.type === 'q' && this.hasAugment(color, 'vampiric_queen')) {
      if (this.board[landR][landC]) this.board[landR][landC].shield = true;
      this._spawnNearestEmpty(landR, landC, color, 'p');
      effects.push({
        type: 'augment',
        color,
        icon: '🦇',
        text: '피의 계약! 퀸 보호막 & 박쥐 폰 소환'
      });
    }

    // Necro King (attacker resurrects slain major enemy as shielded skeleton pawn)
    if (
      capturedList.some((c) => c.type !== 'p' && c.type !== 'k') &&
      this.hasAugment(color, 'necro_king') &&
      Math.random() < 0.5
    ) {
      const pos = this._spawnNearestEmpty(landR, landC, color, 'p', { shield: true });
      if (pos) {
        effects.push({
          type: 'augment',
          color,
          icon: '💀',
          text: '사령술의 군주! 처치 위치 옆에 보호막 망령 폰 부활!'
        });
      }
    }

    // Mirror Army
    if (this.hasAugment(color, 'mirror_army') && this.augmentState[color].mirrorCooldown === 0) {
      const majorCap = capturedList.find((c) => c.type !== 'p' && c.type !== 'k');
      if (majorCap) {
        const spawned = this._spawnNearKing(color, majorCap.type, 1);
        if (spawned > 0) {
          this.augmentState[color].mirrorCooldown = 4;
          effects.push({
            type: 'augment',
            color,
            icon: '🪞',
            text: '거울 복제! 빼앗은 기물과 동일한 아군 기물 소환!'
          });
        }
      }
    }

    // Squire Training (Knight/Bishop entering center rows 2..5 leaves escort pawn behind)
    if (
      (piece.type === 'n' || piece.type === 'b') &&
      landR >= 2 &&
      landR <= 5 &&
      this.hasAugment(color, 'squire_training') &&
      this.augmentState[color].squireCooldown === 0 &&
      !this.board[move.fromR][move.fromC]
    ) {
      this.board[move.fromR][move.fromC] = makePiece('p', color, { moved: true });
      this.augmentState[color].squireCooldown = 3;
      effects.push({
        type: 'augment',
        color,
        icon: '🛡️',
        text: '종자 육성! 진출한 자리에 호위 폰 1기를 남겼습니다.'
      });
    }

    // Field Hospital (65% chance slain N/B/R evacuates to home back ranks)
    if (
      destTarget &&
      (destTarget.type === 'n' || destTarget.type === 'b' || destTarget.type === 'r') &&
      this.hasAugment(enemy, 'field_hospital') &&
      Math.random() < 0.65
    ) {
      const homeRows = enemy === 'w' ? [7, 6] : [0, 1];
      const evacPos = this._findRandomEmpty(homeRows, [0, 1, 2, 3, 4, 5, 6, 7]);
      if (evacPos) {
        this.board[evacPos.r][evacPos.c] = makePiece(destTarget.type, enemy, { moved: true, frozen: 1 });
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '⛺',
          text: '야전 병원! 쓰러진 기물이 본진으로 긴급 후송되어 생존했습니다!'
        });
      }
    }

    // Undying Legion (slain major piece reincarnates as shielded pawn near King)
    if (
      destTarget &&
      destTarget.type !== 'p' &&
      destTarget.type !== 'k' &&
      this.hasAugment(enemy, 'undying_legion')
    ) {
      if (this._spawnNearKing(enemy, 'p', 1, { shield: true }) > 0) {
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '⚰️',
          text: '불멸의 군세! 전사한 기물이 보호막 방패병으로 환생했습니다!'
        });
      }
    }

    // Defender on-death augments
    if (destTarget?.type === 'p' && this.hasAugment(enemy, 'hydra_pawn') && this.augmentState[enemy].hydraCount < 4) {
      let heads = 0;
      for (const dc of [-1, 1]) {
        const nc = landC + dc;
        if (inBounds(landR, nc) && !this.board[landR][nc]) {
          this.board[landR][nc] = makePiece('p', enemy, { moved: true });
          heads++;
        }
      }
      if (heads > 0) {
        this.augmentState[enemy].hydraCount++;
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '🐍',
          text: `히드라 군단! 잘린 자리 옆에서 폰 ${heads}기 분열 증식!`
        });
      }
    }

    if (destTarget?.type === 'p' && this.hasAugment(enemy, 'poison_pawn') && piece.type !== 'k' && this.board[landR][landC]) {
      if (piece.type === 'p') {
        this.captured[enemy].push('p');
        this.board[landR][landC] = null;
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '☠️',
          text: '맹독 포자! 폰을 잡은 적 폰이 중독되어 즉사했습니다!'
        });
      } else {
        this.board[landR][landC].frozen = Math.max(this.board[landR][landC].frozen, 2);
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '☠️',
          text: '맹독 포자! 공격한 적 기물이 2턴 동안 마비됩니다!'
        });
      }
    }

    if (destTarget?.type === 'n' && this.hasAugment(enemy, 'trojan_horse') && this.augmentState[enemy].trojanCount < 2) {
      const pos = this._spawnNearestEmpty(landR, landC, enemy, 'b');
      if (pos) {
        this.augmentState[enemy].trojanCount++;
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '🐴',
          text: '트로이 목마! 파괴된 나이트 속에서 아군 비숍 기습 등장!'
        });
      }
    }

    if (
      destTarget &&
      (destTarget.type === 'r' || destTarget.type === 'b') &&
      this.hasAugment(enemy, 'shadow_clone') &&
      this.augmentState[enemy].shadowCloneCount < 2
    ) {
      this.augmentState[enemy].shadowCloneCount++;
      if (this.board[landR][landC] && this.board[landR][landC].type !== 'k') {
        this.board[landR][landC].frozen = Math.max(this.board[landR][landC].frozen, 1);
      }
      this._spawnNearKing(enemy, 'n', 1);
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '👥',
        text: '환영 여단! 공격자를 빙결시키고 복수의 나이트 소환!'
      });
    }

    if (destTarget?.type === 'q' && this.hasAugment(enemy, 'phoenix_queen') && !this.augmentState[enemy].phoenixUsed) {
      this.augmentState[enemy].phoenixUsed = true;
      this._spawnNearKing(enemy, 'b', 1);
      this._spawnNearKing(enemy, 'n', 1);
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '🔥',
        text: '불사조의 여왕! 비숍과 나이트로 분열 부활!'
      });
    }

    if (destTarget?.type === 'r' && this.hasAugment(enemy, 'immortal_rook') && this.augmentState[enemy].immortalRookCount < 2) {
      this.augmentState[enemy].immortalRookCount++;
      this._spawnNearKing(enemy, 'r', 1, { shield: true });
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '🏯',
        text: '불멸의 성채! 룩이 보호막을 두르고 킹 곁으로 귀환!'
      });
    }

    if (
      destTarget &&
      (destTarget.type === 'q' || destTarget.type === 'r') &&
      this.hasAugment(enemy, 'martyr') &&
      piece.type !== 'k' &&
      this.board[landR][landC]
    ) {
      this.captured[enemy].push(piece.type);
      this.board[landR][landC] = null;
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '💣',
        text: '최후의 저항! 공격한 기물도 함께 폭사했습니다!'
      });
    }

    // Midas Touch
    if (capturedList.some((c) => c.type !== 'p') && this.hasAugment(color, 'midas_touch')) {
      this._upgradeMostAdvancedPawn(color, 'n', false) &&
        effects.push({
          type: 'augment',
          color,
          icon: '🪙',
          text: '미다스의 손! 최전방 폰이 나이트로 진화!'
        });
    }

    // Soul Harvest (every 3 kills -> most advanced pawn becomes Queen)
    if (
      isCapture &&
      this.hasAugment(color, 'soul_harvest') &&
      this.augmentState[color].totalKills > 0 &&
      this.augmentState[color].totalKills % 3 === 0
    ) {
      if (this._upgradeMostAdvancedPawn(color, 'q', false)) {
        effects.push({
          type: 'augment',
          color,
          icon: '👻',
          text: '영혼 수확자! 3킬 달성으로 최전방 폰이 퀸으로 각성!'
        });
      }
    }

    // Atomic Knight
    const atomicAttack = isCapture && piece.type === 'n' && this.hasAugment(color, 'atomic_knight');
    const atomicDefend = destTarget?.type === 'n' && this.hasAugment(enemy, 'atomic_knight');
    if (atomicAttack || atomicDefend) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = landR + dr;
          const nc = landC + dc;
          if (inBounds(nr, nc)) {
            const p = this.board[nr][nc];
            if (p && p.type !== 'k') {
              this.captured[oppColor(p.color)].push(p.type);
              this.board[nr][nc] = null;
            }
          }
        }
      }
      effects.push({
        type: 'augment',
        color: atomicAttack ? color : enemy,
        icon: '☢️',
        text: '원자 기병 핵폭발! 주변 8칸 기물 증발!'
      });
    }

    // Veteran Pawn (2 kills -> Knight) & King Slayer (slaying Q/R evolves killer)
    const surv = this.board[landR][landC];
    if (surv && surv.color === color) {
      if (
        isCapture &&
        (destTarget?.type === 'q' || destTarget?.type === 'r') &&
        this.hasAugment(color, 'king_slayer') &&
        (surv.type === 'p' || surv.type === 'n' || surv.type === 'b')
      ) {
        surv.type = surv.type === 'p' ? 'r' : 'q';
        surv.shield = true;
        effects.push({
          type: 'augment',
          color,
          icon: '🗡️',
          text: '거인 학살자! 대물을 처치하고 상위 기물로 즉시 진화!'
        });
      } else if (surv.type === 'p' && surv.kills >= 2 && this.hasAugment(color, 'veteran_pawn')) {
        surv.type = 'n';
        effects.push({
          type: 'augment',
          color,
          icon: '🎖️',
          text: '백전노장! 2킬을 달성한 폰이 나이트로 진화!'
        });
      }
    }

    // Hit & Run (Knight capturing enemy pawn bounces back to origin if safe)
    if (
      this.board[landR][landC]?.color === color &&
      piece.type === 'n' &&
      destTarget?.type === 'p' &&
      this.hasAugment(color, 'hit_and_run') &&
      !this.board[move.fromR][move.fromC]
    ) {
      const sim = cloneBoard(this.board);
      sim[move.fromR][move.fromC] = sim[landR][landC];
      sim[landR][landC] = null;
      if (!this.isInCheck(color, sim)) {
        this.board = sim;
        landR = move.fromR;
        landC = move.fromC;
        effects.push({
          type: 'augment',
          color,
          icon: '🪝',
          text: '치고 빠지기! 적 폰 암살 후 원래 위치로 복귀!'
        });
      }
    }

    // Magnetic Rook (pulls friendly pawns 2 squares away 1 step closer)
    if (this.board[landR][landC]?.type === 'r' && this.hasAugment(color, 'magnetic_rook')) {
      let pulled = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const mr = landR + dr;
        const mc = landC + dc;
        const fr = landR + dr * 2;
        const fc = landC + dc * 2;
        if (inBounds(fr, fc) && !this.board[mr][mc] && this.board[fr][fc]?.color === color && this.board[fr][fc]?.type === 'p') {
          const sim = cloneBoard(this.board);
          sim[mr][mc] = { ...sim[fr][fc], moved: true };
          sim[fr][fc] = null;
          if (!this.isInCheck(color, sim)) {
            this.board = sim;
            pulled++;
          }
        }
      }
      if (pulled > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '🧲',
          text: `자력 견인! 아군 폰 ${pulled}기를 끌어당겼습니다.`
        });
      }
    }

    // Pincer Attack (Custodian sandwich crush)
    if (this.board[landR][landC]?.color === color && this.hasAugment(color, 'pincer_attack')) {
      let crushed = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const er = landR + dr;
        const ec = landC + dc;
        const ar = landR + dr * 2;
        const ac = landC + dc * 2;
        if (inBounds(ar, ac)) {
          const mid = this.board[er][ec];
          const far = this.board[ar][ac];
          if (
            mid &&
            mid.color === enemy &&
            mid.type !== 'k' &&
            mid.type !== 'q' &&
            !mid.shield &&
            far &&
            far.color === color
          ) {
            this.captured[color].push(mid.type);
            this.board[er][ec] = null;
            crushed++;
          }
        }
      }
      if (crushed > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '🦀',
          text: `협공 압살! 양면에서 포위한 적 ${crushed}기 격파!`
        });
      }
    }

    // Trap & Portal resolution at landing square
    const landedPiece = this.board[landR][landC];
    if (landedPiece) {
      const trapIdx = this.traps.findIndex((t) => t.r === landR && t.c === landC);
      if (trapIdx !== -1) {
        const trap = this.traps[trapIdx];
        if (trap.type === 'frost' && trap.owner !== landedPiece.color) {
          this.traps.splice(trapIdx, 1);
          if (landedPiece.type !== 'k') {
            landedPiece.frozen = Math.max(landedPiece.frozen, 1);
            effects.push({
              type: 'augment',
              color: trap.owner,
              icon: '❄️',
              text: '서리 덫 발동! 기물이 얼어붙었습니다!'
            });
          }
        } else if (trap.type === 'mine' && trap.owner !== landedPiece.color) {
          this.traps.splice(trapIdx, 1);
          if (landedPiece.type !== 'k') {
            if (landedPiece.shield) {
              landedPiece.shield = false;
              effects.push({
                type: 'augment',
                color: landedPiece.color,
                icon: '🛡️',
                text: '지뢰 폭발을 보호막으로 막아냈습니다!'
              });
            } else {
              this.captured[trap.owner].push(landedPiece.type);
              this.board[landR][landC] = null;
              effects.push({
                type: 'augment',
                color: trap.owner,
                icon: '💣',
                text: '마법공학 지뢰 폭발! 밟은 기물이 산산조각났습니다!'
              });
            }
          }
        } else if (trap.type === 'blackhole' && landedPiece.type !== 'k') {
          this.captured[oppColor(landedPiece.color)].push(landedPiece.type);
          this.board[landR][landC] = null;
          effects.push({
            type: 'augment',
            color: trap.owner,
            icon: '🕳️',
            text: '블랙홀 중심에 빨려 들어가 소멸했습니다!'
          });
        }
      }

      // Portal teleport
      if (this.board[landR][landC]) {
        const exit = this.getOtherPortal(landR, landC);
        if (exit && !this.board[exit.r][exit.c]) {
          const pNow = this.board[landR][landC];
          const enemyK = this.findKing(enemy);
          const kingTooClose =
            pNow.type === 'k' &&
            enemyK &&
            Math.max(Math.abs(exit.r - enemyK.r), Math.abs(exit.c - enemyK.c)) <= 1;
          if (!kingTooClose) {
            const sim = cloneBoard(this.board);
            sim[exit.r][exit.c] = pNow;
            sim[landR][landC] = null;
            if (!this.isInCheck(color, sim)) {
              this.board = sim;
              landR = exit.r;
              landC = exit.c;
              effects.push({
                type: 'augment',
                color,
                icon: '🌀',
                text: `웜홀 통과! ${FILES[landC]}${8 - landR}로 순간이동!`
              });
            }
          }
        }
      }
    }

    // Promotion check
    const pieceNow = this.board[landR][landC];
    if (pieceNow && this._needsPromotion(pieceNow, landR)) {
      if (!promoChoice) {
        this.pendingPromotion = {
          r: landR,
          c: landC,
          color,
          move,
          isCapture,
          effects
        };
        return { needsPromotion: true, effects };
      }
      this.board[landR][landC] = makePiece(promoChoice, color, {
        moved: true,
        shield: this.hasAugment(color, 'promotion_master')
      });
    }

    return this._finalizeMove(move, piece, isCapture, promoChoice, effects, landR, landC);
  }

  _upgradeMostAdvancedPawn(color, newType, withShield = false) {
    const scanRows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
    for (const rr of scanRows) {
      for (let cc = 0; cc < 8; cc++) {
        const fp = this.board[rr][cc];
        if (fp && fp.color === color && fp.type === 'p') {
          this.board[rr][cc] = makePiece(newType, color, { moved: true, shield: withShield });
          return true;
        }
      }
    }
    return false;
  }

  completePromotion(promoType) {
    if (!this.pendingPromotion) return null;
    const { r, c, color, move, isCapture, effects } = this.pendingPromotion;
    const grantShield = this.hasAugment(color, 'promotion_master');
    this.board[r][c] = makePiece(promoType, color, { moved: true, shield: grantShield });
    this.pendingPromotion = null;
    if (grantShield) {
      this._spawnNearKing(color, 'n', 1);
      effects.push({
        type: 'augment',
        color,
        icon: '🌟',
        text: '영웅의 탄생! 승급 기물 보호막 & 호위 나이트 소환!'
      });
    }
    return this._finalizeMove(move, { type: 'p', color }, isCapture, promoType, effects, r, c);
  }

  _buildSan(move, piece, isCapture, promoChoice, isCheck, isMate) {
    if (move.castle) {
      return move.castle.side === 'k' ? 'O-O' : 'O-O-O';
    }
    if (move.mergeToQueen) {
      return `⚡Q${FILES[move.toC]}${8 - move.toR}`;
    }
    const pNames = { p: '', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' };
    const fromFile = FILES[move.fromC];
    const toSq = `${FILES[move.toC]}${8 - move.toR}`;
    let san = pNames[piece.type];
    if (piece.type === 'p' && isCapture) san += fromFile;
    if (isCapture) san += 'x';
    san += toSq;
    if (promoChoice) san += `=${promoChoice.toUpperCase()}`;
    if (isMate) san += '#';
    else if (isCheck) san += '+';
    return san;
  }

  _finalizeMove(move, origPiece, isCapture, promoChoice, effects, landR = move.toR, landC = move.toC) {
    const color = this.turn;
    const enemy = oppColor(color);
    const st = this.augmentState[color];

    if (!this.findKing(enemy)) {
      this.bonusMoveMode = null;
      this.bonusPiecePos = null;
      this.plyCount++;
      this.turnCounts[color]++;
      this.gameOver = { winner: color, reason: '체크메이트' };
      const san = this._buildSan(move, origPiece, isCapture, promoChoice, false, true);
      this.history.push({
        san,
        color,
        from: { r: move.fromR, c: move.fromC },
        to: { r: landR, c: landC },
        isCapture,
        castle: !!move.castle,
        promo: !!promoChoice,
        inCheck: true,
        isMate: true,
        effectLog: effects.map((e) => `${e.icon} ${e.text}`)
      });
      return {
        needsPromotion: false,
        san,
        from: { r: move.fromR, c: move.fromC },
        to: { r: landR, c: landC },
        isCapture,
        castle: !!move.castle,
        promo: !!promoChoice,
        inCheck: true,
        isMate: true,
        continueTurn: false,
        effects
      };
    }

    let continueTurn = false;
    if (!this.bonusMoveMode) {
      if (
        isCapture &&
        this.hasAugment(color, 'executioner') &&
        this.board[landR][landC]?.color === color &&
        Math.random() < 0.5
      ) {
        this.bonusMoveMode = 'executioner';
        this.bonusPiecePos = { r: landR, c: landC };
        if (this.getLegalMoves(landR, landC).length > 0) {
          continueTurn = true;
          effects.push({
            type: 'augment',
            color,
            icon: '🩸',
            text: '처형자 발동! 방금 움직인 기물로 1회 추가 이동 가능'
          });
        } else {
          this.bonusMoveMode = null;
          this.bonusPiecePos = null;
        }
      } else if (this.hasAugment(color, 'double_action') && st.doubleActionCooldown === 0) {
        st.doubleActionCooldown = 4;
        this.bonusMoveMode = 'double_action';
        this.bonusPiecePos = { r: landR, c: landC };
        if (this.getAllLegalMoves(color).length > 0) {
          continueTurn = true;
          effects.push({
            type: 'augment',
            color,
            icon: '⚔️',
            text: '더블 액션! 다른 기물 1개를 추가로 이동하세요'
          });
        } else {
          this.bonusMoveMode = null;
          this.bonusPiecePos = null;
        }
      }
    } else {
      this.bonusMoveMode = null;
      this.bonusPiecePos = null;
    }

    if (!continueTurn) {
      this.plyCount++;
      this.turnCounts[color]++;
      st.invulnerable = false;
      st.usedThisTurn = {};

      const cdStep = this.hasAugment(color, 'time_lord') ? 2 : 1;
      st.doubleActionCooldown = Math.max(0, st.doubleActionCooldown - cdStep);
      st.mirrorCooldown = Math.max(0, st.mirrorCooldown - cdStep);
      st.squireCooldown = Math.max(0, st.squireCooldown - cdStep);
      for (const k of Object.keys(st.cooldowns)) {
        st.cooldowns[k] = Math.max(0, st.cooldowns[k] - cdStep);
      }

      // Thaw friendly frozen pieces at end of own turn
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.frozen > 0) {
            p.frozen--;
          }
        }
      }

      // Periodic end-of-turn effects
      const tc = this.turnCounts[color];
      if (this.hasAugment(color, 'scout_flare') && tc % 3 === 0) {
        this._markRandomEnemy(color);
      }

      if (this.hasAugment(color, 'conscription') && tc % 5 === 0) {
        if (this._spawnNearKing(color, 'p', 1) > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '📯',
            text: `${color === 'w' ? '백' : '흑'} 징집령! 본진에 지원병 폰 합류!`
          });
        }
      }

      if (this.hasAugment(color, 'cavalry_reinforce') && tc % 5 === 0) {
        if (this._spawnNearKing(color, 'n', 1) > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '🐎',
            text: `${color === 'w' ? '백' : '흑'} 기병대 증원! 나이트 1기가 전장에 합류!`
          });
        }
      }

      if (this.hasAugment(color, 'legion_gate') && tc % 3 === 0) {
        const cycle = ['p', 'n', 'b', 'r'];
        const names = { p: '폰', n: '나이트', b: '비숍', r: '룩' };
        const unit = cycle[st.legionStep % cycle.length];
        st.legionStep++;
        if (this._spawnNearKing(color, unit, 1) > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '⛩️',
            text: `차원 군단문 개방! 지원군 [${names[unit]}] 1기 소환!`
          });
        }
      }

      if (this.hasAugment(color, 'clone_army') && tc % 4 === 0) {
        let best = null;
        let bestDist = Infinity;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = this.board[r][c];
            if (p && p.color === color && p.type !== 'k') {
              const d = Math.abs(r - 3.5) + Math.abs(c - 3.5);
              if (d < bestDist) {
                bestDist = d;
                best = { r, c };
              }
            }
          }
        }
        if (best && this._spawnNearestEmpty(best.r, best.c, color, 'p', { shield: true })) {
          this._freezeRandomEnemies(color, 1);
          effects.push({
            type: 'augment',
            color,
            icon: '🧬',
            text: '균열 증식! 중앙 기물 옆 보호막 폰 생성 & 적 빙결!'
          });
        }
      }

      if (this.hasAugment(color, 'ice_age') && tc % 5 === 0) {
        const fz = this._freezeRandomEnemies(color, 2);
        if (fz > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '🌨️',
            text: `절대영도 한파! 적 기물 ${fz}기 빙결!`
          });
        }
      }

      if (this.hasAugment(color, 'doomsday_clock') && tc % 4 === 0) {
        let highest = null;
        let highestVal = -1;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = this.board[r][c];
            if (p && p.color === enemy && p.type !== 'k' && p.type !== 'p') {
              if (PIECE_VALUES[p.type] > highestVal) {
                highestVal = PIECE_VALUES[p.type];
                highest = p;
              }
            }
          }
        }
        if (highest) {
          if (highest.shield) {
            highest.shield = false;
          } else {
            const demoteMap = { q: 'r', r: 'b', b: 'n', n: 'p' };
            highest.type = demoteMap[highest.type] || 'p';
          }
          effects.push({
            type: 'augment',
            color,
            icon: '🕰️',
            text: '운명의 심판! 적 최고가치 기물에 벼락이 떨어져 약화되었습니다!'
          });
        }
      }

      // Black Hole gravity pull
      const bh = this.traps.find((t) => t.type === 'blackhole' && t.owner === color);
      if (bh) {
        let pulled = 0;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            if (dr === 0 && dc === 0) continue;
            const er = bh.r + dr;
            const ec = bh.c + dc;
            const p = inBounds(er, ec) ? this.board[er][ec] : null;
            if (p && p.color === enemy && p.type !== 'k') {
              const stepR = er - Math.sign(dr);
              const stepC = ec - Math.sign(dc);
              if (stepR === bh.r && stepC === bh.c) {
                this.captured[color].push(p.type);
                this.board[er][ec] = null;
                pulled++;
              } else if (!this.board[stepR][stepC]) {
                this.board[stepR][stepC] = p;
                this.board[er][ec] = null;
                pulled++;
              }
            }
          }
        }
        if (pulled > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '🕳️',
            text: `사건의 지평선! 블랙홀이 주변 적 ${pulled}기를 끌어당겼습니다!`
          });
        }
      }

      if (this.isInCheck(color)) {
        this.gameOver = { winner: enemy, reason: '체크메이트' };
      }

      this.turn = enemy;
    }

    const targetColor = this.turn;
    const inCheck = this.isInCheck(targetColor);
    const legalNext = this.getAllLegalMoves(targetColor);
    let isMate = false;

    if (!this.gameOver && legalNext.length === 0) {
      if (inCheck) {
        if (this.hasAugment(targetColor, 'zhonya') && !this.augmentState[targetColor].zhonyaUsed) {
          this.augmentState[targetColor].zhonyaUsed = true;
          this.augmentState[targetColor].invulnerable = true;
          effects.push({
            type: 'augment',
            color: targetColor,
            icon: '⏳',
            text: `${targetColor === 'w' ? '백' : '흑'} 존야의 모래시계 발동! 체크메이트 무효화 & 무적!`
          });
        } else {
          isMate = true;
          this.gameOver = { winner: oppColor(targetColor), reason: '체크메이트' };
        }
      } else {
        this.gameOver = { winner: 'draw', reason: '스테일메이트 (무승부)' };
      }
    } else if (this.gameOver?.reason === '체크메이트') {
      isMate = true;
    }

    if (!this.gameOver && this.isInsufficientMaterial()) {
      this.gameOver = { winner: 'draw', reason: '기물 부족 무승부 (킹 대 킹)' };
    }

    const san = this._buildSan(move, origPiece, isCapture, promoChoice, inCheck, isMate);
    this.history.push({
      san,
      color,
      from: { r: move.fromR, c: move.fromC },
      to: { r: landR, c: landC },
      isCapture,
      castle: !!move.castle,
      promo: !!promoChoice,
      inCheck,
      isMate,
      effectLog: effects.map((e) => `${e.icon} ${e.text}`)
    });

    if (!continueTurn && !this.gameOver) {
      const tc = this.turnCounts[this.turn];
      if (tc > 0 && tc % AUGMENT_INTERVAL === 0 && this.augments[this.turn].length < MAX_AUGMENTS) {
        this.triggerAugmentDraft(this.turn);
      }
    }

    return {
      needsPromotion: false,
      san,
      from: { r: move.fromR, c: move.fromC },
      to: { r: landR, c: landC },
      isCapture,
      castle: !!move.castle,
      promo: !!promoChoice,
      inCheck,
      isMate,
      continueTurn,
      effects
    };
  }

  // =========================================================================
  // UNIFIED ACTIVE SKILL SYSTEM (11 Creative Active Skills)
  // =========================================================================
  getActiveSkills(color) {
    const list = [];
    const st = this.augmentState[color];
    for (const id of this.augments[color]) {
      const aug = getAugmentById(id);
      if (!aug?.active) continue;
      const cd = st.cooldowns[id] || 0;
      const ready =
        !this.gameOver &&
        !this.pendingAugment &&
        !this.pendingPromotion &&
        this.turn === color &&
        !this.bonusMoveMode &&
        cd === 0 &&
        !st.usedThisTurn[id];
      list.push({ aug, cd, ready });
    }
    return list;
  }

  canUseSkill(color, skillId) {
    const found = this.getActiveSkills(color).find((s) => s.aug.id === skillId);
    return !!found?.ready;
  }

  getSkillValidTargets(skillId, sourcePos = null) {
    const color = this.turn;
    const enemy = oppColor(color);
    const targets = [];

    if (!sourcePos) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (skillId === 'flash' && p && p.color === color && p.frozen === 0) {
            targets.push({ r, c });
          } else if (skillId === 'teleport_swap' && p && p.color === color && (p.type === 'r' || p.type === 'n')) {
            targets.push({ r, c });
          } else if (skillId === 'pawn_swap' && p && p.color === color && p.type === 'p') {
            targets.push({ r, c });
          } else if ((skillId === 'rocket_grab' || skillId === 'laser_beam') && p && p.color === color && (p.type === 'r' || p.type === 'q')) {
            targets.push({ r, c });
          } else if (skillId === 'mirage_decoy' && p && p.color === color && (p.type === 'q' || p.type === 'n')) {
            targets.push({ r, c });
          } else if (skillId === 'skyfall' && p && p.color === color && p.type === 'n' && p.frozen === 0) {
            targets.push({ r, c });
          } else if (skillId === 'mind_control' && p && p.color === enemy && (p.type === 'p' || p.type === 'n' || p.type === 'b')) {
            const inMyHalf = color === 'w' ? r >= 4 : r <= 3;
            if (inMyHalf) targets.push({ r, c });
          } else if (skillId === 'royal_barracks' && p && p.color === color && p.type === 'r') {
            targets.push({ r, c });
          }
        }
      }
    } else {
      const { r, c } = sourcePos;
      if (skillId === 'flash' || skillId === 'mirage_decoy') {
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && !this.board[nr][nc]) {
            targets.push({ r: nr, c: nc });
          }
        }
      } else if (skillId === 'skyfall') {
        const enemyKing = this.findKing(enemy);
        for (let rr = 0; rr < 8; rr++) {
          for (let cc = 0; cc < 8; cc++) {
            if (!this.board[rr][cc]) {
              const nearEK =
                enemyKing && Math.max(Math.abs(rr - enemyKing.r), Math.abs(cc - enemyKing.c)) <= 1;
              if (!nearEK) targets.push({ r: rr, c: cc });
            }
          }
        }
      }
    }
    return targets;
  }

  executeActiveSkill(skillId, sourcePos = null, destPos = null) {
    const color = this.turn;
    const enemy = oppColor(color);
    if (!this.canUseSkill(color, skillId)) return { ok: false, msg: '스킬을 사용할 수 없습니다.' };
    const aug = getAugmentById(skillId);
    const st = this.augmentState[color];

    const commitCooldown = () => {
      st.cooldowns[skillId] = aug.cooldown;
      st.usedThisTurn[skillId] = true;
      if (this.isInsufficientMaterial()) {
        this.gameOver = { winner: 'draw', reason: '기물 부족 무승부 (킹 대 킹)' };
      }
    };

    if (skillId === 'holy_nova') {
      const king = this.findKing(color);
      if (!king) return { ok: false };
      let removed = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = king.r + dr;
          const nc = king.c + dc;
          const p = inBounds(nr, nc) ? this.board[nr][nc] : null;
          if (p && p.color === enemy && p.type !== 'k') {
            this.captured[color].push(p.type);
            this.board[nr][nc] = null;
            removed++;
          }
        }
      }
      if (removed === 0) return { ok: false, msg: '킹 주변 8칸에 제거할 적 기물이 없습니다.' };
      commitCooldown();
      return { ok: true, msg: `☀️ 신성 폭발! 킹 주변 적 ${removed}기 정화!` };
    }

    if (skillId === 'royal_decree') {
      const sh = this._grantRandomShields(color, 2);
      const fz = this._freezeRandomEnemies(color, 2);
      commitCooldown();
      return { ok: true, msg: `📜 황제의 칙령! 아군 보호막 ${sh}개 & 적 ${fz}기 빙결!` };
    }

    if (skillId === 'resurrection_altar') {
      const fallen = this.captured[enemy];
      let reviveType = 'n';
      if (fallen.length > 0) {
        let bestIdx = 0;
        let bestVal = -1;
        for (let i = 0; i < fallen.length; i++) {
          const v = PIECE_VALUES[fallen[i]] || 0;
          if (v > bestVal) {
            bestVal = v;
            bestIdx = i;
          }
        }
        reviveType = fallen.splice(bestIdx, 1)[0];
      }
      const sp = this._spawnNearKing(color, reviveType, 1, { shield: true });
      if (sp === 0) return { ok: false, msg: '부활시킬 빈 공간이 없습니다.' };
      const names = { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸' };
      commitCooldown();
      return { ok: true, msg: `🕊️ 부활의 제단! 전사한 [${names[reviveType]}]이(가) 보호막을 두르고 부활!` };
    }

    if (skillId === 'royal_barracks') {
      if (!sourcePos) return { ok: false };
      const rook = this.board[sourcePos.r][sourcePos.c];
      if (!rook || rook.color !== color || rook.type !== 'r') return { ok: false };
      const unitType = st.barracksToggle ? 'b' : 'n';
      const pos = this._spawnNearestEmpty(sourcePos.r, sourcePos.c, color, unitType);
      if (!pos) return { ok: false, msg: '선택한 룩 주변에 배치할 빈 칸이 없습니다.' };
      st.barracksToggle = !st.barracksToggle;
      commitCooldown();
      return {
        ok: true,
        msg: `🏰 왕립 병영! 룩 곁에 [${unitType === 'n' ? '나이트' : '비숍'}] 1기를 생산 배치했습니다!`
      };
    }

    if (skillId === 'chronobreak') {
      let target = null;
      let bestVal = -1;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type !== 'k') {
            if (PIECE_VALUES[p.type] > bestVal) {
              bestVal = PIECE_VALUES[p.type];
              target = { r, c, p };
            }
          }
        }
      }
      if (!target) return { ok: false, msg: '귀환시킬 기물이 없습니다.' };
      const homeRow = color === 'w' ? 7 : 0;
      let safeCol = -1;
      for (const cc of [3, 2, 5, 1, 6, 0, 7, 4]) {
        if (!this.board[homeRow][cc]) {
          safeCol = cc;
          break;
        }
      }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = target.r + dr;
          const nc = target.c + dc;
          const ep = inBounds(nr, nc) ? this.board[nr][nc] : null;
          if (ep && ep.color === enemy && ep.type !== 'k') ep.frozen = Math.max(ep.frozen, 1);
        }
      }
      target.p.shield = true;
      if (safeCol !== -1) {
        const sim = cloneBoard(this.board);
        sim[homeRow][safeCol] = target.p;
        sim[target.r][target.c] = null;
        if (!this.isInCheck(color, sim)) {
          this.board = sim;
        }
      }
      commitCooldown();
      return { ok: true, msg: '⏪ 시간 역행! 보호막 획득 및 본진 귀환 & 주변 적 빙결!' };
    }

    if (skillId === 'teleport_swap' || skillId === 'pawn_swap') {
      if (!sourcePos) return { ok: false };
      const king = this.findKing(color);
      const target = this.board[sourcePos.r][sourcePos.c];
      const validType =
        skillId === 'pawn_swap' ? target?.type === 'p' : target?.type === 'r' || target?.type === 'n';
      if (!king || !target || target.color !== color || !validType) return { ok: false };
      const enemyKing = this.findKing(enemy);
      if (
        enemyKing &&
        Math.max(Math.abs(sourcePos.r - enemyKing.r), Math.abs(sourcePos.c - enemyKing.c)) <= 1
      ) {
        return { ok: false, msg: '상대 킹 바로 옆으로는 이동할 수 없습니다.' };
      }
      const sim = cloneBoard(this.board);
      const kp = sim[king.r][king.c];
      sim[king.r][king.c] = { ...target, moved: true };
      sim[sourcePos.r][sourcePos.c] = { ...kp, moved: true };
      if (this.isInCheck(color, sim)) return { ok: false, msg: '킹이 체크에 노출되어 바꿀 수 없습니다.' };
      this.board = sim;
      commitCooldown();
      return { ok: true, msg: `${aug.icon} ${aug.name} 완료! 자리를 맞바꿨습니다.` };
    }

    if (skillId === 'rocket_grab') {
      if (!sourcePos) return { ok: false };
      const grabber = this.board[sourcePos.r][sourcePos.c];
      if (!grabber || grabber.color !== color || (grabber.type !== 'r' && grabber.type !== 'q')) {
        return { ok: false };
      }
      let pulled = false;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const frontR = sourcePos.r + dr;
        const frontC = sourcePos.c + dc;
        if (!inBounds(frontR, frontC) || this.board[frontR][frontC]) continue;
        for (let step = 2; step <= 7; step++) {
          const nr = sourcePos.r + dr * step;
          const nc = sourcePos.c + dc * step;
          if (!inBounds(nr, nc)) break;
          const tp = this.board[nr][nc];
          if (tp) {
            if (tp.color === enemy && tp.type !== 'k') {
              const sim = cloneBoard(this.board);
              sim[frontR][frontC] = { ...tp, frozen: Math.max(tp.frozen, 1) };
              sim[nr][nc] = null;
              if (!this.isInCheck(color, sim)) {
                this.board = sim;
                pulled = true;
              }
            }
            break;
          }
        }
        if (pulled) break;
      }
      if (!pulled) return { ok: false, msg: '직선 방향에 끌어올 수 있는 적 기물이 없습니다.' };
      commitCooldown();
      return { ok: true, msg: '🦾 마법공학 그랩 적중! 적 기물을 코앞으로 끌어왔습니다!' };
    }

    if (skillId === 'laser_beam') {
      if (!sourcePos) return { ok: false };
      const shooter = this.board[sourcePos.r][sourcePos.c];
      if (!shooter || shooter.color !== color || (shooter.type !== 'r' && shooter.type !== 'q')) {
        return { ok: false };
      }
      let hits = 0;
      const col = sourcePos.c;
      for (let rr = 0; rr < 8; rr++) {
        const p = this.board[rr][col];
        if (p && p.color === enemy && p.type !== 'k') {
          if (p.type === 'p' && !p.shield) {
            this.captured[color].push('p');
            this.board[rr][col] = null;
          } else {
            p.shield = false;
            p.frozen = Math.max(p.frozen, 1);
          }
          hits++;
        }
      }
      if (hits === 0) return { ok: false, msg: '해당 세로줄에 타격할 적 기물이 없습니다.' };
      commitCooldown();
      return { ok: true, msg: `⚡ 마법공학 레이저 발사! ${FILES[col]}열 적 ${hits}기 타격!` };
    }

    if (skillId === 'mind_control') {
      if (!sourcePos) return { ok: false };
      const tp = this.board[sourcePos.r][sourcePos.c];
      const inMyHalf = color === 'w' ? sourcePos.r >= 4 : sourcePos.r <= 3;
      if (!tp || tp.color !== enemy || !inMyHalf || (tp.type !== 'p' && tp.type !== 'n' && tp.type !== 'b')) {
        return { ok: false, msg: '아군 진영 안의 적 폰·나이트·비숍만 전향시킬 수 있습니다.' };
      }
      this.board[sourcePos.r][sourcePos.c] = makePiece(tp.type, color, { moved: true });
      commitCooldown();
      return { ok: true, msg: '🧠 정신 지배 성공! 적 기물이 아군으로 전향했습니다!' };
    }

    if (skillId === 'flash' || skillId === 'mirage_decoy' || skillId === 'skyfall') {
      if (!sourcePos || !destPos) return { ok: false };
      const p = this.board[sourcePos.r][sourcePos.c];
      if (!p || p.color !== color || this.board[destPos.r][destPos.c]) return { ok: false };

      if (skillId === 'flash' || skillId === 'mirage_decoy') {
        if (Math.abs(sourcePos.r - destPos.r) + Math.abs(sourcePos.c - destPos.c) !== 1) {
          return { ok: false };
        }
      }
      if (p.type === 'k' || skillId === 'skyfall') {
        const enemyKing = this.findKing(enemy);
        if (
          enemyKing &&
          Math.max(Math.abs(destPos.r - enemyKing.r), Math.abs(destPos.c - enemyKing.c)) <= 1
        ) {
          return { ok: false, msg: '상대 킹 인접 칸으로는 이동할 수 없습니다.' };
        }
      }

      const sim = cloneBoard(this.board);
      sim[destPos.r][destPos.c] = { ...p, moved: true };
      sim[sourcePos.r][sourcePos.c] =
        skillId === 'mirage_decoy' ? makePiece('p', color, { moved: true }) : null;
      if (this.isInCheck(color, sim)) {
        return { ok: false, msg: '내 킹이 체크에 노출됩니다.' };
      }
      this.board = sim;

      if (skillId === 'skyfall') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = destPos.r + dr;
            const nc = destPos.c + dc;
            const ep = inBounds(nr, nc) ? this.board[nr][nc] : null;
            if (ep && ep.color === enemy && ep.type !== 'k') {
              ep.frozen = Math.max(ep.frozen, 1);
            }
          }
        }
      }

      commitCooldown();
      return {
        ok: true,
        msg:
          skillId === 'skyfall'
            ? '☄️ 대강하! 나이트 낙하 충격으로 주변 적들이 얼어붙었습니다!'
            : skillId === 'mirage_decoy'
            ? '🎭 환영 분신! 미끼 폰을 남기고 은신 이동했습니다!'
            : '✨ 점멸 발동! 이제 정상 턴을 진행하세요.'
      };
    }

    return { ok: false };
  }

  isInsufficientMaterial() {
    const pieces = { w: [], b: [] };
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p || p.type === 'k') continue;
        pieces[p.color].push(p.type);
      }
    }
    const total = pieces.w.length + pieces.b.length;
    if (total === 0) return true;
    if (total === 1) {
      const only = pieces.w[0] || pieces.b[0];
      return only === 'n' || only === 'b';
    }
    return false;
  }

  getMaterialAdvantage() {
    let w = 0;
    let b = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        if (p.color === 'w') w += PIECE_VALUES[p.type];
        else b += PIECE_VALUES[p.type];
      }
    }
    return { w: w - b, b: b - w };
  }

  // Chess.com-style Evaluation score (positive = White advantage, negative = Black advantage)
  getEvaluation() {
    if (this.gameOver) {
      if (this.gameOver.winner === 'w') return { score: 99, label: '1-0', whitePct: 100 };
      if (this.gameOver.winner === 'b') return { score: -99, label: '0-1', whitePct: 0 };
      return { score: 0, label: '½-½', whitePct: 50 };
    }

    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        const sign = p.color === 'w' ? 1 : -1;
        let val = PIECE_VALUES[p.type];
        if (p.shield) val += 0.7;
        if (p.frozen > 0) val -= 0.4;
        // Center & advancement bonus
        const centerBonus = (3.5 - Math.abs(c - 3.5)) * 0.06;
        const advBonus = p.type === 'p' ? (p.color === 'w' ? (6 - r) * 0.08 : (r - 1) * 0.08) : 0;
        score += sign * (val + centerBonus + advBonus);
      }
    }

    const tierWeights = { silver: 0.6, gold: 1.1, prism: 1.8 };
    for (const id of this.augments.w) {
      const a = getAugmentById(id);
      if (a) score += tierWeights[a.tier] || 0.5;
    }
    for (const id of this.augments.b) {
      const a = getAugmentById(id);
      if (a) score -= tierWeights[a.tier] || 0.5;
    }

    if (this.isInCheck('b')) score += 0.8;
    if (this.isInCheck('w')) score -= 0.8;

    // Sigmoid mapping to 5%..95% bar height
    const clamped = Math.max(-18, Math.min(18, score));
    const whitePct = Math.round(50 + 45 * Math.tanh(clamped / 6.5));
    const absStr = Math.abs(score).toFixed(1);
    const label = score >= 0 ? `+${absStr}` : `-${absStr}`;
    return { score, label, whitePct };
  }
}
