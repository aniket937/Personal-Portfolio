const { chromium } = require("@playwright/test");
const { parseCalendar } = require("./src/data/calendar.ts");
const assert = require("node:assert/strict");
(async () => {
  const source = parseCalendar(
    await (
      await fetch("https://github.com/users/aniket937/contributions", {
        headers: { "Accept-Language": "en-US" },
      })
    ).text(),
  );
  const total = source.reduce((a, d) => a + d.count, 0);
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const urls = process.argv.slice(2);
    for (const url of urls.length
      ? urls
      : [process.env.BASE_URL || "http://localhost:3000"]) {
      const page = await browser.newPage({
        viewport: { width: 1366, height: 800 },
        reducedMotion: "reduce",
      });
      page.on("pageerror", (e) => console.log(e.message.slice(0, 150)));
      await page.goto(url + "/github", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      const chart = page.locator("[data-calendar]");
      await chart.locator("i[data-date]").first().waitFor({ timeout: 30000 });
      const cells = await chart
        .locator("i[data-date]")
        .evaluateAll((nodes) =>
          nodes
            .map((el) => ({
              date: el.dataset.date,
              count: parseInt(el.title) || 0,
              level: +el.dataset.level,
            }))
            .sort((a, b) => a.date.localeCompare(b.date)),
        );
      assert.deepEqual(cells, source);
      assert.equal(
        await chart.locator("h2").innerText(),
        total + " contributions in the last year",
      );
      console.log(
        url,
        cells.length,
        "matched",
        await chart.locator("dd").allTextContents(),
      );
      for (const width of [1366, 390]) {
        await page.setViewportSize({ width, height: 820 });
        assert(
          await chart.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
      }
      if (url.includes("localhost")) {
        await page.route("**/api/contributions", (r) => r.abort());
        await page.reload({ waitUntil: "domcontentloaded" });
        await chart
          .getByText("Saved snapshot", { exact: false })
          .first()
          .waitFor({ timeout: 10000 });
        console.log("offline fallback OK");
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.log(e.message.slice(0, 300));
  process.exitCode = 1;
});
