const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

const source = readFileSync(join(__dirname, "../lib/storage.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function setup({ remote = {}, beforeRead = async () => {} } = {}) {
  const entries = new Map();
  const updates = [];
  let activeAccount = null;
  const mockSupabase = {
    supabase: {
      auth: {
        async getSession() {
          const session = activeAccount ? { access_token: activeAccount } : null;
          return { data: { session } };
        },
        async getUser(token) {
          await beforeRead(token);
          return { data: { user: { id: token, user_metadata: remote[token] } } };
        },
      },
    },
    async updateProgressMetadata(token, data) {
      updates.push({ token, data });
      remote[token] = { ...remote[token], ...data };
    },
  };
  const localStorage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  const storage = {};
  const loadStorage = new Function("require", "exports", "window", outputText);
  loadStorage((path) => {
    assert.equal(path, "./supabase");
    return mockSupabase;
  }, storage, { localStorage });

  return {
    localStorage,
    storage,
    updates,
    changeAccount(accountId) {
      activeAccount = accountId;
      storage.setLocalProgressAccount(accountId);
    },
  };
}

test("synchronise une progression récente même à nombre d’entrées égal", async () => {
  const oldProgress = {
    moduleId: "can", status: "in_progress", progressPercent: 25, updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const latestProgress = { ...oldProgress, progressPercent: 75, updatedAt: "2026-02-01T00:00:00.000Z" };
  const { changeAccount, localStorage, storage, updates } = setup({
    remote: { first: { autosec_progress: [oldProgress] } },
  });
  localStorage.setItem("auto-sec-progress-first", JSON.stringify([latestProgress]));
  changeAccount("first");

  assert.equal(await storage.syncFromSupabase(), true);
  assert.deepEqual(updates[0].data.autosec_progress, [latestProgress]);
  assert.equal(updates[0].token, "first");
  await storage.syncFromSupabase();
  assert.equal(updates.length, 1);
});

test("conserve un quiz réussi lors d’un essai ultérieur moins bien noté", async () => {
  const { changeAccount, storage, updates } = setup();
  changeAccount("first");
  storage.saveLocalQuizScore({ moduleId: "can", score: 95, passed: true });
  storage.saveLocalQuizScore({ moduleId: "can", score: 65, passed: false });
  await storage.syncFromSupabase();

  assert.equal(storage.getLocalQuizScores()[0].score, 95);
  assert.equal(storage.getLocalQuizScores()[0].passed, true);
  assert.equal(updates[0].data.autosec_quiz_scores[0].score, 95);
});

test("une lecture en cours ne change pas le compte suivant et préserve les clés invité", async () => {
  let startRead;
  const readStarted = new Promise((resolve) => { startRead = resolve; });
  let finishRead;
  const readFinished = new Promise((resolve) => { finishRead = resolve; });
  const { changeAccount, storage, updates } = setup({
    remote: { first: { autosec_flags: ["first-remote"] } },
    beforeRead: async (token) => {
      if (token === "first") {
        startRead();
        await readFinished;
      }
    },
  });
  storage.saveValidatedFlag("guest-local");
  changeAccount("first");
  const pending = storage.syncFromSupabase();
  await readStarted;
  changeAccount("second");
  storage.saveValidatedFlag("second-local");
  finishRead();

  assert.equal(await pending, false);
  await storage.syncFromSupabase();
  assert.deepEqual(storage.getValidatedFlags(), ["second-local"]);
  assert.deepEqual(storage.getValidatedFlags("first"), []);
  assert.deepEqual(updates.map((entry) => entry.token), ["second"]);
  changeAccount(null);
  assert.deepEqual(storage.getValidatedFlags(), ["guest-local"]);
});

test("une erreur temporaire de lecture laisse la progression locale synchronisable", async () => {
  let reads = 0;
  const { changeAccount, storage, updates } = setup({
    beforeRead: async () => {
      reads++;
      if (reads === 1) throw new Error("Hors ligne");
    },
  });
  changeAccount("first");
  storage.saveValidatedFlag("new-flag");
  assert.deepEqual(storage.getValidatedFlags(), ["new-flag"]);
  assert.equal(await storage.syncFromSupabase(), true);
  assert.deepEqual(updates[0].data.autosec_flags, ["new-flag"]);
});
