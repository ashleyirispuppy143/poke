const crypto = require("node:crypto");
const {
  fetcher,
  core,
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
  getRandomInt,
  getRandomArbitrary,
} = require("../ptutils/libpt-coreutils.js");

const sha384 = modules.hash;

const serverGeneration = Date.now().toString(36);
let currentEpoch = Date.now();

const channelHandleCache = new Map();
const activeHandleLookups = new Map();
const handleCacheTtl = 3600000;
const handleLookupTimeout = 6000;

setInterval(() => {
  const now = Date.now();
  for (const [handleKey, entry] of channelHandleCache.entries()) {
    if (now - entry.timestamp >= handleCacheTtl) {
      channelHandleCache.delete(handleKey);
    }
  }
}, 10 * 60 * 1000).unref();

function isValidChannelId(channelId) {
  return typeof channelId === "string" && /^UC[a-zA-Z0-9_-]{20,}$/.test(channelId);
}

function extractChannelIdFromResolveUrl(data) {
  if (!data || typeof data !== "object" || data.error) return null;

  if (data.pageType && data.pageType !== "WEB_PAGE_TYPE_CHANNEL") {
    return null;
  }

  const directCandidates = [
    data?.ucid,
    data?.channelId,
    data?.browseId,
    data?.payload?.browseId,
    data?.payload?.browseEndpoint?.browseId,
    data?.endpoint?.browseEndpoint?.browseId,
    data?.browseEndpoint?.browseId,
  ];

  for (const candidate of directCandidates) {
    if (isValidChannelId(candidate)) {
      return candidate;
    }
  }

  return null;
}

async function fetchResolveUrl(targetUrl, cfg, timeoutMs) {
  const invapiBase = cfg?.invapi ? String(cfg.invapi).replace(/\/+$/, "") : "";
  if (!invapiBase) return null;

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${invapiBase}/resolveurl?url=${encodeURIComponent(targetUrl)}&g=${serverGeneration}`;
    const response = await fetch(url, {
      headers: cfg?.useragent ? { "User-Agent": cfg.useragent } : {},
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const text = await response.text();
    const data = getJson(text);
    return extractChannelIdFromResolveUrl(data);
  } catch {
    return null;
  } finally {
    clearTimeout(timerId);
  }
}

async function resolveChannelHandle(rawHandle, cfg) {
  if (typeof rawHandle !== "string") return null;

  const trimmedHandle = rawHandle.trim();
  const hasAt = trimmedHandle.startsWith("@");
  const handleBody = hasAt ? trimmedHandle.slice(1) : trimmedHandle;
  if (!handleBody || /[\s/?#\\@]/.test(handleBody) || handleBody.length > 100) {
    return null;
  }

  const cacheKey = `${hasAt ? "@" : ""}${handleBody.toLowerCase()}`;
  const cachedEntry = channelHandleCache.get(cacheKey);
  if (cachedEntry && Date.now() - cachedEntry.timestamp < handleCacheTtl) {
    return cachedEntry.channelId;
  }
  if (cachedEntry) {
    channelHandleCache.delete(cacheKey);
  }

  if (activeHandleLookups.has(cacheKey)) {
    return activeHandleLookups.get(cacheKey);
  }

  const lookupPromise = (async () => {
    const startTime = Date.now();
    const encodedBody = encodeURIComponent(handleBody);
    const atUrl = `https://www.youtube.com/@${encodedBody}`;
    const plainUrl = `https://www.youtube.com/${encodedBody}`;
    const urlsToTry = hasAt ? [atUrl, plainUrl] : [plainUrl, atUrl];

    for (const targetUrl of urlsToTry) {
      const elapsed = Date.now() - startTime;
      const remainingMs = handleLookupTimeout - elapsed;
      if (remainingMs <= 0) break;

      const attemptTimeout = Math.min(3500, remainingMs);
      const channelId = await fetchResolveUrl(targetUrl, cfg, attemptTimeout);
      if (isValidChannelId(channelId)) {
        channelHandleCache.set(cacheKey, {
          channelId,
          timestamp: Date.now(),
        });
        return channelId;
      }
    }

    return null;
  })();

  activeHandleLookups.set(cacheKey, lookupPromise);

  try {
    return await lookupPromise;
  } finally {
    if (activeHandleLookups.get(cacheKey) === lookupPromise) {
      activeHandleLookups.delete(cacheKey);
    }
  }
}

/**
 * Parses a string to JSON, returns null if parsing fails.
 * @param {string} str - The input string to be parsed as JSON.
 * @returns {Object|null} - The parsed JSON object or null if parsing fails.
 */
function getJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

/**
 * Generates an AES-ECB check token matching Invidious Companion's secret key.
 * @param {string} videoId
 * @param {Object} cfg
 * @returns {string}
 */
