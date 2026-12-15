import { AUGMENTS, AUGMENT_TIERS, getAugmentById } from './augments.js';
import { AUGMENT_INTERVAL, AugmentChessEngine, FILES, MAX_AUGMENTS, oppColor } from './engine.js';
import { getPieceSVG } from './pieces.js';
import { soundFX } from './sound.js';

const CAPTURED_UNICODE = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚'
};

const THEMES = [
  { cls: 'theme-green', label: '그린' },
  { cls: 'theme-wood', label: '월넛' },
  { cls: 'theme-ice', label: '아이시' },
  { cls: 'theme-obsidian', label: '옵시디언' },
  { cls: 'theme-coral', label: '코랄' }
];

const engine = new AugmentChessEngine();

const state = {
  selected: null,
  legalMoves: [],
  flipped: false,
  tabletop: false,
  themeIndex: 0,
  timeControl: 0,
  clocks: { w: 0, b: 0 },
  timerId: null,
  lastTick: null,
  toastTimeout: null,
  activeSkillId: null,
  skillSource: null,
  sidebarTab: 'moves', // 'moves' | 'feed'
  effectLogs: [],
  guideTier: 'all',
  guideQuery: '',
  lastAnimateMove: null, // { from, to }
  drag: null, // { fromR, fromC, piece, moved }
  pendingAugPickId: null,
  lastDraftSig: null,
  augModalOpenedAt: 0
};

// DOM references
const elBoard = document.getElementById('board');
const elToast = document.getElementById('toastBanner');
const elHistory = document.getElementById('moveHistory');
const elFeed = document.getElementById('effectFeed');
const elStatus = document.getElementById('gameStatusText');
const elRound = document.getElementById('roundLabel');
const elDragGhost = document.getElementById('dragGhost');

const elEvalBar = document.getElementById('evalBar');
const elEvalFillWhite = document.getElementById('evalFillWhite');
const elEvalText = document.getElementById('evalText');

const elTopSlot = document.getElementById('topPlayerSlot');
const elBottomSlot = document.getElementById('bottomPlayerSlot');
const elBarW = document.getElementById('playerBarW');
const elBarB = document.getElementById('playerBarB');

const elAugModal = document.getElementById('augmentModal');
const elAugModalCard = document.getElementById('augmentModalCard');
const elAugChoices = document.getElementById('augmentChoices');
const elAugPlayerBadge = document.getElementById('augPlayerBadge');
const elRerollBtn = document.getElementById('btnReroll');
const elRerollCount = document.getElementById('rerollCount');

const elPromoModal = document.getElementById('promoModal');
const elPromoModalCard = document.getElementById('promoModalCard');
const elPromoChoices = document.getElementById('promoChoices');

const elNewGameModal = document.getElementById('newGameModal');
const elGuideModal = document.getElementById('guideModal');
const elGameOverModal = document.getElementById('gameOverModal');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function showToast(msg, duration = 2800) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(state.toastTimeout);
  state.toastTimeout = setTimeout(() => {
    elToast.classList.add('hidden');
  }, duration);
}

function pushEffectLogs(effects) {
  if (!effects?.length) return;
  const ply = Math.max(1, Math.ceil(engine.plyCount / 2));
  for (const fx of effects) {
    state.effectLogs.unshift({
      turn: ply,
      text: `${fx.icon} ${fx.text}`
    });
  }
}

