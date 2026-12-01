const { modules } = require("../libpoketube-initsys.js");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const sha384 = modules.hash;
const configJson = require("../../../config.json");

function createSqliteDb(filePath = "json.sqlite") {
  const sqlite = new DatabaseSync(filePath);
  sqlite.exec("CREATE TABLE IF NOT EXISTS json (ID TEXT, json TEXT)");

  const selectStmt = sqlite.prepare("SELECT json FROM json WHERE ID = ?");
  const insertStmt = sqlite.prepare("INSERT INTO json (ID, json) VALUES (?, ?)");
  const updateStmt = sqlite.prepare("UPDATE json SET json = ? WHERE ID = ?");
  const deleteStmt = sqlite.prepare("DELETE FROM json WHERE ID = ?");

  function splitKey(key) {
    const parts = String(key).split(".");
    return [parts[0], parts.slice(1)];
  }

  function readRoot(rootKey) {
    const row = selectStmt.get(rootKey);
    if (!row) return { exists: false, value: undefined };
    try {
      return { exists: true, value: JSON.parse(row.json) };
    } catch {
      return { exists: true, value: undefined };
    }
  }

  function writeRoot(rootKey, value, exists) {
    const serialized = JSON.stringify(value);
    if (exists) {
      updateStmt.run(serialized, rootKey);
    } else {
      insertStmt.run(rootKey, serialized);
    }
  }

  return {
    get(key) {
      const [rootKey, path] = splitKey(key);
      const { exists, value } = readRoot(rootKey);
      if (!exists) return null;

      let current = value;
      for (const segment of path) {
        if (current == null || typeof current !== "object" || !(segment in current)) {
          return null;
        }
        current = current[segment];
      }
      return current ?? null;
    },

    set(key, val) {
      const [rootKey, path] = splitKey(key);
      const { exists, value } = readRoot(rootKey);

      if (path.length === 0) {
        writeRoot(rootKey, val, exists);
        return val;
      }

      const rootObj = value && typeof value === "object" ? value : {};
      let current = rootObj;

      for (let i = 0; i < path.length - 1; i++) {
        const segment = path[i];
        if (!current[segment] || typeof current[segment] !== "object") {
          current[segment] = {};
        }
        current = current[segment];
      }

      current[path[path.length - 1]] = val;
      writeRoot(rootKey, rootObj, exists);
      return rootObj;
    },

    delete(key) {
      const [rootKey, path] = splitKey(key);
      const { exists, value } = readRoot(rootKey);
      if (!exists) return false;

      if (path.length === 0) {
        deleteStmt.run(rootKey);
        return true;
      }

      if (!value || typeof value !== "object") return false;

      let current = value;
      for (let i = 0; i < path.length - 1; i++) {
        const segment = path[i];
        if (!current[segment] || typeof current[segment] !== "object") {
          return false;
        }
        current = current[segment];
      }

      const last = path[path.length - 1];
      if (!(last in current)) return false;

      delete current[last];
      writeRoot(rootKey, value, true);
      return true;
    },
  };
}

// Config

const PLACEHOLDER_SUB_SECRETS = new Set([
  "some-secret-thning",
  "some-secret-thing",
  "changeme",
  "change-me",
  "change_me",
  "replace-me",
  "replace_me",
  "secret",
  "subsecret",
  "sub-secret",
  "your-secret-here",
  "your_sub_secret",
  "your-sub-secret",
  "put-a-secret-here",
  "please-change-me",
]);

