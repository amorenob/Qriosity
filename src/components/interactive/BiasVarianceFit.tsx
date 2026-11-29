/* ============================================================
   BiasVarianceFit — the classic U-curve, computed live.
   Polynomials of increasing degree are least-squares-fit (real
   normal-equation solves) to noisy samples of a hidden function;
   train error falls forever, validation error traces the U.
   SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const PW = 320, PH = 240;       // fit plot
const EW = 240, EH = 240;       // error plot
const MAXD = 9;

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const truth = (x: number) => 0.5 + 0.36 * Math.sin(2.1 * Math.PI * x);

type Pt = [number, number];
const DATA: { train: Pt[]; val: Pt[] } = (() => {
  const rnd = rand(2024);
  const noise = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.105;
  const mk = (n: number): Pt[] =>
    Array.from({ length: n }, (_, i) => {
      const x = (i + 0.5) / n + (rnd() - 0.5) * 0.04;
      return [Math.min(1, Math.max(0, x)), truth(x) + noise()] as Pt;
    });
  return { train: mk(16), val: mk(16) };
})();

/* least-squares polynomial fit via normal equations + tiny ridge */
function polyfit(pts: Pt[], d: number): number[] {
  const n = d + 1;
  const A: number[][] = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (const [x, y] of pts) {
    const pow: number[] = [1];
    for (let k = 1; k < n; k++) pow.push(pow[k - 1] * x);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) A[i][j] += pow[i] * pow[j];
      A[i][n] += pow[i] * y;
    }
  }
  for (let i = 0; i < n; i++) A[i][i] += 1e-9; // numerical safety
  // gaussian elimination with partial pivoting
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    for (let r = 0; r < n; r++) {
      if (r === col || Math.abs(A[col][col]) < 1e-15) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c <= n; c++) A[r][c] -= f * A[col][c];
    }
  }
  return A.map((row, i) => row[n] / (Math.abs(row[i]) < 1e-15 ? 1 : row[i]));
}

const evalPoly = (c: number[], x: number) => {
  let acc = 0, p = 1;
  for (const ci of c) { acc += ci * p; p *= x; }
  return acc;
};

const rmse = (c: number[], pts: Pt[]) =>
  Math.sqrt(pts.reduce((a, [x, y]) => a + (evalPoly(c, x) - y) ** 2, 0) / pts.length);

