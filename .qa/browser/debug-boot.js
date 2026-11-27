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
  page.on("console", (m) => console.log("CONSOLE", m.type(), m.text()));
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("requestfailed", (r) => console.log("REQFAIL", r.url(), r.failure() && r.failure().errorText));
  await page.goto("http://localhost:8080/index.html?debug=1", { waitUntil: "load", timeout: 60000 });
  for (let i = 0; i < 12; i += 1) {
    await sleep(1000);
    const s = await page.evaluate(() => ({
      hm: !!window.__HM__,
      pct: document.querySelector("#splash-percent") ? document.querySelector("#splash-percent").textContent : null,
      disabled: document.querySelector("#btn-enter") ? document.querySelector("#btn-enter").disabled : null,
      ready: document.querySelector("#app").className,
    }));
    console.log(i + 1, JSON.stringify(s));
  }
  await page.screenshot({ path: "../shots/debug-boot.png" });
  await browser.close();
})();
