import { getAugmentById, rollAugmentChoices } from './augments.js';

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function createInitialBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: back[c], color: 'b', moved: false };
    board[1][c] = { type: 'p', color: 'b', moved: false };
    board[6][c] = { type: 'p', color: 'w', moved: false };
    board[7][c] = { type: back[c], color: 'w', moved: false };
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
    this.enPassant = null; // { r, c, pawnR, pawnC }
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
    this.bonusPiecePos = null; // { r, c }
    this.activeSkillMode = null; // null | 'flash_select' | 'flash_dest' | 'swap_select'
    this.activeSkillSource = null;

    // Initial augment draft for White
    this.triggerAugmentDraft('w');
  }

  _initAugState() {
    return {
      zhonyaUsed: false,
      invulnerable: false,
      shadowCloneUsed: false,
      immortalRookUsed: false,
      phoenixUsed: false,
      flashCooldown: 0,
      swapCooldown: 0,
      pawnSwapCooldown: 0,
      doubleActionCooldown: 0,
      holyNovaCooldown: 0,
      mirrorCooldown: 0,
      flashUsedThisTurn: false,
      swapUsedThisTurn: false,
      pawnSwapUsedThisTurn: false,
      holyNovaUsedThisTurn: false
    };
  }

  hasAugment(color, id) {
    return this.augments[color].includes(id);
  }

  triggerAugmentDraft(color) {
    const owned = this.augments[color];
    if (owned.length >= 4) return false;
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
    return true;
  }

  pickAugment(augmentId) {
    if (!this.pendingAugment) return null;
    const { color } = this.pendingAugment;
    const aug = getAugmentById(augmentId);
    if (!aug) return null;

    this.augments[color].push(augmentId);
    this.pendingAugment = null;
    const effects = [];

    // Immediate on-pick effects
    if (augmentId === 'royal_guard') {
      const spawned = this._spawnNearKing(color, 'n', 2);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${color === 'w' ? '백' : '흑'} 왕의 친위대 발동! 나이트 ${spawned}기 소환`
        });
      }
    } else if (augmentId === 'vanguard') {
      const dir = color === 'w' ? -1 : 1;
      const rows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      let movedCount = 0;
      for (const r of rows) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type === 'p') {
            const nr = r + dir;
            if (inBounds(nr, c) && !this.board[nr][c]) {
              this.board[nr][c] = { ...p, moved: true };
              this.board[r][c] = null;
              movedCount++;
            }
          }
        }
      }
      if (movedCount > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${color === 'w' ? '백' : '흑'} 선봉대 진군! 폰 ${movedCount}기 전진`
        });
      }
    } else if (augmentId === 'reinforcements') {
      const spawned = this._spawnNearKing(color, 'p', 2);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${color === 'w' ? '백' : '흑'} 지원군 도착! 폰 ${spawned}기 소환`
        });
      }
    } else if (augmentId === 'lucky_reroll') {
      this.rerolls[color] += 3;
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${color === 'w' ? '백' : '흑'} 도박사의 주사위! 리롤 +3회 획득`
      });
    } else if (augmentId === 'elite_vanguard') {
      const scanRows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      const upgrades = ['r', 'n'];
      let idx = 0;
      for (const r of scanRows) {
        for (let c = 0; c < 8 && idx < upgrades.length; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type === 'p') {
            this.board[r][c] = { type: upgrades[idx], color, moved: true };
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
          text: `${color === 'w' ? '백' : '흑'} 정예 승급! 폰 ${idx}기가 룩/나이트로 진화`
        });
      }
    } else if (augmentId === 'time_lord') {
      const st = this.augmentState[color];
      st.flashCooldown = 0;
      st.swapCooldown = 0;
      st.pawnSwapCooldown = 0;
      st.doubleActionCooldown = 0;
      st.holyNovaCooldown = 0;
      st.mirrorCooldown = 0;
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${color === 'w' ? '백' : '흑'} 초월적 가속! 모든 쿨타임 초기화`
      });
    } else if (augmentId === 'bishop_summon') {
      const spawned = this._spawnNearKing(color, 'b', 1);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `${color === 'w' ? '백' : '흑'} 비숍 지원! 비숍 1기 소환`
        });
      }
    } else if (augmentId === 'second_wind') {
      this.rerolls[color] += 2;
      effects.push({
        type: 'bounty',
        color,
        icon: aug.icon,
        clockBonus: 45,
        text: `${color === 'w' ? '백' : '흑'} 재정비! 리롤 +2회 & 시계 +45초`
      });
    } else if (augmentId === 'royal_decree') {
      const dir = color === 'w' ? -1 : 1;
      const rows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      for (const r of rows) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type === 'p') {
            const nr = r + dir;
            if (inBounds(nr, c) && !this.board[nr][c]) {
              this.board[nr][c] = { ...p, moved: true };
              this.board[r][c] = null;
            }
          }
        }
      }
      // Upgrade pawn closest to center to Queen
      let bestPawn = null;
      let bestDist = Infinity;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = this.board[r][c];
          if (p && p.color === color && p.type === 'p') {
            const dist = Math.abs(r - 3.5) + Math.abs(c - 3.5);
            if (dist < bestDist) {
              bestDist = dist;
              bestPawn = { r, c };
            }
          }
        }
      }
      if (bestPawn) {
        this.board[bestPawn.r][bestPawn.c] = { type: 'q', color, moved: true };
      }
      effects.push({
        type: 'augment',
        color,
        icon: aug.icon,
        text: `${color === 'w' ? '백' : '흑'} 왕의 칙령! 폰 전진 및 중앙 폰 퀸 승급`
      });
    } else if (augmentId === 'chaos_mutate') {
      const enemy = oppColor(color);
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
        this.board[pos.r][pos.c] = { type: 'p', color: enemy, moved: true };
        mutated++;
      }
      if (mutated > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: aug.icon,
          text: `혼돈의 소용돌이! 상대 주요 기물 ${mutated}기가 폰으로 변이`
        });
      }
    }

    // If game just started and Black hasn't picked initial augment yet
    if (this.plyCount === 0 && color === 'w' && this.augments.b.length === 0) {
      this.triggerAugmentDraft('b');
    }

    return { aug, effects };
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

  _spawnNearKing(color, pieceType, count) {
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
            // Prefer squares closer to king's front/center
            const score = (dr * forward > 0 ? 0 : 10) + Math.abs(dc);
            candidates.push({ nr, nc, score });
          }
        }
      }
      candidates.sort((a, b) => a.score - b.score);
      for (const pos of candidates) {
        if (spawned >= count) break;
        this.board[pos.nr][pos.nc] = { type: pieceType, color, moved: true };
        spawned++;
      }
    }
    return spawned;
  }

  _spawnNearestEmpty(r, c, color, pieceType) {
    for (let dist = 1; dist <= 3; dist++) {
      for (let dr = -dist; dr <= dist; dr++) {
        for (let dc = -dist; dc <= dist; dc++) {
          if (Math.abs(dr) !== dist && Math.abs(dc) !== dist) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && !this.board[nr][nc]) {
            this.board[nr][nc] = { type: pieceType, color, moved: true };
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
    const color = piece.color;
    const enemy = oppColor(color);
    const moves = [];

    const canCaptureTarget = (target) => {
      if (!target || target.color === color) return false;
      if (target.type === 'k' && this.augmentState[enemy].invulnerable) return false;
      if (piece.type === 'p' && target.type === 'k' && this.hasAugment(enemy, 'king_immune_pawn')) {
        return false;
      }
      if (piece.type === 'p' && target.type === 'n' && this.hasAugment(enemy, 'knight_shield')) {
        return false;
      }
      if (piece.type === 'p' && target.type === 'p' && this.hasAugment(enemy, 'iron_pawn')) {
        return false;
      }
      return true;
    };

    const addSlide = (dirs, maxSteps = 7) => {
      const canGhost =
        this.hasAugment(color, 'ghost') && (piece.type === 'r' || piece.type === 'b');
      const canSniper =
        this.hasAugment(color, 'sniper_bishop') && piece.type === 'b';
      const canRookCharge =
        this.hasAugment(color, 'rook_charge') && piece.type === 'r';
      const canRookAllyPawns =
        this.hasAugment(color, 'rook_ally_pawns') && piece.type === 'r';

      for (const [dr, dc] of dirs) {
        let passedPiece = false;
        let chargedPawnPos = null;

        for (let step = 1; step <= maxSteps; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (!inBounds(nr, nc)) break;
          const target = board[nr][nc];

          if (!target) {
            moves.push({
              fromR: r, fromC: c, toR: nr, toC: nc,
              extraCapture: chargedPawnPos ? { ...chargedPawnPos } : null
            });
          } else if (target.color === color) {
            if (canRookAllyPawns && target.type === 'p' && !chargedPawnPos) {
              continue;
            }
            if ((canGhost || canSniper) && !passedPiece && !chargedPawnPos) {
              passedPiece = true;
              continue;
            }
            break;
          } else {
            if (canCaptureTarget(target)) {
              moves.push({
                fromR: r, fromC: c, toR: nr, toC: nc,
                capture: target,
                extraCapture: chargedPawnPos ? { ...chargedPawnPos } : null
              });
            }
            // Sniper bishop: pass through 1 piece (ally or enemy) and keep sliding
            if (canSniper && !passedPiece && !chargedPawnPos) {
              passedPiece = true;
              continue;
            }
            // Rook charge: pass through 1 enemy pawn and keep sliding
            if (canRookCharge && target.type === 'p' && !chargedPawnPos && !forAttackCheck) {
              chargedPawnPos = { r: nr, c: nc };
              continue;
            }
            break;
          }
        }
      }
    };

    const addJumps = (offsets) => {
      for (const [dr, dc] of offsets) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        } else if (canCaptureTarget(target)) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target });
        }
      }
    };

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const forward1 = r + dir;

      if (!forAttackCheck) {
        if (inBounds(forward1, c) && !board[forward1][c]) {
          moves.push({ fromR: r, fromC: c, toR: forward1, toC: c });
          const canDouble = r === startRow || this.hasAugment(color, 'swift_pawns') || this.hasAugment(color, 'pawn_sprint');
          const forward2 = r + dir * 2;
          if (canDouble && inBounds(forward2, c) && !board[forward2][c]) {
            moves.push({
              fromR: r, fromC: c, toR: forward2, toC: c,
              doublePawnPush: Math.abs(forward2 - r) === 2
            });
            const forward3 = r + dir * 3;
            if (this.hasAugment(color, 'pawn_sprint') && inBounds(forward3, c) && !board[forward3][c]) {
              moves.push({
                fromR: r, fromC: c, toR: forward3, toC: c,
                doublePawnPush: false
              });
            }
          }
        }
        // Tactical retreat
        if (this.hasAugment(color, 'retreat')) {
          const back1 = r - dir;
          if (inBounds(back1, c) && !board[back1][c]) {
            moves.push({ fromR: r, fromC: c, toR: back1, toC: c });
          }
        }
        // Phalanx (sideways 1 step)
        if (this.hasAugment(color, 'phalanx')) {
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (inBounds(r, nc) && !board[r][nc]) {
              moves.push({ fromR: r, fromC: c, toR: r, toC: nc });
            }
          }
        }
        // Diagonal Pawn (forward diagonal empty squares)
        if (this.hasAugment(color, 'diagonal_pawn')) {
          for (const dc of [-1, 1]) {
            const nr = r + dir;
            const nc = c + dc;
            if (inBounds(nr, nc) && !board[nr][nc]) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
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
            if (!target || canCaptureTarget(target)) {
              moves.push({ fromR: r, fromC: c, toR: r, toC: nc, capture: target || undefined });
            }
          } else if (canCaptureTarget(target)) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: nc, capture: target });
          }
        }
      }

      // Diagonal captures
      for (const dc of [-1, 1]) {
        const nr = r + dir;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (forAttackCheck) {
          if (!target || canCaptureTarget(target)) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target || undefined });
          }
        } else {
          if (canCaptureTarget(target)) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, capture: target });
          } else if (
            this.enPassant &&
            this.enPassant.r === nr &&
            this.enPassant.c === nc
          ) {
            const epPawn = board[this.enPassant.pawnR][this.enPassant.pawnC];
            if (epPawn && canCaptureTarget(epPawn)) {
              moves.push({
                fromR: r, fromC: c, toR: nr, toC: nc,
                capture: epPawn,
                enPassantCapture: { r: this.enPassant.pawnR, c: this.enPassant.pawnC }
              });
            }
          }
        }
      }
    } else if (piece.type === 'n') {
      addJumps([
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ]);
      if (this.hasAugment(color, 'knight_dash')) {
        addJumps([[-2, 0], [2, 0], [0, -2], [0, 2]]);
      }
      if (this.hasAugment(color, 'long_knight')) {
        addJumps([
          [-3, -1], [-3, 1], [-1, -3], [-1, 3],
          [1, -3], [1, 3], [3, -1], [3, 1]
        ]);
      }
      if (this.hasAugment(color, 'blink_knight') && !forAttackCheck) {
        for (let rr = 0; rr < 8; rr++) {
          for (let cc = 0; cc < 8; cc++) {
            if (!board[rr][cc]) {
              moves.push({ fromR: r, fromC: c, toR: rr, toC: cc });
            }
          }
        }
      }
    } else if (piece.type === 'b') {
      addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      if (this.hasAugment(color, 'bishop_sidestep')) {
        addJumps([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      }
      if (this.hasAugment(color, 'archmage')) {
        addJumps([
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1]
        ]);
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
              if (canCaptureTarget(target)) {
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
        addJumps([
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1]
        ]);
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
        addJumps([
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1]
        ]);
      }
    }

    return moves;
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
    if (!piece || piece.color !== this.turn) return [];

    // Bonus move restrictions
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

    // Castling
    if (piece.type === 'k' && !piece.moved && !this.isInCheck(piece.color)) {
      const row = piece.color === 'w' ? 7 : 0;
      const enemy = oppColor(piece.color);
      if (r === row && c === 4) {
        // Kingside
        if (
          this.castling[piece.color].k &&
          !this.board[row][5] &&
          !this.board[row][6] &&
          this.board[row][7]?.type === 'r' &&
          this.board[row][7]?.color === piece.color &&
          !this.board[row][7]?.moved &&
          !this.isSquareAttacked(row, 5, enemy) &&
          !this.isSquareAttacked(row, 6, enemy)
        ) {
          pseudo.push({
            fromR: row, fromC: 4, toR: row, toC: 6,
            castle: { rookFromR: row, rookFromC: 7, rookToR: row, rookToC: 5, side: 'k' }
          });
        }
        // Queenside
        if (
          this.castling[piece.color].q &&
          !this.board[row][3] &&
          !this.board[row][2] &&
          !this.board[row][1] &&
          this.board[row][0]?.type === 'r' &&
          this.board[row][0]?.color === piece.color &&
          !this.board[row][0]?.moved &&
          !this.isSquareAttacked(row, 3, enemy) &&
          !this.isSquareAttacked(row, 2, enemy)
        ) {
          pseudo.push({
            fromR: row, fromC: 4, toR: row, toC: 2,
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

    // Kings are never directly captured (checkmate ends the game immediately)
    pseudo = pseudo.filter((m) => m.capture?.type !== 'k');

    // Bonus move cannot capture on executioner
    if (this.bonusMoveMode === 'executioner') {
      pseudo = pseudo.filter((m) => !m.capture && !m.extraCapture);
    }

    // Filter moves that leave own king in check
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

    // Move piece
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
        icon: '🚂',
        text: '공성 전차 발동! 적 폰을 돌파하며 제거했습니다.'
      });
    }

    const destTarget = this.board[move.toR][move.toC];
    if (destTarget) {
      capturedList.push(destTarget);
      isCapture = true;
    }

    this.board[move.toR][move.toC] = { ...piece, moved: true };

    // Castling rook move
    if (move.castle) {
      const rook = this.board[move.castle.rookFromR][move.castle.rookFromC];
      this.board[move.castle.rookFromR][move.castle.rookFromC] = null;
      this.board[move.castle.rookToR][move.castle.rookToC] = { ...rook, moved: true };
    }

    // Update castling rights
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

    // En passant tracking
    if (piece.type === 'p' && move.doublePawnPush) {
      const midR = (move.fromR + move.toR) / 2;
      this.enPassant = { r: midR, c: move.toC, pawnR: move.toR, pawnC: move.toC };
    } else {
      this.enPassant = null;
    }

    // Record captured pieces & trigger capture augments
    for (const cap of capturedList) {
      this.captured[color].push(cap.type);
    }

    // Bounty Hunter
    if (isCapture && this.hasAugment(color, 'bounty_hunter')) {
      if (this.rerolls[color] < 4) {
        this.rerolls[color]++;
      }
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
      effects.push({
        type: 'augment',
        color,
        icon: '🎲',
        text: '도박사의 주사위 적중! 리롤 +1회'
      });
    }

    // Bloodlust (cooldown -1 + 15s clock)
    if (isCapture && this.hasAugment(color, 'bloodlust')) {
      const st = this.augmentState[color];
      if (st.flashCooldown > 0) st.flashCooldown--;
      if (st.swapCooldown > 0) st.swapCooldown--;
      if (st.pawnSwapCooldown > 0) st.pawnSwapCooldown--;
      if (st.doubleActionCooldown > 0) st.doubleActionCooldown--;
      if (st.holyNovaCooldown > 0) st.holyNovaCooldown--;
      if (st.mirrorCooldown > 0) st.mirrorCooldown--;
      effects.push({
        type: 'bounty',
        color,
        icon: '🍷',
        text: '피의 축제! 모든 쿨타임 -1턴 & 시계 +15초'
      });
    }

    // Juggernaut (Rook capture spawns friendly pawn near king)
    if (isCapture && piece.type === 'r' && this.hasAugment(color, 'juggernaut')) {
      const spawned = this._spawnNearKing(color, 'p', 1);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '🦏',
          text: '무한 돌진! 킹 주변에 폰 1기 소환'
        });
      }
    }

    // Arcane Bishop (Bishop capture removes 1 adjacent orthogonal enemy pawn)
    if (isCapture && piece.type === 'b' && this.hasAugment(color, 'arcane_bishop')) {
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = move.toR + dr;
        const nc = move.toC + dc;
        if (inBounds(nr, nc)) {
          const adj = this.board[nr][nc];
          if (adj && adj.color === enemy && adj.type === 'p') {
            this.board[nr][nc] = null;
            this.captured[color].push('p');
            effects.push({
              type: 'augment',
              color,
              icon: '💫',
              text: '마법 탄환! 인접 적 폰 1기 추가 제거'
            });
            break;
          }
        }
      }
    }

    // Poison Pawn (Pawn captured -> attacker also dies unless King)
    if (
      destTarget?.type === 'p' &&
      this.hasAugment(enemy, 'poison_pawn') &&
      piece.type !== 'k' &&
      this.board[move.toR][move.toC]
    ) {
      this.captured[enemy].push(piece.type);
      this.board[move.toR][move.toC] = null;
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '☠️',
        text: '맹독의 손길 발동! 폰을 잡은 기물이 중독되어 제거됩니다.'
      });
    }

    // Necro King (major piece captured -> 50% spawn pawn near king)
    if (
      destTarget &&
      destTarget.type !== 'p' &&
      destTarget.type !== 'k' &&
      this.hasAugment(enemy, 'necro_king') &&
      Math.random() < 0.5
    ) {
      const spawned = this._spawnNearKing(enemy, 'p', 1);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '💀',
          text: '강령술사 발동! 킹 주변에 폰 1기 부활'
        });
      }
    }

    // Mirror Army (clone captured non-pawn/non-king piece near king, 4-turn cooldown)
    if (
      this.hasAugment(color, 'mirror_army') &&
      this.augmentState[color].mirrorCooldown === 0
    ) {
      const majorCap = capturedList.find((c) => c.type !== 'p' && c.type !== 'k');
      if (majorCap) {
        const spawned = this._spawnNearKing(color, majorCap.type, 1);
        if (spawned > 0) {
          this.augmentState[color].mirrorCooldown = 4;
          effects.push({
            type: 'augment',
            color,
            icon: '🪞',
            text: '거울 소환 발동! 잡은 기물과 같은 아군 기물 소환'
          });
        }
      }
    }

    // Shockwave (Knight capture clears orthogonal enemy pawns)
    if (isCapture && piece.type === 'n' && this.hasAugment(color, 'shockwave')) {
      let shocked = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = move.toR + dr;
        const nc = move.toC + dc;
        if (inBounds(nr, nc)) {
          const adj = this.board[nr][nc];
          if (adj && adj.color === enemy && adj.type === 'p') {
            this.board[nr][nc] = null;
            this.captured[color].push('p');
            shocked++;
          }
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
      const pos = this._spawnNearestEmpty(move.toR, move.toC, color, 'p');
      if (pos) {
        effects.push({
          type: 'augment',
          color,
          icon: '🦇',
          text: '피의 소환! 퀸 주변에 폰 1기 소환'
        });
      }
    }

    // Shadow Clone (defender's first rook/bishop capture)
    if (
      destTarget &&
      (destTarget.type === 'r' || destTarget.type === 'b') &&
      this.hasAugment(enemy, 'shadow_clone') &&
      !this.augmentState[enemy].shadowCloneUsed
    ) {
      this.augmentState[enemy].shadowCloneUsed = true;
      const spawned = this._spawnNearKing(enemy, 'p', 2);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '👥',
          text: `그림자 분신 발동! 킹 주변에 폰 ${spawned}기 소환`
        });
      }
    }

    // Phoenix Queen (defender's first queen splits into Bishop + Knight near king)
    if (
      destTarget?.type === 'q' &&
      this.hasAugment(enemy, 'phoenix_queen') &&
      !this.augmentState[enemy].phoenixUsed
    ) {
      this.augmentState[enemy].phoenixUsed = true;
      const bSpawn = this._spawnNearKing(enemy, 'b', 1);
      const nSpawn = this._spawnNearKing(enemy, 'n', 1);
      if (bSpawn + nSpawn > 0) {
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '🔥',
          text: '불사조의 여왕 부활! 킹 주변에 비숍·나이트 소환'
        });
      }
    }

    // Immortal Rook (defender's first rook returns near king)
    if (
      destTarget?.type === 'r' &&
      this.hasAugment(enemy, 'immortal_rook') &&
      !this.augmentState[enemy].immortalRookUsed
    ) {
      this.augmentState[enemy].immortalRookUsed = true;
      const spawned = this._spawnNearKing(enemy, 'r', 1);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color: enemy,
          icon: '🏯',
          text: '불멸의 성채 발동! 룩이 킹 곁으로 귀환했습니다.'
        });
      }
    }

    // Martyr (Queen or Rook captured -> attacker also dies unless King)
    if (
      destTarget &&
      (destTarget.type === 'q' || destTarget.type === 'r') &&
      this.hasAugment(enemy, 'martyr') &&
      piece.type !== 'k' &&
      this.board[move.toR][move.toC]
    ) {
      this.captured[enemy].push(piece.type);
      this.board[move.toR][move.toC] = null;
      effects.push({
        type: 'augment',
        color: enemy,
        icon: '💣',
        text: '최후의 저항 발동! 공격한 기물도 함께 제거되었습니다.'
      });
    }

    // Midas Touch (capturing non-pawn upgrades most advanced friendly pawn to Knight)
    if (
      capturedList.some((c) => c.type !== 'p') &&
      this.hasAugment(color, 'midas_touch')
    ) {
      const scanRows = color === 'w' ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      let upgraded = false;
      for (const rr of scanRows) {
        for (let cc = 0; cc < 8; cc++) {
          const fp = this.board[rr][cc];
          if (fp && fp.color === color && fp.type === 'p') {
            this.board[rr][cc] = { type: 'n', color, moved: true };
            upgraded = true;
            break;
          }
        }
        if (upgraded) break;
      }
      if (upgraded) {
        effects.push({
          type: 'augment',
          color,
          icon: '🪙',
          text: '미다스의 손! 가장 앞선 아군 폰이 나이트로 진화했습니다.'
        });
      }
    }

    // Atomic Knight (either attacker is atomic knight or captured piece is atomic knight)
    const atomicAttack = isCapture && piece.type === 'n' && this.hasAugment(color, 'atomic_knight');
    const atomicDefend = destTarget?.type === 'n' && this.hasAugment(enemy, 'atomic_knight');
    if (atomicAttack || atomicDefend) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = move.toR + dr;
          const nc = move.toC + dc;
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
        text: '원자 기병 폭발! 주변 8칸 기물 소멸'
      });
    }

    // Promotion check
    const pieceNow = this.board[move.toR][move.toC];
    if (pieceNow && this._needsPromotion(pieceNow, move.toR)) {
      if (!promoChoice) {
        this.pendingPromotion = {
          r: move.toR,
          c: move.toC,
          color,
          move,
          isCapture,
          effects
        };
        return { needsPromotion: true, effects };
      }
      this.board[move.toR][move.toC] = { type: promoChoice, color, moved: true };
    }

    return this._finalizeMove(move, piece, isCapture, promoChoice, effects);
  }

  completePromotion(promoType) {
    if (!this.pendingPromotion) return null;
    const { r, c, color, move, isCapture, effects } = this.pendingPromotion;
    this.board[r][c] = { type: promoType, color, moved: true };
    this.pendingPromotion = null;
    if (this.hasAugment(color, 'promotion_master')) {
      const spawned = this._spawnNearKing(color, 'n', 1);
      if (spawned > 0) {
        effects.push({
          type: 'augment',
          color,
          icon: '🌟',
          text: '영웅의 길! 승급 보너스로 나이트 1기 소환'
        });
      }
    }
    return this._finalizeMove(move, { type: 'p', color }, isCapture, promoType, effects);
  }

  _buildSan(move, piece, isCapture, promoChoice, isCheck, isMate) {
    if (move.castle) {
      return move.castle.side === 'k' ? 'O-O' : 'O-O-O';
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

  _finalizeMove(move, origPiece, isCapture, promoChoice, effects) {
    const color = this.turn;
    const enemy = oppColor(color);
    const st = this.augmentState[color];

    // Immediate King Capture check (e.g., if opponent stayed in check after Zhonya)
    if (!this.findKing(enemy)) {
      this.bonusMoveMode = null;
      this.bonusPiecePos = null;
      this.plyCount++;
      this.turnCounts[color]++;
      this.gameOver = {
        winner: color,
        reason: '킹 포획'
      };
      const san = this._buildSan(move, origPiece, isCapture, promoChoice, false, true);
      this.history.push({
        san,
        color,
        from: { r: move.fromR, c: move.fromC },
        to: { r: move.toR, c: move.toC },
        isCapture,
        castle: !!move.castle,
        promo: !!promoChoice,
        inCheck: true,
        isMate: true
      });
      return {
        needsPromotion: false,
        san,
        isCapture,
        castle: !!move.castle,
        promo: !!promoChoice,
        inCheck: true,
        isMate: true,
        continueTurn: false,
        effects
      };
    }

    // Check if bonus move should trigger (only if not already in bonus move)
    let continueTurn = false;
    if (!this.bonusMoveMode) {
      if (
        isCapture &&
        origPiece.type === 'p' &&
        (move.capture?.type === 'q' || move.capture?.type === 'r') &&
        this.hasAugment(color, 'king_slayer') &&
        this.board[move.toR][move.toC]
      ) {
        this.rerolls[color]++;
        this.bonusMoveMode = 'executioner';
        this.bonusPiecePos = { r: move.toR, c: move.toC };
        if (this.getLegalMoves(move.toR, move.toC).length > 0) {
          continueTurn = true;
          effects.push({
            type: 'augment',
            color,
            icon: '🗡️',
            text: '거인 학살자! 추가 이동 및 리롤 +1회'
          });
        } else {
          this.bonusMoveMode = null;
          this.bonusPiecePos = null;
          effects.push({
            type: 'augment',
            color,
            icon: '🗡️',
            text: '거인 학살자! 리롤 +1회'
          });
        }
      } else if (
        isCapture &&
        this.hasAugment(color, 'executioner') &&
        this.board[move.toR][move.toC] && // piece survived atomic
        Math.random() < 0.5
      ) {
        this.bonusMoveMode = 'executioner';
        this.bonusPiecePos = { r: move.toR, c: move.toC };
        // Only grant if that piece actually has a legal non-capture move
        if (this.getLegalMoves(move.toR, move.toC).length > 0) {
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
      } else if (
        this.hasAugment(color, 'double_action') &&
        st.doubleActionCooldown === 0
      ) {
        st.doubleActionCooldown = 4;
        this.bonusMoveMode = 'double_action';
        this.bonusPiecePos = { r: move.toR, c: move.toC };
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
      // Bonus move completed
      this.bonusMoveMode = null;
      this.bonusPiecePos = null;
    }

    if (!continueTurn) {
      // End of player's turn
      this.plyCount++;
      this.turnCounts[color]++;
      st.invulnerable = false; // Zhonya lasts until end of owner's next turn
      st.flashUsedThisTurn = false;
      st.swapUsedThisTurn = false;
      st.pawnSwapUsedThisTurn = false;
      st.holyNovaUsedThisTurn = false;
      const cdStep = this.hasAugment(color, 'time_lord') ? 2 : 1;
      st.flashCooldown = Math.max(0, st.flashCooldown - cdStep);
      st.swapCooldown = Math.max(0, st.swapCooldown - cdStep);
      st.pawnSwapCooldown = Math.max(0, st.pawnSwapCooldown - cdStep);
      st.doubleActionCooldown = Math.max(0, st.doubleActionCooldown - cdStep);
      st.holyNovaCooldown = Math.max(0, st.holyNovaCooldown - cdStep);
      st.mirrorCooldown = Math.max(0, st.mirrorCooldown - cdStep);

      // If Zhonya invulnerability just expired and owner is STILL in check -> Checkmate immediately!
      if (this.isInCheck(color)) {
        this.gameOver = {
          winner: enemy,
          reason: '체크메이트'
        };
      }

      // Clone Army: spawn 1 pawn near king every 4 turns
      if (this.hasAugment(color, 'clone_army') && this.turnCounts[color] % 4 === 0) {
        const spawned = this._spawnNearKing(color, 'p', 1);
        if (spawned > 0) {
          effects.push({
            type: 'augment',
            color,
            icon: '🪖',
            text: `${color === 'w' ? '백' : '흑'} 무한 증식! 킹 주변에 폰 소환`
          });
        }
      }

      this.turn = enemy;
    }

    // Check & Checkmate / Stalemate / Insufficient Material evaluation
    const targetColor = this.turn;
    const inCheck = this.isInCheck(targetColor);
    const legalNext = this.getAllLegalMoves(targetColor);
    let isMate = false;

    if (!this.gameOver && legalNext.length === 0) {
      if (inCheck) {
        // Zhonya check!
        if (
          this.hasAugment(targetColor, 'zhonya') &&
          !this.augmentState[targetColor].zhonyaUsed
        ) {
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
          this.gameOver = {
            winner: oppColor(targetColor),
            reason: '체크메이트'
          };
        }
      } else {
        this.gameOver = {
          winner: 'draw',
          reason: '스테일메이트 (무승부)'
        };
      }
    } else if (this.gameOver?.reason === '체크메이트') {
      isMate = true;
    }

    if (!this.gameOver && this.isInsufficientMaterial()) {
      this.gameOver = {
        winner: 'draw',
        reason: '기물 부족 무승부 (킹 대 킹)'
      };
    }

    const san = this._buildSan(move, origPiece, isCapture, promoChoice, inCheck, isMate);
    this.history.push({
      san,
      color,
      from: { r: move.fromR, c: move.fromC },
      to: { r: move.toR, c: move.toC },
      isCapture,
      castle: !!move.castle,
      promo: !!promoChoice,
      inCheck,
      isMate
    });

    // Trigger periodic augment draft every 6 completed turns per player (turn 6, 12, 18)
    if (!continueTurn && !this.gameOver) {
      const tc = this.turnCounts[this.turn];
      if (tc > 0 && tc % 6 === 0 && this.augments[this.turn].length < 4) {
        this.triggerAugmentDraft(this.turn);
      }
    }

    return {
      needsPromotion: false,
      san,
      isCapture,
      castle: !!move.castle,
      promo: !!promoChoice,
      inCheck,
      isMate,
      continueTurn,
      effects
    };
  }

  // Active Skills: Flash & Teleport Swap
  canUseFlash(color) {
    return (
      !this.gameOver &&
      !this.pendingAugment &&
      !this.pendingPromotion &&
      this.turn === color &&
      !this.bonusMoveMode &&
      this.hasAugment(color, 'flash') &&
      this.augmentState[color].flashCooldown === 0 &&
      !this.augmentState[color].flashUsedThisTurn
    );
  }

  executeFlash(fromR, fromC, toR, toC) {
    const color = this.turn;
    if (!this.canUseFlash(color)) return false;
    const p = this.board[fromR][fromC];
    if (!p || p.color !== color) return false;
    if (Math.abs(fromR - toR) + Math.abs(fromC - toC) !== 1) return false;
    if (this.board[toR][toC]) return false;

    const sim = cloneBoard(this.board);
    sim[toR][toC] = { ...p, moved: true };
    sim[fromR][fromC] = null;
    if (this.isInCheck(color, sim)) return false;

    this.board = sim;
    this.augmentState[color].flashCooldown = 4;
    this.augmentState[color].flashUsedThisTurn = true;
    return true;
  }

  canUseSwap(color) {
    return (
      !this.gameOver &&
      !this.pendingAugment &&
      !this.pendingPromotion &&
      this.turn === color &&
      !this.bonusMoveMode &&
      this.hasAugment(color, 'teleport_swap') &&
      this.augmentState[color].swapCooldown === 0 &&
      !this.augmentState[color].swapUsedThisTurn
    );
  }

  executeSwap(targetR, targetC) {
    const color = this.turn;
    if (!this.canUseSwap(color)) return false;
    const king = this.findKing(color);
    if (!king) return false;
    const target = this.board[targetR][targetC];
    if (!target || target.color !== color || (target.type !== 'r' && target.type !== 'n')) {
      return false;
    }

    const sim = cloneBoard(this.board);
    const kPiece = sim[king.r][king.c];
    sim[king.r][king.c] = { ...target, moved: true };
    sim[targetR][targetC] = { ...kPiece, moved: true };
    if (this.isInCheck(color, sim)) return false;

    this.board = sim;
    this.augmentState[color].swapCooldown = 5;
    this.augmentState[color].swapUsedThisTurn = true;
    return true;
  }

  canUseHolyNova(color) {
    return (
      !this.gameOver &&
      !this.pendingAugment &&
      !this.pendingPromotion &&
      this.turn === color &&
      !this.bonusMoveMode &&
      this.hasAugment(color, 'holy_nova') &&
      this.augmentState[color].holyNovaCooldown === 0 &&
      !this.augmentState[color].holyNovaUsedThisTurn
    );
  }

  executeHolyNova() {
    const color = this.turn;
    if (!this.canUseHolyNova(color)) return 0;
    const king = this.findKing(color);
    if (!king) return 0;
    const enemy = oppColor(color);
    let removed = 0;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = king.r + dr;
        const nc = king.c + dc;
        if (inBounds(nr, nc)) {
          const p = this.board[nr][nc];
          if (p && p.color === enemy && p.type !== 'k') {
            this.captured[color].push(p.type);
            this.board[nr][nc] = null;
            removed++;
          }
        }
      }
    }

    if (removed > 0) {
      this.augmentState[color].holyNovaCooldown = 5;
      this.augmentState[color].holyNovaUsedThisTurn = true;
      if (this.isInsufficientMaterial()) {
        this.gameOver = {
          winner: 'draw',
          reason: '기물 부족 무승부 (킹 대 킹)'
        };
      }
    }
    return removed;
  }

  canUsePawnSwap(color) {
    return (
      !this.gameOver &&
      !this.pendingAugment &&
      !this.pendingPromotion &&
      this.turn === color &&
      !this.bonusMoveMode &&
      this.hasAugment(color, 'pawn_swap') &&
      this.augmentState[color].pawnSwapCooldown === 0 &&
      !this.augmentState[color].pawnSwapUsedThisTurn
    );
  }

  executePawnSwap(targetR, targetC) {
    const color = this.turn;
    if (!this.canUsePawnSwap(color)) return false;
    const king = this.findKing(color);
    if (!king) return false;
    const target = this.board[targetR][targetC];
    if (!target || target.color !== color || target.type !== 'p') return false;

    const enemyKing = this.findKing(oppColor(color));
    if (enemyKing && Math.max(Math.abs(targetR - enemyKing.r), Math.abs(targetC - enemyKing.c)) <= 1) {
      return false;
    }

    const sim = cloneBoard(this.board);
    const kPiece = sim[king.r][king.c];
    sim[king.r][king.c] = { ...target, moved: true };
    sim[targetR][targetC] = { ...kPiece, moved: true };
    if (this.isInCheck(color, sim)) return false;

    this.board = sim;
    this.augmentState[color].pawnSwapCooldown = 3;
    this.augmentState[color].pawnSwapUsedThisTurn = true;
    return true;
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
    if (total === 0) return true; // King vs King
    if (total === 1) {
      const only = pieces.w[0] || pieces.b[0];
      return only === 'n' || only === 'b'; // K+N vs K or K+B vs K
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
}
