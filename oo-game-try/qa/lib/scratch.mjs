import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function git(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile("git", args, { cwd, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const error = new Error(String(stderr || stdout || err.message).trim());
        error.code = err.code;
        reject(error);
        return;
      }
      resolve(String(stdout || ""));
    });
  });
}

/**
 * Detached worktree of origin/main.
 * Pass { mergeOpen: true } to also merge open cursor/oo-game-try-* branches.
 * Merges stay in this directory. Nothing is pushed.
 */
export async function prepareScratch(repo, dest, options = {}) {
  await git(repo, ["fetch", "origin", "main"]);
  const mergeOpen = options.mergeOpen === true;
  if (!mergeOpen) {
    fs.rmSync(dest, { recursive: true, force: true });
    try {
      await git(repo, ["worktree", "remove", "--force", dest]);
    } catch {
      /* no previous worktree */
    }
    await git(repo, ["worktree", "add", "--detach", dest, "origin/main"]);
    const base = (await git(dest, ["rev-parse", "HEAD"])).trim();
    return {
      dir: path.resolve(dest),
      base,
      head: base,
      merges: [{ branch: "origin/main", sha: base.slice(0, 12), result: "checked as-is" }],
    };
  }
  const remote = await git(repo, ["ls-remote", "--heads", "origin", "refs/heads/cursor/oo-game-try-*"]);
  const names = remote
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/\s+/)[1].replace("refs/heads/", ""))
    .filter((name) => name !== "cursor/oo-game-try-qa");

  for (const name of names) {
    await git(repo, ["fetch", "origin", name]);
  }

  fs.rmSync(dest, { recursive: true, force: true });
  try {
    await git(repo, ["worktree", "remove", "--force", dest]);
  } catch {
    /* no previous worktree */
  }
  await git(repo, ["worktree", "add", "--detach", dest, "origin/main"]);

  const base = (await git(dest, ["rev-parse", "HEAD"])).trim();
  const merges = [];
  for (const name of names) {
    const ref = `origin/${name}`;
    let ancestor = false;
    try {
      await git(dest, ["merge-base", "--is-ancestor", ref, "HEAD"]);
      ancestor = true;
    } catch {
      ancestor = false;
    }
    if (ancestor) {
      const sha = (await git(dest, ["rev-parse", "--short", ref])).trim();
      merges.push({ branch: name, sha, result: "already in main" });
      continue;
    }
    try {
      await git(dest, ["merge", "--no-edit", "--no-ff", ref]);
      const sha = (await git(dest, ["rev-parse", "--short", "HEAD"])).trim();
      merges.push({ branch: name, sha, result: "merged locally" });
    } catch (error) {
      try {
        await git(dest, ["merge", "--abort"]);
      } catch {
        /* merge did not start */
      }
      merges.push({ branch: name, sha: "", result: `CONFLICT — not merged. ${error.message.split("\n")[0]}` });
    }
  }
  const head = (await git(dest, ["rev-parse", "HEAD"])).trim();
  return { dir: path.resolve(dest), base, head, merges };
}
