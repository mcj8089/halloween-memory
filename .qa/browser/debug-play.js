const puppeteer = require("puppeteer-core");
const CHROME = "C:/Users/Administrator/AppData/Local/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--mute-audio"],
    defaultViewport: { width: 1280, height: 720 },
  });
  const page = await browser.newPage();
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("CONSOLE", m.type(), m.text()); });
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message, "\n", e.stack));
  await page.goto("http://localhost:8090/index.html?debug=1", { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => {
    const b = document.querySelector("#btn-enter");
    return b && !b.disabled;
  }, { timeout: 60000 });
  await page.click("#btn-enter");
  await page.waitForFunction(() => window.__HM__ && window.__HM__.screens.current === "menu");
  await sleep(800);
  await page.click("#btn-play");
  await sleep(2500);
  const s = await page.evaluate(() => {
    const hm = window.__HM__;
    const tut = hm.engine.tutorial;
    const layer = document.querySelector("#tutorial-layer");
    const cards = document.querySelectorAll(".card");
    const first = cards[0];
    return {
      screen: hm.screens.current,
      engine: hm.engine.state,
      tutorialActive: hm.engine.tutorialActive,
      tutActive: tut.active,
      tutIndex: tut.index,
      dom: tut.dom ? Object.keys(tut.dom) : null,
      layer: layer ? { hidden: layer.hidden, html: layer.innerHTML.length, rect: layer.getBoundingClientRect().toJSON() } : null,
      cards: cards.length,
      cardRect: first ? first.getBoundingClientRect().toJSON() : null,
      boardRect: document.querySelector("#board") ? document.querySelector("#board").getBoundingClientRect().toJSON() : null,
      boardCards: hm.board.cards.map((c) => ({ id: c.type.id, w: c.el.getBoundingClientRect().width, cls: c.el.className })),
      boardBusy: hm.board.busy,
      boardLocked: hm.board.locked,
      dealDone: hm.board.dealDone,
      pairs: hm.board.remainingPairs(),
    };
  });
  console.log(JSON.stringify(s, null, 2));
  await page.screenshot({ path: "../shots/debug-play.png" });
  await browser.close();
})();