function createCheckToken(videoId, cfg) {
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
      `[CheckToken] Invalid key length (${key.length} bytes). Must be 16, 24, or 32 bytes to match Companion.`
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

/**
 * Object representing base64-encoded values for channel tabs.
 * @typedef {Object} ChannelTabs
 * @property {string} community - Base64-encoded value for the community tab.
 * @property {string} shorts - Base64-encoded value for the shorts tab.
 * @property {string} videos - Base64-encoded value for the videos tab.
 * @property {string} streams - Base64-encoded value for the streams tab.
 */

const ChannelTabs = {
  community: "Y29tbXVuaXR5",
  shorts: "c2hvcnRz",
  videos: "dmlkZW9z",
  streams: "c3RyZWFtcw==",
  channels: "Y2hhbm5lbHM=",
  store: "c3RvcmU=",
  released: "cmVsZWFzZXM=",
  playlist: "cGxheWxpc3Rz",
};

module.exports = function (app, config, renderTemplate) {
  const toBase64 = (str) => Buffer.from(String(str)).toString("base64");

  function formatBytes(bytes) {
    const num = Number(bytes);
    if (!num || Number.isNaN(num)) return null;
    const units = ["B", "KB", "MB", "GB"];
    let i = 0;
    let val = num;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i++;
    }
    return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  function normalizeFormat(fmt) {
    const mime = fmt.type || "";
    const isAudio = mime.startsWith("audio/");
    const isVideo = mime.startsWith("video/");

    let rawContainer = fmt.container;
    if (!rawContainer) {
      const match = mime.match(/\/([a-z0-9]+)/i);
      rawContainer = match ? match[1].toLowerCase() : "mp4";
    }
    rawContainer = String(rawContainer).toLowerCase();

    let container = rawContainer;
    if (isAudio && container === "mp4") container = "m4a";

    let encoding = fmt.encoding;
    if (!encoding) {
      const codecMatch = mime.match(/codecs="([^"]+)"/i);
      encoding = codecMatch ? codecMatch[1].split(".")[0] : "";
    }
    if (encoding.startsWith("av01")) encoding = "av1";

    const bitrateNum = Number(fmt.bitrate) || 0;
    const bitrateKbps = bitrateNum ? `${Math.round(bitrateNum / 1000)} kbps` : null;
    const height = parseInt(fmt.resolution || fmt.qualityLabel || "0", 10) || 0;
    const itagNum = Number(fmt.itag);

    return {
      ...fmt,
      isAudio,
      isVideo,
      ext: container.toLowerCase(),
      downloadExt: rawContainer,
      itagNum: Number.isFinite(itagNum) ? itagNum : fmt.itag,
      downloadWidget: JSON.stringify({
        itag: Number.isFinite(itagNum) ? itagNum : fmt.itag,
        ext: rawContainer,
      }),
      containerLabel: container.toUpperCase(),
      encodingLabel: encoding ? encoding.toUpperCase() : null,
      bitrateNum,
      bitrateKbps,
      sizeLabel: formatBytes(fmt.clen),
      height,
    };
  }

  function normalizeCaption(cap) {
    const label = String(cap?.label || "");
    const languageCode = String(cap?.language_code || cap?.languageCode || "");
    const ext = languageCode ? `${languageCode}.vtt` : "vtt";

    return {
      ...cap,
      label,
      languageCode,
      ext,
      downloadWidget: JSON.stringify({
        label,
        ext,
      }),
    };
  }

  app.get("/download", async (req, res) => {
    try {
      const v = req.query.v;
      if (!v) return res.redirect("/");

      const thumbnailUrl = `https://i.ytimg.com/vi/${encodeURIComponent(v)}/maxresdefault.jpg`;

      if (config.noDownloads === "true" || config.noDownloads === true) {
        const colors = await modules
          .getColors(thumbnailUrl)
          .catch(() => [{ hex: () => "#0f0f0f" }]);
        const color = colors?.[0]?.hex?.() || "#0f0f0f";

        return renderTemplate(res, req, "download.ejs", {
          v,
          color,
          noDownloads: true,
          isMobile: req.useragent.isMobile,
          oembed: null,
          title: "Downloads Disabled",
          author: "",
          authorUrl: null,
          formatStreams: [],
          adaptiveFormats: [],
          audioFormats: [],
          videoFormats: [],
          captions: [],
          companionCheckToken: "",
          downloadActionUrl: "",
        });
      }

      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v}`)}&format=json`;

      const now = Date.now();
      const serverGeneration = now.toString(36);
      const urlParams = `h=${toBase64(now)}&g=${serverGeneration}`;
      const videoUrl = `${config.invapi}/videos/${encodeURIComponent(v)}?${urlParams}`;

      const [colors, oembed, invData] = await Promise.all([
        modules.getColors(thumbnailUrl).catch(() => [{ hex: () => "#0f0f0f" }]),
        fetch(oembedUrl)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch(videoUrl, {
          headers: {
            "User-Agent": config.useragent,
          },
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      const color = colors?.[0]?.hex?.() || "#0f0f0f";

      const formatStreams = Array.isArray(invData?.formatStreams)
        ? invData.formatStreams.map(normalizeFormat)
        : [];

      const adaptiveFormats = Array.isArray(invData?.adaptiveFormats)
        ? invData.adaptiveFormats.map(normalizeFormat)
        : [];

      const audioFormats = adaptiveFormats
        .filter((f) => f.isAudio)
        .sort((a, b) => a.bitrateNum - b.bitrateNum);

      const videoFormats = adaptiveFormats
        .filter((f) => f.isVideo)
        .sort((a, b) => a.height - b.height || a.bitrateNum - b.bitrateNum);

      const captions = Array.isArray(invData?.captions)
        ? invData.captions.filter((c) => c && c.label).map(normalizeCaption)
        : [];

      const videoId = invData?.videoId || v;
      const companionCheckToken = createCheckToken(videoId, config);
      const companionBaseUrl = String(config.videourl || "").replace(/\/+$/, "");
      const downloadActionUrl = `${companionBaseUrl}/companion/download${
        companionCheckToken ? `?check=${encodeURIComponent(companionCheckToken)}` : ""
      }`;

      renderTemplate(res, req, "download.ejs", {
        v: videoId,
        color,
        noDownloads: false,
        isMobile: req.useragent.isMobile,
        oembed,
        title: oembed?.title || invData?.title || "Unknown Title",
        author: oembed?.author_name || invData?.author || "Unknown Author",
        authorUrl: oembed?.author_url || null,
        formatStreams,
        adaptiveFormats,
        audioFormats,
        videoFormats,
        captions,
        companionCheckToken,
        downloadActionUrl,
      });
    } catch {
      res.redirect("/");
    }
  });

  app.get("/old/watch", async function (req, res) {
    const v = req.query.v;
    const e = req.query.e;
    if (!v) return res.redirect("/");

    res.redirect(`/watch?v=${v}`);
  });

  app.get("/api/getchanneltabs", async function (req, res) {
    res.json(ChannelTabs);
  });

  const searchCache = new Map();
  const activeSearchTasks = new Map();
  const searchRateLimitCache = new Map();

  const SEARCH_CACHE_TTL = 1800000;
  const SEARCH_RATE_LIMIT_WINDOW = 60000;
  const SEARCH_MAX_REQUESTS = 40;

  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of searchCache.entries()) {
      if (now - value.timestamp >= SEARCH_CACHE_TTL) searchCache.delete(key);
    }
    for (const [ip, data] of searchRateLimitCache.entries()) {
      if (now - data.firstRequest > SEARCH_RATE_LIMIT_WINDOW) searchRateLimitCache.delete(ip);
    }
  }, 10 * 60 * 1000).unref();

  app.get("/search", async (req, res) => {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const nowTime = Date.now();
    const requestEpoch = currentEpoch;
    const userRateInfo = searchRateLimitCache.get(ip) || { count: 0, firstRequest: nowTime };

    if (nowTime - userRateInfo.firstRequest > SEARCH_RATE_LIMIT_WINDOW) {
      userRateInfo.count = 1;
      userRateInfo.firstRequest = nowTime;
    } else {
      userRateInfo.count++;
      if (userRateInfo.count > SEARCH_MAX_REQUESTS) {
        return res.status(429).send("Too Many Requests");
      }
    }
    searchRateLimitCache.set(ip, userRateInfo);

    const query = req.query.query;
    const tab = req.query.tab || "";
    const media_proxy = config.media_proxy;
    const uaos = req.useragent.os;
    const IsOldWindows =
      (uaos === "Windows 7" || uaos === "Windows 8") &&
      req.useragent.browser === "Firefox";

    if (typeof query === "string") {
      const trimmedQuery = query.trim();
      let redirectUrl = null;

      const ytUrlMatch = trimmedQuery.match(/(?:youtube\.com\/watch\?.*v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      const prefixMatch = trimmedQuery.match(/^(channel|video|watch):([a-zA-Z0-9_\-@]+)$/);

      if (ytUrlMatch) {
        redirectUrl = `/watch?v=${ytUrlMatch[1]}`;
      } else if (prefixMatch) {
        const type = prefixMatch[1];
        const id = prefixMatch[2];

        if (type === "channel") {
          redirectUrl = `/channel?id=${id}`;
        } else if ((type === "video" || type === "watch") && id.length === 11) {
          redirectUrl = `/watch?v=${id}`;
        }
      }

      if (redirectUrl) {
        return res.redirect(redirectUrl);
      }
    }

    if (query && query.length > 2 && /(?:^|\s)![^\s]+/.test(query)) {
      return res.redirect("https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(query));
    }

    if (!query) {
      return res.redirect("/home");
    }

    if (query === "DEBUG_SEARCHERROR_YOUSHOULDNTUSETHIS_THISISONLYFORTESTING_DONT_TRY_TO_USE_THIS_SUPER_SECRET_LONG_STRING_1234567890_NO_ONE_WILL_EVER_TYPE_THIS_EXACT_COMBINATION") {
      const htmlErrorPage = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Search Failed</title>
            <style>
                body { margin: 0; font-family: Roboto, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; text-align: center; background-color: #000000; color: #ffffff; padding: 20px; box-sizing: border-box; }
                .error-container { display: flex; flex-direction: column; align-items: center; max-width: 600px; width: 100%; }
                h2 { font-weight: 400; font-size: 28px; margin-bottom: 16px; margin-top: 0; }
                .error-details { font-size: 14px; color: #aaaaaa; white-space: pre-wrap; word-wrap: break-word; margin-bottom: 24px; font-family: inherit; }
                .btn { background-color: #ffffff; color: #000000; padding: 0 20px; height: 36px; line-height: 36px; border-radius: 18px; text-decoration: none; font-size: 14px; font-weight: 500; transition: background-color 0.2s; }
                .btn:hover { background-color: #e5e5e5; }
            </style>
        </head>
        <body>
            <div class="error-container">
                <h2>Search Failed</h2>
                <div class="error-details">Error here</div>
                <a href="/" class="btn">Go Home</a>
            </div>
        </body>
        </html>
      `;
      return res.status(500).send(htmlErrorPage);
    }

    const continuation = req.query.continuation || "";
    const date = req.query.date || "";
    const type = req.query.type || "all";
    const duration = req.query.duration || "";
    const sort = req.query.sort || "";
    const from = req.query.from || "";

    const cacheKey = `${query}_${continuation}_${date}_${type}_${duration}_${sort}_${tab}_${from}`;

    const sendRenderedResponse = (xmlData) => {
      renderTemplate(res, req, "search.ejs", {
        invresults: xmlData,
        turntomins,
        date,
        type,
        duration,
        sort,
        IsOldWindows,
        tab,
        continuation,
        media_proxy_url: media_proxy,
        results: "",
        q: query,
        summary: "",
      });
    };

    if (searchCache.has(cacheKey)) {
      const cached = searchCache.get(cacheKey);
      if (Date.now() - cached.timestamp < SEARCH_CACHE_TTL) {
        return sendRenderedResponse(cached.data);
      }
      searchCache.delete(cacheKey);
    }

    if (activeSearchTasks.has(cacheKey)) {
      try {
        const cachedData = await activeSearchTasks.get(cacheKey);
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        return sendRenderedResponse(cachedData);
      } catch (e) {
        if (e.message === "REQUEST_DROPPED") return res.status(499).send("Request dropped by server.");
      }
    }

    let searchUrl;
    if (from === "hashtag") {
      searchUrl = `${config.invapi}/hashtag/${query}?hl=en-gb&g=${serverGeneration}`;
    } else {
      searchUrl = `${config.invapi}/search?q=${encodeURIComponent(query)}&page=${encodeURIComponent(continuation)}&date=${date}&type=${type}&duration=${duration}&sort=${sort}&hl=en-US&region=US&g=${serverGeneration}`;
    }

    const executeFetch = async (fetchUrl) => {
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      const response = await fetch(fetchUrl, {
        headers: {
          "User-Agent": config.useragent,
        },
        signal: AbortSignal.timeout(5000),
      });

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const txt = await response.text();
      const parsedData = getJson(txt);

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      if (!parsedData) {
        throw new Error("Parse failed");
      }

      return parsedData;
    };

    const performSearchProcess = async () => {
      let xmlData = null;
      let lastError = null;

      try {
        xmlData = await executeFetch(searchUrl);
      } catch (err1) {
        if (err1.message === "REQUEST_DROPPED") throw err1;
        lastError = err1;

        try {
          xmlData = await executeFetch(searchUrl);
        } catch (err2) {
          if (err2.message === "REQUEST_DROPPED") throw err2;
          lastError = err2;

          try {
            const modifiedQuery = query + "+";
            let modifiedSearchUrl;

            if (from === "hashtag") {
              modifiedSearchUrl = `${config.invapi}/hashtag/${modifiedQuery}?hl=en-gb&g=${serverGeneration}`;
            } else {
              modifiedSearchUrl = `${config.invapi}/search?q=${encodeURIComponent(modifiedQuery)}&page=${encodeURIComponent(continuation)}&date=${date}&type=${type}&duration=${duration}&sort=${sort}&hl=en-US&region=US&g=${serverGeneration}`;
            }

            xmlData = await executeFetch(modifiedSearchUrl);
          } catch (err3) {
            lastError = err3;
            throw lastError;
          }
        }
      }
      return xmlData;
    };

    const requestPromise = performSearchProcess();
    activeSearchTasks.set(cacheKey, requestPromise);

    try {
      const xmlData = await requestPromise;
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      searchCache.set(cacheKey, { data: xmlData, timestamp: Date.now() });
      activeSearchTasks.delete(cacheKey);

      return sendRenderedResponse(xmlData);
    } catch (error) {
      activeSearchTasks.delete(cacheKey);

      if (error?.message === "REQUEST_DROPPED") {
        return res.status(499).send("Request cancelled by server.");
      }

      const errorStack = error ? (error.stack || error.message || String(error)) : "Unknown Error occurred during fetch operations.";

      const htmlErrorPage = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Search Failed</title>
            <style>
                body { margin: 0; font-family: Roboto, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; text-align: center; background-color: #000000; color: #ffffff; padding: 20px; box-sizing: border-box; }
                .error-container { display: flex; flex-direction: column; align-items: center; max-width: 600px; width: 100%; }
                h2 { font-weight: 400; font-size: 28px; margin-bottom: 16px; margin-top: 0; }
                .error-details { font-size: 14px; color: #aaaaaa; white-space: pre-wrap; word-wrap: break-word; margin-bottom: 24px; font-family: inherit; }
                .btn { background-color: #ffffff; color: #000000; padding: 0 20px; height: 36px; line-height: 36px; border-radius: 18px; text-decoration: none; font-size: 14px; font-weight: 500; transition: background-color 0.2s; }
                .btn:hover { background-color: #e5e5e5; }
            </style>
        </head>
        <body>
            <div class="error-container">
                <h2>Search Failed</h2>
                <div class="error-details">${errorStack}</div>
                <a href="/" class="btn">Go Home</a>
            </div>
        </body>
        </html>
      `;

      res.status(500).send(htmlErrorPage);
    }
  });

  app.get("/im-feeling-lucky", function (req, res) {
    res.send("WIP");
  });

  let homeCache = { data: null, timestamp: 0 };
  let activeHomeFetch = null;
  const HOME_CACHE_TTL = 15 * 60 * 1000;

  app.get("/home", async (req, res) => {
    const now = Date.now();
    const isMobile = req.useragent?.isMobile || false;
    const requestEpoch = currentEpoch;

    if (homeCache.data && now - homeCache.timestamp < HOME_CACHE_TTL) {
      return renderTemplate(res, req, "home.ejs", {
        inv: homeCache.data,
        turntomins,
        isMobile,
      });
    }

    if (activeHomeFetch) {
      try {
        const inv = await activeHomeFetch;
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        return renderTemplate(res, req, "home.ejs", { inv, turntomins, isMobile });
      } catch (e) {
        if (e.message === "REQUEST_DROPPED") return res.status(499).send("Request dropped by server.");
      }
    }

    const fetchHomeData = async () => {
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      const response = await fetch(`${config.invapi}/trending?type=Gaming&hl=en-US&region=US&g=${serverGeneration}`, {
        headers: { "User-Agent": config.useragent },
        signal: AbortSignal.timeout(5000),
      });

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const text = await response.text();
      const inv = getJson(text);

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      if (!inv) throw new Error("Parse failed");

      return inv;
    };

    activeHomeFetch = fetchHomeData();

    try {
      const inv = await activeHomeFetch;
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      homeCache.data = inv;
      homeCache.timestamp = Date.now();
      activeHomeFetch = null;

      return renderTemplate(res, req, "home.ejs", { inv, turntomins, isMobile });
    } catch (error) {
      activeHomeFetch = null;
      if (error?.message === "REQUEST_DROPPED") {
        return res.status(499).send("Request cancelled by server.");
      }

      const fallbackData = homeCache.data || [];
      return renderTemplate(res, req, "home.ejs", {
        inv: fallbackData,
        turntomins,
        isMobile,
      });
    }
  });

  function channelurlfixer(text) {
    if (typeof text !== "string") return "";
    return text
      .replace(/<a\s+href="\/channel\/([^"]+)"/g, '<a href="/channel?id=$1"')
      .replace(/<a\s+href="\/post\/([^"]+)"/g, '<a href="/post/$1"');
  }

  const channelCache = new Map();
  const postCache = new Map();
  const fetchFailureCache = new Map();
  const activeRequests = new Map();
  const activePostRequests = new Map();
  const rateLimitCache = new Map();

  const FETCH_FAILURE_TTL = 3600000;
  const CACHE_TTL = 3600000;
  const POST_CACHE_TTL = 600000;
  const RATE_LIMIT_WINDOW = 60000;
  const MAX_REQUESTS_PER_WINDOW = 40;

  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of channelCache.entries()) {
      if (now - value.timestamp >= CACHE_TTL) channelCache.delete(key);
    }
    for (const [key, value] of postCache.entries()) {
      if (now - value.timestamp >= POST_CACHE_TTL) postCache.delete(key);
    }
    for (const [key, timestamp] of fetchFailureCache.entries()) {
      if (now - timestamp >= FETCH_FAILURE_TTL) fetchFailureCache.delete(key);
    }
    for (const [ip, data] of rateLimitCache.entries()) {
      if (now - data.firstRequest > RATE_LIMIT_WINDOW) rateLimitCache.delete(ip);
    }
  }, 10 * 60 * 1000).unref();

  app.get("/channel/", async (req, res) => {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const nowTime = Date.now();
    const requestEpoch = currentEpoch;
    const userRateInfo = rateLimitCache.get(ip) || { count: 0, firstRequest: nowTime };

    if (nowTime - userRateInfo.firstRequest > RATE_LIMIT_WINDOW) {
      userRateInfo.count = 1;
      userRateInfo.firstRequest = nowTime;
    } else {
      userRateInfo.count++;
      if (userRateInfo.count > MAX_REQUESTS_PER_WINDOW) {
        return res.status(429).send("Too Many Requests");
      }
    }
    rateLimitCache.set(ip, userRateInfo);

    const media_proxy = config.media_proxy;

    let ID = req.query.id;
    if (!ID || typeof ID !== "string") {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }

    if (ID.endsWith("@youtube.com")) {
      ID = ID.slice(0, -12);
    } else if (ID.endsWith("@poketube.fun")) {
      ID = ID.slice(0, -13);
    }

    ID = ID.trim();
    if (!ID) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }

    if (ID.startsWith("@")) {
      const resolvedChannelId = await resolveChannelHandle(ID, config);
      if (currentEpoch !== requestEpoch) {
        return res.status(499).send("Request cancelled by server.");
      }
      if (!resolvedChannelId) {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isMobile: req.useragent?.isMobile,
        });
      }

      const redirectParams = new URLSearchParams();
      redirectParams.set("id", resolvedChannelId);

      for (const [paramKey, paramValue] of Object.entries(req.query)) {
        if (paramKey === "id" || paramValue === undefined) continue;
        if (Array.isArray(paramValue)) {
          for (const item of paramValue) {
            redirectParams.append(paramKey, String(item));
          }
        } else {
          redirectParams.set(paramKey, String(paramValue));
        }
      }

      return res.redirect(`/channel?${redirectParams.toString()}`);
    }

    const tab = typeof req.query.tab === "string" ? req.query.tab : undefined;
    const normalizedTab = tab ? tab.trim().toLowerCase() : "";
    const continuationPost =
      typeof req.query["continuation-post"] === "string" && req.query["continuation-post"]
        ? req.query["continuation-post"]
        : "";
    const continuation =
      (typeof req.query.continuation === "string" && req.query.continuation) ||
      (typeof req.query.continuationl === "string" && req.query.continuationl) ||
      (typeof req.query.continuations === "string" && req.query.continuations) ||
      continuationPost ||
      "";
    const continuationParam = continuation ? `&continuation=${encodeURIComponent(continuation)}` : "";
    const sort_by = typeof req.query.sort_by === "string" && req.query.sort_by ? req.query.sort_by : "newest";

    function resolveActiveTab(tabValue, query) {
      if (!tabValue) {
        if (query.continuationl) return "live";
        if (query.continuations) return "shorts";
        if (query["continuation-post"]) return "community";
        return "videos";
      }
      switch (tabValue) {
        case "videos":
        case "video":
        case "home":
          return "videos";
        case "shorts":
        case "short":
          return "shorts";
        case "playlists":
        case "playlist":
          return "playlists";
        case "releases":
        case "release":
          return "releases";
        case "live":
        case "streams":
        case "stream":
          return "live";
        case "community":
        case "posts":
        case "post":
          return "community";
        case "about":
          return "about";
        default:
          return null;
      }
    }

    const activeTab = resolveActiveTab(normalizedTab, req.query);

    function getThumbnailUrl(video) {
      const maxres = video?.videoThumbnails?.find((t) => t.quality === "maxresdefault");
      if (maxres) {
        return `https://vid.puffyan.us/vi/${video.videoId}/maxresdefault.jpg`;
      }
      return `https://vid.puffyan.us/vi/${video.videoId}/hqdefault.jpg`;
    }

    const sendRenderedResponse = (cachedData) => {
      const subsCached = convert(cachedData.cinv?.subCount || 0);
      return renderTemplate(res, req, "channel.ejs", {
        ID,
        tab,
        shorts: cachedData.shorts,
        firstVideo: { subCountText: "0", authorVerified: false },
        j: "",
        dnoreplace: "",
        sort: sort_by,
        channelurlfixer,
        stream: cachedData.stream,
        tj: cachedData.tj,
        c: cachedData.c,
        createdAccountGetDate: cachedData.createdAccountGetDate,
        cinv: cachedData.cinv,
        embedchannelsubsfeed: req.query.embedchannelsubsfeed,
        convert,
        turntomins,
        pronoun: "no pronouns :c",
        media_proxy_url: media_proxy,
        getThumbnailUrl,
        continuation,
        released: cachedData.released,
        wiki: "",
        getFirstLine,
        isMobile: req.useragent?.isMobile,
        about: "",
        playlist: cachedData.playlist,
        subs: typeof subsCached === "string" ? subsCached.replace("subscribers", "").trim() : "None",
      });
    };

    const getCached = (key) => {
      if (!channelCache.has(key)) return null;
      const cached = channelCache.get(key);
      if (Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.data;
      }
      channelCache.delete(key);
      return null;
    };

    const getOrFetch = async (key, fetcher, shouldCache = (data) => data !== null && data !== undefined) => {
      const cached = getCached(key);
      if (cached !== null) return cached;

      if (activeRequests.has(key)) {
        const data = await activeRequests.get(key);
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        return data;
      }

      const promise = (async () => {
        const data = await fetcher();
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        if (shouldCache(data)) {
          channelCache.set(key, { data, timestamp: Date.now() });
        }
        return data;
      })();

      activeRequests.set(key, promise);

      try {
        const data = await promise;
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        return data;
      } finally {
        if (activeRequests.get(key) === promise) {
          activeRequests.delete(key);
        }
      }
    };

    const fetchChannelPublishedJSON = async (id, parentSignal) => {
      if (fetchFailureCache.has(id) && Date.now() - fetchFailureCache.get(id) < FETCH_FAILURE_TTL) {
        return { ID: id, published: " " };
      }

      const feedController = new AbortController();
      const onParentAbort = () => feedController.abort();
      if (parentSignal) {
        if (parentSignal.aborted) {
          const abortError = new Error("Aborted");
          abortError.name = "AbortError";
          throw abortError;
        }
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
      }
      const timeoutId = setTimeout(() => feedController.abort(), 2500);

      try {
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(id)}&g=${serverGeneration}`;
        const response = await fetch(url, {
          headers: { accept: "application/atom+xml" },
          signal: feedController.signal,
        });

        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

        if (!response.ok) {
          fetchFailureCache.set(id, Date.now());
          return { ID: id, published: " " };
        }

        const xml = await response.text();
        const match = xml.match(/<feed[\s\S]*?<published>([^<]+)<\/published>/i);

        if (!match) {
          fetchFailureCache.set(id, Date.now());
          return { ID: id, published: " " };
        }

        const date = new Date(match[1].trim());
        if (Number.isNaN(date.getTime())) {
          fetchFailureCache.set(id, Date.now());
          return { ID: id, published: " " };
        }

        fetchFailureCache.delete(id);
        return {
          ID: id,
          published: new Intl.DateTimeFormat("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }).format(date),
        };
      } catch (e) {
        if (e.message === "REQUEST_DROPPED") throw e;
        if (parentSignal?.aborted && e.name === "AbortError") throw e;
        fetchFailureCache.set(id, Date.now());
        return { ID: id, published: " " };
      } finally {
        clearTimeout(timeoutId);
        if (parentSignal) {
          parentSignal.removeEventListener("abort", onParentAbort);
        }
      }
    };

    const getChannelData = async (url, abortController, haltOnFailure = false) => {
      const requestController = new AbortController();
      const onParentAbort = () => requestController.abort();
      if (abortController.signal.aborted) {
        const abortError = new Error("Aborted");
        abortError.name = "AbortError";
        throw abortError;
      }
      abortController.signal.addEventListener("abort", onParentAbort, { once: true });
      const timeoutId = setTimeout(() => requestController.abort(), 8000);

      try {
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
        const response = await fetch(url, {
          headers: { "User-Agent": config.useragent },
          signal: requestController.signal,
        });
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

        const txt = await response.text();

        if (haltOnFailure) {
          const parsed = getJson(txt);
          if (
            response.status === 500 ||
            txt.includes("Could not get channel info.") ||
            parsed?.error === "Could not get channel info."
          ) {
            abortController.abort();
            throw new Error("CHANNEL_NOT_FOUND");
          }
          if (!response.ok) return null;
          return parsed;
        }

        if (!response.ok) return null;
        return getJson(txt);
      } catch (e) {
        if (e.message === "REQUEST_DROPPED" || e.message === "CHANNEL_NOT_FOUND") {
          throw e;
        }
        if (abortController.signal.aborted && e.name === "AbortError") {
          throw e;
        }
        return null;
      } finally {
        clearTimeout(timeoutId);
        abortController.signal.removeEventListener("abort", onParentAbort);
      }
    };

    const apiUrl = config.invapi + "/channels/";
    const btoaCommunity = btoa(ChannelTabs.community);
    const encodedId = encodeURIComponent(ID);
    const channelINVUrl = `${apiUrl}${encodedId}/?hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`;

    const tabConfig = {
      videos: {
        field: "tj",
        names: ["videos"],
        url: `${apiUrl}${encodedId}/${atob(ChannelTabs.videos)}?sort_by=${encodeURIComponent(sort_by)}${continuationParam}&hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`,
        haltOnFailure: true,
        cacheKey: `tab:${ID}:videos:${sort_by}:${continuation}`,
      },
      shorts: {
        field: "shorts",
        names: ["shorts"],
        url: `${apiUrl}${encodedId}/${atob(ChannelTabs.shorts)}?sort_by=${encodeURIComponent(sort_by)}${continuationParam}&hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`,
        haltOnFailure: false,
        cacheKey: `tab:${ID}:shorts:${sort_by}:${continuation}`,
      },
      playlists: {
        field: "playlist",
        names: ["playlists", "playlist"],
        url: `${apiUrl}${encodedId}/${atob(ChannelTabs.playlist)}?hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`,
        haltOnFailure: false,
        cacheKey: `tab:${ID}:playlists`,
      },
      releases: {
        field: "released",
        names: ["releases", "release"],
        url: `${apiUrl}${encodedId}/releases?hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`,
        haltOnFailure: false,
        cacheKey: `tab:${ID}:releases`,
      },
      live: {
        field: "stream",
        names: ["live", "streams", "stream"],
        url: `${apiUrl}${encodedId}/${atob(ChannelTabs.streams)}?sort_by=${encodeURIComponent(sort_by)}${continuationParam}&hl=en-US&h=${btoaCommunity}&g=${serverGeneration}`,
        haltOnFailure: false,
        cacheKey: `tab:${ID}:live:${sort_by}:${continuation}`,
      },
      community: {
        field: "c",
        names: ["posts", "community"],
        url: `${apiUrl}${encodedId}/${atob(ChannelTabs.community)}?hl=en-US${continuationParam}&h=${ChannelTabs.community}&g=${serverGeneration}`,
        haltOnFailure: false,
        cacheKey: `tab:${ID}:community:${continuation}`,
      },
    };

    const bannedchannels = [];
    const bypassQuery = "bypass";

    const isBlockedChannel =
      bannedchannels.includes(ID) &&
      req.query.bypass !== bypassQuery &&
      !("tab" in req.query) &&
      !("continuation" in req.query) &&
      !("continuation-post" in req.query);

    const baseAbortController = new AbortController();
    const tabAbortController = new AbortController();

    const baseDataPromise = getOrFetch(
      `base:${ID}`,
      async () => {
        const [createdAccountGetDate, cinv] = await Promise.all([
          fetchChannelPublishedJSON(ID, baseAbortController.signal),
          getChannelData(channelINVUrl, baseAbortController, true),
        ]);
        return { createdAccountGetDate, cinv };
      },
      (data) => Boolean(data?.cinv)
    );

    const currentTab = !isBlockedChannel && activeTab ? tabConfig[activeTab] : null;
    const tabDataPromise = currentTab
      ? getOrFetch(
          currentTab.cacheKey,
          async () => {
            try {
              return await getChannelData(
                currentTab.url,
                tabAbortController,
                currentTab.haltOnFailure
              );
            } catch (err) {
              if (err?.message === "CHANNEL_NOT_FOUND") {
                return { channelNotFoundSentinel: true };
              }
              throw err;
            }
          },
          (data) =>
            data !== null &&
            data !== undefined &&
            !data?.channelNotFoundSentinel
        ).catch((err) => {
          if (err?.message === "REQUEST_DROPPED") {
            return { requestDroppedSentinel: true };
          }
          return null;
        })
      : Promise.resolve(null);

    try {
      const baseData = await baseDataPromise;

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      const responseData = {
        tj: " ",
        shorts: " ",
        playlist: " ",
        released: " ",
        stream: " ",
        c: " ",
        cinv: baseData.cinv,
        createdAccountGetDate: baseData.createdAccountGetDate,
      };

      if (isBlockedChannel) {
        tabAbortController.abort();
        responseData.cinv = {
          error: `this channel may include disinformation. If you still wanna view content <a href="/channel?id=${encodeURIComponent(ID)}&bypass=${bypassQuery}">click here</a> to bypass this restriction.`,
        };
      } else if (currentTab) {
        const tabs = Array.isArray(baseData.cinv?.tabs)
          ? new Set(baseData.cinv.tabs.map((tabName) => String(tabName).toLowerCase()))
          : null;

        const hasTab = !tabs || currentTab.names.some((tabName) => tabs.has(tabName));

        if (hasTab) {
          const tabData = await tabDataPromise;

          if (currentEpoch !== requestEpoch || tabData?.requestDroppedSentinel) {
            throw new Error("REQUEST_DROPPED");
          }
          if (tabData?.channelNotFoundSentinel) {
            throw new Error("CHANNEL_NOT_FOUND");
          }

          responseData[currentTab.field] = tabData ?? " ";
        } else {
          tabAbortController.abort();
        }
      }

      return sendRenderedResponse(responseData);
    } catch (error) {
      baseAbortController.abort();
      tabAbortController.abort();

      if (error?.message === "REQUEST_DROPPED") {
        return res.status(499).send("Request cancelled by server.");
      }
      if (error && (error.message === "CHANNEL_NOT_FOUND" || error.name === "AbortError")) {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isMobile: req.useragent?.isMobile,
        });
      }
      throw error;
    }
  });

  function normalizeMediaUrl(url) {
    if (!url) return "";
    let str = String(url).trim();
    if (!str) return "";
    if (str.startsWith("//")) str = "https:" + str;
    return str;
  }

  function resolveAvatarSrc(thumbnails, singleUrl, mediaProxyUrl = config.media_proxy) {
    let raw = "";
    if (Array.isArray(thumbnails) && thumbnails.length > 0) {
      raw = thumbnails[4]?.url || thumbnails[thumbnails.length - 1]?.url || thumbnails[0]?.url || "";
    } else if (singleUrl) {
      raw = singleUrl;
    }
    const normalized = normalizeMediaUrl(raw);
    if (!normalized) return "/css/poke-icon-logo.svg?v=7";
    if (/^https?:\/\/yt3\.googleusercontent\.com\//i.test(normalized)) {
      return "/avatars/" + normalized.replace(/^https?:\/\/yt3\.googleusercontent\.com\//i, "");
    }
    if (normalized.startsWith("/ggpht")) {
      return `${mediaProxyUrl}/proxy?url=https://yt3.ggpht.com${normalized.replace(/^\/ggpht/, "")}`;
    }
    if (normalized.startsWith("/")) {
      return normalized;
    }
    return `${mediaProxyUrl}/proxy?url=${normalized}`;
  }

  function resolveProxySrc(rawUrl, mediaProxyUrl = config.media_proxy) {
    const normalized = normalizeMediaUrl(rawUrl);
    if (!normalized) return "";
    if (normalized.startsWith("/")) return normalized;
    return `${mediaProxyUrl}/proxy?url=${normalized}`;
  }

  function formatCount(val) {
    const num = Number(val || 0);
    if (Number.isNaN(num) || num <= 0) return "0";
    const converted = convert(num);
    return converted || "0";
  }

  function extractPostId(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    const urlMatch = trimmed.match(/(?:youtube\.com\/post\/)([a-zA-Z0-9_-]+)/);
    if (urlMatch) return urlMatch[1];
    return trimmed;
  }

  function findPostInChannelCache(ucid, postId) {
    if (!ucid || !postId) return null;
    const prefix = `tab:${ucid}:community:`;
    for (const [key, entry] of channelCache.entries()) {
      if (!key.startsWith(prefix)) continue;
      const comments = entry?.data?.comments;
      if (!Array.isArray(comments)) continue;
      const match = comments.find((item) => item && item.commentId === postId);
      if (match) return match;
    }
    return null;
  }

  async function fetchJsonWithTimeout(url, requestEpoch, timeoutMs = 8000) {
    if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": config.useragent },
        signal: controller.signal,
      });
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      const txt = await response.text();
      return {
        ok: response.ok,
        status: response.status,
        data: getJson(txt),
        raw: txt,
      };
    } catch (e) {
      if (e.message === "REQUEST_DROPPED") throw e;
      return { ok: false, status: 0, data: null, raw: "" };
    } finally {
      clearTimeout(timer);
    }
  }

  async function getOrFetchPostCached(key, requestEpoch, fetcher, shouldCache = (d) => d !== null && d !== undefined) {
    if (postCache.has(key)) {
      const cached = postCache.get(key);
      if (Date.now() - cached.timestamp < POST_CACHE_TTL) {
        return cached.data;
      }
      postCache.delete(key);
    }

    if (activePostRequests.has(key)) {
      const data = await activePostRequests.get(key);
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      return data;
    }

    const promise = (async () => {
      const data = await fetcher();
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      if (shouldCache(data)) {
        postCache.set(key, { data, timestamp: Date.now() });
      }
      return data;
    })();

    activePostRequests.set(key, promise);

    try {
      const data = await promise;
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      return data;
    } finally {
      if (activePostRequests.get(key) === promise) {
        activePostRequests.delete(key);
      }
    }
  }

  async function resolveUcidForPost(postId, initialUcid, requestEpoch) {
    if (initialUcid) return initialUcid;

    const cachedPostOnly = postCache.get(`post:${postId}:`)?.data;
    const cachedAuthorId = cachedPostOnly?.authorId || cachedPostOnly?.comments?.[0]?.authorId;
    if (cachedAuthorId) return cachedAuthorId;

    const resolveUrl = `${config.invapi}/resolveurl?url=${encodeURIComponent(`https://www.youtube.com/post/${postId}`)}&g=${serverGeneration}`;
    const resolved = await fetchJsonWithTimeout(resolveUrl, requestEpoch, 6000);
    return resolved?.data?.ucid || resolved?.data?.browseId || "";
  }

  function buildPostViewModel({
    postId,
    resolvedUcid,
    post,
    commentsData,
    cinv,
    sort_by,
    continuation,
    requestedPhoto,
    isPhotoRoute,
    replyTo,
    replyContinuation,
    replyThreadData,
    mediaProxyUrl,
  }) {
    const pageAuthor = post?.author || cinv?.author || "Community Post";
    const channelTabs = Array.isArray(cinv?.tabs) ? cinv.tabs.map((t) => String(t).toLowerCase()) : [];
    const isArtistChannel = channelTabs.includes("releases");
    const isVerifiedChannel = Boolean(cinv?.authorVerified === true || post?.authorIsChannelOwner === true);
    const postAvatarSrc = resolveAvatarSrc(post?.authorThumbnails || cinv?.authorThumbnails, post?.authorThumbnail, mediaProxyUrl);

    const att = post?.attachment || null;
    const multiImages =
      att && att.type === "multiImage" && Array.isArray(att.images)
        ? att.images
            .map((variants) => {
              if (Array.isArray(variants) && variants.length > 0) {
                return normalizeMediaUrl(variants[variants.length - 1]?.url || variants[4]?.url || variants[0]?.url || "");
              }
              return normalizeMediaUrl(variants?.url || "");
            })
            .filter(Boolean)
        : [];

    const singleImageUrl =
      att && att.type === "image" && Array.isArray(att.imageThumbnails) && att.imageThumbnails.length > 0
        ? normalizeMediaUrl(att.imageThumbnails[att.imageThumbnails.length - 1]?.url || att.imageThumbnails[4]?.url || att.imageThumbnails[0]?.url || "")
        : "";

    const activePhoto = multiImages.length > 0
      ? Math.max(1, Math.min(multiImages.length, Number(requestedPhoto || 1)))
      : 1;

    const commentList = Array.isArray(commentsData?.comments) ? commentsData.comments : [];
    const totalCommentCount =
      commentsData?.commentCount !== undefined && commentsData?.commentCount !== null
        ? Number(commentsData.commentCount)
        : post?.replyCount !== undefined && post?.replyCount !== null
          ? Number(post.replyCount)
          : commentList.length;

    const currentSort = sort_by === "new" ? "new" : "top";
    const postBasePath = `/post/${encodeURIComponent(postId)}`;

    const queryParts = [];
    if (resolvedUcid) queryParts.push(`ucid=${encodeURIComponent(resolvedUcid)}`);
    if (currentSort !== "top") queryParts.push(`sort_by=${encodeURIComponent(currentSort)}`);
    if (continuation) queryParts.push(`continuation=${encodeURIComponent(continuation)}`);
    const photoQuerySuffix = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";

    const metaDescription = post?.content
      ? String(post.content).trim().slice(0, 260)
      : "Community post on Poke";

    const fallbackAuthorImage = normalizeMediaUrl(
      post?.authorThumbnails?.[post?.authorThumbnails?.length - 1]?.url || cinv?.authorThumbnails?.[5]?.url || ""
    );

    const metaImage =
      singleImageUrl ||
      multiImages[activePhoto - 1] ||
      multiImages[0] ||
      (att?.type === "video" && att?.videoId ? `https://i.ytimg.com/vi/${att.videoId}/hqdefault.jpg` : "") ||
      fallbackAuthorImage;

    const metaImages =
      att && att.type === "multiImage" && multiImages.length > 0
        ? (isPhotoRoute ? [multiImages[activePhoto - 1]] : multiImages)
        : (metaImage ? [metaImage] : []);

    const pageTitle = post?.author || cinv?.author ? `${pageAuthor} - Post | Poke` : "Post | Poke";
    const fullMetaTitle = `${pageAuthor} - Community Post - Poke`;

    return {
      postId,
      ucid: resolvedUcid,
      ID: resolvedUcid,
      post,
      att,
      multiImages,
      singleImageUrl,
      activePhoto,
      isPhotoRoute: Boolean(isPhotoRoute),
      postBasePath,
      photoQuerySuffix,
      commentsData: commentsData || { comments: [] },
      commentList,
      totalCommentCount,
      cinv,
      pageAuthor,
      isArtistChannel,
      isVerifiedChannel,
      postAvatarSrc,
      metaDescription,
      metaImage,
      metaImages,
      pageTitle,
      fullMetaTitle,
      currentSort,
      sort: currentSort,
      continuation,
      replyTo,
      replyContinuation,
      replyThreadData,
      resolveAvatarSrc: (t, s) => resolveAvatarSrc(t, s, mediaProxyUrl),
      resolveProxySrc: (u) => resolveProxySrc(u, mediaProxyUrl),
      formatCount,
      channelurlfixer,
      convert,
      turntomins,
      getFirstLine,
      media_proxy_url: mediaProxyUrl,
    };
  }

  async function handlePostPage(req, res, requestedPhoto = 1, isPhotoRoute = false) {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const nowTime = Date.now();
    const requestEpoch = currentEpoch;
    const userRateInfo = rateLimitCache.get(ip) || { count: 0, firstRequest: nowTime };

    if (nowTime - userRateInfo.firstRequest > RATE_LIMIT_WINDOW) {
      userRateInfo.count = 1;
      userRateInfo.firstRequest = nowTime;
    } else {
      userRateInfo.count++;
      if (userRateInfo.count > MAX_REQUESTS_PER_WINDOW) {
        return res.status(429).send("Too Many Requests");
      }
    }
    rateLimitCache.set(ip, userRateInfo);

    const postId = extractPostId(
      req.params.id ||
        req.query.id ||
        req.query.postId ||
        req.query.commentId ||
        req.query.commentID ||
        ""
    );

    if (!postId) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }

    let ucid =
      (typeof req.query.ucid === "string" && req.query.ucid.trim()) ||
      (typeof req.query.channel === "string" && req.query.channel.trim()) ||
      (typeof req.query.channelId === "string" && req.query.channelId.trim()) ||
      (typeof req.query.authorId === "string" && req.query.authorId.trim()) ||
      "";

    const rawSort = typeof req.query.sort_by === "string" ? req.query.sort_by.trim().toLowerCase() : "top";
    const sort_by = rawSort === "new" || rawSort === "newest" ? "new" : "top";
    const continuation = typeof req.query.continuation === "string" ? req.query.continuation : "";
    const continuationParam = continuation ? `&continuation=${encodeURIComponent(continuation)}` : "";
    const replyTo = typeof req.query.reply_to === "string" ? req.query.reply_to.trim() : "";
    const replyContinuation = typeof req.query.reply_continuation === "string" ? req.query.reply_continuation.trim() : "";
    const media_proxy = config.media_proxy;

    try {
      const fetchPost = async (channelId) => {
        const key = `post:${postId}:${channelId || ""}`;
        return getOrFetchPostCached(
          key,
          requestEpoch,
          async () => {
            const url = `${config.invapi}/post/${encodeURIComponent(postId)}?hl=en-US${channelId ? `&ucid=${encodeURIComponent(channelId)}` : ""}&g=${serverGeneration}`;
            const result = await fetchJsonWithTimeout(url, requestEpoch, 8000);
            if (!result.ok || !result.data || result.data.error) {
              return result.data || null;
            }
            return result.data;
          },
          (d) => Boolean(d && !d.error && Array.isArray(d.comments) && d.comments.length > 0)
        );
      };

      let postData = await fetchPost(ucid);
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      let resolvedUcid = ucid || postData?.authorId || postData?.comments?.[0]?.authorId || "";

      if (!resolvedUcid) {
        resolvedUcid = await resolveUcidForPost(postId, "", requestEpoch);
        if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");
      }

      if (resolvedUcid && (!postData || postData.error || !Array.isArray(postData.comments) || postData.comments.length === 0)) {
        const retriedPostData = await fetchPost(resolvedUcid);
        if (retriedPostData && (!postData || !Array.isArray(postData.comments) || postData.comments.length === 0)) {
          postData = retriedPostData;
        }
      }

      let post = Array.isArray(postData?.comments) && postData.comments.length > 0 ? postData.comments[0] : null;

      if (!post && resolvedUcid) {
        post = findPostInChannelCache(resolvedUcid, postId);
        if (!post) {
          const communityUrl = `${config.invapi}/channels/${encodeURIComponent(resolvedUcid)}/community?hl=en-US&g=${serverGeneration}`;
          const communityRes = await fetchJsonWithTimeout(communityUrl, requestEpoch, 6000);
          const communityPosts = communityRes?.data?.comments;
          if (Array.isArray(communityPosts)) {
            post = communityPosts.find((item) => item && item.commentId === postId) || null;
          }
        }
      }

      const fetchComments = async () => {
        if (!resolvedUcid) return null;
        const cKey = `postcomments:${postId}:${resolvedUcid}:${sort_by}:${continuation}`;
        return getOrFetchPostCached(
          cKey,
          requestEpoch,
          async () => {
            const url = `${config.invapi}/post/${encodeURIComponent(postId)}/comments?ucid=${encodeURIComponent(resolvedUcid)}&sort_by=${encodeURIComponent(sort_by)}${continuationParam}&hl=en-US&g=${serverGeneration}`;
            const result = await fetchJsonWithTimeout(url, requestEpoch, 8000);
            if (!result.data) return null;
            return result.data;
          },
          (d) => Boolean(d && !d.error && Array.isArray(d.comments))
        );
      };

      const fetchRepliesForNoJs = async () => {
        if (!resolvedUcid || !replyTo || !replyContinuation) return null;
        const rKey = `postcomments:${postId}:${resolvedUcid}:${sort_by}:${replyContinuation}`;
        return getOrFetchPostCached(
          rKey,
          requestEpoch,
          async () => {
            const url = `${config.invapi}/post/${encodeURIComponent(postId)}/comments?ucid=${encodeURIComponent(resolvedUcid)}&continuation=${encodeURIComponent(replyContinuation)}&hl=en-US&g=${serverGeneration}`;
            const result = await fetchJsonWithTimeout(url, requestEpoch, 8000);
            if (!result.data) return null;
            return result.data;
          },
          (d) => Boolean(d && !d.error && Array.isArray(d.comments))
        );
      };

      const fetchChannelInfo = async () => {
        if (!resolvedUcid) return null;
        const cachedChannel = channelCache.get(`base:${resolvedUcid}`);
        if (cachedChannel && Date.now() - cachedChannel.timestamp < CACHE_TTL && cachedChannel.data?.cinv) {
          return cachedChannel.data.cinv;
        }
        const url = `${config.invapi}/channels/${encodeURIComponent(resolvedUcid)}/?hl=en-US&g=${serverGeneration}`;
        const result = await fetchJsonWithTimeout(url, requestEpoch, 5000);
        if (result.ok && result.data && !result.data.error) {
          return result.data;
        }
        return null;
      };

      const [commentsData, replyThreadData, cinv] = await Promise.all([
        fetchComments(),
        fetchRepliesForNoJs(),
        fetchChannelInfo(),
      ]);
      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      if (!post && !commentsData) {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isMobile: req.useragent?.isMobile,
        });
      }

      const postError = !post
        ? (postData?.error || "Could not get full post details.")
        : "";

      const viewModel = buildPostViewModel({
        postId,
        resolvedUcid,
        post,
        commentsData,
        cinv,
        sort_by,
        continuation,
        requestedPhoto,
        isPhotoRoute,
        replyTo,
        replyContinuation,
        replyThreadData,
        mediaProxyUrl: media_proxy,
      });

      return renderTemplate(res, req, "post.ejs", {
        ...viewModel,
        postData,
        isMobile: req.useragent?.isMobile,
        embedchannelsubsfeed: req.query.embedchannelsubsfeed,
        postError,
      });
    } catch (error) {
      if (error?.message === "REQUEST_DROPPED") {
        return res.status(499).send("Request cancelled by server.");
      }
      res.status(500);
      const fallbackModel = buildPostViewModel({
        postId,
        resolvedUcid: ucid,
        post: null,
        commentsData: { comments: [] },
        cinv: null,
        sort_by,
        continuation,
        requestedPhoto,
        isPhotoRoute,
        replyTo,
        replyContinuation,
        replyThreadData: null,
        mediaProxyUrl: media_proxy,
      });
      return renderTemplate(res, req, "post.ejs", {
        ...fallbackModel,
        postData: null,
        isMobile: req.useragent?.isMobile,
        embedchannelsubsfeed: req.query.embedchannelsubsfeed,
        postError: "Could not load this post right now.",
      });
    }
  }

  app.get(["/post", "/posts"], (req, res) => {
    const id = extractPostId(
      req.query.id || req.query.postId || req.query.commentId || req.query.commentID || ""
    );
    if (!id) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }
    const qs = new URLSearchParams(req.query);
    qs.delete("id");
    qs.delete("postId");
    qs.delete("commentId");
    qs.delete("commentID");
    const qStr = qs.toString();
    return res.redirect(`/post/${encodeURIComponent(id)}${qStr ? `?${qStr}` : ""}`);
  });

  app.get("/posts/:id", (req, res) => {
    const qIndex = req.originalUrl.indexOf("?");
    const suffix = qIndex >= 0 ? req.originalUrl.slice(qIndex) : "";
    return res.redirect(`/post/${encodeURIComponent(req.params.id)}${suffix}`);
  });

  app.get("/post/:id/photo/:photoIndex", (req, res) => {
    const photoNum = parseInt(req.params.photoIndex, 10);
    if (Number.isNaN(photoNum) || photoNum < 1) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }
    return handlePostPage(req, res, photoNum, true);
  });

  app.get("/post/:id/:photo", (req, res) => {
    const match = String(req.params.photo || "").match(/^photo(\d+)$/i);
    if (!match) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }
    const photoNum = parseInt(match[1], 10);
    if (Number.isNaN(photoNum) || photoNum < 1) {
      res.status(404);
      return renderTemplate(res, req, "404.ejs", {
        isMobile: req.useragent?.isMobile,
      });
    }
    return handlePostPage(req, res, photoNum, true);
  });

  app.get("/post/:id", (req, res) => {
    return handlePostPage(req, res, 1, false);
  });

  app.get("/api/post-comments", async (req, res) => {
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const nowTime = Date.now();
    const requestEpoch = currentEpoch;
    const userRateInfo = rateLimitCache.get(ip) || { count: 0, firstRequest: nowTime };

    if (nowTime - userRateInfo.firstRequest > RATE_LIMIT_WINDOW) {
      userRateInfo.count = 1;
      userRateInfo.firstRequest = nowTime;
    } else {
      userRateInfo.count++;
      if (userRateInfo.count > MAX_REQUESTS_PER_WINDOW) {
        return res.status(429).json({ error: "Too Many Requests" });
      }
    }
    rateLimitCache.set(ip, userRateInfo);

    const postId = extractPostId(
      req.query.id || req.query.postId || req.query.commentId || req.query.commentID || ""
    );
    let ucid = typeof req.query.ucid === "string" ? req.query.ucid.trim() : "";
    const rawSort = typeof req.query.sort_by === "string" ? req.query.sort_by.trim().toLowerCase() : "top";
    const sort_by = rawSort === "new" || rawSort === "newest" ? "new" : "top";
    const continuation = typeof req.query.continuation === "string" ? req.query.continuation : "";
    const continuationParam = continuation ? `&continuation=${encodeURIComponent(continuation)}` : "";

    if (!postId) {
      return res.status(400).json({ error: "Missing post id" });
    }

    try {
      if (!ucid) {
        ucid = await resolveUcidForPost(postId, "", requestEpoch);
      }

      if (!ucid) {
        return res.status(400).json({ error: "Missing channel ucid" });
      }

      const cKey = `postcomments:${postId}:${ucid}:${sort_by}:${continuation}`;
      const commentsData = await getOrFetchPostCached(
        cKey,
        requestEpoch,
        async () => {
          const url = `${config.invapi}/post/${encodeURIComponent(postId)}/comments?ucid=${encodeURIComponent(ucid)}&sort_by=${encodeURIComponent(sort_by)}${continuationParam}&hl=en-US&g=${serverGeneration}`;
          const result = await fetchJsonWithTimeout(url, requestEpoch, 8000);
          return result.data || null;
        },
        (d) => Boolean(d && !d.error && Array.isArray(d.comments))
      );

      if (currentEpoch !== requestEpoch) throw new Error("REQUEST_DROPPED");

      if (!commentsData || commentsData.error) {
        return res.status(502).json({ error: commentsData?.error || "Failed to load post comments" });
      }

      const formattedComments = Array.isArray(commentsData.comments)
        ? commentsData.comments.map((comment) => ({
            ...comment,
            contentHtml: comment.contentHtml ? channelurlfixer(comment.contentHtml) : comment.contentHtml,
            likeCountFormatted: formatCount(comment.likeCount),
            replyCountFormatted: comment.replies?.replyCount !== undefined
              ? formatCount(comment.replies.replyCount)
              : "0",
          }))
        : [];

      return res.json({
        ...commentsData,
        postId,
        ucid,
        comments: formattedComments,
      });
    } catch (error) {
      if (error?.message === "REQUEST_DROPPED") {
        return res.status(499).json({ error: "Request cancelled by server." });
      }
      return res.status(500).json({ error: "Internal server error" });
    }
  });
};