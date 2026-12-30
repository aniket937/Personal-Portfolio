import * as T from "three";
import { generate } from "../formations/geometry";
import { useScene, formation, type Settings } from "./state";
import { at, track, lastStop, fraction } from "./track";

type Shape = ReturnType<typeof generate>;
type Uniforms = {
  sourceId: { value: number };
  targetId: { value: number };
  uProgress: { value: number };
};
export class Scrubber {
  private cache = new Map<string, Shape>();
  private pair = "";
  // Build nearby shapes first. target() still works before the worker finishes.
  warm(count: number, photo: HTMLImageElement | null) {
    if (
      typeof Worker === "undefined" ||
      typeof OffscreenCanvas === "undefined" ||
      typeof createImageBitmap === "undefined"
    )
      return;
    let disposed = false;
    let worker: Worker | undefined;
    const prepare = async () => {
      const bitmap = photo ? await createImageBitmap(photo) : null;
      if (disposed) {
        bitmap?.close();
        return;
      }
      const state = useScene.getState();
      const origin = Math.round(track.position);
      const targets = new Map<string, [number, number]>();
      for (const stop of Array.from({ length: lastStop + 1 }, (_, i) => i).sort(
        (a, b) => Math.abs(a - origin) - Math.abs(b - origin),
      )) {
        const { id, step } = this.describe(stop, state);
        const n = id === 7 ? step : 0;
        if (!this.cache.has(id + ":" + n)) targets.set(id + ":" + n, [id, n]);
      }
      for (const id of [2, 3, 4, 5, 13]) targets.set(id + ":0", [id, 0]);
      worker = new Worker(new URL("./formations.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: { data: Shape & { key: string } }) => {
        if (!disposed && !this.cache.has(data.key))
          this.cache.set(data.key, { xyz: data.xyz, data: data.data });
      };
      worker.postMessage(
        { count, photo: bitmap, targets: Array.from(targets.values()) },
        bitmap ? [bitmap] : [],
      );
    };
    void prepare().catch(() => worker?.terminate());
    return () => {
      disposed = true;
      worker?.terminate();
    };
  }
  target(
    count: number,
    id: number,
    photo: HTMLImageElement | null,
    step: number,
  ) {
    const key = id + ":" + (id === 7 ? step : 0);
    const cached = this.cache.get(key);
    if (cached) return cached;
    const shape = generate(count, id, photo, step);
    if (id !== -1) {
      if (this.cache.size >= 32)
        this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key, shape);
    }
    return shape;
  }
  from = 0;
  to = 0;
  mix = 0;
  get engaged() {
    return this.pair !== "";
  }
  release() {
    this.pair = "";
  }
  private describe(stop: number, state: Settings) {
    const { index, step } = at(stop);
    const id = formation(index, {
      ...state,
      step,
      expanded:
        index === 3 && Math.round(track.position) === stop && state.expanded,
    });
    return { index, id, step, key: id + ":" + step };
  }
  apply(
    state: Settings,
    photo: HTMLImageElement | null,
    geometry: T.BufferGeometry,
    u: Uniforms,
  ) {
    const point = state.reduced ? Math.round(track.position) : track.position;
    const i = Math.min(lastStop - 1, Math.floor(point));
    const left = this.describe(i, state),
      right = this.describe(i + 1, state);
    const key = left.key + ">" + right.key;
    if (this.pair !== key) {
      const load = (desc: typeof left, xyz: string, meta: string) => {
        const shape = this.target(
          geometry.getAttribute("seed").count,
          desc.id,
          photo,
          desc.step,
        );
        const pos = geometry.getAttribute(xyz),
          data = geometry.getAttribute(meta);
        pos.array.set(shape.xyz);
        data.array.set(shape.data);
        pos.needsUpdate = data.needsUpdate = true;
      };
      load(left, "position", "startData");
      load(right, "target", "endData");
      u.sourceId.value = left.id;
      u.targetId.value = right.id;
      this.from = left.index;
      this.to = right.index;
      this.pair = key;
    }
    const t = point === lastStop ? 1 : fraction(point);
    this.mix = t * t * (3 - 2 * t);
    u.uProgress.value = t;
  }
}
