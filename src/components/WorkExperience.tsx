import Image from "next/image";
import { useState } from "react";
import { useContent } from "./ContentProvider";
import s from "./workExperience.module.css";

export function WorkExperience() {
  const [current, setCurrent] = useState({ index: 0, photo: 0 });
  const { experience } = useContent();
  if (!experience.length)
    return (
      <section className={s.experience}>
        <h1>Work Experience</h1>
        <p>No entries yet.</p>
      </section>
    );
  const item = experience[current.index];
  const count = item.photos.length;
  function slide(direction: number) {
    setCurrent((last) => ({
      ...last,
      photo: (last.photo + direction + count) % count,
    }));
  }
  return (
    <section className={s.experience} aria-label="Work Experience" data-static>
      <div className={s.selector} role="group" aria-label="Select experience">
        {experience.map((entry, i) => (
          <button
            key={i}
            aria-pressed={current.index === i}
            onClick={() => setCurrent({ index: i, photo: 0 })}
          >
            {entry.tab}
          </button>
        ))}
      </div>
      <div className={s.spread}>
        {count > 0 && (
          <div className={s.pictures}>
            <div className={s.frame}>
              {experience.flatMap((entry, i) =>
                entry.photos.map((file, j) => {
                  const visible = current.index === i && current.photo === j;
                  return (
                    <Image
                      key={i + "-" + j}
                      width={1280}
                      height={960}
                      loading="eager"
                      sizes="(max-width: 760px) 86vw, 42vw"
                      src={file}
                      alt={entry.organisation + " · " + (j + 1)}
                      aria-hidden={!visible}
                      data-active={visible}
                    />
                  );
                }),
              )}
            </div>
            {count > 1 && (
              <div className={s.controls}>
                <button aria-label="Previous photo" onClick={() => slide(-1)}>
                  ←
                </button>
                <span aria-live="polite">
                  {current.photo + 1} / {count}
                </span>
                <button aria-label="Next photo" onClick={() => slide(1)}>
                  →
                </button>
              </div>
            )}
          </div>
        )}
        <div
          style={count ? undefined : { gridColumn: "1/-1", margin: "auto" }}
          className={s.copy}
          key={current.index}
        >
          <small>
            Work Experience　/　{String(current.index + 1).padStart(2, "0")}
          </small>
          <h1>{item.title}</h1>
          <h2>{item.organisation}</h2>
          {item.dates && <div>{item.dates}</div>}
          <p>{item.description}</p>
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer">
              {new URL(item.url).hostname} ↗
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
