import { useForensicPhoto } from "./useForensicPhoto";
import { contactFrame } from "./contactFrame";
import { useEffect, useRef } from "react";
import { formation, useScene } from "./state";
import { generate } from "../formations/geometry";
import { palette } from "../data/profile";

// Keep the same authored formations when the browser cannot create a WebGL context.
export default function CanvasFallback({
  index,
  detail,
}: {
  index: number;
  detail: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const kind = useScene((s) => formation(index, s));
  const face = useForensicPhoto(kind === 14);
  const step = useScene((s) => s.step);
  const previous = useRef<ReturnType<typeof generate> | null>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (kind === 14 && !face) return;
    const count = kind === 14 ? 20000 : 9500;
    const shape = generate(count, kind, kind === 14 ? face : null, step);
    const old =
      previous.current?.xyz.length === shape.xyz.length
        ? previous.current
        : shape;
    previous.current = shape;
    const side = detail || index >= 6;
    let frame = 0,
      then = 0;
    const begin = performance.now();
    const draw = (now: number) => {
      const s = useScene.getState();
      if (!s.reduced) frame = requestAnimationFrame(draw);
      if (!s.reduced && now - then < 32) return;
      then = now;
      const w = innerWidth,
        h = innerHeight,
        mobile = w <= 760;
      const contact = contactFrame(w, h);
      const scale =
        index === 9
          ? contact.scale
          : index === 12
            ? w / h < 0.86
              ? Math.min(h * 0.16, w * 0.345)
              : Math.min(h * 0.34, w * 0.245)
            : Math.min(
                w * (mobile ? 0.42 : side ? 0.16 : 0.23),
                h * (mobile && side ? 0.245 : 0.5),
              );
      const cx =
          index === 9
            ? contact.x
            : w *
              (mobile
                ? 0.5
                : detail
                  ? 0.26
                  : index === 12
                    ? 0.5
                    : side
                      ? 0.447
                      : 0.523),
        cy =
          index === 9
            ? contact.y
            : h * (index === 12 ? 0.55 : mobile && side ? 0.33 : 0.5);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const t = s.reduced ? 0 : now * 0.001;
      const f = s.reduced ? 1 : Math.min(1, (now - begin) / 1050);
      const blend = f * f * (3 - 2 * f);
      const drift = Math.sin(blend * Math.PI) * 0.19;
      const angle =
        kind === 6
          ? -s.yaw
          : kind === 2 || kind === 3
            ? 0.51
            : 0.13 * Math.sin(t * 0.65);
      const pitch =
        kind === 10
          ? 0.14
          : kind === 6
            ? s.pitch
            : kind === 2 || kind === 3
              ? 0.59
              : 0;
      const a = Math.cos(angle),
        b = Math.sin(angle),
        c = Math.cos(pitch),
        d = Math.sin(pitch);
      const scan = Math.sin(t * 0.84) * 0.72;
      for (let i = 0; i < count; i++) {
        const j = i * 3,
          k = i * 4,
          tag = shape.data[k + 1],
          phase = shape.data[k + 2];
        let x = old.xyz[j] * (1 - blend) + shape.xyz[j] * blend;
        let y = old.xyz[j + 1] * (1 - blend) + shape.xyz[j + 1] * blend;
        let z = old.xyz[j + 2] * (1 - blend) + shape.xyz[j + 2] * blend;
        if (kind === 2 && tag === 5) x = scan;
        if (kind === 3 && tag > 0) {
          x += scan;
          y += 0.48;
          z += Math.cos(t * 0.84) * 0.34;
        }
        if (kind === 5 && s.expanded) y += Math.sign(y) * 0.12;
        const u = x * a - z * b,
          v = y * c - (x * b + z * a) * d;
        const light =
          kind === 6 ? tag === s.region + 1 : kind === 3 ? x < scan : tag > 0;
        ctx.fillStyle =
          kind === 10
            ? light
              ? "#deeeff"
              : "#91bff5"
            : light
              ? kind === 6
                ? palette[s.region] || "#edf5ff"
                : tag === 2 && kind === 7
                  ? "#ffbd70"
                  : "#80dca3"
              : "#edf5ff";
        const wave = kind === 7 ? phase : kind === 4 || kind === 5 ? y : 0;
        ctx.globalAlpha = Math.min(
          1,
          shape.data[k] * (0.8 + 0.18 * Math.cos(wave * 9 - t * 2)) + 0.04,
        );
        if (kind === 14) {
          const scanned = Math.abs(y - 0.81 * Math.sin(t * 1.35)) < 0.045;
          ctx.fillStyle = scanned
            ? "#42ffdb"
            : tag > 0.55
              ? "#e5f7ff"
              : "#80baff";
          if (scanned) ctx.globalAlpha = Math.min(1, shape.data[k] * 1.6);
        }
        const size = mobile ? 1 : 1.35;
        ctx.fillRect(
          cx + scale * (u + drift * Math.sin(i * 17)) + 0.9 * Math.sin(t + i),
          cy -
            scale * (v + drift * Math.cos(i * 7)) +
            0.8 * Math.cos(t + i * 3),
          size,
          size,
        );
      }
    };
    const render = () => {
      cancelAnimationFrame(frame);
      then = 0;
      draw(performance.now());
    };
    render();
    window.addEventListener("resize", render);
    const unsub = useScene.subscribe(render);
    return () => {
      cancelAnimationFrame(frame);
      unsub();
      window.removeEventListener("resize", render);
    };
  }, [index, kind, step, detail, face]);
  return (
    <canvas
      data-fallback=""
      ref={ref}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
