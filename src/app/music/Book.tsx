import {
  useLayoutEffect,
  useRef,
  useState,
  useEffect,
  type PointerEvent as PointEvent,
} from "react";
import { gsap } from "gsap";
import {
  art,
  layers,
  pageWidth as w,
  reduced,
  song,
  type Book as Title,
} from "./catalogue";
import { Print } from "./Print";
import { Sheet, texture, warmPaper } from "./curl";
import type { Sound, Transport } from "./sound";
import s from "./room.module.css";

type Props = {
  book: Title;
  small: boolean;
  closing: boolean;
  closed: () => void;
  close: () => void;
  initial: number;
  remember: (page: number) => void;
  player: Sound;
  transport: Transport;
  choose: (id: number) => void;
};
type Turn = {
  dir: number;
  to: number;
  fraction: number;
  settle?: boolean;
  mesh?: Sheet;
  pointer?: number;
  start: number;
  last: number;
  time: number;
  velocity: number;
  travel: number;
  scale: number;
};
export function Book({
  book,
  small,
  closing,
  closed,
  close,
  initial,
  remember,
  player,
  transport,
  choose,
}: Props) {
  const root = useRef<HTMLDivElement>(null),
    cover = useRef<HTMLDivElement>(null),
    ribbon = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(initial);
  const [artist, setArtist] = useState("");
  const bookmark = useRef(initial);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState<Turn | null>(null);
  const motion = useRef<Turn | null>(null);
  const lastTurn = useRef(-Infinity);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const layout = useRef({ small, page });
  const onClosed = useRef(closed);
  useLayoutEffect(() => {
    if (ready) ribbon.current?.focus({ preventScroll: true });
  }, [ready]);
  const ids =
    artist && artist !== "*"
      ? book.trackIds.filter((id) => song(id).artist === artist)
      : book.trackIds;
  const last = Math.ceil(ids.length / 4);
  const current = small ? page : Math.floor(page / 2) * 2;
  const first = artist && artist !== "*" && small ? 1 : 0;
  const step = small ? 1 : 2;
  const back = current > first && artist !== "*";
  const next = current + step <= last && artist !== "*";
  function filter(name: string) {
    if (!artist) bookmark.current = page;
    setArtist(name);
    setPage(!name ? bookmark.current : name === "*" ? 0 : 1);
  }
  useLayoutEffect(() => {
    onClosed.current = closed;
  });
  useLayoutEffect(() => {
    const el = root.current!;
    const [x, y, width, height] = layers["cover-" + book.id];
    const pose = { lift: 0, open: 0 };
    const lid = cover.current!;
    const draw = () => {
      const mobile = layout.current.small,
        L = pose.lift,
        A = pose.open;
      const amount = mobile ? 1.15 : 902 / 1527;
      const sx = (width / w) * (1 - L) + amount * L,
        sy = (height / 937) * (1 - L) + (mobile ? 1.15 : 556.5 / 937) * L;
      const hinge = mobile
        ? layout.current.page % 2 === 0
          ? 45 + 878 * A
          : 45
        : 502;
      const X =
        x +
        (mobile ? -38 : 0) * (1 - L) +
        (hinge - x) * L -
        (mobile ? 0 : 210) * L * (1 - A);
      const Y =
        y +
        (mobile ? 37 : 0) * (1 - L) +
        ((mobile ? 28 : 190.5) - y) * L -
        Math.sin(L * Math.PI) * 26;
      el.style.transform =
        "translate3d(" +
        (X - w * sx) +
        "px," +
        Y +
        "px,0) scale(" +
        sx +
        "," +
        sy +
        ")";
      lid.style.transform = "perspective(4900px) rotateY(" + -180 * A + "deg)";
      el.style.setProperty("--shadow", String(Math.sin(A * Math.PI) * 0.44));
    };
    const tl = gsap.timeline({
      paused: true,
      onUpdate: draw,
      onComplete: () => {
        setReady(true);
        void player.fx("settle");
      },
      onReverseComplete: () => onClosed.current(),
    });
    tl.to(pose, { lift: 1, duration: 1.06, ease: "power2.inOut" }, 0).to(
      pose,
      { open: 1, duration: 1.05, ease: "power2.inOut" },
      0.62,
    );
    timeline.current = tl;
    draw();
    void warmPaper().catch(() => {});
    if (reduced()) tl.progress(1);
    else tl.play();
    return () => {
      tl.kill();
      timeline.current = null;
    };
  }, [book, player]);
  useLayoutEffect(() => {
    layout.current = { small, page };
    const tl = timeline.current;
    if (tl?.progress() === 1) tl.eventCallback("onUpdate")?.();
  }, [page, small]);
  useLayoutEffect(() => {
    if (!closing) return;
    const tl = timeline.current!;
    if (reduced() || tl.progress() < 0.01) {
      onClosed.current();
      return;
    }
    tl.timeScale(1.55).reverse();
  }, [closing]);
  const render = (op: Turn) => {
    if (!op.mesh) return;
    const p = op.dir === 1 ? op.fraction : 1 - op.fraction;
    op.mesh.draw(p);
    if (small)
      surface.current!.style.transform =
        "translateX(" + (p - (current % 2 === 0 ? 1 : 0)) * w + "px)";
  };
  const settle = (op: Turn, commit: boolean) => {
    op.settle = commit;
    if (!op.mesh) {
      if (reduced()) {
        if (commit) {
          setPage(op.to);
          if (!artist) remember(op.to);
        }
        motion.current = null;
        setMoving(null);
      }
      return;
    }
    gsap.to(op, {
      fraction: commit ? 1 : 0,
      ease: "power2.inOut",
      duration: reduced()
        ? 0
        : Math.max(0.19, Math.abs((commit ? 1 : 0) - op.fraction) * 1.04),
      onUpdate: () => render(op),
      onComplete: () => {
        if (op !== motion.current) return;
        if (commit) {
          setPage(op.to);
          if (!artist) remember(op.to);
        }
        motion.current = null;
        setMoving(null);
      },
    });
  };
  function begin(dir: number, e?: PointEvent<HTMLButtonElement>) {
    if (!ready || closing || motion.current || !(dir > 0 ? next : back)) return;
    if (performance.now() - lastTurn.current < 285) return;
    lastTurn.current = performance.now();
    const to = current + dir * step;
    const op: Turn = {
      dir,
      to,
      fraction: 0,
      start: e?.clientX || 0,
      last: e?.clientX || 0,
      time: performance.now(),
      velocity: 0,
      travel: 0,
      scale: root.current!.getBoundingClientRect().width / 2,
      pointer: e?.pointerId,
    };
    motion.current = op;
    if (e) e.currentTarget.setPointerCapture(e.pointerId);
    else op.settle = true;
    setMoving(op);
  }
  useLayoutEffect(() => {
    const op = moving;
    if (!op) return;
    const parent = root.current!,
      canvas = surface.current!;
    const source = parent.querySelector<HTMLElement>(
      "[data-turn=source] [data-print]",
    )!;
    const reverse = parent.querySelector<HTMLElement>(
      "[data-turn=reverse] [data-print]",
    )!;
    let live = true;
    const done = () => {
      if (!live) return;
      if (op.settle !== false) {
        setPage(op.to);
        if (!artist) remember(op.to);
      }
      motion.current = null;
      setMoving(null);
    };
    if (reduced()) {
      void player.fx("page");
      if (op.settle !== undefined) done();
      return;
    }
    void Promise.all([
      texture(source, op.dir < 0),
      texture(reverse, op.dir > 0),
    ])
      .then(([a, b]) => {
        if (!live) return;
        op.mesh = new Sheet(canvas, op.dir > 0 ? a : b, op.dir > 0 ? b : a);
        parent.dataset.curl = "true";
        render(op);
        void player.fx("page");
        if (op.settle !== undefined) settle(op, op.settle);
      })
      .catch(done);
    return () => {
      live = false;
      delete parent.dataset.curl;
      gsap.killTweensOf(op);
      canvas.style.transform = "";
      canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
    // A turn owns one pair of textures until it settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving]);
  useLayoutEffect(() => {
    const op = motion.current;
    if (op) {
      gsap.killTweensOf(op);
      motion.current = null;
      setMoving(null);
    }
  }, [small, closing]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey) return;
      if (e.key === "Escape") {
        if (artist) filter("");
        else close();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        begin(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  function drag(e: PointEvent<HTMLButtonElement>) {
    const op = motion.current;
    if (!op || op.pointer !== e.pointerId || op.settle !== undefined) return;
    const t = performance.now(),
      delta = op.dir * (op.start - e.clientX);
    op.travel = Math.max(op.travel, Math.abs(delta));
    op.velocity = (op.dir * (op.last - e.clientX)) / Math.max(1, t - op.time);
    op.last = e.clientX;
    op.time = t;
    op.fraction = Math.min(
      1,
      Math.max(0, delta / op.scale / (small ? 1 : 1.6)),
    );
    render(op);
  }
  function release(e: PointEvent<HTMLButtonElement>, cancel = false) {
    const op = motion.current;
    if (!op || op.pointer !== e.pointerId || op.settle !== undefined) return;
    const flick =
      op.velocity > 0.46 && performance.now() - op.time < 120 && op.travel > 12;
    settle(op, !cancel && (op.travel < 6 || op.fraction >= 0.4 || flick));
  }
  function print(n: number, left: boolean) {
    return (
      <Print
        {...{ book, ids, left, transport, choose, filter }}
        page={n}
        index={artist === "*" && n === 0}
        artist={artist === "*" ? "" : artist}
      />
    );
  }
  function corner(dir: number, available: boolean) {
    return (
      available && (
        <button
          type="button"
          aria-label={dir > 0 ? "Next page" : "Previous page"}
          className={s.corner}
          data-direction={dir}
          onPointerDown={(e) => {
            if (e.button === 0 && e.isPrimary && e.detail < 2) begin(dir, e);
          }}
          onPointerMove={drag}
          onPointerUp={(e) => release(e)}
          onPointerCancel={(e) => release(e, true)}
          onLostPointerCapture={(e) => release(e, true)}
          onClick={(e) => {
            if (e.detail === 0) begin(dir);
          }}
        />
      )
    );
  }
  const side = small && page % 2 === 0 ? "left" : small ? "right" : "both";
  const turn = moving?.dir;
  const paper = (left: boolean) => {
    const n = small ? page : current + (left ? 0 : 1);
    const source =
      moving &&
      (small ? side === (left ? "left" : "right") : left === (turn === -1));
    const dst = moving ? moving.to + (small ? 0 : left ? 0 : 1) : n;
    return (
      <div
        className={s.paper}
        data-side={left ? "left" : "right"}
        data-hidden={small && side !== (left ? "left" : "right")}
        inert={small && side !== (left ? "left" : "right")}
      >
        <div className={s.flat} data-turn={source ? "source" : undefined}>
          {(!small || side === (left ? "left" : "right")) && print(n, left)}
        </div>
        {source && (
          <div className={s.under} inert>
            {print(dst, left)}
          </div>
        )}
      </div>
    );
  };
  return (
    <div
      ref={root}
      className={s.book}
      data-book={book.id}
      data-cloth={book.colour}
      data-page={current}
      data-view={side}
      data-ready={ready && !closing}
      inert={!ready || closing}
    >
      {paper(false)}
      <div ref={cover} className={s.lid}>
        <div
          className={s.front}
          style={{ backgroundImage: art("cover-" + book.id) }}
        />
        <div className={s.verso}>{paper(true)}</div>
      </div>
      {moving && (
        <div className={s.reverse} data-turn="reverse" inert>
          {print(moving.to + (small || turn === 1 ? 0 : 1), turn === 1)}
        </div>
      )}
      <canvas
        ref={surface}
        width="1760"
        height="1280"
        className={s.surface}
        aria-hidden="true"
      />
      <div className={s.edges}>
        {corner(-1, back)}
        {corner(1, next)}
      </div>
      <button
        ref={ribbon}
        className={s.ribbon}
        onClick={close}
        aria-label="Close book"
        title="Close book (Esc)"
      />
    </div>
  );
}
