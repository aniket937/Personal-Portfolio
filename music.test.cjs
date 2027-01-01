// Run against a production server with node music.test.cjs
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { books } = require("./src/app/music/scene.json");
const { tracks } = require("./src/app/music/tracks.json");
const url = (process.env.BASE_URL || "http://localhost:3177") + "/music";
const fs = require("node:fs");
const output = "qa/room";
fs.mkdirSync(output, { recursive: true });
async function setup(browser, options = {}) {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    ...options,
  });
  const errors = [];
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404"))
      errors.push(m.text().slice(0, 220));
  });
  p.on("response", (r) => {
    if (r.status() >= 400 && !r.url().endsWith("music/10.audio"))
      errors.push(r.status() + " " + r.url());
  });
  await p.addInitScript(() => {
    window.sources = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, ...rest) {
      if (!this.loop && this.buffer?.duration > 8) {
        const analyser = this.context.createAnalyser();
        this.connect(analyser);
        const entry = { node: this, when, offset, analyser, ended: false };
        window.sources.push(entry);
        this.addEventListener("ended", () => (entry.ended = true));
      }
      return start.call(this, when, offset, ...rest);
    };
    window.readAudio = () => {
      const sample = window.sources.at(-1);
      if (!sample) return null;
      const { node, when, offset, analyser } = sample,
        data = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      return {
        offset,
        time: node.context.currentTime - when,
        peak: Math.max(...data.map(Math.abs)),
        active: window.sources.filter((v) => !v.ended).length,
        duration: node.buffer.duration,
        state: node.context.state,
      };
    };
  });
  await p.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const wait = (ms) => p.waitForTimeout(ms);
  const attr = (key, value) =>
    p.locator("main[data-" + key + "='" + value + "']").waitFor();
  const state = (value) => attr("state", value);
  const opened = async (page) => {
    await p
      .locator(
        '[data-book][data-ready=true][data-page="' +
          page +
          '"]:not([data-curl])',
      )
      .waitFor();
  };
  const close = async () => {
    await p.keyboard.press("Escape");
    await p.locator("[data-book]").waitFor({ state: "detached" });
  };
  const snap = async (name) =>
    p.screenshot({ path: output + "/" + name + ".jpg", quality: 94 });
  const done = async () => {
    assert.deepEqual(errors, []);
    await p.close();
  };
  return { p, button, click, wait, state, attr, opened, close, snap, done };
}
async function journey(browser) {
  const { p, button, click, wait, state, attr, opened, close, snap, done } =
    await setup(browser, { viewport: { width: 1920, height: 1080 } });
  await attr("lit", "false");
  await state("idle");
  await snap("01-cool");
  await click("Pull lamp chain");
  await wait(660);
  await snap("02-warm");
  await click("After Hours");
  await wait(1000);
  await snap("03-cover");
  await opened(0);
  await snap("04-first");
  const drag = async (amount, cancel = false, mid = false) => {
    const e = button("Next page"),
      r = await e.boundingBox();
    const x = r.x + r.width * 0.6,
      y = r.y + r.height * 0.68;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x - amount, y - 20, { steps: 5 });
    await p.locator("[data-curl=true]").waitFor();
    await wait(160);
    if (mid) await snap("05-curl");
    if (cancel) await e.dispatchEvent("pointercancel", { pointerId: 1 });
    await p.mouse.up();
  };
  await drag(40);
  await opened(0);
  await wait(350);
  await drag(445, true);
  await opened(0);
  await wait(350);
  await drag(411, false, true);
  await opened(2);
  await snap("06-second");
  await p.keyboard.press("ArrowLeft");
  await opened(0);
  await button("Next page").dblclick({ delay: 35 });
  await opened(2);
  await p.locator('[data-song="10"]').click();
  await state("playing");
  await wait(840);
  await snap("07-selected");
  const sound = await p.evaluate(() => window.readAudio());
  console.log("Window Seat", sound);
  assert(sound.time > 0 && sound.active === 1 && sound.state === "running");
  assert(sound.peak > 0.0001);
  const knob = p.getByRole("button", { name: /^Volume/ }),
    k = await knob.boundingBox();
  await p.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await p.mouse.down();
  await p.mouse.move(k.x + k.width / 2, k.y + 5, { steps: 6 });
  await p.mouse.up();
  assert((await knob.getAttribute("aria-label")).includes("%"));
  assert.notEqual(
    await p.evaluate(() => localStorage.getItem("tanu:volume")),
    null,
  );
  await knob.click();
  assert.equal(await knob.getAttribute("aria-pressed"), "true");
  await knob.click();
  await click("Pause Window Seat");
  await state("paused");
  await wait(300);
  await click("Play Window Seat");
  await state("playing");
  await wait(240);
  assert((await p.evaluate(() => window.readAudio())).offset > 0);
  await click("Close book");
  await p.locator("[data-book]").waitFor({ state: "detached" });
  await state("playing");
  await snap("08-closed");
  await click("Monsoon");
  await opened(0);
  await click("Next page");
  await opened(2);
  await p.locator('[data-song="5"]').click();
  await state("playing");
  await click("Lamp base");
  await attr("lit", "false");
  await wait(610);
  await snap("09-blue");
  assert.equal((await p.evaluate(() => window.readAudio())).active, 1);
  await p.setViewportSize({ width: 390, height: 844 });
  await attr("small", "true");
  await state("playing");
  await snap("10-phone-open");
  await close();
  await snap("11-phone");
  await p.setViewportSize({ width: 1440, height: 900 });
  await attr("small", "false");
  await wait(350);
  await click("Road Trips");
  await wait(230);
  await close();
  await state("playing");
  await p.getByRole("link", { name: "Back to portfolio" }).click();
  await p.waitForURL("**/");
  await wait(450);
  assert.equal(await p.evaluate(() => window.readAudio()?.state), "closed");
  await done();
  console.log("Journey, drag cancellation, reversal, re-cue, cleanup OK");
}
async function catalogue(browser) {
  const { p, button, click, wait, state, opened, close, done, attr, snap } =
    await setup(browser, { reducedMotion: "reduce", hasTouch: true });
  for (const [width, height] of [
    [1366, 768],
    [1440, 900],
    [2560, 1080],
    [820, 1180],
    [390, 844],
    [960, 540],
  ]) {
    await p.setViewportSize({ width, height });
    await wait(250);
    const record = await button("Play Window Seat").boundingBox();
    assert(Math.abs(record.width - record.height) < 0.4);
    for (const name of ["Monsoon", "Favourites", "Pull lamp chain"]) {
      const box = await button(name).boundingBox();
      assert(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1);
    }
    await snap(width + "x" + height);
  }
  await p.setViewportSize({ width: 1366, height: 768 });
  await wait(200);
  for (const book of books) {
    await button(book.title).focus();
    await p.waitForFunction(
      (id) => document.activeElement.dataset.cover === id,
      book.id,
    );
    await p.keyboard.press("Enter");
    await opened(0);
    assert.equal(
      await p.locator("[data-book]").getAttribute("data-book"),
      book.id,
    );
    const visible = () =>
      p
        .locator("[data-book] [data-song]:visible")
        .evaluateAll((nodes) =>
          nodes.map((n) => Number(n.dataset.song)).sort((a, b) => a - b),
        );
    assert.deepEqual(
      await visible(),
      book.trackIds.slice(0, 4).sort((a, b) => a - b),
    );
    await p.keyboard.press("ArrowRight");
    await opened(2);
    assert.deepEqual(
      await visible(),
      book.trackIds.slice(4).sort((a, b) => a - b),
    );
    if (book.id === "favourites") {
      await click("Artist index");
      await click("Nila Rao");
      assert.deepEqual(await visible(), [10]);
      await click("Back to the book");
      await opened(2);
    }
    await close();
    await wait(100);
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.cover),
      book.id,
    );
  }
  console.log("Nine books, index, keyboard, viewport checks OK");
  await p.setViewportSize({ width: 390, height: 844 });
  await attr("small", "true");
  await button("After Hours").tap();
  await opened(2);
  await button("Next page").tap();
  await opened(3);
  await button("Lamp shade").tap();
  await attr("lit", "true");
  await wait(350);
  await button("Previous page").tap();
  await opened(2);
  await close();
  await p.setViewportSize({ width: 1366, height: 768 });
  await attr("small", "false");
  await click("After Hours");
  await opened(2);
  await p.keyboard.press("ArrowLeft");
  await opened(0);
  for (const track of tracks) {
    if (track.id === 5) {
      await p.keyboard.press("ArrowRight");
      await opened(2);
    }
    await p.locator('[data-song="' + track.id + '"]').click();
    await state("playing");
    await p.waitForFunction(() => window.readAudio()?.peak > 0.0001);
    const data = await p.evaluate(() => window.readAudio());
    assert.equal(data.active, 1);
    assert(Math.abs(data.duration - track.seconds) < 0.2);
  }
  console.log("All 12 local tracks decoded and produced a nonzero signal");
  await done();
}
async function faults(browser) {
  const { p, click, state, wait, attr, done, opened } = await setup(browser, {
    reducedMotion: "reduce",
  });
  await p.route(
    "**/music/10.audio",
    (r) => r.fulfill({ status: 404, body: "missing" }),
    { times: 1 },
  );
  await click("Play Window Seat");
  await state("error");
  await click("Retry Window Seat");
  await state("playing");
  await wait(380);
  await click("After Hours");
  await opened(2);
  await p.route("**/music/09.audio", async (r) => {
    await new Promise((res) => setTimeout(res, 500));
    await r.continue();
  });
  await p.locator('[data-song="9"]').click();
  await p.locator('[data-song="11"]').click();
  await state("playing");
  await attr("track", "11");
  await wait(300);
  assert.equal((await p.evaluate(() => window.readAudio())).active, 1);
  await p.locator('[data-song="10"]').click();
  await state("playing");
  await state("ended");
  await wait(1150);
  assert.equal((await p.evaluate(() => window.readAudio())).active, 0);
  await done();
  const denied = await setup(browser);
  await denied.p.evaluate(() => {
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      get state() {
        return "suspended";
      }
      resume() {
        return Promise.reject(new Error("denied"));
      }
    };
  });
  await denied.click("Play Window Seat");
  await denied.state("error");
  await denied.done();
  console.log("Missing file, retry, competing decode, end, denied audio OK");
}
async function details(browser) {
  const { p, click, button, wait, attr, opened, state, snap, done } =
    await setup(browser, {
      viewport: { width: 960, height: 540 },
      deviceScaleFactor: 2,
    });
  const assets = fs
    .readdirSync("public/room", { recursive: true })
    .filter((f) => fs.statSync("public/room/" + f).isFile())
    .map((f) => f.replaceAll("\\", "/"));
  for (const t of tracks) assert(assets.includes(t.src));
  await p.evaluate(async (paths) => {
    const ctx = new OfflineAudioContext(2, 1, 48000);
    for (const path of paths) {
      const url = "/room/" + path;
      const res = await fetch(url);
      if (!res.ok || res.status === 204) throw Error(path);
      if (path.endsWith(".audio"))
        await ctx.decodeAudioData(await res.arrayBuffer());
      if (path.endsWith(".webp")) {
        const img = new Image();
        img.src = url;
        await img.decode();
      }
      if (path.endsWith(".ttf"))
        await new FontFace("Test", "url(" + url + ")").load();
    }
  }, assets);
  console.log(assets.length, "production files fetched and media decoded");
  const knob = p.getByRole("button", { name: /^Volume/ });
  await knob.click();
  await click("Increase volume");
  await click("Decrease volume");
  await knob.focus();
  await p.keyboard.press("ArrowDown");
  await knob.click();
  await click("Brass switch: Play Window Seat");
  await state("playing");
  await knob.click();
  await click("Rain ambience");
  await p.locator('[aria-label="Rain ambience"][aria-pressed=true]').waitFor();
  await click("Rain ambience");
  await click("Read photograph");
  await p.keyboard.press("Escape");
  await button("Read photograph").waitFor();
  await click("Read After Hours");
  await opened(2);
  await snap("zoom-2x");
  await click("Change reading size");
  await attr("zoom", "true");
  await p.keyboard.press("Escape");
  await attr("zoom", "false");
  await p.locator('[data-song="10"]').click();
  await state("paused");
  await p.locator('[data-song="10"]').click();
  await state("playing");
  await p.reload({ waitUntil: "networkidle" });
  await state("idle");
  await p.goto(new URL("/?intro=0", url).href, {
    waitUntil: "domcontentloaded",
  });
  await p.getByRole("link", { name: "Listening Room" }).click();
  await state("idle");
  await p.goBack();
  await p.waitForURL((u) => u.pathname === "/");
  await wait(200);
  await done();
  console.log(
    "Knob steps, rain, photograph, glasses, song toggles, home entry and browser Back OK",
  );
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--disable-webgl"],
  });
  try {
    for (const f of [journey, catalogue, faults, details])
      if (!process.argv[2] || process.argv[2] === f.name) await f(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
