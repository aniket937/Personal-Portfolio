"use client";
import { useMemo, useRef, useEffect, useState, useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useContent } from "./ContentProvider";
import { skillId } from "../data/skillId";
import { scene, nav, projectScenes, visuals } from "../data/projects";
import { update, useScene } from "../experience/state";
import { Navigation } from "./Navigation";
import { CursorTrail } from "./CursorTrail";
import { Home, SocialDock } from "./Home";
import { Content, BrainDrag } from "./Content";
import { dissolve } from "./Type";
import { coordinate, stops } from "../experience/track";
import { GitHubActivity } from "./GitHubActivity";
import { useScroll } from "./useScroll";
import css from "./site.module.css";
const CanvasFallback = dynamic(() => import("../experience/CanvasFallback"), {
  ssr: false,
});
const Experience = dynamic(() => import("../experience/Experience"), {
  ssr: false,
  loading: () => null,
});
function finishIntro() {
  update({ intro: false, revealing: false });
}

function LandingIntro() {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const clip = video.current!;
    let disposed = false;
    clip.play().catch(() => {
      if (disposed) return;
      clip.muted = true;
      setMuted(true);
      clip.play().catch(() => {
        if (!disposed) finishIntro();
      });
    });
    return () => {
      disposed = true;
      clip.pause();
    };
  }, []);
  function toggleSound() {
    const clip = video.current!;
    if (clip.muted && clip.currentTime > 1.4) clip.currentTime = 0;
    clip.muted = !clip.muted;
    setMuted(clip.muted);
    if (clip.paused) clip.play().catch(finishIntro);
  }
  return (
    <>
      <video
        ref={video}
        className={css.landingVideo}
        src="/Landing-typed.mp4"
        playsInline
        aria-hidden="true"
        onEnded={finishIntro}
        onError={finishIntro}
      />
      <button className={css.sound} onClick={toggleSound} data-static>
        {muted ? "Play with sound" : "Mute"}
      </button>
      <button className={css.skip} onClick={finishIntro}>
        Skip intro
      </button>
    </>
  );
}

function getStep(path: string) {
  return path === "/about-me" ? -1 : 0;
}
function syncPath(path: string) {
  update({
    step: getStep(path),
    intro: false,
    revealing: false,
    region: -1,
    expanded: false,
    yaw: 0,
    pitch: 0,
  });
}

