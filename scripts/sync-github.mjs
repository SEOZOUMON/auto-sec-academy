import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const expectedOrigin = "https://github.com/SEOZOUMON/auto-sec-academy.git";
const branch = "main";
const stableForMs = 5_000;
const pollMs = 2_000;
const retryAfterMs = 60_000;

function git(...args) {
  const result = spawnSync("git", args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
    maxBuffer: 16 * 1024 * 1024,
    timeout: 40_000,
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const details = args[0] === "push" ? result.stderr.trim() : "";
    throw new Error(`git ${args[0]} a échoué (${result.status}).${details ? ` ${details}` : ""}`);
  }
  return result.stdout;
}

function ensureExpectedOrigin() {
  const origin = git("remote", "get-url", "--push", "origin").trim();
  if (origin.toLowerCase() !== expectedOrigin.toLowerCase()) {
    throw new Error("La destination Git ne correspond pas au dépôt AutoSec Academy.");
  }
}

function canSynchronize() {
  if (git("branch", "--show-current").trim() !== branch) return false;
  return !["MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "sequencer"]
    .some((marker) => existsSync(resolve(root, git("rev-parse", "--git-path", marker).trim())));
}

function checkStagedFiles() {
  const paths = git("diff", "--cached", "--name-only", "--diff-filter=ACMRTUXB", "-z").split("\0");
  const blockedPaths = paths.filter((path) => {
    const name = path.split("/").at(-1).toLowerCase();
    return ((name === ".env" || name.startsWith(".env.")) && name !== ".env.example") ||
      /\.(?:pem|key|pfx|p12|sqlite|sqlite3|db)(?:-wal|-shm|-journal)?$/.test(name) ||
      /(?:^|\/)(?:node_modules|\.venv|\.next)\//.test(path);
  });
  if (blockedPaths.length) {
    throw new Error(`Retire ces fichiers de l’index Git avant de synchroniser : ${blockedPaths.join(", ")}`);
  }

  const patch = git("diff", "--cached", "--no-ext-diff", "--unified=0");
  const secret = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,}|sb_secret_[a-zA-Z0-9_-]{20,}|sk_(?:live|test)_[a-zA-Z0-9]{20,})/;
  if (patch.split("\n").some((line) => line.startsWith("+") && !line.startsWith("+++") && secret.test(line))) {
    throw new Error("Un secret possible figure dans les lignes ajoutées. Retire-le de l’index Git avant de synchroniser.");
  }
}

function unpublishedCommits() {
  return Number(git("rev-list", "--count", `refs/remotes/origin/${branch}..HEAD`).trim()) > 0;
}

function synchronize() {
  ensureExpectedOrigin();
  if (!canSynchronize()) return;

  git("add", "-u", "--", ".");
  checkStagedFiles();
  if (git("diff", "--cached", "--name-only", "-z")) {
    git("commit", "-m", "chore: synchroniser les modifications VS Code");
  }
  if (unpublishedCommits()) {
    git("push", "--porcelain", "origin", `HEAD:refs/heads/${branch}`);
    console.log(`GitHub à jour · ${git("rev-parse", "--short", "HEAD").trim()}`);
  }
}

async function watch() {
  ensureExpectedOrigin();
  console.log("Synchronisation GitHub active sur main. Les fichiers enregistrés seront synchronisés.");
  let observed = "";
  let changedAt = Date.now();
  let nextAttempt = 0;

  for (;;) {
    try {
      if (canSynchronize()) {
        const patch = git("diff", "--binary", "--no-ext-diff", "HEAD", "--", ".");
        const current = patch ? createHash("sha256").update(patch).digest("hex") : "";
        const now = Date.now();
        if (current !== observed) {
          observed = current;
          changedAt = now;
        }
        if (now >= nextAttempt && now - changedAt >= stableForMs && (current || unpublishedCommits())) {
          synchronize();
          nextAttempt = 0;
        }
      }
    } catch (error) {
      if (Date.now() >= nextAttempt) console.error(error.message);
      nextAttempt = Date.now() + retryAfterMs;
    }
    await delay(pollMs);
  }
}

try {
  if (process.argv.includes("--once")) synchronize();
  else await watch();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
