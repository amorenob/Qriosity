/* ============================================================
   Pinhole camera geometry & perspective projection (pure math).
   Model: ideal pinhole at origin, optical axis along +Z,
   image plane at distance f (focal length in mm).
   Reference: Szeliski, Computer Vision: Algorithms and
   Applications (2nd ed., 2022), §2.1.5.
   ============================================================ */

export type Vec3 = [x: number, y: number, z: number];
export type Vec2 = [u: number, v: number];
export type Edge3 = [a: Vec3, b: Vec3];

/**
 * Perspective projection onto a sensor plane (in mm).
 * When `inverted` is true (physical sensor behind pinhole), coordinates negate:
 *   u = -f * X / Z, v = -f * Y / Z
 * When `inverted` is false (virtual upright plane in front of pinhole):
 *   u =  f * X / Z, v =  f * Y / Z
 */
export function projectPointMm(
  [X, Y, Z]: Vec3,
  focalLengthMm: number,
  inverted = false,
): Vec2 {
  if (Z <= 0) {
    throw new RangeError('Depth Z must be strictly positive in front of the pinhole.');
  }
  const sgn = inverted ? -1 : 1;
  return [sgn * focalLengthMm * (X / Z), sgn * focalLengthMm * (Y / Z)];
}

/**
 * Project a 3D point into 2D SVG pixel coordinates centered at (cx, cy).
 * +Y in world points up; +y in SVG points down.
 */
export function projectPointPx(
  p: Vec3,
  focalLengthMm: number,
  pxPerMm: number,
  cx: number,
  cy: number,
  inverted = false,
): Vec2 {
  const [uMm, vMm] = projectPointMm(p, focalLengthMm, inverted);
  return [cx + uMm * pxPerMm, cy - vMm * pxPerMm];
}

/** Projected linear size on the sensor (mm) of an object of height H at distance Z. */
export function projectedHeightMm(
  objectHeightM: number,
  focalLengthMm: number,
  distanceM: number,
): number {
  return (focalLengthMm * objectHeightM) / distanceM;
}

/** Focal length (mm) needed to preserve a locked f/Z ratio during a dolly zoom. */
export function dollyFocalLengthMm(lockedRatioMmPerM: number, distanceM: number): number {
  return lockedRatioMmPerM * distanceM;
}

/** Field of view in degrees along a sensor dimension (height or width in mm). */
export function fieldOfViewDeg(focalLengthMm: number, sensorDimMm: number): number {
  return (2 * Math.atan(sensorDimMm / (2 * focalLengthMm)) * 180) / Math.PI;
}

/**
 * Wireframe house centered horizontally at X = 0, floor Y = -1 m, eave Y = +1 m,
 * roof apex Y = +1.8 m (total height 2.8 m), front face at `z` m, depth 2 m.
 */
export function houseEdges(z: number): Edge3[] {
  const front = z;
  const back = z + 2;
  const F = (x: number, y: number): Vec3 => [x, y, front];
  const B = (x: number, y: number): Vec3 => [x, y, back];
  const edges: Edge3[] = [];

  for (const P of [F, B]) {
    edges.push(
      [P(-1, -1), P(1, -1)],
      [P(1, -1), P(1, 1)],
      [P(1, 1), P(-1, 1)],
      [P(-1, 1), P(-1, -1)],
      [P(-1, 1), P(0, 1.8)],
      [P(0, 1.8), P(1, 1)],
    );
  }
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as [number, number][]) {
    edges.push([F(x, y), B(x, y)]);
  }
  edges.push([F(0, 1.8), B(0, 1.8)]);
  // Door on the front wall (orientation cue showing inversion on the physical sensor)
  edges.push(
    [F(-0.26, -1), F(-0.26, -0.15)],
    [F(-0.26, -0.15), F(0.26, -0.15)],
    [F(0.26, -0.15), F(0.26, -1)],
  );
  return edges;
}

/**
 * Background reference cube placed `separation` metres behind the house (default 6 m),
 * offset to the right so foreground/background perspective scaling is clear.
 */
export function backgroundCubeEdges(z: number, separation = 6): Edge3[] {
  const cz = z + separation;
  const s = 0.8;
  const cx = 2.2;
  const cy = -0.2;
  const P = (x: number, y: number, zz: number): Vec3 => [cx + x * s, cy + y * s, zz];
  const front = cz;
  const back = cz + 2 * s;
  const edges: Edge3[] = [];

  for (const zz of [front, back]) {
    edges.push(
      [P(-1, -1, zz), P(1, -1, zz)],
      [P(1, -1, zz), P(1, 1, zz)],
      [P(1, 1, zz), P(-1, 1, zz)],
      [P(-1, 1, zz), P(-1, -1, zz)],
    );
  }
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as [number, number][]) {
    edges.push([P(x, y, front), P(x, y, back)]);
  }
  return edges;
}
