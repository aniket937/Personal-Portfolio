// All coordinates in the portrait mask refer to the supplied 1227 × 1600 source.
export function mask(
  photo: HTMLImageElement | ImageBitmap | null,
  kind: number,
) {
  const c =
      typeof document === "undefined"
        ? new OffscreenCanvas(1, 1)
        : document.createElement("canvas"),
    g = c.getContext("2d", { willReadFrequently: true })!;
  const portrait = kind === 0 && photo;
  c.width = portrait ? 1227 : 1600;
  c.height = portrait ? 1600 : 500;
  if (portrait) {
    g.clip(
      new Path2D(
        "M478 630 Q500 513 637 509 Q686 510 716 542 Q788 573 771 713 Q768 795 744 796 L726 853 728 890 770 940 863 973 Q950 982 952 1005 L1010 1230 280 1230 342 1004 Q348 986 438 981 L524 946 555 907 554 881 519 797 Q493 785 493 722 Q478 675 478 630Z",
      ),
    );
    g.drawImage(portrait, 0, 0, 1227, 1600);
  } else {
    g.textAlign = "center";
    g.textBaseline = "middle";
    const label = kind === 9 ? "@" : "Aniket S.";
    g.font =
      "500 " +
      (kind === 9 ? 460 : 320) +
      "px " +
      (typeof document === "undefined"
        ? "Arial, sans-serif"
        : getComputedStyle(document.querySelector("main")!).fontFamily);
    g.fillText(label, 800, 245);
  }
  const data = g.getImageData(0, 0, c.width, c.height).data;
  // A low-discrepancy sequence leaves space between points without a visible grid.
  let sample = 0;
  const luminance = (i: number) =>
    (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 215;
  return (r: () => number) => {
    let x, y, i;
    do {
      sample++;
      x = portrait ? 283 + ((sample * 0.75487766625) % 1) * 720 : r() * 1600;
      y = portrait ? 507 + ((sample * 0.56984029099) % 1) * 634 : r() * 500;
      i = 4 * (Math.floor(x) + Math.floor(y) * c.width);
    } while (
      data[i + 3] < 220 ||
      (portrait && r() > 0.72 + 0.28 * Math.min(1, luminance(i)))
    );
    if (!portrait) {
      const scale = kind === 9 ? 0.00245 : 0.00123;
      return [(x - 800) * scale, (250 - y) * scale, (r() - 0.5) * 0.023, 0.84];
    }
    const u = (x - 630) / 161,
      v = (y - 719) / 213;
    const volume = Math.sqrt(Math.max(0, 1 - u * u - v * v));
    const nose = 0.045 * Math.exp(-u * u * 27 - (v - 0.13) ** 2 * 18);
    // Increase local contrast at the scale of eyelids, lips and hair strands.
    const base = luminance(i);
    let sum = 0,
      rim = 0;
    for (const dx of [-10, 0, 10])
      for (const dy of [-10, 0, 10]) {
        const j = i + 4 * (dx + dy * c.width);
        if (data[j + 3] < 128) {
          sum += base;
          rim = 1;
        } else sum += luminance(j);
      }
    const lum = Math.max(0, Math.min(1, base + 0.93 * (base - sum / 9)));
    const fade =
      Math.max(0, Math.min(1, (1138 - y) / 180)) *
      Math.min(1, (365 - Math.abs(x - 635)) / 140);
    // Keep edge dust in the same pool. Its anchor never changes during a stroke.
    const fringe = Math.max(rim, 1 - fade);
    const wanderer = r() < 0.009 + fringe * 0.21;
    const loose = wanderer ? 0.46 + 0.45 * r() : 0.095 * fringe * r();
    const spread = 0.002 + fringe * 0.038 + (wanderer ? 0.065 + 0.27 * r() : 0);
    const depth =
      volume * 0.082 + nose * 0.72 + (r() + r() - 1) * (0.05 + 0.18 * loose);
    // Precompensate the small perspective magnification of the near samples.
    const projection = 1 - depth * 0.34;
    // Float32 stores RGB24 + 1 exactly. Sign carries the silhouette flag,
    // leaving zero for the text fallback when the image is unavailable.
    const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    return [
      (x - 635) * 0.00194 * projection + spread * (r() - 0.5),
      (811 - y) * 0.00194 * projection + spread * (r() - 0.5),
      depth,
      wanderer
        ? (0.42 + 0.47 * r()) * Math.sqrt(fade)
        : fade * (1 - 0.24 * rim),
      loose,
      wanderer ? 0.34 + 0.55 * r() : lum,
      (rim ? -1 : 1) * (rgb + 1),
    ];
  };
}