function formatClock(sec) {
  if (state.timeControl === 0) return '∞';
  if (sec > 0 && sec < 10) {
    return `0:0${sec.toFixed(1)}`;
  }
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function startTimerLoop() {
  stopTimerLoop();
  if (state.timeControl === 0) return;
  state.lastTick = performance.now();
  state.timerId = setInterval(() => {
    if (engine.gameOver || engine.pendingAugment || engine.pendingPromotion) {
      state.lastTick = performance.now();
      return;
    }
    const now = performance.now();
    const dt = (now - state.lastTick) / 1000;
    state.lastTick = now;

    const active = engine.turn;
    state.clocks[active] -= dt;
    if (state.clocks[active] <= 0) {
      state.clocks[active] = 0;
      engine.gameOver = {
        winner: oppColor(active),
        reason: '시간 초과'
      };
      soundFX.gameOver(true);
      stopTimerLoop();
      render();
      showGameOverModal();
    } else {
      updateClocksUI();
    }
  }, 100);
}

function stopTimerLoop() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateClocksUI() {
  for (const c of ['w', 'b']) {
    const el = document.getElementById(`clock${c.toUpperCase()}`);
    el.textContent = formatClock(state.clocks[c]);
    el.classList.toggle('low-time', state.timeControl > 0 && state.clocks[c] <= 20);
  }
}

function updatePlayerSlotOrder() {
  if (state.flipped) {
    if (elTopSlot.firstElementChild !== elBarW) {
      elTopSlot.appendChild(elBarW);
      elBottomSlot.appendChild(elBarB);
    }
  } else {
    if (elTopSlot.firstElementChild !== elBarB) {
      elTopSlot.appendChild(elBarB);
      elBottomSlot.appendChild(elBarW);
    }
  }
}

function renderEvalBar() {
  const ev = engine.getEvaluation();
  elEvalBar.classList.toggle('flipped', state.flipped);
  elEvalFillWhite.style.height = `${ev.whitePct}%`;
  elEvalText.textContent = ev.label;
  const blackAhead = ev.score < 0;
  elEvalText.classList.toggle('black-winning', state.flipped ? !blackAhead : blackAhead);
}

function renderBoard() {
  elBoard.innerHTML = '';
  const lastMove = engine.history[engine.history.length - 1];
  const checkW = engine.isInCheck('w');
  const checkB = engine.isInCheck('b');
  const kingW = engine.findKing('w');
  const kingB = engine.findKing('b');

  const skillTargets = new Set();
  if (state.activeSkillId) {
    const valid = engine.getSkillValidTargets(state.activeSkillId, state.skillSource);
    for (const pos of valid) {
      skillTargets.add(`${pos.r},${pos.c}`);
    }
  }

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const r = state.flipped ? 7 - vr : vr;
      const c = state.flipped ? 7 - vc : vc;

      const sq = document.createElement('div');
      const isLight = (r + c) % 2 === 0;
      sq.className = `square ${isLight ? 'light' : 'dark'}`;
      sq.dataset.r = r;
      sq.dataset.c = c;

      if (
        lastMove &&
        ((lastMove.from.r === r && lastMove.from.c === c) ||
          (lastMove.to.r === r && lastMove.to.c === c))
      ) {
        sq.classList.add('last-move');
      }

      if (state.selected && state.selected.r === r && state.selected.c === c) {
        sq.classList.add('selected');
      }
      if (state.skillSource && state.skillSource.r === r && state.skillSource.c === c) {
        sq.classList.add('selected');
      }

      if (
        (checkW && kingW && kingW.r === r && kingW.c === c) ||
        (checkB && kingB && kingB.c === c && kingB.r === r)
      ) {
        sq.classList.add('in-check');
      }

      if (
        (engine.augmentState.w.invulnerable && kingW && kingW.r === r && kingW.c === c) ||
        (engine.augmentState.b.invulnerable && kingB && kingB.r === r && kingB.c === c)
      ) {
        sq.classList.add('invulnerable');
      }

      if (skillTargets.has(`${r},${c}`)) {
        sq.classList.add('skill-target');
      }

      // Coordinates on visual left col & bottom row
      if (vc === 0) {
        const rankSpan = document.createElement('span');
        rankSpan.className = 'coord-rank';
        rankSpan.textContent = 8 - r;
        sq.appendChild(rankSpan);
      }
      if (vr === 7) {
        const fileSpan = document.createElement('span');
        fileSpan.className = 'coord-file';
        fileSpan.textContent = FILES[c];
        sq.appendChild(fileSpan);
      }

      // Terrain overlays (Portals & Traps)
      if (engine.isPortalAt(r, c)) {
        const portalEl = document.createElement('div');
        portalEl.className = 'terrain-marker terrain-portal';
        portalEl.textContent = '🌀';
        sq.appendChild(portalEl);
      }
      const trap = engine.getTrapAt(r, c);
      if (trap) {
        const trapEl = document.createElement('div');
        trapEl.className = `terrain-marker terrain-${trap.type}`;
        trapEl.textContent = trap.type === 'frost' ? '❄️' : trap.type === 'mine' ? '💣' : '🕳️';
        sq.appendChild(trapEl);
      }

      // Piece rendering
      const piece = engine.board[r][c];
      if (piece) {
        const wrap = document.createElement('div');
        const topColor = state.flipped ? 'w' : 'b';
        const rotatePiece = state.tabletop && piece.color === topColor;
        wrap.className = `piece-wrap ${piece.shield ? 'has-shield' : ''} ${
          piece.frozen > 0 ? 'is-frozen' : ''
        }`;
        wrap.innerHTML = getPieceSVG(piece.type, piece.color, rotatePiece ? 'rotated-180' : '');

        const badges = [];
        if (piece.shield) badges.push('🛡️');
        if (piece.frozen > 0) badges.push('❄️');
        if (piece.marked) badges.push('🎯');
        if (badges.length > 0) {
          const bEl = document.createElement('div');
          bEl.className = 'status-badges';
          bEl.textContent = badges.join('');
          wrap.appendChild(bEl);
        }
        sq.appendChild(wrap);
      }

      // Legal move indicators
      const moveMatch = state.legalMoves.find((m) => m.toR === r && m.toC === c);
      if (moveMatch) {
        const ind = document.createElement('div');
        if (moveMatch.mergeToQueen) {
          ind.className = 'merge-ring';
        } else if (piece || moveMatch.enPassantCapture || moveMatch.extraCapture) {
          ind.className = 'capture-ring';
        } else {
          ind.className = 'move-dot';
        }
        sq.appendChild(ind);
      }

      sq.addEventListener('pointerdown', (e) => handlePointerDown(e, r, c));
      elBoard.appendChild(sq);
    }
  }

  // Smooth Web Animations API slide for latest move
  if (state.lastAnimateMove) {
    const { from, to } = state.lastAnimateMove;
    state.lastAnimateMove = null;
    const destSq = elBoard.querySelector(`.square[data-r="${to.r}"][data-c="${to.c}"] .piece-wrap`);
    if (destSq && (from.r !== to.r || from.c !== to.c)) {
      const sign = state.flipped ? -1 : 1;
      const dx = (from.c - to.c) * 100 * sign;
      const dy = (from.r - to.r) * 100 * sign;
      destSq.animate(
        [
          { transform: `translate(${dx}%, ${dy}%) scale(1.08)` },
          { transform: 'translate(0, 0) scale(1)' }
        ],
        { duration: 155, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }
      );
    }
  }
}

