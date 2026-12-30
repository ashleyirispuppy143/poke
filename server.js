/*
   Poke is a Free/Libre YouTube front-end. This is our main file.

   Copyright (C) 2021-2026 Poke (https://codeberg.org/ashleyirispuppy/poke)

   This program is free software: you can redistribute it and/or modify
   it under the terms of the GNU General Public License as published by
   the Free Software Foundation, either version 3 of the License, or
   (at your option) any later version.

   This program is distributed in the hope that it will be useful,
   but WITHOUT ANY WARRANTY; without even the implied warranty of
   MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
   GNU General Public License for more details.

   You should have received a copy of the GNU General Public License
   along with this program. If not, see https://www.gnu.org/licenses/.
*/

const cluster = require("node:cluster");
const os = require("node:os");
const fsRoot = require("node:fs");
const path = require("node:path");
const cryptoRoot = require("node:crypto");

function parsePositiveInteger(value, fallbackValue) {
  const parsedValue = Number.parseInt(String(value || "").trim(), 10);
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) return fallbackValue;
  return parsedValue;
}

function parsePositiveNumber(value, fallbackValue) {
  const parsedValue = Number.parseFloat(String(value || "").trim());
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) return fallbackValue;
  return parsedValue;
}

function parseBooleanOff(value) {
  return /^(0|false|no|off)$/i.test(String(value || "").trim());
}

function parseBooleanOn(value) {
  return /^(1|true|yes|on)$/i.test(String(value || "").trim());
}

function readTextFileQuietly(filePath) {
  try {
    return fsRoot.readFileSync(filePath, "utf8").trim();
  } catch {
    return "";
  }
}