function throwInvalidSubSecret(reason) {
  throw new Error(
    `[poketube-subs] Invalid 'subSecret' in config.json: ${reason}. ` +
      `Set a unique subSecret before starting the server. ` +
      `Generate one with: node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
  );
}

function getValidatedServerSecret(value) {
  if (typeof value !== "string") {
    throwInvalidSubSecret("it must be a string");
  }

  const secret = value.trim();

  if (!secret) {
    throwInvalidSubSecret("it is missing or empty");
  }

  const normalized = secret.toLowerCase();

  if (PLACEHOLDER_SUB_SECRETS.has(normalized)) {
    throwInvalidSubSecret(`'${secret}' is a placeholder value`);
  }

  if (normalized.includes("some-secret")) {
    throwInvalidSubSecret(`'${secret}' looks like a placeholder value`);
  }

  if (secret.length < 19) {
    throwInvalidSubSecret("it must be at least 19 characters long");
  }

  if (/^(.)\1+$/.test(secret)) {
    throwInvalidSubSecret("it cannot be the same character repeated");
  }

  return secret;
}

const SERVER_SECRET = getValidatedServerSecret(configJson.subSecret);

// Encryption helpers

function deriveKey(userId) {
  return Buffer.from(sha384(userId + SERVER_SECRET), "hex").subarray(0, 32);
}

function encrypt(userId, obj) {
  const key = deriveKey(userId);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(obj), "utf8"),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  return [iv.toString("hex"), tag.toString("hex"), encrypted.toString("hex")].join(":");
}

function decrypt(userId, stored) {
  try {
    const [ivHex, tagHex, encHex] = stored.split(":");

    if (!ivHex || !tagHex || !encHex) {
      return null;
    }

    const key = deriveKey(userId);
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivHex, "hex")
    );

    decipher.setAuthTag(Buffer.from(tagHex, "hex"));

    const out = Buffer.concat([
      decipher.update(Buffer.from(encHex, "hex")),
      decipher.final(),
    ]);

    return JSON.parse(out.toString("utf8"));
  } catch {
    return null;
  }
}

// Migration

const MIGRATION_FLAG = "meta.subsE2eeMigrated";

function isEncrypted(value) {
  return typeof value === "string" && value.split(":").length === 3;
}

/**
 * Migrates one user's plaintext subs in place.
 * Yields control back to the event loop between users via setImmediate
 * so startup and request handling are never blocked.
 */
function migrateUserAsync(db, userId) {
  return new Promise((resolve) => {
    setImmediate(() => {
      try {
        const raw = db.get(`user.${userId}.subs`);

        if (!raw || typeof raw !== "object") {
          return resolve(0);
        }

        let migrated = 0;

        for (const [channelId, value] of Object.entries(raw)) {
          if (isEncrypted(value)) {
            continue;
          }

          if (value && typeof value === "object") {
            db.set(`user.${userId}.subs.${channelId}`, encrypt(userId, value));
            migrated++;
          }
        }

        resolve(migrated);
      } catch {
        resolve(0);
      }
    });
  });
}

/**
 * Runs the full migration once in the background after the server is up.
 * Skips entirely if the flag is already set in the DB.
 */
async function runMigrationIfNeeded(db) {
  if (db.get(MIGRATION_FLAG)) {
    console.log("[poketube-subs] E2EE migration already done, skipping.");
    return;
  }

  const all = db.get("user");

  if (!all || typeof all !== "object") {
    db.set(MIGRATION_FLAG, true);
    return;
  }

  const userIds = Object.keys(all);

  if (userIds.length === 0) {
    db.set(MIGRATION_FLAG, true);
    return;
  }

  console.log(
    `[poketube-subs] Checking DB. Migrating ${userIds.length} user(s) to E2EE in background...`
  );

  let totalEntries = 0;
  let totalUsers = 0;

  for (const userId of userIds) {
    const count = await migrateUserAsync(db, userId);

    if (count > 0) {
      totalUsers++;
      totalEntries += count;
    }
  }

  db.set(MIGRATION_FLAG, true);

  if (totalEntries > 0) {
    console.log(
      `[poketube-subs] Migration done. Encrypted ${totalEntries} sub(s) across ${totalUsers} user(s).`
    );
  } else {
    console.log("[poketube-subs] Migration done. Everything was already encrypted.");
  }
}

// DB helpers

function getSubsDecrypted(db, userId) {
  const raw = db.get(`user.${userId}.subs`);

  if (!raw) {
    return null;
  }

  const result = {};

  for (const [channelId, encValue] of Object.entries(raw)) {
    const plain = decrypt(userId, encValue);

    if (plain) {
      result[channelId] = plain;
    }
  }

  return result;
}

function setSubEncrypted(db, userId, channelId, channelData) {
  db.set(`user.${userId}.subs.${channelId}`, encrypt(userId, channelData));
}

// Route validation

function validateId(id, res) {
  if (!id || typeof id !== "string" || id.length > 7) {
    res.status(400).json({ error: "IDs can be 7 characters max" });
    return false;
  }

  return true;
}

// Module export

module.exports = function (app, config, renderTemplate) {
  const db = createSqliteDb("json.sqlite");

  setImmediate(() => runMigrationIfNeeded(db).catch(console.error));

  app.get("/api/get-channel-subs", async function (req, res) {
    const userId = req.query.ID;

    if (!validateId(userId, res)) {
      return;
    }

    if (!db.get(`user.${userId}`)) {
      return res.json("no user found");
    }

    res.json(getSubsDecrypted(db, userId) ?? {});
  });

  app.get("/api/remove-channel-sub", async function (req, res) {
    const userId = req.query.ID;
    const channelToRemove = req.query.channelID;

    if (!validateId(userId, res)) {
      return;
    }

    if (db.get(`user.${userId}.subs.${channelToRemove}`)) {
      db.delete(`user.${userId}.subs.${channelToRemove}`);
      res.json("Subscription removed");
    } else {
      res.json("Subscription not found");
    }
  });

  app.get("/api/set-channel-subs", async function (req, res) {
    const userId = req.query.ID;
    const channelId = req.query.channelID;
    const channelName = req.query.channelName;
    const avatar = req.query.avatar;

    if (!validateId(userId, res)) {
      return;
    }

    const channelData = { channelName, avatar };

    if (!db.get(`user.${userId}.subs.${channelId}`)) {
      setSubEncrypted(db, userId, channelId, channelData);
      return res.redirect("/account-create");
    }

    res.json("ur already subscribed");
  });

  app.get("/account-create", async function (req, res) {
    renderTemplate(res, req, "account-create.ejs", { db });
  });

  app.get("/api/get-all-subs", async function (req, res) {
    const userId = req.query.ID;

    if (!validateId(userId, res)) {
      return;
    }

    res.json(getSubsDecrypted(db, userId) ?? {});
  });

  app.get("/my-acc", async function (req, res) {
    const userId = req.query.ID;

    if (!validateId(userId, res)) {
      return;
    }

    renderTemplate(res, req, "account-me.ejs", {
      userid: userId,
      userSubs: getSubsDecrypted(db, userId),
    });
  });
};