function renderPlayerBars() {
  updatePlayerSlotOrder();
  const adv = engine.getMaterialAdvantage();
  const topColor = state.flipped ? 'w' : 'b';

  for (const c of ['w', 'b']) {
    const upper = c.toUpperCase();
    const bar = document.getElementById(`playerBar${upper}`);
    const badge = document.getElementById(`turnBadge${upper}`);
    const capEl = document.getElementById(`captured${upper}`);
    const advEl = document.getElementById(`adv${upper}`);
    const augEl = document.getElementById(`augments${upper}`);
    const skillEl = document.getElementById(`skills${upper}`);

    bar.classList.toggle('active-turn', !engine.gameOver && engine.turn === c);
    badge.classList.toggle('hidden', engine.gameOver || engine.turn !== c);
    bar.classList.toggle('rotated-180', state.tabletop && c === topColor);

    capEl.innerHTML = engine.captured[c]
      .map((t) => `<span>${CAPTURED_UNICODE[t]}</span>`)
      .join('');

    if (adv[c] > 0) {
      advEl.textContent = `+${adv[c]}`;
      advEl.classList.remove('hidden');
    } else {
      advEl.classList.add('hidden');
    }

    augEl.innerHTML = '';
    for (const augId of engine.augments[c]) {
      const aug = getAugmentById(augId);
      if (!aug) continue;
      const chip = document.createElement('button');
      chip.className = `aug-chip tier-${aug.tier}`;
      chip.textContent = aug.icon;
      chip.title = `${aug.name}: ${aug.desc}`;
      chip.addEventListener('click', () => {
        showToast(`${aug.icon} [${aug.name}] ${aug.desc}`, 3600);
      });
      augEl.appendChild(chip);
    }

    // Dynamic Active Skill buttons
    skillEl.innerHTML = '';
    for (const { aug, cd, ready } of engine.getActiveSkills(c)) {
      const btn = document.createElement('button');
      btn.className = `skill-btn tier-${aug.tier} ${
        engine.turn === c && state.activeSkillId === aug.id ? 'active' : ''
      }`;
      btn.disabled = !ready;
      btn.textContent = cd > 0 ? `${aug.icon} ${cd}턴` : aug.skillLabel || `${aug.icon} ${aug.name}`;
      btn.addEventListener('click', () => activateSkillButton(aug));
      skillEl.appendChild(btn);
    }
  }

  updateClocksUI();
}

