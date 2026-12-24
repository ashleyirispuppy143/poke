const {
  fetcher,
  INNERTUBE,
  wiki,
  musicInfo,
  modules,
  version,
  initlog,
  init,
} = require("../libpoketube-initsys.js");
const {
  IsJsonString,
  convert,
  getFirstLine,
  capitalizeFirstLetter,
  turntomins,
  convertLegacy,
  getRandomInt,
  escapeHtml,
  getRandomArbitrary,
} = require("../ptutils/libpt-coreutils.js");
const crypto = require("node:crypto");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const express = require("express");
const { convert: htmlToText } = require("html-to-text");
const mediaProxyFetcher = require("../libpoketube-video.js");
const atmos = require("../../../pokeatmosurls.json");
const defaultConfig = require("../../../config.json");

const systemStartedAt = Date.now();
const serverGeneration = systemStartedAt.toString(36);
let currentEpoch = systemStartedAt;

const watchMaxRequestAgeMs = 20000;
const proxyClockSkewMs = 1000;

const watchLimit = {
  maxEntries: 50000,
  burst: { capacity: 30, perSec: 0.75 },
  sustained: { capacity: 200, perSec: 0.35 },
  maxInFlight: 18,
  sameVideoMs: 15000,
  sameVideoCost: 0.2,
  invalidIdCost: 2.5,
  botMultiplier: 2.2,
  distinctWindowMs: 60000,
  distinctLimit: 15,
  maxTrackedVideos: 64,
  strikeResetMs: 10 * 60 * 1000,
  idleTtlMs: 15 * 60 * 1000,
  sweepMs: 60 * 1000,
  cooldownsMs: [10000, 30000, 120000, 300000, 900000],
  botUa:
    /(?:curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|scrapy|go-http-client|axios\/|node-fetch|undici|libwww-perl|okhttp|headlesschrome|puppeteer|playwright|selenium|phantomjs)/i,
  videoId: /^[a-zA-Z0-9_-]{11}$/,
};

const fallbackAltchaSecret = crypto.randomBytes(32).toString("hex");
let warnedFallbackAltchaSecret = false;
let altchaLibPromise = null;
let cachedAltchaWidgetFile;
const altchaKeySecretCache = new Map();
const usedAltchaChallenges = new Map();
const inFlightAltchaChallenges = new Set();
const maxUsedAltchaEntries = 50000;

setInterval(() => {
  const now = Date.now();
  for (const [sig, expiresAtMs] of usedAltchaChallenges.entries()) {
    if (now >= expiresAtMs) {
      usedAltchaChallenges.delete(sig);
    }
  }
}, 5 * 60 * 1000).unref();

function isAltchaEnabled(cfg) {
  return Boolean(cfg && (cfg.enableAltcha === true || cfg.enableAltcha === "true"));
}

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function getAltchaSettings(cfg) {
  const cost = clampInt(cfg?.altchaCost, 5000, 100, 100000);
  const minCounter = clampInt(cfg?.altchaMinCounter, 5000, 100, 1000000);
  const maxCounter = clampInt(cfg?.altchaMaxCounter, 10000, minCounter, 1000000);
  const expireSeconds = clampInt(cfg?.altchaExpireSeconds, 300, 30, 3600);
  return { cost, minCounter, maxCounter, expireSeconds };
}

function getAltchaHmacSecret(cfg) {
  const rawCandidates = [
    cfg?.altchaSecret,
    cfg?.checkKey,
    cfg?.["check_key"],
    cfg?.["secret_key"],
  ];

  let baseSecret = "";
  for (const candidate of rawCandidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      baseSecret = candidate.trim();
      break;
    }
  }

  if (!baseSecret) {
    if (!warnedFallbackAltchaSecret) {
      warnedFallbackAltchaSecret = true;
      console.warn(
        "[ALTCHA] No config.checkKey or config.altchaSecret found. Using a temporary process secret."
      );
    }
    baseSecret = fallbackAltchaSecret;
  }

  return crypto
    .createHmac("sha256", baseSecret)
    .update("pokeEmbedAltchaV2")
    .digest("hex");
}

async function loadAltchaLib() {
  if (!altchaLibPromise) {
    altchaLibPromise = Promise.all([
      import("altcha-lib"),
      import("altcha-lib/algorithms/pbkdf2"),
    ])
      .then(([core, pbkdf2]) => ({
        createChallenge: core.createChallenge,
        verifySolution: core.verifySolution,
        deriveHmacKeySecret: core.deriveHmacKeySecret,
        deriveKey: pbkdf2.deriveKey,
      }))
      .catch((err) => {
        altchaLibPromise = null;
        throw err;
      });
  }
  return altchaLibPromise;
}

async function getAltchaKeySignatureSecret(altchaLib, hmacSecret) {
  if (altchaKeySecretCache.has(hmacSecret)) {
    return altchaKeySecretCache.get(hmacSecret);
  }
  const derived =
    typeof altchaLib.deriveHmacKeySecret === "function"
      ? await altchaLib.deriveHmacKeySecret(hmacSecret)
      : crypto
          .createHmac("sha256", hmacSecret)
          .update("pokeEmbedAltchaKeyV2")
          .digest("hex");

  altchaKeySecretCache.set(hmacSecret, derived);
  return derived;
}

function resolveAltchaWidgetFile() {
  if (cachedAltchaWidgetFile !== undefined) {
    return cachedAltchaWidgetFile;
  }

  const candidateFiles = [];

  try {
    const mainEntry = require.resolve("altcha");
    const entryDir = path.dirname(mainEntry);
    candidateFiles.push(
      path.join(entryDir, "altcha.min.js"),
      path.join(entryDir, "altcha.js"),
      path.join(entryDir, "..", "main", "altcha.min.js"),
      path.join(entryDir, "..", "main", "altcha.js"),
      path.join(entryDir, "..", "altcha.min.js"),
      path.join(entryDir, "..", "altcha.js"),
      mainEntry
    );
  } catch (err) {
    console.error("[ALTCHA] Failed to resolve altcha entry:", err.message);
  }

  const searchBases = [
    process.cwd(),
    path.resolve(__dirname, "..", "..", ".."),
    ...module.paths.map((p) => path.dirname(p)),
  ];

  for (const baseDir of searchBases) {
    const pkgDir = path.join(baseDir, "node_modules", "altcha");
    candidateFiles.push(
      path.join(pkgDir, "dist", "main", "altcha.min.js"),
      path.join(pkgDir, "dist", "main", "altcha.js"),
      path.join(pkgDir, "dist", "altcha.min.js"),
      path.join(pkgDir, "dist", "altcha.js")
    );
  }

  for (const filePath of candidateFiles) {
    if (fs.existsSync(filePath)) {
      cachedAltchaWidgetFile = filePath;
      return filePath;
    }
  }

  cachedAltchaWidgetFile = null;
  return null;
}

function recordUsedAltchaChallenge(signature, expiresAtMs) {
  if (usedAltchaChallenges.size >= maxUsedAltchaEntries) {
    const now = Date.now();
    for (const [key, exp] of usedAltchaChallenges.entries()) {
      if (now >= exp) {
        usedAltchaChallenges.delete(key);
      }
    }
    if (usedAltchaChallenges.size >= maxUsedAltchaEntries) {
      const oldestKey = usedAltchaChallenges.keys().next().value;
      if (oldestKey !== undefined) {
        usedAltchaChallenges.delete(oldestKey);
      }
    }
  }
  usedAltchaChallenges.set(signature, expiresAtMs);
}

