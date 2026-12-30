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
const getColors = require("get-image-colors");
const { convert: htmlToText } = require("html-to-text");
const media_proxy = require("../libpoketube-video.js");
const atmos = require("../../../pokeatmosurls.json");
const defaultConfig = require("../../../config.json");

const systemStartedAt = Date.now();
const serverGeneration = systemStartedAt.toString(36);
let currentEpoch = systemStartedAt;

const WATCH_MAX_REQUEST_AGE_MS = 20000;
const PROXY_CLOCK_SKEW_MS = 1000;

const ALTCHA_COOKIE_NAME = "poke_altcha_pass";
const ALTCHA_TOKEN_VERSION = 2;
const ALTCHA_PASS_TTL_SECONDS = 3 * 60 * 60;
const ALTCHA_FALLBACK_TTL_SECONDS = 60 * 60;
const ALTCHA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const ALTCHA_USED_MAX_ENTRIES = 50000;
const YT_PREVIEW_CACHE_TTL_MS = 15 * 60 * 1000;
const YT_PREVIEW_NEG_TTL_MS = 15 * 1000;
const YT_PREVIEW_MAX_ENTRIES = 5000;
const DEFAULT_COLORS = { color: "#ffabcc", color2: "#0f0f0f" };
const COLORS_TIMEOUT_MS = 1200;
const TIMED_OUT_SENTINEL = Symbol("withTimeoutFallback");

let cachedAltchaLib = null;
let cachedAltchaWidgetAssets = null;
let cachedAltchaMasterSecret = "";
let cachedAltchaKeys = null;

const usedAltchaChallenges = new Map();

function sweepExpiredMap(map, field = "expiresAt", now = Date.now()) {
  for (const [key, entry] of map) {
    const expiry = typeof entry === "number" ? entry : entry?.[field];
    if (expiry <= now) {
      map.delete(key);
    }
  }
}

setInterval(() => sweepExpiredMap(usedAltchaChallenges), 60 * 1000).unref();

function withTimeout(promise, ms, fallback = TIMED_OUT_SENTINEL) {
  const hasFallback = fallback !== TIMED_OUT_SENTINEL;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (hasFallback) {
        resolve(fallback);
      } else {
        reject(new Error("Timed out"));
      }
    }, ms);
    if (typeof timer.unref === "function") timer.unref();
    Promise.resolve(promise).then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        if (hasFallback) {
          resolve(fallback);
        } else {
          reject(err);
        }
      }
    );
  });
}

function sleepUnref(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    if (typeof timer.unref === "function") timer.unref();
  });
}

function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function decodeHtmlEntities(str) {
  return String(str ?? "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function getCookieValues(req, targetName) {
  const header = req.headers.cookie;
  const values = [];
  if (typeof header !== "string" || !header) return values;

  for (const segment of header.split(";")) {
    const part = segment.trim();
    if (!part) continue;
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const rawName = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    let name = rawName;
    let val = rawVal;
    try {
      name = decodeURIComponent(rawName);
      val = decodeURIComponent(rawVal);
    } catch {}
    if (name === targetName) {
      values.push(val);
    }
  }
  return values;
}

function isLocalHostname(hostHeader) {
  const host = String(hostHeader || "")
    .split(":")[0]
    .trim()
    .toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function isSecureRequest(req) {
  if (req.secure) return true;
  const proto = String(req.headers["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (proto === "https") return true;
  if (String(req.headers["x-forwarded-ssl"] || "").toLowerCase() === "on") return true;

  const cfVisitor = String(req.headers["cf-visitor"] || "").toLowerCase();
  if (cfVisitor.includes('"scheme":"https"') || cfVisitor.includes("https")) return true;

  const forwarded = String(req.headers.forwarded || "").toLowerCase();
  if (/proto=https\b/.test(forwarded)) return true;

  if (!isLocalHostname(req.headers.host)) {
    const origin = String(req.headers.origin || "").toLowerCase();
    const referer = String(req.headers.referer || "").toLowerCase();
    if (origin.startsWith("https://") || referer.startsWith("https://")) return true;
  }
  return false;
}

function markChallengeUsed(signature, expiresAtMs) {
  if (usedAltchaChallenges.size >= ALTCHA_USED_MAX_ENTRIES) {
    sweepExpiredMap(usedAltchaChallenges);
  }
  while (usedAltchaChallenges.size >= ALTCHA_USED_MAX_ENTRIES) {
    const oldestKey = usedAltchaChallenges.keys().next().value;
    if (oldestKey === undefined) break;
    usedAltchaChallenges.delete(oldestKey);
  }
  usedAltchaChallenges.set(signature, expiresAtMs);
}

function isAltchaEnabled(config) {
  if (typeof config?.enableAltcha === "boolean") {
    return config.enableAltcha;
  }
  return Boolean(defaultConfig?.enableAltcha);
}

function getAltchaPassTtlSeconds(config) {
  const configured = Number(
    config?.altchaPassTtlSeconds ?? defaultConfig?.altchaPassTtlSeconds
  );
  return Number.isInteger(configured) &&
    configured > 0 &&
    configured <= ALTCHA_PASS_TTL_SECONDS
    ? configured
    : ALTCHA_PASS_TTL_SECONDS;
}

function getAltchaMasterSecret(config) {
  const configured =
    config?.altchaSecret ||
    defaultConfig?.altchaSecret ||
    process.env.ALTCHA_HMAC_SECRET ||
    "";
  if (typeof configured === "string" && configured.trim()) {
    return configured.trim();
  }
  if (cachedAltchaMasterSecret) return cachedAltchaMasterSecret;

  const secretPath = path.join(process.cwd(), ".altcha-secret");
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, "utf8").trim();
      if (existing.length >= 32) {
        cachedAltchaMasterSecret = existing;
        return cachedAltchaMasterSecret;
      }
    }
  } catch {}

  const generated = crypto.randomBytes(32).toString("hex");
  try {
    fs.writeFileSync(secretPath, `${generated}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    cachedAltchaMasterSecret = generated;
  } catch (err) {
    if (err && err.code === "EEXIST") {
      try {
        const existing = fs.readFileSync(secretPath, "utf8").trim();
        if (existing.length >= 32) {
          cachedAltchaMasterSecret = existing;
          return cachedAltchaMasterSecret;
        }
      } catch {}
    }
    cachedAltchaMasterSecret = generated;
  }
  return cachedAltchaMasterSecret;
}

function getAltchaKeys(config) {
  const master = getAltchaMasterSecret(config);
  if (cachedAltchaKeys && cachedAltchaKeys.master === master) {
    return cachedAltchaKeys;
  }
  cachedAltchaKeys = {
    master,
    signatureSecret: crypto
      .createHmac("sha256", master)
      .update("altcha:challenge-signature")
      .digest("hex"),
    keySignatureSecret: crypto
      .createHmac("sha256", master)
      .update("altcha:key-signature")
      .digest("hex"),
    cookieSecret: crypto
      .createHmac("sha256", master)
      .update("altcha:clearance-cookie:v2")
      .digest(),
  };
  return cachedAltchaKeys;
}

function getAltchaLib() {
  if (!cachedAltchaLib) {
    cachedAltchaLib = require("altcha/lib");
  }
  return cachedAltchaLib;
}

function wrapExpatLibreJs(rawBuffer) {
  const text = rawBuffer
    .toString("utf8")
    .replace(/\r?\n?\/\/[#@]\s*sourceMappingURL=[^\r\n]*\s*$/, "");
  const wrapped =
    "// @license magnet:?xt=urn:btih:d3d9a9a6595521f9666a5e94cc830dab83b65699&dn=expat.txt Expat\n" +
    text +
    "\n// @license-end\n";
  const buffer = Buffer.from(wrapped, "utf8");
  const etag = `"${crypto
    .createHash("sha256")
    .update(buffer)
    .digest("hex")
    .slice(0, 16)}"`;
  return { buffer, etag };
}

function getAltchaWidgetAssets() {
  if (cachedAltchaWidgetAssets) return cachedAltchaWidgetAssets;

  const mainEntry = require.resolve("altcha");
  const mainDir = path.dirname(mainEntry);
  const minFile = path.join(mainDir, "altcha.min.js");
  const esmFile = path.join(mainDir, "altcha.js");

  let widgetPath = mainEntry;
  let isModule = false;
  if (fs.existsSync(minFile)) {
    widgetPath = minFile;
    isModule = true;
  } else if (fs.existsSync(esmFile)) {
    widgetPath = esmFile;
    isModule = true;
  }

  const sourcePath = fs.existsSync(esmFile) ? esmFile : widgetPath;
  const widget = wrapExpatLibreJs(fs.readFileSync(widgetPath));
  const source =
    sourcePath === widgetPath
      ? widget
      : wrapExpatLibreJs(fs.readFileSync(sourcePath));

  cachedAltchaWidgetAssets = { widget, source, isModule };
  return cachedAltchaWidgetAssets;
}

function signSignedToken(keys, payloadObj) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url"
  );
  const sigB64 = crypto
    .createHmac("sha256", keys.cookieSecret)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sigB64}`;
}

function verifySignedToken(token, keys, maxTtlSeconds = ALTCHA_PASS_TTL_SECONDS) {
  if (typeof token !== "string" || !token || token.length > 512) return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIndex);
  const sigB64 = token.slice(dotIndex + 1);
  if (sigB64.includes(".")) return null;

  let actualSig;
  try {
    actualSig = Buffer.from(sigB64, "base64url");
  } catch {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", keys.cookieSecret)
    .update(payloadB64)
    .digest();

  if (
    actualSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(actualSig, expectedSig)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    );
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      !parsed ||
      parsed.v !== ALTCHA_TOKEN_VERSION ||
      !Number.isFinite(parsed.iat) ||
      !Number.isFinite(parsed.iatMs) ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= nowSec ||
      parsed.exp <= parsed.iat ||
      parsed.exp - parsed.iat > maxTtlSeconds
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hasAltchaPassCookie(req) {
  return getCookieValues(req, ALTCHA_COOKIE_NAME).some((val) => val.length > 0);
}

function verifyAltchaPass(
  req,
  keys,
  maxTtlSeconds = ALTCHA_PASS_TTL_SECONDS,
  invalidBeforeMs = 0
) {
  const values = getCookieValues(req, ALTCHA_COOKIE_NAME);
  for (const value of values) {
    const parsed = verifySignedToken(value, keys, maxTtlSeconds);
    if (parsed && !parsed.p && parsed.iatMs >= invalidBeforeMs) {
      return true;
    }
  }
  return false;
}

function signAltchaFallbackToken(keys, targetPath, issuedAtMs = Date.now()) {
  const nowSec = Math.floor(issuedAtMs / 1000);
  return signSignedToken(keys, {
    v: ALTCHA_TOKEN_VERSION,
    iat: nowSec,
    iatMs: issuedAtMs,
    exp: nowSec + ALTCHA_FALLBACK_TTL_SECONDS,
    p: targetPath,
    n: crypto.randomBytes(8).toString("hex"),
  });
}

function verifyAltchaFallbackToken(req, keys, invalidBeforeMs = 0) {
  const raw = typeof req.query?._altcha === "string" ? req.query._altcha : "";
  if (!raw) return false;
  const parsed = verifySignedToken(raw, keys, ALTCHA_FALLBACK_TTL_SECONDS);
  return Boolean(
    parsed &&
      typeof parsed.p === "string" &&
      parsed.p === req.path &&
      parsed.iatMs >= invalidBeforeMs
  );
}

function setAltchaPassCookie(
  req,
  res,
  keys,
  ttlSeconds,
  issuedAtMs = Date.now()
) {
  const nowSec = Math.floor(issuedAtMs / 1000);
  const token = signSignedToken(keys, {
    v: ALTCHA_TOKEN_VERSION,
    iat: nowSec,
    iatMs: issuedAtMs,
    exp: nowSec + ttlSeconds,
    n: crypto.randomBytes(8).toString("hex"),
  });
  const expiresAt = new Date(issuedAtMs + ttlSeconds * 1000).toUTCString();
  const parts = [
    `${ALTCHA_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${ttlSeconds}`,
    `Expires=${expiresAt}`,
    "HttpOnly",
  ];
  if (isSecureRequest(req)) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.append("Set-Cookie", parts.join("; "));
}

function clearAltchaPassCookie(req, res) {
  const parts = [
    `${ALTCHA_COOKIE_NAME}=`,
    "Path=/",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "HttpOnly",
  ];
  if (isSecureRequest(req)) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.append("Set-Cookie", parts.join("; "));
}

function sanitizeReturnTo(value) {
  if (typeof value !== "string") return "/";
  const trimmed = value.trim();
  const allowedPrefix =
    trimmed.startsWith("/watch") || trimmed.startsWith("/embed/");
  if (
    !allowedPrefix ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n]/.test(trimmed)
  ) {
    return "/";
  }
  return trimmed;
}

function createEndpointRateCheck(maxHits, windowMs, getKey) {
  const hits = new Map();
  setInterval(() => sweepExpiredMap(hits, "resetAt"), windowMs).unref();

  return function endpointRateCheck(req, res, next) {
    const now = Date.now();
    const key = getKey(req);
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      if (!entry && hits.size >= 20000) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(key, entry);
      return next();
    }
    entry.count += 1;
    if (entry.count > maxHits) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retrySec));
      return res.status(429).send("Too Many Requests");
    }
    return next();
  };
}

const altchaJsonParser = express.json({ limit: "32kb" });
const altchaFormParser = express.urlencoded({ extended: false, limit: "32kb" });

function parseAltchaBody(req, res, next) {
  if (req.body && typeof req.body === "object") return next();
  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  const parser = contentType.includes("application/x-www-form-urlencoded")
    ? altchaFormParser
    : altchaJsonParser;
  return parser(req, res, (err) => {
    if (err) {
      return res.status(400).json({ ok: false, error: "Invalid request body" });
    }
    return next();
  });
}

function sendCachedJsAsset(req, res, asset, fallbackLabel) {
  try {
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.setHeader("ETag", asset.etag);
    if (req.headers["if-none-match"] === asset.etag) {
      return res.status(304).end();
    }
    return res.status(200).send(asset.buffer);
  } catch (err) {
    console.error(`Failed to load ${fallbackLabel}:`, err);
    return res.status(500).send(`${fallbackLabel} unavailable`);
  }
}

function readTextValue(val) {
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  if (typeof val === "string") return val;
  if (val && typeof val.text === "string") return val.text;
  if (Array.isArray(val?.runs)) return val.runs.map((r) => r?.text || "").join("");
  if (
    val &&
    typeof val.toString === "function" &&
    val.toString !== Object.prototype.toString
  ) {
    return String(val.toString());
  }
  return "";
}

function parseCompactCount(val, stripRegex) {
  const raw = readTextValue(val)
    .replace(/\u00a0/g, " ")
    .replace(stripRegex, "")
    .trim();
  if (!raw) return null;

  const compact = /^([\d.,]+)\s*([kmb])$/i.exec(raw);
  if (compact) {
    const num = Number(compact[1].replace(/,/g, ""));
    const mult = { k: 1e3, m: 1e6, b: 1e9 }[compact[2].toLowerCase()];
    if (Number.isFinite(num) && mult) {
      return { value: Math.max(0, Math.round(num * mult)), isExact: false };
    }
  }

  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number(digits);
  return Number.isFinite(parsed)
    ? { value: Math.max(0, Math.round(parsed)), isExact: true }
    : null;
}

function extractCommentCount(commentsResult) {
  if (!commentsResult) return 0;
  const header = commentsResult.header;
  const candidates = [
    header?.count,
    commentsResult?.count,
    header?.comments_count,
    header?.comment_count,
    commentsResult?.comments_count,
  ];
  const endpoints = commentsResult?.page?.on_response_received_endpoints;
  if (Array.isArray(endpoints)) {
    for (const ep of endpoints) {
      const items =
        ep?.contents ||
        ep?.reload_continuation_items_command?.continuation_items;
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        candidates.push(item?.count, item?.comments_count);
      }
    }
  }

  let fallbackValue = null;
  for (const candidate of candidates) {
    const parsed = parseCompactCount(candidate, /\bcomments?\b/i);
    if (!parsed) continue;
    if (parsed.isExact) return parsed.value;
    if (fallbackValue === null) fallbackValue = parsed.value;
  }
  return fallbackValue ?? 0;
}

function extractMetaAttr(html, key) {
  const regex = new RegExp(
    `<(?:meta|link)[^>]+(?:itemprop|property|name)=["']${key}["'][^>]+(?:content|href)=["']([^"']*)["'][^>]*>`,
    "i"
  );
  const reverseRegex = new RegExp(
    `<(?:meta|link)[^>]+(?:content|href)=["']([^"']*)["'][^>]+(?:itemprop|property|name)=["']${key}["'][^>]*>`,
    "i"
  );
  const match = regex.exec(html) || reverseRegex.exec(html);
  return match ? decodeHtmlEntities(match[1]).trim() : "";
}

function extractJsonObjectAfter(text, marker) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const start = text.indexOf("{", idx + marker.length - 1);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function isValidDateString(str) {
  const clean = String(str ?? "").trim();
  if (!clean || clean === "0" || /^\d+$/.test(clean)) return false;
  return !/^(?:null|undefined|nan)$/i.test(clean);
}

function isPublishedDateCandidate(text) {
  const clean = String(text || "").replace(/\u00a0/g, " ").trim();
  if (!isValidDateString(clean) || clean.length > 64) return false;
  if (
    /^(?:(?:Streamed|Premiered|Updated)\s+)?(?:\d+|a|an)\s+(?:second|minute|hour|day|week|month|year)s?\s+ago$/i.test(
      clean
    )
  ) {
    return true;
  }
  return /^(?:Premiered|Scheduled)\b/i.test(clean) || /\bago$/i.test(clean);
}

function extractLockupMetadataParts(matched) {
  const out = [];
  const rows = matched?.metadata?.metadata?.metadata_rows;
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    if (Array.isArray(row?.metadata_parts)) {
      for (const part of row.metadata_parts) {
        const text = readTextValue(part?.text ?? part).trim();
        if (text) out.push(text);
      }
    } else {
      const text = readTextValue(row?.text ?? row).trim();
      if (text) out.push(text);
    }
  }
  return out;
}

