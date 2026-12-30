const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await page.goto(process.env.BASE_URL || "http://localhost:3000/", {
      timeout: 90000,
    });
    const sky = page.locator("main > div").first();
    const read = () =>
      sky.evaluate((e) => [
        getComputedStyle(e.parentElement).backgroundColor,
        +getComputedStyle(e).opacity,
        getComputedStyle(e, "::before").transform,
        getComputedStyle(e, "::after").transform,
      ]);
    await page.waitForSelector("main[data-ready=true]");
    assert.deepEqual((await read()).slice(0, 2), ["rgb(0, 0, 0)", 0]);
    await page.getByText("Skip intro").click();
    await page.waitForTimeout(900);
    for (const t of [0, 0.25, 0.5, 0.75, 1, 0.5, 0]) {
      await page.evaluate(
        (p) => window.scrollTo(0, Math.round(innerHeight * 0.82) * p),
        t,
      );
      const goal = t * t * (3 - 2 * t);
      await page.waitForFunction(
        (n) =>
          Math.abs(
            +getComputedStyle(document.querySelector("main > div")).opacity - n,
          ) < 0.001,
        goal,
      );
      console.log(t, (await read())[1]);
      if ([0, 0.5, 1].includes(t))
        await page.screenshot({ path: "qa/sc-sky" + t + ".jpg", quality: 88 });
      if (t === 1) {
        const a = await read();
        await page.waitForTimeout(950);
        const b = await read();
        assert.notEqual(a[2], b[2]);
        assert.notEqual(a[3], b[3]);
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByText("Work", { exact: true }).first().click();
    await page.waitForTimeout(400);
    assert.deepEqual((await read()).slice(1), [1, "none", "none"]);
    console.log("passed");
  } finally {
    await browser.close();
  }
})();
