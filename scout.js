/* =========================================================
   プロスピ風 スカウト＆選手データベース (scout.js) - Step 2
   絵文字不使用・SVG＆メタリックCSS完全版
   ========================================================= */
(function() {
  // ===== 選手マスターデータベース（Step 3 野球エンジンと完全共有） =====
  const PLAYERS_DB = [
    // --- Sランク 野手 (スピ4700) ---
    { id:'s_b1', name:'バース', team:'OB', rank:'S', spirits:4700, type:'batter', pos:'一',
      meet:86, power:91, speed:58, catch:65, throw:64, arm:68, traj:'アーチスト',
      abilities:[{name:'超アーチスト', rate:60}, {name:'広角打法・改', rate:50}, {name:'威圧感', rate:100}] },
    { id:'s_b2', name:'イチロー', team:'OB', rank:'S', spirits:4700, type:'batter', pos:'右',
      meet:93, power:72, speed:92, catch:88, throw:90, arm:95, traj:'ラインドライブ',
      abilities:[{name:'超アベレージヒッター', rate:60}, {name:'レーザービーム・改', rate:100}, {name:'広角打法', rate:50}] },
    { id:'s_b3', name:'大谷 翔平', team:'MLB', rank:'S', spirits:4700, type:'batter', pos:'指',
      meet:84, power:94, speed:83, catch:70, throw:78, arm:88, traj:'アーチスト',
      abilities:[{name:'超アーチスト', rate:60}, {name:'広角打法・改', rate:50}, {name:'チャンス◎', rate:70}] },
    { id:'s_b4', name:'前田 智徳', team:'OB', rank:'S', spirits:4700, type:'batter', pos:'中',
      meet:89, power:80, speed:75, catch:82, throw:80, arm:82, traj:'ラインドライブ',
      abilities:[{name:'超アベレージヒッター', rate:60}, {name:'広角打法・改', rate:50}, {name:'粘り打ち◎', rate:70}] },
    { id:'s_b5', name:'村上 宗隆', team:'ヤ', rank:'S', spirits:4700, type:'batter', pos:'三',
      meet:78, power:90, speed:71, catch:64, throw:68, arm:74, traj:'アーチスト',
      abilities:[{name:'超アーチスト', rate:60}, {name:'パワーヒッター・改', rate:50}, {name:'チャンス◎', rate:65}] },
    { id:'s_b6', name:'柳田 悠岐', team:'ソ', rank:'S', spirits:4700, type:'batter', pos:'右',
      meet:83, power:86, speed:80, catch:72, throw:74, arm:82, traj:'アーチスト',
      abilities:[{name:'超アーチスト', rate:60}, {name:'広角打法・改', rate:50}, {name:'チャンス', rate:60}] },
    { id:'s_b7', name:'坂本 勇人', team:'巨', rank:'S', spirits:4700, type:'batter', pos:'遊',
      meet:82, power:80, speed:76, catch:84, throw:85, arm:80, traj:'パワーヒッター',
      abilities:[{name:'超パワーヒッター', rate:60}, {name:'広角打法・改', rate:50}, {name:'守備職人', rate:100}] },
    { id:'s_b8', name:'岡本 和真', team:'巨', rank:'S', spirits:4700, type:'batter', pos:'三',
      meet:79, power:86, speed:65, catch:76, throw:78, arm:76, traj:'アーチスト',
      abilities:[{name:'超アーチスト', rate:60}, {name:'広角打法・改', rate:50}, {name:'チャンス', rate:60}] },
    { id:'s_b9', name:'近本 光司', team:'神', rank:'S', spirits:4700, type:'batter', pos:'中',
      meet:84, power:70, speed:88, catch:85, throw:80, arm:76, traj:'中弾道',
      abilities:[{name:'超アベレージヒッター', rate:60}, {name:'盗塁◎', rate:70}, {name:'粘り打ち', rate:60}] },
    { id:'s_b10', name:'古田 敦也', team:'OB', rank:'S', spirits:4700, type:'batter', pos:'捕',
      meet:85, power:81, speed:66, catch:92, throw:94, arm:90, traj:'高弾道',
      abilities:[{name:'超アベレージヒッター', rate:60}, {name:'キャッチャー◎', rate:100}, {name:'広角打法', rate:50}] },

    // --- Sランク 投手 (スピ4700) ---
    { id:'s_p1', name:'山本 由伸', team:'MLB', rank:'S', spirits:4700, type:'pitcher', pos:'先発',
      stuff:88, control:86, stamina:85, velo:158,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:158},
        {name:'カットボール', dir:'left', lv:4, rank:'B', kmh:146},
        {name:'カーブ', dir:'dl', lv:5, rank:'A', kmh:122},
        {name:'フォーク', dir:'down', lv:6, rank:'A', kmh:145},
        {name:'ツーシーム', dir:'right', lv:4, rank:'B', kmh:152}
      ],
      abilities:[{name:'超奪三振', rate:60}, {name:'ノビ・改', rate:50}, {name:'対ピンチ◎', rate:70}] },
    { id:'s_p2', name:'佐々木 朗希', team:'ロ', rank:'S', spirits:4700, type:'pitcher', pos:'先発',
      stuff:89, control:78, stamina:79, velo:164,
      pitches:[
        {name:'ストレート', dir:'up', lv:6, rank:'S', kmh:164},
        {name:'スライダー', dir:'left', lv:4, rank:'B', kmh:142},
        {name:'フォーク', dir:'down', lv:6, rank:'S', kmh:148}
      ],
      abilities:[{name:'超奪三振', rate:60}, {name:'超ノビ◎', rate:60}, {name:'キレ', rate:50}] },
    { id:'s_p3', name:'ダルビッシュ 有', team:'MLB', rank:'S', spirits:4700, type:'pitcher', pos:'先発',
      stuff:87, control:83, stamina:84, velo:156,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:156},
        {name:'スライダー', dir:'left', lv:6, rank:'S', kmh:136},
        {name:'カーブ', dir:'dl', lv:4, rank:'B', kmh:118},
        {name:'スプリット', dir:'down', lv:4, rank:'B', kmh:143},
        {name:'ツーシーム', dir:'right', lv:5, rank:'A', kmh:153}
      ],
      abilities:[{name:'超奪三振', rate:60}, {name:'キレ・改', rate:50}, {name:'対ピンチ◎', rate:70}] },
    { id:'s_p4', name:'千賀 滉大', team:'MLB', rank:'S', spirits:4700, type:'pitcher', pos:'先発',
      stuff:86, control:76, stamina:83, velo:160,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:160},
        {name:'カットボール', dir:'left', lv:4, rank:'B', kmh:145},
        {name:'お化けフォーク', dir:'down', lv:7, rank:'S', kmh:140}
      ],
      abilities:[{name:'超奪三振', rate:60}, {name:'ノビ・改', rate:50}, {name:'対ピンチ', rate:60}] },
    { id:'s_p5', name:'藤川 球児', team:'OB', rank:'S', spirits:4700, type:'pitcher', pos:'抑え',
      stuff:90, control:80, stamina:62, velo:156,
      pitches:[
        {name:'火の玉ストレート', dir:'up', lv:7, rank:'S', kmh:156},
        {name:'カーブ', dir:'dl', lv:3, rank:'C', kmh:118},
        {name:'フォーク', dir:'down', lv:5, rank:'A', kmh:138}
      ],
      abilities:[{name:'超ノビ◎', rate:70}, {name:'奪三振・改', rate:55}, {name:'威圧感', rate:100}] },

    // --- Aランク 野手 (スピ3700) ---
    { id:'a_b1', name:'佐藤 輝明', team:'神', rank:'A', spirits:3700, type:'batter', pos:'三',
      meet:66, power:82, speed:75, catch:65, throw:72, arm:80, traj:'パワーヒッター',
      abilities:[{name:'パワーヒッター', rate:55}, {name:'広角打法', rate:45}] },
    { id:'a_b2', name:'牧 秀悟', team:'De', rank:'A', spirits:3700, type:'batter', pos:'二',
      meet:76, power:80, speed:68, catch:72, throw:74, arm:74, traj:'高弾道',
      abilities:[{name:'チャンス◎', rate:65}, {name:'広角打法', rate:45}] },
    { id:'a_b3', name:'近藤 健介', team:'ソ', rank:'A', spirits:3700, type:'batter', pos:'左',
      meet:82, power:76, speed:70, catch:74, throw:72, arm:74, traj:'ラインドライブ',
      abilities:[{name:'アベレージヒッター', rate:55}, {name:'選球眼', rate:100}] },
    { id:'a_b4', name:'源田 壮亮', team:'西', rank:'A', spirits:3700, type:'batter', pos:'遊',
      meet:74, power:60, speed:82, catch:90, throw:88, arm:82, traj:'低弾道',
      abilities:[{name:'守備職人', rate:100}, {name:'粘り打ち', rate:60}] },
    { id:'a_b5', name:'森 友哉', team:'オ', rank:'A', spirits:3700, type:'batter', pos:'捕',
      meet:78, power:77, speed:67, catch:75, throw:78, arm:80, traj:'高弾道',
      abilities:[{name:'チャンス', rate:60}, {name:'広角打法', rate:45}] },

    // --- Aランク 投手 (スピ3700) ---
    { id:'a_p1', name:'今永 昇太', team:'MLB', rank:'A', spirits:3700, type:'pitcher', pos:'先発',
      stuff:80, control:81, stamina:79, velo:152,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:152},
        {name:'スライダー', dir:'left', lv:4, rank:'B', kmh:134},
        {name:'チェンジアップ', dir:'down', lv:4, rank:'B', kmh:136}
      ],
      abilities:[{name:'奪三振', rate:55}, {name:'ノビ', rate:50}] },
    { id:'a_p2', name:'宮城 大弥', team:'オ', rank:'A', spirits:3700, type:'pitcher', pos:'先発',
      stuff:78, control:80, stamina:80, velo:151,
      pitches:[
        {name:'ストレート', dir:'up', lv:4, rank:'B', kmh:151},
        {name:'スライダー', dir:'left', lv:5, rank:'A', kmh:133},
        {name:'スローカーブ', dir:'dl', lv:4, rank:'B', kmh:96},
        {name:'チェンジアップ', dir:'down', lv:4, rank:'B', kmh:132}
      ],
      abilities:[{name:'対ピンチ', rate:60}, {name:'キレ', rate:50}] },
    { id:'a_p3', name:'モイネロ', team:'ソ', rank:'A', spirits:3700, type:'pitcher', pos:'中継',
      stuff:82, control:76, stamina:72, velo:155,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:155},
        {name:'カーブ', dir:'dl', lv:6, rank:'S', kmh:119},
        {name:'チェンジアップ', dir:'down', lv:4, rank:'B', kmh:135}
      ],
      abilities:[{name:'奪三振', rate:60}, {name:'キレ', rate:55}] },
    { id:'a_p4', name:'大勢', team:'巨', rank:'A', spirits:3700, type:'pitcher', pos:'抑え',
      stuff:81, control:75, stamina:60, velo:158,
      pitches:[
        {name:'ストレート', dir:'up', lv:5, rank:'A', kmh:158},
        {name:'スライダー', dir:'left', lv:4, rank:'B', kmh:138},
        {name:'フォーク', dir:'down', lv:5, rank:'A', kmh:142}
      ],
      abilities:[{name:'ノビ', rate:55}, {name:'対ピンチ', rate:60}] },

    // --- Bランク 野手・投手 (スピ2700) ---
    { id:'b_b1', name:'周東 佑京', team:'ソ', rank:'B', spirits:2700, type:'batter', pos:'中',
      meet:66, power:54, speed:94, catch:72, throw:70, arm:72, traj:'低弾道', abilities:[{name:'盗塁◎', rate:80}] },
    { id:'b_b2', name:'中野 拓夢', team:'神', rank:'B', spirits:2700, type:'batter', pos:'二',
      meet:72, power:58, speed:82, catch:76, throw:74, arm:70, traj:'低弾道', abilities:[{name:'粘り打ち', rate:60}] },
    { id:'b_b3', name:'万波 中正', team:'日', rank:'B', spirits:2700, type:'batter', pos:'右',
      meet:64, power:78, speed:74, catch:70, throw:78, arm:92, traj:'パワーヒッター', abilities:[{name:'レーザービーム', rate:100}] },
    { id:'b_b4', name:'細川 成也', team:'中', rank:'B', spirits:2700, type:'batter', pos:'左',
      meet:67, power:77, speed:64, catch:64, throw:66, arm:72, traj:'高弾道', abilities:[{name:'パワーヒッター', rate:50}] },
    { id:'b_b5', name:'甲斐 拓也', team:'ソ', rank:'B', spirits:2700, type:'batter', pos:'捕',
      meet:62, power:65, speed:62, catch:80, throw:86, arm:90, traj:'中弾道', abilities:[{name:'キャッチャー', rate:100}] },
    { id:'b_p1', name:'戸郷 翔征', team:'巨', rank:'B', spirits:2700, type:'pitcher', pos:'先発',
      stuff:74, control:73, stamina:78, velo:152,
      pitches:[{name:'ストレート', dir:'up', lv:4, rank:'B', kmh:152},{name:'フォーク', dir:'down', lv:5, rank:'A', kmh:138},{name:'スライダー', dir:'left', lv:3, rank:'C', kmh:132}],
      abilities:[{name:'奪三振', rate:50}] },
    { id:'b_p2', name:'高橋 宏斗', team:'中', rank:'B', spirits:2700, type:'pitcher', pos:'先発',
      stuff:76, control:72, stamina:74, velo:156,
      pitches:[{name:'ストレート', dir:'up', lv:5, rank:'A', kmh:156},{name:'スプリット', dir:'down', lv:5, rank:'A', kmh:143},{name:'カットボール', dir:'left', lv:3, rank:'C', kmh:142}],
      abilities:[{name:'ノビ', rate:50}] },
    { id:'b_p3', name:'平良 海馬', team:'西', rank:'B', spirits:2700, type:'pitcher', pos:'中継',
      stuff:77, control:71, stamina:70, velo:158,
      pitches:[{name:'ストレート', dir:'up', lv:5, rank:'A', kmh:158},{name:'カットボール', dir:'left', lv:4, rank:'B', kmh:146},{name:'フォーク', dir:'down', lv:4, rank:'B', kmh:140}],
      abilities:[{name:'対ピンチ', rate:55}] },
    { id:'b_p4', name:'栗林 良吏', team:'広', rank:'B', spirits:2700, type:'pitcher', pos:'抑え',
      stuff:75, control:75, stamina:58, velo:153,
      pitches:[{name:'ストレート', dir:'up', lv:4, rank:'B', kmh:153},{name:'フォーク', dir:'down', lv:5, rank:'A', kmh:137},{name:'カーブ', dir:'dl', lv:3, rank:'C', kmh:118}],
      abilities:[{name:'奪三振', rate:50}] }
  ];

  // グローバル公開（Step 3 野球ゲームから参照）
  window.ScoutDB = {
    ALL: PLAYERS_DB,
    getById: id => PLAYERS_DB.find(p => p.id === id),
    grade: v => v >= 90 ? 'S' : v >= 80 ? 'A' : v >= 70 ? 'B' : v >= 60 ? 'C' : v >= 50 ? 'D' : 'E',
    gradeColor: v => v >= 90 ? '#ff477e' : v >= 80 ? '#ff6b35' : v >= 70 ? '#facc15' : v >= 60 ? '#4ade80' : v >= 50 ? '#38bdf8' : '#94a3b8'
  };

  let boxFilter = 'ALL'; // 'ALL' | 'S' | 'A' | 'B'

  function injectStyle() {
    if (document.getElementById('scout-style')) return;
    const st = document.createElement('style');
    st.id = 'scout-style';
    st.textContent = `
      .sc-banner {
        position:relative; padding:16px 14px; border-radius:10px; overflow:hidden;
        background:radial-gradient(circle at 80% 20%, rgba(255,230,128,0.28), transparent 55%),
                   linear-gradient(135deg, #1e1b4b 0%, #0f172a 55%, #31102f 100%);
        border:2px solid #d4af37; box-shadow:0 6px 20px rgba(0,0,0,0.7);
        margin-bottom:12px;
      }
      .sc-banner-tag {
        display:inline-block; font-size:10px; font-weight:900; letter-spacing:1.5px;
        padding:2px 8px; border-radius:4px; background:linear-gradient(90deg,#f59e0b,#fef08a);
        color:#1a1000; margin-bottom:6px;
      }
      .sc-banner-title { font-size:20px; font-weight:900; color:#fff; letter-spacing:1px; text-shadow:0 2px 8px rgba(0,0,0,0.9); }
      .sc-banner-sub { font-size:11px; color:#cbd5e1; margin-top:4px; line-height:1.5; }
      .sc-rates { display:flex; gap:8px; margin-top:10px; font-size:10px; font-weight:800; }
      .sc-rate-pill { padding:2px 8px; border-radius:4px; background:rgba(0,0,0,0.65); border:1px solid #475569; }
      .sc-rate-pill.s { border-color:#f472b6; color:#f9a8d4; }
      .sc-rate-pill.a { border-color:#facc15; color:#fde047; }
      .sc-btns { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:12px; }
      .sc-filter-row { display:flex; gap:6px; margin-bottom:10px; }
      .sc-fbtn {
        flex:1; padding:7px 0; font-size:12px; font-weight:900; border-radius:6px;
        background:#0b1120; border:1px solid #475569; color:#94a3b8; cursor:pointer;
      }
      .sc-fbtn.active { background:linear-gradient(180deg,#fff1a8,#d4af37); color:#1a1000; border-color:#fff8cc; }
      .sc-box-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
      .sc-card {
        position:relative; border-radius:8px; padding:8px 6px; text-align:center;
        background:linear-gradient(180deg,#1e293b,#090d16); border:1.5px solid #64748b;
        cursor:pointer; overflow:hidden; box-shadow:0 3px 10px rgba(0,0,0,0.6);
      }
      .sc-card.rank-S {
        border:2px solid #ffe680;
        background:linear-gradient(145deg, #3b1d5e 0%, #14182b 50%, #4d2c0b 100%);
        box-shadow:0 0 14px rgba(255,215,0,0.35);
      }
      .sc-card.rank-A { border-color:#f59e0b; background:linear-gradient(145deg, #2d200a, #0f172a); }
      .sc-rank-badge {
        position:absolute; top:4px; left:4px; width:22px; height:22px; border-radius:4px;
        font-size:13px; font-weight:900; display:flex; align-items:center; justify-content:center;
      }
      .sc-rank-badge.S { background:linear-gradient(135deg,#ff477e,#facc15,#38bdf8); color:#111; }
      .sc-rank-badge.A { background:linear-gradient(135deg,#fde047,#ca8a04); color:#111; }
      .sc-rank-badge.B { background:linear-gradient(135deg,#e2e8f0,#64748b); color:#111; }
      .sc-pos-tag { position:absolute; top:4px; right:4px; font-size:9px; font-weight:900; padding:1px 5px; border-radius:3px; background:rgba(0,0,0,0.75); color:#00e5ff; border:1px solid #00e5ff; }
      .sc-pname { font-size:12px; font-weight:900; margin-top:24px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .sc-pspi { font-size:10px; font-weight:800; color:#ffe680; margin-top:2px; }
      .sc-pstat { font-size:9px; color:#94a3b8; margin-top:3px; }
      .sc-kiwami { position:absolute; bottom:4px; right:4px; font-size:9px; font-weight:900; color:#fde047; }

      /* スカウト演出オーバーレイ */
      #sc-anim-layer {
        position:fixed; inset:0; z-index:1500; background:#03060c;
        display:none; flex-direction:column; align-items:center; justify-content:center; padding:16px;
      }
      #sc-anim-layer.open { display:flex; }
      .sc-flash {
        position:absolute; inset:0; pointer-events:none; opacity:0;
        background:radial-gradient(circle, #fff 0%, #ffe680 35%, transparent 70%);
        transition:opacity 0.45s ease;
      }
      .sc-flash.boom { opacity:0.95; }
      .sc-res-title { font-size:20px; font-weight:900; color:#ffe680; letter-spacing:2px; margin-bottom:12px; z-index:2; }
      .sc-res-grid {
        display:grid; grid-template-columns:repeat(2,1fr); gap:8px;
        width:100%; max-width:380px; max-height:66vh; overflow-y:auto; z-index:2; padding:4px;
      }
      .sc-res-grid.single { grid-template-columns:1fr; max-width:220px; }
      .sc-detail-row { display:flex; justify-content:space-between; padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.08); font-size:13px; font-weight:800; }
      .sc-ab-chip { display:inline-block; font-size:11px; font-weight:800; padding:3px 8px; border-radius:4px; background:rgba(212,175,55,0.2); border:1px solid #d4af37; color:#ffe680; margin:3px 4px 0 0; }
    `;
    document.head.appendChild(st);
  }

  function rollOne(guaranteeA = false) {
    const r = Math.random() * 100;
    let rank = 'B';
    if (r < 12) rank = 'S';          // Sランク 12%（身内向け神排出率）
    else if (r < 42 || guaranteeA) rank = 'A'; // Aランク 30%（10連10枚目はA以上確定）
    const pool = PLAYERS_DB.filter(p => p.rank === rank);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pullScout(count) {
    const cost = count === 10 ? 900 : 100;
    const d = App.getData();
    if (d.coins < cost) {
      App.sfx.hit();
      App.toast(`コインが足りません（必要: ${cost}）`);
      return;
    }
    d.coins -= cost;
    if (!Array.isArray(d.players)) d.players = [];

    const results = [];
    let hasS = false;
    let refund = 0;

    for (let i = 0; i < count; i++) {
      const p = rollOne(count === 10 && i === 9);
      if (p.rank === 'S') hasS = true;
      const existing = d.players.find(x => x.id === p.id);
      if (existing) {
        existing.dupe = (existing.dupe || 0) + 1;
        refund += (p.rank === 'S' ? 80 : p.rank === 'A' ? 40 : 20);
        results.push({ player: p, isNew: false });
      } else {
        d.players.push({ id: p.id, dupe: 0, acquiredAt: Date.now() });
        results.push({ player: p, isNew: true });
      }
    }

    if (refund > 0) d.coins += refund;
    App.saveData();
    playScoutAnimation(results, hasS, refund);
  }

  function playScoutAnimation(results, hasS, refund) {
    let layer = document.getElementById('sc-anim-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'sc-anim-layer';
      document.body.appendChild(layer);
    }

    layer.innerHTML = `
      <div class="sc-flash" id="sc-flash"></div>
      <div style="font-size:13px; font-weight:900; color:#00e5ff; letter-spacing:3px; z-index:2;">SCOUTING...</div>
      <div style="font-size:26px; font-weight:900; color:${hasS ? '#ffe680' : '#fff'}; margin-top:8px; z-index:2;">
        ${hasS ? 'S RANK CONFIRMED!!' : 'PLAYER ARRIVING...'}
      </div>
    `;
    layer.classList.add('open');

    if (hasS) App.sfx.combo();
    else App.sfx.flip();

    setTimeout(() => {
      const fl = document.getElementById('sc-flash');
      if (fl) fl.classList.add('boom');
      if (hasS) App.sfx.win();
      else App.sfx.score();
    }, 420);

    setTimeout(() => {
      const cardsHtml = results.map(r => {
        const p = r.player;
        const mainStat = p.type === 'batter'
          ? `ミ${p.meet} / パ${p.power} / 走${p.speed}`
          : `球${p.stuff} / 制${p.control} / ス${p.stamina}`;
        return `
          <div class="sc-card rank-${p.rank}" onclick="window._scout.detail('${p.id}')">
            <div class="sc-rank-badge ${p.rank}">${p.rank}</div>
            <div class="sc-pos-tag">${p.pos}</div>
            <div class="sc-pname">${p.name}</div>
            <div class="sc-pspi">SPI ${p.spirits}</div>
            <div class="sc-pstat">${mainStat}</div>
            <div style="font-size:9px; font-weight:900; margin-top:4px; color:${r.isNew ? '#4ade80' : '#facc15'};">
              ${r.isNew ? 'NEW! 即戦力MAX' : '限界突破+1 (還元)'}
            </div>
          </div>
        `;
      }).join('');

      layer.innerHTML = `
        <div class="sc-res-title">${hasS ? 'S RANK ACQUIRED!' : 'SCOUT RESULT'}</div>
        <div class="sc-res-grid ${results.length === 1 ? 'single' : ''}">${cardsHtml}</div>
        ${refund > 0 ? `<div style="font-size:11px; color:#ffe680; margin-top:8px; font-weight:800;">被り選手を自動変換：+${refund} コイン還元</div>` : ''}
        <button class="pro-btn gold" style="margin-top:14px; width:220px;" onclick="window._scout.closeAnim()">確認して閉じる</button>
      `;
      renderScoutTab();
    }, 950);
  }

  function showDetail(playerId) {
    const p = window.ScoutDB.getById(playerId);
    if (!p) return;
    App.sfx.tap();
    const g = window.ScoutDB.grade;
    const gc = window.ScoutDB.gradeColor;

    let bodyHtml = '';
    if (p.type === 'batter') {
      bodyHtml = `
        <div class="sc-detail-row"><span>弾道</span><span style="color:#ffe680;">${p.traj}</span></div>
        <div class="sc-detail-row"><span>ミート</span><span style="color:${gc(p.meet)}">${g(p.meet)} (${p.meet})</span></div>
        <div class="sc-detail-row"><span>パワー</span><span style="color:${gc(p.power)}">${g(p.power)} (${p.power})</span></div>
        <div class="sc-detail-row"><span>走力</span><span style="color:${gc(p.speed)}">${g(p.speed)} (${p.speed})</span></div>
        <div class="sc-detail-row"><span>捕球 / 肩力</span><span>${g(p.catch)}(${p.catch}) / ${g(p.arm)}(${p.arm})</span></div>
      `;
    } else {
      const pitchList = p.pitches.map(pt =>
        `<span class="sc-ab-chip" style="border-color:#38bdf8; color:#bae6fd;">${pt.name} ${pt.kmh}km/h (${pt.rank}/変化${pt.lv})</span>`
      ).join('');
      bodyHtml = `
        <div class="sc-detail-row"><span>球威</span><span style="color:${gc(p.stuff)}">${g(p.stuff)} (${p.stuff})</span></div>
        <div class="sc-detail-row"><span>制球</span><span style="color:${gc(p.control)}">${g(p.control)} (${p.control})</span></div>
        <div class="sc-detail-row"><span>スタミナ</span><span style="color:${gc(p.stamina)}">${g(p.stamina)} (${p.stamina})</span></div>
        <div style="margin-top:8px; font-size:11px; color:#94a3b8; font-weight:800;">持ち球種</div>
        <div style="margin-top:2px;">${pitchList}</div>
      `;
    }

    const abHtml = (p.abilities || []).map(a =>
      `<span class="sc-ab-chip">${a.name} (${a.rate}%)</span>`
    ).join('');

    let modal = document.getElementById('sc-detail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'sc-detail-modal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="gold-panel modal-box">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="sc-rank-badge ${p.rank}" style="position:static;">${p.rank}</span>
            <div>
              <div style="font-size:17px; font-weight:900; color:#fff;">${p.name}</div>
              <div style="font-size:11px; color:#ffe680; font-weight:800;">${p.team} / ${p.pos} / スピリッツ ${p.spirits} (極)</div>
            </div>
          </div>
        </div>
        ${bodyHtml}
        <div style="margin-top:10px; font-size:11px; color:#94a3b8; font-weight:800;">特殊能力（Lv.5 MAX）</div>
        <div style="margin-top:2px;">${abHtml}</div>
        <button class="pro-btn gold" style="width:100%; margin-top:14px;" onclick="document.getElementById('sc-detail-modal').classList.remove('open')">閉じる</button>
      </div>
    `;
    modal.classList.add('open');
  }

  function renderScoutTab() {
    const container = document.getElementById('tab-scout');
    if (!container) return;
    const d = App.getData();
    if (!Array.isArray(d.players)) d.players = [];

    const owned = d.players
      .map(entry => ({ entry, p: window.ScoutDB.getById(entry.id) }))
      .filter(x => x.p)
      .filter(x => boxFilter === 'ALL' || x.p.rank === boxFilter)
      .sort((a, b) => b.p.spirits - a.p.spirits);

    const gridHtml = owned.length
      ? owned.map(({ entry, p }) => `
          <div class="sc-card rank-${p.rank}" onclick="window._scout.detail('${p.id}')">
            <div class="sc-rank-badge ${p.rank}">${p.rank}</div>
            <div class="sc-pos-tag">${p.pos}</div>
            <div class="sc-pname">${p.name}</div>
            <div class="sc-pspi">${p.spirits}</div>
            <div class="sc-pstat">${p.type === 'batter' ? `ミ${p.meet} パ${p.power}` : `球${p.stuff} 制${p.control}`}</div>
            ${entry.dupe > 0 ? `<div class="sc-kiwami">極+${entry.dupe}</div>` : ''}
          </div>
        `).join('')
      : `<div style="grid-column:1/-1; text-align:center; padding:22px; color:#94a3b8; font-size:12px;">まだ選手を獲得していません。上のスカウトから選手を獲得しよう！</div>`;

    container.innerHTML = `
      <div class="sc-banner">
        <div class="sc-banner-tag">PREMIUM SCOUT</div>
        <div class="sc-banner-title">STAR & LEGEND SCOUT</div>
        <div class="sc-banner-sub">獲得した選手はすべて育成MAX（極）で即戦力！<br>10連スカウトはAランク以上1名確定。</div>
        <div class="sc-rates">
          <span class="sc-rate-pill s">Sランク: 12%</span>
          <span class="sc-rate-pill a">Aランク: 30%</span>
          <span class="sc-rate-pill">Bランク: 58%</span>
        </div>
        <div class="sc-btns">
          <button class="pro-btn blue" onclick="window._scout.pull(1)">1回スカウト<br><span style="font-size:11px; color:#ffe680;">100 COIN</span></button>
          <button class="pro-btn gold" onclick="window._scout.pull(10)">10連スカウト<br><span style="font-size:11px;">900 COIN</span></button>
        </div>
      </div>

      <div class="sec-head">
        <div class="sec-title">選手BOX（所持: ${d.players.length} / ${PLAYERS_DB.length}）</div>
        <div class="sec-sub">タップで詳細能力</div>
      </div>
      <div class="sc-filter-row">
        ${['ALL','S','A','B'].map(f =>
          `<button class="sc-fbtn ${boxFilter === f ? 'active' : ''}" onclick="window._scout.filter('${f}')">${f}</button>`
        ).join('')}
      </div>
      <div class="sc-box-grid">${gridHtml}</div>
    `;
  }

  window._scout = {
    pull: n => pullScout(n),
    filter: f => { App.sfx.tap(); boxFilter = f; renderScoutTab(); },
    detail: id => showDetail(id),
    closeAnim: () => {
      App.sfx.tap();
      const l = document.getElementById('sc-anim-layer');
      if (l) l.classList.remove('open');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    injectStyle();
    renderScoutTab();
  });
})();
