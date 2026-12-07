(function() {
  'use strict';

  var DISABLE_KEY = 'disable_share';
  var gmsgSvgCounter = 0;

  function isShareDisabled() {
    try {
      var val = localStorage.getItem(DISABLE_KEY);
      if (!val) return false;
      var norm = String(val).trim().toLowerCase();
      return norm === 'true' || norm === '1' || norm === 'yes';
    } catch (_) {
      return false;
    }
  }

  if (isShareDisabled()) {
    return;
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

  function getVideoTitle(rootEl) {
    var selectors = [
      'meta[name="title"]',
      'meta[property="og:title"]'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el && el.content && el.content.trim()) return el.content.trim();
    }
    if (rootEl) {
      var titleEl = rootEl.querySelector('.vjs-title-bar-title');
      if (titleEl && titleEl.textContent && titleEl.textContent.trim()) {
        return titleEl.textContent.trim();
      }
    }
    return (document.title || '').trim();
  }

  function getVideoThumbnail() {
    var selectors = [
      'meta[property="og:image"]',
      'meta[name="og:image"]',
      'meta[name="twitter:image"]'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el && el.content && el.content.trim()) return el.content.trim();
    }
    var vid = extractVideoId();
    if (vid) return 'https://i.ytimg.com/vi/' + encodeURIComponent(vid) + '/hqdefault.jpg';
    return '';
  }

  function getShareUrl() {
    var vid = extractVideoId();
    if (vid && window.location && window.location.origin && window.location.origin !== 'null') {
      return window.location.origin + '/watch?v=' + encodeURIComponent(vid);
    }
    return window.location.href;
  }

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getEmbedHtml(rootEl) {
    var vid = extractVideoId();
    var embedUrl = (vid && window.location && window.location.origin && window.location.origin !== 'null')
      ? (window.location.origin + '/embed/' + encodeURIComponent(vid))
      : getShareUrl();
    var title = getVideoTitle(rootEl) || 'Video player';
    return '<iframe width="560" height="315" src="' + escapeAttr(embedUrl) + '" title="' + escapeAttr(title) + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function() {
        return true;
      }).catch(function() {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function getFullscreenElement() {
    return document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null;
  }

  function injectStyles() {
    if (document.getElementById('alabaster-share-styles')) return;
    var style = document.createElement('style');
    style.id = 'alabaster-share-styles';
    style.textContent = [
      '.video-js .vjs-alabaster-theater-btn.vjs-control.vjs-button,',
      '.vjs-alabaster-theater-btn.vjs-control.vjs-button {',
      '  display: none !important;',
      '}',
      '.video-js .vjs-alabaster-share-btn, .vjs-alabaster-share-btn {',
      '  width: var(--poke-custom-player-button-size, 36px) !important;',
      '  height: var(--poke-custom-player-button-size, 36px) !important;',
      '  min-width: var(--poke-custom-player-button-size, 36px) !important;',
      '  cursor: pointer !important;',
      '  border-radius: 50% !important;',
      '  background: var(--poke-custom-player-button-bg, transparent) !important;',
      '  background-color: var(--poke-custom-player-button-bg, transparent) !important;',
      '  background-image: none !important;',
      '  border: 1px solid var(--poke-custom-player-button-border, transparent) !important;',
      '  box-shadow: var(--poke-custom-player-button-shadow, none) !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  color: #ffffff !important;',
      '  padding: 0 !important;',
      '}',
      '.alabaster-share-backdrop {',
      '  position: fixed !important;',
      '  inset: 0 !important;',
      '  z-index: 999999 !important;',
      '  display: none !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 16px !important;',
      '  box-sizing: border-box !important;',
      '  background: rgba(0, 0, 0, 0.68) !important;',
      '  pointer-events: auto !important;',
      '  opacity: 0;',
      '  transition: opacity 0.18s ease !important;',
      '}',
      '.alabaster-share-backdrop.is-fullscreen-host {',
      '  position: absolute !important;',
      '  z-index: 49 !important;',
      '}',
      '.alabaster-share-backdrop.is-open {',
      '  display: flex !important;',
      '}',
      '.alabaster-share-backdrop.is-visible {',
      '  opacity: 1 !important;',
      '}',
      '.alabaster-share-modal {',
      '  width: min(528px, 100%) !important;',
      '  max-height: 100% !important;',
      '  overflow-y: auto !important;',
      '  overflow-x: hidden !important;',
      '  background: #212121 !important;',
      '  background-image: none !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.08) !important;',
      '  border-radius: 16px !important;',
      '  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.72) !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  padding: 18px 22px 22px 22px !important;',
      '  box-sizing: border-box !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 18px !important;',
      '  user-select: none !important;',
      '  transform: scale(0.96);',
      '  transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1) !important;',
      '}',
      '.alabaster-share-backdrop.is-visible .alabaster-share-modal {',
      '  transform: scale(1) !important;',
      '}',
      '.alabaster-share-header {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '}',
      '.alabaster-share-header-left {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 8px !important;',
      '  min-width: 0 !important;',
      '}',
      '.alabaster-share-title {',
      '  margin: 0 !important;',
      '  font-size: 16px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.25 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-share-icon-btn {',
      '  width: 34px !important;',
      '  height: 34px !important;',
      '  min-width: 34px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #f1f1f1 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  box-shadow: none !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-icon-btn:hover, .alabaster-share-icon-btn:focus-visible {',
      '  background: #333333 !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-back-btn {',
      '  display: none !important;',
      '  margin-left: -6px !important;',
      '}',
      '.alabaster-share-back-btn.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-share-view {',
      '  display: none !important;',
      '  flex-direction: column !important;',
      '  gap: 18px !important;',
      '  width: 100% !important;',
      '}',
      '.alabaster-share-view.is-active {',
      '  display: flex !important;',
      '}',
      '.alabaster-share-targets-wrap {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '}',
      '.alabaster-share-targets {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: flex-start !important;',
      '  gap: 6px !important;',
      '  overflow-x: auto !important;',
      '  overflow-y: hidden !important;',
      '  padding: 2px !important;',
      '  scrollbar-width: none !important;',
      '  -ms-overflow-style: none !important;',
      '  scroll-behavior: smooth !important;',
      '}',
      '.alabaster-share-targets::-webkit-scrollbar {',
      '  display: none !important;',
      '}',
      '.alabaster-share-target {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: center !important;',
      '  gap: 7px !important;',
      '  width: 74px !important;',
      '  flex: 0 0 auto !important;',
      '  padding: 8px 4px !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 10px !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #f1f1f1 !important;',
      '  text-decoration: none !important;',
      '  cursor: pointer !important;',
      '  box-sizing: border-box !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '  transition: none !important;',
      '  filter: none !important;',
      '}',
      '.alabaster-share-target:hover,',
      '.alabaster-share-target:focus-visible,',
      '.alabaster-share-target:active,',
      '.alabaster-share-target.is-selected {',
      '  background: #303030 !important;',
      '  text-decoration: none !important;',
      '  transform: none !important;',
      '  filter: none !important;',
      '}',
      '.alabaster-share-circle,',
      '.alabaster-share-target:hover .alabaster-share-circle,',
      '.alabaster-share-target:focus-visible .alabaster-share-circle,',
      '.alabaster-share-target:active .alabaster-share-circle {',
      '  width: 58px !important;',
      '  height: 58px !important;',
      '  border-radius: 50% !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  font-size: 26px !important;',
      '  line-height: 1 !important;',
      '  box-sizing: border-box !important;',
      '  transform: none !important;',
      '  transition: none !important;',
      '  filter: none !important;',
      '}',
      '.alabaster-share-circle i,',
      '.alabaster-share-target:hover .alabaster-share-circle i,',
      '.alabaster-share-target:focus-visible .alabaster-share-circle i,',
      '.alabaster-share-target:active .alabaster-share-circle i {',
      '  font-size: 27px !important;',
      '  line-height: 1 !important;',
      '  color: #ffffff !important;',
      '  transform: none !important;',
      '  transition: none !important;',
      '}',
      '.alabaster-share-circle svg,',
      '.alabaster-share-target:hover .alabaster-share-circle svg,',
      '.alabaster-share-target:focus-visible .alabaster-share-circle svg,',
      '.alabaster-share-target:active .alabaster-share-circle svg {',
      '  transform: none !important;',
      '  transition: none !important;',
      '}',
      '.alabaster-share-circle-embed {',
      '  background: #f1f1f1 !important;',
      '  color: #000000 !important;',
      '}',
      '.alabaster-share-circle-embed svg,',
      '.alabaster-share-circle-embed svg polyline,',
      '.alabaster-share-circle-embed svg path {',
      '  color: #000000 !important;',
      '  stroke: #000000 !important;',
      '  fill: none !important;',
      '}',
      '.alabaster-share-circle-pokesocial {',
      '  background: #6364ff !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-whatsapp {',
      '  background: #25d366 !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-x {',
      '  background: #000000 !important;',
      '  color: #ffffff !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '}',
      '.alabaster-share-circle-x.is-twitter {',
      '  background: #1da1f2 !important;',
      '  border-color: transparent !important;',
      '}',
      '.alabaster-share-circle-x svg,',
      '.alabaster-share-circle-x svg path {',
      '  fill: #ffffff !important;',
      '  stroke: none !important;',
      '}',
      '.alabaster-share-circle-reddit {',
      '  background: #ff4500 !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-facebook {',
      '  background: #3b5998 !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-messages {',
      '  background: #ffffff !important;',
      '}',
      '.alabaster-share-circle-messages svg {',
      '  stroke: none !important;',
      '}',
      '.alabaster-share-circle-pinterest {',
      '  background: #bd081c !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-pinterest i,',
      '.alabaster-share-target:hover .alabaster-share-circle-pinterest i {',
      '  font-size: 31px !important;',
      '}',
      '.alabaster-share-circle-linkedin {',
      '  background: #0077b5 !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-email {',
      '  background: #6e6e6e !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-share-circle-email svg,',
      '.alabaster-share-circle-email svg rect,',
      '.alabaster-share-circle-email svg polyline {',
      '  color: #ffffff !important;',
      '  stroke: #ffffff !important;',
      '  fill: none !important;',
      '}',
      '.alabaster-share-target-label {',
      '  font-size: 12px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.2 !important;',
      '  color: #f1f1f1 !important;',
      '  text-align: center !important;',
      '  white-space: nowrap !important;',
      '  max-width: 100% !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.alabaster-share-scroll-btn {',
      '  position: absolute !important;',
      '  top: 20px !important;',
      '  width: 38px !important;',
      '  height: 38px !important;',
      '  border-radius: 50% !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.12) !important;',
      '  background: #2b2b2b !important;',
      '  background-image: none !important;',
      '  color: #ffffff !important;',
      '  display: none !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55) !important;',
      '  z-index: 2 !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-scroll-btn.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-share-scroll-btn:hover, .alabaster-share-scroll-btn:focus-visible {',
      '  background: #3a3a3a !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-scroll-left {',
      '  left: -4px !important;',
      '}',
      '.alabaster-share-scroll-right {',
      '  right: -4px !important;',
      '}',
      '.alabaster-share-copy-box {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 10px !important;',
      '  padding: 6px 6px 6px 14px !important;',
      '  border-radius: 12px !important;',
      '  background: #121212 !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  box-sizing: border-box !important;',
      '  width: 100% !important;',
      '}',
      '.alabaster-share-url-input {',
      '  flex: 1 1 auto !important;',
      '  min-width: 0 !important;',
      '  width: 100% !important;',
      '  height: 34px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif !important;',
      '  font-size: 14px !important;',
      '  font-weight: 400 !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.alabaster-share-copy-btn {',
      '  height: 36px !important;',
      '  min-height: 36px !important;',
      '  padding: 0 18px !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 999px !important;',
      '  background: #ffabcc !important;',
      '  background-color: #ffabcc !important;',
      '  background-image: none !important;',
      '  color: #000000 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif !important;',
      '  font-size: 14px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  white-space: nowrap !important;',
      '  flex-shrink: 0 !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-copy-btn:hover, .alabaster-share-copy-btn:focus-visible, .alabaster-share-copy-btn:active {',
      '  background: #f296bb !important;',
      '  background-color: #f296bb !important;',
      '  color: #000000 !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-embed-textarea {',
      '  width: 100% !important;',
      '  min-height: 112px !important;',
      '  padding: 12px 14px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 12px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  background: #121212 !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;',
      '  font-size: 12.5px !important;',
      '  line-height: 1.45 !important;',
      '  resize: none !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '}',
      '.alabaster-share-embed-actions {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: flex-end !important;',
      '  width: 100% !important;',
      '}',
      '@media (max-width: 520px) {',
      '  .alabaster-share-modal {',
      '    padding: 16px 16px 18px 16px !important;',
      '    gap: 14px !important;',
      '  }',
      '  .alabaster-share-targets {',
      '    gap: 4px !important;',
      '  }',
      '  .alabaster-share-target {',
      '    width: 66px !important;',
      '    padding: 6px 2px !important;',
      '  }',
      '  .alabaster-share-circle,',
      '  .alabaster-share-target:hover .alabaster-share-circle {',
      '    width: 52px !important;',
      '    height: 52px !important;',
      '    font-size: 22px !important;',
      '  }',
      '  .alabaster-share-circle i,',
      '  .alabaster-share-target:hover .alabaster-share-circle i {',
      '    font-size: 23px !important;',
      '  }',
      '  .alabaster-share-circle-pinterest i,',
      '  .alabaster-share-target:hover .alabaster-share-circle-pinterest i {',
      '    font-size: 27px !important;',
      '  }',
      '  .alabaster-share-url-input {',
      '    font-size: 13px !important;',
      '  }',
      '  .alabaster-share-copy-btn {',
      '    height: 32px !important;',
      '    min-height: 32px !important;',
      '    padding: 0 14px !important;',
      '    font-size: 13px !important;',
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

  function attachShareToPlayer(rootEl, player) {
    if (isShareDisabled()) return false;
    var bar = rootEl.querySelector('.vjs-control-bar');
    var settingsBtn = bar ? bar.querySelector('.vjs-alabaster-settings-btn') : null;
    if (!bar || !settingsBtn) return false;
    if (bar._alabasterShareAttached) return true;
    bar._alabasterShareAttached = true;

    injectStyles();

    var isOpen = false;
    var activeView = 'main';
    var copyResetTimer = 0;
    var embedCopyResetTimer = 0;
    var isHoveringX = false;
    var isShiftDown = false;
    var isTwitterEggActive = false;

    var xSvgHtml = '<svg viewBox="0 0 24 24" width="25" height="25" fill="#ffffff" style="display:block;fill:#ffffff!important;stroke:none!important;pointer-events:none;" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="#ffffff" style="fill:#ffffff!important;stroke:none!important;"></path></svg>';
    var twitterIconHtml = '<i class="fa-brands fab fa-twitter" aria-hidden="true"></i>';

    function hideTheaterButton() {
      var theaterBtns = bar.querySelectorAll('.vjs-alabaster-theater-btn.vjs-control.vjs-button');
      for (var i = 0; i < theaterBtns.length; i++) {
        if (theaterBtns[i].style.getPropertyValue('display') !== 'none') {
          theaterBtns[i].style.setProperty('display', 'none', 'important');
        }
      }
    }

    var theaterObserver = new MutationObserver(function() {
      hideTheaterButton();
    });
    theaterObserver.observe(bar, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    });
    hideTheaterButton();

    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'vjs-alabaster-share-btn vjs-control vjs-button';
    shareBtn.setAttribute('aria-label', 'Share');
    shareBtn.setAttribute('title', 'Share');
    shareBtn.setAttribute('aria-haspopup', 'dialog');
    shareBtn.setAttribute('aria-expanded', 'false');
    shareBtn.innerHTML = [
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;">',
      '  <circle cx="18" cy="5" r="3"></circle>',
      '  <circle cx="6" cy="12" r="3"></circle>',
      '  <circle cx="18" cy="19" r="3"></circle>',
      '  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>',
      '  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>',
      '</svg>'
    ].join('');

    function positionShareButton() {
      if (!bar || !shareBtn) return;
      hideTheaterButton();
      var curSettings = bar.querySelector('.vjs-alabaster-settings-btn');
      var curComments = bar.querySelector('.vjs-alabaster-comments-btn');
      var anchor = (curComments && curComments.parentNode === bar) ? curComments : curSettings;
      if (anchor && anchor.parentNode === bar) {
        if (shareBtn.nextSibling !== anchor) {
          bar.insertBefore(shareBtn, anchor);
        }
        if (window.getComputedStyle) {
          var ord = window.getComputedStyle(anchor).order;
          if (ord && ord !== '0' && ord !== 'auto') {
            shareBtn.style.order = ord;
          } else {
            shareBtn.style.removeProperty('order');
          }
        }
      } else if (shareBtn.parentNode !== bar) {
        bar.appendChild(shareBtn);
      }
    }

    positionShareButton();

    var backdrop = document.createElement('div');
    backdrop.className = 'alabaster-share-backdrop';

    var modal = document.createElement('div');
    modal.className = 'alabaster-share-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Share');

    var header = document.createElement('div');
    header.className = 'alabaster-share-header';

    var headerLeft = document.createElement('div');
    headerLeft.className = 'alabaster-share-header-left';

    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'alabaster-share-icon-btn alabaster-share-back-btn';
    backBtn.setAttribute('aria-label', 'Back');
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';

    var titleEl = document.createElement('h3');
    titleEl.className = 'alabaster-share-title';
    titleEl.textContent = 'Share';

    headerLeft.appendChild(backBtn);
    headerLeft.appendChild(titleEl);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'alabaster-share-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close share');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    header.appendChild(headerLeft);
    header.appendChild(closeBtn);

    var mainView = document.createElement('div');
    mainView.className = 'alabaster-share-view is-active';

    var targetsWrap = document.createElement('div');
    targetsWrap.className = 'alabaster-share-targets-wrap';

    var targetsRow = document.createElement('div');
    targetsRow.className = 'alabaster-share-targets';

    var scrollLeftBtn = document.createElement('button');
    scrollLeftBtn.type = 'button';
    scrollLeftBtn.className = 'alabaster-share-scroll-btn alabaster-share-scroll-left';
    scrollLeftBtn.setAttribute('aria-label', 'Scroll left');
    scrollLeftBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';

    var scrollRightBtn = document.createElement('button');
    scrollRightBtn.type = 'button';
    scrollRightBtn.className = 'alabaster-share-scroll-btn alabaster-share-scroll-right';
    scrollRightBtn.setAttribute('aria-label', 'Scroll right');
    scrollRightBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>';

    var embedTargetBtn = document.createElement('button');
    embedTargetBtn.type = 'button';
    embedTargetBtn.className = 'alabaster-share-target';
    embedTargetBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-embed">',
      '  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#000000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;color:#000000!important;stroke:#000000!important;fill:none!important;pointer-events:none;">',
      '    <polyline points="8 7 3 12 8 17" stroke="#000000" style="stroke:#000000!important;fill:none!important;"></polyline>',
      '    <polyline points="16 7 21 12 16 17" stroke="#000000" style="stroke:#000000!important;fill:none!important;"></polyline>',
      '  </svg>',
      '</span>',
      '<span class="alabaster-share-target-label">Embed</span>'
    ].join('');

    var pokesocialBtn = document.createElement('button');
    pokesocialBtn.type = 'button';
    pokesocialBtn.className = 'alabaster-share-target';
    pokesocialBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-pokesocial"><i class="fa-brands fab fa-mastodon" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">PokeSocial</span>'
    ].join('');

    var whatsappBtn = document.createElement('button');
    whatsappBtn.type = 'button';
    whatsappBtn.className = 'alabaster-share-target';
    whatsappBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-whatsapp"><i class="fa-brands fab fa-whatsapp" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">WhatsApp</span>'
    ].join('');

    var xBtn = document.createElement('button');
    xBtn.type = 'button';
    xBtn.className = 'alabaster-share-target';

    var xCircle = document.createElement('span');
    xCircle.className = 'alabaster-share-circle alabaster-share-circle-x';
    xCircle.innerHTML = xSvgHtml;

    var xLabel = document.createElement('span');
    xLabel.className = 'alabaster-share-target-label';
    xLabel.textContent = 'X';

    xBtn.appendChild(xCircle);
    xBtn.appendChild(xLabel);

    var redditBtn = document.createElement('button');
    redditBtn.type = 'button';
    redditBtn.className = 'alabaster-share-target';
    redditBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-reddit"><i class="fa-brands fab fa-reddit-alien" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">Reddit</span>'
    ].join('');

    var facebookBtn = document.createElement('button');
    facebookBtn.type = 'button';
    facebookBtn.className = 'alabaster-share-target';
    facebookBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-facebook"><i class="fa-brands fab fa-facebook-f" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">Facebook</span>'
    ].join('');

    var gmsgId = ++gmsgSvgCounter;
    var gmsgBackId = 'alabaster-gmsg-back-' + gmsgId;
    var gmsgFrontId = 'alabaster-gmsg-front-' + gmsgId;
    var gmsgGlowId = 'alabaster-gmsg-glow-' + gmsgId;
    var messagesBtn = document.createElement('button');
    messagesBtn.type = 'button';
    messagesBtn.className = 'alabaster-share-target';
    messagesBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-messages">',
      '  <svg viewBox="0 0 48 48" width="40" height="40" style="display:block;pointer-events:none;stroke:none!important;" aria-hidden="true">',
      '    <defs>',
      '      <linearGradient id="' + gmsgBackId + '" x1="0%" y1="0%" x2="100%" y2="100%">',
      '        <stop offset="0%" stop-color="#3170f7"></stop>',
      '        <stop offset="100%" stop-color="#1d5be6"></stop>',
      '      </linearGradient>',
      '      <linearGradient id="' + gmsgFrontId + '" x1="50%" y1="0%" x2="50%" y2="100%">',
      '        <stop offset="0%" stop-color="#9aa7ff"></stop>',
      '        <stop offset="48%" stop-color="#3f8dff"></stop>',
      '        <stop offset="100%" stop-color="#1f76ff"></stop>',
      '      </linearGradient>',
      '      <radialGradient id="' + gmsgGlowId + '" cx="58%" cy="10%" r="62%">',
      '        <stop offset="0%" stop-color="#b8c0ff" stop-opacity="0.95"></stop>',
      '        <stop offset="52%" stop-color="#7c96ff" stop-opacity="0.32"></stop>',
      '        <stop offset="100%" stop-color="#2279ff" stop-opacity="0"></stop>',
      '      </radialGradient>',
      '    </defs>',
      '    <rect x="3" y="5" width="35" height="26" rx="13" fill="url(#' + gmsgBackId + ')" style="stroke:none!important;"></rect>',
      '    <path d="M20 11 H30 A13 13 0 0 1 30 37 H26.5 V42.4 A2.1 2.1 0 0 1 23.3 44.1 L11.47 33.81 A13 13 0 0 1 20 11 Z" fill="url(#' + gmsgFrontId + ')" style="stroke:none!important;"></path>',
      '    <path d="M20 11 H30 A13 13 0 0 1 30 37 H26.5 V42.4 A2.1 2.1 0 0 1 23.3 44.1 L11.47 33.81 A13 13 0 0 1 20 11 Z" fill="url(#' + gmsgGlowId + ')" style="stroke:none!important;"></path>',
      '  </svg>',
      '</span>',
      '<span class="alabaster-share-target-label">Messages</span>'
    ].join('');

    var pinterestBtn = document.createElement('button');
    pinterestBtn.type = 'button';
    pinterestBtn.className = 'alabaster-share-target';
    pinterestBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-pinterest"><i class="fa-brands fab fa-pinterest" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">Pinterest</span>'
    ].join('');

    var linkedinBtn = document.createElement('button');
    linkedinBtn.type = 'button';
    linkedinBtn.className = 'alabaster-share-target';
    linkedinBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-linkedin"><i class="fa-brands fab fa-linkedin-in" aria-hidden="true"></i></span>',
      '<span class="alabaster-share-target-label">LinkedIn</span>'
    ].join('');

    var emailBtn = document.createElement('button');
    emailBtn.type = 'button';
    emailBtn.className = 'alabaster-share-target';
    emailBtn.innerHTML = [
      '<span class="alabaster-share-circle alabaster-share-circle-email">',
      '  <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;color:#ffffff!important;stroke:#ffffff!important;fill:none!important;pointer-events:none;">',
      '    <rect x="2" y="4" width="20" height="16" rx="2" stroke="#ffffff" style="stroke:#ffffff!important;fill:none!important;"></rect>',
      '    <polyline points="22 6 12 13 2 6" stroke="#ffffff" style="stroke:#ffffff!important;fill:none!important;"></polyline>',
      '  </svg>',
      '</span>',
      '<span class="alabaster-share-target-label">Email</span>'
    ].join('');

    function openSharePopupUrl(url) {
      if (!url) return;
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    function getShareContext() {
      var shareUrl = getShareUrl();
      var title = getVideoTitle(rootEl);
      var thumb = getVideoThumbnail();
      var textWithUrl = (title ? title + ' ' : '') + shareUrl;
      return {
        url: shareUrl,
        title: title,
        thumb: thumb,
        textWithUrl: textWithUrl
      };
    }

    pokesocialBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://social.poketube.fun/share?text=' + encodeURIComponent(ctx.textWithUrl));
    });

    whatsappBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://api.whatsapp.com/send?text=' + encodeURIComponent(ctx.textWithUrl));
    });

    xBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      var xBase = isTwitterEggActive ? 'https://twitter.com/intent/tweet' : 'https://x.com/intent/tweet';
      openSharePopupUrl(xBase + '?url=' + encodeURIComponent(ctx.url) + (ctx.title ? '&text=' + encodeURIComponent(ctx.title) : ''));
    });

    redditBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://www.reddit.com/submit?url=' + encodeURIComponent(ctx.url) + (ctx.title ? '&title=' + encodeURIComponent(ctx.title) : ''));
    });

    facebookBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(ctx.url));
    });

    messagesBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://messages.google.com/web/share?text=' + encodeURIComponent(ctx.textWithUrl));
    });

    pinterestBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl(
        'https://www.pinterest.com/pin/create/button/?url=' + encodeURIComponent(ctx.url) +
        (ctx.thumb ? '&media=' + encodeURIComponent(ctx.thumb) : '') +
        (ctx.title ? '&description=' + encodeURIComponent(ctx.title) : '')
      );
    });

    linkedinBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      openSharePopupUrl('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(ctx.url));
    });

    emailBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var ctx = getShareContext();
      window.location.href = 'mailto:?subject=' + encodeURIComponent(ctx.title || 'Watch this video') + '&body=' + encodeURIComponent((ctx.title ? ctx.title + '\n' : '') + ctx.url);
    });

    var allTargets = [
      embedTargetBtn,
      pokesocialBtn,
      whatsappBtn,
      xBtn,
      redditBtn,
      facebookBtn,
      messagesBtn,
      pinterestBtn,
      linkedinBtn,
      emailBtn
    ];
    for (var ti = 0; ti < allTargets.length; ti++) {
      (function(tEl) {
        targetsRow.appendChild(tEl);
        tEl.addEventListener('click', function() {
          for (var j = 0; j < allTargets.length; j++) {
            allTargets[j].classList.toggle('is-selected', allTargets[j] === tEl);
          }
        }, false);
      })(allTargets[ti]);
    }

    targetsWrap.appendChild(scrollLeftBtn);
    targetsWrap.appendChild(targetsRow);
    targetsWrap.appendChild(scrollRightBtn);

    var copyBox = document.createElement('div');
    copyBox.className = 'alabaster-share-copy-box';

    var urlInput = document.createElement('input');
    urlInput.type = 'text';
    urlInput.className = 'alabaster-share-url-input';
    urlInput.readOnly = true;
    urlInput.setAttribute('aria-label', 'Video link');

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'alabaster-share-copy-btn';
    copyBtn.style.setProperty('background-color', '#ffabcc', 'important');
    copyBtn.style.setProperty('color', '#000000', 'important');
    copyBtn.textContent = 'Copy';

    copyBox.appendChild(urlInput);
    copyBox.appendChild(copyBtn);

    mainView.appendChild(targetsWrap);
    mainView.appendChild(copyBox);

    var embedView = document.createElement('div');
    embedView.className = 'alabaster-share-view';

    var embedTextarea = document.createElement('textarea');
    embedTextarea.className = 'alabaster-share-embed-textarea';
    embedTextarea.readOnly = true;
    embedTextarea.setAttribute('aria-label', 'Embed code');

    var embedActions = document.createElement('div');
    embedActions.className = 'alabaster-share-embed-actions';

    var embedCopyBtn = document.createElement('button');
    embedCopyBtn.type = 'button';
    embedCopyBtn.className = 'alabaster-share-copy-btn';
    embedCopyBtn.style.setProperty('background-color', '#ffabcc', 'important');
    embedCopyBtn.style.setProperty('color', '#000000', 'important');
    embedCopyBtn.textContent = 'Copy';

    embedActions.appendChild(embedCopyBtn);
    embedView.appendChild(embedTextarea);
    embedView.appendChild(embedActions);

    modal.appendChild(header);
    modal.appendChild(mainView);
    modal.appendChild(embedView);
    backdrop.appendChild(modal);

    function clearSelectedTargets() {
      for (var i = 0; i < allTargets.length; i++) {
        allTargets[i].classList.remove('is-selected');
      }
    }

    function switchtothebirdie() {
      var nextTwitter = Boolean(isOpen && activeView === 'main' && isHoveringX && isShiftDown);
      if (nextTwitter === isTwitterEggActive) return;
      isTwitterEggActive = nextTwitter;
      xCircle.classList.toggle('is-twitter', isTwitterEggActive);
      xCircle.innerHTML = isTwitterEggActive ? twitterIconHtml : xSvgHtml;
      xLabel.textContent = isTwitterEggActive ? 'Twitter' : 'X';
    }

    xBtn.addEventListener('mouseenter', function(evt) {
      isHoveringX = true;
      if (evt && typeof evt.shiftKey === 'boolean') isShiftDown = evt.shiftKey;
      switchtothebirdie();
    }, false);

    xBtn.addEventListener('mousemove', function(evt) {
      if (!isHoveringX) isHoveringX = true;
      if (evt && typeof evt.shiftKey === 'boolean' && evt.shiftKey !== isShiftDown) {
        isShiftDown = evt.shiftKey;
        switchtothebirdie();
      }
    }, false);

    xBtn.addEventListener('mouseleave', function() {
      isHoveringX = false;
      switchtothebirdie();
    }, false);

    function syncScrollButtons() {
      if (!isOpen || activeView !== 'main') {
        scrollLeftBtn.classList.remove('is-visible');
        scrollRightBtn.classList.remove('is-visible');
        return;
      }
      var maxScroll = targetsRow.scrollWidth - targetsRow.clientWidth;
      if (maxScroll <= 4) {
        scrollLeftBtn.classList.remove('is-visible');
        scrollRightBtn.classList.remove('is-visible');
        return;
      }
      scrollLeftBtn.classList.toggle('is-visible', targetsRow.scrollLeft > 4);
      scrollRightBtn.classList.toggle('is-visible', targetsRow.scrollLeft < maxScroll - 4);
    }

    function updateShareFields() {
      urlInput.value = getShareUrl();
      embedTextarea.value = getEmbedHtml(rootEl);
    }

    function setModalView(viewName) {
      activeView = viewName === 'embed' ? 'embed' : 'main';
      if (activeView === 'embed') {
        isHoveringX = false;
        switchtothebirdie();
        titleEl.textContent = 'Embed Video';
        backBtn.classList.add('is-visible');
        mainView.classList.remove('is-active');
        embedView.classList.add('is-active');
        embedTextarea.value = getEmbedHtml(rootEl);
      } else {
        titleEl.textContent = 'Share';
        backBtn.classList.remove('is-visible');
        embedView.classList.remove('is-active');
        mainView.classList.add('is-active');
        syncScrollButtons();
      }
    }

    function isPlayerFullscreen() {
      return Boolean(
        getFullscreenElement() ||
        (typeof player.isFullscreen === 'function' && player.isFullscreen()) ||
        rootEl.classList.contains('vjs-fullscreen')
      );
    }

    function mountBackdropInCurrentHost() {
      var fsEl = getFullscreenElement();
      var useFsHost = Boolean(isPlayerFullscreen());
      var host = useFsHost ? (fsEl || rootEl) : document.body;
      if (!host) return;
      backdrop.classList.toggle('is-fullscreen-host', useFsHost);
      if (backdrop.parentNode !== host) {
        host.appendChild(backdrop);
      }
    }

    function openShareModal() {
      clearSelectedTargets();
      isHoveringX = false;
      isShiftDown = false;
      switchtothebirdie();
      updateShareFields();
      setModalView('main');
      mountBackdropInCurrentHost();

      isOpen = true;
      shareBtn.setAttribute('aria-expanded', 'true');
      backdrop.classList.add('is-open');
      requestAnimationFrame(function() {
        if (!isOpen) return;
        backdrop.classList.add('is-visible');
        syncScrollButtons();
      });
    }

    function closeShareModal() {
      if (!isOpen) return;
      isOpen = false;
      isHoveringX = false;
      isShiftDown = false;
      switchtothebirdie();
      clearSelectedTargets();
      shareBtn.setAttribute('aria-expanded', 'false');
      backdrop.classList.remove('is-visible');
      setTimeout(function() {
        if (!isOpen) {
          backdrop.classList.remove('is-open');
          if (backdrop.parentNode) {
            backdrop.parentNode.removeChild(backdrop);
          }
        }
      }, 190);
    }

    ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
      shareBtn.addEventListener(evName, function(evt) {
        evt.stopPropagation();
      }, false);
    });

    shareBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (isOpen) closeShareModal();
      else openShareModal();
    });

    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
      backdrop.addEventListener(evName, function(evt) {
        evt.stopPropagation();
      }, false);
    });

    ['keydown', 'keyup', 'keypress'].forEach(function(evName) {
      backdrop.addEventListener(evName, function(evt) {
        if (evt.key !== 'Escape') {
          evt.stopPropagation();
        }
      }, false);
    });

    backdrop.addEventListener('click', function(evt) {
      evt.stopPropagation();
      if (evt.target === backdrop) {
        closeShareModal();
      }
    });

    closeBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      closeShareModal();
    });

    backBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      setModalView('main');
    });

    embedTargetBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      setModalView('embed');
    });

    scrollLeftBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      targetsRow.scrollBy({ left: -200, behavior: 'smooth' });
    });

    scrollRightBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      targetsRow.scrollBy({ left: 200, behavior: 'smooth' });
    });

    targetsRow.addEventListener('scroll', syncScrollButtons, false);

    urlInput.addEventListener('click', function() {
      urlInput.select();
    });

    embedTextarea.addEventListener('click', function() {
      embedTextarea.select();
    });

    copyBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var text = urlInput.value || getShareUrl();
      urlInput.select();
      copyTextToClipboard(text).then(function() {
        if (copyResetTimer) clearTimeout(copyResetTimer);
        copyBtn.textContent = 'Copied';
        copyResetTimer = setTimeout(function() {
          copyResetTimer = 0;
          copyBtn.textContent = 'Copy';
        }, 2000);
      });
    });

    embedCopyBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var text = embedTextarea.value || getEmbedHtml(rootEl);
      embedTextarea.select();
      copyTextToClipboard(text).then(function() {
        if (embedCopyResetTimer) clearTimeout(embedCopyResetTimer);
        embedCopyBtn.textContent = 'Copied';
        embedCopyResetTimer = setTimeout(function() {
          embedCopyResetTimer = 0;
          embedCopyBtn.textContent = 'Copy';
        }, 2000);
      });
    });

    var onFullscreenOrResize = function() {
      positionShareButton();
      if (isOpen) {
        mountBackdropInCurrentHost();
        syncScrollButtons();
      }
    };

    var onWindowShiftKeyDown = function(evt) {
      if (!isOpen) return;
      if (evt.key === 'Shift' || evt.shiftKey) {
        isShiftDown = true;
        switchtothebirdie();
      }
    };

    var onWindowShiftKeyUp = function(evt) {
      if (evt.key === 'Shift' || !evt.shiftKey) {
        isShiftDown = false;
        switchtothebirdie();
      }
    };

    var onWindowBlur = function() {
      isShiftDown = false;
      isHoveringX = false;
      switchtothebirdie();
    };

    var onDocKeyDown = function(evt) {
      if (!isOpen) return;
      if (evt.key === 'Escape') {
        evt.preventDefault();
        evt.stopPropagation();
        closeShareModal();
      }
    };

    player.on('fullscreenchange', onFullscreenOrResize);
    document.addEventListener('fullscreenchange', onFullscreenOrResize, false);
    document.addEventListener('webkitfullscreenchange', onFullscreenOrResize, false);
    document.addEventListener('mozfullscreenchange', onFullscreenOrResize, false);
    window.addEventListener('resize', onFullscreenOrResize, false);
    window.addEventListener('keydown', onWindowShiftKeyDown, true);
    window.addEventListener('keyup', onWindowShiftKeyUp, true);
    window.addEventListener('blur', onWindowBlur, false);
    document.addEventListener('keydown', onDocKeyDown, true);

    player.on('dispose', function() {
      if (copyResetTimer) clearTimeout(copyResetTimer);
      if (embedCopyResetTimer) clearTimeout(embedCopyResetTimer);
      theaterObserver.disconnect();
      closeShareModal();
      document.removeEventListener('fullscreenchange', onFullscreenOrResize, false);
      document.removeEventListener('webkitfullscreenchange', onFullscreenOrResize, false);
      document.removeEventListener('mozfullscreenchange', onFullscreenOrResize, false);
      window.removeEventListener('resize', onFullscreenOrResize, false);
      window.removeEventListener('keydown', onWindowShiftKeyDown, true);
      window.removeEventListener('keyup', onWindowShiftKeyUp, true);
      window.removeEventListener('blur', onWindowBlur, false);
      document.removeEventListener('keydown', onDocKeyDown, true);
      if (shareBtn.parentNode) shareBtn.parentNode.removeChild(shareBtn);
      bar._alabasterShareAttached = false;
    });

    if (window.Alabaster) {
      window.Alabaster.Share = {
        open: openShareModal,
        close: closeShareModal,
        isOpen: function() { return isOpen; },
        switchtothebirdie: switchtothebirdie
      };
    }

    return true;
  }

  function tryInit() {
    if (isShareDisabled()) return;
    var roots = document.querySelectorAll('.video-js');
    for (var i = 0; i < roots.length; i++) {
      var rootEl = roots[i];
      var bar = rootEl.querySelector('.vjs-control-bar');
      if (!bar || bar._alabasterShareAttached) continue;
      if (!bar.querySelector('.vjs-alabaster-settings-btn')) continue;
      var player = findPlayerForRoot(rootEl);
      if (!player) continue;
      if (window.SyncLevel && window.SyncLevel.error === 'UNSUPPORTED_BROWSER') continue;
      attachShareToPlayer(rootEl, player);
    }
  }

  function startWatcher() {
    if (isShareDisabled()) return;
    tryInit();
    var attempts = 0;
    var pollId = setInterval(function() {
      if (isShareDisabled()) {
        clearInterval(pollId);
        return;
      }
      attempts++;
      tryInit();
      var bar = document.querySelector('.video-js .vjs-control-bar');
      if ((bar && bar._alabasterShareAttached) || attempts >= 120) {
        clearInterval(pollId);
      }
    }, 150);

    if (typeof window.MutationObserver === 'function') {
      var obsTarget = document.documentElement || document.body;
      if (obsTarget) {
        var domObs = new MutationObserver(function() {
          if (isShareDisabled()) {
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