/*
 * Srizoni production launcher. Shipped as server.js in the deploy package; the Next.js standalone
 * server it wraps is shipped next to it as next-server.js.
 *
 * Why it exists: Next.js keeps the whole build in memory. When a new build is uploaded (CI or the
 * zip) while the app is running, the old process keeps rendering the OLD build, whose CSS/JS files
 * were just deleted on disk, so every page loses its styling (400/404 for /_next/static/*) until
 * someone presses Restart in the hosting panel.
 *
 * This launcher stays alive as the process the panel manages and runs the real server as a child.
 * When .next/BUILD_ID changes (a new build landed) it waits until the upload has finished, then
 * restarts only the child. It also restarts the child if it crashes.
 *
 * Set SRIZONI_NO_LAUNCHER=1 in the panel to bypass it and run the server directly.
 */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const DIR = __dirname;
const SERVER = path.join(DIR, "next-server.js");
const BUILD_ID_FILE = path.join(DIR, ".next", "BUILD_ID");
const POLL_MS = 5000;
const QUIET_MS = 20000; // the build files must look unchanged for this long before restarting
const MAX_WAIT_MS = 5 * 60 * 1000;

if (process.env.SRIZONI_NO_LAUNCHER === "1") {
  require(SERVER);
  return;
}

const log = (msg) => console.log(`[launcher] ${new Date().toISOString()} ${msg}`);
const readBuildId = () => {
  try {
    return fs.readFileSync(BUILD_ID_FILE, "utf8").trim();
  } catch {
    return "";
  }
};

/**
 * A fingerprint of the files a running server depends on: the build id, every file under
 * .next/static, and every .js file under .next/server. It changes while a new build is being
 * uploaded or extracted (files appear, vanish or change size) and is stable otherwise. Runtime
 * cache files (.next/cache, ISR html/json) are deliberately left out so normal traffic never
 * looks like a deploy. Modification times are left out too, because a zip keeps the old ones.
 */
function signature() {
  let count = 0;
  let bytes = 0;
  const walk = (dir, jsOnly) => {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, jsOnly);
      else if (!jsOnly || e.name.endsWith(".js")) {
        try {
          bytes += fs.statSync(full).size;
          count += 1;
        } catch {
          /* vanished mid-scan: the next scan will differ, which is the point */
        }
      }
    }
  };
  walk(path.join(DIR, ".next", "static"), false);
  walk(path.join(DIR, ".next", "server"), true);
  return `${readBuildId()}:${count}:${bytes}`;
}

let child = null;
let runningBuild = "";
let runningSig = "";
let startedAt = 0;
let stopping = false;
let restarting = false;
let crashes = 0;
let respawnTimer = null;

function start() {
  runningBuild = readBuildId();
  runningSig = signature();
  startedAt = Date.now();
  log(`starting server (build ${runningBuild || "unknown"})`);
  child = spawn(process.execPath, [SERVER], { cwd: DIR, env: process.env, stdio: "inherit" });
  child.on("exit", (code, signal) => {
    child = null;
    if (stopping || restarting) return;
    const lived = Date.now() - startedAt;
    crashes = lived > 60000 ? 0 : crashes + 1;
    const delay = Math.min(30000, 1000 * 2 ** Math.min(crashes, 5));
    log(`server exited (code ${code}, signal ${signal}); starting again in ${Math.round(delay / 1000)}s`);
    respawnTimer = setTimeout(start, delay);
  });
}

function stopChild() {
  return new Promise((resolve) => {
    if (!child) return resolve();
    const c = child;
    const kill = setTimeout(() => c.kill("SIGKILL"), 10000);
    c.once("exit", () => {
      clearTimeout(kill);
      resolve();
    });
    c.kill("SIGTERM");
  });
}

async function restartForNewBuild() {
  restarting = true;
  log("build files changed; waiting for the upload to finish");
  const began = Date.now();
  let last = signature();
  let stableSince = Date.now();
  while (Date.now() - began < MAX_WAIT_MS) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const now = signature();
    if (now !== last) {
      last = now;
      stableSince = Date.now();
    } else if (Date.now() - stableSince >= QUIET_MS) break;
  }
  await stopChild();
  crashes = 0;
  restarting = false;
  start();
}

// Cheap check every few seconds (build id), full fingerprint every ~30 s to catch the rest.
let ticks = 0;
setInterval(() => {
  if (stopping || restarting) return;
  ticks += 1;
  const id = readBuildId();
  if ((id && id !== runningBuild) || (ticks % 6 === 0 && signature() !== runningSig)) void restartForNewBuild();
}, POLL_MS).unref();

function shutdown() {
  stopping = true;
  if (respawnTimer) clearTimeout(respawnTimer);
  stopChild().then(() => process.exit(0));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

start();
// A bare timer keeps this process alive while the child is between restarts.
setInterval(() => {}, 1 << 30);