async function createEmbedAltchaChallenge(videoId, cfg) {
  const altchaLib = await loadAltchaLib();
  const settings = getAltchaSettings(cfg);
  const hmacSignatureSecret = getAltchaHmacSecret(cfg);
  const hmacKeySignatureSecret = await getAltchaKeySignatureSecret(
    altchaLib,
    hmacSignatureSecret
  );

  const counter = crypto.randomInt(settings.minCounter, settings.maxCounter + 1);
  const expiresAt = new Date(Date.now() + settings.expireSeconds * 1000);

  return altchaLib.createChallenge({
    algorithm: "PBKDF2/SHA-256",
    cost: settings.cost,
    counter,
    deriveKey: altchaLib.deriveKey,
    expiresAt,
    hmacSignatureSecret,
    hmacKeySignatureSecret,
    data: {
      videoId,
    },
  });
}

async function verifyEmbedAltcha(rawPayload, expectedVideoId, cfg) {
  if (
    typeof rawPayload !== "string" ||
    rawPayload.length === 0 ||
    rawPayload.length > 8192
  ) {
    return { verified: false };
  }

  let decoded;
  try {
    const normalized = rawPayload.replace(/-/g, "+").replace(/_/g, "/");
    const jsonText = Buffer.from(normalized, "base64").toString("utf8");
    decoded = JSON.parse(jsonText);
  } catch {
    return { verified: false };
  }

  if (!decoded || typeof decoded !== "object") {
    return { verified: false };
  }

  const challenge = decoded.challenge;
  const solution = decoded.solution;

  if (
    !challenge ||
    typeof challenge !== "object" ||
    !solution ||
    typeof solution !== "object"
  ) {
    return { verified: false };
  }

  const params = challenge.parameters;
  if (!params || typeof params !== "object") {
    return { verified: false };
  }

  if (
    typeof challenge.signature !== "string" ||
    challenge.signature.length === 0 ||
    challenge.signature.length > 256
  ) {
    return { verified: false };
  }

  if (params.algorithm !== "PBKDF2/SHA-256") {
    return { verified: false };
  }

  if (
    typeof params.expiresAt !== "number" ||
    !Number.isFinite(params.expiresAt) ||
    params.expiresAt <= 0
  ) {
    return { verified: false };
  }

  if (!params.data || params.data.videoId !== expectedVideoId) {
    return { verified: false };
  }

  if (!Number.isInteger(solution.counter) || solution.counter < 0) {
    return { verified: false };
  }

  if (
    typeof solution.derivedKey !== "string" ||
    !/^[0-9a-f]+$/.test(solution.derivedKey)
  ) {
    return { verified: false };
  }

  const replayKey = challenge.signature;
  const now = Date.now();
  const existingExp = usedAltchaChallenges.get(replayKey);
  if (existingExp !== undefined) {
    if (now < existingExp) {
      return { verified: false };
    }
    usedAltchaChallenges.delete(replayKey);
  }

  if (inFlightAltchaChallenges.has(replayKey)) {
    return { verified: false };
  }

  inFlightAltchaChallenges.add(replayKey);
  try {
    const altchaLib = await loadAltchaLib();
    const hmacSignatureSecret = getAltchaHmacSecret(cfg);
    const hmacKeySignatureSecret = await getAltchaKeySignatureSecret(
      altchaLib,
      hmacSignatureSecret
    );

    const result = await altchaLib.verifySolution({
      challenge,
      solution,
      deriveKey: altchaLib.deriveKey,
      hmacSignatureSecret,
      hmacKeySignatureSecret,
    });

    if (
      !result ||
      result.verified !== true ||
      result.expired ||
      result.invalidSignature ||
      result.invalidSolution
    ) {
      return { verified: false };
    }

    const expiresAtMs = Math.max(now + 60000, Math.ceil(params.expiresAt * 1000));
    recordUsedAltchaChallenge(replayKey, expiresAtMs);
    return { verified: true };
  } catch {
    return { verified: false };
  } finally {
    inFlightAltchaChallenges.delete(replayKey);
  }
}

function formatCompact(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return "0";
  const n = Number(num);
  if (n >= 1e9) {
    return n >= 1e10
      ? Math.floor(n / 1e9) + "B"
      : (Math.floor(n / 1e8) / 10).toString().replace(/\.0$/, "") + "B";
  }
  if (n >= 1e6) {
    return n >= 1e7
      ? Math.floor(n / 1e6) + "M"
      : (Math.floor(n / 1e5) / 10).toString().replace(/\.0$/, "") + "M";
  }
  if (n >= 1e3) {
    return n >= 1e4
      ? Math.floor(n / 1e3) + "K"
      : (Math.floor(n / 1e2) / 10).toString().replace(/\.0$/, "") + "K";
  }
  return String(Math.floor(n));
}

function formatCount(num) {
  if (num === null || num === undefined) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    compactDisplay: "short",
  }).format(num);
}

