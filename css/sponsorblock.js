(function() {
  'use strict';

  var STORAGE_KEY = 'alabaster_sponsorblock_config';
  var HARDCORE_DISABLE_KEY = 'hardcore_disable_sb';
  var DEFAULT_API_SERVER = 'https://sponsor.ajay.app';

  function isHardcoreDisabled() {
    try {
      var val = localStorage.getItem(HARDCORE_DISABLE_KEY);
      if (!val) return false;
      var norm = String(val).trim().toLowerCase();
      return norm === 'true' || norm === '1' || norm === 'yes';
    } catch (_) {
      return false;
    }
  }

  if (isHardcoreDisabled()) {
    return;
  }

  var CATEGORIES = [
    { id: 'sponsor', name: 'Sponsor', color: '#00d400', defaultMode: 'skip', kind: 'segment' },
    { id: 'selfpromo', name: 'Unpaid / Self Promotion', color: '#ffff00', defaultMode: 'off', kind: 'segment' },
    { id: 'exclusive_access', name: 'Exclusive Access', color: '#008a5c', defaultMode: 'badge', kind: 'full' },
    { id: 'interaction', name: 'Interaction Reminder', color: '#cc00ff', defaultMode: 'off', kind: 'segment' },
    { id: 'intro', name: 'Intermission / Intro', color: '#00ffff', defaultMode: 'off', kind: 'segment' },
    { id: 'outro', name: 'Endcards / Credits', color: '#0202ed', defaultMode: 'off', kind: 'segment' },
    { id: 'preview', name: 'Preview / Recap', color: '#008fd6', defaultMode: 'off', kind: 'segment' },
    { id: 'hook', name: 'Hook / Greetings', color: '#395699', defaultMode: 'off', kind: 'segment' },
    { id: 'filler', name: 'Filler Tangent', color: '#7300ff', defaultMode: 'off', kind: 'segment' },
    { id: 'music_offtopic', name: 'Music: Non-Music', color: '#ff9900', defaultMode: 'off', kind: 'segment' },
    { id: 'poi_highlight', name: 'Highlight', color: '#ff1684', defaultMode: 'manual', kind: 'poi' }
  ];

  var CATEGORY_MAP = {};
  for (var cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
    CATEGORY_MAP[CATEGORIES[cIdx].id] = CATEGORIES[cIdx];
  }

  var SEGMENT_MODES = [
    { value: 'skip', label: 'Auto-skip' },
    { value: 'skip_once', label: 'Skip once' },
    { value: 'manual', label: 'Manual skip' },
    { value: 'mute', label: 'Mute' },
    { value: 'color', label: 'Show in seekbar' },
    { value: 'off', label: 'Disable' }
  ];

  var POI_MODES = [
    { value: 'manual', label: 'Manual skip' },
    { value: 'skip', label: 'Auto-skip' },
    { value: 'color', label: 'Show in seekbar' },
    { value: 'off', label: 'Disable' }
  ];

  var FULL_MODES = [
    { value: 'badge', label: 'Show label' },
    { value: 'off', label: 'Disable' }
  ];

  function createDefaultConfig() {
    var catPrefs = {};
    for (var i = 0; i < CATEGORIES.length; i++) {
      var cat = CATEGORIES[i];
      catPrefs[cat.id] = {
        mode: cat.defaultMode,
        color: cat.color
      };
    }
    return {
      enabled: false,
      showSeekbarColors: true,
      showSkipNotice: true,
      showManualSkip: true,
      muteSegments: true,
      noticeDuration: 4,
      minDuration: 0,
      apiServer: DEFAULT_API_SERVER,
      categories: catPrefs
    };
  }

  function sanitizeHexColor(raw, fallback) {
    var str = String(raw || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(str)) return str.toLowerCase();
    return fallback;
  }

  function sanitizeApiServer(raw) {
    var str = String(raw || '').trim().replace(/\/+$/, '');
    if (!str) return DEFAULT_API_SERVER;
    try {
      var parsed = new URL(str);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin + parsed.pathname.replace(/\/+$/, '');
      }
    } catch (_) {}
    return DEFAULT_API_SERVER;
  }

  function loadConfig() {
    var def = createDefaultConfig();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;

      def.enabled = parsed.enabled === true;
      if (typeof parsed.showSeekbarColors === 'boolean') def.showSeekbarColors = parsed.showSeekbarColors;
      if (typeof parsed.showSkipNotice === 'boolean') def.showSkipNotice = parsed.showSkipNotice;
      if (typeof parsed.showManualSkip === 'boolean') def.showManualSkip = parsed.showManualSkip;
      if (typeof parsed.muteSegments === 'boolean') def.muteSegments = parsed.muteSegments;

      var nDur = parseInt(parsed.noticeDuration, 10);
      if (!isNaN(nDur) && isFinite(nDur) && nDur >= 2 && nDur <= 15) {
        def.noticeDuration = nDur;
      }

      var minD = parseFloat(parsed.minDuration);
      if (!isNaN(minD) && isFinite(minD) && minD >= 0 && minD <= 30) {
        def.minDuration = minD;
      }

      if (typeof parsed.apiServer === 'string') {
        def.apiServer = sanitizeApiServer(parsed.apiServer);
      }

      if (parsed.categories && typeof parsed.categories === 'object') {
        for (var i = 0; i < CATEGORIES.length; i++) {
          var cat = CATEGORIES[i];
          var savedCat = parsed.categories[cat.id];
          if (!savedCat || typeof savedCat !== 'object') continue;
          var savedMode = savedCat.mode;
          var allowed = cat.kind === 'poi' ? POI_MODES : (cat.kind === 'full' ? FULL_MODES : SEGMENT_MODES);
          for (var m = 0; m < allowed.length; m++) {
            if (allowed[m].value === savedMode) {
              def.categories[cat.id].mode = savedMode;
              break;
            }
          }
          def.categories[cat.id].color = sanitizeHexColor(savedCat.color, cat.color);
        }
      }
    } catch (_) {}
    return def;
  }

  var lastSavedJson = '';

  function saveConfig(cfg) {
    try {
      var json = JSON.stringify(cfg);
      lastSavedJson = json;
      localStorage.setItem(STORAGE_KEY, json);
    } catch (_) {}
  }

  function formatClock(seconds) {
    if (isNaN(seconds) || seconds < 0 || !isFinite(seconds)) return '0:00';
    var s = Math.floor(seconds);
    var hrs = Math.floor(s / 3600);
    var mins = Math.floor((s % 3600) / 60);
    var secs = s % 60;
    var padSecs = secs < 10 ? '0' + secs : String(secs);
    if (hrs > 0) {
      var padMins = mins < 10 ? '0' + mins : String(mins);
      return hrs + ':' + padMins + ':' + padSecs;
    }
    return mins + ':' + padSecs;
  }

  function extractVideoId() {
    try {
      var qs = new URLSearchParams(window.location.search);
      var qv = (qs.get('v') || qs.get('id') || '').trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(qv)) return qv;

      var pathMatch = (window.location.pathname || '').match(/\/(?:watch|embed|v|shorts)\/([a-zA-Z0-9_-]{11})/);
      if (pathMatch && pathMatch[1]) return pathMatch[1];

      var metaSelectors = [
        'meta[property="og:url"]',
        'link[rel="canonical"]',
        'meta[property="og:image"]',
        'meta[name="og:image"]',
        'meta[name="twitter:image"]'
      ];
      for (var i = 0; i < metaSelectors.length; i++) {
        var el = document.querySelector(metaSelectors[i]);
        var val = el ? (el.getAttribute('content') || el.getAttribute('href') || '').trim() : '';
        if (!val) continue;
        var m = val.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || val.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
        if (m && m[1]) return m[1];
      }

      var tracks = document.querySelectorAll('video track');
      for (var t = 0; t < tracks.length; t++) {
        var src = (tracks[t].getAttribute('src') || tracks[t].src || '').trim();
        if (!src) continue;
        var tm = src.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
        if (tm && tm[1]) return tm[1];
      }
    } catch (_) {}
    return '';
  }

  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle || typeof window.TextEncoder !== 'function') {
      return Promise.resolve('');
    }
    try {
      var bytes = new window.TextEncoder().encode(text);
      return window.crypto.subtle.digest('SHA-256', bytes).then(function(buf) {
        var arr = new Uint8Array(buf);
        var hex = '';
        for (var i = 0; i < arr.length; i++) {
          var h = arr[i].toString(16);
          hex += h.length === 1 ? ('0' + h) : h;
        }
        return hex;
      }).catch(function() {
        return '';
      });
    } catch (_) {
      return Promise.resolve('');
    }
  }

  function createCountdown(seconds, onTick, onDone) {
    var remainingMs = Math.max(1000, Math.round((Number(seconds) || 4) * 1000));
    var lastStamp = Date.now();
    var paused = false;
    var active = true;
    var timerId = 0;
    var lastReportedSec = -1;

    function report() {
      var secsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
      if (secsLeft !== lastReportedSec) {
        lastReportedSec = secsLeft;
        if (typeof onTick === 'function') onTick(secsLeft);
      }
    }

    function step() {
      timerId = 0;
      if (!active) return;
      var now = Date.now();
      if (!paused) {
        remainingMs -= (now - lastStamp);
      }
      lastStamp = now;
      if (remainingMs <= 0) {
        active = false;
        if (typeof onDone === 'function') onDone();
        return;
      }
      report();
      timerId = setTimeout(step, 200);
    }

    report();
    timerId = setTimeout(step, 200);

    return {
      pause: function() {
        if (!active || paused) return;
        var now = Date.now();
        remainingMs -= (now - lastStamp);
        lastStamp = now;
        paused = true;
      },
      resume: function() {
        if (!active || !paused) return;
        lastStamp = Date.now();
        paused = false;
      },
      stop: function() {
        active = false;
        if (timerId) {
          clearTimeout(timerId);
          timerId = 0;
        }
      }
    };
  }

  function bindButtonActivate(el, handler) {
    el.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      handler(evt);
    });
    el.addEventListener('keydown', function(evt) {
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault();
        evt.stopPropagation();
        handler(evt);
      }
    });
  }

  function createCloseIconSvg() {
    return '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="display:block;pointer-events:none;"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  }

  function injectStyles() {
    if (document.getElementById('alabaster-sponsorblock-styles')) return;
    var style = document.createElement('style');
    style.id = 'alabaster-sponsorblock-styles';
    style.textContent = [
      '.video-js .alabaster-sb-seek-overlay, .alabaster-sb-seek-overlay {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  pointer-events: none !important;',
      '  z-index: 21 !important;',
      '  overflow: visible !important;',
      '  display: none !important;',
      '}',
      '.video-js .alabaster-sb-seek-overlay.is-visible, .alabaster-sb-seek-overlay.is-visible {',
      '  display: block !important;',
      '}',
      '.video-js .alabaster-sb-segments-layer, .alabaster-sb-segments-layer {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  pointer-events: none !important;',
      '  overflow: hidden !important;',
      '  border-radius: inherit !important;',
      '}',
      '.video-js .alabaster-sb-seek-seg, .alabaster-sb-seek-seg {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  opacity: 0.72 !important;',
      '  pointer-events: none !important;',
      '  z-index: 21 !important;',
      '}',
      '.video-js .alabaster-sb-seek-poi, .alabaster-sb-seek-poi {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  width: 4px !important;',
      '  opacity: 1 !important;',
      '  transform: translateX(-50%) !important;',
      '  pointer-events: none !important;',
      '  z-index: 22 !important;',
      '}',
      '.video-js .alabaster-sb-seek-poi-span, .alabaster-sb-seek-poi-span {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  opacity: 0.95 !important;',
      '  pointer-events: none !important;',
      '  z-index: 22 !important;',
      '}',
      '.video-js .alabaster-sb-seek-dot, .alabaster-sb-seek-dot {',
      '  position: absolute !important;',
      '  top: 50% !important;',
      '  width: 13px !important;',
      '  height: 13px !important;',
      '  border-radius: 50% !important;',
      '  background: var(--poke-custom-player-accent-2, #ffffff) !important;',
      '  transform: translate(-50%, -50%) !important;',
      '  pointer-events: none !important;',
      '  z-index: 24 !important;',
      '  box-shadow: 0 0 4px rgba(0, 0, 0, 0.6) !important;',
      '}',
      '.video-js .vjs-progress-control:hover .alabaster-sb-seek-dot {',
      '  transform: translate(-50%, -50%) scale(1.12) !important;',
      '}',
      '.video-js .alabaster-sb-hover-pill, .alabaster-sb-hover-pill {',
      '  position: absolute !important;',
      '  bottom: 34px !important;',
      '  transform: translateX(-50%) !important;',
      '  padding: 4px 9px !important;',
      '  border-radius: 6px !important;',
      '  background: #141210 !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 11.5px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1.25 !important;',
      '  white-space: nowrap !important;',
      '  display: none !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '  pointer-events: none !important;',
      '  z-index: 26 !important;',
      '  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55) !important;',
      '}',
      '.video-js .alabaster-sb-hover-pill.is-visible, .alabaster-sb-hover-pill.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.video-js .alabaster-sb-full-label, .alabaster-sb-full-label {',
      '  position: absolute !important;',
      '  top: 16px !important;',
      '  left: 18px !important;',
      '  z-index: 37 !important;',
      '  display: none !important;',
      '  align-items: center !important;',
      '  gap: 8px !important;',
      '  padding: 5px 7px 5px 10px !important;',
      '  border-radius: 8px !important;',
      '  background: #141210 !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.2 !important;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55) !important;',
      '  pointer-events: auto !important;',
      '  user-select: none !important;',
      '  max-width: calc(100% - 36px) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-sb-full-label.is-visible, .alabaster-sb-full-label.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.vjs-fullscreen .alabaster-sb-full-label {',
      '  top: 22px !important;',
      '  left: 28px !important;',
      '}',
      '.video-js .alabaster-sb-hud, .alabaster-sb-hud {',
      '  position: absolute !important;',
      '  left: 18px !important;',
      '  bottom: 72px !important;',
      '  z-index: 38 !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: flex-start !important;',
      '  gap: 8px !important;',
      '  max-width: calc(100% - 36px) !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '}',
      '.vjs-fullscreen .alabaster-sb-hud {',
      '  left: 28px !important;',
      '  bottom: 84px !important;',
      '}',
      '.video-js.alabaster-endscreen-active .alabaster-sb-hud,',
      '.video-js.alabaster-play-overlay-active .alabaster-sb-hud,',
      '.video-js.alabaster-endscreen-active .alabaster-sb-full-label,',
      '.video-js.alabaster-play-overlay-active .alabaster-sb-full-label {',
      '  display: none !important;',
      '}',
      '.video-js .alabaster-sb-notice, .alabaster-sb-notice {',
      '  display: none !important;',
      '  align-items: center !important;',
      '  gap: 8px !important;',
      '  padding: 6px 8px 6px 11px !important;',
      '  border-radius: 10px !important;',
      '  background: #141210 !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.2 !important;',
      '  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6) !important;',
      '  pointer-events: auto !important;',
      '  max-width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-sb-notice.is-visible, .alabaster-sb-notice.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-sb-dot {',
      '  width: 9px !important;',
      '  height: 9px !important;',
      '  border-radius: 50% !important;',
      '  flex-shrink: 0 !important;',
      '  display: inline-block !important;',
      '}',
      '.alabaster-sb-notice-text {',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  color: #f1f1f1 !important;',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '}',
      '.alabaster-sb-notice-meta {',
      '  white-space: nowrap !important;',
      '  color: #a3a3a3 !important;',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  font-variant-numeric: tabular-nums !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.video-js .alabaster-sb-action-btn, .alabaster-sb-action-btn {',
      '  height: 26px !important;',
      '  min-height: 26px !important;',
      '  padding: 0 11px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  background-image: none !important;',
      '  color: #0f0f0f !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  white-space: nowrap !important;',
      '  flex-shrink: 0 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '}',
      '.video-js .alabaster-sb-action-btn:hover, .alabaster-sb-action-btn:hover {',
      '  background: #d9d9d9 !important;',
      '  color: #0f0f0f !important;',
      '}',
      '.video-js .alabaster-sb-action-btn:focus-visible, .alabaster-sb-action-btn:focus-visible {',
      '  outline: 2px solid #ffffff !important;',
      '  outline-offset: 2px !important;',
      '}',
      '.video-js .alabaster-sb-close-btn, .alabaster-sb-close-btn {',
      '  width: 24px !important;',
      '  height: 24px !important;',
      '  min-width: 24px !important;',
      '  min-height: 24px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #aaaaaa !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '}',
      '.video-js .alabaster-sb-close-btn:hover, .alabaster-sb-close-btn:hover {',
      '  background: #2b2725 !important;',
      '  color: #ffffff !important;',
      '}',
      '.video-js .alabaster-sb-close-btn:focus-visible, .alabaster-sb-close-btn:focus-visible {',
      '  outline: 2px solid #ffffff !important;',
      '  outline-offset: 1px !important;',
      '}',
      '.video-js .alabaster-sb-cat-row, .alabaster-sb-cat-row {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '  padding: 7px 14px !important;',
      '  min-height: 40px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-sb-cat-row:hover, .alabaster-sb-cat-row:hover {',
      '  background: rgba(255, 255, 255, 0.06) !important;',
      '}',
      '.alabaster-sb-cat-left {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 10px !important;',
      '  min-width: 0 !important;',
      '  flex: 1 1 auto !important;',
      '}',
      '.video-js .alabaster-sb-color-btn, .alabaster-sb-color-btn {',
      '  width: 18px !important;',
      '  height: 18px !important;',
      '  min-width: 18px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border-radius: 50% !important;',
      '  border: 2px solid rgba(255, 255, 255, 0.4) !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  box-shadow: none !important;',
      '}',
      '.video-js .alabaster-sb-color-btn:hover, .alabaster-sb-color-btn:hover {',
      '  border-color: #ffffff !important;',
      '}',
      '.alabaster-sb-color-input {',
      '  position: absolute !important;',
      '  width: 1px !important;',
      '  height: 1px !important;',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-sb-cat-name {',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '  color: #f1f1f1 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.video-js .alabaster-sb-select, .alabaster-sb-select {',
      '  height: 28px !important;',
      '  min-width: 112px !important;',
      '  max-width: 126px !important;',
      '  padding: 0 8px !important;',
      '  margin: 0 !important;',
      '  border-radius: 7px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.2) !important;',
      '  background: #141210 !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  outline: none !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-sb-select option {',
      '  background: #1c1917 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-sb-panel-block {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 8px !important;',
      '  padding: 10px 18px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-sb-field-label {',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.video-js .alabaster-sb-input, .alabaster-sb-input {',
      '  width: 100% !important;',
      '  height: 32px !important;',
      '  padding: 0 10px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.2) !important;',
      '  background: #0f0f0f !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '}',
      '.video-js .alabaster-sb-input:focus, .alabaster-sb-input:focus {',
      '  border-color: #ffffff !important;',
      '}',
      '.alabaster-sb-btn-row {',
      '  display: flex !important;',
      '  gap: 8px !important;',
      '  width: 100% !important;',
      '}',
      '.video-js .alabaster-sb-btn, .alabaster-sb-btn {',
      '  flex: 1 1 0 !important;',
      '  height: 32px !important;',
      '  min-height: 32px !important;',
      '  padding: 0 12px !important;',
      '  border-radius: 16px !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  box-shadow: none !important;',
      '  background-image: none !important;',
      '}',
      '.video-js .alabaster-sb-btn-dark, .alabaster-sb-btn-dark {',
      '  background: #0f0f0f !important;',
      '  color: #ffffff !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '}',
      '.video-js .alabaster-sb-btn-dark:hover, .alabaster-sb-btn-dark:hover {',
      '  background: #272727 !important;',
      '}',
      '.video-js .alabaster-sb-btn-light, .alabaster-sb-btn-light {',
      '  background: #ffffff !important;',
      '  color: #0f0f0f !important;',
      '  border: 1px solid #ffffff !important;',
      '}',
      '.video-js .alabaster-sb-btn-light:hover, .alabaster-sb-btn-light:hover {',
      '  background: #d9d9d9 !important;',
      '}',
      '.alabaster-sb-status-line {',
      '  padding: 8px 18px 10px 18px !important;',
      '  font-size: 12px !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.35 !important;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;',
      '  margin-top: 4px !important;',
      '}',
      '.alabaster-sb-seg-list {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  width: 100% !important;',
      '}',
      '.alabaster-sb-seg-row {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '  padding: 8px 16px !important;',
      '  min-height: 36px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  cursor: pointer !important;',
      '}',
      '.alabaster-sb-seg-row:hover {',
      '  background: rgba(255, 255, 255, 0.06) !important;',
      '}',
      '.alabaster-sb-seg-row.is-static {',
      '  cursor: default !important;',
      '}',
      '.alabaster-sb-seg-row.is-static:hover {',
      '  background: transparent !important;',
      '}',
      '.alabaster-sb-seg-time {',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  color: #aaaaaa !important;',
      '  font-variant-numeric: tabular-nums !important;',
      '  white-space: nowrap !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-sb-empty-note {',
      '  padding: 14px 18px !important;',
      '  font-size: 12.5px !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.35 !important;',
      '}',
      '.alabaster-sb-repeat-block-note {',
      '  display: none !important;',
      '  padding: 8px 10px !important;',
      '  border-radius: 8px !important;',
      '  background: rgba(255, 255, 255, 0.07) !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.14) !important;',
      '  color: #dcdcdc !important;',
      '  font-size: 12px !important;',
      '  line-height: 1.35 !important;',
      '}',
      '.alabaster-sb-repeat-block-note.is-visible {',
      '  display: block !important;',
      '}',
      '@media (max-width: 560px) {',
      '  .video-js .alabaster-sb-hud, .alabaster-sb-hud {',
      '    left: 10px !important;',
      '    bottom: 62px !important;',
      '    max-width: calc(100% - 20px) !important;',
      '  }',
      '  .video-js .alabaster-sb-full-label, .alabaster-sb-full-label {',
      '    top: 10px !important;',
      '    left: 10px !important;',
      '    max-width: calc(100% - 20px) !important;',
      '  }',
      '  .video-js .alabaster-sb-notice, .alabaster-sb-notice {',
      '    padding: 5px 7px 5px 10px !important;',
      '    font-size: 12px !important;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function findPlayerForRoot(rootEl) {
    if (!rootEl) return null;
    if (rootEl.player) return rootEl.player;
    if (window.videojs) {
      if (typeof window.videojs.getPlayer === 'function') {
        var p = window.videojs.getPlayer(rootEl) || (rootEl.id ? window.videojs.getPlayer(rootEl.id) : null);
        if (p) return p;
      }
      if (typeof window.videojs.getPlayers === 'function') {
        var players = window.videojs.getPlayers();
        if (players) {
          var keys = Object.keys(players);
          for (var i = 0; i < keys.length; i++) {
            var candidate = players[keys[i]];
            if (candidate && typeof candidate.el === 'function' && candidate.el() === rootEl) {
              return candidate;
            }
          }
        }
      }
    }
    return null;
  }

  function attachSponsorBlockToPlayer(rootEl, player) {
    if (isHardcoreDisabled()) return false;
    var fsSettingsPopup = rootEl.querySelector('.alabaster-fs-settings-popup');
    var progressHolder = rootEl.querySelector('.vjs-progress-holder');
    if (!fsSettingsPopup || !progressHolder) return false;
    if (fsSettingsPopup._alabasterSponsorBlockAttached) return true;
    fsSettingsPopup._alabasterSponsorBlockAttached = true;

    injectStyles();

    var config = loadConfig();
    var allSegments = [];
    var currentVideoId = '';
    var fetchAbortCtrl = null;
    var isFetching = false;
    var fetchError = false;
    var hasFetchedOnce = false;
    var cachedByVideo = {};
    var fetchedCategoryMap = {};
    var fetchedMuteSetting = null;

    var segmentState = {};
    var recentSkipGuard = null;
    var autoJumpedPoiVideoId = '';
    var poiPromptShownVideoId = '';
    var poiPromptDismissedVideoId = '';
    var fullLabelShownVideoId = '';
    var fullLabelDismissedVideoId = '';
    var skipCooldownUntil = 0;
    var hasEndedInPlayback = false;
    var skipScheduleTimer = 0;

    var sbMutedByUs = false;
    var userWasMutedBeforeSb = false;
    var lastAutoMuteSegmentId = '';

    var skipNoticeState = null;
    var promptNoticeState = null;
    var fullLabelState = null;

    var boundVideoEl = null;
    var boundAudioEl = null;

    var panels = fsSettingsPopup.querySelectorAll('.alabaster-settings-panel');
    var mainPanel = panels[0] || null;
    var loopPanel = null;
    var repeatPanel = null;
    for (var pIdx = 0; pIdx < panels.length; pIdx++) {
      var sub = panels[pIdx].querySelector('.alabaster-settings-subtitle');
      var subTxt = sub ? (sub.textContent || '').trim() : '';
      if (subTxt === 'Loop') loopPanel = panels[pIdx];
      else if (subTxt === 'Repeat section') repeatPanel = panels[pIdx];
    }

    var repeatMenuRow = null;
    if (loopPanel) {
      var loopItems = loopPanel.querySelectorAll('.alabaster-settings-item');
      for (var lIdx = 0; lIdx < loopItems.length; lIdx++) {
        var lbl = loopItems[lIdx].querySelector('.alabaster-settings-label');
        if (lbl && (lbl.textContent || '').trim() === 'Repeat section') {
          repeatMenuRow = loopItems[lIdx];
          break;
        }
      }
    }

    var repeatApplyBtn = repeatPanel ? repeatPanel.querySelector('.alabaster-repeat-btn-light') : null;
    var repeatOffBtn = repeatPanel ? repeatPanel.querySelector('.alabaster-repeat-actions-row .alabaster-repeat-btn-dark') : null;
    var repeatInputs = repeatPanel ? repeatPanel.querySelectorAll('.alabaster-repeat-input') : [];
    var repeatNowBtns = repeatPanel ? repeatPanel.querySelectorAll('.alabaster-repeat-now-btn') : [];
    var repeatBody = repeatPanel ? repeatPanel.querySelector('.alabaster-repeat-body') : null;

    var repeatBlockNote = null;
    if (repeatBody && !repeatBody.querySelector('.alabaster-sb-repeat-block-note')) {
      repeatBlockNote = document.createElement('div');
      repeatBlockNote.className = 'alabaster-sb-repeat-block-note';
      repeatBlockNote.textContent = 'Repeat section is disabled while SponsorBlock is enabled.';
      repeatBody.insertBefore(repeatBlockNote, repeatBody.firstChild);
    }

    function getVideoEl() {
      return rootEl.querySelector('video') || document.querySelector('video.video-js, video');
    }

    function getSyncedAudioEl(vDur) {
      var aEl = document.querySelector('audio');
      if (!aEl || aEl.readyState < 1) return null;
      var aDur = Number(aEl.duration);
      if (!isFinite(aDur) || aDur <= 0) return null;
      if (vDur > 0 && Math.abs(aDur - vDur) > 5) return null;
      return aEl;
    }

    function getPlaybackDuration() {
      var vEl = getVideoEl();
      var d = Number(typeof player.duration === 'function' ? player.duration() : (vEl ? vEl.duration : 0));
      if (isFinite(d) && d > 0) return d;
      if (vEl && isFinite(vEl.duration) && vEl.duration > 0) return vEl.duration;
      return 0;
    }

    function getPlaybackRate() {
      var vEl = getVideoEl();
      var r = Number(typeof player.playbackRate === 'function' ? player.playbackRate() : (vEl ? vEl.playbackRate : 1));
      return (isFinite(r) && r > 0) ? r : 1;
    }

    function getPlaybackTime() {
      var vEl = getVideoEl();
      var vCur = Number(typeof player.currentTime === 'function' ? player.currentTime() : (vEl ? vEl.currentTime : 0));
      vCur = (isFinite(vCur) && vCur >= 0) ? vCur : 0;
      if (document.hidden) {
        var dur = getPlaybackDuration();
        var aEl = getSyncedAudioEl(dur);
        if (aEl && !aEl.paused && isFinite(aEl.currentTime) && aEl.currentTime > vCur + 0.4) {
          return aEl.currentTime;
        }
      }
      return vCur;
    }

    function isPlaybackPaused() {
      var vEl = getVideoEl();
      var vPaused = Boolean((typeof player.paused === 'function' && player.paused()) || (vEl && vEl.paused));
      if (!vPaused) return false;
      if (document.hidden) {
        var dur = getPlaybackDuration();
        var aEl = getSyncedAudioEl(dur);
        if (aEl && !aEl.paused) return false;
      }
      return true;
    }

    function isPlayerScrubbingOrSeeking() {
      var vEl = getVideoEl();
      return Boolean(
        rootEl.classList.contains('vjs-scrubbing') ||
        (typeof player.scrubbing === 'function' && player.scrubbing()) ||
        (typeof player.seeking === 'function' && player.seeking()) ||
        (vEl && vEl.seeking)
      );
    }

    function isPlayerOverlayBlocking() {
      return Boolean(
        rootEl.classList.contains('alabaster-play-overlay-active') ||
        rootEl.classList.contains('alabaster-endscreen-active')
      );
    }

    function isPlayerMuted() {
      var vEl = getVideoEl();
      if (typeof player.muted === 'function') return Boolean(player.muted());
      return Boolean(vEl && vEl.muted);
    }

    function seekPlayerTo(sec) {
      var dur = getPlaybackDuration();
      var target = Math.max(0, Number(sec) || 0);
      if (dur > 0 && target >= dur - 0.08) {
        target = Math.max(0, dur - 0.04);
      }
      if (typeof player.currentTime === 'function') {
        player.currentTime(target);
      } else {
        var vEl = getVideoEl();
        if (vEl) vEl.currentTime = target;
      }
      var aEl = getSyncedAudioEl(dur);
      if (aEl && Math.abs((Number(aEl.currentTime) || 0) - target) > 0.35) {
        try {
          aEl.currentTime = target;
        } catch (_) {}
      }
    }

    function setSuppressedMute(muted) {
      if (window.Alabaster) {
        window.Alabaster._suppressVolumePersistUntil = Date.now() + 450;
      }
      if (typeof player.muted === 'function') {
        player.muted(Boolean(muted));
      } else {
        var vEl = getVideoEl();
        if (vEl) vEl.muted = Boolean(muted);
      }
    }

    function releaseSbMuteIfNeeded() {
      if (!sbMutedByUs) return;
      sbMutedByUs = false;
      lastAutoMuteSegmentId = '';
      if (!userWasMutedBeforeSb) {
        setSuppressedMute(false);
      }
    }

    function getSegState(uuid) {
      if (!segmentState[uuid]) {
        segmentState[uuid] = {
          unskipped: false,
          skippedOnce: false,
          dismissedManual: false
        };
      }
      return segmentState[uuid];
    }

    function getTailPad(seg) {
      return (seg.end - seg.start) < 0.5 ? 0.05 : 0.2;
    }

    function cancelSkipSchedule() {
      if (skipScheduleTimer) {
        clearTimeout(skipScheduleTimer);
        skipScheduleTimer = 0;
      }
    }

    function blockHudBubble(el) {
      ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach(function(ev) {
        el.addEventListener(ev, function(e) {
          e.stopPropagation();
        }, false);
      });
    }

    var seekOverlay = progressHolder.querySelector('.alabaster-sb-seek-overlay');
    if (!seekOverlay) {
      seekOverlay = document.createElement('div');
      seekOverlay.className = 'alabaster-sb-seek-overlay';
      progressHolder.appendChild(seekOverlay);
    }

    var segmentsLayer = seekOverlay.querySelector('.alabaster-sb-segments-layer');
    if (!segmentsLayer) {
      segmentsLayer = document.createElement('div');
      segmentsLayer.className = 'alabaster-sb-segments-layer';
      seekOverlay.appendChild(segmentsLayer);
    }

    var seekDot = seekOverlay.querySelector('.alabaster-sb-seek-dot');
    if (!seekDot) {
      seekDot = document.createElement('div');
      seekDot.className = 'alabaster-sb-seek-dot';
      seekOverlay.appendChild(seekDot);
    }

    var hoverPill = progressHolder.querySelector('.alabaster-sb-hover-pill');
    if (!hoverPill) {
      hoverPill = document.createElement('div');
      hoverPill.className = 'alabaster-sb-hover-pill';
      progressHolder.appendChild(hoverPill);
    }

    var fullLabelEl = rootEl.querySelector('.alabaster-sb-full-label');
    if (!fullLabelEl) {
      fullLabelEl = document.createElement('div');
      fullLabelEl.className = 'alabaster-sb-full-label';
      rootEl.appendChild(fullLabelEl);
    }
    blockHudBubble(fullLabelEl);

    var hudContainer = rootEl.querySelector('.alabaster-sb-hud');
    if (!hudContainer) {
      hudContainer = document.createElement('div');
      hudContainer.className = 'alabaster-sb-hud';
      rootEl.appendChild(hudContainer);
    }
    blockHudBubble(hudContainer);

    var skipNoticeEl = document.createElement('div');
    skipNoticeEl.className = 'alabaster-sb-notice';

    var promptNoticeEl = document.createElement('div');
    promptNoticeEl.className = 'alabaster-sb-notice';

    hudContainer.appendChild(promptNoticeEl);
    hudContainer.appendChild(skipNoticeEl);

    fullLabelEl.addEventListener('mouseenter', function() {
      if (fullLabelState && fullLabelState.countdown) fullLabelState.countdown.pause();
    }, false);
    fullLabelEl.addEventListener('mouseleave', function() {
      if (fullLabelState && fullLabelState.countdown) fullLabelState.countdown.resume();
    }, false);

    skipNoticeEl.addEventListener('mouseenter', function() {
      if (skipNoticeState && skipNoticeState.countdown) skipNoticeState.countdown.pause();
    }, false);
    skipNoticeEl.addEventListener('mouseleave', function() {
      if (skipNoticeState && skipNoticeState.countdown) skipNoticeState.countdown.resume();
    }, false);

    promptNoticeEl.addEventListener('mouseenter', function() {
      if (promptNoticeState && promptNoticeState.countdown) promptNoticeState.countdown.pause();
    }, false);
    promptNoticeEl.addEventListener('mouseleave', function() {
      if (promptNoticeState && promptNoticeState.countdown) promptNoticeState.countdown.resume();
    }, false);

    function getCategoryCfg(catId) {
      return config.categories[catId] || {
        mode: CATEGORY_MAP[catId] ? CATEGORY_MAP[catId].defaultMode : 'off',
        color: CATEGORY_MAP[catId] ? CATEGORY_MAP[catId].color : '#00d400'
      };
    }

    function getCategoryMeta(catId) {
      return CATEGORY_MAP[catId] || { id: catId, name: catId, color: '#00d400', kind: 'segment' };
    }

    function getActiveQueryCategories() {
      var cats = [];
      for (var i = 0; i < CATEGORIES.length; i++) {
        if (getCategoryCfg(CATEGORIES[i].id).mode !== 'off') {
          cats.push(CATEGORIES[i].id);
        }
      }
      return cats;
    }

    function isCategoryActive(seg) {
      if (!config.enabled || !seg) return false;
      var cCfg = getCategoryCfg(seg.category);
      if (!cCfg || cCfg.mode === 'off') return false;
      if (seg.actionType === 'full') {
        if (seg.category === 'exclusive_access') return cCfg.mode === 'badge';
        return seg.category === 'sponsor' || seg.category === 'selfpromo';
      }
      if (seg.actionType === 'poi') {
        return getCategoryMeta(seg.category).kind === 'poi';
      }
      if (seg.actionType === 'mute' && !config.muteSegments) {
        return false;
      }
      var len = Math.max(0, seg.end - seg.start);
      return len >= (Number(config.minDuration) || 0);
    }

    function getEffectiveMode(seg) {
      var cCfg = getCategoryCfg(seg.category);
      if (!cCfg || cCfg.mode === 'off') return 'off';
      if (seg.actionType === 'full') {
        if (seg.category === 'exclusive_access') return cCfg.mode === 'badge' ? 'badge' : 'off';
        if (seg.category === 'sponsor' || seg.category === 'selfpromo') return 'badge';
        return 'off';
      }
      if (seg.actionType === 'poi') {
        return getCategoryMeta(seg.category).kind === 'poi' ? cCfg.mode : 'off';
      }
      if (seg.actionType === 'mute') {
        if (!config.muteSegments) return 'off';
        if (cCfg.mode === 'skip' || cCfg.mode === 'skip_once' || cCfg.mode === 'mute') return 'mute';
        return cCfg.mode;
      }
      return cCfg.mode;
    }

    function getActiveOrderedSegments() {
      var out = [];
      for (var i = 0; i < allSegments.length; i++) {
        if (isCategoryActive(allSegments[i])) {
          out.push(allSegments[i]);
        }
      }
      return out;
    }

    function getFullLabelText(seg) {
      if (seg.category === 'exclusive_access') return 'Exclusive Access';
      return 'Full video: ' + getCategoryMeta(seg.category).name;
    }

    function hideFullLabel() {
      if (fullLabelState && fullLabelState.countdown) {
        fullLabelState.countdown.stop();
      }
      fullLabelState = null;
      fullLabelEl.classList.remove('is-visible');
      fullLabelEl.innerHTML = '';
    }

    function showFullLabel(seg) {
      if (!config.enabled || !config.showSkipNotice || !seg) return;
      hideFullLabel();

      var color = getCategoryCfg(seg.category).color;
      fullLabelEl.innerHTML = '';

      var dot = document.createElement('span');
      dot.className = 'alabaster-sb-dot';
      dot.style.background = color;

      var txt = document.createElement('span');
      txt.className = 'alabaster-sb-notice-text';
      txt.textContent = getFullLabelText(seg);

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'alabaster-sb-close-btn';
      closeBtn.setAttribute('aria-label', 'Dismiss');
      closeBtn.innerHTML = createCloseIconSvg();
      closeBtn.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        if (currentVideoId) fullLabelDismissedVideoId = currentVideoId;
        hideFullLabel();
      });

      fullLabelEl.appendChild(dot);
      fullLabelEl.appendChild(txt);
      fullLabelEl.appendChild(closeBtn);
      fullLabelEl.classList.add('is-visible');

      fullLabelState = {
        seg: seg,
        countdown: createCountdown(6, null, function() {
          hideFullLabel();
        })
      };
    }

    function hideSkipNotice() {
      if (skipNoticeState && skipNoticeState.countdown) {
        skipNoticeState.countdown.stop();
      }
      skipNoticeState = null;
      skipNoticeEl.classList.remove('is-visible');
      skipNoticeEl.innerHTML = '';
    }

    function hidePromptNotice() {
      if (promptNoticeState && promptNoticeState.countdown) {
        promptNoticeState.countdown.stop();
      }
      promptNoticeState = null;
      promptNoticeEl.classList.remove('is-visible');
      promptNoticeEl.innerHTML = '';
    }

    function renderNoticeBox(containerEl, opts) {
      containerEl.innerHTML = '';

      var dot = document.createElement('span');
      dot.className = 'alabaster-sb-dot';
      dot.style.background = opts.color;

      var textEl = document.createElement('span');
      textEl.className = 'alabaster-sb-notice-text';
      textEl.textContent = opts.text;

      containerEl.appendChild(dot);
      containerEl.appendChild(textEl);

      if (opts.subText) {
        var subEl = document.createElement('span');
        subEl.className = 'alabaster-sb-notice-meta';
        subEl.textContent = opts.subText;
        containerEl.appendChild(subEl);
      }

      if (opts.actionLabel && typeof opts.onAction === 'function') {
        var actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'alabaster-sb-action-btn';
        actionBtn.textContent = opts.actionLabel;
        actionBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          opts.onAction();
        });
        containerEl.appendChild(actionBtn);
      }

      var timerEl = null;
      if (opts.showTimer) {
        timerEl = document.createElement('span');
        timerEl.className = 'alabaster-sb-notice-meta';
        containerEl.appendChild(timerEl);
      }

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'alabaster-sb-close-btn';
      closeBtn.setAttribute('aria-label', 'Dismiss');
      closeBtn.innerHTML = createCloseIconSvg();
      closeBtn.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        if (typeof opts.onClose === 'function') opts.onClose();
      });
      containerEl.appendChild(closeBtn);

      containerEl.classList.add('is-visible');
      return timerEl;
    }

    function isUuidInSkipNotice(uuid) {
      if (!skipNoticeState || !skipNoticeState.uuids) return false;
      return skipNoticeState.uuids.indexOf(uuid) !== -1;
    }

    function showSkippedNotice(primarySeg, fromTime, chain) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var meta = getCategoryMeta(primarySeg.category);
      var color = getCategoryCfg(primarySeg.category).color;
      var uuids = chain && chain.uuids && chain.uuids.length ? chain.uuids.slice() : [primarySeg.UUID];
      var rangeStart = chain ? chain.start : primarySeg.start;
      var rangeEnd = chain ? chain.end : primarySeg.end;
      var extraCount = uuids.length > 1 ? (' (+' + (uuids.length - 1) + ')') : '';

      var timerEl = renderNoticeBox(skipNoticeEl, {
        color: color,
        text: 'Skipped ' + meta.name + extraCount,
        actionLabel: 'Unskip',
        showTimer: true,
        onAction: function() {
          for (var i = 0; i < uuids.length; i++) {
            getSegState(uuids[i]).unskipped = true;
          }
          recentSkipGuard = null;
          skipCooldownUntil = Date.now() + 450;
          seekPlayerTo(fromTime);
          showReskipNotice(primarySeg, fromTime, uuids, rangeStart, rangeEnd);
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'skipped',
        uuids: uuids,
        rangeStart: rangeStart,
        rangeEnd: rangeEnd,
        countdown: createCountdown(config.noticeDuration, function(secLeft) {
          if (timerEl) timerEl.textContent = secLeft + 's';
        }, function() {
          hideSkipNotice();
        })
      };
    }

    function showReskipNotice(primarySeg, fromTime, uuids, rangeStart, rangeEnd) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var meta = getCategoryMeta(primarySeg.category);
      var color = getCategoryCfg(primarySeg.category).color;

      renderNoticeBox(skipNoticeEl, {
        color: color,
        text: meta.name,
        actionLabel: 'Reskip',
        showTimer: false,
        onAction: function() {
          for (var i = 0; i < uuids.length; i++) {
            getSegState(uuids[i]).unskipped = false;
          }
          var curT = getPlaybackTime();
          var rewindT = curT >= rangeStart && curT < rangeEnd ? curT : fromTime;
          recentSkipGuard = {
            uuids: uuids.slice(),
            target: rangeEnd,
            start: rangeStart,
            end: rangeEnd,
            expiresAt: Date.now() + 4500
          };
          skipCooldownUntil = Date.now() + 450;
          seekPlayerTo(rangeEnd);
          showSkippedNotice(primarySeg, rewindT, {
            uuids: uuids,
            start: rangeStart,
            end: rangeEnd
          });
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'reskip',
        uuids: uuids.slice(),
        rangeStart: rangeStart,
        rangeEnd: rangeEnd,
        countdown: null
      };
    }

    function showMutedNotice(seg) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var meta = getCategoryMeta(seg.category);
      var color = getCategoryCfg(seg.category).color;

      var timerEl = renderNoticeBox(skipNoticeEl, {
        color: color,
        text: 'Muted ' + meta.name,
        actionLabel: 'Unmute',
        showTimer: true,
        onAction: function() {
          getSegState(seg.UUID).unskipped = true;
          releaseSbMuteIfNeeded();
          showUnmutedNotice(seg);
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'muted',
        uuids: [seg.UUID],
        rangeStart: seg.start,
        rangeEnd: seg.end,
        countdown: createCountdown(config.noticeDuration, function(secLeft) {
          if (timerEl) timerEl.textContent = secLeft + 's';
        }, function() {
          hideSkipNotice();
        })
      };
    }

    function showUnmutedNotice(seg) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var meta = getCategoryMeta(seg.category);
      var color = getCategoryCfg(seg.category).color;

      renderNoticeBox(skipNoticeEl, {
        color: color,
        text: meta.name,
        actionLabel: 'Mute',
        showTimer: false,
        onAction: function() {
          getSegState(seg.UUID).unskipped = false;
          if (!sbMutedByUs) {
            userWasMutedBeforeSb = isPlayerMuted();
            sbMutedByUs = true;
          }
          lastAutoMuteSegmentId = seg.UUID;
          if (!userWasMutedBeforeSb) {
            setSuppressedMute(true);
          }
          showMutedNotice(seg);
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'unmuted',
        uuids: [seg.UUID],
        rangeStart: seg.start,
        rangeEnd: seg.end,
        countdown: null
      };
    }

    function showPoiSkippedNotice(poiSeg, fromTime) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var color = getCategoryCfg(poiSeg.category).color;

      var timerEl = renderNoticeBox(skipNoticeEl, {
        color: color,
        text: 'Skipped to highlight',
        actionLabel: 'Unskip',
        showTimer: true,
        onAction: function() {
          skipCooldownUntil = Date.now() + 450;
          seekPlayerTo(fromTime);
          showPoiReskipNotice(poiSeg, fromTime);
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'poi_skipped',
        uuids: [poiSeg.UUID],
        rangeStart: poiSeg.start,
        rangeEnd: Math.max(poiSeg.start, poiSeg.end),
        countdown: createCountdown(config.noticeDuration, function(secLeft) {
          if (timerEl) timerEl.textContent = secLeft + 's';
        }, function() {
          hideSkipNotice();
        })
      };
    }

    function showPoiReskipNotice(poiSeg, fromTime) {
      if (!config.enabled || !config.showSkipNotice) return;
      hideSkipNotice();

      var color = getCategoryCfg(poiSeg.category).color;

      var timerEl = renderNoticeBox(skipNoticeEl, {
        color: color,
        text: 'Highlight',
        subText: formatClock(poiSeg.start),
        actionLabel: 'Reskip',
        showTimer: true,
        onAction: function() {
          var backT = getPlaybackTime();
          skipCooldownUntil = Date.now() + 450;
          seekPlayerTo(poiSeg.start);
          showPoiSkippedNotice(poiSeg, backT < poiSeg.start ? backT : fromTime);
          scheduleNextSkip();
        },
        onClose: function() {
          hideSkipNotice();
        }
      });

      skipNoticeState = {
        kind: 'poi_reskip',
        uuids: [poiSeg.UUID],
        rangeStart: poiSeg.start,
        rangeEnd: Math.max(poiSeg.start, poiSeg.end),
        countdown: createCountdown(config.noticeDuration, function(secLeft) {
          if (timerEl) timerEl.textContent = secLeft + 's';
        }, function() {
          hideSkipNotice();
        })
      };
    }

    function showManualSkipPrompt(seg) {
      if (!config.enabled || !config.showManualSkip || !seg) {
        hidePromptNotice();
        return;
      }
      if (promptNoticeState && promptNoticeState.kind === 'manual' && promptNoticeState.seg && promptNoticeState.seg.UUID === seg.UUID) {
        return;
      }
      hidePromptNotice();

      var meta = getCategoryMeta(seg.category);
      var color = getCategoryCfg(seg.category).color;

      renderNoticeBox(promptNoticeEl, {
        color: color,
        text: meta.name,
        actionLabel: 'Skip',
        showTimer: false,
        onAction: function() {
          var fromT = getPlaybackTime();
          recentSkipGuard = {
            uuids: [seg.UUID],
            target: seg.end,
            start: seg.start,
            end: seg.end,
            expiresAt: Date.now() + 4500
          };
          skipCooldownUntil = Date.now() + 450;
          hidePromptNotice();
          seekPlayerTo(seg.end);
          showSkippedNotice(seg, fromT, {
            uuids: [seg.UUID],
            start: seg.start,
            end: seg.end
          });
          scheduleNextSkip();
        },
        onClose: function() {
          getSegState(seg.UUID).dismissedManual = true;
          hidePromptNotice();
        }
      });

      promptNoticeState = {
        kind: 'manual',
        seg: seg,
        countdown: null
      };
    }

    function showPoiPrompt(poiSeg) {
      if (!config.enabled || !config.showManualSkip || !poiSeg) return;
      hidePromptNotice();

      var color = getCategoryCfg(poiSeg.category).color;

      var timerEl = renderNoticeBox(promptNoticeEl, {
        color: color,
        text: 'Highlight',
        subText: formatClock(poiSeg.start),
        actionLabel: 'Skip to highlight',
        showTimer: true,
        onAction: function() {
          var fromT = getPlaybackTime();
          if (currentVideoId) poiPromptDismissedVideoId = currentVideoId;
          skipCooldownUntil = Date.now() + 450;
          hidePromptNotice();
          seekPlayerTo(poiSeg.start);
          showPoiSkippedNotice(poiSeg, fromT);
          scheduleNextSkip();
        },
        onClose: function() {
          if (currentVideoId) poiPromptDismissedVideoId = currentVideoId;
          hidePromptNotice();
        }
      });

      promptNoticeState = {
        kind: 'poi_prompt',
        seg: poiSeg,
        countdown: createCountdown(8, function(secLeft) {
          if (timerEl) timerEl.textContent = secLeft + 's';
        }, function() {
          hidePromptNotice();
        })
      };
    }

    function resetPlaythroughSkipState(isNewVideo) {
      segmentState = {};
      recentSkipGuard = null;
      autoJumpedPoiVideoId = '';
      skipCooldownUntil = 0;
      hideSkipNotice();
      hidePromptNotice();
      if (isNewVideo) {
        poiPromptShownVideoId = '';
        poiPromptDismissedVideoId = '';
        fullLabelShownVideoId = '';
        fullLabelDismissedVideoId = '';
        hideFullLabel();
      }
    }

    function updateSeekbarDot() {
      if (!seekOverlay.classList.contains('is-visible')) return;
      var dur = getPlaybackDuration();
      if (!dur || dur <= 0) return;
      var isEnded = Boolean(
        (typeof player.ended === 'function' && player.ended()) ||
        rootEl.classList.contains('vjs-ended')
      );
      var cur = isEnded ? dur : getPlaybackTime();
      var curPct = Math.max(0, Math.min(100, (cur / dur) * 100));
      seekDot.style.left = curPct + '%';
    }

    function renderSeekbarSegments() {
      var dur = getPlaybackDuration();
      if (!config.enabled || !config.showSeekbarColors || !dur || dur <= 0) {
        seekOverlay.classList.remove('is-visible');
        segmentsLayer.innerHTML = '';
        hoverPill.classList.remove('is-visible');
        return;
      }

      var segs = getActiveOrderedSegments();
      var regularSegs = [];
      var poiSegs = [];

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'full') continue;
        if (seg.actionType === 'poi') poiSegs.push(seg);
        else regularSegs.push(seg);
      }

      regularSegs.sort(function(a, b) {
        return (b.end - b.start) - (a.end - a.start);
      });

      var htmlParts = [];
      var count = 0;

      for (var r = 0; r < regularSegs.length; r++) {
        var rSeg = regularSegs[r];
        var rColor = getCategoryCfg(rSeg.category).color;
        var sPct = Math.max(0, Math.min(100, (rSeg.start / dur) * 100));
        var ePct = Math.max(sPct, Math.min(100, (rSeg.end / dur) * 100));
        var wPct = Math.max(0.35, ePct - sPct);
        if (sPct + wPct > 100) wPct = Math.max(0.2, 100 - sPct);
        htmlParts.push('<div class="alabaster-sb-seek-seg" style="left:' + sPct + '%;width:' + wPct + '%;background:' + rColor + ';"></div>');
        count++;
      }

      for (var p = 0; p < poiSegs.length; p++) {
        var pSeg = poiSegs[p];
        var pColor = getCategoryCfg(pSeg.category).color;
        if (pSeg.end > pSeg.start + 0.1) {
          var hsPct = Math.max(0, Math.min(100, (pSeg.start / dur) * 100));
          var hePct = Math.max(hsPct, Math.min(100, (pSeg.end / dur) * 100));
          var hwPct = Math.max(0.45, hePct - hsPct);
          htmlParts.push('<div class="alabaster-sb-seek-poi-span" style="left:' + hsPct + '%;width:' + hwPct + '%;background:' + pColor + ';"></div>');
        } else {
          var poiPct = Math.max(0, Math.min(100, (pSeg.start / dur) * 100));
          htmlParts.push('<div class="alabaster-sb-seek-poi" style="left:' + poiPct + '%;background:' + pColor + ';"></div>');
        }
        count++;
      }

      if (count === 0) {
        seekOverlay.classList.remove('is-visible');
        segmentsLayer.innerHTML = '';
        return;
      }

      segmentsLayer.innerHTML = htmlParts.join('');
      seekOverlay.classList.add('is-visible');
      updateSeekbarDot();
    }

    function updateHoverTooltip(clientX) {
      var dur = getPlaybackDuration();
      if (!config.enabled || !config.showSeekbarColors || !dur || dur <= 0) {
        hoverPill.classList.remove('is-visible');
        return;
      }
      var rect = progressHolder.getBoundingClientRect();
      if (!rect.width) return;
      var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      var hoverTime = ratio * dur;
      var segs = getActiveOrderedSegments();
      var hit = null;
      var hitSpan = Infinity;
      var poiTol = Math.max(0.6, dur * 0.008);

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'full') continue;
        if (seg.actionType === 'poi') {
          if (hoverTime >= seg.start - poiTol && hoverTime <= Math.max(seg.start, seg.end) + poiTol) {
            hit = seg;
            hitSpan = -1;
            break;
          }
        } else if (hoverTime >= seg.start && hoverTime <= seg.end) {
          var span = seg.end - seg.start;
          if (span < hitSpan) {
            hit = seg;
            hitSpan = span;
          }
        }
      }

      if (!hit) {
        hoverPill.classList.remove('is-visible');
        return;
      }

      var meta = getCategoryMeta(hit.category);
      var color = getCategoryCfg(hit.category).color;
      hoverPill.innerHTML = '';
      var dot = document.createElement('span');
      dot.className = 'alabaster-sb-dot';
      dot.style.background = color;
      var txt = document.createElement('span');
      if (hit.actionType === 'poi') {
        txt.textContent = meta.name + ' (' + formatClock(hit.start) + ')';
      } else {
        txt.textContent = meta.name + (hit.actionType === 'mute' ? ' (Mute)' : '') + ' (' + formatClock(hit.start) + ' - ' + formatClock(hit.end) + ')';
      }
      hoverPill.appendChild(dot);
      hoverPill.appendChild(txt);
      hoverPill.style.left = Math.max(8, Math.min(92, ratio * 100)) + '%';
      hoverPill.classList.add('is-visible');
    }

    progressHolder.addEventListener('mousemove', function(evt) {
      updateHoverTooltip(evt.clientX);
    }, false);
    progressHolder.addEventListener('mouseleave', function() {
      hoverPill.classList.remove('is-visible');
    }, false);

    function isInsideRecentSkipGuard(seg, cur, now) {
      if (!recentSkipGuard) return false;
      if (now > recentSkipGuard.expiresAt) return false;
      if (recentSkipGuard.uuids.indexOf(seg.UUID) === -1) return false;
      return cur >= recentSkipGuard.target - 1.5;
    }

    function findChainedSkipEnd(firstSeg, segs, now) {
      var targetStart = firstSeg.start;
      var targetEnd = firstSeg.end;
      var uuids = [firstSeg.UUID];
      var changed = true;
      while (changed) {
        changed = false;
        for (var i = 0; i < segs.length; i++) {
          var cand = segs[i];
          if (cand.actionType !== 'skip') continue;
          var mode = getEffectiveMode(cand);
          if (mode !== 'skip' && mode !== 'skip_once') continue;
          var st = getSegState(cand.UUID);
          if (st.unskipped || st.skippedOnce) continue;
          if (isInsideRecentSkipGuard(cand, targetEnd, now)) continue;
          var tailPad = getTailPad(cand);
          if (targetEnd >= cand.start - 0.15 && targetEnd < cand.end - tailPad) {
            targetEnd = cand.end;
            if (cand.start < targetStart) targetStart = cand.start;
            if (uuids.indexOf(cand.UUID) === -1) uuids.push(cand.UUID);
            changed = true;
          }
        }
      }
      return { start: targetStart, end: targetEnd, uuids: uuids };
    }

    function maybeTriggerStartOverlays(segs, cur) {
      if (!config.enabled || !currentVideoId || isPlayerOverlayBlocking()) return;

      if (config.showSkipNotice && fullLabelShownVideoId !== currentVideoId && fullLabelDismissedVideoId !== currentVideoId) {
        var fullSeg = null;
        for (var i = 0; i < segs.length; i++) {
          if (segs[i].actionType === 'full' && getEffectiveMode(segs[i]) === 'badge') {
            if (!fullSeg || segs[i].category === 'exclusive_access') {
              fullSeg = segs[i];
            }
          }
        }
        if (fullSeg) {
          fullLabelShownVideoId = currentVideoId;
          showFullLabel(fullSeg);
        }
      }

      if (config.showManualSkip && poiPromptShownVideoId !== currentVideoId && poiPromptDismissedVideoId !== currentVideoId) {
        for (var p = 0; p < segs.length; p++) {
          var pSeg = segs[p];
          if (pSeg.actionType === 'poi' && getEffectiveMode(pSeg) === 'manual') {
            if (pSeg.start > 0.5 && cur < pSeg.start - 1.0) {
              poiPromptShownVideoId = currentVideoId;
              if (!promptNoticeState || promptNoticeState.kind !== 'manual') {
                showPoiPrompt(pSeg);
              }
            }
            break;
          }
        }
      }
    }

    function scheduleNextSkip() {
      cancelSkipSchedule();
      if (!config.enabled || !allSegments.length || isPlaybackPaused()) return;

      var cur = getPlaybackTime();
      var rate = getPlaybackRate();
      var now = Date.now();
      var segs = getActiveOrderedSegments();
      var nextEventTime = Infinity;

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'poi' || seg.actionType === 'full') continue;
        var mode = getEffectiveMode(seg);
        var st = getSegState(seg.UUID);

        if (mode === 'skip' || mode === 'skip_once') {
          if (st.unskipped || st.skippedOnce) continue;
          if (isInsideRecentSkipGuard(seg, cur, now)) continue;
          if (seg.start > cur && seg.start < nextEventTime) {
            nextEventTime = seg.start;
          }
        } else if (mode === 'mute') {
          if (st.unskipped) continue;
          if (seg.start > cur && seg.start < nextEventTime) {
            nextEventTime = seg.start;
          } else if (seg.start <= cur && seg.end > cur && seg.end < nextEventTime) {
            nextEventTime = seg.end;
          }
        }
      }

      if (!isFinite(nextEventTime)) return;
      var deltaMs = Math.max(0, Math.round(((nextEventTime - cur) / rate) * 1000));
      var cappedMs = Math.min(deltaMs, 25000);
      skipScheduleTimer = setTimeout(function() {
        skipScheduleTimer = 0;
        evaluatePlayback(true);
      }, cappedMs);
    }

    function onNativeMediaTick() {
      evaluatePlayback(false);
    }

    function onNativeMediaRateOrSeek() {
      evaluatePlayback(false);
      scheduleNextSkip();
    }

    function unbindMediaElListeners() {
      if (boundVideoEl) {
        boundVideoEl.removeEventListener('timeupdate', onNativeMediaTick);
        boundVideoEl.removeEventListener('play', onNativeMediaRateOrSeek);
        boundVideoEl.removeEventListener('playing', onNativeMediaRateOrSeek);
        boundVideoEl.removeEventListener('ratechange', onNativeMediaRateOrSeek);
        boundVideoEl.removeEventListener('seeked', onNativeMediaRateOrSeek);
        boundVideoEl = null;
      }
      if (boundAudioEl) {
        boundAudioEl.removeEventListener('timeupdate', onNativeMediaTick);
        boundAudioEl.removeEventListener('play', onNativeMediaRateOrSeek);
        boundAudioEl.removeEventListener('playing', onNativeMediaRateOrSeek);
        boundAudioEl.removeEventListener('ratechange', onNativeMediaRateOrSeek);
        boundAudioEl.removeEventListener('seeked', onNativeMediaRateOrSeek);
        boundAudioEl = null;
      }
    }

    function ensureMediaListeners() {
      var vEl = getVideoEl();
      if (vEl && vEl !== boundVideoEl) {
        if (boundVideoEl) {
          boundVideoEl.removeEventListener('timeupdate', onNativeMediaTick);
          boundVideoEl.removeEventListener('play', onNativeMediaRateOrSeek);
          boundVideoEl.removeEventListener('playing', onNativeMediaRateOrSeek);
          boundVideoEl.removeEventListener('ratechange', onNativeMediaRateOrSeek);
          boundVideoEl.removeEventListener('seeked', onNativeMediaRateOrSeek);
        }
        boundVideoEl = vEl;
        boundVideoEl.addEventListener('timeupdate', onNativeMediaTick, false);
        boundVideoEl.addEventListener('play', onNativeMediaRateOrSeek, false);
        boundVideoEl.addEventListener('playing', onNativeMediaRateOrSeek, false);
        boundVideoEl.addEventListener('ratechange', onNativeMediaRateOrSeek, false);
        boundVideoEl.addEventListener('seeked', onNativeMediaRateOrSeek, false);
      }
      var dur = getPlaybackDuration();
      var aEl = getSyncedAudioEl(dur);
      if (aEl && aEl !== boundAudioEl) {
        if (boundAudioEl) {
          boundAudioEl.removeEventListener('timeupdate', onNativeMediaTick);
          boundAudioEl.removeEventListener('play', onNativeMediaRateOrSeek);
          boundAudioEl.removeEventListener('playing', onNativeMediaRateOrSeek);
          boundAudioEl.removeEventListener('ratechange', onNativeMediaRateOrSeek);
          boundAudioEl.removeEventListener('seeked', onNativeMediaRateOrSeek);
        }
        boundAudioEl = aEl;
        boundAudioEl.addEventListener('timeupdate', onNativeMediaTick, false);
        boundAudioEl.addEventListener('play', onNativeMediaRateOrSeek, false);
        boundAudioEl.addEventListener('playing', onNativeMediaRateOrSeek, false);
        boundAudioEl.addEventListener('ratechange', onNativeMediaRateOrSeek, false);
        boundAudioEl.addEventListener('seeked', onNativeMediaRateOrSeek, false);
      }
    }

    function evaluatePlayback(fromSchedule) {
      updateSeekbarDot();

      if (!config.enabled) {
        cancelSkipSchedule();
        releaseSbMuteIfNeeded();
        hidePromptNotice();
        hideSkipNotice();
        hideFullLabel();
        return;
      }

      if (window.Alabaster && window.Alabaster._repeatSection && window.Alabaster._repeatSection.active) {
        syncRepeatBlockState();
      }

      ensureMediaListeners();

      var now = Date.now();
      var cur = getPlaybackTime();
      var paused = isPlaybackPaused();
      var scrubbingOrSeeking = isPlayerScrubbingOrSeeking();

      if (!scrubbingOrSeeking && hasEndedInPlayback && cur < 2.0) {
        hasEndedInPlayback = false;
        resetPlaythroughSkipState(false);
      }

      if (recentSkipGuard) {
        if (now > recentSkipGuard.expiresAt || cur >= recentSkipGuard.end + 0.1 || cur < recentSkipGuard.start - 0.5) {
          recentSkipGuard = null;
        }
      }

      if (skipNoticeState && (skipNoticeState.kind === 'reskip' || skipNoticeState.kind === 'unmuted')) {
        if (cur < skipNoticeState.rangeStart - 0.5 || cur >= skipNoticeState.rangeEnd - 0.1) {
          hideSkipNotice();
        }
      }

      if (!allSegments.length) {
        cancelSkipSchedule();
        releaseSbMuteIfNeeded();
        hidePromptNotice();
        return;
      }

      var segs = getActiveOrderedSegments();

      for (var d = 0; d < segs.length; d++) {
        var dSeg = segs[d];
        if (dSeg.actionType === 'poi' || dSeg.actionType === 'full') continue;
        var dSt = segmentState[dSeg.UUID];
        if (dSt && dSt.dismissedManual && (cur < dSeg.start - 1.0 || cur > dSeg.end + 1.0)) {
          dSt.dismissedManual = false;
        }
      }

      maybeTriggerStartOverlays(segs, cur);

      if (!paused && !scrubbingOrSeeking && currentVideoId && autoJumpedPoiVideoId !== currentVideoId) {
        for (var p = 0; p < segs.length; p++) {
          var pSeg = segs[p];
          if (pSeg.actionType === 'poi' && getEffectiveMode(pSeg) === 'skip') {
            autoJumpedPoiVideoId = currentVideoId;
            if (cur < pSeg.start - 0.5) {
              var fromPoiTime = cur;
              skipCooldownUntil = now + 450;
              poiPromptDismissedVideoId = currentVideoId;
              hidePromptNotice();
              seekPlayerTo(pSeg.start);
              showPoiSkippedNotice(pSeg, fromPoiTime);
              scheduleNextSkip();
              return;
            }
            break;
          }
        }
      }

      if (promptNoticeState && promptNoticeState.kind === 'poi_prompt' && cur >= promptNoticeState.seg.start - 0.5) {
        hidePromptNotice();
      }

      var leadBuf = fromSchedule ? 0.08 : 0.02;
      var manualSeg = null;
      var muteSeg = null;
      var autoSkipSeg = null;

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'poi' || seg.actionType === 'full') continue;
        var tailPad = getTailPad(seg);
        var inSkipWindow = cur >= seg.start - leadBuf && cur < seg.end - tailPad;
        var inStrictWindow = cur >= seg.start && cur < seg.end - tailPad;
        var mode = getEffectiveMode(seg);
        var st = getSegState(seg.UUID);

        if (mode === 'skip' || mode === 'skip_once') {
          if (inSkipWindow && !st.unskipped && !st.skippedOnce && !isInsideRecentSkipGuard(seg, cur, now)) {
            if (!autoSkipSeg) autoSkipSeg = seg;
          } else if (mode === 'skip_once' && st.skippedOnce && !st.unskipped && inStrictWindow && !manualSeg) {
            manualSeg = seg;
          }
        } else if (mode === 'mute') {
          if (inSkipWindow && !st.unskipped && !muteSeg) {
            muteSeg = seg;
          }
        } else if (mode === 'manual') {
          if (inStrictWindow && !manualSeg) {
            manualSeg = seg;
          }
        }
      }

      if (autoSkipSeg && !paused && !scrubbingOrSeeking && now >= skipCooldownUntil) {
        var chain = findChainedSkipEnd(autoSkipSeg, segs, now);
        for (var u = 0; u < chain.uuids.length; u++) {
          var uid = chain.uuids[u];
          for (var k = 0; k < segs.length; k++) {
            if (segs[k].UUID === uid) {
              if (getEffectiveMode(segs[k]) === 'skip_once') {
                getSegState(uid).skippedOnce = true;
              }
              break;
            }
          }
        }
        var unskipTarget = Math.abs(cur - autoSkipSeg.start) < 1.0 ? autoSkipSeg.start : cur;
        recentSkipGuard = {
          uuids: chain.uuids.slice(),
          target: chain.end,
          start: chain.start,
          end: chain.end,
          expiresAt: now + 4500
        };
        skipCooldownUntil = now + 400;
        releaseSbMuteIfNeeded();
        if (promptNoticeState && promptNoticeState.kind === 'manual') {
          hidePromptNotice();
        }
        seekPlayerTo(chain.end);
        showSkippedNotice(autoSkipSeg, unskipTarget, chain);
        scheduleNextSkip();
        return;
      }

      if (muteSeg && !scrubbingOrSeeking) {
        if (!sbMutedByUs) {
          userWasMutedBeforeSb = isPlayerMuted();
          sbMutedByUs = true;
          lastAutoMuteSegmentId = muteSeg.UUID;
          if (!userWasMutedBeforeSb) {
            setSuppressedMute(true);
          }
          showMutedNotice(muteSeg);
        } else if (lastAutoMuteSegmentId !== muteSeg.UUID) {
          lastAutoMuteSegmentId = muteSeg.UUID;
          if (!userWasMutedBeforeSb) {
            setSuppressedMute(true);
          }
          showMutedNotice(muteSeg);
        }
      } else if (!muteSeg) {
        releaseSbMuteIfNeeded();
      }

      if (manualSeg && config.showManualSkip && !getSegState(manualSeg.UUID).dismissedManual && !isUuidInSkipNotice(manualSeg.UUID)) {
        showManualSkipPrompt(manualSeg);
      } else if (promptNoticeState && promptNoticeState.kind === 'manual') {
        hidePromptNotice();
      }

      scheduleNextSkip();
    }

    function normalizeSegments(rawList) {
      if (!Array.isArray(rawList)) return [];
      var out = [];
      for (var i = 0; i < rawList.length; i++) {
        var item = rawList[i];
        if (!item || !Array.isArray(item.segment) || item.segment.length < 2) continue;
        var s = Number(item.segment[0]);
        var e = Number(item.segment[1]);
        if (isNaN(s) || isNaN(e) || !isFinite(s) || !isFinite(e)) continue;
        out.push({
          UUID: String(item.UUID || (item.category + '_' + s + '_' + e + '_' + i)),
          category: String(item.category || 'sponsor'),
          actionType: String(item.actionType || 'skip'),
          start: Math.max(0, s),
          end: Math.max(0, e),
          votes: Number(item.votes) || 0,
          locked: Number(item.locked) || 0
        });
      }
      out.sort(function(a, b) { return a.start - b.start; });
      return out;
    }

    function buildQueryParams(cats) {
      var actionTypes = ['skip'];
      if (config.muteSegments) actionTypes.push('mute');
      var hasPoi = false;
      var hasFull = false;
      for (var i = 0; i < cats.length; i++) {
        var cid = cats[i];
        var meta = getCategoryMeta(cid);
        if (meta.kind === 'poi') hasPoi = true;
        else if (meta.kind === 'full' || cid === 'sponsor' || cid === 'selfpromo') hasFull = true;
      }
      if (hasFull) actionTypes.push('full');
      if (hasPoi) actionTypes.push('poi');
      return 'categories=' + encodeURIComponent(JSON.stringify(cats)) +
             '&actionTypes=' + encodeURIComponent(JSON.stringify(actionTypes));
    }

    function haveAllActiveCategoriesFetched(activeCats) {
      if (fetchedMuteSetting !== config.muteSegments) return false;
      for (var i = 0; i < activeCats.length; i++) {
        if (!fetchedCategoryMap[activeCats[i]]) return false;
      }
      return true;
    }

    function fetchSegmentsForVideo(videoId, forceRefresh) {
      if (!videoId || config.enabled !== true) return;
      var activeCats = getActiveQueryCategories();
      if (!activeCats.length) {
        allSegments = [];
        isFetching = false;
        fetchError = false;
        cancelSkipSchedule();
        renderSeekbarSegments();
        hideFullLabel();
        hidePromptNotice();
        hideSkipNotice();
        renderSegmentsListUI();
        updateStatusUI();
        return;
      }

      if (!forceRefresh && currentVideoId === videoId && cachedByVideo[videoId] && haveAllActiveCategoriesFetched(activeCats)) {
        allSegments = cachedByVideo[videoId];
        hasFetchedOnce = true;
        fetchError = false;
        isFetching = false;
        renderSeekbarSegments();
        renderSegmentsListUI();
        updateStatusUI();
        evaluatePlayback(false);
        return;
      }

      if (fetchAbortCtrl) {
        try { fetchAbortCtrl.abort(); } catch (_) {}
        fetchAbortCtrl = null;
      }

      if (currentVideoId !== videoId) {
        fetchedCategoryMap = {};
        fetchedMuteSetting = null;
        resetPlaythroughSkipState(true);
      }
      currentVideoId = videoId;
      allSegments = [];
      isFetching = true;
      fetchError = false;
      cancelSkipSchedule();
      renderSeekbarSegments();
      renderSegmentsListUI();
      updateStatusUI();

      var apiBase = sanitizeApiServer(config.apiServer);
      var query = buildQueryParams(activeCats);
      var ctrl = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      fetchAbortCtrl = ctrl;
      var signalOpt = ctrl ? { signal: ctrl.signal } : {};

      var finishSuccess = function(rawList) {
        if (currentVideoId !== videoId || config.enabled !== true) return;
        isFetching = false;
        hasFetchedOnce = true;
        fetchError = false;
        var nextFetched = {};
        for (var c = 0; c < activeCats.length; c++) {
          nextFetched[activeCats[c]] = true;
        }
        fetchedCategoryMap = nextFetched;
        fetchedMuteSetting = config.muteSegments;
        var norm = normalizeSegments(rawList);
        cachedByVideo[videoId] = norm;
        allSegments = norm;
        renderSeekbarSegments();
        renderSegmentsListUI();
        updateStatusUI();
        evaluatePlayback(false);
      };

      var finishFailure = function() {
        if (currentVideoId !== videoId || config.enabled !== true) return;
        isFetching = false;
        hasFetchedOnce = true;
        fetchError = true;
        allSegments = [];
        renderSeekbarSegments();
        renderSegmentsListUI();
        updateStatusUI();
      };

      var fetchDirect = function() {
        var directUrl = apiBase + '/api/skipSegments?videoID=' + encodeURIComponent(videoId) + '&' + query;
        return window.fetch(directUrl, signalOpt).then(function(resp) {
          if (resp.status === 404) return [];
          if (!resp.ok) throw new Error('HTTP_' + resp.status);
          return resp.json();
        });
      };

      sha256Hex(videoId).then(function(hashHex) {
        if (currentVideoId !== videoId || config.enabled !== true) return null;
        if (hashHex && hashHex.length >= 4) {
          var prefix = hashHex.slice(0, 4);
          var prefixUrl = apiBase + '/api/skipSegments/' + prefix + '?' + query;
          return window.fetch(prefixUrl, signalOpt).then(function(resp) {
            if (resp.status === 404) return [];
            if (!resp.ok) throw new Error('HTTP_' + resp.status);
            return resp.json();
          }).then(function(entries) {
            if (!Array.isArray(entries)) return [];
            for (var i = 0; i < entries.length; i++) {
              if (entries[i] && entries[i].videoID === videoId && Array.isArray(entries[i].segments)) {
                return entries[i].segments;
              }
            }
            return [];
          }).catch(function(err) {
            if (err && err.name === 'AbortError') throw err;
            return fetchDirect();
          });
        }
        return fetchDirect();
      }).then(function(segments) {
        if (segments === null) return;
        finishSuccess(segments);
      }).catch(function(err) {
        if (err && err.name === 'AbortError') return;
        finishFailure();
      });
    }

    var sbMainPanel = document.createElement('div');
    sbMainPanel.className = 'alabaster-settings-panel';

    var sbCategoriesPanel = document.createElement('div');
    sbCategoriesPanel.className = 'alabaster-settings-panel';

    var sbSegmentsPanel = document.createElement('div');
    sbSegmentsPanel.className = 'alabaster-settings-panel';

    var sbAdvancedPanel = document.createElement('div');
    sbAdvancedPanel.className = 'alabaster-settings-panel';

    var sbPanels = [sbMainPanel, sbCategoriesPanel, sbSegmentsPanel, sbAdvancedPanel];

    function closeOurPanelsOnly() {
      for (var i = 0; i < sbPanels.length; i++) {
        sbPanels[i].classList.remove('is-active');
      }
    }

    function openSettingsPanel(targetPanel) {
      var allPanels = fsSettingsPopup.querySelectorAll('.alabaster-settings-panel');
      for (var i = 0; i < allPanels.length; i++) {
        if (allPanels[i] === targetPanel) {
          allPanels[i].classList.add('is-active');
        } else {
          allPanels[i].classList.remove('is-active');
        }
      }
      fsSettingsPopup.scrollTop = 0;
    }

    var mainMenuValueLabel = null;
    var sbMenuRow = null;
    if (mainPanel) {
      sbMenuRow = document.createElement('div');
      sbMenuRow.className = 'alabaster-settings-item';
      sbMenuRow.setAttribute('role', 'button');
      sbMenuRow.tabIndex = 0;

      mainMenuValueLabel = document.createElement('span');
      mainMenuValueLabel.textContent = config.enabled ? 'On' : 'Off';

      var sbMenuRight = document.createElement('div');
      sbMenuRight.className = 'alabaster-settings-item-right';
      sbMenuRight.appendChild(mainMenuValueLabel);
      sbMenuRight.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');

      sbMenuRow.innerHTML = [
        '<div class="alabaster-settings-item-left">',
        '  <span class="alabaster-settings-icon">',
        '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
        '      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
        '      <polygon points="10 9 15 12 10 15 10 9"></polygon>',
        '    </svg>',
        '  </span>',
        '  <span class="alabaster-settings-label">SponsorBlock</span>',
        '</div>'
      ].join('');
      sbMenuRow.appendChild(sbMenuRight);

      bindButtonActivate(sbMenuRow, function() {
        refreshAllUI();
        openSettingsPanel(sbMainPanel);
      });

      var mainItems = mainPanel.querySelectorAll('.alabaster-settings-item');
      var insertBeforeEl = null;
      for (var mi = 0; mi < mainItems.length; mi++) {
        var ml = mainItems[mi].querySelector('.alabaster-settings-label');
        if (ml && (ml.textContent || '').trim() === 'Snapshot') {
          insertBeforeEl = mainItems[mi];
          break;
        }
      }
      if (insertBeforeEl && insertBeforeEl.parentNode === mainPanel) {
        mainPanel.insertBefore(sbMenuRow, insertBeforeEl);
      } else {
        mainPanel.appendChild(sbMenuRow);
      }
    }

    function makeSubheader(titleText, onBack) {
      var hdr = document.createElement('div');
      hdr.className = 'alabaster-settings-subheader';
      var back = document.createElement('div');
      back.className = 'alabaster-settings-back-btn';
      back.setAttribute('role', 'button');
      back.tabIndex = 0;
      back.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
      bindButtonActivate(back, onBack);
      var title = document.createElement('span');
      title.className = 'alabaster-settings-subtitle';
      title.textContent = titleText;
      hdr.appendChild(back);
      hdr.appendChild(title);
      return hdr;
    }

    function makeSwitchRow(labelText, getVal, onToggle) {
      var row = document.createElement('div');
      row.className = 'alabaster-settings-item';
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      var left = document.createElement('div');
      left.className = 'alabaster-settings-item-left';
      var lbl = document.createElement('span');
      lbl.className = 'alabaster-settings-label';
      lbl.textContent = labelText;
      left.appendChild(lbl);
      var sw = document.createElement('div');
      sw.className = 'alabaster-settings-switch' + (getVal() ? ' is-on' : '');
      row.appendChild(left);
      row.appendChild(sw);
      bindButtonActivate(row, onToggle);
      return {
        row: row,
        sync: function() {
          sw.classList.toggle('is-on', Boolean(getVal()));
        }
      };
    }

    sbMainPanel.appendChild(makeSubheader('SponsorBlock', function() {
      if (mainPanel) openSettingsPanel(mainPanel);
    }));

    var enableSwitch = makeSwitchRow('Enable SponsorBlock', function() {
      return config.enabled;
    }, function() {
      setSponsorBlockEnabled(!config.enabled);
    });
    sbMainPanel.appendChild(enableSwitch.row);

    var catMenuRow = document.createElement('div');
    catMenuRow.className = 'alabaster-settings-item';
    catMenuRow.setAttribute('role', 'button');
    catMenuRow.tabIndex = 0;
    var catCountLabel = document.createElement('span');
    var catRight = document.createElement('div');
    catRight.className = 'alabaster-settings-item-right';
    catRight.appendChild(catCountLabel);
    catRight.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
    catMenuRow.innerHTML = '<div class="alabaster-settings-item-left"><span class="alabaster-settings-label">Categories &amp; colors</span></div>';
    catMenuRow.appendChild(catRight);
    bindButtonActivate(catMenuRow, function() {
      syncCategoriesPanelUI();
      openSettingsPanel(sbCategoriesPanel);
    });
    sbMainPanel.appendChild(catMenuRow);

    var segsMenuRow = document.createElement('div');
    segsMenuRow.className = 'alabaster-settings-item';
    segsMenuRow.setAttribute('role', 'button');
    segsMenuRow.tabIndex = 0;
    var segsCountLabel = document.createElement('span');
    var segsRight = document.createElement('div');
    segsRight.className = 'alabaster-settings-item-right';
    segsRight.appendChild(segsCountLabel);
    segsRight.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
    segsMenuRow.innerHTML = '<div class="alabaster-settings-item-left"><span class="alabaster-settings-label">Video segments</span></div>';
    segsMenuRow.appendChild(segsRight);
    bindButtonActivate(segsMenuRow, function() {
      renderSegmentsListUI();
      openSettingsPanel(sbSegmentsPanel);
    });
    sbMainPanel.appendChild(segsMenuRow);

    var seekbarColorsSwitch = makeSwitchRow('Seekbar colors', function() {
      return config.showSeekbarColors;
    }, function() {
      config.showSeekbarColors = !config.showSeekbarColors;
      saveConfig(config);
      refreshAllUI();
      renderSeekbarSegments();
    });
    sbMainPanel.appendChild(seekbarColorsSwitch.row);

    var skipNoticeSwitch = makeSwitchRow('Skip notice & Unskip', function() {
      return config.showSkipNotice;
    }, function() {
      config.showSkipNotice = !config.showSkipNotice;
      saveConfig(config);
      if (!config.showSkipNotice) {
        hideSkipNotice();
        hideFullLabel();
      }
      refreshAllUI();
    });
    sbMainPanel.appendChild(skipNoticeSwitch.row);

    var manualSkipSwitch = makeSwitchRow('Manual skip prompts', function() {
      return config.showManualSkip;
    }, function() {
      config.showManualSkip = !config.showManualSkip;
      saveConfig(config);
      if (!config.showManualSkip) {
        hidePromptNotice();
      }
      refreshAllUI();
      evaluatePlayback(false);
    });
    sbMainPanel.appendChild(manualSkipSwitch.row);

    var advMenuRow = document.createElement('div');
    advMenuRow.className = 'alabaster-settings-item';
    advMenuRow.setAttribute('role', 'button');
    advMenuRow.tabIndex = 0;
    advMenuRow.innerHTML = [
      '<div class="alabaster-settings-item-left"><span class="alabaster-settings-label">Server &amp; options</span></div>',
      '<div class="alabaster-settings-item-right"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg></div>'
    ].join('');
    bindButtonActivate(advMenuRow, function() {
      syncAdvancedPanelUI();
      openSettingsPanel(sbAdvancedPanel);
    });
    sbMainPanel.appendChild(advMenuRow);

    var sbStatusLine = document.createElement('div');
    sbStatusLine.className = 'alabaster-sb-status-line';
    sbMainPanel.appendChild(sbStatusLine);

    sbCategoriesPanel.appendChild(makeSubheader('Categories & colors', function() {
      refreshAllUI();
      openSettingsPanel(sbMainPanel);
    }));

    var categoryControls = {};
    for (var ci = 0; ci < CATEGORIES.length; ci++) {
      (function(cat) {
        var row = document.createElement('div');
        row.className = 'alabaster-sb-cat-row';

        var left = document.createElement('div');
        left.className = 'alabaster-sb-cat-left';

        var colorBtn = document.createElement('button');
        colorBtn.type = 'button';
        colorBtn.className = 'alabaster-sb-color-btn';
        colorBtn.setAttribute('aria-label', 'Change color for ' + cat.name);
        colorBtn.setAttribute('title', 'Customize color');

        var colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.className = 'alabaster-sb-color-input';
        colorInput.setAttribute('aria-label', cat.name + ' color');

        colorBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          colorInput.click();
        });

        var onColorPick = function(evt) {
          evt.stopPropagation();
          config.categories[cat.id].color = sanitizeHexColor(colorInput.value, cat.color);
          colorBtn.style.background = config.categories[cat.id].color;
          saveConfig(config);
          renderSeekbarSegments();
          renderSegmentsListUI();
        };
        colorInput.addEventListener('input', onColorPick);
        colorInput.addEventListener('change', onColorPick);

        var nameSpan = document.createElement('span');
        nameSpan.className = 'alabaster-sb-cat-name';
        nameSpan.textContent = cat.name;

        left.appendChild(colorBtn);
        left.appendChild(colorInput);
        left.appendChild(nameSpan);

        var modeSelect = document.createElement('select');
        modeSelect.className = 'alabaster-sb-select';
        modeSelect.setAttribute('aria-label', cat.name + ' action');
        var modes = cat.kind === 'poi' ? POI_MODES : (cat.kind === 'full' ? FULL_MODES : SEGMENT_MODES);
        for (var m = 0; m < modes.length; m++) {
          var opt = document.createElement('option');
          opt.value = modes[m].value;
          opt.textContent = modes[m].label;
          modeSelect.appendChild(opt);
        }
        modeSelect.addEventListener('change', function(evt) {
          evt.stopPropagation();
          config.categories[cat.id].mode = modeSelect.value;
          saveConfig(config);
          if (cat.kind === 'full') {
            if (modeSelect.value === 'off') {
              hideFullLabel();
            } else {
              fullLabelShownVideoId = '';
              fullLabelDismissedVideoId = '';
            }
          } else if (cat.kind === 'poi') {
            if (modeSelect.value === 'off' || modeSelect.value === 'color') {
              if (promptNoticeState && promptNoticeState.kind === 'poi_prompt') hidePromptNotice();
            } else {
              poiPromptShownVideoId = '';
              poiPromptDismissedVideoId = '';
              autoJumpedPoiVideoId = '';
            }
          }
          if (config.enabled && modeSelect.value !== 'off' && !fetchedCategoryMap[cat.id]) {
            var vid = extractVideoId();
            if (vid) {
              fetchSegmentsForVideo(vid, true);
            }
          } else {
            renderSeekbarSegments();
            renderSegmentsListUI();
            evaluatePlayback(false);
          }
          refreshAllUI();
        });
        modeSelect.addEventListener('keydown', function(evt) {
          evt.stopPropagation();
        });

        row.appendChild(left);
        row.appendChild(modeSelect);
        sbCategoriesPanel.appendChild(row);

        categoryControls[cat.id] = {
          colorBtn: colorBtn,
          colorInput: colorInput,
          modeSelect: modeSelect
        };
      })(CATEGORIES[ci]);
    }

    sbSegmentsPanel.appendChild(makeSubheader('Video segments', function() {
      refreshAllUI();
      openSettingsPanel(sbMainPanel);
    }));

    var segListContainer = document.createElement('div');
    segListContainer.className = 'alabaster-sb-seg-list';
    sbSegmentsPanel.appendChild(segListContainer);

    var segReloadBlock = document.createElement('div');
    segReloadBlock.className = 'alabaster-sb-panel-block';
    var segReloadBtn = document.createElement('button');
    segReloadBtn.type = 'button';
    segReloadBtn.className = 'alabaster-sb-btn alabaster-sb-btn-dark';
    segReloadBtn.textContent = 'Reload segments';
    segReloadBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (!config.enabled) return;
      var vid = extractVideoId();
      if (vid) {
        delete cachedByVideo[vid];
        fetchedCategoryMap = {};
        fetchSegmentsForVideo(vid, true);
      }
    });
    segReloadBlock.appendChild(segReloadBtn);
    sbSegmentsPanel.appendChild(segReloadBlock);

    function renderSegmentsListUI() {
      segListContainer.innerHTML = '';
      if (!config.enabled) {
        var offNote = document.createElement('div');
        offNote.className = 'alabaster-sb-empty-note';
        offNote.textContent = 'Enable SponsorBlock to view segments for this video.';
        segListContainer.appendChild(offNote);
        return;
      }
      if (isFetching) {
        var loadNote = document.createElement('div');
        loadNote.className = 'alabaster-sb-empty-note';
        loadNote.textContent = 'Loading segments...';
        segListContainer.appendChild(loadNote);
        return;
      }
      var segs = getActiveOrderedSegments();
      if (!segs.length) {
        var emptyNote = document.createElement('div');
        emptyNote.className = 'alabaster-sb-empty-note';
        emptyNote.textContent = fetchError ? 'Could not reach SponsorBlock server.' : 'No active segments found on this video.';
        segListContainer.appendChild(emptyNote);
        return;
      }

      for (var i = 0; i < segs.length; i++) {
        (function(seg) {
          var meta = getCategoryMeta(seg.category);
          var color = getCategoryCfg(seg.category).color;
          var row = document.createElement('div');
          row.className = 'alabaster-sb-seg-row' + (seg.actionType === 'full' ? ' is-static' : '');

          var left = document.createElement('div');
          left.className = 'alabaster-sb-cat-left';

          var dot = document.createElement('span');
          dot.className = 'alabaster-sb-dot';
          dot.style.background = color;

          var name = document.createElement('span');
          name.className = 'alabaster-sb-cat-name';
          name.textContent = meta.name + (seg.actionType === 'mute' ? ' (Mute)' : '');

          left.appendChild(dot);
          left.appendChild(name);

          var time = document.createElement('span');
          time.className = 'alabaster-sb-seg-time';
          if (seg.actionType === 'full') {
            time.textContent = 'Full video';
          } else if (seg.actionType === 'poi') {
            time.textContent = formatClock(seg.start);
          } else {
            time.textContent = formatClock(seg.start) + ' - ' + formatClock(seg.end);
          }

          row.appendChild(left);
          row.appendChild(time);

          if (seg.actionType !== 'full') {
            row.setAttribute('role', 'button');
            row.tabIndex = 0;
            bindButtonActivate(row, function() {
              if (seg.actionType === 'poi') {
                seekPlayerTo(seg.start);
              } else {
                getSegState(seg.UUID).unskipped = true;
                recentSkipGuard = null;
                seekPlayerTo(seg.start);
              }
              scheduleNextSkip();
            });
          }

          segListContainer.appendChild(row);
        })(segs[i]);
      }
    }

    sbAdvancedPanel.appendChild(makeSubheader('Server & options', function() {
      var nextFromInput = sanitizeApiServer(apiInput.value);
      if (nextFromInput !== config.apiServer) {
        config.apiServer = nextFromInput;
        saveConfig(config);
      }
      refreshAllUI();
      openSettingsPanel(sbMainPanel);
    }));

    var muteSegmentsSwitch = makeSwitchRow('Mute segments', function() {
      return config.muteSegments;
    }, function() {
      config.muteSegments = !config.muteSegments;
      saveConfig(config);
      if (!config.muteSegments) {
        releaseSbMuteIfNeeded();
      }
      refreshAllUI();
      if (config.enabled) {
        var vid = extractVideoId();
        if (vid) fetchSegmentsForVideo(vid, true);
      } else {
        renderSeekbarSegments();
        renderSegmentsListUI();
      }
    });
    sbAdvancedPanel.appendChild(muteSegmentsSwitch.row);

    var noticeDurRow = document.createElement('div');
    noticeDurRow.className = 'alabaster-sb-cat-row';
    var noticeDurLeft = document.createElement('div');
    noticeDurLeft.className = 'alabaster-sb-cat-left';
    var noticeDurName = document.createElement('span');
    noticeDurName.className = 'alabaster-sb-cat-name';
    noticeDurName.textContent = 'Notice duration';
    noticeDurLeft.appendChild(noticeDurName);

    var noticeDurSelect = document.createElement('select');
    noticeDurSelect.className = 'alabaster-sb-select';
    noticeDurSelect.setAttribute('aria-label', 'Skip notice duration');
    var noticeChoices = [
      { val: '3', label: '3s' },
      { val: '4', label: '4s (Default)' },
      { val: '6', label: '6s' },
      { val: '8', label: '8s' },
      { val: '10', label: '10s' }
    ];
    for (var nc = 0; nc < noticeChoices.length; nc++) {
      var nOpt = document.createElement('option');
      nOpt.value = noticeChoices[nc].val;
      nOpt.textContent = noticeChoices[nc].label;
      noticeDurSelect.appendChild(nOpt);
    }
    noticeDurSelect.addEventListener('change', function(evt) {
      evt.stopPropagation();
      config.noticeDuration = parseInt(noticeDurSelect.value, 10) || 4;
      saveConfig(config);
    });
    noticeDurSelect.addEventListener('keydown', function(evt) {
      evt.stopPropagation();
    });
    noticeDurRow.appendChild(noticeDurLeft);
    noticeDurRow.appendChild(noticeDurSelect);
    sbAdvancedPanel.appendChild(noticeDurRow);

    var minDurRow = document.createElement('div');
    minDurRow.className = 'alabaster-sb-cat-row';
    var minDurLeft = document.createElement('div');
    minDurLeft.className = 'alabaster-sb-cat-left';
    var minDurName = document.createElement('span');
    minDurName.className = 'alabaster-sb-cat-name';
    minDurName.textContent = 'Min segment length';
    minDurLeft.appendChild(minDurName);

    var minDurSelect = document.createElement('select');
    minDurSelect.className = 'alabaster-sb-select';
    minDurSelect.setAttribute('aria-label', 'Minimum segment length');
    var durChoices = [
      { val: '0', label: '0s (All)' },
      { val: '0.5', label: '0.5s' },
      { val: '1', label: '1.0s' },
      { val: '2', label: '2.0s' },
      { val: '3', label: '3.0s' },
      { val: '5', label: '5.0s' }
    ];
    for (var dc = 0; dc < durChoices.length; dc++) {
      var dOpt = document.createElement('option');
      dOpt.value = durChoices[dc].val;
      dOpt.textContent = durChoices[dc].label;
      minDurSelect.appendChild(dOpt);
    }
    minDurSelect.addEventListener('change', function(evt) {
      evt.stopPropagation();
      config.minDuration = parseFloat(minDurSelect.value) || 0;
      saveConfig(config);
      renderSeekbarSegments();
      renderSegmentsListUI();
      evaluatePlayback(false);
    });
    minDurSelect.addEventListener('keydown', function(evt) {
      evt.stopPropagation();
    });
    minDurRow.appendChild(minDurLeft);
    minDurRow.appendChild(minDurSelect);
    sbAdvancedPanel.appendChild(minDurRow);

    var apiBlock = document.createElement('div');
    apiBlock.className = 'alabaster-sb-panel-block';
    var apiLabel = document.createElement('label');
    apiLabel.className = 'alabaster-sb-field-label';
    apiLabel.textContent = 'SponsorBlock API server';
    var apiInput = document.createElement('input');
    apiInput.type = 'text';
    apiInput.className = 'alabaster-sb-input';
    apiInput.placeholder = DEFAULT_API_SERVER;
    ['keydown', 'keyup', 'keypress'].forEach(function(ev) {
      apiInput.addEventListener(ev, function(e) {
        if (e.key !== 'Escape') e.stopPropagation();
      }, false);
    });

    apiInput.addEventListener('change', function(evt) {
      evt.stopPropagation();
      var nextServer = sanitizeApiServer(apiInput.value);
      config.apiServer = nextServer;
      apiInput.value = nextServer;
      saveConfig(config);
    });

    var apiBtnRow = document.createElement('div');
    apiBtnRow.className = 'alabaster-sb-btn-row';
    var apiSaveBtn = document.createElement('button');
    apiSaveBtn.type = 'button';
    apiSaveBtn.className = 'alabaster-sb-btn alabaster-sb-btn-light';
    apiSaveBtn.textContent = 'Save & reload';

    var resetDefaultsBtn = document.createElement('button');
    resetDefaultsBtn.type = 'button';
    resetDefaultsBtn.className = 'alabaster-sb-btn alabaster-sb-btn-dark';
    resetDefaultsBtn.textContent = 'Reset defaults';

    apiSaveBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var nextServer = sanitizeApiServer(apiInput.value);
      config.apiServer = nextServer;
      apiInput.value = nextServer;
      saveConfig(config);
      cachedByVideo = {};
      fetchedCategoryMap = {};
      fetchedMuteSetting = null;
      if (config.enabled) {
        var vid = extractVideoId();
        if (vid) fetchSegmentsForVideo(vid, true);
      }
    });

    apiInput.addEventListener('keydown', function(evt) {
      if (evt.key === 'Enter') {
        evt.preventDefault();
        apiSaveBtn.click();
      }
    });

    resetDefaultsBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var wasEnabled = config.enabled;
      config = createDefaultConfig();
      config.enabled = wasEnabled;
      saveConfig(config);
      cachedByVideo = {};
      fetchedCategoryMap = {};
      fetchedMuteSetting = null;
      resetPlaythroughSkipState(true);
      refreshAllUI();
      renderSeekbarSegments();
      renderSegmentsListUI();
      evaluatePlayback(false);
      if (config.enabled) {
        var vid = extractVideoId();
        if (vid) fetchSegmentsForVideo(vid, true);
      }
    });

    apiBtnRow.appendChild(apiSaveBtn);
    apiBtnRow.appendChild(resetDefaultsBtn);
    apiBlock.appendChild(apiLabel);
    apiBlock.appendChild(apiInput);
    apiBlock.appendChild(apiBtnRow);
    sbAdvancedPanel.appendChild(apiBlock);

    fsSettingsPopup.appendChild(sbMainPanel);
    fsSettingsPopup.appendChild(sbCategoriesPanel);
    fsSettingsPopup.appendChild(sbSegmentsPanel);
    fsSettingsPopup.appendChild(sbAdvancedPanel);

    function syncCategoriesPanelUI() {
      for (var i = 0; i < CATEGORIES.length; i++) {
        var cat = CATEGORIES[i];
        var ctrl = categoryControls[cat.id];
        if (!ctrl) continue;
        var cfg = getCategoryCfg(cat.id);
        ctrl.colorBtn.style.background = cfg.color;
        ctrl.colorInput.value = cfg.color;
        ctrl.modeSelect.value = cfg.mode;
      }
    }

    function syncAdvancedPanelUI() {
      muteSegmentsSwitch.sync();
      noticeDurSelect.value = String(config.noticeDuration);
      minDurSelect.value = String(config.minDuration);
      apiInput.value = config.apiServer || DEFAULT_API_SERVER;
    }

    function updateStatusUI() {
      if (mainMenuValueLabel) {
        mainMenuValueLabel.textContent = config.enabled ? 'On' : 'Off';
      }
      var activeCats = 0;
      for (var i = 0; i < CATEGORIES.length; i++) {
        if (getCategoryCfg(CATEGORIES[i].id).mode !== 'off') activeCats++;
      }
      catCountLabel.textContent = activeCats + ' active';

      var activeSegs = config.enabled ? getActiveOrderedSegments() : [];
      segsCountLabel.textContent = !config.enabled ? 'Off' : (isFetching ? '...' : String(activeSegs.length));

      if (!config.enabled) {
        sbStatusLine.textContent = 'SponsorBlock is off.';
      } else if (activeCats === 0) {
        sbStatusLine.textContent = 'All categories are disabled.';
      } else if (isFetching) {
        sbStatusLine.textContent = 'Loading SponsorBlock segments...';
      } else if (fetchError) {
        sbStatusLine.textContent = 'Could not reach SponsorBlock server.';
      } else if (hasFetchedOnce) {
        var fullLabels = [];
        for (var j = 0; j < activeSegs.length; j++) {
          if (activeSegs[j].actionType === 'full') {
            fullLabels.push(getFullLabelText(activeSegs[j]));
          }
        }
        var countText = activeSegs.length === 1
          ? '1 active segment on this video.'
          : activeSegs.length + ' active segments on this video.';
        sbStatusLine.textContent = fullLabels.length ? (fullLabels[0] + ' \u2022 ' + countText) : countText;
      } else {
        sbStatusLine.textContent = 'Ready.';
      }
    }

    function syncRepeatBlockState() {
      var blocked = Boolean(config.enabled);

      if (blocked && window.Alabaster && window.Alabaster._repeatSection && window.Alabaster._repeatSection.active) {
        if (repeatOffBtn && !repeatOffBtn.disabled) {
          try { repeatOffBtn.click(); } catch (_) {}
        }
        if (window.Alabaster._repeatSection) {
          window.Alabaster._repeatSection.active = false;
        }
      }

      if (repeatMenuRow) {
        repeatMenuRow.classList.toggle('is-disabled', blocked);
        repeatMenuRow.setAttribute('aria-disabled', blocked ? 'true' : 'false');
        repeatMenuRow.tabIndex = blocked ? -1 : 0;
        if (blocked) {
          repeatMenuRow.setAttribute('title', 'Unavailable while SponsorBlock is enabled');
        } else {
          repeatMenuRow.removeAttribute('title');
        }
      }

      if (repeatPanel) {
        if (repeatApplyBtn) repeatApplyBtn.disabled = blocked;
        for (var i = 0; i < repeatInputs.length; i++) {
          repeatInputs[i].disabled = blocked;
        }
        for (var j = 0; j < repeatNowBtns.length; j++) {
          repeatNowBtns[j].disabled = blocked;
        }
        if (repeatBlockNote) {
          repeatBlockNote.classList.toggle('is-visible', blocked);
        }
      }
    }

    function refreshAllUI() {
      enableSwitch.sync();
      seekbarColorsSwitch.sync();
      skipNoticeSwitch.sync();
      manualSkipSwitch.sync();
      syncCategoriesPanelUI();
      syncAdvancedPanelUI();
      renderSegmentsListUI();
      updateStatusUI();
      syncRepeatBlockState();
    }

    function setSponsorBlockEnabled(nextEnabled) {
      config.enabled = Boolean(nextEnabled);
      saveConfig(config);
      if (config.enabled) {
        syncRepeatBlockState();
        var vid = extractVideoId();
        if (vid) {
          fetchSegmentsForVideo(vid, false);
        } else {
          renderSeekbarSegments();
        }
      } else {
        if (fetchAbortCtrl) {
          try { fetchAbortCtrl.abort(); } catch (_) {}
          fetchAbortCtrl = null;
        }
        isFetching = false;
        cancelSkipSchedule();
        releaseSbMuteIfNeeded();
        renderSeekbarSegments();
        hideFullLabel();
        hidePromptNotice();
        hideSkipNotice();
        syncRepeatBlockState();
      }
      refreshAllUI();
    }

    if (repeatMenuRow) {
      repeatMenuRow.addEventListener('click', function(evt) {
        if (!config.enabled) return;
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
      }, true);
      repeatMenuRow.addEventListener('keydown', function(evt) {
        if (!config.enabled) return;
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
      }, true);
    }

    if (repeatPanel) {
      var blockRepeatPanelAction = function(evt) {
        if (!config.enabled) return;
        var target = evt.target;
        if (!target) return;
        if (repeatOffBtn && (target === repeatOffBtn || repeatOffBtn.contains(target))) return;
        if (target.closest && target.closest('.alabaster-settings-subheader')) return;
        if (
          (repeatApplyBtn && (target === repeatApplyBtn || repeatApplyBtn.contains(target))) ||
          (target.closest && target.closest('.alabaster-repeat-now-btn, .alabaster-repeat-input'))
        ) {
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
        }
      };
      repeatPanel.addEventListener('click', blockRepeatPanelAction, true);
      repeatPanel.addEventListener('keydown', blockRepeatPanelAction, true);
    }

    var popupObserver = new MutationObserver(function(mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'attributes' && m.attributeName === 'class') {
          var tgt = m.target;
          if (tgt === fsSettingsPopup) {
            if (!fsSettingsPopup.classList.contains('is-visible')) {
              closeOurPanelsOnly();
            } else {
              refreshAllUI();
            }
          } else if (tgt.classList && tgt.classList.contains('alabaster-settings-panel')) {
            if (sbPanels.indexOf(tgt) === -1 && tgt.classList.contains('is-active')) {
              closeOurPanelsOnly();
              syncRepeatBlockState();
            }
          }
        }
      }
    });
    popupObserver.observe(fsSettingsPopup, {
      attributes: true,
      attributeFilter: ['class'],
      subtree: true
    });

    var repeatSeekEl = progressHolder.querySelector('.alabaster-repeat-seek-overlay');
    var repeatSeekObserver = null;
    if (repeatSeekEl) {
      repeatSeekObserver = new MutationObserver(function() {
        if (config.enabled && window.Alabaster && window.Alabaster._repeatSection && window.Alabaster._repeatSection.active) {
          syncRepeatBlockState();
        }
      });
      repeatSeekObserver.observe(repeatSeekEl, { attributes: true, attributeFilter: ['style'] });
    }

    var onStorageChange = function(evt) {
      if (!evt || evt.key !== STORAGE_KEY) return;
      var incomingRaw = typeof evt.newValue === 'string' ? evt.newValue : '';
      if (!incomingRaw || incomingRaw === lastSavedJson) return;
      var prevEnabled = config.enabled;
      config = loadConfig();
      if (config.enabled !== prevEnabled) {
        setSponsorBlockEnabled(config.enabled);
      } else {
        refreshAllUI();
        renderSeekbarSegments();
        if (config.enabled) {
          var vid = extractVideoId();
          if (vid && !haveAllActiveCategoriesFetched(getActiveQueryCategories())) {
            fetchSegmentsForVideo(vid, true);
          } else {
            evaluatePlayback(false);
          }
        }
      }
    };
    window.addEventListener('storage', onStorageChange, false);

    var onVisibilityChange = function() {
      if (!config.enabled) return;
      evaluatePlayback(false);
      scheduleNextSkip();
    };
    document.addEventListener('visibilitychange', onVisibilityChange, false);

    var evalTimer = setInterval(function() {
      evaluatePlayback(false);
    }, 250);

    var onTimeOrSeek = function() {
      evaluatePlayback(false);
    };
    var onPause = function() {
      cancelSkipSchedule();
      evaluatePlayback(false);
    };
    var onRateChange = function() {
      evaluatePlayback(false);
      scheduleNextSkip();
    };
    var onPlayRestartCheck = function() {
      ensureMediaListeners();
      var vid = extractVideoId();
      if (config.enabled && vid && vid !== currentVideoId) {
        fetchSegmentsForVideo(vid, false);
        return;
      }
      if (hasEndedInPlayback) {
        var curNow = getPlaybackTime();
        if (curNow < 2.0 || isPlayerScrubbingOrSeeking()) {
          hasEndedInPlayback = false;
          resetPlaythroughSkipState(false);
        }
      }
      evaluatePlayback(false);
      scheduleNextSkip();
    };
    var onMetaOrDur = function() {
      ensureMediaListeners();
      var vid = extractVideoId();
      if (config.enabled && vid && vid !== currentVideoId) {
        fetchSegmentsForVideo(vid, false);
      } else {
        renderSeekbarSegments();
        evaluatePlayback(false);
      }
    };
    var onEnded = function() {
      hasEndedInPlayback = true;
      cancelSkipSchedule();
      resetPlaythroughSkipState(false);
      releaseSbMuteIfNeeded();
      updateSeekbarDot();
    };
    var onVolChange = function() {
      if (!sbMutedByUs) return;
      if (window.Alabaster && Date.now() < (window.Alabaster._suppressVolumePersistUntil || 0)) return;
      if (lastAutoMuteSegmentId) {
        getSegState(lastAutoMuteSegmentId).unskipped = true;
      }
      sbMutedByUs = false;
      lastAutoMuteSegmentId = '';
      if (skipNoticeState && skipNoticeState.kind === 'muted') {
        hideSkipNotice();
      }
    };

    player.on('timeupdate', onTimeOrSeek);
    player.on('seeking', onTimeOrSeek);
    player.on('seeked', onRateChange);
    player.on('ratechange', onRateChange);
    player.on('play', onPlayRestartCheck);
    player.on('playing', onPlayRestartCheck);
    player.on('pause', onPause);
    player.on('loadstart', onMetaOrDur);
    player.on('loadedmetadata', onMetaOrDur);
    player.on('loadeddata', onMetaOrDur);
    player.on('canplay', onMetaOrDur);
    player.on('durationchange', onMetaOrDur);
    player.on('ended', onEnded);
    player.on('volumechange', onVolChange);

    player.on('dispose', function() {
      clearInterval(evalTimer);
      cancelSkipSchedule();
      hideSkipNotice();
      hidePromptNotice();
      hideFullLabel();
      unbindMediaElListeners();
      if (fetchAbortCtrl) {
        try { fetchAbortCtrl.abort(); } catch (_) {}
      }
      popupObserver.disconnect();
      if (repeatSeekObserver) repeatSeekObserver.disconnect();
      window.removeEventListener('storage', onStorageChange, false);
      document.removeEventListener('visibilitychange', onVisibilityChange, false);
      releaseSbMuteIfNeeded();
      fsSettingsPopup._alabasterSponsorBlockAttached = false;
    });

    if (window.Alabaster) {
      window.Alabaster.SponsorBlock = {
        getConfig: function() {
          return JSON.parse(JSON.stringify(config));
        },
        setEnabled: setSponsorBlockEnabled,
        getSegments: function() {
          return allSegments.slice();
        },
        refresh: function() {
          var vid = extractVideoId();
          if (vid && config.enabled) fetchSegmentsForVideo(vid, true);
        }
      };
    }

    ensureMediaListeners();
    refreshAllUI();
    hideFullLabel();
    hidePromptNotice();
    hideSkipNotice();
    if (config.enabled) {
      var initialVid = extractVideoId();
      if (initialVid) {
        fetchSegmentsForVideo(initialVid, false);
      }
    }

    return true;
  }

  function tryInit() {
    if (isHardcoreDisabled()) return;
    var roots = document.querySelectorAll('.video-js');
    for (var i = 0; i < roots.length; i++) {
      var rootEl = roots[i];
      var popup = rootEl.querySelector('.alabaster-fs-settings-popup');
      if (!popup || popup._alabasterSponsorBlockAttached) continue;
      var player = findPlayerForRoot(rootEl);
      if (!player) continue;
      if (window.SyncLevel && window.SyncLevel.error === 'UNSUPPORTED_BROWSER') continue;
      attachSponsorBlockToPlayer(rootEl, player);
    }
  }

  function startWatcher() {
    if (isHardcoreDisabled()) return;
    tryInit();
    var attempts = 0;
    var pollId = setInterval(function() {
      if (isHardcoreDisabled()) {
        clearInterval(pollId);
        return;
      }
      attempts++;
      tryInit();
      var popup = document.querySelector('.video-js .alabaster-fs-settings-popup');
      if ((popup && popup._alabasterSponsorBlockAttached) || attempts >= 120) {
        clearInterval(pollId);
      }
    }, 150);

    if (typeof window.MutationObserver === 'function') {
      var obsTarget = document.documentElement || document.body;
      if (obsTarget) {
        var domObs = new MutationObserver(function() {
          if (isHardcoreDisabled()) {
            domObs.disconnect();
            return;
          }
          tryInit();
        });
        domObs.observe(obsTarget, { childList: true, subtree: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startWatcher);
  } else {
    startWatcher();
  }
})();