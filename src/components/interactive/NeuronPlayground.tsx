/* ============================================================
   NeuronPlayground — one artificial neuron is one line.
   Drag w₁, w₂ and b; the decision boundary of σ(w·x + b) moves
   over a 2D point cloud, with live accuracy. A "train" button
   runs logistic-regression gradient descent so you can watch
   the line learn. SVG, no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const W = 340, H = 300;          // plot px
const RANGE = 3;                  // data coords span [-RANGE, RANGE]

const C0 = '#d65f3f';             // class 0 (warm)
const C1 = '#2f7fb8';             // class 1 (cool)

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

type Pt = { x: number; y: number; label: 0 | 1 };

/* two gaussian-ish blobs, slightly overlapping so 100% is impossible */
function makePoints(): Pt[] {
  const rnd = rand(42);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2);
  const pts: Pt[] = [];
  for (let i = 0; i < 30; i++)
    pts.push({ x: -1.1 + gauss() * 0.85, y: -0.9 + gauss() * 0.85, label: 0 });
  for (let i = 0; i < 30; i++)
    pts.push({ x: 1.1 + gauss() * 0.85, y: 1.0 + gauss() * 0.85, label: 1 });
  return pts.map((p) => ({ ...p, x: Math.max(-RANGE, Math.min(RANGE, p.x)), y: Math.max(-RANGE, Math.min(RANGE, p.y)) }));
}

