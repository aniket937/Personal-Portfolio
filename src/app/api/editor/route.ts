import { NextRequest, NextResponse } from "next/server";
import {
  previous,
  adminKey,
  matches,
  authorised,
  login,
  logout,
  readStore,
  save,
  writeMedia,
  stagePart,
  assembleParts,
} from "../../../server/store";
import { schema } from "../../../data/content";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const ok = (obj: unknown) =>
  NextResponse.json(obj, { headers: { "Cache-Control": "no-store" } });
const cookie = "portfolio_owner";
export async function GET(req: NextRequest) {
  return (await authorised(req.cookies.get(cookie)?.value))
    ? ok(await readStore())
    : ok(null);
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    !/^https?:\/\/[^/]+$/.test(origin) ||
    new URL(origin).host !== req.headers.get("host") ||
    req.headers.get("x-portfolio") !== "editor"
  )
    return fail("Invalid origin", 403);
  const action = req.nextUrl.searchParams.get("action");
  const length = Number(req.headers.get("content-length"));
  const max =
    action === "part"
      ? 4 * 1024 * 1024
      : action === "upload"
        ? 12 * 1024 * 1024
        : action === "login"
          ? 512
          : 1024 * 1024;
  if (!length || length > max)
    return fail("File or draft exceeds the size limit", 413);
  if (action === "login") {
    const key = (await req.text()).trim();
    if (!matches(key, adminKey())) return fail("Incorrect access key", 403);
    const response = ok(await readStore());
    response.cookies.set(cookie, await login(), {
      httpOnly: true,
      sameSite: "strict",
      secure: origin.startsWith("https:"),
      maxAge: 28800,
      path: "/api/editor",
    });
    return response;
  }
  const token = req.cookies.get(cookie)?.value;
  if (!token || !(await authorised(token)))
    return fail("Session expired. Sign in again.", 401);
  if (action === "previous") {
    const data = await previous();
    return data ? ok({ data }) : fail("No previous save available.");
  }
  if (action === "logout") {
    await logout(token);
    const r = ok({});
    r.cookies.set(cookie, "", { maxAge: 0, path: "/api/editor" });
    return r;
  }
  if (action === "part" && process.env.BLOB_READ_WRITE_TOKEN)
    return ok({ id: await stagePart(await req.arrayBuffer()) });
  if (action === "upload" || action === "assemble") {
    let buf: Buffer;
    let pdf = req.headers.get("content-type") === "application/pdf";
    if (action === "assemble") {
      const payload = await req.json().catch(() => null);
      const ids = payload?.parts;
      if (
        !process.env.BLOB_READ_WRITE_TOKEN ||
        !Array.isArray(ids) ||
        ids.length < 2 ||
        ids.length > 3 ||
        !ids.every((id) => typeof id === "string" && /^[a-f0-9-]{36}$/.test(id))
      )
        return fail("Invalid upload parts");
      pdf = payload.type === "application/pdf";
      buf = await assembleParts(ids);
    } else {
      buf = Buffer.from(await req.arrayBuffer());
    }
    let output: Buffer;
    if (pdf) {
      if (!buf.subarray(0, 5).equals(Buffer.from("%PDF-")))
        return fail("Choose a valid PDF");
      output = buf;
    } else {
      try {
        const image = sharp(buf, { limitInputPixels: 50000000 });
        const meta = await image.metadata();
        if (!["jpeg", "webp", "png"].includes(meta.format))
          return fail("Choose a JPEG, PNG or WebP");
        output = await image.rotate().webp({ quality: 94 }).toBuffer();
      } catch {
        return fail("Invalid photo or image too large");
      }
    }
    const name = randomUUID() + (pdf ? ".pdf" : ".webp");
    await writeMedia(name, output);
    return ok({ path: "/media/" + name });
  }
  if (action !== "save" && action !== "validate")
    return fail("Unknown command");
  const payload = await req.json().catch(() => null);
  const checked = schema.safeParse(payload?.data);
  if (!checked.success) {
    const issue = checked.error.issues[0];
    return fail(issue.path.join(" / ") + " · " + issue.message);
  }
  if (action === "validate") return ok({ data: checked.data });
  const saved = await save(checked.data, payload.revision);
  if (!saved)
    return fail(
      "Another tab saved changes. Export this draft before reloading.",
      409,
    );
  return ok(saved);
}
