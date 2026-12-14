import { AUGMENTS, AUGMENT_TIERS, getAugmentById } from './augments.js';
import { AugmentChessEngine, FILES, oppColor } from './engine.js';
import { soundFX } from './sound.js';

// Clean Staunton-style SVG pieces (crisp on any tablet/retina screen)
function getPieceSVG(type, color) {
  const fill = color === 'w' ? '#ffffff' : '#1f2937';
  const stroke = color === 'w' ? '#1f2937' : '#f3f4f6';
  const detail = color === 'w' ? '#1f2937' : '#e5e7eb';

  const shapes = {
    p: `<circle cx="22.5" cy="14" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
        <path d="M16 22c0-2 3-3.5 6.5-3.5S29 20 29 22l-2 10H18l-2-10z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="12" y="33" width="21" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`,
    r: `<path d="M11 10h4v4h4v-4h7v4h4v-4h4v7l-3 3v12l3 3v3H11v-3l3-3V20l-3-3v-7z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="14" y1="20" x2="31" y2="20" stroke="${detail}" stroke-width="1.8"/>`,
    n: `<path d="M14 36h18v-4l-2-12c0-6-4-10-10-11l-2 3-5 3 2 4 4-1-3 7 3 2c-3 2-5 5-5 9z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="20" cy="16" r="1.4" fill="${detail}"/>
        <rect x="12" y="34" width="21" height="4" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`,
    b: `<circle cx="22.5" cy="8.5" r="2.5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <path d="M22.5 11.5c-5 4-7.5 9-6.5 15.5l-2 5h17l-2-5c1-6.5-1.5-11.5-6.5-15.5z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="19" y1="18" x2="26" y2="25" stroke="${detail}" stroke-width="2"/>
        <rect x="12" y="33" width="21" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`,
    q: `<circle cx="9" cy="14" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="15.5" cy="10" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="22.5" cy="8.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="29.5" cy="10" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="36" cy="14" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M10 16l4 16h17l4-16-6 7-6.5-11-6.5 11-6-7z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="12" y="33" width="21" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`,
    k: `<path d="M22.5 6v8M18.5 10h8" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M14 32c-3-4-4-9-2-13 2-3.5 6-4 10.5-1.5C27 15 31 15.5 33 19c2 4 1 9-2 13H14z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="12" y="33" width="21" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`
  };

  return `<svg viewBox="0 0 45 45" class="piece-svg ${color === 'b' && state.tabletop ? 'rotated-180' : ''}">${shapes[type]}</svg>`;
}

const CAPTURED_UNICODE = {
  p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚'
};

const THEMES = ['theme-green', 'theme-wood', 'theme-blue'];

const engine = new AugmentChessEngine();

const state = {
  selected: null,
  legalMoves: [],
  tabletop: false,
  themeIndex: 0,
  timeControl: 0, // seconds; 0 = unlimited
  clocks: { w: 0, b: 0 },
  timerId: null,
  lastTick: null,
  toastTimeout: null,
  skillMode: null, // null | 'flash_pick' | 'flash_dest' | 'swap_pick'
  skillSource: null
};

// DOM refs
const elBoard = document.getElementById('board');
const elToast = document.getElementById('toastBanner');
const elHistory = document.getElementById('moveHistory');
const elStatus = document.getElementById('gameStatusText');
const elRound = document.getElementById('roundLabel');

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

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function showToast(msg, duration = 2600) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(state.toastTimeout);
  state.toastTimeout = setTimeout(() => {
    elToast.classList.add('hidden');
  }, duration);
}

function formatClock(sec) {
  if (state.timeControl === 0) return '∞';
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
  }, 200);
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

