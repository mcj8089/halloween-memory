const puppeteer = require("puppeteer-core");
const CHROME = "C:/Users/Administrator/AppData/Local/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--mute-audio"],
    defaultViewport: { width: 1280, height: 720 },
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("requestfailed", (r) => console.log("REQFAIL", r.url()));
  page.on("response", (r) => { if (r.status() >= 400) console.log("HTTP", r.status(), r.url()); });
  await page.goto("http://localhost:8090/index.html?debug=1", { waitUntil: "load" });
  await page.waitForFunction(() => { const b = document.querySelector("#btn-enter"); return b && !b.disabled; }, { timeout: 60000 });
  await page.click("#btn-enter");
  await sleep(700);
  await page.click("#btn-play");
  await sleep(2500);
  const info = await page.evaluate(() => {
    const card = document.querySelector(".card");
    const inner = card.querySelector(".card__inner");
    const back = card.querySelector(".card__face--back");
    const cs = getComputedStyle(card);
    const ci = getComputedStyle(inner);
    const cb = getComputedStyle(back);
    const board = document.querySelector("#board");
    const bcs = getComputedStyle(board);
    const frame = document.querySelector("#board-frame");
    return {
      card: { opacity: cs.opacity, visibility: cs.visibility, display: cs.display, transform: cs.transform, zIndex: cs.zIndex, animation: cs.animationName },
      inner: { opacity: ci.opacity, transform: ci.transform, visibility: ci.visibility },
      back: { opacity: cb.opacity, bg: cb.backgroundImage.slice(0, 120), bgColor: cb.backgroundColor, visibility: cb.visibility, transform: cb.transform, boxShadow: cb.boxShadow.slice(0, 80) },
      board: { opacity: bcs.opacity, transform: bcs.transform, zIndex: bcs.zIndex, bg: bcs.backgroundColor, overflow: bcs.overflow },
      frame: { zIndex: getComputedStyle(frame).zIndex, filter: getComputedStyle(frame).filter, transform: getComputedStyle(frame).transform, overflow: getComputedStyle(frame).overflow, bg: getComputedStyle(frame).backgroundImage.slice(0, 100) },
      anims: card.getAnimations().map((a) => ({ state: a.playState, name: a.animationName, fill: a.effect.getTiming().fill })),
      at: (() => { const r = card.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el ? el.className + "|" + el.tagName : null; })(),
      imgOk: (() => { const im = new Image(); im.src = back.style.backgroundImage.slice(5, -2); return im.complete; })(),
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await page.screenshot({ path: "../shots/debug-cards-a.png" });
  await page.evaluate(() => {
    document.querySelectorAll(".card").forEach((c) => {
      c.style.outline = "3px solid red";
      c.querySelector(".card__face--back").style.background = "magenta";
    });
  });
  await sleep(300);
  await page.screenshot({ path: "../shots/debug-cards-b.png" });
  await browser.close();
})();
