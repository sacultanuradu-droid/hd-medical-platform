import childProcess from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const runtimeRequire = createRequire("C:/Users/radu.CORP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/");
const { chromium } = runtimeRequire("playwright");

const nodePath = "C:/Users/radu.CORP/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe";
let serverProcess = null;

function requestPrototype() {
  return new Promise((resolve, reject) => {
    const req = http.get("http://127.0.0.1:4000/prototype.html", response => {
      response.resume();
      resolve(response.statusCode);
    });
    req.on("error", reject);
  });
}

async function ensureServer() {
  try {
    const status = await requestPrototype();
    if (status === 200) return;
  } catch {
    // Start a local server below.
  }

  serverProcess = childProcess.spawn(nodePath, ["apps/api/server.js"], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"]
  });

  for (let index = 0; index < 24; index += 1) {
    try {
      const status = await requestPrototype();
      if (status === 200) return;
    } catch {
      // Wait and retry.
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }

  throw new Error("Prototype server unavailable");
}

async function main() {
  await ensureServer();
  fs.mkdirSync("screenshots", { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe"
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto("http://127.0.0.1:4000/prototype.html", { waitUntil: "networkidle" });
  await page.locator('[data-screen="documents"]').click();
  await page.locator('[data-action="uploadDocument"]').first().click();
  const modalVisible = await page.locator('#modal[aria-hidden="false"]').count();
  await page.locator('[data-action="closeModal"]').click();
  await page.selectOption("#persona", "doctor");
  await page.locator('[data-screen="clinical"]').click();
  const title = await page.locator("#screen-title").innerText();
  const navCount = await page.locator(".nav-button").count();
  const screenshot = path.resolve("screenshots/prototype-cliquable-hd.png");
  await page.screenshot({ path: screenshot, fullPage: true });
  await browser.close();

  console.log(JSON.stringify({ title, navCount, modalVisible, screenshot }, null, 2));
}

main()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => {
    if (serverProcess) serverProcess.kill();
  });