function formatLength(s, padMinutes) {
  if (!s || Number.isNaN(Number(s))) return "";
  const total = Number(s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = Math.floor(total % 60);
  if (h > 0) {
    return h + ":" + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
  }
  return (padMinutes ? String(m).padStart(2, "0") : String(m)) + ":" + String(sec).padStart(2, "0");
}

function formatRecViews(rec) {
  if (!rec) return "";
  if (rec.viewCount !== undefined && rec.viewCount !== null && !Number.isNaN(Number(rec.viewCount))) {
    return formatCompact(Number(rec.viewCount));
  }
  if (rec.viewCountText) {
    const cleaned = String(rec.viewCountText).replace(/\s*views?$/i, "").trim();
    if (/^[\d,.\s]+$/.test(cleaned)) {
      const parsed = Number.parseInt(cleaned.replace(/[^\d]/g, ""), 10);
      if (!Number.isNaN(parsed)) return formatCompact(parsed);
    }
    return cleaned;
  }
  return "";
}

function parseDimensions(sizeStr) {
  if (!sizeStr || typeof sizeStr !== "string") return { width: 0, height: 0 };
  const parts = sizeStr.toLowerCase().split("x");
  if (parts.length !== 2) return { width: 0, height: 0 };
  return {
    width: Number.parseInt(parts[0], 10) || 0,
    height: Number.parseInt(parts[1], 10) || 0,
  };
}

function parseQualityNum(label, w, h) {
  if (label) {
    const m = String(label).match(/(\d+)p/i);
    if (m) return Number.parseInt(m[1], 10) || 0;
  }
  if (w && h) return Math.min(w, h);
  return h || 0;
}

function buildEmbedPayload({
  v,
  hostname,
  type,
  showHow,
  forcequality,
  invvid,
  engagement,
  vidurl,
  mediaProxy,
  companionCheckToken,
}) {
  const isShowHow = showHow === true || showHow === "true";
  const isAudioType = type === "audio";
  const isMobileType = type === "mobile";
  const actualHost = hostname || "poketube.fun";
  const proxyBase = mediaProxy || "";
  const hasInvvid = Boolean(invvid);

  const videoTitle = hasInvvid && invvid.title ? invvid.title : "";
  const channelName = hasInvvid && invvid.author ? invvid.author : "";
  const channelUrl =
    hasInvvid && invvid.authorId
      ? "/channel?id=" + invvid.authorId
      : hasInvvid && invvid.authorUrl
        ? invvid.authorUrl
        : "#";
  const authorVerified = Boolean(hasInvvid && invvid.authorVerified);

  const videoViewCount =
    hasInvvid && invvid.viewCount !== undefined && invvid.viewCount !== null
      ? Number(invvid.viewCount)
      : engagement && engagement.viewCount !== undefined && engagement.viewCount !== null
        ? Number(engagement.viewCount)
        : null;

  const videoLikeCount =
    hasInvvid && invvid.likeCount !== undefined && invvid.likeCount !== null
      ? Number(invvid.likeCount)
      : engagement && engagement.likes !== undefined && engagement.likes !== null
        ? Number(engagement.likes)
        : null;

  const videoDislikeCount =
    engagement && engagement.dislikes !== undefined && engagement.dislikes !== null
      ? Number(engagement.dislikes)
      : null;

  const videoLengthSeconds =
    hasInvvid && invvid.lengthSeconds !== undefined && invvid.lengthSeconds !== null
      ? Number(invvid.lengthSeconds)
      : 0;
  const videoPublished =
    hasInvvid && invvid.published !== undefined && invvid.published !== null
      ? Number(invvid.published)
      : null;
  const videoPublishedText = hasInvvid && invvid.publishedText ? String(invvid.publishedText) : "";
  const videoDescriptionHtml =
    hasInvvid && invvid.descriptionHtml ? String(invvid.descriptionHtml) : "";
  const videoDescription = hasInvvid && invvid.description ? String(invvid.description) : "";

  let rawAvatarUrl = "";
  if (hasInvvid && Array.isArray(invvid.authorThumbnails) && invvid.authorThumbnails.length > 0) {
    const pickedAvatar =
      invvid.authorThumbnails[invvid.authorThumbnails.length - 1] || invvid.authorThumbnails[0];
    rawAvatarUrl = pickedAvatar?.url || "";
  }
  const proxiedAvatarUrl = rawAvatarUrl
    ? `${proxyBase}/proxy?url=${encodeURIComponent(rawAvatarUrl)}`
    : "";

  const recVideos =
    hasInvvid && Array.isArray(invvid.recommendedVideos) ? invvid.recommendedVideos : [];

  function getRecThumbUrl(rec) {
    if (!rec) return "";
    if (rec.videoId) {
      return `${proxyBase}/proxy?url=https://i.ytimg.com/vi/${rec.videoId}/mqdefault.jpg`;
    }
    if (Array.isArray(rec.videoThumbnails) && rec.videoThumbnails.length > 0) {
      const t =
        rec.videoThumbnails.find((x) => x.quality === "medium" || x.quality === "high") ||
        rec.videoThumbnails[0];
      if (t && t.url) {
        const fullUrl = t.url.startsWith("http")
          ? t.url
          : `https://i.ytimg.com/vi/${rec.videoId}/mqdefault.jpg`;
        return `${proxyBase}/proxy?url=${encodeURIComponent(fullUrl)}`;
      }
    }
    return "";
  }

  const firstRecThumb = recVideos.length > 0 ? getRecThumbUrl(recVideos[0]) : "";

  const clientRecs = recVideos.slice(0, 20).map((r) => ({
    videoId: r.videoId || "",
    title: r.title || "",
    author: r.author || "",
    publishedText: r.publishedText || "",
    lengthSeconds: Number(r.lengthSeconds) || 0,
    lengthText: formatLength(r.lengthSeconds, false),
    lengthTextPadded: formatLength(r.lengthSeconds, true),
    viewCount: r.viewCount !== undefined && r.viewCount !== null ? Number(r.viewCount) : null,
    viewCountText: r.viewCountText || "",
    shortViewCount: formatRecViews(r),
    thumb: getRecThumbUrl(r),
  }));

  const clientCaptions =
    hasInvvid && Array.isArray(invvid.captions)
      ? invvid.captions.map((x) => ({
          src: `/api/subtitles?v=${encodeURIComponent(invvid.videoId || v)}&h=${encodeURIComponent(x.label || "")}`,
          label: (x.label || "").replace("United States", "Simplified - USA"),
          lang: x.languageCode || x["language_code"] || "",
        }))
      : [];

  const rawAdaptive =
    hasInvvid && Array.isArray(invvid.adaptiveFormats) ? invvid.adaptiveFormats : [];
  const rawStreams =
    hasInvvid && Array.isArray(invvid.formatStreams) ? invvid.formatStreams : [];
  const clientVideoFormats = [];

  for (let i = 0; i < rawAdaptive.length; i++) {
    const f = rawAdaptive[i];
    if (!f || !f.itag) continue;
    const typeStr = String(f.type || "");
    if (!typeStr.startsWith("video/")) continue;
    const dims = parseDimensions(f.size);
    let label = f.qualityLabel || f.resolution || "";
    const qNum = parseQualityNum(label, dims.width, dims.height);
    if (!qNum) continue;
    const fpsNum = Number(f.fps) || 0;
    if (!label) {
      label = qNum + "p" + (fpsNum >= 48 ? Math.round(fpsNum) : "");
    } else if (fpsNum >= 48 && /^\d+p$/i.test(label.trim())) {
      label = label.trim() + Math.round(fpsNum);
    }
    clientVideoFormats.push({
      itag: Number.parseInt(f.itag, 10) || f.itag,
      label: label.trim(),
      qualityNum: qNum,
      width: dims.width,
      height: dims.height,
      fps: fpsNum || 30,
      type: typeStr,
      bitrate: Number(f.bitrate) || 0,
      encoding: String(f.encoding || ""),
      muxed: false,
    });
  }

  const muxed18 = rawStreams.find((f) => f && String(f.itag) === "18");
  if (muxed18) {
    const dims18 = parseDimensions(muxed18.size);
    const label18 = (muxed18.qualityLabel || muxed18.resolution || "360p").trim();
    clientVideoFormats.push({
      itag: 18,
      label: label18,
      qualityNum: parseQualityNum(label18, dims18.width, dims18.height) || 360,
      width: dims18.width || 640,
      height: dims18.height || 360,
      fps: Number(muxed18.fps) || 30,
      type: String(muxed18.type || 'video/mp4; codecs="avc1.42001E, mp4a.40.2"'),
      bitrate: Number(muxed18.bitrate) || 0,
      encoding: String(muxed18.encoding || "h264"),
      muxed: true,
    });
  }

  let encodedVidUrl = "";
  if (vidurl) {
    for (let i = 0; i < vidurl.length; i++) {
      encodedVidUrl += vidurl.charCodeAt(i).toString(16) + "-";
    }
  }

  const pathStr = "/companion/latest_version?id=" + v + "&itag=18&local=true";
  const pathArr = [];
  for (let i = 0; i < pathStr.length; i++) {
    pathArr.push(pathStr.charCodeAt(i) ^ 0x5a);
  }

  const rToken = crypto.randomBytes(8).toString("hex").slice(0, 13);
  const checkToken = typeof companionCheckToken === "string" ? companionCheckToken : "";

  const embedConfig = {
    mode: isShowHow ? "showhow" : isAudioType ? "audio" : isMobileType ? "mobile" : "video",
    isMobile: isMobileType,
    v,
    actualHost,
    proxyBase,
    encodedVidUrl,
    obfPath: pathArr,
    rToken,
    checkToken,
    forcequality: typeof forcequality === "string" ? forcequality : "",
    invMeta: {
      title: videoTitle,
      author: channelName,
      authorUrl: channelUrl,
      authorVerified,
      avatar: proxiedAvatarUrl,
      viewCount: videoViewCount,
      likeCount: videoLikeCount,
      dislikeCount: videoDislikeCount,
      lengthSeconds: videoLengthSeconds,
      published: videoPublished,
      publishedText: videoPublishedText,
      descriptionHtml: videoDescriptionHtml,
      description: videoDescription,
      firstRecThumb,
      recommendations: clientRecs,
      captions: clientCaptions,
      formats: clientVideoFormats,
    },
  };

  const viewData = {
    videoTitle,
    channelName,
    proxiedAvatarUrl,
    hasEngagement: Boolean(engagement !== null && engagement !== undefined),
    hasViewCount: videoViewCount !== null,
    viewCountText: videoViewCount !== null ? formatCount(videoViewCount) : "",
    likesText: engagement ? formatCount(engagement.likes) : "0",
    dislikesText: engagement ? formatCount(engagement.dislikes) : "0",
    proxyBase,
    posterMaxResUrl: `${proxyBase}/proxy?url=https://i.ytimg.com/vi/${encodeURIComponent(v)}/maxresdefault.jpg`,
    posterFallbackUrl: `${proxyBase}/proxy?url=https://i.ytimg.com/vi/${encodeURIComponent(v)}/hqdefault.jpg`,
  };

  return { embedConfig, viewData };
}

function parseProxyStartMs(req) {
  const raw = req.headers["x-request-start"] || req.headers["x-queue-start"];
  if (typeof raw !== "string") return null;

  const num = Number(raw.trim().replace(/^t=/i, ""));
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num > 1e14) return num / 1000;
  if (num > 1e11) return num;
  if (num > 1e9) return num * 1000;
  return null;
}

