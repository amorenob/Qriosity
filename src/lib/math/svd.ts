/* ============================================================
   Singular Value Decomposition (Jacobi eigensolver on AᵀA)
   and low-rank image approximation.
   ============================================================ */

export const SVD_N = 56;

export interface SvdDecomposition {
  n: number;
  sigma: number[];
  cum: Float64Array[];
}

/** Synthetic N×N image with low-rank bands/ramp + high-rank disc/diagonal. */
export function makeSvdBaseImage(n: number = SVD_N): Float64Array {
  const img = new Float64Array(n * n);
  const scale = n / 56;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let v = 0.35 + 0.3 * (x / n);
      v += 0.18 * Math.sin((y / scale) * 0.45);
      if (x > 8 * scale && x < 22 * scale && y > 6 * scale && y < 50 * scale) v += 0.22;
      if (Math.hypot(x - 38 * scale, y - 20 * scale) < 9 * scale) v = 0.92;
      if (Math.abs((x - 6 * scale) - (y - 30 * scale) * 1.1) < 2 * scale && y > 28 * scale) v = 0.05;
      img[y * n + x] = Math.min(1, Math.max(0, v));
    }
  }
  return img;
}

/** Jacobi symmetric eigendecomposition of an n×n matrix S. */
export function jacobiEig(S: Float64Array, n: number): { vals: Float64Array; vecs: Float64Array } {
  const a = Float64Array.from(S);
  const v = new Float64Array(n * n);
  for (let i = 0; i < n; i++) v[i * n + i] = 1;

  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        off += a[p * n + q] * a[p * n + q];
      }
    }
    if (off < 1e-12) break;

    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p * n + q];
        if (Math.abs(apq) < 1e-14) continue;
        const app = a[p * n + p];
        const aqq = a[q * n + q];
        const tau = (aqq - app) / (2 * apq);
        const t = Math.sign(tau || 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        for (let k = 0; k < n; k++) {
          const akp = a[k * n + p];
          const akq = a[k * n + q];
          a[k * n + p] = c * akp - s * akq;
          a[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p * n + k];
          const aqk = a[q * n + k];
          a[p * n + k] = c * apk - s * aqk;
          a[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k * n + p];
          const vkq = v[k * n + q];
          v[k * n + p] = c * vkp - s * vkq;
          v[k * n + q] = s * vkp + c * vkq;
        }
      }
    }
  }

  const vals = new Float64Array(n);
  for (let i = 0; i < n; i++) vals[i] = a[i * n + i];
  return { vals, vecs: v };
}

/** Full SVD of an n×n square matrix returning sorted singular values & cumulative rank-k approximations. */
export function computeSvd(A: Float64Array, n: number = Math.round(Math.sqrt(A.length))): SvdDecomposition {
  const S = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let acc = 0;
      for (let k = 0; k < n; k++) acc += A[k * n + i] * A[k * n + j];
      S[i * n + j] = acc;
      S[j * n + i] = acc;
    }
  }

  const { vals, vecs } = jacobiEig(S, n);
  const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => vals[q] - vals[p]);
  const sigma = order.map((i) => Math.sqrt(Math.max(0, vals[i])));

  const cum: Float64Array[] = [];
  let acc = new Float64Array(n * n);
  for (let r = 0; r < n; r++) {
    const col = order[r];
    const sv = sigma[r];
    const vcol = new Float64Array(n);
    for (let i = 0; i < n; i++) vcol[i] = vecs[i * n + col];
    const u = new Float64Array(n);
    if (sv > 1e-9) {
      for (let i = 0; i < n; i++) {
        let t = 0;
        for (let k = 0; k < n; k++) t += A[i * n + k] * vcol[k];
        u[i] = t / sv;
      }
    }
    const next = Float64Array.from(acc);
    for (let i = 0; i < n; i++) {
      const su = sv * u[i];
      for (let j = 0; j < n; j++) next[i * n + j] += su * vcol[j];
    }
    cum.push(next);
    acc = next;
  }
  return { n, sigma, cum };
}

/** Fraction of Frobenius energy captured by top-k singular values, in [0, 1]. */
export function energyCaptured(sigma: number[], k: number): number {
  const tot = sigma.reduce((a, s) => a + s * s, 0);
  if (tot === 0) return 1;
  const kept = sigma.slice(0, k).reduce((a, s) => a + s * s, 0);
  return kept / tot;
}
