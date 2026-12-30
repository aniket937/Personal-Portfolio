const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await p.emulateMedia({ colorScheme: "light" });
    await p.addInitScript(() => (localStorage.mode = "light"));
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p.goto(
      (process.env.BASE_URL || "http://localhost:3000") + "/?intro=0",
      { timeout: 90000 },
    );
    await p.waitForSelector("main[data-ready=true]");
    const shot = async (name) => {
      await p.waitForTimeout(1600);
      await p.screenshot({ path: "qa/sc-" + name + ".jpg", quality: 90 });
      console.log(name);
    };
    await p.waitForTimeout(950);
    const title = p.locator("h1[aria-label='ANIKET SINGANJUDE']");
    const timing = await title.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .map((a) => a.effect.getComputedTiming().endTime)
        .sort((a, b) => a - b),
    );
    assert.deepEqual(
      timing.map(Math.round),
      [1100, 1300, 3300, 3300, 3300, 3300],
    );
    for (const time of [420, 1760, 3350]) {
      await title.evaluate(
        (el, t) =>
          el.getAnimations({ subtree: true }).forEach((a) => {
            a.pause();
            a.currentTime = t;
          }),
        time,
      );
      await p.screenshot({
        path: "qa/sc-title" + time + ".jpg",
        quality: 96,
        clip: { x: 155, y: 180, width: 660, height: 400 },
      });
    }
    await shot("hero");
    assert(await p.locator("main img").evaluate((e) => e.naturalWidth > 0));
    assert.equal(await p.locator("main ul li").count(), 6);
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("phone");
    await p.setViewportSize({ width: 1024, height: 768 });
    await shot("tablet");
    assert.equal(await p.getByRole("switch").count(), 0);
    assert.equal(
      await p
        .locator("main")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(0, 0, 0)",
    );
    await p.mouse.wheel(0, 630);
    await p.waitForURL("**/work");
    await shot("after");
    await p.getByText("Home", { exact: true }).click();
    await shot("back");
    await p.getByText("Research", { exact: true }).first().click();
    await title.waitFor({ state: "hidden" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.getByText("Home", { exact: true }).click();
    await title.waitFor();
    assert.equal(
      await title.evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
