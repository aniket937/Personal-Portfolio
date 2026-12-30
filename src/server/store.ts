import fs from "node:fs";
import path from "node:path";
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { get, put, del, BlobPreconditionFailedError } from "@vercel/blob";
import { defaults, schema, type ContentData } from "../data/content";

const dir = path.join(process.cwd(), ".portfolio");
const file = path.join(dir, "content.json");
const session = path.join(dir, "session.json");
const keyFile = path.join(dir, "admin-key.txt");
const cloud = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const remote = "editor/content.json";
const options = { access: "private", addRandomSuffix: false } as const;
type Snapshot = { revision: number; data: ContentData };

function ensure() {
  if (process.env.VERCEL) throw Error("Production storage is not configured");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
}
function replace(dest: string, value: unknown) {
  ensure();
  const tmp = dest + "." + randomUUID();
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, dest);
}

async function readPrivate(name: string) {
  const result = await get(name, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return {
    value: await new Response(result.stream).json(),
    // Compressed reads prefix the stored version tag with W/. Blob writes expect the original tag.
    etag: result.blob.etag.replace(/^W\//, ""),
  };
}
async function snapshot() {
  const blob = cloud ? await readPrivate(remote) : null;
  const state = cloud
    ? blob?.value
    : fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : null;
  const current: Snapshot = state
    ? { revision: state.revision, data: schema.parse(state.data) }
    : { revision: 0, data: defaults };
  return { current, etag: blob?.etag, backup: state?.previous };
}
export async function readStore() {
  return (await snapshot()).current;
}
export async function previous() {
  if (cloud) {
    const data = (await snapshot()).backup;
    return data ? schema.parse(data) : null;
  }
  const backup = path.join(dir, "previous.json");
  return fs.existsSync(backup)
    ? schema.parse(JSON.parse(fs.readFileSync(backup, "utf8")).data)
    : null;
}
export async function save(data: ContentData, revision: number) {
  const { current, etag } = await snapshot();
  if (current.revision !== revision) return false;
  const next = { revision: revision + 1, data };
  if (cloud) {
    // Commit both versions together. Conditional writes protect concurrent edits.
    try {
      await put(remote, JSON.stringify({ ...next, previous: current.data }), {
        ...options,
        contentType: "application/json",
        ifMatch: etag,
      });
    } catch (error) {
      if (
        error instanceof BlobPreconditionFailedError ||
        (!etag && (await readStore()).revision !== revision)
      )
        return false;
      throw error;
    }
  } else {
    replace(path.join(dir, "previous.json"), current);
    replace(file, next);
  }
  return next;
}
export function adminKey() {
  if (cloud || process.env.VERCEL)
    return process.env.PORTFOLIO_ADMIN_KEY?.trim() ?? "";
  ensure();
  if (!fs.existsSync(keyFile))
    fs.writeFileSync(keyFile, randomBytes(24).toString("base64url") + "\n", {
      mode: 0o600,
      flag: "wx",
    });
  return fs.readFileSync(keyFile, "utf8").trim();
}
export function matches(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return (
    left.length > 0 &&
    left.length === right.length &&
    timingSafeEqual(left, right)
  );
}
function sessionPath(token: string) {
  return (
    "sessions/" + createHash("sha256").update(token).digest("hex") + ".json"
  );
}
export async function login() {
  const token = randomBytes(32).toString("hex");
  const until = Date.now() + 8 * 3600000;
  if (cloud)
    await put(sessionPath(token), JSON.stringify({ until }), {
      ...options,
      ttlDays: 1,
    });
  else replace(session, { token, until });
  return token;
}
export async function authorised(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  if (cloud)
    return (await readPrivate(sessionPath(token)))?.value.until > Date.now();
  if (!fs.existsSync(session)) return false;
  const active = JSON.parse(fs.readFileSync(session, "utf8"));
  return active.until > Date.now() && matches(active.token, token);
}
export async function logout(token: string) {
  if (cloud) await del(sessionPath(token));
  else replace(session, { until: 0, token: "" });
}

export async function writeMedia(name: string, bytes: Buffer) {
  if (cloud) {
    await put("media/" + name, bytes, options);
    return;
  }
  ensure();
  const root = path.join(dir, "media");
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(path.join(root, name), bytes, { flag: "wx" });
}
export async function readMedia(name: string) {
  if (cloud) {
    const result = await get("media/" + name, { access: "private" });
    return result?.stream ?? null;
  }
  return new Uint8Array(
    await fs.promises.readFile(path.join(dir, "media", name)),
  );
}

// Stage large files privately. Incomplete uploads expire automatically.
export async function stagePart(bytes: ArrayBuffer) {
  const id = randomUUID();
  await put("staging/" + id, bytes, { ...options, ttlDays: 1 });
  return id;
}
export async function assembleParts(ids: string[]) {
  const names = ids.map((id) => "staging/" + id);
  const parts = await Promise.all(
    names.map(async (name) => {
      const part = await get(name, { access: "private", useCache: false });
      if (!part?.stream) throw Error("Missing upload part");
      return Buffer.from(await new Response(part.stream).arrayBuffer());
    }),
  );
  await del(names);
  return Buffer.concat(parts);
}