export default function Portfolio() {
  const { projects, profile, skills } = useContent();
  const gallery = useMemo(
    () => projects.map((p) => "/work/show/" + p.slug),
    [projects],
  );
  const details = projects.map((p) => "/work/" + p.slug);
  const magnet = useRef<{ node: HTMLElement; box: DOMRect } | null>(null);
  const initialPath = usePathname(),
    [path, setPath] = useState(initialPath),
    projectIndex = Math.max(details.indexOf(path), gallery.indexOf(path)),
    index =
      projectIndex < 0
        ? path.startsWith("/work/")
          ? 1
          : scene(path)
        : projectScenes[visuals.indexOf(projects[projectIndex].visual)],
    detail = details.includes(path),
    work = index === 1 || projectIndex >= 0;
  const active = work ? 1 : Math.max(0, index - 4);
  const s = useScene(
    useShallow(
      ({
        ready,
        initialized,
        intro,
        failed,
        lost,
        revealing,
        reduced,
        step,
      }) => ({
        ready,
        initialized,
        intro,
        failed,
        lost,
        revealing,
        reduced,
        step,
      }),
    ),
  );
  const { root, spacer, align, glide } = useScroll(setPath);
  useEffect(() => {
    if (!detail) return;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = before;
    };
  }, [detail]);

  const go = useCallback(
    (url: string) => {
      const current = location.pathname;
      const target = url;
      const state = useScene.getState();
      if (
        !state.intro &&
        !state.reduced &&
        (!current.startsWith("/work/") || current.startsWith("/work/show/")) &&
        target !== "/contact" &&
        stops.includes(target)
      ) {
        // Keep the departure in browser history while scrolling updates the new entry.
        if (target !== current) history.pushState(null, "", location.href);
        glide(target);
        return;
      }
      if (url !== location.pathname) {
        if (!useScene.getState().reduced) dissolve();
        history.pushState(null, "", url);
      }
      align(url);
      setPath(url);
      syncPath(url);
    },
    [align, glide, setPath],
  );
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () =>
      update({
        reduced: preference.matches,
        ...(preference.matches ? { intro: false, revealing: false } : {}),
      });
    const back = () => {
      align(location.pathname);
      setPath(location.pathname);
      syncPath(location.pathname);
    };
    const option = new URLSearchParams(location.search).get("intro");
    const intro =
      (profile.showIntro || option === "1") &&
      location.pathname === "/" &&
      option !== "0" &&
      !preference.matches;
    // Fetch the portfolio renderer during the opening without starting a second render loop.
    if (intro) void import("../experience/Experience").catch(() => {});
    update({
      initialized: true,
      skill: skills.tools.length ? skillId(skills.tools[0], 0) : -1,
      intro,
      reduced: preference.matches,
      step: getStep(location.pathname),
    });
    preference.addEventListener("change", reduce);
    addEventListener("popstate", back);
    const timeout = setTimeout(() => {
      if (!useScene.getState().ready) update({ failed: true, intro: false });
    }, 15000);
    return () => {
      removeEventListener("popstate", back);
      preference.removeEventListener("change", reduce);
      clearTimeout(timeout);
    };
  }, [align, profile.showIntro, skills]);
  const step = useCallback(
    (dir: number) => {
      if (useScene.getState().intro) {
        update({ intro: false, revealing: false });
        return;
      }
      if (detail) {
        go(gallery[projectIndex]);
        return;
      }
      go(stops[(coordinate(path) + dir + stops.length) % stops.length]);
    },
    [detail, gallery, projectIndex, go, path],
  );

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open],[data-memory-open=true]"))
        return;
      if (e.key === "Escape") {
        if (detail) go(gallery[projectIndex]);
        update({ intro: false, revealing: false });
        return;
      }
      if (
        detail ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.repeat
      )
        return;
      if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
        e.preventDefault();
        step(["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1);
      }
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [detail, gallery, projectIndex, go, step]);
  const summary =
    projects[projectIndex]?.overview ||
    [
      "",
      "Selected projects from 2024 to 2026.",
      "",
      "",
      "",
      "",
      "Computer vision, language and geospatial AI.",
      "About Aniket",
      "Select a tool to explore its particle logo.",
      profile.city,
      "GitHub contributions",
    ][index] ||
    profile.role;
  const fallback = s.failed || s.lost;
  const visibleReady = s.ready || fallback || (s.initialized && index === 0);
  return (
    <>
      <div aria-hidden ref={spacer} className={css.runway} />
      <main
        ref={root}
        className={css.site}
        data-portrait={index === 0}
        data-intro={s.intro}
        data-revealing={s.revealing}
        data-ready={visibleReady}
        data-context-lost={s.lost}
        data-archive={index === 12}
        data-side={detail || index >= 6}
        onPointerMove={(e) => {
          const el = (e.target as HTMLElement).closest("button");
          if (
            el &&
            !el.closest("nav,[data-calendar],[data-static]") &&
            !s.reduced &&
            e.pointerType === "mouse"
          ) {
            if (magnet.current?.node !== el)
              magnet.current = { node: el, box: el.getBoundingClientRect() };
            const { box } = magnet.current;
            el.style.translate =
              ((e.clientX - box.left) / box.width - 0.5) * 8 +
              "px " +
              ((e.clientY - box.top) / box.height - 0.5) * 6 +
              "px";
          }
        }}
        onPointerOut={(e) => {
          const el = (e.target as HTMLElement).closest("button");
          if (
            el &&
            !(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))
          ) {
            el.style.translate = "";
            magnet.current = null;
          }
        }}
      >
        <div className={css.sky} aria-hidden="true">
          <div className={css.stars}>
            {Array.from({ length: 20 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37 + 13) % 97) + "%",
                  top: ((i * i * 3 + i * 19 + 7) % 97) + "%",
                  animationDelay: -i * 1.73 + "s",
                  animationDuration: 3.6 + (i % 5) * 0.83 + "s",
                }}
              />
            ))}
          </div>
        </div>
        <div
          aria-hidden
          className={css.stage}
          data-empty={
            index === 7 || index === 11 || index === 10 || (work && !detail)
          }
        >
          {s.initialized && !s.intro && !s.failed && (
            <Experience index={work && !detail ? 1 : index} detail={detail} />
          )}
          {index === 6 ? (
            <BrainDrag />
          ) : (
            index !== 0 &&
            index !== 9 &&
            index !== 12 &&
            index !== 11 &&
            index !== 10 &&
            !s.reduced &&
            !s.intro && (
              <div
                className={css.touchPortrait}
                data-offset={detail || index >= 6}
                data-home="false"
              />
            )
          )}
        </div>
        {fallback &&
        index !== 11 &&
        (!work || detail) &&
        index > 0 &&
        index !== 10 &&
        path !== "/about-me" ? (
          <CanvasFallback index={index} detail={detail} />
        ) : (
          fallback &&
          index !== 11 &&
          !work &&
          index !== 10 &&
          index !== 0 &&
          index !== 7 && (
            <div className={css.fallback}>
              {projects[projectIndex]?.name || nav[active]}
            </div>
          )
        )}
        {s.initialized && !s.intro && <CursorTrail />}

        {s.initialized && !s.intro && !visibleReady && (
          <div className={css.loading} role="status">
            {profile.name}
          </div>
        )}
        {s.intro && <LandingIntro />}
        <div className={css.ui} inert={s.intro}>
          <Navigation path={path} go={go} />
          {index === 0 && <Home go={go} />}
          <SocialDock />
          <div key={path} className={css.page} aria-live="polite">
            {index === 10 ? (
              <GitHubActivity />
            ) : (
              <Content
                projectIndex={projectIndex}
                index={index}
                detail={detail}
                go={go}
              />
            )}
          </div>
          {index >= 6 && index < 10 && index !== 7 && (
            <footer key={summary} data-ink>
              {summary}
            </footer>
          )}
        </div>
      </main>
    </>
  );
}
