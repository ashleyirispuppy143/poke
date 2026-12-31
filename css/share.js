(function() {
  'use strict';

  var DISABLE_KEY = 'disable_alabaster_share';
  var gmsgIdCounter = 0;
  var watchUrlStartParam = NaN;
  var watchUrlStartApplied = false;
  var VALID_EMBED_TYPES = {
    novideo: true,
    legacy: true,
    n: true
  };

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

  function findClosest(node, selector) {
    if (!node) return null;
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || typeof el.closest !== 'function') return null;
    return el.closest(selector);
  }

  function detectPageMode() {
    var path = (window.location && window.location.pathname) ? window.location.pathname : '';
    if (document.getElementById('sharePlaylistBtn') || document.querySelector('.poke-playlist-shell')) {
      return 'playlist';
    }
    if (/^\/playlists?(?:\/|$)/i.test(path)) {
      return 'playlist';
    }
    if (/^\/search(?:\/|$)/i.test(path)) {
      return 'search';
    }
    if (document.querySelector('[data-search-share]') || document.querySelector('.results-list')) {
      return 'search';
    }
    if (/^\/(?:watch|embed|v|shorts)(?:\/|$)/i.test(path)) {
      return 'watch';
    }
    if (document.querySelector('.video-js')) {
      return 'watch';
    }
    return 'watch';
  }

  function isPlaylistUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      var parsed = new URL(url, window.location.origin);
      if (/^\/playlists?(?:\/|$)/i.test(parsed.pathname)) return true;
      if (parsed.searchParams.has('list') && !parsed.searchParams.has('v')) return true;
    } catch (_) {
      if (/\/playlists?(?:[/?#]|$)/i.test(url)) return true;
      if (/[?&]list=/.test(url) && !/[?&]v=/.test(url)) return true;
    }
    return false;
  }

  function isWatchUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      var parsed = new URL(url, window.location.origin);
      return /^\/watch(?:\/|$)/i.test(parsed.pathname);
    } catch (_) {
      return /\/watch(?:[/?#]|$)/i.test(url);
    }
  }

  function extractVideoIdFromString(val) {
    if (!val || typeof val !== 'string') return '';
    var trimmed = val.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    var m = trimmed.match(/[?&](?:v|id)=([a-zA-Z0-9_-]{11})/) ||
      trimmed.match(/\/(?:watch|embed|v|shorts)\/([a-zA-Z0-9_-]{11})/) ||
      trimmed.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
    return (m && m[1]) ? m[1] : '';
  }

  function extractPlaylistIdFromString(val) {
    if (!val || typeof val !== 'string') return '';
    var trimmed = val.trim();
    var m = trimmed.match(/[?&]list=([^&#]+)/) || trimmed.match(/\/playlists?\/([^/?#]+)/i);
    if (m && m[1]) {
      try {
        return decodeURIComponent(m[1]);
      } catch (_) {
        return m[1];
      }
    }
    if (/^[a-zA-Z0-9_-]+$/.test(trimmed)) return trimmed;
    return '';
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

  function extractPlaylistId() {
    try {
      var qs = new URLSearchParams(window.location.search);
      var qList = (qs.get('list') || qs.get('p') || qs.get('id') || '').trim();
      if (qList) return qList;

      var pathMatch = (window.location.pathname || '').match(/\/playlists?\/([^/?#]+)/i);
      if (pathMatch && pathMatch[1]) return decodeURIComponent(pathMatch[1]);

      var heroBtn = document.getElementById('sharePlaylistBtn');
      if (heroBtn) {
        var attrId = (heroBtn.getAttribute('data-playlist-id') || '').trim();
        if (attrId) return attrId;
      }

      var ytLink = document.querySelector('a[href*="youtube.com/playlist?list="]');
      if (ytLink) {
        var href = ytLink.getAttribute('href') || '';
        var lm = href.match(/[?&]list=([^&#]+)/);
        if (lm && lm[1]) return decodeURIComponent(lm[1]);
      }
    } catch (_) {}
    return '';
  }

  function getPlaylistFirstVideoId() {
    var heroLink = document.querySelector('.poke-hero-thumb-link[href]');
    if (heroLink) {
      var heroVid = extractVideoIdFromString(heroLink.getAttribute('href'));
      if (heroVid) return heroVid;
    }
    var firstRowBtn = document.querySelector('[data-copy-video]');
    if (firstRowBtn) {
      var rowVid = extractVideoIdFromString(firstRowBtn.getAttribute('data-copy-video'));
      if (rowVid) return rowVid;
    }
    var firstRowLink = document.querySelector('.poke-playlist-videos a[href*="/watch"]');
    if (firstRowLink) {
      var linkVid = extractVideoIdFromString(firstRowLink.getAttribute('href'));
      if (linkVid) return linkVid;
    }
    return extractVideoId();
  }

  function parseTimestampSeconds(raw) {
    if (raw === null || raw === undefined) return NaN;
    var str = String(raw).trim();
    if (!str) return NaN;

    if (/^\d+(?:\.\d+)?s?$/i.test(str)) {
      return Math.floor(parseFloat(str));
    }

    var hmsMatch = str.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
    if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
      var hVal = parseInt(hmsMatch[1] || '0', 10);
      var mVal = parseInt(hmsMatch[2] || '0', 10);
      var sVal = parseInt(hmsMatch[3] || '0', 10);
      return hVal * 3600 + mVal * 60 + sVal;
    }

    var parts = str.split(':');
    if (parts.length >= 2 && parts.length <= 3) {
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!/^\d+$/.test(part)) return NaN;
        var num = parseInt(part, 10);
        if (i > 0 && num >= 60) return NaN;
        total = total * 60 + num;
      }
      return isFinite(total) ? total : NaN;
    }

    return NaN;
  }

  function formatTimestampClock(seconds) {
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

  function getStartTimeFromUrl() {
    try {
      var qs = new URLSearchParams(window.location.search);
      var raw = qs.get('t') || qs.get('start') || '';
      if (!raw) return NaN;
      var secs = parseTimestampSeconds(raw);
      return (!isNaN(secs) && isFinite(secs) && secs > 0) ? secs : NaN;
    } catch (_) {
      return NaN;
    }
  }

  function removeStartTimeFromUrl() {
    try {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var u = new URL(window.location.href);
      var changed = false;
      if (u.searchParams.has('t')) {
        u.searchParams.delete('t');
        changed = true;
      }
      if (u.searchParams.has('start')) {
        u.searchParams.delete('start');
        changed = true;
      }
      if (changed) {
        var nextUrl = u.pathname + (u.search ? u.search : '') + (u.hash ? u.hash : '');
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    } catch (_) {}
  }

  function getQualityFromUrl() {
    try {
      var qs = new URLSearchParams(window.location.search);
      var q = (qs.get('quality') || '').trim();
      return q;
    } catch (_) {
      return '';
    }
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

  function getPlaylistTitle() {
    var heroTitle = document.querySelector('.poke-hero-title');
    if (heroTitle && heroTitle.textContent && heroTitle.textContent.trim()) {
      return heroTitle.textContent.trim();
    }
    return getVideoTitle(null);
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

  function getPlaylistThumbnail() {
    var heroImg = document.querySelector('.poke-hero-thumb-link img');
    if (heroImg && heroImg.src) return heroImg.src;
    var thumb = getVideoThumbnail();
    if (thumb) {
      try {
        return new URL(thumb, window.location.href).toString();
      } catch (_) {
        return thumb;
      }
    }
    var firstVid = getPlaylistFirstVideoId();
    if (firstVid) return 'https://i.ytimg.com/vi/' + encodeURIComponent(firstVid) + '/hqdefault.jpg';
    return '';
  }

  function appendQueryParam(baseUrl, key, value) {
    if (!baseUrl) return baseUrl;
    var hashIdx = baseUrl.indexOf('#');
    var beforeHash = hashIdx !== -1 ? baseUrl.slice(0, hashIdx) : baseUrl;
    var hashPart = hashIdx !== -1 ? baseUrl.slice(hashIdx) : '';
    var sep = beforeHash.indexOf('?') !== -1 ? '&' : '?';
    return beforeHash + sep + encodeURIComponent(key) + '=' + encodeURIComponent(value) + hashPart;
  }

  function appendStartTimeParam(baseUrl, startAtSeconds) {
    if (typeof startAtSeconds === 'number' && !isNaN(startAtSeconds) && isFinite(startAtSeconds) && startAtSeconds >= 0) {
      return appendQueryParam(baseUrl, 't', String(Math.floor(startAtSeconds)));
    }
    return baseUrl;
  }

  function appendEmbedTypeParam(baseUrl, embedType) {
    if (!baseUrl || !embedType || typeof embedType !== 'string') return baseUrl;
    var normalized = embedType.trim().toLowerCase();
    if (!VALID_EMBED_TYPES[normalized]) return baseUrl;
    if (!isWatchUrl(baseUrl) || isPlaylistUrl(baseUrl)) return baseUrl;
    return appendQueryParam(baseUrl, 'p', normalized);
  }

  function buildShareUrl(startAtSeconds, embedType) {
    var vid = extractVideoId();
    var quality = getQualityFromUrl();
    var baseUrl = '';
    if (vid && window.location && window.location.origin && window.location.origin !== 'null') {
      baseUrl = window.location.origin + '/watch?v=' + encodeURIComponent(vid);
      if (quality) {
        baseUrl += '&quality=' + encodeURIComponent(quality);
      }
    } else {
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete('t');
        u.searchParams.delete('start');
        u.searchParams.delete('p');
        baseUrl = u.toString();
      } catch (_) {
        baseUrl = window.location.href;
      }
    }

    baseUrl = appendStartTimeParam(baseUrl, startAtSeconds);
    return appendEmbedTypeParam(baseUrl, embedType);
  }

  function buildPlaylistShareUrl() {
    var listId = extractPlaylistId();
    var baseUrl = '';
    if (listId && window.location && window.location.origin && window.location.origin !== 'null') {
      try {
        var current = new URL(window.location.href);
        current.searchParams.delete('t');
        current.searchParams.delete('start');
        baseUrl = current.toString();
      } catch (_) {
        baseUrl = window.location.origin + '/playlist?list=' + encodeURIComponent(listId);
      }
    } else {
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete('t');
        u.searchParams.delete('start');
        baseUrl = u.toString();
      } catch (_) {
        baseUrl = window.location.href;
      }
    }

    return baseUrl;
  }

  function buildPlaylistShareUrlById(playlistId, relHref) {
    if (playlistId && window.location && window.location.origin && window.location.origin !== 'null') {
      return window.location.origin + '/playlist?list=' + encodeURIComponent(playlistId);
    }
    if (relHref) {
      try {
        var u = new URL(relHref, window.location.origin);
        u.searchParams.delete('t');
        u.searchParams.delete('start');
        return u.toString();
      } catch (_) {
        return (window.location.origin || '') + relHref;
      }
    }
    return buildPlaylistShareUrl();
  }

  function buildVideoShareUrlById(videoId, relHref, startAtSeconds, embedType) {
    var baseUrl = '';
    if (videoId && window.location && window.location.origin && window.location.origin !== 'null') {
      baseUrl = window.location.origin + '/watch?v=' + encodeURIComponent(videoId);
    } else if (relHref) {
      try {
        var u = new URL(relHref, window.location.origin);
        u.searchParams.delete('t');
        u.searchParams.delete('start');
        u.searchParams.delete('p');
        baseUrl = u.toString();
      } catch (_) {
        baseUrl = (window.location.origin || '') + relHref;
      }
    } else {
      baseUrl = window.location.href;
    }

    baseUrl = appendStartTimeParam(baseUrl, startAtSeconds);
    return appendEmbedTypeParam(baseUrl, embedType);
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

  function mountStandaloneBackdrop(backdropEl) {
    if (!document.body) return;
    var existing = document.body.querySelectorAll('.alabaster-share-backdrop');
    for (var i = 0; i < existing.length; i++) {
      if (existing[i] !== backdropEl && existing[i].parentNode) {
        existing[i].parentNode.removeChild(existing[i]);
      }
    }
    backdropEl.classList.remove('is-fullscreen-host');
    if (backdropEl.parentNode !== document.body) {
      document.body.appendChild(backdropEl);
    }
  }

  function focusElementSafe(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (_) {
      try { el.focus(); } catch (_) {}
    }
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
      '.video-js .vjs-control-bar .alabaster-right-controls-pill .vjs-alabaster-share-btn {',
      '  width: 44px !important;',
      '  min-width: 44px !important;',
      '  height: calc(var(--poke-custom-player-button-size, 42px) - 6px) !important;',
      '  border-radius: 999px !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  border: 0 !important;',
      '  box-shadow: none !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '}',
      '.video-js .vjs-control-bar .alabaster-right-controls-pill .vjs-alabaster-share-btn:hover {',
      '  background: rgba(255, 255, 255, 0.14) !important;',
      '  background-color: rgba(255, 255, 255, 0.14) !important;',
      '  border: 0 !important;',
      '  box-shadow: none !important;',
      '}',
      '@media (max-width: 640px) {',
      '  .video-js .vjs-alabaster-share-btn, .vjs-alabaster-share-btn {',
      '    width: var(--poke-custom-player-button-size-mobile, 36px) !important;',
      '    height: var(--poke-custom-player-button-size-mobile, 36px) !important;',
      '    min-width: var(--poke-custom-player-button-size-mobile, 36px) !important;',
      '  }',
      '  .video-js .vjs-control-bar .alabaster-right-controls-pill .vjs-alabaster-share-btn {',
      '    width: 34px !important;',
      '    min-width: 34px !important;',
      '    height: calc(var(--poke-custom-player-button-size-mobile, 36px) - 4px) !important;',
      '  }',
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
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  padding: 18px 22px 18px 22px !important;',
      '  box-sizing: border-box !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 16px !important;',
      '  user-select: none !important;',
      '  outline: none !important;',
      '  transform: scale(0.96);',
      '  transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1) !important;',
      '}',
      '.alabaster-share-backdrop.is-visible .alabaster-share-modal {',
      '  transform: scale(1) !important;',
      '}',
      '.alabaster-share-modal.alabaster-share-modal-playlist .alabaster-share-target-embed,',
      '.alabaster-share-modal.alabaster-share-modal-playlist .alabaster-share-start-row,',
      '.alabaster-share-modal.alabaster-share-modal-playlist .alabaster-share-embed-group,',
      'body[data-poke-share-target="playlist"] .alabaster-share-modal .alabaster-share-target-embed,',
      'body[data-poke-share-target="playlist"] .alabaster-share-modal .alabaster-share-start-row,',
      'body[data-poke-share-target="playlist"] .alabaster-share-modal .alabaster-share-embed-group {',
      '  display: none !important;',
      '}',
      '.alabaster-share-header {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '}',
      '.alabaster-share-title {',
      '  margin: 0 !important;',
      '  font-size: 16px !important;',
      '  font-weight: 700 !important;',
      '  font-stretch: extra-expanded !important;',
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
      '  transition: none !important;',
      '}',
      '.alabaster-share-icon-btn:hover, .alabaster-share-icon-btn:focus-visible, .alabaster-share-icon-btn:active {',
      '  background: #333333 !important;',
      '  outline: none !important;',
      '  transform: none !important;',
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
      '  gap: 8px !important;',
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
      '}',
      '.alabaster-share-target:hover,',
      '.alabaster-share-target:focus-visible,',
      '.alabaster-share-target:active,',
      '.alabaster-share-target.is-selected {',
      '  background: #303030 !important;',
      '  text-decoration: none !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-circle,',
      '.alabaster-share-target:hover .alabaster-share-circle,',
      '.alabaster-share-target:active .alabaster-share-circle,',
      '.alabaster-share-target:focus-visible .alabaster-share-circle {',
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
      '  filter: none !important;',
      '  transition: none !important;',
      '}',
      '.alabaster-share-circle i,',
      '.alabaster-share-circle svg {',
      '  transform: none !important;',
      '  transition: none !important;',
      '}',
      '.alabaster-share-circle i {',
      '  font-size: 27px !important;',
      '  line-height: 1 !important;',
      '  color: #ffffff !important;',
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
      '  overflow: hidden !important;',
      '  padding: 0 !important;',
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
      '.alabaster-share-circle-pinterest i {',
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
      '  font-stretch: extra-expanded !important;',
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
      '  transition: none !important;',
      '}',
      '.alabaster-share-scroll-btn.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-share-scroll-btn:hover, .alabaster-share-scroll-btn:focus-visible, .alabaster-share-scroll-btn:active {',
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
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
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
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  font-size: 14px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  white-space: nowrap !important;',
      '  flex-shrink: 0 !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '  transition: none !important;',
      '}',
      '.alabaster-share-copy-btn:hover, .alabaster-share-copy-btn:focus-visible, .alabaster-share-copy-btn:active {',
      '  background: #f296bb !important;',
      '  background-color: #f296bb !important;',
      '  color: #000000 !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-start-row {',
      '  display: flex !important;',
      '  align-items: flex-end !important;',
      '  justify-content: space-between !important;',
      '  flex-wrap: wrap !important;',
      '  gap: 12px 16px !important;',
      '  padding-top: 14px !important;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.12) !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-share-start-group {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 10px !important;',
      '  min-height: 36px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-share-start-label {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 10px !important;',
      '  cursor: pointer !important;',
      '  font-size: 14px !important;',
      '  font-weight: 400 !important;',
      '  color: #f1f1f1 !important;',
      '  margin: 0 !important;',
      '}',
      '.alabaster-share-start-checkbox {',
      '  width: 18px !important;',
      '  height: 18px !important;',
      '  margin: 0 !important;',
      '  cursor: pointer !important;',
      '  accent-color: #ffabcc !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-share-start-input {',
      '  width: 78px !important;',
      '  height: 28px !important;',
      '  padding: 0 6px !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-bottom: 1px solid transparent !important;',
      '  border-radius: 0 !important;',
      '  background: transparent !important;',
      '  color: #888888 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  font-size: 14px !important;',
      '  font-weight: 400 !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-share-start-input.is-enabled {',
      '  color: #f1f1f1 !important;',
      '  border-bottom-color: rgba(255, 255, 255, 0.35) !important;',
      '}',
      '.alabaster-share-start-input.is-enabled:focus {',
      '  border-bottom-color: #ffabcc !important;',
      '}',
      '.alabaster-share-embed-group {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: flex-start !important;',
      '  gap: 5px !important;',
      '  margin-left: auto !important;',
      '  min-width: 0 !important;',
      '  max-width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-share-embed-label {',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.2 !important;',
      '  color: #aaaaaa !important;',
      '  margin: 0 !important;',
      '  padding-left: 2px !important;',
      '  white-space: nowrap !important;',
      '  cursor: pointer !important;',
      '}',
      '.alabaster-share-dropdown {',
      '  position: relative !important;',
      '  display: inline-flex !important;',
      '  width: 196px !important;',
      '  max-width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-share-dropdown-btn {',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  min-height: 36px !important;',
      '  padding: 0 10px 0 12px !important;',
      '  margin: 0 !important;',
      '  border-radius: 12px !important;',
      '  background: #121212 !important;',
      '  background-color: #121212 !important;',
      '  background-image: none !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.2 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 8px !important;',
      '  cursor: pointer !important;',
      '  box-sizing: border-box !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '  transition: border-color 0.14s ease, background-color 0.14s ease !important;',
      '}',
      '.alabaster-share-dropdown-btn:hover {',
      '  background: #1a1a1a !important;',
      '  background-color: #1a1a1a !important;',
      '  border-color: rgba(255, 255, 255, 0.28) !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-dropdown-btn.has-selection {',
      '  border-color: rgba(255, 171, 204, 0.45) !important;',
      '}',
      '.alabaster-share-dropdown-btn:focus-visible,',
      '.alabaster-share-dropdown.is-open .alabaster-share-dropdown-btn {',
      '  background: #181818 !important;',
      '  background-color: #181818 !important;',
      '  border-color: #ffabcc !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-dropdown-value {',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  white-space: nowrap !important;',
      '  min-width: 0 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-share-dropdown-caret {',
      '  flex-shrink: 0 !important;',
      '  color: #aaaaaa !important;',
      '  stroke: currentColor !important;',
      '  fill: none !important;',
      '  transform: rotate(0deg) !important;',
      '  transition: transform 0.14s ease, color 0.14s ease !important;',
      '}',
      '.alabaster-share-dropdown-btn:hover .alabaster-share-dropdown-caret,',
      '.alabaster-share-dropdown.is-open .alabaster-share-dropdown-caret {',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-share-dropdown.is-open .alabaster-share-dropdown-caret {',
      '  transform: rotate(180deg) !important;',
      '}',
      '.alabaster-share-dropdown-menu {',
      '  position: absolute !important;',
      '  bottom: calc(100% + 6px) !important;',
      '  right: 0 !important;',
      '  min-width: 100% !important;',
      '  width: max-content !important;',
      '  max-width: 240px !important;',
      '  padding: 6px !important;',
      '  margin: 0 !important;',
      '  background: #282828 !important;',
      '  background-color: #282828 !important;',
      '  background-image: none !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.14) !important;',
      '  border-radius: 12px !important;',
      '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65) !important;',
      '  box-sizing: border-box !important;',
      '  display: none !important;',
      '  flex-direction: column !important;',
      '  gap: 2px !important;',
      '  z-index: 20 !important;',
      '}',
      '.alabaster-share-dropdown.is-open .alabaster-share-dropdown-menu {',
      '  display: flex !important;',
      '}',
      '.alabaster-share-dropdown-item {',
      '  width: 100% !important;',
      '  min-height: 34px !important;',
      '  padding: 7px 10px !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 8px !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  background-image: none !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.25 !important;',
      '  text-align: left !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 12px !important;',
      '  cursor: pointer !important;',
      '  white-space: nowrap !important;',
      '  box-sizing: border-box !important;',
      '  box-shadow: none !important;',
      '  outline: none !important;',
      '  transform: none !important;',
      '  transition: background-color 0.12s ease !important;',
      '}',
      '.alabaster-share-dropdown-item:hover,',
      '.alabaster-share-dropdown-item:focus-visible {',
      '  background: #383838 !important;',
      '  background-color: #383838 !important;',
      '  transform: none !important;',
      '}',
      '.alabaster-share-dropdown-item.is-selected {',
      '  background: rgba(255, 171, 204, 0.14) !important;',
      '  background-color: rgba(255, 171, 204, 0.14) !important;',
      '  color: #ffabcc !important;',
      '  font-weight: 600 !important;',
      '}',
      '.alabaster-share-dropdown-item.is-selected:hover,',
      '.alabaster-share-dropdown-item.is-selected:focus-visible {',
      '  background: rgba(255, 171, 204, 0.22) !important;',
      '  background-color: rgba(255, 171, 204, 0.22) !important;',
      '}',
      '.alabaster-share-dropdown-item-text {',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  white-space: nowrap !important;',
      '}',
      '.alabaster-share-dropdown-check {',
      '  flex-shrink: 0 !important;',
      '  opacity: 0 !important;',
      '  color: #ffabcc !important;',
      '  stroke: #ffabcc !important;',
      '  fill: none !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-share-dropdown-item.is-selected .alabaster-share-dropdown-check {',
      '  opacity: 1 !important;',
      '}',
      '@media (max-width: 520px) {',
      '  .alabaster-share-modal {',
      '    padding: 16px 16px 16px 16px !important;',
      '    gap: 14px !important;',
      '  }',
      '  .alabaster-share-target {',
      '    width: 66px !important;',
      '    padding: 6px 2px !important;',
      '  }',
      '  .alabaster-share-circle,',
      '  .alabaster-share-target:hover .alabaster-share-circle,',
      '  .alabaster-share-target:active .alabaster-share-circle,',
      '  .alabaster-share-target:focus-visible .alabaster-share-circle {',
      '    width: 52px !important;',
      '    height: 52px !important;',
      '    font-size: 22px !important;',
      '  }',
      '  .alabaster-share-circle i {',
      '    font-size: 23px !important;',
      '  }',
      '  .alabaster-share-circle-pinterest i {',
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
      '}',
      '@media (max-width: 440px) {',
      '  .alabaster-share-embed-group {',
      '    margin-left: 0 !important;',
      '    width: 100% !important;',
      '  }',
      '  .alabaster-share-dropdown {',
      '    width: 100% !important;',
      '  }',
      '  .alabaster-share-dropdown-menu {',
      '    left: 0 !important;',
      '    right: 0 !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createShareModalController(options) {
    var allowVideoOptions = options.allowVideoOptions !== false;
    var isOpen = false;
    var copyResetTimer = 0;
    var isHoveringX = false;
    var isShiftDown = false;
    var isTwitterEggActive = false;
    var startAtSeconds = 0;
    var embedType = '';
    var isEmbedDropdownOpen = false;
    var isCurrentPlaylistShare = !allowVideoOptions;

    var xSvgHtml = '<svg viewBox="0 0 24 24" width="25" height="25" fill="#ffffff" style="display:block;fill:#ffffff!important;stroke:none!important;pointer-events:none;" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="#ffffff" style="fill:#ffffff!important;stroke:none!important;"></path></svg>';
    var twitterIconHtml = '<i class="fa-brands fab fa-twitter" aria-hidden="true"></i>';

    var backdrop = document.createElement('div');
    backdrop.className = 'alabaster-share-backdrop';
    backdrop.setAttribute('data-share-type', allowVideoOptions ? 'video' : 'playlist');

    var modal = document.createElement('div');
    modal.className = allowVideoOptions ? 'alabaster-share-modal' : 'alabaster-share-modal alabaster-share-modal-playlist';
    modal.tabIndex = -1;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Share');

    var header = document.createElement('div');
    header.className = 'alabaster-share-header';

    var titleEl = document.createElement('h3');
    titleEl.className = 'alabaster-share-title';
    titleEl.textContent = 'Share';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'alabaster-share-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close share');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    header.appendChild(titleEl);
    header.appendChild(closeBtn);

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

    function makeTargetButton(circleClass, iconHtml, labelText, extraBtnClass) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alabaster-share-target' + (extraBtnClass ? ' ' + extraBtnClass : '');
      btn.innerHTML = [
        '<span class="alabaster-share-circle ' + circleClass + '">' + iconHtml + '</span>',
        '<span class="alabaster-share-target-label">' + labelText + '</span>'
      ].join('');
      return btn;
    }

    var embedTargetBtn = null;
    if (allowVideoOptions) {
      embedTargetBtn = makeTargetButton(
        'alabaster-share-circle-embed',
        '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#000000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;color:#000000!important;stroke:#000000!important;fill:none!important;pointer-events:none;"><polyline points="8 7 3 12 8 17" stroke="#000000" style="stroke:#000000!important;fill:none!important;"></polyline><polyline points="16 7 21 12 16 17" stroke="#000000" style="stroke:#000000!important;fill:none!important;"></polyline></svg>',
        'Embed',
        'alabaster-share-target-embed'
      );
    }

    var pokesocialBtn = makeTargetButton(
      'alabaster-share-circle-pokesocial',
      '<i class="fa-brands fab fa-mastodon" aria-hidden="true"></i>',
      'PokeSocial'
    );

    var whatsappBtn = makeTargetButton(
      'alabaster-share-circle-whatsapp',
      '<i class="fa-brands fab fa-whatsapp" aria-hidden="true"></i>',
      'WhatsApp'
    );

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

    var redditUid = '_' + (++gmsgIdCounter);
    var redditBtn = makeTargetButton(
      'alabaster-share-circle-reddit',
      [
        '<svg width="256" height="256" viewBox="0 0 256 256" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;">',
        '<g clip-path="url(#clip0_1646_12789_yt162' + redditUid + ')">',
        '<mask id="mask0_1646_12789_yt162' + redditUid + '" style="mask-type: alpha;" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">',
        '<circle cx="128" cy="128" r="128" fill="white"></circle>',
        '</mask>',
        '<g mask="url(#mask0_1646_12789_yt162' + redditUid + ')">',
        '<path d="M256 0H0V256H256V0Z" fill="#FF4500"></path>',
        '<path d="M173.758 146.781C184.109 146.781 192.5 138.39 192.5 128.039C192.5 117.687 184.109 109.296 173.758 109.296C163.407 109.296 155.016 117.687 155.016 128.039C155.016 138.39 163.407 146.781 173.758 146.781Z" fill="url(#paint0_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M82.7422 146.781C93.0932 146.781 101.484 138.39 101.484 128.039C101.484 117.687 93.0932 109.296 82.7422 109.296C72.3912 109.296 64 117.687 64 128.039C64 138.39 72.3912 146.781 82.7422 146.781Z" fill="url(#paint1_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M128.313 184.202C157.843 184.202 181.781 166.241 181.781 144.085C181.781 121.929 157.843 103.968 128.313 103.968C98.7829 103.968 74.8442 121.929 74.8442 144.085C74.8442 166.241 98.7829 184.202 128.313 184.202Z" fill="url(#paint2_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M112.454 140.199C112.14 146.969 107.627 149.476 102.362 149.476C97.0966 149.476 93.0849 145.966 93.3983 139.196C93.7117 132.426 98.2249 127.913 103.49 127.913C108.756 127.913 112.767 133.429 112.454 140.199Z" fill="#842123"></path>',
        '<path d="M163.102 139.196C163.415 145.966 159.403 149.476 154.138 149.476C148.873 149.476 144.359 147.031 144.046 140.199C143.733 133.429 147.744 127.913 153.01 127.913C158.275 127.913 162.788 132.364 163.102 139.196Z" fill="#842123"></path>',
        '<path d="M144.109 140.826C144.422 147.157 148.622 149.476 153.511 149.476C158.401 149.476 162.161 146.029 161.911 139.635C161.597 133.304 157.398 129.104 152.508 129.104C147.619 129.104 143.795 134.432 144.109 140.826Z" fill="url(#paint3_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M112.454 140.826C112.141 147.157 107.941 149.476 103.052 149.476C98.1623 149.476 94.4014 146.029 94.7148 139.635C95.0282 133.304 99.228 129.104 104.117 129.104C109.006 129.104 112.767 134.432 112.454 140.826Z" fill="url(#paint4_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M128.313 153.989C121.668 153.989 115.337 154.303 109.445 154.867C108.442 154.992 107.815 155.995 108.191 156.873C111.451 164.583 119.224 170.036 128.313 170.036C137.402 170.036 145.112 164.645 148.434 156.873C148.81 155.932 148.183 154.929 147.18 154.867C141.288 154.303 134.957 153.989 128.313 153.989Z" fill="#BBCFDA"></path>',
        '<path d="M128.313 155.494C121.668 155.494 115.337 155.807 109.508 156.434C108.505 156.559 107.878 157.562 108.254 158.502C111.514 166.338 119.286 171.854 128.313 171.854C137.339 171.854 145.112 166.338 148.371 158.502C148.747 157.562 148.12 156.559 147.118 156.434C141.225 155.807 134.894 155.494 128.313 155.494Z" fill="white"></path>',
        '<path d="M128.313 154.679C121.794 154.679 115.588 154.992 109.821 155.556C108.818 155.682 108.191 156.685 108.568 157.562C111.827 165.272 119.412 170.726 128.313 170.726C137.214 170.726 144.798 165.335 148.058 157.562C148.434 156.622 147.807 155.619 146.804 155.556C141.037 155.055 134.832 154.679 128.313 154.679Z" fill="url(#paint5_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M157.586 98.5776C164.925 98.5776 170.874 92.628 170.874 85.2888C170.874 77.9496 164.925 72 157.586 72C150.246 72 144.297 77.9496 144.297 85.2888C144.297 92.628 150.246 98.5776 157.586 98.5776Z" fill="url(#paint6_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M128.125 105.661C126.558 105.661 125.241 104.971 125.241 103.968C125.241 92.0585 134.894 82.4054 146.804 82.4054C148.371 82.4054 149.688 83.7217 149.688 85.2888C149.688 86.8559 148.371 88.1722 146.804 88.1722C138.091 88.1722 131.008 95.2554 131.008 103.968C131.008 105.034 129.692 105.661 128.125 105.661Z" fill="url(#paint7_radial_1646_12789_yt162' + redditUid + ')"></path>',
        '<path d="M109.006 143.96C109.006 146.405 106.374 147.533 103.177 147.533C99.9799 147.533 97.3472 146.405 97.3472 143.96C97.3472 141.515 99.9799 139.51 103.177 139.51C106.374 139.51 109.006 141.453 109.006 143.96Z" fill="#FF6101"></path>',
        '<path d="M159.278 143.96C159.278 146.405 156.645 147.533 153.448 147.533C150.252 147.533 147.619 146.405 147.619 143.96C147.619 141.515 150.252 139.51 153.448 139.51C156.645 139.51 159.278 141.453 159.278 143.96Z" fill="#FF6101"></path>',
        '<path d="M107.189 137.253C108.331 137.253 109.257 136.243 109.257 134.996C109.257 133.75 108.331 132.74 107.189 132.74C106.046 132.74 105.12 133.75 105.12 134.996C105.12 136.243 106.046 137.253 107.189 137.253Z" fill="#FFC49C"></path>',
        '<path d="M156.645 137.253C157.788 137.253 158.714 136.243 158.714 134.996C158.714 133.75 157.788 132.74 156.645 132.74C155.503 132.74 154.577 133.75 154.577 134.996C154.577 136.243 155.503 137.253 156.645 137.253Z" fill="#FFC49C"></path>',
        '</g>',
        '</g>',
        '<defs>',
        '<radialGradient id="paint0_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(172.951 117.92) scale(37.548 32.7547)">',
        '<stop stop-color="#FEFFFF"></stop>',
        '<stop offset="0.4" stop-color="#FEFFFF"></stop>',
        '<stop offset="0.51" stop-color="#F9FCFC"></stop>',
        '<stop offset="0.62" stop-color="#EDF3F5"></stop>',
        '<stop offset="0.7" stop-color="#DEE9EC"></stop>',
        '<stop offset="0.72" stop-color="#D8E4E8"></stop>',
        '<stop offset="0.76" stop-color="#CCD8DF"></stop>',
        '<stop offset="0.8" stop-color="#C8D5DD"></stop>',
        '<stop offset="0.83" stop-color="#CCD6DE"></stop>',
        '<stop offset="0.85" stop-color="#D8DBE2"></stop>',
        '<stop offset="0.88" stop-color="#EDE3E9"></stop>',
        '<stop offset="0.9" stop-color="#FFEBEF"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint1_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(81.9856 117.92) scale(37.548 32.7547)">',
        '<stop stop-color="#FEFFFF"></stop>',
        '<stop offset="0.4" stop-color="#FEFFFF"></stop>',
        '<stop offset="0.51" stop-color="#F9FCFC"></stop>',
        '<stop offset="0.62" stop-color="#EDF3F5"></stop>',
        '<stop offset="0.7" stop-color="#DEE9EC"></stop>',
        '<stop offset="0.72" stop-color="#D8E4E8"></stop>',
        '<stop offset="0.76" stop-color="#CCD8DF"></stop>',
        '<stop offset="0.8" stop-color="#C8D5DD"></stop>',
        '<stop offset="0.83" stop-color="#CCD6DE"></stop>',
        '<stop offset="0.85" stop-color="#D8DBE2"></stop>',
        '<stop offset="0.88" stop-color="#EDE3E9"></stop>',
        '<stop offset="0.9" stop-color="#FFEBEF"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint2_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(128.657 112.666) scale(113.26 79.5228)">',
        '<stop stop-color="#FEFFFF"></stop>',
        '<stop offset="0.4" stop-color="#FEFFFF"></stop>',
        '<stop offset="0.51" stop-color="#F9FCFC"></stop>',
        '<stop offset="0.62" stop-color="#EDF3F5"></stop>',
        '<stop offset="0.7" stop-color="#DEE9EC"></stop>',
        '<stop offset="0.72" stop-color="#D8E4E8"></stop>',
        '<stop offset="0.76" stop-color="#CCD8DF"></stop>',
        '<stop offset="0.8" stop-color="#C8D5DD"></stop>',
        '<stop offset="0.83" stop-color="#CCD6DE"></stop>',
        '<stop offset="0.85" stop-color="#D8DBE2"></stop>',
        '<stop offset="0.88" stop-color="#EDE3E9"></stop>',
        '<stop offset="0.9" stop-color="#FFEBEF"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint3_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(152.686 145.133) rotate(180) scale(9.46286 13.8923)">',
        '<stop stop-color="#FF6600"></stop>',
        '<stop offset="0.5" stop-color="#FF4500"></stop>',
        '<stop offset="0.7" stop-color="#FC4301"></stop>',
        '<stop offset="0.82" stop-color="#F43F07"></stop>',
        '<stop offset="0.92" stop-color="#E53812"></stop>',
        '<stop offset="1" stop-color="#D4301F"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint4_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(103.482 145.133) scale(9.46287 13.8923)">',
        '<stop stop-color="#FF6600"></stop>',
        '<stop offset="0.5" stop-color="#FF4500"></stop>',
        '<stop offset="0.7" stop-color="#FC4301"></stop>',
        '<stop offset="0.82" stop-color="#F43F07"></stop>',
        '<stop offset="0.92" stop-color="#E53812"></stop>',
        '<stop offset="1" stop-color="#D4301F"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint5_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(127.413 172.674) scale(33.3675 22.0084)">',
        '<stop stop-color="#172E35"></stop>',
        '<stop offset="0.29" stop-color="#0E1C21"></stop>',
        '<stop offset="0.73" stop-color="#030708"></stop>',
        '<stop offset="1"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint6_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(156.842 71.8785) scale(29.2901 29.2901)">',
        '<stop stop-color="#FEFFFF"></stop>',
        '<stop offset="0.4" stop-color="#FEFFFF"></stop>',
        '<stop offset="0.51" stop-color="#F9FCFC"></stop>',
        '<stop offset="0.62" stop-color="#EDF3F5"></stop>',
        '<stop offset="0.7" stop-color="#DEE9EC"></stop>',
        '<stop offset="0.72" stop-color="#D8E4E8"></stop>',
        '<stop offset="0.76" stop-color="#CCD8DF"></stop>',
        '<stop offset="0.8" stop-color="#C8D5DD"></stop>',
        '<stop offset="0.83" stop-color="#CCD6DE"></stop>',
        '<stop offset="0.85" stop-color="#D8DBE2"></stop>',
        '<stop offset="0.88" stop-color="#EDE3E9"></stop>',
        '<stop offset="0.9" stop-color="#FFEBEF"></stop>',
        '</radialGradient>',
        '<radialGradient id="paint7_radial_1646_12789_yt162' + redditUid + '" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(144.633 103.809) scale(24.0077)">',
        '<stop offset="0.48" stop-color="#7A9299"></stop>',
        '<stop offset="0.67" stop-color="#172E35"></stop>',
        '<stop offset="0.75"></stop>',
        '<stop offset="0.82" stop-color="#172E35"></stop>',
        '</radialGradient>',
        '<clipPath id="clip0_1646_12789_yt162' + redditUid + '">',
        '<rect width="256" height="256" fill="white"></rect>',
        '</clipPath>',
        '</defs>',
        '</svg>'
      ].join(''),
      'Reddit'
    );

    var facebookBtn = makeTargetButton(
      'alabaster-share-circle-facebook',
      '<i class="fa-brands fab fa-facebook-f" aria-hidden="true"></i>',
      'Facebook'
    );

    var gmsgGradId = 'alabaster-gmsg-grad-' + (++gmsgIdCounter);
    var messagesBtn = makeTargetButton(
      'alabaster-share-circle-messages',
      [
        '<svg viewBox="0 0 48 48" width="42" height="42" style="display:block;pointer-events:none;stroke:none!important;" aria-hidden="true">',
        '  <defs>',
        '    <linearGradient id="' + gmsgGradId + '" x1="0.45" y1="0" x2="0.55" y2="1">',
        '      <stop offset="0%" stop-color="#a8b0ff"></stop>',
        '      <stop offset="40%" stop-color="#568fff"></stop>',
        '      <stop offset="100%" stop-color="#227bff"></stop>',
        '    </linearGradient>',
        '  </defs>',
        '  <rect x="4.5" y="5.5" width="32" height="23.5" rx="11.75" fill="#2967f6" style="fill:#2967f6!important;stroke:none!important;"></rect>',
        '  <path d="M 20 11 H 31 A 12 12 0 0 1 31 35 H 27.5 V 39.5 Q 27.5 42.5 24.8 40.9 L 13.12 32.83 A 12 12 0 0 1 20 11 Z" fill="url(#' + gmsgGradId + ')" style="stroke:none!important;"></path>',
        '</svg>'
      ].join(''),
      'Messages'
    );

    var pinterestBtn = makeTargetButton(
      'alabaster-share-circle-pinterest',
      '<i class="fa-brands fab fa-pinterest" aria-hidden="true"></i>',
      'Pinterest'
    );

    var linkedinBtn = makeTargetButton(
      'alabaster-share-circle-linkedin',
      '<i class="fa-brands fab fa-linkedin-in" aria-hidden="true"></i>',
      'LinkedIn'
    );

    var emailBtn = makeTargetButton(
      'alabaster-share-circle-email',
      '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;color:#ffffff!important;stroke:#ffffff!important;fill:none!important;pointer-events:none;"><rect x="2" y="4" width="20" height="16" rx="2" stroke="#ffffff" style="stroke:#ffffff!important;fill:none!important;"></rect><polyline points="22 6 12 13 2 6" stroke="#ffffff" style="stroke:#ffffff!important;fill:none!important;"></polyline></svg>',
      'Email'
    );

    var allTargets = [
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
    if (embedTargetBtn) {
      allTargets.unshift(embedTargetBtn);
    }

    function selectTarget(tEl) {
      for (var i = 0; i < allTargets.length; i++) {
        allTargets[i].classList.toggle('is-selected', allTargets[i] === tEl);
      }
    }

    function clearSelectedTargets() {
      for (var i = 0; i < allTargets.length; i++) {
        allTargets[i].classList.remove('is-selected');
      }
    }

    for (var ti = 0; ti < allTargets.length; ti++) {
      targetsRow.appendChild(allTargets[ti]);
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
    urlInput.setAttribute('aria-label', allowVideoOptions ? 'Video link' : 'Playlist link');

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'alabaster-share-copy-btn';
    copyBtn.style.setProperty('background-color', '#ffabcc', 'important');
    copyBtn.style.setProperty('color', '#000000', 'important');
    copyBtn.textContent = 'Copy';

    copyBox.appendChild(urlInput);
    copyBox.appendChild(copyBtn);

    modal.appendChild(header);
    modal.appendChild(targetsWrap);
    modal.appendChild(copyBox);

    var startRow = null;
    var startCheckbox = null;
    var startTimeInput = null;
    var embedGroup = null;
    var embedLabel = null;
    var embedDropdown = null;
    var embedDropdownBtn = null;
    var embedDropdownValue = null;
    var embedDropdownMenu = null;
    var embedOptionButtons = [];

    function openEmbedDropdown(focusSelected) {
      if (!embedDropdown || !embedDropdownBtn) return;
      isEmbedDropdownOpen = true;
      embedDropdown.classList.add('is-open');
      embedDropdownBtn.setAttribute('aria-expanded', 'true');
      if (focusSelected && embedOptionButtons.length) {
        var targetBtn = embedOptionButtons[0];
        for (var i = 0; i < embedOptionButtons.length; i++) {
          if (embedOptionButtons[i].getAttribute('data-value') === embedType) {
            targetBtn = embedOptionButtons[i];
            break;
          }
        }
        focusElementSafe(targetBtn);
      }
    }

    function closeEmbedDropdown(returnFocus) {
      if (!embedDropdown || !embedDropdownBtn) return;
      isEmbedDropdownOpen = false;
      embedDropdown.classList.remove('is-open');
      embedDropdownBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) {
        focusElementSafe(embedDropdownBtn);
      }
    }

    function syncEmbedDropdownUi() {
      if (!embedDropdownBtn || !embedDropdownValue) return;
      var activeLabel = 'Default';
      for (var i = 0; i < embedOptionButtons.length; i++) {
        var optBtn = embedOptionButtons[i];
        var isSelected = optBtn.getAttribute('data-value') === embedType;
        optBtn.classList.toggle('is-selected', isSelected);
        optBtn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        if (isSelected) {
          activeLabel = optBtn.getAttribute('data-label') || 'Default';
        }
      }
      embedDropdownValue.textContent = activeLabel;
      embedDropdownBtn.classList.toggle('has-selection', Boolean(embedType));
    }

    if (allowVideoOptions) {
      startRow = document.createElement('div');
      startRow.className = 'alabaster-share-start-row';

      var startGroup = document.createElement('div');
      startGroup.className = 'alabaster-share-start-group';

      var startLabel = document.createElement('label');
      startLabel.className = 'alabaster-share-start-label';

      startCheckbox = document.createElement('input');
      startCheckbox.type = 'checkbox';
      startCheckbox.className = 'alabaster-share-start-checkbox';

      var startLabelText = document.createElement('span');
      startLabelText.textContent = 'Start at';

      startLabel.appendChild(startCheckbox);
      startLabel.appendChild(startLabelText);

      startTimeInput = document.createElement('input');
      startTimeInput.type = 'text';
      startTimeInput.className = 'alabaster-share-start-input';
      startTimeInput.value = '0:00';
      startTimeInput.setAttribute('aria-label', 'Start at timestamp');

      startGroup.appendChild(startLabel);
      startGroup.appendChild(startTimeInput);

      var embedLabelId = 'alabaster-share-embed-label-' + (++gmsgIdCounter);
      embedGroup = document.createElement('div');
      embedGroup.className = 'alabaster-share-embed-group';

      embedLabel = document.createElement('span');
      embedLabel.className = 'alabaster-share-embed-label';
      embedLabel.id = embedLabelId;
      embedLabel.textContent = 'Social media embed type';

      embedDropdown = document.createElement('div');
      embedDropdown.className = 'alabaster-share-dropdown';

      embedDropdownBtn = document.createElement('button');
      embedDropdownBtn.type = 'button';
      embedDropdownBtn.className = 'alabaster-share-dropdown-btn';
      embedDropdownBtn.setAttribute('aria-haspopup', 'listbox');
      embedDropdownBtn.setAttribute('aria-expanded', 'false');
      embedDropdownBtn.setAttribute('aria-labelledby', embedLabelId);

      embedDropdownValue = document.createElement('span');
      embedDropdownValue.className = 'alabaster-share-dropdown-value';
      embedDropdownValue.textContent = 'Default';

      embedDropdownBtn.appendChild(embedDropdownValue);
      embedDropdownBtn.insertAdjacentHTML(
        'beforeend',
        '<svg class="alabaster-share-dropdown-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;fill:none!important;pointer-events:none;" aria-hidden="true"><polyline points="6 9 12 15 18 9" style="fill:none!important;"></polyline></svg>'
      );

      embedDropdownMenu = document.createElement('div');
      embedDropdownMenu.className = 'alabaster-share-dropdown-menu';
      embedDropdownMenu.setAttribute('role', 'listbox');
      embedDropdownMenu.setAttribute('aria-labelledby', embedLabelId);

      var embedOptions = [
        { value: '', label: 'Default' },
        { value: 'novideo', label: 'Revolt ("stoat") embed' },
        { value: 'legacy', label: 'Legacy Discord embed' },
        { value: 'n', label: 'No embed' }
      ];

      embedOptions.forEach(function(opt) {
        var itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'alabaster-share-dropdown-item';
        itemBtn.setAttribute('role', 'option');
        itemBtn.setAttribute('data-value', opt.value);
        itemBtn.setAttribute('data-label', opt.label);
        itemBtn.setAttribute('aria-selected', opt.value === '' ? 'true' : 'false');

        var itemText = document.createElement('span');
        itemText.className = 'alabaster-share-dropdown-item-text';
        itemText.textContent = opt.label;

        itemBtn.appendChild(itemText);
        itemBtn.insertAdjacentHTML(
          'beforeend',
          '<svg class="alabaster-share-dropdown-check" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffabcc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;fill:none!important;stroke:#ffabcc!important;pointer-events:none;" aria-hidden="true"><polyline points="20 6 9 17 4 12" style="fill:none!important;stroke:#ffabcc!important;"></polyline></svg>'
        );

        itemBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          embedType = opt.value;
          syncEmbedDropdownUi();
          closeEmbedDropdown(true);
          updateDisplayedShareUrl();
        });

        embedOptionButtons.push(itemBtn);
        embedDropdownMenu.appendChild(itemBtn);
      });

      embedDropdown.appendChild(embedDropdownBtn);
      embedDropdown.appendChild(embedDropdownMenu);
      embedGroup.appendChild(embedLabel);
      embedGroup.appendChild(embedDropdown);

      startRow.appendChild(startGroup);
      startRow.appendChild(embedGroup);
      modal.appendChild(startRow);

      embedLabel.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        if (isEmbedDropdownOpen) {
          closeEmbedDropdown(true);
        } else {
          focusElementSafe(embedDropdownBtn);
          openEmbedDropdown(false);
        }
      });

      embedDropdownBtn.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        if (isEmbedDropdownOpen) {
          closeEmbedDropdown(false);
        } else {
          openEmbedDropdown(false);
        }
      });

      embedDropdownBtn.addEventListener('keydown', function(evt) {
        if (evt.key === 'ArrowDown' || evt.key === 'ArrowUp') {
          evt.preventDefault();
          evt.stopPropagation();
          openEmbedDropdown(true);
        } else if (evt.key === 'Escape' && isEmbedDropdownOpen) {
          evt.preventDefault();
          evt.stopPropagation();
          closeEmbedDropdown(true);
        }
      }, false);

      embedDropdownMenu.addEventListener('keydown', function(evt) {
        if (!isEmbedDropdownOpen || !embedOptionButtons.length) return;
        var currentIdx = embedOptionButtons.indexOf(document.activeElement);
        if (evt.key === 'ArrowDown') {
          evt.preventDefault();
          evt.stopPropagation();
          var nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % embedOptionButtons.length;
          focusElementSafe(embedOptionButtons[nextIdx]);
        } else if (evt.key === 'ArrowUp') {
          evt.preventDefault();
          evt.stopPropagation();
          var prevIdx = currentIdx <= 0 ? embedOptionButtons.length - 1 : currentIdx - 1;
          focusElementSafe(embedOptionButtons[prevIdx]);
        } else if (evt.key === 'Home') {
          evt.preventDefault();
          evt.stopPropagation();
          focusElementSafe(embedOptionButtons[0]);
        } else if (evt.key === 'End') {
          evt.preventDefault();
          evt.stopPropagation();
          focusElementSafe(embedOptionButtons[embedOptionButtons.length - 1]);
        } else if (evt.key === 'Tab') {
          closeEmbedDropdown(false);
        } else if (evt.key === 'Escape') {
          evt.preventDefault();
          evt.stopPropagation();
          closeEmbedDropdown(true);
        }
      }, false);

      syncEmbedDropdownUi();
    }

    backdrop.appendChild(modal);

    function shouldHideVideoOnly(url) {
      if (!allowVideoOptions) return true;
      var optFlag = typeof options.isPlaylistShare === 'function' && Boolean(options.isPlaylistShare());
      return optFlag || isPlaylistUrl(url);
    }

    function syncVideoOnlyOptions(hideForPlaylist) {
      isCurrentPlaylistShare = !allowVideoOptions || Boolean(hideForPlaylist);
      modal.classList.toggle('alabaster-share-modal-playlist', isCurrentPlaylistShare);
      backdrop.setAttribute('data-share-type', isCurrentPlaylistShare ? 'playlist' : 'video');
      if (!allowVideoOptions) return;

      if (isCurrentPlaylistShare) {
        if (startCheckbox) startCheckbox.checked = false;
        embedType = '';
        closeEmbedDropdown(false);
        syncEmbedDropdownUi();
        if (embedTargetBtn) {
          embedTargetBtn.hidden = true;
          embedTargetBtn.style.setProperty('display', 'none', 'important');
          if (embedTargetBtn.parentNode === targetsRow) {
            targetsRow.removeChild(embedTargetBtn);
          }
        }
        if (startRow) {
          startRow.hidden = true;
          startRow.style.setProperty('display', 'none', 'important');
          if (startRow.parentNode === modal) {
            modal.removeChild(startRow);
          }
        }
      } else {
        if (embedTargetBtn) {
          embedTargetBtn.hidden = false;
          embedTargetBtn.style.removeProperty('display');
          if (embedTargetBtn.parentNode !== targetsRow) {
            targetsRow.insertBefore(embedTargetBtn, targetsRow.firstChild);
          }
        }
        if (startRow) {
          startRow.hidden = false;
          startRow.style.removeProperty('display');
          if (startRow.parentNode !== modal) {
            modal.appendChild(startRow);
          }
        }
      }
    }

    function getActiveShareUrl() {
      if (isCurrentPlaylistShare || !startCheckbox) {
        return options.getShareUrl(false, NaN, '');
      }
      return options.getShareUrl(Boolean(startCheckbox.checked), startAtSeconds, embedType);
    }

    function updateDisplayedShareUrl() {
      var nextUrl = getActiveShareUrl();
      var nextHide = shouldHideVideoOnly(nextUrl);
      if (nextHide !== isCurrentPlaylistShare) {
        syncVideoOnlyOptions(nextHide);
        nextUrl = getActiveShareUrl();
      }
      if (embedGroup) {
        var showEmbedSelect = !isCurrentPlaylistShare && isWatchUrl(nextUrl);
        if (!showEmbedSelect && embedType) {
          embedType = '';
          syncEmbedDropdownUi();
          nextUrl = getActiveShareUrl();
        }
        embedGroup.hidden = !showEmbedSelect;
        if (showEmbedSelect) {
          embedGroup.style.removeProperty('display');
        } else {
          embedGroup.style.setProperty('display', 'none', 'important');
          closeEmbedDropdown(false);
        }
      }
      urlInput.value = nextUrl;
      if (typeof options.getUrlInputAriaLabel === 'function') {
        urlInput.setAttribute('aria-label', options.getUrlInputAriaLabel());
      }
      if (startTimeInput && startCheckbox) {
        startTimeInput.classList.toggle('is-enabled', Boolean(!isCurrentPlaylistShare && startCheckbox.checked));
      }
    }

    function openTargetWindow(url) {
      try {
        window.open(url, '_blank', 'noopener,noreferrer');
      } catch (_) {
        window.location.href = url;
      }
    }

    function switchtothebirdie() {
      var nextTwitter = Boolean(isOpen && isHoveringX && isShiftDown);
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

    if (embedTargetBtn) {
      embedTargetBtn.addEventListener('click', function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        selectTarget(embedTargetBtn);
        window.location.href = options.getEmbedUrl();
      });
    }

    pokesocialBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(pokesocialBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var textWithUrl = (title ? title + ' ' : '') + shareUrl;
      openTargetWindow('https://social.poketube.fun/share?text=' + encodeURIComponent(textWithUrl));
    });

    whatsappBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(whatsappBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var textWithUrl = (title ? title + ' ' : '') + shareUrl;
      openTargetWindow('https://api.whatsapp.com/send?text=' + encodeURIComponent(textWithUrl));
    });

    xBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(xBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var baseHost = isTwitterEggActive ? 'https://twitter.com/intent/tweet' : 'https://x.com/intent/post';
      openTargetWindow(baseHost + '?url=' + encodeURIComponent(shareUrl) + (title ? '&text=' + encodeURIComponent(title) : ''));
    });

    redditBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(redditBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      openTargetWindow('https://www.reddit.com/submit?url=' + encodeURIComponent(shareUrl) + (title ? '&title=' + encodeURIComponent(title) : ''));
    });

    facebookBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(facebookBtn);
      var shareUrl = getActiveShareUrl();
      openTargetWindow('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(shareUrl));
    });

    messagesBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(messagesBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var textWithUrl = (title ? title + ' ' : '') + shareUrl;
      openTargetWindow('https://messages.google.com/web/share?text=' + encodeURIComponent(textWithUrl));
    });

    pinterestBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(pinterestBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var thumb = options.getThumbnail();
      openTargetWindow(
        'https://www.pinterest.com/pin/create/button/?url=' + encodeURIComponent(shareUrl) +
        (thumb ? '&media=' + encodeURIComponent(thumb) : '') +
        (title ? '&description=' + encodeURIComponent(title) : '')
      );
    });

    linkedinBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(linkedinBtn);
      var shareUrl = getActiveShareUrl();
      openTargetWindow('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(shareUrl));
    });

    emailBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      selectTarget(emailBtn);
      var shareUrl = getActiveShareUrl();
      var title = options.getTitle();
      var fallbackSubject = typeof options.getMailtoFallbackSubject === 'function'
        ? options.getMailtoFallbackSubject()
        : 'Watch this video';
      window.location.href = 'mailto:?subject=' + encodeURIComponent(title || fallbackSubject) + '&body=' + encodeURIComponent((title ? title + '\n' : '') + shareUrl);
    });

    if (startCheckbox) {
      startCheckbox.addEventListener('change', function(evt) {
        evt.stopPropagation();
        updateDisplayedShareUrl();
      });
    }

    if (startTimeInput) {
      startTimeInput.addEventListener('input', function(evt) {
        evt.stopPropagation();
        var parsed = parseTimestampSeconds(startTimeInput.value);
        if (!isNaN(parsed) && parsed >= 0) {
          var dur = typeof options.getDuration === 'function' ? options.getDuration() : 0;
          startAtSeconds = dur > 0 ? Math.min(Math.floor(dur), parsed) : parsed;
          if (startCheckbox && !startCheckbox.checked) startCheckbox.checked = true;
          updateDisplayedShareUrl();
        }
      });

      startTimeInput.addEventListener('blur', function() {
        var parsed = parseTimestampSeconds(startTimeInput.value);
        if (!isNaN(parsed) && parsed >= 0) {
          var dur = typeof options.getDuration === 'function' ? options.getDuration() : 0;
          startAtSeconds = dur > 0 ? Math.min(Math.floor(dur), parsed) : parsed;
        }
        startTimeInput.value = formatTimestampClock(startAtSeconds);
        updateDisplayedShareUrl();
      });

      startTimeInput.addEventListener('keydown', function(evt) {
        if (evt.key === 'Enter') {
          evt.preventDefault();
          startTimeInput.blur();
        }
      });
    }

    function syncScrollButtons() {
      if (!isOpen) {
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

    function focusShareModal() {
      focusElementSafe(modal);
    }

    function openShareModal() {
      if (copyResetTimer) {
        clearTimeout(copyResetTimer);
        copyResetTimer = 0;
      }
      copyBtn.textContent = 'Copy';
      clearSelectedTargets();
      isHoveringX = false;
      isShiftDown = false;
      embedType = '';
      closeEmbedDropdown(false);
      syncEmbedDropdownUi();
      switchtothebirdie();

      var baseUrl = options.getShareUrl(false, NaN, '');
      syncVideoOnlyOptions(shouldHideVideoOnly(baseUrl));

      var initSecs = typeof options.getInitialStartSeconds === 'function'
        ? options.getInitialStartSeconds()
        : 0;
      startAtSeconds = (typeof initSecs === 'number' && isFinite(initSecs) && initSecs >= 0)
        ? Math.floor(initSecs)
        : 0;
      if (startCheckbox) startCheckbox.checked = false;
      if (startTimeInput) startTimeInput.value = formatTimestampClock(startAtSeconds);
      targetsRow.scrollLeft = 0;
      updateDisplayedShareUrl();

      options.mountBackdrop(backdrop);

      isOpen = true;
      if (typeof options.onOpenStateChange === 'function') {
        options.onOpenStateChange(true);
      }
      backdrop.classList.add('is-open');
      requestAnimationFrame(function() {
        if (!isOpen) return;
        backdrop.classList.add('is-visible');
        syncScrollButtons();
        focusShareModal();
      });
    }

    function closeShareModal() {
      if (!isOpen) return;
      isOpen = false;
      isHoveringX = false;
      isShiftDown = false;
      closeEmbedDropdown(false);
      switchtothebirdie();
      clearSelectedTargets();
      if (typeof options.onOpenStateChange === 'function') {
        options.onOpenStateChange(false);
      }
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

    modal.addEventListener('click', function(evt) {
      if (isEmbedDropdownOpen && embedGroup && !embedGroup.contains(evt.target)) {
        closeEmbedDropdown(false);
      }
    }, true);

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

    copyBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var text = urlInput.value || getActiveShareUrl();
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

    var onWindowShiftKeyDown = function(evt) {
      if (!isOpen) return;
      if (evt.key === 'Shift') {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        isShiftDown = true;
        switchtothebirdie();
      } else if (evt.shiftKey && !isShiftDown) {
        isShiftDown = true;
        switchtothebirdie();
      }
    };

    var onWindowShiftKeyUp = function(evt) {
      if (!isOpen) return;
      if (evt.key === 'Shift') {
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        isShiftDown = false;
        switchtothebirdie();
      } else if (!evt.shiftKey && isShiftDown) {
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
        if (isEmbedDropdownOpen) {
          closeEmbedDropdown(true);
          return;
        }
        closeShareModal();
      }
    };

    window.addEventListener('keydown', onWindowShiftKeyDown, true);
    window.addEventListener('keyup', onWindowShiftKeyUp, true);
    window.addEventListener('blur', onWindowBlur, false);
    document.addEventListener('keydown', onDocKeyDown, true);

    function destroy() {
      if (copyResetTimer) clearTimeout(copyResetTimer);
      closeShareModal();
      window.removeEventListener('keydown', onWindowShiftKeyDown, true);
      window.removeEventListener('keyup', onWindowShiftKeyUp, true);
      window.removeEventListener('blur', onWindowBlur, false);
      document.removeEventListener('keydown', onDocKeyDown, true);
      if (backdrop.parentNode) {
        backdrop.parentNode.removeChild(backdrop);
      }
    }

    return {
      backdrop: backdrop,
      open: openShareModal,
      close: closeShareModal,
      isOpen: function() { return isOpen; },
      syncScrollButtons: syncScrollButtons,
      focusModal: focusShareModal,
      switchtothebirdie: switchtothebirdie,
      destroy: destroy
    };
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

  function getVideoDurationForStart(vEl, player) {
    var p = player || findPlayerForRoot(findClosest(vEl, '.video-js'));
    var d = NaN;
    if (p && typeof p.duration === 'function') {
      d = Number(p.duration());
    }
    if (isNaN(d) || d <= 0) {
      d = vEl ? Number(vEl.duration) : NaN;
    }
    return d;
  }

  function applyWatchUrlStartTime(vEl, player) {
    if (watchUrlStartApplied || isNaN(watchUrlStartParam) || watchUrlStartParam <= 0) return;
    if (!vEl) return;

    var readyState = typeof vEl.readyState === 'number' ? vEl.readyState : 0;
    if (readyState < 1) return;

    var p = player || findPlayerForRoot(findClosest(vEl, '.video-js'));
    var rawDur = getVideoDurationForStart(vEl, p);
    if (isNaN(rawDur) || rawDur <= 0) return;

    var target = watchUrlStartParam;
    var exceeded = isFinite(rawDur) && target >= rawDur;

    watchUrlStartApplied = true;

    if (exceeded) {
      target = 0;
      removeStartTimeFromUrl();
    }

    try {
      if (p && typeof p.currentTime === 'function') {
        p.currentTime(target);
      } else {
        vEl.currentTime = target;
      }
    } catch (_) {}
  }

  function bindStartTimeTarget(vEl, player) {
    if (watchUrlStartApplied || isNaN(watchUrlStartParam) || watchUrlStartParam <= 0) return;
    if (!vEl) return;

    var p = player || findPlayerForRoot(findClosest(vEl, '.video-js'));

    if (!vEl._alabasterStartTimeBound) {
      vEl._alabasterStartTimeBound = true;
      var onNativeReady = function() {
        applyWatchUrlStartTime(vEl, null);
      };
      vEl.addEventListener('loadedmetadata', onNativeReady, false);
      vEl.addEventListener('durationchange', onNativeReady, false);
      vEl.addEventListener('canplay', onNativeReady, false);
      vEl.addEventListener('play', onNativeReady, false);
    }

    if (p && !p._alabasterStartTimeBound && typeof p.on === 'function') {
      p._alabasterStartTimeBound = true;
      var onPlayerReady = function() {
        applyWatchUrlStartTime(vEl, p);
      };
      p.on('loadedmetadata', onPlayerReady);
      p.on('durationchange', onPlayerReady);
      p.on('canplay', onPlayerReady);
      p.on('play', onPlayerReady);
    }

    applyWatchUrlStartTime(vEl, p);
  }

  function tryInitWatchStartTime() {
    if (watchUrlStartApplied || isNaN(watchUrlStartParam) || watchUrlStartParam <= 0) return;

    var roots = document.querySelectorAll('.video-js');
    for (var i = 0; i < roots.length; i++) {
      var rootEl = roots[i];
      var vEl = rootEl.querySelector('video');
      if (vEl) {
        bindStartTimeTarget(vEl, findPlayerForRoot(rootEl));
      }
    }

    var videos = document.querySelectorAll('video');
    for (var j = 0; j < videos.length; j++) {
      bindStartTimeTarget(videos[j], null);
    }
  }

  function attachShareToPlayer(rootEl, player) {
    if (isShareDisabled()) return false;
    var bar = rootEl.querySelector('.vjs-control-bar');
    var settingsBtn = bar ? bar.querySelector('.vjs-alabaster-settings-btn') : null;
    if (!bar || !settingsBtn) return false;
    if (bar._alabasterShareAttached) return true;
    bar._alabasterShareAttached = true;

    injectStyles();

    function getVideoEl() {
      return rootEl.querySelector('video') || document.querySelector('video.video-js, video');
    }

    function getCurrentVideoTime() {
      var vEl = getVideoEl();
      var t = Number(typeof player.currentTime === 'function' ? player.currentTime() : (vEl ? vEl.currentTime : 0));
      return (isFinite(t) && t >= 0) ? t : 0;
    }

    function getCurrentVideoDuration() {
      var vEl = getVideoEl();
      var d = Number(typeof player.duration === 'function' ? player.duration() : (vEl ? vEl.duration : 0));
      return (isFinite(d) && d > 0) ? d : 0;
    }

    bindStartTimeTarget(getVideoEl(), player);

    function hideTheaterButton() {
      var theaterBtns = bar.querySelectorAll('.vjs-alabaster-theater-btn.vjs-control.vjs-button');
      for (var i = 0; i < theaterBtns.length; i++) {
        if (theaterBtns[i].style.getPropertyValue('display') !== 'none') {
          theaterBtns[i].style.setProperty('display', 'none', 'important');
        }
      }
    }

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
      var targetHost = (curSettings && curSettings.parentNode) ? curSettings.parentNode : bar;
      if (curSettings && targetHost) {
        if (shareBtn.parentNode !== targetHost || shareBtn.nextSibling !== curSettings) {
          targetHost.insertBefore(shareBtn, curSettings);
        }
        if (targetHost === bar && window.getComputedStyle) {
          var ord = window.getComputedStyle(curSettings).order;
          if (ord && ord !== '0' && ord !== 'auto') {
            if (shareBtn.style.order !== ord) shareBtn.style.order = ord;
          } else if (shareBtn.style.order) {
            shareBtn.style.removeProperty('order');
          }
        } else if (shareBtn.style.order) {
          shareBtn.style.removeProperty('order');
        }
      } else if (shareBtn.parentNode !== bar) {
        bar.appendChild(shareBtn);
      }
    }

    var barObserver = new MutationObserver(function() {
      positionShareButton();
    });
    barObserver.observe(bar, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    });
    positionShareButton();

    function isPlayerFullscreen() {
      return Boolean(
        getFullscreenElement() ||
        (typeof player.isFullscreen === 'function' && player.isFullscreen()) ||
        rootEl.classList.contains('vjs-fullscreen')
      );
    }

    function mountBackdropInCurrentHost(backdropEl) {
      var fsEl = getFullscreenElement();
      var useFsHost = Boolean(isPlayerFullscreen());
      var host = useFsHost ? (fsEl || rootEl) : document.body;
      if (!host) return;
      backdropEl.classList.toggle('is-fullscreen-host', useFsHost);
      if (backdropEl.parentNode !== host) {
        host.appendChild(backdropEl);
      }
    }

    var modalCtrl = createShareModalController({
      allowVideoOptions: true,
      isPlaylistShare: function() {
        return false;
      },
      getShareUrl: function(includeStart, startSecs, embedType) {
        return buildShareUrl(includeStart ? startSecs : NaN, embedType);
      },
      getTitle: function() {
        return getVideoTitle(rootEl);
      },
      getThumbnail: function() {
        return getVideoThumbnail();
      },
      getEmbedUrl: function() {
        var vid = extractVideoId();
        return vid
          ? '/embed/' + encodeURIComponent(vid) + '?showHow=true'
          : '/embed/?showHow=true';
      },
      getDuration: function() {
        return getCurrentVideoDuration();
      },
      getInitialStartSeconds: function() {
        return Math.max(0, Math.floor(getCurrentVideoTime()));
      },
      getUrlInputAriaLabel: function() {
        return 'Video link';
      },
      getMailtoFallbackSubject: function() {
        return 'Watch this video';
      },
      mountBackdrop: mountBackdropInCurrentHost,
      onOpenStateChange: function(open) {
        shareBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
    });

    ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
      shareBtn.addEventListener(evName, function(evt) {
        evt.stopPropagation();
      }, false);
    });

    shareBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (modalCtrl.isOpen()) modalCtrl.close();
      else modalCtrl.open();
    });

    var onFullscreenOrResize = function() {
      positionShareButton();
      if (modalCtrl.isOpen()) {
        mountBackdropInCurrentHost(modalCtrl.backdrop);
        modalCtrl.syncScrollButtons();
        modalCtrl.focusModal();
      }
    };

    player.on('fullscreenchange', onFullscreenOrResize);
    document.addEventListener('fullscreenchange', onFullscreenOrResize, false);
    document.addEventListener('webkitfullscreenchange', onFullscreenOrResize, false);
    document.addEventListener('mozfullscreenchange', onFullscreenOrResize, false);
    window.addEventListener('resize', onFullscreenOrResize, false);

    player.on('dispose', function() {
      barObserver.disconnect();
      modalCtrl.destroy();
      document.removeEventListener('fullscreenchange', onFullscreenOrResize, false);
      document.removeEventListener('webkitfullscreenchange', onFullscreenOrResize, false);
      document.removeEventListener('mozfullscreenchange', onFullscreenOrResize, false);
      window.removeEventListener('resize', onFullscreenOrResize, false);
      if (shareBtn.parentNode) shareBtn.parentNode.removeChild(shareBtn);
      bar._alabasterShareAttached = false;
    });

    if (window.Alabaster) {
      window.Alabaster.Share = {
        open: modalCtrl.open,
        close: modalCtrl.close,
        isOpen: modalCtrl.isOpen,
        switchtothebirdie: modalCtrl.switchtothebirdie
      };
    }

    return true;
  }

  function attachShareToPlaylist() {
    if (document._alabasterPlaylistShareAttached) return true;
    document._alabasterPlaylistShareAttached = true;

    injectStyles();

    var videoContext = {
      videoId: getPlaylistFirstVideoId(),
      relHref: '',
      title: getPlaylistTitle(),
      thumbnail: getPlaylistThumbnail(),
      duration: 0,
      initialStartSeconds: 0
    };

    function getVideoRowContext(triggerBtn) {
      var relHref = (triggerBtn.getAttribute('data-copy-video') || '').trim();
      var row = triggerBtn.closest('.poke-video-row');
      var vidId = extractVideoIdFromString(relHref);
      if (!vidId && row) {
        var linkEl = row.querySelector('a[href*="/watch"]');
        if (linkEl) vidId = extractVideoIdFromString(linkEl.getAttribute('href'));
      }

      var title = '';
      if (row) {
        var titleNode = row.querySelector('.poke-video-title');
        if (titleNode && titleNode.textContent) title = titleNode.textContent.trim();
      }
      if (!title) title = getPlaylistTitle();

      var thumb = '';
      if (row) {
        var imgNode = row.querySelector('.poke-video-thumb-wrap img');
        if (imgNode && imgNode.src) thumb = imgNode.src;
      }
      if (!thumb && vidId) {
        thumb = 'https://i.ytimg.com/vi/' + encodeURIComponent(vidId) + '/hqdefault.jpg';
      }

      var dur = 0;
      if (row) {
        var durNode = row.querySelector('.poke-video-duration');
        if (durNode && durNode.textContent) {
          var parsedDur = parseTimestampSeconds(durNode.textContent);
          if (!isNaN(parsedDur) && parsedDur > 0) dur = parsedDur;
        }
      }

      return {
        videoId: vidId,
        relHref: relHref,
        title: title,
        thumbnail: thumb,
        duration: dur,
        initialStartSeconds: 0
      };
    }

    function closeOpenPlaylistDropdowns() {
      var menus = document.querySelectorAll('.poke-video-dropdown.open');
      for (var i = 0; i < menus.length; i++) {
        menus[i].classList.remove('open');
        menus[i].classList.remove('is-dropup');
        var prevBtn = menus[i].previousElementSibling;
        if (prevBtn) prevBtn.setAttribute('aria-expanded', 'false');
        var row = menus[i].closest('.poke-video-row');
        if (row) row.classList.remove('is-menu-open');
      }
    }

    function syncHeroShareButtonAttrs() {
      var heroBtn = document.getElementById('sharePlaylistBtn');
      if (!heroBtn) return;
      heroBtn.setAttribute('title', 'Share');
      heroBtn.setAttribute('aria-label', 'Share playlist');
      heroBtn.setAttribute('aria-haspopup', 'dialog');
      if (!heroBtn.hasAttribute('aria-expanded')) {
        heroBtn.setAttribute('aria-expanded', 'false');
      }
    }

    var playlistModalCtrl = createShareModalController({
      allowVideoOptions: false,
      isPlaylistShare: function() {
        return true;
      },
      getShareUrl: function() {
        return buildPlaylistShareUrl();
      },
      getTitle: function() {
        return getPlaylistTitle();
      },
      getThumbnail: function() {
        return getPlaylistThumbnail();
      },
      getUrlInputAriaLabel: function() {
        return 'Playlist link';
      },
      getMailtoFallbackSubject: function() {
        return 'Check out this playlist';
      },
      mountBackdrop: mountStandaloneBackdrop,
      onOpenStateChange: function(open) {
        var heroBtn = document.getElementById('sharePlaylistBtn');
        if (heroBtn) {
          heroBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
      }
    });

    var videoModalCtrl = createShareModalController({
      allowVideoOptions: true,
      isPlaylistShare: function() {
        return false;
      },
      getShareUrl: function(includeStart, startSecs, embedType) {
        var ts = includeStart ? startSecs : NaN;
        return buildVideoShareUrlById(videoContext.videoId, videoContext.relHref, ts, embedType);
      },
      getTitle: function() {
        return videoContext.title || getPlaylistTitle();
      },
      getThumbnail: function() {
        return videoContext.thumbnail || getPlaylistThumbnail();
      },
      getEmbedUrl: function() {
        var vid = videoContext.videoId || getPlaylistFirstVideoId();
        return vid
          ? '/embed/' + encodeURIComponent(vid) + '?showHow=true'
          : '/embed/?showHow=true';
      },
      getDuration: function() {
        return videoContext.duration || 0;
      },
      getInitialStartSeconds: function() {
        return videoContext.initialStartSeconds || 0;
      },
      getUrlInputAriaLabel: function() {
        return 'Video link';
      },
      getMailtoFallbackSubject: function() {
        return 'Watch this video';
      },
      mountBackdrop: mountStandaloneBackdrop
    });

    function closeAllModals() {
      playlistModalCtrl.close();
      videoModalCtrl.close();
    }

    function openPlaylistShare() {
      if (document.body) {
        document.body.setAttribute('data-poke-share-target', 'playlist');
      }
      videoModalCtrl.close();
      playlistModalCtrl.open();
    }

    function openVideoShare(videoId, title, thumbnail, durationSeconds) {
      if (document.body) {
        document.body.setAttribute('data-poke-share-target', 'video');
      }
      videoContext = {
        videoId: videoId || '',
        relHref: videoId ? '/watch?v=' + encodeURIComponent(videoId) : '',
        title: title || '',
        thumbnail: thumbnail || (videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(videoId) + '/hqdefault.jpg' : ''),
        duration: (typeof durationSeconds === 'number' && isFinite(durationSeconds) && durationSeconds > 0) ? durationSeconds : 0,
        initialStartSeconds: 0
      };
      playlistModalCtrl.close();
      videoModalCtrl.open();
    }

    document.addEventListener('click', function(evt) {
      var heroShareBtn = findClosest(evt.target, '#sharePlaylistBtn');
      if (heroShareBtn) {
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        closeOpenPlaylistDropdowns();
        if (playlistModalCtrl.isOpen()) {
          playlistModalCtrl.close();
        } else {
          openPlaylistShare();
        }
        return;
      }

      var videoShareBtn = findClosest(evt.target, '[data-copy-video]');
      if (videoShareBtn) {
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        closeOpenPlaylistDropdowns();
        if (document.body) {
          document.body.setAttribute('data-poke-share-target', 'video');
        }
        videoContext = getVideoRowContext(videoShareBtn);
        playlistModalCtrl.close();
        videoModalCtrl.open();
      }
    }, true);

    window.addEventListener('resize', function() {
      if (playlistModalCtrl.isOpen()) {
        playlistModalCtrl.syncScrollButtons();
      }
      if (videoModalCtrl.isOpen()) {
        videoModalCtrl.syncScrollButtons();
      }
    }, false);

    syncHeroShareButtonAttrs();

    window.Alabaster = window.Alabaster || {};
    window.Alabaster.Share = {
      open: openPlaylistShare,
      openPlaylist: openPlaylistShare,
      openVideo: openVideoShare,
      close: closeAllModals,
      isOpen: function() {
        return playlistModalCtrl.isOpen() || videoModalCtrl.isOpen();
      },
      switchtothebirdie: function() {
        playlistModalCtrl.switchtothebirdie();
        videoModalCtrl.switchtothebirdie();
      }
    };

    return true;
  }

  function attachShareToSearch() {
    if (document._alabasterSearchShareAttached) return true;
    document._alabasterSearchShareAttached = true;

    injectStyles();

    var playlistContext = {
      playlistId: '',
      relHref: '',
      title: '',
      thumbnail: ''
    };

    var videoContext = {
      videoId: '',
      relHref: '',
      title: '',
      thumbnail: '',
      duration: 0,
      initialStartSeconds: 0
    };

    function closeOpenSearchDropdowns() {
      var openMenus = document.querySelectorAll('.results-menu.is-open');
      for (var i = 0; i < openMenus.length; i++) {
        openMenus[i].classList.remove('is-open');
        var btn = openMenus[i].querySelector('.results-menu-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        var dd = openMenus[i].querySelector('.results-menu-dropdown');
        if (dd) dd.classList.remove('is-dropup');
        var card = openMenus[i].closest('.results-video, .results-playlist');
        if (card) card.classList.remove('is-menu-open');
      }
    }

    function getSearchResultContext(triggerBtn) {
      var shareType = (triggerBtn.getAttribute('data-search-share') || '').trim().toLowerCase();
      var card = triggerBtn.closest('.results-playlist, .results-video');
      var isPlaylist = shareType === 'playlist' || Boolean(card && card.classList.contains('results-playlist'));

      var title = (triggerBtn.getAttribute('data-share-title') || '').trim();
      if (!title && card) {
        var titleNode = card.querySelector('.results-title');
        if (titleNode && titleNode.textContent) title = titleNode.textContent.trim();
      }

      var thumb = (triggerBtn.getAttribute('data-share-thumb') || '').trim();

      if (isPlaylist) {
        var listId = (triggerBtn.getAttribute('data-playlist-id') || '').trim();
        var plRelHref = (triggerBtn.getAttribute('data-share-href') || '').trim();
        if (!plRelHref && card) {
          var plLink = card.querySelector('a[href*="/playlist"]');
          if (plLink) plRelHref = (plLink.getAttribute('href') || '').trim();
        }
        if (!listId && plRelHref) {
          listId = extractPlaylistIdFromString(plRelHref);
        }
        return {
          type: 'playlist',
          playlistId: listId,
          relHref: plRelHref || (listId ? '/playlist?list=' + encodeURIComponent(listId) : ''),
          title: title,
          thumbnail: thumb
        };
      }

      var vidId = (triggerBtn.getAttribute('data-video-id') || '').trim();
      var vRelHref = (triggerBtn.getAttribute('data-share-href') || '').trim();
      if (!vRelHref && card) {
        var vLink = card.querySelector('a[href*="/watch"]');
        if (vLink) vRelHref = (vLink.getAttribute('href') || '').trim();
      }
      if (!vidId) {
        vidId = extractVideoIdFromString(vRelHref);
      }
      if (!thumb && vidId) {
        thumb = 'https://i.ytimg.com/vi/' + encodeURIComponent(vidId) + '/hqdefault.jpg';
      }

      var dur = 0;
      var rawDurAttr = triggerBtn.getAttribute('data-share-duration');
      if (rawDurAttr !== null && rawDurAttr !== '') {
        var numDur = Number(rawDurAttr);
        if (isFinite(numDur) && numDur > 0) {
          dur = Math.floor(numDur);
        }
      }
      if (!dur && card) {
        var durNode = card.querySelector('.video-length');
        if (durNode && durNode.textContent) {
          var parsedDur = parseTimestampSeconds(durNode.textContent);
          if (!isNaN(parsedDur) && parsedDur > 0) dur = parsedDur;
        }
      }

      return {
        type: 'video',
        videoId: vidId,
        relHref: vRelHref || (vidId ? '/watch?v=' + encodeURIComponent(vidId) : ''),
        title: title,
        thumbnail: thumb,
        duration: dur,
        initialStartSeconds: 0
      };
    }

    var playlistModalCtrl = createShareModalController({
      allowVideoOptions: false,
      isPlaylistShare: function() {
        return true;
      },
      getShareUrl: function() {
        return buildPlaylistShareUrlById(playlistContext.playlistId, playlistContext.relHref);
      },
      getTitle: function() {
        return playlistContext.title || '';
      },
      getThumbnail: function() {
        return playlistContext.thumbnail || '';
      },
      getUrlInputAriaLabel: function() {
        return 'Playlist link';
      },
      getMailtoFallbackSubject: function() {
        return 'Check out this playlist';
      },
      mountBackdrop: mountStandaloneBackdrop
    });

    var videoModalCtrl = createShareModalController({
      allowVideoOptions: true,
      isPlaylistShare: function() {
        return false;
      },
      getShareUrl: function(includeStart, startSecs, embedType) {
        var ts = includeStart ? startSecs : NaN;
        return buildVideoShareUrlById(videoContext.videoId, videoContext.relHref, ts, embedType);
      },
      getTitle: function() {
        return videoContext.title || '';
      },
      getThumbnail: function() {
        return videoContext.thumbnail || '';
      },
      getEmbedUrl: function() {
        var vid = videoContext.videoId;
        return vid
          ? '/embed/' + encodeURIComponent(vid) + '?showHow=true'
          : '/embed/?showHow=true';
      },
      getDuration: function() {
        return videoContext.duration || 0;
      },
      getInitialStartSeconds: function() {
        return videoContext.initialStartSeconds || 0;
      },
      getUrlInputAriaLabel: function() {
        return 'Video link';
      },
      getMailtoFallbackSubject: function() {
        return 'Watch this video';
      },
      mountBackdrop: mountStandaloneBackdrop
    });

    function closeAllModals() {
      playlistModalCtrl.close();
      videoModalCtrl.close();
    }

    function openSearchPlaylistShare(playlistId, title, thumbnail) {
      if (document.body) {
        document.body.setAttribute('data-poke-share-target', 'playlist');
      }
      playlistContext = {
        playlistId: playlistId || '',
        relHref: playlistId ? '/playlist?list=' + encodeURIComponent(playlistId) : '',
        title: title || '',
        thumbnail: thumbnail || ''
      };
      videoModalCtrl.close();
      playlistModalCtrl.open();
    }

    function openSearchVideoShare(videoId, title, thumbnail, durationSeconds) {
      if (document.body) {
        document.body.setAttribute('data-poke-share-target', 'video');
      }
      videoContext = {
        videoId: videoId || '',
        relHref: videoId ? '/watch?v=' + encodeURIComponent(videoId) : '',
        title: title || '',
        thumbnail: thumbnail || (videoId ? 'https://i.ytimg.com/vi/' + encodeURIComponent(videoId) + '/hqdefault.jpg' : ''),
        duration: (typeof durationSeconds === 'number' && isFinite(durationSeconds) && durationSeconds > 0) ? durationSeconds : 0,
        initialStartSeconds: 0
      };
      playlistModalCtrl.close();
      videoModalCtrl.open();
    }

    document.addEventListener('click', function(evt) {
      var searchShareBtn = findClosest(evt.target, '[data-search-share]');
      if (searchShareBtn) {
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        closeOpenSearchDropdowns();
        var ctx = getSearchResultContext(searchShareBtn);
        if (ctx.type === 'playlist') {
          if (document.body) {
            document.body.setAttribute('data-poke-share-target', 'playlist');
          }
          playlistContext = ctx;
          videoModalCtrl.close();
          playlistModalCtrl.open();
        } else {
          if (document.body) {
            document.body.setAttribute('data-poke-share-target', 'video');
          }
          videoContext = ctx;
          playlistModalCtrl.close();
          videoModalCtrl.open();
        }
      }
    }, true);

    window.addEventListener('resize', function() {
      if (playlistModalCtrl.isOpen()) {
        playlistModalCtrl.syncScrollButtons();
      }
      if (videoModalCtrl.isOpen()) {
        videoModalCtrl.syncScrollButtons();
      }
    }, false);

    window.Alabaster = window.Alabaster || {};
    window.Alabaster.Share = {
      open: openSearchVideoShare,
      openVideo: openSearchVideoShare,
      openPlaylist: openSearchPlaylistShare,
      close: closeAllModals,
      isOpen: function() {
        return playlistModalCtrl.isOpen() || videoModalCtrl.isOpen();
      },
      switchtothebirdie: function() {
        playlistModalCtrl.switchtothebirdie();
        videoModalCtrl.switchtothebirdie();
      }
    };

    return true;
  }

  function tryInitWatch() {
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
    var mode = detectPageMode();
    if (mode === 'playlist') {
      attachShareToPlaylist();
      return;
    }
    if (mode === 'search') {
      attachShareToSearch();
      return;
    }

    watchUrlStartParam = getStartTimeFromUrl();
    var hasUrlStart = !isNaN(watchUrlStartParam) && watchUrlStartParam > 0;
    var shareDisabled = isShareDisabled();

    if (shareDisabled && !hasUrlStart) return;

    if (hasUrlStart) {
      tryInitWatchStartTime();
    }
    if (!shareDisabled) {
      tryInitWatch();
    }

    var domObs = null;
    var attempts = 0;
    var pollId = setInterval(function() {
      var curShareDisabled = isShareDisabled();
      attempts++;
      if (hasUrlStart && !watchUrlStartApplied) {
        tryInitWatchStartTime();
      }
      if (!curShareDisabled) {
        tryInitWatch();
      }
      var bar = document.querySelector('.video-js .vjs-control-bar');
      var shareDone = curShareDisabled || Boolean(bar && bar._alabasterShareAttached);
      var startDone = !hasUrlStart || watchUrlStartApplied;
      if ((shareDone && startDone) || attempts >= 120) {
        clearInterval(pollId);
        if (curShareDisabled && startDone && domObs) {
          domObs.disconnect();
        }
      }
    }, 150);

    if (typeof window.MutationObserver === 'function') {
      var obsTarget = document.documentElement || document.body;
      if (obsTarget) {
        domObs = new MutationObserver(function() {
          var curShareDisabled = isShareDisabled();
          if (hasUrlStart && !watchUrlStartApplied) {
            tryInitWatchStartTime();
          }
          if (!curShareDisabled) {
            tryInitWatch();
          }
          if (curShareDisabled && (!hasUrlStart || watchUrlStartApplied)) {
            domObs.disconnect();
          }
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