function dropAllOldWatchRequests() {
  currentEpoch = Date.now();
  if (typeof INNERTUBE?.dropAllPreviousRequests === "function") {
    INNERTUBE.dropAllPreviousRequests();
  }
}

function createRequestGuard(req, res, watchLimiter) {
  const guard = {
    epoch: currentEpoch,
    innertubeEpoch: INNERTUBE?.currentEpoch ?? null,
    startedAt: Date.now(),
    proxyStartedAt: parseProxyStartMs(req),
    disconnected: false,
  };

  res.once("close", () => {
    if (!res.writableFinished) {
      guard.disconnected = true;
    }
  });

  guard.isStale = ({ checkBlocked = true } = {}) => {
    const now = Date.now();
    if (
      guard.disconnected ||
      res.destroyed ||
      res.writableEnded ||
      res.headersSent
    ) {
      return true;
    }
    if (
      guard.proxyStartedAt !== null &&
      guard.proxyStartedAt < systemStartedAt - proxyClockSkewMs
    ) {
      return true;
    }
    if (
      guard.proxyStartedAt !== null &&
      guard.proxyStartedAt < currentEpoch - proxyClockSkewMs
    ) {
      return true;
    }
    if (currentEpoch !== guard.epoch) {
      return true;
    }
    if (
      guard.innertubeEpoch !== null &&
      INNERTUBE?.currentEpoch !== guard.innertubeEpoch
    ) {
      return true;
    }
    if (now - guard.startedAt > watchMaxRequestAgeMs) {
      return true;
    }
    if (checkBlocked && watchLimiter && watchLimiter.isBlocked(req, now)) {
      return true;
    }
    return false;
  };

  guard.dropIfStale = (options) => {
    if (!guard.isStale(options)) return false;
    if (!res.headersSent && !res.writableEnded && !res.destroyed) {
      res.status(499).send("Request dropped by server.");
    }
    return true;
  };

  return guard;
}

class WatchRateLimiter {
  constructor(cfg = watchLimit) {
    this.cfg = cfg;
    this.clients = new Map();
    this.middleware = this.handle.bind(this);
    setInterval(() => this.sweep(), cfg.sweepMs).unref();
  }

  isBlocked(req, now = Date.now()) {
    const state = this.clients.get(this.getClientKey(req));
    return Boolean(state && state.blockedUntil > now);
  }

  handle(req, res, next) {
    const now = Date.now();
    const state = this.getState(this.getClientKey(req), now);

    if (state.blockedUntil > now) {
      if (++state.blockedHits % 10 === 0) this.applyCooldown(state, now);
      return this.deny(res, state.blockedUntil - now);
    }

    if (state.inFlight >= this.cfg.maxInFlight) {
      return this.deny(res, 2000);
    }

    const videoId = typeof req.query.v === "string" ? req.query.v.trim() : "";
    const cost = this.getCost(req, state, videoId, now);

    if (state.burst < cost || state.sustained < cost) {
      state.blockedHits = 1;
      return this.deny(res, this.applyCooldown(state, now));
    }

    state.burst -= cost;
    state.sustained -= cost;
    this.trackVideo(state, videoId, now);
    this.trackInFlight(state, res);

    return next();
  }

  getState(key, now) {
    let state = this.clients.get(key);

    if (!state) {
      state = {
        burst: this.cfg.burst.capacity,
        sustained: this.cfg.sustained.capacity,
        refilledAt: now,
        lastSeen: now,
        videos: new Map(),
        inFlight: 0,
        strikes: 0,
        lastStrikeAt: 0,
        blockedUntil: 0,
        blockedHits: 0,
      };
      this.evictIfFull();
    } else {
      const elapsedSec = Math.max(0, now - state.refilledAt) / 1000;
      state.burst = Math.min(
        this.cfg.burst.capacity,
        state.burst + elapsedSec * this.cfg.burst.perSec
      );
      state.sustained = Math.min(
        this.cfg.sustained.capacity,
        state.sustained + elapsedSec * this.cfg.sustained.perSec
      );
      state.refilledAt = now;
      state.lastSeen = now;
      if (state.strikes > 0 && now - state.lastStrikeAt > this.cfg.strikeResetMs) {
        state.strikes = 0;
        state.blockedHits = 0;
      }
      this.clients.delete(key);
    }

    this.clients.set(key, state);
    return state;
  }

  getCost(req, state, videoId, now) {
    for (const [id, seenAt] of state.videos) {
      if (now - seenAt > this.cfg.distinctWindowMs) state.videos.delete(id);
    }

    let cost = 1;
    if (videoId) {
      const seenAt = state.videos.get(videoId);
      if (seenAt !== undefined && now - seenAt <= this.cfg.sameVideoMs) {
        cost = this.cfg.sameVideoCost;
      } else if (!this.cfg.videoId.test(videoId)) {
        cost = this.cfg.invalidIdCost;
      } else if (state.videos.size >= this.cfg.distinctLimit) {
        const extra = state.videos.size - this.cfg.distinctLimit + 1;
        cost += Math.min(2.5, extra * 0.25);
      }
    }

    return this.isAutomated(req) ? cost * this.cfg.botMultiplier : cost;
  }

  isAutomated(req) {
    const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "";
    if (!ua || this.cfg.botUa.test(ua)) return true;

    const accept = typeof req.headers.accept === "string" ? req.headers.accept.toLowerCase() : "";
    return (
      !accept.includes("text/html") &&
      !req.headers["accept-language"] &&
      !req.headers["sec-fetch-mode"]
    );
  }

  trackVideo(state, videoId, now) {
    if (!videoId) return;
    state.videos.delete(videoId);
    if (state.videos.size >= this.cfg.maxTrackedVideos) {
      state.videos.delete(state.videos.keys().next().value);
    }
    state.videos.set(videoId, now);
  }

  trackInFlight(state, res) {
    state.inFlight += 1;
    let done = false;
    const release = () => {
      if (done) return;
      done = true;
      state.inFlight = Math.max(0, state.inFlight - 1);
    };
    res.once("finish", release);
    res.once("close", release);
  }

  applyCooldown(state, now) {
    state.strikes = Math.min(state.strikes + 1, this.cfg.cooldownsMs.length);
    state.lastStrikeAt = now;
    const ms = this.cfg.cooldownsMs[state.strikes - 1];
    state.blockedUntil = Math.max(state.blockedUntil, now + ms);
    return state.blockedUntil - now;
  }

  deny(res, retryAfterMs) {
    res.header("Retry-After", String(Math.max(1, Math.ceil(retryAfterMs / 1000))));
    return res.status(429).send("Too Many Requests");
  }

  evictIfFull() {
    if (this.clients.size < this.cfg.maxEntries) return;
    let scanned = 0;
    for (const [key, state] of this.clients) {
      if (state.inFlight === 0) {
        this.clients.delete(key);
        return;
      }
      if (++scanned >= 64) break;
    }
    const oldest = this.clients.keys().next().value;
    if (oldest !== undefined) this.clients.delete(oldest);
  }

  sweep() {
    const now = Date.now();
    for (const [key, state] of this.clients) {
      if (
        state.inFlight === 0 &&
        state.blockedUntil <= now &&
        now - state.lastSeen > this.cfg.idleTtlMs
      ) {
        this.clients.delete(key);
      }
    }
  }

