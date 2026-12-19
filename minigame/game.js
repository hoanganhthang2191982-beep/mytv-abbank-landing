(function () {
  'use strict';

  var STORAGE_KEY = 'mytv_dap_nieu_2027_v1';
  var ROUND_DURATION = 20.0;
  var BONUS_THRESHOLD = 120;
  var INITIAL_TURNS = 3;

  var SEED_LEADERBOARD = [
    { name: 'Trần Gia Bảo', score: 420, tier: 'Lộc Thịnh Vượng', time: 'Hôm nay', seed: true },
    { name: 'Nguyễn Thảo Vy', score: 365, tier: 'Lộc Thịnh Vượng', time: 'Hôm nay', seed: true },
    { name: 'Lê Hoàng Nam', score: 310, tier: 'Lộc Thịnh Vượng', time: 'Hôm nay', seed: true },
    { name: 'Phạm Minh Châu', score: 245, tier: 'Lộc Thịnh Vượng', time: 'Hôm nay', seed: true },
    { name: 'Đỗ Quốc Huy', score: 185, tier: 'Lộc Tài Phát', time: 'Hôm nay', seed: true },
    { name: 'Vũ Khánh Linh', score: 140, tier: 'Lộc Tài Phát', time: 'Hôm nay', seed: true }
  ];

  var TET_VERSES = [
    [
      'Năm mới Đinh Mùi an khang,',
      'Đập niêu trúng lớn, rộn ràng tiếng cười.',
      'MyTV giải trí tuyệt vời,',
      'Phim hay bóng đỉnh, trọn đời sum vầy!'
    ],
    [
      'Xuân về lộc biếc đầy tay,',
      'Đập ngay niêu đất, vận may ngập nhà.',
      'Tết này khỏi phải đi xa,',
      'Bật MyTV đón ngàn hoa rực hồng!'
    ],
    [
      'Đầu năm khai hội đập niêu,',
      'Trúng ngay ưu đãi, thật nhiều niềm vui.',
      'Cả nhà gắn kết chẳng rời,',
      'MyTV rộn rã, nụ cười đón xuân!'
    ],
    [
      'Kính chúc phú quý song toàn,',
      'Lộc tài gõ cửa, bình an mọi miền.',
      'Đêm giao thừa ấm tình thân,',
      'Cùng MyTV đón mùa xuân rạng ngời!'
    ]
  ];

  var POT_TYPES = {
    red: { label: 'Phim Tết', points: 10, colorA: '#ef4444', colorB: '#991b1b', rim: '#fca5a5', emblem: '🎬' },
    blue: { label: 'Thể Thao', points: 15, colorA: '#38bdf8', colorB: '#0056a3', rim: '#bae6fd', emblem: '⚽' },
    gold: { label: 'Đại Cát', points: 30, colorA: '#fef08a', colorB: '#d97706', rim: '#fffbeb', emblem: '★' },
    gray: { label: 'Giật Lag', points: -10, colorA: '#9ca3af', colorB: '#374151', rim: '#d1d5db', emblem: '⚠' }
  };

  var RECS_BY_FOCUS = {
    red: {
      icon: '🎬',
      heading: 'Gợi ý Phim Tết hợp gu bạn',
      subtitle: 'Bạn đập trúng nhiều Niêu Đỏ (Phim Tết) nhất!',
      items: [
        'Bom tấn hài Tết Việt chiếu sớm trên MyTV',
        'Kho phim HBO GO & Galaxy Play chọn lọc mùa xuân',
        'Tuyển tập phim gia đình sum vầy chất lượng 4K'
      ]
    },
    blue: {
      icon: '⚽',
      heading: 'Gợi ý Thể Thao & Truyền Hình',
      subtitle: 'Bạn đập trúng nhiều Niêu Xanh (Thể Thao) nhất!',
      items: [
        'Trực tiếp các giải bóng đá & thể thao đỉnh cao đầu năm',
        'Táo Quân & Gala Cười đón Giao thừa không giật lag',
        'Gần 200 kênh truyền hình đặc sắc cho cả gia đình'
      ]
    },
    family: {
      icon: '🧧',
      heading: 'Gợi ý Giải Trí Gia Đình MyTV',
      subtitle: 'Combo đa nội dung xem Tết trọn vẹn mọi thế hệ',
      items: [
        'Táo Quân, Gala Nhạc Xuân & chương trình Tết đặc biệt',
        'Kho phim chiếu rạp & phim bộ châu Á thuyết minh',
        'Kênh thiếu nhi, ca nhạc & thể thao xem đa thiết bị'
      ]
    }
  };

  var memFallback = null;
  var state = loadState();

  function defaultState() {
    return {
      turns: INITIAL_TURNS,
      missions: { share: false, invite: false, follow: false },
      leads: [],
      scores: []
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          turns: typeof parsed.turns === 'number' ? parsed.turns : INITIAL_TURNS,
          missions: Object.assign({ share: false, invite: false, follow: false }, parsed.missions || {}),
          leads: Array.isArray(parsed.leads) ? parsed.leads : [],
          scores: Array.isArray(parsed.scores) ? parsed.scores : []
        };
      }
    } catch (e) {}
    return memFallback || defaultState();
  }

  function saveState() {
    memFallback = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  // Current round session
  var session = {
    score: 0,
    baseScore: 0,
    bonusAwarded: false,
    bonusWon: false,
    combo: 0,
    maxCombo: 0,
    hits: { red: 0, blue: 0, gold: 0, gray: 0 },
    mytvStatus: 'Chưa dùng MyTV',
    reward: null,
    playerName: ''
  };

  // Gameplay loop state
  var game = {
    running: false,
    rafId: null,
    lastTs: 0,
    elapsed: 0,
    timeLeft: ROUND_DURATION,
    spawnTimer: 0,
    drumTimer: 0,
    stunTimer: 0,
    rushActive: false,
    width: 390,
    height: 600,
    dpr: 1,
    pots: [],
    particles: [],
    popups: [],
    petals: [],
    mallet: null,
    nextPotId: 1
  };

  // Bonus mini-challenge state
  var bonus = {
    active: false,
    rafId: null,
    lastTs: 0,
    pos: 0,
    dir: 1,
    speed: 1.55
  };

  // DOM helpers
  function $(id) { return document.getElementById(id); }

  var els = {};
  var toastTimer = null;

  function showToast(msg, duration) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('show');
    }, duration || 2400);
  }

  function showScreen(screenId) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) {
      screens[i].classList.remove('active');
    }
    var target = $(screenId);
    if (target) target.classList.add('active');
    updateTurnsUI();
  }

  function updateTurnsUI() {
    if (els.landingTurnsCount) els.landingTurnsCount.textContent = String(state.turns);
    if (els.rewardTurnsCount) els.rewardTurnsCount.textContent = String(state.turns);
    if (els.leadsCountBadge) els.leadsCountBadge.textContent = String(state.leads.length);
  }

  function randomCode(len) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < len; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function nowLabel() {
    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function getTitleForScore(score) {
    if (score >= 280) return 'THẦN ĐẬP NIÊU';
    if (score >= 200) return 'CAO THỦ HỘI XUÂN';
    if (score >= 110) return 'CHIẾN THẦN SĂN LỘC';
    return 'TÂN THỦ KHAI XUÂN';
  }

  function getDominantFocus(hits) {
    if (hits.red === 0 && hits.blue === 0) return 'family';
    if (hits.red >= hits.blue) return 'red';
    return 'blue';
  }

  function computeReward(score, hits, upgradedByBonus) {
    var focus = getDominantFocus(hits);
    var tierIndex = 0; // 0 = Khai Xuan, 1 = Tai Phat, 2 = Thinh Vuong
    if (score >= 200) tierIndex = 2;
    else if (score >= 100) tierIndex = 1;

    var luckyCount = tierIndex === 2 ? 2 : 1;
    var extraGift = '';

    if (upgradedByBonus) {
      if (tierIndex < 2) {
        tierIndex += 1;
        luckyCount = tierIndex === 2 ? 2 : 2;
        extraGift = '✨ Đã nâng hạng nhờ Cú Đập Chốt Hạ!';
      } else {
        luckyCount = 3;
        extraGift = '✨ Đã nâng lên 03 Mã quay số Smart TV!';
      }
    }

    var luckyCodes = [];
    for (var i = 0; i < luckyCount; i++) {
      luckyCodes.push('TV2027-' + randomCode(4));
    }

    if (tierIndex === 0) {
      return {
        tierKey: 'khai_xuan',
        tierName: 'Lộc Khai Xuân',
        title: 'Miễn phí 15 ngày gói MyTV OTT',
        sub: 'Dành cho trải nghiệm Tết đa thiết bị + ' + String(luckyCount).padStart(2, '0') + ' Mã quay số Smart TV 55"',
        extra: extraGift,
        voucherCode: 'MYTV15-' + randomCode(4),
        luckyCodes: luckyCodes,
        focus: focus
      };
    }

    if (tierIndex === 1) {
      if (focus === 'blue') {
        return {
          tierKey: 'tai_phat',
          tierName: 'Lộc Tài Phát',
          title: 'Giảm 40% Gói MyTV Thể Thao & Truyền Hình',
          sub: 'Trúng đúng gu Thể Thao + ' + String(luckyCount).padStart(2, '0') + ' Mã quay số Smart TV 55"',
          extra: extraGift,
          voucherCode: 'MYTVSPORT40-' + randomCode(4),
          luckyCodes: luckyCodes,
          focus: 'blue'
        };
      }
      return {
        tierKey: 'tai_phat',
        tierName: 'Lộc Tài Phát',
        title: 'Giảm 40% Gói MyTV Phim Đặc Sắc (HBO GO / Galaxy Play)',
        sub: 'Trúng đúng gu Phim Tết + ' + String(luckyCount).padStart(2, '0') + ' Mã quay số Smart TV 55"',
        extra: extraGift,
        voucherCode: 'MYTVPHIM40-' + randomCode(4),
        luckyCodes: luckyCodes,
        focus: 'red'
      };
    }

    return {
      tierKey: 'thinh_vuong',
      tierName: 'Lộc Thịnh Vượng',
      title: 'Giảm 50% Gói MyTV VIP + Quà Giờ Vàng (Thẻ 20K / E-Voucher)',
      sub: 'Hạng cao nhất + ' + String(luckyCount).padStart(2, '0') + ' Mã quay số Smart TV 55"',
      extra: extraGift || '🔥 Đặc quyền khung giờ vàng Tết Đinh Mùi 2027',
      voucherCode: 'MYTVVIP50-' + randomCode(4),
      luckyCodes: luckyCodes,
      focus: focus
    };
  }

  // ==================== CANVAS GAMEPLAY ENGINE ====================
  function resizeCanvas() {
    var wrap = els.canvasWrap;
    var canvas = els.gameCanvas;
    if (!wrap || !canvas) return;
    var rect = wrap.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.width = rect.width;
    game.height = rect.height;
    canvas.width = Math.round(rect.width * game.dpr);
    canvas.height = Math.round(rect.height * game.dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  }

  function initPetals() {
    game.petals = [];
    for (var i = 0; i < 16; i++) {
      game.petals.push({
        x: Math.random() * game.width,
        y: Math.random() * game.height,
        r: 3 + Math.random() * 4,
        vy: 18 + Math.random() * 28,
        vx: -14 + Math.random() * 28,
        rot: Math.random() * Math.PI * 2,
        vrot: -2 + Math.random() * 4,
        color: Math.random() > 0.45 ? '#fde047' : '#fda4af'
      });
    }
  }

  function getRopeY(rowIndex) {
    return rowIndex === 0 ? Math.max(58, game.height * 0.21) : Math.max(220, game.height * 0.52);
  }

  function pickPotType() {
    var r = Math.random();
    if (game.rushActive) {
      if (r < 0.34) return 'gold';
      if (r < 0.62) return 'blue';
      if (r < 0.86) return 'red';
      return 'gray';
    }
    if (game.timeLeft > 12) {
      if (r < 0.48) return 'red';
      if (r < 0.78) return 'blue';
      if (r < 0.90) return 'gold';
      return 'gray';
    }
    if (r < 0.36) return 'red';
    if (r < 0.66) return 'blue';
    if (r < 0.82) return 'gold';
    return 'gray';
  }

  function spawnPot(forcedRow, forcedX) {
    if (game.pots.length >= (game.rushActive ? 9 : 7)) return;
    var row = typeof forcedRow === 'number' ? forcedRow : (Math.random() < 0.5 ? 0 : 1);
    var type = pickPotType();
    var radius = type === 'gold' ? 25 : (type === 'gray' ? 26 : 29);
    var stringLen = row === 0 ? (42 + Math.random() * 22) : (48 + Math.random() * 26);

    var fromLeft = Math.random() < 0.5;
    var startX = typeof forcedX === 'number'
      ? forcedX
      : (fromLeft ? -radius - 16 : game.width + radius + 16);
    var baseSpeed = game.rushActive ? 132 : (game.timeLeft > 12 ? 78 : 104);
    var speedVar = type === 'gold' ? 1.28 : (type === 'gray' ? 1.05 : 1.0);
    var vx = (fromLeft ? 1 : -1) * (baseSpeed * speedVar * (0.85 + Math.random() * 0.35));

    game.pots.push({
      id: game.nextPotId++,
      type: type,
      row: row,
      anchorX: startX,
      anchorY: getRopeY(row),
      stringLen: stringLen,
      radius: radius,
      vx: vx,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: (type === 'gold' ? 4.4 : 2.9) + Math.random() * 1.1,
      swayAmp: type === 'gold' ? 0.25 : 0.16,
      x: startX,
      y: getRopeY(row) + stringLen,
      angle: 0,
      bornAt: game.elapsed
    });
  }

  function startRound() {
    if (state.turns <= 0) {
      showToast('Bạn đã hết lượt! Hoàn thành nhiệm vụ hoặc thêm lượt trong BXH & Tester.');
      openAdminModal('leads');
      return;
    }

    if (window.TetAudio) window.TetAudio.unlock();
    state.turns -= 1;
    saveState();

    session = {
      score: 0,
      baseScore: 0,
      bonusAwarded: false,
      bonusWon: false,
      combo: 0,
      maxCombo: 0,
      hits: { red: 0, blue: 0, gold: 0, gray: 0 },
      mytvStatus: 'Chưa dùng MyTV',
      reward: null,
      playerName: ''
    };

    game.running = true;
    game.elapsed = 0;
    game.timeLeft = ROUND_DURATION;
    game.spawnTimer = 0.25;
    game.drumTimer = 0.15;
    game.stunTimer = 0;
    game.rushActive = false;
    game.pots = [];
    game.particles = [];
    game.popups = [];
    game.mallet = null;

    els.rushBanner.classList.remove('show');
    els.stunOverlay.classList.remove('show');
    els.hudTimeBox.classList.remove('urgent');
    els.hudComboBox.classList.remove('hot');
    els.gameTip.classList.remove('fade');

    showScreen('screen-game');
    resizeCanvas();
    initPetals();

    // Seed 3 initial visible pots so screen feels lively immediately
    spawnPot(0, game.width * 0.25);
    spawnPot(0, game.width * 0.72);
    spawnPot(1, game.width * 0.5);

    updateHud();
    if (game.rafId) cancelAnimationFrame(game.rafId);
    game.lastTs = performance.now();
    game.rafId = requestAnimationFrame(gameLoop);

    setTimeout(function () {
      if (els.gameTip) els.gameTip.classList.add('fade');
    }, 3200);
  }

  function updateHud() {
    if (els.hudTimer) els.hudTimer.textContent = Math.max(0, game.timeLeft).toFixed(1) + 's';
    if (els.hudScore) els.hudScore.textContent = String(session.score);
    var mult = session.combo >= 6 ? 3 : (session.combo >= 3 ? 2 : 1);
    if (els.hudCombo) els.hudCombo.textContent = 'x' + mult + (session.combo >= 2 ? ' (' + session.combo + ')' : '');
    if (els.hudComboBox) els.hudComboBox.classList.toggle('hot', session.combo >= 3);
    if (els.hudTimeBox) els.hudTimeBox.classList.toggle('urgent', game.timeLeft <= 5.0);
  }

  function triggerShake() {
    if (!els.appShell) return;
    els.appShell.classList.remove('shake');
    void els.appShell.offsetWidth;
    els.appShell.classList.add('shake');
  }

  function spawnBreakEffects(x, y, type) {
    var meta = POT_TYPES[type];
    var count = type === 'gold' ? 22 : (type === 'gray' ? 14 : 16);
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      var spd = 70 + Math.random() * 190;
      game.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: -8 + Math.random() * 16,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color: type === 'gold'
          ? (i % 2 === 0 ? '#fef08a' : '#f59e0b')
          : (i % 3 === 0 ? '#fde047' : meta.colorA),
        shape: type === 'gold' && i % 2 === 0 ? 'star' : 'shard'
      });
    }
  }

  function spawnRing(x, y) {
    game.particles.push({
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      size: 10,
      life: 0.24,
      maxLife: 0.24,
      color: 'rgba(255, 255, 255, 0.7)',
      shape: 'ring'
    });
  }

  function addPopup(x, y, text, color, scale) {
    game.popups.push({
      x: x,
      y: y,
      text: text,
      color: color || '#fef08a',
      scale: scale || 1,
      life: 0.78,
      maxLife: 0.78
    });
  }

  function handleCanvasTap(ev) {
    if (!game.running) return;
    ev.preventDefault();

    var rect = els.gameCanvas.getBoundingClientRect();
    var tx = ev.clientX - rect.left;
    var ty = ev.clientY - rect.top;

    // Trigger mallet animation
    game.mallet = { x: tx, y: ty, timer: 0.19, max: 0.19 };

    if (game.stunTimer > 0) {
      spawnRing(tx, ty);
      return;
    }

    // Check top-most hit pot with generous hitbox (1.35x)
    var hitIndex = -1;
    var bestDist = Infinity;
    for (var i = game.pots.length - 1; i >= 0; i--) {
      var p = game.pots[i];
      var dx = tx - p.x;
      var dy = ty - p.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= p.radius * 1.38 && dist < bestDist) {
        bestDist = dist;
        hitIndex = i;
      }
    }

    if (hitIndex === -1) {
      if (window.TetAudio) window.TetAudio.playSwing();
      spawnRing(tx, ty);
      return;
    }

    var pot = game.pots.splice(hitIndex, 1)[0];
    var meta = POT_TYPES[pot.type];
    session.hits[pot.type] += 1;

    if (pot.type === 'gray') {
      session.score = Math.max(0, session.score - 10);
      session.combo = 0;
      game.stunTimer = 0.75;
      els.stunOverlay.classList.add('show');
      if (window.TetAudio) window.TetAudio.playPotBreak('gray');
      spawnBreakEffects(pot.x, pot.y, 'gray');
      addPopup(pot.x, pot.y - 12, '-10 GIẬT LAG!', '#fca5a5', 1.1);
      triggerShake();
      updateHud();
      return;
    }

    session.combo += 1;
    if (session.combo > session.maxCombo) session.maxCombo = session.combo;

    var rushMult = game.rushActive ? 2 : 1;
    var comboBonus = session.combo >= 6 ? 10 : (session.combo >= 3 ? 5 : 0);
    var gained = meta.points * rushMult + comboBonus;
    session.score += gained;

    if (window.TetAudio) window.TetAudio.playPotBreak(pot.type);
    spawnBreakEffects(pot.x, pot.y, pot.type);
    if (pot.type === 'gold') triggerShake();

    var label = '+' + gained;
    if (game.rushActive) label += ' (x2)';
    addPopup(pot.x, pot.y - 10, label, pot.type === 'gold' ? '#fef08a' : '#fff', pot.type === 'gold' ? 1.25 : 1.05);
    if (session.combo >= 3) {
      addPopup(pot.x, pot.y - 36, 'COMBO x' + session.combo + '!', '#fde047', 0.95);
    }

    updateHud();
  }

  function updateGame(dt) {
    game.elapsed += dt;
    game.timeLeft = Math.max(0, game.timeLeft - dt);

    // Check Rush Mode (last 5s)
    if (!game.rushActive && game.timeLeft <= 5.0 && game.timeLeft > 0) {
      game.rushActive = true;
      els.rushBanner.classList.add('show');
      triggerShake();
    }

    // Stun timer
    if (game.stunTimer > 0) {
      game.stunTimer = Math.max(0, game.stunTimer - dt);
      if (game.stunTimer === 0) {
        els.stunOverlay.classList.remove('show');
      }
    }

    // Drumbeat pacing
    game.drumTimer -= dt;
    if (game.drumTimer <= 0) {
      if (window.TetAudio) window.TetAudio.playDrumTick(game.rushActive);
      game.drumTimer = game.rushActive ? 0.34 : 0.68;
    }

    // Spawner
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnPot();
      if (game.rushActive && Math.random() < 0.55) {
        spawnPot();
      }
      game.spawnTimer = game.rushActive ? 0.42 : (game.timeLeft > 12 ? 0.85 : 0.64);
    }

    // Update pots
    for (var i = game.pots.length - 1; i >= 0; i--) {
      var p = game.pots[i];
      p.anchorX += p.vx * dt;
      p.anchorY = getRopeY(p.row);
      p.angle = Math.sin(game.elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
      p.x = p.anchorX + Math.sin(p.angle) * p.stringLen;
      p.y = p.anchorY + Math.cos(p.angle) * p.stringLen;

      if (p.anchorX < -90 || p.anchorX > game.width + 90) {
        game.pots.splice(i, 1);
      }
    }

    // Update particles
    for (var j = game.particles.length - 1; j >= 0; j--) {
      var pt = game.particles[j];
      pt.life -= dt;
      if (pt.life <= 0) {
        game.particles.splice(j, 1);
        continue;
      }
      if (pt.shape === 'ring') {
        pt.size += dt * 110;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.rot += pt.vrot * dt;
      }
    }

    // Update popups
    for (var k = game.popups.length - 1; k >= 0; k--) {
      var pop = game.popups[k];
      pop.life -= dt;
      pop.y -= dt * 52;
      if (pop.life <= 0) {
        game.popups.splice(k, 1);
      }
    }

    // Update petals
    for (var m = 0; m < game.petals.length; m++) {
      var pe = game.petals[m];
      pe.x += (pe.vx + Math.sin(game.elapsed * 1.6 + m) * 14) * dt;
      pe.y += pe.vy * dt;
      pe.rot += pe.vrot * dt;
      if (pe.y > game.height + 12) {
        pe.y = -10;
        pe.x = Math.random() * game.width;
      }
      if (pe.x < -12) pe.x = game.width + 10;
      if (pe.x > game.width + 12) pe.x = -10;
    }

    // Mallet animation
    if (game.mallet) {
      game.mallet.timer -= dt;
      if (game.mallet.timer <= 0) game.mallet = null;
    }

    updateHud();

    if (game.timeLeft <= 0) {
      finishRound();
    }
  }

  function drawScene(ctx) {
    var w = game.width;
    var h = game.height;

    // Rich festive background
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    if (game.rushActive) {
      bg.addColorStop(0, '#b91c1c');
      bg.addColorStop(0.55, '#8f0c18');
      bg.addColorStop(1, '#58060d');
    } else {
      bg.addColorStop(0, '#9c0d19');
      bg.addColorStop(0.55, '#7c0a15');
      bg.addColorStop(1, '#4c050c');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial festival glow
    var glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.72);
    glow.addColorStop(0, game.rushActive ? 'rgba(250, 204, 21, 0.30)' : 'rgba(250, 204, 21, 0.16)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Subtle traditional roof silhouette at bottom
    ctx.fillStyle = 'rgba(54, 4, 9, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - 54);
    ctx.quadraticCurveTo(w * 0.5, h - 88, w, h - 54);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Falling petals
    for (var m = 0; m < game.petals.length; m++) {
      var pe = game.petals[m];
      ctx.save();
      ctx.translate(pe.x, pe.y);
      ctx.rotate(pe.rot);
      ctx.fillStyle = pe.color;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(0, 0, pe.r, pe.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bamboo side poles
    var poleGrad = ctx.createLinearGradient(0, 0, 14, 0);
    poleGrad.addColorStop(0, '#78350f');
    poleGrad.addColorStop(0.5, '#d97706');
    poleGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = poleGrad;
    ctx.fillRect(0, 0, 10, h);
    ctx.fillRect(w - 10, 0, 10, h);

    // Two taut horizontal ropes
    for (var r = 0; r < 2; r++) {
      var ry = getRopeY(r);
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(4, ry + 3);
      ctx.lineTo(w - 4, ry + 3);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(4, ry);
      ctx.lineTo(w - 4, ry);
      ctx.stroke();

      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(4, ry);
      ctx.lineTo(w - 4, ry);
      ctx.stroke();
      ctx.restore();
    }

    // Hanging corner lanterns
    drawMiniLantern(ctx, 34, getRopeY(0) + 2, Math.sin(game.elapsed * 2.1) * 0.08);
    drawMiniLantern(ctx, w - 34, getRopeY(0) + 2, Math.sin(game.elapsed * 2.1 + 1.5) * 0.08);

    // Draw pots
    for (var i = 0; i < game.pots.length; i++) {
      drawPot(ctx, game.pots[i]);
    }

    // Particles
    for (var j = 0; j < game.particles.length; j++) {
      var pt = game.particles[j];
      var alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'star') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        for (var s = 0; s < 5; s++) {
          var a = (s * 4 * Math.PI) / 5 - Math.PI / 2;
          var rx = Math.cos(a) * pt.size;
          var ry2 = Math.sin(a) * pt.size;
          if (s === 0) ctx.moveTo(rx, ry2);
          else ctx.lineTo(rx, ry2);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(-pt.size, -pt.size * 0.5);
        ctx.lineTo(pt.size * 0.8, -pt.size * 0.3);
        ctx.lineTo(pt.size * 0.3, pt.size);
        ctx.lineTo(-pt.size * 0.6, pt.size * 0.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Mallet swing visual
    if (game.mallet) {
      var prog = 1 - game.mallet.timer / game.mallet.max;
      var swingAng = -0.6 + prog * 1.15;
      ctx.save();
      ctx.translate(game.mallet.x + 34, game.mallet.y + 38);
      ctx.rotate(swingAng);
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.7);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.roundRect(-58, -4, 64, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(-64, -8, 16, 16, 5);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (var k = 0; k < game.popups.length; k++) {
      var pop = game.popups[k];
      var pAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = pAlpha;
      ctx.font = '900 ' + Math.round(20 * pop.scale) + 'px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(58, 10, 10, 0.9)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // Rush Mode pulsing golden border
    if (game.rushActive) {
      var pulse = 0.5 + 0.5 * Math.sin(game.elapsed * 14);
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, ' + (0.4 + pulse * 0.55) + ')';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }
  }

  function drawMiniLantern(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 16);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 26, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5, 13, 10, 3);
    ctx.fillRect(-4, 38, 8, 3);
    ctx.strokeStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, 41);
    ctx.lineTo(0, 50);
    ctx.stroke();
    ctx.restore();
  }

  function drawPot(ctx, p) {
    var meta = POT_TYPES[p.type];
    ctx.save();

    // String from rope anchor to pot neck
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.anchorX, p.anchorY);
    ctx.lineTo(p.x, p.y - p.radius * 0.78);
    ctx.stroke();

    // Small knot on rope
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(p.anchorX, p.anchorY, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle * 0.85);

    // Golden pulsing aura for Jackpot pot
    if (p.type === 'gold') {
      var aPulse = 1 + 0.14 * Math.sin(game.elapsed * 9 + p.swayPhase);
      var aGrad = ctx.createRadialGradient(0, 0, p.radius * 0.4, 0, 0, p.radius * 1.65 * aPulse);
      aGrad.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
      aGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.65 * aPulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pot body
    var bodyGrad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.28, 3, 0, 0, p.radius * 1.15);
    bodyGrad.addColorStop(0, meta.colorA);
    bodyGrad.addColorStop(1, meta.colorB);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = p.type === 'gold' ? '#fef9c3' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = p.type === 'gold' ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, p.radius, p.radius * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pot neck & rim
    ctx.fillStyle = meta.colorB;
    ctx.beginPath();
    ctx.roundRect(-p.radius * 0.48, -p.radius * 0.98, p.radius * 0.96, p.radius * 0.34, 5);
    ctx.fill();
    ctx.fillStyle = meta.rim;
    ctx.beginPath();
    ctx.ellipse(0, -p.radius * 0.94, p.radius * 0.56, p.radius * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shine highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-p.radius * 0.38, -p.radius * 0.12, p.radius * 0.16, p.radius * 0.32, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Cracks on gray pot
    if (p.type === 'gray') {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-8, 12);
      ctx.moveTo(8, -12);
      ctx.lineTo(3, 2);
      ctx.lineTo(11, 10);
      ctx.stroke();
    }

    // Center emblem badge
    ctx.fillStyle = p.type === 'gold' ? '#991b1b' : 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 3, p.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '900 ' + Math.round(p.radius * (p.type === 'gold' ? 0.65 : 0.62)) + 'px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.type === 'gold' ? '#fef08a' : '#fff';
    ctx.fillText(meta.emblem, 0, 4);

    // Point tag pill below pot
    var ptsText = meta.points > 0 ? ('+' + (game.rushActive ? meta.points * 2 : meta.points)) : '-10';
    ctx.fillStyle = p.type === 'gray' ? '#dc2626' : (p.type === 'gold' ? '#b45309' : 'rgba(0,0,0,0.62)');
    ctx.beginPath();
    ctx.roundRect(-18, p.radius * 0.56, 36, 15, 7);
    ctx.fill();
    ctx.font = '800 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(ptsText, 0, p.radius * 0.56 + 8);

    ctx.restore();
  }

  function gameLoop(ts) {
    if (!game.running) return;
    var dt = Math.min(0.05, Math.max(0, (ts - game.lastTs) / 1000));
    game.lastTs = ts;

    updateGame(dt);
    if (!game.running) return;

    var ctx = els.gameCanvas.getContext('2d');
    drawScene(ctx);
    game.rafId = requestAnimationFrame(gameLoop);
  }

  function finishRound() {
    game.running = false;
    if (game.rafId) {
      cancelAnimationFrame(game.rafId);
      game.rafId = null;
    }
    els.rushBanner.classList.remove('show');
    els.stunOverlay.classList.remove('show');
    session.baseScore = session.score;

    if (window.TetAudio) window.TetAudio.playFanfare();

    if (session.score >= BONUS_THRESHOLD) {
      openBonusModal();
    } else {
      proceedToResult();
    }
  }

  // ==================== BONUS MINI-CHALLENGE ====================
  function openBonusModal() {
    els.bonusChoiceView.classList.remove('hidden');
    els.bonusPlayView.classList.add('hidden');
    els.bonusResultView.classList.add('hidden');
    els.modalBonus.classList.remove('hidden');
  }

  function startBonusTiming() {
    if (window.TetAudio) window.TetAudio.playClick();
    els.bonusChoiceView.classList.add('hidden');
    els.bonusPlayView.classList.remove('hidden');
    bonus.active = true;
    bonus.pos = 0;
    bonus.dir = 1;
    bonus.lastTs = performance.now();
    bonus.rafId = requestAnimationFrame(bonusTick);
  }

  function bonusTick(ts) {
    if (!bonus.active) return;
    var dt = Math.min(0.05, Math.max(0, (ts - bonus.lastTs) / 1000));
    bonus.lastTs = ts;
    bonus.pos += bonus.dir * bonus.speed * dt;
    if (bonus.pos >= 1) {
      bonus.pos = 1;
      bonus.dir = -1;
    } else if (bonus.pos <= 0) {
      bonus.pos = 0;
      bonus.dir = 1;
    }
    els.timingCursor.style.left = (bonus.pos * 100).toFixed(2) + '%';
    bonus.rafId = requestAnimationFrame(bonusTick);
  }

  function tapBonus() {
    if (!bonus.active) return;
    bonus.active = false;
    if (bonus.rafId) {
      cancelAnimationFrame(bonus.rafId);
      bonus.rafId = null;
    }

    var won = bonus.pos >= 0.37 && bonus.pos <= 0.63;
    session.bonusWon = won;
    if (won) {
      session.score += 50;
      session.bonusAwarded = true;
      if (window.TetAudio) window.TetAudio.playFanfare();
      els.bonusResultEmoji.textContent = '🎉';
      els.bonusResultTitle.textContent = 'TRÚNG VÙNG VÀNG!';
      els.bonusResultMsg.textContent = 'Tuyệt đỉnh! Bạn nhận thêm +50 điểm & NÂNG HẠNG phần thưởng Tết!';
    } else {
      if (window.TetAudio) window.TetAudio.playPotBreak('gray');
      els.bonusResultEmoji.textContent = '😄';
      els.bonusResultTitle.textContent = 'SÁT NÚT RỒI!';
      els.bonusResultMsg.textContent = 'Không sao cả! Bạn vẫn giữ nguyên toàn bộ phần quà vừa đạt được.';
    }

    els.bonusPlayView.classList.add('hidden');
    els.bonusResultView.classList.remove('hidden');
  }

  function closeBonusAndProceed() {
    bonus.active = false;
    if (bonus.rafId) {
      cancelAnimationFrame(bonus.rafId);
      bonus.rafId = null;
    }
    els.modalBonus.classList.add('hidden');
    proceedToResult();
  }

  // ==================== RESULT & LEAD FORM ====================
  function proceedToResult() {
    session.reward = computeReward(session.baseScore, session.hits, session.bonusWon);

    els.resultTitleBadge.textContent = getTitleForScore(session.score);
    els.resultScore.textContent = String(session.score);
    els.resultBonusNote.classList.toggle('hidden', !session.bonusAwarded);

    els.countRed.textContent = String(session.hits.red);
    els.countBlue.textContent = String(session.hits.blue);
    els.countGold.textContent = String(session.hits.gold);
    els.countGray.textContent = String(session.hits.gray);

    els.rpcTier.textContent = session.reward.tierName.toUpperCase();
    els.rpcTitle.textContent = session.reward.title;
    els.rpcSub.textContent = session.reward.sub;

    clearFormErrors();
    showScreen('screen-result');
  }

  function clearFormErrors() {
    els.errName.textContent = '';
    els.errPhone.textContent = '';
    els.errConsent.textContent = '';
    els.leadName.classList.remove('invalid');
    els.leadPhone.classList.remove('invalid');
  }

  function handleLeadSubmit(ev) {
    ev.preventDefault();
    clearFormErrors();

    var name = els.leadName.value.trim();
    var phone = els.leadPhone.value.replace(/\s+/g, '');
    var consent = els.leadConsent.checked;
    var ok = true;

    if (name.length < 2) {
      els.errName.textContent = 'Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).';
      els.leadName.classList.add('invalid');
      ok = false;
    }
    if (!/^0\d{9}$/.test(phone)) {
      els.errPhone.textContent = 'Số điện thoại chưa đúng (10 chữ số, bắt đầu bằng 0).';
      els.leadPhone.classList.add('invalid');
      ok = false;
    }
    if (!consent) {
      els.errConsent.textContent = 'Vui lòng tích đồng ý để nhận mã Voucher.';
      ok = false;
    }

    if (!ok) {
      showToast('Vui lòng kiểm tra lại thông tin!');
      return;
    }

    session.playerName = name;
    var tsLabel = nowLabel();
    var leadRecord = {
      name: name,
      phone: phone,
      mytvStatus: session.mytvStatus,
      score: session.score,
      tier: session.reward.tierName,
      voucherTitle: session.reward.title,
      voucherCode: session.reward.voucherCode,
      luckyCodes: session.reward.luckyCodes.join(' | '),
      time: tsLabel
    };

    state.leads.unshift(leadRecord);
    state.scores.unshift({
      name: name,
      score: session.score,
      tier: session.reward.tierName,
      time: tsLabel,
      me: true
    });
    saveState();

    if (window.TetAudio) window.TetAudio.playFanfare();
    populateRewardScreen(leadRecord);
    showScreen('screen-reward');
  }

  // ==================== REWARD SCREEN & TET CARD ====================
  function populateRewardScreen(record) {
    els.rewardPlayerName.textContent = record.name;
    els.ticketTier.textContent = session.reward.tierName.toUpperCase();
    els.ticketTitle.textContent = session.reward.title;
    els.ticketExtra.textContent = session.reward.extra || '';
    els.ticketVoucherCode.textContent = session.reward.voucherCode;
    els.ticketLuckyCode.textContent = session.reward.luckyCodes.join(' • ');
    els.activateCodePreview.textContent = session.reward.voucherCode;

    // Tailored MyTV content recommendations
    var rec = RECS_BY_FOCUS[session.reward.focus] || RECS_BY_FOCUS.family;
    els.recIcon.textContent = rec.icon;
    els.recHeading.textContent = rec.heading;
    els.recSubtitle.textContent = rec.subtitle;
    els.recList.innerHTML = '';
    for (var i = 0; i < rec.items.length; i++) {
      var li = document.createElement('li');
      li.textContent = rec.items[i];
      els.recList.appendChild(li);
    }

    // Update mission buttons state
    var missionBtns = document.querySelectorAll('.mission-btn');
    for (var j = 0; j < missionBtns.length; j++) {
      var btn = missionBtns[j];
      var key = btn.getAttribute('data-mission');
      var done = !!state.missions[key];
      btn.classList.toggle('done', done);
      var rewardSpan = btn.querySelector('.m-reward');
      if (rewardSpan) {
        rewardSpan.textContent = done ? '✓ Đã nhận' : ('+' + btn.getAttribute('data-bonus') + ' lượt');
      }
    }

    renderTetCard(record.name, getTitleForScore(record.score), record.score, session.reward.tierName);
    updateTurnsUI();
  }

  function renderTetCard(playerName, title, score, tierName) {
    var canvas = els.cardCanvas;
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;
    var verse = TET_VERSES[Math.floor(Math.random() * TET_VERSES.length)];

    // Festive crimson gradient background
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#a70f1d');
    bg.addColorStop(0.5, '#7c0a15');
    bg.addColorStop(1, '#4b040a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial gold burst
    var glow = ctx.createRadialGradient(W * 0.5, H * 0.3, 20, W * 0.5, H * 0.3, 440);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Double golden border
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    // Corner decorative blossoms
    var corners = [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]];
    for (var c = 0; c < corners.length; c++) {
      ctx.fillStyle = '#fde047';
      for (var petal = 0; petal < 5; petal++) {
        var pa = (petal * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(corners[c][0] + Math.cos(pa) * 10, corners[c][1] + Math.sin(pa) * 10, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(corners[c][0], corners[c][1], 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // MyTV Brand pill (auto-sized with measureText)
    var brandLabel = 'MyTV  •  TẾT ĐINH MÙI 2027';
    ctx.font = '800 22px "Be Vietnam Pro", system-ui, sans-serif';
    var brandPillW = Math.min(W - 96, Math.max(330, ctx.measureText(brandLabel).width + 58));
    ctx.fillStyle = '#0072ce';
    ctx.beginPath();
    ctx.roundRect(W / 2 - brandPillW / 2, 72, brandPillW, 50, 25);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(brandLabel, W / 2, 97, brandPillW - 28);

    // Card Heading
    ctx.font = '900 42px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('THIỆP CHÚC XUÂN', W / 2, 186);

    ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('Hội Xuân Đập Niêu Đón Lộc', W / 2, 228);

    // Decorative gold pot seal
    ctx.save();
    ctx.translate(W / 2, 336);
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = '900 26px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('ĐẠI CÁT', 0, -14);
    ctx.font = '800 38px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(score + 'đ', 0, 26);
    ctx.restore();

    // Player Name & Title
    ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('Thân tặng', W / 2, 456);

    ctx.font = '900 40px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(playerName.toUpperCase().slice(0, 22), W / 2, 506);

    var badgeText = title + ' • ' + tierName.toUpperCase();
    ctx.font = '900 19px "Be Vietnam Pro", system-ui, sans-serif';
    var badgePillW = Math.min(W - 88, Math.max(350, ctx.measureText(badgeText).width + 54));
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(W / 2 - badgePillW / 2, 536, badgePillW, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#5b040b';
    ctx.fillText(badgeText, W / 2, 559, badgePillW - 26);

    // Fortune Verse Box
    ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
    ctx.beginPath();
    ctx.roundRect(72, 610, W - 144, 212, 22);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#7c0a15';
    for (var v = 0; v < verse.length; v++) {
      ctx.fillText(verse[v], W / 2, 662 + v * 40);
    }

    // Footer Stamp
    ctx.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('#DapNieuDonLocMyTV  •  Bật Tết Rực Rỡ Cùng MyTV', W / 2, 876);
  }

  function downloadTetCard() {
    try {
      var dataUrl = els.cardCanvas.toDataURL('image/png');
      var a = document.createElement('a');
      var safeName = (session.playerName || 'ban').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.download = 'thiep-tet-mytv-2027-' + safeName + '.png';
      a.href = dataUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Đã tải Thiệp Chúc Tết về máy! 🧧');
    } catch (e) {
      showToast('Không thể tải ảnh trên trình duyệt này.');
    }
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg);
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('Mã của bạn: ' + text);
    }
    document.body.removeChild(ta);
  }

  function handleMissionClick(ev) {
    var btn = ev.currentTarget;
    var key = btn.getAttribute('data-mission');
    var bonusTurns = parseInt(btn.getAttribute('data-bonus'), 10) || 1;
    if (state.missions[key]) {
      showToast('Bạn đã nhận thưởng nhiệm vụ này rồi!');
      return;
    }

    if (window.TetAudio) window.TetAudio.playClick();
    state.missions[key] = true;
    state.turns += bonusTurns;
    saveState();

    btn.classList.add('done');
    var rewardSpan = btn.querySelector('.m-reward');
    if (rewardSpan) rewardSpan.textContent = '✓ Đã nhận';
    updateTurnsUI();

    if (key === 'invite') {
      copyText(window.location.href + '?ref=mytv2027', 'Đã sao chép link mời bạn! +' + bonusTurns + ' lượt chơi 🎉');
    } else if (key === 'share') {
      showToast('Đã mô phỏng chia sẻ Facebook! +' + bonusTurns + ' lượt chơi 🎉');
    } else {
      showToast('Đã ghi nhận Follow Fanpage MyTV! +' + bonusTurns + ' lượt chơi 🎉');
    }
  }

  // ==================== ADMIN / LEADERBOARD MODAL ====================
  function openAdminModal(defaultTab) {
    if (window.TetAudio) window.TetAudio.playClick();
    renderLeaderboard();
    renderLeadsTable();
    switchAdminTab(defaultTab || 'leaderboard');
    els.modalAdmin.classList.remove('hidden');
  }

  function switchAdminTab(tabName) {
    var tabBtns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('active', tabBtns[i].getAttribute('data-tab') === tabName);
    }
    $('tab-leaderboard').classList.toggle('active', tabName === 'leaderboard');
    $('tab-leads').classList.toggle('active', tabName === 'leads');
  }

  function renderLeaderboard() {
    var merged = SEED_LEADERBOARD.concat(state.scores || []);
    merged.sort(function (a, b) { return b.score - a.score; });
    var top = merged.slice(0, 15);
    els.leaderboardList.innerHTML = '';

    for (var i = 0; i < top.length; i++) {
      var item = top[i];
      var row = document.createElement('div');
      row.className = 'lb-row' + (i < 3 ? ' top-' + (i + 1) : '') + (item.me ? ' me' : '');

      var rank = document.createElement('div');
      rank.className = 'lb-rank';
      rank.textContent = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : String(i + 1)));

      var info = document.createElement('div');
      info.className = 'lb-info';
      var nameEl = document.createElement('div');
      nameEl.className = 'lb-name';
      nameEl.textContent = item.name + (item.me ? ' (Bạn)' : '');
      var subEl = document.createElement('div');
      subEl.className = 'lb-sub';
      subEl.textContent = (item.tier || '') + ' • ' + (item.time || '');
      info.appendChild(nameEl);
      info.appendChild(subEl);

      var scoreEl = document.createElement('div');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = item.score + 'đ';

      row.appendChild(rank);
      row.appendChild(info);
      row.appendChild(scoreEl);
      els.leaderboardList.appendChild(row);
    }
  }

  function renderLeadsTable() {
    els.leadsTableBody.innerHTML = '';
    els.leadsCountBadge.textContent = String(state.leads.length);

    if (!state.leads.length) {
      var emptyRow = document.createElement('tr');
      var emptyCell = document.createElement('td');
      emptyCell.colSpan = 8;
      emptyCell.style.textAlign = 'center';
      emptyCell.style.padding = '16px';
      emptyCell.style.color = '#7c4a3e';
      emptyCell.textContent = 'Chưa có dữ liệu Lead test. Hãy chơi thử và điền form nhận quà!';
      emptyRow.appendChild(emptyCell);
      els.leadsTableBody.appendChild(emptyRow);
      return;
    }

    for (var i = 0; i < state.leads.length; i++) {
      var lead = state.leads[i];
      var tr = document.createElement('tr');
      var cells = [
        lead.name,
        lead.phone,
        lead.mytvStatus,
        String(lead.score),
        lead.tier,
        lead.voucherCode,
        lead.luckyCodes,
        lead.time
      ];
      for (var c = 0; c < cells.length; c++) {
        var td = document.createElement('td');
        td.textContent = cells[c];
        tr.appendChild(td);
      }
      els.leadsTableBody.appendChild(tr);
    }
  }

  function csvCell(val) {
    var s = String(val == null ? '' : val).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportLeadsCSV() {
    if (!state.leads.length) {
      showToast('Chưa có dữ liệu Lead để xuất CSV.');
      return;
    }
    var headers = ['Họ tên', 'Số điện thoại', 'Trạng thái MyTV', 'Điểm số', 'Hạng quà', 'Tên Voucher', 'Mã Voucher', 'Mã Quay Số', 'Thời gian'];
    var lines = [headers.map(csvCell).join(',')];
    for (var i = 0; i < state.leads.length; i++) {
      var l = state.leads[i];
      lines.push([
        l.name, l.phone, l.mytvStatus, l.score, l.tier, l.voucherTitle, l.voucherCode, l.luckyCodes, l.time
      ].map(csvCell).join(','));
    }
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'mytv-dap-nieu-leads-test.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Đã xuất file CSV (' + state.leads.length + ' dòng)!');
  }

  function addTestTurns() {
    state.turns += 5;
    saveState();
    updateTurnsUI();
    showToast('Đã cộng thêm +5 lượt chơi test!');
  }

  function resetTestData() {
    state = defaultState();
    saveState();
    updateTurnsUI();
    renderLeaderboard();
    renderLeadsTable();
    showToast('Đã xóa toàn bộ dữ liệu test và đặt lại 3 lượt!');
  }

  // ==================== INIT ====================
  function bindElements() {
    els.appShell = $('app-shell');
    els.btnHome = $('btn-home');
    els.btnSound = $('btn-sound');
    els.soundIcon = $('sound-icon');
    els.btnOpenAdmin = $('btn-open-admin');
    els.btnCloseAdmin = $('btn-close-admin');
    els.btnStartGame = $('btn-start-game');
    els.landingTurnsCount = $('landing-turns-count');
    els.rewardTurnsCount = $('reward-turns-count');
    els.leadsCountBadge = $('leads-count-badge');

    els.hudTimer = $('hud-timer');
    els.hudScore = $('hud-score');
    els.hudCombo = $('hud-combo');
    els.hudTimeBox = document.querySelector('.hud-time');
    els.hudComboBox = $('hud-combo-box');
    els.rushBanner = $('rush-banner');
    els.canvasWrap = $('canvas-wrap');
    els.gameCanvas = $('game-canvas');
    els.stunOverlay = $('stun-overlay');
    els.gameTip = $('game-tip');

    els.modalBonus = $('modal-bonus');
    els.bonusChoiceView = $('bonus-choice-view');
    els.bonusPlayView = $('bonus-play-view');
    els.bonusResultView = $('bonus-result-view');
    els.timingCursor = $('timing-cursor');
    els.bonusResultEmoji = $('bonus-result-emoji');
    els.bonusResultTitle = $('bonus-result-title');
    els.bonusResultMsg = $('bonus-result-msg');

    els.resultTitleBadge = $('result-title-badge');
    els.resultScore = $('result-score');
    els.resultBonusNote = $('result-bonus-note');
    els.countRed = $('count-red');
    els.countBlue = $('count-blue');
    els.countGold = $('count-gold');
    els.countGray = $('count-gray');
    els.rpcTier = $('rpc-tier');
    els.rpcTitle = $('rpc-title');
    els.rpcSub = $('rpc-sub');

    els.leadForm = $('lead-form');
    els.leadName = $('lead-name');
    els.leadPhone = $('lead-phone');
    els.leadConsent = $('lead-consent');
    els.errName = $('err-name');
    els.errPhone = $('err-phone');
    els.errConsent = $('err-consent');

    els.rewardPlayerName = $('reward-player-name');
    els.ticketTier = $('ticket-tier');
    els.ticketTitle = $('ticket-title');
    els.ticketExtra = $('ticket-extra');
    els.ticketVoucherCode = $('ticket-voucher-code');
    els.ticketLuckyCode = $('ticket-lucky-code');
    els.recIcon = $('rec-icon');
    els.recHeading = $('rec-heading');
    els.recSubtitle = $('rec-subtitle');
    els.recList = $('rec-list');
    els.cardCanvas = $('card-canvas');

    els.modalAdmin = $('modal-admin');
    els.leaderboardList = $('leaderboard-list');
    els.leadsTableBody = $('leads-table-body');
    els.modalActivate = $('modal-activate');
    els.activateCodePreview = $('activate-code-preview');
    els.toast = $('toast');
  }

  function bindEvents() {
    els.btnHome.addEventListener('click', function () {
      if (game.running) return;
      if (window.TetAudio) window.TetAudio.playClick();
      showScreen('screen-landing');
    });

    els.btnSound.addEventListener('click', function () {
      if (!window.TetAudio) return;
      var muted = window.TetAudio.toggleMute();
      els.soundIcon.textContent = muted ? '🔇' : '🔊';
      showToast(muted ? 'Đã tắt âm thanh' : 'Đã bật âm thanh 🔊', 1400);
    });

    els.btnStartGame.addEventListener('click', startRound);
    $('btn-replay').addEventListener('click', startRound);

    els.gameCanvas.addEventListener('pointerdown', handleCanvasTap);
    window.addEventListener('resize', function () {
      if (game.running) resizeCanvas();
    });

    // Bonus modal buttons
    $('btn-bonus-try').addEventListener('click', startBonusTiming);
    $('btn-bonus-skip').addEventListener('click', closeBonusAndProceed);
    $('btn-bonus-tap').addEventListener('click', tapBonus);
    $('btn-bonus-continue').addEventListener('click', closeBonusAndProceed);

    // Segmented MyTV status selector
    var segBtns = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < segBtns.length; i++) {
      segBtns[i].addEventListener('click', function (ev) {
        var btn = ev.currentTarget;
        for (var j = 0; j < segBtns.length; j++) {
          segBtns[j].classList.remove('active');
          segBtns[j].setAttribute('aria-pressed', 'false');
        }
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        session.mytvStatus = btn.getAttribute('data-value');
      });
    }

    // Lead form
    els.leadForm.addEventListener('submit', handleLeadSubmit);

    // Copy & Activate & Download
    $('btn-copy-voucher').addEventListener('click', function () {
      copyText(els.ticketVoucherCode.textContent, 'Đã sao chép mã Voucher MyTV! 📋');
    });
    $('btn-activate-mytv').addEventListener('click', function () {
      if (window.TetAudio) window.TetAudio.playClick();
      els.modalActivate.classList.remove('hidden');
    });
    $('btn-close-activate').addEventListener('click', function () {
      els.modalActivate.classList.add('hidden');
    });
    $('btn-activate-ok').addEventListener('click', function () {
      els.modalActivate.classList.add('hidden');
    });
    $('btn-download-card').addEventListener('click', downloadTetCard);

    // Viral missions
    var mBtns = document.querySelectorAll('.mission-btn');
    for (var k = 0; k < mBtns.length; k++) {
      mBtns[k].addEventListener('click', handleMissionClick);
    }

    // Admin modal
    els.btnOpenAdmin.addEventListener('click', function () { openAdminModal('leaderboard'); });
    els.btnCloseAdmin.addEventListener('click', function () { els.modalAdmin.classList.add('hidden'); });
    els.modalAdmin.addEventListener('click', function (ev) {
      if (ev.target === els.modalAdmin) els.modalAdmin.classList.add('hidden');
    });
    els.modalActivate.addEventListener('click', function (ev) {
      if (ev.target === els.modalActivate) els.modalActivate.classList.add('hidden');
    });

    var tabBtns = document.querySelectorAll('.tab-btn');
    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].addEventListener('click', function (ev) {
        switchAdminTab(ev.currentTarget.getAttribute('data-tab'));
      });
    }

    $('btn-export-csv').addEventListener('click', exportLeadsCSV);
    $('btn-add-turns').addEventListener('click', addTestTurns);
    $('btn-reset-data').addEventListener('click', resetTestData);
  }

  function init() {
    bindElements();
    bindEvents();
    updateTurnsUI();
    renderLeaderboard();
    renderLeadsTable();
  }

  window.DapNieuGame = {
    startRound: startRound,
    getState: function () { return state; },
    getSession: function () { return session; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
