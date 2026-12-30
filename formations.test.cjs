const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  require("node:fs").mkdirSync("qa", { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      colorScheme: "dark",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text().slice(0, 650));
        errors.push(m.text());
      }
    });
    const page = p;
    await page.addInitScript(() => {
      // Sample a few simulation frames in the test browser only.
      const proto = WebGL2RenderingContext.prototype;
      const original = proto.drawElements;
      proto.drawElements = function (...args) {
        const result = original.apply(this, args);
        if (
          args[1] === 6 &&
          window.sampleDust &&
          this.getParameter(this.VIEWPORT)[2] === 192
        ) {
          window.sampleDust = false;
          const data = new Float32Array(192 * 192 * 4);
          this.readPixels(0, 0, 192, 192, this.RGBA, this.FLOAT, data);
          const lengths = [];
          for (let i = 0; i < 28000; i++) {
            const j = i * 4;
            lengths.push(Math.hypot(data[j], data[j + 1], data[j + 2]));
          }
          lengths.sort((a, b) => a - b);
          window.dustStats = {
            median: lengths[14000],
            p95: lengths[26600],
            max: lengths.at(-1),
            scattered: lengths.filter((n) => n > 0.055).length,
          };
        }
        return result;
      };
    });
    const measure = async (name) => {
      const r = await page.evaluate(async () => {
        window.sampleDust = true;
        window.dustStats = null;
        for (let i = 0; i < 15 && !window.dustStats; i++)
          await new Promise(requestAnimationFrame);
        return window.dustStats;
      });
      console.log(name, r);
      return r;
    };
    async function sweep(label, center = 710) {
      const original = await measure(label + " idle");
      await p.mouse.move(center - 176, 375);
      await p.mouse.move(center + 176, 375, { steps: 4 });
      await wait(100);
      const scatter = await measure(label + " scattered");
      assert(
        scatter.scattered > original.scattered + 20,
        label + " failed to scatter",
      );
      await snap(label + "-dust", 0);
      await p.mouse.move(1180, 100);
      await wait(2400);
      const restored = await measure(label + " restored");
      assert(
        restored.scattered < scatter.scattered * 0.2,
        label + " failed to recover",
      );
    }
    const url = process.env.BASE_URL || "http://localhost:3000";
    const wait = (ms) => p.waitForTimeout(ms);
    const snap = async (name, ms = 1900) => {
      await wait(ms);
      await p.screenshot({ path: "qa/sc-" + name + ".jpg", quality: 86 });
      console.log(name);
    };
    const click = (name) => p.getByText(name, { exact: true }).first().click();
    await p.goto(url + "/research", { timeout: 120000 });
    await p.waitForSelector("main[data-ready=true]", { timeout: 60000 });
    await snap("brain");
    await sweep("brain", 610);
    for (const term of [
      "Machine Learning",
      "Deep Learning",
      "Computer Vision",
      "Multimodal AI",
      "Natural Language Processing",
      "Large Language Models",
      "Geospatial AI",
      "Digital Twins",
    ]) {
      const button = p.getByText(term, { exact: true }).first();
      await button.hover();
      await p.waitForFunction(
        (name) =>
          Array.from(
            document.querySelectorAll("button[aria-pressed=true]"),
          ).some((el) => el.textContent === name),
        term,
        { timeout: 4500 },
      );
      if (term === "Computer Vision" || term === "Digital Twins")
        await snap(term.split(" ")[0], 400);
    }
    await p.mouse.move(580, 370);
    await p.mouse.down();
    await p.mouse.move(720, 387, { steps: 10 });
    await p.mouse.up();
    await snap("rotated", 800);
    await click("Front view");
    await click("Work");
    await snap("work");
    await sweep("work");
    for (const name of ["Nivaranam", "CropIQ", "GetMe.ai", "griD.dev"]) {
      await click(name);
      await snap(name);
      await sweep(name);
    }
    await click("Journey");
    await snap("journey");
    await sweep("journey", 610);
    await click("Skills");
    await snap("skills");
    await sweep("skills", 610);
    await click("PostgreSQL");
    await snap("postgres");
    await click("Contact");
    await snap("contact");
    await sweep("contact", 610);
    await p.getByLabel("Name", { exact: true }).fill("Visitor");
    await p.getByLabel("Email", { exact: true }).fill("invalid");
    await p.getByLabel("Message", { exact: true }).fill("Hi & welcome");
    assert.equal(
      await p.locator("form").evaluate((f) => f.checkValidity()),
      false,
    );
    await p.getByLabel("Email", { exact: true }).fill("visitor@example.org");
    assert(await p.locator("form").evaluate((f) => f.checkValidity()));
    await p.keyboard.press("ArrowLeft");
    assert(p.url().endsWith("/contact"));
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("mobile");
    await p.goto(url + "/research");
    await p.waitForSelector("main[data-ready=true]");
    await snap("mobilebrain");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
