import { About } from "./About";
import { WorkExperience } from "./WorkExperience";
import { Contact } from "./Contact";
import { useRef, type CSSProperties } from "react";
import { Achievements } from "./Achievements/Archive";
import { ProjectList } from "./Showcase";
import { track } from "../experience/track";
import { skillId } from "../data/skillId";
import { skills } from "../data/skills";
import { useContent } from "./ContentProvider";
import { palette } from "../data/profile";
import { useScene, update } from "../experience/state";
import css from "./site.module.css";
type Go = (path: string) => void;
function Research() {
  const {
    research: { interests, topics: research, intro },
  } = useContent();
  const region = useScene((s) => s.region);
  return (
    <>
      <h1>Exploring Intelligence</h1>
      <p>{intro}</p>
      <div
        className={css.interests}
        onMouseLeave={() => {
          if (!document.activeElement?.closest("." + css.interests))
            update({ region: -1 });
        }}
      >
        {interests.map((name, i) => (
          <button
            key={name}
            style={{ "--tone": palette[i] } as CSSProperties}
            onMouseEnter={() => update({ region: i })}
            onBlur={() => update({ region: -1 })}
            onFocus={() => update({ region: i })}
            onClick={() => update({ region: i })}
            aria-pressed={region === i}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={css.dragHint}>
        Drag the brain to rotate 360° ·{" "}
        <button onClick={() => update({ yaw: 0, pitch: 0, region: -1 })}>
          Front view
        </button>
      </div>
      <h2>Research topics</h2>
      {research.map((name, i) => (
        <p key={i}>{name}</p>
      ))}
    </>
  );
}
export function BrainDrag() {
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  return (
    <div
      className={css.brainDrag}
      onPointerDown={(e) => {
        const { yaw, pitch } = useScene.getState();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          yaw,
          pitch,
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const k = (2 * Math.PI) / e.currentTarget.offsetWidth;
        update({
          yaw: d.yaw + (e.clientX - d.x) * k,
          pitch: d.pitch + (e.clientY - d.y) * k,
        });
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    />
  );
}
function Skills({ go }: { go: Go }) {
  const { skills: tools } = useContent();
  const select = (skill: number) => {
    if (track.active) go("/skills");
    update({ skill });
  };
  const active = useScene((s) => s.skill);
  return (
    <>
      <h1>Technical skills</h1>
      <div className={css.logos}>
        {tools.tools.map((name, position) => {
          const i = skillId(name, position);
          const path =
            skills[i]?.path ??
            "M8 4 0 12l8 8 2-2-6-6 6-6Zm8 0-2 2 6 6-6 6 2 2 8-8Z";
          return (
            <button
              key={name}
              aria-pressed={active === i}
              onClick={() => select(i)}
              onFocus={() => select(i)}
              onMouseEnter={() => select(i)}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="currentColor"
                aria-hidden
              >
                <path d={path} />
              </svg>
              {name}
            </button>
          );
        })}
      </div>
      <p>{tools.focus}</p>
    </>
  );
}
export function Content({
  projectIndex: i,
  index,
  detail,
  go,
}: {
  projectIndex: number;
  index: number;
  detail: boolean;
  go: Go;
}) {
  const { projects } = useContent();
  const details = projects.map((p) => "/work/" + p.slug);
  const n = projects.length;
  const expanded = useScene((s) => s.expanded),
    p = projects[i];

  if (index === 0) return null;
  if (index === 7) return <About go={go} />;
  if (index === 11) return <WorkExperience />;
  if (index === 12) return <Achievements />;
  if ((index === 1 || i >= 0) && !detail) return <ProjectList initial={i} go={go} />;
  if (detail)
    return (
      <article className={css.detail} tabIndex={0}>
        <button onClick={() => go("/work/show/" + p.slug)}>
          ← Back to work
        </button>
        <h1 data-long={p.name.length > 25 || undefined}>{p.name}</h1>
        <small>{p.category}</small>
        <p>{p.overview}</p>
        <div className={css.repo}>
          {p.repo ? (
            <a href={p.repo} target="_blank" rel="noreferrer">
              View Project ↗
            </a>
          ) : (
            <button disabled title="Repository link pending">
              View Project ↗
            </button>
          )}
          {index === 3 || index === 5 ? (
            <button onClick={() => update({ expanded: !expanded })}>
              {expanded
                ? "Restore formation"
                : index === 3
                  ? "Show verification"
                  : "Separate repositories"}
            </button>
          ) : null}
        </div>
        {Object.entries({
          "The problem": p.problem,
          "My contribution": p.role,
          "The solution": p.solution,
          "Technical architecture": p.architecture,
          [index === 4 ? "Recruitment features" : "Technologies"]: p.tools,
        }).map(
          ([name, body]) =>
            body && (
              <div key={name}>
                <h2>{name}</h2>
                <p>{body}</p>
              </div>
            ),
        )}
        {n > 1 && (
          <div className={css.tabs}>
            <button onClick={() => go(details[(i + n - 1) % n])}>
              ← {projects[(i + n - 1) % n].name}
            </button>
            <button onClick={() => go(details[(i + 1) % n])}>
              {projects[(i + 1) % n].name} →
            </button>
          </div>
        )}
      </article>
    );
  if (index === 9) return <Contact go={go} />;
  return (
    <section className={css.panel}>
      {index === 6 ? <Research /> : <Skills go={go} />}
    </section>
  );
}
