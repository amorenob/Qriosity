/* ============================================================
   RegressionLoss — L2 chases outliers, L1 and Huber resist.
   A line is fit to the same points three times, minimizing MSE,
   MAE and Huber loss (real gradient-descent fits). Drag the
   highlighted outlier and watch which fits follow it. SVG,
   no external assets. React island.
   ============================================================ */
import { useMemo, useRef, useState, type CSSProperties } from 'react';

const W = 560, H = 300;
const XR = 2.2, YR = 2.2; // data coords span [−XR,XR] × [−YR,YR]

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* fixed inliers near y = 0.55x + 0.15 */
const BASE: [number, number][] = (() => {
  const rnd = rand(77);
  return Array.from({ length: 12 }, (_, i) => {
    const x = -1.9 + (i / 11) * 3.5 + (rnd() - 0.5) * 0.18;
    const y = 0.55 * x + 0.15 + (rnd() - 0.5) * 0.34;
    return [x, y] as [number, number];
  });
})();

type LossKind = 'l2' | 'l1' | 'huber';
const HUBER_D = 0.4;

const lossGrad = (kind: LossKind, r: number): number => {
  if (kind === 'l2') return 2 * r;
  if (kind === 'l1') return Math.sign(r);
  return Math.abs(r) <= HUBER_D ? 2 * r : 2 * HUBER_D * Math.sign(r); // huber
};

/* fit y = a·x + b by gradient descent on the chosen loss */
function fit(points: [number, number][], kind: LossKind): { a: number; b: number } {
  let a = 0, b = 0;
  const n = points.length;
  for (let it = 0; it < 600; it++) {
    let ga = 0, gb = 0;
    for (const [x, y] of points) {
      const g = lossGrad(kind, a * x + b - y);
      ga += g * x; gb += g;
    }
    const lr = 0.05;
    a -= (lr * ga) / n; b -= (lr * gb) / n;
  }
  return { a, b };
}

const toPx = (x: number, y: number): [number, number] =>
  [((x + XR) / (2 * XR)) * W, H - ((y + YR) / (2 * YR)) * H];
const fromPx = (px: number, py: number): [number, number] =>
  [(px / W) * 2 * XR - XR, ((H - py) / H) * 2 * YR - YR];

const FITS: { kind: LossKind; name: string; color: string; dash?: string }[] = [
  { kind: 'l2', name: 'L2 (MSE)', color: '#d65f3f' },
  { kind: 'l1', name: 'L1 (MAE)', color: '#2f7fb8', dash: '7 4' },
  { kind: 'huber', name: `Huber (δ=${HUBER_D})`, color: '#2f9e6e', dash: '2 4' },
];

export default function RegressionLoss() {
  const [outlier, setOutlier] = useState<[number, number]>([1.5, -1.8]);
  const dragging = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const points = useMemo(() => [...BASE, outlier], [outlier]);
  const fits = useMemo(() => FITS.map((f) => ({ ...f, ...fit(points, f.kind) })), [points]);

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const [x, y] = fromPx(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    setOutlier([Math.max(-XR + 0.1, Math.min(XR - 0.1, x)), Math.max(-YR + 0.1, Math.min(YR - 0.1, y))]);
  };

  const [ox, oy] = toPx(...outlier);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Regression losses vs an outlier</div>
        </div>
        <span style={s.eq}>three real GD fits, refit on every drag</span>
      </div>

      <svg ref={svgRef} width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', touchAction: 'none' }}
        onPointerMove={onMove}
        onPointerUp={() => { dragging.current = false; }}
        onPointerLeave={() => { dragging.current = false; }}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
        <line x1={toPx(0, 0)[0]} y1={0} x2={toPx(0, 0)[0]} y2={H} stroke="var(--line-soft)" />
        <line x1={0} y1={toPx(0, 0)[1]} x2={W} y2={toPx(0, 0)[1]} stroke="var(--line-soft)" />
        {/* fits */}
        {fits.map((f) => {
          const [x1, y1] = toPx(-XR, f.a * -XR + f.b);
          const [x2, y2] = toPx(XR, f.a * XR + f.b);
          return <line key={f.kind} x1={x1} y1={y1} x2={x2} y2={y2} stroke={f.color} strokeWidth={2.4} strokeDasharray={f.dash} />;
        })}
        {/* inliers */}
        {BASE.map(([x, y], i) => {
          const [px, py] = toPx(x, y);
          return <circle key={i} cx={px} cy={py} r={4} fill="var(--ink)" opacity={0.55} />;
        })}
        {/* the draggable outlier */}
        <g style={{ cursor: 'grab' }}
          onPointerDown={(e) => { dragging.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); }}>
          <circle cx={ox} cy={oy} r={13} fill="var(--accent)" opacity={0.15} />
          <circle cx={ox} cy={oy} r={6.5} fill="var(--accent)" stroke="#fff" strokeWidth={2} />
          <text x={ox} y={oy - 14} textAnchor="middle" style={s.dragLabel}>drag me</text>
        </g>
      </svg>

      <div style={s.legendRow}>
        {fits.map((f) => (
          <span key={f.kind} style={s.legendItem}>
            <span style={{ ...s.swatch, background: f.color }} />
            {f.name}
            <span style={s.fitVal}>ŷ = {f.a.toFixed(2)}x {f.b >= 0 ? '+' : '−'} {Math.abs(f.b).toFixed(2)}</span>
          </span>
        ))}
      </div>

      <div style={s.hint}>
        Drag the highlighted point far off the trend. The <b>L2</b> fit chases it —
        squared error makes one point 4 units away hurt as much as sixteen points 1
        unit away, so the gradient is dominated by whoever is most wrong. <b>L1</b>'s
        pull is the same (±1) no matter how far the outlier sits, so the fit barely
        moves; <b>Huber</b> is quadratic near zero (smooth optimization) and linear
        beyond δ (outlier resistance) — the standard compromise, used as smooth-L1 for
        bounding-box regression in detectors. The lesson generalizes: your loss is a
        statement about your noise.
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
  eq: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--accent-ink)', background: 'var(--accent-wash)', padding: '6px 12px', borderRadius: 99, alignSelf: 'center' },

  dragLabel: { fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: 'var(--accent-ink)' },

  legendRow: { display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', margin: '12px 0 2px', fontSize: 12.5, color: 'var(--ink-soft)' },
  legendItem: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 },
  swatch: { width: 14, height: 4, borderRadius: 2, display: 'inline-block' },
  fitVal: { fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 600, color: 'var(--ink-faint)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
