// Generate the original sky layers offline using the image encoder bundled with Next.
const sharp = require("sharp");
let seed = 12748;
const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
const table = Float32Array.from({ length: 65536 }, () => random() - 0.5);
const at = (x, y) => table[(x & 255) + ((y & 255) << 8)];
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  return mix(
    mix(at(i, j), at(i + 1, j), u),
    mix(at(i, j + 1), at(i + 1, j + 1), u),
    v,
  );
}
function dust(x, y) {
  let n = 0,
    s = 1;
  for (let i = 0; i < 8; i++) {
    n += s * noise(x, y);
    s *= 0.59;
    const u = 1.7 * x + 1.13 * y;
    y = 1.7 * y - 1.13 * x + 13;
    x = u + 29;
  }
  return n;
}
const width = 1920,
  height = 1200;
const sky = Buffer.alloc(width * height * 3);
for (let i = 0; i < width * height; i++) {
  const x = (i % width) / width,
    y = Math.floor(i / width) / height;
  const u = x * 6,
    v = y * 3.75;
  const cloud = dust(u + 1.7 * noise(u, v), v + 1.2 * noise(v, 4 + u));
  const band = y + 0.82 * x - 0.94 + 0.13 * Math.sin(x * 9) + cloud * 0.16;
  const fade = 1 - 0.96 * Math.exp(-((x - 0.5) ** 2 * 18 + (y - 0.5) ** 2 * 6));
  const wisps = dust(u * 2 + cloud * 0.9, v * 2 - cloud * 0.65);
  const body =
    fade * (0.3 + Math.exp(-band * band * 19)) * (0.85 + cloud * 0.55);
  const gas =
    fade *
    Math.exp(-band * band * 65) *
    Math.max(0, 0.35 + wisps + 0.3 * cloud) ** 1.7;
  const grain = (random() - 0.5) * 2;
  const blue = smooth(x);
  sky[3 * i] = 7 + body * (21 - blue * 14) + gas * 19 + grain;
  sky[3 * i + 1] =
    14 + body * (10 + blue * 17) + gas * (17 + blue * 22) + grain;
  sky[3 * i + 2] = 31 + body * 36 + gas * 52 + grain;
}
const N = 1024;
const stars = Buffer.alloc(N * N * 4);
for (let i = 0; i < 1450; i++) {
  const x = random() * N,
    y = random() * N,
    l = random() ** 5,
    r = 0.29 + 0.36 * l;
  const tone = random();
  const color =
    tone < 0.13
      ? [255, 221, 190]
      : tone < 0.6
        ? [157, 204, 255]
        : [234, 245, 255];
  const glint = i < 9;
  const limit = glint ? 14 : 2;
  for (let j = -limit; j <= limit; j++)
    for (let k = -limit; k <= limit; k++) {
      const a = Math.floor(x) + j,
        b = Math.floor(y) + k;
      const dx = a - x,
        dy = b - y,
        d = dx * dx + dy * dy;
      const alpha =
        (0.23 + 0.72 * l) * Math.exp(-d / (2 * r * r)) +
        (glint
          ? 0.17 * Math.exp(-d / 28) +
            0.66 * Math.exp(-d / 1.6) +
            0.25 * Math.exp(-Math.min(dx * dx, dy * dy) * 4 - d / 16)
          : 0);
      const idx = 4 * ((a & 1023) + (b & 1023) * N);
      if (alpha * 255 > stars[idx + 3]) {
        stars.set(color, idx);
        stars[idx + 3] = Math.min(255, 255 * alpha);
      }
    }
}
Promise.all([
  sharp(sky, { raw: { width, height, channels: 3 } })
    .webp({ quality: 94 })
    .toFile("public/nebula.webp"),
  sharp(stars, { raw: { width: N, height: N, channels: 4 } })
    .webp({ lossless: true })
    .toFile("public/stars.webp"),
]).then(console.log);
