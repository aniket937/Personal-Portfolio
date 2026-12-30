// CSS-pixel coordinates shared by the WebGL and Canvas versions of the @.
export function contactFrame(w: number, h: number) {
  if (w <= 570 || (w <= 760 && w <= h)) {
    const compact = h <= 740;
    return {
      x: w * 0.5,
      y: h * (compact ? 0.185 : 0.205),
      scale: Math.min(w * 0.32, h * (compact ? 0.105 : 0.146)),
    };
  }
  if (h <= 580 || w <= 760)
    return { x: w * 0.25, y: h * 0.425, scale: Math.min(0.2 * w, 0.257 * h) };
  return { x: w * 0.27, y: h * 0.44, scale: Math.min(0.224 * w, 0.3 * h) };
}
