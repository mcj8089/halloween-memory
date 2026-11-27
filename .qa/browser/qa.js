const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const CHROME = "C:/Users/Administrator/AppData/Local/Google/Chrome/Application/chrome.exe";
const BASE = process.env.HM_BASE || "http://localhost:8090/index.html?debug=1";
const ROOT = path.resolve(__dirname, "../..");
const SHOTS = path.join(ROOT, ".qa/shots");
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function snapshot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, name + ".png") });
  console.log("shot", name);
}

async function state(page) {
  return page.evaluate(() => {
    const hm = window.__HM__;
    if (!hm) return { missing: true };
    const engine = hm.engine;
    const board = hm.board;
    return {
      screen: hm.screens.current,
      engine: engine.state,
      tutorial: engine.tutorialActive,
      tutorialStep: engine.tutorial.index,
      modal: hm.screens.topModal(),
      cards: board.cards.length,
      pairs: board.remainingPairs(),
      time: Math.round(engine.timeLeft),
      score: engine.runScore,
      displayed: Math.round(engine.displayScore),
      turns: engine.turns,
      hints: engine.hints,
      locked: board.locked,
      busy: board.busy,
      boss: !!engine.level && !!engine.level.boss,
    };
  });
}

async function waitState(page, fn, label, timeout = 15000) {
  try {
    await page.waitForFunction(fn, { timeout, polling: 100 });
  } catch (err) {
    const s = await state(page);
    throw new Error("timeout: " + label + " " + JSON.stringify(s));
  }
}

async function pairCenters(page) {
  return page.evaluate(() => {
    const board = window.__HM__.board;
    const groups = new Map();
    board.cards.forEach((c) => {
      if (c.matched) return;
      const list = groups.get(c.type.id) || [];
      list.push(c);
      groups.set(c.type.id, list);
    });
    const out = [];
    groups.forEach((list) => {
      if (list.length !== 2) return;
      out.push(list.map((c) => {
        const r = c.el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: c.type.id };
      }));
    });
    return out;
  });
}

async function playPairs(page, limit = 99) {
  let played = 0;
  while (played < limit) {
    const s = await state(page);
    if (s.engine !== "playing") break;
    const pairs = await pairCenters(page);
    if (!pairs.length) break;
    const pair = pairs[0];
    await page.mouse.click(pair[0].x, pair[0].y);
    await sleep(120);
    await page.mouse.click(pair[1].x, pair[1].y);
    await sleep(1050);
    played += 1;
  }
  return played;
}