function renderSidebar() {
  const turnLabel = engine.turn === 'w' ? '백 (White)' : '흑 (Black)';
  if (engine.gameOver) {
    elStatus.textContent =
      engine.gameOver.winner === 'draw'
        ? `🤝 무승부 — ${engine.gameOver.reason}`
        : `🏆 ${engine.gameOver.winner === 'w' ? '백' : '흑'} 승리! (${engine.gameOver.reason})`;
  } else if (engine.bonusMoveMode === 'executioner') {
    elStatus.textContent = `🩸 ${turnLabel} 처형자 추가 이동!`;
  } else if (engine.bonusMoveMode === 'double_action') {
    elStatus.textContent = `⚔️ ${turnLabel} 더블 액션 2번째 이동!`;
  } else if (engine.isInCheck(engine.turn)) {
    elStatus.textContent = `⚠️ ${turnLabel} 체크 상태!`;
  } else {
    elStatus.textContent = `${turnLabel}의 차례입니다.`;
  }

  const currentRound = Math.min(engine.turnCounts.w, engine.turnCounts.b) + 1;
  const nextAugIn = AUGMENT_INTERVAL - (engine.turnCounts[engine.turn] % AUGMENT_INTERVAL);
  const allPicked = engine.augments[engine.turn].length >= MAX_AUGMENTS;
  elRound.textContent = allPicked
    ? `${currentRound}턴 · 증강 6/6 완료`
    : `${currentRound}턴 · 다음 증강 ${nextAugIn}턴 (${engine.augments[engine.turn].length}/${MAX_AUGMENTS})`;

  // Moves Tab
  elHistory.innerHTML = '';
  for (let i = 0; i < engine.history.length; i += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    const moveNum = Math.floor(i / 2) + 1;
    const wMove = engine.history[i];
    const bMove = engine.history[i + 1];

    row.innerHTML = `
      <span class="move-num">${moveNum}.</span>
      <span class="move-cell ${i === engine.history.length - 1 ? 'latest' : ''}">${wMove.san}</span>
      <span class="move-cell ${i + 1 === engine.history.length - 1 ? 'latest' : ''}">${bMove ? bMove.san : ''}</span>
    `;
    elHistory.appendChild(row);
  }
  elHistory.scrollTop = elHistory.scrollHeight;

  // Augment Effect Feed Tab
  elFeed.innerHTML =
    state.effectLogs.length === 0
      ? '<div class="feed-item">아직 발동된 특수 증강 로그가 없습니다.</div>'
      : state.effectLogs
          .slice(0, 40)
          .map((item) => `<div class="feed-item"><strong>[${item.turn}턴]</strong> ${item.text}</div>`)
          .join('');
}