function loadSharedAltchaSecret(explicitConfig) {
  let configured =
    (typeof explicitConfig?.altchaSecret === "string" ? explicitConfig.altchaSecret : "") ||
    process.env.ALTCHA_HMAC_SECRET ||
    "";

  if (!configured.trim() && !explicitConfig) {
    try {
      const parsedCfg = JSON.parse(
        fsRoot.readFileSync(path.join(process.cwd(), "config.json"), "utf8")
      );
      if (typeof parsedCfg?.altchaSecret === "string") {
        configured = parsedCfg.altchaSecret;
      }
    } catch {}
  }

  if (configured && configured.trim()) {
    return configured.trim();
  }

  const secretPath = path.join(process.cwd(), ".altcha-secret");
  try {
    if (fsRoot.existsSync(secretPath)) {
      const existing = fsRoot.readFileSync(secretPath, "utf8").trim();
      if (existing.length >= 32) return existing;
    }
  } catch {}

  const generated = cryptoRoot.randomBytes(32).toString("hex");
  const tmpPath = `${secretPath}.${process.pid}.${cryptoRoot.randomBytes(4).toString("hex")}.tmp`;

  try {
    fsRoot.writeFileSync(tmpPath, `${generated}\n`, { encoding: "utf8", mode: 0o600 });
    try {
      fsRoot.linkSync(tmpPath, secretPath);
      try {
        fsRoot.unlinkSync(tmpPath);
      } catch {}
      return generated;
    } catch (linkError) {
      try {
        fsRoot.unlinkSync(tmpPath);
      } catch {}
      if (linkError && linkError.code === "EEXIST") {
        try {
          const existing = fsRoot.readFileSync(secretPath, "utf8").trim();
          if (existing.length >= 32) return existing;
        } catch {}
      }
    }
  } catch {}

  try {
    fsRoot.writeFileSync(secretPath, `${generated}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx"
    });
    return generated;
  } catch (writeError) {
    if (writeError && writeError.code === "EEXIST") {
      try {
        const existing = fsRoot.readFileSync(secretPath, "utf8").trim();
        if (existing.length >= 32) return existing;
      } catch {}
    }
  }

  return generated;
}

function getAvailableParallelism() {
  try {
    return Math.max(1, os.availableParallelism());
  } catch {
    return 1;
  }
}

function getCgroupCpuQuota() {
  const cpuMax = readTextFileQuietly("/sys/fs/cgroup/cpu.max");
  if (cpuMax) {
    const parts = cpuMax.split(/\s+/);
    if (parts.length >= 2 && parts[0] !== "max") {
      const quota = Number(parts[0]);
      const period = Number(parts[1]);
      if (Number.isFinite(quota) && Number.isFinite(period) && quota > 0 && period > 0) {
        return quota / period;
      }
    }
  }

  const quotaText = readTextFileQuietly("/sys/fs/cgroup/cpu/cpu.cfs_quota_us");
  const periodText = readTextFileQuietly("/sys/fs/cgroup/cpu/cpu.cfs_period_us");
  const quota = Number(quotaText);
  const period = Number(periodText);

  if (Number.isFinite(quota) && Number.isFinite(period) && quota > 0 && period > 0) {
    return quota / period;
  }

  return 0;
}

function getEffectiveParallelism() {
  const availableParallelism = getAvailableParallelism();
  const cgroupCpuQuota = getCgroupCpuQuota();

  if (cgroupCpuQuota > 0) {
    return Math.max(1, Math.floor(Math.min(availableParallelism, cgroupCpuQuota)));
  }

  return Math.max(1, availableParallelism);
}

function getGlobalCpuSnapshot() {
  const cpuList = os.cpus();
  let idle = 0;
  let total = 0;

  for (let index = 0; index < cpuList.length; index++) {
    const times = cpuList[index].times;
    idle += times.idle;
    total += times.user + times.nice + times.sys + times.irq + times.idle;
  }

  return { idle, total };
}

function calculateGlobalCpuPercent(previousSnapshot, currentSnapshot) {
  const idleDifference = currentSnapshot.idle - previousSnapshot.idle;
  const totalDifference = currentSnapshot.total - previousSnapshot.total;

  if (!Number.isFinite(totalDifference) || totalDifference <= 0) return 0;

  const cpuPercent = 100 - (100 * idleDifference / totalDifference);
  return Math.max(0, Math.min(100, cpuPercent));
}

function roundNumber(value, digits) {
  if (!Number.isFinite(value)) return 0;
  const multiplier = 10 ** (digits || 0);
  return Math.round(value * multiplier) / multiplier;
}

function isMediaProxyPathname(pathname) {
  return (
    pathname === "/avatars" ||
    pathname.startsWith("/avatars/") ||
    pathname.startsWith("/vi/") ||
    pathname.startsWith("/ggpht/") ||
    pathname.startsWith("/sb/") ||
    pathname.startsWith("/storyboard") ||
    pathname.startsWith("/videoplayback")
  );
}

const SHIELD_HOT_THRESHOLDS = {
  warm: { normalRps: 15, mediaRps: 80, ttlMs: 60000 },
  stressed: { normalRps: 8, mediaRps: 45, ttlMs: 90000 },
  critical: { normalRps: 4, mediaRps: 25, ttlMs: 120000 }
};

const SHIELD_MAX_PROTECTED_PATHS = 500;
const SHIELD_MAX_IP_BANS = 50000;
const SHIELD_MAX_USED_CHALLENGES = 50000;
const SHIELD_STRIKE_RESET_MS = 30 * 60 * 1000;

const effectiveParallelism = getEffectiveParallelism();
const minDesiredWorkers = Math.max(1, Math.min(3, effectiveParallelism));
const maxAllowedWorkers = Math.max(1, Math.min(6, effectiveParallelism));

let desiredWorkerCount = Math.max(
  minDesiredWorkers,
  Math.min(
    maxAllowedWorkers,
    parsePositiveInteger(process.env.POKE_WORKERS || process.env.WEB_CONCURRENCY, minDesiredWorkers)
  )
);
const enableCluster = maxAllowedWorkers >= 2 && !parseBooleanOff(process.env.POKE_CLUSTER);

const hostCpuTargetPercent = parsePositiveNumber(process.env.POKE_HOST_CPU_TARGET, 62);
const hostCpuSoftLimitPercent = parsePositiveNumber(process.env.POKE_HOST_CPU_SOFT_LIMIT, 70);
const hostCpuHardLimitPercent = parsePositiveNumber(process.env.POKE_HOST_CPU_HARD_LIMIT, 82);
const hostCpuPanicLimitPercent = parsePositiveNumber(process.env.POKE_HOST_CPU_PANIC_LIMIT, 92);

const workerCpuSoftLimitPercent = parsePositiveNumber(process.env.POKE_WORKER_CPU_SOFT_LIMIT, 78);
const workerCpuHardLimitPercent = parsePositiveNumber(process.env.POKE_WORKER_CPU_HARD_LIMIT, 90);
const workerCpuSustainedMs = parsePositiveInteger(process.env.POKE_WORKER_CPU_SUSTAINED_MS, 45000);
const workerPressureLogCooldownMs = parsePositiveInteger(process.env.POKE_WORKER_PRESSURE_LOG_COOLDOWN_MS, 60000);
const workerGracefulTimeoutMs = parsePositiveInteger(process.env.POKE_WORKER_GRACEFUL_TIMEOUT_MS, 10000);

const logPrefix = enableCluster
  ? (cluster.isPrimary ? "[Primary]" : `[Worker ${cluster.worker.id}]`)
  : "[Server]";

let isBooting = true;
setTimeout(() => {
  isBooting = false;
}, 10000).unref();

["log", "info"].forEach((methodName) => {
  const originalMethod = console[methodName];
  console[methodName] = (...args) => {
    if (enableCluster && cluster.isWorker && cluster.worker.id !== 1 && isBooting) return;
    originalMethod(logPrefix, ...args);
  };
});

["error", "warn"].forEach((methodName) => {
  const originalMethod = console[methodName];
  console[methodName] = (...args) => originalMethod(logPrefix, ...args);
});

function getGlobalCpu() {
  return getGlobalCpuSnapshot();
}

if (enableCluster && cluster.isPrimary) {
  if (cluster.SCHED_RR) {
    cluster.schedulingPolicy = cluster.SCHED_RR;
  }

  loadSharedAltchaSecret(null);

  console.log(`Booting manager on PID ${process.pid}`);
  console.log(`Detected ${getAvailableParallelism()} available threads, ${effectiveParallelism} effective parallel slots.`);
  console.log(`Auto-scaler active: Starting with ${desiredWorkerCount} workers (Min: ${minDesiredWorkers}, Max: ${maxAllowedWorkers}).`);
  console.log(`CPU policy: host target=${hostCpuTargetPercent}%, soft=${hostCpuSoftLimitPercent}%, hard=${hostCpuHardLimitPercent}%, panic=${hostCpuPanicLimitPercent}%.`);
  console.log(`Worker policy: soft=${workerCpuSoftLimitPercent}%, hard=${workerCpuHardLimitPercent}%, sustained=${workerCpuSustainedMs}ms. Workers are throttled, not recycled, during CPU pressure.`);

  const clusterStats = {
    workers: {},
    primary: {
      pid: process.pid,
      desiredWorkerCount,
      effectiveParallelism,
      availableParallelism: getAvailableParallelism(),
      cgroupCpuQuota: getCgroupCpuQuota(),
      pressureLogCooldownMs: workerPressureLogCooldownMs,
      hostCpuTargetPercent,
      hostCpuSoftLimitPercent,
      hostCpuHardLimitPercent,
      hostCpuPanicLimitPercent
    },
    shield: {
      loadLevel: "healthy",
      protectedPaths: [],
      activeCaptchaBans: 0,
      activeHardBans: 0
    }
  };

  const workerStateById = new Map();
  const drainingWorkerIds = new Set();
  const workerRouteSnapshots = new Map();
  const clusterProtectedPaths = new Map();
  const clusterIpBans = new Map();
  const clusterUsedChallenges = new Map();
  let lastPressureLogAt = 0;
  let lastPrimaryCpuSnapshot = getGlobalCpuSnapshot();
  let primaryHostCpuPercent = 0;
  let shieldSweepCounter = 0;

  let lastScaleAt = Date.now();
  const scaleCooldownMs = 15000;

  function getLiveWorkers() {
    return Object.values(cluster.workers || {}).filter(Boolean);
  }

  function getNonDrainingWorkers() {
    return getLiveWorkers().filter((worker) => !drainingWorkerIds.has(worker.id));
  }

  function sendToWorker(worker, message) {
    if (!worker || !worker.isConnected()) return false;

    try {
      worker.send(message);
      return true;
    } catch {
      return false;
    }
  }

  function broadcastToWorkers(message, excludeWorkerId) {
    for (const worker of getLiveWorkers()) {
      if (excludeWorkerId !== undefined && worker.id === excludeWorkerId) continue;
      sendToWorker(worker, message);
    }
  }

  function serializeProtectedPaths(now) {
    const list = [];
    for (const [routePath, entry] of clusterProtectedPaths) {
      if (entry.expiresAt <= now) {
        clusterProtectedPaths.delete(routePath);
        continue;
      }
      list.push({
        path: routePath,
        expiresAt: entry.expiresAt,
        rps: roundNumber(entry.rps, 2),
        reason: entry.reason
      });
    }
    return list;
  }

  function countClusterBans(now) {
    let activeCaptchaBans = 0;
    let activeHardBans = 0;
    for (const ban of clusterIpBans.values()) {
      if (ban.mode === "hard" && ban.expiresAt > now) {
        activeHardBans++;
      } else if (
        (ban.mode === "captcha" && ban.expiresAt > now) ||
        (ban.mode === "hard" && ban.expiresAt <= now && ban.captchaRequiredAfterHardUntil > now)
      ) {
        activeCaptchaBans++;
      }
    }
    return { activeCaptchaBans, activeHardBans };
  }

  function sweepClusterShieldMaps(now) {
    for (const [sig, exp] of clusterUsedChallenges) {
      if (exp <= now) clusterUsedChallenges.delete(sig);
    }
    for (const [key, ban] of clusterIpBans) {
      const hardDone = ban.mode !== "hard" || ban.expiresAt <= now;
      const postHardDone = (ban.captchaRequiredAfterHardUntil || 0) <= now;
      const captchaDone = ban.mode !== "captcha" || ban.expiresAt <= now;
      const strikeExpired = now - (ban.lastStrikeAt || 0) > SHIELD_STRIKE_RESET_MS;
      if (hardDone && postHardDone && captchaDone && strikeExpired) {
        clusterIpBans.delete(key);
      }
    }
  }

  function upsertClusterProtectedPath(routePath, expiresAt, rps, reason) {
    const existing = clusterProtectedPaths.get(routePath);
    if (existing) {
      existing.expiresAt = Math.max(existing.expiresAt, expiresAt);
      existing.rps = Math.max(existing.rps, rps || 0);
      existing.reason = reason || existing.reason;
      return;
    }
    if (clusterProtectedPaths.size >= SHIELD_MAX_PROTECTED_PATHS) {
      const oldestKey = clusterProtectedPaths.keys().next().value;
      if (oldestKey !== undefined) clusterProtectedPaths.delete(oldestKey);
    }
    clusterProtectedPaths.set(routePath, {
      expiresAt,
      rps: rps || 0,
      reason: reason || "heavy-load-hot-path"
    });
  }

  function mergeClusterIpBan(incoming) {
    if (!incoming || typeof incoming.key !== "string" || !incoming.key) return null;
    const now = Date.now();
    const existing = clusterIpBans.get(incoming.key);

    if (!existing) {
      if (clusterIpBans.size >= SHIELD_MAX_IP_BANS) {
        sweepClusterShieldMaps(now);
        while (clusterIpBans.size >= SHIELD_MAX_IP_BANS) {
          const oldestKey = clusterIpBans.keys().next().value;
          if (oldestKey === undefined) break;
          clusterIpBans.delete(oldestKey);
        }
      }
      const record = {
        key: incoming.key,
        mode: incoming.mode === "hard" ? "hard" : "captcha",
        bannedAt: Number(incoming.bannedAt) || now,
        expiresAt: Number(incoming.expiresAt) || now,
        captchaRequiredAfterHardUntil: Number(incoming.captchaRequiredAfterHardUntil) || 0,
        invalidBeforeMs: Number(incoming.invalidBeforeMs) || now + 1,
        strikes: Number(incoming.strikes) || 1,
        lastStrikeAt: Number(incoming.lastStrikeAt) || now,
        reason: String(incoming.reason || "flood")
      };
      clusterIpBans.set(incoming.key, record);
      return record;
    }

    const existingHardActive = existing.mode === "hard" && existing.expiresAt > now;
    const incomingHard = incoming.mode === "hard";

    if (incomingHard || existingHardActive) {
      existing.mode = "hard";
      existing.expiresAt = Math.max(
        existingHardActive ? existing.expiresAt : 0,
        incomingHard ? Number(incoming.expiresAt) || 0 : 0
      );
      existing.captchaRequiredAfterHardUntil = Math.max(
        existing.captchaRequiredAfterHardUntil || 0,
        Number(incoming.captchaRequiredAfterHardUntil) || 0
      );
    } else {
      existing.mode = "captcha";
      existing.expiresAt = Math.max(existing.expiresAt || 0, Number(incoming.expiresAt) || 0);
    }

    existing.bannedAt = Math.max(existing.bannedAt || 0, Number(incoming.bannedAt) || now);
    existing.invalidBeforeMs = Math.max(
      existing.invalidBeforeMs || 0,
      Number(incoming.invalidBeforeMs) || 0
    );
    existing.strikes = Math.max(existing.strikes || 0, Number(incoming.strikes) || 0);
    existing.lastStrikeAt = Math.max(existing.lastStrikeAt || 0, Number(incoming.lastStrikeAt) || now);
    if (incoming.reason) existing.reason = String(incoming.reason);
    clusterIpBans.delete(incoming.key);
    clusterIpBans.set(incoming.key, existing);
    return existing;
  }

  function applyClusterIpUnban(incoming) {
    if (!incoming || typeof incoming.key !== "string" || !incoming.key) return null;
    const now = Date.now();
    const existing = clusterIpBans.get(incoming.key);
    if (existing && existing.mode === "hard" && existing.expiresAt > now) {
      return null;
    }

    const record = existing || {
      key: incoming.key,
      mode: "cleared",
      bannedAt: 0,
      expiresAt: 0,
      captchaRequiredAfterHardUntil: 0,
      invalidBeforeMs: 0,
      strikes: 0,
      lastStrikeAt: now,
      reason: "solved"
    };

    record.mode = "cleared";
    record.expiresAt = 0;
    record.captchaRequiredAfterHardUntil = 0;
    record.invalidBeforeMs = Math.max(
      record.invalidBeforeMs || 0,
      Number(incoming.invalidBeforeMs) || 0
    );
    record.strikes = Math.max(record.strikes || 0, Number(incoming.strikes) || 0);
    record.lastStrikeAt = Math.max(record.lastStrikeAt || 0, Number(incoming.lastStrikeAt) || now);
    record.reason = "solved";
    clusterIpBans.set(incoming.key, record);
    return {
      key: record.key,
      solvedAt: Number(incoming.solvedAt) || now,
      invalidBeforeMs: record.invalidBeforeMs,
      strikes: record.strikes,
      lastStrikeAt: record.lastStrikeAt
    };
  }

  function sendFullShieldSync(worker) {
    const now = Date.now();
    const activeBans = [];
    for (const ban of clusterIpBans.values()) {
      if (
        (ban.mode === "hard" && (ban.expiresAt > now || ban.captchaRequiredAfterHardUntil > now)) ||
        (ban.mode === "captcha" && ban.expiresAt > now) ||
        (ban.strikes > 0 && now - ban.lastStrikeAt <= SHIELD_STRIKE_RESET_MS)
      ) {
        activeBans.push(ban);
      }
    }
    const usedChallenges = [];
    for (const [signature, expiresAt] of clusterUsedChallenges) {
      if (expiresAt > now) usedChallenges.push([signature, expiresAt]);
    }
    sendToWorker(worker, {
      type: "shield_full_sync",
      data: {
        protectedPaths: serializeProtectedPaths(now),
        ipBans: activeBans,
        usedChallenges
      }
    });
  }

  function forkWorker(reason) {
    const worker = cluster.fork();
    workerStateById.set(worker.id, {
      reason,
      bornAt: Date.now(),
      intentionalExit: false,
      ready: false
    });

    worker.once("listening", () => {
      const state = workerStateById.get(worker.id);
      if (state) state.ready = true;
      sendFullShieldSync(worker);
    });

    return worker;
  }

  function markWorkerForRetirement(worker, reason) {
    if (!worker) return;
    const state = workerStateById.get(worker.id) || {};
    state.intentionalExit = true;
    state.retireReason = reason;
    workerStateById.set(worker.id, state);
    drainingWorkerIds.add(worker.id);
  }

  function disconnectWorkerGracefully(worker, reason) {
    if (!worker) return;

    markWorkerForRetirement(worker, reason);

    if (worker.isConnected()) {
      sendToWorker(worker, {
        type: "graceful_shutdown",
        reason,
        timeoutMs: workerGracefulTimeoutMs
      });

      try {
        worker.disconnect();
      } catch {}
    }

    const killTimer = setTimeout(() => {
      if (!worker.isDead()) {
        console.warn(`Worker ${worker.process.pid} did not exit after ${workerGracefulTimeoutMs}ms. Sending SIGTERM.`);
        try {
          worker.kill("SIGTERM");
        } catch {}
      }
    }, workerGracefulTimeoutMs);

    killTimer.unref();

    worker.once("exit", () => {
      clearTimeout(killTimer);
    });
  }

  function keepDesiredWorkerCount() {
    const nonDrainingWorkers = getNonDrainingWorkers();

    while (nonDrainingWorkers.length < desiredWorkerCount) {
      const worker = forkWorker("capacity-fill");
      nonDrainingWorkers.push(worker);
    }
  }

  function handleWorkerPressure(worker, data) {
    const now = Date.now();
    const processCpuEwma = Number(data?.processCpuPercentEwma) || 0;
    const eventLoopLagMs = Number(data?.eventLoopLagMs || data?.eventLoopP99Ms) || 0;
    const eventLoopUtilization = Number(data?.eventLoopUtilization) || 0;

    if (drainingWorkerIds.has(worker.id)) return;

    clusterStats.workers[worker.id] = {
      ...(clusterStats.workers[worker.id] || {}),
      cpuPressure: {
        processCpuEwma: roundNumber(processCpuEwma, 2),
        eventLoopLagMs: roundNumber(eventLoopLagMs, 2),
        eventLoopUtilization: roundNumber(eventLoopUtilization, 4),
        reportedAt: now
      }
    };

    if (now - lastPressureLogAt < workerPressureLogCooldownMs) return;
    lastPressureLogAt = now;

    console.warn(
      `Worker ${worker.process.pid} reported sustained pressure ` +
      `(cpuEwma=${processCpuEwma.toFixed(1)}%, lag=${eventLoopLagMs.toFixed(1)}ms, elu=${eventLoopUtilization.toFixed(3)}). ` +
      `Keeping the worker alive and letting the resource guard shed heavy/background requests first.`
    );
  }

  for (let workerIndex = 0; workerIndex < desiredWorkerCount; workerIndex++) {
    forkWorker("initial");
  }

  cluster.on("message", (worker, message) => {
    if (!message || typeof message !== "object") return;

    if (message.type === "worker_stats") {
      clusterStats.workers[worker.id] = message.data;
      if (message.data?.routeWindow && typeof message.data.routeWindow.counts === "object") {
        workerRouteSnapshots.set(worker.id, {
          windowMs: Math.max(500, Number(message.data.routeWindow.windowMs) || 2000),
          counts: message.data.routeWindow.counts,
          reportedAt: Date.now()
        });
      }
      return;
    }

    if (message.type === "worker_pressure") {
      handleWorkerPressure(worker, message.data);
      return;
    }

    if (message.type === "shield_request_sync") {
      sendFullShieldSync(worker);
      return;
    }

    if (message.type === "shield_ip_ban") {
      const merged = mergeClusterIpBan(message.data);
      if (merged) {
        broadcastToWorkers({ type: "shield_ip_ban_sync", data: merged }, worker.id);
      }
      return;
    }

    if (message.type === "shield_ip_unban") {
      const unbanned = applyClusterIpUnban(message.data);
      if (unbanned) {
        broadcastToWorkers({ type: "shield_ip_unban_sync", data: unbanned }, worker.id);
      }
      return;
    }

    if (message.type === "shield_challenge_used") {
      const sig = typeof message.data?.signature === "string" ? message.data.signature : "";
      const exp = Number(message.data?.expiresAt) || Date.now() + 5 * 60 * 1000;
      if (sig) {
        if (clusterUsedChallenges.size >= SHIELD_MAX_USED_CHALLENGES) {
          sweepClusterShieldMaps(Date.now());
          while (clusterUsedChallenges.size >= SHIELD_MAX_USED_CHALLENGES) {
            const oldestSig = clusterUsedChallenges.keys().next().value;
            if (oldestSig === undefined) break;
            clusterUsedChallenges.delete(oldestSig);
          }
        }
        clusterUsedChallenges.set(sig, exp);
        broadcastToWorkers(
          { type: "shield_challenge_used_sync", data: { signature: sig, expiresAt: exp } },
          worker.id
        );
      }
      return;
    }

    if (message.type === "shield_path_hot") {
      const routePath = typeof message.data?.path === "string" ? message.data.path : "";
      const expiresAt = Number(message.data?.expiresAt) || 0;
      const rps = Number(message.data?.rps) || 0;
      const reason = typeof message.data?.reason === "string" ? message.data.reason : "heavy-load-hot-path";
      if (routePath && expiresAt > Date.now()) {
        upsertClusterProtectedPath(routePath, expiresAt, rps, reason);
        broadcastToWorkers(
          { type: "shield_paths_sync", data: { protectedPaths: serializeProtectedPaths(Date.now()) } },
          worker.id
        );
      }
    }
  });

  setInterval(() => {
    const currentPrimaryCpuSnapshot = getGlobalCpuSnapshot();
    primaryHostCpuPercent = calculateGlobalCpuPercent(lastPrimaryCpuSnapshot, currentPrimaryCpuSnapshot);
    lastPrimaryCpuSnapshot = currentPrimaryCpuSnapshot;

    clusterStats.primary.desiredWorkerCount = desiredWorkerCount;
    clusterStats.primary.hostCpuPercent = roundNumber(primaryHostCpuPercent, 2);
    clusterStats.primary.liveWorkerCount = getLiveWorkers().length;
    clusterStats.primary.nonDrainingWorkerCount = getNonDrainingWorkers().length;
    clusterStats.primary.drainingWorkerCount = drainingWorkerIds.size;
    clusterStats.primary.cpuState =
      primaryHostCpuPercent >= hostCpuPanicLimitPercent ? "panic" :
      primaryHostCpuPercent >= hostCpuHardLimitPercent ? "critical" :
      primaryHostCpuPercent >= hostCpuSoftLimitPercent ? "stressed" :
      primaryHostCpuPercent >= hostCpuTargetPercent ? "warm" :
      "healthy";

    const now = Date.now();
    let totalActiveRequests = 0;
    let stressedWorkers = 0;
    let criticalWorkers = 0;
    let warmWorkers = 0;

    for (const wStats of Object.values(clusterStats.workers)) {
      if (!wStats) continue;
      totalActiveRequests += (wStats.active || 0);
      if (wStats.state === "critical") {
        criticalWorkers++;
        stressedWorkers++;
      } else if (wStats.state === "stressed") {
        stressedWorkers++;
      } else if (wStats.state === "warm") {
        warmWorkers++;
      }
    }

    const liveWorkerCount = getLiveWorkers().length;
    const avgActive = liveWorkerCount > 0 ? totalActiveRequests / liveWorkerCount : 0;

    let clusterLoadLevel = "healthy";
    if (
      clusterStats.primary.cpuState === "panic" ||
      clusterStats.primary.cpuState === "critical" ||
      criticalWorkers > 0
    ) {
      clusterLoadLevel = "critical";
    } else if (
      clusterStats.primary.cpuState === "stressed" ||
      stressedWorkers > 0
    ) {
      clusterLoadLevel = "stressed";
    } else if (
      clusterStats.primary.cpuState === "warm" ||
      warmWorkers > 0
    ) {
      clusterLoadLevel = "warm";
    }

    if (clusterLoadLevel !== "healthy") {
      const aggregatedRps = new Map();
      for (const [workerId, snap] of workerRouteSnapshots) {
        if (now - snap.reportedAt > 6000) {
          workerRouteSnapshots.delete(workerId);
          continue;
        }
        const seconds = Math.max(0.5, snap.windowMs / 1000);
        for (const [routePath, count] of Object.entries(snap.counts)) {
          const rps = Number(count) / seconds;
          if (rps > 0) {
            aggregatedRps.set(routePath, (aggregatedRps.get(routePath) || 0) + rps);
          }
        }
      }

      const threshold = SHIELD_HOT_THRESHOLDS[clusterLoadLevel] || SHIELD_HOT_THRESHOLDS.warm;
      for (const [routePath, rps] of aggregatedRps) {
        const limit = isMediaProxyPathname(routePath) ? threshold.mediaRps : threshold.normalRps;
        if (rps >= limit) {
          upsertClusterProtectedPath(
            routePath,
            now + threshold.ttlMs,
            rps,
            `heavy-load-${clusterLoadLevel}`
          );
        }
      }
    }

    shieldSweepCounter++;
    if (shieldSweepCounter >= 10) {
      shieldSweepCounter = 0;
      sweepClusterShieldMaps(now);
    }

    const banCounts = countClusterBans(now);
    clusterStats.shield = {
      loadLevel: clusterLoadLevel,
      protectedPaths: serializeProtectedPaths(now),
      activeCaptchaBans: banCounts.activeCaptchaBans,
      activeHardBans: banCounts.activeHardBans
    };

    if (now - lastScaleAt > scaleCooldownMs) {
      if ((avgActive > 40 || stressedWorkers > 0 || clusterStats.primary.cpuState === "stressed" || clusterStats.primary.cpuState === "critical") && desiredWorkerCount < maxAllowedWorkers) {
        console.log(`[Primary] High load detected (avg active reqs: ${avgActive.toFixed(1)}, stressed workers: ${stressedWorkers}). Scaling UP workers from ${desiredWorkerCount} to ${desiredWorkerCount + 1}.`);
        desiredWorkerCount++;
        keepDesiredWorkerCount();
        lastScaleAt = now;
      } else if (avgActive < 10 && stressedWorkers === 0 && clusterStats.primary.cpuState === "healthy" && desiredWorkerCount > minDesiredWorkers) {
        console.log(`[Primary] Load is quiet (avg active reqs: ${avgActive.toFixed(1)}). Scaling DOWN workers from ${desiredWorkerCount} to ${desiredWorkerCount - 1}.`);
        desiredWorkerCount--;
        const nonDraining = getNonDrainingWorkers();
        if (nonDraining.length > desiredWorkerCount) {
          disconnectWorkerGracefully(nonDraining[nonDraining.length - 1], "scale-down");
        }
        lastScaleAt = now;
      }
    }

    for (const worker of getLiveWorkers()) {
      sendToWorker(worker, { type: "cluster_stats", data: clusterStats });
    }
  }, 1000).unref();

  cluster.on("disconnect", (worker) => {
    delete clusterStats.workers[worker.id];
    workerRouteSnapshots.delete(worker.id);

    const state = workerStateById.get(worker.id);
    if (state?.intentionalExit) return;

    console.warn(`Worker ${worker.process.pid} disconnected unexpectedly.`);
  });

  cluster.on("exit", (worker, code, signal) => {
    delete clusterStats.workers[worker.id];
    workerRouteSnapshots.delete(worker.id);

    const state = workerStateById.get(worker.id);
    const wasIntentional = Boolean(state?.intentionalExit);

    workerStateById.delete(worker.id);
    drainingWorkerIds.delete(worker.id);

    if (wasIntentional || worker.exitedAfterDisconnect) {
      console.warn(`Worker ${worker.process.pid} exited intentionally (${state?.retireReason || "graceful"}).`);
      keepDesiredWorkerCount();
      return;
    }

    console.error(`Worker ${worker.process.pid} died unexpectedly (code=${code}, signal=${signal}). Restoring capacity.`);
    keepDesiredWorkerCount();
  });
} else {
  (async function () {
    const {
      fetcher,
      core,
      wiki,
      musicInfo,
      modules,
      version,
      initlog,
      init
    } = require("./src/libpoketube/libpoketube-initsys.js");

    const mediaProxy = require("./src/libpoketube/libpoketube-video.js");
    const { sinit } = require("./src/libpoketube/init/superinit.js");
    const innertube = require("./src/libpoketube/libpoketube-youtubei-objects.json");
    const fs = require("node:fs");
    const net = require("node:net");
    const crypto = cryptoRoot;
    const { performance, monitorEventLoopDelay } = require("node:perf_hooks");
    const config = require("./config.json");
    const mediaProxyInstance = await mediaProxy();

    let globalClusterStats = { workers: {}, shield: { loadLevel: "healthy", protectedPaths: [], activeCaptchaBans: 0, activeHardBans: 0 } };
    let isWorkerDraining = false;
    let shieldSyncHandler = null;
    const pendingShieldMessages = [];

    process.on("message", (message) => {
      if (message?.type === "cluster_stats") {
        globalClusterStats = message.data;
        if (shieldSyncHandler) {
          shieldSyncHandler(message);
        }
        return;
      }

      if (
        message?.type === "shield_full_sync" ||
        message?.type === "shield_ip_ban_sync" ||
        message?.type === "shield_ip_unban_sync" ||
        message?.type === "shield_challenge_used_sync" ||
        message?.type === "shield_paths_sync"
      ) {
        if (shieldSyncHandler) {
          shieldSyncHandler(message);
        } else if (pendingShieldMessages.length < 2000) {
          pendingShieldMessages.push(message);
        }
        return;
      }

      if (message?.type === "graceful_shutdown") {
        isWorkerDraining = true;
        console.error(`[CPU SENTINEL] Worker ${process.pid} is gracefully draining. Reason: ${message.reason || "not specified"}`);

        try {
          if (cluster.worker?.isConnected()) {
            cluster.worker.disconnect();
          }
        } catch {}

        const shutdownTimeoutMs = parsePositiveInteger(message.timeoutMs, workerGracefulTimeoutMs);
        setTimeout(() => process.exit(0), shutdownTimeoutMs).unref();
      }
    });

    (function globalServerOptimizer() {
      process.on("uncaughtException", (error) => {
        if (error && (error.code === "ECONNRESET" || error.code === "EPIPE" || error.code === "ETIMEDOUT")) return;
        console.error("[GLOBAL OPTIMIZER] Uncaught Exception safely caught:", error?.message || error);
      });

      process.on("unhandledRejection", (reason) => {
        console.error("[GLOBAL OPTIMIZER] Unhandled Rejection safely caught:", reason);
      });

      setInterval(() => {
        const memoryMb = process.memoryUsage().heapUsed / 1024 / 1024;
        if (memoryMb > 450 && typeof global.gc === "function") {
          console.error(`[GLOBAL OPTIMIZER] Memory high at ${memoryMb.toFixed(1)}MB. Running Garbage Collection...`);
          global.gc();
        }
      }, 45000).unref();

      const eventLoopHistogram = monitorEventLoopDelay({ resolution: 20 });
      eventLoopHistogram.enable();

      let eventLoopLagMs = 0;
      let eventLoopLagEwmaMs = 0;
      let previousCpuUsage = process.cpuUsage();
      let previousSampleTime = process.hrtime.bigint();
      let previousEventLoopUtilization = performance.eventLoopUtilization();
      let previousHostCpuSnapshot = getGlobalCpuSnapshot();

      let processCpuPercent = 0;
      let processCpuPercentEwma = 0;
      let hostCpuPercent = 0;
      let eventLoopUtilization = 0;
      let eventLoopP99Ms = 0;
      let sustainedCpuPressureSince = 0;
      let lastPressureMessageAt = 0;

      function smoothValue(previousValue, nextValue, alpha) {
        if (!Number.isFinite(previousValue) || previousValue <= 0) return nextValue;
        return (previousValue * (1 - alpha)) + (nextValue * alpha);
      }

      function updateCpuMetrics() {
        const currentSampleTime = process.hrtime.bigint();
        const currentCpuUsage = process.cpuUsage();
        const elapsedMicroseconds = Number((currentSampleTime - previousSampleTime) / 1000n);
        const usedMicroseconds =
          (currentCpuUsage.user - previousCpuUsage.user) +
          (currentCpuUsage.system - previousCpuUsage.system);

        previousCpuUsage = currentCpuUsage;
        previousSampleTime = currentSampleTime;

        if (elapsedMicroseconds > 0) {
          processCpuPercent = Math.max(0, (usedMicroseconds / elapsedMicroseconds) * 100);
          processCpuPercentEwma = smoothValue(processCpuPercentEwma, processCpuPercent, 0.25);
        }

        const currentHostCpuSnapshot = getGlobalCpuSnapshot();
        hostCpuPercent = calculateGlobalCpuPercent(previousHostCpuSnapshot, currentHostCpuSnapshot);
        previousHostCpuSnapshot = currentHostCpuSnapshot;

        const rawP99Ms = Number.isFinite(eventLoopHistogram.percentile(99))
          ? Math.max(0, eventLoopHistogram.percentile(99) / 1e6)
          : 0;
        const rawMeanMs = Number.isFinite(eventLoopHistogram.mean)
          ? Math.max(0, eventLoopHistogram.mean / 1e6)
          : 0;
        eventLoopHistogram.reset();

        eventLoopLagMs = rawMeanMs;
        eventLoopLagEwmaMs = smoothValue(eventLoopLagEwmaMs, rawP99Ms, 0.25);
        eventLoopP99Ms = rawP99Ms;

        const nextEventLoopUtilization = performance.eventLoopUtilization(previousEventLoopUtilization);
        previousEventLoopUtilization = performance.eventLoopUtilization();
        eventLoopUtilization = Number(nextEventLoopUtilization.utilization) || 0;

        const now = Date.now();
        const hasHighCpu = processCpuPercentEwma >= workerCpuSoftLimitPercent;
        const hasHardCpu = processCpuPercentEwma >= workerCpuHardLimitPercent;
        const hasEventLoopPressure = eventLoopP99Ms >= 250 || eventLoopUtilization >= 0.96;
        const hasSustainedPressure = hasHighCpu && (hasHardCpu || hasEventLoopPressure);

        if (hasSustainedPressure) {
          if (!sustainedCpuPressureSince) sustainedCpuPressureSince = now;
        } else {
          sustainedCpuPressureSince = 0;
        }

        const sustainedMs = sustainedCpuPressureSince ? now - sustainedCpuPressureSince : 0;

        if (
          enableCluster &&
          cluster.isWorker &&
          process.send &&
          !isWorkerDraining &&
          sustainedMs >= workerCpuSustainedMs &&
          now - lastPressureMessageAt >= workerPressureLogCooldownMs
        ) {
          lastPressureMessageAt = now;

          console.warn(
            `[SENTINEL] Worker ${process.pid} has sustained CPU pressure: ` +
            `cpu=${processCpuPercent.toFixed(1)}%, ewma=${processCpuPercentEwma.toFixed(1)}%, ` +
            `host=${hostCpuPercent.toFixed(1)}%, eventLoopP99=${eventLoopP99Ms.toFixed(1)}ms, ` +
            `elu=${eventLoopUtilization.toFixed(3)}, sustained=${sustainedMs}ms.`
          );

          process.send({
            type: "worker_pressure",
            data: {
              pid: process.pid,
              processCpuPercent: roundNumber(processCpuPercent, 2),
              processCpuPercentEwma: roundNumber(processCpuPercentEwma, 2),
              hostCpuPercent: roundNumber(hostCpuPercent, 2),
              eventLoopP99Ms: roundNumber(eventLoopP99Ms, 2),
              eventLoopLagMs: roundNumber(eventLoopLagMs, 2),
              eventLoopLagEwmaMs: roundNumber(eventLoopLagEwmaMs, 2),
              eventLoopUtilization: roundNumber(eventLoopUtilization, 4),
              sustainedMs
            }
          });
        }
      }

      setInterval(updateCpuMetrics, 2000).unref();

      global.getWorkerCpuMetrics = () => ({
        processCpuPercent: roundNumber(processCpuPercent, 2),
        processCpuPercentEwma: roundNumber(processCpuPercentEwma, 2),
        hostCpuPercent: roundNumber(hostCpuPercent, 2),
        eventLoopP99Ms: roundNumber(eventLoopP99Ms, 2),
        eventLoopLagMs: roundNumber(eventLoopLagMs, 2),
        eventLoopLagEwmaMs: roundNumber(eventLoopLagEwmaMs, 2),
        eventLoopUtilization: roundNumber(eventLoopUtilization, 4),
        sustainedCpuPressureMs: sustainedCpuPressureSince ? Date.now() - sustainedCpuPressureSince : 0,
        isDraining: isWorkerDraining
      });
    })();

    if (!enableCluster || cluster.worker.id === 1) {
      fs.readFile("ascii_txt.txt", "utf8", (error, data) => {
        if (error) {
          console.error("Error reading the file:", error);
          return;
        }

        console.log("\n" + data);
      });
    }

    initlog("Loading. everything... ever....");
    initlog(
      `[Welcome] Welcome To Poke, where you can LIBERATE THE WEB! - :3 ` +
      `Running ` +
      `Node ${process.version} - V8 v${process.versions.v8} - ${process.platform.replace("linux", "GNU/Linux")} ${process.arch} Server - libpt ${version}`
    );

    const {
      IsJsonString: isJsonString,
      convert,
      getFirstLine,
      capitalizeFirstLetter,
      turntomins: turnToMins,
      getRandomInt,
      getRandomArbitrary
    } = require("./src/libpoketube/ptutils/libpt-coreutils.js");

    const { ieBlockMiddleware } = require("./src/libpoketube/ptutils/ie-blocker.js");
    initlog("Loaded libpt-coreutils and ieBlockMiddleware");

    const templateDir = path.resolve(process.cwd(), "html");
    const sha384 = modules.hash;
    const app = modules.express();

    app.use((req, res, next) => {
      req.setTimeout(25000, () => {
        req.socket.destroy();
      });

      res.setTimeout(25000, () => {
        res.socket.destroy();
      });

      next();
    });

    const cloudflareV4 = [
      "173.245.48.0/20",
      "103.21.244.0/22",
      "103.22.200.0/22",
      "103.31.4.0/22",
      "141.101.64.0/18",
      "108.162.192.0/18",
      "190.93.240.0/20",
      "188.114.96.0/20",
      "197.234.240.0/22",
      "198.41.128.0/17",
      "162.158.0.0/15",
      "104.16.0.0/13",
      "104.24.0.0/14",
      "172.64.0.0/13",
      "131.0.72.0/22"
    ];

    const cloudflareBlockList = new net.BlockList();
    for (const cidr of cloudflareV4) {
      const [subnet, bits] = cidr.split("/");
      cloudflareBlockList.addSubnet(subnet, Number.parseInt(bits, 10), "ipv4");
    }

    const privateBlockList = new net.BlockList();
    privateBlockList.addSubnet("10.0.0.0", 8, "ipv4");
    privateBlockList.addSubnet("172.16.0.0", 12, "ipv4");
    privateBlockList.addSubnet("192.168.0.0", 16, "ipv4");
    privateBlockList.addSubnet("127.0.0.0", 8, "ipv4");
    privateBlockList.addSubnet("169.254.0.0", 16, "ipv4");
    privateBlockList.addAddress("::1", "ipv6");
    privateBlockList.addSubnet("fe80::", 10, "ipv6");
    privateBlockList.addSubnet("fc00::", 7, "ipv6");

    function cleanIp(ip) {
      const ipString = String(ip || "");
      return ipString.startsWith("::ffff:") ? ipString.substring(7) : ipString;
    }

    function isCloudflareIp(ip) {
      const clean = cleanIp(ip);
      if (!net.isIPv4(clean)) return false;
      return cloudflareBlockList.check(clean, "ipv4");
    }

    function isPrivateIp(ip) {
      const clean = cleanIp(ip);
      if (net.isIPv6(clean)) return privateBlockList.check(clean, "ipv6");
      if (net.isIPv4(clean)) return privateBlockList.check(clean, "ipv4");
      return false;
    }

    (function configureTrustProxy() {
      const dotenvPath = path.resolve(process.cwd(), ".env");

      try {
        fs.accessSync(dotenvPath, fs.constants.F_OK);

        try {
          process.loadEnvFile(dotenvPath);
          initlog("[POKE-trust-proxy] found .env, loaded it");
        } catch (readError) {
          initlog("[POKE-trust-proxy] couldnt read .env: " + readError.message);
        }
      } catch {
        initlog("[POKE-trust-proxy] no .env file, thats fine");
      }

      function detectEnvSignals() {
        const signals = {
          DYNO: "Heroku",
          FLY_APP_NAME: "Fly.io",
          RENDER_SERVICE_ID: "Render",
          RAILWAY_SERVICE_ID: "Railway",
          VERCEL: "Vercel",
          AWS_EXECUTION_ENV: "AWS Lambda/ECS",
          GAE_APPLICATION: "Google App Engine",
          K_SERVICE: "Cloud Run/Knative",
          WEBSITE_SITE_NAME: "Azure App Service",
          ECS_CONTAINER_METADATA_URI: "AWS ECS",
          ECS_CONTAINER_METADATA_URI_V4: "AWS ECS v4",
          KUBERNETES_SERVICE_HOST: "Kubernetes",
          CF_INSTANCE_IP: "Cloud Foundry",
          DOKKU_APP_TYPE: "Dokku",
          COOLIFY_APP_ID: "Coolify",
          CAPROVER_APP: "CapRover"
        };

        const detectedSignals = [];

        for (const [key, name] of Object.entries(signals)) {
          if (process.env[key]) detectedSignals.push({ key, name, value: process.env[key] });
        }

        return detectedSignals;
      }

      function detectFilesystemSignals() {
        const signals = [];
        const checks = [
          { path: "/.dockerenv", name: "Docker" },
          { path: "/run/.containerenv", name: "Podman" },
          { path: "/var/run/secrets/kubernetes.io", name: "Kubernetes" }
        ];

        for (const check of checks) {
          try {
            fs.accessSync(check.path, fs.constants.F_OK);
            signals.push({ path: check.path, name: check.name });
          } catch {}
        }

        try {
          const cgroup = fs.readFileSync("/proc/1/cgroup", "utf8");
          const patterns = [
            [/docker/i, "Docker"],
            [/kubepods/i, "Kubernetes"],
            [/containerd/i, "containerd"],
            [/lxc/i, "LXC"],
            [/podman/i, "Podman"]
          ];

          for (const [regex, name] of patterns) {
            if (regex.test(cgroup)) signals.push({ path: "/proc/1/cgroup", name });
          }
        } catch {}

        try {
          const container = fs.readFileSync("/run/systemd/container", "utf8").trim();
          if (container) signals.push({ path: "/run/systemd/container", name: container });
        } catch {}

        return signals;
      }

      function detectNetworkSignals() {
        const signals = [];
        const interfaces = os.networkInterfaces();
        const containerInterfacePattern = /^(docker|br-|veth|cali|flannel|cni|wg|tun|tap|tailscale|podman)/;

        for (const interfaceName of Object.keys(interfaces)) {
          if (containerInterfacePattern.test(interfaceName)) {
            signals.push({ iface: interfaceName, type: "container-interface" });
          }
        }

        return signals;
      }

      function logProxyHeaders(req) {
        const interestingHeaders = [
          "x-forwarded-for",
          "x-forwarded-proto",
          "x-forwarded-host",
          "x-real-ip",
          "via",
          "cf-ray",
          "cf-connecting-ip",
          "fly-request-id",
          "x-amzn-trace-id"
        ];

        const foundHeaders = interestingHeaders.filter((header) => req.headers[header]);

        if (foundHeaders.length) {
          initlog("[POKE-trust-proxy] headers we saw: " + foundHeaders.join(", "));
        }
      }

      function checkUserOverride() {
        const value = (process.env.TRUST_PROXY || "").toLowerCase().trim();
        if (!value) return null;

        if (value === "true" || value === "1" || value === "yes") return "force-on";
        if (value === "false" || value === "0" || value === "no") return "force-off";

        const numericValue = Number.parseInt(value, 10);
        if (!Number.isNaN(numericValue) && numericValue > 0) return numericValue;

        return value;
      }

      const override = checkUserOverride();

      if (override === "force-off") {
        app.set("trust proxy", false);
        initlog("[POKE-trust-proxy] force-disabled via TRUST_PROXY=false");
        return;
      }

      if (override === "force-on") {
        app.set("trust proxy", true);
        initlog("[POKE-trust-proxy] force-enabled via TRUST_PROXY=true");
        return;
      }

      if (typeof override === "number") {
        app.set("trust proxy", override);
        initlog("[POKE-trust-proxy] hop count set via TRUST_PROXY=" + override);
        return;
      }

      if (typeof override === "string") {
        app.set("trust proxy", override);
        initlog("[POKE-trust-proxy] custom trust proxy value set via TRUST_PROXY=" + override);
        return;
      }

      const envSignals = detectEnvSignals();
      const filesystemSignals = detectFilesystemSignals();
      const networkSignals = detectNetworkSignals();

      const totalConfidence =
        envSignals.length * 3 +
        filesystemSignals.length * 2 +
        networkSignals.length;

      if (envSignals.length) initlog("[POKE-trust-proxy] env: " + envSignals.map((signal) => signal.name).join(", "));
      if (filesystemSignals.length) initlog("[POKE-trust-proxy] fs: " + filesystemSignals.map((signal) => signal.name).join(", "));
      if (networkSignals.length) initlog("[POKE-trust-proxy] net: " + networkSignals.map((signal) => `${signal.iface}(${signal.type})`).join(", "));

      initlog("[POKE-trust-proxy] confidence: " + totalConfidence);

      if (totalConfidence >= 2) {
        app.set("trust proxy", true);
        initlog("[POKE-trust-proxy] auto-enabled (confidence: " + totalConfidence + ")");
        return;
      }

      initlog("[POKE-trust-proxy] not sure yet, will check on first request");

      let probeComplete = false;

      app.use(function pokeProxyProbe(req, res, next) {
        if (probeComplete) return next();
        probeComplete = true;

        const hasForwardedFor = Boolean(req.headers["x-forwarded-for"]);
        const hasForwardedProto = Boolean(req.headers["x-forwarded-proto"]);
        const hasForwardedHost = Boolean(req.headers["x-forwarded-host"]);
        const hasVia = Boolean(req.headers.via);
        const hasCfRay = Boolean(req.headers["cf-ray"]);
        const hasFlyRequestId = Boolean(req.headers["fly-request-id"]);
        const hasRealIp = Boolean(req.headers["x-real-ip"]);
        const hasAmazonTraceId = Boolean(req.headers["x-amzn-trace-id"]);

        const headerScore =
          (hasForwardedFor ? 3 : 0) +
          (hasForwardedProto ? 2 : 0) +
          (hasForwardedHost ? 1 : 0) +
          (hasVia ? 2 : 0) +
          (hasCfRay ? 3 : 0) +
          (hasFlyRequestId ? 3 : 0) +
          (hasRealIp ? 2 : 0) +
          (hasAmazonTraceId ? 3 : 0);

        if (headerScore >= 3) {
          app.set("trust proxy", true);
          initlog("[POKE-trust-proxy] confirmed proxy on first request (score: " + headerScore + ")");
          logProxyHeaders(req);
        } else {
          app.set("trust proxy", false);
          initlog("[POKE-trust-proxy] no proxy headers, disabled");
        }

        next();
      });

      setInterval(() => {
        const freshEnvSignals = detectEnvSignals();
        const freshFilesystemSignals = detectFilesystemSignals();
        const freshScore = freshEnvSignals.length * 3 + freshFilesystemSignals.length * 2;

        if (freshScore >= 2 && !probeComplete) {
          app.set("trust proxy", true);
          initlog("[POKE-trust-proxy] periodic re-check found proxy (score: " + freshScore + ")");
        }
      }, 60000).unref();
    })();

    (function pokeResourceGuard() {
      const guardSalt = crypto.randomBytes(16).toString("hex");
      const shieldCaptchaEnabled =
        config.enableShieldCaptcha !== false && !parseBooleanOff(process.env.POKE_SHIELD_CAPTCHA);

      const SHIELD_COOKIE_NAME = "poke_shield_pass";
      const WATCH_ALTCHA_COOKIE_NAME = "poke_altcha_pass";
      const SHIELD_TOKEN_VERSION = 1;
      const WATCH_TOKEN_VERSION = 2;
      const SHIELD_PASS_MAX_TTL_SECONDS = 3 * 60 * 60;
      const SHIELD_PASS_DEFAULT_TTL_SECONDS = 2 * 60 * 60;
      const SHIELD_FALLBACK_TTL_SECONDS = 60 * 60;
      const SHIELD_CHALLENGE_TTL_MS = 5 * 60 * 1000;
      const SHIELD_POST_SOLVE_GRACE_MS = 8000;
      const SHIELD_CAPTCHA_BAN_TTL_MS = 30 * 60 * 1000;
      const SHIELD_HARD_BAN_DURATIONS_MS = [
        5 * 60 * 1000,
        15 * 60 * 1000,
        60 * 60 * 1000,
        6 * 60 * 60 * 1000,
        24 * 60 * 60 * 1000
      ];
      const SHIELD_FLOOD_BURST_WINDOW_MS = 3000;
      const SHIELD_FLOOD_LONG_WINDOW_MS = 15000;
      const SHIELD_FLOOD_BURST_WEIGHT_LIMIT = 65;
      const SHIELD_FLOOD_BURST_RAW_LIMIT = 220;
      const SHIELD_FLOOD_LONG_WEIGHT_LIMIT = 180;
      const SHIELD_FLOOD_LONG_RAW_LIMIT = 500;
      const SHIELD_FLOOD_SAME_PATH_LIMIT = 35;
      const SHIELD_MAX_FAILED_VERIFIES = 6;
      const SHIELD_FAILED_VERIFY_WINDOW_MS = 5 * 60 * 1000;
      const SHIELD_MAX_TRACKED_PATHS_PER_WINDOW = 500;
      const SHIELD_MAX_WATCH_TOKEN_IPS = 10000;

      const automatedUaRegex =
        /(?:curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|scrapy|go-http-client|axios\/|node-fetch|undici|libwww-perl|okhttp|headlesschrome|puppeteer|playwright|selenium|phantomjs|zgrab|masscan|nuclei|wrk|hey\/|ab\/|k6\/|vegeta|locust|jmeter)/i;

      let cachedShieldAltchaLib = null;
      let cachedShieldWidgetAssets = null;
      let cachedShieldKeys = null;

      function getShieldAltchaLib() {
        if (!cachedShieldAltchaLib) {
          try {
            cachedShieldAltchaLib = require("altcha/lib");
          } catch {
            return null;
          }
        }
        return cachedShieldAltchaLib;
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

      function getShieldWidgetAssets() {
        if (cachedShieldWidgetAssets) return cachedShieldWidgetAssets;
        try {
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

          cachedShieldWidgetAssets = { widget, source, isModule };
          return cachedShieldWidgetAssets;
        } catch {
          return null;
        }
      }

      function getShieldKeys() {
        const master = loadSharedAltchaSecret(config);
        if (cachedShieldKeys && cachedShieldKeys.master === master) {
          return cachedShieldKeys;
        }
        cachedShieldKeys = {
          master,
          signatureSecret: crypto
            .createHmac("sha256", master)
            .update("altcha:shield-challenge-signature")
            .digest("hex"),
          keySignatureSecret: crypto
            .createHmac("sha256", master)
            .update("altcha:shield-key-signature")
            .digest("hex"),
          shieldCookieSecret: crypto
            .createHmac("sha256", master)
            .update("altcha:shield-clearance-cookie:v1")
            .digest(),
          watchCookieSecret: crypto
            .createHmac("sha256", master)
            .update("altcha:clearance-cookie:v2")
            .digest(),
          clientHashSecret: crypto
            .createHmac("sha256", master)
            .update("altcha:shield-client-bind:v1")
            .digest()
        };
        return cachedShieldKeys;
      }

      function getShieldPassTtlSeconds() {
        const configured = Number(config?.altchaPassTtlSeconds);
        return Number.isInteger(configured) &&
          configured > 0 &&
          configured <= SHIELD_PASS_MAX_TTL_SECONDS
          ? configured
          : SHIELD_PASS_DEFAULT_TTL_SECONDS;
      }

      function getClientKeyHash(keys, clientKey) {
        return crypto
          .createHmac("sha256", keys.clientHashSecret)
          .update(String(clientKey || "unknown"))
          .digest("base64url")
          .slice(0, 16);
      }

      function escapeAttr(value) {
        return String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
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

      function signTokenWithSecret(secretBuffer, payloadObj) {
        const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64url");
        const sigB64 = crypto
          .createHmac("sha256", secretBuffer)
          .update(payloadB64)
          .digest("base64url");
        return `${payloadB64}.${sigB64}`;
      }

      function verifyTokenWithSecret(token, secretBuffer, expectedVersion, maxTtlSeconds) {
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
          .createHmac("sha256", secretBuffer)
          .update(payloadB64)
          .digest();

        if (
          actualSig.length !== expectedSig.length ||
          !crypto.timingSafeEqual(actualSig, expectedSig)
        ) {
          return null;
        }

        try {
          const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
          const nowSec = Math.floor(Date.now() / 1000);
          if (
            !parsed ||
            parsed.v !== expectedVersion ||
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

      function buildCookieHeader(req, name, value, ttlSeconds, issuedAtMs) {
        const parts = [
          `${name}=${encodeURIComponent(value)}`,
          "Path=/",
          `Max-Age=${ttlSeconds}`,
          `Expires=${new Date(issuedAtMs + ttlSeconds * 1000).toUTCString()}`,
          "HttpOnly"
        ];
        if (isSecureRequest(req)) {
          parts.push("SameSite=None", "Secure", "Partitioned");
        } else {
          parts.push("SameSite=Lax");
        }
        return parts.join("; ");
      }

      function buildClearCookieHeader(req, name) {
        const parts = [
          `${name}=`,
          "Path=/",
          "Max-Age=0",
          "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
          "HttpOnly"
        ];
        if (isSecureRequest(req)) {
          parts.push("SameSite=None", "Secure", "Partitioned");
        } else {
          parts.push("SameSite=Lax");
        }
        return parts.join("; ");
      }

      function setShieldPassCookies(req, res, keys, clientKey, ttlSeconds, issuedAtMs) {
        const nowSec = Math.floor(issuedAtMs / 1000);
        const shieldToken = signTokenWithSecret(keys.shieldCookieSecret, {
          v: SHIELD_TOKEN_VERSION,
          iat: nowSec,
          iatMs: issuedAtMs,
          exp: nowSec + ttlSeconds,
          k: getClientKeyHash(keys, clientKey),
          n: crypto.randomBytes(8).toString("hex")
        });
        res.append(
          "Set-Cookie",
          buildCookieHeader(req, SHIELD_COOKIE_NAME, shieldToken, ttlSeconds, issuedAtMs)
        );

        const watchToken = signTokenWithSecret(keys.watchCookieSecret, {
          v: WATCH_TOKEN_VERSION,
          iat: nowSec,
          iatMs: issuedAtMs,
          exp: nowSec + ttlSeconds,
          n: crypto.randomBytes(8).toString("hex")
        });
        res.append(
          "Set-Cookie",
          buildCookieHeader(req, WATCH_ALTCHA_COOKIE_NAME, watchToken, ttlSeconds, issuedAtMs)
        );
      }

      function clearShieldPassCookies(req, res, clearWatchCookie) {
        if (getCookieValues(req, SHIELD_COOKIE_NAME).some((v) => v.length > 0)) {
          res.append("Set-Cookie", buildClearCookieHeader(req, SHIELD_COOKIE_NAME));
        }
        if (clearWatchCookie && getCookieValues(req, WATCH_ALTCHA_COOKIE_NAME).some((v) => v.length > 0)) {
          res.append("Set-Cookie", buildClearCookieHeader(req, WATCH_ALTCHA_COOKIE_NAME));
        }
      }

      function signShieldFallbackToken(keys, clientKey, targetPath, issuedAtMs) {
        const nowSec = Math.floor(issuedAtMs / 1000);
        return signTokenWithSecret(keys.shieldCookieSecret, {
          v: SHIELD_TOKEN_VERSION,
          iat: nowSec,
          iatMs: issuedAtMs,
          exp: nowSec + SHIELD_FALLBACK_TTL_SECONDS,
          k: getClientKeyHash(keys, clientKey),
          p: targetPath,
          n: crypto.randomBytes(8).toString("hex")
        });
      }

      function sanitizeShieldReturnTo(value) {
        if (typeof value !== "string") return "/";
        const trimmed = value.trim();
        if (
          !trimmed.startsWith("/") ||
          trimmed.startsWith("//") ||
          trimmed.includes("\\") ||
          /[\r\n\0]/.test(trimmed)
        ) {
          return "/";
        }
        const lower = trimmed.toLowerCase();
        if (
          lower === "/_pokeshield" ||
          lower.startsWith("/_pokeshield/") ||
          lower === "/altcha" ||
          lower.startsWith("/altcha/")
        ) {
          return "/";
        }
        try {
          const parsed = new URL(trimmed, "http://localhost");
          if (parsed.origin !== "http://localhost") return "/";
          return parsed.pathname + parsed.search;
        } catch {
          return "/";
        }
      }

      function anonymizeIp(ip) {
        if (!ip) return "unknown";
        return "anon-" + crypto.createHash("sha256").update(ip + guardSalt).digest("hex").slice(0, 8);
      }

      let isGuardActive = false;
      let consecutiveCriticalSpikes = 0;

      const resourceConfig = {
        system: {
          sampleMs: 2000,
          eventLoop: { warmMs: 80, stressedMs: 180, criticalMs: 400 },
          warmCpuRatio: hostCpuTargetPercent / 100,
          stressedCpuRatio: hostCpuSoftLimitPercent / 100,
          criticalCpuRatio: hostCpuHardLimitPercent / 100,
          warmRssRatio: 0.85,
          stressedRssRatio: 0.90,
          criticalRssRatio: 0.95,
          warmHeapRatio: 0.80,
          stressedHeapRatio: 0.85,
          criticalHeapRatio: 0.90
        },
        client: {
          windowMs: 30000,
          maxClientStates: 75000,
          cleanupMs: 60000,
          absoluteRequestsPerSecond: 1000,
          absoluteRequestsPerWindow: 10000,
          absoluteCostPerWindow: 30000,
          noisyRequestsWarm: 1200,
          noisyCostWarm: 3500,
          noisyRequestsStressed: 650,
          noisyCostStressed: 2000,
          noisyRequestsCritical: 250,
          noisyCostCritical: 900,
          pageSoftPassesPerWindow: 300,
          maxHeavyRequestsWarm: 450,
          maxHeavyRequestsStressed: 180,
          maxHeavyRequestsCritical: 60,
          cooldownBaseMs: 5000,
          cooldownMaxMs: 60000,
          cooldownDecayMs: 30000
        },
        requestCost: { status: 0.01, static: 0.05, page: 0.5, other: 1, background: 2, heavy: 3 },
        admission: {
          retryAfterHealthyAbuseSeconds: 10,
          retryAfterWarmSeconds: 8,
          retryAfterStressedSeconds: 5,
          retryAfterCriticalSeconds: 3
        },
        logging: {
          stateCooldownMs: 30000,
          rejectCooldownMs: 5000,
          slowRequestMs: 5000,
          maxRecentSlow: 30,
          maxTopRoutes: 12
        }
      };

      const botMegaRegex = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|facebot|ia_archiver|archive\.org_bot|qwantify|seznambot|mojeekbot|petalsearch|applebot|discordbot|telegrambot|twitterbot|whatsapp|slackbot|linkedinbot|mastodon|pleroma|misskey|akkoma|lemmy|kbin|pixelfed|gotosocial|uptimerobot|pingdom|statuscake|site24x7|hetrixtools|freshping|cloudflare|cloudfront|fastly|feedfetcher|feedly|newsblur|tiny\s?tiny\s?rss|miniflux|researchscan|censys|semrush|ahrefs/i;

      const regexObjectId = /[a-f0-9]{24}/g;
      const regexHex = /[a-f0-9]{32,}/g;
      const regexUuid = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/g;
      const regexNumber = /\/\d{3,}(?=\/|$)/g;
      const regexId = /\/[a-z0-9_-]{11}(?=\/|$)/g;

      const exactStatusRoutes = new Set([
        "/robots.txt",
        "/favicon.ico",
        "/_pokeresource/stats",
        "/_poketraffic/stats",
        "/_pokestopskids/stats",
        "/_pokeoverload/stats",
        "/health",
        "/traffic"
      ]);

      const exactIgnoredRoutes = new Set(["/api/nexus", "/api/stats", "/health", "/traffic"]);
      const exactPageRoutes = new Set(["/", "/home", "/watch", "/search", "/hashtag"]);

      const guardMessages = [
        "Server is busy. Please retry shortly.",
        "Poke is protecting itself from heavy traffic. Please retry shortly.",
        "Too many expensive requests right now. Please slow down a bit.",
        "The server is under pressure. Please try again in a moment."
      ];

      let resourceState = {
        state: "healthy",
        score: 0,
        since: Date.now(),
        sampledAt: Date.now(),
        reason: "startup",
        eventLoop: { p99Ms: 0, meanMs: 0 },
        cpu: {
          ratio: 0,
          percent: 0,
          hostRatio: 0,
          hostPercent: 0,
          processPercent: 0,
          processPercentEwma: 0,
          eventLoopUtilization: 0,
          sustainedCpuPressureMs: 0
        },
        memory: {
          rssMb: 0,
          heapUsedMb: 0,
          heapTotalMb: 0,
          externalMb: 0,
          arrayBuffersMb: 0,
          rssRatio: 0,
          heapRatio: 0,
          effectiveTotalMb: 0,
          systemFreeMb: 0,
          systemTotalMb: 0,
          constrainedMb: 0
        },
        requests: { rps: 0, active: 0, kinds: {} },
        pressureReasons: []
      };

      let lastStateLogAt = 0;
      let lastRejectLogAt = 0;
      let currentSecondRequests = 0;
      let currentSecondKindCounts = new Map();
      let currentSecondRouteCounts = new Map();
      let currentWindowPathCounts = new Map();

      const localProtectedPaths = new Map();
      const syncedProtectedPaths = new Map();
      const ipBans = new Map();
      const floodTrackers = new Map();
      const usedShieldChallenges = new Map();
      const watchTokenIps = new Map();

      const shieldStats = {
        challengedHotPath: 0,
        challengedIpBan: 0,
        solved: 0,
        failed: 0,
        captchaBansIssued: 0,
        hardBansIssued: 0,
        hardBansBlocked: 0,
        unbannedViaCaptcha: 0
      };

      let allTimeRouteCounts = new Map();
      let totalGlobalRequests = 0;
      let trackingStartTime = Date.now();

      const statsFilePath = "popularpaths.json";

      try {
        if (fs.existsSync(statsFilePath)) {
          const fileData = fs.readFileSync(statsFilePath, "utf8");
          const parsedData = JSON.parse(fileData);

          totalGlobalRequests = parsedData.totalRequests || 0;
          if (parsedData.trackingStartTime) trackingStartTime = parsedData.trackingStartTime;

          if (parsedData.routes) {
            for (const [key, value] of Object.entries(parsedData.routes)) {
              allTimeRouteCounts.set(key, value);
            }
          }

          if (!enableCluster || cluster.worker.id === 1) {
            initlog(`[POKE-resource] Loaded previous traffic stats: ${totalGlobalRequests} total global requests.`);
          }
        }
      } catch (error) {
        console.error("[POKE-resource] Could not load popularpaths.json:", error.message);
      }

      setInterval(() => {
        if (allTimeRouteCounts.size > 5000) {
          const sortedRoutes = Array.from(allTimeRouteCounts.entries()).sort((left, right) => right[1] - left[1]);
          allTimeRouteCounts = new Map(sortedRoutes.slice(0, 4000));
        }

        if (!enableCluster || cluster.worker.id === 1) {
          const routesObject = Object.fromEntries(allTimeRouteCounts);

          const outputData = {
            trackingStartTime,
            totalRequests: totalGlobalRequests,
            routes: routesObject
          };

          fs.promises.writeFile(statsFilePath, JSON.stringify(outputData, null, 2)).catch((error) => {
            console.error("[POKE-resource] Failed to save popularpaths.json:", error.message);
          });
        }
      }, 60000).unref();

      let lastSampleCpu = getGlobalCpu();
      let lastSampleAt = performance.now();

      let requestSequence = 0;

      const activeRequests = new Map();
      const activeRequestCounts = new Map();
      const recentSlowRequests = [];
      const clientStates = new Map();

      const guardStats = {
        allowedHealthy: 0,
        allowedWarm: 0,
        allowedStressed: 0,
        allowedCritical: 0,
        allowedStatus: 0,
        allowedStatic: 0,
        allowedPage: 0,
        allowedHeavy: 0,
        rejectedAbuse: 0,
        rejectedCooldown: 0,
        rejectedWarm: 0,
        rejectedStressed: 0,
        rejectedCritical: 0,
        cooldownsIssued: 0
      };

      function bytesToMb(bytes) {
        return Math.round(bytes / 1024 / 1024);
      }

      function roundMs(value) {
        return !Number.isFinite(value) ? 0 : Math.round(value * 100) / 100;
      }

      function roundRatio(value) {
        return !Number.isFinite(value) ? 0 : Math.round(value * 10000) / 10000;
      }

      function formatPercent(value) {
        return !Number.isFinite(value) ? "0%" : (value * 100).toFixed(2) + "%";
      }

      function getEffectiveMemoryLimit() {
        try {
          const constrained = process.constrainedMemory();
          if (Number.isFinite(constrained) && constrained > 0) return constrained;
        } catch {}

        return os.totalmem();
      }

      function getConstrainedMemoryMb() {
        try {
          const constrained = process.constrainedMemory();
          if (Number.isFinite(constrained) && constrained > 0) return bytesToMb(constrained);
        } catch {}

        return 0;
      }

      function getRequestPath(req) {
        if (req.parsedPathCache) return req.parsedPathCache;

        const requestUrl = req.originalUrl || req.url || "/";
        const queryIndex = requestUrl.indexOf("?");
        const pathname = (queryIndex === -1 ? requestUrl : requestUrl.substring(0, queryIndex)).toLowerCase();

        req.parsedPathCache = pathname;
        return pathname;
      }

      function isAvatarRoutePath(pathname) {
        return pathname === "/avatars" || pathname.startsWith("/avatars/");
      }

      function isShieldInternalPath(pathname) {
        return pathname === "/_pokeshield" || pathname.startsWith("/_pokeshield/");
      }

      function isWatchAltchaPath(pathname) {
        return pathname === "/altcha" || pathname.startsWith("/altcha/");
      }

      function isCaptchaUiAssetPath(pathname) {
        return (
          pathname === "/favicon.ico" ||
          pathname.startsWith("/static/") ||
          pathname.startsWith("/css/") ||
          isShieldInternalPath(pathname)
        );
      }

      function isIgnoredRoute(req) {
        const pathname = getRequestPath(req);

        if (isShieldInternalPath(pathname) || isWatchAltchaPath(pathname)) return true;
        if (exactIgnoredRoutes.has(pathname)) return true;
        if (pathname.startsWith("/static/") || pathname.startsWith("/css/")) return true;

        return isAvatarRoutePath(pathname);
      }

      function normalizePathname(pathname) {
        if (pathname.startsWith("/avatars/")) return "/avatars/";
        if (pathname.startsWith("/vi/")) return "/vi/";
        if (pathname.startsWith("/ggpht/")) return "/ggpht/";
        if (pathname.startsWith("/sb/")) return "/sb/";
        if (pathname.startsWith("/storyboard")) return "/storyboard";
        if (pathname.startsWith("/videoplayback")) return "/videoplayback";
        if (pathname.startsWith("/hashtag/")) return "/hashtag/";

        return pathname
          .replace(regexObjectId, ":objectId")
          .replace(regexHex, ":hex")
          .replace(regexUuid, ":uuid")
          .replace(regexNumber, "/:number")
          .replace(regexId, "/:id");
      }

      function normalizeShieldPath(pathname) {
        if (!pathname || pathname === "/") return "/";
        const trimmed = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
        if (trimmed === "/avatars" || trimmed.startsWith("/avatars/")) return "/avatars/";
        if (trimmed.startsWith("/vi/")) return "/vi/";
        if (trimmed.startsWith("/ggpht/")) return "/ggpht/";
        if (trimmed.startsWith("/sb/")) return "/sb/";
        if (trimmed.startsWith("/storyboard")) return "/storyboard";
        if (trimmed.startsWith("/videoplayback")) return "/videoplayback";
        if (trimmed.startsWith("/hashtag/")) return "/hashtag/";
        if (trimmed.startsWith("/embed/")) return "/embed/";
        if (trimmed.startsWith("/channel/")) return "/channel/";
        if (trimmed.startsWith("/user/")) return "/user/";

        return trimmed
          .replace(regexObjectId, ":objectId")
          .replace(regexHex, ":hex")
          .replace(regexUuid, ":uuid")
          .replace(regexNumber, "/:number")
          .replace(regexId, "/:id");
      }

      function getRequestKey(req) {
        return req.method + " " + normalizePathname(getRequestPath(req));
      }

      function incrementMapCount(map, key, amount) {
        map.set(key, (map.get(key) || 0) + (amount || 1));
      }

      function decrementMapCount(map, key) {
        const nextValue = (map.get(key) || 0) - 1;

        if (nextValue <= 0) {
          map.delete(key);
          return;
        }

        map.set(key, nextValue);
      }

      function getTopMapEntries(map, limit) {
        return Array.from(map.entries())
          .sort((left, right) => right[1] - left[1])
          .slice(0, limit)
          .map(([key, count]) => ({ key, count }));
      }

      function getActiveRequestSummary(limit) {
        const now = Date.now();

        return Array.from(activeRequests.values())
          .map((request) => ({
            id: request.id,
            key: request.key,
            kind: request.kind,
            ageMs: now - request.startedAt
          }))
          .sort((left, right) => right.ageMs - left.ageMs)
          .slice(0, limit);
      }

      function isKnownBot(userAgent) {
        return !userAgent ? false : botMegaRegex.test(userAgent);
      }

      function isAutomatedClient(req) {
        const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "";
        if (!ua || automatedUaRegex.test(ua)) return true;

        const accept = typeof req.headers.accept === "string" ? req.headers.accept.toLowerCase() : "";
        return (
          !accept.includes("text/html") &&
          !req.headers["accept-language"] &&
          !req.headers["sec-fetch-mode"] &&
          !req.headers["sec-fetch-dest"]
        );
      }

      function isSafeMethod(req) {
        return req.method === "GET" || req.method === "HEAD";
      }

      function isLocalStaticAsset(pathname) {
        if (isMediaProxyPathname(pathname)) return false;

        if (
          pathname.startsWith("/css/") ||
          pathname.startsWith("/js/") ||
          pathname.startsWith("/img/") ||
          pathname.startsWith("/font/") ||
          pathname.startsWith("/static/")
        ) {
          return true;
        }

        if (pathname === "/favicon.ico" || pathname === "/manifest.json" || pathname === "/robots.txt") return true;

        return /\.(css|js|mjs|png|jpg|jpeg|webp|gif|svg|ico|woff|woff2|ttf|otf|map|txt)$/.test(pathname);
      }

      function isStaticRequest(req) {
        return isLocalStaticAsset(getRequestPath(req));
      }

      function isStatusRequest(req) {
        const pathname = getRequestPath(req);

        if (exactStatusRoutes.has(pathname)) return true;

        return pathname.startsWith("/health/");
      }

      function isCaptchaExemptPath(pathname) {
        if (isShieldInternalPath(pathname) || isWatchAltchaPath(pathname)) return true;
        if (exactStatusRoutes.has(pathname) || pathname.startsWith("/health/")) return true;
        return isLocalStaticAsset(pathname);
      }

      function isHeavyRequest(req) {
        const pathname = getRequestPath(req);

        if (!isSafeMethod(req)) return true;
        if (isAvatarRoutePath(pathname)) return false;

        return (
          pathname.startsWith("/api/") ||
          pathname.startsWith("/proxy/") ||
          pathname.startsWith("/videoplayback") ||
          pathname.startsWith("/vi/") ||
          pathname.startsWith("/ggpht/") ||
          pathname.startsWith("/storyboard") ||
          pathname.startsWith("/sb/") ||
          pathname.startsWith("/manifest") ||
          pathname.startsWith("/channel_uploads") ||
          pathname.startsWith("/music")
        );
      }

      function isBackgroundRequest(req) {
        const acceptHeader = String(req.headers.accept || "").toLowerCase();
        const fetchDestination = String(req.headers["sec-fetch-dest"] || "").toLowerCase();
        const fetchMode = String(req.headers["sec-fetch-mode"] || "").toLowerCase();

        if (!isSafeMethod(req)) return true;
        if (acceptHeader.includes("application/json") && !acceptHeader.includes("text/html")) return true;
        if (fetchDestination === "empty" && fetchMode === "cors") return true;

        return false;
      }

      function isPageNavigation(req) {
        const pathname = getRequestPath(req);
        const acceptHeader = String(req.headers.accept || "").toLowerCase();
        const fetchDestination = String(req.headers["sec-fetch-dest"] || "").toLowerCase();
        const fetchMode = String(req.headers["sec-fetch-mode"] || "").toLowerCase();

        if (!isSafeMethod(req)) return false;
        if (isStaticRequest(req) || isHeavyRequest(req) || isBackgroundRequest(req)) return false;

        if (exactPageRoutes.has(pathname)) return true;
        if (
          pathname.startsWith("/watch/") ||
          pathname.startsWith("/search/") ||
          pathname.startsWith("/channel/") ||
          pathname.startsWith("/user/") ||
          pathname.startsWith("/playlist")
        ) {
          return true;
        }

        if (acceptHeader.includes("text/html")) return true;
        if (fetchDestination === "document" || fetchMode === "navigate") return true;

        return false;
      }

      function shouldServeCaptchaHtml(req) {
        if (req.method !== "GET") return false;
        const pathname = getRequestPath(req);
        if (isLocalStaticAsset(pathname) || isMediaProxyPathname(pathname)) return false;

        const accept = String(req.headers.accept || "").toLowerCase();
        const dest = String(req.headers["sec-fetch-dest"] || "").toLowerCase();
        const mode = String(req.headers["sec-fetch-mode"] || "").toLowerCase();

        if (pathname.startsWith("/api/") || pathname.startsWith("/proxy/")) {
          return accept.includes("text/html") && (dest === "document" || !dest);
        }

        if (dest === "document" || dest === "iframe" || mode === "navigate") return true;
        if (accept.includes("text/html") || accept.includes("application/xhtml+xml")) return true;
        return false;
      }

      function classifyRequest(req) {
        if (isStatusRequest(req)) return "status";
        if (isStaticRequest(req)) return "static";
        if (isHeavyRequest(req)) return "heavy";
        if (isBackgroundRequest(req)) return "background";
        if (isPageNavigation(req)) return "page";
        return "other";
      }

      function getKindCost(kind, req) {
        let cost = resourceConfig.requestCost[kind] || resourceConfig.requestCost.other;

        if (isKnownBot(req.headers["user-agent"])) cost *= 0.5;
        if (isCloudflareIp(cleanIp(req.socket.remoteAddress || ""))) cost *= 0.85;

        return cost;
      }

      function normalizeIpAddress(value) {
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

      function toIpv6Prefix(ip) {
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

      function getClientKey(req) {
        if (req.pokeClientKeyCache) return req.pokeClientKeyCache;

        const remoteIp = normalizeIpAddress(cleanIp(req.socket?.remoteAddress || ""));
        const trustProxyEnabled = Boolean(app.get("trust proxy"));
        const fromTrustedProxy =
          trustProxyEnabled || isCloudflareIp(remoteIp) || isPrivateIp(remoteIp);

        const candidates = [];
        if (fromTrustedProxy) {
          if (isCloudflareIp(remoteIp) || trustProxyEnabled) {
            candidates.push(req.headers["cf-connecting-ip"]);
          }
          candidates.push(req.headers["x-real-ip"]);
          const xff = req.headers["x-forwarded-for"];
          if (Array.isArray(xff)) {
            for (const item of xff) {
              for (const part of String(item).split(",")) candidates.push(part);
            }
          } else if (typeof xff === "string") {
            for (const part of xff.split(",")) candidates.push(part);
          }
          candidates.push(req.ip);
        }
        candidates.push(remoteIp);

        for (const raw of candidates) {
          const ip = normalizeIpAddress(typeof raw === "string" ? raw : "");
          if (ip) {
            const key = net.isIP(ip) === 6 ? toIpv6Prefix(ip) : ip;
            req.pokeClientKeyCache = key;
            return key;
          }
        }

        req.pokeClientKeyCache = "unknown";
        return "unknown";
      }

      function sendShieldIpc(type, data) {
        if (enableCluster && cluster.isWorker && typeof process.send === "function") {
          try {
            process.send({ type, data });
          } catch {}
        }
      }

      function markShieldChallengeUsed(signature, expiresAtMs, shouldBroadcast) {
        const now = Date.now();
        if (usedShieldChallenges.size >= SHIELD_MAX_USED_CHALLENGES) {
          for (const [k, exp] of usedShieldChallenges) {
            if (exp <= now) usedShieldChallenges.delete(k);
          }
          while (usedShieldChallenges.size >= SHIELD_MAX_USED_CHALLENGES) {
            const oldestKey = usedShieldChallenges.keys().next().value;
            if (oldestKey === undefined) break;
            usedShieldChallenges.delete(oldestKey);
          }
        }
        usedShieldChallenges.set(signature, expiresAtMs);
        if (shouldBroadcast) {
          sendShieldIpc("shield_challenge_used", { signature, expiresAt: expiresAtMs });
        }
      }

      function isWatchTokenOverShared(nonce, clientKey, now) {
        if (typeof nonce !== "string" || !nonce) return false;
        let entry = watchTokenIps.get(nonce);
        if (!entry || entry.expiresAt <= now) {
          if (watchTokenIps.size >= SHIELD_MAX_WATCH_TOKEN_IPS) {
            for (const [k, v] of watchTokenIps) {
              if (v.expiresAt <= now) watchTokenIps.delete(k);
            }
            while (watchTokenIps.size >= SHIELD_MAX_WATCH_TOKEN_IPS) {
              const oldest = watchTokenIps.keys().next().value;
              if (oldest === undefined) break;
              watchTokenIps.delete(oldest);
            }
          }
          entry = { ips: new Set([clientKey]), expiresAt: now + SHIELD_PASS_MAX_TTL_SECONDS * 1000 };
          watchTokenIps.set(nonce, entry);
          return false;
        }
        entry.ips.add(clientKey);
        return entry.ips.size > 3;
      }

      function verifyClientShieldPass(req, clientKey, invalidBeforeMs, allowWatchCookie) {
        const keys = getShieldKeys();
        const maxTtlSeconds = Math.max(getShieldPassTtlSeconds(), SHIELD_PASS_MAX_TTL_SECONDS);
        const expectedKeyHash = getClientKeyHash(keys, clientKey);

        const shieldCookies = getCookieValues(req, SHIELD_COOKIE_NAME);
        for (const value of shieldCookies) {
          const parsed = verifyTokenWithSecret(
            value,
            keys.shieldCookieSecret,
            SHIELD_TOKEN_VERSION,
            maxTtlSeconds
          );
          if (
            parsed &&
            !parsed.p &&
            parsed.k === expectedKeyHash &&
            parsed.iatMs >= invalidBeforeMs
          ) {
            return { valid: true, viaFallback: false, issuedAtMs: parsed.iatMs };
          }
        }

        const rawFallback = typeof req.query?._pokeshield === "string" ? req.query._pokeshield : "";
        if (rawFallback) {
          const parsedFallback = verifyTokenWithSecret(
            rawFallback,
            keys.shieldCookieSecret,
            SHIELD_TOKEN_VERSION,
            SHIELD_FALLBACK_TTL_SECONDS
          );
          if (
            parsedFallback &&
            typeof parsedFallback.p === "string" &&
            parsedFallback.p === req.path &&
            parsedFallback.k === expectedKeyHash &&
            parsedFallback.iatMs >= invalidBeforeMs
          ) {
            return { valid: true, viaFallback: true, issuedAtMs: parsedFallback.iatMs };
          }
        }

        if (allowWatchCookie) {
          const now = Date.now();
          const watchCookies = getCookieValues(req, WATCH_ALTCHA_COOKIE_NAME);
          for (const value of watchCookies) {
            const parsedWatch = verifyTokenWithSecret(
              value,
              keys.watchCookieSecret,
              WATCH_TOKEN_VERSION,
              SHIELD_PASS_MAX_TTL_SECONDS
            );
            if (
              parsedWatch &&
              !parsedWatch.p &&
              parsedWatch.iatMs >= invalidBeforeMs &&
              !isWatchTokenOverShared(parsedWatch.n, clientKey, now)
            ) {
              return { valid: true, viaFallback: false, issuedAtMs: parsedWatch.iatMs };
            }
          }
        }

        return { valid: false, viaFallback: false, issuedAtMs: 0 };
      }

      function getLocalLoadLevel() {
        const clusterLevel = globalClusterStats?.shield?.loadLevel || "healthy";
        const primaryCpuState = globalClusterStats?.primary?.cpuState || "healthy";
        const localState = resourceState.state;
        const workerCpu = resourceState.cpu?.processPercentEwma || 0;

        if (
          localState === "critical" ||
          clusterLevel === "critical" ||
          primaryCpuState === "panic" ||
          primaryCpuState === "critical" ||
          workerCpu >= workerCpuHardLimitPercent
        ) {
          return "critical";
        }

        if (
          localState === "stressed" ||
          clusterLevel === "stressed" ||
          primaryCpuState === "stressed" ||
          workerCpu >= workerCpuSoftLimitPercent
        ) {
          return "stressed";
        }

        if (localState === "warm" || clusterLevel === "warm" || primaryCpuState === "warm") {
          return "warm";
        }

        return "healthy";
      }

      function upsertLocalProtectedPath(routePath, expiresAt, rps, reason, shouldBroadcast) {
        const existing = localProtectedPaths.get(routePath);
        if (existing) {
          existing.expiresAt = Math.max(existing.expiresAt, expiresAt);
          existing.rps = Math.max(existing.rps, rps || 0);
          existing.reason = reason || existing.reason;
        } else {
          if (localProtectedPaths.size >= SHIELD_MAX_PROTECTED_PATHS) {
            const oldestKey = localProtectedPaths.keys().next().value;
            if (oldestKey !== undefined) localProtectedPaths.delete(oldestKey);
          }
          localProtectedPaths.set(routePath, {
            expiresAt,
            rps: rps || 0,
            reason: reason || "heavy-load-hot-path"
          });
        }
        if (shouldBroadcast) {
          sendShieldIpc("shield_path_hot", { path: routePath, expiresAt, rps, reason });
        }
      }

      function getProtectedPathEntry(normalizedPath, now) {
        const syncedDirect = syncedProtectedPaths.get(normalizedPath);
        if (syncedDirect && syncedDirect.expiresAt > now) return syncedDirect;

        const localDirect = localProtectedPaths.get(normalizedPath);
        if (localDirect && localDirect.expiresAt > now) return localDirect;

        const syncedWildcard = syncedProtectedPaths.get("/*");
        if (syncedWildcard && syncedWildcard.expiresAt > now) return syncedWildcard;

        const localWildcard = localProtectedPaths.get("/*");
        if (localWildcard && localWildcard.expiresAt > now) return localWildcard;

        return null;
      }

      function getActiveProtectedPathsList(now) {
        const merged = new Map();
        for (const [routePath, entry] of localProtectedPaths) {
          if (entry.expiresAt <= now) {
            localProtectedPaths.delete(routePath);
            continue;
          }
          merged.set(routePath, { path: routePath, expiresAt: entry.expiresAt, rps: roundNumber(entry.rps, 2), reason: entry.reason });
        }
        for (const [routePath, entry] of syncedProtectedPaths) {
          if (entry.expiresAt <= now) {
            syncedProtectedPaths.delete(routePath);
            continue;
          }
          const cur = merged.get(routePath);
          if (!cur || entry.expiresAt > cur.expiresAt) {
            merged.set(routePath, { path: routePath, expiresAt: entry.expiresAt, rps: roundNumber(entry.rps, 2), reason: entry.reason });
          }
        }
        return Array.from(merged.values()).sort((a, b) => b.rps - a.rps);
      }

      function mergeLocalIpBan(incoming) {
        if (!incoming || typeof incoming.key !== "string" || !incoming.key) return null;
        const now = Date.now();
        const existing = ipBans.get(incoming.key);

        if (!existing) {
          if (ipBans.size >= SHIELD_MAX_IP_BANS) {
            sweepShieldMaps(now);
            while (ipBans.size >= SHIELD_MAX_IP_BANS) {
              const oldestKey = ipBans.keys().next().value;
              if (oldestKey === undefined) break;
              ipBans.delete(oldestKey);
            }
          }
          const record = {
            key: incoming.key,
            mode: incoming.mode === "hard" ? "hard" : incoming.mode === "cleared" ? "cleared" : "captcha",
            bannedAt: Number(incoming.bannedAt) || now,
            expiresAt: Number(incoming.expiresAt) || 0,
            captchaRequiredAfterHardUntil: Number(incoming.captchaRequiredAfterHardUntil) || 0,
            invalidBeforeMs: Number(incoming.invalidBeforeMs) || 0,
            strikes: Number(incoming.strikes) || 0,
            lastStrikeAt: Number(incoming.lastStrikeAt) || now,
            blockedWhileBanned: 0,
            failedVerifies: 0,
            failedVerifyWindowStart: now,
            reason: String(incoming.reason || "flood")
          };
          ipBans.set(incoming.key, record);
          return record;
        }

        const existingHardActive = existing.mode === "hard" && existing.expiresAt > now;
        const incomingHard = incoming.mode === "hard" && (Number(incoming.expiresAt) || 0) > now;

        if (incomingHard || existingHardActive) {
          existing.mode = "hard";
          existing.expiresAt = Math.max(
            existingHardActive ? existing.expiresAt : 0,
            incomingHard ? Number(incoming.expiresAt) || 0 : 0
          );
          existing.captchaRequiredAfterHardUntil = Math.max(
            existing.captchaRequiredAfterHardUntil || 0,
            Number(incoming.captchaRequiredAfterHardUntil) || 0
          );
        } else if (incoming.mode === "captcha" && (Number(incoming.expiresAt) || 0) > now) {
          existing.mode = "captcha";
          existing.expiresAt = Math.max(existing.expiresAt || 0, Number(incoming.expiresAt) || 0);
        }

        existing.bannedAt = Math.max(existing.bannedAt || 0, Number(incoming.bannedAt) || 0);
        existing.invalidBeforeMs = Math.max(
          existing.invalidBeforeMs || 0,
          Number(incoming.invalidBeforeMs) || 0
        );
        existing.strikes = Math.max(existing.strikes || 0, Number(incoming.strikes) || 0);
        existing.lastStrikeAt = Math.max(existing.lastStrikeAt || 0, Number(incoming.lastStrikeAt) || 0);
        if (incoming.reason) existing.reason = String(incoming.reason);
        return existing;
      }

      function getNormalizedIpBan(clientKey, now) {
        const ban = ipBans.get(clientKey);
        if (!ban) return null;

        if (ban.mode === "hard") {
          if (ban.expiresAt > now) return ban;
          if (ban.captchaRequiredAfterHardUntil > now) {
            ban.mode = "captcha";
            ban.bannedAt = now;
            ban.expiresAt = ban.captchaRequiredAfterHardUntil;
            ban.captchaRequiredAfterHardUntil = 0;
            ban.invalidBeforeMs = Math.max(ban.invalidBeforeMs || 0, now + 1);
            ban.blockedWhileBanned = 0;
            ban.reason = "post-hard-ban-verification";
            return ban;
          }
          ban.mode = "cleared";
          ban.expiresAt = 0;
          ban.captchaRequiredAfterHardUntil = 0;
          return ban;
        }

        if (ban.mode === "captcha" && ban.expiresAt <= now) {
          ban.mode = "cleared";
          ban.expiresAt = 0;
          ban.blockedWhileBanned = 0;
        }

        if (ban.mode === "cleared" && ban.strikes > 0 && now - ban.lastStrikeAt > SHIELD_STRIKE_RESET_MS) {
          ban.strikes = 0;
        }

        return ban;
      }

      function issueIpCaptchaBan(clientKey, reason, now) {
        let ban = getNormalizedIpBan(clientKey, now);
        if (ban && ban.mode === "hard" && ban.expiresAt > now) {
          return ban;
        }

        if (!ban) {
          if (ipBans.size >= SHIELD_MAX_IP_BANS) {
            sweepShieldMaps(now);
            while (ipBans.size >= SHIELD_MAX_IP_BANS) {
              const oldestKey = ipBans.keys().next().value;
              if (oldestKey === undefined) break;
              ipBans.delete(oldestKey);
            }
          }
          ban = {
            key: clientKey,
            mode: "captcha",
            bannedAt: now,
            expiresAt: now + SHIELD_CAPTCHA_BAN_TTL_MS,
            captchaRequiredAfterHardUntil: 0,
            invalidBeforeMs: now + 1,
            strikes: 1,
            lastStrikeAt: now,
            blockedWhileBanned: 0,
            failedVerifies: 0,
            failedVerifyWindowStart: now,
            reason
          };
          ipBans.set(clientKey, ban);
        } else {
          const strikeDecayed = now - ban.lastStrikeAt > SHIELD_STRIKE_RESET_MS;
          ban.strikes = strikeDecayed ? 1 : ban.strikes + 1;
          ban.lastStrikeAt = now;
          ban.bannedAt = now;
          ban.invalidBeforeMs = Math.max(ban.invalidBeforeMs || 0, now + 1);
          ban.blockedWhileBanned = 0;
          ban.reason = reason;

          if (ban.strikes >= 4) {
            return issueIpHardBan(clientKey, "repeated-flood-after-captcha", now);
          }

          ban.mode = "captcha";
          ban.expiresAt = now + SHIELD_CAPTCHA_BAN_TTL_MS;
        }

        shieldStats.captchaBansIssued++;
        console.warn(
          "[POKE-shield] captcha IP ban issued " +
          JSON.stringify({ ip: anonymizeIp(clientKey), strikes: ban.strikes, reason })
        );
        sendShieldIpc("shield_ip_ban", {
          key: ban.key,
          mode: ban.mode,
          bannedAt: ban.bannedAt,
          expiresAt: ban.expiresAt,
          captchaRequiredAfterHardUntil: ban.captchaRequiredAfterHardUntil,
          invalidBeforeMs: ban.invalidBeforeMs,
          strikes: ban.strikes,
          lastStrikeAt: ban.lastStrikeAt,
          reason: ban.reason
        });
        return ban;
      }

      function issueIpHardBan(clientKey, reason, now) {
        let ban = getNormalizedIpBan(clientKey, now);
        const strikeIndex = Math.min(
          SHIELD_HARD_BAN_DURATIONS_MS.length - 1,
          Math.max(0, (ban ? ban.strikes : 1) - 1)
        );
        const durationMs = SHIELD_HARD_BAN_DURATIONS_MS[strikeIndex];
        const expiresAt = now + durationMs;
        const captchaAfterUntil = expiresAt + SHIELD_CAPTCHA_BAN_TTL_MS;

        if (!ban) {
          if (ipBans.size >= SHIELD_MAX_IP_BANS) {
            sweepShieldMaps(now);
            while (ipBans.size >= SHIELD_MAX_IP_BANS) {
              const oldestKey = ipBans.keys().next().value;
              if (oldestKey === undefined) break;
              ipBans.delete(oldestKey);
            }
          }
          ban = {
            key: clientKey,
            mode: "hard",
            bannedAt: now,
            expiresAt,
            captchaRequiredAfterHardUntil: captchaAfterUntil,
            invalidBeforeMs: now + 1,
            strikes: 1,
            lastStrikeAt: now,
            blockedWhileBanned: 0,
            failedVerifies: 0,
            failedVerifyWindowStart: now,
            reason
          };
          ipBans.set(clientKey, ban);
        } else {
          ban.mode = "hard";
          ban.bannedAt = now;
          ban.expiresAt = Math.max(ban.expiresAt || 0, expiresAt);
          ban.captchaRequiredAfterHardUntil = Math.max(
            ban.captchaRequiredAfterHardUntil || 0,
            captchaAfterUntil
          );
          ban.invalidBeforeMs = Math.max(ban.invalidBeforeMs || 0, now + 1);
          ban.strikes = Math.max(1, ban.strikes);
          ban.lastStrikeAt = now;
          ban.blockedWhileBanned = 0;
          ban.reason = reason;
        }

        shieldStats.hardBansIssued++;
        console.error(
          "[POKE-shield] hard IP ban issued " +
          JSON.stringify({
            ip: anonymizeIp(clientKey),
            strikes: ban.strikes,
            durationSec: Math.round(durationMs / 1000),
            reason
          })
        );
        sendShieldIpc("shield_ip_ban", {
          key: ban.key,
          mode: ban.mode,
          bannedAt: ban.bannedAt,
          expiresAt: ban.expiresAt,
          captchaRequiredAfterHardUntil: ban.captchaRequiredAfterHardUntil,
          invalidBeforeMs: ban.invalidBeforeMs,
          strikes: ban.strikes,
          lastStrikeAt: ban.lastStrikeAt,
          reason: ban.reason
        });
        return ban;
      }

      function liftIpCaptchaBan(clientKey, now, shouldBroadcast) {
        const ban = getNormalizedIpBan(clientKey, now);
        let invalidBeforeMs = 0;
        let strikes = 0;
        let lastStrikeAt = now;
        let wasBanned = false;

        if (ban) {
          if (ban.mode === "hard" && ban.expiresAt > now) {
            return { lifted: false, issuedAtMs: now };
          }
          if (ban.mode === "captcha" && ban.expiresAt > now) {
            wasBanned = true;
          }
          ban.mode = "cleared";
          ban.expiresAt = 0;
          ban.captchaRequiredAfterHardUntil = 0;
          ban.blockedWhileBanned = 0;
          ban.failedVerifies = 0;
          invalidBeforeMs = ban.invalidBeforeMs || 0;
          strikes = ban.strikes || 0;
          lastStrikeAt = ban.lastStrikeAt || now;
        }

        const tracker = floodTrackers.get(clientKey);
        if (tracker) {
          tracker.burstStart = now;
          tracker.burstRaw = 0;
          tracker.burstWeight = 0;
          tracker.samePathCount = 0;
          tracker.windowStart = now;
          tracker.windowRaw = 0;
          tracker.windowWeight = 0;
          tracker.postSolveGraceUntil = now + SHIELD_POST_SOLVE_GRACE_MS;
        } else {
          floodTrackers.set(clientKey, {
            burstStart: now,
            burstRaw: 0,
            burstWeight: 0,
            samePath: "",
            samePathCount: 0,
            windowStart: now,
            windowRaw: 0,
            windowWeight: 0,
            lastSeen: now,
            postSolveGraceUntil: now + SHIELD_POST_SOLVE_GRACE_MS
          });
        }

        const issuedAtMs = Math.max(now, invalidBeforeMs);
        if (wasBanned) {
          shieldStats.unbannedViaCaptcha++;
        }
        if (shouldBroadcast) {
          sendShieldIpc("shield_ip_unban", {
            key: clientKey,
            solvedAt: issuedAtMs,
            invalidBeforeMs,
            strikes,
            lastStrikeAt
          });
        }
        return { lifted: true, wasBanned, issuedAtMs };
      }

      function recordFailedShieldVerify(clientKey, now) {
        shieldStats.failed++;
        let ban = getNormalizedIpBan(clientKey, now);
        if (!ban) {
          ban = {
            key: clientKey,
            mode: "cleared",
            bannedAt: 0,
            expiresAt: 0,
            captchaRequiredAfterHardUntil: 0,
            invalidBeforeMs: 0,
            strikes: 0,
            lastStrikeAt: now,
            blockedWhileBanned: 0,
            failedVerifies: 1,
            failedVerifyWindowStart: now,
            reason: "failed-verify"
          };
          ipBans.set(clientKey, ban);
          return;
        }

        if (now - (ban.failedVerifyWindowStart || 0) > SHIELD_FAILED_VERIFY_WINDOW_MS) {
          ban.failedVerifyWindowStart = now;
          ban.failedVerifies = 1;
        } else {
          ban.failedVerifies = (ban.failedVerifies || 0) + 1;
        }

        if (ban.failedVerifies >= SHIELD_MAX_FAILED_VERIFIES) {
          ban.strikes = Math.max(1, (ban.strikes || 0) + 1);
          issueIpHardBan(clientKey, "repeated-captcha-verify-failures", now);
        }
      }

      function recordIpFloodTraffic(clientKey, normalizedPath, isStatic, isMedia, automated, now) {
        let tracker = floodTrackers.get(clientKey);
        if (!tracker) {
          if (floodTrackers.size >= resourceConfig.client.maxClientStates) {
            const oldestKey = floodTrackers.keys().next().value;
            if (oldestKey !== undefined) floodTrackers.delete(oldestKey);
          }
          tracker = {
            burstStart: now,
            burstRaw: 0,
            burstWeight: 0,
            samePath: normalizedPath,
            samePathCount: 0,
            windowStart: now,
            windowRaw: 0,
            windowWeight: 0,
            lastSeen: now,
            postSolveGraceUntil: 0
          };
          floodTrackers.set(clientKey, tracker);
        } else {
          floodTrackers.delete(clientKey);
          floodTrackers.set(clientKey, tracker);
        }

        tracker.lastSeen = now;

        if (now - tracker.burstStart >= SHIELD_FLOOD_BURST_WINDOW_MS) {
          tracker.burstStart = now;
          tracker.burstRaw = 0;
          tracker.burstWeight = 0;
          tracker.samePath = normalizedPath;
          tracker.samePathCount = 0;
        }

        if (now - tracker.windowStart >= SHIELD_FLOOD_LONG_WINDOW_MS) {
          tracker.windowStart = now;
          tracker.windowRaw = 0;
          tracker.windowWeight = 0;
        }

        const inPostSolveGrace = tracker.postSolveGraceUntil > now;
        let weight = automated ? 2.0 : 1.0;
        if (isStatic) {
          weight = inPostSolveGrace ? 0 : 0.08;
        } else if (isMedia) {
          weight = automated ? 1.0 : (inPostSolveGrace ? 0.05 : 0.22);
        }

        tracker.burstRaw += 1;
        tracker.burstWeight += weight;
        tracker.windowRaw += 1;
        tracker.windowWeight += weight;

        if (tracker.samePath === normalizedPath) {
          tracker.samePathCount += 1;
        } else {
          tracker.samePath = normalizedPath;
          tracker.samePathCount = 1;
        }

        if (tracker.burstRaw >= SHIELD_FLOOD_BURST_RAW_LIMIT) {
          return { flooded: true, reason: "extreme-burst-raw-flood", tracker };
        }
        if (tracker.burstWeight >= SHIELD_FLOOD_BURST_WEIGHT_LIMIT) {
          return { flooded: true, reason: "extreme-burst-weighted-flood", tracker };
        }
        if (tracker.windowRaw >= SHIELD_FLOOD_LONG_RAW_LIMIT) {
          return { flooded: true, reason: "sustained-raw-flood", tracker };
        }
        if (tracker.windowWeight >= SHIELD_FLOOD_LONG_WEIGHT_LIMIT) {
          return { flooded: true, reason: "sustained-weighted-flood", tracker };
        }
        if (!isStatic && !isMedia && !inPostSolveGrace && tracker.samePathCount >= SHIELD_FLOOD_SAME_PATH_LIMIT) {
          return { flooded: true, reason: "single-path-hammer-flood", tracker };
        }

        return { flooded: false, reason: "", tracker };
      }

      function countLocalBans(now) {
        let activeCaptchaBans = 0;
        let activeHardBans = 0;
        for (const ban of ipBans.values()) {
          if (ban.mode === "hard" && ban.expiresAt > now) {
            activeHardBans++;
          } else if (
            (ban.mode === "captcha" && ban.expiresAt > now) ||
            (ban.mode === "hard" && ban.expiresAt <= now && ban.captchaRequiredAfterHardUntil > now)
          ) {
            activeCaptchaBans++;
          }
        }
        return { activeCaptchaBans, activeHardBans };
      }

      function sweepShieldMaps(now) {
        for (const [sig, exp] of usedShieldChallenges) {
          if (exp <= now) usedShieldChallenges.delete(sig);
        }
        for (const [nonce, entry] of watchTokenIps) {
          if (entry.expiresAt <= now) watchTokenIps.delete(nonce);
        }
        for (const [routePath, entry] of localProtectedPaths) {
          if (entry.expiresAt <= now) localProtectedPaths.delete(routePath);
        }
        for (const [routePath, entry] of syncedProtectedPaths) {
          if (entry.expiresAt <= now) syncedProtectedPaths.delete(routePath);
        }
        for (const [key, tracker] of floodTrackers) {
          if (now - tracker.lastSeen > 60000 && tracker.postSolveGraceUntil <= now) {
            floodTrackers.delete(key);
          }
        }
        for (const [key, ban] of ipBans) {
          const hardDone = ban.mode !== "hard" || ban.expiresAt <= now;
          const postHardDone = (ban.captchaRequiredAfterHardUntil || 0) <= now;
          const captchaDone = ban.mode !== "captcha" || ban.expiresAt <= now;
          const strikeExpired = now - (ban.lastStrikeAt || 0) > SHIELD_STRIKE_RESET_MS;
          if (hardDone && postHardDone && captchaDone && strikeExpired) {
            ipBans.delete(key);
          }
        }
      }

      function applyShieldSyncMessage(message) {
        if (!message || typeof message !== "object") return;
        const now = Date.now();

        if (message.type === "cluster_stats") {
          const list = message.data?.shield?.protectedPaths;
          if (Array.isArray(list)) {
            syncedProtectedPaths.clear();
            for (const item of list) {
              if (item && typeof item.path === "string" && item.expiresAt > now) {
                syncedProtectedPaths.set(item.path, {
                  expiresAt: item.expiresAt,
                  rps: Number(item.rps) || 0,
                  reason: item.reason || "heavy-load-hot-path"
                });
              }
            }
          }
          return;
        }

        if (message.type === "shield_paths_sync") {
          const list = message.data?.protectedPaths;
          if (Array.isArray(list)) {
            syncedProtectedPaths.clear();
            for (const item of list) {
              if (item && typeof item.path === "string" && item.expiresAt > now) {
                syncedProtectedPaths.set(item.path, {
                  expiresAt: item.expiresAt,
                  rps: Number(item.rps) || 0,
                  reason: item.reason || "heavy-load-hot-path"
                });
              }
            }
          }
          return;
        }

        if (message.type === "shield_ip_ban_sync") {
          mergeLocalIpBan(message.data);
          return;
        }

        if (message.type === "shield_ip_unban_sync") {
          const data = message.data;
          if (!data || typeof data.key !== "string") return;
          const existing = getNormalizedIpBan(data.key, now);
          if (existing && existing.mode === "hard" && existing.expiresAt > now) return;
          if (existing) {
            existing.mode = "cleared";
            existing.expiresAt = 0;
            existing.captchaRequiredAfterHardUntil = 0;
            existing.blockedWhileBanned = 0;
            existing.invalidBeforeMs = Math.max(
              existing.invalidBeforeMs || 0,
              Number(data.invalidBeforeMs) || 0
            );
            existing.strikes = Math.max(existing.strikes || 0, Number(data.strikes) || 0);
            existing.lastStrikeAt = Math.max(existing.lastStrikeAt || 0, Number(data.lastStrikeAt) || now);
          }
          const tracker = floodTrackers.get(data.key);
          if (tracker) {
            tracker.burstStart = now;
            tracker.burstRaw = 0;
            tracker.burstWeight = 0;
            tracker.samePathCount = 0;
            tracker.windowStart = now;
            tracker.windowRaw = 0;
            tracker.windowWeight = 0;
            tracker.postSolveGraceUntil = now + SHIELD_POST_SOLVE_GRACE_MS;
          }
          return;
        }

        if (message.type === "shield_challenge_used_sync") {
          const sig = typeof message.data?.signature === "string" ? message.data.signature : "";
          const exp = Number(message.data?.expiresAt) || now + SHIELD_CHALLENGE_TTL_MS;
          if (sig && exp > now) {
            markShieldChallengeUsed(sig, exp, false);
          }
          return;
        }

        if (message.type === "shield_full_sync") {
          const data = message.data || {};
          if (Array.isArray(data.protectedPaths)) {
            syncedProtectedPaths.clear();
            for (const item of data.protectedPaths) {
              if (item && typeof item.path === "string" && item.expiresAt > now) {
                syncedProtectedPaths.set(item.path, {
                  expiresAt: item.expiresAt,
                  rps: Number(item.rps) || 0,
                  reason: item.reason || "heavy-load-hot-path"
                });
              }
            }
          }
          if (Array.isArray(data.ipBans)) {
            for (const ban of data.ipBans) {
              mergeLocalIpBan(ban);
            }
          }
          if (Array.isArray(data.usedChallenges)) {
            for (const pair of data.usedChallenges) {
              if (Array.isArray(pair) && typeof pair[0] === "string" && pair[1] > now) {
                markShieldChallengeUsed(pair[0], pair[1], false);
              }
            }
          }
        }
      }

      shieldSyncHandler = applyShieldSyncMessage;
      while (pendingShieldMessages.length > 0) {
        applyShieldSyncMessage(pendingShieldMessages.shift());
      }
      sendShieldIpc("shield_request_sync", {});

      function createShieldEndpointRateLimit(maxPerMinute, maxPerBurst, burstWindowMs) {
        const hits = new Map();
        setInterval(() => {
          const now = Date.now();
          for (const [key, entry] of hits) {
            if (entry.minuteResetAt <= now && entry.burstResetAt <= now) {
              hits.delete(key);
            }
          }
        }, 60000).unref();

        return function shieldEndpointRateLimit(req, res, next) {
          const now = Date.now();
          const key = getClientKey(req);
          let entry = hits.get(key);
          if (!entry) {
            if (hits.size >= 25000) {
              const oldestKey = hits.keys().next().value;
              if (oldestKey !== undefined) hits.delete(oldestKey);
            }
            entry = {
              minuteCount: 1,
              minuteResetAt: now + 60000,
              burstCount: 1,
              burstResetAt: now + burstWindowMs
            };
            hits.set(key, entry);
            return next();
          }

          if (entry.minuteResetAt <= now) {
            entry.minuteCount = 0;
            entry.minuteResetAt = now + 60000;
          }
          if (entry.burstResetAt <= now) {
            entry.burstCount = 0;
            entry.burstResetAt = now + burstWindowMs;
          }

          entry.minuteCount += 1;
          entry.burstCount += 1;

          if (entry.minuteCount > maxPerMinute || entry.burstCount > maxPerBurst) {
            const retrySec = Math.max(
              1,
              Math.ceil(
                (entry.burstCount > maxPerBurst
                  ? entry.burstResetAt - now
                  : entry.minuteResetAt - now) / 1000
              )
            );
            res.setHeader("Retry-After", String(retrySec));
            return res.status(429).send("Too Many Requests");
          }

          return next();
        };
      }

      const shieldJsonParser = modules.express.json({ limit: "32kb" });
      const shieldFormParser = modules.express.urlencoded({ extended: false, limit: "32kb" });

      function parseShieldBody(req, res, next) {
        if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
          return next();
        }
        const contentType = String(req.headers["content-type"] || "").toLowerCase();
        const parser = contentType.includes("application/x-www-form-urlencoded")
          ? shieldFormParser
          : shieldJsonParser;
        return parser(req, res, (err) => {
          if (err) {
            return res.status(400).json({ ok: false, error: "Invalid request body" });
          }
          return next();
        });
      }

      function renderShieldJsLicensePage() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>JavaScript License Information - poke</title>
</head>
<body>
    <table id="jslicense-labels1">
        <tr>
            <td><a href="/_pokeshield/altcha/widget.js">/_pokeshield/altcha/widget.js</a></td>
            <td><a href="http://www.jclark.com/xml/copying.txt">Expat</a></td>
            <td><a href="/_pokeshield/altcha/widget.src.js">/_pokeshield/altcha/widget.src.js</a></td>
        </tr>
    </table>
</body>
</html>`;
      }

      function renderShieldGatePage(returnTo, widgetIsModule, mode) {
        const isIpBan = mode === "ip-ban";
        const safeReturnTo = escapeAttr(returnTo);
        const scriptTag = widgetIsModule
          ? '<script async defer src="/_pokeshield/altcha/widget.js" type="module"></script>'
          : '<script async defer src="/_pokeshield/altcha/widget.js"></script>';
        const pageTitle = isIpBan ? "whoa there! - poke" : "hold up! - poke";
        const headingText = isIpBan ? "whoa there!" : "hold up!";
        const bodyMessage = isIpBan
          ? "your ip sent way too many requests at once and got temporarily banned. solve this quick captcha to prove you're real and lift the ban!"
          : "poke is under heavy load right now and this page is getting way too many requests. quick bot check so real ones can get right through!";
        const buttonLabel = isIpBan ? "unban & continue" : "continue";

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${pageTitle}</title>
    <link rel="icon" href="/css/yt-ukraine.svg?v=3" />
    <link rel="jslicense" href="/_pokeshield/altcha/jslicense" />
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
            <h1 class="error-title">${headingText}</h1>
            <p class="error-message">${bodyMessage}</p>
            <form id="altcha-form" class="altcha-form" method="POST" action="/_pokeshield/altcha/verify">
                <input type="hidden" name="returnTo" value="${safeReturnTo}" />
                <altcha-widget
                    id="altcha-widget"
                    challenge="/_pokeshield/altcha/challenge"
                    auto="onload"
                    name="altcha"
                    display="standard"
                    type="checkbox"
                ></altcha-widget>
                <noscript>
                    <p class="error-status is-error">please turn on javascript to solve this captcha.</p>
                </noscript>
                <p id="altcha-status" class="error-status" aria-live="polite">checking if you're real...</p>
                <button id="altcha-continue" class="continue-btn" type="submit" hidden>${buttonLabel}</button>
            </form>
        </div>
        <div class="error-mascot">
            <img src="/static/poke-mascot-new.webp?v=2" alt="Poke Mascot">
        </div>
    </div>

    <script>
        (function () {
            var widget = document.getElementById("altcha-widget");
            var form = document.getElementById("altcha-form");
            var statusEl = document.getElementById("altcha-status");
            var continueBtn = document.getElementById("altcha-continue");
            var submitting = false;
            var storageKey = "pokeShieldPending";
            var namePrefix = "__pokeShieldPending:";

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

            var hasQueryToken = Boolean(currentUrlObj && currentUrlObj.searchParams.has("_pokeshield"));
            if (hasQueryToken && currentUrlObj) {
                currentUrlObj.searchParams.delete("_pokeshield");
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
                setStatus("verified! redirecting...", false);
                currentUrlObj.searchParams.set("_pokeshield", pending.token);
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
                setStatus("verified! loading page...", false);
                try {
                    var resp = await fetch("/_pokeshield/altcha/verify", {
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
                } catch (err) {
                    submitting = false;
                    setStatus(
                        (err && err.message) || "verification did not go through, please try again!",
                        true
                    );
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
    </script>
    ${scriptTag}
</body>
</html>`;
      }

      function renderHardBanPage(retryAfterSeconds) {
        const mins = Math.max(1, Math.ceil(retryAfterSeconds / 60));
        const waitText = mins === 1 ? "about 1 minute" : `about ${mins} minutes`;

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ip banned - poke</title>
    <style>
        :root { color-scheme: dark; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: #0f0f0f;
            color: #f1f1f1;
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
        }
        .box {
            max-width: 560px;
            width: 100%;
            background: #181818;
            border: 1px solid #303030;
            border-radius: 16px;
            padding: 32px;
        }
        h1 {
            font-size: 2.2rem;
            font-weight: 900;
            margin-bottom: 14px;
            color: #ffabcc;
        }
        p {
            font-size: 1rem;
            line-height: 1.6;
            color: #bbbbbb;
        }
    </style>
</head>
<body>
    <div class="box">
        <h1>ip temporarily banned</h1>
        <p>your ip sent far too many requests and ignored captcha verification. please wait ${waitText} before trying again.</p>
    </div>
</body>
</html>`;
      }

      function sendHardBanResponse(req, res, ban, now) {
        shieldStats.hardBansBlocked++;
        const retryAfterSec = Math.max(1, Math.ceil((ban.expiresAt - now) / 1000));
        res.set("Retry-After", String(retryAfterSec));
        res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
        res.set("Pragma", "no-cache");
        res.set("X-Robots-Tag", "noindex, nofollow");
        res.set("X-Poke-Ip-Ban", "hard");
        res.set("Connection", "close");

        if (req.method === "HEAD") {
          return res.status(403).end();
        }
        const accept = String(req.headers.accept || "").toLowerCase();
        if (accept.includes("application/json") && !accept.includes("text/html")) {
          return res.status(403).json({
            error: "ip_banned",
            message: "Your IP has been temporarily banned due to excessive requests.",
            retry_after: retryAfterSec
          });
        }
        if (shouldServeCaptchaHtml(req)) {
          return res.status(403).type("html").send(renderHardBanPage(retryAfterSec));
        }
        return res.status(403).send("IP temporarily banned due to excessive requests.");
      }

      function sendShieldCaptchaChallengeResponse(req, res, mode, retryAfterSeconds) {
        const isIpBan = mode === "ip-ban";
        if (isIpBan) {
          shieldStats.challengedIpBan++;
        } else {
          shieldStats.challengedHotPath++;
        }

        res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
        res.set("Pragma", "no-cache");
        res.set("X-Robots-Tag", "noindex, nofollow");
        res.set("X-Poke-Captcha-Required", "1");
        res.set("X-Poke-Shield-Mode", mode);
        if (isIpBan) {
          res.set("X-Poke-Ip-Ban", "captcha");
        }

        const assets = shieldCaptchaEnabled ? getShieldWidgetAssets() : null;
        const altchaLib = shieldCaptchaEnabled ? getShieldAltchaLib() : null;

        if (!assets || !altchaLib || !shouldServeCaptchaHtml(req)) {
          const status = isIpBan ? 403 : 429;
          res.set("Retry-After", String(retryAfterSeconds || 10));
          if (req.method === "HEAD") {
            return res.status(status).end();
          }
          const accept = String(req.headers.accept || "").toLowerCase();
          if (accept.includes("application/json") && !accept.includes("text/html")) {
            return res.status(status).json({
              error: isIpBan ? "ip_captcha_ban" : "captcha_required",
              message: isIpBan
                ? "Your IP was temporarily banned for flooding. Open a page in a browser to solve the captcha and lift the ban."
                : "This path is under heavy load and requires captcha verification.",
              retry_after: retryAfterSeconds || 10
            });
          }
          return res
            .status(status)
            .send(
              isIpBan
                ? "Your IP is temporarily banned due to too many requests. Solve the captcha in your browser to unban."
                : "Too many requests on this path. Captcha verification required."
            );
        }

        const returnTo = sanitizeShieldReturnTo(req.originalUrl || req.url || "/");
        return res
          .status(200)
          .type("html")
          .send(renderShieldGatePage(returnTo, assets.isModule, mode));
      }

      function sendCachedShieldJsAsset(req, res, asset, fallbackLabel) {
        if (!asset) {
          return res.status(500).send(`${fallbackLabel} unavailable`);
        }
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.setHeader("ETag", asset.etag);
        if (req.headers["if-none-match"] === asset.etag) {
          return res.status(304).end();
        }
        return res.status(200).send(asset.buffer);
      }

      const shieldChallengeLimiter = createShieldEndpointRateLimit(20, 6, 5000);
      const shieldVerifyLimiter = createShieldEndpointRateLimit(20, 8, 5000);

      app.get("/_pokeshield/altcha/jslicense", function (req, res) {
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.status(200).type("html").send(renderShieldJsLicensePage());
      });

      app.get("/_pokeshield/altcha/widget.js", function (req, res) {
        const assets = getShieldWidgetAssets();
        return sendCachedShieldJsAsset(req, res, assets?.widget, "ALTCHA widget");
      });

      app.get("/_pokeshield/altcha/widget.src.js", function (req, res) {
        const assets = getShieldWidgetAssets();
        return sendCachedShieldJsAsset(req, res, assets?.source, "ALTCHA widget source");
      });

      app.get("/_pokeshield/altcha/challenge", shieldChallengeLimiter, async function (req, res) {
        const now = Date.now();
        const clientKey = getClientKey(req);
        const ban = getNormalizedIpBan(clientKey, now);

        if (ban && ban.mode === "hard" && ban.expiresAt > now) {
          return sendHardBanResponse(req, res, ban, now);
        }

        const altchaLib = getShieldAltchaLib();
        if (!shieldCaptchaEnabled || !altchaLib) {
          return res.status(503).json({ error: "Captcha unavailable" });
        }

        try {
          const { createChallenge, pbkdf2 } = altchaLib;
          const keys = getShieldKeys();
          const isCaptchaBanned = Boolean(ban && ban.mode === "captcha" && ban.expiresAt > now);
          const configuredCost = Number(config?.altchaCost);
          const baseCost =
            Number.isInteger(configuredCost) && configuredCost >= 100 && configuredCost <= 50000
              ? configuredCost
              : 1500;
          const cost = isCaptchaBanned ? Math.min(50000, Math.max(baseCost, 2500)) : baseCost;
          const counter = isCaptchaBanned
            ? crypto.randomInt(3000, 6000)
            : crypto.randomInt(1500, 3500);

          const challenge = await createChallenge({
            algorithm: "PBKDF2/SHA-256",
            cost,
            counter,
            deriveKey: pbkdf2.deriveKey,
            expiresAt: new Date(now + SHIELD_CHALLENGE_TTL_MS),
            hmacSignatureSecret: keys.signatureSecret,
            hmacKeySignatureSecret: keys.keySignatureSecret
          });

          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
          res.setHeader("Pragma", "no-cache");
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
          return res.status(200).json(challenge);
        } catch (err) {
          console.error("[POKE-shield] challenge error:", err);
          return res.status(500).json({ error: "Failed to create challenge" });
        }
      });

      app.post(
        "/_pokeshield/altcha/verify",
        shieldVerifyLimiter,
        parseShieldBody,
        async function (req, res) {
          const now = Date.now();
          const clientKey = getClientKey(req);
          const ban = getNormalizedIpBan(clientKey, now);

          if (ban && ban.mode === "hard" && ban.expiresAt > now) {
            return sendHardBanResponse(req, res, ban, now);
          }

          const isFetchRequest =
            req.headers["x-altcha-fetch"] === "1" ||
            String(req.headers["content-type"] || "")
              .toLowerCase()
              .includes("application/json");
          const returnTo = sanitizeShieldReturnTo(req.body?.returnTo || req.query?.returnTo);
          const targetPath = returnTo.split("?")[0];

          function failVerify(statusCode, errorMsg) {
            recordFailedShieldVerify(clientKey, Date.now());
            if (isFetchRequest) {
              return res.status(statusCode).json({ ok: false, error: errorMsg });
            }
            return res.redirect(303, returnTo);
          }

          const altchaLib = getShieldAltchaLib();
          if (!shieldCaptchaEnabled || !altchaLib) {
            return failVerify(503, "Captcha unavailable");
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
          if (usedShieldChallenges.has(challengeSig)) {
            return failVerify(400, "Challenge already used");
          }

          try {
            const { verifySolution, pbkdf2 } = altchaLib;
            const keys = getShieldKeys();
            const result = await verifySolution({
              challenge: parsed.challenge,
              solution: parsed.solution,
              deriveKey: pbkdf2.deriveKey,
              hmacSignatureSecret: keys.signatureSecret,
              hmacKeySignatureSecret: keys.keySignatureSecret
            });

            if (!result || result.verified !== true) {
              return failVerify(403, "Verification failed");
            }
            if (usedShieldChallenges.has(challengeSig)) {
              return failVerify(400, "Challenge already used");
            }

            const verifyNow = Date.now();
            const freshBan = getNormalizedIpBan(clientKey, verifyNow);
            if (freshBan && freshBan.mode === "hard" && freshBan.expiresAt > verifyNow) {
              return sendHardBanResponse(req, res, freshBan, verifyNow);
            }

            const expiresAtSec = Number(parsed.challenge.parameters.expiresAt);
            const expiresAtMs =
              Number.isFinite(expiresAtSec) && expiresAtSec > 0
                ? expiresAtSec * 1000
                : verifyNow + SHIELD_CHALLENGE_TTL_MS;
            markShieldChallengeUsed(challengeSig, expiresAtMs, true);

            const liftResult = liftIpCaptchaBan(clientKey, verifyNow, true);
            if (!liftResult.lifted) {
              return failVerify(403, "IP is temporarily banned");
            }

            shieldStats.solved++;
            const passTtlSeconds = getShieldPassTtlSeconds();
            setShieldPassCookies(req, res, keys, clientKey, passTtlSeconds, liftResult.issuedAtMs);

            const clientState = clientStates.get(clientKey);
            if (clientState && clientState.cooldownUntil <= verifyNow) {
              clientState.cooldownLevel = 0;
            }

            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
            const fallbackToken = signShieldFallbackToken(
              keys,
              clientKey,
              targetPath,
              liftResult.issuedAtMs
            );

            if (isFetchRequest) {
              return res.status(200).json({ ok: true, token: fallbackToken });
            }
            return res.redirect(303, returnTo);
          } catch (err) {
            console.error("[POKE-shield] verification error:", err);
            return failVerify(500, "Verification error");
          }
        }
      );

      function updateClientWindow(client, now) {
        const windowMs = resourceConfig.client.windowMs;
        const currentStart = Math.floor(now / windowMs) * windowMs;

        if (client.windowStart !== currentStart) {
          const difference = currentStart - client.windowStart;

          if (difference === windowMs) {
            client.previous = { ...client.current };
          } else {
            client.previous = { total: 0, cost: 0, heavy: 0, page: 0, rejects: 0, softPass: 0 };
          }

          client.current = { total: 0, cost: 0, heavy: 0, page: 0, rejects: 0, softPass: 0 };
          client.windowStart = currentStart;
        }
      }

      function getMetric(client, metric, now) {
        updateClientWindow(client, now);

        const windowMs = resourceConfig.client.windowMs;
        const weight = Math.max(0, 1 - ((now - client.windowStart) / windowMs));

        return client.current[metric] + (client.previous[metric] * weight);
      }

      function evictClientStateIfNeeded() {
        if (clientStates.size >= resourceConfig.client.maxClientStates) {
          const keysToEvict = Math.max(1, Math.floor(resourceConfig.client.maxClientStates * 0.1));
          let evictedCount = 0;

          for (const oldKey of clientStates.keys()) {
            clientStates.delete(oldKey);
            evictedCount++;

            if (evictedCount >= keysToEvict) break;
          }
        }
      }

      function getClientState(req, now) {
        const key = getClientKey(req);
        let client = clientStates.get(key);

        if (client) {
          clientStates.delete(key);
          clientStates.set(key, client);
        } else {
          evictClientStateIfNeeded();

          client = {
            key,
            firstSeen: now,
            lastSeen: now,
            cooldownUntil: 0,
            cooldownLevel: 0,
            lastCooldownAt: 0,
            trustedBot: false,
            currentSec: Math.floor(now / 1000),
            currentSecCount: 0,
            windowStart: Math.floor(now / resourceConfig.client.windowMs) * resourceConfig.client.windowMs,
            current: { total: 0, cost: 0, heavy: 0, page: 0, rejects: 0, softPass: 0 },
            previous: { total: 0, cost: 0, heavy: 0, page: 0, rejects: 0, softPass: 0 }
          };

          clientStates.set(key, client);
        }

        client.lastSeen = now;

        if (client.cooldownUntil > 0 && client.cooldownUntil <= now) client.cooldownUntil = 0;

        if (client.cooldownLevel > 0 && now - client.lastCooldownAt > resourceConfig.client.cooldownDecayMs) {
          client.cooldownLevel = Math.max(0, client.cooldownLevel - 1);
          client.lastCooldownAt = now;
        }

        return client;
      }

      function rememberClientRequest(req, client, kind, cost, now) {
        client.lastSeen = now;

        const userAgent = req.headers["user-agent"];
        client.trustedBot = isKnownBot(userAgent ? String(userAgent).substring(0, 160) : "");

        const second = Math.floor(now / 1000);

        if (client.currentSec !== second) {
          client.currentSec = second;
          client.currentSecCount = 0;
        }

        client.currentSecCount++;

        updateClientWindow(client, now);

        client.current.total++;
        client.current.cost += cost;

        if (kind === "heavy" || kind === "background") client.current.heavy++;
        if (kind === "page") client.current.page++;
      }

      function rememberDecision(client, decision, now) {
        updateClientWindow(client, now);

        if (decision === "reject") client.current.rejects++;
        if (decision === "page-soft-pass") client.current.softPass++;
      }

      function getClientPressure(client, now) {
        return (
          getMetric(client, "total", now) +
          (client.currentSecCount * 3) +
          (getMetric(client, "heavy", now) * 4) +
          (getMetric(client, "rejects", now) * 8) +
          getMetric(client, "cost", now)
        );
      }

      function getNoisyLimits(state) {
        if (state === "critical") {
          return {
            requests: resourceConfig.client.noisyRequestsCritical,
            cost: resourceConfig.client.noisyCostCritical
          };
        }

        if (state === "stressed") {
          return {
            requests: resourceConfig.client.noisyRequestsStressed,
            cost: resourceConfig.client.noisyCostStressed
          };
        }

        return {
          requests: resourceConfig.client.noisyRequestsWarm,
          cost: resourceConfig.client.noisyCostWarm
        };
      }

      function getHeavyLimit(state) {
        if (state === "critical") return resourceConfig.client.maxHeavyRequestsCritical;
        if (state === "stressed") return resourceConfig.client.maxHeavyRequestsStressed;
        return resourceConfig.client.maxHeavyRequestsWarm;
      }

      function clientIsAbsoluteAbuse(client, now) {
        return (
          client.currentSecCount >= resourceConfig.client.absoluteRequestsPerSecond ||
          getMetric(client, "total", now) >= resourceConfig.client.absoluteRequestsPerWindow ||
          getMetric(client, "cost", now) >= resourceConfig.client.absoluteCostPerWindow
        );
      }

      function clientIsNoisy(client, state, now) {
        const limits = getNoisyLimits(state);

        return (
          getMetric(client, "total", now) >= limits.requests ||
          getMetric(client, "cost", now) >= limits.cost ||
          getClientPressure(client, now) >= limits.cost * 1.5
        );
      }

      function applyClientCooldown(client, reason, now) {
        client.cooldownLevel++;
        client.lastCooldownAt = now;

        const cooldownMs = Math.min(
          resourceConfig.client.cooldownMaxMs,
          resourceConfig.client.cooldownBaseMs * (2 ** Math.max(0, client.cooldownLevel - 1))
        );

        client.cooldownUntil = now + cooldownMs;
        guardStats.cooldownsIssued++;

        console.error(
          "[POKE-resource] client cooldown " +
          JSON.stringify({
            reason,
            cooldownMs,
            cooldownLevel: client.cooldownLevel,
            client: {
              ip: anonymizeIp(client.key),
              requests: Math.round(getMetric(client, "total", now)),
              oneSecondRequests: client.currentSecCount,
              heavyRequests: Math.round(getMetric(client, "heavy", now)),
              rejects: Math.round(getMetric(client, "rejects", now)),
              cost: Math.round(getMetric(client, "cost", now) * 100) / 100,
              pressure: Math.round(getClientPressure(client, now) * 100) / 100
            }
          })
        );
      }

      function sampleCpuAndMemory(reason) {
        const now = Date.now();
        const currentPerf = performance.now();
        const elapsedMs = Math.max(500, currentPerf - lastSampleAt);

        const currentSampleCpu = getGlobalCpu();
        const hostCpuPercent = calculateGlobalCpuPercent(lastSampleCpu, currentSampleCpu);
        const hostCpuRatio = hostCpuPercent / 100;

        lastSampleCpu = currentSampleCpu;
        lastSampleAt = currentPerf;

        const workerCpuMetrics = typeof global.getWorkerCpuMetrics === "function"
          ? global.getWorkerCpuMetrics()
          : {
              processCpuPercent: 0,
              processCpuPercentEwma: 0,
              hostCpuPercent,
              eventLoopP99Ms: 0,
              eventLoopLagMs: 0,
              eventLoopLagEwmaMs: 0,
              eventLoopUtilization: 0,
              sustainedCpuPressureMs: 0
            };

        const eventLoopP99 = workerCpuMetrics.eventLoopLagEwmaMs || workerCpuMetrics.eventLoopP99Ms || 0;
        const eventLoopMean = workerCpuMetrics.eventLoopLagMs || eventLoopP99;

        const memory = process.memoryUsage();
        const effectiveTotal = getEffectiveMemoryLimit();
        const rssRatio = effectiveTotal > 0 ? memory.rss / effectiveTotal : 0;
        const heapRatio = effectiveTotal > 0 ? memory.heapUsed / effectiveTotal : 0;

        const kinds = Object.fromEntries(currentSecondKindCounts);

        const snapshot = {
          state: resourceState.state,
          score: resourceState.score,
          since: resourceState.since,
          sampledAt: now,
          reason: reason || "interval",
          eventLoop: {
            p99Ms: roundMs(eventLoopP99),
            meanMs: roundMs(eventLoopMean)
          },
          cpu: {
            ratio: roundRatio(hostCpuRatio),
            percent: roundMs(workerCpuMetrics.processCpuPercentEwma || workerCpuMetrics.processCpuPercent || 0),
            hostRatio: roundRatio(hostCpuRatio),
            hostPercent: roundMs(hostCpuPercent),
            processPercent: roundMs(workerCpuMetrics.processCpuPercent || 0),
            processPercentEwma: roundMs(workerCpuMetrics.processCpuPercentEwma || 0),
            eventLoopUtilization: roundRatio(workerCpuMetrics.eventLoopUtilization || 0),
            sustainedCpuPressureMs: Math.round(workerCpuMetrics.sustainedCpuPressureMs || 0)
          },
          memory: {
            rssMb: bytesToMb(memory.rss),
            heapUsedMb: bytesToMb(memory.heapUsed),
            heapTotalMb: bytesToMb(memory.heapTotal),
            externalMb: bytesToMb(memory.external),
            arrayBuffersMb: bytesToMb(memory.arrayBuffers || 0),
            rssRatio: roundRatio(rssRatio),
            heapRatio: roundRatio(heapRatio),
            effectiveTotalMb: bytesToMb(effectiveTotal),
            systemFreeMb: bytesToMb(os.freemem()),
            systemTotalMb: bytesToMb(os.totalmem()),
            constrainedMb: getConstrainedMemoryMb()
          },
          requests: {
            rps: currentSecondRequests,
            active: activeRequests.size,
            kinds
          },
          topRoutes: getTopMapEntries(currentSecondRouteCounts, resourceConfig.logging.maxTopRoutes),
          pressureReasons: []
        };

        const pressure = classifyResourcePressure(snapshot);

        snapshot.state = pressure.state;
        snapshot.score = pressure.score;
        snapshot.pressureReasons = pressure.reasons;
        snapshot.since = snapshot.state !== resourceState.state ? now : resourceState.since;

        const shouldLog = now - lastStateLogAt >= resourceConfig.logging.stateCooldownMs;

        resourceState = snapshot;

        const windowSeconds = Math.max(0.5, elapsedMs / 1000);
        const topWindowPaths = Array.from(currentWindowPathCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 40);
        const routeWindowCounts = {};
        for (const [routePath, count] of topWindowPaths) {
          routeWindowCounts[routePath] = count;
        }

        const loadLevel = getLocalLoadLevel();
        if (shieldCaptchaEnabled && loadLevel !== "healthy") {
          const threshold = SHIELD_HOT_THRESHOLDS[loadLevel] || SHIELD_HOT_THRESHOLDS.warm;
          const localScale = enableCluster
            ? Math.max(1, Number(globalClusterStats?.primary?.liveWorkerCount) || 1)
            : 1;
          for (const [routePath, count] of topWindowPaths) {
            const localRps = count / windowSeconds;
            const limit =
              (isMediaProxyPathname(routePath) ? threshold.mediaRps : threshold.normalRps) /
              Math.min(localScale, 2);
            if (localRps >= limit) {
              upsertLocalProtectedPath(
                routePath,
                now + threshold.ttlMs,
                localRps,
                `heavy-load-${loadLevel}`,
                true
              );
            }
          }
        }

        for (const [routePath, entry] of localProtectedPaths) {
          if (entry.expiresAt <= now) localProtectedPaths.delete(routePath);
        }

        currentSecondRequests = 0;
        currentSecondKindCounts = new Map();
        currentSecondRouteCounts = new Map();
        currentWindowPathCounts = new Map();

        if (process.send) {
          process.send({
            type: "worker_stats",
            data: {
              pid: process.pid,
              cpu: snapshot.cpu.processPercentEwma,
              processCpu: snapshot.cpu.processPercent,
              processCpuEwma: snapshot.cpu.processCpuPercentEwma || snapshot.cpu.processPercentEwma,
              hostCpu: snapshot.cpu.hostPercent,
              eventLoopP99Ms: snapshot.eventLoop.p99Ms,
              eventLoopUtilization: snapshot.cpu.eventLoopUtilization,
              sustainedCpuPressureMs: snapshot.cpu.sustainedCpuPressureMs,
              mem: snapshot.memory.rssMb,
              active: snapshot.requests.active,
              state: snapshot.state,
              draining: isWorkerDraining,
              routeWindow: {
                windowMs: Math.round(elapsedMs),
                counts: routeWindowCounts
              }
            }
          });
        }

        if (shouldLog) {
          lastStateLogAt = now;
          logResourceState();
        }
      }

      function classifyResourcePressure(snapshot) {
        const configSystem = resourceConfig.system;
        const reasons = [];
        let score = 0;
        let hasCritical = false;

        function addPressure(name, value, warm, stressed, critical, unit) {
          if (value >= critical) {
            score += 4;
            hasCritical = true;
            reasons.push(name + "=" + value + unit + " critical>=" + critical + unit);
            return;
          }

          if (value >= stressed) {
            score += 2;
            reasons.push(name + "=" + value + unit + " stressed>=" + stressed + unit);
            return;
          }

          if (value >= warm) {
            score += 1;
            reasons.push(name + "=" + value + unit + " warm>=" + warm + unit);
          }
        }

        addPressure("eventLoop", snapshot.eventLoop.p99Ms, configSystem.eventLoop.warmMs, configSystem.eventLoop.stressedMs, configSystem.eventLoop.criticalMs, "ms");
        addPressure("hostCpu", snapshot.cpu.hostRatio, configSystem.warmCpuRatio, configSystem.stressedCpuRatio, configSystem.criticalCpuRatio, "");
        addPressure("rssMemory", snapshot.memory.rssRatio, configSystem.warmRssRatio, configSystem.stressedRssRatio, configSystem.criticalRssRatio, "");
        addPressure("heapMemory", snapshot.memory.heapRatio, configSystem.warmHeapRatio, configSystem.stressedHeapRatio, configSystem.criticalHeapRatio, "");

        if (hasCritical || score >= 7) {
          consecutiveCriticalSpikes++;
        } else {
          consecutiveCriticalSpikes = Math.max(0, consecutiveCriticalSpikes - 1);
        }

        if (consecutiveCriticalSpikes >= 5) return { state: "critical", score, reasons };
        if (score >= 4 || consecutiveCriticalSpikes > 0) return { state: "stressed", score, reasons };
        if (score >= 2) return { state: "warm", score, reasons };

        return { state: "healthy", score, reasons };
      }

      function logResourceState() {
        if (resourceState.state === "healthy") {
          console.error("[POKE-resource] healthy");
          return;
        }

        let message = `[POKE-resource] not healthy (${resourceState.state})`;
        const details = [];

        if (resourceState.pressureReasons?.length > 0) {
          details.push("System Limits Reached: " + resourceState.pressureReasons.join(", "));
        }

        if (resourceState.topRoutes?.length > 0) {
          const topRoute = resourceState.topRoutes[0];

          if (topRoute.count > 15) {
            details.push("Too many requests in " + topRoute.key + " right now (" + topRoute.count + " requests in one second)");
          }

          const topPaths = resourceState.topRoutes
            .slice(0, 4)
            .map((route) => route.count + "x " + route.key)
            .join(", ");

          details.push("Heavy paths right now: [" + topPaths + "]");
        }

        if (details.length > 0) message += " -> Reasons: " + details.join(" | ");

        console.error(message);
      }

      function logReject(req, client, kind, reason, status, now) {
        if (now - lastRejectLogAt < resourceConfig.logging.rejectCooldownMs) return;

        lastRejectLogAt = now;

        console.error(
          "[POKE-resource] rejected " +
          JSON.stringify({
            reason,
            status,
            state: resourceState.state,
            score: resourceState.score,
            kind,
            ip: anonymizeIp(client.key),
            client: {
              requests: Math.round(getMetric(client, "total", now)),
              oneSecondRequests: client.currentSecCount,
              heavyRequests: Math.round(getMetric(client, "heavy", now)),
              pageRequests: Math.round(getMetric(client, "page", now)),
              rejects: Math.round(getMetric(client, "rejects", now)),
              cost: Math.round(getMetric(client, "cost", now) * 100) / 100,
              pressure: Math.round(getClientPressure(client, now) * 100) / 100,
              cooldownUntil: client.cooldownUntil
            },
            system: {
              eventLoop: resourceState.eventLoop,
              cpu: resourceState.cpu,
              memory: resourceState.memory
            }
          })
        );
      }

      function getRandomGuardMessage() {
        return guardMessages[Math.floor(Math.random() * guardMessages.length)];
      }

      function setResourceHeaders(res, decision) {
        res.set("X-Poke-Resource-Guard", resourceState.state);
        res.set("X-Poke-Resource-Decision", decision);
      }

      function getRetryAfterForState(state) {
        if (state === "critical") return resourceConfig.admission.retryAfterCriticalSeconds;
        if (state === "stressed") return resourceConfig.admission.retryAfterStressedSeconds;
        if (state === "warm") return resourceConfig.admission.retryAfterWarmSeconds;
        return resourceConfig.admission.retryAfterHealthyAbuseSeconds;
      }

      function sendGuardReject(req, res, client, kind, options, now) {
        rememberDecision(client, "reject", now);

        const status = options.status || 503;
        const retryAfter = options.retryAfter || resourceConfig.admission.retryAfterStressedSeconds;
        const reason = options.reason || "resource-pressure";

        if (reason === "client-cooldown") guardStats.rejectedCooldown++;
        else if (reason === "absolute-abuse") guardStats.rejectedAbuse++;
        else if (resourceState.state === "critical") guardStats.rejectedCritical++;
        else if (resourceState.state === "stressed") guardStats.rejectedStressed++;
        else guardStats.rejectedWarm++;

        logReject(req, client, kind, reason, status, now);

        res.set("Retry-After", String(retryAfter));
        res.set("Cache-Control", "no-store");
        res.set("Connection", "close");
        res.set("X-Poke-Resource-Guard", resourceState.state);
        res.set("X-Poke-Resource-Reason", reason);

        return res.status(status).send(options.message || getRandomGuardMessage());
      }

      function allowRequest(res, kind, decision) {
        if (resourceState.state === "healthy") guardStats.allowedHealthy++;
        if (resourceState.state === "warm") guardStats.allowedWarm++;
        if (resourceState.state === "stressed") guardStats.allowedStressed++;
        if (resourceState.state === "critical") guardStats.allowedCritical++;
        if (kind === "status") guardStats.allowedStatus++;
        if (kind === "static") guardStats.allowedStatic++;
        if (kind === "page") guardStats.allowedPage++;
        if (kind === "heavy" || kind === "background") guardStats.allowedHeavy++;

        setResourceHeaders(res, decision || "allow");
      }

      function getAdmissionDecision(req, client, kind, now) {
        const state = resourceState.state;

        if (state === "healthy") return { action: "allow", reason: "healthy" };

        const noisy = clientIsNoisy(client, state, now);
        const absoluteAbuse = clientIsAbsoluteAbuse(client, now);

        if (client.cooldownUntil > now) {
          return {
            action: "reject",
            reason: "client-cooldown",
            status: 429,
            retryAfter: Math.ceil((client.cooldownUntil - now) / 1000),
            message: "Too many expensive requests. Please retry shortly."
          };
        }

        if (absoluteAbuse) {
          return {
            action: "cooldown-reject",
            reason: "absolute-abuse",
            status: 429,
            retryAfter: resourceConfig.admission.retryAfterHealthyAbuseSeconds,
            message: "Too many requests. Please slow down a bit."
          };
        }

        if (kind === "status") return { action: "allow", reason: "status-pass" };
        if (kind === "static") return { action: "allow", reason: "static-pass" };

        if (req.pokeShieldVerified && !noisy) {
          return { action: "allow", reason: "verified-notspammer-pass" };
        }

        if (state === "warm") {
          if (
            (kind === "heavy" || kind === "background") &&
            noisy &&
            getMetric(client, "heavy", now) > getHeavyLimit(state)
          ) {
            return {
              action: "reject",
              reason: "warm-noisy-expensive-client",
              status: 429,
              retryAfter: getRetryAfterForState(state),
              message: "Too many expensive requests. Please retry shortly."
            };
          }

          return { action: "allow", reason: "warm-pass" };
        }

        if (state === "stressed") {
          if ((kind === "heavy" || kind === "background") && (noisy || getMetric(client, "heavy", now) > getHeavyLimit(state))) {
            return {
              action: "reject",
              reason: "stressed-heavy-shed",
              status: 429,
              retryAfter: getRetryAfterForState(state),
              message: "Server is protecting response time. Please retry shortly."
            };
          }

          return { action: "allow", reason: "stressed-light-pass" };
        }

        if (state === "critical") {
          if (kind === "page") {
            if (!noisy && getMetric(client, "softPass", now) < resourceConfig.client.pageSoftPassesPerWindow) {
              return { action: "allow-soft-page", reason: "critical-page-soft-pass" };
            }

            return {
              action: "reject",
              reason: "critical-noisy-page-client",
              status: 503,
              retryAfter: getRetryAfterForState(state),
              message: "Server is under heavy load. Please retry shortly."
            };
          }

          if (kind === "other" && !noisy) return { action: "allow", reason: "critical-small-other-pass" };

          return {
            action: "reject",
            reason: "critical-shed",
            status: 503,
            retryAfter: getRetryAfterForState(state),
            message: "Server is under heavy load. Please retry shortly."
          };
        }

        return { action: "allow", reason: "default-pass" };
      }

      function requestActivityTracker(req, res, next) {
        const pathname = getRequestPath(req);
        if (isShieldInternalPath(pathname) || isWatchAltchaPath(pathname)) {
          return next();
        }

        const now = Date.now();
        const clientKey = getClientKey(req);
        const existingBan = getNormalizedIpBan(clientKey, now);
        if (existingBan && existingBan.mode === "hard" && existingBan.expiresAt > now) {
          return sendHardBanResponse(req, res, existingBan, now);
        }

        if (!isGuardActive) return next();
        if (isIgnoredRoute(req)) return next();

        const isStatus = isStatusRequest(req);
        if (!isStatus && !isCaptchaExemptPath(pathname)) {
          const normalizedShieldPath = normalizeShieldPath(pathname);
          if (
            currentWindowPathCounts.has(normalizedShieldPath) ||
            currentWindowPathCounts.size < SHIELD_MAX_TRACKED_PATHS_PER_WINDOW
          ) {
            incrementMapCount(currentWindowPathCounts, normalizedShieldPath);
          } else {
            incrementMapCount(currentWindowPathCounts, "/*");
          }
        }

        const id = ++requestSequence;
        const key = getRequestKey(req);
        const kind = classifyRequest(req);
        const startedAt = now;

        activeRequests.set(id, { id, key, kind, startedAt });

        if (!isStatus) {
          totalGlobalRequests++;
          currentSecondRequests++;
          incrementMapCount(currentSecondKindCounts, resourceState.state === "healthy" ? "fast" : kind);
          incrementMapCount(activeRequestCounts, key);
          incrementMapCount(currentSecondRouteCounts, key);
          incrementMapCount(allTimeRouteCounts, key);
        }

        res.on("finish", function onFinish() {
          const finishedAt = Date.now();
          const durationMs = finishedAt - startedAt;

          if (activeRequests.has(id)) {
            activeRequests.delete(id);

            if (!isStatus) decrementMapCount(activeRequestCounts, key);
          }

          if (durationMs >= resourceConfig.logging.slowRequestMs) {
            recentSlowRequests.push({ key, kind, statusCode: res.statusCode, durationMs });

            while (recentSlowRequests.length > resourceConfig.logging.maxRecentSlow) {
              recentSlowRequests.shift();
            }
          }
        });

        res.on("close", function onClose() {
          if (activeRequests.has(id)) {
            activeRequests.delete(id);

            if (!isStatus) decrementMapCount(activeRequestCounts, key);
          }
        });

        next();
      }

      function resourceAdmissionMiddleware(req, res, next) {
        const pathname = getRequestPath(req);
        if (isShieldInternalPath(pathname) || isWatchAltchaPath(pathname)) {
          return next();
        }

        const now = Date.now();
        const clientKey = getClientKey(req);
        let ban = getNormalizedIpBan(clientKey, now);

        if (ban && ban.mode === "hard" && ban.expiresAt > now) {
          return sendHardBanResponse(req, res, ban, now);
        }

        if (!isGuardActive) return next();

        const isStatus = isStatusRequest(req);
        const isStatic = isLocalStaticAsset(pathname);
        const isMedia = isMediaProxyPathname(pathname);
        const automated = isAutomatedClient(req);
        const normalizedPath = normalizeShieldPath(pathname);

        if (ban && ban.mode === "captcha" && ban.expiresAt > now) {
          if (isCaptchaUiAssetPath(pathname)) {
            return next();
          }

          const passCheck = verifyClientShieldPass(req, clientKey, ban.invalidBeforeMs || 0, false);
          if (passCheck.valid) {
            liftIpCaptchaBan(clientKey, now, true);
            req.pokeShieldVerified = true;
            if (passCheck.viaFallback) {
              setShieldPassCookies(
                req,
                res,
                getShieldKeys(),
                clientKey,
                getShieldPassTtlSeconds(),
                Math.max(now, ban.invalidBeforeMs || 0)
              );
            }
          } else {
            const floodRes = recordIpFloodTraffic(
              clientKey,
              normalizedPath,
              isStatic,
              isMedia,
              automated,
              now
            );
            if (now - ban.bannedAt > 3000 || floodRes.tracker.burstRaw >= 150) {
              ban.blockedWhileBanned =
                (ban.blockedWhileBanned || 0) + (isMedia ? 0.15 : isStatic ? 0.1 : 1);
              if (ban.blockedWhileBanned >= 40 || floodRes.tracker.burstRaw >= 260) {
                const hardBan = issueIpHardBan(clientKey, "ignored-captcha-ban-flood", now);
                return sendHardBanResponse(req, res, hardBan, now);
              }
            }
            clearShieldPassCookies(req, res, true);
            return sendShieldCaptchaChallengeResponse(req, res, "ip-ban", 15);
          }
        } else if (!isStatus && shieldCaptchaEnabled) {
          const floodRes = recordIpFloodTraffic(
            clientKey,
            normalizedPath,
            isStatic,
            isMedia,
            automated,
            now
          );
          if (floodRes.flooded) {
            const issuedBan = issueIpCaptchaBan(clientKey, floodRes.reason, now);
            clearShieldPassCookies(req, res, true);
            if (issuedBan.mode === "hard") {
              return sendHardBanResponse(req, res, issuedBan, now);
            }
            if (isCaptchaUiAssetPath(pathname)) {
              return next();
            }
            return sendShieldCaptchaChallengeResponse(req, res, "ip-ban", 15);
          }
        }

        if (isIgnoredRoute(req)) return next();

        if (shieldCaptchaEnabled && !isCaptchaExemptPath(pathname)) {
          const protectedEntry = getProtectedPathEntry(normalizedPath, now);
          if (protectedEntry) {
            const invalidBeforeMs = ban ? ban.invalidBeforeMs || 0 : 0;
            const passCheck = req.pokeShieldVerified
              ? { valid: true, viaFallback: false }
              : verifyClientShieldPass(req, clientKey, invalidBeforeMs, true);

            if (passCheck.valid) {
              req.pokeShieldVerified = true;
              if (passCheck.viaFallback) {
                setShieldPassCookies(
                  req,
                  res,
                  getShieldKeys(),
                  clientKey,
                  getShieldPassTtlSeconds(),
                  Math.max(now, invalidBeforeMs)
                );
              }
            } else {
              clearShieldPassCookies(req, res, false);
              return sendShieldCaptchaChallengeResponse(
                req,
                res,
                "hot-path",
                getRetryAfterForState(resourceState.state)
              );
            }
          }
        }

        if (resourceState.state === "healthy") {
          res.set("X-Poke-Resource-Guard", "healthy");
          res.set("X-Poke-Resource-Decision", req.pokeShieldVerified ? "verified-notspammer-pass" : "fast-path");
          return next();
        }

        const kind = classifyRequest(req);
        const cost = getKindCost(kind, req);
        const client = getClientState(req, now);

        rememberClientRequest(req, client, kind, cost, now);

        const decision = getAdmissionDecision(req, client, kind, now);

        if (decision.action === "allow") {
          allowRequest(res, kind, decision.reason);
          return next();
        }

        if (decision.action === "allow-soft-page") {
          rememberDecision(client, "page-soft-pass", now);
          allowRequest(res, kind, decision.reason);
          return next();
        }

        if (decision.action === "cooldown-reject") {
          applyClientCooldown(client, decision.reason, now);
          if (shieldCaptchaEnabled && !isCaptchaExemptPath(pathname)) {
            const issuedBan = issueIpCaptchaBan(clientKey, "absolute-abuse-flood", now);
            clearShieldPassCookies(req, res, true);
            if (issuedBan.mode === "hard") {
              return sendHardBanResponse(req, res, issuedBan, now);
            }
            return sendShieldCaptchaChallengeResponse(req, res, "ip-ban", 15);
          }
          return sendGuardReject(req, res, client, kind, decision, now);
        }

        if (
          shieldCaptchaEnabled &&
          decision.action === "reject" &&
          decision.reason !== "client-cooldown" &&
          !req.pokeShieldVerified &&
          !isCaptchaExemptPath(pathname) &&
          shouldServeCaptchaHtml(req)
        ) {
          upsertLocalProtectedPath(
            normalizedPath,
            now + 60000,
            0,
            `admission-${decision.reason}`,
            true
          );
          return sendShieldCaptchaChallengeResponse(
            req,
            res,
            "hot-path",
            getRetryAfterForState(resourceState.state)
          );
        }

        if (
          decision.action === "reject" &&
          (decision.reason === "stressed-heavy-shed" || decision.reason === "stressed-expensive-shed" || decision.reason === "critical-shed") &&
          (kind === "heavy" || kind === "background") &&
          getMetric(client, "heavy", now) >= getHeavyLimit(resourceState.state)
        ) {
          applyClientCooldown(client, decision.reason, now);
        }

        return sendGuardReject(req, res, client, kind, decision, now);
      }

      function cleanupClients() {
        const now = Date.now();
        const maxAge = resourceConfig.client.windowMs * 3;

        for (const [key, client] of clientStates) {
          if (
            getMetric(client, "total", now) === 0 &&
            client.currentSecCount === 0 &&
            client.cooldownUntil <= now &&
            now - client.lastSeen > maxAge
          ) {
            clientStates.delete(key);
          }
        }

        sweepShieldMaps(now);
      }

      function countClientStates() {
        const now = Date.now();
        let active = 0;
        let cooldown = 0;
        let noisy = 0;

        for (const client of clientStates.values()) {
          if (getMetric(client, "total", now) > 0) active++;
          if (client.cooldownUntil > now) cooldown++;
          if (clientIsNoisy(client, resourceState.state, now)) noisy++;
        }

        return {
          tracked: clientStates.size,
          active,
          cooldown,
          noisy
        };
      }

      let cachedStats = null;
      let cachedStatsTime = 0;

      const statsTtlMs = 1500;

      function getResourceStats() {
        const now = Date.now();

        if (cachedStats && now - cachedStatsTime < statsTtlMs) return cachedStats;

        const protectedPaths = getActiveProtectedPathsList(now);
        const localBanCounts = countLocalBans(now);
        const activeCaptchaBans = Math.max(
          localBanCounts.activeCaptchaBans,
          Number(globalClusterStats?.shield?.activeCaptchaBans) || 0
        );
        const activeHardBans = Math.max(
          localBanCounts.activeHardBans,
          Number(globalClusterStats?.shield?.activeHardBans) || 0
        );

        cachedStats = {
          guard: "PokeResourceGuard V6 ShieldCaptcha",
          state: resourceState,
          clients: countClientStates(),
          cluster_stats: globalClusterStats,
          clusterStats: globalClusterStats,
          shield: {
            enabled: shieldCaptchaEnabled,
            loadLevel: getLocalLoadLevel(),
            protectedPaths,
            activeCaptchaBans,
            activeHardBans,
            stats: shieldStats
          },
          active_requests: {
            total: activeRequests.size,
            total_global_requests: totalGlobalRequests,
            tracking_start_time: trackingStartTime,
            by_route: getTopMapEntries(currentSecondRouteCounts, resourceConfig.logging.maxTopRoutes),
            all_time_top_routes: getTopMapEntries(allTimeRouteCounts, 12),
            oldest: getActiveRequestSummary(resourceConfig.logging.maxTopRoutes),
            recent_slow: recentSlowRequests.slice(-resourceConfig.logging.maxRecentSlow).reverse()
          },
          activeRequests: {
            total: activeRequests.size,
            totalGlobalRequests,
            trackingStartTime,
            byRoute: getTopMapEntries(currentSecondRouteCounts, resourceConfig.logging.maxTopRoutes),
            allTimeTopRoutes: getTopMapEntries(allTimeRouteCounts, 12),
            oldest: getActiveRequestSummary(resourceConfig.logging.maxTopRoutes),
            recentSlow: recentSlowRequests.slice(-resourceConfig.logging.maxRecentSlow).reverse()
          },
          stats: guardStats,
          config: {
            system: resourceConfig.system,
            client: resourceConfig.client,
            admission: resourceConfig.admission,
            request_cost: resourceConfig.requestCost,
            requestCost: resourceConfig.requestCost
          }
        };

        cachedStatsTime = now;
        return cachedStats;
      }

      function sendResourceStats(req, res) {
        if (!isGuardActive) {
          return res.status(503).json({ message: "Guard is initializing, please wait..." });
        }

        res.json(getResourceStats());
      }

      const healthCss = `
@font-face { font-family: "PokeTube Flex"; src: url("/static/robotoflex.ttf"); font-style: normal; font-stretch: 1% 800%; font-display: swap; }
:root{color-scheme:dark} body{color:#fff;background:#1c1b22;margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;}
a{color:#0ab7f0;text-decoration:none;transition:color 0.2s;} a:hover{color:#00c0ff;text-decoration:underline;}
.app{max-width:1100px;margin:0 auto;padding:24px;} h1,h2,h3,.tab-btn,.hero-label,.route-rank{font-family:"PokeTube Flex",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;}
h1,h2{font-stretch:extra-expanded;letter-spacing:-0.5px;} h1{font-weight:900;font-size:2.2rem;margin-top:0;margin-bottom:4px;}
h2{margin-top:32px;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:8px;} p,li,code,pre{line-height:1.6;}
hr{border:0;border-top:1px solid rgba(255,255,255,0.1);margin:32px 0;} .logo{float:right;margin:.3em 0 1em 2em;max-width:130px;}
.header-container{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;margin-bottom:24px;gap:16px;}
.tabs{display:inline-flex;background:#15141a;border-radius:24px;padding:4px;border:1px solid rgba(255,255,255,0.05);flex-wrap:wrap;gap:2px;}
.tab-btn{background:transparent;color:#aaa;border:none;padding:8px 20px;border-radius:20px;cursor:pointer;font-weight:700;font-size:0.95rem;transition:all 0.3s ease;outline:none;display:inline-block;line-height:1.2;}
.tab-btn:hover:not(.active){color:#fff;text-decoration:none;} .tab-btn.active{background:#0ab7f0;color:#1c1b22;box-shadow:0 2px 8px rgba(10,183,240,0.3);}
.hero-stat{padding:16px 0 32px 0;text-align:center;} .hero-label{font-size:1.1rem;color:#aaa;margin-top:8px;text-transform:uppercase;letter-spacing:2px;}
.hero-num{font-size:4rem;font-weight:900;color:#0ab7f0;margin:10px 0;line-height:1;} .privacy-badge{display:inline-flex;align-items:center;color:#4caf50;padding:6px 12px;border-radius:10px;font-size:0.9rem;font-weight:bold;margin-bottom:16px;}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;margin-top:16px;}
.stat-box{background:#2a2930;border-radius:12px;padding:16px;margin:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;border:1px solid rgba(255,255,255,0.05);}
.stat-num{font-size:1.6rem;color:#0ab7f0;display:block;font-weight:bold;text-transform:capitalize;} .stat-label{font-size:.9rem;color:#aaa;display:block;margin-top:4px;}
.green{color:#4caf50} .orange{color:#ff9800} .red{color:#f44336} code,pre{background:#2a2930;padding:2px 6px;border-radius:4px;}
pre{overflow:auto;padding:14px;border:1px solid #333;} .banner{padding:16px 20px;border-radius:12px;background:#2a2930;border:1px solid rgba(255,255,255,0.05);transition:border-left 0.3s ease;}
.banner.green{border-left:5px solid #4caf50} .banner.orange{border-left:5px solid #ff9800} .banner.red{border-left:5px solid #f44336}
.small{color:#bbb;font-size:.95rem;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;}
.explanation{font-size:1.05rem;color:#ddd;background:#2a2930;padding:20px;border-radius:12px;border-left:4px solid #0ab7f0;margin-bottom:24px;}
summary{font-size:1.2rem;cursor:pointer;color:#0ab7f0;user-select:none;margin-bottom:12px;font-weight:bold;transition:color 0.2s;font-family:"PokeTube Flex",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;}
.route-list{display:flex;flex-direction:column;gap:12px;margin-top:16px;} .route-item{background:#25242b;border-radius:12px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;border:1px solid rgba(255,255,255,0.05);position:relative;overflow:hidden;}
.route-bar{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(10,183,240,0.05) 0%,rgba(10,183,240,0.15) 100%);z-index:1;transition:width 0.6s cubic-bezier(0.22,1,0.36,1);}
.route-info{display:flex;align-items:center;gap:12px;z-index:2;} .route-rank{font-size:0.85rem;font-weight:900;color:#1c1b22;background:#0ab7f0;width:28px;height:28px;border-radius:50%;display:flex;justify-content:center;align-items:center;}
.route-name{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:1.05rem;color:#eee;padding:4px 8px;border-radius:6px;background:rgba(255,255,255,0.05);letter-spacing:-0.2px;}
.route-count{font-size:1.15rem;font-weight:900;color:#fff;z-index:2;background:rgba(0,0,0,0.3);padding:6px 14px;border-radius:20px;border:1px solid rgba(255,255,255,0.1);}
@media (max-width:640px){.hero-num{font-size:3rem} .route-item{align-items:flex-start;gap:12px;flex-direction:column} .route-count{align-self:flex-end}}
`;

      function formatRouteCount(count) {
        if (count === 67) return "67 <span style=\"font-size:0.85em; color:#aaa; font-weight:normal;\">(really)</span>";
        if (count === 69) return "69 <span style=\"font-size:0.85em; color:#aaa; font-weight:normal;\">(haha nice)</span>";
        if (count === 420) return "<span style=\"color:#4caf50;\">420 <span style=\"font-size:0.85em; font-weight:normal;\">(some weed everyday!)</span></span>";
        return Number(count || 0).toLocaleString();
      }

      function escapeHtml(value) {
        return String(value || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
      }

      function renderRouteList(topRoutes) {
        if (!topRoutes || topRoutes.length === 0) {
          return "<div class=\"route-item\" style=\"justify-content:center;color:#aaa;\">Nothing big yet, Poke is still gathering cozy little traffic stats.</div>";
        }

        const maxCount = Math.max(1, topRoutes[0].count || 1);

        return topRoutes.map((route, index) => {
          const percentage = ((route.count || 0) / maxCount) * 100;

          return `<div class="route-item"><div class="route-bar" style="width: ${percentage}%"></div><div class="route-info"><span class="route-rank">#${index + 1}</span><span class="route-name">${escapeHtml(route.key)}</span></div><span class="route-count">${formatRouteCount(route.count)}</span></div>`;
        }).join("");
      }

      let cachedHealthHtml = null;
      let cachedHealthTime = 0;

      function sendAntiddosPage(req, res) {
        if (!isGuardActive) return res.status(503).send("Poke is waking up the guard, please refresh in a moment.");

        const now = Date.now();

        if (cachedHealthHtml && now - cachedHealthTime < statsTtlMs) return res.send(cachedHealthHtml);

        const stats = getResourceStats();
        const stateClass = stats.state.state === "healthy" ? "green" : stats.state.state === "warm" ? "orange" : stats.state.state === "stressed" ? "orange" : "red";
        const initialShieldPaths = stats.shield.protectedPaths.length
          ? stats.shield.protectedPaths
              .map((p) => `${p.path} (${p.rps} rps - ${p.reason})`)
              .join("\n")
          : "No paths currently under heavy-load captcha protection.";

        cachedHealthHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Poke Server Health</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/favicon.ico"><style>${healthCss}</style></head><body><div class="app"><noscript><div class="banner orange" style="margin-bottom:24px;"><b>JavaScript is disabled:</b> this is a static little snapshot of Poke's server mood. Refresh the page whenever you want fresh numbers.</div></noscript><img class="logo" src="/css/logo-poke.svg" alt="Poke logo"><div class="header-container"><div><h1>Poke Server Health</h1><p class="small" style="margin-top:0;">Live server Health!!!</p></div><div class="tabs"><a class="tab-btn active" href="/health">Server Vitals</a><a class="tab-btn" href="/traffic">Requests</a><a class="tab-btn" href="/api/stats?view=gui">Anonymous Stats</a></div></div><div id="banner-container" class="banner ${stateClass}"><b>Current Status:</b> <span id="banner-state" class="${stateClass}" style="font-size:1.2rem;text-transform:capitalize;">${stats.state.state}</span><br><span id="banner-subtext" class="small" style="display:inline-block;margin-top:8px;">Load Score: ${stats.state.score} &bull; Process Delay: ${stats.state.eventLoop.p99Ms}ms &bull; Worker CPU: ${stats.state.cpu.processPercentEwma}% &bull; Host CPU: ${stats.state.cpu.hostPercent}% &bull; Memory: ${formatPercent(stats.state.memory.rssRatio)}</span></div><h2>What is this page?</h2><div class="explanation">This is Poke checking in on itself so everything stays fast and comfy. It watches CPU, memory, request pressure, and process delay in real time, then uses that info to keep the site feeling smooth. <br><br>If traffic suddenly gets wild, Poke gently shields the server and tries to keep normal video watching flowing first. Basically, this page is the little heartbeat monitor for the whole instance!!</div>

<h2>Live Server Vitals!! <span class="small">(This Worker)</span></h2>
<div class="stat-grid"><div class="stat-box"><span id="stat-state" class="stat-num ${stateClass}">${stats.state.state}</span><span class="stat-label">Health Mood</span></div><div class="stat-box"><span id="stat-p99" class="stat-num">${stats.state.eventLoop.p99Ms}ms</span><span class="stat-label">Process Delay</span></div><div class="stat-box"><span id="stat-cpu" class="stat-num">${stats.state.cpu.processPercentEwma}%</span><span class="stat-label">Worker CPU EWMA</span></div><div class="stat-box"><span id="stat-host-cpu" class="stat-num">${stats.state.cpu.hostPercent}%</span><span class="stat-label">Host CPU</span></div><div class="stat-box"><span id="stat-rss" class="stat-num">${stats.state.memory.rssMb}MB</span><span class="stat-label">Memory Used</span></div><div class="stat-box"><span id="stat-rps" class="stat-num">${stats.state.requests.rps}</span><span class="stat-label">Requests Right Now</span></div><div class="stat-box"><span id="stat-tracked" class="stat-num">${stats.clients.tracked}</span><span class="stat-label">Active Visitors</span></div><div class="stat-box"><span id="stat-cooldown" class="stat-num">${stats.clients.cooldown}</span><span class="stat-label">Noisy Clients Cooling Down</span></div><div class="stat-box"><span id="stat-score" class="stat-num">${stats.state.score}</span><span class="stat-label">Pressure Score</span></div><div class="stat-box"><span id="stat-shield-paths" class="stat-num">${stats.shield.protectedPaths.length}</span><span class="stat-label">Captcha Protected Paths</span></div><div class="stat-box"><span id="stat-shield-captcha-bans" class="stat-num">${stats.shield.activeCaptchaBans}</span><span class="stat-label">Captcha-Banned IPs</span></div><div class="stat-box"><span id="stat-shield-hard-bans" class="stat-num">${stats.shield.activeHardBans}</span><span class="stat-label">Hard-Banned IPs</span></div></div>

<h2>Cluster Vitals!! <span class="small">(All Cores)</span></h2>
<div id="cluster-grid" class="stat-grid"></div>

<hr><details><summary>View Nerdy Stats, Raw Data, and APIs</summary><h3>Why Poke feels this way</h3><pre id="pre-reasons">${stats.state.pressureReasons.length ? escapeHtml(stats.state.pressureReasons.join("\n")) : "No pressure reasons right now. Poke is feeling good."}</pre><h3>Captcha Protected Hot Paths</h3><pre id="pre-shield-paths">${escapeHtml(initialShieldPaths)}</pre><h3>Request Mix This Second</h3><pre id="pre-mix">${escapeHtml(JSON.stringify(stats.state.requests.kinds, null, 2))}</pre><h3>API Endpoints</h3><p>Want the raw numbers too? They live at: <code><a href="/_pokeresource/stats">/_pokeresource/stats</a></code></p></details><hr><p class="small">powered by poke. <a href="/">go back to watching videos</a></p></div><script>document.addEventListener("DOMContentLoaded", function() { const fetchStats = async function() { try { const res = await fetch("/_pokeresource/stats"); if (!res.ok) return; const data = await res.json(); const state = data.state.state; let stateClass = "green"; if (state === "warm" || state === "stressed") stateClass = "orange"; if (state === "critical") stateClass = "red"; document.getElementById("banner-container").className = "banner " + stateClass; document.getElementById("banner-state").className = stateClass; document.getElementById("banner-state").innerText = state; const rssRatio = (data.state.memory.rssRatio * 100).toFixed(2) + "%"; document.getElementById("banner-subtext").innerHTML = "Load Score: " + data.state.score + " &bull; Process Delay: " + data.state.eventLoop.p99Ms + "ms &bull; Worker CPU: " + data.state.cpu.processPercentEwma + "% &bull; Host CPU: " + data.state.cpu.hostPercent + "% &bull; Memory: " + rssRatio; document.getElementById("stat-state").className = "stat-num " + stateClass; document.getElementById("stat-state").innerText = state; document.getElementById("stat-p99").innerText = data.state.eventLoop.p99Ms + "ms"; document.getElementById("stat-cpu").innerText = data.state.cpu.processPercentEwma + "%"; document.getElementById("stat-host-cpu").innerText = data.state.cpu.hostPercent + "%"; document.getElementById("stat-rss").innerText = data.state.memory.rssMb + "MB"; document.getElementById("stat-rps").innerText = data.state.requests.rps; document.getElementById("stat-tracked").innerText = data.clients.tracked; document.getElementById("stat-cooldown").innerText = data.clients.cooldown; document.getElementById("stat-score").innerText = data.state.score; if (data.shield) { document.getElementById("stat-shield-paths").innerText = (data.shield.protectedPaths || []).length; document.getElementById("stat-shield-captcha-bans").innerText = data.shield.activeCaptchaBans || 0; document.getElementById("stat-shield-hard-bans").innerText = data.shield.activeHardBans || 0; document.getElementById("pre-shield-paths").innerText = (data.shield.protectedPaths && data.shield.protectedPaths.length) ? data.shield.protectedPaths.map(function(p) { return p.path + " (" + p.rps + " rps - " + p.reason + ")"; }).join("\\n") : "No paths currently under heavy-load captcha protection."; } document.getElementById("pre-reasons").innerText = data.state.pressureReasons.length ? data.state.pressureReasons.join("\\n") : "No pressure reasons right now. Poke is feeling good."; document.getElementById("pre-mix").innerText = JSON.stringify(data.state.requests.kinds, null, 2);

        const clusterStats = data.cluster_stats;
        if (clusterStats && clusterStats.workers) {
          let clusterHtml = "";
          for (const [id, worker] of Object.entries(clusterStats.workers)) {
            let workerColor = "#4caf50";
            if (worker.state === "warm" || worker.state === "stressed") workerColor = "#ff9800";
            if (worker.state === "critical") workerColor = "#f44336";
            clusterHtml += "<div class=\\"stat-box\\" style=\\"border-left: 4px solid " + workerColor + ";\\">" +
              "<span class=\\"stat-num\\" style=\\"color:" + workerColor + ";\\">" + Number(worker.cpu || 0).toFixed(1) + "%</span>" +
              "<span class=\\"stat-label\\">Worker " + id + " (PID " + worker.pid + ")</span>" +
              "<span class=\\"small\\" style=\\"color:#aaa;margin-top:4px;\\">Host: " + Number(worker.hostCpu || 0).toFixed(1) + "% | P99: " + Number(worker.eventLoopP99Ms || 0).toFixed(1) + "ms | Mem: " + worker.mem + "MB | Active: " + worker.active + " | State: " + worker.state + (worker.draining ? " | Draining" : "") + "</span>" +
              "</div>";
          }
          document.getElementById("cluster-grid").innerHTML = clusterHtml;
        }

        } catch (err) {} }; setInterval(fetchStats, 1000); fetchStats(); });</script></body></html>`;

        cachedHealthTime = now;
        res.send(cachedHealthHtml);
      }

      let cachedTrafficHtml = null;
      let cachedTrafficTime = 0;

      function sendTrafficPage(req, res) {
        if (!isGuardActive) return res.status(503).send("Poke is waking up the guard, please refresh in a moment.");

        const now = Date.now();

        if (cachedTrafficHtml && now - cachedTrafficTime < statsTtlMs) return res.send(cachedTrafficHtml);

        const stats = getResourceStats();
        const routesHtml = renderRouteList(stats.active_requests.all_time_top_routes);

        cachedTrafficHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Poke Traffic Stats</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/favicon.ico"><style>${healthCss}</style></head><body><div class="app"><noscript><div class="banner orange" style="margin-bottom:24px;"><b>JavaScript is disabled:</b> this is a static snapshot of Poke's anonymous traffic stats. Refresh whenever you want the newest totals! </div></noscript><img class="logo" src="/css/logo-poke.svg" alt="Poke logo"><div class="header-container"><div><h1>Poke Traffic Stats</h1><p class="small" style="margin-top:0;">ALLLL off the popular paths!!</p></div><div class="tabs"><a class="tab-btn" href="/health">Server Vitals</a><a class="tab-btn active" href="/traffic">Requests</a><a class="tab-btn" href="/api/stats?view=gui">Anonymous Stats</a></div></div><div class="hero-stat"><div class="privacy-badge"><svg style="width:16px;height:16px;margin-right:6px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>100% Anonymous & Private</div><div class="hero-label">Total Global Requests Processed</div><div id="hero-total" class="hero-num">${stats.active_requests.total_global_requests.toLocaleString()}</div><div class="small" style="color:#888;font-size:1rem;">Poke started counting these anonymous totals on: <span id="tracking-start">${new Date(stats.active_requests.tracking_start_time).toLocaleDateString()}</span></div></div><h2>Most Popular Destinations!!</h2><p class="small">The most heavily trafficked areas of Poke calculated since records began!!</p><div id="route-list-container" class="route-list">${routesHtml}</div><hr><p class="small">powered by poke. <a href="/health">view server health</a> or <a href="/">go back to watching videos</a></p></div><script>document.addEventListener("DOMContentLoaded", function() { const formatRouteCount = function(count) { if (count === 67) return '67 <span style="font-size:0.85em; color:#aaa; font-weight:normal;">(really)</span>'; if (count === 69) return '69 <span style="font-size:0.85em; color:#aaa; font-weight:normal;">(haha nice)</span>'; if (count === 420) return '<span style="color:#4caf50;">420 <span style="font-size:0.85em; font-weight:normal;">(some weed everyday!)</span></span>'; return Number(count || 0).toLocaleString(); }; const escapeHtml = function(value) { return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }; const fetchStats = async function() { try { const res = await fetch("/_pokeresource/stats"); if (!res.ok) return; const data = await res.json(); document.getElementById("hero-total").innerText = data.active_requests.total_global_requests.toLocaleString(); document.getElementById("tracking-start").innerText = new Date(data.active_requests.tracking_start_time).toLocaleDateString(); const topRoutes = data.active_requests.all_time_top_routes; if (topRoutes && topRoutes.length > 0) { const maxCount = topRoutes[0].count || 1; const routeHtml = topRoutes.map(function(route, index) { const percentage = ((route.count || 0) / maxCount) * 100; return '<div class="route-item">' + '<div class="route-bar" style="width: ' + percentage + '%"></div>' + '<div class="route-info">' + '<span class="route-rank">#' + (index + 1) + '</span>' + '<span class="route-name">' + escapeHtml(route.key) + '</span>' + '</div>' + '<span class="route-count">' + formatRouteCount(route.count) + '</span>' + '</div>'; }).join(""); document.getElementById("route-list-container").innerHTML = routeHtml; } } catch (err) {} }; setInterval(fetchStats, 1000); fetchStats(); });</script></body></html>`;

        cachedTrafficTime = now;
        res.send(cachedTrafficHtml);
      }

      app.use(requestActivityTracker);
      app.use(resourceAdmissionMiddleware);

      app.get("/_pokeresource/stats", sendResourceStats);
      app.get("/_poketraffic/stats", sendResourceStats);
      app.get("/_pokestopskids/stats", sendResourceStats);
      app.get("/_pokeoverload/stats", sendResourceStats);
      app.get("/health", sendAntiddosPage);
      app.get("/traffic", sendTrafficPage);
      app.get(/^\/_antiddos/, (req, res) => res.redirect("/health"));

      setTimeout(() => {
        isGuardActive = true;
        initlog("[PokeResourceGuard] is now ACTIVE after 30ms boot delay.");
        sampleCpuAndMemory("startup");

        const sampleTimer = setInterval(function sampleResourceGuard() {
          sampleCpuAndMemory("interval");
        }, resourceConfig.system.sampleMs);

        sampleTimer.unref();

        const cleanupTimer = setInterval(cleanupClients, resourceConfig.client.cleanupMs);
        cleanupTimer.unref();

        initlog(
          "[PokeResourceGuard] loaded - EventLoop/CPU/memory optimized shedder + Heavy-Load Captcha Shield + Flood IP Ban, " +
          "EL p99 warm/stressed/critical: " +
          resourceConfig.system.eventLoop.warmMs +
          "/" +
          resourceConfig.system.eventLoop.stressedMs +
          "/" +
          resourceConfig.system.eventLoop.criticalMs
        );
      }, 30);
    })();

    app.use(ieBlockMiddleware);
    initlog("Loaded express.js");

    app.engine("html", require("ejs").renderFile);
    initlog("Loaded EJS");

    app.use(modules.express.urlencoded({ extended: true }));
    app.use(modules.useragent.express());
    app.use(modules.express.json());

    const renderTemplate = async (res, req, template, data = {}) => {
      const templatePath = path.resolve(templateDir, template);

      res.render(templatePath, { ...data }, function renderCallback(error, html) {
        if (error) {
          console.error("[POKE-render] error on", template, ":", error.message);

          if (res.destroyed) return;
          if (res.writableEnded) return;

          if (res.headersSent) {
            try {
              res.write("\n");
              return res.end();
            } catch (writeError) {
              console.error("[POKE-render] could not write render error after headers were sent:", writeError.message);
              return;
            }
          }

          return res.status(500).send("Internal server error");
        }

        if (res.destroyed) return;
        if (res.writableEnded) return;

        if (res.headersSent) {
          try {
            res.write(html);
            return res.end();
          } catch (writeError) {
            console.error("[POKE-render] could not write rendered html after headers were sent:", writeError.message);
            return;
          }
        }

        return res.send(html);
      });
    };

    initlog("inited anti ddos");

    const initPokeTube = function initPokeTube() {
      sinit(app, config, renderTemplate);
      initlog("inited super init");
      init(app);
      initlog("inited app");
    };

    try {
      app.use(function securityHeaders(req, res, next) {
        res.header("Access-Control-Allow-Origin", "*");

        if (req.secure) {
          res.header(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains; preload"
          );
        }

        res.header("secure-poketube-instance", "1");
        res.header("Permissions-Policy", "interest-cohort=()");
        res.header("software-name", "poke");

        next();
      });

      app.use(function alwaysHttpsRedirect(request, response, next) {
        if (config.enablealwayshttps && !request.secure) {
          if (!/^https:/i.test(request.headers["x-forwarded-proto"] || request.protocol)) {
            return response.redirect("https://" + request.headers.host + request.url);
          }
        }

        next();
      });

      app.use(function pokeHeaders(req, res, next) {
        res.header("X-PokeTube-Youtube-Client-Name", innertube.innertube.CONTEXT_CLIENT.INNERTUBE_CONTEXT_CLIENT_NAME);
        res.header("Hey-there", "Do u wanna help poke? join us :3 https://codeberg.org/ashleyirispuppy/poke");
        res.header("X-PokeTube-Youtube-Client-Version", innertube.innertube.CLIENT.clientVersion);
        res.header("X-PokeTube-Client-name", innertube.innertube.CLIENT.projectClientName);
        res.header("X-PokeTube-Speeder", "3 seconds no cache, 280ms w/cache");
        res.header("X-HOSTNAME", req.hostname);

        if (req.url.match(/^\/(css|js|img|font)\/.+/)) {
          res.setHeader("Cache-Control", "public, max-age=" + config.cacher_max_age);
          res.setHeader("poketube-cacher", "STATIC_FILES");
        }

        const pageCacheMaxAge = 890;

        if (!req.url.match(/^\/(css|js|img|font)\/.+/)) {
          res.setHeader("Cache-Control", "public, max-age=" + pageCacheMaxAge);
          res.setHeader("poketube-cacher", "PAGE");
        }

        next();
      });

      initlog("[OK] Load headers");
    } catch {
      initlog("[FAILED] load headers");
    }

    try {
      app.get("/robots.txt", (req, res) => {
        res.sendFile(path.join(__dirname, "robots.txt"));
      });

      initlog("[OK] Load robots.txt");
    } catch {
      initlog("[FAILED] load robots.txt");
    }

    const maintenanceConfig =
      config.maintenance && typeof config.maintenance === "object"
        ? config.maintenance
        : { enabled: Boolean(config.maintenance), until: config.maintenance_until };

    if (maintenanceConfig.enabled) {
      const escapeMaintenanceHtml = (value) =>
        String(value || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

      const rawMaintenanceUntil = maintenanceConfig.until || "2026-12-07T13:00:00Z";
      const parsedMaintenanceDate = new Date(rawMaintenanceUntil);
      const hasValidMaintenanceDate = !Number.isNaN(parsedMaintenanceDate.getTime());

      const maintenanceUntilIso = hasValidMaintenanceDate
        ? parsedMaintenanceDate.toISOString()
        : "";

      const maintenanceUntilFallback = hasValidMaintenanceDate
        ? new Intl.DateTimeFormat("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "UTC",
            timeZoneName: "short"
          }).format(parsedMaintenanceDate)
        : String(rawMaintenanceUntil);

      const maintenanceAllowedAssets = new Set([
        "/favicon.ico",
        "/static/robotoflex.ttf",
        "/static/poke-mascot-new.webp",
        "/css/yt-ukraine.svg",
        "/css/poke-logo-pride.svg",
        "/css/logo-poke.svg"
      ]);

      const maintenanceHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>UNDER MAINTENANCE - poke</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="/css/yt-ukraine.svg?v=3" />
    <style>
        @font-face {
            font-family: "PokeTube Flex";
            src: url("/static/robotoflex.ttf");
            font-style: normal;
            font-stretch: 1% 800%;
            font-display: swap;
        }

        :root {
            --bg-color: #0f0f0f;
            --text-primary: #f1f1f1;
            --text-secondary: #aaaaaa;
            --border-color: #303030;
            --accent-color: #ffabcc;
            --font-family: "PokeTube Flex", "Roboto", Arial, sans-serif;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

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

        a {
            text-decoration: none;
            color: var(--accent-color);
        }

        a:hover {
            text-decoration: underline;
        }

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
            text-transform: uppercase;
        }

        .error-message {
            font-size: 16px;
            color: var(--text-secondary);
            margin-bottom: 24px;
            line-height: 1.5;
        }

        .back-links {
            display: flex;
            gap: 16px;
            font-size: 14px;
            font-weight: 500;
            color: var(--text-secondary);
        }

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
            .error-container {
                flex-direction: column-reverse;
                text-align: center;
                gap: 40px;
            }

            .error-content {
                align-items: center;
            }

            .error-title {
                font-size: 48px;
            }

            .error-mascot {
                justify-content: center;
            }

            .error-mascot img {
                max-width: 240px;
            }
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-content">
            <img src="/css/poke-logo-pride.svg?v=5" alt="poke logo" class="brand-logo" title="poke">

            <h1 class="error-title">UNDER<br>MAINTENANCE</h1>

            <p class="error-message">
                we are sorry! but we want to make poke the best for you :&gt; so we are undergoing maintenance until <time id="maintenance-until" datetime="${escapeMaintenanceHtml(maintenanceUntilIso)}">${escapeMaintenanceHtml(maintenanceUntilFallback)}</time>
            </p>

            <div class="back-links">
                <span>in the meantime, you can <a href="https://en.wikipedia.org/wiki/Grass" target="_blank" rel="noopener noreferrer">touch grass</a>!</span>
            </div>
        </div>

        <div class="error-mascot">
            <img src="/static/poke-mascot-new.webp?v=2" alt="Poke Mascot">
        </div>
    </div>

    <script>
        (function () {
            const el = document.getElementById("maintenance-until");
            if (!el) return;
            const iso = el.getAttribute("datetime");
            if (!iso) return;
            const date = new Date(iso);
            if (Number.isNaN(date.getTime())) return;
            el.textContent = new Intl.DateTimeFormat(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                timeZoneName: "short"
            }).format(date);
        })();
    </script>
</body>
</html>`;

      app.use(function pokeMaintenanceMode(req, res, next) {
        const pathname = (req.path || "/").toLowerCase();

        if (maintenanceAllowedAssets.has(pathname)) {
          return next();
        }

        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Poke-Maintenance", "1");
        return res.status(503).type("html").send(maintenanceHtml);
      });

      initlog(`[POKE-maintenance] Maintenance mode ACTIVE until: ${maintenanceUntilFallback}`);
    }

    const calmDownRaw = config.calm_down ?? config.calmdown ?? config.high_traffic;
    const calmDownConfig =
      calmDownRaw && typeof calmDownRaw === "object"
        ? {
            enabled: Boolean(calmDownRaw.enabled) || parseBooleanOn(process.env.POKE_CALM_DOWN),
            until: calmDownRaw.until || config.calm_down_until || "",
            retryAfter: parsePositiveInteger(
              calmDownRaw.retry_after ?? calmDownRaw.retryAfter ?? config.calm_down_retry_after,
              60
            ),
            message: typeof calmDownRaw.message === "string" ? calmDownRaw.message.trim() : ""
          }
        : {
            enabled: Boolean(calmDownRaw) || parseBooleanOn(process.env.POKE_CALM_DOWN),
            until: config.calm_down_until || "",
            retryAfter: parsePositiveInteger(config.calm_down_retry_after, 60),
            message: ""
          };

    if (calmDownConfig.enabled) {
      const escapeCalmDownHtml = (value) =>
        String(value || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

      const rawCalmDownUntil = String(calmDownConfig.until || "").trim();
      const parsedCalmDownDate = rawCalmDownUntil ? new Date(rawCalmDownUntil) : null;
      const hasValidCalmDownDate = Boolean(parsedCalmDownDate && !Number.isNaN(parsedCalmDownDate.getTime()));

      const calmDownUntilIso = hasValidCalmDownDate
        ? parsedCalmDownDate.toISOString()
        : "";

      const calmDownUntilFallback = hasValidCalmDownDate
        ? new Intl.DateTimeFormat("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "UTC",
            timeZoneName: "short"
          }).format(parsedCalmDownDate)
        : rawCalmDownUntil;

      const calmDownUntilHtml = calmDownUntilFallback
        ? ` we should be chilled out around <time id="calmdown-until" datetime="${escapeCalmDownHtml(calmDownUntilIso)}">${escapeCalmDownHtml(calmDownUntilFallback)}</time>.`
        : " please check back in a little bit!";

      const calmDownBodyMessage = calmDownConfig.message
        ? `${escapeCalmDownHtml(calmDownConfig.message)}${calmDownUntilFallback ? calmDownUntilHtml : ""}`
        : `whoa, slow down! poke is getting way too much traffic right now and needs a little breather to calm down :&gt;${calmDownUntilHtml}`;

      const calmDownAllowedAssets = new Set([
        "/favicon.ico",
        "/static/robotoflex.ttf",
        "/static/poke-mascot-new.webp",
        "/css/yt-ukraine.svg",
        "/css/poke-logo-pride.svg",
        "/css/logo-poke.svg"
      ]);

      const calmDownHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>TOO MUCH TRAFFIC - poke</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="/css/yt-ukraine.svg?v=3" />
    <style>
        @font-face {
            font-family: "PokeTube Flex";
            src: url("/static/robotoflex.ttf");
            font-style: normal;
            font-stretch: 1% 800%;
            font-display: swap;
        }

        :root {
            --bg-color: #0f0f0f;
            --text-primary: #f1f1f1;
            --text-secondary: #aaaaaa;
            --border-color: #303030;
            --accent-color: #ffabcc;
            --font-family: "PokeTube Flex", "Roboto", Arial, sans-serif;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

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

        a {
            text-decoration: none;
            color: var(--accent-color);
        }

        a:hover {
            text-decoration: underline;
        }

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
            text-transform: uppercase;
        }

        .error-message {
            font-size: 16px;
            color: var(--text-secondary);
            margin-bottom: 24px;
            line-height: 1.5;
        }

        .back-links {
            display: flex;
            flex-wrap: wrap;
            gap: 16px;
            font-size: 14px;
            font-weight: 500;
            color: var(--text-secondary);
        }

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
            .error-container {
                flex-direction: column-reverse;
                text-align: center;
                gap: 40px;
            }

            .error-content {
                align-items: center;
            }

            .error-title {
                font-size: 48px;
            }

            .back-links {
                justify-content: center;
            }

            .error-mascot {
                justify-content: center;
            }

            .error-mascot img {
                max-width: 240px;
            }
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-content">
            <img src="/css/poke-logo-pride.svg?v=5" alt="poke logo" class="brand-logo" title="poke">

            <h1 class="error-title">TOO MUCH<br>TRAFFIC</h1>

            <p class="error-message">
                ${calmDownBodyMessage}
            </p>

            <div class="back-links">
                <a href="" onclick="window.location.reload(); return false;">try again</a>
                <span>or <a href="https://en.wikipedia.org/wiki/Grass" target="_blank" rel="noopener noreferrer">touch grass</a>!</span>
            </div>
        </div>

        <div class="error-mascot">
            <img src="/static/poke-mascot-new.webp?v=2" alt="Poke Mascot">
        </div>
    </div>

    <script>
        (function () {
            const el = document.getElementById("calmdown-until");
            if (!el) return;
            const iso = el.getAttribute("datetime");
            if (!iso) return;
            const date = new Date(iso);
            if (Number.isNaN(date.getTime())) return;
            el.textContent = new Intl.DateTimeFormat(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                timeZoneName: "short"
            }).format(date);
        })();
    </script>
</body>
</html>`;

      app.use(function pokeCalmDownMode(req, res, next) {
        const pathname = (req.path || "/").toLowerCase();

        if (calmDownAllowedAssets.has(pathname)) {
          return next();
        }

        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Retry-After", String(calmDownConfig.retryAfter));
        res.setHeader("X-Poke-Calm-Down", "1");

        const acceptHeader = String(req.headers.accept || "").toLowerCase();
        if (acceptHeader.includes("application/json") && !acceptHeader.includes("text/html")) {
          return res.status(503).json({
            error: "too_much_traffic",
            message: calmDownConfig.message || "Too much traffic right now, poke needs to calm down. Please retry shortly.",
            retry_after: calmDownConfig.retryAfter,
            until: calmDownUntilIso || null
          });
        }

        return res.status(503).type("html").send(calmDownHtml);
      });

      initlog(
        `[POKE-calmdown] Calm-down mode ACTIVE (Retry-After: ${calmDownConfig.retryAfter}s` +
        `${calmDownUntilFallback ? `, until: ${calmDownUntilFallback}` : ""})`
      );
    }

    initPokeTube();

    app.use(function pokeErrorHandler(error, req, res, next) {
      if (
        error.code === "ECONNRESET" ||
        error.code === "ECONNABORTED" ||
        error.code === "EPIPE" ||
        error.code === "UND_ERR_CONNECT_TIMEOUT"
      ) {
        if (!res.headersSent) {
          res.status(500).end();
        }

        return;
      }

      console.error("[POKE-error]", req.method, req.originalUrl, ":", error.message);

      if (process.env.NODE_ENV !== "production") {
        console.error(error.stack);
      }

      if (res.destroyed || res.writableEnded) return;
      if (res.headersSent) return next(error);

      res.status(500).send("Something went wrong. Please try again.");
    });
  })();
} 