function extractItemVideoId(item) {
  return (
    item?.video_id ||
    item?.id ||
    item?.content_id ||
    item?.endpoint?.payload?.videoId ||
    item?.on_tap_endpoint?.payload?.videoId ||
    item?.renderer_context?.command_context?.on_tap?.payload?.videoId ||
    ""
  );
}

function extractSearchVideoTitle(matched) {
  for (const cand of [matched?.title, matched?.metadata?.title]) {
    const text = readTextValue(cand).trim();
    if (text) return text;
  }
  return "";
}

function scanRelativeDateInNode(root) {
  const skipKeys = new Set([
    "title",
    "description_snippet",
    "snippets",
    "author",
    "rich_thumbnail",
    "thumbnails",
    "menu",
    "endpoint",
  ]);
  const visited = new Set();
  const queue = [{ value: root, depth: 0 }];

  while (queue.length > 0) {
    const { value, depth } = queue.shift();
    if (!value || depth > 5) continue;
    if (typeof value === "string") {
      if (isPublishedDateCandidate(value)) return value.trim();
      continue;
    }
    if (typeof value !== "object" || visited.has(value)) continue;
    visited.add(value);

    if (typeof value.text === "string" || Array.isArray(value.runs)) {
      const textVal = readTextValue(value).trim();
      if (isPublishedDateCandidate(textVal)) return textVal;
    }
    if (Array.isArray(value)) {
      for (const item of value) queue.push({ value: item, depth: depth + 1 });
    } else {
      for (const [key, child] of Object.entries(value)) {
        if (!skipKeys.has(key) && child != null) {
          queue.push({ value: child, depth: depth + 1 });
        }
      }
    }
  }
  return "";
}

function extractSearchVideoPublished(matched) {
  for (const cand of [
    matched?.published,
    matched?.published_time,
    matched?.published_time_text,
    matched?.publishedTimeText,
  ]) {
    const text = readTextValue(cand).trim();
    if (
      isValidDateString(text) &&
      (isPublishedDateCandidate(text) || Number.isFinite(Date.parse(text)))
    ) {
      return text;
    }
  }

  const extraMetas = [
    ...(Array.isArray(matched?.additional_metadatas)
      ? matched.additional_metadatas.map((m) => readTextValue(m).trim())
      : []),
    ...extractLockupMetadataParts(matched),
  ];
  for (const text of extraMetas) {
    if (isPublishedDateCandidate(text)) return text;
  }

  for (const cand of [matched?.metadata_text, matched?.byline_text]) {
    const text = readTextValue(cand).trim();
    if (!text) continue;
    for (const seg of text.split(/[•·|]/)) {
      const trimmed = seg.trim();
      if (isPublishedDateCandidate(trimmed)) return trimmed;
    }
  }
  return scanRelativeDateInNode(matched);
}

