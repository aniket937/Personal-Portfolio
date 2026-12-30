const sharp = require("sharp");
const { sin, cos, PI, pow } = Math;
// Petal count, tiers, width, pigment, rim, orientation, foreshortening
const flowers = [
  [6, 2, 0.38, "#4035ee", "#aebaff", -28, 0.77],
  [19, 2, 0.14, "#ff7a09", "#fff085", 20, 0.89],
  [8, 2, 0.26, "#b4aaa2", "#fffbee", -12, 0.71],
  [11, 3, 0.23, "#a3135d", "#ff9aaf", 32, 0.8],
  [14, 3, 0.155, "#593aa8", "#e0b1ff", -21, 0.94],
  [5, 2, 0.59, "#d51a07", "#ff9762", 23, 0.74],
];
function flower([n, layers, width, color, rim, angle, aspect], id) {
  let seed = 87 + id;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960">
 <defs>
 <linearGradient id="petal" x2="0" y2="1">
 <stop stop-color="${rim}" stop-opacity=".86"/><stop offset=".14" stop-color="${color}" stop-opacity=".84"/><stop offset=".65" stop-color="${color}" stop-opacity=".43"/><stop offset="1" stop-color="#040105"/>
 </linearGradient>
 <linearGradient id="stem"><stop stop-color="#131a0d"/><stop offset=".55" stop-color="#96935c"/><stop offset="1" stop-color="#191b10"/></linearGradient>
 </defs><rect width="720" height="960" fill="black"/>`;
  const dir = angle > 0 ? -1 : 1;
  svg += `<path d="M360 382 C${360 + dir * 120} 635 ${360 - dir * 150} 670 ${360 - dir * 77} 904" fill="none" stroke="url(#stem)" stroke-width="9"/>
 <g transform="translate(360 385) rotate(${angle}) scale(1 ${aspect})">`;
  for (let l = 0; l < layers; l++)
    for (let i = 0; i < n; i++) {
      const length = 302 * (1 - l * 0.23) * (0.88 + 0.18 * rand());
      const bend = (rand() - 0.5) * 0.32;
      const phase = rand() * 6;
      svg +=
        '<g transform="rotate(' +
        ((i + l * 0.49 + rand() * 0.15) * 360) / n +
        ')">';
      const point = (u, t) => {
        const ruffle = sin(18 * u + phase) * 0.028 + sin(40 * u) * 0.009;
        const tip = 1 - width * 0.32 * u * u + ruffle;
        const x =
          length *
          (u * width * pow(sin(t * 2.16), 0.86) +
            bend * t * t +
            0.035 * sin(t * 6 + phase) * t);
        return x.toFixed(1) + " " + (-length * t * tip).toFixed(1);
      };
      let edge = "M0 0";
      for (let j = 1; j <= 32; j++) edge += "L" + point(-1, j / 32);
      for (let j = 1; j <= 90; j++) edge += "L" + point(j / 45 - 1, 1);
      for (let j = 31; j >= 0; j--) edge += "L" + point(1, j / 32);
      svg +=
        '<path d="' +
        edge +
        'Z" fill="url(#petal)" stroke="' +
        rim +
        '" stroke-opacity=".6" stroke-width="1.2"/>';
      for (let j = 0; j < 80; j++) {
        const u = rand() * 2 - 1;
        let d = "M0 0";
        for (let k = 1; k <= 22; k++) d += "L" + point(u, k / 22);
        svg +=
          '<path d="' +
          d +
          '" fill="none" stroke="' +
          (rand() < 0.27 ? "black" : rim) +
          '" opacity="' +
          (0.04 + 0.31 * rand() ** 3) +
          '" stroke-width="' +
          (0.25 + rand() * 1.3) +
          '"/>';
      }
      svg += "</g>";
    }
  svg += '<circle r="51" fill="#190e08"/>';
  for (let i = 0; i < 630; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i) * 2.55;
    svg +=
      '<circle cx="' +
      cos(a) * r +
      '" cy="' +
      sin(a) * r +
      '" r="' +
      (1 + rand() * 2.7) +
      '" fill="' +
      (i > 370 ? "#ffbf57" : "#bd7428") +
      '" opacity="' +
      (0.1 + rand() * 0.9) +
      '"/>';
  }
  return Buffer.from(svg + "</g></svg>");
}
(async () => {
  for (const [i, f] of flowers.entries())
    await sharp(flower(f, i))
      .webp({ quality: 92 })
      .toFile("public/reel-" + i + ".webp");
})();
