/* Captures the real marketing deliverables: 1920x1080 screenshots, a 1280x720
   thumbnail and a CDP screencast of live gameplay that ffmpeg turns into a GIF. */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const CHROME = "C:/Users/Administrator/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = process.env.HM_BASE || "http://localhost:8090/index.html?debug=1";
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "marketing");
const FRAMES = path.join(OUT, ".frames");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

fs.mkdirSync(path.join(OUT, "screenshots"), { recursive: true });

async function newPage(browser, width, height) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => {
    const b = document.querySelector("#btn-enter");
    return b && !b.disabled;
  }, { timeout: 60000 });
  await page.click("#btn-enter");
  await page.waitForFunction(() => window.__HM__ && window.__HM__.screens.current === "menu", { timeout: 20000 });
  await sleep(1200);
  return page;
}

async function playPairs(page, count, delay) {
  for (let n = 0; n < count; n++) {
    const pair = await page.evaluate(() => {
      const board = window.__HM__.board;
      const groups = new Map();
      board.cards.forEach((c) => {
        if (c.matched) return;
        const l = groups.get(c.type.id) || [];
        l.push(c);
        groups.set(c.type.id, l);
      });
      for (const l of groups.values()) {
        if (l.length !== 2) continue;
        return l.map((c) => {
          const r = c.el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        });
      }
      return null;
    });
    if (!pair) return n;
    await page.mouse.click(pair[0].x, pair[0].y);
    await sleep(delay);
    await page.mouse.click(pair[1].x, pair[1].y);
    await sleep(delay * 4);
  }
  return count;
}

async function startLevel(page, id) {
  await page.evaluate((levelId) => {
    const hm = window.__HM__;
    hm.sdk.save.patch({ tutorialDone: true });
    hm.engine.requestLevel(levelId, { carryScore: 0, skipBossIntro: true, origin: "chapters" });
  }, id);
  await page.waitForFunction((levelId) => {
    const e = window.__HM__.engine;
    return e.levelId === levelId && e.state === "playing";
  }, { timeout: 20000, polling: 100 }, id);
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--force-device-scale-factor=1"],
    defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  });

  /* ---------------------------------------------------- 3 HD screenshots */
  const hd = await browser.newPage();
  await hd.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await hd.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await hd.waitForFunction(() => {
    const b = document.querySelector("#btn-enter");
    return b && b.dataset.ready === "1";
  }, { timeout: 60000 });
  await sleep(1300);
  await hd.screenshot({ path: path.join(OUT, "screenshots", "screenshot-00-splash.png") });
  console.log("hd splash ok");
  await hd.click("#btn-enter");
  await hd.waitForFunction(() => window.__HM__ && window.__HM__.screens.current === "menu", { timeout: 20000 });
  await sleep(1200);
  await hd.screenshot({ path: path.join(OUT, "screenshots", "screenshot-01-menu.png") });
  console.log("hd menu ok");

  await startLevel(hd, 8);
  await sleep(900);
  await playPairs(hd, 5, 260);
  await sleep(700);
  // flip one more pair and shoot while both cards are face up
  const flip = await hd.evaluate(() => {
    const board = window.__HM__.board;
    const groups = new Map();
    board.cards.forEach((c) => {
      if (c.matched) return;
      const l = groups.get(c.type.id) || [];
      l.push(c);
      groups.set(c.type.id, l);
    });
    for (const l of groups.values()) {
      if (l.length !== 2) continue;
      return l.map((c) => {
        const r = c.el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    }
    return null;
  });
  await hd.mouse.click(flip[0].x, flip[0].y);
  await sleep(300);
  await hd.mouse.click(flip[1].x, flip[1].y);
  await sleep(420);
  await hd.screenshot({ path: path.join(OUT, "screenshots", "screenshot-02-gameplay.png") });
  console.log("hd gameplay ok", await hd.evaluate(() => ({ score: window.__HM__.engine.runScore, matched: window.__HM__.board.cards.filter((c) => c.matched).length })));

  await startLevel(hd, 14);
  await sleep(1400);
  await playPairs(hd, 2, 260);
  await hd.screenshot({ path: path.join(OUT, "screenshots", "screenshot-03-boss.png") });
  console.log("hd boss ok", await hd.evaluate(() => ({ cards: window.__HM__.board.cards.length })));
  await hd.close();

  /* ------------------------------------------------------- thumbnail */
  const th = await browser.newPage();
  await th.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await th.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await th.evaluate(() => localStorage.clear());
  await th.reload({ waitUntil: "load" });
  await th.waitForFunction(() => {
    const b = document.querySelector("#btn-enter");
    return b && !b.disabled;
  }, { timeout: 60000 });
  await th.click("#btn-enter");
  await th.waitForFunction(() => window.__HM__ && window.__HM__.screens.current === "menu", { timeout: 20000 });
  await sleep(1400);
  await th.screenshot({ path: path.join(OUT, "thumbnail.png") });
  console.log("thumbnail ok", await th.evaluate(() => document.querySelector("#menu-chapter").textContent));
  await th.close();

  /* ------------------------------------------------- live gameplay GIF */
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });
  const rec = await newPage(browser, 1280, 720);
  await startLevel(rec, 5);
  await sleep(1000);

  const cdp = await rec.createCDPSession();
  const frames = [];
  let t0 = 0;
  cdp.on("Page.screencastFrame", async ({ data, sessionId }) => {
    if (!t0) t0 = Date.now();
    frames.push({ t: Date.now() - t0, buf: Buffer.from(data, "base64") });
    try { await cdp.send("Page.screencastFrameAck", { sessionId }); } catch { /* session closed */ }
  });
  await cdp.send("Page.startScreencast", { format: "png", maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });

  const started = Date.now();
  while (Date.now() - started < 11000) {
    const s = await rec.evaluate(() => ({ state: window.__HM__.engine.state, pairs: window.__HM__.board.remainingPairs() }));
    if (s.state !== "playing" || s.pairs === 0) break;
    const pair = await rec.evaluate(() => {
      const board = window.__HM__.board;
      const groups = new Map();
      board.cards.forEach((c) => {
        if (c.matched) return;
        const l = groups.get(c.type.id) || [];
        l.push(c);
        groups.set(c.type.id, l);
      });
      const two = [...groups.values()].filter((l) => l.length === 2);
      if (!two.length) return null;
      const pick = two[Math.floor(Math.random() * two.length)];
      const other = [...groups.values()].find((l) => l.length === 2 && l !== pick);
      const chosen = Math.random() < 0.25 && other ? [pick[0], other[0]] : pick;
      return chosen.map((c) => {
        const r = c.el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    });
    if (!pair) break;
    await rec.mouse.click(pair[0].x, pair[0].y);
    await sleep(430);
    await rec.mouse.click(pair[1].x, pair[1].y);
    await sleep(950);
  }
  await sleep(600);
  await cdp.send("Page.stopScreencast");
  const span = frames.length > 1 ? frames[frames.length - 1].t : 1000;
  console.log("frames", frames.length, "span(ms)", span, "fps", (frames.length / (span / 1000)).toFixed(1));
  frames.forEach((f, i) => fs.writeFileSync(path.join(FRAMES, String(i).padStart(4, "0") + ".png"), f.buf));
  fs.writeFileSync(path.join(FRAMES, "meta.json"), JSON.stringify({ frames: frames.length, spanMs: span }));
  await rec.close();
  await browser.close();
  console.log("capture done");
})();
