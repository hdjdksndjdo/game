/* =========================================================
   ⑥ プロスピ風 本格野球対戦 (PRO BASEBALL ARENA) - Step 3 完全版
   ・絵文字不使用 / SVG＆メタリックCSS
   ・オーダー編成（打順＆投手入替 / スピリッツ＆コンボ自動計算）
   ・オリジナル選手作成（最大2名・野手/投手・球種・特能フルカスタム）
   ・VS戦力比較演出 / 特殊能力カットイン / 3D弾道物理＆9人守備AI
   ・個人成績データベース（打率・HR・打点・防御率・奪三振）
   ・CPU対戦 ＆ PeerJSオンラインリアルタイム対戦
   ========================================================= */
(function() {
  const ABILITIES_BATTER = [
    { name:'超アーチスト', rate:60 }, { name:'超パワーヒッター', rate:60 },
    { name:'超アベレージヒッター', rate:60 }, { name:'広角打法・改', rate:50 },
    { name:'チャンス◎', rate:70 }, { name:'粘り打ち◎', rate:70 },
    { name:'威圧感', rate:100 }, { name:'盗塁◎', rate:70 }, { name:'守備職人', rate:100 }
  ];
  const ABILITIES_PITCHER = [
    { name:'超奪三振', rate:60 }, { name:'超ノビ◎', rate:60 },
    { name:'キレ・改', rate:50 }, { name:'対ピンチ◎', rate:70 },
    { name:'威圧感', rate:100 }, { name:'打たれ強さ◎', rate:70 }
  ];
  const PITCH_PRESETS = {
    up:    [{name:'ストレート', kmh:155}, {name:'火の玉ストレート', kmh:158}, {name:'ムービング', kmh:150}],
    left:  [{name:'スライダー', kmh:136}, {name:'カットボール', kmh:145}, {name:'高速スライダー', kmh:142}],
    dl:    [{name:'カーブ', kmh:118}, {name:'ドロップカーブ', kmh:122}, {name:'スローカーブ', kmh:98}],
    down:  [{name:'フォーク', kmh:140}, {name:'スプリット', kmh:144}, {name:'チェンジアップ', kmh:132}],
    right: [{name:'ツーシーム', kmh:151}, {name:'シンカー', kmh:138}, {name:'シュート', kmh:146}]
  };
  const TRAJ_LIST = ['アーチスト','パワーヒッター','ラインドライブ','高弾道','中弾道','低弾道'];

  let root = null;
  let AppRef = null;
  let view = 'hub'; // 'hub' | 'order' | 'custom' | 'stats' | 'vs' | 'match'
  let swapSlot = null; // { group:'batters'|'pitchers', idx }
  let customSlotIdx = 0;

  // 試合ステート
  let M = null;
  let canvas = null;
  let ctx = null;
  let rafId = null;

  function injectStyle() {
    if (document.getElementById('bb-style')) return;
    const st = document.createElement('style');
    st.id = 'bb-style';
    st.textContent = `
      .bb-wrap { height:100%; display:flex; flex-direction:column; background:#060a14; color:#fff; position:relative; overflow:hidden; }
      .bb-scroll { flex:1; overflow-y:auto; padding:10px; -webkit-overflow-scrolling:touch; }
      .bb-hero {
        padding:14px; border-radius:10px; border:2px solid #d4af37; margin-bottom:10px;
        background:radial-gradient(circle at 80% 20%, rgba(255,230,128,0.22), transparent 55%),
                   linear-gradient(135deg, #10203a 0%, #070d1a 100%);
      }
      .bb-spi-num { font-size:28px; font-weight:900; color:#ffe680; letter-spacing:1px; line-height:1.1; }
      .bb-grid2 { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px; }
      .bb-slot {
        display:flex; align-items:center; justify-content:space-between;
        padding:8px 10px; border-radius:8px; background:#0d1424; border:1px solid #334155;
        margin-bottom:6px; cursor:pointer;
      }
      .bb-slot.rank-S { border-color:#d4af37; background:linear-gradient(90deg, rgba(88,28,135,0.35), #0d1424 65%); }
      .bb-slot.rank-A { border-color:#ca8a04; }
      .bb-ord-num {
        width:24px; height:24px; border-radius:4px; background:#1e293b; border:1px solid #d4af37;
        font-size:12px; font-weight:900; color:#ffe680; display:flex; align-items:center; justify-content:center; flex-shrink:0;
      }
      .bb-badge-r {
        width:20px; height:20px; border-radius:4px; font-size:11px; font-weight:900;
        display:inline-flex; align-items:center; justify-content:center; color:#111; flex-shrink:0;
      }
      .bb-badge-r.S { background:linear-gradient(135deg,#ff477e,#facc15,#38bdf8); }
      .bb-badge-r.A { background:linear-gradient(135deg,#fde047,#ca8a04); }
      .bb-badge-r.B { background:linear-gradient(135deg,#e2e8f0,#64748b); }
      .bb-combo-chip {
        display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:800;
        padding:3px 8px; border-radius:4px; background:rgba(212,175,55,0.16); border:1px solid #d4af37; color:#ffe680; margin:3px 4px 0 0;
      }
      .bb-field-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:12px; font-weight:800; }
      .bb-slider { width:56%; accent-color:#d4af37; }
      .bb-select { background:#060a14; color:#fff; border:1px solid #475569; border-radius:6px; padding:6px 8px; font-size:12px; font-weight:800; }
      .bb-table { width:100%; border-collapse:collapse; font-size:11px; }
      .bb-table th { background:#111827; color:#ffe680; padding:6px 4px; border-bottom:1px solid #d4af37; text-align:center; }
      .bb-table td { padding:6px 4px; border-bottom:1px solid #1e293b; text-align:center; font-weight:700; }
      .bb-table td:first-child { text-align:left; font-weight:900; }

      /* VS画面 */
      .bb-vs-screen {
        flex:1; display:flex; flex-direction:column; justify-content:space-between; padding:14px;
        background:radial-gradient(circle at 50% 30%, rgba(212,175,55,0.28), #060a14 70%);
      }
      .bb-vs-bar { height:16px; border-radius:8px; border:1.5px solid #ffe680; overflow:hidden; display:flex; background:#050811; margin:8px 0; }
      .bb-vs-p { background:linear-gradient(90deg,#dc2626,#f97316); }
      .bb-vs-c { background:linear-gradient(90deg,#38bdf8,#1d4ed8); }

      /* 試合画面HUD */
      .bb-hud {
        display:flex; justify-content:space-between; align-items:center; padding:6px 10px;
        background:linear-gradient(180deg,#1b2438,#090d18); border-bottom:1.5px solid #d4af37;
        font-size:12px; font-weight:900; flex-shrink:0; gap:6px;
      }
      .bb-bso { display:flex; align-items:center; gap:6px; font-size:11px; }
      .bb-dot { width:8px; height:8px; border-radius:50%; background:#1e293b; border:1px solid #475569; display:inline-block; }
      .bb-dot.b { background:#22c55e; border-color:#bbf7d0; box-shadow:0 0 6px #22c55e; }
      .bb-dot.s { background:#facc15; border-color:#fef08a; box-shadow:0 0 6px #facc15; }
      .bb-dot.o { background:#ef4444; border-color:#fecaca; box-shadow:0 0 6px #ef4444; }
      .bb-canvas-wrap { flex:1; position:relative; overflow:hidden; touch-action:none; }
      #bb-canvas { width:100%; height:100%; display:block; }
      .bb-ctrl-bar {
        display:grid; grid-template-columns:repeat(3,1fr); gap:6px; padding:8px;
        background:linear-gradient(180deg,#151c2e,#070a12); border-top:1.5px solid #d4af37; flex-shrink:0;
      }
      .bb-pitch-radial {
        position:absolute; inset:0; pointer-events:none; display:flex; align-items:center; justify-content:center;
      }
      .bb-pitch-grid {
        position:relative; width:310px; height:240px; pointer-events:auto;
      }
      .bb-pcard {
        position:absolute; width:108px; padding:5px 7px; border-radius:7px;
        background:rgba(8,13,26,0.92); border:1.5px solid #d4af37; cursor:pointer;
        box-shadow:0 4px 12px rgba(0,0,0,0.8);
      }
      .bb-pcard:active { transform:scale(0.95); border-color:#00e5ff; }
      .bb-pcard-name { font-size:11px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .bb-pcard-sub { display:flex; justify-content:space-between; font-size:10px; font-weight:800; color:#ffe680; margin-top:2px; }
      .bb-pcard-bars { display:flex; gap:2px; margin-top:3px; }
      .bb-pbar { flex:1; height:4px; border-radius:2px; background:#1e293b; }
      .bb-pbar.on { background:#38bdf8; }
      .bb-pbar.on.hi { background:#f43f5e; }
      .bb-cutin {
        position:absolute; left:0; right:0; top:22%; z-index:30; pointer-events:none;
        text-align:center; opacity:0; transform:scale(0.8); transition:all 0.2s ease;
      }
      .bb-cutin.show { opacity:1; transform:scale(1); }
      .bb-cutin-inner {
        display:inline-block; padding:8px 26px; font-size:20px; font-weight:900; letter-spacing:1.5px;
        background:linear-gradient(90deg, rgba(15,23,42,0.95), rgba(212,175,55,0.96) 25%, rgba(255,230,128,0.98) 50%, rgba(212,175,55,0.96) 75%, rgba(15,23,42,0.95));
        color:#1a1000; border-top:2px solid #fff; border-bottom:2px solid #fff;
        box-shadow:0 0 24px rgba(255,230,128,0.75);
      }
      .bb-ab-banner {
        position:absolute; left:8px; top:8px; z-index:25; display:flex; flex-direction:column; gap:4px; pointer-events:none;
      }
      .bb-ab-pop {
        font-size:11px; font-weight:900; padding:3px 10px; border-radius:4px;
        background:linear-gradient(90deg, #b45309, #f59e0b); color:#fff; border:1px solid #fef08a;
        box-shadow:0 2px 10px rgba(0,0,0,0.7); animation:fadeIn 0.2s ease;
      }
    `;
    document.head.appendChild(st);
  }

  // ===== データ取得＆初期オーダー構築 =====
  function getAllAvailablePlayers() {
    const db = (window.ScoutDB && window.ScoutDB.ALL) ? window.ScoutDB.ALL : [];
    const d = AppRef.getData();
    const customs = Array.isArray(d.customPlayers) ? d.customPlayers : [];
    return [...customs, ...db];
  }

  function getPlayerById(id) {
    return getAllAvailablePlayers().find(p => p.id === id) || null;
  }

  function ensureBaseballData() {
    const d = AppRef.getData();
    if (!Array.isArray(d.players)) d.players = [];
    if (!Array.isArray(d.customPlayers)) d.customPlayers = [];
    if (!d.baseballStats) {
      d.baseballStats = { games:0, wins:0, losses:0, draws:0, teamAB:0, teamH:0, teamHR:0, teamER:0, teamIP:0, players:{} };
    }
    const db = (window.ScoutDB && window.ScoutDB.ALL) ? window.ScoutDB.ALL : [];
    // 初回のみスターター選手をBOXに配布（すぐ試合＆オーダー変更できるように）
    if (d.players.length === 0 && db.length > 0) {
      const starterIds = ['a_b1','a_b2','a_b3','a_b4','a_b5','b_b1','b_b2','b_b3','b_b4','a_p1','b_p3','b_p4'];
      starterIds.forEach(id => {
        if (db.some(p => p.id === id)) d.players.push({ id, dupe: 0, acquiredAt: Date.now() });
      });
    }
    if (!d.baseballOrder || !d.baseballOrder.batters || d.baseballOrder.batters.length < 9) {
      const owned = d.players.map(x => getPlayerById(x.id)).filter(Boolean);
      const bats = owned.filter(p => p.type === 'batter').slice(0, 9);
      const pits = owned.filter(p => p.type === 'pitcher').slice(0, 3);
      // 足りない分はDBから補完
      db.filter(p => p.type === 'batter').forEach(p => { if (bats.length < 9 && !bats.some(x => x.id === p.id)) bats.push(p); });
      db.filter(p => p.type === 'pitcher').forEach(p => { if (pits.length < 3 && !pits.some(x => x.id === p.id)) pits.push(p); });
      d.baseballOrder = {
        batters: bats.map(p => p.id),
        pitchers: pits.map(p => p.id)
      };
      AppRef.saveData();
    }
  }

  function getOrderObjects(orderIds) {
    const batters = orderIds.batters.map(id => getPlayerById(id)).filter(Boolean);
    const pitchers = orderIds.pitchers.map(id => getPlayerById(id)).filter(Boolean);
    return { batters, pitchers };
  }

  function calcTeamPower(orderObj) {
    const all = [...orderObj.batters, ...orderObj.pitchers];
    const baseSpi = all.reduce((s, p) => s + (p.spirits || 3000), 0);
    const combos = [];
    const powerA = orderObj.batters.filter(p => p.power >= 80).length;
    const meetA = orderObj.batters.filter(p => p.meet >= 80).length;
    const speedA = orderObj.batters.filter(p => p.speed >= 80).length;
    const rankS = all.filter(p => p.rank === 'S').length;
    const stuffA = orderObj.pitchers.filter(p => p.stuff >= 80).length;

    if (powerA >= 4) combos.push({ name:'超重量打線', bonus:620 });
    else if (powerA >= 2) combos.push({ name:'強打者揃い', bonus:280 });
    if (meetA >= 4) combos.push({ name:'超安打製造機', bonus:580 });
    if (speedA >= 3) combos.push({ name:'超俊足打線', bonus:440 });
    if (rankS >= 5) combos.push({ name:'超大胆不敵', bonus:750 });
    else if (rankS >= 2) combos.push({ name:'才能の集結', bonus:350 });
    if (stuffA >= 2) combos.push({ name:'魂の投手陣', bonus:520 });

    const comboTotal = combos.reduce((s, c) => s + c.bonus, 0);
    return { baseSpi, comboTotal, totalSpi: baseSpi + comboTotal, combos };
  }

  function buildCpuTeam() {
    const db = (window.ScoutDB && window.ScoutDB.ALL) ? window.ScoutDB.ALL : [];
    const bats = db.filter(p => p.type === 'batter').sort(() => Math.random() - 0.5).slice(0, 9);
    const pits = db.filter(p => p.type === 'pitcher').sort(() => Math.random() - 0.5).slice(0, 3);
    return { batters: bats, pitchers: pits };
  }

  // ===== HUB 画面 =====
  function renderHub() {
    ensureBaseballData();
    const d = AppRef.getData();
    const ord = getOrderObjects(d.baseballOrder);
    const pwr = calcTeamPower(ord);
    const st = d.baseballStats;
    const canOnline = AppRef.net.isConnected();

    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-scroll">
          <div class="bb-hero">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <div>
                <div style="font-size:10px; font-weight:900; color:#00e5ff; letter-spacing:2px;">TEAM SPIRITS</div>
                <div class="bb-spi-num">${pwr.totalSpi.toLocaleString()}</div>
                <div style="font-size:11px; color:#94a3b8; margin-top:2px;">基本 ${pwr.baseSpi.toLocaleString()} + コンボ +${pwr.comboTotal}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:11px; color:#94a3b8; font-weight:800;">通算戦績</div>
                <div style="font-size:16px; font-weight:900; color:#ffe680;">${st.wins}勝 ${st.losses}敗 ${st.draws}分</div>
              </div>
            </div>
            <div style="margin-top:8px;">
              ${pwr.combos.length ? pwr.combos.map(c => `<span class="bb-combo-chip">${c.name} +${c.bonus}</span>`).join('') : '<span style="font-size:11px; color:#64748b;">発動コンボなし（スカウトでS/A選手を獲得しよう）</span>'}
            </div>
          </div>

          <div class="bb-grid2">
            <button class="pro-btn gold" style="padding:15px 8px; font-size:14px;" onclick="window._bb.openVS(false, 3)">戦う (CPU 3回)</button>
            <button class="pro-btn blue" style="padding:15px 8px; font-size:14px;" ${canOnline ? '' : 'disabled'} onclick="window._bb.openVS(true, 3)">オンライン対戦</button>
          </div>
          <div class="bb-grid2">
            <button class="pro-btn" onclick="window._bb.openVS(false, 1)">1イニング即勝負</button>
            <button class="pro-btn" onclick="window._bb.openVS(false, 9)">本格9イニング戦</button>
          </div>

          <div class="sec-head"><div class="sec-title">TEAM MANAGEMENT</div></div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button class="pro-btn" style="padding:13px; justify-content:space-between;" onclick="window._bb.go('order')">
              <span>オーダー編成（打順・投手入替）</span><span style="color:#ffe680;">EDIT ▶</span>
            </button>
            <button class="pro-btn" style="padding:13px; justify-content:space-between;" onclick="window._bb.go('custom')">
              <span>オリジナル選手作成（${d.customPlayers.length} / 2 名）</span><span style="color:#00e5ff;">CUSTOM ▶</span>
            </button>
            <button class="pro-btn" style="padding:13px; justify-content:space-between;" onclick="window._bb.go('stats')">
              <span>成績データベース（打率・HR・防御率）</span><span style="color:#4ade80;">DATA ▶</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ===== オーダー編成画面 =====
  function renderOrder() {
    const d = AppRef.getData();
    const ord = getOrderObjects(d.baseballOrder);
    const pwr = calcTeamPower(ord);
    const pitchRoles = ['先発', '中継ぎ', '抑え'];

    let pickerHtml = '';
    if (swapSlot) {
      const targetType = swapSlot.group === 'batters' ? 'batter' : 'pitcher';
      const ownedIds = new Set(d.players.map(x => x.id));
      const candidates = getAllAvailablePlayers().filter(p =>
        p.type === targetType && (ownedIds.has(p.id) || p.isCustom)
      ).sort((a, b) => b.spirits - a.spirits);

      pickerHtml = `
        <div class="modal-backdrop open">
          <div class="gold-panel modal-box" style="max-height:80vh; display:flex; flex-direction:column;">
            <div class="modal-title">入れ替える選手を選択</div>
            <div style="flex:1; overflow-y:auto;">
              ${candidates.map(p => `
                <div class="bb-slot rank-${p.rank}" onclick="window._bb.applySwap('${p.id}')">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="bb-badge-r ${p.rank}">${p.rank}</span>
                    <div>
                      <div style="font-size:13px; font-weight:900;">${p.name} <span style="font-size:10px; color:#00e5ff;">${p.pos}</span></div>
                      <div style="font-size:10px; color:#94a3b8;">${p.type === 'batter' ? `ミ${p.meet} パ${p.power} 走${p.speed} / ${p.traj}` : `球${p.stuff} 制${p.control} ス${p.stamina} / ${p.velo}km/h`}</div>
                    </div>
                  </div>
                  <div style="font-size:11px; font-weight:900; color:#ffe680;">${p.spirits}</div>
                </div>
              `).join('')}
            </div>
            <button class="pro-btn red" style="margin-top:10px; width:100%;" onclick="window._bb.cancelSwap()">キャンセル</button>
          </div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-scroll">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="pro-btn" style="padding:6px 12px;" onclick="window._bb.go('hub')">◀ 戻る</button>
            <div style="font-weight:900; color:#ffe680;">スピリッツ ${pwr.totalSpi.toLocaleString()}</div>
          </div>

          <div class="sec-head"><div class="sec-title">野手オーダー（タップで入替）</div></div>
          ${ord.batters.map((p, i) => `
            <div class="bb-slot rank-${p.rank}" onclick="window._bb.pickSwap('batters', ${i})">
              <div style="display:flex; align-items:center; gap:8px;">
                <div class="bb-ord-num">${i + 1}</div>
                <span class="bb-badge-r ${p.rank}">${p.rank}</span>
                <div>
                  <div style="font-size:13px; font-weight:900;">${p.name} <span style="font-size:10px; color:#00e5ff;">${p.pos}</span></div>
                  <div style="font-size:10px; color:#94a3b8;">ミ${p.meet} / パ${p.power} / 走${p.speed} / ${p.traj}</div>
                </div>
              </div>
              <div style="font-size:11px; font-weight:900; color:#ffe680;">${p.spirits}</div>
            </div>
          `).join('')}

          <div class="sec-head"><div class="sec-title">投手陣（先発・中継ぎ・抑え）</div></div>
          ${ord.pitchers.map((p, i) => `
            <div class="bb-slot rank-${p.rank}" onclick="window._bb.pickSwap('pitchers', ${i})">
              <div style="display:flex; align-items:center; gap:8px;">
                <div class="bb-ord-num" style="width:38px; font-size:10px;">${pitchRoles[i]}</div>
                <span class="bb-badge-r ${p.rank}">${p.rank}</span>
                <div>
                  <div style="font-size:13px; font-weight:900;">${p.name}</div>
                  <div style="font-size:10px; color:#94a3b8;">球${p.stuff} / 制${p.control} / ス${p.stamina} / ${p.velo}km/h</div>
                </div>
              </div>
              <div style="font-size:11px; font-weight:900; color:#ffe680;">${p.spirits}</div>
            </div>
          `).join('')}
        </div>
        ${pickerHtml}
      </div>
    `;
  }

  // ===== オリジナル選手作成（2名までフルカスタム） =====
  function getOrInitCustom(idx) {
    const d = AppRef.getData();
    if (d.customPlayers[idx]) return d.customPlayers[idx];
    return {
      id: 'custom_' + (idx + 1),
      isCustom: true,
      name: idx === 0 ? 'マイ打者' : 'マイ投手',
      team: 'MY',
      rank: 'S',
      spirits: 4700,
      type: idx === 0 ? 'batter' : 'pitcher',
      pos: idx === 0 ? '遊' : '先発',
      meet: 85, power: 88, speed: 82, catch: 80, throw: 80, arm: 82, traj: 'アーチスト',
      stuff: 88, control: 84, stamina: 82, velo: 158,
      pitches: [
        { name:'ストレート', dir:'up', lv:5, rank:'A', kmh:158 },
        { name:'スライダー', dir:'left', lv:5, rank:'A', kmh:138 },
        { name:'フォーク', dir:'down', lv:6, rank:'S', kmh:142 }
      ],
      abilities: idx === 0
        ? [ABILITIES_BATTER[0], ABILITIES_BATTER[3], ABILITIES_BATTER[4]]
        : [ABILITIES_PITCHER[0], ABILITIES_PITCHER[1], ABILITIES_PITCHER[3]]
    };
  }

  let draftCustom = null;

  function renderCustom() {
    if (!draftCustom) draftCustom = JSON.parse(JSON.stringify(getOrInitCustom(customSlotIdx)));
    const c = draftCustom;
    const abList = c.type === 'batter' ? ABILITIES_BATTER : ABILITIES_PITCHER;

    let statsForm = '';
    if (c.type === 'batter') {
      statsForm = `
        <div class="bb-field-row"><span>守備位置</span>
          <select class="bb-select" onchange="window._bb.cSet('pos',this.value)">
            ${['捕','一','二','三','遊','左','中','右','指'].map(p => `<option ${c.pos===p?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="bb-field-row"><span>弾道</span>
          <select class="bb-select" onchange="window._bb.cSet('traj',this.value)">
            ${TRAJ_LIST.map(t => `<option ${c.traj===t?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
        ${[['meet','ミート'],['power','パワー'],['speed','走力'],['catch','捕球'],['arm','肩力']].map(([k,lbl]) => `
          <div class="bb-field-row"><span>${lbl}: <b style="color:#ffe680;">${c[k]}</b></span>
            <input type="range" class="bb-slider" min="40" max="99" value="${c[k]}" oninput="window._bb.cSet('${k}',+this.value)">
          </div>
        `).join('')}
      `;
    } else {
      statsForm = `
        <div class="bb-field-row"><span>適正</span>
          <select class="bb-select" onchange="window._bb.cSet('pos',this.value)">
            ${['先発','中継','抑え'].map(p => `<option ${c.pos===p?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>
        ${[['stuff','球威'],['control','制球'],['stamina','スタミナ'],['velo','最速(km/h)']].map(([k,lbl]) => `
          <div class="bb-field-row"><span>${lbl}: <b style="color:#ffe680;">${c[k]}</b></span>
            <input type="range" class="bb-slider" min="${k==='velo'?135:40}" max="${k==='velo'?168:99}" value="${c[k]}" oninput="window._bb.cSet('${k}',+this.value)">
          </div>
        `).join('')}
        <div style="font-size:11px; color:#00e5ff; font-weight:900; margin:8px 0 4px;">持ち球種（方向・変化量1〜7）</div>
        ${['up','left','dl','down','right'].map(dir => {
          const cur = (c.pitches || []).find(pt => pt.dir === dir);
          const presets = PITCH_PRESETS[dir];
          return `
            <div class="bb-field-row" style="gap:6px;">
              <select class="bb-select" style="flex:1;" onchange="window._bb.cPitch('${dir}',this.value,null)">
                ${dir !== 'up' ? `<option value="">なし (${dir})</option>` : ''}
                ${presets.map(pr => `<option value="${pr.name}" ${cur && cur.name===pr.name ? 'selected' : ''}>${pr.name}</option>`).join('')}
              </select>
              <select class="bb-select" onchange="window._bb.cPitch('${dir}',null,+this.value)" ${cur ? '' : 'disabled'}>
                ${[1,2,3,4,5,6,7].map(lv => `<option value="${lv}" ${cur && cur.lv===lv ? 'selected' : ''}>変化${lv}</option>`).join('')}
              </select>
            </div>
          `;
        }).join('')}
      `;
    }

    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-scroll">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="pro-btn" style="padding:6px 12px;" onclick="window._bb.go('hub')">◀ 戻る</button>
            <div style="display:flex; gap:6px;">
              <button class="pro-btn ${customSlotIdx===0?'gold':''}" style="padding:6px 10px;" onclick="window._bb.cSlot(0)">枠1</button>
              <button class="pro-btn ${customSlotIdx===1?'gold':''}" style="padding:6px 10px;" onclick="window._bb.cSlot(1)">枠2</button>
            </div>
          </div>

          <div class="gold-panel" style="padding:12px;">
            <div class="bb-field-row">
              <span>選手名</span>
              <input class="pro-input" style="width:62%; padding:6px; font-size:13px; letter-spacing:0;" maxlength="10" value="${c.name}" oninput="window._bb.cSet('name',this.value,true)">
            </div>
            <div class="bb-field-row">
              <span>区分</span>
              <div style="display:flex; gap:6px;">
                <button class="pro-btn ${c.type==='batter'?'gold':''}" style="padding:5px 12px;" onclick="window._bb.cType('batter')">野手</button>
                <button class="pro-btn ${c.type==='pitcher'?'gold':''}" style="padding:5px 12px;" onclick="window._bb.cType('pitcher')">投手</button>
              </div>
            </div>
            ${statsForm}
            <div style="font-size:11px; color:#ffe680; font-weight:900; margin:10px 0 6px;">特殊能力（3枠選択）</div>
            ${[0,1,2].map(i => `
              <select class="bb-select" style="width:100%; margin-bottom:6px;" onchange="window._bb.cAb(${i},this.value)">
                ${abList.map(a => `<option value="${a.name}" ${c.abilities[i] && c.abilities[i].name===a.name ? 'selected' : ''}>${a.name} (発動率${a.rate}%)</option>`).join('')}
              </select>
            `).join('')}
            <button class="pro-btn gold" style="width:100%; margin-top:8px; padding:12px;" onclick="window._bb.cSave()">この選手を保存して登録</button>
          </div>
        </div>
      </div>
    `;
  }

  // ===== 成績データベース画面 =====
  function renderStats() {
    const d = AppRef.getData();
    const st = d.baseballStats;
    const avg = st.teamAB > 0 ? (st.teamH / st.teamAB).toFixed(3).replace(/^0/, '') : '.000';
    const era = st.teamIP > 0 ? ((st.teamER * 9) / st.teamIP).toFixed(2) : '0.00';

    const pEntries = Object.entries(st.players || {}).map(([id, s]) => ({ p: getPlayerById(id), s })).filter(x => x.p);
    const batters = pEntries.filter(x => x.p.type === 'batter');
    const pitchers = pEntries.filter(x => x.p.type === 'pitcher');

    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-scroll">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <button class="pro-btn" style="padding:6px 12px;" onclick="window._bb.go('hub')">◀ 戻る</button>
            <div style="font-weight:900; color:#ffe680;">成績データベース</div>
          </div>

          <div class="gold-panel" style="padding:12px; margin-bottom:10px;">
            <div class="stat-grid">
              <div class="stat-cell"><div class="stat-val">${st.wins}-${st.losses}</div><div class="stat-lbl">勝敗</div></div>
              <div class="stat-cell"><div class="stat-val">${avg}</div><div class="stat-lbl">チーム打率</div></div>
              <div class="stat-cell"><div class="stat-val">${era}</div><div class="stat-lbl">防御率</div></div>
            </div>
          </div>

          <div class="sec-head"><div class="sec-title">野手 個人成績</div></div>
          <div class="gold-panel" style="padding:6px; margin-bottom:10px;">
            <table class="bb-table">
              <thead><tr><th>選手</th><th>打率</th><th>打数</th><th>安打</th><th>HR</th><th>打点</th></tr></thead>
              <tbody>
                ${batters.length ? batters.map(({p, s}) => {
                  const a = s.ab > 0 ? (s.h / s.ab).toFixed(3).replace(/^0/, '') : '.000';
                  return `<tr><td>${p.name}</td><td style="color:#ffe680;">${a}</td><td>${s.ab||0}</td><td>${s.h||0}</td><td>${s.hr||0}</td><td>${s.rbi||0}</td></tr>`;
                }).join('') : '<tr><td colspan="6" style="text-align:center; color:#64748b; padding:12px;">試合を行うと自動で記録されます</td></tr>'}
              </tbody>
            </table>
          </div>

          <div class="sec-head"><div class="sec-title">投手 個人成績</div></div>
          <div class="gold-panel" style="padding:6px;">
            <table class="bb-table">
              <thead><tr><th>選手</th><th>防御率</th><th>投球回</th><th>奪三振</th><th>失点</th></tr></thead>
              <tbody>
                ${pitchers.length ? pitchers.map(({p, s}) => {
                  const e = s.ip > 0 ? ((s.er * 9) / s.ip).toFixed(2) : '0.00';
                  return `<tr><td>${p.name}</td><td style="color:#00e5ff;">${e}</td><td>${(s.ip||0).toFixed(1)}</td><td>${s.k||0}</td><td>${s.er||0}</td></tr>`;
                }).join('') : '<tr><td colspan="5" style="text-align:center; color:#64748b; padding:12px;">試合を行うと自動で記録されます</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ===== VS 戦力比較画面 =====
  let pendingMatchCfg = null;

  function openVS(isOnline, maxInnings) {
    AppRef.sfx.combo();
    const d = AppRef.getData();
    const myOrder = getOrderObjects(d.baseballOrder);
    const oppOrder = buildCpuTeam();
    const myPwr = calcTeamPower(myOrder);
    const oppPwr = calcTeamPower(oppOrder);
    pendingMatchCfg = { isOnline, maxInnings, myOrder, oppOrder, myPwr, oppPwr };
    view = 'vs';

    const pct = Math.round((myPwr.totalSpi / Math.max(1, myPwr.totalSpi + oppPwr.totalSpi)) * 100);
    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-vs-screen">
          <div style="text-align:center;">
            <div style="font-size:12px; font-weight:900; color:#00e5ff; letter-spacing:3px;">MATCH PREVIEW</div>
            <div style="font-size:28px; font-weight:900; color:#ffe680; margin-top:4px;">${d.name}  VS  ${isOnline ? 'RIVAL' : 'COM'}</div>
          </div>

          <div class="gold-panel" style="padding:14px;">
            <div style="display:flex; justify-content:space-between; font-weight:900; font-size:22px;">
              <span style="color:#f87171;">${myPwr.totalSpi.toLocaleString()}</span>
              <span style="font-size:12px; color:#ffe680; align-self:center;">チームスピリッツ</span>
              <span style="color:#38bdf8;">${oppPwr.totalSpi.toLocaleString()}</span>
            </div>
            <div class="bb-vs-bar">
              <div class="bb-vs-p" style="width:${pct}%"></div>
              <div class="bb-vs-c" style="width:${100 - pct}%"></div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; font-size:11px;">
              <div>
                <div style="color:#f87171; font-weight:900; margin-bottom:4px;">発動コンボ (+${myPwr.comboTotal})</div>
                ${myPwr.combos.map(c => `<div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid #1e293b;"><span>${c.name}</span><span style="color:#ffe680;">+${c.bonus}</span></div>`).join('') || '<div style="color:#64748b;">なし</div>'}
              </div>
              <div>
                <div style="color:#38bdf8; font-weight:900; margin-bottom:4px;">発動コンボ (+${oppPwr.comboTotal})</div>
                ${oppPwr.combos.map(c => `<div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid #1e293b;"><span>${c.name}</span><span style="color:#38bdf8;">+${c.bonus}</span></div>`).join('') || '<div style="color:#64748b;">なし</div>'}
              </div>
            </div>
          </div>

          <button class="pro-btn gold" style="padding:16px; font-size:16px; width:100%;" onclick="window._bb.startMatch()">PLAY BALL!!（試合開始）</button>
        </div>
      </div>
    `;
  }

  // ===== 試合エンジン（3D弾道物理・守備AI・プロスピ操作） =====
  function startMatch() {
    AppRef.sfx.win();
    view = 'match';
    const cfg = pendingMatchCfg;
    const isHost = !cfg.isOnline || AppRef.net.isHost();

    M = {
      isOnline: cfg.isOnline,
      isHost,
      maxInnings: cfg.maxInnings,
      inning: 1,
      half: 'top', // 'top'(先攻攻撃) | 'bot'(後攻攻撃)
      score: { away: 0, home: 0 },
      outs: 0, balls: 0, strikes: 0,
      runners: [null, null, null], // 1B, 2B, 3B
      // ホスト=後攻(home), ゲスト=先攻(away), CPU戦=プレイヤー先攻(away)
      playerSide: cfg.isOnline ? (isHost ? 'home' : 'away') : 'away',
      teams: {
        away: cfg.isOnline ? (isHost ? cfg.oppOrder : cfg.myOrder) : cfg.myOrder,
        home: cfg.isOnline ? (isHost ? cfg.myOrder : cfg.oppOrder) : cfg.oppOrder
      },
      batIdx: { away: 0, home: 0 },
      pitIdx: { away: 0, home: 0 },
      pitchCount: { away: 0, home: 0 },

      // リアルタイム操作状態
      subPhase: 'idle', // 'pitch_select' | 'pitch_course' | 'pitch_ring' | 'ball_flight' | 'field_play' | 'over'
      swingMode: 'meet', // 'meet' | 'power' | 'bunt'
      cursor: { x: 0, y: 0 }, // ストライクゾーン相対 (-1..1)
      selectedPitch: null,
      targetCourse: { x: 0, y: 0 },
      ringRadius: 1.0,
      pitchFlight: null, // { t, dur, startX, startY, endX, endY, breakX, breakY, pitch, swung, swingT }
      fieldPlay: null,   // { ballX, ballY, ballZ, vx, vy, vz, fielders:[], timer, resultText, settled }
      activeAbilities: [],
      cpuTimer: null
    };

    root.innerHTML = `
      <div class="bb-wrap">
        <div class="bb-hud">
          <div id="bb-hud-score" style="color:#ffe680;">1表 0 - 0</div>
          <div id="bb-hud-runners" style="font-size:11px; color:#00e5ff;">走者なし</div>
          <div class="bb-bso" id="bb-hud-bso"></div>
        </div>
        <div class="bb-canvas-wrap" id="bb-cwrap">
          <canvas id="bb-canvas"></canvas>
          <div class="bb-ab-banner" id="bb-ab-banner"></div>
          <div class="bb-pitch-radial" id="bb-radial" style="display:none;"></div>
          <div class="bb-cutin" id="bb-cutin"><div class="bb-cutin-inner"></div></div>
        </div>
        <div class="bb-ctrl-bar" id="bb-ctrl"></div>
      </div>
    `;

    canvas = root.querySelector('#bb-canvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    bindCanvasInput();

    beginAtBat();
    rafId = requestAnimationFrame(gameLoop);
  }

  function resizeCanvas() {
    if (!canvas || !root) return;
    const wrap = root.querySelector('#bb-cwrap');
    if (!wrap) return;
    canvas.width = wrap.clientWidth;
    canvas.height = wrap.clientHeight;
  }

  function isPlayerBatting() {
    return (M.half === 'top' && M.playerSide === 'away') || (M.half === 'bot' && M.playerSide === 'home');
  }

  function curOffSide() { return M.half === 'top' ? 'away' : 'home'; }
  function curDefSide() { return M.half === 'top' ? 'home' : 'away'; }
  function curBatter() { return M.teams[curOffSide()].batters[M.batIdx[curOffSide()] % 9]; }
  function curPitcher() { return M.teams[curDefSide()].pitchers[M.pitIdx[curDefSide()] % 3]; }

  function recordPlayerStat(playerId, delta) {
    const d = AppRef.getData();
    if (!d.baseballStats.players[playerId]) {
      d.baseballStats.players[playerId] = { ab:0, h:0, hr:0, rbi:0, so:0, ip:0, er:0, k:0 };
    }
    const s = d.baseballStats.players[playerId];
    Object.keys(delta).forEach(k => { s[k] = (s[k] || 0) + delta[k]; });
  }

  function showCutin(text) {
    const el = root && root.querySelector('#bb-cutin');
    if (!el) return;
    el.querySelector('.bb-cutin-inner').textContent = text;
    el.classList.add('show');
    setTimeout(() => { if (el) el.classList.remove('show'); }, 1150);
  }

  function beginAtBat() {
    M.balls = 0;
    M.strikes = 0;
    M.activeAbilities = [];
    const bat = curBatter();
    const pit = curPitcher();
    const hasRISP = !!(M.runners[1] || M.runners[2]);

    // 特殊能力の発動判定（本家発動率準拠）
    const fired = [];
    (bat.abilities || []).forEach(a => {
      if (a.name.includes('チャンス') && !hasRISP) return;
      if (Math.random() * 100 < a.rate) fired.push({ side:'bat', name:a.name });
    });
    (pit.abilities || []).forEach(a => {
      if (a.name.includes('ピンチ') && !hasRISP) return;
      if (Math.random() * 100 < a.rate) fired.push({ side:'pit', name:a.name });
    });
    M.activeAbilities = fired;

    const abEl = root.querySelector('#bb-ab-banner');
    if (abEl) {
      abEl.innerHTML = fired.map(f =>
        `<div class="bb-ab-pop" style="${f.side==='pit' ? 'background:linear-gradient(90deg,#0369a1,#38bdf8);' : ''}">${f.name} 発動!</div>`
      ).join('');
    }
    prepareNextPitch();
  }

  function prepareNextPitch() {
    if (M.subPhase === 'over') return;
    updateHUD();
    renderControls();
    const rad = root.querySelector('#bb-radial');

    if (isPlayerBatting()) {
      // プレイヤー打撃：相手（CPU or オンライン）の投球待ち
      rad.style.display = 'none';
      M.subPhase = 'wait_pitch';
      if (!M.isOnline) {
        clearTimeout(M.cpuTimer);
        M.cpuTimer = setTimeout(() => {
          const pit = curPitcher();
          const pt = pit.pitches[Math.floor(Math.random() * pit.pitches.length)];
          const cx = (Math.random() * 1.9 - 0.95);
          const cy = (Math.random() * 1.9 - 0.95);
          launchPitch(pt, cx, cy, 0.85);
        }, 900);
      }
    } else {
      // プレイヤー投球：放射状球種選択を表示
      M.subPhase = 'pitch_select';
      renderRadialPitches();
      rad.style.display = 'flex';
    }
  }

  function renderRadialPitches() {
    const rad = root.querySelector('#bb-radial');
    const pit = curPitcher();
    const posMap = {
      up:    'top:0px; left:101px;',
      left:  'top:86px; left:0px;',
      right: 'top:86px; right:0px;',
      dl:    'bottom:12px; left:24px;',
      down:  'bottom:0px; left:101px;'
    };
    const cards = (pit.pitches || []).map((pt, idx) => {
      const bars = Array.from({ length: 7 }, (_, i) =>
        `<div class="bb-pbar ${i < pt.lv ? 'on' : ''} ${i >= 4 ? 'hi' : ''}"></div>`
      ).join('');
      return `
        <div class="bb-pcard" style="${posMap[pt.dir] || posMap.down}" onclick="window._bb.selectPitch(${idx})">
          <div class="bb-pcard-name">${pt.name}</div>
          <div class="bb-pcard-sub"><span>${pt.kmh} km/h</span><span style="color:#00e5ff;">${pt.rank}</span></div>
          <div class="bb-pcard-bars">${bars}</div>
        </div>
      `;
    }).join('');
    rad.innerHTML = `<div class="bb-pitch-grid">${cards}</div>`;
  }

  function launchPitch(pitch, cx, cy, accuracy) {
    M.pitchCount[curDefSide()]++;
    const rad = root.querySelector('#bb-radial');
    if (rad) rad.style.display = 'none';

    // 球速に応じた到着フレーム数（164km/h=28f, 118km/h=46f）
    const dur = Math.max(26, Math.round(68 - (pitch.kmh - 100) * 0.62));
    // 変化量に応じたカーブ・ドロップ量
    let bx = 0, by = 0;
    const mag = pitch.lv * 0.14;
    if (pitch.dir === 'left') bx = -mag;
    else if (pitch.dir === 'right') bx = mag;
    else if (pitch.dir === 'down') by = mag * 1.15;
    else if (pitch.dir === 'dl') { bx = -mag * 0.7; by = mag * 0.85; }

    // 失投ブレ（accuracyが低いほど中央寄りに甘く入る）
    const miss = (1 - accuracy) * 0.45;
    const endX = cx + (Math.random() - 0.5) * miss;
    const endY = cy + (Math.random() - 0.5) * miss;

    M.subPhase = 'ball_flight';
    M.pitchFlight = {
      t: 0, dur, pitch,
      startX: 0, startY: -0.25,
      endX, endY, breakX: bx, breakY: by,
      swung: false, swingT: -1
    };
    AppRef.sfx.tap();

    if (M.isOnline && !isPlayerBatting()) {
      AppRef.net.send({ type: 'bb_pitch', pitch, cx: endX, cy: endY, _relay: true });
    }
  }

  function triggerSwing() {
    if (M.subPhase !== 'ball_flight' || !M.pitchFlight || M.pitchFlight.swung) return;
    const pf = M.pitchFlight;
    pf.swung = true;
    pf.swingT = pf.t;
    AppRef.sfx.flip();

    // タイミング差＆芯とのズレ計算
    const timingDiff = (pf.t - pf.dur) / pf.dur; // 0がジャスト
    const bx = pf.endX + pf.breakX;
    const by = pf.endY + pf.breakY;
    const dx = M.cursor.x - bx;
    const dy = M.cursor.y - by;
    const dist = Math.hypot(dx, dy);

    const bat = curBatter();
    const hasPowerAb = M.activeAbilities.some(a => a.side === 'bat' && (a.name.includes('アーチ') || a.name.includes('パワー') || a.name.includes('チャンス')));
    const hasMeetAb = M.activeAbilities.some(a => a.side === 'bat' && (a.name.includes('アベレージ') || a.name.includes('粘り')));

    const baseRadius = (M.swingMode === 'power' ? 0.32 : M.swingMode === 'bunt' ? 0.55 : 0.46)
      + ((bat.meet - 70) * 0.004) + (hasMeetAb ? 0.08 : 0);

    if (Math.abs(timingDiff) > 0.24 || dist > baseRadius) {
      // 空振り
      setTimeout(() => resolveStrike(true), 220);
      return;
    }

    // ヒット・打球生成（3D弾道物理）
    const quality = Math.max(0.15, 1 - (dist / baseRadius) * 0.7 - Math.abs(timingDiff) * 2.1);
    const powerStat = bat.power + (hasPowerAb ? 10 : 0);
    const modeMult = M.swingMode === 'power' ? 1.24 : M.swingMode === 'bunt' ? 0.28 : 0.98;
    const exitVelo = (24 + powerStat * 0.22) * quality * modeMult; // m/s相当スケール

    // 打ち出し角度（芯の下を叩く＆アーチスト弾道ほど高角度）
    let launchDeg = 12 + (-dy * 26) + (bat.traj === 'アーチスト' ? 10 : bat.traj === 'パワーヒッター' ? 6 : bat.traj === '低弾道' ? -8 : 0);
    if (M.swingMode === 'bunt') launchDeg = -10;
    launchDeg = Math.max(-15, Math.min(48, launchDeg));

    // 方向（タイミング早い＝引っ張り、遅い＝流し）
    const sprayDeg = Math.max(-44, Math.min(44, timingDiff * 160 + (Math.random() - 0.5) * 14));
    startFieldPlay(exitVelo, launchDeg, sprayDeg, quality);
  }

  // ===== 3D弾道＆9人守備AIシミュレーション =====
  function startFieldPlay(speed, launchDeg, sprayDeg, quality) {
    M.subPhase = 'field_play';
    const radL = (launchDeg * Math.PI) / 180;
    const radS = (sprayDeg * Math.PI) / 180;
    const vHoriz = speed * Math.cos(radL);
    const vx = Math.sin(radS) * vHoriz;
    const vy = Math.cos(radS) * vHoriz; // 奥（センター方向）が＋Y
    const vz = speed * Math.sin(radL);

    if (quality > 0.78 && launchDeg > 18 && speed > 36) {
      AppRef.sfx.combo();
      showCutin('PERFECT!!');
    } else {
      AppRef.sfx.score();
    }

    // 9人の野手初期座標（メートル単位：ホーム(0,0)、センターフェンス(0,122)）
    const fielders = [
      { pos:'P',  x:0,   y:18 },
      { pos:'C',  x:0,   y:-2 },
      { pos:'1B', x:22,  y:26 },
      { pos:'2B', x:12,  y:38 },
      { pos:'3B', x:-22, y:26 },
      { pos:'SS', x:-12, y:38 },
      { pos:'LF', x:-42, y:82 },
      { pos:'CF', x:0,   y:92 },
      { pos:'RF', x:42,  y:82 }
    ];

    M.fieldPlay = {
      x: 0, y: 1, z: 1.1,
      vx, vy, vz,
      bounced: false,
      fielders,
      trail: [],
      timer: 0,
      settled: false
    };
  }

  function stepFieldPlay() {
    const fp = M.fieldPlay;
    if (!fp || fp.settled) return;
    const dt = 0.035;
    fp.timer++;

    // 3D重力＆空気抵抗
    fp.x += fp.vx * dt;
    fp.y += fp.vy * dt;
    fp.z += fp.vz * dt;
    fp.vz -= 9.8 * dt;
    fp.vx *= 0.996;
    fp.vy *= 0.996;

    if (fp.timer % 2 === 0) fp.trail.push({ x: fp.x, y: fp.y, z: Math.max(0, fp.z) });

    // 野手AI：落下予測点へ全力疾走
    fp.fielders.forEach(f => {
      const dx = fp.x - f.x;
      const dy = fp.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.5) {
        const fSpeed = 7.4 * dt;
        f.x += (dx / d) * fSpeed;
        f.y += (dy / d) * fSpeed;
      }
      // 捕球判定（フライまたはゴロ）
      if (d < 3.4 && fp.z < 2.2 && fp.timer > 10) {
        fp.settled = true;
        if (!fp.bounced) {
          finishPlay('OUT_FLY', `${f.pos} フライアウト！`);
        } else if (fp.y < 52) {
          finishPlay('OUT_GROUND', `${f.pos} ゴロアウト！`);
        } else {
          const dist = Math.hypot(fp.x, fp.y);
          finishPlay(dist > 82 ? 'DOUBLE' : 'SINGLE', dist > 82 ? 'ツーベースヒット！' : 'ヒット！');
        }
      }
    });

    if (fp.settled) return;

    // 地面バウンド
    if (fp.z <= 0) {
      fp.z = 0;
      fp.bounced = true;
      fp.vz = -fp.vz * 0.42;
      fp.vx *= 0.78;
      fp.vy *= 0.78;
      if (Math.hypot(fp.vx, fp.vy) < 4) {
        fp.settled = true;
        const dist = Math.hypot(fp.x, fp.y);
        finishPlay(dist < 42 ? 'OUT_GROUND' : 'SINGLE', dist < 42 ? '内野ゴロアウト' : 'ヒット！');
      }
    }

    // ホームラン判定（フェンス越え：両翼100m・センター122m）
    const dist = Math.hypot(fp.x, fp.y);
    const angle = Math.abs(Math.atan2(fp.x, Math.max(1, fp.y)));
    const fenceDist = 122 - (angle / (Math.PI / 4)) * 22;
    if (dist >= fenceDist) {
      fp.settled = true;
      if (!fp.bounced && fp.z > 2.0) {
        finishPlay('HR', `HOME RUN!! (${Math.round(dist + fp.z * 1.4)}m)`);
      } else {
        finishPlay('DOUBLE', 'フェンス直撃ツーベース！');
      }
    }
  }

  function resolveStrike(swung) {
    M.strikes++;
    showCutin(swung ? 'STRIKE! (空振り)' : 'STRIKE!');
    if (M.strikes >= 3) {
      const bat = curBatter(), pit = curPitcher();
      if (isPlayerBatting()) { AppRef.getData().baseballStats.teamAB++; recordPlayerStat(bat.id, { ab:1, so:1 }); }
      else recordPlayerStat(pit.id, { k:1 });
      finishPlay('OUT_SO', '三振アウト！');
    } else {
      setTimeout(prepareNextPitch, 700);
    }
  }

  function resolveBall() {
    M.balls++;
    showCutin('BALL');
    if (M.balls >= 4) {
      finishPlay('WALK', 'フォアボール（四球）');
    } else {
      setTimeout(prepareNextPitch, 650);
    }
  }

  function finishPlay(code, label) {
    showCutin(label);
    const bat = curBatter();
    const pit = curPitcher();
    const off = curOffSide();
    const d = AppRef.getData();
    let runsScored = 0;

    if (code.startsWith('OUT')) {
      M.outs++;
      if (code !== 'OUT_SO' && isPlayerBatting()) {
        d.baseballStats.teamAB++;
        recordPlayerStat(bat.id, { ab:1 });
      }
      if (!isPlayerBatting()) {
        d.baseballStats.teamIP += 1 / 3;
        recordPlayerStat(pit.id, { ip: 1 / 3 });
      }
    } else {
      const bases = code === 'HR' ? 4 : code === 'DOUBLE' ? 2 : 1;
      if (code !== 'WALK' && isPlayerBatting()) {
        d.baseballStats.teamAB++;
        d.baseballStats.teamH++;
        if (code === 'HR') d.baseballStats.teamHR++;
        recordPlayerStat(bat.id, { ab:1, h:1, hr: code==='HR'?1:0 });
      }
      // ランナー進塁
      for (let i = 2; i >= 0; i--) {
        if (M.runners[i]) {
          if (i + bases >= 3) { runsScored++; M.runners[i] = null; }
          else { M.runners[i + bases] = M.runners[i]; M.runners[i] = null; }
        }
      }
      if (bases === 4) runsScored++;
      else M.runners[bases - 1] = bat.name;

      M.score[off] += runsScored;
      if (runsScored > 0) {
        if (isPlayerBatting()) recordPlayerStat(bat.id, { rbi: runsScored });
        else { d.baseballStats.teamER += runsScored; recordPlayerStat(pit.id, { er: runsScored }); }
      }
    }

    M.batIdx[off]++;
    AppRef.saveData();
    updateHUD();

    setTimeout(() => {
      if (M.outs >= 3) {
        M.outs = 0;
        M.runners = [null, null, null];
        if (M.half === 'top') {
          if (M.inning >= M.maxInnings && M.score.home > M.score.away) { endMatch(); return; }
          M.half = 'bot';
          showCutin(`${M.inning}回裏 攻守交代`);
        } else {
          if (M.inning >= M.maxInnings) { endMatch(); return; }
          M.inning++;
          M.half = 'top';
          showCutin(`${M.inning}回表 攻守交代`);
        }
      }
      beginAtBat();
    }, 1250);
  }

  function endMatch() {
    M.subPhase = 'over';
    const mySc = M.score[M.playerSide];
    const oppSc = M.score[M.playerSide === 'away' ? 'home' : 'away'];
    const d = AppRef.getData();
    d.stats.totalPlay++;
    d.baseballStats.games++;

    let title = 'DRAW';
    if (mySc > oppSc) {
      title = 'VICTORY!!';
      d.stats.totalWin++;
      d.baseballStats.wins++;
      AppRef.sfx.win();
      AppRef.addReward(200, 90, '試合勝利！');
    } else if (mySc < oppSc) {
      title = 'LOSE...';
      d.baseballStats.losses++;
      AppRef.sfx.lose();
      AppRef.addReward(40, 25, '試合終了');
    } else {
      d.baseballStats.draws++;
      AppRef.addReward(80, 40, '引き分け');
    }
    AppRef.saveData();
    showCutin(`${title} (${mySc} - ${oppSc})`);
    renderControls();
  }

  // ===== 60fps Canvas 描画ループ =====
  function gameLoop() {
    if (!canvas || !ctx || !M) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (M.subPhase === 'field_play' && M.fieldPlay) {
      stepFieldPlay();
      drawStadiumField(W, H);
    } else {
      drawBatterBoxView(W, H);
      // 投球リングアニメーション
      if (M.subPhase === 'pitch_ring') {
        M.ringRadius -= 0.022;
        if (M.ringRadius <= 0.15) {
          // 時間切れで自動投球（甘め）
          launchPitch(M.selectedPitch, M.targetCourse.x, M.targetCourse.y, 0.35);
        }
      }
      // ボール飛行アニメーション
      if (M.subPhase === 'ball_flight' && M.pitchFlight) {
        const pf = M.pitchFlight;
        pf.t++;
        // CPU打撃の自動スイング
        if (!isPlayerBatting() && !M.isOnline && !pf.swung && pf.t >= pf.dur - 1) {
          const isStrike = Math.abs(pf.endX + pf.breakX) <= 1.05 && Math.abs(pf.endY + pf.breakY) <= 1.05;
          if (isStrike || Math.random() < 0.25) {
            M.cursor.x = pf.endX + pf.breakX + (Math.random() - 0.5) * 0.65;
            M.cursor.y = pf.endY + pf.breakY + (Math.random() - 0.5) * 0.65;
            M.swingMode = Math.random() < 0.35 ? 'power' : 'meet';
            triggerSwing();
          }
        }
        // ミット到達（見送り判定）
        if (!pf.swung && pf.t >= pf.dur + 8) {
          const fx = pf.endX + pf.breakX;
          const fy = pf.endY + pf.breakY;
          M.subPhase = 'idle';
          if (Math.abs(fx) <= 1.05 && Math.abs(fy) <= 1.05) resolveStrike(false);
          else resolveBall();
        }
      }
    }
    rafId = requestAnimationFrame(gameLoop);
  }

  function getZoneRect(W, H) {
    const zw = Math.min(130, W * 0.36);
    const zh = zw * 1.28;
    return { x: (W - zw) / 2, y: H * 0.48 - zh / 2, w: zw, h: zh };
  }

  function drawBatterBoxView(W, H) {
    // 球場背景（ナイター空・芝・マウンド・ダート）
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.42);
    sky.addColorStop(0, '#070f24'); sky.addColorStop(1, '#1e293b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.42);

    ctx.fillStyle = '#15803d'; ctx.fillRect(0, H * 0.42, W, H * 0.28);
    ctx.fillStyle = '#7c4a27'; ctx.fillRect(0, H * 0.70, W, H * 0.30);

    // マウンド＆投手シルエット
    ctx.fillStyle = '#8d552d';
    ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.44, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(W * 0.5 - 8, H * 0.32, 16, 36);
    ctx.beginPath(); ctx.arc(W * 0.5, H * 0.30, 8, 0, Math.PI * 2); ctx.fill();

    // ストライクゾーン白枠
    const z = getZoneRect(W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2;
    ctx.strokeRect(z.x, z.y, z.w, z.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(z.x + (z.w / 3) * i, z.y); ctx.lineTo(z.x + (z.w / 3) * i, z.y + z.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(z.x, z.y + (z.h / 3) * i); ctx.lineTo(z.x + z.w, z.y + (z.h / 3) * i); ctx.stroke();
    }

    // 打撃時：紫＆緑のミートカーソル
    if (isPlayerBatting() && M.subPhase !== 'over') {
      const cx = z.x + (M.cursor.x + 1) * 0.5 * z.w;
      const cy = z.y + (M.cursor.y + 1) * 0.5 * z.h;
      const cw = M.swingMode === 'power' ? 32 : M.swingMode === 'bunt' ? 54 : 46;
      ctx.fillStyle = 'rgba(168,85,247,0.38)';
      ctx.beginPath(); ctx.ellipse(cx, cy, cw, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.stroke();
    }

    // 投球時：コース指定ガイド＆リリースリング
    if (!isPlayerBatting() && (M.subPhase === 'pitch_course' || M.subPhase === 'pitch_ring')) {
      const tx = z.x + (M.targetCourse.x + 1) * 0.5 * z.w;
      const ty = z.y + (M.targetCourse.y + 1) * 0.5 * z.h;
      ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, ty, 12, 0, Math.PI * 2); ctx.stroke();
      if (M.subPhase === 'pitch_ring') {
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tx, ty, 12 + M.ringRadius * 48, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 飛行中のボール（奥行きパース描画）
    if (M.subPhase === 'ball_flight' && M.pitchFlight) {
      const pf = M.pitchFlight;
      const p = Math.min(1.15, pf.t / pf.dur);
      const breakCurve = p * p * p; // 手元で鋭く曲がる
      const curX = pf.startX + (pf.endX - pf.startX) * p + pf.breakX * breakCurve;
      const curY = pf.startY + (pf.endY - pf.startY) * p + pf.breakY * breakCurve;
      const sx = z.x + (curX + 1) * 0.5 * z.w;
      const sy = H * 0.34 + (z.y + (curY + 1) * 0.5 * z.h - H * 0.34) * p;
      const r = 3 + p * 9;

      // 落下予測サークル（打者サポート）
      if (p > 0.35 && isPlayerBatting()) {
        const ex = z.x + (pf.endX + pf.breakX + 1) * 0.5 * z.w;
        const ey = z.y + (pf.endY + pf.breakY + 1) * 0.5 * z.h;
        ctx.strokeStyle = 'rgba(255,230,128,0.55)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(ex, ey, 10, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1; ctx.stroke();
    }

    // 現在の打者・投手ラベル
    const bat = curBatter(), pit = curPitcher();
    ctx.fillStyle = 'rgba(7,11,20,0.8)';
    ctx.fillRect(8, H - 34, W - 16, 26);
    ctx.strokeStyle = '#d4af37'; ctx.strokeRect(8, H - 34, W - 16, 26);
    ctx.fillStyle = '#ffe680'; ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`打: ${bat.name} (${bat.rank})`, 16, H - 17);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`投: ${pit.name} (${M.pitchCount[curDefSide()]}球)`, W * 0.54, H - 17);
  }

  function drawStadiumField(W, H) {
    const fp = M.fieldPlay;
    // 外野スタンド〜芝俯瞰
    ctx.fillStyle = '#0c182c'; ctx.fillRect(0, 0, W, H);
    const ox = W / 2, oy = H * 0.88;
    const scale = Math.min(W, H) / 145;

    // 扇形フィールド
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, 122 * scale, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 3; ctx.stroke();

    // 内野ダイヤモンド
    ctx.fillStyle = '#7c4a27';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + 20 * scale, oy - 20 * scale);
    ctx.lineTo(ox, oy - 40 * scale);
    ctx.lineTo(ox - 20 * scale, oy - 20 * scale);
    ctx.closePath(); ctx.fill();

    // 9人の野手描画
    fp.fielders.forEach(f => {
      const fx = ox + f.x * scale;
      const fy = oy - f.y * scale;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    });

    // 打球の弾道ライン
    if (fp.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255,230,128,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      fp.trail.forEach((pt, i) => {
        const tx = ox + pt.x * scale;
        const ty = oy - pt.y * scale - pt.z * scale * 0.75;
        if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
      });
      ctx.stroke();
    }

    // ボール＆影
    const bx = ox + fp.x * scale;
    const by = oy - fp.y * scale;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(bx, by, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(bx, by - fp.z * scale * 0.75, 5 + fp.z * 0.12, 0, Math.PI * 2); ctx.fill();
  }

  function bindCanvasInput() {
    const wrap = root.querySelector('#bb-cwrap');
    let dragging = false;

    wrap.addEventListener('pointerdown', e => {
      if (e.target.closest('.bb-pcard')) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const z = getZoneRect(canvas.width, canvas.height);

      if (isPlayerBatting()) {
        dragging = true;
        M.cursor.x = Math.max(-1.2, Math.min(1.2, ((px - z.x) / z.w) * 2 - 1));
        M.cursor.y = Math.max(-1.2, Math.min(1.2, ((py - z.y) / z.h) * 2 - 1));
      } else if (M.subPhase === 'pitch_course') {
        M.targetCourse.x = Math.max(-1.15, Math.min(1.15, ((px - z.x) / z.w) * 2 - 1));
        M.targetCourse.y = Math.max(-1.15, Math.min(1.15, ((py - z.y) / z.h) * 2 - 1));
        M.ringRadius = 1.0;
        M.subPhase = 'pitch_ring';
        AppRef.sfx.tap();
      } else if (M.subPhase === 'pitch_ring') {
        // リングが小さいほどナイスピッチ！
        const acc = Math.max(0.2, 1 - Math.abs(M.ringRadius - 0.18) * 1.4);
        if (acc > 0.82) showCutin('NICE PITCH!');
        launchPitch(M.selectedPitch, M.targetCourse.x, M.targetCourse.y, acc);
      }
    });

    wrap.addEventListener('pointermove', e => {
      if (!dragging || !isPlayerBatting()) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const z = getZoneRect(canvas.width, canvas.height);
      M.cursor.x = Math.max(-1.2, Math.min(1.2, ((px - z.x) / z.w) * 2 - 1));
      M.cursor.y = Math.max(-1.2, Math.min(1.2, ((py - z.y) / z.h) * 2 - 1));
    });

    wrap.addEventListener('pointerup', () => {
      if (dragging && isPlayerBatting() && M.subPhase === 'ball_flight') {
        triggerSwing();
      }
      dragging = false;
    });
  }

  function updateHUD() {
    if (!root || !M) return;
    const sc = root.querySelector('#bb-hud-score');
    const rn = root.querySelector('#bb-hud-runners');
    const bso = root.querySelector('#bb-hud-bso');
    if (sc) sc.textContent = `${M.inning}${M.half==='top'?'表':'裏'}  ${M.score.away} - ${M.score.home}`;
    if (rn) {
      const rList = [];
      if (M.runners[0]) rList.push('1塁');
      if (M.runners[1]) rList.push('2塁');
      if (M.runners[2]) rList.push('3塁');
      rn.textContent = rList.length ? '走者: ' + rList.join('・') : '走者なし';
    }
    if (bso) {
      const dots = (cnt, max, cls) => Array.from({length:max}, (_,i) => `<span class="bb-dot ${i<cnt?cls:''}"></span>`).join('');
      bso.innerHTML = `B${dots(M.balls,3,'b')} S${dots(M.strikes,2,'s')} O${dots(M.outs,2,'o')}`;
    }
  }

  function renderControls() {
    const bar = root && root.querySelector('#bb-ctrl');
    if (!bar || !M) return;
    if (M.subPhase === 'over') {
      bar.innerHTML = `<button class="pro-btn gold" style="grid-column:1/-1;" onclick="window._bb.go('hub')">試合終了・ホームへ戻る</button>`;
      return;
    }
    if (isPlayerBatting()) {
      bar.innerHTML = `
        <button class="pro-btn ${M.swingMode==='bunt'?'blue':''}" onclick="window._bb.setMode('bunt')">バント</button>
        <button class="pro-btn ${M.swingMode==='power'?'red':'gold'}" onclick="window._bb.togglePower()">${M.swingMode==='power'?'強振中':'ミート中'}</button>
        <button class="pro-btn" onclick="window._bb.swingBtn()">スイング</button>
      `;
    } else {
      bar.innerHTML = `
        <button class="pro-btn" onclick="window._bb.autoPitch()">配球おまかせ</button>
        <button class="pro-btn blue" onclick="window._bb.changePitcher()">投手交代</button>
        <button class="pro-btn red" onclick="window._bb.walkBatter()">敬遠</button>
      `;
    }
  }

  function onNetMessage(msg) {
    if (!root || !M || !M.isOnline) return;
    if (msg.type === 'bb_pitch' && isPlayerBatting()) {
      launchPitch(msg.pitch, msg.cx, msg.cy, 0.9);
    }
  }

  // ===== 外部ハンドラ =====
  window._bb = {
    go: v => {
      AppRef.sfx.tap();
      cancelAnimationFrame(rafId);
      if (M) clearTimeout(M.cpuTimer);
      M = null; draftCustom = null; swapSlot = null;
      view = v;
      if (v === 'hub') renderHub();
      else if (v === 'order') renderOrder();
      else if (v === 'custom') renderCustom();
      else if (v === 'stats') renderStats();
    },
    pickSwap: (group, idx) => { AppRef.sfx.tap(); swapSlot = { group, idx }; renderOrder(); },
    cancelSwap: () => { AppRef.sfx.tap(); swapSlot = null; renderOrder(); },
    applySwap: pid => {
      AppRef.sfx.score();
      const d = AppRef.getData();
      const arr = d.baseballOrder[swapSlot.group];
      const existIdx = arr.indexOf(pid);
      if (existIdx >= 0) {
        // 既にオーダー内にいる場合は打順・枠を入れ替え
        [arr[swapSlot.idx], arr[existIdx]] = [arr[existIdx], arr[swapSlot.idx]];
      } else {
        arr[swapSlot.idx] = pid;
      }
      AppRef.saveData();
      swapSlot = null;
      renderOrder();
    },
    cSlot: idx => { AppRef.sfx.tap(); customSlotIdx = idx; draftCustom = null; renderCustom(); },
    cType: t => {
      AppRef.sfx.tap();
      draftCustom.type = t;
      draftCustom.pos = t === 'batter' ? '遊' : '先発';
      draftCustom.abilities = t === 'batter'
        ? [ABILITIES_BATTER[0], ABILITIES_BATTER[3], ABILITIES_BATTER[4]]
        : [ABILITIES_PITCHER[0], ABILITIES_PITCHER[1], ABILITIES_PITCHER[3]];
      renderCustom();
    },
    cSet: (k, val, noRender) => { draftCustom[k] = val; if (!noRender) renderCustom(); },
    cPitch: (dir, name, lv) => {
      if (!draftCustom.pitches) draftCustom.pitches = [];
      const idx = draftCustom.pitches.findIndex(p => p.dir === dir);
      if (name === '') {
        if (idx >= 0) draftCustom.pitches.splice(idx, 1);
      } else if (name !== null) {
        const pr = PITCH_PRESETS[dir].find(x => x.name === name) || PITCH_PRESETS[dir][0];
        if (idx >= 0) { draftCustom.pitches[idx].name = pr.name; draftCustom.pitches[idx].kmh = pr.kmh; }
        else draftCustom.pitches.push({ name: pr.name, dir, lv: 4, rank: 'A', kmh: pr.kmh });
      } else if (lv !== null && idx >= 0) {
        draftCustom.pitches[idx].lv = lv;
        draftCustom.pitches[idx].rank = lv >= 6 ? 'S' : lv >= 4 ? 'A' : 'B';
      }
      renderCustom();
    },
    cAb: (slot, name) => {
      const list = draftCustom.type === 'batter' ? ABILITIES_BATTER : ABILITIES_PITCHER;
      const found = list.find(a => a.name === name);
      if (found) draftCustom.abilities[slot] = found;
    },
    cSave: () => {
      const d = AppRef.getData();
      draftCustom.name = (draftCustom.name || 'マイ選手').trim();
      d.customPlayers[customSlotIdx] = JSON.parse(JSON.stringify(draftCustom));
      AppRef.saveData();
      AppRef.sfx.win();
      AppRef.toast(`${draftCustom.name} を登録しました！（オーダー編成から組み込めます）`);
      renderCustom();
    },
    openVS,
    startMatch,
    selectPitch: idx => {
      AppRef.sfx.tap();
      M.selectedPitch = curPitcher().pitches[idx];
      M.subPhase = 'pitch_course';
      root.querySelector('#bb-radial').style.display = 'none';
      AppRef.toast('投げたいコースをタップ！');
    },
    setMode: m => { AppRef.sfx.tap(); M.swingMode = m; renderControls(); },
    togglePower: () => { AppRef.sfx.tap(); M.swingMode = M.swingMode === 'power' ? 'meet' : 'power'; renderControls(); },
    swingBtn: () => triggerSwing(),
    autoPitch: () => {
      if (M.subPhase !== 'pitch_select' && M.subPhase !== 'pitch_course') return;
      const pit = curPitcher();
      const pt = pit.pitches[Math.floor(Math.random() * pit.pitches.length)];
      launchPitch(pt, (Math.random() * 1.6 - 0.8), (Math.random() * 1.6 - 0.8), 0.88);
    },
    changePitcher: () => {
      AppRef.sfx.tap();
      const side = curDefSide();
      M.pitIdx[side] = (M.pitIdx[side] + 1) % 3;
      M.pitchCount[side] = 0;
      showCutin(`投手交代：${curPitcher().name}`);
      prepareNextPitch();
    },
    walkBatter: () => { AppRef.sfx.tap(); finishPlay('WALK', '敬遠（申告四球）'); }
  };

  App.registerGame('baseball', {
    mount(el, app) {
      root = el;
      AppRef = app;
      injectStyle();
      AppRef.net.onMessage(onNetMessage);
      view = 'hub';
      renderHub();
    },
    unmount() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      if (M) clearTimeout(M.cpuTimer);
      if (AppRef) AppRef.net.offMessage(onNetMessage);
      M = null;
      root = null;
    }
  });
})();
