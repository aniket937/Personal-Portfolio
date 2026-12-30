import { useLayoutEffect, useRef } from "react";

import { links } from "../data/sections";
export function Navigation({
  path,
  go,
}: {
  path: string;
  go: (url: string) => void;
}) {
  const current = path.startsWith("/work/") ? "/work" : path;
  const bar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = bar.current!;
    const active = el.querySelector<HTMLElement>("[aria-current]");
    if (!active) {
      el.style.removeProperty("--selected");
      return;
    }
    const measure = () => {
      const box = active.getBoundingClientRect();
      el.style.setProperty(
        "--left",
        box.left - el.getBoundingClientRect().left + "px",
      );
      el.style.setProperty("--width", box.width + "px");
      el.style.setProperty("--selected", "1");
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const item of el.children) observer.observe(item);
    return () => observer.disconnect();
  }, [current]);
  return (
    <nav ref={bar} aria-label="Portfolio">
      {links.map(([label, url, d]) => {
        const github = url === "/github";
        const content = (
          <>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              aria-hidden="true"
              stroke={github ? "none" : "currentColor"}
              fill={github ? "currentColor" : "none"}
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={d} />
            </svg>
            <small>
              <span>{label}</span>
            </small>
          </>
        );
        return (
          <button
            key={label}
            aria-label={label}
            aria-current={current === url ? "page" : undefined}
            onClick={() => go(url)}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}
