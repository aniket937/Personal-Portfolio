import Link from "next/link";
﻿import { useNetworks } from "./useNetworks";
import { useRef, useState } from "react";
import Image from "next/image";
import { useContent } from "./ContentProvider";
import { links } from "../data/sections";
import s from "./landing.module.css";

export function Home({ go }: { go: (path: string) => void }) {
  const { profile, projects, memories, skills } = useContent();
  const card = useRef<HTMLDialogElement>(null);
  const resume = (
    <a href={profile.resume} target="_blank" rel="noreferrer">
      View Resume ↗
    </a>
  );
  return (
    <div className={s.hero}>
      {profile.hero && (
        <Image
          priority
          unoptimized
          className={s.photo}
          width={1536}
          height={1024}
          src={profile.hero}
          alt={profile.name}
        />
      )}
      <div className={s.haze} />
      <button
        className={s.profile}
        aria-haspopup="dialog"
        aria-label="View profile"
        onClick={() => card.current?.showModal()}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.7"
        >
          <path d={links[1][2]} />
        </svg>{" "}
        View profile <b>↗</b>
      </button>
      <div className={s.intro}>
        {profile.available && <div className={s.available}>Open to Work</div>}
        <h1>
          {profile.greeting} <br />
          {profile.name},<br />
          <em>{profile.byline}</em>
        </h1>
      </div>
      <div className={s.pitch}>
        <div className={s.actions}>
          <button onClick={() => go("/contact")}>Let’s Talk ↗</button>
          {resume}
          <Link prefetch={false} className={s.music} href="/music" title="Listening Room" aria-label="Listening Room">♫</Link>
        </div>
      </div>
      <dialog
        className={s.card}
        aria-label="Profile"
        ref={card}
        onClick={(e) => {
          if (e.target === card.current) card.current.close();
        }}
      >
        <div>
          <button
            className={s.close}
            aria-label="Close profile"
            onClick={() => card.current?.close()}
          >
            ×
          </button>
          {profile.available && (
            <small className={s.available}>Open to Work</small>
          )}
          <h2>{profile.name}</h2>
          <div className={s.role}>
            {profile.role} · {profile.city}
          </div>
          <div className={s.columns}>
            {(
              [
                ["Projects", "/work", projects.map((p) => p.name)],
                ["Achievements", "/achievements", memories.map((m) => m.event)],
                ["Skills", "/skills", skills.tools],
              ] as const
            ).map(([label, url, items]) => (
              <section key={label}>
                <button
                  onClick={() => {
                    card.current?.close();
                    go(url);
                  }}
                >
                  {label} ↗
                </button>
                <ul>
                  {items.map((item, i) => (
                    <li key={item}>
                      {item}
                      {label === "Achievements" && (
                        <small>
                          {
                            memories[i].rank
                              .split(" · ")
                              .at(-1)
                              ?.split(" among")[0]
                          }
                        </small>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className={s.actions}>
            <button
              onClick={() => {
                card.current?.close();
                go("/contact");
              }}
            >
              Contact ↗
            </button>
            {resume}
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function SocialDock() {
  const networks = useNetworks();
  const [open, set] = useState(false);
  const globe = useRef<HTMLButtonElement>(null);
  if (!networks.some((n) => n[1])) return null;
  return (
    <div
      className={s.dock}
      data-static
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") set(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") set(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          set(false);
          globe.current?.focus();
        }
      }}
    >
      <button
        aria-label="Social links"
        ref={globe}
        aria-expanded={open}
        onClick={(e) =>
          set(
            e.detail === 0 || !matchMedia("(hover:hover)").matches
              ? !open
              : true,
          )
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4" ry="10" />
          <path d="M2 12h20" />
        </svg>
      </button>
      <div inert={!open}>
        {networks
          .filter((n) => n[1])
          .map(([name, url, color, icon], i) => (
            <a
              key={name}
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label={name}
              style={{ transitionDelay: open ? i * 48 + "ms" : "0ms" }}
            >
              <i style={{ background: color }} />
              <svg viewBox="0 0 24 24" fill="currentColor">
                {icon}
              </svg>
              <small>{name}</small>
            </a>
          ))}
      </div>
    </div>
  );
}