const toPx = (x: number, y: number): [number, number] =>
  [((x + RANGE) / (2 * RANGE)) * W, H - ((y + RANGE) / (2 * RANGE)) * H];

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export default function NeuronPlayground() {
  const [w1, setW1] = useState(0.4);
  const [w2, setW2] = useState(-0.8);
  const [b, setB] = useState(0.6);
  const [training, setTraining] = useState(false);

  const pts = useMemo(makePoints, []);

  const acc = useMemo(() => {
    let ok = 0;
    for (const p of pts) if ((sigmoid(w1 * p.x + w2 * p.y + b) > 0.5 ? 1 : 0) === p.label) ok++;
    return (ok / pts.length) * 100;
  }, [pts, w1, w2, b]);

  const loss = useMemo(() => {
    let l = 0;
    for (const p of pts) {
      const q = sigmoid(w1 * p.x + w2 * p.y + b);
      l += -(p.label * Math.log(q + 1e-9) + (1 - p.label) * Math.log(1 - q + 1e-9));
    }
    return l / pts.length;
  }, [pts, w1, w2, b]);

  /* gradient-descent animation: step all three params from the latest values */
  const stateRef = useRef({ w1, w2, b });
  stateRef.current = { w1, w2, b };
  useEffect(() => {
    if (!training) return;
    const id = setInterval(() => {
      const { w1: a, w2: c, b: d } = stateRef.current;
      let g1 = 0, g2 = 0, gb = 0;
      for (const p of pts) {
        const err = sigmoid(a * p.x + c * p.y + d) - p.label;
        g1 += err * p.x; g2 += err * p.y; gb += err;
      }
      const lr = 0.6 / pts.length;
      const n1 = a - lr * g1, n2 = c - lr * g2, nb = d - lr * gb;
      setW1(n1); setW2(n2); setB(nb);
      if (Math.hypot(g1, g2, gb) / pts.length < 0.004) setTraining(false);
    }, 40);
    return () => clearInterval(id);
  }, [training, pts]);

  /* decision line w1·x + w2·y + b = 0, clipped to the viewport */
  const line = useMemo(() => {
    const pts2: [number, number][] = [];
    if (Math.abs(w2) > 1e-6) {
      for (const x of [-RANGE, RANGE]) pts2.push([x, (-b - w1 * x) / w2]);
    } else if (Math.abs(w1) > 1e-6) {
      for (const y of [-RANGE, RANGE]) pts2.push([(-b - w2 * y) / w1, y]);
    } else return null;
    const [p, q] = pts2;
    return { a: toPx(p[0], p[1]), b: toPx(q[0], q[1]) };
  }, [w1, w2, b]);

  /* shade the class-1 side: a polygon far along +normal direction */
  const shade = useMemo(() => {
    if (!line) return null;
    const nx = w1, ny = w2;
    const n = Math.hypot(nx, ny) || 1;
    // push the line's endpoints toward the class-1 side (px space, y flipped)
    const push = (pt: [number, number]): [number, number] => [
      pt[0] + (nx / n) * 900,
      pt[1] - (ny / n) * 900,
    ];
    const pA = line.a, pB = line.b;
    return `${pA[0]},${pA[1]} ${pB[0]},${pB[1]} ${push(pB)[0]},${push(pB)[1]} ${push(pA)[0]},${push(pA)[1]}`;
  }, [line, w1, w2]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>One neuron, one line</div>
        </div>
        <button
          style={{ ...s.toggle, ...(training ? s.toggleOn : {}) }}
          onClick={() => setTraining((t) => !t)}
        >
          {training ? '⏸ Training…' : '▶ Train this neuron'}
        </button>
      </div>

      <div style={s.stage}>
        <svg width={W} height={H} style={s.svg}>
          <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke="var(--line)" />
          <clipPath id="np-clip"><rect x={1} y={1} width={W - 2} height={H - 2} rx={10} /></clipPath>
          <g clipPath="url(#np-clip)">
            {shade && <polygon points={shade} fill={C1} opacity={0.08} />}
            {/* axes */}
            <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="var(--line-soft)" />
            <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="var(--line-soft)" />
            {/* points */}
            {pts.map((p, i) => {
              const [px, py] = toPx(p.x, p.y);
              const correct = (sigmoid(w1 * p.x + w2 * p.y + b) > 0.5 ? 1 : 0) === p.label;
              return (
                <circle key={i} cx={px} cy={py} r={4.5}
                  fill={p.label ? C1 : C0}
                  stroke={correct ? 'none' : '#1c1917'} strokeWidth={correct ? 0 : 1.8}
                  opacity={0.9} />
              );
            })}
            {/* decision line */}
            {line && (
              <line x1={line.a[0]} y1={line.a[1]} x2={line.b[0]} y2={line.b[1]}
                stroke="var(--ink)" strokeWidth={2.4} />
            )}
          </g>
        </svg>

        <div style={s.side}>
          <div style={s.eq}>
            ŷ = σ( <span style={{ color: 'var(--accent-ink)' }}>{w1.toFixed(2)}</span>·x₁ +{' '}
            <span style={{ color: 'var(--accent-ink)' }}>{w2.toFixed(2)}</span>·x₂ +{' '}
            <span style={{ color: 'var(--accent-ink)' }}>{b.toFixed(2)}</span> )
          </div>
          {([
            ['Weight w₁', w1, setW1],
            ['Weight w₂', w2, setW2],
            ['Bias b', b, setB],
          ] as [string, number, (n: number) => void][]).map(([label, val, set]) => (
            <div key={label} style={s.sliderWrap}>
              <div style={s.sliderTop}>
                <span style={s.ctrlLabel}>{label}</span>
                <span style={s.sliderVal}>{val.toFixed(2)}</span>
              </div>
              <input type="range" min={-3} max={3} step={0.01} value={Math.max(-3, Math.min(3, val))}
                onChange={(e) => { setTraining(false); set(Number(e.target.value)); }} style={s.range} />
            </div>
          ))}
          <div style={s.statBox}>
            <div style={s.statRow}>
              <span style={s.statLabel}>Accuracy</span>
              <span style={{ ...s.statMono, color: acc > 95 ? 'var(--live)' : 'var(--ink)' }}>{acc.toFixed(0)}%</span>
            </div>
            <div style={s.statRow}>
              <span style={s.statLabel}>Log loss</span>
              <span style={s.statMono}>{loss.toFixed(3)}</span>
            </div>
            <div style={s.statRow}>
              <span style={s.statLabel}>Misclassified (dark ring)</span>
              <span style={s.statMono}>{Math.round((100 - acc) / 100 * pts.length)} pts</span>
            </div>
          </div>
        </div>
      </div>

      <div style={s.hint}>
        A neuron computes a weighted sum and squashes it — geometrically, that's a{' '}
        <b>line</b> (a hyperplane in higher dimensions): w₁ and w₂ set its tilt, b
        slides it. Press <b>Train</b> and watch gradient descent rotate the line into
        place; the ringed points are the ones still on the wrong side. One neuron can
        only ever draw one straight line — remember that when the next demo bends.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  toggleOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },

  stage: { display: 'flex', gap: 22, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  svg: { display: 'block', borderRadius: 'var(--rad)' },

  side: { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 230, maxWidth: 290, flex: 1 },
  eq: { fontFamily: 'var(--mono)', fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '10px 12px', textAlign: 'center' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