function renderAugmentModal() {
  if (!engine.pendingAugment) {
    elAugModal.classList.add('hidden');
    state.lastDraftSig = null;
    state.pendingAugPickId = null;
    return;
  }

  const { color, choices } = engine.pendingAugment;
  const sig = `${color}:${choices.map((c) => c.id).join(',')}`;
  if (sig !== state.lastDraftSig) {
    state.lastDraftSig = sig;
    state.pendingAugPickId = null;
    state.augModalOpenedAt = performance.now();
  }

  const topColor = state.flipped ? 'w' : 'b';
  elAugModal.classList.remove('hidden');
  elAugModalCard.classList.toggle('rotated-180', state.tabletop && color === topColor);
  const slotNum = engine.augments[color].length + 1;
  elAugPlayerBadge.textContent =
    color === 'w'
      ? `♔ 백 (White) 증강 선택 (${slotNum}/${MAX_AUGMENTS})`
      : `♚ 흑 (Black) 증강 선택 (${slotNum}/${MAX_AUGMENTS})`;

  elRerollCount.textContent = engine.rerolls[color];
  elRerollBtn.disabled = engine.rerolls[color] <= 0;

  elAugChoices.innerHTML = '';
  for (const aug of choices) {
    const tierInfo = AUGMENT_TIERS[aug.tier];
    const isSelected = state.pendingAugPickId === aug.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `aug-card tier-${aug.tier} ${isSelected ? 'selected-confirm' : ''}`;
    card.innerHTML = `
      <div class="aug-card-meta">
        <span class="aug-tier-tag">${tierInfo.badge}</span>
        <span class="aug-cat-tag">${aug.category || '전술'}</span>
      </div>
      <div class="aug-card-icon">${aug.icon}</div>
      <div class="aug-card-title">${aug.name}</div>
      <div class="aug-card-desc">${aug.desc}</div>
      <div class="aug-confirm-pill ${isSelected ? 'active' : ''}">
        ${isSelected ? '✓ 한 번 더 눌러 선택 확정' : '탭하여 선택'}
      </div>
    `;
    card.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      // Block accidental ghost clicks immediately after board move opens modal
      if (performance.now() - state.augModalOpenedAt < 380) return;

      // 1st tap: highlight card for confirmation
      if (state.pendingAugPickId !== aug.id) {
        state.pendingAugPickId = aug.id;
        soundFX.move();
        renderAugmentModal();
        return;
      }

      // 2nd tap on the same card: confirm pick!
      state.pendingAugPickId = null;
      const res = engine.pickAugment(aug.id);
      soundFX.augmentPick(aug.tier);
      if (res?.effects?.length) {
        pushEffectLogs(res.effects);
        for (const fx of res.effects) {
          if (fx.type === 'bounty' && state.timeControl > 0) {
            state.clocks[fx.color] += fx.clockBonus || 15;
          }
        }
        showToast(`${res.effects[0].icon} ${res.effects[0].text}`, 3200);
      }
      if (engine.pendingAugment) {
        soundFX.augmentOpen();
      }
      render();
    });
    elAugChoices.appendChild(card);
  }
}

function renderPromoModal() {
  if (!engine.pendingPromotion) {
    elPromoModal.classList.add('hidden');
    return;
  }
  const { color } = engine.pendingPromotion;
  const topColor = state.flipped ? 'w' : 'b';
  elPromoModal.classList.remove('hidden');
  elPromoModalCard.classList.toggle('rotated-180', state.tabletop && color === topColor);
  elPromoChoices.innerHTML = '';

  for (const type of ['q', 'r', 'b', 'n']) {
    const btn = document.createElement('button');
    btn.className = 'promo-btn';
    btn.innerHTML = getPieceSVG(type, color);
    btn.addEventListener('click', () => {
      const res = engine.completePromotion(type);
      handleMoveResult(res);
    });
    elPromoChoices.appendChild(btn);
  }
}

function showGameOverModal() {
  if (!engine.gameOver) return;
  const { winner, reason } = engine.gameOver;
  document.getElementById('gameOverIcon').textContent = winner === 'draw' ? '🤝' : '🏆';
  document.getElementById('gameOverTitle').textContent =
    winner === 'draw' ? '무승부!' : winner === 'w' ? '백 (White) 승리!' : '흑 (Black) 승리!';
  document.getElementById('gameOverReason').textContent = reason;

  const fmtAugs = (c) =>
    engine.augments[c]
      .map((id) => getAugmentById(id))
      .filter(Boolean)
      .map((a) => `${a.icon} ${a.name}`)
      .join(' · ') || '없음';

  document.getElementById('gameOverAugSummary').innerHTML = `
    <div><strong>♔ 백:</strong> ${fmtAugs('w')}</div>
    <div><strong>♚ 흑:</strong> ${fmtAugs('b')}</div>
  `;
  elGameOverModal.classList.remove('hidden');
}

function render() {
  renderEvalBar();
  renderBoard();
  renderPlayerBars();
  renderSidebar();
  renderAugmentModal();
  renderPromoModal();
}

// =========================================================================
// ACTIVE SKILL INTERACTION
// =========================================================================
function activateSkillButton(aug) {
  if (aug.skillType === 'instant') {
    const res = engine.executeActiveSkill(aug.id);
    if (res.ok) {
      soundFX.augmentTrigger();
      showToast(res.msg, 3200);
      pushEffectLogs([{ icon: aug.icon, text: res.msg }]);
      state.selected = null;
      state.legalMoves = [];
      state.activeSkillId = null;
      state.skillSource = null;
      render();
      if (engine.gameOver) {
        stopTimerLoop();
        showGameOverModal();
      }
    } else if (res.msg) {
      showToast(res.msg);
    }
    return;
  }

  if (state.activeSkillId === aug.id) {
    state.activeSkillId = null;
    state.skillSource = null;
  } else {
    const valid = engine.getSkillValidTargets(aug.id, null);
    if (valid.length === 0) {
      showToast(`${aug.icon} 현재 선택 가능한 대상 기물이 없습니다.`);
      return;
    }
    state.activeSkillId = aug.id;
    state.skillSource = null;
    state.selected = null;
    state.legalMoves = [];
    showToast(`${aug.icon} [${aug.name}] 점선으로 표시된 대상을 선택하세요.`);
  }
  render();
}

