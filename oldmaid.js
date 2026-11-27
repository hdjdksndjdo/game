/* =========================================================
   ③ ババ抜き / じじ抜き (OLD MAID PRO) - Step 2 完全版
   絵文字不使用・リアルタイムカーソル同期対応
   ========================================================= */
(function() {
  const SUITS = ['♠','♥','♦','♣'];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

  let root = null;
  let AppRef = null;
  let phase = 'menu'; // 'menu' | 'play' | 'result'
  let gameType = 'baba'; // 'baba' | 'jiji'
  let isOnline = false;
  let players = []; // [{ id, name, isCpu, hand:[], rank:0 }]
  let myIndex = 0;
  let turnIndex = 0;
  let hoverIdx = -1; // 相手のカード上のカーソル位置
  let finishedOrder = [];
  let cpuTimer = null;

  function injectStyle() {
    if (document.getElementById('oldmaid-style')) return;
    const st = document.createElement('style');
    st.id = 'oldmaid-style';
    st.textContent = `
      .om-wrap { height:100%; display:flex; flex-direction:column; padding:10px; gap:8px; position:relative; background:radial-gradient(circle at 50% 45%, #0c3b28, #061712 80%); }
      .om-opps { display:flex; justify-content:space-around; gap:6px; }
      .om-opp-chip {
        flex:1; background:rgba(7,11,20,0.85); border:1px solid #475569; border-radius:8px;
        padding:6px 4px; text-align:center; font-size:11px; font-weight:800;
      }
      .om-opp-chip.turn { border-color:#ffe680; box-shadow:0 0 10px rgba(255,230,128,0.45); }
      .om-opp-chip.done { opacity:0.5; border-color:#22c55e; }
      .om-draw-zone {
        flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
        gap:10px; position:relative;
      }
      .om-status-bar {
        background:rgba(0,0,0,0.72); border:1px solid #d4af37; border-radius:20px;
        padding:5px 14px; font-size:12px; font-weight:900; color:#ffe680;
      }
      .om-fan {
        display:flex; justify-content:center; align-items:flex-end;
        padding:12px 6px; max-width:100%; overflow-x:auto;
      }
      .om-card {
        width:54px; height:78px; border-radius:7px; flex-shrink:0;
        margin-left:-14px; position:relative; cursor:pointer;
        transition:transform 0.14s ease, box-shadow 0.14s ease;
        display:flex; flex-direction:column; justify-content:space-between; padding:4px 5px;
        font-weight:900; box-shadow:-2px 3px 8px rgba(0,0,0,0.65);
      }
      .om-card:first-child { margin-left:0; }
      .om-card.back {
        background:repeating-linear-gradient(45deg, #1e293b, #1e293b 5px, #0f172a 5px, #0f172a 10px);
        border:2px solid #d4af37;
      }
      .om-card.back::after {
        content:'PRO'; position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
        font-size:10px; letter-spacing:1px; color:rgba(255,230,128,0.45);
      }
      .om-card.back.hovered {
        transform:translateY(-14px) scale(1.06);
        border-color:#00e5ff; box-shadow:0 0 16px #00e5ff; z-index:5;
      }
      .om-card.front {
        background:linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%);
        border:1.5px solid #cbd5e1; color:#0f172a;
      }
      .om-card.front.red { color:#dc2626; }
      .om-card.front.joker {
        background:linear-gradient(135deg, #450a0a, #1e1b4b);
        border:2px solid #f43f5e; color:#ffe680; align-items:center; justify-content:center;
      }
      .om-my-area {
        background:rgba(7,11,20,0.88); border:1.5px solid #d4af37; border-radius:10px;
        padding:8px; display:flex; flex-direction:column; gap:8px;
      }
      .om-actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
      .om-joker-cut {
        position:absolute; inset:0; z-index:40; pointer-events:none;
        display:flex; align-items:center; justify-content:center;
        background:radial-gradient(circle, rgba(220,38,38,0.65), transparent 70%);
        opacity:0; transition:opacity 0.2s ease;
      }
      .om-joker-cut.show { opacity:1; }
      .om-joker-banner {
        width:100%; padding:16px 0; text-align:center; font-size:30px; font-weight:900;
        background:linear-gradient(90deg, transparent, #dc2626 25%, #991b1b 75%, transparent);
        color:#ffe680; letter-spacing:4px; border-top:2px solid #ffe680; border-bottom:2px solid #ffe680;
      }
    `;
    document.head.appendChild(st);
  }

  function buildDeck(type) {
    const deck = [];
    for (const s of SUITS) for (const r of RANKS) deck.push({ s, r, key: r });
    if (type === 'baba') {
      deck.push({ s: 'JK', r: 'JOKER', key: 'JOKER' });
    } else {
      // じじ抜き：ランダムに1枚抜く
      const rem = Math.floor(Math.random() * deck.length);
      deck.splice(rem, 1);
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function stripPairs(hand) {
    const counts = {};
    const kept = [];
    for (const c of hand) {
      if (counts[c.key]) {
        // ペア成立で消去
        const idx = kept.findIndex(k => k.key === c.key);
        if (idx >= 0) kept.splice(idx, 1);
        counts[c.key] = 0;
      } else {
        counts[c.key] = 1;
        kept.push(c);
      }
    }
    return kept;
  }

  function getTargetIndex(fromIdx) {
    // 次の手札があるプレイヤー（右隣）から引く
    for (let step = 1; step < players.length; step++) {
      const idx = (fromIdx + step) % players.length;
      if (players[idx].hand.length > 0) return idx;
    }
    return -1;
  }

  function setupGame(type, onlineMode) {
    clearTimeout(cpuTimer);
    gameType = type;
    isOnline = onlineMode;
    phase = 'play';
    finishedOrder = [];
    hoverIdx = -1;

    players = [];
    if (isOnline && AppRef.net.isHost()) {
      const members = AppRef.net.getMembers().slice(0, 4);
      members.forEach(m => players.push({ id: m.peerId, name: m.name, isCpu: false, hand: [] }));
      while (players.length < 4) {
        players.push({ id: 'CPU_' + players.length, name: 'CPU ' + players.length, isCpu: true, hand: [] });
      }
    } else {
      players.push({ id: 'LOCAL', name: AppRef.getData().name, isCpu: false, hand: [] });
      players.push({ id: 'CPU_1', name: 'CPU ALPHA', isCpu: true, hand: [] });
      players.push({ id: 'CPU_2', name: 'CPU BETA', isCpu: true, hand: [] });
      players.push({ id: 'CPU_3', name: 'CPU GAMMA', isCpu: true, hand: [] });
    }

    const deck = buildDeck(type);
    deck.forEach((c, i) => players[i % players.length].hand.push(c));
    players.forEach(p => { p.hand = stripPairs(p.hand); });

    myIndex = players.findIndex(p => p.id === (isOnline ? AppRef.net.getMyPeerId() : 'LOCAL'));
    if (myIndex < 0) myIndex = 0;
    turnIndex = 0;
    checkFinishedPlayers();

    if (isOnline && AppRef.net.isHost()) syncState();
    render();
    scheduleCpuIfNeeded();
  }

  function checkFinishedPlayers() {
    players.forEach((p, idx) => {
      if (p.hand.length === 0 && !finishedOrder.includes(idx)) {
        finishedOrder.push(idx);
      }
    });
    const alive = players.map((_, i) => i).filter(i => players[i].hand.length > 0);
    if (alive.length <= 1) {
      if (alive.length === 1 && !finishedOrder.includes(alive[0])) finishedOrder.push(alive[0]);
      phase = 'result';
      const myRank = finishedOrder.indexOf(myIndex) + 1;
      const d = AppRef.getData();
      d.stats.totalPlay++;
      if (myRank === 1) {
        d.stats.totalWin++;
        AppRef.sfx.win();
        AppRef.addReward(120, 50, '1位上がり！');
      } else if (myRank < players.length) {
        AppRef.sfx.score();
        AppRef.addReward(50, 25, `${myRank}位上がり`);
      } else {
        AppRef.sfx.lose();
        AppRef.addReward(15, 10, 'ババ残り');
      }
      AppRef.saveData();
      return true;
    }
    // 現在ターンの人が既に上がっていれば次へ
    while (players[turnIndex].hand.length === 0) {
      turnIndex = (turnIndex + 1) % players.length;
    }
    return false;
  }

  function showJokerCutin() {
    const el = root && root.querySelector('#om-joker-cut');
    if (!el) return;
    AppRef.sfx.hit();
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 900);
  }

  function executeDraw(cardIndex, fromNet = false) {
    if (phase !== 'play') return;
    const targetIdx = getTargetIndex(turnIndex);
    if (targetIdx < 0) return;
    const target = players[targetIdx];
    const drawer = players[turnIndex];
    if (cardIndex < 0 || cardIndex >= target.hand.length) cardIndex = 0;

    const picked = target.hand.splice(cardIndex, 1)[0];
    drawer.hand.push(picked);
    drawer.hand = stripPairs(drawer.hand);
    hoverIdx = -1;

    if (picked.key === 'JOKER' && turnIndex === myIndex) showJokerCutin();
    else AppRef.sfx.flip();

    const ended = checkFinishedPlayers();
    if (!ended) {
      turnIndex = (turnIndex + 1) % players.length;
      while (players[turnIndex].hand.length === 0) {
        turnIndex = (turnIndex + 1) % players.length;
      }
    }

    if (isOnline && !fromNet) {
      if (AppRef.net.isHost()) syncState();
      else AppRef.net.send({ type: 'om_draw_req', cardIndex });
    }

    render();
    if (!ended) scheduleCpuIfNeeded();
  }

  function scheduleCpuIfNeeded() {
    clearTimeout(cpuTimer);
    if (phase !== 'play') return;
    if (isOnline && !AppRef.net.isHost()) return;
    const cur = players[turnIndex];
    if (cur && cur.isCpu) {
      cpuTimer = setTimeout(() => {
        const tgt = getTargetIndex(turnIndex);
        if (tgt >= 0) {
          const rIdx = Math.floor(Math.random() * players[tgt].hand.length);
          executeDraw(rIdx, false);
        }
      }, 750);
    }
  }

  function syncState() {
    AppRef.net.send({
      type: 'om_sync',
      gameType, phase, players, turnIndex, finishedOrder
    });
  }

  function renderCardFace(c) {
    if (c.key === 'JOKER') {
      return `<div class="om-card front joker"><div style="font-size:11px; letter-spacing:1px;">JOKER</div></div>`;
    }
    const isRed = c.s === '♥' || c.s === '♦';
    return `
      <div class="om-card front ${isRed ? 'red' : ''}">
        <div style="font-size:12px; line-height:1;">${c.r}</div>
        <div style="font-size:20px; text-align:center; line-height:1;">${c.s}</div>
        <div style="font-size:12px; text-align:right; line-height:1;">${c.r}</div>
      </div>
    `;
  }

  function render() {
    if (!root) return;
    if (phase === 'menu') {
      const canOnline = AppRef.net.isConnected() && AppRef.net.isHost();
      root.innerHTML = `
        <div class="om-wrap" style="justify-content:center; gap:12px;">
          <div class="gold-panel" style="padding:18px; text-align:center;">
            <div style="font-size:11px; color:#00e5ff; letter-spacing:2px; font-weight:900;">CARD PSYCHOLOGY BATTLE</div>
            <div style="font-size:22px; font-weight:900; color:#ffe680; margin-top:4px;">ババ抜き / じじ抜き</div>
            <div style="font-size:11px; color:#94a3b8; margin-top:6px;">オンライン時は相手が迷っているカーソル位置もリアルタイム同期</div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="pro-btn gold" style="padding:14px;" onclick="window._om.start('baba', false)">ババ抜き (ソロ)</button>
            <button class="pro-btn blue" style="padding:14px;" onclick="window._om.start('jiji', false)">じじ抜き (ソロ)</button>
          </div>
          <button class="pro-btn green" style="padding:14px;" ${canOnline ? '' : 'disabled'} onclick="window._om.start('baba', true)">
            オンライン ババ抜き開始 ${canOnline ? '' : '(ホストのみ起動可)'}
          </button>
          <button class="pro-btn" style="padding:13px;" ${canOnline ? '' : 'disabled'} onclick="window._om.start('jiji', true)">
            オンライン じじ抜き開始
          </button>
        </div>
      `;
      return;
    }

    if (phase === 'result') {
      const rows = finishedOrder.map((pIdx, r) => `
        <div style="display:flex; justify-content:space-between; padding:8px 10px; border-bottom:1px solid #334155; font-weight:900;">
          <span style="color:${r === 0 ? '#ffe680' : r === finishedOrder.length - 1 ? '#f87171' : '#fff'};">${r + 1}位</span>
          <span>${players[pIdx].name}</span>
          <span style="font-size:11px; color:#94a3b8;">${r === finishedOrder.length - 1 ? 'LOSE' : 'WIN'}</span>
        </div>
      `).join('');
      root.innerHTML = `
        <div class="om-wrap" style="justify-content:center; gap:12px;">
          <div class="gold-panel" style="padding:16px;">
            <div style="text-align:center; font-size:20px; font-weight:900; color:#ffe680; margin-bottom:10px;">MATCH RESULT</div>
            ${rows}
          </div>
          <button class="pro-btn gold" style="padding:13px;" onclick="window._om.start('${gameType}', ${isOnline})">もう一度遊ぶ</button>
          <button class="pro-btn" onclick="window._om.menu()">メニューへ戻る</button>
        </div>
      `;
      return;
    }

    const isMyTurn = (turnIndex === myIndex);
    const targetIdx = getTargetIndex(turnIndex);
    const target = targetIdx >= 0 ? players[targetIdx] : null;
    const me = players[myIndex];

    const oppsHtml = players.map((p, i) => {
      if (i === myIndex) return '';
      return `
        <div class="om-opp-chip ${i === turnIndex ? 'turn' : ''} ${p.hand.length === 0 ? 'done' : ''}">
          <div>${p.name}</div>
          <div style="color:#ffe680; font-size:13px; margin-top:2px;">${p.hand.length === 0 ? 'WIN' : p.hand.length + '枚'}</div>
        </div>
      `;
    }).join('');

    const targetCardsHtml = target ? target.hand.map((_, idx) => `
      <div class="om-card back ${hoverIdx === idx ? 'hovered' : ''}"
           onpointerenter="window._om.hover(${idx})"
           onclick="window._om.pick(${idx})"></div>
    `).join('') : '';

    const myCardsHtml = me.hand.map(c => renderCardFace(c)).join('');

    root.innerHTML = `
      <div class="om-wrap">
        <div class="om-opps">${oppsHtml}</div>
        <div class="om-draw-zone">
          <div class="om-status-bar">
            ${isMyTurn ? `あなたの番：${target ? target.name : ''} から1枚引いてください` : `${players[turnIndex].name} がカードを選んでいます...`}
          </div>
          <div class="om-fan">${targetCardsHtml}</div>
        </div>
        <div class="om-my-area">
          <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800; color:#94a3b8;">
            <span>あなたの手札（${me.hand.length}枚）</span>
            <span style="color:#ffe680;">${gameType === 'baba' ? 'ババ抜き' : 'じじ抜き'}</span>
          </div>
          <div class="om-fan" style="padding:4px 2px;">${myCardsHtml || '<span style="color:#4ade80; font-weight:900;">上がり！観戦中...</span>'}</div>
          <div class="om-actions">
            <button class="pro-btn" onclick="window._om.shuffle()">手札シャッフル</button>
            <button class="pro-btn red" onclick="window._om.menu()">メニュー</button>
          </div>
        </div>
        <div class="om-joker-cut" id="om-joker-cut"><div class="om-joker-banner">JOKER!!</div></div>
      </div>
    `;
  }

  function onNetMessage(msg) {
    if (!root) return;
    if (msg.type === 'om_sync') {
      gameType = msg.gameType;
      phase = msg.phase;
      players = msg.players;
      turnIndex = msg.turnIndex;
      finishedOrder = msg.finishedOrder;
      isOnline = true;
      myIndex = players.findIndex(p => p.id === AppRef.net.getMyPeerId());
      if (myIndex < 0) myIndex = 0;
      render();
    } else if (msg.type === 'om_hover') {
      hoverIdx = msg.idx;
      render();
    } else if (msg.type === 'om_draw_req' && AppRef.net.isHost()) {
      executeDraw(msg.cardIndex, true);
      syncState();
    }
  }

  window._om = {
    start: (type, online) => { AppRef.sfx.tap(); setupGame(type, online); },
    hover: idx => {
      if (turnIndex !== myIndex) return;
      hoverIdx = idx;
      if (isOnline) AppRef.net.send({ type: 'om_hover', idx, _relay: true });
      const cards = root.querySelectorAll('.om-draw-zone .om-card.back');
      cards.forEach((el, i) => el.classList.toggle('hovered', i === idx));
    },
    pick: idx => {
      if (turnIndex !== myIndex) return;
      executeDraw(idx, false);
    },
    shuffle: () => {
      AppRef.sfx.flip();
      const h = players[myIndex].hand;
      for (let i = h.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [h[i], h[j]] = [h[j], h[i]];
      }
      render();
    },
    menu: () => { AppRef.sfx.tap(); clearTimeout(cpuTimer); phase = 'menu'; render(); }
  };

  App.registerGame('oldmaid', {
    mount(el, app) {
      root = el;
      AppRef = app;
      injectStyle();
      AppRef.net.onMessage(onNetMessage);
      phase = 'menu';
      render();
    },
    unmount() {
      clearTimeout(cpuTimer);
      if (AppRef) AppRef.net.offMessage(onNetMessage);
      root = null;
    }
  });
})();
