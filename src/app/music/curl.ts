// The film's normalized surface, projected once into a shared stage canvas.
// Texture space spans the gold-edged sheet and stops short of the cloth.
const cols = 24,
  rows = 12,
  stride = cols + 1;
const W = 704,
  H = 896;
const types = [
  ["RoomSerif", "cormorant-garamond/CormorantGaramond_700Bold"],
  ["RoomItalic", "cormorant-garamond/CormorantGaramond_700Bold_Italic"],
  ["RoomLora", "lora/Lora_400Regular"],
  ["RoomLoraItalic", "lora/Lora_400Regular_Italic"],
  ["RoomMono", "dm-mono/DMMono_400Regular"],
  ["RoomHand", "caveat/Caveat_400Regular"],
];
let resources: Promise<[string, HTMLImageElement]> | undefined;
async function load() {
  const image = new Image();
  image.src = "/room/art/spread.webp";
  const css = await Promise.all(
    types.map(async ([name, path]) => {
      const file = await fetch("/room/fonts/" + path + ".ttf");
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        void file
          .blob()
          .then((b) => reader.readAsDataURL(b))
          .catch(reject);
      });
      return "@font-face{font-family:" + name + ";src:url(" + data + ")}";
    }),
  );
  await Promise.all([image.decode(), document.fonts.ready]);
  return [css.join(""), image] as [string, HTMLImageElement];
}
export function warmPaper() {
  return (resources ??= load().catch((e) => {
    resources = undefined;
    throw e;
  }));
}
export async function texture(el: HTMLElement, left: boolean) {
  const [css, paper] = await warmPaper();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(paper, left ? 76 : 780, 32, W, H, 0, 0, W, H);
  // Reuse the very SVGs inside the accessible HTML buttons. Fonts are embedded
  // because SVG images cannot fetch external fonts in an image decoder.
  const content = Array.from(
    el.querySelectorAll<SVGSVGElement>("svg[data-y]"),
    (node) => {
      const copy = node.cloneNode(true) as SVGSVGElement;
      copy.setAttribute("y", String(Number(node.dataset.y) - 18));
      return new XMLSerializer().serializeToString(copy);
    },
  ).join("");
  const xml =
    '<svg xmlns="http://www.w3.org/2000/svg" width="704" height="896"><style>' +
    css +
    "</style>" +
    content +
    "</svg>";
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  try {
    const ink = new Image();
    ink.src = url;
    await ink.decode();
    ctx.drawImage(ink, 0, 0);
  } finally {
    URL.revokeObjectURL(url);
  }
  return canvas;
}

type Point = {
  x: number;
  y: number;
  z: number;
  u: number;
  v: number;
  light: number;
};
export class Sheet {
  private points: Point[] = Array.from({ length: stride * (rows + 1) }, () => ({
    x: 0,
    y: 0,
    z: 0,
    u: 0,
    v: 0,
    light: 0,
  }));
  private cells = Array.from(
    { length: cols * rows },
    (_, i) => i + Math.floor(i / cols),
  );
  constructor(
    private canvas: HTMLCanvasElement,
    private front: HTMLCanvasElement,
    private back: HTMLCanvasElement,
  ) {}
  draw(t: number) {
    const ctx = this.canvas.getContext("2d")!;
    const a = Math.PI * t,
      k = Math.sin(a),
      points = this.points;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      let x = 0,
        z = 0;
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        const angle =
          a +
          k *
            (0.62 * (v - 0.5) +
              1.45 * (0.54 - u) +
              0.22 * Math.sin(u * Math.PI * 1.8) * Math.cos(a));
        const c = Math.cos(angle),
          sn = Math.sin(angle);
        if (i) {
          x += (W / cols) * c;
          z += (W / cols) * sn;
        }
        const y =
          (v - 0.5) * H + k * H * (-0.06767 * u * u + 0.04135 * u * (v - 0.5));
        const projection = 2340 / (2340 - z * 0.591);
        const p = points[j * stride + i];
        p.x = x * projection;
        p.y = y * projection;
        p.z = z;
        p.u = u * W;
        p.v = v * H;
        p.light =
          c > 0
            ? 0.63 + 0.39 * Math.max(0, c - sn * 0.34) + 0.13 * Math.max(0, sn)
            : 0.69 +
              0.31 * Math.max(0, -c + sn * 0.54) +
              0.033 * Math.max(0, sn);
      }
    }
    ctx.resetTransform();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.translate(880, 640);
    ctx.save();
    ctx.filter = "blur(" + Math.round(8 + 25 * k) + "px)";
    ctx.fillStyle = "rgba(42,21,6," + 0.37 * k + ")";
    ctx.beginPath();
    ctx.moveTo(0, -H / 2);
    for (let j = 0; j <= rows; j++) {
      const p = points[j * stride + cols];
      ctx.lineTo(p.x - p.z * 0.45, p.y + p.z * 0.09);
    }
    ctx.lineTo(0, H / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    this.cells.sort((a, b) => points[a].z - points[b].z);
    for (const i of this.cells) {
      const p = points[i],
        q = points[i + 1],
        r = points[i + stride],
        s = points[i + stride + 1];
      this.triangle(ctx, p, q, s);
      this.triangle(ctx, p, s, r);
    }
  }
  private triangle(
    ctx: CanvasRenderingContext2D,
    a: Point,
    b: Point,
    c: Point,
  ) {
    const bx = b.x - a.x,
      by = b.y - a.y,
      cx = c.x - a.x,
      cy = c.y - a.y;
    const reverse = bx * cy - by * cx < 0;
    const flip = reverse ? -1 : 1;
    const u = reverse ? W - a.u : a.u,
      v = a.v;
    const bu = (b.u - a.u) * flip,
      bv = b.v - a.v,
      cu = (c.u - a.u) * flip,
      cv = c.v - a.v;
    const det = bu * cv - bv * cu;
    const xx = (bx * cv - cx * bv) / det,
      xy = (cx * bu - bx * cu) / det;
    const yx = (by * cv - cy * bv) / det,
      yy = (cy * bu - by * cu) / det;
    const mx = (a.x + b.x + c.x) / 3,
      my = (a.y + b.y + c.y) / 3;
    ctx.save();
    ctx.beginPath();
    // Slight overlap eliminates fine seams at subpixel triangle boundaries.
    for (const p of [a, b, c]) {
      const dx = p.x - mx,
        dy = p.y - my;
      ctx.lineTo(p.x + Math.sign(dx) * 1.05, p.y + Math.sign(dy) * 1.05);
    }
    ctx.closePath();
    ctx.clip();
    ctx.transform(xx, yx, xy, yy, a.x - xx * u - xy * v, a.y - yx * u - yy * v);
    ctx.drawImage(reverse ? this.back : this.front, 0, 0);
    ctx.fillStyle =
      "rgba(39,19,3," +
      Math.max(0, 1 - (a.light + b.light + c.light) / 3) +
      ")";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
