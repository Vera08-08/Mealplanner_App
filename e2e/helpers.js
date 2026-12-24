// Shared helpers for the browser tests. They drive the web build of the app
// (Expo on :8081) against the real API (:4000) and the Docker database.
const { execFileSync } = require("child_process");

const APP_URL = process.env.E2E_APP_URL || "http://localhost:8081";
const API_URL = process.env.E2E_API_URL || "http://localhost:4000/api";
const DB_CONTAINER = process.env.E2E_DB_CONTAINER || "nourish-db";
const PASSWORD = "password123";
// Every test account matches this pattern so cleanup can't touch real users.
const TEST_EMAIL_LIKE = "e2e-%@example.com";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const newEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

/** Runs a query in the Docker database and returns the trimmed text output. */
function sql(query) {
  return execFileSync("docker", ["exec", DB_CONTAINER, "psql", "-U", "nourish", "-d", "nourish", "-tA", "-c", query])
    .toString()
    .trim();
}

const cleanupUsers = () => sql(`DELETE FROM users WHERE email LIKE '${TEST_EMAIL_LIKE}'`);

/** Polls `fn` until it returns true or the time runs out. */
async function waitFor(fn, ms = 15_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (await fn()) return true;
    } catch {
      // e.g. the page is mid-navigation; try again
    }
    await sleep(400);
  }
  return false;
}

// React Native Web keeps screens it has left in the DOM, just off-screen or
// clipped by the app's column on wide windows. The helpers only act on what is
// actually visible: the element (or something inside it) is what's drawn at its centre.
const ON_SCREEN = `(e) => {
  const r = e.getBoundingClientRect();
  if (e.offsetParent === null || r.width === 0 || r.height === 0) return false;
  const x = r.left + r.width / 2;
  const y = r.top + Math.min(r.height / 2, 20);
  if (x < 0 || x >= window.innerWidth || y < 0 || y >= window.innerHeight) return false;
  const hit = document.elementFromPoint(x, y);
  return !!hit && (e === hit || e.contains(hit));
}`;

/** Wraps a page with the actions the tests use. */
function driver(page) {
  async function visible(selector) {
    for (const h of await page.$$(selector)) {
      if (await h.evaluate((e, src) => new Function(`return ${src}`)()(e), ON_SCREEN)) return h;
    }
    throw new Error(`Nothing on screen matches ${selector}`);
  }

  async function type(selector, text) {
    const h = await visible(selector);
    await h.click();
    await h.evaluate((e) => e.select()); // select existing text so typing replaces it
    await h.type(text);
  }

  /**
   * Clicks a button-like element by its text or accessibility label.
   * `contains` matches part of the text (for buttons that start with an icon).
   */
  async function click(text, { contains = false } = {}) {
    const tryClick = () =>
      page.evaluate(
      (t, contains, src) => {
        const onScreen = new Function(`return ${src}`)();
        const roles = ["button", "radio", "tab", "link", "checkbox", "switch"].map((r) => `[role="${r}"]`).join(",");
        const els = [...document.querySelectorAll(`${roles},input[type="checkbox"]`)].filter(onScreen);
        const el = els.find((e) => {
          const s = (e.innerText || e.textContent || "").trim();
          const label = e.getAttribute("aria-label") || "";
          if (contains) return s.includes(t) || label.includes(t);
          return s === t || label === t || (s.endsWith(t) && s.length <= t.length + 2);
        });
        if (!el) return false;
        el.click();
        return true;
      },
      text,
      contains,
      ON_SCREEN,
    );
    // Retry briefly: the target may still be animating in, or be under a toast.
    const ok = await waitFor(tryClick, 6000);
    if (!ok) throw new Error(`Nothing clickable on screen called "${text}"`);
    await sleep(600);
  }

  const has = (text) => page.evaluate((t) => document.body.innerText.includes(t), text);
  const hasLabel = (label) => page.evaluate((l) => !!document.querySelector(`[aria-label="${l}"]`), label);

  /** Opens the app with empty storage, like a new device. */
  async function freshStart() {
    await page.goto(APP_URL, { waitUntil: "networkidle0", timeout: 240_000 });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle0" });
    await sleep(1500);
  }

  async function logIn(email) {
    await type('input[placeholder="you@example.com"]', email);
    await type('input[type="password"]', PASSWORD);
    await click("Log in");
  }

  async function signUp(name, email) {
    await click("No account yet? Create one");
    await sleep(800);
    await type('input[placeholder="e.g. Kwame"]', name);
    await type('input[placeholder="you@example.com"]', email);
    await type('input[type="password"]', PASSWORD);
    await click("Create account");
  }

  /** Walks through onboarding; `goal` and `diet` are button text, e.g. "Lose weight". */
  async function onboard({ goal = "Lose weight", diet = "No preference", meals = "3" } = {}) {
    if (!(await waitFor(() => has("Let's set up your")))) throw new Error("Onboarding did not open");
    await click("Get started");
    await click(goal, { contains: true });
    await click("Continue");
    await click(diet, { contains: true });
    await click("Continue");
    await click(meals);
    await click("Continue");
    await click("Create my plan");
  }

  return { page, visible, type, click, has, hasLabel, freshStart, logIn, signUp, onboard };
}

module.exports = { APP_URL, API_URL, PASSWORD, sleep, newEmail, sql, cleanupUsers, driver, waitFor };
