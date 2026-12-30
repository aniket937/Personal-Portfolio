// Coordinates follow the supplied 736 x 1104 portrait.
export function forensicFace(photo: HTMLImageElement | ImageBitmap) {
  const canvas = document.createElement("canvas");
  canvas.width = 736;
  canvas.height = 1104;
  const context = canvas.getContext("2d")!;
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const light = (i: number) =>
    (0.3 * pixels[i] + 0.59 * pixels[i + 1] + 0.11 * pixels[i + 2]) / 255;
  let sample = 0;
  return (random: () => number) => {
    if (random() < 0.026) {
      const arm = random() < 0.5;
      return [
        Math.sign(random() - 0.5) * (0.65 - (arm ? random() * 0.14 : 0)),
        Math.sign(random() - 0.5) * (0.84 - (arm ? 0 : random() * 0.14)),
        0,
        0.7,
        1,
      ];
    }
    // Keep the hair and ears, following the jaw to exclude the neck.
    for (let attempt = 0; attempt < 64; attempt++) {
      sample++;
      const x = 105 + ((sample * 0.75487766625) % 1) * 515;
      const y = 35 + ((sample * 0.56984029099) % 1) * 710;
      const dx = Math.abs(x - 366);
      if (
        y > 616 &&
        dx > 162 * Math.sqrt(Math.max(0, 1 - ((y - 616) / 125) ** 2))
      )
        continue;
      const i = 4 * (Math.floor(x) + Math.floor(y) * canvas.width);
      const base = light(i);
      if (base > 0.91) continue;
      let avg = 0;
      for (const a of [-10, 0, 10])
        for (const b of [-10, 0, 10])
          avg += light(i + 4 * (a + b * canvas.width));
      const tone = Math.min(1, Math.max(0, base + 1.7 * (base - avg / 9)));
      const u = (x - 366) / 238,
        v = (y - 396) / 355;
      const relief = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const nose = Math.exp(-u * u * 27 - (v - 0.32) ** 2 * 22);
      return [
        (x - 366) * 0.0022,
        (396 - y) * 0.0022,
        0.32 * relief + 0.085 * nose - 0.18,
        0.12 + 0.86 * tone ** 1.65,
        tone,
      ];
    }
    return [0, 0, 0, 0];
  };
}