function renderBoard() {
  elBoard.innerHTML = '';
  const lastMove = engine.history[engine.history.length - 1];
  const checkW = engine.isInCheck('w');
  const checkB = engine.isInCheck('b');
  const kingW = engine.findKing('w');
  const kingB = engine.findKing('b');

  // Skill highlight targets
  const skillTargets = new Set();
  if (state.skillMode === 'flash_dest' && state.skillSource) {
    const { r, c } = state.skillSource;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !engine.board[nr][nc]) {
        skillTargets.add(`${nr},${nc}`);
      }
    }
  } else if (state.skillMode === 'swap_pick') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = engine.board[r][c];
        if (p && p.color === engine.turn && (p.type === 'r' || p.type === 'n')) {
          skillTargets.add(`${r},${c}`);
        }
      }
    }
  } else if (state.skillMode === 'pawn_swap_pick') {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = engine.board[r][c];
        if (p && p.color === engine.turn && p.type === 'p') {
          skillTargets.add(`${r},${c}`);
        }
      }
    }
  }

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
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
        (checkB && kingB && kingB.r === r && kingB.c === c)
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

      // Coordinates
      if (c === 0) {
        const rankSpan = document.createElement('span');
        rankSpan.className = 'coord-rank';
        rankSpan.textContent = 8 - r;
        sq.appendChild(rankSpan);
      }
      if (r === 7) {
        const fileSpan = document.createElement('span');
        fileSpan.className = 'coord-file';
        fileSpan.textContent = FILES[c];
        sq.appendChild(fileSpan);
      }

      const piece = engine.board[r][c];
      if (piece) {
        sq.innerHTML += getPieceSVG(piece.type, piece.color);
      }

      // Legal move dots / rings
      const moveMatch = state.legalMoves.find((m) => m.toR === r && m.toC === c);
      if (moveMatch) {
        const ind = document.createElement('div');
        ind.className = piece || moveMatch.enPassantCapture ? 'capture-ring' : 'move-dot';
        sq.appendChild(ind);
      }

      sq.addEventListener('click', () => handleSquareClick(r, c));
      elBoard.appendChild(sq);
    }
  }
}

function renderPlayerBars() {
  const adv = engine.getMaterialAdvantage();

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

    if (c === 'b') {
      bar.classList.toggle('rotated-180', state.tabletop);
    }

    // Captured pieces
    capEl.innerHTML = engine.captured[c]
      .map((t) => `<span>${CAPTURED_UNICODE[t]}</span>`)
      .join('');

    if (adv[c] > 0) {
      advEl.textContent = `+${adv[c]}`;
      advEl.classList.remove('hidden');
    } else {
      advEl.classList.add('hidden');
    }

    // Augment slots
    augEl.innerHTML = '';
    for (const augId of engine.augments[c]) {
      const aug = getAugmentById(augId);
      if (!aug) continue;
      const chip = document.createElement('button');
      chip.className = `aug-chip tier-${aug.tier}`;
      chip.textContent = aug.icon;
      chip.title = `${aug.name}: ${aug.desc}`;
      chip.addEventListener('click', () => {
        showToast(`${aug.icon} ${aug.name}: ${aug.desc}`, 3200);
      });
      augEl.appendChild(chip);
    }

    // Active skill buttons
    skillEl.innerHTML = '';
    const st = engine.augmentState[c];
    if (engine.hasAugment(c, 'flash')) {
      const btn = document.createElement('button');
      btn.className = `skill-btn ${
        engine.turn === c && (state.skillMode === 'flash_pick' || state.skillMode === 'flash_dest')
          ? 'active'
          : ''
      }`;
      btn.disabled = !engine.canUseFlash(c);
      btn.textContent = st.flashCooldown > 0 ? `✨ ${st.flashCooldown}턴` : '✨ 점멸';
      btn.addEventListener('click', () => toggleSkill('flash_pick'));
      skillEl.appendChild(btn);
    }
    if (engine.hasAugment(c, 'teleport_swap')) {
      const btn = document.createElement('button');
      btn.className = `skill-btn ${
        engine.turn === c && state.skillMode === 'swap_pick' ? 'active' : ''
      }`;
      btn.disabled = !engine.canUseSwap(c);
      btn.textContent = st.swapCooldown > 0 ? `🔄 ${st.swapCooldown}턴` : '🔄 변환';
      btn.addEventListener('click', () => toggleSkill('swap_pick'));
      skillEl.appendChild(btn);
    }
    if (engine.hasAugment(c, 'pawn_swap')) {
      const btn = document.createElement('button');
      btn.className = `skill-btn ${
        engine.turn === c && state.skillMode === 'pawn_swap_pick' ? 'active' : ''
      }`;
      btn.disabled = !engine.canUsePawnSwap(c);
      btn.textContent = st.pawnSwapCooldown > 0 ? `🥷 ${st.pawnSwapCooldown}턴` : '🥷 발걸음';
      btn.addEventListener('click', () => toggleSkill('pawn_swap_pick'));
      skillEl.appendChild(btn);
    }
    if (engine.hasAugment(c, 'holy_nova')) {
      const btn = document.createElement('button');
      btn.className = 'skill-btn';
      btn.disabled = !engine.canUseHolyNova(c);
      btn.textContent = st.holyNovaCooldown > 0 ? `☀️ ${st.holyNovaCooldown}턴` : '☀️ 폭발';
      btn.addEventListener('click', () => {
        const removed = engine.executeHolyNova();
        if (removed > 0) {
          soundFX.augmentTrigger();
          showToast(`☀️ 신성 폭발! 킹 주변 적 기물 ${removed}기 제거!`);
          state.selected = null;
          state.legalMoves = [];
          render();
          if (engine.gameOver) {
            stopTimerLoop();
            showGameOverModal();
          }
        } else {
          showToast('☀️ 킹 주변 8칸에 제거할 적 기물이 없습니다.');
        }
      });
      skillEl.appendChild(btn);
    }
  }

  updateClocksUI();
}

