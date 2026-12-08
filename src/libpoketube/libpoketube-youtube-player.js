/**
 * Poke is a Free/Libre YouTube front-end!
 *
 * This file was originally distributed under the GNU Lesser General Public
 * License (LGPL-3.0-or-later). Starting from commit 88a8acbac2, it has been
 * relicensed and is now distributed under the GNU General Public License
 * (GPL-3.0-or-later), which is the license used by the Poke project.
 *
 * See the GNU GPL license text here:
 * https://www.gnu.org/licenses/gpl-3.0.txt
 *
 * Please do not remove this notice when redistributing this file!
 */
const getdislikes = require("../libpoketube/libpoketube-dislikes.js");
const getColors = require("get-image-colors");
const config = require("../../config.json");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const { setTimeout: sleep } = require("node:timers/promises");

const UNRECOVERABLE_REASONS = new Set([
  "COPYRIGHT_BLOCKED",
  "UPLOADER_REMOVED",
  "VIDEO_UNAVAILABLE",
  "INAPPROPRIATE",
  "MEMBERS_ONLY",
  "AGE_RESTRICTED",
]);

const KNOWN_ERRORS = Object.freeze({
  COPYRIGHT_BLOCKED:
    "This video contains content from a copyright holder who has blocked it.",
  UPLOADER_REMOVED: "This video has been removed by the uploader.",
  VIDEO_UNAVAILABLE: "Video unavailable.",
  INAPPROPRIATE: "This video may be inappropriate for some users.",
  MEMBERS_ONLY: "This video is available to this channel's members.",
  LIVE_EVENT_UPCOMING: "This live event has not started yet.",
  AGE_RESTRICTED:
    "this video is age-restricted. please try to watch this on youtube",
});

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const DEFAULT_COLORS = Object.freeze({ color: "#0ea5e9", color2: "#111827" });

const VIDEO_CACHE_TTL_MS = 60 * 60 * 1000;
const VIDEO_CACHE_MAX_ENTRIES = 2000;
const NEGATIVE_CACHE_MAX_ENTRIES = 1000;
const NEGATIVE_TTL_TRANSIENT_MS = 8 * 1000;
const NEGATIVE_TTL_BACKEND_BLOCKED_MS = 5 * 1000;
const NEGATIVE_TTL_LIVE_UPCOMING_MS = 30 * 1000;

const MAX_CONCURRENT_VIDEO_FETCHES = 12;
const MAX_VIDEO_QUEUE_SIZE = 60;
const MAX_CONCURRENT_COMMENT_FETCHES = 6;

const VIDEO_FETCH_TIMEOUT_MS = 6000;
const COMMENT_FETCH_TIMEOUT_MS = 3000;
const DISLIKES_TIMEOUT_MS = 3000;
const COLORS_TIMEOUT_MS = 2500;

const CIRCUIT_FAILURE_THRESHOLD = 5;
const CIRCUIT_OPEN_MS = 5000;
const DISK_FLUSH_DEBOUNCE_MS = 3000;

function withTimeout(promise, timeoutMs, fallbackValue) {
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fallbackValue), timeoutMs);
    timer.unref?.();
  });
  return Promise.race([
    promise.catch(() => fallbackValue),
    timeoutPromise,
  ]).finally(() => clearTimeout(timer));
}