function handleSkillSquareTap(r, c) {
  const aug = getAugmentById(state.activeSkillId);
  if (!aug) return;

  if (aug.skillType === 'target') {
    const res = engine.executeActiveSkill(aug.id, { r, c });
    if (res.ok) {
      soundFX.augmentTrigger();
      showToast(res.msg, 3200);
      pushEffectLogs([{ icon: aug.icon, text: res.msg }]);
    } else if (res.msg) {
      showToast(res.msg);
    }
    state.activeSkillId = null;
    state.skillSource = null;
    render();
    if (engine.gameOver) {
      stopTimerLoop();
      showGameOverModal();
    }
    return;
  }

  if (aug.skillType === 'two_step') {
    if (!state.skillSource) {
      const valid = engine.getSkillValidTargets(aug.id, null);
      if (valid.some((v) => v.r === r && v.c === c)) {
        state.skillSource = { r, c };
        showToast(`${aug.icon} 이동할 목적지(점선 칸)를 선택하세요.`);
        render();
      } else {
        state.activeSkillId = null;
        render();
      }
    } else {
      const res = engine.executeActiveSkill(aug.id, state.skillSource, { r, c });
      if (res.ok) {
        soundFX.augmentTrigger();
        showToast(res.msg, 3200);
        pushEffectLogs([{ icon: aug.icon, text: res.msg }]);
      } else if (res.msg) {
        showToast(res.msg);
      }
      state.activeSkillId = null;
      state.skillSource = null;
      render();
    }
  }
}

// =========================================================================
// POINTER DRAG & DROP + TAP-TO-MOVE
// =========================================================================
function handlePointerDown(e, r, c) {
  if (engine.gameOver || engine.pendingAugment || engine.pendingPromotion) return;
  if (e.button !== undefined && e.button !== 0) return;

  if (state.activeSkillId) {
    handleSkillSquareTap(r, c);
    return;
  }

  // Check if tapping a legal destination of already-selected piece
  const moveMatch = state.legalMoves.find((m) => m.toR === r && m.toC === c);
  if (moveMatch) {
    e.preventDefault();
    executeBoardMove(moveMatch, true);
    return;
  }

  const piece = engine.board[r][c];
  if (piece && piece.color === engine.turn) {
    if (piece.frozen > 0) {
      showToast('❄️ 빙결 상태인 기물은 이번 턴에 움직일 수 없습니다!');
      return;
    }
    state.selected = { r, c };
    state.legalMoves = engine.getLegalMoves(r, c);
    render();

    // Begin potential drag
    const startX = e.clientX;
    const startY = e.clientY;
    state.drag = {
      fromR: r,
      fromC: c,
      piece,
      startX,
      startY,
      dragging: false,
      hoverSq: null
    };
  } else {
    state.selected = null;
    state.legalMoves = [];
    render();
  }
}

window.addEventListener('pointermove', (e) => {
  if (!state.drag) return;
  const dx = e.clientX - state.drag.startX;
  const dy = e.clientY - state.drag.startY;

  if (!state.drag.dragging && Math.hypot(dx, dy) > 7) {
    state.drag.dragging = true;
    const topColor = state.flipped ? 'w' : 'b';
    const rot = state.tabletop && state.drag.piece.color === topColor ? 'rotated-180' : '';
    elDragGhost.innerHTML = getPieceSVG(state.drag.piece.type, state.drag.piece.color, rot);
    elDragGhost.classList.remove('hidden');
    const srcWrap = elBoard.querySelector(
      `.square[data-r="${state.drag.fromR}"][data-c="${state.drag.fromC}"] .piece-wrap`
    );
    if (srcWrap) srcWrap.classList.add('dragging-source');
  }

  if (state.drag.dragging) {
    elDragGhost.style.left = `${e.clientX}px`;
    elDragGhost.style.top = `${e.clientY}px`;

    const elUnder = document.elementFromPoint(e.clientX, e.clientY)?.closest('.square');
    if (state.drag.hoverSq && state.drag.hoverSq !== elUnder) {
      state.drag.hoverSq.classList.remove('drag-over');
    }
    if (elUnder) {
      elUnder.classList.add('drag-over');
      state.drag.hoverSq = elUnder;
    }
  }
});

