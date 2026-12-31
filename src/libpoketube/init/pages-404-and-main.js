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

const http = require("node:https");
const ping = require("ping");
const config = require("../../../config.json");

const sha384 = modules.hash;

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
    const url = `${invapiBase}/resolveurl?url=${encodeURIComponent(targetUrl)}`;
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

async function resolveChannelHandle(rawHandle, cfg = config) {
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

/* THE splash texts! */
const splash = [
  "Woke!", "Wruff 𐂯!", "Sunrise, Parabellum", "Gay gay homosexaul gay!", "7x7=49!", "free Palestine!", "follow the bees!", "breaking free!", "an understanding!", "marching upstream!", "infinite-sized wings", "savior!", "mmm...bucket!", "nudge is cute!", "squish the nudge!", "single moms in your area!", "macig!", "fire!", "earth!", "5 billion years left!", "puppy-made!", "west asia not middle east!", "aaaaaaaaaaa", "welcome nudge!", "free software!", "No Glacier Agency!", "queer!", "doesnt track u!", "bad bunny baby!", "who is this?", "PORTO RICO!", "if young metro..", "doug!", "dougdougdoug", "BALD!", "has hair!", "sexy!", "has privacy!", "HOSTED IN EU!", "mamacita!", "a drag path..", "trans-aids-Libtard-Ukraine software!", "im... stuff!", "frick capitalism!", "still calling it twitter btw!", "boop!", "no way!", "traaaa rightssss!", "XD!", "nya!", "say gex!", "ur valid :3", "gay space communism!", "has nothing to with pokemon!", "A house of gold :3", "doesnt have slop!", "no web3!", "keemstar is a bald ___!", "No One calls it 'X'! ", "Eat the rich!", "Does Not include Nazis!", "also try piped!", "not alt-right!", "coke zero > coke classic!", "poke & chill!", "can play HD!", "also try invidious!", "rms <3!", "du hast", "can u belive no one bought this?", "reee", "1.000.000€!", "pika!", "fsf.org", "ssfffssfssfffaassssfsdf!", "𝓯𝓻𝓮𝓪𝓴𝔂poke", "they not like us!", "to pimp a butterfly!", "king kunta!", "HUMBLE.", "can you save my hds?", "sahlo folina!", "we come for you!", "no chances!", "dema dont control us!", "i see your problem is, your proctologist", "got both hands on your shoulder", "while ur bottomless!", "you should bounce bounce bounce man!", "its lavish!", "im vibin, vibin!", "i would swim the paladin strait", "hello clancy!", "NO NOT ME,ITS FOR A FRIEND", "im fairly local!", "i dont wanna go like this!", "east is up!", "not done, josh dun!", "your the judge, oh no!", "I dont wanna backslide", "welcome back to trench!", "sai is propaganda!", " •|i|• Ø i+! ].[", "stay alive! |-/", "the few, the proud, the Emotional!", "ill morph into someone else", "still alive", "follow the torches", "i created this world!", "to feel some control!", "destory it if i want!", "o7 keons", "at least let me clean my room", "100+ stars on gh!", "let the vibe slide over me!", "sip a capri sun like its don peregon", "i love you alot!", "BREACH OUT SEPT 12!", "now even gayer!", "its joever..", "lesbiam,,,", "poke!!!", "discord!", "women are pretty!", "men are handsome!", "enbys are cute!", "you are cute :3", "read if cute!", "this shit awesome!", "ur pawsome!", "i check the doors!", "chcek the windows and", "pull the blinds..", "RAWFEAR", "putting on a drum show!", "welcome to breach!", "i been this way...", "i want to change...", "FEDHKDHDGBK!", "100% meow!", "meows at u", "hai i am gay", "yay, GEX!", "say gex..,,", "wha if we um erm", "awesome screen!", "awesome camera!", "long lasting battery life", "stallmansupport.org!!!", "does include nya~!!!", "actually stable-ish! :3", "hello claude!", "its closedAI!", "family-friendly!", "sexy!", "mmmm...lave!", "slopy style!", "soft paws :3c", "minecraft is good!", "woo, MCWIKI!", "coded with paws!", "0 vibecoding slop!", "its time for some!", "action!", "hamburger!", "mm...get fatter!", "No Age Verification!", "19 is a number!", "since 2021!", "deja vu!", "deja vu!", "give me action!", "eeO!", "coca cola", "stop asian hate!", "black lives matter!", "made in asia!", "juetıfdgt4uedfuhjtrjdguj!", "poly!", "has vpn!", "mmmm,,, monke!", "FUCK NAZIS!", "political!", "attractive!", "does not include personal info!", "antigravity!", "i dont like vector!", "minecraft, the game.", "awa", "no ai slop!", "we left all the pain behind!", "all the love <3", "bye deltacord!", "we dont have to worry!","wounds get healed with time", "actually looks good!", "dont sue us!", "legal!", "fast!", "i dont know.", "#freemerl!", "woo, Dougcord!", "For nerds, By Nerds!", "pedophilia is bad!", "not pro-elon!", "is it slop?", "you find lost media!", "its problematic medias...", "get loose now!", "six seven!", "proudly anti-racist!", "pro-immigrant!", "boom baam!", "who was in paris?", "educate your friends!", "its the new stuff!", "has DDOS protection!", "new flavour!", "the midas touch!", "been so much!", "boo!", "7.8/10 too much water!", "not disliked!", "geeet dunked on!", "NO NSFW!", "NOT on beta!", "the blub is real!", "blub.", "javascript!", "This message will never appear on the splash screen, isn't that weird?", "get get get down!", "on-topic", "chatting!", "mmm..buckets!", "follow the train!", "ah shit...", "beep boop", "boop beep", "wee snaw", "snaw wee", "snaw wee??? you fool..", "POC rights!", "Queer rights!"
];

function getJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function getRandomSplash() {
  let selectedSplash;
  do {
    selectedSplash = splash[Math.floor(Math.random() * splash.length)];
  } while (selectedSplash === "This message will never appear on the splash screen, isn't that weird?");
  return selectedSplash;
}

module.exports = function (app, config, renderTemplate) {
  app.get("/app", async function (req, res) {
    const isMobile = req.useragent?.isMobile;

    if (!isMobile) {
      const searchQuery = req.query.mobilesearch || req.query.query || req.query.q;
      if (searchQuery) {
        return res.redirect("/search?q=" + encodeURIComponent(searchQuery));
      }
      return res.redirect("/search");
    }

    if (isMobile && !req.query.mobilesearch) {
      return res.redirect("/search");
    }

    const t = [];
    const p = "";
    let j = { results: [], meta: {} };

    const date = typeof req.query.date === "string" ? req.query.date : "";
    const type = typeof req.query.type === "string" && req.query.type ? req.query.type : "all";
    const duration = typeof req.query.duration === "string" ? req.query.duration : "";
    const sort = typeof req.query.sort === "string" ? req.query.sort : "";

    const normalizeSearchData = (data) => {
      if (!data) return { results: [] };
      if (Array.isArray(data)) return { results: data };
      if (Array.isArray(data.results))
        return { results: data.results, meta: data.meta || {} };
      if (Array.isArray(data.items))
        return { results: data.items, meta: data.meta || {} };
      if (Array.isArray(data.videos))
        return { results: data.videos, meta: data.meta || {} };
      return { results: [], meta: { note: "unrecognized search payload shape" } };
    };

    try {
      const query =
        (typeof req.query.mobilesearch === "string" &&
          req.query.mobilesearch.trim()) ||
        (typeof req.query.query === "string" && req.query.query.trim()) ||
        (typeof req.query.q === "string" && req.query.q.trim()) ||
        "";

      const continuation = (req.query.continuation ?? "1").toString();

      if (query) {
        const searchUrl = `${config.invapi}/search?q=${encodeURIComponent(
          query
        )}&page=${encodeURIComponent(continuation)}&date=${encodeURIComponent(
          date
        )}&type=${encodeURIComponent(type)}&duration=${encodeURIComponent(
          duration
        )}&sort=${encodeURIComponent(sort)}&hl=EN-GB`;

        const r = await fetch(searchUrl, {
          headers: { "User-Agent": config.useragent },
        });

        if (!r.ok) {
          j = {
            results: [],
            error: true,
            meta: { status: r.status, statusText: r.statusText, url: searchUrl },
          };
          console.error("[mobilesearch] HTTP error", j.meta);
        } else {
          const ct = r.headers.get("content-type") || "";
          let data;

          if (ct.includes("application/json")) {
            data = await r.json();
          } else {
            const txt = await r.text();
            data = getJson(txt);
          }

          j = normalizeSearchData(data);
        }
      } else {
        j = { results: [], error: true, meta: { reason: "missing query" } };
        console.warn(
          "[mobilesearch] Missing query parameter (mobilesearch/q/query)"
        );
      }

      j.meta = { ...(j.meta || {}), continuation };
    } catch (err) {
      j = {
        results: [],
        error: true,
        meta: {
          reason: "exception",
          message: String(err?.message || err),
        },
      };
      console.error("[mobilesearch] Exception:", err);
    }

    renderTemplate(res, req, "discover.ejs", {
      tab: req.query.tab,
      isMobile: req.useragent.isMobile,
      media_proxy_url: config.media_proxy,
      p,
      mobilesearch: req.query.mobilesearch,
      q: req.query.q,
      inv: t,
      turntomins,
      continuation: req.query.continuation,
      date,
      type,
      duration,
      sort,
      j,
    });
  });

  app.get(["/", "/:v", "/:v/*splat"], async function (req, res) {
    const uaos = req.useragent.os;
    const random = getRandomSplash();
    const browser = req.useragent.browser;
    const isOldWindows = (uaos === "Windows 7" || uaos === "Windows 8") && browser === "Firefox";
    const proxyurl = config.p_url;

    const secure = ["poketube.fun", "localhost"].includes(req.hostname);
    const verify = ["poketube.fun", "poke.ashley0143.xyz", "localhost"].includes(
      req.hostname
    );

    const officialHost = "poketube.fun";
    const officialApiHost = "invid-api.poketube.fun";

    let apiHostname = "";

    try {
      apiHostname = new URL(config.invapi).hostname;
    } catch {
      apiHostname = config.invapi;
    }

    if (req.hostname !== officialHost && apiHostname === officialApiHost) {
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
              <h1>You can't use poke without changing the API</h1>

              <p>
                This custom instance is currently configured to use the default Poke API endpoint.
              </p>

              <p>
                YouTube aggressively rate-limits traffic and blocks IP addresses fast when too many video requests come from a single server. When multiple instances share the same public backend, the server's IP gets flagged and throttled almost immediately, breaking video playback for everyone. To use this instance, a dedicated Invidious backend is required.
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

    const rendermainpage = () => {
      // Check if skiplandingpage query exists AND is not something like 0/false/no/off
      const shouldSkip = ("skiplandingpage" in req.query) && !["0", "false", "no", "off"].includes(String(req.query.skiplandingpage).toLowerCase());

      // If skiplandingpage is set OR user is on mobile redirect to /app
      return (shouldSkip || req.useragent.isMobile) ? res.redirect("/app") : renderTemplate(res, req, "landing.ejs", {
        secure,
        embedtype: req.query.embedtype,
        banner: config.banner,
        DisablePokeChan: req.query.DisablePokeChan,
        verify,
        isOldWindows,
        proxyurl,
        random,
      });
    };

    if (req.params.v && req.params.v.startsWith("@")) {
      const rawSplat = req.params.splat;
      const splatSegments = Array.isArray(rawSplat)
        ? rawSplat.filter(Boolean)
        : typeof rawSplat === "string" && rawSplat
          ? rawSplat.split("/").filter(Boolean)
          : [];

      const supportedTabs = new Set([
        "videos",
        "video",
        "home",
        "shorts",
        "short",
        "playlists",
        "playlist",
        "releases",
        "release",
        "live",
        "streams",
        "stream",
        "community",
        "posts",
        "post",
        "about",
      ]);

      if (
        splatSegments.length > 1 ||
        (splatSegments.length === 1 && !supportedTabs.has(splatSegments[0].toLowerCase()))
      ) {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isOldWindows,
          isMobile: req.useragent?.isMobile,
          random,
        });
      }

      let handleParam = req.params.v;
      if (handleParam.endsWith("@youtube.com")) {
        handleParam = handleParam.slice(0, -12);
      } else if (handleParam.endsWith("@poketube.fun")) {
        handleParam = handleParam.slice(0, -13);
      }
      handleParam = handleParam.trim();

      const resolvedChannelId = await resolveChannelHandle(handleParam, config);
      if (!resolvedChannelId) {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isOldWindows,
          isMobile: req.useragent?.isMobile,
          random,
        });
      }

      const redirectParams = new URLSearchParams();
      redirectParams.set("id", resolvedChannelId);

      if (splatSegments.length === 1) {
        redirectParams.set("tab", splatSegments[0].toLowerCase());
      }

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

    // Check if the route has a "v" parameter AND make sure it only contains letters/numbers
    if (req.params.v && /[a-zA-Z0-9]+/.test(req.params.v)) {
      const isvld = await core.isvalidvideo(req.params.v);
      if (isvld && req.params.v.length >= 10) {
        return res.redirect(`/watch?v=${req.params.v}`);
      } else {
        res.status(404);
        return renderTemplate(res, req, "404.ejs", {
          isOldWindows,
          isMobile: req.useragent?.isMobile,
          random,
        });
      }
    }

    return rendermainpage();
  });
};