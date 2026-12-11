/**
 * Bead loops of other shapes (from the «تسبيح الزهراء» video): a tall oval, a wide rounded
 * oval and an infinity sign, one per dhikr. Coordinates fit the ring's viewBox (-160 … 160).
 * Point 0 is the head bead (at the bottom, or the middle of the infinity sign); then the beads.
 */

const CURVES = [
  // tall oval, from the bottom
  (t) => ({ x: 112 * Math.sin(t), y: 146 * Math.cos(t) }),
  // wide rounded oval (superellipse), from the bottom
  (t) => {
    const p = (v) => Math.sign(v) * Math.abs(v) ** (2 / 3);
    return { x: 150 * p(Math.sin(t)), y: 92 * p(Math.cos(t)) };
  },
  // infinity (lemniscate), from the crossing
  (t) => {
    const s = t + Math.PI / 2;
    const d = 1 + Math.sin(s) ** 2;
    return { x: (152 * Math.cos(s)) / d, y: (152 * 1.35 * Math.sin(s) * Math.cos(s)) / d };
  },
];

export const SHAPE_COUNT = CURVES.length;

/** n beads + the head, evenly spaced along shape `shape`; also the loop's length. */
export function shapePoints(shape, n) {
  const f = CURVES[((shape % CURVES.length) + CURVES.length) % CURVES.length];
  const M = 720;
  const pts = [];
  const acc = [0];
  for (let i = 0; i <= M; i++) {
    pts.push(f((i / M) * Math.PI * 2));
    if (i) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const length = acc[M];
  const out = [];
  let j = 0;
  for (let k = 0; k <= n; k++) {
    const want = (k / (n + 1)) * length;
    while (j < M && acc[j + 1] < want) j++;
    const span = acc[j + 1] - acc[j] || 1;
    const u = (want - acc[j]) / span;
    out.push({ x: pts[j].x + (pts[j + 1].x - pts[j].x) * u, y: pts[j].y + (pts[j + 1].y - pts[j].y) * u });
  }
  return { points: out, length, path: pts };
}

/**
 * A point at any fraction of the way round a shape (0 = the head's place, 1 = back to it),
 * so the beads can slide along it.
 */
export function shapeTrack(shape) {
  const f = CURVES[((shape % CURVES.length) + CURVES.length) % CURVES.length];
  const M = 720;
  const pts = [];
  const acc = [0];
  for (let i = 0; i <= M; i++) {
    pts.push(f((i / M) * Math.PI * 2));
    if (i) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const length = acc[M];
  return (u) => {
    const want = (((u % 1) + 1) % 1) * length;
    let lo = 0;
    let hi = M;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (acc[mid] <= want) lo = mid; else hi = mid;
    }
    const span = acc[lo + 1] - acc[lo] || 1;
    const t = (want - acc[lo]) / span;
    return { x: pts[lo].x + (pts[lo + 1].x - pts[lo].x) * t, y: pts[lo].y + (pts[lo + 1].y - pts[lo].y) * t };
  };
}

/**
 * Where a bead sits when `count` of the n beads are counted, as a fraction of the way round,
 * going the way the beads flow (bottom → left → top → right). The string turns one place per
 * tasbih: the bead just counted is always at the bottom (u = 0), the head with its tassel leads
 * the counted beads round. bead = -1 is the head.
 */
export function slidePlace(bead, count, n) {
  const slot = bead < 0 ? count : count - bead - 1;
  const s = ((slot % (n + 1)) + (n + 1)) % (n + 1);
  return 1 - s / (n + 1);
}
