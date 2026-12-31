/* =========================================================
   JS/SWARM.JS - S-CHAT SOCIAL
   Swarm Rebuild (từ ux-swarm.js) cho giao diện Đăng nhập (#authScreen)
   và Đăng ký (#regDesktopModal / #regMobileWizard).
   Bỏ qua hoàn toàn giao diện chính (#appScreen).
   ========================================================= */
(function () {
  'use strict';

  var BASE_SCALE = 0.48;
  var TIME_SCALE = BASE_SCALE;
  var SHOW_SKIP = true;
  var MAX_WAIT = 5000;
  var MAX_TARGETS = 24;
  var DEFAULT_VOL = 1.0;

  var m = /[?&]swarm_speed=([\d.]+)/.exec(location.search);
  if (m && parseFloat(m[1]) > 0) TIME_SCALE = Math.max(0.2, Math.min(4, BASE_SCALE / parseFloat(m[1])));
  function S(ms) { return ms * TIME_SCALE; }

  var uid = 0, current = null, watcherBound = false;
  var playedModes = { auth: false, regDesktop: false, regMobile: false };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function anim(node, frames, opts) {
    try { return node.animate(frames, opts); } catch (e) { return null; }
  }
  function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
  function isShown(node) {
    return !!(node && !node.classList.contains('hidden') && getComputedStyle(node).display !== 'none');
  }
  function blurActiveInput() {
    var ae = document.activeElement;
    if (ae && ae !== document.body && (!ae.closest || !ae.closest('.sw-ctl'))) {
      try { ae.blur(); } catch (e) {}
    }
  }

  /* Chỉ cho phép chạy khi ĐANG ở màn hình đăng nhập/đăng ký */
  function isAuthOnlyVisible() {
    var authEl = document.getElementById('authScreen');
    var appEl = document.getElementById('appScreen');
    if (!authEl || document.documentElement.classList.contains('auth-checking')) return false;
    if (!isShown(authEl)) return false;
    if (appEl && isShown(appEl)) return false;
    return true;
  }

  function getActiveTargetMode() {
    if (!isAuthOnlyVisible()) return null;
    if (isShown(document.getElementById('regDesktopModal'))) return 'regDesktop';
    if (isShown(document.getElementById('regMobileWizard'))) return 'regMobile';
    return 'auth';
  }

  /* ---------- ÂM THANH TỔNG HỢP (WEB AUDIO API) ---------- */
  var Snd = (function () {
    var ctx = null, master = null, muted = false, vol = DEFAULT_VOL;
    var listenersBound = false, onStateListeners = [], primed = false;
    var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    var stepIdx = 0;

    try {
      muted = sessionStorage.getItem('ux_swarm_mute') === '1' || sessionStorage.getItem('schat_swarm_mute') === '1';
      var sv = parseFloat(sessionStorage.getItem('ux_swarm_vol'));
      if (isFinite(sv) && sv >= 0 && sv <= 1) vol = sv;
    } catch (e) {}

    var UNLOCK_EVS = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'];

    function notifyState() {
      for (var i = 0; i < onStateListeners.length; i++) {
        try { onStateListeners[i](); } catch (e) {}
      }
    }
    function applyGain() {
      if (master && ctx) {
        try { master.gain.setTargetAtTime(muted ? 0 : vol, ctx.currentTime, 0.015); }
        catch (e) { master.gain.value = muted ? 0 : vol; }
      }
    }
    function ensureCtx() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        try {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = muted ? 0 : vol;
          if (typeof ctx.createDynamicsCompressor === 'function') {
            var comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 6;
            master.connect(comp); comp.connect(ctx.destination);
          } else {
            master.connect(ctx.destination);
          }
          ctx.onstatechange = function () {
            if (ctx && ctx.state === 'running') unbindUnlock();
            notifyState();
          };
        } catch (e) { return null; }
      }
      return ctx;
    }
    function primeSilent(c) {
      if (primed || !c) return;
      try {
        var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0); primed = true;
      } catch (e) {}
    }
    function ac() {
      if (muted || vol <= 0) return null;
      var c = ensureCtx(); if (!c) return null;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      return c.state === 'running' ? c : null;
    }
    function unbindUnlock() {
      if (!listenersBound) return;
      listenersBound = false;
      UNLOCK_EVS.forEach(function (ev) { window.removeEventListener(ev, unlock, true); });
    }
    function unlock() {
      var c = ensureCtx(); if (!c) return;
      primeSilent(c);
      if (c.state === 'running') { unbindUnlock(); notifyState(); return; }
      if (c.state === 'suspended') {
        try {
          var p = c.resume();
          if (p && typeof p.then === 'function') {
            p.then(function () { if (c.state === 'running') unbindUnlock(); notifyState(); }, function () {});
          }
        } catch (e) {}
      }
    }
    function bindUnlock() {
      if (listenersBound) return;
      listenersBound = true;
      UNLOCK_EVS.forEach(function (ev) { window.addEventListener(ev, unlock, { passive: true, capture: true }); });
    }
    bindUnlock();

    function locked() {
      if (muted) return false;
      var c = ensureCtx();
      return !!(c && c.state !== 'running');
    }
    function tone(freq0, freq1, dur, type, amp, delaySec) {
      var c = ac(); if (!c || !master) return;
      var t = c.currentTime + (delaySec || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(40, freq0), t);
      if (freq1 && freq1 !== freq0) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp || 0.14, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    }
    function keyTap() {
      var c = ac(); if (!c || !master) return;
      var t = c.currentTime, f = 1050 + Math.random() * 550;
      tone(f, f * 0.55, 0.028, 'triangle', 0.09, 0);
      try {
        var len = Math.floor(c.sampleRate * 0.014), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var src = c.createBufferSource(); src.buffer = buf;
        var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.8;
        var g = c.createGain(); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.014);
        src.connect(bp); bp.connect(g); g.connect(master); src.start(t);
      } catch (e) {}
    }

    return {
      get muted() { return muted; },
      get volume() { return vol; },
      locked: locked,
      onChange: function (fn) { if (typeof fn === 'function') onStateListeners.push(fn); },
      offChange: function (fn) { onStateListeners = onStateListeners.filter(function (f) { return f !== fn; }); },
      toggle: function () {
        if (!muted && locked()) {
          unlock();
          setTimeout(function () { if (!locked()) tone(659.25, 880, 0.07, 'sine', 0.14); notifyState(); }, 40);
          return muted;
        }
        muted = !muted;
        try {
          sessionStorage.setItem('ux_swarm_mute', muted ? '1' : '0');
          sessionStorage.setItem('schat_swarm_mute', muted ? '1' : '0');
        } catch (e) {}
        if (!muted) { if (vol <= 0) vol = DEFAULT_VOL; unlock(); applyGain(); tone(659.25, 880, 0.07, 'sine', 0.14); }
        else applyGain();
        notifyState();
        return muted;
      },
      unlock: unlock,
      gather: function () { [261.63, 392.00, 493.88, 587.33, 659.25].forEach(function (f, i) { tone(f * 0.96, f, 0.48, 'sine', 0.08, i * 0.055); }); },
      popBox: function () { var f = SCALE[(stepIdx++) % SCALE.length]; tone(f * 0.85, f, 0.065, 'sine', 0.13); },
      dragTick: function () { var f = SCALE[(stepIdx++) % SCALE.length]; tone(f * 0.9, f * 1.05, 0.045, 'triangle', 0.08); },
      keyTick: keyTap,
      pen: function () { tone(440, 740, 0.12, 'sine', 0.11); },
      snap: function () { tone(1318.5, 1760, 0.05, 'sine', 0.09); },
      fill: function () { tone(523.25, 659.25, 0.08, 'sine', 0.11); },
      chime: function () {
        tone(261.63, 261.63, 0.65, 'sine', 0.12, 0);
        [523.25, 659.25, 783.99, 987.77, 1046.50].forEach(function (f, i) { tone(f, f * 1.005, 0.55, 'sine', 0.11, i * 0.055); });
      },
      closePop: function () { tone(420, 190, 0.07, 'sine', 0.13); }
    };
  })();

  /* ---------- CSS ---------- */
  var CSS = [
    '.sw-root{position:fixed;inset:0;z-index:99990;overflow:hidden;color:#e8ecf6;pointer-events:auto;touch-action:none;overscroll-behavior:contain;',
    "font-family:'Inter',system-ui,sans-serif;-webkit-user-select:none;user-select:none}",
    '.sw-stage{position:absolute;inset:0;pointer-events:none;overflow:hidden}',
    '.sw-blk{position:absolute;box-sizing:border-box;border:1.5px solid rgba(56,189,248,.9);background:rgba(24,119,242,.08);border-radius:12px;transform-origin:0 0;will-change:transform,opacity;',
    'box-shadow:0 0 0 1px rgba(255,255,255,.06),0 0 20px rgba(56,189,248,.35)}',
    '.sw-blk.is-fill{background:rgba(24,119,242,.16);border-color:#93c5fd;transition:background .25s}',
    '.sw-blk>i{position:absolute;left:8px;top:-17px;font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#93c5fd;background:rgba(15,23,42,.82);padding:1px 6px;border-radius:4px;white-space:nowrap}',
    '.sw-dim{position:absolute;right:0;bottom:-20px;background:#1877F2;color:#fff;font-size:9.5px;font-weight:800;font-variant-numeric:tabular-nums;padding:1px 6px;border-radius:5px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.4)}',
    '.sw-opt{position:absolute;right:0;top:-18px;background:#f59e0b;color:#111827;font-size:9.5px;font-weight:800;padding:1px 6px;border-radius:5px;white-space:nowrap}',
    '.sw-h{position:absolute;width:8px;height:8px;box-sizing:border-box;background:#38bdf8;border:1.5px solid #fff;border-radius:2px}',
    '.sw-h.a{left:-5px;top:-5px}.sw-h.b{right:-5px;bottom:-5px}.sw-h.c{right:-5px;top:-5px}.sw-h.d{left:-5px;bottom:-5px}',
    '.sw-caret{position:absolute;width:2.5px;border-radius:2px;background:#38bdf8;box-shadow:0 0 8px #38bdf8;animation:sw-blink .45s steps(2) infinite}',
    '@keyframes sw-blink{50%{opacity:.15}}',
    '.sw-pen{position:absolute;inset:-2px;width:calc(100% + 4px);height:calc(100% + 4px);overflow:visible;pointer-events:none}',
    '.sw-pen rect{fill:none;stroke:#38bdf8;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.sw-guide-h{position:absolute;left:0;right:0;height:1px;border-top:1px dashed rgba(244,114,182,.85);box-shadow:0 0 6px rgba(244,114,182,.55);pointer-events:none}',
    '.sw-guide-v{position:absolute;top:0;bottom:0;width:1px;border-left:1px dashed rgba(56,189,248,.85);box-shadow:0 0 6px rgba(56,189,248,.55);pointer-events:none}',
    '.sw-cur{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;opacity:0}',
    '.sw-cur svg{display:block;width:24px;height:26px}',
    '.sw-cur .sw-xh{display:none;position:relative;width:22px;height:22px;transform:translate(-11px,-11px)}',
    '.sw-cur .sw-xh::before,.sw-cur .sw-xh::after{content:"";position:absolute;background:#fff;box-shadow:0 0 4px rgba(0,0,0,.8)}',
    '.sw-cur .sw-xh::before{left:10px;top:0;width:2px;height:22px}.sw-cur .sw-xh::after{top:10px;left:0;height:2px;width:22px}',
    '.sw-cur.is-xh svg.sw-arr{display:none}.sw-cur.is-xh .sw-xh{display:block}',
    '.sw-tag{position:absolute;left:18px;top:20px;white-space:nowrap;font-size:11px;font-weight:700;color:#fff;padding:3px 9px;border-radius:99px;border:1px solid rgba(255,255,255,.85);box-shadow:0 2px 10px rgba(0,0,0,.45);transition:left .18s,right .18s}',
    '.sw-cur.is-flip .sw-tag{left:auto;right:8px}',
    '.sw-ctl{position:fixed;z-index:99991;bottom:max(14px,calc(env(safe-area-inset-bottom,0px) + 10px));left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center;justify-content:center;max-width:calc(100vw - 24px);pointer-events:none}',
    '.sw-skip{font:inherit;font-size:12px;font-weight:600;color:#e2e8f0;background:rgba(15,20,35,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.22);border-radius:99px;padding:7px 14px;cursor:pointer;pointer-events:auto;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.45)}',
    '.sw-skip:hover,.sw-skip:focus-visible{background:rgba(255,255,255,.18);color:#fff;outline:none}',
    '.sw-skip.is-tap{color:#fff;background:rgba(24,119,242,.94);border-color:rgba(147,197,253,.85);animation:sw-tap 1.3s ease-in-out infinite}',
    '@keyframes sw-tap{0%,100%{box-shadow:0 0 0 0 rgba(56,189,248,.55)}50%{box-shadow:0 0 0 8px rgba(56,189,248,0)}}',
    '.sw-low .sw-blk{box-shadow:none;background:transparent}.sw-low .sw-cur svg{filter:none!important}',
    '@media(min-width:640px){.sw-ctl{left:auto;right:18px;bottom:18px;transform:none;justify-content:flex-end}}',
    '@media(max-width:640px){.sw-tag{font-size:9.5px;padding:2px 7px}.sw-blk>i,.sw-dim,.sw-opt{font-size:8.5px}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('uxSwarmCss')) return;
    var s = document.createElement('style');
    s.id = 'uxSwarmCss';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function cursorSvg(fill, ring) {
    var id = 'swg' + (uid++);
    var d = 'M4 2.5 L4 19.5 L8.4 15.6 L11.2 21.8 L14 20.5 L11.3 14.5 L17.4 14.2 Z';
    var defs = ring
      ? '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#f472b6"/><stop offset=".25" stop-color="#facc15"/><stop offset=".5" stop-color="#34d399"/>' +
        '<stop offset=".75" stop-color="#38bdf8"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>' +
        '<path d="' + d + '" fill="none" stroke="url(#' + id + ')" stroke-width="3.8" stroke-linejoin="round"/>'
      : '';
    return '<svg class="sw-arr" viewBox="0 0 22 24" aria-hidden="true">' + defs +
      '<path d="' + d + '" fill="' + fill + '" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
      '<span class="sw-xh" aria-hidden="true"></span>';
  }

  var CUR = [
    { n: 'Bạn',  c: '#1877F2', from: [-0.06, -0.08] },
    { n: 'Mai',  c: '#ec4899', from: [1.06, -0.05] },
    { n: 'Khôi', c: '#22d3ee', from: [-0.06, 0.55] },
    { n: 'Lan',  c: '#f59e0b', from: [1.06, 0.6] },
    { n: 'Nam',  c: '#34d399', from: [0.3, 1.08] },
    { n: 'Vy',   c: '#8b5cf6', from: [0.75, 1.08] }
  ];

  var EASE_T = 'cubic-bezier(.45,.05,.25,1)';
  var EASE_D = 'cubic-bezier(.3,.7,.3,1)';

  /* ---------- Thu thập các khối cho Đăng nhập & Đăng ký ---------- */
  function collectTargets(mode) {
    var authEl = document.getElementById('authScreen');
    if (!authEl || !isAuthOnlyVisible()) return [];
    var W = window.innerWidth || document.documentElement.clientWidth || 800;
    var isCompactMob = W < 640;
    var isFixedModal = (mode === 'regDesktop' || mode === 'regMobile');
    var sy = isFixedModal ? 0 : (window.pageYOffset || 0);
    var out = [], seen = [];

    function add(node, kind, task, tMode, coRevealNodes) {
      if (!node || seen.indexOf(node) >= 0) return;
      if (node.classList.contains('hidden') || getComputedStyle(node).display === 'none') return;
      var r = node.getBoundingClientRect();
      if (r.width < 12 || r.height < 10) return;
      seen.push(node);
      out.push({
        node: node, kind: kind, task: task, mode: tMode || 'box',
        top: r.top + sy, left: r.left,
        coNodes: (coRevealNodes || []).filter(function (n) { return n && isShown(n); })
      });
    }

    if (mode === 'regDesktop') {
      var rf = document.getElementById('regDesktopForm');
      if (!rf || !isShown(document.getElementById('regDesktopModal'))) return [];
      add(q('#regDesktopForm > div:first-child', rf), 'đầu khung · bút vẽ', 'vẽ tiêu đề Đăng ký', 'pen');
      add(q('.p-4 > .grid.grid-cols-2', rf), 'họ tên · gõ chữ', 'dựng ô Họ & Tên', 'text');
      add(q('#regEmail', rf), 'email · gõ chữ', 'dựng ô Email', 'text');
      add(q('#regStrengthBox', rf), 'mật khẩu · kéo khung', 'kéo khung Mật khẩu', 'box');
      add(q('#regConfirm', rf), 'xác nhận · gõ chữ', 'dựng ô Nhập lại', 'text');
      var dobBox = q('#regDay', rf) && q('#regDay', rf).closest('.space-y-1');
      add(dobBox, 'ngày sinh · ⌥ Option', 'chọn Ngày sinh', 'card');
      var genBox = q('#regCustomGender', rf) && q('#regCustomGender', rf).closest('.space-y-1');
      add(genBox, 'giới tính · ⌥ Option', 'chọn Giới tính', 'card');
      add(q('#regDesktopSubmit', rf), 'nút chính · kéo khung', 'kéo nút Đăng ký', 'box', [q('.p-4 > p', rf), q('.pt-1 > button[type="button"]', rf)]);
      out.sort(function (a, b) { return (a.top - b.top) || (a.left - b.left); });
      return out.slice(0, MAX_TARGETS);
    }

    if (mode === 'regMobile') {
      var rm = document.getElementById('regMobileWizard');
      if (!rm || !isShown(rm)) return [];
      add(q('#regMobileWizard > div:first-child', rm), 'đầu khung · bút vẽ', 'vẽ thanh Tạo tài khoản', 'pen');
      var pane = q('.reg-step-pane:not(.hidden)', rm);
      if (pane) {
        var box0 = q('.space-y-4', pane);
        if (box0) {
          add(q('.w-48', box0), 'minh họa · ⌥ Option', 'dựng ảnh chào mừng', 'card');
          add(q('h2', box0), 'tiêu đề · gõ chữ', 'gõ Tham gia S-Chat', 'text', [q('p', box0)]);
          add(q('button', box0), 'nút chính · kéo khung', 'kéo nút Tiếp', 'box', [q('.reg-step-pane:not(.hidden) > button', rm)]);
        } else {
          var kids = pane.children;
          for (var j = 0; j < kids.length; j++) {
            var ch = kids[j], tag = ch.tagName;
            add(ch, tag === 'BUTTON' ? 'nút bấm · kéo khung' : 'khối nhập · gõ chữ', tag === 'BUTTON' ? 'kéo nút Tiếp' : 'dựng bước đăng ký', tag === 'BUTTON' ? 'box' : 'text');
          }
        }
      }
      out.sort(function (a, b) { return (a.top - b.top) || (a.left - b.left); });
      return out.slice(0, MAX_TARGETS);
    }

    var custom = authEl.querySelectorAll('[data-swarm]');
    if (custom && custom.length) {
      for (var c = 0; c < custom.length; c++) {
        var node = custom[c];
        if (node.closest('#regDesktopModal, #regMobileWizard, .hidden')) continue;
        add(node, node.getAttribute('data-swarm-kind') || 'khối', node.getAttribute('data-swarm-task') || 'dựng giao diện', node.getAttribute('data-swarm-mode') || 'box');
      }
      if (out.length) {
        out.sort(function (a, b) { return (a.top - b.top) || (a.left - b.left); });
        return out.slice(0, MAX_TARGETS);
      }
    }

    var heroTitle = q('.auth-hero > div:first-child', authEl);
    var heroDesc = q('.auth-hero > p', authEl);
    if (isCompactMob) {
      add(heroTitle, 'thương hiệu · gõ chữ', 'gõ S-CHAT SOCIAL', 'text', [heroDesc]);
    } else {
      add(heroTitle, 'thương hiệu · gõ chữ', 'gõ S-CHAT SOCIAL', 'text');
      add(heroDesc, 'mô tả · gõ chữ', 'gõ giới thiệu', 'text');
    }
    add(q('#authInviteCard', authEl), 'lời mời · ⌥ Option', 'dựng thẻ mời nhóm', 'card');
    add(q('.auth-hero > div.mt-3', authEl), 'tiện ích · kéo khung', 'kéo nút QR & App', 'box');
    add(q('#qrBoxWrap', authEl), 'mã QR · ⌥ Option', 'vẽ khung mã QR', 'card');
    if (!isCompactMob) add(q('.auth-theme-btn', authEl), 'giao diện · bút vẽ', 'vẽ nút Sáng/Tối', 'pen');

    add(q('.auth-panel > div > .text-center', authEl), 'đầu khung · bút vẽ', 'vẽ logo & tiêu đề', 'pen');
    add(q('#authPanelInviteNote', authEl), 'thông báo · gõ chữ', 'gõ lời nhắc mời', 'text');
    add(q('.u039-tabs', authEl), 'thanh tab · kéo khung', 'kéo thanh chuyển tab', 'box');

    if (isShown(q('#authForm', authEl))) {
      add(q('#fieldEmail', authEl), 'ô nhập · gõ chữ', 'dựng ô Email', 'text');
      add(q('#fieldPass', authEl), 'ô nhập · gõ chữ', 'dựng ô Mật khẩu', 'text', isCompactMob ? [q('#rowForgot', authEl)] : null);
      if (!isCompactMob) add(q('#rowForgot', authEl), 'tùy chọn · canh lề', 'canh dòng Quên MK', 'text');
      add(q('#authSubmit', authEl), 'nút chính · kéo khung', 'kéo nút Đăng nhập', 'box');
      add(q('#authForm > button[type="button"]', authEl), 'nút phụ · kéo khung', 'kéo nút Tạo tài khoản', 'box', isCompactMob ? [q('.auth-panel .flex.items-center.gap-3', authEl)] : null);
    } else if (isShown(q('#magicForm', authEl))) {
      add(q('#magicStepSend', authEl), 'mã email · kéo khung', 'dựng khung Mã Email', 'box');
      add(q('#magicStepOtp', authEl), 'mã OTP · ⌥ Option', 'dựng ô nhập 6 số', 'card');
    }

    if (!isCompactMob) add(q('.auth-panel .flex.items-center.gap-3', authEl), 'phân cách · canh lề', 'kẻ vạch hoặc', 'text');
    add(q('#googleBtn', authEl), 'Google · ⌥ Option', 'dựng nút Google', 'card');

    out.sort(function (a, b) { return (a.top - b.top) || (a.left - b.left); });
    return out.slice(0, MAX_TARGETS);
  }

  function jump(y) {
    window.scrollTo(0, Math.round(y));
  }

  function waitReady(mode, cb) {
    var t0 = Date.now(), fin = false, fontsOk = false;
    try {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { fontsOk = true; }, function () { fontsOk = true; });
      } else fontsOk = true;
    } catch (e) { fontsOk = true; }
    (function tick() {
      if (fin) return;
      if (getActiveTargetMode() !== mode) { fin = true; return; }
      var authEl = document.getElementById('authScreen');
      var styled = authEl && parseFloat(getComputedStyle(authEl).minHeight) > 100;
      if ((document.readyState !== 'loading' && styled && fontsOk) || (Date.now() - t0) > MAX_WAIT) {
        fin = true;
        requestAnimationFrame(function () { requestAnimationFrame(cb); });
        return;
      }
      setTimeout(tick, 50);
    })();
  }

  function run(mode, low) {
    if (!isAuthOnlyVisible()) return;
    injectCss();
    blurActiveInput();

    var authEl = document.getElementById('authScreen');
    var prevAuthPE = authEl ? authEl.style.pointerEvents : '';
    if (authEl) authEl.style.pointerEvents = 'none';

    var isFixedModal = (mode === 'regDesktop' || mode === 'regMobile');
    var timers = [], anims = [], ended = false, failsafe = null, scrollRaf = 0;
    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }

    var bg = '#0F1012';
    try { var c = getComputedStyle(document.body).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)') bg = c; } catch (e) {}
    if (mode === 'regDesktop') bg = 'rgba(15, 16, 18, 0.85)';

    var root = el('div', 'sw-root' + (low ? ' sw-low' : ''));
    root.style.background = bg;
    root.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'sw-stage');
    root.appendChild(stage);

    var ctl = el('div', 'sw-ctl');
    var muteBtn = el('button', 'sw-skip', '');
    muteBtn.type = 'button';
    function syncMuteBtn() {
      if (Snd.muted) { muteBtn.textContent = '🔇 Tắt tiếng'; muteBtn.classList.remove('is-tap'); }
      else if (Snd.locked()) { muteBtn.textContent = '🔊 Bật tiếng'; muteBtn.classList.add('is-tap'); }
      else { muteBtn.textContent = '🔊 Âm thanh'; muteBtn.classList.remove('is-tap'); }
    }
    syncMuteBtn();
    Snd.onChange(syncMuteBtn);
    muteBtn.onclick = function () { Snd.toggle(); syncMuteBtn(); };
    ctl.appendChild(muteBtn);

    var skip = null;
    if (SHOW_SKIP) {
      skip = el('button', 'sw-skip', 'Bỏ qua ›');
      skip.type = 'button';
      ctl.appendChild(skip);
    }
    document.body.appendChild(ctl);

    function stop(e) { e.preventDefault(); }
    function onFocusIn(e) {
      if (e.target && e.target.closest && !e.target.closest('.sw-ctl')) {
        try { e.target.blur(); } catch (err) {}
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') { Snd.closePop(); finish(true); return; }
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) >= 0) e.preventDefault();
    }
    root.addEventListener('wheel', stop, { passive: false });
    root.addEventListener('touchmove', stop, { passive: false });
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('keydown', onKey);

    function cancelAll() {
      for (var i = 0; i < anims.length; i++) { try { anims[i].cancel(); } catch (e) {} }
      anims.length = 0;
    }
    function remove() {
      clearTimeout(failsafe);
      cancelAnimationFrame(scrollRaf);
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      cancelAll();
      Snd.offChange(syncMuteBtn);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('keydown', onKey);
      if (authEl) authEl.style.pointerEvents = prevAuthPE;
      if (root.parentNode) root.parentNode.removeChild(root);
      if (ctl && ctl.parentNode) ctl.parentNode.removeChild(ctl);
      current = null;
      try { window.dispatchEvent(new Event('uxswarmdone')); } catch (e) {}
    }
    function finish(fast) {
      if (ended) return;
      ended = true;
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      cancelAnimationFrame(scrollRaf);
      cancelAll();
      if (!isFixedModal && (window.pageYOffset || 0) > 1) jump(0);
      root.style.pointerEvents = 'none';
      if (!fast) { remove(); return; }
      anim(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      setTimeout(remove, 200);
    }
    if (skip) skip.addEventListener('click', function () { Snd.closePop(); finish(true); });
    current = { mode: mode, skip: function (instant) { finish(!instant); } };

    failsafe = setTimeout(function () { finish(false); }, MAX_WAIT + S(35000));

    function scrollToY(y, dur, cb) {
      if (isFixedModal) { cb(); return; }
      var y0 = window.pageYOffset || 0, t0 = performance.now();
      if (Math.abs(y - y0) < 2 || dur <= 0) { jump(y); cb(); return; }
      (function step(now) {
        if (ended) return;
        var p = Math.min(1, (now - t0) / dur);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        jump(y0 + (y - y0) * e);
        if (p < 1) scrollRaf = requestAnimationFrame(step); else cb();
      })(t0);
    }

    waitReady(mode, function () {
      if (ended || getActiveTargetMode() !== mode) { remove(); return; }
      document.body.insertBefore(root, document.body.firstChild);
      blurActiveInput();
      if (!isFixedModal) jump(0);

      var W = window.innerWidth || document.documentElement.clientWidth || 800;
      var H = window.innerHeight || document.documentElement.clientHeight || 600;
      var docH = isFixedModal ? H : Math.max(authEl.scrollHeight || 0, H);
      var all = collectTargets(mode);
      if (!all.length) { finish(false); return; }
      var maxScroll = isFixedModal ? 0 : Math.max(0, docH - H);
      var sx = isFixedModal ? 0 : (window.pageXOffset || 0);
      var sy0 = isFixedModal ? 0 : (window.pageYOffset || 0);

      var logoEl = mode === 'regDesktop'
        ? q('#regDesktopForm > div:first-child')
        : (mode === 'regMobile'
          ? (q('#regMobileWizard .w-48') || q('#regMobileWizard > div:first-child'))
          : (q('#authScreen .auth-panel img') || q('#authScreen .auth-hero > div:first-child')));
      var lr = logoEl ? logoEl.getBoundingClientRect() : { left: W * 0.5 - 30, top: 80, width: 60, height: 60 };
      var logoCx = lr.left + sx + lr.width / 2, logoCy = lr.top + sy0 + lr.height / 2;

      var T = [];
      all.forEach(function (it) {
        var r = it.node.getBoundingClientRect();
        if (r.width < 12 || r.height < 10) return;
        T.push({
          node: it.node, kind: it.kind, task: it.task, mode: it.mode,
          x: r.left + sx, y: r.top + sy0, w: r.width, h: r.height,
          coNodes: it.coNodes || []
        });
      });
      if (!T.length) { finish(false); return; }

      if (isFixedModal) {
        root.style.position = 'fixed';
        root.style.inset = '0';
        root.style.width = '100%';
        root.style.height = '100%';
      } else {
        var docW = document.documentElement.clientWidth || W;
        root.style.inset = 'auto'; root.style.position = 'absolute';
        root.style.left = '0px'; root.style.top = '0px';
        root.style.width = docW + 'px'; root.style.height = docH + 'px';
        var rr = root.getBoundingClientRect();
        if (Math.abs(rr.top + sy0) > 0.5 || Math.abs(rr.left + sx) > 0.5) {
          root.style.left = (-(rr.left + sx)) + 'px'; root.style.top = (-(rr.top + sy0)) + 'px';
        }
      }

      function revealNode(node, tMode, delay, dur, easing) {
        var clipStart = tMode === 'text' ? 'inset(0px 100% 0% 0px)' : 'inset(0px 100% 100% 0px)';
        var a1 = anim(node, [{ clipPath: clipStart }, { clipPath: 'inset(0px 0% 0% 0px)' }],
          { delay: delay, duration: dur, easing: easing, fill: 'both' });
        var a2 = anim(node, [{ opacity: 0 }, { opacity: 1 }],
          { delay: delay, duration: Math.max(120, dur * 0.45), easing: 'ease-out', fill: 'both' });
        if (a1) anims.push(a1);
        if (a2) anims.push(a2);
        if (a1) a1.onfinish = function () { try { a1.cancel(); if (a2) a2.cancel(); } catch (e) {} };
      }

      function reveal(tg, delay, dur, easing) {
        revealNode(tg.node, tg.mode, delay, dur, easing);
        for (var ci = 0; ci < tg.coNodes.length; ci++) {
          revealNode(tg.coNodes[ci], 'text', delay + 40, dur, easing);
        }
      }

      function showGuides(tg, atMs, durMs) {
        later(atMs, function () {
          if (ended) return;
          var gh = el('div', 'sw-guide-h'); gh.style.top = tg.y.toFixed(1) + 'px';
          var gv = el('div', 'sw-guide-v'); gv.style.left = (tg.x + tg.w / 2).toFixed(1) + 'px';
          stage.appendChild(gh); stage.appendChild(gv);
          Snd.snap();
          anim(gh, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: durMs, fill: 'both' });
          anim(gv, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: durMs, fill: 'both' });
          later(durMs + 40, function () { gh.remove(); gv.remove(); });
        });
      }

      var GATHER = S(650), ORBIT_LOGO = S(320), STAG = S(540), FLY2 = S(720), PAUSE = S(140), SETTLE = S(360), EXIT = S(680);

      anim(root, [{ backgroundColor: bg }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: S(700), easing: 'ease-out', fill: 'forwards' });
      Snd.gather();

      var ncur = Math.min(CUR.length, T.length), cur = [];
      for (var i = 0; i < ncur; i++) {
        var def = CUR[i], ang = (i / ncur) * Math.PI * 2;
        var gx = Math.max(16, Math.min(W - 16, logoCx + Math.cos(ang) * 44));
        var gy = Math.max(24, logoCy + Math.sin(ang) * 24);
        var cnode = el('div', 'sw-cur' + (gx > W * 0.58 ? ' is-flip' : ''), cursorSvg(def.c, true) + '<span class="sw-tag" style="background:' + def.c + '">' + def.n + ' · tập trung</span>');
        if (!low) cnode.querySelector('svg').style.filter = 'drop-shadow(0 2px 3px rgba(0,0,0,.55)) drop-shadow(0 0 7px ' + def.c + ')';
        stage.appendChild(cnode);
        cur.push({
          def: def, node: cnode, tag: cnode.querySelector('.sw-tag'), free: GATHER + ORBIT_LOGO,
          pos: { x: gx, y: gy },
          frames: [
            { t: 0, x: def.from[0] * W, y: def.from[1] * H, o: 0, e: EASE_T },
            { t: GATHER, x: gx, y: gy, o: 1, e: 'linear' },
            { t: GATHER + ORBIT_LOGO, x: gx, y: gy, o: 1, e: EASE_T }
          ]
        });
      }

      var t0 = performance.now(), passEnd = 0, lastArrive = GATHER + ORBIT_LOGO, sPrev = 0, keys = [{ t: 0, s: 0 }];

      T.forEach(function (tg, k) {
        var C = cur[k % ncur];
        var start = Math.max(C.free, GATHER + ORBIT_LOGO + STAG * k);
        var arrive = Math.max(start + FLY2, lastArrive + S(85));
        lastArrive = arrive;
        var tl = arrive + PAUSE;
        var dr = S(660) + Math.min(S(660), (tg.w + tg.h) * 0.42 * TIME_SCALE);
        var br = tl + dr;
        C.free = br + SETTLE;

        if (!isFixedModal) {
          var need = tg.y + Math.min(tg.h, H * 0.55) - (H - 80);
          var sk = Math.max(0, Math.min(maxScroll, Math.max(sPrev, Math.min(need, tg.y - 64))));
          sPrev = sk; keys.push({ t: arrive, s: sk });
        }

        var endX = tg.x + tg.w;
        var endY = tg.mode === 'text' ? (tg.y + tg.h * 0.5) : (tg.y + tg.h);
        var startY = tg.mode === 'text' ? (tg.y + tg.h * 0.5) : tg.y;

        C.frames.push({ t: start, x: C.pos.x, y: C.pos.y, o: 1, e: EASE_T });
        C.frames.push({ t: arrive, x: tg.x, y: startY, o: 1, e: 'linear' });
        C.frames.push({ t: tl, x: tg.x, y: startY, o: 1, e: EASE_D });
        C.frames.push({ t: br, x: endX, y: endY, o: 1, e: 'linear' });
        C.frames.push({ t: C.free, x: endX, y: endY, o: 1, e: 'linear' });
        C.pos = { x: endX, y: endY };

        var dimText = Math.round(tg.w) + ' × ' + Math.round(tg.h);
        var inner = '<i>' + tg.kind + '</i>' +
          '<span class="sw-h a"></span><span class="sw-h b"></span><span class="sw-h c"></span><span class="sw-h d"></span>' +
          '<span class="sw-dim">' + dimText + '</span>';
        if (tg.mode === 'card') inner += '<span class="sw-opt">⌥ Option</span>';
        if (tg.mode === 'pen') inner += '<svg class="sw-pen" viewBox="0 0 ' + Math.round(tg.w) + ' ' + Math.round(tg.h) + '" preserveAspectRatio="none"><rect x="1" y="1" width="' + Math.max(2, Math.round(tg.w) - 2) + '" height="' + Math.max(2, Math.round(tg.h) - 2) + '" rx="12"/></svg>';
        if (tg.mode === 'text') inner += '<span class="sw-caret" style="height:' + Math.min(34, Math.max(16, Math.round(tg.h * 0.68))) + 'px;top:16%"></span>';

        var blk = el('div', 'sw-blk', inner);
        blk.style.cssText = 'left:' + tg.x.toFixed(1) + 'px;top:' + tg.y.toFixed(1) + 'px;width:' + tg.w.toFixed(1) + 'px;height:' + tg.h.toFixed(1) + 'px;opacity:0';
        stage.appendChild(blk);

        var life = dr + S(850);
        anim(blk, [{ transform: 'scale(.04)' }, { transform: 'scale(1)' }], { delay: tl, duration: dr, easing: EASE_D, fill: 'both' });
        anim(blk, [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: Math.min(0.9, (dr + S(240)) / life) }, { opacity: 0 }], { delay: tl, duration: life, fill: 'both' });

        if (tg.mode === 'pen') {
          var rect = blk.querySelector('.sw-pen rect'), perim = (tg.w + tg.h) * 2;
          rect.style.strokeDasharray = perim; rect.style.strokeDashoffset = perim;
          anim(rect, [{ strokeDashoffset: perim }, { strokeDashoffset: 0 }], { delay: tl, duration: dr, easing: EASE_D, fill: 'both' });
        }
        if (tg.mode === 'text') {
          anim(blk.querySelector('.sw-caret'), [{ left: '0%' }, { left: '100%' }], { delay: tl, duration: dr, easing: EASE_D, fill: 'both' });
        }

        later(arrive, function () {
          C.node.classList.toggle('is-flip', tg.x > W * 0.58);
        });
        later(tl, function () {
          C.tag.textContent = C.def.n + ' · ' + tg.task;
          C.node.classList.toggle('is-flip', endX > W * 0.58 || tg.x > W * 0.58);
          if (tg.mode === 'box' || tg.mode === 'card') C.node.classList.add('is-xh');
          if (tg.mode === 'pen') Snd.pen();
          else if (tg.mode === 'text') {
            Snd.popBox();
            for (var s = 0; s < 5; s++) later((dr / 5) * s, Snd.keyTick);
          } else {
            Snd.popBox();
            var dimEl = blk.querySelector('.sw-dim'), tStart = performance.now();
            (function countDim(now) {
              if (ended || !blk.isConnected) return;
              var p = Math.min(1, (now - tStart) / dr);
              if (dimEl) dimEl.textContent = Math.round(tg.w * p) + ' × ' + Math.round(tg.h * p);
              if (p < 1) requestAnimationFrame(countDim);
            })(tStart);
            for (var d = 0; d < 3; d++) later((dr / 3) * d, Snd.dragTick);
          }
        });

        if (tg.mode === 'text' || tg.mode === 'card') showGuides(tg, tl + dr * 0.35, dr + S(320));
        later(br, function () {
          C.node.classList.remove('is-xh');
          C.node.classList.toggle('is-flip', endX > W * 0.55);
          C.tag.textContent = C.def.n + ' · xong ✓';
          blk.classList.add('is-fill');
          if (tg.mode === 'box' || tg.mode === 'card') Snd.fill();
        });

        passEnd = Math.max(passEnd, tl + life);
        later(tl + life + 60, function () { if (blk.parentNode) blk.parentNode.removeChild(blk); });
        reveal(tg, tl, dr, EASE_D);
      });

      cur.forEach(function (C) {
        var ex = C.pos.x > W / 2 ? W + 70 : -70, ey = Math.min(docH + 40, C.pos.y + 90), tEnd = C.free + EXIT;
        passEnd = Math.max(passEnd, tEnd);
        C.frames.push({ t: tEnd, x: ex, y: ey, o: 0, e: 'linear' });
        var kf = C.frames.map(function (f) { return { offset: Math.min(1, f.t / tEnd), transform: 'translate(' + f.x.toFixed(1) + 'px,' + f.y.toFixed(1) + 'px)', opacity: f.o, easing: f.e }; });
        var a = anim(C.node, kf, { duration: tEnd, fill: 'both' });
        if (a) anims.push(a);
        later(tEnd + 60, function () { if (C.node.parentNode) C.node.parentNode.removeChild(C.node); });
      });

      if (!isFixedModal) {
        function desired(t) {
          if (t <= keys[0].t) return keys[0].s;
          for (var n = 1; n < keys.length; n++) {
            if (t <= keys[n].t) {
              var a = keys[n - 1], b = keys[n], span = b.t - a.t;
              return span <= 0 ? b.s : a.s + (b.s - a.s) * ((t - a.t) / span);
            }
          }
          return keys[keys.length - 1].s;
        }
        var curS = 0, lastNow = performance.now(), tau = S(650);
        (function follow(now) {
          if (ended) return;
          var dt = Math.min(64, Math.max(0, now - lastNow)); lastNow = now;
          curS += (desired(now - t0) - curS) * (1 - Math.exp(-dt / tau));
          jump(curS);
          scrollRaf = requestAnimationFrame(follow);
        })(lastNow);
      }

      later(passEnd + 40, function () {
        if (ended) return;
        cancelAnimationFrame(scrollRaf);
        Snd.chime();
        later(S(200), function () {
          scrollToY(0, S(1200), function () {
            later(S(140), function () { finish(false); });
          });
        });
      });
    });
  }

  function start(force) {
    if (current || !document.body) return;
    if (window.UX_SWARM_GATE && !force) return;
    var mode = getActiveTargetMode();
    if (!mode) return;
    if (!force && playedModes[mode]) return;
    if (!force && document.hidden) {
      var onVis = function () {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', onVis);
        start(false);
      };
      document.addEventListener('visibilitychange', onVis);
      return;
    }
    if (/[?&]swarm=0(&|$)/.test(location.search) && !force) return;
    var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var low = !!(window.UXPerf && window.UXPerf.low);
    var forceFull = !!window.UX_FORCE_FULL_FX;
    var canAnim = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
    if ((!forceFull && reduce && low && !force) || !canAnim) return;
    playedModes[mode] = true;
    run(mode, forceFull ? false : low);
  }

  function bindWatchers() {
    if (watcherBound) return;
    watcherBound = true;
    var check = function () {
      var mode = getActiveTargetMode();
      if (!mode) {
        if (current) current.skip(true);
        return;
      }
      if (current && current.mode !== mode) {
        current.skip(true);
      }
      if (!current && !playedModes[mode]) {
        start(false);
      }
    };
    if (window.MutationObserver) {
      var obs = new MutationObserver(check);
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      ['authScreen', 'appScreen', 'regDesktopModal', 'regMobileWizard'].forEach(function (id) {
        var node = document.getElementById(id);
        if (node) obs.observe(node, { attributes: true, attributeFilter: ['class'] });
      });
    }
  }

  window.UXSwarm = {
    play: function () {
      if (!isAuthOnlyVisible()) return;
      Snd.unlock();
      if (current) {
        current.skip(true);
        setTimeout(function () { start(true); }, 60);
      } else {
        start(true);
      }
    },
    skip: function () { if (current) current.skip(false); },
    reset: function () { playedModes = { auth: false, regDesktop: false, regMobile: false }; }
  };

  bindWatchers();
  if (document.body) start(false);
  else document.addEventListener('DOMContentLoaded', function () { bindWatchers(); start(false); });
})();