class InnerTubePokeVidious {
  constructor(cfg) {
    this.config = cfg;
    this.cache = new Map();
    this.negativeCache = new Map();
    this.activeRequests = new Map();

    this.language = "hl=en-US";
    this.param = "2AMB";
    this.param_legacy = "CgIIAdgDAQ%3D%3D";
    this.apikey = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";
    this.ANDROID_API_KEY = "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w";
    this.ANDROID_APP_VERSION = "21.03.36";
    this.ANDROID_VERSION = "16";
    this.useragent = cfg.useragent;
    this.INNERTUBE_CONTEXT_CLIENT_VERSION = "1";
    this.region = "region=US";
    this.sqp =
      "-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBy_x4UUHLNDZtJtH0PXeQGoRFTgw";

    this.blockedFile = "blockedfilterlist.txt";
    this.blockedVideos = new Map();
    this.blockedDirty = false;
    this.blockedFlushTimer = null;
    this.blockedWriteInFlight = false;

    this.UNAVAILABLE_BURST_COOLDOWN_MS = 30 * 1000;
    this.UNAVAILABLE_MAX_STRIKES = 10;

    this.inFlightVideoFetches = 0;
    this.videoFetchQueue = [];
    this.inFlightCommentFetches = 0;

    this.consecutiveUpstreamFailures = 0;
    this.circuitOpenUntil = 0;
    this.circuitProbeInFlight = false;

    this.serverGeneration = Date.now().toString(36);
    this.currentEpoch = Date.now();

    this.loadBlockedVideos();

    setInterval(() => this.sweepCaches(), 5 * 60 * 1000).unref();
  }

  dropAllPreviousRequests() {
    this.currentEpoch = Date.now();
    this.activeRequests.clear();
    this.cache.clear();
    this.negativeCache.clear();
    this.consecutiveUpstreamFailures = 0;
    this.circuitOpenUntil = 0;
    this.circuitProbeInFlight = false;

    while (this.videoFetchQueue.length > 0) {
      const queued = this.videoFetchQueue.shift();
      queued.reject(new Error("REQUEST_DROPPED"));
    }
  }

  getRandomNumber() {
    return 4;
  }

  isBackendBlockedError(textOrMsg) {
    if (!textOrMsg) return false;
    const str = String(textOrMsg).toLowerCase();
    return (
      str.includes("this backend is blocked") ||
      str.includes("confirm you’re not a bot") ||
      str.includes("confirm you're not a bot") ||
      str.includes("this protects our community") ||
      str.includes("this helps protect our community") ||
      str.includes("protect our community")
    );
  }

  isLiveEventError(textOrMsg) {
    if (!textOrMsg) return false;
    return String(textOrMsg)
      .toLowerCase()
      .includes("this live event will begin in");
  }

  loadBlockedVideos() {
    try {
      if (fs.existsSync(this.blockedFile)) {
        const content = fs.readFileSync(this.blockedFile, "utf8");
        content.split("\n").forEach((line) => {
          const trimmed = line.trim();
          if (trimmed && trimmed.includes("|")) {
            const [videoId, reason, lastCheckedRaw, strikesRaw] =
              trimmed.split("|");
            const lastChecked = Number(lastCheckedRaw);
            const strikes = Number(strikesRaw);

            if (videoId && reason) {
              this.blockedVideos.set(videoId, {
                reason,
                lastChecked: Number.isFinite(lastChecked) ? lastChecked : 0,
                strikes: Number.isFinite(strikes) ? strikes : 1,
              });
            }
          }
        });
      }
    } catch (e) {
      console.error("[LIBPT ERROR] Could not load blockedfilterlist.txt", e);
    }
  }

  scheduleBlockedFlush() {
    this.blockedDirty = true;
    if (this.blockedFlushTimer) return;
    this.blockedFlushTimer = setTimeout(() => {
      this.blockedFlushTimer = null;
      void this.flushBlockedVideosToDisk();
    }, DISK_FLUSH_DEBOUNCE_MS);
    this.blockedFlushTimer.unref?.();
  }

  async flushBlockedVideosToDisk() {
    if (this.blockedWriteInFlight || !this.blockedDirty) return;
    this.blockedWriteInFlight = true;
    this.blockedDirty = false;

    try {
      const lines = [];
      for (const [id, data] of this.blockedVideos.entries()) {
        lines.push(`${id}|${data.reason}|${data.lastChecked}|${data.strikes}`);
      }
      const payload = lines.join("\n") + (lines.length ? "\n" : "");
      const tmpFile = `${this.blockedFile}.tmp`;
      await fsp.writeFile(tmpFile, payload, "utf8");
      await fsp.rename(tmpFile, this.blockedFile);
    } catch (e) {
      console.error("[LIBPT ERROR] Could not sync blockedfilterlist.txt", e);
    } finally {
      this.blockedWriteInFlight = false;
      if (this.blockedDirty) {
        this.scheduleBlockedFlush();
      }
    }
  }

