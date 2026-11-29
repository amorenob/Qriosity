/* ============================================================
   Poisson-Gaussian sensor noise model (pure math + deterministic sampling).
   Model: I = Poisson(lambda) + Normal(0, sigma_r^2)
   References:
   - Nakamura (ed.), Image Sensors and Signal Processing for Digital Still Cameras.
   - Foi et al., "Practical Poissonian-Gaussian Noise Modeling and Fitting
     for Single-Image Raw-Data", IEEE TIP 17(10), 2008.
   ============================================================ */

/** Total noise variance (electrons^2 or photons^2): shot (lambda) + read (sigma_r^2). */
export function noiseVariance(meanPhotons: number, readNoiseSigma: number): number {
  return Math.max(0, meanPhotons) + readNoiseSigma * readNoiseSigma;
}

/** Linear signal-to-noise ratio: SNR = lambda / sqrt(lambda + sigma_r^2). */
export function snrLinear(meanPhotons: number, readNoiseSigma: number): number {
  const denom = Math.sqrt(noiseVariance(meanPhotons, readNoiseSigma));
  if (denom === 0) return 0;
  return meanPhotons / denom;
}

/** Signal-to-noise ratio in decibels: 20 * log10(SNR). */
export function snrDb(meanPhotons: number, readNoiseSigma: number): number {
  const lin = snrLinear(meanPhotons, readNoiseSigma);
  if (lin <= 0) return Number.NEGATIVE_INFINITY;
  return 20 * Math.log10(lin);
}

/** Anscombe variance-stabilizing transform for Poisson counts: 2 * sqrt(x + 3/8). */
export function anscombeTransform(x: number): number {
  return 2 * Math.sqrt(Math.max(0, x) + 0.375);
}

/** Deterministic PRNG (Mulberry32) so rendered noise patches never flicker on re-render. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sample a standard normal via Box-Muller using a deterministic uniform stream. */
function sampleNormal(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Exact Knuth Poisson sampler for small lambda, normal approximation for large lambda (>30). */
function samplePoisson(lambda: number, rand: () => number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) {
    return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * sampleNormal(rand)));
  }
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

/**
 * Generate a normalized [0, 1] synthetic grayscale calibration chart
 * (step wedge + circle target) for visualizing shot & read noise.
 */
export function createCalibrationPatch(width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  const cx = width * 0.5;
  const cy = height * 0.42;
  const rOuter = Math.min(width, height) * 0.28;
  const rInner = rOuter * 0.48;

  for (let y = 0; y < height; y++) {
    const isStrip = y >= Math.floor(height * 0.78);
    for (let x = 0; x < width; x++) {
      let val = 0.22;
      if (isStrip) {
        // 6-step reflectance wedge from 0.08 to 0.92
        const bin = Math.min(5, Math.floor((x / width) * 6));
        val = 0.08 + (bin / 5) * 0.84;
      } else {
        const d = Math.hypot(x - cx, y - cy);
        if (d < rInner) val = 0.88;
        else if (d < rOuter) val = 0.52;
      }
      out[y * width + x] = val;
    }
  }
  return out;
}

/**
 * Simulate Poisson shot noise + Gaussian read noise on a normalized reflectance patch,
 * where peak white (1.0) corresponds to `peakPhotons` expected photons.
 * Returns normalized display intensities in [0, 1].
 */
export function simulateNoisyPatch(
  reflectance: Float32Array,
  peakPhotons: number,
  readNoiseSigma: number,
  seed = 1337,
): Float32Array {
  const rand = mulberry32(seed);
  const out = new Float32Array(reflectance.length);
  const scale = Math.max(1, peakPhotons);

  for (let i = 0; i < reflectance.length; i++) {
    const expected = reflectance[i] * scale;
    const photons = samplePoisson(expected, rand);
    const read = readNoiseSigma > 0 ? readNoiseSigma * sampleNormal(rand) : 0;
    out[i] = Math.min(1, Math.max(0, (photons + read) / scale));
  }
  return out;
}
