"use client";
import { useForensicPhoto } from "./useForensicPhoto";
import { contactFrame } from "./contactFrame";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { ArchiveDust } from "./ArchiveDust";
import { view } from "../components/Achievements/view";
import { useEffect, useMemo, useRef, Component, ReactNode } from "react";
import * as T from "three";
import gsap from "gsap";
import { useScene, update, formation } from "./state";

import { palette } from "../data/profile";
import { Brush, dustSimulation } from "./Dust";
import { track } from "./track";
import { Scrubber } from "./Scrubber";
import { vertex, fragment } from "./shaders";
type Props = { index: number; detail: boolean };
function engine(count: number) {
  const geometry = new T.BufferGeometry();
  geometry.setDrawRange(0, count > 10500 ? 28000 : count);
  const seeds = Float32Array.from({ length: count * 4 }, () => Math.random());
  geometry.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  for (const name of ["position", "target", "startData", "endData"]) {
    const size = name.endsWith("Data") ? 4 : 3;
    geometry.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array(count * size), size),
    );
  }
  const uniforms = {
    offsets: { value: null as T.Texture | null },
    lowBits: { value: null as T.Texture | null },
    usePacked: { value: false },
    simActive: { value: false },
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uPixelRatio: { value: 1 },
    uScrollProgress: { value: 0 },

    uNoiseStrength: { value: 1 },
    sourceId: { value: -2 },
    targetId: { value: -2 },
    region: { value: -1 },
    splitAmount: { value: 0 },
    brainRotation: { value: new T.Vector2() },
    regionColor: { value: new T.Vector3() },
    pointScale: { value: 1 },

    uResolution: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
  });
  const cloud = new T.Points(geometry, material);
  cloud.frustumCulled = false;
  return { cloud, geometry, uniforms, material, count };
}
function Pool({ index, detail }: Props) {
  const { gl, size, setDpr, scene, get } = useThree();
  const system = useMemo(
    () => engine(window.innerWidth < 740 ? 10500 : 32000),
    [],
  );
  const systemRef = useRef(system);
  const inputRef = useRef({
    brush: new Brush(),
    scrub: new Scrubber(),
    dust: null as ReturnType<typeof dustSimulation> | null,
    pos: new T.Vector2(-4, -4),

    last: -500,
    drawn: true,
    frames: 0,
    elapsed: 0,
    drawGoal: 0,

    photo: null as HTMLImageElement | null,
    loaded: false,

    lastKey: "",
  });
  const face = useForensicPhoto(index === 13);
  const ready = useScene((s) => s.ready),
    step = useScene((s) => s.step),
    skill = useScene((s) => s.skill),
    expanded = useScene((s) => s.expanded),
    intro = useScene((s) => s.intro);
  const tween = useRef<gsap.core.Timeline | null>(null);
  useEffect(() => {
    const input = inputRef.current;
    const { geometry, uniforms: u, material } = systemRef.current;
    const dust = (input.dust = dustSimulation(gl, systemRef.current.count, u));
    // Start both shader programs before the first pointer stroke or scroll.
    const prepare = window.setTimeout(() => {
      if (live)
        void Promise.all([
          dust.prepare(),
          gl.compileAsync(scene, get().camera),
        ]).catch(() => {
          /* WebGL handles lazy compilation on draw. */
        });
    }, 100);
    const brush = input.brush;
    u.usePacked.value = dust.packed;
    let live = true;
    let cancelWarm: (() => void) | undefined;
    const init = async () => {
      await document.fonts.ready;
      if (!live) return;
      input.loaded = true;
      cancelWarm = input.scrub.warm(systemRef.current.count, null);
      update({ ready: true });
    };
    void init();
    const move = (e: PointerEvent) => {
      if (!systemRef.current.cloud.visible) return;
      brush.push(e);
      const x = (e.clientX / innerWidth) * 2 - 1,
        y = 1 - (e.clientY / innerHeight) * 2;
      input.pos.set(x, y);
      input.last = performance.now();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      update({ lost: true });
    };
    const restored = () => {
      dust.reset();
      brush.release();
      update({ lost: false });
      material.needsUpdate = true;
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    gl.domElement.addEventListener("webglcontextrestored", restored);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    window.addEventListener("pointerup", brush.up);
    window.addEventListener("pointercancel", brush.release);
    document.addEventListener("pointerleave", brush.release);
    window.addEventListener("blur", brush.release);
    window.addEventListener("resize", brush.release);
    document.addEventListener("visibilitychange", brush.release);
    return () => {
      live = false;
      clearTimeout(prepare);
      cancelWarm?.();
      window.removeEventListener("pointerup", brush.up);
      window.removeEventListener("pointercancel", brush.release);
      document.removeEventListener("pointerleave", brush.release);
      window.removeEventListener("blur", brush.release);
      window.removeEventListener("resize", brush.release);
      document.removeEventListener("visibilitychange", brush.release);
      dust.dispose();
      input.dust = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      gsap.killTweensOf(u.uProgress);
      gl.domElement.removeEventListener("webglcontextlost", lost);
      gl.domElement.removeEventListener("webglcontextrestored", restored);
      geometry.dispose();
      material.dispose();
      tween.current?.kill();
    };
  }, [gl, scene, get]);
  useEffect(() => {
    const input = inputRef.current;
    const { geometry, uniforms: u, count } = systemRef.current;
    if (!ready || !input.loaded) return;
    const state = useScene.getState();
    if (track.active && !intro) return;
    if (input.scrub.engaged) {
      input.scrub.release();
      input.lastKey = "";
      // A direct link takes over from the nearer endpoint of the current pair.
      if (u.uProgress.value < 0.5) {
        for (const [a, b] of [
          ["position", "target"],
          ["startData", "endData"],
        ]) {
          const old = geometry.getAttribute(a);
          geometry.setAttribute(a, geometry.getAttribute(b));
          geometry.setAttribute(b, old);
        }
        const oldId = u.sourceId.value;
        u.sourceId.value = u.targetId.value;
        u.targetId.value = oldId;
        u.uProgress.value = 1 - u.uProgress.value;
      }
      if (u.uProgress.value < 1)
        gsap.to(u.uProgress, { value: 1, duration: 0.42, ease: "power2.out" });
    }
    const kind = formation(index, state);
    if (kind === 14 && !face) return;
    const key = [kind, kind === 7 ? step : ""].join("/");
    if (key === input.lastKey) return;
    const makeTarget = (id: number) =>
      input.scrub.target(count, id, id === 14 ? face : input.photo, step);
    const morph = (id: number, duration: number, target = makeTarget(id)) => {
      const updateBuffer = (from: string, to: string, data: Float32Array) => {
        const a = geometry.getAttribute(from),
          b = geometry.getAttribute(to);
        a.array.set(b.array);
        a.needsUpdate = true;
        b.array.set(data);
        b.needsUpdate = true;
      };
      updateBuffer("position", "target", target.xyz);
      updateBuffer("startData", "endData", target.data);
      u.sourceId.value = u.targetId.value;
      u.targetId.value = id;
      u.uProgress.value = duration ? 0 : 1;
      if (duration)
        gsap.fromTo(
          u.uProgress,
          { value: 0 },
          { value: 1, duration, ease: "none", overwrite: true },
        );
    };
    const timeline = gsap.timeline();
    tween.current = timeline;
    input.lastKey = key;
    const wait = () => {
      if (
        !state.reduced &&
        u.uProgress.value < 0.999 &&
        u.targetId.value !== -2
      ) {
        gsap.getTweensOf(u.uProgress).forEach((t) => t.timeScale(4));
        timeline.call(wait, [], timeline.time() + 0.045);
      } else {
        gsap.killTweensOf(u.uProgress);
        morph(
          kind,
          state.reduced || (kind === -2 && u.targetId.value === -2)
            ? 0
            : u.targetId.value === -2
              ? 0.45
              : kind === 7 && u.targetId.value === 7
                ? 0.68
                : 1.45,
        );
      }
    };
    wait();
    return () => {
      timeline.kill();
    };
  }, [index, step, skill, expanded, intro, ready, face]);
  useFrame(({ scene, camera }, dt) => {
    const input = inputRef.current;
    const { geometry, cloud, uniforms: u, count } = systemRef.current;
    const s = useScene.getState(),
      mobile = size.width <= 760;
    const damp = (x: number, y: number, k = 6) =>
      T.MathUtils.damp(x, y, s.reduced ? 10000 : k, dt);
    const { width: w, height: h } = size;
    if (!s.reduced) u.uTime.value += Math.min(dt, 0.05);
    const time = u.uTime.value;
    const scrub = input.scrub;
    const scrolling = track.active && !s.intro && input.loaded && s.ready;
    u.uScrollProgress.value = scrolling ? 1 : 0;
    if (scrolling) {
      if (!scrub.engaged) {
        tween.current?.kill();
        gsap.killTweensOf(u.uProgress);

        input.lastKey = "";
      }
      scrub.apply(s, input.photo, geometry, u);
    } else if (scrub.engaged) {
      // Reselecting an already active navigation item leaves its route unchanged.
      u.uProgress.value = damp(
        u.uProgress.value,
        u.uProgress.value < 0.5 ? 0 : 1,
        12,
      );
    }
    cloud.visible = !(
      (u.sourceId.value === -2 && u.uProgress.value === 0) ||
      (u.targetId.value === -2 && u.uProgress.value === 1) ||
      (u.sourceId.value === -2 && u.targetId.value === -2)
    );
    // Home and GitHub have no settled object. Clear once and skip the GPU passes.
    if (!cloud.visible) {
      if (input.drawn) {
        gl.clear();
        input.drawn = false;
        input.brush.release();
        input.dust?.reset();
      }
      if (index === 12) gl.render(scene, camera);
      return;
    }
    input.drawn = true;
    const age = Math.min(1, (performance.now() - input.last) / 870);
    const focus = s.reduced
      ? 0
      : Math.cos(3.9 * age) * Math.exp(-age * 3.1) * (1 - age);
    u.uResolution.value.set(w, h);
    u.uPixelRatio.value = gl.getPixelRatio();
    u.uNoiseStrength.value = s.reduced ? 0 : 1;
    u.region.value = s.region + 1;
    u.splitAmount.value = damp(u.splitAmount.value, Number(s.expanded));
    u.brainRotation.value.x = damp(u.brainRotation.value.x, s.yaw, 16);
    u.brainRotation.value.y = damp(u.brainRotation.value.y, s.pitch, 16);
    if (s.region >= 0) {
      const hex = parseInt(palette[s.region].slice(1), 16);
      u.regionColor.value
        .set(hex >> 16, (hex >> 8) & 255, hex & 255)
        .multiplyScalar(1 / 255);
    }
    function frame(i: number, detailView: boolean) {
      if (i === 9) {
        const { x, y, scale } = contactFrame(w, h);
        return [(scale * 2) / h, ((x - w / 2) * 2) / h, 1 - (y * 2) / h];
      }
      if (i === 12) {
        const compact = w / h < 0.86;
        return [
          (compact
            ? Math.min(0.32, (w / h) * 0.69)
            : Math.min(0.68, (w / h) * 0.49)) * (view.focused ? 0.71 : 1),
          0,
          compact ? -0.106 : -0.09,
        ];
      }
      if (i === 7 && !mobile) {
        return [Math.min(0.86, (w / h) * 0.43), (-0.45 * w) / h, 0];
      }
      const offset = detailView || i >= 6;
      const f = mobile
        ? Math.min((w / h) * (i === 0 ? 1.02 : 0.84), offset ? 0.49 : 0.72)
        : Math.min(
            1,
            detailView
              ? (w / h) * 0.43
              : offset
                ? (w / h) * 0.32
                : (w / h) * (i === 0 ? 0.85 : 0.46),
          );
      const settledScale = mobile ? Math.min(0.88, (w / h) * 1.51) : f * 0.94;
      const faceMix = s.intro
        ? u.targetId.value === 0
          ? T.MathUtils.smoothstep(u.uProgress.value, 0, 1)
          : 0
        : 1;
      return [
        i === 0
          ? T.MathUtils.lerp(f, settledScale, faceMix)
          : i === 6
            ? f * (mobile ? 1.12 : 1.26)
            : f,
        mobile
          ? 0
          : ((detailView
              ? -0.48
              : offset
                ? -0.105
                : i >= 1 && i <= 5
                  ? 0.045
                  : 0) *
              w) /
            h,
        mobile ? (offset ? 0.34 : i >= 2 && i <= 5 ? 0.1 : 0) : 0,
      ];
    }
    const start = frame(scrolling ? scrub.from : index, detail);
    const finish = scrolling ? frame(scrub.to, false) : start;
    const blend = (k: number) =>
      T.MathUtils.lerp(start[k], finish[k], scrolling ? scrub.mix : 0);
    const scale = blend(0);
    const rate = scrolling ? 22 : 6;
    cloud.scale.setScalar(damp(cloud.scale.x, scale, rate));
    cloud.position.x = damp(cloud.position.x, blend(1), rate);
    cloud.position.y = damp(cloud.position.y, blend(2), rate);
    const portrait =
      u.targetId.value === 0 ||
      (u.sourceId.value === 0 && u.uProgress.value < 1);
    const sim = input.dust;
    u.simActive.value = false;
    if (sim && cloud.visible && s.ready && !s.reduced && !s.lost) {
      const maps = sim.step(input.brush, w, h, cloud, time, dt, geometry);
      if (maps) {
        u.offsets.value = maps[0];
        u.lowBits.value = maps[2] ?? maps[0];
        u.simActive.value = true;
      }
    } else {
      input.brush.release();
      sim?.reset();
    }
    const rot = s.reduced || portrait || index === 6 ? 0 : 1;
    cloud.rotation.y = damp(
      cloud.rotation.y,
      rot *
        (Math.sin(time * 0.52) * 0.058 +
          T.MathUtils.clamp(input.pos.x, -1, 1) * 0.105 * focus),
    );
    cloud.rotation.x = damp(
      cloud.rotation.x,
      (index === 12 ? 0.14 : 0) -
        rot * T.MathUtils.clamp(input.pos.y, -1, 1) * 0.062 * focus,
    );
    u.pointScale.value =
      Math.max(0.91, Math.min(2.3, (h * scale) / 525)) *
      Math.sqrt(57000 / geometry.drawRange.count);

    const budget = mobile ? Math.min(10500, count) : count;
    if (!input.drawGoal) input.drawGoal = geometry.drawRange.count;
    input.drawGoal = Math.min(input.drawGoal, budget);
    if (++input.frames >= 45) {
      const avg = input.elapsed / input.frames;
      if (avg > 0.022) {
        input.drawGoal = Math.min(
          budget,
          Math.max(mobile ? 7500 : 18000, Math.floor(input.drawGoal * 0.76)),
        );
        if (gl.getPixelRatio() > 1)
          setDpr(Math.max(1, gl.getPixelRatio() - 0.25));
      } else if (avg < 0.018) {
        input.drawGoal = Math.min(budget, input.drawGoal + 1500);
      }
      input.elapsed = 0;
      input.frames = 0;
    }
    // Only change the visible prefix. Hidden particles continue integrating.
    const change = input.drawGoal - geometry.drawRange.count;
    if (change) {
      const limit = Math.ceil(Math.min(0.05, dt) * 5000);
      geometry.setDrawRange(
        0,
        Math.min(
          budget,
          geometry.drawRange.count + T.MathUtils.clamp(change, -limit, limit),
        ),
      );
    }
    input.elapsed += Math.min(dt, 0.1);
    gl.render(scene, camera);
  }, 1);
  return (
    <>
      <primitive object={system.cloud} />
      {index === 12 && <ArchiveDust />}
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch(error: Error) {
    console.error(error);
    update({ failed: true });
  }
  render() {
    return this.state.bad ? null : this.props.children;
  }
}
export default function Experience(props: Props) {
  const width = window.innerWidth;
  const supported = useMemo(() => {
    const ctx = document.createElement("canvas").getContext("webgl2");
    ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!ctx;
  }, []);
  if (!supported) return <Failure />;
  return (
    <Boundary>
      <Canvas
        dpr={[1, width < 760 ? 1.5 : 1.4]}
        gl={{ alpha: true, antialias: false }}
      >
        <PerspectiveCamera makeDefault fov={40} position={[0, 0, 2.74748]} />
        <Pool {...props} />
      </Canvas>
    </Boundary>
  );
}
function Failure() {
  useEffect(() => {
    update({ failed: true });
  }, []);
  return null;
}
