// Surface of revolution, with a beaded lip, fluted bowl and turned foot.
// Entries are [height, radius]. Sampling by strip area avoids a solid stem.
const profile = [
  [-0.51, 0.223],
  [-0.48, 0.223],
  [-0.47, 0.2],
  [-0.39, 0.2],
  [-0.38, 0.216],
  [-0.36, 0.216],
  [-0.35, 0.155],
  [-0.33, 0.155],
  [-0.32, 0.12],
  [-0.3, 0.09],
  [-0.26, 0.055],
  [-0.21, 0.041],
  [-0.15, 0.041],
  [-0.13, 0.064],
  [-0.11, 0.064],
  [-0.09, 0.052],
  [-0.073, 0.08],
  [-0.05, 0.127],
  [-0.02, 0.164],
  [0.035, 0.207],
  [0.1, 0.235],
  [0.19, 0.261],
  [0.31, 0.281],
  [0.42, 0.296],
  [0.435, 0.311],
  [0.457, 0.311],
  [0.46, 0.289],
  [0.438, 0.285],
  [0.32, 0.267],
];
let area = 0;
const strips = profile.slice(1).map(([y, r], i) => {
  const [y0, r0] = profile[i];
  area += Math.hypot(y - y0, r - r0) * (r + r0);
  return { y, r, y0, r0, area };
});
export function trophy(random: () => number) {
  const u = random(),
    a = random() * 2 * Math.PI;
  if (random() < 0.215) {
    // Swept tubes set into both sides of the bowl at both ends.
    const t = 1 - u;
    const x =
      0.285 * t * t * t +
      3 * 0.555 * t * t * u +
      3 * 0.461 * t * u * u +
      0.211 * u * u * u;
    const y =
      0.367 * t * t * t +
      3 * 0.46 * t * t * u +
      3 * 0.069 * t * u * u +
      0.067 * u * u * u;
    const dx = 0.27 * t * t - 2 * 0.094 * t * u - 0.25 * u * u,
      dy = 0.093 * t * t - 2 * 0.391 * t * u - 0.002 * u * u;
    const radius = 0.015 + 0.01 * Math.pow(2 * u - 1, 6);
    const offset = (radius * Math.cos(a)) / Math.hypot(dx, dy);
    return [
      (random() < 0.5 ? -1 : 1) * (x + dy * offset),
      y - dx * offset,
      radius * Math.sin(a),
      0.84,
      1,
    ];
  }
  const mass = u * area;
  const { y, y0, r, r0 } = strips.find((s) => s.area >= mass)!;
  const v = random(),
    h = y0 + (y - y0) * v;
  const fluting =
    h > -0.07 && h < 0.34
      ? 0.005 * Math.cos(a * 24) * Math.sin(((h + 0.07) * Math.PI) / 0.41)
      : 0;
  const radius = r0 + (r - r0) * v + fluting;
  const edge =
    h > 0.422 ||
    h < -0.47 ||
    Math.abs(h + 0.365) < 0.016 ||
    Math.abs(h + 0.12) < 0.012;
  return [
    Math.cos(a) * radius,
    h,
    Math.sin(a) * radius,
    edge ? 0.97 : 0.72,
    edge ? 1 : 0,
  ];
}