  saveBlockedVideosToDisk() {
    this.scheduleBlockedFlush();
  }

  addBlockedVideo(videoId, reason) {
    const existing = this.blockedVideos.get(videoId);
    const now = Date.now();

    if (!existing) {
      this.blockedVideos.set(videoId, { reason, lastChecked: now, strikes: 1 });
    } else {
      existing.reason = reason;
      existing.lastChecked = now;
      existing.strikes = (existing.strikes || 1) + 1;
      this.blockedVideos.set(videoId, existing);
    }
    this.scheduleBlockedFlush();
  }

  unblockVideo(videoId) {
    if (this.blockedVideos.has(videoId)) {
      this.blockedVideos.delete(videoId);
      this.scheduleBlockedFlush();
      console.log(
        `[LIBPT RECOVERY] Video ${videoId} started working and was removed from VIDEO_UNAVAILABLE!`
      );
    }
  }

  shouldBlockRequest(videoId) {
    const entry = this.blockedVideos.get(videoId);
    if (!entry) return false;

    if (entry.reason !== "VIDEO_UNAVAILABLE") {
      return true;
    }

    if (entry.strikes >= this.UNAVAILABLE_MAX_STRIKES) {
      return true;
    }

    if (Date.now() - entry.lastChecked < this.UNAVAILABLE_BURST_COOLDOWN_MS) {
      return true;
    }

    return false;
  }

  getJson(str) {
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  }

  checkUnexistingObject(obj) {
    return obj && "authorId" in obj;
  }

  toBase64(str) {
    return Buffer.from(String(str)).toString("base64");
  }

