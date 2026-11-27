/* =========================================================
   ⑤ フラッピーバード (FLAPPY ARENA) - Step 1 完全版
   ========================================================= */
(function() {
  const THEMES = [
    { name:'ナイター球場', sky1:'#0a1630', sky2:'#1e3a5f', pipe:'#16a34a', pipeHi:'#4ade80', ground:'#14532d' },
    { name:'サイバーネオン', sky1:'#090418', sky2:'#2e1065', pipe:'#0284c7', pipeHi:'#38bdf8', ground:'#1e1b4b' },
    { name:'夕暮れスタジアム', sky1:'#451a03', sky2:'#c2410c', pipe:'#ca8a04', pipeHi:'#fde047', ground:'#3f2e18' }
  ];
  const SKINS = [
    { name:'ゴールド鳥', emoji:'🐦', ring:'#ffe680' },
    { name:'野球ボール', emoji:'⚾', ring:'#ffffff' },
    { name:'王冠キング', emoji:'👑', ring:'#f59e0b' }
  ];

  let root = null;
  let AppRef = null;
  let canvas = null;
  let ctx = null;
  let rafId = null;

  // ゲーム状態
  let mode = 'solo'; // 'solo' | 'online'
  let state = 'ready'; // 'ready' | 'playing' | 'dead'
  let birdY = 240, birdVy = 0;
  let pipes = [];
  let score = 0;
  let frame = 0;
  let seed = 12345;
  let speed = 2.6;
  let cutinText = '';
  let cutinTimer = 0;

  // オンラインゴースト管理: peerId -> { y, alive, score, name, avatar }
  const ghosts = new Map();
  let syncTick = 0;

  // 確定乱数（オンライン全員が同じ土管配置になる）
  function seededRand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  function injectStyle() {
    if (document.getElementById('flappy-style')) return;
    const st = document.createElement('style');
    st.id = 'flappy-style';
    st.textContent = `
      .flp-wrap { height:100%; display:flex; flex-direction:column; position:relative; background:#050811; }
      .flp-hud {
        display:flex; justify-content:space-between; align-items:center;
        padding:6px 10px; background:rgba(10,15,28,0.92); border-bottom:1px solid #d4af37;
        font-size:12px; font-weight:800; gap:6px;
      }
      .flp-canvas-box { flex:1; position:relative; overflow:hidden; touch-action:none; }
      #flp-canvas { width:100%; height:100%; display:block; }
      .flp-overlay {
        position:absolute; inset:0; display:flex; flex-direction:column;
        align-items:center; justify-content:center; padding:18px;
        background:rgba(4,7,14,0.58); z-index:10; gap:10px;
      }
      .flp-overlay.hidden { display:none; }
      .flp-row { display:flex; gap:8px; width:100%; max-width:340px; }
    `;
    document.head.appendChild(st);
  }

  function resetRun(newSeed, runMode) {
    mode = runMode;
    seed = newSeed;
    birdY = 230;
    birdVy = 0;
    pipes = [];
    score = 0;
    frame = 0;
    speed = 2.7;
    cutinText = '';
    cutinTimer = 0;
    state = 'playing';
    ghosts.clear();
    if (mode === 'online') {
      AppRef.net.getMembers().forEach(m => {
        if (m.peerId !== AppRef.net.getMyPeerId()) {
          ghosts.set(m.peerId, { y: 230, alive: true, score: 0, name: m.name, avatar: m.avatar });
        }
      });
    }
    const ov = root.querySelector('#flp-overlay');
    if (ov) ov.classList.add('hidden');
  }

  function flap() {
    if (state !== 'playing') return;
    birdVy = -6.7;
    AppRef.sfx.jump();
  }

  function die() {
    if (state === 'dead') return;
    state = 'dead';
    AppRef.sfx.hit();

    const d = AppRef.getData();
    d.stats.totalPlay++;
    d.stats.flappy.play++;
    let isNewRecord = false;
    if (score > d.stats.flappy.best) {
      d.stats.flappy.best = score;
      isNewRecord = true;
    }

    if (mode === 'online') {
      AppRef.net.send({ type: 'flp_state', y: birdY, alive: false, score, _relay: true });
      checkOnlineWinner();
    } else {
      const coinGain = Math.min(120, 10 + score * 4);
      const xpGain = Math.min(80, 10 + score * 3);
      AppRef.addReward(coinGain, xpGain, isNewRecord ? '🏆 NEW RECORD!' : 'スコア報酬');
    }
    AppRef.saveData();
    showOverlay(isNewRecord ? `🏆 NEW RECORD! スコア: ${score}` : `GAME OVER  スコア: ${score}`);
  }

  function checkOnlineWinner() {
    if (mode !== 'online') return;
    let aliveGhosts = 0;
    ghosts.forEach(g => { if (g.alive) aliveGhosts++; });
    if (state === 'playing' && aliveGhosts === 0 && ghosts.size > 0) {
      // 自分が最後まで生き残った！
      state = 'dead';
      const d = AppRef.getData();
      d.stats.totalWin++;
      d.stats.flappy.onlineWin++;
      AppRef.sfx.win();
      AppRef.addReward(150, 70, '👑 オンライン優勝！');
      AppRef.saveData();
      showOverlay(`👑 SURVIVAL WINNER! (スコア: ${score})`);
    }
  }

  function showOverlay(msg) {
    const ov = root.querySelector('#flp-overlay');
    if (!ov) return;
    const canOnline = AppRef.net.isConnected();
    const d = AppRef.getData();
    const th = THEMES[d.flappyTheme % THEMES.length];
    const sk = SKINS[d.flappySkin % SKINS.length];

    ov.innerHTML = `
      <div class="gold-panel" style="padding:16px; width:100%; max-width:340px; text-align:center;">
        <div style="font-size:18px; font-weight:900; color:#ffe680;">${msg}</div>
        <div style="font-size:12px; color:#94a3b8; margin-top:4px;">自己ベスト: ${d.stats.flappy.best}</div>
      </div>
      <div class="flp-row">
        <button class="pro-btn gold" style="flex:1; padding:13px;" onclick="window._flp.startSolo()">🎮 ソロで飛ぶ</button>
        <button class="pro-btn blue" style="flex:1; padding:13px;" ${canOnline ? '' : 'disabled'} onclick="window._flp.startOnline()">📡 全員同時戦</button>
      </div>
      <div class="flp-row">
        <button class="pro-btn" style="flex:1;" onclick="window._flp.nextTheme()">🏟️ ${th.name}</button>
        <button class="pro-btn" style="flex:1;" onclick="window._flp.nextSkin()">${sk.emoji} ${sk.name}</button>
      </div>
    `;
    ov.classList.remove('hidden');
  }

  function loop() {
    if (!canvas || !ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const d = AppRef.getData();
    const th = THEMES[d.flappyTheme % THEMES.length];
    const sk = SKINS[d.flappySkin % SKINS.length];

    // 背景
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, th.sky1);
    grad.addColorStop(1, th.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 照明スポットライト風装飾
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.arc(W * 0.2, 40, 60, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.8, 40, 60, 0, Math.PI * 2); ctx.fill();

    const groundY = H - 46;

    if (state === 'playing') {
      frame++;
      birdVy += 0.34;
      birdY += birdVy;

      // 土管生成（一定間隔）
      if (frame % 92 === 1) {
        const gap = Math.max(118, 152 - Math.floor(score / 10) * 6);
        const topH = 55 + Math.floor(seededRand() * (groundY - gap - 110));
        pipes.push({ x: W + 30, topH, gap, passed: false });
      }

      // 土管移動＆判定
      const bx = W * 0.28;
      const br = 15;
      for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= speed;
        if (!p.passed && p.x + 26 < bx) {
          p.passed = true;
          score++;
          AppRef.sfx.score();
          if (score % 10 === 0) {
            speed = Math.min(4.8, speed + 0.25);
            cutinText = `🔥 ${score} COMBO! SPEED UP!`;
            cutinTimer = 70;
            AppRef.sfx.combo();
          }
        }
        // 衝突判定
        if (bx + br > p.x && bx - br < p.x + 52) {
          if (birdY - br < p.topH || birdY + br > p.topH + p.gap) {
            die();
          }
        }
        if (p.x < -70) pipes.splice(i, 1);
      }

      if (birdY + br >= groundY || birdY - br < 0) die();

      // オンライン位置同期（10フレームごと）
      if (mode === 'online' && ++syncTick % 8 === 0) {
        AppRef.net.send({ type: 'flp_state', y: Math.round(birdY), alive: true, score, _relay: true });
      }
    }

    // 土管描画
    pipes.forEach(p => {
      ctx.fillStyle = th.pipe;
      ctx.strokeStyle = th.pipeHi;
      ctx.lineWidth = 2;
      // 上土管
      ctx.fillRect(p.x, 0, 52, p.topH);
      ctx.strokeRect(p.x, 0, 52, p.topH);
      ctx.fillRect(p.x - 4, p.topH - 18, 60, 18);
      ctx.strokeRect(p.x - 4, p.topH - 18, 60, 18);
      // 下土管
      const botY = p.topH + p.gap;
      ctx.fillRect(p.x, botY, 52, groundY - botY);
      ctx.strokeRect(p.x, botY, 52, groundY - botY);
      ctx.fillRect(p.x - 4, botY, 60, 18);
      ctx.strokeRect(p.x - 4, botY, 60, 18);
    });

    // 地面
    ctx.fillStyle = th.ground;
    ctx.fillRect(0, groundY, W, 46);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, groundY, W, 3);

    // ライバルゴースト描画
    if (mode === 'online') {
      const bx = W * 0.28;
      ghosts.forEach(g => {
        if (!g.alive) return;
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.avatar || '👻', bx, g.y);
        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = '#00e5ff';
        ctx.fillText(g.name, bx, g.y - 20);
        ctx.restore();
      });
    }

    // 自機描画
    const bx = W * 0.28;
    ctx.save();
    ctx.translate(bx, birdY);
    ctx.rotate(Math.max(-0.5, Math.min(0.8, birdVy * 0.08)));
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = sk.ring;
    ctx.stroke();
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sk.emoji, 0, 1);
    ctx.restore();

    // スコア表示
    ctx.fillStyle = '#ffe680';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    ctx.strokeText(String(score), W / 2, 58);
    ctx.fillText(String(score), W / 2, 58);

    // コンボカットイン
    if (cutinTimer > 0) {
      cutinTimer--;
      ctx.fillStyle = 'rgba(212,175,55,0.92)';
      ctx.fillRect(0, H * 0.38, W, 44);
      ctx.fillStyle = '#1a1000';
      ctx.font = '900 20px sans-serif';
      ctx.fillText(cutinText, W / 2, H * 0.38 + 29);
    }

    // HUD更新
    const scEl = root.querySelector('#flp-hud-score');
    if (scEl) scEl.textContent = `SCORE: ${score}`;

    rafId = requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas || !root) return;
    const box = root.querySelector('.flp-canvas-box');
    canvas.width = box.clientWidth;
    canvas.height = box.clientHeight;
  }

  function onNetMessage(msg, fromId) {
    if (!root) return;
    if (msg.type === 'flp_start') {
      resetRun(msg.seed, 'online');
    } else if (msg.type === 'flp_state') {
      const g = ghosts.get(fromId);
      if (g) {
        g.y = msg.y;
        g.alive = msg.alive;
        g.score = msg.score;
        if (!msg.alive) checkOnlineWinner();
      }
    }
  }

  window._flp = {
    startSolo: () => {
      AppRef.sfx.tap();
      resetRun(Math.floor(Math.random() * 999999), 'solo');
    },
    startOnline: () => {
      AppRef.sfx.tap();
      const s = Math.floor(Math.random() * 999999);
      AppRef.net.send({ type: 'flp_start', seed: s, _relay: true });
      resetRun(s, 'online');
    },
    nextTheme: () => {
      AppRef.sfx.tap();
      const d = AppRef.getData();
      d.flappyTheme = (d.flappyTheme + 1) % THEMES.length;
      AppRef.saveData();
      showOverlay('FLAPPY ARENA');
    },
    nextSkin: () => {
      AppRef.sfx.tap();
      const d = AppRef.getData();
      d.flappySkin = (d.flappySkin + 1) % SKINS.length;
      AppRef.saveData();
      showOverlay('FLAPPY ARENA');
    }
  };

  App.registerGame('flappy', {
    mount(el, app) {
      root = el;
      AppRef = app;
      injectStyle();
      root.innerHTML = `
        <div class="flp-wrap">
          <div class="flp-hud">
            <span id="flp-hud-score" style="color:#ffe680;">SCORE: 0</span>
            <span style="color:#94a3b8;">タップでジャンプ！</span>
          </div>
          <div class="flp-canvas-box">
            <canvas id="flp-canvas"></canvas>
            <div class="flp-overlay" id="flp-overlay"></div>
          </div>
        </div>
      `;
      canvas = root.querySelector('#flp-canvas');
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);

      const box = root.querySelector('.flp-canvas-box');
      box.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        flap();
      });

      AppRef.net.onMessage(onNetMessage);
      state = 'ready';
      showOverlay('🐦 FLAPPY ARENA');
      rafId = requestAnimationFrame(loop);
    },
    unmount() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (AppRef) AppRef.net.offMessage(onNetMessage);
      root = null;
      canvas = null;
      ctx = null;
    }
  });
})();
