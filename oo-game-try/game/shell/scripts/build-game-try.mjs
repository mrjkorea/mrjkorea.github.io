import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Build the oo-game-try shell.
 * Writes dist/ in this folder, then copies dist/index.html to oo-game-try/index.html
 * when that Pages folder is the parent of this workspace's destination.
 * Does not publish the live site. Does not touch operation-override/.
 */
const root = resolve(import.meta.dirname, "..");
const build = spawnSync("npx", ["vite", "build"], { cwd: root, stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);

const pagesIndex = process.env.OO_GAME_TRY_INDEX;
if (pagesIndex) {
  mkdirSync(resolve(pagesIndex, ".."), { recursive: true });
  copyFileSync(resolve(root, "dist", "index.html"), pagesIndex);
  console.log(`Copied the shell to ${pagesIndex}`);
} else {
  console.log("Shell build is in dist/index.html. Set OO_GAME_TRY_INDEX to copy it into oo-game-try/index.html.");
}
