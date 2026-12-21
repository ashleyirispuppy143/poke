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

    const config = window.__POKE_EMBED_DATA__;
    if (!config) return;

    const videoId = String(config.v || '');
    const encodedVideoId = encodeURIComponent(videoId);
    const actualHost = String(config.actualHost || 'poketube.fun');
    const proxyBase = String(config.proxyBase || '');
    const invMeta = config.invMeta || {};
    const urlParams = new URLSearchParams(window.location.search);
    const isMobileMode = config.mode === 'mobile' || Boolean(config.isMobile) || urlParams.get('type') === 'mobile';

    if (isMobileMode && document.body && !document.body.classList.contains('mode-mobile')) {
        document.body.classList.add('mode-mobile');
    }

    function injectCustomStyles() {
        if (document.getElementById('poke-embed-injected-styles')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'poke-embed-injected-styles';
        styleEl.textContent = `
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
                transition: width 0.25s linear;
            }
            .progress-thumb {
                z-index: 2;
                transition: left 0.25s linear, transform 0.15s ease;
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
                min-height: 36px !important;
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
                margin-top: 10px !important;
                padding: 0 !important;
                gap: 12px !important;
                pointer-events: none !important;
                transition: opacity 0.2s ease, transform 0.2s ease !important;
            }
            .mobile-stats-pill {
                display: inline-flex !important;
                align-items: center !important;
                gap: 14px !important;
                background: rgba(14, 14, 14, 0.72) !important;
                border-radius: 999px !important;
                padding: 9px 18px !important;
                min-height: 40px !important;
                box-sizing: border-box !important;
                color: #ffffff !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                line-height: 1 !important;
                pointer-events: auto !important;
                white-space: nowrap !important;
                flex: 0 1 auto !important;
                min-width: 0 !important;
                overflow-x: auto !important;
                scrollbar-width: none !important;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.32) !important;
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
                background: rgba(255, 255, 255, 0.22) !important;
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
            .mobile-end-overlay .mobile-end-grid {
                display: grid !important;
                grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                gap: 16px !important;
                width: min(92vw, 880px) !important;
                max-width: 100% !important;
                padding: 0 12px !important;
                box-sizing: border-box !important;
                align-items: start !important;
            }
            .mobile-end-overlay .mobile-end-card {
                display: flex !important;
                flex-direction: column !important;
                text-decoration: none !important;
                color: #ffffff !important;
                background: transparent !important;
                border: none !important;
                padding: 0 !important;
                margin: 0 !important;
                min-width: 0 !important;
                text-align: left !important;
                box-shadow: none !important;
            }
            .mobile-end-overlay .mobile-end-thumb-wrap {
                position: relative !important;
                width: 100% !important;
                aspect-ratio: 16 / 9 !important;
                border-radius: 12px !important;
                overflow: hidden !important;
                background: #141414 !important;
                margin-bottom: 10px !important;
                flex-shrink: 0 !important;
            }
            .mobile-end-overlay .mobile-end-thumb {
                width: 100% !important;
                height: 100% !important;
                object-fit: cover !important;
                display: block !important;
            }
            .mobile-end-overlay .mobile-end-duration {
                position: absolute !important;
                bottom: 8px !important;
                right: 8px !important;
                background: rgba(0, 0, 0, 0.84) !important;
                color: #ffffff !important;
                font-size: 12px !important;
                font-weight: 700 !important;
                padding: 3px 6px !important;
                border-radius: 6px !important;
                line-height: 1.1 !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
            }
            .mobile-end-overlay .mobile-end-title {
                color: #ffffff !important;
                font-size: 14px !important;
                font-weight: 700 !important;
                line-height: 1.32 !important;
                margin: 0 0 5px 0 !important;
                display: -webkit-box !important;
                -webkit-line-clamp: 2 !important;
                -webkit-box-orient: vertical !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                word-break: break-word !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
            }
            .mobile-end-overlay .mobile-end-author {
                color: #aaaaaa !important;
                font-size: 12px !important;
                font-weight: 400 !important;
                line-height: 1.3 !important;
                margin: 0 0 2px 0 !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
            }
            .mobile-end-overlay .mobile-end-meta {
                color: #aaaaaa !important;
                font-size: 12px !important;
                font-weight: 400 !important;
                line-height: 1.3 !important;
                margin: 0 !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
            }
            .mobile-upnext-wrap {
                display: flex !important;
                flex-direction: column !important;
                width: min(84vw, 340px) !important;
                max-width: 100% !important;
                font-family: 'PokeTube Flex', Roboto, Arial, sans-serif !important;
            }
            .mobile-upnext-header {
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                margin-bottom: 10px !important;
                color: #cccccc !important;
                font-size: 14px !important;
            }
            .mobile-upnext-header strong {
                color: #ffffff !important;
                font-weight: 700 !important;
            }
            .mobile-upnext-cancel {
                background: transparent !important;
                border: none !important;
                color: #ffffff !important;
                padding: 4px !important;
                cursor: pointer !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                line-height: 0 !important;
            }
            .mobile-upnext-wrap .mobile-end-thumb-wrap {
                border: 1px solid rgba(255, 255, 255, 0.15) !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-wrap {
                width: min(56vw, 210px) !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-header {
                margin-bottom: 6px !important;
                font-size: 12px !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-wrap .mobile-end-thumb-wrap {
                margin-bottom: 6px !important;
                border-radius: 10px !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-wrap .mobile-end-duration {
                font-size: 10px !important;
                padding: 2px 5px !important;
                bottom: 5px !important;
                right: 5px !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-wrap .mobile-end-title {
                font-size: 12px !important;
                line-height: 1.25 !important;
                margin-bottom: 2px !important;
                -webkit-line-clamp: 1 !important;
            }
            .video-wrapper:not(.is-fullscreen) .mobile-upnext-wrap .mobile-end-author {
                font-size: 11px !important;
            }
        `;
        document.head.appendChild(styleEl);
    }

    injectCustomStyles();

    function lockPitch(media) {
        if (!media) return;
        const keys = ['preservesPitch', 'mozPreservesPitch', 'webkitPreservesPitch'];
        for (let i = 0; i < keys.length; i++) {
            if (keys[i] in media) media[keys[i]] = true;
        }
    }

    function createBackgroundShield() {
        let wakeLock = null;
        let webLockRelease = null;
        return {
            activate() {
                if (navigator.wakeLock && !wakeLock && !document.hidden) {
                    navigator.wakeLock.request('screen').then(sentinel => {
                        wakeLock = sentinel;
                        sentinel.addEventListener('release', () => { wakeLock = null; });
                    }).catch(() => {});
                }
                if (navigator.locks && !webLockRelease) {
                    navigator.locks.request('poke_embed_playback_lock', () => new Promise(resolve => {
                        webLockRelease = resolve;
                    })).catch(() => {});
                }
            },
            deactivate() {
                if (wakeLock) {
                    wakeLock.release().catch(() => {});
                    wakeLock = null;
                }
                if (webLockRelease) {
                    webLockRelease();
                    webLockRelease = null;
                }
            }
        };
    }

    const syncCfg = {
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
        maxStartDesyncSec: 0.045,
        watchdogMs: 90,
        tickMs: 20,
        seekTimeoutMs: 1800,
        longSeekTimeoutMs: 3200,
        highResSeekTimeoutMs: 3600
    };

    const bufferMonitor = {
        aheadAt(media, targetTime) {
            if (!media) return 0;
            const ranges = media.buffered;
            if (!ranges || ranges.length === 0) return 0;
            const t = Number.isFinite(targetTime) ? targetTime : (media.currentTime || 0);
            const count = ranges.length;
            let matchedEnd = -1;
            const startTol = 0.35;
            try {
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
            } catch (e) {}
            if (matchedEnd !== -1) {
                return Math.max(0, matchedEnd - t);
            }
            return 0;
        },
        ahead(media, targetTime) {
            return this.aheadAt(media, targetTime !== undefined ? targetTime : (media ? media.currentTime : 0));
        },
        isTimeBuffered(media, targetTime, minLeadAfter) {
            const lead = minLeadAfter !== undefined ? minLeadAfter : 0.15;
            return this.aheadAt(media, targetTime) >= lead;
        },
        isNearEnd(media, targetTime, fallbackDur) {
            if (!media) return false;
            const t = targetTime !== undefined ? targetTime : (media.currentTime || 0);
            const rawDur = media.duration;
            const dur = (Number.isFinite(rawDur) && rawDur > 0) ? rawDur : (Number.isFinite(fallbackDur) && fallbackDur > 0 ? fallbackDur : 0);
            if (!dur) return false;
            if (dur - t <= syncCfg.endTolerance) return true;
            if (dur - t <= 2.2 && this.aheadAt(media, t) + t >= dur - 0.3) return true;
            return false;
        },
        canPlayCleanly(media, requiredLead, timeBufferingMs, targetTime, fallbackDur) {
            if (!media || media.seeking) return false;
            if (media.ended) return true;
            const rState = media.readyState;
            const t = targetTime !== undefined ? targetTime : (media.currentTime || 0);
            if (this.isNearEnd(media, t, fallbackDur) && rState >= 2) return true;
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

    function onSeekSettled(media, callback, timeoutMs, targetTime, fallbackDur) {
        let finished = false;
        let timer = 0;
        let settleTick = 0;
        let seekedEventSeen = false;
        const initialCur = media.currentTime || 0;
        const needsSeekMove = Boolean(targetTime !== undefined && Number.isFinite(targetTime) && Math.abs(initialCur - targetTime) > 0.04);

        const isSettledNow = () => {
            if (media.seeking) return false;
            const cur = media.currentTime || 0;
            if (needsSeekMove && !seekedEventSeen && Math.abs(cur - initialCur) < 0.01 && Math.abs(cur - targetTime) > 0.08) {
                return false;
            }
            if (bufferMonitor.isNearEnd(media, cur, fallbackDur) && media.readyState >= 1) return true;
            return media.readyState >= 2;
        };

        const cleanup = () => {
            clearTimeout(timer);
            clearTimeout(settleTick);
            media.removeEventListener('seeked', onSeeked, false);
            media.removeEventListener('canplay', check, false);
            media.removeEventListener('canplaythrough', check, false);
            media.removeEventListener('loadeddata', check, false);
            media.removeEventListener('progress', check, false);
        };

        const done = () => {
            if (finished) return;
            finished = true;
            cleanup();
            callback();
        };

        const check = () => {
            if (finished) return;
            if (isSettledNow()) done();
        };

        const onSeeked = () => {
            seekedEventSeen = true;
            check();
        };

        if (isSettledNow()) {
            settleTick = setTimeout(done, 4);
        } else {
            timer = setTimeout(done, timeoutMs || syncCfg.seekTimeoutMs);
            media.addEventListener('seeked', onSeeked, false);
            media.addEventListener('canplay', check, false);
            media.addEventListener('canplaythrough', check, false);
            media.addEventListener('loadeddata', check, false);
            media.addEventListener('progress', check, false);
        }

        return () => {
            if (finished) return;
            finished = true;
            cleanup();
        };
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
        return { total, dropped };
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

    function getRecShortViews(rec) {
        if (!rec) return '';
        if (rec.shortViewCount) return rec.shortViewCount;
        if (rec.viewCount !== undefined && rec.viewCount !== null && !isNaN(Number(rec.viewCount))) {
            return formatCompactCount(Number(rec.viewCount));
        }
        if (rec.viewCountText) {
            const cleaned = String(rec.viewCountText).replace(/\s*views?$/i, '').trim();
            if (/^[\d,.\s]+$/.test(cleaned)) {
                const parsed = parseInt(cleaned.replace(/[^\d]/g, ''), 10);
                if (!isNaN(parsed)) return formatCompactCount(parsed);
            }
            return cleaned;
        }
        return '';
    }

    function pickRandomRecs(list, count) {
        if (!Array.isArray(list) || list.length === 0) return [];
        const pool = list.slice();
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        return pool.slice(0, count);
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
            const isMuxed18 = Boolean(f.muxed) || Number(f.itag) === 18;
            const typeStr = String(f.type || '');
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

            const qNum = Number(f.qualityNum) || 0;
            if (!qNum) continue;

            const tLower = typeStr.toLowerCase();
            const encLower = String(f.encoding || '').toLowerCase();
            const labelStr = String(f.label || (qNum + 'p')).trim();
            const isHdr = /hdr/i.test(labelStr) || /vp09\.02|vp9\.2/i.test(tLower);
            const fpsNum = Number(f.fps) || 30;
            const isH264 = /avc1|h264/i.test(tLower) || /h264|avc/i.test(encLower);
            const isVp9 = /vp9|vp09/i.test(tLower) || /vp9/i.test(encLower);
            const isAv1 = /av01|av1/i.test(tLower) || /av01|av1/i.test(encLower);

            let score = support === 'probably' ? 1000 : 850;
            if (!isHdr) score += 200;

            if (isMuxed18) {
                score += 450;
            } else if (isH264) {
                score += mobilePref ? 300 : 220;
            } else if (isVp9) {
                score += mobilePref ? 95 : 110;
            } else if (isAv1) {
                score += 10;
            } else {
                score += 5;
            }

            if (fpsNum >= 48) {
                score += mobilePref ? 45 : 70;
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
                muxed: isMuxed18,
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
            score: 1650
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

        let fallback360 = qualities.find(q => q.muxed);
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

    if (!isMobileMode && (window._failsBotCheck || (window.self === window.top))) return;
    if (window.__POKE_EMBED_ACTIVE_INSTANCE__) return;
    window.__POKE_EMBED_ACTIVE_INSTANCE__ = true;

    const getVideoUrl = createUrlBuilder(config);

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
    const thumbUpIcon = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
    const thumbDownOutlineIcon = 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm0 12l-4.34 4.34L12 14H3v-2l3-7h9v10zm4-12h4v12h-4z';
    const eyeIcon = 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z';
    const calendarIcon = 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z';
    const audioEffectIcon = 'M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z';
    const sleepIcon = 'M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z';
    const lockIcon = 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z';
    const unlockIcon = 'M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5-2.28 0-4.27 1.54-4.84 3.75-.14.54.18 1.08.72 1.22.53.14 1.08-.18 1.22-.72C9.44 3.93 10.63 3 12 3c1.65 0 3 1.35 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z';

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
            lockPitch(audio);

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
                const ahead = bufferMonitor.ahead(audio, cur);
                const bufEnd = cur + ahead;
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
                const nonce = Date.now() + '-' + retryCount;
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
            return localStorage.getItem('ambientState') !== 'false';
        } catch (err) {
            return true;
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

        const video = document.createElement('video');
        video.className = 'custom-video-player';
        video.autoplay = false;
        video.playsInline = true;
        video.preload = 'auto';
        video.controls = false;
        video.crossOrigin = 'anonymous';
        video.disableRemotePlayback = true;
        video.style.backgroundColor = '#000';
        video.style.opacity = '0';
        video.style.backfaceVisibility = 'hidden';
        if (!isMobileMode) {
            video.style.transform = 'translateZ(0)';
        }
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('controlsList', isMobileMode ? 'nodownload' : 'nodownload noremoteplayback');
        if ('disablePictureInPicture' in video) {
            video.disablePictureInPicture = !isMobileMode;
        }
        lockPitch(video);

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
        audio.disableRemotePlayback = true;
        if (isMobileMode) {
            audio.crossOrigin = 'anonymous';
        }
        audio.setAttribute('playsinline', '');
        audio.style.display = 'none';
        lockPitch(audio);

        let hasUnlockedAudioOnGesture = false;
        if (!isAutoplayLaunch) {
            try {
                audio.muted = true;
                const p = audio.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
                audio.pause();
                audio.muted = false;
                hasUnlockedAudioOnGesture = true;
            } catch (e) {}
        }

        let ambientLayer = null;
        let ambientCanvas = null;
        if (isMobileMode) {
            ambientLayer = document.createElement('div');
            ambientLayer.className = 'ambient-layer';
            ambientLayer.setAttribute('aria-hidden', 'true');
            ambientCanvas = document.createElement('canvas');
            ambientCanvas.className = 'ambient-canvas';
            ambientCanvas.setAttribute('aria-hidden', 'true');
            Object.assign(ambientCanvas.style, {
                imageRendering: 'auto',
                filter: 'blur(8px) saturate(1.3) brightness(0.75)',
                transform: 'scale(1.12) translateZ(0)',
                backfaceVisibility: 'hidden',
                opacity: '0.8'
            });
            ambientLayer.appendChild(ambientCanvas);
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

        const hasRecommendations = Array.isArray(invMeta.recommendations) && invMeta.recommendations.length > 0;
        const hasCaptions = Array.isArray(invMeta.captions) && invMeta.captions.length > 0;
        const initialAmbientEnabled = isMobileMode ? readAmbientPref() : false;
        let isAutoplayEnabled = isMobileMode ? readAutoplayPref() : false;
        let currentAudioEffect = isMobileMode ? readAudioEffectPref() : 'off';
        let subStyleState = readSubStylePref();

        const shield = createBackgroundShield();

        let isDualPlaying = !activeQualityObj.muxed;
        let isLooping = false;
        let lastVolume = 1;
        let currentPlaybackRate = 1;
        let isSwitchingQuality = false;
        let isMoreVideosOpen = false;
        let isMobileDescOpen = false;
        let isPseudoFullscreen = false;
        let isControlsVisible = true;
        let isScreenLocked = false;
        let lockPillTimer = null;
        let videoZoomScale = 1;
        let isPinchZooming = false;
        let pinchStartDist = 0;
        let pinchStartScale = 1;

        let sleepMode = 'off';
        let sleepEndTime = 0;
        let sleepTickInterval = null;

        let audioCtx = null;
        let audioFxGraphReady = false;
        let audioFxFailed = false;
        let videoGateGain = null;
        let audioGateGain = null;
        let fxLowShelf = null;
        let fxHighShelf = null;
        let fxCompressor = null;
        let fxMakeupGain = null;
        let fxLimiter = null;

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
            steadyAfter: Date.now() + 1500
        };

        const sync = {
            wantPlaying: true,
            userSeeking: false,
            seekTarget: 0,
            lastSeekAt: 0,
            seekStartTime: 0,
            seekAudioRetried: false,
            seekVideoRetried: false,
            seekAlignRetried: false,
            savedMasterTime: 0,
            frozenDisplayTime: 0,
            bufferStartTime: 0,
            buffering: false,
            syncingState: false,
            launchingPlay: false,
            audioStarting: false,
            holdingVideoForSync: false,
            holdTimer: 0,
            wakeSyncing: false,
            cancelWakeSync: null,
            wakeFrameTimer: 0,
            avgVideoSeekSec: 0.08,
            alignAttemptCount: 0,
            alignAttemptAnchor: -1,
            hidden: Boolean(document.hidden),
            hiddenAt: document.hidden ? Date.now() : 0,
            lastHiddenDurationMs: 0,
            bgAudioAllowed: false,
            bgWarmingVideo: false,
            bgShadowSeeking: false,
            bgWarmStartAt: 0,
            lastBgBufferCheckAt: 0,
            lastBgNudgeAt: 0,
            lastHiddenTelemetryAt: 0,
            lastFrameSampleAt: 0,
            starveTicks: 0,
            lastTickAt: 0,
            vStallMs: 0,
            aStallMs: 0,
            endStallSince: 0,
            steadyPlaybackSince: 0,
            playGraceUntil: 0,
            tabWakeUntil: 0,
            liveSnapUntil: 0,
            hasStartedPlayback: false,
            sequence: 0,
            lastCorrectionAt: 0,
            severeDriftSince: 0,
            prevVideoTime: -1,
            prevAudioTime: -1,
            lastRawVSample: -1,
            lastRawVSampleAt: 0,
            avPipelineBias: 0,
            watchdogTimer: 0,
            cancelSeekWait: null,
            videoSeekPending: false,
            audioSeekPending: false,
            pendingSeekTime: 0,
            isPrimingAudio: false,
            lastBufferProgressTime: Date.now(),
            lastObservedBufferEnd: -1,
            loadingStallStartTime: Date.now(),
            lastRetryTimestamp: 0,
            stallTimestamps: []
        };

        let bufferingShowTimer = null;
        let lastBufferBarUpdate = 0;

        const STATS_HISTORY_LEN = 60;
        const connSpeedHistory = new Array(STATS_HISTORY_LEN).fill(0);
        const connPeakHistory = new Array(STATS_HISTORY_LEN).fill(0);
        const netActivityHistory = new Array(STATS_HISTORY_LEN).fill(0);
        const bufHealthHistory = new Array(STATS_HISTORY_LEN).fill(0);
        let prevVideoBufferedTotal = 0;
        let prevAudioBufferedTotal = 0;
        let lastEstimatedKbps = 0;
        let lastNetKb = 0;

        let lastPlayToggle = 0;
        let qualityChangeTimestamps = [];
        let hasTriggeredEnd = false;
        let autoplayCountdownTimer = null;
        let autoplayCancelledForEnd = false;
        let chosenEndRecs = null;
        let lastDragEndTime = 0;
        let internalPauseUntil = 0;
        let lastMediaSessionUpdate = 0;

        let activeSubIdx = -1;
        let lastEnabledSubIdx = 0;

        let showRemainingTime = false;
        let retryCount = 0;
        let retryTimer = null;
        const maxAdaptiveRetries = 2;
        const maxMuxedRetries = 4;
        let isRetrying = false;
        let lastWidth = '';
        let lastBufferWidth = '';
        let lastText = '';
        let lastAriaVal = -1;
        let isRafPending = false;
        let hideTimeout = null;
        let isScrubbing = false;
        let scrubTargetTime = null;
        let isVolScrubbing = false;
        let isHolding2x = false;
        let statsUpdateInterval = null;
        let isNaturalEnd = true;
        let hasSeekedNearEnd = false;
        const sCPN = generateFormattedSCPN();
        let toastTimeout = null;

        const SEEK_STEP = 10;
        const SEEK_STEP_BIG = 30;
        const VOLUME_STEP = 0.05;
        const SPEED_STEP = 0.25;
        let rememberedVolume = 1;
        let seekFeedbackTimerLeft = null;
        let seekFeedbackTimerRight = null;

        function markFrameStatsUnsteady(graceMs) {
            const until = Date.now() + (graceMs || 1500);
            if (until > frameStats.steadyAfter) frameStats.steadyAfter = until;
        }

        function resetFrameStats() {
            const raw = readRawVideoFrameCounters(video);
            frameStats.initialized = true;
            frameStats.lastRawTotal = raw.total;
            frameStats.lastRawDropped = raw.dropped;
            frameStats.cleanTotal = 0;
            frameStats.cleanDropped = 0;
            frameStats.steadyAfter = Date.now() + 1500;
        }

        function sampleVideoFrameStats(isSteadyActive) {
            const raw = readRawVideoFrameCounters(video);
            if (!frameStats.initialized) {
                frameStats.initialized = true;
                frameStats.lastRawTotal = raw.total;
                frameStats.lastRawDropped = raw.dropped;
                frameStats.cleanTotal = Math.max(0, raw.total - raw.dropped);
                frameStats.cleanDropped = 0;
                frameStats.steadyAfter = Date.now() + 1500;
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
            const now = Date.now();
            const steadyNow = Boolean(
                isSteadyActive &&
                now >= frameStats.steadyAfter &&
                !video.paused &&
                !video.seeking &&
                !video.ended &&
                video.readyState >= 3 &&
                !document.hidden &&
                !sync.buffering &&
                (video.playbackRate || 1) <= 1.05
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

        function applyVideoTransform() {
            if (!isMobileMode) {
                video.style.transform = 'translateZ(0)';
                return;
            }
            const scalePart = videoZoomScale > 1.005 ? ` scale(${videoZoomScale.toFixed(3)})` : '';
            video.style.transform = `translate3d(-50%, -50%, 0)${scalePart}`;
        }

        function clearAutoplayCountdown() {
            if (autoplayCountdownTimer) {
                clearInterval(autoplayCountdownTimer);
                autoplayCountdownTimer = null;
            }
        }

        function syncAudioFxGates() {
            if (!audioFxGraphReady || !audioCtx || !videoGateGain || !audioGateGain) return;
            const now = audioCtx.currentTime;
            if (isDualPlaying) {
                videoGateGain.gain.setValueAtTime(0, now);
                audioGateGain.gain.setValueAtTime(sync.isPrimingAudio ? 0 : 1, now);
            } else {
                videoGateGain.gain.setValueAtTime(1, now);
                audioGateGain.gain.setValueAtTime(0, now);
            }
        }

        function initAudioEffectsGraph() {
            if (!isMobileMode || audioFxGraphReady || audioFxFailed) return audioFxGraphReady;
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) {
                audioFxFailed = true;
                return false;
            }
            try {
                if (!audioCtx) {
                    audioCtx = new Ctx();
                }
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume().catch(() => {});
                }
                const vSrc = audioCtx.createMediaElementSource(video);
                const aSrc = audioCtx.createMediaElementSource(audio);
                videoGateGain = audioCtx.createGain();
                audioGateGain = audioCtx.createGain();
                fxLowShelf = audioCtx.createBiquadFilter();
                fxLowShelf.type = 'lowshelf';
                fxLowShelf.frequency.value = 120;
                fxHighShelf = audioCtx.createBiquadFilter();
                fxHighShelf.type = 'highshelf';
                fxHighShelf.frequency.value = 3400;
                fxCompressor = audioCtx.createDynamicsCompressor();
                fxMakeupGain = audioCtx.createGain();
                fxLimiter = audioCtx.createDynamicsCompressor();
                fxLimiter.threshold.value = -1.0;
                fxLimiter.knee.value = 2;
                fxLimiter.ratio.value = 20;
                fxLimiter.attack.value = 0.001;
                fxLimiter.release.value = 0.05;

                vSrc.connect(videoGateGain);
                aSrc.connect(audioGateGain);
                videoGateGain.connect(fxLowShelf);
                audioGateGain.connect(fxLowShelf);
                fxLowShelf.connect(fxHighShelf);
                fxHighShelf.connect(fxCompressor);
                fxCompressor.connect(fxMakeupGain);
                fxMakeupGain.connect(fxLimiter);
                fxLimiter.connect(audioCtx.destination);

                audioFxGraphReady = true;
                syncAudioFxGates();
                return true;
            } catch (err) {
                audioFxFailed = true;
                return false;
            }
        }

        function applyAudioEffectNodes(mode) {
            if (!audioFxGraphReady || !audioCtx) return;
            const t = audioCtx.currentTime;
            if (mode === 'boost') {
                fxLowShelf.frequency.setTargetAtTime(120, t, 0.03);
                fxLowShelf.gain.setTargetAtTime(2.5, t, 0.04);
                fxHighShelf.frequency.setTargetAtTime(3200, t, 0.03);
                fxHighShelf.gain.setTargetAtTime(2.2, t, 0.04);
                fxCompressor.threshold.setTargetAtTime(-18, t, 0.04);
                fxCompressor.knee.setTargetAtTime(16, t, 0.04);
                fxCompressor.ratio.setTargetAtTime(4, t, 0.04);
                fxCompressor.attack.setTargetAtTime(0.005, t, 0.04);
                fxCompressor.release.setTargetAtTime(0.15, t, 0.04);
                fxMakeupGain.gain.setTargetAtTime(2.4, t, 0.04);
                fxLimiter.threshold.setTargetAtTime(-0.8, t, 0.04);
            } else if (mode === 'normalize') {
                fxLowShelf.gain.setTargetAtTime(0, t, 0.04);
                fxHighShelf.gain.setTargetAtTime(0, t, 0.04);
                fxCompressor.threshold.setTargetAtTime(-26, t, 0.04);
                fxCompressor.knee.setTargetAtTime(22, t, 0.04);
                fxCompressor.ratio.setTargetAtTime(9, t, 0.04);
                fxCompressor.attack.setTargetAtTime(0.004, t, 0.04);
                fxCompressor.release.setTargetAtTime(0.18, t, 0.04);
                fxMakeupGain.gain.setTargetAtTime(1.65, t, 0.04);
                fxLimiter.threshold.setTargetAtTime(-1.5, t, 0.04);
            } else if (mode === 'whisper') {
                fxLowShelf.frequency.setTargetAtTime(110, t, 0.03);
                fxLowShelf.gain.setTargetAtTime(-4.0, t, 0.04);
                fxHighShelf.frequency.setTargetAtTime(5500, t, 0.03);
                fxHighShelf.gain.setTargetAtTime(-3.5, t, 0.04);
                fxCompressor.threshold.setTargetAtTime(-30, t, 0.04);
                fxCompressor.knee.setTargetAtTime(24, t, 0.04);
                fxCompressor.ratio.setTargetAtTime(12, t, 0.04);
                fxCompressor.attack.setTargetAtTime(0.003, t, 0.04);
                fxCompressor.release.setTargetAtTime(0.2, t, 0.04);
                fxMakeupGain.gain.setTargetAtTime(0.26, t, 0.04);
                fxLimiter.threshold.setTargetAtTime(-6.0, t, 0.04);
            } else {
                fxLowShelf.gain.setTargetAtTime(0, t, 0.04);
                fxHighShelf.gain.setTargetAtTime(0, t, 0.04);
                fxCompressor.threshold.setTargetAtTime(0, t, 0.04);
                fxCompressor.knee.setTargetAtTime(0, t, 0.04);
                fxCompressor.ratio.setTargetAtTime(1, t, 0.04);
                fxCompressor.attack.setTargetAtTime(0.003, t, 0.04);
                fxCompressor.release.setTargetAtTime(0.25, t, 0.04);
                fxMakeupGain.gain.setTargetAtTime(1.0, t, 0.04);
                fxLimiter.threshold.setTargetAtTime(-1.0, t, 0.04);
            }
            syncAudioFxGates();
        }

        function getAudioEffectLabel(mode) {
            if (mode === 'boost') return 'Boost';
            if (mode === 'normalize') return 'Normalize';
            if (mode === 'whisper') return 'Whisper';
            return 'Off';
        }

        function setAudioEffectMode(mode, fromGesture = false, silent = false) {
            if (!isMobileMode) return;
            const cleanMode = (mode === 'boost' || mode === 'normalize' || mode === 'whisper') ? mode : 'off';
            currentAudioEffect = cleanMode;
            writeAudioEffectPref(cleanMode);

            if (cleanMode !== 'off') {
                if (fromGesture || hasUnlockedAudioOnGesture) {
                    if (initAudioEffectsGraph()) {
                        if (audioCtx && audioCtx.state === 'suspended') {
                            audioCtx.resume().catch(() => {});
                        }
                        applyAudioEffectNodes(cleanMode);
                    }
                }
            } else if (audioFxGraphReady) {
                applyAudioEffectNodes('off');
            }

            setMediaVolume(lastVolume);

            if (audioEffectsValueEl) {
                audioEffectsValueEl.innerText = getAudioEffectLabel(cleanMode);
            }
            if (audioEffectItems) {
                audioEffectItems.forEach(item => {
                    item.classList.toggle('is-active', item.getAttribute('data-audio-fx') === cleanMode);
                });
            }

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
            endOverlay.innerHTML = `
                <div class="mobile-end-actions">
                    <button type="button" class="mobile-end-action-btn restart-btn" title="Replay" aria-label="Replay video">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${replayIcon}"/></svg>
                    </button>
                    <button type="button" class="mobile-end-action-btn mobile-end-fs-btn" title="Exit fullscreen" aria-label="Exit fullscreen">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${mobileFsExitIcon}"/></svg>
                    </button>
                </div>
                <div class="mobile-end-content" style="width: 100%; display: flex; justify-content: center; align-items: center;"></div>
            `;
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

        function renderMobileEndCard() {
            if (!isMobileMode) return;
            clearAutoplayCountdown();
            const container = endOverlay.querySelector('.mobile-end-content');
            if (!container) return;

            const fs = isInFullscreen();
            if (endFsBtn) {
                endFsBtn.style.display = fs ? '' : 'none';
            }

            if (isAutoplayEnabled && !autoplayCancelledForEnd && hasRecommendations) {
                const nextRec = invMeta.recommendations[0];
                if (nextRec && nextRec.videoId) {
                    let secondsLeft = 5;
                    const durText = nextRec.lengthTextPadded || formatPaddedDuration(nextRec.lengthSeconds) || nextRec.lengthText || '';
                    container.innerHTML = `
                        <div class="mobile-upnext-wrap">
                            <div class="mobile-upnext-header">
                                <span>Up next in <strong class="mobile-upnext-sec">${secondsLeft}</strong></span>
                                <button type="button" class="mobile-upnext-cancel" aria-label="Cancel autoplay">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${closeIcon}"/></svg>
                                </button>
                            </div>
                            <a href="/watch?v=${encodeURIComponent(nextRec.videoId)}" target="_top" rel="noopener noreferrer" class="mobile-end-card" data-video-id="${escapeHtml(nextRec.videoId)}">
                                <div class="mobile-end-thumb-wrap">
                                    <img src="${escapeHtml(nextRec.thumb)}" alt="${escapeHtml(nextRec.title)}" class="mobile-end-thumb" loading="lazy">
                                    ${durText ? `<span class="mobile-end-duration">${escapeHtml(durText)}</span>` : ''}
                                </div>
                                <div class="mobile-end-title">${escapeHtml(nextRec.title)}</div>
                                ${nextRec.author ? `<div class="mobile-end-author">${escapeHtml(nextRec.author)}</div>` : ''}
                            </a>
                        </div>
                    `;

                    const secEl = container.querySelector('.mobile-upnext-sec');
                    const cancelBtn = container.querySelector('.mobile-upnext-cancel');
                    const cardEl = container.querySelector('.mobile-end-card');

                    if (cancelBtn) {
                        cancelBtn.addEventListener('click', (evt) => {
                            evt.preventDefault();
                            evt.stopPropagation();
                            clearAutoplayCountdown();
                            autoplayCancelledForEnd = true;
                            renderMobileEndCard();
                        });
                    }

                    if (cardEl) {
                        cardEl.addEventListener('click', (evt) => {
                            evt.stopPropagation();
                            clearAutoplayCountdown();
                            navigateToVideo(cardEl.getAttribute('data-video-id'), true);
                        });
                    }

                    autoplayCountdownTimer = setInterval(() => {
                        secondsLeft--;
                        if (secEl) secEl.textContent = String(Math.max(0, secondsLeft));
                        if (secondsLeft <= 0) {
                            clearAutoplayCountdown();
                            navigateToVideo(nextRec.videoId, true);
                        }
                    }, 1000);
                    return;
                }
            }

            if (!fs || !hasRecommendations) {
                container.innerHTML = `
                    <div class="mobile-end-empty">
                        <button type="button" class="mobile-end-replay-pill end-empty-replay">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${replayIcon}"/></svg>
                            <span>Replay video</span>
                        </button>
                    </div>
                `;
                const emptyReplay = container.querySelector('.end-empty-replay');
                if (emptyReplay) {
                    emptyReplay.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        restartFromEnd();
                    });
                }
                return;
            }

            if (!chosenEndRecs || chosenEndRecs.length === 0) {
                chosenEndRecs = pickRandomRecs(invMeta.recommendations, 3);
            }

            container.innerHTML = `
                <div class="mobile-end-grid">
                    ${chosenEndRecs.map(rec => {
                        const durText = rec.lengthTextPadded || formatPaddedDuration(rec.lengthSeconds) || rec.lengthText || '';
                        const viewsShort = getRecShortViews(rec);
                        const metaParts = [viewsShort, rec.publishedText].filter(Boolean).join(' • ');
                        return `
                            <a href="/watch?v=${encodeURIComponent(rec.videoId)}" target="_top" rel="noopener noreferrer" class="mobile-end-card" data-video-id="${escapeHtml(rec.videoId)}">
                                <div class="mobile-end-thumb-wrap">
                                    <img src="${escapeHtml(rec.thumb)}" alt="${escapeHtml(rec.title)}" class="mobile-end-thumb" loading="lazy">
                                    ${durText ? `<span class="mobile-end-duration">${escapeHtml(durText)}</span>` : ''}
                                </div>
                                <div class="mobile-end-title">${escapeHtml(rec.title)}</div>
                                ${rec.author ? `<div class="mobile-end-author">${escapeHtml(rec.author)}</div>` : ''}
                                ${metaParts ? `<div class="mobile-end-meta">${escapeHtml(metaParts)}</div>` : ''}
                            </a>
                        `;
                    }).join('')}
                </div>
            `;

            container.querySelectorAll('.mobile-end-card').forEach(card => {
                card.addEventListener('click', (evt) => {
                    evt.stopPropagation();
                    navigateToVideo(card.getAttribute('data-video-id'));
                });
            });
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
            if (invMeta.title) {
                topInfoHtml = `
                    <div class="top-video-info is-mobile-desc-trigger" role="button" tabindex="0" aria-label="Show video description">
                        <div class="top-video-meta">
                            <span class="top-video-title" title="${escapeHtml(invMeta.title)}">${escapeHtml(invMeta.title)}</span>
                        </div>
                    </div>
                `;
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

        const mobileMoreSheetHtml = (isMobileMode && hasRecommendations) ? `
            <div class="mobile-more-backdrop"></div>
            <div class="mobile-more-sheet" aria-hidden="true">
                <div class="more-videos-drawer">
                    ${invMeta.recommendations.map(rec => {
                        const durText = rec.lengthTextPadded || formatPaddedDuration(rec.lengthSeconds) || rec.lengthText || '';
                        const viewsShort = getRecShortViews(rec);
                        const metaParts = [viewsShort, rec.publishedText].filter(Boolean).join(' • ');
                        return `
                            <a href="/watch?v=${encodeURIComponent(rec.videoId)}" target="_top" rel="noopener noreferrer" class="rec-card mobile-rec-card" data-video-id="${escapeHtml(rec.videoId)}">
                                <div class="rec-thumb-wrap">
                                    <img src="${escapeHtml(rec.thumb)}" alt="${escapeHtml(rec.title)}" class="rec-thumb-img" loading="lazy">
                                    ${durText ? `<span class="rec-duration">${escapeHtml(durText)}</span>` : ''}
                                </div>
                                <div class="rec-title" title="${escapeHtml(rec.title)}">${escapeHtml(rec.title)}</div>
                                ${rec.author ? `<div class="rec-author">${escapeHtml(rec.author)}</div>` : ''}
                                ${metaParts ? `<div class="rec-meta">${escapeHtml(metaParts)}</div>` : ''}
                            </a>
                        `;
                    }).join('')}
                </div>
            </div>
        ` : '';

        const viewsFormatted = formatCompactCount(invMeta.viewCount);
        const likesFormatted = formatCompactCount(invMeta.likeCount);
        const rawDislikeCount = invMeta.dislikeCount !== undefined && invMeta.dislikeCount !== null ? invMeta.dislikeCount : invMeta.dislikes;
        const dislikesFormatted = formatCompactCount(rawDislikeCount);
        const dateParts = formatUploadDateParts(invMeta.published, invMeta.publishedText);

        let mobileDescOverlayHtml = '';
        if (isMobileMode) {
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
                                    <span class="mobile-desc-stat-val">${escapeHtml(viewsFormatted)}</span>
                                    <span class="mobile-desc-stat-lbl">Views</span>
                                </div>
                                <div class="mobile-desc-stat">
                                    <span class="mobile-desc-stat-val">${escapeHtml(likesFormatted)}</span>
                                    <span class="mobile-desc-stat-lbl">Likes</span>
                                </div>
                                <div class="mobile-desc-stat">
                                    <span class="mobile-desc-stat-val">${escapeHtml(dateParts.top)}</span>
                                    <span class="mobile-desc-stat-lbl">${escapeHtml(dateParts.bottom)}</span>
                                </div>
                            </div>

                            ${cleanDesc.html ? `<div class="mobile-desc-body${cleanDesc.prewrap ? ' is-prewrap' : ''}">${cleanDesc.html}</div>` : ''}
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

        const sleepOptionsHtml = [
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
        `).join('');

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

        const centerControlsHtml = isMobileMode ? `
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
        ` : `
            <div class="center-play-overlay play-pause-btn" title="Play/Pause" role="button" aria-label="Play or pause" tabindex="0">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path class="play-pause-path" d="${playIcon}"/>
                </svg>
            </div>
        `;

        const bottomControlsRowHtml = isMobileMode ? `
            <div class="mobile-more-bar">
                <div class="mobile-stats-pill" aria-label="Video statistics">
                    <span class="mobile-stats-pill-item" title="Likes">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${thumbUpIcon}"/></svg>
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
        `;

        const autoplaySwitchHtml = isMobileMode ? `
            <button class="icon-btn autoplay-btn${isAutoplayEnabled ? ' is-on' : ''}" type="button" role="switch" aria-checked="${isAutoplayEnabled ? 'true' : 'false'}" title="${isAutoplayEnabled ? 'Autoplay is on' : 'Autoplay is off'}" aria-label="Autoplay" style="width: auto; height: auto; padding: 6px; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: none; cursor: pointer;">
                <span class="autoplay-switch-track" style="position: relative; width: 36px; height: 20px; border-radius: 999px; background: ${isAutoplayEnabled ? '#ffffff' : 'rgba(255, 255, 255, 0.26)'}; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); transition: background-color 0.2s ease; display: inline-flex; align-items: center; padding: 2px; box-sizing: border-box;">
                    <span class="autoplay-switch-thumb" style="width: 16px; height: 16px; border-radius: 50%; background: ${isAutoplayEnabled ? '#0f0f0f' : '#ffffff'}; transform: translateX(${isAutoplayEnabled ? '16px' : '0px'}); transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), background-color 0.2s ease; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);">
                        <svg class="autoplay-switch-svg" viewBox="0 0 24 24" width="11" height="11" fill="${isAutoplayEnabled ? '#ffffff' : '#0f0f0f'}" aria-hidden="true" style="display: block;">
                            <path class="autoplay-switch-path" d="${isAutoplayEnabled ? playIcon : pauseIcon}"/>
                        </svg>
                    </span>
                </span>
            </button>
        ` : '';

        const topRightGroupHtml = isMobileMode ? `
            <div class="top-right-group">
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
        `;

        const controls = document.createElement('div');
        controls.className = 'custom-controls';
        controls.innerHTML = `
            ${isMobileMode ? '<div class="mobile-controls-scrim"></div>' : ''}
            ${topInfoHtml}
            ${moreVideosCloseHtml}
            <div class="toast-indicator"></div>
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
            </div>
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
                <button class="settings-row sleep-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${sleepIcon}"/></svg></span>
                    <span class="settings-label">Sleep timer</span>
                    <span class="settings-value sleep-value">Off</span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>
                ${isMobileMode ? `
                <button class="settings-row audio-effects-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${audioEffectIcon}"/></svg></span>
                    <span class="settings-label">Audio effects</span>
                    <span class="settings-value audio-effects-value">${escapeHtml(getAudioEffectLabel(currentAudioEffect))}</span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>
                <button class="settings-row lock-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${lockIcon}"/></svg></span>
                    <span class="settings-label">Lock screen</span>
                    <span class="settings-value" style="display:none;"></span>
                    <span class="settings-chevron" style="opacity: 0;"></span>
                </button>
                <button class="settings-row ambient-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ambientIcon}"/></svg></span>
                    <span class="settings-label">Ambient mode</span>
                    <span class="settings-value ambient-value">${initialAmbientEnabled ? 'On' : 'Off'}</span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>` : ''}
                ${!isMobileMode ? `
                <button class="settings-row embed-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${codeIcon}"/></svg></span>
                    <span class="settings-label">do u wanna embed as well?</span>
                    <span class="settings-value" style="display:none;"></span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </button>` : ''}
                <button class="settings-row stats-row" type="button">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${statsIcon}"/></svg></span>
                    <span class="settings-label">Stats for nerds</span>
                    <span class="settings-value" style="display:none;"></span>
                    <span class="settings-chevron" style="opacity: 0;"></span>
                </button>
                ${!isMobileMode ? `
                <a class="settings-row watch-row" href="/watch?v=${encodedVideoId}" target="_blank" rel="noopener noreferrer">
                    <span class="settings-icon"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${moreIcon}"/></svg></span>
                    <span class="settings-label">Watch on Poke</span>
                    <span class="settings-value" style="display:none;"></span>
                    <span class="settings-chevron"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${chevronIcon}"/></svg></span>
                </a>` : ''}
            </div>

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
            </div>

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
                    <span class="subtitles-header-title">Subtitles/CC</span>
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

        if (ambientLayer) wrapper.appendChild(ambientLayer);
        wrapper.appendChild(audio);
        wrapper.appendChild(video);
        wrapper.appendChild(subtitleOverlay);
        wrapper.appendChild(endOverlay);
        wrapper.appendChild(statsOverlayWrapper);
        wrapper.appendChild(controls);

        if (isMobileMode && (rawDislikeCount === undefined || rawDislikeCount === null) && videoId) {
            fetch(`https://returnyoutubedislikeapi.com/votes?videoId=${encodeURIComponent(videoId)}`)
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
                    }
                })
                .catch(() => {});
        }

        function markInternalPause(ms = 650) {
            internalPauseUntil = Math.max(internalPauseUntil, Date.now() + ms);
        }

        function internalPauseElement(el) {
            if (!el || el.paused) return;
            markInternalPause();
            el.pause();
        }

        function unlockAudioOnUserGesture() {
            ensureSavedAudioEffectUnlocked();
            if (hasUnlockedAudioOnGesture || !isDualPlaying) return;
            if (!audio.paused) {
                hasUnlockedAudioOnGesture = true;
                return;
            }
            try {
                const prevMuted = audio.muted;
                sync.isPrimingAudio = true;
                audio.muted = true;
                syncAudioFxGates();
                const p = audio.play();
                if (p && typeof p.then === 'function') {
                    p.then(() => {
                        if (!sync.wantPlaying || sync.buffering || sync.userSeeking) {
                            internalPauseElement(audio);
                        }
                        audio.muted = prevMuted;
                        sync.isPrimingAudio = false;
                        hasUnlockedAudioOnGesture = true;
                        syncAudioFxGates();
                    }).catch(() => {
                        audio.muted = prevMuted;
                        sync.isPrimingAudio = false;
                        syncAudioFxGates();
                    });
                } else {
                    internalPauseElement(audio);
                    audio.muted = prevMuted;
                    sync.isPrimingAudio = false;
                    hasUnlockedAudioOnGesture = true;
                    syncAudioFxGates();
                }
            } catch (err) {
                sync.isPrimingAudio = false;
                syncAudioFxGates();
            }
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
            const now = Date.now();
            if (!force && now - lastMediaSessionUpdate < 1000) return;
            const dur = getDuration();
            if (!Number.isFinite(dur) || dur <= 0) return;
            const pos = Math.max(0, Math.min(dur, getCurrentTime()));
            const pm = getPrimaryMedia();
            const isCurrentlyBuffering = Boolean(bufferingWrapper && bufferingWrapper.classList.contains('is-buffering')) ||
                sync.buffering ||
                sync.userSeeking ||
                (!document.hidden && sync.videoSeekPending) ||
                sync.audioSeekPending ||
                pm.paused;
            const activeRate = Math.max(0.25, Math.min(4, getTargetPlaybackRate() || 1));
            const reportedRate = (!sync.wantPlaying || isCurrentlyBuffering) ? 1e-7 : activeRate;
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

        function applySubStyleToOverlay() {
            const fontMap = {
                sans: '"YouTube Noto", Roboto, "PokeTube Flex", Arial, Helvetica, sans-serif',
                mono: '"Roboto Mono", Consolas, "Courier New", monospace',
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

            subtitleOverlay.style.setProperty('--sub-font', fontMap[subStyleState.font] || fontMap.sans);
            subtitleOverlay.style.setProperty('--sub-size', `clamp(${minPx}px, ${prefVmin}vmin, ${maxPx}px)`);
            subtitleOverlay.style.setProperty('--sub-color', subStyleState.color || '#ffffff');
            subtitleOverlay.style.setProperty('--sub-bg', `rgba(8, 8, 8, ${Number.isFinite(bgAlpha) ? bgAlpha : 0.75})`);
            subtitleOverlay.style.setProperty('--sub-edge', edgeMap[subStyleState.edge] || 'none');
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
                if (!silent) showToast(`Subtitles: ${invMeta.captions[idx].label}`, 1800);
            } else {
                if (subValEl) subValEl.innerText = 'Off';
                if (ccBtnEl) ccBtnEl.classList.remove('is-active');
                if (isMobileMode && ccPathEl) ccPathEl.setAttribute('d', ccOutlineIcon);
                if (!silent) showToast('Subtitles: Off', 1800);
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

        const topVideoInfo = controls.querySelector('.top-video-info');
        const topRightGroup = controls.querySelector('.top-right-group');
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
        const mobileStatsPill = controls.querySelector('.mobile-stats-pill');

        const mobileDescOverlay = controls.querySelector('.mobile-desc-overlay');
        const mobileDescBackdrop = controls.querySelector('.mobile-desc-backdrop');
        const mobileDescPanel = controls.querySelector('.mobile-desc-panel');
        const mobileDescGrabber = controls.querySelector('.mobile-desc-grabber-area');
        const mobileDescHeader = controls.querySelector('.mobile-desc-header');
        const mobileDescClose = controls.querySelector('.mobile-desc-close');
        const mobileDescBody = controls.querySelector('.mobile-desc-body');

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
        const endFsBtn = endOverlay.querySelector('.mobile-end-fs-btn');
        const linkBtn = controls.querySelector('.link-btn');
        const moreVideosBtn = controls.querySelector('.more-videos-pill');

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
                const remain = Math.max(0, sleepEndTime - Date.now());
                sleepValueEl.innerText = formatCountdownText(remain);
            }
        }

        function setSleepTimer(val, silent = false) {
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
            sleepEndTime = Date.now() + mins * 60 * 1000;
            updateSleepUI();
            if (!silent) showToast(`Sleep timer set for ${mins} min`, 2000);

            sleepTickInterval = setInterval(() => {
                if (sleepMode !== 'timer') {
                    clearInterval(sleepTickInterval);
                    sleepTickInterval = null;
                    return;
                }
                const remain = sleepEndTime - Date.now();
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
                autoplayTrack.style.background = isAutoplayEnabled ? '#ffffff' : 'rgba(255, 255, 255, 0.26)';
            }
            if (autoplayThumb) {
                autoplayThumb.style.background = isAutoplayEnabled ? '#0f0f0f' : '#ffffff';
                autoplayThumb.style.transform = isAutoplayEnabled ? 'translateX(16px)' : 'translateX(0px)';
            }
            if (autoplaySvg) {
                autoplaySvg.setAttribute('fill', isAutoplayEnabled ? '#ffffff' : '#0f0f0f');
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

        const ambientController = (function createAmbientController() {
            if (!isMobileMode || !ambientCanvas || !ambientLayer) {
                return {
                    toggle() {},
                    apply() {},
                    pause() {},
                    start() {},
                    sync() {},
                    syncBounds() {},
                    drawOnce() {},
                    hide() {}
                };
            }

            const ambientConfig = {
                internalWidth: 12,
                internalHeight: 7,
                interval: 400
            };

            ambientCanvas.width = ambientConfig.internalWidth;
            ambientCanvas.height = ambientConfig.internalHeight;

            const ambientCtx = ambientCanvas.getContext('2d', {
                alpha: false,
                willReadFrequently: false
            });

            if (ambientCtx) {
                ambientCtx.imageSmoothingEnabled = true;
                ambientCtx.fillStyle = '#000000';
                ambientCtx.fillRect(0, 0, ambientConfig.internalWidth, ambientConfig.internalHeight);
                ambientCtx.globalAlpha = 0.28;
            }

            const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            let ambientEnabled = initialAmbientEnabled;
            let isVisible = true;
            let hasAmbientSpace = false;
            let running = false;
            let drawTimer = 0;
            let ambientSyncInterval = 0;
            let frameAlphaSettled = false;

            const canRun = () =>
                ambientEnabled &&
                hasAmbientSpace &&
                videoZoomScale <= 1.04 &&
                !prefersReducedMotion &&
                isVisible &&
                !document.hidden &&
                !video.paused &&
                !video.ended &&
                !video.seeking &&
                !isSwitchingQuality &&
                video.readyState >= 2 &&
                video.videoWidth > 0 &&
                video.videoHeight > 0 &&
                video.style.display !== 'none';

            function clearCanvas() {
                if (!ambientCtx) return;
                const prevAlpha = ambientCtx.globalAlpha;
                ambientCtx.globalAlpha = 1;
                ambientCtx.fillStyle = '#000000';
                ambientCtx.fillRect(0, 0, ambientConfig.internalWidth, ambientConfig.internalHeight);
                ambientCtx.globalAlpha = prevAlpha;
            }

            function drawFrame(overrideAlpha) {
                if (!ambientCtx || !ambientEnabled || !hasAmbientSpace || videoZoomScale > 1.04 || video.seeking || isSwitchingQuality || video.readyState < 2 || !video.videoWidth || !video.videoHeight || video.style.display === 'none') return;
                const prevAlpha = ambientCtx.globalAlpha;
                if (typeof overrideAlpha === 'number') {
                    ambientCtx.globalAlpha = overrideAlpha;
                }
                try {
                    ambientCtx.drawImage(video, 0, 0, ambientConfig.internalWidth, ambientConfig.internalHeight);
                } catch (err) {}
                if (typeof overrideAlpha === 'number') {
                    ambientCtx.globalAlpha = prevAlpha;
                }
            }

            function drawPause() {
                running = false;
                if (drawTimer) {
                    clearInterval(drawTimer);
                    drawTimer = 0;
                }
            }

            function drawStart() {
                if (!ambientCtx || running || !canRun()) return;
                running = true;
                drawFrame();
                drawTimer = setInterval(() => {
                    if (!running || !canRun()) {
                        drawPause();
                        return;
                    }
                    drawFrame();
                }, ambientConfig.interval);
            }

            function syncBounds() {
                const wW = wrapper.clientWidth || 0;
                const wH = wrapper.clientHeight || 0;
                if (!wW || !wH) return;

                const fs = isInFullscreen();
                const isVertical = wH > wW;
                const cand = getActiveCandidate();
                const vW = video.videoWidth || (cand && cand.width) || 16;
                const vH = video.videoHeight || (cand && cand.height) || 9;
                const videoRatio = (vW > 0 && vH > 0) ? (vW / vH) : (16 / 9);

                let fitW = wW;
                let fitH = wH;

                if (fs && isVertical) {
                    const minVertGap = Math.round(Math.max(20, Math.min(56, wH * 0.05)));
                    const minSideGap = videoRatio < 1 ? Math.round(Math.max(8, Math.min(28, wW * 0.03))) : 0;
                    const availW = Math.max(1, wW - minSideGap * 2);
                    const availH = Math.max(1, wH - minVertGap * 2);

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
                    const availW = Math.max(1, wW - minSideGap * 2);
                    const availH = Math.max(1, wH - minVertGap * 2);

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
                    const availW = Math.max(1, wW - sideLine * 2);
                    const availH = Math.max(1, wH - vertLine * 2);

                    if (availW / availH > videoRatio) {
                        fitH = availH;
                        fitW = Math.round(fitH * videoRatio);
                    } else {
                        fitW = availW;
                        fitH = Math.round(fitW / videoRatio);
                    }
                }

                video.style.left = '50%';
                video.style.top = '50%';
                applyVideoTransform();
                video.style.width = fitW + 'px';
                video.style.height = fitH + 'px';
                video.style.maxWidth = 'none';
                video.style.minHeight = '0';
                video.style.objectFit = 'contain';

                hasAmbientSpace = (wW - fitW > 2) || (wH - fitH > 2);

                if (!ambientLayer) return;
                if (!ambientEnabled || !hasAmbientSpace || videoZoomScale > 1.04 || video.style.display === 'none') {
                    ambientLayer.style.display = 'none';
                    drawPause();
                    return;
                }

                ambientLayer.style.clipPath = 'none';
                ambientLayer.style.display = 'block';
                if (video.readyState >= 2 && !video.seeking) {
                    drawFrame(frameAlphaSettled ? 0.55 : 0.85);
                }
                drawStart();
            }

            function updateDimensions() {
                if (video.videoWidth && video.videoHeight) {
                    const ratio = video.videoWidth / video.videoHeight;
                    if (Number.isFinite(ratio) && ratio > 0) {
                        const nextH = Math.max(6, Math.min(24, Math.round(ambientConfig.internalWidth / ratio)));
                        if (nextH !== ambientConfig.internalHeight) {
                            ambientConfig.internalHeight = nextH;
                            ambientCanvas.height = nextH;
                            clearCanvas();
                        }
                    }
                }
                if (ambientCtx) {
                    ambientCtx.imageSmoothingEnabled = true;
                    ambientCtx.globalAlpha = 0.28;
                    frameAlphaSettled = true;
                }
                syncBounds();
            }

            function applyState() {
                if (ambientValueEl) {
                    ambientValueEl.innerText = ambientEnabled ? 'On' : 'Off';
                }
                syncBounds();
                if (!ambientEnabled || video.style.display === 'none') {
                    ambientLayer.style.display = 'none';
                    drawPause();
                    clearCanvas();
                }
            }

            function syncFromStorage() {
                const stored = readAmbientPref();
                if (stored !== ambientEnabled) {
                    ambientEnabled = stored;
                    applyState();
                }
            }

            let observer = null;
            if ('IntersectionObserver' in window) {
                observer = new IntersectionObserver((entries) => {
                    isVisible = Boolean(entries[0] && entries[0].isIntersecting);
                    if (isVisible && canRun()) {
                        drawStart();
                    } else {
                        drawPause();
                    }
                }, { threshold: 0 });
                observer.observe(video);
            }

            video.addEventListener('loadedmetadata', updateDimensions, { passive: true });
            video.addEventListener('resize', updateDimensions, { passive: true });
            video.addEventListener('loadeddata', () => {
                syncBounds();
                if (ambientEnabled && hasAmbientSpace) drawFrame(0.85);
            }, { passive: true });
            video.addEventListener('play', () => {
                syncBounds();
                drawStart();
            }, { passive: true });
            video.addEventListener('playing', () => {
                syncBounds();
                if (ambientEnabled && hasAmbientSpace) {
                    drawFrame(0.45);
                    drawStart();
                }
            }, { passive: true });
            video.addEventListener('pause', drawPause, { passive: true });
            video.addEventListener('ended', drawPause, { passive: true });
            video.addEventListener('seeked', () => {
                if (ambientEnabled && hasAmbientSpace) {
                    drawFrame(0.85);
                    drawStart();
                }
            }, { passive: true });

            const onResize = () => {
                requestAnimationFrame(syncBounds);
            };
            window.addEventListener('resize', onResize, { passive: true });
            window.addEventListener('orientationchange', onResize, { passive: true });

            const onVisibility = () => {
                if (document.hidden) {
                    drawPause();
                } else {
                    syncFromStorage();
                    requestAnimationFrame(() => {
                        syncBounds();
                        drawStart();
                    });
                }
            };
            document.addEventListener('visibilitychange', onVisibility, { passive: true });
            window.addEventListener('storage', syncFromStorage);
            ambientSyncInterval = setInterval(syncFromStorage, 2000);

            const cleanup = () => {
                drawPause();
                clearInterval(ambientSyncInterval);
                if (observer) observer.disconnect();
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
                pause: drawPause,
                start: drawStart,
                sync: syncFromStorage,
                syncBounds,
                drawOnce() {
                    if (ambientEnabled && hasAmbientSpace) drawFrame(0.85);
                },
                hide() {
                    hasAmbientSpace = false;
                    ambientLayer.style.display = 'none';
                    drawPause();
                    clearCanvas();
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

        function isInPiP() {
            return Boolean(
                document.pictureInPictureElement === video ||
                video.webkitPresentationMode === 'picture-in-picture'
            );
        }

        function isEffectivelyHidden() {
            return Boolean(sync.hidden && !isInPiP());
        }

        function canPlayBackgroundAudioOnly() {
            return Boolean(isDualPlaying && isEffectivelyHidden() && sync.bgAudioAllowed);
        }

        function getPrimaryMedia() {
            return isDualPlaying ? audio : video;
        }

        function getTargetPlaybackRate() {
            return isHolding2x ? 2 : currentPlaybackRate;
        }

        function getDuration() {
            const aDur = isDualPlaying && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
            const vDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
            const liveDur = (vDur && aDur) ? Math.max(vDur, aDur) : (vDur || aDur);
            if (liveDur > 0) {
                lastKnownDuration = liveDur;
                return liveDur;
            }
            return lastKnownDuration > 0 ? lastKnownDuration : 0;
        }

        function isLongVideo() {
            const dur = getDuration();
            return Boolean(dur && Number.isFinite(dur) && dur >= syncCfg.longVideoThresholdSec);
        }

        function isUltraLongVideo() {
            const dur = getDuration();
            return Boolean(dur && Number.isFinite(dur) && dur >= syncCfg.ultraLongVideoThresholdSec);
        }

        function isHighResVideo() {
            const cand = getActiveCandidate();
            const vw = video.videoWidth || (cand && cand.width) || 0;
            const vh = video.videoHeight || (cand && cand.height) || 0;
            return vw >= 1920 || vh >= 1080 || (cand && cand.qualityNum >= 1080);
        }

        function isHeavyStream() {
            return isHighResVideo() || isLongVideo();
        }

        function getMinPlayBuffer() {
            if (isHighResVideo()) return syncCfg.highResMinPlayBuffer;
            if (!sync.hasStartedPlayback && !sync.buffering) return syncCfg.minPlayBuffer;
            if (isUltraLongVideo()) return syncCfg.ultraLongMinPlayBuffer;
            if (isLongVideo()) return syncCfg.longMinPlayBuffer;
            return syncCfg.minPlayBuffer;
        }

        function getMinResumeBuffer() {
            if (isUltraLongVideo()) return syncCfg.ultraLongMinResumeBuffer;
            if (isHighResVideo()) return syncCfg.highResMinResumeBuffer;
            if (isLongVideo()) return syncCfg.longMinResumeBuffer;
            return syncCfg.minResumeBuffer;
        }

        function getRequiredAudioBuffer(baseLead) {
            return Math.min(baseLead, 0.65);
        }

        function getSeekTimeout() {
            if (isHighResVideo()) return syncCfg.highResSeekTimeoutMs;
            if (isLongVideo()) return syncCfg.longSeekTimeoutMs;
            return syncCfg.seekTimeoutMs;
        }

        function isTabWaking() {
            return Date.now() < sync.tabWakeUntil;
        }

        function isLiveSnapping() {
            return Date.now() < sync.liveSnapUntil;
        }

        function isInPlayGrace() {
            return Date.now() < sync.playGraceUntil;
        }

        function isStreamNearItsEnd(media) {
            if (!media) return false;
            return Boolean(media.ended || bufferMonitor.isNearEnd(media, media.currentTime || 0, lastKnownDuration));
        }

        function isPlaybackCompleted() {
            if (sync.userSeeking) return false;
            if (!isDualPlaying) return Boolean(video.ended);
            if (canPlayBackgroundAudioOnly()) return Boolean(audio.ended);
            return Boolean(video.ended && audio.ended);
        }

        function canAcceptLiveAudioAdvance(aCur) {
            if (typeof aCur !== 'number' || isNaN(aCur) || !isFinite(aCur) || aCur <= 0.02) return false;
            if (sync.userSeeking || audio.seeking) return false;
            const sinceSeekMs = Date.now() - sync.lastSeekAt;
            if (sinceSeekMs < 2000) {
                const curRate = Math.max(1, getTargetPlaybackRate() || 1);
                const maxAllowed = ((sinceSeekMs / 1000) * curRate * 2.0) + 2.0;
                if (aCur < sync.seekTarget - 0.5 || aCur > sync.seekTarget + maxAllowed) {
                    return false;
                }
            }
            if (aCur < sync.savedMasterTime - 0.05) return false;
            return true;
        }

        function getMasterAnchorTime() {
            if (sync.userSeeking) return sync.seekTarget;
            if (!isDualPlaying) {
                const vT = Number.isFinite(video.currentTime) ? video.currentTime : 0;
                if (vT > 0) sync.savedMasterTime = vT;
                return vT > 0 ? vT : sync.savedMasterTime;
            }
            const aCur = audio.currentTime;
            const vCur = video.currentTime;
            if (audio.ended && !video.ended && !isEffectivelyHidden() && Number.isFinite(vCur)) {
                const tailCur = Math.max(aCur || 0, vCur);
                if (tailCur > sync.savedMasterTime) sync.savedMasterTime = tailCur;
                return tailCur;
            }
            if (Number.isFinite(aCur)) {
                if (!audio.paused || aCur > 0.02) {
                    if (sync.wantPlaying && canAcceptLiveAudioAdvance(aCur)) {
                        sync.savedMasterTime = aCur;
                    }
                    return sync.savedMasterTime;
                }
                if (!audio.seeking && audio.readyState >= 1 && sync.savedMasterTime < 0.25 && Date.now() - sync.lastSeekAt >= 1400) {
                    return aCur;
                }
            }
            if (sync.savedMasterTime > 0.02 || Date.now() - sync.lastSeekAt < 1400) {
                return sync.savedMasterTime;
            }
            return Number.isFinite(aCur) ? aCur : (Number.isFinite(vCur) ? vCur : 0);
        }

        function getCurrentTime() {
            if (isScrubbing && scrubTargetTime !== null) {
                return scrubTargetTime;
            }
            if (sync.userSeeking) return sync.seekTarget;
            if (sync.buffering && sync.frozenDisplayTime >= 0 && sync.bufferStartTime > 0) {
                return sync.frozenDisplayTime;
            }
            return getMasterAnchorTime();
        }

        function getTotalBufferedDuration(el) {
            if (!el) return 0;
            let total = 0;
            try {
                for (let i = 0; i < el.buffered.length; i++) {
                    total += Math.max(0, el.buffered.end(i) - el.buffered.start(i));
                }
            } catch (err) {}
            return total;
        }

        function getActiveBufferedRange(el) {
            if (!el) return { start: 0, end: 0 };
            const cur = el.currentTime || 0;
            try {
                for (let i = 0; i < el.buffered.length; i++) {
                    const s = el.buffered.start(i);
                    const e = el.buffered.end(i);
                    if (s <= cur + 0.5 && e >= cur - 0.25) {
                        return { start: s, end: e };
                    }
                }
                if (el.buffered.length > 0) {
                    const idx = el.buffered.length - 1;
                    return { start: el.buffered.start(idx), end: el.buffered.end(idx) };
                }
            } catch (err) {}
            return { start: 0, end: 0 };
        }

        function getCalibratedVideoClock(vCur, aCur, activeRate, now) {
            if (!isDualPlaying || isEffectivelyHidden()) return aCur;
            if (Math.abs(vCur - sync.lastRawVSample) > 0.0001) {
                sync.lastRawVSample = vCur;
                sync.lastRawVSampleAt = now;
            }
            let vInterp = vCur;
            if (sync.wantPlaying && !sync.buffering && !sync.userSeeking && !video.paused && !audio.paused && !video.seeking && !audio.seeking) {
                const frameStep = sync.lastRawVSampleAt > 0 ? Math.max(0, Math.min(0.042, ((now - sync.lastRawVSampleAt) / 1000) * activeRate)) : 0;
                vInterp = vCur + frameStep;
            }
            const rawDelta = vInterp - aCur;
            const maxBand = 0.024 * activeRate;
            if (Math.abs(rawDelta - sync.avPipelineBias) > maxBand) {
                if (rawDelta > sync.avPipelineBias) {
                    sync.avPipelineBias = rawDelta - maxBand;
                } else {
                    sync.avPipelineBias = rawDelta + maxBand;
                }
            } else {
                sync.avPipelineBias = sync.avPipelineBias * 0.9 + rawDelta * 0.1;
            }
            return vInterp - sync.avPipelineBias;
        }

        function updateSyncTelemetry() {
            const now = Date.now();
            const vCur = video.currentTime || 0;
            const aCur = isDualPlaying ? (audio.currentTime || 0) : vCur;
            const hiddenEff = isEffectivelyHidden();
            const activeRate = Math.max(1, getTargetPlaybackRate());
            const vCal = getCalibratedVideoClock(vCur, aCur, activeRate, now);
            const rawDiff = (!isDualPlaying || hiddenEff) ? 0 : Math.abs(vCur - aCur) / activeRate;
            const calDiff = (!isDualPlaying || hiddenEff) ? 0 : Math.abs(vCal - aCur) / activeRate;
            const dSec = rawDiff > 0.05 ? rawDiff : Math.min(0.028, calDiff);

            SyncLevel.videoTime = Number(vCur.toFixed(3));
            SyncLevel.audioTime = Number(aCur.toFixed(3));
            SyncLevel.videoReadyState = video.readyState;
            SyncLevel.audioReadyState = isDualPlaying ? audio.readyState : video.readyState;
            SyncLevel.videoBufferAhead = Number(bufferMonitor.ahead(video, vCur).toFixed(2));
            SyncLevel.audioBufferAhead = Number((isDualPlaying ? bufferMonitor.ahead(audio, aCur) : bufferMonitor.ahead(video, vCur)).toFixed(2));
            SyncLevel.driftSeconds = Number(dSec.toFixed(4));
            SyncLevel.driftMs = Math.round(dSec * 1000);
            SyncLevel.buffering = Boolean(sync.buffering);
            SyncLevel.longVideoMode = isLongVideo();
            SyncLevel.highResMode = isHighResVideo();
            SyncLevel.synced = (!isDualPlaying || hiddenEff) ? true : (dSec <= 0.03);
            if (sync.userSeeking) {
                SyncLevel.status = 'seeking';
            } else if (sync.buffering) {
                SyncLevel.status = 'buffering-locked';
            } else if (!sync.wantPlaying) {
                SyncLevel.status = 'paused';
            } else if (!isDualPlaying) {
                SyncLevel.status = 'muxed-single-stream';
            } else if (hiddenEff) {
                SyncLevel.status = 'background-audio';
            } else {
                SyncLevel.status = SyncLevel.synced ? 'playing-synced' : 'correcting-drift';
            }
        }

        function stopBackgroundVideoWarming(forceMetadata) {
            sync.bgWarmingVideo = false;
            sync.bgShadowSeeking = false;
            sync.bgWarmStartAt = 0;
            if (forceMetadata && isEffectivelyHidden() && (sync.bgAudioAllowed || !sync.wantPlaying)) {
                video.preload = 'metadata';
            }
        }

        function clearWatchdog() {
            if (!sync.watchdogTimer) return;
            clearTimeout(sync.watchdogTimer);
            sync.watchdogTimer = 0;
        }

        function clearPendingWait() {
            if (sync.cancelSeekWait) {
                const cancel = sync.cancelSeekWait;
                sync.cancelSeekWait = null;
                cancel();
            }
        }

        function cancelVideoHold() {
            sync.holdingVideoForSync = false;
            if (sync.holdTimer) {
                clearTimeout(sync.holdTimer);
                sync.holdTimer = 0;
            }
        }

        function cancelWakeSync() {
            sync.wakeSyncing = false;
            if (sync.cancelWakeSync) {
                const cancel = sync.cancelWakeSync;
                sync.cancelWakeSync = null;
                cancel();
            }
        }

        function clearWakeFrameCheck() {
            if (sync.wakeFrameTimer) {
                clearTimeout(sync.wakeFrameTimer);
                sync.wakeFrameTimer = 0;
            }
        }

        function setVideoTimeInternally(seconds) {
            const dur = getDuration() || 0;
            let dest = Math.max(0, Number(seconds) || 0);
            if (dur > 0 && Number.isFinite(dur) && dest > dur) {
                dest = Math.max(0, dur - 0.05);
            }
            sync.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            try { video.currentTime = dest; } catch (_) {}
        }

        function setAudioTimeInternally(seconds) {
            const dur = getDuration() || 0;
            let dest = Math.max(0, Number(seconds) || 0);
            if (dur > 0 && Number.isFinite(dur) && dest > dur) {
                dest = Math.max(0, dur - 0.05);
            }
            sync.savedMasterTime = dest;
            try { audio.currentTime = dest; } catch (_) {}
        }

        function isVideoReadyForBackground(targetTime) {
            if (!isDualPlaying) return true;
            if (video.error || video.seeking) return false;
            if (video.ended) return true;
            if (video.readyState < 2 || !video.buffered || video.buffered.length === 0) return false;
            const vCur = video.currentTime || 0;
            const checkTime = targetTime !== undefined ? targetTime : (sync.userSeeking ? sync.seekTarget : getMasterAnchorTime());
            if (bufferMonitor.isNearEnd(video, checkTime, lastKnownDuration)) {
                return Math.abs(vCur - checkTime) <= 0.5 || bufferMonitor.isTimeBuffered(video, checkTime, 0.05);
            }
            if (video.readyState < 3) return false;
            const neededLead = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
            return bufferMonitor.aheadAt(video, checkTime) >= neededLead;
        }

        function getBackgroundBufferPolicy() {
            if (!isDualPlaying || video.error) return null;
            const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (navConn && (navConn.saveData || navConn.effectiveType === 'slow-2g' || navConn.effectiveType === '2g')) {
                return null;
            }
            const cand = getActiveCandidate();
            const vw = video.videoWidth || (cand && cand.width) || 0;
            const vh = video.videoHeight || (cand && cand.height) || 0;
            const is4K = vw >= 3840 || vh >= 2160;
            const is1440 = !is4K && (vw >= 2560 || vh >= 1440);
            const is1080 = !is4K && !is1440 && (vw >= 1920 || vh >= 1080);
            const rate = Math.max(0.5, Math.min(2, getTargetPlaybackRate() || 1));
            return {
                triggerLead: (is4K || is1440 ? 2.2 : 2.6) * rate,
                stopLead: (is4K || is1440 ? 4.2 : (is1080 ? 5.0 : 5.8)) * rate,
                cooldownMs: is4K || is1440 ? 2800 : (is1080 ? 2400 : 2000),
                maxWarmMs: is4K || is1440 ? 4500 : 5000,
                rate
            };
        }

        function maintainHiddenVideoBuffer(now, forceCheck) {
            if (!isDualPlaying || !isEffectivelyHidden()) {
                if (sync.bgWarmingVideo || sync.bgShadowSeeking) stopBackgroundVideoWarming(false);
                return;
            }
            if (!sync.bgAudioAllowed) return;
            if (!forceCheck && now - sync.lastBgBufferCheckAt < 350) return;
            sync.lastBgBufferCheckAt = now;

            if (!sync.wantPlaying || sync.userSeeking || audio.seeking || audio.ended || isPlaybackCompleted() || sync.launchingPlay) {
                stopBackgroundVideoWarming(true);
                return;
            }

            const policy = getBackgroundBufferPolicy();
            if (!policy) {
                stopBackgroundVideoWarming(true);
                return;
            }

            if (audio.paused || sync.audioStarting) {
                const startAnchor = getMasterAnchorTime() || 0;
                if (video.readyState < 3 || bufferMonitor.aheadAt(video, startAnchor) < Math.min(policy.stopLead, getMinResumeBuffer() + 0.5)) {
                    if (video.preload !== 'auto') video.preload = 'auto';
                } else {
                    stopBackgroundVideoWarming(true);
                }
                return;
            }

            const liveAudio = audio.currentTime || 0;
            const dur = getDuration() || 0;
            if (isStreamNearItsEnd(audio) || (dur > 0 && dur - liveAudio <= 2.5)) {
                stopBackgroundVideoWarming(true);
                return;
            }

            const vAheadAtAudio = bufferMonitor.aheadAt(video, liveAudio);
            if (sync.bgWarmingVideo) {
                const warmElapsed = now - sync.bgWarmStartAt;
                const vWarmCur = video.currentTime || 0;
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
                    sync.bgWarmStartAt = now;
                    if (video.preload !== 'auto') video.preload = 'auto';
                    if (Math.abs(liveAudio - vWarmCur) > 1.0) {
                        let reDest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
                        if (dur > 0 && reDest >= dur - 0.5) reDest = Math.max(0, dur - 0.5);
                        sync.lastBgNudgeAt = now;
                        sync.bgShadowSeeking = true;
                        setVideoTimeInternally(reDest);
                    }
                }
                return;
            }

            const vCur = video.currentTime || 0;
            if (vAheadAtAudio >= policy.triggerLead) {
                if (video.preload !== 'metadata') video.preload = 'metadata';
                if ((liveAudio - vCur >= 3.5 || vCur - liveAudio > 1.5) && vAheadAtAudio >= policy.triggerLead + 0.6 && (now - sync.lastBgNudgeAt) >= 2500) {
                    let pinDest = liveAudio + Math.min(0.35, 0.15 * policy.rate);
                    if (dur > 0 && pinDest >= dur - 0.5) pinDest = Math.max(0, dur - 0.5);
                    sync.lastBgNudgeAt = now;
                    sync.bgShadowSeeking = true;
                    setVideoTimeInternally(pinDest);
                }
                return;
            }

            if (video.seeking && (now - sync.lastBgNudgeAt) < policy.cooldownMs) return;
            if ((now - sync.lastBgNudgeAt) < policy.cooldownMs && vAheadAtAudio >= 0.8) return;

            let dest = liveAudio + Math.min(0.6, 0.25 * policy.rate);
            if (dur > 0 && dest >= dur - 0.5) dest = Math.max(0, dur - 0.5);

            sync.lastBgNudgeAt = now;
            sync.bgWarmingVideo = true;
            sync.bgWarmStartAt = now;
            video.preload = 'auto';
            internalPauseElement(video);
            if (Math.abs((video.currentTime || 0) - dest) > 0.15) {
                sync.bgShadowSeeking = true;
                setVideoTimeInternally(dest);
            }
        }

        function alignStreamsWhilePaused() {
            if (!isDualPlaying || sync.wantPlaying || sync.userSeeking || hasTriggeredEnd) return;
            const aAfterPause = audio.currentTime || 0;
            const aAccept = canAcceptLiveAudioAdvance(aAfterPause) || (aAfterPause > sync.savedMasterTime && aAfterPause <= sync.savedMasterTime + 5.0);
            const aPausedTime = (audio.readyState >= 1 && !audio.seeking && aAccept) ? aAfterPause : sync.savedMasterTime;
            if (aPausedTime >= 0) {
                sync.savedMasterTime = aPausedTime;
                const vPausedTime = video.currentTime || 0;
                if (!isEffectivelyHidden() && video.readyState >= 1 && !video.seeking) {
                    const vPauseDiff = Math.abs(vPausedTime - aPausedTime);
                    if (vPauseDiff > 0.006 && vPauseDiff <= 0.25 && vPausedTime >= 0 && bufferMonitor.isTimeBuffered(audio, vPausedTime, 0.1)) {
                        sync.savedMasterTime = vPausedTime;
                        setAudioTimeInternally(vPausedTime);
                    } else if (vPauseDiff > 0.04) {
                        setVideoTimeInternally(aPausedTime);
                    }
                }
            }
        }

        function freezeBothStreams(options = {}) {
            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPendingWait();
            sync.sequence++;
            sync.launchingPlay = false;
            sync.audioStarting = false;
            sync.liveSnapUntil = 0;
            sync.tabWakeUntil = 0;
            sync.playGraceUntil = 0;
            sync.steadyPlaybackSince = 0;
            sync.vStallMs = 0;
            sync.aStallMs = 0;
            sync.endStallSince = 0;
            sync.severeDriftSince = 0;
            sync.starveTicks = 0;

            if (isDualPlaying) {
                const aCur = audio.currentTime;
                if (!hasTriggeredEnd && canAcceptLiveAudioAdvance(aCur)) {
                    sync.savedMasterTime = aCur;
                }
            } else {
                const vCur = video.currentTime;
                if (Number.isFinite(vCur) && vCur > 0) sync.savedMasterTime = vCur;
            }

            const baseRate = getTargetPlaybackRate();
            if (Math.abs(video.playbackRate - baseRate) > 0.001) video.playbackRate = baseRate;
            if (isDualPlaying && Math.abs(audio.playbackRate - baseRate) > 0.001) audio.playbackRate = baseRate;

            internalPauseElement(video);
            if (isDualPlaying) {
                internalPauseElement(audio);
            }

            if (options.alignToAnchor) {
                alignStreamsWhilePaused();
            }
        }

        function seekVideoAndWait(targetSeconds, callback) {
            clearWatchdog();
            clearPendingWait();
            const dest = Math.max(0, Number(targetSeconds) || 0);
            setVideoTimeInternally(dest);
            sync.cancelSeekWait = onSeekSettled(video, () => {
                sync.cancelSeekWait = null;
                callback();
            }, getSeekTimeout(), dest, lastKnownDuration);
        }

        function seekAudioAndWait(targetSeconds, callback) {
            clearWatchdog();
            clearPendingWait();
            const dest = Math.max(0, Number(targetSeconds) || 0);
            setAudioTimeInternally(dest);
            sync.cancelSeekWait = onSeekSettled(audio, () => {
                sync.cancelSeekWait = null;
                callback();
            }, getSeekTimeout(), dest, lastKnownDuration);
        }

        function verifyPostWakeFramePaint() {
            clearWakeFrameCheck();
            if (!isDualPlaying || isEffectivelyHidden() || !sync.wantPlaying || sync.userSeeking || sync.buffering || sync.holdingVideoForSync || sync.wakeSyncing) return;
            const checkSeq = sync.sequence;
            const vStart = video.currentTime || 0;
            sync.wakeFrameTimer = setTimeout(() => {
                sync.wakeFrameTimer = 0;
                if (checkSeq !== sync.sequence || isEffectivelyHidden() || !sync.wantPlaying || sync.userSeeking || sync.buffering || sync.holdingVideoForSync || sync.launchingPlay || sync.wakeSyncing || audio.paused || video.seeking || isStreamNearItsEnd(video)) {
                    return;
                }
                if (video.paused && !video.ended && video.readyState >= 2) {
                    safePlay(video);
                } else if (!video.paused && !video.ended && Math.abs((video.currentTime || 0) - vStart) < 0.001 && Math.abs((audio.currentTime || 0) - (video.currentTime || 0)) > 0.14 * getTargetPlaybackRate()) {
                    resyncVideoToLiveAudioOnWake(0);
                }
            }, 260);
        }

        function scheduleWakeHoldResume(deltaSec, baseRate) {
            const holdMs = Math.max(8, Math.min(350, Math.round(((deltaSec / baseRate) * 1000) - 10)));
            cancelVideoHold();
            sync.holdingVideoForSync = true;
            sync.tabWakeUntil = Date.now() + holdMs + 250;
            setBuffering(false);
            const holdSeq = sync.sequence;
            sync.holdTimer = setTimeout(() => {
                sync.holdTimer = 0;
                if (holdSeq !== sync.sequence || !sync.holdingVideoForSync) return;
                sync.holdingVideoForSync = false;
                sync.tabWakeUntil = 0;
                sync.liveSnapUntil = 0;
                if (!sync.wantPlaying || isEffectivelyHidden() || sync.userSeeking || sync.buffering) {
                    return;
                }
                if (isPlaybackCompleted() || audio.ended) {
                    onEndedHandler();
                    return;
                }
                const resumeNow = Date.now();
                const vRes = video.currentTime || 0;
                const aRes = audio.currentTime || 0;
                markFrameStatsUnsteady(1400);
                sync.playGraceUntil = resumeNow + 500;
                sync.steadyPlaybackSince = resumeNow + 1200;
                sync.lastCorrectionAt = resumeNow;
                sync.lastRawVSample = vRes;
                sync.lastRawVSampleAt = resumeNow;
                sync.avPipelineBias = vRes - aRes;
                if (video.paused && !video.ended) {
                    safePlay(video);
                }
                verifyPostWakeFramePaint();
            }, holdMs);
        }

        function resyncVideoToLiveAudioOnWake(attempt = 0, prevSeekSec = null) {
            cancelWakeSync();
            clearWakeFrameCheck();
            if (!isDualPlaying || !sync.wantPlaying || isEffectivelyHidden() || sync.userSeeking || isRetrying || isPlaybackCompleted()) {
                return;
            }
            if (audio.ended) {
                onEndedHandler();
                return;
            }
            if (audio.paused || sync.audioStarting || audio.seeking || audio.readyState < 2) {
                syncPlaybackState();
                return;
            }

            const aNow = audio.currentTime || 0;
            const vNow = video.currentTime || 0;
            const baseRate = getTargetPlaybackRate();
            const dur = getDuration() || 0;
            const minWakeBuf = isStreamNearItsEnd(video) ? 0 : Math.min(0.25, getMinPlayBuffer());

            if (Math.abs(vNow - aNow) <= 0.05 * baseRate && video.readyState >= 2 && !video.seeking && bufferMonitor.ahead(video, vNow) >= minWakeBuf) {
                sync.lastHiddenDurationMs = 0;
                sync.tabWakeUntil = 0;
                sync.liveSnapUntil = 0;
                markFrameStatsUnsteady(1400);
                sync.playGraceUntil = Date.now() + 450;
                sync.steadyPlaybackSince = Date.now() + 1200;
                sync.lastCorrectionAt = Date.now();
                sync.lastRawVSample = vNow;
                sync.lastRawVSampleAt = Date.now();
                sync.avPipelineBias = vNow - aNow;
                setBuffering(false);
                video.style.opacity = '1';
                if (video.paused && !video.ended) safePlay(video);
                verifyPostWakeFramePaint();
                return;
            }

            if (vNow > aNow + 0.05 * baseRate && vNow - aNow <= 0.35 * baseRate && video.readyState >= 2 && !video.seeking && bufferMonitor.ahead(video, vNow) >= minWakeBuf) {
                sync.lastHiddenDurationMs = 0;
                internalPauseElement(video);
                scheduleWakeHoldResume(vNow - aNow, baseRate);
                return;
            }

            const isColdWake = Boolean(sync.lastHiddenDurationMs > 10000 || sync.lastRawVSample < 0);
            sync.lastHiddenDurationMs = 0;

            const minEst = isHighResVideo() ? (isColdWake ? 0.14 : 0.08) : (isColdWake ? 0.10 : 0.04);
            const baseLead = (typeof prevSeekSec === 'number' && prevSeekSec > 0)
                ? Math.min(0.65, Math.max(minEst, prevSeekSec + 0.05))
                : Math.min(0.38, Math.max(minEst, sync.avgVideoSeekSec + (isColdWake ? 0.045 : 0.025)));
            const leadSec = baseLead * baseRate;
            let dest = aNow + leadSec;
            if (dur > 0 && dest >= dur - 0.06) {
                dest = Math.max(0, dur - 0.06);
            }

            const hasVideoBufferAtDest = bufferMonitor.isTimeBuffered(video, dest, 0.12);
            const hasVideoBufferAtAudio = hasVideoBufferAtDest || bufferMonitor.isTimeBuffered(video, aNow, 0.15);
            if (!hasVideoBufferAtAudio && !isStreamNearItsEnd(video)) {
                sync.tabWakeUntil = 0;
                sync.liveSnapUntil = 0;
                freezeBothStreams();
                setBuffering(true, false);
                seekVideoAndWait(aNow, () => {
                    syncPlaybackState();
                });
                return;
            }
            if (!hasVideoBufferAtDest && !isStreamNearItsEnd(video)) {
                dest = aNow;
            }

            sync.wakeSyncing = true;
            markFrameStatsUnsteady(1600);
            const wakeSeq = sync.sequence;
            const seekStartedAt = Date.now();
            const seekWin = Math.min(1800, getSeekTimeout());
            sync.tabWakeUntil = seekStartedAt + seekWin + 400;
            internalPauseElement(video);
            setVideoTimeInternally(dest);
            setBuffering(false);

            sync.cancelWakeSync = onSeekSettled(video, () => {
                sync.cancelWakeSync = null;
                if (wakeSeq !== sync.sequence) return;
                sync.wakeSyncing = false;
                if (!sync.wantPlaying || isEffectivelyHidden() || sync.userSeeking || isRetrying) return;
                if (isPlaybackCompleted() || audio.ended) {
                    onEndedHandler();
                    return;
                }
                if (audio.paused || audio.seeking) {
                    syncPlaybackState();
                    return;
                }

                const actualSeekSec = (Date.now() - seekStartedAt) / 1000;
                if (actualSeekSec > 0.005 && actualSeekSec < 0.8) {
                    sync.avgVideoSeekSec = Math.max(0.025, Math.min(0.45, sync.avgVideoSeekSec * 0.4 + actualSeekSec * 0.6));
                }

                let aAfter = audio.currentTime || 0;
                const vAfter = video.currentTime || 0;
                let delta = vAfter - aAfter;
                const hasFutureFrames = video.readyState >= 2 && (bufferMonitor.ahead(video, vAfter) >= 0.08 || isStreamNearItsEnd(video));

                if (!hasFutureFrames) {
                    sync.tabWakeUntil = 0;
                    sync.liveSnapUntil = 0;
                    setBuffering(true, false);
                    freezeBothStreams();
                    seekVideoAndWait(aAfter, () => {
                        syncPlaybackState();
                    });
                    return;
                }

                if (delta < -0.055 * baseRate) {
                    const nextLead = Math.min(0.65, Math.max(minEst, actualSeekSec + 0.05)) * baseRate;
                    if (attempt < 1 && actualSeekSec < 0.35 && bufferMonitor.isTimeBuffered(video, aAfter + nextLead, 0.12)) {
                        resyncVideoToLiveAudioOnWake(attempt + 1, actualSeekSec);
                        return;
                    }
                    if (bufferMonitor.isTimeBuffered(audio, vAfter, 0.10)) {
                        setAudioTimeInternally(vAfter);
                        aAfter = vAfter;
                        delta = 0;
                    }
                }

                if (delta > 0.04 * baseRate && delta <= 0.42 * baseRate && !audio.paused && !audio.ended) {
                    scheduleWakeHoldResume(delta, baseRate);
                    return;
                }

                sync.tabWakeUntil = 0;
                sync.liveSnapUntil = 0;
                markFrameStatsUnsteady(1400);
                sync.playGraceUntil = Date.now() + 500;
                sync.steadyPlaybackSince = Date.now() + 1200;
                sync.lastCorrectionAt = Date.now();
                sync.lastRawVSample = vAfter;
                sync.lastRawVSampleAt = Date.now();
                sync.avPipelineBias = vAfter - aAfter;
                video.style.opacity = '1';
                if (video.paused && !video.ended) safePlay(video);
                verifyPostWakeFramePaint();
            }, seekWin, dest, lastKnownDuration);
        }

        function armNetworkWatchdog() {
            clearWatchdog();
            sync.watchdogTimer = setTimeout(() => {
                sync.watchdogTimer = 0;
                if (Boolean(document.hidden) !== sync.hidden) {
                    handleTabVisibility();
                }
                if (isRetrying || isScrubbing) return;
                if (!sync.wantPlaying && !sync.userSeeking) return;
                if (sync.wakeSyncing || sync.cancelSeekWait || sync.launchingPlay || sync.audioStarting || sync.holdingVideoForSync) return;

                if (isPlaybackCompleted()) {
                    onEndedHandler();
                    return;
                }

                if (sync.userSeeking) {
                    if ((!canPlayBackgroundAudioOnly() && video.seeking) || (isDualPlaying && audio.seeking)) {
                        armNetworkWatchdog();
                        return;
                    }
                    completeUserSeek();
                    return;
                }

                if (canPlayBackgroundAudioOnly() && sync.wantPlaying) {
                    startLockstepPlayback();
                    if (sync.buffering && sync.wantPlaying) armNetworkWatchdog();
                    return;
                }

                const timeBuf = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
                const needed = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                const neededAudio = getRequiredAudioBuffer(needed);
                const vReady = !isDualPlaying
                    ? bufferMonitor.canPlayCleanly(video, needed, timeBuf, video.currentTime || 0, lastKnownDuration)
                    : (canPlayBackgroundAudioOnly() || (isEffectivelyHidden() ? isVideoReadyForBackground() : bufferMonitor.canPlayCleanly(video, needed, timeBuf, video.currentTime || 0, lastKnownDuration)));
                const aReady = !isDualPlaying || bufferMonitor.canPlayCleanly(audio, neededAudio, timeBuf, audio.currentTime || 0, lastKnownDuration);

                if (vReady && aReady) {
                    if (isDualPlaying && isEffectivelyHidden()) {
                        sync.bgAudioAllowed = true;
                    }
                    startLockstepPlayback();
                    return;
                }

                syncPlaybackState();
                if (sync.buffering && sync.wantPlaying) armNetworkWatchdog();
            }, syncCfg.watchdogMs);
        }

        function startLockstepPlayback() {
            if (!sync.wantPlaying || sync.userSeeking || isRetrying || isScrubbing) return;
            if (sync.launchingPlay || sync.audioStarting || sync.holdingVideoForSync || sync.wakeSyncing || sync.cancelSeekWait) return;

            if (isPlaybackCompleted()) {
                onEndedHandler();
                return;
            }

            const baseRate = getTargetPlaybackRate();
            if (Math.abs(video.playbackRate - baseRate) > 0.001) video.playbackRate = baseRate;
            if (isDualPlaying && Math.abs(audio.playbackRate - baseRate) > 0.001) audio.playbackRate = baseRate;

            if (!isDualPlaying) {
                const timeBufM = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
                const neededM = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                if (!bufferMonitor.canPlayCleanly(video, neededM, timeBufM, video.currentTime || 0, lastKnownDuration)) {
                    setBuffering(true, false);
                    if (video.paused && !video.seeking && video.readyState < 2 && timeBufM > 150) {
                        safePlay(video);
                    }
                    armNetworkWatchdog();
                    return;
                }
                setBuffering(false);
                clearWatchdog();
                video.style.opacity = '1';
                sync.hasStartedPlayback = true;
                sync.steadyPlaybackSince = Date.now() + 1200;
                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                }
                shield.activate();
                if (video.paused && !video.ended) safePlay(video);
                updatePlayPauseUI();
                return;
            }

            if (isEffectivelyHidden() && !sync.bgAudioAllowed) {
                const bgTimeBuf = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
                const bgNeeded = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                const bgNeededAudio = getRequiredAudioBuffer(bgNeeded);
                if (!isVideoReadyForBackground() || !bufferMonitor.canPlayCleanly(audio, bgNeededAudio, bgTimeBuf, audio.currentTime || 0, lastKnownDuration)) {
                    if (video.preload !== 'auto') video.preload = 'auto';
                    setBuffering(true, false);
                    if (!audio.paused || !video.paused) freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }
                sync.bgAudioAllowed = true;
            }

            const currentSeq = ++sync.sequence;
            clearPendingWait();

            if (canPlayBackgroundAudioOnly()) {
                setBuffering(false);
                clearWatchdog();
                internalPauseElement(video);
                if (audio.seeking) {
                    sync.cancelSeekWait = onSeekSettled(audio, () => {
                        sync.cancelSeekWait = null;
                        syncPlaybackState();
                    }, getSeekTimeout(), undefined, lastKnownDuration);
                    return;
                }
                if (audio.paused && !sync.audioStarting && !audio.ended) {
                    sync.audioStarting = true;
                    const pABg = audio.play();
                    if (pABg && typeof pABg.then === 'function') {
                        pABg.then(() => {
                            sync.audioStarting = false;
                            if (currentSeq !== sync.sequence || !sync.wantPlaying || sync.userSeeking) return;
                            sync.hasStartedPlayback = true;
                            hasUnlockedAudioOnGesture = true;
                            updatePlayPauseUI();
                            if (!isEffectivelyHidden()) {
                                resyncVideoToLiveAudioOnWake(0);
                            }
                        }).catch((err) => {
                            sync.audioStarting = false;
                            if (currentSeq !== sync.sequence) return;
                            if (err && err.name === 'NotAllowedError') {
                                handleAutoplayBlocked();
                            } else if (sync.wantPlaying && !sync.userSeeking) {
                                armNetworkWatchdog();
                            }
                        });
                    } else {
                        sync.audioStarting = false;
                    }
                }
                shield.activate();
                return;
            }

            if (!audio.paused && !video.paused && !video.seeking && !audio.seeking) {
                sync.hasStartedPlayback = true;
                video.style.opacity = '1';
                setBuffering(false);
                clearWatchdog();
                shield.activate();
                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                }
                updatePlayPauseUI();
                return;
            }

            if (!audio.paused) {
                resyncVideoToLiveAudioOnWake(0);
                return;
            }

            let masterAnchor = getMasterAnchorTime();
            let aCurNow = audio.currentTime || 0;
            const vCurNow = video.currentTime || 0;

            if (video.seeking || audio.seeking) {
                const waitEl = video.seeking ? video : audio;
                sync.cancelSeekWait = onSeekSettled(waitEl, () => {
                    sync.cancelSeekWait = null;
                    syncPlaybackState();
                }, getSeekTimeout(), undefined, lastKnownDuration);
                return;
            }

            if (audio.paused) {
                if (aCurNow > masterAnchor + 0.05 && aCurNow <= masterAnchor + 2.0) {
                    sync.savedMasterTime = aCurNow;
                    masterAnchor = aCurNow;
                } else if (Math.abs(aCurNow - masterAnchor) > 0.25) {
                    freezeBothStreams();
                    seekAudioAndWait(masterAnchor, () => {
                        syncPlaybackState();
                    });
                    return;
                }
            }

            let vDiffFromAudio = vCurNow - aCurNow;
            if (Math.abs(sync.alignAttemptAnchor - aCurNow) > 0.1) {
                sync.alignAttemptAnchor = aCurNow;
                sync.alignAttemptCount = 0;
            }

            if (Math.abs(vDiffFromAudio) > 0.008 && Math.abs(vDiffFromAudio) <= 0.25 && video.readyState >= 2 && vCurNow >= 0 && bufferMonitor.isTimeBuffered(audio, vCurNow, 0.12)) {
                sync.savedMasterTime = vCurNow;
                setAudioTimeInternally(vCurNow);
                if (audio.seeking) {
                    sync.cancelSeekWait = onSeekSettled(audio, () => {
                        sync.cancelSeekWait = null;
                        syncPlaybackState();
                    }, getSeekTimeout(), vCurNow, lastKnownDuration);
                    return;
                }
                aCurNow = audio.currentTime || 0;
                vDiffFromAudio = vCurNow - aCurNow;
            }

            if (Math.abs(vDiffFromAudio) > syncCfg.maxStartDesyncSec && sync.alignAttemptCount < 1) {
                sync.alignAttemptCount++;
                freezeBothStreams();
                seekVideoAndWait(aCurNow, () => {
                    syncPlaybackState();
                });
                return;
            }

            const timeBuf = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
            const neededLead = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
            const neededAudioLead = getRequiredAudioBuffer(neededLead);
            if (!bufferMonitor.canPlayCleanly(video, neededLead, timeBuf, video.currentTime || 0, lastKnownDuration) ||
                !bufferMonitor.canPlayCleanly(audio, neededAudioLead, timeBuf, audio.currentTime || 0, lastKnownDuration)) {
                setBuffering(true, false);
                if (!audio.paused || !video.paused) freezeBothStreams();
                armNetworkWatchdog();
                return;
            }

            sync.launchingPlay = true;
            sync.audioStarting = true;
            sync.alignAttemptCount = 0;
            markFrameStatsUnsteady(1500);
            sync.playGraceUntil = Date.now() + 550;
            sync.vStallMs = 0;
            sync.aStallMs = 0;
            sync.severeDriftSince = 0;
            setBuffering(false);
            clearWatchdog();

            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }

            const v0 = video.currentTime || 0;
            if (Math.abs((audio.currentTime || 0) - v0) > 0.008 && bufferMonitor.isTimeBuffered(audio, v0, 0.1)) {
                try { audio.currentTime = v0; } catch (_) {}
            }

            video.muted = true;
            video.volume = 0;
            audio.muted = (lastVolume === 0);
            syncAudioFxGates();

            let finished = false;
            let vOk = false;
            let aOk = false;

            const finishLaunchSuccess = () => {
                if (finished) return;
                finished = true;
                clearTimeout(launchTimer);
                if (currentSeq !== sync.sequence) return;
                sync.launchingPlay = false;
                sync.audioStarting = false;

                if (isEffectivelyHidden()) {
                    if (!sync.bgAudioAllowed && !isVideoReadyForBackground()) {
                        freezeBothStreams();
                        setBuffering(true, false);
                        armNetworkWatchdog();
                        return;
                    }
                    sync.bgAudioAllowed = true;
                    internalPauseElement(video);
                    if (audio.paused) {
                        handleAutoplayBlocked();
                        return;
                    }
                } else if (video.paused || audio.paused) {
                    setBuffering(true, false);
                    freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }

                const finishNow = Date.now();
                let vStarted = video.currentTime || 0;
                let aStarted = audio.currentTime || 0;
                const launchDiff = aStarted - vStarted;

                if (!isEffectivelyHidden() && Math.abs(launchDiff) > 0.045 && Math.abs(launchDiff) <= 0.45) {
                    if (launchDiff > 0.045 && bufferMonitor.isTimeBuffered(audio, vStarted, 0.12)) {
                        setAudioTimeInternally(vStarted);
                        aStarted = vStarted;
                    } else if (launchDiff < -0.045) {
                        internalPauseElement(video);
                        scheduleWakeHoldResume(vStarted - aStarted, baseRate);
                    }
                }

                video.style.opacity = '1';
                sync.lastRawVSample = vStarted;
                sync.lastRawVSampleAt = finishNow;
                sync.avPipelineBias = vStarted - aStarted;
                sync.hasStartedPlayback = true;
                hasUnlockedAudioOnGesture = true;
                sync.playGraceUntil = finishNow + 450;
                sync.steadyPlaybackSince = finishNow + 1400;
                markFrameStatsUnsteady(1400);
                setBuffering(false);
                clearWatchdog();
                sync.lastCorrectionAt = 0;
                sync.severeDriftSince = 0;
                sync.vStallMs = 0;
                sync.aStallMs = 0;

                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                }

                shield.activate();
                updatePlayPauseUI();
                updateMediaSessionPosition(true);
            };

            const handleLaunchFailure = (err) => {
                if (finished || currentSeq !== sync.sequence) return;
                const errName = err && err.name;
                finished = true;
                clearTimeout(launchTimer);
                sync.launchingPlay = false;
                sync.audioStarting = false;
                if (errName === 'AbortError') {
                    if (sync.wantPlaying && !sync.userSeeking) {
                        freezeBothStreams();
                        armNetworkWatchdog();
                    }
                    return;
                }
                if (errName === 'NotAllowedError') {
                    handleAutoplayBlocked();
                } else {
                    freezeBothStreams();
                    setBuffering(true, false);
                    armNetworkWatchdog();
                }
            };

            const launchTimer = setTimeout(() => {
                if (!finished && currentSeq === sync.sequence && sync.launchingPlay) {
                    finished = true;
                    sync.launchingPlay = false;
                    sync.audioStarting = false;
                    if (isEffectivelyHidden() && !audio.paused && (sync.bgAudioAllowed || isVideoReadyForBackground())) {
                        sync.bgAudioAllowed = true;
                        internalPauseElement(video);
                        sync.hasStartedPlayback = true;
                        shield.activate();
                        updatePlayPauseUI();
                        return;
                    }
                    freezeBothStreams();
                    syncPlaybackState();
                }
            }, 3200);

            let pV = video.paused ? video.play() : Promise.resolve();
            let pA = audio.paused ? audio.play() : Promise.resolve();
            if (!pV || typeof pV.then !== 'function') pV = Promise.resolve();
            if (!pA || typeof pA.then !== 'function') pA = Promise.resolve();

            pV.then(() => {
                if (finished || currentSeq !== sync.sequence) return;
                vOk = true;
                if (aOk) finishLaunchSuccess();
            }).catch((err) => {
                if (isEffectivelyHidden() && sync.wantPlaying && !sync.userSeeking && (sync.bgAudioAllowed || isVideoReadyForBackground())) {
                    internalPauseElement(video);
                    vOk = true;
                    if (aOk) finishLaunchSuccess();
                    return;
                }
                handleLaunchFailure(err);
            });

            pA.then(() => {
                if (finished || currentSeq !== sync.sequence) return;
                aOk = true;
                if (vOk || (isEffectivelyHidden() && (sync.bgAudioAllowed || isVideoReadyForBackground()))) {
                    finishLaunchSuccess();
                }
            }).catch((err) => {
                handleLaunchFailure(err);
            });
        }

        function syncPlaybackState() {
            if (!sync.syncingState && Boolean(document.hidden) !== sync.hidden) {
                handleTabVisibility();
            }
            if (sync.syncingState || isRetrying || isScrubbing) return;
            const pm = getPrimaryMedia();
            if (!pm.getAttribute('src')) return;

            sync.syncingState = true;
            try {
                if (!sync.wantPlaying) {
                    if (sync.userSeeking) {
                        armNetworkWatchdog();
                        return;
                    }
                    setBuffering(false);
                    clearWatchdog();
                    freezeBothStreams({ alignToAnchor: true });
                    shield.deactivate();
                    checkReadyWhilePaused();
                    return;
                }

                if (sync.videoSeekPending && video.readyState >= 1) {
                    const target = sync.pendingSeekTime;
                    sync.videoSeekPending = false;
                    if (target > 0) setVideoTimeInternally(target);
                }

                if (isDualPlaying && sync.audioSeekPending && audio.readyState >= 1) {
                    const target = sync.pendingSeekTime;
                    sync.audioSeekPending = false;
                    if (target > 0) setAudioTimeInternally(target);
                }

                if (sync.videoSeekPending || sync.audioSeekPending) {
                    setBuffering(true, false);
                    if (isDualPlaying && !audio.paused) internalPauseElement(audio);
                    armNetworkWatchdog();
                    return;
                }

                if (isPlaybackCompleted()) {
                    onEndedHandler();
                    return;
                }

                if (sync.userSeeking) {
                    setBuffering(true, false);
                    if (!video.paused || (isDualPlaying && !audio.paused)) freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }

                if (sync.launchingPlay || sync.audioStarting || sync.holdingVideoForSync || sync.wakeSyncing || sync.cancelSeekWait) {
                    return;
                }

                if (!isDualPlaying) {
                    startLockstepPlayback();
                    return;
                }

                if (canPlayBackgroundAudioOnly()) {
                    clearWatchdog();
                    sync.vStallMs = 0;
                    sync.aStallMs = 0;
                    startLockstepPlayback();
                    return;
                }

                if (isEffectivelyHidden()) {
                    if (video.preload !== 'auto') video.preload = 'auto';
                    const bgTimeBuf = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
                    const bgNeeded = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                    const bgNeededAudio = getRequiredAudioBuffer(bgNeeded);
                    const bgAudioReady = bufferMonitor.canPlayCleanly(audio, bgNeededAudio, bgTimeBuf, audio.currentTime || 0, lastKnownDuration);
                    const bgVideoReady = isVideoReadyForBackground();
                    if (!bgAudioReady || !bgVideoReady) {
                        setBuffering(true, false);
                        if (!audio.paused || !video.paused) freezeBothStreams();
                        armNetworkWatchdog();
                        return;
                    }
                    sync.bgAudioAllowed = true;
                    clearWatchdog();
                    sync.vStallMs = 0;
                    sync.aStallMs = 0;
                    startLockstepPlayback();
                    return;
                }

                if (!audio.paused && !video.paused && !video.seeking && !audio.seeking && video.readyState >= 3 && audio.readyState >= 3) {
                    setBuffering(false);
                    clearWatchdog();
                    sync.vStallMs = 0;
                    sync.aStallMs = 0;
                    return;
                }

                const timeBuf = sync.buffering ? (Date.now() - sync.bufferStartTime) : 0;
                const neededLead = sync.buffering ? getMinResumeBuffer() : getMinPlayBuffer();
                const neededAudioLead = getRequiredAudioBuffer(neededLead);

                if (video.readyState < 2 && !video.seeking && video.paused && timeBuf > 150) {
                    safePlay(video);
                }

                if (isMobileMode && audio.readyState < 2 && !audio.seeking && !sync.isPrimingAudio && timeBuf > 350) {
                    sync.isPrimingAudio = true;
                    audio.muted = true;
                    syncAudioFxGates();
                    safePlay(audio);
                    armNetworkWatchdog();
                    return;
                }

                const audioReady = bufferMonitor.canPlayCleanly(audio, neededAudioLead, timeBuf, audio.currentTime || 0, lastKnownDuration);
                const videoReady = bufferMonitor.canPlayCleanly(video, neededLead, timeBuf, video.currentTime || 0, lastKnownDuration);

                if (!audioReady || !videoReady) {
                    if (!audio.paused && audioReady && (isTabWaking() || isLiveSnapping())) {
                        return;
                    }
                    if (sync.stallTimestamps.length >= 3 && !activeQualityObj.muxed && timeBuf > 3500) {
                        const lowerQ = findNextLowerQuality(activeQualityObj);
                        if (lowerQ && lowerQ !== activeQualityObj) {
                            sync.stallTimestamps = [];
                            loadQuality(lowerQ, getCurrentTime(), Date.now() + '-abr', true, false);
                            showToast(`Switched to ${lowerQ.label} for smoother playback`, 2400);
                            return;
                        }
                    }
                    setBuffering(true, false);
                    if (!audio.paused || !video.paused) freezeBothStreams();
                    armNetworkWatchdog();
                    return;
                }

                clearWatchdog();
                sync.vStallMs = 0;
                sync.aStallMs = 0;
                startLockstepPlayback();
            } finally {
                sync.syncingState = false;
            }
        }

        function setCurrentTime(t) {
            const dur = getDuration() || 0;
            let clamped = Math.max(0, Number(t) || 0);
            if (dur > 0 && Number.isFinite(dur) && clamped > dur) {
                clamped = Math.max(0, dur - 0.05);
            }

            if (hasTriggeredEnd && clamped <= 0.25) {
                resetFrameStats();
            } else {
                markFrameStatsUnsteady(1500);
            }

            const preserveBgAudio = canPlayBackgroundAudioOnly();
            if (!preserveBgAudio) {
                sync.bgAudioAllowed = false;
            }

            stopBackgroundVideoWarming(true);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();
            clearPendingWait();
            clearWatchdog();

            sync.userSeeking = true;
            sync.seekAudioRetried = false;
            sync.seekVideoRetried = false;
            sync.seekAlignRetried = false;
            sync.launchingPlay = false;
            sync.audioStarting = false;
            sync.seekTarget = clamped;
            sync.pendingSeekTime = clamped;
            sync.lastSeekAt = Date.now();
            sync.seekStartTime = Date.now();
            sync.savedMasterTime = clamped;
            sync.frozenDisplayTime = clamped;
            sync.loadingStallStartTime = Date.now();
            sync.lastBufferProgressTime = Date.now();
            sync.lastObservedBufferEnd = -1;
            sync.alignAttemptCount = 0;
            sync.sequence++;

            freezeBothStreams();
            if (!isScrubbing && sync.wantPlaying) {
                setBuffering(true, false);
            }

            if (!preserveBgAudio) {
                if (video.readyState >= 1) {
                    sync.videoSeekPending = false;
                    setVideoTimeInternally(clamped);
                } else {
                    sync.videoSeekPending = true;
                }
            } else {
                sync.videoSeekPending = true;
            }

            if (isDualPlaying && audio.getAttribute('src')) {
                if (audio.readyState >= 1) {
                    sync.audioSeekPending = false;
                    setAudioTimeInternally(clamped);
                } else {
                    sync.audioSeekPending = true;
                }
            } else {
                sync.audioSeekPending = false;
            }

            updateTime(true);
            updateMediaSessionPosition(true);
            armNetworkWatchdog();
            setTimeout(completeUserSeek, 0);
        }

        function completeUserSeek() {
            if (!sync.userSeeking || isRetrying || isScrubbing) return;
            const bypassVideo = !isDualPlaying || canPlayBackgroundAudioOnly();

            if (!isDualPlaying) {
                if (video.seeking) {
                    armNetworkWatchdog();
                    return;
                }
                const elapsedM = Date.now() - sync.seekStartTime;
                if (video.readyState < 2 && elapsedM < getSeekTimeout()) {
                    armNetworkWatchdog();
                    return;
                }
                sync.savedMasterTime = video.currentTime || sync.seekTarget;
                sync.frozenDisplayTime = sync.savedMasterTime;
                sync.userSeeking = false;
                sync.seekStartTime = 0;
                if (!sync.wantPlaying) {
                    setBuffering(false);
                    clearWatchdog();
                    updateTime(true);
                    return;
                }
                syncPlaybackState();
                return;
            }

            if ((!bypassVideo && video.seeking) || audio.seeking) {
                if (sync.wantPlaying) setBuffering(true, false);
                if (!audio.paused || !video.paused) freezeBothStreams();
                armNetworkWatchdog();
                return;
            }

            const timeSinceSeek = Date.now() - sync.seekStartTime;
            const maxWait = getSeekTimeout();

            if (((!bypassVideo && video.readyState < 2) || audio.readyState < 2) && timeSinceSeek < maxWait) {
                armNetworkWatchdog();
                return;
            }

            let aNow = audio.currentTime || 0;
            const vNow = video.currentTime || 0;
            const dest = sync.seekTarget;

            if (Math.abs(aNow - dest) > 0.12 && timeSinceSeek < maxWait) {
                if (audio.readyState >= 1 && !audio.seeking && !sync.seekAudioRetried) {
                    sync.seekAudioRetried = true;
                    setAudioTimeInternally(dest);
                }
                armNetworkWatchdog();
                return;
            }

            if (!bypassVideo && Math.abs(vNow - dest) > 0.12 && timeSinceSeek < maxWait) {
                if (video.readyState >= 1 && !video.seeking && !sync.seekVideoRetried) {
                    sync.seekVideoRetried = true;
                    setVideoTimeInternally(dest);
                }
                armNetworkWatchdog();
                return;
            }

            if (!bypassVideo && Math.abs(vNow - aNow) > 0.008 && Math.abs(vNow - dest) <= 0.25 && vNow >= 0 && timeSinceSeek < maxWait && !sync.seekAlignRetried) {
                sync.seekAlignRetried = true;
                if (bufferMonitor.isTimeBuffered(audio, vNow, 0.1)) {
                    setAudioTimeInternally(vNow);
                    if (audio.seeking) {
                        armNetworkWatchdog();
                        return;
                    }
                    aNow = audio.currentTime || 0;
                }
            }

            const finalAnchor = (!bypassVideo && Math.abs(vNow - dest) <= 0.25 && Math.abs(vNow - aNow) <= 0.05) ? vNow : (Math.abs(aNow - dest) <= 0.2 ? aNow : dest);
            sync.seekTarget = finalAnchor;
            sync.savedMasterTime = finalAnchor;
            sync.frozenDisplayTime = finalAnchor;
            sync.alignAttemptCount = 0;
            sync.lastSeekAt = Date.now();
            sync.lastRawVSample = vNow;
            sync.lastRawVSampleAt = sync.lastSeekAt;
            sync.avPipelineBias = bypassVideo ? 0 : (vNow - aNow);
            sync.userSeeking = false;
            sync.seekAudioRetried = false;
            sync.seekVideoRetried = false;
            sync.seekAlignRetried = false;
            sync.vStallMs = 0;
            sync.aStallMs = 0;
            sync.severeDriftSince = 0;
            sync.seekStartTime = 0;
            clearPendingWait();

            if (!sync.wantPlaying) {
                setBuffering(false);
                clearWatchdog();
                updateTime(true);
                return;
            }

            const seekVideoClean = bypassVideo || (isEffectivelyHidden() ? isVideoReadyForBackground(finalAnchor) : bufferMonitor.canPlayCleanly(video, getMinPlayBuffer(), 0, vNow, lastKnownDuration));
            if (seekVideoClean && bufferMonitor.canPlayCleanly(audio, getRequiredAudioBuffer(getMinPlayBuffer()), 0, aNow, lastKnownDuration)) {
                setBuffering(false);
            }

            syncPlaybackState();
        }

        function handleTabVisibility() {
            const currentlyHidden = Boolean(document.hidden);
            if (currentlyHidden === sync.hidden) return;
            sync.hidden = currentlyHidden;
            sync.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1500);
            cancelVideoHold();
            cancelWakeSync();
            clearWakeFrameCheck();

            if (isInPiP()) return;

            if (currentlyHidden) {
                sync.hiddenAt = Date.now();
                sync.lastBgBufferCheckAt = 0;
                sync.lastBgNudgeAt = 0;
                shield.deactivate();

                if (!sync.wantPlaying) {
                    sync.bgAudioAllowed = false;
                    stopBackgroundVideoWarming(true);
                    clearWatchdog();
                    clearPendingWait();
                    if (sync.launchingPlay) {
                        sync.launchingPlay = false;
                        sync.audioStarting = false;
                        sync.sequence++;
                    }
                    return;
                }

                if (!isDualPlaying) return;

                const aCur = audio.currentTime || 0;
                if (canAcceptLiveAudioAdvance(aCur)) {
                    sync.savedMasterTime = aCur;
                }

                const canContinueInBg = Boolean(
                    !sync.userSeeking &&
                    !sync.buffering &&
                    !video.error &&
                    (
                        (sync.hasStartedPlayback && !audio.paused && video.readyState >= 2) ||
                        (isVideoReadyForBackground() && bufferMonitor.canPlayCleanly(audio, getRequiredAudioBuffer(getMinPlayBuffer()), 0, aCur, lastKnownDuration))
                    )
                );
                sync.bgAudioAllowed = canContinueInBg;
                clearWatchdog();
                clearPendingWait();
                if (sync.launchingPlay) {
                    sync.launchingPlay = false;
                    sync.audioStarting = false;
                    sync.sequence++;
                }

                if (!canContinueInBg) {
                    sync.bgWarmingVideo = false;
                    sync.bgShadowSeeking = false;
                    sync.bgWarmStartAt = 0;
                    video.preload = 'auto';
                    internalPauseElement(video);
                    internalPauseElement(audio);
                    if (!isPlaybackCompleted()) {
                        setBuffering(true, false);
                        armNetworkWatchdog();
                    }
                    return;
                }

                stopBackgroundVideoWarming(true);
                if (!sync.userSeeking && !isPlaybackCompleted()) {
                    shield.activate();
                    internalPauseElement(video);
                    setBuffering(false);
                    if (audio.paused && !sync.audioStarting && !audio.ended) {
                        startLockstepPlayback();
                    }
                }
                return;
            }

            sync.bgAudioAllowed = false;
            stopBackgroundVideoWarming(false);
            video.preload = 'auto';
            const hiddenDur = sync.hiddenAt > 0 ? (Date.now() - sync.hiddenAt) : 0;
            sync.lastHiddenDurationMs = hiddenDur;
            sync.hiddenAt = 0;
            sync.vStallMs = 0;
            sync.aStallMs = 0;
            sync.severeDriftSince = 0;
            sync.starveTicks = 0;
            sync.alignAttemptCount = 0;
            if (sync.loadingStallStartTime > 0) sync.loadingStallStartTime = Date.now();
            sync.lastBufferProgressTime = Date.now();

            if (!sync.wantPlaying) {
                if (isDualPlaying && video.readyState >= 1 && Number.isFinite(audio.currentTime) && Math.abs(video.currentTime - audio.currentTime) > 0.05) {
                    setVideoTimeInternally(audio.currentTime);
                }
                setBuffering(false);
                clearWatchdog();
                clearPendingWait();
                checkReadyWhilePaused();
                if (isControlsVisible) updateTime(true);
                return;
            }

            if (isRetrying) return;
            shield.activate();

            if (sync.userSeeking) {
                completeUserSeek();
                return;
            }

            if (isPlaybackCompleted() || (isDualPlaying && audio.ended)) {
                onEndedHandler();
                return;
            }

            if (!isDualPlaying) {
                if (video.paused && !video.ended) safePlay(video);
                if (isControlsVisible) updateTime(true);
                return;
            }

            if (!audio.paused) {
                resyncVideoToLiveAudioOnWake(0);
                if (isControlsVisible) updateTime(true);
                return;
            }

            syncPlaybackState();
        }

        function syncFullscreenState() {
            const fs = isInFullscreen();
            wrapper.classList.toggle('is-fullscreen', fs);
            wrapper.classList.toggle('is-pseudo-fullscreen', isPseudoFullscreen);
            markFrameStatsUnsteady(1400);
            if (fsPathEl) {
                if (isMobileMode) {
                    fsPathEl.setAttribute('d', fs ? mobileFsExitIcon : mobileFsEnterIcon);
                } else {
                    fsPathEl.setAttribute('d', fs ? fullscreenExitIcon : fullscreenIcon);
                }
            }
            if (!fs && isMobileMode) {
                setMobileDescOpen(false);
                setMoreVideosOpen(false);
                controls.classList.remove('is-mobile-more-dragging');
                requestAnimationFrame(() => ambientController.syncBounds());
                setTimeout(() => ambientController.syncBounds(), 100);
                try {
                    if (screen.orientation && typeof screen.orientation.unlock === 'function') {
                        screen.orientation.unlock();
                    }
                } catch (e) {}
            } else if (fs && isMobileMode) {
                requestAnimationFrame(() => ambientController.syncBounds());
                setTimeout(() => ambientController.syncBounds(), 120);
                try {
                    if (screen.orientation && typeof screen.orientation.lock === 'function') {
                        const isPortraitVideo = video.videoHeight > video.videoWidth && video.videoWidth > 0;
                        screen.orientation.lock(isPortraitVideo ? 'portrait' : 'landscape').catch(() => {});
                    }
                } catch (e) {}
            }
            if (isMobileMode && endOverlay.classList.contains('is-visible')) {
                renderMobileEndCard();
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

        function handleAutoplayBlocked() {
            if (document.hidden) return;
            sync.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            sync.wantPlaying = false;
            freezeBothStreams({ alignToAnchor: true });
            setBuffering(false);
            clearWatchdog();
            shield.deactivate();
            if (isMobileMode && posterSrc && video.readyState < 2) {
                video.poster = posterSrc;
                video.style.opacity = '1';
            }
            updatePlayPauseUI();
            showControls(true);
        }

        function safePlay(el) {
            if (!el) return;
            if (el === audio && !isDualPlaying) return;
            if (el === video && isDualPlaying) {
                video.muted = true;
                video.volume = 0;
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            const p = el.play();
            if (p && typeof p.catch === 'function') {
                p.catch((err) => {
                    if (err && err.name === 'NotAllowedError') {
                        handleAutoplayBlocked();
                    }
                });
            }
        }

        function updatePlayPauseUI() {
            const pm = getPrimaryMedia();
            const isActuallyPlaying = sync.wantPlaying && (!pm.paused || pm.readyState < 2 || sync.buffering || sync.userSeeking || sync.launchingPlay || sync.videoSeekPending || sync.audioSeekPending);
            if (isActuallyPlaying || sync.wantPlaying) {
                playPausePathEl.setAttribute('d', pauseIcon);
                shield.activate();
            } else {
                playPausePathEl.setAttribute('d', playIcon);
                shield.deactivate();
                if (!isScreenLocked) showControls(true);
                clearTimeout(hideTimeout);
            }
            if ('mediaSession' in navigator) {
                navigator.mediaSession.playbackState = sync.wantPlaying ? 'playing' : 'paused';
            }
            updateMediaSessionPosition(true);
        }

        function playMedia(fromUserGesture = false) {
            clearAutoplayCountdown();
            hideSleepEndedBanner();
            if (fromUserGesture) unlockAudioOnUserGesture();
            const dur = getDuration();
            if (endOverlay.classList.contains('is-visible')) {
                endOverlay.classList.remove('is-visible');
                controls.style.display = '';
                renderActiveSubtitles();
            }
            sync.wantPlaying = true;
            hasTriggeredEnd = false;
            autoplayCancelledForEnd = false;
            sync.loadingStallStartTime = Date.now();
            if (dur > 0 && getCurrentTime() >= dur - 0.25) {
                setCurrentTime(0);
            }
            updatePlayPauseUI();
            syncPlaybackState();
        }

        function pauseMedia() {
            sync.bgAudioAllowed = false;
            stopBackgroundVideoWarming(true);
            sync.wantPlaying = false;
            setBuffering(false);
            clearWatchdog();
            freezeBothStreams({ alignToAnchor: true });
            shield.deactivate();
            updatePlayPauseUI();
        }

        function togglePlay() {
            const now = Date.now();
            if (now - lastPlayToggle < 180) return;
            lastPlayToggle = now;

            if (!sync.wantPlaying || (!sync.buffering && !sync.userSeeking && !sync.launchingPlay && getPrimaryMedia().paused)) {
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
            hasTriggeredEnd = false;
            autoplayCancelledForEnd = false;
            chosenEndRecs = null;
            hasSeekedNearEnd = false;
            resetFrameStats();
            sync.wantPlaying = true;
            setCurrentTime(0);
            updatePlayPauseUI();
            showControls();
        }

        if ('mediaSession' in navigator) {
            const setHandler = (action, fn) => {
                try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) {}
            };
            setHandler('play', () => {
                playMedia(true);
            });
            setHandler('pause', pauseMedia);
            setHandler('stop', () => {
                pauseMedia();
                setCurrentTime(0);
                updateTime(true);
            });
            setHandler('seekbackward', (details) => {
                setCurrentTime(Math.max(getCurrentTime() - (details.seekOffset || 10), 0));
                updateTime(true);
            });
            setHandler('seekforward', (details) => {
                const dur = getDuration();
                setCurrentTime(Math.min(getCurrentTime() + (details.seekOffset || 10), dur || 0));
                updateTime(true);
            });
            setHandler('seekto', (details) => {
                if (details && Number.isFinite(details.seekTime)) {
                    setCurrentTime(details.seekTime);
                    updateTime(true);
                }
            });
            setHandler('previoustrack', () => {
                setCurrentTime(0);
                updateTime(true);
                if (!sync.wantPlaying) playMedia(true);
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

        function updateVolumeUI() {
            const effectiveVolume = lastVolume;
            const pct = effectiveVolume * 100;
            if (volFill) volFill.style.height = pct + '%';
            if (volThumb) volThumb.style.bottom = pct + '%';
            if (mutePathEl) mutePathEl.setAttribute('d', effectiveVolume <= 0 ? muteIcon : volIcon);
        }

        function setMediaVolume(val) {
            lastVolume = Math.max(0, Math.min(1, val));
            const fallbackScale = (isMobileMode && !audioFxGraphReady && currentAudioEffect === 'whisper') ? 0.26 : 1;
            const appliedVol = lastVolume * fallbackScale;
            if (isDualPlaying) {
                audio.volume = appliedVol;
                if (!sync.isPrimingAudio) {
                    audio.muted = (lastVolume === 0);
                }
                video.muted = true;
                video.volume = 0;
            } else {
                video.volume = appliedVol;
                video.muted = (lastVolume === 0);
                audio.muted = true;
                audio.volume = 0;
            }
            syncAudioFxGates();
            updateVolumeUI();
        }

        video.addEventListener('volumechange', () => {
            if (isDualPlaying && (!video.muted || video.volume !== 0)) {
                video.muted = true;
                video.volume = 0;
            }
        });

        audio.addEventListener('play', () => {
            if (!isDualPlaying) {
                audio.muted = true;
                audio.volume = 0;
                internalPauseElement(audio);
            }
        });

        function setPlaybackRate(r, updateState = true) {
            if (updateState) currentPlaybackRate = r;
            markFrameStatsUnsteady(1200);
            video.defaultPlaybackRate = r;
            audio.defaultPlaybackRate = r;
            audio.playbackRate = r;
            video.playbackRate = r;
            sync.severeDriftSince = 0;
            sync.lastCorrectionAt = Date.now();
            updateMediaSessionPosition(true);
        }

        function applyBufferingDom(visible) {
            const wasBuffering = bufferingWrapper.classList.contains('is-buffering');
            if (visible) {
                if (!sync.loadingStallStartTime) sync.loadingStallStartTime = Date.now();
                bufferingWrapper.classList.add('is-buffering');
                if (mobileCenterControls) {
                    mobileCenterControls.style.display = 'none';
                } else {
                    playPauseBtn.style.display = 'none';
                }
            } else {
                sync.loadingStallStartTime = 0;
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

        function setBuffering(isBuffering, immediate = true) {
            const next = Boolean(isBuffering);
            if (next && !sync.buffering) {
                sync.frozenDisplayTime = getMasterAnchorTime();
                sync.bufferStartTime = Date.now();
                sync.steadyPlaybackSince = 0;
                markFrameStatsUnsteady(1400);
            } else if (!next) {
                sync.frozenDisplayTime = 0;
                sync.bufferStartTime = 0;
            }
            if (next && !canPlayBackgroundAudioOnly()) {
                sync.bgAudioAllowed = false;
            }
            sync.buffering = next;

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
                    if (sync.wantPlaying && (sync.buffering || sync.userSeeking)) {
                        applyBufferingDom(true);
                    }
                }, 140);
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

        function loadQuality(qualityObj, timeToSeek = 0, nonce = null, silent = false, forceReloadAudio = false) {
            freezeBothStreams();
            clearWatchdog();
            activeQualityObj = qualityObj;
            const cand = getActiveCandidate();
            const wasDual = isDualPlaying;
            isDualPlaying = !cand.muxed;

            video.style.opacity = '0';
            markFrameStatsUnsteady(1600);

            const seekDest = Math.max(0, timeToSeek || 0);
            sync.pendingSeekTime = seekDest;
            sync.seekTarget = seekDest;
            sync.savedMasterTime = seekDest;
            sync.frozenDisplayTime = seekDest;
            sync.userSeeking = false;
            sync.loadingStallStartTime = Date.now();
            sync.lastBufferProgressTime = Date.now();
            sync.lastObservedBufferEnd = -1;
            prevVideoBufferedTotal = 0;
            sync.stallTimestamps = [];
            sync.alignAttemptCount = 0;
            sync.videoSeekPending = seekDest > 0;
            video.loop = isLooping && !isDualPlaying;

            setBuffering(true, true);
            if (!silent) {
                isSwitchingQuality = true;
                showToast(`Switching to ${qualityObj.label}...`, 0);
            }

            updateQualityUI();
            if (isMobileMode) {
                ambientController.syncBounds();
            }

            const targetRate = getTargetPlaybackRate();

            if (isDualPlaying) {
                const canReuseAudio = wasDual && !forceReloadAudio && !nonce && Boolean(audio.getAttribute('src')) && audio.readyState >= 1;
                video.muted = true;
                video.volume = 0;
                video.src = getVideoUrl(cand.itag, nonce);
                try { video.load(); } catch (e) {}
                lockPitch(video);
                video.playbackRate = targetRate;
                video.defaultPlaybackRate = targetRate;

                if (canReuseAudio) {
                    sync.audioSeekPending = false;
                    setAudioTimeInternally(seekDest);
                    audio.playbackRate = targetRate;
                    audio.defaultPlaybackRate = targetRate;
                } else {
                    prevAudioBufferedTotal = 0;
                    sync.audioSeekPending = seekDest > 0;
                    audio.src = getVideoUrl(140, nonce);
                    try { audio.load(); } catch (e) {}
                    lockPitch(audio);
                    audio.playbackRate = targetRate;
                    audio.defaultPlaybackRate = targetRate;
                }
            } else {
                prevAudioBufferedTotal = 0;
                sync.audioSeekPending = false;
                audio.muted = true;
                audio.volume = 0;
                audio.removeAttribute('src');
                try { audio.load(); } catch (e) {}

                video.src = getVideoUrl(cand.itag, nonce);
                try { video.load(); } catch (e) {}
                lockPitch(video);
                video.muted = (lastVolume === 0);
                video.playbackRate = targetRate;
                video.defaultPlaybackRate = targetRate;
            }
            setMediaVolume(lastVolume);
            updatePlayPauseUI();
            updateTime(true);
            syncPlaybackState();
        }

        function requestQualityChange(qualityObj) {
            if (!qualityObj || qualityObj === activeQualityObj) return;
            const now = Date.now();
            qualityChangeTimestamps = qualityChangeTimestamps.filter(t => now - t < 10000);
            if (qualityChangeTimestamps.length >= 4) {
                showToast('Quality changes rate-limited. Wait a few seconds.', 3000);
                return;
            }
            qualityChangeTimestamps.push(now);
            retryCount = 0;
            isRetrying = false;
            clearTimeout(retryTimer);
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

        function setSettingsOpen(open) {
            if (open) {
                setVolumeOpen(false);
                if (isMobileMode) {
                    setMobileDescOpen(false);
                    setMoreVideosOpen(false);
                }
                [speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel, embedPanel].forEach(p => {
                    if (p) {
                        p.classList.remove('is-open');
                        p.setAttribute('aria-hidden', 'true');
                    }
                });
                renderActiveSubtitles();
            }
            settingsPanel.style.transform = '';
            settingsPanel.classList.toggle('is-open', open);
            settingsPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
            settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        function setMobileDescOpen(open) {
            if (!isMobileMode || !mobileDescOverlay) return;
            const nextState = Boolean(open && isInFullscreen());
            if (!nextState && !isMobileDescOpen) return;
            isMobileDescOpen = nextState;

            if (isMobileDescOpen) {
                setSettingsOpen(false);
                setMoreVideosOpen(false);
                [speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel].forEach(p => {
                    if (p) {
                        p.classList.remove('is-open');
                        p.setAttribute('aria-hidden', 'true');
                        p.style.transform = '';
                    }
                });
                clearTimeout(hideTimeout);
            }

            if (mobileDescPanel) mobileDescPanel.style.transform = '';
            mobileDescOverlay.classList.toggle('is-open', isMobileDescOpen);
            mobileDescOverlay.setAttribute('aria-hidden', isMobileDescOpen ? 'false' : 'true');
            controls.classList.toggle('is-mobile-desc-open', isMobileDescOpen);
            if (mobileCenterControls) {
                mobileCenterControls.style.display = (isMobileDescOpen || isMoreVideosOpen || bufferingWrapper.classList.contains('is-buffering')) ? 'none' : 'flex';
            }
        }

        function setMoreVideosOpen(open) {
            if (isMobileMode) {
                if (!mobileMoreSheet) return;
                const nextState = Boolean(open && isInFullscreen());
                isMoreVideosOpen = nextState;
                controls.classList.remove('is-mobile-more-dragging');

                if (isMoreVideosOpen) {
                    setSettingsOpen(false);
                    setMobileDescOpen(false);
                    [speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel].forEach(p => {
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
            [speedPanel, qualityPanel, subtitlesPanel, substylePanel, sleepPanel, audioEffectsPanel, embedPanel, settingsPanel].forEach(p => {
                if (p) {
                    p.classList.remove('is-open');
                    p.setAttribute('aria-hidden', 'true');
                    p.style.transform = '';
                }
            });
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
            clearTimeout(retryTimer);
            isRetrying = false;
            if (isScreenLocked) setScreenLocked(false, true);
            closeAllPanels();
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
                    retryCount = 0;
                    isRetrying = false;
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

                    sync.wantPlaying = true;
                    updatePlayPauseUI();
                    loadQuality(activeQualityObj, getCurrentTime(), Date.now(), true, true);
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
            if (errCode === 1) return;
            if (isRetrying) return;
            freezeBothStreams();
            clearWatchdog();
            setBuffering(true, true);
            sync.lastRetryTimestamp = Date.now();
            const resumeTime = getCurrentTime();

            const cand = getActiveCandidate();
            const isCodecOrFormatErr = errCode === 3 || errCode === 4;

            if (!cand.muxed) {
                if (source === 'video' && activeQualityObj.candidateIdx + 1 < activeQualityObj.candidates.length) {
                    isRetrying = true;
                    activeQualityObj.candidateIdx++;
                    clearTimeout(retryTimer);
                    retryTimer = setTimeout(() => {
                        isRetrying = false;
                        loadQuality(activeQualityObj, resumeTime, Date.now() + '-c' + activeQualityObj.candidateIdx, true, false);
                    }, isCodecOrFormatErr ? 150 : 450);
                    return;
                }

                if (!isCodecOrFormatErr && retryCount < maxAdaptiveRetries) {
                    isRetrying = true;
                    retryCount++;
                    const backoffMs = Math.min(2500, 450 * Math.pow(1.6, retryCount - 1));
                    clearTimeout(retryTimer);
                    retryTimer = setTimeout(() => {
                        isRetrying = false;
                        loadQuality(activeQualityObj, resumeTime, Date.now() + '-' + retryCount, true, source === 'audio');
                    }, backoffMs);
                    return;
                }

                const failedLabel = activeQualityObj.label;
                const nextQuality = source === 'audio' ? fallback360 : findNextLowerQuality(activeQualityObj);
                nextQuality.candidateIdx = 0;
                retryCount = 0;
                isRetrying = false;
                isSwitchingQuality = false;
                clearTimeout(retryTimer);
                loadQuality(nextQuality, resumeTime, Date.now() + '-fb', true, true);
                showToast(`${failedLabel} unavailable, switched to ${nextQuality.label}`, 2800);
                return;
            }

            if (retryCount >= maxMuxedRetries) {
                showRuntimeError(errCode);
                return;
            }

            isRetrying = true;
            retryCount++;
            const backoffMs = Math.min(3000, 500 * Math.pow(1.5, retryCount - 1));
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
                isRetrying = false;
                loadQuality(activeQualityObj, resumeTime, Date.now() + '-' + retryCount, true, true);
            }, backoffMs);
        }

        function updateBufferBar(force = false) {
            if (!progressBuffer) return;
            const now = Date.now();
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
            const vAhead = bufferMonitor.ahead(video, cur);
            let bufferedEnd = cur + vAhead;
            if (isDualPlaying && audio.getAttribute('src')) {
                const aAhead = bufferMonitor.ahead(audio, cur);
                if (isEffectivelyHidden() || !vAhead) {
                    bufferedEnd = cur + aAhead;
                } else if (aAhead > 0) {
                    bufferedEnd = cur + Math.min(vAhead, aAhead);
                }
            }

            if (bufferedEnd > sync.lastObservedBufferEnd + 0.05) {
                sync.lastObservedBufferEnd = bufferedEnd;
                sync.lastBufferProgressTime = now;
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
                scrubTargetTime = ratio * duration;
                if (scrubPreviewPill) {
                    const clampedPct = Math.max(6, Math.min(94, ratio * 100));
                    scrubPreviewPill.style.left = clampedPct + '%';
                    scrubPreviewPill.innerText = formatTime(scrubTargetTime);
                }
            }
            if (commitSeek && scrubTargetTime !== null) {
                const targetToCommit = scrubTargetTime;
                scrubTargetTime = null;
                setCurrentTime(targetToCommit);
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
                speedPanel.classList.contains('is-open') ||
                qualityPanel.classList.contains('is-open') ||
                subtitlesPanel.classList.contains('is-open') ||
                substylePanel.classList.contains('is-open') ||
                sleepPanel.classList.contains('is-open') ||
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
            if (getPrimaryMedia().paused || !sync.wantPlaying || isAnyPanelOpen() || isScrubbing) return;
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

        function updateSpeedState(newSpeed) {
            newSpeed = Math.max(0.25, Math.min(2, newSpeed));
            setPlaybackRate(newSpeed, true);
            speedSlider.value = newSpeed;
            speedHeader.innerText = newSpeed.toFixed(2) + 'x';
            speedValue.innerText = newSpeed === 1 ? 'Normal' : newSpeed + 'x';

            const pct = ((newSpeed - 0.25) / (2 - 0.25)) * 100;
            speedSlider.style.background = `linear-gradient(to right, #fff ${pct}%, rgba(255, 255, 255, 0.3) ${pct}%)`;

            speedPresets.forEach(btn => {
                const spd = parseFloat(btn.getAttribute('data-speed'));
                btn.classList.toggle('is-active', Math.abs(spd - newSpeed) < 0.01);
            });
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

        function sampleStatsMetrics() {
            const cand = getActiveCandidate();
            const vTotal = getTotalBufferedDuration(video);
            const aTotal = isDualPlaying ? getTotalBufferedDuration(audio) : 0;

            const vDelta = Math.max(0, vTotal - prevVideoBufferedTotal);
            const aDelta = Math.max(0, aTotal - prevAudioBufferedTotal);
            prevVideoBufferedTotal = vTotal;
            prevAudioBufferedTotal = aTotal;

            const fallbackVBitrate = cand.qualityNum >= 2160 ? 14000000 :
                cand.qualityNum >= 1440 ? 8000000 :
                cand.qualityNum >= 1080 ? 3600000 :
                cand.qualityNum >= 720 ? 1900000 : 750000;
            const vBitrate = cand.bitrate > 0 ? cand.bitrate : fallbackVBitrate;
            const aBitrate = isDualPlaying ? 128000 : 0;
            const bytesDown = (vDelta * vBitrate + aDelta * aBitrate) / 8;
            const kbTick = Math.round(bytesDown / 1024);
            lastNetKb = kbTick;

            if (kbTick > 0) {
                const instKbps = Math.round((bytesDown * 8) / 0.5 / 1000);
                lastEstimatedKbps = lastEstimatedKbps > 0
                    ? Math.round(lastEstimatedKbps * 0.68 + instKbps * 0.32)
                    : instKbps;
            } else if (lastEstimatedKbps === 0) {
                const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
                if (conn && Number.isFinite(conn.downlink) && conn.downlink > 0) {
                    lastEstimatedKbps = Math.round(conn.downlink * 1000);
                } else {
                    lastEstimatedKbps = Math.round((vBitrate + aBitrate) / 1000 * 4);
                }
            }

            let bufAhead = bufferMonitor.ahead(video, video.currentTime || 0);
            if (isDualPlaying) {
                const aAhead = bufferMonitor.ahead(audio, audio.currentTime || 0);
                bufAhead = isEffectivelyHidden() ? aAhead : Math.min(bufAhead, aAhead);
            }

            const prevPeak = connPeakHistory[connPeakHistory.length - 1] || lastEstimatedKbps;
            const nextPeak = Math.max(lastEstimatedKbps, Math.round(prevPeak * 0.985));

            connSpeedHistory.push(lastEstimatedKbps);
            connSpeedHistory.shift();
            connPeakHistory.push(nextPeak);
            connPeakHistory.shift();
            netActivityHistory.push(kbTick);
            netActivityHistory.shift();
            bufHealthHistory.push(bufAhead);
            bufHealthHistory.shift();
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
                        if (connPeakHistory[i] > maxVal) maxVal = connPeakHistory[i];
                        if (connSpeedHistory[i] > maxVal) maxVal = connSpeedHistory[i];
                    }
                    maxVal *= 1.1;
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const x = Math.floor(i * step);
                        const bw = Math.ceil(step);
                        const peakH = Math.round((connPeakHistory[i] / maxVal) * h);
                        if (peakH > 0) {
                            ctx.fillStyle = '#66c2a5';
                            ctx.fillRect(x, h - peakH, bw, peakH);
                        }
                        const curH = Math.round((connSpeedHistory[i] / maxVal) * h);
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
                        if (netActivityHistory[i] > maxVal) maxVal = netActivityHistory[i];
                    }
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const v = netActivityHistory[i];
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
                        if (bufHealthHistory[i] > maxVal) maxVal = bufHealthHistory[i];
                    }
                    maxVal *= 1.1;
                    const step = w / STATS_HISTORY_LEN;
                    for (let i = 0; i < STATS_HISTORY_LEN; i++) {
                        const v = bufHealthHistory[i];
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
            const vW = video.videoWidth || 0;
            const vH = video.videoHeight || 0;
            const cW = wrapper.clientWidth || 0;
            const cH = wrapper.clientHeight || 0;
            const dpr = window.devicePixelRatio || 1;
            const dprStr = Math.abs(dpr - 1) > 0.01 ? `*${Number(dpr.toFixed(2))}` : '';
            const vol = Math.round(lastVolume * 100);
            const cand = getActiveCandidate();

            const isSteadyActive = Boolean(
                sync.wantPlaying &&
                !video.paused &&
                !video.seeking &&
                !video.ended &&
                video.readyState >= 3 &&
                !document.hidden &&
                !sync.buffering &&
                Date.now() >= frameStats.steadyAfter &&
                (video.playbackRate || 1) <= 1.05
            );
            const fStats = sampleVideoFrameStats(isSteadyActive);
            const dropped = fStats.cleanDropped || 0;
            const total = fStats.cleanTotal || 0;

            let bufferHealth = bufferMonitor.ahead(video, video.currentTime || 0);
            if (isDualPlaying && !document.hidden) {
                bufferHealth = Math.min(bufferMonitor.ahead(audio, audio.currentTime || 0), bufferHealth);
            }

            const optW = cand.width || vW;
            const optH = cand.height || vH;
            const optFps = cand.fps || 30;
            const vCodec = extractCodecName(cand.type);
            const codecStr = cand.muxed ? `${vCodec} (${cand.itag})` : `${vCodec} (${cand.itag}) / mp4a.40.2 (140)`;
            const colorStr = cand.isHdr ? 'bt2020 / smpte2084' : 'bt709 / bt709';

            let normVol = vol;
            let loudnessText = 'content loudness 0.0dB';
            if (isMobileMode && currentAudioEffect === 'boost') {
                normVol = Math.min(240, Math.round(vol * 2.4));
                loudnessText = 'boost +7.6dB';
            } else if (isMobileMode && currentAudioEffect === 'normalize') {
                normVol = Math.round(vol * 0.85);
                loudnessText = 'cont.0.0dB tgt.-14.0dB';
            } else if (isMobileMode && currentAudioEffect === 'whisper') {
                normVol = Math.round(vol * 0.26);
                loudnessText = 'whisper -11.7dB';
            }

            const cur = getCurrentTime();
            const bufRange = getActiveBufferedRange(video);
            const absDriftMs = SyncLevel.driftMs || 0;

            if (statsValVid) statsValVid.textContent = `${videoId} / ${sCPN}`;
            if (statsValViewport) statsValViewport.textContent = `${cW}x${cH}${dprStr} / ${dropped} dropped of ${total}`;
            if (statsValRes) statsValRes.textContent = `${vW}x${vH}@${optFps} / ${optW}x${optH}@${optFps}`;
            if (statsValVol) statsValVol.textContent = `${vol}%/${normVol}% (${loudnessText})`;
            if (statsValCodecs) statsValCodecs.textContent = codecStr;
            if (statsValColor) statsValColor.textContent = colorStr;
            if (statsValConn) statsValConn.textContent = `${lastEstimatedKbps} Kbps`;
            if (statsValNet) statsValNet.textContent = `${lastNetKb} KB`;
            if (statsValBuf) statsValBuf.textContent = `${bufferHealth.toFixed(2)} s`;
            if (statsValMystery) statsValMystery.textContent = `POKE, vd:y, s:${absDriftMs}ms t:${cur.toFixed(2)} b:${bufRange.start.toFixed(3)}-${bufRange.end.toFixed(3)} q:${activeQualityObj.label}`;
            if (statsValDate) statsValDate.textContent = new Date().toString();

            drawStatsSparklines();
        }

        function checkReadyWhilePaused() {
            if (sync.wantPlaying || isRetrying || (!document.hidden && sync.videoSeekPending) || sync.audioSeekPending || (!document.hidden && video.seeking) || (isDualPlaying && audio.seeking)) return;
            const ready = isDualPlaying
                ? (document.hidden ? audio.readyState >= 2 : (video.readyState >= 2 && audio.readyState >= 2))
                : (video.readyState >= 2);
            if (ready) {
                setBuffering(false);
                if (video.readyState >= 2) {
                    video.style.opacity = '1';
                }
                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                }
                ambientController.drawOnce();
            }
        }

        function onEndedHandler(evt) {
            if (evt && evt.target === video && isDualPlaying && !audio.ended) {
                const rawADur = (Number.isFinite(audio.duration) && audio.duration > 0) ? audio.duration : getDuration();
                const aCurCheck = audio.currentTime || 0;
                if (rawADur <= 0 || aCurCheck < rawADur - 0.06) {
                    setBuffering(false);
                    if (sync.wantPlaying && audio.paused && !sync.audioStarting && audio.readyState >= 2 && !audio.seeking) {
                        safePlay(audio);
                    }
                    return;
                }
            }
            if (evt && evt.target === audio && isDualPlaying && !video.ended && !isEffectivelyHidden()) {
                const rawVDur = (Number.isFinite(video.duration) && video.duration > 0) ? video.duration : getDuration();
                const vCurCheck = video.currentTime || 0;
                if (rawVDur > 0 && vCurCheck < rawVDur - 0.06) {
                    setBuffering(false);
                    if (sync.wantPlaying && video.paused && video.readyState >= 2 && !video.seeking) {
                        safePlay(video);
                    }
                    return;
                }
            }
            if (hasTriggeredEnd || !sync.wantPlaying || isRetrying) return;
            const dur = getDuration();
            const cur = getCurrentTime();
            if (isDualPlaying && dur > 0 && (dur - cur) > 0.6) return;

            if (sleepMode === 'end') {
                setSleepTimer('off', true);
                if (isScreenLocked) setScreenLocked(false, true);
                hasTriggeredEnd = true;
                autoplayCancelledForEnd = true;
                closeAllPanels();
                pauseMedia();
                showSleepEndedBanner();
                showControls(true);
                return;
            }

            if (isLooping) {
                resetFrameStats();
                setCurrentTime(0);
                return;
            }

            if (isScreenLocked) {
                setScreenLocked(false, true);
            }

            if (isMobileMode) {
                hasTriggeredEnd = true;
                autoplayCancelledForEnd = false;
                chosenEndRecs = pickRandomRecs(invMeta.recommendations, 3);
                closeAllPanels();
                pauseMedia();
                renderMobileEndCard();
                endOverlay.classList.add('is-visible');
                subtitleOverlay.style.display = 'none';
                controls.style.display = 'none';
                return;
            }

            if (isNaturalEnd && !hasSeekedNearEnd && dur >= 120) {
                hasTriggeredEnd = true;
                closeAllPanels();
                endOverlay.classList.add('is-visible');
                subtitleOverlay.style.display = 'none';
                controls.style.display = 'none';
                pauseMedia();
            } else {
                hasTriggeredEnd = true;
                pauseMedia();
            }
        }

        const onDataBuffered = () => {
            if (Boolean(document.hidden) !== sync.hidden) {
                handleTabVisibility();
            }
            getDuration();
            if (sync.bgWarmingVideo && isEffectivelyHidden()) {
                maintainHiddenVideoBuffer(Date.now(), true);
            }
            if (isRetrying || isScrubbing) return;
            if (sync.userSeeking) {
                completeUserSeek();
                return;
            }
            if (!sync.wantPlaying) {
                checkReadyWhilePaused();
                return;
            }
            if (isPlaybackCompleted()) return;
            if (sync.cancelSeekWait || sync.launchingPlay || sync.audioStarting || sync.holdingVideoForSync || sync.wakeSyncing) return;
            if (isDualPlaying && !audio.paused && (isTabWaking() || isLiveSnapping())) return;
            if (sync.buffering || (!canPlayBackgroundAudioOnly() && video.paused && !video.ended) || (isDualPlaying && audio.paused && !audio.ended)) {
                syncPlaybackState();
            }
        };

        video.addEventListener('loadedmetadata', () => {
            if (Number.isFinite(video.duration) && video.duration > 0) {
                lastKnownDuration = video.duration;
            }
            lockPitch(video);
            video.playbackRate = getTargetPlaybackRate();
            video.defaultPlaybackRate = getTargetPlaybackRate();
            if (isDualPlaying) {
                video.muted = true;
                video.volume = 0;
            }
            if (sync.videoSeekPending && (!document.hidden || !isDualPlaying)) {
                const target = sync.pendingSeekTime;
                sync.videoSeekPending = false;
                if (target > 0) setVideoTimeInternally(target);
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
                internalPauseElement(audio);
                return;
            }
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
                lastKnownDuration = audio.duration;
            }
            lockPitch(audio);
            audio.playbackRate = getTargetPlaybackRate();
            audio.defaultPlaybackRate = getTargetPlaybackRate();
            if (sync.audioSeekPending) {
                const target = sync.pendingSeekTime;
                sync.audioSeekPending = false;
                if (target > 0) setAudioTimeInternally(target);
            }
            updateTime(true);
            updateMediaSessionPosition(true);
            onDataBuffered();
        });

        video.addEventListener('loadeddata', () => {
            if (!video.seeking && video.readyState >= 2) video.style.opacity = '1';
            onDataBuffered();
        });

        audio.addEventListener('loadeddata', () => {
            if (sync.isPrimingAudio) {
                internalPauseElement(audio);
                audio.muted = (lastVolume === 0);
                sync.isPrimingAudio = false;
                syncAudioFxGates();
            }
            onDataBuffered();
        });

        video.addEventListener('progress', () => {
            updateBufferBar(false);
            onDataBuffered();
        });
        audio.addEventListener('progress', () => {
            updateBufferBar(false);
            onDataBuffered();
        });

        video.addEventListener('playing', () => {
            if (isMobileMode && video.hasAttribute('poster')) {
                video.removeAttribute('poster');
            }
            video.style.opacity = '1';
            updatePlayPauseUI();
            updateMediaSessionPosition(true);
            onDataBuffered();
        });

        audio.addEventListener('playing', () => {
            if (!isDualPlaying) {
                internalPauseElement(audio);
                return;
            }
            if (!sync.isPrimingAudio) hasUnlockedAudioOnGesture = true;
            updatePlayPauseUI();
            updateMediaSessionPosition(true);
            onDataBuffered();
        });

        video.addEventListener('canplay', () => {
            if (!video.seeking && video.readyState >= 2) video.style.opacity = '1';
            onDataBuffered();
        });
        audio.addEventListener('canplay', () => {
            if (sync.isPrimingAudio) {
                internalPauseElement(audio);
                audio.muted = (lastVolume === 0);
                sync.isPrimingAudio = false;
                syncAudioFxGates();
            }
            onDataBuffered();
        });
        video.addEventListener('canplaythrough', onDataBuffered);
        audio.addEventListener('canplaythrough', onDataBuffered);

        video.addEventListener('waiting', () => {
            sync.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
        });

        audio.addEventListener('waiting', () => {
            sync.steadyPlaybackSince = 0;
            markFrameStatsUnsteady(1400);
            if (!isDualPlaying || isRetrying || sync.isPrimingAudio || canPlayBackgroundAudioOnly() || sync.launchingPlay || !sync.wantPlaying || sync.userSeeking || hasTriggeredEnd || isPlaybackCompleted() || isStreamNearItsEnd(audio)) return;
            const aLead = bufferMonitor.ahead(audio, audio.currentTime || 0);
            if (audio.readyState < 2 && aLead < 0.04) {
                setBuffering(true, false);
                freezeBothStreams();
                armNetworkWatchdog();
            }
        });

        function handleExternalPause(sourceEl) {
            if (Date.now() < internalPauseUntil) return;
            if (isRetrying || isScrubbing || sync.buffering || sync.userSeeking || sync.launchingPlay || sync.holdingVideoForSync || sync.wakeSyncing || (!document.hidden && sync.videoSeekPending) || sync.audioSeekPending || hasTriggeredEnd) return;
            if (sourceEl.ended || sourceEl.seeking) return;
            if (isEffectivelyHidden() && sourceEl === video) return;
            const isPrimary = isDualPlaying ? (sourceEl === audio) : (sourceEl === video);
            if (!isPrimary) return;

            if (sync.wantPlaying) {
                sync.wantPlaying = false;
                freezeBothStreams({ alignToAnchor: true });
                shield.deactivate();
                updatePlayPauseUI();
            }
        }

        video.addEventListener('pause', () => handleExternalPause(video));
        audio.addEventListener('pause', () => handleExternalPause(audio));

        const bindMediaEvent = (evt, handler) => {
            video.addEventListener(evt, (event) => { if (!isDualPlaying || event.target === video) handler(event, video); });
            audio.addEventListener(evt, (event) => { if (isDualPlaying && event.target === audio) handler(event, audio); });
        };

        bindMediaEvent('timeupdate', () => {
            const pm = getPrimaryMedia();
            if (pm.currentTime > 0 && !isRetrying && !sync.buffering && !sync.userSeeking) {
                if (isDualPlaying && canAcceptLiveAudioAdvance(audio.currentTime)) {
                    sync.savedMasterTime = audio.currentTime;
                }
                if (retryCount > 0 && Date.now() - sync.lastRetryTimestamp > 12000 && (pm.currentTime - sync.pendingSeekTime) > 8.0) {
                    if (isDualPlaying && (document.hidden || video.readyState >= 3) && audio.readyState >= 3) {
                        retryCount = 0;
                    } else if (!isDualPlaying && video.readyState >= 3) {
                        retryCount = 0;
                    }
                }
            }
            if (isControlsVisible || isScrubbing) {
                updateTime(false);
            }
            updateMediaSessionPosition(false);
        });

        bindMediaEvent('durationchange', () => {
            getDuration();
            updateTime(true);
            updateMediaSessionPosition(true);
        });

        video.addEventListener('seeked', () => {
            if (sync.bgShadowSeeking && isEffectivelyHidden() && !sync.userSeeking) {
                sync.bgShadowSeeking = false;
                if (sync.bgWarmingVideo) maintainHiddenVideoBuffer(Date.now(), true);
                return;
            }
            video.style.opacity = '1';
            sync.videoSeekPending = false;
            renderActiveSubtitles();
            updateMediaSessionPosition(true);
            if (sync.wakeSyncing) return;
            if (sync.userSeeking) {
                completeUserSeek();
            } else if (!sync.wantPlaying) {
                checkReadyWhilePaused();
            } else if (!isRetrying && !sync.cancelSeekWait && !sync.launchingPlay && !sync.holdingVideoForSync) {
                if (sync.buffering || (!canPlayBackgroundAudioOnly() && video.paused) || (isDualPlaying && audio.paused)) {
                    syncPlaybackState();
                }
            }
        });

        audio.addEventListener('seeked', () => {
            if (!isDualPlaying) return;
            sync.audioSeekPending = false;
            updateMediaSessionPosition(true);
            if (sync.wakeSyncing || isTabWaking() || isLiveSnapping()) return;
            if (sync.userSeeking) {
                completeUserSeek();
            } else if (!sync.wantPlaying) {
                checkReadyWhilePaused();
            } else if (!isRetrying && !sync.cancelSeekWait && !sync.launchingPlay && !sync.holdingVideoForSync) {
                if (sync.buffering || (!canPlayBackgroundAudioOnly() && video.paused) || audio.paused) {
                    syncPlaybackState();
                }
            }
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

        video.addEventListener('ended', onEndedHandler);
        audio.addEventListener('ended', onEndedHandler);

        setInterval(() => {
            const now = Date.now();
            const tickDt = sync.lastTickAt > 0 ? Math.max(0, now - sync.lastTickAt) : syncCfg.tickMs;
            sync.lastTickAt = now;
            const mainThreadPaused = tickDt > 200;

            if (Boolean(document.hidden) !== sync.hidden) {
                handleTabVisibility();
            }

            if (isRetrying || isScrubbing) return;
            const pm = getPrimaryMedia();
            if (!pm.getAttribute('src')) return;

            getDuration();

            const liveVideo = video.currentTime || 0;
            const liveAudio = isDualPlaying ? (audio.currentTime || 0) : liveVideo;

            const resetStallTrackers = () => {
                sync.vStallMs = 0;
                sync.aStallMs = 0;
                sync.starveTicks = 0;
                sync.prevVideoTime = liveVideo;
                sync.prevAudioTime = liveAudio;
            };

            if (mainThreadPaused) resetStallTrackers();

            const hiddenEff = isEffectivelyHidden();
            if (!hiddenEff || (now - sync.lastHiddenTelemetryAt) >= 250) {
                sync.lastHiddenTelemetryAt = now;
                updateSyncTelemetry();
            }

            const vPaused = video.paused;
            const aPaused = isDualPlaying ? audio.paused : vPaused;
            const vEnded = video.ended;
            const aEnded = isDualPlaying ? audio.ended : vEnded;

            if (!hiddenEff && (now - sync.lastFrameSampleAt) >= 200) {
                sync.lastFrameSampleAt = now;
                const isSteadyNow = Boolean(
                    sync.wantPlaying &&
                    !vPaused &&
                    !aPaused &&
                    !video.seeking &&
                    (!isDualPlaying || !audio.seeking) &&
                    !vEnded &&
                    !aEnded &&
                    video.readyState >= 3 &&
                    !sync.buffering &&
                    !sync.userSeeking &&
                    !sync.launchingPlay &&
                    !sync.holdingVideoForSync &&
                    !sync.wakeSyncing &&
                    !isTabWaking() &&
                    !isLiveSnapping() &&
                    sync.steadyPlaybackSince > 0 &&
                    now >= sync.steadyPlaybackSince
                );
                sampleVideoFrameStats(isSteadyNow);
            }

            if (sync.wantPlaying && !document.hidden && sync.loadingStallStartTime > 0 && (now - sync.loadingStallStartTime > 12000) && (now - sync.lastBufferProgressTime > 8000)) {
                if (video.readyState < 2 || (isDualPlaying && audio.readyState < 2)) {
                    sync.loadingStallStartTime = now;
                    queueRetry(isDualPlaying && audio.readyState < 2 && video.readyState >= 2 ? 'audio' : 'video', 2);
                    return;
                }
            }

            if (sync.wantPlaying && isPlaybackCompleted()) {
                resetStallTrackers();
                onEndedHandler();
                return;
            }

            if (sync.userSeeking) {
                sync.severeDriftSince = 0;
                sync.endStallSince = 0;
                resetStallTrackers();
                if (!aPaused || !vPaused) freezeBothStreams();
                if ((!canPlayBackgroundAudioOnly() && video.seeking) || (isDualPlaying && audio.seeking)) return;
                completeUserSeek();
                return;
            }

            if (!sync.wantPlaying) {
                sync.severeDriftSince = 0;
                sync.endStallSince = 0;
                resetStallTrackers();
                if (!vPaused) internalPauseElement(video);
                if (isDualPlaying && !aPaused) internalPauseElement(audio);
                return;
            }

            const targetRate = getTargetPlaybackRate();
            if (Math.abs(video.playbackRate - targetRate) > 0.001) video.playbackRate = targetRate;
            if (isDualPlaying && Math.abs(audio.playbackRate - targetRate) > 0.001) audio.playbackRate = targetRate;

            if (!isDualPlaying) {
                if (sync.buffering) {
                    resetStallTrackers();
                    syncPlaybackState();
                    return;
                }
                const vNearEndM = isStreamNearItsEnd(video);
                const vAheadM = bufferMonitor.ahead(video, liveVideo);
                const vSameM = Math.abs(liveVideo - sync.prevVideoTime) < 0.0005;
                if (!mainThreadPaused && !vNearEndM && !video.seeking && vSameM && ((video.readyState < 2 && vAheadM < 0.08) || (video.readyState < 3 && vAheadM < 0.04))) {
                    sync.starveTicks++;
                    if (sync.starveTicks >= 8) {
                        sync.starveTicks = 0;
                        setBuffering(true, false);
                        freezeBothStreams();
                        armNetworkWatchdog();
                    }
                    sync.prevVideoTime = liveVideo;
                    return;
                }
                sync.starveTicks = 0;
                sync.prevVideoTime = liveVideo;
                if (vPaused && !vEnded) syncPlaybackState();
                return;
            }

            const rawVDurNow = (Number.isFinite(video.duration) && video.duration > 0) ? video.duration : getDuration();
            const rawADurNow = (Number.isFinite(audio.duration) && audio.duration > 0) ? audio.duration : getDuration();
            const vFinishedAtEnd = Boolean(vEnded || (rawVDurNow > 0 && rawVDurNow - liveVideo <= 0.06 && vPaused));
            const aFinishedAtEnd = Boolean(aEnded || (rawADurNow > 0 && rawADurNow - liveAudio <= 0.06 && aPaused));

            if (!sync.userSeeking && !sync.buffering && !audio.seeking && !aPaused && liveAudio > 0.05) {
                if (canAcceptLiveAudioAdvance(liveAudio)) {
                    sync.savedMasterTime = liveAudio;
                }
                sync.hasStartedPlayback = true;
            }

            if (vFinishedAtEnd && aFinishedAtEnd) {
                sync.endStallSince = 0;
                resetStallTrackers();
                onEndedHandler();
                return;
            }

            if (canPlayBackgroundAudioOnly() && aFinishedAtEnd) {
                sync.endStallSince = 0;
                resetStallTrackers();
                onEndedHandler();
                return;
            }

            if (vFinishedAtEnd && !aFinishedAtEnd) {
                setBuffering(false);
                const aNotMovingEnd = Math.abs(liveAudio - sync.prevAudioTime) < 0.0005;
                sync.prevAudioTime = liveAudio;
                sync.prevVideoTime = liveVideo;
                if (rawADurNow > 0 && liveAudio >= rawADurNow - 1.5 && aNotMovingEnd && (aPaused || audio.readyState >= 3 || audio.networkState !== 2)) {
                    if (!sync.endStallSince) sync.endStallSince = now;
                    if (now - sync.endStallSince >= 650) {
                        sync.endStallSince = 0;
                        onEndedHandler();
                        return;
                    }
                } else {
                    sync.endStallSince = 0;
                }
                if (aPaused && !aEnded && !sync.audioStarting && audio.readyState >= 2 && !audio.seeking) {
                    safePlay(audio);
                }
                return;
            }

            if (aFinishedAtEnd && !vFinishedAtEnd && !hiddenEff) {
                setBuffering(false);
                const vNotMovingEnd = Math.abs(liveVideo - sync.prevVideoTime) < 0.0005;
                sync.prevVideoTime = liveVideo;
                sync.prevAudioTime = liveAudio;
                if (rawVDurNow > 0 && liveVideo >= rawVDurNow - 1.5 && vNotMovingEnd && (vPaused || video.readyState >= 3 || video.networkState !== 2)) {
                    if (!sync.endStallSince) sync.endStallSince = now;
                    if (now - sync.endStallSince >= 650) {
                        sync.endStallSince = 0;
                        onEndedHandler();
                        return;
                    }
                } else {
                    sync.endStallSince = 0;
                }
                if (vPaused && !vEnded && video.readyState >= 2 && !video.seeking) {
                    safePlay(video);
                }
                return;
            }

            if (sync.holdingVideoForSync) {
                resetStallTrackers();
                return;
            }

            const aNearEndNow = isStreamNearItsEnd(audio);
            const vNearEndNow = isStreamNearItsEnd(video);
            const aAhead = bufferMonitor.ahead(audio, liveAudio);
            const vAhead = bufferMonitor.ahead(video, liveVideo);

            if (sync.wakeSyncing) {
                resetStallTrackers();
                if (!aNearEndNow && !aPaused && (audio.readyState < 2 || aAhead < 0.04)) {
                    cancelWakeSync();
                    setBuffering(true, false);
                    freezeBothStreams();
                    armNetworkWatchdog();
                }
                return;
            }

            if (isLiveSnapping()) {
                resetStallTrackers();
                if (video.seeking || audio.seeking || video.readyState < 2) return;
                sync.liveSnapUntil = 0;
                sync.lastCorrectionAt = now;
                sync.playGraceUntil = Math.max(sync.playGraceUntil, now + 450);
                sync.steadyPlaybackSince = now + 1200;
                if (vPaused && !vEnded && video.readyState >= 2) safePlay(video);
                if (aPaused && !aEnded && !sync.audioStarting && audio.readyState >= 2 && !audio.seeking) safePlay(audio);
                return;
            }

            if (isTabWaking()) {
                sync.severeDriftSince = 0;
                resetStallTrackers();
                if (!aPaused && vPaused && !video.seeking && video.readyState >= 2) {
                    resyncVideoToLiveAudioOnWake(0);
                    return;
                }
            }

            if (sync.launchingPlay || sync.audioStarting || sync.cancelSeekWait) {
                resetStallTrackers();
                if (hiddenEff) maintainHiddenVideoBuffer(now, false);
                return;
            }

            if (hiddenEff) {
                sync.severeDriftSince = 0;
                resetStallTrackers();
                if (!vPaused) internalPauseElement(video);
                if (!sync.bgAudioAllowed) {
                    if (!aPaused) internalPauseElement(audio);
                    if (video.preload !== 'auto') video.preload = 'auto';
                    const masterWait = getMasterAnchorTime();
                    if (!video.seeking && video.readyState >= 1 && Math.abs(liveVideo - masterWait) > 0.35 && !bufferMonitor.isTimeBuffered(video, masterWait, Math.min(getMinPlayBuffer(), 0.25))) {
                        setVideoTimeInternally(masterWait);
                    }
                    syncPlaybackState();
                    return;
                }
                if (aPaused && !aEnded && !sync.audioStarting && !audio.seeking) {
                    startLockstepPlayback();
                } else if (!aEnded) {
                    maintainHiddenVideoBuffer(now, false);
                }
                return;
            }

            if (sync.buffering) {
                sync.severeDriftSince = 0;
                resetStallTrackers();
                if (!aPaused || !vPaused) freezeBothStreams();
                syncPlaybackState();
                return;
            }

            const vSameFrame = Math.abs(liveVideo - sync.prevVideoTime) < 0.0005;
            const aSameFrame = Math.abs(liveAudio - sync.prevAudioTime) < 0.0005;

            const videoStarved = !mainThreadPaused && !vNearEndNow && !video.seeking && vSameFrame && ((video.readyState < 2 && vAhead < 0.08) || (video.readyState < 3 && vAhead < 0.04));
            const audioStarved = !mainThreadPaused && !aNearEndNow && !audio.seeking && aSameFrame && ((audio.readyState < 2 && aAhead < 0.08) || (audio.readyState < 3 && aAhead < 0.04));

            if (videoStarved || audioStarved) {
                sync.starveTicks++;
                if (sync.starveTicks >= 8) {
                    sync.starveTicks = 0;
                    sync.severeDriftSince = 0;
                    sync.vStallMs = 0;
                    sync.aStallMs = 0;
                    sync.stallTimestamps = sync.stallTimestamps.filter(t => now - t < 25000);
                    sync.stallTimestamps.push(now);
                    setBuffering(true, false);
                    if (!aPaused || !vPaused) freezeBothStreams();
                    armNetworkWatchdog();
                }
                sync.prevVideoTime = liveVideo;
                sync.prevAudioTime = liveAudio;
                return;
            }
            sync.starveTicks = 0;

            if (vPaused || aPaused) {
                sync.severeDriftSince = 0;
                resetStallTrackers();
                if (vPaused && aPaused) {
                    syncPlaybackState();
                    return;
                }
                if (vPaused && !aPaused && !vNearEndNow && !video.seeking && video.readyState >= 2) {
                    if (Math.abs(liveVideo - liveAudio) <= 0.12 && (vAhead >= Math.min(0.25, getMinPlayBuffer()) || vNearEndNow)) {
                        safePlay(video);
                        return;
                    }
                }
                if (isInPlayGrace()) return;
                if (!isTabWaking() && !vNearEndNow && !aNearEndNow) {
                    if (!aPaused) internalPauseElement(audio);
                    if (!vPaused) internalPauseElement(video);
                }
                syncPlaybackState();
                return;
            }

            const inGrace = isInPlayGrace();
            const vNotMoving = !vEnded && !vNearEndNow && vSameFrame;
            const aNotMoving = !aEnded && !aNearEndNow && aSameFrame;
            const stallStepMs = mainThreadPaused ? 0 : Math.min(tickDt || syncCfg.tickMs, 50);

            sync.vStallMs = vNotMoving ? (sync.vStallMs + stallStepMs) : 0;
            sync.aStallMs = aNotMoving ? (sync.aStallMs + stallStepMs) : 0;

            const rateScale = Math.max(1, 1 / Math.max(0.25, targetRate));
            const activeDrift = Math.abs(liveVideo - liveAudio);
            const minDivergenceForSeek = 0.12 * Math.max(1, targetRate);

            if (!aPaused && !aEnded && !aNearEndNow && sync.aStallMs >= Math.round(900 * rateScale) && !vNotMoving && activeDrift > minDivergenceForSeek) {
                resetStallTrackers();
                sync.severeDriftSince = 0;
                const stuckPos = Math.max(liveAudio, liveVideo);
                freezeBothStreams();
                seekAudioAndWait(stuckPos, () => {
                    syncPlaybackState();
                });
                return;
            }

            if (!vPaused && !vEnded && !vNearEndNow && sync.vStallMs >= Math.round(750 * rateScale) && !aNotMoving && activeDrift > minDivergenceForSeek) {
                resetStallTrackers();
                sync.severeDriftSince = 0;
                if (bufferMonitor.isTimeBuffered(video, liveAudio, 0.25)) {
                    resyncVideoToLiveAudioOnWake(0);
                } else {
                    freezeBothStreams();
                    setBuffering(true, false);
                    seekVideoAndWait(liveAudio, () => {
                        syncPlaybackState();
                    });
                }
                return;
            }

            const stallLimitMs = Math.round((inGrace ? (isHeavyStream() ? 1500 : 1200) : (isHeavyStream() ? 950 : 750)) * rateScale);
            if ((sync.vStallMs >= stallLimitMs && video.readyState < 3 && vAhead < 0.15) ||
                (sync.aStallMs >= stallLimitMs && audio.readyState < 3 && aAhead < 0.15)) {
                resetStallTrackers();
                sync.severeDriftSince = 0;
                sync.stallTimestamps = sync.stallTimestamps.filter(t => now - t < 25000);
                sync.stallTimestamps.push(now);
                setBuffering(true, false);
                freezeBothStreams();
                armNetworkWatchdog();
                return;
            }

            sync.prevVideoTime = liveVideo;
            sync.prevAudioTime = liveAudio;

            if (video.seeking || audio.seeking) {
                sync.vStallMs = 0;
                sync.aStallMs = 0;
                return;
            }

            if (vEnded || aEnded || vNearEndNow || aNearEndNow) {
                sync.severeDriftSince = 0;
                sync.vStallMs = 0;
                sync.aStallMs = 0;
                const bothNearEnd = (rawVDurNow > 0 && rawVDurNow - liveVideo <= 1.2) && (rawADurNow > 0 && rawADurNow - liveAudio <= 1.2);
                const bothStoppedEnd = (vSameFrame || vEnded) && (aSameFrame || aEnded);
                if (bothNearEnd && bothStoppedEnd && (vPaused || video.readyState >= 3 || video.networkState !== 2) && (aPaused || audio.readyState >= 3 || audio.networkState !== 2)) {
                    if (!sync.endStallSince) sync.endStallSince = now;
                    if (now - sync.endStallSince >= 700) {
                        sync.endStallSince = 0;
                        onEndedHandler();
                        return;
                    }
                } else {
                    sync.endStallSince = 0;
                }
                return;
            }
            sync.endStallSince = 0;

            if (!inGrace && !mainThreadPaused && (now - sync.lastCorrectionAt > 6000) && activeDrift > 0.08 * Math.max(1, targetRate)) {
                if (!sync.severeDriftSince) {
                    sync.severeDriftSince = now;
                } else if (now - sync.severeDriftSince >= 600) {
                    sync.severeDriftSince = 0;
                    sync.lastCorrectionAt = now;
                    if (activeDrift <= 0.45 * Math.max(1, targetRate) && bufferMonitor.isTimeBuffered(audio, liveVideo, 0.2)) {
                        sync.liveSnapUntil = now + 500;
                        setAudioTimeInternally(liveVideo);
                    } else {
                        resyncVideoToLiveAudioOnWake(0);
                    }
                }
            } else {
                sync.severeDriftSince = 0;
            }
        }, syncCfg.tickMs);

        setInterval(() => {
            if (!document.hidden && !video.paused && video.getAttribute('src')) {
                sampleStatsMetrics();
            }
        }, 500);

        document.addEventListener('visibilitychange', handleTabVisibility, false);
        video.addEventListener('leavepictureinpicture', () => {
            if (document.hidden && isDualPlaying) {
                const canKeepBg = Boolean(
                    sync.wantPlaying &&
                    !sync.userSeeking &&
                    !sync.buffering &&
                    !video.error &&
                    ((sync.hasStartedPlayback && !audio.paused && video.readyState >= 2) ||
                        (isVideoReadyForBackground() && bufferMonitor.canPlayCleanly(audio, getRequiredAudioBuffer(getMinPlayBuffer()), 0, audio.currentTime || 0, lastKnownDuration)))
                );
                sync.bgAudioAllowed = canKeepBg;
                if (canKeepBg) {
                    stopBackgroundVideoWarming(true);
                    internalPauseElement(video);
                } else if (sync.wantPlaying) {
                    video.preload = 'auto';
                    internalPauseElement(video);
                    internalPauseElement(audio);
                } else {
                    stopBackgroundVideoWarming(true);
                }
            }
        }, false);
        video.addEventListener('enterpictureinpicture', () => {
            sync.bgAudioAllowed = false;
            stopBackgroundVideoWarming(false);
            video.preload = 'auto';
            if (isDualPlaying && sync.wantPlaying && !sync.userSeeking && !sync.buffering && !audio.paused && video.paused) {
                resyncVideoToLiveAudioOnWake(0);
            }
        }, false);
        window.addEventListener('pagehide', () => {
            if (sync.wantPlaying && isDualPlaying) {
                const aCur = audio.currentTime || 0;
                if (canAcceptLiveAudioAdvance(aCur)) sync.savedMasterTime = aCur;
            }
            if (Boolean(document.hidden) !== sync.hidden) {
                handleTabVisibility();
            } else if (sync.wantPlaying && isDualPlaying && !isInPiP()) {
                clearWakeFrameCheck();
                internalPauseElement(video);
            }
        }, false);
        window.addEventListener('pageshow', () => {
            if (Boolean(document.hidden) !== sync.hidden) handleTabVisibility();
        }, false);

        window.addEventListener('online', () => {
            if (!isMobileMode || !sync.wantPlaying) return;
            const errContainer = wrapper.querySelector('.video-runtime-error');
            const isErrVisible = errContainer && errContainer.style.display !== 'none';
            if (isErrVisible) {
                const retryBtn = errContainer.querySelector('.retry-btn');
                if (retryBtn) retryBtn.click();
            } else if (isRetrying || bufferingWrapper.classList.contains('is-buffering')) {
                retryCount = 0;
                isRetrying = false;
                clearTimeout(retryTimer);
                loadQuality(activeQualityObj, getCurrentTime(), Date.now() + '-net', true, true);
            }
        });

        video.addEventListener('seeking', () => {
            const dur = getDuration();
            if (dur && (dur - getCurrentTime() <= 20)) {
                hasSeekedNearEnd = true;
                isNaturalEnd = false;
            }
        });
        audio.addEventListener('seeking', () => {
            const dur = getDuration();
            if (isDualPlaying && sync.userSeeking && dur && (dur - getCurrentTime() <= 20)) {
                hasSeekedNearEnd = true;
                isNaturalEnd = false;
            }
        });

        wrapper.addEventListener('pointerdown', () => {
            ensureSavedAudioEffectUnlocked();
        }, { passive: true, capture: true });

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

        if (volGroup) {
            volGroup.addEventListener('click', (event) => event.stopPropagation());
            if (!isMobileMode) {
                volGroup.addEventListener('pointerenter', () => setVolumeOpen(true));
                volGroup.addEventListener('pointerleave', () => setVolumeOpen(false));
            }
        }

        settingsBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(!settingsPanel.classList.contains('is-open'));
            showControls(settingsPanel.classList.contains('is-open'));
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
                lastDragEndTime = Date.now();
            };
            grabberArea.addEventListener('pointerup', endDrag);
            grabberArea.addEventListener('pointercancel', endDrag);
        }

        makeDraggable(settingsPanel, settingsGrabberArea);
        makeDraggable(qualityPanel, qualityGrabberArea);
        makeDraggable(sleepPanel, sleepGrabberArea);
        makeDraggable(audioEffectsPanel, audioEffectsGrabberArea);
        makeDraggable(speedPanel, speedGrabberArea);
        makeDraggable(subtitlesPanel, subtitlesGrabberArea);
        makeDraggable(substylePanel, substyleGrabberArea);

        settingsPanel.addEventListener('click', (evt) => evt.stopPropagation());
        qualityPanel.addEventListener('click', (evt) => evt.stopPropagation());
        sleepPanel.addEventListener('click', (evt) => evt.stopPropagation());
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

        if (endFsBtn) {
            endFsBtn.addEventListener('click', (evt) => {
                evt.stopPropagation();
                exitFullscreen();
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
                updateTime(true);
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
            clearWatchdog();
            freezeBothStreams();
            isScrubbing = true;
            clearTimeout(hideTimeout);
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
            lastDragEndTime = Date.now();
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
                updateTime(true);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                event.stopPropagation();
                setCurrentTime(Math.min(duration, getCurrentTime() + 5));
                updateTime(true);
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
            updateTime(true);
            showControls();
        }

        function seekToPercent(pct) {
            const dur = getDuration();
            if (!dur) return;
            setCurrentTime((pct / 100) * dur);
            updateTime(true);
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

        qualityRow.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            qualityPanel.style.transform = '';
            qualityPanel.classList.add('is-open');
            qualityPanel.setAttribute('aria-hidden', 'false');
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

        sleepRow.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            sleepPanel.style.transform = '';
            sleepPanel.classList.add('is-open');
            sleepPanel.setAttribute('aria-hidden', 'false');
        });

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
                audioEffectsPanel.style.transform = '';
                audioEffectsPanel.classList.add('is-open');
                audioEffectsPanel.setAttribute('aria-hidden', 'false');
            });

            audioEffectItems.forEach(item => {
                item.addEventListener('click', () => {
                    const mode = item.getAttribute('data-audio-fx');
                    hasUnlockedAudioOnGesture = true;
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
                showToast('Subtitle style reset', 1500);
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
        });

        speedSlider.addEventListener('input', (evt) => {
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
            video.loop = isLooping && !isDualPlaying;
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
            setSettingsOpen(false);
            statsOverlay.classList.toggle('is-visible');
            if (statsOverlay.classList.contains('is-visible')) {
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
            if (topVideoInfo) {
                topVideoInfo.addEventListener('click', (evt) => {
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
                if (mobileDescBody) {
                    mobileDescBody.addEventListener('click', (evt) => {
                        const tsLink = evt.target.closest('.desc-timestamp-link');
                        if (tsLink) {
                            evt.preventDefault();
                            evt.stopPropagation();
                            const secs = parseInt(tsLink.getAttribute('data-seek-time'), 10);
                            if (Number.isFinite(secs)) {
                                setCurrentTime(secs);
                                updateTime(true);
                                showToast(`Jumped to ${formatTime(secs)}`, 1600);
                                if (!sync.wantPlaying) playMedia(true);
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
                            lastDragEndTime = Date.now();
                        };
                        el.addEventListener('pointerup', finishDescDrag);
                        el.addEventListener('pointercancel', finishDescDrag);
                    };
                    if (mobileDescGrabber) bindDescDrag(mobileDescGrabber);
                    if (mobileDescHeader) bindDescDrag(mobileDescHeader);
                }
            }

            if (mobileMoreSheet) {
                mobileMoreSheet.addEventListener('click', (evt) => evt.stopPropagation());
                mobileMoreSheet.querySelectorAll('.mobile-rec-card').forEach(card => {
                    card.addEventListener('click', (evt) => {
                        evt.stopPropagation();
                        navigateToVideo(card.getAttribute('data-video-id'));
                    });
                });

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
                    lastDragEndTime = Date.now();
                };

                mobileMoreSheet.addEventListener('pointerup', endSheetDrag);
                mobileMoreSheet.addEventListener('pointercancel', endSheetDrag);
            }

            let gActive = false;
            let gPointerId = null;
            let gStartX = 0;
            let gStartY = 0;
            let gLastDy = 0;
            let gMoved = false;
            let gType = null;
            let gHoldTimer = null;
            let gSheetHeight = 220;
            let gBottomPullOnly = false;
            let gFromBottomCenter = false;

            let lastTapTime = 0;
            let lastTapZone = '';
            let doubleTapAccum = 0;
            let singleTapTimer = null;
            let doubleTapResetTimer = null;

            function startHold2x() {
                if (isScreenLocked || isPinchZooming || isHolding2x || getPrimaryMedia().paused || !sync.wantPlaying || isAnyPanelOpen()) return;
                isHolding2x = true;
                setPlaybackRate(2, false);
                if (mobileSpeedPill) mobileSpeedPill.classList.add('is-visible');
            }

            function stopHold2x() {
                clearTimeout(gHoldTimer);
                if (!isHolding2x) return;
                isHolding2x = false;
                setPlaybackRate(currentPlaybackRate, false);
                if (mobileSpeedPill) mobileSpeedPill.classList.remove('is-visible');
            }

            function getTouchDistance(touches) {
                if (!touches || touches.length < 2) return 0;
                const dx = touches[1].clientX - touches[0].clientX;
                const dy = touches[1].clientY - touches[0].clientY;
                return Math.hypot(dx, dy);
            }

            wrapper.addEventListener('touchstart', (evt) => {
                if (isScreenLocked) return;
                if (!evt.touches || evt.touches.length < 2) return;
                if (endOverlay.classList.contains('is-visible') || isAnyPanelOpen()) return;
                gActive = false;
                clearTimeout(gHoldTimer);
                clearTimeout(singleTapTimer);
                stopHold2x();

                const dist = getTouchDistance(evt.touches);
                if (dist > 8) {
                    isPinchZooming = true;
                    pinchStartDist = dist;
                    pinchStartScale = videoZoomScale;
                }
            }, { passive: true });

            wrapper.addEventListener('touchmove', (evt) => {
                if (isScreenLocked) return;
                if (!isPinchZooming || !evt.touches || evt.touches.length < 2) return;
                if (evt.cancelable) evt.preventDefault();
                const dist = getTouchDistance(evt.touches);
                if (pinchStartDist > 0 && dist > 0) {
                    const nextScale = Math.max(1, Math.min(4, pinchStartScale * (dist / pinchStartDist)));
                    if (Math.abs(nextScale - videoZoomScale) > 0.005) {
                        videoZoomScale = nextScale;
                        applyVideoTransform();
                        ambientController.syncBounds();
                        showToast(videoZoomScale <= 1.03 ? 'Original' : `${videoZoomScale.toFixed(1)}x`, 900);
                    }
                }
            }, { passive: false });

            const finishPinchZoom = (evt) => {
                if (!isPinchZooming) return;
                if (evt.touches && evt.touches.length >= 2) return;
                isPinchZooming = false;
                if (videoZoomScale < 1.04) {
                    videoZoomScale = 1;
                    applyVideoTransform();
                }
                ambientController.syncBounds();
                lastDragEndTime = Date.now();
            };

            wrapper.addEventListener('touchend', finishPinchZoom, { passive: true });
            wrapper.addEventListener('touchcancel', finishPinchZoom, { passive: true });

            wrapper.addEventListener('pointerdown', (evt) => {
                if (isScreenLocked || isPinchZooming) return;
                if (evt.button !== 0 && evt.pointerType === 'mouse') return;
                if (endOverlay.classList.contains('is-visible')) return;
                if (evt.target && evt.target.closest('.progress-container, .mobile-stats-pill')) return;

                const isBottomPullTarget = isInFullscreen() && hasRecommendations && Boolean(
                    evt.target.closest('.bottom-area') &&
                    !evt.target.closest('.progress-container, .mobile-stats-pill, button, a, .time-display-pill')
                );

                if (evt.target !== wrapper && evt.target !== video && evt.target !== controls && !isBottomPullTarget) return;

                const rect = wrapper.getBoundingClientRect();
                const relX = rect.width ? (evt.clientX - rect.left) / rect.width : 0.5;
                const relY = rect.height ? (evt.clientY - rect.top) / rect.height : 0.5;

                gActive = true;
                gPointerId = evt.pointerId;
                gStartX = evt.clientX;
                gStartY = evt.clientY;
                gLastDy = 0;
                gMoved = false;
                gType = null;
                gBottomPullOnly = isBottomPullTarget;
                gFromBottomCenter = isBottomPullTarget || (relX >= 0.15 && relX <= 0.85 && relY >= 0.62);
                gSheetHeight = mobileMoreSheet ? (mobileMoreSheet.offsetHeight || 220) : 220;

                clearTimeout(gHoldTimer);
                if (!gBottomPullOnly) {
                    gHoldTimer = setTimeout(() => {
                        if (gActive && !gMoved && !isPinchZooming && !isScreenLocked) {
                            startHold2x();
                        }
                    }, 450);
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

                if (!gMoved && Math.hypot(dx, dy) > 10) {
                    gMoved = true;
                    clearTimeout(gHoldTimer);
                }

                if (isHolding2x || isAnyPanelOpen()) return;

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
                    lastDragEndTime = Date.now();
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

                if (gMoved || Date.now() - lastDragEndTime < 220) return;

                if (isAnyPanelOpen()) {
                    closeAllPanels();
                    showControls();
                    return;
                }

                const rect = wrapper.getBoundingClientRect();
                const relX = rect.width ? (evt.clientX - rect.left) / rect.width : 0.5;
                const zone = relX < 0.35 ? 'left' : (relX > 0.65 ? 'right' : 'center');
                const now = Date.now();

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
                        updateTime(true);
                    }
                    triggerSeekFeedback(zone, doubleTapAccum);
                    return;
                }

                lastTapTime = now;
                lastTapZone = zone;
                doubleTapAccum = 0;

                const toggleHud = () => {
                    if (isControlsVisible && !getPrimaryMedia().paused && sync.wantPlaying) {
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
        } else {
            wrapper.addEventListener('click', (event) => {
                if (Date.now() - lastDragEndTime < 200) return;
                if (event.target !== wrapper && event.target !== video) return;
                const anyOpen = isAnyPanelOpen();
                closeAllPanels();
                if (anyOpen) return;
                togglePlay();
                showControls();
            });

            let lastMouseMove = 0;
            wrapper.addEventListener('mousemove', () => {
                const now = Date.now();
                if (now - lastMouseMove > 50) {
                    lastMouseMove = now;
                    showControls();
                }
            });
            wrapper.addEventListener('mouseleave', () => {
                if (!getPrimaryMedia().paused && !isAnyPanelOpen()) {
                    hideControls();
                }
            });
        }

        video.addEventListener('contextmenu', (event) => event.preventDefault());
        wrapper.addEventListener('contextmenu', (event) => event.preventDefault());

        document.addEventListener('click', (event) => {
            if (!controls.contains(event.target) && !endOverlay.contains(event.target)) {
                closeAllPanels();
            }
        });

        if (isMobileMode && currentAudioEffect !== 'off') {
            setAudioEffectMode(currentAudioEffect, !isAutoplayLaunch, true);
        }

        updateTime(true);
        setBuffering(true, true);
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