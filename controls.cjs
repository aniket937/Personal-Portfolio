const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await b.newPage({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    page.setDefaultTimeout(13000);
    const click = (name) =>
      page.getByText(name, { exact: true }).first().click();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.BASE_URL || "http://127.0.0.1:3177");
    await click("Skip intro");
    await page.locator("main[data-ready=true]").waitFor();
    await page.locator("header button").click();
    await page.getByText("About me", { exact: true }).waitFor();
    await click("Follow my journey →");
    for (let i = 1; i <= 9; i++) {
      await page.keyboard.press("ArrowRight");
      await page.waitForURL("**/journey/" + i);
    }
    console.log("skip, about and all milestones passed");
    await click("Skills");
    await click("FastAPI");
    assert.equal(
      await page
        .getByText("FastAPI", { exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await click("Contact");
    await click("Copy email address");
    await page.getByText("Email copied", { exact: true }).waitFor();
    await click("Return home →");
    await page.waitForTimeout(2100);
    console.log("skills, copy and return passed");
    const loss = await page
      .locator("canvas")
      .first()
      .evaluate((el) => {
        const ext = el.getContext("webgl2").getExtension("WEBGL_lose_context");
        if (!ext) return false;
        ext.loseContext();
        setTimeout(() => ext.restoreContext(), 1000);
        return true;
      });
    if (loss) {
      await page.waitForSelector("main[data-context-lost=true]");
      await page.waitForSelector("main[data-context-lost=false]");
      console.log("context restored");
    }
    assert(!errors.length, errors.join("; "));
  } finally {
    await b.close();
  }
})();
