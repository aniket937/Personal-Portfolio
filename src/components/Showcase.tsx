import { useState } from "react";
import { useContent } from "./ContentProvider";
import s from "./showcase.module.css";

export function ProjectList({
  initial,
  go,
}: {
  initial: number;
  go: (url: string) => void;
}) {
  const { projects } = useContent();
  const [active, set] = useState(initial);
  return (
    <section className={s.list} data-static>
      <h1>
        Explore My <em>Projects</em>
      </h1>
      <div>
        {!projects.length && <p>No projects to show yet.</p>}
        {projects.map((p, i) => (
          <div
            key={p.slug}
            className={s.item}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") set(i);
            }}
          >
            <button
              aria-expanded={active === i}
              aria-controls={p.slug}
              onFocus={() => set(i)}
              onClick={() => set(i)}
            >
              {p.name} – {p.brief}
              <b aria-hidden>{active === i ? "−" : "+"}</b>
            </button>
            <div id={p.slug} aria-hidden={active !== i} inert={active !== i}>
              <div>
                <p>{p.overview}</p>
                <button onClick={() => go("/work/" + p.slug)}>
                  Know More ↗
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