function renderSidebar() {
  const turnLabel = engine.turn === 'w' ? '백 (Player 1)' : '흑 (Player 2)';
  if (engine.gameOver) {
    elStatus.textContent =
      engine.gameOver.winner === 'draw'
        ? `무승부 (${engine.gameOver.reason})`
        : `${engine.gameOver.winner === 'w' ? '백' : '흑'} 승리! (${engine.gameOver.reason})`;
  } else if (engine.bonusMoveMode === 'executioner') {
    elStatus.textContent = `${turnLabel} 처형자 추가 이동!`;
  } else if (engine.bonusMoveMode === 'double_action') {
    elStatus.textContent = `${turnLabel} 더블 액션 2번째 이동!`;
  } else if (engine.isInCheck(engine.turn)) {
    elStatus.textContent = `⚠️ ${turnLabel} 체크 상태!`;
  } else {
    elStatus.textContent = `${turnLabel}의 차례입니다.`;
  }

  const currentRound = Math.min(engine.turnCounts.w, engine.turnCounts.b) + 1;
  const nextAugIn = 6 - (engine.turnCounts[engine.turn] % 6);
  const allPicked = engine.augments[engine.turn].length >= 4;
  elRound.textContent = allPicked
    ? `${currentRound}턴 · 증강 완료`
    : `${currentRound}턴 · 다음 증강까지 ${nextAugIn}턴`;

  // Move history
  elHistory.innerHTML = '';
  for (let i = 0; i < engine.history.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const wMove = engine.history[i];
    const bMove = engine.history[i + 1];

    const numEl = document.createElement('div');
    numEl.className = 'move-num';
    numEl.textContent = `${moveNum}.`;
    elHistory.appendChild(numEl);

    const wEl = document.createElement('div');
    wEl.className = `move-cell ${i === engine.history.length - 1 ? 'latest' : ''}`;
    wEl.textContent = wMove.san;
    elHistory.appendChild(wEl);

    const bEl = document.createElement('div');
    bEl.className = `move-cell ${i + 1 === engine.history.length - 1 ? 'latest' : ''}`;
    bEl.textContent = bMove ? bMove.san : '';
    elHistory.appendChild(bEl);
  }
  elHistory.scrollTop = elHistory.scrollHeight;
}

