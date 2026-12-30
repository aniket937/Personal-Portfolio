const { chromium } = require("@playwright/test"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const url = process.env.BASE_URL || "http://localhost:3000";
    const p = await b.newPage({
      viewport: { width: 1366, height: 768 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const wait = (ms) => p.waitForTimeout(ms);
    const ready = () =>
      p.waitForSelector("main[data-ready=true]", { timeout: 60000 });
    const read = () =>
      p.evaluate(() => [
        location.pathname,
        scrollY,
        document.querySelector("main").style.getPropertyValue("--scroll-shift"),
      ]);
    const shot = async (name) => {
      await wait(1350);
      console.log(name, await read());
      await p.screenshot({ path: "qa/" + name + ".jpg", quality: 77 });
    };
    await p.goto(url + "/?intro=0", { timeout: 120000 });
    await ready();
    await wait(1200);
    await p.mouse.wheel(0, 120);
    await shot("partial");
    assert.equal((await read())[0], "/");
    assert.equal((await read())[1], 120);
    await p.mouse.wheel(0, 170);
    await shot("mid");
    const paused = await read();
    await wait(600);
    assert.deepEqual(await read(), paused);
    await p.mouse.wheel(0, 205);
    await shot("almost");
    assert.equal((await read())[0], "/about-me");
    await p.mouse.wheel(0, -280);
    await shot("reverse");
    assert.equal((await read())[0], "/");
    await p.locator("nav").hover();
    await wait(450);
    await p.getByRole("button", { name: "Projects", exact: true }).click();
    await wait(1800);
    assert.equal((await read())[1], 3 * 630);
    await p.mouse.wheel(0, 630);
    await shot("firstproject");
    assert.equal((await read())[0], "/work/show/nivaranam");
    await p.keyboard.press("ArrowDown");
    await wait(1700);
    assert.equal((await read())[0], "/work/show/cropiq");
    await p.goBack();
    await wait(700);
    assert.equal((await read())[1], 4 * 630);
    await p.locator("nav").hover();
    await wait(450);
    await p.getByRole("button", { name: "Journey", exact: true }).click();
    await wait(1800);
    await p.mouse.wheel(0, 700);
    await p.waitForURL("**/journey/1");
    console.log("journey", await read());
    assert.equal((await read())[0], "/journey/1");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(url + "/?intro=0");
    await ready();
    await wait(1000);
    const c = await p.context().newCDPSession(p);
    for (const y of [560, 525, 485, 445, 410, 410, 410, 0]) {
      await c.send("Input.dispatchTouchEvent", {
        type: y === 560 ? "touchStart" : y ? "touchMove" : "touchEnd",
        touchPoints: y ? [{ x: 22, y }] : [],
      });
      await wait(80);
    }
    await shot("mobilescroll");
    const [, y] = await read();
    assert(y > 40 && y < 320);
    assert.deepEqual(errors, []);
    console.log("passed");
  } finally {
    await b.close();
  }
})();
