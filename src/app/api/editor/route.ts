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
  mediaRoot,
} from "../../../server/store";
import { schema } from "../../../data/content";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const ok = (obj: unknown) =>
  NextResponse.json(obj, { headers: { "Cache-Control": "no-store" } });
const cookie = "portfolio_owner";
export function GET(req: NextRequest) {
  return authorised(req.cookies.get(cookie)?.value)
    ? ok(readStore())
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
    action === "upload"
      ? 12 * 1024 * 1024
      : action === "login"
        ? 512
        : 1024 * 1024;
  if (!length || length > max)
    return fail("File or draft exceeds the size limit", 413);
  if (action === "login") {
    const key = (await req.text()).trim();
    if (!matches(key, adminKey())) return fail("Incorrect access key", 403);
    const response = ok(readStore());
    response.cookies.set(cookie, login(), {
      httpOnly: true,
      sameSite: "strict",
      secure: origin.startsWith("https:"),
      maxAge: 28800,
      path: "/api/editor",
    });
    return response;
  }
  if (!authorised(req.cookies.get(cookie)?.value))
    return fail("Session expired. Sign in again.", 401);
  if (action === "previous") {
    const data = previous();
    return data ? ok({ data }) : fail("No previous save available.");
  }
  if (action === "logout") {
    logout();
    const r = ok({});
    r.cookies.set(cookie, "", { maxAge: 0, path: "/api/editor" });
    return r;
  }
  if (action === "upload") {
    const buf = Buffer.from(await req.arrayBuffer());
    const pdf = req.headers.get("content-type") === "application/pdf";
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
    await fs.mkdir(mediaRoot, { recursive: true });
    await fs.writeFile(path.join(mediaRoot, name), output, { flag: "wx" });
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
  if (!save(checked.data, payload.revision))
    return fail(
      "Another tab saved changes. Export this draft before reloading.",
      409,
    );
  return ok(readStore());
}