export default function BiasVarianceFit() {
  const [deg, setDeg] = useState(3);

  const fits = useMemo(() => Array.from({ length: MAXD + 1 }, (_, d) => polyfit(DATA.train, d)), []);
  const errs = useMemo(() => fits.map((c) => ({ train: rmse(c, DATA.train), val: rmse(c, DATA.val) })), [fits]);
  const bestD = useMemo(() => errs.reduce((b, e, d) => (e.val < errs[b].val ? d : b), 0), [errs]);

  const coef = fits[deg];

  /* fit-plot helpers (x∈[0,1], y∈[-0.1, 1.1]) */
  const fx = (x: number) => x * (PW - 24) + 12;
  const fy = (y: number) => PH - 14 - ((y + 0.1) / 1.2) * (PH - 28);
  const fitPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
      const x = i / 160;
      pts.push(`${fx(x)},${fy(Math.min(1.1, Math.max(-0.1, evalPoly(coef, x))))}`);
    }
    return 'M' + pts.join(' L');
  }, [coef]);
  const truthPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
      const x = i / 160;
      pts.push(`${fx(x)},${fy(truth(x))}`);
    }
    return 'M' + pts.join(' L');
  }, []);

  /* error-plot helpers */
  const maxErr = Math.min(0.5, Math.max(...errs.map((e) => Math.max(e.train, e.val)))) * 1.1;
  const ex = (d: number) => 34 + (d / MAXD) * (EW - 48);
  const ey = (e: number) => EH - 26 - (Math.min(e, maxErr) / maxErr) * (EH - 44);
  const errPath = (key: 'train' | 'val') => 'M' + errs.map((e, d) => `${ex(d)},${ey(e[key])}`).join(' L');

  const verdict = deg < bestD - 1 ? ['underfitting — too rigid for the trend', '#b48608']
    : deg > bestD + 1 ? ['overfitting — bending around the noise', '#b4451f']
    : ['the sweet spot — follows the trend, ignores the noise', 'var(--live)'];

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Bias–variance, the U-curve</div>
        </div>
        <span style={{ ...s.eq, color: verdict[1] as string, background: 'var(--paper-2)' }}>{verdict[0]}</span>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Degree-{deg} fit<span style={s.shape}>{DATA.train.length} train · {DATA.val.length} val pts</span></figcaption>
          <svg width={PW} height={PH} style={s.svg}>
            <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
            <path d={truthPath} fill="none" stroke="var(--line)" strokeWidth={1.6} strokeDasharray="4 4" />
            <path d={fitPath} fill="none" stroke="var(--accent)" strokeWidth={2.4} />
            {DATA.train.map(([x, y], i) => (
              <circle key={'t' + i} cx={fx(x)} cy={fy(y)} r={3.8} fill="var(--ink)" opacity={0.7} />
            ))}
            {DATA.val.map(([x, y], i) => (
              <circle key={'v' + i} cx={fx(x)} cy={fy(y)} r={3.8} fill="none" stroke="#d65f3f" strokeWidth={1.8} />
            ))}
          </svg>
        </figure>

        <figure style={s.fig}>
          <figcaption style={s.cap}>Error vs capacity<span style={s.shape}>RMSE, degree 0–{MAXD}</span></figcaption>
          <svg width={EW} height={EH} style={s.svg}>
            <rect x={0.5} y={0.5} width={EW - 1} height={EH - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
            <path d={errPath('train')} fill="none" stroke="var(--ink)" strokeWidth={2} opacity={0.65} />
            <path d={errPath('val')} fill="none" stroke="#d65f3f" strokeWidth={2.2} />
            {errs.map((e, d) => (
              <g key={d}>
                <circle cx={ex(d)} cy={ey(e.train)} r={2.6} fill="var(--ink)" opacity={0.65} />
                <circle cx={ex(d)} cy={ey(e.val)} r={2.6} fill="#d65f3f" />
              </g>
            ))}
            {/* current-degree marker */}
            <line x1={ex(deg)} y1={14} x2={ex(deg)} y2={EH - 22} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="3 3" />
            {errs.map((_, d) => (
              <text key={d} x={ex(d)} y={EH - 8} textAnchor="middle" style={s.axLabel}>{d}</text>
            ))}
          </svg>
        </figure>
      </div>

      <div style={s.legendRow}>
        <span style={s.legendItem}><span style={{ ...s.dotSwatch, background: 'var(--ink)', opacity: 0.7 }} />train points / error</span>
        <span style={s.legendItem}><span style={{ ...s.dotSwatch, border: '2px solid #d65f3f', background: 'transparent' }} />validation points / error</span>
        <span style={s.legendItem}><span style={{ ...s.swatch, background: 'var(--line)' }} />hidden truth</span>
        <span style={s.probeBadge}>val error is lowest at degree {bestD}</span>
      </div>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Model capacity (polynomial degree)</span>
            <span style={s.sliderVal}>d = {deg} · train {errs[deg].train.toFixed(3)} · val {errs[deg].val.toFixed(3)}</span>
          </div>
          <input type="range" min={0} max={MAXD} step={1} value={deg}
            onChange={(e) => setDeg(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.hint}>
        Slide capacity up and watch the two errors part ways: <b>train error falls
        forever</b> (more wiggle always fits the seen points better) while{' '}
        <b>validation error makes a U</b> — falling while the model learns the trend,
        rising once it starts memorizing this particular noise. Everything in this
        chapter — weight decay, dropout, early stopping, augmentation — is a way of
        sitting near the U's bottom while keeping a big model. (And in the modern
        overparameterized regime the story grows a second act: see the Deep dive.)
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  eq: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  stage: { display: 'flex', gap: 18, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  svg: { display: 'block' },
  axLabel: { fontFamily: 'var(--mono)', fontSize: 9, fill: 'var(--ink-faint)' },

  legendRow: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', margin: '8px 0 12px', fontSize: 12.5, color: 'var(--ink-soft)' },
  legendItem: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  swatch: { width: 14, height: 4, borderRadius: 2, display: 'inline-block' },
  dotSwatch: { width: 10, height: 10, borderRadius: 99, display: 'inline-block' },
  probeBadge: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '3px 10px', borderRadius: 99, marginLeft: 'auto' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '2px 0 4px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
