import { useEffect, useRef, useCallback } from "react";
import { useScene, update } from "../experience/state";
import {
  at,
  coordinate,
  stops,
  track,
  lastStop,
  fraction,
} from "../experience/track";

export function useScroll(setPath: (path: string) => void) {
  const root = useRef<HTMLElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const clock = useRef({
    target: 0,
    unit: 1,
    raf: 0,
    previous: 0,
    nearest: 0,
    expected: 0,
    trip: null as null | { from: number; start: number; duration: number },
  });
  const paintRef = useRef<FrameRequestCallback>(() => {});
  const glide = useCallback((path: string) => {
    const c = clock.current;
    const from = track.position;
    c.target = coordinate(path);
    const distance = Math.abs(c.target - from);
    if (!distance && !c.raf) return;
    const start = performance.now();
    c.trip = { from, start, duration: Math.min(1700, 560 + distance * 106) };
    track.active = true;
    if (!c.raf) c.raf = requestAnimationFrame(paintRef.current);
  }, []);
  const align = useCallback((path: string) => {
    const c = clock.current;
    cancelAnimationFrame(c.raf);
    c.raf = 0;
    c.trip = null;
    track.active = false;

    track.position = c.nearest = c.target = coordinate(path);
    root.current?.removeAttribute("data-scrub");
    root.current?.style.removeProperty("--space");
    root.current?.style.removeProperty("--scroll-fade");
    root.current?.style.removeProperty("--scroll-shift");
    c.expected = Math.round(c.unit * track.position);
    window.scrollTo({ top: c.expected, behavior: "instant" });
  }, []);

  useEffect(() => {
    const c = clock.current;
    const restore = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const resize = () => {
      c.unit = Math.max(450, Math.round(window.innerHeight * 0.82));
      if (spacer.current)
        spacer.current.style.height = lastStop * c.unit + innerHeight + "px";
      c.expected = Math.round((c.trip ? track.position : c.target) * c.unit);
      window.scrollTo({ top: c.expected, behavior: "instant" });
    };
    resize();
    align(location.pathname);
    const paint = (now: number) => {
      c.raf = 0;
      const reduced = useScene.getState().reduced;
      const dt = Math.min(0.09, Math.max(0.001, (now - c.previous) / 1000));
      c.previous = now;
      if (c.trip) {
        const { start, duration, from } = c.trip;
        const t = reduced
          ? 1
          : Math.min(1, Math.max(0, (now - start) / duration));
        const progress = t * t * (3 - 2 * t);
        track.position =
          t === 1 ? c.target : from + (c.target - from) * progress;
        c.expected = Math.round(track.position * c.unit);
        window.scrollTo({ top: c.expected, behavior: "instant" });
        if (t === 1) c.trip = null;
      } else {
        const delta = c.target - track.position;
        const distance = delta * (1 - Math.exp(-dt * 13));
        track.position =
          reduced || Math.abs(delta) < 0.0002
            ? c.target
            : track.position + Math.max(-dt * 5, Math.min(dt * 5, distance));
      }
      const point = track.position;
      const nearest = Math.round(point);
      const phase = fraction(point);
      const offset = phase - (point - Math.floor(point) >= 0.5 ? 1 : 0);
      const fade = reduced
        ? 1
        : Math.max(0, Math.min(1, (0.5 - Math.abs(offset)) / 0.29));
      if (root.current) {
        if (!root.current.hasAttribute("data-scrub"))
          root.current.dataset.scrub = "true";
        // Fade over the full first interval, independent of the halfway URL change.
        const t = Math.min(1, point);
        if (t < 1 || root.current.style.getPropertyValue("--space") !== "1")
          root.current.style.setProperty(
            "--space",
            String(t * t * (3 - 2 * t)),
          );
        root.current.style.setProperty("--scroll-fade", String(fade));
        root.current.style.setProperty(
          "--scroll-shift",
          (reduced ? 0 : -offset * 115) + "px",
        );
      }
      if (c.nearest !== nearest) {
        c.nearest = nearest;
        const url = stops[nearest];
        history.replaceState(null, "", url);
        setPath(url);
        update({
          step: at(nearest).step,
          region: -1,
          yaw: 0,
          pitch: 0,
          expanded: false,
        });
      }
      if (track.position !== c.target) c.raf = requestAnimationFrame(paint);
    };
    paintRef.current = paint;
    const scroll = () => {
      if (Math.abs(scrollY - c.expected) < 0.6) return;
      c.trip = null; // Native wheel or touch input takes over at the current position.
      c.expected = scrollY;
      const state = useScene.getState();
      if (state.intro) update({ intro: false, revealing: false });
      c.target = Math.min(lastStop, Math.max(0, scrollY / c.unit));
      track.active = true;
      if (!c.raf) {
        c.previous = performance.now() - 12;
        c.raf = requestAnimationFrame(paint);
      }
    };
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(c.raf);
      removeEventListener("scroll", scroll);
      removeEventListener("resize", resize);
      history.scrollRestoration = restore;
      track.active = false;
    };
  }, [align, setPath]);
  return { root, spacer, align, glide };
}
