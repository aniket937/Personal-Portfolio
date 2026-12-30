import * as T from "three";
import { evolve } from "./dustShader";

type Stroke = { x: number; y: number; at: number };
export class Brush {
  private last?: Stroke;
  private pending: Stroke[] = [];
  private speed = new T.Vector2();
  private next = new T.Vector2();

  private held = false;
  private pointer?: Stroke;
  push(e: PointerEvent) {
    if (!e.isPrimary) return;
    const point = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    this.pointer = point;
    this.held = true;
    if (!this.last || e.type === "pointerdown") {
      this.pending.length = 0;
      this.speed.set(0, 0);
      this.last = point;
    } else this.pending.push(point);
  }
  release = () => {
    this.held = false;
    this.pointer = undefined;
    this.last = undefined;
    this.pending.length = 0;
    this.speed.set(0, 0);
  };
  up = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") this.held = false;
  };
  flush(
    width: number,
    height: number,
    cloud: T.Points,
    u: ReturnType<typeof uniforms>,
  ) {
    const unit = 2 / height / cloud.scale.x;
    const localX = (x: number) =>
      (((x - width * 0.5) * 2) / height - cloud.position.x) / cloud.scale.x;
    const localY = (y: number) =>
      (((height * 0.5 - y) * 2) / height - cloud.position.y) / cloud.scale.x;
    u.perspective.value = cloud.scale.x / 2.74748;
    u.hovering.value = this.held;
    if (this.pointer)
      u.hoverPosition.value.set(localX(this.pointer.x), localY(this.pointer.y));
    u.segmentCount.value = 0;
    const n = this.pending.length,
      parts = Math.min(n, 8);
    for (let i = 0; i < parts; i++) {
      const p = this.last!,
        q = this.pending[Math.ceil(((i + 1) * n) / parts) - 1];
      this.last = q;
      const dt = T.MathUtils.clamp((q.at - p.at) * 0.001, 0.001, 0.048);
      this.next.set(((q.x - p.x) * unit) / dt, ((p.y - q.y) * unit) / dt);
      const accel = this.next.distanceTo(this.speed) / dt;
      this.speed.lerp(this.next, 1 - Math.exp(-dt * 36));
      const speed = 0.62 * this.speed.length() + 0.38 * this.next.length();
      const k = u.segmentCount.value++;
      u.segments.value[k].set(
        localX(p.x),
        localY(p.y),
        localX(q.x),
        localY(q.y),
      );
      u.intensity.value[k].set(
        1 - Math.exp(-speed * 0.29),
        1 - Math.exp(-accel * 0.005),
      );
    }
    this.pending.length = 0;
    if (!this.held) this.release();
    if (!n && this.last && performance.now() - this.last.at > 65)
      this.speed.set(0, 0);
  }
}
function uniforms(home: T.DataTexture) {
  const sampler = () => ({ value: null as T.Texture | null });
  return {
    startMap: { value: home },
    endMap: { value: home },
    seeds: { value: home },
    center: { value: new T.Vector2() },
    orientation: { value: new T.Matrix3() },
    previousOffset: sampler(),
    previousVelocity: sampler(),
    offsetLow: sampler(),
    velocityLow: sampler(),
    seconds: { value: 0 },
    clockTime: { value: 0 },
    resetState: { value: true },
    hovering: { value: false },
    hoverPosition: { value: new T.Vector2() },
    segments: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
    intensity: { value: Array.from({ length: 8 }, () => new T.Vector2()) },
    segmentCount: { value: 0 },
    perspective: { value: 0 },
  };
}
export function dustSimulation(
  renderer: T.WebGLRenderer,
  count: number,
  shared: Record<string, T.IUniform>,
) {
  // Keep the mobile simulation proportional to its buffer budget.
  const side = count <= 10500 ? 104 : 192;
  const packed = !renderer.extensions.has("EXT_color_buffer_float");
  const make = () =>
    new T.WebGLRenderTarget(side, side, {
      count: packed ? 4 : 2,
      type: packed ? T.UnsignedByteType : T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      generateMipmaps: false,
    });
  let read = make(),
    write = make();
  function texture() {
    return new T.DataTexture(
      new Float32Array(side * side * 4),
      side,
      side,
      T.RGBAFormat,
      T.FloatType,
    );
  }
  const u = uniforms(texture());
  u.endMap.value = texture();
  u.seeds.value = texture();
  const versions = new Map<
    string,
    {
      attribute: T.BufferAttribute | T.InterleavedBufferAttribute;
      version: number;
    }
  >();
  function sync(
    geometry: T.BufferGeometry,
    name: string,
    meta: string,
    tex: T.DataTexture,
  ) {
    const attr = geometry.getAttribute(name) as T.BufferAttribute;
    const old = versions.get(name);
    if (old?.attribute === attr && old.version === attr.version) return;
    versions.set(name, { attribute: attr, version: attr.version });
    const pixels = tex.image.data as unknown as Float32Array;
    if (!meta) pixels.set(attr.array);
    else {
      const tags = geometry.getAttribute(meta);
      for (let i = 0; i < count; i++) {
        const j = 4 * i;
        pixels[j] = attr.getX(i);
        pixels[j + 1] = attr.getY(i);
        pixels[j + 2] = attr.getZ(i);
        pixels[j + 3] = tags.getY(i);
      }
    }
    tex.needsUpdate = true;
  }
  const rotation = new T.Matrix4();
  const bindings: Record<string, T.IUniform> = { ...u };
  for (const name of [
    "brainRotation",
    "splitAmount",
    "sourceId",
    "targetId",
    "uProgress",
    "uTime",
  ])
    bindings[name] = shared[name];
  const material = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    defines: packed ? { PACK_STATE: 1 } : {},
    uniforms: bindings,
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: evolve,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const camera = new T.Camera(),
    scene = new T.Scene();
  scene.add(quad);
  return {
    packed,
    prepare: () => renderer.compileAsync(scene, camera),
    reset() {
      u.resetState.value = true;
    },
    step(
      brush: Brush,
      width: number,
      height: number,
      cloud: T.Points,
      time: number,
      dt: number,
      geometry: T.BufferGeometry,
    ) {
      sync(geometry, "position", "startData", u.startMap.value);
      sync(geometry, "target", "endData", u.endMap.value);
      sync(geometry, "seed", "", u.seeds.value);
      u.center.value
        .set(cloud.position.x, cloud.position.y)
        .divideScalar(cloud.scale.x);
      u.orientation.value.setFromMatrix4(
        rotation.makeRotationFromQuaternion(cloud.quaternion),
      );
      brush.flush(width, height, cloud, u);
      u.previousOffset.value = read.textures[0];
      u.previousVelocity.value = read.textures[1];
      if (packed) {
        u.offsetLow.value = read.textures[2];
        u.velocityLow.value = read.textures[3];
      }
      u.clockTime.value = time;
      u.seconds.value = Math.min(dt, 1 / 12);
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(write);
      renderer.render(scene, camera);
      renderer.setRenderTarget(previous);
      u.resetState.value = false;
      const temp = read;
      read = write;
      write = temp;
      return read.textures;
    },
    dispose() {
      read.dispose();
      write.dispose();
      u.startMap.value.dispose();
      u.endMap.value.dispose();
      u.seeds.value.dispose();
      quad.geometry.dispose();
      material.dispose();
    },
  };
}
