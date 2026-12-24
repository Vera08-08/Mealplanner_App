#!/usr/bin/env node
// Runs the browser tests: `npm run test:e2e` (all) or `npm run test:e2e -- sync` (by file name).
// Needs: Expo web on :8081 (`npx expo start --web`), the API on :4000
// (`npm --prefix server run dev`) and the database (`server/scripts/start-db.sh`).
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const { APP_URL, API_URL, cleanupUsers, driver, sql } = require("./helpers");

const CHROME_PATHS = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

const SCREENSHOTS = path.join(__dirname, "screenshots");

async function reachable(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function preflight() {
  const problems = [];
  if (!(await reachable(APP_URL))) problems.push(`App not reachable at ${APP_URL}. Start it with: npx expo start --web`);
  if (!(await reachable(`${API_URL}/health`))) problems.push(`API not reachable at ${API_URL}. Start it with: npm --prefix server run dev`);
  try {
    sql("SELECT 1");
  } catch {
    problems.push("Database container not running. Start it with: server/scripts/start-db.sh");
  }
  const chrome = CHROME_PATHS.find((p) => fs.existsSync(p));
  if (!chrome) problems.push("Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.");
  return { problems, chrome };
}

async function main() {
  const filter = process.argv[2];
  const files = fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith(".e2e.js") && (!filter || f.includes(filter)))
    .sort();
  if (!files.length) {
    console.error(`No e2e tests match "${filter}".`);
    return 1;
  }

  const { problems, chrome } = await preflight();
  if (problems.length) {
    console.error("Can't run the browser tests yet:\n" + problems.map((p) => `  • ${p}`).join("\n"));
    return 1;
  }
  fs.mkdirSync(SCREENSHOTS, { recursive: true });

  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  let failed = 0;
  let passed = 0;

  try {
    for (const file of files) {
      const test = require(path.join(__dirname, file));
      console.log(`\n▶ ${test.name}`);
      // Each test gets its own browser profile, so storage never leaks between tests.
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width: 400, height: 860, deviceScaleFactor: 2 });
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      const check = (label, ok) => {
        console.log(`  ${ok ? "✓" : "✗"} ${label}`);
        if (ok) passed++;
        else failed++;
      };

      try {
        await test.run({ ...driver(page), check });
      } catch (e) {
        failed++;
        console.log(`  ✗ stopped: ${e.message}`);
        const shot = path.join(SCREENSHOTS, `${path.basename(file, ".e2e.js")}-failure.png`);
        await page.screenshot({ path: shot }).catch(() => {});
        console.log(`    screenshot: ${path.relative(process.cwd(), shot)}`);
      }
      if (pageErrors.length) {
        failed++;
        console.log(`  ✗ page errors:\n${pageErrors.map((m) => `      ${m}`).join("\n")}`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    cleanupUsers();
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  return failed ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e);
    try {
      cleanupUsers();
    } catch {}
    process.exit(1);
  },
);