window.addEventListener('pointerup', (e) => {
  if (!state.drag) return;
  const dragInfo = state.drag;
  state.drag = null;
  elDragGhost.classList.add('hidden');
  if (dragInfo.hoverSq) dragInfo.hoverSq.classList.remove('drag-over');

  if (!dragInfo.dragging) return;

  const targetSq = document.elementFromPoint(e.clientX, e.clientY)?.closest('.square');
  if (targetSq) {
    const tr = Number(targetSq.dataset.r);
    const tc = Number(targetSq.dataset.c);
    const moveMatch = state.legalMoves.find((m) => m.toR === tr && m.toC === tc);
    if (moveMatch) {
      executeBoardMove(moveMatch, false);
      return;
    }
  }
  render();
});

function executeBoardMove(moveMatch, animateSlide = true) {
  state.selected = null;
  state.legalMoves = [];
  const res = engine.applyMove(moveMatch);
  if (res?.needsPromotion) {
    pushEffectLogs(res.effects);
    render();
    return;
  }
  if (animateSlide && res?.from && res?.to) {
    state.lastAnimateMove = { from: res.from, to: res.to };
  }
  handleMoveResult(res);
}

function handleMoveResult(res) {
  if (!res) return;

  if (res.effects?.length) {
    pushEffectLogs(res.effects);
    for (const fx of res.effects) {
      if (fx.type === 'bounty' && state.timeControl > 0) {
        state.clocks[fx.color] += fx.clockBonus || 15;
      }
    }
    const lastFx = res.effects[res.effects.length - 1];
    showToast(`${lastFx.icon} ${lastFx.text}`, 3100);
    soundFX.augmentTrigger();
  }

  if (engine.gameOver) {
    soundFX.gameOver(engine.gameOver.winner !== 'draw');
    stopTimerLoop();
    render();
    showGameOverModal();
    return;
  }

  if (res.inCheck) soundFX.check();
  else if (res.promo) soundFX.promote();
  else if (res.castle) soundFX.castle();
  else if (res.isCapture) soundFX.capture();
  else soundFX.move();

  if (engine.pendingAugment) {
    setTimeout(() => soundFX.augmentOpen(), 180);
  }

  render();
}

// =========================================================================
// CONTROLS & MODALS
// =========================================================================
document.getElementById('btnFlipBoard').addEventListener('click', () => {
  state.flipped = !state.flipped;
  render();
});

document.getElementById('btnTabletop').addEventListener('click', () => {
  state.tabletop = !state.tabletop;
  document.getElementById('tabletopState').textContent = state.tabletop ? 'ON' : 'OFF';
  render();
});

document.getElementById('btnTheme').addEventListener('click', () => {
  document.body.classList.remove(THEMES[state.themeIndex].cls);
  state.themeIndex = (state.themeIndex + 1) % THEMES.length;
  document.body.classList.add(THEMES[state.themeIndex].cls);
  document.getElementById('themeName').textContent = THEMES[state.themeIndex].label;
});

document.getElementById('btnSound').addEventListener('click', (e) => {
  soundFX.enabled = !soundFX.enabled;
  e.currentTarget.textContent = soundFX.enabled ? '🔊' : '🔇';
});

elRerollBtn.addEventListener('click', () => {
  const res = engine.rerollAugmentDraft();
  if (res) {
    state.pendingAugPickId = null;
    soundFX.augmentOpen();
    if (res.mercSpawned) {
      const mName = res.mercSpawned === 'n' ? '나이트' : '비숍';
      const msg = `🪙 용병 고용 계약! 리롤과 함께 아군 [${mName}] 1기가 본진에 합류했습니다!`;
      showToast(msg, 3200);
      pushEffectLogs([{ icon: '🪙', text: msg }]);
    }
    render();
  }
});

