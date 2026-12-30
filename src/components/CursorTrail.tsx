import { AnimatedPointer } from "./AnimatedPointer";
import { useEffect, useRef } from "react";
import css from "./site.module.css";

export function CursorTrail() {
  const path = useRef<SVGSVGElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = dot.current!;

    const curve = path.current!.querySelector("polyline")!;
    const fade = path.current!.querySelector("linearGradient")!;
    const points: { x: number; y: number; time: number }[] = [];
    const lifetime = 190;
    function trail(now: number) {
      while (points.length > 1 && points[1].time < now - lifetime)
        points.shift();
      const prev = points.at(-1);
      if (!prev || Math.hypot(x - prev.x, y - prev.y) > 0.35) {
        points.push({ x, y, time: now });
        if (points.length > 48) points.shift();
      }
      if (points.length < 2) {
        curve.removeAttribute("points");
        return false;
      }
      const tail = points[0],
        head = points[points.length - 1];
      fade.setAttribute("x1", String(tail.x));
      fade.setAttribute("y1", String(tail.y));
      fade.setAttribute("x2", String(head.x));
      fade.setAttribute("y2", String(head.y));
      curve.setAttribute(
        "points",
        points.map((p) => p.x + "," + p.y).join(" "),
      );
      curve.style.opacity = String(
        Math.max(0, 1 - (now - head.time) / lifetime),
      );
      return true;
    }
    const enabled = matchMedia(
      "(any-pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      vx = 0,
      vy = 0,
      frame = 0,
      last = 0,
      idle = 0;
    function hide() {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      points.length = 0;
      path.current?.style.setProperty("opacity", "0");
      frame = 0;
      el.style.opacity = "0";
      vx = vy = 0;
    }
    function draw(now: number) {
      // Closed-form critically damped spring. Only render while catching up.
      const dt = Math.min(0.08, Math.max(0, (now - last) / 1000));
      last = now;
      const speed = 46;
      const decay = Math.exp(-speed * dt);
      const ax = vx + speed * (x - tx),
        ay = vy + speed * (y - ty);
      x = tx + (x - tx + ax * dt) * decay;
      y = ty + (y - ty + ay * dt) * decay;
      vx = (vx - speed * ax * dt) * decay;
      vy = (vy - speed * ay * dt) * decay;
      el.style.transform =
        "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
      frame =
        trail(now) || Math.hypot(tx - x, ty - y, vx * 0.03, vy * 0.03) > 0.08
          ? requestAnimationFrame(draw)
          : 0;
    }
    function move(e: PointerEvent) {
      if (
        !enabled.matches ||
        e.pointerType !== "mouse" ||
        !(e.target instanceof Element) ||
        e.target.closest("input, textarea, select, [contenteditable=true]")
      )
        return hide();
      const control = e.target.closest("button,a,[role=button]");
      tx = e.clientX;
      ty = e.clientY;
      const mode =
        control && !control.hasAttribute("data-day") ? "ring" : "dot";
      if (el.dataset.mode !== mode) el.dataset.mode = mode;
      if (el.style.opacity !== "1") {
        x = tx;
        y = ty;
        vx = vy = 0;
      }
      el.style.opacity = "1";
      path.current!.style.opacity = "1";
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
      clearTimeout(idle);
      if (mode === "dot") idle = window.setTimeout(hide, 800);
    }
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", hide);
    window.addEventListener("scroll", hide, true);
    document.addEventListener("pointerleave", hide);
    enabled.addEventListener("change", hide);
    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", hide);
      window.removeEventListener("scroll", hide, true);
      document.removeEventListener("pointerleave", hide);
      enabled.removeEventListener("change", hide);
    };
  }, []);
  return (
    <>
      <svg
        ref={path}
        className={css.trailPath}
        aria-hidden="true"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
      >
        <defs>
          <linearGradient id="trail-fade" gradientUnits="userSpaceOnUse">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="white" stopOpacity=".9" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="url(#trail-fade)"
          strokeLinejoin="round"
        />
      </svg>
      <AnimatedPointer />
      <div ref={dot} aria-hidden="true" className={css.cursorTrail} />
    </>
  );
}