async function newPage(browser, width, height, url = BASE) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  page.on("requestfailed", (req) => {
    if (req.url().startsWith("http://localhost")) errors.push("requestfailed: " + req.url());
  });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(
    () => {
      const btn = document.querySelector("#btn-enter");
      return btn && !btn.disabled;
    },
    { timeout: 60000 }
  );
  return { page, errors };
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-gpu",
      "--hide-scrollbars",
      "--mute-audio",
      "--force-device-scale-factor=1",
      ...(BASE.startsWith("file:") ? ["--allow-file-access-from-files"] : []),
    ],
    defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  });

  const { page, errors } = await newPage(browser, 1280, 720);
  await sleep(900);
  await snapshot(page, "01-splash");
  console.log("splash", await page.evaluate(() => ({
    pct: document.querySelector("#splash-percent").textContent,
    h: document.querySelector("#screen-splash").getBoundingClientRect().height,
    w: innerWidth,
    hh: innerHeight,
    scrollW: document.documentElement.scrollWidth,
  })));

  await page.click("#btn-enter");
  await waitState(page, () => window.__HM__ && window.__HM__.screens.current === "menu", "menu");
  await sleep(700);
  await snapshot(page, "02-menu");
  console.log("menu", await page.evaluate(() => {
    const r = document.querySelector(".menu__lead").getBoundingClientRect();
    const foot = document.querySelector(".menu__foot").getBoundingClientRect();
    return { lead: { x: r.x, y: r.y, w: r.width, h: r.height }, footY: foot.y, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, vw: innerWidth, vh: innerHeight };
  }));

  await page.click("#btn-settings");
  await waitState(page, () => window.__HM__.screens.topModal() === "settings", "settings");
  await sleep(400);
  await snapshot(page, "03-settings");
  await page.click("#set-music");
  console.log("music off", await page.evaluate(() => window.__HM__.sdk.save.settings.music));
  await page.click("#set-music");
  await page.click('[data-modal="settings"] [data-close]');
  await sleep(300);

  await page.click("#btn-chapters");
  await waitState(page, () => window.__HM__.screens.current === "chapters", "chapters");
  await sleep(600);
  await snapshot(page, "04-chapters");
  console.log("chapters", await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll(".chapter"));
    return { count: cards.length, locked: cards.filter((c) => c.classList.contains("is-locked")).length, first: cards[0].getBoundingClientRect().toJSON(), scrollH: document.querySelector("#chapters-scroll").scrollHeight, clientH: document.querySelector("#chapters-scroll").clientHeight };
  }));
  await page.click("#btn-chapters-back");
  await waitState(page, () => window.__HM__.screens.current === "menu", "menu back");

  await page.click("#btn-play");
  await waitState(page, () => window.__HM__.engine.tutorialActive === true, "tutorial intro");
  await sleep(600);
  await snapshot(page, "05-tutorial-intro");
  console.log("tutorial", await page.evaluate(() => ({
    step: window.__HM__.engine.tutorial.index,
    target: !!window.__HM__.engine.tutorial.target,
    center: window.__HM__.engine.tutorial.dom.bubble.classList.contains("is-center"),
    bubble: window.__HM__.engine.tutorial.dom.bubble.getBoundingClientRect().toJSON(),
  })));

  await page.click(".tut__next");
  await waitState(page, () => window.__HM__.engine.tutorial.index === 1 && !!window.__HM__.engine.tutorial.target, "tutorial flip");
  await sleep(500);
  await snapshot(page, "06-tutorial-flip");
  await page.click(".card.is-tutorial-target");
  await waitState(page, () => window.__HM__.engine.tutorial.index === 2, "tutorial twin step");
  await sleep(700);
  const twinCheck = await page.evaluate(() => {
    const tut = window.__HM__.engine.tutorial;
    const board = window.__HM__.board;
    return {
      first: tut.firstCard && tut.firstCard.type.id,
      target: tut.target && tut.target.type.id,
      isTwin: !!tut.firstCard && !!tut.target && board.twinOf(tut.firstCard) === tut.target,
      targetUp: tut.target ? tut.target.faceUp : null,
    };
  });
  console.log("twinCheck", twinCheck);
  await snapshot(page, "07-tutorial-twin");
  await page.click(".card.is-tutorial-target");
  await waitState(page, () => window.__HM__.engine.tutorial.index === 3, "tutorial candle step");
  await sleep(600);
  await snapshot(page, "08-tutorial-candle");
  await page.click(".tut__next");
  await waitState(page, () => window.__HM__.engine.tutorial.index === 4, "tutorial turns step");
  await page.click(".tut__next");
  await waitState(page, () => window.__HM__.engine.tutorialActive === false, "tutorial done");
  await sleep(500);
  await snapshot(page, "09-game-level1");
  console.log("after tutorial", await state(page));

  await page.click("#btn-hint");
  await sleep(350);
  await snapshot(page, "10-hint");
  await sleep(2200);

  const played = await playPairs(page, 3);
  console.log("pairs played", played);
  await waitState(page, () => window.__HM__.engine.state === "complete", "level complete", 20000);
  await sleep(700);
  await snapshot(page, "11-complete");
  console.log("complete", await page.evaluate(() => ({
    stars: window.__HM__.engine.lastOutcome.stars,
    score: window.__HM__.engine.lastOutcome.score,
    modal: window.__HM__.screens.topModal(),
    saved: JSON.parse(localStorage.getItem("halloween-memory.save.v1")).run,
  })));

  await page.click("#btn-next");
  await waitState(page, () => window.__HM__.engine.levelId === 2 && window.__HM__.engine.timerRunning, "level 2");
  await sleep(900);
  await snapshot(page, "12-level2");

  await page.evaluate(() => {
    window.__HM__.engine.requestLevel(14, { carryScore: 1200, origin: "chapters" });
  });
  await waitState(page, () => window.__HM__.screens.topModal() === "boss", "boss intro");
  await sleep(900);
  await snapshot(page, "13-boss-intro");
  await page.click("#btn-begin-duel");
  await waitState(page, () => window.__HM__.engine.levelId === 14 && window.__HM__.engine.timerRunning, "boss level", 20000);
  await sleep(700);
  await snapshot(page, "14-boss-duel");
  console.log("boss", await page.evaluate(() => ({
    boss: window.__HM__.engine.boss.running,
    ratio: window.__HM__.engine.boss.hpRatio,
    barHidden: document.querySelector("#boss-bar").hidden,
    cards: window.__HM__.board.cards.length,
    cardW: window.__HM__.board.cards[0].el.getBoundingClientRect().width,
  })));

  await page.evaluate(() => window.__HM__.engine.applyBossSkill("fog", { seconds: 5, coverage: 0.5 }));
  await sleep(450);
  await snapshot(page, "15-boss-fog");
  console.log("fog", await page.evaluate(() => ({
    fogged: window.__HM__.board.cards.filter((c) => c.fogged).length,
    overlay: document.querySelector("#board-fog").classList.contains("is-active"),
  })));

  await page.evaluate(() => window.__HM__.engine.pause());
  await waitState(page, () => window.__HM__.screens.topModal() === "pause", "pause");
  await sleep(450);
  await snapshot(page, "16-pause");
  await page.click("#btn-pause-settings");
  await waitState(page, () => window.__HM__.screens.topModal() === "settings", "pause settings");
  await sleep(400);
  await snapshot(page, "17-pause-settings");
  await page.click('[data-modal="settings"] [data-close]');
  await waitState(page, () => window.__HM__.screens.topModal() === "pause", "back to pause");
  await page.click("#btn-resume");
  await waitState(page, () => window.__HM__.engine.state === "playing", "resumed");

  await page.evaluate(() => window.__HM__.engine.exitTo("menu"));
  await waitState(page, () => window.__HM__.screens.current === "menu", "menu again");
  await sleep(500);
  await page.click("#btn-share-menu");
  await waitState(page, () => window.__HM__.screens.topModal() === "share", "share modal");
  await sleep(1200);
  await snapshot(page, "18-share");
  console.log("share", await page.evaluate(() => {
    const c = document.querySelector("#share-canvas");
    const ctx = c.getContext("2d");
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 3; i < d.length; i += 4000) if (d[i] > 0) ink++;
    return { channels: document.querySelectorAll(".share__channel").length, ink, w: c.width, h: c.height, nativeHidden: document.querySelector("#btn-native-share").hidden };
  }));
  await page.click('[data-modal="share"] [data-close]');
  await sleep(300);

  /* Boss victory */
  await page.evaluate(() => {
    window.__HM__.engine.requestLevel(14, { carryScore: 1200, skipBossIntro: true, origin: "chapters" });
  });
  await waitState(page, () => window.__HM__.engine.levelId === 14 && window.__HM__.engine.timerRunning, "boss direct");
  await sleep(600);
  await page.evaluate(() => window.__HM__.engine.finishBoss());
  await waitState(page, () => window.__HM__.screens.topModal() === "victory", "victory");
  await sleep(800);
  await snapshot(page, "18b-victory");
  console.log("victory", await page.evaluate(() => ({
    screen: window.__HM__.screens.current,
    stars: document.querySelectorAll("#victory-stars .star.is-on").length,
    score: document.querySelector("#victory-score").textContent,
    pairs: document.querySelector("#victory-pairs").textContent,
    saved: JSON.parse(localStorage.getItem("halloween-memory.save.v1")).stats.bossDefeated,
  })));
  await page.click("#btn-victory-chapters");
  await waitState(page, () => window.__HM__.screens.current === "chapters", "chapters after victory");
  await sleep(400);

  /* Game over */
  await page.evaluate(() => window.__HM__.engine.requestLevel(2, { carryScore: 0, origin: "chapters" }));
  await waitState(page, () => window.__HM__.engine.levelId === 2 && window.__HM__.engine.timerRunning, "gameover level");
  await sleep(500);
  await page.evaluate(() => { window.__HM__.engine.timeLeft = 0.02; });
  await waitState(page, () => window.__HM__.screens.topModal() === "gameover", "gameover");
  await sleep(700);
  await snapshot(page, "18c-gameover");
  console.log("gameover", await page.evaluate(() => ({
    modal: window.__HM__.screens.topModal(),
    score: document.querySelector("#gameover-score").textContent,
    failed: JSON.parse(localStorage.getItem("halloween-memory.save.v1")).stats.failed,
  })));
  await page.click("#btn-retry");
  await waitState(page, () => window.__HM__.engine.state === "playing" && window.__HM__.screens.topModal() === null, "retry");

  await page.evaluate(() => {
    document.querySelector("#app").classList.add("is-ready");
    window.__HM__.screens.show("menu");
  });
  await sleep(300);

  console.log("errors-desktop", errors);

  /* Mobile — fresh save, first-run experience */
  const mobile = await newPage(browser, 390, 844);
  await mobile.page.evaluate(() => localStorage.clear());
  await mobile.page.reload({ waitUntil: "load" });
  await mobile.page.waitForFunction(
    () => {
      const btn = document.querySelector("#btn-enter");
      return btn && !btn.disabled;
    },
    { timeout: 60000 }
  );
  await sleep(800);
  await snapshot(mobile.page, "19-mobile-splash");
  await mobile.page.click("#btn-enter");
  await waitState(mobile.page, () => window.__HM__.screens.current === "menu", "mobile menu");
  await sleep(700);
  await snapshot(mobile.page, "20-mobile-menu");
  console.log("mobile-menu", await mobile.page.evaluate(() => {
    const lead = document.querySelector(".menu__lead").getBoundingClientRect();
    const foot = document.querySelector(".menu__foot").getBoundingClientRect();
    return { lead: { y: lead.y, h: lead.height, w: lead.width }, footY: foot.y, scrollH: document.documentElement.scrollHeight, vh: innerHeight, scrollW: document.documentElement.scrollWidth, vw: innerWidth };
  }));
  await mobile.page.click("#btn-play");
  await sleep(2500);
  if (await mobile.page.evaluate(() => window.__HM__.engine.tutorialActive)) {
    await mobile.page.evaluate(() => window.__HM__.engine.tutorial.finish(true));
  }
  await waitState(mobile.page, () => window.__HM__.engine.timerRunning === true, "mobile game");
  await sleep(600);
  await snapshot(mobile.page, "21-mobile-game");
  console.log("mobile-game", await mobile.page.evaluate(() => {
    const stage = document.querySelector("#stage").getBoundingClientRect();
    const frame = document.querySelector("#board-frame").getBoundingClientRect();
    const card = document.querySelector(".card").getBoundingClientRect();
    const hud = document.querySelector(".hud").getBoundingClientRect();
    return { stage: { w: stage.width, h: stage.height, y: stage.y }, frame: { w: frame.width, h: frame.height, y: frame.y }, card: { w: card.width, h: card.height }, hud: { h: hud.height }, vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth };
  }));
  console.log("errors-mobile", mobile.errors);

  await browser.close();

  const all = errors.concat(mobile.errors);
  if (all.length) {
    console.log("FAILURES", all);
    process.exitCode = 1;
  } else {
    console.log("NO CONSOLE ERRORS");
  }
})().catch(async (err) => {
  console.error("QA FAILED", err);
  process.exit(1);
});