  getClientKey(req) {
    const xff = req.headers["x-forwarded-for"];
    const forwarded = Array.isArray(xff)
      ? xff.flatMap((v) => String(v).split(","))
      : typeof xff === "string"
        ? xff.split(",")
        : [];

    const candidates = [
      req.headers["cf-connecting-ip"],
      req.headers["x-real-ip"],
      ...forwarded,
      req.ip,
      req.socket?.remoteAddress,
    ];

    for (const raw of candidates) {
      const ip = this.normalizeIp(raw);
      if (ip) return net.isIP(ip) === 6 ? this.toIpv6Prefix(ip) : ip;
    }
    return "unknown";
  }

  normalizeIp(value) {
    if (typeof value !== "string") return "";
    let raw = value.trim();
    if (!raw) return "";

    const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(raw);
    if (bracketed) raw = bracketed[1];
    else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(raw)) raw = raw.split(":")[0];

    raw = raw.split("%")[0];
    if (/^::ffff:/i.test(raw) && net.isIP(raw.slice(7)) === 4) {
      return raw.slice(7);
    }
    return net.isIP(raw) !== 0 ? raw : "";
  }

  toIpv6Prefix(ip) {
    const [leftPart, rightPart] = ip.toLowerCase().split("::");
    const left = leftPart ? leftPart.split(":") : [];
    const right = rightPart ? rightPart.split(":") : [];
    const tail = rightPart !== undefined ? right : left;

    if (tail.length && tail[tail.length - 1].includes(".")) {
      const octets = tail.pop().split(".").map(Number);
      if (
        octets.length !== 4 ||
        octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
      ) {
        return ip;
      }
      tail.push(((octets[0] << 8) | octets[1]).toString(16));
      tail.push(((octets[2] << 8) | octets[3]).toString(16));
    }

    const missing = 8 - (left.length + right.length);
    if (missing < 0) return ip;

    const groups = [...left, ...Array(missing).fill("0"), ...right];
    if (groups.length !== 8) return ip;

    return `${groups.slice(0, 4).map((g) => g.padStart(4, "0")).join(":")}::/64`;
  }
}

function createEmbedAltchaLimiter(watchLimiter, windowMs = 60000, maxRequests = 60) {
  const buckets = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = watchLimiter.getClientKey(req);
    const now = Date.now();
    let entry = buckets.get(key);

    if (!entry || now >= entry.resetAt) {
      if (buckets.size >= 50000) {
        const oldest = buckets.keys().next().value;
        if (oldest !== undefined) buckets.delete(oldest);
      }
      entry = { count: 1, resetAt: now + windowMs };
      buckets.set(key, entry);
    } else {
      entry.count += 1;
    }

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: "Too many requests",
        retryAfter: retryAfterSec,
      });
    }

    return next();
  };
}

function createCheckToken(videoId, cfg = defaultConfig) {
  if (!cfg?.enableCheck || !videoId) return "";
  const rawSecret = cfg.checkKey || cfg["check_key"] || cfg["secret_key"] || "";
  if (!rawSecret) return "";

  const key = Buffer.from(String(rawSecret), "utf8");
  const algByLen = {
    16: "aes-128-ecb",
    24: "aes-192-ecb",
    32: "aes-256-ecb",
  };
  const algorithm = algByLen[key.length];
  if (!algorithm) {
    console.error(
      `[CheckToken] Invalid key length (${key.length} bytes). Must be 16, 24, or 32 bytes to match Companion's secret key.`
    );
    return "";
  }

  const timestampNow = Math.floor(Date.now() / 1000);
  const payload = `${timestampNow}|${videoId}`;

  const cipher = crypto.createCipheriv(algorithm, key, null);
  cipher.setAutoPadding(true);
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);

  return encrypted
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function linkify(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;

  return text.replace(urlRegex, (url) => {
    return `<a href="/api/redirect?u=${btoa(
      url
        .replace(/twitter\.com/g, "nitter.net")
        .replace(/reddit\.com/g, "teddit.net")
        .replace("https://youtube.com", "")
        .replace("https://youtu.be", "")
    )}" target="_blank">${url}</a>`;
  });
}

function channelurlfixer(text) {
  const regex = /<a\s+href="\/channel\/([^"]+)"/g;
  const updatedDescription = text.replace(regex, '<a href="/channel?id=$1"');
  return updatedDescription;
}

function endsWithYouTubeAutoGenerated(text) {
  const target = " Auto-generated by YouTube. ";
  return text.endsWith(target);
}

const sha384 = modules.hash;
const delim1 =
  '</div></div></div></div><div class="hwc"><div class="BNeawe tAd8D AP7Wnd"><div><div class="BNeawe tAd8D AP7Wnd">';
const delim2 =
  '</div></div></div></div></div><div><span class="hwc"><div class="BNeawe uEec3 AP7Wnd">';
const url = "https://www.google.com/search?q=";

async function lyricsFinder(e = "", d = "") {
  let i;
  try {
    i = await fetch(`${url}${encodeURIComponent(d + " " + e)}+lyrics`);
    i = await i.text();
    [, i] = i.split(delim1);
    [i] = i.split(delim2);
  } catch {
    try {
      i = await fetch(`${url}${encodeURIComponent(d + " " + e)}+song+lyrics`);
      i = await i.text();
      [, i] = i.split(delim1);
      [i] = i.split(delim2);
    } catch {
      try {
        i = await fetch(`${url}${encodeURIComponent(d + " " + e)}+song`);
        i = await i.text();
        [, i] = i.split(delim1);
        [i] = i.split(delim2);
      } catch {
        try {
          i = await fetch(`${url}${encodeURIComponent(d + " " + e)}`);
          i = await i.text();
          [, i] = i.split(delim1);
          [i] = i.split(delim2);
        } catch {
          i = "";
        }
      }
    }
  }
  const ret = i.split("\n");
  let final = "";
  for (let j = 0; j < ret.length; j += 1) {
    final = `${final}${htmlToText(ret[j])}\n`;
  }
  return final.trim();
}

function toObject(arr) {
  const rv = {};
  for (let i = 0; i < arr.length; ++i) if (arr[i] !== undefined) rv[i] = arr[i];
  return rv;
}

function lightOrDark(color) {
  let r, g, b, hsp;

  if (color.match(/^rgb/)) {
    color = color.match(
      /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/
    );

    r = color[1];
    g = color[2];
    b = color[3];
  } else {
    color = +("0x" + color.slice(1).replace(color.length < 5 && /./g, "$&$&"));

    r = color >> 16;
    g = (color >> 8) & 255;
    b = color & 255;
  }

  hsp = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));

  if (hsp > 127.5) {
    return "light";
  } else {
    return "dark";
  }
}

function isDntEnabled(req) {
  const dntHeader = req.header("DNT");
  return dntHeader && (dntHeader === "1" || dntHeader === "true");
}

function IsInArray(array, id) {
  return array.some((item) => item.id === id);
}

function getJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return false;
  }
}

/* support button */
const patreonRegex = /https:\/\/(?:www\.)?patreon\.com\/(?<name>[\w\d_-]+)/;

/* connections */
const twitterRegex = /https:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/(?<name>[\w\d_-]+)/;
const cordRegex = /https:\/\/(?:www\.)?discord\.gg\/(?<name>[\w\d_-]+)/;
const twitchRegex = /https:\/\/(?:www\.)?twitch\.tv\/(?<name>[\w\d_-]+)/;
const redditRegex = /https:\/\/(?:www\.)?reddit\.com\/r\/(?<name>[\w\d_-]+)/;
const tiktokRegex = /https:\/\/(?:www\.)?tiktok\.com\/@(?<name>[\w\d_.-]+)/;
const blueskyRegex = /https:\/\/(?:www\.)?bsky\.app\/profile\/(?<name>[\w\d\.-]+)/;

/* developer */
const githubRegex = /https:\/\/(?:www\.)?github\.com\/(?<name>[\w\d_-]+)/;

/* games */
const steamRegex = /https:\/\/(?:www\.)?steamcommunity\.com\/(?:(?:id)|(?:profiles))\/(?<name>[\w\d_-]+)/;

