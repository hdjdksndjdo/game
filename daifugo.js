/* =========================================================
   ④ 大富豪 (DAIFUGO PRO) - Step 2 完全版
   革命・8切り・11バック・階段・縛り・スペ3返し・都落ち・カード交換ON/OFF完備
   ========================================================= */
(function() {
  const SUITS = ['♠','♥','♦','♣'];
  // 大富豪の基本強さ: 3(0) .. K(10), A(11), 2(12), JOKER(13)
  const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
  const CLASS_NAMES = ['大富豪','富豪','貧民','大貧民'];

  let root = null;
  let AppRef = null;
  let phase = 'menu'; // 'menu' | 'exchange' | 'play' | 'result'
  let isOnline = false;

  // ローカルルール設定（すべてON/OFF可能）
  let rules = {
    revolution: true,
    eightCut: true,
    elevenBack: true,
    stairs: true,
    shibari: true,
    spade3: true,
    miyako: true,
    exchange: true
  };

  let players = []; // [{ id, name, isCpu, hand:[], prevClass:-1, passed:false }]
  let myIndex = 0;
  let turnIndex = 0;
  let tableCards = [];   // 現在場に出ているカード配列
  let tableType = null;  // 'single'|'pair'|'stairs'
  let tableSuitLock = null; // 縛り中のスート配列
  let lastPlaySuit = null;
  let lastPlayerIdx = -1;
  let isRevolution = false;
  let isElevenBack = false;
  let finishedOrder = [];
  let selectedIds = new Set();
  let exchangeNeeded = 0; // 自分が返す必要のある枚数（大富豪2枚 / 富豪1枚）
  let cpuTimer = null;

  function injectStyle() {
    if (document.getElementById('daifugo-style')) return;
    const st = document.createElement('style');
    st.id = 'daifugo-style';
    st.textContent = `
      .df-wrap { height:100%; display:flex; flex-direction:column; padding:8px; gap:6px; position:relative; background:radial-gradient(circle at 50% 42%, #0c3b28, #05140f 82%); }
      .df-rules-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin:8px 0; }
      .df-rule-toggle {
        display:flex; justify-content:space-between; align-items:center;
        padding:7px 9px; border-radius:7px; background:#090e1a; border:1px solid #334155;
        font-size:11px; font-weight:800; cursor:pointer;
      }
      .df-rule-toggle.on { border-color:#d4af37; color:#ffe680; background:rgba(212,175,55,0.12); }
      .df-opps { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
      .df-opp {
        background:rgba(7,11,20,0.88); border:1px solid #475569; border-radius:8px;
        padding:5px 4px; text-align:center; font-size:11px; font-weight:800;
      }
      .df-opp.turn { border-color:#ffe680; box-shadow:0 0 10px rgba(255,230,128,0.45); }
      .df-opp.passed { opacity:0.5; }
      .df-badges { display:flex; justify-content:center; gap:6px; flex-wrap:wrap; min-height:22px; }
      .df-badge {
        font-size:10px; font-weight:900; padding:2px 8px; border-radius:4px;
        background:rgba(220,38,38,0.85); border:1px solid #ffe680; color:#fff;
      }
      .df-badge.blue { background:rgba(2,132,199,0.85); }
      .df-table {
        flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;
      }
      .df-played { display:flex; justify-content:center; gap:4px; min-height:84px; align-items:center; }
      .df-card {
        width:50px; height:74px; border-radius:6px; background:linear-gradient(180deg,#fff,#f1f5f9);
        border:1.5px solid #cbd5e1; color:#0f172a; font-weight:900; padding:3px 4px;
        display:flex; flex-direction:column; justify-content:space-between; flex-shrink:0;
        box-shadow:0 3px 8px rgba(0,0,0,0.65); transition:transform 0.12s ease; cursor:pointer;
      }
      .df-card.red { color:#dc2626; }
      .df-card.joker { background:linear-gradient(135deg,#450a0a,#1e1b4b); border-color:#f43f5e; color:#ffe680; justify-content:center; align-items:center; }
      .df-hand {
        display:flex; overflow-x:auto; padding:14px 4px 4px; -webkit-overflow-scrolling:touch;
      }
      .df-hand .df-card { margin-left:-12px; }
      .df-hand .df-card:first-child { margin-left:0; }
      .df-hand .df-card.selected {
        transform:translateY(-14px); border:2px solid #ffe680; box-shadow:0 0 14px #ffe680; z-index:5;
      }
      .df-my-box {
        background:rgba(7,11,20,0.92); border:1.5px solid #d4af37; border-radius:10px; padding:8px;
      }
      .df-actions { display:grid; grid-template-columns:1fr 1.4fr 1fr; gap:6px; margin-top:6px; }
      .df-cutin {
        position:absolute; inset:0; z-index:40; pointer-events:none;
        display:flex; align-items:center; justify-content:center;
        opacity:0; transform:scale(0.8); transition:all 0.22s ease;
      }
      .df-cutin.show { opacity:1; transform:scale(1); }
      .df-cutin-bar {
        width:100%; padding:16px 0; text-align:center; font-size:26px; font-weight:900;
        background:linear-gradient(90deg, transparent, rgba(212,175,55,0.96) 20%, rgba(255,230,128,0.98) 50%, rgba(212,175,55,0.96) 80%, transparent);
        color:#1a1000; letter-spacing:2px; box-shadow:0 0 28px rgba(255,230,128,0.8);
      }
    `;
    document.head.appendChild(st);
  }

  function isReversed() {
    return (isRevolution !== isElevenBack);
  }

  function cardPower(c) {
    if (c.isJoker) return 100;
    return isReversed() ? (12 - c.val) : c.val;
  }

  function sortHand(hand) {
    hand.sort((a, b) => cardPower(a) - cardPower(b) || a.suit.localeCompare(b.suit));
  }

  function buildDeck() {
    const deck = [];
    let cid = 1;
    for (const s of SUITS) {
      RANKS.forEach((r, idx) => deck.push({ id: cid++, suit: s, rank: r, val: idx, isJoker: false }));
    }
    deck.push({ id: cid++, suit: 'JK', rank: 'JK', val: 13, isJoker: true });
    deck.push({ id: cid++, suit: 'JK', rank: 'JK', val: 13, isJoker: true });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // 出そうとしているカード配列の妥当性＆種別判定
  function analyzePlay(cards) {
    if (!cards.length) return null;
    const jokers = cards.filter(c => c.isJoker);
    const normals = cards.filter(c => !c.isJoker);

    // 1. 単体または同数字複数（ジョーカーはワイルド）
    if (normals.length === 0 || normals.every(c => c.val === normals[0].val)) {
      const baseVal = normals.length ? cardPower(normals[0]) : 100;
      const suits = normals.map(c => c.suit).sort();
      return { type: cards.length === 1 ? 'single' : 'pair', count: cards.length, power: baseVal, suits, isPureJoker: normals.length === 0 };
    }

    // 2. 階段（同スート3枚以上の連番）
    if (rules.stairs && cards.length >= 3 && normals.length >= 1) {
      const s0 = normals[0].suit;
      if (normals.every(c => c.suit === s0)) {
        const vals = normals.map(c => c.val).sort((a, b) => a - b);
        let gaps = 0;
        let dup = false;
        for (let i = 1; i < vals.length; i++) {
          if (vals[i] === vals[i - 1]) dup = true;
          else gaps += (vals[i] - vals[i - 1] - 1);
        }
        if (!dup && gaps <= jokers.length) {
          const minV = isReversed() ? (12 - vals[vals.length - 1]) : vals[0];
          return { type: 'stairs', count: cards.length, power: minV, suits: [s0], isPureJoker: false };
        }
      }
    }
    return null;
  }

  function canBeatTable(cards) {
    const info = analyzePlay(cards);
    if (!info) return false;
    if (tableCards.length === 0) return true;

    const tbl = analyzePlay(tableCards);
    if (!tbl) return true;

    // スペ3返し
    if (rules.spade3 && tbl.type === 'single' && tbl.isPureJoker && cards.length === 1 && !cards[0].isJoker && cards[0].suit === '♠' && cards[0].rank === '3') {
      return true;
    }

    if (info.type !== tbl.type || info.count !== tbl.count) return false;
    if (info.power <= tbl.power) return false;

    // 縛りチェック
    if (rules.shibari && tableSuitLock && !info.isPureJoker) {
      const ok = tableSuitLock.every(s => info.suits.includes(s));
      if (!ok) return false;
    }
    return true;
  }

  function showCutin(text) {
    const el = root && root.querySelector('#df-cutin');
    if (!el) return;
    el.querySelector('.df-cutin-bar').textContent = text;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1050);
  }

  function startMatch(onlineMode, keepClasses = false) {
    clearTimeout(cpuTimer);
    isOnline = onlineMode;
    tableCards = [];
    tableType = null;
    tableSuitLock = null;
    lastPlaySuit = null;
    lastPlayerIdx = -1;
    isRevolution = false;
    isElevenBack = false;
    selectedIds.clear();

    const prevClasses = keepClasses ? players.map(p => p.prevClass) : [-1, -1, -1, -1];
    players = [];
    if (isOnline && AppRef.net.isHost()) {
      const mems = AppRef.net.getMembers().slice(0, 4);
      mems.forEach((m, i) => players.push({ id: m.peerId, name: m.name, isCpu: false, hand: [], prevClass: prevClasses[i] ?? -1, passed: false }));
      while (players.length < 4) {
        const i = players.length;
        players.push({ id: 'CPU_' + i, name: 'CPU ' + i, isCpu: true, hand: [], prevClass: prevClasses[i] ?? -1, passed: false });
      }
    } else {
      players.push({ id: 'LOCAL', name: AppRef.getData().name, isCpu: false, hand: [], prevClass: prevClasses[0] ?? -1, passed: false });
      players.push({ id: 'CPU_1', name: 'CPU ALPHA', isCpu: true, hand: [], prevClass: prevClasses[1] ?? -1, passed: false });
      players.push({ id: 'CPU_2', name: 'CPU BETA', isCpu: true, hand: [], prevClass: prevClasses[2] ?? -1, passed: false });
      players.push({ id: 'CPU_3', name: 'CPU GAMMA', isCpu: true, hand: [], prevClass: prevClasses[3] ?? -1, passed: false });
    }

    const deck = buildDeck();
    deck.forEach((c, i) => players[i % 4].hand.push(c));
    players.forEach(p => sortHand(p.hand));

    myIndex = players.findIndex(p => p.id === (isOnline ? AppRef.net.getMyPeerId() : 'LOCAL'));
    if (myIndex < 0) myIndex = 0;
    finishedOrder = [];

    // 連戦時のカード交換処理
    if (keepClasses && rules.exchange && players.some(p => p.prevClass === 0)) {
      performAutoTaxAndCheckManual();
    } else {
      beginPlayPhase();
    }
  }

  function performAutoTaxAndCheckManual() {
    const daifugo = players.findIndex(p => p.prevClass === 0);
    const fugo = players.findIndex(p => p.prevClass === 1);
    const hinmin = players.findIndex(p => p.prevClass === 2);
    const daihinmin = players.findIndex(p => p.prevClass === 3);

    // 大貧民→大富豪へ最強2枚自動献上
    if (daifugo >= 0 && daihinmin >= 0) {
      sortHand(players[daihinmin].hand);
      const top2 = players[daihinmin].hand.splice(-2, 2);
      players[daifugo].hand.push(...top2);
      sortHand(players[daifugo].hand);
      // 大富豪がCPUなら最弱2枚を自動返却
      if (players[daifugo].isCpu) {
        const low2 = players[daifugo].hand.splice(0, 2);
        players[daihinmin].hand.push(...low2);
        sortHand(players[daihinmin].hand);
      }
    }
    // 貧民→富豪へ最強1枚自動献上
    if (fugo >= 0 && hinmin >= 0) {
      sortHand(players[hinmin].hand);
      const top1 = players[hinmin].hand.splice(-1, 1);
      players[fugo].hand.push(...top1);
      sortHand(players[fugo].hand);
      if (players[fugo].isCpu) {
        const low1 = players[fugo].hand.splice(0, 1);
        players[hinmin].hand.push(...low1);
        sortHand(players[hinmin].hand);
      }
    }

    // 自分が大富豪(2枚返し)または富豪(1枚返し)なら交換画面へ
    if (myIndex === daifugo) {
      exchangeNeeded = 2;
      phase = 'exchange';
      render();
      return;
    } else if (myIndex === fugo) {
      exchangeNeeded = 1;
      phase = 'exchange';
      render();
      return;
    }
    beginPlayPhase();
  }

  function completeManualExchange() {
    if (selectedIds.size !== exchangeNeeded) {
      AppRef.toast(`${exchangeNeeded}枚選んでください`);
      return;
    }
    const me = players[myIndex];
    const targetClass = me.prevClass === 0 ? 3 : 2;
    const targetIdx = players.findIndex(p => p.prevClass === targetClass);
    const give = me.hand.filter(c => selectedIds.has(c.id));
    me.hand = me.hand.filter(c => !selectedIds.has(c.id));
    if (targetIdx >= 0) {
      players[targetIdx].hand.push(...give);
      sortHand(players[targetIdx].hand);
    }
    selectedIds.clear();
    AppRef.sfx.score();
    beginPlayPhase();
  }

  function beginPlayPhase() {
    phase = 'play';
    // ダイヤの3を持つ人、または大貧民からスタート
    let starter = players.findIndex(p => p.hand.some(c => c.suit === '♦' && c.rank === '3'));
    if (starter < 0) starter = 0;
    turnIndex = starter;
    if (isOnline && AppRef.net.isHost()) syncState();
    render();
    scheduleCpu();
  }

  function clearTable(nextTurnIdx) {
    tableCards = [];
    tableType = null;
    tableSuitLock = null;
    lastPlaySuit = null;
    isElevenBack = false;
    players.forEach(p => { p.passed = false; });
    turnIndex = nextTurnIdx;
    while (players[turnIndex].hand.length === 0) {
      turnIndex = (turnIndex + 1) % 4;
    }
  }

  function playCards(cards, fromNet = false) {
    if (phase !== 'play') return;
    if (!canBeatTable(cards)) {
      AppRef.sfx.hit();
      AppRef.toast('その組み合わせは出せません');
      return;
    }

    const p = players[turnIndex];
    const ids = new Set(cards.map(c => c.id));
    p.hand = p.hand.filter(c => !ids.has(c.id));
    selectedIds.clear();

    const info = analyzePlay(cards);
    const prevTbl = tableCards.length ? analyzePlay(tableCards) : null;

    // 縛り判定
    if (rules.shibari && prevTbl && !info.isPureJoker && !prevTbl.isPureJoker) {
      if (JSON.stringify(prevTbl.suits) === JSON.stringify(info.suits)) {
        tableSuitLock = info.suits;
        showCutin(`${info.suits.join('')} 縛り発生！`);
      }
    }

    // スペ3返し判定
    const isSpade3 = rules.spade3 && prevTbl && prevTbl.type === 'single' && prevTbl.isPureJoker && cards.length === 1 && cards[0].suit === '♠' && cards[0].rank === '3';

    tableCards = cards;
    tableType = info.type;
    lastPlayerIdx = turnIndex;
    AppRef.sfx.flip();

    // 革命判定（4枚以上出し）
    if (rules.revolution && cards.length >= 4) {
      isRevolution = !isRevolution;
      players.forEach(pl => sortHand(pl.hand));
      AppRef.sfx.combo();
      showCutin('革命！REVOLUTION!');
    }

    // 11バック判定
    if (rules.elevenBack && cards.some(c => !c.isJoker && c.rank === 'J')) {
      isElevenBack = !isElevenBack;
      players.forEach(pl => sortHand(pl.hand));
      showCutin('11バック発動！');
    }

    // 8切り判定
    const isEight = rules.eightCut && cards.some(c => !c.isJoker && c.rank === '8');

    // 上がり判定＆都落ち判定
    if (p.hand.length === 0 && !finishedOrder.includes(turnIndex)) {
      finishedOrder.push(turnIndex);
      AppRef.sfx.score();
      // 都落ち：今回1位以外で、前試合の大富豪がまだ残っていたら即大貧民
      if (rules.miyako && finishedOrder.length === 1) {
        const oldKing = players.findIndex(pl => pl.prevClass === 0);
        if (oldKing >= 0 && oldKing !== turnIndex && players[oldKing].hand.length > 0) {
          players[oldKing].hand = [];
          players[oldKing]._miyakoLost = true;
          showCutin(`${players[oldKing].name} 都落ち！`);
        }
      }
    }

    if (checkMatchEnd()) {
      if (isOnline && AppRef.net.isHost()) syncState();
      render();
      return;
    }

    if (isEight || isSpade3) {
      showCutin(isSpade3 ? 'スペ3返し！' : '8切り！');
      clearTable(turnIndex);
    } else {
      advanceTurn();
    }

    if (isOnline && !fromNet) {
      if (AppRef.net.isHost()) syncState();
      else AppRef.net.send({ type: 'df_play_req', cardIds: Array.from(ids) });
    }

    render();
    scheduleCpu();
  }

  function passTurn(fromNet = false) {
    if (phase !== 'play') return;
    if (tableCards.length === 0) {
      AppRef.toast('親なのでカードを出してください');
      return;
    }
    players[turnIndex].passed = true;
    AppRef.sfx.tap();
    advanceTurn();

    if (isOnline && !fromNet) {
      if (AppRef.net.isHost()) syncState();
      else AppRef.net.send({ type: 'df_pass_req' });
    }
    render();
    scheduleCpu();
  }

  function advanceTurn() {
    const active = players.map((_, i) => i).filter(i => players[i].hand.length > 0 && !players[i].passed);
    if (active.length === 0 || (active.length === 1 && active[0] === lastPlayerIdx)) {
      clearTable(lastPlayerIdx >= 0 ? lastPlayerIdx : 0);
      return;
    }
    for (let step = 1; step <= 4; step++) {
      const nxt = (turnIndex + step) % 4;
      if (players[nxt].hand.length > 0 && !players[nxt].passed) {
        turnIndex = nxt;
        if (turnIndex === lastPlayerIdx) clearTable(turnIndex);
        return;
      }
    }
    clearTable(0);
  }

  function checkMatchEnd() {
    const remain = players.map((_, i) => i).filter(i => players[i].hand.length > 0);
    if (remain.length <= 1) {
      if (remain.length === 1) finishedOrder.push(remain[0]);
      // 都落ちした人を最下位に追加
      players.forEach((p, i) => {
        if (p._miyakoLost && !finishedOrder.includes(i)) finishedOrder.push(i);
      });
      finishedOrder.forEach((pIdx, rank) => { players[pIdx].prevClass = rank; });
      phase = 'result';

      const myRank = finishedOrder.indexOf(myIndex);
      const d = AppRef.getData();
      d.stats.totalPlay++;
      if (myRank === 0) {
        d.stats.totalWin++;
        AppRef.sfx.win();
        AppRef.addReward(160, 70, '大富豪！');
      } else if (myRank === 1) {
        AppRef.sfx.score();
        AppRef.addReward(90, 40, '富豪');
      } else {
        AppRef.sfx.lose();
        AppRef.addReward(25, 15, CLASS_NAMES[myRank] || '対局完了');
      }
      AppRef.saveData();
      return true;
    }
    return false;
  }

  function scheduleCpu() {
    clearTimeout(cpuTimer);
    if (phase !== 'play') return;
    if (isOnline && !AppRef.net.isHost()) return;
    const p = players[turnIndex];
    if (!p || !p.isCpu) return;

    cpuTimer = setTimeout(() => {
      sortHand(p.hand);
      // 出せる最小の組み合わせを探す
      if (tableCards.length === 0) {
        // 親：同じ数字のペアがあればペア、なければ最小単体
        const first = p.hand[0];
        const same = p.hand.filter(c => !c.isJoker && c.val === first.val);
        playCards(same.length >= 2 ? same.slice(0, 2) : [first]);
      } else {
        const need = tableCards.length;
        if (need === 1) {
          const found = p.hand.find(c => canBeatTable([c]));
          if (found) playCards([found]); else passTurn();
        } else {
          // 複数枚探索
          let played = false;
          for (let i = 0; i < p.hand.length; i++) {
            const grp = p.hand.filter(c => !c.isJoker && c.val === p.hand[i].val);
            if (grp.length >= need && canBeatTable(grp.slice(0, need))) {
              playCards(grp.slice(0, need));
              played = true;
              break;
            }
          }
          if (!played) passTurn();
        }
      }
    }, 700);
  }

  function syncState() {
    AppRef.net.send({
      type: 'df_sync', phase, rules, players, turnIndex, tableCards, tableType,
      tableSuitLock, lastPlayerIdx, isRevolution, isElevenBack, finishedOrder
    });
  }

  function cardHtml(c, clickable = false) {
    const sel = selectedIds.has(c.id) ? 'selected' : '';
    const clickAttr = clickable ? `onclick="window._df.toggle(${c.id})"` : '';
    if (c.isJoker) {
      return `<div class="df-card joker ${sel}" ${clickAttr}><div style="font-size:10px;">JOKER</div></div>`;
    }
    const isRed = c.suit === '♥' || c.suit === '♦';
    return `
      <div class="df-card ${isRed ? 'red' : ''} ${sel}" ${clickAttr}>
        <div style="font-size:11px; line-height:1;">${c.rank}</div>
        <div style="font-size:18px; text-align:center; line-height:1;">${c.suit}</div>
        <div style="font-size:11px; text-align:right; line-height:1;">${c.rank}</div>
      </div>
    `;
  }

  function render() {
    if (!root) return;
    if (phase === 'menu') {
      const canOnline = AppRef.net.isConnected() && AppRef.net.isHost();
      const ruleDefs = [
        ['revolution','革命 (4枚)'], ['eightCut','8切り'],
        ['elevenBack','11バック'], ['stairs','階段 (3枚〜)'],
        ['shibari','スート縛り'], ['spade3','スペ3返し'],
        ['miyako','都落ち'], ['exchange','連戦カード交換']
      ];
      root.innerHTML = `
        <div class="df-wrap" style="justify-content:center;">
          <div class="gold-panel" style="padding:14px;">
            <div style="text-align:center; font-size:20px; font-weight:900; color:#ffe680;">DAIFUGO PRO</div>
            <div style="text-align:center; font-size:11px; color:#94a3b8; margin-top:2px;">ローカルルールを自由にON/OFF設定</div>
            <div class="df-rules-grid">
              ${ruleDefs.map(([k, lbl]) => `
                <div class="df-rule-toggle ${rules[k] ? 'on' : ''}" onclick="window._df.toggleRule('${k}')">
                  <span>${lbl}</span><span>${rules[k] ? 'ON' : 'OFF'}</span>
                </div>
              `).join('')}
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
              <button class="pro-btn gold" style="padding:13px;" onclick="window._df.start(false, false)">ソロ対戦 (CPU戦)</button>
              <button class="pro-btn blue" style="padding:13px;" ${canOnline ? '' : 'disabled'} onclick="window._df.start(true, false)">オンライン開始</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (phase === 'exchange') {
      const me = players[myIndex];
      root.innerHTML = `
        <div class="df-wrap" style="justify-content:center; gap:12px;">
          <div class="gold-panel" style="padding:16px; text-align:center;">
            <div style="font-size:18px; font-weight:900; color:#ffe680;">カード交換フェーズ</div>
            <div style="font-size:12px; color:#cbd5e1; margin-top:6px;">
              下位から最強カードを受け取りました。<br>不要なカードを <b>${exchangeNeeded}枚</b> 選んで返してください。
            </div>
          </div>
          <div class="df-my-box">
            <div class="df-hand">${me.hand.map(c => cardHtml(c, true)).join('')}</div>
            <button class="pro-btn gold" style="width:100%; margin-top:10px;" onclick="window._df.confirmExchange()">
              選んだ ${selectedIds.size} / ${exchangeNeeded} 枚を返す
            </button>
          </div>
        </div>
      `;
      return;
    }

    if (phase === 'result') {
      const rows = finishedOrder.map((pIdx, r) => `
        <div style="display:flex; justify-content:space-between; padding:8px 10px; border-bottom:1px solid #334155; font-weight:900;">
          <span style="color:${r === 0 ? '#ffe680' : r === 3 ? '#f87171' : '#38bdf8'};">${CLASS_NAMES[r]}</span>
          <span>${players[pIdx].name}</span>
        </div>
      `).join('');
      root.innerHTML = `
        <div class="df-wrap" style="justify-content:center; gap:10px;">
          <div class="gold-panel" style="padding:16px;">
            <div style="text-align:center; font-size:20px; font-weight:900; color:#ffe680; margin-bottom:10px;">MATCH RESULT</div>
            ${rows}
          </div>
          <button class="pro-btn gold" style="padding:13px;" onclick="window._df.start(${isOnline}, true)">
            階級を引き継いで次の試合へ ${rules.exchange ? '(カード交換あり)' : ''}
          </button>
          <button class="pro-btn" onclick="window._df.menu()">ルール設定へ戻る</button>
        </div>
      `;
      return;
    }

    const me = players[myIndex];
    const isMyTurn = (turnIndex === myIndex);

    const oppsHtml = players.map((p, i) => {
      if (i === myIndex) return '';
      const cls = p.prevClass >= 0 ? CLASS_NAMES[p.prevClass] : '平民';
      return `
        <div class="df-opp ${i === turnIndex ? 'turn' : ''} ${p.passed ? 'passed' : ''}">
          <div style="font-size:9px; color:#00e5ff;">${cls}</div>
          <div>${p.name}</div>
          <div style="color:#ffe680;">${p.hand.length === 0 ? 'WIN' : p.hand.length + '枚'} ${p.passed ? '(PASS)' : ''}</div>
        </div>
      `;
    }).join('');

    const badges = [];
    if (isRevolution) badges.push('<span class="df-badge">革命中</span>');
    if (isElevenBack) badges.push('<span class="df-badge">11バック中</span>');
    if (tableSuitLock) badges.push(`<span class="df-badge blue">${tableSuitLock.join('')} 縛り</span>`);

    root.innerHTML = `
      <div class="df-wrap">
        <div class="df-opps">${oppsHtml}</div>
        <div class="df-badges">${badges.join('')}</div>
        <div class="df-table">
          <div style="font-size:12px; font-weight:900; color:${isMyTurn ? '#ffe680' : '#94a3b8'};">
            ${isMyTurn ? 'あなたの手番です' : `${players[turnIndex].name} の思考中...`}
          </div>
          <div class="df-played">
            ${tableCards.length ? tableCards.map(c => cardHtml(c, false)).join('') : '<span style="color:rgba(255,255,255,0.35); font-weight:900;">場札なし（親）</span>'}
          </div>
        </div>
        <div class="df-my-box">
          <div class="df-hand">${me.hand.map(c => cardHtml(c, true)).join('') || '<span style="color:#4ade80; font-weight:900;">上がり！観戦中...</span>'}</div>
          <div class="df-actions">
            <button class="pro-btn" ${isMyTurn && tableCards.length ? '' : 'disabled'} onclick="window._df.pass()">パス</button>
            <button class="pro-btn gold" ${isMyTurn ? '' : 'disabled'} onclick="window._df.play()">カードを出す</button>
            <button class="pro-btn blue" onclick="window._df.sort()">並び替え</button>
          </div>
        </div>
        <div class="df-cutin" id="df-cutin"><div class="df-cutin-bar"></div></div>
      </div>
    `;
  }

  function onNetMessage(msg) {
    if (!root) return;
    if (msg.type === 'df_sync') {
      phase = msg.phase;
      rules = msg.rules;
      players = msg.players;
      turnIndex = msg.turnIndex;
      tableCards = msg.tableCards;
      tableType = msg.tableType;
      tableSuitLock = msg.tableSuitLock;
      lastPlayerIdx = msg.lastPlayerIdx;
      isRevolution = msg.isRevolution;
      isElevenBack = msg.isElevenBack;
      finishedOrder = msg.finishedOrder;
      isOnline = true;
      myIndex = players.findIndex(p => p.id === AppRef.net.getMyPeerId());
      if (myIndex < 0) myIndex = 0;
      render();
    } else if (msg.type === 'df_play_req' && AppRef.net.isHost()) {
      const p = players[turnIndex];
      const idSet = new Set(msg.cardIds);
      const cards = p.hand.filter(c => idSet.has(c.id));
      playCards(cards, true);
      syncState();
    } else if (msg.type === 'df_pass_req' && AppRef.net.isHost()) {
      passTurn(true);
      syncState();
    }
  }

  window._df = {
    toggleRule: k => { AppRef.sfx.tap(); rules[k] = !rules[k]; render(); },
    start: (online, keep) => { AppRef.sfx.tap(); startMatch(online, keep); },
    toggle: id => {
      AppRef.sfx.tap();
      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      render();
    },
    play: () => {
      if (turnIndex !== myIndex) return;
      const cards = players[myIndex].hand.filter(c => selectedIds.has(c.id));
      if (!cards.length) { AppRef.toast('カードを選んでください'); return; }
      playCards(cards, false);
    },
    pass: () => { if (turnIndex === myIndex) passTurn(false); },
    sort: () => { AppRef.sfx.flip(); sortHand(players[myIndex].hand); render(); },
    confirmExchange: () => completeManualExchange(),
    menu: () => { AppRef.sfx.tap(); clearTimeout(cpuTimer); phase = 'menu'; render(); }
  };

  App.registerGame('daifugo', {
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
