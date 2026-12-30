import Image from "next/image";
import { useContent } from "./ContentProvider";
import s from "./about.module.css";

export function About({ go }: { go: (path: string) => void }) {
  const { profile, about } = useContent();
  const [first, ...rest] = profile.name.split(" ");
  return (
    <section className={s.about} aria-label="About me" data-static>
      <div className={s.layout} data-about-card="" data-photo={!!about.photo}>
        <div className={s.identity}>
          <div className={s.meta}>
            About me <span>·</span> {profile.city}
          </div>
          <h1>
            {first} <em>{rest.join(" ")}</em>
          </h1>
          <div className={s.role}>{profile.role}</div>
          {profile.available && <div className={s.status}>Open to work</div>}
        </div>
        <div className={s.story}>
          {about.lead && <p>{about.lead}</p>}
          {(about.current || about.position) && (
            <div>
              <small>Currently</small>
              {about.position && (
                <button type="button" onClick={() => go("/work-experience")}>
                  {about.position} ↗
                </button>
              )}
              {about.current && <p>{about.current}</p>}
            </div>
          )}
          {about.highlight && <p>{about.highlight}</p>}
          <div className={s.study}>
            <strong>{about.education}</strong> <span>{about.school}</span>
          </div>
        </div>
        <div className={s.actions}>
          <button type="button" onClick={() => go("/contact")}>
            Let’s talk ↗
          </button>
          <a href={profile.resume} target="_blank" rel="noreferrer">
            View résumé ↗
          </a>
        </div>
        {about.photo && (
          <div className={s.photo}>
            <Image
              src={about.photo}
              alt={profile.name}
              fill
              sizes="(max-width: 700px) 36vw, (max-width: 1200px) 39vw, 490px"
              unoptimized={about.photo.startsWith("/media/")}
            />
          </div>
        )}
      </div>
    </section>
  );
}
