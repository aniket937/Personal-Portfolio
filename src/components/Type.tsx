import gsap from "gsap";
function capture(ctx: CanvasRenderingContext2D) {
  const dots: number[][] = [];
  const range = document.createRange();
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  document.querySelectorAll("footer,h1").forEach((el) => {
    if (el.querySelector("svg")) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 5 || rect.top > innerHeight || rect.bottom < 0) return;
    const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
      const style = getComputedStyle(node.parentElement!);
      ctx.font =
        style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
      ctx.textBaseline = "middle";
      const text = node.textContent || "";
      for (let i = 0; i < text.length; i++) {
        if (text[i] === " ") continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        ctx.fillText(text[i], r.x, r.y + r.height * 0.5);
      }
    }
    const x = Math.floor(rect.left),
      top = Math.floor(rect.top);
    const data = ctx.getImageData(
      x,
      top,
      Math.ceil(rect.width),
      Math.ceil(rect.height),
    );
    for (let i = 0; i < data.data.length / 4; i += 2)
      if (data.data[i * 4 + 3] > 95)
        dots.push([
          x + (i % data.width),
          top + Math.floor(i / data.width),
          Math.random(),
          Math.random(),
        ]);
  });
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  return dots;
}
export function dissolve() {
  const layer = document.createElement("canvas");
  const ctx = layer.getContext("2d", { willReadFrequently: true })!;
  layer.width = innerWidth;
  layer.height = innerHeight;
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:20";
  const from = capture(ctx);
  const color = getComputedStyle(document.querySelector("main")!).color;
  requestAnimationFrame(() => {
    const to = capture(ctx);
    if (!from.length && !to.length) return;
    document.body.appendChild(layer);
    const v = { t: 0 };
    gsap.to(v, {
      t: 1,
      duration: 1.04,
      ease: "power2.inOut",
      onUpdate() {
        ctx.clearRect(0, 0, layer.width, layer.height);
        ctx.fillStyle = color;
        const t = v.t,
          drift = Math.sin(Math.PI * t);
        ctx.globalAlpha =
          (1 - drift * 0.83) * (1 - Math.max(0, (t - 0.86) / 0.14)) * 0.83;
        for (let i = 0; i < Math.max(from.length, to.length); i++) {
          const [x, y, a, b] = from[i % from.length] || [
            innerWidth * 0.5,
            innerHeight * 0.5,
            0.5,
            0.5,
          ];
          const [u, w] = to[i % to.length] || [
            innerWidth * 0.5,
            innerHeight * 0.5,
          ];
          ctx.fillRect(
            x + (u - x) * t + (a - 0.5) * 190 * drift,
            y + (w - y) * t + (b - 0.5) * 230 * drift,
            1.24,
            1.24,
          );
        }
      },
      onComplete() {
        layer.remove();
      },
    });
  });
}
