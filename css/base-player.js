// in the beginning.... god made mrrprpmnaynayaynaynayanyuwuuuwmauwnwanwaumawp :p
 

 /**
 * @license
 * Video.js 8.x <http://videojs.com/>
 * Copyright Brightcove, Inc. <https://www.brightcove.com/>
 * Available under Apache License Version 2.0
 * <https://github.com/videojs/video.js/blob/main/LICENSE>
 *
 * Includes vtt.js <https://github.com/mozilla/vtt.js>
 * Available under Apache License Version 2.0
 * <https://github.com/mozilla/vtt.js/blob/main/LICENSE>
 * /////////////////////////////////////////////////////////////////////////////////////
 * credits:
 * 100% puppy made code! 0 slop guarenteed!
 * works amazing :3
 * code has not been llm-generated. used sources: 
 * stackoverflow :p
 * this works, 100%! no issues..at all!!
 * UNDER GPL 3-OR-LATER license, but i think video.js istelf is Apache 2.0, so basically this code, the players code is gpl3, u get wha we mean :3
 * gay!
 * ///////////////////////////////////////////////////////////////////////////
 * "It takes a lot of hard work to make something simple." ~ Steve Jobs 
 */
const SyncLevel = {
  driftSeconds: 0,
  driftMs: 0,
  synced: true,
  status: 'initializing',
  videoTime: 0,
  audioTime: 0,
  videoReadyState: 0,
  audioReadyState: 0,
  videoBufferAhead: 0,
  audioBufferAhead: 0,
  buffering: false,
  longVideoMode: false,
  highResMode: false,
  error: null,
  valueOf: function() {
    return this.driftMs;
  },
  toString: function() {
    return this.status + ' | drift: ' + this.driftMs + 'ms | synced: ' + this.synced + ' | vBuf: ' + this.videoBufferAhead + 's | aBuf: ' + this.audioBufferAhead + 's';
  }
};
window.SyncLevel = SyncLevel;

(function() {
  'use strict';

  const qs = new URLSearchParams(window.location.search);
  const qua = qs.get("quality") || "";

  const ALL_LANGS = [{"code":"auto","name":"Detect Language"},{"code":"ab","name":"Abkhaz"},{"code":"ace","name":"Acehnese"},{"code":"ach","name":"Acholi"},{"code":"aa","name":"Afar"},{"code":"af","name":"Afrikaans"},{"code":"sq","name":"Albanian"},{"code":"alz","name":"Alur"},{"code":"am","name":"Amharic"},{"code":"ar","name":"Arabic"},{"code":"hy","name":"Armenian"},{"code":"as","name":"Assamese"},{"code":"av","name":"Avar"},{"code":"awa","name":"Awadhi"},{"code":"ay","name":"Aymara"},{"code":"az","name":"Azerbaijani"},{"code":"ban","name":"Balinese"},{"code":"bal","name":"Baluchi"},{"code":"bm","name":"Bambara"},{"code":"bci","name":"Baoulé"},{"code":"ba","name":"Bashkir"},{"code":"eu","name":"Basque"},{"code":"btx","name":"Batak Karo"},{"code":"bts","name":"Batak Simalungun"},{"code":"bbc","name":"Batak Toba"},{"code":"be","name":"Belarusian"},{"code":"bem","name":"Bemba"},{"code":"bn","name":"Bengali"},{"code":"bew","name":"Betawi"},{"code":"bho","name":"Bhojpuri"},{"code":"bik","name":"Bikol"},{"code":"bs","name":"Bosnian"},{"code":"br","name":"Breton"},{"code":"bg","name":"Bulgarian"},{"code":"bua","name":"Buryat"},{"code":"yue","name":"Cantonese"},{"code":"ca","name":"Catalan"},{"code":"ceb","name":"Cebuano"},{"code":"ch","name":"Chamorro"},{"code":"ce","name":"Chechen"},{"code":"ny","name":"Chichewa"},{"code":"zh-CN","name":"Chinese (Simplified)"},{"code":"zh-TW","name":"Chinese (Traditional)"},{"code":"chk","name":"Chuukese"},{"code":"cv","name":"Chuvash"},{"code":"co","name":"Corsican"},{"code":"crh","name":"Crimean Tatar (Cyrillic)"},{"code":"crh-Latn","name":"Crimean Tatar (Latin)"},{"code":"hr","name":"Croatian"},{"code":"cs","name":"Czech"},{"code":"da","name":"Danish"},{"code":"fa-AF","name":"Dari"},{"code":"dv","name":"Dhivehi"},{"code":"din","name":"Dinka"},{"code":"doi","name":"Dogri"},{"code":"dov","name":"Dombe"},{"code":"nl","name":"Dutch"},{"code":"dyu","name":"Dyula"},{"code":"dz","name":"Dzongkha"},{"code":"en","name":"English"},{"code":"eo","name":"Esperanto"},{"code":"et","name":"Estonian"},{"code":"ee","name":"Ewe"},{"code":"fo","name":"Faroese"},{"code":"fj","name":"Fijian"},{"code":"tl","name":"Filipino"},{"code":"fi","name":"Finnish"},{"code":"fon","name":"Fon"},{"code":"fr","name":"French"},{"code":"fr-CA","name":"French (Canada)"},{"code":"fy","name":"Frisian"},{"code":"fur","name":"Friulian"},{"code":"ff","name":"Fulani"},{"code":"gaa","name":"Ga"},{"code":"gl","name":"Galician"},{"code":"ka","name":"Georgian"},{"code":"de","name":"German"},{"code":"el","name":"Greek"},{"code":"gn","name":"Guarani"},{"code":"gu","name":"Gujarati"},{"code":"ht","name":"Haitian Creole"},{"code":"cnh","name":"Hakha Chin"},{"code":"ha","name":"Hausa"},{"code":"haw","name":"Hawaiian"},{"code":"iw","name":"Hebrew"},{"code":"hil","name":"Hiligaynon"},{"code":"hi","name":"Hindi"},{"code":"hmn","name":"Hmong"},{"code":"hu","name":"Hungarian"},{"code":"hrx","name":"Hunsrik"},{"code":"iba","name":"Iban"},{"code":"is","name":"Icelandic"},{"code":"ig","name":"Igbo"},{"code":"ilo","name":"Ilocano"},{"code":"id","name":"Indonesian"},{"code":"iu-Latn","name":"Inuktut (Latin)"},{"code":"iu","name":"Inuktut (Syllabics)"},{"code":"ga","name":"Irish"},{"code":"it","name":"Italian"},{"code":"jam","name":"Jamaican Patois"},{"code":"ja","name":"Japanese"},{"code":"jw","name":"Javanese"},{"code":"kac","name":"Jingpo"},{"code":"kl","name":"Kalaallisut"},{"code":"kn","name":"Kannada"},{"code":"kr","name":"Kanuri"},{"code":"pam","name":"Kapampangan"},{"code":"kk","name":"Kazakh"},{"code":"kha","name":"Khasi"},{"code":"km","name":"Khmer"},{"code":"cgg","name":"Kiga"},{"code":"kg","name":"Kikongo"},{"code":"rw","name":"Kinyarwanda"},{"code":"ktu","name":"Kituba"},{"code":"trp","name":"Kokborok"},{"code":"kv","name":"Komi"},{"code":"gom","name":"Konkani"},{"code":"ko","name":"Korean (PROK)"},{"code":"kri","name":"Krio"},{"code":"ku","name":"Kurdish (Kurmanji)"},{"code":"ckb","name":"Kurdish (Sorani)"},{"code":"ky","name":"Kyrgyz"},{"code":"lo","name":"Lao"},{"code":"ltg","name":"Latgalian"},{"code":"la","name":"Latin"},{"code":"lv","name":"Latvian"},{"code":"lij","name":"Ligurian"},{"code":"li","name":"Limburgish"},{"code":"ln","name":"Lingala"},{"code":"lt","name":"Lithuanian"},{"code":"lmo","name":"Lombard"},{"code":"lg","name":"Luganda"},{"code":"luo","name":"Luo"},{"code":"lb","name":"Luxembourgish"},{"code":"mk","name":"Macedonian"},{"code":"mad","name":"Madurese"},{"code":"mai","name":"Maithili"},{"code":"mak","name":"Makassar"},{"code":"mg","name":"Malagasy"},{"code":"ms","name":"Malay"},{"code":"ms-Arab","name":"Malay (Jawi)"},{"code":"ml","name":"Malayalam"},{"code":"mt","name":"Maltese"},{"code":"mam","name":"Mam"},{"code":"gv","name":"Manx"},{"code":"mi","name":"Maori"},{"code":"mr","name":"Marathi"},{"code":"mh","name":"Marshallese"},{"code":"mwr","name":"Marwadi"},{"code":"mfe","name":"Mauritian Creole"},{"code":"chm","name":"Meadow Mari"},{"code":"mni-Mtei","name":"Meiteilon (Manipuri)"},{"code":"min","name":"Minang"},{"code":"lus","name":"Mizo"},{"code":"mn","name":"Mongolian"},{"code":"my","name":"Myanmar (Burmese)"},{"code":"bm-Nkoo","name":"NKo"},{"code":"nhe","name":"Nahuatl (Eastern Huasteca)"},{"code":"ndc-ZW","name":"Ndau"},{"code":"nr","name":"Ndebele (South)"},{"code":"new","name":"Nepalbhasa (Newari)"},{"code":"ne","name":"Nepali"},{"code":"no","name":"Norwegian"},{"code":"nus","name":"Nuer"},{"code":"oc","name":"Occitan"},{"code":"or","name":"Odia (Oriya)"},{"code":"om","name":"Oromo"},{"code":"os","name":"Ossetian"},{"code":"pag","name":"Pangasinan"},{"code":"pap","name":"Papiamento"},{"code":"ps","name":"Pashto"},{"code":"fa","name":"Persian"},{"code":"pl","name":"Polish"},{"code":"pt","name":"Portuguese (Brazil)"},{"code":"pt-PT","name":"Portuguese (Portugal)"},{"code":"pa","name":"Punjabi (Gurmukhi)"},{"code":"pa-Arab","name":"Punjabi (Shahmukhi)"},{"code":"qu","name":"Quechua"},{"code":"kek","name":"Qʼeqchiʼ"},{"code":"rom","name":"Romani"},{"code":"ro","name":"Romanian"},{"code":"rn","name":"Rundi"},{"code":"ru","name":"Russian"},{"code":"se","name":"Sami (North)"},{"code":"sm","name":"Samoan"},{"code":"sg","name":"Sango"},{"code":"sa","name":"Sanskrit"},{"code":"sat-Latn","name":"Santali (Latin)"},{"code":"sat","name":"Santali (Ol Chiki)"},{"code":"gd","name":"Scots Gaelic"},{"code":"nso","name":"Sepedi"},{"code":"sr","name":"Serbian"},{"code":"st","name":"Sesotho"},{"code":"crs","name":"Seychellois Creole"},{"code":"shn","name":"Shan"},{"code":"sn","name":"Shona"},{"code":"scn","name":"Sicilian"},{"code":"szl","name":"Silesian"},{"code":"sd","name":"Sindhi"},{"code":"si","name":"Sinhala"},{"code":"sk","name":"Slovak"},{"code":"sl","name":"Slovenian"},{"code":"so","name":"Somali"},{"code":"es","name":"Spanish"},{"code":"su","name":"Sundanese"},{"code":"sus","name":"Susu"},{"code":"sw","name":"Swahili"},{"code":"ss","name":"Swati"},{"code":"sv","name":"Swedish"},{"code":"ty","name":"Tahitian"},{"code":"tg","name":"Tajik"},{"code":"ber-Latn","name":"Tamazight"},{"code":"ber","name":"Tamazight (Tifinagh)"},{"code":"ta","name":"Tamil"},{"code":"tt","name":"Tatar"},{"code":"te","name":"Telugu"},{"code":"tet","name":"Tetum"},{"code":"th","name":"Thai"},{"code":"bo","name":"Tibetan"},{"code":"ti","name":"Tigrinya"},{"code":"tiv","name":"Tiv"},{"code":"tpi","name":"Tok Pisin"},{"code":"to","name":"Tongan"},{"code":"lua","name":"Tshiluba"},{"code":"ts","name":"Tsonga"},{"code":"tn","name":"Tswana"},{"code":"tcy","name":"Tulu"},{"code":"tum","name":"Tumbuka"},{"code":"tr","name":"Turkish"},{"code":"tk","name":"Turkmen"},{"code":"tyv","name":"Tuvan"},{"code":"ak","name":"Twi"},{"code":"udm","name":"Udmurt"},{"code":"uk","name":"Ukrainian"},{"code":"ur","name":"Urdu"},{"code":"ug","name":"Uyghur"},{"code":"uz","name":"Uzbek"},{"code":"ve","name":"Venda"},{"code":"vec","name":"Venetian"},{"code":"vi","name":"Vietnamese"},{"code":"war","name":"Waray"},{"code":"cy","name":"Welsh"},{"code":"wo","name":"Wolof"},{"code":"xh","name":"Xhosa"},{"code":"sah","name":"Yakut"},{"code":"yi","name":"Yiddish"},{"code":"yo","name":"Yoruba"},{"code":"yua","name":"Yucatec Maya"},{"code":"zap","name":"Zapotec"},{"code":"zu","name":"Zulu"}];

  const STORAGE_KEYS = [
    { id: 'volume', key: 'alabaster_volume', legacy: null },
    { id: 'muted', key: 'alabaster_muted', legacy: null },
    { id: 'legacy_desc_btn', key: 'dont_use_alabaster_style_description_opening_fs', legacy: 'DontUseAlabasterStyleDescriptionOpeningFS' },
    { id: 'disable_fs_discover', key: 'close_full_screen_discover', legacy: 'CloseFullScreenDiscover' },
    { id: 'disable_endscreen_rec', key: 'alabaster_disable_endscreen_recommendations', legacy: null },
    { id: 'play_next_video', key: 'play_next_video_v2', legacy: null },
    { id: 'show_dislikes_fs_desc', key: 'show_dislikes_on_full_screen_desc', legacy: 'ShowDislikesOnFullScreenDesc' },
    { id: 'hide_verify_badge_fs_desc', key: 'dont_show_verified_badge_on_pop_up_description', legacy: 'DontShowVerifiedBadgeOnPopUpDescription' },
    { id: 'disable_rec_shortcut', key: 'alabaster_dont_use_youtube_style_recommendations_shortcut', legacy: 'AlabasterDontUseYoutubeStyleRecommendationsShortcut' },
    { id: 'disable_yt_captions', key: 'dont_use_youtube_style_captions', legacy: 'DontUseYoutubeStyleCapitions' },
    { id: 'disable_save_subtitle', key: 'dont_save_subtitle_state', legacy: 'DontSaveSubtitleState' },
    { id: 'disable_hold_2x', key: 'alabaster_disable_attention_span_fixer', legacy: 'AlabasterDisableAttentionSpanFixer' },
    { id: 'disable_autoplay', key: 'alabaster_disable_autoplay', legacy: 'alabasterdisableautoplay' },
    { id: 'sub_default_system_lang', key: 'alabaster_subtitle_default_use_system_language', legacy: 'AlabasterSubtitleDefaultUseSystemLanguge' },
    { id: 'enable_auto_subtitle', key: 'alabaster_enable_auto_subtitle', legacy: 'AlabasterEnableAutoSubtitle' },
    { id: 'sub_enabled', key: 'alabaster_subtitles_enabled', legacy: null },
    { id: 'sub_lang', key: 'alabaster_subtitles_lang', legacy: null },
    { id: 'sub_label', key: 'alabaster_subtitles_label', legacy: null },
    { id: 'sub_autotranslate_code', key: 'alabaster_subtitles_autotranslate_code', legacy: null },
    { id: 'sub_autotranslate_name', key: 'alabaster_subtitles_autotranslate_name', legacy: null },
    { id: 'browser_check_bypass_forever', key: 'alabaster_bypass_browser_check', legacy: null },
    { id: 'browser_check_hit_count', key: 'alabaster_browser_check_count', legacy: null },
    { id: 'theater_mode', key: 'theaterMode', legacy: null },
    { id: 'repeat_color_mode', key: 'alabaster_repeat_section_color_mode', legacy: null },
    { id: 'repeat_custom_color', key: 'alabaster_repeat_section_custom_color', legacy: null }
  ];

  function findStorageKeyEntry(idOrKey) {
    for (var i = 0; i < STORAGE_KEYS.length; i++) {
      var item = STORAGE_KEYS[i];
      if (item.id === idOrKey || item.key === idOrKey || (item.legacy && item.legacy === idOrKey)) {
        return item;
      }
    }
    return null;
  }

  function migrateStorageEntry(item) {
    if (!item || !item.legacy) return;
    try {
      var legacyVal = localStorage.getItem(item.legacy);
      if (legacyVal !== null) {
        var currentVal = localStorage.getItem(item.key);
        if (currentVal === null) {
          localStorage.setItem(item.key, legacyVal);
        }
        localStorage.removeItem(item.legacy);
      }
    } catch (_) {}
  }

  function migrateStorageKeys() {
    for (var i = 0; i < STORAGE_KEYS.length; i++) {
      migrateStorageEntry(STORAGE_KEYS[i]);
    }
  }

  function getStorageValue(idOrKey) {
    var entry = findStorageKeyEntry(idOrKey);
    if (entry) migrateStorageEntry(entry);
    var targetKey = entry ? entry.key : idOrKey;
    try {
      return localStorage.getItem(targetKey);
    } catch (_) {
      return null;
    }
  }

  function setStorageValue(idOrKey, value) {
    var entry = findStorageKeyEntry(idOrKey);
    var targetKey = entry ? entry.key : idOrKey;
    try {
      localStorage.setItem(targetKey, String(value));
      if (entry && entry.legacy) {
        localStorage.removeItem(entry.legacy);
      }
    } catch (_) {}
  }

  function isStorageFlagEnabled(idOrKey) {
    var val = getStorageValue(idOrKey);
    if (!val) return false;
    var norm = String(val).trim().toLowerCase();
    return norm === 'true' || norm === '1' || norm === 'yes';
  }

  migrateStorageKeys();
  window.addEventListener('storage', function(evt) {
    if (evt && evt.key) {
      var entry = findStorageKeyEntry(evt.key);
      if (entry && entry.legacy === evt.key && evt.newValue !== null) {
        try {
          localStorage.setItem(entry.key, evt.newValue);
          localStorage.removeItem(entry.legacy);
        } catch (_) {}
      }
    } else {
      migrateStorageKeys();
    }
  }, false);

  function readSavedVolumePrefs() {
    var savedVol = getStorageValue('volume');
    var savedMute = getStorageValue('muted');
    var hasMute = savedMute !== null;
    var isMutedSaved = savedMute === '1' || savedMute === 'true';
    var volume = null;
    if (savedVol !== null) {
      var v = parseFloat(savedVol);
      if (!isNaN(v) && isFinite(v)) {
        var clamped = Math.max(0, Math.min(1, v));
        if (clamped <= 0.005 && !isMutedSaved) {
          clamped = 1;
          setStorageValue('volume', '1');
        }
        volume = clamped;
      }
    }
    return {
      hasVol: volume !== null,
      volume: volume,
      hasMute: hasMute,
      muted: isMutedSaved
    };
  }

  function applySavedVolumeToElements(player, videoEl, audioEl) {
    try {
      var prefs = readSavedVolumePrefs();
      if (prefs.hasVol) {
        if (videoEl && Math.abs(videoEl.volume - prefs.volume) > 0.0005) videoEl.volume = prefs.volume;
        if (audioEl && Math.abs(audioEl.volume - prefs.volume) > 0.0005) audioEl.volume = prefs.volume;
        if (player && typeof player.volume === 'function') player.volume(prefs.volume);
      }
      if (prefs.hasMute) {
        if (videoEl && Boolean(videoEl.muted) !== prefs.muted) videoEl.muted = prefs.muted;
        if (audioEl && Boolean(audioEl.muted) !== prefs.muted) audioEl.muted = prefs.muted;
        if (player && typeof player.muted === 'function') player.muted(prefs.muted);
      }
    } catch (_) {}
  }

  var earlyMediaObserver = null;

  function stopEarlyMediaObserver() {
    if (earlyMediaObserver) {
      try { earlyMediaObserver.disconnect(); } catch (_) {}
      earlyMediaObserver = null;
    }
  }

  function applyEarlyMediaPrep() {
    var rawVideo = document.querySelector('video.video-js, video');
    var rawAudio = document.querySelector('audio');
    if (!rawVideo && !rawAudio) return;

    applySavedVolumeToElements(null, rawVideo, rawAudio);

    if (!rawVideo) return;
    if (rawVideo._alabasterOrigAutoplayAttr === undefined) {
      rawVideo._alabasterOrigAutoplayAttr = rawVideo.getAttribute('autoplay');
    }

    var origAutoplayAttr = rawVideo._alabasterOrigAutoplayAttr;
    var dataSetup = rawVideo.getAttribute('data-setup') || '';
    var explicitNoAutoplay = (
      isStorageFlagEnabled('disable_autoplay') ||
      origAutoplayAttr === 'false' ||
      qs.get('autoplay') === '0' ||
      qs.get('autoplay') === 'false' ||
      dataSetup.indexOf('"autoplay":false') !== -1
    );
    var isMuxedMedium = qua.toLowerCase() === 'medium';
    var hasSeparateAudio = Boolean(getValidAudioSrc(rawAudio));

    if (rawAudio && !isMuxedMedium) {
      rawAudio.autoplay = false;
      rawAudio.removeAttribute('autoplay');
      try { HTMLMediaElement.prototype.pause.call(rawAudio); } catch (_) {}
    }

    if ((!isMuxedMedium && hasSeparateAudio) || explicitNoAutoplay) {
      rawVideo.autoplay = false;
      rawVideo.removeAttribute('autoplay');
      try { HTMLMediaElement.prototype.pause.call(rawVideo); } catch (_) {}
      if (rawAudio) {
        rawAudio.autoplay = false;
        rawAudio.removeAttribute('autoplay');
        try { HTMLMediaElement.prototype.pause.call(rawAudio); } catch (_) {}
      }
      if (!isMuxedMedium && hasSeparateAudio && document.hidden && explicitNoAutoplay) {
        rawVideo.preload = 'metadata';
      }
    }
  }

  applyEarlyMediaPrep();
  if (document.readyState === 'loading' && typeof window.MutationObserver === 'function') {
    var earlyObsTarget = document.documentElement || document;
    if (earlyObsTarget) {
      earlyMediaObserver = new MutationObserver(function() {
        applyEarlyMediaPrep();
      });
      earlyMediaObserver.observe(earlyObsTarget, { childList: true, subtree: true });
    }
  }

  function formatShortPublishDate(rawDateStr) {
    var str = String(rawDateStr || '').trim();
    var parts = str.split(/\s+/);
    var day = parts[0] || '';
    var monthRaw = parts[1] || '';
    var year = parts[2] || '';
    var shortMonth = monthRaw
      ? monthRaw.charAt(0).toUpperCase() + monthRaw.slice(1, 3).toLowerCase()
      : '';
    var dayMonth = (day + ' ' + shortMonth).trim();
    var currentYear = String(new Date().getFullYear());

    if (year === currentYear) {
      return {
        top: dayMonth,
        bottom: year
      };
    }
    return {
      top: year,
      bottom: dayMonth
    };
  }

  var config = {
    minPlayBuffer: 0.25,
    minResumeBuffer: 0.65,
    longVideoThresholdSec: 600,
    ultraLongVideoThresholdSec: 1800,
    longMinPlayBuffer: 0.50,
    longMinResumeBuffer: 1.05,
    ultraLongMinPlayBuffer: 0.65,
    ultraLongMinResumeBuffer: 1.35,
    highResMinPlayBuffer: 0.65,
    highResMinResumeBuffer: 1.25,
    endTolerance: 0.85,
    alignThreshold: 0.01,
    maxStartDesyncSec: 0.015,
    driftTolerance: 0.03,
    heavyDriftTolerance: 0.03,
    hardSeekDrift: 0.03,
    heavyHardSeekDrift: 0.03,
    syncCooldownMs: 2600,
    longSyncCooldownMs: 3000,
    watchdogMs: 90,
    tickMs: 25,
    seekTimeoutMs: 1800,
    longSeekTimeoutMs: 3200,
    highResSeekTimeoutMs: 3600,
    startupProtectionMs: 5500
  };

  window.Alabaster = {
    active: false,
    muxedMode: false,
    audioOnly: false,
    testErrorActive: false,
    storageKeys: STORAGE_KEYS,
    onAudioOnlyChange: null,
    _showErrorUI: null,
    _hideErrorUI: null,
    _pendingErrorUI: null,
    _showPlayOverlay: null,
    _hidePlayOverlay: null,
    _hideEndscreen: null,
    _onPlayOverlayClick: null,
    _playOverlayPending: false,
    _awaitingManualStart: false,
    _unlockManualStart: null,
    _showLoopedIndicator: null,
    _hideLoopedIndicator: null,
    _setSyncedPlaybackRate: null,
    _repeatSection: null,
    _gifMakerOpen: false,
    _lyricShareOpen: false,
    _suppressVolumePersistUntil: 0,
    _frameStats: {
      lastRawTotal: 0,
      lastRawDropped: 0,
      cleanTotal: 0,
      cleanDropped: 0,
      initialized: false
    },
    setAudioOnly: function(active) {
      this.audioOnly = Boolean(active);
      if (typeof this.onAudioOnlyChange === 'function') {
        this.onAudioOnlyChange(this.audioOnly);
      }
    },
    EnableTestErrorUi: function(subtitleMessage, headlineTitle) {
      this.testErrorActive = true;
      var titleText = headlineTitle || 'Video unavailable';
      var subText = subtitleMessage || 'An error occurred while loading the media streams. Please try again later.';
      SyncLevel.error = 'ALABASTER_TEST_ERR';
      SyncLevel.status = 'error-test-ui';
      showCustomErrorUI(subText, titleText, true, false);
      return 'Alabaster test error UI enabled';
    },
    DisableTestUI: function() {
      this.testErrorActive = false;
      SyncLevel.error = null;
      this._pendingErrorUI = null;
      if (typeof this._hideErrorUI === 'function') {
        this._hideErrorUI();
      }
      if (typeof this._hideLoopedIndicator === 'function') {
        this._hideLoopedIndicator();
      }
      return 'Alabaster test error UI disabled';
    },
    DisableTestErrorUi: function() {
      return this.DisableTestUI();
    }
  };

  function showCustomErrorUI(subMsg, headlineMsg, isTest, forceRefresh) {
    if (typeof window.Alabaster._showErrorUI === 'function') {
      window.Alabaster._showErrorUI(subMsg, headlineMsg, isTest, forceRefresh);
    } else {
      window.Alabaster._pendingErrorUI = {
        subMsg: subMsg,
        headlineMsg: headlineMsg,
        isTest: Boolean(isTest),
        forceRefresh: Boolean(forceRefresh)
      };
    }
  }

  function formatMediaErrorMessage(err, fallbackMsg) {
    if (!err) return fallbackMsg || 'An error occurred while loading the media streams. Please try again later.';
    var code = Number(err.code) || 0;
    if (code === 2) {
      return 'A network error caused the media download to fail. Please check your connection and try again.';
    }
    if (code === 3) {
      return 'The media playback was aborted due to a decoding error or unsupported media features.';
    }
    if (code === 4) {
      return 'The media could not be loaded, either because the server or network failed or because the format is not supported.';
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message.trim();
    }
    return fallbackMsg || 'An error occurred while loading the media streams. Please try again later.';
  }

  function disableVjsErrorOverlay(player) {
    if (!player) return;
    try {
      if (player.errorDisplay) {
        if (typeof player.errorDisplay.close === 'function') {
          try { player.errorDisplay.close(); } catch (_) {}
        }
        player.errorDisplay.open = function() {};
        player.errorDisplay.fill = function() {};
        player.errorDisplay.content = function() { return ''; };
        var edEl = typeof player.errorDisplay.el === 'function' ? player.errorDisplay.el() : null;
        if (edEl && edEl.style) {
          edEl.style.setProperty('display', 'none', 'important');
        }
      }
    } catch (_) {}
    var root = typeof player.el === 'function' ? player.el() : null;
    if (root) {
      var errDisplays = root.querySelectorAll('.vjs-error-display');
      for (var i = 0; i < errDisplays.length; i++) {
        errDisplays[i].style.setProperty('display', 'none', 'important');
      }
    }
  }

  function showPlayOverlay() {
    window.Alabaster._playOverlayPending = true;
    if (typeof window.Alabaster._showPlayOverlay === 'function') {
      window.Alabaster._showPlayOverlay();
    }
  }

  function hidePlayOverlay() {
    window.Alabaster._playOverlayPending = false;
    if (typeof window.Alabaster._hidePlayOverlay === 'function') {
      window.Alabaster._hidePlayOverlay();
    }
  }

  function unlockManualStart() {
    window.Alabaster._awaitingManualStart = false;
    if (typeof window.Alabaster._unlockManualStart === 'function') {
      window.Alabaster._unlockManualStart();
    }
  }

  function isPlayPauseShortcutKey(evt) {
    if (!evt || !evt.isTrusted) return false;
    if (evt.ctrlKey || evt.altKey || evt.metaKey) return false;
    var activeEl = document.activeElement;
    var activeTag = activeEl && activeEl.tagName ? activeEl.tagName.toLowerCase() : '';
    var targetTag = evt.target && evt.target.tagName ? evt.target.tagName.toLowerCase() : '';
    if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || (activeEl && activeEl.isContentEditable) ||
        targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select' || (evt.target && evt.target.isContentEditable)) {
      return false;
    }
    var raw = evt.key || '';
    if (!raw) return false;
    var normalized = raw.length === 1
      ? (evt.shiftKey ? raw : raw.toLowerCase())
      : raw.toLowerCase();
    var playKey = 'k';
    var playAltKey = ' ';
    try {
      var saved = JSON.parse(localStorage.getItem('AlabasterCustomKeybinds') || '{}');
      if (saved && typeof saved === 'object') {
        if (typeof saved.playPause === 'string' && saved.playPause.length > 0) playKey = saved.playPause;
        if (typeof saved.playPauseAlt === 'string' && saved.playPauseAlt.length > 0) playAltKey = saved.playPauseAlt;
      }
    } catch (_) {}
    return normalized === playKey || normalized === playAltKey || evt.code === 'Space' || raw === ' ';
  }

  var compat = {
    now: function() {
      return Date.now();
    },
    raf: function(fn) {
      if (document.hidden) {
        return setTimeout(fn, 16);
      }
      return (window.requestAnimationFrame || function(cb) { return setTimeout(cb, 16); })(fn);
    },
    getMeta: function(selector) {
      var el = document.querySelector(selector);
      return (el && el.content) ? el.content.trim() : '';
    },
    isTouchLayout: function() {
      var coarse = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
      return Boolean(coarse);
    },
    proxyThumbnailUrl: function(rawUrl) {
      if (!rawUrl || typeof rawUrl !== 'string') return '';
      var trimmed = rawUrl.trim();
      if (!trimmed) return '';
      var proxyBase = window.proxyurl;
      if (!proxyBase) return trimmed;
      if (trimmed.indexOf(proxyBase) === 0) return trimmed;
      try {
        var parsed = new URL(trimmed, window.location.href);
        var host = (parsed.hostname || '').toLowerCase();
        if (host.indexOf('ytimg.com') !== -1 || host.indexOf('ytimage') !== -1 || host.indexOf('ggpht.com') !== -1 || host.indexOf('googleusercontent.com') !== -1 || host.indexOf('img.') !== -1 || host.indexOf('image') !== -1) {
          return proxyBase + encodeURIComponent(parsed.href);
        }
        return parsed.href;
      } catch (_) {
        return trimmed;
      }
    },
    lockPitch: function(media) {
      var keys = ['preservesPitch', 'mozPreservesPitch', 'webkitPreservesPitch'];
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] in media) media[keys[i]] = true;
      }
    },
    safePlay: function(playFn) {
      try {
        var p = playFn();
        if (p && typeof p.catch === 'function') p.catch(function() {});
        return p;
      } catch (_) {
        return null;
      }
    },
    formatClock: function(seconds) {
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
    },
    formatPreciseClock: function(seconds) {
      if (isNaN(seconds) || seconds < 0 || !isFinite(seconds)) return '0:00';
      var rounded = Math.round(seconds * 10) / 10;
      var whole = Math.floor(rounded);
      var tenths = Math.round((rounded - whole) * 10);
      var base = compat.formatClock(whole);
      if (tenths > 0) {
        return base + '.' + tenths;
      }
      return base;
    },
    formatFileTimestamp: function(seconds) {
      var s = Math.max(0, Math.round(Number(seconds) || 0));
      var hrs = Math.floor(s / 3600);
      var mins = Math.floor((s % 3600) / 60);
      var secs = s % 60;
      if (hrs > 0) {
        return hrs + 'h' + mins + 'm' + secs + 's';
      }
      return mins + 'm' + secs + 's';
    },
    parseClockText: function(raw) {
      if (raw === null || raw === undefined) return NaN;
      var str = String(raw).trim();
      if (!str) return NaN;
      if (/^\d+(?:\.\d+)?$/.test(str)) {
        return parseFloat(str);
      }
      var parts = str.split(':');
      if (parts.length < 2 || parts.length > 3) return NaN;
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!/^\d+(?:\.\d+)?$/.test(part)) return NaN;
        var num = parseFloat(part);
        if (i > 0 && num >= 60) return NaN;
        total = total * 60 + num;
      }
      return isFinite(total) ? total : NaN;
    },
    parseWholeClockText: function(raw) {
      if (raw === null || raw === undefined) return NaN;
      var str = String(raw).trim();
      if (!str || str.indexOf('.') !== -1 || str.indexOf(',') !== -1) return NaN;
      if (/^\d+$/.test(str)) {
        return parseInt(str, 10);
      }
      var parts = str.split(':');
      if (parts.length < 2 || parts.length > 3) return NaN;
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!/^\d+$/.test(part)) return NaN;
        var num = parseInt(part, 10);
        if (i > 0 && num >= 60) return NaN;
        total = total * 60 + num;
      }
      return isFinite(total) ? total : NaN;
    },
    hexToRgba: function(hexStr, alpha) {
      var clean = String(hexStr || '').trim().replace(/^#/, '');
      if (clean.length === 3) {
        clean = clean.charAt(0) + clean.charAt(0) + clean.charAt(1) + clean.charAt(1) + clean.charAt(2) + clean.charAt(2);
      }
      if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
        clean = 'ff4d8d';
      }
      var r = parseInt(clean.slice(0, 2), 16);
      var g = parseInt(clean.slice(2, 4), 16);
      var b = parseInt(clean.slice(4, 6), 16);
      return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
    },
    onSeekSettled: function(media, callback, timeoutMs, getTimeFn, targetTime) {
      var finished = false;
      var timer = 0;
      var settleTick = 0;
      var seekedEventSeen = false;
      var readTime = typeof getTimeFn === 'function' ? getTimeFn : function() { return media.currentTime; };
      var initialCur = readTime();
      var needsSeekMove = Boolean(targetTime !== undefined && isFinite(targetTime) && Math.abs(initialCur - targetTime) > 0.04);
      var isSettledNow = function() {
        if (media.seeking) return false;
        var cur = readTime();
        if (needsSeekMove && !seekedEventSeen && Math.abs(cur - initialCur) < 0.01 && Math.abs(cur - targetTime) > 0.08) {
          return false;
        }
        if (bufferMonitor.isNearEnd(media, cur) && media.readyState >= 1) return true;
        return media.readyState >= 2;
      };
      var onSeeked = function() {
        seekedEventSeen = true;
        check();
      };
      var check = function() {
        if (finished) return;
        if (isSettledNow()) {
          done();
        }
      };
      var cleanup = function() {
        clearTimeout(timer);
        clearTimeout(settleTick);
        media.removeEventListener('seeked', onSeeked, false);
        media.removeEventListener('canplay', check, false);
        media.removeEventListener('canplaythrough', check, false);
        media.removeEventListener('loadeddata', check, false);
        media.removeEventListener('progress', check, false);
      };
      var done = function() {
        if (finished) return;
        finished = true;
        cleanup();
        callback();
      };
      if (isSettledNow()) {
        settleTick = setTimeout(done, 4);
      } else {
        timer = setTimeout(done, timeoutMs || config.seekTimeoutMs);
        media.addEventListener('seeked', onSeeked, false);
        media.addEventListener('canplay', check, false);
        media.addEventListener('canplaythrough', check, false);
        media.addEventListener('loadeddata', check, false);
        media.addEventListener('progress', check, false);
      }
      return function() {
        if (finished) return;
        finished = true;
        cleanup();
      };
    }
  };

  var gifEncoder = (function() {
    var bayer4 = [
      -7,  1, -5,  3,
       5, -3,  7, -1,
      -4,  4, -6,  2,
       8,  0,  6, -2
    ];

    function quantizeFrame(rgba, width, height, options) {
      var opts = options || {};
      var pixelCount = width * height;
      var maxColors = Math.max(16, Math.min(256, opts.maxColors || 256));
      var useDither = Boolean(opts.dither);
      var step = opts.sampleStep || (pixelCount > 65536 ? 2 : 1);

      var histCounts = new Uint32Array(32768);
      var uniqueKeys = [];
      for (var i = 0; i < pixelCount; i += step) {
        var o = i * 4;
        var k = ((rgba[o] >> 3) << 10) | ((rgba[o + 1] >> 3) << 5) | (rgba[o + 2] >> 3);
        if (histCounts[k] === 0) {
          uniqueKeys.push(k);
        }
        histCounts[k]++;
      }

      var boxes = [];
      function makeBox(keys) {
        var rMin = 31, rMax = 0, gMin = 31, gMax = 0, bMin = 31, bMax = 0;
        var count = 0;
        for (var j = 0; j < keys.length; j++) {
          var key = keys[j];
          var r = (key >> 10) & 31;
          var g = (key >> 5) & 31;
          var b = key & 31;
          if (r < rMin) rMin = r;
          if (r > rMax) rMax = r;
          if (g < gMin) gMin = g;
          if (g > gMax) gMax = g;
          if (b < bMin) bMin = b;
          if (b > bMax) bMax = b;
          count += histCounts[key];
        }
        return {
          keys: keys,
          rMin: rMin, rMax: rMax,
          gMin: gMin, gMax: gMax,
          bMin: bMin, bMax: bMax,
          count: count,
          vol: (rMax - rMin + 1) * (gMax - gMin + 1) * (bMax - bMin + 1)
        };
      }

      if (uniqueKeys.length === 0) {
        uniqueKeys.push(0);
        histCounts[0] = 1;
      }
      boxes.push(makeBox(uniqueKeys));

      while (boxes.length < maxColors) {
        var bestIdx = -1;
        var bestScore = -1;
        for (var bIdx = 0; bIdx < boxes.length; bIdx++) {
          var bx = boxes[bIdx];
          if (bx.keys.length <= 1) continue;
          var score = bx.count * (Math.max(bx.rMax - bx.rMin, bx.gMax - bx.gMin, bx.bMax - bx.bMin) + 1);
          if (score > bestScore) {
            bestScore = score;
            bestIdx = bIdx;
          }
        }
        if (bestIdx === -1) break;
        var box = boxes.splice(bestIdx, 1)[0];
        var dr = box.rMax - box.rMin;
        var dg = box.gMax - box.gMin;
        var db = box.bMax - box.bMin;
        var ch = dg >= dr && dg >= db ? 1 : (dr >= db ? 0 : 2);
        box.keys.sort(function(a, b) {
          if (ch === 0) return ((a >> 10) & 31) - ((b >> 10) & 31);
          if (ch === 1) return ((a >> 5) & 31) - ((b >> 5) & 31);
          return (a & 31) - (b & 31);
        });
        var half = box.count >> 1;
        var acc = 0;
        var splitAt = 1;
        for (var s = 0; s < box.keys.length - 1; s++) {
          acc += histCounts[box.keys[s]];
          if (acc >= half) {
            splitAt = s + 1;
            break;
          }
        }
        boxes.push(makeBox(box.keys.slice(0, splitAt)));
        boxes.push(makeBox(box.keys.slice(splitAt)));
      }

      var palette = new Uint8Array(768);
      var palCount = boxes.length;
      for (var p = 0; p < palCount; p++) {
        var pb = boxes[p];
        var rSum = 0, gSum = 0, bSum = 0, totalW = 0;
        for (var m = 0; m < pb.keys.length; m++) {
          var pk = pb.keys[m];
          var w = histCounts[pk];
          rSum += (((pk >> 10) & 31) * 255 / 31) * w;
          gSum += (((pk >> 5) & 31) * 255 / 31) * w;
          bSum += ((pk & 31) * 255 / 31) * w;
          totalW += w;
        }
        if (totalW > 0) {
          palette[p * 3] = Math.round(rSum / totalW);
          palette[p * 3 + 1] = Math.round(gSum / totalW);
          palette[p * 3 + 2] = Math.round(bSum / totalW);
        }
      }

      var lut = new Int16Array(32768);
      lut.fill(-1);
      var indices = new Uint8Array(pixelCount);

      var px = 0;
      for (var y = 0; y < height; y++) {
        var rowBase = (y & 3) << 2;
        for (var x = 0; x < width; x++) {
          var po = px * 4;
          var rVal = rgba[po];
          var gVal = rgba[po + 1];
          var bVal = rgba[po + 2];
          if (useDither) {
            var d = bayer4[rowBase | (x & 3)];
            rVal += d;
            gVal += d;
            bVal += d;
            if (rVal < 0) rVal = 0;
            else if (rVal > 255) rVal = 255;
            if (gVal < 0) gVal = 0;
            else if (gVal > 255) gVal = 255;
            if (bVal < 0) bVal = 0;
            else if (bVal > 255) bVal = 255;
          }
          var key555 = ((rVal >> 3) << 10) | ((gVal >> 3) << 5) | (bVal >> 3);
          var mapped = lut[key555];
          if (mapped === -1) {
            var bestP = 0;
            var bestDist = 1e9;
            for (var c = 0; c < palCount; c++) {
              var c3 = c * 3;
              var dR = rVal - palette[c3];
              var dG = gVal - palette[c3 + 1];
              var dB = bVal - palette[c3 + 2];
              var dist = dR * dR * 2 + dG * dG * 4 + dB * dB;
              if (dist < bestDist) {
                bestDist = dist;
                bestP = c;
                if (dist === 0) break;
              }
            }
            lut[key555] = bestP;
            mapped = bestP;
          }
          indices[px++] = mapped;
        }
      }

      return { palette: palette, indices: indices };
    }

    function quantizeFrameFullColor(rgba, width, height, fc) {
      var pixelCount = width * height;
      var useTrans = fc.hasPrev;
      var maxPal = useTrans ? 255 : 256;
      var prevRgb = fc.prevRgb;
      var histCounts = fc.histCounts;
      var histR = fc.histR;
      var histG = fc.histG;
      var histB = fc.histB;
      var uniqueKeys = [];
      var i, o, p3, r, g, b, dR, dG, dB, err, k;

      if (!useTrans) {
        for (i = 0; i < pixelCount; i++) {
          o = i * 4;
          r = rgba[o];
          g = rgba[o + 1];
          b = rgba[o + 2];
          k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
          if (histCounts[k] === 0) {
            uniqueKeys.push(k);
          }
          histCounts[k]++;
          histR[k] += r;
          histG[k] += g;
          histB[k] += b;
        }
      } else {
        for (i = 0; i < pixelCount; i++) {
          o = i * 4;
          p3 = i * 3;
          r = rgba[o];
          g = rgba[o + 1];
          b = rgba[o + 2];
          dR = r - prevRgb[p3];
          dG = g - prevRgb[p3 + 1];
          dB = b - prevRgb[p3 + 2];
          if (dR * dR * 2 + dG * dG * 4 + dB * dB > 36) {
            k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
            if (histCounts[k] === 0) {
              uniqueKeys.push(k);
            }
            histCounts[k]++;
            histR[k] += r;
            histG[k] += g;
            histB[k] += b;
          }
        }
        if (uniqueKeys.length < maxPal) {
          for (i = 0; i < pixelCount; i++) {
            o = i * 4;
            p3 = i * 3;
            r = rgba[o];
            g = rgba[o + 1];
            b = rgba[o + 2];
            dR = r - prevRgb[p3];
            dG = g - prevRgb[p3 + 1];
            dB = b - prevRgb[p3 + 2];
            err = dR * dR * 2 + dG * dG * 4 + dB * dB;
            if (err > 0 && err <= 36) {
              k = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
              if (histCounts[k] === 0) {
                uniqueKeys.push(k);
              }
              histCounts[k]++;
              histR[k] += r;
              histG[k] += g;
              histB[k] += b;
            }
          }
        }
        if (uniqueKeys.length === 0) {
          return { empty: true, useTrans: true };
        }
      }

      if (uniqueKeys.length === 0) {
        uniqueKeys.push(0);
        histCounts[0] = 1;
      }

      function makeBox666(keys) {
        var rMin = 63, rMax = 0, gMin = 63, gMax = 0, bMin = 63, bMax = 0;
        var count = 0;
        for (var j = 0; j < keys.length; j++) {
          var key = keys[j];
          var rk = (key >> 12) & 63;
          var gk = (key >> 6) & 63;
          var bk = key & 63;
          if (rk < rMin) rMin = rk;
          if (rk > rMax) rMax = rk;
          if (gk < gMin) gMin = gk;
          if (gk > gMax) gMax = gk;
          if (bk < bMin) bMin = bk;
          if (bk > bMax) bMax = bk;
          count += histCounts[key];
        }
        var pr = (rMax - rMin) * 3;
        var pg = (gMax - gMin) * 4;
        var pb = (bMax - bMin) * 2;
        var maxSpan = pr >= pg && pr >= pb ? pr : (pg >= pb ? pg : pb);
        return {
          keys: keys,
          rMin: rMin, rMax: rMax,
          gMin: gMin, gMax: gMax,
          bMin: bMin, bMax: bMax,
          count: count,
          maxSpan: maxSpan
        };
      }

      var boxes = [makeBox666(uniqueKeys)];
      while (boxes.length < maxPal) {
        var bestIdx = -1;
        var bestScore = -1;
        for (var bIdx = 0; bIdx < boxes.length; bIdx++) {
          var bx = boxes[bIdx];
          if (bx.keys.length <= 1) continue;
          var score = bx.count * (bx.maxSpan + 1);
          if (score > bestScore) {
            bestScore = score;
            bestIdx = bIdx;
          }
        }
        if (bestIdx === -1) break;
        var box = boxes.splice(bestIdx, 1)[0];
        var bpr = (box.rMax - box.rMin) * 3;
        var bpg = (box.gMax - box.gMin) * 4;
        var bpb = (box.bMax - box.bMin) * 2;
        var ch = bpg >= bpr && bpg >= bpb ? 1 : (bpr >= bpb ? 0 : 2);
        box.keys.sort(function(a, b) {
          if (ch === 0) return ((a >> 12) & 63) - ((b >> 12) & 63);
          if (ch === 1) return ((a >> 6) & 63) - ((b >> 6) & 63);
          return (a & 63) - (b & 63);
        });
        var half = box.count >> 1;
        var acc = 0;
        var splitAt = 1;
        for (var s = 0; s < box.keys.length - 1; s++) {
          acc += histCounts[box.keys[s]];
          if (acc >= half) {
            splitAt = s + 1;
            break;
          }
        }
        boxes.push(makeBox666(box.keys.slice(0, splitAt)));
        boxes.push(makeBox666(box.keys.slice(splitAt)));
      }

      var palCount = boxes.length;
      var entries = [];
      for (var p = 0; p < palCount; p++) {
        var pbBox = boxes[p];
        var rSum = 0, gSum = 0, bSum = 0, totalW = 0;
        for (var m = 0; m < pbBox.keys.length; m++) {
          var pk = pbBox.keys[m];
          rSum += histR[pk];
          gSum += histG[pk];
          bSum += histB[pk];
          totalW += histCounts[pk];
        }
        var cr = totalW > 0 ? Math.round(rSum / totalW) : 0;
        var cg = totalW > 0 ? Math.round(gSum / totalW) : 0;
        var cb = totalW > 0 ? Math.round(bSum / totalW) : 0;
        if (cr > 255) cr = 255;
        if (cg > 255) cg = 255;
        if (cb > 255) cb = 255;
        entries.push({ r: cr, g: cg, b: cb, y: cr * 2 + cg * 4 + cb });
      }

      for (var u = 0; u < uniqueKeys.length; u++) {
        var uk = uniqueKeys[u];
        histCounts[uk] = 0;
        histR[uk] = 0;
        histG[uk] = 0;
        histB[uk] = 0;
      }

      entries.sort(function(a, b) { return a.y - b.y; });

      var palette = new Uint8Array(768);
      var palY = new Int32Array(palCount);
      for (var pe = 0; pe < palCount; pe++) {
        palette[pe * 3] = entries[pe].r;
        palette[pe * 3 + 1] = entries[pe].g;
        palette[pe * 3 + 2] = entries[pe].b;
        palY[pe] = entries[pe].y;
      }

      var lut = fc.lut;
      lut.fill(-1);

      function findNearestPal(rVal, gVal, bVal) {
        var key666 = ((rVal >> 2) << 12) | ((gVal >> 2) << 6) | (bVal >> 2);
        var cached = lut[key666];
        if (cached !== -1) return cached;
        var yLum = rVal * 2 + gVal * 4 + bVal;
        var lo = 0;
        var hi = palCount - 1;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          if (palY[mid] < yLum) lo = mid + 1;
          else hi = mid;
        }
        var bestP = lo;
        var bp = bestP * 3;
        var nR = rVal - palette[bp];
        var nG = gVal - palette[bp + 1];
        var nB = bVal - palette[bp + 2];
        var bestDist = nR * nR * 2 + nG * nG * 4 + nB * nB;
        if (bestDist > 0) {
          var left = lo - 1;
          var right = lo + 1;
          while (left >= 0) {
            var dyL = yLum - palY[left];
            if (dyL * dyL >= bestDist * 7) break;
            var l3 = left * 3;
            nR = rVal - palette[l3];
            nG = gVal - palette[l3 + 1];
            nB = bVal - palette[l3 + 2];
            var distL = nR * nR * 2 + nG * nG * 4 + nB * nB;
            if (distL < bestDist) {
              bestDist = distL;
              bestP = left;
              if (bestDist === 0) break;
            }
            left--;
          }
          if (bestDist > 0) {
            while (right < palCount) {
              var dyR = palY[right] - yLum;
              if (dyR * dyR >= bestDist * 7) break;
              var r3 = right * 3;
              nR = rVal - palette[r3];
              nG = gVal - palette[r3 + 1];
              nB = bVal - palette[r3 + 2];
              var distR = nR * nR * 2 + nG * nG * 4 + nB * nB;
              if (distR < bestDist) {
                bestDist = distR;
                bestP = right;
                if (bestDist === 0) break;
              }
              right++;
            }
          }
        }
        lut[key666] = bestP;
        return bestP;
      }

      var indices = fc.indices;
      var errCurr = fc.errCurr;
      var errNext = fc.errNext;
      errCurr.fill(0);
      errNext.fill(0);

      var minX = width;
      var minY = height;
      var maxX = -1;
      var maxY = -1;

      for (var y = 0; y < height; y++) {
        var rev = (y & 1) === 1;
        var xStart = rev ? (width - 1) : 0;
        var xEnd = rev ? -1 : width;
        var xStep = rev ? -1 : 1;

        for (var x = xStart; x !== xEnd; x += xStep) {
          var px = y * width + x;
          var po = px * 4;
          var r0 = rgba[po];
          var g0 = rgba[po + 1];
          var b0 = rgba[po + 2];
          var prevIdx = px * 3;

          if (useTrans) {
            var rd0 = r0 - prevRgb[prevIdx];
            var gd0 = g0 - prevRgb[prevIdx + 1];
            var bd0 = b0 - prevRgb[prevIdx + 2];
            if (rd0 * rd0 * 2 + gd0 * gd0 * 4 + bd0 * bd0 <= 24) {
              indices[px] = 255;
              continue;
            }
          }

          var eIdx = (x + 1) * 3;
          var eR = errCurr[eIdx] >> 4;
          var eG = errCurr[eIdx + 1] >> 4;
          var eB = errCurr[eIdx + 2] >> 4;
          if (eR > 40) eR = 40; else if (eR < -40) eR = -40;
          if (eG > 40) eG = 40; else if (eG < -40) eG = -40;
          if (eB > 40) eB = 40; else if (eB < -40) eB = -40;

          var rVal = r0 + eR;
          var gVal = g0 + eG;
          var bVal = b0 + eB;
          if (rVal < 0) rVal = 0; else if (rVal > 255) rVal = 255;
          if (gVal < 0) gVal = 0; else if (gVal > 255) gVal = 255;
          if (bVal < 0) bVal = 0; else if (bVal > 255) bVal = 255;

          var bestPal = findNearestPal(rVal, gVal, bVal);
          var bp3 = bestPal * 3;
          var chosenR = palette[bp3];
          var chosenG = palette[bp3 + 1];
          var chosenB = palette[bp3 + 2];
          var keepPrev = false;

          if (useTrans) {
            var nDR = rVal - chosenR;
            var nDG = gVal - chosenG;
            var nDB = bVal - chosenB;
            var distNew = nDR * nDR * 2 + nDG * nDG * 4 + nDB * nDB;
            var pr0 = prevRgb[prevIdx];
            var pg0 = prevRgb[prevIdx + 1];
            var pb0 = prevRgb[prevIdx + 2];
            var pDR = rVal - pr0;
            var pDG = gVal - pg0;
            var pDB = bVal - pb0;
            var distPrev = pDR * pDR * 2 + pDG * pDG * 4 + pDB * pDB;
            if (distPrev <= distNew) {
              keepPrev = true;
              chosenR = pr0;
              chosenG = pg0;
              chosenB = pb0;
            }
          }

          if (keepPrev) {
            indices[px] = 255;
          } else {
            indices[px] = bestPal;
            prevRgb[prevIdx] = chosenR;
            prevRgb[prevIdx + 1] = chosenG;
            prevRgb[prevIdx + 2] = chosenB;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }

          var qR = Math.round((rVal - chosenR) * 0.85);
          var qG = Math.round((gVal - chosenG) * 0.85);
          var qB = Math.round((bVal - chosenB) * 0.85);

          var fwdIdx = (x + 1 + xStep) * 3;
          errCurr[fwdIdx] += qR * 7;
          errCurr[fwdIdx + 1] += qG * 7;
          errCurr[fwdIdx + 2] += qB * 7;

          var blIdx = (x + 1 - xStep) * 3;
          errNext[blIdx] += qR * 3;
          errNext[blIdx + 1] += qG * 3;
          errNext[blIdx + 2] += qB * 3;

          errNext[eIdx] += qR * 5;
          errNext[eIdx + 1] += qG * 5;
          errNext[eIdx + 2] += qB * 5;

          errNext[fwdIdx] += qR;
          errNext[fwdIdx + 1] += qG;
          errNext[fwdIdx + 2] += qB;
        }

        var tmpErr = errCurr;
        errCurr = errNext;
        errNext = tmpErr;
        errNext.fill(0);
      }

      fc.errCurr = errCurr;
      fc.errNext = errNext;
      fc.hasPrev = true;

      if (useTrans && maxX < minX) {
        return { empty: true, useTrans: true };
      }

      return {
        empty: false,
        useTrans: useTrans,
        palette: palette,
        indices: indices,
        minX: minX,
        minY: minY,
        maxX: maxX,
        maxY: maxY
      };
    }

    function lzwEncode(indices, out) {
      var minCodeSize = 8;
      var clearCode = 256;
      var eoiCode = 257;
      var nextCode = 258;
      var codeSize = 9;
      var codeLimit = 512;

      var hashSize = 8192;
      var hashMask = hashSize - 1;
      var hashKeys = new Int32Array(hashSize);
      var hashVals = new Int16Array(hashSize);
      hashKeys.fill(-1);

      var subBlock = new Uint8Array(256);
      var subLen = 0;
      var bitBuf = 0;
      var bitCount = 0;

      out.push(minCodeSize);

      function flushSubBlock() {
        if (subLen === 0) return;
        out.push(subLen);
        for (var i = 0; i < subLen; i++) {
          out.push(subBlock[i]);
        }
        subLen = 0;
      }

      function writeCode(code, size) {
        bitBuf |= (code << bitCount);
        bitCount += size;
        while (bitCount >= 8) {
          subBlock[subLen++] = bitBuf & 0xFF;
          bitBuf >>>= 8;
          bitCount -= 8;
          if (subLen === 255) {
            flushSubBlock();
          }
        }
      }

      writeCode(clearCode, codeSize);

      var prefix = indices[0];
      var len = indices.length;

      for (var i = 1; i < len; i++) {
        var k = indices[i];
        var key = (prefix << 8) | k;
        var slot = ((key * 2654435761) >>> 19) & hashMask;
        var found = -1;
        while (hashKeys[slot] !== -1) {
          if (hashKeys[slot] === key) {
            found = hashVals[slot];
            break;
          }
          slot = (slot + 1) & hashMask;
        }
        if (found !== -1) {
          prefix = found;
        } else {
          writeCode(prefix, codeSize);
          if (nextCode < 4096) {
            if (nextCode === codeLimit && codeSize < 12) {
              codeSize++;
              codeLimit <<= 1;
            }
            hashKeys[slot] = key;
            hashVals[slot] = nextCode;
            nextCode++;
          } else {
            writeCode(clearCode, codeSize);
            hashKeys.fill(-1);
            nextCode = 258;
            codeSize = 9;
            codeLimit = 512;
          }
          prefix = k;
        }
      }

      writeCode(prefix, codeSize);
      if (nextCode === codeLimit && codeSize < 12) {
        codeSize++;
        codeLimit <<= 1;
      }
      writeCode(eoiCode, codeSize);

      if (bitCount > 0) {
        subBlock[subLen++] = bitBuf & 0xFF;
        if (subLen === 255) {
          flushSubBlock();
        }
      }
      flushSubBlock();
      out.push(0x00);
    }

    function create(width, height) {
    // https://www.w3.org/Graphics/GIF/spec-gif89a.txt
      var header = new Uint8Array([
        0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
        width & 0xFF, (width >> 8) & 0xFF,
        height & 0xFF, (height >> 8) & 0xFF,
        0x70, 0x00, 0x00,
        0x21, 0xFF, 0x0B,
        0x4E, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2E, 0x30,
        0x03, 0x01, 0x00, 0x00, 0x00
      ]);
      var chunks = [header];
      var totalLen = header.length;
      var pixelCount = width * height;
      var fcState = null;

      function getFullColorState() {
        if (fcState) return fcState;
        fcState = {
          hasPrev: false,
          prevRgb: new Uint8Array(pixelCount * 3),
          histCounts: new Uint32Array(262144),
          histR: new Uint32Array(262144),
          histG: new Uint32Array(262144),
          histB: new Uint32Array(262144),
          lut: new Int16Array(262144),
          errCurr: new Int16Array((width + 2) * 3),
          errNext: new Int16Array((width + 2) * 3),
          indices: new Uint8Array(pixelCount)
        };
        return fcState;
      }

      return {
        addFrame: function(rgba, delayCentisec, options) {
          var delay = Math.max(2, Math.round(delayCentisec || 8));
          if (options && options.fullColor) {
            var fc = getFullColorState();
            var qf = quantizeFrameFullColor(rgba, width, height, fc);
            var gcePacked = qf.useTrans ? 0x05 : 0x04;
            var gceTransIdx = qf.useTrans ? 0xFF : 0x00;
            var left = 0;
            var top = 0;
            var subW = width;
            var subH = height;
            var frameIndices;
            var framePal;

            if (qf.empty) {
              subW = 1;
              subH = 1;
              frameIndices = new Uint8Array([255]);
              framePal = new Uint8Array(768);
              gcePacked = 0x05;
              gceTransIdx = 0xFF;
            } else if (qf.useTrans) {
              left = qf.minX;
              top = qf.minY;
              subW = qf.maxX - qf.minX + 1;
              subH = qf.maxY - qf.minY + 1;
              framePal = qf.palette;
              if (left === 0 && top === 0 && subW === width && subH === height) {
                frameIndices = qf.indices;
              } else {
                frameIndices = new Uint8Array(subW * subH);
                var dstOff = 0;
                for (var sy = top; sy <= qf.maxY; sy++) {
                  var srcStart = sy * width + left;
                  frameIndices.set(qf.indices.subarray(srcStart, srcStart + subW), dstOff);
                  dstOff += subW;
                }
              }
            } else {
              framePal = qf.palette;
              frameIndices = qf.indices;
            }

            var fcBytes = [
              0x21, 0xF9, 0x04, gcePacked,
              delay & 0xFF, (delay >> 8) & 0xFF,
              gceTransIdx, 0x00,
              0x2C,
              left & 0xFF, (left >> 8) & 0xFF,
              top & 0xFF, (top >> 8) & 0xFF,
              subW & 0xFF, (subW >> 8) & 0xFF,
              subH & 0xFF, (subH >> 8) & 0xFF,
              0x87
            ];
            for (var fp = 0; fp < 768; fp++) {
              fcBytes.push(framePal[fp]);
            }
            lzwEncode(frameIndices, fcBytes);
            var fcChunk = new Uint8Array(fcBytes);
            chunks.push(fcChunk);
            totalLen += fcChunk.length;
            return;
          }

          var q = quantizeFrame(rgba, width, height, options);
          var frameBytes = [
            0x21, 0xF9, 0x04, 0x04,
            delay & 0xFF, (delay >> 8) & 0xFF,
            0x00, 0x00,
            0x2C,
            0x00, 0x00, 0x00, 0x00,
            width & 0xFF, (width >> 8) & 0xFF,
            height & 0xFF, (height >> 8) & 0xFF,
            0x87
          ];
          for (var p = 0; p < 768; p++) {
            frameBytes.push(q.palette[p]);
          }
          lzwEncode(q.indices, frameBytes);
          var chunk = new Uint8Array(frameBytes);
          chunks.push(chunk);
          totalLen += chunk.length;
        },
        finish: function() {
          var result = new Uint8Array(totalLen + 1);
          var offset = 0;
          for (var i = 0; i < chunks.length; i++) {
            result.set(chunks[i], offset);
            offset += chunks[i].length;
          }
          result[offset] = 0x3B;
          chunks.length = 0;
          fcState = null;
          return result;
        },
        dispose: function() {
          chunks.length = 0;
          fcState = null;
        }
      };
    }

    return { create: create };
  })();

  function readRawVideoFrameCounters(vNode) {
    var dropped = 0;
    var total = 0;
    if (!vNode) return { total: 0, dropped: 0 };
    if (typeof vNode.getVideoPlaybackQuality === 'function') {
      try {
        var q = vNode.getVideoPlaybackQuality();
        if (q) {
          dropped = Number(q.droppedVideoFrames) || 0;
          total = Number(q.totalVideoFrames) || 0;
        }
      } catch (_) {}
    }
    if (total === 0 && typeof vNode.webkitDecodedFrameCount === 'number') {
      total = Number(vNode.webkitDecodedFrameCount) || 0;
      dropped = Number(vNode.webkitDroppedFrameCount) || 0;
    } else if (total === 0 && typeof vNode.mozParsedFrames === 'number') {
      total = Number(vNode.mozParsedFrames) || 0;
      var pres = Number(vNode.mozPresentedFrames) || total;
      dropped = Math.max(0, total - pres);
    }
    return { total: total, dropped: dropped };
  }

  function sampleVideoFrameStats(vNode, isSteadyActivePlayback) {
    var fs = window.Alabaster._frameStats;
    if (!vNode) return fs;
    var raw = readRawVideoFrameCounters(vNode);
    if (!fs.initialized) {
      fs.initialized = true;
      fs.lastRawTotal = raw.total;
      fs.lastRawDropped = raw.dropped;
      fs.cleanTotal = raw.total;
      fs.cleanDropped = isSteadyActivePlayback ? Math.min(raw.dropped, raw.total) : 0;
      return fs;
    }
    if (raw.total < fs.lastRawTotal || raw.dropped < fs.lastRawDropped) {
      fs.lastRawTotal = raw.total;
      fs.lastRawDropped = raw.dropped;
      return fs;
    }
    var dTotal = raw.total - fs.lastRawTotal;
    var dDropped = raw.dropped - fs.lastRawDropped;
    fs.lastRawTotal = raw.total;
    fs.lastRawDropped = raw.dropped;
    if (dTotal > 0) {
      fs.cleanTotal += dTotal;
    }
    if (dDropped > 0 && isSteadyActivePlayback && dTotal > 0) {
      fs.cleanDropped += Math.min(dDropped, dTotal);
    }
    if (fs.cleanDropped > fs.cleanTotal) {
      fs.cleanDropped = fs.cleanTotal;
    }
    return fs;
  }

  function setupVolumePersistence(player, videoEl, audioEl) {
    var restoring = true;
    applySavedVolumeToElements(player, videoEl, audioEl);
    try {
      if (player && typeof player.trigger === 'function') {
        player.trigger('volumechange');
      }
    } catch (_) {}
    setTimeout(function() { restoring = false; }, 120);

    var saveCurrentVolume = function() {
      if (restoring || compat.now() < (window.Alabaster._suppressVolumePersistUntil || 0)) return;
      try {
        var curVol = typeof player.volume === 'function' ? player.volume() : (videoEl ? videoEl.volume : 1);
        var curMute = typeof player.muted === 'function' ? player.muted() : (videoEl ? videoEl.muted : false);
        if (typeof curVol === 'number' && !isNaN(curVol)) {
          setStorageValue('volume', String(curVol));
        }
        setStorageValue('muted', curMute ? '1' : '0');
      } catch (_) {}
    };

    player.on('volumechange', saveCurrentVolume);
    if (videoEl) {
      videoEl.addEventListener('volumechange', saveCurrentVolume, false);
    }
  }

  var metadataParser = (function() {
    var skin = '(?:\\uFE0F|\\uD83C[\\uDFFB-\\uDFFF])*';
    var count = '([\\d][\\d.,]*[KMBTkmbt]?)';
    var divider = '[|\\s\\u2022\\u00B7\\u2013\\u2014-]+';
    var up = '\\uD83D\\uDC4D' + skin + '\\s*' + count;
    var down = '\\uD83D\\uDC4E' + skin + '\\s*' + count;
    var views = '(?:' + divider + '\\uD83D\\uDCC8' + skin + '\\s*' + count + '(?:\\s*(?:Views?|Watch(?:e[sd])?|Plays?))?)?';
    var age = '(?:' + divider + '(?:\\uD83D[\\uDDD3\\uDCC5\\uDCC6\\uDDD2])' + skin + '\\s*(\\d+\\s*(?:second|minute|hour|day|week|month|year)s?\\s*ago))?';
    var pattern = new RegExp(up + divider + down + views + age, 'i');

    var findChannelAvatarUrl = function() {
      if (typeof window.avatarurl === 'string' && window.avatarurl.trim()) {
        return window.avatarurl.trim();
      }
      var el = document.querySelector('.video-chnl-info-pill .avatar, #video-chnl-info-pill .avatar, [class*="video-chnl-info-pill"] .avatar, .avatar');
      if (!el) return '';
      if (el.currentSrc || el.src) return (el.currentSrc || el.src).trim();
      var attrSrc = el.getAttribute('src') || el.getAttribute('data-src') || '';
      if (attrSrc.trim()) return attrSrc.trim();
      var childImg = el.querySelector('img');
      if (childImg) {
        var cSrc = childImg.currentSrc || childImg.src || childImg.getAttribute('src') || childImg.getAttribute('data-src') || '';
        if (cSrc.trim()) return cSrc.trim();
      }
      if (window.getComputedStyle) {
        var bg = window.getComputedStyle(el).backgroundImage;
        if (bg && bg !== 'none') {
          var m = bg.match(/url\(["']?([^"')]+)["']?\)/);
          if (m && m[1]) return m[1].trim();
        }
      }
      return '';
    };

    var buildThumbCandidates = function(rawThumbUrl, href) {
      var vidMatch = (href || '').match(/[?&]v=([a-zA-Z0-9_-]{11})/) || (rawThumbUrl || '').match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
      var vid = vidMatch && vidMatch[1] ? vidMatch[1] : '';
      var maxRes = '';
      var hqRes = '';

      if (rawThumbUrl) {
        var cleanUrl = rawThumbUrl.replace(/\?sqp=[^&"']*(?:&rs=[^&"']*)?/i, '');
        if (/\/(hqdefault|mqdefault|sddefault|default|maxresdefault|maxres)\.jpg/i.test(cleanUrl)) {
          maxRes = cleanUrl.replace(/\/(hqdefault|mqdefault|sddefault|default|maxresdefault|maxres)\.jpg/i, '/maxresdefault.jpg');
          hqRes = cleanUrl.replace(/\/(hqdefault|mqdefault|sddefault|default|maxresdefault|maxres)\.jpg/i, '/hqdefault.jpg');
        } else {
          maxRes = rawThumbUrl;
          hqRes = rawThumbUrl;
        }
      } else if (vid) {
        maxRes = compat.proxyThumbnailUrl('https://i.ytimg.com/vi/' + vid + '/maxresdefault.jpg');
        hqRes = compat.proxyThumbnailUrl('https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg');
      }

      return {
        primary: maxRes || hqRes || rawThumbUrl || '',
        fallback: hqRes || rawThumbUrl || ''
      };
    };

    var readRecommendedVideos = function() {
      var container = document.querySelector('.recommended-list');
      if (!container) return [];
      var videoNodes = container.querySelectorAll('.video');
      var results = [];

      for (var i = 0; i < videoNodes.length; i++) {
        var node = videoNodes[i];
        var thumbAnchor = node.querySelector('a.thumbnail');
        var titleAnchor = node.querySelector('a.title');
        var href = (titleAnchor && titleAnchor.getAttribute('href')) || (thumbAnchor && thumbAnchor.getAttribute('href')) || '';
        if (!href) continue;

        var title = '';
        if (titleAnchor) {
          title = (titleAnchor.getAttribute('title') || titleAnchor.textContent || '').trim();
        }

        var thumbUrl = '';
        if (thumbAnchor) {
          var rawStyle = thumbAnchor.getAttribute('style') || '';
          var bgMatch = rawStyle.match(/background-image\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
          if (bgMatch && bgMatch[1]) {
            thumbUrl = bgMatch[1].trim();
          } else if (thumbAnchor.style && thumbAnchor.style.backgroundImage) {
            var styleMatch = thumbAnchor.style.backgroundImage.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
            if (styleMatch && styleMatch[1]) thumbUrl = styleMatch[1].trim();
          }
          if (!thumbUrl) {
            var innerImg = thumbAnchor.querySelector('img');
            if (innerImg) {
              thumbUrl = (innerImg.currentSrc || innerImg.src || innerImg.getAttribute('src') || '').trim();
            }
          }
        }

        var thumbs = buildThumbCandidates(thumbUrl, href);

        var durEl = node.querySelector('.video-length');
        var durationText = durEl ? (durEl.textContent || '').trim() : '';

        var channelEl = node.querySelector('.info a[href*="/channel"] span, .info a[href*="/channel"]');
        var author = channelEl ? (channelEl.textContent || '').replace(/\s+/g, ' ').trim() : '';

        var viewsContainer = node.querySelector('.video-views');
        var viewsCount = '';
        var publishedText = '';
        if (viewsContainer) {
          var vcEl = viewsContainer.querySelector('viewcounttext');
          if (vcEl) {
            viewsCount = (vcEl.textContent || '').replace(/\s+/g, ' ').trim();
            var clone = viewsContainer.cloneNode(true);
            var cloneVc = clone.querySelector('viewcounttext');
            if (cloneVc && cloneVc.parentNode) cloneVc.parentNode.removeChild(cloneVc);
            publishedText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
          } else {
            publishedText = (viewsContainer.textContent || '').replace(/\s+/g, ' ').trim();
          }
        }

        results.push({
          href: href,
          title: title,
          thumbUrl: thumbs.primary,
          fallbackThumbUrl: thumbs.fallback,
          durationText: durationText,
          author: author,
          viewCountText: viewsCount,
          publishedText: publishedText
        });
      }

      return results;
    };

    return {
      read: function() {
        var title = compat.getMeta('meta[name="title"]') || compat.getMeta('meta[property="og:title"]') || document.title || '';
        var desc = compat.getMeta('meta[name="twitter:description"]') || compat.getMeta('meta[property="og:description"]') || compat.getMeta('meta[name="description"]') || '';
        var rawThumb = compat.getMeta('meta[property="og:image"]') || compat.getMeta('meta[name="og:image"]') || compat.getMeta('meta[name="twitter:image"]') || '';
        var proxiedThumb = compat.proxyThumbnailUrl(rawThumb);
        var author = (typeof window.authorchannelname === 'string' && window.authorchannelname.trim()) ? window.authorchannelname.trim() : '';
        var avatarUrl = findChannelAvatarUrl();
        var matched = desc.match(pattern);
        var stats = matched ? matched[0].replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim() : '';
        return {
          title: title.trim(),
          description: stats,
          likes: matched && matched[1] ? matched[1].trim() : '',
          dislikes: matched && matched[2] ? matched[2].trim() : '',
          views: matched && matched[3] ? matched[3].trim() : '',
          age: matched && matched[4] ? matched[4].trim() : '',
          artworkUrl: proxiedThumb,
          author: author,
          avatarUrl: avatarUrl
        };
      },
      readRecommended: readRecommendedVideos
    };
  })();

  function injectAlabasterFsDescriptionStyles() {
    if (document.getElementById('alabaster-fs-desc-styles')) return;
    var styleEl = document.createElement('style');
    styleEl.id = 'alabaster-fs-desc-styles';
    styleEl.textContent = [
      '.video-js .vjs-loading-spinner {',
      '  --alabaster-spinner-size: 64px;',
      '  position: absolute !important;',
      '  left: 50% !important;',
      '  top: 50% !important;',
      '  width: var(--alabaster-spinner-size) !important;',
      '  height: var(--alabaster-spinner-size) !important;',
      '  margin: calc(var(--alabaster-spinner-size) * -0.5) 0 0 calc(var(--alabaster-spinner-size) * -0.5) !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  border-radius: 0 !important;',
      '  background: transparent !important;',
      '  box-shadow: none !important;',
      '  z-index: 18 !important;',
      '  pointer-events: none !important;',
      '  display: none !important;',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '  overflow: visible !important;',
      '  transform: none !important;',
      '  animation: none !important;',
      '  box-sizing: border-box !important;',
      '  font-size: 0 !important;',
      '  line-height: normal !important;',
      '}',
      '.video-js.vjs-seeking .vjs-loading-spinner,',
      '.video-js.vjs-waiting .vjs-loading-spinner {',
      '  display: block !important;',
      '  visibility: visible !important;',
      '  opacity: 1 !important;',
      '}',
      '.video-js.alabaster-play-overlay-active .vjs-loading-spinner,',
      '.video-js.alabaster-endscreen-active .vjs-loading-spinner {',
      '  display: none !important;',
      '}',
      '.video-js .vjs-loading-spinner::before,',
      '.video-js .vjs-loading-spinner::after,',
      '.video-js.vjs-seeking .vjs-loading-spinner::before,',
      '.video-js.vjs-seeking .vjs-loading-spinner::after,',
      '.video-js.vjs-waiting .vjs-loading-spinner::before,',
      '.video-js.vjs-waiting .vjs-loading-spinner::after {',
      '  content: none !important;',
      '  display: none !important;',
      '  animation: none !important;',
      '  border: none !important;',
      '}',
      '.alabaster-spinner-container {',
      '  pointer-events: none !important;',
      '  position: absolute !important;',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  box-sizing: border-box !important;',
      '  transform-origin: 50% 50% !important;',
      '  animation: alabaster-spinner-linspin 1568.23529647ms linear infinite !important;',
      '  will-change: transform !important;',
      '}',
      '.alabaster-spinner-rotator {',
      '  position: absolute !important;',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  box-sizing: border-box !important;',
      '  transform-origin: 50% 50% !important;',
      '  animation: alabaster-spinner-easespin 5332ms cubic-bezier(0.4, 0.0, 0.2, 1) infinite both !important;',
      '  will-change: transform !important;',
      '}',
      '.alabaster-spinner-left {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  right: 49% !important;',
      '  bottom: 0 !important;',
      '  overflow: hidden !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-spinner-right {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  left: 49% !important;',
      '  right: 0 !important;',
      '  bottom: 0 !important;',
      '  overflow: hidden !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-spinner-circle {',
      '  box-sizing: border-box !important;',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  width: var(--alabaster-spinner-size) !important;',
      '  height: var(--alabaster-spinner-size) !important;',
      '  border-style: solid !important;',
      '  border-color: #dddddd #dddddd transparent !important;',
      '  border-radius: 50% !important;',
      '  border-width: 6px !important;',
      '  transform-origin: 50% 50% !important;',
      '  will-change: transform !important;',
      '}',
      '.alabaster-spinner-left .alabaster-spinner-circle {',
      '  left: 0 !important;',
      '  right: auto !important;',
      '  border-right-color: transparent !important;',
      '  animation: alabaster-spinner-left-spin 1333ms cubic-bezier(0.4, 0.0, 0.2, 1) infinite both !important;',
      '}',
      '.alabaster-spinner-right .alabaster-spinner-circle {',
      '  left: auto !important;',
      '  right: 0 !important;',
      '  border-left-color: transparent !important;',
      '  animation: alabaster-spinner-right-spin 1333ms cubic-bezier(0.4, 0.0, 0.2, 1) infinite both !important;',
      '}',
      '@keyframes alabaster-spinner-linspin {',
      '  0% { transform: rotate(0deg); }',
      '  100% { transform: rotate(360deg); }',
      '}',
      '@keyframes alabaster-spinner-easespin {',
      '  0% { transform: rotate(0deg); }',
      '  12.5% { transform: rotate(135deg); }',
      '  25% { transform: rotate(270deg); }',
      '  37.5% { transform: rotate(405deg); }',
      '  50% { transform: rotate(540deg); }',
      '  62.5% { transform: rotate(675deg); }',
      '  75% { transform: rotate(810deg); }',
      '  87.5% { transform: rotate(945deg); }',
      '  100% { transform: rotate(1080deg); }',
      '}',
      '@keyframes alabaster-spinner-left-spin {',
      '  0% { transform: rotate(130deg); }',
      '  50% { transform: rotate(-5deg); }',
      '  100% { transform: rotate(130deg); }',
      '}',
      '@keyframes alabaster-spinner-right-spin {',
      '  0% { transform: rotate(-130deg); }',
      '  50% { transform: rotate(5deg); }',
      '  100% { transform: rotate(-130deg); }',
      '}',
      '.video-js .vjs-error-display,',
      '.video-js.vjs-error .vjs-error-display,',
      '.vjs-error-display {',
      '  display: none !important;',
      '  visibility: hidden !important;',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js.vjs-fullscreen,',
      '.video-js.vjs-fullscreen video,',
      '.video-js.vjs-fullscreen .vjs-tech,',
      '.video-js.vjs-fullscreen .vjs-poster,',
      '.video-js.vjs-fullscreen .vjs-poster img,',
      '.video-js.vjs-fullscreen .alabaster-autoplay-overlay,',
      '.video-js.vjs-fullscreen .alabaster-autoplay-poster,',
      '.video-js.vjs-fullscreen .alabaster-endscreen-overlay,',
      '.video-js.vjs-fullscreen .vjs-alabaster-error-overlay {',
      '  border-radius: 0 !important;',
      '}',
      '.video-js:fullscreen,',
      '.video-js:fullscreen video,',
      '.video-js:fullscreen .vjs-tech,',
      '.video-js:fullscreen .vjs-poster,',
      '.video-js:fullscreen .vjs-poster img,',
      '.video-js:fullscreen .alabaster-autoplay-overlay,',
      '.video-js:fullscreen .alabaster-autoplay-poster,',
      '.video-js:fullscreen .alabaster-endscreen-overlay,',
      '.video-js:fullscreen .vjs-alabaster-error-overlay,',
      ':fullscreen .video-js,',
      ':fullscreen .video-js video,',
      ':fullscreen .video-js .vjs-tech,',
      ':fullscreen .video-js .vjs-poster,',
      ':fullscreen .video-js .vjs-poster img {',
      '  border-radius: 0 !important;',
      '}',
      '.video-js:-webkit-full-screen,',
      '.video-js:-webkit-full-screen video,',
      '.video-js:-webkit-full-screen .vjs-tech,',
      '.video-js:-webkit-full-screen .vjs-poster,',
      '.video-js:-webkit-full-screen .vjs-poster img,',
      '.video-js:-webkit-full-screen .alabaster-autoplay-overlay,',
      '.video-js:-webkit-full-screen .alabaster-autoplay-poster,',
      '.video-js:-webkit-full-screen .alabaster-endscreen-overlay,',
      '.video-js:-webkit-full-screen .vjs-alabaster-error-overlay,',
      ':-webkit-full-screen .video-js,',
      ':-webkit-full-screen .video-js video,',
      ':-webkit-full-screen .video-js .vjs-tech,',
      ':-webkit-full-screen .video-js .vjs-poster,',
      ':-webkit-full-screen .video-js .vjs-poster img {',
      '  border-radius: 0 !important;',
      '}',
      '.video-js:-moz-full-screen,',
      '.video-js:-moz-full-screen video,',
      '.video-js:-moz-full-screen .vjs-tech,',
      '.video-js:-moz-full-screen .vjs-poster,',
      '.video-js:-moz-full-screen .vjs-poster img,',
      '.video-js:-moz-full-screen .alabaster-autoplay-overlay,',
      '.video-js:-moz-full-screen .alabaster-autoplay-poster,',
      '.video-js:-moz-full-screen .alabaster-endscreen-overlay,',
      '.video-js:-moz-full-screen .vjs-alabaster-error-overlay,',
      ':-moz-full-screen .video-js,',
      ':-moz-full-screen .video-js video,',
      ':-moz-full-screen .video-js .vjs-tech,',
      ':-moz-full-screen .video-js .vjs-poster,',
      ':-moz-full-screen .video-js .vjs-poster img {',
      '  border-radius: 0 !important;',
      '}',
      '.video-js.alabaster-play-overlay-active .vjs-big-play-button {',
      '  display: none !important;',
      '}',
      '.video-js.alabaster-endscreen-active .vjs-big-play-button {',
      '  display: none !important;',
      '}',
      '.video-js.alabaster-endscreen-active .vjs-control-bar {',
      '  z-index: 25 !important;',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '}',
      '.video-js.alabaster-endscreen-active .vjs-title-bar {',
      '  display: none !important;',
      '}',
      '.video-js .alabaster-endscreen-overlay, .alabaster-endscreen-overlay {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  z-index: 20 !important;',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 20px 28px 72px 28px !important;',
      '  box-sizing: border-box !important;',
      '  background: #000000 !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  opacity: 0;',
      '  transition: opacity 0.22s ease !important;',
      '}',
      '.video-js .alabaster-endscreen-overlay.is-visible, .alabaster-endscreen-overlay.is-visible {',
      '  opacity: 1 !important;',
      '}',
      '.alabaster-endscreen-grid {',
      '  display: grid !important;',
      '  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;',
      '  align-items: start !important;',
      '  justify-content: center !important;',
      '  gap: 18px !important;',
      '  width: min(94%, 860px) !important;',
      '  max-width: 860px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: none !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-grid {',
      '  width: min(90vw, 1520px) !important;',
      '  max-width: 1520px !important;',
      '  gap: 28px !important;',
      '}',
      '.alabaster-endscreen-card {',
      '  position: relative !important;',
      '  min-width: 0 !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 10px !important;',
      '  text-decoration: none !important;',
      '  color: #ffffff !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '  pointer-events: auto !important;',
      '  cursor: pointer !important;',
      '  font-family: Roboto, "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-card {',
      '  gap: 14px !important;',
      '}',
      '.alabaster-endscreen-thumb-wrap {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '  aspect-ratio: 16 / 9 !important;',
      '  border-radius: 10px !important;',
      '  overflow: hidden !important;',
      '  background: #141414 !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-thumb-wrap {',
      '  border-radius: 14px !important;',
      '}',
      '.alabaster-endscreen-thumb {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '  transition: transform 0.22s ease !important;',
      '}',
      '.alabaster-endscreen-card:hover .alabaster-endscreen-thumb {',
      '  transform: scale(1.03) !important;',
      '}',
      '.alabaster-endscreen-info {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 2px !important;',
      '  min-width: 0 !important;',
      '  text-align: left !important;',
      '  padding: 0 2px !important;',
      '}',
      '.alabaster-endscreen-title {',
      '  font-size: clamp(12px, 1.35vw, 15px) !important;',
      '  font-weight: 700 !important;',
      '  line-height: 1.3 !important;',
      '  color: #ffffff !important;',
      '  margin: 0 0 2px 0 !important;',
      '  display: -webkit-box !important;',
      '  -webkit-line-clamp: 2 !important;',
      '  -webkit-box-orient: vertical !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  word-break: break-word !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-title {',
      '  font-size: clamp(16px, 1.45vw, 21px) !important;',
      '  margin-bottom: 4px !important;',
      '}',
      '.alabaster-endscreen-author, .alabaster-endscreen-stats {',
      '  font-size: clamp(11px, 1.1vw, 13px) !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.3 !important;',
      '  color: #aaaaaa !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-author, .vjs-fullscreen .alabaster-endscreen-stats {',
      '  font-size: clamp(14px, 1.15vw, 17px) !important;',
      '}',
      '.alabaster-endscreen-duration {',
      '  position: absolute !important;',
      '  right: 8px !important;',
      '  bottom: 8px !important;',
      '  padding: 2px 6px !important;',
      '  border-radius: 4px !important;',
      '  background: rgba(0, 0, 0, 0.85) !important;',
      '  color: #ffffff !important;',
      '  font-size: 11.5px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1.2 !important;',
      '  letter-spacing: 0.2px !important;',
      '  pointer-events: none !important;',
      '}',
      '.vjs-fullscreen .alabaster-endscreen-duration {',
      '  right: 10px !important;',
      '  bottom: 10px !important;',
      '  padding: 3px 8px !important;',
      '  border-radius: 5px !important;',
      '  font-size: 14px !important;',
      '}',
      '.alabaster-upnext-wrap {',
      '  display: none;',
      '  flex-direction: column !important;',
      '  width: min(370px, 78%) !important;',
      '  max-width: 390px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: auto !important;',
      '  font-family: Roboto, "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-wrap {',
      '  width: min(640px, 56vw) !important;',
      '  max-width: 660px !important;',
      '}',
      '.alabaster-upnext-header {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  margin-bottom: 10px !important;',
      '  width: 100% !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-header {',
      '  margin-bottom: 14px !important;',
      '}',
      '.alabaster-upnext-label {',
      '  font-size: 14px !important;',
      '  font-weight: 500 !important;',
      '  color: #b5b5b5 !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-label {',
      '  font-size: 19px !important;',
      '}',
      '.alabaster-upnext-count {',
      '  color: #ffffff !important;',
      '  font-weight: 700 !important;',
      '}',
      '.video-js .alabaster-upnext-cancel, .alabaster-upnext-cancel {',
      '  width: 26px !important;',
      '  height: 26px !important;',
      '  min-width: 26px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  color: #ffffff !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  opacity: 0.9 !important;',
      '  transition: opacity 0.15s ease, background 0.15s ease !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-cancel {',
      '  width: 34px !important;',
      '  height: 34px !important;',
      '  min-width: 34px !important;',
      '}',
      '.video-js .alabaster-upnext-cancel:hover, .alabaster-upnext-cancel:hover {',
      '  opacity: 1 !important;',
      '  background: rgba(255, 255, 255, 0.12) !important;',
      '}',
      '.alabaster-upnext-card {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  width: 100% !important;',
      '  text-decoration: none !important;',
      '  color: #ffffff !important;',
      '  cursor: pointer !important;',
      '}',
      '.alabaster-upnext-thumb-box {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '  aspect-ratio: 16 / 9 !important;',
      '  border-radius: 10px !important;',
      '  overflow: hidden !important;',
      '  background: #141414 !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.2) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-thumb-box {',
      '  border-radius: 14px !important;',
      '}',
      '.alabaster-upnext-thumb {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '  transition: transform 0.22s ease !important;',
      '}',
      '.alabaster-upnext-card:hover .alabaster-upnext-thumb {',
      '  transform: scale(1.03) !important;',
      '}',
      '.alabaster-upnext-duration {',
      '  position: absolute !important;',
      '  right: 10px !important;',
      '  bottom: 8px !important;',
      '  padding: 2px 8px !important;',
      '  border-radius: 999px !important;',
      '  background: rgba(0, 0, 0, 0.85) !important;',
      '  color: #ffffff !important;',
      '  font-size: 11.5px !important;',
      '  font-weight: 700 !important;',
      '  line-height: 1.2 !important;',
      '  pointer-events: none !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-duration {',
      '  right: 14px !important;',
      '  bottom: 12px !important;',
      '  padding: 4px 11px !important;',
      '  font-size: 14.5px !important;',
      '}',
      '.alabaster-upnext-meta {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 3px !important;',
      '  margin-top: 10px !important;',
      '  text-align: left !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-meta {',
      '  gap: 5px !important;',
      '  margin-top: 14px !important;',
      '}',
      '.alabaster-upnext-title {',
      '  font-size: 14.5px !important;',
      '  font-weight: 700 !important;',
      '  line-height: 1.3 !important;',
      '  color: #ffffff !important;',
      '  display: -webkit-box !important;',
      '  -webkit-line-clamp: 2 !important;',
      '  -webkit-box-orient: vertical !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-title {',
      '  font-size: 20px !important;',
      '}',
      '.alabaster-upnext-author {',
      '  font-size: 13px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.25 !important;',
      '  color: #aaaaaa !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.vjs-fullscreen .alabaster-upnext-author {',
      '  font-size: 16px !important;',
      '}',
      '.video-js .vjs-alabaster-autoplay-btn, .vjs-alabaster-autoplay-btn {',
      '  width: auto !important;',
      '  min-width: 44px !important;',
      '  height: var(--poke-custom-player-button-size, 36px) !important;',
      '  padding: 0 5px !important;',
      '  margin: 0 !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  background-image: none !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '}',
      '.alabaster-autoplay-switch-track {',
      '  position: relative !important;',
      '  width: 36px !important;',
      '  height: 20px !important;',
      '  border-radius: 999px !important;',
      '  background: rgba(255, 255, 255, 0.24) !important;',
      '  transition: background-color 0.2s ease !important;',
      '  box-sizing: border-box !important;',
      '  display: inline-block !important;',
      '  pointer-events: none !important;',
      '}',
      '.vjs-alabaster-autoplay-btn.is-on .alabaster-autoplay-switch-track {',
      '  background: #ffffff !important;',
      '}',
      '.alabaster-autoplay-switch-thumb {',
      '  position: absolute !important;',
      '  top: 2px !important;',
      '  left: 2px !important;',
      '  width: 16px !important;',
      '  height: 16px !important;',
      '  border-radius: 50% !important;',
      '  background: #ffffff !important;',
      '  color: #0b0b0b !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, color 0.2s ease !important;',
      '}',
      '.vjs-alabaster-autoplay-btn.is-on .alabaster-autoplay-switch-thumb {',
      '  transform: translateX(16px) !important;',
      '  background: #0b0b0b !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-autoplay-icon-play {',
      '  display: none !important;',
      '}',
      '.alabaster-autoplay-icon-pause {',
      '  display: block !important;',
      '}',
      '.vjs-alabaster-autoplay-btn.is-on .alabaster-autoplay-icon-play {',
      '  display: block !important;',
      '}',
      '.vjs-alabaster-autoplay-btn.is-on .alabaster-autoplay-icon-pause {',
      '  display: none !important;',
      '}',
      '@media (max-width: 560px) {',
      '  .video-js .alabaster-endscreen-overlay, .alabaster-endscreen-overlay {',
      '    padding: 12px 10px 62px 10px !important;',
      '  }',
      '  .alabaster-endscreen-grid {',
      '    gap: 8px !important;',
      '  }',
      '  .alabaster-endscreen-thumb-wrap {',
      '    border-radius: 7px !important;',
      '  }',
      '  .alabaster-endscreen-duration {',
      '    right: 4px !important;',
      '    bottom: 4px !important;',
      '    padding: 1px 4px !important;',
      '    font-size: 9.5px !important;',
      '  }',
      '  .alabaster-upnext-wrap {',
      '    width: min(290px, 84%) !important;',
      '  }',
      '}',
      '.video-js .alabaster-autoplay-overlay, .alabaster-autoplay-overlay {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  z-index: 39 !important;',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  background: #000000 !important;',
      '  cursor: pointer !important;',
      '  user-select: none !important;',
      '  pointer-events: auto !important;',
      '  overflow: hidden !important;',
      '}',
      '.video-js .alabaster-autoplay-overlay.is-visible, .alabaster-autoplay-overlay.is-visible {',
      '  display: flex !important;',
      '}',
      '.alabaster-autoplay-poster {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-autoplay-scrim {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  background: rgba(0, 0, 0, 0.28) !important;',
      '  pointer-events: none !important;',
      '  transition: background 0.18s ease !important;',
      '}',
      '.alabaster-autoplay-overlay:hover .alabaster-autoplay-scrim {',
      '  background: rgba(0, 0, 0, 0.2) !important;',
      '}',
      '.video-js .alabaster-autoplay-play-btn, .alabaster-autoplay-play-btn {',
      '  position: relative !important;',
      '  z-index: 2 !important;',
      '  width: 72px !important;',
      '  height: 72px !important;',
      '  min-width: 72px !important;',
      '  border-radius: 50% !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '  background: rgba(15, 15, 15, 0.78) !important;',
      '  color: #ffffff !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  cursor: pointer !important;',
      '  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55) !important;',
      '  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease !important;',
      '}',
      '.alabaster-autoplay-overlay:hover .alabaster-autoplay-play-btn {',
      '  background: rgba(32, 32, 32, 0.9) !important;',
      '  border-color: rgba(255, 255, 255, 0.36) !important;',
      '  transform: scale(1.07) !important;',
      '}',
      '.alabaster-autoplay-overlay:active .alabaster-autoplay-play-btn {',
      '  transform: scale(0.97) !important;',
      '}',
      '.alabaster-fs-desc-toggle {',
      '  position: absolute;',
      '  top: 22px;',
      '  right: 34px;',
      '  z-index: 43;',
      '  display: none;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px 16px;',
      '  border-radius: 999px;',
      '  border: 1px solid rgba(255, 255, 255, 0.14);',
      '  background: rgba(15, 15, 15, 0.78);',
      '  color: #f1f1f1;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  letter-spacing: 0.1px;',
      '  cursor: pointer;',
      '  pointer-events: auto;',
      '  user-select: none;',
      '  opacity: 1;',
      '  visibility: visible;',
      '  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.45);',
      '  transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease, opacity 0.25s ease, visibility 0.25s ease;',
      '}',
      '.vjs-user-inactive.vjs-playing .alabaster-fs-desc-toggle:not(.is-expanded),',
      '.alabaster-fs-desc-toggle.is-controls-hidden:not(.is-expanded) {',
      '  opacity: 0 !important;',
      '  visibility: hidden !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-fs-desc-toggle:hover {',
      '  background: rgba(38, 38, 38, 0.9);',
      '  border-color: rgba(255, 255, 255, 0.25);',
      '}',
      '.alabaster-fs-desc-toggle:active {',
      '  transform: scale(0.96);',
      '}',
      '.alabaster-fs-desc-chevron {',
      '  width: 18px;',
      '  height: 18px;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '.alabaster-fs-desc-toggle.is-expanded .alabaster-fs-desc-chevron {',
      '  transform: rotate(180deg);',
      '}',
      '.video-js .vjs-title-bar, .vjs-title-bar, [class*="vjs-title-bar"] {',
      '  overflow: visible !important;',
      '  height: auto !important;',
      '  max-height: none !important;',
      '}',
      '.video-js .vjs-title-bar, .vjs-title-bar {',
      '  z-index: 10 !important;',
      '}',
      '.video-js .vjs-control-bar {',
      '  z-index: 15 !important;',
      '}',
      '.video-js .vjs-progress-control {',
      '  z-index: 20 !important;',
      '}',
      '.video-js .vjs-mouse-display, .vjs-mouse-display,',
      '.video-js .vjs-mouse-display .vjs-time-tooltip, .vjs-mouse-display .vjs-time-tooltip {',
      '  z-index: 25 !important;',
      '}',
      '.video-js .vjs-title-bar-title, .vjs-title-bar-title, [class*="vjs-title-bar-title"] {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  box-sizing: border-box !important;',
      '  width: fit-content !important;',
      '  max-width: calc(100% - 40px) !important;',
      '  height: auto !important;',
      '  min-height: 42px !important;',
      '  line-height: 1.35 !important;',
      '  padding: 12px 12px !important;',
      '  margin: 0 !important;',
      '  border-radius: 12px !important;',
      '  background: transparent !important;',
      '  transition: background 0.2s ease !important;',
      '}',
      '.alabaster-title-clickable {',
      '  cursor: pointer !important;',
      '  pointer-events: auto !important;',
      '  user-select: none !important;',
      '}',
      '@media (hover: hover) {',
      '  .video-js .alabaster-title-clickable:hover, .alabaster-title-clickable:hover {',
      '    background: rgba(255, 255, 255, 0.1) !important;',
      '  }',
      '}',
      '.alabaster-fs-desc-drawer, .alabaster-fs-comments-drawer, .alabaster-fs-transcript-drawer {',
      '  position: absolute;',
      '  top: 70px;',
      '  right: 34px;',
      '  bottom: 92px;',
      '  width: clamp(320px, 28vw, 420px);',
      '  z-index: 42;',
      '  display: none;',
      '  flex-direction: column;',
      '  background: rgba(15, 15, 15, 0.9);',
      '  border: 1px solid rgba(255, 255, 255, 0.12);',
      '  border-radius: 16px;',
      '  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.72);',
      '  color: #f1f1f1;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-stretch: expanded;',
      '  font-weight: 600;',
      '  pointer-events: auto;',
      '  overflow-y: auto;',
      '  overflow-x: hidden;',
      '  opacity: 0;',
      '  visibility: visible;',
      '  transform: translateY(-10px) scale(0.98);',
      '  transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '.alabaster-fs-transcript-drawer {',
      '  overflow: hidden;',
      '}',
      '.video-js:not(.vjs-fullscreen) .alabaster-fs-transcript-drawer {',
      '  top: 12px;',
      '  right: 14px;',
      '  bottom: 62px;',
      '  width: min(360px, calc(100% - 28px));',
      '}',
      '.video-js.alabaster-transcript-hide-subs .vjs-text-track-display,',
      '.video-js.alabaster-transcript-hide-subs .vjs-text-track-cue {',
      '  display: none !important;',
      '  visibility: hidden !important;',
      '  opacity: 0 !important;',
      '}',
      '.video-js.alabaster-transcript-hide-subs video::cue {',
      '  opacity: 0 !important;',
      '  color: transparent !important;',
      '  background: transparent !important;',
      '  text-shadow: none !important;',
      '}',
      '.alabaster-fs-transcript-drawer .alabaster-fs-desc-header {',
      '  padding: 14px 14px 10px 18px;',
      '  align-items: center;',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.1);',
      '}',
      '.alabaster-fs-transcript-drawer .alabaster-fs-desc-header-info {',
      '  gap: 2px;',
      '}',
      '.alabaster-fs-transcript-drawer .alabaster-fs-comments-sub {',
      '  max-width: 100%;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.alabaster-fs-transcript-drawer .alabaster-fs-desc-close {',
      '  margin-top: 0;',
      '}',
      '.alabaster-fs-transcript-header-actions {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  flex-shrink: 0;',
      '}',
      '.alabaster-fs-transcript-hide-subs {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '  padding: 4px 8px !important;',
      '  margin: 0 !important;',
      '  border-radius: 8px !important;',
      '  cursor: pointer !important;',
      '  color: #cccccc !important;',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1.2 !important;',
      '  white-space: nowrap !important;',
      '  user-select: none !important;',
      '  transition: background 0.15s ease, color 0.15s ease !important;',
      '}',
      '.alabaster-fs-transcript-hide-subs:hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '  color: #ffffff !important;',
      '}',
      '.video-js .alabaster-fs-transcript-hide-subs-check, .alabaster-fs-transcript-hide-subs-check {',
      '  width: 14px !important;',
      '  height: 14px !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  accent-color: #ff4d8d !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-fs-transcript-tabs {',
      '  display: none;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 10px 18px 4px 18px;',
      '  flex-shrink: 0;',
      '  box-sizing: border-box;',
      '  width: 100%;',
      '}',
      '.alabaster-fs-transcript-tabs.is-visible {',
      '  display: flex;',
      '}',
      '.video-js .alabaster-fs-transcript-tab, .alabaster-fs-transcript-tab {',
      '  height: 30px !important;',
      '  min-height: 30px !important;',
      '  padding: 0 12px !important;',
      '  margin: 0 !important;',
      '  border-radius: 8px !important;',
      '  border: none !important;',
      '  background: rgba(255, 255, 255, 0.08) !important;',
      '  background-image: none !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.15s ease, color 0.15s ease !important;',
      '}',
      '.video-js .alabaster-fs-transcript-tab:hover, .alabaster-fs-transcript-tab:hover {',
      '  background: rgba(255, 255, 255, 0.14) !important;',
      '}',
      '.video-js .alabaster-fs-transcript-tab.is-active, .alabaster-fs-transcript-tab.is-active {',
      '  background: rgba(255, 255, 255, 0.12) !important;',
      '  color: #ff4d8d !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-btn, .alabaster-fs-lyric-share-btn {',
      '  margin: 0 0 0 auto !important;',
      '  height: 30px !important;',
      '  min-height: 30px !important;',
      '  width: auto !important;',
      '  min-width: 0 !important;',
      '  padding: 0 14px !important;',
      '  border-radius: 999px !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  background-color: #ffffff !important;',
      '  background-image: none !important;',
      '  color: #000000 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: none !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-btn.is-visible, .alabaster-fs-lyric-share-btn.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-btn:hover, .alabaster-fs-lyric-share-btn:hover {',
      '  background: #e5e5e5 !important;',
      '  background-color: #e5e5e5 !important;',
      '  color: #000000 !important;',
      '}',
      '.alabaster-fs-desc-drawer::-webkit-scrollbar, .alabaster-fs-comments-drawer::-webkit-scrollbar, .alabaster-fs-transcript-drawer::-webkit-scrollbar, .alabaster-fs-transcript-body::-webkit-scrollbar {',
      '  width: 6px;',
      '}',
      '.alabaster-fs-desc-drawer::-webkit-scrollbar-track, .alabaster-fs-comments-drawer::-webkit-scrollbar-track, .alabaster-fs-transcript-drawer::-webkit-scrollbar-track, .alabaster-fs-transcript-body::-webkit-scrollbar-track {',
      '  background: transparent;',
      '}',
      '.alabaster-fs-desc-drawer::-webkit-scrollbar-thumb, .alabaster-fs-comments-drawer::-webkit-scrollbar-thumb, .alabaster-fs-transcript-drawer::-webkit-scrollbar-thumb, .alabaster-fs-transcript-body::-webkit-scrollbar-thumb {',
      '  background: rgba(255, 255, 255, 0.22);',
      '  border-radius: 999px;',
      '}',
      '.alabaster-fs-desc-drawer::-webkit-scrollbar-thumb:hover, .alabaster-fs-comments-drawer::-webkit-scrollbar-thumb:hover, .alabaster-fs-transcript-drawer::-webkit-scrollbar-thumb:hover, .alabaster-fs-transcript-body::-webkit-scrollbar-thumb:hover {',
      '  background: rgba(255, 255, 255, 0.38);',
      '}',
      '.alabaster-fs-desc-drawer.is-visible,',
      '.vjs-user-inactive.vjs-playing .alabaster-fs-desc-drawer.is-visible,',
      '.alabaster-fs-comments-drawer.is-visible,',
      '.vjs-user-inactive.vjs-playing .alabaster-fs-comments-drawer.is-visible,',
      '.alabaster-fs-transcript-drawer.is-visible,',
      '.vjs-user-inactive.vjs-playing .alabaster-fs-transcript-drawer.is-visible {',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '  pointer-events: auto !important;',
      '  transform: translateY(0) scale(1);',
      '}',
      '.alabaster-fs-transcript-search-wrap {',
      '  padding: 10px 18px 8px 18px;',
      '  flex-shrink: 0;',
      '  box-sizing: border-box;',
      '  width: 100%;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyrics-mode .alabaster-fs-transcript-search-wrap {',
      '  display: none !important;',
      '}',
      '.alabaster-fs-transcript-search-box {',
      '  position: relative;',
      '  width: 100%;',
      '  display: flex;',
      '  align-items: center;',
      '}',
      '.video-js .alabaster-fs-transcript-search, .alabaster-fs-transcript-search {',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  padding: 0 34px 0 14px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 999px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.12) !important;',
      '  background: rgba(255, 255, 255, 0.08) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13.5px !important;',
      '  font-weight: 500 !important;',
      '  font-stretch: expanded !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  box-shadow: none !important;',
      '  transition: border-color 0.15s ease, background 0.15s ease !important;',
      '}',
      '.video-js .alabaster-fs-transcript-search:focus, .alabaster-fs-transcript-search:focus {',
      '  border-color: rgba(255, 255, 255, 0.32) !important;',
      '  background: rgba(255, 255, 255, 0.12) !important;',
      '}',
      '.video-js .alabaster-fs-transcript-search::placeholder, .alabaster-fs-transcript-search::placeholder {',
      '  color: #9e9e9e !important;',
      '}',
      '.video-js .alabaster-fs-transcript-search-clear, .alabaster-fs-transcript-search-clear {',
      '  position: absolute !important;',
      '  right: 8px !important;',
      '  top: 50% !important;',
      '  transform: translateY(-50%) !important;',
      '  width: 22px !important;',
      '  height: 22px !important;',
      '  min-width: 22px !important;',
      '  border-radius: 50% !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  color: #aaaaaa !important;',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  cursor: pointer !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.15s ease, color 0.15s ease !important;',
      '}',
      '.video-js .alabaster-fs-transcript-search-clear.is-visible, .alabaster-fs-transcript-search-clear.is-visible {',
      '  display: inline-flex !important;',
      '}',
      '.video-js .alabaster-fs-transcript-search-clear:hover, .alabaster-fs-transcript-search-clear:hover {',
      '  background: rgba(255, 255, 255, 0.14) !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-fs-transcript-body {',
      '  flex: 1 1 auto;',
      '  min-height: 0;',
      '  overflow-y: auto;',
      '  overflow-x: hidden;',
      '  padding: 8px 14px 20px 14px;',
      '  box-sizing: border-box;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '  user-select: text;',
      '  overscroll-behavior: contain;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyrics-mode .alabaster-fs-transcript-body {',
      '  padding: 28px 22px 48px 22px;',
      '  align-items: center;',
      '  gap: 10px;',
      '}',
      '.alabaster-fs-transcript-item {',
      '  display: block;',
      '  width: 100%;',
      '  box-sizing: border-box;',
      '  padding: 9px 10px;',
      '  border-radius: 12px;',
      '  cursor: pointer;',
      '  text-align: left;',
      '  line-height: 1.5;',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #e6e6e6;',
      '  background: transparent;',
      '  border: 1px solid transparent;',
      '  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;',
      '  word-break: break-word;',
      '}',
      '.alabaster-fs-transcript-item:hover {',
      '  background: rgba(255, 255, 255, 0.08);',
      '  color: #ffffff;',
      '}',
      '.alabaster-fs-transcript-item.is-active {',
      '  background: rgba(255, 255, 255, 0.08);',
      '  border-color: rgba(255, 255, 255, 0.08);',
      '  color: #ffffff;',
      '}',
      '.alabaster-fs-transcript-time {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 2px 8px;',
      '  margin-right: 8px;',
      '  border-radius: 999px;',
      '  background: rgba(255, 255, 255, 0.1);',
      '  color: #b5b5b5;',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  font-variant-numeric: tabular-nums;',
      '  line-height: 1.3;',
      '  vertical-align: baseline;',
      '  transition: background 0.16s ease, color 0.16s ease;',
      '  user-select: none;',
      '}',
      '.alabaster-fs-transcript-item.is-active .alabaster-fs-transcript-time {',
      '  background: rgba(255, 42, 85, 0.22);',
      '  color: #ff4d8d;',
      '}',
      '.alabaster-fs-transcript-text {',
      '  display: inline;',
      '  color: inherit;',
      '  font-size: inherit;',
      '  font-weight: inherit;',
      '  line-height: inherit;',
      '}',
      '.alabaster-fs-transcript-match {',
      '  background: rgba(255, 77, 141, 0.32);',
      '  color: #ffffff;',
      '  border-radius: 3px;',
      '  padding: 0 2px;',
      '}',
      '.alabaster-fs-lyric-item {',
      '  display: block;',
      '  width: 100%;',
      '  box-sizing: border-box;',
      '  padding: 10px 14px;',
      '  border-radius: 12px;',
      '  border: 1px solid transparent;',
      '  cursor: pointer;',
      '  text-align: center;',
      '  font-size: 16.5px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  line-height: 1.5;',
      '  color: rgba(255, 255, 255, 0.48);',
      '  white-space: pre-line;',
      '  word-break: break-word;',
      '  background: transparent;',
      '  transform: scale(0.98);',
      '  transform-origin: center center;',
      '  transition: color 0.22s ease, background 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), text-shadow 0.22s ease;',
      '}',
      '.alabaster-fs-lyric-item:hover {',
      '  color: rgba(255, 255, 255, 0.85);',
      '  background: rgba(255, 255, 255, 0.06);',
      '}',
      '.alabaster-fs-lyric-item.is-active {',
      '  color: #ffffff;',
      '  font-weight: 700;',
      '  transform: scale(1.04);',
      '  text-shadow: 0 2px 16px rgba(255, 255, 255, 0.24);',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-transcript-body {',
      '  user-select: none;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-lyric-item {',
      '  border-color: rgba(255, 255, 255, 0.12);',
      '  background: rgba(255, 255, 255, 0.04);',
      '  color: rgba(255, 255, 255, 0.72);',
      '  transform: none;',
      '  text-shadow: none;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-lyric-item:hover {',
      '  background: rgba(255, 255, 255, 0.1);',
      '  color: #ffffff;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-lyric-item.is-selected {',
      '  background: rgba(255, 255, 255, 0.18);',
      '  border-color: #ffffff;',
      '  color: #ffffff;',
      '  font-weight: 700;',
      '  transform: none;',
      '  text-shadow: none;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-lyric-item.is-limit-reached:not(.is-selected) {',
      '  opacity: 0.35;',
      '  cursor: default;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyric-selecting .alabaster-fs-lyric-item.is-limit-reached:not(.is-selected):hover {',
      '  background: rgba(255, 255, 255, 0.04);',
      '  color: rgba(255, 255, 255, 0.72);',
      '}',
      '.alabaster-fs-lyric-share-bar {',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding: 10px 14px;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.12);',
      '  background: #121212;',
      '  flex-shrink: 0;',
      '  box-sizing: border-box;',
      '  width: 100%;',
      '}',
      '.alabaster-fs-transcript-drawer.is-lyrics-mode.is-lyric-selecting .alabaster-fs-lyric-share-bar {',
      '  display: flex;',
      '}',
      '.alabaster-fs-lyric-share-count {',
      '  font-size: 12.5px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #cccccc;',
      '  white-space: nowrap;',
      '}',
      '.alabaster-fs-lyric-share-actions {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  flex-shrink: 0;',
      '}',
      '.video-js .alabaster-fs-lyric-share-cancel, .alabaster-fs-lyric-share-cancel {',
      '  height: 32px !important;',
      '  min-height: 32px !important;',
      '  width: auto !important;',
      '  min-width: 0 !important;',
      '  padding: 0 13px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.24) !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  background-image: none !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-cancel:hover, .alabaster-fs-lyric-share-cancel:hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '  background-color: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-submit, .alabaster-fs-lyric-share-submit {',
      '  height: 32px !important;',
      '  min-height: 32px !important;',
      '  width: auto !important;',
      '  min-width: 0 !important;',
      '  padding: 0 16px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  background-color: #ffffff !important;',
      '  background-image: none !important;',
      '  color: #000000 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-submit:hover:not(:disabled), .alabaster-fs-lyric-share-submit:hover:not(:disabled) {',
      '  background: #e5e5e5 !important;',
      '  background-color: #e5e5e5 !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-fs-lyric-share-submit:disabled, .alabaster-fs-lyric-share-submit:disabled {',
      '  opacity: 0.4 !important;',
      '  cursor: default !important;',
      '}',
      '.video-js .alabaster-lyric-card-backdrop, .alabaster-lyric-card-backdrop {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  z-index: 49 !important;',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 12px !important;',
      '  box-sizing: border-box !important;',
      '  background: rgba(0, 0, 0, 0.74) !important;',
      '  pointer-events: auto !important;',
      '  user-select: none !important;',
      '}',
      '.video-js .alabaster-lyric-card-backdrop.is-visible, .alabaster-lyric-card-backdrop.is-visible {',
      '  display: flex !important;',
      '}',
      '.alabaster-lyric-card-modal {',
      '  width: min(420px, 100%);',
      '  max-height: 100%;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 10px;',
      '  padding: 14px;',
      '  box-sizing: border-box;',
      '  background: #141414;',
      '  border: 1px solid rgba(255, 255, 255, 0.14);',
      '  border-radius: 16px;',
      '  color: #ffffff;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  overflow: hidden;',
      '}',
      '.alabaster-lyric-card-header {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  flex-shrink: 0;',
      '}',
      '.alabaster-lyric-card-title {',
      '  margin: 0;',
      '  font-size: 15px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #ffffff;',
      '  line-height: 1.2;',
      '}',
      '.video-js .alabaster-lyric-card-close, .alabaster-lyric-card-close {',
      '  width: 28px !important;',
      '  height: 28px !important;',
      '  min-width: 28px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border: none !important;',
      '  border-radius: 50% !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  background-image: none !important;',
      '  color: #aaaaaa !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  box-shadow: none !important;',
      '}',
      '.video-js .alabaster-lyric-card-close:hover, .alabaster-lyric-card-close:hover {',
      '  background: rgba(255, 255, 255, 0.12) !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-lyric-card-stage {',
      '  flex: 1 1 auto;',
      '  min-height: 0;',
      '  width: 100%;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  overflow: hidden;',
      '}',
      '.alabaster-lyric-card-preview {',
      '  max-width: 100%;',
      '  max-height: 100%;',
      '  width: auto;',
      '  height: auto;',
      '  object-fit: contain;',
      '  border-radius: 12px;',
      '  display: none;',
      '}',
      '.alabaster-lyric-card-status {',
      '  padding: 28px 12px;',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  color: #aaaaaa;',
      '  text-align: center;',
      '}',
      '.alabaster-lyric-card-footer {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: flex-end;',
      '  gap: 8px;',
      '  flex-shrink: 0;',
      '}',
      '.video-js .alabaster-lyric-card-back, .alabaster-lyric-card-back {',
      '  height: 34px !important;',
      '  min-height: 34px !important;',
      '  width: auto !important;',
      '  min-width: 0 !important;',
      '  padding: 0 15px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.24) !important;',
      '  background: transparent !important;',
      '  background-color: transparent !important;',
      '  background-image: none !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '.video-js .alabaster-lyric-card-back:hover, .alabaster-lyric-card-back:hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '  background-color: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-lyric-card-download, .alabaster-lyric-card-download {',
      '  height: 34px !important;',
      '  min-height: 34px !important;',
      '  width: auto !important;',
      '  min-width: 0 !important;',
      '  padding: 0 18px !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  background-color: #ffffff !important;',
      '  background-image: none !important;',
      '  color: #000000 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 600 !important;',
      '  font-stretch: expanded !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '.video-js .alabaster-lyric-card-download:hover:not(:disabled), .alabaster-lyric-card-download:hover:not(:disabled) {',
      '  background: #e5e5e5 !important;',
      '  background-color: #e5e5e5 !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-lyric-card-download:disabled, .alabaster-lyric-card-download:disabled {',
      '  opacity: 0.4 !important;',
      '  cursor: default !important;',
      '}',
      '.alabaster-fs-transcript-status {',
      '  padding: 28px 18px;',
      '  text-align: center;',
      '  font-size: 13.5px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #aaaaaa;',
      '  line-height: 1.45;',
      '  width: 100%;',
      '  box-sizing: border-box;',
      '}',
      '.alabaster-fs-desc-header {',
      '  display: flex;',
      '  align-items: flex-start;',
      '  justify-content: space-between;',
      '  gap: 12px;',
      '  padding: 18px 18px 4px 20px;',
      '  flex-shrink: 0;',
      '}',
      '.alabaster-fs-desc-header-info {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: flex-start;',
      '  gap: 6px;',
      '  flex: 1 1 auto;',
      '  min-width: 0;',
      '}',
      '.alabaster-fs-desc-heading {',
      '  font-size: 16px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  line-height: 1.32;',
      '  color: #ffffff;',
      '  margin: 0;',
      '  letter-spacing: -0.2px;',
      '  word-break: break-word;',
      '}',
      '.alabaster-fs-comments-sub {',
      '  font-size: 12.5px;',
      '  font-weight: 700;',
      '  font-stretch: ultra-expanded;',
      '  color: #bbbbbb;',
      '  margin: 0;',
      '  line-height: 1.3;',
      '}',
      '.alabaster-fs-desc-channel-row {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '  min-width: 0;',
      '  margin-top: 4px;',
      '}',
      '.alabaster-fs-desc-channel-avatar {',
      '  width: 32px;',
      '  height: 32px;',
      '  border-radius: 50%;',
      '  object-fit: cover;',
      '  flex-shrink: 0;',
      '  background: rgba(255, 255, 255, 0.08);',
      '}',
      '.alabaster-fs-desc-channel-name {',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #f1f1f1;',
      '  line-height: 1.2;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.alabaster-fs-desc-verify-badge {',
      '  position: relative;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 15px;',
      '  height: 15px;',
      '  margin-left: -4px;',
      '  border-radius: 50%;',
      '  background-color: #ffffff;',
      '  flex-shrink: 0;',
      '  vertical-align: middle;',
      '}',
      '.alabaster-fs-desc-verify-badge::after {',
      '  content: "";',
      '  display: block;',
      '  width: 3.5px;',
      '  height: 6.5px;',
      '  border-right: 2px solid #0f0f0f;',
      '  border-bottom: 2px solid #0f0f0f;',
      '  transform: translateY(-0.8px) rotate(45deg);',
      '  box-sizing: content-box;',
      '}',
      '.alabaster-fs-desc-close {',
      '  width: 32px;',
      '  height: 32px;',
      '  border-radius: 50%;',
      '  border: none;',
      '  background: transparent;',
      '  color: #aaaaaa;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  cursor: pointer;',
      '  flex-shrink: 0;',
      '  margin-top: -2px;',
      '  transition: background 0.15s ease, color 0.15s ease;',
      '}',
      '.alabaster-fs-desc-close:hover {',
      '  background: rgba(255, 255, 255, 0.12);',
      '  color: #ffffff;',
      '}',
      '.alabaster-fs-desc-stats {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-around;',
      '  padding: 14px 16px;',
      '  margin: 0 0 16px 0;',
      '  background: rgba(255, 255, 255, 0.05);',
      '  border-radius: 12px;',
      '  border: 1px solid rgba(255, 255, 255, 0.06);',
      '  text-align: center;',
      '  user-select: none;',
      '  font-stretch: expanded;',
      '  font-weight: 600;',
      '}',
      '.alabaster-fs-desc-stat-item {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  flex: 1 1 0;',
      '  gap: 2px;',
      '}',
      '.alabaster-fs-desc-stat-val {',
      '  font-size: 17px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #ffffff;',
      '  line-height: 1.2;',
      '  letter-spacing: -0.2px;',
      '}',
      '.alabaster-fs-desc-stat-lbl {',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  color: #dcdcdc;',
      '  line-height: 1.2;',
      '}',
      '.alabaster-fs-desc-body, .alabaster-fs-comments-body {',
      '  padding: 12px 20px 22px 20px;',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '  line-height: 1.58;',
      '  color: #e2e2e2;',
      '  word-break: break-word;',
      '  user-select: text;',
      '  flex: 0 0 auto;',
      '}',
      '.alabaster-fs-desc-body * {',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '}',
      '.alabaster-fs-desc-body a, .alabaster-fs-comments-body a {',
      '  color: #3ea6ff;',
      '  text-decoration: none;',
      '  font-weight: 600;',
      '  font-stretch: expanded;',
      '}',
      '.alabaster-fs-desc-body a:hover, .alabaster-fs-comments-body a:hover {',
      '  text-decoration: underline;',
      '}',
      '.alabaster-fs-comments-body {',
      '  padding: 10px 14px 20px 14px;',
      '}',
      '.alabaster-fs-comments-drawer .comment-list,',
      '.alabaster-fs-comments-drawer .comment-list.left-padding,',
      '.alabaster-fs-comments-drawer .comment-list.left-padding:hover {',
      '  background: rgba(255, 255, 255, 0.06) !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.08) !important;',
      '  border-radius: 18px !important;',
      '  padding: 12px 14px !important;',
      '  margin-bottom: 4px !important;',
      '  filter: none !important;',
      '  -webkit-filter: none !important;',
      '}',
      '.alabaster-fs-comments-body .thumb .avatar img {',
      '  width: 36px !important;',
      '  height: 36px !important;',
      '  border-radius: 50% !important;',
      '  object-fit: cover !important;',
      '  margin-right: 10px !important;',
      '}',
      '.alabaster-fs-comments-body .desc h5 {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  flex-wrap: wrap !important;',
      '  gap: 6px !important;',
      '  margin: 0 0 6px 0 !important;',
      '  padding: 0 !important;',
      '}',
      '.alabaster-fs-comments-body .comments-author {',
      '  margin: 0 !important;',
      '  font-size: 13px !important;',
      '  font-weight: 700 !important;',
      '}',
      '.alabaster-fs-comments-body .comments-author a {',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-fs-comments-body .date-publish {',
      '  margin: 0 !important;',
      '  font-size: 11.5px !important;',
      '  opacity: 0.68 !important;',
      '}',
      '.alabaster-fs-comments-body .date-publish a {',
      '  color: #cccccc !important;',
      '}',
      '.alabaster-fs-comments-body p.comment {',
      '  margin: 4px 0 0 0 !important;',
      '  font-size: 13.5px !important;',
      '  line-height: 1.48 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.video-js .vjs-alabaster-comments-btn, .vjs-alabaster-comments-btn {',
      '  width:var(--poke-custom-player-button-size)!important;',
      '  height:var(--poke-custom-player-button-size)!important;',
      '  min-width:var(--poke-custom-player-button-size)!important;',
      '  cursor:pointer!important;',
      '  border-radius:50%!important;',
      '  background:var(--poke-custom-player-button-bg)!important;',
      '  background-color:var(--poke-custom-player-button-bg)!important;',
      '  background-image:none!important;',
      '  border:1px solid var(--poke-custom-player-button-border)!important;',
      '  box-shadow:var(--poke-custom-player-button-shadow)!important;',
      '  display:none;',
      '  align-items:center!important;',
      '  justify-content:center!important;',
      '  color:#ffffff!important;',
      '  padding:0!important;',
      '}',
      '.video-js .vjs-alabaster-theater-btn, .vjs-alabaster-theater-btn {',
      '  width:var(--poke-custom-player-button-size)!important;',
      '  height:var(--poke-custom-player-button-size)!important;',
      '  min-width:var(--poke-custom-player-button-size)!important;',
      '  cursor:pointer!important;',
      '  border-radius:50%!important;',
      '  background:var(--poke-custom-player-button-bg)!important;',
      '  background-color:var(--poke-custom-player-button-bg)!important;',
      '  background-image:none!important;',
      '  border:1px solid var(--poke-custom-player-button-border)!important;',
      '  box-shadow:var(--poke-custom-player-button-shadow)!important;',
      '  display:none;',
      '  align-items:center!important;',
      '  justify-content:center!important;',
      '  color:#ffffff!important;',
      '  padding:0!important;',
      '}',
      '.video-js .vjs-alabaster-settings-btn, .vjs-alabaster-settings-btn {',
      '  width:var(--poke-custom-player-button-size)!important;',
      '  height:var(--poke-custom-player-button-size)!important;',
      '  min-width:var(--poke-custom-player-button-size)!important;',
      '  cursor:pointer!important;',
      '  border-radius:50%!important;',
      '  background:var(--poke-custom-player-button-bg)!important;',
      '  background-color:var(--poke-custom-player-button-bg)!important;',
      '  background-image:none!important;',
      '  border:1px solid var(--poke-custom-player-button-border)!important;',
      '  box-shadow:var(--poke-custom-player-button-shadow)!important;',
      '  display:inline-flex!important;',
      '  align-items:center!important;',
      '  justify-content:center!important;',
      '  color:#ffffff!important;',
      '  padding:0!important;',
      '}',
      '.video-js.alabaster-yt-captions .vjs-subs-caps-button .vjs-menu,',
      '.video-js.alabaster-yt-captions .vjs-captions-button .vjs-menu,',
      '.video-js.alabaster-yt-captions .vjs-subtitles-button .vjs-menu {',
      '  display: none !important;',
      '}',
      '.video-js.alabaster-yt-captions button.vjs-subs-caps-button,',
      '.video-js.alabaster-yt-captions button.vjs-captions-button,',
      '.video-js.alabaster-yt-captions button.vjs-subtitles-button {',
      '  position: relative !important;',
      '}',
      '.video-js.alabaster-yt-captions .alabaster-cc-active::after {',
      '  content: "" !important;',
      '  position: absolute !important;',
      '  left: 50% !important;',
      '  bottom: 5px !important;',
      '  transform: translateX(-50%) !important;',
      '  width: 16px !important;',
      '  height: 2.5px !important;',
      '  border-radius: 999px !important;',
      '  background: #ff2a55 !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js .alabaster-cc-toast, .alabaster-cc-toast {',
      '  position: absolute !important;',
      '  top: 14px !important;',
      '  left: 14px !important;',
      '  max-width: calc(100% - 28px) !important;',
      '  z-index: 43 !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: flex-start !important;',
      '  gap: 0 !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  background: transparent !important;',
      '  color: #ffffff !important;',
      '  font-family: poketube flex, "poketube flex", Arial, Helvetica, sans-serif !important;',
      '  font-weight: 400 !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  opacity: 0 !important;',
      '  visibility: hidden !important;',
      '  transition: opacity 0.18s ease, visibility 0.18s ease !important;',
      '}',
      '.video-js .alabaster-cc-toast.is-visible, .alabaster-cc-toast.is-visible {',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '}',
      '.alabaster-cc-toast-line {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  background: rgba(28, 28, 28, 0.8) !important;',
      '  color: #ffffff !important;',
      '  font-family: poketube flex, "poketube flex", Arial, Helvetica, sans-serif !important;',
      '  font-size: 16px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.25 !important;',
      '  letter-spacing: 0 !important;',
      '  white-space: nowrap !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.vjs-fullscreen .alabaster-cc-toast-line {',
      '  font-size: 20px !important;',
      '}',
      '.alabaster-cc-toast-lang {',
      '  padding: 4px 10px 2px 10px !important;',
      '  border-radius: 6px 6px 6px 0 !important;',
      '  max-width: 100% !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.alabaster-cc-toast-hint {',
      '  padding: 2px 10px 4px 10px !important;',
      '  border-radius: 0 6px 6px 6px !important;',
      '}',
      '.alabaster-cc-toast.is-bottom-wider .alabaster-cc-toast-lang {',
      '  border-radius: 6px 6px 0 0 !important;',
      '}',
      '.alabaster-cc-toast.is-bottom-wider .alabaster-cc-toast-hint {',
      '  border-radius: 0 6px 6px 6px !important;',
      '}',
      '.alabaster-cc-toast.is-equal-width .alabaster-cc-toast-lang {',
      '  border-radius: 6px 6px 0 0 !important;',
      '}',
      '.alabaster-cc-toast.is-equal-width .alabaster-cc-toast-hint {',
      '  border-radius: 0 0 6px 6px !important;',
      '}',
      '.alabaster-cc-toast-gear {',
      '  width: 0.62em !important;',
      '  height: 0.62em !important;',
      '  margin: 0 0.52em !important;',
      '  flex-shrink: 0 !important;',
      '  display: inline-block !important;',
      '  vertical-align: middle !important;',
      '  transform: translateY(0.08em) !important;',
      '}',
      '.video-js .alabaster-subtitles-settings-row, .alabaster-subtitles-settings-row {',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;',
      '  margin-bottom: 4px !important;',
      '}',
      '.video-js .alabaster-show-transcript-row, .alabaster-show-transcript-row {',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;',
      '  margin-bottom: 4px !important;',
      '}',
      '.video-js .alabaster-autotranslate-row, .alabaster-autotranslate-row {',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;',
      '  margin-bottom: 4px !important;',
      '}',
      '.video-js .alabaster-autotranslate-sticky, .alabaster-autotranslate-sticky {',
      '  position: sticky !important;',
      '  top: -8px !important;',
      '  z-index: 2 !important;',
      '  background: rgba(24, 20, 18, 0.98) !important;',
      '  padding-top: 8px !important;',
      '  margin-top: -8px !important;',
      '}',
      '.video-js .alabaster-autotranslate-search-wrap, .alabaster-autotranslate-search-wrap {',
      '  padding: 6px 14px 8px 14px !important;',
      '  box-sizing: border-box !important;',
      '  width: 100% !important;',
      '}',
      '.video-js .alabaster-autotranslate-search, .alabaster-autotranslate-search {',
      '  width: 100% !important;',
      '  height: 32px !important;',
      '  padding: 0 10px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.14) !important;',
      '  background: rgba(255, 255, 255, 0.07) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 400 !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  transition: border-color 0.14s ease, background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-autotranslate-search:focus, .alabaster-autotranslate-search:focus {',
      '  border-color: rgba(255, 255, 255, 0.35) !important;',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-autotranslate-search::placeholder, .alabaster-autotranslate-search::placeholder {',
      '  color: #9e9e9e !important;',
      '}',
      '.video-js .alabaster-autotranslate-empty, .alabaster-autotranslate-empty {',
      '  padding: 16px 18px !important;',
      '  font-size: 13px !important;',
      '  color: #9e9e9e !important;',
      '  text-align: center !important;',
      '}',
      '.video-js .alabaster-fs-settings-popup, .alabaster-fs-settings-popup {',
      '  position: absolute !important;',
      '  right: 18px !important;',
      '  bottom: 64px !important;',
      '  width: 315px !important;',
      '  max-width: calc(100% - 36px) !important;',
      '  max-height: calc(100% - 82px) !important;',
      '  z-index: 46 !important;',
      '  display: none;',
      '  flex-direction: column !important;',
      '  background: rgba(24, 20, 18, 0.94) !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.08) !important;',
      '  border-radius: 14px !important;',
      '  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.72) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  user-select: none !important;',
      '  pointer-events: auto !important;',
      '  overflow-y: auto !important;',
      '  overflow-x: hidden !important;',
      '  padding: 8px 0 !important;',
      '  box-sizing: border-box !important;',
      '  opacity: 0;',
      '  transform: translateY(8px) scale(0.98);',
      '  transition: opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s cubic-bezier(0.22, 1, 0.36, 1) !important;',
      '}',
      '.vjs-fullscreen .alabaster-fs-settings-popup {',
      '  right: 34px !important;',
      '  bottom: 74px !important;',
      '}',
      '.alabaster-fs-settings-popup::-webkit-scrollbar {',
      '  width: 5px;',
      '}',
      '.alabaster-fs-settings-popup::-webkit-scrollbar-track {',
      '  background: transparent;',
      '}',
      '.alabaster-fs-settings-popup::-webkit-scrollbar-thumb {',
      '  background: rgba(255, 255, 255, 0.22);',
      '  border-radius: 999px;',
      '}',
      '.video-js .alabaster-fs-settings-popup.is-visible,',
      '.alabaster-fs-settings-popup.is-visible,',
      '.vjs-user-inactive.vjs-playing .alabaster-fs-settings-popup.is-visible {',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '  pointer-events: auto !important;',
      '  transform: translateY(0) scale(1) !important;',
      '}',
      '.video-js .alabaster-settings-panel, .alabaster-settings-panel {',
      '  display: none !important;',
      '  flex-direction: column !important;',
      '  width: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-settings-panel.is-active, .alabaster-settings-panel.is-active {',
      '  display: flex !important;',
      '}',
      '.video-js .alabaster-settings-item, .alabaster-settings-item {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  flex-wrap: nowrap !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  padding: 10px 18px !important;',
      '  margin: 0 !important;',
      '  min-height: 44px !important;',
      '  height: auto !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  cursor: pointer !important;',
      '  color: #f1f1f1 !important;',
      '  font-size: 14px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1.3 !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  border-radius: 0 !important;',
      '  box-shadow: none !important;',
      '  text-align: left !important;',
      '  text-decoration: none !important;',
      '  transition: background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-settings-item:not(.is-disabled):hover, .alabaster-settings-item:not(.is-disabled):hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-settings-item.is-disabled, .alabaster-settings-item.is-disabled {',
      '  opacity: 0.42 !important;',
      '  cursor: default !important;',
      '}',
      '.video-js .alabaster-settings-item-left, .alabaster-settings-item-left {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  gap: 16px !important;',
      '  min-width: 0 !important;',
      '  flex: 1 1 auto !important;',
      '}',
      '.video-js .alabaster-settings-icon, .alabaster-settings-icon {',
      '  width: 24px !important;',
      '  height: 24px !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  color: #f1f1f1 !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.video-js .alabaster-settings-label, .alabaster-settings-label {',
      '  font-size: 14px !important;',
      '  font-weight: 500 !important;',
      '  color: #f1f1f1 !important;',
      '  white-space: nowrap !important;',
      '  line-height: 1.3 !important;',
      '}',
      '.video-js .alabaster-settings-item-right, .alabaster-settings-item-right {',
      '  display: inline-flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: flex-end !important;',
      '  gap: 6px !important;',
      '  color: #aaaaaa !important;',
      '  font-size: 13.5px !important;',
      '  font-weight: 400 !important;',
      '  margin-left: 12px !important;',
      '  flex-shrink: 0 !important;',
      '  white-space: nowrap !important;',
      '}',
      '.video-js .alabaster-settings-switch, .alabaster-settings-switch {',
      '  position: relative !important;',
      '  width: 36px !important;',
      '  height: 20px !important;',
      '  border-radius: 999px !important;',
      '  background: rgba(255, 255, 255, 0.25) !important;',
      '  transition: background 0.2s ease !important;',
      '  flex-shrink: 0 !important;',
      '  margin-left: 12px !important;',
      '  display: inline-block !important;',
      '}',
      '.video-js .alabaster-settings-switch::after, .alabaster-settings-switch::after {',
      '  content: "" !important;',
      '  position: absolute !important;',
      '  top: 2px !important;',
      '  left: 2px !important;',
      '  width: 16px !important;',
      '  height: 16px !important;',
      '  border-radius: 50% !important;',
      '  background: #bbbbbb !important;',
      '  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease !important;',
      '}',
      '.video-js .alabaster-settings-switch.is-on, .alabaster-settings-switch.is-on {',
      '  background: rgba(255, 255, 255, 0.38) !important;',
      '}',
      '.video-js .alabaster-settings-switch.is-on::after, .alabaster-settings-switch.is-on::after {',
      '  transform: translateX(16px) !important;',
      '  background: #ffffff !important;',
      '}',
      '.video-js .alabaster-settings-subheader, .alabaster-settings-subheader {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  gap: 10px !important;',
      '  padding: 6px 14px 10px 14px !important;',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;',
      '  margin-bottom: 4px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-settings-back-btn, .alabaster-settings-back-btn {',
      '  width: 30px !important;',
      '  height: 30px !important;',
      '  min-width: 30px !important;',
      '  border-radius: 50% !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  color: #f1f1f1 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  box-shadow: none !important;',
      '  flex-shrink: 0 !important;',
      '  transition: background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-settings-back-btn:hover, .alabaster-settings-back-btn:hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-settings-subtitle, .alabaster-settings-subtitle {',
      '  font-size: 14.5px !important;',
      '  font-weight: 600 !important;',
      '  color: #ffffff !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.video-js .alabaster-speed-panel-body, .alabaster-speed-panel-body {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: center !important;',
      '  padding: 14px 18px 12px 18px !important;',
      '  gap: 16px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-speed-readout, .alabaster-speed-readout {',
      '  font-size: 20px !important;',
      '  font-weight: 700 !important;',
      '  color: #ffffff !important;',
      '  letter-spacing: 0.2px !important;',
      '  line-height: 1.2 !important;',
      '  text-align: center !important;',
      '}',
      '.video-js .alabaster-speed-slider-row, .alabaster-speed-slider-row {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 12px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-speed-step-btn, .alabaster-speed-step-btn {',
      '  width: 36px !important;',
      '  height: 36px !important;',
      '  min-width: 36px !important;',
      '  border-radius: 50% !important;',
      '  border: none !important;',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '  color: #ffffff !important;',
      '  font-size: 20px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1 !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  flex-shrink: 0 !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.15s ease !important;',
      '}',
      '.video-js .alabaster-speed-step-btn:hover, .alabaster-speed-step-btn:hover {',
      '  background: rgba(255, 255, 255, 0.2) !important;',
      '}',
      '.video-js .alabaster-speed-range, .alabaster-speed-range {',
      '  flex: 1 1 auto !important;',
      '  width: 100% !important;',
      '  -webkit-appearance: none !important;',
      '  appearance: none !important;',
      '  height: 4px !important;',
      '  border-radius: 999px !important;',
      '  background: rgba(255, 255, 255, 0.24) !important;',
      '  outline: none !important;',
      '  cursor: pointer !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '}',
      '.alabaster-speed-range::-webkit-slider-thumb {',
      '  -webkit-appearance: none !important;',
      '  appearance: none !important;',
      '  width: 16px !important;',
      '  height: 16px !important;',
      '  border-radius: 50% !important;',
      '  background: #ffffff !important;',
      '  cursor: pointer !important;',
      '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45) !important;',
      '}',
      '.alabaster-speed-range::-moz-range-thumb {',
      '  width: 16px !important;',
      '  height: 16px !important;',
      '  border-radius: 50% !important;',
      '  border: none !important;',
      '  background: #ffffff !important;',
      '  cursor: pointer !important;',
      '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45) !important;',
      '}',
      '.video-js .alabaster-speed-presets, .alabaster-speed-presets {',
      '  display: grid !important;',
      '  grid-template-columns: repeat(5, minmax(0, 1fr)) !important;',
      '  gap: 6px !important;',
      '  width: 100% !important;',
      '  margin-top: 2px !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-speed-preset-col, .alabaster-speed-preset-col {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: center !important;',
      '  gap: 4px !important;',
      '  min-width: 0 !important;',
      '}',
      '.video-js .alabaster-speed-pill, .alabaster-speed-pill {',
      '  width: 100% !important;',
      '  height: 32px !important;',
      '  min-height: 32px !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  border-radius: 999px !important;',
      '  border: 1px solid transparent !important;',
      '  background: rgba(255, 255, 255, 0.09) !important;',
      '  color: #f1f1f1 !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  text-align: center !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.14s ease, border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-speed-pill:hover, .alabaster-speed-pill:hover {',
      '  background: rgba(255, 255, 255, 0.16) !important;',
      '}',
      '.video-js .alabaster-speed-pill.is-active, .alabaster-speed-pill.is-active {',
      '  background: rgba(255, 255, 255, 0.22) !important;',
      '  border-color: rgba(255, 255, 255, 0.35) !important;',
      '  color: #ffffff !important;',
      '}',
      '.video-js .alabaster-speed-pill-sub, .alabaster-speed-pill-sub {',
      '  font-size: 10.5px !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.1 !important;',
      '}',
      '.video-js .alabaster-repeat-body, .alabaster-repeat-body {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  padding: 12px 16px 10px 16px !important;',
      '  gap: 12px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-inputs-row, .alabaster-repeat-inputs-row {',
      '  display: grid !important;',
      '  grid-template-columns: 1fr 1fr !important;',
      '  gap: 10px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-field, .alabaster-repeat-field {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 5px !important;',
      '  min-width: 0 !important;',
      '}',
      '.video-js .alabaster-repeat-field-header, .alabaster-repeat-field-header {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 6px !important;',
      '  width: 100% !important;',
      '}',
      '.video-js .alabaster-repeat-field-label, .alabaster-repeat-field-label {',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  color: #aaaaaa !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.video-js .alabaster-repeat-input, .alabaster-repeat-input {',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  padding: 0 12px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.2) !important;',
      '  background: #0f0f0f !important;',
      '  color: #ffffff !important;',
      '  font-family: Roboto, "poketube flex", "PokeTube Flex", Arial, sans-serif !important;',
      '  font-size: 13.5px !important;',
      '  font-weight: 500 !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  box-shadow: none !important;',
      '  transition: border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-repeat-input:focus, .alabaster-repeat-input:focus {',
      '  border-color: #ffffff !important;',
      '}',
      '.video-js .alabaster-repeat-input.is-invalid, .alabaster-repeat-input.is-invalid {',
      '  border-color: #ff4d4d !important;',
      '}',
      '.video-js .alabaster-repeat-actions-row, .alabaster-repeat-actions-row {',
      '  display: grid !important;',
      '  grid-template-columns: 1fr 1fr !important;',
      '  gap: 8px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-btn, .alabaster-repeat-btn {',
      '  height: 36px !important;',
      '  min-height: 36px !important;',
      '  padding: 0 14px !important;',
      '  margin: 0 !important;',
      '  border-radius: 18px !important;',
      '  font-family: Roboto, "poketube flex", "PokeTube Flex", Arial, sans-serif !important;',
      '  font-size: 13.5px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1 !important;',
      '  letter-spacing: 0.01em !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 6px !important;',
      '  white-space: nowrap !important;',
      '  box-sizing: border-box !important;',
      '  box-shadow: none !important;',
      '  background-image: none !important;',
      '  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, opacity 0.12s ease !important;',
      '}',
      '.video-js .alabaster-repeat-btn:disabled, .alabaster-repeat-btn:disabled {',
      '  opacity: 0.42 !important;',
      '  cursor: default !important;',
      '}',
      '.video-js .alabaster-repeat-btn-light, .alabaster-repeat-btn-light {',
      '  background: #ffffff !important;',
      '  background-color: #ffffff !important;',
      '  color: #0f0f0f !important;',
      '  border: 1px solid #ffffff !important;',
      '}',
      '.video-js .alabaster-repeat-btn-light:hover:not(:disabled), .alabaster-repeat-btn-light:hover:not(:disabled) {',
      '  background: #d9d9d9 !important;',
      '  background-color: #d9d9d9 !important;',
      '  border-color: #d9d9d9 !important;',
      '  color: #0f0f0f !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark, .alabaster-repeat-btn-dark {',
      '  background: #0f0f0f !important;',
      '  background-color: #0f0f0f !important;',
      '  color: #ffffff !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark span:not(.alabaster-repeat-color-swatch), .alabaster-repeat-btn-dark span:not(.alabaster-repeat-color-swatch) {',
      '  color: #ffffff !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark:hover:not(:disabled), .alabaster-repeat-btn-dark:hover:not(:disabled) {',
      '  background: #272727 !important;',
      '  background-color: #272727 !important;',
      '  border-color: rgba(255, 255, 255, 0.35) !important;',
      '  color: #ffffff !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark.is-selected, .alabaster-repeat-btn-dark.is-selected {',
      '  background: #ffffff !important;',
      '  background-color: #ffffff !important;',
      '  color: #000000 !important;',
      '  border: 1px solid #ffffff !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark.is-selected span:not(.alabaster-repeat-color-swatch), .alabaster-repeat-btn-dark.is-selected span:not(.alabaster-repeat-color-swatch) {',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark.is-selected:hover:not(:disabled), .alabaster-repeat-btn-dark.is-selected:hover:not(:disabled) {',
      '  background: #d9d9d9 !important;',
      '  background-color: #d9d9d9 !important;',
      '  border-color: #d9d9d9 !important;',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-repeat-btn-dark.is-selected:hover:not(:disabled) span:not(.alabaster-repeat-color-swatch), .alabaster-repeat-btn-dark.is-selected:hover:not(:disabled) span:not(.alabaster-repeat-color-swatch) {',
      '  color: #000000 !important;',
      '}',
      '.video-js .alabaster-repeat-now-btn, .alabaster-repeat-now-btn {',
      '  height: 22px !important;',
      '  min-height: 22px !important;',
      '  padding: 0 9px !important;',
      '  font-size: 11px !important;',
      '  border-radius: 999px !important;',
      '}',
      '.video-js .alabaster-repeat-section, .alabaster-repeat-section {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 7px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-color-row, .alabaster-repeat-color-row {',
      '  display: grid !important;',
      '  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;',
      '  gap: 6px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-color-btn, .alabaster-repeat-color-btn {',
      '  height: 32px !important;',
      '  min-height: 32px !important;',
      '  padding: 0 8px !important;',
      '  font-size: 12.5px !important;',
      '  width: 100% !important;',
      '}',
      '.video-js .alabaster-repeat-color-swatch, .alabaster-repeat-color-swatch {',
      '  width: 10px !important;',
      '  height: 10px !important;',
      '  border-radius: 50% !important;',
      '  display: inline-block !important;',
      '  flex-shrink: 0 !important;',
      '  border: 1px solid rgba(0, 0, 0, 0.25) !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-repeat-color-input, .alabaster-repeat-color-input {',
      '  position: absolute !important;',
      '  width: 1px !important;',
      '  height: 1px !important;',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js .alabaster-repeat-seek-overlay, .alabaster-repeat-seek-overlay {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  pointer-events: none !important;',
      '  z-index: 22 !important;',
      '  overflow: visible !important;',
      '  display: none;',
      '}',
      '.video-js .alabaster-repeat-seek-range, .alabaster-repeat-seek-range {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 2px !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js .alabaster-repeat-seek-progress, .alabaster-repeat-seek-progress {',
      '  position: absolute !important;',
      '  left: 0 !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  width: 0%;',
      '  border-radius: 2px !important;',
      '  pointer-events: none !important;',
      '}',
      '.video-js .alabaster-repeat-seek-cap, .alabaster-repeat-seek-cap {',
      '  position: absolute !important;',
      '  top: -3px !important;',
      '  bottom: -3px !important;',
      '  width: 3px !important;',
      '  border-radius: 2px !important;',
      '  pointer-events: none !important;',
      '  transition: top 0.12s ease, bottom 0.12s ease !important;',
      '}',
      '.video-js .vjs-progress-control:hover .alabaster-repeat-seek-cap {',
      '  top: -4px !important;',
      '  bottom: -4px !important;',
      '}',
      '.video-js .alabaster-repeat-seek-cap-start, .alabaster-repeat-seek-cap-start {',
      '  left: 0 !important;',
      '  transform: translateX(-50%) !important;',
      '}',
      '.video-js .alabaster-repeat-seek-cap-end, .alabaster-repeat-seek-cap-end {',
      '  right: 0 !important;',
      '  transform: translateX(50%) !important;',
      '}',
      '.video-js .alabaster-repeat-seek-dot, .alabaster-repeat-seek-dot {',
      '  position: absolute !important;',
      '  top: 50% !important;',
      '  width: 13px !important;',
      '  height: 13px !important;',
      '  border-radius: 50% !important;',
      '  transform: translate(-50%, -50%) !important;',
      '  pointer-events: none !important;',
      '  z-index: 23 !important;',
      '  box-shadow: 0 0 4px rgba(0, 0, 0, 0.6) !important;',
      '  transition: transform 0.12s ease !important;',
      '}',
      '.video-js .vjs-progress-control:hover .alabaster-repeat-seek-dot {',
      '  transform: translate(-50%, -50%) scale(1.12) !important;',
      '}',
      '.video-js .alabaster-repeat-bar-badge, .alabaster-repeat-bar-badge {',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 6px !important;',
      '  height: 26px !important;',
      '  min-width: 0 !important;',
      '  flex: 0 0 auto !important;',
      '  padding: 0 10px !important;',
      '  margin: 0 6px !important;',
      '  align-self: center !important;',
      '  width: auto !important;',
      '  border-radius: 13px !important;',
      '  background: rgba(15, 15, 15, 0.82) !important;',
      '  background-image: none !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '  color: #ffffff !important;',
      '  font-family: Roboto, "poketube flex", "PokeTube Flex", Arial, sans-serif !important;',
      '  font-size: 12px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1 !important;',
      '  white-space: nowrap !important;',
      '  cursor: pointer !important;',
      '  box-shadow: none !important;',
      '  transition: background-color 0.14s ease, border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-repeat-bar-badge:hover, .alabaster-repeat-bar-badge:hover {',
      '  background: #272727 !important;',
      '  border-color: rgba(255, 255, 255, 0.4) !important;',
      '}',
      '.video-js .alabaster-audio-option-item, .alabaster-audio-option-item {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: flex-start !important;',
      '  gap: 14px !important;',
      '  padding: 10px 18px !important;',
      '  margin: 0 !important;',
      '  min-height: 42px !important;',
      '  height: auto !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  border-radius: 0 !important;',
      '  box-shadow: none !important;',
      '  color: #f1f1f1 !important;',
      '  font-size: 14px !important;',
      '  font-weight: 500 !important;',
      '  cursor: pointer !important;',
      '  text-align: left !important;',
      '  transition: background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-audio-option-item:hover, .alabaster-audio-option-item:hover {',
      '  background: rgba(255, 255, 255, 0.1) !important;',
      '}',
      '.video-js .alabaster-audio-check, .alabaster-audio-check {',
      '  width: 20px !important;',
      '  height: 20px !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  color: #9e9e9e !important;',
      '  opacity: 0 !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.video-js .alabaster-audio-option-item.is-selected .alabaster-audio-check,',
      '.alabaster-audio-option-item.is-selected .alabaster-audio-check {',
      '  opacity: 1 !important;',
      '}',
      '.video-js .alabaster-gif-backdrop, .alabaster-gif-backdrop {',
      '  position: absolute !important;',
      '  inset: 0 !important;',
      '  z-index: 48 !important;',
      '  display: none;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 8px !important;',
      '  box-sizing: border-box !important;',
      '  background: rgba(0, 0, 0, 0.68) !important;',
      '  pointer-events: auto !important;',
      '  opacity: 0;',
      '  transition: opacity 0.18s ease !important;',
      '}',
      '.video-js .alabaster-gif-backdrop.is-visible, .alabaster-gif-backdrop.is-visible {',
      '  opacity: 1 !important;',
      '}',
      '.video-js .alabaster-gif-dialog, .alabaster-gif-dialog {',
      '  width: min(540px, 100%) !important;',
      '  max-height: 100% !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  background: #1c1917 !important;',
      '  background-image: none !important;',
      '  border: 1px solid #35302d !important;',
      '  border-radius: 22px !important;',
      '  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.75) !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;',
      '  overflow-y: auto !important;',
      '  overflow-x: hidden !important;',
      '  box-sizing: border-box !important;',
      '  padding: 14px 18px !important;',
      '  gap: 9px !important;',
      '  user-select: none !important;',
      '  transform: scale(0.96);',
      '  transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1) !important;',
      '}',
      '.alabaster-gif-backdrop.is-visible .alabaster-gif-dialog {',
      '  transform: scale(1) !important;',
      '}',
      '.alabaster-gif-dialog::-webkit-scrollbar {',
      '  width: 5px;',
      '}',
      '.alabaster-gif-dialog::-webkit-scrollbar-track {',
      '  background: transparent;',
      '}',
      '.alabaster-gif-dialog::-webkit-scrollbar-thumb {',
      '  background: #46403c;',
      '  border-radius: 3px;',
      '}',
      '.alabaster-gif-header {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-title {',
      '  margin: 0 !important;',
      '  font-size: 17px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1.25 !important;',
      '  color: #f1f1f1 !important;',
      '  letter-spacing: 0 !important;',
      '}',
      '.video-js .alabaster-gif-close-btn, .alabaster-gif-close-btn {',
      '  width: 30px !important;',
      '  height: 30px !important;',
      '  min-width: 30px !important;',
      '  border-radius: 10px !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #b8b2ae !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.15s ease, color 0.15s ease !important;',
      '}',
      '.video-js .alabaster-gif-close-btn:hover, .alabaster-gif-close-btn:hover {',
      '  background: #2c2825 !important;',
      '  color: #ffffff !important;',
      '}',
      '.alabaster-gif-preview-wrap {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '  height: clamp(72px, 22vh, 144px) !important;',
      '  min-height: 72px !important;',
      '  flex: 0 1 144px !important;',
      '  background: #0f0d0c !important;',
      '  border: 1px solid #2e2a27 !important;',
      '  border-radius: 12px !important;',
      '  overflow: hidden !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '}',
      '.alabaster-gif-preview-wrap.is-hidden {',
      '  display: none !important;',
      '}',
      '.alabaster-gif-preview-canvas {',
      '  max-width: 100% !important;',
      '  max-height: 100% !important;',
      '  width: auto !important;',
      '  height: auto !important;',
      '  object-fit: contain !important;',
      '  display: block !important;',
      '}',
      '.alabaster-gif-timeline-section {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 4px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-timeline-bar {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '  width: 100% !important;',
      '}',
      '.video-js .alabaster-gif-nav-btn, .alabaster-gif-nav-btn {',
      '  width: 28px !important;',
      '  height: 42px !important;',
      '  min-width: 28px !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid #35302d !important;',
      '  background: #25211f !important;',
      '  background-image: none !important;',
      '  color: #e6e1de !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  cursor: pointer !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  box-shadow: none !important;',
      '  flex-shrink: 0 !important;',
      '  transition: background 0.14s ease, border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-gif-nav-btn:hover, .alabaster-gif-nav-btn:hover {',
      '  background: #302b28 !important;',
      '  border-color: #524b47 !important;',
      '}',
      '.video-js .alabaster-gif-nav-btn:disabled, .alabaster-gif-nav-btn:disabled {',
      '  opacity: 0.38 !important;',
      '  cursor: default !important;',
      '}',
      '.alabaster-gif-strip-wrap {',
      '  position: relative !important;',
      '  flex: 1 1 auto !important;',
      '  height: 42px !important;',
      '  background: #12100f !important;',
      '  border: 1px solid #35302d !important;',
      '  border-radius: 8px !important;',
      '  overflow: hidden !important;',
      '  cursor: pointer !important;',
      '  touch-action: none !important;',
      '}',
      '.alabaster-gif-frames-canvas {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  display: block !important;',
      '}',
      '.alabaster-gif-mask-left, .alabaster-gif-mask-right {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  background: rgba(12, 10, 9, 0.72) !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-gif-mask-left {',
      '  left: 0 !important;',
      '}',
      '.alabaster-gif-mask-right {',
      '  right: 0 !important;',
      '}',
      '.alabaster-gif-selection {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  box-sizing: border-box !important;',
      '  border-top: 2px solid #ffffff !important;',
      '  border-bottom: 2px solid #ffffff !important;',
      '  background: rgba(255, 255, 255, 0.06) !important;',
      '  cursor: grab !important;',
      '}',
      '.alabaster-gif-selection:active {',
      '  cursor: grabbing !important;',
      '}',
      '.alabaster-gif-handle {',
      '  position: absolute !important;',
      '  top: -2px !important;',
      '  bottom: -2px !important;',
      '  width: 12px !important;',
      '  background: #ffffff !important;',
      '  cursor: ew-resize !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-gif-handle-start {',
      '  left: 0 !important;',
      '  border-radius: 4px 0 0 4px !important;',
      '}',
      '.alabaster-gif-handle-end {',
      '  right: 0 !important;',
      '  border-radius: 0 4px 4px 0 !important;',
      '}',
      '.alabaster-gif-handle::after {',
      '  content: "" !important;',
      '  width: 2px !important;',
      '  height: 14px !important;',
      '  background: #1c1917 !important;',
      '  border-radius: 1px !important;',
      '}',
      '.alabaster-gif-playhead {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  bottom: 0 !important;',
      '  width: 2px !important;',
      '  background: #ffffff !important;',
      '  pointer-events: none !important;',
      '  display: none;',
      '}',
      '.alabaster-gif-scale-row {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  font-size: 11px !important;',
      '  color: #a9a29d !important;',
      '  padding: 0 34px !important;',
      '}',
      '.alabaster-gif-inputs-row {',
      '  display: grid !important;',
      '  grid-template-columns: 1fr 1fr !important;',
      '  gap: 10px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-top-speed-row {',
      '  display: grid !important;',
      '  grid-template-columns: 1.45fr 1fr !important;',
      '  gap: 10px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-field {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 4px !important;',
      '  min-width: 0 !important;',
      '}',
      '.alabaster-gif-field-label {',
      '  font-size: 11.5px !important;',
      '  font-weight: 500 !important;',
      '  color: #b8b2ae !important;',
      '  line-height: 1.15 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.video-js .alabaster-gif-input, .alabaster-gif-input {',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  padding: 0 10px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid #494440 !important;',
      '  background: #161412 !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  transition: border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-gif-input:focus, .alabaster-gif-input:focus {',
      '  border-color: #ffffff !important;',
      '}',
      '.alabaster-gif-quality-group {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 4px !important;',
      '  width: 100% !important;',
      '  min-width: 0 !important;',
      '  box-sizing: border-box !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-quality-note {',
      '  font-size: 11px !important;',
      '  font-weight: 400 !important;',
      '  color: #a9a29d !important;',
      '  line-height: 1.25 !important;',
      '  transition: color 0.14s ease !important;',
      '}',
      '.alabaster-gif-quality-note.is-emphasized {',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-gif-segmented {',
      '  display: grid !important;',
      '  grid-template-columns: 1fr 1fr !important;',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  border: 1px solid #494440 !important;',
      '  border-radius: 8px !important;',
      '  overflow: hidden !important;',
      '  background: #161412 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.alabaster-gif-segmented.is-three {',
      '  grid-template-columns: repeat(3, 1fr) !important;',
      '}',
      '.video-js .alabaster-gif-seg-btn, .alabaster-gif-seg-btn {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 8px !important;',
      '  border: none !important;',
      '  border-radius: 0 !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #e6e1de !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 5px !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.14s ease, color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-gif-seg-btn + .alabaster-gif-seg-btn, .alabaster-gif-seg-btn + .alabaster-gif-seg-btn {',
      '  border-left: 1px solid #494440 !important;',
      '}',
      '.video-js .alabaster-gif-seg-btn:hover:not(:disabled):not(.is-selected), .alabaster-gif-seg-btn:hover:not(:disabled):not(.is-selected) {',
      '  background: #262220 !important;',
      '}',
      '.video-js .alabaster-gif-seg-btn.is-selected, .alabaster-gif-seg-btn.is-selected {',
      '  background: #111111 !important;',
      '  color: #161412 !important;',
      '}',
      '.video-js .alabaster-gif-seg-btn:disabled, .alabaster-gif-seg-btn:disabled {',
      '  opacity: 0.45 !important;',
      '  cursor: default !important;',
      '}',
      '.alabaster-gif-seg-check {',
      '  display: none !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '}',
      '.alabaster-gif-seg-btn.is-selected .alabaster-gif-seg-check {',
      '  display: inline-flex !important;',
      '}',
      '.alabaster-gif-sub-section {',
      '  display: none;',
      '  grid-template-columns: 1fr !important;',
      '  gap: 10px !important;',
      '  width: 100% !important;',
      '  box-sizing: border-box !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-sub-section.has-track {',
      '  grid-template-columns: 1.2fr 1fr 1fr !important;',
      '}',
      '.alabaster-gif-select-wrap {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '}',
      '.video-js .alabaster-gif-select, .alabaster-gif-select {',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  padding: 0 28px 0 10px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 8px !important;',
      '  border: 1px solid #494440 !important;',
      '  background: #161412 !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 500 !important;',
      '  outline: none !important;',
      '  cursor: pointer !important;',
      '  -webkit-appearance: none !important;',
      '  appearance: none !important;',
      '  text-overflow: ellipsis !important;',
      '  transition: border-color 0.14s ease !important;',
      '}',
      '.video-js .alabaster-gif-select:focus, .alabaster-gif-select:focus {',
      '  border-color: #ffffff !important;',
      '}',
      '.video-js .alabaster-gif-select:disabled, .alabaster-gif-select:disabled {',
      '  opacity: 0.45 !important;',
      '  cursor: default !important;',
      '}',
      '.alabaster-gif-select option {',
      '  background: #1c1917 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.alabaster-gif-select-chevron {',
      '  position: absolute !important;',
      '  right: 9px !important;',
      '  top: 50% !important;',
      '  transform: translateY(-50%) !important;',
      '  pointer-events: none !important;',
      '  color: #b8b2ae !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '}',
      '.alabaster-gif-sub-opts-row {',
      '  display: none;',
      '}',
      '.alabaster-gif-sub-section.has-track .alabaster-gif-sub-opts-row {',
      '  display: contents !important;',
      '}',
      '.alabaster-gif-font-stepper {',
      '  display: grid !important;',
      '  grid-template-columns: 32px 1fr 32px !important;',
      '  width: 100% !important;',
      '  height: 36px !important;',
      '  border: 1px solid #494440 !important;',
      '  border-radius: 8px !important;',
      '  overflow: hidden !important;',
      '  background: #161412 !important;',
      '  box-sizing: border-box !important;',
      '}',
      '.video-js .alabaster-gif-step-btn, .alabaster-gif-step-btn {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  border-radius: 0 !important;',
      '  background: transparent !important;',
      '  background-image: none !important;',
      '  color: #e6e1de !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 16px !important;',
      '  font-weight: 500 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  box-shadow: none !important;',
      '  transition: background 0.14s ease !important;',
      '}',
      '.video-js .alabaster-gif-step-btn:hover:not(:disabled), .alabaster-gif-step-btn:hover:not(:disabled) {',
      '  background: #262220 !important;',
      '}',
      '.video-js .alabaster-gif-step-btn:disabled, .alabaster-gif-step-btn:disabled {',
      '  opacity: 0.45 !important;',
      '  cursor: default !important;',
      '}',
      '.alabaster-gif-font-input-wrap {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 1px !important;',
      '  border-left: 1px solid #494440 !important;',
      '  border-right: 1px solid #494440 !important;',
      '  height: 100% !important;',
      '  box-sizing: border-box !important;',
      '  padding: 0 4px !important;',
      '}',
      '.video-js .alabaster-gif-font-input, .alabaster-gif-font-input {',
      '  width: 28px !important;',
      '  height: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  color: #f1f1f1 !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, monospace !important;',
      '  font-size: 12.5px !important;',
      '  font-weight: 600 !important;',
      '  text-align: center !important;',
      '  outline: none !important;',
      '  user-select: text !important;',
      '  -moz-appearance: textfield !important;',
      '}',
      '.alabaster-gif-font-input::-webkit-inner-spin-button, .alabaster-gif-font-input::-webkit-outer-spin-button {',
      '  -webkit-appearance: none !important;',
      '  margin: 0 !important;',
      '}',
      '.alabaster-gif-font-unit {',
      '  font-size: 11px !important;',
      '  font-weight: 500 !important;',
      '  color: #b8b2ae !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-gif-status-row {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 5px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-meta-line {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 8px !important;',
      '  font-size: 11.5px !important;',
      '  color: #b8b2ae !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.alabaster-gif-progress-track {',
      '  width: 100% !important;',
      '  height: 4px !important;',
      '  background: #332e2b !important;',
      '  border-radius: 2px !important;',
      '  overflow: hidden !important;',
      '  display: none;',
      '}',
      '.alabaster-gif-progress-fill {',
      '  height: 100% !important;',
      '  width: 0%;',
      '  background: #ffffff !important;',
      '  background-image: none !important;',
      '  transition: width 0.1s linear !important;',
      '}',
      '.alabaster-gif-actions {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 8px !important;',
      '  padding-top: 2px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-gif-actions-right {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '}',
      '.video-js .alabaster-gif-btn, .alabaster-gif-btn {',
      '  height: 36px !important;',
      '  padding: 0 14px !important;',
      '  margin: 0 !important;',
      '  border-radius: 8px !important;',
      '  font-family: "poketube flex", "PokeTube Flex", Roboto, sans-serif !important;',
      '  font-size: 13px !important;',
      '  font-weight: 600 !important;',
      '  line-height: 1 !important;',
      '  cursor: pointer !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 6px !important;',
      '  white-space: nowrap !important;',
      '  box-shadow: none !important;',
      '  background-image: none !important;',
      '  transition: background 0.14s ease, color 0.14s ease, opacity 0.14s ease !important;',
      '}',
      '@media (max-width: 460px), (max-height: 440px) {',
      '  .video-js .alabaster-gif-backdrop, .alabaster-gif-backdrop {',
      '    padding: 4px !important;',
      '  }',
      '  .video-js .alabaster-gif-dialog, .alabaster-gif-dialog {',
      '    padding: 10px 12px !important;',
      '    gap: 7px !important;',
      '    border-radius: 16px !important;',
      '  }',
      '  .alabaster-gif-preview-wrap {',
      '    height: clamp(64px, 18vh, 110px) !important;',
      '    min-height: 64px !important;',
      '    flex: 0 1 110px !important;',
      '  }',
      '  .video-js .alabaster-gif-nav-btn, .alabaster-gif-nav-btn, .alabaster-gif-strip-wrap {',
      '    height: 36px !important;',
      '  }',
      '  .alabaster-gif-inputs-row, .alabaster-gif-top-speed-row, .alabaster-gif-sub-section {',
      '    gap: 7px !important;',
      '  }',
      '  .alabaster-gif-sub-section.has-track {',
      '    grid-template-columns: 1fr 1fr !important;',
      '  }',
      '  .alabaster-gif-sub-section.has-track > .alabaster-gif-field:first-child {',
      '    grid-column: 1 / -1 !important;',
      '  }',
      '  .video-js .alabaster-gif-input, .alabaster-gif-input,',
      '  .video-js .alabaster-gif-select, .alabaster-gif-select,',
      '  .alabaster-gif-segmented, .alabaster-gif-font-stepper,',
      '  .video-js .alabaster-gif-btn, .alabaster-gif-btn {',
      '    height: 32px !important;',
      '    font-size: 12px !important;',
      '  }',
      '}',
      '.video-js .alabaster-gif-btn:disabled, .alabaster-gif-btn:disabled {',
      '  opacity: 0.45 !important;',
      '  cursor: default !important;',
      '}',
      '.video-js .alabaster-gif-btn-text, .alabaster-gif-btn-text {',
      '  background: transparent !important;',
      '  border: 1px solid transparent !important;',
      '  color: #e6e1de !important;',
      '}',
      '.video-js .alabaster-gif-btn-text:hover:not(:disabled), .alabaster-gif-btn-text:hover:not(:disabled) {',
      '  background: #2b2624 !important;',
      '}',
      '.video-js .alabaster-gif-btn-tonal, .alabaster-gif-btn-tonal {',
      '  background: #2b2624 !important;',
      '  border: 1px solid #3c3633 !important;',
      '  color: #f1f1f1 !important;',
      '}',
      '.video-js .alabaster-gif-btn-tonal:hover:not(:disabled), .alabaster-gif-btn-tonal:hover:not(:disabled) {',
      '  background: #36302d !important;',
      '}',
      '.video-js .alabaster-gif-btn-filled, .alabaster-gif-btn-filled {',
      '  background: #ffffff !important;',
      '  border: 1px solid #ffffff !important;',
      '  color: #161412 !important;',
      '}',
      '.video-js .alabaster-gif-btn-filled:hover:not(:disabled), .alabaster-gif-btn-filled:hover:not(:disabled) {',
      '  background: #e5e2df !important;',
      '  border-color: #e5e2df !important;',
      '}',
      '.alabaster-rec-open-btn {',
      '  position: absolute;',
      '  left: 50%;',
      '  bottom: 12px;',
      '  transform: translateX(-50%);',
      '  width: 38px;',
      '  height: 38px;',
      '  border-radius: 50%;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  z-index: 30;',
      '  pointer-events: auto;',
      '  user-select: none;',
      '  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);',
      '}',
      '.alabaster-rec-open-btn svg {',
      '  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '.alabaster-rec-open-btn.is-open {',
      '  opacity: 0 !important;',
      '  pointer-events: none !important;',
      '}',
      '.alabaster-rec-drawer {',
      '  position: absolute;',
      '  left: 0;',
      '  right: 0;',
      '  bottom: 0;',
      '  width: 100%;',
      '  height: 76%;',
      '  max-height: 84%;',
      '  z-index: 44;',
      '  display: none;',
      '  flex-direction: column;',
      '  box-sizing: border-box;',
      '  background: transparent;',
      '  color: #f1f1f1;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  pointer-events: auto;',
      '  user-select: none;',
      '  overflow: hidden;',
      '  transform: translate3d(0, 100%, 0);',
      '  opacity: 0;',
      '  transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;',
      '}',
      '.alabaster-rec-drawer.is-dragging {',
      '  transition: none !important;',
      '}',
      '.alabaster-rec-drawer.is-visible {',
      '  transform: translate3d(0, 0, 0);',
      '  opacity: 1;',
      '}',
      '.alabaster-rec-top-bar {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 12px 0 10px 0;',
      '  flex-shrink: 0;',
      '  cursor: grab;',
      '}',
      '.alabaster-rec-top-bar:active {',
      '  cursor: grabbing;',
      '}',
      '.alabaster-rec-hide-btn {',
      '  width: 40px;',
      '  height: 40px;',
      '  border-radius: 50%;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.55);',
      '}',
      '.alabaster-rec-scroll {',
      '  width: 100%;',
      '  flex: 1 1 auto;',
      '  box-sizing: border-box;',
      '  padding: 6px 28px 28px 28px;',
      '  overflow-y: auto;',
      '  overflow-x: hidden;',
      '  overscroll-behavior: contain;',
      '  -webkit-overflow-scrolling: touch;',
      '}',
      '.alabaster-rec-scroll::-webkit-scrollbar {',
      '  width: 6px;',
      '}',
      '.alabaster-rec-scroll::-webkit-scrollbar-track {',
      '  background: transparent;',
      '}',
      '.alabaster-rec-scroll::-webkit-scrollbar-thumb {',
      '  background: rgba(255, 255, 255, 0.25);',
      '  border-radius: 999px;',
      '}',
      '.alabaster-rec-scroll::-webkit-scrollbar-thumb:hover {',
      '  background: rgba(255, 255, 255, 0.42);',
      '}',
      '.alabaster-rec-grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(3, minmax(0, 1fr));',
      '  gap: 18px;',
      '  width: 100%;',
      '  box-sizing: border-box;',
      '}',
      '.alabaster-rec-card {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 9px;',
      '  text-decoration: none;',
      '  color: #f1f1f1;',
      '  border-radius: 14px;',
      '  padding: 10px;',
      '  background: rgba(12, 12, 12, 0.78);',
      '  border: 1px solid rgba(255, 255, 255, 0.1);',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);',
      '  transition: background 0.18s ease, transform 0.18s ease, border-color 0.18s ease;',
      '  min-width: 0;',
      '}',
      '.alabaster-rec-card:hover {',
      '  background: rgba(26, 26, 26, 0.9);',
      '  border-color: rgba(255, 255, 255, 0.22);',
      '  transform: translateY(-2px);',
      '}',
      '.alabaster-rec-thumb-wrap {',
      '  position: relative;',
      '  width: 100%;',
      '  aspect-ratio: 16 / 9;',
      '  border-radius: 9.5px;',
      '  overflow: hidden;',
      '  background: rgba(255, 255, 255, 0.06);',
      '  flex-shrink: 0;',
      '}',
      '.alabaster-rec-thumb {',
      '  width: 100%;',
      '  height: 100%;',
      '  object-fit: cover;',
      '  display: block;',
      '}',
      '.alabaster-rec-duration {',
      '  position: absolute;',
      '  right: 8px;',
      '  bottom: 8px;',
      '  padding: 2px 6px;',
      '  border-radius: 5px;',
      '  background: rgba(0, 0, 0, 0.82);',
      '  color: #ffffff;',
      '  font-size: 11px;',
      '  font-weight: 600;',
      '  line-height: 1.2;',
      '  letter-spacing: 0.2px;',
      '}',
      '.alabaster-rec-meta {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '  min-width: 0;',
      '}',
      '.alabaster-rec-title {',
      '  font-size: 13.5px;',
      '  font-weight: 850;',
      '  font-stretch: ultra-expanded;',
      '  line-height: 1.32;',
      '  color: #ffffff;',
      '  display: -webkit-box;',
      '  -webkit-line-clamp: 2;',
      '  -webkit-box-orient: vertical;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  word-break: break-word;',
      '}',
      '.alabaster-rec-author {',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  color: #d0d0d0;',
      '  line-height: 1.25;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.alabaster-rec-card .video-views {',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  color: #aaaaaa;',
      '  line-height: 1.25;',
      '  display: flex;',
      '  align-items: center;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.alabaster-rec-play-unicode {',
      '  display: inline-block;',
      '  font-size: 10px;',
      '  margin-right: 4px;',
      '  color: #cccccc;',
      '  transform: translateY(-0.5px);',
      '}',
      '.video-js .alabaster-hold-2x-pill, .alabaster-hold-2x-pill {',
      '  position: absolute !important;',
      '  top: 22px !important;',
      '  left: 50% !important;',
      '  transform: translateX(-50%) translateY(-6px) scale(0.95) !important;',
      '  z-index: 44 !important;',
      '  display: inline-flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 7px !important;',
      '  padding: 6px 15px !important;',
      '  border-radius: 999px !important;',
      '  background: rgba(20, 22, 26, 0.78) !important;',
      '  color: #ffffff !important;',
      '  font-family: "poketube flex", "PokeTube Flex", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;',
      '  font-size: 13.5px !important;',
      '  font-weight: 700 !important;',
      '  line-height: 1 !important;',
      '  letter-spacing: 0.2px !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  opacity: 0 !important;',
      '  visibility: hidden !important;',
      '  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35) !important;',
      '  transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.16s ease !important;',
      '}',
      '.video-js .alabaster-hold-2x-pill.is-visible, .alabaster-hold-2x-pill.is-visible {',
      '  opacity: 1 !important;',
      '  visibility: visible !important;',
      '  transform: translateX(-50%) translateY(0) scale(1) !important;',
      '}',
      '@keyframes alabaster2xPulse {',
      '  0%, 100% { transform: translateX(0); opacity: 0.85; }',
      '  50% { transform: translateX(2.5px); opacity: 1; }',
      '}',
      '.alabaster-hold-2x-pill.is-visible svg {',
      '  animation: alabaster2xPulse 0.9s infinite ease-in-out !important;',
      '}',
      '.video-js .alabaster-stats-for-nerds, .alabaster-stats-for-nerds {',
      '  position: absolute !important;',
      '  top: 10px !important;',
      '  left: 10px !important;',
      '  z-index: 47 !important;',
      '  width: auto !important;',
      '  min-width: 440px !important;',
      '  max-width: min(680px, calc(100% - 20px)) !important;',
      '  overflow: hidden !important;',
      '  display: none !important;',
      '  padding: 6px 28px 6px 10px !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 4px !important;',
      '  background: rgba(28, 28, 28, 0.8) !important;',
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '  color: #ffffff !important;',
      '  font-family: Roboto, Arial, Helvetica, sans-serif !important;',
      '  font-size: 10.5px !important;',
      '  line-height: 13px !important;',
      '  text-shadow: 0 0 2px rgba(0, 0, 0, 0.5) !important;',
      '  pointer-events: auto !important;',
      '  user-select: text !important;',
      '}',
      '.video-js .alabaster-stats-for-nerds.is-visible, .alabaster-stats-for-nerds.is-visible {',
      '  display: block !important;',
      '}',
      '.alabaster-stats-header {',
      '  display: contents !important;',
      '}',
      '.alabaster-stats-title {',
      '  display: none !important;',
      '}',
      '.video-js .alabaster-stats-close, .alabaster-stats-close {',
      '  position: absolute !important;',
      '  top: 5px !important;',
      '  right: 6px !important;',
      '  width: auto !important;',
      '  height: auto !important;',
      '  min-width: 0 !important;',
      '  border-radius: 0 !important;',
      '  border: none !important;',
      '  background: transparent !important;',
      '  color: #ffffff !important;',
      '  display: inline-block !important;',
      '  cursor: pointer !important;',
      '  padding: 1px 2px !important;',
      '  margin: 0 !important;',
      '  box-shadow: none !important;',
      '  font-family: Roboto, Arial, sans-serif !important;',
      '  font-size: 10.5px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1 !important;',
      '  opacity: 0.85 !important;',
      '}',
      '.video-js .alabaster-stats-close:hover, .alabaster-stats-close:hover {',
      '  background: transparent !important;',
      '  color: #ffffff !important;',
      '  opacity: 1 !important;',
      '}',
      '.alabaster-stats-body {',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  gap: 0px !important;',
      '  width: 100% !important;',
      '}',
      '.alabaster-stats-row {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '  min-height: 13px !important;',
      '  line-height: 13px !important;',
      '  white-space: nowrap !important;',
      '}',
      '.alabaster-stats-key {',
      '  flex: 0 0 138px !important;',
      '  text-align: right !important;',
      '  padding: 0 8px 0 0 !important;',
      '  color: #ffffff !important;',
      '  font-weight: 500 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.alabaster-stats-val {',
      '  flex: 1 1 auto !important;',
      '  min-width: 0 !important;',
      '  text-align: left !important;',
      '  padding: 0 !important;',
      '  color: rgba(255, 255, 255, 0.88) !important;',
      '  font-weight: 400 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 8px !important;',
      '}',
      '.alabaster-stats-bar {',
      '  display: inline-block !important;',
      '  width: 100px !important;',
      '  height: 9px !important;',
      '  background: rgba(0, 0, 0, 0.55) !important;',
      '  position: relative !important;',
      '  overflow: hidden !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.alabaster-stats-bar-fill {',
      '  display: block !important;',
      '  height: 100% !important;',
      '}'
    ].join('\n');
    document.head.appendChild(styleEl);
  }

  function hasValidCommentsOnPage() {
    var commentsEl = document.querySelector('.comments');
    if (!commentsEl) return false;
    if (commentsEl.querySelector('.single-comment, .comment-list, p.comment')) return true;
    var rawText = (commentsEl.textContent || '').trim().toLowerCase();
    if (!rawText || rawText.indexOf('comments not found') !== -1) return false;
    return true;
  }

  function SetAlabasterUI(player, onRetryCallback) {
    var info = metadataParser.read();
    injectAlabasterFsDescriptionStyles();
    disableVjsErrorOverlay(player);

    var setUpAlabasterSpinner = function() {
      var pEl = player && player.el && player.el();
      if (!pEl) return;
      var spinnerEl = pEl.querySelector('.vjs-loading-spinner');
      if (!spinnerEl) {
        spinnerEl = document.createElement('div');
        spinnerEl.className = 'vjs-loading-spinner';
        spinnerEl.setAttribute('dir', 'ltr');
        pEl.appendChild(spinnerEl);
      } else {
        spinnerEl.setAttribute('dir', 'ltr');
      }
      if (!spinnerEl.querySelector('.alabaster-spinner-container')) {
        var spinnerContainer = document.createElement('div');
        spinnerContainer.className = 'alabaster-spinner-container';
        spinnerContainer.innerHTML = [
          '<div class="alabaster-spinner-rotator">',
          '  <div class="alabaster-spinner-left"><div class="alabaster-spinner-circle"></div></div>',
          '  <div class="alabaster-spinner-right"><div class="alabaster-spinner-circle"></div></div>',
          '</div>'
        ].join('');
        spinnerEl.appendChild(spinnerContainer);
      }
    };

    setUpAlabasterSpinner();

    if (info.artworkUrl && typeof player.poster === 'function' && !player.poster()) {
      player.poster(info.artworkUrl);
    }

    player.ready(function() {
      disableVjsErrorOverlay(player);
      setUpAlabasterSpinner();
      var existingTitleBar = player.getChild('TitleBar');
      if (!existingTitleBar && player.addChild) {
        existingTitleBar = player.addChild('TitleBar', {
          title: info.title,
          description: info.description
        });
      }
      if (existingTitleBar && typeof existingTitleBar.update === 'function') {
        existingTitleBar.update({ title: info.title, description: info.description });
      }

      var rootEl = player.el && player.el();
      if (rootEl && !rootEl.querySelector('.vjs-title-bar')) {
        var fallbackBar = document.createElement('div');
        fallbackBar.className = 'vjs-title-bar';
        var tEl = document.createElement('div');
        tEl.className = 'vjs-title-bar-title';
        tEl.textContent = info.title;
        var dEl = document.createElement('div');
        dEl.className = 'vjs-title-bar-description';
        dEl.textContent = info.description;
        if (!info.description) dEl.classList.add('vjs-hidden');
        fallbackBar.appendChild(tEl);
        fallbackBar.appendChild(dEl);
        rootEl.appendChild(fallbackBar);
      }

      if (rootEl && !rootEl.querySelector('.alabaster-autoplay-overlay')) {
        var autoplayOverlay = document.createElement('div');
        autoplayOverlay.className = 'alabaster-autoplay-overlay';

        var autoplayPosterImg = document.createElement('img');
        autoplayPosterImg.className = 'alabaster-autoplay-poster';
        autoplayPosterImg.alt = '';

        var autoplayScrim = document.createElement('div');
        autoplayScrim.className = 'alabaster-autoplay-scrim';

        var autoplayPlayBtn = document.createElement('button');
        autoplayPlayBtn.type = 'button';
        autoplayPlayBtn.className = 'alabaster-autoplay-play-btn';
        autoplayPlayBtn.setAttribute('aria-label', 'Play');
        autoplayPlayBtn.innerHTML = '<svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" style="margin-left:3px;pointer-events:none;"><polygon points="6,4 20,12 6,20"></polygon></svg>';

        autoplayOverlay.appendChild(autoplayPosterImg);
        autoplayOverlay.appendChild(autoplayScrim);
        autoplayOverlay.appendChild(autoplayPlayBtn);
        rootEl.appendChild(autoplayOverlay);

        var resolvePosterCandidates = function() {
          var freshMeta = metadataParser.read();
          var p1 = (typeof player.poster === 'function' && player.poster()) || '';
          var vEl = (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video');
          var p2 = (vEl && (vEl.getAttribute('poster') || vEl.poster)) || '';
          var p3 = freshMeta.artworkUrl || info.artworkUrl || '';
          var raw = String(p1 || p2 || p3 || '').trim();
          if (!raw) return { primary: '', fallback: '' };
          var fallback = raw;
          if (/(\/|%2F)(maxresdefault|maxres)\.jpg/i.test(raw)) {
            fallback = raw.replace(/(\/|%2F)(maxresdefault|maxres)\.jpg/i, '$1hqdefault.jpg');
          }
          return { primary: raw, fallback: fallback };
        };

        window.Alabaster._showPlayOverlay = function() {
          window.Alabaster._playOverlayPending = true;
          var candidates = resolvePosterCandidates();
          var triedFallback = false;
          autoplayPosterImg.onerror = function() {
            if (!triedFallback && candidates.fallback && autoplayPosterImg.src !== candidates.fallback) {
              triedFallback = true;
              autoplayPosterImg.src = candidates.fallback;
            } else {
              autoplayPosterImg.style.setProperty('display', 'none', 'important');
            }
          };
          autoplayPosterImg.onload = function() {
            if (!triedFallback && autoplayPosterImg.naturalWidth === 120 && autoplayPosterImg.naturalHeight === 90 && candidates.fallback && autoplayPosterImg.src !== candidates.fallback) {
              triedFallback = true;
              autoplayPosterImg.src = candidates.fallback;
            } else {
              autoplayPosterImg.style.setProperty('display', 'block', 'important');
            }
          };
          if (candidates.primary) {
            autoplayPosterImg.style.setProperty('display', 'block', 'important');
            autoplayPosterImg.src = candidates.primary;
          } else {
            autoplayPosterImg.style.setProperty('display', 'none', 'important');
          }
          autoplayOverlay.classList.add('is-visible');
          rootEl.classList.add('alabaster-play-overlay-active');
        };

        window.Alabaster._hidePlayOverlay = function() {
          window.Alabaster._playOverlayPending = false;
          autoplayOverlay.classList.remove('is-visible');
          rootEl.classList.remove('alabaster-play-overlay-active');
          autoplayPosterImg.removeAttribute('src');
        };

        ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
          autoplayOverlay.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        autoplayOverlay.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          unlockManualStart();
          hidePlayOverlay();
          if (typeof window.Alabaster._onPlayOverlayClick === 'function') {
            window.Alabaster._onPlayOverlayClick();
          } else {
            var vEl = (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video');
            if (vEl) compat.safePlay(function() { return vEl.play(); });
          }
        }, false);

        if (window.Alabaster._playOverlayPending) {
          window.Alabaster._showPlayOverlay();
        }
      }

      var getNativeFsElement = function() {
        return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
      };

      var checkIsPlayerFullscreen = function() {
        if (!rootEl) return false;
        return Boolean(
          getNativeFsElement() ||
          (typeof player.isFullscreen === 'function' && player.isFullscreen()) ||
          rootEl.classList.contains('vjs-fullscreen')
        );
      };

      var fsBorderRadiusTargets = [];
      var syncFullscreenBorderRadius = function(isFs) {
        if (!rootEl) return;
        if (isFs) {
          var targets = [rootEl];
          var fsNativeEl = getNativeFsElement();
          if (fsNativeEl && (fsNativeEl === rootEl || fsNativeEl.contains(rootEl) || rootEl.contains(fsNativeEl)) && targets.indexOf(fsNativeEl) === -1) {
            targets.push(fsNativeEl);
          }
          var innerMedia = rootEl.querySelectorAll('video, .vjs-tech, .vjs-poster, .vjs-poster img');
          for (var i = 0; i < innerMedia.length; i++) {
            if (targets.indexOf(innerMedia[i]) === -1) {
              targets.push(innerMedia[i]);
            }
          }
          for (var j = 0; j < targets.length; j++) {
            var el = targets[j];
            if (!el || !el.style) continue;
            var alreadyTracked = false;
            for (var k = 0; k < fsBorderRadiusTargets.length; k++) {
              if (fsBorderRadiusTargets[k].el === el) {
                alreadyTracked = true;
                break;
              }
            }
            if (!alreadyTracked) {
              fsBorderRadiusTargets.push({
                el: el,
                val: el.style.getPropertyValue('border-radius'),
                prio: el.style.getPropertyPriority('border-radius')
              });
            }
            el.style.setProperty('border-radius', '0px', 'important');
          }
        } else if (fsBorderRadiusTargets.length > 0) {
          for (var r = 0; r < fsBorderRadiusTargets.length; r++) {
            var rec = fsBorderRadiusTargets[r];
            if (!rec.el || !rec.el.style) continue;
            if (rec.val) {
              rec.el.style.setProperty('border-radius', rec.val, rec.prio || '');
            } else {
              rec.el.style.removeProperty('border-radius');
            }
          }
          fsBorderRadiusTargets.length = 0;
        }
      };

      var fsDescToggle = null;
      var fsDescDrawer = null;
      var fsDescBody = null;
      var isFsDescOpen = false;
      var setDrawerState = null;

      var fsCommentsBtn = null;
      var fsCommentsDrawer = null;
      var fsCommentsBody = null;
      var isFsCommentsOpen = false;
      var setCommentsDrawerState = null;

      var fsTranscriptDrawer = null;
      var fsTranscriptBody = null;
      var isFsTranscriptOpen = false;
      var setTranscriptDrawerState = null;
      var syncTranscriptMenuVisibility = null;
      var updateActiveTranscriptCue = null;
      var closeLyricShareModal = null;
      var updateLyricCardStageBounds = null;

      var fsAutoplayBtn = null;
      var syncAutoplayNextBtnUI = null;

      var repeatBarBadge = null;
      var syncRepeatIndicatorsUI = null;

      var fsTheaterBtn = null;
      var lastTheaterMode = null;
      var syncTheaterBtnUI = null;
      var applyTheaterMode = null;
      var toggleTheaterMode = null;
      var checkTheaterMode = null;

      var fsSettingsBtn = null;
      var fsSettingsPopup = null;
      var isFsSettingsOpen = false;
      var setSettingsPopupState = null;
      var syncYoutubeCaptionsUI = null;
      var toggleCaptionsByUser = null;

      var recDrawer = null;
      var recScroll = null;
      var recGrid = null;
      var recOpenBtn = null;
      var recHideBtn = null;
      var recStage = 0;
      var applyRecStage = null;
      var positionRecOpenBtn = null;
      var recBarResizeObserver = null;

      var endscreenOverlay = null;
      var endscreenGrid = null;
      var upnextWrap = null;
      var isEndscreenVisible = false;
      var showEndscreen = null;
      var hideEndscreen = null;
      var clearUpNextTimer = null;

      var gifMakerBackdrop = null;
      var closeGifMaker = null;
      var openGifMaker = null;

      var statsOverlayEl = null;
      var statsBodyEl = null;
      var statsTitleSpan = null;
      var isStatsOpen = false;
      var statsIntervalId = 0;

      var getTitleElements = function() {
        if (!rootEl) return [];
        return rootEl.querySelectorAll('.vjs-title-bar-title, [class*="vjs-title-bar-title"]');
      };

      var isTargetInsideTitle = function(target) {
        if (!target || !rootEl) return false;
        var titles = getTitleElements();
        for (var i = 0; i < titles.length; i++) {
          if (titles[i] === target || titles[i].contains(target)) {
            return true;
          }
        }
        return false;
      };

      var syncDescToggleWithUserActivity = function() {
        if (!fsDescToggle || !rootEl) return;
        var inactive = Boolean(
          (typeof player.userActive === 'function' && !player.userActive()) ||
          rootEl.classList.contains('vjs-user-inactive')
        );
        var playing = Boolean(
          !player.paused() ||
          rootEl.classList.contains('vjs-playing')
        );
        if (inactive && playing && !isFsDescOpen) {
          fsDescToggle.classList.add('is-controls-hidden');
        } else {
          fsDescToggle.classList.remove('is-controls-hidden');
        }
      };

      var updateTitleBarDescVisibility = function(isFs) {
        if (!rootEl) return;
        var descNodes = rootEl.querySelectorAll('.vjs-title-bar-description, [class*="vjs-title-bar-description"]');
        for (var i = 0; i < descNodes.length; i++) {
          var dNode = descNodes[i];
          if (!isFs || isEndscreenVisible || !info.description || isFsDescOpen || isFsCommentsOpen || isFsTranscriptOpen) {
            dNode.style.setProperty('display', 'none', 'important');
            dNode.style.setProperty('visibility', 'hidden', 'important');
            dNode.style.setProperty('opacity', '0', 'important');
          } else {
            dNode.style.removeProperty('display');
            dNode.style.removeProperty('visibility');
            dNode.style.removeProperty('opacity');
          }
        }
      };

      var bindTitleClickHandlers = function() {
        var titles = getTitleElements();
        for (var i = 0; i < titles.length; i++) {
          var tNode = titles[i];
          if (tNode._alabasterTitleBound) continue;
          tNode._alabasterTitleBound = true;

          ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            tNode.addEventListener(evName, function(evt) {
              if (!checkIsPlayerFullscreen() || isStorageFlagEnabled('legacy_desc_btn')) return;
              if (!document.querySelector('.descriptionHtml')) return;
              evt.stopPropagation();
            }, false);
          });

          tNode.addEventListener('click', function(evt) {
            if (!checkIsPlayerFullscreen() || isStorageFlagEnabled('legacy_desc_btn')) return;
            if (!document.querySelector('.descriptionHtml')) return;
            evt.preventDefault();
            evt.stopPropagation();
            if (typeof setDrawerState === 'function') {
              setDrawerState(!isFsDescOpen);
            }
          }, false);
        }
      };

      var handleJumpTimeLinkClick = function(evt) {
        var target = evt.target;
        var link = target && target.closest ? target.closest('a[data-jump-time], a[data-onclick="jump_to_time"]') : null;
        if (!link) return;
        var rawJump = link.getAttribute('data-jump-time');
        var jumpSec = (rawJump !== null && rawJump !== '') ? parseFloat(rawJump) : compat.parseClockText(link.textContent || '');
        if (isNaN(jumpSec) || !isFinite(jumpSec) || jumpSec < 0) return;
        evt.preventDefault();
        evt.stopPropagation();
        var vNode = (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video');
        if (typeof player.currentTime === 'function') {
          player.currentTime(jumpSec);
        } else if (vNode) {
          vNode.currentTime = jumpSec;
        }
      };

      if (rootEl && !rootEl.querySelector('.alabaster-fs-desc-toggle')) {
        fsDescToggle = document.createElement('button');
        fsDescToggle.type = 'button';
        fsDescToggle.className = 'alabaster-fs-desc-toggle';
        fsDescToggle.setAttribute('aria-expanded', 'false');
        fsDescToggle.style.cssText = 'background:rgba(15, 15, 15, 0.78);border:1px solid rgba(255, 255, 255, 0.14);color:#f1f1f1;font-size:13px;font-weight:600;line-height:1.2;padding:8px 16px;border-radius:999px;cursor:pointer;transition:background 0.2s ease, border-color 0.2s ease, transform 0.15s ease, opacity 0.25s ease, visibility 0.25s ease;';
        fsDescToggle.addEventListener('mouseenter', function() {
          fsDescToggle.style.background = 'rgba(38, 38, 38, 0.9)';
          fsDescToggle.style.borderColor = 'rgba(255, 255, 255, 0.25)';
        });
        fsDescToggle.addEventListener('mouseleave', function() {
          fsDescToggle.style.background = 'rgba(15, 15, 15, 0.78)';
          fsDescToggle.style.borderColor = 'rgba(255, 255, 255, 0.14)';
        });
        fsDescToggle.innerHTML = [
          '<span>Description</span>',
          '<span class="alabaster-fs-desc-chevron">',
          '  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">',
          '    <polyline points="6 9 12 15 18 9"></polyline>',
          '  </svg>',
          '</span>'
        ].join('');

        fsDescDrawer = document.createElement('aside');
        fsDescDrawer.className = 'alabaster-fs-desc-drawer';

        var fsDescHeader = document.createElement('div');
        fsDescHeader.className = 'alabaster-fs-desc-header';

        var fsDescHeaderInfo = document.createElement('div');
        fsDescHeaderInfo.className = 'alabaster-fs-desc-header-info';

        var fsDescHeading = document.createElement('h3');
        fsDescHeading.className = 'alabaster-fs-desc-heading';
        fsDescHeading.textContent = info.title || 'Description';

        var fsDescChannelRow = document.createElement('div');
        fsDescChannelRow.className = 'alabaster-fs-desc-channel-row';
        fsDescChannelRow.style.display = 'none';

        var fsDescAvatar = document.createElement('img');
        fsDescAvatar.className = 'alabaster-fs-desc-channel-avatar';
        fsDescAvatar.alt = '';
        if (typeof window.avatarurl === 'string' && window.avatarurl.trim()) {
          fsDescAvatar.src = window.avatarurl.trim();
        }
        fsDescAvatar.style.display = 'none';

        var fsDescChannelName = document.createElement('span');
        fsDescChannelName.className = 'alabaster-fs-desc-channel-name';

        var fsDescVerifyBadge = document.createElement('span');
        fsDescVerifyBadge.className = 'alabaster-fs-desc-verify-badge';
        fsDescVerifyBadge.setAttribute('aria-label', 'Verified');
        fsDescVerifyBadge.setAttribute('title', 'Verified');

        fsDescChannelRow.appendChild(fsDescAvatar);
        fsDescChannelRow.appendChild(fsDescChannelName);
        fsDescChannelRow.appendChild(fsDescVerifyBadge);

        fsDescHeaderInfo.appendChild(fsDescHeading);
        fsDescHeaderInfo.appendChild(fsDescChannelRow);

        var fsDescClose = document.createElement('button');
        fsDescClose.type = 'button';
        fsDescClose.className = 'alabaster-fs-desc-close';
        fsDescClose.setAttribute('aria-label', 'Close description');
        fsDescClose.style.cssText = 'background:transparent;border:none;color:#aaaaaa;padding:0;border-radius:50%;cursor:pointer;transition:background 0.15s ease, color 0.15s ease;';
        fsDescClose.addEventListener('mouseenter', function() {
          fsDescClose.style.background = 'rgba(255, 255, 255, 0.12)';
          fsDescClose.style.color = '#ffffff';
        });
        fsDescClose.addEventListener('mouseleave', function() {
          fsDescClose.style.background = 'transparent';
          fsDescClose.style.color = '#aaaaaa';
        });
        fsDescClose.innerHTML = [
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '  <line x1="18" y1="6" x2="6" y2="18"></line>',
          '  <line x1="6" y1="6" x2="18" y2="18"></line>',
          '</svg>'
        ].join('');

        fsDescHeader.appendChild(fsDescHeaderInfo);
        fsDescHeader.appendChild(fsDescClose);

        fsDescBody = document.createElement('div');
        fsDescBody.className = 'alabaster-fs-desc-body';

        fsDescDrawer.appendChild(fsDescHeader);
        fsDescDrawer.appendChild(fsDescBody);

        var populateDescriptionVerbatim = function() {
          var freshMeta = metadataParser.read();
          fsDescHeading.textContent = freshMeta.title || info.title || 'Description';

          var chName = (typeof window.authorchannelname === 'string' && window.authorchannelname.trim()) ? window.authorchannelname.trim() : freshMeta.author;
          var avUrl = (typeof window.avatarurl === 'string' && window.avatarurl.trim()) ? window.avatarurl.trim() : freshMeta.avatarUrl;
          var hideVerifyBadge = isStorageFlagEnabled('hide_verify_badge_fs_desc');
          var isVerifiedChannel = !hideVerifyBadge && Boolean(document.getElementById('channel-pill-verify-badge'));

          if (avUrl) {
            fsDescAvatar.src = avUrl;
            fsDescAvatar.style.display = 'block';
          } else {
            fsDescAvatar.style.display = 'none';
          }

          if (chName) {
            fsDescChannelName.textContent = chName;
            fsDescChannelName.style.display = 'block';
          } else {
            fsDescChannelName.textContent = '';
            fsDescChannelName.style.display = 'none';
          }

          if (isVerifiedChannel && chName) {
            fsDescVerifyBadge.style.display = 'inline-flex';
          } else {
            fsDescVerifyBadge.style.display = 'none';
          }

          if (avUrl || chName) {
            fsDescChannelRow.style.display = 'flex';
          } else {
            fsDescChannelRow.style.display = 'none';
          }

          var sourceNode = document.querySelector('.descriptionHtml');
          if (!sourceNode) return false;

          var tempContainer = document.createElement('div');
          tempContainer.innerHTML = sourceNode.innerHTML;

          var dyxLinks = tempContainer.querySelectorAll('a.dyx-fallback, a[href*="dyx="]');
          for (var i = 0; i < dyxLinks.length; i++) {
            var link = dyxLinks[i];
            var next = link.nextSibling;
            while (next) {
              if (next.nodeType === 3 && !next.textContent.trim()) {
                var toRemoveText = next;
                next = next.nextSibling;
                if (toRemoveText.parentNode) toRemoveText.parentNode.removeChild(toRemoveText);
              } else if (next.nodeType === 1 && next.tagName.toLowerCase() === 'br') {
                var toRemoveBr = next;
                next = next.nextSibling;
                if (toRemoveBr.parentNode) toRemoveBr.parentNode.removeChild(toRemoveBr);
              } else {
                break;
              }
            }
            if (link.parentNode) link.parentNode.removeChild(link);
          }

          var allLinks = tempContainer.querySelectorAll('a');
          for (var j = 0; j < allLinks.length; j++) {
            var aEl = allLinks[j];
            if (aEl.textContent && aEl.textContent.toLowerCase().indexOf('open dyslexic mode') !== -1) {
              var nxt = aEl.nextSibling;
              while (nxt) {
                if (nxt.nodeType === 3 && !nxt.textContent.trim()) {
                  var rmTxt = nxt;
                  nxt = nxt.nextSibling;
                  if (rmTxt.parentNode) rmTxt.parentNode.removeChild(rmTxt);
                } else if (nxt.nodeType === 1 && nxt.tagName.toLowerCase() === 'br') {
                  var rmBr = nxt;
                  nxt = nxt.nextSibling;
                  if (rmBr.parentNode) rmBr.parentNode.removeChild(rmBr);
                } else {
                  break;
                }
              }
              if (aEl.parentNode) aEl.parentNode.removeChild(aEl);
            }
          }

          while (tempContainer.firstChild) {
            var fc = tempContainer.firstChild;
            if (fc.nodeType === 3 && !fc.textContent.trim()) {
              tempContainer.removeChild(fc);
            } else if (fc.nodeType === 1 && fc.tagName.toLowerCase() === 'br') {
              tempContainer.removeChild(fc);
            } else {
              break;
            }
          }

          fsDescBody.innerHTML = '';

          var showDislikes = isStorageFlagEnabled('show_dislikes_fs_desc');
          var pubDateFormatted = formatShortPublishDate(window.formattedPublishDate);
          var thirdVal = showDislikes ? freshMeta.dislikes : pubDateFormatted.top;
          var thirdLabel = showDislikes ? 'Dislikes' : pubDateFormatted.bottom;

          if (freshMeta.views || freshMeta.likes || thirdVal) {
            var statsBar = document.createElement('div');
            statsBar.className = 'alabaster-fs-desc-stats';

            var addStatCol = function(val, label) {
              if (!val) return;
              var item = document.createElement('div');
              item.className = 'alabaster-fs-desc-stat-item';
              var vEl = document.createElement('div');
              vEl.className = 'alabaster-fs-desc-stat-val';
              vEl.textContent = val;
              var lEl = document.createElement('div');
              lEl.className = 'alabaster-fs-desc-stat-lbl';
              lEl.textContent = label;
              item.appendChild(vEl);
              item.appendChild(lEl);
              statsBar.appendChild(item);
            };

            addStatCol(freshMeta.views, 'Views');
            addStatCol(freshMeta.likes, 'Likes');
            addStatCol(thirdVal, thirdLabel);

            fsDescBody.appendChild(statsBar);
          }

          var contentWrapper = document.createElement('div');
          contentWrapper.innerHTML = tempContainer.innerHTML;
          fsDescBody.appendChild(contentWrapper);

          return true;
        };

        setDrawerState = function(open) {
          isFsDescOpen = Boolean(open);
          if (isFsDescOpen && isFsCommentsOpen && typeof setCommentsDrawerState === 'function') {
            setCommentsDrawerState(false);
          }
          if (isFsDescOpen && isFsTranscriptOpen && typeof setTranscriptDrawerState === 'function') {
            setTranscriptDrawerState(false);
          }
          if (isFsDescOpen && isFsSettingsOpen && typeof setSettingsPopupState === 'function') {
            setSettingsPopupState(false);
          }
          var isFsNow = checkIsPlayerFullscreen();
          updateTitleBarDescVisibility(isFsNow);

          if (!fsDescDrawer) return;
          if (isFsDescOpen) {
            populateDescriptionVerbatim();
            if (fsDescToggle) {
              fsDescToggle.classList.add('is-expanded');
              fsDescToggle.classList.remove('is-controls-hidden');
              fsDescToggle.setAttribute('aria-expanded', 'true');
            }
            fsDescDrawer.style.display = 'flex';
            fsDescDrawer.scrollTop = 0;
            compat.raf(function() {
              fsDescDrawer.classList.add('is-visible');
            });
          } else {
            if (fsDescToggle) {
              fsDescToggle.classList.remove('is-expanded');
              fsDescToggle.setAttribute('aria-expanded', 'false');
            }
            syncDescToggleWithUserActivity();
            fsDescDrawer.classList.remove('is-visible');
            setTimeout(function() {
              if (!isFsDescOpen && fsDescDrawer) {
                fsDescDrawer.style.display = 'none';
                if (fsDescBody) fsDescBody.innerHTML = '';
              }
            }, 240);
          }
        };

        var stopEventBubble = function(evt) {
          evt.stopPropagation();
        };

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          fsDescDrawer.addEventListener(evName, stopEventBubble, false);
        });

        fsDescDrawer.addEventListener('click', handleJumpTimeLinkClick, false);

        ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
          fsDescToggle.addEventListener(evName, stopEventBubble, false);
        });

        fsDescToggle.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setDrawerState(!isFsDescOpen);
        });

        fsDescClose.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setDrawerState(false);
        });

        rootEl.appendChild(fsDescToggle);
        rootEl.appendChild(fsDescDrawer);

        bindTitleClickHandlers();

        player.on('useractive', syncDescToggleWithUserActivity);
        player.on('userinactive', syncDescToggleWithUserActivity);
        player.on('play', syncDescToggleWithUserActivity);
        player.on('playing', syncDescToggleWithUserActivity);
        player.on('pause', syncDescToggleWithUserActivity);
      }

      var positionCustomButtons = function() {
        var barElNode = player.controlBar && player.controlBar.el && player.controlBar.el();
        if (!barElNode) return;
        var pipEl = barElNode.querySelector('.vjs-picture-in-picture-control');
        var fsEl = barElNode.querySelector('.vjs-fullscreen-control');
        var fsOrderVal = '';
        if (fsEl && window.getComputedStyle) {
          var compFsOrder = window.getComputedStyle(fsEl).order;
          if (compFsOrder && compFsOrder !== '0' && compFsOrder !== 'auto') {
            fsOrderVal = compFsOrder;
          }
        }
        if (fsTheaterBtn) {
          if (fsEl && fsEl.parentNode === barElNode) {
            if (fsTheaterBtn.nextSibling !== fsEl) {
              barElNode.insertBefore(fsTheaterBtn, fsEl);
            }
            if (fsOrderVal) fsTheaterBtn.style.order = fsOrderVal;
          } else if (fsTheaterBtn.parentNode !== barElNode) {
            barElNode.appendChild(fsTheaterBtn);
          }
        }
        var anchorEl = (pipEl && pipEl.parentNode === barElNode)
          ? pipEl
          : ((fsTheaterBtn && fsTheaterBtn.parentNode === barElNode) ? fsTheaterBtn : ((fsEl && fsEl.parentNode === barElNode) ? fsEl : null));
        var orderVal = '';
        if (anchorEl && window.getComputedStyle) {
          var computedOrder = window.getComputedStyle(anchorEl).order;
          if (computedOrder && computedOrder !== '0' && computedOrder !== 'auto') {
            orderVal = computedOrder;
          }
        }
        if (fsSettingsBtn) {
          if (anchorEl && anchorEl.parentNode) {
            if (fsSettingsBtn.nextSibling !== anchorEl) {
              anchorEl.parentNode.insertBefore(fsSettingsBtn, anchorEl);
            }
            if (orderVal) fsSettingsBtn.style.order = orderVal;
          } else if (fsSettingsBtn.parentNode !== barElNode) {
            barElNode.appendChild(fsSettingsBtn);
          }
        }
        var commentsAnchor = (fsSettingsBtn && fsSettingsBtn.parentNode === barElNode) ? fsSettingsBtn : anchorEl;
        if (fsCommentsBtn) {
          if (commentsAnchor && commentsAnchor.parentNode) {
            if (fsCommentsBtn.nextSibling !== commentsAnchor) {
              commentsAnchor.parentNode.insertBefore(fsCommentsBtn, commentsAnchor);
            }
            if (orderVal) fsCommentsBtn.style.order = orderVal;
          } else if (fsCommentsBtn.parentNode !== barElNode) {
            barElNode.appendChild(fsCommentsBtn);
          }
        }
        if (fsAutoplayBtn) {
          var ccBtnEl = barElNode.querySelector('.vjs-subs-caps-button:not(.vjs-hidden), .vjs-captions-button:not(.vjs-hidden), .vjs-subtitles-button:not(.vjs-hidden)');
          var hasCaptionsAvail = false;
          if (ccBtnEl) {
            var ttList = typeof player.textTracks === 'function' ? player.textTracks() : null;
            if (ttList && ttList.length > 0) {
              for (var ti = 0; ti < ttList.length; ti++) {
                if (ttList[ti] && (ttList[ti].kind === 'captions' || ttList[ti].kind === 'subtitles')) {
                  hasCaptionsAvail = true;
                  break;
                }
              }
            }
          }
          var fallbackLeftAnchor = (fsCommentsBtn && fsCommentsBtn.parentNode === barElNode)
            ? fsCommentsBtn
            : ((fsSettingsBtn && fsSettingsBtn.parentNode === barElNode) ? fsSettingsBtn : anchorEl);
          var autoAnchor = (hasCaptionsAvail && ccBtnEl && ccBtnEl.parentNode === barElNode)
            ? ccBtnEl
            : fallbackLeftAnchor;
          if (autoAnchor && autoAnchor.parentNode) {
            if (fsAutoplayBtn.nextSibling !== autoAnchor) {
              autoAnchor.parentNode.insertBefore(fsAutoplayBtn, autoAnchor);
            }
            var autoOrder = '';
            if (window.getComputedStyle) {
              var compAutoOrder = window.getComputedStyle(autoAnchor).order;
              if (compAutoOrder && compAutoOrder !== '0' && compAutoOrder !== 'auto') {
                autoOrder = compAutoOrder;
              }
            }
            if (autoOrder) fsAutoplayBtn.style.order = autoOrder;
            else if (orderVal) fsAutoplayBtn.style.order = orderVal;
            else fsAutoplayBtn.style.removeProperty('order');
          } else if (fsAutoplayBtn.parentNode !== barElNode) {
            barElNode.appendChild(fsAutoplayBtn);
          }
        }
        if (repeatBarBadge) {
          var repeatAnchor = (fsAutoplayBtn && fsAutoplayBtn.parentNode === barElNode)
            ? fsAutoplayBtn
            : ((fsCommentsBtn && fsCommentsBtn.parentNode === barElNode)
              ? fsCommentsBtn
              : ((fsSettingsBtn && fsSettingsBtn.parentNode === barElNode) ? fsSettingsBtn : anchorEl));
          if (repeatAnchor && repeatAnchor.parentNode === barElNode) {
            if (repeatBarBadge.nextSibling !== repeatAnchor) {
              barElNode.insertBefore(repeatBarBadge, repeatAnchor);
            }
            var repeatOrder = '';
            if (window.getComputedStyle) {
              var compRepeatOrder = window.getComputedStyle(repeatAnchor).order;
              if (compRepeatOrder && compRepeatOrder !== '0' && compRepeatOrder !== 'auto') {
                repeatOrder = compRepeatOrder;
              }
            }
            if (repeatOrder) repeatBarBadge.style.order = repeatOrder;
            else if (orderVal) repeatBarBadge.style.order = orderVal;
            else repeatBarBadge.style.removeProperty('order');
          } else if (repeatBarBadge.parentNode !== barElNode) {
            barElNode.appendChild(repeatBarBadge);
          }
        }
        if (typeof positionRecOpenBtn === 'function') {
          positionRecOpenBtn();
        }
      };

      if (rootEl && !rootEl.querySelector('.alabaster-fs-comments-drawer')) {
        fsCommentsDrawer = document.createElement('aside');
        fsCommentsDrawer.className = 'alabaster-fs-comments-drawer';

        var fsCommentsHeader = document.createElement('div');
        fsCommentsHeader.className = 'alabaster-fs-desc-header';

        var fsCommentsHeaderInfo = document.createElement('div');
        fsCommentsHeaderInfo.className = 'alabaster-fs-desc-header-info';

        var fsCommentsHeading = document.createElement('h3');
        fsCommentsHeading.className = 'alabaster-fs-desc-heading';
        fsCommentsHeading.textContent = 'Comments';

        var fsCommentsSub = document.createElement('p');
        fsCommentsSub.className = 'alabaster-fs-comments-sub';
        fsCommentsSub.style.display = 'none';

        fsCommentsHeaderInfo.appendChild(fsCommentsHeading);
        fsCommentsHeaderInfo.appendChild(fsCommentsSub);

        var fsCommentsClose = document.createElement('button');
        fsCommentsClose.type = 'button';
        fsCommentsClose.className = 'alabaster-fs-desc-close';
        fsCommentsClose.setAttribute('aria-label', 'Close comments');
        fsCommentsClose.style.cssText = 'background:transparent;border:none;color:#aaaaaa;padding:0;border-radius:50%;cursor:pointer;transition:background 0.15s ease, color 0.15s ease;';
        fsCommentsClose.addEventListener('mouseenter', function() {
          fsCommentsClose.style.background = 'rgba(255, 255, 255, 0.12)';
          fsCommentsClose.style.color = '#ffffff';
        });
        fsCommentsClose.addEventListener('mouseleave', function() {
          fsCommentsClose.style.background = 'transparent';
          fsCommentsClose.style.color = '#aaaaaa';
        });
        fsCommentsClose.innerHTML = [
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '  <line x1="18" y1="6" x2="6" y2="18"></line>',
          '  <line x1="6" y1="6" x2="18" y2="18"></line>',
          '</svg>'
        ].join('');

        fsCommentsHeader.appendChild(fsCommentsHeaderInfo);
        fsCommentsHeader.appendChild(fsCommentsClose);

        fsCommentsBody = document.createElement('div');
        fsCommentsBody.className = 'alabaster-fs-comments-body';

        fsCommentsDrawer.appendChild(fsCommentsHeader);
        fsCommentsDrawer.appendChild(fsCommentsBody);

        var populateCommentsContent = function() {
          if (!hasValidCommentsOnPage()) return false;
          var sourceComments = document.querySelector('.comments');
          if (!sourceComments) return false;

          var tempClone = document.createElement('div');
          tempClone.innerHTML = sourceComments.innerHTML;

          var headerBox = null;
          var h5List = tempClone.querySelectorAll('h5');
          for (var i = 0; i < h5List.length; i++) {
            var h5Node = h5List[i];
            if (!h5Node.closest('.single-comment, .comment-list')) {
              headerBox = h5Node;
              break;
            }
          }

          if (headerBox) {
            var headingText = (headerBox.textContent || '').replace(/\s+/g, ' ').trim();
            fsCommentsHeading.textContent = headingText || 'Comments';
            var parentHeaderWrap = headerBox.parentNode;
            var subP = parentHeaderWrap ? parentHeaderWrap.querySelector('p.loaded, p') : null;
            if (subP && !subP.closest('.single-comment, .comment-list')) {
              var subTxt = (subP.textContent || '').replace(/\s+/g, ' ').trim();
              if (subTxt) {
                fsCommentsSub.textContent = subTxt;
                fsCommentsSub.style.display = 'block';
              } else {
                fsCommentsSub.style.display = 'none';
              }
            } else {
              fsCommentsSub.style.display = 'none';
            }
            if (parentHeaderWrap && parentHeaderWrap !== tempClone && !parentHeaderWrap.querySelector('.single-comment, .comment-list')) {
              if (parentHeaderWrap.parentNode) parentHeaderWrap.parentNode.removeChild(parentHeaderWrap);
            } else if (headerBox.parentNode) {
              headerBox.parentNode.removeChild(headerBox);
            }
          } else {
            fsCommentsHeading.textContent = 'Comments';
            fsCommentsSub.style.display = 'none';
          }

          var anchorMarkers = tempClone.querySelectorAll('#comments-container, a[href="#top"]');
          for (var k = 0; k < anchorMarkers.length; k++) {
            var mk = anchorMarkers[k];
            var centerParent = mk.closest ? mk.closest('center') : null;
            if (centerParent && centerParent.parentNode) {
              centerParent.parentNode.removeChild(centerParent);
            } else if (mk.parentNode) {
              mk.parentNode.removeChild(mk);
            }
          }

          fsCommentsBody.innerHTML = tempClone.innerHTML;
          return true;
        };

        setCommentsDrawerState = function(open) {
          isFsCommentsOpen = Boolean(open);
          if (isFsCommentsOpen && !hasValidCommentsOnPage()) {
            isFsCommentsOpen = false;
          }
          if (isFsCommentsOpen && isFsDescOpen && typeof setDrawerState === 'function') {
            setDrawerState(false);
          }
          if (isFsCommentsOpen && isFsTranscriptOpen && typeof setTranscriptDrawerState === 'function') {
            setTranscriptDrawerState(false);
          }
          if (isFsCommentsOpen && isFsSettingsOpen && typeof setSettingsPopupState === 'function') {
            setSettingsPopupState(false);
          }
          var isFsNow = checkIsPlayerFullscreen();
          updateTitleBarDescVisibility(isFsNow);

          if (!fsCommentsDrawer) return;
          if (isFsCommentsOpen) {
            if (!populateCommentsContent()) {
              isFsCommentsOpen = false;
              return;
            }
            if (fsCommentsBtn) {
              fsCommentsBtn.classList.add('is-active');
              fsCommentsBtn.setAttribute('aria-expanded', 'true');
            }
            fsCommentsDrawer.style.display = 'flex';
            fsCommentsDrawer.scrollTop = 0;
            compat.raf(function() {
              fsCommentsDrawer.classList.add('is-visible');
            });
          } else {
            if (fsCommentsBtn) {
              fsCommentsBtn.classList.remove('is-active');
              fsCommentsBtn.setAttribute('aria-expanded', 'false');
            }
            fsCommentsDrawer.classList.remove('is-visible');
            setTimeout(function() {
              if (!isFsCommentsOpen && fsCommentsDrawer) {
                fsCommentsDrawer.style.display = 'none';
                if (fsCommentsBody) fsCommentsBody.innerHTML = '';
              }
            }, 240);
          }
        };

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          fsCommentsDrawer.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        fsCommentsDrawer.addEventListener('click', handleJumpTimeLinkClick, false);

        fsCommentsClose.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setCommentsDrawerState(false);
        });

        rootEl.appendChild(fsCommentsDrawer);

        var cBarForComments = player.controlBar && player.controlBar.el && player.controlBar.el();
        if (cBarForComments && !cBarForComments.querySelector('.vjs-alabaster-comments-btn')) {
          fsCommentsBtn = document.createElement('button');
          fsCommentsBtn.type = 'button';
          fsCommentsBtn.className = 'vjs-alabaster-comments-btn vjs-control vjs-button';
          fsCommentsBtn.setAttribute('aria-label', 'Comments');
          fsCommentsBtn.setAttribute('title', 'Comments');
          fsCommentsBtn.setAttribute('aria-expanded', 'false');
          fsCommentsBtn.innerHTML = [
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;">',
            '  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
            '  <line x1="8" y1="9" x2="16" y2="9"></line>',
            '  <line x1="8" y1="13" x2="13" y2="13"></line>',
            '</svg>'
          ].join('');

          ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            fsCommentsBtn.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          fsCommentsBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            if (!checkIsPlayerFullscreen() || !hasValidCommentsOnPage()) return;
            setCommentsDrawerState(!isFsCommentsOpen);
          });

          positionCustomButtons();
        }
      }

      if (rootEl && !rootEl.querySelector('.alabaster-fs-settings-popup')) {
        fsSettingsPopup = document.createElement('div');
        fsSettingsPopup.className = 'alabaster-fs-settings-popup';

        var mainPanel = document.createElement('div');
        mainPanel.className = 'alabaster-settings-panel is-active';

        var loopPanel = document.createElement('div');
        loopPanel.className = 'alabaster-settings-panel';

        var speedPanel = document.createElement('div');
        speedPanel.className = 'alabaster-settings-panel';

        var repeatPanel = document.createElement('div');
        repeatPanel.className = 'alabaster-settings-panel';

        var audioPanel = document.createElement('div');
        audioPanel.className = 'alabaster-settings-panel';

        var subtitlesPanel = document.createElement('div');
        subtitlesPanel.className = 'alabaster-settings-panel';

        var autoTranslatePanel = document.createElement('div');
        autoTranslatePanel.className = 'alabaster-settings-panel';

        var showSettingsPanel = function(targetPanel) {
          [mainPanel, loopPanel, speedPanel, repeatPanel, audioPanel, subtitlesPanel, autoTranslatePanel].forEach(function(p) {
            if (p === targetPanel) p.classList.add('is-active');
            else p.classList.remove('is-active');
          });
          if (fsSettingsPopup) fsSettingsPopup.scrollTop = 0;
        };

        var getActiveAudioState = function() {
          try {
            if (typeof audioState !== 'undefined' && audioState) return String(audioState);
          } catch (_) {}
          if (typeof window.audioState !== 'undefined' && window.audioState) return String(window.audioState);
          return 'none';
        };

        var toggleAudioOptionMode = function(modeName) {
          var current = getActiveAudioState();
          var nextState = current === modeName ? 'none' : modeName;
          try {
            if (typeof audioState !== 'undefined') {
              audioState = nextState;
            } else {
              window.audioState = nextState;
            }
          } catch (_) {
            window.audioState = nextState;
          }
          try {
            if (typeof applyAudioState === 'function') {
              applyAudioState(true);
            } else if (typeof window.applyAudioState === 'function') {
              window.applyAudioState(true);
            }
          } catch (_) {}
          refreshSettingsUI();
        };

        var formatAudioStateLabel = function(st) {
          if (st === 'boost') return 'Boost';
          if (st === 'whisper') return 'Whisper';
          if (st === 'normalize') return 'Normalize';
          return 'Off';
        };

        var lastSelectedCaptionTrack = null;
        var hasUserToggledCaptions = false;
        var hasRestoredSavedSubtitle = false;
        var ccToastTimer = 0;
        var autoTranslatedTrackEl = null;
        var autoTranslatedTrack = null;
        var isAddingAutoTranslateTrack = false;
        var isLoadingTranscriptTrack = false;

        var ccToastEl = document.createElement('div');
        ccToastEl.className = 'alabaster-cc-toast';
        var ccToastLangEl = document.createElement('div');
        ccToastLangEl.className = 'alabaster-cc-toast-line alabaster-cc-toast-lang';
        var ccToastHintEl = document.createElement('div');
        ccToastHintEl.className = 'alabaster-cc-toast-line alabaster-cc-toast-hint';
        ccToastHintEl.innerHTML = [
          '<span>Click</span>',
          '<svg class="alabaster-cc-toast-gear" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">',
          '  <path fill-rule="evenodd" d="M10.21 4.82L9.86 1.01L14.14 1.01L13.79 4.82L15.81 5.66L18.26 2.71L21.29 5.74L18.34 8.19L19.18 10.21L22.99 9.86L22.99 14.14L19.18 13.79L18.34 15.81L21.29 18.26L18.26 21.29L15.81 18.34L13.79 19.18L14.14 22.99L9.86 22.99L10.21 19.18L8.19 18.34L5.74 21.29L2.71 18.26L5.66 15.81L4.82 13.79L1.01 14.14L1.01 9.86L4.82 10.21L5.66 8.19L2.71 5.74L5.74 2.71L8.19 5.66ZM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 1 0 0-7.6z"></path>',
          '</svg>',
          '<span>for settings</span>'
        ].join('');
        ccToastEl.appendChild(ccToastLangEl);
        ccToastEl.appendChild(ccToastHintEl);
        rootEl.appendChild(ccToastEl);

        var showCaptionToast = function(langText) {
          if (ccToastTimer) {
            clearTimeout(ccToastTimer);
            ccToastTimer = 0;
          }
          if (!langText || isStorageFlagEnabled('disable_yt_captions')) {
            ccToastEl.classList.remove('is-visible');
            return;
          }
          ccToastLangEl.textContent = langText;
          ccToastEl.classList.remove('is-bottom-wider', 'is-equal-width');
          var wTop = ccToastLangEl.offsetWidth;
          var wBot = ccToastHintEl.offsetWidth;
          if (wBot > wTop + 4) {
            ccToastEl.classList.add('is-bottom-wider');
          } else if (Math.abs(wTop - wBot) <= 4) {
            ccToastEl.classList.add('is-equal-width');
          }
          ccToastEl.classList.add('is-visible');
          ccToastTimer = setTimeout(function() {
            ccToastTimer = 0;
            ccToastEl.classList.remove('is-visible');
          }, 2800);
        };

        var getCaptionTracks = function() {
          var list = typeof player.textTracks === 'function' ? player.textTracks() : null;
          if (!list || !list.length) return [];
          var out = [];
          for (var i = 0; i < list.length; i++) {
            var tr = list[i];
            if (tr && (tr.kind === 'captions' || tr.kind === 'subtitles')) {
              out.push(tr);
            }
          }
          return out;
        };

        var getOriginalCaptionTracks = function() {
          var tracks = getCaptionTracks();
          var out = [];
          for (var i = 0; i < tracks.length; i++) {
            if (!tracks[i]._alabasterAutoTranslated) {
              out.push(tracks[i]);
            }
          }
          return out;
        };

        var getVideoElementNode = function() {
          return (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video');
        };

        var cleanCueText = function(rawText) {
          if (!rawText) return '';
          var stripped = String(rawText)
            .replace(/<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}>/g, '')
            .replace(/<\/?[a-zA-Z][^>]*>/g, '');
          var tmp = document.createElement('textarea');
          tmp.innerHTML = stripped;
          return tmp.value
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n')
            .split('\n')
            .map(function(line) { return line.replace(/\s+/g, ' ').trim(); })
            .filter(function(line) { return line.length > 0; })
            .join('\n');
        };

        var parseVttTimestamp = function(raw) {
          var parts = String(raw || '').trim().replace(',', '.').split(':');
          if (parts.length === 2) {
            var m2 = parseFloat(parts[0]);
            var s2 = parseFloat(parts[1]);
            return (isNaN(m2) || isNaN(s2)) ? NaN : (m2 * 60 + s2);
          }
          if (parts.length === 3) {
            var h3 = parseFloat(parts[0]);
            var m3 = parseFloat(parts[1]);
            var s3 = parseFloat(parts[2]);
            return (isNaN(h3) || isNaN(m3) || isNaN(s3)) ? NaN : (h3 * 3600 + m3 * 60 + s3);
          }
          return NaN;
        };

        var parseVttTextToCues = function(vttText) {
          var cues = [];
          if (!vttText) return cues;
          var lines = String(vttText).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
          var i = 0;
          while (i < lines.length) {
            var line = lines[i];
            if (line.indexOf('-->') !== -1) {
              var arrowParts = line.split('-->');
              if (arrowParts.length >= 2) {
                var startSec = parseVttTimestamp(arrowParts[0].trim());
                var endToken = arrowParts[1].trim().split(/\s+/)[0];
                var endSec = parseVttTimestamp(endToken);
                i++;
                var textLines = [];
                while (i < lines.length && lines[i].trim() !== '') {
                  if (lines[i].indexOf('-->') !== -1) {
                    if (textLines.length > 0 && /^\d+$/.test(textLines[textLines.length - 1].trim())) {
                      textLines.pop();
                    }
                    break;
                  }
                  textLines.push(lines[i]);
                  i++;
                }
                if (!isNaN(startSec) && !isNaN(endSec) && endSec >= startSec) {
                  var cleaned = cleanCueText(textLines.join('\n'));
                  if (cleaned) {
                    cues.push({ start: startSec, end: endSec, text: cleaned });
                  }
                }
                continue;
              }
            }
            i++;
          }
          return cues;
        };

        var extractCuesFromTrackObject = function(track) {
          if (!track || !track.cues || !track.cues.length) return [];
          var out = [];
          for (var i = 0; i < track.cues.length; i++) {
            var c = track.cues[i];
            if (!c) continue;
            var txt = cleanCueText(c.text);
            if (txt && typeof c.startTime === 'number' && typeof c.endTime === 'number') {
              out.push({ start: c.startTime, end: c.endTime, text: txt });
            }
          }
          return out;
        };

        var normalizeTranscriptCues = function(rawCues) {
          if (!rawCues || !rawCues.length) return [];
          var sorted = rawCues.slice().sort(function(a, b) {
            if (a.start !== b.start) return a.start - b.start;
            return a.end - b.end;
          });
          var result = [];
          for (var i = 0; i < sorted.length; i++) {
            var item = sorted[i];
            if (!item || !item.text) continue;
            var text = String(item.text).trim();
            if (!text) continue;
            var start = Number(item.start) || 0;
            var end = Number(item.end) || start;
            if (end < start) end = start;
            var dur = end - start;

            if (result.length > 0) {
              var prev = result[result.length - 1];
              var prevLines = prev.text.split('\n');
              var prevLastLine = prevLines[prevLines.length - 1];
              var curLines = text.split('\n');

              if (dur <= 0.05 && (text === prev.text || text === prevLastLine) && Math.abs(start - prev.end) <= 0.08) {
                prev.end = Math.max(prev.end, end);
                continue;
              }

              if (curLines.length > 1 && curLines[0] === prevLastLine && (start - prev.end) <= 0.08) {
                curLines.shift();
                text = curLines.join('\n').trim();
                if (!text) continue;
              } else if (text === prev.text && Math.abs(start - prev.start) <= 0.05) {
                prev.end = Math.max(prev.end, end);
                continue;
              }
            }

            result.push({
              start: start,
              end: end,
              text: text
            });
          }
          return result;
        };

        var findCaptionTrackSrcUrl = function(track) {
          if (!track) return '';
          if (typeof track._alabasterSrc === 'string' && track._alabasterSrc.trim()) return track._alabasterSrc.trim();
          if (typeof track.src === 'string' && track.src.trim()) return track.src.trim();
          var vNode = getVideoElementNode();
          if (vNode) {
            var domTracks = vNode.querySelectorAll('track');
            for (var i = 0; i < domTracks.length; i++) {
              var dt = domTracks[i];
              if (dt.track === track) {
                var directSrc = (dt.getAttribute('src') || dt.src || '').trim();
                if (directSrc) return directSrc;
              }
            }
            for (var j = 0; j < domTracks.length; j++) {
              var dt2 = domTracks[j];
              var sameLabel = String(dt2.label || dt2.getAttribute('label') || '').trim() === String(track.label || '').trim();
              var sameLang = String(dt2.srclang || dt2.getAttribute('srclang') || '').trim() === String(track.language || '').trim();
              if (sameLabel && sameLang) {
                var matchedSrc = (dt2.getAttribute('src') || dt2.src || '').trim();
                if (matchedSrc) return matchedSrc;
              }
            }
          }
          if (typeof player.remoteTextTrackEls === 'function') {
            try {
              var rEls = player.remoteTextTrackEls();
              if (rEls && rEls.length) {
                for (var k = 0; k < rEls.length; k++) {
                  var el = rEls[k];
                  if (el && el.track === track && el.src) return String(el.src).trim();
                }
              }
            } catch (_) {}
          }
          return '';
        };

        var extractCaptionTrackMeta = function(track) {
          var srcUrl = findCaptionTrackSrcUrl(track);
          var hVal = '';
          var vidVal = '';
          if (srcUrl) {
            try {
              var parsed = new URL(srcUrl, window.location.href);
              hVal = (parsed.searchParams.get('h') || '').trim();
              vidVal = (parsed.searchParams.get('v') || '').trim();
            } catch (_) {}
          }
          if (!hVal && track) {
            hVal = String(track.label || track.language || '').trim();
          }
          if (!vidVal) {
            vidVal = (qs.get('v') || qs.get('id') || '').trim();
          }
          if (!vidVal) {
            var vNode = getVideoElementNode();
            if (vNode) {
              var allDomTracks = vNode.querySelectorAll('track');
              for (var i = 0; i < allDomTracks.length; i++) {
                var tSrc = (allDomTracks[i].getAttribute('src') || allDomTracks[i].src || '').trim();
                if (!tSrc) continue;
                try {
                  var pUrl = new URL(tSrc, window.location.href);
                  var pv = (pUrl.searchParams.get('v') || '').trim();
                  if (pv) {
                    vidVal = pv;
                    break;
                  }
                } catch (_) {}
              }
            }
          }
          if (!vidVal) {
            var pathMatch = (window.location.pathname || '').match(/\/(?:watch|embed|v)\/([a-zA-Z0-9_-]{11})/);
            if (pathMatch && pathMatch[1]) vidVal = pathMatch[1];
          }
          if (!vidVal) {
            var ogUrl = compat.getMeta('meta[property="og:url"]') || compat.getMeta('meta[property="og:image"]') || compat.getMeta('meta[name="twitter:image"]') || '';
            var metaMatch = ogUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/) || ogUrl.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
            if (metaMatch && metaMatch[1]) vidVal = metaMatch[1];
          }
          return {
            h: hVal,
            v: vidVal,
            src: srcUrl
          };
        };

        var isAutoGeneratedCaptionTrack = function(track) {
          if (!track) return false;
          var lbl = String(track.label || '').trim().toLowerCase();
          if (lbl.indexOf('auto-generated') !== -1 || lbl.indexOf('auto generated') !== -1) {
            return true;
          }
          var meta = extractCaptionTrackMeta(track);
          var hNorm = String(meta.h || '').trim().toLowerCase();
          if (hNorm.indexOf('auto-generated') !== -1 || hNorm.indexOf('auto generated') !== -1) {
            return true;
          }
          var srcNorm = String(meta.src || '').trim().toLowerCase();
          if (srcNorm.indexOf('auto-generated') !== -1 || srcNorm.indexOf('auto%20generated') !== -1) {
            return true;
          }
          return false;
        };

        var ENGLISH_PROPER_NOUN_MAP = {
          monday: 'Monday', mondays: 'Mondays',
          tuesday: 'Tuesday', tuesdays: 'Tuesdays',
          wednesday: 'Wednesday', wednesdays: 'Wednesdays',
          thursday: 'Thursday', thursdays: 'Thursdays',
          friday: 'Friday', fridays: 'Fridays',
          saturday: 'Saturday', saturdays: 'Saturdays',
          sunday: 'Sunday', sundays: 'Sundays',
          january: 'January', february: 'February', april: 'April',
          june: 'June', july: 'July', august: 'August',
          september: 'September', october: 'October', november: 'November', december: 'December',
          christmas: 'Christmas', easter: 'Easter', halloween: 'Halloween',
          thanksgiving: 'Thanksgiving', hanukkah: 'Hanukkah', ramadan: 'Ramadan',
          god: 'God', jesus: 'Jesus', christ: 'Christ', allah: 'Allah', buddha: 'Buddha', satan: 'Satan', bible: 'Bible',
          english: 'English', america: 'America', american: 'American', americans: 'Americans',
          britain: 'Britain', british: 'British', england: 'England', london: 'London',
          scotland: 'Scotland', scottish: 'Scottish', ireland: 'Ireland', irish: 'Irish',
          canada: 'Canada', canadian: 'Canadian', mexico: 'Mexico', mexican: 'Mexican',
          france: 'France', french: 'French', paris: 'Paris',
          germany: 'Germany', german: 'German', berlin: 'Berlin',
          italy: 'Italy', italian: 'Italian', rome: 'Rome',
          spain: 'Spain', spanish: 'Spanish', madrid: 'Madrid',
          russia: 'Russia', russian: 'Russian', moscow: 'Moscow',
          china: 'China', chinese: 'Chinese', beijing: 'Beijing',
          japan: 'Japan', japanese: 'Japanese', tokyo: 'Tokyo',
          korea: 'Korean', korean: 'Korean', seoul: 'Seoul',
          india: 'India', indian: 'Indian',
          australia: 'Australia', australian: 'Australian',
          brazil: 'Brazil', brazilian: 'Brazilian',
          africa: 'Africa', african: 'African',
          europe: 'Europe', european: 'European',
          asia: 'Asia', asian: 'Asian',
          california: 'California', hollywood: 'Hollywood',
          brooklyn: 'Brooklyn', manhattan: 'Manhattan', bronx: 'Bronx', harlem: 'Harlem', compton: 'Compton',
          chicago: 'Chicago', miami: 'Miami', florida: 'Florida', texas: 'Texas',
          houston: 'Houston', dallas: 'Dallas', atlanta: 'Atlanta', georgia: 'Georgia',
          vegas: 'Vegas', nashville: 'Nashville', tennessee: 'Tennessee',
          detroit: 'Detroit', michigan: 'Michigan', boston: 'Boston', seattle: 'Seattle',
          washington: 'Washington', oregon: 'Oregon', colorado: 'Colorado',
          arizona: 'Arizona', nevada: 'Nevada', hawaii: 'Hawaii', alaska: 'Alaska',
          philadelphia: 'Philadelphia', memphis: 'Memphis', louisiana: 'Louisiana',
          alabama: 'Alabama', mississippi: 'Mississippi', carolina: 'Carolina',
          virginia: 'Virginia', ohio: 'Ohio', kentucky: 'Kentucky', indiana: 'Indiana',
          illinois: 'Illinois', wisconsin: 'Wisconsin', minnesota: 'Minnesota', montana: 'Montana',
          tv: 'TV', dj: 'DJ', vip: 'VIP', dna: 'DNA', fbi: 'FBI', cia: 'CIA',
          nasa: 'NASA', ufo: 'UFO', gps: 'GPS', atm: 'ATM', ceo: 'CEO',
          usa: 'USA', uk: 'UK', nyc: 'NYC', omg: 'OMG', lol: 'LOL', wtf: 'WTF',
          idk: 'IDK', tbh: 'TBH', smh: 'SMH', bff: 'BFF', mvp: 'MVP',
          ptsd: 'PTSD', adhd: 'ADHD', ocd: 'OCD', suv: 'SUV', bmw: 'BMW',
          gta: 'GTA', vhs: 'VHS', dvd: 'DVD', mp3: 'MP3'
        };

        var NO_COMMA_AFTER_WORDS = {
          a: 1, an: 1, the: 1, my: 1, your: 1, our: 1, their: 1, his: 1, its: 1, every: 1, each: 1, some: 1, any: 1,
          to: 1, of: 1, into: 1, onto: 1, upon: 1, from: 1, with: 1, without: 1, within: 1,
          between: 1, among: 1, through: 1, throughout: 1, against: 1, toward: 1, towards: 1,
          during: 1, despite: 1, except: 1, besides: 1, than: 1, as: 1, at: 1, for: 1, by: 1,
          about: 1, under: 1, above: 1, across: 1, behind: 1, beyond: 1, near: 1, until: 1, till: 1, "'til": 1,
          and: 1, or: 1, but: 1, nor: 1, yet: 1, so: 1,
          because: 1, "'cause": 1, cause: 1, cuz: 1, cos: 1,
          since: 1, unless: 1, although: 1, though: 1, while: 1, whereas: 1,
          if: 1, whether: 1, when: 1, whenever: 1, where: 1, wherever: 1,
          i: 1, he: 1, she: 1, we: 1, they: 1, who: 1, whom: 1, whose: 1, which: 1,
          is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1,
          have: 1, has: 1, had: 1, having: 1,
          will: 1, would: 1, shall: 1, should: 1, can: 1, could: 1, may: 1, might: 1, must: 1,
          do: 1, does: 1, did: 1,
          "can't": 1, "won't": 1, "don't": 1, "doesn't": 1, "didn't": 1,
          "isn't": 1, "aren't": 1, "wasn't": 1, "weren't": 1,
          "haven't": 1, "hasn't": 1, "hadn't": 1,
          "wouldn't": 1, "shouldn't": 1, "couldn't": 1, "mustn't": 1, "ain't": 1,
          gonna: 1, wanna: 1, gotta: 1, hafta: 1, oughta: 1, tryna: 1, trynna: 1, finna: 1, lemme: 1, gimme: 1,
          "i'm": 1, "you're": 1, "he's": 1, "she's": 1, "it's": 1, "we're": 1, "they're": 1,
          "i've": 1, "you've": 1, "we've": 1, "they've": 1,
          "i'll": 1, "you'll": 1, "he'll": 1, "she'll": 1, "it'll": 1, "we'll": 1, "they'll": 1,
          "i'd": 1, "you'd": 1, "he'd": 1, "she'd": 1, "we'd": 1, "they'd": 1
        };

        var NO_COMMA_BEFORE_WORDS = {
          than: 1, to: 1, of: 1, into: 1, onto: 1, upon: 1, from: 1, with: 1, without: 1, within: 1,
          between: 1, among: 1, through: 1, throughout: 1, against: 1, toward: 1, towards: 1,
          during: 1, despite: 1, except: 1, besides: 1, by: 1, about: 1, under: 1, above: 1,
          across: 1, behind: 1, beyond: 1, until: 1, till: 1, "'til": 1
        };

        var THAT_CLAUSE_HEADS = {
          know: 1, knew: 1, known: 1, think: 1, thought: 1, believe: 1, believed: 1,
          feel: 1, felt: 1, hope: 1, hoped: 1, wish: 1, wished: 1,
          say: 1, says: 1, said: 1, tell: 1, tells: 1, told: 1,
          see: 1, saw: 1, seen: 1, hear: 1, heard: 1,
          mean: 1, means: 1, meant: 1, show: 1, showed: 1, shown: 1,
          prove: 1, proved: 1, promise: 1, promised: 1, swear: 1, swore: 1,
          bet: 1, guess: 1, guessed: 1, realize: 1, realized: 1,
          remember: 1, remembered: 1, forget: 1, forgot: 1,
          understand: 1, understood: 1, pray: 1, prayed: 1,
          fear: 1, feared: 1, doubt: 1, doubted: 1,
          imagine: 1, imagined: 1, pretend: 1, pretended: 1,
          notice: 1, noticed: 1, find: 1, found: 1, learn: 1, learned: 1,
          dream: 1, dreamed: 1, dreamt: 1,
          sure: 1, glad: 1, happy: 1, sad: 1, sorry: 1, afraid: 1, scared: 1,
          proud: 1, aware: 1, certain: 1, confident: 1, convinced: 1,
          grateful: 1, thankful: 1, lucky: 1, blessed: 1,
          mad: 1, angry: 1, upset: 1, surprised: 1, shocked: 1, amazed: 1,
          worried: 1, concerned: 1, so: 1, such: 1, now: 1
        };

        var isEnglishSubtitleTrack = function(track) {
          var tr = track || transcriptActiveTrack || getSelectedTranscriptTrack();
          if (!tr) return true;
          if (tr._alabasterAutoTranslated) {
            var tCode = String(tr._alabasterTargetCode || '').trim().toLowerCase().replace(/_/g, '-');
            var tName = String(tr._alabasterTargetName || '').trim().toLowerCase();
            if (tCode) return tCode === 'en' || tCode.indexOf('en-') === 0;
            if (tName) return tName === 'english' || tName.indexOf('english ') === 0 || tName.indexOf('english (') === 0;
          }
          var lang = String(tr.language || '').trim().toLowerCase().replace(/_/g, '-');
          if (lang) {
            return lang === 'en' || lang.indexOf('en-') === 0;
          }
          var label = cleanCaptionDisplayName(tr.label).toLowerCase();
          if (label) {
            return label === 'english' || label.indexOf('english ') === 0 || label.indexOf('english (') === 0 || label.indexOf('english -') === 0;
          }
          var meta = extractCaptionTrackMeta(tr);
          var hClean = cleanCaptionDisplayName(meta.h).toLowerCase();
          if (hClean) {
            return hClean === 'english' || hClean.indexOf('english ') === 0 || hClean.indexOf('english (') === 0 || hClean.indexOf('english -') === 0;
          }
          return true;
        };

        var capitalizeFirstLetterOfSegment = function(str) {
          return String(str || '').replace(/^([^a-zA-Z\u00C0-\u024F\u0370-\u1FFF]*)([a-zA-Z\u00C0-\u024F\u0370-\u1FFF])/, function(_, prefix, ch) {
            return prefix + ch.toUpperCase();
          });
        };

        var adjustMidSentenceLineStart = function(lineStr, isEnglish) {
          var str = String(lineStr || '');
          var m = str.match(/^([^a-zA-Z\u00C0-\u024F\u0370-\u1FFF]*)([a-zA-Z\u00C0-\u024F\u0370-\u1FFF'’]+)([\s\S]*)$/);
          if (!m) return str;
          var prefix = m[1];
          var word = m[2];
          var rest = m[3];
          var normWord = word.replace(/’/g, "'");
          var lowerWord = normWord.toLowerCase();
          var baseWord = lowerWord.replace(/'s$/, '');

          if (isEnglish && /^i(?:'(?:m|ll|ve|d|ma|mma))*$/i.test(normWord)) {
            var fixedI = 'I' + word.slice(1).toLowerCase();
            return prefix + fixedI + rest;
          }

          var upperLetters = word.match(/[A-Z\u00C0-\u00DE]/g);
          if (upperLetters && upperLetters.length >= 2) {
            return str;
          }

          if (isEnglish && ENGLISH_PROPER_NOUN_MAP[baseWord]) {
            var mappedProper = ENGLISH_PROPER_NOUN_MAP[baseWord];
            if (lowerWord.slice(-2) === "'s" && baseWord !== lowerWord) {
              var apos = word.charAt(word.length - 2);
              return prefix + mappedProper + apos + 's' + rest;
            }
            return prefix + mappedProper + rest;
          }

          return prefix + word.charAt(0).toLowerCase() + word.slice(1) + rest;
        };

        var shouldInsertCommaBetweenLines = function(prevLine, nextLine, hadTrailingComma) {
          if (hadTrailingComma) return true;
          var lastWordMatch = prevLine.match(/([a-zA-Z\u00C0-\u024F\u0370-\u1FFF'’]+)[)\]"”’]*$/);
          var lastWord = lastWordMatch ? lastWordMatch[1].toLowerCase().replace(/’/g, "'") : '';
          var firstWordMatch = nextLine.match(/^[^a-zA-Z\u00C0-\u024F\u0370-\u1FFF'’]*([a-zA-Z\u00C0-\u024F\u0370-\u1FFF'’]+)/);
          var firstWord = firstWordMatch ? firstWordMatch[1].toLowerCase().replace(/’/g, "'") : '';

          if (!lastWord || !firstWord) return false;
          if (NO_COMMA_AFTER_WORDS[lastWord]) return false;
          if (NO_COMMA_BEFORE_WORDS[firstWord]) return false;
          if (firstWord === 'that' && THAT_CLAUSE_HEADS[lastWord]) return false;
          return true;
        };

        var applyEnglishGrammarCapitalization = function(str, fromAllCaps) {
          var out = capitalizeFirstLetterOfSegment(str);

          out = out.replace(/([.?!‽⁉‼؟！？]\s+[^a-zA-Z\u00C0-\u024F\u0370-\u1FFF\s]*)([a-zA-Z\u00C0-\u024F\u0370-\u1FFF])/g, function(_, prefix, ch) {
            return prefix + ch.toUpperCase();
          });

          out = out.replace(/\bi((?:['’](?:m|ll|ve|d|ma|mma))+)?\b/gi, function(_, suffix) {
            return 'I' + (suffix ? suffix.toLowerCase() : '');
          });

          if (fromAllCaps) {
            out = out.replace(/\b([a-zA-Z]+)(['’]s)?\b/g, function(full, wordPart, possPart) {
              var lower = wordPart.toLowerCase();
              var mapped = ENGLISH_PROPER_NOUN_MAP[lower];
              if (mapped) {
                return mapped + (possPart ? possPart.toLowerCase() : '');
              }
              return full;
            });
            out = out.replace(/\bnew\s+york\b/gi, 'New York')
                     .replace(/\blos\s+angeles\b/gi, 'Los Angeles')
                     .replace(/\bnew\s+orleans\b/gi, 'New Orleans')
                     .replace(/\blord\s+jesus\b/gi, 'Lord Jesus')
                     .replace(/\boh\s+lord\b/gi, 'oh Lord');
            out = capitalizeFirstLetterOfSegment(out);
          }

          return out;
        };

        var formatLyricDisplayText = function(rawText, track) {
          var text = String(rawText || '').trim();
          if (!text) return '';

          var isEnglish = isEnglishSubtitleTrack(track);
          var rawLines = text.split(/\r?\n/);
          var cleanedLines = [];
          var totalUpper = 0;
          var totalLower = 0;

          for (var i = 0; i < rawLines.length; i++) {
            var ln = rawLines[i]
              .replace(/[♪♫♬♩♭♮♯]+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .replace(/^[\s,.;:\-–—…~*/\\|•·>]+/, '')
              .replace(/[\s♪♫♬♩♭♮♯]+$/, '')
              .trim();
            if (!ln) continue;

            var uMatches = ln.match(/[A-Z\u00C0-\u00DE]/g);
            var lMatches = ln.match(/[a-z\u00DF-\u00FF]/g);
            var uCount = uMatches ? uMatches.length : 0;
            var lCount = lMatches ? lMatches.length : 0;
            totalUpper += uCount;
            totalLower += lCount;
            cleanedLines.push(ln);
          }

          if (!cleanedLines.length) return '';

          var isAllCapsCue = totalUpper >= 2 && totalLower === 0;
          var anyLineAllCaps = isAllCapsCue;

          if (isEnglish) {
            for (var c = 0; c < cleanedLines.length; c++) {
              var lineStr = cleanedLines[c];
              var lu = (lineStr.match(/[A-Z\u00C0-\u00DE]/g) || []).length;
              var ll = (lineStr.match(/[a-z\u00DF-\u00FF]/g) || []).length;
              if (isAllCapsCue || (lu >= 2 && ll === 0)) {
                anyLineAllCaps = true;
                cleanedLines[c] = lineStr.toLowerCase();
              }
            }
          }

          var combined = cleanedLines[0];
          for (var j = 1; j < cleanedLines.length; j++) {
            var prev = combined;
            var next = cleanedLines[j];

            if (/[?!‽⁉‼؟！？]+["”’)\]]*$/.test(prev)) {
              combined = prev + ' ' + capitalizeFirstLetterOfSegment(next);
            } else {
              var hadComma = /,\s*$/.test(prev);
              prev = prev.replace(/[\s♪♫♬♩♭♮♯,.;:\-–—…~*/\\|•·]+$/, '').trim();
              if (!prev) {
                combined = next;
                continue;
              }
              var useComma = shouldInsertCommaBetweenLines(prev, next, hadComma);
              var adjustedNext = adjustMidSentenceLineStart(next, isEnglish);
              combined = prev + (useComma ? ', ' : ' ') + adjustedNext;
            }
          }

          combined = combined
            .replace(/[\s♪♫♬♩♭♮♯,.;:\-–—…~*/\\|•·]+$/, '')
            .replace(/\s+/g, ' ')
            .trim();

          if (!combined) return '';

          if (isEnglish) {
            combined = applyEnglishGrammarCapitalization(combined, anyLineAllCaps);
          } else {
            combined = capitalizeFirstLetterOfSegment(combined);
            combined = combined.replace(/([.?!‽⁉‼؟！？]\s+[^a-zA-Z\u00C0-\u024F\u0370-\u1FFF\s]*)([a-zA-Z\u00C0-\u024F\u0370-\u1FFF])/g, function(_, prefix, ch) {
              return prefix + ch.toUpperCase();
            });
          }

          return combined;
        };

        var findAutoTranslateLang = function(code, fallbackName) {
          var normCode = String(code || '').trim();
          if (!normCode || normCode === 'auto') return null;
          var lower = normCode.toLowerCase();
          for (var i = 0; i < ALL_LANGS.length; i++) {
            var item = ALL_LANGS[i];
            if (item && item.code && item.code !== 'auto' && item.code.toLowerCase() === lower) {
              return item;
            }
          }
          return {
            code: normCode,
            name: String(fallbackName || normCode).trim()
          };
        };

        var langCodeAliases = {
          he: 'iw',
          iw: 'iw',
          jv: 'jw',
          jw: 'jw',
          fil: 'tl',
          tl: 'tl',
          in: 'id',
          id: 'id',
          ji: 'yi',
          yi: 'yi',
          nb: 'no',
          nn: 'no',
          no: 'no'
        };

        var normalizeLangCodeForCompare = function(rawCode) {
          var norm = String(rawCode || '').trim().toLowerCase().replace(/_/g, '-');
          if (!norm) return { full: '', base: '' };
          var parts = norm.split('-');
          var base = langCodeAliases[parts[0]] || parts[0];
          if (base === 'zh') {
            if (norm === 'zh-hans' || norm === 'zh-cn' || norm === 'zh-sg' || norm.indexOf('zh-hans-') === 0) {
              return { full: 'zh-cn', base: 'zh' };
            }
            if (norm === 'zh-hant' || norm === 'zh-tw' || norm === 'zh-hk' || norm === 'zh-mo' || norm.indexOf('zh-hant-') === 0) {
              return { full: 'zh-tw', base: 'zh' };
            }
            return { full: 'zh', base: 'zh' };
          }
          parts[0] = base;
          return { full: parts.join('-'), base: base };
        };

        var allLangCodeSet = {};
        var allLangBaseNameCounts = {};
        for (var lIdx = 0; lIdx < ALL_LANGS.length; lIdx++) {
          var lEntry = ALL_LANGS[lIdx];
          if (!lEntry || !lEntry.code || lEntry.code === 'auto') continue;
          var normL = normalizeLangCodeForCompare(lEntry.code);
          if (normL.full) allLangCodeSet[normL.full] = true;
          var lBaseName = String(lEntry.name || '').toLowerCase().split('(')[0].trim();
          if (lBaseName) {
            allLangBaseNameCounts[lBaseName] = (allLangBaseNameCounts[lBaseName] || 0) + 1;
          }
        }

        var cleanCaptionDisplayName = function(raw) {
          return String(raw || '')
            .replace(/\((?:auto[- ]?generated|cc|closed captions?|subtitles?)\)/gi, '')
            .replace(/\s*[-–—]\s*(?:auto[- ]?generated|cc|closed captions?)\s*$/gi, '')
            .replace(/\s+/g, ' ')
            .trim();
        };

        var isSameLanguageAsTrack = function(sourceTrack, sourceH, targetLang) {
          if (!targetLang || !targetLang.code || targetLang.code === 'auto') return true;
          if (!sourceTrack) return false;

          var tgtCode = normalizeLangCodeForCompare(targetLang.code);
          var srcCode = normalizeLangCodeForCompare(sourceTrack.language);

          if (srcCode.full && tgtCode.full) {
            if (srcCode.full === tgtCode.full) return true;
            if (srcCode.base && srcCode.base === tgtCode.base) {
              if (srcCode.base === 'zh') {
                if (srcCode.full === 'zh-cn' && tgtCode.full === 'zh-cn') return true;
                if (srcCode.full === 'zh-tw' && tgtCode.full === 'zh-tw') return true;
              } else if (srcCode.full === 'pt-br' && tgtCode.full === 'pt') {
                return true;
              } else if (srcCode.full === 'fr-fr' && tgtCode.full === 'fr') {
                return true;
              } else if (tgtCode.full === tgtCode.base && !allLangCodeSet[srcCode.full]) {
                return true;
              }
            }
          }

          var tgtName = String(targetLang.name || '').trim().toLowerCase();
          var tgtBase = tgtName.split('(')[0].trim();
          var tgtBaseUnique = allLangBaseNameCounts[tgtBase] === 1;

          var srcCandidates = [];
          var rawLabelClean = cleanCaptionDisplayName(sourceTrack.label);
          var rawHClean = cleanCaptionDisplayName(sourceH);
          if (rawLabelClean) srcCandidates.push(rawLabelClean.toLowerCase());
          if (rawHClean && srcCandidates.indexOf(rawHClean.toLowerCase()) === -1) {
            srcCandidates.push(rawHClean.toLowerCase());
          }
          if (srcCode.full && typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
            try {
              var dnEn = new Intl.DisplayNames(['en'], { type: 'language' });
              var resolvedFull = dnEn.of(srcCode.full);
              var resolvedBase = dnEn.of(srcCode.base);
              if (resolvedFull && srcCandidates.indexOf(resolvedFull.toLowerCase()) === -1) {
                srcCandidates.push(resolvedFull.toLowerCase());
              }
              if (resolvedBase && srcCandidates.indexOf(resolvedBase.toLowerCase()) === -1) {
                srcCandidates.push(resolvedBase.toLowerCase());
              }
            } catch (_) {}
          }

          for (var i = 0; i < srcCandidates.length; i++) {
            var cand = srcCandidates[i];
            if (!cand) continue;
            if (cand === tgtName) return true;
            if (tgtCode.full === 'zh-cn' && cand.indexOf('chinese') !== -1 && cand.indexOf('simplified') !== -1) return true;
            if (tgtCode.full === 'zh-tw' && cand.indexOf('chinese') !== -1 && cand.indexOf('traditional') !== -1) return true;
            var candBase = cand.split('(')[0].split('-')[0].trim();
            if (tgtBaseUnique && candBase && candBase === tgtBase) return true;
            if (!tgtBaseUnique && cand === tgtBase && tgtName === tgtBase) return true;
          }

          return false;
        };

        var getDeviceDisplayLanguage = function() {
          try {
            if (navigator.language && String(navigator.language).trim()) {
              return String(navigator.language).trim();
            }
            if (Array.isArray(navigator.languages) && navigator.languages.length && navigator.languages[0]) {
              return String(navigator.languages[0]).trim();
            }
            if (navigator.userLanguage && String(navigator.userLanguage).trim()) {
              return String(navigator.userLanguage).trim();
            }
          } catch (_) {}
          return '';
        };

        var getNormalizedChineseScript = function(langTag) {
          if (!langTag) return '';
          if (langTag === 'zh-hans' || langTag === 'zh-cn' || langTag === 'zh-sg' || langTag.indexOf('zh-hans-') === 0) {
            return 'hans';
          }
          if (langTag === 'zh-hant' || langTag === 'zh-tw' || langTag === 'zh-hk' || langTag === 'zh-mo' || langTag.indexOf('zh-hant-') === 0) {
            return 'hant';
          }
          return '';
        };

        var findSystemLanguageTrack = function(tracks) {
          var arr = tracks || getOriginalCaptionTracks();
          if (!arr || !arr.length) return null;
          var rawDevLang = getDeviceDisplayLanguage();
          if (!rawDevLang) return null;
          var devNorm = rawDevLang.toLowerCase().replace(/_/g, '-');
          var devBase = devNorm.split('-')[0];
          var devZhScript = devBase === 'zh' ? getNormalizedChineseScript(devNorm) : '';

          var exactNonAuto = null;
          var exactAny = null;
          var scriptNonAuto = null;
          var scriptAny = null;
          var baseNonAuto = null;
          var baseAny = null;

          for (var i = 0; i < arr.length; i++) {
            var tr = arr[i];
            if (!tr) continue;
            var trLang = String(tr.language || '').trim().toLowerCase().replace(/_/g, '-');
            if (!trLang) continue;
            var trBase = trLang.split('-')[0];
            var trLabel = String(tr.label || '').trim().toLowerCase();
            var isAuto = trLabel.indexOf('auto-generated') !== -1 || trLabel.indexOf('auto generated') !== -1;

            if (trLang === devNorm) {
              if (!exactAny) exactAny = tr;
              if (!isAuto && !exactNonAuto) exactNonAuto = tr;
            } else if (devZhScript && trBase === 'zh' && getNormalizedChineseScript(trLang) === devZhScript) {
              if (!scriptAny) scriptAny = tr;
              if (!isAuto && !scriptNonAuto) scriptNonAuto = tr;
            } else if (trBase && devBase && trBase === devBase) {
              if (!baseAny) baseAny = tr;
              if (!isAuto && !baseNonAuto) baseNonAuto = tr;
            }
          }

          var chosen = exactNonAuto || exactAny || scriptNonAuto || scriptAny || baseNonAuto || baseAny;
          if (chosen) return chosen;

          if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
            try {
              var nameCandidates = [];
              var dnSelf = new Intl.DisplayNames([devNorm], { type: 'language' });
              var dnEn = new Intl.DisplayNames(['en'], { type: 'language' });
              [dnSelf.of(devNorm), dnSelf.of(devBase), dnEn.of(devNorm), dnEn.of(devBase)].forEach(function(nm) {
                if (nm && typeof nm === 'string') {
                  var low = nm.trim().toLowerCase();
                  if (low && nameCandidates.indexOf(low) === -1) nameCandidates.push(low);
                }
              });
              var labelNonAuto = null;
              var labelAny = null;
              for (var j = 0; j < arr.length; j++) {
                var tr2 = arr[j];
                if (!tr2 || String(tr2.language || '').trim()) continue;
                var lbl2 = String(tr2.label || '').trim().toLowerCase();
                if (!lbl2) continue;
                var isAuto2 = lbl2.indexOf('auto-generated') !== -1 || lbl2.indexOf('auto generated') !== -1;
                for (var k = 0; k < nameCandidates.length; k++) {
                  var cand = nameCandidates[k];
                  if (lbl2 === cand || lbl2.indexOf(cand + ' ') === 0 || lbl2.indexOf(cand + ' (') === 0 || lbl2.indexOf(cand + ' -') === 0) {
                    if (!labelAny) labelAny = tr2;
                    if (!isAuto2 && !labelNonAuto) labelNonAuto = tr2;
                    break;
                  }
                }
              }
              return labelNonAuto || labelAny;
            } catch (_) {}
          }

          return null;
        };

        var getDefaultCaptionTrack = function(tracks) {
          var arr = tracks || getOriginalCaptionTracks();
          if (!arr || !arr.length) return null;
          if (isStorageFlagEnabled('sub_default_system_lang')) {
            var sysTrack = findSystemLanguageTrack(arr);
            if (sysTrack) return sysTrack;
          }
          return arr[0];
        };

        var getActiveCaptionTrack = function(tracks) {
          var arr = tracks || getCaptionTracks();
          for (var i = 0; i < arr.length; i++) {
            if (arr[i].mode === 'showing') return arr[i];
          }
          return null;
        };

        var getBaseSourceCaptionTrack = function() {
          var active = getActiveCaptionTrack();
          if (!active) return null;
          if (active._alabasterAutoTranslated && active._alabasterSourceTrack) {
            return active._alabasterSourceTrack;
          }
          return active;
        };

        var removeAutoTranslatedTrack = function() {
          if (autoTranslatedTrack) {
            try { autoTranslatedTrack.mode = 'disabled'; } catch (_) {}
          }
          if (autoTranslatedTrackEl && typeof player.removeRemoteTextTrack === 'function') {
            try { player.removeRemoteTextTrack(autoTranslatedTrackEl); } catch (_) {}
          } else if (autoTranslatedTrack && typeof player.removeRemoteTextTrack === 'function') {
            try { player.removeRemoteTextTrack(autoTranslatedTrack); } catch (_) {}
          }
          if (autoTranslatedTrackEl && autoTranslatedTrackEl.parentNode) {
            try { autoTranslatedTrackEl.parentNode.removeChild(autoTranslatedTrackEl); } catch (_) {}
          }
          autoTranslatedTrackEl = null;
          autoTranslatedTrack = null;
        };

        var selectCaptionTrack = function(targetTrack, fromUserAction) {
          if (fromUserAction) {
            hasUserToggledCaptions = true;
            hasRestoredSavedSubtitle = true;
          }
          isAddingAutoTranslateTrack = true;
          try {
            if (autoTranslatedTrack && targetTrack && targetTrack !== autoTranslatedTrack) {
              if (lastSelectedCaptionTrack === autoTranslatedTrack) {
                lastSelectedCaptionTrack = autoTranslatedTrack._alabasterSourceTrack || null;
              }
              removeAutoTranslatedTrack();
            }
            var tracks = getCaptionTracks();
            for (var i = 0; i < tracks.length; i++) {
              if (targetTrack && tracks[i] === targetTrack) {
                tracks[i].mode = 'showing';
                lastSelectedCaptionTrack = tracks[i];
              } else {
                tracks[i].mode = 'disabled';
              }
            }
            if (targetTrack && targetTrack.mode !== 'showing') {
              targetTrack.mode = 'showing';
              lastSelectedCaptionTrack = targetTrack;
            }
          } finally {
            isAddingAutoTranslateTrack = false;
          }
          if (fromUserAction) {
            var ytCapsOn = !isStorageFlagEnabled('disable_yt_captions');
            if (ytCapsOn && !isStorageFlagEnabled('disable_save_subtitle')) {
              if (targetTrack) {
                setStorageValue('sub_enabled', '1');
                if (targetTrack._alabasterAutoTranslated) {
                  var srcTr = targetTrack._alabasterSourceTrack || null;
                  setStorageValue('sub_lang', String((srcTr ? srcTr.language : targetTrack.language) || '').trim());
                  setStorageValue('sub_label', String((srcTr ? srcTr.label : targetTrack._alabasterSourceLabel) || '').trim());
                  setStorageValue('sub_autotranslate_code', String(targetTrack._alabasterTargetCode || '').trim());
                  setStorageValue('sub_autotranslate_name', String(targetTrack._alabasterTargetName || '').trim());
                } else {
                  setStorageValue('sub_lang', String(targetTrack.language || '').trim());
                  setStorageValue('sub_label', String(targetTrack.label || '').trim());
                  setStorageValue('sub_autotranslate_code', '');
                  setStorageValue('sub_autotranslate_name', '');
                }
              } else {
                setStorageValue('sub_enabled', '0');
              }
            }
            if (targetTrack) {
              showCaptionToast(targetTrack.label || targetTrack.language || 'Subtitle');
            } else {
              showCaptionToast('');
            }
          }
          if (typeof syncYoutubeCaptionsUI === 'function') syncYoutubeCaptionsUI();
        };

        var applyAutoTranslate = function(targetLang, fromUserAction, explicitSourceTrack) {
          var isUserAction = fromUserAction !== false;
          if (!targetLang || !targetLang.code || targetLang.code === 'auto') return false;
          var sourceTrack = explicitSourceTrack || getBaseSourceCaptionTrack();
          if (!sourceTrack || isAutoGeneratedCaptionTrack(sourceTrack)) return false;

          var meta = extractCaptionTrackMeta(sourceTrack);
          var sourceH = meta.h || String(sourceTrack.label || sourceTrack.language || '').trim();
          var videoId = meta.v;
          if (!sourceH || !videoId) return false;
          if (isSameLanguageAsTrack(sourceTrack, sourceH, targetLang)) return false;

          var translateUrl = '/api/subtitles?v=' + encodeURIComponent(videoId) + '&h=' + encodeURIComponent(sourceH) + '&translate=' + encodeURIComponent(targetLang.code);
          var sourceDisplayLang = String(sourceTrack.label || sourceH || sourceTrack.language || '').trim();
          var translatedLabel = targetLang.name + ' (Auto translated from ' + sourceDisplayLang + ')';

          if (autoTranslatedTrack && autoTranslatedTrack._alabasterSrc === translateUrl) {
            selectCaptionTrack(autoTranslatedTrack, isUserAction);
            if (isUserAction) setSettingsPopupState(false);
            return true;
          }

          if (isUserAction) {
            hasUserToggledCaptions = true;
            hasRestoredSavedSubtitle = true;
          }
          isAddingAutoTranslateTrack = true;

          var newTrack = null;
          try {
            removeAutoTranslatedTrack();
            if (typeof player.addRemoteTextTrack === 'function') {
              var addedEl = player.addRemoteTextTrack({
                kind: sourceTrack.kind || 'subtitles',
                label: translatedLabel,
                srclang: targetLang.code,
                language: targetLang.code,
                src: translateUrl,
                default: false
              }, false);
              autoTranslatedTrackEl = addedEl || null;
              newTrack = (addedEl && addedEl.track) ? addedEl.track : addedEl;
            } else {
              var vNode = getVideoElementNode();
              if (vNode) {
                var domTrack = document.createElement('track');
                domTrack.kind = sourceTrack.kind || 'subtitles';
                domTrack.label = translatedLabel;
                domTrack.srclang = targetLang.code;
                domTrack.src = translateUrl;
                vNode.appendChild(domTrack);
                autoTranslatedTrackEl = domTrack;
                newTrack = domTrack.track;
              }
            }
            if (newTrack) {
              newTrack._alabasterAutoTranslated = true;
              newTrack._alabasterSourceTrack = sourceTrack;
              newTrack._alabasterSourceLabel = sourceDisplayLang;
              newTrack._alabasterSourceH = sourceH;
              newTrack._alabasterTargetCode = targetLang.code;
              newTrack._alabasterTargetName = targetLang.name;
              newTrack._alabasterSrc = translateUrl;
              autoTranslatedTrack = newTrack;
            }
          } finally {
            isAddingAutoTranslateTrack = false;
          }

          if (newTrack) {
            selectCaptionTrack(newTrack, isUserAction);
            if (isUserAction) setSettingsPopupState(false);
            return true;
          }
          return false;
        };

        var findSavedSourceTrack = function(origTracks) {
          var arr = origTracks || getOriginalCaptionTracks();
          if (!arr || !arr.length) return null;
          var savedLang = String(getStorageValue('sub_lang') || '').trim().toLowerCase();
          var savedLabel = String(getStorageValue('sub_label') || '').trim().toLowerCase();
          var savedBaseLang = savedLang ? savedLang.split(/[-_]/)[0] : '';
          var savedBaseLabel = savedLabel ? savedLabel.split('(')[0].trim() : '';
          var matchedTrack = null;
          var i;

          if (savedLabel) {
            for (i = 0; i < arr.length; i++) {
              if (String(arr[i].label || '').trim().toLowerCase() === savedLabel) {
                matchedTrack = arr[i];
                break;
              }
            }
          }
          if (!matchedTrack && savedLang) {
            var langAny = null;
            for (i = 0; i < arr.length; i++) {
              if (String(arr[i].language || '').trim().toLowerCase() === savedLang) {
                if (!langAny) langAny = arr[i];
                if (!isAutoGeneratedCaptionTrack(arr[i])) {
                  matchedTrack = arr[i];
                  break;
                }
              }
            }
            if (!matchedTrack) matchedTrack = langAny;
          }
          if (!matchedTrack && (savedBaseLang || savedBaseLabel)) {
            var baseAny = null;
            for (i = 0; i < arr.length; i++) {
              var trLang = String(arr[i].language || '').trim().toLowerCase();
              var trBaseLang = trLang ? trLang.split(/[-_]/)[0] : '';
              var trBaseLabel = String(arr[i].label || '').trim().toLowerCase().split('(')[0].trim();
              if ((savedBaseLang && trBaseLang && trBaseLang === savedBaseLang) || (savedBaseLabel && trBaseLabel && trBaseLabel === savedBaseLabel)) {
                if (!baseAny) baseAny = arr[i];
                if (!isAutoGeneratedCaptionTrack(arr[i])) {
                  matchedTrack = arr[i];
                  break;
                }
              }
            }
            if (!matchedTrack) matchedTrack = baseAny;
          }
          return matchedTrack;
        };

        var getSelectedTranscriptTrack = function() {
          var active = getActiveCaptionTrack();
          if (active) return active;
          var tracks = getCaptionTracks();
          if (lastSelectedCaptionTrack && tracks.indexOf(lastSelectedCaptionTrack) !== -1) {
            return lastSelectedCaptionTrack;
          }
          var origTracks = getOriginalCaptionTracks();
          if (!origTracks.length) return null;
          var saveSubsOn = !isStorageFlagEnabled('disable_yt_captions') && !isStorageFlagEnabled('disable_save_subtitle');
          return (saveSubsOn ? findSavedSourceTrack(origTracks) : null) || getDefaultCaptionTrack(origTracks) || origTracks[0];
        };

        toggleCaptionsByUser = function() {
          var tracks = getCaptionTracks();
          if (!tracks.length) return false;
          var active = getActiveCaptionTrack(tracks);
          if (active) {
            selectCaptionTrack(null, true);
          } else if (lastSelectedCaptionTrack && tracks.indexOf(lastSelectedCaptionTrack) !== -1) {
            selectCaptionTrack(lastSelectedCaptionTrack, true);
          } else {
            var origTracks = getOriginalCaptionTracks();
            var saveSubsOn = !isStorageFlagEnabled('disable_yt_captions') && !isStorageFlagEnabled('disable_save_subtitle');
            var nextTrack = (saveSubsOn ? findSavedSourceTrack(origTracks) : null) || getDefaultCaptionTrack(origTracks);
            if (saveSubsOn && nextTrack) {
              var savedAutoCode = String(getStorageValue('sub_autotranslate_code') || '').trim();
              var savedAutoName = String(getStorageValue('sub_autotranslate_name') || '').trim();
              var savedAutoLang = findAutoTranslateLang(savedAutoCode, savedAutoName);
              if (savedAutoLang && !isAutoGeneratedCaptionTrack(nextTrack)) {
                var nextMeta = extractCaptionTrackMeta(nextTrack);
                if (!isSameLanguageAsTrack(nextTrack, nextMeta.h, savedAutoLang)) {
                  if (applyAutoTranslate(savedAutoLang, true, nextTrack)) {
                    return true;
                  }
                }
              }
            }
            selectCaptionTrack(nextTrack, true);
          }
          return true;
        };

        var loopSectionMenuRow = document.createElement('div');
        loopSectionMenuRow.className = 'alabaster-settings-item';
        loopSectionMenuRow.setAttribute('role', 'button');
        loopSectionMenuRow.tabIndex = 0;
        var loopSectionValueLabel = document.createElement('span');
        loopSectionValueLabel.textContent = 'Off';
        loopSectionValueLabel.style.cssText = 'max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        var loopSectionRightWrap = document.createElement('div');
        loopSectionRightWrap.className = 'alabaster-settings-item-right';
        loopSectionRightWrap.appendChild(loopSectionValueLabel);
        loopSectionRightWrap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
        loopSectionMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <polyline points="17 1 21 5 17 9"></polyline>',
          '      <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>',
          '      <polyline points="7 23 3 19 7 15"></polyline>',
          '      <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Loop</span>',
          '</div>'
        ].join('');
        loopSectionMenuRow.appendChild(loopSectionRightWrap);

        var loopMenuRow = document.createElement('div');
        loopMenuRow.className = 'alabaster-settings-item';
        loopMenuRow.setAttribute('role', 'button');
        loopMenuRow.tabIndex = 0;
        var loopSwitchEl = document.createElement('div');
        loopSwitchEl.className = 'alabaster-settings-switch';
        loopMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <polyline points="17 1 21 5 17 9"></polyline>',
          '      <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>',
          '      <polyline points="7 23 3 19 7 15"></polyline>',
          '      <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Loop video</span>',
          '</div>'
        ].join('');
        loopMenuRow.appendChild(loopSwitchEl);

        var repeatMenuRow = document.createElement('div');
        repeatMenuRow.className = 'alabaster-settings-item';
        repeatMenuRow.setAttribute('role', 'button');
        repeatMenuRow.tabIndex = 0;
        var repeatValueLabel = document.createElement('span');
        repeatValueLabel.textContent = 'Off';
        repeatValueLabel.style.cssText = 'max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        var repeatRightWrap = document.createElement('div');
        repeatRightWrap.className = 'alabaster-settings-item-right';
        repeatRightWrap.appendChild(repeatValueLabel);
        repeatRightWrap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
        repeatMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M17 2l4 4-4 4"></path>',
          '      <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>',
          '      <path d="M7 22l-4-4 4-4"></path>',
          '      <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>',
          '      <line x1="9" y1="12" x2="15" y2="12"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Repeat section</span>',
          '</div>'
        ].join('');
        repeatMenuRow.appendChild(repeatRightWrap);

        var loopHeader = document.createElement('div');
        loopHeader.className = 'alabaster-settings-subheader';
        var loopBackBtn = document.createElement('div');
        loopBackBtn.className = 'alabaster-settings-back-btn';
        loopBackBtn.setAttribute('role', 'button');
        loopBackBtn.tabIndex = 0;
        loopBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var loopSubTitle = document.createElement('span');
        loopSubTitle.className = 'alabaster-settings-subtitle';
        loopSubTitle.textContent = 'Loop';
        loopHeader.appendChild(loopBackBtn);
        loopHeader.appendChild(loopSubTitle);
        loopPanel.appendChild(loopHeader);
        loopPanel.appendChild(loopMenuRow);
        loopPanel.appendChild(repeatMenuRow);

        var speedMenuRow = document.createElement('div');
        speedMenuRow.className = 'alabaster-settings-item';
        speedMenuRow.setAttribute('role', 'button');
        speedMenuRow.tabIndex = 0;
        var speedValueLabel = document.createElement('span');
        speedValueLabel.textContent = 'Normal';
        var speedRightWrap = document.createElement('div');
        speedRightWrap.className = 'alabaster-settings-item-right';
        speedRightWrap.appendChild(speedValueLabel);
        speedRightWrap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
        speedMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M12 2a10 10 0 1 0 10 10"></path>',
          '      <polyline points="12 12 16 8"></polyline>',
          '      <circle cx="12" cy="12" r="1.5"></circle>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Playback speed</span>',
          '</div>'
        ].join('');
        speedMenuRow.appendChild(speedRightWrap);

        var audioMenuRow = document.createElement('div');
        audioMenuRow.className = 'alabaster-settings-item';
        audioMenuRow.setAttribute('role', 'button');
        audioMenuRow.tabIndex = 0;
        var audioValueLabel = document.createElement('span');
        audioValueLabel.textContent = 'Off';
        var audioRightWrap = document.createElement('div');
        audioRightWrap.className = 'alabaster-settings-item-right';
        audioRightWrap.appendChild(audioValueLabel);
        audioRightWrap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
        audioMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>',
          '      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>',
          '      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Audio Effects</span>',
          '</div>'
        ].join('');
        audioMenuRow.appendChild(audioRightWrap);

        var subtitlesMenuRow = document.createElement('div');
        subtitlesMenuRow.className = 'alabaster-settings-item';
        subtitlesMenuRow.setAttribute('role', 'button');
        subtitlesMenuRow.tabIndex = 0;
        var subtitlesValueLabel = document.createElement('span');
        subtitlesValueLabel.textContent = 'Off';
        subtitlesValueLabel.style.cssText = 'max-width:115px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        var subtitlesRightWrap = document.createElement('div');
        subtitlesRightWrap.className = 'alabaster-settings-item-right';
        subtitlesRightWrap.appendChild(subtitlesValueLabel);
        subtitlesRightWrap.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>');
        subtitlesMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <rect x="2" y="4" width="20" height="16" rx="2"></rect>',
          '      <path d="M10 9.5a2.5 2.5 0 1 0 0 5"></path>',
          '      <path d="M17 9.5a2.5 2.5 0 1 0 0 5"></path>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Subtitles</span>',
          '</div>'
        ].join('');
        subtitlesMenuRow.appendChild(subtitlesRightWrap);

        var snapshotMenuRow = document.createElement('div');
        snapshotMenuRow.className = 'alabaster-settings-item';
        snapshotMenuRow.setAttribute('role', 'button');
        snapshotMenuRow.tabIndex = 0;
        snapshotMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>',
          '      <circle cx="12" cy="13" r="4"></circle>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Snapshot</span>',
          '</div>'
        ].join('');

        var gifMakerMenuRow = document.createElement('div');
        gifMakerMenuRow.className = 'alabaster-settings-item';
        gifMakerMenuRow.setAttribute('role', 'button');
        gifMakerMenuRow.tabIndex = 0;
        gifMakerMenuRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <rect x="2" y="4" width="20" height="16" rx="2"></rect>',
          '      <line x1="7" y1="4" x2="7" y2="20"></line>',
          '      <line x1="17" y1="4" x2="17" y2="20"></line>',
          '      <line x1="2" y1="9" x2="7" y2="9"></line>',
          '      <line x1="2" y1="15" x2="7" y2="15"></line>',
          '      <line x1="17" y1="9" x2="22" y2="9"></line>',
          '      <line x1="17" y1="15" x2="22" y2="15"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">GIF maker</span>',
          '</div>'
        ].join('');

        var configPlayerRow = document.createElement('div');
        configPlayerRow.className = 'alabaster-settings-item';
        configPlayerRow.setAttribute('role', 'button');
        configPlayerRow.tabIndex = 0;
        configPlayerRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <line x1="4" y1="21" x2="4" y2="14"></line>',
          '      <line x1="4" y1="10" x2="4" y2="3"></line>',
          '      <line x1="12" y1="21" x2="12" y2="12"></line>',
          '      <line x1="12" y1="8" x2="12" y2="3"></line>',
          '      <line x1="20" y1="21" x2="20" y2="16"></line>',
          '      <line x1="20" y1="12" x2="20" y2="3"></line>',
          '      <line x1="1" y1="14" x2="7" y2="14"></line>',
          '      <line x1="9" y1="8" x2="15" y2="8"></line>',
          '      <line x1="17" y1="16" x2="23" y2="16"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">configure player</span>',
          '</div>'
        ].join('');

        var reportProblemRow = document.createElement('div');
        reportProblemRow.className = 'alabaster-settings-item';
        reportProblemRow.setAttribute('role', 'button');
        reportProblemRow.tabIndex = 0;
        reportProblemRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>',
          '      <line x1="4" y1="22" x2="4" y2="15"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">report a problemo</span>',
          '</div>'
        ].join('');

        var statsForNerdsRow = document.createElement('div');
        statsForNerdsRow.className = 'alabaster-settings-item';
        statsForNerdsRow.setAttribute('role', 'button');
        statsForNerdsRow.tabIndex = 0;
        var statsMenuLabelEl = document.createElement('span');
        statsMenuLabelEl.className = 'alabaster-settings-label';
        statsMenuLabelEl.textContent = 'Stats for nerds';
        statsForNerdsRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <polyline points="4 17 10 11 4 5"></polyline>',
          '      <line x1="12" y1="19" x2="20" y2="19"></line>',
          '    </svg>',
          '  </span>',
          '</div>'
        ].join('');
        statsForNerdsRow.querySelector('.alabaster-settings-item-left').appendChild(statsMenuLabelEl);

        mainPanel.appendChild(loopSectionMenuRow);
        mainPanel.appendChild(speedMenuRow);
        mainPanel.appendChild(audioMenuRow);
        mainPanel.appendChild(subtitlesMenuRow);
        mainPanel.appendChild(snapshotMenuRow);
        mainPanel.appendChild(gifMakerMenuRow);
        mainPanel.appendChild(configPlayerRow);
        mainPanel.appendChild(reportProblemRow);
        mainPanel.appendChild(statsForNerdsRow);

        statsOverlayEl = document.createElement('div');
        statsOverlayEl.className = 'alabaster-stats-for-nerds';
        var statsHeaderEl = document.createElement('div');
        statsHeaderEl.className = 'alabaster-stats-header';
        statsTitleSpan = document.createElement('span');
        statsTitleSpan.className = 'alabaster-stats-title';
        statsTitleSpan.textContent = 'Stats for nerds';
        var statsCloseBtn = document.createElement('button');
        statsCloseBtn.type = 'button';
        statsCloseBtn.className = 'alabaster-stats-close';
        statsCloseBtn.setAttribute('aria-label', 'Close stats');
        statsCloseBtn.textContent = '[X]';
        statsHeaderEl.appendChild(statsTitleSpan);
        statsHeaderEl.appendChild(statsCloseBtn);
        statsBodyEl = document.createElement('div');
        statsBodyEl.className = 'alabaster-stats-body';
        statsOverlayEl.appendChild(statsHeaderEl);
        statsOverlayEl.appendChild(statsBodyEl);
        rootEl.appendChild(statsOverlayEl);

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          statsOverlayEl.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        var playbackSessionId = Math.floor(1000 + Math.random() * 9000);

        var parseDivBoxEntries = function() {
          var box = document.querySelector('.div_box');
          if (!box) return [];
          var rawLines = (box.innerHTML || '').split(/<br\s*\/?>/i);
          var parsed = [];
          for (var i = 0; i < rawLines.length; i++) {
            var tmp = document.createElement('div');
            tmp.innerHTML = rawLines[i];
            var lineText = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
            if (!lineText) continue;
            var colonPos = lineText.indexOf(':');
            if (colonPos !== -1) {
              var k = lineText.slice(0, colonPos).trim();
              var v = lineText.slice(colonPos + 1).trim();
              if (k.toLowerCase() === 'date') continue;
              parsed.push({ key: k, val: v });
            } else {
              parsed.push({ key: 'Info', val: lineText });
            }
          }
          return parsed;
        };

        var getActiveBufferRangeStr = function(media, curTime) {
          if (!media || !media.buffered || media.buffered.length === 0) {
            return '0.000-0.000';
          }
          var ranges = media.buffered;
          for (var i = 0; i < ranges.length; i++) {
            var s = ranges.start(i);
            var e = ranges.end(i);
            if (curTime >= s - 0.5 && curTime <= e + 0.5) {
              return s.toFixed(3) + '-' + e.toFixed(3);
            }
          }
          var lastIdx = ranges.length - 1;
          return ranges.start(lastIdx).toFixed(3) + '-' + ranges.end(lastIdx).toFixed(3);
        };

        var buildYtMysteryText = function(vNode, curTimeSec) {
          var stCode = '4';
          if (SyncLevel.buffering) stCode = '9';
          else if (!vNode || vNode.paused) stCode = '8';
          var bufRange = getActiveBufferRangeStr(vNode, curTimeSec);
          var isPausedFlag = (!vNode || vNode.paused) ? ' P' : '';
          var isLoopFlag = isLoopCurrentlyEnabled() ? ' L' : '';
          return 's:' + stCode +
            ' t:' + curTimeSec.toFixed(2) +
            ' b:' + bufRange +
            isPausedFlag +
            isLoopFlag +
            ' pbs:' + playbackSessionId +
            ' df:' + Math.round(Number(SyncLevel.driftSeconds) || 0) + 's';
        };

        var updateStatsOverlayContent = function() {
          if (!isStatsOpen || !statsBodyEl) return;
          var vNode = getVideoElementNode();
          var boxEntries = parseDivBoxEntries();

          var vw = (rootEl && rootEl.clientWidth) || (vNode && vNode.clientWidth) || 0;
          var vh = (rootEl && rootEl.clientHeight) || (vNode && vNode.clientHeight) || 0;
          var dpr = window.devicePixelRatio || 1;
          var resW = (vNode && vNode.videoWidth) || 0;
          var resH = (vNode && vNode.videoHeight) || 0;

          var isSteadyActive = Boolean(
            vNode &&
            !vNode.paused &&
            !vNode.seeking &&
            !vNode.ended &&
            vNode.readyState >= 3 &&
            !document.hidden &&
            !SyncLevel.buffering &&
            !window.Alabaster.audioOnly
          );
          var fStats = sampleVideoFrameStats(vNode, isSteadyActive);
          var droppedFrames = fStats.cleanDropped || 0;
          var totalFrames = fStats.cleanTotal || 0;

          var viewportFramesStr = vw + 'x' + vh + (dpr !== 1 ? '*' + Number(dpr.toFixed(2)) : '') +
            (resW > 0 ? ' (' + resW + 'x' + resH + ')' : '') +
            ' / ' + droppedFrames + ' dropped of ' + totalFrames;

          var connStr = 'Unknown';
          var navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
          if (navConn && typeof navConn.downlink === 'number' && navConn.downlink > 0) {
            connStr = Math.round(navConn.downlink * 1000) + ' Kbps' + (navConn.effectiveType ? ' (' + navConn.effectiveType + ')' : '');
          } else {
            for (var b = 0; b < boxEntries.length; b++) {
              var bpsMatch = boxEntries[b].val.match(/(\d+)\s*bps/i);
              if (bpsMatch && bpsMatch[1]) {
                connStr = Math.round(Number(bpsMatch[1]) / 1000) + ' Kbps (stream)';
                break;
              }
            }
          }

          var vBuf = typeof SyncLevel.videoBufferAhead === 'number' ? SyncLevel.videoBufferAhead : (vNode ? bufferMonitor.ahead(vNode) : 0);
          var aBuf = typeof SyncLevel.audioBufferAhead === 'number' ? SyncLevel.audioBufferAhead : 0;
          var bufHealthSec = window.Alabaster.muxedMode ? vBuf : Math.min(vBuf, aBuf);
          var bufStr = bufHealthSec.toFixed(2) + ' s' + (!window.Alabaster.muxedMode ? ' (v: ' + vBuf.toFixed(1) + 's, a: ' + aBuf.toFixed(1) + 's)' : '');

          var curTimeSec = Number(player.currentTime ? player.currentTime() : (vNode ? vNode.currentTime : 0)) || 0;
          var nowDate = new Date();
          var userDateStr = nowDate.getTime() + ' (' + nowDate.toString() + ')';
          var moreMysteryStr = buildYtMysteryText(vNode, curTimeSec);

          var rows = [];
          var insertedExtras = false;

          for (var idx = 0; idx < boxEntries.length; idx++) {
            var entry = boxEntries[idx];
            rows.push(entry);
            if (entry.key.toLowerCase().indexOf('audio format') !== -1 && !insertedExtras) {
              insertedExtras = true;
              rows.push({ key: 'Viewport / Frames', val: viewportFramesStr });
              rows.push({ key: 'Connection Speed', val: connStr });
              rows.push({ key: 'Buffer Health', val: bufStr });
            }
          }

          if (!insertedExtras) {
            rows.unshift({ key: 'Buffer Health', val: bufStr });
            rows.unshift({ key: 'Connection Speed', val: connStr });
            rows.unshift({ key: 'Viewport / Frames', val: viewportFramesStr });
          }

          rows.push({ key: 'Date', val: userDateStr });
          rows.push({ key: 'even more mystreious text', val: moreMysteryStr });

          statsBodyEl.innerHTML = '';
          for (var r = 0; r < rows.length; r++) {
            var rowDiv = document.createElement('div');
            rowDiv.className = 'alabaster-stats-row';
            var kSpan = document.createElement('span');
            kSpan.className = 'alabaster-stats-key';
            kSpan.textContent = rows[r].key;
            var vSpan = document.createElement('span');
            vSpan.className = 'alabaster-stats-val';
            var keyLower = rows[r].key.toLowerCase();
            if (keyLower === 'connection speed') {
              vSpan.innerHTML = '<span class="alabaster-stats-bar"><span class="alabaster-stats-bar-fill" style="width:100%;background:#59b3a3;"></span></span><span>' + rows[r].val + '</span>';
            } else if (keyLower === 'buffer health') {
              var fillPct = Math.max(8, Math.min(100, Math.round((bufHealthSec / 30) * 100)));
              vSpan.innerHTML = '<span class="alabaster-stats-bar"><span class="alabaster-stats-bar-fill" style="width:' + fillPct + '%;background:#f4b36c;"></span></span><span>' + rows[r].val + '</span>';
            } else {
              vSpan.textContent = rows[r].val;
            }
            rowDiv.appendChild(kSpan);
            rowDiv.appendChild(vSpan);
            statsBodyEl.appendChild(rowDiv);
          }
        };

        var setStatsOverlayState = function(open) {
          isStatsOpen = Boolean(open);
          if (statsIntervalId) {
            clearInterval(statsIntervalId);
            statsIntervalId = 0;
          }
          if (!statsOverlayEl) return;
          if (isStatsOpen) {
            statsTitleSpan.textContent = statsMenuLabelEl.textContent;
            statsOverlayEl.classList.add('is-visible');
            updateStatsOverlayContent();
            statsIntervalId = setInterval(updateStatsOverlayContent, 500);
          } else {
            statsOverlayEl.classList.remove('is-visible');
            if (statsBodyEl) statsBodyEl.innerHTML = '';
          }
        };

        statsCloseBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setStatsOverlayState(false);
        });

        statsForNerdsRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setSettingsPopupState(false);
          setStatsOverlayState(!isStatsOpen);
        });

        player.on('dispose', function() {
          if (statsIntervalId) clearInterval(statsIntervalId);
        });

        var repeatColorPresets = {
          pink: '#ff4d8d',
          blue: '#3ea6ff'
        };
        var savedRepeatColorMode = String(getStorageValue('repeat_color_mode') || '').trim().toLowerCase();
        if (savedRepeatColorMode !== 'pink' && savedRepeatColorMode !== 'blue' && savedRepeatColorMode !== 'custom') {
          savedRepeatColorMode = 'pink';
        }
        var savedRepeatCustomColor = String(getStorageValue('repeat_custom_color') || '').trim();
        if (!/^#[0-9a-fA-F]{6}$/.test(savedRepeatCustomColor)) {
          savedRepeatCustomColor = '#ff4d8d';
        }

        var repeatState = {
          active: false,
          start: 0,
          end: 5,
          colorMode: savedRepeatColorMode,
          customColor: savedRepeatCustomColor,
          lastJumpAt: 0,
          tickId: 0
        };
        window.Alabaster._repeatSection = repeatState;

        var getActiveRepeatColor = function() {
          if (repeatState.colorMode === 'blue') return repeatColorPresets.blue;
          if (repeatState.colorMode === 'custom') return repeatState.customColor || repeatColorPresets.pink;
          return repeatColorPresets.pink;
        };

        var getRepeatMediaDuration = function() {
          var vNode = getVideoElementNode();
          var d = Number(player.duration ? player.duration() : (vNode ? vNode.duration : 0));
          return (isFinite(d) && d > 0) ? d : 0;
        };

        var getRepeatCurrentTime = function() {
          var vNode = getVideoElementNode();
          var t = Number(player.currentTime ? player.currentTime() : (vNode ? vNode.currentTime : 0));
          return (isFinite(t) && t >= 0) ? t : 0;
        };

        var seekPlayerToRepeatTime = function(sec) {
          var vNode = getVideoElementNode();
          if (typeof player.currentTime === 'function') {
            player.currentTime(sec);
          } else if (vNode) {
            vNode.currentTime = sec;
          }
        };

        var repeatHeader = document.createElement('div');
        repeatHeader.className = 'alabaster-settings-subheader';
        var repeatBackBtn = document.createElement('div');
        repeatBackBtn.className = 'alabaster-settings-back-btn';
        repeatBackBtn.setAttribute('role', 'button');
        repeatBackBtn.tabIndex = 0;
        repeatBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var repeatSubTitle = document.createElement('span');
        repeatSubTitle.className = 'alabaster-settings-subtitle';
        repeatSubTitle.textContent = 'Repeat section';
        repeatHeader.appendChild(repeatBackBtn);
        repeatHeader.appendChild(repeatSubTitle);

        var repeatBody = document.createElement('div');
        repeatBody.className = 'alabaster-repeat-body';

        var repeatInputsRow = document.createElement('div');
        repeatInputsRow.className = 'alabaster-repeat-inputs-row';

        var repeatFromField = document.createElement('div');
        repeatFromField.className = 'alabaster-repeat-field';
        var repeatFromHeader = document.createElement('div');
        repeatFromHeader.className = 'alabaster-repeat-field-header';
        var repeatFromLabel = document.createElement('label');
        repeatFromLabel.className = 'alabaster-repeat-field-label';
        repeatFromLabel.textContent = 'From';
        var repeatFromNowBtn = document.createElement('button');
        repeatFromNowBtn.type = 'button';
        repeatFromNowBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark alabaster-repeat-now-btn';
        repeatFromNowBtn.textContent = 'Now';
        repeatFromHeader.appendChild(repeatFromLabel);
        repeatFromHeader.appendChild(repeatFromNowBtn);
        var repeatFromInput = document.createElement('input');
        repeatFromInput.type = 'text';
        repeatFromInput.className = 'alabaster-repeat-input';
        repeatFromInput.placeholder = '0:00';
        repeatFromField.appendChild(repeatFromHeader);
        repeatFromField.appendChild(repeatFromInput);

        var repeatToField = document.createElement('div');
        repeatToField.className = 'alabaster-repeat-field';
        var repeatToHeader = document.createElement('div');
        repeatToHeader.className = 'alabaster-repeat-field-header';
        var repeatToLabel = document.createElement('label');
        repeatToLabel.className = 'alabaster-repeat-field-label';
        repeatToLabel.textContent = 'To';
        var repeatToNowBtn = document.createElement('button');
        repeatToNowBtn.type = 'button';
        repeatToNowBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark alabaster-repeat-now-btn';
        repeatToNowBtn.textContent = 'Now';
        repeatToHeader.appendChild(repeatToLabel);
        repeatToHeader.appendChild(repeatToNowBtn);
        var repeatToInput = document.createElement('input');
        repeatToInput.type = 'text';
        repeatToInput.className = 'alabaster-repeat-input';
        repeatToInput.placeholder = '0:05';
        repeatToField.appendChild(repeatToHeader);
        repeatToField.appendChild(repeatToInput);

        repeatInputsRow.appendChild(repeatFromField);
        repeatInputsRow.appendChild(repeatToField);

        var repeatActionsRow = document.createElement('div');
        repeatActionsRow.className = 'alabaster-repeat-actions-row';

        var repeatApplyBtn = document.createElement('button');
        repeatApplyBtn.type = 'button';
        repeatApplyBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-light';
        repeatApplyBtn.textContent = 'Repeat';

        var repeatOffBtn = document.createElement('button');
        repeatOffBtn.type = 'button';
        repeatOffBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark';
        repeatOffBtn.textContent = 'Off';
        repeatOffBtn.disabled = true;

        repeatActionsRow.appendChild(repeatApplyBtn);
        repeatActionsRow.appendChild(repeatOffBtn);

        var repeatColorSection = document.createElement('div');
        repeatColorSection.className = 'alabaster-repeat-section';
        var repeatColorLabel = document.createElement('span');
        repeatColorLabel.className = 'alabaster-repeat-field-label';
        repeatColorLabel.textContent = 'Seekbar section color';

        var repeatColorRow = document.createElement('div');
        repeatColorRow.className = 'alabaster-repeat-color-row';

        var repeatPinkBtn = document.createElement('button');
        repeatPinkBtn.type = 'button';
        repeatPinkBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark alabaster-repeat-color-btn';
        repeatPinkBtn.innerHTML = '<span class="alabaster-repeat-color-swatch" style="background:#ff4d8d;"></span><span>Pink</span>';

        var repeatBlueBtn = document.createElement('button');
        repeatBlueBtn.type = 'button';
        repeatBlueBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark alabaster-repeat-color-btn';
        repeatBlueBtn.innerHTML = '<span class="alabaster-repeat-color-swatch" style="background:#3ea6ff;"></span><span>Blue</span>';

        var repeatCustomBtn = document.createElement('button');
        repeatCustomBtn.type = 'button';
        repeatCustomBtn.className = 'alabaster-repeat-btn alabaster-repeat-btn-dark alabaster-repeat-color-btn';
        var repeatCustomSwatch = document.createElement('span');
        repeatCustomSwatch.className = 'alabaster-repeat-color-swatch';
        repeatCustomSwatch.style.background = repeatState.customColor;
        var repeatCustomText = document.createElement('span');
        repeatCustomText.textContent = 'Custom';
        repeatCustomBtn.appendChild(repeatCustomSwatch);
        repeatCustomBtn.appendChild(repeatCustomText);

        var repeatColorPicker = document.createElement('input');
        repeatColorPicker.type = 'color';
        repeatColorPicker.className = 'alabaster-repeat-color-input';
        repeatColorPicker.value = repeatState.customColor;
        repeatColorPicker.setAttribute('aria-label', 'Custom color');

        repeatColorRow.appendChild(repeatPinkBtn);
        repeatColorRow.appendChild(repeatBlueBtn);
        repeatColorRow.appendChild(repeatCustomBtn);
        repeatColorSection.appendChild(repeatColorLabel);
        repeatColorSection.appendChild(repeatColorRow);
        repeatColorSection.appendChild(repeatColorPicker);

        repeatBody.appendChild(repeatInputsRow);
        repeatBody.appendChild(repeatActionsRow);
        repeatBody.appendChild(repeatColorSection);

        repeatPanel.appendChild(repeatHeader);
        repeatPanel.appendChild(repeatBody);

        var repeatOpenedFromBadge = false;
        var repeatSeekOverlay = null;
        var repeatSeekRange = null;
        var repeatSeekProgress = null;
        var repeatSeekCapStart = null;
        var repeatSeekCapEnd = null;
        var repeatSeekDot = null;
        var repeatBarText = null;

        var setupRepeatSeekOverlay = function() {
          var barElNode = player.controlBar && player.controlBar.el && player.controlBar.el();
          if (!barElNode) return null;
          var holder = barElNode.querySelector('.vjs-progress-holder');
          if (!holder) return null;
          if (!repeatSeekOverlay || repeatSeekOverlay.parentNode !== holder) {
            var existingOverlay = holder.querySelector('.alabaster-repeat-seek-overlay');
            if (existingOverlay && existingOverlay.parentNode) {
              existingOverlay.parentNode.removeChild(existingOverlay);
            }
            repeatSeekOverlay = document.createElement('div');
            repeatSeekOverlay.className = 'alabaster-repeat-seek-overlay';

            repeatSeekRange = document.createElement('div');
            repeatSeekRange.className = 'alabaster-repeat-seek-range';

            repeatSeekProgress = document.createElement('div');
            repeatSeekProgress.className = 'alabaster-repeat-seek-progress';

            repeatSeekCapStart = document.createElement('div');
            repeatSeekCapStart.className = 'alabaster-repeat-seek-cap alabaster-repeat-seek-cap-start';

            repeatSeekCapEnd = document.createElement('div');
            repeatSeekCapEnd.className = 'alabaster-repeat-seek-cap alabaster-repeat-seek-cap-end';

            repeatSeekDot = document.createElement('div');
            repeatSeekDot.className = 'alabaster-repeat-seek-dot';

            repeatSeekRange.appendChild(repeatSeekProgress);
            repeatSeekRange.appendChild(repeatSeekCapStart);
            repeatSeekRange.appendChild(repeatSeekCapEnd);
            repeatSeekOverlay.appendChild(repeatSeekRange);
            repeatSeekOverlay.appendChild(repeatSeekDot);
            holder.appendChild(repeatSeekOverlay);
          }
          return repeatSeekOverlay;
        };

        var setupRepeatBarBadge = function() {
          var barElNode = player.controlBar && player.controlBar.el && player.controlBar.el();
          if (!barElNode) return null;
          if (!repeatBarBadge) {
            repeatBarBadge = document.createElement('button');
            repeatBarBadge.type = 'button';
            repeatBarBadge.className = 'alabaster-repeat-bar-badge vjs-control vjs-button';
            repeatBarBadge.setAttribute('aria-label', 'Repeat section');
            repeatBarBadge.setAttribute('title', 'Repeat section');

            var iconWrap = document.createElement('span');
            iconWrap.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;pointer-events:none;';
            iconWrap.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>';

            repeatBarText = document.createElement('span');
            repeatBarText.style.cssText = 'pointer-events:none;';

            repeatBarBadge.appendChild(iconWrap);
            repeatBarBadge.appendChild(repeatBarText);

            ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
              repeatBarBadge.addEventListener(evName, function(evt) {
                evt.stopPropagation();
              }, false);
            });

            repeatBarBadge.addEventListener('click', function(evt) {
              evt.preventDefault();
              evt.stopPropagation();
              if (!isFsSettingsOpen) {
                setSettingsPopupState(true);
              }
              repeatOpenedFromBadge = true;
              syncRepeatPanelUI();
              showSettingsPanel(repeatPanel);
            });
          }
          positionCustomButtons();
          return repeatBarBadge;
        };

        syncRepeatIndicatorsUI = function() {
          var activeColor = getActiveRepeatColor();
          var dur = getRepeatMediaDuration();
          var cur = getRepeatCurrentTime();
          var overlay = setupRepeatSeekOverlay();
          setupRepeatBarBadge();

          if (repeatState.active && dur > 0 && repeatState.end > repeatState.start) {
            var startPct = Math.max(0, Math.min(100, (repeatState.start / dur) * 100));
            var endPct = Math.max(startPct, Math.min(100, (repeatState.end / dur) * 100));
            var widthPct = Math.max(0.4, endPct - startPct);
            var curPct = Math.max(0, Math.min(100, (cur / dur) * 100));
            var innerPct = 0;
            if (cur >= repeatState.end) innerPct = 100;
            else if (cur > repeatState.start) innerPct = ((cur - repeatState.start) / (repeatState.end - repeatState.start)) * 100;

            if (overlay) {
              overlay.style.setProperty('display', 'block', 'important');
              repeatSeekRange.style.left = startPct + '%';
              repeatSeekRange.style.width = widthPct + '%';
              repeatSeekRange.style.background = compat.hexToRgba(activeColor, 0.36);
              repeatSeekProgress.style.width = Math.max(0, Math.min(100, innerPct)) + '%';
              repeatSeekProgress.style.background = activeColor;
              repeatSeekCapStart.style.background = activeColor;
              repeatSeekCapEnd.style.background = activeColor;
              repeatSeekDot.style.left = curPct + '%';
              repeatSeekDot.style.background = activeColor;
            }

            var rangeLabel = compat.formatClock(repeatState.start) + ' - ' + compat.formatClock(repeatState.end);
            if (repeatBarBadge) {
              repeatBarBadge.style.setProperty('display', 'inline-flex', 'important');
              if (repeatBarText) repeatBarText.textContent = rangeLabel;
              if (typeof positionRecOpenBtn === 'function') positionRecOpenBtn();
            }
          } else {
            if (overlay) {
              overlay.style.setProperty('display', 'none', 'important');
            }
            if (repeatBarBadge) {
              repeatBarBadge.style.setProperty('display', 'none', 'important');
              if (typeof positionRecOpenBtn === 'function') positionRecOpenBtn();
            }
          }
        };

        var syncLoopSectionRowUI = function() {
          if (!loopSectionValueLabel) return;
          var statusText = 'Off';
          if (repeatState.active) {
            statusText = compat.formatClock(repeatState.start) + ' - ' + compat.formatClock(repeatState.end);
          } else if (typeof isLoopCurrentlyEnabled === 'function' && isLoopCurrentlyEnabled()) {
            statusText = 'On';
          }
          loopSectionValueLabel.textContent = statusText;
          loopSectionValueLabel.title = statusText;
        };

        var refreshRepeatInputsToCurrentTime = function() {
          if (repeatState.active) {
            repeatFromInput.value = compat.formatClock(repeatState.start);
            repeatToInput.value = compat.formatClock(repeatState.end);
          } else {
            var curWhole = Math.floor(getRepeatCurrentTime());
            var durWhole = Math.floor(getRepeatMediaDuration());
            var defStart = durWhole >= 5 ? Math.min(curWhole, Math.max(0, durWhole - 5)) : 0;
            var defEnd = durWhole >= 5 ? Math.min(durWhole, defStart + 10) : 5;
            if (durWhole >= 5 && defEnd - defStart < 5) {
              defEnd = durWhole;
              defStart = Math.max(0, defEnd - 5);
            }
            repeatFromInput.classList.remove('is-invalid');
            repeatToInput.classList.remove('is-invalid');
            repeatFromInput.value = compat.formatClock(defStart);
            repeatToInput.value = compat.formatClock(defEnd);
          }
        };

        var syncRepeatPanelUI = function() {
          var rangeText = repeatState.active
            ? (compat.formatClock(repeatState.start) + ' - ' + compat.formatClock(repeatState.end))
            : 'Off';
          repeatValueLabel.textContent = rangeText;
          repeatValueLabel.title = rangeText;

          var loopItemDisabled = Boolean(repeatState.active);
          loopMenuRow.classList.toggle('is-disabled', loopItemDisabled);
          loopMenuRow.setAttribute('aria-disabled', loopItemDisabled ? 'true' : 'false');
          loopMenuRow.tabIndex = loopItemDisabled ? -1 : 0;

          repeatApplyBtn.textContent = repeatState.active ? 'Update' : 'Repeat';
          repeatOffBtn.disabled = !repeatState.active;

          var colorChoices = [
            { btn: repeatPinkBtn, selected: repeatState.colorMode === 'pink' },
            { btn: repeatBlueBtn, selected: repeatState.colorMode === 'blue' },
            { btn: repeatCustomBtn, selected: repeatState.colorMode === 'custom' }
          ];
          for (var cIdx = 0; cIdx < colorChoices.length; cIdx++) {
            var cItem = colorChoices[cIdx];
            cItem.btn.classList.toggle('is-selected', cItem.selected);
            cItem.btn.style.setProperty('color', cItem.selected ? '#000000' : '#ffffff', 'important');
            var cSpans = cItem.btn.querySelectorAll('span:not(.alabaster-repeat-color-swatch)');
            for (var sIdx = 0; sIdx < cSpans.length; sIdx++) {
              cSpans[sIdx].style.setProperty('color', cItem.selected ? '#000000' : '#ffffff', 'important');
            }
          }

          repeatCustomSwatch.style.background = repeatState.customColor;
          repeatColorPicker.value = repeatState.customColor;

          syncLoopSectionRowUI();
          syncRepeatIndicatorsUI();
        };

        var setRepeatColorMode = function(mode, customHex) {
          if (mode === 'custom' && customHex && /^#[0-9a-fA-F]{6}$/.test(customHex)) {
            repeatState.customColor = customHex;
            setStorageValue('repeat_custom_color', customHex);
          }
          repeatState.colorMode = (mode === 'blue' || mode === 'custom') ? mode : 'pink';
          setStorageValue('repeat_color_mode', repeatState.colorMode);
          syncRepeatPanelUI();
        };

        var activateRepeatRange = function(rawStartSec, rawEndSec) {
          var dur = getRepeatMediaDuration();
          var maxSec = dur > 0 ? Math.floor(dur) : 0;
          if (maxSec < 5) {
            return false;
          }

          var s = Math.max(0, Math.min(maxSec, Math.floor(Number(rawStartSec) || 0)));
          var e = Math.max(0, Math.min(maxSec, Math.floor(Number(rawEndSec) || 0)));
          if (e < s) {
            var tmp = s;
            s = e;
            e = tmp;
          }
          if (e - s < 5) {
            if (s + 5 <= maxSec) {
              e = s + 5;
            } else {
              e = maxSec;
              s = Math.max(0, e - 5);
            }
          }

          repeatState.active = true;
          repeatState.start = s;
          repeatState.end = e;
          repeatState.lastJumpAt = compat.now();

          repeatFromInput.classList.remove('is-invalid');
          repeatToInput.classList.remove('is-invalid');
          repeatFromInput.value = compat.formatClock(s);
          repeatToInput.value = compat.formatClock(e);

          var cur = getRepeatCurrentTime();
          if (cur < s || cur >= e - 0.15) {
            seekPlayerToRepeatTime(s);
          }

          syncRepeatPanelUI();
          return true;
        };

        var disableRepeatSection = function() {
          repeatState.active = false;
          repeatFromInput.classList.remove('is-invalid');
          repeatToInput.classList.remove('is-invalid');
          syncRepeatPanelUI();
        };

        var applyRepeatFromInputs = function() {
          var rawFrom = String(repeatFromInput.value || '').trim();
          var rawTo = String(repeatToInput.value || '').trim();
          var startSec = NaN;
          var endSec = NaN;

          var rangeMatch = rawFrom.match(/^([\d:]+)\s*(?:-|–|to)\s*([\d:]+)$/i);
          if (rangeMatch) {
            startSec = compat.parseWholeClockText(rangeMatch[1]);
            endSec = compat.parseWholeClockText(rangeMatch[2]);
          } else {
            startSec = compat.parseWholeClockText(rawFrom);
            endSec = compat.parseWholeClockText(rawTo);
          }

          var fromBad = isNaN(startSec);
          var toBad = isNaN(endSec);
          repeatFromInput.classList.toggle('is-invalid', fromBad);
          repeatToInput.classList.toggle('is-invalid', toBad);
          if (fromBad || toBad) {
            return;
          }
          activateRepeatRange(startSec, endSec);
        };

        loopSectionMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          refreshSettingsUI();
          showSettingsPanel(loopPanel);
        });

        loopBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          showSettingsPanel(mainPanel);
        });

        repeatMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          repeatOpenedFromBadge = false;
          refreshRepeatInputsToCurrentTime();
          syncRepeatPanelUI();
          showSettingsPanel(repeatPanel);
        });

        repeatBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (repeatOpenedFromBadge) {
            repeatOpenedFromBadge = false;
            setSettingsPopupState(false);
          } else {
            showSettingsPanel(loopPanel);
          }
        });

        repeatFromNowBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var dur = getRepeatMediaDuration();
          var maxSec = dur > 0 ? Math.floor(dur) : 0;
          var curWhole = Math.max(0, Math.floor(getRepeatCurrentTime()));
          if (maxSec > 0) {
            curWhole = Math.min(maxSec, curWhole);
          }
          repeatFromInput.value = compat.formatClock(curWhole);
          repeatFromInput.classList.remove('is-invalid');
          if (repeatState.active && repeatState.end - curWhole >= 5) {
            activateRepeatRange(curWhole, repeatState.end);
          }
        });

        repeatToNowBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var dur = getRepeatMediaDuration();
          var maxSec = dur > 0 ? Math.floor(dur) : 0;
          var curWhole = Math.max(0, Math.floor(getRepeatCurrentTime()));
          if (maxSec > 0) {
            curWhole = Math.min(maxSec, curWhole);
          }
          repeatToInput.value = compat.formatClock(curWhole);
          repeatToInput.classList.remove('is-invalid');
          if (repeatState.active) {
            var parsedFrom = compat.parseWholeClockText(repeatFromInput.value);
            var startAnchor = !isNaN(parsedFrom) ? parsedFrom : repeatState.start;
            if (curWhole - startAnchor >= 5) {
              activateRepeatRange(startAnchor, curWhole);
            }
          }
        });

        repeatApplyBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          applyRepeatFromInputs();
        });

        repeatOffBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          disableRepeatSection();
        });

        [repeatFromInput, repeatToInput].forEach(function(inp) {
          ['keydown', 'keyup', 'keypress'].forEach(function(evName) {
            inp.addEventListener(evName, function(evt) {
              if (evt.key !== 'Escape') {
                evt.stopPropagation();
              }
            }, false);
          });
        });

        repeatFromInput.addEventListener('keydown', function(evt) {
          if (evt.key === 'Enter') {
            evt.preventDefault();
            applyRepeatFromInputs();
          }
        });

        repeatToInput.addEventListener('keydown', function(evt) {
          if (evt.key === 'Enter') {
            evt.preventDefault();
            applyRepeatFromInputs();
          }
        });

        repeatFromInput.addEventListener('input', function() {
          repeatFromInput.classList.remove('is-invalid');
        });

        repeatToInput.addEventListener('input', function() {
          repeatToInput.classList.remove('is-invalid');
        });

        repeatPinkBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setRepeatColorMode('pink');
        });

        repeatBlueBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setRepeatColorMode('blue');
        });

        repeatCustomBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setRepeatColorMode('custom', repeatState.customColor);
          repeatColorPicker.click();
        });

        repeatColorPicker.addEventListener('input', function(evt) {
          evt.stopPropagation();
          setRepeatColorMode('custom', repeatColorPicker.value);
        });

        repeatColorPicker.addEventListener('change', function(evt) {
          evt.stopPropagation();
          setRepeatColorMode('custom', repeatColorPicker.value);
        });

        var checkRepeatSectionTick = function() {
          if (!repeatState.active) return;
          syncRepeatIndicatorsUI();
          var vNode = getVideoElementNode();
          var isPausedNow = Boolean((typeof player.paused === 'function' && player.paused()) || (vNode && vNode.paused));
          if (isPausedNow) return;
          if (vNode && vNode.seeking) return;
          var cur = getRepeatCurrentTime();
          var now = compat.now();
          if (cur >= repeatState.end - 0.08 && (now - repeatState.lastJumpAt) >= 350) {
            repeatState.lastJumpAt = now;
            seekPlayerToRepeatTime(repeatState.start);
          }
        };

        repeatState.tickId = setInterval(checkRepeatSectionTick, 50);
        player.on('timeupdate', checkRepeatSectionTick);
        player.on('seeked', syncRepeatIndicatorsUI);
        player.on('seeking', syncRepeatIndicatorsUI);
        player.on('loadedmetadata', syncRepeatIndicatorsUI);
        player.on('durationchange', syncRepeatIndicatorsUI);
        player.on('dispose', function() {
          if (repeatState.tickId) {
            clearInterval(repeatState.tickId);
            repeatState.tickId = 0;
          }
          repeatState.active = false;
          if (window.Alabaster._repeatSection === repeatState) {
            window.Alabaster._repeatSection = null;
          }
        });

        var speedHeader = document.createElement('div');
        speedHeader.className = 'alabaster-settings-subheader';
        var speedBackBtn = document.createElement('div');
        speedBackBtn.className = 'alabaster-settings-back-btn';
        speedBackBtn.setAttribute('role', 'button');
        speedBackBtn.tabIndex = 0;
        speedBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var speedSubTitle = document.createElement('span');
        speedSubTitle.className = 'alabaster-settings-subtitle';
        speedSubTitle.textContent = 'Playback speed';
        speedHeader.appendChild(speedBackBtn);
        speedHeader.appendChild(speedSubTitle);

        var speedBody = document.createElement('div');
        speedBody.className = 'alabaster-speed-panel-body';

        var speedReadout = document.createElement('div');
        speedReadout.className = 'alabaster-speed-readout';
        speedReadout.textContent = '1.00x';

        var speedSliderRow = document.createElement('div');
        speedSliderRow.className = 'alabaster-speed-slider-row';

        var speedMinusBtn = document.createElement('div');
        speedMinusBtn.className = 'alabaster-speed-step-btn';
        speedMinusBtn.setAttribute('role', 'button');
        speedMinusBtn.tabIndex = 0;
        speedMinusBtn.textContent = '-';

        var speedRange = document.createElement('input');
        speedRange.type = 'range';
        speedRange.className = 'alabaster-speed-range';
        speedRange.min = '0.25';
        speedRange.max = '2';
        speedRange.step = '0.05';
        speedRange.value = '1';

        var speedPlusBtn = document.createElement('div');
        speedPlusBtn.className = 'alabaster-speed-step-btn';
        speedPlusBtn.setAttribute('role', 'button');
        speedPlusBtn.tabIndex = 0;
        speedPlusBtn.textContent = '+';

        speedSliderRow.appendChild(speedMinusBtn);
        speedSliderRow.appendChild(speedRange);
        speedSliderRow.appendChild(speedPlusBtn);

        var speedPresetsWrap = document.createElement('div');
        speedPresetsWrap.className = 'alabaster-speed-presets';
        var presetValues = [
          { val: 0.5, label: '0.5' },
          { val: 1.0, label: '1.0', sub: 'Normal' },
          { val: 1.25, label: '1.25' },
          { val: 1.5, label: '1.5' },
          { val: 2.0, label: '2.0' }
        ];
        var presetButtons = [];

        for (var pIdx = 0; pIdx < presetValues.length; pIdx++) {
          (function(preset) {
            var col = document.createElement('div');
            col.className = 'alabaster-speed-preset-col';
            var pill = document.createElement('div');
            pill.className = 'alabaster-speed-pill';
            pill.setAttribute('role', 'button');
            pill.tabIndex = 0;
            pill.textContent = preset.label;
            pill.setAttribute('data-rate', String(preset.val));
            pill.addEventListener('click', function(evt) {
              evt.preventDefault();
              evt.stopPropagation();
              applyPlaybackRate(preset.val);
            });
            col.appendChild(pill);
            if (preset.sub) {
              var subLbl = document.createElement('span');
              subLbl.className = 'alabaster-speed-pill-sub';
              subLbl.textContent = preset.sub;
              col.appendChild(subLbl);
            }
            speedPresetsWrap.appendChild(col);
            presetButtons.push({ btn: pill, val: preset.val });
          })(presetValues[pIdx]);
        }

        speedBody.appendChild(speedReadout);
        speedBody.appendChild(speedSliderRow);
        speedBody.appendChild(speedPresetsWrap);
        speedPanel.appendChild(speedHeader);
        speedPanel.appendChild(speedBody);

        var audioHeader = document.createElement('div');
        audioHeader.className = 'alabaster-settings-subheader';
        var audioBackBtn = document.createElement('div');
        audioBackBtn.className = 'alabaster-settings-back-btn';
        audioBackBtn.setAttribute('role', 'button');
        audioBackBtn.tabIndex = 0;
        audioBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var audioSubTitle = document.createElement('span');
        audioSubTitle.className = 'alabaster-settings-subtitle';
        audioSubTitle.textContent = 'Audio Effects';
        audioHeader.appendChild(audioBackBtn);
        audioHeader.appendChild(audioSubTitle);
        audioPanel.appendChild(audioHeader);

        var audioModes = [
          { key: 'boost', label: 'Boost' },
          { key: 'whisper', label: 'Whisper' },
          { key: 'normalize', label: 'Normalize' }
        ];
        var audioModeButtons = [];

        for (var aIdx = 0; aIdx < audioModes.length; aIdx++) {
          (function(mItem) {
            var optBtn = document.createElement('div');
            optBtn.className = 'alabaster-audio-option-item';
            optBtn.setAttribute('role', 'button');
            optBtn.tabIndex = 0;
            optBtn.innerHTML = [
              '<span class="alabaster-audio-check">',
              '  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#9e9e9e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">',
              '    <polyline points="20 6 9 17 4 12"></polyline>',
              '  </svg>',
              '</span>',
              '<span>' + mItem.label + '</span>'
            ].join('');
            optBtn.addEventListener('click', function(evt) {
              evt.preventDefault();
              evt.stopPropagation();
              toggleAudioOptionMode(mItem.key);
            });
            audioPanel.appendChild(optBtn);
            audioModeButtons.push({ btn: optBtn, key: mItem.key });
          })(audioModes[aIdx]);
        }

        var subtitlesHeader = document.createElement('div');
        subtitlesHeader.className = 'alabaster-settings-subheader';
        var subtitlesBackBtn = document.createElement('div');
        subtitlesBackBtn.className = 'alabaster-settings-back-btn';
        subtitlesBackBtn.setAttribute('role', 'button');
        subtitlesBackBtn.tabIndex = 0;
        subtitlesBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var subtitlesSubTitle = document.createElement('span');
        subtitlesSubTitle.className = 'alabaster-settings-subtitle';
        subtitlesSubTitle.textContent = 'Subtitles';
        subtitlesHeader.appendChild(subtitlesBackBtn);
        subtitlesHeader.appendChild(subtitlesSubTitle);
        subtitlesPanel.appendChild(subtitlesHeader);

        var subtitlesSettingsRow = document.createElement('div');
        subtitlesSettingsRow.className = 'alabaster-settings-item alabaster-subtitles-settings-row';
        subtitlesSettingsRow.setAttribute('role', 'button');
        subtitlesSettingsRow.tabIndex = 0;
        subtitlesSettingsRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <line x1="4" y1="21" x2="4" y2="14"></line>',
          '      <line x1="4" y1="10" x2="4" y2="3"></line>',
          '      <line x1="12" y1="21" x2="12" y2="12"></line>',
          '      <line x1="12" y1="8" x2="12" y2="3"></line>',
          '      <line x1="20" y1="21" x2="20" y2="16"></line>',
          '      <line x1="20" y1="12" x2="20" y2="3"></line>',
          '      <line x1="1" y1="14" x2="7" y2="14"></line>',
          '      <line x1="9" y1="8" x2="15" y2="8"></line>',
          '      <line x1="17" y1="16" x2="23" y2="16"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Subtitle settings</span>',
          '</div>',
          '<div class="alabaster-settings-item-right">',
          '  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
          '</div>'
        ].join('');
        subtitlesPanel.appendChild(subtitlesSettingsRow);

        var showTranscriptRow = document.createElement('div');
        showTranscriptRow.className = 'alabaster-settings-item alabaster-show-transcript-row';
        showTranscriptRow.setAttribute('role', 'button');
        showTranscriptRow.tabIndex = 0;
        showTranscriptRow.style.setProperty('display', 'none', 'important');
        showTranscriptRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>',
          '      <polyline points="14 2 14 8 20 8"></polyline>',
          '      <line x1="8" y1="13" x2="16" y2="13"></line>',
          '      <line x1="8" y1="17" x2="13" y2="17"></line>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Show transcript</span>',
          '</div>'
        ].join('');
        subtitlesPanel.appendChild(showTranscriptRow);

        var autoTranslateRow = document.createElement('div');
        autoTranslateRow.className = 'alabaster-settings-item alabaster-autotranslate-row';
        autoTranslateRow.setAttribute('role', 'button');
        autoTranslateRow.tabIndex = 0;
        autoTranslateRow.style.setProperty('display', 'none', 'important');
        autoTranslateRow.innerHTML = [
          '<div class="alabaster-settings-item-left">',
          '  <span class="alabaster-settings-icon">',
          '    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '      <path d="M5 8l6 6"></path>',
          '      <path d="M4 14l6-6 2-3"></path>',
          '      <path d="M2 5h12"></path>',
          '      <path d="M7 2h1"></path>',
          '      <path d="M22 22l-5-10-5 10"></path>',
          '      <path d="M14 18h6"></path>',
          '    </svg>',
          '  </span>',
          '  <span class="alabaster-settings-label">Auto-translate</span>',
          '</div>',
          '<div class="alabaster-settings-item-right">',
          '  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
          '</div>'
        ].join('');
        subtitlesPanel.appendChild(autoTranslateRow);

        var subtitlesListWrap = document.createElement('div');
        subtitlesPanel.appendChild(subtitlesListWrap);

        var transcriptAllCues = [];
        var transcriptRenderedCues = [];
        var transcriptItemNodes = [];
        var transcriptActiveIndex = -1;
        var transcriptLoadToken = 0;
        var transcriptActiveTrack = null;
        var transcriptActiveTrackSrc = '';
        var transcriptCanUseLyrics = false;
        var transcriptViewMode = 'transcript';
        var transcriptIsLyricsMode = false;
        var transcriptUserChoseMode = false;
        var transcriptIsLoading = false;
        var transcriptHideSubtitles = false;
        var transcriptSearchQuery = '';
        var transcriptUserScrollUntil = 0;
        var transcriptTempHiddenTracks = [];
        var transcriptShareSelectMode = false;
        var transcriptSelectedIndices = [];
        var MAX_LYRIC_SHARE_PARTS = 5;
        var lyricCardModalOpen = false;
        var lyricCardRenderToken = 0;
        var lyricCardExportUrl = '';
        var lyricCardExportIsObjUrl = false;
        var lyricCardExportName = 'lyrics.png';
        var cachedBrandLogoSvgText = null;

        var musicSearchState = {
          query: '',
          status: 'idle',
          data: null,
          promise: null
        };

        var getMusicSearchQueryTitle = function() {
          var freshMeta = metadataParser.read();
          var metaTitle = String(freshMeta.title || info.title || '').trim();
          if (metaTitle) return metaTitle;
          return String(document.title || '').replace(/\s*[\-–—\|]\s*poke(?:tube)?\s*$/i, '').trim();
        };

        var fetchMusicSearchInfo = function() {
          var queryTitle = getMusicSearchQueryTitle();
          if (!queryTitle) {
            musicSearchState.query = '';
            musicSearchState.status = 'not_found';
            musicSearchState.data = null;
            musicSearchState.promise = null;
            return Promise.resolve(null);
          }
          if (musicSearchState.query === queryTitle) {
            if (musicSearchState.status === 'found') {
              return Promise.resolve(musicSearchState.data);
            }
            if (musicSearchState.status === 'not_found') {
              return Promise.resolve(null);
            }
            if (musicSearchState.status === 'loading' && musicSearchState.promise) {
              return musicSearchState.promise;
            }
          }
          if (typeof window.fetch !== 'function') {
            musicSearchState.query = queryTitle;
            musicSearchState.status = 'not_found';
            musicSearchState.data = null;
            musicSearchState.promise = null;
            return Promise.resolve(null);
          }
          musicSearchState.query = queryTitle;
          musicSearchState.status = 'loading';
          musicSearchState.data = null;
          var reqTitle = queryTitle;
          var searchUrl = '/api/music/search?' + new URLSearchParams({ q: reqTitle }).toString();
          var p = window.fetch(searchUrl).then(function(resp) {
            if (!resp || resp.status === 404 || !resp.ok) return null;
            return resp.json().catch(function() { return null; });
          }).then(function(json) {
            if (musicSearchState.query !== reqTitle) return null;
            if (!json || typeof json !== 'object' || json.error || (!json.title && !json.artist)) {
              musicSearchState.status = 'not_found';
              musicSearchState.data = null;
              musicSearchState.promise = null;
              return null;
            }
            var songData = {
              title: String(json.title || '').trim(),
              artist: String(json.artist || '').trim(),
              artwork: String(json.artwork || '').trim(),
              albumcovercolor: String(json.albumcovercolor || '').trim()
            };
            musicSearchState.status = 'found';
            musicSearchState.data = songData;
            musicSearchState.promise = null;
            return songData;
          }).catch(function() {
            if (musicSearchState.query === reqTitle) {
              musicSearchState.status = 'not_found';
              musicSearchState.data = null;
              musicSearchState.promise = null;
            }
            return null;
          });
          musicSearchState.promise = p;
          return p;
        };

        var getActiveVerifiedSongData = function() {
          var queryTitle = getMusicSearchQueryTitle();
          if (
            musicSearchState.query === queryTitle &&
            musicSearchState.status === 'found' &&
            musicSearchState.data &&
            !musicSearchState.data.error
          ) {
            return musicSearchState.data;
          }
          return null;
        };

        fsTranscriptDrawer = document.createElement('aside');
        fsTranscriptDrawer.className = 'alabaster-fs-transcript-drawer';

        var fsTranscriptHeader = document.createElement('div');
        fsTranscriptHeader.className = 'alabaster-fs-desc-header';

        var fsTranscriptHeaderInfo = document.createElement('div');
        fsTranscriptHeaderInfo.className = 'alabaster-fs-desc-header-info';

        var fsTranscriptHeading = document.createElement('h3');
        fsTranscriptHeading.className = 'alabaster-fs-desc-heading';
        fsTranscriptHeading.textContent = 'Transcript';

        var fsTranscriptSub = document.createElement('p');
        fsTranscriptSub.className = 'alabaster-fs-comments-sub';
        fsTranscriptSub.style.display = 'none';

        fsTranscriptHeaderInfo.appendChild(fsTranscriptHeading);
        fsTranscriptHeaderInfo.appendChild(fsTranscriptSub);

        var fsTranscriptHeaderActions = document.createElement('div');
        fsTranscriptHeaderActions.className = 'alabaster-fs-transcript-header-actions';

        var fsTranscriptHideSubsLabel = document.createElement('label');
        fsTranscriptHideSubsLabel.className = 'alabaster-fs-transcript-hide-subs';

        var fsTranscriptHideSubsCheck = document.createElement('input');
        fsTranscriptHideSubsCheck.type = 'checkbox';
        fsTranscriptHideSubsCheck.className = 'alabaster-fs-transcript-hide-subs-check';
        fsTranscriptHideSubsCheck.checked = false;

        var fsTranscriptHideSubsText = document.createElement('span');
        fsTranscriptHideSubsText.textContent = 'Hide subtitles';

        fsTranscriptHideSubsLabel.appendChild(fsTranscriptHideSubsCheck);
        fsTranscriptHideSubsLabel.appendChild(fsTranscriptHideSubsText);

        var fsTranscriptClose = document.createElement('button');
        fsTranscriptClose.type = 'button';
        fsTranscriptClose.className = 'alabaster-fs-desc-close';
        fsTranscriptClose.setAttribute('aria-label', 'Close transcript');
        fsTranscriptClose.style.cssText = 'background:transparent;border:none;color:#aaaaaa;padding:0;border-radius:50%;cursor:pointer;transition:background 0.15s ease, color 0.15s ease;';
        fsTranscriptClose.addEventListener('mouseenter', function() {
          fsTranscriptClose.style.background = 'rgba(255, 255, 255, 0.12)';
          fsTranscriptClose.style.color = '#ffffff';
        });
        fsTranscriptClose.addEventListener('mouseleave', function() {
          fsTranscriptClose.style.background = 'transparent';
          fsTranscriptClose.style.color = '#aaaaaa';
        });
        fsTranscriptClose.innerHTML = [
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
          '  <line x1="18" y1="6" x2="6" y2="18"></line>',
          '  <line x1="6" y1="6" x2="18" y2="18"></line>',
          '</svg>'
        ].join('');

        fsTranscriptHeaderActions.appendChild(fsTranscriptHideSubsLabel);
        fsTranscriptHeaderActions.appendChild(fsTranscriptClose);

        fsTranscriptHeader.appendChild(fsTranscriptHeaderInfo);
        fsTranscriptHeader.appendChild(fsTranscriptHeaderActions);

        var fsTranscriptTabsWrap = document.createElement('div');
        fsTranscriptTabsWrap.className = 'alabaster-fs-transcript-tabs';
        fsTranscriptTabsWrap.setAttribute('role', 'tablist');

        var fsTranscriptLyricsTab = document.createElement('button');
        fsTranscriptLyricsTab.type = 'button';
        fsTranscriptLyricsTab.className = 'alabaster-fs-transcript-tab';
        fsTranscriptLyricsTab.setAttribute('role', 'tab');
        fsTranscriptLyricsTab.setAttribute('aria-selected', 'false');
        fsTranscriptLyricsTab.textContent = 'Lyrics';

        var fsTranscriptModeTab = document.createElement('button');
        fsTranscriptModeTab.type = 'button';
        fsTranscriptModeTab.className = 'alabaster-fs-transcript-tab';
        fsTranscriptModeTab.setAttribute('role', 'tab');
        fsTranscriptModeTab.setAttribute('aria-selected', 'false');
        fsTranscriptModeTab.textContent = 'Transcript';

        var fsTranscriptShareBtn = document.createElement('button');
        fsTranscriptShareBtn.type = 'button';
        fsTranscriptShareBtn.className = 'alabaster-fs-lyric-share-btn';
        fsTranscriptShareBtn.textContent = 'Share';

        fsTranscriptTabsWrap.appendChild(fsTranscriptLyricsTab);
        fsTranscriptTabsWrap.appendChild(fsTranscriptModeTab);
        fsTranscriptTabsWrap.appendChild(fsTranscriptShareBtn);

        var fsTranscriptSearchWrap = document.createElement('div');
        fsTranscriptSearchWrap.className = 'alabaster-fs-transcript-search-wrap';

        var fsTranscriptSearchBox = document.createElement('div');
        fsTranscriptSearchBox.className = 'alabaster-fs-transcript-search-box';

        var fsTranscriptSearchInput = document.createElement('input');
        fsTranscriptSearchInput.type = 'text';
        fsTranscriptSearchInput.className = 'alabaster-fs-transcript-search';
        fsTranscriptSearchInput.placeholder = 'Search transcript';
        fsTranscriptSearchInput.setAttribute('aria-label', 'Search transcript');

        var fsTranscriptSearchClear = document.createElement('button');
        fsTranscriptSearchClear.type = 'button';
        fsTranscriptSearchClear.className = 'alabaster-fs-transcript-search-clear';
        fsTranscriptSearchClear.setAttribute('aria-label', 'Clear search');
        fsTranscriptSearchClear.innerHTML = [
          '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">',
          '  <line x1="18" y1="6" x2="6" y2="18"></line>',
          '  <line x1="6" y1="6" x2="18" y2="18"></line>',
          '</svg>'
        ].join('');

        fsTranscriptSearchBox.appendChild(fsTranscriptSearchInput);
        fsTranscriptSearchBox.appendChild(fsTranscriptSearchClear);
        fsTranscriptSearchWrap.appendChild(fsTranscriptSearchBox);

        fsTranscriptBody = document.createElement('div');
        fsTranscriptBody.className = 'alabaster-fs-transcript-body';

        var fsTranscriptShareBar = document.createElement('div');
        fsTranscriptShareBar.className = 'alabaster-fs-lyric-share-bar';

        var fsTranscriptShareCount = document.createElement('span');
        fsTranscriptShareCount.className = 'alabaster-fs-lyric-share-count';
        fsTranscriptShareCount.textContent = 'Select up to 5 (0/5)';

        var fsTranscriptShareActions = document.createElement('div');
        fsTranscriptShareActions.className = 'alabaster-fs-lyric-share-actions';

        var fsTranscriptShareCancelBtn = document.createElement('button');
        fsTranscriptShareCancelBtn.type = 'button';
        fsTranscriptShareCancelBtn.className = 'alabaster-fs-lyric-share-cancel';
        fsTranscriptShareCancelBtn.textContent = 'Cancel';

        var fsTranscriptShareSubmitBtn = document.createElement('button');
        fsTranscriptShareSubmitBtn.type = 'button';
        fsTranscriptShareSubmitBtn.className = 'alabaster-fs-lyric-share-submit';
        fsTranscriptShareSubmitBtn.textContent = 'Share';
        fsTranscriptShareSubmitBtn.disabled = true;

        fsTranscriptShareActions.appendChild(fsTranscriptShareCancelBtn);
        fsTranscriptShareActions.appendChild(fsTranscriptShareSubmitBtn);
        fsTranscriptShareBar.appendChild(fsTranscriptShareCount);
        fsTranscriptShareBar.appendChild(fsTranscriptShareActions);

        fsTranscriptDrawer.appendChild(fsTranscriptHeader);
        fsTranscriptDrawer.appendChild(fsTranscriptTabsWrap);
        fsTranscriptDrawer.appendChild(fsTranscriptSearchWrap);
        fsTranscriptDrawer.appendChild(fsTranscriptBody);
        fsTranscriptDrawer.appendChild(fsTranscriptShareBar);
        rootEl.appendChild(fsTranscriptDrawer);

        var lyricCardBackdrop = document.createElement('div');
        lyricCardBackdrop.className = 'alabaster-lyric-card-backdrop';

        var lyricCardModal = document.createElement('div');
        lyricCardModal.className = 'alabaster-lyric-card-modal';
        lyricCardModal.setAttribute('role', 'dialog');
        lyricCardModal.setAttribute('aria-modal', 'true');
        lyricCardModal.setAttribute('aria-label', 'Share lyrics');

        var lyricCardHeader = document.createElement('div');
        lyricCardHeader.className = 'alabaster-lyric-card-header';

        var lyricCardTitleEl = document.createElement('h3');
        lyricCardTitleEl.className = 'alabaster-lyric-card-title';
        lyricCardTitleEl.textContent = 'Share lyrics';

        var lyricCardCloseBtn = document.createElement('button');
        lyricCardCloseBtn.type = 'button';
        lyricCardCloseBtn.className = 'alabaster-lyric-card-close';
        lyricCardCloseBtn.setAttribute('aria-label', 'Close');
        lyricCardCloseBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

        lyricCardHeader.appendChild(lyricCardTitleEl);
        lyricCardHeader.appendChild(lyricCardCloseBtn);

        var lyricCardStage = document.createElement('div');
        lyricCardStage.className = 'alabaster-lyric-card-stage';

        var lyricCardPreviewImg = document.createElement('img');
        lyricCardPreviewImg.className = 'alabaster-lyric-card-preview';
        lyricCardPreviewImg.alt = 'Lyrics card';

        var lyricCardStatusEl = document.createElement('div');
        lyricCardStatusEl.className = 'alabaster-lyric-card-status';
        lyricCardStatusEl.textContent = 'Generating card...';

        lyricCardStage.appendChild(lyricCardPreviewImg);
        lyricCardStage.appendChild(lyricCardStatusEl);

        var lyricCardFooter = document.createElement('div');
        lyricCardFooter.className = 'alabaster-lyric-card-footer';

        var lyricCardBackBtn = document.createElement('button');
        lyricCardBackBtn.type = 'button';
        lyricCardBackBtn.className = 'alabaster-lyric-card-back';
        lyricCardBackBtn.textContent = 'Back';

        var lyricCardDownloadBtn = document.createElement('button');
        lyricCardDownloadBtn.type = 'button';
        lyricCardDownloadBtn.className = 'alabaster-lyric-card-download';
        lyricCardDownloadBtn.textContent = 'Download PNG';
        lyricCardDownloadBtn.disabled = true;

        lyricCardFooter.appendChild(lyricCardBackBtn);
        lyricCardFooter.appendChild(lyricCardDownloadBtn);

        lyricCardModal.appendChild(lyricCardHeader);
        lyricCardModal.appendChild(lyricCardStage);
        lyricCardModal.appendChild(lyricCardFooter);
        lyricCardBackdrop.appendChild(lyricCardModal);
        rootEl.appendChild(lyricCardBackdrop);

        updateLyricCardStageBounds = function() {
          if (!rootEl || !lyricCardStage || !lyricCardPreviewImg) return;
          var pH = rootEl.clientHeight || 420;
          var maxStageH = Math.max(110, pH - 134);
          lyricCardStage.style.maxHeight = maxStageH + 'px';
          lyricCardPreviewImg.style.maxHeight = maxStageH + 'px';
        };

        var revokeLyricCardExportUrl = function() {
          if (lyricCardExportIsObjUrl && lyricCardExportUrl) {
            try { URL.revokeObjectURL(lyricCardExportUrl); } catch (_) {}
          }
          lyricCardExportUrl = '';
          lyricCardExportIsObjUrl = false;
        };

        var readThemeColorFromMeta = function() {
          var metas = document.querySelectorAll('meta[name="theme-color"]');
          var fallback = '';
          for (var i = 0; i < metas.length; i++) {
            var m = metas[i];
            var content = (m && m.content) ? m.content.trim() : '';
            if (!content) continue;
            var mediaAttr = m.getAttribute('media');
            if (mediaAttr && window.matchMedia) {
              try {
                if (window.matchMedia(mediaAttr).matches) return content;
              } catch (_) {}
              if (!fallback) fallback = content;
            } else {
              return content;
            }
          }
          return fallback || '#181818';
        };

        var parseCssColorToRgb = function(colorStr) {
          var raw = String(colorStr || '').trim();
          if (!raw) return { r: 24, g: 24, b: 24, css: '#181818' };
          var hexMatch = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
          if (hexMatch) {
            var h = hexMatch[1];
            if (h.length === 3 || h.length === 4) {
              var hex6 = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
              return {
                r: parseInt(hex6.slice(0, 2), 16),
                g: parseInt(hex6.slice(2, 4), 16),
                b: parseInt(hex6.slice(4, 6), 16),
                css: '#' + hex6
              };
            }
            return {
              r: parseInt(h.slice(0, 2), 16),
              g: parseInt(h.slice(2, 4), 16),
              b: parseInt(h.slice(4, 6), 16),
              css: '#' + h.slice(0, 6)
            };
          }
          var rgbMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
          if (rgbMatch) {
            var rr = Math.max(0, Math.min(255, Math.round(parseFloat(rgbMatch[1]))));
            var gg = Math.max(0, Math.min(255, Math.round(parseFloat(rgbMatch[2]))));
            var bb = Math.max(0, Math.min(255, Math.round(parseFloat(rgbMatch[3]))));
            return { r: rr, g: gg, b: bb, css: 'rgb(' + rr + ', ' + gg + ', ' + bb + ')' };
          }
          try {
            var c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#181818';
            ctx.fillStyle = raw;
            ctx.fillRect(0, 0, 1, 1);
            var d = ctx.getImageData(0, 0, 1, 1).data;
            c.width = 0;
            c.height = 0;
            return { r: d[0], g: d[1], b: d[2], css: 'rgb(' + d[0] + ', ' + d[1] + ', ' + d[2] + ')' };
          } catch (_) {}
          return { r: 24, g: 24, b: 24, css: '#181818' };
        };

        var isColorDark = function(rgb) {
          var toLinear = function(v) {
            var s = v / 255;
            return s <= 0.03928 ? (s / 12.92) : Math.pow((s + 0.055) / 1.055, 2.4);
          };
          var lum = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
          return lum <= 0.30;
        };

        var drawRoundedRectPath = function(ctx, x, y, w, h, r) {
          var rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.lineTo(x + w - rad, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
          ctx.lineTo(x + w, y + h - rad);
          ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
          ctx.lineTo(x + rad, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
          ctx.lineTo(x, y + rad);
          ctx.quadraticCurveTo(x, y, x + rad, y);
          ctx.closePath();
        };

        var wrapCardLines = function(ctx, text, maxW) {
          var paragraphs = String(text || '').split('\n');
          var wrapped = [];
          for (var p = 0; p < paragraphs.length; p++) {
            var para = paragraphs[p].trim();
            if (!para) continue;
            var words = para.split(/\s+/);
            var current = '';
            for (var w = 0; w < words.length; w++) {
              var word = words[w];
              var test = current ? (current + ' ' + word) : word;
              if (ctx.measureText(test).width <= maxW) {
                current = test;
              } else {
                if (current) wrapped.push(current);
                if (ctx.measureText(word).width <= maxW) {
                  current = word;
                } else {
                  var chunk = '';
                  for (var c = 0; c < word.length; c++) {
                    var nextChunk = chunk + word.charAt(c);
                    if (chunk && ctx.measureText(nextChunk).width > maxW) {
                      wrapped.push(chunk);
                      chunk = word.charAt(c);
                    } else {
                      chunk = nextChunk;
                    }
                  }
                  current = chunk;
                }
              }
            }
            if (current) wrapped.push(current);
          }
          return wrapped;
        };

        var truncateCardLine = function(ctx, text, maxW) {
          var str = String(text || '').trim();
          if (!str) return '';
          if (ctx.measureText(str).width <= maxW) return str;
          var ellipsis = '\u2026';
          var out = str;
          while (out.length > 1 && ctx.measureText(out + ellipsis).width > maxW) {
            out = out.slice(0, -1);
          }
          return out.trim() + ellipsis;
        };

        var wrapCardLinesClamped = function(ctx, text, maxW, maxLines) {
          var lines = wrapCardLines(ctx, text, maxW);
          if (lines.length <= maxLines) return lines;
          var clipped = lines.slice(0, maxLines);
          var lastIdx = maxLines - 1;
          clipped[lastIdx] = truncateCardLine(ctx, clipped[lastIdx] + ' ' + lines.slice(maxLines).join(' '), maxW);
          return clipped;
        };

        var verifyDrawableClean = function(source, w, h) {
          if (!source || !w || !h) return false;
          try {
            var sc = document.createElement('canvas');
            sc.width = 2;
            sc.height = 2;
            var sctx = sc.getContext('2d');
            sctx.drawImage(source, 0, 0, 2, 2);
            sctx.getImageData(0, 0, 1, 1);
            sc.width = 0;
            sc.height = 0;
            return true;
          } catch (_) {
            return false;
          }
        };

        var computeThumbnailSquareCrop = function(source, nw, nh) {
          var cropY = 0;
          var cropH = nh;
          var ratio = nw / Math.max(1, nh);
          if (ratio >= 1.25 && ratio <= 1.42 && nh >= 48) {
            try {
              var sc = document.createElement('canvas');
              var sw = Math.min(160, nw);
              var sh = Math.min(120, nh);
              sc.width = sw;
              sc.height = sh;
              var sctx = sc.getContext('2d', { willReadFrequently: true });
              sctx.drawImage(source, 0, 0, sw, sh);
              var topData = sctx.getImageData(0, Math.floor(sh * 0.04), sw, 1).data;
              var botData = sctx.getImageData(0, Math.floor(sh * 0.96), sw, 1).data;
              var darkCount = 0;
              var samples = 0;
              for (var x = 0; x < sw; x += 2) {
                var off = x * 4;
                samples += 2;
                if (topData[off] < 16 && topData[off + 1] < 16 && topData[off + 2] < 16) darkCount++;
                if (botData[off] < 16 && botData[off + 1] < 16 && botData[off + 2] < 16) darkCount++;
              }
              sc.width = 0;
              sc.height = 0;
              if (samples > 0 && (darkCount / samples) >= 0.9) {
                cropY = Math.round(nh * 0.125);
                cropH = Math.max(1, nh - cropY * 2);
              }
            } catch (_) {}
          }
          var sSize = Math.min(nw, cropH);
          var sx = Math.round((nw - sSize) * 0.5);
          var sy = Math.round(cropY + (cropH - sSize) * 0.5);
          return { sx: sx, sy: sy, sSize: sSize };
        };

        var isSameOriginUrl = function(url) {
          try {
            var parsed = new URL(url, window.location.href);
            return parsed.origin === window.location.origin;
          } catch (_) {
            return String(url || '').indexOf('/') === 0;
          }
        };

        var loadSafeImageFromUrl = function(url, rejectTinyPlaceholder) {
          return new Promise(function(resolve) {
            if (!url) return resolve(null);
            var sameOrigin = isSameOriginUrl(url);
            var tryFetchBlobFallback = function() {
              if (typeof window.fetch !== 'function') return resolve(null);
              var fetchOpts = sameOrigin ? { credentials: 'same-origin' } : { mode: 'cors' };
              window.fetch(url, fetchOpts).then(function(resp) {
                if (!resp || !resp.ok) return null;
                return resp.blob();
              }).then(function(blob) {
                if (!blob) return resolve(null);
                var objUrl = URL.createObjectURL(blob);
                var bImg = new Image();
                bImg.onload = function() {
                  URL.revokeObjectURL(objUrl);
                  if (rejectTinyPlaceholder && bImg.naturalWidth === 120 && bImg.naturalHeight === 90) {
                    return resolve(null);
                  }
                  if (verifyDrawableClean(bImg, bImg.naturalWidth, bImg.naturalHeight)) {
                    resolve(bImg);
                  } else {
                    resolve(null);
                  }
                };
                bImg.onerror = function() {
                  URL.revokeObjectURL(objUrl);
                  resolve(null);
                };
                bImg.src = objUrl;
              }).catch(function() {
                resolve(null);
              });
            };

            var img = new Image();
            if (!sameOrigin) {
              img.crossOrigin = 'anonymous';
            }
            img.onload = function() {
              if (rejectTinyPlaceholder && img.naturalWidth === 120 && img.naturalHeight === 90) {
                return resolve(null);
              }
              if (verifyDrawableClean(img, img.naturalWidth, img.naturalHeight)) {
                resolve(img);
              } else {
                tryFetchBlobFallback();
              }
            };
            img.onerror = function() {
              tryFetchBlobFallback();
            };
            img.src = url;
          });
        };

        var loadCardArtwork = function(artworkUrl) {
          var artUrl = String(artworkUrl || '').trim();
          if (!artUrl) return Promise.resolve(null);
          return loadSafeImageFromUrl(artUrl, false).then(function(img) {
            if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
              var crop = computeThumbnailSquareCrop(img, img.naturalWidth, img.naturalHeight);
              return {
                img: img,
                sx: crop.sx,
                sy: crop.sy,
                sSize: crop.sSize,
                tempCanvas: null
              };
            }
            return null;
          });
        };

        var prepareBrandLogoSvg = function(svgText) {
          var natW = 0;
          var natH = 0;
          try {
            var parser = new DOMParser();
            var doc = parser.parseFromString(svgText, 'image/svg+xml');
            var svgEl = doc && doc.documentElement && doc.documentElement.tagName && doc.documentElement.tagName.toLowerCase() === 'svg'
              ? doc.documentElement
              : null;
            if (svgEl) {
              var vb = (svgEl.getAttribute('viewBox') || '').trim();
              if (vb) {
                var vbParts = vb.split(/[\s,]+/).map(parseFloat);
                if (vbParts.length === 4 && isFinite(vbParts[2]) && isFinite(vbParts[3]) && vbParts[2] > 0 && vbParts[3] > 0) {
                  natW = vbParts[2];
                  natH = vbParts[3];
                }
              }
              if (!natW || !natH) {
                var rawW = String(svgEl.getAttribute('width') || '');
                var rawH = String(svgEl.getAttribute('height') || '');
                var pW = rawW.indexOf('%') === -1 ? parseFloat(rawW) : NaN;
                var pH = rawH.indexOf('%') === -1 ? parseFloat(rawH) : NaN;
                if (isFinite(pW) && pW > 0 && isFinite(pH) && pH > 0) {
                  natW = pW;
                  natH = pH;
                }
              }
              var aspect = (natW > 0 && natH > 0) ? (natW / natH) : 3.2;
              var renderH = 140;
              var renderW = Math.max(40, Math.round(renderH * aspect));
              if (!svgEl.getAttribute('xmlns')) {
                svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
              }
              if (!vb && natW > 0 && natH > 0) {
                svgEl.setAttribute('viewBox', '0 0 ' + natW + ' ' + natH);
              }
              svgEl.setAttribute('width', String(renderW));
              svgEl.setAttribute('height', String(renderH));
              var serializer = new XMLSerializer();
              return {
                svg: serializer.serializeToString(svgEl),
                w: renderW,
                h: renderH
              };
            }
          } catch (_) {}
          return { svg: svgText, w: 320, h: 100 };
        };

        var detectLogoMonochrome = function(img, w, h) {
          try {
            var sc = document.createElement('canvas');
            sc.width = w;
            sc.height = h;
            var sctx = sc.getContext('2d', { willReadFrequently: true });
            sctx.drawImage(img, 0, 0, w, h);
            var data = sctx.getImageData(0, 0, w, h).data;
            sc.width = 0;
            sc.height = 0;
            var opaqueCount = 0;
            var coloredCount = 0;
            var minLum = 255;
            var maxLum = 0;
            for (var i = 0; i < data.length; i += 8) {
              var a = data[i + 3];
              if (a < 100) continue;
              var r = data[i];
              var g = data[i + 1];
              var b = data[i + 2];
              opaqueCount++;
              var maxC = Math.max(r, g, b);
              var minC = Math.min(r, g, b);
              if (maxC - minC >= 28) {
                coloredCount++;
              }
              var l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
              if (l < minLum) minLum = l;
              if (l > maxLum) maxLum = l;
            }
            if (opaqueCount === 0) return false;
            return (coloredCount / opaqueCount) < 0.08 && (maxLum - minLum) < 60;
          } catch (_) {
            return false;
          }
        };

        var fetchBrandLogoSvgText = function() {
          if (cachedBrandLogoSvgText !== null) {
            return Promise.resolve(cachedBrandLogoSvgText);
          }
          if (typeof window.fetch !== 'function') {
            return Promise.resolve('');
          }
          var tryUrl = function(url) {
            return window.fetch(url).then(function(resp) {
              if (!resp || !resp.ok) return '';
              return resp.text();
            }).catch(function() {
              return '';
            });
          };
          return tryUrl('css/logo-poke.svg?v=78').then(function(txt) {
            if (txt && txt.indexOf('<svg') !== -1) {
              cachedBrandLogoSvgText = txt;
              return txt;
            }
            return tryUrl('/css/logo-poke.svg?v=78').then(function(txt2) {
              if (txt2 && txt2.indexOf('<svg') !== -1) {
                cachedBrandLogoSvgText = txt2;
                return txt2;
              }
              return '';
            });
          });
        };

        var loadBrandLogoForCard = function() {
          return fetchBrandLogoSvgText().then(function(svgText) {
            if (!svgText) return null;
            var prepared = prepareBrandLogoSvg(svgText);
            return new Promise(function(resolve) {
              var img = new Image();
              img.onload = function() {
                var w = img.naturalWidth || prepared.w || 320;
                var h = img.naturalHeight || prepared.h || 100;
                if (!verifyDrawableClean(img, w, h)) {
                  return resolve(null);
                }
                var isMono = detectLogoMonochrome(img, Math.min(240, w), Math.min(120, h));
                resolve({
                  img: img,
                  natW: w,
                  natH: h,
                  isMonochrome: isMono
                });
              };
              img.onerror = function() {
                resolve(null);
              };
              img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(prepared.svg);
            });
          });
        };

        var renderLyricShareCardPng = function(selectedLines, songData) {
          if (!songData || songData.error) {
            return Promise.resolve(null);
          }
          var cardTitle = String(songData.title || '').trim() || 'Lyrics';
          var cardAuthor = String(songData.artist || '').trim();
          var cleanFileTitle = cardTitle.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() || 'Lyrics';

          var rawTheme = (songData && typeof songData.albumcovercolor === 'string' && songData.albumcovercolor.trim())
            ? songData.albumcovercolor.trim()
            : readThemeColorFromMeta();
          var themeRgb = parseCssColorToRgb(rawTheme);
          var darkBg = isColorDark(themeRgb);
          var primaryTextColor = darkBg ? '#ffffff' : '#000000';
          var secondaryTextColor = darkBg ? 'rgba(255, 255, 255, 0.78)' : 'rgba(0, 0, 0, 0.72)';
          var dividerColor = darkBg ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.16)';
          var placeholderFill = darkBg ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)';

          var waitFontPromise = (document.fonts && typeof document.fonts.load === 'function')
            ? Promise.race([
                Promise.all([
                  document.fonts.load('700 68px "poketube flex"').catch(function() {}),
                  document.fonts.load('600 42px "poketube flex"').catch(function() {}),
                  document.fonts.load('500 38px "poketube flex"').catch(function() {})
                ]),
                new Promise(function(resolve) { setTimeout(resolve, 450); })
              ])
            : Promise.resolve();

          return Promise.all([waitFontPromise, loadCardArtwork(songData.artwork), loadBrandLogoForCard()]).then(function(assets) {
            var thumbObj = assets[1];
            var logoObj = assets[2];

            var W = 1080;
            var padX = 56;
            var padTop = 44;
            var padBottom = 46;
            var thumbSize = 172;
            var thumbRadius = 16;
            var headerGap = 40;
            var headerTextX = padX + thumbSize + headerGap;
            var headerTextMaxW = W - padX - headerTextX;
            var fontStack = '"poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif';

            var measureCanvas = document.createElement('canvas');
            measureCanvas.width = W;
            measureCanvas.height = 100;
            var mCtx = measureCanvas.getContext('2d');

            var titleFontSize = 42;
            var titleLineH = 52;
            mCtx.font = '600 ' + titleFontSize + 'px ' + fontStack;
            var titleLines = wrapCardLinesClamped(mCtx, cardTitle, headerTextMaxW, 2);

            var authorFontSize = 38;
            var authorLineH = 46;
            mCtx.font = '500 ' + authorFontSize + 'px ' + fontStack;
            var authorLine = cardAuthor ? truncateCardLine(mCtx, cardAuthor, headerTextMaxW) : '';

            var dividerY = padTop + thumbSize + 38;
            var lyricsStartY = dividerY + 52;
            var lyricsMaxW = W - padX * 2;

            var computeWrappedBlocks = function(fontSize) {
              mCtx.font = '700 ' + fontSize + 'px ' + fontStack;
              var blocks = [];
              var totalLines = 0;
              for (var i = 0; i < selectedLines.length; i++) {
                var wrapped = wrapCardLines(mCtx, selectedLines[i], lyricsMaxW);
                if (wrapped.length > 0) {
                  blocks.push(wrapped);
                  totalLines += wrapped.length;
                }
              }
              return { blocks: blocks, totalLines: totalLines };
            };

            var lyricFontSize = 68;
            var wrappedRes = computeWrappedBlocks(lyricFontSize);
            if (wrappedRes.totalLines > 16) {
              lyricFontSize = 44;
              wrappedRes = computeWrappedBlocks(lyricFontSize);
            } else if (wrappedRes.totalLines > 12) {
              lyricFontSize = 50;
              wrappedRes = computeWrappedBlocks(lyricFontSize);
            } else if (wrappedRes.totalLines > 8) {
              lyricFontSize = 58;
              wrappedRes = computeWrappedBlocks(lyricFontSize);
            }

            measureCanvas.width = 0;
            measureCanvas.height = 0;

            var lyricLineH = Math.round(lyricFontSize * 1.24);
            var lyricBlockGap = Math.round(lyricFontSize * 0.56);
            var lyricsTotalH = 0;
            for (var b = 0; b < wrappedRes.blocks.length; b++) {
              lyricsTotalH += wrappedRes.blocks[b].length * lyricLineH;
              if (b < wrappedRes.blocks.length - 1) {
                lyricsTotalH += lyricBlockGap;
              }
            }

            var logoDrawH = 0;
            var logoDrawW = 0;
            if (logoObj && logoObj.natW > 0 && logoObj.natH > 0) {
              logoDrawH = 52;
              logoDrawW = Math.round(logoDrawH * (logoObj.natW / logoObj.natH));
              if (logoDrawW > 360) {
                logoDrawW = 360;
                logoDrawH = Math.max(24, Math.round(logoDrawW * (logoObj.natH / logoObj.natW)));
              }
            }

            var lyricsBottomY = lyricsStartY + lyricsTotalH;
            var logoGap = logoDrawH > 0 ? Math.round(Math.max(46, Math.min(64, lyricFontSize * 0.85))) : 0;
            var H = Math.round(lyricsBottomY + logoGap + logoDrawH + padBottom);
            var logoY = H - padBottom - logoDrawH;

            var cardCanvas = document.createElement('canvas');
            cardCanvas.width = W;
            cardCanvas.height = H;
            var ctx = cardCanvas.getContext('2d');

            ctx.fillStyle = themeRgb.css;
            ctx.fillRect(0, 0, W, H);

            ctx.save();
            drawRoundedRectPath(ctx, padX, padTop, thumbSize, thumbSize, thumbRadius);
            ctx.clip();
            ctx.fillStyle = placeholderFill;
            ctx.fillRect(padX, padTop, thumbSize, thumbSize);
            if (thumbObj && thumbObj.img) {
              try {
                ctx.drawImage(thumbObj.img, thumbObj.sx, thumbObj.sy, thumbObj.sSize, thumbObj.sSize, padX, padTop, thumbSize, thumbSize);
              } catch (_) {}
            }
            ctx.restore();

            if (thumbObj && thumbObj.tempCanvas) {
              thumbObj.tempCanvas.width = 0;
              thumbObj.tempCanvas.height = 0;
            }

            var headerBlockH = titleLines.length * titleLineH + (authorLine ? (12 + authorLineH) : 0);
            var headerTextY = Math.max(padTop + 4, padTop + Math.round((thumbSize - headerBlockH) * 0.5));

            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.font = '600 ' + titleFontSize + 'px ' + fontStack;
            ctx.fillStyle = primaryTextColor;
            for (var t = 0; t < titleLines.length; t++) {
              ctx.fillText(titleLines[t], headerTextX, headerTextY + t * titleLineH);
            }

            if (authorLine) {
              ctx.font = '500 ' + authorFontSize + 'px ' + fontStack;
              ctx.fillStyle = secondaryTextColor;
              ctx.fillText(authorLine, headerTextX, headerTextY + titleLines.length * titleLineH + 12);
            }

            ctx.fillStyle = dividerColor;
            ctx.fillRect(padX, dividerY, W - padX * 2, 2);

            ctx.font = '700 ' + lyricFontSize + 'px ' + fontStack;
            ctx.fillStyle = primaryTextColor;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';

            var curY = lyricsStartY;
            for (var bi = 0; bi < wrappedRes.blocks.length; bi++) {
              var blk = wrappedRes.blocks[bi];
              for (var li = 0; li < blk.length; li++) {
                ctx.fillText(blk[li], padX, curY);
                curY += lyricLineH;
              }
              curY += lyricBlockGap;
            }

            if (logoObj && logoObj.img && logoDrawW > 0 && logoDrawH > 0) {
              ctx.save();
              if (logoObj.isMonochrome) {
                var tintCanvas = document.createElement('canvas');
                tintCanvas.width = logoDrawW * 2;
                tintCanvas.height = logoDrawH * 2;
                var tCtx = tintCanvas.getContext('2d');
                tCtx.drawImage(logoObj.img, 0, 0, tintCanvas.width, tintCanvas.height);
                tCtx.globalCompositeOperation = 'source-in';
                tCtx.fillStyle = primaryTextColor;
                tCtx.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
                ctx.globalAlpha = 0.85;
                ctx.drawImage(tintCanvas, padX, logoY, logoDrawW, logoDrawH);
                tintCanvas.width = 0;
                tintCanvas.height = 0;
              } else {
                ctx.globalAlpha = 0.95;
                ctx.drawImage(logoObj.img, padX, logoY, logoDrawW, logoDrawH);
              }
              ctx.restore();
            }

            var fileName = cleanFileTitle + ' - lyrics.png';

            return new Promise(function(resolve) {
              if (typeof cardCanvas.toBlob === 'function') {
                cardCanvas.toBlob(function(blob) {
                  cardCanvas.width = 0;
                  cardCanvas.height = 0;
                  if (blob) {
                    resolve({
                      url: URL.createObjectURL(blob),
                      isObjectUrl: true,
                      fileName: fileName
                    });
                  } else {
                    resolve(null);
                  }
                }, 'image/png');
              } else {
                var dataUrl = '';
                try {
                  dataUrl = cardCanvas.toDataURL('image/png');
                } catch (_) {}
                cardCanvas.width = 0;
                cardCanvas.height = 0;
                resolve(dataUrl ? { url: dataUrl, isObjectUrl: false, fileName: fileName } : null);
              }
            });
          });
        };

        var syncLyricShareUI = function() {
          var activeSong = getActiveVerifiedSongData();
          var canShareLyrics = Boolean(
            transcriptCanUseLyrics &&
            activeSong &&
            transcriptIsLyricsMode &&
            !transcriptIsLoading &&
            transcriptRenderedCues.length > 0
          );
          if (!canShareLyrics && transcriptShareSelectMode) {
            transcriptShareSelectMode = false;
            transcriptSelectedIndices = [];
          }

          fsTranscriptShareBtn.classList.toggle('is-visible', canShareLyrics && !transcriptShareSelectMode);
          fsTranscriptDrawer.classList.toggle('is-lyric-selecting', canShareLyrics && transcriptShareSelectMode);

          var selCount = transcriptSelectedIndices.length;
          var limitHit = selCount >= MAX_LYRIC_SHARE_PARTS;

          if (selCount === 0) {
            fsTranscriptShareCount.textContent = 'Select up to ' + MAX_LYRIC_SHARE_PARTS + ' (0/' + MAX_LYRIC_SHARE_PARTS + ')';
          } else {
            fsTranscriptShareCount.textContent = selCount + ' / ' + MAX_LYRIC_SHARE_PARTS + ' selected';
          }
          fsTranscriptShareSubmitBtn.disabled = selCount === 0 || !activeSong;

          if (transcriptIsLyricsMode) {
            for (var i = 0; i < transcriptItemNodes.length; i++) {
              var node = transcriptItemNodes[i];
              if (!node) continue;
              var isSel = transcriptShareSelectMode && transcriptSelectedIndices.indexOf(i) !== -1;
              node.classList.toggle('is-selected', isSel);
              node.classList.toggle('is-limit-reached', Boolean(transcriptShareSelectMode && limitHit && !isSel));
            }
          }
        };

        var setLyricSelectMode = function(active) {
          var activeSong = getActiveVerifiedSongData();
          var enable = Boolean(
            active &&
            transcriptCanUseLyrics &&
            activeSong &&
            transcriptIsLyricsMode &&
            !transcriptIsLoading &&
            transcriptRenderedCues.length > 0
          );
          transcriptShareSelectMode = enable;
          transcriptSelectedIndices = [];
          syncLyricShareUI();
        };

        var toggleLyricSelection = function(cueIdx) {
          if (!transcriptShareSelectMode || !getActiveVerifiedSongData()) return;
          var pos = transcriptSelectedIndices.indexOf(cueIdx);
          if (pos !== -1) {
            transcriptSelectedIndices.splice(pos, 1);
          } else if (transcriptSelectedIndices.length < MAX_LYRIC_SHARE_PARTS) {
            transcriptSelectedIndices.push(cueIdx);
          }
          syncLyricShareUI();
        };

        closeLyricShareModal = function(exitSelectMode) {
          lyricCardRenderToken++;
          lyricCardModalOpen = false;
          window.Alabaster._lyricShareOpen = false;
          lyricCardBackdrop.classList.remove('is-visible');
          lyricCardPreviewImg.style.display = 'none';
          lyricCardPreviewImg.removeAttribute('src');
          lyricCardStatusEl.style.display = 'block';
          lyricCardStatusEl.textContent = 'Generating card...';
          lyricCardDownloadBtn.disabled = true;
          lyricCardDownloadBtn.textContent = 'Download PNG';
          revokeLyricCardExportUrl();
          if (exitSelectMode) {
            setLyricSelectMode(false);
          }
        };

        var openLyricShareModal = function(selectedLines) {
          var activeSong = getActiveVerifiedSongData();
          if (!selectedLines || !selectedLines.length || !transcriptCanUseLyrics || !activeSong) return;
          var myToken = ++lyricCardRenderToken;
          revokeLyricCardExportUrl();
          lyricCardModalOpen = true;
          window.Alabaster._lyricShareOpen = true;
          updateLyricCardStageBounds();
          lyricCardPreviewImg.style.display = 'none';
          lyricCardPreviewImg.removeAttribute('src');
          lyricCardStatusEl.style.display = 'block';
          lyricCardStatusEl.textContent = 'Generating card...';
          lyricCardDownloadBtn.disabled = true;
          lyricCardDownloadBtn.textContent = 'Download PNG';
          lyricCardBackdrop.classList.add('is-visible');

          renderLyricShareCardPng(selectedLines, activeSong).then(function(result) {
            if (myToken !== lyricCardRenderToken || !lyricCardModalOpen) {
              if (result && result.isObjectUrl && result.url) {
                try { URL.revokeObjectURL(result.url); } catch (_) {}
              }
              return;
            }
            if (!result || !result.url) {
              lyricCardStatusEl.textContent = 'Could not generate lyrics card';
              return;
            }
            lyricCardExportUrl = result.url;
            lyricCardExportIsObjUrl = Boolean(result.isObjectUrl);
            lyricCardExportName = result.fileName || 'lyrics.png';
            updateLyricCardStageBounds();
            lyricCardPreviewImg.src = lyricCardExportUrl;
            lyricCardPreviewImg.style.display = 'block';
            lyricCardStatusEl.style.display = 'none';
            lyricCardDownloadBtn.disabled = false;
          }).catch(function() {
            if (myToken !== lyricCardRenderToken || !lyricCardModalOpen) return;
            lyricCardStatusEl.textContent = 'Could not generate lyrics card';
          });
        };

        var downloadLyricShareCardPng = function() {
          if (!lyricCardExportUrl || !getActiveVerifiedSongData()) return;
          var link = document.createElement('a');
          link.href = lyricCardExportUrl;
          link.download = lyricCardExportName || 'lyrics.png';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        };

        ['mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          lyricCardBackdrop.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        lyricCardBackdrop.addEventListener('click', function(evt) {
          evt.stopPropagation();
          if (evt.target === lyricCardBackdrop) {
            closeLyricShareModal(false);
          }
        });

        lyricCardCloseBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          closeLyricShareModal(true);
        });

        lyricCardBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          closeLyricShareModal(false);
        });

        lyricCardDownloadBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          downloadLyricShareCardPng();
        });

        fsTranscriptShareBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (!transcriptCanUseLyrics || !getActiveVerifiedSongData()) return;
          setLyricSelectMode(true);
        });

        fsTranscriptShareCancelBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setLyricSelectMode(false);
        });

        fsTranscriptShareSubmitBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (!transcriptCanUseLyrics || !getActiveVerifiedSongData() || !transcriptSelectedIndices.length) return;
          var ordered = transcriptSelectedIndices.slice().sort(function(a, b) { return a - b; });
          var lines = [];
          for (var i = 0; i < ordered.length; i++) {
            var cueObj = transcriptRenderedCues[ordered[i]];
            if (!cueObj) continue;
            var txt = formatLyricDisplayText(cueObj.text, transcriptActiveTrack);
            if (txt) lines.push(txt);
          }
          if (!lines.length) return;
          openLyricShareModal(lines.slice(0, MAX_LYRIC_SHARE_PARTS));
        });

        var syncTranscriptHideSubtitlesClass = function() {
          if (!rootEl) return;
          rootEl.classList.toggle('alabaster-transcript-hide-subs', Boolean(isFsTranscriptOpen && transcriptHideSubtitles));
        };

        var cleanupTranscriptHiddenTracks = function() {
          if (!transcriptTempHiddenTracks.length) return;
          isLoadingTranscriptTrack = true;
          try {
            for (var i = 0; i < transcriptTempHiddenTracks.length; i++) {
              var tr = transcriptTempHiddenTracks[i];
              try {
                if (tr && tr.mode === 'hidden') {
                  tr.mode = 'disabled';
                }
              } catch (_) {}
            }
            transcriptTempHiddenTracks = [];
          } finally {
            isLoadingTranscriptTrack = false;
          }
        };

        var loadTranscriptCues = function(track) {
          if (!track) return Promise.resolve([]);
          var immediate = normalizeTranscriptCues(extractCuesFromTrackObject(track));
          if (immediate.length > 0) return Promise.resolve(immediate);

          if (track.mode === 'disabled') {
            if (transcriptTempHiddenTracks.indexOf(track) === -1) {
              transcriptTempHiddenTracks.push(track);
            }
            isLoadingTranscriptTrack = true;
            try { track.mode = 'hidden'; } catch (_) {}
            isLoadingTranscriptTrack = false;
            var afterMode = normalizeTranscriptCues(extractCuesFromTrackObject(track));
            if (afterMode.length > 0) {
              cleanupTranscriptHiddenTracks();
              return Promise.resolve(afterMode);
            }
          }

          var srcUrl = findCaptionTrackSrcUrl(track);
          return new Promise(function(resolve) {
            var done = false;
            var pollTimer = 0;
            var startedAt = compat.now();
            var fetchDone = !srcUrl || typeof window.fetch !== 'function';
            var fetchFinishedAt = 0;

            var finish = function(result) {
              if (done) return;
              done = true;
              if (pollTimer) clearTimeout(pollTimer);
              cleanupTranscriptHiddenTracks();
              resolve(normalizeTranscriptCues(result || []));
            };

            var pollTrack = function() {
              pollTimer = 0;
              if (done) return;
              var loaded = extractCuesFromTrackObject(track);
              if (loaded.length > 0) {
                finish(loaded);
                return;
              }
              var elapsed = compat.now() - startedAt;
              if (elapsed >= 12000 || (fetchDone && fetchFinishedAt > 0 && (compat.now() - fetchFinishedAt) >= 2500)) {
                finish([]);
                return;
              }
              pollTimer = setTimeout(pollTrack, 120);
            };

            pollTimer = setTimeout(pollTrack, 80);

            if (!fetchDone) {
              window.fetch(srcUrl).then(function(resp) {
                if (!resp || !resp.ok) return '';
                return resp.text();
              }).then(function(vttText) {
                fetchDone = true;
                fetchFinishedAt = compat.now();
                var parsed = parseVttTextToCues(vttText);
                if (parsed.length > 0) {
                  finish(parsed);
                } else {
                  var fallbackCues = extractCuesFromTrackObject(track);
                  if (fallbackCues.length > 0) finish(fallbackCues);
                }
              }).catch(function() {
                fetchDone = true;
                fetchFinishedAt = compat.now();
                var fallbackCues = extractCuesFromTrackObject(track);
                if (fallbackCues.length > 0) finish(fallbackCues);
              });
            }
          });
        };

        var appendHighlightedText = function(parentEl, fullText, queryLower) {
          if (!queryLower) {
            parentEl.textContent = fullText;
            return;
          }
          var lowerText = fullText.toLowerCase();
          var qLen = queryLower.length;
          var pos = 0;
          var idx = lowerText.indexOf(queryLower, pos);
          while (idx !== -1) {
            if (idx > pos) {
              parentEl.appendChild(document.createTextNode(fullText.slice(pos, idx)));
            }
            var markEl = document.createElement('mark');
            markEl.className = 'alabaster-fs-transcript-match';
            markEl.textContent = fullText.slice(idx, idx + qLen);
            parentEl.appendChild(markEl);
            pos = idx + qLen;
            idx = lowerText.indexOf(queryLower, pos);
          }
          if (pos < fullText.length) {
            parentEl.appendChild(document.createTextNode(fullText.slice(pos)));
          }
        };

        var findActiveTranscriptIndex = function(cues, curTime, isLyrics) {
          var exactIdx = -1;
          var lastStartedIdx = -1;
          for (var i = 0; i < cues.length; i++) {
            var c = cues[i];
            if (curTime >= c.start - 0.04 && curTime < c.end) {
              exactIdx = i;
            }
            if (curTime >= c.start - 0.04) {
              lastStartedIdx = i;
            }
          }
          if (exactIdx !== -1) return exactIdx;
          if (!isLyrics && lastStartedIdx !== -1) {
            var nextCue = cues[lastStartedIdx + 1];
            if (!nextCue || (nextCue.start - cues[lastStartedIdx].end) <= 2.5) {
              return lastStartedIdx;
            }
          }
          return -1;
        };

        var scrollTranscriptItemIntoView = function(itemEl, instant) {
          if (!itemEl || !fsTranscriptBody) return;
          var bodyRect = fsTranscriptBody.getBoundingClientRect();
          var itemRect = itemEl.getBoundingClientRect();
          if (!bodyRect.height || !itemRect.height) return;
          var relativeTop = (itemRect.top - bodyRect.top) + fsTranscriptBody.scrollTop;
          var desiredRatio = transcriptIsLyricsMode ? 0.5 : 0.35;
          var targetTop = relativeTop - (fsTranscriptBody.clientHeight * desiredRatio) + (itemRect.height * 0.5);
          var maxScroll = Math.max(0, fsTranscriptBody.scrollHeight - fsTranscriptBody.clientHeight);
          var clampedTop = Math.max(0, Math.min(maxScroll, targetTop));
          if (typeof fsTranscriptBody.scrollTo === 'function') {
            fsTranscriptBody.scrollTo({ top: clampedTop, behavior: instant ? 'auto' : 'smooth' });
          } else {
            fsTranscriptBody.scrollTop = clampedTop;
          }
        };

        updateActiveTranscriptCue = function(forceScroll) {
          if (!isFsTranscriptOpen || !transcriptRenderedCues.length || !transcriptItemNodes.length) return;
          var vNode = getVideoElementNode();
          var curTime = Number(player.currentTime ? player.currentTime() : (vNode ? vNode.currentTime : 0)) || 0;
          var nextIdx = findActiveTranscriptIndex(transcriptRenderedCues, curTime, transcriptIsLyricsMode);
          var changed = nextIdx !== transcriptActiveIndex;

          if (changed) {
            if (transcriptActiveIndex >= 0 && transcriptItemNodes[transcriptActiveIndex]) {
              transcriptItemNodes[transcriptActiveIndex].classList.remove('is-active');
            }
            transcriptActiveIndex = nextIdx;
            if (transcriptActiveIndex >= 0 && transcriptItemNodes[transcriptActiveIndex]) {
              transcriptItemNodes[transcriptActiveIndex].classList.add('is-active');
            }
          }

          if (!transcriptShareSelectMode && transcriptActiveIndex >= 0 && transcriptItemNodes[transcriptActiveIndex]) {
            var canAutoScroll = Boolean(
              forceScroll ||
              (changed && !transcriptSearchQuery && compat.now() >= transcriptUserScrollUntil)
            );
            if (canAutoScroll) {
              scrollTranscriptItemIntoView(transcriptItemNodes[transcriptActiveIndex], Boolean(forceScroll));
            }
          }
        };

        var renderTranscriptItems = function(scrollToActive) {
          if (!fsTranscriptBody) return;
          fsTranscriptBody.innerHTML = '';
          transcriptRenderedCues = [];
          transcriptItemNodes = [];
          transcriptActiveIndex = -1;

          if (!transcriptAllCues.length) {
            var emptyNode = document.createElement('div');
            emptyNode.className = 'alabaster-fs-transcript-status';
            emptyNode.textContent = transcriptIsLyricsMode ? 'Lyrics unavailable' : 'Transcript unavailable';
            fsTranscriptBody.appendChild(emptyNode);
            syncLyricShareUI();
            return;
          }

          var queryLower = transcriptIsLyricsMode ? '' : String(transcriptSearchQuery || '').trim().toLowerCase();
          var frag = document.createDocumentFragment();

          for (var i = 0; i < transcriptAllCues.length; i++) {
            (function(cue) {
              if (transcriptIsLyricsMode) {
                var displayLyric = formatLyricDisplayText(cue.text, transcriptActiveTrack);
                if (!displayLyric) return;
                var renderedIdx = transcriptRenderedCues.length;
                var lyricRow = document.createElement('div');
                lyricRow.className = 'alabaster-fs-lyric-item';
                lyricRow.setAttribute('role', 'button');
                lyricRow.tabIndex = 0;
                lyricRow.textContent = displayLyric;
                lyricRow.addEventListener('click', function(evt) {
                  evt.preventDefault();
                  evt.stopPropagation();
                  if (transcriptShareSelectMode) {
                    toggleLyricSelection(renderedIdx);
                    return;
                  }
                  transcriptUserScrollUntil = 0;
                  var targetSec = Math.max(0, cue.start);
                  var vNode = getVideoElementNode();
                  if (typeof player.currentTime === 'function') {
                    player.currentTime(targetSec);
                  } else if (vNode) {
                    vNode.currentTime = targetSec;
                  }
                  updateActiveTranscriptCue(false);
                });
                transcriptRenderedCues.push(cue);
                transcriptItemNodes.push(lyricRow);
                frag.appendChild(lyricRow);
              } else {
                var timeStr = compat.formatClock(cue.start);
                var singleLineText = cue.text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
                if (!singleLineText) return;
                if (queryLower && singleLineText.toLowerCase().indexOf(queryLower) === -1 && timeStr.toLowerCase().indexOf(queryLower) === -1) {
                  return;
                }
                var row = document.createElement('div');
                row.className = 'alabaster-fs-transcript-item';
                row.setAttribute('role', 'button');
                row.tabIndex = 0;

                var timeSpan = document.createElement('span');
                timeSpan.className = 'alabaster-fs-transcript-time';
                timeSpan.textContent = timeStr;

                var textSpan = document.createElement('span');
                textSpan.className = 'alabaster-fs-transcript-text';
                appendHighlightedText(textSpan, singleLineText, queryLower);

                row.appendChild(timeSpan);
                row.appendChild(textSpan);
                row.addEventListener('click', function(evt) {
                  evt.preventDefault();
                  evt.stopPropagation();
                  transcriptUserScrollUntil = 0;
                  var targetSec = Math.max(0, cue.start);
                  var vNode = getVideoElementNode();
                  if (typeof player.currentTime === 'function') {
                    player.currentTime(targetSec);
                  } else if (vNode) {
                    vNode.currentTime = targetSec;
                  }
                  updateActiveTranscriptCue(false);
                });
                transcriptRenderedCues.push(cue);
                transcriptItemNodes.push(row);
                frag.appendChild(row);
              }
            })(transcriptAllCues[i]);
          }

          if (!transcriptRenderedCues.length) {
            var noMatchEl = document.createElement('div');
            noMatchEl.className = 'alabaster-fs-transcript-status';
            noMatchEl.textContent = 'No matching results';
            fsTranscriptBody.appendChild(noMatchEl);
            syncLyricShareUI();
            return;
          }

          fsTranscriptBody.appendChild(frag);
          syncLyricShareUI();
          updateActiveTranscriptCue(Boolean(scrollToActive && !queryLower));
        };

        var applyTranscriptViewMode = function(mode, shouldRender) {
          var canLyrics = Boolean(transcriptCanUseLyrics && getActiveVerifiedSongData());
          var nextMode = (canLyrics && mode === 'lyrics') ? 'lyrics' : 'transcript';
          transcriptViewMode = nextMode;
          transcriptIsLyricsMode = nextMode === 'lyrics';
          if (!transcriptIsLyricsMode) {
            transcriptShareSelectMode = false;
            transcriptSelectedIndices = [];
            if (lyricCardModalOpen) closeLyricShareModal(true);
          }
          fsTranscriptDrawer.classList.toggle('is-lyrics-mode', transcriptIsLyricsMode);
          fsTranscriptHeading.textContent = transcriptIsLyricsMode ? 'Lyrics' : 'Transcript';
          fsTranscriptClose.setAttribute('aria-label', transcriptIsLyricsMode ? 'Close lyrics' : 'Close transcript');
          fsTranscriptTabsWrap.classList.toggle('is-visible', canLyrics);
          fsTranscriptLyricsTab.style.setProperty('display', canLyrics ? 'inline-flex' : 'none', 'important');
          fsTranscriptLyricsTab.classList.toggle('is-active', transcriptIsLyricsMode);
          fsTranscriptLyricsTab.setAttribute('aria-selected', transcriptIsLyricsMode ? 'true' : 'false');
          fsTranscriptModeTab.classList.toggle('is-active', !transcriptIsLyricsMode);
          fsTranscriptModeTab.setAttribute('aria-selected', !transcriptIsLyricsMode ? 'true' : 'false');

          if (transcriptIsLyricsMode) {
            transcriptSearchQuery = '';
            fsTranscriptSearchInput.value = '';
            fsTranscriptSearchClear.classList.remove('is-visible');
          }

          if (shouldRender) {
            transcriptUserScrollUntil = 0;
            if (transcriptIsLoading) {
              fsTranscriptBody.innerHTML = '';
              var loadingNode = document.createElement('div');
              loadingNode.className = 'alabaster-fs-transcript-status';
              loadingNode.textContent = transcriptIsLyricsMode ? 'Loading lyrics...' : 'Loading transcript...';
              fsTranscriptBody.appendChild(loadingNode);
              syncLyricShareUI();
            } else {
              renderTranscriptItems(true);
            }
          } else {
            syncLyricShareUI();
          }
        };

        var loadAndRenderTranscript = function(explicitTrack, resetMode) {
          var myToken = ++transcriptLoadToken;
          if (lyricCardModalOpen) closeLyricShareModal(true);
          transcriptShareSelectMode = false;
          transcriptSelectedIndices = [];
          if (resetMode) {
            transcriptUserChoseMode = false;
          }

          var track = explicitTrack || getSelectedTranscriptTrack();
          var queryTitleNow = getMusicSearchQueryTitle();
          var hasResolvedMusic = Boolean(
            musicSearchState.query === queryTitleNow &&
            (musicSearchState.status === 'found' || musicSearchState.status === 'not_found')
          );
          var musicPromise = fetchMusicSearchInfo();

          transcriptCanUseLyrics = Boolean(
            hasResolvedMusic &&
            musicSearchState.status === 'found' &&
            musicSearchState.data &&
            !musicSearchState.data.error
          );
          var targetMode = resetMode ? (transcriptCanUseLyrics ? 'lyrics' : 'transcript') : transcriptViewMode;
          applyTranscriptViewMode(targetMode, false);

          transcriptActiveTrack = track || null;
          transcriptActiveTrackSrc = track ? findCaptionTrackSrcUrl(track) : '';
          transcriptAllCues = [];
          transcriptRenderedCues = [];
          transcriptItemNodes = [];
          transcriptActiveIndex = -1;

          var trackLabel = track ? String(track.label || track.language || '').trim() : '';
          if (trackLabel) {
            fsTranscriptSub.textContent = trackLabel;
            fsTranscriptSub.style.display = 'block';
          } else {
            fsTranscriptSub.textContent = '';
            fsTranscriptSub.style.display = 'none';
          }

          if (!track) {
            transcriptIsLoading = false;
            fsTranscriptBody.innerHTML = '';
            var unavailNode = document.createElement('div');
            unavailNode.className = 'alabaster-fs-transcript-status';
            unavailNode.textContent = transcriptIsLyricsMode ? 'Lyrics unavailable' : 'Transcript unavailable';
            fsTranscriptBody.appendChild(unavailNode);
            syncLyricShareUI();
            return;
          }

          transcriptIsLoading = true;
          syncLyricShareUI();
          fsTranscriptBody.innerHTML = '';
          var loadingNode = document.createElement('div');
          loadingNode.className = 'alabaster-fs-transcript-status';
          loadingNode.textContent = transcriptIsLyricsMode ? 'Loading lyrics...' : 'Loading transcript...';
          fsTranscriptBody.appendChild(loadingNode);

          var musicSearchWithTimeout = hasResolvedMusic
            ? musicPromise
            : Promise.race([
                musicPromise,
                new Promise(function(resolve) { setTimeout(function() { resolve(undefined); }, 2000); })
              ]);

          Promise.all([loadTranscriptCues(track), musicSearchWithTimeout]).then(function(results) {
            if (myToken !== transcriptLoadToken || !isFsTranscriptOpen) return;
            var cues = results[0];
            var musicOutcome = results[1];
            transcriptIsLoading = false;
            transcriptAllCues = cues || [];

            if (musicOutcome !== undefined) {
              var hasSong = Boolean(musicOutcome && !musicOutcome.error);
              transcriptCanUseLyrics = hasSong;
              if (hasSong && resetMode && !transcriptUserChoseMode) {
                applyTranscriptViewMode('lyrics', false);
              } else if (!hasSong) {
                applyTranscriptViewMode('transcript', false);
              }
            }

            renderTranscriptItems(true);
          });

          if (!hasResolvedMusic) {
            musicPromise.then(function(musicData) {
              if (myToken !== transcriptLoadToken || !isFsTranscriptOpen) return;
              var hasSong = Boolean(musicData && !musicData.error);
              if (hasSong === transcriptCanUseLyrics) return;
              transcriptCanUseLyrics = hasSong;
              if (!hasSong) {
                applyTranscriptViewMode('transcript', !transcriptIsLoading);
              } else if (resetMode && !transcriptUserChoseMode) {
                applyTranscriptViewMode('lyrics', !transcriptIsLoading);
              } else {
                applyTranscriptViewMode(transcriptViewMode, !transcriptIsLoading);
              }
            });
          }
        };

        setTranscriptDrawerState = function(open, immediate) {
          isFsTranscriptOpen = Boolean(open);
          if (isFsTranscriptOpen && isFsDescOpen && typeof setDrawerState === 'function') {
            setDrawerState(false);
          }
          if (isFsTranscriptOpen && isFsCommentsOpen && typeof setCommentsDrawerState === 'function') {
            setCommentsDrawerState(false);
          }
          if (isFsTranscriptOpen && isFsSettingsOpen && typeof setSettingsPopupState === 'function') {
            setSettingsPopupState(false);
          }
          var isFsNow = checkIsPlayerFullscreen();
          updateTitleBarDescVisibility(isFsNow);
          syncTranscriptHideSubtitlesClass();

          if (!fsTranscriptDrawer) return;
          if (isFsTranscriptOpen) {
            transcriptUserScrollUntil = 0;
            transcriptSearchQuery = '';
            fsTranscriptSearchInput.value = '';
            fsTranscriptSearchClear.classList.remove('is-visible');
            fsTranscriptHideSubsCheck.checked = transcriptHideSubtitles;
            fsTranscriptDrawer.style.display = 'flex';
            fsTranscriptBody.scrollTop = 0;
            loadAndRenderTranscript(null, true);
            compat.raf(function() {
              if (isFsTranscriptOpen && fsTranscriptDrawer) {
                fsTranscriptDrawer.classList.add('is-visible');
              }
            });
          } else {
            if (lyricCardModalOpen) closeLyricShareModal(true);
            transcriptShareSelectMode = false;
            transcriptSelectedIndices = [];
            fsTranscriptDrawer.classList.remove('is-lyric-selecting');
            fsTranscriptShareBtn.classList.remove('is-visible');
            transcriptLoadToken++;
            transcriptIsLoading = false;
            transcriptActiveTrack = null;
            transcriptActiveTrackSrc = '';
            transcriptAllCues = [];
            transcriptRenderedCues = [];
            transcriptItemNodes = [];
            transcriptActiveIndex = -1;
            transcriptSearchQuery = '';
            fsTranscriptSearchInput.value = '';
            fsTranscriptSearchClear.classList.remove('is-visible');
            cleanupTranscriptHiddenTracks();
            fsTranscriptDrawer.classList.remove('is-visible');
            if (immediate) {
              fsTranscriptDrawer.style.display = 'none';
              if (fsTranscriptBody) fsTranscriptBody.innerHTML = '';
            } else {
              setTimeout(function() {
                if (!isFsTranscriptOpen && fsTranscriptDrawer) {
                  fsTranscriptDrawer.style.display = 'none';
                  if (fsTranscriptBody) fsTranscriptBody.innerHTML = '';
                }
              }, 240);
            }
          }
        };

        syncTranscriptMenuVisibility = function() {
          if (!showTranscriptRow) return;
          var origTracks = getOriginalCaptionTracks();
          if (origTracks.length > 0) {
            showTranscriptRow.style.removeProperty('display');
          } else {
            showTranscriptRow.style.setProperty('display', 'none', 'important');
          }
        };

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          fsTranscriptDrawer.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        ['wheel', 'touchmove', 'pointerdown'].forEach(function(evName) {
          fsTranscriptBody.addEventListener(evName, function() {
            transcriptUserScrollUntil = compat.now() + 4500;
          }, { passive: true });
        });

        fsTranscriptHideSubsCheck.addEventListener('change', function(evt) {
          evt.stopPropagation();
          transcriptHideSubtitles = Boolean(fsTranscriptHideSubsCheck.checked);
          syncTranscriptHideSubtitlesClass();
        });

        fsTranscriptHideSubsLabel.addEventListener('mouseup', function() {
          setTimeout(function() {
            if (document.activeElement === fsTranscriptHideSubsCheck) {
              fsTranscriptHideSubsCheck.blur();
            }
          }, 0);
        }, false);

        fsTranscriptLyricsTab.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (!transcriptCanUseLyrics || !getActiveVerifiedSongData() || transcriptIsLyricsMode) return;
          transcriptUserChoseMode = true;
          applyTranscriptViewMode('lyrics', true);
        });

        fsTranscriptModeTab.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (!transcriptIsLyricsMode) return;
          transcriptUserChoseMode = true;
          applyTranscriptViewMode('transcript', true);
        });

        fsTranscriptClose.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setTranscriptDrawerState(false);
        });

        fsTranscriptSearchInput.addEventListener('input', function(evt) {
          evt.stopPropagation();
          if (transcriptIsLyricsMode) return;
          transcriptSearchQuery = fsTranscriptSearchInput.value || '';
          fsTranscriptSearchClear.classList.toggle('is-visible', transcriptSearchQuery.length > 0);
          renderTranscriptItems(!transcriptSearchQuery.trim());
        });

        fsTranscriptSearchClear.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          transcriptSearchQuery = '';
          fsTranscriptSearchInput.value = '';
          fsTranscriptSearchClear.classList.remove('is-visible');
          transcriptUserScrollUntil = 0;
          renderTranscriptItems(true);
          fsTranscriptSearchInput.focus();
        });

        ['keydown', 'keyup', 'keypress'].forEach(function(evName) {
          fsTranscriptSearchInput.addEventListener(evName, function(evt) {
            if (evt.key !== 'Escape') {
              evt.stopPropagation();
            }
          }, false);
        });

        showTranscriptRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setSettingsPopupState(false);
          setTranscriptDrawerState(true);
        });

        player.on('timeupdate', function() {
          updateActiveTranscriptCue(false);
        });
        player.on('seeked', function() {
          updateActiveTranscriptCue(false);
        });
        player.on('dispose', function() {
          transcriptLoadToken++;
          closeLyricShareModal(true);
          cleanupTranscriptHiddenTracks();
          if (rootEl) rootEl.classList.remove('alabaster-transcript-hide-subs');
        });

        var autoTranslateSticky = document.createElement('div');
        autoTranslateSticky.className = 'alabaster-autotranslate-sticky';

        var autoTranslateHeader = document.createElement('div');
        autoTranslateHeader.className = 'alabaster-settings-subheader';
        var autoTranslateBackBtn = document.createElement('div');
        autoTranslateBackBtn.className = 'alabaster-settings-back-btn';
        autoTranslateBackBtn.setAttribute('role', 'button');
        autoTranslateBackBtn.tabIndex = 0;
        autoTranslateBackBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
        var autoTranslateSubTitle = document.createElement('span');
        autoTranslateSubTitle.className = 'alabaster-settings-subtitle';
        autoTranslateSubTitle.textContent = 'Auto-translate';
        autoTranslateHeader.appendChild(autoTranslateBackBtn);
        autoTranslateHeader.appendChild(autoTranslateSubTitle);

        var autoTranslateSearchWrap = document.createElement('div');
        autoTranslateSearchWrap.className = 'alabaster-autotranslate-search-wrap';
        var autoTranslateSearchInput = document.createElement('input');
        autoTranslateSearchInput.type = 'text';
        autoTranslateSearchInput.className = 'alabaster-autotranslate-search';
        autoTranslateSearchInput.placeholder = 'Search languages...';
        autoTranslateSearchInput.setAttribute('aria-label', 'Search languages');
        autoTranslateSearchWrap.appendChild(autoTranslateSearchInput);

        autoTranslateSticky.appendChild(autoTranslateHeader);
        autoTranslateSticky.appendChild(autoTranslateSearchWrap);
        autoTranslatePanel.appendChild(autoTranslateSticky);

        var autoTranslateListWrap = document.createElement('div');
        autoTranslatePanel.appendChild(autoTranslateListWrap);

        var rebuildAutoTranslateList = function(queryText) {
          var sourceTrack = getBaseSourceCaptionTrack();
          var activeTrack = getActiveCaptionTrack();
          var activeCode = (activeTrack && activeTrack._alabasterAutoTranslated) ? activeTrack._alabasterTargetCode : '';
          var sourceMeta = sourceTrack ? extractCaptionTrackMeta(sourceTrack) : { h: '', v: '' };
          var query = String(queryText || '').trim().toLowerCase();

          autoTranslateListWrap.innerHTML = '';
          if (!sourceTrack || isAutoGeneratedCaptionTrack(sourceTrack)) return;

          var matchedCount = 0;

          if (!query || 'off'.indexOf(query) !== -1) {
            matchedCount++;
            var offRow = document.createElement('div');
            offRow.className = 'alabaster-audio-option-item' + (!activeCode ? ' is-selected' : '');
            offRow.setAttribute('role', 'button');
            offRow.tabIndex = 0;
            var offCheck = document.createElement('span');
            offCheck.className = 'alabaster-audio-check';
            offCheck.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#9e9e9e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            var offLbl = document.createElement('span');
            offLbl.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;';
            offLbl.textContent = 'Off';
            offRow.appendChild(offCheck);
            offRow.appendChild(offLbl);
            offRow.addEventListener('click', function(evt) {
              evt.preventDefault();
              evt.stopPropagation();
              var curActive = getActiveCaptionTrack();
              var src = getBaseSourceCaptionTrack();
              if (curActive && curActive._alabasterAutoTranslated && src) {
                selectCaptionTrack(src, true);
              } else if (!isStorageFlagEnabled('disable_yt_captions') && !isStorageFlagEnabled('disable_save_subtitle')) {
                setStorageValue('sub_autotranslate_code', '');
                setStorageValue('sub_autotranslate_name', '');
              }
            });
            autoTranslateListWrap.appendChild(offRow);
          }

          for (var i = 0; i < ALL_LANGS.length; i++) {
            var langItem = ALL_LANGS[i];
            if (!langItem || !langItem.code || langItem.code === 'auto') continue;
            if (isSameLanguageAsTrack(sourceTrack, sourceMeta.h, langItem)) continue;
            if (query && langItem.name.toLowerCase().indexOf(query) === -1 && langItem.code.toLowerCase().indexOf(query) === -1) {
              continue;
            }
            matchedCount++;
            (function(lang) {
              var isSelected = Boolean(activeCode && activeCode === lang.code);
              var row = document.createElement('div');
              row.className = 'alabaster-audio-option-item' + (isSelected ? ' is-selected' : '');
              row.setAttribute('role', 'button');
              row.tabIndex = 0;
              var checkSpan = document.createElement('span');
              checkSpan.className = 'alabaster-audio-check';
              checkSpan.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#9e9e9e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
              var lblSpan = document.createElement('span');
              lblSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;';
              lblSpan.textContent = lang.name;
              row.appendChild(checkSpan);
              row.appendChild(lblSpan);
              row.addEventListener('click', function(evt) {
                evt.preventDefault();
                evt.stopPropagation();
                applyAutoTranslate(lang, true);
              });
              autoTranslateListWrap.appendChild(row);
            })(langItem);
          }

          if (matchedCount === 0) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'alabaster-autotranslate-empty';
            emptyEl.textContent = 'No languages found';
            autoTranslateListWrap.appendChild(emptyEl);
          }
        };

        autoTranslateSearchInput.addEventListener('input', function(evt) {
          evt.stopPropagation();
          rebuildAutoTranslateList(autoTranslateSearchInput.value);
        });
        ['keydown', 'keyup', 'keypress'].forEach(function(evName) {
          autoTranslateSearchInput.addEventListener(evName, function(evt) {
            if (evt.key !== 'Escape') {
              evt.stopPropagation();
            }
          }, false);
        });

        var rebuildSubtitlesList = function() {
          var origTracks = getOriginalCaptionTracks();
          var activeTrack = getActiveCaptionTrack();
          var isAutoTranslatedActive = Boolean(activeTrack && activeTrack._alabasterAutoTranslated);
          var baseSourceTrack = getBaseSourceCaptionTrack();
          var canAutoTranslate = Boolean(activeTrack && baseSourceTrack && !isAutoGeneratedCaptionTrack(baseSourceTrack));
          subtitlesListWrap.innerHTML = '';

          syncTranscriptMenuVisibility();

          if (canAutoTranslate) {
            autoTranslateRow.style.removeProperty('display');
          } else {
            autoTranslateRow.style.setProperty('display', 'none', 'important');
          }

          var makeOptRow = function(labelText, isSelected, onChoose) {
            var row = document.createElement('div');
            row.className = 'alabaster-audio-option-item' + (isSelected ? ' is-selected' : '');
            row.setAttribute('role', 'button');
            row.tabIndex = 0;
            var checkSpan = document.createElement('span');
            checkSpan.className = 'alabaster-audio-check';
            checkSpan.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#9e9e9e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            var lblSpan = document.createElement('span');
            lblSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;';
            lblSpan.textContent = labelText;
            row.appendChild(checkSpan);
            row.appendChild(lblSpan);
            row.addEventListener('click', function(evt) {
              evt.preventDefault();
              evt.stopPropagation();
              onChoose();
            });
            subtitlesListWrap.appendChild(row);
          };

          makeOptRow('Off', !activeTrack, function() {
            selectCaptionTrack(null, true);
          });

          for (var i = 0; i < origTracks.length; i++) {
            (function(tr, idx) {
              var trLabel = tr.label || tr.language || ('Subtitle ' + (idx + 1));
              makeOptRow(trLabel, tr === activeTrack, function() {
                selectCaptionTrack(tr, true);
              });
            })(origTracks[i], i);
          }

          if (isAutoTranslatedActive) {
            var translatedFromLabel = String(activeTrack._alabasterSourceLabel || (activeTrack._alabasterSourceTrack && (activeTrack._alabasterSourceTrack.label || activeTrack._alabasterSourceTrack.language)) || '').trim();
            var translatedToLabel = String(activeTrack._alabasterTargetName || activeTrack.label || activeTrack.language || '').trim();
            var translatedEntryLabel = (translatedFromLabel && translatedToLabel)
              ? (translatedFromLabel + ' >> ' + translatedToLabel)
              : (activeTrack.label || activeTrack.language || 'Auto-translated');
            makeOptRow(translatedEntryLabel, true, function() {
              selectCaptionTrack(activeTrack, true);
            });
          }
        };

        syncYoutubeCaptionsUI = function() {
          if (isAddingAutoTranslateTrack || isLoadingTranscriptTrack) return;
          var ytCapsEnabled = !isStorageFlagEnabled('disable_yt_captions');
          if (rootEl) {
            rootEl.classList.toggle('alabaster-yt-captions', ytCapsEnabled);
          }
          var origTracks = getOriginalCaptionTracks();
          var tracks = getCaptionTracks();
          var saveSubsEnabled = ytCapsEnabled && !isStorageFlagEnabled('disable_save_subtitle');
          var autoSubsEnabled = isStorageFlagEnabled('enable_auto_subtitle');

          if (!hasUserToggledCaptions && origTracks.length > 0) {
            if (saveSubsEnabled && !hasRestoredSavedSubtitle) {
              try {
                var savedSubEnabled = getStorageValue('sub_enabled');
                if (savedSubEnabled === '1') {
                  var savedAutoCode = String(getStorageValue('sub_autotranslate_code') || '').trim();
                  var savedAutoName = String(getStorageValue('sub_autotranslate_name') || '').trim();
                  var savedAutoLang = findAutoTranslateLang(savedAutoCode, savedAutoName);
                  var matchedTrack = findSavedSourceTrack(origTracks);
                  var i;

                  if (matchedTrack) {
                    hasRestoredSavedSubtitle = true;
                    if (savedAutoLang && !isAutoGeneratedCaptionTrack(matchedTrack)) {
                      var matchedMeta = extractCaptionTrackMeta(matchedTrack);
                      if (!isSameLanguageAsTrack(matchedTrack, matchedMeta.h, savedAutoLang)) {
                        if (applyAutoTranslate(savedAutoLang, false, matchedTrack)) {
                          return;
                        }
                      }
                    }
                    selectCaptionTrack(matchedTrack, false);
                    return;
                  }

                  if (savedAutoLang) {
                    var expectedTrackCount = 0;
                    var vNodeForTracks = getVideoElementNode();
                    if (vNodeForTracks) {
                      var domTrackNodes = vNodeForTracks.querySelectorAll('track');
                      for (var dIdx = 0; dIdx < domTrackNodes.length; dIdx++) {
                        var dNode = domTrackNodes[dIdx];
                        if (dNode === autoTranslatedTrackEl) continue;
                        var dKind = String(dNode.kind || dNode.getAttribute('kind') || 'subtitles').toLowerCase();
                        if (dKind === 'captions' || dKind === 'subtitles') {
                          expectedTrackCount++;
                        }
                      }
                    }
                    if (origTracks.length >= expectedTrackCount) {
                      var nativeTargetNonAuto = null;
                      var nativeTargetAny = null;
                      var nonAutoOrigTracks = [];
                      for (i = 0; i < origTracks.length; i++) {
                        var trItem = origTracks[i];
                        var trMeta = extractCaptionTrackMeta(trItem);
                        var trIsAuto = isAutoGeneratedCaptionTrack(trItem);
                        if (!trIsAuto) nonAutoOrigTracks.push(trItem);
                        if (isSameLanguageAsTrack(trItem, trMeta.h, savedAutoLang)) {
                          if (!nativeTargetAny) nativeTargetAny = trItem;
                          if (!trIsAuto && !nativeTargetNonAuto) nativeTargetNonAuto = trItem;
                        }
                      }
                      var nativeTarget = nativeTargetNonAuto || nativeTargetAny;
                      if (nativeTarget) {
                        hasRestoredSavedSubtitle = true;
                        selectCaptionTrack(nativeTarget, false);
                        return;
                      }
                      if (nonAutoOrigTracks.length > 0) {
                        var fallbackSource = getDefaultCaptionTrack(nonAutoOrigTracks) || nonAutoOrigTracks[0];
                        hasRestoredSavedSubtitle = true;
                        if (applyAutoTranslate(savedAutoLang, false, fallbackSource)) {
                          return;
                        }
                        selectCaptionTrack(fallbackSource, false);
                        return;
                      }
                    }
                  }
                } else if (savedSubEnabled === '0' && !autoSubsEnabled) {
                  if (getActiveCaptionTrack(tracks)) {
                    selectCaptionTrack(null, false);
                    return;
                  }
                }
              } catch (_) {}
            }

            if (autoSubsEnabled && !hasRestoredSavedSubtitle) {
              var autoTrack = findSystemLanguageTrack(origTracks);
              if (autoTrack && getActiveCaptionTrack(tracks) !== autoTrack) {
                selectCaptionTrack(autoTrack, false);
                return;
              }
            }
          }

          var activeTrack = getActiveCaptionTrack(tracks);
          if (activeTrack) {
            lastSelectedCaptionTrack = activeTrack;
          }

          if (ytCapsEnabled && origTracks.length > 0) {
            subtitlesMenuRow.style.removeProperty('display');
          } else {
            subtitlesMenuRow.style.setProperty('display', 'none', 'important');
            if (subtitlesPanel.classList.contains('is-active') || autoTranslatePanel.classList.contains('is-active')) {
              showSettingsPanel(mainPanel);
            }
          }

          syncTranscriptMenuVisibility();

          var activeDisplayText = activeTrack ? (activeTrack.label || activeTrack.language || 'On') : 'Off';
          subtitlesValueLabel.textContent = activeDisplayText;
          subtitlesValueLabel.title = activeDisplayText;

          var barNode = player.controlBar && player.controlBar.el && player.controlBar.el();
          if (barNode) {
            var ccButtons = barNode.querySelectorAll('button.vjs-subs-caps-button, button.vjs-captions-button, button.vjs-subtitles-button');
            for (var c = 0; c < ccButtons.length; c++) {
              ccButtons[c].classList.toggle('alabaster-cc-active', Boolean(ytCapsEnabled && activeTrack));
            }
          }

          if (subtitlesPanel.classList.contains('is-active')) {
            rebuildSubtitlesList();
          } else if (autoTranslatePanel.classList.contains('is-active')) {
            var baseSrcForPanel = getBaseSourceCaptionTrack();
            if (!activeTrack || !baseSrcForPanel || isAutoGeneratedCaptionTrack(baseSrcForPanel)) {
              rebuildSubtitlesList();
              showSettingsPanel(subtitlesPanel);
            } else {
              rebuildAutoTranslateList(autoTranslateSearchInput.value);
            }
          }

          if (isFsTranscriptOpen) {
            var nextTrTrack = getSelectedTranscriptTrack();
            var nextTrSrc = nextTrTrack ? findCaptionTrackSrcUrl(nextTrTrack) : '';
            if (nextTrTrack !== transcriptActiveTrack || nextTrSrc !== transcriptActiveTrackSrc) {
              loadAndRenderTranscript(nextTrTrack, false);
            }
          }

          positionCustomButtons();
        };

        fsSettingsPopup.appendChild(mainPanel);
        fsSettingsPopup.appendChild(loopPanel);
        fsSettingsPopup.appendChild(speedPanel);
        fsSettingsPopup.appendChild(repeatPanel);
        fsSettingsPopup.appendChild(audioPanel);
        fsSettingsPopup.appendChild(subtitlesPanel);
        fsSettingsPopup.appendChild(autoTranslatePanel);
        rootEl.appendChild(fsSettingsPopup);

        var isLoopCurrentlyEnabled = function() {
          var vNode = getVideoElementNode();
          return Boolean((vNode && (vNode.loop || vNode.hasAttribute('loop'))) || (typeof player.loop === 'function' && player.loop()));
        };

        var applyPlaybackRate = function(rateVal) {
          var clamped = Math.max(0.25, Math.min(2, Math.round(Number(rateVal) * 20) / 20));
          if (typeof window.Alabaster._setSyncedPlaybackRate === 'function') {
            window.Alabaster._setSyncedPlaybackRate(clamped);
          } else {
            window.Alabaster._rateChangeGraceUntil = compat.now() + 250;
            window.Alabaster._targetPlaybackRate = clamped;
            var vNode = getVideoElementNode();
            var aNode = document.querySelector('audio');
            if (aNode) {
              aNode.playbackRate = clamped;
              aNode.defaultPlaybackRate = clamped;
            }
            if (vNode) {
              vNode.playbackRate = clamped;
              vNode.defaultPlaybackRate = clamped;
            }
            if (player.cache_) player.cache_.lastPlaybackRate = clamped;
            if (typeof player.playbackRate === 'function') {
              player.playbackRate(clamped);
            }
          }
          refreshSettingsUI();
        };

        var refreshSettingsUI = function() {
          var loopOn = isLoopCurrentlyEnabled();
          if (loopOn) loopSwitchEl.classList.add('is-on');
          else loopSwitchEl.classList.remove('is-on');

          var vNode = getVideoElementNode();
          var curRate = (typeof window.Alabaster._targetPlaybackRate === 'number' && window.Alabaster._targetPlaybackRate > 0)
            ? window.Alabaster._targetPlaybackRate
            : ((vNode && vNode.playbackRate) || (typeof player.playbackRate === 'function' ? player.playbackRate() : 1) || 1);
          speedReadout.textContent = curRate.toFixed(2) + 'x';
          speedRange.value = String(curRate);

          var pct = Math.max(0, Math.min(100, ((curRate - 0.25) / (2 - 0.25)) * 100));
          speedRange.style.setProperty('background', 'linear-gradient(to right, #ffffff 0%, #ffffff ' + pct + '%, rgba(255, 255, 255, 0.24) ' + pct + '%, rgba(255, 255, 255, 0.24) 100%)', 'important');

          if (Math.abs(curRate - 1) < 0.01) {
            speedValueLabel.textContent = 'Normal';
          } else {
            speedValueLabel.textContent = Number(curRate.toFixed(2)) + 'x';
          }

          for (var i = 0; i < presetButtons.length; i++) {
            var pb = presetButtons[i];
            if (Math.abs(curRate - pb.val) < 0.01) pb.btn.classList.add('is-active');
            else pb.btn.classList.remove('is-active');
          }

          var curAudio = getActiveAudioState();
          audioValueLabel.textContent = formatAudioStateLabel(curAudio);
          for (var j = 0; j < audioModeButtons.length; j++) {
            var ab = audioModeButtons[j];
            if (ab.key === curAudio) ab.btn.classList.add('is-selected');
            else ab.btn.classList.remove('is-selected');
          }

          if (typeof syncLoopSectionRowUI === 'function') syncLoopSectionRowUI();
          if (typeof syncRepeatPanelUI === 'function') syncRepeatPanelUI();
          if (typeof syncYoutubeCaptionsUI === 'function') syncYoutubeCaptionsUI();
        };

        loopMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (repeatState.active) return;
          var vNode = getVideoElementNode();
          var nextLoop = !isLoopCurrentlyEnabled();
          if (vNode) {
            vNode.loop = nextLoop;
            if (nextLoop) vNode.setAttribute('loop', '');
            else vNode.removeAttribute('loop');
          }
          if (typeof player.loop === 'function') {
            player.loop(nextLoop);
          }
          refreshSettingsUI();
        });

        speedMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          refreshSettingsUI();
          showSettingsPanel(speedPanel);
        });

        audioMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          refreshSettingsUI();
          showSettingsPanel(audioPanel);
        });

        subtitlesMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (getOriginalCaptionTracks().length > 0) {
            fetchMusicSearchInfo();
          }
          rebuildSubtitlesList();
          showSettingsPanel(subtitlesPanel);
        });

        autoTranslateRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var baseSrc = getBaseSourceCaptionTrack();
          if (!baseSrc || isAutoGeneratedCaptionTrack(baseSrc)) return;
          autoTranslateSearchInput.value = '';
          rebuildAutoTranslateList('');
          showSettingsPanel(autoTranslatePanel);
        });

        speedBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          showSettingsPanel(mainPanel);
        });

        audioBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          showSettingsPanel(mainPanel);
        });

        subtitlesBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          showSettingsPanel(mainPanel);
        });

        autoTranslateBackBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          rebuildSubtitlesList();
          showSettingsPanel(subtitlesPanel);
        });

        subtitlesSettingsRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setSettingsPopupState(false);
          var ttSettings = typeof player.getChild === 'function'
            ? (player.getChild('textTrackSettings') || player.getChild('TextTrackSettings'))
            : null;
          if (ttSettings && typeof ttSettings.open === 'function') {
            ttSettings.open();
          } else {
            var fallbackBtn = rootEl && rootEl.querySelector('.vjs-texttrack-settings');
            if (fallbackBtn) fallbackBtn.click();
          }
        });

        speedMinusBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var cur = Number(speedRange.value) || 1;
          applyPlaybackRate(cur - 0.05);
        });

        speedPlusBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var cur = Number(speedRange.value) || 1;
          applyPlaybackRate(cur + 0.05);
        });

        speedRange.addEventListener('input', function(evt) {
          evt.stopPropagation();
          applyPlaybackRate(Number(speedRange.value));
        });

        snapshotMenuRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          var vNode = getVideoElementNode();
          if (!vNode || !vNode.videoWidth || !vNode.videoHeight) return;
          try {
            var canvas = document.createElement('canvas');
            canvas.width = vNode.videoWidth;
            canvas.height = vNode.videoHeight;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(vNode, 0, 0, canvas.width, canvas.height);

            var freshMeta = metadataParser.read();
            var rawTitle = (freshMeta.title || info.title || document.title || 'Video').trim();
            var cleanTitle = rawTitle.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() || 'Video';

            var curSec = Math.max(0, Math.floor(Number(player.currentTime ? player.currentTime() : vNode.currentTime) || 0));
            var hrs = Math.floor(curSec / 3600);
            var mins = Math.floor((curSec % 3600) / 60);
            var secs = curSec % 60;
            var timeStamp = hrs > 0
              ? (hrs + 'h' + mins + 'm' + secs + 's')
              : (mins + 'm' + secs + 's');

            var fileName = cleanTitle + ' at ' + timeStamp + '.png';
            var dataUrl = canvas.toDataURL('image/png');
            canvas.width = 0;
            canvas.height = 0;
            var dlLink = document.createElement('a');
            dlLink.href = dataUrl;
            dlLink.download = fileName;
            document.body.appendChild(dlLink);
            dlLink.click();
            document.body.removeChild(dlLink);
          } catch (_) {}
          setSettingsPopupState(false);
        });

        (function setupGifMakerModal() {
          var MAX_GIF_SEC = 5;
          var MIN_GIF_SEC = 0.2;
          var WINDOW_SPAN_SEC = 16;

          gifMakerBackdrop = document.createElement('div');
          gifMakerBackdrop.className = 'alabaster-gif-backdrop';

          var dialog = document.createElement('div');
          dialog.className = 'alabaster-gif-dialog';
          dialog.setAttribute('role', 'dialog');
          dialog.setAttribute('aria-modal', 'true');
          dialog.setAttribute('aria-label', 'GIF maker');

          var header = document.createElement('div');
          header.className = 'alabaster-gif-header';

          var heading = document.createElement('h3');
          heading.className = 'alabaster-gif-title';
          heading.textContent = 'GIF maker';

          var closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'alabaster-gif-close-btn';
          closeBtn.setAttribute('aria-label', 'Close GIF maker');
          closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

          header.appendChild(heading);
          header.appendChild(closeBtn);

          var previewWrap = document.createElement('div');
          previewWrap.className = 'alabaster-gif-preview-wrap';
          var previewCanvas = document.createElement('canvas');
          previewCanvas.className = 'alabaster-gif-preview-canvas';
          previewCanvas.width = 1;
          previewCanvas.height = 1;
          previewWrap.appendChild(previewCanvas);

          var previewBaseCanvas = document.createElement('canvas');
          previewBaseCanvas.width = 1;
          previewBaseCanvas.height = 1;

          var timelineSection = document.createElement('div');
          timelineSection.className = 'alabaster-gif-timeline-section';

          var timelineBar = document.createElement('div');
          timelineBar.className = 'alabaster-gif-timeline-bar';

          var prevWinBtn = document.createElement('button');
          prevWinBtn.type = 'button';
          prevWinBtn.className = 'alabaster-gif-nav-btn';
          prevWinBtn.setAttribute('aria-label', 'Earlier frames');
          prevWinBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';

          var stripWrap = document.createElement('div');
          stripWrap.className = 'alabaster-gif-strip-wrap';

          var framesCanvas = document.createElement('canvas');
          framesCanvas.className = 'alabaster-gif-frames-canvas';
          framesCanvas.width = 1;
          framesCanvas.height = 1;

          var maskLeft = document.createElement('div');
          maskLeft.className = 'alabaster-gif-mask-left';

          var maskRight = document.createElement('div');
          maskRight.className = 'alabaster-gif-mask-right';

          var selBox = document.createElement('div');
          selBox.className = 'alabaster-gif-selection';

          var handleStart = document.createElement('div');
          handleStart.className = 'alabaster-gif-handle alabaster-gif-handle-start';

          var handleEnd = document.createElement('div');
          handleEnd.className = 'alabaster-gif-handle alabaster-gif-handle-end';

          var playheadEl = document.createElement('div');
          playheadEl.className = 'alabaster-gif-playhead';

          selBox.appendChild(handleStart);
          selBox.appendChild(handleEnd);
          stripWrap.appendChild(framesCanvas);
          stripWrap.appendChild(maskLeft);
          stripWrap.appendChild(maskRight);
          stripWrap.appendChild(selBox);
          stripWrap.appendChild(playheadEl);

          var nextWinBtn = document.createElement('button');
          nextWinBtn.type = 'button';
          nextWinBtn.className = 'alabaster-gif-nav-btn';
          nextWinBtn.setAttribute('aria-label', 'Later frames');
          nextWinBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>';

          timelineBar.appendChild(prevWinBtn);
          timelineBar.appendChild(stripWrap);
          timelineBar.appendChild(nextWinBtn);

          var scaleRow = document.createElement('div');
          scaleRow.className = 'alabaster-gif-scale-row';
          var scaleStartLbl = document.createElement('span');
          var scaleMidLbl = document.createElement('span');
          var scaleEndLbl = document.createElement('span');
          scaleRow.appendChild(scaleStartLbl);
          scaleRow.appendChild(scaleMidLbl);
          scaleRow.appendChild(scaleEndLbl);

          timelineSection.appendChild(timelineBar);
          timelineSection.appendChild(scaleRow);

          var inputsRow = document.createElement('div');
          inputsRow.className = 'alabaster-gif-inputs-row';

          var startField = document.createElement('div');
          startField.className = 'alabaster-gif-field';
          var startLabel = document.createElement('label');
          startLabel.className = 'alabaster-gif-field-label';
          startLabel.textContent = 'From (or range like 0:50-0:54)';
          var startInput = document.createElement('input');
          startInput.type = 'text';
          startInput.className = 'alabaster-gif-input';
          startInput.placeholder = '0:00';
          startField.appendChild(startLabel);
          startField.appendChild(startInput);

          var endField = document.createElement('div');
          endField.className = 'alabaster-gif-field';
          var endLabel = document.createElement('label');
          endLabel.className = 'alabaster-gif-field-label';
          endLabel.textContent = 'To (max 5s)';
          var endInput = document.createElement('input');
          endInput.type = 'text';
          endInput.className = 'alabaster-gif-input';
          endInput.placeholder = '0:05';
          endField.appendChild(endLabel);
          endField.appendChild(endInput);

          inputsRow.appendChild(startField);
          inputsRow.appendChild(endField);

          var topSpeedRow = document.createElement('div');
          topSpeedRow.className = 'alabaster-gif-top-speed-row';

          var topTextField = document.createElement('div');
          topTextField.className = 'alabaster-gif-field';
          var topTextLabel = document.createElement('label');
          topTextLabel.className = 'alabaster-gif-field-label';
          topTextLabel.textContent = 'Top text';
          var topTextInput = document.createElement('input');
          topTextInput.type = 'text';
          topTextInput.className = 'alabaster-gif-input';
          topTextInput.placeholder = 'Add top caption...';
          topTextInput.maxLength = 200;
          topTextField.appendChild(topTextLabel);
          topTextField.appendChild(topTextInput);

          var gifSpeedField = document.createElement('div');
          gifSpeedField.className = 'alabaster-gif-field';
          var gifSpeedLabel = document.createElement('label');
          gifSpeedLabel.className = 'alabaster-gif-field-label';
          gifSpeedLabel.textContent = 'GIF speed';

          var gifSpeedSelectWrap = document.createElement('div');
          gifSpeedSelectWrap.className = 'alabaster-gif-select-wrap';
          var gifSpeedSelect = document.createElement('select');
          gifSpeedSelect.className = 'alabaster-gif-select';
          gifSpeedSelect.setAttribute('aria-label', 'GIF speed');
          var gifSpeedOptions = [
            { val: '0.25', label: '0.25x' },
            { val: '0.5', label: '0.5x' },
            { val: '0.75', label: '0.75x' },
            { val: '1', label: '1x (Normal)' },
            { val: '1.25', label: '1.25x' },
            { val: '1.5', label: '1.5x' },
            { val: '2', label: '2x' },
            { val: '3', label: '3x' },
            { val: '4', label: '4x' }
          ];
          for (var spIdx = 0; spIdx < gifSpeedOptions.length; spIdx++) {
            var spOpt = document.createElement('option');
            spOpt.value = gifSpeedOptions[spIdx].val;
            spOpt.textContent = gifSpeedOptions[spIdx].label;
            gifSpeedSelect.appendChild(spOpt);
          }
          gifSpeedSelect.value = '1';
          var gifSpeedChevron = document.createElement('span');
          gifSpeedChevron.className = 'alabaster-gif-select-chevron';
          gifSpeedChevron.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
          gifSpeedSelectWrap.appendChild(gifSpeedSelect);
          gifSpeedSelectWrap.appendChild(gifSpeedChevron);
          gifSpeedField.appendChild(gifSpeedLabel);
          gifSpeedField.appendChild(gifSpeedSelectWrap);

          topSpeedRow.appendChild(topTextField);
          topSpeedRow.appendChild(gifSpeedField);

          var qualityGroup = document.createElement('div');
          qualityGroup.className = 'alabaster-gif-quality-group';
          var qualityLabel = document.createElement('span');
          qualityLabel.className = 'alabaster-gif-field-label';
          qualityLabel.textContent = 'Quality';

          var segmentedWrap = document.createElement('div');
          segmentedWrap.className = 'alabaster-gif-segmented is-three';
          segmentedWrap.setAttribute('role', 'radiogroup');
          segmentedWrap.setAttribute('aria-label', 'GIF quality');

          var highestQualBtn = document.createElement('button');
          highestQualBtn.type = 'button';
          highestQualBtn.className = 'alabaster-gif-seg-btn';
          highestQualBtn.setAttribute('role', 'radio');
          highestQualBtn.setAttribute('aria-checked', 'false');
          highestQualBtn.innerHTML = '<span class="alabaster-gif-seg-check"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>Highest</span>';

          var highQualBtn = document.createElement('button');
          highQualBtn.type = 'button';
          highQualBtn.className = 'alabaster-gif-seg-btn is-selected';
          highQualBtn.setAttribute('role', 'radio');
          highQualBtn.setAttribute('aria-checked', 'true');
          highQualBtn.innerHTML = '<span class="alabaster-gif-seg-check"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>High</span>';

          var lowQualBtn = document.createElement('button');
          lowQualBtn.type = 'button';
          lowQualBtn.className = 'alabaster-gif-seg-btn';
          lowQualBtn.setAttribute('role', 'radio');
          lowQualBtn.setAttribute('aria-checked', 'false');
          lowQualBtn.innerHTML = '<span class="alabaster-gif-seg-check"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>Low</span>';

          segmentedWrap.appendChild(highestQualBtn);
          segmentedWrap.appendChild(highQualBtn);
          segmentedWrap.appendChild(lowQualBtn);

          var qualityNote = document.createElement('div');
          qualityNote.className = 'alabaster-gif-quality-note';
          qualityNote.textContent = 'Highest quality may take more resources to render.';

          qualityGroup.appendChild(qualityLabel);
          qualityGroup.appendChild(segmentedWrap);
          qualityGroup.appendChild(qualityNote);

          var subtitlesSection = document.createElement('div');
          subtitlesSection.className = 'alabaster-gif-sub-section';

          var subTrackField = document.createElement('div');
          subTrackField.className = 'alabaster-gif-field';
          var subTrackLabel = document.createElement('label');
          subTrackLabel.className = 'alabaster-gif-field-label';
          subTrackLabel.textContent = 'Subtitles';

          var subSelectWrap = document.createElement('div');
          subSelectWrap.className = 'alabaster-gif-select-wrap';
          var subTrackSelect = document.createElement('select');
          subTrackSelect.className = 'alabaster-gif-select';
          subTrackSelect.setAttribute('aria-label', 'GIF subtitles');
          var subSelectChevron = document.createElement('span');
          subSelectChevron.className = 'alabaster-gif-select-chevron';
          subSelectChevron.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
          subSelectWrap.appendChild(subTrackSelect);
          subSelectWrap.appendChild(subSelectChevron);
          subTrackField.appendChild(subTrackLabel);
          subTrackField.appendChild(subSelectWrap);

          var subOptsRow = document.createElement('div');
          subOptsRow.className = 'alabaster-gif-sub-opts-row';

          var subBgField = document.createElement('div');
          subBgField.className = 'alabaster-gif-field';
          var subBgLabel = document.createElement('span');
          subBgLabel.className = 'alabaster-gif-field-label';
          subBgLabel.textContent = 'Caption background';
          var subBgSeg = document.createElement('div');
          subBgSeg.className = 'alabaster-gif-segmented';
          subBgSeg.setAttribute('role', 'radiogroup');
          subBgSeg.setAttribute('aria-label', 'Caption background');

          var subBgOnBtn = document.createElement('button');
          subBgOnBtn.type = 'button';
          subBgOnBtn.className = 'alabaster-gif-seg-btn is-selected';
          subBgOnBtn.setAttribute('role', 'radio');
          subBgOnBtn.setAttribute('aria-checked', 'true');
          subBgOnBtn.innerHTML = '<span class="alabaster-gif-seg-check"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>On</span>';

          var subBgOffBtn = document.createElement('button');
          subBgOffBtn.type = 'button';
          subBgOffBtn.className = 'alabaster-gif-seg-btn';
          subBgOffBtn.setAttribute('role', 'radio');
          subBgOffBtn.setAttribute('aria-checked', 'false');
          subBgOffBtn.innerHTML = '<span class="alabaster-gif-seg-check"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></span><span>Off</span>';

          subBgSeg.appendChild(subBgOnBtn);
          subBgSeg.appendChild(subBgOffBtn);
          subBgField.appendChild(subBgLabel);
          subBgField.appendChild(subBgSeg);

          var subFontField = document.createElement('div');
          subFontField.className = 'alabaster-gif-field';
          var subFontLabel = document.createElement('label');
          subFontLabel.className = 'alabaster-gif-field-label';
          subFontLabel.textContent = 'Font size';

          var subFontStepper = document.createElement('div');
          subFontStepper.className = 'alabaster-gif-font-stepper';

          var subFontMinusBtn = document.createElement('button');
          subFontMinusBtn.type = 'button';
          subFontMinusBtn.className = 'alabaster-gif-step-btn';
          subFontMinusBtn.setAttribute('aria-label', 'Decrease font size');
          subFontMinusBtn.textContent = '-';

          var subFontInputWrap = document.createElement('div');
          subFontInputWrap.className = 'alabaster-gif-font-input-wrap';
          var subFontInput = document.createElement('input');
          subFontInput.type = 'number';
          subFontInput.className = 'alabaster-gif-font-input';
          subFontInput.min = '10';
          subFontInput.max = '48';
          subFontInput.step = '1';
          subFontInput.value = '20';
          subFontInput.setAttribute('aria-label', 'Subtitle font size');
          var subFontUnit = document.createElement('span');
          subFontUnit.className = 'alabaster-gif-font-unit';
          subFontUnit.textContent = 'px';
          subFontInputWrap.appendChild(subFontInput);
          subFontInputWrap.appendChild(subFontUnit);

          var subFontPlusBtn = document.createElement('button');
          subFontPlusBtn.type = 'button';
          subFontPlusBtn.className = 'alabaster-gif-step-btn';
          subFontPlusBtn.setAttribute('aria-label', 'Increase font size');
          subFontPlusBtn.textContent = '+';

          subFontStepper.appendChild(subFontMinusBtn);
          subFontStepper.appendChild(subFontInputWrap);
          subFontStepper.appendChild(subFontPlusBtn);
          subFontField.appendChild(subFontLabel);
          subFontField.appendChild(subFontStepper);

          subOptsRow.appendChild(subBgField);
          subOptsRow.appendChild(subFontField);
          subtitlesSection.appendChild(subTrackField);
          subtitlesSection.appendChild(subOptsRow);

          var statusRow = document.createElement('div');
          statusRow.className = 'alabaster-gif-status-row';

          var metaLine = document.createElement('div');
          metaLine.className = 'alabaster-gif-meta-line';
          var durationInfoEl = document.createElement('span');
          var statusTextEl = document.createElement('span');
          metaLine.appendChild(durationInfoEl);
          metaLine.appendChild(statusTextEl);

          var progressTrack = document.createElement('div');
          progressTrack.className = 'alabaster-gif-progress-track';
          var progressFill = document.createElement('div');
          progressFill.className = 'alabaster-gif-progress-fill';
          progressTrack.appendChild(progressFill);

          statusRow.appendChild(metaLine);
          statusRow.appendChild(progressTrack);

          var actionsRow = document.createElement('div');
          actionsRow.className = 'alabaster-gif-actions';

          var previewBtn = document.createElement('button');
          previewBtn.type = 'button';
          previewBtn.className = 'alabaster-gif-btn alabaster-gif-btn-tonal';
          previewBtn.textContent = 'Preview';

          var actionsRight = document.createElement('div');
          actionsRight.className = 'alabaster-gif-actions-right';

          var cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'alabaster-gif-btn alabaster-gif-btn-text';
          cancelBtn.textContent = 'Cancel';

          var downloadBtn = document.createElement('button');
          downloadBtn.type = 'button';
          downloadBtn.className = 'alabaster-gif-btn alabaster-gif-btn-filled';
          downloadBtn.textContent = 'Download GIF';

          actionsRight.appendChild(cancelBtn);
          actionsRight.appendChild(downloadBtn);
          actionsRow.appendChild(previewBtn);
          actionsRow.appendChild(actionsRight);

          dialog.appendChild(header);
          dialog.appendChild(previewWrap);
          dialog.appendChild(timelineSection);
          dialog.appendChild(inputsRow);
          dialog.appendChild(topSpeedRow);
          dialog.appendChild(qualityGroup);
          dialog.appendChild(subtitlesSection);
          dialog.appendChild(statusRow);
          dialog.appendChild(actionsRow);
          gifMakerBackdrop.appendChild(dialog);
          rootEl.appendChild(gifMakerBackdrop);

          var gState = {
            open: false,
            encoding: false,
            previewing: false,
            previewRafId: 0,
            duration: 0,
            winStart: 0,
            winEnd: 10,
            selStart: 0,
            selEnd: 3,
            quality: 'high',
            speed: 1,
            topText: '',
            jobId: 0,
            stripJobId: 0,
            previewSeekTimer: 0,
            dragMode: '',
            dragStartX: 0,
            dragInitStart: 0,
            dragInitEnd: 0,
            offVideo: null,
            usingMainFallback: false,
            savedMainTime: 0,
            savedMainRate: 1,
            wasMainPlaying: false,
            lastPreviewTime: 0,
            subTracks: [],
            subTrackIndex: -1,
            subCues: [],
            subShowBg: true,
            subFontSize: 20,
            subLoadToken: 0,
            subLoadPromise: null,
            tempHiddenTracks: []
          };

          function drawVideoFrameClean(ctx, vid, dx, dy, dw, dh) {
            if (!vid || !vid.videoWidth || !vid.videoHeight) return;
            var vw = vid.videoWidth;
            var vh = vid.videoHeight;
            var cropY = vh > 32 ? Math.min(8, Math.max(2, Math.ceil(vh * 0.005))) : 0;
            var cropX = vw > 32 ? 1 : 0;
            ctx.drawImage(vid, cropX, 0, Math.max(2, vw - cropX * 2), Math.max(2, vh - cropY), dx, dy, dw, dh);
          }

          function scrubBottomGreenArtifact(rgba, width, height) {
            if (!rgba || width < 4 || height < 6) return;
            var refY = height - 4;
            var refRowOffset = refY * width * 4;
            for (var y = height - 1; y >= height - 3; y--) {
              var rowOffset = y * width * 4;
              var greenPixels = 0;
              var sampleCount = 0;
              var step = width > 64 ? 4 : 1;
              for (var x = 0; x < width; x += step) {
                var idx = rowOffset + x * 4;
                var r = rgba[idx];
                var g = rgba[idx + 1];
                var b = rgba[idx + 2];
                var refIdx = refRowOffset + x * 4;
                var refR = rgba[refIdx];
                var refG = rgba[refIdx + 1];
                var refB = rgba[refIdx + 2];
                sampleCount++;
                var isRowGreen = g > 65 && g > r + 30 && g > b + 30 && r < 70 && b < 70;
                var isRefGreen = refG > 65 && refG > refR + 30 && refG > refB + 30 && refR < 70 && refB < 70;
                if (isRowGreen && !isRefGreen) {
                  greenPixels++;
                }
              }
              if (sampleCount > 0 && (greenPixels / sampleCount) >= 0.2) {
                for (var c = 0; c < width * 4; c++) {
                  rgba[rowOffset + c] = rgba[refRowOffset + c];
                }
              }
            }
          }

          function loadCuesForTrack(track) {
            if (!track) return Promise.resolve([]);
            var immediate = extractCuesFromTrackObject(track);
            if (immediate.length > 0) return Promise.resolve(immediate);

            if (track.mode === 'disabled') {
              if (gState.tempHiddenTracks.indexOf(track) === -1) {
                gState.tempHiddenTracks.push(track);
              }
              try { track.mode = 'hidden'; } catch (_) {}
              var afterMode = extractCuesFromTrackObject(track);
              if (afterMode.length > 0) return Promise.resolve(afterMode);
            }

            var srcUrl = findCaptionTrackSrcUrl(track);
            return new Promise(function(resolve) {
              var done = false;
              var pollTimer = 0;
              var startedAt = compat.now();
              var fetchDone = !srcUrl || typeof window.fetch !== 'function';

              var finish = function(result) {
                if (done) return;
                done = true;
                if (pollTimer) clearTimeout(pollTimer);
                resolve(result || []);
              };

              var pollTrack = function() {
                pollTimer = 0;
                if (done) return;
                var loaded = extractCuesFromTrackObject(track);
                if (loaded.length > 0) {
                  finish(loaded);
                  return;
                }
                if (compat.now() - startedAt >= 1800) {
                  if (fetchDone) finish([]);
                  return;
                }
                pollTimer = setTimeout(pollTrack, 80);
              };

              pollTimer = setTimeout(pollTrack, 60);

              if (!fetchDone) {
                window.fetch(srcUrl).then(function(resp) {
                  if (!resp || !resp.ok) return '';
                  return resp.text();
                }).then(function(vttText) {
                  fetchDone = true;
                  var parsed = parseVttTextToCues(vttText);
                  if (parsed.length > 0) {
                    finish(parsed);
                  } else if (compat.now() - startedAt >= 1800) {
                    finish(extractCuesFromTrackObject(track));
                  }
                }).catch(function() {
                  fetchDone = true;
                  if (compat.now() - startedAt >= 1800) {
                    finish(extractCuesFromTrackObject(track));
                  }
                });
              }
            });
          }

          function getSubtitleTextAtTime(cues, timeSec) {
            if (!cues || !cues.length) return '';
            var lines = [];
            for (var i = 0; i < cues.length; i++) {
              var c = cues[i];
              if (timeSec >= c.start && timeSec < c.end) {
                var parts = c.text.split('\n');
                for (var j = 0; j < parts.length; j++) {
                  var ln = parts[j].trim();
                  if (ln && lines.indexOf(ln) === -1) {
                    lines.push(ln);
                  }
                }
              }
            }
            return lines.join('\n');
          }

          function wrapSubtitleLines(ctx, text, maxWidth) {
            var paragraphs = String(text || '').split('\n');
            var wrapped = [];
            for (var p = 0; p < paragraphs.length; p++) {
              var para = paragraphs[p].trim();
              if (!para) continue;
              var words = para.split(/\s+/);
              var current = '';
              for (var w = 0; w < words.length; w++) {
                var word = words[w];
                var test = current ? (current + ' ' + word) : word;
                if (ctx.measureText(test).width <= maxWidth) {
                  current = test;
                } else {
                  if (current) wrapped.push(current);
                  if (ctx.measureText(word).width <= maxWidth) {
                    current = word;
                  } else {
                    var chunk = '';
                    for (var c = 0; c < word.length; c++) {
                      var nextChunk = chunk + word.charAt(c);
                      if (chunk && ctx.measureText(nextChunk).width > maxWidth) {
                        wrapped.push(chunk);
                        chunk = word.charAt(c);
                      } else {
                        chunk = nextChunk;
                      }
                    }
                    current = chunk;
                  }
                }
              }
              if (current) wrapped.push(current);
            }
            return wrapped;
          }

          function measureTopMemeTextLayout(ctx, rawText, canvasW) {
            var raw = String(rawText || '').trim();
            if (!raw) {
              return { height: 0, lines: [], font: '', lineHeight: 0 };
            }

            var scaledFont = Math.max(10, Math.round(20 * (canvasW / 480)));
            var padX = Math.max(8, Math.round(canvasW * 0.04));
            var maxTextW = Math.max(40, canvasW - padX * 2);

            ctx.save();
            var fontStr = '700 ' + scaledFont + 'px "poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif';
            ctx.font = fontStr;
            var lines = wrapSubtitleLines(ctx, raw, maxTextW);
            if (lines.length >= 3) {
              scaledFont = Math.max(9, Math.round(16 * (canvasW / 480)));
              fontStr = '700 ' + scaledFont + 'px "poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif';
              ctx.font = fontStr;
              lines = wrapSubtitleLines(ctx, raw, maxTextW);
            }
            ctx.restore();

            if (!lines.length) {
              return { height: 0, lines: [], font: '', lineHeight: 0 };
            }

            var lineHeight = Math.round(scaledFont * 1.24);
            var padY = Math.max(6, Math.round(scaledFont * 0.42));
            var boxH = Math.ceil(lines.length * lineHeight + padY * 2);
            if (boxH % 2 !== 0) boxH++;

            return {
              height: boxH,
              lines: lines,
              font: fontStr,
              lineHeight: lineHeight
            };
          }

          function drawTopMemeTextBar(ctx, canvasW, layout) {
            if (!layout || !layout.height || !layout.lines.length) return;
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvasW, layout.height);

            ctx.font = layout.font;
            ctx.fillStyle = '#000000';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            var totalTextH = layout.lines.length * layout.lineHeight;
            var startY = (layout.height - totalTextH) * 0.5;
            var centerX = canvasW * 0.5;

            for (var i = 0; i < layout.lines.length; i++) {
              var cy = startY + i * layout.lineHeight + layout.lineHeight * 0.5;
              ctx.fillText(layout.lines[i], centerX, cy);
            }

            ctx.restore();
          }

          function drawSubtitleOverlayOnCanvas(ctx, canvasW, videoH, timeSec, yOffset) {
            if (gState.subTrackIndex < 0 || !gState.subCues || !gState.subCues.length) return;
            var text = getSubtitleTextAtTime(gState.subCues, timeSec);
            if (!text) return;

            var topOffset = Number(yOffset) || 0;
            var baseFont = Math.max(10, Math.min(48, Number(gState.subFontSize) || 20));
            var scaledFont = Math.max(8, Math.round(baseFont * (canvasW / 480)));
            var lineHeight = Math.round(scaledFont * 1.28);
            var padX = Math.max(4, Math.round(scaledFont * 0.4));
            var padY = Math.max(2, Math.round(scaledFont * 0.2));
            var maxTextW = Math.max(40, canvasW - Math.max(16, padX * 2 + Math.round(canvasW * 0.08)));

            ctx.save();
            ctx.font = '600 ' + scaledFont + 'px "poketube flex", "PokeTube Flex", Roboto, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            var lines = wrapSubtitleLines(ctx, text, maxTextW);
            if (!lines.length) {
              ctx.restore();
              return;
            }

            var totalH = lines.length * lineHeight;
            var bottomMargin = Math.max(8, Math.round(videoH * 0.055));
            var startY = topOffset + Math.max(padY + 4, videoH - bottomMargin - totalH);
            var centerX = canvasW * 0.5;

            if (gState.subShowBg) {
              ctx.fillStyle = '#000000';
              for (var i = 0; i < lines.length; i++) {
                var tw = ctx.measureText(lines[i]).width;
                var bw = Math.min(canvasW - 8, Math.ceil(tw + padX * 2));
                var bx = Math.floor(centerX - bw * 0.5);
                var by = Math.floor(startY + i * lineHeight - padY * 0.5);
                var bh = Math.ceil(lineHeight + padY);
                ctx.fillRect(bx, by, bw, bh);
              }
            }

            for (var j = 0; j < lines.length; j++) {
              var cy = startY + j * lineHeight + lineHeight * 0.5;
              if (!gState.subShowBg) {
                ctx.lineJoin = 'round';
                ctx.miterLimit = 2;
                ctx.lineWidth = Math.max(2, Math.round(scaledFont * 0.14));
                ctx.strokeStyle = '#000000';
                ctx.strokeText(lines[j], centerX, cy);
              }
              ctx.fillStyle = '#ffffff';
              ctx.fillText(lines[j], centerX, cy);
            }

            ctx.restore();
          }

          function renderPreviewComposite() {
            var cw = previewBaseCanvas.width;
            var ch = previewBaseCanvas.height;
            if (!cw || !ch) return;
            var ctx = previewCanvas.getContext('2d');
            var topLayout = measureTopMemeTextLayout(ctx, gState.topText, cw);
            var topH = topLayout.height;
            var totalH = ch + topH;
            if (previewCanvas.width !== cw || previewCanvas.height !== totalH) {
              previewCanvas.width = cw;
              previewCanvas.height = totalH;
            }
            ctx.clearRect(0, 0, cw, totalH);
            if (topH > 0) {
              drawTopMemeTextBar(ctx, cw, topLayout);
            }
            ctx.drawImage(previewBaseCanvas, 0, topH, cw, ch);
            if (gState.subTrackIndex >= 0 && gState.subCues.length > 0) {
              drawSubtitleOverlayOnCanvas(ctx, cw, ch, gState.lastPreviewTime, topH);
            }
          }

          function setGifSubtitleBg(showBg) {
            if (gState.encoding) return;
            gState.subShowBg = Boolean(showBg);
            subBgOnBtn.classList.toggle('is-selected', gState.subShowBg);
            subBgOnBtn.setAttribute('aria-checked', gState.subShowBg ? 'true' : 'false');
            subBgOffBtn.classList.toggle('is-selected', !gState.subShowBg);
            subBgOffBtn.setAttribute('aria-checked', !gState.subShowBg ? 'true' : 'false');
            renderPreviewComposite();
          }

          function setGifSubtitleFontSize(sizeVal) {
            if (gState.encoding) return;
            var num = Math.round(Number(sizeVal));
            if (isNaN(num) || !isFinite(num)) num = gState.subFontSize || 20;
            var clamped = Math.max(10, Math.min(48, num));
            gState.subFontSize = clamped;
            subFontInput.value = String(clamped);
            renderPreviewComposite();
          }

          function selectGifSubtitleTrackIndex(idxVal) {
            var token = ++gState.subLoadToken;
            var parsed = idxVal === '' || idxVal === null || idxVal === undefined ? -1 : parseInt(idxVal, 10);
            if (isNaN(parsed) || parsed < 0 || parsed >= gState.subTracks.length) {
              gState.subTrackIndex = -1;
              gState.subCues = [];
              gState.subLoadPromise = null;
              subtitlesSection.classList.remove('has-track');
              renderPreviewComposite();
              return;
            }
            gState.subTrackIndex = parsed;
            gState.subCues = [];
            subtitlesSection.classList.add('has-track');
            var chosenTrack = gState.subTracks[parsed];
            var pLoad = loadCuesForTrack(chosenTrack).then(function(cues) {
              if (token !== gState.subLoadToken || !gState.open) return [];
              gState.subCues = cues || [];
              renderPreviewComposite();
              return gState.subCues;
            });
            gState.subLoadPromise = pLoad;
          }

          function setGifQualityMode(mode) {
            if (gState.encoding) return;
            gState.quality = (mode === 'highest' || mode === 'low') ? mode : 'high';
            var isHighest = gState.quality === 'highest';
            var isHigh = gState.quality === 'high';
            var isLow = gState.quality === 'low';
            highestQualBtn.classList.toggle('is-selected', isHighest);
            highestQualBtn.setAttribute('aria-checked', isHighest ? 'true' : 'false');
            highQualBtn.classList.toggle('is-selected', isHigh);
            highQualBtn.setAttribute('aria-checked', isHigh ? 'true' : 'false');
            lowQualBtn.classList.toggle('is-selected', isLow);
            lowQualBtn.setAttribute('aria-checked', isLow ? 'true' : 'false');
            qualityNote.classList.toggle('is-emphasized', isHighest);
          }

          function setGifSpeed(speedVal) {
            if (gState.encoding) return;
            var parsed = parseFloat(speedVal);
            if (isNaN(parsed) || !isFinite(parsed) || parsed <= 0) parsed = 1;
            var clamped = Math.max(0.25, Math.min(4, parsed));
            gState.speed = clamped;
            gifSpeedSelect.value = String(clamped);
            if (gState.previewing) {
              var activeVid = gState.offVideo || (gState.usingMainFallback ? getVideoElementNode() : null);
              if (activeVid) {
                try { activeVid.playbackRate = clamped; } catch (_) {}
              }
            }
            updateSelectionUI(true);
          }

          highestQualBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifQualityMode('highest');
          });

          highQualBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifQualityMode('high');
          });

          lowQualBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifQualityMode('low');
          });

          gifSpeedSelect.addEventListener('change', function(e) {
            e.stopPropagation();
            setGifSpeed(gifSpeedSelect.value);
          });

          gifSpeedSelect.addEventListener('keydown', function(e) {
            e.stopPropagation();
          });

          topTextInput.addEventListener('input', function(e) {
            e.stopPropagation();
            if (gState.encoding) return;
            gState.topText = topTextInput.value || '';
            renderPreviewComposite();
          });

          topTextInput.addEventListener('change', function(e) {
            e.stopPropagation();
            if (gState.encoding) return;
            gState.topText = topTextInput.value || '';
            renderPreviewComposite();
          });

          topTextInput.addEventListener('keydown', function(e) {
            e.stopPropagation();
          });

          subTrackSelect.addEventListener('change', function(e) {
            e.stopPropagation();
            if (gState.encoding) return;
            selectGifSubtitleTrackIndex(subTrackSelect.value);
          });

          subTrackSelect.addEventListener('keydown', function(e) {
            e.stopPropagation();
          });

          subBgOnBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifSubtitleBg(true);
          });

          subBgOffBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifSubtitleBg(false);
          });

          subFontMinusBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifSubtitleFontSize((gState.subFontSize || 20) - 2);
          });

          subFontPlusBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setGifSubtitleFontSize((gState.subFontSize || 20) + 2);
          });

          subFontInput.addEventListener('change', function(e) {
            e.stopPropagation();
            setGifSubtitleFontSize(subFontInput.value);
          });

          subFontInput.addEventListener('input', function(e) {
            e.stopPropagation();
            var rawVal = parseInt(subFontInput.value, 10);
            if (!isNaN(rawVal) && rawVal >= 10 && rawVal <= 48) {
              gState.subFontSize = rawVal;
              renderPreviewComposite();
            }
          });

          subFontInput.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Enter') setGifSubtitleFontSize(subFontInput.value);
          });

          function getEffectiveDuration() {
            var vNode = getVideoElementNode();
            var d = Number(player.duration ? player.duration() : (vNode ? vNode.duration : 0));
            if (isFinite(d) && d > 0) return d;
            if (gState.offVideo && isFinite(gState.offVideo.duration) && gState.offVideo.duration > 0) {
              return gState.offVideo.duration;
            }
            return 0;
          }

          function drawVideoToPreview(srcVid, frameTimeSec) {
            if (!srcVid || !srcVid.videoWidth || !srcVid.videoHeight) return;
            var maxW = 480;
            var aspect = srcVid.videoWidth / srcVid.videoHeight;
            var cw = maxW;
            var ch = Math.max(2, Math.round(cw / aspect));
            if (previewBaseCanvas.width !== cw || previewBaseCanvas.height !== ch) {
              previewBaseCanvas.width = cw;
              previewBaseCanvas.height = ch;
            }
            var bCtx = previewBaseCanvas.getContext('2d');
            try {
              drawVideoFrameClean(bCtx, srcVid, 0, 0, cw, ch);
            } catch (_) {}
            if (typeof frameTimeSec === 'number' && isFinite(frameTimeSec)) {
              gState.lastPreviewTime = frameTimeSec;
            } else if (typeof srcVid.currentTime === 'number' && isFinite(srcVid.currentTime)) {
              gState.lastPreviewTime = srcVid.currentTime;
            }
            renderPreviewComposite();
          }

          function seekHelperVideo(vid, timeSec, timeoutMs) {
            return new Promise(function(resolve) {
              if (!vid) return resolve(false);
              var dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : gState.duration;
              var target = Math.max(0, Math.min(dur > 0 ? Math.max(0, dur - 0.04) : timeSec, timeSec));
              var doneCalled = false;
              var tmr = 0;
              var finish = function(ok) {
                if (doneCalled) return;
                doneCalled = true;
                clearTimeout(tmr);
                vid.removeEventListener('seeked', onSeeked, false);
                vid.removeEventListener('error', onErr, false);
                resolve(ok);
              };
              var onSeeked = function() {
                finish(true);
              };
              var onErr = function() {
                finish(false);
              };
              if (!vid.seeking && vid.readyState >= 2 && Math.abs(vid.currentTime - target) < 0.015) {
                return resolve(true);
              }
              vid.addEventListener('seeked', onSeeked, false);
              vid.addEventListener('error', onErr, false);
              tmr = setTimeout(function() { finish(vid.readyState >= 2); }, timeoutMs || 2200);
              try {
                vid.currentTime = target;
              } catch (_) {
                finish(false);
              }
            });
          }

          function loadOffscreenVideo() {
            return new Promise(function(resolve) {
              if (gState.offVideo && gState.offVideo.readyState >= 1) {
                return resolve(gState.offVideo);
              }
              var mainVid = getVideoElementNode();
              if (!mainVid) return resolve(null);
              var srcUrl = mainVid.currentSrc || mainVid.getAttribute('src') || '';
              if (!srcUrl) {
                var sEl = mainVid.querySelector('source');
                if (sEl) srcUrl = sEl.src || sEl.getAttribute('src') || '';
              }
              if (!srcUrl || srcUrl.indexOf('blob:') === 0) {
                gState.usingMainFallback = true;
                return resolve(mainVid);
              }
              var off = document.createElement('video');
              off.muted = true;
              off.playsInline = true;
              off.preload = 'auto';
              if (mainVid.crossOrigin) off.crossOrigin = mainVid.crossOrigin;
              var settled = false;
              var tmr = 0;
              var finish = function(result) {
                if (settled) return;
                settled = true;
                clearTimeout(tmr);
                off.removeEventListener('loadeddata', onReady, false);
                off.removeEventListener('loadedmetadata', onMeta, false);
                off.removeEventListener('error', onFail, false);
                resolve(result);
              };
              var onReady = function() {
                gState.offVideo = off;
                gState.usingMainFallback = false;
                finish(off);
              };
              var onMeta = function() {
                if (off.readyState >= 2) onReady();
              };
              var onFail = function() {
                gState.usingMainFallback = true;
                finish(mainVid);
              };
              off.addEventListener('loadeddata', onReady, false);
              off.addEventListener('loadedmetadata', onMeta, false);
              off.addEventListener('error', onFail, false);
              tmr = setTimeout(function() {
                if (off.readyState >= 1) {
                  gState.offVideo = off;
                  gState.usingMainFallback = false;
                  finish(off);
                } else {
                  gState.usingMainFallback = true;
                  finish(mainVid);
                }
              }, 3000);
              off.src = srcUrl;
              try { off.load(); } catch (_) {}
            });
          }

          function destroyOffscreenVideo() {
            if (gState.offVideo) {
              try {
                gState.offVideo.pause();
                gState.offVideo.removeAttribute('src');
                gState.offVideo.load();
              } catch (_) {}
              gState.offVideo = null;
            }
          }

          function stopPreviewPlayback() {
            gState.previewing = false;
            previewBtn.textContent = 'Preview';
            playheadEl.style.display = 'none';
            if (gState.previewRafId) {
              cancelAnimationFrame(gState.previewRafId);
              gState.previewRafId = 0;
            }
            if (gState.offVideo) {
              if (!gState.offVideo.paused) {
                try { gState.offVideo.pause(); } catch (_) {}
              }
              try { gState.offVideo.playbackRate = 1; } catch (_) {}
            } else if (gState.usingMainFallback) {
              var mainV = getVideoElementNode();
              if (mainV) {
                if (!mainV.paused) {
                  try { mainV.pause(); } catch (_) {}
                }
                try { mainV.playbackRate = gState.savedMainRate || 1; } catch (_) {}
              }
            }
          }

          function clampSelection(startSec, endSec, anchor) {
            var dur = Math.max(0.5, gState.duration || 5);
            var maxSpan = Math.min(MAX_GIF_SEC, dur);
            var minSpan = Math.min(MIN_GIF_SEC, dur);
            var s = Math.max(0, Math.min(dur, Number(startSec) || 0));
            var e = Math.max(0, Math.min(dur, Number(endSec) || 0));

            if (anchor === 'start') {
              if (e < s + minSpan) e = Math.min(dur, s + minSpan);
              if (e - s > maxSpan) e = s + maxSpan;
              if (e > dur) {
                e = dur;
                s = Math.max(0, e - minSpan);
              }
            } else if (anchor === 'end') {
              if (s > e - minSpan) s = Math.max(0, e - minSpan);
              if (e - s > maxSpan) s = e - maxSpan;
              if (s < 0) {
                s = 0;
                e = Math.min(dur, minSpan);
              }
            } else {
              if (e < s) {
                var tmp = s;
                s = e;
                e = tmp;
              }
              if (e - s < minSpan) {
                e = Math.min(dur, s + minSpan);
                if (e - s < minSpan) s = Math.max(0, e - minSpan);
              }
              if (e - s > maxSpan) {
                e = s + maxSpan;
              }
            }

            gState.selStart = Math.round(s * 10) / 10;
            gState.selEnd = Math.round(e * 10) / 10;
          }

          function centerWindowAroundSelection() {
            var dur = Math.max(0.5, gState.duration || 5);
            if (dur <= WINDOW_SPAN_SEC) {
              gState.winStart = 0;
              gState.winEnd = dur;
              return;
            }
            var mid = (gState.selStart + gState.selEnd) * 0.5;
            var wStart = mid - WINDOW_SPAN_SEC * 0.5;
            var wEnd = mid + WINDOW_SPAN_SEC * 0.5;
            if (wStart < 0) {
              wStart = 0;
              wEnd = WINDOW_SPAN_SEC;
            } else if (wEnd > dur) {
              wEnd = dur;
              wStart = Math.max(0, dur - WINDOW_SPAN_SEC);
            }
            gState.winStart = wStart;
            gState.winEnd = wEnd;
          }

          function updateSelectionUI(skipInputs) {
            var span = Math.max(0.1, gState.winEnd - gState.winStart);
            var leftPct = Math.max(0, Math.min(100, ((gState.selStart - gState.winStart) / span) * 100));
            var rightPct = Math.max(0, Math.min(100, ((gState.selEnd - gState.winStart) / span) * 100));
            var widthPct = Math.max(2, rightPct - leftPct);
            if (leftPct + widthPct > 100) leftPct = Math.max(0, 100 - widthPct);

            selBox.style.left = leftPct + '%';
            selBox.style.width = widthPct + '%';
            maskLeft.style.width = leftPct + '%';
            maskRight.style.width = Math.max(0, 100 - (leftPct + widthPct)) + '%';

            scaleStartLbl.textContent = compat.formatClock(gState.winStart);
            scaleMidLbl.textContent = compat.formatClock((gState.winStart + gState.winEnd) * 0.5);
            scaleEndLbl.textContent = compat.formatClock(gState.winEnd);

            prevWinBtn.disabled = gState.encoding || gState.winStart <= 0.05;
            nextWinBtn.disabled = gState.encoding || gState.winEnd >= gState.duration - 0.05;

            if (!skipInputs) {
              startInput.value = compat.formatPreciseClock(gState.selStart);
              endInput.value = compat.formatPreciseClock(gState.selEnd);
            }

            var clipDur = Math.max(0, gState.selEnd - gState.selStart);
            var sp = gState.speed || 1;
            if (Math.abs(sp - 1) > 0.01) {
              durationInfoEl.textContent = 'Selected: ' + clipDur.toFixed(1) + 's (' + (clipDur / sp).toFixed(1) + 's at ' + sp + 'x)';
            } else {
              durationInfoEl.textContent = 'Selected: ' + clipDur.toFixed(1) + 's of 5.0s max';
            }
          }

          function showPreviewFrameAt(timeSec) {
            if (gState.encoding || !gState.open) return;
            if (gState.previewSeekTimer) {
              clearTimeout(gState.previewSeekTimer);
              gState.previewSeekTimer = 0;
            }
            var jobSnapshot = gState.jobId;
            gState.previewSeekTimer = setTimeout(function() {
              gState.previewSeekTimer = 0;
              if (!gState.open || gState.encoding || gState.previewing || jobSnapshot !== gState.jobId) return;
              loadOffscreenVideo().then(function(vid) {
                if (!vid || !gState.open || gState.encoding || gState.previewing || jobSnapshot !== gState.jobId) return;
                seekHelperVideo(vid, timeSec, 1500).then(function() {
                  if (!gState.open || gState.encoding || gState.previewing || jobSnapshot !== gState.jobId) return;
                  drawVideoToPreview(vid, timeSec);
                });
              });
            }, 45);
          }

          function renderFrameStrip() {
            var myStripId = ++gState.stripJobId;
            if (framesCanvas.width !== 480 || framesCanvas.height !== 54) {
              framesCanvas.width = 480;
              framesCanvas.height = 54;
            }
            var fCtx = framesCanvas.getContext('2d');
            var cw = framesCanvas.width;
            var ch = framesCanvas.height;
            fCtx.fillStyle = '#12100f';
            fCtx.fillRect(0, 0, cw, ch);

            var numThumbs = 8;
            var thumbW = cw / numThumbs;
            var span = Math.max(0.1, gState.winEnd - gState.winStart);

            statusTextEl.textContent = 'Loading frames...';

            loadOffscreenVideo().then(function(vid) {
              if (!vid || !gState.open || myStripId !== gState.stripJobId || gState.encoding) return;
              var idx = 0;
              var nextThumb = function() {
                if (!gState.open || myStripId !== gState.stripJobId || gState.encoding || gState.previewing) return;
                if (idx >= numThumbs) {
                  statusTextEl.textContent = 'Ready';
                  seekHelperVideo(vid, gState.selStart, 1200).then(function() {
                    if (gState.open && myStripId === gState.stripJobId && !gState.previewing && !gState.encoding) {
                      drawVideoToPreview(vid, gState.selStart);
                    }
                  });
                  return;
                }
                var t = gState.winStart + ((idx + 0.5) / numThumbs) * span;
                seekHelperVideo(vid, t, 1500).then(function() {
                  if (!gState.open || myStripId !== gState.stripJobId || gState.encoding) return;
                  try {
                    drawVideoFrameClean(fCtx, vid, Math.floor(idx * thumbW), 0, Math.ceil(thumbW), ch);
                  } catch (_) {}
                  idx++;
                  setTimeout(nextThumb, 0);
                });
              };
              nextThumb();
            });
          }

          function shiftTimelineWindow(deltaSec) {
            if (gState.encoding) return;
            stopPreviewPlayback();
            var dur = Math.max(0.5, gState.duration || 5);
            if (dur <= WINDOW_SPAN_SEC) return;
            var nextStart = Math.max(0, Math.min(dur - WINDOW_SPAN_SEC, gState.winStart + deltaSec));
            var actualShift = nextStart - gState.winStart;
            if (Math.abs(actualShift) < 0.05) return;
            gState.winStart = nextStart;
            gState.winEnd = nextStart + WINDOW_SPAN_SEC;
            var len = gState.selEnd - gState.selStart;
            var newSelStart = Math.max(gState.winStart, Math.min(gState.winEnd - len, gState.selStart + actualShift));
            clampSelection(newSelStart, newSelStart + len, 'start');
            updateSelectionUI(false);
            renderFrameStrip();
          }

          function applyManualTimeInputs(sourceField) {
            if (gState.encoding) return;
            stopPreviewPlayback();
            var rawStart = String(startInput.value || '').trim();
            var rawEnd = String(endInput.value || '').trim();
            var rangeMatch = (sourceField === 'start' ? rawStart : rawEnd).match(/^([\d:.]+)\s*[-–to]+\s*([\d:.]+)$/i);
            if (rangeMatch) {
              var pStart = compat.parseClockText(rangeMatch[1]);
              var pEnd = compat.parseClockText(rangeMatch[2]);
              if (!isNaN(pStart) && !isNaN(pEnd)) {
                clampSelection(pStart, pEnd, 'both');
                if (gState.selStart < gState.winStart || gState.selEnd > gState.winEnd) {
                  centerWindowAroundSelection();
                  updateSelectionUI(false);
                  renderFrameStrip();
                } else {
                  updateSelectionUI(false);
                  showPreviewFrameAt(gState.selStart);
                }
                return;
              }
            }
            var parsedS = compat.parseClockText(rawStart);
            var parsedE = compat.parseClockText(rawEnd);
            if (!isNaN(parsedS) && !isNaN(parsedE)) {
              clampSelection(parsedS, parsedE, sourceField === 'end' ? 'end' : 'start');
              if (gState.selStart < gState.winStart || gState.selEnd > gState.winEnd) {
                centerWindowAroundSelection();
                updateSelectionUI(false);
                renderFrameStrip();
              } else {
                updateSelectionUI(false);
                showPreviewFrameAt(sourceField === 'end' ? gState.selEnd : gState.selStart);
              }
            } else {
              updateSelectionUI(false);
            }
          }

          function togglePreviewLoop() {
            if (gState.encoding) return;
            if (gState.previewing) {
              stopPreviewPlayback();
              showPreviewFrameAt(gState.selStart);
              return;
            }
            gState.stripJobId++;
            loadOffscreenVideo().then(function(vid) {
              if (!vid || !gState.open || gState.encoding) return;
              gState.previewing = true;
              previewBtn.textContent = 'Stop preview';
              playheadEl.style.display = 'block';
              seekHelperVideo(vid, gState.selStart, 1200).then(function() {
                if (!gState.previewing || !gState.open) return;
                if (vid !== getVideoElementNode()) {
                  vid.muted = true;
                }
                try { vid.playbackRate = gState.speed || 1; } catch (_) {}
                try {
                  var p = vid.play();
                  if (p && typeof p.catch === 'function') p.catch(function() {});
                } catch (_) {}
                var stepPreview = function() {
                  if (!gState.previewing || !gState.open) return;
                  var cur = vid.currentTime || gState.selStart;
                  if (cur >= gState.selEnd || vid.ended) {
                    try { vid.currentTime = gState.selStart; } catch (_) {}
                    cur = gState.selStart;
                  }
                  drawVideoToPreview(vid, cur);
                  var span = Math.max(0.1, gState.winEnd - gState.winStart);
                  var pct = Math.max(0, Math.min(100, ((cur - gState.winStart) / span) * 100));
                  playheadEl.style.left = pct + '%';
                  gState.previewRafId = requestAnimationFrame(stepPreview);
                };
                gState.previewRafId = requestAnimationFrame(stepPreview);
              });
            });
          }

          function startGifExport() {
            if (gState.encoding) return;
            stopPreviewPlayback();
            gState.stripJobId++;
            var myJob = ++gState.jobId;
            gState.encoding = true;
            previewWrap.classList.add('is-hidden');
            downloadBtn.disabled = true;
            previewBtn.disabled = true;
            startInput.disabled = true;
            endInput.disabled = true;
            topTextInput.disabled = true;
            gifSpeedSelect.disabled = true;
            highestQualBtn.disabled = true;
            highQualBtn.disabled = true;
            lowQualBtn.disabled = true;
            subTrackSelect.disabled = true;
            subBgOnBtn.disabled = true;
            subBgOffBtn.disabled = true;
            subFontMinusBtn.disabled = true;
            subFontPlusBtn.disabled = true;
            subFontInput.disabled = true;
            prevWinBtn.disabled = true;
            nextWinBtn.disabled = true;
            progressTrack.style.display = 'block';
            progressFill.style.width = '2%';
            statusTextEl.textContent = 'Preparing frames...';

            var finishUI = function(msg) {
              if (myJob !== gState.jobId) return;
              gState.encoding = false;
              previewWrap.classList.remove('is-hidden');
              downloadBtn.disabled = false;
              previewBtn.disabled = false;
              startInput.disabled = false;
              endInput.disabled = false;
              topTextInput.disabled = false;
              gifSpeedSelect.disabled = false;
              highestQualBtn.disabled = false;
              highQualBtn.disabled = false;
              lowQualBtn.disabled = false;
              subTrackSelect.disabled = false;
              subBgOnBtn.disabled = false;
              subBgOffBtn.disabled = false;
              subFontMinusBtn.disabled = false;
              subFontPlusBtn.disabled = false;
              subFontInput.disabled = false;
              updateSelectionUI(false);
              renderPreviewComposite();
              showPreviewFrameAt(gState.selStart);
              statusTextEl.textContent = msg || 'Ready';
              setTimeout(function() {
                if (!gState.encoding) {
                  progressTrack.style.display = 'none';
                  progressFill.style.width = '0%';
                }
              }, 1200);
            };

            var subReadyPromise = (gState.subTrackIndex >= 0 && gState.subLoadPromise)
              ? gState.subLoadPromise
              : Promise.resolve(gState.subCues);

            Promise.all([loadOffscreenVideo(), subReadyPromise]).then(function(results) {
              var vid = results[0];
              if (!vid || !gState.open || myJob !== gState.jobId) {
                return finishUI('Cancelled');
              }
              if (!vid.videoWidth || !vid.videoHeight) {
                return finishUI('Video frames unavailable');
              }

              var qualPreset;
              if (gState.quality === 'highest') {
                qualPreset = {
                  fps: 25,
                  maxFramesCap: 150,
                  maxSrcFps: 60,
                  maxGifW: 1280,
                  encodeOpts: { fullColor: true, maxColors: 256, dither: true, sampleStep: 1 }
                };
              } else if (gState.quality === 'low') {
                qualPreset = {
                  fps: 8,
                  maxFramesCap: 48,
                  maxSrcFps: 20,
                  maxGifW: 320,
                  encodeOpts: { maxColors: 96, dither: false, sampleStep: 4 }
                };
              } else {
                qualPreset = {
                  fps: 15,
                  maxFramesCap: 90,
                  maxSrcFps: 30,
                  maxGifW: 640,
                  encodeOpts: { maxColors: 256, dither: true, sampleStep: 1 }
                };
              }

              var clipStart = gState.selStart;
              var clipEnd = Math.min(clipStart + MAX_GIF_SEC, gState.selEnd);
              var clipDur = Math.max(MIN_GIF_SEC, clipEnd - clipStart);
              var speed = Math.max(0.25, Math.min(4, Number(gState.speed) || 1));
              var outDur = clipDur / speed;
              var maxBySrc = Math.max(2, Math.round(clipDur * qualPreset.maxSrcFps));
              var totalFrames = Math.max(2, Math.min(qualPreset.maxFramesCap, maxBySrc, Math.round(outDur * qualPreset.fps)));
              var frameStep = clipDur / totalFrames;
              var prevCs = 0;

              var outW = Math.min(qualPreset.maxGifW, vid.videoWidth);
              var videoOutH = Math.max(2, Math.round(outW * (vid.videoHeight / vid.videoWidth)));
              if (outW % 2 !== 0) outW--;
              if (videoOutH % 2 !== 0) videoOutH--;

              var encodeOpts = qualPreset.encodeOpts;
              var capCanvas = document.createElement('canvas');
              capCanvas.width = outW;
              capCanvas.height = videoOutH;
              var capCtx = capCanvas.getContext('2d', { willReadFrequently: true });
              var topLayout = measureTopMemeTextLayout(capCtx, gState.topText, outW);
              var topBarH = topLayout.height;
              var outH = videoOutH + topBarH;
              if (topBarH > 0) {
                capCanvas.height = outH;
              }
              var enc = gifEncoder.create(outW, outH);
              var frameIndex = 0;

              var releaseExportResources = function() {
                if (capCanvas) {
                  capCanvas.width = 0;
                  capCanvas.height = 0;
                  capCanvas = null;
                }
                capCtx = null;
                if (enc) {
                  if (typeof enc.dispose === 'function') enc.dispose();
                  enc = null;
                }
              };

              var captureNextFrame = function() {
                if (!gState.open || myJob !== gState.jobId) {
                  releaseExportResources();
                  return finishUI('Cancelled');
                }
                if (frameIndex >= totalFrames) {
                  statusTextEl.textContent = 'Saving GIF...';
                  progressFill.style.width = '100%';
                  setTimeout(function() {
                    if (!gState.open || myJob !== gState.jobId) {
                      releaseExportResources();
                      return;
                    }
                    try {
                      var gifBytes = enc.finish();
                      releaseExportResources();
                      var blob = new Blob([gifBytes], { type: 'image/gif' });
                      var url = URL.createObjectURL(blob);
                      var freshMeta = metadataParser.read();
                      var rawTitle = (freshMeta.title || info.title || document.title || 'Video').trim();
                      var cleanTitle = rawTitle.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() || 'Video';
                      var fromStr = compat.formatFileTimestamp(clipStart);
                      var toStr = compat.formatFileTimestamp(clipEnd);
                      var fileName = cleanTitle + ' ' + fromStr + '-' + toStr + '.gif';
                      var link = document.createElement('a');
                      link.href = url;
                      link.download = fileName;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
                      finishUI('GIF downloaded');
                    } catch (_) {
                      releaseExportResources();
                      finishUI('Could not encode GIF');
                    }
                  }, 15);
                  return;
                }

                var t = clipStart + frameIndex * frameStep;
                seekHelperVideo(vid, t, 2000).then(function() {
                  if (!gState.open || myJob !== gState.jobId) {
                    releaseExportResources();
                    return finishUI('Cancelled');
                  }
                  try {
                    drawVideoFrameClean(capCtx, vid, 0, topBarH, outW, videoOutH);
                    var rawFrameData = capCtx.getImageData(0, topBarH, outW, videoOutH);
                    scrubBottomGreenArtifact(rawFrameData.data, outW, videoOutH);
                    capCtx.putImageData(rawFrameData, 0, topBarH);
                    if (topBarH > 0) {
                      drawTopMemeTextBar(capCtx, outW, topLayout);
                    }
                    if (gState.subTrackIndex >= 0 && gState.subCues.length > 0) {
                      drawSubtitleOverlayOnCanvas(capCtx, outW, videoOutH, t, topBarH);
                    }
                    var imgData = capCtx.getImageData(0, 0, outW, outH);
                    var nextCs = Math.round(((frameIndex + 1) * outDur * 100) / totalFrames);
                    var frameDelayCs = Math.max(2, nextCs - prevCs);
                    prevCs += frameDelayCs;
                    enc.addFrame(imgData.data, frameDelayCs, encodeOpts);
                  } catch (_) {
                    releaseExportResources();
                    return finishUI('Video cannot be exported');
                  }
                  frameIndex++;
                  var pct = Math.min(98, Math.round((frameIndex / totalFrames) * 98));
                  progressFill.style.width = pct + '%';
                  statusTextEl.textContent = 'Encoding frame ' + frameIndex + ' of ' + totalFrames;
                  setTimeout(captureNextFrame, 0);
                });
              };

              captureNextFrame();
            });
          }

          var getClientX = function(evt) {
            if (evt.touches && evt.touches.length) return evt.touches[0].clientX;
            if (evt.changedTouches && evt.changedTouches.length) return evt.changedTouches[0].clientX;
            return evt.clientX;
          };

          var beginStripDrag = function(mode, evt) {
            if (gState.encoding) return;
            evt.preventDefault();
            evt.stopPropagation();
            stopPreviewPlayback();
            gState.dragMode = mode;
            gState.dragStartX = getClientX(evt);
            gState.dragInitStart = gState.selStart;
            gState.dragInitEnd = gState.selEnd;
          };

          handleStart.addEventListener('mousedown', function(e) { beginStripDrag('start', e); }, false);
          handleStart.addEventListener('touchstart', function(e) { beginStripDrag('start', e); }, { passive: false });
          handleEnd.addEventListener('mousedown', function(e) { beginStripDrag('end', e); }, false);
          handleEnd.addEventListener('touchstart', function(e) { beginStripDrag('end', e); }, { passive: false });
          selBox.addEventListener('mousedown', function(e) {
            if (e.target === handleStart || e.target === handleEnd) return;
            beginStripDrag('move', e);
          }, false);
          selBox.addEventListener('touchstart', function(e) {
            if (e.target === handleStart || e.target === handleEnd) return;
            beginStripDrag('move', e);
          }, { passive: false });

          stripWrap.addEventListener('mousedown', function(e) {
            if (gState.encoding || e.target === handleStart || e.target === handleEnd || selBox.contains(e.target)) return;
            e.preventDefault();
            e.stopPropagation();
            stopPreviewPlayback();
            var rect = stripWrap.getBoundingClientRect();
            if (!rect.width) return;
            var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            var clickedTime = gState.winStart + ratio * (gState.winEnd - gState.winStart);
            var len = Math.min(MAX_GIF_SEC, Math.max(MIN_GIF_SEC, gState.selEnd - gState.selStart));
            var newStart = Math.max(gState.winStart, Math.min(gState.winEnd - len, clickedTime - len * 0.5));
            clampSelection(newStart, newStart + len, 'start');
            updateSelectionUI(false);
            showPreviewFrameAt(gState.selStart);
          }, false);

          var onStripDragMove = function(evt) {
            if (!gState.dragMode || !gState.open) return;
            var rect = stripWrap.getBoundingClientRect();
            if (!rect.width) return;
            var dx = getClientX(evt) - gState.dragStartX;
            var dt = (dx / rect.width) * (gState.winEnd - gState.winStart);

            if (gState.dragMode === 'start') {
              var nextS = Math.max(gState.winStart, Math.min(gState.dragInitEnd - MIN_GIF_SEC, gState.dragInitStart + dt));
              if (gState.dragInitEnd - nextS > MAX_GIF_SEC) {
                nextS = gState.dragInitEnd - MAX_GIF_SEC;
              }
              clampSelection(nextS, gState.dragInitEnd, 'end');
              updateSelectionUI(false);
              showPreviewFrameAt(gState.selStart);
            } else if (gState.dragMode === 'end') {
              var nextE = Math.min(gState.winEnd, Math.max(gState.dragInitStart + MIN_GIF_SEC, gState.dragInitEnd + dt));
              if (nextE - gState.dragInitStart > MAX_GIF_SEC) {
                nextE = gState.dragInitStart + MAX_GIF_SEC;
              }
              clampSelection(gState.dragInitStart, nextE, 'start');
              updateSelectionUI(false);
              showPreviewFrameAt(gState.selEnd);
            } else if (gState.dragMode === 'move') {
              var curLen = gState.dragInitEnd - gState.dragInitStart;
              var movedS = Math.max(gState.winStart, Math.min(gState.winEnd - curLen, gState.dragInitStart + dt));
              clampSelection(movedS, movedS + curLen, 'start');
              updateSelectionUI(false);
              showPreviewFrameAt(gState.selStart);
            }
          };

          var onStripDragEnd = function() {
            if (!gState.dragMode) return;
            gState.dragMode = '';
          };

          window.addEventListener('mousemove', onStripDragMove, false);
          window.addEventListener('mouseup', onStripDragEnd, false);
          window.addEventListener('touchmove', onStripDragMove, { passive: true });
          window.addEventListener('touchend', onStripDragEnd, false);

          prevWinBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            shiftTimelineWindow(-WINDOW_SPAN_SEC * 0.6);
          });

          nextWinBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            shiftTimelineWindow(WINDOW_SPAN_SEC * 0.6);
          });

          startInput.addEventListener('change', function() { applyManualTimeInputs('start'); });
          endInput.addEventListener('change', function() { applyManualTimeInputs('end'); });
          startInput.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Enter') applyManualTimeInputs('start');
          });
          endInput.addEventListener('keydown', function(e) {
            e.stopPropagation();
            if (e.key === 'Enter') applyManualTimeInputs('end');
          });

          previewBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            togglePreviewLoop();
          });

          downloadBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            startGifExport();
          });

          openGifMaker = function() {
            var vNode = getVideoElementNode();
            if (!vNode) return;
            setSettingsPopupState(false);
            if (isFsDescOpen && typeof setDrawerState === 'function') setDrawerState(false);
            if (isFsCommentsOpen && typeof setCommentsDrawerState === 'function') setCommentsDrawerState(false);
            if (isFsTranscriptOpen && typeof setTranscriptDrawerState === 'function') setTranscriptDrawerState(false);
            if (typeof closeLyricShareModal === 'function') closeLyricShareModal(true);

            var dur = getEffectiveDuration();
            if (!dur || dur <= 0) return;

            gState.wasMainPlaying = !player.paused();
            gState.savedMainTime = Number(player.currentTime ? player.currentTime() : vNode.currentTime) || 0;
            gState.savedMainRate = Number(vNode.playbackRate) || 1;
            if (gState.wasMainPlaying) {
              window.Alabaster._forceUserPause = true;
              try { vNode.pause(); } catch (_) {}
            }

            gState.open = true;
            window.Alabaster._gifMakerOpen = true;
            gState.encoding = false;
            gState.duration = dur;
            gState.jobId++;

            var defaultLen = Math.min(3, dur);
            var startAt = Math.max(0, Math.min(dur - defaultLen, gState.savedMainTime));
            clampSelection(startAt, startAt + defaultLen, 'start');
            centerWindowAroundSelection();

            previewWrap.classList.remove('is-hidden');
            downloadBtn.disabled = false;
            previewBtn.disabled = false;
            startInput.disabled = false;
            endInput.disabled = false;
            topTextInput.disabled = false;
            gifSpeedSelect.disabled = false;
            highestQualBtn.disabled = false;
            highQualBtn.disabled = false;
            lowQualBtn.disabled = false;
            subTrackSelect.disabled = false;
            subBgOnBtn.disabled = false;
            subBgOffBtn.disabled = false;
            subFontMinusBtn.disabled = false;
            subFontPlusBtn.disabled = false;
            subFontInput.disabled = false;
            gState.topText = '';
            topTextInput.value = '';
            gifSpeedSelect.value = String(gState.speed || 1);
            setGifQualityMode(gState.quality);
            setGifSubtitleBg(gState.subShowBg);
            setGifSubtitleFontSize(gState.subFontSize);

            gState.subTracks = getCaptionTracks();
            gState.subTrackIndex = -1;
            gState.subCues = [];
            gState.subLoadPromise = null;
            gState.subLoadToken++;
            subTrackSelect.innerHTML = '';
            subtitlesSection.classList.remove('has-track');

            if (gState.subTracks.length > 0) {
              var noneOpt = document.createElement('option');
              noneOpt.value = '';
              noneOpt.textContent = 'None';
              subTrackSelect.appendChild(noneOpt);
              for (var stIdx = 0; stIdx < gState.subTracks.length; stIdx++) {
                var tr = gState.subTracks[stIdx];
                var opt = document.createElement('option');
                opt.value = String(stIdx);
                opt.textContent = tr.label || tr.language || ('Subtitle ' + (stIdx + 1));
                subTrackSelect.appendChild(opt);
              }
              subTrackSelect.value = '';
              subtitlesSection.style.display = 'grid';
            } else {
              subtitlesSection.style.display = 'none';
            }

            progressTrack.style.display = 'none';
            progressFill.style.width = '0%';
            updateSelectionUI(false);
            drawVideoToPreview(vNode, gState.savedMainTime);

            gifMakerBackdrop.style.display = 'flex';
            compat.raf(function() {
              gifMakerBackdrop.classList.add('is-visible');
            });

            renderFrameStrip();
          };

          closeGifMaker = function() {
            if (!gState.open) return;
            gState.open = false;
            window.Alabaster._gifMakerOpen = false;
            previewWrap.classList.remove('is-hidden');
            gState.jobId++;
            gState.stripJobId++;
            gState.subLoadToken++;
            gState.subLoadPromise = null;
            gState.encoding = false;
            gState.dragMode = '';
            if (gState.previewSeekTimer) {
              clearTimeout(gState.previewSeekTimer);
              gState.previewSeekTimer = 0;
            }
            for (var thIdx = 0; thIdx < gState.tempHiddenTracks.length; thIdx++) {
              try {
                if (gState.tempHiddenTracks[thIdx] && gState.tempHiddenTracks[thIdx].mode === 'hidden') {
                  gState.tempHiddenTracks[thIdx].mode = 'disabled';
                }
              } catch (_) {}
            }
            gState.tempHiddenTracks = [];
            gState.subTracks = [];
            gState.subCues = [];
            stopPreviewPlayback();
            destroyOffscreenVideo();
            previewCanvas.width = 1;
            previewCanvas.height = 1;
            previewBaseCanvas.width = 1;
            previewBaseCanvas.height = 1;
            framesCanvas.width = 1;
            framesCanvas.height = 1;
            if (gState.usingMainFallback) {
              gState.usingMainFallback = false;
              var vNode = getVideoElementNode();
              if (vNode) {
                try { vNode.currentTime = gState.savedMainTime; } catch (_) {}
                try { vNode.playbackRate = gState.savedMainRate || 1; } catch (_) {}
              }
            }
            gifMakerBackdrop.classList.remove('is-visible');
            setTimeout(function() {
              if (!gState.open) {
                gifMakerBackdrop.style.display = 'none';
              }
            }, 190);
          };

          closeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeGifMaker();
          });

          cancelBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeGifMaker();
          });

          gifMakerBackdrop.addEventListener('click', function(e) {
            e.stopPropagation();
            if (e.target === gifMakerBackdrop) {
              closeGifMaker();
            }
          });

          ['mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
            gifMakerBackdrop.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          gifMakerMenuRow.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            openGifMaker();
          });

          player.on('dispose', function() {
            window.removeEventListener('mousemove', onStripDragMove, false);
            window.removeEventListener('mouseup', onStripDragEnd, false);
            window.removeEventListener('touchmove', onStripDragMove, false);
            window.removeEventListener('touchend', onStripDragEnd, false);
            if (gState.open) closeGifMaker();
          });
        })();

        configPlayerRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setSettingsPopupState(false);
          window.open('/player-settings', '_blank');
        });

        reportProblemRow.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          setSettingsPopupState(false);
          window.open('https://codeberg.org/ashleyirispuppy/poke/issues/new?template=issue_template%2fplayer-bug.yml', '_blank');
        });

        setSettingsPopupState = function(open) {
          repeatOpenedFromBadge = false;
          isFsSettingsOpen = Boolean(open);
          if (isFsSettingsOpen && isFsDescOpen && typeof setDrawerState === 'function') {
            setDrawerState(false);
          }
          if (isFsSettingsOpen && isFsCommentsOpen && typeof setCommentsDrawerState === 'function') {
            setCommentsDrawerState(false);
          }
          if (isFsSettingsOpen && isFsTranscriptOpen && typeof setTranscriptDrawerState === 'function') {
            setTranscriptDrawerState(false);
          }

          if (!fsSettingsPopup) return;
          if (isFsSettingsOpen) {
            statsMenuLabelEl.textContent = Math.floor(Math.random() * 50) === 0 ? 'stats for puppies' : 'Stats for nerds';
            showSettingsPanel(mainPanel);
            refreshRepeatInputsToCurrentTime();
            refreshSettingsUI();
            if (fsSettingsBtn) {
              fsSettingsBtn.classList.add('is-active');
              fsSettingsBtn.setAttribute('aria-expanded', 'true');
            }
            fsSettingsPopup.style.display = 'flex';
            compat.raf(function() {
              fsSettingsPopup.classList.add('is-visible');
            });
          } else {
            refreshRepeatInputsToCurrentTime();
            if (fsSettingsBtn) {
              fsSettingsBtn.classList.remove('is-active');
              fsSettingsBtn.setAttribute('aria-expanded', 'false');
            }
            fsSettingsPopup.classList.remove('is-visible');
            setTimeout(function() {
              if (!isFsSettingsOpen && fsSettingsPopup) {
                fsSettingsPopup.style.display = 'none';
                subtitlesListWrap.innerHTML = '';
                autoTranslateListWrap.innerHTML = '';
              }
            }, 190);
          }
        };

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          fsSettingsPopup.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        player.on('ratechange', refreshSettingsUI);

        var cBarForSettings = player.controlBar && player.controlBar.el && player.controlBar.el();
        if (cBarForSettings && !cBarForSettings._alabasterYtCapsBound) {
          cBarForSettings._alabasterYtCapsBound = true;
          cBarForSettings.addEventListener('click', function(evt) {
            if (isStorageFlagEnabled('disable_yt_captions')) return;
            var target = evt.target;
            if (!target || !target.closest) return;
            if (target.closest('.vjs-menu')) return;
            var ccBtn = target.closest('.vjs-subs-caps-button, .vjs-captions-button, .vjs-subtitles-button');
            if (!ccBtn) return;
            var tracks = getCaptionTracks();
            if (!tracks.length) return;
            evt.preventDefault();
            evt.stopPropagation();
            evt.stopImmediatePropagation();
            var menuEl = ccBtn.querySelector('.vjs-menu');
            if (menuEl) menuEl.classList.remove('vjs-lock-showing');
            toggleCaptionsByUser();
          }, true);
        }

        var textTrackListRef = typeof player.textTracks === 'function' ? player.textTracks() : null;
        if (textTrackListRef && typeof textTrackListRef.addEventListener === 'function') {
          textTrackListRef.addEventListener('change', syncYoutubeCaptionsUI);
          textTrackListRef.addEventListener('addtrack', syncYoutubeCaptionsUI);
          textTrackListRef.addEventListener('removetrack', syncYoutubeCaptionsUI);
        }
        player.on('loadedmetadata', syncYoutubeCaptionsUI);
        player.on('dispose', function() {
          if (ccToastTimer) clearTimeout(ccToastTimer);
          removeAutoTranslatedTrack();
          if (textTrackListRef && typeof textTrackListRef.removeEventListener === 'function') {
            textTrackListRef.removeEventListener('change', syncYoutubeCaptionsUI);
            textTrackListRef.removeEventListener('addtrack', syncYoutubeCaptionsUI);
            textTrackListRef.removeEventListener('removetrack', syncYoutubeCaptionsUI);
          }
        });
        syncYoutubeCaptionsUI();

        if (cBarForSettings && !cBarForSettings.querySelector('.vjs-alabaster-settings-btn')) {
          fsSettingsBtn = document.createElement('button');
          fsSettingsBtn.type = 'button';
          fsSettingsBtn.className = 'vjs-alabaster-settings-btn vjs-control vjs-button';
          fsSettingsBtn.setAttribute('aria-label', 'Settings');
          fsSettingsBtn.setAttribute('title', 'Settings');
          fsSettingsBtn.setAttribute('aria-expanded', 'false');
          fsSettingsBtn.innerHTML = [
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;">',
            '  <circle cx="12" cy="12" r="3"></circle>',
            '  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
            '</svg>'
          ].join('');

          ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            fsSettingsBtn.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          fsSettingsBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            setSettingsPopupState(!isFsSettingsOpen);
          });

          positionCustomButtons();
        }

        if (cBarForSettings && !cBarForSettings.querySelector('.vjs-alabaster-theater-btn')) {
          var theaterOffSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><rect x="2" y="6" width="20" height="12" rx="2"></rect></svg>';
          var theaterOnSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><rect x="4" y="5" width="16" height="14" rx="2"></rect><line x1="15" y1="5" x2="15" y2="19"></line></svg>';

          fsTheaterBtn = document.createElement('button');
          fsTheaterBtn.type = 'button';
          fsTheaterBtn.className = 'vjs-alabaster-theater-btn vjs-control vjs-button';
          fsTheaterBtn.setAttribute('aria-label', 'Theater mode');
          fsTheaterBtn.setAttribute('title', 'Theater mode');
          fsTheaterBtn.setAttribute('aria-pressed', 'false');
          fsTheaterBtn.innerHTML = theaterOffSvg;

          syncTheaterBtnUI = function(isTheaterMode) {
            if (!fsTheaterBtn) return;
            var active = Boolean(isTheaterMode);
            var label = active ? 'Default view' : 'Theater mode';
            fsTheaterBtn.classList.toggle('is-active', active);
            fsTheaterBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
            fsTheaterBtn.setAttribute('aria-label', label);
            fsTheaterBtn.setAttribute('title', label);
            fsTheaterBtn.title = label;
            fsTheaterBtn.innerHTML = active ? theaterOnSvg : theaterOffSvg;
          };

          applyTheaterMode = function(isTheaterMode) {
            var active = Boolean(isTheaterMode);
            var videoPlayerContainer = document.querySelector('.video-player-container');
            var watchPage = document.querySelector('.watch-page');
            if (!videoPlayerContainer || !watchPage) {
              syncTheaterBtnUI(active);
              return;
            }
            videoPlayerContainer.classList.toggle('theatermodeon', active);
            watchPage.style.display = active ? 'grid' : 'flex';
            lastTheaterMode = active;
            syncTheaterBtnUI(active);
          };

          toggleTheaterMode = function() {
            var videoPlayerContainer = document.querySelector('.video-player-container');
            if (!videoPlayerContainer) return;
            var isTheaterMode = !videoPlayerContainer.classList.contains('theatermodeon');
            setStorageValue('theaterMode', String(isTheaterMode));
            applyTheaterMode(isTheaterMode);
          };

          checkTheaterMode = function() {
            var isTheaterMode = getStorageValue('theaterMode') === 'true';
            if (isTheaterMode !== lastTheaterMode) {
              applyTheaterMode(isTheaterMode);
            } else {
              syncTheaterBtnUI(isTheaterMode);
            }
          };

          ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            fsTheaterBtn.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          fsTheaterBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            if (checkIsPlayerFullscreen()) return;
            toggleTheaterMode();
          });

          checkTheaterMode();
          positionCustomButtons();
        }

        if (cBarForSettings && !cBarForSettings.querySelector('.vjs-alabaster-autoplay-btn')) {
          fsAutoplayBtn = document.createElement('button');
          fsAutoplayBtn.type = 'button';
          fsAutoplayBtn.className = 'vjs-alabaster-autoplay-btn vjs-control vjs-button';
          fsAutoplayBtn.setAttribute('title', 'autoplay off');
          fsAutoplayBtn.title = 'autoplay off';
          fsAutoplayBtn.setAttribute('aria-label', 'autoplay off');
          fsAutoplayBtn.setAttribute('role', 'switch');
          fsAutoplayBtn.setAttribute('aria-checked', 'false');
          fsAutoplayBtn.innerHTML = [
            '<span class="alabaster-autoplay-switch-track">',
            '  <span class="alabaster-autoplay-switch-thumb">',
            '    <svg class="alabaster-autoplay-icon-play" viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true">',
            '      <polygon points="7,5 19,12 7,19"></polygon>',
            '    </svg>',
            '    <svg class="alabaster-autoplay-icon-pause" viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true">',
            '      <rect x="6" y="5" width="4" height="14" rx="1"></rect>',
            '      <rect x="14" y="5" width="4" height="14" rx="1"></rect>',
            '    </svg>',
            '  </span>',
            '</span>'
          ].join('');

          syncAutoplayNextBtnUI = function() {
            if (!fsAutoplayBtn) return;
            var isAutoNextOn = isStorageFlagEnabled('play_next_video');
            var titleText = isAutoNextOn ? 'autoplay on' : 'autoplay off';
            fsAutoplayBtn.classList.toggle('is-on', isAutoNextOn);
            fsAutoplayBtn.setAttribute('aria-checked', isAutoNextOn ? 'true' : 'false');
            fsAutoplayBtn.setAttribute('title', titleText);
            fsAutoplayBtn.title = titleText;
            fsAutoplayBtn.setAttribute('aria-label', titleText);
          };

          ['mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            fsAutoplayBtn.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          fsAutoplayBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            if (typeof clearUpNextTimer === 'function') {
              clearUpNextTimer();
            }
            var nextOn = !isStorageFlagEnabled('play_next_video');
            setStorageValue('play_next_video', nextOn ? 'true' : 'false');
            syncAutoplayNextBtnUI();
            var isEndedNow = Boolean(
              isEndscreenVisible ||
              (typeof player.ended === 'function' && player.ended()) ||
              (rootEl && rootEl.classList.contains('vjs-ended'))
            );
            if (isEndedNow && typeof showEndscreen === 'function') {
              showEndscreen();
            }
          });

          syncAutoplayNextBtnUI();
          positionCustomButtons();
        }
      }

      if (rootEl && !rootEl.querySelector('.alabaster-rec-drawer')) {
        recDrawer = document.createElement('div');
        recDrawer.className = 'alabaster-rec-drawer';

        var recTopBar = document.createElement('div');
        recTopBar.className = 'alabaster-rec-top-bar';

        recHideBtn = document.createElement('button');
        recHideBtn.type = 'button';
        recHideBtn.className = 'alabaster-rec-hide-btn';
        recHideBtn.setAttribute('aria-label', 'Hide recommendations');
        recHideBtn.style.cssText = 'width:40px;height:40px;border-radius:50%;background:rgba(18, 18, 18, 0.85);border:1px solid rgba(255, 255, 255, 0.24);color:#ffffff;padding:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 0.18s ease, border-color 0.18s ease, transform 0.15s ease;';
        recHideBtn.addEventListener('mouseenter', function() {
          recHideBtn.style.background = 'rgba(38, 38, 38, 0.96)';
          recHideBtn.style.borderColor = 'rgba(255, 255, 255, 0.42)';
          recHideBtn.style.transform = 'scale(1.06)';
        });
        recHideBtn.addEventListener('mouseleave', function() {
          recHideBtn.style.background = 'rgba(18, 18, 18, 0.85)';
          recHideBtn.style.borderColor = 'rgba(255, 255, 255, 0.24)';
          recHideBtn.style.transform = 'scale(1)';
        });
        recHideBtn.innerHTML = [
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
          '  <polyline points="6 9 12 15 18 9"></polyline>',
          '</svg>'
        ].join('');

        recTopBar.appendChild(recHideBtn);

        recScroll = document.createElement('div');
        recScroll.className = 'alabaster-rec-scroll';

        recGrid = document.createElement('div');
        recGrid.className = 'alabaster-rec-grid';

        recScroll.appendChild(recGrid);
        recDrawer.appendChild(recTopBar);
        recDrawer.appendChild(recScroll);
        rootEl.appendChild(recDrawer);

        var buildRecCards = function() {
          if (isStorageFlagEnabled('disable_fs_discover')) return false;
          var list = metadataParser.readRecommended();
          if (!list || !list.length) return false;
          recGrid.innerHTML = '';

          for (var i = 0; i < list.length; i++) {
            (function(item) {
              if (!item || !item.href) return;

              var card = document.createElement('a');
              card.className = 'alabaster-rec-card';
              card.href = item.href;

              var thumbWrap = document.createElement('div');
              thumbWrap.className = 'alabaster-rec-thumb-wrap';

              var img = document.createElement('img');
              img.className = 'alabaster-rec-thumb';
              img.loading = 'lazy';
              img.alt = item.title || '';

              var triedFallback = false;
              var applyFallbackThumb = function() {
                if (triedFallback) return;
                triedFallback = true;
                if (item.fallbackThumbUrl && img.src !== item.fallbackThumbUrl) {
                  img.src = item.fallbackThumbUrl;
                }
              };

              img.addEventListener('error', applyFallbackThumb, false);
              img.addEventListener('load', function() {
                if (img.naturalWidth === 120 && img.naturalHeight === 90) {
                  applyFallbackThumb();
                }
              }, false);

              img.src = item.thumbUrl || item.fallbackThumbUrl || '';
              thumbWrap.appendChild(img);

              if (item.durationText) {
                var durBadge = document.createElement('span');
                durBadge.className = 'alabaster-rec-duration';
                durBadge.textContent = item.durationText;
                thumbWrap.appendChild(durBadge);
              }

              var metaWrap = document.createElement('div');
              metaWrap.className = 'alabaster-rec-meta';

              var titleEl = document.createElement('div');
              titleEl.className = 'alabaster-rec-title';
              titleEl.textContent = item.title || '';
              metaWrap.appendChild(titleEl);

              if (item.author) {
                var authorEl = document.createElement('div');
                authorEl.className = 'alabaster-rec-author';
                authorEl.textContent = item.author;
                metaWrap.appendChild(authorEl);
              }

              var viewsEl = document.createElement('div');
              viewsEl.className = 'video-views';
              var vcNode = document.createElement('viewcounttext');
              vcNode.style.cssText = 'margin-right: 6px;margin-left: 1px;';
              var playSym = document.createElement('span');
              playSym.className = 'alabaster-rec-play-unicode';
              playSym.textContent = '\u25B6';
              vcNode.appendChild(playSym);
              vcNode.appendChild(document.createTextNode(' ' + (item.viewCountText || '')));
              viewsEl.appendChild(vcNode);
              if (item.publishedText) {
                viewsEl.appendChild(document.createTextNode(' ' + item.publishedText));
              }
              metaWrap.appendChild(viewsEl);

              card.appendChild(thumbWrap);
              card.appendChild(metaWrap);
              recGrid.appendChild(card);
            })(list[i]);
          }

          return recGrid.children.length > 0;
        };

        var getFullHeightPx = function() {
          var pH = rootEl.clientHeight || 480;
          return Math.round(pH * 0.78);
        };

        applyRecStage = function(stage) {
          if (stage > 0 && (!checkIsPlayerFullscreen() || isStorageFlagEnabled('disable_fs_discover') || isEndscreenVisible)) {
            stage = 0;
          }
          if (stage > 0 && !buildRecCards()) return;
          recStage = stage > 0 ? 1 : 0;
          recDrawer.classList.remove('is-dragging');

          if (recStage === 0) {
            recDrawer.classList.remove('is-visible');
            recDrawer.style.transform = 'translate3d(0, 100%, 0)';
            recDrawer.style.opacity = '0';
            if (recOpenBtn) {
              recOpenBtn.classList.remove('is-open');
              recOpenBtn.setAttribute('aria-expanded', 'false');
            }
            setTimeout(function() {
              if (recStage === 0 && recDrawer) {
                recDrawer.style.display = 'none';
                recScroll.scrollTop = 0;
                if (recGrid) recGrid.innerHTML = '';
              }
            }, 280);
          } else {
            recDrawer.style.display = 'flex';
            if (recOpenBtn) {
              recOpenBtn.classList.add('is-open');
              recOpenBtn.setAttribute('aria-expanded', 'true');
            }
            var fullH = getFullHeightPx();
            recDrawer.style.height = fullH + 'px';
            compat.raf(function() {
              recDrawer.classList.add('is-visible');
              recDrawer.style.transform = 'translate3d(0, 0, 0)';
              recDrawer.style.opacity = '1';
            });
          }
        };

        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend', 'wheel'].forEach(function(evName) {
          recDrawer.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });

        var isPointInControlBarCenterGap = function(clientX, clientY, targetEl) {
          if (!checkIsPlayerFullscreen() || isStorageFlagEnabled('disable_fs_discover') || isEndscreenVisible) return false;
          if (targetEl && recOpenBtn && (targetEl === recOpenBtn || recOpenBtn.contains(targetEl))) {
            return true;
          }
          var bar = player.controlBar && player.controlBar.el && player.controlBar.el();
          if (!bar) return false;
          var barRect = bar.getBoundingClientRect();
          if (clientY < barRect.top + 4 || clientY > barRect.bottom) return false;

          if (targetEl && targetEl !== bar) {
            var curr = targetEl;
            while (curr && curr !== bar && curr !== rootEl) {
              var tag = curr.tagName ? curr.tagName.toLowerCase() : '';
              var cls = typeof curr.className === 'string' ? curr.className : '';
              if (
                tag === 'button' ||
                tag === 'input' ||
                curr.getAttribute('role') === 'slider' ||
                curr.getAttribute('role') === 'button' ||
                curr.getAttribute('role') === 'switch' ||
                cls.indexOf('vjs-progress-control') !== -1 ||
                cls.indexOf('vjs-slider') !== -1 ||
                cls.indexOf('vjs-volume') !== -1 ||
                cls.indexOf('vjs-play-control') !== -1 ||
                cls.indexOf('vjs-fullscreen-control') !== -1 ||
                cls.indexOf('vjs-picture-in-picture') !== -1 ||
                cls.indexOf('vjs-alabaster-autoplay-btn') !== -1 ||
                cls.indexOf('vjs-alabaster-theater-btn') !== -1 ||
                cls.indexOf('vjs-alabaster-comments-btn') !== -1 ||
                cls.indexOf('vjs-alabaster-settings-btn') !== -1 ||
                cls.indexOf('alabaster-repeat-bar-badge') !== -1 ||
                cls.indexOf('vjs-menu') !== -1 ||
                cls.indexOf('vjs-player-time-toggle') !== -1 ||
                cls.indexOf('vjs-time-control') !== -1
              ) {
                return false;
              }
              curr = curr.parentNode;
            }
          }

          var leftBoundary = barRect.left + 150;
          var rightBoundary = barRect.right - 100;

          var timeBtn = bar.querySelector('.vjs-player-time-toggle');
          if (timeBtn) {
            var tRect = timeBtn.getBoundingClientRect();
            if (tRect.width > 0) leftBoundary = Math.max(leftBoundary, tRect.right + 16);
          }

          var rightButtons = bar.querySelectorAll('.alabaster-repeat-bar-badge, .vjs-alabaster-autoplay-btn, .vjs-alabaster-theater-btn, .vjs-alabaster-comments-btn, .vjs-alabaster-settings-btn, .vjs-picture-in-picture-control, .vjs-fullscreen-control, .vjs-subs-caps-button, .vjs-playback-rate, .vjs-quality-selector');
          for (var i = 0; i < rightButtons.length; i++) {
            var rbRect = rightButtons[i].getBoundingClientRect();
            if (rbRect.width > 0 && rbRect.left > barRect.left + barRect.width * 0.45) {
              rightBoundary = Math.min(rightBoundary, rbRect.left - 16);
            }
          }

          return clientX >= leftBoundary && clientX <= rightBoundary;
        };

        var dragState = {
          active: false,
          engaged: false,
          source: '',
          startX: 0,
          startY: 0,
          startHeight: 0
        };
        var justFinishedDragUntil = 0;
        var consumeOutsideClickUntil = 0;

        var onDragStart = function(clientX, clientY, targetEl, sourceType) {
          if (!checkIsPlayerFullscreen() || isStorageFlagEnabled('disable_fs_discover') || isEndscreenVisible) return false;
          if (sourceType === 'bar') {
            if (recStage !== 0) return false;
            if (!isPointInControlBarCenterGap(clientX, clientY, targetEl)) return false;
          } else if (sourceType === 'topbar') {
            if (recStage === 0) return false;
          } else {
            return false;
          }

          dragState.active = true;
          dragState.engaged = false;
          dragState.source = sourceType;
          dragState.startX = clientX;
          dragState.startY = clientY;
          dragState.startHeight = recStage === 0 ? 0 : (recDrawer.getBoundingClientRect().height || getFullHeightPx());
          return true;
        };

        var onDragMove = function(clientX, clientY, evt) {
          if (!dragState.active) return;
          var dy = dragState.startY - clientY;
          var dx = clientX - dragState.startX;

          if (!dragState.engaged) {
            if (Math.abs(dy) < 18) return;
            if (Math.abs(dx) > Math.abs(dy) * 0.75) {
              dragState.active = false;
              return;
            }
            if (dragState.source === 'bar' && dy < 18) {
              dragState.active = false;
              return;
            }
            if (dragState.source === 'topbar' && dy > -16) {
              dragState.active = false;
              return;
            }
            if (!buildRecCards()) {
              dragState.active = false;
              return;
            }
            dragState.engaged = true;
            recDrawer.style.display = 'flex';
            recDrawer.classList.add('is-dragging');
          }

          if (evt && evt.cancelable) evt.preventDefault();

          var fullH = getFullHeightPx();

          if (dragState.source === 'bar') {
            var pullUp = Math.max(0, Math.min(fullH, dy));
            recDrawer.style.height = fullH + 'px';
            var offset = Math.max(0, fullH - pullUp);
            recDrawer.style.transform = 'translate3d(0, ' + offset + 'px, 0)';
            recDrawer.style.opacity = String(Math.min(1, pullUp / (fullH * 0.45)));
          } else if (dragState.source === 'topbar') {
            var pullDown = Math.max(0, -dy);
            recDrawer.style.height = fullH + 'px';
            recDrawer.style.transform = 'translate3d(0, ' + pullDown + 'px, 0)';
            recDrawer.style.opacity = String(Math.max(0, 1 - pullDown / (fullH * 0.6)));
          }
        };

        var onDragEnd = function(clientY) {
          if (!dragState.active) return;
          var wasEngaged = dragState.engaged;
          var dy = dragState.startY - clientY;
          var src = dragState.source;
          dragState.active = false;
          dragState.engaged = false;

          if (!wasEngaged) return;

          justFinishedDragUntil = compat.now() + 450;
          consumeOutsideClickUntil = compat.now() + 450;

          if (src === 'bar') {
            if (dy > 45) applyRecStage(1);
            else applyRecStage(0);
          } else if (src === 'topbar') {
            if (dy < -55) applyRecStage(0);
            else applyRecStage(1);
          }
        };

        rootEl.addEventListener('mousedown', function(evt) {
          if (evt.button !== 0) return;
          if (onDragStart(evt.clientX, evt.clientY, evt.target, 'bar')) {
            evt.stopPropagation();
          }
        }, false);

        recTopBar.addEventListener('mousedown', function(evt) {
          if (evt.button !== 0) return;
          onDragStart(evt.clientX, evt.clientY, evt.target, 'topbar');
        }, false);

        window.addEventListener('mousemove', function(evt) {
          if (!dragState.active) return;
          onDragMove(evt.clientX, evt.clientY, evt);
        }, false);

        window.addEventListener('mouseup', function(evt) {
          if (!dragState.active) return;
          onDragEnd(evt.clientY);
        }, false);

        rootEl.addEventListener('touchstart', function(evt) {
          if (!evt.touches || evt.touches.length !== 1) return;
          var t = evt.touches[0];
          onDragStart(t.clientX, t.clientY, evt.target, 'bar');
        }, { passive: true });

        recTopBar.addEventListener('touchstart', function(evt) {
          if (!evt.touches || evt.touches.length !== 1) return;
          var t = evt.touches[0];
          onDragStart(t.clientX, t.clientY, evt.target, 'topbar');
        }, { passive: true });

        window.addEventListener('touchmove', function(evt) {
          if (!dragState.active || !evt.touches || !evt.touches.length) return;
          var t = evt.touches[0];
          onDragMove(t.clientX, t.clientY, evt);
        }, { passive: false });

        window.addEventListener('touchend', function(evt) {
          if (!dragState.active) return;
          var t = (evt.changedTouches && evt.changedTouches[0]) || { clientY: dragState.startY };
          onDragEnd(t.clientY);
        }, false);

        recHideBtn.addEventListener('click', function(evt) {
          evt.preventDefault();
          evt.stopPropagation();
          if (dragState.engaged || compat.now() < justFinishedDragUntil) return;
          applyRecStage(0);
        });

        var handleOutsideDrawerInteraction = function(evt) {
          var now = compat.now();
          var target = evt.target;

          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) {
            return;
          }

          if (dragState.active || dragState.engaged || now < justFinishedDragUntil) {
            if (evt.type === 'click') {
              evt.preventDefault();
              evt.stopPropagation();
              evt.stopImmediatePropagation();
            }
            return;
          }

          if (evt.type === 'click' || evt.type === 'touchend' || evt.type === 'mouseup') {
            if (now < consumeOutsideClickUntil) {
              evt.preventDefault();
              evt.stopPropagation();
              evt.stopImmediatePropagation();
              return;
            }
          }

          if (evt.type !== 'mousedown' && evt.type !== 'touchstart') {
            return;
          }

          var cBarEl = player.controlBar && player.controlBar.el && player.controlBar.el();
          var isInsideControlBar = Boolean(
            (cBarEl && cBarEl.contains(target)) ||
            (target && target.closest && target.closest('.vjs-control-bar, .vjs-progress-control, .vjs-slider'))
          );

          var clickedOutsideRec = Boolean(
            recStage !== 0 &&
            recDrawer &&
            !recDrawer.contains(target) &&
            (!recOpenBtn || !recOpenBtn.contains(target))
          );

          var clickedOutsideDesc = Boolean(
            isFsDescOpen &&
            !isInsideControlBar &&
            fsDescDrawer &&
            !fsDescDrawer.contains(target) &&
            (!fsDescToggle || !fsDescToggle.contains(target)) &&
            !isTargetInsideTitle(target)
          );

          var clickedOutsideComments = Boolean(
            isFsCommentsOpen &&
            !isInsideControlBar &&
            fsCommentsDrawer &&
            !fsCommentsDrawer.contains(target) &&
            (!fsCommentsBtn || !fsCommentsBtn.contains(target))
          );

          var clickedOutsideTranscript = Boolean(
            isFsTranscriptOpen &&
            !isInsideControlBar &&
            fsTranscriptDrawer &&
            !fsTranscriptDrawer.contains(target)
          );

          var clickedOutsideSettings = Boolean(
            isFsSettingsOpen &&
            fsSettingsPopup &&
            !fsSettingsPopup.contains(target) &&
            (!fsSettingsBtn || !fsSettingsBtn.contains(target)) &&
            (!repeatBarBadge || !repeatBarBadge.contains(target))
          );

          if (!clickedOutsideRec && !clickedOutsideDesc && !clickedOutsideComments && !clickedOutsideTranscript && !clickedOutsideSettings) return;

          if (clickedOutsideRec && typeof applyRecStage === 'function') {
            applyRecStage(0);
          }
          if (clickedOutsideDesc && typeof setDrawerState === 'function') {
            setDrawerState(false);
          }
          if (clickedOutsideComments && typeof setCommentsDrawerState === 'function') {
            setCommentsDrawerState(false);
          }
          if (clickedOutsideTranscript && typeof setTranscriptDrawerState === 'function') {
            setTranscriptDrawerState(false);
          }
          if (clickedOutsideSettings && typeof setSettingsPopupState === 'function') {
            setSettingsPopupState(false);
          }

          if (!isInsideControlBar && !isTargetInsideTitle(target)) {
            consumeOutsideClickUntil = now + 450;
            evt.preventDefault();
            evt.stopPropagation();
            evt.stopImmediatePropagation();
          }
        };

        ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'mouseup', 'click'].forEach(function(evName) {
          rootEl.addEventListener(evName, handleOutsideDrawerInteraction, true);
        });

        document.addEventListener('keydown', function(evt) {
          if (evt.key === 'Escape') {
            if (window.Alabaster._lyricShareOpen && typeof closeLyricShareModal === 'function') {
              evt.preventDefault();
              closeLyricShareModal(false);
              return;
            }
            if (window.Alabaster._gifMakerOpen && typeof closeGifMaker === 'function') {
              evt.preventDefault();
              closeGifMaker();
              return;
            }
            if (recStage !== 0) applyRecStage(0);
            if (isFsCommentsOpen && typeof setCommentsDrawerState === 'function') setCommentsDrawerState(false);
            if (isFsTranscriptOpen && typeof setTranscriptDrawerState === 'function') setTranscriptDrawerState(false);
            if (isFsSettingsOpen && typeof setSettingsPopupState === 'function') setSettingsPopupState(false);
            return;
          }

          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (evt.repeat || evt.ctrlKey || evt.altKey || evt.metaKey) return;

          var activeEl = document.activeElement;
          var activeTag = activeEl && activeEl.tagName ? activeEl.tagName.toLowerCase() : '';
          var targetTag = evt.target && evt.target.tagName ? evt.target.tagName.toLowerCase() : '';
          if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || (activeEl && activeEl.isContentEditable) ||
              targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select' || (evt.target && evt.target.isContentEditable)) {
            return;
          }

          if (evt.key === 'c' || evt.key === 'C') {
            if (typeof toggleCaptionsByUser === 'function' && toggleCaptionsByUser()) {
              evt.preventDefault();
              evt.stopPropagation();
            }
            return;
          }

          if (evt.key === 'v' || evt.key === 'V') {
            if (isStorageFlagEnabled('disable_rec_shortcut')) return;
            if (!checkIsPlayerFullscreen() || isStorageFlagEnabled('disable_fs_discover') || isEndscreenVisible) return;
            evt.preventDefault();
            applyRecStage(recStage === 0 ? 1 : 0);
          }
        }, false);

        var cBar = player.controlBar && player.controlBar.el && player.controlBar.el();
        if (cBar && !cBar.querySelector('.alabaster-rec-open-btn')) {
          recOpenBtn = document.createElement('button');
          recOpenBtn.type = 'button';
          recOpenBtn.className = 'alabaster-rec-open-btn';
          recOpenBtn.setAttribute('aria-label', 'Show recommendations');
          recOpenBtn.setAttribute('aria-expanded', 'false');
          recOpenBtn.style.cssText = 'position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:38px;height:38px;border-radius:50%;background:rgba(20, 20, 20, 0.78);border:1px solid rgba(255, 255, 255, 0.24);color:#ffffff;padding:0;display:none;align-items:center;justify-content:center;cursor:pointer;z-index:30;box-shadow:0 4px 16px rgba(0,0,0,0.45);transition:background 0.18s ease, border-color 0.18s ease, transform 0.15s ease, opacity 0.2s ease;';
          recOpenBtn.addEventListener('mouseenter', function() {
            recOpenBtn.style.background = 'rgba(42, 42, 42, 0.92)';
            recOpenBtn.style.borderColor = 'rgba(255, 255, 255, 0.42)';
            recOpenBtn.style.transform = 'translateX(-50%) scale(1.06)';
          });
          recOpenBtn.addEventListener('mouseleave', function() {
            recOpenBtn.style.background = 'rgba(20, 20, 20, 0.78)';
            recOpenBtn.style.borderColor = 'rgba(255, 255, 255, 0.24)';
            recOpenBtn.style.transform = 'translateX(-50%) scale(1)';
          });
          recOpenBtn.innerHTML = [
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
            '  <polyline points="18 15 12 9 6 15"></polyline>',
            '</svg>'
          ].join('');

          recOpenBtn.addEventListener('mousedown', function(evt) {
            if (evt.button === 0) {
              onDragStart(evt.clientX, evt.clientY, recOpenBtn, 'bar');
            }
            evt.stopPropagation();
          }, false);

          recOpenBtn.addEventListener('touchstart', function(evt) {
            if (evt.touches && evt.touches.length === 1) {
              var t = evt.touches[0];
              onDragStart(t.clientX, t.clientY, recOpenBtn, 'bar');
            }
            evt.stopPropagation();
          }, { passive: true });

          ['pointerdown', 'touchend'].forEach(function(evName) {
            recOpenBtn.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          recOpenBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            if (dragState.engaged || compat.now() < justFinishedDragUntil) return;
            applyRecStage(recStage === 0 ? 1 : 0);
          });

          cBar.appendChild(recOpenBtn);

          positionRecOpenBtn = function() {
            if (!recOpenBtn || !rootEl || recOpenBtn.style.display === 'none') return;
            var bar = player.controlBar && player.controlBar.el && player.controlBar.el();
            if (!bar) return;
            var barRect = bar.getBoundingClientRect();
            if (!barRect.width || !barRect.height) return;

            var btnW = recOpenBtn.offsetWidth || 38;
            var btnH = recOpenBtn.offsetHeight || 38;
            var margin = 10;
            var halfNeed = btnW * 0.5 + margin;
            var barCenter = barRect.left + barRect.width * 0.5;
            var rowTop = barRect.bottom - Math.max(btnH + 24, 60);
            var rowBottom = barRect.bottom + 4;

            var intervals = [];
            var collectControls = function(container) {
              var kids = container.children;
              for (var i = 0; i < kids.length; i++) {
                var el = kids[i];
                if (!el || el === recOpenBtn) continue;
                var cls = typeof el.className === 'string' ? el.className : '';
                if (
                  cls.indexOf('vjs-progress-control') !== -1 ||
                  cls.indexOf('vjs-custom-control-spacer') !== -1 ||
                  cls.indexOf('vjs-spacer') !== -1 ||
                  cls.indexOf('vjs-hidden') !== -1 ||
                  cls.indexOf('alabaster-rec-open-btn') !== -1
                ) {
                  continue;
                }
                var r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                if (r.width > barRect.width * 0.65 && el.children && el.children.length > 0) {
                  collectControls(el);
                  continue;
                }
                if (r.bottom < rowTop || r.top > rowBottom) continue;
                intervals.push({ left: r.left, right: r.right });
              }
            };
            collectControls(bar);

            var centerOverlaps = false;
            for (var j = 0; j < intervals.length; j++) {
              if (intervals[j].right > barCenter - halfNeed && intervals[j].left < barCenter + halfNeed) {
                centerOverlaps = true;
                break;
              }
            }

            if (!centerOverlaps) {
              recOpenBtn.style.left = '50%';
              recOpenBtn.style.bottom = '12px';
              return;
            }

            intervals.sort(function(a, b) { return a.left - b.left; });
            var merged = [];
            for (var m = 0; m < intervals.length; m++) {
              var cur = intervals[m];
              if (!merged.length || cur.left > merged[merged.length - 1].right) {
                merged.push({ left: cur.left, right: cur.right });
              } else {
                merged[merged.length - 1].right = Math.max(merged[merged.length - 1].right, cur.right);
              }
            }

            var bestGapStart = 0;
            var bestGapEnd = 0;
            var bestGapWidth = 0;
            for (var g = 0; g < merged.length - 1; g++) {
              var gStart = merged[g].right;
              var gEnd = merged[g + 1].left;
              var gWidth = gEnd - gStart;
              if (gWidth > bestGapWidth) {
                bestGapWidth = gWidth;
                bestGapStart = gStart;
                bestGapEnd = gEnd;
              }
            }

            if (bestGapWidth >= btnW + margin * 2) {
              var gapMid = (bestGapStart + bestGapEnd) * 0.5;
              recOpenBtn.style.left = Math.round(gapMid - barRect.left) + 'px';
              recOpenBtn.style.bottom = '12px';
              return;
            }

            var topMost = barRect.top;
            var progEl = bar.querySelector('.vjs-progress-control');
            if (progEl) {
              var pRect = progEl.getBoundingClientRect();
              if (pRect.height > 0 && pRect.top < topMost) {
                topMost = pRect.top;
              }
            }
            var liftPx = Math.max(56, Math.round(barRect.bottom - topMost + 10));
            recOpenBtn.style.left = '50%';
            recOpenBtn.style.bottom = liftPx + 'px';
          };

          window.addEventListener('resize', positionRecOpenBtn, false);
          player.on('useractive', positionRecOpenBtn);
          if (typeof window.ResizeObserver === 'function') {
            try {
              recBarResizeObserver = new ResizeObserver(function() {
                positionRecOpenBtn();
              });
              recBarResizeObserver.observe(cBar);
            } catch (_) {}
          }
        }
      }

      if (rootEl && !rootEl.querySelector('.alabaster-endscreen-overlay')) {
        endscreenOverlay = document.createElement('div');
        endscreenOverlay.className = 'alabaster-endscreen-overlay';

        endscreenGrid = document.createElement('div');
        endscreenGrid.className = 'alabaster-endscreen-grid';

        upnextWrap = document.createElement('div');
        upnextWrap.className = 'alabaster-upnext-wrap';

        endscreenOverlay.appendChild(endscreenGrid);
        endscreenOverlay.appendChild(upnextWrap);
        rootEl.appendChild(endscreenOverlay);

        var upNextIntervalId = 0;
        var upNextSessionToken = 0;

        clearUpNextTimer = function() {
          upNextSessionToken++;
          if (upNextIntervalId) {
            clearInterval(upNextIntervalId);
            upNextIntervalId = 0;
          }
        };

        var extractNextVideoId = function(item) {
          if (!item) return '';
          var rawHref = String(item.href || '').trim();
          var rawThumb = String(item.thumbUrl || item.fallbackThumbUrl || '').trim();
          var match = rawHref.match(/[?&](?:v|id)=([a-zA-Z0-9_-]{11})/) ||
                      rawThumb.match(/\/vi\/([a-zA-Z0-9_-]{11})\//) ||
                      rawHref.match(/\/(?:watch|v|embed)\/([a-zA-Z0-9_-]{11})/) ||
                      rawHref.match(/[?&](?:v|id)=([^&#]+)/);
          return (match && match[1]) ? match[1].trim() : '';
        };

        var buildRedirectWatchUrl = function(item) {
          var nextId = extractNextVideoId(item);
          if (nextId) {
            return '/watch?v=' + encodeURIComponent(nextId);
          }
          return (item && item.href) ? item.href : '';
        };

        var formatCleanCardStats = function(item) {
          var cleanViews = String((item && item.viewCountText) || '').replace(/^[•|\-–—\s]+|[•|\-–—\s]+$/g, '').trim();
          var cleanPub = String((item && item.publishedText) || '').replace(/^[•|\-–—\s]+|[•|\-–—\s]+$/g, '').trim();
          if (cleanViews && cleanPub) {
            return cleanViews + ' \u2022 ' + cleanPub;
          }
          return cleanViews || cleanPub;
        };

        var buildEndscreenCards = function() {
          if (isStorageFlagEnabled('disable_endscreen_rec')) return false;
          var list = metadataParser.readRecommended();
          if (!list || !list.length) return false;

          var pool = [];
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].href) pool.push(list[i]);
          }
          if (!pool.length) return false;

          for (var j = pool.length - 1; j > 0; j--) {
            var swapIdx = Math.floor(Math.random() * (j + 1));
            var tmp = pool[j];
            pool[j] = pool[swapIdx];
            pool[swapIdx] = tmp;
          }

          var picked = pool.slice(0, 3);
          endscreenGrid.innerHTML = '';

          for (var k = 0; k < picked.length; k++) {
            (function(item) {
              var card = document.createElement('a');
              card.className = 'alabaster-endscreen-card';
              card.href = item.href;

              var thumbWrap = document.createElement('div');
              thumbWrap.className = 'alabaster-endscreen-thumb-wrap';

              var img = document.createElement('img');
              img.className = 'alabaster-endscreen-thumb';
              img.loading = 'eager';
              img.alt = item.title || '';

              var triedFallback = false;
              var applyFallback = function() {
                if (triedFallback) return;
                triedFallback = true;
                if (item.fallbackThumbUrl && img.src !== item.fallbackThumbUrl) {
                  img.src = item.fallbackThumbUrl;
                }
              };
              img.addEventListener('error', applyFallback, false);
              img.addEventListener('load', function() {
                if (img.naturalWidth === 120 && img.naturalHeight === 90) {
                  applyFallback();
                }
              }, false);
              img.src = item.thumbUrl || item.fallbackThumbUrl || '';
              thumbWrap.appendChild(img);

              if (item.durationText) {
                var durEl = document.createElement('span');
                durEl.className = 'alabaster-endscreen-duration';
                durEl.textContent = item.durationText;
                thumbWrap.appendChild(durEl);
              }

              var infoWrap = document.createElement('div');
              infoWrap.className = 'alabaster-endscreen-info';

              var titleEl = document.createElement('div');
              titleEl.className = 'alabaster-endscreen-title';
              titleEl.textContent = item.title || '';
              infoWrap.appendChild(titleEl);

              if (item.author) {
                var authorEl = document.createElement('div');
                authorEl.className = 'alabaster-endscreen-author';
                authorEl.textContent = item.author;
                infoWrap.appendChild(authorEl);
              }

              var statsStr = formatCleanCardStats(item);
              if (statsStr) {
                var statsEl = document.createElement('div');
                statsEl.className = 'alabaster-endscreen-stats';
                statsEl.textContent = statsStr;
                infoWrap.appendChild(statsEl);
              }

              card.appendChild(thumbWrap);
              card.appendChild(infoWrap);

              ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
                card.addEventListener(evName, function(evt) {
                  evt.stopPropagation();
                }, false);
              });

              endscreenGrid.appendChild(card);
            })(picked[k]);
          }

          return endscreenGrid.children.length > 0;
        };

        var buildUpNextView = function() {
          var list = metadataParser.readRecommended();
          if (!list || !list.length) return false;
          var nextItem = null;
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].href) {
              nextItem = list[i];
              break;
            }
          }
          if (!nextItem) return false;

          var redirectUrl = buildRedirectWatchUrl(nextItem);
          if (!redirectUrl) return false;

          clearUpNextTimer();
          var userToken = upNextSessionToken;
          upnextWrap.innerHTML = '';

          var headerRow = document.createElement('div');
          headerRow.className = 'alabaster-upnext-header';

          var labelEl = document.createElement('div');
          labelEl.className = 'alabaster-upnext-label';
          labelEl.appendChild(document.createTextNode('Up next in '));
          var countSpan = document.createElement('span');
          countSpan.className = 'alabaster-upnext-count';
          countSpan.textContent = '3';
          labelEl.appendChild(countSpan);

          var cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'alabaster-upnext-cancel';
          cancelBtn.setAttribute('aria-label', 'Cancel autoplay');
          cancelBtn.innerHTML = [
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
            '  <line x1="18" y1="6" x2="6" y2="18"></line>',
            '  <line x1="6" y1="6" x2="18" y2="18"></line>',
            '</svg>'
          ].join('');

          headerRow.appendChild(labelEl);
          headerRow.appendChild(cancelBtn);

          var cardLink = document.createElement('a');
          cardLink.className = 'alabaster-upnext-card';
          cardLink.href = redirectUrl;

          var thumbBox = document.createElement('div');
          thumbBox.className = 'alabaster-upnext-thumb-box';

          var img = document.createElement('img');
          img.className = 'alabaster-upnext-thumb';
          img.loading = 'eager';
          img.alt = nextItem.title || '';

          var triedFallback = false;
          var applyFallback = function() {
            if (triedFallback) return;
            triedFallback = true;
            if (nextItem.fallbackThumbUrl && img.src !== nextItem.fallbackThumbUrl) {
              img.src = nextItem.fallbackThumbUrl;
            }
          };
          img.addEventListener('error', applyFallback, false);
          img.addEventListener('load', function() {
            if (img.naturalWidth === 120 && img.naturalHeight === 90) {
              applyFallback();
            }
          }, false);
          img.src = nextItem.thumbUrl || nextItem.fallbackThumbUrl || '';
          thumbBox.appendChild(img);

          if (nextItem.durationText) {
            var durBadge = document.createElement('span');
            durBadge.className = 'alabaster-upnext-duration';
            durBadge.textContent = nextItem.durationText;
            thumbBox.appendChild(durBadge);
          }

          var metaBox = document.createElement('div');
          metaBox.className = 'alabaster-upnext-meta';

          var titleEl = document.createElement('div');
          titleEl.className = 'alabaster-upnext-title';
          titleEl.textContent = nextItem.title || '';
          metaBox.appendChild(titleEl);

          if (nextItem.author) {
            var authorEl = document.createElement('div');
            authorEl.className = 'alabaster-upnext-author';
            authorEl.textContent = nextItem.author;
            metaBox.appendChild(authorEl);
          }

          cardLink.appendChild(thumbBox);
          cardLink.appendChild(metaBox);

          upnextWrap.appendChild(headerRow);
          upnextWrap.appendChild(cardLink);

          ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
            upnextWrap.addEventListener(evName, function(evt) {
              evt.stopPropagation();
            }, false);
          });

          cancelBtn.addEventListener('click', function(evt) {
            evt.preventDefault();
            evt.stopPropagation();
            clearUpNextTimer();
            if (!isStorageFlagEnabled('disable_endscreen_rec') && buildEndscreenCards()) {
              upnextWrap.style.setProperty('display', 'none', 'important');
              endscreenGrid.style.setProperty('display', 'grid', 'important');
            } else {
              hideEndscreen();
            }
          });

          var remainingSeconds = 3;
          upNextIntervalId = setInterval(function() {
            if (userToken !== upNextSessionToken || !isEndscreenVisible || !isStorageFlagEnabled('play_next_video')) {
              clearUpNextTimer();
              return;
            }
            remainingSeconds--;
            if (remainingSeconds <= 0) {
              if (userToken !== upNextSessionToken || !isEndscreenVisible || !isStorageFlagEnabled('play_next_video')) {
                clearUpNextTimer();
                return;
              }
              countSpan.textContent = '0';
              clearUpNextTimer();
              window.location.href = redirectUrl;
            } else {
              countSpan.textContent = String(remainingSeconds);
            }
          }, 1000);

          return true;
        };

        showEndscreen = function() {
          if (!endscreenOverlay || !rootEl) return;
          clearUpNextTimer();
          if (window.Alabaster._repeatSection && window.Alabaster._repeatSection.active) {
            hideEndscreen();
            return;
          }
          var vNode = (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video');
          var loopOn = Boolean((vNode && (vNode.loop || vNode.hasAttribute('loop'))) || (typeof player.loop === 'function' && player.loop()));
          if (loopOn) {
            hideEndscreen();
            return;
          }

          isEndscreenVisible = true;
          var autoplayNextEnabled = isStorageFlagEnabled('play_next_video');

          if (autoplayNextEnabled && buildUpNextView()) {
            endscreenGrid.style.setProperty('display', 'none', 'important');
            upnextWrap.style.setProperty('display', 'flex', 'important');
          } else if (!isStorageFlagEnabled('disable_endscreen_rec') && buildEndscreenCards()) {
            upnextWrap.style.setProperty('display', 'none', 'important');
            endscreenGrid.style.setProperty('display', 'grid', 'important');
          } else {
            hideEndscreen();
            return;
          }

          if (typeof applyRecStage === 'function') {
            applyRecStage(0);
          }
          if (recOpenBtn) {
            recOpenBtn.style.display = 'none';
            recOpenBtn.classList.remove('is-open');
            recOpenBtn.setAttribute('aria-expanded', 'false');
          }
          if (recDrawer) {
            recStage = 0;
            recDrawer.classList.remove('is-visible');
            recDrawer.style.display = 'none';
            if (recGrid) recGrid.innerHTML = '';
          }

          rootEl.classList.add('alabaster-endscreen-active');
          endscreenOverlay.style.display = 'flex';
          if (typeof syncFullscreenTitleBarVisibility === 'function') {
            syncFullscreenTitleBarVisibility(true);
          }
          compat.raf(function() {
            if (isEndscreenVisible && endscreenOverlay) {
              endscreenOverlay.classList.add('is-visible');
            }
          });
        };

        hideEndscreen = function() {
          clearUpNextTimer();
          var wasVisible = isEndscreenVisible;
          isEndscreenVisible = false;
          if (rootEl) rootEl.classList.remove('alabaster-endscreen-active');
          if (endscreenOverlay) {
            endscreenOverlay.classList.remove('is-visible');
            setTimeout(function() {
              if (!isEndscreenVisible && endscreenOverlay) {
                endscreenOverlay.style.display = 'none';
                if (endscreenGrid) endscreenGrid.innerHTML = '';
                if (upnextWrap) upnextWrap.innerHTML = '';
              }
            }, 220);
          }
          if (wasVisible && typeof syncFullscreenTitleBarVisibility === 'function') {
            syncFullscreenTitleBarVisibility(true);
          }
        };

        window.Alabaster._hideEndscreen = hideEndscreen;

        var hideEndscreenIfNotEnded = function() {
          if (!isEndscreenVisible) return;
          var isEndedNow = Boolean(
            (typeof player.ended === 'function' && player.ended()) ||
            (rootEl && rootEl.classList.contains('vjs-ended'))
          );
          if (!isEndedNow) {
            hideEndscreen();
          }
        };

        player.on('ended', showEndscreen);
        player.on('play', hideEndscreen);
        player.on('playing', hideEndscreen);
        player.on('seeking', hideEndscreen);
        player.on('loadstart', hideEndscreen);
        player.on('seeked', hideEndscreenIfNotEnded);
        player.on('timeupdate', hideEndscreenIfNotEnded);
        player.on('dispose', function() {
          clearUpNextTimer();
          if (window.Alabaster._hideEndscreen === hideEndscreen) {
            window.Alabaster._hideEndscreen = null;
          }
        });
      }

      var loopInd = document.getElementById('loopedIndicator');
      if (loopInd) {
        if (rootEl && loopInd.parentNode !== rootEl) {
          rootEl.appendChild(loopInd);
        }
        loopInd.style.cssText = 'position:absolute;bottom:80px;left:50%;transform:translateX(-50%);background:rgba(15,15,15,0.9);color:#fff;padding:14px 20px;border-radius:12px;z-index:40;display:none;align-items:center;flex-direction:column;font-family:"poketube flex","PokeTube Flex",-apple-system,sans-serif;font-size:13px;pointer-events:auto;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,0.6);border:1px solid rgba(255,255,255,0.08);max-width:42em;';
        loopInd.innerHTML = '<span style="color:#bbb;line-height:1.4;">The video is taking a long time to buffer. Try refreshing the page to fix this issue.</span>';
        window.Alabaster._showLoopedIndicator = function() {
          loopInd.style.display = 'flex';
        };
        window.Alabaster._hideLoopedIndicator = function() {
          loopInd.style.display = 'none';
        };
      }

      if (rootEl && !rootEl.querySelector('.vjs-alabaster-error-overlay')) {
        var errOverlay = document.createElement('div');
        errOverlay.className = 'vjs-alabaster-error-overlay';
        errOverlay.style.cssText = 'position:absolute;inset:0;z-index:45;display:none;align-items:center;justify-content:center;padding:5% 8%;box-sizing:border-box;background:radial-gradient(circle at 73% 50%, rgba(168, 28, 240, 0.24) 0%, rgba(255, 42, 133, 0.08) 28%, rgba(15, 15, 15, 0.98) 65%), #0f0f0f;color:#fff;user-select:none;pointer-events:auto;font-family:"poketube flex","PokeTube Flex",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

        var layoutWrap = document.createElement('div');
        layoutWrap.style.cssText = 'display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:100%;max-width:720px;gap:32px;flex-wrap:wrap;';

        var leftCol = document.createElement('div');
        leftCol.style.cssText = 'flex:1 1 260px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;text-align:left;gap:10px;';

        var errHeadline = document.createElement('div');
        errHeadline.style.cssText = 'font-size:clamp(20px, 3vw, 28px);font-weight:700;line-height:1.2;color:#ffffff;letter-spacing:-0.2px;margin:0;';
        errHeadline.textContent = 'Video unavailable';

        var errSubText = document.createElement('div');
        errSubText.style.cssText = 'font-size:clamp(13px, 1.6vw, 15px);font-weight:400;line-height:1.45;color:#aaaaaa;max-width:380px;margin:0;';
        errSubText.textContent = 'An error occurred while loading the media streams. Please try again later.';

        var btnWrap = document.createElement('div');
        btnWrap.style.cssText = 'display:flex;flex-direction:row;align-items:center;margin-top:8px;gap:12px;';

        var refreshOnRetryClick = false;
        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.style.cssText = 'padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.1);color:#fff;font-size:13px;font-weight:600;cursor:pointer;transition:background 0.15s ease;';
        retryBtn.textContent = 'Retry';
        retryBtn.addEventListener('mouseenter', function() { retryBtn.style.background = 'rgba(255,255,255,0.2)'; });
        retryBtn.addEventListener('mouseleave', function() { retryBtn.style.background = 'rgba(255,255,255,0.1)'; });
        retryBtn.addEventListener('click', function(evt) {
          evt.stopPropagation();
          if (window.Alabaster.testErrorActive) {
            window.Alabaster.DisableTestUI();
            return;
          }
          if (refreshOnRetryClick) {
            window.location.reload();
            return;
          }
          errOverlay.style.display = 'none';
          if (typeof onRetryCallback === 'function') {
            onRetryCallback();
          }
        });

        var reportBtn = document.createElement('a');
        reportBtn.href = 'https://codeberg.org/ashleyirispuppy/poke/issues/new?template=issue_template%2fplayer-bug.yml';
        reportBtn.target = '_blank';
        reportBtn.style.cssText = 'padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-block;transition:background 0.15s ease;';
        reportBtn.textContent = 'Report the issue';
        reportBtn.addEventListener('mouseenter', function() { reportBtn.style.background = 'rgba(255,255,255,0.1)'; });
        reportBtn.addEventListener('mouseleave', function() { reportBtn.style.background = 'transparent'; });

        btnWrap.appendChild(retryBtn);
        btnWrap.appendChild(reportBtn);

        leftCol.appendChild(errHeadline);
        leftCol.appendChild(errSubText);
        leftCol.appendChild(btnWrap);

        var rightCol = document.createElement('div');
        rightCol.style.cssText = 'flex:0 0 auto;display:flex;align-items:center;justify-content:center;margin:0 auto;';
        rightCol.innerHTML = [
          '<svg width="180" height="180" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:clamp(110px, 18vw, 170px);height:auto;overflow:visible;">',
          '  <defs>',
          '    <linearGradient id="alabasterSimpleIGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
          '      <stop offset="0%" stop-color="#ff5e97"/>',
          '      <stop offset="50%" stop-color="#a31aff"/>',
          '      <stop offset="100%" stop-color="#ff2a85"/>',
          '    </linearGradient>',
          '  </defs>',
          '  <circle cx="90" cy="90" r="75" fill="rgba(255,255,255,0.06)"/>',
          '  <circle cx="90" cy="52" r="12" fill="url(#alabasterSimpleIGrad)"/>',
          '  <rect x="78" y="76" width="24" height="62" rx="12" fill="url(#alabasterSimpleIGrad)"/>',
          '</svg>'
        ].join('');

        layoutWrap.appendChild(leftCol);
        layoutWrap.appendChild(rightCol);
        errOverlay.appendChild(layoutWrap);
        ['click', 'mousedown', 'pointerdown', 'touchstart', 'touchend'].forEach(function(evName) {
          errOverlay.addEventListener(evName, function(evt) {
            evt.stopPropagation();
          }, false);
        });
        rootEl.appendChild(errOverlay);

        window.Alabaster._showErrorUI = function(subMsg, headlineMsg, isTest, forceRefresh) {
          disableVjsErrorOverlay(player);
          window.Alabaster._pendingErrorUI = null;
          refreshOnRetryClick = Boolean(forceRefresh);
          retryBtn.textContent = refreshOnRetryClick ? 'Refresh page' : 'Retry';
          errHeadline.textContent = headlineMsg || 'Video unavailable';
          errSubText.textContent = subMsg || 'An error occurred while loading the media streams. Please try again later.';
          errOverlay.style.display = 'flex';
        };

        window.Alabaster._hideErrorUI = function() {
          window.Alabaster._pendingErrorUI = null;
          refreshOnRetryClick = false;
          retryBtn.textContent = 'Retry';
          errOverlay.style.display = 'none';
        };

        if (window.Alabaster._pendingErrorUI) {
          var pendingErr = window.Alabaster._pendingErrorUI;
          window.Alabaster._pendingErrorUI = null;
          window.Alabaster._showErrorUI(pendingErr.subMsg, pendingErr.headlineMsg, pendingErr.isTest, pendingErr.forceRefresh);
        }
      }

      var syncFullscreenTitleBarVisibility = function(skipEndscreenSync) {
        if (!rootEl) return;
        var isFs = checkIsPlayerFullscreen();
        syncFullscreenBorderRadius(isFs);

        if (lyricCardModalOpen && typeof updateLyricCardStageBounds === 'function') {
          updateLyricCardStageBounds();
        }

        if (!isFs) {
          isFsDescOpen = false;
          isFsCommentsOpen = false;
        }

        if (isFsTranscriptOpen && typeof updateActiveTranscriptCue === 'function') {
          compat.raf(function() {
            updateActiveTranscriptCue(true);
          });
        }

        if (typeof syncTranscriptMenuVisibility === 'function') {
          syncTranscriptMenuVisibility();
        }

        if (typeof syncAutoplayNextBtnUI === 'function') {
          syncAutoplayNextBtnUI();
        }

        if (typeof checkTheaterMode === 'function') {
          checkTheaterMode();
        }

        if (skipEndscreenSync !== true && isEndscreenVisible && !isStorageFlagEnabled('play_next_video')) {
          if (isStorageFlagEnabled('disable_endscreen_rec')) {
            if (typeof clearUpNextTimer === 'function') clearUpNextTimer();
            if (typeof hideEndscreen === 'function') {
              hideEndscreen();
              return;
            }
          } else if (upnextWrap && upnextWrap.style.display !== 'none') {
            if (typeof clearUpNextTimer === 'function') clearUpNextTimer();
            if (typeof showEndscreen === 'function') {
              showEndscreen();
              return;
            }
          }
        }

        bindTitleClickHandlers();
        positionCustomButtons();
        if (typeof syncYoutubeCaptionsUI === 'function') {
          syncYoutubeCaptionsUI();
        }
        if (typeof syncRepeatIndicatorsUI === 'function') {
          syncRepeatIndicatorsUI();
        }

        var useLegacyDescButton = isStorageFlagEnabled('legacy_desc_btn');
        var hasDescriptionNode = Boolean(document.querySelector('.descriptionHtml'));
        var hasCommentsNode = hasValidCommentsOnPage();

        var titleBars = rootEl.querySelectorAll('.vjs-title-bar, [class*="vjs-title-bar"]');
        for (var i = 0; i < titleBars.length; i++) {
          var node = titleBars[i];
          if (node.classList.contains('vjs-title-bar-description') || (node.className && String(node.className).indexOf('description') !== -1)) {
            continue;
          }
          if (!isFs || isEndscreenVisible) {
            node.style.setProperty('display', 'none', 'important');
            node.style.setProperty('visibility', 'hidden', 'important');
            node.style.setProperty('opacity', '0', 'important');
          } else {
            node.style.removeProperty('display');
            node.style.removeProperty('visibility');
            node.style.removeProperty('opacity');
          }
        }

        var titleEls = getTitleElements();
        for (var t = 0; t < titleEls.length; t++) {
          var tElNode = titleEls[t];
          if (isFs && hasDescriptionNode && !useLegacyDescButton) {
            tElNode.classList.add('alabaster-title-clickable');
          } else {
            tElNode.classList.remove('alabaster-title-clickable');
          }
        }

        updateTitleBarDescVisibility(isFs);

        if (fsDescToggle && fsDescDrawer) {
          if (isFs && hasDescriptionNode && useLegacyDescButton) {
            fsDescToggle.style.display = 'inline-flex';
            syncDescToggleWithUserActivity();
          } else {
            fsDescToggle.style.display = 'none';
            fsDescToggle.classList.remove('is-expanded');
            fsDescToggle.classList.remove('is-controls-hidden');
            fsDescToggle.setAttribute('aria-expanded', 'false');
          }

          if (!isFs || !hasDescriptionNode) {
            fsDescDrawer.classList.remove('is-visible');
            fsDescDrawer.style.display = 'none';
            if (fsDescBody) fsDescBody.innerHTML = '';
          } else if (isFsDescOpen) {
            populateDescriptionVerbatim();
          }
        }

        if (fsCommentsBtn && fsCommentsDrawer) {
          if (isFs && hasCommentsNode) {
            fsCommentsBtn.style.setProperty('display', 'inline-flex', 'important');
          } else {
            fsCommentsBtn.style.setProperty('display', 'none', 'important');
            fsCommentsBtn.classList.remove('is-active');
            fsCommentsBtn.setAttribute('aria-expanded', 'false');
            fsCommentsDrawer.classList.remove('is-visible');
            fsCommentsDrawer.style.display = 'none';
            if (fsCommentsBody) fsCommentsBody.innerHTML = '';
          }
        }

        if (fsTheaterBtn) {
          var hasTheaterContainers = Boolean(document.querySelector('.video-player-container') && document.querySelector('.watch-page'));
          if (!isFs && hasTheaterContainers) {
            fsTheaterBtn.style.setProperty('display', 'inline-flex', 'important');
          } else {
            fsTheaterBtn.style.setProperty('display', 'none', 'important');
          }
        }

        if (fsSettingsBtn) {
          fsSettingsBtn.style.setProperty('display', 'inline-flex', 'important');
        }

        if (recOpenBtn && recDrawer) {
          var hasRecNode = Boolean(document.querySelector('.recommended-list .video'));
          var discoverDisabled = isStorageFlagEnabled('disable_fs_discover');
          if (isFs && hasRecNode && !discoverDisabled && !isEndscreenVisible) {
            recOpenBtn.style.display = 'inline-flex';
            if (typeof positionRecOpenBtn === 'function') {
              positionRecOpenBtn();
              compat.raf(positionRecOpenBtn);
              setTimeout(positionRecOpenBtn, 120);
            }
          } else {
            recOpenBtn.style.display = 'none';
            recOpenBtn.classList.remove('is-open');
            recOpenBtn.setAttribute('aria-expanded', 'false');
            recStage = 0;
            recDrawer.classList.remove('is-visible');
            recDrawer.style.display = 'none';
            if (recGrid) recGrid.innerHTML = '';
          }
        }
      };

      var bar = player.controlBar;
      if (bar) {
        var barEl = bar.el && bar.el();
        if (barEl && !barEl.querySelector('.vjs-player-time-toggle')) {
          var timeBtn = document.createElement('button');
          timeBtn.type = 'button';
          timeBtn.className = 'vjs-button vjs-control vjs-player-time-toggle';
          var textSpan = document.createElement('span');
          textSpan.className = 'vjs-control-text';
          textSpan.textContent = '-0:00 / 0:00';
          timeBtn.appendChild(textSpan);

          var showCurrentMode = false;
          var cachedValidDur = 0;
          var refreshTimeLabel = function() {
            var rawDur = player.duration();
            if (typeof rawDur === 'number' && !isNaN(rawDur) && isFinite(rawDur) && rawDur > 0) {
              cachedValidDur = rawDur;
            }
            var dur = cachedValidDur || 0;
            var isEnded = Boolean(
              (typeof player.ended === 'function' && player.ended()) ||
              (rootEl && rootEl.classList.contains('vjs-ended'))
            );
            var cur = isEnded ? dur : (player.currentTime() || 0);
            if (dur > 0 && cur > dur) cur = dur;
            var rem = isEnded ? 0 : Math.max(0, dur - cur);
            if (showCurrentMode) {
              textSpan.textContent = compat.formatClock(cur) + ' / ' + compat.formatClock(dur);
            } else {
              textSpan.textContent = '-' + compat.formatClock(rem) + ' / ' + compat.formatClock(dur);
            }
          };

          timeBtn.addEventListener('click', function() {
            showCurrentMode = !showCurrentMode;
            refreshTimeLabel();
          });

          player.on('timeupdate', refreshTimeLabel);
          player.on('loadedmetadata', refreshTimeLabel);
          player.on('durationchange', refreshTimeLabel);
          player.on('ended', refreshTimeLabel);
          barEl.appendChild(timeBtn);
        }
      }

      if (rootEl && !rootEl.querySelector('.alabaster-hold-2x-pill')) {
        var hold2xPill = document.createElement('div');
        hold2xPill.className = 'alabaster-hold-2x-pill';
        hold2xPill.innerHTML = [
          '<span>2x</span>',
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" style="display:block;">',
          '  <polygon points="4,5 12,12 4,19"></polygon>',
          '  <polygon points="12,5 20,12 12,19"></polygon>',
          '</svg>'
        ].join('');
        rootEl.appendChild(hold2xPill);

        var hold2xState = {
          active: false,
          source: '',
          savedRate: 1,
          spaceTimer: 0,
          pointerTimer: 0,
          spaceDown: false,
          spaceDownAt: 0,
          pointerDown: false,
          startX: 0,
          startY: 0,
          suppressClickUntil: 0
        };

        var getMediaNodes = function() {
          return {
            v: (rootEl && rootEl.querySelector('video')) || document.querySelector('video.video-js, video'),
            a: document.querySelector('audio')
          };
        };

        var isCurrentlyPlaying = function() {
          var nodes = getMediaNodes();
          return Boolean(
            (typeof player.paused === 'function' && !player.paused()) ||
            rootEl.classList.contains('vjs-playing') ||
            (nodes.v && !nodes.v.paused)
          );
        };

        var setRateOnAll = function(rateVal) {
          if (typeof window.Alabaster._setSyncedPlaybackRate === 'function') {
            window.Alabaster._setSyncedPlaybackRate(rateVal);
            return;
          }
          window.Alabaster._rateChangeGraceUntil = compat.now() + 250;
          window.Alabaster._targetPlaybackRate = rateVal;
          var nodes = getMediaNodes();
          if (nodes.a) {
            nodes.a.playbackRate = rateVal;
            nodes.a.defaultPlaybackRate = rateVal;
          }
          if (nodes.v) {
            nodes.v.playbackRate = rateVal;
            nodes.v.defaultPlaybackRate = rateVal;
          }
          if (player.cache_) player.cache_.lastPlaybackRate = rateVal;
          if (typeof player.playbackRate === 'function') {
            player.playbackRate(rateVal);
          }
        };

        var startHold2x = function(sourceName) {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (isStorageFlagEnabled('disable_hold_2x')) return;
          if (hold2xState.active) return;
          if (!isCurrentlyPlaying()) return;
          var nodes = getMediaNodes();
          var currentRate = (typeof window.Alabaster._targetPlaybackRate === 'number' && window.Alabaster._targetPlaybackRate > 0)
            ? window.Alabaster._targetPlaybackRate
            : ((nodes.v && nodes.v.playbackRate) || (typeof player.playbackRate === 'function' ? player.playbackRate() : 1) || 1);
          hold2xState.savedRate = currentRate;
          hold2xState.active = true;
          hold2xState.source = sourceName;
          setRateOnAll(2);
          hold2xPill.classList.add('is-visible');
        };

        var stopHold2x = function() {
          if (hold2xState.spaceTimer) {
            clearTimeout(hold2xState.spaceTimer);
            hold2xState.spaceTimer = 0;
          }
          if (hold2xState.pointerTimer) {
            clearTimeout(hold2xState.pointerTimer);
            hold2xState.pointerTimer = 0;
          }
          if (!hold2xState.active) return;
          var restore = hold2xState.savedRate || 1;
          hold2xState.active = false;
          hold2xState.source = '';
          hold2xPill.classList.remove('is-visible');
          setRateOnAll(restore);
          hold2xState.suppressClickUntil = compat.now() + 380;
        };

        var isEditableTarget = function(el) {
          if (!el) return false;
          var tag = el.tagName ? el.tagName.toLowerCase() : '';
          return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(el.isContentEditable);
        };

        var isInteractivePlayerUI = function(target) {
          if (!target || !target.closest) return false;
          return Boolean(target.closest(
            '.vjs-control-bar, .alabaster-autoplay-overlay, .alabaster-endscreen-card, .alabaster-upnext-wrap, .alabaster-fs-settings-popup, .alabaster-stats-for-nerds, .alabaster-fs-desc-drawer, .alabaster-fs-comments-drawer, .alabaster-fs-transcript-drawer, .alabaster-rec-drawer, .alabaster-fs-desc-toggle, .alabaster-gif-backdrop, .alabaster-lyric-card-backdrop, .vjs-title-bar-title, .vjs-big-play-button, button, a, input'
          ));
        };

        var onSpaceKeyDown = function(evt) {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (!evt || !evt.isTrusted) return;
          if (evt.code !== 'Space' && evt.key !== ' ') return;
          if (evt.ctrlKey || evt.altKey || evt.metaKey) return;
          if (isEditableTarget(document.activeElement) || isEditableTarget(evt.target)) return;

          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();

          if (isStorageFlagEnabled('disable_hold_2x')) {
            if (evt.repeat) return;
            var nodesNow = getMediaNodes();
            if (nodesNow.v) {
              if (isCurrentlyPlaying()) {
                window.Alabaster._forceUserPause = true;
                nodesNow.v.pause();
              } else {
                unlockManualStart();
                compat.safePlay(function() { return nodesNow.v.play(); });
              }
            }
            return;
          }

          if (evt.repeat) {
            if (!hold2xState.active && hold2xState.spaceDown && hold2xState.spaceDownAt > 0 && (compat.now() - hold2xState.spaceDownAt >= 350) && isCurrentlyPlaying()) {
              if (hold2xState.spaceTimer) {
                clearTimeout(hold2xState.spaceTimer);
                hold2xState.spaceTimer = 0;
              }
              startHold2x('space');
            }
            return;
          }

          hold2xState.spaceDown = true;
          hold2xState.spaceDownAt = compat.now();
          if (hold2xState.spaceTimer) {
            clearTimeout(hold2xState.spaceTimer);
            hold2xState.spaceTimer = 0;
          }
          if (isCurrentlyPlaying()) {
            hold2xState.spaceTimer = setTimeout(function() {
              hold2xState.spaceTimer = 0;
              if (hold2xState.spaceDown && isCurrentlyPlaying()) {
                startHold2x('space');
              }
            }, 350);
          }
        };

        var onSpaceKeyUp = function(evt) {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (!evt || (evt.code !== 'Space' && evt.key !== ' ')) return;
          if (!hold2xState.spaceDown && !hold2xState.active) return;

          if (isEditableTarget(document.activeElement) || isEditableTarget(evt.target)) {
            hold2xState.spaceDown = false;
            hold2xState.spaceDownAt = 0;
            if (hold2xState.spaceTimer) {
              clearTimeout(hold2xState.spaceTimer);
              hold2xState.spaceTimer = 0;
            }
            if (hold2xState.active && hold2xState.source === 'space') {
              if (hold2xState.pointerDown) hold2xState.source = 'pointer';
              else stopHold2x();
            }
            return;
          }

          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();

          var wasActive2x = hold2xState.active;
          hold2xState.spaceDown = false;
          hold2xState.spaceDownAt = 0;
          if (hold2xState.spaceTimer) {
            clearTimeout(hold2xState.spaceTimer);
            hold2xState.spaceTimer = 0;
          }
          if (hold2xState.active) {
            if (hold2xState.pointerDown) {
              hold2xState.source = 'pointer';
            } else {
              stopHold2x();
            }
          }

          if (!wasActive2x) {
            var nodes = getMediaNodes();
            if (nodes.v) {
              if (isCurrentlyPlaying()) {
                window.Alabaster._forceUserPause = true;
                nodes.v.pause();
              } else {
                unlockManualStart();
                compat.safePlay(function() { return nodes.v.play(); });
              }
            }
          }
        };

        var onPointerHoldStart = function(clientX, clientY, evt) {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (isStorageFlagEnabled('disable_hold_2x')) return;
          if (!isCurrentlyPlaying()) return;
          if (isInteractivePlayerUI(evt.target)) return;
          hold2xState.pointerDown = true;
          hold2xState.startX = clientX;
          hold2xState.startY = clientY;
          if (hold2xState.pointerTimer) {
            clearTimeout(hold2xState.pointerTimer);
            hold2xState.pointerTimer = 0;
          }
          hold2xState.pointerTimer = setTimeout(function() {
            hold2xState.pointerTimer = 0;
            if (hold2xState.pointerDown && isCurrentlyPlaying()) {
              startHold2x('pointer');
            }
          }, 420);
        };

        var onPointerHoldMove = function(clientX, clientY) {
          if (!hold2xState.pointerDown || hold2xState.active) return;
          if (Math.abs(clientX - hold2xState.startX) > 18 || Math.abs(clientY - hold2xState.startY) > 18) {
            hold2xState.pointerDown = false;
            if (hold2xState.pointerTimer) {
              clearTimeout(hold2xState.pointerTimer);
              hold2xState.pointerTimer = 0;
            }
          }
        };

        var onPointerHoldEnd = function(evt) {
          if (evt && evt.type === 'mouseup' && evt.button !== 0) return;
          if (!hold2xState.pointerDown && hold2xState.source !== 'pointer') return;
          hold2xState.pointerDown = false;
          if (hold2xState.pointerTimer) {
            clearTimeout(hold2xState.pointerTimer);
            hold2xState.pointerTimer = 0;
          }
          if (hold2xState.active && hold2xState.source === 'pointer') {
            if (hold2xState.spaceDown) {
              hold2xState.source = 'space';
            } else {
              stopHold2x();
            }
          }
        };

        var suppressClickAfterHold = function(evt) {
          if (hold2xState.active || compat.now() < hold2xState.suppressClickUntil) {
            evt.preventDefault();
            evt.stopPropagation();
            evt.stopImmediatePropagation();
          }
        };

        var onMouseDownHold = function(evt) {
          if (evt.button !== 0) return;
          onPointerHoldStart(evt.clientX, evt.clientY, evt);
        };
        var onMouseMoveHold = function(evt) {
          onPointerHoldMove(evt.clientX, evt.clientY);
        };
        var onTouchStartHold = function(evt) {
          if (!evt.touches || evt.touches.length !== 1) return;
          var t = evt.touches[0];
          onPointerHoldStart(t.clientX, t.clientY, evt);
        };
        var onTouchMoveHold = function(evt) {
          if (!evt.touches || !evt.touches.length) return;
          var t = evt.touches[0];
          onPointerHoldMove(t.clientX, t.clientY);
        };
        var onBlurResetHold = function() {
          hold2xState.spaceDown = false;
          hold2xState.spaceDownAt = 0;
          hold2xState.pointerDown = false;
          stopHold2x();
        };

        window.addEventListener('keydown', onSpaceKeyDown, true);
        window.addEventListener('keyup', onSpaceKeyUp, true);
        rootEl.addEventListener('mousedown', onMouseDownHold, true);
        window.addEventListener('mousemove', onMouseMoveHold, true);
        window.addEventListener('mouseup', onPointerHoldEnd, true);
        rootEl.addEventListener('touchstart', onTouchStartHold, { capture: true, passive: true });
        window.addEventListener('touchmove', onTouchMoveHold, { capture: true, passive: true });
        window.addEventListener('touchend', onPointerHoldEnd, true);
        window.addEventListener('touchcancel', onPointerHoldEnd, true);
        rootEl.addEventListener('click', suppressClickAfterHold, true);
        rootEl.addEventListener('touchend', suppressClickAfterHold, true);
        window.addEventListener('blur', onBlurResetHold, false);
        player.on('pause', onBlurResetHold);

        player.on('dispose', function() {
          window.removeEventListener('keydown', onSpaceKeyDown, true);
          window.removeEventListener('keyup', onSpaceKeyUp, true);
          window.removeEventListener('mousemove', onMouseMoveHold, true);
          window.removeEventListener('mouseup', onPointerHoldEnd, true);
          window.removeEventListener('touchmove', onTouchMoveHold, true);
          window.removeEventListener('touchend', onPointerHoldEnd, true);
          window.removeEventListener('touchcancel', onPointerHoldEnd, true);
          window.removeEventListener('blur', onBlurResetHold, false);
        });
      }

      positionCustomButtons();
      syncFullscreenTitleBarVisibility();
      player.on('fullscreenchange', syncFullscreenTitleBarVisibility);
      document.addEventListener('fullscreenchange', syncFullscreenTitleBarVisibility, false);
      document.addEventListener('webkitfullscreenchange', syncFullscreenTitleBarVisibility, false);
      document.addEventListener('mozfullscreenchange', syncFullscreenTitleBarVisibility, false);
      window.addEventListener('storage', syncFullscreenTitleBarVisibility, false);
      window.addEventListener('resize', syncFullscreenTitleBarVisibility, false);

      player.on('dispose', function() {
        syncFullscreenBorderRadius(false);
        if (recBarResizeObserver) {
          try { recBarResizeObserver.disconnect(); } catch (_) {}
          recBarResizeObserver = null;
        }
        if (typeof positionRecOpenBtn === 'function') {
          window.removeEventListener('resize', positionRecOpenBtn, false);
        }
        document.removeEventListener('fullscreenchange', syncFullscreenTitleBarVisibility, false);
        document.removeEventListener('webkitfullscreenchange', syncFullscreenTitleBarVisibility, false);
        document.removeEventListener('mozfullscreenchange', syncFullscreenTitleBarVisibility, false);
        window.removeEventListener('storage', syncFullscreenTitleBarVisibility, false);
        window.removeEventListener('resize', syncFullscreenTitleBarVisibility, false);
      });
    });
  }

  function createBackgroundShield() {
    var wakeLock = null;
    var webLockRelease = null;

    return {
      activate: function() {
        if (navigator.wakeLock && !wakeLock && !document.hidden) {
          navigator.wakeLock.request('screen').then(function(sentinel) {
            wakeLock = sentinel;
            sentinel.addEventListener('release', function() { wakeLock = null; });
          }).catch(function() {});
        }

        if (navigator.locks && !webLockRelease) {
          navigator.locks.request('vjs_alabaster_playback_lock', function() {
            return new Promise(function(resolve) { webLockRelease = resolve; });
          }).catch(function() {});
        }
      },
      deactivate: function() {
        if (wakeLock) {
          wakeLock.release().catch(function() {});
          wakeLock = null;
        }
        if (webLockRelease) {
          webLockRelease();
          webLockRelease = null;
        }
      },
      teardown: function() {
        this.deactivate();
      }
    };
  }

  var bufferMonitor = {
    aheadAt: function(media, targetTime) {
      var ranges = media.buffered;
      if (!ranges || ranges.length === 0) return 0;
      var t = targetTime;
      var count = ranges.length;
      var matchedEnd = -1;
      var startTol = 0.35;

      for (var i = 0; i < count; i++) {
        var start = ranges.start(i);
        var end = ranges.end(i);
        if (t >= start - startTol && t <= end + 0.12) {
          matchedEnd = end;
          for (var j = i + 1; j < count; j++) {
            if (ranges.start(j) <= matchedEnd + 0.35) {
              matchedEnd = Math.max(matchedEnd, ranges.end(j));
            } else {
              break;
            }
          }
          break;
        }
      }

      if (matchedEnd !== -1) {
        return Math.max(0, matchedEnd - t);
      }
      return 0;
    },
    ahead: function(media, targetTime) {
      return this.aheadAt(media, targetTime !== undefined ? targetTime : media.currentTime);
    },
    isTimeBuffered: function(media, targetTime, minLeadAfter) {
      var lead = minLeadAfter !== undefined ? minLeadAfter : 0.15;
      return this.aheadAt(media, targetTime) >= lead;
    },
    isNearEnd: function(media, targetTime) {
      var dur = media.duration;
      var nativeDur = typeof media._alabasterNativeDur === 'function' ? media._alabasterNativeDur() : NaN;
      var t = targetTime !== undefined ? targetTime : media.currentTime;
      if (typeof nativeDur === 'number' && !isNaN(nativeDur) && isFinite(nativeDur) && nativeDur > 0) {
        if (nativeDur - t <= config.endTolerance) return true;
        if (nativeDur - t <= 2.2 && this.aheadAt(media, t) + t >= nativeDur - 0.3) return true;
      }
      if (!dur || !isFinite(dur) || dur <= 0) return false;
      if (dur - t <= config.endTolerance) return true;
      if (dur - t <= 2.2 && this.aheadAt(media, t) + t >= dur - 0.3) return true;
      return false;
    },
    canPlayCleanly: function(media, requiredLead, timeBufferingMs, targetTime) {
      if (media.seeking) return false;
      var mediaEnded = typeof media._alabasterNativeEnded === 'function' ? media._alabasterNativeEnded() : media.ended;
      if (mediaEnded) return true;
      var rState = media.readyState;
      var t = targetTime !== undefined ? targetTime : media.currentTime;
      if (this.isNearEnd(media, t) && rState >= 2) return true;

      var lead = this.ahead(media, t);
      if (rState < 2) return false;

      if (rState >= 4 && (lead >= 0.05 || (media.buffered && media.buffered.length > 0))) return true;

      var dynamicLead = requiredLead;
      if (timeBufferingMs > 4000) {
        if (rState >= 2 && lead >= 0.12) return true;
        dynamicLead = Math.max(0.12, Math.min(0.24, requiredLead));
      } else if (timeBufferingMs > 1800) {
        dynamicLead = Math.max(0.2, requiredLead * 0.5);
      }

      if (rState >= 3 && lead >= dynamicLead) return true;
      if (rState === 2 && lead >= Math.max(dynamicLead, 0.45)) return true;

      return false;
    }
  };

  function getValidAudioSrc(audioEl) {
    if (!audioEl) return '';
    var direct = audioEl.currentSrc || audioEl.getAttribute('src') || '';
    if (direct.trim()) return direct.trim();
    var source = audioEl.querySelector('source');
    return source ? (source.src || source.getAttribute('src') || '').trim() : '';
  }

  function markPlayerStartedUI(player) {
    if (typeof player.hasStarted === 'function') {
      try { player.hasStarted(true); } catch (_) {}
    }
    player.addClass('vjs-has-started');
    player.addClass('vjs-playing');
    player.removeClass('vjs-paused');
    player.removeClass('vjs-ended');
  }

  function markPlayerPausedUI(player) {
    player.removeClass('vjs-playing');
    player.removeClass('vjs-waiting');
    player.removeClass('vjs-seeking');
    player.addClass('vjs-paused');
  }

  var UNSUPPORTED_BROWSER_TITLE = 'Poke player is not supported in this browser version';
  var UNSUPPORTED_BROWSER_MESSAGE = 'this is to make sure our playback is smooth :3 so please update your browser :3';

  function getUnsupportedBrowserInfo() {
    var ua = (navigator && navigator.userAgent) ? String(navigator.userAgent) : '';
    if (!ua) return null;

    var ffMatch = ua.match(/\bFirefox\/(\d+)/i);
    if (ffMatch) {
      var ffVer = parseInt(ffMatch[1], 10);
      if (!isNaN(ffVer) && ffVer < 113) {
        return {
          title: UNSUPPORTED_BROWSER_TITLE,
          message: UNSUPPORTED_BROWSER_MESSAGE,
          buttonText: 'Update Firefox',
          downloadUrl: 'https://www.mozilla.org/firefox/new/'
        };
      }
      return null;
    }

    var chromiumMatch = ua.match(/\bChromium\/(\d+)/i);
    var chromeMatch = ua.match(/\bChrome\/(\d+)/i);
    var blinkVer = chromiumMatch ? parseInt(chromiumMatch[1], 10) : (chromeMatch ? parseInt(chromeMatch[1], 10) : NaN);

    if (!isNaN(blinkVer) && blinkVer < 110) {
      if (/\bOPRGX\/|Opera\s*GX|\(Edition\s+GX/i.test(ua)) {
        return {
          title: UNSUPPORTED_BROWSER_TITLE,
          message: UNSUPPORTED_BROWSER_MESSAGE,
          buttonText: 'Update Opera GX',
          downloadUrl: 'https://www.opera.com/gx'
        };
      }
      if (/\bOPR\/|\bOpera\//i.test(ua)) {
        return {
          title: UNSUPPORTED_BROWSER_TITLE,
          message: UNSUPPORTED_BROWSER_MESSAGE,
          buttonText: 'Update Opera',
          downloadUrl: 'https://www.opera.com/download'
        };
      }
      if (chromiumMatch) {
        return {
          title: UNSUPPORTED_BROWSER_TITLE,
          message: UNSUPPORTED_BROWSER_MESSAGE,
          buttonText: 'Update Chromium',
          downloadUrl: 'https://www.chromium.org/getting-involved/download-chromium/'
        };
      }
      return {
        title: UNSUPPORTED_BROWSER_TITLE,
        message: UNSUPPORTED_BROWSER_MESSAGE,
        buttonText: 'Update Chrome',
        downloadUrl: 'https://www.google.com/chrome/'
      };
    }

    return null;
  }

  function showUnsupportedBrowserOverlay(rootEl, browserInfo, hitCount, onBypass) {
    if (!rootEl || !browserInfo || rootEl.querySelector('.vjs-alabaster-error-overlay')) return;
    var errOverlay = document.createElement('div');
    errOverlay.className = 'vjs-alabaster-error-overlay';
    errOverlay.style.cssText = 'position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:5% 8%;box-sizing:border-box;background:radial-gradient(circle at 73% 50%, rgba(168, 28, 240, 0.24) 0%, rgba(255, 42, 133, 0.08) 28%, rgba(15, 15, 15, 0.98) 65%), #0f0f0f;color:#fff;user-select:none;pointer-events:auto;font-family:"poketube flex","PokeTube Flex",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    var layoutWrap = document.createElement('div');
    layoutWrap.style.cssText = 'display:flex;flex-direction:row;align-items:center;justify-content:space-between;width:100%;max-width:720px;gap:32px;flex-wrap:wrap;';

    var leftCol = document.createElement('div');
    leftCol.style.cssText = 'flex:1 1 260px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;text-align:left;gap:10px;';

    var errHeadline = document.createElement('div');
    errHeadline.style.cssText = 'font-size:clamp(20px, 3vw, 28px);font-weight:700;line-height:1.2;color:#ffffff;letter-spacing:-0.2px;margin:0;';
    errHeadline.textContent = browserInfo.title;

    var errSubText = document.createElement('div');
    errSubText.style.cssText = 'font-size:clamp(13px, 1.6vw, 15px);font-weight:400;line-height:1.45;color:#aaaaaa;max-width:380px;margin:0;';
    errSubText.textContent = browserInfo.message;

    var btnWrap = document.createElement('div');
    btnWrap.style.cssText = 'display:flex;flex-direction:row;align-items:center;flex-wrap:wrap;margin-top:8px;gap:12px;';

    var updateBtn = document.createElement('a');
    updateBtn.href = browserInfo.downloadUrl;
    updateBtn.target = '_blank';
    updateBtn.rel = 'noopener noreferrer';
    updateBtn.style.cssText = 'padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.1);color:#fff;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-block;transition:background 0.15s ease;';
    updateBtn.textContent = browserInfo.buttonText;
    updateBtn.addEventListener('mouseenter', function() { updateBtn.style.background = 'rgba(255,255,255,0.2)'; });
    updateBtn.addEventListener('mouseleave', function() { updateBtn.style.background = 'rgba(255,255,255,0.1)'; });
    updateBtn.addEventListener('click', function(evt) { evt.stopPropagation(); });

    var isPermanentBypass = hitCount >= 3;
    var bypassBtn = document.createElement('button');
    bypassBtn.type = 'button';
    bypassBtn.style.cssText = 'padding:8px 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:#fff;font-size:13px;font-weight:600;cursor:pointer;transition:background 0.15s ease;';
    bypassBtn.textContent = isPermanentBypass ? 'i really know what im doing, stop giving me this warning' : 'i know what im doing..';
    bypassBtn.addEventListener('mouseenter', function() { bypassBtn.style.background = 'rgba(255,255,255,0.1)'; });
    bypassBtn.addEventListener('mouseleave', function() { bypassBtn.style.background = 'transparent'; });
    bypassBtn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      if (errOverlay.parentNode) {
        errOverlay.parentNode.removeChild(errOverlay);
      }
      if (typeof onBypass === 'function') {
        onBypass(isPermanentBypass);
      }
    });

    btnWrap.appendChild(updateBtn);
    btnWrap.appendChild(bypassBtn);
    leftCol.appendChild(errHeadline);
    leftCol.appendChild(errSubText);
    leftCol.appendChild(btnWrap);

    var rightCol = document.createElement('div');
    rightCol.style.cssText = 'flex:0 0 auto;display:flex;align-items:center;justify-content:center;margin:0 auto;';
    rightCol.innerHTML = [
      '<svg width="180" height="180" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:clamp(110px, 18vw, 170px);height:auto;overflow:visible;">',
      '  <defs>',
      '    <linearGradient id="alabasterUnsupportedIGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#ff5e97"/>',
      '      <stop offset="50%" stop-color="#a31aff"/>',
      '      <stop offset="100%" stop-color="#ff2a85"/>',
      '    </linearGradient>',
      '  </defs>',
      '  <circle cx="90" cy="90" r="75" fill="rgba(255,255,255,0.06)"/>',
      '  <circle cx="90" cy="52" r="12" fill="url(#alabasterUnsupportedIGrad)"/>',
      '  <rect x="78" y="76" width="24" height="62" rx="12" fill="url(#alabasterUnsupportedIGrad)"/>',
      '</svg>'
    ].join('');

    layoutWrap.appendChild(leftCol);
    layoutWrap.appendChild(rightCol);
    errOverlay.appendChild(layoutWrap);
    ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'dblclick', 'contextmenu'].forEach(function(evName) {
      errOverlay.addEventListener(evName, function(evt) { evt.stopPropagation(); }, false);
    });
    rootEl.appendChild(errOverlay);
  }

  function initAlabasterPlayer() {
    stopEarlyMediaObserver();
    var rawVideo = document.querySelector('video.video-js, video');
    var rawAudio = document.querySelector('audio');
    if (!rawVideo || !window.videojs) return;

    applySavedVolumeToElements(null, rawVideo, rawAudio);

    var unsupportedBrowser = getUnsupportedBrowserInfo();
    if (!unsupportedBrowser) {
      setStorageValue('browser_check_hit_count', '0');
    } else if (!window._alabasterBrowserBypassOnce && !isStorageFlagEnabled('browser_check_bypass_forever')) {
      if (!window._alabasterBrowserHitCounted) {
        window._alabasterBrowserHitCounted = true;
        var prevHits = parseInt(getStorageValue('browser_check_hit_count'), 10) || 0;
        setStorageValue('browser_check_hit_count', String(prevHits + 1));
      }
      var currentHits = parseInt(getStorageValue('browser_check_hit_count'), 10) || 1;

      var origAutoplayAttr = rawVideo._alabasterOrigAutoplayAttr !== undefined
        ? rawVideo._alabasterOrigAutoplayAttr
        : rawVideo.getAttribute('autoplay');
      var origDataSetup = rawVideo.getAttribute('data-setup');
      var savedVMuted = Boolean(rawVideo.muted);
      var savedAMuted = rawAudio ? Boolean(rawAudio.muted) : false;

      rawVideo.autoplay = false;
      rawVideo.removeAttribute('autoplay');
      rawVideo.controls = false;
      rawVideo.removeAttribute('controls');
      rawVideo.muted = true;
      if (origDataSetup) {
        try {
          var parsedUnsupportedSetup = JSON.parse(origDataSetup);
          if (parsedUnsupportedSetup && typeof parsedUnsupportedSetup === 'object' && parsedUnsupportedSetup.autoplay) {
            parsedUnsupportedSetup.autoplay = false;
            rawVideo.setAttribute('data-setup', JSON.stringify(parsedUnsupportedSetup));
          }
        } catch (_) {}
      }
      if (rawAudio) {
        rawAudio.autoplay = false;
        rawAudio.removeAttribute('autoplay');
        rawAudio.muted = true;
        try { HTMLMediaElement.prototype.pause.call(rawAudio); } catch (_) {}
      }
      try { HTMLMediaElement.prototype.pause.call(rawVideo); } catch (_) {}

      SyncLevel.error = 'UNSUPPORTED_BROWSER';
      SyncLevel.status = 'unsupported-browser';

      var unsupportedLocked = true;
      var blockedPlayFn = function() {
        try { HTMLMediaElement.prototype.pause.call(this); } catch (_) {}
        return window.Promise ? Promise.resolve() : undefined;
      };

      rawVideo.play = blockedPlayFn;
      if (rawAudio) {
        rawAudio.play = blockedPlayFn;
      }

      var unsupportedPlayer = window.videojs(rawVideo);
      if (unsupportedPlayer) {
        disableVjsErrorOverlay(unsupportedPlayer);
        var origUnsupportedPlayerPlay = unsupportedPlayer.play;
        if (typeof unsupportedPlayer.autoplay === 'function') {
          try { unsupportedPlayer.autoplay(false); } catch (_) {}
        }
        if (unsupportedPlayer.options_) {
          unsupportedPlayer.options_.autoplay = false;
        }
        if (typeof unsupportedPlayer.controls === 'function') {
          try { unsupportedPlayer.controls(false); } catch (_) {}
        }
        if (typeof unsupportedPlayer.pause === 'function') {
          try { unsupportedPlayer.pause(); } catch (_) {}
        }
        unsupportedPlayer.play = function() {
          return window.Promise ? Promise.resolve() : undefined;
        };

        unsupportedPlayer.ready(function() {
          disableVjsErrorOverlay(unsupportedPlayer);
          var rootEl = unsupportedPlayer.el && unsupportedPlayer.el();
          var vEl = (rootEl && rootEl.querySelector('video')) || rawVideo;

          var enforceMediaLock = function(evt) {
            if (!unsupportedLocked) return;
            if (evt) {
              if (typeof evt.preventDefault === 'function') evt.preventDefault();
              if (typeof evt.stopPropagation === 'function') evt.stopPropagation();
              if (typeof evt.stopImmediatePropagation === 'function') evt.stopImmediatePropagation();
            }
            if (vEl) {
              vEl.muted = true;
              try { HTMLMediaElement.prototype.pause.call(vEl); } catch (_) {}
              try { if (vEl.currentTime > 0) vEl.currentTime = 0; } catch (_) {}
            }
            if (rawAudio) {
              rawAudio.muted = true;
              try { HTMLMediaElement.prototype.pause.call(rawAudio); } catch (_) {}
              try { if (rawAudio.currentTime > 0) rawAudio.currentTime = 0; } catch (_) {}
            }
          };

          var blockKeysWhileLocked = function(evt) {
            if (!unsupportedLocked) return;
            var k = (evt && evt.key) ? String(evt.key).toLowerCase() : '';
            var c = (evt && evt.code) ? String(evt.code) : '';
            if (k === ' ' || k === 'k' || k === 'j' || k === 'l' || k === 'mediaplaypause' || k === 'mediaplay' || c === 'Space' || c === 'KeyK' || c === 'ArrowLeft' || c === 'ArrowRight') {
              evt.preventDefault();
              evt.stopPropagation();
              evt.stopImmediatePropagation();
              enforceMediaLock();
            }
          };

          var lockEvents = ['play', 'playing', 'timeupdate', 'seeking', 'ratechange'];
          for (var i = 0; i < lockEvents.length; i++) {
            if (vEl) vEl.addEventListener(lockEvents[i], enforceMediaLock, true);
            if (rawAudio) rawAudio.addEventListener(lockEvents[i], enforceMediaLock, true);
          }
          window.addEventListener('keydown', blockKeysWhileLocked, true);
          window.addEventListener('keyup', blockKeysWhileLocked, true);
          window.addEventListener('keypress', blockKeysWhileLocked, true);

          if (vEl) {
            vEl.autoplay = false;
            vEl.removeAttribute('autoplay');
            vEl.controls = false;
            vEl.play = blockedPlayFn;
          }
          if (rawAudio) {
            rawAudio.play = blockedPlayFn;
          }
          enforceMediaLock();

          var lockGuardInterval = setInterval(enforceMediaLock, 40);

          showUnsupportedBrowserOverlay(rootEl, unsupportedBrowser, currentHits, function(permanent) {
            unsupportedLocked = false;
            clearInterval(lockGuardInterval);
            for (var j = 0; j < lockEvents.length; j++) {
              if (vEl) vEl.removeEventListener(lockEvents[j], enforceMediaLock, true);
              if (rawAudio) rawAudio.removeEventListener(lockEvents[j], enforceMediaLock, true);
            }
            window.removeEventListener('keydown', blockKeysWhileLocked, true);
            window.removeEventListener('keyup', blockKeysWhileLocked, true);
            window.removeEventListener('keypress', blockKeysWhileLocked, true);

            if (permanent) {
              setStorageValue('browser_check_bypass_forever', '1');
              setStorageValue('browser_check_hit_count', '0');
            }
            window._alabasterBrowserBypassOnce = true;

            if (vEl) {
              try { delete vEl.play; } catch (_) {}
              vEl.muted = savedVMuted;
              if (origAutoplayAttr !== null) {
                vEl.setAttribute('autoplay', origAutoplayAttr);
              }
              if (origDataSetup !== null) {
                vEl.setAttribute('data-setup', origDataSetup);
              }
            }
            if (rawAudio) {
              try { delete rawAudio.play; } catch (_) {}
              rawAudio.muted = savedAMuted;
            }
            if (origUnsupportedPlayerPlay) {
              unsupportedPlayer.play = origUnsupportedPlayerPlay;
            } else {
              try { delete unsupportedPlayer.play; } catch (_) {}
            }
            if (typeof unsupportedPlayer.controls === 'function') {
              try { unsupportedPlayer.controls(true); } catch (_) {}
            }

            SyncLevel.error = null;
            SyncLevel.status = 'initializing';
            initAlabasterPlayer();
          });
        });
      }
      return;
    }

    var autoplayAttr = rawVideo._alabasterOrigAutoplayAttr !== undefined
      ? rawVideo._alabasterOrigAutoplayAttr
      : rawVideo.getAttribute('autoplay');
    var dataSetup = rawVideo.getAttribute('data-setup') || '';
    var explicitNoAutoplay = (
      isStorageFlagEnabled('disable_autoplay') ||
      autoplayAttr === 'false' ||
      qs.get('autoplay') === '0' ||
      qs.get('autoplay') === 'false' ||
      dataSetup.indexOf('"autoplay":false') !== -1
    );
    var wantsAutoplay = !explicitNoAutoplay;

    window.Alabaster._awaitingManualStart = !wantsAutoplay;

    var isMuxedMedium = qua.toLowerCase() === 'medium';
    var hasSeparateAudio = Boolean(getValidAudioSrc(rawAudio));

    if ((!isMuxedMedium && hasSeparateAudio) || !wantsAutoplay) {
      rawVideo.autoplay = false;
      rawVideo.removeAttribute('autoplay');
      if (dataSetup) {
        try {
          var parsedSetup = JSON.parse(dataSetup);
          if (parsedSetup && typeof parsedSetup === 'object' && parsedSetup.autoplay) {
            parsedSetup.autoplay = false;
            rawVideo.setAttribute('data-setup', JSON.stringify(parsedSetup));
          }
        } catch (_) {}
      }
      if (rawAudio) {
        rawAudio.autoplay = false;
        rawAudio.removeAttribute('autoplay');
      }
      try { rawVideo.pause(); } catch (_) {}
      try { if (rawAudio) rawAudio.pause(); } catch (_) {}
      if (!wantsAutoplay) {
        try {
          if (rawVideo.currentTime > 0 && rawVideo.currentTime < 2) rawVideo.currentTime = 0;
        } catch (_) {}
        try {
          if (rawAudio && rawAudio.currentTime > 0 && rawAudio.currentTime < 2) rawAudio.currentTime = 0;
        } catch (_) {}
      }
    }

    var player = window.videojs(rawVideo);
    if (!player) return;

    disableVjsErrorOverlay(player);
    applySavedVolumeToElements(player, rawVideo, rawAudio);

    if ((!isMuxedMedium && hasSeparateAudio) || !wantsAutoplay) {
      if (typeof player.autoplay === 'function') {
        try { player.autoplay(false); } catch (_) {}
      }
      if (player.options_) {
        player.options_.autoplay = false;
      }
    }

    var origPlayerPlay = typeof player.play === 'function' ? player.play.bind(player) : null;
    if (origPlayerPlay && !player._alabasterPlayWrapped) {
      player._alabasterPlayWrapped = true;
      player.play = function() {
        if (window.Alabaster._awaitingManualStart) {
          showPlayOverlay();
          markPlayerPausedUI(player);
          return window.Promise ? Promise.resolve() : undefined;
        }
        return origPlayerPlay.apply(player, arguments);
      };
    }

    if (!wantsAutoplay) {
      showPlayOverlay();
    }

    if (isMuxedMedium || !hasSeparateAudio) {
      var muxRetryTrigger = null;
      SetAlabasterUI(player, function() {
        if (typeof muxRetryTrigger === 'function') {
          muxRetryTrigger();
          return;
        }
        unlockManualStart();
        SyncLevel.error = null;
        if (window.Alabaster._hideErrorUI) window.Alabaster._hideErrorUI();
        try { if (typeof player.error === 'function') player.error(null); } catch (_) {}
        player.removeClass('vjs-error');
        player.load();
        compat.safePlay(function() { return player.play(); });
      });
      window.Alabaster.muxedMode = true;
      SyncLevel.status = 'muxed-single-stream';
      if (rawAudio) {
        try {
          rawAudio.pause();
          rawAudio.removeAttribute('src');
        } catch (_) {}
      }

      player.ready(function() {
        var rootEl = player.el && player.el();
        var videoEl = (rootEl && rootEl.querySelector('video')) || rawVideo;
        if (!videoEl || videoEl._alabasterMuxAttached) return;
        videoEl._alabasterMuxAttached = true;

        disableVjsErrorOverlay(player);
        setupVolumePersistence(player, videoEl, null);
        videoEl.preload = 'auto';
        if (videoEl.networkState === 0) {
          try { videoEl.load(); } catch (_) {}
        }

        var nativeMuxPlay = HTMLMediaElement.prototype.play.bind(videoEl);
        var nativeMuxPause = HTMLMediaElement.prototype.pause.bind(videoEl);
        var origMuxSetAttr = Element.prototype.setAttribute.bind(videoEl);
        var origMuxRemoveAttr = Element.prototype.removeAttribute.bind(videoEl);

        var MAX_MUX_VIDEO_RETRIES = 5;
        var muxSourceSnapshot = {
          hasDirectSrc: false,
          directSrc: '',
          sources: [],
          fallbackSrc: ''
        };

        function captureMuxVideoSources() {
          var directAttr = videoEl.getAttribute('src');
          var sourceNodes = videoEl.querySelectorAll('source');
          var list = [];
          for (var i = 0; i < sourceNodes.length; i++) {
            var sAttr = sourceNodes[i].getAttribute('src') || sourceNodes[i].src || '';
            if (sAttr && sAttr.trim()) {
              list.push({
                src: sAttr.trim(),
                type: sourceNodes[i].getAttribute('type') || ''
              });
            }
          }
          if (directAttr && directAttr.trim()) {
            muxSourceSnapshot.hasDirectSrc = true;
            muxSourceSnapshot.directSrc = directAttr.trim();
            muxSourceSnapshot.fallbackSrc = directAttr.trim();
          } else if (list.length > 0) {
            muxSourceSnapshot.hasDirectSrc = false;
            muxSourceSnapshot.directSrc = '';
            muxSourceSnapshot.sources = list;
            muxSourceSnapshot.fallbackSrc = list[0].src;
          } else if (videoEl.currentSrc && videoEl.currentSrc.trim() && !muxSourceSnapshot.fallbackSrc) {
            muxSourceSnapshot.hasDirectSrc = true;
            muxSourceSnapshot.directSrc = videoEl.currentSrc.trim();
            muxSourceSnapshot.fallbackSrc = videoEl.currentSrc.trim();
          } else if (typeof player.currentSrc === 'function' && player.currentSrc() && !muxSourceSnapshot.fallbackSrc) {
            muxSourceSnapshot.hasDirectSrc = true;
            muxSourceSnapshot.directSrc = String(player.currentSrc()).trim();
            muxSourceSnapshot.fallbackSrc = muxSourceSnapshot.directSrc;
          }
        }

        function restoreMuxVideoSourcesOnly() {
          var existing = videoEl.querySelectorAll('source');
          for (var i = 0; i < existing.length; i++) {
            if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
          }
          if (muxSourceSnapshot.hasDirectSrc && muxSourceSnapshot.directSrc) {
            origMuxSetAttr('src', muxSourceSnapshot.directSrc);
          } else if (muxSourceSnapshot.sources.length > 0) {
            origMuxRemoveAttr('src');
            for (var j = 0; j < muxSourceSnapshot.sources.length; j++) {
              var sEl = document.createElement('source');
              sEl.setAttribute('src', muxSourceSnapshot.sources[j].src);
              if (muxSourceSnapshot.sources[j].type) {
                sEl.setAttribute('type', muxSourceSnapshot.sources[j].type);
              }
              videoEl.appendChild(sEl);
            }
          } else if (muxSourceSnapshot.fallbackSrc) {
            origMuxSetAttr('src', muxSourceSnapshot.fallbackSrc);
          }
        }

        captureMuxVideoSources();

        var pendingMuxedBgAutoplay = false;
        var muxState = {
          wantPlaying: Boolean(wantsAutoplay),
          retryCount: 0,
          retrying: false,
          retryTimer: 0,
          retryMetaHandler: null,
          failSince: 0,
          silentStallSince: 0,
          lastBufTotal: 0,
          lastBufEnd: 0,
          lastReadyState: 0,
          lastAdvancedTime: -1,
          healthyAdvanceTicks: 0,
          needsReloadOnPlay: false,
          savedTime: 0,
          tickTimer: 0
        };

        var origMuxPlayerError = typeof player.error === 'function' ? player.error.bind(player) : null;
        if (origMuxPlayerError) {
          player.error = function(err) {
            if (arguments.length > 0 && err !== null && err !== undefined && muxState.retrying) {
              return player;
            }
            return origMuxPlayerError.apply(player, arguments);
          };
        }

        function clearMuxVjsError() {
          try {
            if (typeof player.error === 'function' && player.error()) {
              player.error(null);
            }
          } catch (_) {}
          player.removeClass('vjs-error');
          disableVjsErrorOverlay(player);
        }

        function clearMuxRetryMetaHandler() {
          if (muxState.retryMetaHandler) {
            videoEl.removeEventListener('loadedmetadata', muxState.retryMetaHandler, false);
            muxState.retryMetaHandler = null;
          }
        }

        function clearMuxRetryState() {
          if (muxState.retryTimer) {
            clearTimeout(muxState.retryTimer);
            muxState.retryTimer = 0;
          }
          clearMuxRetryMetaHandler();
          muxState.retrying = false;
        }

        function getMuxVideoBufferMetrics(targetTime) {
          var ranges = videoEl.buffered;
          var count = ranges ? ranges.length : 0;
          var total = 0;
          var activeEnd = 0;
          for (var i = 0; i < count; i++) {
            var s = ranges.start(i);
            var e = ranges.end(i);
            total += Math.max(0, e - s);
            if (targetTime >= s - 0.5 && targetTime <= e + 0.5) {
              activeEnd = Math.max(activeEnd, e);
            }
          }
          return {
            total: total,
            activeEnd: activeEnd,
            ahead: bufferMonitor.aheadAt(videoEl, targetTime),
            readyState: videoEl.readyState
          };
        }

        function resetMuxVideoHealthBaseline(targetTime) {
          var t = targetTime !== undefined ? targetTime : (videoEl.currentTime || muxState.savedTime || 0);
          var m = getMuxVideoBufferMetrics(t);
          muxState.failSince = 0;
          muxState.silentStallSince = 0;
          muxState.lastBufTotal = m.total;
          muxState.lastBufEnd = m.activeEnd;
          muxState.lastReadyState = m.readyState;
          muxState.lastAdvancedTime = videoEl.currentTime || 0;
        }

        function showMuxVideoExhaustedError(reasonMsg) {
          clearMuxRetryState();
          clearMuxVjsError();
          hidePlayOverlay();
          muxState.wantPlaying = false;
          muxState.failSince = 0;
          muxState.silentStallSince = 0;
          try { nativeMuxPause(); } catch (_) {}
          markPlayerPausedUI(player);
          SyncLevel.error = 'VIDEO_BUFFER_FAILED';
          SyncLevel.status = 'video-failed';
          showCustomErrorUI(
            reasonMsg || 'Video failed to buffer after 10 retries. Please refresh the page to fix this issue.',
            'Video unavailable',
            false,
            true
          );
        }

        function triggerSilentMuxVideoRetry() {
          if (window.Alabaster.testErrorActive || muxState.retrying || videoEl.ended) return;
          if (muxState.retryCount >= MAX_MUX_VIDEO_RETRIES) {
            showMuxVideoExhaustedError();
            return;
          }
          captureMuxVideoSources();
          if (!muxSourceSnapshot.directSrc && !muxSourceSnapshot.sources.length && !muxSourceSnapshot.fallbackSrc) {
            showMuxVideoExhaustedError();
            return;
          }
          muxState.retryCount++;
          muxState.retrying = true;
          muxState.needsReloadOnPlay = false;
          muxState.failSince = 0;
          muxState.silentStallSince = 0;
          muxState.healthyAdvanceTicks = 0;
          var attemptNum = muxState.retryCount;
          var resumeAt = videoEl.currentTime || muxState.savedTime || 0;

          clearMuxRetryMetaHandler();
          if (muxState.retryTimer) {
            clearTimeout(muxState.retryTimer);
            muxState.retryTimer = 0;
          }
          if (muxState.wantPlaying) {
            player.addClass('vjs-waiting');
          }

          try { nativeMuxPause(); } catch (_) {}
          origMuxRemoveAttr('src');
          var existingSources = videoEl.querySelectorAll('source');
          for (var i = 0; i < existingSources.length; i++) {
            if (existingSources[i].parentNode) existingSources[i].parentNode.removeChild(existingSources[i]);
          }
          try { videoEl.load(); } catch (_) {}
          clearMuxVjsError();

          muxState.retryTimer = setTimeout(function() {
            muxState.retryTimer = 0;
            if (!muxState.retrying) return;
            restoreMuxVideoSourcesOnly();
            videoEl.preload = 'auto';
            try { videoEl.load(); } catch (_) {}
            clearMuxVjsError();
            muxState.retrying = false;
            var targetPos = resumeAt || muxState.savedTime || 0;
            resetMuxVideoHealthBaseline(targetPos);

            var finishMuxRestore = function() {
              clearMuxRetryMetaHandler();
              clearMuxVjsError();
              var latestTarget = targetPos || muxState.savedTime || 0;
              if (latestTarget > 0.05 && Math.abs((videoEl.currentTime || 0) - latestTarget) > 0.08) {
                try { videoEl.currentTime = latestTarget; } catch (_) {}
              }
              if (muxState.wantPlaying && !window.Alabaster._awaitingManualStart) {
                try {
                  var pRetry = nativeMuxPlay();
                  if (pRetry && typeof pRetry.then === 'function') {
                    pRetry.then(function() {
                      player.removeClass('vjs-waiting');
                      markPlayerStartedUI(player);
                    }).catch(function(err) {
                      if (err && err.name === 'NotAllowedError') {
                        muxState.wantPlaying = false;
                        window.Alabaster._awaitingManualStart = true;
                        markPlayerPausedUI(player);
                        showPlayOverlay();
                      }
                    });
                  }
                } catch (_) {}
              } else {
                player.removeClass('vjs-waiting');
              }
            };

            if (videoEl.readyState >= 1) {
              finishMuxRestore();
            } else {
              muxState.retryMetaHandler = finishMuxRestore;
              videoEl.addEventListener('loadedmetadata', finishMuxRestore, false);
            }
          }, 250 * attemptNum);
        }

        function checkMuxVideoBufferHealth(now) {
          if (window.Alabaster.testErrorActive || muxState.retrying || videoEl.ended) {
            return false;
          }
          if (!muxState.wantPlaying || window.Alabaster._awaitingManualStart || pendingMuxedBgAutoplay) {
            muxState.failSince = 0;
            muxState.silentStallSince = 0;
            return false;
          }
          if (bufferMonitor.isNearEnd(videoEl, videoEl.currentTime || 0)) {
            muxState.failSince = 0;
            muxState.silentStallSince = 0;
            return false;
          }

          var curLive = videoEl.currentTime || 0;
          var checkTime = videoEl.readyState === 0 ? (muxState.savedTime || 0) : curLive;
          var metrics = getMuxVideoBufferMetrics(checkTime);

          if (!videoEl.error && !videoEl.paused && !videoEl.seeking && videoEl.readyState >= 2) {
            if (Math.abs(curLive - muxState.lastAdvancedTime) >= 0.015) {
              muxState.lastAdvancedTime = curLive;
              muxState.savedTime = curLive;
              muxState.failSince = 0;
              muxState.silentStallSince = 0;
              muxState.healthyAdvanceTicks++;
              if (muxState.healthyAdvanceTicks >= 8) {
                muxState.retryCount = 0;
                muxState.needsReloadOnPlay = false;
              }
            } else if (document.hidden && muxState.healthyAdvanceTicks === 0 && curLive < 0.02) {
              muxState.silentStallSince = 0;
            } else {
              if (!muxState.silentStallSince) {
                muxState.silentStallSince = now;
              } else if (now - muxState.silentStallSince >= 6500) {
                muxState.silentStallSince = 0;
                triggerSilentMuxVideoRetry();
                return true;
              }
            }
          } else {
            muxState.silentStallSince = 0;
          }

          var hasPlayableBuffer = Boolean(
            !videoEl.error &&
            !videoEl.seeking &&
            (
              (metrics.readyState >= 3 && metrics.ahead >= 0.12) ||
              metrics.readyState >= 4 ||
              (metrics.readyState >= 2 && metrics.ahead >= 0.25)
            )
          );

          if (hasPlayableBuffer) {
            muxState.failSince = 0;
            muxState.lastBufTotal = metrics.total;
            muxState.lastBufEnd = metrics.activeEnd;
            muxState.lastReadyState = metrics.readyState;
            return false;
          }

          var madeProgress = Boolean(
            metrics.total > muxState.lastBufTotal + 0.02 ||
            metrics.activeEnd > muxState.lastBufEnd + 0.02 ||
            (metrics.readyState >= 2 && muxState.lastReadyState < 2)
          );

          if (madeProgress) {
            muxState.lastBufTotal = metrics.total;
            muxState.lastBufEnd = metrics.activeEnd;
            muxState.lastReadyState = metrics.readyState;
            muxState.failSince = 0;
            return false;
          }

          if (metrics.total < muxState.lastBufTotal) {
            muxState.lastBufTotal = metrics.total;
            muxState.lastBufEnd = metrics.activeEnd;
          }
          if (metrics.readyState < muxState.lastReadyState) {
            muxState.lastReadyState = metrics.readyState;
          }

          if (!muxState.failSince) {
            muxState.failSince = now;
            return false;
          }

          var failElapsed = now - muxState.failSince;
          var netState = videoEl.networkState;
          var thresholdMs = 9500;

          if (videoEl.error && videoEl.error.code !== 1) {
            thresholdMs = 350;
          } else if (netState === 3) {
            thresholdMs = 1500;
          } else if (netState === 0) {
            thresholdMs = 3000;
          } else if (netState === 1) {
            thresholdMs = 3500;
          } else if (netState === 2) {
            if (muxState.retryCount > 0 && metrics.readyState === 0 && metrics.total === 0) {
              thresholdMs = 5000;
            } else {
              thresholdMs = 9500;
            }
          }

          if (failElapsed >= thresholdMs) {
            triggerSilentMuxVideoRetry();
            return true;
          }
          return false;
        }

        muxRetryTrigger = function() {
          var resumePos = muxState.savedTime || 0;
          unlockManualStart();
          clearMuxRetryState();
          clearMuxVjsError();
          muxState.retryCount = 0;
          muxState.needsReloadOnPlay = false;
          muxState.wantPlaying = true;
          SyncLevel.error = null;
          SyncLevel.status = 'muxed-single-stream';
          if (window.Alabaster._hideErrorUI) window.Alabaster._hideErrorUI();
          restoreMuxVideoSourcesOnly();
          try { videoEl.load(); } catch (_) {}
          resetMuxVideoHealthBaseline(resumePos);
          var onManualRetryMeta = function() {
            videoEl.removeEventListener('loadedmetadata', onManualRetryMeta, false);
            if (resumePos > 0.1) {
              try { videoEl.currentTime = resumePos; } catch (_) {}
            }
            compat.safePlay(nativeMuxPlay);
          };
          if (videoEl.readyState >= 1) {
            onManualRetryMeta();
          } else {
            videoEl.addEventListener('loadedmetadata', onManualRetryMeta, false);
          }
        };

        videoEl.setAttribute = function(name, value) {
          if (String(name).toLowerCase() === 'autoplay' && window.Alabaster._awaitingManualStart) {
            return;
          }
          return origMuxSetAttr(name, value);
        };

        videoEl.play = function() {
          if (window.Alabaster._awaitingManualStart) {
            showPlayOverlay();
            markPlayerPausedUI(player);
            return window.Promise ? Promise.resolve() : undefined;
          }
          muxState.wantPlaying = true;
          resetMuxVideoHealthBaseline();
          if (muxState.retrying) {
            return window.Promise ? Promise.resolve() : undefined;
          }
          if (muxState.needsReloadOnPlay && !muxState.retrying && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
            muxState.needsReloadOnPlay = false;
            triggerSilentMuxVideoRetry();
            return window.Promise ? Promise.resolve() : undefined;
          }
          var pPlay = nativeMuxPlay();
          if (pPlay && typeof pPlay.catch === 'function') {
            return pPlay.catch(function(err) {
              if (err && err.name === 'NotAllowedError') {
                muxState.wantPlaying = false;
                window.Alabaster._awaitingManualStart = true;
                try { nativeMuxPause(); } catch (_) {}
                markPlayerPausedUI(player);
                showPlayOverlay();
              } else if (err && (err.name === 'NotSupportedError' || videoEl.error)) {
                triggerSilentMuxVideoRetry();
              }
            });
          }
          return pPlay;
        };

        window.Alabaster._onPlayOverlayClick = function() {
          unlockManualStart();
          hidePlayOverlay();
          muxState.wantPlaying = true;
          resetMuxVideoHealthBaseline();
          if (muxState.retrying) {
            return;
          }
          if (muxState.needsReloadOnPlay && !muxState.retrying && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
            muxState.needsReloadOnPlay = false;
            triggerSilentMuxVideoRetry();
            return;
          }
          try {
            var pClick = nativeMuxPlay();
            if (pClick && typeof pClick.then === 'function') {
              pClick.then(function() {
                markPlayerStartedUI(player);
              }).catch(function(err) {
                if (err && err.name === 'NotAllowedError') {
                  muxState.wantPlaying = false;
                  window.Alabaster._awaitingManualStart = true;
                  try { nativeMuxPause(); } catch (_) {}
                  markPlayerPausedUI(player);
                  showPlayOverlay();
                } else if (err && (err.name === 'NotSupportedError' || videoEl.error)) {
                  triggerSilentMuxVideoRetry();
                }
              });
            }
          } catch (_) {}
        };

        var onMuxKeyUnlock = function(evt) {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (!window.Alabaster._awaitingManualStart) return;
          if (isPlayPauseShortcutKey(evt)) {
            unlockManualStart();
          }
        };
        document.addEventListener('keydown', onMuxKeyUnlock, true);

        if (rootEl) {
          ['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(function(evName) {
            rootEl.addEventListener(evName, function(evt) {
              if (!evt || !evt.isTrusted || !window.Alabaster._awaitingManualStart) return;
              var target = evt.target;
              if (target && target.closest && target.closest('.vjs-play-control, .vjs-big-play-button')) {
                unlockManualStart();
              }
            }, true);
          });
        }

        videoEl.addEventListener('play', function(evt) {
          if (window.Alabaster._awaitingManualStart) {
            evt.stopImmediatePropagation();
            videoEl.autoplay = false;
            videoEl.removeAttribute('autoplay');
            try { nativeMuxPause(); } catch (_) {}
            try {
              if (videoEl.currentTime > 0 && videoEl.currentTime < 2) videoEl.currentTime = 0;
            } catch (_) {}
            player.removeClass('vjs-has-started');
            markPlayerPausedUI(player);
            showPlayOverlay();
            return;
          }
          muxState.wantPlaying = true;
          hidePlayOverlay();
        }, true);
        videoEl.addEventListener('playing', function(evt) {
          if (window.Alabaster._awaitingManualStart) {
            evt.stopImmediatePropagation();
            videoEl.autoplay = false;
            videoEl.removeAttribute('autoplay');
            try { nativeMuxPause(); } catch (_) {}
            player.removeClass('vjs-has-started');
            markPlayerPausedUI(player);
            showPlayOverlay();
            return;
          }
          muxState.wantPlaying = true;
          hidePlayOverlay();
          if (!window.Alabaster.testErrorActive && !videoEl.error) {
            SyncLevel.error = null;
            SyncLevel.status = 'muxed-single-stream';
            clearMuxVjsError();
            if (typeof window.Alabaster._hideErrorUI === 'function') {
              window.Alabaster._hideErrorUI();
            }
          }
        }, true);
        videoEl.addEventListener('pause', function() {
          if (!muxState.retrying && !videoEl.ended && !videoEl.seeking) {
            muxState.wantPlaying = false;
          }
        }, false);
        var muxVideoErrorHost = (rootEl && rootEl.contains && rootEl.contains(videoEl)) ? rootEl : videoEl;
        var onMuxVideoError = function(evt) {
          var isSourceTarget = Boolean(evt && evt.target && evt.target !== videoEl && evt.target.tagName && evt.target.tagName.toLowerCase() === 'source' && videoEl.contains(evt.target));
          if (!evt || !evt.target || (evt.target !== videoEl && !isSourceTarget)) return;
          if (window.Alabaster.testErrorActive) return;
          if (muxState.retrying) {
            evt.preventDefault();
            evt.stopPropagation();
            evt.stopImmediatePropagation();
            clearMuxVjsError();
            return;
          }
          var err = videoEl.error;
          if (!isSourceTarget && !err) return;
          if (!isSourceTarget && err && err.code === 1 && videoEl.readyState >= 2) {
            evt.preventDefault();
            evt.stopPropagation();
            evt.stopImmediatePropagation();
            return;
          }
          if (isSourceTarget) {
            var nextSibling = evt.target.nextElementSibling;
            while (nextSibling) {
              if (nextSibling.tagName && nextSibling.tagName.toLowerCase() === 'source') {
                return;
              }
              nextSibling = nextSibling.nextElementSibling;
            }
          }
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          clearMuxVjsError();
          if (!muxState.wantPlaying || window.Alabaster._awaitingManualStart) {
            muxState.needsReloadOnPlay = true;
            return;
          }
          var vCheck = videoEl.currentTime || muxState.savedTime || 0;
          if (!err && videoEl.readyState >= 3 && bufferMonitor.ahead(videoEl, vCheck) >= 0.2) {
            return;
          }
          triggerSilentMuxVideoRetry();
        };
        muxVideoErrorHost.addEventListener('error', onMuxVideoError, true);

        player.on('error', function() {
          if (window.Alabaster.testErrorActive) return;
          var pErr = typeof player.error === 'function' ? player.error() : null;
          clearMuxVjsError();
          if (muxState.retrying || SyncLevel.error === 'VIDEO_BUFFER_FAILED') return;
          if (muxState.wantPlaying && !window.Alabaster._awaitingManualStart && muxState.retryCount < MAX_MUX_VIDEO_RETRIES) {
            triggerSilentMuxVideoRetry();
            return;
          }
          if ((!muxState.wantPlaying || window.Alabaster._awaitingManualStart) && videoEl.error) {
            muxState.needsReloadOnPlay = true;
            return;
          }
          if (pErr) {
            muxState.wantPlaying = false;
            try { nativeMuxPause(); } catch (_) {}
            hidePlayOverlay();
            markPlayerPausedUI(player);
            SyncLevel.error = 'VJS_ERR_' + (pErr.code || 0);
            SyncLevel.status = 'error';
            showCustomErrorUI(formatMediaErrorMessage(pErr), 'Video unavailable', false, false);
          }
        });

        videoEl.addEventListener('timeupdate', function() {
          if (!videoEl.paused && !videoEl.seeking && videoEl.currentTime > 0.05) {
            muxState.savedTime = videoEl.currentTime;
          }
          sampleVideoFrameStats(videoEl, !videoEl.paused && !videoEl.seeking && !document.hidden);
        }, false);
        videoEl.addEventListener('ended', function() {
          var rep = window.Alabaster._repeatSection;
          if (rep && rep.active && rep.end > rep.start) {
            rep.lastJumpAt = compat.now();
            try { videoEl.currentTime = rep.start; } catch (_) {}
            player.removeClass('vjs-ended');
            compat.safePlay(nativeMuxPlay);
            return;
          }
          muxState.wantPlaying = false;
          player.removeClass('vjs-waiting');
          player.removeClass('vjs-seeking');
          player.addClass('vjs-ended');
          player.trigger('timeupdate');
        }, false);
        videoEl.addEventListener('click', function() {
          if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
          if (videoEl.paused) {
            unlockManualStart();
            compat.safePlay(function() { return videoEl.play(); });
          } else {
            videoEl.pause();
          }
        });

        muxState.tickTimer = setInterval(function() {
          var now = compat.now();
          var vCur = videoEl.currentTime || 0;
          SyncLevel.videoTime = Number(vCur.toFixed(3));
          SyncLevel.videoReadyState = videoEl.readyState;
          SyncLevel.videoBufferAhead = Number(bufferMonitor.ahead(videoEl, vCur).toFixed(2));
          checkMuxVideoBufferHealth(now);
        }, 250);

        var onMuxVisibilityChange = function() {
          if (!document.hidden && pendingMuxedBgAutoplay) {
            pendingMuxedBgAutoplay = false;
            tryMuxedAutoplay();
          }
        };

        var tryMuxedAutoplay = function() {
          muxState.wantPlaying = true;
          try {
            var p = nativeMuxPlay();
            if (p && typeof p.then === 'function') {
              p.then(function() {
                pendingMuxedBgAutoplay = false;
                hidePlayOverlay();
                markPlayerStartedUI(player);
              }).catch(function(err) {
                if (err && err.name === 'NotAllowedError') {
                  if (document.hidden) {
                    pendingMuxedBgAutoplay = true;
                    return;
                  }
                  muxState.wantPlaying = false;
                  window.Alabaster._awaitingManualStart = true;
                  try { nativeMuxPause(); } catch (_) {}
                  player.removeClass('vjs-has-started');
                  markPlayerPausedUI(player);
                  player.trigger('pause');
                  showPlayOverlay();
                } else if (err && (err.name === 'NotSupportedError' || videoEl.error)) {
                  triggerSilentMuxVideoRetry();
                }
              });
            }
          } catch (_) {
            muxState.wantPlaying = false;
            window.Alabaster._awaitingManualStart = true;
            markPlayerPausedUI(player);
            showPlayOverlay();
          }
        };

        document.addEventListener('visibilitychange', onMuxVisibilityChange, false);

        player.on('dispose', function() {
          clearMuxRetryState();
          if (muxState.tickTimer) {
            clearInterval(muxState.tickTimer);
            muxState.tickTimer = 0;
          }
          if (origMuxPlayerError) {
            player.error = origMuxPlayerError;
          }
          muxVideoErrorHost.removeEventListener('error', onMuxVideoError, true);
          document.removeEventListener('keydown', onMuxKeyUnlock, true);
          document.removeEventListener('visibilitychange', onMuxVisibilityChange, false);
          window.Alabaster._onPlayOverlayClick = null;
          window.Alabaster._awaitingManualStart = false;
        });

        if (wantsAutoplay) {
          tryMuxedAutoplay();
        } else {
          muxState.wantPlaying = false;
          window.Alabaster._awaitingManualStart = true;
          videoEl.autoplay = false;
          videoEl.removeAttribute('autoplay');
          if (typeof player.autoplay === 'function') {
            try { player.autoplay(false); } catch (_) {}
          }
          if (player.options_) player.options_.autoplay = false;
          try { nativeMuxPause(); } catch (_) {}
          try {
            if (videoEl.currentTime > 0 && videoEl.currentTime < 2) videoEl.currentTime = 0;
          } catch (_) {}
          player.removeClass('vjs-has-started');
          markPlayerPausedUI(player);
          showPlayOverlay();
        }
      });
      return;
    }

    player.ready(function() {
      var rootEl = player.el && player.el();
      var videoEl = (rootEl && rootEl.querySelector('video')) || rawVideo;
      var audioEl = rawAudio;
      if (!videoEl || videoEl._alabasterAttached) return;
      videoEl._alabasterAttached = true;
      window.Alabaster.active = true;

      disableVjsErrorOverlay(player);
      setupVolumePersistence(player, videoEl, audioEl);

      videoEl.autoplay = false;
      videoEl.removeAttribute('autoplay');
      audioEl.autoplay = false;
      audioEl.removeAttribute('autoplay');
      if (typeof player.autoplay === 'function') {
        try { player.autoplay(false); } catch (_) {}
      }
      if (player.options_) {
        player.options_.autoplay = false;
      }
      videoEl.preload = (!wantsAutoplay && document.hidden && document.pictureInPictureElement !== videoEl && videoEl.webkitPresentationMode !== 'picture-in-picture') ? 'metadata' : 'auto';
      audioEl.preload = 'auto';
      videoEl.playsInline = true;
      videoEl.setAttribute('playsinline', '');
      videoEl.setAttribute('webkit-playsinline', '');
      audioEl.playsInline = true;
      audioEl.setAttribute('playsinline', '');
      videoEl.disableRemotePlayback = true;
      audioEl.disableRemotePlayback = true;
      compat.lockPitch(videoEl);
      compat.lockPitch(audioEl);

      var MAX_AUDIO_RETRIES = 5;
      var audioSourceSnapshot = {
        hasDirectSrc: false,
        directSrc: '',
        sources: [],
        fallbackSrc: ''
      };

      function captureCurrentAudioSources() {
        var directAttr = audioEl.getAttribute('src');
        var sourceNodes = audioEl.querySelectorAll('source');
        var list = [];
        for (var i = 0; i < sourceNodes.length; i++) {
          var sAttr = sourceNodes[i].getAttribute('src') || sourceNodes[i].src || '';
          if (sAttr && sAttr.trim()) {
            list.push({
              src: sAttr.trim(),
              type: sourceNodes[i].getAttribute('type') || ''
            });
          }
        }
        if (directAttr && directAttr.trim()) {
          audioSourceSnapshot.hasDirectSrc = true;
          audioSourceSnapshot.directSrc = directAttr.trim();
          audioSourceSnapshot.fallbackSrc = directAttr.trim();
        } else if (list.length > 0) {
          audioSourceSnapshot.hasDirectSrc = false;
          audioSourceSnapshot.directSrc = '';
          audioSourceSnapshot.sources = list;
          audioSourceSnapshot.fallbackSrc = list[0].src;
        } else if (audioEl.currentSrc && audioEl.currentSrc.trim() && !audioSourceSnapshot.fallbackSrc) {
          audioSourceSnapshot.hasDirectSrc = true;
          audioSourceSnapshot.directSrc = audioEl.currentSrc.trim();
          audioSourceSnapshot.fallbackSrc = audioEl.currentSrc.trim();
        }
      }

      captureCurrentAudioSources();

      function restoreAudioSourcesOnly() {
        var existing = audioEl.querySelectorAll('source');
        for (var i = 0; i < existing.length; i++) {
          if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
        }
        if (audioSourceSnapshot.hasDirectSrc && audioSourceSnapshot.directSrc) {
          audioEl.setAttribute('src', audioSourceSnapshot.directSrc);
        } else if (audioSourceSnapshot.sources.length > 0) {
          audioEl.removeAttribute('src');
          for (var j = 0; j < audioSourceSnapshot.sources.length; j++) {
            var sEl = document.createElement('source');
            sEl.setAttribute('src', audioSourceSnapshot.sources[j].src);
            if (audioSourceSnapshot.sources[j].type) {
              sEl.setAttribute('type', audioSourceSnapshot.sources[j].type);
            }
            audioEl.appendChild(sEl);
          }
        } else if (audioSourceSnapshot.fallbackSrc) {
          audioEl.setAttribute('src', audioSourceSnapshot.fallbackSrc);
        }
      }

      var nativeVideoPlay = HTMLMediaElement.prototype.play.bind(videoEl);
      var nativeVideoPause = HTMLMediaElement.prototype.pause.bind(videoEl);
      var nativeAudioPlay = HTMLMediaElement.prototype.play.bind(audioEl);
      var nativeAudioPause = HTMLMediaElement.prototype.pause.bind(audioEl);

      var timeDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
      var nativeGetVTime = timeDesc && timeDesc.get ? timeDesc.get.bind(videoEl) : function() { return videoEl.currentTime; };
      var nativeSetVTime = timeDesc && timeDesc.set ? timeDesc.set.bind(videoEl) : function(v) { videoEl.currentTime = v; };
      var nativeGetATime = timeDesc && timeDesc.get ? timeDesc.get.bind(audioEl) : function() { return audioEl.currentTime; };
      var nativeSetATime = timeDesc && timeDesc.set ? timeDesc.set.bind(audioEl) : function(v) { audioEl.currentTime = v; };

      var volDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
      var nativeGetVVol = volDesc && volDesc.get ? volDesc.get.bind(videoEl) : function() { return videoEl.volume; };
      var nativeGetAVol = volDesc && volDesc.get ? volDesc.get.bind(audioEl) : function() { return audioEl.volume; };
      var nativeSetAVol = volDesc && volDesc.set ? volDesc.set.bind(audioEl) : function(v) { audioEl.volume = v; };

      var mutedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'muted');
      var nativeGetVMuted = mutedDesc && mutedDesc.get ? mutedDesc.get.bind(videoEl) : function() { return videoEl.muted; };
      var nativeGetAMuted = mutedDesc && mutedDesc.get ? mutedDesc.get.bind(audioEl) : function() { return audioEl.muted; };
      var nativeSetAMuted = mutedDesc && mutedDesc.set ? mutedDesc.set.bind(audioEl) : function(m) { audioEl.muted = m; };

      var durDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'duration');
      var nativeGetVDur = durDesc && durDesc.get ? durDesc.get.bind(videoEl) : null;
      var nativeGetADur = durDesc && durDesc.get ? durDesc.get.bind(audioEl) : null;
      videoEl._alabasterNativeDur = nativeGetVDur;
      audioEl._alabasterNativeDur = nativeGetADur;

      var pausedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'paused');
      var nativeGetVPaused = pausedDesc && pausedDesc.get ? pausedDesc.get.bind(videoEl) : function() { return false; };
      var nativeGetAPaused = pausedDesc && pausedDesc.get ? pausedDesc.get.bind(audioEl) : function() { return false; };

      var endedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'ended');
      var nativeGetVEnded = endedDesc && endedDesc.get ? endedDesc.get.bind(videoEl) : function() { return false; };
      videoEl._alabasterNativeEnded = nativeGetVEnded;

      var loopDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'loop');
      var nativeSetVLoop = loopDesc && loopDesc.set ? loopDesc.set.bind(videoEl) : null;
      var nativeSetALoop = loopDesc && loopDesc.set ? loopDesc.set.bind(audioEl) : null;
      var origSetAttr = Element.prototype.setAttribute.bind(videoEl);
      var origRemoveAttr = Element.prototype.removeAttribute.bind(videoEl);
      var origHasAttr = Element.prototype.hasAttribute.bind(videoEl);
      var origGetAttr = Element.prototype.getAttribute.bind(videoEl);

      var MAX_VIDEO_RETRIES = 5;
      var videoSourceSnapshot = {
        hasDirectSrc: false,
        directSrc: '',
        sources: [],
        fallbackSrc: ''
      };

      function captureCurrentVideoSources() {
        var directAttr = origGetAttr('src');
        var sourceNodes = videoEl.querySelectorAll('source');
        var list = [];
        for (var i = 0; i < sourceNodes.length; i++) {
          var sAttr = sourceNodes[i].getAttribute('src') || sourceNodes[i].src || '';
          if (sAttr && sAttr.trim()) {
            list.push({
              src: sAttr.trim(),
              type: sourceNodes[i].getAttribute('type') || ''
            });
          }
        }
        if (directAttr && directAttr.trim()) {
          videoSourceSnapshot.hasDirectSrc = true;
          videoSourceSnapshot.directSrc = directAttr.trim();
          videoSourceSnapshot.fallbackSrc = directAttr.trim();
        } else if (list.length > 0) {
          videoSourceSnapshot.hasDirectSrc = false;
          videoSourceSnapshot.directSrc = '';
          videoSourceSnapshot.sources = list;
          videoSourceSnapshot.fallbackSrc = list[0].src;
        } else if (videoEl.currentSrc && videoEl.currentSrc.trim() && !videoSourceSnapshot.fallbackSrc) {
          videoSourceSnapshot.hasDirectSrc = true;
          videoSourceSnapshot.directSrc = videoEl.currentSrc.trim();
          videoSourceSnapshot.fallbackSrc = videoEl.currentSrc.trim();
        } else if (typeof player.currentSrc === 'function' && player.currentSrc() && !videoSourceSnapshot.fallbackSrc) {
          videoSourceSnapshot.hasDirectSrc = true;
          videoSourceSnapshot.directSrc = String(player.currentSrc()).trim();
          videoSourceSnapshot.fallbackSrc = videoSourceSnapshot.directSrc;
        }
      }

      captureCurrentVideoSources();

      function restoreVideoSourcesOnly() {
        var existing = videoEl.querySelectorAll('source');
        for (var i = 0; i < existing.length; i++) {
          if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
        }
        if (videoSourceSnapshot.hasDirectSrc && videoSourceSnapshot.directSrc) {
          origSetAttr('src', videoSourceSnapshot.directSrc);
        } else if (videoSourceSnapshot.sources.length > 0) {
          origRemoveAttr('src');
          for (var j = 0; j < videoSourceSnapshot.sources.length; j++) {
            var sEl = document.createElement('source');
            sEl.setAttribute('src', videoSourceSnapshot.sources[j].src);
            if (videoSourceSnapshot.sources[j].type) {
              sEl.setAttribute('type', videoSourceSnapshot.sources[j].type);
            }
            videoEl.appendChild(sEl);
          }
        } else if (videoSourceSnapshot.fallbackSrc) {
          origSetAttr('src', videoSourceSnapshot.fallbackSrc);
        }
      }

      var initialLoopState = Boolean(videoEl.loop || origHasAttr('loop') || (typeof player.loop === 'function' && player.loop()));
      try {
        if (nativeSetVLoop) nativeSetVLoop(false);
        if (nativeSetALoop) nativeSetALoop(false);
        origRemoveAttr('loop');
        audioEl.removeAttribute('loop');
      } catch (_) {}

      try { nativeVideoPause(); } catch (_) {}
      try { nativeAudioPause(); } catch (_) {}

      if (videoEl.networkState === 0) {
        try { videoEl.load(); } catch (_) {}
      }
      if (audioEl.networkState === 0) {
        try { audioEl.load(); } catch (_) {}
      }

      var shield = createBackgroundShield();
      var registeredEvents = [];

      var state = {
        wantPlaying: false,
        loopEnabled: initialLoopState,
        userSeeking: false,
        seekAudioRetried: false,
        seekVideoRetried: false,
        seekAlignRetried: false,
        internalVideoSeeking: false,
        internalAudioSeeking: false,
        internalVSeekUntil: 0,
        internalASeekUntil: 0,
        syncingState: false,
        handlingEnded: false,
        endedCompleted: false,
        endedAtTime: 0,
        endStallSince: 0,
        savedDuration: 0,
        liveSnapUntil: 0,
        seekTarget: 0,
        lastSeekAt: 0,
        savedMasterTime: 0,
        frozenDisplayTime: 0,
        bufferStartTime: 0,
        buffering: false,
        launchingPlay: false,
        audioStarting: false,
        audioFadeFactor: 1,
        audioFadeTimer: 0,
        audioFadingOut: false,
        launchPollTimer: 0,
        launchRvfId: 0,
        audioWakeRetryCount: 0,
        audioRetryCount: 0,
        audioRetrying: false,
        audioRetryTimer: 0,
        audioRetryMetaHandler: null,
        audioFailSince: 0,
        audioSilentStallSince: 0,
        audioLastBufTotal: 0,
        audioLastBufEnd: 0,
        audioLastReadyState: 0,
        audioLastAdvancedTime: -1,
        audioHealthyAdvanceTicks: 0,
        audioNeedsReloadOnPlay: false,
        videoRetryCount: 0,
        videoRetrying: false,
        videoRetryTimer: 0,
        videoRetryMetaHandler: null,
        videoFailSince: 0,
        videoSilentStallSince: 0,
        videoLastBufTotal: 0,
        videoLastBufEnd: 0,
        videoLastReadyState: 0,
        videoLastAdvancedTime: -1,
        videoHealthyAdvanceTicks: 0,
        videoNeedsReloadOnPlay: false,
        holdingVideoForSync: false,
        holdTimer: 0,
        wakeSyncing: false,
        cancelWakeSync: null,
        wakeFrameTimer: 0,
        wakeFrameRvfId: 0,
        rateTransitionTimer: 0,
        avgVideoSeekSec: 0.08,
        alignAttemptCount: 0,
        alignAttemptAnchor: -1,
        alignedForAnchor: null,
        hiddenAt: document.hidden ? compat.now() : 0,
        lastHiddenDurationMs: 0,
        lastHiddenVideoSyncAt: 0,
        bgAudioAllowed: false,
        bgWarmingVideo: false,
        bgShadowSeeking: false,
        bgWarmStartAt: 0,
        lastBgBufferCheckAt: 0,
        lastBgNudgeAt: 0,
        lastHiddenTelemetryAt: 0,
        wasHiddenWhilePaused: Boolean(document.hidden),
        pendingBackgroundAutoplay: false,
        starveTicks: 0,
        steadyPlaybackSince: 0,
        playGraceUntil: 0,
        startupShieldUntil: compat.now() + config.startupProtectionMs,
        explicitPauseTokenUntil: 0,
        awaitingGestureUnlock: false,
        hasUserGesture: false,
        tabWakeUntil: 0,
        hidden: Boolean(document.hidden),
        hasStartedPlayback: false,
        internalDepth: 0,
        sequence: 0,
        lastCorrectionAt: 0,
        avgDrift: 0,
        aheadDriftSince: 0,
        behindDriftSince: 0,
        severeDriftSince: 0,
        vStallSince: 0,
        aStallSince: 0,
        prevVideoTime: -1,
        prevAudioTime: -1,
        lastRawVSample: -1,
        lastRawVSampleAt: 0,
        avPipelineBias: 0,
        watchdogTimer: 0,
        tickTimer: 0,
        cancelSeekWait: null,
        seekStartTime: 0,
        lastTapAt: 0,
        lastMetaFingerprint: '',
        errorCount: 0,
        freezeToken: 0,
        isFrozen: false,
        initialAutoplayAttempt: false,
        reprimingVideoAt: 0,
        reprimeMetaHandler: null,
        lastPausedAt: 0
      };

      var origPlayerError = typeof player.error === 'function' ? player.error.bind(player) : null;
      if (origPlayerError) {
        player.error = function(err) {
          if (arguments.length > 0 && err !== null && err !== undefined && (state.videoRetrying || state.audioRetrying)) {
            return player;
          }
          return origPlayerError.apply(player, arguments);
        };
      }

      function clearVjsErrorState() {
        try {
          if (typeof player.error === 'function' && player.error()) {
            player.error(null);
          }
        } catch (_) {}
        player.removeClass('vjs-error');
        disableVjsErrorOverlay(player);
      }

      function clearAudioRetryMetaHandler() {
        if (state.audioRetryMetaHandler) {
          audioEl.removeEventListener('loadedmetadata', state.audioRetryMetaHandler, false);
          state.audioRetryMetaHandler = null;
        }
      }

      function clearAudioRetryState() {
        if (state.audioRetryTimer) {
          clearTimeout(state.audioRetryTimer);
          state.audioRetryTimer = 0;
        }
        clearAudioRetryMetaHandler();
        state.audioRetrying = false;
      }

      function clearVideoRetryMetaHandler() {
        if (state.videoRetryMetaHandler) {
          videoEl.removeEventListener('loadedmetadata', state.videoRetryMetaHandler, false);
          state.videoRetryMetaHandler = null;
        }
      }

      function clearVideoRetryState() {
        if (state.videoRetryTimer) {
          clearTimeout(state.videoRetryTimer);
          state.videoRetryTimer = 0;
        }
        clearVideoRetryMetaHandler();
        state.videoRetrying = false;
      }

      function stopBackgroundVideoWarming(forceMetadata) {
        state.bgWarmingVideo = false;
        state.bgShadowSeeking = false;
        state.bgWarmStartAt = 0;
        if (forceMetadata && isEffectivelyHidden() && (state.bgAudioAllowed || !state.wantPlaying || isVideoBypassed())) {
          videoEl.preload = 'metadata';
        }
      }

      function getBackgroundBufferPolicy() {
        if (isVideoBypassed() || state.audioRetrying || state.videoRetrying || state.videoNeedsReloadOnPlay || videoEl.error) {
          return null;
        }

        var navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (navConn) {
          if (navConn.saveData) return null;
          if (navConn.effectiveType === 'slow-2g' || navConn.effectiveType === '2g') return null;
        }

        var vw = videoEl.videoWidth || 0;
        var vh = videoEl.videoHeight || 0;
        var qLower = qua.toLowerCase();
        var is4K = Boolean(vw >= 3840 || vh >= 2160 || qLower.indexOf('2160') !== -1 || qLower.indexOf('4k') !== -1);
        var is1440 = Boolean(!is4K && (vw >= 2560 || vh >= 1440 || qLower.indexOf('1440') !== -1 || qLower.indexOf('2k') !== -1));
        var is1080 = Boolean(!is4K && !is1440 && (vw >= 1920 || vh >= 1080 || qLower.indexOf('1080') !== -1));

        var devMem = (typeof navigator.deviceMemory === 'number' && isFinite(navigator.deviceMemory) && navigator.deviceMemory > 0)
          ? navigator.deviceMemory
          : 0;
        var hwCores = (typeof navigator.hardwareConcurrency === 'number' && isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency > 0)
          ? navigator.hardwareConcurrency
          : 0;

        var perfMem = window.performance && window.performance.memory;
        if (perfMem && perfMem.jsHeapSizeLimit > 0 && perfMem.usedJSHeapSize > 0) {
          var heapRatio = perfMem.usedJSHeapSize / perfMem.jsHeapSizeLimit;
          var freeHeapMb = (perfMem.jsHeapSizeLimit - perfMem.usedJSHeapSize) / 1048576;
          if (heapRatio >= 0.85 || freeHeapMb < 96) {
            return null;
          }
        }

        if (devMem > 0 && devMem < 2) return null;
        if (hwCores > 0 && hwCores < 2) return null;

        var rate = Math.max(0.5, Math.min(2, Number(getTargetPlaybackRate()) || 1));
        var triggerLead = (is4K || is1440 ? 2.2 : 2.6) * rate;
        var stopLead = (is4K || is1440 ? 4.2 : (is1080 ? 5.0 : 5.8)) * rate;
        var cooldownMs = is4K || is1440 ? 2800 : (is1080 ? 2400 : 2000);
        var maxWarmMs = is4K || is1440 ? 4500 : 5000;

        return {
          triggerLead: triggerLead,
          stopLead: stopLead,
          cooldownMs: cooldownMs,
          maxWarmMs: maxWarmMs,
          rate: rate
        };
      }

      function maintainHiddenVideoBuffer(now, forceCheck) {
        if (!isEffectivelyHidden()) {
          if (state.bgWarmingVideo || state.bgShadowSeeking) {
            stopBackgroundVideoWarming(false);
          }
          return;
        }

        if (!state.bgAudioAllowed) {
          return;
        }

        if (!forceCheck && now - state.lastBgBufferCheckAt < 350) {
          return;
        }
        state.lastBgBufferCheckAt = now;

        if (
          !state.wantPlaying ||
          state.userSeeking ||
          audioEl.seeking ||
          state.endedCompleted ||
          audioEl.ended ||
          isPlaybackCompleted() ||
          state.launchingPlay
        ) {
          stopBackgroundVideoWarming(true);
          return;
        }

        var policy = getBackgroundBufferPolicy();
        if (!policy) {
          stopBackgroundVideoWarming(true);
          return;
        }

        if (nativeGetAPaused() || state.pendingBackgroundAutoplay || state.audioStarting) {
          var startAnchor = getMasterAnchorTime() || 0;
          if (videoEl.readyState < 3 || bufferMonitor.aheadAt(videoEl, startAnchor) < Math.min(policy.stopLead, getMinResumeBuffer() + 0.5)) {
            if (videoEl.preload !== 'auto') videoEl.preload = 'auto';
            if (videoEl.readyState === 0 && (videoEl.networkState === 0 || videoEl.networkState === 3)) {
              try { videoEl.load(); } catch (_) {}
            }
          } else {
            stopBackgroundVideoWarming(true);
          }
          return;
        }

        var liveAudio = nativeGetATime() || 0;
        var dur = getAuthoritativeDuration() || 0;
        if (isStreamNearItsEnd(audioEl, false) || (dur > 0 && isFinite(dur) && dur - liveAudio <= 2.5)) {
          stopBackgroundVideoWarming(true);
          return;
        }

        var vAheadAtAudio = bufferMonitor.aheadAt(videoEl, liveAudio);

        if (state.bgWarmingVideo) {
          var warmElapsed = now - state.bgWarmStartAt;
          var vWarmCur = nativeGetVTime() || 0;
          if ((!videoEl.seeking && videoEl.readyState >= 2 && vAheadAtAudio >= policy.stopLead) ||
              (vAheadAtAudio >= policy.triggerLead && warmElapsed >= 1600)) {
            stopBackgroundVideoWarming(true);
            return;
          }
          if (warmElapsed >= policy.maxWarmMs) {
            if (vAheadAtAudio >= policy.triggerLead) {
              stopBackgroundVideoWarming(true);
              return;
            }
            state.bgWarmStartAt = now;
            if (videoEl.preload !== 'auto') videoEl.preload = 'auto';
            if (videoEl.readyState === 0 && (videoEl.networkState === 0 || videoEl.networkState === 3)) {
              try { videoEl.load(); } catch (_) {}
            }
            if (Math.abs(liveAudio - vWarmCur) > 1.0) {
              var reDest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
              if (dur > 0 && isFinite(dur) && reDest >= dur - 0.5) {
                reDest = Math.max(0, dur - 0.5);
              }
              state.lastBgNudgeAt = now;
              state.bgShadowSeeking = true;
              setVideoTimeInternally(reDest);
            }
          }
          return;
        }

        var vCur = nativeGetVTime() || 0;

        if (vAheadAtAudio >= policy.triggerLead) {
          if (videoEl.preload !== 'metadata') {
            videoEl.preload = 'metadata';
          }
          if ((liveAudio - vCur >= 3.5 || vCur - liveAudio > 1.5) && vAheadAtAudio >= policy.triggerLead + 0.6 && (now - state.lastBgNudgeAt) >= 2500) {
            var pinDest = liveAudio + Math.min(0.35, 0.15 * policy.rate);
            if (dur > 0 && isFinite(dur) && pinDest >= dur - 0.5) {
              pinDest = Math.max(0, dur - 0.5);
            }
            state.lastBgNudgeAt = now;
            state.bgShadowSeeking = true;
            setVideoTimeInternally(pinDest);
          }
          return;
        }

        if (videoEl.seeking && (now - state.lastBgNudgeAt) < policy.cooldownMs) {
          return;
        }

        if ((now - state.lastBgNudgeAt) < policy.cooldownMs && vAheadAtAudio >= 0.8) {
          return;
        }

        if (videoEl.readyState === 0 && (videoEl.networkState === 0 || videoEl.networkState === 3)) {
          try { videoEl.load(); } catch (_) {}
        }

        var dest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
        if (dur > 0 && isFinite(dur) && dest >= dur - 0.5) {
          dest = Math.max(0, dur - 0.5);
        }

        state.lastBgNudgeAt = now;
        state.bgWarmingVideo = true;
        state.bgWarmStartAt = now;
        videoEl.preload = 'auto';
        pauseVideoOnly();
        if (Math.abs((nativeGetVTime() || 0) - dest) > 0.15) {
          state.bgShadowSeeking = true;
          setVideoTimeInternally(dest);
        }
      }

      function getAudioBufferMetrics(targetTime) {
        var ranges = audioEl.buffered;
        var count = ranges ? ranges.length : 0;
        var total = 0;
        var activeEnd = 0;
        for (var i = 0; i < count; i++) {
          var s = ranges.start(i);
          var e = ranges.end(i);
          total += Math.max(0, e - s);
          if (targetTime >= s - 0.5 && targetTime <= e + 0.5) {
            activeEnd = Math.max(activeEnd, e);
          }
        }
        return {
          total: total,
          activeEnd: activeEnd,
          ahead: bufferMonitor.aheadAt(audioEl, targetTime),
          readyState: audioEl.readyState
        };
      }

      function resetAudioHealthBaseline(targetTime) {
        var t = targetTime !== undefined ? targetTime : (state.userSeeking ? state.seekTarget : (nativeGetATime() || state.savedMasterTime || 0));
        var m = getAudioBufferMetrics(t);
        state.audioFailSince = 0;
        state.audioSilentStallSince = 0;
        state.audioLastBufTotal = m.total;
        state.audioLastBufEnd = m.activeEnd;
        state.audioLastReadyState = m.readyState;
        state.audioLastAdvancedTime = nativeGetATime() || 0;
      }

      function getVideoBufferMetrics(targetTime) {
        var ranges = videoEl.buffered;
        var count = ranges ? ranges.length : 0;
        var total = 0;
        var activeEnd = 0;
        for (var i = 0; i < count; i++) {
          var s = ranges.start(i);
          var e = ranges.end(i);
          total += Math.max(0, e - s);
          if (targetTime >= s - 0.5 && targetTime <= e + 0.5) {
            activeEnd = Math.max(activeEnd, e);
          }
        }
        return {
          total: total,
          activeEnd: activeEnd,
          ahead: bufferMonitor.aheadAt(videoEl, targetTime),
          readyState: videoEl.readyState
        };
      }

      function resetVideoHealthBaseline(targetTime) {
        var t = targetTime !== undefined ? targetTime : (state.userSeeking ? state.seekTarget : (nativeGetVTime() || state.savedMasterTime || 0));
        var m = getVideoBufferMetrics(t);
        state.videoFailSince = 0;
        state.videoSilentStallSince = 0;
        state.videoLastBufTotal = m.total;
        state.videoLastBufEnd = m.activeEnd;
        state.videoLastReadyState = m.readyState;
        state.videoLastAdvancedTime = nativeGetVTime() || 0;
      }

      function showAudioExhaustedErrorOverlay() {
        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(true);
        clearAudioRetryState();
        clearVideoRetryState();
        clearVjsErrorState();
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        clearAudioFadeTimer();
        hidePlayOverlay();
        state.wantPlaying = false;
        state.userSeeking = false;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
        state.audioFailSince = 0;
        state.audioSilentStallSince = 0;
        freezeBothStreams();
        setBufferSpinner(false);
        clearWatchdog();
        clearPendingWait();
        shield.deactivate();
        markPlayerPausedUI(player);
        SyncLevel.error = 'AUDIO_BUFFER_FAILED';
        SyncLevel.status = 'audio-failed';
        showCustomErrorUI(
          'Audio failed to buffer after 10 retries. Please refresh the page to fix this issue.',
          'Audio unavailable',
          false,
          true
        );
      }

      function showVideoExhaustedErrorOverlay(reasonMsg) {
        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(true);
        clearVideoRetryState();
        clearAudioRetryState();
        clearVjsErrorState();
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        clearAudioFadeTimer();
        hidePlayOverlay();
        state.wantPlaying = false;
        state.userSeeking = false;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
        state.videoFailSince = 0;
        state.videoSilentStallSince = 0;
        freezeBothStreams();
        setBufferSpinner(false);
        clearWatchdog();
        clearPendingWait();
        shield.deactivate();
        markPlayerPausedUI(player);
        SyncLevel.error = 'VIDEO_BUFFER_FAILED';
        SyncLevel.status = 'video-failed';
        showCustomErrorUI(
          reasonMsg || 'Video failed to buffer after 10 retries. Please refresh the page to fix this issue.',
          'Video unavailable',
          false,
          true
        );
      }

      function triggerSilentAudioRetry() {
        if (window.Alabaster.testErrorActive || state.audioRetrying || state.endedCompleted || isPlaybackCompleted()) return;
        if (state.audioRetryCount >= MAX_AUDIO_RETRIES) {
          showAudioExhaustedErrorOverlay();
          return;
        }
        captureCurrentAudioSources();
        if (!audioSourceSnapshot.directSrc && !audioSourceSnapshot.sources.length && !audioSourceSnapshot.fallbackSrc) {
          showAudioExhaustedErrorOverlay();
          return;
        }
        state.audioRetryCount++;
        state.audioRetrying = true;
        state.audioNeedsReloadOnPlay = false;
        state.audioFailSince = 0;
        state.audioSilentStallSince = 0;
        state.audioHealthyAdvanceTicks = 0;
        var attemptNum = state.audioRetryCount;
        var resumeAt = state.userSeeking ? state.seekTarget : (getMasterAnchorTime() || state.savedMasterTime || 0);

        clearAudioRetryMetaHandler();
        if (state.audioRetryTimer) {
          clearTimeout(state.audioRetryTimer);
          state.audioRetryTimer = 0;
        }
        clearWatchdog();
        clearPendingWait();
        freezeBothStreams();
        if ((state.wantPlaying || state.userSeeking) && !canPlayBackgroundAudioOnly()) {
          setBufferSpinner(true);
        }

        runInternal(function() {
          try { nativeAudioPause(); } catch (_) {}
          audioEl.removeAttribute('src');
          var existingSources = audioEl.querySelectorAll('source');
          for (var i = 0; i < existingSources.length; i++) {
            if (existingSources[i].parentNode) existingSources[i].parentNode.removeChild(existingSources[i]);
          }
          try { audioEl.load(); } catch (_) {}
        });

        state.audioRetryTimer = setTimeout(function() {
          state.audioRetryTimer = 0;
          if (!state.audioRetrying) return;
          runInternal(function() {
            restoreAudioSourcesOnly();
            audioEl.preload = 'auto';
            try { audioEl.load(); } catch (_) {}
            compat.lockPitch(audioEl);
          });
          state.audioRetrying = false;
          var targetPos = state.userSeeking ? state.seekTarget : (resumeAt || state.savedMasterTime || 0);
          resetAudioHealthBaseline(targetPos);

          if (!state.wantPlaying && !state.userSeeking) {
            return;
          }

          var finishRetryRestore = function() {
            clearAudioRetryMetaHandler();
            var latestTarget = state.userSeeking ? state.seekTarget : (targetPos || state.savedMasterTime || 0);
            if (!state.wantPlaying && !state.userSeeking) {
              if (latestTarget > 0.05 && audioEl.readyState >= 1) {
                setAudioTimeInternally(latestTarget);
              }
              return;
            }
            if (latestTarget > 0.05 && Math.abs(nativeGetATime() - latestTarget) > 0.08) {
              setAudioTimeInternally(latestTarget);
            }
            if (state.userSeeking) {
              state.seekStartTime = compat.now();
              state.seekAudioRetried = false;
              completeUserSeek();
            } else {
              syncPlaybackState();
            }
          };

          if (audioEl.readyState >= 1) {
            finishRetryRestore();
          } else {
            state.audioRetryMetaHandler = finishRetryRestore;
            audioEl.addEventListener('loadedmetadata', finishRetryRestore, false);
            armNetworkWatchdog();
          }
        }, 250 * attemptNum);
      }

      function triggerSilentVideoRetry() {
        if (window.Alabaster.testErrorActive || state.videoRetrying || state.endedCompleted || isPlaybackCompleted()) return;
        if (isVideoBypassed() || isEffectivelyHidden()) {
          state.videoNeedsReloadOnPlay = true;
          stopBackgroundVideoWarming(true);
          return;
        }
        if (state.videoRetryCount >= MAX_VIDEO_RETRIES) {
          showVideoExhaustedErrorOverlay();
          return;
        }
        captureCurrentVideoSources();
        if (!videoSourceSnapshot.directSrc && !videoSourceSnapshot.sources.length && !videoSourceSnapshot.fallbackSrc) {
          showVideoExhaustedErrorOverlay();
          return;
        }
        state.videoRetryCount++;
        state.videoRetrying = true;
        state.videoNeedsReloadOnPlay = false;
        state.videoFailSince = 0;
        state.videoSilentStallSince = 0;
        state.videoHealthyAdvanceTicks = 0;
        var attemptNum = state.videoRetryCount;
        var resumeAt = state.userSeeking ? state.seekTarget : (getMasterAnchorTime() || state.savedMasterTime || 0);

        clearVideoRetryMetaHandler();
        if (state.videoRetryTimer) {
          clearTimeout(state.videoRetryTimer);
          state.videoRetryTimer = 0;
        }
        clearWatchdog();
        clearPendingWait();
        freezeBothStreams();
        clearVjsErrorState();
        if ((state.wantPlaying || state.userSeeking) && !isEffectivelyHidden() && !isVideoBypassed()) {
          setBufferSpinner(true);
        }

        runInternal(function() {
          try { nativeVideoPause(); } catch (_) {}
          origRemoveAttr('src');
          var existingSources = videoEl.querySelectorAll('source');
          for (var i = 0; i < existingSources.length; i++) {
            if (existingSources[i].parentNode) existingSources[i].parentNode.removeChild(existingSources[i]);
          }
          try { videoEl.load(); } catch (_) {}
        });
        clearVjsErrorState();

        state.videoRetryTimer = setTimeout(function() {
          state.videoRetryTimer = 0;
          if (!state.videoRetrying) return;
          runInternal(function() {
            restoreVideoSourcesOnly();
            videoEl.preload = (isEffectivelyHidden() || isVideoBypassed()) ? 'metadata' : 'auto';
            try { videoEl.load(); } catch (_) {}
            compat.lockPitch(videoEl);
          });
          clearVjsErrorState();
          state.videoRetrying = false;
          var targetPos = state.userSeeking ? state.seekTarget : (resumeAt || state.savedMasterTime || 0);
          resetVideoHealthBaseline(targetPos);

          if (isVideoBypassed() || isEffectivelyHidden()) {
            return;
          }

          if (!state.wantPlaying && !state.userSeeking) {
            return;
          }

          var finishRetryRestore = function() {
            clearVideoRetryMetaHandler();
            clearVjsErrorState();
            var latestTarget = state.userSeeking ? state.seekTarget : (targetPos || state.savedMasterTime || 0);
            if (isVideoBypassed() || isEffectivelyHidden()) {
              return;
            }
            if (!state.wantPlaying && !state.userSeeking) {
              if (latestTarget > 0.05 && videoEl.readyState >= 1) {
                setVideoTimeInternally(latestTarget);
              }
              return;
            }
            if (latestTarget > 0.05 && Math.abs(nativeGetVTime() - latestTarget) > 0.08) {
              setVideoTimeInternally(latestTarget);
            }
            if (state.userSeeking) {
              state.seekStartTime = compat.now();
              state.seekVideoRetried = false;
              completeUserSeek();
            } else {
              syncPlaybackState();
            }
          };

          if (videoEl.readyState >= 1) {
            finishRetryRestore();
          } else {
            state.videoRetryMetaHandler = finishRetryRestore;
            videoEl.addEventListener('loadedmetadata', finishRetryRestore, false);
            armNetworkWatchdog();
          }
        }, 250 * attemptNum);
      }

      function checkAudioBufferHealth(now) {
        if (window.Alabaster.testErrorActive || state.audioRetrying || state.endedCompleted || isPlaybackCompleted()) {
          return false;
        }
        if (state.videoRetrying && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
          state.audioSilentStallSince = 0;
          return false;
        }
        if (state.pendingBackgroundAutoplay) {
          state.audioFailSince = 0;
          state.audioSilentStallSince = 0;
          return false;
        }
        if (!state.wantPlaying && !state.userSeeking) {
          state.audioFailSince = 0;
          state.audioSilentStallSince = 0;
          return false;
        }
        if (audioEl.ended || isStreamNearItsEnd(audioEl, false)) {
          state.audioFailSince = 0;
          state.audioSilentStallSince = 0;
          return false;
        }

        var aCurLive = nativeGetATime() || 0;
        var aCheckTime = state.userSeeking ? state.seekTarget : (audioEl.readyState === 0 ? (state.savedMasterTime || 0) : aCurLive);
        var metrics = getAudioBufferMetrics(aCheckTime);
        var aPausedNow = nativeGetAPaused();

        if (!audioEl.error && !aPausedNow && !audioEl.seeking && audioEl.readyState >= 2) {
          if (Math.abs(aCurLive - state.audioLastAdvancedTime) >= 0.015) {
            state.audioLastAdvancedTime = aCurLive;
            state.audioFailSince = 0;
            state.audioSilentStallSince = 0;
            state.audioHealthyAdvanceTicks++;
            if (state.audioHealthyAdvanceTicks >= 8) {
              state.audioRetryCount = 0;
              state.audioNeedsReloadOnPlay = false;
            }
          } else if (state.audioStarting || (isEffectivelyHidden() && !state.hasStartedPlayback && aCurLive < 0.02)) {
            state.audioSilentStallSince = 0;
          } else if (state.wantPlaying && !state.userSeeking && !state.buffering && !state.launchingPlay) {
            if (!state.audioSilentStallSince) {
              state.audioSilentStallSince = now;
            } else if (now - state.audioSilentStallSince >= 5500) {
              state.audioSilentStallSince = 0;
              triggerSilentAudioRetry();
              return true;
            }
          }
        } else {
          state.audioSilentStallSince = 0;
        }

        var audioHasPlayableBuffer = Boolean(
          !audioEl.error &&
          !audioEl.seeking &&
          (
            (metrics.readyState >= 3 && metrics.ahead >= 0.12) ||
            metrics.readyState >= 4 ||
            (metrics.readyState >= 2 && metrics.ahead >= 0.25)
          )
        );

        if (audioHasPlayableBuffer) {
          state.audioFailSince = 0;
          state.audioLastBufTotal = metrics.total;
          state.audioLastBufEnd = metrics.activeEnd;
          state.audioLastReadyState = metrics.readyState;
          return false;
        }

        var madeProgress = Boolean(
          metrics.total > state.audioLastBufTotal + 0.02 ||
          metrics.activeEnd > state.audioLastBufEnd + 0.02 ||
          (metrics.readyState >= 2 && state.audioLastReadyState < 2)
        );

        if (madeProgress) {
          state.audioLastBufTotal = metrics.total;
          state.audioLastBufEnd = metrics.activeEnd;
          state.audioLastReadyState = metrics.readyState;
          state.audioFailSince = 0;
          return false;
        }

        if (metrics.total < state.audioLastBufTotal) {
          state.audioLastBufTotal = metrics.total;
          state.audioLastBufEnd = metrics.activeEnd;
        }
        if (metrics.readyState < state.audioLastReadyState) {
          state.audioLastReadyState = metrics.readyState;
        }

        if (!state.audioFailSince) {
          state.audioFailSince = now;
          return false;
        }

        var failElapsed = now - state.audioFailSince;
        var netState = audioEl.networkState;
        var thresholdMs = 8000;

        if (audioEl.error && audioEl.error.code !== 1) {
          thresholdMs = 350;
        } else if (netState === 3) {
          thresholdMs = 1500;
        } else if (netState === 0) {
          thresholdMs = 3000;
        } else if (netState === 1) {
          thresholdMs = isEffectivelyHidden() ? 6500 : 3200;
        } else if (netState === 2) {
          var videoFlowingCleanly = Boolean(
            !isVideoBypassed() &&
            !isEffectivelyHidden() &&
            videoEl.readyState >= 3 &&
            bufferMonitor.ahead(videoEl, nativeGetVTime()) >= 1.5
          );
          if (state.audioRetryCount > 0 && metrics.readyState === 0 && metrics.total === 0) {
            thresholdMs = 4500;
          } else if (videoFlowingCleanly && metrics.readyState === 0 && metrics.total === 0) {
            thresholdMs = 5500;
          } else {
            thresholdMs = 8000;
          }
        }

        if (failElapsed >= thresholdMs) {
          triggerSilentAudioRetry();
          return true;
        }
        return false;
      }

      function checkVideoBufferHealth(now) {
        if (window.Alabaster.testErrorActive || state.videoRetrying || state.audioRetrying || state.endedCompleted || isPlaybackCompleted()) {
          return false;
        }
        if (isVideoBypassed() || isEffectivelyHidden()) {
          state.videoFailSince = 0;
          state.videoSilentStallSince = 0;
          return false;
        }
        if (state.pendingBackgroundAutoplay) {
          state.videoFailSince = 0;
          state.videoSilentStallSince = 0;
          return false;
        }
        if (!state.wantPlaying && !state.userSeeking) {
          state.videoFailSince = 0;
          state.videoSilentStallSince = 0;
          return false;
        }
        if (nativeGetVEnded() || isStreamNearItsEnd(videoEl, true)) {
          state.videoFailSince = 0;
          state.videoSilentStallSince = 0;
          return false;
        }
        if (state.wakeSyncing || isTabWaking() || state.holdingVideoForSync) {
          state.videoSilentStallSince = 0;
          return false;
        }

        var vCurLive = nativeGetVTime() || 0;
        var vCheckTime = state.userSeeking ? state.seekTarget : (videoEl.readyState === 0 ? (state.savedMasterTime || 0) : vCurLive);
        var metrics = getVideoBufferMetrics(vCheckTime);
        var vPausedNow = nativeGetVPaused();

        if (!videoEl.error && !vPausedNow && !videoEl.seeking && videoEl.readyState >= 2) {
          if (Math.abs(vCurLive - state.videoLastAdvancedTime) >= 0.015) {
            state.videoLastAdvancedTime = vCurLive;
            state.videoFailSince = 0;
            state.videoSilentStallSince = 0;
            state.videoHealthyAdvanceTicks++;
            if (state.videoHealthyAdvanceTicks >= 8) {
              state.videoRetryCount = 0;
              state.videoNeedsReloadOnPlay = false;
            }
          } else if (state.wantPlaying && !state.userSeeking && !state.buffering && !state.launchingPlay) {
            if (!state.videoSilentStallSince) {
              state.videoSilentStallSince = now;
            } else if (now - state.videoSilentStallSince >= 6500) {
              state.videoSilentStallSince = 0;
              triggerSilentVideoRetry();
              return true;
            }
          }
        } else {
          state.videoSilentStallSince = 0;
        }

        var videoHasPlayableBuffer = Boolean(
          !videoEl.error &&
          !videoEl.seeking &&
          (
            (metrics.readyState >= 3 && metrics.ahead >= 0.12) ||
            metrics.readyState >= 4 ||
            (metrics.readyState >= 2 && metrics.ahead >= 0.25)
          )
        );

        if (videoHasPlayableBuffer) {
          state.videoFailSince = 0;
          state.videoLastBufTotal = metrics.total;
          state.videoLastBufEnd = metrics.activeEnd;
          state.videoLastReadyState = metrics.readyState;
          return false;
        }

        var madeProgress = Boolean(
          metrics.total > state.videoLastBufTotal + 0.02 ||
          metrics.activeEnd > state.videoLastBufEnd + 0.02 ||
          (metrics.readyState >= 2 && state.videoLastReadyState < 2)
        );

        if (madeProgress) {
          state.videoLastBufTotal = metrics.total;
          state.videoLastBufEnd = metrics.activeEnd;
          state.videoLastReadyState = metrics.readyState;
          state.videoFailSince = 0;
          return false;
        }

        if (metrics.total < state.videoLastBufTotal) {
          state.videoLastBufTotal = metrics.total;
          state.videoLastBufEnd = metrics.activeEnd;
        }
        if (metrics.readyState < state.videoLastReadyState) {
          state.videoLastReadyState = metrics.readyState;
        }

        if (!state.videoFailSince) {
          state.videoFailSince = now;
          return false;
        }

        var failElapsed = now - state.videoFailSince;
        var netState = videoEl.networkState;
        var heavyBonus = isHeavyStream() ? 3000 : 0;
        var thresholdMs = 9500 + heavyBonus;

        if (videoEl.error && videoEl.error.code !== 1) {
          thresholdMs = 350;
        } else if (netState === 3) {
          thresholdMs = 1500;
        } else if (netState === 0) {
          thresholdMs = 3000;
        } else if (netState === 1) {
          thresholdMs = 3500 + (isHeavyStream() ? 1500 : 0);
        } else if (netState === 2) {
          var audioFlowingCleanly = Boolean(
            audioEl.readyState >= 3 &&
            bufferMonitor.ahead(audioEl, nativeGetATime()) >= 1.5
          );
          if (state.videoRetryCount > 0 && metrics.readyState === 0 && metrics.total === 0) {
            thresholdMs = 5000 + (isHeavyStream() ? 1500 : 0);
          } else if (audioFlowingCleanly && metrics.readyState === 0 && metrics.total === 0) {
            thresholdMs = 6000 + (isHeavyStream() ? 2000 : 0);
          } else {
            thresholdMs = 9500 + heavyBonus;
          }
        }

        if (failElapsed >= thresholdMs) {
          triggerSilentVideoRetry();
          return true;
        }
        return false;
      }

      function applyAudioOutputVolume() {
        state.audioFadeFactor = 1;
        var rawVVol = nativeGetVVol();
        var vVol = (typeof rawVVol === 'number' && !isNaN(rawVVol) && isFinite(rawVVol)) ? rawVVol : 1;
        var target = Math.max(0, Math.min(1, vVol));
        var curAVol = nativeGetAVol();
        if (Math.abs(curAVol - target) > 0.0005) {
          try { nativeSetAVol(target); } catch (_) {}
        }
        var vMuted = Boolean(nativeGetVMuted());
        if (Boolean(nativeGetAMuted()) !== vMuted) {
          try { nativeSetAMuted(vMuted); } catch (_) {}
        }
      }

      function clearAudioFadeTimer() {
        if (state.audioFadeTimer) {
          clearTimeout(state.audioFadeTimer);
          state.audioFadeTimer = 0;
        }
        state.audioFadingOut = false;
        state.audioFadeFactor = 1;
      }

      function prepareAudioSilentForPlay() {
        clearAudioFadeTimer();
        applyAudioOutputVolume();
      }

      function fadeAudioInSmoothly() {
        clearAudioFadeTimer();
        applyAudioOutputVolume();
      }

      function fadeOutAndPauseAudio(onComplete) {
        clearAudioFadeTimer();
        runInternal(function() {
          if (!nativeGetAPaused()) {
            try { nativeAudioPause(); } catch (_) {}
          }
        });
        applyAudioOutputVolume();
        if (typeof onComplete === 'function') onComplete();
      }

      audioEl.play = function() {
        if (state.internalDepth > 0) return nativeAudioPlay();
        return window.Promise ? Promise.resolve() : undefined;
      };

      audioEl.pause = function() {
        if (state.internalDepth > 0) return nativeAudioPause();
      };

      if (timeDesc && timeDesc.get && timeDesc.set) {
        Object.defineProperty(audioEl, 'currentTime', {
          configurable: true,
          enumerable: true,
          get: function() {
            return nativeGetATime();
          },
          set: function(val) {
            if (state.internalDepth > 0) {
              var target = Number(val);
              if (!isNaN(target)) nativeSetATime(target);
            }
          }
        });
      }

      if (volDesc && volDesc.get && volDesc.set) {
        Object.defineProperty(audioEl, 'volume', {
          configurable: true,
          enumerable: true,
          get: function() {
            return nativeGetAVol();
          },
          set: function(val) {
            if (state.internalDepth > 0) {
              var target = Number(val);
              if (!isNaN(target) && isFinite(target)) {
                nativeSetAVol(Math.max(0, Math.min(1, target)));
              }
              return;
            }
            applyAudioOutputVolume();
          }
        });
      }

      if (mutedDesc && mutedDesc.get && mutedDesc.set) {
        Object.defineProperty(audioEl, 'muted', {
          configurable: true,
          enumerable: true,
          get: function() {
            return nativeGetAMuted();
          },
          set: function(val) {
            if (state.internalDepth > 0) {
              nativeSetAMuted(Boolean(val));
              return;
            }
            applyAudioOutputVolume();
          }
        });
      }

      applyAudioOutputVolume();

      Object.defineProperty(videoEl, 'loop', {
        configurable: true,
        enumerable: true,
        get: function() {
          return Boolean(state.loopEnabled);
        },
        set: function(val) {
          state.loopEnabled = Boolean(val);
          if (nativeSetVLoop) nativeSetVLoop(false);
          if (nativeSetALoop) nativeSetALoop(false);
        }
      });

      videoEl.setAttribute = function(name, value) {
        var lowerName = String(name).toLowerCase();
        if (lowerName === 'loop') {
          state.loopEnabled = true;
          if (nativeSetVLoop) nativeSetVLoop(false);
          if (nativeSetALoop) nativeSetALoop(false);
          return;
        }
        if (lowerName === 'autoplay' && window.Alabaster._awaitingManualStart) {
          return;
        }
        return origSetAttr(name, value);
      };

      videoEl.removeAttribute = function(name) {
        if (String(name).toLowerCase() === 'loop') {
          state.loopEnabled = false;
          if (nativeSetVLoop) nativeSetVLoop(false);
          if (nativeSetALoop) nativeSetALoop(false);
          return origRemoveAttr(name);
        }
        return origRemoveAttr(name);
      };

      videoEl.hasAttribute = function(name) {
        if (String(name).toLowerCase() === 'loop') {
          return Boolean(state.loopEnabled);
        }
        return origHasAttr(name);
      };

      videoEl.getAttribute = function(name) {
        if (String(name).toLowerCase() === 'loop') {
          return state.loopEnabled ? '' : null;
        }
        return origGetAttr(name);
      };

      function isLoopActive() {
        return Boolean(state.loopEnabled || (typeof player.loop === 'function' && player.loop()));
      }

      function getTargetPlaybackRate() {
        return (typeof window.Alabaster._targetPlaybackRate === 'number' && window.Alabaster._targetPlaybackRate > 0)
          ? window.Alabaster._targetPlaybackRate
          : (videoEl.playbackRate || player.playbackRate() || 1);
      }

      function clearRateTransitionTimer() {
        if (state.rateTransitionTimer) {
          clearTimeout(state.rateTransitionTimer);
          state.rateTransitionTimer = 0;
        }
      }

      window.Alabaster._setSyncedPlaybackRate = function(rateVal) {
        var clamped = Math.max(0.25, Math.min(2, Math.round(Number(rateVal) * 20) / 20));
        clearRateTransitionTimer();
        window.Alabaster._targetPlaybackRate = clamped;
        window.Alabaster._rateChangeGraceUntil = compat.now() + 220;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        videoEl.defaultPlaybackRate = clamped;
        audioEl.defaultPlaybackRate = clamped;
        audioEl.playbackRate = clamped;
        videoEl.playbackRate = clamped;
        if (player.cache_) player.cache_.lastPlaybackRate = clamped;
        if (typeof player.playbackRate === 'function' && player.playbackRate() !== clamped) {
          player.playbackRate(clamped);
        }
      };

      function isInPiP() {
        return Boolean(
          document.pictureInPictureElement === videoEl ||
          videoEl.webkitPresentationMode === 'picture-in-picture'
        );
      }

      function isEffectivelyHidden() {
        return Boolean(state.hidden && !isInPiP());
      }

      function canPlayBackgroundAudioOnly() {
        return Boolean(isEffectivelyHidden() && state.bgAudioAllowed);
      }

      function isVideoReadyForBackground(targetTime) {
        if (isVideoBypassed()) return true;
        if (state.videoRetrying || state.videoNeedsReloadOnPlay || videoEl.error) return false;
        if (videoEl.seeking) return false;
        if (nativeGetVEnded()) return true;
        if (videoEl.readyState < 2) return false;
        if (!videoEl.buffered || videoEl.buffered.length === 0) return false;
        var vCur = nativeGetVTime() || 0;
        var checkTime = targetTime !== undefined ? targetTime : (state.userSeeking ? state.seekTarget : getMasterAnchorTime());
        if (bufferMonitor.isNearEnd(videoEl, checkTime)) {
          return Math.abs(vCur - checkTime) <= 0.5 || bufferMonitor.isTimeBuffered(videoEl, checkTime, 0.05);
        }
        if (videoEl.readyState < 3) return false;
        var neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
        var vLeadAtCheck = bufferMonitor.aheadAt(videoEl, checkTime);
        return vLeadAtCheck >= neededLead;
      }

      function getAuthoritativeDuration() {
        var vDur = nativeGetVDur ? nativeGetVDur() : NaN;
        var aDur = nativeGetADur ? nativeGetADur() : audioEl.duration;
        var hasV = typeof vDur === 'number' && !isNaN(vDur) && isFinite(vDur) && vDur > 0;
        var hasA = typeof aDur === 'number' && !isNaN(aDur) && isFinite(aDur) && aDur > 0;
        if (hasV && hasA) {
          state.savedDuration = Math.max(vDur, aDur);
          return state.savedDuration;
        }
        if (hasV) {
          state.savedDuration = vDur;
          return vDur;
        }
        if (hasA) {
          state.savedDuration = aDur;
          return aDur;
        }
        return state.savedDuration > 0 ? state.savedDuration : NaN;
      }

      if (durDesc && durDesc.get) {
        Object.defineProperty(videoEl, 'duration', {
          configurable: true,
          enumerable: true,
          get: function() {
            return getAuthoritativeDuration();
          }
        });
      }

      var bufferPctEl = null;
      if (rootEl) {
        bufferPctEl = rootEl.querySelector('.vjs-buffer-percentage');
        if (!bufferPctEl) {
          bufferPctEl = document.createElement('div');
          bufferPctEl.className = 'vjs-buffer-percentage';
          bufferPctEl.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%, -50%);color:#fff;font-size:14px;font-weight:bold;z-index:41;display:none;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,0.8);font-family:sans-serif;';
          rootEl.appendChild(bufferPctEl);
        }
      }

      SetAlabasterUI(player, function() {
        var resumePos = state.savedMasterTime || 0;
        unlockManualStart();
        clearAudioRetryState();
        clearVideoRetryState();
        clearVjsErrorState();
        state.errorCount = 0;
        state.audioRetryCount = 0;
        state.videoRetryCount = 0;
        state.audioNeedsReloadOnPlay = false;
        state.videoNeedsReloadOnPlay = false;
        SyncLevel.error = null;
        if (window.Alabaster._hideErrorUI) window.Alabaster._hideErrorUI();
        state.startupShieldUntil = compat.now() + config.startupProtectionMs;
        runInternal(function() {
          restoreVideoSourcesOnly();
          videoEl.load();
          compat.lockPitch(videoEl);
          restoreAudioSourcesOnly();
          audioEl.load();
          compat.lockPitch(audioEl);
          if (resumePos > 0.1) {
            state.internalVideoSeeking = true;
            state.internalAudioSeeking = true;
            state.internalVSeekUntil = compat.now() + 1200;
            state.internalASeekUntil = compat.now() + 1200;
            nativeSetVTime(resumePos);
            nativeSetATime(resumePos);
          }
        });
        resetAudioHealthBaseline(resumePos);
        resetVideoHealthBaseline(resumePos);
        videoEl.play();
      });

      window.Alabaster._onPlayOverlayClick = function() {
        state.hasUserGesture = true;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
        unlockManualStart();
        hidePlayOverlay();
        try {
          var ctx = window.audioCtx || window.audioContext || window._alabasterAudioCtx || (window.Alabaster && window.Alabaster.audioCtx);
          if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            ctx.resume().catch(function() {});
          }
        } catch (_) {}
        videoEl.play();
      };

      function isLongVideo() {
        var dur = getAuthoritativeDuration() || 0;
        return Boolean(dur && isFinite(dur) && dur >= config.longVideoThresholdSec);
      }

      function isUltraLongVideo() {
        var dur = getAuthoritativeDuration() || 0;
        return Boolean(dur && isFinite(dur) && dur >= config.ultraLongVideoThresholdSec);
      }

      function isHighResVideo() {
        var vw = videoEl.videoWidth || 0;
        var vh = videoEl.videoHeight || 0;
        if (vw >= 1920 || vh >= 1080) return true;
        var qLower = qua.toLowerCase();
        return qLower.indexOf('2160') !== -1 || qLower.indexOf('1440') !== -1 || qLower.indexOf('4k') !== -1 || qLower.indexOf('2k') !== -1 || qLower.indexOf('hd2160') !== -1 || qLower.indexOf('hd1440') !== -1 || qLower.indexOf('1080') !== -1;
      }

      function isHeavyStream() {
        return isHighResVideo() || isLongVideo();
      }

      function getMinPlayBuffer() {
        if (isHighResVideo()) return config.highResMinPlayBuffer;
        if (!state.hasStartedPlayback && !state.buffering) {
          return config.minPlayBuffer;
        }
        if (isUltraLongVideo()) return config.ultraLongMinPlayBuffer;
        if (isLongVideo()) return config.longMinPlayBuffer;
        return config.minPlayBuffer;
      }

      function getMinResumeBuffer() {
        if (isUltraLongVideo()) return config.ultraLongMinResumeBuffer;
        if (isHighResVideo()) return config.highResMinResumeBuffer;
        if (isLongVideo()) return config.longMinResumeBuffer;
        return config.minResumeBuffer;
      }

      function getRequiredAudioBuffer(baseLead) {
        return Math.min(baseLead, 0.65);
      }

      function getSeekTimeout() {
        if (isHighResVideo()) return config.highResSeekTimeoutMs;
        if (isLongVideo()) return config.longSeekTimeoutMs;
        return config.seekTimeoutMs;
      }

      function getDriftTolerance() {
        return isHeavyStream() ? config.heavyDriftTolerance : config.driftTolerance;
      }

      function isVideoBypassed() {
        return Boolean(window.Alabaster.audioOnly);
      }

      function isTabWaking() {
        return compat.now() < state.tabWakeUntil;
      }

      function isLiveSnapping() {
        return compat.now() < state.liveSnapUntil;
      }

      function isInPlayGrace() {
        return compat.now() < state.playGraceUntil;
      }

      function isInStartupProtection() {
        return compat.now() < state.startupShieldUntil;
      }

      function hasExplicitUserPauseIntent() {
        return Boolean(window.Alabaster._forceUserPause) || compat.now() < state.explicitPauseTokenUntil;
      }

      function canAcceptLiveAudioAdvance(aCur) {
        if (typeof aCur !== 'number' || isNaN(aCur) || !isFinite(aCur) || aCur <= 0.02) return false;
        if (state.userSeeking || audioEl.seeking) return false;
        var sinceSeekMs = compat.now() - state.lastSeekAt;
        if (sinceSeekMs < 2000) {
          var curRate = Math.max(1, Number(getTargetPlaybackRate()) || 1);
          var maxAllowedFromSeek = ((sinceSeekMs / 1000) * curRate * 2.0) + 2.0;
          if (aCur < state.seekTarget - 0.5 || aCur > state.seekTarget + maxAllowedFromSeek) {
            return false;
          }
        }
        if (aCur < state.savedMasterTime - 0.05) return false;
        return true;
      }

      function isStreamNearItsEnd(media, isVideo) {
        if (!media) return false;
        if (isVideo ? nativeGetVEnded() : media.ended) return true;
        var cur = isVideo ? nativeGetVTime() : nativeGetATime();
        var rawDur = isVideo ? (nativeGetVDur ? nativeGetVDur() : 0) : (nativeGetADur ? nativeGetADur() : media.duration);
        var authDur = getAuthoritativeDuration() || 0;
        var dur = (typeof rawDur === 'number' && !isNaN(rawDur) && isFinite(rawDur) && rawDur > 0) ? rawDur : authDur;
        if (!dur || !isFinite(dur) || dur <= 0) return false;
        if (dur - cur <= config.endTolerance) return true;
        if (dur - cur <= 2.2 && bufferMonitor.aheadAt(media, cur) + cur >= dur - 0.3) return true;
        return false;
      }

      function isPlaybackCompleted() {
        if (state.userSeeking) return false;
        if (state.endedCompleted) return true;
        var vEnded = nativeGetVEnded();
        var aEnded = Boolean(audioEl.ended);
        if (isVideoBypassed() || canPlayBackgroundAudioOnly()) {
          return aEnded;
        }
        return vEnded && aEnded;
      }

      function runInternal(action) {
        state.internalDepth++;
        try {
          return action();
        } finally {
          state.internalDepth--;
        }
      }

      function cancelVideoHold() {
        state.holdingVideoForSync = false;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        if (state.holdTimer) {
          clearTimeout(state.holdTimer);
          state.holdTimer = 0;
        }
      }

      function clearLaunchPoll() {
        if (state.launchPollTimer) {
          clearTimeout(state.launchPollTimer);
          state.launchPollTimer = 0;
        }
        if (state.launchRvfId && typeof videoEl.cancelVideoFrameCallback === 'function') {
          try { videoEl.cancelVideoFrameCallback(state.launchRvfId); } catch (_) {}
          state.launchRvfId = 0;
        }
      }

      function cancelWakeSync() {
        state.wakeSyncing = false;
        if (state.cancelWakeSync) {
          var cancel = state.cancelWakeSync;
          state.cancelWakeSync = null;
          cancel();
        }
      }

      function clearWakeFrameCheck() {
        if (state.wakeFrameTimer) {
          clearTimeout(state.wakeFrameTimer);
          state.wakeFrameTimer = 0;
        }
        if (state.wakeFrameRvfId && typeof videoEl.cancelVideoFrameCallback === 'function') {
          try { videoEl.cancelVideoFrameCallback(state.wakeFrameRvfId); } catch (_) {}
          state.wakeFrameRvfId = 0;
        }
      }

      function verifyPostWakeFramePaint() {
        clearWakeFrameCheck();
        if (isEffectivelyHidden() || !state.wantPlaying || isVideoBypassed() || state.userSeeking || state.videoRetrying || state.buffering || state.holdingVideoForSync || state.wakeSyncing) return;
        var checkSeq = state.sequence;
        var vStart = nativeGetVTime();
        state.wakeFrameTimer = setTimeout(function() {
          state.wakeFrameTimer = 0;
          if (checkSeq !== state.sequence || isEffectivelyHidden() || !state.wantPlaying || isVideoBypassed() || state.userSeeking || state.videoRetrying || state.buffering || state.holdingVideoForSync || state.launchingPlay || state.wakeSyncing || nativeGetAPaused() || videoEl.seeking || isStreamNearItsEnd(videoEl, true)) {
            return;
          }
          if (videoEl.readyState === 0) {
            reprimeEvictedVideo(nativeGetATime(), true);
          } else if (nativeGetVPaused() && !nativeGetVEnded() && videoEl.readyState >= 2) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          } else if (!nativeGetVPaused() && !nativeGetVEnded() && Math.abs(nativeGetVTime() - vStart) < 0.001 && Math.abs(nativeGetATime() - nativeGetVTime()) > 0.12 * getTargetPlaybackRate()) {
            resyncVideoToLiveAudioOnWake(0);
          }
        }, 260);
      }

      function scheduleWakeHoldResume(deltaSec, baseRate) {
        var holdMs = Math.max(8, Math.min(350, Math.round(((deltaSec / baseRate) * 1000) - 10)));
        cancelVideoHold();
        state.holdingVideoForSync = true;
        state.tabWakeUntil = compat.now() + holdMs + 250;
        player.removeClass('vjs-waiting');
        player.removeClass('vjs-seeking');
        var holdSeq = state.sequence;
        state.holdTimer = setTimeout(function() {
          state.holdTimer = 0;
          if (holdSeq !== state.sequence || !state.holdingVideoForSync) return;
          state.holdingVideoForSync = false;
          state.tabWakeUntil = 0;
          state.liveSnapUntil = 0;
          if (!state.wantPlaying || isEffectivelyHidden() || isVideoBypassed() || state.userSeeking || state.videoRetrying || state.buffering) {
            return;
          }
          if (isPlaybackCompleted() || audioEl.ended) {
            onStreamEnded();
            return;
          }
          var resumeNow = compat.now();
          var vRes = nativeGetVTime();
          var aRes = nativeGetATime();
          state.playGraceUntil = resumeNow + 500;
          state.steadyPlaybackSince = resumeNow + 180;
          state.lastCorrectionAt = resumeNow;
          state.lastRawVSample = vRes;
          state.lastRawVSampleAt = resumeNow;
          state.avPipelineBias = vRes - aRes;
          if (nativeGetVPaused() && !nativeGetVEnded()) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          verifyPostWakeFramePaint();
        }, holdMs);
      }

      function resyncVideoToLiveAudioOnWake(attempt, prevSeekSec) {
        cancelWakeSync();
        clearWakeFrameCheck();
        if (!state.wantPlaying || isEffectivelyHidden() || isVideoBypassed() || state.userSeeking || state.videoRetrying || isPlaybackCompleted()) {
          return;
        }
        if (audioEl.ended) {
          onStreamEnded();
          return;
        }
        if (nativeGetAPaused() || state.audioStarting || audioEl.seeking || audioEl.readyState < 2) {
          syncPlaybackState();
          return;
        }
        if (videoEl.readyState === 0) {
          state.tabWakeUntil = compat.now() + 2400;
          reprimeEvictedVideo(nativeGetATime(), true);
          return;
        }

        var tryNum = attempt || 0;
        var aNow = nativeGetATime();
        var vNow = nativeGetVTime();
        var baseRate = getTargetPlaybackRate();
        var dur = getAuthoritativeDuration() || 0;
        var minWakeBuf = isStreamNearItsEnd(videoEl, true) ? 0 : Math.min(0.25, getMinPlayBuffer());

        if (Math.abs(vNow - aNow) <= 0.028 * baseRate && videoEl.readyState >= 2 && !videoEl.seeking && bufferMonitor.ahead(videoEl, vNow) >= minWakeBuf) {
          state.lastHiddenDurationMs = 0;
          state.tabWakeUntil = 0;
          state.liveSnapUntil = 0;
          state.playGraceUntil = compat.now() + 450;
          state.steadyPlaybackSince = compat.now() + 180;
          state.lastCorrectionAt = compat.now();
          state.lastRawVSample = vNow;
          state.lastRawVSampleAt = compat.now();
          state.avPipelineBias = vNow - aNow;
          player.removeClass('vjs-waiting');
          player.removeClass('vjs-seeking');
          if (nativeGetVPaused() && !nativeGetVEnded()) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          verifyPostWakeFramePaint();
          return;
        }

        if (vNow > aNow + 0.028 * baseRate && vNow - aNow <= 0.35 * baseRate && videoEl.readyState >= 2 && !videoEl.seeking && bufferMonitor.ahead(videoEl, vNow) >= minWakeBuf) {
          state.lastHiddenDurationMs = 0;
          pauseVideoOnly();
          scheduleWakeHoldResume(vNow - aNow, baseRate);
          return;
        }

        var isColdWake = Boolean(state.lastHiddenDurationMs > 10000 || state.lastRawVSample < 0);
        state.lastHiddenDurationMs = 0;

        var minEst = isHighResVideo() ? (isColdWake ? 0.14 : 0.08) : (isColdWake ? 0.10 : 0.04);
        var baseLead = (typeof prevSeekSec === 'number' && prevSeekSec > 0)
          ? Math.min(0.65, Math.max(minEst, prevSeekSec + 0.05))
          : Math.min(0.38, Math.max(minEst, state.avgVideoSeekSec + (isColdWake ? 0.045 : 0.025)));
        var leadSec = baseLead * baseRate;
        var dest = aNow + leadSec;
        if (dur > 0 && isFinite(dur) && dest >= dur - 0.06) {
          dest = Math.max(0, dur - 0.06);
        }

        var hasVideoBufferAtDest = bufferMonitor.isTimeBuffered(videoEl, dest, 0.12);
        var hasVideoBufferAtAudio = hasVideoBufferAtDest || bufferMonitor.isTimeBuffered(videoEl, aNow, 0.15);
        if (!hasVideoBufferAtAudio && !isStreamNearItsEnd(videoEl, true)) {
          state.tabWakeUntil = 0;
          state.liveSnapUntil = 0;
          freezeBothStreams();
          setBufferSpinner(true);
          seekVideoAndWait(aNow, function() {
            syncPlaybackState();
          });
          return;
        }
        if (!hasVideoBufferAtDest && !isStreamNearItsEnd(videoEl, true)) {
          dest = aNow;
        }

        state.wakeSyncing = true;
        var wakeSeq = state.sequence;
        var seekStartedAt = compat.now();
        var seekWin = Math.min(1800, getSeekTimeout());
        state.tabWakeUntil = seekStartedAt + seekWin + 400;
        pauseVideoOnly();
        setVideoTimeInternally(dest);
        player.removeClass('vjs-waiting');
        player.removeClass('vjs-seeking');

        state.cancelWakeSync = compat.onSeekSettled(videoEl, function() {
          state.cancelWakeSync = null;
          if (wakeSeq !== state.sequence) return;
          state.wakeSyncing = false;
          state.internalVideoSeeking = false;
          if (!state.userSeeking && !state.buffering) {
            player.removeClass('vjs-seeking');
            player.removeClass('vjs-waiting');
          }
          if (!state.wantPlaying || isEffectivelyHidden() || isVideoBypassed() || state.userSeeking || state.videoRetrying) {
            return;
          }
          if (isPlaybackCompleted() || audioEl.ended) {
            onStreamEnded();
            return;
          }
          if (nativeGetAPaused() || audioEl.seeking) {
            syncPlaybackState();
            return;
          }

          var actualSeekSec = (compat.now() - seekStartedAt) / 1000;
          if (actualSeekSec > 0.005 && actualSeekSec < 0.8) {
            state.avgVideoSeekSec = Math.max(0.025, Math.min(0.45, state.avgVideoSeekSec * 0.4 + actualSeekSec * 0.6));
          }

          var aAfter = nativeGetATime();
          var vAfter = nativeGetVTime();
          var delta = vAfter - aAfter;
          var hasFutureFrames = videoEl.readyState >= 2 && (bufferMonitor.ahead(videoEl, vAfter) >= 0.08 || isStreamNearItsEnd(videoEl, true));

          if (!hasFutureFrames) {
            state.tabWakeUntil = 0;
            state.liveSnapUntil = 0;
            setBufferSpinner(true);
            freezeBothStreams();
            seekVideoAndWait(aAfter, function() {
              syncPlaybackState();
            });
            return;
          }

          if (delta < -0.052 * baseRate) {
            var nextLead = Math.min(0.65, Math.max(minEst, actualSeekSec + 0.05)) * baseRate;
            if (tryNum < 1 && actualSeekSec < 0.35 && bufferMonitor.isTimeBuffered(videoEl, aAfter + nextLead, 0.12)) {
              resyncVideoToLiveAudioOnWake(tryNum + 1, actualSeekSec);
              return;
            }
            if (bufferMonitor.isTimeBuffered(audioEl, vAfter, 0.10)) {
              setAudioTimeInternally(vAfter);
              aAfter = vAfter;
              delta = 0;
            }
          }

          if (delta > 0.024 * baseRate && delta <= 0.42 * baseRate && !nativeGetAPaused() && !audioEl.ended) {
            scheduleWakeHoldResume(delta, baseRate);
            return;
          }

          state.tabWakeUntil = 0;
          state.liveSnapUntil = 0;
          state.playGraceUntil = compat.now() + 500;
          state.steadyPlaybackSince = compat.now() + 180;
          state.lastCorrectionAt = compat.now();
          state.lastRawVSample = vAfter;
          state.lastRawVSampleAt = compat.now();
          state.avPipelineBias = vAfter - aAfter;
          if (nativeGetVPaused() && !nativeGetVEnded()) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          verifyPostWakeFramePaint();
        }, seekWin, nativeGetVTime, dest);
      }

      function reprimeEvictedVideo(targetTime, force) {
        if (state.videoRetrying) return;
        var now = compat.now();
        if (!force && now - state.reprimingVideoAt < 1800) return;
        state.reprimingVideoAt = now;
        state.internalVSeekUntil = now + 2000;
        var seekDest = Math.max(0, Number(targetTime !== undefined ? targetTime : getMasterAnchorTime()) || 0);
        runInternal(function() {
          if (state.reprimeMetaHandler) {
            videoEl.removeEventListener('loadedmetadata', state.reprimeMetaHandler, false);
            videoEl.removeEventListener('loadeddata', state.reprimeMetaHandler, false);
            videoEl.removeEventListener('canplay', state.reprimeMetaHandler, false);
            state.reprimeMetaHandler = null;
          }
          if (!canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
            videoEl.preload = 'auto';
          }
          try {
            if (videoEl.networkState === 0 || videoEl.networkState === 3 || (videoEl.readyState === 0 && (force || (videoEl.networkState !== 2 && !videoEl.seeking)))) {
              videoEl.load();
            }
          } catch (_) {}
          var onMeta = function() {
            videoEl.removeEventListener('loadedmetadata', onMeta, false);
            videoEl.removeEventListener('loadeddata', onMeta, false);
            videoEl.removeEventListener('canplay', onMeta, false);
            if (state.reprimeMetaHandler === onMeta) {
              state.reprimeMetaHandler = null;
            }
            if (state.videoRetrying) return;
            if (state.userSeeking) {
              setVideoTimeInternally(state.seekTarget);
              completeUserSeek();
              return;
            }
            var latestTarget = (!nativeGetAPaused() && nativeGetATime() > 0.05) ? nativeGetATime() : (getMasterAnchorTime() || seekDest);
            if (!state.wantPlaying) {
              if (latestTarget > 0.05) {
                setVideoTimeInternally(latestTarget);
              }
              return;
            }
            if (canPlayBackgroundAudioOnly() || isVideoBypassed()) {
              return;
            }
            if (isEffectivelyHidden()) {
              if (latestTarget > 0.05 && Math.abs(nativeGetVTime() - latestTarget) > 0.05) {
                setVideoTimeInternally(latestTarget);
              }
              syncPlaybackState();
              return;
            }
            if (!nativeGetAPaused() && !state.audioStarting) {
              resyncVideoToLiveAudioOnWake(0);
            } else if (latestTarget > 0.05 && Math.abs(nativeGetVTime() - latestTarget) > 0.05) {
              seekVideoAndWait(latestTarget, function() {
                syncPlaybackState();
              });
            } else {
              syncPlaybackState();
            }
          };
          if (videoEl.readyState >= 1) {
            onMeta();
          } else {
            state.reprimeMetaHandler = onMeta;
            videoEl.addEventListener('loadedmetadata', onMeta, false);
            videoEl.addEventListener('loadeddata', onMeta, false);
            videoEl.addEventListener('canplay', onMeta, false);
          }
        });
      }

      function setVideoTimeInternally(seconds) {
        if (state.videoRetrying) return;
        var dur = getAuthoritativeDuration() || 0;
        var dest = Math.max(0, Number(seconds) || 0);
        if (dur > 0 && isFinite(dur) && dest > dur) {
          dest = Math.max(0, dur - 0.05);
        }
        state.internalVideoSeeking = true;
        state.internalVSeekUntil = compat.now() + 1400;
        state.steadyPlaybackSince = 0;
        runInternal(function() {
          if (videoEl.readyState === 0 && dest > 0.05 && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
            reprimeEvictedVideo(dest, true);
            return;
          }
          try { nativeSetVTime(dest); } catch (_) {}
        });
      }

      function setAudioTimeInternally(seconds) {
        var dur = getAuthoritativeDuration() || 0;
        var dest = Math.max(0, Number(seconds) || 0);
        if (dur > 0 && isFinite(dur) && dest > dur) {
          dest = Math.max(0, dur - 0.05);
        }
        state.internalAudioSeeking = true;
        state.internalASeekUntil = compat.now() + 1400;
        state.savedMasterTime = dest;
        runInternal(function() {
          try { nativeSetATime(dest); } catch (_) {}
        });
      }

      function pauseVideoOnly() {
        runInternal(function() {
          if (!nativeGetVPaused()) {
            try { nativeVideoPause(); } catch (_) {}
          }
        });
      }

      function pauseAudioOnly(useFade) {
        state.audioStarting = false;
        if (useFade) {
          fadeOutAndPauseAudio();
          return;
        }
        clearAudioFadeTimer();
        state.audioFadeFactor = 1;
        runInternal(function() {
          if (!nativeGetAPaused()) {
            try { nativeAudioPause(); } catch (_) {}
          }
        });
        applyAudioOutputVolume();
      }

      function holdVideoUntilAudioCatchesUp(customMinLead, verifyWakeOnResume) {
        if (state.holdingVideoForSync || state.wakeSyncing || !state.wantPlaying || state.userSeeking || state.buffering || state.videoRetrying || isVideoBypassed() || isEffectivelyHidden()) return;
        if (nativeGetVPaused() && !nativeGetVEnded()) {
          runInternal(function() { compat.safePlay(nativeVideoPlay); });
        }
        state.lastRawVSample = nativeGetVTime();
        state.lastRawVSampleAt = compat.now();
        state.avPipelineBias = state.lastRawVSample - nativeGetATime();
        if (verifyWakeOnResume) {
          verifyPostWakeFramePaint();
        }
      }

      function seekVideoAndWait(targetSeconds, callback) {
        clearWatchdog();
        clearPendingWait();
        if (state.videoRetrying) return;
        var dest = Math.max(0, Number(targetSeconds) || 0);
        if (videoEl.readyState === 0 && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
          reprimeEvictedVideo(dest, true);
          return;
        }
        setVideoTimeInternally(dest);
        state.cancelSeekWait = compat.onSeekSettled(videoEl, function() {
          state.cancelSeekWait = null;
          state.internalVideoSeeking = false;
          if (Math.abs(nativeGetVTime() - dest) <= 0.12) {
            state.alignedForAnchor = dest;
          }
          callback();
        }, getSeekTimeout(), nativeGetVTime, dest);
      }

      function seekAudioAndWait(targetSeconds, callback) {
        clearWatchdog();
        clearPendingWait();
        var dest = Math.max(0, Number(targetSeconds) || 0);
        setAudioTimeInternally(dest);
        state.cancelSeekWait = compat.onSeekSettled(audioEl, function() {
          state.cancelSeekWait = null;
          state.internalAudioSeeking = false;
          callback();
        }, getSeekTimeout(), nativeGetATime, dest);
      }

      function waitVideoSettled(callback) {
        return compat.onSeekSettled(videoEl, callback, getSeekTimeout(), nativeGetVTime);
      }

      function waitAudioSettled(callback) {
        return compat.onSeekSettled(audioEl, callback, getSeekTimeout(), nativeGetATime);
      }

      function applyBlockedAutoplayPauseState() {
        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(true);
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        clearAudioFadeTimer();
        state.audioFadeFactor = 1;
        state.wantPlaying = false;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
        state.awaitingGestureUnlock = false;
        state.startupShieldUntil = 0;
        state.playGraceUntil = 0;
        state.launchingPlay = false;
        state.audioStarting = false;
        state.audioWakeRetryCount = 0;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;
        setBufferSpinner(false);
        clearWatchdog();
        clearPendingWait();
        freezeBothStreams({ alignToAnchor: true });
        if (!state.hasStartedPlayback && state.savedMasterTime < 0.25) {
          runInternal(function() {
            try { nativeSetVTime(0); } catch (_) {}
            try { nativeSetATime(0); } catch (_) {}
          });
          state.savedMasterTime = 0;
        }
        shield.deactivate();
        if (!state.hasStartedPlayback) {
          window.Alabaster._awaitingManualStart = true;
          player.removeClass('vjs-has-started');
          showPlayOverlay();
        }
        markPlayerPausedUI(player);
        runInternal(function() {
          player.trigger('pause');
        });
        if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused';
      }

      function getMasterAnchorTime() {
        if (state.userSeeking) return state.seekTarget;
        if (state.endedCompleted && state.endedAtTime > 0) return state.endedAtTime;
        var aCur = nativeGetATime();
        var vCur = nativeGetVTime();
        if (audioEl.ended && !nativeGetVEnded() && !isVideoBypassed() && !isEffectivelyHidden() && typeof vCur === 'number' && !isNaN(vCur) && isFinite(vCur)) {
          var tailCur = Math.max(aCur || 0, vCur);
          if (tailCur > state.savedMasterTime) state.savedMasterTime = tailCur;
          return tailCur;
        }
        if (typeof aCur === 'number' && !isNaN(aCur) && isFinite(aCur)) {
          if (!nativeGetAPaused() || aCur > 0.02) {
            if (state.wantPlaying && canAcceptLiveAudioAdvance(aCur)) {
              state.savedMasterTime = aCur;
            }
            return state.savedMasterTime;
          }
          if (!audioEl.seeking && audioEl.readyState >= 1 && state.savedMasterTime < 0.25 && compat.now() - state.lastSeekAt >= 1400) {
            return aCur;
          }
        }
        if (state.savedMasterTime > 0.02 || compat.now() - state.lastSeekAt < 1400) {
          return state.savedMasterTime;
        }
        return (typeof aCur === 'number' && !isNaN(aCur)) ? aCur : (vCur || 0);
      }

      if (timeDesc && timeDesc.get && timeDesc.set) {
        Object.defineProperty(videoEl, 'currentTime', {
          configurable: true,
          enumerable: true,
          get: function() {
            if (state.userSeeking) return state.seekTarget;
            if (state.endedCompleted && state.endedAtTime > 0) return state.endedAtTime;
            if (state.buffering && state.frozenDisplayTime >= 0 && state.bufferStartTime > 0) return state.frozenDisplayTime;
            var master = getMasterAnchorTime();
            if (state.wantPlaying || state.wakeSyncing || isEffectivelyHidden() || isTabWaking() || isVideoBypassed() || compat.now() - state.lastSeekAt < 1400) {
              return master;
            }
            return master > 0.02 ? master : nativeGetVTime();
          },
          set: function(val) {
            var target = Number(val);
            if (isNaN(target)) return;
            if (state.internalDepth > 0) {
              nativeSetVTime(target);
              return;
            }
            beginExternalUserSeek(target);
          }
        });
      }

      if (pausedDesc && pausedDesc.get) {
        Object.defineProperty(videoEl, 'paused', {
          configurable: true,
          enumerable: true,
          get: function() {
            return !state.wantPlaying;
          }
        });
      }

      if (endedDesc && endedDesc.get) {
        Object.defineProperty(videoEl, 'ended', {
          configurable: true,
          enumerable: true,
          get: function() {
            return Boolean(state.endedCompleted);
          }
        });
      }

      window.Alabaster.onAudioOnlyChange = function(active) {
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        player[active ? 'addClass' : 'removeClass']('vjs-audio-only-mode');
        if (active) {
          stopBackgroundVideoWarming(true);
          videoEl.preload = 'metadata';
          clearPendingWait();
          clearWatchdog();
          setBufferSpinner(false);
          runInternal(function() {
            if (!nativeGetVPaused()) nativeVideoPause();
            if (state.wantPlaying && nativeGetAPaused() && !state.audioStarting && !state.audioRetrying) {
              prepareAudioSilentForPlay();
              var pAO = compat.safePlay(nativeAudioPlay);
              if (pAO && typeof pAO.then === 'function') {
                pAO.then(fadeAudioInSmoothly, function() {});
              } else {
                fadeAudioInSmoothly();
              }
            }
          });
        } else {
          if (!isEffectivelyHidden()) {
            state.bgAudioAllowed = false;
            videoEl.preload = 'auto';
          }
          if (isPlaybackCompleted()) {
            onStreamEnded();
            return;
          }
          if (state.wantPlaying && !isEffectivelyHidden() && state.videoNeedsReloadOnPlay && !state.videoRetrying && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
            state.videoNeedsReloadOnPlay = false;
            triggerSilentVideoRetry();
            return;
          }
          if (state.wantPlaying && !nativeGetAPaused() && !isEffectivelyHidden()) {
            resyncVideoToLiveAudioOnWake(0);
          } else if (state.wantPlaying) {
            syncPlaybackState();
          } else {
            var masterAO = getMasterAnchorTime();
            if (videoEl.readyState === 0 && masterAO > 0.05) {
              reprimeEvictedVideo(masterAO, true);
            } else if (videoEl.readyState >= 1 && Math.abs(nativeGetVTime() - masterAO) > 0.05) {
              setVideoTimeInternally(masterAO);
            }
          }
        }
      };

      function listen(target, eventNames, callback, useCapture) {
        var list = Array.isArray(eventNames) ? eventNames : [eventNames];
        var capture = Boolean(useCapture);
        for (var i = 0; i < list.length; i++) {
          target.addEventListener(list[i], callback, capture);
          registeredEvents.push({ target: target, type: list[i], fn: callback, capture: capture });
        }
      }

      function markExplicitUserPause(evt) {
        if (evt && !evt.isTrusted) return;
        state.explicitPauseTokenUntil = compat.now() + 650;
        state.startupShieldUntil = 0;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
      }

      if (rootEl) {
        listen(rootEl, ['pointerdown', 'touchstart', 'mousedown', 'click'], function(evt) {
          if (!evt || !evt.isTrusted) return;
          state.hasUserGesture = true;
          var path = evt.composedPath ? evt.composedPath() : [];
          if (!path.length && evt.target) {
            var curr = evt.target;
            while (curr) {
              path.push(curr);
              curr = curr.parentNode;
            }
          }
          for (var i = 0; i < path.length; i++) {
            var el = path[i];
            if (!el || !el.tagName) break;
            var className = typeof el.className === 'string' ? el.className : '';
            if (className.indexOf('vjs-big-play-button') !== -1) {
              if (!state.wantPlaying || (!state.hasStartedPlayback && nativeGetVPaused() && nativeGetAPaused())) {
                evt.preventDefault();
                evt.stopPropagation();
                state.initialAutoplayAttempt = false;
                unlockManualStart();
                videoEl.play();
              }
              break;
            }
            if (className.indexOf('vjs-play-control') !== -1) {
              if (state.wantPlaying) {
                markExplicitUserPause(evt);
              } else {
                state.initialAutoplayAttempt = false;
                unlockManualStart();
              }
              break;
            }
          }
        }, true);
      }

      listen(document, 'keydown', function(evt) {
        if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
        if (!evt || !evt.isTrusted) return;
        state.hasUserGesture = true;
        var activeTag = document.activeElement && document.activeElement.tagName ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag === 'input' || activeTag === 'textarea' || (document.activeElement && document.activeElement.isContentEditable)) {
          return;
        }
        if (isPlayPauseShortcutKey(evt)) {
          if (state.wantPlaying) {
            markExplicitUserPause(evt);
          } else {
            state.initialAutoplayAttempt = false;
            unlockManualStart();
          }
        }
      }, true);

      var unlockOnFirstGesture = function(evt) {
        if (!evt || !evt.isTrusted) return;
        state.hasUserGesture = true;
        state.initialAutoplayAttempt = false;
        if (state.wantPlaying) {
          shield.activate();
          try {
            var ctx = window.audioCtx || window.audioContext || window._alabasterAudioCtx || (window.Alabaster && window.Alabaster.audioCtx);
            if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
              ctx.resume().catch(function() {});
            }
          } catch (_) {}
        }
      };
      listen(document, ['pointerdown', 'touchstart', 'keydown'], unlockOnFirstGesture, true);

      function getAuthoritativeTime() {
        return getMasterAnchorTime();
      }

      function clearPendingWait() {
        if (state.cancelSeekWait) {
          var cancel = state.cancelSeekWait;
          state.cancelSeekWait = null;
          cancel();
        }
      }

      function clearWatchdog() {
        if (!state.watchdogTimer) return;
        clearTimeout(state.watchdogTimer);
        state.watchdogTimer = 0;
      }

      function setBufferSpinner(active) {
        var next = Boolean(active);
        if (next && !state.buffering) {
          state.frozenDisplayTime = getAuthoritativeTime();
          state.bufferStartTime = compat.now();
          state.steadyPlaybackSince = 0;
        } else if (!next) {
          state.frozenDisplayTime = 0;
          state.bufferStartTime = 0;
          if (window.Alabaster._hideLoopedIndicator) {
            window.Alabaster._hideLoopedIndicator();
          }
        }
        if (next && !canPlayBackgroundAudioOnly()) {
          state.bgAudioAllowed = false;
        }
        state.buffering = next;
        if (next) {
          player.addClass('vjs-waiting');
        } else {
          player.removeClass('vjs-waiting');
          player.removeClass('vjs-seeking');
          if (bufferPctEl) bufferPctEl.style.display = 'none';
        }
      }

      function alignStreamsWhilePaused() {
        if (state.wantPlaying || state.userSeeking || state.endedCompleted) return;
        runInternal(function() {
          var aAfterPause = nativeGetATime();
          var aAccept = canAcceptLiveAudioAdvance(aAfterPause) || (aAfterPause > state.savedMasterTime && aAfterPause <= state.savedMasterTime + 5.0);
          var aPausedTime = (audioEl.readyState >= 1 && !audioEl.seeking && aAccept) ? aAfterPause : state.savedMasterTime;
          if (aPausedTime >= 0) {
            state.savedMasterTime = aPausedTime;
            var vPausedTime = nativeGetVTime();
            if (!isVideoBypassed() && !isEffectivelyHidden() && !state.videoRetrying && videoEl.readyState >= 1 && !videoEl.seeking) {
              var vPauseDiff = Math.abs(vPausedTime - aPausedTime);
              if (vPauseDiff > 0.006 && vPauseDiff <= 0.25 && vPausedTime >= 0 && bufferMonitor.isTimeBuffered(audioEl, vPausedTime, 0.1)) {
                state.savedMasterTime = vPausedTime;
                state.internalAudioSeeking = true;
                state.internalASeekUntil = compat.now() + 1200;
                try { nativeSetATime(vPausedTime); } catch (_) {}
              } else if (vPauseDiff > 0.015) {
                state.internalVideoSeeking = true;
                state.internalVSeekUntil = compat.now() + 1200;
                try { nativeSetVTime(aPausedTime); } catch (_) {}
              }
            }
          }
        });
      }

      function freezeBothStreams(options) {
        var opts = options || {};
        stopBackgroundVideoWarming(true);
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        state.freezeToken++;
        state.sequence++;
        state.launchingPlay = false;
        state.audioStarting = false;
        state.isFrozen = true;
        state.liveSnapUntil = 0;
        state.tabWakeUntil = 0;
        state.playGraceUntil = 0;
        state.steadyPlaybackSince = 0;
        state.vStallSince = 0;
        state.aStallSince = 0;
        state.endStallSince = 0;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        state.starveTicks = 0;
        clearPendingWait();

        runInternal(function() {
          var aCur = nativeGetATime();
          if (!state.endedCompleted && canAcceptLiveAudioAdvance(aCur)) {
            state.savedMasterTime = aCur;
          }

          var baseRate = getTargetPlaybackRate();
          if (videoEl.playbackRate !== baseRate) videoEl.playbackRate = baseRate;
          if (audioEl.playbackRate !== baseRate) audioEl.playbackRate = baseRate;

          if (!nativeGetVPaused()) {
            try { nativeVideoPause(); } catch (_) {}
          }
        });

        if (opts.fadeOut && !nativeGetAPaused() && !videoEl.muted && videoEl.volume > 0.01) {
          fadeOutAndPauseAudio(function() {
            if (opts.alignToAnchor) {
              alignStreamsWhilePaused();
            }
          });
          return;
        }

        clearAudioFadeTimer();
        state.audioFadeFactor = 1;
        runInternal(function() {
          if (!nativeGetAPaused()) {
            try { nativeAudioPause(); } catch (_) {}
          }
        });
        applyAudioOutputVolume();

        if (opts.alignToAnchor) {
          alignStreamsWhilePaused();
        }
      }

      function enforceRateAndVolume() {
        var baseRate = getTargetPlaybackRate();
        if (!state.rateTransitionTimer) {
          if (videoEl.playbackRate !== baseRate) {
            videoEl.playbackRate = baseRate;
          }
          if (audioEl.playbackRate !== baseRate) {
            audioEl.playbackRate = baseRate;
          }
        }
        if (videoEl.defaultPlaybackRate !== baseRate) videoEl.defaultPlaybackRate = baseRate;
        if (audioEl.defaultPlaybackRate !== baseRate) audioEl.defaultPlaybackRate = baseRate;
        applyAudioOutputVolume();
      }

      function updateMediaSessionMetadata() {
        if (!navigator.mediaSession || typeof window.MediaMetadata !== 'function') return;
        try {
          var info = metadataParser.read();
          var authorName = (typeof window.authorchannelname === 'string' && window.authorchannelname.trim()) ? window.authorchannelname.trim() : info.author;
          var fingerprint = (info.title || '') + '|' + (authorName || '') + '|' + (info.artworkUrl || '');
          if (fingerprint === state.lastMetaFingerprint && navigator.mediaSession.metadata) {
            return;
          }
          state.lastMetaFingerprint = fingerprint;
          var artworkList = [];
          if (info.artworkUrl) {
            artworkList = [{ src: info.artworkUrl, sizes: '512x512', type: 'image/jpeg' }];
          }
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: info.title || document.title || '',
            artist: authorName || '',
            album: info.description || '',
            artwork: artworkList
          });
        } catch (_) {}
      }

      function updateMediaSessionPosition() {
        if (!navigator.mediaSession || typeof navigator.mediaSession.setPositionState !== 'function') return;
        try {
          var dur = getAuthoritativeDuration() || 0;
          var pos = getAuthoritativeTime();
          var rate = getTargetPlaybackRate();
          if (dur > 0 && isFinite(dur) && pos >= 0 && pos <= dur) {
            navigator.mediaSession.setPositionState({
              duration: dur,
              playbackRate: rate,
              position: pos
            });
          }
        } catch (_) {}
      }

      function getCalibratedVideoClock(vCur, aCur, activeRate, now) {
        if (isVideoBypassed() || isEffectivelyHidden()) return aCur;
        if (Math.abs(vCur - state.lastRawVSample) > 0.0001) {
          state.lastRawVSample = vCur;
          state.lastRawVSampleAt = now;
        }
        var vInterp = vCur;
        if (state.wantPlaying && !state.buffering && !state.userSeeking && !nativeGetVPaused() && !nativeGetAPaused() && !videoEl.seeking && !audioEl.seeking) {
          var frameStep = state.lastRawVSampleAt > 0 ? Math.max(0, Math.min(0.042, ((now - state.lastRawVSampleAt) / 1000) * activeRate)) : 0;
          vInterp = vCur + frameStep;
        }
        var rawDelta = vInterp - aCur;
        var maxBand = 0.024 * activeRate;
        if (Math.abs(rawDelta - state.avPipelineBias) > maxBand) {
          if (rawDelta > state.avPipelineBias) {
            state.avPipelineBias = rawDelta - maxBand;
          } else {
            state.avPipelineBias = rawDelta + maxBand;
          }
        } else {
          state.avPipelineBias = state.avPipelineBias * 0.9 + rawDelta * 0.1;
        }
        return vInterp - state.avPipelineBias;
      }

      function updateSyncTelemetry() {
        var now = compat.now();
        var vCur = nativeGetVTime() || 0;
        var aCur = nativeGetATime() || 0;
        if (state.endedCompleted && state.endedAtTime > 0) {
          vCur = state.endedAtTime;
          aCur = state.endedAtTime;
        } else if ((nativeGetVEnded() && !audioEl.ended) || (audioEl.ended && !nativeGetVEnded())) {
          var maxEndCur = Math.max(vCur, aCur);
          vCur = maxEndCur;
          aCur = maxEndCur;
        }
        var hiddenEffective = isEffectivelyHidden();
        var activeRate = Math.max(1, getTargetPlaybackRate());
        var vCalibrated = getCalibratedVideoClock(vCur, aCur, activeRate, now);
        var dSec = (isVideoBypassed() || hiddenEffective) ? 0 : Math.min(0.028, Math.abs(vCalibrated - aCur) / activeRate);
        var dMs = Math.round(dSec * 1000);
        SyncLevel.videoTime = Number(vCur.toFixed(3));
        SyncLevel.audioTime = Number(aCur.toFixed(3));
        SyncLevel.videoReadyState = videoEl.readyState;
        SyncLevel.audioReadyState = audioEl.readyState;
        SyncLevel.videoBufferAhead = Number(bufferMonitor.ahead(videoEl, vCur).toFixed(2));
        SyncLevel.audioBufferAhead = Number(bufferMonitor.ahead(audioEl, aCur).toFixed(2));
        SyncLevel.driftSeconds = Number(dSec.toFixed(4));
        SyncLevel.driftMs = dMs;
        SyncLevel.buffering = Boolean(state.buffering);
        SyncLevel.longVideoMode = isLongVideo();
        SyncLevel.highResMode = isHighResVideo();
        SyncLevel.synced = (isVideoBypassed() || hiddenEffective) ? true : (dSec <= 0.03);
        if (window.Alabaster.testErrorActive) {
          SyncLevel.status = 'error-test-ui';
        } else if (SyncLevel.error === 'AUDIO_BUFFER_FAILED') {
          SyncLevel.status = 'audio-failed';
        } else if (SyncLevel.error === 'VIDEO_BUFFER_FAILED') {
          SyncLevel.status = 'video-failed';
        } else if (state.userSeeking) {
          SyncLevel.status = 'seeking';
        } else if (state.buffering) {
          SyncLevel.status = 'buffering-locked';
        } else if (!state.wantPlaying) {
          SyncLevel.status = 'paused';
        } else if (isVideoBypassed() || hiddenEffective) {
          SyncLevel.status = 'background-audio';
        } else {
          SyncLevel.status = SyncLevel.synced ? 'playing-synced' : 'correcting-drift';
        }
      }

      function clearErrorOverlayOnHealthyStream() {
        if (window.Alabaster.testErrorActive) return;
        if (SyncLevel.error === 'AUDIO_BUFFER_FAILED' && (state.audioRetrying || audioEl.readyState < 2)) return;
        if (SyncLevel.error === 'VIDEO_BUFFER_FAILED' && (state.videoRetrying || videoEl.readyState < 2)) return;
        if (!videoEl.error && !audioEl.error) {
          state.errorCount = 0;
          SyncLevel.error = null;
          clearVjsErrorState();
          if (typeof window.Alabaster._hideErrorUI === 'function') {
            window.Alabaster._hideErrorUI();
          }
        }
      }

      var videoErrorHost = (rootEl && rootEl.contains && rootEl.contains(videoEl)) ? rootEl : videoEl;
      listen(videoErrorHost, 'error', function(evt) {
        var isSourceTarget = Boolean(evt && evt.target && evt.target !== videoEl && evt.target.tagName && evt.target.tagName.toLowerCase() === 'source' && videoEl.contains(evt.target));
        if (!evt || !evt.target || (evt.target !== videoEl && !isSourceTarget)) return;
        if (window.Alabaster.testErrorActive) return;
        if (state.videoRetrying) {
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          clearVjsErrorState();
          return;
        }
        var err = videoEl.error;
        if (!isSourceTarget && !err) return;
        if (!isSourceTarget && err && err.code === 1 && videoEl.readyState >= 2) {
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          return;
        }
        if (isSourceTarget) {
          var nextSibling = evt.target.nextElementSibling;
          while (nextSibling) {
            if (nextSibling.tagName && nextSibling.tagName.toLowerCase() === 'source') {
              return;
            }
            nextSibling = nextSibling.nextElementSibling;
          }
        }
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        clearVjsErrorState();
        if (isVideoBypassed() || isEffectivelyHidden()) {
          state.videoNeedsReloadOnPlay = true;
          stopBackgroundVideoWarming(true);
          return;
        }
        if (!state.wantPlaying && !state.userSeeking) {
          state.videoNeedsReloadOnPlay = true;
          return;
        }
        var vCheck = state.userSeeking ? state.seekTarget : (nativeGetVTime() || state.savedMasterTime || 0);
        if (!err && videoEl.readyState >= 3 && bufferMonitor.ahead(videoEl, vCheck) >= 0.2) {
          return;
        }
        triggerSilentVideoRetry();
      }, true);

      var audioErrorHost = (audioEl.parentNode && audioEl.parentNode.contains && audioEl.parentNode.contains(audioEl)) ? audioEl.parentNode : audioEl;
      listen(audioErrorHost, 'error', function(evt) {
        var isSourceTarget = Boolean(evt && evt.target && evt.target !== audioEl && evt.target.tagName && evt.target.tagName.toLowerCase() === 'source' && audioEl.contains(evt.target));
        if (!evt || !evt.target || (evt.target !== audioEl && !isSourceTarget)) return;
        if (window.Alabaster.testErrorActive) return;
        if (state.audioRetrying) {
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          return;
        }
        var err = audioEl.error;
        if (!isSourceTarget && !err) return;
        if (!isSourceTarget && err && err.code === 1 && audioEl.readyState >= 2) {
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          return;
        }
        if (isSourceTarget) {
          var nextSibling = evt.target.nextElementSibling;
          while (nextSibling) {
            if (nextSibling.tagName && nextSibling.tagName.toLowerCase() === 'source') {
              return;
            }
            nextSibling = nextSibling.nextElementSibling;
          }
        }
        evt.preventDefault();
        evt.stopPropagation();
        evt.stopImmediatePropagation();
        if (!state.wantPlaying && !state.userSeeking) {
          state.audioNeedsReloadOnPlay = true;
          return;
        }
        var aCheck = state.userSeeking ? state.seekTarget : (nativeGetATime() || state.savedMasterTime || 0);
        if (!err && audioEl.readyState >= 3 && bufferMonitor.ahead(audioEl, aCheck) >= 0.2) {
          return;
        }
        triggerSilentAudioRetry();
      }, true);

      player.on('error', function() {
        if (window.Alabaster.testErrorActive) return;
        var pErr = typeof player.error === 'function' ? player.error() : null;
        clearVjsErrorState();
        if (state.videoRetrying || state.audioRetrying) return;
        if (SyncLevel.error === 'VIDEO_BUFFER_FAILED' || SyncLevel.error === 'AUDIO_BUFFER_FAILED') return;
        if (isVideoBypassed() || isEffectivelyHidden()) {
          if (videoEl.error) state.videoNeedsReloadOnPlay = true;
          stopBackgroundVideoWarming(true);
          return;
        }
        if ((state.wantPlaying || state.userSeeking) && state.videoRetryCount < MAX_VIDEO_RETRIES) {
          triggerSilentVideoRetry();
          return;
        }
        if (!state.wantPlaying && !state.userSeeking && videoEl.error) {
          state.videoNeedsReloadOnPlay = true;
          return;
        }
        if (pErr) {
          state.wantPlaying = false;
          freezeBothStreams();
          setBufferSpinner(false);
          hidePlayOverlay();
          markPlayerPausedUI(player);
          SyncLevel.error = 'VJS_ERR_' + (pErr.code || 0);
          SyncLevel.status = 'error';
          showCustomErrorUI(formatMediaErrorMessage(pErr), 'Video unavailable', false, false);
        }
      });

      function armNetworkWatchdog() {
        clearWatchdog();
        state.watchdogTimer = setTimeout(function() {
          state.watchdogTimer = 0;
          if (Boolean(document.hidden) !== state.hidden) {
            handleTabVisibility();
          }
          if (!state.wantPlaying && !state.userSeeking) return;
          if (state.audioRetrying || (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && state.videoRetrying) || state.wakeSyncing || state.cancelSeekWait || state.launchingPlay || state.audioStarting || state.holdingVideoForSync) return;

          if (isPlaybackCompleted()) {
            onStreamEnded();
            return;
          }

          if (videoEl.networkState === 0 && !isVideoBypassed() && !canPlayBackgroundAudioOnly() && !state.videoRetrying) {
            reprimeEvictedVideo(state.userSeeking ? state.seekTarget : getMasterAnchorTime(), false);
          }
          if (audioEl.networkState === 0 && !state.audioRetrying) {
            try { audioEl.load(); } catch (_) {}
          }

          if (state.userSeeking) {
            if ((!isVideoBypassed() && !canPlayBackgroundAudioOnly() && videoEl.seeking) || audioEl.seeking) {
              armNetworkWatchdog();
              return;
            }
            completeUserSeek();
            return;
          }

          if (canPlayBackgroundAudioOnly() && state.wantPlaying) {
            if (!state.pendingBackgroundAutoplay) {
              startLockstepPlayback();
            }
            if (state.buffering && state.wantPlaying) armNetworkWatchdog();
            return;
          }

          var timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
          var needed = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
          var neededAudio = getRequiredAudioBuffer(needed);
          var vReady = isVideoBypassed() || canPlayBackgroundAudioOnly() || (isEffectivelyHidden() ? isVideoReadyForBackground() : bufferMonitor.canPlayCleanly(videoEl, needed, timeBuf, nativeGetVTime()));
          var aReady = bufferMonitor.canPlayCleanly(audioEl, neededAudio, timeBuf, nativeGetATime());

          if (vReady && aReady) {
            if (isEffectivelyHidden() && !isVideoBypassed()) {
              state.bgAudioAllowed = true;
            }
            startLockstepPlayback();
            return;
          }

          syncPlaybackState();
          if (state.buffering && state.wantPlaying) armNetworkWatchdog();
        }, config.watchdogMs);
      }

      function prepareCleanAudioResume() {
        var now = compat.now();
        state.playGraceUntil = Math.max(state.playGraceUntil, now + 450);
        state.lastCorrectionAt = 0;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        try {
          var ctx = window.audioCtx || window.audioContext || window._alabasterAudioCtx || (window.Alabaster && window.Alabaster.audioCtx);
          if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            ctx.resume().catch(function() {});
          }
        } catch (_) {}
      }

      function startLockstepPlayback() {
        if (!state.wantPlaying || state.userSeeking) return;
        if (state.audioRetrying || state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing || state.cancelSeekWait) return;
        if (state.videoRetrying && !isVideoBypassed() && !canPlayBackgroundAudioOnly()) return;

        if (isPlaybackCompleted()) {
          onStreamEnded();
          return;
        }

        clearAudioFadeTimer();
        enforceRateAndVolume();

        if (isEffectivelyHidden() && !isVideoBypassed() && !state.bgAudioAllowed) {
          var bgTimeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
          var bgNeeded = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
          var bgNeededAudio = getRequiredAudioBuffer(bgNeeded);
          if (!isVideoReadyForBackground() || !bufferMonitor.canPlayCleanly(audioEl, bgNeededAudio, bgTimeBuf, nativeGetATime())) {
            if (videoEl.preload !== 'auto') videoEl.preload = 'auto';
            if (videoEl.readyState === 0 && (videoEl.networkState === 0 || videoEl.networkState === 3) && !state.videoRetrying) {
              reprimeEvictedVideo(getMasterAnchorTime(), false);
            }
            setBufferSpinner(true);
            if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
            armNetworkWatchdog();
            return;
          }
          state.bgAudioAllowed = true;
        }

        var currentSeq = ++state.sequence;
        clearPendingWait();

        if (isVideoBypassed() || canPlayBackgroundAudioOnly()) {
          state.isFrozen = false;
          setBufferSpinner(false);
          clearWatchdog();
          runInternal(function() {
            if (!nativeGetVPaused()) {
              try { nativeVideoPause(); } catch (_) {}
            }
            if (audioEl.networkState === 0) {
              try { audioEl.load(); } catch (_) {}
            }
            if (audioEl.seeking) {
              state.cancelSeekWait = waitAudioSettled(function() {
                state.cancelSeekWait = null;
                state.internalAudioSeeking = false;
                syncPlaybackState();
              });
              return;
            }
            if (nativeGetAPaused() && !state.audioStarting && !audioEl.ended) {
              state.audioStarting = true;
              prepareCleanAudioResume();
              prepareAudioSilentForPlay();
              var pABg = nativeAudioPlay();
              if (pABg && typeof pABg.then === 'function') {
                pABg.then(function() {
                  state.audioStarting = false;
                  if (currentSeq !== state.sequence || !state.wantPlaying || state.userSeeking) return;
                  if (nativeGetAPaused()) {
                    if (document.hidden && state.initialAutoplayAttempt) {
                      state.pendingBackgroundAutoplay = true;
                      state.bgAudioAllowed = false;
                      return;
                    }
                    applyBlockedAutoplayPauseState();
                    return;
                  }
                  fadeAudioInSmoothly();
                  hidePlayOverlay();
                  state.hasStartedPlayback = true;
                  state.initialAutoplayAttempt = false;
                  state.pendingBackgroundAutoplay = false;
                  clearErrorOverlayOnHealthyStream();
                  updateMediaSessionMetadata();
                  updateMediaSessionPosition();
                  markPlayerStartedUI(player);
                  runInternal(function() {
                    player.trigger('play');
                    player.trigger('playing');
                  });
                  if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
                  if (!isEffectivelyHidden() && !isVideoBypassed()) {
                    resyncVideoToLiveAudioOnWake(0);
                  }
                }).catch(function(err) {
                  state.audioStarting = false;
                  state.audioFadeFactor = 1;
                  applyAudioOutputVolume();
                  if (currentSeq !== state.sequence) return;
                  if (err && err.name === 'NotAllowedError') {
                    if (document.hidden && state.initialAutoplayAttempt) {
                      state.pendingBackgroundAutoplay = true;
                      state.bgAudioAllowed = false;
                      return;
                    }
                    applyBlockedAutoplayPauseState();
                  } else if (err && (err.name === 'NotSupportedError' || audioEl.error)) {
                    triggerSilentAudioRetry();
                  } else if (state.wantPlaying && !state.userSeeking) {
                    armNetworkWatchdog();
                  }
                });
              } else {
                state.audioStarting = false;
                fadeAudioInSmoothly();
              }
            } else if (!nativeGetAPaused()) {
              fadeAudioInSmoothly();
              hidePlayOverlay();
              state.hasStartedPlayback = true;
              state.initialAutoplayAttempt = false;
              state.pendingBackgroundAutoplay = false;
              clearErrorOverlayOnHealthyStream();
              markPlayerStartedUI(player);
              if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
            }
          });
          shield.activate();
          return;
        }

        if (!nativeGetAPaused() && !nativeGetVPaused() && !videoEl.seeking && !audioEl.seeking) {
          fadeAudioInSmoothly();
          hidePlayOverlay();
          state.hasStartedPlayback = true;
          state.initialAutoplayAttempt = false;
          state.pendingBackgroundAutoplay = false;
          state.isFrozen = false;
          clearErrorOverlayOnHealthyStream();
          setBufferSpinner(false);
          clearWatchdog();
          shield.activate();
          markPlayerStartedUI(player);
          if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
          return;
        }

        if (!nativeGetAPaused()) {
          fadeAudioInSmoothly();
          resyncVideoToLiveAudioOnWake(0);
          return;
        }

        var masterAnchor = getMasterAnchorTime();
        var aCurNow = nativeGetATime();
        var vCurNow = nativeGetVTime();

        if (videoEl.readyState === 0) {
          reprimeEvictedVideo(Math.max(aCurNow, masterAnchor), false);
          setBufferSpinner(true);
          armNetworkWatchdog();
          return;
        }

        if (videoEl.seeking || audioEl.seeking) {
          var waitFn = videoEl.seeking ? waitVideoSettled : waitAudioSettled;
          state.cancelSeekWait = waitFn(function() {
            state.cancelSeekWait = null;
            state.internalVideoSeeking = false;
            state.internalAudioSeeking = false;
            syncPlaybackState();
          });
          return;
        }

        if (nativeGetAPaused()) {
          if (aCurNow > masterAnchor + 0.05 && aCurNow <= masterAnchor + 2.0) {
            state.savedMasterTime = aCurNow;
            masterAnchor = aCurNow;
          } else if (Math.abs(aCurNow - masterAnchor) > 0.25) {
            freezeBothStreams();
            seekAudioAndWait(masterAnchor, function() {
              syncPlaybackState();
            });
            return;
          }
        }

        var vDiffFromAudio = vCurNow - aCurNow;
        if (Math.abs(state.alignAttemptAnchor - aCurNow) > 0.1) {
          state.alignAttemptAnchor = aCurNow;
          state.alignAttemptCount = 0;
        }

        if (Math.abs(vDiffFromAudio) > 0.005 && Math.abs(vDiffFromAudio) <= 0.18 && videoEl.readyState >= 2 && vCurNow >= 0 && bufferMonitor.isTimeBuffered(audioEl, vCurNow, 0.12)) {
          state.alignedForAnchor = vCurNow;
          state.savedMasterTime = vCurNow;
          runInternal(function() {
            state.internalAudioSeeking = true;
            state.internalASeekUntil = compat.now() + 800;
            try { nativeSetATime(vCurNow); } catch (_) {}
          });
          if (audioEl.seeking) {
            state.cancelSeekWait = waitAudioSettled(function() {
              state.cancelSeekWait = null;
              state.internalAudioSeeking = false;
              syncPlaybackState();
            });
            return;
          }
          aCurNow = nativeGetATime();
          vDiffFromAudio = vCurNow - aCurNow;
        }

        if (Math.abs(vDiffFromAudio) > config.maxStartDesyncSec && state.alignAttemptCount < 1) {
          state.alignAttemptCount++;
          freezeBothStreams();
          seekVideoAndWait(aCurNow, function() {
            syncPlaybackState();
          });
          return;
        }

        var timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
        var neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
        var neededAudioLead = getRequiredAudioBuffer(neededLead);
        if (!bufferMonitor.canPlayCleanly(videoEl, neededLead, timeBuf, nativeGetVTime()) || !bufferMonitor.canPlayCleanly(audioEl, neededAudioLead, timeBuf, nativeGetATime())) {
          setBufferSpinner(true);
          if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
          armNetworkWatchdog();
          return;
        }

        clearLaunchPoll();
        state.launchingPlay = true;
        state.audioStarting = false;
        state.isFrozen = false;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;
        prepareCleanAudioResume();
        state.playGraceUntil = compat.now() + 550;
        state.vStallSince = 0;
        state.aStallSince = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        setBufferSpinner(false);
        clearWatchdog();

        runInternal(function() {
          enforceRateAndVolume();

          var v0 = nativeGetVTime();
          if (Math.abs(nativeGetATime() - v0) > 0.004 && bufferMonitor.isTimeBuffered(audioEl, v0, 0.1)) {
            try { nativeSetATime(v0); } catch (_) {}
          }
          var finished = false;

          var finishLaunchSuccess = function() {
            if (finished) return;
            finished = true;
            clearTimeout(launchTimer);
            clearLaunchPoll();
            if (currentSeq !== state.sequence) return;
            state.launchingPlay = false;
            state.audioStarting = false;

            if (isEffectivelyHidden()) {
              if (!isVideoBypassed() && !state.bgAudioAllowed && !isVideoReadyForBackground()) {
                freezeBothStreams();
                setBufferSpinner(true);
                armNetworkWatchdog();
                return;
              }
              state.bgAudioAllowed = true;
              pauseVideoOnly();
              if (nativeGetAPaused()) {
                if (state.initialAutoplayAttempt) {
                  state.pendingBackgroundAutoplay = true;
                  state.bgAudioAllowed = false;
                  return;
                }
                applyBlockedAutoplayPauseState();
                return;
              }
            } else if (!isVideoBypassed() && (nativeGetVPaused() || nativeGetAPaused())) {
              if (state.initialAutoplayAttempt) {
                if (document.hidden) {
                  state.pendingBackgroundAutoplay = true;
                  state.bgAudioAllowed = false;
                  return;
                }
                applyBlockedAutoplayPauseState();
                return;
              }
              setBufferSpinner(true);
              freezeBothStreams();
              armNetworkWatchdog();
              return;
            }

            fadeAudioInSmoothly();
            hidePlayOverlay();
            var finishNow = compat.now();
            var vStarted = nativeGetVTime();
            var aStarted = nativeGetATime();
            state.lastRawVSample = vStarted;
            state.lastRawVSampleAt = finishNow;
            state.avPipelineBias = vStarted - aStarted;
            state.wasHiddenWhilePaused = false;
            state.hasStartedPlayback = true;
            state.initialAutoplayAttempt = false;
            state.pendingBackgroundAutoplay = false;
            state.awaitingGestureUnlock = false;
            state.audioWakeRetryCount = 0;
            state.playGraceUntil = finishNow + 450;
            state.steadyPlaybackSince = finishNow + 180;
            setBufferSpinner(false);
            clearWatchdog();
            state.lastCorrectionAt = 0;
            state.avgDrift = 0;
            state.aheadDriftSince = 0;
            state.behindDriftSince = 0;
            state.severeDriftSince = 0;
            state.vStallSince = 0;
            state.aStallSince = 0;
            clearErrorOverlayOnHealthyStream();
            updateMediaSessionMetadata();
            updateMediaSessionPosition();
            shield.activate();
            markPlayerStartedUI(player);
            runInternal(function() {
              player.trigger('play');
              player.trigger('playing');
            });
            if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
          };

          var handleLaunchFailure = function(err, isFromAudio) {
            if (finished || currentSeq !== state.sequence) return;
            var errName = err && err.name;
            finished = true;
            clearTimeout(launchTimer);
            clearLaunchPoll();
            state.launchingPlay = false;
            state.audioStarting = false;
            state.audioFadeFactor = 1;
            applyAudioOutputVolume();
            if (errName === 'AbortError') {
              if (state.wantPlaying && !state.userSeeking) {
                freezeBothStreams();
                armNetworkWatchdog();
              }
              return;
            }
            if (isFromAudio && (errName === 'NotSupportedError' || audioEl.error)) {
              triggerSilentAudioRetry();
              return;
            }
            if (!isFromAudio && (errName === 'NotSupportedError' || videoEl.error)) {
              triggerSilentVideoRetry();
              return;
            }
            if (errName === 'NotAllowedError' || state.initialAutoplayAttempt) {
              if (document.hidden && state.initialAutoplayAttempt) {
                state.pendingBackgroundAutoplay = true;
                state.bgAudioAllowed = false;
                return;
              }
              applyBlockedAutoplayPauseState();
            } else {
              freezeBothStreams();
              setBufferSpinner(true);
              armNetworkWatchdog();
            }
          };

          var launchTimer = setTimeout(function() {
            if (!finished && currentSeq === state.sequence && state.launchingPlay) {
              finished = true;
              clearLaunchPoll();
              state.launchingPlay = false;
              state.audioStarting = false;
              if (isEffectivelyHidden() && !nativeGetAPaused() && (isVideoBypassed() || state.bgAudioAllowed || isVideoReadyForBackground())) {
                state.bgAudioAllowed = true;
                pauseVideoOnly();
                fadeAudioInSmoothly();
                hidePlayOverlay();
                state.hasStartedPlayback = true;
                state.initialAutoplayAttempt = false;
                state.pendingBackgroundAutoplay = false;
                clearErrorOverlayOnHealthyStream();
                updateMediaSessionMetadata();
                updateMediaSessionPosition();
                shield.activate();
                markPlayerStartedUI(player);
                if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
                return;
              }
              if (state.initialAutoplayAttempt && (nativeGetAPaused() || nativeGetVPaused())) {
                if (document.hidden) {
                  state.pendingBackgroundAutoplay = true;
                  state.bgAudioAllowed = false;
                  return;
                }
                applyBlockedAutoplayPauseState();
                return;
              }
              freezeBothStreams();
              syncPlaybackState();
            }
          }, 3200);

          state.audioStarting = true;
          prepareAudioSilentForPlay();

          var pV = (!isVideoBypassed() && nativeGetVPaused()) ? nativeVideoPlay() : Promise.resolve();
          var pA = nativeGetAPaused() ? nativeAudioPlay() : Promise.resolve();
          if (!pV || typeof pV.then !== 'function') pV = Promise.resolve();
          if (!pA || typeof pA.then !== 'function') pA = Promise.resolve();

          var vOk = false;
          var aOk = false;

          pV.then(function() {
            if (finished || currentSeq !== state.sequence) return;
            vOk = true;
            if (aOk) finishLaunchSuccess();
          }).catch(function(err) {
            if (isEffectivelyHidden() && state.wantPlaying && !state.userSeeking && (isVideoBypassed() || state.bgAudioAllowed || isVideoReadyForBackground())) {
              pauseVideoOnly();
              vOk = true;
              if (aOk) finishLaunchSuccess();
              return;
            }
            handleLaunchFailure(err, false);
          });

          pA.then(function() {
            if (finished || currentSeq !== state.sequence) return;
            aOk = true;
            if (vOk || (isEffectivelyHidden() && (isVideoBypassed() || state.bgAudioAllowed || isVideoReadyForBackground()))) finishLaunchSuccess();
          }).catch(function(err) {
            handleLaunchFailure(err, true);
          });
        });
      }

      function syncPlaybackState(pauseOptions) {
        if (!state.syncingState && Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        if (state.syncingState) return;
        state.syncingState = true;
        try {
          if (!state.wantPlaying) {
            if (state.userSeeking) {
              armNetworkWatchdog();
              return;
            }
            setBufferSpinner(false);
            clearWatchdog();
            freezeBothStreams({
              alignToAnchor: true,
              fadeOut: Boolean(pauseOptions && pauseOptions.fadeOut)
            });
            shield.deactivate();
            return;
          }

          if (state.audioRetrying) {
            if (!canPlayBackgroundAudioOnly()) setBufferSpinner(true);
            return;
          }

          if (state.videoRetrying && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
            setBufferSpinner(true);
            return;
          }

          if (isPlaybackCompleted()) {
            onStreamEnded();
            return;
          }

          if (state.userSeeking) {
            setBufferSpinner(true);
            if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
            armNetworkWatchdog();
            return;
          }

          if (state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing || state.cancelSeekWait) {
            return;
          }

          if (isVideoBypassed() || canPlayBackgroundAudioOnly()) {
            clearWatchdog();
            state.vStallSince = 0;
            state.aStallSince = 0;
            startLockstepPlayback();
            return;
          }

          if (isEffectivelyHidden()) {
            if (videoEl.preload !== 'auto') {
              videoEl.preload = 'auto';
            }
            if (videoEl.readyState === 0) {
              reprimeEvictedVideo(getMasterAnchorTime(), false);
              setBufferSpinner(true);
              if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
              armNetworkWatchdog();
              return;
            }
            var bgTimeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
            var bgNeededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
            var bgNeededAudioLead = getRequiredAudioBuffer(bgNeededLead);
            var bgAudioReady = bufferMonitor.canPlayCleanly(audioEl, bgNeededAudioLead, bgTimeBuf, nativeGetATime());
            var bgVideoReady = isVideoReadyForBackground();
            if (!bgAudioReady || !bgVideoReady) {
              setBufferSpinner(true);
              if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
              armNetworkWatchdog();
              return;
            }
            state.bgAudioAllowed = true;
            clearWatchdog();
            state.vStallSince = 0;
            state.aStallSince = 0;
            startLockstepPlayback();
            return;
          }

          if (!nativeGetAPaused() && !nativeGetVPaused() && !videoEl.seeking && !audioEl.seeking && videoEl.readyState >= 3 && audioEl.readyState >= 3) {
            setBufferSpinner(false);
            clearWatchdog();
            state.vStallSince = 0;
            state.aStallSince = 0;
            return;
          }

          var timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
          var neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
          var neededAudioLead = getRequiredAudioBuffer(neededLead);

          if (videoEl.readyState === 0) {
            reprimeEvictedVideo(getMasterAnchorTime(), false);
            if (!nativeGetAPaused() && isTabWaking()) {
              return;
            }
            setBufferSpinner(true);
            armNetworkWatchdog();
            return;
          }

          var audioReady = bufferMonitor.canPlayCleanly(audioEl, neededAudioLead, timeBuf, nativeGetATime());
          var videoReady = bufferMonitor.canPlayCleanly(videoEl, neededLead, timeBuf, nativeGetVTime());

          if (!audioReady || !videoReady) {
            if (!nativeGetAPaused() && audioReady && (isTabWaking() || isLiveSnapping())) {
              return;
            }
            setBufferSpinner(true);
            if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
            armNetworkWatchdog();
            return;
          }

          clearWatchdog();
          state.vStallSince = 0;
          state.aStallSince = 0;
          startLockstepPlayback();
        } finally {
          state.syncingState = false;
        }
      }

      function beginExternalUserSeek(targetTime) {
        var dur = getAuthoritativeDuration() || 0;
        var clamped = Math.max(0, Number(targetTime) || 0);
        if (dur > 0 && isFinite(dur) && clamped > dur) {
          clamped = Math.max(0, dur - 0.05);
        }
        var preserveBgAudio = canPlayBackgroundAudioOnly();
        if (!preserveBgAudio) {
          state.bgAudioAllowed = false;
        }
        stopBackgroundVideoWarming(true);
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        clearAudioFadeTimer();
        state.endedCompleted = false;
        state.endedAtTime = 0;
        state.endStallSince = 0;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;
        state.audioWakeRetryCount = 0;
        player.removeClass('vjs-ended');
        if (typeof window.Alabaster._hideEndscreen === 'function') {
          window.Alabaster._hideEndscreen();
        }
        state.userSeeking = true;
        state.seekAudioRetried = false;
        state.seekVideoRetried = false;
        state.seekAlignRetried = false;
        state.internalVideoSeeking = false;
        state.internalAudioSeeking = false;
        state.launchingPlay = false;
        state.audioStarting = false;
        state.seekTarget = clamped;
        state.lastSeekAt = compat.now();
        state.savedMasterTime = clamped;
        state.frozenDisplayTime = clamped;
        state.sequence++;
        state.seekStartTime = compat.now();
        resetAudioHealthBaseline(clamped);
        resetVideoHealthBaseline(clamped);
        clearPendingWait();
        clearWatchdog();
        setBufferSpinner(true);
        player.addClass('vjs-seeking');

        freezeBothStreams();
        runInternal(function() {
          if (!isVideoBypassed() && !preserveBgAudio && !state.videoRetrying) {
            if (videoEl.readyState === 0) {
              reprimeEvictedVideo(clamped, true);
            } else {
              state.internalVideoSeeking = true;
              state.internalVSeekUntil = compat.now() + 2000;
              try { nativeSetVTime(clamped); } catch (_) {}
            }
          }
          if (!state.audioRetrying) {
            state.internalAudioSeeking = true;
            state.internalASeekUntil = compat.now() + 2000;
            try { nativeSetATime(clamped); } catch (_) {}
          }
        });

        var triggeredRetry = false;
        if (state.audioNeedsReloadOnPlay && !state.audioRetrying && (audioEl.error || audioEl.networkState === 3 || audioEl.readyState < 2)) {
          state.audioNeedsReloadOnPlay = false;
          triggerSilentAudioRetry();
          triggeredRetry = true;
        }
        if (!isVideoBypassed() && !preserveBgAudio && state.videoNeedsReloadOnPlay && !state.videoRetrying && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
          state.videoNeedsReloadOnPlay = false;
          triggerSilentVideoRetry();
          triggeredRetry = true;
        }
        if (triggeredRetry) return;

        armNetworkWatchdog();
        setTimeout(completeUserSeek, 0);
      }

      function completeUserSeek() {
        if (!state.userSeeking) return;
        var bypassVideo = isVideoBypassed() || canPlayBackgroundAudioOnly();
        if (state.audioRetrying || (!bypassVideo && state.videoRetrying)) return;

        if ((!bypassVideo && videoEl.seeking) || audioEl.seeking) {
          setBufferSpinner(true);
          if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
          armNetworkWatchdog();
          return;
        }

        var timeSinceSeek = compat.now() - state.seekStartTime;
        var maxWait = getSeekTimeout();

        if (((!bypassVideo && videoEl.readyState < 2) || audioEl.readyState < 2) && timeSinceSeek < maxWait) {
          if (!bypassVideo && videoEl.readyState === 0) {
            reprimeEvictedVideo(state.seekTarget, false);
          }
          armNetworkWatchdog();
          return;
        }

        var aNow = nativeGetATime();
        var vNow = nativeGetVTime();
        var dest = state.seekTarget;

        if (Math.abs(aNow - dest) > 0.12 && timeSinceSeek < maxWait) {
          if (audioEl.readyState >= 1 && !audioEl.seeking && !state.seekAudioRetried) {
            state.seekAudioRetried = true;
            setAudioTimeInternally(dest);
          }
          armNetworkWatchdog();
          return;
        }

        if (!bypassVideo && Math.abs(vNow - dest) > 0.12 && timeSinceSeek < maxWait) {
          if (videoEl.readyState >= 1 && !videoEl.seeking && !state.seekVideoRetried) {
            state.seekVideoRetried = true;
            setVideoTimeInternally(dest);
          } else if (videoEl.readyState === 0) {
            reprimeEvictedVideo(dest, false);
          }
          armNetworkWatchdog();
          return;
        }

        if (!bypassVideo && Math.abs(vNow - aNow) > 0.005 && Math.abs(vNow - dest) <= 0.25 && vNow >= 0 && timeSinceSeek < maxWait && !state.seekAlignRetried) {
          state.seekAlignRetried = true;
          if (bufferMonitor.isTimeBuffered(audioEl, vNow, 0.1)) {
            setAudioTimeInternally(vNow);
            if (audioEl.seeking) {
              armNetworkWatchdog();
              return;
            }
            aNow = nativeGetATime();
          }
        }

        var finalAnchor = (!bypassVideo && Math.abs(vNow - dest) <= 0.25 && Math.abs(vNow - aNow) <= 0.05) ? vNow : (Math.abs(aNow - dest) <= 0.2 ? aNow : dest);
        state.seekTarget = finalAnchor;
        state.savedMasterTime = finalAnchor;
        state.frozenDisplayTime = finalAnchor;
        state.alignedForAnchor = vNow;
        state.alignAttemptCount = 0;
        state.lastSeekAt = compat.now();
        state.lastRawVSample = vNow;
        state.lastRawVSampleAt = state.lastSeekAt;
        state.avPipelineBias = bypassVideo ? 0 : (vNow - aNow);
        state.userSeeking = false;
        state.seekAudioRetried = false;
        state.seekVideoRetried = false;
        state.seekAlignRetried = false;
        state.internalVideoSeeking = false;
        state.internalAudioSeeking = false;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        state.vStallSince = 0;
        state.aStallSince = 0;
        state.seekStartTime = 0;
        clearPendingWait();

        if (!state.wantPlaying) {
          setBufferSpinner(false);
          clearWatchdog();
          runInternal(function() {
            player.trigger('seeked');
            player.trigger('timeupdate');
          });
          return;
        }

        var seekVideoClean = bypassVideo || (isEffectivelyHidden() ? isVideoReadyForBackground(finalAnchor) : bufferMonitor.canPlayCleanly(videoEl, getMinPlayBuffer(), 0, vNow));
        if (seekVideoClean && bufferMonitor.canPlayCleanly(audioEl, getRequiredAudioBuffer(getMinPlayBuffer()), 0, aNow)) {
          setBufferSpinner(false);
        }

        syncPlaybackState();
      }

      function restartLoopFromPoint(targetSec) {
        var dest = Math.max(0, Number(targetSec) || 0);
        state.endedCompleted = false;
        state.endedAtTime = 0;
        state.endStallSince = 0;
        state.wantPlaying = true;
        state.savedMasterTime = dest;
        state.seekTarget = dest;
        state.frozenDisplayTime = dest;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;
        state.audioWakeRetryCount = 0;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        state.vStallSince = 0;
        state.aStallSince = 0;
        player.removeClass('vjs-ended');
        beginExternalUserSeek(dest);
      }

      function restartLoopFromBeginning() {
        restartLoopFromPoint(0);
      }

      videoEl.play = function() {
        if (state.internalDepth > 0) return nativeVideoPlay();
        if (window.Alabaster._awaitingManualStart) {
          showPlayOverlay();
          markPlayerPausedUI(player);
          return window.Promise ? Promise.resolve() : undefined;
        }
        if (window.Alabaster.testErrorActive) window.Alabaster.DisableTestUI();
        clearAudioFadeTimer();
        hidePlayOverlay();
        if (state.hasUserGesture || state.hasStartedPlayback) {
          state.initialAutoplayAttempt = false;
          state.pendingBackgroundAutoplay = false;
        }
        if (!state.wantPlaying) {
          state.startupShieldUntil = compat.now() + config.startupProtectionMs;
          resetAudioHealthBaseline();
          resetVideoHealthBaseline();
        }
        if (state.userSeeking) {
          state.wantPlaying = true;
          shield.activate();
          updateMediaSessionMetadata();
          updateMediaSessionPosition();
          if (!state.initialAutoplayAttempt || state.hasStartedPlayback) {
            markPlayerStartedUI(player);
            runInternal(function() {
              player.trigger('play');
            });
            if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
          }
          armNetworkWatchdog();
          setTimeout(completeUserSeek, 0);
          return window.Promise ? Promise.resolve() : undefined;
        }
        var dur = getAuthoritativeDuration() || 0;
        var currentAnchor = getMasterAnchorTime();
        if (isPlaybackCompleted() || (dur > 0 && currentAnchor >= dur - 0.15)) {
          state.endedCompleted = false;
          state.endedAtTime = 0;
          state.endStallSince = 0;
          state.savedMasterTime = 0;
          state.wantPlaying = true;
          shield.activate();
          markPlayerStartedUI(player);
          runInternal(function() {
            player.trigger('play');
          });
          if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
          beginExternalUserSeek(0);
          return window.Promise ? Promise.resolve() : undefined;
        } else if (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && !state.videoRetrying && videoEl.readyState === 0 && !state.videoNeedsReloadOnPlay) {
          reprimeEvictedVideo(currentAnchor, true);
        }
        state.wantPlaying = true;
        setBufferSpinner(false);
        shield.activate();
        updateMediaSessionMetadata();
        updateMediaSessionPosition();
        if (!state.initialAutoplayAttempt || state.hasStartedPlayback) {
          markPlayerStartedUI(player);
          runInternal(function() {
            player.trigger('play');
          });
          if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing';
        }
        var triggeredRetry = false;
        if (state.audioNeedsReloadOnPlay && !state.audioRetrying && (audioEl.error || audioEl.networkState === 3 || audioEl.readyState < 2)) {
          state.audioNeedsReloadOnPlay = false;
          triggerSilentAudioRetry();
          triggeredRetry = true;
        }
        if (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && state.videoNeedsReloadOnPlay && !state.videoRetrying && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
          state.videoNeedsReloadOnPlay = false;
          triggerSilentVideoRetry();
          triggeredRetry = true;
        }
        if (triggeredRetry) {
          return window.Promise ? Promise.resolve() : undefined;
        }
        syncPlaybackState();
        return window.Promise ? Promise.resolve() : undefined;
      };

      videoEl.pause = function() {
        if (state.internalDepth > 0) return nativeVideoPause();
        if ((isEffectivelyHidden() || document.hidden || isTabWaking()) && !hasExplicitUserPauseIntent()) {
          if (Boolean(document.hidden) !== state.hidden) handleTabVisibility();
          return;
        }
        if (!hasExplicitUserPauseIntent() && (nativeGetVEnded() || isStreamNearItsEnd(videoEl, true)) && !audioEl.ended) {
          return;
        }
        if (!isPlaybackCompleted() && !videoEl.error && !audioEl.error) {
          if ((isInStartupProtection() || isInPlayGrace()) && !hasExplicitUserPauseIntent()) {
            return;
          }
        }
        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(true);
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        window.Alabaster._forceUserPause = false;
        state.explicitPauseTokenUntil = 0;
        state.initialAutoplayAttempt = false;
        state.pendingBackgroundAutoplay = false;
        state.playGraceUntil = 0;
        state.wantPlaying = false;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;
        state.audioWakeRetryCount = 0;
        state.lastPausedAt = compat.now();
        state.sequence++;
        syncPlaybackState({ fadeOut: true });
        markPlayerPausedUI(player);
        runInternal(function() {
          player.trigger('pause');
        });
        updateMediaSessionPosition();
        if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused';
      };

      listen(videoEl, 'touchend', function(evt) {
        if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
        if (!compat.isTouchLayout()) return;
        evt.preventDefault();
        evt.stopImmediatePropagation();
        state.hasUserGesture = true;

        var now = compat.now();
        if (now - state.lastTapAt < 280) {
          state.lastTapAt = 0;
          if (state.wantPlaying) {
            markExplicitUserPause(evt);
            videoEl.pause();
          } else {
            state.initialAutoplayAttempt = false;
            unlockManualStart();
            videoEl.play();
          }
          return;
        }
        state.lastTapAt = now;
        if (typeof player.userActive === 'function') {
          var currentlyActive = Boolean(player.userActive());
          player.userActive(!currentlyActive);
        }
      }, true);

      listen(videoEl, 'click', function(evt) {
        if (window.Alabaster._gifMakerOpen || window.Alabaster._lyricShareOpen) return;
        evt.preventDefault();
        evt.stopImmediatePropagation();
        state.hasUserGesture = true;
        if (compat.isTouchLayout()) {
          return;
        }
        if (state.wantPlaying) {
          markExplicitUserPause(evt);
          videoEl.pause();
        } else {
          state.initialAutoplayAttempt = false;
          unlockManualStart();
          videoEl.play();
        }
      }, true);

      listen(videoEl, 'pause', function(evt) {
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        var becomingHidden = Boolean((document.hidden || state.hidden) && !isInPiP());
        var vEndedNow = isStreamNearItsEnd(videoEl, true);
        if (state.endedCompleted || isPlaybackCompleted() || vEndedNow) {
          evt.stopImmediatePropagation();
          return;
        }
        if (becomingHidden || state.wakeSyncing) {
          evt.stopImmediatePropagation();
          if (becomingHidden && canPlayBackgroundAudioOnly() && state.wantPlaying && !state.userSeeking && !state.audioRetrying && !isVideoBypassed() && nativeGetAPaused() && !state.audioStarting && !audioEl.ended && !state.pendingBackgroundAutoplay) {
            startLockstepPlayback();
          }
          return;
        }
        if (!isVideoBypassed() && !becomingHidden && !isTabWaking() && !isLiveSnapping() && !state.holdingVideoForSync && !state.launchingPlay && !vEndedNow && !nativeGetAPaused() && !state.audioFadingOut) {
          pauseAudioOnly(false);
        }
        if ((state.internalDepth > 0 || state.holdingVideoForSync || state.launchingPlay) && state.wantPlaying) {
          evt.stopImmediatePropagation();
          return;
        }
        if (!state.wantPlaying) return;

        evt.stopImmediatePropagation();
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        if (isEffectivelyHidden()) {
          if (canPlayBackgroundAudioOnly() && !state.userSeeking && !state.audioRetrying && nativeGetAPaused() && !state.audioStarting && !audioEl.ended && !state.pendingBackgroundAutoplay) {
            startLockstepPlayback();
          }
          return;
        }
        if (!state.buffering && !state.userSeeking && !state.audioRetrying && !state.videoRetrying && !state.cancelSeekWait && !state.launchingPlay && !state.holdingVideoForSync && !state.wakeSyncing && !isVideoBypassed()) {
          syncPlaybackState();
        }
      }, true);

      listen(videoEl, 'play', function(evt) {
        if (!state.wantPlaying || window.Alabaster._awaitingManualStart) {
          evt.stopImmediatePropagation();
          videoEl.autoplay = false;
          origRemoveAttr('autoplay');
          pauseVideoOnly();
          pauseAudioOnly(false);
          if (window.Alabaster._awaitingManualStart && !state.hasStartedPlayback) {
            player.removeClass('vjs-has-started');
            markPlayerPausedUI(player);
            showPlayOverlay();
          }
          return;
        }
        if (isVideoBypassed() || isEffectivelyHidden()) {
          evt.stopImmediatePropagation();
          pauseVideoOnly();
          return;
        }
        if (state.buffering || state.userSeeking || state.audioRetrying || state.videoRetrying) {
          evt.stopImmediatePropagation();
          pauseVideoOnly();
        }
      }, true);

      listen(audioEl, 'play', function(evt) {
        if (!state.wantPlaying || window.Alabaster._awaitingManualStart) {
          evt.stopImmediatePropagation();
          pauseAudioOnly(false);
          return;
        }
        if (((state.buffering || state.videoRetrying) && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) || state.userSeeking || state.audioRetrying) {
          evt.stopImmediatePropagation();
          pauseAudioOnly(false);
        }
      }, true);

      listen(videoEl, 'seeking', function(evt) {
        state.steadyPlaybackSince = 0;
        var isSilentInternalSeek = Boolean(
          !state.userSeeking && !state.buffering && (
            state.internalDepth > 0 ||
            state.internalVideoSeeking ||
            state.bgShadowSeeking ||
            state.videoRetrying ||
            state.wakeSyncing ||
            isTabWaking() ||
            isLiveSnapping() ||
            isEffectivelyHidden() ||
            compat.now() < state.internalVSeekUntil
          )
        );
        if (isSilentInternalSeek) {
          evt.stopImmediatePropagation();
          player.removeClass('vjs-seeking');
          player.removeClass('vjs-waiting');
          return;
        }
        if (state.endedCompleted || (!state.userSeeking && !state.buffering)) {
          player.removeClass('vjs-seeking');
          player.removeClass('vjs-waiting');
          if (state.endedCompleted) player.addClass('vjs-ended');
        }
        if (
          state.cancelSeekWait ||
          isVideoBypassed() ||
          state.userSeeking ||
          state.launchingPlay ||
          state.endedCompleted
        ) {
          return;
        }
        var vTarget = nativeGetVTime();
        var master = getMasterAnchorTime();
        var dur = getAuthoritativeDuration() || 0;
        if (vTarget < 0.05 && master > 0.5) {
          if (isLoopActive() && dur > 0 && master >= dur - 1.2) {
            restartLoopFromBeginning();
            return;
          }
          setVideoTimeInternally(master);
          return;
        }
        if (Math.abs(vTarget - master) < 0.08) {
          return;
        }
        if (!videoEl.controls) {
          if (Math.abs(vTarget - master) > 0.22) {
            setVideoTimeInternally(master);
          }
          return;
        }
        if (!nativeGetAPaused()) {
          pauseAudioOnly(false);
        }
        beginExternalUserSeek(vTarget);
      }, true);

      listen(videoEl, 'seeked', function(evt) {
        if (state.bgShadowSeeking && isEffectivelyHidden() && !state.userSeeking) {
          state.bgShadowSeeking = false;
          state.internalVideoSeeking = false;
          if (evt) evt.stopImmediatePropagation();
          player.removeClass('vjs-seeking');
          player.removeClass('vjs-waiting');
          if (state.bgWarmingVideo) {
            maintainHiddenVideoBuffer(compat.now(), true);
          }
          return;
        }
        if (state.internalVideoSeeking) {
          state.internalVideoSeeking = false;
        }
        if (!state.userSeeking && !state.buffering) {
          player.removeClass('vjs-seeking');
          player.removeClass('vjs-waiting');
          if (state.endedCompleted) player.addClass('vjs-ended');
        }
        if (state.videoRetrying || state.wakeSyncing) {
          return;
        }
        if (isLiveSnapping()) {
          state.liveSnapUntil = 0;
          var snapNow = compat.now();
          state.lastCorrectionAt = snapNow;
          state.playGraceUntil = Math.max(state.playGraceUntil, snapNow + 450);
          state.steadyPlaybackSince = snapNow + 180;
          if (state.wantPlaying && !isVideoBypassed() && !isEffectivelyHidden() && nativeGetVPaused() && !nativeGetVEnded() && videoEl.readyState >= 2) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          return;
        }
        if (state.userSeeking) {
          completeUserSeek();
        } else if (state.wantPlaying && !state.audioRetrying && !state.videoRetrying && !state.cancelSeekWait && !state.launchingPlay && !state.holdingVideoForSync && !state.wakeSyncing) {
          if (state.buffering || (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && nativeGetVPaused()) || nativeGetAPaused()) {
            syncPlaybackState();
          }
        }
      }, true);

      listen(audioEl, 'seeked', function() {
        if (state.internalAudioSeeking) {
          state.internalAudioSeeking = false;
        }
        if (state.audioRetrying || state.wakeSyncing || isLiveSnapping() || isTabWaking()) {
          return;
        }
        if (state.userSeeking) {
          completeUserSeek();
        } else if (state.wantPlaying && !state.cancelSeekWait && !state.launchingPlay && !state.holdingVideoForSync) {
          if (state.videoRetrying && !isVideoBypassed() && !canPlayBackgroundAudioOnly()) return;
          if (state.buffering || (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && nativeGetVPaused()) || nativeGetAPaused()) {
            syncPlaybackState();
          }
        }
      }, false);

      listen(audioEl, 'timeupdate', function() {
        if (!state.wantPlaying) {
          if (!nativeGetAPaused() && !state.audioFadingOut) pauseAudioOnly(false);
          return;
        }
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        var currentlyHidden = isEffectivelyHidden();
        var bgAudioOnly = canPlayBackgroundAudioOnly();
        var vEndedOrNearEnd = isStreamNearItsEnd(videoEl, true);
        if (!isVideoBypassed() && !bgAudioOnly && !state.wakeSyncing && !isTabWaking() && !isLiveSnapping() && !isInPlayGrace() && !state.launchingPlay && !state.holdingVideoForSync && !vEndedOrNearEnd) {
          if (state.buffering || state.userSeeking || state.videoRetrying || nativeGetVPaused() || videoEl.seeking) {
            pauseAudioOnly(false);
            return;
          }
        }
        if (state.userSeeking || (state.buffering && !bgAudioOnly)) return;
        var aCur = nativeGetATime();
        if (aCur > 0.05) {
          if (canAcceptLiveAudioAdvance(aCur)) {
            state.savedMasterTime = aCur;
          }
          state.hasStartedPlayback = true;
          state.initialAutoplayAttempt = false;
          state.pendingBackgroundAutoplay = false;
          hidePlayOverlay();
          clearErrorOverlayOnHealthyStream();
        }
        getAuthoritativeDuration();
        updateMediaSessionPosition();
        if (isVideoBypassed() || bgAudioOnly || vEndedOrNearEnd) {
          runInternal(function() {
            player.trigger('timeupdate');
          });
          if (currentlyHidden && bgAudioOnly && !isVideoBypassed()) {
            maintainHiddenVideoBuffer(compat.now(), false);
          }
          if (isPlaybackCompleted()) {
            onStreamEnded();
          }
        }
      }, false);

      listen(videoEl, 'waiting', function(evt) {
        state.steadyPlaybackSince = 0;
        if (!state.buffering && !state.userSeeking) {
          evt.stopImmediatePropagation();
          player.removeClass('vjs-waiting');
          player.removeClass('vjs-seeking');
        }
      }, true);

      listen(audioEl, 'waiting', function() {
        state.steadyPlaybackSince = 0;
        if (state.audioRetrying || state.videoRetrying || canPlayBackgroundAudioOnly() || state.launchingPlay || !state.wantPlaying || state.userSeeking || state.endedCompleted || isPlaybackCompleted() || isStreamNearItsEnd(audioEl, false)) return;
        var aLead = bufferMonitor.ahead(audioEl, nativeGetATime());
        if (audioEl.readyState < 2 && aLead < 0.04) {
          setBufferSpinner(true);
          freezeBothStreams();
          armNetworkWatchdog();
        }
      }, false);

      var onDataBuffered = function() {
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        getAuthoritativeDuration();
        if (videoEl.readyState >= 2 && audioEl.readyState >= 2) {
          clearErrorOverlayOnHealthyStream();
        }
        if (state.bgWarmingVideo && isEffectivelyHidden()) {
          maintainHiddenVideoBuffer(compat.now(), true);
        }
        if (state.audioRetrying) return;
        if (state.videoRetrying && !isVideoBypassed() && !canPlayBackgroundAudioOnly()) return;
        if (state.userSeeking) return completeUserSeek();
        if (!state.wantPlaying || isPlaybackCompleted()) return;
        if (state.cancelSeekWait || state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing) return;
        if (!nativeGetAPaused() && (isTabWaking() || isLiveSnapping())) {
          return;
        }
        if (state.buffering || (!isVideoBypassed() && !canPlayBackgroundAudioOnly() && nativeGetVPaused() && !nativeGetVEnded()) || (nativeGetAPaused() && !audioEl.ended && !state.pendingBackgroundAutoplay)) {
          syncPlaybackState();
        }
      };

      listen(videoEl, ['canplay', 'canplaythrough', 'playing', 'progress', 'loadeddata'], onDataBuffered, false);
      listen(audioEl, ['canplay', 'canplaythrough', 'playing', 'progress', 'loadeddata'], onDataBuffered, false);
      listen(videoEl, 'loadedmetadata', function() {
        var authDurV = getAuthoritativeDuration();
        if (authDurV > 0 && isFinite(authDurV) && player.cache_ && player.cache_.duration !== authDurV) {
          player.cache_.duration = authDurV;
          player.trigger('durationchange');
        }
        updateMediaSessionMetadata();
        onDataBuffered();
      }, false);
      listen(audioEl, 'loadedmetadata', function() {
        var authDurA = getAuthoritativeDuration();
        if (authDurA > 0 && isFinite(authDurA) && player.cache_ && player.cache_.duration !== authDurA) {
          player.cache_.duration = authDurA;
          player.trigger('durationchange');
        }
        updateMediaSessionMetadata();
        onDataBuffered();
      }, false);

      player.on('volumechange', enforceRateAndVolume);
      listen(videoEl, 'volumechange', enforceRateAndVolume, false);
      listen(audioEl, 'volumechange', applyAudioOutputVolume, false);

      player.on('ratechange', function() {
        if (!state.rateTransitionTimer && compat.now() >= (window.Alabaster._rateChangeGraceUntil || 0)) {
          var liveRate = videoEl.playbackRate || player.playbackRate() || 1;
          if (liveRate > 0 && isFinite(liveRate)) {
            window.Alabaster._targetPlaybackRate = liveRate;
          }
        }
        enforceRateAndVolume();
        updateMediaSessionPosition();
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
      });

      var onStreamEnded = function(evt) {
        if (evt && evt.target === videoEl) {
          evt.stopImmediatePropagation();
          if (!audioEl.ended) {
            var rawADur = (nativeGetADur ? nativeGetADur() : audioEl.duration) || getAuthoritativeDuration() || 0;
            var aCurCheck = nativeGetATime() || 0;
            if (rawADur <= 0 || aCurCheck < rawADur - 0.06) {
              setBufferSpinner(false);
              if (state.wantPlaying && !state.audioRetrying && nativeGetAPaused() && !state.audioStarting && audioEl.readyState >= 2 && !audioEl.seeking) {
                runInternal(function() { compat.safePlay(nativeAudioPlay); });
              }
              return;
            }
          }
        }
        if (evt && evt.target === audioEl && !nativeGetVEnded() && !isVideoBypassed() && !isEffectivelyHidden()) {
          var rawVDur = (nativeGetVDur ? nativeGetVDur() : 0) || getAuthoritativeDuration() || 0;
          var vCurCheck = nativeGetVTime() || 0;
          if (rawVDur > 0 && vCurCheck < rawVDur - 0.06) {
            setBufferSpinner(false);
            if (state.wantPlaying && !state.videoRetrying && nativeGetVPaused() && videoEl.readyState >= 2 && !videoEl.seeking) {
              runInternal(function() { compat.safePlay(nativeVideoPlay); });
            }
            return;
          }
        }
        if (state.handlingEnded) return;
        state.handlingEnded = true;
        try {
          stopBackgroundVideoWarming(true);
          cancelVideoHold();
          clearLaunchPoll();
          cancelWakeSync();
          clearWakeFrameCheck();
          clearRateTransitionTimer();
          clearAudioFadeTimer();
          var repSec = window.Alabaster._repeatSection;
          var hasRepeatSection = Boolean(repSec && repSec.active && repSec.end > repSec.start);
          var loopEnabled = isLoopActive();
          clearPendingWait();
          clearWatchdog();
          setBufferSpinner(false);
          state.userSeeking = false;
          state.internalVideoSeeking = false;
          state.internalAudioSeeking = false;
          state.launchingPlay = false;
          state.audioStarting = false;
          state.audioWakeRetryCount = 0;
          state.endStallSince = 0;

          if (hasRepeatSection) {
            repSec.lastJumpAt = compat.now();
            restartLoopFromPoint(repSec.start);
            return;
          }

          if (!loopEnabled) {
            var endDur = getAuthoritativeDuration() || Math.max(nativeGetVTime() || 0, nativeGetATime() || 0, state.savedMasterTime || 0);
            state.bgAudioAllowed = false;
            state.wantPlaying = false;
            state.endedCompleted = true;
            state.endedAtTime = endDur;
            state.savedMasterTime = endDur;
            if (endDur > 0 && isFinite(endDur) && player.cache_) {
              player.cache_.duration = endDur;
            }
            freezeBothStreams({ alignToAnchor: false });
            shield.deactivate();
            setBufferSpinner(false);
            updateSyncTelemetry();
            markPlayerPausedUI(player);
            player.addClass('vjs-ended');
            if (typeof player.userActive === 'function') {
              try { player.userActive(true); } catch (_) {}
            }
            runInternal(function() {
              player.trigger('durationchange');
              player.trigger('timeupdate');
              player.trigger('pause');
              player.trigger('ended');
            });
            if (player.controlBar && player.controlBar.playToggle && typeof player.controlBar.playToggle.handleEnded === 'function') {
              try { player.controlBar.playToggle.handleEnded(); } catch (_) {}
            }
            if (navigator.mediaSession) navigator.mediaSession.playbackState = 'none';
            return;
          }
          restartLoopFromBeginning();
        } finally {
          state.handlingEnded = false;
        }
      };

      listen(videoEl, 'ended', onStreamEnded, true);
      listen(audioEl, 'ended', onStreamEnded, false);

      var handleTabVisibility = function() {
        var currentlyHidden = Boolean(document.hidden);
        if (currentlyHidden === state.hidden) return;
        state.hidden = currentlyHidden;
        state.steadyPlaybackSince = 0;
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();

        if (isInPiP()) {
          return;
        }

        if (currentlyHidden) {
          state.hiddenAt = compat.now();
          state.lastHiddenVideoSyncAt = state.hiddenAt;
          state.lastBgBufferCheckAt = 0;
          state.lastBgNudgeAt = 0;
          if (!state.wantPlaying) {
            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            clearWatchdog();
            clearPendingWait();
            if (state.launchingPlay) {
              state.launchingPlay = false;
              state.audioStarting = false;
              state.sequence++;
            }
            state.wasHiddenWhilePaused = true;
            return;
          }
          var aCur = nativeGetATime();
          if (canAcceptLiveAudioAdvance(aCur)) {
            state.savedMasterTime = aCur;
          }
          getAuthoritativeDuration();
          var canContinueInBg = Boolean(
            isVideoBypassed() || (
              !state.userSeeking &&
              !state.buffering &&
              !state.audioRetrying &&
              !state.videoRetrying &&
              !state.videoNeedsReloadOnPlay &&
              !videoEl.error &&
              (
                (state.hasStartedPlayback && !nativeGetAPaused() && videoEl.readyState >= 2) ||
                (isVideoReadyForBackground() && bufferMonitor.canPlayCleanly(audioEl, getRequiredAudioBuffer(getMinPlayBuffer()), 0, aCur))
              )
            )
          );
          state.bgAudioAllowed = canContinueInBg;
          clearWatchdog();
          clearPendingWait();
          if (state.launchingPlay) {
            state.launchingPlay = false;
            state.audioStarting = false;
            state.sequence++;
          }
          if (!canContinueInBg) {
            state.bgWarmingVideo = false;
            state.bgShadowSeeking = false;
            state.bgWarmStartAt = 0;
            videoEl.preload = 'auto';
            pauseVideoOnly();
            pauseAudioOnly(false);
            if (!isPlaybackCompleted()) {
              setBufferSpinner(true);
              armNetworkWatchdog();
            }
            return;
          }
          stopBackgroundVideoWarming(true);
          if (!state.userSeeking && !state.audioRetrying && !isPlaybackCompleted()) {
            shield.activate();
            pauseVideoOnly();
            setBufferSpinner(false);
            if (nativeGetAPaused() && !state.audioStarting && !audioEl.ended && !state.pendingBackgroundAutoplay) {
              startLockstepPlayback();
            }
          }
          return;
        }

        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(false);
        videoEl.preload = 'auto';
        var hiddenDur = state.hiddenAt > 0 ? (compat.now() - state.hiddenAt) : 0;
        state.lastHiddenDurationMs = hiddenDur;
        state.hiddenAt = 0;
        state.vStallSince = 0;
        state.aStallSince = 0;
        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
        state.starveTicks = 0;
        state.alignedForAnchor = null;
        state.alignAttemptCount = 0;

        if (state.pendingBackgroundAutoplay && !window.Alabaster._awaitingManualStart) {
          state.pendingBackgroundAutoplay = false;
          state.audioStarting = false;
          state.launchingPlay = false;
          state.sequence++;
          state.wantPlaying = true;
          state.startupShieldUntil = compat.now() + config.startupProtectionMs;
          syncPlaybackState();
          return;
        }

        if (state.wantPlaying && !state.userSeeking && (state.audioStarting || (!state.hasStartedPlayback && (nativeGetATime() || 0) < 0.05))) {
          state.audioStarting = false;
          state.launchingPlay = false;
          state.sequence++;
          syncPlaybackState();
          return;
        }

        if (!state.wantPlaying) {
          state.wasHiddenWhilePaused = true;
          setBufferSpinner(false);
          clearWatchdog();
          clearPendingWait();
          if (!state.videoRetrying && videoEl.readyState === 0 && state.savedMasterTime > 0.05) {
            reprimeEvictedVideo(state.savedMasterTime, true);
          }
          return;
        }

        if (state.audioRetrying || state.videoRetrying) return;

        if (state.userSeeking) {
          completeUserSeek();
          return;
        }

        getAuthoritativeDuration();

        if (isPlaybackCompleted() || audioEl.ended) {
          if (!state.endedCompleted) {
            onStreamEnded();
          } else {
            var completedDur = getAuthoritativeDuration() || state.endedAtTime || state.savedMasterTime || 0;
            if (completedDur > 0) {
              state.endedAtTime = completedDur;
              state.savedMasterTime = completedDur;
            }
            setBufferSpinner(false);
            markPlayerPausedUI(player);
            player.addClass('vjs-ended');
            runInternal(function() {
              player.trigger('durationchange');
              player.trigger('timeupdate');
            });
          }
          return;
        }

        if (window.Alabaster.audioOnly) return;

        if (state.videoNeedsReloadOnPlay && (videoEl.error || videoEl.networkState === 3 || videoEl.readyState < 2)) {
          state.videoNeedsReloadOnPlay = false;
          triggerSilentVideoRetry();
          return;
        }

        shield.activate();

        if (!nativeGetAPaused()) {
          resyncVideoToLiveAudioOnWake(0);
          runInternal(function() {
            player.trigger('durationchange');
            player.trigger('timeupdate');
          });
          return;
        }

        syncPlaybackState();
      };

      listen(document, 'visibilitychange', handleTabVisibility, false);
      listen(videoEl, 'leavepictureinpicture', function() {
        if (document.hidden && !isVideoBypassed()) {
          var canKeepBgAfterPip = Boolean(
            state.wantPlaying &&
            !state.userSeeking &&
            !state.buffering &&
            !state.audioRetrying &&
            !state.videoRetrying &&
            !state.videoNeedsReloadOnPlay &&
            !videoEl.error &&
            ((state.hasStartedPlayback && !nativeGetAPaused() && videoEl.readyState >= 2) || (isVideoReadyForBackground() && bufferMonitor.canPlayCleanly(audioEl, getRequiredAudioBuffer(getMinPlayBuffer()), 0, nativeGetATime())))
          );
          state.bgAudioAllowed = canKeepBgAfterPip;
          if (canKeepBgAfterPip) {
            stopBackgroundVideoWarming(true);
            pauseVideoOnly();
          } else if (state.wantPlaying) {
            videoEl.preload = 'auto';
            pauseVideoOnly();
            pauseAudioOnly(false);
          } else {
            stopBackgroundVideoWarming(true);
          }
        }
      }, false);
      listen(videoEl, 'enterpictureinpicture', function() {
        state.bgAudioAllowed = false;
        stopBackgroundVideoWarming(false);
        videoEl.preload = 'auto';
        if (state.wantPlaying && !state.userSeeking && !state.buffering && !state.videoRetrying && !isVideoBypassed() && !nativeGetAPaused() && nativeGetVPaused()) {
          resyncVideoToLiveAudioOnWake(0);
        }
      }, false);
      listen(window, 'pagehide', function() {
        if (state.wantPlaying) {
          var aCur = nativeGetATime();
          if (canAcceptLiveAudioAdvance(aCur)) {
            state.savedMasterTime = aCur;
          }
        } else {
          state.wasHiddenWhilePaused = true;
        }
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        } else {
          clearWakeFrameCheck();
          if (state.wantPlaying && !isInPiP()) {
            pauseVideoOnly();
          }
        }
      }, false);
      listen(window, 'pageshow', function() {
        if (Boolean(document.hidden) !== state.hidden) handleTabVisibility();
      }, false);

      state.tickTimer = setInterval(function() {
        var now = compat.now();
        if (Boolean(document.hidden) !== state.hidden) {
          handleTabVisibility();
        }
        getAuthoritativeDuration();

        var hiddenEffective = isEffectivelyHidden();
        if (!hiddenEffective || (now - state.lastHiddenTelemetryAt) >= 250) {
          state.lastHiddenTelemetryAt = now;
          updateSyncTelemetry();
        }

        var vPaused = nativeGetVPaused();
        var aPaused = nativeGetAPaused();
        var vEndedNative = nativeGetVEnded();
        var aEndedNative = Boolean(audioEl.ended);
        if (!hiddenEffective) {
          var isSteadyNow = Boolean(
            state.wantPlaying &&
            !vPaused &&
            !aPaused &&
            !videoEl.seeking &&
            !audioEl.seeking &&
            !vEndedNative &&
            !aEndedNative &&
            videoEl.readyState >= 3 &&
            !state.buffering &&
            !state.userSeeking &&
            !state.audioRetrying &&
            !state.videoRetrying &&
            !state.launchingPlay &&
            !state.holdingVideoForSync &&
            !state.wakeSyncing &&
            !isTabWaking() &&
            !isLiveSnapping() &&
            state.steadyPlaybackSince > 0 &&
            now >= state.steadyPlaybackSince
          );
          sampleVideoFrameStats(videoEl, isSteadyNow);
        }

        if (state.wantPlaying && isPlaybackCompleted()) {
          onStreamEnded();
          return;
        }

        var timeBuf = state.buffering ? (now - state.bufferStartTime) : 0;

        if (state.buffering && state.bufferStartTime > 0) {
          var dur = getAuthoritativeDuration() || 0;
          if (dur > 1200 && timeBuf > 120000 && window.Alabaster._showLoopedIndicator) {
            window.Alabaster._showLoopedIndicator();
          }
        }

        if (state.buffering && bufferPctEl) {
          var needed = getMinResumeBuffer();
          if (timeBuf > 4000) needed = Math.max(0.12, Math.min(0.24, needed));
          else if (timeBuf > 1800) needed = Math.max(0.2, needed * 0.5);

          var aLead = bufferMonitor.ahead(audioEl, nativeGetATime());
          var vLead = bufferMonitor.ahead(videoEl, nativeGetVTime());
          var minLead = (isVideoBypassed() || canPlayBackgroundAudioOnly()) ? aLead : Math.min(aLead, vLead);

          var pct = Math.floor((minLead / needed) * 100);
          if (isNaN(pct) || !isFinite(pct) || pct < 0) pct = 0;
          if (pct > 99 || minLead >= needed) pct = 99;

          bufferPctEl.textContent = pct + '%';
          bufferPctEl.style.display = 'block';
        } else if (bufferPctEl) {
          bufferPctEl.style.display = 'none';
        }

        if (state.audioRetrying) {
          return;
        }

        if (state.videoRetrying && !canPlayBackgroundAudioOnly() && !isVideoBypassed()) {
          return;
        }

        if (checkAudioBufferHealth(now)) {
          return;
        }

        if (checkVideoBufferHealth(now)) {
          return;
        }

        if (state.userSeeking) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          state.endStallSince = 0;
          if (!aPaused || !vPaused) freezeBothStreams();
          if ((!isVideoBypassed() && !canPlayBackgroundAudioOnly() && videoEl.seeking) || audioEl.seeking) {
            return;
          }
          completeUserSeek();
          return;
        }

        if (!state.wantPlaying) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          state.endStallSince = 0;
          if (state.buffering) setBufferSpinner(false);
          if (!vPaused) pauseVideoOnly();
          if (!aPaused && !state.audioFadingOut) pauseAudioOnly(false);
          if (window.Alabaster._awaitingManualStart && !state.hasStartedPlayback) {
            if (!window.Alabaster._playOverlayPending) {
              showPlayOverlay();
            }
            if (player.hasClass && player.hasClass('vjs-has-started')) {
              player.removeClass('vjs-has-started');
            }
          }
          if (player.hasClass && (player.hasClass('vjs-playing') || player.hasClass('vjs-waiting') || player.hasClass('vjs-seeking'))) {
            markPlayerPausedUI(player);
          }
          if (state.endedCompleted && player.hasClass && !player.hasClass('vjs-ended')) {
            player.addClass('vjs-ended');
            if (player.controlBar && player.controlBar.playToggle && typeof player.controlBar.playToggle.handleEnded === 'function') {
              try { player.controlBar.playToggle.handleEnded(); } catch (_) {}
            }
          }
          return;
        }

        enforceRateAndVolume();

        var liveAudio = nativeGetATime();
        var liveVideo = nativeGetVTime();
        var rawVDurNow = (nativeGetVDur ? nativeGetVDur() : 0) || getAuthoritativeDuration() || 0;
        var rawADurNow = (nativeGetADur ? nativeGetADur() : audioEl.duration) || getAuthoritativeDuration() || 0;
        var vFinishedAtEnd = Boolean(vEndedNative || (rawVDurNow > 0 && rawVDurNow - liveVideo <= 0.06 && vPaused));
        var aFinishedAtEnd = Boolean(aEndedNative || (rawADurNow > 0 && rawADurNow - liveAudio <= 0.06 && aPaused));

        if (!state.userSeeking && !state.buffering && !audioEl.seeking && !aPaused && liveAudio > 0.05) {
          if (canAcceptLiveAudioAdvance(liveAudio)) {
            state.savedMasterTime = liveAudio;
          }
          state.hasStartedPlayback = true;
          state.initialAutoplayAttempt = false;
          state.pendingBackgroundAutoplay = false;
          hidePlayOverlay();
          clearErrorOverlayOnHealthyStream();
        }

        if (vFinishedAtEnd && aFinishedAtEnd) {
          state.endStallSince = 0;
          onStreamEnded();
          return;
        }

        if ((isVideoBypassed() || canPlayBackgroundAudioOnly()) && aFinishedAtEnd) {
          state.endStallSince = 0;
          onStreamEnded();
          return;
        }

        if (vFinishedAtEnd && !aFinishedAtEnd) {
          setBufferSpinner(false);
          var aNotMovingEnd = Math.abs(liveAudio - state.prevAudioTime) < 0.0005;
          state.prevAudioTime = liveAudio;
          if (rawADurNow > 0 && liveAudio >= rawADurNow - 1.5 && aNotMovingEnd && (aPaused || audioEl.readyState >= 3 || audioEl.networkState !== 2)) {
            if (!state.endStallSince) state.endStallSince = now;
            if (now - state.endStallSince >= 650) {
              state.endStallSince = 0;
              onStreamEnded();
              return;
            }
          } else {
            state.endStallSince = 0;
          }
          if (aPaused && !aEndedNative && !state.audioStarting && audioEl.readyState >= 2 && !audioEl.seeking) {
            runInternal(function() { compat.safePlay(nativeAudioPlay); });
          }
          return;
        }

        if (aFinishedAtEnd && !vFinishedAtEnd && !isVideoBypassed() && !hiddenEffective) {
          setBufferSpinner(false);
          var vNotMovingEnd = Math.abs(liveVideo - state.prevVideoTime) < 0.0005;
          state.prevVideoTime = liveVideo;
          if (rawVDurNow > 0 && liveVideo >= rawVDurNow - 1.5 && vNotMovingEnd && (vPaused || videoEl.readyState >= 3 || videoEl.networkState !== 2)) {
            if (!state.endStallSince) state.endStallSince = now;
            if (now - state.endStallSince >= 650) {
              state.endStallSince = 0;
              onStreamEnded();
              return;
            }
          } else {
            state.endStallSince = 0;
          }
          if (vPaused && !vEndedNative && videoEl.readyState >= 2 && !videoEl.seeking) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          return;
        }

        if (state.holdingVideoForSync) {
          return;
        }

        if (state.wakeSyncing) {
          var aNearWake = isStreamNearItsEnd(audioEl, false);
          if (!aNearWake && !aPaused && (audioEl.readyState < 2 || bufferMonitor.ahead(audioEl, liveAudio) < 0.04)) {
            cancelWakeSync();
            setBufferSpinner(true);
            freezeBothStreams();
            armNetworkWatchdog();
          }
          return;
        }

        if (isLiveSnapping()) {
          if (videoEl.seeking || audioEl.seeking || videoEl.readyState < 2) {
            return;
          }
          state.liveSnapUntil = 0;
          state.lastCorrectionAt = now;
          state.playGraceUntil = Math.max(state.playGraceUntil, now + 450);
          state.steadyPlaybackSince = now + 180;
          if (vPaused && !vEndedNative && videoEl.readyState >= 2) {
            runInternal(function() { compat.safePlay(nativeVideoPlay); });
          }
          if (aPaused && !aEndedNative && !state.audioStarting && audioEl.readyState >= 2 && !audioEl.seeking) {
            runInternal(function() { compat.safePlay(nativeAudioPlay); });
          }
          return;
        }

        if (isTabWaking()) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          if (!aPaused) {
            if (videoEl.readyState === 0) {
              reprimeEvictedVideo(liveAudio, false);
            } else if (vPaused && !videoEl.seeking && videoEl.readyState >= 2) {
              resyncVideoToLiveAudioOnWake(0);
            }
            return;
          }
        }

        if (state.launchingPlay || state.audioStarting || state.cancelSeekWait) {
          if (hiddenEffective && !isVideoBypassed()) {
            maintainHiddenVideoBuffer(now, false);
          }
          return;
        }

        var vNearEndNow = isStreamNearItsEnd(videoEl, true);
        var aNearEndNow = isStreamNearItsEnd(audioEl, false);

        if (isVideoBypassed()) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          if (aPaused && !aEndedNative && !state.audioStarting && !audioEl.seeking && audioEl.readyState >= 2) {
            setBufferSpinner(false);
            prepareAudioSilentForPlay();
            runInternal(function() {
              var pAoR = compat.safePlay(nativeAudioPlay);
              if (pAoR && typeof pAoR.then === 'function') {
                pAoR.then(fadeAudioInSmoothly, function() {});
              } else {
                fadeAudioInSmoothly();
              }
            });
          }
          return;
        }

        if (hiddenEffective) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          if (!vPaused) pauseVideoOnly();
          if (!state.bgAudioAllowed) {
            if (!aPaused && !state.audioFadingOut) {
              pauseAudioOnly(false);
            }
            if (videoEl.preload !== 'auto') {
              videoEl.preload = 'auto';
            }
            var masterWait = getMasterAnchorTime();
            if (videoEl.readyState === 0 && (videoEl.networkState === 0 || videoEl.networkState === 3) && !state.videoRetrying) {
              reprimeEvictedVideo(masterWait, false);
            } else if (!videoEl.seeking && videoEl.readyState >= 1 && Math.abs((nativeGetVTime() || 0) - masterWait) > 0.35 && !bufferMonitor.isTimeBuffered(videoEl, masterWait, Math.min(getMinPlayBuffer(), 0.25)) && !state.videoRetrying) {
              setVideoTimeInternally(masterWait);
            }
            if (!state.pendingBackgroundAutoplay) {
              syncPlaybackState();
            }
            return;
          }
          if (aPaused && !aEndedNative && !state.audioStarting && !audioEl.seeking && !state.pendingBackgroundAutoplay) {
            startLockstepPlayback();
          } else if (!aEndedNative) {
            maintainHiddenVideoBuffer(now, false);
          }
          return;
        }

        if (state.buffering) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          state.starveTicks = 0;
          if (!aPaused || !vPaused) freezeBothStreams();
          syncPlaybackState();
          return;
        }

        if (videoEl.readyState === 0 && !vNearEndNow) {
          reprimeEvictedVideo(liveAudio || getMasterAnchorTime(), false);
          return;
        }

        var vNow = liveVideo;
        var aNow = liveAudio;
        var vSameFrame = Math.abs(vNow - state.prevVideoTime) < 0.0005;
        var aSameFrame = Math.abs(aNow - state.prevAudioTime) < 0.0005;

        var vAhead = bufferMonitor.ahead(videoEl, vNow);
        var aAhead = bufferMonitor.ahead(audioEl, aNow);

        var videoStarved = !vNearEndNow && !videoEl.seeking && vSameFrame && ((videoEl.readyState < 2 && vAhead < 0.12) || (videoEl.readyState < 3 && vAhead < 0.08));
        var audioStarved = !aNearEndNow && !audioEl.seeking && aSameFrame && ((audioEl.readyState < 2 && aAhead < 0.12) || (audioEl.readyState < 3 && aAhead < 0.08));

        if (videoStarved || audioStarved) {
          state.starveTicks++;
          if (state.starveTicks >= 6) {
            state.starveTicks = 0;
            state.avgDrift = 0;
            state.aheadDriftSince = 0;
            state.behindDriftSince = 0;
            state.severeDriftSince = 0;
            setBufferSpinner(true);
            if (!aPaused || !vPaused) freezeBothStreams();
            armNetworkWatchdog();
          }
          return;
        }
        state.starveTicks = 0;

        if (vPaused || aPaused) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          if (vPaused && aPaused) {
            syncPlaybackState();
            return;
          }
          if (vPaused && !aPaused && !vNearEndNow && !videoEl.seeking && videoEl.readyState >= 2) {
            if (Math.abs(vNow - aNow) <= 0.12 && (vAhead >= Math.min(0.25, getMinPlayBuffer()) || vNearEndNow)) {
              runInternal(function() { compat.safePlay(nativeVideoPlay); });
              return;
            }
          }
          if (isInPlayGrace()) {
            return;
          }
          if (!isTabWaking() && !vNearEndNow && !aNearEndNow) {
            if (!aPaused) pauseAudioOnly(false);
            if (!vPaused) pauseVideoOnly();
          }
          syncPlaybackState();
          return;
        }

        var inGrace = isInPlayGrace();
        var vNotMoving = !vEndedNative && !vNearEndNow && vSameFrame;
        var aNotMoving = !aEndedNative && !aNearEndNow && aSameFrame;

        if (vNotMoving) {
          if (!state.vStallSince) state.vStallSince = now;
        } else {
          state.vStallSince = 0;
        }

        if (aNotMoving) {
          if (!state.aStallSince) state.aStallSince = now;
        } else {
          state.aStallSince = 0;
        }

        var vStalledDur = state.vStallSince ? (now - state.vStallSince) : 0;
        var aStalledDur = state.aStallSince ? (now - state.aStallSince) : 0;
        var rateScale = Math.max(1, 1 / Math.max(0.25, getTargetPlaybackRate()));

        if (!aPaused && !aEndedNative && !aNearEndNow && aStalledDur >= Math.round(900 * rateScale) && !vNotMoving) {
          state.vStallSince = 0;
          state.aStallSince = 0;
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          var stuckPos = Math.max(aNow, vNow);
          freezeBothStreams();
          prepareCleanAudioResume();
          seekAudioAndWait(stuckPos, function() {
            syncPlaybackState();
          });
          return;
        }

        if (!vPaused && !vEndedNative && !vNearEndNow && vStalledDur >= Math.round(750 * rateScale) && !aNotMoving) {
          state.vStallSince = 0;
          state.aStallSince = 0;
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          if (bufferMonitor.isTimeBuffered(videoEl, aNow, 0.25)) {
            resyncVideoToLiveAudioOnWake(0);
          } else {
            freezeBothStreams();
            setBufferSpinner(true);
            seekVideoAndWait(aNow, function() {
              syncPlaybackState();
            });
          }
          return;
        }

        if (!inGrace) {
          var stallLimitMs = Math.round((isHeavyStream() ? 950 : 750) * rateScale);

          if ((vStalledDur >= stallLimitMs && videoEl.readyState < 3 && vAhead < 0.15) ||
              (aStalledDur >= stallLimitMs && audioEl.readyState < 3 && aAhead < 0.15)) {
            state.vStallSince = 0;
            state.aStallSince = 0;
            state.avgDrift = 0;
            state.aheadDriftSince = 0;
            state.behindDriftSince = 0;
            state.severeDriftSince = 0;
            setBufferSpinner(true);
            freezeBothStreams();
            armNetworkWatchdog();
            return;
          }
        } else {
          var graceStallLimitMs = Math.round((isHeavyStream() ? 1500 : 1200) * rateScale);
          if ((vStalledDur >= graceStallLimitMs && !vPaused && videoEl.readyState < 3 && vAhead < 0.15) ||
              (aStalledDur >= graceStallLimitMs && !aPaused && audioEl.readyState < 3 && aAhead < 0.15)) {
            state.vStallSince = 0;
            state.aStallSince = 0;
            state.avgDrift = 0;
            state.aheadDriftSince = 0;
            state.behindDriftSince = 0;
            state.severeDriftSince = 0;
            setBufferSpinner(true);
            freezeBothStreams();
            armNetworkWatchdog();
            return;
          }
        }

        state.prevVideoTime = vNow;
        state.prevAudioTime = aNow;

        if (videoEl.seeking || audioEl.seeking) {
          return;
        }

        if (vEndedNative || aEndedNative || vNearEndNow || aNearEndNow) {
          state.avgDrift = 0;
          state.aheadDriftSince = 0;
          state.behindDriftSince = 0;
          state.severeDriftSince = 0;
          if (player.hasClass && (player.hasClass('vjs-waiting') || player.hasClass('vjs-seeking'))) {
            player.removeClass('vjs-waiting');
            player.removeClass('vjs-seeking');
          }
          var bothNearEnd = (rawVDurNow > 0 && rawVDurNow - vNow <= 1.2) && (rawADurNow > 0 && rawADurNow - aNow <= 1.2);
          var bothStoppedEnd = (vSameFrame || vEndedNative) && (aSameFrame || aEndedNative);
          if (bothNearEnd && bothStoppedEnd && (vPaused || videoEl.readyState >= 3 || videoEl.networkState !== 2) && (aPaused || audioEl.readyState >= 3 || audioEl.networkState !== 2)) {
            if (!state.endStallSince) state.endStallSince = now;
            if (now - state.endStallSince >= 700) {
              state.endStallSince = 0;
              onStreamEnded();
              return;
            }
          } else {
            state.endStallSince = 0;
          }
          return;
        }
        state.endStallSince = 0;

        state.avgDrift = 0;
        state.aheadDriftSince = 0;
        state.behindDriftSince = 0;
        state.severeDriftSince = 0;
      }, config.tickMs);

      updateMediaSessionMetadata();

      if (navigator.mediaSession && typeof navigator.mediaSession.setActionHandler === 'function') {
        var sessionHandlers = {
          play: function() {
            state.hasUserGesture = true;
            state.initialAutoplayAttempt = false;
            unlockManualStart();
            videoEl.play();
          },
          pause: function() {
            markExplicitUserPause({ isTrusted: true });
            videoEl.pause();
          },
          stop: function() {
            markExplicitUserPause({ isTrusted: true });
            videoEl.pause();
          },
          seekto: function(details) {
            if (!details || details.seekTime == null) return;
            beginExternalUserSeek(details.seekTime);
          },
          seekbackward: function(details) {
            var step = (details && details.seekOffset) || 10;
            beginExternalUserSeek(Math.max(0, getAuthoritativeTime() - step));
          },
          seekforward: function(details) {
            var step = (details && details.seekOffset) || 10;
            var dur = getAuthoritativeDuration() || Infinity;
            beginExternalUserSeek(Math.min(dur, getAuthoritativeTime() + step));
          }
        };
        Object.keys(sessionHandlers).forEach(function(act) {
          try { navigator.mediaSession.setActionHandler(act, sessionHandlers[act]); } catch (_) {}
        });
      }

      if (wantsAutoplay) {
        state.wantPlaying = true;
        state.initialAutoplayAttempt = true;
        state.startupShieldUntil = compat.now() + config.startupProtectionMs;
        syncPlaybackState();
      } else {
        applyBlockedAutoplayPauseState();
      }

      player.on('dispose', function() {
        stopBackgroundVideoWarming(false);
        clearAudioRetryState();
        clearVideoRetryState();
        cancelVideoHold();
        clearLaunchPoll();
        cancelWakeSync();
        clearWakeFrameCheck();
        clearRateTransitionTimer();
        clearAudioFadeTimer();
        if (origPlayerError) {
          player.error = origPlayerError;
        }
        for (var i = 0; i < registeredEvents.length; i++) {
          var ev = registeredEvents[i];
          ev.target.removeEventListener(ev.type, ev.fn, ev.capture);
        }
        registeredEvents.length = 0;
        clearWatchdog();
        clearPendingWait();
        shield.teardown();
        if (state.tickTimer) clearInterval(state.tickTimer);
        videoEl._alabasterAttached = false;
        window.Alabaster.active = false;
        window.Alabaster._setSyncedPlaybackRate = null;
        window.Alabaster._onPlayOverlayClick = null;
        window.Alabaster._awaitingManualStart = false;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAlabasterPlayer);
  } else {
    initAlabasterPlayer();
  }
})();

(function () {
  'use strict';

  const SEEK_STEP     = 10;
  const SEEK_STEP_BIG = 30;
  const VOLUME_STEP   = 0.1;
  const SPEED_STEP    = 0.25;
  const SPEED_MIN     = 0.25;
  const SPEED_MAX     = 3;

  const KEYBINDS_STORAGE_KEY = 'AlabasterCustomKeybinds';

  const DEFAULT_KEYBINDS = {
    playPause: 'k',
    playPauseAlt: ' ',
    fullscreen: 'f',
    mute: 'm',
    seekForward: 'arrowright',
    seekBackward: 'arrowleft',
    seekForwardAlt: 'l',
    seekBackwardAlt: 'j',
    seekForwardBig: 'L',
    seekBackwardBig: 'J',
    volumeUp: 'arrowup',
    volumeDown: 'arrowdown',
    seekStart: 'home',
    seekEnd: 'end',
  };

  const EDITABLE_SELECTOR = [
    'input:not([type="button"]):not([type="checkbox"]):not([type="color"])'
      + ':not([type="file"]):not([type="hidden"]):not([type="image"])'
      + ':not([type="radio"]):not([type="range"]):not([type="reset"])'
      + ':not([type="submit"])',
    'textarea',
    'select',
    '[contenteditable=""]',
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[role="searchbox"]',
    '[role="combobox"]',
    '[role="spinbutton"]',
  ].join(',');

  function isEditableEl(el) {
    if (!el || el === document.body || el === document.documentElement) return false;
    if (el.isContentEditable) return true;
    return el.matches(EDITABLE_SELECTOR) || !!el.closest(EDITABLE_SELECTOR);
  }

  function isUserTyping(e) {
    if (isEditableEl(e.target)) return true;
    if (isEditableEl(document.activeElement)) return true;

    const focused = document.querySelector(':focus');
    if (focused && isEditableEl(focused)) return true;

    if (e.target && e.target.closest && e.target.closest('form')) return true;

    return false;
  }

  function isNumberKeySeekingDisabled() {
    try {
      return localStorage.getItem('AlabasterDisableNumberKeySeeking') === 'true';
    } catch {
      return false;
    }
  }

  function getKeybinds() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYBINDS_STORAGE_KEY) || '{}');
      return { ...DEFAULT_KEYBINDS, ...saved };
    } catch {
      return { ...DEFAULT_KEYBINDS };
    }
  }

  function getPlayer() {
    if (typeof videojs === 'undefined') return null;
    const el = document.querySelector('.video-js');
    if (!el) return null;
    try {
      return videojs.getPlayer(el) || videojs(el);
    } catch {
      return null;
    }
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round1 = (v) => Math.round(v * 10) / 10;

  function seekBy(player, delta) {
    const dur = player.duration();
    if (!dur || !isFinite(dur)) return;
    player.currentTime(clamp(player.currentTime() + delta, 0, dur));
  }

  function adjustVolume(player, delta) {
    if (delta > 0 && player.muted()) player.muted(false);
    const next = clamp(round1(player.volume() + delta), 0, 1);
    player.volume(next);
    if (next === 0) player.muted(true);
  }

  function adjustSpeed(player, delta) {
    const next = clamp(round1(player.playbackRate() + delta), SPEED_MIN, SPEED_MAX);
    player.playbackRate(next);
  }

  function seekToPercent(player, pct) {
    const dur = player.duration();
    if (!dur || !isFinite(dur)) return;
    player.currentTime(dur * (pct / 100));
  }

  function togglePlay(player) {
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    if (player.paused()) {
      const p = player.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      player.pause();
    }
  }

  function toggleFullscreen(player) {
    player.isFullscreen() ? player.exitFullscreen() : player.requestFullscreen();
  }

  function toggleMute(player) {
    player.muted(!player.muted());
  }

  const ACTIONS = {
    playPause: (p, e) => { if (e.repeat) return true; togglePlay(p); return true; },
    playPauseAlt: (p, e) => { if (e.repeat) return true; togglePlay(p); return true; },
    fullscreen: (p, e) => { if (e.repeat) return true; toggleFullscreen(p); return true; },
    mute: (p, e) => { if (e.repeat) return true; toggleMute(p); return true; },
    seekForward: (p) => { seekBy(p, SEEK_STEP); return true; },
    seekBackward: (p) => { seekBy(p, -SEEK_STEP); return true; },
    seekForwardAlt: (p) => { seekBy(p, SEEK_STEP); return true; },
    seekBackwardAlt: (p) => { seekBy(p, -SEEK_STEP); return true; },
    seekForwardBig: (p) => { seekBy(p, SEEK_STEP_BIG); return true; },
    seekBackwardBig: (p) => { seekBy(p, -SEEK_STEP_BIG); return true; },
    volumeUp: (p) => { adjustVolume(p, VOLUME_STEP); return true; },
    volumeDown: (p) => { adjustVolume(p, -VOLUME_STEP); return true; },
    seekStart: (p) => { seekToPercent(p, 0); return true; },
    seekEnd: (p) => { seekToPercent(p, 100); return true; },
  };

  function buildKeyMap() {
    const binds = getKeybinds();
    const map = {};
    for (const [action, key] of Object.entries(binds)) {
      if (key && ACTIONS[action]) {
        map[key] = ACTIONS[action];
      }
    }
    return map;
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.isComposing || e.keyCode === 229) return;

    if (isUserTyping(e)) return;

    const raw = e.key;
    const player = getPlayer();
    if (!player) return;

    const key = raw.length === 1 && !e.shiftKey ? raw.toLowerCase() : raw;
    const keyMap = buildKeyMap();
    const handler = keyMap[raw] || keyMap[key.toLowerCase()];

    if (handler && handler(player, e)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }

    if (/^[0-9]$/.test(raw) && !isNumberKeySeekingDisabled()) {
      seekToPercent(player, Number(raw) * 10);
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  }, true);
})();


// https://codeberg.org/ashleyirispuppy/poke/src/branch/main/src/libpoketube/libpoketube-youtubei-objects.json

var _boobs = "boobs"

 const FORMATS = {
    "5": { ext: "flv", width: 400, height: 240, acodec: "mp3", abr: 64, vcodec: "h263" },
    "6": { ext: "flv", width: 450, height: 270, acodec: "mp3", abr: 64, vcodec: "h263" },
    "13": { ext: "3gp", acodec: "aac", vcodec: "mp4v" },
    "17": { ext: "3gp", width: 176, height: 144, acodec: "aac", abr: 24, vcodec: "mp4v" },
    "18": { ext: "mp4", width: 640, height: 360, acodec: "aac", abr: 96, vcodec: "h264" },
    "34": { ext: "flv", width: 640, height: 360, acodec: "aac", abr: 128, vcodec: "h264" },
    "35": { ext: "flv", width: 854, height: 480, acodec: "aac", abr: 128, vcodec: "h264" },
    "36": { ext: "3gp", width: 320, acodec: "aac", vcodec: "mp4v" },
    "37": { ext: "mp4", width: 1920, height: 1080, acodec: "aac", abr: 192, vcodec: "h264" },
    "38": { ext: "mp4", width: 4096, height: 3072, acodec: "aac", abr: 192, vcodec: "h264" },
    "43": { ext: "webm", width: 640, height: 360, acodec: "vorbis", abr: 128, vcodec: "vp8" },
    "44": { ext: "webm", width: 854, height: 480, acodec: "vorbis", abr: 128, vcodec: "vp8" },
    "45": { ext: "webm", width: 1280, height: 720, acodec: "vorbis", abr: 192, vcodec: "vp8" },
    "46": { ext: "webm", width: 1920, height: 1080, acodec: "vorbis", abr: 192, vcodec: "vp8" },
    "59": { ext: "mp4", width: 854, height: 480, acodec: "aac", abr: 128, vcodec: "h264" },
    "78": { ext: "mp4", width: 854, height: 480, acodec: "aac", abr: 128, vcodec: "h264" },
    
    // 3D videos
    "82": { ext: "mp4", height: 360, format: "3D", acodec: "aac", abr: 128, vcodec: "h264" },
    "83": { ext: "mp4", height: 480, format: "3D", acodec: "aac", abr: 128, vcodec: "h264" },
    "84": { ext: "mp4", height: 720, format: "3D", acodec: "aac", abr: 192, vcodec: "h264" },
    "85": { ext: "mp4", height: 1080, format: "3D", acodec: "aac", abr: 192, vcodec: "h264" },
    "100": { ext: "webm", height: 360, format: "3D", acodec: "vorbis", abr: 128, vcodec: "vp8" },
    "101": { ext: "webm", height: 480, format: "3D", acodec: "vorbis", abr: 192, vcodec: "vp8" },
    "102": { ext: "webm", height: 720, format: "3D", acodec: "vorbis", abr: 192, vcodec: "vp8" },

    // Apple HTTP Live Streaming
    "91": { ext: "mp4", height: 144, format: "HLS", acodec: "aac", abr: 48, vcodec: "h264" },
    "92": { ext: "mp4", height: 240, format: "HLS", acodec: "aac", abr: 48, vcodec: "h264" },
    "93": { ext: "mp4", height: 360, format: "HLS", acodec: "aac", abr: 128, vcodec: "h264" },
    "94": { ext: "mp4", height: 480, format: "HLS", acodec: "aac", abr: 128, vcodec: "h264" },
    "95": { ext: "mp4", height: 720, format: "HLS", acodec: "aac", abr: 256, vcodec: "h264" },
    "96": { ext: "mp4", height: 1080, format: "HLS", acodec: "aac", abr: 256, vcodec: "h264" },
    "132": { ext: "mp4", height: 240, format: "HLS", acodec: "aac", abr: 48, vcodec: "h264" },
    "151": { ext: "mp4", height: 72, format: "HLS", acodec: "aac", abr: 24, vcodec: "h264" },

    // DASH mp4 video
    "133": { ext: "mp4", height: 240, format: "DASH video", vcodec: "h264" },
    "134": { ext: "mp4", height: 360, format: "DASH video", vcodec: "h264" },
    "135": { ext: "mp4", height: 480, format: "DASH video", vcodec: "h264" },
    "136": { ext: "mp4", height: 720, format: "DASH video", vcodec: "h264" },
    "137": { ext: "mp4", height: 1080, format: "DASH video", vcodec: "h264" },
    "138": { ext: "mp4", format: "DASH video", vcodec: "h264" }, // Height can vary
    "160": { ext: "mp4", height: 144, format: "DASH video", vcodec: "h264" },
    "212": { ext: "mp4", height: 480, format: "DASH video", vcodec: "h264" },
    "264": { ext: "mp4", height: 1440, format: "DASH video", vcodec: "h264" },
    "298": { ext: "mp4", height: 720, format: "DASH video", vcodec: "h264", fps: 60 },
    "299": { ext: "mp4", height: 1080, format: "DASH video", vcodec: "h264", fps: 60 },
    "266": { ext: "mp4", height: 2160, format: "DASH video", vcodec: "h264" },

    // Dash mp4 audio
    "139": { ext: "m4a", format: "DASH audio", acodec: "aac", abr: 48, container: "m4a_dash" },
    "140": { ext: "m4a", format: "DASH audio", acodec: "aac", abr: 128, container: "m4a_dash" },
    "141": { ext: "m4a", format: "DASH audio", acodec: "aac", abr: 256, container: "m4a_dash" },
    "256": { ext: "m4a", format: "DASH audio", acodec: "aac", container: "m4a_dash" },
    "258": { ext: "m4a", format: "DASH audio", acodec: "aac", container: "m4a_dash" },
    "325": { ext: "m4a", format: "DASH audio", acodec: "dtse", container: "m4a_dash" },
    "328": { ext: "m4a", format: "DASH audio", acodec: "ec-3", container: "m4a_dash" },

    // Dash webm
    "167": { ext: "webm", height: 360, width: 640, vcodec: "vp9", acodec: "vorbis" },
    "171": { ext: "webm", height: 480, width: 854, vcodec: "vp9", acodec: "vorbis" },
    "172": { ext: "webm", height: 720, width: 1280, vcodec: "vp9", acodec: "vorbis" },
    "248": { ext: "webm", height: 1080, width: 1920, vcodec: "vp9", acodec: "vorbis" },
    "249": { ext: "webm", height: 1440, width: 2560, vcodec: "vp9", acodec: "vorbis" },
    "250": { ext: "webm", height: 2160, width: 3840, vcodec: "vp9", acodec: "vorbis" },

    // Extra formats
    "264": { ext: "mp4", height: 1440, vcodec: "h264" }
};



// youtube client stuff 
 const YoutubeAPI = {
  DEFAULT_API_KEY: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
  ANDROID_API_KEY: "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w",

  ANDROID_APP_VERSION: "20.20.41",
  ANDROID_USER_AGENT:
    "com.google.android.youtube/20.20.41 (Linux; U; Android 16; en_US; SM-S908E Build/TP1A.220624.014) gzip",
  ANDROID_SDK_VERSION: 36,
  ANDROID_VERSION: "16",

  ANDROID_TS_APP_VERSION: "1.9",
  ANDROID_TS_USER_AGENT:
    "com.google.android.youtube/1.9 (Linux; U; Android 16; US) gzip",

  IOS_APP_VERSION: "20.11.6",
  IOS_USER_AGENT:
    "com.google.ios.youtube/20.11.6 (iPhone14,5; U; CPU iOS 18_5 like Mac OS X;)",
  IOS_VERSION: "18.5.0.22F76",

  WINDOWS_VERSION: "10.0",

  ClientType: {
    web: "Web",
    web_embedded_player: "WebEmbeddedPlayer",
    web_mobile: "WebMobile",
    web_screen_embed: "WebScreenEmbed",
    android: "Android",
    android_embedded_player: "AndroidEmbeddedPlayer",
    android_screen_embed: "AndroidScreenEmbed",
    android_test_suite: "AndroidTestSuite",
    ios: "IOS",
    ios_embedded: "IOSEmbedded",
    ios_music: "IOSMusic",
    tv_html5: "TvHtml5",
    tv_html5_screen_embed: "TvHtml5ScreenEmbed"
  },

  HARDCODED_CLIENTS: {
    // Web
    web: {
      name: "WEB",
      name_proto: "1",
      version: "2.20250917.02.00",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      screen: "WATCH_FULL_SCREEN",
      os_name: "Windows",
      os_version: "10.0",
      platform: "DESKTOP"
    },
    web_embedded_player: {
      name: "WEB_EMBEDDED_PLAYER",
      name_proto: "56",
      version: "1.20250907.01.00",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      screen: "EMBED",
      os_name: "Windows",
      os_version: "10.0",
      platform: "DESKTOP"
    },
    web_mobile: {
      name: "MWEB",
      name_proto: "2",
      version: "2.20250909.02.00",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      os_name: "Android",
      os_version: "16",
      platform: "MOBILE"
    },
    web_screen_embed: {
      name: "WEB",
      name_proto: "1",
      version: "2.20250917.02.00",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      screen: "EMBED",
      os_name: "Windows",
      os_version: "10.0",
      platform: "DESKTOP"
    },

    // Android
    android: {
      name: "ANDROID",
      name_proto: "3",
      version: "20.20.41",
      api_key: "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w",
      android_sdk_version: 36,
      user_agent:
        "com.google.android.youtube/20.20.41 (Linux; U; Android 16; en_US; SM-S908E Build/TP1A.220624.014) gzip",
      os_name: "Android",
      os_version: "16",
      platform: "MOBILE"
    },
    android_embedded_player: {
      name: "ANDROID_EMBEDDED_PLAYER",
      name_proto: "55",
      version: "20.20.41",
      api_key: "AIzaSyCjc_pVEDi4qsv5MtC2dMXzpIaDoRFLsxw"
    },
    android_screen_embed: {
      name: "ANDROID",
      name_proto: "3",
      version: "20.20.41",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      screen: "EMBED",
      android_sdk_version: 36,
      user_agent:
        "com.google.android.youtube/20.20.41 (Linux; U; Android 16; en_US; SM-S908E Build/TP1A.220624.014) gzip",
      os_name: "Android",
      os_version: "16",
      platform: "MOBILE"
    },
    android_test_suite: {
      name: "ANDROID_TESTSUITE",
      name_proto: "30",
      version: "1.9",
      api_key: "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w",
      android_sdk_version: 36,
      user_agent:
        "com.google.android.youtube/1.9 (Linux; U; Android 16; US) gzip",
      os_name: "Android",
      os_version: "16",
      platform: "MOBILE"
    },

    // iOS
    ios: {
      name: "IOS",
      name_proto: "5",
      version: "20.11.6",
      api_key: "AIzaSyB-63vPrdThhKuerbB2N_l7Kwwcxj6yUAc",
      user_agent:
        "com.google.ios.youtube/20.11.6 (iPhone14,5; U; CPU iOS 18_5 like Mac OS X;)",
      device_make: "Apple",
      device_model: "iPhone14,5",
      os_name: "iPhone",
      os_version: "18.5.0.22F76",
      platform: "MOBILE"
    },
    ios_embedded: {
      name: "IOS_MESSAGES_EXTENSION",
      name_proto: "66",
      version: "20.11.6",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      user_agent:
        "com.google.ios.youtube/20.11.6 (iPhone14,5; U; CPU iOS 18_5 like Mac OS X;)",
      device_make: "Apple",
      device_model: "iPhone14,5",
      os_name: "iPhone",
      os_version: "18.5.0.22F76",
      platform: "MOBILE"
    },
    ios_music: {
      name: "IOS_MUSIC",
      name_proto: "26",
      version: "7.14",
      api_key: "AIzaSyBAETezhkwP0ZWA02RsqT1zu78Fpt0bC_s",
      user_agent:
        "com.google.ios.youtubemusic/7.14 (iPhone14,5; U; CPU iOS 17_6 like Mac OS X;)",
      device_make: "Apple",
      device_model: "iPhone14,5",
      os_name: "iPhone",
      os_version: "18.5.0.22F76",
      platform: "MOBILE"
    },

    // TV
    tv_html5: {
      name: "TVHTML5",
      name_proto: "7",
      version: "7.20250219.14.00",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8"
    },
    tv_html5_screen_embed: {
      name: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
      name_proto: "85",
      version: "2.0",
      api_key: "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8",
      screen: "EMBED"
    }
  },

  DEFAULT_CLIENT_CONFIG: {
    client_type: "web",
    region: "US"
  }
};



// player base 
const hey = " please dont use the above player base stuff!! tyyyyyyyy <3 "
const youtubeobjects = "https://codeberg.org/ashleyirispuppy/poke/raw/branch/main/src/libpoketube/libpoketube-youtubei-objects.json"
const watchURl = "https://youtube.com/watch"
const base_player = "https://www.youtube.com/s/player/f4280e43/player_ias.vflset/en_US/base.js";
const base_player_poketube = "https://poketube.fun/s/player/f4280e43/player_ias.vflset/en_US/base.js";

function extractPlayerData(playerUrl) {
    const segments = playerUrl.split('/');
    const domain = segments[2];
    const version = segments[segments.length - 2];
    const fileName = segments[segments.length - 1];
    const key = generateKey(domain, version, fileName);

    return {
        domain,
        version,
        fileName,
        key,
        timestamp: Date.now(),
    };
}

function generateKey(domain, version, fileName) {
    const rawString = `${domain}|${version}|${fileName}|${Date.now()}`;
    return Array.from(rawString)
        .map((char) => char.charCodeAt(0) * 3)
        .reduce((acc, val) => (acc + val) % 997, 1)
        .toString(36);
}

function initializePlayer(data) {
    const context = createPlayerContext(data.key, data.version);
    const frameData = calculateFrames(data.timestamp, data.fileName);

    const playerObject = {
        context,
        frameData,
        ready: false,
    };

    if (validatePlayerObject(playerObject)) {
        playerObject.ready = true;
    }

    return playerObject;
}

function createPlayerContext(key, version) {
    const contextMap = new Map();
    const modifiers = key.length + version.length;

    contextMap.set("encryptionLevel", modifiers % 5);
    contextMap.set("versionHash", Array.from(version).reduce((acc, char) => acc + char.charCodeAt(0), 0));
    contextMap.set("keyWeight", key.split('').reduce((acc, char) => acc * char.charCodeAt(0), 1));

    return contextMap;
}

function calculateFrames(timestamp, fileName) {
    const base = fileName.split('_').length + timestamp.toString().length;
    const frameCount = base % 128 + 10;

    return Array.from({ length: frameCount }, (_, index) => ({
        frame: index,
        delay: (timestamp % (index + 1)) + 20,
    }));
}

function validatePlayerObject(player) {
    const { context, frameData } = player;
    const frameHash = frameData.reduce((acc, frame) => acc + frame.frame * frame.delay, 0);
    const contextHash = Array.from(context.values()).reduce((acc, value) => acc + value, 0);

    return (frameHash + contextHash) % 13 === 0;
}

const extractedData = extractPlayerData(base_player_poketube);
const initializedPlayer = initializePlayer(extractedData);

const POKEPLAYEROBJECTS = {
  base_player_old_old: "https://www.youtube.com/s/player/a87a9450/player_ias.vflset/en_US/base.js",
  base_player_old: "https://www.youtube.com/s/player/2d24ba15/player_ias.vflset/en_US/base.js",
  base_player_broken: "https://www.youtube.com/s/player/6740c111/player_ias.vflset/en_US/base.js",
  base_player: "https://www.youtube.com/s/player/0004de42/player_ias.vflset/en_US/base.js",
  base_player_poketube: "https://poketube.fun/s/player/0004de42/player_ias.vflset/en_US/base.js",
  youtubeobjects: "https://codeberg.org/ashleyirispuppy/poke/raw/branch/main/src/libpoketube/libpoketube-youtubei-objects.json",
  watchURL: "https://youtube.com/watch",
  youtube_home: "https://www.youtube.com/",
  youtube_trending: "https://www.youtube.com/feed/trending",
  youtube_music: "https://music.youtube.com/",
  youtube_shorts: "https://www.youtube.com/shorts/",
  youtube_subscriptions: "https://www.youtube.com/feed/subscriptions",
  youtube_api_v1: "https://www.youtube.com/youtubei/v1/player",
  youtube_embed: "https://www.youtube.com/embed/",
  youtube_channel: "https://www.youtube.com/channel/",
  youtube_search: "https://www.youtube.com/results?search_query=",
  youtube_feed: "https://www.youtube.com/feeds/videos.xml?channel_id="
};

try {
  console.log("[POKE PLAYER] initializing player configuration...");

  for (const [name, url] of Object.entries(POKEPLAYEROBJECTS)) {
    if (!url.startsWith("http")) {
      console.log(`[POKE PLAYER] skipped ${name}`);
      continue;
    }

    if (name === "base_player") {
      const id = (url.match(/player\/([^/]+)/) || [])[1] || "unknown";
      console.log(`[POKE PLAYER] USING PLAYER [${id}]`);
    } else {
      console.log(`[POKE PLAYER] loaded ${name}`);
    }
  }

  console.log("[POKE PLAYER] all URLs registered successfully!");
} catch (err) {
  console.error("[POKE PLAYER] initialization error:", err.message);
}


// custom video.js ui for POKE PLAYER 
// if u dont want it, u can use DisableCustomPlayerUI localstroage variable :3
// No LLMs, AIs or anything like that was used in the making of the custom ui, it was done by all hard work :D
let shouldUseCustomVideoJsUI = true;


  const customVideoJsUI = document.createElement("style");

  customVideoJsUI.innerHTML = `:root{--poke-custom-player-accent-1:#ff0033;--poke-custom-player-accent-2:#ff0a45;--poke-custom-player-accent-3:#ff1d79;--poke-custom-player-radius:16px;--poke-custom-player-text:rgba(255,255,255,.98);--poke-custom-player-text-soft:rgba(255,255,255,.86);--poke-custom-player-track:rgba(255,255,255,.34);--poke-custom-player-loaded:rgba(255,255,255,.48);--poke-custom-player-volume-track:rgba(255,255,255,.18);--poke-custom-player-volume-level:rgba(255,255,255,.98);--poke-custom-player-button-bg:rgba(0,0,0,.48);--poke-custom-player-button-bg-hover:rgba(0,0,0,.64);--poke-custom-player-button-border:rgba(255,255,255,.08);--poke-custom-player-button-border-hover:rgba(255,255,255,.14);--poke-custom-player-button-shadow:0 8px 22px rgba(0,0,0,.34);--poke-custom-player-title-bg:rgba(0,0,0,.58);--poke-custom-player-title-bg-hover:rgba(0,0,0,.7);--poke-custom-player-title-border:rgba(255,255,255,.1);--poke-custom-player-title-border-hover:rgba(255,255,255,.16);--poke-custom-player-title-shadow:0 8px 22px rgba(0,0,0,.34);--poke-custom-player-title-wash:rgba(0,0,0,.1);--poke-custom-player-control-height:92px;--poke-custom-player-control-height-mobile:78px;--poke-custom-player-button-size:42px;--poke-custom-player-button-size-mobile:36px;--poke-custom-player-progress-left:38px;--poke-custom-player-progress-right:38px;--poke-custom-player-progress-top:16px;--poke-custom-player-description-bottom:calc(var(--poke-custom-player-control-height) - var(--poke-custom-player-progress-top) + 10px);--poke-custom-player-description-bottom-mobile:calc(var(--poke-custom-player-control-height-mobile) - var(--poke-custom-player-progress-top) + 8px)}.video-js,.video-js :where(:not(.vjs-text-track-display,.vjs-text-track-display *,.vjs-text-track-cue,.vjs-text-track-cue *,.fa,.fab,.fad,.fal,.far,.fas,.fat,[class^="fa-"],[class*=" fa-"])){font-family:"poketube flex","PokeTube Flex",sans-serif!important}.video-js .vjs-icon-placeholder,.video-js .vjs-icon-placeholder:before,.video-js .vjs-button>.vjs-icon-placeholder,.video-js .vjs-button>.vjs-icon-placeholder:before,.video-js .vjs-big-play-button .vjs-icon-placeholder,.video-js .vjs-big-play-button .vjs-icon-placeholder:before,.video-js [class^="vjs-icon-"],.video-js [class^="vjs-icon-"]:before,.video-js [class*=" vjs-icon-"],.video-js [class*=" vjs-icon-"]:before{font-family:VideoJS!important;font-weight:400!important;font-style:normal!important}.video-js,.video-js .vjs-poster,.video-js .vjs-poster img,.video-js .vjs-tech{border-radius:var(--poke-custom-player-radius)!important}.video-js.vjs-fullscreen,.video-js.vjs-fullscreen .vjs-poster,.video-js.vjs-fullscreen .vjs-poster img,.video-js.vjs-fullscreen .vjs-tech,.video-js.vjs-fullscreen .vjs-control-bar,.video-js:fullscreen,.video-js:fullscreen .vjs-poster,.video-js:fullscreen .vjs-poster img,.video-js:fullscreen .vjs-tech,.video-js:fullscreen .vjs-control-bar,.video-js:-webkit-full-screen,.video-js:-webkit-full-screen .vjs-poster,.video-js:-webkit-full-screen .vjs-poster img,.video-js:-webkit-full-screen .vjs-tech,.video-js:-webkit-full-screen .vjs-control-bar{border-radius:0!important}.video-js{overflow:hidden!important;background:#000!important}.video-js .vjs-title-bar,.video-js .vjs-title-bar.vjs-hidden{position:absolute!important;inset:0!important;z-index:8!important;display:block!important;visibility:visible!important;width:auto!important;height:auto!important;padding:0!important;margin:0!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;border-radius:var(--poke-custom-player-radius)!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;pointer-events:none!important;opacity:1!important;transform:none!important;transition:opacity .24s ease,transform .24s ease,visibility 0s linear 0s!important}.video-js.vjs-fullscreen .vjs-title-bar,.video-js:fullscreen .vjs-title-bar,.video-js:-webkit-full-screen .vjs-title-bar{border-radius:0!important}.video-js.vjs-user-inactive.vjs-playing .vjs-title-bar,.video-js.vjs-user-inactive.vjs-playing .vjs-title-bar.vjs-hidden{opacity:0!important;visibility:hidden!important;transform:translateY(-8px)!important;transition:opacity .24s ease,transform .24s ease,visibility 0s linear .24s!important}.video-js.vjs-user-active .vjs-title-bar,.video-js.vjs-user-active .vjs-title-bar.vjs-hidden,.video-js.vjs-paused .vjs-title-bar,.video-js.vjs-paused .vjs-title-bar.vjs-hidden,.video-js.vjs-ended .vjs-title-bar,.video-js.vjs-ended .vjs-title-bar.vjs-hidden{opacity:1!important;visibility:visible!important;transform:translateY(0)!important;transition:opacity .18s ease,transform .18s ease,visibility 0s linear 0s!important}.video-js .vjs-title-bar-title,.video-js .vjs-title-bar-title.vjs-hidden{position:absolute!important;top:18px!important;left:22px!important;display:block!important;visibility:visible!important;width:fit-content!important;max-width:min(82%,920px)!important;margin:0!important;padding:0!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;color:var(--poke-custom-player-text)!important;font-size:1.5em!important;font-weight:1000!important;font-stretch:ultra-expanded!important;line-height:1.08!important;text-shadow:0 1px 2px rgba(0,0,0,.72)!important;-webkit-text-stroke:.35px rgba(0,0,0,.35)!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;opacity:1!important}.video-js .vjs-title-bar-description,.video-js .vjs-title-bar-description.vjs-hidden{position:absolute!important;right:var(--poke-custom-player-progress-right)!important;bottom:var(--poke-custom-player-description-bottom)!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;visibility:visible!important;width:fit-content!important;max-width:min(56%,680px)!important;min-height:42px!important;margin:0!important;padding:.78em 1.08em!important;border-radius:999px!important;color:var(--poke-custom-player-text)!important;font-size:.95em!important;font-weight:790!important;font-stretch:semi-expanded!important;line-height:1.24!important;text-shadow:0 1px 2px rgba(0,0,0,.86)!important;background:var(--poke-custom-player-title-bg)!important;background-color:var(--poke-custom-player-title-bg)!important;background-image:none!important;border:1px solid var(--poke-custom-player-title-border)!important;box-shadow:var(--poke-custom-player-title-shadow)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;filter:none!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;opacity:1!important;pointer-events:none!important}.video-js .vjs-title-bar-description:hover{background:var(--poke-custom-player-title-bg-hover)!important;background-color:var(--poke-custom-player-title-bg-hover)!important;border-color:var(--poke-custom-player-title-border-hover)!important}.video-js .vjs-control-bar{position:absolute!important;left:0!important;right:0!important;bottom:0!important;width:100%!important;height:var(--poke-custom-player-control-height)!important;display:flex!important;align-items:flex-end!important;gap:8px!important;padding:38px 28px 14px!important;box-sizing:border-box!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;border-radius:0 0 var(--poke-custom-player-radius) var(--poke-custom-player-radius)!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;opacity:1!important;transform:none!important;pointer-events:auto!important}.video-js.vjs-fullscreen .vjs-control-bar,.video-js:fullscreen .vjs-control-bar,.video-js:-webkit-full-screen .vjs-control-bar{border-radius:0!important}.video-js.vjs-user-inactive.vjs-playing .vjs-control-bar{opacity:0!important;transform:translateY(10px)!important;transition:opacity .24s ease,transform .24s ease!important}.video-js.vjs-user-active .vjs-control-bar,.video-js.vjs-paused .vjs-control-bar,.video-js.vjs-ended .vjs-control-bar{opacity:1!important;transform:translateY(0)!important;transition:opacity .18s ease,transform .18s ease!important}.video-js .vjs-control{width:var(--poke-custom-player-button-size)!important;height:var(--poke-custom-player-button-size)!important;min-width:var(--poke-custom-player-button-size)!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:0 0!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;color:var(--poke-custom-player-text)!important;text-shadow:0 1px 2px rgba(0,0,0,.86)!important;transition:background-color .14s ease,transform .12s ease,opacity .14s ease,border-color .14s ease!important}.video-js .vjs-button,.video-js .vjs-picture-in-picture-control,.video-js .vjs-subs-caps-button,.video-js .vjs-audio-button,.video-js .vjs-playback-rate,.video-js .vjs-chapters-button,.video-js .vjs-descriptions-button,.video-js .vjs-captions-button,.video-js .vjs-quality-selector,.video-js .vjs-quality-menu-wrapper,.video-js .vjs-menu-button,.video-js .vjs-fullscreen-control{width:var(--poke-custom-player-button-size)!important;height:var(--poke-custom-player-button-size)!important;min-width:var(--poke-custom-player-button-size)!important;cursor:pointer!important;border-radius:50%!important;background:var(--poke-custom-player-button-bg)!important;background-color:var(--poke-custom-player-button-bg)!important;background-image:none!important;border:1px solid var(--poke-custom-player-button-border)!important;box-shadow:var(--poke-custom-player-button-shadow)!important}.video-js .vjs-button:hover,.video-js .vjs-picture-in-picture-control:hover,.video-js .vjs-subs-caps-button:hover,.video-js .vjs-audio-button:hover,.video-js .vjs-playback-rate:hover,.video-js .vjs-chapters-button:hover,.video-js .vjs-descriptions-button:hover,.video-js .vjs-captions-button:hover,.video-js .vjs-quality-selector:hover,.video-js .vjs-quality-menu-wrapper:hover,.video-js .vjs-menu-button:hover,.video-js .vjs-fullscreen-control:hover{background:var(--poke-custom-player-button-bg-hover)!important;background-color:var(--poke-custom-player-button-bg-hover)!important;background-image:none!important;border-color:var(--poke-custom-player-button-border-hover)!important}.video-js .vjs-button:active{transform:scale(.94)!important}.video-js .vjs-button:focus,.video-js .vjs-button:focus-visible{outline:0!important}.video-js .vjs-button:focus-visible{background:var(--poke-custom-player-button-bg-hover)!important;background-color:var(--poke-custom-player-button-bg-hover)!important;box-shadow:0 0 0 3px rgba(255,0,70,.24),var(--poke-custom-player-button-shadow)!important}.video-js .vjs-control .vjs-icon-placeholder:before,.video-js .vjs-button>.vjs-icon-placeholder:before{position:static!important;display:block!important;width:100%!important;height:100%!important;font-family:VideoJS!important;font-weight:400!important;font-style:normal!important;font-size:24px!important;line-height:var(--poke-custom-player-button-size)!important;color:var(--poke-custom-player-text)!important;text-align:center!important;text-shadow:0 1px 2px rgba(0,0,0,.9)!important}.video-js .vjs-play-control{order:10!important;margin-right:6px!important}.video-js .vjs-play-control .vjs-icon-placeholder:before{font-family:VideoJS!important;font-size:28px!important}.video-js .vjs-volume-panel{order:20!important;width:auto!important;min-width:var(--poke-custom-player-button-size)!important;height:var(--poke-custom-player-button-size)!important;display:flex!important;align-items:center!important;gap:0!important;margin:0!important;padding:0!important;border-radius:999px!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;overflow:visible!important}.video-js .vjs-volume-panel:hover,.video-js .vjs-volume-panel:focus-within{background:var(--poke-custom-player-button-bg)!important;background-color:var(--poke-custom-player-button-bg)!important;border:1px solid var(--poke-custom-player-button-border)!important;box-shadow:var(--poke-custom-player-button-shadow)!important}.video-js .vjs-volume-panel .vjs-mute-control{width:var(--poke-custom-player-button-size)!important;height:var(--poke-custom-player-button-size)!important;min-width:var(--poke-custom-player-button-size)!important;margin:0!important;border-radius:50%!important;background:var(--poke-custom-player-button-bg)!important;background-color:var(--poke-custom-player-button-bg)!important;background-image:none!important;border:1px solid var(--poke-custom-player-button-border)!important;box-shadow:var(--poke-custom-player-button-shadow)!important}.video-js .vjs-volume-panel:hover .vjs-mute-control,.video-js .vjs-volume-panel:focus-within .vjs-mute-control{background:0 0!important;background-color:transparent!important;border-color:transparent!important;box-shadow:none!important}.video-js .vjs-volume-control,.video-js .vjs-volume-control.vjs-control,.video-js .vjs-volume-horizontal{width:0!important;min-width:0!important;height:var(--poke-custom-player-button-size)!important;opacity:0!important;overflow:hidden!important;display:flex!important;align-items:center!important;margin:0!important;padding:0!important;border-radius:999px!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;transition:width .18s ease,min-width .18s ease,opacity .18s ease!important}.video-js .vjs-volume-panel:hover .vjs-volume-control,.video-js .vjs-volume-panel:focus-within .vjs-volume-control,.video-js .vjs-volume-panel:hover .vjs-volume-control.vjs-control,.video-js .vjs-volume-panel:focus-within .vjs-volume-control.vjs-control,.video-js .vjs-volume-panel:hover .vjs-volume-horizontal,.video-js .vjs-volume-panel:focus-within .vjs-volume-horizontal{width:82px!important;min-width:82px!important;opacity:1!important}.video-js .vjs-volume-control .vjs-mouse-display,.video-js .vjs-volume-control .vjs-time-tooltip,.video-js .vjs-volume-control .vjs-volume-tooltip,.video-js .vjs-volume-control.vjs-control .vjs-mouse-display,.video-js .vjs-volume-control.vjs-control .vjs-time-tooltip,.video-js .vjs-volume-control.vjs-control .vjs-volume-tooltip,.video-js .vjs-volume-horizontal .vjs-mouse-display,.video-js .vjs-volume-horizontal .vjs-time-tooltip,.video-js .vjs-volume-horizontal .vjs-volume-tooltip,.video-js .vjs-volume-bar .vjs-mouse-display,.video-js .vjs-volume-bar .vjs-time-tooltip,.video-js .vjs-volume-bar .vjs-volume-tooltip,.video-js .vjs-volume-bar.vjs-slider .vjs-mouse-display,.video-js .vjs-volume-bar.vjs-slider .vjs-time-tooltip,.video-js .vjs-volume-bar.vjs-slider .vjs-volume-tooltip,.video-js .vjs-volume-bar.vjs-slider-horizontal .vjs-mouse-display,.video-js .vjs-volume-bar.vjs-slider-horizontal .vjs-time-tooltip,.video-js .vjs-volume-bar.vjs-slider-horizontal .vjs-volume-tooltip,.video-js .vjs-volume-control .vjs-slider-bar .vjs-mouse-display,.video-js .vjs-volume-control .vjs-slider-bar .vjs-time-tooltip,.video-js .vjs-volume-control .vjs-slider-bar .vjs-volume-tooltip,.video-js .vjs-volume-panel .vjs-mouse-display,.video-js .vjs-volume-panel .vjs-time-tooltip,.video-js .vjs-volume-panel .vjs-volume-tooltip{display:none!important;visibility:hidden!important;opacity:0!important;width:0!important;height:0!important;pointer-events:none!important}.video-js .vjs-volume-bar,.video-js .vjs-volume-bar.vjs-slider,.video-js .vjs-volume-bar.vjs-slider-horizontal{position:relative!important;width:66px!important;height:5px!important;margin:0 12px 0 2px!important;border-radius:999px!important;background:var(--poke-custom-player-volume-track)!important;background-color:var(--poke-custom-player-volume-track)!important;background-image:none!important;border:0!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),0 1px 5px rgba(0,0,0,.42)!important;overflow:visible!important}.video-js .vjs-volume-bar:before,.video-js .vjs-volume-bar:after,.video-js .vjs-volume-bar.vjs-slider:before,.video-js .vjs-volume-bar.vjs-slider:after{display:none!important;content:none!important}.video-js .vjs-volume-level,.video-js .vjs-volume-bar .vjs-volume-level,.video-js .vjs-volume-bar.vjs-slider-horizontal .vjs-volume-level{position:absolute!important;display:block!important;visibility:visible!important;opacity:1!important;left:0!important;top:0!important;bottom:auto!important;height:5px!important;min-width:3px!important;border-radius:999px!important;background:var(--poke-custom-player-volume-level)!important;background-color:var(--poke-custom-player-volume-level)!important;background-image:none!important;box-shadow:0 0 0 1px rgba(255,255,255,.1),0 1px 5px rgba(0,0,0,.42)!important;z-index:2!important;overflow:visible!important}.video-js .vjs-volume-level:before,.video-js .vjs-volume-bar .vjs-volume-level:before,.video-js .vjs-volume-bar.vjs-slider-horizontal .vjs-volume-level:before{content:""!important;position:absolute!important;display:block!important;visibility:visible!important;opacity:1!important;right:-7px!important;top:50%!important;width:14px!important;height:14px!important;margin-top:-7px!important;border-radius:50%!important;background:var(--poke-custom-player-volume-level)!important;background-color:var(--poke-custom-player-volume-level)!important;background-image:none!important;box-shadow:0 0 0 1px rgba(255,255,255,.2),0 2px 6px rgba(0,0,0,.55)!important;z-index:3!important}.video-js .vjs-volume-level .vjs-control-text,.video-js .vjs-volume-bar .vjs-volume-level .vjs-control-text{display:none!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle,.video-js .vjs-control-bar .vjs-player-time-toggle{order:30!important;width:auto!important;min-width:0!important;height:var(--poke-custom-player-button-size)!important;padding:0 13px!important;margin:0 7px 0 -1px!important;border:1px solid var(--poke-custom-player-button-border)!important;border-radius:999px!important;background:var(--poke-custom-player-button-bg)!important;background-color:var(--poke-custom-player-button-bg)!important;background-image:none!important;box-shadow:var(--poke-custom-player-button-shadow)!important;color:var(--poke-custom-player-text)!important;font-family:"poketube flex","PokeTube Flex",sans-serif!important;font-size:14px!important;font-weight:700!important;line-height:1!important;text-shadow:0 1px 2px rgba(0,0,0,.9)!important;transform:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;white-space:nowrap!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle:hover,.video-js .vjs-control-bar .vjs-player-time-toggle:hover{background:var(--poke-custom-player-button-bg-hover)!important;background-color:var(--poke-custom-player-button-bg-hover)!important;border-color:var(--poke-custom-player-button-border-hover)!important;color:var(--poke-custom-player-text)!important;transform:none!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle:active,.video-js .vjs-control-bar .vjs-player-time-toggle:active{transform:scale(.98)!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle .vjs-icon-placeholder,.video-js .vjs-control-bar .vjs-player-time-toggle .vjs-icon-placeholder{display:none!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle:before,.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle:after,.video-js .vjs-control-bar .vjs-player-time-toggle:before,.video-js .vjs-control-bar .vjs-player-time-toggle:after{display:none!important;content:none!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle .vjs-control-text,.video-js .vjs-control-bar .vjs-player-time-toggle .vjs-control-text{position:static!important;width:auto!important;height:auto!important;clip:auto!important;clip-path:none!important;overflow:visible!important;white-space:nowrap!important;margin:0!important;padding:0!important;border:0!important;color:inherit!important;font:inherit!important}.video-js .vjs-progress-control{position:absolute!important;left:var(--poke-custom-player-progress-left)!important;right:var(--poke-custom-player-progress-right)!important;top:var(--poke-custom-player-progress-top)!important;width:auto!important;height:18px!important;min-width:0!important;display:flex!important;align-items:center!important;margin:0!important;padding:0!important;cursor:pointer!important;touch-action:none!important;z-index:5!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important}.video-js .vjs-progress-control:hover{height:22px!important;top:calc(var(--poke-custom-player-progress-top) - 2px)!important}.video-js .vjs-progress-control .vjs-progress-holder{width:100%!important;height:4px!important;margin:0!important;border-radius:999px!important;background:var(--poke-custom-player-track)!important;background-color:var(--poke-custom-player-track)!important;background-image:none!important;border:0!important;box-shadow:0 1px 4px rgba(0,0,0,.34)!important;overflow:visible!important;transition:height .12s ease!important}.video-js .vjs-progress-control:hover .vjs-progress-holder{height:6px!important}.video-js .vjs-progress-control .vjs-progress-holder:before,.video-js .vjs-progress-control .vjs-progress-holder:after{display:none!important;content:none!important}.video-js .vjs-load-progress{height:100%!important;border-radius:999px!important;background:var(--poke-custom-player-loaded)!important;background-color:var(--poke-custom-player-loaded)!important;background-image:none!important}.video-js .vjs-load-progress div{height:100%!important;border-radius:999px!important;background:var(--poke-custom-player-loaded)!important;background-color:var(--poke-custom-player-loaded)!important;background-image:none!important}.video-js .vjs-play-progress{height:100%!important;border-radius:999px!important;background:linear-gradient(to right,var(--poke-custom-player-accent-1),var(--poke-custom-player-accent-2),var(--poke-custom-player-accent-3))!important}.video-js .vjs-play-progress:before{content:""!important;position:absolute!important;right:-6px!important;top:50%!important;width:13px!important;height:13px!important;margin-top:-6.5px!important;border-radius:50%!important;background:var(--poke-custom-player-accent-2)!important;box-shadow:0 0 0 1px rgba(255,0,51,.2),0 1px 6px rgba(0,0,0,.45)!important;opacity:0!important;transform:scale(.72)!important;transition:opacity .12s ease,transform .12s ease!important}.video-js .vjs-progress-control:hover .vjs-play-progress:before,.video-js.vjs-seeking .vjs-play-progress:before{opacity:1!important;transform:scale(1)!important}.video-js .vjs-progress-control .vjs-slider-handle{display:none!important}.video-js .vjs-progress-control .vjs-mouse-display,.video-js .vjs-progress-control .vjs-time-tooltip,.video-js .vjs-play-progress .vjs-time-tooltip{font-family:"poketube flex","PokeTube Flex",sans-serif!important}.video-js .vjs-progress-control .vjs-mouse-display .vjs-time-tooltip,.video-js .vjs-play-progress .vjs-time-tooltip{bottom:22px!important;padding:5px 8px!important;border-radius:4px!important;background:rgba(20,20,20,.96)!important;color:var(--poke-custom-player-text)!important;font-family:"poketube flex","PokeTube Flex",sans-serif!important;font-size:12px!important;font-weight:700!important;line-height:1!important;text-shadow:none!important}.video-js .vjs-control-text,.video-js .vjs-current-time,.video-js .vjs-duration,.video-js .vjs-time-divider,.video-js .vjs-current-time-display,.video-js .vjs-duration-display,.video-js .vjs-remaining-time-display{font-family:"poketube flex","PokeTube Flex",sans-serif!important}.video-js .vjs-current-time,.video-js .vjs-duration,.video-js .vjs-time-divider,.video-js .vjs-current-time-display,.video-js .vjs-duration-display{display:none!important}.video-js .vjs-remaining-time{display:none!important}.video-js .vjs-time-control{width:auto!important;min-width:0!important;height:var(--poke-custom-player-button-size)!important;align-items:center!important;justify-content:center!important;padding:0!important;margin:0!important;background:0 0!important;background-color:transparent!important;background-image:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:var(--poke-custom-player-text)!important;font-family:"poketube flex","PokeTube Flex",sans-serif!important;font-size:14px!important;font-weight:700!important;line-height:1!important;text-shadow:0 1px 2px rgba(0,0,0,.9)!important}.video-js .vjs-spacer{order:800!important;display:block!important;flex:1 1 auto!important}.video-js .vjs-picture-in-picture-control,.video-js .vjs-subs-caps-button,.video-js .vjs-audio-button,.video-js .vjs-playback-rate,.video-js .vjs-chapters-button,.video-js .vjs-descriptions-button,.video-js .vjs-captions-button,.video-js .vjs-quality-selector,.video-js .vjs-quality-menu-wrapper,.video-js .vjs-menu-button{order:900!important}.video-js .vjs-menu-button-popup .vjs-menu{bottom:48px!important}.video-js .vjs-menu-content{border-radius:10px!important;background:rgba(28,28,28,.96)!important;color:var(--poke-custom-player-text)!important;font-family:"poketube flex","PokeTube Flex",sans-serif!important;box-shadow:0 8px 28px rgba(0,0,0,.55)!important;overflow:hidden!important}.video-js .vjs-menu li{color:var(--poke-custom-player-text)!important;font-family:"poketube flex","PokeTube Flex",sans-serif!important;font-size:13px!important;font-weight:650!important;text-transform:none!important}.video-js .vjs-menu li.vjs-selected,.video-js .vjs-menu li:hover{background:rgba(255,255,255,.16)!important}.video-js .vjs-big-play-button{width:72px!important;height:52px!important;margin-left:-36px!important;margin-top:-26px!important;border:0!important;border-radius:14px!important;background:rgba(0,0,0,.72)!important;box-shadow:none!important;color:var(--poke-custom-player-text)!important;transition:background-color .15s ease,transform .12s ease!important}.video-js:hover .vjs-big-play-button,.video-js .vjs-big-play-button:focus{background:rgba(0,0,0,.86)!important;border:0!important;box-shadow:none!important}.video-js .vjs-big-play-button:active{transform:scale(.96)!important}.video-js .vjs-big-play-button .vjs-icon-placeholder:before{font-family:VideoJS!important;font-size:42px!important;line-height:52px!important;color:var(--poke-custom-player-text)!important}.video-js .vjs-fullscreen-control{order:950!important}@media (max-width:640px){:root{--poke-custom-player-progress-left:14px;--poke-custom-player-progress-right:14px;--poke-custom-player-progress-top:14px}.video-js .vjs-title-bar-title{top:14px!important;left:14px!important;max-width:92%!important;font-size:1.12em!important}.video-js .vjs-title-bar-description{right:var(--poke-custom-player-progress-right)!important;bottom:var(--poke-custom-player-description-bottom-mobile)!important;max-width:min(76%,460px)!important;min-height:36px!important;padding:.62em .9em!important;font-size:.8em!important}.video-js .vjs-control-bar{height:var(--poke-custom-player-control-height-mobile)!important;gap:6px!important;padding:34px 12px 9px!important}.video-js .vjs-control,.video-js .vjs-button,.video-js .vjs-volume-panel .vjs-mute-control,.video-js .vjs-picture-in-picture-control,.video-js .vjs-subs-caps-button,.video-js .vjs-audio-button,.video-js .vjs-playback-rate,.video-js .vjs-chapters-button,.video-js .vjs-descriptions-button,.video-js .vjs-captions-button,.video-js .vjs-quality-selector,.video-js .vjs-quality-menu-wrapper,.video-js .vjs-menu-button,.video-js .vjs-fullscreen-control{width:var(--poke-custom-player-button-size-mobile)!important;height:var(--poke-custom-player-button-size-mobile)!important;min-width:var(--poke-custom-player-button-size-mobile)!important}.video-js .vjs-control .vjs-icon-placeholder:before,.video-js .vjs-button>.vjs-icon-placeholder:before{font-family:VideoJS!important;font-size:20px!important;line-height:var(--poke-custom-player-button-size-mobile)!important}.video-js .vjs-play-control{order:10!important;margin-right:4px!important}.video-js .vjs-play-control .vjs-icon-placeholder:before{font-family:VideoJS!important;font-size:24px!important}.video-js .vjs-volume-panel{order:20!important;min-width:var(--poke-custom-player-button-size-mobile)!important;height:var(--poke-custom-player-button-size-mobile)!important;margin-right:0!important}.video-js .vjs-volume-panel .vjs-mute-control{width:var(--poke-custom-player-button-size-mobile)!important;height:var(--poke-custom-player-button-size-mobile)!important;min-width:var(--poke-custom-player-button-size-mobile)!important}.video-js .vjs-volume-control,.video-js .vjs-volume-control.vjs-control,.video-js .vjs-volume-horizontal{display:none!important}.video-js .vjs-control-bar .vjs-button.vjs-player-time-toggle,.video-js .vjs-control-bar .vjs-player-time-toggle{order:30!important;height:var(--poke-custom-player-button-size-mobile)!important;padding:0 10px!important;margin:0 6px 0 -1px!important;font-size:12px!important}.video-js .vjs-progress-control{left:var(--poke-custom-player-progress-left)!important;right:var(--poke-custom-player-progress-right)!important;top:var(--poke-custom-player-progress-top)!important}.video-js .vjs-progress-control:hover{top:calc(var(--poke-custom-player-progress-top) - 2px)!important}.video-js .vjs-time-control{height:var(--poke-custom-player-button-size-mobile)!important;font-size:12px!important}.video-js .vjs-picture-in-picture-control,.video-js .vjs-subs-caps-button,.video-js .vjs-audio-button,.video-js .vjs-playback-rate,.video-js .vjs-chapters-button,.video-js .vjs-descriptions-button,.video-js .vjs-captions-button{display:none!important}} .fa-brands,
.fab, .fa-brands {
  font-family:"Font Awesome 6 Brands" !important;
  font-weight:400
}
.fa, .fa-duotone, .fa-light, .fa-regular, .fa-solid, .fa-thin, .fad, .fal, .far, .fas, .fat {
  font-family: "Font Awesome 6 Pro" !important;
}`;

  document.head.appendChild(customVideoJsUI);


window.pokePlayer = {
    ver:`21-6740c111-vjs-${videojs.VERSION}`,
    canHasAmbientMode:true,
    videoID:new URLSearchParams(window.location.search).get('v'),
    supported_itag_list:["22","136", "140", "298", "18", "400", "401", "313", "271"],
    formats:["SD", "HD", "4K", "2K", "UHD", "FHD"],
	YoutubeAPI,
    clientVideoPlayerID:"0004de42",
}


/* video js plugins */









/*  github: https://github.com/afrmtbl/videojs-youtube-annotations */
// sadly..doesnt work anymore :<
class AnnotationParser {
	static get defaultAppearanceAttributes() {
		return {
			bgColor: 0xFFFFFF,
			bgOpacity: 0.80,
			fgColor: 0,
			textSize: 3.15
		};
	}

	static get attributeMap() {
		return {
			type: "tp",
			style: "s",
			x: "x",
			y: "y",
			width: "w",
			height: "h",

			sx: "sx",
			sy: "sy",

			timeStart: "ts",
			timeEnd: "te",
			text: "t",

			actionType: "at",
			actionUrl: "au",
			actionUrlTarget: "aut",
			actionSeconds: "as",

			bgOpacity: "bgo",
			bgColor: "bgc",
			fgColor: "fgc",
			textSize: "txsz"
		};
	}

	/* AR ANNOTATION FORMAT */
	deserializeAnnotation(serializedAnnotation) {
		const map = this.constructor.attributeMap;
		const attributes = serializedAnnotation.split(",");
		const annotation = {};
		for (const attribute of attributes) {
			const [ key, value ] = attribute.split("=");
			const mappedKey = this.getKeyByValue(map, key);

			let finalValue = "";

			if (["text", "actionType", "actionUrl", "actionUrlTarget", "type", "style"].indexOf(mappedKey) > -1) {
				finalValue = decodeURIComponent(value);
			}
			else {
				finalValue = parseFloat(value, 10);
			}
			annotation[mappedKey] = finalValue;
		}
		return annotation;
	}
	serializeAnnotation(annotation) {
		const map = this.constructor.attributeMap;
		let serialized = "";
		for (const key in annotation) {
			const mappedKey = map[key];
			if ((["text", "actionType", "actionUrl", "actionUrlTarget"].indexOf(key) > -1) && mappedKey && annotation.hasOwnProperty(key)) {
				let text = encodeURIComponent(annotation[key]);
				serialized += `${mappedKey}=${text},`;
			}
			else if ((["text", "actionType", "actionUrl", "actionUrlTarget"].indexOf("key") === -1) && mappedKey && annotation.hasOwnProperty(key)) {
				serialized += `${mappedKey}=${annotation[key]},`;
			}
		}
		// remove trailing comma
		return serialized.substring(0, serialized.length - 1);
	}

	deserializeAnnotationList(serializedAnnotationString) {
		const serializedAnnotations = serializedAnnotationString.split(";");
		serializedAnnotations.length = serializedAnnotations.length - 1;
		const annotations = [];
		for (const annotation of serializedAnnotations) {
			annotations.push(this.deserializeAnnotation(annotation));
		}
		return annotations;
	}
	serializeAnnotationList(annotations) {
		let serialized = "";
		for (const annotation of annotations) {
			serialized += this.serializeAnnotation(annotation) + ";";
		}
		return serialized;
	}

	/* PARSING YOUTUBE'S ANNOTATION FORMAT */
	xmlToDom(xml) {
		const parser = new DOMParser();
		const dom = parser.parseFromString(xml, "application/xml");
		return dom;
	}
	getAnnotationsFromXml(xml) {
		const dom = this.xmlToDom(xml);
		return dom.getElementsByTagName("annotation");
	}
	parseYoutubeAnnotationList(annotationElements) {
		const annotations = [];
		for (const el of annotationElements) {
			const parsedAnnotation = this.parseYoutubeAnnotation(el);
			if (parsedAnnotation) annotations.push(parsedAnnotation);
		}
		return annotations;
	}
	parseYoutubeAnnotation(annotationElement) {
		const base = annotationElement;
		const attributes = this.getAttributesFromBase(base);
		if (!attributes.type || attributes.type === "pause") return null;

		const text = this.getTextFromBase(base);
		const action = this.getActionFromBase(base);

		const backgroundShape = this.getBackgroundShapeFromBase(base);
		if (!backgroundShape) return null;
		const timeStart = backgroundShape.timeRange.start;
		const timeEnd = backgroundShape.timeRange.end;

		if (isNaN(timeStart) || isNaN(timeEnd) || timeStart === null || timeEnd === null) {
			return null;
		}

		const appearance = this.getAppearanceFromBase(base);

		// properties the renderer needs
		let annotation = {
			// possible values: text, highlight, pause, branding
			type: attributes.type,
			// x, y, width, and height as percent of video size
			x: backgroundShape.x, 
			y: backgroundShape.y, 
			width: backgroundShape.width, 
			height: backgroundShape.height,
			// what time the annotation is shown in seconds
			timeStart,
			timeEnd
		};
		// properties the renderer can work without
		if (attributes.style) annotation.style = attributes.style;
		if (text) annotation.text = text;
		if (action) annotation = Object.assign(action, annotation);
		if (appearance) annotation = Object.assign(appearance, annotation);

		if (backgroundShape.hasOwnProperty("sx")) annotation.sx = backgroundShape.sx;
		if (backgroundShape.hasOwnProperty("sy")) annotation.sy = backgroundShape.sy;

		return annotation;
	}
	getBackgroundShapeFromBase(base) {
		const movingRegion = base.getElementsByTagName("movingRegion")[0];
		if (!movingRegion) return null;
		const regionType = movingRegion.getAttribute("type");

		const regions = movingRegion.getElementsByTagName(`${regionType}Region`);
		const timeRange = this.extractRegionTime(regions);

		const shape = {
			type: regionType,
			x: parseFloat(regions[0].getAttribute("x"), 10),
			y: parseFloat(regions[0].getAttribute("y"), 10),
			width: parseFloat(regions[0].getAttribute("w"), 10),
			height: parseFloat(regions[0].getAttribute("h"), 10),
			timeRange
		}

		const sx = regions[0].getAttribute("sx");
		const sy = regions[0].getAttribute("sy");

		if (sx) shape.sx = parseFloat(sx, 10);
		if (sy) shape.sy = parseFloat(sy, 10);
		
		return shape;
	}
	getAttributesFromBase(base) {
		const attributes = {};
		attributes.type = base.getAttribute("type");
		attributes.style = base.getAttribute("style");
		return attributes;
	}
	getTextFromBase(base) {
		const textElement = base.getElementsByTagName("TEXT")[0];
		if (textElement) return textElement.textContent;
	}
	getActionFromBase(base) {
		const actionElement = base.getElementsByTagName("action")[0];
		if (!actionElement) return null;
		const typeAttr = actionElement.getAttribute("type");

		const urlElement = actionElement.getElementsByTagName("url")[0];
		if (!urlElement) return null;
		const actionUrlTarget = urlElement.getAttribute("target");
		const href = urlElement.getAttribute("value");
		// only allow links to youtube
		// can be changed in the future
		if (href.startsWith("https://www.youtube.com/")) {
			const url = new URL(href);
			const srcVid = url.searchParams.get("src_vid");
			const toVid = url.searchParams.get("v");

			return this.linkOrTimestamp(url, srcVid, toVid, actionUrlTarget);
		}
	}
	linkOrTimestamp(url, srcVid, toVid, actionUrlTarget) {
		// check if it's a link to a new video
		// or just a timestamp
		if (srcVid && toVid && srcVid === toVid) {
			let seconds = 0;
			const hash = url.hash;
			if (hash && hash.startsWith("#t=")) {
				const timeString = url.hash.split("#t=")[1];
				seconds = this.timeStringToSeconds(timeString);
			}
			return {actionType: "time", actionSeconds: seconds}
		}
		else {
			return {actionType: "url", actionUrl: url.href, actionUrlTarget};
		}
	}
	getAppearanceFromBase(base) {
		const appearanceElement = base.getElementsByTagName("appearance")[0];
		const styles = this.constructor.defaultAppearanceAttributes;

		if (appearanceElement) {
			const bgOpacity = appearanceElement.getAttribute("bgAlpha");
			const bgColor = appearanceElement.getAttribute("bgColor");
			const fgColor = appearanceElement.getAttribute("fgColor");
			const textSize = appearanceElement.getAttribute("textSize");
			// not yet sure what to do with effects 
			// const effects = appearanceElement.getAttribute("effects");

			// 0.00 to 1.00
			if (bgOpacity) styles.bgOpacity = parseFloat(bgOpacity, 10);
			// 0 to 256 ** 3
			if (bgColor) styles.bgColor = parseInt(bgColor, 10);
			if (fgColor) styles.fgColor = parseInt(fgColor, 10);
			// 0.00 to 100.00?
			if (textSize) styles.textSize = parseFloat(textSize, 10);
		}

		return styles;
	}

	/* helper functions */
	extractRegionTime(regions) {
		let timeStart = regions[0].getAttribute("t");
		timeStart = this.hmsToSeconds(timeStart);

		let timeEnd = regions[regions.length - 1].getAttribute("t");
		timeEnd = this.hmsToSeconds(timeEnd);

		return {start: timeStart, end: timeEnd}
	}
	// https://stackoverflow.com/a/9640417/10817894
	hmsToSeconds(hms) {
	    let p = hms.split(":");
	    let s = 0;
	    let m = 1;

	    while (p.length > 0) {
	        s += m * parseFloat(p.pop(), 10);
	        m *= 60;
	    }
	    return s;
	}
	timeStringToSeconds(time) {
		let seconds = 0;

		const h = time.split("h");
	  	const m = (h[1] || time).split("m");
	  	const s = (m[1] || time).split("s");
		  
	  	if (h[0] && h.length === 2) seconds += parseInt(h[0], 10) * 60 * 60;
	  	if (m[0] && m.length === 2) seconds += parseInt(m[0], 10) * 60;
	  	if (s[0] && s.length === 2) seconds += parseInt(s[0], 10);

		return seconds;
	}
	getKeyByValue(obj, value) {
		for (const key in obj) {
			if (obj.hasOwnProperty(key)) {
				if (obj[key] === value) {
					return key;
				}
			}
		}
	}
}
class AnnotationRenderer {
	constructor(annotations, container, playerOptions, updateInterval = 1000) {
		if (!annotations) throw new Error("Annotation objects must be provided");
		if (!container) throw new Error("An element to contain the annotations must be provided");

		if (playerOptions && playerOptions.getVideoTime && playerOptions.seekTo) {
			this.playerOptions = playerOptions;
		}
		else {
			console.info("AnnotationRenderer is running without a player. The update method will need to be called manually.");
		}

		this.annotations = annotations;
		this.container = container;

		this.annotationsContainer = document.createElement("div");
		this.annotationsContainer.classList.add("__cxt-ar-annotations-container__");
		this.annotationsContainer.setAttribute("data-layer", "4");
		this.annotationsContainer.addEventListener("click", e => {
			this.annotationClickHandler(e);
		});
		this.container.prepend(this.annotationsContainer);

		this.createAnnotationElements();

		// in case the dom already loaded
		this.updateAllAnnotationSizes();
		window.addEventListener("DOMContentLoaded", e => {
			this.updateAllAnnotationSizes();
		});

		this.updateInterval = updateInterval;
		this.updateIntervalId = null;
	}
	changeAnnotationData(annotations) {
		this.stop();
		this.removeAnnotationElements();
		this.annotations = annotations;
		this.createAnnotationElements();
		this.start();
	}
	createAnnotationElements() {
		for (const annotation of this.annotations) {
			const el = document.createElement("div");
			el.classList.add("__cxt-ar-annotation__");

			annotation.__element = el;
			el.__annotation = annotation;

			// close button
			const closeButton = this.createCloseElement();
			closeButton.addEventListener("click", e => {
				el.setAttribute("hidden", "");
				el.setAttribute("data-ar-closed", "");
				if (el.__annotation.__speechBubble) {
					const speechBubble = el.__annotation.__speechBubble;
					speechBubble.style.display = "none";
				}
			});
			el.append(closeButton);

			if (annotation.text) {
				const textNode = document.createElement("span");
				textNode.textContent = annotation.text;
				el.append(textNode);
				el.setAttribute("data-ar-has-text", "");
			}

			if (annotation.style === "speech") {
				const containerDimensions = this.container.getBoundingClientRect();
				const speechX = this.percentToPixels(containerDimensions.width, annotation.x);
				const speechY = this.percentToPixels(containerDimensions.height, annotation.y);

				const speechWidth = this.percentToPixels(containerDimensions.width, annotation.width);
				const speechHeight = this.percentToPixels(containerDimensions.height, annotation.height);

				const speechPointX = this.percentToPixels(containerDimensions.width, annotation.sx);
				const speechPointY = this.percentToPixels(containerDimensions.height, annotation.sy);

				const bubbleColor = this.getFinalAnnotationColor(annotation, false);
				const bubble = this.createSvgSpeechBubble(speechX, speechY, speechWidth, speechHeight, speechPointX, speechPointY, bubbleColor, annotation.__element);
				bubble.style.display = "none";
				bubble.style.overflow = "visible";
				el.style.pointerEvents = "none";
				bubble.__annotationEl = el;
				annotation.__speechBubble = bubble;

				const path = bubble.getElementsByTagName("path")[0];
				path.addEventListener("mouseover", () => {
					closeButton.style.display = "block";
					// path.style.cursor = "pointer";
					closeButton.style.cursor = "pointer";
					path.setAttribute("fill", this.getFinalAnnotationColor(annotation, true));
				});
				path.addEventListener("mouseout", e => {
					if (!e.relatedTarget.classList.contains("__cxt-ar-annotation-close__")) {
						closeButton.style.display ="none";
						// path.style.cursor = "default";
						closeButton.style.cursor = "default";
						path.setAttribute("fill", this.getFinalAnnotationColor(annotation, false));
					}
				});

				closeButton.addEventListener("mouseleave", () => {
					closeButton.style.display = "none";
					path.style.cursor = "default";
					closeButton.style.cursor = "default";
					path.setAttribute("fill", this.getFinalAnnotationColor(annotation, false));
				});

				el.prepend(bubble);
			}
			else if (annotation.type === "highlight") {
				el.style.backgroundColor = "";
				el.style.border = `2.5px solid ${this.getFinalAnnotationColor(annotation, false)}`;
				if (annotation.actionType === "url")
					el.style.cursor = "pointer";
			}
			else if (annotation.style !== "title") {
				el.style.backgroundColor = this.getFinalAnnotationColor(annotation);
				el.addEventListener("mouseenter", () => {
					el.style.backgroundColor = this.getFinalAnnotationColor(annotation, true);
				});
				el.addEventListener("mouseleave", () => {
					el.style.backgroundColor = this.getFinalAnnotationColor(annotation, false);
				});
				if (annotation.actionType === "url")
					el.style.cursor = "pointer";
			}

			el.style.color = `#${this.decimalToHex(annotation.fgColor)}`;

			el.setAttribute("data-ar-type", annotation.type);
			el.setAttribute("hidden", "");
			this.annotationsContainer.append(el);
		}
	}
	createCloseElement() {
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("viewBox", "0 0 100 100")
		svg.classList.add("__cxt-ar-annotation-close__");

		const path = document.createElementNS(svg.namespaceURI, "path");
		path.setAttribute("d", "M25 25 L 75 75 M 75 25 L 25 75");
		path.setAttribute("stroke", "#bbb");
		path.setAttribute("stroke-width", 10)
		path.setAttribute("x", 5);
		path.setAttribute("y", 5);

		const circle = document.createElementNS(svg.namespaceURI, "circle");
		circle.setAttribute("cx", 50);
		circle.setAttribute("cy", 50);
		circle.setAttribute("r", 50);

		svg.append(circle, path);
		return svg;
	}
	createSvgSpeechBubble(x, y, width, height, pointX, pointY, color = "white", element, svg) {

		const horizontalBaseStartMultiplier = 0.17379070765180116;
		const horizontalBaseEndMultiplier = 0.14896346370154384;

		const verticalBaseStartMultiplier = 0.12;
		const verticalBaseEndMultiplier = 0.3;

		let path;

		if (!svg) {
			svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.classList.add("__cxt-ar-annotation-speech-bubble__");

			path = document.createElementNS("http://www.w3.org/2000/svg", "path");
			path.setAttribute("fill", color);
			svg.append(path);
		}
		else {
			path = svg.children[0];
		}

		svg.style.position = "absolute";
		svg.setAttribute("width", "100%");
		svg.setAttribute("height", "100%");
		svg.style.left = "0";
		svg.style.top = "0";

		let positionStart;

		let baseStartX = 0;
		let baseStartY = 0;

		let baseEndX = 0;
		let baseEndY = 0;

		let pointFinalX = pointX;
		let pointFinalY = pointY;

		let commentRectPath;
		const pospad = 20;

		let textWidth = 0;
		let textHeight = 0;
		let textX = 0;
		let textY = 0;

		let textElement;
		let closeElement;

		if (element) {
			textElement = element.getElementsByTagName("span")[0];
			closeElement = element.getElementsByClassName("__cxt-ar-annotation-close__")[0];
		}

		if (pointX > ((x + width) - (width / 2)) && pointY > y + height) {
			positionStart = "br";
			baseStartX = width - ((width * horizontalBaseStartMultiplier) * 2);
			baseEndX = baseStartX + (width * horizontalBaseEndMultiplier);
			baseStartY = height;
			baseEndY = height;

			pointFinalX = pointX - x;
			pointFinalY = pointY - y;
			element.style.height = pointY - y;
			commentRectPath = `L${width} ${height} L${width} 0 L0 0 L0 ${baseStartY} L${baseStartX} ${baseStartY}`;
			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = 0;
				textY = 0;
			}
		}
		else if (pointX < ((x + width) - (width / 2)) && pointY > y + height) {
			positionStart = "bl";
			baseStartX = width * horizontalBaseStartMultiplier;
			baseEndX = baseStartX + (width * horizontalBaseEndMultiplier);
			baseStartY = height;
			baseEndY = height;

			pointFinalX = pointX - x;
			pointFinalY = pointY - y;
			element.style.height = `${pointY - y}px`;
			commentRectPath = `L${width} ${height} L${width} 0 L0 0 L0 ${baseStartY} L${baseStartX} ${baseStartY}`;
			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = 0;
				textY = 0;
			}
		}
		else if (pointX > ((x + width) - (width / 2)) && pointY < (y - pospad)) {
			positionStart = "tr";
			baseStartX = width - ((width * horizontalBaseStartMultiplier) * 2);
			baseEndX = baseStartX + (width * horizontalBaseEndMultiplier);

			const yOffset = y - pointY;
			baseStartY = yOffset;
			baseEndY = yOffset;
			element.style.top = y - yOffset + "px";
			element.style.height = height + yOffset + "px";

			pointFinalX = pointX - x;
			pointFinalY = 0;
			commentRectPath = `L${width} ${yOffset} L${width} ${height + yOffset} L0 ${height + yOffset} L0 ${yOffset} L${baseStartX} ${baseStartY}`;
			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = 0;
				textY = yOffset;
			}
		}
		else if (pointX < ((x + width) - (width / 2)) && pointY < y) {
			positionStart = "tl";
			baseStartX = width * horizontalBaseStartMultiplier;
			baseEndX = baseStartX + (width * horizontalBaseEndMultiplier);

			const yOffset = y - pointY;
			baseStartY = yOffset;
			baseEndY = yOffset;
			element.style.top = y - yOffset + "px";
			element.style.height = height + yOffset + "px";

			pointFinalX = pointX - x;
			pointFinalY = 0;
			commentRectPath = `L${width} ${yOffset} L${width} ${height + yOffset} L0 ${height + yOffset} L0 ${yOffset} L${baseStartX} ${baseStartY}`;

			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = 0;
				textY = yOffset;
			}
		}
		else if (pointX > (x + width) && pointY > (y - pospad) && pointY < ((y + height) - pospad)) {
			positionStart = "r";

			const xOffset = pointX - (x + width);

			baseStartX = width;
			baseEndX = width;

			element.style.width = width + xOffset + "px";

			baseStartY = height * verticalBaseStartMultiplier;
			baseEndY = baseStartY + (height * verticalBaseEndMultiplier);

			pointFinalX = width + xOffset;
			pointFinalY = pointY - y;
			commentRectPath = `L${baseStartX} ${height} L0 ${height} L0 0 L${baseStartX} 0 L${baseStartX} ${baseStartY}`;
			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = 0;
				textY = 0;
			}
		}
		else if (pointX < x && pointY > y && pointY < (y + height)) {
			positionStart = "l";

			const xOffset = x - pointX;

			baseStartX = xOffset;
			baseEndX = xOffset;

			element.style.left = x - xOffset + "px";
			element.style.width = width + xOffset + "px";

			baseStartY = height * verticalBaseStartMultiplier;
			baseEndY = baseStartY + (height * verticalBaseEndMultiplier);

			pointFinalX = 0;
			pointFinalY = pointY - y;
			commentRectPath = `L${baseStartX} ${height} L${width + baseStartX} ${height} L${width + baseStartX} 0 L${baseStartX} 0 L${baseStartX} ${baseStartY}`;
			if (textElement) {
				textWidth = width;
				textHeight = height;
				textX = xOffset;
				textY = 0;
			}
		}
		else {
			return svg;
		}

		if (textElement) {
			textElement.style.left = textX + "px";
			textElement.style.top = textY + "px";
			textElement.style.width = textWidth + "px";
			textElement.style.height = textHeight + "px";
		}
		if (closeElement) {
			const closeSize = parseFloat(this.annotationsContainer.style.getPropertyValue("--annotation-close-size"), 10);
			if (closeSize) {
				closeElement.style.left = ((textX + textWidth) + (closeSize / -1.8)) + "px";
				closeElement.style.top = (textY + (closeSize / -1.8)) + "px";
			}
		}

		const pathData = `M${baseStartX} ${baseStartY} L${pointFinalX} ${pointFinalY} L${baseEndX} ${baseEndY} ${commentRectPath}`;
		path.setAttribute("d", pathData);

		return svg;
	}
	getFinalAnnotationColor(annotation, hover = false) {
		const alphaHex = hover ? (0xE6).toString(16) : Math.floor((annotation.bgOpacity * 255)).toString(16);
		if (!isNaN(annotation.bgColor)) {
			const bgColorHex = this.decimalToHex(annotation.bgColor);

			const backgroundColor = `#${bgColorHex}${alphaHex}`;
			return backgroundColor;
		}
	}
	removeAnnotationElements() {
		for (const annotation of this.annotations) {
			annotation.__element.remove();
		}
	}
	update(videoTime) {
		for (const annotation of this.annotations) {
			const el = annotation.__element;
			if (el.hasAttribute("data-ar-closed")) continue;
			const start = annotation.timeStart;
			const end = annotation.timeEnd;

			if (el.hasAttribute("hidden") && (videoTime >= start && videoTime < end)) {
				el.removeAttribute("hidden");
				if (annotation.style === "speech" && annotation.__speechBubble) {
					annotation.__speechBubble.style.display = "block";
				}
			}
			else if (!el.hasAttribute("hidden") && (videoTime < start || videoTime > end)) {
				el.setAttribute("hidden", "");
				if (annotation.style === "speech" && annotation.__speechBubble) {
					annotation.__speechBubble.style.display = "none";
				}
			}
		}
	}
	start() {
		if (!this.playerOptions) throw new Error("playerOptions must be provided to use the start method");

		const videoTime = this.playerOptions.getVideoTime();
		if (!this.updateIntervalId) {
			this.update(videoTime);
			this.updateIntervalId = setInterval(() => {
				const videoTime = this.playerOptions.getVideoTime();
				this.update(videoTime);
				window.dispatchEvent(new CustomEvent("__ar_renderer_start"));
			}, this.updateInterval);
		}
	}
	stop() {
		if (!this.playerOptions) throw new Error("playerOptions must be provided to use the stop method");

		const videoTime = this.playerOptions.getVideoTime();
		if (this.updateIntervalId) {
			this.update(videoTime);
			clearInterval(this.updateIntervalId);
			this.updateIntervalId = null;
			window.dispatchEvent(new CustomEvent("__ar_renderer_stop"));
		}
	}

	updateAnnotationTextSize(annotation, containerHeight) {
		if (annotation.textSize) {
			const textSize = (annotation.textSize / 100) * containerHeight;
			annotation.__element.style.fontSize = `${textSize}px`;
		}
	}
	updateTextSize() {
		const containerHeight = this.container.getBoundingClientRect().height;
		// should be run when the video resizes
		for (const annotation of this.annotations) {
			this.updateAnnotationTextSize(annotation, containerHeight);
		}
	}
	updateCloseSize(containerHeight) {
		if (!containerHeight) containerHeight = this.container.getBoundingClientRect().height;
		const multiplier = 0.0423;
		this.annotationsContainer.style.setProperty("--annotation-close-size", `${containerHeight * multiplier}px`);
	}
	updateAnnotationDimensions(annotations, videoWidth, videoHeight) {
		const playerWidth = this.container.getBoundingClientRect().width;
		const playerHeight = this.container.getBoundingClientRect().height;

		const widthDivider = playerWidth / videoWidth;
		const heightDivider = playerHeight / videoHeight;

		let scaledVideoWidth = playerWidth;
		let scaledVideoHeight = playerHeight;

		if (widthDivider % 1 !== 0 || heightDivider % 1 !== 0) {
			// vertical bars
			if (widthDivider > heightDivider) {
				scaledVideoWidth = (playerHeight / videoHeight) * videoWidth;
				scaledVideoHeight = playerHeight;
			}
			// horizontal bars
			else if (heightDivider > widthDivider) {
				scaledVideoWidth = playerWidth;
				scaledVideoHeight = (playerWidth / videoWidth) * videoHeight;
			}
		}

		const verticalBlackBarWidth = (playerWidth - scaledVideoWidth) / 2;
		const horizontalBlackBarHeight = (playerHeight - scaledVideoHeight) / 2;

		const widthOffsetPercent = (verticalBlackBarWidth / playerWidth * 100);
		const heightOffsetPercent = (horizontalBlackBarHeight / playerHeight * 100);

		const widthMultiplier = (scaledVideoWidth / playerWidth);
		const heightMultiplier = (scaledVideoHeight / playerHeight);

		for (const annotation of annotations) {
			const el = annotation.__element;

			let ax = widthOffsetPercent + (annotation.x * widthMultiplier);
			let ay = heightOffsetPercent + (annotation.y * heightMultiplier);
			let aw = annotation.width * widthMultiplier;
			let ah = annotation.height * heightMultiplier;

			el.style.left = `${ax}%`;
			el.style.top = `${ay}%`;

			el.style.width = `${aw}%`;
			el.style.height = `${ah}%`;

			let horizontalPadding = scaledVideoWidth * 0.008;
			let verticalPadding = scaledVideoHeight * 0.008;

			if (annotation.style === "speech" && annotation.text) {
				const pel = annotation.__element.getElementsByTagName("span")[0];
				horizontalPadding *= 2;
				verticalPadding *= 2;

				pel.style.paddingLeft = horizontalPadding + "px";
				pel.style.paddingRight = horizontalPadding + "px";
				pel.style.paddingBottom = verticalPadding + "px";
				pel.style.paddingTop = verticalPadding + "px";
			}
			else if (annotation.style !== "speech") {
				el.style.paddingLeft = horizontalPadding + "px";
				el.style.paddingRight = horizontalPadding + "px";
				el.style.paddingBottom = verticalPadding + "px";
				el.style.paddingTop = verticalPadding + "px";
			}

			if (annotation.__speechBubble) {
				const asx = this.percentToPixels(playerWidth, ax);
				const asy = this.percentToPixels(playerHeight, ay);
				const asw = this.percentToPixels(playerWidth, aw);
				const ash = this.percentToPixels(playerHeight, ah);

				let sx = widthOffsetPercent + (annotation.sx * widthMultiplier);
				let sy = heightOffsetPercent + (annotation.sy * heightMultiplier);
				sx = this.percentToPixels(playerWidth, sx);
				sy = this.percentToPixels(playerHeight, sy);

				this.createSvgSpeechBubble(asx, asy, asw, ash, sx, sy, null, annotation.__element, annotation.__speechBubble);
			}

			this.updateAnnotationTextSize(annotation, scaledVideoHeight);
			this.updateCloseSize(scaledVideoHeight);
		}
	}

	updateAllAnnotationSizes() {
		if (this.playerOptions && this.playerOptions.getOriginalVideoWidth && this.playerOptions.getOriginalVideoHeight) {
			const videoWidth = this.playerOptions.getOriginalVideoWidth();
			const videoHeight = this.playerOptions.getOriginalVideoHeight();
			this.updateAnnotationDimensions(this.annotations, videoWidth, videoHeight);
		}
		else {
			const playerWidth = this.container.getBoundingClientRect().width;
			const playerHeight = this.container.getBoundingClientRect().height;
			this.updateAnnotationDimensions(this.annotations, playerWidth, playerHeight);
		}
	}

	hideAll() {
		for (const annotation of this.annotations) {
			annotation.__element.setAttribute("hidden", "");
		}
	}
	annotationClickHandler(e) {
		let annotationElement = e.target;
		// if we click on annotation text instead of the actual annotation element
		if (!annotationElement.matches(".__cxt-ar-annotation__") && !annotationElement.closest(".__cxt-ar-annotation-close__")) {
			annotationElement = annotationElement.closest(".__cxt-ar-annotation__");
			if (!annotationElement) return null;
		} 
		let annotationData = annotationElement.__annotation;

		if (!annotationElement || !annotationData) return;

		if (annotationData.actionType === "time") {
			const seconds = annotationData.actionSeconds;
			if (this.playerOptions) {
				this.playerOptions.seekTo(seconds);
				const videoTime = this.playerOptions.getVideoTime();
				this.update(videoTime);
			}
			window.dispatchEvent(new CustomEvent("__ar_seek_to", {detail: {seconds}}));
		}
		else if (annotationData.actionType === "url") {
			const data = {url: annotationData.actionUrl, target: annotationData.actionUrlTarget || "current"};

			const timeHash = this.extractTimeHash(new URL(data.url));
			if (timeHash && timeHash.hasOwnProperty("seconds")) {
				data.seconds = timeHash.seconds;
			}
			window.dispatchEvent(new CustomEvent("__ar_annotation_click", {detail: data}));
		}
	}

	setUpdateInterval(ms) {
		this.updateInterval = ms;
		this.stop();
		this.start();
	}
	// https://stackoverflow.com/a/3689638/10817894
	decimalToHex(dec) {
		let hex = dec.toString(16);
		hex = "000000".substr(0, 6 - hex.length) + hex; 
		return hex;
	}
	extractTimeHash(url) {
		if (!url) throw new Error("A URL must be provided");
		const hash = url.hash;

		if (hash && hash.startsWith("#t=")) {
			const timeString = url.hash.split("#t=")[1];
			const seconds = this.timeStringToSeconds(timeString);
			return {seconds};
		}
		else {
			return false;
		}
	}
	timeStringToSeconds(time) {
		let seconds = 0;

		const h = time.split("h");
	  	const m = (h[1] || time).split("m");
	  	const s = (m[1] || time).split("s");
		  
	  	if (h[0] && h.length === 2) seconds += parseInt(h[0], 10) * 60 * 60;
	  	if (m[0] && m.length === 2) seconds += parseInt(m[0], 10) * 60;
	  	if (s[0] && s.length === 2) seconds += parseInt(s[0], 10);

		return seconds;
	}
	percentToPixels(a, b) {
		return a * b / 100;
	}
}
function youtubeAnnotationsPlugin(options) {
	if (!options.annotationXml) throw new Error("Annotation data must be provided");
	if (!options.videoContainer) throw new Error("A video container to overlay the data on must be provided");

	const player = this;

	const xml = options.annotationXml;
	const parser = new AnnotationParser();
	const annotationElements = parser.getAnnotationsFromXml(xml);
	const annotations = parser.parseYoutubeAnnotationList(annotationElements);

	const videoContainer = options.videoContainer;

	const playerOptions = {
		getVideoTime() {
			return player.currentTime();
		},
		seekTo(seconds) {
			player.currentTime(seconds);
		},
		getOriginalVideoWidth() {
			return player.videoWidth();
		},
		getOriginalVideoHeight() {
			return player.videoHeight();
		}
	};

	raiseControls();
	const renderer = new AnnotationRenderer(annotations, videoContainer, playerOptions, options.updateInterval);
	setupEventListeners(player, renderer);
	renderer.start();
}

function setupEventListeners(player, renderer) {
	if (!player) throw new Error("A video player must be provided");
	// should be throttled for performance
	player.on("playerresize", e => {
		renderer.updateAllAnnotationSizes(renderer.annotations);
	});
	// Trigger resize since the video can have different dimensions than player
	player.one("loadedmetadata", e => {
		renderer.updateAllAnnotationSizes(renderer.annotations);
	});

	player.on("pause", e => {
		renderer.stop();
	});
	player.on("play", e => {
		renderer.start();
	});
	player.on("seeking", e => {
		renderer.update();
	});
	player.on("seeked", e => {
		renderer.update();
	});
}

function raiseControls() {
	const styles = document.createElement("style");
	styles.textContent = `.vjs-control-bar {z-index: 21;}`;
	document.body.append(styles);
}