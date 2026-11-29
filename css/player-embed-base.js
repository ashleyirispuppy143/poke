(function() {
    const config = window.__POKE_EMBED_DATA__;
    if (!config) return;

    const videoId = String(config.v || '');
    const encodedVideoId = encodeURIComponent(videoId);
    const actualHost = String(config.actualHost || 'poketube.fun');
    const invMeta = config.invMeta || {};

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
        return function getVideoUrl(itag, retryNonce) {
            const vp = vPathTemplate.replace('&itag=18', '&itag=' + (itag || 18));
            const baseUrl = vidBase + vp + '&sig=' + sig;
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

    function buildQualityList(rawFormats) {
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

            let score = support === 'probably' ? 1000 : 500;
            if (!isHdr) score += 200;
            if (fpsNum >= 48) score += 100;

            if (isMuxed18) {
                score += 400;
            } else if (/avc1|h264/i.test(tLower) || /h264|avc/i.test(encLower)) {
                score += 40;
            } else if (/vp9|vp09/i.test(tLower) || /vp9/i.test(encLower)) {
                score += 35;
            } else if (/av01|av1/i.test(tLower) || /av01|av1/i.test(encLower)) {
                score += 20;
            } else {
                score += 10;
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
            score: 1600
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

    function pickDefaultQuality(qualities, forcedQuality, fallback360) {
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

    if (window._failsBotCheck || (window.self === window.top)) return;

    const getVideoUrl = createUrlBuilder(config);

    const playIcon = 'M8 5v14l11-7z';
    const pauseIcon = 'M6 19h4V5H6v14zm8-14v14h4V5h-4z';
    const volIcon = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z';
    const muteIcon = 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z';
    const settingsIcon = 'M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49-.12-.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z';
    const fullscreenIcon = 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z';
    const speedIcon = 'M10 8v8l6-4-6-4zm2-6C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z';
    const loopIcon = 'M7 7h11v3l4-4-4-4v3H5v6h2V7zm10 10H6v-3l-4 4 4 4v-3h13v-6h-2v4z';
    const moreIcon = 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h7V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7H5V5z';
    const chevronIcon = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z';
    const qualityIcon = 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z';
    const codeIcon = 'M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z';
    const statsIcon = 'M19 8h-1.81c-.45-.78-1.07-1.45-1.82-1.96l1.06-1.06-1.42-1.42-1.43 1.43C12.85 4.8 12.44 4.75 12 4.75s-.85.05-1.58.24L8.99 3.56 7.57 4.98 8.63 6.04C7.88 6.55 7.26 7.22 6.81 8H5v2h1.09c-.05.33-.09.66-.09 1v1H4v2h2v1c0 .34.04.67.09 1H5v2h1.81c1.04 1.79 2.97 3 5.19 3s4.15-1.21 5.19-3H19v-2h-1.09c.05-.33.09-.66.09-1v-1h2v-2h-2v-1c0-.34-.04-.67-.09-1H19V8zm-6 8h-2v-2h2v2zm0-4h-2V8h2v4z';
    const checkIcon = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';
    const ccIcon = 'M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z';

    if (config.mode === 'audio') {
        const playerLink = document.querySelector('.player-link');
        const wrapper = document.querySelector('.audio-wrapper');
        if (!playerLink || !wrapper) return;

        playerLink.addEventListener('click', (e) => {
            e.preventDefault();
            playerLink.style.display = 'none';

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
                <div class="progress-container" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" style="flex: 1; margin: 0 12px;">
                    <div class="progress-fill"></div>
                    <div class="progress-thumb"></div>
                </div>
                <button class="audio-extra-btn audio-loop-btn" type="button" title="Loop"><svg viewBox="0 0 24 24" fill="currentColor"><path d="${loopIcon}"/></svg></button>
                <button class="audio-extra-btn audio-speed-btn" type="button" title="Speed"><svg viewBox="0 0 24 24" fill="currentColor"><path d="${speedIcon}"/></svg></button>
                <a href="/" target="_blank" rel="noopener noreferrer"><img src="/css/logo-poke.svg?v=10112026" class="audio-logo"></a>
            `;

            const audio = document.createElement('audio');
            audio.autoplay = true;

            wrapper.appendChild(audio);
            wrapper.appendChild(controls);

            const playBtn = controls.querySelector('.play-pause-btn');
            const playPath = controls.querySelector('.play-path');
            const muteBtn = controls.querySelector('.mute-btn');
            const mutePath = controls.querySelector('.mute-path');
            const timeEl = controls.querySelector('.time-display');
            const progContainer = controls.querySelector('.progress-container');
            const progFill = controls.querySelector('.progress-fill');
            const progThumb = controls.querySelector('.progress-thumb');
            const loopBtn = controls.querySelector('.audio-loop-btn');
            const speedBtn = controls.querySelector('.audio-speed-btn');
            const toastEl = controls.querySelector('.toast-indicator');

            let isIntendedToPlay = true;
            let retryCount = 0;
            let isScrubbing = false;
            let toastTimeout = null;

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

            function updateTime() {
                if (isScrubbing) return;
                const dur = audio.duration || 0;
                const cur = audio.currentTime || 0;
                timeEl.innerText = formatTime(cur) + ' / ' + formatTime(dur);
                const p = dur ? (cur / dur) * 100 : 0;
                progFill.style.width = p + '%';
                progThumb.style.left = p + '%';
            }

            function seekFromEvent(evt) {
                const dur = audio.duration;
                if (!dur) return;
                const r = progContainer.getBoundingClientRect();
                const p = Math.max(0, Math.min(1, (evt.clientX - r.left) / r.width));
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
                progContainer.setPointerCapture(evt.pointerId);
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
            audio.addEventListener('durationchange', updateTime);
            audio.addEventListener('ended', () => {
                if (!audio.loop) {
                    isIntendedToPlay = false;
                    playPath.setAttribute('d', playIcon);
                }
            });
            audio.addEventListener('error', () => {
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

            loadAudio();
        });

        playerLink.click();
        return;
    }

    const playerLink = document.querySelector('.player-link');
    const wrapper = document.querySelector('.video-wrapper');
    const logoLink = wrapper ? wrapper.querySelector('.logo-link') : null;
    if (!playerLink || !wrapper) return;

    const urlParams = new URLSearchParams(window.location.search);
    let forcedQuality = urlParams.get('forcequality') || config.forcequality || document.body.getAttribute('data-forcequality') || '';
    try {
        if (window.frameElement && window.frameElement.hasAttribute('forcequality')) {
            forcedQuality = window.frameElement.getAttribute('forcequality') || forcedQuality;
        }
    } catch (e) {}

    playerLink.addEventListener('click', (e) => {
        if (e) e.preventDefault();

        playerLink.style.display = 'none';
        if (logoLink) logoLink.style.display = 'none';

        const { qualities, fallback360 } = buildQualityList(invMeta.formats);
        let activeQualityObj = pickDefaultQuality(qualities, forcedQuality, fallback360);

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
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('controlsList', 'nodownload noremoteplayback');
        video.setAttribute('decoding', 'async');
        if ('disablePictureInPicture' in video) {
            video.disablePictureInPicture = true;
        }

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

        const subtitleOverlay = document.createElement('div');
        subtitleOverlay.className = 'subtitle-overlay';

        const audio = document.createElement('audio');
        audio.className = 'custom-audio-player';
        audio.preload = 'auto';
        audio.style.display = 'none';

        const posterImg = playerLink.querySelector('.player-image');
        const posterSrc = posterImg ? (posterImg.currentSrc || posterImg.src) : '';
        if (posterSrc) {
            video.poster = posterSrc;
        }

        const endOverlay = document.createElement('div');
        endOverlay.className = 'end-overlay';
        endOverlay.innerHTML = `
            <div class="end-overlay-title">wanna watch more videos privetly? try out poke!!</div>
            <div class="end-overlay-buttons">
                <a href="/" target="_blank" rel="noopener noreferrer" class="end-btn-primary">Try out Poke</a>
                <button type="button" class="end-btn-secondary restart-btn">Restart Video</button>
            </div>
        `;

        const statsOverlayWrapper = document.createElement('div');
        statsOverlayWrapper.className = 'stats-overlay';
        statsOverlayWrapper.innerHTML = `
            <button class="stats-close" type="button" aria-label="Close stats">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
            <div class="stats-content"></div>
        `;

        const topInfoHtml = (invMeta.title || invMeta.author || invMeta.avatar) ? `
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
        ` : '';

        const recsDrawerHtml = invMeta.recommendations && invMeta.recommendations.length > 0 ? `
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

        const moreVideosBtnThumb = invMeta.firstRecThumb || posterSrc;
        const hasCaptions = Array.isArray(invMeta.captions) && invMeta.captions.length > 0;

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

        const embedForceQualityOptionsHtml = [
            `<option value="">None (Default)</option>`,
            ...qualities.map(q => `<option value="${escapeHtml(q.label)}">${escapeHtml(q.label)}</option>`)
        ].join('');

        const controls = document.createElement('div');
        controls.className = 'custom-controls';
        controls.innerHTML = `
            ${topInfoHtml}
            <div class="toast-indicator"></div>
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
                <button class="icon-btn settings-btn" type="button" title="Settings" aria-label="Settings" aria-expanded="false">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="${settingsIcon}"/>
                    </svg>
                </button>
            </div>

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

            <div class="subtitles-panel" aria-hidden="true">
                <div class="subtitles-grabber-area">
                    <div class="subtitles-panel-grabber"></div>
                </div>
                <div class="subtitles-header">
                    <span class="subtitles-header-title">Subtitles/CC</span>
                    <button type="button" class="subtitles-customize-btn">Options</button>
                </div>
                <div class="subtitles-list">
                    ${subtitlesListHtml}
                </div>
            </div>

            <div class="substyle-panel" aria-hidden="true">
                <div class="substyle-grabber-area">
                    <div class="substyle-panel-grabber"></div>
                </div>
                <div class="subtitles-header-title" style="margin-bottom: 6px;">Subtitle Options</div>
                <div class="substyle-grid">
                    <div class="substyle-row">
                        <label>Font Size</label>
                        <select class="substyle-size">
                            <option value="14">Small (75%)</option>
                            <option value="18" selected>Normal (100%)</option>
                            <option value="22">Large (125%)</option>
                            <option value="27">Extra Large (150%)</option>
                            <option value="34">Huge (200%)</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Font Color</label>
                        <select class="substyle-color">
                            <option value="#ffffff" selected>White</option>
                            <option value="#ffff00">Yellow</option>
                            <option value="#00ff00">Green</option>
                            <option value="#00ffff">Cyan</option>
                            <option value="#ffabcc">Pink</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Font Family</label>
                        <select class="substyle-font">
                            <option value='"PokeTube Flex", Arial, sans-serif' selected>Default</option>
                            <option value="Arial, Helvetica, sans-serif">Sans-serif</option>
                            <option value="Georgia, serif">Serif</option>
                            <option value='"Courier New", monospace'>Monospace</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Background Color</label>
                        <select class="substyle-bgcolor">
                            <option value="0,0,0" selected>Black</option>
                            <option value="30,30,30">Dark Gray</option>
                            <option value="0,0,128">Blue</option>
                            <option value="128,0,64">Purple</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Background Opacity</label>
                        <select class="substyle-bgopacity">
                            <option value="0">0%</option>
                            <option value="0.25">25%</option>
                            <option value="0.5">50%</option>
                            <option value="0.75" selected>75%</option>
                            <option value="1">100%</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Edge Style</label>
                        <select class="substyle-edge">
                            <option value="none">None</option>
                            <option value="shadow" selected>Drop Shadow</option>
                            <option value="outline">Outline</option>
                        </select>
                    </div>
                    <div class="substyle-row">
                        <label>Position</label>
                        <select class="substyle-pos">
                            <option value="10%" selected>Bottom</option>
                            <option value="22%">Raised</option>
                            <option value="78%">Top</option>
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

            <div class="embed-popup-container" aria-hidden="true">
                <button class="embed-popup-close" type="button" aria-label="Close">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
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
            </div>

            <div class="center-play-overlay play-pause-btn" title="Play/Pause" role="button" aria-label="Play or pause" tabindex="0">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path class="play-pause-path" d="${pauseIcon}"/>
                </svg>
            </div>

            <div class="bottom-area">
                ${recsDrawerHtml}
                <div class="controls-row-top">
                    <div class="time-chapter-group" style="display: flex; align-items: center; gap: 12px;">
                        <div class="time-display-pill time-display" title="Toggle time remaining">0:00 / 0:00</div>
                        <div class="chapter-title" style="color: #fff; font-size: 14px; font-weight: 600; font-family: 'PokeTube Flex', Arial, sans-serif; text-shadow: 0 1px 3px rgba(0,0,0,0.8);"></div>
                    </div>
                    <div class="fs-group">
                        ${hasCaptions ? `
                        <button class="fs-circle-btn cc-btn" type="button" title="Subtitles/CC (c)" aria-label="Subtitles">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="${ccIcon}"/>
                            </svg>
                        </button>
                        ` : ''}
                        <button class="fs-circle-btn fs-btn" type="button" title="Fullscreen" aria-label="Fullscreen">
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="${fullscreenIcon}"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="progress-container" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                    <div class="progress-fill"></div>
                    <div class="progress-thumb"></div>
                </div>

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
            </div>
        `;

        wrapper.appendChild(audio);
        wrapper.appendChild(video);
        wrapper.appendChild(subtitleOverlay);
        wrapper.appendChild(endOverlay);
        wrapper.appendChild(statsOverlayWrapper);
        wrapper.appendChild(controls);

        let isDualPlaying = !activeQualityObj.muxed;
        let isIntendedToPlay = true;
        let isLooping = false;
        let lastVolume = 1;
        let currentPlaybackRate = 1;
        let isSwitchingQuality = false;

        let pendingSeekTime = 0;
        let videoSeekPending = false;
        let audioSeekPending = false;
        let lastKnownTime = 0;

        let lastPlayToggle = 0;
        let qualityChangeTimestamps = [];
        let hasTriggeredEnd = false;
        let lastDragEndTime = 0;

        let activeSubIdx = -1;
        let lastEnabledSubIdx = 0;

        const defaultSubStyle = {
            size: '18',
            color: '#ffffff',
            font: '"PokeTube Flex", Arial, sans-serif',
            bgColor: '0,0,0',
            bgOpacity: '0.75',
            edge: 'shadow',
            pos: '10%'
        };
        let subStyle = Object.assign({}, defaultSubStyle);
        try {
            const saved = localStorage.getItem('poke_embed_substyle');
            if (saved) subStyle = Object.assign({}, defaultSubStyle, JSON.parse(saved));
        } catch (err) {}

        function saveSubStyle() {
            try {
                localStorage.setItem('poke_embed_substyle', JSON.stringify(subStyle));
            } catch (err) {}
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

        function getSubEdgeCss(edge) {
            if (edge === 'outline') {
                return '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000';
            }
            if (edge === 'shadow') {
                return '0 2px 4px rgba(0,0,0,0.9)';
            }
            return 'none';
        }

        function applySubStyle() {
            subtitleOverlay.style.bottom = subStyle.pos;
            const cues = subtitleOverlay.querySelectorAll('.subtitle-cue');
            cues.forEach(cueEl => {
                cueEl.style.fontSize = subStyle.size + 'px';
                cueEl.style.color = subStyle.color;
                cueEl.style.fontFamily = subStyle.font;
                cueEl.style.backgroundColor = `rgba(${subStyle.bgColor}, ${subStyle.bgOpacity})`;
                cueEl.style.textShadow = getSubEdgeCss(subStyle.edge);
            });
        }

        const entityDecoder = document.createElement('textarea');
        function parseCaptionText(raw) {
            if (!raw) return '';
            const text = String(raw)
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<[^>]*>/g, '')
                .replace(/\\r\\n|\\n|\\r/g, '\n')
                .replace(/\\t/g, '    ');
            entityDecoder.innerHTML = text;
            let decoded = entityDecoder.value;
            if (/&(?:#\d+|#x[\da-f]+|[a-z]+);/i.test(decoded)) {
                entityDecoder.innerHTML = decoded;
                decoded = entityDecoder.value;
            }
            return decoded.replace(/\r\n|\r/g, '\n').trim();
        }

        function renderActiveCues() {
            subtitleOverlay.innerHTML = '';
            if (activeSubIdx < 0 || !video.textTracks || !video.textTracks[activeSubIdx]) return;
            const track = video.textTracks[activeSubIdx];
            const cues = track.activeCues;
            if (!cues || cues.length === 0) return;
            for (let i = 0; i < cues.length; i++) {
                const parsed = parseCaptionText(cues[i].text);
                if (!parsed) continue;
                const span = document.createElement('span');
                span.className = 'subtitle-cue';
                span.textContent = parsed;
                subtitleOverlay.appendChild(span);
            }
            applySubStyle();
        }

        function setSubtitleTrack(idx, silent = false, shouldSave = true) {
            activeSubIdx = idx;
            if (idx >= 0) lastEnabledSubIdx = idx;
            if (shouldSave) saveSubPref(idx);
            if (video.textTracks) {
                for (let i = 0; i < video.textTracks.length; i++) {
                    const t = video.textTracks[i];
                    t.oncuechange = null;
                    if (i === idx) {
                        t.mode = 'hidden';
                        t.oncuechange = renderActiveCues;
                    } else {
                        t.mode = 'disabled';
                    }
                }
            }
            renderActiveCues();

            const subValEl = controls.querySelector('.subtitles-value');
            const ccBtnEl = controls.querySelector('.cc-btn');
            const subItems = controls.querySelectorAll('.subtitle-list-item');

            subItems.forEach(item => {
                const itemIdx = parseInt(item.getAttribute('data-sub-idx'), 10);
                item.classList.toggle('is-active', itemIdx === idx);
            });

            if (idx >= 0 && invMeta.captions[idx]) {
                if (subValEl) subValEl.innerText = invMeta.captions[idx].label;
                if (ccBtnEl) ccBtnEl.classList.add('is-active');
                if (!silent) showToast(`Subtitles: ${invMeta.captions[idx].label}`, 1800);
            } else {
                if (subValEl) subValEl.innerText = 'Off';
                if (ccBtnEl) ccBtnEl.classList.remove('is-active');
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

        const playPauseBtn = controls.querySelector('.play-pause-btn');
        const playPausePathEl = controls.querySelector('.play-pause-path');
        const muteBtn = controls.querySelector('.mute-btn');
        const mutePathEl = controls.querySelector('.mute-path');
        const volGroup = controls.querySelector('.vol-group');
        const volSliderBg = controls.querySelector('.volume-slider-bg');
        const volFill = controls.querySelector('.volume-slider-fill');
        const volThumb = controls.querySelector('.volume-slider-thumb');
        const fsBtn = controls.querySelector('.fs-btn');
        const ccBtn = controls.querySelector('.cc-btn');
        const progressContainer = controls.querySelector('.progress-container');
        const progressFill = controls.querySelector('.progress-fill');
        const progressThumb = controls.querySelector('.progress-thumb');
        const timeDisplay = controls.querySelector('.time-display');
        const bufferingWrapper = controls.querySelector('.buffering-wrapper');
        const moreVideosDrawer = controls.querySelector('.more-videos-drawer');
        const toastEl = controls.querySelector('.toast-indicator');

        const settingsBtn = controls.querySelector('.settings-btn');
        const settingsPanel = controls.querySelector('.settings-panel');
        const settingsGrabberArea = controls.querySelector('.settings-grabber-area');

        const qualityRow = controls.querySelector('.quality-row');
        const qualityPanel = controls.querySelector('.quality-panel');
        const qualityGrabberArea = controls.querySelector('.quality-grabber-area');
        const qualityValueEl = controls.querySelector('.quality-value');
        const qualityListItems = controls.querySelectorAll('.quality-list-item');

        const subtitlesRow = controls.querySelector('.subtitles-row');
        const subtitlesPanel = controls.querySelector('.subtitles-panel');
        const subtitlesGrabberArea = controls.querySelector('.subtitles-grabber-area');
        const subtitleListItems = controls.querySelectorAll('.subtitle-list-item');
        const subtitlesCustomizeBtn = controls.querySelector('.subtitles-customize-btn');

        const substylePanel = controls.querySelector('.substyle-panel');
        const substyleGrabberArea = controls.querySelector('.substyle-grabber-area');
        const substyleSize = controls.querySelector('.substyle-size');
        const substyleColor = controls.querySelector('.substyle-color');
        const substyleFont = controls.querySelector('.substyle-font');
        const substyleBgColor = controls.querySelector('.substyle-bgcolor');
        const substyleBgOpacity = controls.querySelector('.substyle-bgopacity');
        const substyleEdge = controls.querySelector('.substyle-edge');
        const substylePos = controls.querySelector('.substyle-pos');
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
        const statsContent = wrapper.querySelector('.stats-content');
        const statsClose = wrapper.querySelector('.stats-close');

        const restartBtn = endOverlay.querySelector('.restart-btn');
        const linkBtn = controls.querySelector('.link-btn');
        const moreVideosBtn = controls.querySelector('.more-videos-pill');

        let toastTimeout = null;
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

        function getPrimaryMedia() {
            return isDualPlaying ? audio : video;
        }

        function getDuration() {
            const pm = getPrimaryMedia();
            return Number.isFinite(pm.duration) && pm.duration > 0
                ? pm.duration
                : (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0);
        }

        function getCurrentTime() {
            const pm = getPrimaryMedia();
            const t = pm.currentTime || 0;
            if (t > 0) {
                lastKnownTime = t;
                return t;
            }
            return lastKnownTime;
        }

        function setCurrentTime(t) {
            lastKnownTime = t;
            video.currentTime = t;
            if (isDualPlaying && audio.getAttribute('src')) {
                audio.currentTime = t;
            }
        }

        let showRemainingTime = false;
        let retryCount = 0;
        let retryTimer = null;
        const maxAdaptiveRetries = 2;
        const maxMuxedRetries = 4;
        let isRetrying = false;
        let lastWidth = '';
        let lastText = '';
        let isRafPending = false;
        let hideTimeout = null;
        let isScrubbing = false;
        let statsUpdateInterval = null;
        let isNaturalEnd = true;
        let hasSeekedNearEnd = false;
        const sCPN = Math.random().toString(36).substring(2, 14).toUpperCase();

        function updatePlayPauseUI() {
            if (isIntendedToPlay) {
                playPausePathEl.setAttribute('d', pauseIcon);
            } else {
                playPausePathEl.setAttribute('d', playIcon);
                controls.style.opacity = '1';
                wrapper.style.cursor = 'default';
                clearTimeout(hideTimeout);
            }
            if ('mediaSession' in navigator) {
                navigator.mediaSession.playbackState = isIntendedToPlay ? 'playing' : 'paused';
            }
        }

        function playMedia() {
            const dur = getDuration();
            if (hasTriggeredEnd || (dur > 0 && getCurrentTime() >= dur - 0.25)) {
                setCurrentTime(0);
            }
            isIntendedToPlay = true;
            hasTriggeredEnd = false;
            updatePlayPauseUI();
            if (isDualPlaying) {
                if (!videoSeekPending && !audioSeekPending) {
                    audio.play().catch(() => {});
                    video.play().catch(() => {});
                }
            } else {
                if (!videoSeekPending) {
                    video.play().catch(() => {});
                }
            }
        }

        function pauseMedia() {
            isIntendedToPlay = false;
            updatePlayPauseUI();
            video.pause();
            if (isDualPlaying) audio.pause();
        }

        function togglePlay() {
            const now = Date.now();
            if (now - lastPlayToggle < 300) return;
            lastPlayToggle = now;

            if (getPrimaryMedia().paused || !isIntendedToPlay) {
                playMedia();
            } else {
                pauseMedia();
            }
        }

        if ('mediaSession' in navigator) {
            navigator.mediaSession.setActionHandler('play', playMedia);
            navigator.mediaSession.setActionHandler('pause', pauseMedia);
            navigator.mediaSession.setActionHandler('seekbackward', (details) => {
                setCurrentTime(Math.max(getCurrentTime() - (details.seekOffset || 10), 0));
                updateTime();
            });
            navigator.mediaSession.setActionHandler('seekforward', (details) => {
                const dur = getDuration();
                setCurrentTime(Math.min(getCurrentTime() + (details.seekOffset || 10), dur || 0));
                updateTime();
            });
            navigator.mediaSession.setActionHandler('seekto', (details) => {
                setCurrentTime(details.seekTime);
                updateTime();
            });
        }

        function updateVolumeUI() {
            const effectiveVolume = isDualPlaying ? (audio.muted ? 0 : audio.volume) : (video.muted ? 0 : video.volume);
            const pct = effectiveVolume * 100;
            if (volFill) volFill.style.height = pct + '%';
            if (volThumb) volThumb.style.bottom = pct + '%';
            if (mutePathEl) mutePathEl.setAttribute('d', effectiveVolume <= 0 ? muteIcon : volIcon);
        }

        function setMediaVolume(val) {
            lastVolume = val;
            if (isDualPlaying) {
                audio.volume = val;
                audio.muted = (val === 0);
                video.muted = true;
            } else {
                video.volume = val;
                video.muted = (val === 0);
            }
            updateVolumeUI();
        }

        function setPlaybackRate(r) {
            currentPlaybackRate = r;
            video.playbackRate = r;
            audio.playbackRate = r;
        }

        function setBuffering(isBuffering) {
            if (isBuffering) {
                bufferingWrapper.classList.add('is-buffering');
                playPauseBtn.style.display = 'none';
            } else {
                bufferingWrapper.classList.remove('is-buffering');
                playPauseBtn.style.display = 'flex';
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
            activeQualityObj = qualityObj;
            const cand = getActiveCandidate();
            const wasDual = isDualPlaying;
            isDualPlaying = !cand.muxed;

            pendingSeekTime = Math.max(0, timeToSeek || 0);
            lastKnownTime = pendingSeekTime;
            videoSeekPending = pendingSeekTime > 0;
            video.loop = isLooping && !isDualPlaying;

            setBuffering(true);
            if (!silent) {
                isSwitchingQuality = true;
                showToast(`Switching to ${qualityObj.label}...`, 0);
            }

            updateQualityUI();

            if (isDualPlaying) {
                const canReuseAudio = wasDual && !forceReloadAudio && !nonce && Boolean(audio.getAttribute('src')) && audio.readyState >= 1;
                video.muted = true;
                video.src = getVideoUrl(cand.itag, nonce);
                video.playbackRate = currentPlaybackRate;

                if (canReuseAudio) {
                    audioSeekPending = false;
                    if (!audio.paused) audio.pause();
                    audio.currentTime = pendingSeekTime;
                    audio.playbackRate = currentPlaybackRate;
                } else {
                    audioSeekPending = pendingSeekTime > 0;
                    audio.src = getVideoUrl(140, nonce);
                    audio.playbackRate = currentPlaybackRate;
                }

                if (isIntendedToPlay && !videoSeekPending && !audioSeekPending) {
                    audio.play().catch(() => {});
                    video.play().catch(() => {});
                }
            } else {
                audioSeekPending = false;
                audio.pause();
                audio.removeAttribute('src');
                audio.load();

                video.src = getVideoUrl(cand.itag, nonce);
                video.muted = (lastVolume === 0);
                video.playbackRate = currentPlaybackRate;
                if (isIntendedToPlay && !videoSeekPending) {
                    video.play().catch(() => {});
                }
            }
            setMediaVolume(lastVolume);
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

        function syncSubstyleInputs() {
            if (substyleSize) substyleSize.value = subStyle.size;
            if (substyleColor) substyleColor.value = subStyle.color;
            if (substyleFont) substyleFont.value = subStyle.font;
            if (substyleBgColor) substyleBgColor.value = subStyle.bgColor;
            if (substyleBgOpacity) substyleBgOpacity.value = subStyle.bgOpacity;
            if (substyleEdge) substyleEdge.value = subStyle.edge;
            if (substylePos) substylePos.value = subStyle.pos;
        }
        syncSubstyleInputs();
        applySubStyle();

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
                    if (matchedIdx >= 0) {
                        setSubtitleTrack(matchedIdx, true, false);
                    }
                } else {
                    lastEnabledSubIdx = matchedIdx >= 0 ? matchedIdx : 0;
                    setSubtitleTrack(-1, true, false);
                }
            } else {
                const defaultIdx = findMatchingSubIdx(browserLangs, '');
                if (defaultIdx >= 0) {
                    setSubtitleTrack(defaultIdx, true, false);
                }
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

        let isVolScrubbing = false;
        function handleVolumeEvent(evt) {
            if (!volSliderBg) return;
            const rect = volSliderBg.getBoundingClientRect();
            const y = evt.clientY - rect.top;
            const p = Math.max(0, Math.min(1, 1 - (y / rect.height)));
            setMediaVolume(p);
        }

        function setVolumeOpen(open) {
            volGroup.classList.toggle('is-volume-open', open);
        }

        function setSettingsOpen(open) {
            if (open) {
                setVolumeOpen(false);
                if (speedPanel) speedPanel.classList.remove('is-open');
                if (qualityPanel) qualityPanel.classList.remove('is-open');
                if (subtitlesPanel) subtitlesPanel.classList.remove('is-open');
                if (substylePanel) substylePanel.classList.remove('is-open');
                if (embedPanel) embedPanel.classList.remove('is-open');
            }
            settingsPanel.style.transform = '';
            settingsPanel.classList.toggle('is-open', open);
            settingsPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
            settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        function closeAllPanels() {
            setSettingsOpen(false);
            setVolumeOpen(false);
            if (moreVideosDrawer) moreVideosDrawer.classList.remove('is-open');
            [speedPanel, qualityPanel, subtitlesPanel, substylePanel, embedPanel, settingsPanel].forEach(p => {
                if (p) {
                    p.classList.remove('is-open');
                    p.setAttribute('aria-hidden', 'true');
                    p.style.transform = '';
                }
            });
        }

        function showRuntimeError() {
            clearTimeout(retryTimer);
            isRetrying = false;
            closeAllPanels();
            setBuffering(false);
            pauseMedia();
            video.removeAttribute('poster');
            video.style.display = 'none';
            audio.style.display = 'none';
            controls.style.display = 'none';
            playerLink.style.display = 'none';
            if (logoLink) logoLink.style.display = '';
            wrapper.style.backgroundColor = '#212121';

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
                errContainer.style.backgroundColor = '#212121';
                errContainer.innerHTML = `
                    <svg class="error-icon" viewBox="0 0 24 24" style="color: #aaaaaa;">
                        <path fill="currentColor" d="M12,2C6.48,2,2,6.48,2,12c0,5.52,4.48,10,10,10s10-4.48,10-10C22,6.48,17.52,2,12,2z M13,17h-2v-2h2V17z M13,13h-2V7h2V13z"/>
                    </svg>
                    <div class="error-text">
                        <div class="error-title" style="margin-bottom: 12px;">Video playback failed</div>
                        <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
                            <button class="embed-btn retry-btn" type="button" style="cursor: pointer;">Retry</button>
                            <a href="/watch?v=${encodedVideoId}" target="_blank" rel="noopener noreferrer" style="color: #ffabcc; text-decoration: none; font-size: 16px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; font-family: 'PokeTube Flex', Arial, sans-serif;">
                                Watch on Poke
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                            </a>
                        </div>
                    </div>
                `;
                wrapper.appendChild(errContainer);

                const retryButton = errContainer.querySelector('.retry-btn');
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
                    if (posterSrc) video.poster = posterSrc;

                    isIntendedToPlay = true;
                    updatePlayPauseUI();
                    loadQuality(activeQualityObj, getCurrentTime(), Date.now(), true, true);
                });
            } else {
                errContainer.style.display = 'flex';
            }
        }

        function queueRetry(source) {
            if (isRetrying) return;
            setBuffering(true);

            const cand = getActiveCandidate();

            if (!cand.muxed) {
                if (source === 'video' && activeQualityObj.candidateIdx + 1 < activeQualityObj.candidates.length) {
                    isRetrying = true;
                    activeQualityObj.candidateIdx++;
                    clearTimeout(retryTimer);
                    retryTimer = setTimeout(() => {
                        isRetrying = false;
                        loadQuality(activeQualityObj, getCurrentTime(), Date.now() + '-c' + activeQualityObj.candidateIdx, true, false);
                    }, 500);
                    return;
                }

                if (retryCount < maxAdaptiveRetries) {
                    isRetrying = true;
                    retryCount++;
                    clearTimeout(retryTimer);
                    retryTimer = setTimeout(() => {
                        isRetrying = false;
                        loadQuality(activeQualityObj, getCurrentTime(), Date.now() + '-' + retryCount, true, source === 'audio');
                    }, 900);
                    return;
                }

                const failedLabel = activeQualityObj.label;
                retryCount = 0;
                isRetrying = false;
                isSwitchingQuality = false;
                clearTimeout(retryTimer);
                loadQuality(fallback360, getCurrentTime(), Date.now() + '-fb', true, true);
                showToast(`${failedLabel} failed, switched to ${fallback360.label}`, 3000);
                return;
            }

            if (retryCount >= maxMuxedRetries) {
                showRuntimeError();
                return;
            }

            isRetrying = true;
            retryCount++;
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
                isRetrying = false;
                loadQuality(activeQualityObj, getCurrentTime(), Date.now() + '-' + retryCount, true, true);
            }, 900);
        }

        function updateTime() {
            if (isRafPending) return;
            isRafPending = true;
            requestAnimationFrame(() => {
                const pm = getPrimaryMedia();
                const duration = getDuration();
                const current = Number.isFinite(pm.currentTime) && pm.currentTime > 0 ? pm.currentTime : lastKnownTime;
                if (Number.isFinite(pm.currentTime) && pm.currentTime > 0) {
                    lastKnownTime = pm.currentTime;
                }
                const p = duration ? Math.max(0, Math.min(100, (current / duration) * 100)) : 0;
                const newWidth = p + '%';

                if (lastWidth !== newWidth) {
                    progressFill.style.width = newWidth;
                    progressThumb.style.left = newWidth;
                    progressContainer.setAttribute('aria-valuenow', String(Math.round(p)));
                    lastWidth = newWidth;
                }

                const newText = showRemainingTime
                    ? `-${formatTime(duration - current)} / ${formatTime(duration)}`
                    : `${formatTime(current)} / ${formatTime(duration)}`;

                if (lastText !== newText) {
                    timeDisplay.innerText = newText;
                    lastText = newText;
                }
                isRafPending = false;
            });
        }

        function seekFromEvent(event) {
            const duration = getDuration();
            if (!duration) return;
            const r = progressContainer.getBoundingClientRect();
            const x = Math.max(0, Math.min(r.width, event.clientX - r.left));
            setCurrentTime((x / r.width) * duration);
            updateTime();
        }

        function isAnyPanelOpen() {
            const isMoreOpen = moreVideosDrawer && moreVideosDrawer.classList.contains('is-open');
            return isMoreOpen ||
                settingsPanel.classList.contains('is-open') ||
                speedPanel.classList.contains('is-open') ||
                qualityPanel.classList.contains('is-open') ||
                subtitlesPanel.classList.contains('is-open') ||
                substylePanel.classList.contains('is-open') ||
                embedPanel.classList.contains('is-open') ||
                volGroup.classList.contains('is-volume-open');
        }

        function showControls() {
            controls.style.opacity = '1';
            wrapper.style.cursor = 'default';
            clearTimeout(hideTimeout);
            hideTimeout = setTimeout(() => {
                if (!getPrimaryMedia().paused && !isAnyPanelOpen()) {
                    controls.style.opacity = '0';
                    wrapper.style.cursor = 'none';
                }
            }, 2500);
        }

        function updateSpeedState(newSpeed) {
            newSpeed = Math.max(0.25, Math.min(2, newSpeed));
            setPlaybackRate(newSpeed);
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

        function updateStats() {
            if (!statsOverlay.classList.contains('is-visible')) return;
            const vW = video.videoWidth || 0;
            const vH = video.videoHeight || 0;
            const cW = wrapper.clientWidth || 0;
            const cH = wrapper.clientHeight || 0;
            const vol = Math.round(lastVolume * 100);
            const pm = getPrimaryMedia();
            const cand = getActiveCandidate();

            let dropped = 0;
            let total = 0;
            if (typeof video.getVideoPlaybackQuality === 'function') {
                const pq = video.getVideoPlaybackQuality();
                dropped = pq.droppedVideoFrames;
                total = pq.totalVideoFrames;
            }

            let bufferHealth = 0;
            try {
                for (let i = 0; i < pm.buffered.length; i++) {
                    if (pm.buffered.start(i) <= pm.currentTime && pm.buffered.end(i) >= pm.currentTime) {
                        bufferHealth = pm.buffered.end(i) - pm.currentTime;
                        break;
                    }
                }
            } catch (err) {}

            const resStr = vW && vH ? `${vW}x${vH}` : '0x0';
            const optW = cand.width || vW;
            const optH = cand.height || vH;
            const optimalRes = `${optW}x${optH}@${cand.fps || 30}`;
            const vCodec = extractCodecName(cand.type);
            const codecStr = cand.muxed ? `${vCodec} (${cand.itag})` : `${vCodec} (${cand.itag}) / mp4a.40.2 (140)`;

            statsContent.innerHTML = `
                <div class="stats-line"><span class="stats-label">Video ID / sCPN</span><span class="stats-value">${escapeHtml(videoId)} / ${sCPN}</span></div>
                <div class="stats-line"><span class="stats-label">Viewport / Frames</span><span class="stats-value">${cW}x${cH} / ${dropped} dropped of ${total}</span></div>
                <div class="stats-line"><span class="stats-label">Current / Optimal Res</span><span class="stats-value">${resStr} / ${optimalRes}</span></div>
                <div class="stats-line"><span class="stats-label">Volume / Normalized</span><span class="stats-value">${vol}% / ${vol}% (content loudness 0.0dB)</span></div>
                <div class="stats-line"><span class="stats-label">Codecs</span><span class="stats-value">${escapeHtml(codecStr)}</span></div>
                <div class="stats-line"><span class="stats-label">Color</span><span class="stats-value">bt709 / bt709</span></div>
                <div class="stats-line"><span class="stats-label">Client</span><span class="stats-value">WEB_EMBEDDED_PLAYER</span></div>
                <div class="stats-line"><span class="stats-label">Buffer Health</span><span class="stats-value">${bufferHealth.toFixed(2)} s</span></div>
                <div class="stats-line"><span class="stats-label">Network Activity</span><span class="stats-value">${pm.networkState === 2 ? 'Downloading' : 'Idle'}</span></div>
                <div class="stats-line"><span class="stats-label">Mystery Text</span><span class="stats-value">vd:y, q:${escapeHtml(activeQualityObj.label)}, itag:${cand.itag}, r:${retryCount}</span></div>
            `;
        }

        function checkReadyWhilePaused() {
            if (isIntendedToPlay || isRetrying || videoSeekPending || audioSeekPending) return;
            const ready = isDualPlaying ? (video.readyState >= 3 && audio.readyState >= 3) : (video.readyState >= 3);
            if (ready) {
                setBuffering(false);
                if (isSwitchingQuality) {
                    isSwitchingQuality = false;
                    showToast(`Switched to ${activeQualityObj.label}`, 2000);
                    video.style.opacity = '1';
                }
            }
        }

        const bindMediaEvent = (evt, handler) => {
            video.addEventListener(evt, (event) => { if (!isDualPlaying || event.target === video) handler(event, video); });
            audio.addEventListener(evt, (event) => { if (isDualPlaying && event.target === audio) handler(event, audio); });
        };

        video.addEventListener('loadedmetadata', () => {
            video.playbackRate = currentPlaybackRate;
            if (videoSeekPending) {
                video.currentTime = pendingSeekTime;
                videoSeekPending = false;
            }
            if (activeSubIdx >= 0) {
                setSubtitleTrack(activeSubIdx, true, false);
            }
            updateTime();
        });

        audio.addEventListener('loadedmetadata', () => {
            if (!isDualPlaying) return;
            audio.playbackRate = currentPlaybackRate;
            if (audioSeekPending) {
                audio.currentTime = pendingSeekTime;
                audioSeekPending = false;
            }
            updateTime();
        });

        video.addEventListener('canplay', checkReadyWhilePaused);
        audio.addEventListener('canplay', checkReadyWhilePaused);

        bindMediaEvent('timeupdate', () => {
            const pm = getPrimaryMedia();
            if (pm.currentTime > 0 && !isRetrying) {
                if (isDualPlaying && video.readyState >= 3 && audio.readyState >= 3) {
                    if (Math.abs(pm.currentTime - pendingSeekTime) > 1.5) {
                        retryCount = 0;
                    }
                } else if (!isDualPlaying && video.readyState >= 3) {
                    if (Math.abs(pm.currentTime - pendingSeekTime) > 1.5) {
                        retryCount = 0;
                    }
                }
            }
            updateTime();
        });
        bindMediaEvent('durationchange', updateTime);

        video.addEventListener('seeked', () => {
            video.style.opacity = '1';
            if (!isRetrying && !isDualPlaying) setBuffering(false);
            checkReadyWhilePaused();
            renderActiveCues();
        });

        video.addEventListener('error', () => {
            if (video.getAttribute('src')) queueRetry('video');
        });
        audio.addEventListener('error', () => {
            if (isDualPlaying && audio.getAttribute('src')) queueRetry('audio');
        });

        function onEndedHandler() {
            if (hasTriggeredEnd || !isIntendedToPlay || isRetrying) return;
            const dur = getDuration();
            const cur = getCurrentTime();
            if (isDualPlaying && dur > 0 && (dur - cur) > 0.6) return;

            if (isLooping) {
                setCurrentTime(0);
                playMedia();
                return;
            }

            if (isNaturalEnd && !hasSeekedNearEnd && dur >= 120) {
                hasTriggeredEnd = true;
                endOverlay.classList.add('is-visible');
                controls.style.display = 'none';
                pauseMedia();
            } else {
                hasTriggeredEnd = true;
                pauseMedia();
            }
        }
        video.addEventListener('ended', onEndedHandler);
        audio.addEventListener('ended', onEndedHandler);

        setInterval(() => {
            if (!isIntendedToPlay || isRetrying) return;

            const pm = getPrimaryMedia();
            if (!pm.getAttribute('src')) return;

            const dur = getDuration();
            if (dur > 0 && getCurrentTime() >= dur - 0.25) {
                if (isLooping) {
                    setCurrentTime(0);
                    playMedia();
                    return;
                }
                if (!hasTriggeredEnd) onEndedHandler();
            }

            if (videoSeekPending || audioSeekPending) {
                setBuffering(true);
                return;
            }

            if (isDualPlaying) {
                if ((video.ended || audio.ended) && !isLooping) return;

                const vReady = video.readyState >= 3;
                const aReady = audio.readyState >= 3;
                const isBuf = document.hidden ? !aReady : (!vReady || !aReady);

                if (isBuf) {
                    setBuffering(true);
                    if (!audio.paused) audio.pause();
                    if (!video.paused) video.pause();
                } else {
                    setBuffering(false);
                    if (isSwitchingQuality) {
                        isSwitchingQuality = false;
                        showToast(`Switched to ${activeQualityObj.label}`, 2000);
                        video.style.opacity = '1';
                    }

                    const diff = audio.currentTime - video.currentTime;
                    if (!document.hidden && Math.abs(diff) > 0.3) {
                        if (Math.abs(diff) > 2.0) {
                            video.currentTime = audio.currentTime;
                        } else {
                            video.playbackRate = currentPlaybackRate * (diff > 0 ? 1.25 : 0.75);
                        }
                    } else if (Math.abs(diff) <= 0.3 && video.playbackRate !== currentPlaybackRate) {
                        video.playbackRate = currentPlaybackRate;
                    }

                    const atAudioEnd = audio.duration > 0 && audio.currentTime >= audio.duration - 0.05;
                    if (audio.paused && !atAudioEnd) audio.play().catch(() => {});

                    const atVideoEnd = video.duration > 0 && video.currentTime >= video.duration - 0.05;
                    if (video.paused && !document.hidden && !atVideoEnd) video.play().catch(() => {});
                }
            } else {
                if (video.ended && !isLooping) return;

                if (video.readyState < 3) {
                    setBuffering(true);
                    if (!video.paused) video.pause();
                } else {
                    setBuffering(false);
                    if (isSwitchingQuality) {
                        isSwitchingQuality = false;
                        showToast(`Switched to ${activeQualityObj.label}`, 2000);
                        video.style.opacity = '1';
                    }
                    const atVideoEnd = video.duration > 0 && video.currentTime >= video.duration - 0.05;
                    if (video.paused && !atVideoEnd) video.play().catch(() => {});
                }
            }
        }, 250);

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && isDualPlaying && isIntendedToPlay && !isRetrying) {
                const diff = Math.abs(video.currentTime - audio.currentTime);
                if (diff > 1.5) {
                    video.currentTime = audio.currentTime;
                }
                if (video.paused) video.play().catch(() => {});
                if (audio.paused) audio.play().catch(() => {});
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
            if (isDualPlaying && dur && (dur - getCurrentTime() <= 20)) {
                hasSeekedNearEnd = true;
                isNaturalEnd = false;
            }
        });

        volGroup.addEventListener('click', (event) => event.stopPropagation());
        volGroup.addEventListener('pointerenter', () => setVolumeOpen(true));
        volGroup.addEventListener('pointerleave', () => setVolumeOpen(false));

        settingsBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(!settingsPanel.classList.contains('is-open'));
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
            grabberArea.addEventListener('pointerup', (evt) => {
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
            });
        }

        makeDraggable(settingsPanel, settingsGrabberArea);
        makeDraggable(qualityPanel, qualityGrabberArea);
        makeDraggable(speedPanel, speedGrabberArea);
        makeDraggable(subtitlesPanel, subtitlesGrabberArea);
        makeDraggable(substylePanel, substyleGrabberArea);

        settingsPanel.addEventListener('click', (evt) => evt.stopPropagation());
        qualityPanel.addEventListener('click', (evt) => evt.stopPropagation());
        speedPanel.addEventListener('click', (evt) => evt.stopPropagation());
        subtitlesPanel.addEventListener('click', (evt) => evt.stopPropagation());
        substylePanel.addEventListener('click', (evt) => evt.stopPropagation());
        embedPanel.addEventListener('click', (evt) => evt.stopPropagation());
        statsOverlay.addEventListener('click', (evt) => evt.stopPropagation());
        controls.querySelector('.bottom-area').addEventListener('click', (evt) => evt.stopPropagation());
        endOverlay.addEventListener('click', (evt) => evt.stopPropagation());
        controls.querySelectorAll('.top-video-info a').forEach(a => {
            a.addEventListener('click', (evt) => evt.stopPropagation());
        });

        restartBtn.addEventListener('click', (evt) => {
            evt.stopPropagation();
            endOverlay.classList.remove('is-visible');
            controls.style.display = '';
            isNaturalEnd = true;
            hasTriggeredEnd = false;
            hasSeekedNearEnd = false;
            setCurrentTime(0);
            playMedia();
        });

        playPauseBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            closeAllPanels();
            togglePlay();
        });
        playPauseBtn.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                closeAllPanels();
                togglePlay();
            }
        });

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

        muteBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            closeAllPanels();
            setVolumeOpen(true);
            if (getPrimaryMedia().muted || lastVolume === 0) {
                setMediaVolume(lastVolume > 0 ? lastVolume : 1);
            } else {
                setMediaVolume(0);
            }
        });

        timeDisplay.addEventListener('click', (event) => {
            event.stopPropagation();
            showRemainingTime = !showRemainingTime;
            updateTime();
        });

        progressContainer.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            event.stopPropagation();
            closeAllPanels();
            isScrubbing = true;
            progressContainer.classList.add('is-scrubbing');
            progressContainer.setPointerCapture(event.pointerId);
            seekFromEvent(event);
        });
        progressContainer.addEventListener('pointermove', (event) => {
            if (!isScrubbing) return;
            event.preventDefault();
            seekFromEvent(event);
        });
        progressContainer.addEventListener('pointerup', (event) => {
            if (!isScrubbing) return;
            event.preventDefault();
            isScrubbing = false;
            progressContainer.classList.remove('is-scrubbing');
            try { progressContainer.releasePointerCapture(event.pointerId); } catch (err) {}
        });
        progressContainer.addEventListener('keydown', (event) => {
            const duration = getDuration();
            if (!duration) return;
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                setCurrentTime(Math.max(0, getCurrentTime() - 5));
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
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
            closeAllPanels();
            if (!document.fullscreenElement) {
                wrapper.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        });

        const SEEK_STEP = 10;
        const SEEK_STEP_BIG = 30;
        const VOLUME_STEP = 0.05;
        const SPEED_STEP = 0.25;
        let rememberedVolume = 1;

        function toggleFullscreen() {
            closeAllPanels();
            if (!document.fullscreenElement) {
                wrapper.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        }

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
            updateTime();
            showControls();
        }

        function seekToPercent(pct) {
            const dur = getDuration();
            if (!dur) return;
            setCurrentTime((pct / 100) * dur);
            updateTime();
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

            if (evt.shiftKey && (lowerKey === 'arrowright' || lowerKey === 'arrowleft')) {
                evt.preventDefault();
                seekBy(lowerKey === 'arrowright' ? SEEK_STEP_BIG : -SEEK_STEP_BIG);
                return;
            }

            const handler = keyHandlers[rawKey] || keyHandlers[lowerKey];
            if (handler) {
                evt.preventDefault();
                handler();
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
            });
        }

        function onSubstyleChange() {
            subStyle.size = substyleSize.value;
            subStyle.color = substyleColor.value;
            subStyle.font = substyleFont.value;
            subStyle.bgColor = substyleBgColor.value;
            subStyle.bgOpacity = substyleBgOpacity.value;
            subStyle.edge = substyleEdge.value;
            subStyle.pos = substylePos.value;
            saveSubStyle();
            applySubStyle();
        }

        [substyleSize, substyleColor, substyleFont, substyleBgColor, substyleBgOpacity, substyleEdge, substylePos].forEach(el => {
            if (el) el.addEventListener('change', onSubstyleChange);
        });

        if (substyleResetBtn) {
            substyleResetBtn.addEventListener('click', () => {
                subStyle = Object.assign({}, defaultSubStyle);
                syncSubstyleInputs();
                saveSubStyle();
                applySubStyle();
                showToast('Subtitle options reset', 1500);
            });
        }

        if (substyleDoneBtn) {
            substyleDoneBtn.addEventListener('click', () => {
                substylePanel.classList.remove('is-open');
                substylePanel.setAttribute('aria-hidden', 'true');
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
            showControls();
        });
        speedMinus.addEventListener('click', () => {
            updateSpeedState(parseFloat(speedSlider.value) - 0.05);
            showControls();
        });
        speedPlus.addEventListener('click', () => {
            updateSpeedState(parseFloat(speedSlider.value) + 0.05);
            showControls();
        });
        speedPresets.forEach(btn => {
            btn.addEventListener('click', () => {
                updateSpeedState(parseFloat(btn.getAttribute('data-speed')));
                showControls();
            });
        });

        loopRow.addEventListener('click', (event) => {
            event.stopPropagation();
            isLooping = !isLooping;
            video.loop = isLooping && !isDualPlaying;
            loopValue.innerText = isLooping ? 'On' : 'Off';
            showControls();
        });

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

        statsRow.addEventListener('click', (event) => {
            event.stopPropagation();
            setSettingsOpen(false);
            statsOverlay.classList.toggle('is-visible');
            if (statsOverlay.classList.contains('is-visible')) {
                updateStats();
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
                if (moreVideosDrawer && invMeta.recommendations && invMeta.recommendations.length > 0) {
                    const willOpen = !moreVideosDrawer.classList.contains('is-open');
                    setSettingsOpen(false);
                    setVolumeOpen(false);
                    moreVideosDrawer.classList.toggle('is-open', willOpen);
                    showControls();
                } else {
                    window.open('/home', '_blank');
                }
            });
        }

        wrapper.addEventListener('click', (event) => {
            if (Date.now() - lastDragEndTime < 200) return;
            if (event.target !== wrapper && event.target !== video) return;
            const anyOpen = isAnyPanelOpen();
            closeAllPanels();
            if (anyOpen) return;
            togglePlay();
            showControls();
        });

        video.addEventListener('contextmenu', (event) => event.preventDefault());
        wrapper.addEventListener('contextmenu', (event) => event.preventDefault());

        document.addEventListener('click', (event) => {
            if (!controls.contains(event.target) && !endOverlay.contains(event.target)) {
                closeAllPanels();
            }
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
                controls.style.opacity = '0';
            }
        });

        setBuffering(true);
        loadQuality(activeQualityObj, 0, null, true, true);
        playMedia();
    });
})();