function extractSearchVideoAuthor(matched, lockupParts) {
  const direct = readTextValue(matched?.author?.name ?? matched?.author).trim();
  if (direct) return direct;

  const byline = readTextValue(matched?.short_byline || matched?.long_byline).trim();
  if (byline) return byline;

  for (const part of lockupParts) {
    if (!/\b(?:views?|watching)\b/i.test(part) && !isPublishedDateCandidate(part)) {
      return part;
    }
  }
  return "";
}

function extractSearchVideoAuthorId(matched) {
  const direct =
    matched?.author?.id ||
    matched?.channel_id ||
    matched?.author?.channel_id ||
    matched?.metadata?.image?.avatar?.endpoint?.payload?.browseId ||
    matched?.metadata?.image?.renderer_context?.command_context?.on_tap?.payload?.browseId;
  if (typeof direct === "string" && direct) return direct;

  const urls = [
    matched?.author?.url,
    matched?.metadata?.image?.avatar?.endpoint?.metadata?.url,
    matched?.metadata?.image?.renderer_context?.command_context?.on_tap?.metadata?.url,
  ];
  for (const u of urls) {
    if (typeof u !== "string") continue;
    const match = /\/channel\/(UC[a-zA-Z0-9_-]{22})/.exec(u);
    if (match) return match[1];
  }
  return "";
}

function extractSearchVideoViews(matched, lockupParts) {
  const viewCandidates = [
    readTextValue(matched?.view_count).trim(),
    readTextValue(matched?.short_view_count).trim(),
    ...(Array.isArray(matched?.additional_metadatas)
      ? matched.additional_metadatas.map((m) => readTextValue(m).trim())
      : []),
    ...lockupParts,
  ];
  for (const text of viewCandidates) {
    if (!text) continue;
    if (
      text === viewCandidates[0] ||
      text === viewCandidates[1] ||
      /\b(?:views?|watching)\b/i.test(text)
    ) {
      const parsed = parseCompactCount(text, /\b(?:views?|watching)\b/gi);
      if (parsed) return parsed.value;
    }
  }
  return 0;
}

function findVideoInSearchResult(searchResult, videoId) {
  if (!searchResult) return null;
  const pools = [];
  if (Array.isArray(searchResult.videos)) pools.push(searchResult.videos);
  if (Array.isArray(searchResult.results)) pools.push(searchResult.results);

  const seen = new Set();
  while (pools.length > 0) {
    const list = pools.shift();
    for (const item of list) {
      if (!item || typeof item !== "object" || seen.has(item)) continue;
      seen.add(item);
      if (extractItemVideoId(item) === videoId && extractSearchVideoTitle(item)) {
        return item;
      }
      if (Array.isArray(item.contents)) pools.push(item.contents);
      if (Array.isArray(item.items)) pools.push(item.items);
      if (Array.isArray(item.shelf?.items)) pools.push(item.shelf.items);
      if (Array.isArray(item.card?.contents)) pools.push(item.card.contents);
    }
  }
  return null;
}

