// AUREX — Север. Многоплановая гравюра для лицевой стороны карты.
// Все текстуры строятся детерминированно. Запуск из корня проекта.
import sharp from "sharp";
const width = 1600,
  height = 1000;
let seed = 51957;
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.min(1, Math.max(0, t));
const rgb = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const raw = Buffer.alloc(width * height * 3);
const noise = Array.from({ length: 65536 }, () => rnd() * 2 - 1);
const at = (x, y) => noise[(x & 255) + 256 * (y & 255)];
function n(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j;
  return mix(
    mix(at(i, j), at(i + 1, j), u),
    mix(at(i, j + 1), at(i + 1, j + 1), u),
    v,
  );
}
function rough(x, y) {
  let v = 0;
  for (let f = 1; f <= 128; f *= 2) v += n(x * f, y * f) / Math.pow(f, 0.81);
  return v;
}
function dot(x, y, c) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const i = (y * width + x) * 3;
  raw[i] = c[0];
  raw[i + 1] = c[1];
  raw[i + 2] = c[2];
}
const ink = [7, 38, 34],
  mist = [173, 202, 169],
  snow = [243, 223, 174];
for (let x = 0; x < width; x++) {
  for (let y = 0; y < height; y++) {
    const d = Math.hypot(x - 1130, y - 282),
      t = Math.exp(-d / 350);
    let c = rgb(
      [8, 46, 41],
      [100, 164, 132],
      y / 780 + t * 0.62 + n(x / 300, y / 75) * 0.048,
    );
    if (y % 6 === 0) c = rgb(c, [245, 224, 174], 0.18);
    if (d < 146) c = rgb([245, 219, 156], [205, 164, 97], y / 520);
    if (Math.abs(d - 162) < 1.9) c = rgb(c, snow, 0.55);
    dot(x, y, c);
  }
}
function ridge(points, x) {
  let k = 1;
  while (k < points.length - 1 && x > points[k][0]) k++;
  const [x0, y0] = points[k - 1],
    [x1, y1] = points[k];
  return mix(y0, y1, (x - x0) / (x1 - x0));
}
const lines = [
  [
    [0, 400],
    [230, 490],
    [480, 350],
    [656, 405],
    [770, 372],
    [1030, 485],
    [1320, 305],
    [1490, 394],
    [1600, 352],
  ],
  [
    [0, 615],
    [280, 458],
    [409, 530],
    [556, 454],
    [690, 486],
    [867, 320],
    [921, 350],
    [960, 285],
    [1140, 465],
    [1280, 508],
    [1374, 445],
    [1600, 391],
  ],
  [
    [0, 413],
    [401, 528],
    [660, 610],
    [800, 637],
    [1290, 526],
    [1570, 390],
    [1600, 415],
  ],
  [
    [0, 556],
    [330, 638],
    [790, 692],
    [1240, 565],
    [1600, 474],
  ],
  [
    [0, 600],
    [465, 690],
    [860, 792],
    [1220, 726],
    [1600, 520],
  ],
  [
    [0, 661],
    [680, 801],
    [930, 902],
    [1600, 750],
  ],
];
for (const [k, line] of lines.entries()) {
  for (let x = 0; x < width; x++) {
    const crest =
      ridge(line, x) +
      rough(x / (k < 2 ? 55 : 134), k * 13 + 0.2) * (k < 2 ? 32 : 17);
    for (let y = Math.floor(crest); y < height; y++) {
      const dep = y - crest;
      let c;
      if (k < 2) {
        const side = x < 960 ? 1 : -1;
        const u =
          x +
          side * (y - 330) * 0.53 +
          58 * n(x / 112, y / 180) +
          15 * n(x / 24, y / 32);
        const f = rough(u / 42, y / 116);
        const rock = rough(x / 16, y / 24);
        const slope = clamp(
          0.24 + 0.44 * f + 0.26 * rock + 0.15 * side - 0.002 * dep,
        );
        const dark = rgb([18, 64, 55], [94, 149, 123], slope);
        c = rgb(dark, snow, clamp((slope - 0.52) * 4 + 0.18 - dep / 280));
        if ((x + Math.floor(y * 0.68)) % 5 === 0) c = rgb(c, ink, 0.31);
        c = rgb(c, mist, dep / 440 + (k === 0 ? 0.34 : 0.02));
      } else {
        c = rgb(
          ink,
          [93, 153, 124],
          0.21 * (5 - k) + 0.002 * dep + 0.045 * n(x / 64, y / 16),
        );
      }
      dot(x, y, c);
    }
  }
  if (k >= 2) {
    for (let i = 0; i < 1800 / (k - 1); i++) {
      const x = Math.floor(rnd() * width),
        y = Math.floor(ridge(line, x) + rough(x / 134, k * 13 + 0.2) * 17 + 8);
      const h = Math.floor(
        (10 + rnd() * rnd() * 12) *
          (k - 1) ** 1.85 *
          (0.38 + (0.78 * x) / width),
      );
      const c = rgb(ink, [95, 159, 124], (5 - k) * 0.188 + rnd() * 0.07);
      for (let j = 0; j < h + 10; j++) {
        const w = Math.ceil(j * (0.05 + rnd() * 0.115));
        for (let dx = -w; dx <= w; dx++)
          dot(
            x + dx,
            y - h + j + Math.floor(Math.abs(dx) * 0.68 + rnd() * 3),
            c,
          );
      }
    }
  }
}
for (let i = 0; i < raw.length; i += 3) {
  const x = (i / 3) % width,
    y = Math.floor(i / 3 / width);
  const light = 0.37 + 0.63 * clamp(x / 810);
  const vignette = light * (1 - 0.57 * clamp((y - 506) / 460));
  const grain = 12 * (rnd() + rnd() - 1);
  for (let j = 0; j < 3; j++)
    raw[i + j] = Math.min(
      255,
      Math.max(
        0,
        Math.round(mix([2, 26, 23][j], raw[i + j], vignette) + grain),
      ),
    );
}
await sharp(raw, { raw: { width, height, channels: 3 } })
  .webp({ quality: 93 })
  .toFile("public/alpine.webp");