// Sidebar Tabs
document.getElementById('tabMoves').addEventListener('click', (e) => {
  state.sidebarTab = 'moves';
  e.currentTarget.classList.add('active');
  document.getElementById('tabFeed').classList.remove('active');
  elHistory.classList.remove('hidden');
  elFeed.classList.add('hidden');
});

document.getElementById('tabFeed').addEventListener('click', (e) => {
  state.sidebarTab = 'feed';
  e.currentTarget.classList.add('active');
  document.getElementById('tabMoves').classList.remove('active');
  elFeed.classList.remove('hidden');
  elHistory.classList.add('hidden');
});

// New Game Modal
let pendingTime = 0;
let pendingTabletop = false;

document.getElementById('btnNewGame').addEventListener('click', () => {
  pendingTime = state.timeControl;
  pendingTabletop = state.tabletop;
  elNewGameModal.classList.remove('hidden');
});

document.getElementById('btnCancelNewGame').addEventListener('click', () => {
  elNewGameModal.classList.add('hidden');
});

document.querySelectorAll('#timeOptions .pill-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#timeOptions .pill-opt').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    pendingTime = Number(btn.dataset.time);
  });
});

document.querySelectorAll('#tabletopOptions .pill-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#tabletopOptions .pill-opt').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    pendingTabletop = btn.dataset.tabletop === 'on';
  });
});

function startFreshGame() {
  state.timeControl = pendingTime;
  state.tabletop = pendingTabletop;
  document.getElementById('tabletopState').textContent = state.tabletop ? 'ON' : 'OFF';
  state.clocks = { w: state.timeControl, b: state.timeControl };
  state.selected = null;
  state.legalMoves = [];
  state.activeSkillId = null;
  state.skillSource = null;
  state.effectLogs = [];
  engine.reset();
  elNewGameModal.classList.add('hidden');
  elGameOverModal.classList.add('hidden');
  soundFX.augmentOpen();
  startTimerLoop();
  render();
}

document.getElementById('btnStartNewGame').addEventListener('click', startFreshGame);
document.getElementById('btnPlayAgain').addEventListener('click', startFreshGame);
document.getElementById('btnReviewBoard').addEventListener('click', () => {
  elGameOverModal.classList.add('hidden');
});

document.getElementById('btnResign').addEventListener('click', () => {
  if (engine.gameOver) return;
  const loser = engine.turn;
  engine.gameOver = {
    winner: oppColor(loser),
    reason: `${loser === 'w' ? '백' : '흑'} 기권`
  };
  soundFX.gameOver(true);
  stopTimerLoop();
  render();
  showGameOverModal();
});

document.getElementById('btnDraw').addEventListener('click', () => {
  if (engine.gameOver) return;
  engine.gameOver = {
    winner: 'draw',
    reason: '합의 무승부'
  };
  soundFX.gameOver(false);
  stopTimerLoop();
  render();
  showGameOverModal();
});

// 100-Augment Codex Modal
function renderGuideList() {
  const list = document.getElementById('guideList');
  const q = state.guideQuery.trim().toLowerCase();
  const filtered = AUGMENTS.filter((a) => {
    if (state.guideTier !== 'all' && a.tier !== state.guideTier) return false;
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.desc.toLowerCase().includes(q) ||
      (a.category && a.category.toLowerCase().includes(q))
    );
  });

  list.innerHTML = filtered
    .map(
      (a) => `
      <div class="guide-item tier-${a.tier}">
        <div class="guide-item-head">
          <div class="guide-item-title">
            <span>${a.icon}</span>
            <span>${a.name}</span>
          </div>
          <span class="aug-cat-tag">${a.category || AUGMENT_TIERS[a.tier].label}</span>
        </div>
        <p>${a.desc}</p>
      </div>
    `
    )
    .join('');
}

document.getElementById('btnAugmentGuide').addEventListener('click', () => {
  renderGuideList();
  elGuideModal.classList.remove('hidden');
});

document.getElementById('btnCloseGuide').addEventListener('click', () => {
  elGuideModal.classList.add('hidden');
});

document.querySelectorAll('#guideTierTabs .guide-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('#guideTierTabs .guide-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    state.guideTier = tab.dataset.tier;
    renderGuideList();
  });
});

document.getElementById('guideSearch').addEventListener('input', (e) => {
  state.guideQuery = e.target.value;
  renderGuideList();
});

// Initial boot
soundFX.augmentOpen();
render();
