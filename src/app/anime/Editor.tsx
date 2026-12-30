"use client";
import { visuals } from "../../data/projects";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { ContentData } from "../../data/content";
import s from "./studio.module.css";

type Section = keyof ContentData;
type Snapshot = { data: ContentData; revision: number };
const sections = {
  profile: [
    "Profile & links",
    "/",
    "Edit your introduction, availability, contact details and résumé.",
  ],
  about: [
    "About me",
    "/about-me",
    "Edit the portrait, education and text on your About card.",
  ],
  calendar: [
    "GitHub",
    "/github",
    "The chart syncs with GitHub automatically. Edit this backup for times when GitHub is unavailable.",
  ],
  projects: [
    "Projects",
    "/work",
    "Choose a particle scene and edit each case study.",
  ],
  experience: [
    "Work experience",
    "/work-experience",
    "Order your roles and choose the first photo for each one.",
  ],
  memories: [
    "Achievements",
    "/achievements",
    "Manage the floating memories, photos and certificates.",
  ],
  skills: ["Skills", "/skills", "Arrange your tools and areas of expertise."],
  research: [
    "Research",
    "/research",
    "Edit the research topics and the eight interactive brain regions.",
  ],
} as const;
const blanks = {
  projects: {
    name: "",
    slug: "",
    visual: "City",
    brief: "",
    category: "",
    overview: "",
    repo: "",
    problem: "",
    role: "",
    solution: "",
    architecture: "",
    tools: "",
  },
  experience: {
    tab: "",
    title: "",
    organisation: "",
    dates: "",
    description: "",
    url: "",
    photos: [],
  },
  memories: {
    event: "",
    rank: "",
    year: "",
    place: "",
    institution: "",
    description: "",
    certificate: "",
    photos: [],
  },
};
const labels: Record<string, string> = {
  hero: "Home portrait",
  photo: "About portrait",
  name: "Name",
  city: "Location",
  available: "Open to work",
  showIntro: "Play animated intro",
  byline: "Home subtitle",
  contact: "Contact heading",
  position: "Current role",
  current: "Current work",
  lead: "Introduction",
  highlight: "Card back · Highlight",
  school: "Card back · College",
  education: "Card back · Degree",
  repo: "Project URL",
  slug: "URL slug",
  visual: "Particle formation",
  tab: "Tab label",
  url: "Website",
  certificate: "Certificate URL",
  rank: "Result",
  event: "Event name",
  year: "Date",
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
  resume: "Résumé",
  period: "Period label",
  interests: "Research areas",
  topics: "Research topics",
};
const multiline = [
  "current",
  "lead",
  "highlight",
  "description",
  "problem",
  "overview",
  "solution",
  "architecture",
  "focus",
  "intro",
];
const levels = [
  "#202937",
  "#064a25",
  "#17713a",
  "#31a955",
  "#6cdd8c",
  "#090f1a",
];
async function request(action: string, body?: BodyInit) {
  const r = await fetch("/api/editor" + (action ? "?action=" + action : ""), {
    method: action ? "POST" : "GET",
    headers: { "x-portfolio": "editor" },
    body,
    cache: "no-store",
  });
  const result = await r.json().catch(() => {
    throw Error("The server could not process this change. Please retry.");
  });
  if (!r.ok) throw Error(result.error || "Request failed");
  return result;
}
function reorder<T>(values: T[], i: number, j: number) {
  const next = [...values];
  const [item] = next.splice(i, 1);
  if (j >= 0) next.splice(j, 0, item);
  return next;
}
function Controls({
  i,
  count,
  move,
}: {
  i: number;
  count: number;
  move: (j: number) => void;
}) {
  return (
    <div className={s.controls}>
      <button aria-label="Move up" disabled={!i} onClick={() => move(i - 1)}>
        ↑
      </button>
      <button
        aria-label="Move down"
        disabled={i === count - 1}
        onClick={() => move(i + 1)}
      >
        ↓
      </button>
      <button aria-label="Remove" onClick={() => move(-1)}>
        ×
      </button>
    </div>
  );
}
function Calendar({
  rows,
  update,
}: {
  rows: string[];
  update: (v: string[]) => void;
}) {
  const [pen, setPen] = useState("3");
  return (
    <div className={s.full}>
      <h3>Contribution levels</h3>
      <div className={s.palette}>
        {["None", "Low", "Medium", "High", "Peak", "Outside year"].map(
          (name, i) => (
            <button
              key={name}
              aria-pressed={"01234-"[i] === pen}
              onClick={() => setPen("01234-"[i])}
            >
              <i style={{ background: levels[i] }} />
              {name}
            </button>
          ),
        )}
      </div>
      <div className={s.grid}>
        {rows.map((r, d) => (
          <div key={d}>
            {[...r].map((v, w) => (
              <button
                key={w}
                style={{ background: levels[v === "-" ? 5 : +v] }}
                aria-label={
                  "Day " + (d + 1) + ", week " + (w + 1) + ", level " + v
                }
                onClick={() =>
                  update(
                    rows.map((row, i) =>
                      i === d ? r.slice(0, w) + pen + r.slice(w + 1) : row,
                    ),
                  )
                }
              />
            ))}
          </div>
        ))}
      </div>
      <small>
        Select a level, then click days to paint them. The annual total is
        entered separately.
      </small>
    </div>
  );
}
async function upload(file: File, chunkUploads: boolean) {
  const chunkSize = 4 * 1024 * 1024;
  if (!chunkUploads || file.size <= chunkSize) return request("upload", file);
  const parts: string[] = [];
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const part = await request("part", file.slice(offset, offset + chunkSize));
    parts.push(part.id);
  }
  return request("assemble", JSON.stringify({ parts, type: file.type }));
}

