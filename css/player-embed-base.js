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

const SIMPLY_EMBED_HTML = `<div class="simply-embed-root" style="position:relative;width:100%;height:100%;background:#000;overflow:hidden;font-family:Arial,sans-serif;"><div class="simply-embed-title" style="position:absolute;top:0;left:0;right:0;padding:10px 54px 10px 12px;color:#fff;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(to bottom,rgba(0,0,0,0.72),rgba(0,0,0,0));z-index:2;pointer-events:none;">{{TITLE}}</div><button type="button" class="simply-embed-settings-btn" aria-label="Settings" aria-expanded="false" title="Settings"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49-.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z"/></svg></button><div class="simply-embed-menu" aria-hidden="true"><div class="simply-embed-row"><label class="simply-embed-label" for="simply-embed-quality">Quality</label><select id="simply-embed-quality" class="simply-embed-select simply-embed-quality" aria-label="Quality"></select></div><div class="simply-embed-row"><span class="simply-embed-label">Loop</span><button type="button" class="simply-embed-toggle simply-embed-loop" aria-pressed="false">Off</button></div><div class="simply-embed-row"><label class="simply-embed-label" for="simply-embed-captions">Captions</label><select id="simply-embed-captions" class="simply-embed-select simply-embed-captions" aria-label="Captions"></select></div></div><video class="simply-embed-video" controls playsinline webkit-playsinline preload="metadata" style="width:100%;height:100%;display:block;background:#000;object-fit:contain;"{{POSTER_ATTR}}>{{TRACKS}}</video><div class="simply-embed-error" style="display:none;position:absolute;inset:0;background:#111;color:#fff;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;text-align:center;z-index:6;"><div style="font-size:14px;">Playback error</div><button type="button" class="simply-embed-retry" style="background:#fff;color:#000;border:0;border-radius:16px;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;">Retry</button></div></div>`;
window.SIMPLY_EMBED_HTML = SIMPLY_EMBED_HTML;

(function() {
    'use strict';

    const config = window.__POKE_EMBED_DATA__;
    if (!config) return;

    const videoId = String(config.v || '');
    const encodedVideoId = encodeURIComponent(videoId);
    const actualHost = String(config.actualHost || 'poketube.fun');
    const proxyBase = String(config.proxyBase || '');
    const invMeta = config.invMeta || {};
    const urlParams = new URLSearchParams(window.location.search);
    const isSimplyEmbedMode = urlParams.get('type') === 'simply';
    const isMobileMode = !isSimplyEmbedMode && (config.mode === 'mobile' || Boolean(config.isMobile) || urlParams.get('type') === 'mobile');

    let isEmbeddedInIframe = false;
    try {
        isEmbeddedInIframe = window.self !== window.top;
    } catch (e) {
        isEmbeddedInIframe = true;
    }
    const isStandaloneMobile = isMobileMode && !isEmbeddedInIframe;

    if (isMobileMode && document.body && !document.body.classList.contains('mode-mobile')) {
        document.body.classList.add('mode-mobile');
    }
    if (isStandaloneMobile && document.body && !document.body.classList.contains('is-standalone-mobile')) {
        document.body.classList.add('is-standalone-mobile');
    }

    const syncConfig = {
        minPlayBuffer: 0.35,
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
        maxStartDesyncSec: 0.06,
        driftTolerance: 0.03,
        syncCooldownMs: 2200,
        watchdogMs: 110,
        tickMs: 25,
        seekTimeoutMs: 1800,
        longSeekTimeoutMs: 3200,
        highResSeekTimeoutMs: 3600,
        startupProtectionMs: 5500
    };

    const bufferMonitor = {
        aheadAt: function(media, targetTime) {
            if (!media) return 0;
            const ranges = media.buffered;
            if (!ranges || ranges.length === 0) return 0;
            const t = targetTime;
            const count = ranges.length;
            let matchedEnd = -1;
            const startTol = 0.35;

            for (let i = 0; i < count; i++) {
                const start = ranges.start(i);
                const end = ranges.end(i);
                if (t >= start - startTol && t <= end + 0.12) {
                    matchedEnd = end;
                    for (let j = i + 1; j < count; j++) {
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
            return this.aheadAt(media, targetTime !== undefined ? targetTime : (media ? media.currentTime : 0));
        },
        isTimeBuffered: function(media, targetTime, minLeadAfter) {
            const lead = minLeadAfter !== undefined ? minLeadAfter : 0.15;
            return this.aheadAt(media, targetTime) >= lead;
        },
        isNearEnd: function(media, targetTime) {
            if (!media) return false;
            const dur = media.duration;
            const t = targetTime !== undefined ? targetTime : media.currentTime;
            if (!dur || !isFinite(dur) || dur <= 0) return false;
            if (dur - t <= syncConfig.endTolerance) return true;
            if (dur - t <= 2.2 && this.aheadAt(media, t) + t >= dur - 0.3) return true;
            return false;
        },
        canPlayCleanly: function(media, requiredLead, timeBufferingMs, targetTime) {
            if (!media || media.seeking) return false;
            if (media.ended) return true;
            const rState = media.readyState;
            const t = targetTime !== undefined ? targetTime : media.currentTime;
            if (this.isNearEnd(media, t) && rState >= 2) return true;

            const lead = this.ahead(media, t);
            if (rState < 2) return false;
            if (rState >= 4 && (lead >= 0.05 || (media.buffered && media.buffered.length > 0))) return true;

            let dynamicLead = requiredLead;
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

    const compat = {
        now: function() {
            return Date.now();
        },
        perfNow: function() {
            return (window.performance && typeof window.performance.now === 'function') ? window.performance.now() : Date.now();
        },
        raf: function(fn) {
            if (document.hidden) {
                return setTimeout(fn, 16);
            }
            return (window.requestAnimationFrame || function(cb) { return setTimeout(cb, 16); })(fn);
        },
        lockPitch: function(media) {
            if (!media) return;
            const keys = ['preservesPitch', 'mozPreservesPitch', 'webkitPreservesPitch'];
            for (let i = 0; i < keys.length; i++) {
                if (keys[i] in media) {
                    try { media[keys[i]] = true; } catch (_) {}
                }
            }
        },
        safePlay: function(playFn) {
            try {
                const p = playFn();
                if (p && typeof p.catch === 'function') p.catch(function() {});
                return p;
            } catch (_) {
                return null;
            }
        },
        onSeekSettled: function(media, callback, timeoutMs, getTimeFn, targetTime) {
            let finished = false;
            let timer = 0;
            let settleTick = 0;
            let seekedEventSeen = false;
            const readTime = typeof getTimeFn === 'function' ? getTimeFn : function() { return media.currentTime; };
            const initialCur = readTime();
            const needsSeekMove = Boolean(targetTime !== undefined && isFinite(targetTime) && Math.abs(initialCur - targetTime) > 0.04);
            const isSettledNow = function() {
                if (media.seeking) return false;
                const cur = readTime();
                if (needsSeekMove && !seekedEventSeen && Math.abs(cur - initialCur) < 0.01 && Math.abs(cur - targetTime) > 0.08) {
                    return false;
                }
                if (bufferMonitor.isNearEnd(media, cur) && media.readyState >= 1) return true;
                return media.readyState >= 2;
            };
            const cleanup = function() {
                clearTimeout(timer);
                clearTimeout(settleTick);
                media.removeEventListener('seeked', onSeeked, false);
                media.removeEventListener('canplay', check, false);
                media.removeEventListener('canplaythrough', check, false);
                media.removeEventListener('loadeddata', check, false);
                media.removeEventListener('progress', check, false);
            };
            const done = function() {
                if (finished) return;
                finished = true;
                cleanup();
                callback();
            };
            const check = function() {
                if (finished) return;
                if (isSettledNow()) {
                    done();
                }
            };
            const onSeeked = function() {
                seekedEventSeen = true;
                check();
            };
            if (isSettledNow()) {
                settleTick = setTimeout(done, 4);
            } else {
                timer = setTimeout(done, timeoutMs || syncConfig.seekTimeoutMs);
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

    function createBackgroundShield() {
        let wakeLock = null;
        let webLockRelease = null;

        return {
            activate: function() {
                if (navigator.wakeLock && !wakeLock && !document.hidden) {
                    navigator.wakeLock.request('screen').then(function(sentinel) {
                        wakeLock = sentinel;
                        sentinel.addEventListener('release', function() { wakeLock = null; });
                    }).catch(function() {});
                }
                if (navigator.locks && !webLockRelease) {
                    navigator.locks.request('poke_embed_playback_lock', function() {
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

    function injectSimplyStyles() {
        if (document.getElementById('poke-simply-embed-styles')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'poke-simply-embed-styles';
        styleEl.textContent = `
            html, body {
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                height: 100% !important;
                background: #000 !important;
                overflow: hidden !important;
            }
            .video-wrapper, .audio-wrapper, .simply-embed-root {
                width: 100% !important;
                height: 100% !important;
            }
            .simply-embed-settings-btn {
                position: absolute;
                top: 10px;
                right: 10px;
                z-index: 4;
                width: 34px;
                height: 34px;
                border: 0;
                border-radius: 50%;
                background: rgba(16, 16, 16, 0.72);
                color: #fff;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                padding: 0;
                transition: opacity 0.2s ease, background-color 0.15s ease;
            }
            .simply-embed-settings-btn:hover {
                background: rgba(28, 28, 28, 0.92);
            }
            .simply-embed-settings-btn.is-faded {
                opacity: 0;
            }
            .simply-embed-menu {
                position: absolute;
                top: 50px;
                right: 10px;
                z-index: 5;
                min-width: 204px;
                max-width: calc(100% - 20px);
                background: rgba(18, 18, 18, 0.94);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 10px;
                padding: 8px 10px;
                box-sizing: border-box;
                color: #fff;
                display: none;
                flex-direction: column;
                gap: 8px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
                font-size: 13px;
            }
            .simply-embed-menu.is-open {
                display: flex;
            }
            .simply-embed-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .simply-embed-label {
                color: #e5e5e5;
                font-size: 13px;
                font-weight: 600;
                white-space: nowrap;
            }
            .simply-embed-select,
            .simply-embed-toggle {
                background: rgba(255, 255, 255, 0.12);
                color: #fff;
                border: 1px solid rgba(255, 255, 255, 0.18);
                border-radius: 6px;
                padding: 4px 8px;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                max-width: 130px;
            }
            .simply-embed-select option {
                background: #181818;
                color: #fff;
            }
            .simply-embed-select:disabled {
                opacity: 0.55;
                cursor: default;
            }
            .simply-embed-toggle[aria-pressed="true"] {
                background: #fff;
                color: #000;
                border-color: #fff;
            }
        `;
        document.head.appendChild(styleEl);
    }

    function injectCustomStyles() {
        if (document.getElementById('poke-embed-injected-styles')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'poke-embed-injected-styles';
        styleEl.textContent = `
            .top-video-info {
                width: 100% !important;
                max-width: 100% !important;
                box-sizing: border-box !important;
            }
            .top-video-meta {
                flex: 1 1 auto !important;
                min-width: 0 !important;
                max-width: 100% !important;
                overflow: hidden !important;
            }
            .top-video-title {
                display: block !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                box-sizing: border-box !important;
            }
            body:not(.mode-mobile) .top-video-info {
                padding-right: 168px !important;
            }
            body.mode-mobile .top-video-info {
                padding-right: max(168px, calc(154px + env(safe-area-inset-right))) !important;
            }
            body.mode-mobile .video-wrapper {
                -webkit-touch-callout: none !important;
                -webkit-user-select: none !important;
                user-select: none !important;
                touch-action: none !important;
            }
            body.mode-mobile .custom-video-player {
                -webkit-touch-callout: none !important;
                -webkit-user-select: none !important;
                user-select: none !important;
                backface-visibility: hidden !important;
            }
            body.mode-mobile .ambient-layer,
            body.mode-mobile .ambient-layer * {
                pointer-events: none !important;
                user-select: none !important;
                -webkit-user-select: none !important;
                -webkit-touch-callout: none !important;
                filter: none !important;
                -webkit-filter: none !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
            }
            body.mode-mobile .settings-panel,
            body.mode-mobile .mobile-more-settings-panel,
            body.mode-mobile .quality-panel,
            body.mode-mobile .sleep-panel,
            body.mode-mobile .audio-effects-panel,
            body.mode-mobile .subtitles-panel,
            body.mode-mobile .substyle-panel,
            body.mode-mobile .mobile-desc-scroll {
                touch-action: pan-y !important;
            }
            body.mode-mobile .more-videos-drawer,
            body.mode-mobile .mobile-more-chips,
            body.mode-mobile .mobile-stats-pill {
                touch-action: pan-x !important;
            }
            body.mode-mobile .mobile-desc-body {
                -webkit-user-select: text !important;
                user-select: text !important;
            }
            body.mode-mobile.is-standalone-mobile .mobile-more-bar,
            body.mode-mobile.is-standalone-mobile .mobile-stats-pill,
            body.mode-mobile.is-standalone-mobile .mobile-more-pill,
            body.mode-mobile.is-standalone-mobile .mobile-more-sheet,
            body.mode-mobile.is-standalone-mobile .mobile-more-backdrop,
            body.mode-mobile.is-standalone-mobile .mobile-desc-overlay,
            body.mode-mobile.is-standalone-mobile .autoplay-btn,
            body.mode-mobile.is-standalone-mobile .mobile-prev-btn,
            body.mode-mobile.is-standalone-mobile .mobile-next-btn,
            body.mode-mobile.is-standalone-mobile .cc-btn {
                display: none !important;
                pointer-events: none !important;
            }
            body.mode-mobile.is-standalone-mobile .top-video-info {
                display: flex !important;
                pointer-events: none !important;
                cursor: default !important;
                padding: max(12px, env(safe-area-inset-top)) max(68px, calc(56px + env(safe-area-inset-right))) 20px max(16px, env(safe-area-inset-left)) !important;
                background: linear-gradient(to bottom, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.25) 65%, rgba(0, 0, 0, 0) 100%) !important;
            }
            body.mode-mobile.is-standalone-mobile .custom-controls.is-controls-hidden .top-video-info {
                opacity: 0 !important;
                visibility: hidden !important;
            }
            body.mode-mobile .custom-video-player.is-ambient-off {
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                height: 100% !important;
                max-width: 100% !important;
                max-height: 100% !important;
                min-height: 0 !important;
                object-fit: contain !important;
                background-color: #000 !important;
            }
            .progress-container {
                position: relative;
            }
            .progress-buffer {
                position: absolute;
                top: 0;
                left: 0;
                height: 100%;
                width: 0%;
                background: rgba(255, 255, 255, 0.35);
                border-radius: inherit;
                pointer-events: none;
                z-index: 0;
                transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .progress-fill {
                position: relative;
                z-index: 1;
                transition: width 0.08s linear;
            }
            .progress-thumb {
                z-index: 2;
                transition: left 0.08s linear, transform 0.15s ease;
            }
            .progress-container.is-scrubbing .progress-fill,
            .progress-container.is-scrubbing .progress-thumb {
                transition: none !important;
            }
            .mode-mobile .quality-panel .quality-header,
            .mode-mobile .sleep-panel .sleep-header,
            .mode-mobile .audio-effects-panel .audio-effects-header {
                padding: 6px 14px 4px 14px !important;
                margin-bottom: 0 !important;
            }
            .mode-mobile .quality-panel .quality-list,
            .mode-mobile .sleep-panel .sleep-list,
            .mode-mobile .audio-effects-panel .audio-effects-list {
                display: flex !important;
                flex-direction: column !important;
                gap: 2px !important;
                padding: 2px 8px 8px 8px !important;
            }
            .mode-mobile .quality-panel .quality-list-item,
            .mode-mobile .sleep-panel .sleep-list-item,
            .mode-mobile .audio-effects-panel .audio-effect-item {
                display: flex !important;
                align-items: center !important;
                justify-content: flex-start !important;
                gap: 10px !important;
                padding: 7px 10px !important;
                min-height: 38px !important;
                margin: 0 !important;
                border-radius: 8px !important;
            }
            .mode-mobile .quality-panel .quality-label-text {
                flex: 0 1 auto !important;
            }
            .mode-mobile .quality-panel .quality-badge {
                margin-left: 6px !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-more-bar {
                display: none !important;
            }
            .video-wrapper.is-fullscreen .mobile-more-bar {
                display: flex !important;
                flex-direction: row !important;
                align-items: center !important;
                justify-content: space-between !important;
                width: 100% !important;
                max-width: 100% !important;
                box-sizing: border-box !important;
                margin-top: 8px !important;
                padding: 0 !important;
                gap: 12px !important;
                pointer-events: none !important;
                transition: opacity 0.2s ease, transform 0.2s ease !important;
            }
            .mobile-stats-pill {
                display: inline-flex !important;
                align-items: center !important;
                gap: 14px !important;
                background: rgba(0, 0, 0, 0.48) !important;
                backdrop-filter: blur(8px) !important;
                -webkit-backdrop-filter: blur(8px) !important;
                border-radius: 999px !important;
                padding: 0 16px !important;
                height: 40px !important;
                box-sizing: border-box !important;
                color: #ffffff !important;
                font-family: 'PokeTube Flex', Arial, sans-serif !important;
                font-size: 13px !important;
                font-weight: 500 !important;
                line-height: 1 !important;
                pointer-events: auto !important;
                white-space: nowrap !important;
                flex: 0 1 auto !important;
                min-width: 0 !important;
                overflow-x: auto !important;
                scrollbar-width: none !important;
            }
            .mobile-stats-pill::-webkit-scrollbar {
                display: none !important;
            }
            .mobile-stats-pill-item {
                display: inline-flex !important;
                align-items: center !important;
                gap: 6px !important;
                color: #ffffff !important;
                flex-shrink: 0 !important;
            }
            .mobile-stats-pill-item svg {
                width: 18px !important;
                height: 18px !important;
                flex-shrink: 0 !important;
                display: block !important;
            }
            .mobile-stats-pill-divider {
                width: 1px !important;
                height: 14px !important;
                background: rgba(255, 255, 255, 0.2) !important;
                flex-shrink: 0 !important;
            }
            .video-wrapper.is-fullscreen .mobile-more-pill {
                flex-shrink: 0 !important;
                margin-left: auto !important;
                pointer-events: auto !important;
            }
            .custom-controls.is-controls-hidden .mobile-more-bar,
            .custom-controls.is-controls-hidden .mobile-stats-pill,
            .custom-controls.is-controls-hidden .mobile-more-pill,
            .custom-controls.is-mobile-more-open .mobile-more-bar,
            .custom-controls.is-mobile-desc-open .mobile-more-bar,
            .custom-controls.is-screen-locked .mobile-more-bar {
                opacity: 0 !important;
                pointer-events: none !important;
            }
            .mobile-end-overlay.is-visible {
                display: flex !important;
                opacity: 1 !important;
                visibility: visible !important;
                pointer-events: auto !important;
            }
        `;
        document.head.appendChild(styleEl);
    }

    if (!isSimplyEmbedMode) {
        injectCustomStyles();
    }

    function fallbackCopy(text, onDone) {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            if (onDone) onDone();
        } catch (e) {}
    }

    function copyText(text, onDone) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                if (onDone) onDone();
            }).catch(() => {
                fallbackCopy(text, onDone);
            });
        } else {
            fallbackCopy(text, onDone);
        }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatCompactCount(num) {
        if (num === null || num === undefined || num === '' || isNaN(Number(num))) return '—';
        const n = Number(num);
        if (n >= 1e9) return n >= 1e10 ? Math.floor(n / 1e9) + 'B' : (Math.floor(n / 1e8) / 10).toString().replace(/\.0$/, '') + 'B';
        if (n >= 1e6) return n >= 1e7 ? Math.floor(n / 1e6) + 'M' : (Math.floor(n / 1e5) / 10).toString().replace(/\.0$/, '') + 'M';
        if (n >= 1e3) return n >= 1e4 ? Math.floor(n / 1e3) + 'K' : (Math.floor(n / 1e2) / 10).toString().replace(/\.0$/, '') + 'K';
        return String(Math.floor(n));
    }

    function formatLowerCompactCount(num) {
        if (num === null || num === undefined || num === '' || isNaN(Number(num))) return '—';
        const n = Number(num);
        if (n >= 1e9) return n >= 1e10 ? Math.floor(n / 1e9) + 'B' : (Math.floor(n / 1e8) / 10).toString().replace(/\.0$/, '') + 'B';
        if (n >= 1e6) return n >= 1e7 ? Math.floor(n / 1e6) + 'M' : (Math.floor(n / 1e5) / 10).toString().replace(/\.0$/, '') + 'M';
        if (n >= 1e3) return n >= 1e4 ? Math.floor(n / 1e3) + 'k' : (Math.floor(n / 1e2) / 10).toString().replace(/\.0$/, '') + 'k';
        return String(Math.floor(n));
    }

    function formatDescLikesCount(num) {
        if (num === null || num === undefined || num === '' || isNaN(Number(num))) return '—';
        const n = Number(num);
        if (n < 100000) return Math.floor(n).toLocaleString('en-US');
        return formatLowerCompactCount(n);
    }

    function formatUploadDateParts(published, publishedText) {
        const num = Number(published);
        if (Number.isFinite(num) && num > 0) {
            const ms = num < 1e12 ? num * 1000 : num;
            const d = new Date(ms);
            if (!isNaN(d.getTime())) {
                const uploadYear = d.getFullYear();
                const currentYear = new Date().getFullYear();
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const dayMonth = `${d.getDate()} ${months[d.getMonth()]}`;
                if (uploadYear === currentYear) {
                    return { top: String(uploadYear), bottom: dayMonth, full: `${dayMonth} ${uploadYear}` };
                }
                return { top: dayMonth, bottom: String(uploadYear), full: `${dayMonth} ${uploadYear}` };
            }
        }
        return { top: publishedText || '—', bottom: 'Uploaded', full: publishedText || '—' };
    }

    function formatDescDateParts(published, publishedText) {
        const num = Number(published);
        if (Number.isFinite(num) && num > 0) {
            const ms = num < 1e12 ? num * 1000 : num;
            const diffSec = Math.floor((Date.now() - ms) / 1000);
            if (diffSec >= 0 && diffSec < 3600) {
                return { top: Math.max(1, Math.floor(diffSec / 60)) + 'm', bottom: 'Ago' };
            }
            if (diffSec >= 3600 && diffSec < 86400) {
                return { top: Math.floor(diffSec / 3600) + 'h', bottom: 'Ago' };
            }
            if (diffSec >= 86400 && diffSec < 86400 * 30) {
                return { top: Math.floor(diffSec / 86400) + 'd', bottom: 'Ago' };
            }
            return formatUploadDateParts(published, publishedText);
        }
        if (publishedText) {
            const m = String(publishedText).trim().match(/^(\d+)\s*(minute|min|hour|hr|day|week|wk|month|mo|year|yr)s?\s*ago$/i);
            if (m) {
                const u = m[2].toLowerCase();
                const shortUnit = u.startsWith('min') ? 'm' : (u.startsWith('h') ? 'h' : (u.startsWith('d') ? 'd' : (u.startsWith('w') ? 'w' : (u.startsWith('mo') ? 'mo' : 'y'))));
                return { top: m[1] + shortUnit, bottom: 'Ago' };
            }
        }
        return formatUploadDateParts(published, publishedText);
    }

    function formatPaddedDuration(s) {
        const num = Number(s);
        if (!Number.isFinite(num) || num <= 0) return '';
        const h = Math.floor(num / 3600);
        const m = Math.floor((num % 3600) / 60);
        const sec = Math.floor(num % 60);
        if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
        return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    }

    function parseDurationText(str) {
        if (!str) return 0;
        const cleaned = String(str).trim();
        if (!/^\d+(?::\d+)+$/.test(cleaned)) return 0;
        const parts = cleaned.split(':').map(Number);
        if (parts.some(isNaN)) return 0;
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return 0;
    }

    function getRecShortViews(rec, lowercaseK = false) {
        if (!rec) return '';
        const fmt = lowercaseK ? formatLowerCompactCount : formatCompactCount;
        if (rec.viewCount !== undefined && rec.viewCount !== null && !isNaN(Number(rec.viewCount))) {
            return fmt(Number(rec.viewCount));
        }
        if (rec.shortViewCount) {
            return lowercaseK ? String(rec.shortViewCount).replace(/K$/, 'k') : rec.shortViewCount;
        }
        if (rec.viewCountText) {
            const cleaned = String(rec.viewCountText).replace(/\s*views?$/i, '').trim();
            if (/^[\d,.\s]+$/.test(cleaned)) {
                const parsed = parseInt(cleaned.replace(/[^\d]/g, ''), 10);
                if (!isNaN(parsed)) return fmt(parsed);
            }
            return lowercaseK ? cleaned.replace(/K$/, 'k') : cleaned;
        }
        return '';
    }

    function generateFormattedSCPN() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
        const groups = [];
        for (let g = 0; g < 5; g++) {
            let chunk = '';
            for (let i = 0; i < 4; i++) {
                chunk += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            groups.push(chunk);
        }
        return groups.join(' ');
    }

    function sanitizeCueFragment(frag) {
        const out = document.createDocumentFragment();
        const allowed = new Set(['B', 'I', 'U', 'EM', 'STRONG', 'BR']);
        function walk(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                return document.createTextNode(node.textContent || '');
            }
            if (node.nodeType !== Node.ELEMENT_NODE) {
                return document.createTextNode('');
            }
            const tag = node.tagName.toUpperCase();
            if (tag === 'BR') return document.createElement('br');
            if (allowed.has(tag)) {
                const el = document.createElement(tag.toLowerCase());
                Array.from(node.childNodes).forEach(child => el.appendChild(walk(child)));
                return el;
            }
            const inner = document.createDocumentFragment();
            Array.from(node.childNodes).forEach(child => inner.appendChild(walk(child)));
            return inner;
        }
        Array.from(frag.childNodes).forEach(child => out.appendChild(walk(child)));
        return out;
    }

    function sanitizeDescriptionHtml(htmlStr, fallbackText) {
        if (!htmlStr && !fallbackText) return { html: '', prewrap: true };
        if (!htmlStr) {
            return { html: escapeHtml(fallbackText), prewrap: true };
        }
        try {
            const doc = new DOMParser().parseFromString(String(htmlStr), 'text/html');
            const allowedTags = new Set(['A', 'BR', 'P', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'DIV', 'UL', 'OL', 'LI']);

            function cleanNode(node) {
                if (node.nodeType === Node.TEXT_NODE) {
                    return document.createTextNode(node.textContent || '');
                }
                if (node.nodeType !== Node.ELEMENT_NODE) {
                    return document.createTextNode('');
                }
                const tag = node.tagName.toUpperCase();
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
                    return document.createTextNode('');
                }
                if (!allowedTags.has(tag)) {
                    const frag = document.createDocumentFragment();
                    Array.from(node.childNodes).forEach(child => frag.appendChild(cleanNode(child)));
                    return frag;
                }
                const el = document.createElement(tag.toLowerCase());
                if (tag === 'A') {
                    const href = (node.getAttribute('href') || '').trim();
                    const onclickAttr = node.getAttribute('onclick') || node.getAttribute('data-onclick') || '';
                    const text = (node.textContent || '').trim();

                    let tsSeconds = null;
                    const jumpMatch = onclickAttr.match(/jump_to_time\((\d+)\)/i);
                    const tParamMatch = href.match(/[?&#]t=(\d+)/i);
                    const timeTextMatch = text.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);

                    if (jumpMatch) {
                        tsSeconds = parseInt(jumpMatch[1], 10);
                    } else if (tParamMatch && (href.includes(videoId) || href.startsWith('#') || href.startsWith('/watch'))) {
                        tsSeconds = parseInt(tParamMatch[1], 10);
                    } else if (timeTextMatch && (href === '#' || href.startsWith('javascript:') || href.includes(videoId))) {
                        const h = timeTextMatch[1] ? parseInt(timeTextMatch[1], 10) : 0;
                        const m = parseInt(timeTextMatch[2], 10);
                        const s = parseInt(timeTextMatch[3], 10);
                        tsSeconds = h * 3600 + m * 60 + s;
                    }

                    if (tsSeconds !== null && Number.isFinite(tsSeconds)) {
                        el.setAttribute('href', '#');
                        el.setAttribute('data-seek-time', String(tsSeconds));
                        el.className = 'desc-link desc-timestamp-link';
                    } else if (/^https?:\/\//i.test(href)) {
                        el.setAttribute('href', href);
                        el.setAttribute('target', '_blank');
                        el.setAttribute('rel', 'noopener noreferrer');
                        el.className = 'desc-link';
                    } else if (href.startsWith('/')) {
                        el.setAttribute('href', href);
                        el.setAttribute('target', '_top');
                        el.className = 'desc-link';
                    } else {
                        const span = document.createElement('span');
                        Array.from(node.childNodes).forEach(child => span.appendChild(cleanNode(child)));
                        return span;
                    }
                }
                Array.from(node.childNodes).forEach(child => el.appendChild(cleanNode(child)));
                return el;
            }

            const out = document.createElement('div');
            Array.from(doc.body.childNodes).forEach(child => out.appendChild(cleanNode(child)));
            const resultHtml = out.innerHTML;
            const hasBlockBreaks = /<(?:br|p|div)\b/i.test(resultHtml);
            return { html: resultHtml, prewrap: !hasBlockBreaks };
        } catch (e) {
            return { html: escapeHtml(fallbackText || ''), prewrap: true };
        }
    }

    function createUrlBuilder(cfg) {
        const enc = String(cfg.encodedVidUrl || '');
        const vidBase = enc.split('-').filter(Boolean).map(c => String.fromCharCode(parseInt(c, 16))).join('');
        const pArr = Array.isArray(cfg.obfPath) ? cfg.obfPath : [];
        let vPathTemplate = '';
        for (let i = 0; i < pArr.length; i++) {
            vPathTemplate += String.fromCharCode(pArr[i] ^ 0x5A);
        }
        const decipher = function(s) {
            let a = String(s || '').split('');
            a = a.reverse();
            a.splice(1, 1);
            const t = a[0];
            if (a.length > 3) {
                a[0] = a[3];
                a[3] = t;
            }
            return a.join('');
        };
        const sig = decipher(cfg.rToken);
        const checkToken = typeof cfg.checkToken === 'string' ? cfg.checkToken : '';
        const checkParam = checkToken ? '&check=' + encodeURIComponent(checkToken) : '';
        return function getVideoUrl(itag, retryNonce) {
            const vp = vPathTemplate.replace('&itag=18', '&itag=' + (itag || 18));
            const baseUrl = vidBase + vp + checkParam + '&sig=' + sig;
            return retryNonce ? baseUrl + '&retry=' + encodeURIComponent(retryNonce) : baseUrl;
        };
    }

    function extractCodecName(typeStr) {
        const m = String(typeStr || '').match(/codecs="([^"]+)"/i);
        return m ? m[1] : (typeStr || 'unknown');
    }

    function getQualityBadge(qNum) {
        if (qNum >= 4320) return '8K';
        if (qNum >= 2160) return '4K';
        if (qNum >= 1440) return '2K';
        if (qNum >= 720) return 'HD';
        return '';
    }

    function buildQualityList(rawFormats, mobilePref) {
        const probe = document.createElement('video');
        const list = Array.isArray(rawFormats) ? rawFormats : [];
        const groups = new Map();
        let muxed18 = null;

        for (let i = 0; i < list.length; i++) {
            const f = list[i];
            if (!f || !f.itag) continue;
            const typeStr = String(f.type || '');
            const qNum = Number(f.qualityNum) || 0;
            const isMuxed18 = Number(f.itag) === 18 || (Boolean(f.muxed) && qNum === 360);
            const isMuxedStream = isMuxed18 || Boolean(f.muxed) || (Number(f.itag) === 22 && (!typeStr || typeStr.indexOf(',') !== -1));

            let support = '';
            if (typeStr) {
                try {
                    support = probe.canPlayType(typeStr);
                } catch (e) {
                    support = '';
                }
            }
            if (!support && isMuxed18) {
                support = 'probably';
            }
            if (!support) continue;
            if (!qNum) continue;

            const tLower = typeStr.toLowerCase();
            const encLower = String(f.encoding || '').toLowerCase();
            const labelStr = String(f.label || (qNum + 'p')).trim();
            const isHdr = /hdr|pq|hlg/i.test(labelStr) || /vp09\.02|vp9\.2|bt2020|smpte2084|arib-std-b67|m\.10/i.test(tLower);
            const fpsNum = Number(f.fps) || 30;
            const isH264 = /avc1|h264/i.test(tLower) || /h264|avc/i.test(encLower);
            const isVp9 = /vp9|vp09/i.test(tLower) || /vp9/i.test(encLower);
            const isAv1 = /av01|av1/i.test(tLower) || /av01|av1/i.test(encLower);

            let score = support === 'probably' ? 1000 : 850;
            score += isHdr ? -400 : 300;

            if (isMuxedStream) {
                score += 600;
            } else if (isH264) {
                score += mobilePref ? 520 : 480;
            } else if (isVp9) {
                score += mobilePref ? 160 : 190;
            } else if (isAv1) {
                score += 10;
            } else {
                score += 5;
            }

            if (fpsNum >= 48) {
                score += mobilePref ? 35 : 55;
            }

            const candidate = {
                itag: Number(f.itag) || f.itag,
                label: labelStr,
                qualityNum: qNum,
                width: Number(f.width) || 0,
                height: Number(f.height) || 0,
                fps: fpsNum,
                type: typeStr,
                bitrate: Number(f.bitrate) || 0,
                muxed: isMuxedStream,
                isHdr: isHdr,
                score: score
            };

            if (isMuxed18) {
                muxed18 = candidate;
            }

            if (!groups.has(qNum)) {
                groups.set(qNum, []);
            }
            groups.get(qNum).push(candidate);
        }

        const defaultMuxed18 = muxed18 || {
            itag: 18,
            label: '360p',
            qualityNum: 360,
            width: 640,
            height: 360,
            fps: 30,
            type: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
            bitrate: 0,
            muxed: true,
            isHdr: false,
            score: 1900
        };

        const qualities = [];
        const seenLabels = new Set();

        groups.forEach((candidates, qNum) => {
            candidates.sort((a, b) => (b.score - a.score) || (b.bitrate - a.bitrate));
            const primary = candidates[0];

            let finalCandidates;
            if (primary.muxed) {
                finalCandidates = [primary];
            } else {
                const matched = candidates.filter(c => !c.muxed && c.isHdr === primary.isHdr && (c.fps >= 48) === (primary.fps >= 48));
                finalCandidates = matched.length > 0 ? matched : candidates.filter(c => !c.muxed);
                if (finalCandidates.length === 0) finalCandidates = [primary];
            }

            const cleanLabel = primary.label.replace(/\s+HDR$/i, '').trim() || (qNum + 'p');
            const lowerLabel = cleanLabel.toLowerCase();
            if (seenLabels.has(lowerLabel)) return;
            seenLabels.add(lowerLabel);

            qualities.push({
                label: cleanLabel,
                qualityNum: qNum,
                muxed: Boolean(finalCandidates[0].muxed),
                candidates: finalCandidates,
                candidateIdx: 0
            });
        });

        let fallback360 = qualities.find(q => q.muxed && q.qualityNum === 360) || qualities.find(q => q.muxed);
        if (!fallback360) {
            fallback360 = {
                label: '360p',
                qualityNum: 360,
                muxed: true,
                candidates: [defaultMuxed18],
                candidateIdx: 0
            };
            const existing360Idx = qualities.findIndex(q => q.qualityNum === 360);
            if (existing360Idx !== -1) {
                qualities[existing360Idx] = fallback360;
            } else {
                qualities.push(fallback360);
            }
        }

        qualities.sort((a, b) => b.qualityNum - a.qualityNum);

        return { qualities, fallback360 };
    }

    function pickDefaultQuality(qualities, forcedQuality, fallback360, mobilePref) {
        if (forcedQuality) {
            const fq = String(forcedQuality).trim().toLowerCase();
            const exact = qualities.find(q => q.label.toLowerCase() === fq);
            if (exact) return exact;
            const m = fq.match(/(\d+)/);
            if (m) {
                const fqNum = parseInt(m[1], 10);
                const byNum = qualities.find(q => q.qualityNum === fqNum);
                if (byNum) return byNum;
            }
        }

        if (mobilePref) {
            const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (conn) {
                if (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') {
                    const q360 = qualities.find(q => q.qualityNum <= 360);
                    if (q360) return q360;
                } else if (conn.effectiveType === '3g') {
                    const q480 = qualities.find(q => q.qualityNum === 480) || qualities.find(q => q.qualityNum <= 480);
                    if (q480) return q480;
                }
            }
            const q720 = qualities.find(q => q.qualityNum === 720);
            if (q720) return q720;
            const q480 = qualities.find(q => q.qualityNum === 480);
            if (q480) return q480;
        }

        const q720 = qualities.find(q => q.qualityNum === 720);
        if (q720) return q720;
        const lowerOrEqual = qualities.find(q => q.qualityNum <= 720);
        if (lowerOrEqual) return lowerOrEqual;
        return qualities[qualities.length - 1] || fallback360;
    }

    function readRawVideoFrameCounters(vNode) {
        let dropped = 0;
        let total = 0;
        if (!vNode) return { total: 0, dropped: 0 };
        if (typeof vNode.getVideoPlaybackQuality === 'function') {
            try {
                const q = vNode.getVideoPlaybackQuality();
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
            const pres = Number(vNode.mozPresentedFrames) || total;
            dropped = Math.max(0, total - pres);
        }
        return { total: total, dropped: dropped };
    }

    if (config.mode === 'showhow') {
        const tabs = document.querySelectorAll('.tab-btn');
        const textarea = document.querySelector('.embed-textarea');
        const previewBox = document.getElementById('iframe-container');
        const copyBtn = document.querySelector('.showhow-copy-btn');

        if (copyBtn && textarea) {
            copyBtn.addEventListener('click', () => {
                copyText(textarea.value, () => {
                    copyBtn.innerText = 'Copied';
                    setTimeout(() => { copyBtn.innerText = 'Copy'; }, 2000);
                });
            });
        }

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const isAudio = tab.dataset.tab === 'audio';
                previewBox.style.aspectRatio = isAudio ? 'auto' : '16 / 9';
                previewBox.style.height = isAudio ? '60px' : 'auto';

                while (previewBox.firstChild) {
                    previewBox.removeChild(previewBox.firstChild);
                }

                const iframe = document.createElement('iframe');
                iframe.src = isAudio ? '/embed/' + encodedVideoId + '?type=audio' : '/embed/' + encodedVideoId;
                if (!isAudio) iframe.setAttribute('allowfullscreen', '');
                previewBox.appendChild(iframe);

                if (isAudio) {
                    textarea.value = `<iframe src="https://${actualHost}/embed/${encodedVideoId}?type=audio" width="100%" height="60" frameborder="0" style="border-radius: 16px;" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
                } else {
                    textarea.value = `<iframe src="https://${actualHost}/embed/${encodedVideoId}" width="560" height="315" frameborder="0" style="border-radius: 16px;" forcequality="" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
                }
            });
        });
        return;
    }

    if (!isMobileMode && !isSimplyEmbedMode && (window._failsBotCheck || (window.self === window.top))) return;
    if (window.__POKE_EMBED_ACTIVE_INSTANCE__) return;
    window.__POKE_EMBED_ACTIVE_INSTANCE__ = true;

    const getVideoUrl = createUrlBuilder(config);

    if (isSimplyEmbedMode) {
        injectSimplyStyles();
        const wrapper = document.querySelector('.video-wrapper') || document.querySelector('.audio-wrapper') || document.body;
        if (!wrapper) return;
        const posterEl = wrapper.querySelector('.player-image');
        const posterSrc = posterEl ? (posterEl.currentSrc || posterEl.src || '') : '';
        const titleText = escapeHtml(invMeta.title || videoId);
        const posterAttr = posterSrc ? ` poster="${escapeHtml(posterSrc)}"` : '';
        const simplyCaptions = Array.isArray(invMeta.captions) ? invMeta.captions : [];
        const tracksHtml = simplyCaptions
            .map(c => `<track kind="subtitles" src="${escapeHtml(c.src)}" label="${escapeHtml(c.label)}"${c.lang ? ` srclang="${escapeHtml(c.lang)}"` : ''}>`)
            .join('');

        wrapper.innerHTML = SIMPLY_EMBED_HTML
            .replace(/\{\{TITLE\}\}/g, titleText)
            .replace(/\{\{POSTER_ATTR\}\}/g, posterAttr)
            .replace(/\{\{TRACKS\}\}/g, tracksHtml);

        const rootEl = wrapper.querySelector('.simply-embed-root') || wrapper;
        const titleEl = wrapper.querySelector('.simply-embed-title');
        const videoEl = wrapper.querySelector('.simply-embed-video');
        const settingsBtn = wrapper.querySelector('.simply-embed-settings-btn');
        const menuEl = wrapper.querySelector('.simply-embed-menu');
        const qualitySelect = wrapper.querySelector('.simply-embed-quality');
        const loopBtn = wrapper.querySelector('.simply-embed-loop');
        const captionsSelect = wrapper.querySelector('.simply-embed-captions');
        const errorEl = wrapper.querySelector('.simply-embed-error');
        const retryBtn = wrapper.querySelector('.simply-embed-retry');

        if (!videoEl) return;
        if (titleEl && !invMeta.title) titleEl.style.display = 'none';

        const audioEl = document.createElement('audio');
        audioEl.preload = 'auto';
        audioEl.playsInline = true;
        audioEl.style.display = 'none';
        compat.lockPitch(audioEl);
        compat.lockPitch(videoEl);
        rootEl.appendChild(audioEl);

        const { qualities: allQualities, fallback360 } = buildQualityList(invMeta.formats, Boolean(config.isMobile));
        const simplyQualities = allQualities.filter(q => q.qualityNum <= 720);
        if (!simplyQualities.some(q => q.muxed)) {
            simplyQualities.push(fallback360);
        }
        if ((!Array.isArray(invMeta.formats) || invMeta.formats.length === 0) && !simplyQualities.some(q => q.qualityNum === 720)) {
            const probe = document.createElement('video');
            if (probe.canPlayType('video/mp4; codecs="avc1.4d401f"')) {
                simplyQualities.unshift({
                    label: '720p',
                    qualityNum: 720,
                    muxed: false,
                    candidates: [{
                        itag: 136,
                        label: '720p',
                        qualityNum: 720,
                        width: 1280,
                        height: 720,
                        fps: 30,
                        type: 'video/mp4; codecs="avc1.4d401f"',
                        bitrate: 0,
                        muxed: false,
                        isHdr: false,
                        score: 1800
                    }],
                    candidateIdx: 0
                });
            }
        }
        simplyQualities.sort((a, b) => b.qualityNum - a.qualityNum);

        let forcedSimplyQ = urlParams.get('forcequality') || config.forcequality || '';
        try {
            if (window.frameElement && window.frameElement.hasAttribute('forcequality')) {
                forcedSimplyQ = window.frameElement.getAttribute('forcequality') || forcedSimplyQ;
            }
        } catch (e) {}

        let activeQ = pickDefaultQuality(simplyQualities, forcedSimplyQ, fallback360, Boolean(config.isMobile));
        let isDual = !activeQ.muxed;
        let isLoopEnabled = false;
        let activeCapIdx = -1;
        let internalCapChange = false;
        let wantPlay = false;
        let targetRate = 1;
        let savedTime = 0;
        let pendingSeekTime = 0;
        let videoBuffering = false;
        let audioBuffering = false;
        let isSeeking = false;
        let isRetrying = false;
        let retryCount = 0;
        let retryTimer = 0;
        let internalPauseUntil = 0;
        let internalRateUntil = 0;
        let settingsFadeTimer = 0;
        let menuOpen = false;

        function getSimplyCandidate() {
            return activeQ.candidates[activeQ.candidateIdx] || activeQ.candidates[0];
        }

        function pauseVideoInternally() {
            internalPauseUntil = compat.now() + 260;
            if (!videoEl.paused) {
                try { videoEl.pause(); } catch (_) {}
            }
        }

        function setVideoRateInternally(rate) {
            internalRateUntil = compat.now() + 220;
            try { videoEl.playbackRate = rate; } catch (_) {}
            try { videoEl.defaultPlaybackRate = rate; } catch (_) {}
        }

        function populateQualitySelect() {
            if (!qualitySelect) return;
            qualitySelect.innerHTML = '';
            simplyQualities.forEach((q, idx) => {
                const opt = document.createElement('option');
                opt.value = String(idx);
                const badge = getQualityBadge(q.qualityNum);
                opt.textContent = badge ? `${q.label} ${badge}` : q.label;
                if (q === activeQ) opt.selected = true;
                qualitySelect.appendChild(opt);
            });
        }

        function populateCaptionsSelect() {
            if (!captionsSelect) return;
            captionsSelect.innerHTML = '';
            const offOpt = document.createElement('option');
            offOpt.value = '-1';
            offOpt.textContent = simplyCaptions.length > 0 ? 'Off' : 'None';
            captionsSelect.appendChild(offOpt);
            simplyCaptions.forEach((cap, idx) => {
                const opt = document.createElement('option');
                opt.value = String(idx);
                opt.textContent = cap.label || cap.lang || ('Track ' + (idx + 1));
                captionsSelect.appendChild(opt);
            });
            captionsSelect.disabled = simplyCaptions.length === 0;
            captionsSelect.value = String(activeCapIdx);
        }

        function applyCaptionTrack(idx) {
            activeCapIdx = idx;
            internalCapChange = true;
            if (videoEl.textTracks) {
                for (let i = 0; i < videoEl.textTracks.length; i++) {
                    videoEl.textTracks[i].mode = i === idx ? 'showing' : 'disabled';
                }
            }
            if (captionsSelect) {
                captionsSelect.value = String(idx);
            }
            setTimeout(() => { internalCapChange = false; }, 0);
        }

        function syncLoopState() {
            videoEl.loop = !isDual && isLoopEnabled;
            if (loopBtn) {
                loopBtn.textContent = isLoopEnabled ? 'On' : 'Off';
                loopBtn.setAttribute('aria-pressed', isLoopEnabled ? 'true' : 'false');
            }
        }

        function setMenuOpen(open) {
            menuOpen = Boolean(open);
            if (menuEl) {
                menuEl.classList.toggle('is-open', menuOpen);
                menuEl.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
            }
            if (settingsBtn) {
                settingsBtn.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
            }
            revealSettingsButton();
        }

        function revealSettingsButton() {
            if (!settingsBtn) return;
            settingsBtn.classList.remove('is-faded');
            clearTimeout(settingsFadeTimer);
            if (!videoEl.paused && !videoEl.ended && !menuOpen) {
                settingsFadeTimer = setTimeout(() => {
                    if (!videoEl.paused && !videoEl.ended && !menuOpen) {
                        settingsBtn.classList.add('is-faded');
                    }
                }, 2800);
            }
        }

        function syncTitleVisibility() {
            if (titleEl && invMeta.title) {
                titleEl.style.display = (videoEl.paused || videoEl.ended || menuOpen) ? 'block' : 'none';
            }
            revealSettingsButton();
        }

        function syncAudioVolumeAndRate() {
            if (!isDual) return;
            try {
                audioEl.volume = videoEl.volume;
                audioEl.muted = videoEl.muted;
                audioEl.playbackRate = targetRate;
                audioEl.defaultPlaybackRate = targetRate;
            } catch (_) {}
        }

        function resumeDualIfReady() {
            if (!isDual || !wantPlay || isSeeking || isRetrying) return;
            if (videoBuffering || audioBuffering) return;
            if (videoEl.readyState < 2 || audioEl.readyState < 2 || videoEl.seeking || audioEl.seeking) return;

            syncAudioVolumeAndRate();
            setVideoRateInternally(targetRate);
            const vCur = videoEl.currentTime || 0;
            const aCur = audioEl.currentTime || 0;
            if (Math.abs(aCur - vCur) > 0.08) {
                try { audioEl.currentTime = vCur; } catch (_) {}
            }

            const pV = videoEl.paused ? videoEl.play() : Promise.resolve();
            const pA = audioEl.paused ? audioEl.play() : Promise.resolve();
            if (pV && typeof pV.catch === 'function') {
                pV.catch(() => {});
            }
            if (pA && typeof pA.catch === 'function') {
                pA.catch((err) => {
                    if (err && err.name === 'NotAllowedError') {
                        wantPlay = false;
                        pauseVideoInternally();
                        syncTitleVisibility();
                    }
                });
            }
        }

        function loadSimplyQuality(qObj, startTime, shouldPlay, nonce, forceAudioReload) {
            clearTimeout(retryTimer);
            isRetrying = false;
            if (errorEl) errorEl.style.display = 'none';

            const wasDual = isDual;
            activeQ = qObj;
            const cand = getSimplyCandidate();
            isDual = !cand.muxed;

            pauseVideoInternally();
            if (!audioEl.paused) {
                try { audioEl.pause(); } catch (_) {}
            }

            const clampedTime = Math.max(0, Number(startTime) || 0);
            savedTime = clampedTime;
            pendingSeekTime = clampedTime;
            wantPlay = Boolean(shouldPlay);
            videoBuffering = false;
            audioBuffering = false;
            isSeeking = false;

            populateQualitySelect();
            syncLoopState();

            videoEl.src = getVideoUrl(cand.itag, nonce || '');
            videoEl.load();
            setVideoRateInternally(targetRate);

            if (isDual) {
                const canReuseAudio = wasDual && !forceAudioReload && !nonce && Boolean(audioEl.getAttribute('src')) && audioEl.readyState >= 1;
                if (canReuseAudio) {
                    if (Math.abs((audioEl.currentTime || 0) - clampedTime) > 0.06) {
                        try { audioEl.currentTime = clampedTime; } catch (_) {}
                    }
                } else {
                    audioEl.src = getVideoUrl(140, nonce || '');
                    audioEl.load();
                }
                syncAudioVolumeAndRate();
            } else {
                audioEl.removeAttribute('src');
                try { audioEl.load(); } catch (_) {}
            }

            if (wantPlay) {
                if (!isDual) {
                    const p = videoEl.play();
                    if (p && typeof p.catch === 'function') {
                        p.catch((err) => {
                            if (err && err.name === 'NotAllowedError') {
                                wantPlay = false;
                                syncTitleVisibility();
                            }
                        });
                    }
                } else {
                    resumeDualIfReady();
                }
            }
            syncTitleVisibility();
        }

        function handleSimplyError(source, errCode) {
            if (errCode === 1 || isRetrying) return;
            const resumeAt = savedTime || videoEl.currentTime || 0;
            const shouldResume = wantPlay || !videoEl.paused;

            if (isDual) {
                if (source === 'video' && activeQ.candidateIdx + 1 < activeQ.candidates.length) {
                    isRetrying = true;
                    activeQ.candidateIdx++;
                    retryTimer = setTimeout(() => {
                        loadSimplyQuality(activeQ, resumeAt, shouldResume, compat.now() + '-c' + activeQ.candidateIdx, false);
                    }, 250);
                    return;
                }
                if (retryCount < 2 && errCode !== 3 && errCode !== 4) {
                    isRetrying = true;
                    retryCount++;
                    retryTimer = setTimeout(() => {
                        loadSimplyQuality(activeQ, resumeAt, shouldResume, compat.now() + '-' + retryCount, source === 'audio');
                    }, 500 * retryCount);
                    return;
                }
                const curIdx = simplyQualities.indexOf(activeQ);
                const nextQ = (source === 'audio' || curIdx === -1 || curIdx + 1 >= simplyQualities.length)
                    ? fallback360
                    : simplyQualities[curIdx + 1];
                if (nextQ && nextQ !== activeQ) {
                    retryCount = 0;
                    nextQ.candidateIdx = 0;
                    loadSimplyQuality(nextQ, resumeAt, shouldResume, compat.now() + '-fb', true);
                    return;
                }
            }

            if (retryCount < 3) {
                isRetrying = true;
                retryCount++;
                retryTimer = setTimeout(() => {
                    loadSimplyQuality(activeQ, resumeAt, shouldResume, compat.now() + '-' + retryCount, true);
                }, 600 * retryCount);
            } else if (errorEl) {
                wantPlay = false;
                pauseVideoInternally();
                if (!audioEl.paused) try { audioEl.pause(); } catch (_) {}
                errorEl.style.display = 'flex';
            }
        }

        videoEl.addEventListener('loadedmetadata', () => {
            if (pendingSeekTime > 0.15) {
                const seekTo = pendingSeekTime;
                pendingSeekTime = 0;
                try { videoEl.currentTime = seekTo; } catch (_) {}
            }
            applyCaptionTrack(activeCapIdx);
            setVideoRateInternally(targetRate);
            if (isDual && wantPlay) {
                resumeDualIfReady();
            }
        });

        audioEl.addEventListener('loadedmetadata', () => {
            if (!isDual) return;
            syncAudioVolumeAndRate();
            const target = pendingSeekTime > 0.15 ? pendingSeekTime : (videoEl.currentTime || savedTime || 0);
            if (target > 0.15 && Math.abs((audioEl.currentTime || 0) - target) > 0.08) {
                try { audioEl.currentTime = target; } catch (_) {}
            }
            if (wantPlay) {
                resumeDualIfReady();
            }
        });

        videoEl.addEventListener('play', () => {
            wantPlay = true;
            syncTitleVisibility();
            if (!isDual) return;
            syncAudioVolumeAndRate();
            const vCur = videoEl.currentTime || 0;
            if (audioEl.readyState >= 1 && Math.abs((audioEl.currentTime || 0) - vCur) > 0.08) {
                try { audioEl.currentTime = vCur; } catch (_) {}
            }
            const pA = audioEl.play();
            if (pA && typeof pA.catch === 'function') {
                pA.catch((err) => {
                    if (err && err.name === 'NotAllowedError') {
                        wantPlay = false;
                        pauseVideoInternally();
                        syncTitleVisibility();
                    }
                });
            }
            if (audioEl.readyState < 2 || audioEl.seeking) {
                audioBuffering = true;
                pauseVideoInternally();
                if (!audioEl.paused) try { audioEl.pause(); } catch (_) {}
            }
        });

        videoEl.addEventListener('pause', () => {
            syncTitleVisibility();
            if (compat.now() < internalPauseUntil) return;
            if (!videoEl.ended) {
                wantPlay = false;
                videoBuffering = false;
                audioBuffering = false;
                if (isDual && !audioEl.paused) {
                    try { audioEl.pause(); } catch (_) {}
                }
            }
        });

        videoEl.addEventListener('seeking', () => {
            isSeeking = true;
            if (!isDual) return;
            if (!audioEl.paused) {
                try { audioEl.pause(); } catch (_) {}
            }
            if (audioEl.readyState >= 1) {
                try { audioEl.currentTime = videoEl.currentTime; } catch (_) {}
            }
        });

        videoEl.addEventListener('seeked', () => {
            isSeeking = false;
            if (videoEl.currentTime >= 0) savedTime = videoEl.currentTime;
            if (!isDual) return;
            if (audioEl.readyState >= 1 && Math.abs((audioEl.currentTime || 0) - videoEl.currentTime) > 0.05) {
                try { audioEl.currentTime = videoEl.currentTime; } catch (_) {}
            }
            if (wantPlay) {
                resumeDualIfReady();
            }
        });

        videoEl.addEventListener('waiting', () => {
            if (!isDual || !wantPlay) return;
            videoBuffering = true;
            if (!audioEl.paused) {
                try { audioEl.pause(); } catch (_) {}
            }
        });

        ['canplay', 'playing'].forEach(evName => {
            videoEl.addEventListener(evName, () => {
                videoBuffering = false;
                retryCount = 0;
                if (isDual && wantPlay) {
                    resumeDualIfReady();
                }
            });
            audioEl.addEventListener(evName, () => {
                if (!isDual) return;
                audioBuffering = false;
                retryCount = 0;
                if (wantPlay) {
                    resumeDualIfReady();
                }
            });
        });

        audioEl.addEventListener('waiting', () => {
            if (!isDual || !wantPlay || isSeeking || audioEl.ended) return;
            audioBuffering = true;
            pauseVideoInternally();
        });

        audioEl.addEventListener('seeked', () => {
            if (!isDual) return;
            if (wantPlay) {
                resumeDualIfReady();
            }
        });

        videoEl.addEventListener('ratechange', () => {
            if (compat.now() < internalRateUntil) return;
            targetRate = Math.max(0.25, Math.min(4, videoEl.playbackRate || 1));
            if (isDual) {
                try {
                    audioEl.playbackRate = targetRate;
                    audioEl.defaultPlaybackRate = targetRate;
                    videoEl.defaultPlaybackRate = targetRate;
                } catch (_) {}
            }
        });

        videoEl.addEventListener('volumechange', () => {
            if (isDual) {
                try {
                    audioEl.volume = videoEl.volume;
                    audioEl.muted = videoEl.muted;
                } catch (_) {}
            }
        });

        videoEl.addEventListener('timeupdate', () => {
            if (videoEl.currentTime > 0 && !isRetrying) {
                savedTime = videoEl.currentTime;
            }
        });

        function handleSimplyEnded(fromAudio) {
            if (isLoopEnabled) {
                if (isDual) {
                    wantPlay = true;
                    try { videoEl.currentTime = 0; } catch (_) {}
                    try { audioEl.currentTime = 0; } catch (_) {}
                    savedTime = 0;
                    resumeDualIfReady();
                } else {
                    try { videoEl.currentTime = 0; } catch (_) {}
                    videoEl.play().catch(() => {});
                }
                return;
            }
            if (isDual) {
                if (!fromAudio && !audioEl.ended && audioEl.duration && audioEl.currentTime < audioEl.duration - 0.2) {
                    return;
                }
                if (fromAudio && !videoEl.ended && videoEl.duration && videoEl.currentTime < videoEl.duration - 0.2) {
                    return;
                }
                wantPlay = false;
                if (!audioEl.paused) try { audioEl.pause(); } catch (_) {}
                pauseVideoInternally();
            } else {
                wantPlay = false;
            }
            syncTitleVisibility();
        }

        videoEl.addEventListener('ended', () => handleSimplyEnded(false));
        audioEl.addEventListener('ended', () => {
            if (isDual) handleSimplyEnded(true);
        });

        videoEl.addEventListener('error', () => {
            const code = videoEl.error ? videoEl.error.code : 0;
            handleSimplyError('video', code);
        });

        audioEl.addEventListener('error', () => {
            if (!isDual || !audioEl.getAttribute('src')) return;
            const code = audioEl.error ? audioEl.error.code : 0;
            handleSimplyError('audio', code);
        });

        if (videoEl.textTracks && typeof videoEl.textTracks.addEventListener === 'function') {
            videoEl.textTracks.addEventListener('change', () => {
                if (internalCapChange) return;
                let foundIdx = -1;
                for (let i = 0; i < videoEl.textTracks.length; i++) {
                    if (videoEl.textTracks[i].mode === 'showing') {
                        foundIdx = i;
                        break;
                    }
                }
                activeCapIdx = foundIdx;
                if (captionsSelect) captionsSelect.value = String(foundIdx);
            });
        }

        const simplySyncInterval = setInterval(() => {
            if (!isDual || !wantPlay || isSeeking || isRetrying || videoBuffering || audioBuffering) return;
            if (document.hidden) {
                if (!videoEl.paused) pauseVideoInternally();
                return;
            }
            if (audioEl.paused || videoEl.paused || videoEl.seeking || audioEl.seeking) return;
            if (Math.abs(videoEl.playbackRate - targetRate) > 0.005) {
                setVideoRateInternally(targetRate);
            }
            if (Math.abs(audioEl.playbackRate - targetRate) > 0.005) {
                syncAudioVolumeAndRate();
            }
            const diff = Math.abs((videoEl.currentTime || 0) - (audioEl.currentTime || 0));
            if (diff > 0.35 * Math.max(1, targetRate)) {
                try { videoEl.currentTime = audioEl.currentTime; } catch (_) {}
            }
        }, 200);

        document.addEventListener('visibilitychange', () => {
            if (!isDual || !wantPlay || isSeeking || isRetrying) return;
            if (document.hidden) {
                if (!videoEl.paused) pauseVideoInternally();
            } else if (!audioEl.paused) {
                try { videoEl.currentTime = audioEl.currentTime; } catch (_) {}
                setVideoRateInternally(targetRate);
                videoEl.play().catch(() => {});
            }
        });

        window.addEventListener('pagehide', () => {
            clearInterval(simplySyncInterval);
            clearTimeout(retryTimer);
            clearTimeout(settingsFadeTimer);
        });

        if (settingsBtn) {
            settingsBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                setMenuOpen(!menuOpen);
            });
        }

        if (menuEl) {
            menuEl.addEventListener('click', (evt) => evt.stopPropagation());
            menuEl.addEventListener('pointerdown', (evt) => evt.stopPropagation());
        }

        if (qualitySelect) {
            qualitySelect.addEventListener('change', (evt) => {
                evt.stopPropagation();
                const idx = parseInt(qualitySelect.value, 10);
                const chosen = simplyQualities[idx];
                if (chosen && chosen !== activeQ) {
                    retryCount = 0;
                    chosen.candidateIdx = 0;
                    const resumeAt = videoEl.currentTime || savedTime || 0;
                    const shouldResume = wantPlay || (!videoEl.paused && !videoEl.ended);
                    loadSimplyQuality(chosen, resumeAt, shouldResume, '', false);
                }
            });
        }

        if (loopBtn) {
            loopBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                isLoopEnabled = !isLoopEnabled;
                syncLoopState();
            });
        }

        if (captionsSelect) {
            captionsSelect.addEventListener('change', (evt) => {
                evt.stopPropagation();
                const idx = parseInt(captionsSelect.value, 10);
                applyCaptionTrack(Number.isFinite(idx) ? idx : -1);
            });
        }

        document.addEventListener('click', () => {
            if (menuOpen) setMenuOpen(false);
        });

        document.addEventListener('keydown', (evt) => {
            if (evt.key === 'Escape' && menuOpen) {
                setMenuOpen(false);
            }
        });

        ['mousemove', 'touchstart', 'pointerdown'].forEach(evName => {
            rootEl.addEventListener(evName, revealSettingsButton, { passive: true });
        });

        if (retryBtn) {
            retryBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                retryCount = 0;
                activeQ.candidateIdx = 0;
                loadSimplyQuality(activeQ, savedTime || 0, true, compat.now() + '-r', true);
            });
        }

        populateQualitySelect();
        populateCaptionsSelect();
        syncLoopState();
        applyCaptionTrack(-1);

        const wantsAutoplay = urlParams.get('autoplay') === '1' || urlParams.get('autoplay') === 'true';
        loadSimplyQuality(activeQ, 0, wantsAutoplay, '', true);
        return;
    }

    const playIcon = 'M8 5v14l11-7z';
    const pauseIcon = 'M6 19h4V5H6v14zm8-14v14h4V5h-4z';
    const volIcon = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z';
    const muteIcon = 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z';
    const settingsIcon = 'M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49-.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z';
    const settingsOutlineIcon = 'M19.43 12.98c.04-.32.07-.64.07-.98 0-.34-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.09-.16-.26-.25-.44-.25-.06 0-.12.01-.17.03l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.06-.02-.12-.03-.18-.03-.17 0-.34.09-.43.25l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98 0 .33.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.09.16.26.25.44.25.06 0 .12-.01.17-.03l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.06.02.12.03.18.03.17 0 .34-.09.43-.25l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zm-1.98-1.71c.04.31.05.52.05.73 0 .21-.02.43-.05.73l-.14 1.13.89.7 1.08.84-.7 1.21-1.27-.51-1.04-.42-.9.68c-.43.32-.84.56-1.25.73l-1.06.43-.16 1.13-.2 1.35h-1.4l-.19-1.35-.16-1.13-1.06-.43c-.43-.18-.83-.41-1.23-.71l-.91-.7-1.06.43-1.27.51-.7-1.21 1.08-.84.89-.7-.14-1.13c-.03-.31-.05-.54-.05-.74s.02-.43.05-.73l.14-1.13-.89-.7-1.08-.84.7-1.21 1.27.51 1.04.42.9-.68c.43-.32.84-.56 1.25-.73l1.06-.43.16-1.13.2-1.35h1.39l.19 1.35.16 1.13 1.06.43c.43.18.83.41 1.23.71l.91.7 1.06-.43 1.27-.51.7 1.21-1.07.85-.89.7.14 1.13zM12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z';
    const fullscreenIcon = 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z';
    const fullscreenExitIcon = 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z';
    const mobileFsEnterIcon = 'M5 5h6v2H8.41l2.79 2.79-1.41 1.41L7 8.41V11H5V5zm14 14h-6v-2h2.59l-2.79-2.79 1.41-1.41L17 15.59V13h2v6z';
    const mobileFsExitIcon = 'M11 11H5V9h2.59L4.8 6.21 6.21 4.8 9 7.59V5h2v6zm2 2h6v2h-2.59l2.79 2.79-1.41 1.41L15 16.41V19h-2v-6z';
    const speedIcon = 'M10 8v8l6-4-6-4zm2-6C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z';
    const loopIcon = 'M7 7h11v3l4-4-4-4v3H5v6h2V7zm10 10H6v-3l-4 4 4 4v-3h13v-6h-2v4z';
    const ambientIcon = 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-2.3l-.85-.6A4.997 4.997 0 0 1 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.63-.8 3.16-2.15 4.1z';
    const moreIcon = 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h7V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7H5V5z';
    const chevronIcon = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z';
    const chevronDownIcon = 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z';
    const backArrowIcon = 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z';
    const qualityIcon = 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z';
    const codeIcon = 'M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z';
    const statsIcon = 'M19 8h-1.81c-.45-.78-1.07-1.45-1.82-1.96l1.06-1.06-1.42-1.42-1.43 1.43C12.85 4.8 12.44 4.75 12 4.75s-.85.05-1.58.24L8.99 3.56 7.57 4.98 8.63 6.04C7.88 6.55 7.26 7.22 6.81 8H5v2h1.09c-.05.33-.09.66-.09 1v1H4v2h2v1c0 .34.04.67.09 1H5v2h1.81c1.04 1.79 2.97 3 5.19 3s4.15-1.21 5.19-3H19v-2h-1.09c.05-.33.09-.66.09-1v-1h2v-2h-2v-1c0-.34-.04-.67-.09-1H19V8zm-6 8h-2v-2h2v2zm0-4h-2V8h2v4z';
    const checkIcon = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';
    const ccIcon = 'M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z';
    const ccOutlineIcon = 'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H5V6h14v12zM7 15h3c.55 0 1-.45 1-1v-1H9.5v.5h-2v-3h2v.5H11v-1c0-.55-.45-1-1-1H7c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1zm7 0h3c.55 0 1-.45 1-1v-1h-1.5v.5h-2v-3h2v.5H18v-1c0-.55-.45-1-1-1h-3c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1z';
    const closeIcon = 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
    const verifiedIcon = 'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z';
    const replayIcon = 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z';
    const prevIcon = 'M6 6h2v12H6zm3.5 6l8.5 6V6z';
    const nextIcon = 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z';
    const fastForwardIcon = 'M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z';
    const thumbUpOutlineIcon = 'M9 21h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.58 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2zM9 9l4.34-4.34L12 10h9v2l-3 7H9V9zM1 9h4v12H1V9z';
    const thumbDownOutlineIcon = 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm0 12l-4.34 4.34L12 14H3v-2l3-7h9v10zm4-12h4v12h-4z';
    const eyeIcon = 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z';
    const calendarIcon = 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z';
    const audioEffectIcon = 'M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z';
    const sleepIcon = 'M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z';
    const unlockIcon = 'M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5-2.28 0-4.27 1.54-4.84 3.75-.14.54.18 1.08.72 1.22.53.14 1.08-.18 1.22-.72C9.44 3.93 10.63 3 12 3c1.65 0 3 1.35 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z';
    const mobileQualitySvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="8" x2="6" y2="8"/><circle cx="9" cy="8" r="2.75"/><line x1="12" y1="8" x2="21" y2="8"/><line x1="3" y1="16" x2="12" y2="16"/><circle cx="15" cy="16" r="2.75"/><line x1="18" y1="16" x2="21" y2="16"/></svg>';
    const mobileSpeedSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12A8.5 8.5 0 1 1 14.2 3.8"/><path d="M12 12l5.5-5.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>';
    const mobileLockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3"/><rect x="5" y="10" width="14" height="10" rx="2"/><circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none"/></svg>';

    if (config.mode === 'audio') {
        const playerLink = document.querySelector('.player-link');
        const wrapper = document.querySelector('.audio-wrapper');
        if (!playerLink || !wrapper) return;
        let hasAudioInitialized = false;

        playerLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (hasAudioInitialized || wrapper.dataset.pokeAudioInit === '1') return;
            hasAudioInitialized = true;
            wrapper.dataset.pokeAudioInit = '1';
            playerLink.style.display = 'none';

            wrapper.querySelectorAll('audio, video').forEach(el => {
                try {
                    el.pause();
                    el.removeAttribute('src');
                    el.load();
                    el.remove();
                } catch (err) {}
            });

            const controls = document.createElement('div');
            controls.style.display = 'flex';
            controls.style.alignItems = 'center';
            controls.style.width = '100%';
            controls.style.gap = '12px';

            controls.innerHTML = `
                <div class="toast-indicator audio-toast" style="left: 50%; transform: translateX(-50%); text-align: center;"></div>
                <button class="audio-play-btn play-pause-btn" type="button"><svg viewBox="0 0 24 24" fill="currentColor"><path class="play-path" d="${pauseIcon}"/></svg></button>
                <button class="audio-extra-btn mute-btn" type="button" title="Mute/Unmute"><svg viewBox="0 0 24 24" fill="currentColor"><path class="mute-path" d="${volIcon}"/></svg></button>
                <div class="audio-time time-display">0:00 / 0:00</div>
                <div class="progress-container" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" style="flex: 1; margin: 0 12px; touch-action: none;">
                    <div class="progress-buffer"></div>
                    <div class="progress-fill"></div>
                    <div class="progress-thumb"></div>
                </div>
                <button class="audio-extra-btn audio-loop-btn" type="button" title="Loop"><svg viewBox="0 0 24 24" fill="currentColor"><path d="${loopIcon}"/></svg></button>
                <button class="audio-extra-btn audio-speed-btn" type="button" title="Speed"><svg viewBox="0 0 24 24" fill="currentColor"><path d="${speedIcon}"/></svg></button>
                <a href="/" target="_blank" rel="noopener noreferrer"><img src="/css/logo-poke.svg?v=10112026" class="audio-logo"></a>
            `;

            const audio = document.createElement('audio');
            audio.autoplay = true;
            compat.lockPitch(audio);

            wrapper.appendChild(audio);
            wrapper.appendChild(controls);

            const playBtn = controls.querySelector('.play-pause-btn');
            const playPath = controls.querySelector('.play-path');
            const muteBtn = controls.querySelector('.mute-btn');
            const mutePath = controls.querySelector('.mute-path');
            const timeEl = controls.querySelector('.time-display');
            const progContainer = controls.querySelector('.progress-container');
            const progBuffer = controls.querySelector('.progress-buffer');
            const progFill = controls.querySelector('.progress-fill');
            const progThumb = controls.querySelector('.progress-thumb');
            const loopBtn = controls.querySelector('.audio-loop-btn');
            const speedBtn = controls.querySelector('.audio-speed-btn');
            const toastEl = controls.querySelector('.toast-indicator');

            let isIntendedToPlay = true;
            let retryCount = 0;
            let isScrubbing = false;
            let toastTimeout = null;
            let lastAudioDur = Number(invMeta.lengthSeconds) || Number(invMeta.duration) || parseDurationText(invMeta.lengthText) || 0;

            function showToast(msg, duration = 3000) {
                if (!toastEl) return;
                toastEl.innerText = msg;
                toastEl.classList.add('is-visible');
                clearTimeout(toastTimeout);
                if (duration > 0) {
                    toastTimeout = setTimeout(() => {
                        toastEl.classList.remove('is-visible');
                    }, duration);
                }
            }

            function formatTime(s) {
                if (!Number.isFinite(s)) return '0:00';
                s = Math.max(0, s);
                const m = Math.floor(s / 60);
                const sec = Math.floor(s % 60);
                return m + ':' + String(sec).padStart(2, '0');
            }

            function getAudioDur() {
                if (Number.isFinite(audio.duration) && audio.duration > 0) {
                    lastAudioDur = audio.duration;
                    return audio.duration;
                }
                return lastAudioDur;
            }

            function updateBufferBar() {
                if (!progBuffer) return;
                const dur = getAudioDur();
                if (!dur) {
                    progBuffer.style.width = '0%';
                    return;
                }
                const cur = audio.currentTime || 0;
                let bufEnd = 0;
                try {
                    for (let i = 0; i < audio.buffered.length; i++) {
                        if (audio.buffered.start(i) <= cur + 0.5 && audio.buffered.end(i) >= cur) {
                            bufEnd = Math.max(bufEnd, audio.buffered.end(i));
                        }
                    }
                    if (!bufEnd && audio.buffered.length > 0) {
                        bufEnd = audio.buffered.end(audio.buffered.length - 1);
                    }
                } catch (e) {}
                const pct = Math.max(0, Math.min(100, (bufEnd / dur) * 100));
                progBuffer.style.width = pct + '%';
            }

            function updateTime() {
                if (isScrubbing) return;
                const dur = getAudioDur();
                const cur = audio.currentTime || 0;
                timeEl.innerText = formatTime(cur) + ' / ' + formatTime(dur);
                const p = dur ? (cur / dur) * 100 : 0;
                progFill.style.width = p + '%';
                progThumb.style.left = p + '%';
                updateBufferBar();
            }

            function seekFromEvent(evt) {
                const dur = getAudioDur();
                if (!dur) return;
                const clientX = Number.isFinite(evt.clientX) ? evt.clientX : (evt.touches && evt.touches[0] ? evt.touches[0].clientX : (evt.changedTouches && evt.changedTouches[0] ? evt.changedTouches[0].clientX : null));
                if (clientX === null) return;
                const r = progContainer.getBoundingClientRect();
                const p = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
                audio.currentTime = p * dur;
                progFill.style.width = (p * 100) + '%';
                progThumb.style.left = (p * 100) + '%';
                timeEl.innerText = formatTime(p * dur) + ' / ' + formatTime(dur);
            }

            progContainer.addEventListener('pointerdown', (evt) => {
                evt.preventDefault();
                evt.stopPropagation();
                isScrubbing = true;
                progContainer.classList.add('is-scrubbing');
                try { progContainer.setPointerCapture(evt.pointerId); } catch (err) {}
                seekFromEvent(evt);
            });
            progContainer.addEventListener('pointermove', (evt) => {
                if (!isScrubbing) return;
                evt.preventDefault();
                seekFromEvent(evt);
            });
            progContainer.addEventListener('pointerup', (evt) => {
                if (!isScrubbing) return;
                evt.preventDefault();
                isScrubbing = false;
                progContainer.classList.remove('is-scrubbing');
                try { progContainer.releasePointerCapture(evt.pointerId); } catch (err) {}
            });

            function loadAudio(fallback = false) {
                const nonce = compat.now() + '-' + retryCount;
                audio.src = getVideoUrl(fallback ? 18 : 140, nonce);
                if (isIntendedToPlay) audio.play().catch(() => {});
            }

            audio.addEventListener('timeupdate', updateTime);
            audio.addEventListener('progress', updateBufferBar);
            audio.addEventListener('durationchange', updateTime);
            audio.addEventListener('ended', () => {
                if (!audio.loop) {
                    isIntendedToPlay = false;
                    playPath.setAttribute('d', playIcon);
                }
            });
            audio.addEventListener('error', () => {
                if (audio.error && audio.error.code === 1) return;
                if (retryCount < 5) {
                    retryCount++;
                    loadAudio(true);
                } else {
                    timeEl.innerText = 'Error loading';
                    timeEl.style.color = '#ff4d4d';
                    playBtn.style.opacity = '0.5';
                    playBtn.style.pointerEvents = 'none';
                }
            });

            playBtn.addEventListener('click', () => {
                if (audio.paused || !isIntendedToPlay) {
                    audio.play().catch(() => {});
                    playPath.setAttribute('d', pauseIcon);
                    isIntendedToPlay = true;
                } else {
                    audio.pause();
                    playPath.setAttribute('d', playIcon);
                    isIntendedToPlay = false;
                }
            });

            let lastVol = 1;
            muteBtn.addEventListener('click', () => {
                if (audio.muted || audio.volume === 0) {
                    audio.muted = false;
                    audio.volume = lastVol > 0 ? lastVol : 1;
                    mutePath.setAttribute('d', volIcon);
                } else {
                    lastVol = audio.volume;
                    audio.muted = true;
                    mutePath.setAttribute('d', muteIcon);
                }
            });

            let currentSpeed = 1;
            const cycle = [0.5, 1, 1.25, 1.5, 2];
            speedBtn.addEventListener('click', () => {
                const idx = cycle.indexOf(currentSpeed);
                currentSpeed = cycle[(idx + 1) % cycle.length];
                audio.playbackRate = currentSpeed;
                showToast(`Speed: ${currentSpeed}x`, 1500);
            });

            loopBtn.addEventListener('click', () => {
                audio.loop = !audio.loop;
                loopBtn.style.color = audio.loop ? '#ffabcc' : '#fff';
                showToast(audio.loop ? 'Loop: On' : 'Loop: Off', 1500);
            });

            updateTime();
            loadAudio();
        });

        playerLink.click();
        return;
    }

    const playerLink = document.querySelector('.player-link');
    const wrapper = document.querySelector('.video-wrapper');
    const logoLink = wrapper ? wrapper.querySelector('.logo-link') : null;
    if (!playerLink || !wrapper) return;

    if (isMobileMode && logoLink) {
        logoLink.remove();
    }

    let forcedQuality = urlParams.get('forcequality') || config.forcequality || document.body.getAttribute('data-forcequality') || '';
    try {
        if (window.frameElement && window.frameElement.hasAttribute('forcequality')) {
            forcedQuality = window.frameElement.getAttribute('forcequality') || forcedQuality;
        }
    } catch (e) {}

    const autoplayDisabled = urlParams.get('autoplay') === '0' || urlParams.get('autoplay') === 'false' || config.autoplay === false;
    let hasPlayerInitialized = false;

    function navigateToVideo(targetVideoId, redirectTop = false) {
        if (!targetVideoId) return;
        const targetUrl = '/watch?v=' + encodeURIComponent(targetVideoId);
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'poke:selectVideo', videoId: targetVideoId, url: targetUrl }, '*');
            }
        } catch (err) {}
        if (redirectTop) {
            try {
                window.top.location.href = targetUrl;
            } catch (err) {
                window.location.href = targetUrl;
            }
        }
    }

    function readAmbientPref() {
        try {
            return localStorage.getItem('ambientState') === 'true';
        } catch (err) {
            return false;
        }
    }

    function writeAmbientPref(enabled) {
        try {
            localStorage.setItem('ambientState', enabled ? 'true' : 'false');
        } catch (err) {}
    }

    function readAutoplayPref() {
        try {
            const val = localStorage.getItem('poke_autoplay_next');
            if (val !== null) return val === 'true';
            const legacy = localStorage.getItem('autoplayState');
            if (legacy !== null) return legacy === 'true';
        } catch (err) {}
        return true;
    }

    function writeAutoplayPref(enabled) {
        try {
            localStorage.setItem('poke_autoplay_next', enabled ? 'true' : 'false');
            localStorage.setItem('autoplayState', enabled ? 'true' : 'false');
        } catch (err) {}
    }

    function readAudioEffectPref() {
        try {
            const val = localStorage.getItem('poke_mobile_audio_effect');
            if (val === 'boost' || val === 'normalize' || val === 'whisper' || val === 'off') return val;
        } catch (err) {}
        return 'off';
    }

    function writeAudioEffectPref(mode) {
        try {
            localStorage.setItem('poke_mobile_audio_effect', mode);
        } catch (err) {}
    }

    const defaultSubStyle = {
        font: 'sans',
        size: '100',
        color: '#ffffff',
        bgOpacity: '0.75',
        edge: 'none'
    };

    function readSubStylePref() {
        try {
            const raw = localStorage.getItem('poke_embed_substyle');
            if (raw) {
                const parsed = JSON.parse(raw);
                return Object.assign({}, defaultSubStyle, parsed);
            }
        } catch (err) {}
        return Object.assign({}, defaultSubStyle);
    }

    function writeSubStylePref(styleObj) {
        try {
            localStorage.setItem('poke_embed_substyle', JSON.stringify(styleObj));
        } catch (err) {}
    }

    function initVideoPlayer(isAutoplayLaunch) {
        if (hasPlayerInitialized || wrapper.dataset.pokePlayerInit === '1') return;
        hasPlayerInitialized = true;
        wrapper.dataset.pokePlayerInit = '1';

        wrapper.querySelectorAll('video, audio, .ambient-layer, .subtitle-overlay, .custom-controls, .end-overlay, .mobile-end-overlay, .stats-overlay').forEach(el => {
            try {
                if (typeof el.pause === 'function') el.pause();
                if (el.tagName === 'VIDEO' || el.tagName === 'AUDIO') {
                    el.removeAttribute('src');
                    el.load();
                }
                el.remove();
            } catch (err) {}
        });

        document.body.classList.remove('mobile-show-poster');
        playerLink.style.display = 'none';
        if (logoLink) logoLink.style.display = 'none';

        const { qualities, fallback360 } = buildQualityList(invMeta.formats, isMobileMode);
        let activeQualityObj = pickDefaultQuality(qualities, forcedQuality, fallback360, isMobileMode);

        function getActiveCandidate() {
            return activeQualityObj.candidates[activeQualityObj.candidateIdx] || activeQualityObj.candidates[0];
        }

        const hasRecommendations = !isStandaloneMobile && Array.isArray(invMeta.recommendations) && invMeta.recommendations.length > 0;
        const hasCaptions = Array.isArray(invMeta.captions) && invMeta.captions.length > 0;
        const initialAmbientEnabled = isMobileMode ? readAmbientPref() : false;
        let isAutoplayEnabled = (isMobileMode && !isStandaloneMobile) ? readAutoplayPref() : false;
        let currentAudioEffect = isMobileMode ? readAudioEffectPref() : 'off';
        let subStyleState = readSubStylePref();

        let isDualPlaying = !activeQualityObj.muxed;

        const video = document.createElement('video');
        video.className = 'custom-video-player';
        video.autoplay = false;
        video.playsInline = true;
        video.preload = 'auto';
        video.controls = false;
        video.removeAttribute('controls');
        if (isMobileMode) {
            video.crossOrigin = 'anonymous';
        }
        video.disableRemotePlayback = true;
        video.style.backgroundColor = '#000';
        video.style.opacity = '0';
        if (!initialAmbientEnabled && isMobileMode) {
            video.classList.add('is-ambient-off');
        }
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('x-webkit-airplay', 'allow');
        video.setAttribute('controlsList', isMobileMode ? 'nodownload' : 'nodownload noremoteplayback');
        if ('disablePictureInPicture' in video) {
            video.disablePictureInPicture = !isMobileMode;
        }
        compat.lockPitch(video);

        if (Array.isArray(invMeta.captions)) {
            invMeta.captions.forEach((cap) => {
                const trackEl = document.createElement('track');
                trackEl.src = cap.src;
                trackEl.label = cap.label;
                trackEl.kind = 'subtitles';
                if (cap.lang) trackEl.srclang = cap.lang;
                video.appendChild(trackEl);
            });
        }

        const audio = document.createElement('audio');
        audio.className = 'custom-audio-player';
        audio.autoplay = false;
        audio.preload = 'auto';
        audio.playsInline = true;
        audio.disableRemotePlayback = true;
        if (isMobileMode) {
            audio.crossOrigin = 'anonymous';
        }
        audio.setAttribute('playsinline', '');
        audio.setAttribute('x-webkit-airplay', 'allow');
        audio.style.display = 'none';
        compat.lockPitch(audio);

        const nativeVideoPlay = HTMLMediaElement.prototype.play.bind(video);
        const nativeVideoPause = HTMLMediaElement.prototype.pause.bind(video);
        const nativeAudioPlay = HTMLMediaElement.prototype.play.bind(audio);
        const nativeAudioPause = HTMLMediaElement.prototype.pause.bind(audio);
        const timeDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
        const nativeGetVTime = timeDesc && timeDesc.get ? timeDesc.get.bind(video) : function() { return video.currentTime; };
        const nativeSetVTime = timeDesc && timeDesc.set ? timeDesc.set.bind(video) : function(v) { video.currentTime = v; };
        const nativeGetATime = timeDesc && timeDesc.get ? timeDesc.get.bind(audio) : function() { return audio.currentTime; };
        const nativeSetATime = timeDesc && timeDesc.set ? timeDesc.set.bind(audio) : function(v) { audio.currentTime = v; };
        const durDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'duration');
        const nativeGetVDur = durDesc && durDesc.get ? durDesc.get.bind(video) : function() { return video.duration; };
        const nativeGetADur = durDesc && durDesc.get ? durDesc.get.bind(audio) : function() { return audio.duration; };
        const pausedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'paused');
        const nativeGetVPaused = pausedDesc && pausedDesc.get ? pausedDesc.get.bind(video) : function() { return video.paused; };
        const nativeGetAPaused = pausedDesc && pausedDesc.get ? pausedDesc.get.bind(audio) : function() { return audio.paused; };
        const endedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'ended');
        const nativeGetVEnded = endedDesc && endedDesc.get ? endedDesc.get.bind(video) : function() { return video.ended; };

        let hasUnlockedAudioOnGesture = false;
        if (!isAutoplayLaunch) {
            try {
                audio.muted = true;
                const p = nativeAudioPlay();
                if (p && typeof p.catch === 'function') p.catch(() => {});
                nativeAudioPause();
                audio.muted = false;
                hasUnlockedAudioOnGesture = true;
            } catch (e) {}
        }

        const subtitleOverlay = document.createElement('div');
        subtitleOverlay.className = 'subtitle-overlay';
        subtitleOverlay.setAttribute('aria-live', 'polite');
        subtitleOverlay.setAttribute('aria-atomic', 'true');

        const posterImg = playerLink.querySelector('.player-image');
        const posterSrc = posterImg ? (posterImg.currentSrc || posterImg.src) : '';
        if (posterSrc && !(isMobileMode && isAutoplayLaunch)) {
            video.poster = posterSrc;
        }

        let isLooping = false;
        let lastVolume = 1;
        let currentPlaybackRate = 1;
        let lastAppliedRate = 1;
        let isSwitchingQuality = false;
        let isMoreVideosOpen = false;
        let isMobileDescOpen = false;
        let isPseudoFullscreen = false;
        let isControlsVisible = true;
        let isScreenLocked = false;
        let lockPillTimer = null;
        let videoZoomScale = 1;
        let videoPanX = 0;
        let videoPanY = 0;
        let isZoomedToFit = false;
        let isPinchZooming = false;
        let pinchStartDist = 0;
        let pinchStartScale = 1;
        let pinchStartMode = 'original';
        let pinchHadZoomChange = false;
        let pinchLastScale = 1;
        let pinchLastMidX = 0;
        let pinchLastMidY = 0;
        let zoomFeedbackTimer = 0;
        let zoomSnapTimer = 0;

        let sleepMode = 'off';
        let sleepEndTime = 0;
        let sleepTickInterval = null;

        let audioCtx = null;
        let audioFxGraphReady = false;
        let audioFxFailed = false;
        let videoSrcConnected = false;
        let audioSrcConnected = false;
        let videoGateGain = null;
        let audioGateGain = null;
        let fxAnalyzer = null;
        let fxGainNode = null;
        let fxCompressorNode = null;
        let fxNormalizerInterval = null;
        let fxDataArray = null;
        let currentAutoGain = 1.0;
        let targetGainValue = 1.0;
        let lastAudioGateDual = null;

        const shield = createBackgroundShield();

        let lastKnownDuration = Number(invMeta.lengthSeconds) ||
            Number(invMeta.duration) ||
            Number(config.lengthSeconds) ||
            Number(config.duration) ||
            parseDurationText(invMeta.lengthText) ||
            0;

        const frameStats = {
            lastRawTotal: 0,
            lastRawDropped: 0,
            cleanTotal: 0,
            cleanDropped: 0,
            initialized: false,
            steadyAfter: 0
        };

        const retryStats = {
            audio: 0,
            video: 0
        };

        const state = {
            wantPlaying: true,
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
            savedDuration: lastKnownDuration,
            liveSnapUntil: 0,
            seekTarget: 0,
            lastSeekAt: 0,
            savedMasterTime: 0,
            frozenDisplayTime: 0,
            bufferStartTime: 0,
            buffering: false,
            launchingPlay: false,
            audioStarting: false,
            audioStartingAt: 0,
            holdingVideoForSync: false,
            holdTimer: 0,
            wakeSyncing: false,
            cancelWakeSync: null,
            wakeFrameTimer: 0,
            postRateSyncTimer: 0,
            avgVideoSeekSec: 0.08,
            alignAttemptCount: 0,
            alignAttemptAnchor: -1,
            alignedForAnchor: null,
            hiddenAt: document.hidden ? compat.now() : 0,
            lastHiddenDurationMs: 0,
            bgAudioAllowed: false,
            bgVideoHadError: false,
            bgWarmingVideo: false,
            bgShadowSeeking: false,
            bgWarmStartAt: 0,
            lastBgBufferCheckAt: 0,
            lastBgNudgeAt: 0,
            lastHiddenTelemetryAt: 0,
            lastFrameSampleAt: 0,
            lastTickBufCheckAt: 0,
            lastMediaSessionForcedAt: 0,
            pendingBackgroundAutoplay: false,
            starveTicks: 0,
            lastTickAt: compat.now(),
            vStallMs: 0,
            aStallMs: 0,
            steadyPlaybackSince: 0,
            playGraceUntil: 0,
            startupShieldUntil: compat.now() + syncConfig.startupProtectionMs,
            hasUserGesture: !isAutoplayLaunch,
            tabWakeUntil: 0,
            hidden: Boolean(document.hidden),
            hasStartedPlayback: false,
            internalDepth: 0,
            sequence: 0,
            lastCorrectionAt: 0,
            persistentDriftSince: 0,
            persistentDriftSign: 0,
            prevVideoTime: -1,
            prevAudioTime: -1,
            lastRawVSample: -1,
            lastRawVSampleAt: 0,
            avPipelineBias: 0,
            watchdogTimer: 0,
            tickTimer: 0,
            cancelSeekWait: null,
            seekStartTime: 0,
            initialAutoplayAttempt: Boolean(isAutoplayLaunch),
            reprimingVideoAt: 0,
            reprimeMetaHandler: null,
            lastPausedAt: 0,
            stallProgressSinceV: 0,
            stallProgressSinceA: 0,
            lastStallBufV: 0,
            lastStallBufA: 0,
            lastStallRsV: 0,
            lastStallRsA: 0,
            scrubTargetTime: null,
            videoSeekPending: false,
            audioSeekPending: false,
            isRetrying: false,
            retryCount: 0,
            retryTimer: 0,
            lastRetryAt: 0,
            videoRevealed: false,
            lastLoadStartedAt: 0
        };

        const STATS_HISTORY_LEN = 60;
        const netTracker = {
            lastSampleAt: 0,
            pendingBytes: 0,
            connectionKbps: 0,
            hasMeasuredSpeed: false,
            lastActivityKB: 0,
            seenPerfKeys: Object.create(null),
            vState: { total: 0, activeEnd: 0, pos: 0, src: '', ready: false },
            aState: { total: 0, activeEnd: 0, pos: 0, src: '', ready: false },
            speedHistory: new Array(STATS_HISTORY_LEN).fill(0),
            peakHistory: new Array(STATS_HISTORY_LEN).fill(0),
            activityHistory: new Array(STATS_HISTORY_LEN).fill(0),
            bufHistory: new Array(STATS_HISTORY_LEN).fill(0)
        };

        let lastPlayToggle = 0;
        let qualityChangeTimestamps = [];
        let autoplayCountdownTimer = null;
        let autoplayCancelledForEnd = false;
        let lastDragEndTime = 0;
        let internalPauseUntil = 0;
        let lastMediaSessionUpdate = 0;
        let activeSubIdx = -1;
        let lastEnabledSubIdx = 0;
        let showRemainingTime = false;
        const maxAdaptiveRetries = 2;
        const maxMuxedRetries = 4;
        let lastWidth = '';
        let lastBufferWidth = '';
        let lastText = '';
        let lastAriaVal = -1;
        let isRafPending = false;
        let hideTimeout = null;
        let isScrubbing = false;
        let isVolScrubbing = false;
        let isHolding2x = false;
        let statsUpdateInterval = null;
        let isNaturalEnd = true;
        let hasSeekedNearEnd = false;
        const sCPN = generateFormattedSCPN();
        let toastTimeout = null;
        let bufferingShowTimer = null;
        let lastBufferBarUpdate = 0;
        let measuredFps = 0;
        let fpsFrameCount = 0;
        let fpsWindowStart = 0;
        let rvfId = 0;
        let revealFrameCbId = 0;
        let revealFallbackTimer = 0;
        let speedDebounceTimer = 0;
        let pendingSpeedRate = null;
        let lastSpeedSliderApplyAt = 0;
        let lastUiTimeTickAt = 0;
        let topRightResizeObserver = null;

        const SEEK_STEP = 10;
        const SEEK_STEP_BIG = 30;
        const VOLUME_STEP = 0.05;
        const SPEED_STEP = 0.25;
        let rememberedVolume = 1;
        let seekFeedbackTimerLeft = null;
        let seekFeedbackTimerRight = null;

        function cancelRevealTimers() {
            if (revealFrameCbId && typeof video.cancelVideoFrameCallback === 'function') {
                try { video.cancelVideoFrameCallback(revealFrameCbId); } catch (_) {}
                revealFrameCbId = 0;
            }
            if (revealFallbackTimer) {
                clearTimeout(revealFallbackTimer);
                revealFallbackTimer = 0;
            }
        }

        function revealVideoWhenFrameReady() {
            if (state.videoRevealed) return;
            if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0 || video.seeking) return;
            cancelRevealTimers();
            const commitReveal = () => {
                cancelRevealTimers();
                if (video.videoWidth <= 0 || video.videoHeight <= 0 || video.readyState < 2) return;
                state.videoRevealed = true;
                video.style.opacity = '1';
                if (isMobileMode) {
                    ambientController.syncBounds();
                    ambientController.drawOnce();
                    ambientController.start();
                }
            };
            if (!nativeGetVPaused() && !document.hidden && typeof video.requestVideoFrameCallback === 'function') {
                revealFrameCbId = video.requestVideoFrameCallback(commitReveal);
                revealFallbackTimer = setTimeout(commitReveal, 160);
            } else {
                revealFallbackTimer = setTimeout(() => {
                    revealFallbackTimer = 0;
                    requestAnimationFrame(commitReveal);
                }, 24);
            }
        }

        function hideVideoUntilFrameReady() {
            cancelRevealTimers();
            state.videoRevealed = false;
            video.style.opacity = '0';
            video.style.backgroundColor = '#000';
            if (isMobileMode) {
                ambientController.resetForSourceChange();
            }
        }

        function markFrameStatsUnsteady(graceMs) {
            const until = compat.now() + (graceMs || 1500);
            if (until > (frameStats.steadyAfter || 0)) {
                frameStats.steadyAfter = until;
            }
        }

        function resetFrameStats(vNode) {
            const raw = readRawVideoFrameCounters(vNode);
            frameStats.initialized = true;
            frameStats.lastRawTotal = raw.total;
            frameStats.lastRawDropped = raw.dropped;
            frameStats.cleanTotal = 0;
            frameStats.cleanDropped = 0;
            frameStats.steadyAfter = compat.now() + 1500;
        }

        function sampleVideoFrameStats(vNode, isSteadyActivePlayback) {
            if (!vNode) return frameStats;
            const raw = readRawVideoFrameCounters(vNode);
            if (!frameStats.initialized) {
                frameStats.initialized = true;
                frameStats.lastRawTotal = raw.total;
                frameStats.lastRawDropped = raw.dropped;
                frameStats.cleanTotal = Math.max(0, raw.total - raw.dropped);
                frameStats.cleanDropped = 0;
                frameStats.steadyAfter = compat.now() + 1500;
                return frameStats;
            }
            if (raw.total < frameStats.lastRawTotal || raw.dropped < frameStats.lastRawDropped) {
                frameStats.lastRawTotal = raw.total;
                frameStats.lastRawDropped = raw.dropped;
                markFrameStatsUnsteady(1400);
                return frameStats;
            }
            const dTotal = raw.total - frameStats.lastRawTotal;
            const dDropped = raw.dropped - frameStats.lastRawDropped;
            frameStats.lastRawTotal = raw.total;
            frameStats.lastRawDropped = raw.dropped;
            const now = compat.now();
            const steadyNow = Boolean(
                isSteadyActivePlayback &&
                now >= (frameStats.steadyAfter || 0) &&
                !nativeGetVPaused() &&
                !vNode.seeking &&
                !nativeGetVEnded() &&
                vNode.readyState >= 3 &&
                !document.hidden &&
                !SyncLevel.buffering &&
                (vNode.playbackRate || 1) <= 1.05
            );
            if (dTotal > 0) {
                if (steadyNow) {
                    frameStats.cleanTotal += dTotal;
                } else {
                    frameStats.cleanTotal += Math.max(0, dTotal - Math.max(0, dDropped));
                }
            }
            if (dDropped > 0 && steadyNow && dTotal > 0) {
                const realDrop = Math.min(dDropped, dTotal);
                if (realDrop > 2 && (realDrop / dTotal) > 0.12) {
                    frameStats.cleanDropped += realDrop;
                }
            }
            if (frameStats.cleanDropped > frameStats.cleanTotal) {
                frameStats.cleanDropped = frameStats.cleanTotal;
            }
            return frameStats;
        }

        function onFpsFrame(now) {
            rvfId = 0;
            if (!statsOverlay.classList.contains('is-visible')) return;
            if (!fpsWindowStart) fpsWindowStart = now;
            fpsFrameCount++;
            if (now - fpsWindowStart >= 1000) {
                measuredFps = Math.round((fpsFrameCount * 1000) / (now - fpsWindowStart));
                fpsFrameCount = 0;
                fpsWindowStart = now;
            }
            if (state.wantPlaying && !nativeGetVPaused() && !document.hidden && typeof video.requestVideoFrameCallback === 'function') {
                rvfId = video.requestVideoFrameCallback(onFpsFrame);
            }
        }

        function ensureFpsCounter() {
            if (!rvfId && statsOverlay.classList.contains('is-visible') && typeof video.requestVideoFrameCallback === 'function' && !nativeGetVPaused() && !document.hidden) {
                rvfId = video.requestVideoFrameCallback(onFpsFrame);
            }
        }

        function getRenderedVideoBox() {
            const wW = wrapper.clientWidth || 0;
            const wH = wrapper.clientHeight || 0;
            if (!wW || !wH) return { wW: 0, wH: 0, renderW: 0, renderH: 0 };
            const cand = getActiveCandidate();
            const vW = video.videoWidth || (cand && cand.width) || 16;
            const vH = video.videoHeight || (cand && cand.height) || 9;
            const videoRatio = (vW > 0 && vH > 0) ? (vW / vH) : (16 / 9);
            const wrapperRatio = wW / wH;
            let renderW = wW;
            let renderH = wH;
            if (wrapperRatio > videoRatio) {
                renderH = wH;
                renderW = wH * videoRatio;
            } else {
                renderW = wW;
                renderH = wW / videoRatio;
            }
            return { wW: wW, wH: wH, renderW: renderW, renderH: renderH };
        }

        function getZoomToFitScale() {
            const box = getRenderedVideoBox();
            if (!box.wW || !box.wH || !box.renderW || !box.renderH) return 1;
            const sx = box.wW / box.renderW;
            const sy = box.wH / box.renderH;
            return Math.min(5, Math.max(1, sx, sy));
        }

        function isVideoZoomed() {
            return Boolean(isZoomedToFit || videoZoomScale > 1.015);
        }

        function clampVideoPan() {
            if (videoZoomScale <= 1.005) {
                videoPanX = 0;
                videoPanY = 0;
                return;
            }
            const box = getRenderedVideoBox();
            if (!box.wW || !box.wH) return;
            const maxPanX = Math.max(0, (box.renderW * videoZoomScale - box.wW) / 2);
            const maxPanY = Math.max(0, (box.renderH * videoZoomScale - box.wH) / 2);
            videoPanX = Math.max(-maxPanX, Math.min(maxPanX, videoPanX));
            videoPanY = Math.max(-maxPanY, Math.min(maxPanY, videoPanY));
        }

        function updateZoomIndicatorUI() {
            if (!isMobileMode || !mobileZoomBadge) return;
            const zoomed = isVideoZoomed();
            if (zoomed) {
                const displayScale = Math.max(1.1, videoZoomScale);
                mobileZoomBadge.textContent = `${displayScale.toFixed(1)}x`;
                mobileZoomBadge.classList.add('is-visible');
            } else {
                mobileZoomBadge.classList.remove('is-visible');
            }
            requestAnimationFrame(syncTopTitleBounds);
        }

        function showZoomCenterFeedback(mode, label, durationMs = 1200) {
            if (!isMobileMode || !mobileZoomOverlay) return;
            clearTimeout(zoomFeedbackTimer);
            zoomFeedbackTimer = 0;
            mobileZoomOverlay.classList.remove('mode-text', 'mode-circle');
            if (mode === 'text') {
                if (mobileZoomStatusText) mobileZoomStatusText.textContent = label;
                mobileZoomOverlay.classList.add('mode-text', 'is-visible');
            } else if (mode === 'circle') {
                if (mobileZoomCircleLive) mobileZoomCircleLive.textContent = label;
                mobileZoomOverlay.classList.add('mode-circle', 'is-visible');
            } else {
                mobileZoomOverlay.classList.remove('is-visible');
                return;
            }
            if (durationMs > 0) {
                zoomFeedbackTimer = setTimeout(() => {
                    zoomFeedbackTimer = 0;
                    if (mobileZoomOverlay) {
                        mobileZoomOverlay.classList.remove('is-visible', 'mode-text', 'mode-circle');
                    }
                }, durationMs);
            }
        }

        function hideZoomCenterFeedback() {
            clearTimeout(zoomFeedbackTimer);
            zoomFeedbackTimer = 0;
            if (mobileZoomOverlay) {
                mobileZoomOverlay.classList.remove('is-visible', 'mode-text', 'mode-circle');
            }
        }

        function resetVideoZoom() {
            videoZoomScale = 1;
            videoPanX = 0;
            videoPanY = 0;
            isZoomedToFit = false;
            updateZoomIndicatorUI();
        }

        function applyVideoTransform(usingAmbientLayout, animate = false) {
            if (!isMobileMode) {
                video.style.transform = 'translateZ(0)';
                return;
            }
            clearTimeout(zoomSnapTimer);
            if (animate && !usingAmbientLayout) {
                video.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease';
                zoomSnapTimer = setTimeout(() => {
                    zoomSnapTimer = 0;
                    video.style.transition = 'opacity 0.16s ease';
                }, 220);
            } else {
                video.style.transition = 'opacity 0.16s ease';
            }
            video.style.transformOrigin = '50% 50%';
            if (usingAmbientLayout) {
                video.style.left = '50%';
                video.style.top = '50%';
                video.style.transform = 'translate3d(-50%, -50%, 0)';
            } else {
                video.style.left = '0';
                video.style.top = '0';
                video.style.width = '100%';
                video.style.height = '100%';
                if (videoZoomScale > 1.005 || isZoomedToFit || (isPinchZooming && Math.abs(videoZoomScale - 1) > 0.005)) {
                    video.style.transform = `translate3d(${videoPanX.toFixed(2)}px, ${videoPanY.toFixed(2)}px, 0) scale(${videoZoomScale.toFixed(4)})`;
                } else {
                    video.style.transform = 'translateZ(0)';
                }
            }
        }

        function clearAutoplayCountdown() {
            if (autoplayCountdownTimer) {
                clearInterval(autoplayCountdownTimer);
                autoplayCountdownTimer = null;
            }
        }

        function gainToDb(gain) {
            if (!Number.isFinite(gain) || gain <= 0) return -Infinity;
            return 20 * Math.log10(gain);
        }

        function roundDb(db) {
            if (!Number.isFinite(db)) return db;
            const rounded = Number(db.toFixed(2));
            return Object.is(rounded, -0) ? 0 : rounded;
        }

        function formatDb(db) {
            if (!Number.isFinite(db)) return '-Infinity dB';
            const normalized = roundDb(db);
            return (normalized > 0 ? '+' : '') + normalized.toFixed(2) + ' dB';
        }

        function getAudioDb() {
            const isInitialized = Boolean(audioCtx && fxGainNode);
            const liveGain = isInitialized ? fxGainNode.gain.value : targetGainValue;
            const gainDb = gainToDb(liveGain);
            const targetDb = gainToDb(targetGainValue);

            let compressorReductionDb = 0;
            if (fxCompressorNode) {
                compressorReductionDb = typeof fxCompressorNode.reduction === 'number'
                    ? fxCompressorNode.reduction
                    : (fxCompressorNode.reduction && typeof fxCompressorNode.reduction.value === 'number'
                        ? fxCompressorNode.reduction.value
                        : 0);
            }

            const totalDb = gainDb + compressorReductionDb;

            return {
                mode: currentAudioEffect === 'off' ? 'none' : currentAudioEffect,
                active: Boolean(isInitialized && audioCtx.state === 'running'),
                gain: Number(liveGain.toFixed(4)),
                gainDb: roundDb(gainDb),
                targetDb: roundDb(targetDb),
                compressorReductionDb: roundDb(compressorReductionDb),
                totalDb: roundDb(totalDb),
                formatted: formatDb(totalDb)
            };
        }

        window.getAudioDb = getAudioDb;
        try {
            Object.defineProperty(window, 'audioDb', {
                get: getAudioDb,
                configurable: true
            });
        } catch (_) {}

        function connectActiveAudioFxSource() {
            if (!audioFxGraphReady || !audioCtx || !fxAnalyzer) return;
            try {
                if (isDualPlaying) {
                    if (!audioSrcConnected) {
                        const aSrc = audioCtx.createMediaElementSource(audio);
                        audioGateGain = audioCtx.createGain();
                        audioGateGain.gain.value = 1;
                        aSrc.connect(audioGateGain);
                        audioGateGain.connect(fxAnalyzer);
                        audioSrcConnected = true;
                    }
                } else {
                    if (!videoSrcConnected) {
                        const vSrc = audioCtx.createMediaElementSource(video);
                        videoGateGain = audioCtx.createGain();
                        videoGateGain.gain.value = 1;
                        vSrc.connect(videoGateGain);
                        videoGateGain.connect(fxAnalyzer);
                        videoSrcConnected = true;
                    }
                }
            } catch (err) {}
        }

        function syncAudioFxGates(force) {
            if (!audioFxGraphReady || !audioCtx) return;
            connectActiveAudioFxSource();
            if (!force && lastAudioGateDual === isDualPlaying) return;
            lastAudioGateDual = isDualPlaying;
            const now = audioCtx.currentTime;
            if (isDualPlaying) {
                if (videoGateGain) videoGateGain.gain.setValueAtTime(0, now);
                if (audioGateGain) audioGateGain.gain.setValueAtTime(1, now);
            } else {
                if (videoGateGain) videoGateGain.gain.setValueAtTime(1, now);
                if (audioGateGain) audioGateGain.gain.setValueAtTime(0, now);
            }
        }

        function initAudioEffectsGraph() {
            if (!isMobileMode || audioFxFailed) return false;
            if (audioFxGraphReady) {
                connectActiveAudioFxSource();
                return true;
            }
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) {
                audioFxFailed = true;
                return false;
            }
            try {
                if (!audioCtx) {
                    audioCtx = new Ctx();
                    audioCtx.onstatechange = () => {
                        if (audioCtx && audioCtx.state === 'suspended' && state.wantPlaying && !state.isRetrying && state.hasUserGesture) {
                            audioCtx.resume().catch(() => {});
                        }
                    };
                }

                fxAnalyzer = audioCtx.createAnalyser();
                fxAnalyzer.fftSize = 2048;
                fxDataArray = new Float32Array(fxAnalyzer.frequencyBinCount);

                fxGainNode = audioCtx.createGain();
                fxGainNode.gain.value = 1.0;

                fxCompressorNode = audioCtx.createDynamicsCompressor();
                fxCompressorNode.knee.value = 0;
                fxCompressorNode.attack.value = 0.003;
                fxCompressorNode.release.value = 0.25;
                fxCompressorNode.threshold.value = 0;
                fxCompressorNode.ratio.value = 1;

                fxAnalyzer.connect(fxGainNode);
                fxGainNode.connect(fxCompressorNode);
                fxCompressorNode.connect(audioCtx.destination);

                audioFxGraphReady = true;
                connectActiveAudioFxSource();
                syncAudioFxGates(true);

                if (audioCtx.state === 'suspended') {
                    audioCtx.resume().catch(() => {});
                }
                return true;
            } catch (err) {
                audioFxFailed = true;
                return false;
            }
        }

        function applyAudioEffectNodes(mode) {
            if (!audioFxGraphReady || !audioCtx || !fxGainNode || !fxCompressorNode) return;
            const now = audioCtx.currentTime;
            const smoothTime = 0.05;

            if (fxNormalizerInterval) {
                clearInterval(fxNormalizerInterval);
                fxNormalizerInterval = null;
            }

            if (mode === 'normalize') {
                targetGainValue = currentAutoGain;
                fxGainNode.gain.setTargetAtTime(currentAutoGain, now, smoothTime);
                fxCompressorNode.threshold.setTargetAtTime(-3, now, smoothTime);
                fxCompressorNode.ratio.setTargetAtTime(20, now, smoothTime);

                fxNormalizerInterval = setInterval(() => {
                    const activeEl = isDualPlaying ? audio : video;
                    if (!activeEl || activeEl.paused || !audioCtx || audioCtx.state !== 'running') return;

                    fxAnalyzer.getFloatTimeDomainData(fxDataArray);

                    let sumSquares = 0.0;
                    for (let i = 0; i < fxDataArray.length; i++) {
                        sumSquares += fxDataArray[i] * fxDataArray[i];
                    }

                    const rms = Math.sqrt(sumSquares / fxDataArray.length);
                    let targetGain = 1.0;

                    if (rms > 0.005) {
                        targetGain = 0.08 / rms;
                        targetGain = Math.max(0.3, Math.min(targetGain, 1.8));
                    }

                    currentAutoGain = currentAutoGain * 0.9 + targetGain * 0.1;
                    targetGainValue = currentAutoGain;
                    fxGainNode.gain.setTargetAtTime(currentAutoGain, audioCtx.currentTime, 0.4);
                }, 300);
            } else if (mode === 'boost') {
                targetGainValue = 2.5;
                fxGainNode.gain.setTargetAtTime(2.5, now, smoothTime);
                fxCompressorNode.threshold.setTargetAtTime(-2, now, smoothTime);
                fxCompressorNode.ratio.setTargetAtTime(20, now, smoothTime);
            } else if (mode === 'whisper') {
                targetGainValue = 0.025;
                fxGainNode.gain.setTargetAtTime(0.025, now, smoothTime);
                fxCompressorNode.threshold.setTargetAtTime(-40, now, smoothTime);
                fxCompressorNode.ratio.setTargetAtTime(20, now, smoothTime);
            } else {
                targetGainValue = 1.0;
                fxGainNode.gain.setTargetAtTime(1.0, now, smoothTime);
                fxCompressorNode.threshold.setTargetAtTime(0, now, smoothTime);
                fxCompressorNode.ratio.setTargetAtTime(1, now, smoothTime);
            }
            syncAudioFxGates(true);
        }

        function getAudioEffectLabel(mode) {
            if (mode === 'boost') return 'Boost';
            if (mode === 'normalize') return 'Normalize';
            if (mode === 'whisper') return 'Whisper';
            return 'Off';
        }

        function setAudioEffectMode(mode, isUserInteraction = false, silent = false) {
            if (!isMobileMode) return;
            const cleanMode = (mode === 'boost' || mode === 'normalize' || mode === 'whisper') ? mode : 'off';
            currentAudioEffect = cleanMode;
            writeAudioEffectPref(cleanMode);

            if (cleanMode === 'normalize') {
                targetGainValue = currentAutoGain;
            } else if (cleanMode === 'boost') {
                targetGainValue = 2.5;
            } else if (cleanMode === 'whisper') {
                targetGainValue = 0.025;
            } else {
                targetGainValue = 1.0;
            }

            if (audioEffectsValueEl) {
                audioEffectsValueEl.innerText = getAudioEffectLabel(cleanMode);
            }
            if (audioEffectItems) {
                audioEffectItems.forEach(item => {
                    item.classList.toggle('is-active', item.getAttribute('data-audio-fx') === cleanMode);
                });
            }

            if (fxNormalizerInterval) {
                clearInterval(fxNormalizerInterval);
                fxNormalizerInterval = null;
            }

            if (!(cleanMode === 'off' && !audioCtx)) {
                if (isUserInteraction && initAudioEffectsGraph()) {
                    if (audioCtx && audioCtx.state === 'suspended') {
                        audioCtx.resume().catch(() => {});
                    }
                    applyAudioEffectNodes(cleanMode);
                }
            }

            setMediaVolume(lastVolume);

            if (!silent) {
                const names = {
                    off: 'Audio effects: Off',
                    boost: 'Audio boost: On',
                    normalize: 'Audio normalization: On',
                    whisper: 'Audio whisper: On'
                };
                showToast(names[cleanMode], 1800);
            }
        }

        function ensureSavedAudioEffectUnlocked() {
            if (!isMobileMode) return;
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            if (currentAudioEffect !== 'off' && !audioFxGraphReady && !audioFxFailed) {
                if (initAudioEffectsGraph()) {
                    applyAudioEffectNodes(currentAudioEffect);
                    setMediaVolume(lastVolume);
                }
            }
        }

        const endOverlay = document.createElement('div');
        if (isMobileMode) {
            endOverlay.className = 'mobile-end-overlay';
            endOverlay.innerHTML = `<div class="mobile-end-content"></div>`;
        } else {
            endOverlay.className = 'end-overlay';
            endOverlay.innerHTML = `
                <div class="end-overlay-title">wanna watch more videos privetly? try out poke!!</div>
                <div class="end-overlay-buttons">
                    <a href="/" target="_blank" rel="noopener noreferrer" class="end-btn-primary">Try out Poke</a>
                    <button type="button" class="end-btn-secondary restart-btn">Restart Video</button>
                </div>
            `;
        }

        function dismissMobileEndOverlay() {
            if (!isMobileMode) return;
            clearAutoplayCountdown();
            autoplayCancelledForEnd = true;
            endOverlay.classList.remove('is-visible');
            controls.style.display = '';
            updatePlayPauseUI();
            renderActiveSubtitles();
            showControls(true);
        }

        function renderMobileEndCard() {
            if (!isMobileMode) return;
            clearAutoplayCountdown();
            const container = endOverlay.querySelector('.mobile-end-content');
            if (!container) return;

            const nextRec = (!isStandaloneMobile && hasRecommendations) ? invMeta.recommendations[0] : null;
            if (!nextRec || !nextRec.videoId) {
                container.innerHTML = `
                    <div class="mobile-end-topbar">
                        <span class="mobile-end-heading"></span>
                        <button type="button" class="mobile-end-close-x" aria-label="Close">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
                        </button>
                    </div>
                    <div class="mobile-end-empty">
                        <button type="button" class="mobile-end-replay-pill end-empty-replay">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${replayIcon}"/></svg>
                            <span>Replay video</span>
                        </button>
                    </div>
                `;
                const closeX = container.querySelector('.mobile-end-close-x');
                if (closeX) {
                    closeX.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        dismissMobileEndOverlay();
                    });
                }
                const emptyReplay = container.querySelector('.end-empty-replay');
                if (emptyReplay) {
                    emptyReplay.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        restartFromEnd();
                    });
                }
                return;
            }

            const useCountdown = Boolean(isAutoplayEnabled && !autoplayCancelledForEnd);
            let secondsLeft = isInFullscreen() ? 8 : 3;
            const durText = nextRec.lengthTextPadded || formatPaddedDuration(nextRec.lengthSeconds) || nextRec.lengthText || '';
            const recUrl = `/watch?v=${encodeURIComponent(nextRec.videoId)}`;

            container.innerHTML = `
                <div class="mobile-end-topbar">
                    <span class="mobile-end-heading">${useCountdown ? `Up next in <strong class="mobile-upnext-sec">${secondsLeft}</strong>` : 'Suggested video'}</span>
                    <button type="button" class="mobile-end-close-x" aria-label="Close">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
                    </button>
                </div>
                <div class="mobile-end-single-row">
                    <a href="${recUrl}" target="_top" rel="noopener noreferrer" class="mobile-end-thumb-link" data-video-id="${escapeHtml(nextRec.videoId)}">
                        <div class="mobile-end-thumb-wrap">
                            <img src="${escapeHtml(nextRec.thumb)}" alt="${escapeHtml(nextRec.title)}" class="mobile-end-thumb" loading="lazy">
                            ${durText ? `<span class="mobile-end-duration">${escapeHtml(durText)}</span>` : ''}
                        </div>
                    </a>
                    <a href="${recUrl}" target="_top" rel="noopener noreferrer" class="mobile-end-info-link" data-video-id="${escapeHtml(nextRec.videoId)}">
                        <div class="mobile-end-single-title">${escapeHtml(nextRec.title)}</div>
                        ${nextRec.author ? `<div class="mobile-end-single-author">${escapeHtml(nextRec.author)}</div>` : ''}
                    </a>
                </div>
                <div class="mobile-end-btn-row">
                    <button type="button" class="mobile-end-pill-btn secondary mobile-end-cancel-btn">${useCountdown ? 'Cancel' : 'Close'}</button>
                    <button type="button" class="mobile-end-pill-btn primary mobile-end-playnow-btn">Play now</button>
                </div>
            `;

            const secEl = container.querySelector('.mobile-upnext-sec');
            const closeXBtn = container.querySelector('.mobile-end-close-x');
            const cancelBtn = container.querySelector('.mobile-end-cancel-btn');
            const playNowBtn = container.querySelector('.mobile-end-playnow-btn');
            const recLinks = container.querySelectorAll('.mobile-end-thumb-link, .mobile-end-info-link');

            const playNextNow = (evt) => {
                if (evt) {
                    evt.preventDefault();
                    evt.stopPropagation();
                }
                clearAutoplayCountdown();
                navigateToVideo(nextRec.videoId, true);
            };

            if (closeXBtn) {
                closeXBtn.addEventListener('click', (evt) => {
                    evt.stopPropagation();
                    dismissMobileEndOverlay();
                });
            }

            if (cancelBtn) {
                cancelBtn.addEventListener('click', (evt) => {
                    evt.stopPropagation();
                    dismissMobileEndOverlay();
                });
            }

            if (playNowBtn) {
                playNowBtn.addEventListener('click', playNextNow);
            }

            recLinks.forEach(link => {
                link.addEventListener('click', playNextNow);
            });

            if (useCountdown) {
                autoplayCountdownTimer = setInterval(() => {
                    secondsLeft--;
                    if (secEl) secEl.textContent = String(Math.max(0, secondsLeft));
                    if (secondsLeft <= 0) {
                        clearAutoplayCountdown();
                        navigateToVideo(nextRec.videoId, true);
                    }
                }, 1000);
            }
        }

        const statsOverlayWrapper = document.createElement('div');
        statsOverlayWrapper.className = 'stats-overlay';
        statsOverlayWrapper.innerHTML = `
            <button class="stats-close" type="button" aria-label="Close stats">[X]</button>
            <div class="stats-content">
                <div class="stats-line"><span class="stats-label">Video ID / sCPN</span><span class="stats-value stats-value-mono stats-val-vid"></span></div>
                <div class="stats-line"><span class="stats-label">Viewport / Frames</span><span class="stats-value stats-val-viewport"></span></div>
                <div class="stats-line"><span class="stats-label">Current / Optimal Res</span><span class="stats-value stats-val-res"></span></div>
                <div class="stats-line"><span class="stats-label">Volume / Normalized</span><span class="stats-value stats-val-vol"></span></div>
                <div class="stats-line"><span class="stats-label">Codecs</span><span class="stats-value stats-val-codecs"></span></div>
                <div class="stats-line"><span class="stats-label">Color</span><span class="stats-value stats-val-color"></span></div>
                <div class="stats-line"><span class="stats-label">Connection Speed</span><span class="stats-value stats-value-graph"><canvas class="stats-graph stats-graph-conn" width="132" height="15"></canvas><span class="stats-metric-num stats-val-conn">0 Kbps</span></span></div>
                <div class="stats-line"><span class="stats-label">Network Activity</span><span class="stats-value stats-value-graph"><canvas class="stats-graph stats-graph-net" width="132" height="15"></canvas><span class="stats-metric-num stats-val-net">0 KB</span></span></div>
                <div class="stats-line"><span class="stats-label">Buffer Health</span><span class="stats-value stats-value-graph"><canvas class="stats-graph stats-graph-buf" width="132" height="15"></canvas><span class="stats-metric-num stats-val-buf">0.00 s</span></span></div>
                <div class="stats-line"><span class="stats-label">Mystery Text</span><span class="stats-value stats-val-mystery"></span></div>
                <div class="stats-line"><span class="stats-label">Date</span><span class="stats-value stats-val-date"></span></div>
            </div>
        `;

        let topInfoHtml = '';
        if (isMobileMode) {
            if (invMeta.title || invMeta.author) {
                if (isStandaloneMobile) {
                    topInfoHtml = `
                        <div class="top-video-info">
                            <button type="button" class="mobile-fs-collapse-btn" aria-label="Exit fullscreen">
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronDownIcon}"/></svg>
                            </button>
                            <div class="top-video-meta">
                                ${invMeta.title ? `<span class="top-video-title" title="${escapeHtml(invMeta.title)}">${escapeHtml(invMeta.title)}</span>` : ''}
                                ${invMeta.author ? `<span class="top-channel-name">${escapeHtml(invMeta.author)}</span>` : ''}
                            </div>
                        </div>
                    `;
                } else {
                    topInfoHtml = `
                        <div class="top-video-info is-mobile-desc-trigger" role="button" tabindex="0" aria-label="Show video description">
                            <button type="button" class="mobile-fs-collapse-btn" aria-label="Exit fullscreen">
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronDownIcon}"/></svg>
                            </button>
                            <div class="top-video-meta">
                                ${invMeta.title ? `<span class="top-video-title" title="${escapeHtml(invMeta.title)}">${escapeHtml(invMeta.title)}</span>` : ''}
                                ${invMeta.author ? `<span class="top-channel-name">${escapeHtml(invMeta.author)}</span>` : ''}
                            </div>
                        </div>
                    `;
                }
            }
        } else if (invMeta.title || invMeta.author || invMeta.avatar) {
            topInfoHtml = `
                <div class="top-video-info">
                    ${invMeta.avatar ? `
                    <a href="${escapeHtml(invMeta.authorUrl)}" target="_blank" rel="noopener noreferrer" class="top-channel-avatar-link">
                        <img src="${escapeHtml(invMeta.avatar)}" alt="${escapeHtml(invMeta.author)}" class="top-channel-avatar">
                    </a>` : ''}
                    <div class="top-video-meta">
                        ${invMeta.title ? `<a href="/watch?v=${encodedVideoId}" target="_blank" rel="noopener noreferrer" class="top-video-title" title="${escapeHtml(invMeta.title)}">${escapeHtml(invMeta.title)}</a>` : ''}
                        ${invMeta.author ? `<a href="${escapeHtml(invMeta.authorUrl)}" target="_blank" rel="noopener noreferrer" class="top-channel-name">${escapeHtml(invMeta.author)}</a>` : ''}
                    </div>
                </div>
            `;
        }

        const desktopRecsDrawerHtml = (!isMobileMode && hasRecommendations) ? `
            <div class="more-videos-drawer">
                ${invMeta.recommendations.map(rec => `
                    <a href="/watch?v=${encodeURIComponent(rec.videoId)}" target="_blank" rel="noopener noreferrer" class="rec-card">
                        <div class="rec-thumb-wrap">
                            <img src="${escapeHtml(rec.thumb)}" alt="${escapeHtml(rec.title)}" class="rec-thumb-img" loading="lazy">
                            ${rec.lengthText ? `<span class="rec-duration">${escapeHtml(rec.lengthText)}</span>` : ''}
                        </div>
                        <div class="rec-title" title="${escapeHtml(rec.title)}">${escapeHtml(rec.title)}</div>
                        <div class="rec-meta">${escapeHtml(rec.publishedText || rec.author)}</div>
                    </a>
                `).join('')}
            </div>
        ` : '';

        function renderMobileRecCardsHtml(list) {
            return list.map(rec => {
                const durText = rec.lengthTextPadded || formatPaddedDuration(rec.lengthSeconds) || rec.lengthText || '';
                const viewsShort = getRecShortViews(rec, true);
                const subParts = [rec.author, viewsShort, rec.publishedText].filter(Boolean).join('\u00A0\u00A0');
                return `
                    <a href="/watch?v=${encodeURIComponent(rec.videoId)}" target="_top" rel="noopener noreferrer" class="rec-card mobile-rec-card" data-video-id="${escapeHtml(rec.videoId)}">
                        <div class="rec-thumb-wrap">
                            <img src="${escapeHtml(rec.thumb)}" alt="${escapeHtml(rec.title)}" class="rec-thumb-img" loading="lazy">
                            ${durText ? `<span class="rec-duration">${escapeHtml(durText)}</span>` : ''}
                        </div>
                        <div class="rec-title" title="${escapeHtml(rec.title)}">${escapeHtml(rec.title)}</div>
                        ${subParts ? `<div class="rec-subline">${escapeHtml(subParts)}</div>` : ''}
                    </a>
                `;
            }).join('');
        }

        const sameAuthorRecs = (isMobileMode && hasRecommendations && invMeta.author)
            ? invMeta.recommendations.filter(r => r.author && r.author.toLowerCase() === invMeta.author.toLowerCase())
            : [];
        const mobileMoreChipsHtml = (isMobileMode && !isStandaloneMobile && hasRecommendations) ? `
            <div class="mobile-more-chips" role="tablist" aria-label="Filter videos">
                <button type="button" class="mobile-more-chip is-active" data-chip="all" role="tab" aria-selected="true">All</button>
                ${sameAuthorRecs.length > 0 ? `<button type="button" class="mobile-more-chip" data-chip="author" role="tab" aria-selected="false">From ${escapeHtml(invMeta.author)}</button>` : ''}
                <button type="button" class="mobile-more-chip" data-chip="related" role="tab" aria-selected="false">Related</button>
            </div>
        ` : '';

        const mobileMoreSheetHtml = (isMobileMode && !isStandaloneMobile && hasRecommendations) ? `
            <div class="mobile-more-backdrop"></div>
            <div class="mobile-more-sheet" aria-hidden="true">
                <div class="mobile-more-header">
                    <h2 class="mobile-more-heading">More videos</h2>
                    <button type="button" class="mobile-more-close" aria-label="Close more videos">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
                    </button>
                </div>
                ${mobileMoreChipsHtml}
                <div class="more-videos-drawer">
                    ${renderMobileRecCardsHtml(invMeta.recommendations)}
                </div>
            </div>
        ` : '';

        const viewsFormatted = formatCompactCount(invMeta.viewCount);
        const likesFormatted = formatCompactCount(invMeta.likeCount);
        const descViewsFormatted = formatLowerCompactCount(invMeta.viewCount);
        const descLikesFormatted = formatDescLikesCount(invMeta.likeCount);
        const rawDislikeCount = invMeta.dislikeCount !== undefined && invMeta.dislikeCount !== null ? invMeta.dislikeCount : invMeta.dislikes;
        const dislikesFormatted = formatCompactCount(rawDislikeCount);
        const dateParts = formatUploadDateParts(invMeta.published, invMeta.publishedText);
        const descDateParts = formatDescDateParts(invMeta.published, invMeta.publishedText);

        let mobileDescOverlayHtml = '';
        if (isMobileMode && !isStandaloneMobile) {
            const cleanDesc = sanitizeDescriptionHtml(invMeta.descriptionHtml, invMeta.description);

            mobileDescOverlayHtml = `
                <div class="mobile-desc-overlay" aria-hidden="true">
                    <div class="mobile-desc-backdrop"></div>
                    <div class="mobile-desc-panel" role="dialog" aria-label="Video description">
                        <div class="mobile-desc-grabber-area">
                            <div class="mobile-desc-grabber"></div>
                        </div>
                        <div class="mobile-desc-header">
                            <h2 class="mobile-desc-title">${escapeHtml(invMeta.title || videoId)}</h2>
                            <button type="button" class="mobile-desc-close" aria-label="Close description">
                                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
                            </button>
                        </div>
                        <div class="mobile-desc-scroll">
                            ${(invMeta.author || invMeta.avatar) ? `
                            <div class="mobile-desc-channel">
                                ${invMeta.avatar ? `<img src="${escapeHtml(invMeta.avatar)}" alt="${escapeHtml(invMeta.author)}" class="mobile-desc-avatar">` : ''}
                                ${invMeta.author ? `<span class="mobile-desc-author">${escapeHtml(invMeta.author)}</span>` : ''}
                                ${invMeta.authorVerified ? `<span class="mobile-desc-verified" title="Verified" aria-label="Verified channel"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${verifiedIcon}"/></svg></span>` : ''}
                            </div>` : ''}

                            <div class="mobile-desc-stats">
                                <div class="mobile-desc-stat">
                                    <span class="mobile-desc-stat-val mobile-desc-likes-val">${escapeHtml(descLikesFormatted)}</span>
                                    <span class="mobile-desc-stat-lbl">Likes</span>
                                </div>
                                <div class="mobile-desc-stat">
                                    <span class="mobile-desc-stat-val">${escapeHtml(descViewsFormatted)}</span>
                                    <span class="mobile-desc-stat-lbl">Views</span>
                                </div>
                                <div class="mobile-desc-stat">
                                    <span class="mobile-desc-stat-val">${escapeHtml(descDateParts.top)}</span>
                                    <span class="mobile-desc-stat-lbl">${escapeHtml(descDateParts.bottom)}</span>
                                </div>
                            </div>

                            ${cleanDesc.html ? `
                            <div class="mobile-desc-card">
                                <div class="mobile-desc-body is-clamped${cleanDesc.prewrap ? ' is-prewrap' : ''}">${cleanDesc.html}</div>
                                <button type="button" class="mobile-desc-more-btn">more</button>
                            </div>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }

        const moreVideosCloseHtml = (!isMobileMode && hasRecommendations) ? `
            <button class="more-videos-close-btn" type="button" title="Close" aria-label="Close" style="display: none; position: absolute; top: 14px; right: 14px; z-index: 60; pointer-events: auto; background: transparent; border: none; color: #ffffff; cursor: pointer; padding: 6px; align-items: center; justify-content: center; line-height: 0;">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
            </button>
        ` : '';

        const moreVideosBtnThumb = invMeta.firstRecThumb || (hasRecommendations && invMeta.recommendations[0].thumb) || posterSrc;

        const subtitlesListHtml = `
            <div class="subtitle-list-item is-active" data-sub-idx="-1">
                <div class="subtitle-checkmark"><svg viewBox="0 0 24 24"><path d="${checkIcon}"/></svg></div>
                <span>Off</span>
            </div>
            ${hasCaptions ? invMeta.captions.map((cap, idx) => `
                <div class="subtitle-list-item" data-sub-idx="${idx}">
                    <div class="subtitle-checkmark"><svg viewBox="0 0 24 24"><path d="${checkIcon}"/></svg></div>
                    <span>${escapeHtml(cap.label)}</span>
                </div>
            `).join('') : ''}
        `;

        const qualityOptionsHtml = qualities.map((q, idx) => {
            const badge = getQualityBadge(q.qualityNum);
            return `
                <div class="quality-list-item${q === activeQualityObj ? ' is-active' : ''}" data-quality-idx="${idx}">
                    <div class="quality-checkmark"><svg viewBox="0 0 24 24"><path d="${checkIcon}"/></svg></div>
                    <span class="quality-label-text">${escapeHtml(q.label)}</span>
                    ${badge ? `<span class="quality-badge">${badge}</span>` : ''}
                </div>
            `;
        }).join('');

        const sleepOptionsHtml = isMobileMode ? [
            { val: 'off', label: 'Off' },
            { val: '10', label: '10 minutes' },
            { val: '15', label: '15 minutes' },
            { val: '20', label: '20 minutes' },
            { val: '30', label: '30 minutes' },
            { val: '45', label: '45 minutes' },
            { val: '60', label: '60 minutes' },
            { val: 'end', label: 'End of video' }
        ].map(opt => `
            <div class="sleep-list-item${opt.val === 'off' ? ' is-active' : ''}" data-sleep-val="${opt.val}">
                <div class="sleep-checkmark"><svg viewBox="0 0 24 24"><path d="${checkIcon}"/></svg></div>
                <span>${opt.label}</span>
            </div>
        `).join('') : '';

        const audioEffectsOptionsHtml = isMobileMode ? [
            { val: 'off', label: 'Off', desc: 'Standard audio output' },
            { val: 'boost', label: 'Audio boost', desc: 'Louder sound with enhanced clarity' },
            { val: 'normalize', label: 'Audio normalization', desc: 'Balances loud and quiet parts' },
            { val: 'whisper', label: 'Audio whisper', desc: 'Quiet and gentle for low-volume listening' }
        ].map(opt => `
            <div class="audio-effect-item${opt.val === currentAudioEffect ? ' is-active' : ''}" data-audio-fx="${opt.val}">
                <div class="audio-effect-checkmark"><svg viewBox="0 0 24 24"><path d="${checkIcon}"/></svg></div>
                <div class="audio-effect-text">
                    <span>${opt.label}</span>
                    <span class="audio-effect-desc">${opt.desc}</span>
                </div>
            </div>
        `).join('') : '';

        const embedForceQualityOptionsHtml = [
            `<option value="">None (Default)</option>`,
            ...qualities.map(q => `<option value="${escapeHtml(q.label)}">${escapeHtml(q.label)}</option>`)
        ].join('');

        const centerControlsHtml = (isMobileMode && !isStandaloneMobile) ? `
            <div class="mobile-center-controls">
                <button class="mobile-skip-btn mobile-prev-btn is-disabled" type="button" aria-label="Previous or restart">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${prevIcon}"/></svg>
                </button>
                <div class="center-play-overlay play-pause-btn" title="Play/Pause" role="button" aria-label="Play or pause" tabindex="0">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path class="play-pause-path" d="${playIcon}"/>
                    </svg>
                </div>
                <button class="mobile-skip-btn mobile-next-btn${hasRecommendations ? '' : ' is-disabled'}" type="button" aria-label="Next video">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${nextIcon}"/></svg>
                </button>
            </div>
        ` : (isStandaloneMobile ? `
            <div class="mobile-center-controls">
                <div class="center-play-overlay play-pause-btn" title="Play/Pause" role="button" aria-label="Play or pause" tabindex="0">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path class="play-pause-path" d="${playIcon}"/>
                    </svg>
                </div>
            </div>
        ` : `
            <div class="center-play-overlay play-pause-btn" title="Play/Pause" role="button" aria-label="Play or pause" tabindex="0">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path class="play-pause-path" d="${playIcon}"/>
                </svg>
            </div>
        `);

        const bottomControlsRowHtml = isStandaloneMobile ? '' : (isMobileMode ? `
            <div class="mobile-more-bar">
                <div class="mobile-stats-pill" aria-label="Video statistics">
                    <span class="mobile-stats-pill-item" title="Likes">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${thumbUpOutlineIcon}"/></svg>
                        <span class="mobile-stat-likes">${escapeHtml(likesFormatted)}</span>
                    </span>
                    <span class="mobile-stats-pill-item" title="Dislikes">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${thumbDownOutlineIcon}"/></svg>
                        <span class="mobile-stat-dislikes">${escapeHtml(dislikesFormatted)}</span>
                    </span>
                    <span class="mobile-stats-pill-divider" aria-hidden="true"></span>
                    <span class="mobile-stats-pill-item" title="Views">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${eyeIcon}"/></svg>
                        <span class="mobile-stat-views">${escapeHtml(viewsFormatted)}</span>
                    </span>
                    <span class="mobile-stats-pill-divider" aria-hidden="true"></span>
                    <span class="mobile-stats-pill-item" title="Upload date">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${calendarIcon}"/></svg>
                        <span class="mobile-stat-date">${escapeHtml(dateParts.full)}</span>
                    </span>
                </div>
                ${hasRecommendations ? `
                <button class="mobile-more-pill" type="button" aria-label="More videos">
                    <span class="mobile-more-pill-text">More videos</span>
                    <span class="mobile-more-pill-thumb">
                        ${moreVideosBtnThumb ? `<img src="${escapeHtml(moreVideosBtnThumb)}" alt="">` : ''}
                    </span>
                </button>` : ''}
            </div>
        ` : `
            <div class="controls-row-bottom">
                <div class="bottom-left-controls">
                    <button class="link-circle-btn link-btn" type="button" title="Copy Link">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>
                    </button>
                </div>
                <div class="bottom-right-controls">
                    <button class="more-videos-pill" type="button" title="More videos">
                        <span>More videos</span>
                        <div class="more-videos-icon-wrapper">
                            ${moreVideosBtnThumb ? `<img src="${escapeHtml(moreVideosBtnThumb)}" style="width: 100%; height: 100%; object-fit: cover;" alt="">` : `<svg viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z"/></svg>`}
                        </div>
                    </button>
                    <a href="/" target="_blank" rel="noopener noreferrer" class="logo-link">
                        <img src="/css/logo-poke.svg?v=10112026" alt="Poke Logo" class="logo-img">
                    </a>
                </div>
            </div>
        `);

        const autoplaySwitchHtml = (isMobileMode && !isStandaloneMobile) ? `
            <button class="icon-btn autoplay-btn${isAutoplayEnabled ? ' is-on' : ''}" type="button" role="switch" aria-checked="${isAutoplayEnabled ? 'true' : 'false'}" title="${isAutoplayEnabled ? 'Autoplay is on' : 'Autoplay is off'}" aria-label="Autoplay" style="width: auto; height: auto; padding: 6px 4px; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: none; cursor: pointer;">
                <span class="autoplay-switch-track" style="position: relative; width: 38px; height: 22px; border-radius: 999px; background: ${isAutoplayEnabled ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.24)'}; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); transition: background-color 0.2s ease; display: inline-flex; align-items: center; padding: 2px; box-sizing: border-box;">
                    <span class="autoplay-switch-thumb" style="width: 18px; height: 18px; border-radius: 50%; background: #ffffff; transform: translateX(${isAutoplayEnabled ? '16px' : '0px'}); transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1); display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);">
                        <svg class="autoplay-switch-svg" viewBox="0 0 24 24" width="11" height="11" fill="#0f0f0f" aria-hidden="true" style="display: block;">
                            <path class="autoplay-switch-path" d="${isAutoplayEnabled ? playIcon : pauseIcon}"/>
                        </svg>
                    </span>
                </span>
            </button>
        ` : '';

        const mobileZoomBadgeHtml = isMobileMode ? `
            <button class="mobile-zoom-badge" type="button" title="Reset zoom" aria-label="Reset zoom">1.0x</button>
        ` : '';

        const topRightGroupHtml = isStandaloneMobile ? `
            <div class="top-right-group">
                ${mobileZoomBadgeHtml}
                <button class="icon-btn settings-btn" type="button" title="Settings" aria-label="Settings" aria-expanded="false">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="${settingsOutlineIcon}"/>
                    </svg>
                </button>
            </div>
        ` : (isMobileMode ? `
            <div class="top-right-group">
                ${mobileZoomBadgeHtml}
                ${autoplaySwitchHtml}
                ${hasCaptions ? `
                <button class="icon-btn cc-btn" type="button" title="Subtitles/CC (c)" aria-label="Subtitles">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path class="cc-path" d="${ccOutlineIcon}"/>
                    </svg>
                </button>
                ` : ''}
                <button class="icon-btn settings-btn" type="button" title="Settings" aria-label="Settings" aria-expanded="false">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="${settingsOutlineIcon}"/>
                    </svg>
                </button>
            </div>
        ` : `
            <div class="top-right-group">
                <div class="vol-group">
                    <button class="icon-btn mute-btn" type="button" title="Mute/Unmute" aria-label="Mute or unmute">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path class="mute-path" d="${volIcon}"/>
                        </svg>
                    </button>
                    <div class="vol-slider-wrap">
                        <div class="volume-slider-bg">
                            <div class="volume-slider-fill"></div>
                            <div class="volume-slider-thumb"></div>
                        </div>
                    </div>
                </div>
                ${hasCaptions ? `
                <button class="icon-btn cc-btn" type="button" title="Subtitles/CC (c)" aria-label="Subtitles">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path class="cc-path" d="${ccIcon}"/>
                    </svg>
                </button>
                ` : ''}
                <button class="icon-btn settings-btn" type="button" title="Settings" aria-label="Settings" aria-expanded="false">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="${settingsIcon}"/>
                    </svg>
                </button>
            </div>
        `);

        const settingsPanelInnerHtml = isMobileMode ? `
            <div class="settings-grabber-area">
                <div class="settings-grabber"></div>
            </div>
            <button class="settings-row quality-row" type="button">
                <span class="settings-icon">${mobileQualitySvg}</span>
                <span class="settings-label">Quality</span>
                <span class="settings-value quality-value">${escapeHtml(activeQualityObj.label)}</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            <button class="settings-row speed-row" type="button">
                <span class="settings-icon">${mobileSpeedSvg}</span>
                <span class="settings-label">Playback speed</span>
                <span class="settings-value speed-value">1x</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            ${hasCaptions ? `
            <button class="settings-row subtitles-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ccOutlineIcon}"/></svg></span>
                <span class="settings-label">Captions</span>
                <span class="settings-value subtitles-value">Off</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            ` : ''}
            <button class="settings-row lock-row no-chevron" type="button">
                <span class="settings-icon">${mobileLockSvg}</span>
                <span class="settings-label">Lock screen</span>
            </button>
            <button class="settings-row mobile-more-settings-row no-value is-more-trigger" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${settingsOutlineIcon}"/></svg></span>
                <span class="settings-label">More</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
        ` : `
            <div class="settings-grabber-area">
                <div class="settings-grabber"></div>
            </div>
            <button class="settings-row quality-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${qualityIcon}"/></svg></span>
                <span class="settings-label">Quality</span>
                <span class="settings-value quality-value">${escapeHtml(activeQualityObj.label)}</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            ${hasCaptions ? `
            <button class="settings-row subtitles-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ccIcon}"/></svg></span>
                <span class="settings-label">Subtitles/CC</span>
                <span class="settings-value subtitles-value">Off</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            ` : ''}
            <button class="settings-row speed-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${speedIcon}"/></svg></span>
                <span class="settings-label">Speed</span>
                <span class="settings-value speed-value">Normal</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            <button class="settings-row loop-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${loopIcon}"/></svg></span>
                <span class="settings-label">Loop</span>
                <span class="settings-value loop-value">Off</span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            <button class="settings-row embed-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${codeIcon}"/></svg></span>
                <span class="settings-label">do u wanna embed as well?</span>
                <span class="settings-value" style="display:none;"></span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </button>
            <button class="settings-row stats-row" type="button">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${statsIcon}"/></svg></span>
                <span class="settings-label">Stats for nerds</span>
                <span class="settings-value" style="display:none;"></span>
                <span class="settings-chevron" style="opacity: 0;"></span>
            </button>
            <a class="settings-row watch-row" href="/watch?v=${encodedVideoId}" target="_blank" rel="noopener noreferrer">
                <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${moreIcon}"/></svg></span>
                <span class="settings-label">Watch on Poke</span>
                <span class="settings-value" style="display:none;"></span>
                <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
            </a>
        `;

        const mobileMoreSettingsPanelHtml = isMobileMode ? `
            <div class="mobile-more-settings-panel" aria-hidden="true">
                <div class="mobile-more-settings-grabber-area">
                    <div class="mobile-more-settings-grabber"></div>
                </div>
                <div class="mobile-more-settings-header">
                    <button type="button" class="mobile-more-settings-back" aria-label="Back">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${backArrowIcon}"/></svg>
                    </button>
                    <span class="mobile-more-settings-title">More</span>
                </div>
                <button class="settings-row loop-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${loopIcon}"/></svg></span>
                    <span class="settings-label">Loop</span>
                    <span class="settings-value loop-value">Off</span>
                    <span class="settings-chevron" style="opacity: 0;"></span>
                </button>
                <button class="settings-row sleep-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${sleepIcon}"/></svg></span>
                    <span class="settings-label">Sleep timer</span>
                    <span class="settings-value sleep-value">Off</span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>
                <button class="settings-row audio-effects-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${audioEffectIcon}"/></svg></span>
                    <span class="settings-label">Audio effects</span>
                    <span class="settings-value audio-effects-value">${escapeHtml(getAudioEffectLabel(currentAudioEffect))}</span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>
                <button class="settings-row ambient-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ambientIcon}"/></svg></span>
                    <span class="settings-label">Ambient mode</span>
                    <span class="settings-value ambient-value">${initialAmbientEnabled ? 'On' : 'Off'}</span>
                    <span class="settings-chevron" style="opacity: 0;"></span>
                </button>
                <button class="settings-row stats-row no-chevron" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${statsIcon}"/></svg></span>
                    <span class="settings-label">Stats for nerds</span>
                </button>
            </div>
        ` : '';

        const controls = document.createElement('div');
        controls.className = 'custom-controls';
        controls.innerHTML = `
            ${isMobileMode ? '<div class="mobile-controls-scrim"></div>' : ''}
            ${topInfoHtml}
            ${moreVideosCloseHtml}
            <div class="toast-indicator"></div>
            ${isMobileMode ? `
            <div class="mobile-sheet-backdrop"></div>
            <div class="mobile-zoom-overlay" aria-hidden="true">
                <span class="mobile-zoom-status-text"></span>
                <span class="mobile-zoom-circle-live"></span>
            </div>
            <div class="sleep-ended-banner" role="dialog" aria-label="Sleep timer finished">
                <div class="sleep-ended-title">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${sleepIcon}"/></svg>
                    <span>Sleep timer ended</span>
                </div>
                <div class="sleep-ended-sub">Playback was paused automatically.</div>
                <div class="sleep-ended-actions">
                    <button type="button" class="sleep-extend-btn">+10 min</button>
                    <button type="button" class="sleep-dismiss-btn">Dismiss</button>
                </div>
            </div>` : ''}
            ${isMobileMode ? `
                <div class="mobile-lock-overlay" aria-hidden="true">
                    <button type="button" class="mobile-unlock-pill" aria-label="Tap to unlock screen">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${unlockIcon}"/></svg>
                        <span>Tap to unlock</span>
                    </button>
                </div>
                <div class="mobile-speed-pill" aria-hidden="true">
                    <span class="mobile-speed-pill-text">2x</span>
                    <svg class="mobile-speed-pill-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="${fastForwardIcon}"/>
                    </svg>
                </div>
                <div class="mobile-seek-feedback left" aria-hidden="true">
                    <div class="mobile-seek-arrows">«</div>
                    <div class="mobile-seek-label">10 seconds</div>
                </div>
                <div class="mobile-seek-feedback right" aria-hidden="true">
                    <div class="mobile-seek-arrows">»</div>
                    <div class="mobile-seek-label">10 seconds</div>
                </div>
            ` : ''}
            ${topRightGroupHtml}

            <div class="buffering-wrapper">
                <div class="buffering-spinner"></div>
            </div>

            <div class="settings-panel" aria-hidden="true">
                ${settingsPanelInnerHtml}
            </div>

            ${mobileMoreSettingsPanelHtml}

            <div class="quality-panel" aria-hidden="true">
                <div class="quality-grabber-area">
                    <div class="quality-panel-grabber"></div>
                </div>
                <div class="quality-header">
                    <span class="quality-header-title">Quality</span>
                </div>
                <div class="quality-list">
                    ${qualityOptionsHtml}
                </div>
            </div>

            ${isMobileMode ? `
            <div class="sleep-panel" aria-hidden="true">
                <div class="sleep-grabber-area">
                    <div class="sleep-panel-grabber"></div>
                </div>
                <div class="sleep-header">
                    <span class="sleep-header-title">Sleep timer</span>
                </div>
                <div class="sleep-list">
                    ${sleepOptionsHtml}
                </div>
            </div>` : ''}

            ${isMobileMode ? `
            <div class="audio-effects-panel" aria-hidden="true">
                <div class="audio-effects-grabber-area">
                    <div class="audio-effects-panel-grabber"></div>
                </div>
                <div class="audio-effects-header">
                    <span class="audio-effects-header-title">Audio effects</span>
                </div>
                <div class="audio-effects-list">
                    ${audioEffectsOptionsHtml}
                </div>
            </div>` : ''}

            <div class="subtitles-panel" aria-hidden="true">
                <div class="subtitles-grabber-area">
                    <div class="subtitles-panel-grabber"></div>
                </div>
                <div class="subtitles-header">
                    <span class="subtitles-header-title">${isMobileMode ? 'Captions' : 'Subtitles/CC'}</span>
                    <button class="subtitles-customize-btn" type="button">Options</button>
                </div>
                <div class="subtitles-list">
                    ${subtitlesListHtml}
                </div>
            </div>

            <div class="substyle-panel" aria-hidden="true">
                <div class="substyle-grabber-area">
                    <div class="substyle-panel-grabber"></div>
                </div>
                <div class="subtitles-header">
                    <span class="subtitles-header-title">Subtitle Options</span>
                </div>
                <div class="substyle-grid">
                    <div class="substyle-row">
                        <label>Font family</label>
                        <select class="substyle-font">
                            <option value="sans">Proportional Sans-Serif</option>
                            <option value="mono">Monospace Sans-Serif</option>
                            <option value="serif">Proportional Serif</option>
                            <option value="casual">Casual</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Font size</label>
                        <select class="substyle-size">
                            <option value="50">50%</option>
                            <option value="75">75%</option>
                            <option value="100">100%</option>
                            <option value="150">150%</option>
                            <option value="200">200%</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Font color</label>
                        <select class="substyle-color">
                            <option value="#ffffff">White</option>
                            <option value="#ffff00">Yellow</option>
                            <option value="#00ff00">Green</option>
                            <option value="#00ffff">Cyan</option>
                            <option value="#ff00ff">Magenta</option>
                            <option value="#ff4d4d">Red</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Background opacity</label>
                        <select class="substyle-bg">
                            <option value="0">0%</option>
                            <option value="0.25">25%</option>
                            <option value="0.5">50%</option>
                            <option value="0.75">75%</option>
                            <option value="1">100%</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Character edge</label>
                        <select class="substyle-edge">
                            <option value="none">None</option>
                            <option value="dropshadow">Drop shadow</option>
                            <option value="raised">Raised</option>
                            <option value="depressed">Depressed</option>
                            <option value="uniform">Uniform</option>
                        </select>
                    </div>
                </div>
                <div class="substyle-actions">
                    <button type="button" class="substyle-reset-btn">Reset</button>
                    <button type="button" class="substyle-done-btn">Done</button>
                </div>
            </div>

            <div class="speed-panel" aria-hidden="true">
                <div class="speed-grabber-area">
                    <div class="speed-panel-grabber"></div>
                </div>
                <div class="speed-panel-header">1.00x</div>
                <div class="speed-slider-container">
                    <button class="speed-btn speed-minus" type="button"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13H5v-2h14v2z"/></svg></button>
                    <input type="range" class="speed-slider-input" min="0.25" max="2" step="0.05" value="1">
                    <button class="speed-btn speed-plus" type="button"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg></button>
                </div>
                <div class="speed-presets-container">
                    <button class="speed-preset-btn" data-speed="0.5" type="button">0.5x</button>
                    <button class="speed-preset-btn is-active" data-speed="1" type="button">
                        <span class="val">1x</span>
                        <span class="lbl">Normal</span>
                    </button>
                    <button class="speed-preset-btn" data-speed="1.25" type="button">1.25x</button>
                    <button class="speed-preset-btn" data-speed="1.5" type="button">1.5x</button>
                    <button class="speed-preset-btn" data-speed="1.75" type="button">1.75x</button>
                    <button class="speed-preset-btn" data-speed="2" type="button">2x</button>
                </div>
            </div>

            ${!isMobileMode ? `
            <div class="embed-popup-container" aria-hidden="true">
                <button class="embed-popup-close" type="button" aria-label="Close">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="${closeIcon}"/></svg>
                </button>
                <div class="embed-left">
                    <div class="embed-popup-header">Customize</div>
                    <div class="embed-input-group">
                        <label>Width</label>
                        <input type="text" class="embed-width" value="560">
                        <span class="embed-error width-error" style="display:none; color:#ff4d4d; font-size:11px; margin-top:2px;">Numbers or % only</span>
                    </div>
                    <div class="embed-input-group">
                        <label>Height</label>
                        <input type="text" class="embed-height" value="315">
                        <span class="embed-error height-error" style="display:none; color:#ff4d4d; font-size:11px; margin-top:2px;">Numbers or % only</span>
                    </div>
                    <div class="embed-input-group">
                        <label>Border Radius (px) <span style="font-size: 10px; color: #888;">e.g. 16</span></label>
                        <input type="text" class="embed-br" value="16">
                        <span class="embed-error br-error" style="display:none; color:#ff4d4d; font-size:11px; margin-top:2px;">Numbers only</span>
                    </div>
                    <div class="embed-input-group">
                        <label>Force Quality</label>
                        <select class="embed-forcequality">
                            ${embedForceQualityOptionsHtml}
                        </select>
                    </div>
                </div>
                <div class="embed-right">
                    <div class="embed-popup-header">Embed Code</div>
                    <textarea class="embed-textarea-popup" readonly></textarea>
                    <button class="embed-btn embed-copy-btn" type="button" style="align-self: flex-end; margin-top: 8px;">Copy</button>
                </div>
            </div>` : ''}

            ${centerControlsHtml}

            <div class="bottom-area">
                ${desktopRecsDrawerHtml}
                <div class="controls-row-top">
                    <div class="time-chapter-group" style="display: flex; align-items: center; gap: 12px;">
                        <div class="time-display-pill time-display" title="Toggle time remaining">${isMobileMode ? '<span class="time-current">0:00</span><span class="time-total"> / 0:00</span>' : '0:00 / 0:00'}</div>
                        <div class="chapter-title" style="color: #fff; font-size: 14px; font-weight: 600; font-family: 'PokeTube Flex', Arial, sans-serif; text-shadow: 0 1px 3px rgba(0,0,0,0.8);"></div>
                    </div>
                    <div class="fs-group">
                        <button class="fs-circle-btn fs-btn" type="button" title="Fullscreen" aria-label="Fullscreen">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path class="fs-path" d="${isMobileMode ? mobileFsEnterIcon : fullscreenIcon}"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="progress-container" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                    <div class="progress-buffer"></div>
                    <div class="progress-fill"></div>
                    <div class="progress-thumb"></div>
                    ${isMobileMode ? '<div class="scrub-preview-pill">0:00</div>' : ''}
                </div>

                ${bottomControlsRowHtml}
            </div>

            ${mobileMoreSheetHtml}
            ${mobileDescOverlayHtml}
        `;

        wrapper.appendChild(audio);
        wrapper.appendChild(video);
        wrapper.appendChild(subtitleOverlay);
        wrapper.appendChild(endOverlay);
        wrapper.appendChild(statsOverlayWrapper);
        wrapper.appendChild(controls);

        if (isMobileMode && !isStandaloneMobile && (rawDislikeCount === undefined || rawDislikeCount === null) && videoId) {
            const votesEndpoint = ['https://return', 'you', 'tube', 'dislikeapi.com/votes?videoId='].join('');
            fetch(votesEndpoint + encodeURIComponent(videoId))
                .then(r => r.ok ? r.json() : null)
                .then(data => {
                    if (!data) return;
                    if (data.dislikes !== undefined && data.dislikes !== null) {
                        const dEl = controls.querySelector('.mobile-stat-dislikes');
                        if (dEl) dEl.textContent = formatCompactCount(data.dislikes);
                    }
                    if ((invMeta.likeCount === undefined || invMeta.likeCount === null) && data.likes !== undefined) {
                        const lEl = controls.querySelector('.mobile-stat-likes');
                        if (lEl) lEl.textContent = formatCompactCount(data.likes);
                        const dlEl = controls.querySelector('.mobile-desc-likes-val');
                        if (dlEl) dlEl.textContent = formatDescLikesCount(data.likes);
                    }
                })
                .catch(() => {});
        }

        const topVideoInfo = controls.querySelector('.top-video-info');
        const mobileFsCollapseBtn = controls.querySelector('.mobile-fs-collapse-btn');
        const topRightGroup = controls.querySelector('.top-right-group');
        const mobileZoomBadge = controls.querySelector('.mobile-zoom-badge');
        const mobileZoomOverlay = controls.querySelector('.mobile-zoom-overlay');
        const mobileZoomStatusText = controls.querySelector('.mobile-zoom-status-text');
        const mobileZoomCircleLive = controls.querySelector('.mobile-zoom-circle-live');
        const mobileSheetBackdrop = controls.querySelector('.mobile-sheet-backdrop');
        const bottomArea = controls.querySelector('.bottom-area');
        const controlsRowTop = controls.querySelector('.controls-row-top');
        const controlsRowBottom = controls.querySelector('.controls-row-bottom');
        const moreVideosCloseBtn = controls.querySelector('.more-videos-close-btn');
        const mobileCenterControls = controls.querySelector('.mobile-center-controls');
        const mobilePrevBtn = controls.querySelector('.mobile-prev-btn');
        const mobileNextBtn = controls.querySelector('.mobile-next-btn');
        const scrubPreviewPill = controls.querySelector('.scrub-preview-pill');
        const mobileSpeedPill = controls.querySelector('.mobile-speed-pill');
        const seekFeedbackLeft = controls.querySelector('.mobile-seek-feedback.left');
        const seekFeedbackRight = controls.querySelector('.mobile-seek-feedback.right');
        const mobileLockOverlay = controls.querySelector('.mobile-lock-overlay');
        const mobileUnlockPill = controls.querySelector('.mobile-unlock-pill');
        const sleepEndedBanner = controls.querySelector('.sleep-ended-banner');
        const sleepExtendBtn = controls.querySelector('.sleep-extend-btn');
        const sleepDismissBtn = controls.querySelector('.sleep-dismiss-btn');

        const mobileMorePill = controls.querySelector('.mobile-more-pill');
        const mobileMoreBackdrop = controls.querySelector('.mobile-more-backdrop');
        const mobileMoreSheet = controls.querySelector('.mobile-more-sheet');
        const mobileMoreCloseBtn = controls.querySelector('.mobile-more-close');
        const mobileMoreChips = controls.querySelectorAll('.mobile-more-chip');
        const mobileStatsPill = controls.querySelector('.mobile-stats-pill');

        const mobileDescOverlay = controls.querySelector('.mobile-desc-overlay');
        const mobileDescBackdrop = controls.querySelector('.mobile-desc-backdrop');
        const mobileDescPanel = controls.querySelector('.mobile-desc-panel');
        const mobileDescGrabber = controls.querySelector('.mobile-desc-grabber-area');
        const mobileDescHeader = controls.querySelector('.mobile-desc-header');
        const mobileDescClose = controls.querySelector('.mobile-desc-close');
        const mobileDescCard = controls.querySelector('.mobile-desc-card');
        const mobileDescBody = controls.querySelector('.mobile-desc-body');
        const mobileDescMoreBtn = controls.querySelector('.mobile-desc-more-btn');

        const playPauseBtn = controls.querySelector('.play-pause-btn');
        const playPausePathEl = controls.querySelector('.play-pause-path');
        const muteBtn = controls.querySelector('.mute-btn');
        const mutePathEl = controls.querySelector('.mute-path');
        const volGroup = controls.querySelector('.vol-group');
        const volSliderBg = controls.querySelector('.volume-slider-bg');
        const volFill = controls.querySelector('.volume-slider-fill');
        const volThumb = controls.querySelector('.volume-slider-thumb');
        const fsBtn = controls.querySelector('.fs-btn');
        const fsPathEl = controls.querySelector('.fs-path');
        const autoplayBtn = controls.querySelector('.autoplay-btn');
        const autoplayTrack = controls.querySelector('.autoplay-switch-track');
        const autoplayThumb = controls.querySelector('.autoplay-switch-thumb');
        const autoplaySvg = controls.querySelector('.autoplay-switch-svg');
        const autoplayPath = controls.querySelector('.autoplay-switch-path');
        const ccBtn = controls.querySelector('.cc-btn');
        const progressContainer = controls.querySelector('.progress-container');
        const progressBuffer = controls.querySelector('.progress-buffer');
        const progressFill = controls.querySelector('.progress-fill');
        const progressThumb = controls.querySelector('.progress-thumb');
        const timeDisplay = controls.querySelector('.time-display');
        const timeCurrentEl = controls.querySelector('.time-current');
        const timeTotalEl = controls.querySelector('.time-total');
        const bufferingWrapper = controls.querySelector('.buffering-wrapper');
        const moreVideosDrawer = controls.querySelector('.more-videos-drawer');
        const toastEl = controls.querySelector('.toast-indicator');

        function syncTopTitleBounds() {
            if (!topVideoInfo || !topRightGroup) return;
            const trRect = topRightGroup.getBoundingClientRect();
            const cRect = controls.getBoundingClientRect();
            if (trRect.width > 0 && cRect.width > 0) {
                const occupiedRight = Math.max(0, cRect.right - trRect.left);
                const padRight = Math.ceil(occupiedRight + 16);
                topVideoInfo.style.setProperty('padding-right', padRight + 'px', 'important');
            }
        }

        if (topRightGroup && typeof window.ResizeObserver === 'function') {
            topRightResizeObserver = new ResizeObserver(syncTopTitleBounds);
            topRightResizeObserver.observe(topRightGroup);
        }
        window.addEventListener('resize', syncTopTitleBounds, { passive: true });
        requestAnimationFrame(syncTopTitleBounds);

        if (progressContainer) {
            progressContainer.style.touchAction = 'none';
            progressContainer.style.userSelect = 'none';
            progressContainer.style.webkitUserSelect = 'none';
        }

        if (mobileStatsPill) {
            mobileStatsPill.addEventListener('pointerdown', (evt) => evt.stopPropagation());
            mobileStatsPill.addEventListener('click', (evt) => evt.stopPropagation());
        }

        const settingsBtn = controls.querySelector('.settings-btn');
        const settingsPanel = controls.querySelector('.settings-panel');
        const settingsGrabberArea = controls.querySelector('.settings-grabber-area');

        const mobileMoreSettingsRow = controls.querySelector('.mobile-more-settings-row');
        const mobileMoreSettingsPanel = controls.querySelector('.mobile-more-settings-panel');
        const mobileMoreSettingsGrabberArea = controls.querySelector('.mobile-more-settings-grabber-area');
        const mobileMoreSettingsBackBtn = controls.querySelector('.mobile-more-settings-back');

        const qualityRow = controls.querySelector('.quality-row');
        const qualityPanel = controls.querySelector('.quality-panel');
        const qualityGrabberArea = controls.querySelector('.quality-grabber-area');
        const qualityValueEl = controls.querySelector('.quality-value');
        const qualityListItems = controls.querySelectorAll('.quality-list-item');

        const sleepRow = controls.querySelector('.sleep-row');
        const sleepValueEl = controls.querySelector('.sleep-value');
        const sleepPanel = controls.querySelector('.sleep-panel');
        const sleepGrabberArea = controls.querySelector('.sleep-grabber-area');
        const sleepListItems = controls.querySelectorAll('.sleep-list-item');

        const audioEffectsRow = controls.querySelector('.audio-effects-row');
        const audioEffectsValueEl = controls.querySelector('.audio-effects-value');
        const audioEffectsPanel = controls.querySelector('.audio-effects-panel');
        const audioEffectsGrabberArea = controls.querySelector('.audio-effects-grabber-area');
        const audioEffectItems = controls.querySelectorAll('.audio-effect-item');

        const lockRow = controls.querySelector('.lock-row');

        const subtitlesRow = controls.querySelector('.subtitles-row');
        const subtitlesPanel = controls.querySelector('.subtitles-panel');
        const subtitlesGrabberArea = controls.querySelector('.subtitles-grabber-area');
        const subtitleListItems = controls.querySelectorAll('.subtitle-list-item');
        const subtitlesCustomizeBtn = controls.querySelector('.subtitles-customize-btn');

        const substylePanel = controls.querySelector('.substyle-panel');
        const substyleGrabberArea = controls.querySelector('.substyle-grabber-area');
        const substyleFontSel = controls.querySelector('.substyle-font');
        const substyleSizeSel = controls.querySelector('.substyle-size');
        const substyleColorSel = controls.querySelector('.substyle-color');
        const substyleBgSel = controls.querySelector('.substyle-bg');
        const substyleEdgeSel = controls.querySelector('.substyle-edge');
        const substyleResetBtn = controls.querySelector('.substyle-reset-btn');
        const substyleDoneBtn = controls.querySelector('.substyle-done-btn');

        const speedRow = controls.querySelector('.speed-row');
        const speedValue = controls.querySelector('.speed-value');
        const speedPanel = controls.querySelector('.speed-panel');
        const speedGrabberArea = controls.querySelector('.speed-grabber-area');
        const speedHeader = controls.querySelector('.speed-panel-header');
        const speedSlider = controls.querySelector('.speed-slider-input');
        const speedMinus = controls.querySelector('.speed-minus');
        const speedPlus = controls.querySelector('.speed-plus');
        const speedPresets = controls.querySelectorAll('.speed-preset-btn');

        const loopRow = controls.querySelector('.loop-row');
        const loopValue = controls.querySelector('.loop-value');

        const ambientRow = controls.querySelector('.ambient-row');
        const ambientValueEl = controls.querySelector('.ambient-value');

        const embedPanel = controls.querySelector('.embed-popup-container');
        const embedRow = controls.querySelector('.embed-row');
        const embedWidth = controls.querySelector('.embed-width');
        const embedHeight = controls.querySelector('.embed-height');
        const embedBR = controls.querySelector('.embed-br');
        const embedForceQuality = controls.querySelector('.embed-forcequality');
        const embedText = controls.querySelector('.embed-textarea-popup');
        const embedCopyBtn = controls.querySelector('.embed-copy-btn');
        const embedClose = controls.querySelector('.embed-popup-close');

        const statsRow = controls.querySelector('.stats-row');
        const statsOverlay = wrapper.querySelector('.stats-overlay');
        const statsClose = wrapper.querySelector('.stats-close');
        const statsValVid = statsOverlay.querySelector('.stats-val-vid');
        const statsValViewport = statsOverlay.querySelector('.stats-val-viewport');
        const statsValRes = statsOverlay.querySelector('.stats-val-res');
        const statsValVol = statsOverlay.querySelector('.stats-val-vol');
        const statsValCodecs = statsOverlay.querySelector('.stats-val-codecs');
        const statsValColor = statsOverlay.querySelector('.stats-val-color');
        const statsValConn = statsOverlay.querySelector('.stats-val-conn');
        const statsValNet = statsOverlay.querySelector('.stats-val-net');
        const statsValBuf = statsOverlay.querySelector('.stats-val-buf');
        const statsValMystery = statsOverlay.querySelector('.stats-val-mystery');
        const statsValDate = statsOverlay.querySelector('.stats-val-date');
        const statsCanvasConn = statsOverlay.querySelector('.stats-graph-conn');
        const statsCanvasNet = statsOverlay.querySelector('.stats-graph-net');
        const statsCanvasBuf = statsOverlay.querySelector('.stats-graph-buf');

        const restartBtn = endOverlay.querySelector('.restart-btn');
        const linkBtn = controls.querySelector('.link-btn');
        const moreVideosBtn = controls.querySelector('.more-videos-pill');

        function runInternal(action) {
            state.internalDepth++;
            try {
                return action();
            } finally {
                state.internalDepth--;
            }
        }

        function markInternalPause(ms = 180) {
            internalPauseUntil = Math.max(internalPauseUntil, compat.now() + ms);
        }

        function clearPostRateSyncTimer() {
            if (state.postRateSyncTimer) {
                clearTimeout(state.postRateSyncTimer);
                state.postRateSyncTimer = 0;
            }
        }

        function pauseVideoOnly() {
            runInternal(function() {
                if (!nativeGetVPaused()) {
                    markInternalPause();
                    try { nativeVideoPause(); } catch (_) {}
                }
            });
        }

        function pauseAudioOnly() {
            state.audioStarting = false;
            runInternal(function() {
                if (!nativeGetAPaused()) {
                    markInternalPause();
                    try { nativeAudioPause(); } catch (_) {}
                }
            });
        }

        function isInPiP() {
            return Boolean(
                document.pictureInPictureElement === video ||
                video.webkitPresentationMode === 'picture-in-picture'
            );
        }

        function isEffectivelyHidden() {
            return Boolean(state.hidden && !isInPiP());
        }

        function canAllowBackgroundAudio() {
            return Boolean(isDualPlaying && state.wantPlaying && (state.hasStartedPlayback || state.hasUserGesture));
        }

        function canPlayBackgroundAudioOnly() {
            return Boolean(isDualPlaying && isEffectivelyHidden() && (state.bgAudioAllowed || canAllowBackgroundAudio()));
        }

        function getAuthoritativeDuration() {
            const vDur = nativeGetVDur();
            const aDur = isDualPlaying ? nativeGetADur() : NaN;
            const hasV = typeof vDur === 'number' && !isNaN(vDur) && isFinite(vDur) && vDur > 0;
            const hasA = typeof aDur === 'number' && !isNaN(aDur) && isFinite(aDur) && aDur > 0;
            if (hasV && hasA) {
                state.savedDuration = Math.max(vDur, aDur);
                lastKnownDuration = state.savedDuration;
                return state.savedDuration;
            }
            if (hasV) {
                state.savedDuration = vDur;
                lastKnownDuration = vDur;
                return vDur;
            }
            if (hasA) {
                state.savedDuration = aDur;
                lastKnownDuration = aDur;
                return aDur;
            }
            return state.savedDuration > 0 ? state.savedDuration : (lastKnownDuration > 0 ? lastKnownDuration : 0);
        }

        function getDuration() {
            return getAuthoritativeDuration();
        }

        function isLongVideo() {
            const dur = getAuthoritativeDuration() || 0;
            return Boolean(dur && isFinite(dur) && dur >= syncConfig.longVideoThresholdSec);
        }

        function isUltraLongVideo() {
            const dur = getAuthoritativeDuration() || 0;
            return Boolean(dur && isFinite(dur) && dur >= syncConfig.ultraLongVideoThresholdSec);
        }

        function isHighResVideo() {
            const vw = video.videoWidth || 0;
            const vh = video.videoHeight || 0;
            if (vw >= 1920 || vh >= 1080) return true;
            return activeQualityObj && activeQualityObj.qualityNum >= 1080;
        }

        function isHeavyStream() {
            return isHighResVideo() || isLongVideo();
        }

        function getMinPlayBuffer() {
            if (isHighResVideo()) return syncConfig.highResMinPlayBuffer;
            if (!state.hasStartedPlayback && !state.buffering) {
                return syncConfig.minPlayBuffer;
            }
            if (isUltraLongVideo()) return syncConfig.ultraLongMinPlayBuffer;
            if (isLongVideo()) return syncConfig.longMinPlayBuffer;
            return syncConfig.minPlayBuffer;
        }

        function getMinResumeBuffer() {
            let base = syncConfig.minResumeBuffer;
            if (isUltraLongVideo()) base = syncConfig.ultraLongMinResumeBuffer;
            else if (isHighResVideo()) base = syncConfig.highResMinResumeBuffer;
            else if (isLongVideo()) base = syncConfig.longMinResumeBuffer;
            const rateScale = Math.min(1.4, Math.max(1, getTargetPlaybackRate() * 0.7));
            return base * rateScale;
        }

        function getRequiredAudioBuffer(baseLead) {
            return Math.min(baseLead, 0.65);
        }

        function getSeekTimeout() {
            if (isHighResVideo()) return syncConfig.highResSeekTimeoutMs;
            if (isLongVideo()) return syncConfig.longSeekTimeoutMs;
            return syncConfig.seekTimeoutMs;
        }

        function getTargetPlaybackRate() {
            return isHolding2x ? 2 : currentPlaybackRate;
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

        function canAcceptLiveAudioAdvance(aCur) {
            if (typeof aCur !== 'number' || isNaN(aCur) || !isFinite(aCur) || aCur <= 0.02) return false;
            if (state.userSeeking || audio.seeking) return false;
            const sinceSeekMs = compat.now() - state.lastSeekAt;
            if (sinceSeekMs < 2000) {
                const curRate = Math.max(1, Number(getTargetPlaybackRate()) || 1);
                const maxAllowedFromSeek = ((sinceSeekMs / 1000) * curRate * 2.0) + 2.0;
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
            const cur = isVideo ? nativeGetVTime() : nativeGetATime();
            const rawDur = isVideo ? nativeGetVDur() : nativeGetADur();
            const authDur = getAuthoritativeDuration() || 0;
            const dur = (typeof rawDur === 'number' && !isNaN(rawDur) && isFinite(rawDur) && rawDur > 0) ? rawDur : authDur;
            if (!dur || !isFinite(dur) || dur <= 0) return false;
            if (dur - cur <= syncConfig.endTolerance) return true;
            if (dur - cur <= 2.2 && bufferMonitor.aheadAt(media, cur) + cur >= dur - 0.3) return true;
            return false;
        }

        function isPlaybackCompleted() {
            if (state.userSeeking) return false;
            if (state.endedCompleted) return true;
            const vEnded = nativeGetVEnded();
            if (!isDualPlaying) return vEnded;
            const aEnded = Boolean(audio.ended);
            if (canPlayBackgroundAudioOnly()) {
                return aEnded;
            }
            return vEnded && aEnded;
        }

        function getMasterAnchorTime() {
            if (isScrubbing && state.scrubTargetTime !== null) return state.scrubTargetTime;
            if (state.userSeeking) return state.seekTarget;
            if (state.endedCompleted && state.endedAtTime > 0) return state.endedAtTime;
            if (!isDualPlaying) {
                const vOnly = nativeGetVTime();
                if (typeof vOnly === 'number' && !isNaN(vOnly) && isFinite(vOnly)) {
                    if (vOnly > 0.02 || (!video.seeking && video.readyState >= 1)) {
                        state.savedMasterTime = vOnly;
                        return vOnly;
                    }
                }
                return state.savedMasterTime || 0;
            }
            const aCur = nativeGetATime();
            const vCur = nativeGetVTime();
            if (audio.ended && !nativeGetVEnded() && !isEffectivelyHidden() && typeof vCur === 'number' && !isNaN(vCur) && isFinite(vCur)) {
                const tailCur = Math.max(aCur || 0, vCur);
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
                if (!audio.seeking && audio.readyState >= 1 && state.savedMasterTime < 0.25 && compat.now() - state.lastSeekAt >= 1400) {
                    return aCur;
                }
            }
            if (state.savedMasterTime > 0.02 || compat.now() - state.lastSeekAt < 1400) {
                return state.savedMasterTime;
            }
            return (typeof aCur === 'number' && !isNaN(aCur)) ? aCur : (vCur || 0);
        }

        function getCurrentTime() {
            if (isScrubbing && state.scrubTargetTime !== null) return state.scrubTargetTime;
            if (state.buffering && state.frozenDisplayTime >= 0 && state.bufferStartTime > 0) return state.frozenDisplayTime;
            return getMasterAnchorTime();
        }

        function getPrimaryMedia() {
            return isDualPlaying ? audio : video;
        }

        function isVideoReadyForBackground(targetTime) {
            if (!isDualPlaying) return true;
            if (state.isRetrying || video.error) return false;
            if (video.seeking) return false;
            if (nativeGetVEnded()) return true;
            if (video.readyState < 2) return false;
            if (!video.buffered || video.buffered.length === 0) return false;
            const vCur = nativeGetVTime() || 0;
            const checkTime = targetTime !== undefined ? targetTime : (state.userSeeking ? state.seekTarget : getMasterAnchorTime());
            if (bufferMonitor.isNearEnd(video, checkTime)) {
                return Math.abs(vCur - checkTime) <= 0.5 || bufferMonitor.isTimeBuffered(video, checkTime, 0.05);
            }
            if (video.readyState < 3) return false;
            const neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
            return bufferMonitor.aheadAt(video, checkTime) >= neededLead;
        }

        function clearPendingWait() {
            if (state.cancelSeekWait) {
                const cancel = state.cancelSeekWait;
                state.cancelSeekWait = null;
                cancel();
            }
        }

        function clearWatchdog() {
            if (!state.watchdogTimer) return;
            clearTimeout(state.watchdogTimer);
            state.watchdogTimer = 0;
        }

        function cancelVideoHold() {
            state.holdingVideoForSync = false;
            if (state.holdTimer) {
                clearTimeout(state.holdTimer);
                state.holdTimer = 0;
            }
        }

        function cancelWakeSync() {
            state.wakeSyncing = false;
            if (state.cancelWakeSync) {
                const cancel = state.cancelWakeSync;
                state.cancelWakeSync = null;
                cancel();
            }
        }

        function clearWakeFrameCheck() {
            if (state.wakeFrameTimer) {
                clearTimeout(state.wakeFrameTimer);
                state.wakeFrameTimer = 0;
            }
        }

        function stopBackgroundVideoWarming(forceMetadata) {
            state.bgWarmingVideo = false;
            state.bgShadowSeeking = false;
            state.bgWarmStartAt = 0;
            if (forceMetadata && isDualPlaying && isEffectivelyHidden() && (state.bgAudioAllowed || !state.wantPlaying)) {
                video.preload = 'metadata';
            }
        }

        function getBackgroundBufferPolicy() {
            if (!isDualPlaying || state.isRetrying || video.error) return null;
            const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (navConn) {
                if (navConn.saveData) return null;
                if (navConn.effectiveType === 'slow-2g' || navConn.effectiveType === '2g') return null;
            }
            const vw = video.videoWidth || 0;
            const vh = video.videoHeight || 0;
            const qNum = activeQualityObj ? activeQualityObj.qualityNum : 0;
            const is4K = Boolean(vw >= 3840 || vh >= 2160 || qNum >= 2160);
            const is1440 = Boolean(!is4K && (vw >= 2560 || vh >= 1440 || qNum >= 1440));
            const is1080 = Boolean(!is4K && !is1440 && (vw >= 1920 || vh >= 1080 || qNum >= 1080));

            const devMem = (typeof navigator.deviceMemory === 'number' && isFinite(navigator.deviceMemory) && navigator.deviceMemory > 0) ? navigator.deviceMemory : 0;
            const hwCores = (typeof navigator.hardwareConcurrency === 'number' && isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency > 0) ? navigator.hardwareConcurrency : 0;
            const perfMem = window.performance && window.performance.memory;
            if (perfMem && perfMem.jsHeapSizeLimit > 0 && perfMem.usedJSHeapSize > 0) {
                const heapRatio = perfMem.usedJSHeapSize / perfMem.jsHeapSizeLimit;
                const freeHeapMb = (perfMem.jsHeapSizeLimit - perfMem.usedJSHeapSize) / 1048576;
                if (heapRatio >= 0.85 || freeHeapMb < 96) return null;
            }
            if (devMem > 0 && devMem < 2) return null;
            if (hwCores > 0 && hwCores < 2) return null;

            const rate = Math.max(0.5, Math.min(2, Number(getTargetPlaybackRate()) || 1));
            return {
                triggerLead: (is4K || is1440 ? 2.2 : 2.6) * rate,
                stopLead: (is4K || is1440 ? 4.2 : (is1080 ? 5.0 : 5.8)) * rate,
                cooldownMs: is4K || is1440 ? 2800 : (is1080 ? 2400 : 2000),
                maxWarmMs: is4K || is1440 ? 4500 : 5000,
                rate: rate
            };
        }

        function maintainHiddenVideoBuffer(now, forceCheck) {
            if (!isDualPlaying || !isEffectivelyHidden()) {
                if (state.bgWarmingVideo || state.bgShadowSeeking) {
                    stopBackgroundVideoWarming(false);
                }
                return;
            }
            if (!state.bgAudioAllowed) return;
            if (!forceCheck && now - state.lastBgBufferCheckAt < 350) return;
            state.lastBgBufferCheckAt = now;

            if (!state.wantPlaying || state.userSeeking || audio.seeking || state.endedCompleted || audio.ended || isPlaybackCompleted() || state.launchingPlay) {
                stopBackgroundVideoWarming(true);
                return;
            }

            const policy = getBackgroundBufferPolicy();
            if (!policy) {
                stopBackgroundVideoWarming(true);
                return;
            }

            if (nativeGetAPaused() || state.pendingBackgroundAutoplay || state.audioStarting) {
                stopBackgroundVideoWarming(true);
                return;
            }

            const liveAudio = nativeGetATime() || 0;
            const dur = getAuthoritativeDuration() || 0;
            if (isStreamNearItsEnd(audio, false) || (dur > 0 && isFinite(dur) && dur - liveAudio <= 2.5)) {
                stopBackgroundVideoWarming(true);
                return;
            }

            if (audio.readyState < 3 || bufferMonitor.aheadAt(audio, liveAudio) < 2.5 || state.buffering) {
                stopBackgroundVideoWarming(true);
                return;
            }

            const vAheadAtAudio = bufferMonitor.aheadAt(video, liveAudio);

            if (state.bgWarmingVideo) {
                const warmElapsed = now - state.bgWarmStartAt;
                const vWarmCur = nativeGetVTime() || 0;
                if ((!video.seeking && video.readyState >= 2 && vAheadAtAudio >= policy.stopLead) ||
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
                    if (video.preload !== 'auto') video.preload = 'auto';
                    if (video.readyState === 0 && video.networkState === 0) {
                        try { video.load(); } catch (_) {}
                    }
                    if (Math.abs(liveAudio - vWarmCur) > 1.0) {
                        let reDest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
                        if (dur > 0 && isFinite(dur) && reDest >= dur - 0.5) reDest = Math.max(0, dur - 0.5);
                        state.lastBgNudgeAt = now;
                        state.bgShadowSeeking = true;
                        setVideoTimeInternally(reDest);
                    }
                }
                return;
            }

            const vCur = nativeGetVTime() || 0;
            if (vAheadAtAudio >= policy.triggerLead) {
                if (video.preload !== 'metadata') video.preload = 'metadata';
                if ((liveAudio - vCur >= 3.5 || vCur - liveAudio > 1.5) && vAheadAtAudio >= policy.triggerLead + 0.6 && (now - state.lastBgNudgeAt) >= 2500) {
                    let pinDest = liveAudio + Math.min(0.35, 0.15 * policy.rate);
                    if (dur > 0 && isFinite(dur) && pinDest >= dur - 0.5) pinDest = Math.max(0, dur - 0.5);
                    state.lastBgNudgeAt = now;
                    state.bgShadowSeeking = true;
                    setVideoTimeInternally(pinDest);
                }
                return;
            }

            if (video.seeking && (now - state.lastBgNudgeAt) < policy.cooldownMs) return;
            if ((now - state.lastBgNudgeAt) < policy.cooldownMs && vAheadAtAudio >= 0.8) return;

            if (video.readyState === 0 && video.networkState === 0) {
                try { video.load(); } catch (_) {}
            }

            let dest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
            if (dur > 0 && isFinite(dur) && dest >= dur - 0.5) dest = Math.max(0, dur - 0.5);

            state.lastBgNudgeAt = now;
            state.bgWarmingVideo = true;
            state.bgWarmStartAt = now;
            video.preload = 'auto';
            pauseVideoOnly();
            if (Math.abs((nativeGetVTime() || 0) - dest) > 0.15) {
                state.bgShadowSeeking = true;
                setVideoTimeInternally(dest);
            }
        }

        function reprimeEvictedVideo(targetTime, force) {
            if (state.isRetrying || video.error) return;
            if (video.networkState === 3) return;
            const now = compat.now();
            if (now - state.lastLoadStartedAt < 1200 && video.networkState === 2) return;
            if (!force && now - state.reprimingVideoAt < 1800) return;
            state.reprimingVideoAt = now;
            state.internalVSeekUntil = now + 2000;
            const seekDest = Math.max(0, Number(targetTime !== undefined ? targetTime : getMasterAnchorTime()) || 0);
            runInternal(function() {
                if (state.reprimeMetaHandler) {
                    video.removeEventListener('loadedmetadata', state.reprimeMetaHandler, false);
                    video.removeEventListener('loadeddata', state.reprimeMetaHandler, false);
                    video.removeEventListener('canplay', state.reprimeMetaHandler, false);
                    state.reprimeMetaHandler = null;
                }
                if (!canPlayBackgroundAudioOnly()) {
                    video.preload = 'auto';
                }
                try {
                    if (video.networkState === 0 || (video.readyState === 0 && force && video.networkState !== 2 && !video.seeking)) {
                        video.load();
                    }
                } catch (_) {}
                const onMeta = function() {
                    video.removeEventListener('loadedmetadata', onMeta, false);
                    video.removeEventListener('loadeddata', onMeta, false);
                    video.removeEventListener('canplay', onMeta, false);
                    if (state.reprimeMetaHandler === onMeta) state.reprimeMetaHandler = null;
                    if (state.isRetrying) return;
                    if (state.userSeeking) {
                        setVideoTimeInternally(state.seekTarget);
                        completeUserSeek();
                        return;
                    }
                    const latestTarget = (isDualPlaying && !nativeGetAPaused() && nativeGetATime() > 0.05) ? nativeGetATime() : (getMasterAnchorTime() || seekDest);
                    if (!state.wantPlaying) {
                        if (latestTarget > 0.05) setVideoTimeInternally(latestTarget);
                        return;
                    }
                    if (canPlayBackgroundAudioOnly()) return;
                    if (isEffectivelyHidden()) {
                        if (latestTarget > 0.05 && Math.abs(nativeGetVTime() - latestTarget) > 0.05) {
                            setVideoTimeInternally(latestTarget);
                        }
                        syncPlaybackState();
                        return;
                    }
                    if (isDualPlaying && !nativeGetAPaused() && !state.audioStarting) {
                        resyncVideoToLiveAudioOnWake(0);
                    } else if (latestTarget > 0.05 && Math.abs(nativeGetVTime() - latestTarget) > 0.05) {
                        seekVideoAndWait(latestTarget, function() {
                            syncPlaybackState();
                        });
                    } else {
                        syncPlaybackState();
                    }
                };
                if (video.readyState >= 1) {
                    onMeta();
                } else {
                    state.reprimeMetaHandler = onMeta;
                    video.addEventListener('loadedmetadata', onMeta, false);
                    video.addEventListener('loadeddata', onMeta, false);
                    video.addEventListener('canplay', onMeta, false);
                }
            });
        }

        function setVideoTimeInternally(seconds) {
            if (state.isRetrying) return;
            const dur = getAuthoritativeDuration() || 0;
            let dest = Math.max(0, Number(seconds) || 0);
            if (dur > 0 && isFinite(dur) && dest > dur) {
                dest = Math.max(0, dur - 0.05);
            }
            state.internalVideoSeeking = true;
            state.internalVSeekUntil = compat.now() + 1400;
            state.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            runInternal(function() {
                if (video.readyState === 0 && dest > 0.05 && !canPlayBackgroundAudioOnly()) {
                    reprimeEvictedVideo(dest, true);
                    return;
                }
                try { nativeSetVTime(dest); } catch (_) {}
            });
        }

        function setAudioTimeInternally(seconds) {
            if (!isDualPlaying) return;
            const dur = getAuthoritativeDuration() || 0;
            let dest = Math.max(0, Number(seconds) || 0);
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

        function seekVideoAndWait(targetSeconds, callback) {
            clearWatchdog();
            clearPendingWait();
            if (state.isRetrying) return;
            const dest = Math.max(0, Number(targetSeconds) || 0);
            if (video.readyState === 0 && !canPlayBackgroundAudioOnly()) {
                reprimeEvictedVideo(dest, true);
                return;
            }
            setVideoTimeInternally(dest);
            state.cancelSeekWait = compat.onSeekSettled(video, function() {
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
            const dest = Math.max(0, Number(targetSeconds) || 0);
            setAudioTimeInternally(dest);
            state.cancelSeekWait = compat.onSeekSettled(audio, function() {
                state.cancelSeekWait = null;
                state.internalAudioSeeking = false;
                callback();
            }, getSeekTimeout(), nativeGetATime, dest);
        }

        function waitVideoSettled(callback) {
            return compat.onSeekSettled(video, callback, getSeekTimeout(), nativeGetVTime);
        }

        function waitAudioSettled(callback) {
            return compat.onSeekSettled(audio, callback, getSeekTimeout(), nativeGetATime);
        }

        function enforceRateAndVolume(force) {
            const baseRate = getTargetPlaybackRate();
            if (Math.abs(video.playbackRate - baseRate) > 0.004) {
                try { video.playbackRate = baseRate; } catch (_) {}
            }
            if (Math.abs(video.defaultPlaybackRate - baseRate) > 0.004) {
                try { video.defaultPlaybackRate = baseRate; } catch (_) {}
            }
            if (isDualPlaying) {
                if (Math.abs(audio.playbackRate - baseRate) > 0.004) {
                    try { audio.playbackRate = baseRate; } catch (_) {}
                }
                if (Math.abs(audio.defaultPlaybackRate - baseRate) > 0.004) {
                    try { audio.defaultPlaybackRate = baseRate; } catch (_) {}
                }
            }
            const fallbackScale = (isMobileMode && audioFxFailed && currentAudioEffect === 'whisper') ? 0.025 : 1;
            const appliedVol = Math.max(0, Math.min(1, lastVolume * fallbackScale));
            if (isDualPlaying) {
                if (Math.abs(audio.volume - appliedVol) > 0.0005) audio.volume = appliedVol;
                const shouldMute = (lastVolume === 0);
                if (audio.muted !== shouldMute) audio.muted = shouldMute;
                if (!video.muted) video.muted = true;
                if (video.volume !== 0) video.volume = 0;
            } else {
                if (Math.abs(video.volume - appliedVol) > 0.0005) video.volume = appliedVol;
                const shouldMute = (lastVolume === 0);
                if (video.muted !== shouldMute) video.muted = shouldMute;
                if (!audio.muted) audio.muted = true;
                if (audio.volume !== 0) audio.volume = 0;
            }
            if (force || lastAudioGateDual !== isDualPlaying) {
                syncAudioFxGates(Boolean(force));
            }
        }

        function setMediaVolume(val) {
            lastVolume = Math.max(0, Math.min(1, val));
            enforceRateAndVolume(false);
            updateVolumeUI();
        }

        function updateVolumeUI() {
            const effectiveVolume = lastVolume;
            const pct = effectiveVolume * 100;
            if (volFill) volFill.style.height = pct + '%';
            if (volThumb) volThumb.style.bottom = pct + '%';
            if (mutePathEl) mutePathEl.setAttribute('d', effectiveVolume <= 0 ? muteIcon : volIcon);
        }

        function setPlaybackRate(r, updateState = true) {
            const clamped = Math.max(0.25, Math.min(2, Math.round(Number(r) * 20) / 20));
            const prevApplied = lastAppliedRate;
            if (updateState) currentPlaybackRate = clamped;
            clearPostRateSyncTimer();

            if (isDualPlaying) {
                if (Math.abs(audio.defaultPlaybackRate - clamped) > 0.004) {
                    try { audio.defaultPlaybackRate = clamped; } catch (_) {}
                }
                if (Math.abs(audio.playbackRate - clamped) > 0.004) {
                    try { audio.playbackRate = clamped; } catch (_) {}
                }
            }
            if (Math.abs(video.defaultPlaybackRate - clamped) > 0.004) {
                try { video.defaultPlaybackRate = clamped; } catch (_) {}
            }
            if (Math.abs(video.playbackRate - clamped) > 0.004) {
                try { video.playbackRate = clamped; } catch (_) {}
            }

            if (Math.abs(prevApplied - clamped) > 0.001) {
                lastAppliedRate = clamped;
                const now = compat.now();
                state.playGraceUntil = Math.max(state.playGraceUntil, now + 500);
                state.steadyPlaybackSince = Math.max(state.steadyPlaybackSince, now + 900);
                state.vStallMs = 0;
                state.aStallMs = 0;
                state.starveTicks = 0;
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                state.prevVideoTime = nativeGetVTime() || 0;
                state.prevAudioTime = isDualPlaying ? (nativeGetATime() || 0) : state.prevVideoTime;
                state.lastRawVSample = -1;
                state.avPipelineBias = 0;
                markFrameStatsUnsteady(1500);

                if (now - state.lastMediaSessionForcedAt > 300) {
                    state.lastMediaSessionForcedAt = now;
                    updateMediaSessionPosition(true);
                }

                if (isDualPlaying && state.wantPlaying && !state.buffering && !state.userSeeking && !isEffectivelyHidden()) {
                    const rateSeq = state.sequence;
                    state.postRateSyncTimer = setTimeout(() => {
                        state.postRateSyncTimer = 0;
                        if (rateSeq !== state.sequence || !state.wantPlaying || state.buffering || state.userSeeking || isEffectivelyHidden() || state.isRetrying || state.wakeSyncing || state.holdingVideoForSync || state.launchingPlay) {
                            return;
                        }
                        if (nativeGetAPaused() || nativeGetVPaused() || audio.seeking || video.seeking || isStreamNearItsEnd(video, true) || isStreamNearItsEnd(audio, false)) {
                            return;
                        }
                        enforceRateAndVolume(false);
                        const vCur = nativeGetVTime();
                        const aCur = nativeGetATime();
                        const gap = vCur - aCur;
                        const activeRateNow = Math.max(1, getTargetPlaybackRate());
                        if (Math.abs(gap) > 0.16 * activeRateNow) {
                            state.lastCorrectionAt = compat.now();
                            if (gap > 0 && gap <= 0.85 * activeRateNow) {
                                pauseVideoOnly();
                                scheduleWakeHoldResume(gap, getTargetPlaybackRate());
                            } else {
                                resyncVideoToLiveAudioOnWake(0);
                            }
                        } else if (isMobileMode) {
                            ambientController.drawOnce();
                        }
                    }, 160);
                } else if (isMobileMode) {
                    ambientController.drawOnce();
                }
            }
        }

        function applyBufferingDom(visible) {
            const wasBuffering = bufferingWrapper.classList.contains('is-buffering');
            if (visible) {
                bufferingWrapper.classList.add('is-buffering');
                if (mobileCenterControls) {
                    mobileCenterControls.style.display = 'none';
                } else {
                    playPauseBtn.style.display = 'none';
                }
            } else {
                bufferingWrapper.classList.remove('is-buffering');
                if (mobileCenterControls) {
                    mobileCenterControls.style.display = (isMoreVideosOpen || isMobileDescOpen) ? 'none' : 'flex';
                } else {
                    playPauseBtn.style.display = isMoreVideosOpen ? 'none' : 'flex';
                }
            }
            if (wasBuffering !== Boolean(visible)) {
                updateMediaSessionPosition(true);
            }
        }

        function setBufferSpinner(active, immediate = false) {
            const next = Boolean(active);
            if (next && !state.buffering) {
                state.frozenDisplayTime = getMasterAnchorTime();
                state.bufferStartTime = compat.now();
                state.steadyPlaybackSince = 0;
                markFrameStatsUnsteady(1400);
            } else if (!next) {
                state.frozenDisplayTime = 0;
                state.bufferStartTime = 0;
            }
            if (next && !canAllowBackgroundAudio() && !canPlayBackgroundAudioOnly()) {
                state.bgAudioAllowed = false;
            }
            state.buffering = next;

            clearTimeout(bufferingShowTimer);
            bufferingShowTimer = null;
            if (!next) {
                applyBufferingDom(false);
                return;
            }
            if (immediate || bufferingWrapper.classList.contains('is-buffering')) {
                applyBufferingDom(true);
            } else {
                bufferingShowTimer = setTimeout(() => {
                    bufferingShowTimer = null;
                    if (state.wantPlaying && state.buffering) {
                        applyBufferingDom(true);
                    }
                }, 140);
            }
        }

        function alignStreamsWhilePaused() {
            if (!isDualPlaying || state.wantPlaying || state.userSeeking || state.endedCompleted) return;
            runInternal(function() {
                const aAfterPause = nativeGetATime();
                const aAccept = canAcceptLiveAudioAdvance(aAfterPause) || (aAfterPause > state.savedMasterTime && aAfterPause <= state.savedMasterTime + 5.0);
                const aPausedTime = (audio.readyState >= 1 && !audio.seeking && aAccept) ? aAfterPause : state.savedMasterTime;
                if (aPausedTime >= 0) {
                    state.savedMasterTime = aPausedTime;
                    const vPausedTime = nativeGetVTime();
                    if (!isEffectivelyHidden() && !state.isRetrying && video.readyState >= 1 && !video.seeking) {
                        const vPauseDiff = Math.abs(vPausedTime - aPausedTime);
                        if (vPauseDiff > 0.06) {
                            state.internalVideoSeeking = true;
                            state.internalVSeekUntil = compat.now() + 1200;
                            try { nativeSetVTime(aPausedTime); } catch (_) {}
                        }
                    }
                }
            });
        }

        function freezeBothStreams(options) {
            const opts = options || {};
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            state.sequence++;
            state.launchingPlay = false;
            state.audioStarting = false;
            state.liveSnapUntil = 0;
            state.tabWakeUntil = 0;
            state.playGraceUntil = 0;
            state.steadyPlaybackSince = 0;
            state.vStallMs = 0;
            state.aStallMs = 0;
            state.endStallSince = 0;
            state.persistentDriftSince = 0;
            state.persistentDriftSign = 0;
            state.starveTicks = 0;
            clearPendingWait();

            runInternal(function() {
                if (isDualPlaying) {
                    const aCur = nativeGetATime();
                    if (!state.endedCompleted && canAcceptLiveAudioAdvance(aCur)) {
                        state.savedMasterTime = aCur;
                    }
                } else {
                    const vCur = nativeGetVTime();
                    if (!state.endedCompleted && typeof vCur === 'number' && !isNaN(vCur) && vCur > 0.02) {
                        state.savedMasterTime = vCur;
                    }
                }
                if (!nativeGetVPaused()) {
                    markInternalPause();
                    try { nativeVideoPause(); } catch (_) {}
                }
                if (isDualPlaying && !nativeGetAPaused()) {
                    markInternalPause();
                    try { nativeAudioPause(); } catch (_) {}
                }
            });

            if (opts.alignToAnchor) {
                alignStreamsWhilePaused();
            }
        }

        function prepareCleanAudioResume() {
            const now = compat.now();
            state.playGraceUntil = Math.max(state.playGraceUntil, now + 500);
            state.lastCorrectionAt = 0;
            state.persistentDriftSince = 0;
            state.persistentDriftSign = 0;
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
        }

        function verifyPostWakeFramePaint() {
            clearWakeFrameCheck();
            if (!isDualPlaying || isEffectivelyHidden() || !state.wantPlaying || state.userSeeking || state.isRetrying || state.buffering || state.holdingVideoForSync || state.wakeSyncing) return;
            const checkSeq = state.sequence;
            const vStart = nativeGetVTime();
            state.wakeFrameTimer = setTimeout(function() {
                state.wakeFrameTimer = 0;
                if (checkSeq !== state.sequence || isEffectivelyHidden() || !state.wantPlaying || state.userSeeking || state.isRetrying || state.buffering || state.holdingVideoForSync || state.launchingPlay || state.wakeSyncing || nativeGetAPaused() || video.seeking || isStreamNearItsEnd(video, true)) {
                    return;
                }
                if (video.readyState === 0) {
                    reprimeEvictedVideo(nativeGetATime(), true);
                } else if (nativeGetVPaused() && !nativeGetVEnded() && video.readyState >= 2) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                } else if (!nativeGetVPaused() && !nativeGetVEnded() && Math.abs(nativeGetVTime() - vStart) < 0.001 && Math.abs(nativeGetATime() - nativeGetVTime()) > 0.32 * Math.max(1, getTargetPlaybackRate())) {
                    resyncVideoToLiveAudioOnWake(0);
                }
            }, 260);
        }

        function scheduleWakeHoldResume(deltaSec, baseRate) {
            const holdMs = Math.max(8, Math.min(400, Math.round(((deltaSec / baseRate) * 1000) - 8)));
            cancelVideoHold();
            state.holdingVideoForSync = true;
            state.tabWakeUntil = compat.now() + holdMs + 250;
            const holdSeq = state.sequence;
            state.holdTimer = setTimeout(function() {
                state.holdTimer = 0;
                if (holdSeq !== state.sequence || !state.holdingVideoForSync) return;
                state.holdingVideoForSync = false;
                state.tabWakeUntil = 0;
                state.liveSnapUntil = 0;
                if (!state.wantPlaying || isEffectivelyHidden() || state.userSeeking || state.isRetrying || state.buffering) {
                    return;
                }
                if (isPlaybackCompleted() || audio.ended) {
                    onStreamEnded();
                    return;
                }
                const resumeNow = compat.now();
                const vRes = nativeGetVTime();
                const aRes = nativeGetATime();
                markFrameStatsUnsteady(1400);
                state.playGraceUntil = resumeNow + 500;
                state.steadyPlaybackSince = resumeNow + 1000;
                state.lastCorrectionAt = resumeNow;
                state.lastRawVSample = vRes;
                state.lastRawVSampleAt = resumeNow;
                state.avPipelineBias = vRes - aRes;
                enforceRateAndVolume(false);
                if (nativeGetVPaused() && !nativeGetVEnded()) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                if (isMobileMode) {
                    ambientController.drawOnce();
                }
                verifyPostWakeFramePaint();
            }, holdMs);
        }

        function resyncVideoToLiveAudioOnWake(attempt, prevSeekSec) {
            cancelWakeSync();
            clearWakeFrameCheck();
            if (!isDualPlaying || !state.wantPlaying || isEffectivelyHidden() || state.userSeeking || state.isRetrying || isPlaybackCompleted()) {
                return;
            }
            if (audio.ended) {
                onStreamEnded();
                return;
            }
            if (nativeGetAPaused() || state.audioStarting || audio.seeking || audio.readyState < 2) {
                syncPlaybackState();
                return;
            }
            if (video.readyState === 0) {
                state.tabWakeUntil = compat.now() + 2400;
                reprimeEvictedVideo(nativeGetATime(), true);
                return;
            }

            const tryNum = attempt || 0;
            const aNow = nativeGetATime();
            const vNow = nativeGetVTime();
            const baseRate = getTargetPlaybackRate();
            const dur = getAuthoritativeDuration() || 0;
            const minWakeBuf = isStreamNearItsEnd(video, true) ? 0 : Math.min(0.25, getMinPlayBuffer());

            if (Math.abs(vNow - aNow) <= 0.10 * Math.max(1, baseRate) && video.readyState >= 2 && !video.seeking && bufferMonitor.ahead(video, vNow) >= minWakeBuf) {
                state.lastHiddenDurationMs = 0;
                state.tabWakeUntil = 0;
                state.liveSnapUntil = 0;
                markFrameStatsUnsteady(1400);
                state.playGraceUntil = compat.now() + 450;
                state.steadyPlaybackSince = compat.now() + 1000;
                state.lastCorrectionAt = compat.now();
                state.lastRawVSample = vNow;
                state.lastRawVSampleAt = compat.now();
                state.avPipelineBias = vNow - aNow;
                enforceRateAndVolume(false);
                if (nativeGetVPaused() && !nativeGetVEnded()) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                if (isMobileMode) {
                    ambientController.drawOnce();
                }
                verifyPostWakeFramePaint();
                return;
            }

            if (vNow > aNow + 0.10 * Math.max(1, baseRate) && vNow - aNow <= 0.55 * Math.max(1, baseRate) && video.readyState >= 2 && !video.seeking && bufferMonitor.ahead(video, vNow) >= minWakeBuf) {
                state.lastHiddenDurationMs = 0;
                pauseVideoOnly();
                scheduleWakeHoldResume(vNow - aNow, baseRate);
                return;
            }

            const isColdWake = Boolean(state.lastHiddenDurationMs > 10000 || state.lastRawVSample < 0);
            state.lastHiddenDurationMs = 0;

            const minEst = isHighResVideo() ? (isColdWake ? 0.16 : 0.10) : (isColdWake ? 0.12 : 0.05);
            const baseLead = (typeof prevSeekSec === 'number' && prevSeekSec > 0)
                ? Math.min(0.75, Math.max(minEst, prevSeekSec + 0.05))
                : Math.min(0.45, Math.max(minEst, state.avgVideoSeekSec + (isColdWake ? 0.05 : 0.03)));
            const leadSec = baseLead * baseRate;
            let dest = aNow + leadSec;
            if (dur > 0 && isFinite(dur) && dest >= dur - 0.06) {
                dest = Math.max(0, dur - 0.06);
            }

            const hasVideoBufferAtDest = bufferMonitor.isTimeBuffered(video, dest, 0.12);
            const hasVideoBufferAtAudio = hasVideoBufferAtDest || bufferMonitor.isTimeBuffered(video, aNow, 0.15);
            if (!hasVideoBufferAtAudio && !isStreamNearItsEnd(video, true)) {
                state.tabWakeUntil = 0;
                state.liveSnapUntil = 0;
                freezeBothStreams();
                setBufferSpinner(true);
                seekVideoAndWait(aNow, function() {
                    syncPlaybackState();
                });
                return;
            }
            if (!hasVideoBufferAtDest && !isStreamNearItsEnd(video, true)) {
                dest = aNow;
            }

            state.wakeSyncing = true;
            markFrameStatsUnsteady(1600);
            const wakeSeq = state.sequence;
            const seekStartedAt = compat.now();
            const seekWin = Math.min(1800, getSeekTimeout());
            state.tabWakeUntil = seekStartedAt + seekWin + 400;
            pauseVideoOnly();
            setVideoTimeInternally(dest);

            state.cancelWakeSync = compat.onSeekSettled(video, function() {
                state.cancelWakeSync = null;
                if (wakeSeq !== state.sequence) return;
                state.wakeSyncing = false;
                state.internalVideoSeeking = false;
                if (!state.wantPlaying || isEffectivelyHidden() || state.userSeeking || state.isRetrying) {
                    return;
                }
                if (isPlaybackCompleted() || audio.ended) {
                    onStreamEnded();
                    return;
                }
                if (nativeGetAPaused() || audio.seeking) {
                    syncPlaybackState();
                    return;
                }

                const actualSeekSec = (compat.now() - seekStartedAt) / 1000;
                if (actualSeekSec > 0.005 && actualSeekSec < 0.8) {
                    state.avgVideoSeekSec = Math.max(0.025, Math.min(0.45, state.avgVideoSeekSec * 0.4 + actualSeekSec * 0.6));
                }

                const aAfter = nativeGetATime();
                const vAfter = nativeGetVTime();
                const delta = vAfter - aAfter;
                const hasFutureFrames = video.readyState >= 2 && (bufferMonitor.ahead(video, vAfter) >= 0.08 || isStreamNearItsEnd(video, true));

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

                const rScale = Math.max(1, baseRate);
                if (delta < -0.25 * rScale) {
                    const nextLead = Math.min(0.75, Math.max(minEst, actualSeekSec + 0.05)) * baseRate;
                    if (tryNum < 1 && actualSeekSec < 0.45 && bufferMonitor.isTimeBuffered(video, aAfter + nextLead, 0.12)) {
                        resyncVideoToLiveAudioOnWake(tryNum + 1, actualSeekSec);
                        return;
                    }
                }

                if (delta > 0.16 * rScale && delta <= 0.85 * rScale && !nativeGetAPaused() && !audio.ended) {
                    scheduleWakeHoldResume(delta, baseRate);
                    return;
                }

                state.tabWakeUntil = 0;
                state.liveSnapUntil = 0;
                markFrameStatsUnsteady(1400);
                state.playGraceUntil = compat.now() + 500;
                state.steadyPlaybackSince = compat.now() + 1000;
                state.lastCorrectionAt = compat.now();
                state.lastRawVSample = vAfter;
                state.lastRawVSampleAt = compat.now();
                state.avPipelineBias = vAfter - aAfter;
                enforceRateAndVolume(false);
                if (nativeGetVPaused() && !nativeGetVEnded()) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                if (isMobileMode) {
                    ambientController.drawOnce();
                }
                verifyPostWakeFramePaint();
            }, seekWin, nativeGetVTime, dest);
        }

        function applyBlockedAutoplayPauseState() {
            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            state.wantPlaying = false;
            state.initialAutoplayAttempt = false;
            state.pendingBackgroundAutoplay = false;
            state.startupShieldUntil = 0;
            state.playGraceUntil = 0;
            state.launchingPlay = false;
            state.audioStarting = false;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            setBufferSpinner(false);
            clearWatchdog();
            clearPendingWait();
            freezeBothStreams({ alignToAnchor: true });
            if (!state.hasStartedPlayback && state.savedMasterTime < 0.25) {
                runInternal(function() {
                    try { nativeSetVTime(0); } catch (_) {}
                    if (isDualPlaying) {
                        try { nativeSetATime(0); } catch (_) {}
                    }
                });
                state.savedMasterTime = 0;
            }
            shield.deactivate();
            if (isMobileMode && posterSrc && video.readyState < 2) {
                video.poster = posterSrc;
                revealVideoWhenFrameReady();
            }
            updatePlayPauseUI();
            showControls(true);
        }

        function armNetworkWatchdog() {
            clearWatchdog();
            state.watchdogTimer = setTimeout(function() {
                state.watchdogTimer = 0;
                if (Boolean(document.hidden) !== state.hidden) {
                    handleTabVisibility();
                }
                if (!state.wantPlaying && !state.userSeeking) return;
                if (state.isRetrying || state.wakeSyncing || state.cancelSeekWait || state.launchingPlay || state.holdingVideoForSync) return;

                if (isPlaybackCompleted()) {
                    onStreamEnded();
                    return;
                }

                if (video.networkState === 0 && !canPlayBackgroundAudioOnly() && !state.isRetrying && video.getAttribute('src')) {
                    reprimeEvictedVideo(state.userSeeking ? state.seekTarget : getMasterAnchorTime(), false);
                }
                if (isDualPlaying && audio.networkState === 0 && !state.isRetrying && audio.getAttribute('src')) {
                    try { audio.load(); } catch (_) {}
                }

                if (state.userSeeking) {
                    const bypassSeekWd = canPlayBackgroundAudioOnly() || Boolean(isDualPlaying && isEffectivelyHidden() && canAllowBackgroundAudio());
                    if ((!bypassSeekWd && (video.seeking || state.videoSeekPending)) || (isDualPlaying && (audio.seeking || state.audioSeekPending))) {
                        if (isDualPlaying && isEffectivelyHidden()) {
                            const aSeekCur = nativeGetATime() || 0;
                            const aSeekAhead = bufferMonitor.ahead(audio, aSeekCur);
                            const aSeekWait = Boolean(!isStreamNearItsEnd(audio, false) && !audio.ended && audio.readyState < 2);
                            if (checkStallProgress(true, compat.now(), aSeekWait, aSeekAhead)) return;
                        }
                        armNetworkWatchdog();
                        return;
                    }
                    completeUserSeek();
                    return;
                }

                if (state.audioStarting) {
                    if (isEffectivelyHidden() && isDualPlaying && compat.now() - state.audioStartingAt > 3000) {
                        state.audioStarting = false;
                    } else {
                        armNetworkWatchdog();
                        return;
                    }
                }

                if (canPlayBackgroundAudioOnly() && state.wantPlaying) {
                    if (!state.pendingBackgroundAutoplay) {
                        const aCurBg = nativeGetATime() || 0;
                        const aAheadBg = bufferMonitor.ahead(audio, aCurBg);
                        const aNearEndBg = isStreamNearItsEnd(audio, false);
                        const aWaitingBg = Boolean(!aNearEndBg && !audio.ended && !audio.seeking && (audio.readyState < 3 || aAheadBg < 0.10));
                        if (checkStallProgress(true, compat.now(), aWaitingBg, aAheadBg)) return;
                        if (nativeGetAPaused() && !audio.ended && !state.audioStarting && !audio.seeking) {
                            startLockstepPlayback();
                        }
                        if (aWaitingBg || state.buffering) armNetworkWatchdog();
                    }
                    return;
                }

                if (!isDualPlaying && isEffectivelyHidden() && state.wantPlaying) {
                    const vCurBg = nativeGetVTime() || 0;
                    const vAheadBg = bufferMonitor.ahead(video, vCurBg);
                    const vNearEndBg = isStreamNearItsEnd(video, true);
                    const vWaitingBg = Boolean(!vNearEndBg && !nativeGetVEnded() && !video.seeking && (video.readyState < 3 || vAheadBg < 0.12));
                    if (checkStallProgress(false, compat.now(), vWaitingBg, vAheadBg)) return;
                    if (nativeGetVPaused() && !nativeGetVEnded() && !video.seeking && video.readyState >= 2 && vAheadBg >= 0.45) {
                        startLockstepPlayback();
                        return;
                    }
                    if (vWaitingBg || state.buffering) armNetworkWatchdog();
                    return;
                }

                const timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
                const needed = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                const neededAudio = getRequiredAudioBuffer(needed);
                const vReady = canPlayBackgroundAudioOnly() || (isEffectivelyHidden() ? isVideoReadyForBackground() : bufferMonitor.canPlayCleanly(video, needed, timeBuf, nativeGetVTime()));
                const aReady = !isDualPlaying || bufferMonitor.canPlayCleanly(audio, neededAudio, timeBuf, nativeGetATime());

                if (vReady && aReady) {
                    if (isDualPlaying && isEffectivelyHidden()) {
                        state.bgAudioAllowed = true;
                    }
                    startLockstepPlayback();
                    return;
                }

                syncPlaybackState();
                if (state.buffering && state.wantPlaying) armNetworkWatchdog();
            }, syncConfig.watchdogMs);
        }

        function startLockstepPlayback() {
            if (!state.wantPlaying || state.userSeeking) return;
            if (state.isRetrying || state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing || state.cancelSeekWait) return;

            if (isPlaybackCompleted()) {
                onStreamEnded();
                return;
            }

            enforceRateAndVolume(false);

            if (!isDualPlaying) {
                const timeBufM = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
                const neededM = isEffectivelyHidden() ? 0.15 : (state.buffering ? getMinResumeBuffer() : getMinPlayBuffer());
                if (!bufferMonitor.canPlayCleanly(video, neededM, timeBufM, nativeGetVTime())) {
                    setBufferSpinner(true);
                    if (!isEffectivelyHidden() && !nativeGetVPaused()) pauseVideoOnly();
                    armNetworkWatchdog();
                    return;
                }
                const currentSeqM = ++state.sequence;
                state.launchingPlay = true;
                setBufferSpinner(false);
                clearWatchdog();
                revealVideoWhenFrameReady();
                runInternal(function() {
                    const pVM = nativeGetVPaused() ? nativeVideoPlay() : Promise.resolve();
                    if (pVM && typeof pVM.then === 'function') {
                        pVM.then(function() {
                            if (currentSeqM !== state.sequence) return;
                            state.launchingPlay = false;
                            state.hasStartedPlayback = true;
                            state.initialAutoplayAttempt = false;
                            state.pendingBackgroundAutoplay = false;
                            state.playGraceUntil = compat.now() + 600;
                            state.steadyPlaybackSince = compat.now() + 1200;
                            markFrameStatsUnsteady(1400);
                            enforceRateAndVolume(false);
                            revealVideoWhenFrameReady();
                            if (isSwitchingQuality) {
                                isSwitchingQuality = false;
                                showToast(`Switched to ${activeQualityObj.label}`, 2000);
                            }
                            shield.activate();
                            ensureFpsCounter();
                            updatePlayPauseUI();
                            updateMediaSessionPosition(true);
                        }).catch(function(err) {
                            if (currentSeqM !== state.sequence) return;
                            state.launchingPlay = false;
                            if (err && err.name === 'NotAllowedError') {
                                if (document.hidden && state.initialAutoplayAttempt) {
                                    state.pendingBackgroundAutoplay = true;
                                    return;
                                }
                                applyBlockedAutoplayPauseState();
                            } else if (state.wantPlaying && !state.userSeeking) {
                                setBufferSpinner(true);
                                armNetworkWatchdog();
                            }
                        });
                    } else {
                        state.launchingPlay = false;
                        state.hasStartedPlayback = true;
                        enforceRateAndVolume(false);
                        revealVideoWhenFrameReady();
                        shield.activate();
                        ensureFpsCounter();
                        updatePlayPauseUI();
                    }
                });
                return;
            }

            if (isEffectivelyHidden() && !state.bgAudioAllowed) {
                if (canAllowBackgroundAudio()) {
                    state.bgAudioAllowed = true;
                } else {
                    setBufferSpinner(true);
                    if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }
            }

            const currentSeq = ++state.sequence;
            clearPendingWait();

            if (canPlayBackgroundAudioOnly()) {
                setBufferSpinner(false);
                clearWatchdog();
                runInternal(function() {
                    if (!nativeGetVPaused()) {
                        markInternalPause();
                        try { nativeVideoPause(); } catch (_) {}
                    }
                    if (audio.networkState === 0 && audio.getAttribute('src')) {
                        try { audio.load(); } catch (_) {}
                    }
                    if (audio.seeking) {
                        state.cancelSeekWait = waitAudioSettled(function() {
                            state.cancelSeekWait = null;
                            state.internalAudioSeeking = false;
                            syncPlaybackState();
                        });
                        return;
                    }
                    if (nativeGetAPaused() && !state.audioStarting && !audio.ended) {
                        const aCurStart = nativeGetATime() || 0;
                        const aAheadStart = bufferMonitor.ahead(audio, aCurStart);
                        const aNearEndStart = isStreamNearItsEnd(audio, false);
                        if (!aNearEndStart && audio.readyState < 2 && aAheadStart < 0.05) {
                            if (!state.stallProgressSinceA) {
                                state.stallProgressSinceA = compat.now();
                                state.lastStallBufA = aAheadStart;
                                state.lastStallRsA = audio.readyState || 0;
                            }
                            armNetworkWatchdog();
                            return;
                        }
                        state.audioStarting = true;
                        state.audioStartingAt = compat.now();
                        prepareCleanAudioResume();
                        const pABg = nativeAudioPlay();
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
                                state.hasStartedPlayback = true;
                                state.initialAutoplayAttempt = false;
                                state.pendingBackgroundAutoplay = false;
                                hasUnlockedAudioOnGesture = true;
                                enforceRateAndVolume(false);
                                if (isSwitchingQuality) {
                                    isSwitchingQuality = false;
                                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                                }
                                updatePlayPauseUI();
                                updateMediaSessionPosition(true);
                                if (!isEffectivelyHidden()) {
                                    resyncVideoToLiveAudioOnWake(0);
                                }
                            }).catch(function(err) {
                                state.audioStarting = false;
                                if (currentSeq !== state.sequence) return;
                                if (err && err.name === 'NotAllowedError') {
                                    if (document.hidden && state.initialAutoplayAttempt) {
                                        state.pendingBackgroundAutoplay = true;
                                        state.bgAudioAllowed = false;
                                        return;
                                    }
                                    applyBlockedAutoplayPauseState();
                                } else if (state.wantPlaying && !state.userSeeking) {
                                    armNetworkWatchdog();
                                }
                            });
                        } else {
                            state.audioStarting = false;
                        }
                    } else if (!nativeGetAPaused()) {
                        state.hasStartedPlayback = true;
                        state.initialAutoplayAttempt = false;
                        state.pendingBackgroundAutoplay = false;
                        updatePlayPauseUI();
                    }
                });
                shield.activate();
                return;
            }

            if (!nativeGetAPaused() && !nativeGetVPaused() && !video.seeking && !audio.seeking) {
                state.hasStartedPlayback = true;
                state.initialAutoplayAttempt = false;
                state.pendingBackgroundAutoplay = false;
                setBufferSpinner(false);
                clearWatchdog();
                enforceRateAndVolume(false);
                revealVideoWhenFrameReady();
                shield.activate();
                ensureFpsCounter();
                updatePlayPauseUI();
                return;
            }

            if (!nativeGetAPaused()) {
                resyncVideoToLiveAudioOnWake(0);
                return;
            }

            let masterAnchor = getMasterAnchorTime();
            const aCurNow = nativeGetATime();
            const vCurNow = nativeGetVTime();

            if (video.readyState === 0) {
                reprimeEvictedVideo(Math.max(aCurNow, masterAnchor), false);
                setBufferSpinner(true);
                armNetworkWatchdog();
                return;
            }

            if (video.seeking || audio.seeking) {
                const waitFn = video.seeking ? waitVideoSettled : waitAudioSettled;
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
                } else if (Math.abs(aCurNow - masterAnchor) > 0.25 && masterAnchor > aCurNow) {
                    freezeBothStreams();
                    seekAudioAndWait(masterAnchor, function() {
                        syncPlaybackState();
                    });
                    return;
                }
            }

            const vDiffFromAudio = vCurNow - aCurNow;
            if (Math.abs(state.alignAttemptAnchor - aCurNow) > 0.1) {
                state.alignAttemptAnchor = aCurNow;
                state.alignAttemptCount = 0;
            }

            if (!(aCurNow < 0.05 && vCurNow < 0.05) && Math.abs(vDiffFromAudio) > syncConfig.maxStartDesyncSec && state.alignAttemptCount < 1) {
                state.alignAttemptCount++;
                freezeBothStreams();
                seekVideoAndWait(aCurNow, function() {
                    syncPlaybackState();
                });
                return;
            }

            const timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
            const neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
            const neededAudioLead = getRequiredAudioBuffer(neededLead);
            if (!bufferMonitor.canPlayCleanly(video, neededLead, timeBuf, nativeGetVTime()) || !bufferMonitor.canPlayCleanly(audio, neededAudioLead, timeBuf, nativeGetATime())) {
                setBufferSpinner(true);
                if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
                armNetworkWatchdog();
                return;
            }

            state.launchingPlay = true;
            state.audioStarting = false;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            prepareCleanAudioResume();
            markFrameStatsUnsteady(1500);
            state.playGraceUntil = compat.now() + 550;
            state.vStallMs = 0;
            state.aStallMs = 0;
            state.persistentDriftSince = 0;
            state.persistentDriftSign = 0;
            setBufferSpinner(false);
            clearWatchdog();

            runInternal(function() {
                enforceRateAndVolume(false);

                let finished = false;

                const finishLaunchSuccess = function() {
                    if (finished) return;
                    finished = true;
                    clearTimeout(launchTimer);
                    if (currentSeq !== state.sequence) return;
                    state.launchingPlay = false;
                    state.audioStarting = false;

                    if (isEffectivelyHidden()) {
                        if (!canAllowBackgroundAudio()) {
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
                    } else if (nativeGetVPaused() || nativeGetAPaused()) {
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

                    const finishNow = compat.now();
                    const vStarted = nativeGetVTime();
                    const aStarted = nativeGetATime();
                    state.lastRawVSample = vStarted;
                    state.lastRawVSampleAt = finishNow;
                    state.avPipelineBias = vStarted - aStarted;
                    state.hasStartedPlayback = true;
                    state.initialAutoplayAttempt = false;
                    state.pendingBackgroundAutoplay = false;
                    hasUnlockedAudioOnGesture = true;
                    state.playGraceUntil = finishNow + 500;
                    state.steadyPlaybackSince = finishNow + 1000;
                    markFrameStatsUnsteady(1400);
                    setBufferSpinner(false);
                    clearWatchdog();
                    state.lastCorrectionAt = 0;
                    state.persistentDriftSince = 0;
                    state.persistentDriftSign = 0;
                    state.vStallMs = 0;
                    state.aStallMs = 0;
                    enforceRateAndVolume(false);
                    revealVideoWhenFrameReady();
                    if (isSwitchingQuality) {
                        isSwitchingQuality = false;
                        showToast(`Switched to ${activeQualityObj.label}`, 2000);
                    }
                    shield.activate();
                    ensureFpsCounter();
                    updatePlayPauseUI();
                    updateMediaSessionPosition(true);

                    if (!isEffectivelyHidden()) {
                        const baseRateLaunch = Math.max(1, getTargetPlaybackRate());
                        const launchGap = aStarted - vStarted;
                        if (launchGap > 0.35 * baseRateLaunch) {
                            resyncVideoToLiveAudioOnWake(0);
                        } else if (launchGap < -0.35 * baseRateLaunch && Math.abs(launchGap) <= 1.1 * baseRateLaunch) {
                            pauseVideoOnly();
                            scheduleWakeHoldResume(-launchGap, getTargetPlaybackRate());
                        }
                    }
                };

                const handleLaunchFailure = function(err, isFromAudio) {
                    if (finished || currentSeq !== state.sequence) return;
                    const errName = err && err.name;
                    finished = true;
                    clearTimeout(launchTimer);
                    state.launchingPlay = false;
                    state.audioStarting = false;
                    if (errName === 'AbortError') {
                        if (state.wantPlaying && !state.userSeeking) {
                            freezeBothStreams();
                            armNetworkWatchdog();
                        }
                        return;
                    }
                    if (errName === 'NotSupportedError') {
                        const srcEl = isFromAudio ? audio : video;
                        if ((srcEl.error && srcEl.error.code !== 1) || (srcEl.networkState === 3 && srcEl.readyState < 2)) {
                            queueRetry(isFromAudio ? 'audio' : 'video', srcEl.error ? srcEl.error.code : 4);
                            return;
                        }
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

                const launchTimer = setTimeout(function() {
                    if (!finished && currentSeq === state.sequence && state.launchingPlay) {
                        finished = true;
                        state.launchingPlay = false;
                        state.audioStarting = false;
                        if (isEffectivelyHidden() && !nativeGetAPaused() && (state.bgAudioAllowed || canAllowBackgroundAudio())) {
                            state.bgAudioAllowed = true;
                            pauseVideoOnly();
                            state.hasStartedPlayback = true;
                            state.initialAutoplayAttempt = false;
                            state.pendingBackgroundAutoplay = false;
                            shield.activate();
                            updatePlayPauseUI();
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
                state.audioStartingAt = compat.now();

                let pV = nativeGetVPaused() ? nativeVideoPlay() : Promise.resolve();
                let pA = nativeGetAPaused() ? nativeAudioPlay() : Promise.resolve();
                if (!pV || typeof pV.then !== 'function') pV = Promise.resolve();
                if (!pA || typeof pA.then !== 'function') pA = Promise.resolve();

                let vOk = false;
                let aOk = false;

                pV.then(function() {
                    if (finished || currentSeq !== state.sequence) return;
                    vOk = true;
                    if (aOk) finishLaunchSuccess();
                }).catch(function(err) {
                    if (isEffectivelyHidden() && state.wantPlaying && !state.userSeeking && (state.bgAudioAllowed || canAllowBackgroundAudio())) {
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
                    if (vOk || (isEffectivelyHidden() && (state.bgAudioAllowed || canAllowBackgroundAudio()))) finishLaunchSuccess();
                }).catch(function(err) {
                    handleLaunchFailure(err, true);
                });
            });
        }

        function syncPlaybackState() {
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
                    freezeBothStreams({ alignToAnchor: true });
                    shield.deactivate();
                    return;
                }

                if (state.isRetrying) {
                    if (!canPlayBackgroundAudioOnly()) setBufferSpinner(true);
                    return;
                }

                if (isPlaybackCompleted()) {
                    onStreamEnded();
                    return;
                }

                if (state.userSeeking) {
                    if (canPlayBackgroundAudioOnly()) {
                        pauseVideoOnly();
                    } else {
                        setBufferSpinner(true);
                        if ((!nativeGetVPaused()) || (isDualPlaying && !nativeGetAPaused())) freezeBothStreams();
                    }
                    armNetworkWatchdog();
                    return;
                }

                if (state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing || state.cancelSeekWait) {
                    return;
                }

                if (!isDualPlaying) {
                    const neededReadyM = isEffectivelyHidden() ? 2 : 3;
                    if (!nativeGetVPaused() && !video.seeking && video.readyState >= neededReadyM) {
                        setBufferSpinner(false);
                        clearWatchdog();
                        state.vStallMs = 0;
                        return;
                    }
                    const timeBufM = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
                    const neededM = isEffectivelyHidden() ? 0.15 : (state.buffering ? getMinResumeBuffer() : getMinPlayBuffer());
                    if (!bufferMonitor.canPlayCleanly(video, neededM, timeBufM, nativeGetVTime())) {
                        setBufferSpinner(true);
                        if (!isEffectivelyHidden() && !nativeGetVPaused()) pauseVideoOnly();
                        armNetworkWatchdog();
                        return;
                    }
                    clearWatchdog();
                    state.vStallMs = 0;
                    startLockstepPlayback();
                    return;
                }

                if (isEffectivelyHidden() && !state.bgAudioAllowed && canAllowBackgroundAudio()) {
                    state.bgAudioAllowed = true;
                }

                if (canPlayBackgroundAudioOnly()) {
                    clearWatchdog();
                    state.vStallMs = 0;
                    state.aStallMs = 0;
                    startLockstepPlayback();
                    return;
                }

                if (isEffectivelyHidden()) {
                    setBufferSpinner(true);
                    if (!nativeGetAPaused() || !nativeGetVPaused()) freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }

                if (!nativeGetAPaused() && !nativeGetVPaused() && !video.seeking && !audio.seeking && video.readyState >= 3 && audio.readyState >= 3) {
                    setBufferSpinner(false);
                    clearWatchdog();
                    state.vStallMs = 0;
                    state.aStallMs = 0;
                    return;
                }

                const timeBuf = state.buffering ? (compat.now() - state.bufferStartTime) : 0;
                const neededLead = state.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                const neededAudioLead = getRequiredAudioBuffer(neededLead);

                if (video.readyState === 0) {
                    reprimeEvictedVideo(getMasterAnchorTime(), false);
                    if (!nativeGetAPaused() && isTabWaking()) {
                        return;
                    }
                    setBufferSpinner(true);
                    armNetworkWatchdog();
                    return;
                }

                const audioReady = bufferMonitor.canPlayCleanly(audio, neededAudioLead, timeBuf, nativeGetATime());
                const videoReady = bufferMonitor.canPlayCleanly(video, neededLead, timeBuf, nativeGetVTime());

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
                state.vStallMs = 0;
                state.aStallMs = 0;
                startLockstepPlayback();
            } finally {
                state.syncingState = false;
            }
        }

        function beginExternalUserSeek(targetTime) {
            const dur = getAuthoritativeDuration() || 0;
            let clamped = Math.max(0, Number(targetTime) || 0);
            if (dur > 0 && isFinite(dur) && clamped > dur) {
                clamped = Math.max(0, dur - 0.05);
            }
            const wasEnded = Boolean(state.endedCompleted);
            if (wasEnded && clamped <= 0.25) {
                resetFrameStats(video);
            } else {
                markFrameStatsUnsteady(1500);
            }
            const preserveBgAudio = canPlayBackgroundAudioOnly() || Boolean(isDualPlaying && isEffectivelyHidden() && canAllowBackgroundAudio());
            if (preserveBgAudio) {
                state.bgAudioAllowed = true;
            } else {
                state.bgAudioAllowed = false;
            }
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            state.endedCompleted = false;
            state.endedAtTime = 0;
            state.endStallSince = 0;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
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
            clearPendingWait();
            clearWatchdog();

            if (!preserveBgAudio) {
                if (state.wantPlaying) setBufferSpinner(true, false);
                freezeBothStreams();
            } else {
                pauseVideoOnly();
            }

            runInternal(function() {
                if (!preserveBgAudio && !state.isRetrying) {
                    if (video.readyState === 0) {
                        state.videoSeekPending = clamped > 0;
                        reprimeEvictedVideo(clamped, true);
                    } else {
                        state.videoSeekPending = false;
                        state.internalVideoSeeking = true;
                        state.internalVSeekUntil = compat.now() + 2000;
                        try { nativeSetVTime(clamped); } catch (_) {}
                    }
                } else {
                    state.videoSeekPending = false;
                }
                if (isDualPlaying && !state.isRetrying && audio.getAttribute('src')) {
                    if (audio.readyState >= 1) {
                        state.audioSeekPending = false;
                        state.internalAudioSeeking = true;
                        state.internalASeekUntil = compat.now() + 2000;
                        try { nativeSetATime(clamped); } catch (_) {}
                    } else {
                        state.audioSeekPending = clamped > 0;
                    }
                } else {
                    state.audioSeekPending = false;
                }
            });

            if (wasEnded) updatePlayPauseUI();
            updateTime(true);
            updateMediaSessionPosition(true);
            armNetworkWatchdog();
            setTimeout(completeUserSeek, 0);
        }

        function completeUserSeek() {
            if (!state.userSeeking) return;
            const bypassVideo = canPlayBackgroundAudioOnly();
            if (state.isRetrying) return;

            if ((!bypassVideo && (video.seeking || state.videoSeekPending)) || (isDualPlaying && (audio.seeking || state.audioSeekPending))) {
                if (!bypassVideo && state.wantPlaying) setBufferSpinner(true);
                if (bypassVideo) {
                    pauseVideoOnly();
                } else if ((!nativeGetVPaused()) || (isDualPlaying && !nativeGetAPaused())) {
                    freezeBothStreams();
                }
                armNetworkWatchdog();
                return;
            }

            const timeSinceSeek = compat.now() - state.seekStartTime;
            const maxWait = getSeekTimeout();

            if (((!bypassVideo && video.readyState < 2) || (isDualPlaying && audio.readyState < 2)) && timeSinceSeek < maxWait) {
                if (!bypassVideo && video.readyState === 0) {
                    reprimeEvictedVideo(state.seekTarget, false);
                }
                armNetworkWatchdog();
                return;
            }

            const aNow = isDualPlaying ? nativeGetATime() : nativeGetVTime();
            const vNow = nativeGetVTime();
            const dest = state.seekTarget;

            if (isDualPlaying && Math.abs(aNow - dest) > 0.12 && timeSinceSeek < maxWait) {
                if (audio.readyState >= 1 && !audio.seeking && !state.seekAudioRetried) {
                    state.seekAudioRetried = true;
                    setAudioTimeInternally(dest);
                }
                armNetworkWatchdog();
                return;
            }

            if (!bypassVideo && Math.abs(vNow - dest) > 0.12 && timeSinceSeek < maxWait) {
                if (video.readyState >= 1 && !video.seeking && !state.seekVideoRetried) {
                    state.seekVideoRetried = true;
                    setVideoTimeInternally(dest);
                } else if (video.readyState === 0) {
                    reprimeEvictedVideo(dest, false);
                }
                armNetworkWatchdog();
                return;
            }

            if (isDualPlaying && !bypassVideo && Math.abs(vNow - aNow) > 0.065 && timeSinceSeek < maxWait && !state.seekAlignRetried) {
                state.seekAlignRetried = true;
                setVideoTimeInternally(aNow);
                if (video.seeking) {
                    armNetworkWatchdog();
                    return;
                }
            }

            const finalAnchor = isDualPlaying
                ? (Math.abs(aNow - dest) <= 0.25 ? aNow : dest)
                : (Math.abs(vNow - dest) <= 0.25 ? vNow : dest);
            state.seekTarget = finalAnchor;
            state.savedMasterTime = finalAnchor;
            state.frozenDisplayTime = finalAnchor;
            state.alignedForAnchor = nativeGetVTime();
            state.alignAttemptCount = 0;
            state.lastSeekAt = compat.now();
            state.lastRawVSample = nativeGetVTime();
            state.lastRawVSampleAt = state.lastSeekAt;
            state.avPipelineBias = (bypassVideo || !isDualPlaying) ? 0 : (state.lastRawVSample - aNow);
            state.userSeeking = false;
            state.seekAudioRetried = false;
            state.seekVideoRetried = false;
            state.seekAlignRetried = false;
            state.internalVideoSeeking = false;
            state.internalAudioSeeking = false;
            state.persistentDriftSince = 0;
            state.persistentDriftSign = 0;
            state.vStallMs = 0;
            state.aStallMs = 0;
            state.seekStartTime = 0;
            clearPendingWait();

            if (!state.wantPlaying) {
                setBufferSpinner(false);
                clearWatchdog();
                revealVideoWhenFrameReady();
                if (isMobileMode) {
                    ambientController.drawOnce();
                }
                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                }
                updateTime(true);
                updateMediaSessionPosition(true);
                return;
            }

            const seekVideoClean = bypassVideo || (isEffectivelyHidden() ? isVideoReadyForBackground(finalAnchor) : bufferMonitor.canPlayCleanly(video, getMinPlayBuffer(), 0, nativeGetVTime()));
            const seekAudioClean = !isDualPlaying || bufferMonitor.canPlayCleanly(audio, getRequiredAudioBuffer(getMinPlayBuffer()), 0, aNow);
            if (seekVideoClean && seekAudioClean) {
                setBufferSpinner(false);
            }

            syncPlaybackState();
        }

        function setCurrentTime(t) {
            beginExternalUserSeek(t);
        }

        function getCalibratedVideoClock(vCur, aCur, activeRate, now) {
            if (!isDualPlaying || isEffectivelyHidden()) return aCur;
            if (Math.abs(vCur - state.lastRawVSample) > 0.0001) {
                state.lastRawVSample = vCur;
                state.lastRawVSampleAt = now;
            }
            let vInterp = vCur;
            if (state.wantPlaying && !state.buffering && !state.userSeeking && !nativeGetVPaused() && !nativeGetAPaused() && !video.seeking && !audio.seeking) {
                const frameStep = state.lastRawVSampleAt > 0 ? Math.max(0, Math.min(0.042 * activeRate, ((now - state.lastRawVSampleAt) / 1000) * activeRate)) : 0;
                vInterp = vCur + frameStep;
            }
            const rawDelta = vInterp - aCur;
            const maxBand = 0.024 * activeRate;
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
            const now = compat.now();
            let vCur = nativeGetVTime() || 0;
            let aCur = isDualPlaying ? (nativeGetATime() || 0) : vCur;
            if (state.endedCompleted && state.endedAtTime > 0) {
                vCur = state.endedAtTime;
                aCur = state.endedAtTime;
            } else if (isDualPlaying && ((nativeGetVEnded() && !audio.ended) || (audio.ended && !nativeGetVEnded()))) {
                const maxEndCur = Math.max(vCur, aCur);
                vCur = maxEndCur;
                aCur = maxEndCur;
            }
            const hiddenEffective = isEffectivelyHidden();
            const activeRate = Math.max(1, getTargetPlaybackRate());
            const vCalibrated = getCalibratedVideoClock(vCur, aCur, activeRate, now);
            const rawDiffSec = (!isDualPlaying || hiddenEffective) ? 0 : Math.abs(vCalibrated - aCur) / activeRate;
            const dMs = Math.round(rawDiffSec * 1000);
            SyncLevel.videoTime = Number(vCur.toFixed(3));
            SyncLevel.audioTime = Number(aCur.toFixed(3));
            SyncLevel.videoReadyState = video.readyState;
            SyncLevel.audioReadyState = isDualPlaying ? audio.readyState : video.readyState;
            SyncLevel.videoBufferAhead = Number(bufferMonitor.ahead(video, vCur).toFixed(2));
            SyncLevel.audioBufferAhead = Number((isDualPlaying ? bufferMonitor.ahead(audio, aCur) : bufferMonitor.ahead(video, vCur)).toFixed(2));
            SyncLevel.driftSeconds = Number(rawDiffSec.toFixed(4));
            SyncLevel.driftMs = dMs;
            SyncLevel.buffering = Boolean(state.buffering);
            SyncLevel.longVideoMode = isLongVideo();
            SyncLevel.highResMode = isHighResVideo();
            SyncLevel.synced = (!isDualPlaying || hiddenEffective) ? true : (rawDiffSec <= syncConfig.driftTolerance);
            if (!isDualPlaying) {
                SyncLevel.status = state.wantPlaying ? 'muxed-single-stream' : 'paused';
            } else if (state.userSeeking) {
                SyncLevel.status = 'seeking';
            } else if (state.buffering) {
                SyncLevel.status = 'buffering-locked';
            } else if (!state.wantPlaying) {
                SyncLevel.status = 'paused';
            } else if (hiddenEffective) {
                SyncLevel.status = 'background-audio';
            } else {
                SyncLevel.status = SyncLevel.synced ? 'playing-synced' : 'correcting-drift';
            }
        }

        function handleTabVisibility() {
            const currentlyHidden = Boolean(document.hidden);
            if (currentlyHidden === state.hidden) return;
            state.hidden = currentlyHidden;
            state.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1500);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();

            if (isInPiP()) return;

            if (currentlyHidden) {
                state.hiddenAt = compat.now();
                state.lastBgBufferCheckAt = 0;
                state.lastBgNudgeAt = 0;
                shield.deactivate();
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
                    return;
                }
                if (!isDualPlaying) {
                    return;
                }

                const aCur = nativeGetATime();
                if (canAcceptLiveAudioAdvance(aCur)) {
                    state.savedMasterTime = aCur;
                }
                getAuthoritativeDuration();
                const canContinueInBg = canAllowBackgroundAudio();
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
                    video.preload = 'auto';
                    pauseVideoOnly();
                    pauseAudioOnly();
                    if (!isPlaybackCompleted()) {
                        setBufferSpinner(true);
                        armNetworkWatchdog();
                    }
                    return;
                }
                stopBackgroundVideoWarming(true);
                pauseVideoOnly();
                shield.activate();
                if (state.userSeeking) {
                    state.videoSeekPending = false;
                    completeUserSeek();
                    return;
                }
                if (!state.isRetrying && !isPlaybackCompleted()) {
                    setBufferSpinner(false);
                    if (nativeGetAPaused() && !state.audioStarting && !audio.ended && !state.pendingBackgroundAutoplay) {
                        startLockstepPlayback();
                    } else if (!nativeGetAPaused()) {
                        const aCurNowBg = nativeGetATime() || 0;
                        const aAheadNowBg = bufferMonitor.ahead(audio, aCurNowBg);
                        if (!isStreamNearItsEnd(audio, false) && (audio.readyState < 3 || aAheadNowBg < 0.12)) {
                            if (!state.stallProgressSinceA) {
                                state.stallProgressSinceA = compat.now();
                                state.lastStallBufA = aAheadNowBg;
                                state.lastStallRsA = audio.readyState || 0;
                            }
                            armNetworkWatchdog();
                        }
                    }
                }
                return;
            }

            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(false);
            video.preload = 'auto';
            const hiddenDur = state.hiddenAt > 0 ? (compat.now() - state.hiddenAt) : 0;
            state.lastHiddenDurationMs = hiddenDur;
            state.hiddenAt = 0;
            state.vStallMs = 0;
            state.aStallMs = 0;
            state.persistentDriftSince = 0;
            state.persistentDriftSign = 0;
            state.starveTicks = 0;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            state.stallProgressSinceV = 0;
            state.stallProgressSinceA = 0;

            if (state.bgVideoHadError && isDualPlaying && !state.isRetrying) {
                state.bgVideoHadError = false;
                if (video.error) {
                    queueRetry('video', video.error.code || 2);
                    return;
                }
            }

            if (state.pendingBackgroundAutoplay) {
                state.pendingBackgroundAutoplay = false;
                state.audioStarting = false;
                state.launchingPlay = false;
                state.sequence++;
                state.wantPlaying = true;
                state.startupShieldUntil = compat.now() + syncConfig.startupProtectionMs;
                syncPlaybackState();
                return;
            }

            if (state.wantPlaying && !state.userSeeking && isDualPlaying && (state.audioStarting || (!state.hasStartedPlayback && (nativeGetATime() || 0) < 0.05))) {
                state.audioStarting = false;
                state.launchingPlay = false;
                state.sequence++;
                syncPlaybackState();
                return;
            }

            if (!state.wantPlaying) {
                setBufferSpinner(false);
                clearWatchdog();
                clearPendingWait();
                if (!state.isRetrying && video.readyState === 0 && state.savedMasterTime > 0.05) {
                    reprimeEvictedVideo(state.savedMasterTime, true);
                } else if (isDualPlaying && video.readyState >= 1 && Number.isFinite(nativeGetATime()) && Math.abs(nativeGetVTime() - nativeGetATime()) > 0.05) {
                    setVideoTimeInternally(nativeGetATime());
                }
                if (isControlsVisible) updateTime(true);
                return;
            }

            if (state.isRetrying) return;

            if (state.userSeeking) {
                completeUserSeek();
                return;
            }

            getAuthoritativeDuration();

            if (isPlaybackCompleted() || (isDualPlaying && audio.ended)) {
                if (!state.endedCompleted) onStreamEnded();
                return;
            }

            shield.activate();

            if (isDualPlaying && !nativeGetAPaused()) {
                resyncVideoToLiveAudioOnWake(0);
                if (isControlsVisible) updateTime(true);
                return;
            }

            syncPlaybackState();
            if (isControlsVisible) updateTime(true);
        }

        function onStreamEnded(evt) {
            if (evt && evt.target === video && isDualPlaying) {
                if (!audio.ended) {
                    const rawADur = nativeGetADur() || getAuthoritativeDuration() || 0;
                    const aCurCheck = nativeGetATime() || 0;
                    if (rawADur <= 0 || aCurCheck < rawADur - 0.06) {
                        setBufferSpinner(false);
                        if (state.wantPlaying && !state.isRetrying && nativeGetAPaused() && !state.audioStarting && audio.readyState >= 2 && !audio.seeking) {
                            runInternal(function() { compat.safePlay(nativeAudioPlay); });
                        }
                        return;
                    }
                }
            }
            if (evt && evt.target === audio && isDualPlaying && !nativeGetVEnded() && !isEffectivelyHidden()) {
                const rawVDur = nativeGetVDur() || getAuthoritativeDuration() || 0;
                const vCurCheck = nativeGetVTime() || 0;
                if (rawVDur > 0 && vCurCheck < rawVDur - 0.06) {
                    setBufferSpinner(false);
                    if (state.wantPlaying && !state.isRetrying && nativeGetVPaused() && video.readyState >= 2 && !video.seeking) {
                        runInternal(function() { compat.safePlay(nativeVideoPlay); });
                        ensureFpsCounter();
                    }
                    return;
                }
            }
            if (state.handlingEnded || !state.wantPlaying || state.isRetrying) return;
            state.handlingEnded = true;
            try {
                stopBackgroundVideoWarming(true);
                cancelVideoHold();
                cancelWakeSync();
                clearWakeFrameCheck();
                clearPostRateSyncTimer();
                clearPendingWait();
                clearWatchdog();
                setBufferSpinner(false);
                state.userSeeking = false;
                state.internalVideoSeeking = false;
                state.internalAudioSeeking = false;
                state.launchingPlay = false;
                state.audioStarting = false;
                state.endStallSince = 0;

                if (isMobileMode && sleepMode === 'end') {
                    setSleepTimer('off', true);
                    if (isScreenLocked) setScreenLocked(false, true);
                    const endDurS = getAuthoritativeDuration() || Math.max(nativeGetVTime() || 0, isDualPlaying ? (nativeGetATime() || 0) : 0, state.savedMasterTime || 0);
                    state.bgAudioAllowed = false;
                    state.wantPlaying = false;
                    state.endedCompleted = true;
                    state.endedAtTime = endDurS;
                    state.savedMasterTime = endDurS;
                    autoplayCancelledForEnd = true;
                    closeAllPanels();
                    freezeBothStreams({ alignToAnchor: false });
                    shield.deactivate();
                    updatePlayPauseUI();
                    showSleepEndedBanner();
                    showControls(true);
                    return;
                }

                if (isLooping) {
                    resetFrameStats(video);
                    state.endedCompleted = false;
                    state.endedAtTime = 0;
                    state.wantPlaying = true;
                    beginExternalUserSeek(0);
                    return;
                }

                if (isScreenLocked) {
                    setScreenLocked(false, true);
                }

                const endDur = getAuthoritativeDuration() || Math.max(nativeGetVTime() || 0, isDualPlaying ? (nativeGetATime() || 0) : 0, state.savedMasterTime || 0);
                state.bgAudioAllowed = false;
                state.wantPlaying = false;
                state.endedCompleted = true;
                state.endedAtTime = endDur;
                state.savedMasterTime = endDur;
                freezeBothStreams({ alignToAnchor: false });
                shield.deactivate();
                updateSyncTelemetry();
                updatePlayPauseUI();
                updateTime(true);

                if (isMobileMode) {
                    autoplayCancelledForEnd = false;
                    closeAllPanels();
                    renderMobileEndCard();
                    endOverlay.classList.add('is-visible');
                    subtitleOverlay.style.display = 'none';
                    controls.style.display = 'none';
                    return;
                }

                if (isNaturalEnd && !hasSeekedNearEnd && endDur >= 120) {
                    closeAllPanels();
                    endOverlay.classList.add('is-visible');
                    subtitleOverlay.style.display = 'none';
                    controls.style.display = 'none';
                }
            } finally {
                state.handlingEnded = false;
            }
        }

        function checkStallProgress(isAudioStream, now, isWaitingForData, bufAhead) {
            const el = isAudioStream ? audio : video;
            if (!el || state.isRetrying || state.endedCompleted) return false;
            if (!isWaitingForData || (!state.wantPlaying && !state.userSeeking)) {
                if (isAudioStream) {
                    state.stallProgressSinceA = 0;
                    state.lastStallBufA = bufAhead || 0;
                    state.lastStallRsA = el.readyState || 0;
                } else {
                    state.stallProgressSinceV = 0;
                    state.lastStallBufV = bufAhead || 0;
                    state.lastStallRsV = el.readyState || 0;
                }
                return false;
            }
            const curBuf = typeof bufAhead === 'number' && isFinite(bufAhead) ? bufAhead : 0;
            const rState = el.readyState || 0;
            const since = isAudioStream ? state.stallProgressSinceA : state.stallProgressSinceV;
            const lastBuf = isAudioStream ? state.lastStallBufA : state.lastStallBufV;
            const lastRs = isAudioStream ? state.lastStallRsA : state.lastStallRsV;

            if (!since || curBuf >= lastBuf + 0.08 || rState > lastRs) {
                if (isAudioStream) {
                    state.stallProgressSinceA = now;
                    state.lastStallBufA = curBuf;
                    state.lastStallRsA = rState;
                } else {
                    state.stallProgressSinceV = now;
                    state.lastStallBufV = curBuf;
                    state.lastStallRsV = rState;
                }
                return false;
            }

            const stallLimitMs = getSeekTimeout() >= 3000 ? 11000 : 8500;
            if (now - since >= stallLimitMs) {
                if (isAudioStream) state.stallProgressSinceA = 0;
                else state.stallProgressSinceV = 0;
                queueRetry(isAudioStream ? 'audio' : 'video', 2);
                return true;
            }
            return false;
        }

        function updatePlayPauseUI() {
            const isActuallyPlaying = state.wantPlaying;
            if (isActuallyPlaying) {
                playPausePathEl.setAttribute('d', pauseIcon);
                shield.activate();
            } else {
                playPausePathEl.setAttribute('d', (isMobileMode && state.endedCompleted) ? replayIcon : playIcon);
                shield.deactivate();
                if (!isScreenLocked) showControls(true);
                clearTimeout(hideTimeout);
            }
            if ('mediaSession' in navigator) {
                navigator.mediaSession.playbackState = state.wantPlaying ? 'playing' : 'paused';
            }
            updateMediaSessionPosition(true);
        }

        function playMedia(fromUserGesture = false) {
            clearAutoplayCountdown();
            hideSleepEndedBanner();
            if (fromUserGesture) {
                state.hasUserGesture = true;
                state.initialAutoplayAttempt = false;
                state.pendingBackgroundAutoplay = false;
                ensureSavedAudioEffectUnlocked();
            }
            const dur = getAuthoritativeDuration() || 0;
            if (endOverlay.classList.contains('is-visible')) {
                endOverlay.classList.remove('is-visible');
                controls.style.display = '';
                renderActiveSubtitles();
            }
            if (!state.wantPlaying) {
                state.startupShieldUntil = compat.now() + syncConfig.startupProtectionMs;
            }
            const currentAnchor = getMasterAnchorTime();
            if (isPlaybackCompleted() || (dur > 0 && currentAnchor >= dur - 0.15)) {
                resetFrameStats(video);
                isNaturalEnd = true;
                hasSeekedNearEnd = false;
                state.endedCompleted = false;
                state.endedAtTime = 0;
                state.endStallSince = 0;
                state.savedMasterTime = 0;
                state.wantPlaying = true;
                autoplayCancelledForEnd = false;
                updatePlayPauseUI();
                beginExternalUserSeek(0);
                return;
            }
            if (state.userSeeking) {
                state.wantPlaying = true;
                if (isDualPlaying && isEffectivelyHidden() && canAllowBackgroundAudio()) {
                    state.bgAudioAllowed = true;
                }
                updatePlayPauseUI();
                armNetworkWatchdog();
                setTimeout(completeUserSeek, 0);
                return;
            }
            if (!canPlayBackgroundAudioOnly() && !state.isRetrying && video.readyState === 0 && !video.error) {
                reprimeEvictedVideo(currentAnchor, true);
            }
            state.wantPlaying = true;
            if (isDualPlaying && isEffectivelyHidden() && canAllowBackgroundAudio()) {
                state.bgAudioAllowed = true;
            }
            autoplayCancelledForEnd = false;
            setBufferSpinner(false);
            updatePlayPauseUI();
            syncPlaybackState();
        }

        function pauseMedia() {
            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            state.initialAutoplayAttempt = false;
            state.pendingBackgroundAutoplay = false;
            state.playGraceUntil = 0;
            state.wantPlaying = false;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            state.lastPausedAt = compat.now();
            state.sequence++;
            syncPlaybackState();
            updatePlayPauseUI();
        }

        function togglePlay() {
            const now = compat.now();
            if (now - lastPlayToggle < 180) return;
            lastPlayToggle = now;

            if (!state.wantPlaying) {
                playMedia(true);
            } else {
                pauseMedia();
            }
        }

        function restartFromEnd() {
            clearAutoplayCountdown();
            hideSleepEndedBanner();
            endOverlay.classList.remove('is-visible');
            controls.style.display = '';
            renderActiveSubtitles();
            isNaturalEnd = true;
            autoplayCancelledForEnd = false;
            hasSeekedNearEnd = false;
            resetFrameStats(video);
            state.endedCompleted = false;
            state.endedAtTime = 0;
            state.wantPlaying = true;
            updatePlayPauseUI();
            beginExternalUserSeek(0);
            showControls();
        }

        function setupMediaSessionMetadata() {
            if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
            try {
                const artwork = [];
                if (videoId) {
                    const sizes = [
                        { file: 'mqdefault.jpg', dim: '320x180' },
                        { file: 'hqdefault.jpg', dim: '480x360' },
                        { file: 'maxresdefault.jpg', dim: '1280x720' }
                    ];
                    sizes.forEach(item => {
                        const raw = `${proxyBase}/proxy?url=https://i.ytimg.com/vi/${encodedVideoId}/${item.file}`;
                        try {
                            artwork.push({
                                src: new URL(raw, window.location.href).href,
                                sizes: item.dim,
                                type: 'image/jpeg'
                            });
                        } catch (e) {}
                    });
                } else if (posterSrc) {
                    try {
                        artwork.push({ src: new URL(posterSrc, window.location.href).href, sizes: '512x512', type: 'image/jpeg' });
                    } catch (e) {}
                }

                navigator.mediaSession.metadata = new MediaMetadata({
                    title: invMeta.title || videoId,
                    artist: invMeta.author || '',
                    album: '',
                    artwork: artwork
                });
            } catch (err) {}
        }

        function updateMediaSessionPosition(force = false) {
            if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
            const now = compat.now();
            if (!force && now - lastMediaSessionUpdate < 1000) return;
            if (force && now - lastMediaSessionUpdate < 120) return;
            const dur = getDuration();
            if (!Number.isFinite(dur) || dur <= 0) return;
            const pos = Math.max(0, Math.min(dur, getCurrentTime()));
            const pm = getPrimaryMedia();
            const isCurrentlyBuffering = Boolean(state.buffering || state.userSeeking || pm.paused);
            const activeRate = Math.max(0.25, Math.min(4, getTargetPlaybackRate() || 1));
            const reportedRate = (!state.wantPlaying || isCurrentlyBuffering) ? 1e-7 : activeRate;
            lastMediaSessionUpdate = now;
            try {
                navigator.mediaSession.setPositionState({
                    duration: dur,
                    playbackRate: reportedRate,
                    position: pos
                });
            } catch (err) {
                try {
                    navigator.mediaSession.setPositionState({
                        duration: dur,
                        playbackRate: activeRate,
                        position: pos
                    });
                } catch (e) {}
            }
        }

        setupMediaSessionMetadata();

        if ('mediaSession' in navigator) {
            const setHandler = (action, fn) => {
                try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) {}
            };
            setHandler('play', () => playMedia(true));
            setHandler('pause', pauseMedia);
            setHandler('stop', () => {
                pauseMedia();
                beginExternalUserSeek(0);
            });
            setHandler('seekbackward', (details) => {
                beginExternalUserSeek(Math.max(getCurrentTime() - (details.seekOffset || 10), 0));
            });
            setHandler('seekforward', (details) => {
                const dur = getDuration();
                beginExternalUserSeek(Math.min(getCurrentTime() + (details.seekOffset || 10), dur || 0));
            });
            setHandler('seekto', (details) => {
                if (details && Number.isFinite(details.seekTime)) {
                    beginExternalUserSeek(details.seekTime);
                }
            });
            setHandler('previoustrack', () => {
                beginExternalUserSeek(0);
                if (!state.wantPlaying) playMedia(true);
            });
            if (hasRecommendations) {
                setHandler('nexttrack', () => {
                    const nextRec = invMeta.recommendations[0];
                    if (nextRec && nextRec.videoId) {
                        navigateToVideo(nextRec.videoId, isMobileMode);
                    }
                });
            }
        }

        function applySubStyleToOverlay() {
            const fontMap = {
                sans: '"PokeTube Flex", Arial, Helvetica, sans-serif',
                mono: 'ui-monospace, Consolas, "Courier New", monospace',
                serif: 'Georgia, "Times New Roman", serif',
                casual: '"Comic Sans MS", "Segoe Print", "PokeTube Flex", cursive'
            };
            const edgeMap = {
                none: 'none',
                dropshadow: '2px 2px 3px rgba(0, 0, 0, 0.92), 0 0 6px rgba(0, 0, 0, 0.7)',
                raised: '0 1px 0 rgba(0, 0, 0, 0.9), 0 2px 0 rgba(0, 0, 0, 0.7), 0 3px 4px rgba(0, 0, 0, 0.65)',
                depressed: '0 -1px 0 rgba(0, 0, 0, 0.9), 0 1px 1px rgba(255, 255, 255, 0.35)',
                uniform: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 0 3px #000'
            };
            const scaleNum = Math.max(50, Math.min(200, Number(subStyleState.size) || 100)) / 100;
            const bgAlpha = Math.max(0, Math.min(1, Number(subStyleState.bgOpacity)));
            const minPx = (13 * scaleNum).toFixed(1);
            const prefVmin = (3.2 * scaleNum).toFixed(2);
            const maxPx = (26 * scaleNum).toFixed(1);

            const fontVal = fontMap[subStyleState.font] || fontMap.sans;
            const sizeVal = `clamp(${minPx}px, ${prefVmin}vmin, ${maxPx}px)`;
            const colorVal = subStyleState.color || '#ffffff';
            const bgVal = `rgba(8, 8, 8, ${Number.isFinite(bgAlpha) ? bgAlpha : 0.75})`;
            const edgeVal = edgeMap[subStyleState.edge] || 'none';

            subtitleOverlay.style.setProperty('--sub-font', fontVal);
            subtitleOverlay.style.setProperty('--sub-size', sizeVal);
            subtitleOverlay.style.setProperty('--sub-color', colorVal);
            subtitleOverlay.style.setProperty('--sub-bg', bgVal);
            subtitleOverlay.style.setProperty('--sub-edge', edgeVal);

            if (isMobileMode && mobileZoomOverlay) {
                mobileZoomOverlay.style.setProperty('--sub-font', fontVal);
                mobileZoomOverlay.style.setProperty('--sub-size', sizeVal);
                mobileZoomOverlay.style.setProperty('--sub-color', colorVal);
                mobileZoomOverlay.style.setProperty('--sub-bg', bgVal);
                mobileZoomOverlay.style.setProperty('--sub-edge', edgeVal);
            }
        }

        function renderActiveSubtitles() {
            subtitleOverlay.textContent = '';
            const previewOpen = Boolean(substylePanel && substylePanel.classList.contains('is-open'));
            if (endOverlay.classList.contains('is-visible')) {
                subtitleOverlay.style.display = 'none';
                return;
            }
            if (activeSubIdx < 0 || !video.textTracks || !video.textTracks[activeSubIdx]) {
                if (previewOpen) {
                    subtitleOverlay.style.display = 'flex';
                    const block = document.createElement('div');
                    block.className = 'subtitle-cue-block';
                    const line = document.createElement('span');
                    line.className = 'subtitle-cue-line';
                    line.textContent = 'Subtitles look like this';
                    block.appendChild(line);
                    subtitleOverlay.appendChild(block);
                } else {
                    subtitleOverlay.style.display = 'none';
                }
                return;
            }

            const track = video.textTracks[activeSubIdx];
            const activeCues = track.activeCues;
            if (!activeCues || activeCues.length === 0) {
                if (previewOpen) {
                    subtitleOverlay.style.display = 'flex';
                    const block = document.createElement('div');
                    block.className = 'subtitle-cue-block';
                    const line = document.createElement('span');
                    line.className = 'subtitle-cue-line';
                    line.textContent = 'Subtitles look like this';
                    block.appendChild(line);
                    subtitleOverlay.appendChild(block);
                } else {
                    subtitleOverlay.style.display = 'none';
                }
                return;
            }

            const seen = new Set();
            let renderedCount = 0;
            for (let i = 0; i < activeCues.length; i++) {
                const cue = activeCues[i];
                if (!cue) continue;
                const rawText = String(cue.text || '').trim();
                if (!rawText || seen.has(rawText)) continue;
                seen.add(rawText);

                const block = document.createElement('div');
                block.className = 'subtitle-cue-block';
                const line = document.createElement('span');
                line.className = 'subtitle-cue-line';
                if (typeof cue.getCueAsHTML === 'function') {
                    try {
                        line.appendChild(sanitizeCueFragment(cue.getCueAsHTML()));
                    } catch (e) {
                        line.textContent = rawText;
                    }
                } else {
                    line.textContent = rawText;
                }
                block.appendChild(line);
                subtitleOverlay.appendChild(block);
                renderedCount++;
            }
            subtitleOverlay.style.display = renderedCount > 0 ? 'flex' : 'none';
        }

        function saveSubPref(idx) {
            try {
                const cap = idx >= 0 && invMeta.captions[idx] ? invMeta.captions[idx] : null;
                localStorage.setItem('poke_embed_subpref', JSON.stringify({
                    enabled: idx >= 0,
                    label: cap ? cap.label : '',
                    lang: cap ? cap.lang : ''
                }));
            } catch (err) {}
        }

        function findMatchingSubIdx(preferredLangs, preferredLabel) {
            if (!hasCaptions) return -1;
            if (preferredLabel) {
                const byLabel = invMeta.captions.findIndex(c => c.label.toLowerCase() === preferredLabel.toLowerCase());
                if (byLabel !== -1) return byLabel;
            }
            const langs = (preferredLangs || []).filter(Boolean).map(l => String(l).toLowerCase());
            for (let i = 0; i < langs.length; i++) {
                const rawLang = langs[i];
                const base = rawLang.split('-')[0];
                let idx = invMeta.captions.findIndex(c => c.lang && (c.lang.toLowerCase() === rawLang || c.lang.toLowerCase().split('-')[0] === base));
                if (idx !== -1) return idx;
                let displayName = '';
                try {
                    displayName = new Intl.DisplayNames(['en'], { type: 'language' }).of(base) || '';
                } catch (err) {}
                if (displayName) {
                    const dnLower = displayName.toLowerCase();
                    idx = invMeta.captions.findIndex(c => c.label.toLowerCase().includes(dnLower));
                    if (idx !== -1) return idx;
                }
            }
            return -1;
        }

        function setSubtitleTrack(idx, silent = false, shouldSave = true) {
            activeSubIdx = idx;
            if (idx >= 0) lastEnabledSubIdx = idx;
            if (shouldSave) saveSubPref(idx);
            if (video.textTracks) {
                for (let i = 0; i < video.textTracks.length; i++) {
                    const track = video.textTracks[i];
                    if (!track.__pokeCueBound) {
                        track.__pokeCueBound = true;
                        track.addEventListener('cuechange', renderActiveSubtitles);
                    }
                    track.mode = i === idx ? 'hidden' : 'disabled';
                }
            }
            renderActiveSubtitles();

            const subValEl = controls.querySelector('.subtitles-value');
            const ccBtnEl = controls.querySelector('.cc-btn');
            const ccPathEl = controls.querySelector('.cc-path');
            const subItems = controls.querySelectorAll('.subtitle-list-item');

            subItems.forEach(item => {
                const itemIdx = parseInt(item.getAttribute('data-sub-idx'), 10);
                item.classList.toggle('is-active', itemIdx === idx);
            });

            if (idx >= 0 && invMeta.captions[idx]) {
                if (subValEl) subValEl.innerText = invMeta.captions[idx].label;
                if (ccBtnEl) ccBtnEl.classList.add('is-active');
                if (isMobileMode && ccPathEl) ccPathEl.setAttribute('d', ccIcon);
                if (!silent && !isMobileMode) showToast(`Subtitles: ${invMeta.captions[idx].label}`, 1800);
            } else {
                if (subValEl) subValEl.innerText = 'Off';
                if (ccBtnEl) ccBtnEl.classList.remove('is-active');
                if (isMobileMode && ccPathEl) ccPathEl.setAttribute('d', ccOutlineIcon);
                if (!silent && !isMobileMode) showToast('Subtitles: Off', 1800);
            }
        }

        function toggleSubtitles() {
            if (!hasCaptions) return;
            if (activeSubIdx >= 0) {
                setSubtitleTrack(-1);
            } else {
                setSubtitleTrack(lastEnabledSubIdx < invMeta.captions.length ? lastEnabledSubIdx : 0);
            }
        }

        function syncSubStyleSelects() {
            if (substyleFontSel) substyleFontSel.value = subStyleState.font;
            if (substyleSizeSel) substyleSizeSel.value = subStyleState.size;
            if (substyleColorSel) substyleColorSel.value = subStyleState.color;
            if (substyleBgSel) substyleBgSel.value = subStyleState.bgOpacity;
            if (substyleEdgeSel) substyleEdgeSel.value = subStyleState.edge;
            applySubStyleToOverlay();
        }

        syncSubStyleSelects();

        video.querySelectorAll('track').forEach(trackEl => {
            trackEl.addEventListener('load', renderActiveSubtitles);
        });

        function formatCountdownText(ms) {
            const totalSec = Math.max(0, Math.ceil(ms / 1000));
            const h = Math.floor(totalSec / 3600);
            const m = Math.floor((totalSec % 3600) / 60);
            const s = totalSec % 60;
            if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            return `${m}:${String(s).padStart(2, '0')}`;
        }

        function hideSleepEndedBanner() {
            if (sleepEndedBanner) sleepEndedBanner.classList.remove('is-visible');
        }

        function showSleepEndedBanner() {
            if (sleepEndedBanner) sleepEndedBanner.classList.add('is-visible');
        }

        function updateSleepUI() {
            if (!sleepValueEl) return;
            if (sleepMode === 'off') {
                sleepValueEl.innerText = 'Off';
            } else if (sleepMode === 'end') {
                sleepValueEl.innerText = 'End of video';
            } else {
                const remain = Math.max(0, sleepEndTime - compat.now());
                sleepValueEl.innerText = formatCountdownText(remain);
            }
        }

        function setSleepTimer(val, silent = false) {
            if (!isMobileMode) return;
            clearInterval(sleepTickInterval);
            sleepTickInterval = null;
            hideSleepEndedBanner();

            sleepListItems.forEach(item => {
                item.classList.toggle('is-active', item.getAttribute('data-sleep-val') === String(val));
            });

            if (val === 'off') {
                sleepMode = 'off';
                sleepEndTime = 0;
                updateSleepUI();
                if (!silent) showToast('Sleep timer: Off', 1800);
                return;
            }

            if (val === 'end') {
                sleepMode = 'end';
                sleepEndTime = 0;
                updateSleepUI();
                if (!silent) showToast('Sleep timer: End of video', 2000);
                return;
            }

            const mins = parseInt(val, 10);
            if (!Number.isFinite(mins) || mins <= 0) return;

            sleepMode = 'timer';
            sleepEndTime = compat.now() + mins * 60 * 1000;
            updateSleepUI();
            if (!silent) showToast(`Sleep timer set for ${mins} min`, 2000);

            sleepTickInterval = setInterval(() => {
                if (sleepMode !== 'timer') {
                    clearInterval(sleepTickInterval);
                    sleepTickInterval = null;
                    return;
                }
                const remain = sleepEndTime - compat.now();
                if (remain <= 0) {
                    clearInterval(sleepTickInterval);
                    sleepTickInterval = null;
                    sleepMode = 'off';
                    sleepEndTime = 0;
                    sleepListItems.forEach(item => {
                        item.classList.toggle('is-active', item.getAttribute('data-sleep-val') === 'off');
                    });
                    updateSleepUI();
                    if (isScreenLocked) setScreenLocked(false, true);
                    closeAllPanels();
                    pauseMedia();
                    showSleepEndedBanner();
                    showControls(true);
                } else {
                    updateSleepUI();
                }
            }, 1000);
        }

        function showLockUnlockPill() {
            if (!mobileLockOverlay || !isScreenLocked) return;
            mobileLockOverlay.classList.add('is-pill-visible');
            clearTimeout(lockPillTimer);
            lockPillTimer = setTimeout(() => {
                if (mobileLockOverlay) mobileLockOverlay.classList.remove('is-pill-visible');
            }, 2500);
        }

        function setScreenLocked(locked, silent = false) {
            if (!isMobileMode || !mobileLockOverlay) return;
            const nextLocked = Boolean(locked);
            isScreenLocked = nextLocked;
            clearTimeout(lockPillTimer);

            if (isScreenLocked) {
                closeAllPanels();
                clearTimeout(hideTimeout);
                isControlsVisible = false;
                controls.classList.add('is-screen-locked');
                controls.classList.add('is-controls-hidden');
                wrapper.classList.remove('has-controls-visible');
                mobileLockOverlay.setAttribute('aria-hidden', 'false');
                showLockUnlockPill();
                if (!silent) showToast('Screen locked', 1600);
            } else {
                controls.classList.remove('is-screen-locked');
                mobileLockOverlay.classList.remove('is-pill-visible');
                mobileLockOverlay.setAttribute('aria-hidden', 'true');
                showControls();
                if (!silent) showToast('Screen unlocked', 1600);
            }
        }

        function updateAutoplayUI(silent = false) {
            if (!autoplayBtn) return;
            autoplayBtn.classList.toggle('is-on', isAutoplayEnabled);
            autoplayBtn.setAttribute('aria-checked', isAutoplayEnabled ? 'true' : 'false');
            autoplayBtn.setAttribute('title', isAutoplayEnabled ? 'Autoplay is on' : 'Autoplay is off');
            if (autoplayTrack) {
                autoplayTrack.style.background = isAutoplayEnabled ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.24)';
            }
            if (autoplayThumb) {
                autoplayThumb.style.background = '#ffffff';
                autoplayThumb.style.transform = isAutoplayEnabled ? 'translateX(16px)' : 'translateX(0px)';
            }
            if (autoplaySvg) {
                autoplaySvg.setAttribute('fill', '#0f0f0f');
            }
            if (autoplayPath) {
                autoplayPath.setAttribute('d', isAutoplayEnabled ? playIcon : pauseIcon);
            }
            if (!silent) {
                showToast(isAutoplayEnabled ? 'Autoplay is on' : 'Autoplay is off', 1800);
            }
        }

        function toggleAutoplay() {
            isAutoplayEnabled = !isAutoplayEnabled;
            writeAutoplayPref(isAutoplayEnabled);
            updateAutoplayUI(false);
        }

        if (autoplayBtn) {
            autoplayBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                toggleAutoplay();
                showControls();
            });
        }

        function isInFullscreen() {
            return Boolean(
                document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.mozFullScreenElement ||
                document.msFullscreenElement ||
                isPseudoFullscreen
            );
        }

        function syncFullscreenState() {
            markFrameStatsUnsteady(1400);
            const fs = isInFullscreen();
            wrapper.classList.toggle('is-fullscreen', fs);
            wrapper.classList.toggle('is-pseudo-fullscreen', isPseudoFullscreen);
            if (fsPathEl) {
                if (isMobileMode) {
                    fsPathEl.setAttribute('d', fs ? mobileFsExitIcon : mobileFsEnterIcon);
                } else {
                    fsPathEl.setAttribute('d', fs ? fullscreenExitIcon : fullscreenIcon);
                }
            }
            if (!fs && isMobileMode) {
                resetVideoZoom();
                hideZoomCenterFeedback();
                setMobileDescOpen(false);
                setMoreVideosOpen(false);
                controls.classList.remove('is-mobile-more-dragging');
                requestAnimationFrame(() => {
                    ambientController.syncBounds();
                    ambientController.drawOnce();
                    syncTopTitleBounds();
                });
                setTimeout(() => {
                    ambientController.syncBounds();
                    ambientController.drawOnce();
                    syncTopTitleBounds();
                }, 100);
                try {
                    if (screen.orientation && typeof screen.orientation.unlock === 'function') {
                        screen.orientation.unlock();
                    }
                } catch (e) {}
            } else if (fs && isMobileMode) {
                if (isZoomedToFit) {
                    const nextFit = getZoomToFitScale();
                    if (nextFit > 1.02) {
                        videoZoomScale = nextFit;
                        videoPanX = 0;
                        videoPanY = 0;
                        updateZoomIndicatorUI();
                    } else {
                        resetVideoZoom();
                    }
                } else {
                    clampVideoPan();
                }
                requestAnimationFrame(() => {
                    ambientController.syncBounds();
                    ambientController.drawOnce();
                    syncTopTitleBounds();
                });
                setTimeout(() => {
                    ambientController.syncBounds();
                    ambientController.drawOnce();
                    syncTopTitleBounds();
                }, 120);
                try {
                    if (screen.orientation && typeof screen.orientation.lock === 'function') {
                        const isPortraitVideo = video.videoHeight > video.videoWidth && video.videoWidth > 0;
                        screen.orientation.lock(isPortraitVideo ? 'portrait' : 'landscape').catch(() => {});
                    }
                } catch (e) {}
            } else {
                requestAnimationFrame(syncTopTitleBounds);
            }
        }

        function enterFullscreen() {
            closeAllPanels();
            const req = wrapper.requestFullscreen ||
                wrapper.webkitRequestFullscreen ||
                wrapper.mozRequestFullScreen ||
                wrapper.msRequestFullscreen;

            if (typeof req === 'function') {
                const res = req.call(wrapper);
                if (res && typeof res.catch === 'function') {
                    res.catch(() => {
                        if (isMobileMode) {
                            isPseudoFullscreen = true;
                            syncFullscreenState();
                            try { window.parent.postMessage({ type: 'poke:fullscreen', fullscreen: true }, '*'); } catch (e) {}
                        }
                    });
                }
            } else if (isMobileMode) {
                isPseudoFullscreen = true;
                syncFullscreenState();
                try { window.parent.postMessage({ type: 'poke:fullscreen', fullscreen: true }, '*'); } catch (e) {}
            }
        }

        function exitFullscreen() {
            closeAllPanels();
            if (isPseudoFullscreen) {
                isPseudoFullscreen = false;
                syncFullscreenState();
                try { window.parent.postMessage({ type: 'poke:fullscreen', fullscreen: false }, '*'); } catch (e) {}
                return;
            }
            const exit = document.exitFullscreen ||
                document.webkitExitFullscreen ||
                document.mozCancelFullScreen ||
                document.msExitFullscreen;
            if (typeof exit === 'function' && (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)) {
                try {
                    const res = exit.call(document);
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                } catch (e) {}
            }
        }

        function toggleFullscreen() {
            if (!isInFullscreen()) {
                enterFullscreen();
            } else {
                exitFullscreen();
            }
        }

        ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evtName => {
            document.addEventListener(evtName, syncFullscreenState);
        });

        const ambientController = (function createAmbientController() {
            if (!isMobileMode) {
                return {
                    toggle() {},
                    apply() {},
                    pause() {},
                    start() {},
                    sync() {},
                    syncBounds() {},
                    drawOnce() {},
                    resetForSourceChange() {},
                    hide() {}
                };
            }

            const CONFIG = {
                internalWidth: 64,
                internalHeight: 36,
                displayMaxDim: 48,
                interval: 50
            };

            const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            let ambientEnabled = initialAmbientEnabled;
            let ambientLayer = null;
            let canvas1 = null;
            let ctx1 = null;
            let sampleCanvas = null;
            let sampleCtx = null;
            let softCanvas = null;
            let softCtx = null;
            let supportsCtxFilter = false;
            let observer = null;
            let resizeObserver = null;
            let isVisible = true;
            let hasAmbientSpace = false;
            let rafId = 0;
            let sampleTimer = 0;
            let seekFollowupTimer = 0;
            let seekRafId = 0;
            let running = false;
            let hasDrawnFrame = false;
            let hasFirstBlend = false;
            let lastDrawTime = 0;
            let lastDrawnMediaTime = -1;
            let avgDrawCostMs = 1.5;
            let lastBoundsKey = '';

            const isZoomingActive = () =>
                Boolean(isPinchZooming || isZoomedToFit || videoZoomScale > 1.005);

            const isSurfaceReady = () =>
                ambientEnabled &&
                Boolean(ambientLayer && canvas1 && ctx1 && sampleCanvas && sampleCtx) &&
                !isZoomingActive() &&
                !document.hidden &&
                (isVisible || isInFullscreen()) &&
                video.style.display !== 'none';

            const canSampleVideo = () =>
                isSurfaceReady() &&
                hasAmbientSpace &&
                state.videoRevealed &&
                !video.seeking &&
                !isSwitchingQuality &&
                video.readyState >= 2 &&
                video.videoWidth > 0 &&
                video.videoHeight > 0;

            const canRun = () =>
                canSampleVideo() &&
                !nativeGetVPaused() &&
                !nativeGetVEnded();

            function stopLoop() {
                running = false;
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                if (sampleTimer) {
                    clearTimeout(sampleTimer);
                    sampleTimer = 0;
                }
            }

            function clearSeekFollowups() {
                if (seekFollowupTimer) {
                    clearTimeout(seekFollowupTimer);
                    seekFollowupTimer = 0;
                }
                if (seekRafId) {
                    cancelAnimationFrame(seekRafId);
                    seekRafId = 0;
                }
            }

            function computeIntervalMs() {
                const rate = getTargetPlaybackRate();
                const base = prefersReducedMotion ? 320 : (rate > 1.25 ? 90 : CONFIG.interval);
                const costMultiplier = rate > 1.25 ? 20 : 14;
                const adaptiveFloor = Math.round(avgDrawCostMs * costMultiplier);
                return Math.max(base, Math.min(450, adaptiveFloor));
            }

            function ensureSoftCanvas() {
                if (!sampleCanvas) return false;
                const sw = Math.max(10, Math.round(sampleCanvas.width / 3.5));
                const sh = Math.max(8, Math.round(sampleCanvas.height / 3.5));
                if (!softCanvas) {
                    softCanvas = document.createElement('canvas');
                    softCtx = softCanvas.getContext('2d', { alpha: false, desynchronized: true, willReadFrequently: false });
                }
                if (softCanvas.width !== sw || softCanvas.height !== sh) {
                    softCanvas.width = sw;
                    softCanvas.height = sh;
                }
                return Boolean(softCtx);
            }

            function clearCanvases() {
                if (sampleCtx && sampleCanvas) {
                    sampleCtx.globalAlpha = 1;
                    sampleCtx.fillStyle = '#000000';
                    sampleCtx.fillRect(0, 0, sampleCanvas.width, sampleCanvas.height);
                    sampleCtx.globalAlpha = 0.4;
                }
                if (ctx1 && canvas1) {
                    ctx1.filter = 'none';
                    ctx1.globalAlpha = 1;
                    ctx1.fillStyle = '#000000';
                    ctx1.fillRect(0, 0, canvas1.width, canvas1.height);
                }
                hasDrawnFrame = false;
                hasFirstBlend = false;
                lastDrawnMediaTime = -1;
            }

            function destroyAmbientDom() {
                stopLoop();
                clearSeekFollowups();
                hasAmbientSpace = false;
                hasDrawnFrame = false;
                hasFirstBlend = false;
                lastDrawnMediaTime = -1;
                lastBoundsKey = '';
                if (observer) {
                    try { observer.disconnect(); } catch (_) {}
                    observer = null;
                }
                if (resizeObserver) {
                    try { resizeObserver.disconnect(); } catch (_) {}
                    resizeObserver = null;
                }
                if (canvas1) {
                    canvas1.width = 0;
                    canvas1.height = 0;
                }
                if (sampleCanvas) {
                    sampleCanvas.width = 0;
                    sampleCanvas.height = 0;
                }
                if (softCanvas) {
                    softCanvas.width = 0;
                    softCanvas.height = 0;
                }
                if (ambientLayer && ambientLayer.parentNode) {
                    ambientLayer.parentNode.removeChild(ambientLayer);
                }
                ambientLayer = null;
                canvas1 = null;
                ctx1 = null;
                sampleCanvas = null;
                sampleCtx = null;
                softCanvas = null;
                softCtx = null;
            }

            function syncCanvasResolution() {
                if (!sampleCanvas || !canvas1 || !video.videoWidth || !video.videoHeight) return;
                const ratio = video.videoWidth / video.videoHeight;
                if (!Number.isFinite(ratio) || ratio <= 0) return;

                let nextSW = CONFIG.internalWidth;
                let nextSH = 36;
                let nextDW = CONFIG.displayMaxDim;
                let nextDH = 27;

                if (ratio >= 1) {
                    nextSW = CONFIG.internalWidth;
                    nextSH = Math.max(16, Math.round(CONFIG.internalWidth / ratio));
                    nextDW = CONFIG.displayMaxDim;
                    nextDH = Math.max(16, Math.round(CONFIG.displayMaxDim / ratio));
                } else {
                    nextSH = CONFIG.internalWidth;
                    nextSW = Math.max(16, Math.round(CONFIG.internalWidth * ratio));
                    nextDH = CONFIG.displayMaxDim;
                    nextDW = Math.max(16, Math.round(CONFIG.displayMaxDim * ratio));
                }

                if (sampleCanvas.width !== nextSW || sampleCanvas.height !== nextSH) {
                    CONFIG.internalHeight = nextSH;
                    sampleCanvas.width = nextSW;
                    sampleCanvas.height = nextSH;
                    sampleCtx.globalAlpha = 0.15;
                    hasDrawnFrame = false;
                    hasFirstBlend = false;
                    lastDrawnMediaTime = -1;
                }
                if (canvas1.width !== nextDW || canvas1.height !== nextDH) {
                    canvas1.width = nextDW;
                    canvas1.height = nextDH;
                }
            }

            function ensureAmbientDom() {
                if (ambientLayer && canvas1 && ctx1 && sampleCanvas && sampleCtx) return true;

                ambientLayer = document.createElement('div');
                ambientLayer.className = 'ambient-layer';
                ambientLayer.setAttribute('aria-hidden', 'true');
                Object.assign(ambientLayer.style, {
                    position: 'absolute',
                    inset: '0',
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    backgroundColor: '#000',
                    filter: 'none',
                    backdropFilter: 'none',
                    pointerEvents: 'none'
                });
                ambientLayer.addEventListener('contextmenu', (evt) => evt.preventDefault());

                sampleCanvas = document.createElement('canvas');
                sampleCanvas.width = CONFIG.internalWidth;
                sampleCanvas.height = CONFIG.internalHeight;
                sampleCtx = sampleCanvas.getContext('2d', {
                    alpha: false,
                    desynchronized: true,
                    willReadFrequently: false
                });

                canvas1 = document.createElement('canvas');
                canvas1.className = 'ambient-canvas';
                canvas1.setAttribute('aria-hidden', 'true');
                canvas1.width = CONFIG.displayMaxDim;
                canvas1.height = 27;
                Object.assign(canvas1.style, {
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    imageRendering: 'auto',
                    pointerEvents: 'none',
                    filter: 'none',
                    opacity: '0.72',
                    transform: 'translateZ(0)',
                    backfaceVisibility: 'hidden',
                    contain: 'strict'
                });

                ambientLayer.appendChild(canvas1);
                wrapper.insertBefore(ambientLayer, wrapper.firstChild);

                ctx1 = canvas1.getContext('2d', {
                    alpha: false,
                    desynchronized: true,
                    willReadFrequently: false
                });

                supportsCtxFilter = false;
                if (ctx1 && 'filter' in ctx1) {
                    try {
                        ctx1.filter = 'blur(1px)';
                        supportsCtxFilter = ctx1.filter === 'blur(1px)';
                        ctx1.filter = 'none';
                    } catch (_) {
                        supportsCtxFilter = false;
                    }
                }

                clearCanvases();

                if ('IntersectionObserver' in window) {
                    observer = new IntersectionObserver((entries) => {
                        const entry = entries[0];
                        isVisible = Boolean((entry && (entry.isIntersecting || entry.intersectionRatio > 0)) || isInFullscreen());
                        if (isSurfaceReady()) {
                            if (canSampleVideo()) {
                                drawFrame(true, CONFIG.interval);
                                startLoop();
                            }
                        } else {
                            stopLoop();
                        }
                    }, { threshold: 0 });
                    observer.observe(wrapper);
                }

                if (typeof window.ResizeObserver === 'function') {
                    resizeObserver = new ResizeObserver(() => {
                        if (!ambientEnabled) return;
                        syncBounds();
                        if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                    });
                    resizeObserver.observe(wrapper);
                }

                return Boolean(ctx1 && sampleCtx);
            }

            function drawFrame(instant, elapsedMs) {
                if (!canSampleVideo()) return false;
                syncCanvasResolution();
                const curMediaTime = nativeGetVTime() || 0;
                if (!instant && hasDrawnFrame && lastDrawnMediaTime >= 0 && Math.abs(curMediaTime - lastDrawnMediaTime) < 0.015) {
                    return false;
                }

                const useInstant = Boolean(instant || !hasDrawnFrame || prefersReducedMotion);
                if (useInstant) {
                    sampleCtx.globalAlpha = 1;
                    hasFirstBlend = true;
                } else if (!hasFirstBlend) {
                    sampleCtx.globalAlpha = 0.4;
                    hasFirstBlend = true;
                } else {
                    const dt = Math.max(25, elapsedMs || CONFIG.interval);
                    sampleCtx.globalAlpha = Math.max(0.12, Math.min(0.65, 0.15 * (dt / CONFIG.interval)));
                }

                const t0 = compat.perfNow();
                try {
                    sampleCtx.drawImage(video, 0, 0, sampleCanvas.width, sampleCanvas.height);
                } catch (_) {
                    return false;
                }
                const costMs = Math.max(0, compat.perfNow() - t0);
                if (costMs < 120) {
                    avgDrawCostMs = avgDrawCostMs * 0.7 + costMs * 0.3;
                }

                if (supportsCtxFilter) {
                    ctx1.globalAlpha = 1;
                    ctx1.imageSmoothingEnabled = true;
                    try { ctx1.imageSmoothingQuality = 'high'; } catch (_) {}
                    ctx1.filter = 'blur(4.5px) saturate(1.45) brightness(1.06)';
                    ctx1.drawImage(sampleCanvas, -5, -5, canvas1.width + 10, canvas1.height + 10);
                    ctx1.filter = 'none';
                } else if (ensureSoftCanvas()) {
                    softCtx.globalAlpha = 1;
                    softCtx.imageSmoothingEnabled = true;
                    softCtx.drawImage(sampleCanvas, 0, 0, softCanvas.width, softCanvas.height);
                    ctx1.imageSmoothingEnabled = true;
                    try { ctx1.imageSmoothingQuality = 'high'; } catch (_) {}
                    ctx1.globalAlpha = 1;
                    ctx1.drawImage(softCanvas, -3, -3, canvas1.width + 6, canvas1.height + 6);
                    ctx1.globalAlpha = 0.5;
                    ctx1.drawImage(softCanvas, -1, -3, canvas1.width + 6, canvas1.height + 6);
                    ctx1.globalAlpha = 0.34;
                    ctx1.drawImage(softCanvas, -3, -1, canvas1.width + 6, canvas1.height + 6);
                    ctx1.globalAlpha = 0.25;
                    ctx1.drawImage(softCanvas, -1, -1, canvas1.width + 6, canvas1.height + 6);
                    ctx1.globalAlpha = 1;
                }

                if (ambientLayer.style.display !== 'block') {
                    ambientLayer.style.display = 'block';
                }
                if (canvas1.style.display !== 'block') {
                    canvas1.style.display = 'block';
                }

                hasDrawnFrame = true;
                lastDrawnMediaTime = curMediaTime;
                return true;
            }

            function scheduleNextFrame() {
                if (!running || !canRun()) {
                    stopLoop();
                    return;
                }
                const targetInterval = computeIntervalMs();
                if (targetInterval <= 65 && !prefersReducedMotion) {
                    rafId = requestAnimationFrame(loop);
                } else {
                    sampleTimer = setTimeout(() => {
                        sampleTimer = 0;
                        loop(compat.perfNow());
                    }, Math.max(40, targetInterval));
                }
            }

            function loop(now) {
                rafId = 0;
                if (!running || !canRun()) {
                    stopLoop();
                    return;
                }
                const elapsed = now - lastDrawTime;
                const targetInterval = computeIntervalMs();
                if (elapsed >= targetInterval) {
                    drawFrame(false, elapsed);
                    lastDrawTime = now;
                }
                scheduleNextFrame();
            }

            function startLoop() {
                if (running || !canRun()) return;
                running = true;
                drawFrame(!hasDrawnFrame, CONFIG.interval);
                lastDrawTime = compat.perfNow();
                scheduleNextFrame();
            }

            function watchdog() {
                if (canRun() && (!running || compat.perfNow() - lastDrawTime > Math.max(500, computeIntervalMs() * 3))) {
                    running = false;
                    startLoop();
                }
            }

            function applyFullSizeVideo(animate = false) {
                lastBoundsKey = '';
                video.classList.add('is-ambient-off');
                video.style.backgroundColor = '#000';
                video.style.maxWidth = '100%';
                video.style.maxHeight = '100%';
                video.style.minHeight = '0';
                video.style.objectFit = 'contain';
                clampVideoPan();
                applyVideoTransform(false, animate);
            }

            function syncBounds(animate = false) {
                if (!ambientEnabled || isZoomingActive() || video.style.display === 'none') {
                    hasAmbientSpace = false;
                    if (!ambientEnabled) {
                        destroyAmbientDom();
                    } else if (ambientLayer) {
                        ambientLayer.style.display = 'none';
                        stopLoop();
                    }
                    applyFullSizeVideo(animate);
                    return;
                }

                const wW = wrapper.clientWidth || 0;
                const wH = wrapper.clientHeight || 0;
                if (!wW || !wH) return;

                if (!ensureAmbientDom()) {
                    applyFullSizeVideo(animate);
                    return;
                }

                if (isInFullscreen()) {
                    isVisible = true;
                }

                const fs = isInFullscreen();
                const isVertical = wH > wW;
                const cand = getActiveCandidate();
                const vW = video.videoWidth || (cand && cand.width) || 16;
                const vH = video.videoHeight || (cand && cand.height) || 9;
                const boundsKey = `${wW}x${wH}|${fs ? 1 : 0}|${vW}x${vH}|${state.videoRevealed ? 1 : 0}`;

                if (boundsKey !== lastBoundsKey) {
                    lastBoundsKey = boundsKey;
                    const videoRatio = (vW > 0 && vH > 0) ? (vW / vH) : (16 / 9);

                    let fitW = wW;
                    let fitH = wH;

                    if (fs && isVertical) {
                        const minVertGap = Math.round(Math.max(20, Math.min(56, wH * 0.05)));
                        const minSideGap = videoRatio < 1 ? Math.round(Math.max(8, Math.min(28, wW * 0.03))) : 0;
                        const availW = Math.max(2, wW - minSideGap * 2);
                        const availH = Math.max(2, wH - minVertGap * 2);

                        if (availW / availH > videoRatio) {
                            fitH = availH;
                            fitW = Math.round(fitH * videoRatio);
                        } else {
                            fitW = availW;
                            fitH = Math.round(fitW / videoRatio);
                        }
                    } else if (fs) {
                        const minSideGap = Math.round(Math.max(20, Math.min(56, wW * 0.04)));
                        const minVertGap = Math.round(Math.max(10, Math.min(36, wH * 0.035)));
                        const availW = Math.max(2, wW - minSideGap * 2);
                        const availH = Math.max(2, wH - minVertGap * 2);

                        if (availW / availH > videoRatio) {
                            fitH = availH;
                            fitW = Math.round(fitH * videoRatio);
                        } else {
                            fitW = availW;
                            fitH = Math.round(fitW / videoRatio);
                        }
                    } else {
                        const sideLine = Math.round(Math.max(8, Math.min(14, wW * 0.025)));
                        const vertLine = Math.round(Math.max(6, Math.min(14, wH * 0.025)));
                        const availW = Math.max(2, wW - sideLine * 2);
                        const availH = Math.max(2, wH - vertLine * 2);

                        if (availW / availH > videoRatio) {
                            fitH = availH;
                            fitW = Math.round(fitH * videoRatio);
                        } else {
                            fitW = availW;
                            fitH = Math.round(fitW / videoRatio);
                        }
                    }

                    fitW = Math.max(2, Math.floor(fitW) & ~1);
                    fitH = Math.max(2, Math.floor(fitH) & ~1);

                    video.classList.remove('is-ambient-off');
                    video.style.width = fitW + 'px';
                    video.style.height = fitH + 'px';
                    video.style.maxWidth = 'none';
                    video.style.maxHeight = 'none';
                    video.style.minHeight = '0';
                    video.style.objectFit = 'contain';
                    video.style.backgroundColor = '#000';
                    applyVideoTransform(true, false);

                    hasAmbientSpace = (wW - fitW > 2) || (wH - fitH > 2);
                }

                if (!hasAmbientSpace) {
                    ambientLayer.style.display = 'none';
                    stopLoop();
                    return;
                }

                syncCanvasResolution();

                if (!state.videoRevealed) {
                    ambientLayer.style.display = 'none';
                    stopLoop();
                    return;
                }

                ambientLayer.style.display = 'block';
                if (!hasDrawnFrame && canSampleVideo()) {
                    drawFrame(true, CONFIG.interval);
                }
                if (!nativeGetVPaused() && !nativeGetVEnded()) {
                    startLoop();
                }
            }

            function updateDimensions() {
                if (isZoomedToFit) {
                    const nextFit = getZoomToFitScale();
                    if (nextFit > 1.02) {
                        videoZoomScale = nextFit;
                        videoPanX = 0;
                        videoPanY = 0;
                        updateZoomIndicatorUI();
                    } else {
                        resetVideoZoom();
                    }
                }
                if (!ambientEnabled) {
                    applyFullSizeVideo(false);
                    return;
                }
                lastBoundsKey = '';
                syncCanvasResolution();
                syncBounds();
            }

            function applyState() {
                if (ambientValueEl) {
                    ambientValueEl.innerText = ambientEnabled ? 'On' : 'Off';
                }
                if (!ambientEnabled || video.style.display === 'none') {
                    destroyAmbientDom();
                    applyFullSizeVideo(false);
                } else {
                    lastBoundsKey = '';
                    lastDrawnMediaTime = -1;
                    syncBounds();
                    if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                    startLoop();
                }
            }

            function resetForSourceChange() {
                if (!ambientEnabled) return;
                stopLoop();
                clearSeekFollowups();
                clearCanvases();
                lastBoundsKey = '';
                if (ambientLayer) {
                    ambientLayer.style.display = 'none';
                }
            }

            function syncFromStorage(evt) {
                if (evt && evt.key && evt.key !== 'ambientState') return;
                const stored = readAmbientPref();
                if (stored !== ambientEnabled) {
                    ambientEnabled = stored;
                    applyState();
                }
            }

            video.addEventListener('loadedmetadata', updateDimensions, { passive: true });
            video.addEventListener('resize', updateDimensions, { passive: true });
            video.addEventListener('timeupdate', watchdog, { passive: true });
            video.addEventListener('loadeddata', () => {
                if (!ambientEnabled) return;
                lastDrawnMediaTime = -1;
                syncBounds();
                if (canSampleVideo()) drawFrame(true, CONFIG.interval);
            }, { passive: true });
            video.addEventListener('play', () => {
                if (!ambientEnabled) return;
                syncBounds();
                if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                startLoop();
            }, { passive: true });
            video.addEventListener('playing', () => {
                if (!ambientEnabled) return;
                syncBounds();
                if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                startLoop();
            }, { passive: true });
            video.addEventListener('pause', () => {
                stopLoop();
                if (ambientEnabled && canSampleVideo()) {
                    drawFrame(true, CONFIG.interval);
                }
            }, { passive: true });
            video.addEventListener('ended', () => {
                stopLoop();
                if (ambientEnabled && canSampleVideo()) {
                    drawFrame(true, CONFIG.interval);
                }
            }, { passive: true });
            video.addEventListener('seeked', () => {
                if (!ambientEnabled) return;
                clearSeekFollowups();
                lastDrawnMediaTime = -1;
                if (canSampleVideo()) {
                    drawFrame(true, CONFIG.interval);
                    seekRafId = requestAnimationFrame(() => {
                        seekRafId = 0;
                        if (ambientEnabled && canSampleVideo()) drawFrame(true, CONFIG.interval);
                    });
                    seekFollowupTimer = setTimeout(() => {
                        seekFollowupTimer = 0;
                        if (ambientEnabled && canSampleVideo()) drawFrame(true, CONFIG.interval);
                    }, 120);
                }
                if (!nativeGetVPaused() && !nativeGetVEnded()) {
                    startLoop();
                }
            }, { passive: true });

            const onResize = () => {
                markFrameStatsUnsteady(1200);
                if (isZoomedToFit) {
                    const nextFit = getZoomToFitScale();
                    if (nextFit > 1.02) {
                        videoZoomScale = nextFit;
                        videoPanX = 0;
                        videoPanY = 0;
                        updateZoomIndicatorUI();
                    } else {
                        resetVideoZoom();
                    }
                }
                if (!ambientEnabled || isZoomingActive()) {
                    applyFullSizeVideo(false);
                    return;
                }
                lastBoundsKey = '';
                requestAnimationFrame(() => {
                    syncBounds();
                    if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                });
            };
            window.addEventListener('resize', onResize, { passive: true });
            window.addEventListener('orientationchange', onResize, { passive: true });

            const onVisibility = () => {
                if (document.hidden) {
                    stopLoop();
                    clearSeekFollowups();
                } else {
                    syncFromStorage();
                    if (ambientEnabled) {
                        lastBoundsKey = '';
                        lastDrawnMediaTime = -1;
                        requestAnimationFrame(() => {
                            syncBounds();
                            if (canSampleVideo()) drawFrame(true, CONFIG.interval);
                            startLoop();
                        });
                    }
                }
            };
            document.addEventListener('visibilitychange', onVisibility, { passive: true });
            window.addEventListener('storage', syncFromStorage);

            const cleanup = () => {
                destroyAmbientDom();
                video.removeEventListener('timeupdate', watchdog);
                window.removeEventListener('resize', onResize);
                window.removeEventListener('orientationchange', onResize);
                document.removeEventListener('visibilitychange', onVisibility);
                window.removeEventListener('storage', syncFromStorage);
            };
            window.addEventListener('pagehide', cleanup);

            applyState();

            return {
                toggle() {
                    ambientEnabled = !ambientEnabled;
                    writeAmbientPref(ambientEnabled);
                    applyState();
                },
                apply: applyState,
                pause: stopLoop,
                start: startLoop,
                sync: syncFromStorage,
                syncBounds,
                drawOnce() {
                    if (ambientEnabled && canSampleVideo()) {
                        drawFrame(true, CONFIG.interval);
                    }
                },
                resetForSourceChange,
                hide() {
                    destroyAmbientDom();
                    applyFullSizeVideo(false);
                }
            };
        })();

        function showToast(msg, duration = 3000) {
            if (!toastEl) return;
            toastEl.innerText = msg;
            toastEl.classList.add('is-visible');
            clearTimeout(toastTimeout);
            if (duration > 0) {
                toastTimeout = setTimeout(() => {
                    toastEl.classList.remove('is-visible');
                }, duration);
            }
        }

        function updateQualityUI() {
            const activeIdx = qualities.indexOf(activeQualityObj);
            qualityListItems.forEach(item => {
                const idx = parseInt(item.getAttribute('data-quality-idx'), 10);
                item.classList.toggle('is-active', idx === activeIdx);
            });
            if (qualityValueEl) {
                qualityValueEl.innerText = activeQualityObj.label;
            }
        }

        function retryAudioStreamOnly(resumeTime, nonce) {
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            clearWatchdog();
            clearPendingWait();

            const clampedStart = Math.max(0, Number(resumeTime) || 0);
            state.endedCompleted = false;
            state.endedAtTime = 0;
            state.endStallSince = 0;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            state.bgAudioAllowed = true;
            state.stallProgressSinceA = 0;
            state.savedMasterTime = clampedStart;
            state.seekTarget = clampedStart;
            state.frozenDisplayTime = clampedStart;
            state.lastSeekAt = compat.now();
            state.lastLoadStartedAt = compat.now();
            state.userSeeking = clampedStart > 0.05;
            state.seekStartTime = state.userSeeking ? compat.now() : 0;
            state.seekAudioRetried = false;
            state.seekVideoRetried = false;
            state.seekAlignRetried = false;
            state.videoSeekPending = false;
            state.audioSeekPending = clampedStart > 0.05;
            state.audioStarting = false;
            state.launchingPlay = false;
            state.sequence++;
            netTracker.aState.ready = false;

            pauseVideoOnly();
            pauseAudioOnly();

            if (isMobileMode && audio.crossOrigin !== 'anonymous') {
                audio.crossOrigin = 'anonymous';
            }
            audio.loop = false;
            audio.preload = 'auto';
            audio.src = getVideoUrl(140, nonce);
            try { audio.load(); } catch (_) {}
            const targetRate = getTargetPlaybackRate();
            audio.playbackRate = targetRate;
            audio.defaultPlaybackRate = targetRate;
            compat.lockPitch(audio);

            enforceRateAndVolume(true);
            updatePlayPauseUI();
            updateTime(true);
            armNetworkWatchdog();
            if (!state.userSeeking) {
                syncPlaybackState();
            }
        }

        function loadQuality(qualityObj, timeToSeek = 0, nonce = null, silent = false, forceReloadAudio = false) {
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPostRateSyncTimer();
            clearWatchdog();
            clearPendingWait();

            activeQualityObj = qualityObj;
            const cand = getActiveCandidate();
            const wasDual = isDualPlaying;
            isDualPlaying = !cand.muxed;
            lastAudioGateDual = null;

            freezeBothStreams();
            hideVideoUntilFrameReady();
            resetFrameStats(video);

            const clampedStart = Math.max(0, Number(timeToSeek) || 0);
            const keepBgAudio = Boolean(isDualPlaying && isEffectivelyHidden() && state.wantPlaying && (state.hasStartedPlayback || state.hasUserGesture));
            state.endedCompleted = false;
            state.endedAtTime = 0;
            state.endStallSince = 0;
            state.alignedForAnchor = null;
            state.alignAttemptCount = 0;
            state.bgAudioAllowed = keepBgAudio;
            state.bgVideoHadError = false;
            state.lastRawVSample = -1;
            state.lastRawVSampleAt = 0;
            state.avPipelineBias = 0;
            state.stallProgressSinceV = 0;
            state.stallProgressSinceA = 0;
            state.savedMasterTime = clampedStart;
            state.seekTarget = clampedStart;
            state.frozenDisplayTime = clampedStart;
            state.lastSeekAt = compat.now();
            state.lastLoadStartedAt = compat.now();
            state.userSeeking = clampedStart > 0.05;
            state.seekStartTime = state.userSeeking ? compat.now() : 0;
            state.seekAudioRetried = false;
            state.seekVideoRetried = false;
            state.seekAlignRetried = false;
            state.videoSeekPending = keepBgAudio ? false : (clampedStart > 0.05);
            netTracker.vState.ready = false;

            video.loop = false;
            audio.loop = false;

            if (!keepBgAudio) {
                setBufferSpinner(true, true);
            }
            if (!silent) {
                isSwitchingQuality = true;
                showToast(`Switching to ${qualityObj.label}...`, 0);
            }

            updateQualityUI();
            if (isMobileMode) {
                ambientController.syncBounds();
            }

            const targetRate = getTargetPlaybackRate();

            if (isMobileMode) {
                if (video.crossOrigin !== 'anonymous') video.crossOrigin = 'anonymous';
                if (audio.crossOrigin !== 'anonymous') audio.crossOrigin = 'anonymous';
            }

            if (isDualPlaying) {
                const canReuseAudio = wasDual && !forceReloadAudio && !nonce && Boolean(audio.getAttribute('src')) && audio.readyState >= 1;
                video.muted = true;
                video.volume = 0;
                video.preload = keepBgAudio ? 'metadata' : 'auto';
                video.src = getVideoUrl(cand.itag, nonce);
                try { video.load(); } catch (e) {}
                video.playbackRate = targetRate;
                video.defaultPlaybackRate = targetRate;
                compat.lockPitch(video);

                if (canReuseAudio) {
                    state.audioSeekPending = false;
                    if (Math.abs(nativeGetATime() - clampedStart) > 0.05) {
                        setAudioTimeInternally(clampedStart);
                    }
                    audio.playbackRate = targetRate;
                    audio.defaultPlaybackRate = targetRate;
                } else {
                    netTracker.aState.ready = false;
                    state.audioSeekPending = clampedStart > 0.05;
                    audio.preload = 'auto';
                    audio.src = getVideoUrl(140, nonce);
                    try { audio.load(); } catch (e) {}
                    audio.playbackRate = targetRate;
                    audio.defaultPlaybackRate = targetRate;
                    compat.lockPitch(audio);
                }
            } else {
                netTracker.aState.ready = false;
                state.audioSeekPending = false;
                audio.muted = true;
                audio.volume = 0;
                audio.removeAttribute('src');
                try { audio.load(); } catch (e) {}

                video.preload = 'auto';
                video.src = getVideoUrl(cand.itag, nonce);
                try { video.load(); } catch (e) {}
                video.playbackRate = targetRate;
                video.defaultPlaybackRate = targetRate;
                compat.lockPitch(video);
            }

            enforceRateAndVolume(true);
            updatePlayPauseUI();
            updateTime(true);
            armNetworkWatchdog();
            if (!state.userSeeking) {
                syncPlaybackState();
            }
        }

        function requestQualityChange(qualityObj) {
            if (!qualityObj || qualityObj === activeQualityObj) return;
            const now = compat.now();
            qualityChangeTimestamps = qualityChangeTimestamps.filter(t => now - t < 10000);
            if (qualityChangeTimestamps.length >= 4) {
                showToast('Quality changes rate-limited. Wait a few seconds.', 3000);
                return;
            }
            qualityChangeTimestamps.push(now);
            state.retryCount = 0;
            state.isRetrying = false;
            clearTimeout(state.retryTimer);
            qualityObj.candidateIdx = 0;
            loadQuality(qualityObj, getCurrentTime(), null, false, false);
        }

        if (hasCaptions) {
            const browserLangs = (navigator.languages && navigator.languages.length) ? Array.from(navigator.languages) : [navigator.language || 'en'];
            let savedSubPref = null;
            try {
                const rawPref = localStorage.getItem('poke_embed_subpref');
                if (rawPref) savedSubPref = JSON.parse(rawPref);
            } catch (err) {}

            if (savedSubPref) {
                const prefLangs = savedSubPref.lang ? [savedSubPref.lang, ...browserLangs] : browserLangs;
                const matchedIdx = findMatchingSubIdx(prefLangs, savedSubPref.label);
                if (savedSubPref.enabled) {
                    setSubtitleTrack(matchedIdx >= 0 ? matchedIdx : -1, true, false);
                } else {
                    lastEnabledSubIdx = matchedIdx >= 0 ? matchedIdx : 0;
                    setSubtitleTrack(-1, true, false);
                }
            } else {
                const defaultIdx = findMatchingSubIdx(browserLangs, '');
                setSubtitleTrack(defaultIdx >= 0 ? defaultIdx : -1, true, false);
            }
        }

        function formatTime(s) {
            if (!Number.isFinite(s)) return '0:00';
            s = Math.max(0, s);
            const h = Math.floor(s / 3600);
            const m = Math.floor((s % 3600) / 60);
            const sec = Math.floor(s % 60);
            if (h > 0) {
                return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
            }
            return m + ':' + String(sec).padStart(2, '0');
        }

        function handleVolumeEvent(evt) {
            if (!volSliderBg) return;
            const rect = volSliderBg.getBoundingClientRect();
            const y = evt.clientY - rect.top;
            const p = Math.max(0, Math.min(1, 1 - (y / rect.height)));
            setMediaVolume(p);
        }

        function setVolumeOpen(open) {
            if (!volGroup || isMobileMode) return;
            volGroup.classList.toggle('is-volume-open', open);
        }

        function syncMobileSheetBackdrop() {
            if (!isMobileMode || !mobileSheetBackdrop) return;
            const open = Boolean(
                settingsPanel.classList.contains('is-open') ||
                (mobileMoreSettingsPanel && mobileMoreSettingsPanel.classList.contains('is-open')) ||
                qualityPanel.classList.contains('is-open') ||
                speedPanel.classList.contains('is-open') ||
                subtitlesPanel.classList.contains('is-open') ||
                substylePanel.classList.contains('is-open') ||
                (sleepPanel && sleepPanel.classList.contains('is-open')) ||
                (audioEffectsPanel && audioEffectsPanel.classList.contains('is-open'))
            );
            mobileSheetBackdrop.classList.toggle('is-open', open);
        }

        function setSettingsOpen(open) {
            if (open) {
                setVolumeOpen(false);
                if (isMobileMode) {
                    setMobileDescOpen(false);
                    setMoreVideosOpen(false);
                }
                [mobileMoreSettingsPanel, speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel, embedPanel].forEach(p => {
                    if (p) {
                        p.classList.remove('is-open');
                        p.setAttribute('aria-hidden', 'true');
                        p.style.transform = '';
                    }
                });
                renderActiveSubtitles();
            }
            settingsPanel.style.transform = '';
            settingsPanel.classList.toggle('is-open', open);
            settingsPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
            settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            syncMobileSheetBackdrop();
        }

        function updateMobileDescClampButton() {
            if (!mobileDescBody || !mobileDescMoreBtn) return;
            const isClamped = mobileDescBody.classList.contains('is-clamped');
            if (!isClamped) {
                mobileDescMoreBtn.textContent = 'Show less';
                mobileDescMoreBtn.classList.add('is-visible');
                return;
            }
            const overflows = mobileDescBody.scrollHeight > mobileDescBody.clientHeight + 4;
            mobileDescMoreBtn.textContent = 'more';
            mobileDescMoreBtn.classList.toggle('is-visible', overflows);
        }

        function setMobileDescOpen(open) {
            if (!isMobileMode || isStandaloneMobile || !mobileDescOverlay) return;
            const nextState = Boolean(open && isInFullscreen());
            if (!nextState && !isMobileDescOpen) return;
            isMobileDescOpen = nextState;

            if (isMobileDescOpen) {
                setSettingsOpen(false);
                setMoreVideosOpen(false);
                [mobileMoreSettingsPanel, speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel].forEach(p => {
                    if (p) {
                        p.classList.remove('is-open');
                        p.setAttribute('aria-hidden', 'true');
                        p.style.transform = '';
                    }
                });
                syncMobileSheetBackdrop();
                clearTimeout(hideTimeout);
                if (mobileDescBody) mobileDescBody.classList.add('is-clamped');
            }

            if (mobileDescPanel) mobileDescPanel.style.transform = '';
            mobileDescOverlay.classList.toggle('is-open', isMobileDescOpen);
            mobileDescOverlay.setAttribute('aria-hidden', isMobileDescOpen ? 'false' : 'true');
            controls.classList.toggle('is-mobile-desc-open', isMobileDescOpen);
            if (mobileCenterControls) {
                mobileCenterControls.style.display = (isMobileDescOpen || isMoreVideosOpen || bufferingWrapper.classList.contains('is-buffering')) ? 'none' : 'flex';
            }
            if (isMobileDescOpen) {
                requestAnimationFrame(updateMobileDescClampButton);
            }
        }

        function setMoreVideosOpen(open) {
            if (isMobileMode) {
                if (isStandaloneMobile || !mobileMoreSheet) return;
                const nextState = Boolean(open && isInFullscreen());
                isMoreVideosOpen = nextState;
                controls.classList.remove('is-mobile-more-dragging');

                if (isMoreVideosOpen) {
                    setSettingsOpen(false);
                    setMobileDescOpen(false);
                    [mobileMoreSettingsPanel, speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel].forEach(p => {
                        if (p) {
                            p.classList.remove('is-open');
                            p.setAttribute('aria-hidden', 'true');
                            p.style.transform = '';
                        }
                    });
                    syncMobileSheetBackdrop();
                    if (statsOverlay) {
                        statsOverlay.classList.remove('is-visible');
                        clearInterval(statsUpdateInterval);
                    }
                    if (endOverlay) endOverlay.classList.remove('is-visible');
                    clearTimeout(hideTimeout);
                }

                mobileMoreSheet.classList.remove('is-dragging');
                mobileMoreSheet.style.transform = '';
                mobileMoreSheet.classList.toggle('is-open', isMoreVideosOpen);
                mobileMoreSheet.setAttribute('aria-hidden', isMoreVideosOpen ? 'false' : 'true');
                if (mobileMoreBackdrop) mobileMoreBackdrop.classList.toggle('is-open', isMoreVideosOpen);
                controls.classList.toggle('is-mobile-more-open', isMoreVideosOpen);
                if (mobileCenterControls) {
                    mobileCenterControls.style.display = (isMoreVideosOpen || isMobileDescOpen || bufferingWrapper.classList.contains('is-buffering')) ? 'none' : 'flex';
                }
                return;
            }

            if (!moreVideosDrawer) return;
            const nextState = Boolean(open);
            if (!nextState && !isMoreVideosOpen) return;
            isMoreVideosOpen = nextState;

            if (isMoreVideosOpen) {
                setSettingsOpen(false);
                setVolumeOpen(false);
                [speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, embedPanel].forEach(p => {
                    if (p) {
                        p.classList.remove('is-open');
                        p.setAttribute('aria-hidden', 'true');
                        p.style.transform = '';
                    }
                });
                if (statsOverlay) {
                    statsOverlay.classList.remove('is-visible');
                    clearInterval(statsUpdateInterval);
                }
                if (endOverlay) endOverlay.classList.remove('is-visible');
            }

            moreVideosDrawer.classList.toggle('is-open', isMoreVideosOpen);
            if (bottomArea) bottomArea.classList.toggle('is-more-open', isMoreVideosOpen);
            if (moreVideosCloseBtn) {
                moreVideosCloseBtn.style.display = isMoreVideosOpen ? 'flex' : 'none';
            }

            const hiddenDisplay = isMoreVideosOpen ? 'none' : '';
            if (topVideoInfo) topVideoInfo.style.display = hiddenDisplay;
            if (topRightGroup) topRightGroup.style.display = hiddenDisplay;
            if (toastEl) toastEl.style.display = hiddenDisplay;
            if (bufferingWrapper) bufferingWrapper.style.display = hiddenDisplay;
            if (controlsRowTop) controlsRowTop.style.display = hiddenDisplay;
            if (progressContainer) progressContainer.style.display = hiddenDisplay;
            if (controlsRowBottom) controlsRowBottom.style.display = hiddenDisplay;
            if (playPauseBtn) {
                playPauseBtn.style.display = isMoreVideosOpen
                    ? 'none'
                    : (bufferingWrapper.classList.contains('is-buffering') ? 'none' : 'flex');
            }
        }

        function closeAllPanels() {
            setSettingsOpen(false);
            setVolumeOpen(false);
            setMoreVideosOpen(false);
            setMobileDescOpen(false);
            [mobileMoreSettingsPanel, speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel, embedPanel, settingsPanel].forEach(p => {
                if (p) {
                    p.classList.remove('is-open');
                    p.setAttribute('aria-hidden', 'true');
                    p.style.transform = '';
                }
            });
            syncMobileSheetBackdrop();
            renderActiveSubtitles();
        }

        function getMediaErrorDetails(errCode) {
            if (errCode === 2) {
                return {
                    codeName: 'MEDIA_ERR_NETWORK',
                    message: 'A network error caused the media download to fail part-way.'
                };
            }
            if (errCode === 3) {
                return {
                    codeName: 'MEDIA_ERR_DECODE',
                    message: 'The media playback was aborted due to a corruption problem or unsupported codec features.'
                };
            }
            if (errCode === 4) {
                return {
                    codeName: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
                    message: 'The media could not be loaded, either because the server or network failed or because the format is not supported.'
                };
            }
            return {
                codeName: 'MEDIA_ERR_UNKNOWN',
                message: 'The media playback encountered an unexpected error.'
            };
        }

        function showRuntimeError(errCode = 0) {
            clearTimeout(state.retryTimer);
            state.isRetrying = false;
            if (isScreenLocked) setScreenLocked(false, true);
            closeAllPanels();
            setBufferSpinner(false);
            pauseMedia();
            ambientController.hide();
            video.removeAttribute('poster');
            video.style.display = 'none';
            audio.style.display = 'none';
            subtitleOverlay.style.display = 'none';
            controls.style.display = 'none';
            playerLink.style.display = 'none';
            if (logoLink && !isMobileMode) logoLink.style.display = '';
            wrapper.style.backgroundColor = '#1a1a1a';

            const errInfo = getMediaErrorDetails(errCode);
            SyncLevel.error = errInfo.codeName;
            SyncLevel.status = 'error';

            let errContainer = wrapper.querySelector('.video-runtime-error');
            if (!errContainer) {
                errContainer = document.createElement('div');
                errContainer.className = 'video-error-container video-runtime-error';
                errContainer.style.position = 'absolute';
                errContainer.style.top = '0';
                errContainer.style.left = '0';
                errContainer.style.width = '100%';
                errContainer.style.height = '100%';
                errContainer.style.zIndex = '100';
                errContainer.style.backgroundColor = '#1a1a1a';
                errContainer.style.padding = '20px';
                errContainer.style.boxSizing = 'border-box';
                wrapper.appendChild(errContainer);
            }

            errContainer.innerHTML = `
                <svg class="error-icon" viewBox="0 0 24 24" style="color: #ff6b6b; flex-shrink: 0;">
                    <path fill="currentColor" d="M12,2C6.48,2,2,6.48,2,12c0,5.52,4.48,10,10,10s10-4.48,10-10C22,6.48,17.52,2,12,2z M13,17h-2v-2h2V17z M13,13h-2V7h2V13z"/>
                </svg>
                <div class="error-text" style="max-width: 440px;">
                    <div class="error-title" style="margin-bottom: 6px; font-weight: 600;">Video playback failed</div>
                    <div class="error-desc" style="font-size: 13px; color: #cccccc; margin-bottom: 6px; line-height: 1.4;">${escapeHtml(errInfo.message)}</div>
                    <div class="error-code" style="font-size: 11px; color: #888888; font-family: monospace; margin-bottom: 14px;">${escapeHtml(errInfo.codeName)}${errCode ? ' (Code ' + errCode + ')' : ''}</div>
                    <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
                        <button class="embed-btn retry-btn" type="button" style="cursor: pointer;">Retry</button>
                        ${!isMobileMode ? `
                        <a href="/watch?v=${encodedVideoId}" target="_blank" rel="noopener noreferrer" style="color: #ffabcc; text-decoration: none; font-size: 15px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; font-family: 'PokeTube Flex', Arial, sans-serif;">
                            Watch on Poke
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                        </a>` : ''}
                    </div>
                </div>
            `;
            errContainer.style.display = 'flex';

            const retryButton = errContainer.querySelector('.retry-btn');
            if (retryButton) {
                retryButton.addEventListener('click', (event) => {
                    event.stopPropagation();
                    state.retryCount = 0;
                    state.isRetrying = false;
                    SyncLevel.error = null;
                    activeQualityObj.candidateIdx = 0;
                    errContainer.style.display = 'none';
                    wrapper.style.backgroundColor = '#000';
                    video.style.display = 'block';
                    controls.style.display = '';
                    playerLink.style.display = 'none';
                    if (logoLink) logoLink.style.display = 'none';
                    if (posterSrc && !isMobileMode) video.poster = posterSrc;
                    ambientController.apply();
                    renderActiveSubtitles();

                    state.wantPlaying = true;
                    updatePlayPauseUI();
                    loadQuality(activeQualityObj, getCurrentTime(), compat.now(), true, true);
                });
            }
        }

        function findNextLowerQuality(currentQ) {
            const idx = qualities.indexOf(currentQ);
            if (idx !== -1 && idx + 1 < qualities.length) {
                return qualities[idx + 1];
            }
            return fallback360;
        }

        function queueRetry(source, errCode = 0) {
            if (Boolean(document.hidden) !== state.hidden) {
                handleTabVisibility();
            }
            if (errCode === 1) return;
            if (state.isRetrying) return;
            if (source === 'audio') retryStats.audio++;
            else retryStats.video++;

            const cand = getActiveCandidate();
            const isCodecOrFormatErr = errCode === 3 || errCode === 4;

            if (!cand.muxed && isEffectivelyHidden() && source === 'video' && (state.bgAudioAllowed || canAllowBackgroundAudio())) {
                state.bgAudioAllowed = true;
                state.bgVideoHadError = true;
                stopBackgroundVideoWarming(true);
                return;
            }

            if (!isEffectivelyHidden() || cand.muxed || source !== 'audio') {
                setBufferSpinner(true, true);
            }
            state.lastRetryAt = compat.now();
            const resumeTime = getCurrentTime();

            if (!cand.muxed) {
                if (isEffectivelyHidden() && source === 'audio' && (state.bgAudioAllowed || canAllowBackgroundAudio())) {
                    if (!isCodecOrFormatErr && state.retryCount < maxAdaptiveRetries) {
                        state.isRetrying = true;
                        state.retryCount++;
                        pauseVideoOnly();
                        const backoffMs = Math.min(2500, 450 * Math.pow(1.6, state.retryCount - 1));
                        clearTimeout(state.retryTimer);
                        state.retryTimer = setTimeout(() => {
                            state.isRetrying = false;
                            if (isEffectivelyHidden()) {
                                retryAudioStreamOnly(resumeTime, compat.now() + '-a' + state.retryCount);
                            } else {
                                loadQuality(activeQualityObj, resumeTime, compat.now() + '-' + state.retryCount, true, true);
                            }
                        }, backoffMs);
                        return;
                    }
                }

                freezeBothStreams();

                if (source === 'video' && activeQualityObj.candidateIdx + 1 < activeQualityObj.candidates.length) {
                    state.isRetrying = true;
                    activeQualityObj.candidateIdx++;
                    clearTimeout(state.retryTimer);
                    state.retryTimer = setTimeout(() => {
                        state.isRetrying = false;
                        loadQuality(activeQualityObj, resumeTime, compat.now() + '-c' + activeQualityObj.candidateIdx, true, false);
                    }, isCodecOrFormatErr ? 150 : 450);
                    return;
                }

                if (!isCodecOrFormatErr && state.retryCount < maxAdaptiveRetries) {
                    state.isRetrying = true;
                    state.retryCount++;
                    const backoffMs = Math.min(2500, 450 * Math.pow(1.6, state.retryCount - 1));
                    clearTimeout(state.retryTimer);
                    state.retryTimer = setTimeout(() => {
                        state.isRetrying = false;
                        loadQuality(activeQualityObj, resumeTime, compat.now() + '-' + state.retryCount, true, source === 'audio');
                    }, backoffMs);
                    return;
                }

                const failedLabel = activeQualityObj.label;
                const nextQuality = source === 'audio' ? fallback360 : findNextLowerQuality(activeQualityObj);
                nextQuality.candidateIdx = 0;
                state.retryCount = 0;
                state.isRetrying = false;
                isSwitchingQuality = false;
                clearTimeout(state.retryTimer);
                loadQuality(nextQuality, resumeTime, compat.now() + '-fb', true, true);
                showToast(`${failedLabel} unavailable, switched to ${nextQuality.label}`, 2800);
                return;
            }

            freezeBothStreams();

            if (state.retryCount >= maxMuxedRetries) {
                showRuntimeError(errCode);
                return;
            }

            state.isRetrying = true;
            state.retryCount++;
            const backoffMs = Math.min(3000, 500 * Math.pow(1.5, state.retryCount - 1));
            clearTimeout(state.retryTimer);
            state.retryTimer = setTimeout(() => {
                state.isRetrying = false;
                loadQuality(activeQualityObj, resumeTime, compat.now() + '-' + state.retryCount, true, true);
            }, backoffMs);
        }

        function readBufferedSnapshot(media, curTime) {
            if (!media || !media.buffered || media.buffered.length === 0) {
                return { total: 0, activeEnd: 0 };
            }
            const ranges = media.buffered;
            let total = 0;
            let activeEnd = 0;
            for (let i = 0; i < ranges.length; i++) {
                const s = ranges.start(i);
                const e = ranges.end(i);
                total += Math.max(0, e - s);
                if (curTime >= s - 0.5 && curTime <= e + 0.5) {
                    activeEnd = Math.max(activeEnd, e);
                }
            }
            return { total: total, activeEnd: activeEnd };
        }

        function getActiveBufferedRange(media, curTime) {
            if (!media || !media.buffered || media.buffered.length === 0) {
                return { start: 0, end: 0 };
            }
            const ranges = media.buffered;
            for (let i = 0; i < ranges.length; i++) {
                const s = ranges.start(i);
                const e = ranges.end(i);
                if (curTime >= s - 0.5 && curTime <= e + 0.5) {
                    return { start: s, end: e };
                }
            }
            const lastIdx = ranges.length - 1;
            return { start: ranges.start(lastIdx), end: ranges.end(lastIdx) };
        }

        function measureMediaDeltaSec(media, trackObj, curTime) {
            if (!media) return 0;
            const src = media.currentSrc || media.src || '';
            const snap = readBufferedSnapshot(media, curTime);
            if (!trackObj.ready || trackObj.src !== src) {
                trackObj.ready = true;
                trackObj.src = src;
                trackObj.total = snap.total;
                trackObj.activeEnd = snap.activeEnd;
                trackObj.pos = curTime;
                return 0;
            }
            const jumped = Boolean(media.seeking || Math.abs(curTime - trackObj.pos) > 1.8);
            let deltaSec = 0;
            if (jumped) {
                deltaSec = Math.max(0, snap.total - trackObj.total);
                if (deltaSec > 60) deltaSec = 0;
            } else {
                const endGrowth = (trackObj.activeEnd > 0 && snap.activeEnd > trackObj.activeEnd) ? (snap.activeEnd - trackObj.activeEnd) : 0;
                const totGrowth = Math.max(0, snap.total - trackObj.total);
                deltaSec = Math.max(endGrowth, totGrowth);
                if (deltaSec > 120) deltaSec = 0;
            }
            trackObj.total = snap.total;
            trackObj.activeEnd = snap.activeEnd;
            trackObj.pos = curTime;
            return deltaSec;
        }

        function getEstimatedBitrates() {
            const cand = getActiveCandidate();
            const fallbackV = cand.qualityNum >= 2160 ? 18000000 :
                cand.qualityNum >= 1440 ? 9000000 :
                cand.qualityNum >= 1080 ? 4500000 :
                cand.qualityNum >= 720 ? 2200000 :
                cand.qualityNum >= 480 ? 1000000 : 550000;
            return {
                videoBps: cand.bitrate > 0 ? cand.bitrate : fallbackV,
                audioBps: isDualPlaying ? 128000 : 0
            };
        }

        function collectResourceSpeedSample() {
            if (!window.performance || typeof window.performance.getEntriesByType !== 'function') return;
            try {
                const entries = window.performance.getEntriesByType('resource');
                if (!entries || !entries.length) return;
                const vSrc = video.currentSrc || video.src || '';
                const aSrc = isDualPlaying ? (audio.currentSrc || audio.src || '') : '';
                if (!vSrc && !aSrc) return;
                const startIdx = Math.max(0, entries.length - 40);
                for (let i = startIdx; i < entries.length; i++) {
                    const e = entries[i];
                    if (!e || !e.name) continue;
                    if (e.name !== vSrc && e.name !== aSrc) continue;
                    const key = e.name + '|' + Math.round(e.startTime) + '|' + Math.round(e.responseEnd);
                    if (netTracker.seenPerfKeys[key]) continue;
                    netTracker.seenPerfKeys[key] = true;
                    const bytes = Number(e.transferSize) || Number(e.encodedBodySize) || 0;
                    const durMs = Number(e.duration) || 0;
                    if (bytes >= 8192 && durMs >= 8) {
                        const kbps = Math.max(64, Math.min(500000, (bytes * 8) / durMs));
                        if (!netTracker.hasMeasuredSpeed) {
                            netTracker.connectionKbps = kbps;
                            netTracker.hasMeasuredSpeed = true;
                        } else {
                            netTracker.connectionKbps = netTracker.connectionKbps * 0.6 + kbps * 0.4;
                        }
                    }
                }
            } catch (_) {}
        }

        function accumulateMediaProgress() {
            const rates = getEstimatedBitrates();
            const vCur = nativeGetVTime() || 0;
            const aCur = isDualPlaying ? (nativeGetATime() || 0) : 0;
            const dv = measureMediaDeltaSec(video, netTracker.vState, vCur);
            const da = isDualPlaying ? measureMediaDeltaSec(audio, netTracker.aState, aCur) : 0;
            const bytes = (dv * rates.videoBps / 8) + (da * rates.audioBps / 8);
            if (bytes > 0) {
                netTracker.pendingBytes += bytes;
            }
        }

        function sampleStatsMetrics() {
            const now = compat.now();
            const rates = getEstimatedBitrates();
            const vCur = nativeGetVTime() || 0;
            const aCur = isDualPlaying ? (nativeGetATime() || 0) : 0;
            const dv = measureMediaDeltaSec(video, netTracker.vState, vCur);
            const da = isDualPlaying ? measureMediaDeltaSec(audio, netTracker.aState, aCur) : 0;
            const intervalBytes = netTracker.pendingBytes + (dv * rates.videoBps / 8) + (da * rates.audioBps / 8);
            netTracker.pendingBytes = 0;

            const dtSec = netTracker.lastSampleAt > 0 ? Math.max(0.1, (now - netTracker.lastSampleAt) / 1000) : 0.5;
            netTracker.lastSampleAt = now;

            collectResourceSpeedSample();

            if (intervalBytes >= 2048) {
                let instKbps = (intervalBytes * 8) / (Math.max(0.25, dtSec) * 1000);
                instKbps = Math.max(64, Math.min(500000, instKbps));
                if (!netTracker.hasMeasuredSpeed) {
                    netTracker.connectionKbps = instKbps;
                    netTracker.hasMeasuredSpeed = true;
                } else {
                    netTracker.connectionKbps = netTracker.connectionKbps * 0.65 + instKbps * 0.35;
                }
            }

            if (!netTracker.hasMeasuredSpeed && netTracker.connectionKbps <= 0) {
                const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                if (navConn && typeof navConn.downlink === 'number' && navConn.downlink > 0) {
                    netTracker.connectionKbps = navConn.downlink * 1000;
                } else {
                    netTracker.connectionKbps = Math.max(500, Math.round((rates.videoBps + rates.audioBps) / 1000));
                }
            }

            const speedKbps = Math.max(0, Math.round(netTracker.connectionKbps));
            const activityKB = Math.max(0, Math.round(intervalBytes / 1024));
            netTracker.lastActivityKB = activityKB;

            const vBuf = bufferMonitor.ahead(video, vCur);
            const aBuf = isDualPlaying ? bufferMonitor.ahead(audio, aCur) : vBuf;
            let bufAhead = vBuf;
            if (isDualPlaying && !document.hidden) {
                if ((nativeGetVEnded() || bufferMonitor.isNearEnd(video, vCur)) && !audio.ended) bufAhead = aBuf;
                else if ((audio.ended || bufferMonitor.isNearEnd(audio, aCur)) && !nativeGetVEnded()) bufAhead = vBuf;
                else bufAhead = Math.min(vBuf, aBuf);
            } else if (isDualPlaying && document.hidden) {
                bufAhead = aBuf;
            }
            if (!isFinite(bufAhead) || bufAhead < 0) bufAhead = 0;

            const prevPeak = netTracker.peakHistory[netTracker.peakHistory.length - 1] || speedKbps;
            const nextPeak = Math.max(speedKbps, Math.round(prevPeak * 0.985));

            netTracker.speedHistory.push(speedKbps);
            netTracker.speedHistory.shift();
            netTracker.peakHistory.push(nextPeak);
            netTracker.peakHistory.shift();
            netTracker.activityHistory.push(activityKB);
            netTracker.activityHistory.shift();
            netTracker.bufHistory.push(bufAhead);
            netTracker.bufHistory.shift();
        }

        function drawStatsSparklines() {
            if (statsCanvasConn) {
                const ctx = statsCanvasConn.getContext('2d');
                if (ctx) {
                    const w = statsCanvasConn.width;
                    const h = statsCanvasConn.height;
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(0, 0, w, h);
                    let maxVal = 1000;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        if (netTracker.peakHistory[i] > maxVal) maxVal = netTracker.peakHistory[i];
                        if (netTracker.speedHistory[i] > maxVal) maxVal = netTracker.speedHistory[i];
                    }
                    maxVal *= 1.1;
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const x = Math.floor(i * step);
                        const bw = Math.ceil(step);
                        const peakH = Math.round((netTracker.peakHistory[i] / maxVal) * h);
                        if (peakH > 0) {
                            ctx.fillStyle = '#66c2a5';
                            ctx.fillRect(x, h - peakH, bw, peakH);
                        }
                        const curH = Math.round((netTracker.speedHistory[i] / maxVal) * h);
                        if (curH > 0) {
                            ctx.fillStyle = '#4393c3';
                            ctx.fillRect(x, h - curH, bw, Math.min(curH, Math.max(2, Math.round(curH * 0.45))));
                        }
                    }
                }
            }

            if (statsCanvasNet) {
                const ctx = statsCanvasNet.getContext('2d');
                if (ctx) {
                    const w = statsCanvasNet.width;
                    const h = statsCanvasNet.height;
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(0, 0, w, h);
                    let maxVal = 64;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        if (netTracker.activityHistory[i] > maxVal) maxVal = netTracker.activityHistory[i];
                    }
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const v = netTracker.activityHistory[i];
                        if (v <= 0) continue;
                        const x = Math.floor(i * step);
                        const bw = Math.max(2, Math.ceil(step));
                        const bh = Math.max(2, Math.round((v / maxVal) * h));
                        ctx.fillStyle = '#66c2a5';
                        ctx.fillRect(x, h - bh, bw, bh);
                        ctx.fillStyle = '#b8e186';
                        ctx.fillRect(x, h - bh, bw, Math.min(2, bh));
                    }
                }
            }

            if (statsCanvasBuf) {
                const ctx = statsCanvasBuf.getContext('2d');
                if (ctx) {
                    const w = statsCanvasBuf.width;
                    const h = statsCanvasBuf.height;
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(0, 0, w, h);
                    let maxVal = 10;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        if (netTracker.bufHistory[i] > maxVal) maxVal = netTracker.bufHistory[i];
                    }
                    maxVal *= 1.1;
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const v = netTracker.bufHistory[i];
                        if (v <= 0) continue;
                        const x = Math.floor(i * step);
                        const bw = Math.ceil(step);
                        const bh = Math.max(1, Math.round((v / maxVal) * h));
                        const isRecent = i >= STATS_HISTORY_LEN - 10;
                        ctx.fillStyle = isRecent ? '#e6f598' : '#fdae61';
                        ctx.fillRect(x, h - bh, bw, bh);
                        if (!isRecent && bh > 2) {
                            ctx.fillStyle = '#e6f598';
                            ctx.fillRect(x, h - bh, bw, 1);
                        }
                    }
                }
            }
        }

        function updateStats() {
            if (document.hidden || !statsOverlay.classList.contains('is-visible')) return;
            const now = compat.now();
            const vW = video.videoWidth || 0;
            const vH = video.videoHeight || 0;
            const cW = wrapper.clientWidth || 0;
            const cH = wrapper.clientHeight || 0;
            const dpr = window.devicePixelRatio || 1;
            const dprStr = Math.abs(dpr - 1) > 0.01 ? `*${Number(dpr.toFixed(2))}` : '';
            const vol = Math.round(lastVolume * 100);
            const cand = getActiveCandidate();

            const isSteadyActive = Boolean(
                state.wantPlaying &&
                !nativeGetVPaused() &&
                !video.seeking &&
                !nativeGetVEnded() &&
                video.readyState >= 3 &&
                !document.hidden &&
                !state.buffering &&
                now >= (frameStats.steadyAfter || 0) &&
                (video.playbackRate || 1) <= 1.05
            );
            const fStats = sampleVideoFrameStats(video, isSteadyActive);
            const dropped = fStats.cleanDropped || 0;
            const total = fStats.cleanTotal || 0;

            const vCur = nativeGetVTime() || 0;
            const aCur = isDualPlaying ? (nativeGetATime() || 0) : vCur;
            let bufferHealth = bufferMonitor.ahead(video, vCur);
            if (isDualPlaying && !document.hidden) {
                bufferHealth = Math.min(bufferMonitor.ahead(audio, aCur), bufferHealth);
            }

            const curFps = measuredFps > 0 ? measuredFps : (cand.fps || 30);
            const optW = cand.width || vW;
            const optH = cand.height || vH;
            const optFps = cand.fps || 30;
            const vCodec = extractCodecName(cand.type);
            const codecStr = cand.muxed ? `${vCodec} (${cand.itag})` : `${vCodec} (${cand.itag}) / mp4a.40.2 (140)`;
            const colorStr = cand.isHdr ? 'bt2020 / smpte2084' : 'bt709 / bt709';

            let normVol = vol;
            let loudnessText = 'content loudness 0.0dB';
            if (isMobileMode && currentAudioEffect !== 'off') {
                const dbInfo = getAudioDb();
                normVol = Math.round(vol * dbInfo.gain);
                loudnessText = `${currentAudioEffect} ${dbInfo.formatted}`;
            }

            const cur = getCurrentTime();
            const bufRange = getActiveBufferedRange(video, vCur);
            const stCode = state.buffering ? '9' : (!state.wantPlaying ? '8' : '4');
            const speedKbps = Math.max(0, Math.round(netTracker.connectionKbps));

            if (statsValVid) statsValVid.textContent = `${videoId} / ${sCPN}`;
            if (statsValViewport) statsValViewport.textContent = `${cW}x${cH}${dprStr} / ${dropped} dropped of ${total}`;
            if (statsValRes) statsValRes.textContent = `${vW}x${vH}@${curFps} / ${optW}x${optH}@${optFps}`;
            if (statsValVol) statsValVol.textContent = `${vol}%/${normVol}% (${loudnessText})`;
            if (statsValCodecs) statsValCodecs.textContent = codecStr;
            if (statsValColor) statsValColor.textContent = colorStr;
            if (statsValConn) statsValConn.textContent = `${speedKbps} Kbps`;
            if (statsValNet) statsValNet.textContent = `${netTracker.lastActivityKB} KB`;
            if (statsValBuf) statsValBuf.textContent = `${bufferHealth.toFixed(2)} s`;
            if (statsValMystery) statsValMystery.textContent = `POKE, vd:y, r:A${retryStats.audio} V${retryStats.video} s:${stCode} t:${cur.toFixed(2)} b:${bufRange.start.toFixed(3)}-${bufRange.end.toFixed(3)} df:${SyncLevel.driftMs}ms q:${activeQualityObj.label}`;
            if (statsValDate) statsValDate.textContent = new Date().toString();

            drawStatsSparklines();
        }

        function updateBufferBar(force = false) {
            if (!progressBuffer) return;
            const now = compat.now();
            if (!force && now - lastBufferBarUpdate < 450) return;
            lastBufferBarUpdate = now;

            const duration = getDuration();
            if (!duration) {
                if (lastBufferWidth !== '0%') {
                    progressBuffer.style.width = '0%';
                    lastBufferWidth = '0%';
                }
                return;
            }
            const cur = getCurrentTime();
            const vSnap = readBufferedSnapshot(video, cur);
            let bufferedEnd = vSnap.activeEnd;
            if (!bufferedEnd && video.buffered && video.buffered.length > 0) {
                bufferedEnd = video.buffered.end(video.buffered.length - 1);
            }
            if (isDualPlaying && audio.getAttribute('src')) {
                const aSnap = readBufferedSnapshot(audio, cur);
                let audioBufEnd = aSnap.activeEnd;
                if (!audioBufEnd && audio.buffered && audio.buffered.length > 0) {
                    audioBufEnd = audio.buffered.end(audio.buffered.length - 1);
                }
                if (document.hidden || !bufferedEnd) {
                    bufferedEnd = audioBufEnd;
                } else if (audioBufEnd > 0) {
                    bufferedEnd = Math.min(bufferedEnd, audioBufEnd);
                }
            }

            if (!isControlsVisible && !isScrubbing && !force) return;

            const pct = Math.max(0, Math.min(100, (bufferedEnd / duration) * 100));
            const newBufWidth = pct.toFixed(1) + '%';
            if (lastBufferWidth !== newBufWidth) {
                progressBuffer.style.width = newBufWidth;
                lastBufferWidth = newBufWidth;
            }
        }

        function updateTime(force = false) {
            if (!force && !isControlsVisible && !isScrubbing) return;
            if (isRafPending) return;
            isRafPending = true;
            requestAnimationFrame(() => {
                isRafPending = false;
                if (!force && !isControlsVisible && !isScrubbing) return;
                const duration = getDuration();
                const current = getCurrentTime();
                const p = duration > 0 ? Math.max(0, Math.min(100, (current / duration) * 100)) : 0;
                const newWidth = p.toFixed(2) + '%';

                if (lastWidth !== newWidth) {
                    progressFill.style.width = newWidth;
                    progressThumb.style.left = newWidth;
                    const roundedP = Math.round(p);
                    if (lastAriaVal !== roundedP) {
                        progressContainer.setAttribute('aria-valuenow', String(roundedP));
                        lastAriaVal = roundedP;
                    }
                    lastWidth = newWidth;
                }

                updateBufferBar(force);

                if (mobilePrevBtn) {
                    mobilePrevBtn.classList.toggle('is-disabled', current < 3);
                }

                const leftPart = showRemainingTime && duration > 0 ? `-${formatTime(Math.max(0, duration - current))}` : formatTime(current);
                const rightPart = formatTime(duration);
                const newText = `${leftPart} / ${rightPart}`;

                if (lastText !== newText) {
                    if (isMobileMode && timeCurrentEl && timeTotalEl) {
                        timeCurrentEl.textContent = leftPart;
                        timeTotalEl.textContent = ` / ${rightPart}`;
                    } else {
                        timeDisplay.innerText = newText;
                    }
                    lastText = newText;
                }
            });
        }

        function getEventClientX(evt) {
            if (!evt) return null;
            if (Number.isFinite(evt.clientX) && (evt.type !== 'pointercancel' || evt.clientX > 0)) {
                return evt.clientX;
            }
            if (evt.touches && evt.touches.length > 0 && Number.isFinite(evt.touches[0].clientX)) {
                return evt.touches[0].clientX;
            }
            if (evt.changedTouches && evt.changedTouches.length > 0 && Number.isFinite(evt.changedTouches[0].clientX)) {
                return evt.changedTouches[0].clientX;
            }
            return null;
        }

        function updateScrubPreview(event, commitSeek = false) {
            const duration = getDuration();
            if (!duration) return;
            const clientX = getEventClientX(event);
            const r = progressContainer.getBoundingClientRect();
            if (clientX !== null && r.width > 0) {
                const ratio = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
                state.scrubTargetTime = ratio * duration;
                if (scrubPreviewPill) {
                    const clampedPct = Math.max(6, Math.min(94, ratio * 100));
                    scrubPreviewPill.style.left = clampedPct + '%';
                    scrubPreviewPill.innerText = formatTime(state.scrubTargetTime);
                }
            }
            if (commitSeek && state.scrubTargetTime !== null) {
                const targetToCommit = state.scrubTargetTime;
                state.scrubTargetTime = null;
                beginExternalUserSeek(targetToCommit);
            }
            updateTime(true);
        }

        function isAnyPanelOpen() {
            const isMoreOpen = isMobileMode
                ? isMoreVideosOpen
                : (moreVideosDrawer && moreVideosDrawer.classList.contains('is-open'));
            return isMoreOpen ||
                isMobileDescOpen ||
                settingsPanel.classList.contains('is-open') ||
                (mobileMoreSettingsPanel && mobileMoreSettingsPanel.classList.contains('is-open')) ||
                speedPanel.classList.contains('is-open') ||
                qualityPanel.classList.contains('is-open') ||
                subtitlesPanel.classList.contains('is-open') ||
                substylePanel.classList.contains('is-open') ||
                (sleepPanel && sleepPanel.classList.contains('is-open')) ||
                (audioEffectsPanel && audioEffectsPanel.classList.contains('is-open')) ||
                (embedPanel && embedPanel.classList.contains('is-open')) ||
                (volGroup && volGroup.classList.contains('is-volume-open'));
        }

        function hideControls() {
            clearTimeout(hideTimeout);
            if (isScreenLocked) {
                isControlsVisible = false;
                wrapper.classList.remove('has-controls-visible');
                return;
            }
            if (!state.wantPlaying || isAnyPanelOpen() || isScrubbing) return;
            isControlsVisible = false;
            wrapper.classList.remove('has-controls-visible');
            controls.classList.add('is-controls-hidden');
            if (!isMobileMode) {
                wrapper.style.cursor = 'none';
            }
        }

        function showControls(skipAutoHide = false) {
            if (isScreenLocked) return;
            const wasHidden = !isControlsVisible;
            isControlsVisible = true;
            wrapper.classList.add('has-controls-visible');
            if (wasHidden) {
                progressContainer.classList.add('is-scrubbing');
                updateTime(true);
                requestAnimationFrame(() => {
                    syncTopTitleBounds();
                    if (!isScrubbing) progressContainer.classList.remove('is-scrubbing');
                });
            }
            controls.classList.remove('is-controls-hidden');
            if (!isMobileMode) {
                wrapper.style.cursor = 'default';
            }
            clearTimeout(hideTimeout);
            if (!skipAutoHide) {
                hideTimeout = setTimeout(() => {
                    hideControls();
                }, isMobileMode ? 3500 : 2500);
            }
        }

        function updateSpeedUI(newSpeed) {
            const clamped = Math.max(0.25, Math.min(2, newSpeed));
            speedSlider.value = clamped;
            speedHeader.innerText = clamped.toFixed(2) + 'x';
            speedValue.innerText = clamped === 1 ? (isMobileMode ? '1x' : 'Normal') : clamped + 'x';

            const pct = ((clamped - 0.25) / (2 - 0.25)) * 100;
            speedSlider.style.background = `linear-gradient(to right, #fff ${pct}%, rgba(255, 255, 255, 0.3) ${pct}%)`;

            speedPresets.forEach(btn => {
                const spd = parseFloat(btn.getAttribute('data-speed'));
                btn.classList.toggle('is-active', Math.abs(spd - clamped) < 0.01);
            });
            return clamped;
        }

        function applySpeedDebounced(newSpeed) {
            pendingSpeedRate = Math.max(0.25, Math.min(2, newSpeed));
            const now = compat.now();
            if (!lastSpeedSliderApplyAt || now - lastSpeedSliderApplyAt >= 90) {
                lastSpeedSliderApplyAt = now;
                const rate = pendingSpeedRate;
                pendingSpeedRate = null;
                setPlaybackRate(rate, true);
                return;
            }
            if (speedDebounceTimer) return;
            speedDebounceTimer = setTimeout(() => {
                speedDebounceTimer = 0;
                if (pendingSpeedRate !== null) {
                    lastSpeedSliderApplyAt = compat.now();
                    const rate = pendingSpeedRate;
                    pendingSpeedRate = null;
                    setPlaybackRate(rate, true);
                }
            }, 90);
        }

        function updateSpeedState(newSpeed) {
            const clamped = updateSpeedUI(newSpeed);
            if (speedDebounceTimer) {
                clearTimeout(speedDebounceTimer);
                speedDebounceTimer = 0;
            }
            pendingSpeedRate = null;
            lastSpeedSliderApplyAt = compat.now();
            setPlaybackRate(clamped, true);
        }

        function updateEmbedCode() {
            if (!embedPanel) return;
            let hasError = false;
            const wVal = embedWidth.value;
            const hVal = embedHeight.value;
            const brVal = embedBR.value;

            const isNumOrPct = (val) => /^(\d+|\d+%)$/.test(val);
            const isNum = (val) => /^\d+$/.test(val);

            const wErr = controls.querySelector('.width-error');
            const hErr = controls.querySelector('.height-error');
            const brErr = controls.querySelector('.br-error');

            if (!isNumOrPct(wVal) && wVal !== '') { wErr.style.display = 'block'; embedWidth.style.borderColor = '#ff4d4d'; hasError = true; } else { wErr.style.display = 'none'; embedWidth.style.borderColor = ''; }
            if (!isNumOrPct(hVal) && hVal !== '') { hErr.style.display = 'block'; embedHeight.style.borderColor = '#ff4d4d'; hasError = true; } else { hErr.style.display = 'none'; embedHeight.style.borderColor = ''; }
            if (!isNum(brVal) && brVal !== '') { brErr.style.display = 'block'; embedBR.style.borderColor = '#ff4d4d'; hasError = true; } else { brErr.style.display = 'none'; embedBR.style.borderColor = ''; }

            if (hasError) {
                embedText.value = 'Please fix the errors above to generate valid embed code.';
                return;
            }

            const w = wVal || '560';
            const h = hVal || '315';
            const br = brVal ? `border-radius: ${brVal}px;` : 'border-radius: 0px;';
            const fq = embedForceQuality ? embedForceQuality.value : '';
            const srcUrl = `https://${actualHost}/embed/${encodedVideoId}${fq ? '?forcequality=' + encodeURIComponent(fq) : ''}`;
            const fqAttr = fq ? ` forcequality="${escapeHtml(fq)}"` : ' forcequality=""';

            embedText.value = `<iframe src="${srcUrl}" width="${w}" height="${h}" frameborder="0" style="${br}"${fqAttr} referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
        }

        function onDataBuffered() {
            if (Boolean(document.hidden) !== state.hidden) {
                handleTabVisibility();
            }
            getAuthoritativeDuration();
            if (state.bgWarmingVideo && isEffectivelyHidden()) {
                maintainHiddenVideoBuffer(compat.now(), true);
            }
            if (state.isRetrying) return;
            if (state.userSeeking) {
                completeUserSeek();
                return;
            }
            if (!state.wantPlaying) {
                if (video.readyState >= 2 && (!isDualPlaying || audio.readyState >= 2)) {
                    setBufferSpinner(false);
                    revealVideoWhenFrameReady();
                    if (isSwitchingQuality) {
                        isSwitchingQuality = false;
                        showToast(`Switched to ${activeQualityObj.label}`, 2000);
                    }
                }
                return;
            }
            if (isPlaybackCompleted()) return;
            if (state.cancelSeekWait || state.launchingPlay || state.audioStarting || state.holdingVideoForSync || state.wakeSyncing) return;
            if (isDualPlaying && !nativeGetAPaused() && (isTabWaking() || isLiveSnapping())) {
                return;
            }
            if (state.buffering || (!canPlayBackgroundAudioOnly() && nativeGetVPaused() && !nativeGetVEnded()) || (isDualPlaying && nativeGetAPaused() && !audio.ended && !state.pendingBackgroundAutoplay)) {
                syncPlaybackState();
            }
        }

        video.addEventListener('loadedmetadata', () => {
            getAuthoritativeDuration();
            enforceRateAndVolume(false);
            if (state.videoSeekPending && (!isEffectivelyHidden() || !isDualPlaying)) {
                const target = state.seekTarget;
                state.videoSeekPending = false;
                if (target > 0) {
                    setVideoTimeInternally(target);
                }
            }
            if (hasCaptions) {
                setSubtitleTrack(activeSubIdx, true, false);
            }
            updateTime(true);
            updateMediaSessionPosition(true);
            onDataBuffered();
        });

        audio.addEventListener('loadedmetadata', () => {
            if (!isDualPlaying) {
                pauseAudioOnly();
                return;
            }
            getAuthoritativeDuration();
            enforceRateAndVolume(false);
            if (state.audioSeekPending) {
                const target = state.seekTarget;
                state.audioSeekPending = false;
                if (target > 0) {
                    setAudioTimeInternally(target);
                }
            }
            updateTime(true);
            updateMediaSessionPosition(true);
            onDataBuffered();
        });

        video.addEventListener('progress', () => {
            accumulateMediaProgress();
            updateBufferBar(false);
            onDataBuffered();
        });
        audio.addEventListener('progress', () => {
            if (!isDualPlaying) return;
            accumulateMediaProgress();
            updateBufferBar(false);
            onDataBuffered();
        });

        ['canplay', 'canplaythrough', 'loadeddata'].forEach(evName => {
            video.addEventListener(evName, () => {
                if (!video.seeking && video.readyState >= 2) {
                    revealVideoWhenFrameReady();
                }
                onDataBuffered();
            });
            audio.addEventListener(evName, () => {
                if (isDualPlaying) {
                    if (audio.readyState >= 3) state.stallProgressSinceA = 0;
                    onDataBuffered();
                }
            });
        });

        video.addEventListener('play', () => {
            if (!state.wantPlaying) {
                pauseVideoOnly();
                return;
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            if (isMobileMode && !isDualPlaying && currentAudioEffect !== 'off' && !audioCtx && state.hasUserGesture) {
                setAudioEffectMode(currentAudioEffect, true, true);
            }
            enforceRateAndVolume(false);
            ensureFpsCounter();
        });

        video.addEventListener('playing', () => {
            if (isMobileMode && video.hasAttribute('poster')) {
                video.removeAttribute('poster');
            }
            if (!isDualPlaying) state.stallProgressSinceV = 0;
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            if (isMobileMode && !isDualPlaying && currentAudioEffect !== 'off' && !audioCtx && state.hasUserGesture) {
                setAudioEffectMode(currentAudioEffect, true, true);
            }
            enforceRateAndVolume(false);
            revealVideoWhenFrameReady();
            ensureFpsCounter();
            onDataBuffered();
        });

        audio.addEventListener('play', () => {
            if (!isDualPlaying || !state.wantPlaying) {
                pauseAudioOnly();
                return;
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            if (isMobileMode && currentAudioEffect !== 'off' && !audioCtx && state.hasUserGesture) {
                setAudioEffectMode(currentAudioEffect, true, true);
            }
            enforceRateAndVolume(false);
        });

        audio.addEventListener('playing', () => {
            if (!isDualPlaying) {
                pauseAudioOnly();
                return;
            }
            hasUnlockedAudioOnGesture = true;
            state.stallProgressSinceA = 0;
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            if (isMobileMode && currentAudioEffect !== 'off' && !audioCtx && state.hasUserGesture) {
                setAudioEffectMode(currentAudioEffect, true, true);
            }
            enforceRateAndVolume(false);
            onDataBuffered();
        });

        video.addEventListener('waiting', () => {
            state.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            if (!isDualPlaying && isEffectivelyHidden() && state.wantPlaying && !state.userSeeking && !state.isRetrying && !state.endedCompleted && !isPlaybackCompleted() && !isStreamNearItsEnd(video, true)) {
                const vCurW = nativeGetVTime() || 0;
                const vLeadW = bufferMonitor.ahead(video, vCurW);
                if (video.readyState < 3 || vLeadW < 0.15) {
                    if (!state.stallProgressSinceV) {
                        state.stallProgressSinceV = compat.now();
                        state.lastStallBufV = vLeadW;
                        state.lastStallRsV = video.readyState || 0;
                    }
                    armNetworkWatchdog();
                }
            }
        });

        video.addEventListener('stalled', () => {
            if (!isDualPlaying && isEffectivelyHidden() && state.wantPlaying && !state.isRetrying && !state.endedCompleted && !isPlaybackCompleted() && !isStreamNearItsEnd(video, true)) {
                const vCurS = nativeGetVTime() || 0;
                const vLeadS = bufferMonitor.ahead(video, vCurS);
                if (video.readyState < 3 || vLeadS < 0.25) {
                    if (!state.stallProgressSinceV) {
                        state.stallProgressSinceV = compat.now();
                        state.lastStallBufV = vLeadS;
                        state.lastStallRsV = video.readyState || 0;
                    }
                    armNetworkWatchdog();
                }
            }
        });

        audio.addEventListener('waiting', () => {
            state.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            if (!isDualPlaying || state.isRetrying || state.launchingPlay || !state.wantPlaying || state.userSeeking || state.endedCompleted || isPlaybackCompleted() || isStreamNearItsEnd(audio, false)) return;
            if (canPlayBackgroundAudioOnly()) {
                const aCurW = nativeGetATime() || 0;
                const aLeadW = bufferMonitor.ahead(audio, aCurW);
                if (audio.readyState < 3 || aLeadW < 0.12) {
                    if (!state.stallProgressSinceA) {
                        state.stallProgressSinceA = compat.now();
                        state.lastStallBufA = aLeadW;
                        state.lastStallRsA = audio.readyState || 0;
                    }
                    armNetworkWatchdog();
                }
                return;
            }
            const aLead = bufferMonitor.ahead(audio, nativeGetATime());
            if (audio.readyState < 2 && aLead < 0.04) {
                setBufferSpinner(true);
                freezeBothStreams();
                armNetworkWatchdog();
            }
        });

        audio.addEventListener('stalled', () => {
            if (!isDualPlaying || !state.wantPlaying || state.isRetrying || state.endedCompleted || isPlaybackCompleted() || isStreamNearItsEnd(audio, false)) return;
            if (isEffectivelyHidden() && (state.bgAudioAllowed || canAllowBackgroundAudio())) {
                const aCurS = nativeGetATime() || 0;
                const aLeadS = bufferMonitor.ahead(audio, aCurS);
                if (audio.readyState < 3 || aLeadS < 0.25) {
                    if (!state.stallProgressSinceA) {
                        state.stallProgressSinceA = compat.now();
                        state.lastStallBufA = aLeadS;
                        state.lastStallRsA = audio.readyState || 0;
                    }
                    armNetworkWatchdog();
                }
            }
        });

        video.addEventListener('seeking', () => {
            state.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            const dur = getDuration();
            if (dur && (dur - getCurrentTime() <= 20)) {
                hasSeekedNearEnd = true;
                isNaturalEnd = false;
            }
        });

        audio.addEventListener('seeking', () => {
            if (!isDualPlaying) return;
            const dur = getDuration();
            if (!state.internalAudioSeeking && dur && (dur - getCurrentTime() <= 20)) {
                hasSeekedNearEnd = true;
                isNaturalEnd = false;
            }
        });

        video.addEventListener('seeked', () => {
            state.videoSeekPending = false;
            if (state.bgShadowSeeking && isEffectivelyHidden() && !state.userSeeking) {
                state.bgShadowSeeking = false;
                state.internalVideoSeeking = false;
                if (state.bgWarmingVideo) {
                    maintainHiddenVideoBuffer(compat.now(), true);
                }
                return;
            }
            if (state.internalVideoSeeking) state.internalVideoSeeking = false;
            revealVideoWhenFrameReady();
            renderActiveSubtitles();
            if (state.isRetrying || state.wakeSyncing) return;
            if (isLiveSnapping()) {
                state.liveSnapUntil = 0;
                const snapNow = compat.now();
                state.lastCorrectionAt = snapNow;
                state.playGraceUntil = Math.max(state.playGraceUntil, snapNow + 550);
                state.steadyPlaybackSince = snapNow + 1200;
                if (state.wantPlaying && !isEffectivelyHidden() && nativeGetVPaused() && !nativeGetVEnded() && video.readyState >= 2) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                return;
            }
            if (state.userSeeking) {
                completeUserSeek();
            } else if (state.wantPlaying && !state.isRetrying && !state.cancelSeekWait && !state.launchingPlay && !state.holdingVideoForSync && !state.wakeSyncing) {
                if (state.buffering || (!canPlayBackgroundAudioOnly() && nativeGetVPaused()) || (isDualPlaying && nativeGetAPaused())) {
                    syncPlaybackState();
                }
            }
            updateMediaSessionPosition(true);
        });

        audio.addEventListener('seeked', () => {
            if (!isDualPlaying) return;
            state.audioSeekPending = false;
            if (state.internalAudioSeeking) state.internalAudioSeeking = false;
            if (state.isRetrying || state.wakeSyncing || isLiveSnapping() || isTabWaking()) return;
            if (state.userSeeking) {
                completeUserSeek();
            } else if (state.wantPlaying && !state.cancelSeekWait && !state.launchingPlay && !state.holdingVideoForSync) {
                if (state.buffering || (!canPlayBackgroundAudioOnly() && nativeGetVPaused()) || nativeGetAPaused()) {
                    syncPlaybackState();
                }
            }
            updateMediaSessionPosition(true);
        });

        function handleExternalPause(sourceEl) {
            if (compat.now() < internalPauseUntil || state.internalDepth > 0) return;
            if (Boolean(document.hidden) !== state.hidden) handleTabVisibility();
            if (state.endedCompleted || isPlaybackCompleted()) return;
            if (sourceEl === video && isDualPlaying) {
                const becomingHidden = Boolean((document.hidden || state.hidden) && !isInPiP());
                if (becomingHidden || state.wakeSyncing || state.holdingVideoForSync || state.launchingPlay || isStreamNearItsEnd(video, true)) {
                    return;
                }
                if (state.wantPlaying && !state.buffering && !state.userSeeking && !state.isRetrying && !state.cancelSeekWait) {
                    if (!nativeGetAPaused()) pauseAudioOnly();
                    syncPlaybackState();
                }
                return;
            }
            if (!state.wantPlaying || state.isRetrying || state.userSeeking || state.buffering || state.launchingPlay || state.audioStarting) return;
            if (sourceEl.ended || sourceEl.seeking) return;
            const isPrimary = isDualPlaying ? (sourceEl === audio) : (sourceEl === video);
            if (!isPrimary) return;

            if (isEffectivelyHidden()) {
                const srcCur = isDualPlaying ? (nativeGetATime() || 0) : (nativeGetVTime() || 0);
                const srcBuf = bufferMonitor.ahead(sourceEl, srcCur);
                if (sourceEl.readyState < 3 || srcBuf < 0.15) {
                    if (isDualPlaying) {
                        if (!state.stallProgressSinceA) {
                            state.stallProgressSinceA = compat.now();
                            state.lastStallBufA = srcBuf;
                            state.lastStallRsA = sourceEl.readyState || 0;
                        }
                    } else {
                        if (!state.stallProgressSinceV) {
                            state.stallProgressSinceV = compat.now();
                            state.lastStallBufV = srcBuf;
                            state.lastStallRsV = sourceEl.readyState || 0;
                        }
                    }
                    armNetworkWatchdog();
                    return;
                }
            }

            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            state.wantPlaying = false;
            freezeBothStreams({ alignToAnchor: true });
            updatePlayPauseUI();
        }

        video.addEventListener('pause', () => handleExternalPause(video));
        audio.addEventListener('pause', () => handleExternalPause(audio));

        video.addEventListener('volumechange', () => {
            if (isDualPlaying && (!video.muted || video.volume !== 0)) {
                video.muted = true;
                video.volume = 0;
            }
        });

        video.addEventListener('timeupdate', () => {
            if (!isDualPlaying) {
                const vCur = nativeGetVTime();
                if (vCur > 0.05 && !state.isRetrying && !state.buffering) {
                    state.savedMasterTime = vCur;
                    if (state.retryCount > 0 && compat.now() - state.lastRetryAt > 12000 && video.readyState >= 3) {
                        state.retryCount = 0;
                    }
                }
                if (isControlsVisible || isScrubbing) updateTime(false);
                updateMediaSessionPosition(false);
            }
        });

        audio.addEventListener('timeupdate', () => {
            if (!isDualPlaying) return;
            if (!state.wantPlaying) {
                if (!nativeGetAPaused()) pauseAudioOnly();
                return;
            }
            if (Boolean(document.hidden) !== state.hidden) {
                handleTabVisibility();
            }
            const currentlyHidden = isEffectivelyHidden();
            const bgAudioOnly = canPlayBackgroundAudioOnly();
            const vEndedOrNearEnd = isStreamNearItsEnd(video, true);
            if (!bgAudioOnly && !state.wakeSyncing && !isTabWaking() && !isLiveSnapping() && !isInPlayGrace() && !state.launchingPlay && !state.holdingVideoForSync && !vEndedOrNearEnd) {
                if (state.buffering || state.userSeeking || state.isRetrying || nativeGetVPaused() || video.seeking) {
                    pauseAudioOnly();
                    return;
                }
            }
            if (state.userSeeking || (state.buffering && !bgAudioOnly)) return;
            const aCur = nativeGetATime();
            if (aCur > 0.05) {
                if (canAcceptLiveAudioAdvance(aCur)) {
                    state.savedMasterTime = aCur;
                }
                state.hasStartedPlayback = true;
                state.initialAutoplayAttempt = false;
                state.pendingBackgroundAutoplay = false;
                if (state.retryCount > 0 && compat.now() - state.lastRetryAt > 12000 && (currentlyHidden || video.readyState >= 3) && audio.readyState >= 3) {
                    state.retryCount = 0;
                }
            }
            getAuthoritativeDuration();
            if (currentlyHidden && bgAudioOnly) {
                maintainHiddenVideoBuffer(compat.now(), false);
            }
            if (isControlsVisible || isScrubbing) updateTime(false);
            updateMediaSessionPosition(false);
            if (isPlaybackCompleted()) {
                onStreamEnded();
            }
        });

        video.addEventListener('durationchange', () => {
            getAuthoritativeDuration();
            updateTime(true);
            updateMediaSessionPosition(true);
        });
        audio.addEventListener('durationchange', () => {
            if (!isDualPlaying) return;
            getAuthoritativeDuration();
            updateTime(true);
            updateMediaSessionPosition(true);
        });

        video.addEventListener('error', () => {
            if (video.getAttribute('src')) {
                const code = video.error ? video.error.code : 0;
                queueRetry('video', code);
            }
        });
        audio.addEventListener('error', () => {
            if (isDualPlaying && audio.getAttribute('src')) {
                const code = audio.error ? audio.error.code : 0;
                queueRetry('audio', code);
            }
        });

        video.addEventListener('ended', onStreamEnded);
        audio.addEventListener('ended', onStreamEnded);

        state.tickTimer = setInterval(function() {
            const now = compat.now();
            const tickDt = state.lastTickAt > 0 ? Math.max(0, now - state.lastTickAt) : syncConfig.tickMs;
            state.lastTickAt = now;
            const mainThreadPaused = tickDt > 200;

            if (Boolean(document.hidden) !== state.hidden) {
                handleTabVisibility();
            }

            if (state.isRetrying || isScrubbing) {
                state.vStallMs = 0;
                state.aStallMs = 0;
                state.starveTicks = 0;
                return;
            }

            const vPaused = nativeGetVPaused();
            const aPaused = isDualPlaying ? nativeGetAPaused() : vPaused;

            if (!state.wantPlaying && !state.userSeeking) {
                if (state.buffering) setBufferSpinner(false);
                if (!vPaused) pauseVideoOnly();
                if (isDualPlaying && !aPaused) pauseAudioOnly();
                return;
            }

            if ((isControlsVisible || isScrubbing) && now - lastUiTimeTickAt >= 80) {
                lastUiTimeTickAt = now;
                updateTime(false);
            }

            const liveVideo = nativeGetVTime() || 0;
            const liveAudio = isDualPlaying ? (nativeGetATime() || 0) : liveVideo;
            const hiddenEffective = isEffectivelyHidden();

            const resetStallTrackers = function() {
                state.vStallMs = 0;
                state.aStallMs = 0;
                state.starveTicks = 0;
                state.prevVideoTime = liveVideo;
                state.prevAudioTime = liveAudio;
            };

            if (mainThreadPaused && !hiddenEffective) {
                resetStallTrackers();
            }

            const statsVisible = Boolean(statsOverlay && statsOverlay.classList.contains('is-visible'));
            if (statsVisible || state.buffering || state.userSeeking || (now - state.lastHiddenTelemetryAt) >= (hiddenEffective ? 400 : 120)) {
                state.lastHiddenTelemetryAt = now;
                updateSyncTelemetry();
            }

            const vEndedNative = nativeGetVEnded();
            const aEndedNative = isDualPlaying ? Boolean(audio.ended) : vEndedNative;

            if (!hiddenEffective && (statsVisible || (now - state.lastFrameSampleAt) >= 500)) {
                state.lastFrameSampleAt = now;
                const isSteadyNow = Boolean(
                    state.wantPlaying &&
                    !vPaused &&
                    !aPaused &&
                    !video.seeking &&
                    (!isDualPlaying || !audio.seeking) &&
                    !vEndedNative &&
                    !aEndedNative &&
                    video.readyState >= 3 &&
                    !state.buffering &&
                    !state.userSeeking &&
                    !state.isRetrying &&
                    !state.launchingPlay &&
                    !state.holdingVideoForSync &&
                    !state.wakeSyncing &&
                    !isTabWaking() &&
                    !isLiveSnapping() &&
                    state.steadyPlaybackSince > 0 &&
                    now >= state.steadyPlaybackSince
                );
                sampleVideoFrameStats(video, isSteadyNow);
            }

            if (state.wantPlaying && isPlaybackCompleted()) {
                resetStallTrackers();
                onStreamEnded();
                return;
            }

            const vSameFrame = Math.abs(liveVideo - state.prevVideoTime) < 0.0005;
            const aSameFrame = Math.abs(liveAudio - state.prevAudioTime) < 0.0005;
            const needFreshBuf = hiddenEffective || state.buffering || state.userSeeking || vSameFrame || aSameFrame || video.readyState < 3 || (isDualPlaying && audio.readyState < 3) || (now - state.lastTickBufCheckAt >= 200);
            let vCurAhead = 99;
            let aCurAhead = 99;
            if (needFreshBuf) {
                state.lastTickBufCheckAt = now;
                vCurAhead = bufferMonitor.ahead(video, liveVideo);
                aCurAhead = isDualPlaying ? bufferMonitor.ahead(audio, liveAudio) : vCurAhead;
            }

            const vNearEndNow = isStreamNearItsEnd(video, true);
            const aNearEndNow = isDualPlaying ? isStreamNearItsEnd(audio, false) : vNearEndNow;

            if (state.userSeeking) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                state.endStallSince = 0;
                resetStallTrackers();
                const bypassVideoSeek = canPlayBackgroundAudioOnly() || Boolean(isDualPlaying && hiddenEffective && canAllowBackgroundAudio());
                if (bypassVideoSeek) {
                    if (!vPaused) pauseVideoOnly();
                } else if (!vPaused || (isDualPlaying && !aPaused)) {
                    freezeBothStreams();
                }
                const seekElapsed = now - state.seekStartTime;
                if (seekElapsed >= getSeekTimeout()) {
                    const seekWaitA = Boolean(isDualPlaying && !aNearEndNow && !aEndedNative && audio.readyState < 2);
                    const seekWaitV = Boolean(!bypassVideoSeek && !vNearEndNow && !vEndedNative && video.readyState < 2);
                    if (checkStallProgress(true, now, seekWaitA, aCurAhead)) return;
                    if (checkStallProgress(false, now, seekWaitV, vCurAhead)) return;
                }
                if ((!bypassVideoSeek && (video.seeking || state.videoSeekPending)) || (isDualPlaying && (audio.seeking || state.audioSeekPending))) {
                    return;
                }
                completeUserSeek();
                return;
            }

            enforceRateAndVolume(false);

            if (!isDualPlaying) {
                if (hiddenEffective) {
                    state.aStallMs = 0;
                    state.starveTicks = 0;
                    if (video.networkState === 0 && video.getAttribute('src')) {
                        try { video.load(); } catch (_) {}
                    }
                    const vWaitingBg = Boolean(!vNearEndNow && !vEndedNative && !video.seeking && (video.readyState < 3 || vCurAhead < 0.12) && (vPaused || Math.abs(liveVideo - state.prevVideoTime) < 0.002));
                    if (checkStallProgress(false, now, vWaitingBg, vCurAhead)) {
                        state.prevVideoTime = liveVideo;
                        return;
                    }
                    state.prevVideoTime = liveVideo;
                    if (vPaused && !vEndedNative && !state.launchingPlay && video.readyState >= 2 && vCurAhead >= 0.45) {
                        startLockstepPlayback();
                    }
                    return;
                }
                if (state.buffering) {
                    resetStallTrackers();
                    const bufNeedM = getMinResumeBuffer();
                    const waitM = Boolean(!vNearEndNow && !vEndedNative && !video.seeking && (video.readyState < 2 || vCurAhead < bufNeedM));
                    if (checkStallProgress(false, now, waitM, vCurAhead)) return;
                    syncPlaybackState();
                    return;
                }
                checkStallProgress(false, now, false, vCurAhead);
                if (vPaused && !vEndedNative && !state.launchingPlay) {
                    syncPlaybackState();
                    return;
                }
                const singleStarveThreshold = getTargetPlaybackRate() < 0.75 ? 14 : 8;
                if (!mainThreadPaused && !vNearEndNow && !video.seeking && vSameFrame && ((video.readyState < 2 && vCurAhead < 0.08) || (video.readyState < 3 && vCurAhead < 0.04))) {
                    state.starveTicks++;
                    if (state.starveTicks >= singleStarveThreshold) {
                        state.starveTicks = 0;
                        setBufferSpinner(true);
                        pauseVideoOnly();
                        armNetworkWatchdog();
                    }
                } else {
                    state.starveTicks = 0;
                }
                state.prevVideoTime = liveVideo;
                return;
            }

            const rawVDurNow = nativeGetVDur() || getAuthoritativeDuration() || 0;
            const rawADurNow = nativeGetADur() || getAuthoritativeDuration() || 0;
            const vFinishedAtEnd = Boolean(vEndedNative || (rawVDurNow > 0 && rawVDurNow - liveVideo <= 0.06 && vPaused));
            const aFinishedAtEnd = Boolean(aEndedNative || (rawADurNow > 0 && rawADurNow - liveAudio <= 0.06 && aPaused));

            if (!state.userSeeking && !state.buffering && !audio.seeking && !aPaused && liveAudio > 0.05) {
                if (canAcceptLiveAudioAdvance(liveAudio)) {
                    state.savedMasterTime = liveAudio;
                }
                state.hasStartedPlayback = true;
                state.initialAutoplayAttempt = false;
                state.pendingBackgroundAutoplay = false;
            }

            if (vFinishedAtEnd && aFinishedAtEnd) {
                state.endStallSince = 0;
                resetStallTrackers();
                onStreamEnded();
                return;
            }

            if (canPlayBackgroundAudioOnly() && aFinishedAtEnd) {
                state.endStallSince = 0;
                resetStallTrackers();
                onStreamEnded();
                return;
            }

            if (vFinishedAtEnd && !aFinishedAtEnd) {
                setBufferSpinner(false);
                const aNotMovingEnd = aSameFrame;
                state.prevAudioTime = liveAudio;
                state.prevVideoTime = liveVideo;
                if (rawADurNow > 0 && liveAudio >= rawADurNow - 1.5 && aNotMovingEnd && (aPaused || audio.readyState >= 3 || audio.networkState !== 2)) {
                    if (!state.endStallSince) state.endStallSince = now;
                    if (now - state.endStallSince >= 650) {
                        state.endStallSince = 0;
                        onStreamEnded();
                        return;
                    }
                } else {
                    state.endStallSince = 0;
                }
                if (aPaused && !aEndedNative && !state.audioStarting && audio.readyState >= 2 && !audio.seeking) {
                    runInternal(function() { compat.safePlay(nativeAudioPlay); });
                }
                return;
            }

            if (aFinishedAtEnd && !vFinishedAtEnd && !hiddenEffective) {
                setBufferSpinner(false);
                const vNotMovingEnd = vSameFrame;
                state.prevVideoTime = liveVideo;
                state.prevAudioTime = liveAudio;
                if (rawVDurNow > 0 && liveVideo >= rawVDurNow - 1.5 && vNotMovingEnd && (vPaused || video.readyState >= 3 || video.networkState !== 2)) {
                    if (!state.endStallSince) state.endStallSince = now;
                    if (now - state.endStallSince >= 650) {
                        state.endStallSince = 0;
                        onStreamEnded();
                        return;
                    }
                } else {
                    state.endStallSince = 0;
                }
                if (vPaused && !vEndedNative && video.readyState >= 2 && !video.seeking) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                return;
            }

            if (hiddenEffective) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                state.vStallMs = 0;
                state.starveTicks = 0;
                state.prevVideoTime = liveVideo;
                if (!vPaused) pauseVideoOnly();
                if (!state.bgAudioAllowed && canAllowBackgroundAudio()) {
                    state.bgAudioAllowed = true;
                }
                if (!state.bgAudioAllowed) {
                    state.aStallMs = 0;
                    state.prevAudioTime = liveAudio;
                    if (!aPaused) pauseAudioOnly();
                    if (!state.pendingBackgroundAutoplay) {
                        syncPlaybackState();
                    }
                    return;
                }
                if (audio.networkState === 0 && audio.getAttribute('src')) {
                    try { audio.load(); } catch (_) {}
                }
                if (state.audioStarting && (now - state.audioStartingAt > 3000) && Math.abs(liveAudio - state.prevAudioTime) < 0.002) {
                    state.audioStarting = false;
                }
                const aWaitingBg = Boolean(!aNearEndNow && !aEndedNative && !audio.seeking && (audio.readyState < 3 || aCurAhead < 0.12) && (aPaused || Math.abs(liveAudio - state.prevAudioTime) < 0.002));
                if (checkStallProgress(true, now, aWaitingBg, aCurAhead)) {
                    state.prevAudioTime = liveAudio;
                    return;
                }
                if (!aPaused && !aNearEndNow && !aEndedNative && !audio.seeking && audio.readyState >= 3 && aCurAhead >= 0.25 && Math.abs(liveAudio - state.prevAudioTime) < 0.002) {
                    state.aStallMs += Math.min(tickDt || syncConfig.tickMs, 1500);
                    if (state.aStallMs >= 3200) {
                        state.aStallMs = 0;
                        try { nativeSetATime(liveAudio); } catch (_) {}
                        runInternal(function() { compat.safePlay(nativeAudioPlay); });
                    }
                } else {
                    state.aStallMs = 0;
                }
                state.prevAudioTime = liveAudio;
                if (aPaused && !aEndedNative && !state.audioStarting && !audio.seeking && !state.pendingBackgroundAutoplay) {
                    startLockstepPlayback();
                } else if (!aEndedNative) {
                    maintainHiddenVideoBuffer(now, false);
                }
                return;
            }

            if (state.holdingVideoForSync) {
                resetStallTrackers();
                return;
            }

            if (state.wakeSyncing) {
                resetStallTrackers();
                if (!aNearEndNow && !aPaused && (audio.readyState < 2 || aCurAhead < 0.04)) {
                    cancelWakeSync();
                    setBufferSpinner(true);
                    freezeBothStreams();
                    armNetworkWatchdog();
                }
                return;
            }

            if (isLiveSnapping()) {
                resetStallTrackers();
                if (video.seeking || audio.seeking || video.readyState < 2) return;
                state.liveSnapUntil = 0;
                state.lastCorrectionAt = now;
                state.playGraceUntil = Math.max(state.playGraceUntil, now + 500);
                state.steadyPlaybackSince = now + 1000;
                if (vPaused && !vEndedNative && video.readyState >= 2) {
                    runInternal(function() { compat.safePlay(nativeVideoPlay); });
                    ensureFpsCounter();
                }
                if (aPaused && !aEndedNative && !state.audioStarting && audio.readyState >= 2 && !audio.seeking) {
                    runInternal(function() { compat.safePlay(nativeAudioPlay); });
                }
                return;
            }

            if (isTabWaking()) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                resetStallTrackers();
                if (!aPaused) {
                    if (video.readyState === 0) {
                        reprimeEvictedVideo(liveAudio, false);
                    } else if (vPaused && !video.seeking && video.readyState >= 2) {
                        resyncVideoToLiveAudioOnWake(0);
                    }
                    return;
                }
            }

            if (state.launchingPlay || state.audioStarting || state.cancelSeekWait) {
                resetStallTrackers();
                return;
            }

            if (state.buffering) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                resetStallTrackers();
                if (!aPaused || !vPaused) freezeBothStreams();
                const bufNeedV = getMinResumeBuffer();
                const bufNeedA = getRequiredAudioBuffer(bufNeedV);
                const waitAudioBuf = Boolean(!aNearEndNow && !aEndedNative && !audio.seeking && (audio.readyState < 2 || aCurAhead < bufNeedA));
                const waitVideoBuf = Boolean(!vNearEndNow && !vEndedNative && !video.seeking && (video.readyState < 2 || vCurAhead < bufNeedV));
                if (checkStallProgress(true, now, waitAudioBuf, aCurAhead)) return;
                if (checkStallProgress(false, now, waitVideoBuf, vCurAhead)) return;
                syncPlaybackState();
                return;
            }

            checkStallProgress(true, now, false, aCurAhead);
            checkStallProgress(false, now, false, vCurAhead);

            if (video.readyState === 0 && !vNearEndNow) {
                resetStallTrackers();
                reprimeEvictedVideo(liveAudio || getMasterAnchorTime(), false);
                return;
            }

            const vNow = liveVideo;
            const aNow = liveAudio;
            const baseRate = getTargetPlaybackRate();
            const activeRate = Math.max(1, baseRate);
            const starveThreshold = baseRate < 0.75 ? 14 : 8;

            const videoStarved = !mainThreadPaused && !vNearEndNow && !video.seeking && vSameFrame && ((video.readyState < 2 && vCurAhead < 0.08) || (video.readyState < 3 && vCurAhead < 0.04));
            const audioStarved = !mainThreadPaused && !aNearEndNow && !audio.seeking && aSameFrame && ((audio.readyState < 2 && aCurAhead < 0.08) || (audio.readyState < 3 && aCurAhead < 0.04));

            if (videoStarved || audioStarved) {
                state.starveTicks++;
                if (state.starveTicks >= starveThreshold) {
                    state.starveTicks = 0;
                    state.persistentDriftSince = 0;
                    state.persistentDriftSign = 0;
                    state.vStallMs = 0;
                    state.aStallMs = 0;
                    setBufferSpinner(true);
                    if (!aPaused || !vPaused) freezeBothStreams();
                    armNetworkWatchdog();
                }
                state.prevVideoTime = vNow;
                state.prevAudioTime = aNow;
                return;
            }
            state.starveTicks = 0;

            if (vPaused || aPaused) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                resetStallTrackers();
                if (vPaused && aPaused) {
                    syncPlaybackState();
                    return;
                }
                if (vPaused && !aPaused && !vNearEndNow && !video.seeking && video.readyState >= 2) {
                    if (Math.abs(vNow - aNow) <= 0.16 * activeRate && (vCurAhead >= Math.min(0.25, getMinPlayBuffer()) || vNearEndNow)) {
                        runInternal(function() { compat.safePlay(nativeVideoPlay); });
                        ensureFpsCounter();
                        return;
                    }
                }
                if (isInPlayGrace()) return;
                if (!isTabWaking() && !vNearEndNow && !aNearEndNow) {
                    if (!aPaused) pauseAudioOnly();
                    if (!vPaused) pauseVideoOnly();
                }
                syncPlaybackState();
                return;
            }

            const inGrace = isInPlayGrace();
            const vNotMoving = !vEndedNative && !vNearEndNow && vSameFrame;
            const aNotMoving = !aEndedNative && !aNearEndNow && aSameFrame;
            const stallStepMs = mainThreadPaused ? 0 : Math.min(tickDt || syncConfig.tickMs, 60);

            if (vNotMoving) state.vStallMs += stallStepMs;
            else state.vStallMs = 0;

            if (aNotMoving) state.aStallMs += stallStepMs;
            else state.aStallMs = 0;

            const vStalledDur = state.vStallMs;
            const aStalledDur = state.aStallMs;
            const rateScale = Math.max(1, 1 / Math.max(0.25, baseRate));
            const activeDrift = Math.abs(vNow - aNow);
            const minDivergenceForSeek = 0.14 * activeRate;

            if (!inGrace && !aPaused && !aEndedNative && !aNearEndNow && aStalledDur >= Math.round(900 * rateScale) && !vNotMoving && activeDrift > minDivergenceForSeek) {
                resetStallTrackers();
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                const stuckPos = Math.max(aNow, vNow);
                freezeBothStreams();
                prepareCleanAudioResume();
                seekAudioAndWait(stuckPos, function() {
                    syncPlaybackState();
                });
                return;
            }

            if (!inGrace && !vPaused && !vEndedNative && !vNearEndNow && vStalledDur >= Math.round(750 * rateScale) && !aNotMoving && activeDrift > minDivergenceForSeek) {
                resetStallTrackers();
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                if (bufferMonitor.isTimeBuffered(video, aNow, 0.25)) {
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
                const stallLimitMs = Math.round((isHeavyStream() ? 950 : 750) * rateScale);
                if ((vStalledDur >= stallLimitMs && video.readyState < 3 && vCurAhead < 0.15) ||
                    (aStalledDur >= stallLimitMs && audio.readyState < 3 && aCurAhead < 0.15)) {
                    resetStallTrackers();
                    state.persistentDriftSince = 0;
                    state.persistentDriftSign = 0;
                    setBufferSpinner(true);
                    freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }
            } else {
                const graceStallLimitMs = Math.round((isHeavyStream() ? 1500 : 1200) * rateScale);
                if ((vStalledDur >= graceStallLimitMs && !vPaused && video.readyState < 3 && vCurAhead < 0.15) ||
                    (aStalledDur >= graceStallLimitMs && !aPaused && audio.readyState < 3 && aCurAhead < 0.15)) {
                    resetStallTrackers();
                    state.persistentDriftSince = 0;
                    state.persistentDriftSign = 0;
                    setBufferSpinner(true);
                    freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }
            }

            state.prevVideoTime = vNow;
            state.prevAudioTime = aNow;

            if (video.seeking || audio.seeking) {
                state.vStallMs = 0;
                state.aStallMs = 0;
                return;
            }

            if (vEndedNative || aEndedNative || vNearEndNow || aNearEndNow) {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
                state.vStallMs = 0;
                state.aStallMs = 0;
                const bothNearEnd = (rawVDurNow > 0 && rawVDurNow - vNow <= 1.2) && (rawADurNow > 0 && rawADurNow - aNow <= 1.2);
                const bothStoppedEnd = (vSameFrame || vEndedNative) && (aSameFrame || aEndedNative);
                if (bothNearEnd && bothStoppedEnd && (vPaused || video.readyState >= 3 || video.networkState !== 2) && (aPaused || audio.readyState >= 3 || audio.networkState !== 2)) {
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

            const rawGap = vNow - aNow;
            const absRawGap = Math.abs(rawGap);
            const driftThreshold = 0.32 * activeRate;

            if (!inGrace && now >= state.steadyPlaybackSince && (now - state.lastCorrectionAt) >= syncConfig.syncCooldownMs && absRawGap > driftThreshold) {
                const sign = rawGap > 0 ? 1 : -1;
                if (sign !== state.persistentDriftSign || !state.persistentDriftSince) {
                    state.persistentDriftSign = sign;
                    state.persistentDriftSince = now;
                } else if (now - state.persistentDriftSince >= 450) {
                    state.persistentDriftSince = 0;
                    state.persistentDriftSign = 0;
                    state.lastCorrectionAt = now;
                    if (rawGap > 0 && rawGap <= 0.85 * activeRate) {
                        pauseVideoOnly();
                        scheduleWakeHoldResume(rawGap, baseRate);
                    } else {
                        resyncVideoToLiveAudioOnWake(0);
                    }
                }
            } else {
                state.persistentDriftSince = 0;
                state.persistentDriftSign = 0;
            }
        }, syncConfig.tickMs);

        setInterval(() => {
            if (!document.hidden && !nativeGetVPaused() && video.getAttribute('src') && statsOverlay.classList.contains('is-visible')) {
                sampleStatsMetrics();
            }
        }, 500);

        document.addEventListener('visibilitychange', handleTabVisibility, false);
        video.addEventListener('leavepictureinpicture', () => {
            if (document.hidden && isDualPlaying) {
                const canKeepBgAfterPip = canAllowBackgroundAudio();
                state.bgAudioAllowed = canKeepBgAfterPip;
                if (canKeepBgAfterPip) {
                    stopBackgroundVideoWarming(true);
                    pauseVideoOnly();
                } else if (state.wantPlaying) {
                    video.preload = 'auto';
                    pauseVideoOnly();
                    pauseAudioOnly();
                } else {
                    stopBackgroundVideoWarming(true);
                }
            }
        }, false);
        video.addEventListener('enterpictureinpicture', () => {
            state.bgAudioAllowed = false;
            stopBackgroundVideoWarming(false);
            video.preload = 'auto';
            if (isDualPlaying && state.wantPlaying && !state.userSeeking && !state.buffering && !state.isRetrying && !nativeGetAPaused() && nativeGetVPaused()) {
                resyncVideoToLiveAudioOnWake(0);
            }
        }, false);
        window.addEventListener('pagehide', () => {
            if (speedDebounceTimer) {
                clearTimeout(speedDebounceTimer);
                speedDebounceTimer = 0;
            }
            if (fxNormalizerInterval) {
                clearInterval(fxNormalizerInterval);
                fxNormalizerInterval = null;
            }
            clearTimeout(zoomFeedbackTimer);
            clearTimeout(zoomSnapTimer);
            clearPostRateSyncTimer();
            if (topRightResizeObserver) {
                try { topRightResizeObserver.disconnect(); } catch (_) {}
                topRightResizeObserver = null;
            }
            cancelRevealTimers();
            if (state.wantPlaying && isDualPlaying) {
                const aCur = nativeGetATime();
                if (canAcceptLiveAudioAdvance(aCur)) state.savedMasterTime = aCur;
            }
            if (Boolean(document.hidden) !== state.hidden) {
                handleTabVisibility();
            } else {
                clearWakeFrameCheck();
                if (state.wantPlaying && isDualPlaying && !isInPiP()) pauseVideoOnly();
            }
        }, false);
        window.addEventListener('pageshow', () => {
            if (Boolean(document.hidden) !== state.hidden) handleTabVisibility();
        }, false);

        window.addEventListener('online', () => {
            if (!state.wantPlaying) return;
            const errContainer = wrapper.querySelector('.video-runtime-error');
            const isErrVisible = errContainer && errContainer.style.display !== 'none';
            if (isErrVisible) {
                const retryBtn = errContainer.querySelector('.retry-btn');
                if (retryBtn) retryBtn.click();
            } else if (state.isRetrying || state.buffering) {
                state.retryCount = 0;
                state.isRetrying = false;
                clearTimeout(state.retryTimer);
                if (isEffectivelyHidden() && isDualPlaying && canAllowBackgroundAudio()) {
                    retryAudioStreamOnly(getCurrentTime(), compat.now() + '-net');
                } else {
                    loadQuality(activeQualityObj, getCurrentTime(), compat.now() + '-net', true, true);
                }
            }
        });

        wrapper.addEventListener('pointerdown', () => {
            state.hasUserGesture = true;
            state.initialAutoplayAttempt = false;
        }, { passive: true, capture: true });

        ['click', 'touchend', 'keydown'].forEach(evName => {
            wrapper.addEventListener(evName, () => {
                state.hasUserGesture = true;
                state.initialAutoplayAttempt = false;
                ensureSavedAudioEffectUnlocked();
            }, { passive: true, capture: true });
        });

        if (sleepExtendBtn) {
            sleepExtendBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                hideSleepEndedBanner();
                setSleepTimer('10', false);
                playMedia(true);
                showControls();
            });
        }
        if (sleepDismissBtn) {
            sleepDismissBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                hideSleepEndedBanner();
                showControls();
            });
        }
        if (sleepEndedBanner) {
            sleepEndedBanner.addEventListener('click', (evt) => evt.stopPropagation());
        }

        if (mobileLockOverlay) {
            const swallowLockedEvt = (evt) => {
                if (!isScreenLocked) return;
                evt.stopPropagation();
            };
            ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup'].forEach(evName => {
                mobileLockOverlay.addEventListener(evName, swallowLockedEvt);
            });
            mobileLockOverlay.addEventListener('click', (evt) => {
                if (!isScreenLocked) return;
                evt.stopPropagation();
                if (evt.target.closest('.mobile-unlock-pill') && mobileLockOverlay.classList.contains('is-pill-visible')) {
                    setScreenLocked(false, false);
                } else {
                    showLockUnlockPill();
                }
            });
        }

        if (mobileUnlockPill) {
            mobileUnlockPill.addEventListener('click', (evt) => {
                if (!isScreenLocked) return;
                evt.stopPropagation();
                if (mobileLockOverlay.classList.contains('is-pill-visible')) {
                    setScreenLocked(false, false);
                } else {
                    showLockUnlockPill();
                }
            });
        }

        if (mobileSheetBackdrop) {
            mobileSheetBackdrop.addEventListener('click', (evt) => {
                evt.stopPropagation();
                closeAllPanels();
                showControls();
            });
        }

        if (mobileZoomBadge) {
            mobileZoomBadge.addEventListener('pointerdown', (evt) => evt.stopPropagation());
            mobileZoomBadge.addEventListener('click', (evt) => {
                evt.stopPropagation();
                resetVideoZoom();
                ambientController.syncBounds(true);
                showZoomCenterFeedback('text', 'Original', 1300);
                showControls();
            });
        }

        if (mobileFsCollapseBtn) {
            mobileFsCollapseBtn.addEventListener('pointerdown', (evt) => evt.stopPropagation());
            mobileFsCollapseBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                exitFullscreen();
            });
        }

        if (volGroup) {
            volGroup.addEventListener('click', (event) => event.stopPropagation());
            if (!isMobileMode) {
                volGroup.addEventListener('pointerenter', () => setVolumeOpen(true));
                volGroup.addEventListener('pointerleave', () => setVolumeOpen(false));
            }
        }

        settingsBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            const isOpen = settingsPanel.classList.contains('is-open');
            setSettingsOpen(!isOpen);
            showControls(!isOpen);
        });

        function makeDraggable(panel, grabberArea) {
            if (!panel || !grabberArea) return;
            let isDragging = false;
            let startY = 0;
            let currentY = 0;

            grabberArea.addEventListener('pointerdown', (evt) => {
                evt.stopPropagation();
                isDragging = true;
                startY = evt.clientY;
                panel.style.transition = 'none';
                try { grabberArea.setPointerCapture(evt.pointerId); } catch (err) {}
            });
            grabberArea.addEventListener('pointermove', (evt) => {
                if (!isDragging) return;
                evt.stopPropagation();
                currentY = Math.max(0, evt.clientY - startY);
                panel.style.transform = `translate(-50%, ${currentY}px)`;
            });
            const endDrag = (evt) => {
                if (!isDragging) return;
                evt.stopPropagation();
                isDragging = false;
                panel.style.transition = 'opacity 0.16s ease, transform 0.16s ease';
                try { grabberArea.releasePointerCapture(evt.pointerId); } catch (err) {}

                if (currentY > 40) {
                    closeAllPanels();
                }
                panel.style.transform = '';
                currentY = 0;
                lastDragEndTime = compat.now();
            };
            grabberArea.addEventListener('pointerup', endDrag);
            grabberArea.addEventListener('pointercancel', endDrag);
        }

        makeDraggable(settingsPanel, settingsGrabberArea);
        makeDraggable(mobileMoreSettingsPanel, mobileMoreSettingsGrabberArea);
        makeDraggable(qualityPanel, qualityGrabberArea);
        makeDraggable(sleepPanel, sleepGrabberArea);
        makeDraggable(audioEffectsPanel, audioEffectsGrabberArea);
        makeDraggable(speedPanel, speedGrabberArea);
        makeDraggable(subtitlesPanel, subtitlesGrabberArea);
        makeDraggable(substylePanel, substyleGrabberArea);

        settingsPanel.addEventListener('click', (evt) => evt.stopPropagation());
        if (mobileMoreSettingsPanel) mobileMoreSettingsPanel.addEventListener('click', (evt) => evt.stopPropagation());
        qualityPanel.addEventListener('click', (evt) => evt.stopPropagation());
        if (sleepPanel) sleepPanel.addEventListener('click', (evt) => evt.stopPropagation());
        if (audioEffectsPanel) audioEffectsPanel.addEventListener('click', (evt) => evt.stopPropagation());
        speedPanel.addEventListener('click', (evt) => evt.stopPropagation());
        subtitlesPanel.addEventListener('click', (evt) => evt.stopPropagation());
        substylePanel.addEventListener('click', (evt) => evt.stopPropagation());
        if (embedPanel) embedPanel.addEventListener('click', (evt) => evt.stopPropagation());
        statsOverlay.addEventListener('click', (evt) => evt.stopPropagation());
        if (bottomArea) bottomArea.addEventListener('click', (evt) => evt.stopPropagation());
        endOverlay.addEventListener('click', (evt) => evt.stopPropagation());
        if (!isMobileMode) {
            controls.querySelectorAll('.top-video-info a').forEach(a => {
                a.addEventListener('click', (evt) => evt.stopPropagation());
            });
        }

        if (restartBtn) {
            restartBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                restartFromEnd();
            });
        }

        playPauseBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            closeAllPanels();
            togglePlay();
            showControls();
        });
        playPauseBtn.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                closeAllPanels();
                togglePlay();
            }
        });

        if (mobilePrevBtn) {
            mobilePrevBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                if (getCurrentTime() < 3) return;
                setCurrentTime(0);
                showControls();
            });
        }

        if (mobileNextBtn) {
            mobileNextBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                if (!hasRecommendations) return;
                const nextRec = invMeta.recommendations[0];
                if (nextRec && nextRec.videoId) {
                    navigateToVideo(nextRec.videoId, true);
                }
            });
        }

        if (volSliderBg) {
            volSliderBg.addEventListener('pointerdown', (evt) => {
                evt.stopPropagation();
                setVolumeOpen(true);
                isVolScrubbing = true;
                volSliderBg.setPointerCapture(evt.pointerId);
                handleVolumeEvent(evt);
            });
            volSliderBg.addEventListener('pointermove', (evt) => {
                if (!isVolScrubbing) return;
                evt.preventDefault();
                handleVolumeEvent(evt);
            });
            volSliderBg.addEventListener('pointerup', (evt) => {
                if (!isVolScrubbing) return;
                isVolScrubbing = false;
                try { volSliderBg.releasePointerCapture(evt.pointerId); } catch (err) {}
            });
        }

        if (muteBtn) {
            muteBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                closeAllPanels();
                if (!isMobileMode) setVolumeOpen(true);
                if (getPrimaryMedia().muted || lastVolume === 0) {
                    setMediaVolume(lastVolume > 0 ? lastVolume : 1);
                } else {
                    setMediaVolume(0);
                }
                showControls();
            });
        }

        timeDisplay.addEventListener('click', (event) => {
            event.stopPropagation();
            showRemainingTime = !showRemainingTime;
            updateTime(true);
            showControls();
        });

        progressContainer.addEventListener('click', (event) => {
            event.stopPropagation();
        });
        progressContainer.addEventListener('pointerdown', (event) => {
            if (isScreenLocked) return;
            event.preventDefault();
            event.stopPropagation();
            closeAllPanels();
            isScrubbing = true;
            clearTimeout(hideTimeout);
            freezeBothStreams();
            progressContainer.classList.add('is-scrubbing');
            try { progressContainer.setPointerCapture(event.pointerId); } catch (err) {}
            updateScrubPreview(event, false);
        });
        progressContainer.addEventListener('pointermove', (event) => {
            if (!isScrubbing) return;
            event.preventDefault();
            event.stopPropagation();
            updateScrubPreview(event, false);
        });
        const endScrub = (event) => {
            if (!isScrubbing) return;
            event.preventDefault();
            event.stopPropagation();
            isScrubbing = false;
            progressContainer.classList.remove('is-scrubbing');
            try { progressContainer.releasePointerCapture(event.pointerId); } catch (err) {}
            updateScrubPreview(event, true);
            lastDragEndTime = compat.now();
            showControls();
        };
        progressContainer.addEventListener('pointerup', endScrub);
        progressContainer.addEventListener('pointercancel', endScrub);

        progressContainer.addEventListener('keydown', (event) => {
            const duration = getDuration();
            if (!duration) return;
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                event.stopPropagation();
                setCurrentTime(Math.max(0, getCurrentTime() - 5));
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                event.stopPropagation();
                setCurrentTime(Math.min(duration, getCurrentTime() + 5));
            }
        });

        if (ccBtn) {
            ccBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                toggleSubtitles();
                showControls();
            });
        }

        fsBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            toggleFullscreen();
            showControls();
        });

        function toggleMute() {
            closeAllPanels();
            const pm = getPrimaryMedia();
            if (pm.muted || lastVolume === 0) {
                setMediaVolume(rememberedVolume > 0 ? rememberedVolume : 1);
            } else {
                rememberedVolume = lastVolume;
                setMediaVolume(0);
            }
            showControls();
        }

        function seekBy(offset) {
            const dur = getDuration();
            if (!dur) return;
            setCurrentTime(Math.max(0, Math.min(dur, getCurrentTime() + offset)));
            showControls();
        }

        function seekToPercent(pct) {
            const dur = getDuration();
            if (!dur) return;
            setCurrentTime((pct / 100) * dur);
            showControls();
        }

        function adjustVolume(delta) {
            const currentVol = getPrimaryMedia().muted ? 0 : lastVolume;
            const nextVol = Math.max(0, Math.min(1, currentVol + delta));
            if (nextVol > 0) rememberedVolume = nextVol;
            setMediaVolume(nextVol);
            showToast(`Volume: ${Math.round(nextVol * 100)}%`, 1500);
            showControls();
        }

        function adjustSpeed(delta) {
            const nextSpeed = Math.max(0.25, Math.min(2, Math.round((currentPlaybackRate + delta) * 100) / 100));
            updateSpeedState(nextSpeed);
            showToast(`Speed: ${nextSpeed}x`, 1500);
            showControls();
        }

        function triggerSeekFeedback(side, seconds) {
            const el = side === 'left' ? seekFeedbackLeft : seekFeedbackRight;
            if (!el) return;
            const label = el.querySelector('.mobile-seek-label');
            if (label) label.innerText = `${seconds} seconds`;
            el.classList.add('is-active');
            if (side === 'left') {
                clearTimeout(seekFeedbackTimerLeft);
                seekFeedbackTimerLeft = setTimeout(() => el.classList.remove('is-active'), 650);
            } else {
                clearTimeout(seekFeedbackTimerRight);
                seekFeedbackTimerRight = setTimeout(() => el.classList.remove('is-active'), 650);
            }
        }

        const keyHandlers = {
            'k': () => { togglePlay(); return true; },
            ' ': () => {
                if (document.activeElement) document.activeElement.blur();
                togglePlay();
                return true;
            },
            'f': () => { toggleFullscreen(); return true; },
            'm': () => { toggleMute(); return true; },
            'c': () => { toggleSubtitles(); return true; },
            'escape': () => {
                if (isScreenLocked) {
                    setScreenLocked(false, false);
                    return true;
                }
                if (isAnyPanelOpen()) {
                    closeAllPanels();
                    return true;
                }
                if (isPseudoFullscreen) {
                    exitFullscreen();
                    return true;
                }
                return false;
            },
            'arrowright': () => { seekBy(SEEK_STEP); return true; },
            'arrowleft': () => { seekBy(-SEEK_STEP); return true; },
            'l': () => { seekBy(SEEK_STEP); return true; },
            'j': () => { seekBy(-SEEK_STEP); return true; },
            'L': () => { seekBy(SEEK_STEP_BIG); return true; },
            'J': () => { seekBy(-SEEK_STEP_BIG); return true; },
            'arrowup': () => { adjustVolume(VOLUME_STEP); return true; },
            'arrowdown': () => { adjustVolume(-VOLUME_STEP); return true; },
            '<': () => { adjustSpeed(-SPEED_STEP); return true; },
            '>': () => { adjustSpeed(SPEED_STEP); return true; },
            '0': () => { seekToPercent(0); return true; },
            '1': () => { seekToPercent(10); return true; },
            '2': () => { seekToPercent(20); return true; },
            '3': () => { seekToPercent(30); return true; },
            '4': () => { seekToPercent(40); return true; },
            '5': () => { seekToPercent(50); return true; },
            '6': () => { seekToPercent(60); return true; },
            '7': () => { seekToPercent(70); return true; },
            '8': () => { seekToPercent(80); return true; },
            '9': () => { seekToPercent(90); return true; },
            'home': () => { seekToPercent(0); return true; },
            'end': () => { seekToPercent(100); return true; }
        };

        document.addEventListener('keydown', (evt) => {
            if (evt.target && (evt.target.tagName === 'INPUT' || evt.target.tagName === 'TEXTAREA' || evt.target.tagName === 'SELECT' || evt.target.isContentEditable)) return;
            if (evt.ctrlKey || evt.altKey || evt.metaKey) return;

            const rawKey = evt.key;
            const lowerKey = rawKey.toLowerCase();

            if (isScreenLocked && lowerKey !== 'escape') return;

            if (evt.shiftKey && (lowerKey === 'arrowright' || lowerKey === 'arrowleft')) {
                evt.preventDefault();
                seekBy(lowerKey === 'arrowright' ? SEEK_STEP_BIG : -SEEK_STEP_BIG);
                return;
            }

            const handler = keyHandlers[rawKey] || keyHandlers[lowerKey];
            if (handler) {
                const handled = handler();
                if (handled) evt.preventDefault();
            }
        });

        if (mobileMoreSettingsRow && mobileMoreSettingsPanel) {
            mobileMoreSettingsRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setSettingsOpen(false);
                mobileMoreSettingsPanel.style.transform = '';
                mobileMoreSettingsPanel.classList.add('is-open');
                mobileMoreSettingsPanel.setAttribute('aria-hidden', 'false');
                syncMobileSheetBackdrop();
            });
        }

        if (mobileMoreSettingsBackBtn && mobileMoreSettingsPanel) {
            mobileMoreSettingsBackBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                mobileMoreSettingsPanel.classList.remove('is-open');
                mobileMoreSettingsPanel.setAttribute('aria-hidden', 'true');
                mobileMoreSettingsPanel.style.transform = '';
                setSettingsOpen(true);
            });
        }

        qualityRow.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            qualityPanel.style.transform = '';
            qualityPanel.classList.add('is-open');
            qualityPanel.setAttribute('aria-hidden', 'false');
            syncMobileSheetBackdrop();
        });

        qualityListItems.forEach(item => {
            item.addEventListener('click', () => {
                const idx = parseInt(item.getAttribute('data-quality-idx'), 10);
                const chosen = qualities[idx];
                if (chosen) {
                    requestQualityChange(chosen);
                }
                closeAllPanels();
            });
        });

        if (sleepRow && sleepPanel) {
            sleepRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setSettingsOpen(false);
                if (mobileMoreSettingsPanel) {
                    mobileMoreSettingsPanel.classList.remove('is-open');
                    mobileMoreSettingsPanel.setAttribute('aria-hidden', 'true');
                }
                sleepPanel.style.transform = '';
                sleepPanel.classList.add('is-open');
                sleepPanel.setAttribute('aria-hidden', 'false');
                syncMobileSheetBackdrop();
            });
        }

        sleepListItems.forEach(item => {
            item.addEventListener('click', () => {
                const val = item.getAttribute('data-sleep-val');
                setSleepTimer(val, false);
                closeAllPanels();
            });
        });

        if (audioEffectsRow && audioEffectsPanel) {
            audioEffectsRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setSettingsOpen(false);
                if (mobileMoreSettingsPanel) {
                    mobileMoreSettingsPanel.classList.remove('is-open');
                    mobileMoreSettingsPanel.setAttribute('aria-hidden', 'true');
                }
                audioEffectsPanel.style.transform = '';
                audioEffectsPanel.classList.add('is-open');
                audioEffectsPanel.setAttribute('aria-hidden', 'false');
                syncMobileSheetBackdrop();
            });

            audioEffectItems.forEach(item => {
                item.addEventListener('click', (event) => {
                    event.stopPropagation();
                    const mode = item.getAttribute('data-audio-fx');
                    hasUnlockedAudioOnGesture = true;
                    state.hasUserGesture = true;
                    setAudioEffectMode(mode, true, false);
                    closeAllPanels();
                });
            });
        }

        if (lockRow) {
            lockRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setScreenLocked(true, false);
            });
        }

        if (subtitlesRow) {
            subtitlesRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setSettingsOpen(false);
                subtitlesPanel.style.transform = '';
                subtitlesPanel.classList.add('is-open');
                subtitlesPanel.setAttribute('aria-hidden', 'false');
                syncMobileSheetBackdrop();
            });
        }

        subtitleListItems.forEach(item => {
            item.addEventListener('click', () => {
                const idx = parseInt(item.getAttribute('data-sub-idx'), 10);
                setSubtitleTrack(idx);
                closeAllPanels();
            });
        });

        if (subtitlesCustomizeBtn) {
            subtitlesCustomizeBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                subtitlesPanel.classList.remove('is-open');
                subtitlesPanel.setAttribute('aria-hidden', 'true');
                substylePanel.style.transform = '';
                substylePanel.classList.add('is-open');
                substylePanel.setAttribute('aria-hidden', 'false');
                syncMobileSheetBackdrop();
                renderActiveSubtitles();
            });
        }

        function onSubStyleChange() {
            subStyleState = {
                font: substyleFontSel ? substyleFontSel.value : 'sans',
                size: substyleSizeSel ? substyleSizeSel.value : '100',
                color: substyleColorSel ? substyleColorSel.value : '#ffffff',
                bgOpacity: substyleBgSel ? substyleBgSel.value : '0.75',
                edge: substyleEdgeSel ? substyleEdgeSel.value : 'none'
            };
            writeSubStylePref(subStyleState);
            applySubStyleToOverlay();
            renderActiveSubtitles();
        }

        [substyleFontSel, substyleSizeSel, substyleColorSel, substyleBgSel, substyleEdgeSel].forEach(sel => {
            if (sel) sel.addEventListener('change', onSubStyleChange);
        });

        if (substyleResetBtn) {
            substyleResetBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                subStyleState = Object.assign({}, defaultSubStyle);
                writeSubStylePref(subStyleState);
                syncSubStyleSelects();
                renderActiveSubtitles();
                if (!isMobileMode) showToast('Subtitle style reset', 1500);
            });
        }

        if (substyleDoneBtn) {
            substyleDoneBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                closeAllPanels();
                showControls();
            });
        }

        speedRow.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            speedPanel.style.transform = '';
            speedPanel.classList.add('is-open');
            speedPanel.setAttribute('aria-hidden', 'false');
            syncMobileSheetBackdrop();
        });

        speedSlider.addEventListener('input', (evt) => {
            const val = updateSpeedUI(parseFloat(evt.target.value));
            applySpeedDebounced(val);
            showControls(true);
        });
        speedSlider.addEventListener('change', (evt) => {
            updateSpeedState(parseFloat(evt.target.value));
            showControls(true);
        });
        speedMinus.addEventListener('click', () => {
            updateSpeedState(parseFloat(speedSlider.value) - 0.05);
            showControls(true);
        });
        speedPlus.addEventListener('click', () => {
            updateSpeedState(parseFloat(speedSlider.value) + 0.05);
            showControls(true);
        });
        speedPresets.forEach(btn => {
            btn.addEventListener('click', () => {
                updateSpeedState(parseFloat(btn.getAttribute('data-speed')));
                showControls(true);
            });
        });

        loopRow.addEventListener('click', (event) => {
            event.stopPropagation();
            isLooping = !isLooping;
            loopValue.innerText = isLooping ? 'On' : 'Off';
            showControls(true);
        });

        if (ambientRow) {
            ambientRow.addEventListener('click', (event) => {
                event.stopPropagation();
                ambientController.toggle();
                showControls(true);
            });
        }

        if (embedPanel && embedRow) {
            embedWidth.addEventListener('input', updateEmbedCode);
            embedHeight.addEventListener('input', updateEmbedCode);
            embedBR.addEventListener('input', updateEmbedCode);
            if (embedForceQuality) {
                embedForceQuality.addEventListener('change', updateEmbedCode);
            }
            if (embedCopyBtn) {
                embedCopyBtn.addEventListener('click', () => {
                    copyText(embedText.value, () => {
                        embedCopyBtn.innerText = 'Copied';
                        setTimeout(() => { embedCopyBtn.innerText = 'Copy'; }, 2000);
                    });
                });
            }

            embedRow.addEventListener('click', (event) => {
                event.stopPropagation();
                setSettingsOpen(false);
                embedPanel.style.transform = '';
                embedPanel.classList.add('is-open');
                embedPanel.setAttribute('aria-hidden', 'false');
                updateEmbedCode();
            });
            embedClose.addEventListener('click', (event) => {
                event.stopPropagation();
                embedPanel.classList.remove('is-open');
                embedPanel.setAttribute('aria-hidden', 'true');
            });
        }

        statsRow.addEventListener('click', (event) => {
            event.stopPropagation();
            closeAllPanels();
            statsOverlay.classList.toggle('is-visible');
            if (statsOverlay.classList.contains('is-visible')) {
                ensureFpsCounter();
                sampleStatsMetrics();
                updateStats();
                clearInterval(statsUpdateInterval);
                statsUpdateInterval = setInterval(updateStats, 500);
            } else {
                clearInterval(statsUpdateInterval);
            }
        });
        statsClose.addEventListener('click', (event) => {
            event.stopPropagation();
            statsOverlay.classList.remove('is-visible');
            clearInterval(statsUpdateInterval);
        });

        if (linkBtn) {
            linkBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                const url = window.location.origin + '/watch?v=' + encodedVideoId;
                copyText(url, () => {
                    const originalSvg = linkBtn.innerHTML;
                    linkBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" style="width: 20px; height: 20px;"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/></svg>';
                    setTimeout(() => {
                        if (linkBtn) linkBtn.innerHTML = originalSvg;
                    }, 1500);
                });
            });
        }

        if (moreVideosBtn) {
            moreVideosBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                if (moreVideosDrawer && hasRecommendations) {
                    setMoreVideosOpen(!isMoreVideosOpen);
                    showControls();
                } else {
                    window.open('/home', '_blank');
                }
            });
        }

        if (moreVideosCloseBtn) {
            moreVideosCloseBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                setMoreVideosOpen(false);
                showControls();
            });
        }

        if (isMobileMode) {
            if (topVideoInfo && !isStandaloneMobile) {
                topVideoInfo.addEventListener('click', (evt) => {
                    if (evt.target && evt.target.closest('.mobile-fs-collapse-btn')) return;
                    evt.stopPropagation();
                    if (!isInFullscreen()) return;
                    setMobileDescOpen(true);
                });
                topVideoInfo.addEventListener('keydown', (evt) => {
                    if (evt.key === 'Enter' || evt.key === ' ') {
                        evt.preventDefault();
                        evt.stopPropagation();
                        if (!isInFullscreen()) return;
                        setMobileDescOpen(true);
                    }
                });
            }

            if (mobileDescOverlay) {
                mobileDescOverlay.addEventListener('click', (evt) => evt.stopPropagation());
                if (mobileDescBackdrop) {
                    mobileDescBackdrop.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        setMobileDescOpen(false);
                        showControls();
                    });
                }
                if (mobileDescClose) {
                    mobileDescClose.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        setMobileDescOpen(false);
                        showControls();
                    });
                }
                if (mobileDescMoreBtn && mobileDescBody) {
                    mobileDescMoreBtn.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        mobileDescBody.classList.toggle('is-clamped');
                        updateMobileDescClampButton();
                    });
                }
                if (mobileDescCard && mobileDescBody) {
                    mobileDescCard.addEventListener('click', (evt) => {
                        if (evt.target && evt.target.closest('a, button')) return;
                        if (mobileDescBody.classList.contains('is-clamped') && mobileDescMoreBtn && mobileDescMoreBtn.classList.contains('is-visible')) {
                            mobileDescBody.classList.remove('is-clamped');
                            updateMobileDescClampButton();
                        }
                    });
                }
                if (mobileDescBody) {
                    mobileDescBody.addEventListener('click', (evt) => {
                        const tsLink = evt.target.closest('.desc-timestamp-link');
                        if (tsLink) {
                            evt.preventDefault();
                            evt.stopPropagation();
                            const secs = parseInt(tsLink.getAttribute('data-seek-time'), 10);
                            if (Number.isFinite(secs)) {
                                setCurrentTime(secs);
                                showToast(`Jumped to ${formatTime(secs)}`, 1600);
                                if (!state.wantPlaying) playMedia(true);
                            }
                        }
                    });
                }

                const descDragTarget = mobileDescGrabber || mobileDescHeader;
                if (mobileDescPanel && descDragTarget) {
                    const bindDescDrag = (el) => {
                        let dragging = false;
                        let startX = 0;
                        let startY = 0;
                        let delta = 0;
                        let isPortraitSheet = false;

                        el.addEventListener('pointerdown', (evt) => {
                            if (evt.target.closest('.mobile-desc-close')) return;
                            evt.stopPropagation();
                            dragging = true;
                            startX = evt.clientX;
                            startY = evt.clientY;
                            delta = 0;
                            isPortraitSheet = window.innerWidth < 560 || window.innerHeight >= window.innerWidth;
                            mobileDescPanel.style.transition = 'none';
                            try { el.setPointerCapture(evt.pointerId); } catch (e) {}
                        });
                        el.addEventListener('pointermove', (evt) => {
                            if (!dragging) return;
                            evt.stopPropagation();
                            if (isPortraitSheet) {
                                delta = Math.max(0, evt.clientY - startY);
                                mobileDescPanel.style.transform = `translateY(${delta}px)`;
                            } else {
                                delta = Math.max(0, evt.clientX - startX);
                                mobileDescPanel.style.transform = `translateX(${delta}px)`;
                            }
                        });
                        const finishDescDrag = (evt) => {
                            if (!dragging) return;
                            evt.stopPropagation();
                            dragging = false;
                            mobileDescPanel.style.transition = '';
                            try { el.releasePointerCapture(evt.pointerId); } catch (e) {}
                            if (delta > 65) {
                                setMobileDescOpen(false);
                                showControls();
                            } else {
                                mobileDescPanel.style.transform = '';
                            }
                            lastDragEndTime = compat.now();
                        };
                        el.addEventListener('pointerup', finishDescDrag);
                        el.addEventListener('pointercancel', finishDescDrag);
                    };
                    if (mobileDescGrabber) bindDescDrag(mobileDescGrabber);
                    if (mobileDescHeader) bindDescDrag(mobileDescHeader);
                }
            }

            if (mobileMoreSheet) {
                const bindMobileMoreCards = () => {
                    mobileMoreSheet.querySelectorAll('.mobile-rec-card').forEach(card => {
                        card.addEventListener('click', (evt) => {
                            evt.stopPropagation();
                            navigateToVideo(card.getAttribute('data-video-id'));
                        });
                    });
                };

                bindMobileMoreCards();

                mobileMoreSheet.addEventListener('click', (evt) => evt.stopPropagation());

                if (mobileMoreCloseBtn) {
                    mobileMoreCloseBtn.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        setMoreVideosOpen(false);
                        showControls();
                    });
                }

                if (mobileMoreChips && mobileMoreChips.length > 0 && moreVideosDrawer) {
                    mobileMoreChips.forEach(chip => {
                        chip.addEventListener('click', (evt) => {
                            evt.stopPropagation();
                            const mode = chip.getAttribute('data-chip');
                            mobileMoreChips.forEach(c => {
                                const active = c === chip;
                                c.classList.toggle('is-active', active);
                                c.setAttribute('aria-selected', active ? 'true' : 'false');
                            });
                            let filtered = invMeta.recommendations;
                            if (mode === 'author' && invMeta.author) {
                                filtered = invMeta.recommendations.filter(r => r.author && r.author.toLowerCase() === invMeta.author.toLowerCase());
                            } else if (mode === 'related' && invMeta.author) {
                                const others = invMeta.recommendations.filter(r => !r.author || r.author.toLowerCase() !== invMeta.author.toLowerCase());
                                filtered = others.length > 0 ? others : invMeta.recommendations;
                            }
                            moreVideosDrawer.innerHTML = renderMobileRecCardsHtml(filtered);
                            moreVideosDrawer.scrollLeft = 0;
                            bindMobileMoreCards();
                        });
                    });
                }

                if (mobileMoreBackdrop) {
                    mobileMoreBackdrop.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        setMoreVideosOpen(false);
                        showControls();
                    });
                }

                if (mobileMorePill) {
                    mobileMorePill.addEventListener('pointerdown', (evt) => {
                        evt.stopPropagation();
                    });
                    mobileMorePill.addEventListener('click', (evt) => {
                        evt.preventDefault();
                        evt.stopPropagation();
                        if (!isInFullscreen()) return;
                        setMoreVideosOpen(true);
                    });
                }

                let sTracking = false;
                let sDragging = false;
                let sPointerId = null;
                let sStartX = 0;
                let sStartY = 0;
                let sDeltaY = 0;

                mobileMoreSheet.addEventListener('pointerdown', (evt) => {
                    if (!isMoreVideosOpen) return;
                    if (evt.target && evt.target.closest('.mobile-more-close, .mobile-more-chip')) return;
                    sTracking = true;
                    sDragging = false;
                    sPointerId = evt.pointerId;
                    sStartX = evt.clientX;
                    sStartY = evt.clientY;
                    sDeltaY = 0;
                });

                mobileMoreSheet.addEventListener('pointermove', (evt) => {
                    if (!sTracking || evt.pointerId !== sPointerId) return;
                    const dx = evt.clientX - sStartX;
                    const dy = evt.clientY - sStartY;
                    if (!sDragging) {
                        if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
                            sTracking = false;
                            return;
                        }
                        if (dy > 12 && dy > Math.abs(dx) * 1.25) {
                            sDragging = true;
                            mobileMoreSheet.classList.add('is-dragging');
                            try { mobileMoreSheet.setPointerCapture(evt.pointerId); } catch (e) {}
                        }
                    }
                    if (sDragging) {
                        evt.stopPropagation();
                        sDeltaY = Math.max(0, dy);
                        mobileMoreSheet.style.transform = `translateY(${sDeltaY}px)`;
                    }
                });

                const endSheetDrag = (evt) => {
                    if (!sTracking && !sDragging) return;
                    if (sPointerId !== null && evt.pointerId !== sPointerId) return;
                    const wasDragging = sDragging;
                    sTracking = false;
                    sDragging = false;
                    sPointerId = null;
                    if (!wasDragging) return;
                    evt.stopPropagation();
                    mobileMoreSheet.classList.remove('is-dragging');
                    try { mobileMoreSheet.releasePointerCapture(evt.pointerId); } catch (e) {}

                    if (sDeltaY > 45) {
                        setMoreVideosOpen(false);
                        showControls();
                    } else {
                        mobileMoreSheet.style.transform = '';
                    }
                    lastDragEndTime = compat.now();
                };

                mobileMoreSheet.addEventListener('pointerup', endSheetDrag);
                mobileMoreSheet.addEventListener('pointercancel', endSheetDrag);
            }

            let gActive = false;
            let gPointerId = null;
            let gStartX = 0;
            let gStartY = 0;
            let gStartPanX = 0;
            let gStartPanY = 0;
            let gLastDy = 0;
            let gMoved = false;
            let gType = null;
            let gHoldTimer = null;
            let gSheetHeight = 280;
            let gBottomPullOnly = false;
            let gFromBottomCenter = false;

            let lastTapTime = 0;
            let lastTapZone = '';
            let doubleTapAccum = 0;
            let singleTapTimer = null;
            let doubleTapResetTimer = null;

            function startHold2x() {
                if (isScreenLocked || isPinchZooming || isHolding2x || !state.wantPlaying || state.buffering || isAnyPanelOpen()) return;
                if (isDualPlaying ? nativeGetAPaused() : nativeGetVPaused()) return;
                isHolding2x = true;
                setPlaybackRate(2, false);
                if (mobileSpeedPill) mobileSpeedPill.classList.add('is-visible');
                if (gPointerId !== null) {
                    try { wrapper.setPointerCapture(gPointerId); } catch (_) {}
                }
            }

            function stopHold2x() {
                clearTimeout(gHoldTimer);
                if (!isHolding2x) return;
                isHolding2x = false;
                setPlaybackRate(currentPlaybackRate, false);
                if (mobileSpeedPill) mobileSpeedPill.classList.remove('is-visible');
                if (gPointerId !== null) {
                    try { wrapper.releasePointerCapture(gPointerId); } catch (_) {}
                }
            }

            window.addEventListener('blur', () => {
                gActive = false;
                stopHold2x();
            });
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    gActive = false;
                    stopHold2x();
                }
            });

            function getTouchDistance(touches) {
                if (!touches || touches.length < 2) return 0;
                const dx = touches[1].clientX - touches[0].clientX;
                const dy = touches[1].clientY - touches[0].clientY;
                return Math.hypot(dx, dy);
            }

            function getTouchMidpointOffset(touches, rect) {
                const midX = (touches[0].clientX + touches[1].clientX) / 2;
                const midY = (touches[0].clientY + touches[1].clientY) / 2;
                return {
                    dx: midX - rect.left - rect.width / 2,
                    dy: midY - rect.top - rect.height / 2
                };
            }

            function initPinchState(touches) {
                const dist = getTouchDistance(touches);
                if (dist <= 8) return false;
                const rect = wrapper.getBoundingClientRect();
                const mid = getTouchMidpointOffset(touches, rect);
                const fitScale = getZoomToFitScale();
                const baseScale = isZoomedToFit ? fitScale : Math.max(1, videoZoomScale);
                pinchStartMode = isZoomedToFit ? 'fit' : (videoZoomScale > 1.02 ? 'custom' : 'original');
                isPinchZooming = true;
                pinchStartDist = dist;
                pinchStartScale = baseScale;
                pinchLastScale = baseScale;
                pinchLastMidX = mid.dx;
                pinchLastMidY = mid.dy;
                pinchHadZoomChange = false;
                return true;
            }

            wrapper.addEventListener('touchstart', (evt) => {
                if (isScreenLocked) return;
                if (!evt.touches || evt.touches.length < 2) return;
                if (endOverlay.classList.contains('is-visible') || isAnyPanelOpen()) return;
                if (evt.target && evt.target.closest('.progress-container, .mobile-stats-pill')) return;
                gActive = false;
                clearTimeout(gHoldTimer);
                clearTimeout(singleTapTimer);
                stopHold2x();
                initPinchState(evt.touches);
            }, { passive: true });

            wrapper.addEventListener('touchmove', (evt) => {
                if (isScreenLocked) return;
                if (gActive && gType === 'pan' && evt.touches && evt.touches.length === 1) {
                    if (evt.cancelable) evt.preventDefault();
                    return;
                }
                if (!evt.touches || evt.touches.length < 2) return;
                if (!isPinchZooming) {
                    if (endOverlay.classList.contains('is-visible') || isAnyPanelOpen()) return;
                    if (!initPinchState(evt.touches)) return;
                }
                if (evt.cancelable) evt.preventDefault();
                const dist = getTouchDistance(evt.touches);
                if (pinchStartDist > 0 && dist > 0) {
                    const rect = wrapper.getBoundingClientRect();
                    const mid = getTouchMidpointOffset(evt.touches, rect);
                    const rawScale = pinchStartScale * (dist / pinchStartDist);
                    const nextScale = Math.max(1, Math.min(5, rawScale));
                    const fitScale = getZoomToFitScale();
                    const hasFitGap = fitScale > 1.03;

                    if (Math.abs(nextScale - pinchStartScale) > 0.025 || isVideoZoomed() || pinchHadZoomChange) {
                        pinchHadZoomChange = true;
                        if (hasFitGap && Math.abs(nextScale - fitScale) <= 0.045) {
                            videoZoomScale = fitScale;
                            isZoomedToFit = true;
                            videoPanX = 0;
                            videoPanY = 0;
                            ambientController.syncBounds(false);
                            showZoomCenterFeedback('text', 'Zoomed to fit', 0);
                            updateZoomIndicatorUI();
                        } else if (nextScale <= 1.02) {
                            videoZoomScale = 1;
                            isZoomedToFit = false;
                            videoPanX = 0;
                            videoPanY = 0;
                            ambientController.syncBounds(false);
                            showZoomCenterFeedback('text', 'Original', 0);
                            updateZoomIndicatorUI();
                        } else {
                            isZoomedToFit = false;
                            videoZoomScale = nextScale;
                            videoPanX = mid.dx - ((pinchLastMidX - videoPanX) / pinchLastScale) * nextScale;
                            videoPanY = mid.dy - ((pinchLastMidY - videoPanY) / pinchLastScale) * nextScale;
                            clampVideoPan();
                            ambientController.syncBounds(false);
                            showZoomCenterFeedback('circle', `${nextScale.toFixed(1)}x`, 0);
                            updateZoomIndicatorUI();
                        }
                        pinchLastScale = videoZoomScale;
                        pinchLastMidX = mid.dx;
                        pinchLastMidY = mid.dy;
                    } else {
                        pinchLastMidX = mid.dx;
                        pinchLastMidY = mid.dy;
                    }
                }
            }, { passive: false });

            const finishPinchZoom = (evt) => {
                if (!isPinchZooming) return;
                if (evt.touches && evt.touches.length >= 2) return;
                isPinchZooming = false;
                if (!pinchHadZoomChange) {
                    ambientController.syncBounds(false);
                    return;
                }
                const fitScale = getZoomToFitScale();
                const hasFitGap = fitScale > 1.03;

                if (hasFitGap) {
                    if (pinchStartMode === 'original' && videoZoomScale >= 1.04 && videoZoomScale <= fitScale + 0.14) {
                        videoZoomScale = fitScale;
                        isZoomedToFit = true;
                        videoPanX = 0;
                        videoPanY = 0;
                        showZoomCenterFeedback('text', 'Zoomed to fit', 1300);
                    } else if (pinchStartMode === 'fit' && videoZoomScale < fitScale - 0.03) {
                        videoZoomScale = 1;
                        isZoomedToFit = false;
                        videoPanX = 0;
                        videoPanY = 0;
                        showZoomCenterFeedback('text', 'Original', 1300);
                    } else if (videoZoomScale <= 1.04) {
                        videoZoomScale = 1;
                        isZoomedToFit = false;
                        videoPanX = 0;
                        videoPanY = 0;
                        showZoomCenterFeedback('text', 'Original', 1300);
                    } else if (Math.abs(videoZoomScale - fitScale) <= 0.08) {
                        videoZoomScale = fitScale;
                        isZoomedToFit = true;
                        videoPanX = 0;
                        videoPanY = 0;
                        showZoomCenterFeedback('text', 'Zoomed to fit', 1300);
                    } else {
                        isZoomedToFit = false;
                        clampVideoPan();
                        showZoomCenterFeedback('circle', `${videoZoomScale.toFixed(1)}x`, 1000);
                    }
                } else {
                    if (videoZoomScale <= 1.04) {
                        videoZoomScale = 1;
                        isZoomedToFit = false;
                        videoPanX = 0;
                        videoPanY = 0;
                        showZoomCenterFeedback('text', 'Original', 1300);
                    } else {
                        isZoomedToFit = false;
                        clampVideoPan();
                        showZoomCenterFeedback('circle', `${videoZoomScale.toFixed(1)}x`, 1000);
                    }
                }

                updateZoomIndicatorUI();
                ambientController.syncBounds(true);
                lastDragEndTime = compat.now();
            };

            wrapper.addEventListener('touchend', finishPinchZoom, { passive: true });
            wrapper.addEventListener('touchcancel', finishPinchZoom, { passive: true });

            wrapper.addEventListener('pointerdown', (evt) => {
                if (isScreenLocked || isPinchZooming) return;
                if (!evt.isPrimary && evt.pointerType === 'touch') return;
                if (evt.button !== 0 && evt.pointerType === 'mouse') return;
                if (endOverlay.classList.contains('is-visible')) return;
                if (evt.target && evt.target.closest('.progress-container, .mobile-stats-pill')) return;

                const canPullMore = isInFullscreen() && hasRecommendations && Boolean(mobileMoreSheet);
                const isBottomPullTarget = canPullMore && Boolean(
                    evt.target.closest('.bottom-area') &&
                    !evt.target.closest('.progress-container, .mobile-stats-pill, button, a, .time-display-pill')
                );

                const isInteractiveTarget = Boolean(
                    evt.target &&
                    evt.target.closest &&
                    evt.target.closest('button, a, input, select, textarea, .play-pause-btn, .progress-container, .mobile-stats-pill, .top-video-info, .settings-panel, .mobile-more-settings-panel, .mobile-sheet-backdrop, .quality-panel, .sleep-panel, .audio-effects-panel, .subtitles-panel, .substyle-panel, .speed-panel, .mobile-more-sheet, .mobile-desc-overlay, .stats-overlay, .sleep-ended-banner, .mobile-lock-overlay, .time-display-pill')
                );
                if (isInteractiveTarget && !isBottomPullTarget) return;

                const rect = wrapper.getBoundingClientRect();
                const relX = rect.width ? (evt.clientX - rect.left) / rect.width : 0.5;
                const relY = rect.height ? (evt.clientY - rect.top) / rect.height : 0.5;

                gActive = true;
                gPointerId = evt.pointerId;
                gStartX = evt.clientX;
                gStartY = evt.clientY;
                gStartPanX = videoPanX;
                gStartPanY = videoPanY;
                gLastDy = 0;
                gMoved = false;
                gType = null;
                gBottomPullOnly = isBottomPullTarget;
                gFromBottomCenter = isBottomPullTarget || (relX >= 0.15 && relX <= 0.85 && relY >= 0.62);
                gSheetHeight = mobileMoreSheet ? (mobileMoreSheet.offsetHeight || wrapper.clientHeight || 280) : 280;

                clearTimeout(gHoldTimer);
                if (!gBottomPullOnly) {
                    gHoldTimer = setTimeout(() => {
                        if (gActive && !gMoved && !isPinchZooming && !isScreenLocked) {
                            startHold2x();
                        }
                    }, 380);
                }
            });

            wrapper.addEventListener('pointermove', (evt) => {
                if (isScreenLocked || isPinchZooming) {
                    gActive = false;
                    clearTimeout(gHoldTimer);
                    return;
                }
                if (!gActive || evt.pointerId !== gPointerId) return;
                const dx = evt.clientX - gStartX;
                const dy = evt.clientY - gStartY;
                gLastDy = dy;

                if (!gMoved && Math.hypot(dx, dy) > 6) {
                    if (videoZoomScale > 1.04 && !isZoomedToFit && !gBottomPullOnly && !isAnyPanelOpen()) {
                        gMoved = true;
                        gType = 'pan';
                        clearTimeout(gHoldTimer);
                    } else if (Math.hypot(dx, dy) > 14) {
                        gMoved = true;
                        clearTimeout(gHoldTimer);
                    }
                }

                if (isHolding2x || isAnyPanelOpen()) return;

                if (gType === 'pan') {
                    videoPanX = gStartPanX + dx;
                    videoPanY = gStartPanY + dy;
                    clampVideoPan();
                    applyVideoTransform(false, false);
                    return;
                }

                if (!gType) {
                    const pullThreshold = gFromBottomCenter ? 12 : 18;
                    if (Math.abs(dy) > pullThreshold && Math.abs(dy) > Math.abs(dx) * 1.15) {
                        if (isInFullscreen()) {
                            if (dy < 0 && hasRecommendations && mobileMoreSheet && gFromBottomCenter) {
                                gType = 'swipe-more';
                                clearTimeout(hideTimeout);
                                controls.classList.add('is-mobile-more-dragging');
                                mobileMoreSheet.classList.add('is-dragging');
                            } else if (!gBottomPullOnly && dy < 0 && hasRecommendations && mobileMoreSheet) {
                                gType = 'swipe-more';
                                clearTimeout(hideTimeout);
                                controls.classList.add('is-mobile-more-dragging');
                                mobileMoreSheet.classList.add('is-dragging');
                            } else if (!gBottomPullOnly && dy > 0) {
                                gType = 'swipe-exit-fs';
                            }
                        } else if (!gBottomPullOnly && dy < 0) {
                            gType = 'swipe-enter-fs';
                        }
                    }
                }

                if (gType === 'swipe-more' && mobileMoreSheet) {
                    const offset = Math.max(0, gSheetHeight + dy);
                    mobileMoreSheet.style.transform = `translateY(${offset}px)`;
                }
            });

            const handleGestureEnd = (evt) => {
                if (isScreenLocked || isPinchZooming) {
                    gActive = false;
                    clearTimeout(gHoldTimer);
                    return;
                }
                if (!gActive || evt.pointerId !== gPointerId) return;
                gActive = false;
                clearTimeout(gHoldTimer);

                if (isHolding2x) {
                    stopHold2x();
                    return;
                }

                if (gType === 'pan') {
                    lastDragEndTime = compat.now();
                    return;
                }

                if (gType === 'swipe-more' && mobileMoreSheet) {
                    mobileMoreSheet.classList.remove('is-dragging');
                    controls.classList.remove('is-mobile-more-dragging');
                    const openThreshold = gFromBottomCenter ? -35 : -55;
                    if (gLastDy < openThreshold) {
                        setMoreVideosOpen(true);
                    } else {
                        setMoreVideosOpen(false);
                        showControls();
                    }
                    lastDragEndTime = compat.now();
                    return;
                }

                if (gBottomPullOnly) return;

                if (gType === 'swipe-exit-fs' && gLastDy > 65) {
                    exitFullscreen();
                    return;
                }

                if (gType === 'swipe-enter-fs' && gLastDy < -55) {
                    enterFullscreen();
                    return;
                }

                if (gMoved || compat.now() - lastDragEndTime < 220) return;

                if (isAnyPanelOpen()) {
                    closeAllPanels();
                    showControls();
                    return;
                }

                const rect = wrapper.getBoundingClientRect();
                const relX = rect.width ? (evt.clientX - rect.left) / rect.width : 0.5;
                const zone = relX < 0.35 ? 'left' : (relX > 0.65 ? 'right' : 'center');
                const now = compat.now();

                if ((zone === 'left' || zone === 'right') && (now - lastTapTime < 300) && lastTapZone === zone) {
                    clearTimeout(singleTapTimer);
                    lastTapTime = now;
                    doubleTapAccum += 10;
                    clearTimeout(doubleTapResetTimer);
                    doubleTapResetTimer = setTimeout(() => { doubleTapAccum = 0; }, 700);

                    const dur = getDuration();
                    if (dur) {
                        const delta = zone === 'left' ? -10 : 10;
                        setCurrentTime(Math.max(0, Math.min(dur, getCurrentTime() + delta)));
                    }
                    triggerSeekFeedback(zone, doubleTapAccum);
                    return;
                }

                lastTapTime = now;
                lastTapZone = zone;
                doubleTapAccum = 0;

                const toggleHud = () => {
                    if (isControlsVisible && state.wantPlaying) {
                        hideControls();
                    } else {
                        showControls();
                    }
                };

                clearTimeout(singleTapTimer);
                if (zone === 'center') {
                    toggleHud();
                } else {
                    singleTapTimer = setTimeout(toggleHud, 220);
                }
            };

            wrapper.addEventListener('pointerup', handleGestureEnd);
            wrapper.addEventListener('pointercancel', handleGestureEnd);
            window.addEventListener('pointerup', handleGestureEnd);
            window.addEventListener('pointercancel', handleGestureEnd);
        } else {
            wrapper.addEventListener('click', (event) => {
                if (compat.now() - lastDragEndTime < 200) return;
                if (event.target !== wrapper && event.target !== video) return;
                const anyOpen = isAnyPanelOpen();
                closeAllPanels();
                if (anyOpen) return;
                togglePlay();
                showControls();
            });

            let lastMouseMove = 0;
            wrapper.addEventListener('mousemove', () => {
                const now = compat.now();
                if (now - lastMouseMove > 50) {
                    lastMouseMove = now;
                    showControls();
                }
            });
            wrapper.addEventListener('mouseleave', () => {
                if (state.wantPlaying && !isAnyPanelOpen()) {
                    hideControls();
                }
            });
        }

        const blockContextMenu = (event) => {
            if (event.target && event.target.closest && event.target.closest('input, textarea, .mobile-desc-body')) return;
            event.preventDefault();
        };
        video.addEventListener('contextmenu', blockContextMenu);
        controls.addEventListener('contextmenu', blockContextMenu);
        wrapper.addEventListener('contextmenu', blockContextMenu);

        document.addEventListener('click', (event) => {
            if (!controls.contains(event.target) && !endOverlay.contains(event.target)) {
                closeAllPanels();
            }
        });

        if (isMobileMode && currentAudioEffect !== 'off') {
            setAudioEffectMode(currentAudioEffect, !isAutoplayLaunch, true);
        }

        updateTime(true);
        setBufferSpinner(true, true);
        loadQuality(activeQualityObj, 0, null, true, true);
        showControls();
    }

    playerLink.addEventListener('click', (e) => {
        if (e) e.preventDefault();
        initVideoPlayer(false);
    });

    if (isMobileMode) {
        if (autoplayDisabled) {
            document.body.classList.add('mobile-show-poster');
        } else {
            initVideoPlayer(true);
        }
    }
})();