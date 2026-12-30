import { skills } from "../data/skills";
type Random = () => number;
const { cos, sin, pow, abs, sqrt, PI } = Math;
const tau = 2 * PI;

// Sample vector outlines into irregular extruded point sets once per target.
export function emblem(id: number) {
  const canvas =
    typeof document === "undefined"
      ? new OffscreenCanvas(1, 1)
      : document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 900;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.translate(600, 450);
  g.lineCap = "round";
  g.lineJoin = "round";
  const line = (path: string, w = 10, highlight = false) => {
    g.lineWidth = w;
    g.strokeStyle = highlight ? "red" : "black";
    g.stroke(new Path2D(path));
  };
  const ring = (x: number, y: number, r: number, w = 9, highlight = false) => {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.lineWidth = w;
    g.strokeStyle = highlight ? "red" : "black";
    g.stroke();
  };
  if (id >= 20) {
    g.scale(28, 28);
    g.translate(-12, -12);
    g.fill(
      new Path2D(
        skills[id - 20]?.path ??
          "M8 4 0 12l8 8 2-2-6-6 6-6Zm8 0-2 2 6 6-6 6 2 2 8-8Z",
      ),
    );
  } else if (id === 4) {
    // Central placement record, flanked by campus, student and employer.
    line("M0 -140 V-202 M-160 64 L-303 151 M160 64 L303 151", 6, true);
    line(
      "M-124 -120 H124 Q150 -120 150 -94 V88 Q150 114 124 114 H-124 Q-150 114 -150 88 V-94 Q-150 -120 -124 -120Z",
      12,
    );
    ring(-78, -22, 31, 11);
    line("M-124 55 Q-78 -19 -32 55 M-4 -51 H105 M-4 -14 H65 M-4 23 H40", 11);
    line("M60 46 L79 64 119 14", 14, true);
    line(
      "M-120 -320 L0 -380 120 -320 0 -262Z M-70 -289 V-249 Q0 -203 70 -249 V-289 M112 -312 V-246",
      12,
    );
    line(
      "M-501 146 L-409 87 -317 146 Z M-486 175 V264 M-436 175 V264 M-383 175 V264 M-333 175 V264 M-502 284 H-315 M-515 310 H-302",
      13,
    );
    line("M329 303 V103 H426 V303 M426 176 H496 V303 M305 303 H520", 13);
    for (let i = 0; i < 4; i++)
      line("M353 " + (137 + i * 40) + "h6 m26 0h6", 14);
    line("M456 211h9 M456 253h9", 14);
  } else {
    // Four repository peers and the branch/merge history they share.
    for (const x of [-396, 396])
      for (const y of [-218, 218]) {
        g.save();
        g.translate(x, y);
        line("M-111 -77 H-31 L-5 -47 H110 V78 H-111 Z M-110 -26 H110", 11);
        line("M-35 1 L-60 23 -35 45 M35 1 L60 23 35 45 M9 -4 L-9 48", 10, true);
        g.restore();
      }
    line(
      "M0 -292 V292 M0 -183 C0 -93 146 -153 146 -35 V48 C146 144 0 96 0 194",
      10,
      true,
    );
    for (const [x, y] of [
      [0, -290],
      [0, -183],
      [0, 0],
      [0, 194],
      [0, 290],
      [146, 0],
    ]) {
      g.fillStyle = "black";
      g.beginPath();
      g.arc(x, y, 23, 0, tau);
      g.fill();
      ring(x, y, 31, 6, true);
    }
  }
  const data = g.getImageData(0, 0, 1200, 900).data;
  const points: number[] = [];
  for (let i = 3; i < data.length; i += 4)
    if (data[i] > 120) points.push((i - 3) / 4);
  return (r: Random) => {
    if (id === 5 && r() < 0.16) {
      const side = r() < 0.5 ? -1 : 1,
        level = r() < 0.5 ? -1 : 1,
        t = r();
      return [
        side * (0.057 + t * 0.39),
        level * (0.31 + 0.045 * t) + 0.012 * (r() - 0.5),
        -0.04 + 0.13 * sin(PI * t),
        0.45,
        5,
        t,
        level,
      ];
    }
    const n = points[Math.floor(r() * points.length)];
    const x = ((n % 1200) + r() - 600) / 600,
      y = (450 - Math.floor(n / 1200) - r()) / 600;
    const z =
      (r() - 0.5) * (id >= 20 ? 0.16 : 0.045) +
      (id === 4 && abs(x) < 0.28 && abs(y) < 0.22
        ? 0.09
        : id === 5 && abs(x) > 0.45
          ? -0.04
          : 0);
    return [
      x,
      y,
      z,
      id >= 20 ? 0.52 : 0.65,
      data[4 * n] ? 1 : 0,
      (x + y) * 0.5,
      y > 0 ? 1 : -1,
    ];
  };
}

