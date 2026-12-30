const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  fs.mkdirSync("qa", { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const url = process.env.BASE_URL || "http://127.0.0.1:3180";
  try {
    const errors = [];
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
      colorScheme: "dark",
      hasTouch: true,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text().slice(0, 800));
        errors.push(m.text());
      }
    });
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
    await page.goto(new URL("/about-me", url).href, { timeout: 120000 });
    await page.waitForSelector("main[data-ready=true]");
    const wait = (ms) => page.waitForTimeout(ms);
    const shot = async (n) =>
      page.screenshot({
        path: "qa/dust-" + n + ".png",
        clip: { x: 398, y: 120, width: 570, height: 520 },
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
    await wait(1900);
    const cadence = await page.evaluate(async () => {
      const frames = [];
      const start = performance.now();
      while (performance.now() - start < 2200)
        frames.push(await new Promise(requestAnimationFrame));
      const intervals = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b);
      return {
        frames: frames.length,
        elapsed: frames.at(-1) - frames[0],
        medianMs: intervals[Math.floor(intervals.length * 0.5)],
        p95Ms: intervals[Math.floor(intervals.length * 0.95)],
      };
    });
    console.log("Idle animation frame sample", cadence);
    await shot("idle");
    const idle = await measure("idle");
    await wait(1000);
    await shot("float");
    // Use timed pointer events for comparable slow and fast sweeps.
    const draw = async (shape, duration) =>
      page.evaluate(
        async ({ shape, duration }) => {
          const start = performance.now();
          let t = 0;
          do {
            t = Math.min(1, (performance.now() - start) / duration);
            let x = 478 + 266 * t,
              y = 310;
            if (shape === "forehead") y = 266;
            if (shape === "vertical") {
              x = 611;
              y = 160 + 330 * t;
            }
            if (shape === "circle") {
              x = 611 + 82 * Math.cos(6 * Math.PI * t);
              y = 335 + 79 * Math.sin(6 * Math.PI * t);
            }
            if (shape === "repeat") {
              x = 611 - 130 * Math.cos(7 * Math.PI * t);
              y = 232 + 200 * t;
            }
            window.dispatchEvent(
              new PointerEvent("pointermove", {
                isPrimary: true,
                pointerType: "mouse",
                clientX: x,
                clientY: y,
              }),
            );
            await new Promise(requestAnimationFrame);
          } while (t < 1);
        },
        { shape, duration },
      );
    const leave = () =>
      page.evaluate(() =>
        document.dispatchEvent(new PointerEvent("pointerleave")),
      );
    await draw("forehead", 1500);
    await shot("forehead");
    await leave();
    await wait(2000);
    await draw("eyes", 1500);
    const slow = await measure("slow");
    await leave();
    await wait(2100);
    await draw("eyes", 105);
    const fast = await measure("fast");
    await shot("eyes");
    await leave();
    await wait(1800);
    await draw("vertical", 300);
    await shot("vertical");
    await leave();
    await draw("circle", 740);
    await shot("circle");
    await draw("repeat", 1280);
    await leave();
    await measure("momentum");
    await shot("wake");
    await wait(550);
    await measure("returning");
    await shot("returning");
    await wait(2250);
    const rest = await measure("settled");
    await shot("recovered");
    await page.mouse.move(684, 322);
    await wait(2400);
    await shot("hover");
    await page.mouse.move(1180, 510, { steps: 4 });
    await wait(2700);
    await shot("left");
    await page.setViewportSize({ width: 390, height: 844 });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    await wait(1200);
    await touch("touchStart", 195, 241);
    for (let i = 1; i < 9; i++) await touch("touchMove", 195, 241 + i * 23);
    await touch("touchEnd");
    await page.screenshot({ path: "qa/dust-touch.png" });
    await wait(2600);
    await page.screenshot({ path: "qa/dust-phone.png" });
    assert.equal(new URL(page.url()).pathname, "/about-me");
    assert.equal(errors.length, 0);
    if (idle) {
      assert(fast.scattered > slow.scattered);
      assert(rest.scattered < fast.scattered);
    }
  } finally {
    await browser.close();
  }
})();