function formatRelativePublishedDate(rawDate) {
  if (typeof rawDate !== "string") return "";
  const cleaned = rawDate
    .replace(/^(?:Premiered|Streamed(?:\s+live)?|Published)\s+(?:on\s+)?/i, "")
    .trim();
  if (!isValidDateString(cleaned)) return "";
  if (/\bago\b/i.test(cleaned)) return cleaned;

  const parsedMs = Date.parse(cleaned);
  if (!Number.isFinite(parsedMs)) return cleaned;

  const diffSec = Math.floor((Date.now() - parsedMs) / 1000);
  if (diffSec < 60) return "just now";

  const units = [
    ["year", 365 * 24 * 60 * 60],
    ["month", 30 * 24 * 60 * 60],
    ["week", 7 * 24 * 60 * 60],
    ["day", 24 * 60 * 60],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  for (const [unit, unitSec] of units) {
    const count = Math.floor(diffSec / unitSec);
    if (count >= 1) {
      return `${count} ${count === 1 ? unit : `${unit}s`} ago`;
    }
  }
  return "just now";
}

class innerTubeClientPoke {
  constructor() {
    this.currentEpoch = currentEpoch;
    this.client = null;
    this.clientType = null;
    this.clientPromise = null;
    this.previewCache = new Map();
    this.inFlight = new Map();
    this.budget = {
      tokens: 80,
      capacity: 80,
      perSec: 1.5,
      refilledAt: Date.now(),
    };
    setInterval(() => sweepExpiredMap(this.previewCache), 5 * 60 * 1000).unref();
    this.getClient().catch(() => {});
  }

  async getClient() {
    if (this.client) return this.client;
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const { Innertube, ClientType } = await import("youtubei.js");
        const instance = await Innertube.create({
          lang: "en",
          location: "US",
          retrieve_player: false,
          generate_session_locally: true,
        });
        this.clientType = ClientType || null;
        this.client = instance;
        return instance;
      })().catch((err) => {
        this.clientPromise = null;
        throw err;
      });
    }
    return this.clientPromise;
  }

  consumeBudget() {
    const now = Date.now();
    const elapsedSec = Math.max(0, now - this.budget.refilledAt) / 1000;
    this.budget.tokens = Math.min(
      this.budget.capacity,
      this.budget.tokens + elapsedSec * this.budget.perSec
    );
    this.budget.refilledAt = now;
    if (this.budget.tokens < 1) return false;
    this.budget.tokens -= 1;
    return true;
  }

  setCache(videoId, data, ttlMs) {
    if (this.previewCache.size >= YT_PREVIEW_MAX_ENTRIES) {
      sweepExpiredMap(this.previewCache);
    }
    while (this.previewCache.size >= YT_PREVIEW_MAX_ENTRIES) {
      const oldestKey = this.previewCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.previewCache.delete(oldestKey);
    }
    this.previewCache.set(videoId, { data, expiresAt: Date.now() + ttlMs });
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

  async fetchOEmbed(videoId, timeoutMs = 1200) {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`;
      const response = await fetch(oembedUrl, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  async fetchEngagement(videoId, timeoutMs = 1000) {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(String(videoId || ""))) return null;
    try {
      const response = await fetch(
        `https://ryd-proxy.kavin.rocks/votes/${encodeURIComponent(videoId)}`,
        { signal: AbortSignal.timeout(timeoutMs) }
      );
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  async fetchWatchPageMetadata(videoId) {
    try {
      const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(
        videoId
      )}&hl=en&bpctr=9999999999&has_verified=1`;
      const response = await fetch(watchUrl, {
        headers: {
          "Accept-Language": "en-US,en;q=0.9",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(2200),
      });
      if (!response.ok) return null;
      const html = await response.text();
      if (!html) return null;

      const playerResp = extractJsonObjectAfter(
        html,
        "ytInitialPlayerResponse ="
      );
      const details = playerResp?.videoDetails;
      const micro = playerResp?.microformat?.playerMicroformatRenderer;

      const title =
        String(details?.title || "").trim() ||
        extractMetaAttr(html, "name") ||
        extractMetaAttr(html, "og:title");
      if (!title) return null;

      const author =
        String(details?.author || micro?.ownerChannelName || "").trim() || "";
      const authorId =
        String(details?.channelId || micro?.externalChannelId || "").trim() ||
        extractMetaAttr(html, "channelId");
      const rawDate =
        micro?.publishDate ||
        micro?.uploadDate ||
        extractMetaAttr(html, "datePublished") ||
        extractMetaAttr(html, "uploadDate") ||
        "";
      const viewCount =
        Number(details?.viewCount) ||
        Number(extractMetaAttr(html, "interactionCount")) ||
        0;

      return {
        videoId: String(details?.videoId || videoId),
        title,
        author,
        authorId,
        rawDate: isValidDateString(rawDate) ? rawDate : "",
        viewCount: Number.isFinite(viewCount) ? viewCount : 0,
      };
    } catch {
      return null;
    }
  }

  isUsableVideoInfo(info) {
    const basic = info?.basic_info;
    const status = info?.playability_status?.status;
    return Boolean(
      basic &&
        basic.title &&
        status !== "ERROR" &&
        status !== "LOGIN_REQUIRED"
    );
  }

  extractNextData(info) {
    if (!info) return null;
    const title = readTextValue(info.primary_info?.title).trim();
    if (!title) return null;

    const ownerAuthor = info.secondary_info?.owner?.author;
    const author = readTextValue(ownerAuthor?.name ?? ownerAuthor).trim();
    const authorId = typeof ownerAuthor?.id === "string" ? ownerAuthor.id : "";
    const viewNode = info.primary_info?.view_count;
    let viewCount = Number(viewNode?.original_view_count);
    if (!Number.isFinite(viewCount) || viewCount <= 0) {
      const parsed = parseCompactCount(
        viewNode?.view_count || viewNode?.short_view_count || viewNode,
        /\b(?:views?|watching)\b/gi
      );
      viewCount = parsed ? parsed.value : 0;
    }
    const rawDate = this.extractDateFromVideoInfo(info);
    return { title, author, authorId, viewCount, rawDate };
  }

  extractDateFromVideoInfo(info) {
    if (!info) return "";
    const candidates = [
      readTextValue(info.primary_info?.published),
      readTextValue(info.primary_info?.relative_date),
      info.basic_info?.publish_date,
      info.basic_info?.upload_date,
      info.microformat?.publish_date,
      info.microformat?.upload_date,
      info.basic_info?.start_timestamp instanceof Date
        ? info.basic_info.start_timestamp.toISOString()
        : "",
    ];
    for (const cand of candidates) {
      const clean = String(cand ?? "").trim();
      if (isValidDateString(clean)) return clean;
    }
    return "";
  }

  extractEntryPointComments(info) {
    const raw = info?.comments_entry_point_header?.comment_count;
    const parsed = parseCompactCount(raw, /\bcomments?\b/i);
    return parsed ? parsed.value : 0;
  }

  async getPlayerInfoWithClient(yt, videoId, client, timeoutMs = 2400) {
    try {
      const options = client ? { client } : undefined;
      return await withTimeout(yt.getBasicInfo(videoId, options), timeoutMs);
    } catch {
      return null;
    }
  }

  async getFullVideoInfo(yt, videoId) {
    try {
      return await withTimeout(yt.getInfo(videoId), 2200);
    } catch {
      return null;
    }
  }

  async getCommentsCount(yt, videoId) {
    try {
      const commentsResult = await withTimeout(yt.getComments(videoId), 1600);
      return extractCommentCount(commentsResult);
    } catch {
      return 0;
    }
  }

  async raceFastPlayerClients(yt, videoId) {
    const ct = this.clientType;
    const clients = [
      ct?.IOS || "IOS",
      ct?.ANDROID_VR || "ANDROID_VR",
      ct?.TV || "TVHTML5",
      ct?.TV_EMBEDDED || "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
      ct?.WEB_EMBEDDED || "WEB_EMBEDDED_PLAYER",
    ];
    const settledInfos = [];
    const promises = clients.map((client) =>
      this.getPlayerInfoWithClient(yt, videoId, client, 2400).then((info) => {
        if (info) settledInfos.push(info);
        return info;
      })
    );

    const firstWinner = await Promise.any(
      promises.map((p) =>
        p.then((info) => {
          if (this.isUsableVideoInfo(info)) return info;
          throw new Error("Unusable");
        })
      )
    ).catch(() => null);

    if (firstWinner) {
      if (!this.extractDateFromVideoInfo(firstWinner)) {
        await Promise.race([Promise.allSettled(promises), sleepUnref(220)]);
      }
    } else {
      await Promise.allSettled(promises);
    }

    return settledInfos;
  }

  async searchVideoBest(yt, videoId, oembed, hintTitle = "", hintAuthor = "") {
    const title =
      (typeof oembed?.title === "string" ? oembed.title.trim() : "") ||
      String(hintTitle || "").trim();
    const author =
      (typeof oembed?.author_name === "string" ? oembed.author_name.trim() : "") ||
      String(hintAuthor || "").trim();

    const searchJobs = [];
    if (title) {
      searchJobs.push({ query: title, type: "video" });
      if (author && !title.toLowerCase().includes(author.toLowerCase())) {
        searchJobs.push({ query: `${title} ${author}`, type: "video" });
      }
    }
    const idQuery = videoId.startsWith("-") ? `"${videoId}"` : videoId;
    searchJobs.push({ query: idQuery, type: undefined });

    try {
      return await Promise.any(
        searchJobs.map(async (job) => {
          const options = job.type ? { type: job.type } : undefined;
          const res = await withTimeout(yt.search(job.query, options), 2200);
          const found = findVideoInSearchResult(res, videoId);
          if (found) return found;
          throw new Error("Not found");
        })
      );
    } catch {
      return null;
    }
  }

  buildMergedPreview({
    infoList,
    webInfo,
    watchMeta,
    searchMatch,
    videoId,
    ryd,
    commentCount,
    colors,
  }) {
    const nextMeta = this.extractNextData(webInfo);
    const lockupParts = searchMatch
      ? extractLockupMetadataParts(searchMatch)
      : [];
    const allInfos = [...infoList, webInfo].filter(Boolean);
    const usableInfos = allInfos.filter((s) => this.isUsableVideoInfo(s));

    let title = "";
    for (const s of usableInfos) {
      if (s.basic_info?.title) {
        title = String(s.basic_info.title).trim();
        break;
      }
    }
    if (!title) {
      title =
        nextMeta?.title ||
        watchMeta?.title ||
        (searchMatch ? extractSearchVideoTitle(searchMatch) : "") ||
        "";
    }
    if (!title) return null;

    let author = "";
    for (const s of usableInfos) {
      const candidate = s.basic_info?.author || s.basic_info?.channel?.name;
      if (candidate) {
        author = String(candidate).trim();
        break;
      }
    }
    if (!author) {
      author =
        nextMeta?.author ||
        watchMeta?.author ||
        (searchMatch ? extractSearchVideoAuthor(searchMatch, lockupParts) : "") ||
        "Unknown";
    }

    let authorId = "";
    for (const s of usableInfos) {
      const candidate = s.basic_info?.channel_id || s.basic_info?.channel?.id;
      if (candidate) {
        authorId = String(candidate).trim();
        break;
      }
    }
    if (!authorId) {
      authorId =
        nextMeta?.authorId ||
        watchMeta?.authorId ||
        (searchMatch ? extractSearchVideoAuthorId(searchMatch) : "") ||
        "";
    }

    let rawDate = "";
    for (const s of allInfos) {
      const candidate = this.extractDateFromVideoInfo(s);
      if (candidate) {
        rawDate = candidate;
        break;
      }
    }
    if (!rawDate && watchMeta?.rawDate) {
      rawDate = watchMeta.rawDate;
    }
    if (!rawDate && searchMatch) {
      rawDate = extractSearchVideoPublished(searchMatch);
    }

    let likes = 0;
    for (const s of usableInfos) {
      const count = s.basic_info?.like_count;
      if (typeof count === "number" && count > 0) {
        likes = count;
        break;
      }
    }
    if (likes === 0 && typeof ryd?.likes === "number" && ryd.likes > 0) {
      likes = ryd.likes;
    }

    let viewCount = 0;
    for (const s of usableInfos) {
      const count = s.basic_info?.view_count;
      if (typeof count === "number" && count > 0) {
        viewCount = count;
        break;
      }
    }
    if (viewCount === 0 && nextMeta?.viewCount > 0) {
      viewCount = nextMeta.viewCount;
    }
    if (viewCount === 0 && watchMeta?.viewCount > 0) {
      viewCount = watchMeta.viewCount;
    }
    if (viewCount === 0 && searchMatch) {
      viewCount = extractSearchVideoViews(searchMatch, lockupParts);
    }
    if (
      viewCount === 0 &&
      typeof ryd?.viewCount === "number" &&
      ryd.viewCount > 0
    ) {
      viewCount = ryd.viewCount;
    }

    let resolvedId = videoId;
    for (const s of usableInfos) {
      if (s.basic_info?.id) {
        resolvedId = String(s.basic_info.id);
        break;
      }
    }

    return {
      VideoData: {
        videoId: resolvedId,
        title,
        author,
        authorId,
      },
      video: { Channel: { id: authorId } },
      date: formatRelativePublishedDate(rawDate),
      engagement: {
        likes,
        dislikes: ryd?.dislikes ?? 0,
        viewCount,
      },
      inv: { commentCount },
      color: colors?.color || DEFAULT_COLORS.color,
      color2: colors?.color2 || DEFAULT_COLORS.color2,
    };
  }

  async getPreviewData(videoId) {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(String(videoId || ""))) return null;

    const now = Date.now();
    const cached = this.previewCache.get(videoId);
    if (cached && cached.expiresAt > now) return cached.data;
    if (this.inFlight.has(videoId)) return this.inFlight.get(videoId);
    if (!this.consumeBudget()) return null;

    const requestEpoch = this.currentEpoch;
    const task = (async () => {
      try {
        const yt = await withTimeout(this.getClient(), 2200).catch(() => null);

        const [infoList, commentCount, ryd, colors, oembed] = await Promise.all([
          yt ? this.raceFastPlayerClients(yt, videoId) : Promise.resolve([]),
          yt ? this.getCommentsCount(yt, videoId) : Promise.resolve(0),
          this.fetchEngagement(videoId, 1000),
          this.fetchColorsSafe(videoId, requestEpoch),
          this.fetchOEmbed(videoId, 1200),
        ]);

        let webInfo = null;
        let watchMeta = null;
        let searchMatch = null;

        let preview = this.buildMergedPreview({
          infoList,
          webInfo,
          watchMeta,
          searchMatch,
          videoId,
          ryd,
          commentCount,
          colors,
        });

        if (!preview || !preview.date) {
          const [fetchedWebInfo, fetchedWatchMeta, fetchedSearchMatch] =
            await Promise.all([
              yt ? this.getFullVideoInfo(yt, videoId) : Promise.resolve(null),
              this.fetchWatchPageMetadata(videoId),
              yt
                ? this.searchVideoBest(
                    yt,
                    videoId,
                    oembed,
                    preview?.VideoData?.title,
                    preview?.VideoData?.author
                  )
                : Promise.resolve(null),
            ]);

          webInfo = fetchedWebInfo;
          watchMeta = fetchedWatchMeta;
          searchMatch = fetchedSearchMatch;

          const finalComments =
            commentCount > 0
              ? commentCount
              : this.extractEntryPointComments(webInfo);

          preview = this.buildMergedPreview({
            infoList,
            webInfo,
            watchMeta,
            searchMatch,
            videoId,
            ryd,
            commentCount: finalComments,
            colors,
          });
        }

        if (!preview) {
          this.setCache(videoId, null, YT_PREVIEW_NEG_TTL_MS);
          return null;
        }

        this.setCache(videoId, preview, YT_PREVIEW_CACHE_TTL_MS);
        return preview;
      } catch {
        this.setCache(videoId, null, YT_PREVIEW_NEG_TTL_MS);
        return null;
      } finally {
        this.inFlight.delete(videoId);
      }
    })();

    this.inFlight.set(videoId, task);
    return task;
  }
}

const innerTubePoke = new innerTubeClientPoke();

function parseAccentColor(c) {
  if (typeof c === "number" && Number.isInteger(c) && c >= 0 && c <= 0xffffff) {
    return c;
  }
  if (typeof c === "string") {
    const hex = c.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{6}$/.test(hex)) return parseInt(hex, 16);
  }
  return undefined;
}

function escapeMdLabel(str) {
  return String(str || "").replace(/[\\[\]]/g, "\\$&");
}

function renderWatchEmbedHead(preview, req, previewMode = "") {
  const { VideoData, video, date, engagement, inv, color } = preview;
  const hostname = req.hostname || "poketube.fun";
  const cleanAuthor = (VideoData?.author || "Unknown").replace("- Topic", "").trim();
  const cleanDate = (date || "").replace("Premiered", "").trim();
  const likes = convertLegacy(engagement?.likes);
  const dislikes = convertLegacy(engagement?.dislikes);
  const views = convertLegacy(engagement?.viewCount);
  const comments = !isNaN(inv?.commentCount)
    ? Number(inv.commentCount).toLocaleString()
    : "0";
  const channelId = video?.Channel?.id || VideoData?.authorId;

  const desc = `Watch this video from ${cleanAuthor} On Poke! \n👍 ${likes} | 👎 ${dislikes} | 📈 ${views} Views 🗓️ ${cleanDate} 💬 ${comments}`;

  const image = `https://i.ytimg.com/vi/${VideoData.videoId}/maxresdefault.jpg`;
  const url = `https://${hostname}/watch?v=${VideoData?.videoId}`;
  const youtubeUrl = `https://www.youtube.com/watch?v=${VideoData?.videoId}`;
  const embedUrl = `https://${hostname}/embed/${VideoData?.videoId}`;
  const channelUrl = channelId ? `https://${hostname}/channel?id=${channelId}` : null;
  const title = `${VideoData?.title} | Poke`;

  const twitterTags = [
    { name: "twitter:author", content: VideoData?.author },
    { name: "twitter:url", content: url },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: desc },
    { name: "twitter:card", content: "summary_large_image" },
  ];

  const facebookTags = [
    { property: "facebook:title", content: title },
    { property: "facebook:description", content: desc },
    { property: "facebook:image", content: image },
  ];

  const ogTags = [
    { property: "og:title", content: title },
    { property: "og:url", content: url },
    { property: "og:description", content: desc },
    { property: "og:image", content: image },
  ];

  if (previewMode !== "novideo") {
    ogTags.push(
      { property: "og:video:url", content: embedUrl },
      { property: "og:video:secure_url", content: embedUrl },
      { property: "og:video:type", content: "text/html" },
      { property: "og:video:width", content: "560" },
      { property: "og:video:height", content: "315" }
    );
  }

  const safeTitle = (VideoData?.title || "Untitled Video").slice(0, 180);
  const accentColor = parseAccentColor(color);
  const headerTextBlocks = [
    { type: 10, content: `### [${escapeMdLabel(safeTitle)}](${url})` },
    { type: 10, content: `By **${escapeMdLabel(cleanAuthor)}**` },
  ];

  const containerComponents = [];
  if (channelUrl) {
    containerComponents.push({
      type: 9,
      components: headerTextBlocks,
      accessory: { type: 2, style: 5, label: "Channel", url: channelUrl },
    });
  } else {
    containerComponents.push(...headerTextBlocks);
  }

  containerComponents.push(
    { type: 12, items: [{ media: { url: image }, description: safeTitle }] },
    { type: 14, divider: true, spacing: 1 },
    {
      type: 10,
      content: [
        `📈 **${views}** views  •  👍 **${likes}**  •  👎 **${dislikes}**  •  💬 **${comments}**`,
        cleanDate ? `-# 🗓️ ${cleanDate}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    },
    {
      type: 1,
      components: [
        { type: 2, style: 5, label: "Watch on Poke", url },
        { type: 2, style: 5, label: "Watch on YouTube", url: youtubeUrl },
      ],
    }
  );

  const discordPayload = {
    component: {
      type: 17,
      ...(accentColor !== undefined ? { accent_color: accentColor } : {}),
      components: containerComponents,
    },
  };
  const discordEmbedJson = JSON.stringify(discordPayload).replace(/</g, "\\u003c");
  const isDiscordEmbedValid = Buffer.byteLength(discordEmbedJson, "utf8") <= 3000;
  const pageTitle = `${escapeAttr(VideoData?.title)} | ${
    /^[A-Z]/.test(String(VideoData?.title || "")) ? "Watch" : "watch"
  }`;

  const lines = [
    `<meta content="${escapeAttr(VideoData?.title)}" name="title">`,
    `<meta content="${escapeAttr(color)}" name="theme-color">`,
    `<meta content="{canplayhd: true, redesign_feburary_2023:true, poke-rebrand:true, universe:2, ImmersiveAmbientMode:true, november2023_poke_rebrand:true, rebrand_2024:true, faster_load:true, AudioSyncV2:false, AudioSyncV3:true }" name="flags">`,
    ...twitterTags.map(
      (tag) => `<meta name="${escapeAttr(tag.name)}" content="${escapeAttr(tag.content)}">`
    ),
    ...facebookTags.map(
      (tag) => `<meta property="${escapeAttr(tag.property)}" content="${escapeAttr(tag.content)}">`
    ),
    ...ogTags.map(
      (tag) => `<meta property="${escapeAttr(tag.property)}" content="${escapeAttr(tag.content)}">`
    ),
  ];

  if (previewMode !== "legacy" && isDiscordEmbedValid) {
    lines.push(
      `<script id="discord:component-embed" type="application/vnd.discord.component-embed+json">${discordEmbedJson}</script>`
    );
  }

  lines.push(
    `<link href="${escapeAttr(url)}" itemprop="url">`,
    `<meta name="darkreader-lock">`,
    `<link href="/css/poke-icon-logo.svg?v=46" rel="icon">`,
    `<link rel="manifest" href="/manifest.json">`,
    `<title>${pageTitle}</title>`
  );

  if (channelId) {
    lines.push(
      `<link rel="alternate" type="application/rss+xml" href="/feeds/videos.xml?channel_id=${escapeAttr(channelId)}">`
    );
  }

  return lines.join("\n    ");
}

function renderAltchaJsLicensePage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>JavaScript License Information - poke</title>
</head>
<body>
    <table id="jslicense-labels1">
        <tr>
            <td><a href="/altcha/widget.js">/altcha/widget.js</a></td>
            <td><a href="http://www.jclark.com/xml/copying.txt">Expat</a></td>
            <td><a href="/altcha/widget.src.js">/altcha/widget.src.js</a></td>
        </tr>
    </table>
</body>
</html>`;
}

function renderAltchaGatePage(returnTo, widgetIsModule, watchPreviewHead = "") {
  const safeReturnTo = escapeAttr(returnTo);
  const scriptTag = widgetIsModule
    ? '<script async defer src="/altcha/widget.js" type="module"></script>'
    : '<script async defer src="/altcha/widget.js"></script>';
  const headMetaBlock = watchPreviewHead
    ? watchPreviewHead
    : `<title>sup? - poke</title>\n    <link rel="icon" href="/css/yt-ukraine.svg?v=3" />`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${headMetaBlock}
    <link rel="jslicense" href="/altcha/jslicense" />
    <style>
        @font-face {
            font-family: "PokeTube Flex";
            src: url("/static/robotoflex.ttf");
            font-style: normal;
            font-stretch: 1% 800%;
            font-display: swap;
        }
        :root {
            color-scheme: dark;
            --bg-color: #0f0f0f;
            --text-primary: #f1f1f1;
            --text-secondary: #aaaaaa;
            --border-color: #303030;
            --accent-color: #ffabcc;
            --font-family: "PokeTube Flex", "Roboto", Arial, sans-serif;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: var(--bg-color);
            color: var(--text-primary);
            font-family: var(--font-family);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            overflow-x: hidden;
        }
        a { text-decoration: none; color: var(--accent-color); }
        a:hover { text-decoration: underline; }
        .error-container {
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            max-width: 900px;
            width: 100%;
            gap: 60px;
        }
        .error-content {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            flex: 1;
        }
        .brand-logo {
            height: 48px;
            margin-bottom: 24px;
            user-select: none;
            -webkit-user-drag: none;
        }
        .error-title {
            font-size: clamp(44px, 6vw, 72px);
            font-weight: 1000;
            line-height: 0.95;
            margin-bottom: 20px;
            color: var(--text-primary);
            font-stretch: 300%;
            font-variation-settings: "wdth" 300;
        }
        .error-message {
            font-size: 16px;
            color: var(--text-secondary);
            margin-bottom: 24px;
            line-height: 1.5;
        }
        .altcha-form { width: 100%; max-width: 360px; }
        altcha-widget {
            display: block;
            width: 100%;
            margin-bottom: 12px;
            --altcha-color-base: #181818;
            --altcha-color-base-content: #f1f1f1;
            --altcha-border-color: var(--border-color);
            --altcha-border-width: 1px;
            --altcha-border-radius: 10px;
            --altcha-color-success: var(--accent-color);
            --altcha-input-border-color: var(--border-color);
            --altcha-input-placeholder-color: var(--text-secondary);
        }
        .error-status {
            font-size: 13px;
            color: var(--text-secondary);
            margin-bottom: 12px;
            min-height: 18px;
        }
        .error-status.is-error { color: var(--accent-color); }
        .continue-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background-color: var(--accent-color);
            color: #0f0f0f;
            border: none;
            border-radius: 999px;
            padding: 10px 20px;
            font-family: inherit;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
            margin-bottom: 10px;
        }
        .continue-btn[hidden] { display: none; }
        .continue-btn:hover { opacity: 0.9; }
        .error-mascot {
            flex: 1;
            display: flex;
            justify-content: flex-end;
            align-items: center;
        }
        .error-mascot img {
            max-width: 320px;
            height: auto;
            object-fit: contain;
            user-select: none;
            -webkit-user-drag: none;
        }
        @media (max-width: 768px) {
            .error-container { flex-direction: column-reverse; text-align: center; gap: 40px; }
            .error-content { align-items: center; }
            .error-title { font-size: 48px; }
            .error-mascot { justify-content: center; }
            .error-mascot img { max-width: 240px; }
        }
        @media (max-height: 480px) {
            body { padding: 14px; }
            .error-mascot { display: none; }
            .brand-logo { height: 32px; margin-bottom: 10px; }
            .error-title { font-size: 36px; margin-bottom: 10px; }
            .error-message { font-size: 14px; margin-bottom: 14px; }
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-content">
            <img src="/css/poke-logo-pride.svg?v=5" alt="poke logo" class="brand-logo" title="poke">
            <h1 class="error-title">sup?</h1>
            <p class="error-message">
                we wanna see if ya are a actual being or not, try this captcha pleaase!
            </p>
            <form id="altcha-form" class="altcha-form" method="POST" action="/altcha/verify">
                <input type="hidden" name="returnTo" value="${safeReturnTo}" />
                <altcha-widget
                    id="altcha-widget"
                    challenge="/altcha/challenge"
                    auto="onload"
                    name="altcha"
                    display="standard"
                    type="checkbox"
                ></altcha-widget>
                <noscript>
                    <p class="error-status is-error">please turn on javascript to solve this captcha.</p>
                </noscript>
                <p id="altcha-status" class="error-status" aria-live="polite">checking if you're real...</p>
                <button id="altcha-continue" class="continue-btn" type="submit" hidden>continue to video</button>
            </form>
        </div>
        <div class="error-mascot">
            <img src="/static/poke-mascot-new.webp?v=2" alt="Poke Mascot">
        </div>
    </div>

    <script>
        // @license magnet:?xt=urn:btih:1f739d935676111cfff4b4693e3816e664797050&dn=gpl-3.0.txt GPL-3.0-or-later
        (function () {
            var widget = document.getElementById("altcha-widget");
            var form = document.getElementById("altcha-form");
            var statusEl = document.getElementById("altcha-status");
            var continueBtn = document.getElementById("altcha-continue");
            var submitting = false;
            var storageKey = "pokeAltchaPending";
            var namePrefix = "__pokeAltchaPending:";

            function setStatus(text, isError) {
                if (!statusEl) return;
                statusEl.textContent = text;
                statusEl.className = isError ? "error-status is-error" : "error-status";
            }

            function readNameStore() {
                try {
                    if (typeof window.name === "string" && window.name.indexOf(namePrefix) === 0) {
                        return JSON.parse(window.name.slice(namePrefix.length));
                    }
                } catch {}
                return null;
            }

            function writeNameStore(obj) {
                try {
                    if (typeof window.name === "string" && (!window.name || window.name.indexOf(namePrefix) === 0)) {
                        window.name = namePrefix + JSON.stringify(obj);
                    }
                } catch {}
            }

            function clearNameStore() {
                try {
                    if (typeof window.name === "string" && window.name.indexOf(namePrefix) === 0) {
                        window.name = "";
                    }
                } catch {}
            }

            function readPending() {
                try {
                    var raw = sessionStorage.getItem(storageKey);
                    if (raw) return JSON.parse(raw);
                } catch {}
                return readNameStore();
            }

            function writePending(obj) {
                try {
                    sessionStorage.setItem(storageKey, JSON.stringify(obj));
                } catch {}
                writeNameStore(obj);
            }

            function clearPending() {
                try {
                    sessionStorage.removeItem(storageKey);
                } catch {}
                clearNameStore();
            }

            var currentUrlObj = null;
            try {
                currentUrlObj = new URL(window.location.href);
            } catch {}

            var hasQueryToken = Boolean(currentUrlObj && currentUrlObj.searchParams.has("_altcha"));
            if (hasQueryToken && currentUrlObj) {
                currentUrlObj.searchParams.delete("_altcha");
                try {
                    window.history.replaceState(null, "", currentUrlObj.toString());
                } catch {}
            }

            var pending = readPending();
            if (
                !hasQueryToken &&
                pending &&
                pending.url === window.location.href &&
                pending.token &&
                Date.now() - pending.at < 15000 &&
                currentUrlObj
            ) {
                clearPending();
                if (widget) widget.setAttribute("auto", "off");
                setStatus("verified! loading video...", false);
                currentUrlObj.searchParams.set("_altcha", pending.token);
                window.location.replace(currentUrlObj.toString());
                return;
            }
            clearPending();

            if (!window.isSecureContext) {
                setStatus("this check needs https or localhost in your browser.", true);
            }

            function readPayload(detailPayload) {
                if (typeof detailPayload === "string" && detailPayload.length > 0) {
                    return detailPayload;
                }
                if (form) {
                    var hidden = form.querySelector('input[name="altcha"]');
                    if (hidden && typeof hidden.value === "string" && hidden.value.length > 0) {
                        return hidden.value;
                    }
                }
                return "";
            }

            async function submitPayload(payload) {
                if (submitting || !payload) return;
                submitting = true;
                setStatus("verified! loading video...", false);
                try {
                    var resp = await fetch("/altcha/verify", {
                        method: "POST",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json",
                            "X-Altcha-Fetch": "1"
                        },
                        body: JSON.stringify({
                            payload: payload,
                            returnTo: window.location.pathname + window.location.search
                        })
                    });
                    var data = null;
                    try {
                        data = await resp.json();
                    } catch {}
                    if (resp.ok && data && data.ok) {
                        writePending({
                            url: window.location.href,
                            at: Date.now(),
                            token: data.token || ""
                        });
                        var reloadBackup = setTimeout(function () {
                            window.location.reload();
                        }, 2000);
                        window.addEventListener("pagehide", function () {
                            clearTimeout(reloadBackup);
                        }, { once: true });
                        window.location.replace(window.location.href);
                        return;
                    }
                    throw new Error((data && data.error) || "verification failed");
                } catch {
                    submitting = false;
                    setStatus("verification did not go through, please try again!", true);
                    if (continueBtn) continueBtn.hidden = false;
                    if (widget && typeof widget.reset === "function") widget.reset();
                }
            }

            if (widget) {
                widget.addEventListener("statechange", function (ev) {
                    var state = ev && ev.detail ? ev.detail.state : "";
                    if (state === "verifying") {
                        setStatus("checking if you're real...", false);
                    } else if (state === "error") {
                        setStatus("check hit a snag, click the widget to retry!", true);
                    } else if (state === "expired") {
                        clearPending();
                        setStatus("check expired, click the widget to try again!", true);
                    } else if (state === "verified") {
                        submitPayload(readPayload(ev && ev.detail ? ev.detail.payload : ""));
                    }
                });

                widget.addEventListener("verified", function (ev) {
                    submitPayload(readPayload(ev && ev.detail ? ev.detail.payload : ""));
                });
            }

            if (form) {
                form.addEventListener("submit", function (ev) {
                    var payload = readPayload("");
                    if (!payload) {
                        ev.preventDefault();
                        if (widget && typeof widget.verify === "function") widget.verify();
                        return;
                    }
                    clearPending();
                });
            }
        })();
        // @license-end
    </script>
    ${scriptTag}
</body>
</html>`;
}

function registerAltchaRoutes(app, config, watchLimiter) {
  const challengeRateLimit = createEndpointRateCheck(
    60,
    60000,
    (req) => watchLimiter.getClientKey(req)
  );
  const verifyRateLimit = createEndpointRateCheck(
    30,
    60000,
    (req) => watchLimiter.getClientKey(req)
  );

  app.get("/altcha/jslicense", function (req, res) {
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).type("html").send(renderAltchaJsLicensePage());
  });

  app.get("/altcha/widget.js", function (req, res) {
    const assets = getAltchaWidgetAssets();
    return sendCachedJsAsset(req, res, assets.widget, "ALTCHA widget");
  });

  app.get("/altcha/widget.src.js", function (req, res) {
    const assets = getAltchaWidgetAssets();
    return sendCachedJsAsset(req, res, assets.source, "ALTCHA widget source");
  });

  app.get("/altcha/challenge", challengeRateLimit, async function (req, res) {
    if (!isAltchaEnabled(config) && !watchLimiter.canUseAltcha(req)) {
      return res.status(404).send("Not found");
    }
    try {
      const { createChallenge, pbkdf2 } = getAltchaLib();
      const keys = getAltchaKeys(config);
      const configuredCost = Number(
        config?.altchaCost ?? defaultConfig?.altchaCost
      );
      const cost =
        Number.isInteger(configuredCost) &&
        configuredCost >= 100 &&
        configuredCost <= 50000
          ? configuredCost
          : 1500;

      const challenge = await createChallenge({
        algorithm: "PBKDF2/SHA-256",
        cost,
        counter: crypto.randomInt(1500, 3500),
        deriveKey: pbkdf2.deriveKey,
        expiresAt: new Date(Date.now() + ALTCHA_CHALLENGE_TTL_MS),
        hmacSignatureSecret: keys.signatureSecret,
        hmacKeySignatureSecret: keys.keySignatureSecret,
      });

      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      return res.status(200).json(challenge);
    } catch (err) {
      console.error("ALTCHA challenge error:", err);
      return res.status(500).json({ error: "Failed to create challenge" });
    }
  });

  app.post(
    "/altcha/verify",
    verifyRateLimit,
    parseAltchaBody,
    async function (req, res) {
      if (!isAltchaEnabled(config) && !watchLimiter.canUseAltcha(req)) {
        return res.status(404).send("Not found");
      }

      const isFetchRequest =
        req.headers["x-altcha-fetch"] === "1" ||
        String(req.headers["content-type"] || "")
          .toLowerCase()
          .includes("application/json");
      const returnTo = sanitizeReturnTo(req.body?.returnTo || req.query?.returnTo);
      const targetPath = returnTo.split("?")[0];

      function failVerify(statusCode, errorMsg) {
        if (isFetchRequest) {
          return res.status(statusCode).json({ ok: false, error: errorMsg });
        }
        return res.redirect(303, returnTo);
      }

      const rawToken =
        typeof req.body?.payload === "string"
          ? req.body.payload.trim()
          : typeof req.body?.altcha === "string"
            ? req.body.altcha.trim()
            : "";

      if (!rawToken || rawToken.length > 16384) {
        return failVerify(400, "Missing or invalid ALTCHA payload");
      }

      let parsed = null;
      try {
        parsed = JSON.parse(Buffer.from(rawToken, "base64").toString("utf8"));
      } catch {
        return failVerify(400, "Malformed ALTCHA payload");
      }

      if (
        !parsed ||
        typeof parsed !== "object" ||
        !parsed.challenge ||
        typeof parsed.challenge !== "object" ||
        typeof parsed.challenge.signature !== "string" ||
        !parsed.challenge.signature ||
        !parsed.challenge.parameters ||
        typeof parsed.challenge.parameters !== "object" ||
        parsed.challenge.parameters.algorithm !== "PBKDF2/SHA-256" ||
        !parsed.solution ||
        typeof parsed.solution !== "object" ||
        !Number.isInteger(parsed.solution.counter) ||
        typeof parsed.solution.derivedKey !== "string"
      ) {
        return failVerify(400, "Invalid ALTCHA payload structure");
      }

      const challengeSig = parsed.challenge.signature;
      if (usedAltchaChallenges.has(challengeSig)) {
        return failVerify(400, "Challenge already used");
      }

      try {
        const { verifySolution, pbkdf2 } = getAltchaLib();
        const keys = getAltchaKeys(config);
        const result = await verifySolution({
          challenge: parsed.challenge,
          solution: parsed.solution,
          deriveKey: pbkdf2.deriveKey,
          hmacSignatureSecret: keys.signatureSecret,
          hmacKeySignatureSecret: keys.keySignatureSecret,
        });

        if (!result || result.verified !== true) {
          return failVerify(403, "Verification failed");
        }
        if (usedAltchaChallenges.has(challengeSig)) {
          return failVerify(400, "Challenge already used");
        }

        const expiresAtSec = Number(parsed.challenge.parameters.expiresAt);
        const expiresAtMs =
          Number.isFinite(expiresAtSec) && expiresAtSec > 0
            ? expiresAtSec * 1000
            : Date.now() + ALTCHA_CHALLENGE_TTL_MS;
        markChallengeUsed(challengeSig, expiresAtMs);

        const issuedAtMs = watchLimiter.markCaptchaSolved(req);
        setAltchaPassCookie(
          req,
          res,
          keys,
          getAltchaPassTtlSeconds(config),
          issuedAtMs
        );
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

        const fallbackToken =
          targetPath.startsWith("/watch") || targetPath.startsWith("/embed/")
            ? signAltchaFallbackToken(keys, targetPath, issuedAtMs)
            : "";

        if (isFetchRequest) {
          return res.status(200).json({ ok: true, token: fallbackToken });
        }
        return res.redirect(303, returnTo);
      } catch (err) {
        console.error("ALTCHA verification error:", err);
        return failVerify(500, "Verification error");
      }
    }
  );

  return async function altchaGate(req, res, next) {
    const isWatchRoute = req.path === "/watch" || req.path === "/watch/";
    if (isWatchRoute && !req.query.v) return next();

    const keys = getAltchaKeys(config);
    const passTtlSeconds = getAltchaPassTtlSeconds(config);
    const invalidBeforeMs = watchLimiter.getCaptchaInvalidBefore(req);
    const altchaEnabled = isAltchaEnabled(config);
    const captchaRequired = watchLimiter.isCaptchaRequired(req);

    if (
      !captchaRequired &&
      verifyAltchaPass(req, keys, passTtlSeconds, invalidBeforeMs)
    ) {
      return next();
    }

    if (
      !captchaRequired &&
      verifyAltchaFallbackToken(req, keys, invalidBeforeMs)
    ) {
      setAltchaPassCookie(
        req,
        res,
        keys,
        passTtlSeconds,
        Math.max(Date.now(), invalidBeforeMs)
      );
      return next();
    }

    if (hasAltchaPassCookie(req)) {
      clearAltchaPassCookie(req, res);
    }

    if (!altchaEnabled && !captchaRequired) {
      return next();
    }

    if (req.requestGuard && req.requestGuard.dropIfStale()) return;

    const rawMode =
      typeof req.query.p === "string" ? req.query.p.trim().toLowerCase() : "";
    const previewMode =
      rawMode === "legacy" || rawMode === "novideo" || rawMode === "n"
        ? rawMode
        : "";

    let watchPreviewHead = "";
    const videoId = typeof req.query.v === "string" ? req.query.v.trim() : "";
    if (
      isWatchRoute &&
      previewMode !== "n" &&
      !req.query.e &&
      /^[a-zA-Z0-9_-]{11}$/.test(videoId)
    ) {
      const preview = await innerTubePoke.getPreviewData(videoId);
      if (req.requestGuard && req.requestGuard.dropIfStale()) return;
      if (preview) {
        watchPreviewHead = renderWatchEmbedHead(preview, req, previewMode);
      }
    }

    const returnTo = sanitizeReturnTo(req.originalUrl);
    const assets = getAltchaWidgetAssets();
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return res
      .status(200)
      .type("html")
      .send(renderAltchaGatePage(returnTo, assets.isModule, watchPreviewHead));
  };
}

const WATCH_LIMIT = {
  maxEntries: 50000,
  burst: { capacity: 30, perSec: 0.75 },
  sustained: { capacity: 200, perSec: 0.35 },
  maxInFlight: 18,
  captchaInFlight: 6,
  captchaBurstLimit: 10,
  captchaBurstWindowMs: 15000,
  captchaTotalLimit: 50,
  captchaTotalWindowMs: ALTCHA_PASS_TTL_SECONDS * 1000,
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
  innerTubePoke.currentEpoch = currentEpoch;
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
      guard.proxyStartedAt < systemStartedAt - PROXY_CLOCK_SKEW_MS
    ) {
      return true;
    }
    if (
      guard.proxyStartedAt !== null &&
      guard.proxyStartedAt < currentEpoch - PROXY_CLOCK_SKEW_MS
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
    if (now - guard.startedAt > WATCH_MAX_REQUEST_AGE_MS) {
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
  constructor(cfg = WATCH_LIMIT) {
    this.cfg = cfg;
    this.clients = new Map();
    this.middleware = this.handle.bind(this);
    setInterval(() => this.sweep(), cfg.sweepMs).unref();
  }

  isBlocked(req, now = Date.now()) {
    const state = this.clients.get(this.getClientKey(req));
    return Boolean(state && state.blockedUntil > now);
  }

  isCaptchaRequired(req) {
    const state = this.clients.get(this.getClientKey(req));
    return Boolean(state && state.captchaRequired);
  }

  getCaptchaInvalidBefore(req) {
    const state = this.clients.get(this.getClientKey(req));
    return state ? state.captchaInvalidBeforeMs : 0;
  }

  canUseAltcha(req, now = Date.now()) {
    const state = this.clients.get(this.getClientKey(req));
    if (!state) return false;
    if (state.captchaRequired) return true;
    return (
      state.lastCaptchaSolvedAt > 0 &&
      now - state.lastCaptchaSolvedAt < ALTCHA_CHALLENGE_TTL_MS
    );
  }

  markCaptchaSolved(req, now = Date.now()) {
    const state = this.getState(this.getClientKey(req), now);
    const wasRequired = state.captchaRequired;
    state.captchaRequired = false;
    state.totalRequests = 0;
    state.totalWindowStart = now;
    state.recentRequests.length = 0;
    state.lastCaptchaSolvedAt = now;
    if (wasRequired && state.blockedUntil <= now) {
      state.burst = Math.min(this.cfg.burst.capacity, Math.max(state.burst, 5));
      state.sustained = Math.min(
        this.cfg.sustained.capacity,
        Math.max(state.sustained, 5)
      );
    }
    return Math.max(now, state.captchaInvalidBeforeMs);
  }

  triggerCaptcha(state, now) {
    if (!state.captchaRequired) {
      state.captchaRequired = true;
      state.captchaInvalidBeforeMs = Math.max(
        state.captchaInvalidBeforeMs,
        now + 1
      );
    }
  }

  recordRequestVolume(state, now) {
    const burstCutoff = now - this.cfg.captchaBurstWindowMs;
    let keepFrom = 0;
    while (
      keepFrom < state.recentRequests.length &&
      state.recentRequests[keepFrom] <= burstCutoff
    ) {
      keepFrom += 1;
    }
    if (keepFrom > 0) {
      state.recentRequests.splice(0, keepFrom);
    }
    state.recentRequests.push(now);

    if (now - state.totalWindowStart >= this.cfg.captchaTotalWindowMs) {
      state.totalWindowStart = now;
      state.totalRequests = 0;
    }
    state.totalRequests += 1;

    if (
      state.inFlight + 1 >= this.cfg.captchaInFlight ||
      state.recentRequests.length >= this.cfg.captchaBurstLimit ||
      state.totalRequests >= this.cfg.captchaTotalLimit
    ) {
      this.triggerCaptcha(state, now);
    }
  }

  handle(req, res, next) {
    const now = Date.now();
    const state = this.getState(this.getClientKey(req), now);

    if (state.blockedUntil > now) {
      if (++state.blockedHits % 10 === 0) this.applyCooldown(state, now);
      return this.deny(res, state.blockedUntil - now);
    }

    if (state.inFlight >= this.cfg.maxInFlight) {
      this.triggerCaptcha(state, now);
      return this.deny(res, 2000);
    }

    const rawVideoId =
      typeof req.query.v === "string" ? req.query.v : req.params?.v;
    const videoId = typeof rawVideoId === "string" ? rawVideoId.trim() : "";
    const cost = this.getCost(req, state, videoId, now);

    if (state.burst < cost || state.sustained < cost) {
      state.blockedHits = 1;
      this.triggerCaptcha(state, now);
      return this.deny(res, this.applyCooldown(state, now));
    }

    state.burst -= cost;
    state.sustained -= cost;
    this.recordRequestVolume(state, now);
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
        recentRequests: [],
        totalRequests: 0,
        totalWindowStart: now,
        captchaRequired: false,
        captchaInvalidBeforeMs: 0,
        lastCaptchaSolvedAt: 0,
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
      if (state.inFlight !== 0 || state.blockedUntil > now) continue;
      const keepForCaptcha =
        state.captchaRequired ||
        (state.captchaInvalidBeforeMs > 0 &&
          now - state.captchaInvalidBeforeMs < this.cfg.captchaTotalWindowMs) ||
        (state.totalRequests > 0 &&
          now - state.totalWindowStart < this.cfg.captchaTotalWindowMs);
      const ttl = keepForCaptcha
        ? this.cfg.captchaTotalWindowMs
        : this.cfg.idleTtlMs;
      if (now - state.lastSeen > ttl) {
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
      if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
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

function createCheckToken(videoId, cfg = defaultConfig) {
  if (!cfg?.enableCheck || !videoId) return "";
  const rawSecret = cfg.checkKey || cfg.check_key || cfg.secret_key || "";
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
      `[CheckToken] Invalid key length (${key.length} bytes). Must be 16, 24, or 32 bytes to match Companion's secret_key.`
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
  // regular expression to match URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g;

  return text.replace(urlRegex, (url) => {
    // wrap the URL in an <a> tag with the URL as the href attribute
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
  // Create a regular expression to match <a> tags with href containing "/channel/"
  const regex = /<a\s+href="\/channel\/([^"]+)"/g;
  // Replace matching <a> tags with the modified href attribute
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
  // Variables for red, green, blue values
  let r, g, b, hsp;

  // Check the format of the color, HEX or RGB?
  if (color.match(/^rgb/)) {
    // If RGB --> store the red, green, blue values in separate variables
    color = color.match(
      /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/
    );

    r = color[1];
    g = color[2];
    b = color[3];
  } else {
    // If hex --> Convert it to RGB: http://gist.github.com/983661
    color = +("0x" + color.slice(1).replace(color.length < 5 && /./g, "$&$&"));

    r = color >> 16;
    g = (color >> 8) & 255;
    b = color & 255;
  }

  // HSP (Highly Sensitive Poo) equation from http://alienryderflex.com/hsp.html
  hsp = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));

  // Using the HSP value, determine whether the color is light or dark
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
const PATREON_REGEX = /https:\/\/(?:www\.)?patreon\.com\/(?<name>[\w\d_-]+)/;

/* connections */
const TWITTER_REGEX = /https:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/(?<name>[\w\d_-]+)/;
const CORD_REGEX = /https:\/\/(?:www\.)?discord\.gg\/(?<name>[\w\d_-]+)/;
const TWITCH_REGEX = /https:\/\/(?:www\.)?twitch\.tv\/(?<name>[\w\d_-]+)/;
const REDDIT_REGEX = /https:\/\/(?:www\.)?reddit\.com\/r\/(?<name>[\w\d_-]+)/;
const TIKTOK_REGEX = /https:\/\/(?:www\.)?tiktok\.com\/@(?<name>[\w\d_.-]+)/;
const BLUESKY_REGEX = /https:\/\/(?:www\.)?bsky\.app\/profile\/(?<name>[\w\d\.-]+)/;

/* developer */
const GITHUB_REGEX = /https:\/\/(?:www\.)?github\.com\/(?<name>[\w\d_-]+)/;

/* games */
const STEAM_REGEX = /https:\/\/(?:www\.)?steamcommunity\.com\/(?:(?:id)|(?:profiles))\/(?<name>[\w\d_-]+)/;

/* meta software */
const INSTAGRAM_REGEX = /https:\/\/(?:www\.)?instagram\.com\/(?<name>[\w\d_.-]+)/;
const THREADS_BY_INSTAGRAM_REGEX = /https:\/\/(?:www\.)?threads\.net\/@(?<name>[\w\d_.-]+)/;
const FACEBOOK_REGEX = /https:\/\/(?:www\.)?facebook\.com\/(?<name>[\w\d_-]+)/;

/* creator / media */
const FLOATPLANE_REGEX = /https:\/\/(?:www\.)?floatplane\.com\/channel\/(?<name>[\w\d_-]+)/;

/* music */
const LNKTO_REGEX = /(?:https?:\/\/)?(?:(?<subdomain>[\w-]+)\.)?(?<domain>lnk\.to|ffm\.to)\/(?<path>\S*)/i;
const SOUNDCLOUD_REGEX = /https:\/\/(?:www\.)?soundcloud\.com\/(?<name>[\w\d_-]+)/;

module.exports = function (app, config, renderTemplate) {
  const watchLimiter = new WatchRateLimiter();
  const watchRateLimit = watchLimiter.middleware;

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

  const altchaGate = registerAltchaRoutes(app, config, watchLimiter);

  app.get("/old", function (req, res) {
    const v = req.query.v;

    renderTemplate(res, req, "poketube-old.ejs", {
      v,
    });
  });

  const invvidCache = new Map();
  const CACHE_TTL = 60 * 60 * 1000;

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

  app.get("/embed/:v", watchRateLimit, altchaGate, async function (req, res) {
    const v = req.params.v;
    const hostname = req.hostname;
    const showHow = req.query.showHow;
    const type = req.query.type;

    let engagement = null;
    let invvid = null;
    let VideoError = null;
    const vidurl = config.videourl;
    const media_proxy = config.media_proxy;

    if (!/^[a-zA-Z0-9_-]{11}$/.test(v)) {
      VideoError = {
        status: 400,
        message: "Invalid video ID",
      };

      return renderTemplate(res.status(400), req, "embed.ejs", {
        v,
        hostname,
        engagement,
        invvid,
        type,
        showHow,
        VideoError,
        media_proxy,
        vidurl,
        companionCheckToken: "",
      });
    }

    const blockedReason = getBlockedReason(v);
    if (blockedReason) {
      VideoError = {
        status: 403,
        message: blockedReason,
      };

      return renderTemplate(res.status(403), req, "embed.ejs", {
        v,
        hostname,
        engagement,
        invvid,
        type,
        showHow,
        VideoError,
        media_proxy,
        vidurl,
        companionCheckToken: "",
      });
    }

    try {
      const engagementResponse = await fetch(
        `https://ryd-proxy.kavin.rocks/votes/${v}`
      );

      if (engagementResponse.status === 404) {
        VideoError = {
          status: 404,
          message: "Video not found",
        };

        return renderTemplate(res.status(404), req, "embed.ejs", {
          v,
          hostname,
          engagement,
          invvid,
          showHow,
          VideoError,
          media_proxy,
          type,
          vidurl,
          companionCheckToken: "",
        });
      }

      if (engagementResponse.ok) {
        engagement = await engagementResponse.json();
      }
    } catch {
      engagement = null;
    }

    const now = Date.now();
    const cachedData = invvidCache.get(v);

    if (cachedData && now - cachedData.timestamp < CACHE_TTL) {
      invvid = cachedData.data;
    } else {
      try {
        const urlParams = `h=${toBase64(now)}&g=${serverGeneration}&hl=en-US`;
        const videoUrl = `${config.invapi}/videos/${v}?${urlParams}`;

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

    const companionCheckToken = createCheckToken(invvid?.videoId || v, config);

    renderTemplate(res, req, "embed.ejs", {
      v,
      hostname,
      engagement,
      invvid,
      showHow,
      VideoError,
      media_proxy,
      vidurl,
      type,
      companionCheckToken,
    });
  });

  app.get(
    "/watch",
    rejectOldRequests,
    watchRateLimit,
    altchaGate,
    async (req, res) => {
      const guard = req.requestGuard;

      const { dm, region, hl, v, e, r, f, m, quality: q, a, universe, dyx } = req.query;

      if (!v) {
        return res.redirect("/");
      }

      const defaultMediaProxy = req.useragent?.source?.includes("Pardus")
        ? "https://nyc1.pokejan.ggtyler.dev/"
        : config.media_proxy;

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
          innerTubePoke.fetchOEmbed(v, 5000),
          innerTubePoke.fetchEngagement(v, 5000),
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

      const u = await media_proxy(v);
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
                innerTubePoke.fetchOEmbed(v, 5000),
                data?.engagement
                  ? Promise.resolve(data.engagement)
                  : innerTubePoke.fetchEngagement(v, 5000),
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

            const channel_uploads = data?.channel_uploads;
            const json = data?.json;
            const engagement = data?.engagement;
            const inv_comments = data?.comments || "Disabled";
            const inv_vid = data?.vid;
            const desc = data?.desc || "";

            let d = false;
            if (desc !== "[object Object]") {
              d = desc.toString().replace(/\n/g, " <br> ");
            }

            const descriptionString = String(inv_vid?.description).replace(/\bx.com\b/, "twitter.com");

            function extractInfo(regex) {
              return descriptionString !== "[object Object]"
                ? (regex.exec(descriptionString) ?? {}).groups
                : undefined;
            }

            const support = extractInfo(PATREON_REGEX);
            const STUPID_ELON_MUSK_WEBSITE_HE_IS_TRYING_TO_CALL_IT_X_FOR_SOME_REASON_WHICH_IS_A_STUPID_NAME_WE_WILL_FOREVER_CALL_IT_TWITTER_AND_HE_CAN_DO_NOTHING_ABOUT_IT_LOL_FUCK_YOU_ELON_TRANS_RIGHTS_BTW = extractInfo(TWITTER_REGEX);
            const linkto = extractInfo(LNKTO_REGEX);
            const discord = extractInfo(CORD_REGEX);
            const twitch = extractInfo(TWITCH_REGEX);
            const reddit = extractInfo(REDDIT_REGEX);
            const tiktok = extractInfo(TIKTOK_REGEX);
            const github = extractInfo(GITHUB_REGEX);
            const steam = extractInfo(STEAM_REGEX);
            const soundcloud = extractInfo(SOUNDCLOUD_REGEX);
            const floatplane = extractInfo(FLOATPLANE_REGEX);
            const bluesky = extractInfo(BLUESKY_REGEX);

            /* meta software */
            const instagram = extractInfo(INSTAGRAM_REGEX);
            const threads_by_instagram = extractInfo(THREADS_BY_INSTAGRAM_REGEX);
            const facebook = extractInfo(FACEBOOK_REGEX);

            const videoObject = inv_vid?.adaptiveFormats;
            function findItag(adaptiveFormats) {
              return;
            }

            const itag_hd = findItag(videoObject);
            const proxyurl = config.p_url;
            let vidurl = config.videourl;
            let isvidious = true;
            let mediaproxy = config.media_proxy;
            let isSchoolProxy;

            if (req.useragent.source.includes("Pardus")) {
              vidurl = "https://iv.ggtyler.dev";
              mediaproxy = "https://nyc1.pokejan.ggtyler.dev/";
              isvidious = true;
              isSchoolProxy = "";
            }

            // unused
            const badges = "";
            const comments = "";
            const nnn = "";

            const dnt_val = isDntEnabled(req);

            if (
              inv_vid?.error ===
                "The uploader has not made this video available in your country" ||
              inv_vid?.error === "This video is not available"
            ) {
              return res.send(
                "error: " + inv_vid.error + " please refresh the page please qt"
              );
            }

            const uaos = req.useragent.os;
            const browser = req.useragent.browser;
            const IsOldWindows =
              (uaos === "Windows 7" || uaos === "Windows 8") &&
              browser === "Firefox";

            let shortsui;
            if (req.query.from === "short") shortsui = true;

            const companionCheckToken = createCheckToken(inv_vid?.videoId || v, config);

            if (guard.dropIfStale()) return;

            try {
              res.header("X-Robots-Tag", "noindex, nofollow");
              renderTemplate(res, req, "watch.ejs", {
                color: data?.color,
                color2: data?.color2,
                linkify,
                engagement,
                linkto,
                IsOldWindows,
                channelurlfixer,
                itag_hd,
                facebook,
                support,
                dyx,
                shortsui,
                queryid: v,
                u: vidurl,
                isvidious,
                video: json,
                date: inv_vid?.publishedText,
                e,
                a,
                twitter: STUPID_ELON_MUSK_WEBSITE_HE_IS_TRYING_TO_CALL_IT_X_FOR_SOME_REASON_WHICH_IS_A_STUPID_NAME_WE_WILL_FOREVER_CALL_IT_TWITTER_AND_HE_CAN_DO_NOTHING_ABOUT_IT_LOL_FUCK_YOU_ELON_TRANS_RIGHTS_BTW,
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
                dnt_val,
                reddit,
                channel_uploads,
                secure,
                process,
                VideoData: inv_vid,
                isSchoolProxy,
                sha384,
                lightOrDark,
                isMobile: req.useragent.isMobile,
                tj: data?.channel,
                r,
                threads: threads_by_instagram,
                hostname: req.hostname,
                qua: q,
                inv: inv_comments,
                convert,
                convertLegacy,
                universe,
                wiki: data?.wiki,
                escapeHtml,
                f,
                t: config.t_url,
                optout: m,
                badges,
                desc,
                comments,
                n: nnn,
                inv_vid,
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
    }
  );

  app.get("/lite", async (req, res) => {
    const { v } = req.query;

    renderTemplate(res, req, "lite.ejs", {
      videoid: v,
    });
  });
};
