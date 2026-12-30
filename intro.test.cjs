const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const base = process.env.BASE_URL || "http://localhost:3000";

async function run(browser, mobile, errors) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.setDefaultTimeout(28000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 180));
  });
  const video = page.locator('video[src="/Landing-typed.mp4"]');
  const home = page.locator('main[data-intro="false"]');
  await page.goto(base);
  await video.waitFor();
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0,
  );
  assert.ok(await video.evaluate((v) => v.playsInline && !v.loop));
  if (await video.evaluate((v) => v.muted)) {
    await page.getByRole("button", { name: "Play with sound" }).click();
  }
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  assert.ok(await video.evaluate((v) => v.muted));
  await page.getByRole("button", { name: "Play with sound" }).click();
  assert.ok(await video.evaluate((v) => !v.muted));
  await home.waitFor();
  assert.equal(await video.count(), 0);
  assert.equal(await page.locator("[data-handle]").count(), 0);
  await page.reload();
  await page.getByRole("button", { name: "Skip intro" }).click();
  await home.waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator("main[data-ready=true]").waitFor();
  assert.equal(await video.count(), 0);
  console.log(
    mobile ? "Mobile" : "Desktop",
    "playback, skip and reduced motion OK",
  );
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    await run(browser, false, errors);
    await run(browser, true, errors);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
