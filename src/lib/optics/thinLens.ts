/* ============================================================
   Paraxial thin-lens equation, aperture, circle of confusion,
   and depth of field (pure physics, all lengths in mm unless noted).
   References:
   - Hecht, Optics (5th ed.), ch. 5 (thin-lens equation).
   - Ray, Applied Photographic Optics (3rd ed.), ch. 22 (DoF & CoC).
   - Szeliski, Computer Vision (2nd ed., 2022), §2.2.3.
   ============================================================ */

/** Image distance z_i (mm) from the thin-lens equation 1/z_o + 1/z_i = 1/f. */
export function imageDistanceMm(focalLengthMm: number, objectDistMm: number): number {
  if (focalLengthMm <= 0) throw new RangeError('Focal length must be positive.');
  if (objectDistMm <= focalLengthMm) {
    throw new RangeError('Object distance must exceed focal length for a real image.');
  }
  return (focalLengthMm * objectDistMm) / (objectDistMm - focalLengthMm);
}

/** Entrance-pupil (aperture) diameter D = f / N in mm. */
export function apertureDiameterMm(focalLengthMm: number, fNumber: number): number {
  if (fNumber <= 0) throw new RangeError('f-number must be positive.');
  return focalLengthMm / fNumber;
}

/** Lateral magnification m = -z_i / z_o (negative for an inverted real image). */
export function lateralMagnification(focalLengthMm: number, objectDistMm: number): number {
  const zi = imageDistanceMm(focalLengthMm, objectDistMm);
  return -zi / objectDistMm;
}

/**
 * Geometric circle of confusion diameter c (mm) on a sensor focused at `focusDistMm`
 * for a point located at `pointDistMm`:
 *   c = D * |z_i - z_s| / z_i
 */
export function circleOfConfusionMm(
  focalLengthMm: number,
  fNumber: number,
  focusDistMm: number,
  pointDistMm: number,
): number {
  const D = apertureDiameterMm(focalLengthMm, fNumber);
  const zs = imageDistanceMm(focalLengthMm, focusDistMm);
  const zi = imageDistanceMm(focalLengthMm, pointDistMm);
  return (D * Math.abs(zi - zs)) / zi;
}

export interface DepthOfFieldResult {
  /** Hyperfocal distance H (mm). */
  hyperfocalMm: number;
  /** Near sharpness limit D_n (mm). */
  nearMm: number;
  /** Far sharpness limit D_f (mm); Infinity if focusDistMm >= hyperfocalMm. */
  farMm: number;
  /** Total depth of field (mm); Infinity if farMm is Infinity. */
  totalMm: number;
}

/**
 * Exact paraxial thin-lens depth of field for acceptable blur diameter `maxCocMm`
 * (conventionally 0.03 mm for a 35 mm full-frame sensor).
 */
export function depthOfFieldMm(
  focalLengthMm: number,
  fNumber: number,
  focusDistMm: number,
  maxCocMm = 0.03,
): DepthOfFieldResult {
  const f = focalLengthMm;
  const H = f + (f * f) / (fNumber * maxCocMm);
  const nearMm = (focusDistMm * (H - f)) / (H + focusDistMm - 2 * f);
  const denomFar = H - focusDistMm;
  const farMm = denomFar <= 0 ? Number.POSITIVE_INFINITY : (focusDistMm * (H - f)) / denomFar;
  const totalMm = Number.isFinite(farMm) ? farMm - nearMm : Number.POSITIVE_INFINITY;
  return { hyperfocalMm: H, nearMm, farMm, totalMm };
}

/**
 * Relative light gathered by f-number N compared to reference f-number N_ref:
 *   ratio = (N_ref / N)^2
 * Increasing N by sqrt(2) (one full stop) halves the light.
 */
export function relativeLightCollected(fNumber: number, refFNumber = 2): number {
  return (refFNumber / fNumber) ** 2;
}
