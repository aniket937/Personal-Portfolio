import fs from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { defaults, schema, type ContentData } from "../data/content";

const dir = path.join(process.cwd(), ".portfolio");
export const mediaRoot = path.join(dir, "media");
const file = path.join(dir, "content.json");
const session = path.join(dir, "session.json");
const keyFile = path.join(dir, "admin-key.txt");
function ensure() {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
}
function replace(dest: string, value: unknown) {
  ensure();
  const tmp = dest + "." + randomUUID();
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, dest);
}
export function readStore(): { revision: number; data: ContentData } {
  if (!fs.existsSync(file)) return { revision: 0, data: defaults };
  const state = JSON.parse(fs.readFileSync(file, "utf8"));
  return { revision: state.revision, data: schema.parse(state.data) };
}
export function previous() {
  const backup = path.join(dir, "previous.json");
  return fs.existsSync(backup)
    ? schema.parse(JSON.parse(fs.readFileSync(backup, "utf8")).data)
    : null;
}
export function save(data: ContentData, revision: number) {
  const current = readStore();
  if (current.revision !== revision) return false;
  replace(path.join(dir, "previous.json"), current);
  replace(file, { revision: revision + 1, data });
  return true;
}
export function adminKey() {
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
export function login() {
  const token = randomBytes(32).toString("hex");
  replace(session, { token, until: Date.now() + 8 * 3600000 });
  return token;
}
export function authorised(token?: string) {
  if (!token || !fs.existsSync(session)) return false;
  const active = JSON.parse(fs.readFileSync(session, "utf8"));
  return active.until > Date.now() && matches(active.token, token);
}
export function logout() {
  replace(session, { until: 0, token: "" });
}
