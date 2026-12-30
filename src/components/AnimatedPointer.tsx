import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import cursor from "../../public/icons8-cursor.json";
import css from "./site.module.css";

export function AnimatedPointer() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = container.current!;
    const site = element.closest("main")!;
    const allowed = matchMedia(
      "(any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
    );
    let animation: AnimationItem | undefined;
    let disposed = false;
    let ready = false;
    let loading = false;
    function hide() {
      site.removeAttribute("data-custom-pointer");
      element.style.visibility = "hidden";
    }
    async function load() {
      if (!allowed.matches || loading || animation) return;
      loading = true;
      try {
        const { default: lottie } =
          await import("lottie-web/build/player/lottie_light");
        if (disposed) return;
        animation = lottie.loadAnimation({
          container: element,
          renderer: "svg",
          autoplay: false,
          loop: false,
          animationData: structuredClone(cursor),
          rendererSettings: { focusable: false },
        });
        animation.addEventListener("DOMLoaded", () => {
          ready = true;
        });
        animation.addEventListener("error", () => {
          ready = false;
          hide();
        });
        animation.addEventListener("complete", () =>
          animation?.goToAndStop(0, true),
        );
      } catch {
        hide();
      } finally {
        loading = false;
      }
    }
    function move(e: PointerEvent) {
      if (
        !ready ||
        !allowed.matches ||
        e.pointerType !== "mouse" ||
        !(e.target instanceof Element) ||
        !site.contains(e.target) ||
        e.target.closest("input,textarea,select,[contenteditable=true]")
      )
        return hide();
      // The tip is at (16,10) in the supplied 48px composition.
      element.style.transform =
        "translate3d(" +
        e.clientX +
        "px," +
        e.clientY +
        "px,0) translate(-33.333%,-20.833%)";
      if (element.style.visibility !== "visible") {
        element.style.visibility = "visible";
        site.setAttribute("data-custom-pointer", "");
      }
      if (e.type === "pointerdown" && e.button === 0)
        animation?.goToAndPlay(0, true);
    }
    function preference() {
      hide();
      void load();
    }
    void load();
    allowed.addEventListener("change", preference);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("blur", hide);
    document.addEventListener("pointerleave", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      disposed = true;
      allowed.removeEventListener("change", preference);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("blur", hide);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("visibilitychange", hide);
      hide();
      animation?.destroy();
    };
  }, []);
  return <div aria-hidden="true" className={css.pointer} ref={container} />;
}
