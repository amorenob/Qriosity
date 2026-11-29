/* ============================================================
   RGGB Bayer color filter array sampling & demosaicing (pure).
   Reference:
   - Bayer, "Color imaging array", US Patent 3,971,065 (1976).
   - Szeliski, Computer Vision (2nd ed., 2022), §2.3.2 & §10.3.1.
   ============================================================ */

export type DemosaicAlgo = 'nearest' | 'bilinear';

/** Channel recorded at photosite (x, y) under an RGGB Bayer mosaic: 0=R, 1=G, 2=B. */
export function bayerChannel(x: number, y: number): 0 | 1 | 2 {
  if (y % 2 === 0) return x % 2 === 0 ? 0 : 1;
  return x % 2 === 0 ? 1 : 2;
}

/** Count R, G, B photosites across a size x size sensor. */
export function bayerChannelCounts(size: number): { r: number; g: number; b: number; total: number } {
  let r = 0;
  let g = 0;
  let b = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ch = bayerChannel(x, y);
      if (ch === 0) r++;
      else if (ch === 1) g++;
      else b++;
    }
  }
  return { r, g, b, total: size * size };
}

/**
 * Deterministic synthetic RGB scene (values in [0, 1], packed RGBRGB...):
 * sky-to-ground gradient, sun, crisp red-roofed house, green tree, and fine picket stripes
 * so edge fringing and aliasing differences between algorithms are plainly visible.
 */
export function createTruthScene(size = 36): Float32Array {
  const img = new Float32Array(size * size * 3);
  const put = (x: number, y: number, r: number, g: number, b: number) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 3;
    img[i] = r;
    img[i + 1] = g;
    img[i + 2] = b;
  };
  const s = size / 36;

  for (let y = 0; y < size; y++) {
    const t = y / (size - 1);
    for (let x = 0; x < size; x++) {
      let r = 0.46 + 0.28 * t;
      let g = 0.64 - 0.14 * t;
      let b = 0.94 - 0.62 * t;
      if (t > 0.72) {
        r = 0.56;
        g = 0.44;
        b = 0.28;
      }
      put(x, y, r, g, b);
    }
  }

  // Sun
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - 28 * s, y - 7 * s) < 4 * s) put(x, y, 1, 0.9, 0.3);
    }
  }

  // House body
  for (let y = Math.round(16 * s); y < Math.round(26 * s); y++) {
    for (let x = Math.round(6 * s); x < Math.round(16 * s); x++) {
      put(x, y, 0.94, 0.92, 0.86);
    }
  }

  // Red pitched roof (high-contrast diagonal edge — reveals demosaicing fringes)
  for (let y = Math.round(11 * s); y < Math.round(16 * s); y++) {
    const half = Math.round((y / s - 10 + 1) * s);
    const center = Math.round(11 * s);
    for (let x = center - half; x <= center + half - 1; x++) {
      put(x, y, 0.86, 0.16, 0.13);
    }
  }

  // Tree trunk & canopy
  for (let y = Math.round(19 * s); y < Math.round(26 * s); y++) {
    for (let x = Math.round(24 * s); x < Math.round(26 * s); x++) {
      put(x, y, 0.42, 0.27, 0.14);
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - 24.5 * s, y - 15 * s) < 5.4 * s) {
        put(x, y, 0.13, 0.55, 0.19);
      }
    }
  }

  return img;
}

/** Sample a full RGB image through the RGGB Bayer filter array (1 value per photosite). */
export function sampleBayer(rgb: Float32Array, size: number): Float32Array {
  const raw = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      raw[idx] = rgb[idx * 3 + bayerChannel(x, y)];
    }
  }
  return raw;
}

/** Visualize the single-channel raw mosaic by tinting each photosite with its filter color. */
export function tintRawMosaic(raw: Float32Array, size: number): Float32Array {
  const rgb = new Float32Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      rgb[idx * 3 + bayerChannel(x, y)] = raw[idx];
    }
  }
  return rgb;
}

/** Reconstruct full RGB from raw RGGB measurements via nearest-neighbor or bilinear interpolation. */
export function demosaic(raw: Float32Array, size: number, algo: DemosaicAlgo): Float32Array {
  const out = new Float32Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      for (let c = 0; c < 3; c++) {
        const outIdx = (y * size + x) * 3 + c;
        if (bayerChannel(x, y) === c) {
          out[outIdx] = raw[y * size + x];
          continue;
        }
        if (algo === 'nearest') {
          let best = 0;
          let bestDistSq = Number.POSITIVE_INFINITY;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
              if (bayerChannel(nx, ny) !== c) continue;
              const d2 = dx * dx + dy * dy;
              if (d2 < bestDistSq) {
                bestDistSq = d2;
                best = raw[ny * size + nx];
              }
            }
          }
          out[outIdx] = best;
        } else {
          let sum = 0;
          let count = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
              if (bayerChannel(nx, ny) !== c) continue;
              sum += raw[ny * size + nx];
              count++;
            }
          }
          out[outIdx] = count > 0 ? sum / count : 0;
        }
      }
    }
  }
  return out;
}

/** Mean absolute reconstruction error per channel scaled to 8-bit units (0..255). */
export function meanAbsoluteError255(truth: Float32Array, reconstructed: Float32Array): number {
  let err = 0;
  for (let i = 0; i < truth.length; i++) {
    err += Math.abs(truth[i] - reconstructed[i]);
  }
  return (err / truth.length) * 255;
}