// Hand-drawn sulci define a continuous relief field over the curved cortex.
// The two halves share the longitudinal fissure but differ in the fine folds.
export function cortex() {
  const c =
    typeof document === "undefined"
      ? new OffscreenCanvas(1, 1)
      : document.createElement("canvas");
  c.width = 320;
  c.height = 480;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "white";
  g.fillRect(0, 0, 320, 480);
  g.lineCap = "round";
  const grooves = new Path2D(
    [
      "M0 90 C58 105 29 46 92 24",
      "M61 70 C100 106 159 15 166 84 Q165 111 205 90",
      "M0 180 C54 195 23 116 90 127 C154 141 87 70 138 63",
      "M74 128 C51 165 88 201 124 167 S206 161 174 191",
      "M214 51 C197 126 280 94 227 160 S271 193 293 135",
      "M8 238 C60 253 43 202 91 219 C139 239 111 190 156 207 S207 284 254 239 Q272 221 319 225",
      "M0 312 C30 265 83 321 88 265",
      "M149 209 C142 244 189 243 149 281 Q104 316 143 345",
      "M319 288 C265 270 264 310 216 292 C153 268 171 368 220 341 Q272 309 303 356",
      "M15 414 C35 375 13 346 62 341 C98 337 75 290 115 305",
      "M55 341 C91 354 102 401 162 376 S177 422 237 379",
      "M117 384 Q92 406 101 452 M239 375 Q259 368 262 409",
    ].join(" "),
  );
  for (let i = 30; i >= 6; i -= 2) {
    g.strokeStyle = "rgb(" + [i * 8, i * 8, i * 8].join(",") + ")";
    g.lineWidth = i;
    g.stroke(grooves);
  }
  const field = g.getImageData(0, 0, 320, 480).data;
  return (r: Random) => {
    const side = r() < 0.5 ? -1 : 1,
      a = tau * r(),
      v = r() * 2 - 1,
      h = sqrt(1 - v * v),
      f = r();
    if (f < 0.038) {
      const radius = 0.054 + 0.065 * pow((v + 1) / 2, 2);
      return [
        radius * cos(a),
        -0.46 + 0.176 * v,
        radius * sin(a) - 0.055 - 0.045 * v,
        0.27 + 0.23 * abs(cos(8 * a)),
        v < 0 ? 8 : 7,
      ];
    }
    if (f < 0.154) {
      const ridge = 0.94 + 0.06 * cos(38 * v);
      return [
        side * (0.208 + 0.195 * cos(a) * h * ridge),
        -0.303 + 0.141 * v,
        -0.12 + 0.31 * sin(a) * h * ridge,
        0.1 + 0.48 * pow(abs(cos(19 * v)), 4),
        side < 0 ? 7 : 8,
      ];
    }
    const x = abs(cos(a)) * h,
      y = v,
      z = sin(a) * h;
    const xp = pow(x, 0.89),
      yp = Math.sign(y) * pow(abs(y), 0.9);
    const i = Math.min(319, Math.floor(xp * 318 + 1));
    const j = Math.min(
      479,
      Math.max(0, Math.floor(239 - yp * 231 + side * 4 * sin(xp * 9))),
    );
    const fold = field[4 * (j * 320 + i)] / 255;
    const ridge =
      0.018 * cos(19 * x + 9 * y + 8 * z) + 0.015 * sin(22 * y + 12 * z + side);
    const radius = 0.935 + 0.065 * fold + ridge;
    const px =
      side *
      (0.016 + 0.69 * xp * radius * (1 + 0.075 * y) + 0.007 * sin(11 * y));
    const py =
      0.125 +
      0.475 * yp * radius -
      0.06 * xp +
      (0.07 * (1 - xp) ** 6 * (1 - y)) / 2 -
      (0.062 * (1 - xp) ** 10 * (1 + y)) / 2;
    const pz =
      0.63 *
      z *
      (0.84 + 0.16 * fold + ridge + 0.037 * sin(17 * y + cos(z * 9)));
    const region =
      1 + (side > 0 ? 1 : 0) + 2 * (py > 0.3 ? 0 : py > -0.018 ? 1 : 2);
    const shade = (0.004 + 1.16 * fold ** 2.2) * (0.33 + 0.67 * abs(z));
    return [px, py, pz, shade, region];
  };
}
// A continuous double ribbon marks nine milestones along a rising spiral.
export function passage(r: Random, step: number) {
  const marker = r() < 0.23;
  const t = marker ? Math.floor(r() * 9) / 8 : r();
  const a = t * 2.15 * tau - 0.85;
  const w = marker ? 0 : (r() - 0.5) * 0.3;
  const radius = 0.38 + 0.075 * cos(3 * PI * t) + w * cos(a * 1.5);
  const x = radius * cos(a),
    y = (t - 0.5) * 1.25 + w * sin(a * 1.5),
    z = radius * sin(a);
  const active = abs(t - step / 8) < 0.001;
  if (marker) {
    const angle = tau * r(),
      v = 2 * r() - 1,
      h = sqrt(1 - v * v),
      size = active ? 0.079 : 0.033;
    return [
      x + size * h * cos(angle),
      y + size * v,
      z + size * h * sin(angle),
      active ? 0.99 : 0.6,
      active ? 2 : 1,
      t,
    ];
  }
  return [
    x,
    y,
    z,
    0.13 + 0.44 * pow(abs(cos(w * 103)), 10),
    t < step / 8 ? 1 : 0,
    t,
  ];
}