export default function Editor({ chunkUploads }: { chunkUploads: boolean }) {
  const [section, open] = useState<Section>("about"),
    [index, pick] = useState(0);
  const [saved, setSaved] = useState<Snapshot | null>(null),
    [draft, set] = useState<ContentData | null>(null);
  const [busy, lock] = useState(true),
    [error, warn] = useState(""),
    [notice, tell] = useState("");
  const dirty = !!draft && draft !== saved?.data;
  function load(value: Snapshot) {
    setSaved(value);
    set(value.data);
  }
  useEffect(() => {
    let live = true;
    request("")
      .then((value) => {
        if (live && value) load(value);
      })
      .catch(() => {})
      .finally(() => {
        if (live) lock(false);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function protect(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);
  async function run(task: () => Promise<void>) {
    lock(true);
    warn("");
    tell("");
    try {
      await task();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Could not complete request");
    } finally {
      lock(false);
    }
  }
  if (!draft || !saved)
    return (
      <main className={s.studio}>
        <div className={s.login}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const key = String(new FormData(e.currentTarget).get("key"));
              void run(async () => load(await request("login", key)));
            }}
          >
            <div className={s.brand}>
              <b>♠</b> Portfolio studio
            </div>
            <h1>Welcome back</h1>
            <p>Enter your portfolio owner key to sign in.</p>
            <label>
              Access key
              <input
                type="password"
                name="key"
                autoComplete="current-password"
                required
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className={s.primary} disabled={busy}>
              {busy ? "Connecting…" : "Sign in　→"}
            </button>
          </form>
        </div>
      </main>
    );
  const value = draft[section],
    collection = Array.isArray(value) ? value : null;
  const item = collection ? collection[index] : value;
  const [heading, path, hint] = sections[section];
  function change(v: unknown) {
    set({ ...draft!, [section]: v });
    tell("");
    warn("");
  }
  function field(k: string, v: unknown) {
    const updated = { ...item, [k]: v };
    change(
      collection
        ? collection.map((obj, i) => (i === index ? updated : obj))
        : updated,
    );
  }
  function exportDraft() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }),
    );
    link.download = "portfolio-content.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function media(key: string, photos: string[]) {
    const pdf = key === "resume",
      many = key === "photos";
    return (
      <div key={key} className={s.full}>
        <h3>{many ? "Photos · first is cover" : labels[key]}</h3>
        <div className={s.photos}>
          {photos.map((src, i) =>
            pdf ? (
              <a key={i} href={src} target="_blank" rel="noreferrer">
                View PDF ↗
              </a>
            ) : (
              <div key={i}>
                <Image
                  unoptimized
                  src={src}
                  width={144}
                  height={104}
                  alt={"Photograph " + (i + 1)}
                />
                <Controls
                  i={i}
                  count={photos.length}
                  move={(j) => field(key, many ? reorder(photos, i, j) : "")}
                />
              </div>
            ),
          )}
          <label className={s.upload}>
            {pdf
              ? "Replace PDF"
              : !many && photos.length
                ? "Replace photo"
                : "+ Add photos"}
            <input
              type="file"
              multiple={many}
              accept={
                pdf ? "application/pdf" : "image/png,image/jpeg,image/webp"
              }
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = "";
                if (!files.length) return;
                void run(async () => {
                  const urls = [...photos];
                  for (const file of files) {
                    if (file.size > 12 * 1024 * 1024)
                      throw Error("Maximum file size is 12 MB");
                    urls.push((await upload(file, chunkUploads)).path);
                  }
                  field(key, many ? urls : urls.at(-1));
                });
              }}
            />
          </label>
        </div>
        <small>{pdf ? "PDF" : "JPEG, PNG or WebP"} · 12 MB per file</small>
      </div>
    );
  }
  function input(k: string, v: unknown) {
    const label = labels[k] || k[0].toUpperCase() + k.slice(1);
    if (k === "rows")
      return (
        <Calendar
          key={k}
          rows={draft!.calendar.rows}
          update={(rows) => field(k, rows)}
        />
      );
    if (k === "photos" && Array.isArray(v)) return media(k, v);
    if (["hero", "resume", "photo"].includes(k))
      return media(k, v ? [String(v)] : []);
    if (Array.isArray(v))
      return (
        <div key={k} className={s.full}>
          <h3>{section === "skills" ? "Tools" : label}</h3>
          {v.map((entry, i) => (
            <div key={i} className={s.line}>
              <input
                aria-label={label + " " + (i + 1)}
                value={entry}
                onChange={(e) =>
                  field(
                    k,
                    v.map((a, n) => (n === i ? e.target.value : a)),
                  )
                }
              />
              <Controls
                i={i}
                count={v.length}
                move={(j) => field(k, reorder(v, i, j))}
              />
            </div>
          ))}
          <button
            disabled={v.length >= (k === "interests" ? 8 : 40)}
            onClick={() => field(k, [...v, ""])}
          >
            + Add entry
          </button>
        </div>
      );
    if (typeof v === "boolean")
      return (
        <label className={s.switch} key={k}>
          <input type="checkbox" checked={v} onChange={() => field(k, !v)} />
          {label}
        </label>
      );
    const long = multiline.includes(k);
    return (
      <label className={long ? s.full : undefined} key={k}>
        {label}
        {k === "visual" ? (
          <select value={String(v)} onChange={(e) => field(k, e.target.value)}>
            {visuals.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : long ? (
          <textarea
            rows={3}
            value={String(v)}
            onChange={(e) => field(k, e.target.value)}
          />
        ) : (
          <input
            type={k === "total" ? "number" : "text"}
            value={String(v)}
            onChange={(e) =>
              field(k, k === "total" ? Number(e.target.value) : e.target.value)
            }
          />
        )}
      </label>
    );
  }
  return (
    <main className={s.studio} aria-busy={busy}>
      <aside>
        <div className={s.brand}>
          <b>♠</b> Portfolio studio
        </div>
        <nav aria-label="Content sections">
          {(Object.keys(sections) as Section[]).map((k) => (
            <button
              key={k}
              disabled={busy}
              aria-pressed={section === k}
              onClick={() => {
                window.scrollTo(0, 0);
                open(k);
                pick(0);
              }}
            >
              {sections[k][0]}
              {Array.isArray(draft[k]) && <small>{draft[k].length}</small>}
            </button>
          ))}
        </nav>
        <div className={s.utilities}>
          {saved.revision > 0 && (
            <button
              disabled={busy}
              onClick={() => {
                if (
                  !dirty ||
                  confirm("Replace this draft with your previous save?")
                )
                  void run(async () => {
                    const result = await request("previous", "1");
                    set(result.data);
                    pick(0);
                  });
              }}
            >
              Load previous save
            </button>
          )}
          <button onClick={exportDraft}>Export JSON ↓</button>
          <label>
            Import JSON ↑
            <input
              type="file"
              accept="application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file && confirm("Replace the draft with this content?"))
                  void run(async () => {
                    const data = JSON.parse(await file.text());
                    const validated = await request(
                      "validate",
                      JSON.stringify({ data: data.data ?? data }),
                    );
                    set(validated.data);
                    pick(0);
                  });
              }}
            />
          </label>
          <button
            disabled={busy}
            onClick={() => {
              if (!dirty || confirm("Discard unsaved edits and sign out?"))
                void run(async () => {
                  await request("logout", "1");
                  setSaved(null);
                  set(null);
                  pick(0);
                });
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <section>
        <header>
          <div aria-live="polite">
            {busy
              ? "Working…"
              : dirty
                ? "Unsaved changes"
                : notice || "All changes saved"}
          </div>
          <a href={path} target="_blank" rel="noreferrer">
            View site ↗
          </a>
          <button
            disabled={busy || !dirty}
            onClick={() => {
              if (confirm("Discard all changes since your last save?")) {
                set(saved.data);
                pick(0);
                warn("");
              }
            }}
          >
            Discard
          </button>
          <button
            disabled={busy || !dirty}
            className={s.primary}
            onClick={() =>
              void run(async () => {
                load(
                  await request(
                    "save",
                    JSON.stringify({ data: draft, revision: saved.revision }),
                  ),
                );
                tell("Saved");
              })
            }
          >
            Save changes
          </button>
        </header>
        {error && <div role="alert">{error}</div>}
        <div className={s.body}>
          <small>Portfolio / Content</small>
          <h1>{heading}</h1>
          <p>{hint}</p>
          <fieldset disabled={busy} className={collection ? s.split : ""}>
            {collection && (
              <div className={s.entries}>
                {collection.map((row, i) => (
                  <button
                    key={i}
                    aria-pressed={i === index}
                    onClick={() => pick(i)}
                  >
                    <small>{String(i + 1).padStart(2, "0")}</small>
                    {("event" in row
                      ? row.event
                      : "tab" in row
                        ? row.tab
                        : row.name) || "Untitled"}
                  </button>
                ))}
                <button
                  onClick={() => {
                    change([
                      ...collection,
                      blanks[section as keyof typeof blanks],
                    ]);
                    pick(collection.length);
                  }}
                >
                  + Add{" "}
                  {section === "projects"
                    ? "project"
                    : section === "experience"
                      ? "experience"
                      : "achievement"}
                </button>
              </div>
            )}
            {item && (
              <div className={s.form}>
                {collection && (
                  <div className={s.row}>
                    <small>
                      Entry {index + 1} / {collection.length}
                    </small>
                    <Controls
                      i={index}
                      count={collection.length}
                      move={(j) => {
                        if (
                          j === -1 &&
                          !confirm("Remove this entry from the draft?")
                        )
                          return;
                        change(reorder<unknown>(collection, index, j));
                        pick(j < 0 ? Math.max(0, index - 1) : j);
                      }}
                    />
                  </div>
                )}
                {Object.entries(item).map(([k, v]) => input(k, v))}
              </div>
            )}
          </fieldset>
        </div>
      </section>
    </main>
  );
}
