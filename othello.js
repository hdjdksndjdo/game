/* =========================================================
   ② オセロ (REVERSI PRO) - Step 1 完全版
   ========================================================= */
(function() {
  const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  // 盤面評価テーブル（Lv.3 つよいAI用）
  const WEIGHTS = [
    [120,-20, 20,  5,  5, 20,-20,120],
    [-20,-40, -5, -5, -5, -5,-40,-20],
    [ 20, -5, 15,  3,  3, 15, -5, 20],
    [  5, -5,  3,  3,  3,  3, -5,  5],
    [  5, -5,  3,  3,  3,  3, -5,  5],
    [ 20, -5, 15,  3,  3, 15, -5, 20],
    [-20,-40, -5, -5, -5, -5,-40,-20],
    [120,-20, 20,  5,  5, 20,-20,120]
  ];

  let root = null;
  let AppRef = null;
  let board = [];
  let turn = 1;        // 1:黒, 2:白
  let mode = 'menu';   // 'menu' | 'cpu1' | 'cpu2' | 'cpu3' | 'local2p' | 'online'
  let myColor = 1;     // online時 ホスト=1(黒), ゲスト=2(白)
  let showGuide = true;
  let historyStack = [];
  let gameOver = false;
  let aiTimer = null;
  let lastMove = null;
  let flippingSet = new Set();

  function injectStyle() {
    if (document.getElementById('othello-style')) return;
    const st = document.createElement('style');
    st.id = 'othello-style';
    st.textContent = `
      .oth-wrap { height:100%; display:flex; flex-direction:column; padding:10px; gap:8px; position:relative; }
      .oth-menu { flex:1; display:flex; flex-direction:column; justify-content:center; gap:10px; padding:10px; }
      .oth-vs { padding:8px 10px; }
      .oth-vs-row { display:flex; justify-content:space-between; align-items:center; font-weight:900; font-size:13px; }
      .oth-score-num { font-size:22px; color:#ffe680; }
      .oth-gauge { height:10px; border-radius:6px; background:#050811; border:1px solid #d4af37; overflow:hidden; display:flex; margin-top:6px; }
      .oth-g-black { background:linear-gradient(90deg,#ef4444,#f97316); transition:width 0.35s ease; }
      .oth-g-white { background:linear-gradient(90deg,#38bdf8,#2563eb); transition:width 0.35s ease; }
      .oth-turn-banner { text-align:center; font-size:12px; font-weight:900; color:#00e5ff; letter-spacing:1px; }
      .oth-board-wrap { flex:1; display:flex; align-items:center; justify-content:center; min-height:0; }
      .oth-board {
        width:min(94vw, 420px, 56vh);
        aspect-ratio:1/1;
        display:grid;
        grid-template-columns:repeat(8,1fr);
        background:linear-gradient(145deg,#0d5c3b,#073b25);
        border:3px solid #d4af37;
        border-radius:8px;
        box-shadow:0 0 24px rgba(0,0,0,0.8), inset 0 0 18px rgba(0,0,0,0.5);
        padding:3px;
        gap:2px;
      }
      .oth-cell {
        background:rgba(16,120,76,0.65);
        border:1px solid rgba(212,175,55,0.28);
        border-radius:3px;
        position:relative;
        display:flex;
        align-items:center;
        justify-content:center;
        cursor:pointer;
      }
      .oth-cell.last { box-shadow:inset 0 0 0 2px #ffe680; }
      .oth-disc {
        width:82%; height:82%; border-radius:50%;
        transition:transform 0.28s ease;
        box-shadow:0 3px 6px rgba(0,0,0,0.75);
      }
      .oth-disc.b { background:radial-gradient(circle at 32% 30%, #4b5563, #090d16 70%); border:1px solid #64748b; }
      .oth-disc.w { background:radial-gradient(circle at 32% 30%, #ffffff, #cbd5e1 75%); border:1px solid #fff; }
      .oth-disc.flipping { transform:rotateY(180deg) scale(1.1); box-shadow:0 0 14px #ffe680; }
      .oth-guide {
        width:28%; height:28%; border-radius:50%;
        background:#00e5ff;
        box-shadow:0 0 10px #00e5ff;
        opacity:0.85;
      }
      .oth-actions { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; padding-bottom:6px; }
      .oth-cutin {
        position:absolute; inset:0; pointer-events:none;
        display:flex; align-items:center; justify-content:center;
        z-index:30; opacity:0; transform:scale(0.7);
        transition:all 0.25s ease;
      }
      .oth-cutin.show { opacity:1; transform:scale(1); }
      .oth-cutin-box {
        background:linear-gradient(90deg, transparent, rgba(212,175,55,0.95) 20%, rgba(255,230,128,0.98) 50%, rgba(212,175,55,0.95) 80%, transparent);
        width:100%; padding:14px 0; text-align:center;
        font-size:26px; font-weight:900; color:#1a1000;
        text-shadow:0 1px 0 rgba(255,255,255,0.7);
        box-shadow:0 0 30px rgba(255,230,128,0.8);
      }
    `;
    document.head.appendChild(st);
  }

  function initBoard() {
    board = Array.from({ length: 8 }, () => Array(8).fill(0));
    board[3][3] = 2; board[3][4] = 1;
    board[4][3] = 1; board[4][4] = 2;
    turn = 1;
    historyStack = [];
    gameOver = false;
    lastMove = null;
    flippingSet.clear();
  }

  function getFlips(bd, r, c, color) {
    if (bd[r][c] !== 0) return [];
    const opp = color === 1 ? 2 : 1;
    const total = [];
    for (const [dr, dc] of DIRS) {
      let nr = r + dr, nc = c + dc;
      const line = [];
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && bd[nr][nc] === opp) {
        line.push([nr, nc]);
        nr += dr; nc += dc;
      }
      if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && bd[nr][nc] === color) {
        total.push(...line);
      }
    }
    return total;
  }

  function getValidMoves(bd, color) {
    const res = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const fl = getFlips(bd, r, c, color);
        if (fl.length > 0) res.push({ r, c, flips: fl });
      }
    }
    return res;
  }

  function countDiscs(bd) {
    let b = 0, w = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (bd[r][c] === 1) b++;
      else if (bd[r][c] === 2) w++;
    }
    return { b, w };
  }

  function showCutin(text) {
    const el = root.querySelector('#oth-cutin');
    if (!el) return;
    el.querySelector('.oth-cutin-box').textContent = text;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1100);
  }

  function applyMove(r, c, fromNetwork = false) {
    if (gameOver) return;
    const flips = getFlips(board, r, c, turn);
    if (flips.length === 0) return;

    if (mode.startsWith('cpu') && turn === 1) {
      historyStack.push({
        board: board.map(row => row.slice()),
        turn
      });
    }

    board[r][c] = turn;
    flippingSet.clear();
    flips.forEach(([fr, fc]) => {
      board[fr][fc] = turn;
      flippingSet.add(fr + ',' + fc);
    });
    lastMove = [r, c];

    if (flips.length >= 5) {
      AppRef.sfx.combo();
      showCutin(`⚡ ${flips.length}枚返し！COMBO!`);
    } else {
      AppRef.sfx.flip();
    }

    if (mode === 'online' && !fromNetwork) {
      AppRef.net.send({ type: 'oth_move', r, c, _relay: true });
    }

    const next = turn === 1 ? 2 : 1;
    const nextMoves = getValidMoves(board, next);
    const curMoves = getValidMoves(board, turn);

    if (nextMoves.length > 0) {
      turn = next;
    } else if (curMoves.length > 0) {
      showCutin(next === 1 ? '黒 PASS!' : '白 PASS!');
    } else {
      finishGame();
    }

    renderGame();

    if (!gameOver && mode.startsWith('cpu') && turn === 2) {
      clearTimeout(aiTimer);
      aiTimer = setTimeout(runCPU, 520);
    }
  }

  function runCPU() {
    if (gameOver || turn !== 2) return;
    const moves = getValidMoves(board, 2);
    if (moves.length === 0) return;

    let chosen = moves[0];
    if (mode === 'cpu1') {
      chosen = moves[Math.floor(Math.random() * moves.length)];
    } else if (mode === 'cpu2') {
      moves.sort((a, b) => b.flips.length - a.flips.length);
      chosen = moves[0];
    } else {
      // Lv.3 つよい：評価テーブル＋相手の応手最小化（2手先読み）
      let bestScore = -1e9;
      for (const m of moves) {
        const sim = board.map(row => row.slice());
        sim[m.r][m.c] = 2;
        m.flips.forEach(([fr, fc]) => sim[fr][fc] = 2);
        const oppMoves = getValidMoves(sim, 1);
        let score = WEIGHTS[m.r][m.c] + m.flips.length * 2 - oppMoves.length * 6;
        for (const om of oppMoves) {
          if ((om.r === 0 || om.r === 7) && (om.c === 0 || om.c === 7)) score -= 90;
        }
        if (score > bestScore) { bestScore = score; chosen = m; }
      }
    }
    applyMove(chosen.r, chosen.c);
  }

  function finishGame(resignLoser = null) {
    gameOver = true;
    const { b, w } = countDiscs(board);
    const d = AppRef.getData();
    d.stats.totalPlay++;

    let resultTitle = '';
    let isWin = false;
    let isDraw = false;

    if (resignLoser) {
      const winnerColor = resignLoser === 1 ? 2 : 1;
      isWin = (mode === 'local2p') ? true : (winnerColor === myColor);
      resultTitle = winnerColor === 1 ? '⚫ 黒の勝利（投了）' : '⚪ 白の勝利（投了）';
    } else if (b === w) {
      isDraw = true;
      resultTitle = `引き分け (${b} - ${w})`;
    } else {
      const winnerColor = b > w ? 1 : 2;
      isWin = (mode === 'local2p') ? true : (winnerColor === myColor);
      resultTitle = winnerColor === 1 ? `🏆 黒の勝利！ (${b} - ${w})` : `🏆 白の勝利！ (${b} - ${w})`;
    }

    if (mode !== 'local2p') {
      if (isDraw) {
        d.stats.othello.draw++;
        AppRef.addReward(40, 25, '引き分け');
      } else if (isWin) {
        d.stats.totalWin++;
        d.stats.othello.win++;
        d.stats.othello.streak++;
        if (d.stats.othello.streak > d.stats.othello.maxStreak) d.stats.othello.maxStreak = d.stats.othello.streak;
        AppRef.sfx.win();
        const bonus = mode === 'online' ? 150 : (mode === 'cpu3' ? 120 : 80);
        AppRef.addReward(bonus, 60, '勝利報酬');
      } else {
        d.stats.othello.lose++;
        d.stats.othello.streak = 0;
        AppRef.sfx.lose();
        AppRef.addReward(20, 15, '参加報酬');
      }
    } else {
      AppRef.sfx.win();
      AppRef.addReward(30, 20, '2P対局完了');
    }

    AppRef.saveData();
    showCutin(resultTitle);
    renderGame();
  }

  function startMode(selectedMode, fromNet = false) {
    AppRef.sfx.tap();
    mode = selectedMode;
    myColor = (mode === 'online' && !AppRef.net.isHost()) ? 2 : 1;
    initBoard();
    if (mode === 'online' && !fromNet) {
      AppRef.net.send({ type: 'oth_start', _relay: true });
    }
    renderGame();
  }

  function renderMenu() {
    const canOnline = AppRef.net.isConnected();
    root.innerHTML = `
      <div class="oth-wrap">
        <div class="oth-menu">
          <div class="gold-panel" style="padding:16px; text-align:center;">
            <div style="font-size:38px;">⚫⚪</div>
            <div style="font-size:20px; font-weight:900; color:#ffe680; margin-top:4px;">REVERSI PRO</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:4px;">モードを選んで対局スタート</div>
          </div>
          <button class="pro-btn gold" style="padding:14px;" ${canOnline ? '' : 'disabled'} onclick="window._oth.start('online')">
            📡 オンライン対戦 ${canOnline ? '(接続中・即開始！)' : '(ロビーで部屋接続が必要)'}
          </button>
          <button class="pro-btn green" style="padding:13px;" onclick="window._oth.start('local2p')">👥 2P ローカル対戦（1台で交互）</button>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px;">
            <button class="pro-btn" onclick="window._oth.start('cpu1')">🤖 CPU<br>よわい</button>
            <button class="pro-btn blue" onclick="window._oth.start('cpu2')">🤖 CPU<br>ふつう</button>
            <button class="pro-btn red" onclick="window._oth.start('cpu3')">🔥 CPU<br>つよい</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderGame() {
    if (mode === 'menu') { renderMenu(); return; }
    const { b, w } = countDiscs(board);
    const total = Math.max(1, b + w);
    const bPct = Math.round((b / total) * 100);
    const valid = getValidMoves(board, turn);
    const validMap = new Set(valid.map(m => m.r + ',' + m.c));
    const canTap = !gameOver && (
      mode === 'local2p' ||
      (mode.startsWith('cpu') && turn === 1) ||
      (mode === 'online' && turn === myColor)
    );

    const p1Name = mode === 'online' ? (myColor === 1 ? AppRef.getData().name : 'RIVAL') : (mode === 'local2p' ? 'PLAYER 1' : AppRef.getData().name);
    const p2Name = mode === 'online' ? (myColor === 2 ? AppRef.getData().name : 'RIVAL') : (mode === 'local2p' ? 'PLAYER 2' : 'CPU ' + mode.toUpperCase());

    let cellsHtml = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const v = board[r][c];
        const key = r + ',' + c;
        const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;
        const isFlip = flippingSet.has(key);
        let inner = '';
        if (v === 1) inner = `<div class="oth-disc b ${isFlip ? 'flipping' : ''}"></div>`;
        else if (v === 2) inner = `<div class="oth-disc w ${isFlip ? 'flipping' : ''}"></div>`;
        else if (showGuide && canTap && validMap.has(key)) inner = `<div class="oth-guide"></div>`;
        cellsHtml += `<div class="oth-cell ${isLast ? 'last' : ''}" onclick="window._oth.tap(${r},${c})">${inner}</div>`;
      }
    }

    const turnMsg = gameOver
      ? '対局終了！下のボタンから再戦できます'
      : (turn === 1 ? `⚫ ${p1Name} の手番` : `⚪ ${p2Name} の手番`);

    root.innerHTML = `
      <div class="oth-wrap">
        <div class="gold-panel oth-vs">
          <div class="oth-vs-row">
            <div>⚫ ${p1Name} <span class="oth-score-num">${b}</span></div>
            <div style="color:#d4af37; font-size:15px;">VS</div>
            <div><span class="oth-score-num">${w}</span> ${p2Name} ⚪</div>
          </div>
          <div class="oth-gauge">
            <div class="oth-g-black" style="width:${bPct}%"></div>
            <div class="oth-g-white" style="width:${100 - bPct}%"></div>
          </div>
        </div>
        <div class="oth-turn-banner">${turnMsg}</div>
        <div class="oth-board-wrap">
          <div class="oth-board">${cellsHtml}</div>
        </div>
        <div class="oth-actions">
          <button class="pro-btn" onclick="window._oth.toggleGuide()">ガイド:${showGuide ? 'ON' : 'OFF'}</button>
          ${gameOver
            ? `<button class="pro-btn gold" onclick="window._oth.start('${mode}')">🔄 再戦</button>`
            : (mode.startsWith('cpu')
              ? `<button class="pro-btn blue" ${historyStack.length ? '' : 'disabled'} onclick="window._oth.undo()">↩ 待った</button>`
              : `<button class="pro-btn" onclick="window._oth.menu()">メニュー</button>`)
          }
          <button class="pro-btn red" ${gameOver ? 'onclick="window._oth.menu()"' : 'onclick="window._oth.resign()"'}>${gameOver ? 'メニュー' : '🏳️ 投了'}</button>
        </div>
        <div class="oth-cutin" id="oth-cutin"><div class="oth-cutin-box"></div></div>
      </div>
    `;
  }

  function onNetMessage(msg) {
    if (!root) return;
    if (msg.type === 'oth_start') startMode('online', true);
    if (msg.type === 'oth_move' && mode === 'online') applyMove(msg.r, msg.c, true);
    if (msg.type === 'oth_resign' && mode === 'online' && !gameOver) finishGame(msg.loserColor);
  }

  window._oth = {
    start: m => startMode(m, false),
    tap: (r, c) => {
      if (gameOver) return;
      if (mode.startsWith('cpu') && turn !== 1) return;
      if (mode === 'online' && turn !== myColor) return;
      applyMove(r, c, false);
    },
    toggleGuide: () => { AppRef.sfx.tap(); showGuide = !showGuide; renderGame(); },
    undo: () => {
      if (!historyStack.length || gameOver) return;
      AppRef.sfx.tap();
      const prev = historyStack.pop();
      board = prev.board;
      turn = prev.turn;
      lastMove = null;
      flippingSet.clear();
      renderGame();
    },
    resign: () => {
      if (gameOver) return;
      AppRef.sfx.tap();
      const loser = mode === 'online' ? myColor : turn;
      if (mode === 'online') AppRef.net.send({ type: 'oth_resign', loserColor: loser, _relay: true });
      finishGame(loser);
    },
    menu: () => { AppRef.sfx.tap(); clearTimeout(aiTimer); mode = 'menu'; renderMenu(); }
  };

  App.registerGame('othello', {
    mount(el, app) {
      root = el;
      AppRef = app;
      injectStyle();
      AppRef.net.onMessage(onNetMessage);
      mode = 'menu';
      renderMenu();
    },
    unmount() {
      clearTimeout(aiTimer);
      if (AppRef) AppRef.net.offMessage(onNetMessage);
      root = null;
    }
  });
})();
