const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  require("node:fs").mkdirSync("qa", { recursive: true });
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await b.newPage({
    viewport: { width: 1366, height: 768 },
    hasTouch: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 650));
  });
  const url = process.env.BASE_URL || "http://127.0.0.1:3177";
  const wait = (ms) => p.waitForTimeout(ms),
    snap = async (n, ms = 1800) => {
      await wait(ms);
      await p.screenshot({ path: "qa/" + n + ".jpg", quality: 82 });
      console.log(
        n,
        p.url(),
        await p.locator("main").getAttribute("data-ready"),
      );
    };
  const click = async (name) =>
    p.getByText(name, { exact: true }).first().click({ timeout: 5000 });
  try {
    await p.goto(url, { timeout: 150000 });
    await p.waitForSelector("main[data-ready=true]");
    console.log("canvases", await p.locator("canvas").count());
    await snap("type", 3500);
    await p.waitForSelector("main[data-intro=false]");
    await snap("home", 150);
    await p.mouse.move(652, 377);
    await p.mouse.wheel(0, 580);
    await snap("morph", 560);
    await snap("work", 1500);
    await click("Nivaranam");
    await snap("city");
    await p.locator("h1 button").click({ timeout: 4000 });
    await snap("project");
    await p.goBack();
    await wait(400);
    assert(p.url().endsWith("/show/nivaranam"));
    await p.goForward();
    await wait(400);
    await click("← Back to work");
    for (const [i, n] of ["CropIQ", "GetMe.ai", "griD.dev"].entries()) {
      await click(n);
      await snap("gallery" + i);
      if (i !== 1) {
        await click(i ? "Separate repositories" : "Show verification");
        await snap("variant" + i);
      }
    }
    await click("Research");
    await snap("research");
    await click("Computer Vision");
    await click("Journey");
    await snap("journey");
    await p.keyboard.press("ArrowDown");
    await snap("milestone");
    await click("Achievements →");
    await snap("trophy");
    await click("Skills");
    await click("Git");
    await snap("skills");
    await click("Contact");
    await click("Copy email address");
    await snap("contact", 950);
    await click("Home");
    await snap("returned-home");
    await p.reload();
    await p.waitForSelector("main[data-ready=true]");
    assert.equal(await p.locator("main").getAttribute("data-intro"), "true");
    await click("Skip intro");
    await p.waitForSelector("main[data-intro=false]");
    assert.equal(await p.getByRole("switch").count(),0);
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1024, 768],
      [390, 844],
      [360, 800],
    ]) {
      await p.setViewportSize({ width, height });
      await snap("home" + width, 850);
    }
    await click("Menu");
    await click("Work");
    await p.keyboard.press("ArrowDown");
    await snap("smallcity");
    await click("Menu");
    await click("Research");
    await snap("smallresearch");
    assert(!errors.length);
  } finally {
    await b.close();
  }
})();