  sweepCaches() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp >= VIDEO_CACHE_TTL_MS) {
        this.cache.delete(key);
      }
    }
    for (const [key, entry] of this.negativeCache.entries()) {
      if (entry.expiresAt <= now) {
        this.negativeCache.delete(key);
      }
    }
  }

  getCachedVideo(cacheKey) {
    const entry = this.cache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() - entry.timestamp >= VIDEO_CACHE_TTL_MS) {
      this.cache.delete(cacheKey);
      return null;
    }
    this.cache.delete(cacheKey);
    this.cache.set(cacheKey, entry);
    return entry.result;
  }

  setCachedVideo(cacheKey, result) {
    if (this.cache.has(cacheKey)) {
      this.cache.delete(cacheKey);
    } else if (this.cache.size >= VIDEO_CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(cacheKey, { result, timestamp: Date.now() });
  }

  getNegativeCache(cacheKey) {
    const entry = this.negativeCache.get(cacheKey);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.negativeCache.delete(cacheKey);
      return null;
    }
    return entry.result;
  }

  setNegativeCache(cacheKey, result, ttlMs) {
    if (this.negativeCache.has(cacheKey)) {
      this.negativeCache.delete(cacheKey);
    } else if (this.negativeCache.size >= NEGATIVE_CACHE_MAX_ENTRIES) {
      const oldest = this.negativeCache.keys().next().value;
      if (oldest !== undefined) this.negativeCache.delete(oldest);
    }
    this.negativeCache.set(cacheKey, {
      result,
      expiresAt: Date.now() + ttlMs,
    });
  }

  isCircuitOpen() {
    return Date.now() < this.circuitOpenUntil;
  }

  recordUpstreamSuccess() {
    this.consecutiveUpstreamFailures = 0;
    this.circuitOpenUntil = 0;
  }

  recordUpstreamFailure(isBackendBlock = false) {
    if (isBackendBlock) {
      this.consecutiveUpstreamFailures = CIRCUIT_FAILURE_THRESHOLD;
      this.circuitOpenUntil = Date.now() + CIRCUIT_OPEN_MS;
      return;
    }
    this.consecutiveUpstreamFailures += 1;
    if (this.consecutiveUpstreamFailures >= CIRCUIT_FAILURE_THRESHOLD) {
      this.circuitOpenUntil = Date.now() + CIRCUIT_OPEN_MS;
    }
  }

  acquireVideoSlot(requestEpoch) {
    if (this.currentEpoch !== requestEpoch) {
      return Promise.reject(new Error("REQUEST_DROPPED"));
    }
    if (this.inFlightVideoFetches < MAX_CONCURRENT_VIDEO_FETCHES) {
      this.inFlightVideoFetches += 1;
      return Promise.resolve();
    }
    if (this.videoFetchQueue.length >= MAX_VIDEO_QUEUE_SIZE) {
      return Promise.reject(new Error("UPSTREAM_OVERLOADED"));
    }
    return new Promise((resolve, reject) => {
      this.videoFetchQueue.push({ resolve, reject, requestEpoch });
    });
  }

  releaseVideoSlot() {
    while (this.videoFetchQueue.length > 0) {
      const next = this.videoFetchQueue.shift();
      if (next.requestEpoch !== this.currentEpoch) {
        next.reject(new Error("REQUEST_DROPPED"));
        continue;
      }
      next.resolve();
      return;
    }
    this.inFlightVideoFetches = Math.max(0, this.inFlightVideoFetches - 1);
  }

  classifyErrorPayload(videoId, status, rawText, parsed) {
    const text = parsed?.error ? String(parsed.error) : String(rawText || "");
    if (!text) return null;

    if (this.isBackendBlockedError(text)) {
      return new Error("BACKEND_BLOCKED");
    }

    if (this.isLiveEventError(text)) {
      const liveErr = new Error("LIVE_EVENT_UPCOMING");
      if (parsed?.error) {
        liveErr.customMessage = parsed.error;
      } else {
        const match = text.match(/This live event will begin in[^"<\n]*/i);
        liveErr.customMessage = match
          ? match[0].trim()
          : KNOWN_ERRORS.LIVE_EVENT_UPCOMING;
      }
      return liveErr;
    }

    if (text.includes("who has blocked it on copyright grounds")) {
      this.addBlockedVideo(videoId, "COPYRIGHT_BLOCKED");
      return new Error("COPYRIGHT_BLOCKED");
    }

    if (text.includes("This video has been removed by the uploader")) {
      this.addBlockedVideo(videoId, "UPLOADER_REMOVED");
      return new Error("UPLOADER_REMOVED");
    }

    if (text.includes("This video may be inappropriate for some users")) {
      this.addBlockedVideo(videoId, "INAPPROPRIATE");
      return new Error("INAPPROPRIATE");
    }

    if (text.toLowerCase().includes("sign in to confirm your age")) {
      this.addBlockedVideo(videoId, "AGE_RESTRICTED");
      return new Error("AGE_RESTRICTED");
    }

    if (
      text.includes("This video is available to this channel's members") ||
      text.includes("members-only content")
    ) {
      this.addBlockedVideo(videoId, "MEMBERS_ONLY");
      return new Error("MEMBERS_ONLY");
    }

    if (status === 404 && text.includes("Video unavailable")) {
      this.addBlockedVideo(videoId, "VIDEO_UNAVAILABLE");
      return new Error("VIDEO_UNAVAILABLE");
    }

    return null;
  }

  async fetchUpstreamVideo(videoId, videoUrl, requestEpoch, isProbingUnavailable) {
    const isHalfOpen = this.isCircuitOpen();
    if (isHalfOpen) {
      if (this.circuitProbeInFlight) {
        return {
          isInternalError: true,
          isBackendBlocked: true,
          reason: "BACKEND_COOLDOWN",
        };
      }
      this.circuitProbeInFlight = true;
    }

    try {
      await this.acquireVideoSlot(requestEpoch);
      try {
        const maxAttempts = isProbingUnavailable || isHalfOpen ? 1 : 2;
        let lastError = null;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          if (this.currentEpoch !== requestEpoch) {
            throw new Error("REQUEST_DROPPED");
          }

          let res;
          try {
            res = await fetch(videoUrl, {
              headers: { "User-Agent": this.useragent },
              signal: AbortSignal.timeout(VIDEO_FETCH_TIMEOUT_MS),
            });
          } catch (err) {
            lastError = err;
            this.recordUpstreamFailure(false);
            if (attempt < maxAttempts) {
              await sleep(400 + Math.floor(Math.random() * 400));
              continue;
            }
            break;
          }

          const text = await res.text().catch(() => "");
          const parsed = this.getJson(text);
          const classified = this.classifyErrorPayload(
            videoId,
            res.status,
            text,
            parsed
          );

          if (classified) {
            if (classified.message === "BACKEND_BLOCKED") {
              this.recordUpstreamFailure(true);
              return {
                isInternalError: true,
                isBackendBlocked: true,
                reason: "BACKEND_BLOCKED",
              };
            }
            this.recordUpstreamSuccess();
            throw classified;
          }

          if (res.ok) {
            this.recordUpstreamSuccess();
            if (parsed === null) return null;
            if (this.checkUnexistingObject(parsed)) return parsed;
            if (parsed && parsed.error) return parsed;
            return null;
          }

          lastError = new Error(`HTTP Error ${res.status}`);
          const retryable =
            RETRYABLE_STATUSES.has(res.status) || res.status === 500;
          if (res.status >= 502 || res.status === 429) {
            this.recordUpstreamFailure(false);
          }

          if (!retryable || attempt >= maxAttempts) {
            break;
          }

          const retryAfterRaw = res.headers.get("Retry-After");
          const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
          const waitMs = Number.isFinite(retryAfterSec)
            ? Math.min(2000, Math.max(300, retryAfterSec * 1000))
            : 450 + Math.floor(Math.random() * 450);
          await sleep(waitMs);
        }

        if (lastError) {
          this.initError("Video info fetch failed", lastError);
          return {
            isInternalError: true,
            isBackendBlocked: false,
            reason: lastError.message || String(lastError),
          };
        }
        return null;
      } finally {
        this.releaseVideoSlot();
      }
    } finally {
      if (isHalfOpen) {
        this.circuitProbeInFlight = false;
      }
    }
  }

  async fetchUpstreamComments(commentsUrl, requestEpoch, abortSignal) {
    if (
      this.currentEpoch !== requestEpoch ||
      this.isCircuitOpen() ||
      this.inFlightCommentFetches >= MAX_CONCURRENT_COMMENT_FETCHES ||
      this.videoFetchQueue.length >= 6
    ) {
      return null;
    }

    this.inFlightCommentFetches += 1;
    try {
      const timeoutSignal = AbortSignal.timeout(COMMENT_FETCH_TIMEOUT_MS);
      const signal = abortSignal
        ? AbortSignal.any([abortSignal, timeoutSignal])
        : timeoutSignal;
      const res = await fetch(commentsUrl, {
        headers: { "User-Agent": this.useragent },
        signal,
      });
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        return null;
      }
      const text = await res.text();
      return this.getJson(text);
    } catch {
      return null;
    } finally {
      this.inFlightCommentFetches = Math.max(
        0,
        this.inFlightCommentFetches - 1
      );
    }
  }

  async fetchDislikesSafe(videoId, requestEpoch) {
    if (this.currentEpoch !== requestEpoch) return { engagement: null };
    return await withTimeout(
      getdislikes(videoId),
      DISLIKES_TIMEOUT_MS,
      { engagement: null }
    );
  }

  async fetchColorsSafe(videoId, requestEpoch) {
    if (this.currentEpoch !== requestEpoch) return DEFAULT_COLORS;
    return await withTimeout(
      getColors(`https://i.ytimg.com/vi/${videoId}/default.jpg`).then((p) =>
        Array.isArray(p) && p[0] && p[1]
          ? { color: p[0].hex(), color2: p[1].hex() }
          : DEFAULT_COLORS
      ),
      COLORS_TIMEOUT_MS,
      DEFAULT_COLORS
    );
  }

  async getYouTubePlayerInfo(f, v, contentlang, contentregion) {
    if (!v) {
      this.initError("Missing video ID", null);
      return { error: true, message: "No video ID provided" };
    }

    const requestEpoch = this.currentEpoch;
    const lang = contentlang || "en-US";
    const region = contentregion || "US";
    const cacheKey = `${v}|${lang}|${region}`;

    if (this.shouldBlockRequest(v)) {
      const entry = this.blockedVideos.get(v);
      return {
        error: true,
        message:
          KNOWN_ERRORS[entry.reason] ||
          "This video is blocked, removed, or unavailable.",
        reason: entry.reason,
      };
    }

    const cached = this.getCachedVideo(cacheKey);
    if (cached) {
      return cached;
    }

    const cachedNegative = this.getNegativeCache(cacheKey);
    if (cachedNegative) {
      return cachedNegative;
    }

    if (this.activeRequests.has(cacheKey)) {
      return this.activeRequests.get(cacheKey);
    }

    const isProbingUnavailable = this.blockedVideos.has(v);

    const fetchPromiseTask = this._processYouTubePlayerInfo(
      f,
      v,
      lang,
      region,
      cacheKey,
      requestEpoch,
      isProbingUnavailable
    );
    this.activeRequests.set(cacheKey, fetchPromiseTask);

    try {
      const result = await fetchPromiseTask;
      if (this.currentEpoch !== requestEpoch) {
        throw new Error("REQUEST_DROPPED");
      }
      return result;
    } finally {
      if (this.activeRequests.get(cacheKey) === fetchPromiseTask) {
        this.activeRequests.delete(cacheKey);
      }
    }
  }

  async _processYouTubePlayerInfo(
    _f,
    v,
    contentlang,
    contentregion,
    cacheKey,
    requestEpoch,
    isProbingUnavailable = false
  ) {
    const urlParams = `hl=${contentlang}&region=${contentregion}&h=${this.toBase64(Date.now())}&g=${this.serverGeneration}`;
    const videoUrl = `${this.config.invapi}/videos/${v}?${urlParams}`;
    const commentsUrl = `${this.config.invapi}/comments/${v}?${urlParams}`;

    try {
      let vidObj;
      let comments = null;
      let dislikesData = { engagement: null };
      let colorData = DEFAULT_COLORS;

      if (isProbingUnavailable) {
        vidObj = await this.fetchUpstreamVideo(
          v,
          videoUrl,
          requestEpoch,
          true
        );

        if (this.checkUnexistingObject(vidObj)) {
          this.unblockVideo(v);
          [comments, dislikesData, colorData] = await Promise.all([
            this.fetchUpstreamComments(commentsUrl, requestEpoch),
            this.fetchDislikesSafe(v, requestEpoch),
            this.fetchColorsSafe(v, requestEpoch),
          ]);
        } else {
          const wasBackendBlock =
            vidObj?.isBackendBlocked ||
            this.isBackendBlockedError(vidObj?.error) ||
            this.isBackendBlockedError(vidObj?.reason);

          if (!wasBackendBlock) {
            this.addBlockedVideo(v, "VIDEO_UNAVAILABLE");
          }

          return {
            error: true,
            message: KNOWN_ERRORS.VIDEO_UNAVAILABLE,
            reason: "VIDEO_UNAVAILABLE",
          };
        }
      } else {
        const auxController = new AbortController();
        const commentsPromise = this.fetchUpstreamComments(
          commentsUrl,
          requestEpoch,
          auxController.signal
        );
        const dislikesPromise = this.fetchDislikesSafe(v, requestEpoch);
        const colorsPromise = this.fetchColorsSafe(v, requestEpoch);

        try {
          vidObj = await this.fetchUpstreamVideo(
            v,
            videoUrl,
            requestEpoch,
            false
          );
        } catch (err) {
          auxController.abort();
          throw err;
        }

        if (!this.checkUnexistingObject(vidObj)) {
          auxController.abort();
        }

        [comments, dislikesData, colorData] = await Promise.all([
          commentsPromise,
          dislikesPromise,
          colorsPromise,
        ]);
      }

      if (this.currentEpoch !== requestEpoch) {
        throw new Error("REQUEST_DROPPED");
      }

      const vid = vidObj;

      if (!vid || vid.error || vid.isInternalError) {
        const errorMsg =
          vid?.error ||
          vid?.reason ||
          "This video is probably about to premiere.";
        this.initError("Video info fetch error", `${v} - ${errorMsg}`);

        const failureResult = {
          vid: { error: errorMsg },
          comments,
          channel_uploads: " ",
          engagement: dislikesData?.engagement || null,
          wiki: "",
          desc: "",
          color: colorData?.color || DEFAULT_COLORS.color,
          color2: colorData?.color2 || DEFAULT_COLORS.color2,
        };

        this.setNegativeCache(
          cacheKey,
          failureResult,
          vid?.isBackendBlocked
            ? NEGATIVE_TTL_BACKEND_BLOCKED_MS
            : NEGATIVE_TTL_TRANSIENT_MS
        );
        return failureResult;
      }

      const finalResult = {
        vid,
        comments,
        channel_uploads: " ",
        engagement: dislikesData?.engagement ?? null,
        wiki: "",
        desc: "",
        color: colorData?.color || DEFAULT_COLORS.color,
        color2: colorData?.color2 || DEFAULT_COLORS.color2,
      };

      if (this.checkUnexistingObject(vid)) {
        if (this.blockedVideos.has(v)) {
          this.unblockVideo(v);
        }
        this.setCachedVideo(cacheKey, finalResult);
      } else {
        this.initError(vid, `ID: ${v}`);
      }

      return finalResult;
    } catch (error) {
      if (error.message === "REQUEST_DROPPED") {
        return {
          error: true,
          message: "Request cancelled by server.",
          reason: "REQUEST_DROPPED",
        };
      }
      if (error.message === "UPSTREAM_OVERLOADED") {
        return {
          error: true,
          message: "Server is busy right now, please try again in a moment.",
          reason: "UPSTREAM_OVERLOADED",
        };
      }
      if (KNOWN_ERRORS[error.message]) {
        if (
          error.message === "LIVE_EVENT_UPCOMING" &&
          this.blockedVideos.has(v)
        ) {
          this.unblockVideo(v);
        }
        const errResult = {
          error: true,
          message: error.customMessage || KNOWN_ERRORS[error.message],
          reason: error.message,
        };
        if (error.message === "LIVE_EVENT_UPCOMING") {
          this.setNegativeCache(
            cacheKey,
            errResult,
            NEGATIVE_TTL_LIVE_UPCOMING_MS
          );
        }
        return errResult;
      }
      this.initError(`Error getting video ${v}`, error);
      return {
        error: true,
        message: error.message || "An unexpected error occurred qwq",
        reason: "UNKNOWN_ERROR",
      };
    }
  }

  isvalidvideo(v) {
    if (v != "assets" && v != "cdn-cgi" && v != "404") {
      return /^([a-zA-Z0-9_-]{11})$/.test(v);
    }
    return false;
  }

  initError(context, error) {
    console.log("[LIBPT CORE ERROR]", context, error?.stack || error || "");
  }
}

const pokeTubeApiCore = new InnerTubePokeVidious({
  invapi: config.invapi,
  inv_fallback: config.invapi,
  useragent: config.useragent,
});
module.exports = pokeTubeApiCore;