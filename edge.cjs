const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const url = process.env.BASE_URL || "http://127.0.0.1:3177";
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const ready = async () => p.waitForSelector("main[data-ready=true]");
  const wait = (ms) => p.waitForTimeout(ms);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  try {
    await p.goto(url, { timeout: 120000 });
    await ready();
    assert.equal(await p.locator("main").getAttribute("data-intro"), "false");
    await wait(600);
    await p.screenshot({ path: "qa/mobile.jpg" });
    const client = await p.context().newCDPSession(p);
    for (const [type, y] of [
      ["touchStart", 500],
      ["touchMove", 440],
      ["touchMove", 390],
      ["touchMove", 350],
      ["touchMove", 350],
      ["touchEnd", 0],
    ]) {
      await wait(110);
      await client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 20, y }] : [],
      });
    }
    await p.waitForFunction(() => scrollY > 10);
    await wait(300);
    assert.equal(new URL(p.url()).pathname, "/");
    await p.evaluate(() => scrollTo(0, 692));
    await p.waitForURL("**/work");
    console.log("reduced motion and swipe ok");
    for (const route of ["nivaranam", "cropiq", "getme", "grid-dev"]) {
      await p.goto(url + "/work/" + route);
      await ready();
      await p.locator("article").waitFor();
      await p.locator("article button").last().scrollIntoViewIfNeeded();
      assert(await p.locator("article").evaluate((e) => e.scrollTop > 0));
    }
    console.log("all direct routes scroll");
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.route("**/image.jpg", (r) => r.abort());
    await p.goto(url);
    await ready();
    await wait(500);
    await p.screenshot({ path: "qa/missing.jpg" });
    console.log("missing image checked");
    await p.unrouteAll();
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.reload();
    await ready();
    await p.getByText("Skip intro", { exact: true }).click();
    const canvas = await p.locator("canvas").first().elementHandle();
    for (let i = 0; i < 5; i++) await p.mouse.wheel(0, 120);
    await p.waitForURL("**/work");
    for (const name of ["Research", "Journey", "Contact"])
      await p.getByText(name, { exact: true }).first().click();
    await wait(2700);
    assert(await canvas.evaluate((e) => e.isConnected));
    await p.screenshot({ path: "qa/interrupt.jpg" });
    console.log("continuous scroll, interruption, persistent canvas ok");
    const metrics = await p.evaluate(async () => {
      const start = performance.now();
      let n = 0;
      while (performance.now() - start < 2400) {
        await new Promise(requestAnimationFrame);
        n++;
      }
      return { n, elapsed: performance.now() - start };
    });
    console.log("rAF sample", metrics);
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        return name === "webgl2" ? null : original.call(this, name, ...args);
      };
    });
    await p.reload();
    await ready();
    await p.goto(url);
    await ready();
    await p.getByRole("img").waitFor();
    assert(await p.getByRole("img").isVisible());
    console.log("WebGL fallback ok", errors);
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
