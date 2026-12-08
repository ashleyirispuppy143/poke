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
    { id: 'selfpromo', name: 'Self-Promotion', color: '#ffff00', defaultMode: 'off', kind: 'segment' },
    { id: 'interaction', name: 'Interaction', color: '#cc00ff', defaultMode: 'off', kind: 'segment' },
    { id: 'intro', name: 'Intro', color: '#00ffff', defaultMode: 'off', kind: 'segment' },
    { id: 'outro', name: 'Outro / Credits', color: '#0202ed', defaultMode: 'off', kind: 'segment' },
    { id: 'preview', name: 'Preview / Recap', color: '#008fd6', defaultMode: 'off', kind: 'segment' },
    { id: 'hook', name: 'Hook / Greetings', color: '#395699', defaultMode: 'off', kind: 'segment' },
    { id: 'filler', name: 'Filler / Tangent', color: '#7300ff', defaultMode: 'off', kind: 'segment' },
    { id: 'music_offtopic', name: 'Music: Non-Music', color: '#ff9900', defaultMode: 'off', kind: 'segment' },
    { id: 'poi_highlight', name: 'Highlight', color: '#ff1684', defaultMode: 'off', kind: 'poi' },
    { id: 'exclusive_access', name: 'Exclusive Access', color: '#008a5c', defaultMode: 'off', kind: 'full' }
  ];

  var CATEGORY_MAP = {};
  for (var cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
    CATEGORY_MAP[CATEGORIES[cIdx].id] = CATEGORIES[cIdx];
  }

  var SEGMENT_MODES = [
    { value: 'skip', label: 'Auto-skip' },
    { value: 'skip_once', label: 'Skip once' },
    { value: 'manual', label: 'Manual' },
    { value: 'mute', label: 'Mute' },
    { value: 'color', label: 'Color only' },
    { value: 'off', label: 'Off' }
  ];

  var POI_MODES = [
    { value: 'color', label: 'Highlight' },
    { value: 'skip', label: 'Auto-jump' },
    { value: 'off', label: 'Off' }
  ];

  var FULL_MODES = [
    { value: 'badge', label: 'Show badge' },
    { value: 'off', label: 'Off' }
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
          if (cat.kind === 'poi' && savedMode === 'manual') {
            savedMode = 'color';
          }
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
      '  overflow: visible !important;',
      '}',
      '.video-js .alabaster-sb-seek-seg, .alabaster-sb-seek-seg {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  border-radius: 2px !important;',
      '  opacity: 0.85 !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js .alabaster-sb-seek-poi, .alabaster-sb-seek-poi {',
      '  position: absolute !important;',
      '  top: -3px !important;',
      '  bottom: -3px !important;',
      '  width: 6px !important;',
      '  border-radius: 3px !important;',
      '  transform: translateX(-50%) !important;',
      '  pointer-events: none !important;',
      '  z-index: 22 !important;',
      '}',
      '.video-js .alabaster-sb-seek-poi-span, .alabaster-sb-seek-poi-span {',
      '  position: absolute !important;',
      '  top: -2px !important;',
      '  bottom: -2px !important;',
      '  border-radius: 3px !important;',
      '  opacity: 0.92 !important;',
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
      '  z-index: 23 !important;',
      '  box-shadow: 0 0 4px rgba(0, 0, 0, 0.6) !important;',
      '  transition: transform 0.12s ease !important;',
      '}',
      '.video-js .vjs-progress-control:hover .alabaster-sb-seek-dot {',
      '  transform: translate(-50%, -50%) scale(1.12) !important;',
      '}',
      '.video-js .alabaster-sb-hover-pill, .alabaster-sb-hover-pill {',
      '  position: absolute !important;',
      '  bottom: 34px !important;',
      '  transform: translateX(-50%) !important;',
      '  padding: 4px 8px !important;',
      '  border-radius: 6px !important;',
      '  background: rgba(15, 15, 15, 0.92) !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.14) !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 11.5px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1.2 !important;',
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
      '.video-js.alabaster-play-overlay-active .alabaster-sb-hud {',
      '  display: none !important;',
      '}',
      '.video-js .alabaster-sb-pill, .alabaster-sb-pill {',
      '  display: none !important;',
      '  align-items: center !important;',
      '  gap: 8px !important;',
      '  padding: 7px 12px !important;',
      '  border-radius: 12px !important;',
      '  background: rgba(18, 16, 15, 0.9) !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  color: #f1f1f1 !important;',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.2 !important;',
      '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55) !important;',
      '  pointer-events: auto !important;',
      '  max-width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-sb-pill.is-visible, .alabaster-sb-pill.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-sb-dot {',
      '  width: 10px !important;',
      '  height: 10px !important;',
      '  border-radius: 50% !important;',
      '  flex-shrink: 0 !important;',
      '  display: inline-block !important;',
      '}',
      '.alabaster-sb-pill-text {',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn, .alabaster-sb-pill-btn {',
      '  height: 26px !important;',
      '  min-height: 26px !important;',
      '  padding: 0 11px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  background-image: none !important;',
      '  color: #000000 !important;',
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
      '  gap: 6px !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn span, .alabaster-sb-pill-btn span {',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn:hover, .alabaster-sb-pill-btn:hover {',
      '  background: #dcdcdc !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-sb-manual-skip-btn, .alabaster-sb-manual-skip-btn {',
      '  display: none !important;',
      '  height: 30px !important;',
      '  min-height: 30px !important;',
      '  padding: 0 7px 0 12px !important;',
      '  font-size: 12.5px !important;',
      '  color: #000000 !important;',
      '  pointer-events: auto !important;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45) !important;',
      '}',
      '.video-js .alabaster-sb-manual-skip-btn.is-visible, .alabaster-sb-manual-skip-btn.is-visible {',
      '  display: inline-flex !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-sb-manual-skip-btn.is-visible span, .alabaster-sb-manual-skip-btn.is-visible span {',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close, .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close {',
      '  width: 18px !important;',
      '  height: 18px !important;',
      '  border-radius: 50% !important;',
      '  color: #000000 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  transition: background 0.14s ease, color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close:hover, .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close:hover {',
      '  background: rgba(0, 0, 0, 0.12) !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg,',
      '.alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg,',
      '.video-js .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg line,',
      '.alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg line,',
      '.video-js .alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg path,',
      '.alabaster-sb-pill-btn .alabaster-sb-pill-btn-close svg path {',
      '  color: #000000 !important;',
      '  stroke: #000000 !important;',
      '  fill: none !important;',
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
      '  transition: transform 0.12s ease, border-color 0.12s ease !important;',
      '}',
      '.video-js .alabaster-sb-color-btn:hover, .alabaster-sb-color-btn:hover {',
      '  transform: scale(1.12) !important;',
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
      '  min-width: 98px !important;',
      '  max-width: 112px !important;',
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
      '  padding: 6px 18px 8px 18px !important;',
      '  font-size: 12px !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.35 !important;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;',
      '  margin-top: 4px !important;',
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
      '  .video-js .alabaster-sb-pill, .alabaster-sb-pill {',
      '    padding: 5px 10px !important;',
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

    var skippedOnceUUIDs = {};
    var unskippedUUIDs = {};
    var dismissedManualUUIDs = {};
    var justSkippedUntilMap = {};
    var autoJumpedPoiVideoId = '';
    var skipCooldownUntil = 0;
    var unskipProtectUntil = 0;
    var hasEndedInPlayback = false;
    var lastPlaybackTime = 0;

    var sbMutedByUs = false;
    var userWasMutedBeforeSb = false;
    var lastAutoMuteSegmentId = '';

    var noticeTimer = 0;
    var currentNoticeState = null;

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

    function getAudioEl() {
      return document.querySelector('audio');
    }

    function getPlaybackDuration() {
      var vEl = getVideoEl();
      var d = Number(player.duration ? player.duration() : (vEl ? vEl.duration : 0));
      return (isFinite(d) && d > 0) ? d : 0;
    }

    function getPlaybackTime() {
      var vEl = getVideoEl();
      var t = Number(player.currentTime ? player.currentTime() : (vEl ? vEl.currentTime : 0));
      return (isFinite(t) && t >= 0) ? t : 0;
    }

    function isPlaybackPaused() {
      var vEl = getVideoEl();
      return Boolean((typeof player.paused === 'function' && player.paused()) || (vEl && vEl.paused));
    }

    function isPlayerSeeking() {
      var vEl = getVideoEl();
      var aEl = getAudioEl();
      return Boolean(
        rootEl.classList.contains('vjs-seeking') ||
        rootEl.classList.contains('vjs-waiting') ||
        (typeof player.seeking === 'function' && player.seeking()) ||
        (vEl && vEl.seeking) ||
        (aEl && aEl.seeking)
      );
    }

    function seekPlayerTo(sec) {
      var dur = getPlaybackDuration();
      var target = Math.max(0, Number(sec) || 0);
      if (dur > 0 && target >= dur - 0.15) {
        target = Math.max(0, dur - 0.12);
      }
      if (typeof player.currentTime === 'function') {
        player.currentTime(target);
      } else {
        var vEl = getVideoEl();
        if (vEl) vEl.currentTime = target;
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

    function resetPlaythroughSkipState() {
      skippedOnceUUIDs = {};
      unskippedUUIDs = {};
      dismissedManualUUIDs = {};
      justSkippedUntilMap = {};
      autoJumpedPoiVideoId = '';
      skipCooldownUntil = 0;
      hideSkipNotice();
    }

    function createBlackCloseSpan(onClose) {
      var closeSpan = document.createElement('span');
      closeSpan.className = 'alabaster-sb-pill-btn-close';
      closeSpan.setAttribute('role', 'button');
      closeSpan.setAttribute('aria-label', 'Dismiss');
      closeSpan.tabIndex = 0;
      closeSpan.style.setProperty('color', '#000000', 'important');
      closeSpan.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round" style="display:block;color:#000000!important;stroke:#000000!important;fill:none!important;pointer-events:none;"><line x1="18" y1="6" x2="6" y2="18" stroke="#000000" style="stroke:#000000!important;"></line><line x1="6" y1="6" x2="18" y2="18" stroke="#000000" style="stroke:#000000!important;"></line></svg>';

      closeSpan.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        onClose();
      });

      closeSpan.addEventListener('keydown', function(evt) {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          evt.stopPropagation();
          onClose();
        }
      });

      return closeSpan;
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

    var hudContainer = rootEl.querySelector('.alabaster-sb-hud');
    if (!hudContainer) {
      hudContainer = document.createElement('div');
      hudContainer.className = 'alabaster-sb-hud';
      rootEl.appendChild(hudContainer);
    }

    var fullBadgeEl = document.createElement('div');
    fullBadgeEl.className = 'alabaster-sb-pill';

    var manualSkipBtn = document.createElement('button');
    manualSkipBtn.type = 'button';
    manualSkipBtn.className = 'alabaster-sb-pill-btn alabaster-sb-manual-skip-btn';
    manualSkipBtn.style.setProperty('color', '#000000', 'important');

    var unskipBtn = document.createElement('button');
    unskipBtn.type = 'button';
    unskipBtn.className = 'alabaster-sb-pill-btn alabaster-sb-manual-skip-btn';
    unskipBtn.style.setProperty('color', '#000000', 'important');

    hudContainer.appendChild(fullBadgeEl);
    hudContainer.appendChild(manualSkipBtn);
    hudContainer.appendChild(unskipBtn);

    function blockHudBubble(el) {
      ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach(function(ev) {
        el.addEventListener(ev, function(e) {
          e.stopPropagation();
        }, false);
      });
    }
    blockHudBubble(hudContainer);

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
        return getCategoryMeta(seg.category).kind === 'full' && cCfg.mode === 'badge';
      }
      if (seg.actionType === 'poi') {
        return getCategoryMeta(seg.category).kind === 'poi';
      }
      var len = Math.max(0, seg.end - seg.start);
      return len >= (Number(config.minDuration) || 0);
    }

    function getEffectiveMode(seg) {
      var cCfg = getCategoryCfg(seg.category);
      if (!cCfg || cCfg.mode === 'off') return 'off';
      if (seg.actionType === 'full') {
        return getCategoryMeta(seg.category).kind === 'full' && cCfg.mode === 'badge' ? 'badge' : 'off';
      }
      if (seg.actionType === 'poi') {
        return getCategoryMeta(seg.category).kind === 'poi' ? cCfg.mode : 'off';
      }
      if (seg.actionType === 'mute') {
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
      var htmlParts = [];
      var count = 0;

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'full') continue;
        var color = getCategoryCfg(seg.category).color;

        if (seg.actionType === 'poi') {
          if (seg.end > seg.start + 0.08) {
            var hsPct = Math.max(0, Math.min(100, (seg.start / dur) * 100));
            var hePct = Math.max(hsPct, Math.min(100, (seg.end / dur) * 100));
            var hwPct = Math.max(0.5, hePct - hsPct);
            htmlParts.push('<div class="alabaster-sb-seek-poi-span" style="left:' + hsPct + '%;width:' + hwPct + '%;background:' + color + ';box-shadow:0 0 8px ' + color + ';"></div>');
          } else {
            var poiPct = Math.max(0, Math.min(100, (seg.start / dur) * 100));
            htmlParts.push('<div class="alabaster-sb-seek-poi" style="left:' + poiPct + '%;background:' + color + ';box-shadow:0 0 8px ' + color + ', 0 0 2px rgba(255,255,255,0.85);"></div>');
          }
          count++;
          continue;
        }

        var sPct = Math.max(0, Math.min(100, (seg.start / dur) * 100));
        var ePct = Math.max(sPct, Math.min(100, (seg.end / dur) * 100));
        var wPct = Math.max(0.35, ePct - sPct);
        if (sPct + wPct > 100) wPct = Math.max(0.2, 100 - sPct);
        htmlParts.push('<div class="alabaster-sb-seek-seg" style="left:' + sPct + '%;width:' + wPct + '%;background:' + color + ';"></div>');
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
      var poiTol = Math.max(0.6, dur * 0.008);

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'full') continue;
        if (seg.actionType === 'poi') {
          if (hoverTime >= seg.start - poiTol && hoverTime <= Math.max(seg.start, seg.end) + poiTol) {
            hit = seg;
            break;
          }
        } else if (hoverTime >= seg.start && hoverTime <= seg.end) {
          hit = seg;
          break;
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
      txt.textContent = hit.actionType === 'poi'
        ? (meta.name + ' (' + formatClock(hit.start) + ')')
        : (meta.name + (hit.actionType === 'mute' ? ' (Mute)' : ''));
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

    var currentNoticeCloseEl = null;

    function hideSkipNotice() {
      if (noticeTimer) {
        clearTimeout(noticeTimer);
        noticeTimer = 0;
      }
      currentNoticeState = null;
      currentNoticeCloseEl = null;
      unskipBtn.classList.remove('is-visible');
      unskipBtn.innerHTML = '';
    }

    unskipBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (!currentNoticeState) return;

      if (evt.target && evt.target.closest && evt.target.closest('.alabaster-sb-pill-btn-close')) {
        hideSkipNotice();
        return;
      }

      if (currentNoticeCloseEl && (evt.clientX || evt.clientY)) {
        var cRect = currentNoticeCloseEl.getBoundingClientRect();
        if (cRect.width > 0 && evt.clientX >= cRect.left && evt.clientX <= cRect.right && evt.clientY >= cRect.top && evt.clientY <= cRect.bottom) {
          hideSkipNotice();
          return;
        }
      }

      var st = currentNoticeState;
      for (var i = 0; i < st.uuids.length; i++) {
        unskippedUUIDs[st.uuids[i]] = true;
      }
      unskipProtectUntil = Date.now() + 2500;
      skipCooldownUntil = Date.now() + 600;
      lastPlaybackTime = st.fromTime;
      seekPlayerTo(st.fromTime);
      hideSkipNotice();
    });

    function showSkipNotice(seg, skippedFromTime, mergedUUIDs) {
      if (!config.enabled || !config.showSkipNotice) return;
      if (noticeTimer) {
        clearTimeout(noticeTimer);
        noticeTimer = 0;
      }
      var meta = getCategoryMeta(seg.category);
      currentNoticeState = {
        seg: seg,
        fromTime: skippedFromTime,
        uuids: mergedUUIDs && mergedUUIDs.length ? mergedUUIDs : [seg.UUID]
      };

      unskipBtn.innerHTML = '';
      unskipBtn.style.setProperty('color', '#000000', 'important');

      var lbl = document.createElement('span');
      lbl.textContent = 'Unskip section: ' + meta.name;
      lbl.style.setProperty('color', '#000000', 'important');

      var closeSpan = createBlackCloseSpan(hideSkipNotice);
      currentNoticeCloseEl = closeSpan;

      unskipBtn.appendChild(lbl);
      unskipBtn.appendChild(closeSpan);
      unskipBtn.classList.add('is-visible');

      noticeTimer = setTimeout(function() {
        noticeTimer = 0;
        hideSkipNotice();
      }, 4500);
    }

    function updateStaticOverlays() {
      if (!config.enabled) {
        fullBadgeEl.classList.remove('is-visible');
        fullBadgeEl.innerHTML = '';
        manualSkipBtn.classList.remove('is-visible');
        manualSkipBtn.innerHTML = '';
        hideSkipNotice();
        return;
      }

      var segs = getActiveOrderedSegments();
      var fullSeg = null;

      for (var i = 0; i < segs.length; i++) {
        var s = segs[i];
        if (s.actionType === 'full' && getEffectiveMode(s) === 'badge' && !fullSeg) {
          fullSeg = s;
          break;
        }
      }

      if (fullSeg) {
        var fMeta = getCategoryMeta(fullSeg.category);
        var fColor = getCategoryCfg(fullSeg.category).color;
        fullBadgeEl.innerHTML = '';
        var fDot = document.createElement('span');
        fDot.className = 'alabaster-sb-dot';
        fDot.style.background = fColor;
        var fText = document.createElement('span');
        fText.className = 'alabaster-sb-pill-text';
        fText.textContent = fMeta.name;
        fullBadgeEl.appendChild(fDot);
        fullBadgeEl.appendChild(fText);
        fullBadgeEl.classList.add('is-visible');
      } else {
        fullBadgeEl.classList.remove('is-visible');
        fullBadgeEl.innerHTML = '';
      }
    }

    var currentManualSeg = null;
    var currentManualCloseEl = null;

    function hideManualSkipButton() {
      currentManualSeg = null;
      currentManualCloseEl = null;
      manualSkipBtn.classList.remove('is-visible');
      manualSkipBtn.removeAttribute('data-uuid');
      manualSkipBtn.innerHTML = '';
    }

    function dismissCurrentManualSkip() {
      if (currentManualSeg) {
        dismissedManualUUIDs[currentManualSeg.UUID] = true;
      }
      hideManualSkipButton();
    }

    manualSkipBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (!currentManualSeg) return;

      if (evt.target && evt.target.closest && evt.target.closest('.alabaster-sb-pill-btn-close')) {
        dismissCurrentManualSkip();
        return;
      }

      if (currentManualCloseEl && (evt.clientX || evt.clientY)) {
        var cRect = currentManualCloseEl.getBoundingClientRect();
        if (cRect.width > 0 && evt.clientX >= cRect.left && evt.clientX <= cRect.right && evt.clientY >= cRect.top && evt.clientY <= cRect.bottom) {
          dismissCurrentManualSkip();
          return;
        }
      }

      var segToSkip = currentManualSeg;
      var fromT = getPlaybackTime();
      justSkippedUntilMap[segToSkip.UUID] = Date.now() + 2600;
      skipCooldownUntil = Date.now() + 650;
      hideManualSkipButton();
      seekPlayerTo(segToSkip.end);
      showSkipNotice(segToSkip, fromT, [segToSkip.UUID]);
    });

    function updateManualSkipOverlay(manualSeg) {
      if (!config.enabled || !config.showManualSkip || !manualSeg || dismissedManualUUIDs[manualSeg.UUID]) {
        hideManualSkipButton();
        return;
      }
      if (manualSkipBtn.getAttribute('data-uuid') === manualSeg.UUID && manualSkipBtn.classList.contains('is-visible')) {
        currentManualSeg = manualSeg;
        return;
      }

      currentManualSeg = manualSeg;
      manualSkipBtn.setAttribute('data-uuid', manualSeg.UUID);
      manualSkipBtn.innerHTML = '';
      manualSkipBtn.style.setProperty('color', '#000000', 'important');

      var mMeta = getCategoryMeta(manualSeg.category);

      var lbl = document.createElement('span');
      lbl.textContent = 'Skip section: ' + mMeta.name;
      lbl.style.setProperty('color', '#000000', 'important');

      var closeSpan = createBlackCloseSpan(dismissCurrentManualSkip);
      currentManualCloseEl = closeSpan;

      manualSkipBtn.appendChild(lbl);
      manualSkipBtn.appendChild(closeSpan);
      manualSkipBtn.classList.add('is-visible');
    }

    function findChainedSkipEnd(firstSeg, segs) {
      var targetEnd = firstSeg.end;
      var uuids = [firstSeg.UUID];
      var changed = true;
      var now = Date.now();
      while (changed) {
        changed = false;
        for (var i = 0; i < segs.length; i++) {
          var cand = segs[i];
          if (cand.actionType !== 'skip') continue;
          var mode = getEffectiveMode(cand);
          if (mode !== 'skip' && mode !== 'skip_once') continue;
          if (unskippedUUIDs[cand.UUID] || skippedOnceUUIDs[cand.UUID]) continue;
          if ((justSkippedUntilMap[cand.UUID] || 0) > now) continue;
          var tailPad = (cand.end - cand.start) < 0.5 ? 0.08 : 0.25;
          if (targetEnd >= cand.start - 0.15 && targetEnd < cand.end - tailPad) {
            targetEnd = cand.end;
            if (uuids.indexOf(cand.UUID) === -1) uuids.push(cand.UUID);
            changed = true;
          }
        }
      }
      return { end: targetEnd, uuids: uuids };
    }

    function evaluatePlayback() {
      updateSeekbarDot();

      if (!config.enabled) {
        releaseSbMuteIfNeeded();
        updateManualSkipOverlay(null);
        return;
      }

      if (window.Alabaster && window.Alabaster._repeatSection && window.Alabaster._repeatSection.active) {
        syncRepeatBlockState();
      }

      var now = Date.now();
      var cur = getPlaybackTime();
      var paused = isPlaybackPaused();
      var seeking = isPlayerSeeking();

      if (!seeking) {
        if (hasEndedInPlayback && cur < 2.0) {
          hasEndedInPlayback = false;
          resetPlaythroughSkipState();
        } else if (cur < 0.8 && (lastPlaybackTime - cur > 1.0 || (lastPlaybackTime >= 0.4 && cur <= 0.05)) && now > unskipProtectUntil) {
          resetPlaythroughSkipState();
        }
        lastPlaybackTime = cur;
      }

      if (!allSegments.length) {
        releaseSbMuteIfNeeded();
        updateManualSkipOverlay(null);
        return;
      }

      var segs = getActiveOrderedSegments();

      for (var r = 0; r < segs.length; r++) {
        var rSeg = segs[r];
        if (cur < rSeg.start - 0.5 && justSkippedUntilMap[rSeg.UUID]) {
          delete justSkippedUntilMap[rSeg.UUID];
        }
      }

      if (!paused && !seeking && currentVideoId && autoJumpedPoiVideoId !== currentVideoId) {
        for (var p = 0; p < segs.length; p++) {
          var pSeg = segs[p];
          if (pSeg.actionType === 'poi' && getEffectiveMode(pSeg) === 'skip') {
            autoJumpedPoiVideoId = currentVideoId;
            if (cur < pSeg.start - 0.5) {
              skipCooldownUntil = now + 650;
              seekPlayerTo(pSeg.start);
              showSkipNotice(pSeg, cur, [pSeg.UUID]);
              return;
            }
            break;
          }
        }
      }

      var manualSeg = null;
      var muteSeg = null;
      var autoSkipSeg = null;

      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        if (seg.actionType === 'poi' || seg.actionType === 'full') continue;
        var tailPad = (seg.end - seg.start) < 0.5 ? 0.08 : 0.25;
        if (cur < seg.start || cur >= seg.end - tailPad) continue;

        var mode = getEffectiveMode(seg);
        if ((mode === 'skip' || mode === 'skip_once') && !autoSkipSeg) {
          if (!unskippedUUIDs[seg.UUID] && !skippedOnceUUIDs[seg.UUID] && (justSkippedUntilMap[seg.UUID] || 0) <= now) {
            autoSkipSeg = seg;
          }
        } else if (mode === 'mute' && !muteSeg) {
          if (!unskippedUUIDs[seg.UUID]) {
            muteSeg = seg;
          }
        } else if (mode === 'manual' && !manualSeg) {
          manualSeg = seg;
        }
      }

      if (autoSkipSeg && !paused && !seeking && now >= skipCooldownUntil) {
        var chain = findChainedSkipEnd(autoSkipSeg, segs);
        for (var u = 0; u < chain.uuids.length; u++) {
          var uid = chain.uuids[u];
          justSkippedUntilMap[uid] = now + 2600;
          var segObj = null;
          for (var k = 0; k < segs.length; k++) {
            if (segs[k].UUID === uid) {
              segObj = segs[k];
              break;
            }
          }
          if (segObj && getEffectiveMode(segObj) === 'skip_once') {
            skippedOnceUUIDs[uid] = true;
          }
        }
        skipCooldownUntil = now + 650;
        releaseSbMuteIfNeeded();
        updateManualSkipOverlay(null);
        seekPlayerTo(chain.end);
        showSkipNotice(autoSkipSeg, cur, chain.uuids);
        return;
      }

      if (muteSeg && !paused && !seeking) {
        if (!sbMutedByUs) {
          userWasMutedBeforeSb = typeof player.muted === 'function' ? Boolean(player.muted()) : Boolean(getVideoEl() && getVideoEl().muted);
          sbMutedByUs = true;
          lastAutoMuteSegmentId = muteSeg.UUID;
          if (!userWasMutedBeforeSb) {
            setSuppressedMute(true);
          }
        } else if (lastAutoMuteSegmentId !== muteSeg.UUID) {
          lastAutoMuteSegmentId = muteSeg.UUID;
          if (!userWasMutedBeforeSb) {
            setSuppressedMute(true);
          }
        }
      } else {
        releaseSbMuteIfNeeded();
      }

      updateManualSkipOverlay(manualSeg);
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
      var actionTypes = ['skip', 'mute'];
      var hasPoi = false;
      var hasFull = false;
      for (var i = 0; i < cats.length; i++) {
        var meta = getCategoryMeta(cats[i]);
        if (meta.kind === 'poi') hasPoi = true;
        else if (meta.kind === 'full') hasFull = true;
      }
      if (hasFull) actionTypes.push('full');
      if (hasPoi) actionTypes.push('poi');
      return 'categories=' + encodeURIComponent(JSON.stringify(cats)) +
             '&actionTypes=' + encodeURIComponent(JSON.stringify(actionTypes));
    }

    function haveAllActiveCategoriesFetched(activeCats) {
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
        renderSeekbarSegments();
        updateStaticOverlays();
        updateStatusUI();
        return;
      }

      if (!forceRefresh && currentVideoId === videoId && cachedByVideo[videoId] && haveAllActiveCategoriesFetched(activeCats)) {
        allSegments = cachedByVideo[videoId];
        hasFetchedOnce = true;
        fetchError = false;
        isFetching = false;
        renderSeekbarSegments();
        updateStaticOverlays();
        updateStatusUI();
        evaluatePlayback();
        return;
      }

      if (fetchAbortCtrl) {
        try { fetchAbortCtrl.abort(); } catch (_) {}
        fetchAbortCtrl = null;
      }

      if (currentVideoId !== videoId) {
        fetchedCategoryMap = {};
        resetPlaythroughSkipState();
      }
      currentVideoId = videoId;
      allSegments = [];
      isFetching = true;
      fetchError = false;
      renderSeekbarSegments();
      updateStaticOverlays();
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
        var norm = normalizeSegments(rawList);
        cachedByVideo[videoId] = norm;
        allSegments = norm;
        renderSeekbarSegments();
        updateStaticOverlays();
        updateStatusUI();
        evaluatePlayback();
      };

      var finishFailure = function() {
        if (currentVideoId !== videoId || config.enabled !== true) return;
        isFetching = false;
        hasFetchedOnce = true;
        fetchError = true;
        allSegments = [];
        renderSeekbarSegments();
        updateStaticOverlays();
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

    var sbAdvancedPanel = document.createElement('div');
    sbAdvancedPanel.className = 'alabaster-settings-panel';

    var sbPanels = [sbMainPanel, sbCategoriesPanel, sbAdvancedPanel];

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

      sbMenuRow.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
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
      back.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        onBack();
      });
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
      row.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        onToggle();
      });
      return {
        row: row,
        sync: function() {
          sw.classList.toggle('is-on', Boolean(getVal()));
        }
      };
    }

    sbMainPanel.appendChild(makeSubheader('SponsorBlock (beta)', function() {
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
    catMenuRow.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      syncCategoriesPanelUI();
      openSettingsPanel(sbCategoriesPanel);
    });
    sbMainPanel.appendChild(catMenuRow);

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
      if (!config.showSkipNotice) hideSkipNotice();
      refreshAllUI();
    });
    sbMainPanel.appendChild(skipNoticeSwitch.row);

    var manualSkipSwitch = makeSwitchRow('Manual skip button', function() {
      return config.showManualSkip;
    }, function() {
      config.showManualSkip = !config.showManualSkip;
      saveConfig(config);
      refreshAllUI();
      evaluatePlayback();
    });
    sbMainPanel.appendChild(manualSkipSwitch.row);

    var advMenuRow = document.createElement('div');
    advMenuRow.className = 'alabaster-settings-item';
    advMenuRow.setAttribute('role', 'button');
    advMenuRow.tabIndex = 0;
    advMenuRow.innerHTML = [
      '<div class="alabaster-settings-item-left"><span class="alabaster-settings-label">Server &amp; filters</span></div>',
      '<div class="alabaster-settings-item-right"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg></div>'
    ].join('');
    advMenuRow.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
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
          updateStaticOverlays();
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
          if (config.enabled && modeSelect.value !== 'off' && !fetchedCategoryMap[cat.id]) {
            var vid = extractVideoId();
            if (vid) {
              fetchSegmentsForVideo(vid, true);
            }
          } else {
            renderSeekbarSegments();
            updateStaticOverlays();
            evaluatePlayback();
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

    sbAdvancedPanel.appendChild(makeSubheader('Server & filters', function() {
      var nextFromInput = sanitizeApiServer(apiInput.value);
      if (nextFromInput !== config.apiServer) {
        config.apiServer = nextFromInput;
        saveConfig(config);
      }
      refreshAllUI();
      openSettingsPanel(sbMainPanel);
    }));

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
      evaluatePlayback();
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
      refreshAllUI();
      renderSeekbarSegments();
      updateStaticOverlays();
      evaluatePlayback();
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

      if (!config.enabled) {
        sbStatusLine.textContent = 'SponsorBlock is off!';
      } else if (activeCats === 0) {
        sbStatusLine.textContent = 'All categories are off!';
      } else if (isFetching) {
        sbStatusLine.textContent = 'Loading SponsorBlock segments...';
      } else if (fetchError) {
        sbStatusLine.textContent = 'Could not reach SponsorBlock server.';
      } else if (hasFetchedOnce) {
        var visibleCount = getActiveOrderedSegments().length;
        sbStatusLine.textContent = visibleCount === 1
          ? '1 active segment on this video.'
          : visibleCount + ' active segments on this video.';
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
          updateStaticOverlays();
        }
      } else {
        if (fetchAbortCtrl) {
          try { fetchAbortCtrl.abort(); } catch (_) {}
          fetchAbortCtrl = null;
        }
        isFetching = false;
        releaseSbMuteIfNeeded();
        renderSeekbarSegments();
        updateStaticOverlays();
        updateManualSkipOverlay(null);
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
        updateStaticOverlays();
        evaluatePlayback();
      }
    };
    window.addEventListener('storage', onStorageChange, false);

    var evalTimer = setInterval(evaluatePlayback, 50);

    var onTimeOrSeek = function() {
      evaluatePlayback();
    };
    var onPlayRestartCheck = function() {
      if (hasEndedInPlayback) {
        var curNow = getPlaybackTime();
        if (curNow < 2.0 || isPlayerSeeking()) {
          hasEndedInPlayback = false;
          resetPlaythroughSkipState();
          lastPlaybackTime = 0;
        }
      }
      evaluatePlayback();
    };
    var onMetaOrDur = function() {
      var vid = extractVideoId();
      if (config.enabled && vid && vid !== currentVideoId) {
        fetchSegmentsForVideo(vid, false);
      } else {
        renderSeekbarSegments();
        updateStaticOverlays();
        evaluatePlayback();
      }
    };
    var onEnded = function() {
      hasEndedInPlayback = true;
      resetPlaythroughSkipState();
      releaseSbMuteIfNeeded();
      updateManualSkipOverlay(null);
      updateSeekbarDot();
    };
    var onVolChange = function() {
      if (!sbMutedByUs) return;
      if (window.Alabaster && Date.now() < (window.Alabaster._suppressVolumePersistUntil || 0)) return;
      sbMutedByUs = false;
      lastAutoMuteSegmentId = '';
    };

    player.on('timeupdate', onTimeOrSeek);
    player.on('seeking', onTimeOrSeek);
    player.on('seeked', onTimeOrSeek);
    player.on('play', onPlayRestartCheck);
    player.on('playing', onPlayRestartCheck);
    player.on('pause', onTimeOrSeek);
    player.on('loadedmetadata', onMetaOrDur);
    player.on('durationchange', onMetaOrDur);
    player.on('ended', onEnded);
    player.on('volumechange', onVolChange);

    player.on('dispose', function() {
      clearInterval(evalTimer);
      if (noticeTimer) clearTimeout(noticeTimer);
      if (fetchAbortCtrl) {
        try { fetchAbortCtrl.abort(); } catch (_) {}
      }
      popupObserver.disconnect();
      if (repeatSeekObserver) repeatSeekObserver.disconnect();
      window.removeEventListener('storage', onStorageChange, false);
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

    refreshAllUI();
    updateStaticOverlays();
    updateManualSkipOverlay(null);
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