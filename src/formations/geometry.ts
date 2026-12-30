import { forensicFace } from "./forensicFace";
import { trophy } from "./trophy";
import { mask } from "./masks";
import { emblem, cortex, passage } from "./sculptures";
const { sin, cos, abs, floor, PI, sqrt } = Math,
  tau = 2 * PI;
function morton(x: number) {
  let v = Math.max(0, Math.min(255, floor((x + 1) * 128)));
  v = (v | (v << 4)) & 3855;
  v = (v | (v << 2)) & 13107;
  return (v | (v << 1)) & 21845;
}
export function generate(
  count: number,
  kind: number,
  photo: HTMLImageElement | ImageBitmap | null,
  step: number,
) {
  let seed = 491;
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const text = [-1, 0, 1, 9].includes(kind) ? mask(photo, kind) : null;
  const icon = kind === 4 || kind === 5 || kind >= 20 ? emblem(kind) : null;
  const face = kind === 14 && photo ? forensicFace(photo) : null;
  const brain = kind === 6 ? cortex() : null;
  const buildings = Array.from({ length: 36 }, () => 0.08 + r() ** 2 * 0.49);
  function sample(): number[] {
    const u = r(),
      v = r(),
      a = u * tau,
      b = v * 2 - 1,
      f = r(),
      q = r() - 0.5;
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      l: number,
    ) {
      const side = floor(r() * 3),
        s = r() > 0.5 ? 0.5 : -0.5;
      return [
        x + w * (side === 0 ? s : r() - 0.5),
        y + d * (side === 1 ? s : r() - 0.5),
        z + l * (side === 2 ? s : r() - 0.5),
        side === 1 ? 0.9 : side === 0 ? 0.63 : 0.32,
      ];
    }
    if (text) return text(r);
    if (kind === 2) {
      if (f < 0.035) return [0, v * 0.62 - 0.22, b * 0.73, 0.19, 5];
      if (f < 0.31) {
        const x = u * 1.6 - 0.8,
          z = b * 0.73;
        return [
          x,
          -0.22,
          z,
          0.26 + (abs(x) < 0.012 || abs(z) < 0.012 ? 0.6 : 0),
        ];
      }
      if (f < 0.39) {
        const n = floor(r() * 4),
          x = [-0.43, 0, 0.37, 0][n],
          z = [0, -0.42, 0, 0.28][n];
        const perimeter = r() > 0.5;
        if (u < 0.62)
          return [
            x + 0.12 * (perimeter ? q : Math.sign(q) * 0.5),
            -0.214,
            z + 0.12 * (perimeter ? Math.sign(b) * 0.5 : b * 0.5),
            1,
            1 + n,
            u,
          ];
        const size = 0.04 * sqrt(r());
        if (n === 2)
          return [
            x + 0.088 * q,
            -0.211,
            z + 0.013 * sin(24 * q) + b * 0.003,
            0.95,
            3,
            u,
          ];
        return [
          x + size * cos(a),
          -0.214 + (n === 1 ? 0.036 * r() : n === 0 ? -0.013 : 0),
          z + size * sin(a) * 0.68,
          0.52,
          n + 1,
          u,
        ];
      }
      const i = floor(6 * u),
        j = floor(6 * v),
        height = buildings[i * 6 + j];
      return box(
        (i - 2.5) * 0.243 + Math.sign(i - 2.5) * 0.065,
        height / 2 - 0.22,
        (j - 2.5) * 0.207 + Math.sign(j - 2.5) * 0.061,
        0.18,
        height,
        0.15,
      );
    }
    if (kind === 3) {
      if (f < 0.09) {
        const panel = abs(q) > 0.11;
        return [
          q * 0.43,
          panel ? b * 0.047 : b * 0.065,
          (r() - 0.5) * (panel ? 0.02 : 0.105),
          0.9,
          1,
        ];
      }
      if (f < 0.13)
        return [q * u * 0.43, -u * 0.59, (v - 0.5) * u * 0.38, 0.36, 2, u];
      const x = u * 1.65 - 0.825,
        z = b * 0.74;
      const field = floor(u * 7) + floor(v * 6) * 7;
      return [
        x,
        -0.19 +
          0.075 * sin(x * 5 + z * 2) +
          0.042 * cos(z * 8) +
          0.023 * sin(field * 3),
        z,
        (u * 7) % 1 < 0.03 || (v * 6) % 1 < 0.04 ? 0.95 : 0.48,
        0,
        sin(field * 4),
      ];
    }
    if (icon) return icon(r);
    if (brain) return brain(r);
    if (kind === 7) return passage(r, step);
    if (face) return face(r);
    if (kind === 10) return trophy(r);
    if (kind === 13) {
      if (f < 0.42)
        return [(u - 0.5) * 0.49, 0.16 + 0.24 * abs(u - 0.5), q * 0.2, 0.76, 1];
      const rad = 0.19 + 0.012 * b;
      return f < 0.64
        ? [rad * cos(u * PI), 0.19 + rad * sin(u * PI), q * 0.08, 0.84]
        : box(0, -0.084, 0, 0.6, 0.45, 0.21);
    }
    return [q * 5, b * 2.3, (u - 0.5) * 4, 0];
  }
  const raw = new Float32Array(count * 7),
    keys = new Uint16Array(count),
    order = new Uint32Array(count),
    offsets = new Uint32Array(65537);
  for (let i = 0; i < count; i++) {
    const p = sample();
    raw.set(p, i * 7);
    keys[i] = morton(p[0]) | (morton(p[1]) << 1);
    offsets[keys[i] + 1]++;
  }
  for (let i = 1; i < offsets.length; i++) offsets[i] += offsets[i - 1];
  for (let i = 0; i < count; i++) order[offsets[keys[i]]++] = i;
  const xyz = new Float32Array(count * 3),
    data = new Float32Array(count * 4);
  // A coprime stride keeps every draw-range prefix spatially representative.
  for (let i = 0; i < count; i++) {
    const j = order[(i * 7919) % count] * 7;
    for (let k = 0; k < 3; k++) xyz[3 * i + k] = raw[j + k];
    for (let k = 0; k < 4; k++) data[4 * i + k] = raw[j + 3 + k];
  }
  return { xyz, data };
}