/* meta software */
const instagramRegex = /https:\/\/(?:www\.)?instagram\.com\/(?<name>[\w\d_.-]+)/;
const threadsByInstagramRegex = /https:\/\/(?:www\.)?threads\.net\/@(?<name>[\w\d_.-]+)/;
const facebookRegex = /https:\/\/(?:www\.)?facebook\.com\/(?<name>[\w\d_-]+)/;

/* creator / media */
const floatplaneRegex = /https:\/\/(?:www\.)?floatplane\.com\/channel\/(?<name>[\w\d_-]+)/;

/* music */
const lnktoRegex = /(?:https?:\/\/)?(?:(?<subdomain>[\w-]+)\.)?(?<domain>lnk\.to|ffm\.to)\/(?<path>\S*)/i;
const soundcloudRegex = /https:\/\/(?:www\.)?soundcloud\.com\/(?<name>[\w\d_-]+)/;

module.exports = function (app, config, renderTemplate) {
  const watchLimiter = new WatchRateLimiter();
  const watchRateLimit = watchLimiter.middleware;
  const embedAltchaLimiter = createEmbedAltchaLimiter(watchLimiter, 60 * 1000, 60);
  const embedUnlockJsonParser = express.json({ limit: "16kb" });

  if (app && app.locals) {
    app.locals.dropOldWatchRequests = dropAllOldWatchRequests;
  }

  function rejectOldRequests(req, res, next) {
    const guard = createRequestGuard(req, res, watchLimiter);
    req.requestGuard = guard;
    if (guard.dropIfStale({ checkBlocked: false })) {
      return;
    }
    return next();
  }

  app.get("/old", function (req, res) {
    const v = req.query.v;

    renderTemplate(res, req, "poketube-old.ejs", {
      v,
    });
  });

  const invvidCache = new Map();
  const cacheTtl = 60 * 60 * 1000;

  function toBase64(val) {
    return Buffer.from(String(val)).toString("base64");
  }

  function getBlockedReason(videoId) {
    try {
      const filePath = path.join(process.cwd(), "blockedreasons.txt");
      if (!fs.existsSync(filePath)) return null;

      const lines = fs.readFileSync(filePath, "utf-8").split(/\r?\n/);
      for (const line of lines) {
        if (!line.trim()) continue;
        const [id, reason] = line.split("|");
        if (id && id.trim() === videoId) {
          return reason ? reason.trim() : "BLOCKED";
        }
      }
    } catch (err) {
      console.error("Error reading blockedreasons.txt:", err);
    }
    return null;
  }

  async function fetchEmbedUpstreamData(v) {
    let engagement = null;
    let invvid = null;

    try {
      const engagementResponse = await fetch(
        `https://ryd-proxy.kavin.rocks/votes/${encodeURIComponent(v)}`
      );

      if (engagementResponse.status === 404) {
        return {
          engagement: null,
          invvid: null,
          videoError: {
            status: 404,
            message: "Video not found",
          },
        };
      }

      if (engagementResponse.ok) {
        engagement = await engagementResponse.json();
      }
    } catch {
      engagement = null;
    }

    const now = Date.now();
    const cachedData = invvidCache.get(v);

    if (cachedData && now - cachedData.timestamp < cacheTtl) {
      invvid = cachedData.data;
    } else {
      try {
        const urlParams = `h=${toBase64(now)}&g=${serverGeneration}&hl=en-US`;
        const videoUrl = `${config.invapi}/videos/${encodeURIComponent(v)}?${urlParams}`;

        const invResponse = await fetch(videoUrl, {
          headers: {
            "User-Agent": config.useragent,
          },
        });

        if (invResponse.ok) {
          invvid = await invResponse.json();
          invvidCache.set(v, {
            data: invvid,
            timestamp: now,
          });
        }
      } catch {
        invvid = null;
      }
    }

    return {
      engagement,
      invvid,
      videoError: null,
    };
  }

  app.get("/api/embed/altcha.js", function (req, res) {
    if (!isAltchaEnabled(config)) {
      return res.status(404).send("ALTCHA is disabled");
    }

    const widgetFile = resolveAltchaWidgetFile();
    if (!widgetFile) {
      console.error(
        "[ALTCHA] Could not find altcha widget bundle."
      );
      return res.status(503).send("ALTCHA widget bundle unavailable");
    }

    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.sendFile(widgetFile);
  });

  app.get("/api/embed/altcha/challenge", embedAltchaLimiter, async function (req, res) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

    if (!isAltchaEnabled(config)) {
      return res.status(404).json({ error: "ALTCHA is disabled" });
    }

    const v = typeof req.query.v === "string" ? req.query.v.trim() : "";
    if (!/^[a-zA-Z0-9_-]{11}$/.test(v)) {
      return res.status(400).json({ error: "Invalid video ID" });
    }

    const blockedReason = getBlockedReason(v);
    if (blockedReason) {
      return res.status(403).json({ error: blockedReason });
    }

    try {
      const challenge = await createEmbedAltchaChallenge(v, config);
      return res.json(challenge);
    } catch (err) {
      console.error(
        "[ALTCHA] Failed to create challenge.",
        err.message
      );
      return res.status(503).json({ error: "Verification service unavailable" });
    }
  });

  app.post(
    "/api/embed/unlock",
    embedAltchaLimiter,
    embedUnlockJsonParser,
    async function (req, res) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

      if (!isAltchaEnabled(config)) {
        return res.status(404).json({ ok: false, error: "ALTCHA is disabled" });
      }

      const body = req.body && typeof req.body === "object" ? req.body : {};
      const v = typeof body.v === "string" ? body.v.trim() : "";
      const type = typeof body.type === "string" ? body.type.trim() : "";
      const forcequality =
        typeof body.forcequality === "string" ? body.forcequality.trim() : "";
      const altchaPayload = typeof body.altcha === "string" ? body.altcha : "";

      if (!/^[a-zA-Z0-9_-]{11}$/.test(v)) {
        return res.status(400).json({
          ok: false,
          videoError: {
            status: 400,
            message: "Invalid video ID",
          },
        });
      }

      const blockedReason = getBlockedReason(v);
      if (blockedReason) {
        return res.status(403).json({
          ok: false,
          videoError: {
            status: 403,
            message: blockedReason,
          },
        });
      }

      const verification = await verifyEmbedAltcha(altchaPayload, v, config);
      if (!verification.verified) {
        return res.status(403).json({
          ok: false,
          error: "Verification failed",
        });
      }

      const { engagement, invvid, videoError } = await fetchEmbedUpstreamData(v);
      if (videoError) {
        return res.status(videoError.status || 404).json({
          ok: false,
          videoError,
        });
      }

      const companionCheckToken = createCheckToken(invvid?.videoId || v, config);
      const { embedConfig, viewData } = buildEmbedPayload({
        v,
        hostname: req.hostname,
        type,
        showHow: false,
        forcequality,
        invvid,
        engagement,
        vidurl: config.videourl,
        mediaProxy: config["media_proxy"],
        companionCheckToken,
      });

      return res.json({
        ok: true,
        embedConfig,
        viewData,
      });
    }
  );

  app.get("/embed/:v", async function (req, res) {
    const v = req.params.v;
    const hostname = req.hostname;
    const showHow = req.query.showHow;
    const type = req.query.type;
    const forcequality =
      typeof req.query.forcequality === "string" ? req.query.forcequality : "";
    const isShowHow = showHow === true || showHow === "true";

    if (!/^[a-zA-Z0-9_-]{11}$/.test(v)) {
      return renderTemplate(res.status(400), req, "embed.ejs", {
        v,
        hostname,
        type,
        showHow,
        forcequality,
        videoError: {
          status: 400,
          message: "Invalid video ID",
        },
        altchaRequired: false,
        altchaScriptUrl: "",
        altchaChallengeUrl: "",
        altchaUnlockUrl: "",
        embedPayload: null,
      });
    }

    const blockedReason = getBlockedReason(v);
    if (blockedReason) {
      return renderTemplate(res.status(403), req, "embed.ejs", {
        v,
        hostname,
        type,
        showHow,
        forcequality,
        videoError: {
          status: 403,
          message: blockedReason,
        },
        altchaRequired: false,
        altchaScriptUrl: "",
        altchaChallengeUrl: "",
        altchaUnlockUrl: "",
        embedPayload: null,
      });
    }

    const altchaEnabled = isAltchaEnabled(config);

    if (altchaEnabled && isShowHow) {
      const embedPayload = buildEmbedPayload({
        v,
        hostname,
        type,
        showHow: true,
        forcequality,
        invvid: null,
        engagement: null,
        vidurl: "",
        mediaProxy: "",
        companionCheckToken: "",
      });

      return renderTemplate(res, req, "embed.ejs", {
        v,
        hostname,
        type,
        showHow,
        forcequality,
        videoError: null,
        altchaRequired: false,
        altchaScriptUrl: "",
        altchaChallengeUrl: "",
        altchaUnlockUrl: "",
        embedPayload,
      });
    }

    if (altchaEnabled) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      return renderTemplate(res, req, "embed.ejs", {
        v,
        hostname,
        type,
        showHow: false,
        forcequality,
        videoError: null,
        altchaRequired: true,
        altchaScriptUrl: "/api/embed/altcha.js",
        altchaChallengeUrl: `/api/embed/altcha/challenge?v=${encodeURIComponent(v)}`,
        altchaUnlockUrl: "/api/embed/unlock",
        embedPayload: null,
      });
    }

    const { engagement, invvid, videoError } = await fetchEmbedUpstreamData(v);
    if (videoError) {
      return renderTemplate(res.status(videoError.status || 404), req, "embed.ejs", {
        v,
        hostname,
        type,
        showHow,
        forcequality,
        videoError,
        altchaRequired: false,
        altchaScriptUrl: "",
        altchaChallengeUrl: "",
        altchaUnlockUrl: "",
        embedPayload: null,
      });
    }

    const companionCheckToken = createCheckToken(invvid?.videoId || v, config);
    const embedPayload = buildEmbedPayload({
      v,
      hostname,
      type,
      showHow,
      forcequality,
      invvid,
      engagement,
      vidurl: config.videourl,
      mediaProxy: config["media_proxy"],
      companionCheckToken,
    });

    return renderTemplate(res, req, "embed.ejs", {
      v,
      hostname,
      type,
      showHow,
      forcequality,
      videoError: null,
      altchaRequired: false,
      altchaScriptUrl: "",
      altchaChallengeUrl: "",
      altchaUnlockUrl: "",
      embedPayload,
    });
  });

  async function fetchOEmbed(videoId) {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
      const response = await fetch(oembedUrl);
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  async function fetchEngagement(videoId) {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(String(videoId || ""))) {
      return null;
    }
    try {
      const response = await fetch(
        `https://ryd-proxy.kavin.rocks/votes/${encodeURIComponent(videoId)}`
      );
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  app.get("/watch", rejectOldRequests, watchRateLimit, async (req, res) => {
    const guard = req.requestGuard;

    const { dm, region, hl, v, e, r, f, m, quality: q, a, universe, dyx } = req.query;

    if (!v) {
      return res.redirect("/");
    }

    const defaultMediaProxy = req.useragent?.source?.includes("Pardus")
      ? "https://nyc1.pokejan.ggtyler.dev/"
      : config["media_proxy"];

    const pageUrl = `${req.protocol}://${req.get("host")}${req.originalUrl}`;

    const isMatch = /^([a-zA-Z0-9_-]{11})/.test(v);

    if (!isMatch) {
      res.status(500);
      res.header("X-Robots-Tag", "noindex, nofollow");
      return renderTemplate(res, req, "invalid-video.ejs", {
        v,
        err_reason: "not found",
        oembed: null,
        engagement: null,
        hostname: req.hostname,
        url: pageUrl,
        convertLegacy,
        mediaproxy: defaultMediaProxy,
      });
    }

    const contentlang = hl || "en-US";
    const contentregion = region || "US";

    const isVideoValid = await INNERTUBE.isvalidvideo(v);
    if (guard.dropIfStale()) return;

    if (!isVideoValid) {
      const [oembed, engagement] = await Promise.all([
        fetchOEmbed(v),
        fetchEngagement(v),
      ]);
      if (guard.dropIfStale()) return;

      res.status(500);
      res.header("X-Robots-Tag", "noindex, nofollow");
      return renderTemplate(res, req, "invalid-video.ejs", {
        v,
        err_reason: "not found",
        oembed,
        engagement,
        hostname: req.hostname,
        url: pageUrl,
        convertLegacy,
        mediaproxy: defaultMediaProxy,
      });
    }

    const u = await mediaProxyFetcher(v);
    if (guard.dropIfStale()) return;

    const secure = ["poketube.fun"].includes(req.hostname);
    const verify = req.hostname === "poketube.sudovanilla.com";

    const officialHost = "poketube.fun";

    if (req.hostname !== officialHost && config.invapi.includes("invid-api.poketube.fun")) {
      const message = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Configuration Error - Poke</title>
        <style>
          @font-face {
            font-family: "PokeTube Flex";
            src: url("/static/robotoflex.ttf");
            font-style: normal;
            font-stretch: 1% 800%;
            font-display: swap;
          }

          :root {
            --bg-surface: #0f0f0f;
            --bg-container: #1e1e1e;
            --bg-container-high: #282828;
            --text-primary: #f1f1f1;
            --text-secondary: #aaaaaa;
            --accent-primary: #a8c7fa;
            --accent-on-primary: #062e6f;
          }

          * {
            box-sizing: border-box;
          }

          body {
            background-color: var(--bg-surface);
            color: var(--text-primary);
            font-family: "PokeTube Flex", Roboto, system-ui, sans-serif;
            margin: 0;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
          }

          header {
            height: 56px;
            padding: 0 24px;
            display: flex;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          }

          .logo {
            height: 28px;
            width: auto;
          }

          main {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 32px;
          }

          .error-wrapper {
            background-color: var(--bg-container);
            border-radius: 32px;
            padding: 64px;
            max-width: 1200px;
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 64px;
          }

          .warning-content {
            flex: 1;
            max-width: 680px;
          }

          h1 {
            font-size: 2.5rem;
            font-weight: 800;
            font-stretch: 150%;
            font-variation-settings: "wdth" 150, "wght" 800;
            margin: 0 0 20px 0;
            line-height: 1.15;
            letter-spacing: -0.01em;
          }

          p {
            color: var(--text-secondary);
            font-size: 1.05rem;
            line-height: 1.65;
            margin: 0 0 16px 0;
          }

          code {
            background-color: var(--bg-container-high);
            color: var(--text-primary);
            padding: 3px 8px;
            border-radius: 6px;
            font-family: monospace;
            font-size: 0.9rem;
          }

          .admin-box {
            margin: 28px 0;
          }

          .admin-box p {
            margin: 0;
            font-size: 0.95rem;
            color: var(--text-primary);
          }

          .actions {
            margin-top: 32px;
            display: flex;
            gap: 12px;
          }

          .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background-color: var(--accent-primary);
            color: var(--accent-on-primary);
            text-decoration: none;
            font-weight: 600;
            font-size: 0.95rem;
            padding: 14px 28px;
            border-radius: 999px;
            transition: opacity 0.2s ease, transform 0.1s ease;
          }

          .btn:hover {
            opacity: 0.9;
          }

          .btn:active {
            transform: scale(0.98);
          }

          .mascot-container {
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .mascot-container img {
            max-width: 320px;
            height: auto;
            border-radius: 16px;
          }

          @media (max-width: 900px) {
            .error-wrapper {
              flex-direction: column-reverse;
              padding: 40px 28px;
              gap: 32px;
              text-align: left;
            }
            .mascot-container img {
              max-width: 200px;
            }
            h1 {
              font-size: 1.85rem;
            }
          }
        </style>
      </head>
      <body>
        <header>
          <img src="/css/poke-logo-pride.svg" alt="Poke" class="logo">
        </header>

        <main>
          <div class="error-wrapper">
            <div class="warning-content">
              <h1>You can't watch videos without changing the API</h1>

              <p>
                This custom instance is currently configured to use the default Poke API endpoint.
              </p>

              <p>
                YouTube aggressively rate-limits traffic and blocks IP addresses fast when too many video requests come from a single server. When multiple instances share the same public backend, the server's IP gets flagged and throttled almost immediately, breaking video playback for everyone. To watch videos on this instance, a dedicated Invidious backend is required.
              </p>

              <div class="admin-box">
                <p>
                  <strong>To SYSADMIN:</strong> Host your own Invidious instance, update the API URL in <code>config.json</code>, and restart the server. Also, don't forget to change the URLs for other Poke services in the configuration as well.
                </p>
              </div>

              <div class="actions">
                <a href="https://docs.invidious.io/installation/" target="_blank" class="btn">
                  Invidious Setup Guide
                </a>
              </div>
            </div>

            <div class="mascot-container">
              <img src="/static/poke-mascot-new.webp?v=2" alt="Poke Mascot">
            </div>
          </div>
        </main>
      </body>
      </html>
    `;

      return res.status(500).send(message);
    }

    INNERTUBE.getYouTubePlayerInfo(f, v, contentlang, contentregion).then(
      async (data) => {
        if (guard.dropIfStale()) return;

        if (data?.reason === "REQUEST_DROPPED") {
          if (!res.headersSent && !res.writableEnded && !res.destroyed) {
            return res.status(499).send("Request dropped by server.");
          }
          return;
        }

        try {
          const knownErrors = {
            COPYRIGHT_BLOCKED: "This video contains content from a copyright holder who has blocked it.",
            UPLOADER_REMOVED: "This video has been removed by the uploader.",
            VIDEO_UNAVAILABLE: "Video unavailable.",
            INAPPROPRIATE: "This video may be inappropriate for some users.",
          };

          if (data?.error) {
            const [oembed, engagement] = await Promise.all([
              fetchOEmbed(v),
              data?.engagement ? Promise.resolve(data.engagement) : fetchEngagement(v),
            ]);
            if (guard.dropIfStale()) return;

            res.status(500);
            res.header("X-Robots-Tag", "noindex, nofollow");
            return renderTemplate(res, req, "invalid-video.ejs", {
              v,
              error: true,
              error_message: data.message || "An error occurred",
              knownErrors,
              err_reason: data.reason || data.message,
              oembed,
              engagement,
              hostname: req.hostname,
              url: pageUrl,
              convertLegacy,
              mediaproxy: defaultMediaProxy,
            });
          }

          const channelUploads = data?.["channel_uploads"];
          const json = data?.json;
          const engagement = data?.engagement;
          const invComments = data?.comments || "Disabled";
          const invVid = data?.vid;
          const desc = data?.desc || "";

          let d = false;
          if (desc !== "[object Object]") {
            d = desc.toString().replace(/\n/g, " <br> ");
          }

          const descriptionString = String(invVid?.description).replace(/\bx.com\b/, "twitter.com");

          function extractInfo(regex) {
            return descriptionString !== "[object Object]"
              ? (regex.exec(descriptionString) ?? {}).groups
              : undefined;
          }

          const support = extractInfo(patreonRegex);
          const twitterInfo = extractInfo(twitterRegex);
          const linkto = extractInfo(lnktoRegex);
          const discord = extractInfo(cordRegex);
          const twitch = extractInfo(twitchRegex);
          const reddit = extractInfo(redditRegex);
          const tiktok = extractInfo(tiktokRegex);
          const github = extractInfo(githubRegex);
          const steam = extractInfo(steamRegex);
          const soundcloud = extractInfo(soundcloudRegex);
          const floatplane = extractInfo(floatplaneRegex);
          const bluesky = extractInfo(blueskyRegex);

          /* meta software */
          const instagram = extractInfo(instagramRegex);
          const threadsByInstagram = extractInfo(threadsByInstagramRegex);
          const facebook = extractInfo(facebookRegex);

          const videoObject = invVid?.adaptiveFormats;
          function findItag(adaptiveFormats) {
            return;
          }

          const itagHd = findItag(videoObject);
          const proxyurl = config["p_url"];
          let vidurl = config.videourl;
          let isvidious = true;
          let mediaproxy = config["media_proxy"];
          let isSchoolProxy;

          if (req.useragent.source.includes("Pardus")) {
            vidurl = "https://iv.ggtyler.dev";
            mediaproxy = "https://nyc1.pokejan.ggtyler.dev/";
            isvidious = true;
            isSchoolProxy = "";
          }

          const badges = "";
          const comments = "";
          const nnn = "";

          const dntVal = isDntEnabled(req);

          if (
            invVid?.error ===
              "The uploader has not made this video available in your country" ||
            invVid?.error === "This video is not available"
          ) {
            return res.send(
              "error: " + invVid.error + " please refresh the page please qt"
            );
          }

          const uaos = req.useragent.os;
          const browser = req.useragent.browser;
          const isOldWindows =
            (uaos === "Windows 7" || uaos === "Windows 8") &&
            browser === "Firefox";

          let shortsui;
          if (req.query.from === "short") shortsui = true;

          const companionCheckToken = createCheckToken(invVid?.videoId || v, config);

          if (guard.dropIfStale()) return;

          try {
            res.header("X-Robots-Tag", "noindex, nofollow");
            renderTemplate(res, req, "watch.ejs", {
              color: data?.color,
              color2: data?.color2,
              linkify,
              engagement,
              linkto,
              IsOldWindows: isOldWindows,
              channelurlfixer,
              itag_hd: itagHd,
              facebook,
              support,
              dyx,
              shortsui,
              queryid: v,
              u: vidurl,
              isvidious,
              video: json,
              date: invVid?.publishedText,
              e,
              a,
              twitter: twitterInfo,
              dm,
              proxyurl,
              media_proxy_url: mediaproxy,
              instagram,
              useragent: req.useragent,
              config,
              verify,
              discord,
              turntomins,
              twitch,
              github,
              steam,
              tiktok,
              bluesky,
              floatplane,
              soundcloud,
              dnt_val: dntVal,
              reddit,
              channel_uploads: channelUploads,
              secure,
              process,
              VideoData: invVid,
              isSchoolProxy,
              sha384,
              lightOrDark,
              isMobile: req.useragent.isMobile,
              tj: data?.channel,
              r,
              threads: threadsByInstagram,
              hostname: req.hostname,
              qua: q,
              inv: invComments,
              convert,
              convertLegacy,
              universe,
              wiki: data?.wiki,
              escapeHtml,
              f,
              t: config["t_url"],
              optout: m,
              badges,
              desc,
              comments,
              n: nnn,
              inv_vid: invVid,
              lyrics: "",
              companionCheckToken,
            });
          } catch (err) {
            if (guard.dropIfStale()) return;
            res.status(500);
            res.header("X-Robots-Tag", "noindex, nofollow");
            renderTemplate(res, req, "video-error.ejs", {
              v,
              err_reason: err,
            });
            console.log(err);
          }
        } catch (error) {
          if (guard.dropIfStale()) return;
          console.error(error);
          return res.redirect(`/watch?v=${req.query.v}&fx=1&err=${error}`);
        }
      }
    ).catch((error) => {
      if (guard.dropIfStale()) return;
      console.error(error);
      return res.redirect(`/watch?v=${req.query.v}&fx=1&err=${error}`);
    });
  });

  app.get("/lite", async (req, res) => {
    const { v } = req.query;

    renderTemplate(res, req, "lite.ejs", {
      videoid: v,
    });
  });
};