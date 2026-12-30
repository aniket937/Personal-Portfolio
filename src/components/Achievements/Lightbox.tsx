import Image from "next/image";
import { useEffect, useRef } from "react";
import s from "./archive.module.css";
export function Lightbox({
  src,
  title,
  close,
}: {
  src: string;
  title: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    img = useRef<HTMLImageElement>(null);
  const points = useRef(new Map<number, number[]>()).current;
  const pos = useRef({ x: 0, y: 0, k: 1 }).current;
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  function transform(
    scale: number,
    dx = 0,
    dy = 0,
    cx = innerWidth / 2,
    cy = innerHeight / 2,
  ) {
    const node = img.current!,
      k = Math.min(6, Math.max(1, scale)),
      ratio = k / pos.k;
    const limit = (v: number, max: number) => Math.min(max, Math.max(-max, v));
    pos.x = limit(
      pos.x * ratio + dx + (cx - innerWidth / 2) * (1 - ratio),
      (node.clientWidth * (k - 1)) / 2,
    );
    pos.y = limit(
      pos.y * ratio + dy + (cy - innerHeight / 2) * (1 - ratio),
      (node.clientHeight * (k - 1)) / 2,
    );
    pos.k = k;
    node.style.transform =
      "translate3d(" + pos.x + "px," + pos.y + "px,0) scale(" + k + ")";
  }
  function measure() {
    const [a, b] = Array.from(points.values());
    return b
      ? [
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.hypot(a[0] - b[0], a[1] - b[1]),
        ]
      : [...a, 1];
  }
  return (
    <dialog
      className={s.preview}
      aria-label={title + " photograph"}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "+" || e.key === "=") transform(pos.k * 1.4);
        if (e.key === "-") transform(pos.k / 1.4);
      }}
    >
      <div
        onWheel={(e) =>
          transform(
            pos.k * Math.exp(-e.deltaY * 0.002),
            0,
            0,
            e.clientX,
            e.clientY,
          )
        }
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          points.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onPointerMove={(e) => {
          if (!points.has(e.pointerId)) return;
          const [x, y, d] = measure();
          points.set(e.pointerId, [e.clientX, e.clientY]);
          const [u, v, len] = measure();
          transform((pos.k * len) / Math.max(1, d), u - x, v - y, x, y);
        }}
        onLostPointerCapture={(e) => points.delete(e.pointerId)}
        onDoubleClick={() => transform(pos.k > 1 ? 1 : 2)}
      >
        <Image
          unoptimized
          ref={img}
          src={src}
          alt={title}
          width={1800}
          height={1200}
          draggable={false}
        />
      </div>
      <section>
        <button aria-label="Zoom out" onClick={() => transform(pos.k / 1.45)}>
          −
        </button>
        <button onClick={() => transform(1)}>Fit</button>
        <button aria-label="Zoom in" onClick={() => transform(pos.k * 1.45)}>
          +
        </button>
        <button aria-label="Close preview" onClick={close}>
          ×
        </button>
      </section>
    </dialog>
  );
}
