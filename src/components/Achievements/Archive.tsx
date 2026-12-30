import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useContent } from "../ContentProvider";
import { number } from "../../data/achievements";
import { useScene } from "../../experience/state";
import { view } from "./view";
import { Lightbox } from "./Lightbox";
import s from "./archive.module.css";

const desktop = [
  [21, 27, 23, 18, -8],
  [79, 34, 22, 24, 6],
  [28, 73, 21, 26, -4],
  [76, 72, 24, 22, -7],
];
const phone = [
  [25, 32, 38, 14, -6],
  [75, 33, 36, 15, 5],
  [25, 78, 33, 19, -4],
  [72, 78, 37, 15, -5],
];
const slots = desktop.length;

function Print({
  index,
  selected,
  hidden,
  photo,
  choose,
  zoom,
}: {
  index: number;
  selected: boolean;
  hidden: boolean;
  photo: number;
  choose: () => void;
  zoom: () => void;
}) {
  const { memories } = useContent();
  const m = memories[index];
  const src = m.photos[photo];
  const [ratios, set] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState("");
  const [x, y, w, h, angle] = desktop[index % slots];
  const [mx, my, mw, mh, ma] = phone[index % slots];
  const style = {
    "--x": x + "vw",
    "--y": y + "dvh",
    "--w": w + "vw",
    "--h": h + "dvh",
    "--a": angle + "deg",
    "--mx": mx + "vw",
    "--my": my + "dvh",
    "--mw": mw + "vw",
    "--mh": mh + "dvh",
    "--ma": ma + "deg",
    "--r": ratios[src] || 1.62,
    "--duration": 7 + (index % slots) * 1.07 + "s",
    "--delay": -index * 2.83 + "s",
    "--depth": 0.55 + ((index * 7) % 5) * 0.14,
    "--lag": (index % slots) * 0.085 + "s",
  } as CSSProperties;
  return (
    <div
      className={s.slot}
      style={style}
      data-selected={selected}
      data-index={index}
      inert={hidden}
    >
      <div className={s.drift}>
        <button
          aria-label={selected && src ? "Expand photograph" : m.event}
          disabled={selected && !src}
          className={s.print}
          onClick={(e) => {
            e.stopPropagation();
            if (selected) {
              if (src) zoom();
            } else choose();
          }}
        >
          {src && failed !== src ? (
            <Image
              key={src}
              width={1600}
              height={1000}
              src={src}
              alt={m.event + " · " + (photo + 1)}
              loading="eager"
              sizes={
                selected
                  ? "(max-width: 760px) 92vw, 50vw"
                  : "(max-width: 760px) 40vw, 25vw"
              }
              onLoad={(e) => {
                const img = e.currentTarget;
                const ratio = img.naturalWidth / img.naturalHeight;
                set((r) => ({ ...r, [src]: ratio }));
              }}
              onError={() => setFailed(src)}
            />
          ) : (
            <span className={s.printType}>
              <small>{m.year}</small>
              {m.event}
              <i>{m.rank}</i>
            </span>
          )}
          {!selected && (
            <span className={s.caption}>
              <strong>
                {m.event} {m.year.slice(-4)}
              </strong>
              <small>
                {m.rank}
                <i> · Click to explore ↗</i>
              </small>
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

export function Achievements() {
  const { memories } = useContent();
  const pages = Math.ceil(memories.length / slots);
  const [active, set] = useState<number | null>(null),
    [photo, setPhoto] = useState(0),
    [zoom, setZoom] = useState(false),
    [page, paginate] = useState(0);
  const root = useRef<HTMLElement>(null),
    close = useRef<HTMLButtonElement>(null),
    start = useRef([0, 0]);
  const reduced = useScene((st) => st.reduced);
  const current = active === null ? null : memories[active];
  const open = active !== null;
  function select(i: number) {
    const next = (i + memories.length) % memories.length;
    paginate(Math.floor(next / slots));
    setPhoto(0);
    set(next);
  }
  function leave() {
    const i = active;
    const detail = root.current?.querySelector("article:not([inert])");
    if (detail && !reduced) {
      const ghost = detail.cloneNode(true);
      if (ghost instanceof HTMLElement) {
        ghost.inert = true;
        ghost.removeAttribute("aria-live");
        detail.parentElement?.appendChild(ghost);
        ghost.animate([{ opacity: 1 }, { opacity: 0, translate: "20px 0" }], {
          duration: 230,
          fill: "forwards",
        }).onfinish = () => ghost.remove();
      }
    }
    set(null);
    setPhoto(0);
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>('[data-index="' + i + '"] button')
        ?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const el = root.current!,
      site = el.closest("main")!;
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      id = 0,
      last = 0;
    function tick(now: number) {
      const ease = 1 - Math.exp(-Math.min(0.06, (now - last) / 1000) * 4);
      last = now;
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      view.x = x;
      view.y = y;
      site.style.setProperty("--star-x", x + "px");
      site.style.setProperty("--star-y", y + "px");
      el.style.setProperty("--dx", x + "px");
      el.style.setProperty("--dy", y + "px");
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001)
        id = requestAnimationFrame(tick);
      else id = 0;
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse" || reduced) return;
      tx = (2 * e.clientX) / innerWidth - 1;
      ty = (2 * e.clientY) / innerHeight - 1;
      if (!id) id = requestAnimationFrame(tick);
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("pointermove", move);
      view.x = view.y = 0;
      site.style.removeProperty("--star-x");
      site.style.removeProperty("--star-y");
    };
  }, [reduced]);
  useEffect(() => {
    if (!open) return;
    view.focused = true;
    const html = document.documentElement,
      old = html.style.overflow;
    html.style.overflow = "hidden";
    close.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = old;
      view.focused = false;
    };
  }, [open]);
  useEffect(() => {
    if (active === null || zoom) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        select(active + (e.key === "ArrowLeft" ? -1 : 1));
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <section
      ref={root}
      aria-label="Achievements"
      className={s.archive}
      data-static
      data-memory-open={open}
      onClick={(e) => {
        if (open && !zoom && e.target === e.currentTarget) leave();
      }}
      onTouchStart={(e) => {
        start.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        if (active === null || zoom || e.touches.length) return;
        const dx = e.changedTouches[0].clientX - start.current[0],
          dy = e.changedTouches[0].clientY - start.current[1];
        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.4)
          select(active + (dx < 0 ? 1 : -1));
        else if (
          dy > 95 &&
          Math.abs(dx) < 50 &&
          !(e.target as Element).closest("article")
        )
          leave();
      }}
    >
      <div className={s.nebula} />
      <div aria-hidden={open} className={s.heading}>
        <small>Achievements</small>
        <h1>
          Memories <em>Beyond Gravity</em>
        </h1>
        <p>Every milestone carries a story of its own.</p>
      </div>
      {memories.map(
        (m, i) =>
          Math.floor(i / slots) === page && (
            <Print
              key={i}
              index={i}
              selected={active === i}
              hidden={open && i !== active}
              photo={active === i ? photo : 0}
              choose={() => select(i)}
              zoom={() => setZoom(true)}
            />
          ),
      )}
      {!open && pages > 1 && (
        <button className={s.more} onClick={() => paginate((page + 1) % pages)}>
          More memories →
        </button>
      )}
      {current && active !== null && (
        <>
          <button
            ref={close}
            aria-label="Close memory"
            className={s.close}
            onClick={leave}
          >
            ×
          </button>
          {current.photos.length > 0 && (
            <div className={s.tools}>
              {current.photos.length > 1 && (
                <>
                  <button
                    aria-label="Previous photo"
                    onClick={() =>
                      setPhoto(
                        (photo + current.photos.length - 1) %
                          current.photos.length,
                      )
                    }
                  >
                    ←
                  </button>
                  <span>
                    {photo + 1} / {current.photos.length}
                  </span>
                  <button
                    aria-label="Next photo"
                    onClick={() =>
                      setPhoto((photo + 1) % current.photos.length)
                    }
                  >
                    →
                  </button>
                </>
              )}
              <button onClick={() => setZoom(true)}>Expand ⤢</button>
            </div>
          )}
          <article key={active} className={s.details} aria-live="polite">
            <small>
              Memory {number(active)} /{" "}
              {memories.length.toString().padStart(2, "0")}
            </small>
            <h2>{current.event}</h2>
            <h3>{current.rank}</h3>
            <div>
              {[current.institution, current.place, current.year]
                .filter(Boolean)
                .join(" · ")}
            </div>
            <p>{current.description}</p>
            {current.certificate && (
              <a target="_blank" rel="noreferrer" href={current.certificate}>
                View Certificate ↗
              </a>
            )}
            <div className={s.steps}>
              <button onClick={() => select(active - 1)}>
                ← Previous Memory
              </button>
              <button onClick={() => select(active + 1)}>Next Memory →</button>
            </div>
          </article>
          {zoom && (
            <Lightbox
              src={current.photos[photo]}
              title={current.event}
              close={() => setZoom(false)}
            />
          )}
        </>
      )}
    </section>
  );
}
