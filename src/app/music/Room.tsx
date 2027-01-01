"use client";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  art,
  books,
  box,
  layers,
  prefs,
  store,
  song,
  type Book as Title,
} from "./catalogue";
import { Sound, type Transport } from "./sound";
import { Deck } from "./Deck";
import { Book } from "./Book";
import s from "./room.module.css";

export default function Room() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const [sound, setSound] = useState<Sound | null>(null);
  const [state, setState] = useState<Transport>({ id: 0, status: "idle" });
  const [lit, light] = useState(false);
  const [small, compact] = useState(false);
  const [zoom, magnify] = useState(false);
  const [photo, flip] = useState(false);
  const [book, open] = useState<Title | null>(null);
  const [closing, shut] = useState(false);
  const waiting = useRef<Title | null>(null);
  const [owner, setOwner] = useState("after-hours");
  const pages = useRef(new Map<string, number>());
  const reading = small || zoom;
  useLayoutEffect(() => {
    const desk = root.current!;
    const bus = new Sound(desk, setState);
    bus.volume = Number(prefs("volume", ".72")) || 0.72;
    bus.muted = prefs("mute", "false") === "true";
    setSound(bus);
    light(prefs("lit", "false") === "true");
    const size = () => {
      const width = desk.clientWidth,
        height = desk.clientHeight;
      const mobile = width / height < 1.19 || (width < 900 && height > 560);
      const scale = mobile
        ? Math.min(width / 970, Math.max(width / 1220, height / 2160))
        : Math.min(width / 1672, height / 941);
      desk.style.setProperty("--scale", String(scale));

      desk.style.setProperty(
        "--height",
        Math.max(height, scale * (mobile ? 2160 : 941)) + "px",
      );
      compact(mobile);
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(desk);
    return () => {
      bus.destroy();
      observer.disconnect();
    };
  }, []);
  const status = state.status;
  const selected = song(state.id || 10);
  function load(b: Title) {
    if (!sound || closing) return;
    if (book) {
      if (book !== b) {
        waiting.current = b;
        close();
      }
      return;
    }
    void sound.fx("lift");
    open(b);
    if (small) root.current?.scrollTo({ top: 0 });
  }
  function close() {
    if (closing) return;
    void sound?.fx("close");
    shut(true);
    magnify(false);
  }
  const restore = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!book && restore.current) {
      root.current
        ?.querySelector<HTMLButtonElement>(
          '[data-cover="' + restore.current + '"]',
        )
        ?.focus({ preventScroll: true });
      restore.current = undefined;
    }
  }, [book]);
  function closed() {
    const incoming = waiting.current;
    waiting.current = null;
    if (incoming) void sound?.fx("lift");
    else restore.current = book?.id;
    if (small) root.current?.scrollTo({ top: 0 });
    open(incoming);
    shut(false);
  }
  function choose(id: number) {
    void sound?.fx("select");
    if (book) setOwner(book.id);
    void sound?.choose(id);
  }
  function toggle() {
    void sound?.fx("chain");
    store("lit", String(!lit));
    light(!lit);
  }
  function photograph() {
    void sound?.fx(photo ? "settle" : "lift");
    flip(!photo);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat) return;
      if (photo) {
        e.stopImmediatePropagation();
        flip(false);
        root.current?.querySelector<HTMLButtonElement>("." + s.photo)?.focus();
      } else if (zoom) {
        e.stopImmediatePropagation();
        magnify(false);
      } else if (!book) router.push("/");
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [photo, book, zoom, router]);
  const playingIndex = book?.trackIds.indexOf(state.id) ?? -1;
  const initial =
    book &&
    book.id === owner &&
    playingIndex >= 0 &&
    status !== "ended" &&
    status !== "error"
      ? Math.floor(playingIndex / 4) + 1
      : (pages.current.get(book?.id || "") ?? 0);
  return (
    <main
      aria-label="Tanu’s Listening Room"
      ref={root}
      className={s.room}
      data-lit={lit}
      data-small={small}
      data-reading={!!book}
      data-zoom={zoom && !small}
      data-state={status}
      data-track={state.id}
      onClick={(e) => {
        const node = e.target as HTMLElement;
        if (node.closest("button,a,[data-book]")) return;
        if (photo) {
          photograph();
          return;
        }
        if (node.closest("." + s.equipment)) {
          const bounds = node
            .closest("." + s.equipment)!
            .getBoundingClientRect();
          const x = ((e.clientX - bounds.left) * 1672) / bounds.width,
            y = ((e.clientY - bounds.top) * 941) / bounds.height;
          if (x > 950 && x < 1610 && y < 755) return;
        }
        if (book) close();
      }}
    >
      <svg
        width="0"
        height="0"
        style={{ position: "absolute" }}
        aria-hidden="true"
      >
        <defs>
          <filter id="moonlight" colorInterpolationFilters="sRGB">
            <feColorMatrix values=".337 .042 .017 0 .014 .033 .51 .018 0 .02 .058 .073 .781 0 .044 0 0 0 1 0" />
          </filter>
        </defs>
      </svg>
      <div className={s.table}>
        <div className={s.wood} />
        <div className={s.amber} />
        <div className={s.stage}>
          <Deck
            {...{
              sound,
              small,
              light: lit,
              toggle,
              state,
              selected,
              photo,
              flip: photograph,
              reading: !!book,
            }}
            zoom={() => {
              if (!book) load(books[4]);
              else if (small)
                root.current?.scrollTo({ top: 0, behavior: "smooth" });
              else magnify(!zoom);
            }}
          />
          <div className={s.shelf} inert={!!book && small}>
            {books.map((b, i) => (
              <button
                key={b.id}
                aria-label={b.title}
                aria-expanded={book === b}
                data-cover={b.id}
                tabIndex={book === b || (book && i >= 3 && i <= 5) ? -1 : 0}
                className={s.cover}
                style={{
                  ...box(layers["cover-" + b.id]),
                  backgroundImage: art("cover-" + b.id),
                }}
                onClick={() => load(b)}
              >
                <span style={{ opacity: i === 4 ? 0.22 : 0.13 }} />
              </button>
            ))}
          </div>
          {book && sound && (
            <div className={s.reader}>
              <Book
                key={book.id}
                {...{
                  book,
                  small: reading,
                  closing,
                  close,
                  closed,
                  player: sound,
                  transport: state,
                  initial,
                  choose,
                }}
                remember={(page) => pages.current.set(book.id, page)}
              />
            </div>
          )}
        </div>
      </div>
      <span role="status" aria-live="polite" className={s.sr}>
        {state.id
          ? selected.title +
            " by " +
            selected.artist +
            " — " +
            (status === "error"
              ? "Playback unavailable. Select again to retry."
              : status)
          : ""}
      </span>
    </main>
  );
}