function renderAugmentModal() {
  if (!engine.pendingAugment) {
    elAugModal.classList.add('hidden');
    return;
  }

  const { color, choices } = engine.pendingAugment;
  elAugModal.classList.remove('hidden');
  elAugModalCard.classList.toggle('rotated-180', state.tabletop && color === 'b');
  elAugPlayerBadge.textContent =
    color === 'w' ? '백 (Player 1) 증강 선택' : '흑 (Player 2) 증강 선택';

  elRerollCount.textContent = engine.rerolls[color];
  elRerollBtn.disabled = engine.rerolls[color] <= 0;

  elAugChoices.innerHTML = '';
  for (const aug of choices) {
    const tierInfo = AUGMENT_TIERS[aug.tier];
    const card = document.createElement('button');
    card.className = `aug-card tier-${aug.tier}`;
    card.innerHTML = `
      <span class="aug-tier-tag">${tierInfo.badge}</span>
      <div class="aug-card-icon">${aug.icon}</div>
      <div class="aug-card-title">${aug.name}</div>
      <div class="aug-card-desc">${aug.desc}</div>
    `;
    card.addEventListener('click', () => {
      const res = engine.pickAugment(aug.id);
      soundFX.augmentPick(aug.tier);
      if (res?.effects?.length) {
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
  elPromoModal.classList.remove('hidden');
  elPromoModalCard.classList.toggle('rotated-180', state.tabletop && color === 'b');
  elPromoChoices.innerHTML = '';

  for (const type of ['q', 'r', 'b', 'n']) {
    const btn = document.createElement('button');
    btn.className = 'promo-btn';
    btn.innerHTML = getPieceSVG(type, color);
    btn.addEventListener('click', () => {
      const res = engine.completePromotion(type);
      handleMoveResult(res);
    });
    elPromoModalCard.querySelector('.promo-grid').appendChild(btn);
  }
}

function showGameOverModal() {
  if (!engine.gameOver) return;
  const { winner, reason } = engine.gameOver;
  document.getElementById('gameOverIcon').textContent = winner === 'draw' ? '🤝' : '🏆';
  document.getElementById('gameOverTitle').textContent =
    winner === 'draw' ? '무승부!' : winner === 'w' ? '백 (Player 1) 승리!' : '흑 (Player 2) 승리!';
  document.getElementById('gameOverReason').textContent = reason;
  elGameOverModal.classList.remove('hidden');
}

function render() {
  renderBoard();
  renderPlayerBars();
  renderSidebar();
  renderAugmentModal();
  renderPromoModal();
}

function toggleSkill(mode) {
  if (state.skillMode === mode || (mode === 'flash_pick' && state.skillMode === 'flash_dest')) {
    state.skillMode = null;
    state.skillSource = null;
  } else {
    state.skillMode = mode;
    state.skillSource = null;
    state.selected = null;
    state.legalMoves = [];
    showToast(
      mode === 'flash_pick'
        ? '✨ 점멸: 이동시킬 내 기물을 선택하세요.'
        : mode === 'pawn_swap_pick'
        ? '🥷 그림자 발걸음: 킹과 바꿀 내 폰을 선택하세요.'
        : '🔄 위치 변환: 킹과 바꿀 룩 또는 나이트를 선택하세요.'
    );
  }
  render();
}

function handleSquareClick(r, c) {
  if (engine.gameOver || engine.pendingAugment || engine.pendingPromotion) return;

  // Handle Active Skills
  if (state.skillMode === 'flash_pick') {
    const p = engine.board[r][c];
    if (p && p.color === engine.turn) {
      state.skillSource = { r, c };
      state.skillMode = 'flash_dest';
      render();
    }
    return;
  }

  if (state.skillMode === 'flash_dest') {
    const { r: fr, c: fc } = state.skillSource;
    if (engine.executeFlash(fr, fc, r, c)) {
      soundFX.augmentTrigger();
      showToast('✨ 점멸 발동! 이제 정상 턴을 진행하세요.');
      state.skillMode = null;
      state.skillSource = null;
      render();
    } else {
      const p = engine.board[r][c];
      if (p && p.color === engine.turn) {
        state.skillSource = { r, c };
        render();
      } else {
        state.skillMode = null;
        state.skillSource = null;
        render();
      }
    }
    return;
  }

  if (state.skillMode === 'swap_pick') {
    if (engine.executeSwap(r, c)) {
      soundFX.augmentTrigger();
      showToast('🔄 위치 변환 완료! 킹과 기물이 자리를 바꿨습니다.');
    }
    state.skillMode = null;
    state.skillSource = null;
    render();
    return;
  }

  if (state.skillMode === 'pawn_swap_pick') {
    if (engine.executePawnSwap(r, c)) {
      soundFX.augmentTrigger();
      showToast('🥷 그림자 발걸음 완료! 킹과 폰이 자리를 바꿨습니다.');
    }
    state.skillMode = null;
    state.skillSource = null;
    render();
    return;
  }

  // Normal Move Selection
  const moveMatch = state.legalMoves.find((m) => m.toR === r && m.toC === c);
  if (moveMatch) {
    state.selected = null;
    state.legalMoves = [];
    const res = engine.applyMove(moveMatch);
    if (res?.needsPromotion) {
      render();
      return;
    }
    handleMoveResult(res);
    return;
  }

  const piece = engine.board[r][c];
  if (piece && piece.color === engine.turn) {
    state.selected = { r, c };
    state.legalMoves = engine.getLegalMoves(r, c);
  } else {
    state.selected = null;
    state.legalMoves = [];
  }
  render();
}

function handleMoveResult(res) {
  if (!res) return;

  if (res.effects?.length) {
    for (const fx of res.effects) {
      if (fx.type === 'bounty' && state.timeControl > 0) {
        state.clocks[fx.color] += 15;
      }
    }
    const lastFx = res.effects[res.effects.length - 1];
    showToast(`${lastFx.icon} ${lastFx.text}`, 3000);
    soundFX.augmentTrigger();
  }

  if (engine.gameOver) {
    soundFX.gameOver(true);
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

// UI Button Listeners
document.getElementById('btnTabletop').addEventListener('click', () => {
  state.tabletop = !state.tabletop;
  document.getElementById('tabletopState').textContent = state.tabletop ? 'ON' : 'OFF';
  render();
});

document.getElementById('btnTheme').addEventListener('click', () => {
  document.body.classList.remove(THEMES[state.themeIndex]);
  state.themeIndex = (state.themeIndex + 1) % THEMES.length;
  document.body.classList.add(THEMES[state.themeIndex]);
});

document.getElementById('btnSound').addEventListener('click', (e) => {
  soundFX.enabled = !soundFX.enabled;
  e.currentTarget.textContent = soundFX.enabled ? '🔊 소리' : '🔇 음소거';
});

elRerollBtn.addEventListener('click', () => {
  if (engine.rerollAugmentDraft()) {
    soundFX.augmentOpen();
    renderAugmentModal();
  }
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
  state.skillMode = null;
  state.skillSource = null;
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

// Augment Guide Modal
document.getElementById('btnAugmentGuide').addEventListener('click', () => {
  const list = document.getElementById('guideList');
  list.innerHTML = AUGMENTS.map(
    (a) => `
    <div class="guide-item tier-${a.tier}">
      <div class="guide-item-head">
        <span>${a.icon}</span>
        <span>${a.name}</span>
      </div>
      <p>${a.desc}</p>
    </div>
  `
  ).join('');
  elGuideModal.classList.remove('hidden');
});

document.getElementById('btnCloseGuide').addEventListener('click', () => {
  elGuideModal.classList.add('hidden');
});

// Initial render
soundFX.augmentOpen();
render();
