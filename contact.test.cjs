const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");

test("contact endpoint restricts delivery and handles Resend responses", async () => {
  const { outputText } = ts.transpileModule(
    readFileSync("src/app/api/contact/route.ts", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  );
  const calls = [];
  let response = () => Response.json({ id: "test-receipt" });
  const mock = async (url, options) => {
    calls.push({ url, ...options });
    return response();
  };
  const env = {};
  const api = {};
  new Function("exports", "require", "fetch", "process", outputText)(
    api,
    require,
    mock,
    { env },
  );
  const origin = "http://localhost:3000";
  const fields = {
    name: "Alex Doe",
    email: "alex@example.com",
    message: "Test message\nSecond line",
    requestId: "cd".repeat(16),
  };
  const send = (changes = {}, headers = {}) => {
    const body = JSON.stringify({ ...fields, ...changes });
    return api.POST(
      new Request(origin + "/api/contact", {
        method: "POST",
        body,
        headers: {
          origin,
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body)),
          ...headers,
        },
      }),
    );
  };
  assert.equal((await send()).status, 503);
  env.RESEND_API_KEY = "fake-key";
  assert.equal((await send({ email: "invalid" })).status, 400);
  assert.equal((await send({ message: "  " })).status, 400);
  assert.equal((await send({ message: "a".repeat(1401) })).status, 400);
  assert.equal((await send({ name: "Name\nMore" })).status, 400);
  assert.equal((await send({ to: "other@example.com" })).status, 400);
  assert.equal((await send({}, { origin: "https://example.org" })).status, 403);
  assert.equal(calls.length, 0);
  assert.deepEqual(await (await send()).json(), { sent: true });
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].headers.Authorization, "Bearer fake-key");
  assert.equal(
    calls[0].headers["Idempotency-Key"],
    "portfolio/" + fields.requestId,
  );
  const data = JSON.parse(calls[0].body);
  assert.deepEqual(data.to, ["aniketsinganjude1@gmail.com"]);
  assert.equal(data.reply_to, fields.email);
  assert.ok(data.text.includes(fields.message));
  assert.ok(data.subject.includes(fields.name));
  response = () =>
    Response.json({ message: "internal error" }, { status: 403 });
  const rejected = await send();
  assert.equal(rejected.status, 502);
  assert.doesNotMatch(await rejected.text(), /internal error/);
  response = () => {
    throw new Error("network failure");
  };
  assert.equal((await send()).status, 504);
  assert.equal((await send()).status, 429);
  assert.equal(calls.length, 3);
});
