/* ============================================================
   MatchAndRansac — robust feature matching, visualized.
   Keypoints in image A are matched to image B (a rotated/scaled
   copy); a third of the matches are deliberately wrong. Toggle
   Lowe's ratio test to pre-filter, then run RANSAC to estimate
   the similarity transform and separate inliers (green) from
   outliers (red). SVG, no external assets. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

const IW = 270, IH = 200;  // each "image" panel
const GAP = 46;            // gap between panels

/* ground-truth similarity transform A→B */
const THETA = 0.21, SCALE = 0.9, TX = 16, TY = 10;
function trueT(p: [number, number]): [number, number] {
  const cx = IW / 2, cy = IH / 2;
  const x = p[0] - cx, y = p[1] - cy;
  return [
    cx + SCALE * (Math.cos(THETA) * x - Math.sin(THETA) * y) + TX,
    cy + SCALE * (Math.sin(THETA) * x + Math.cos(THETA) * y) + TY,
  ];
}

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

type Match = {
  a: [number, number];
  b: [number, number];
  outlier: boolean;   // ground truth (unknown to the algorithms)
  ratio: number;      // simulated Lowe ratio (low = distinctive match)
};

function makeMatches(): Match[] {
  const rnd = rand(2026);
  const ms: Match[] = [];
  for (let i = 0; i < 24; i++) {
    const a: [number, number] = [18 + rnd() * (IW - 36), 18 + rnd() * (IH - 36)];
    const t = trueT(a);
    const outlier = rnd() < 0.34;
    const b: [number, number] = outlier
      ? [18 + rnd() * (IW - 36), 18 + rnd() * (IH - 36)]
      : [t[0] + (rnd() - 0.5) * 3.5, t[1] + (rnd() - 0.5) * 3.5];
    // distinctive correct matches mostly score a low ratio; random ones high —
    // with overlap, because the ratio test isn't perfect either
    const ratio = outlier ? 0.62 + rnd() * 0.36 : 0.42 + rnd() * 0.38;
    ms.push({ a, b: [Math.min(IW - 6, Math.max(6, b[0])), Math.min(IH - 6, Math.max(6, b[1]))], outlier, ratio });
  }
  return ms;
}

/* similarity transform from two correspondences (complex-number form) */
function fitSimilarity(p1: [number, number], q1: [number, number], p2: [number, number], q2: [number, number]) {
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
  const ex = q2[0] - q1[0], ey = q2[1] - q1[1];
  const d2 = dx * dx + dy * dy;
  if (d2 < 1e-9) return null;
  const a = (ex * dx + ey * dy) / d2;
  const b = (ey * dx - ex * dy) / d2;
  const tx = q1[0] - (a * p1[0] - b * p1[1]);
  const ty = q1[1] - (b * p1[0] + a * p1[1]);
  return (p: [number, number]): [number, number] => [a * p[0] - b * p[1] + tx, b * p[0] + a * p[1] + ty];
}

const INLIER_TOL = 7;

export default function MatchAndRansac() {
  const all = useMemo(makeMatches, []);
  const [ratioTest, setRatioTest] = useState(false);
  const [result, setResult] = useState<{ inliers: Set<number>; iters: number } | null>(null);

  /* matches surviving the (optional) ratio test, with original indices */
  const active = useMemo(
    () => all.map((m, i) => ({ m, i })).filter(({ m }) => !ratioTest || m.ratio < 0.7),
    [all, ratioTest],
  );

  const runRansac = () => {
    const rnd = rand(Date.now() & 0x7fffffff);
    let best: Set<number> = new Set(), iters = 250;
    for (let it = 0; it < iters; it++) {
      const i = Math.floor(rnd() * active.length);
      let j = Math.floor(rnd() * active.length);
      if (j === i) j = (j + 1) % active.length;
      const T = fitSimilarity(active[i].m.a, active[i].m.b, active[j].m.a, active[j].m.b);
      if (!T) continue;
      const inl = new Set<number>();
      for (const { m, i: idx } of active) {
        const p = T(m.a);
        if (Math.hypot(p[0] - m.b[0], p[1] - m.b[1]) < INLIER_TOL) inl.add(idx);
      }
      if (inl.size > best.size) best = inl;
    }
    setResult({ inliers: best, iters });
  };

  const toggleRatio = () => {
    setRatioTest((r) => !r);
    setResult(null); // the match set changed; old consensus no longer applies
  };

  const activeIdx = useMemo(() => new Set(active.map(({ i }) => i)), [active]);

  /* line color/style per match */
  const lineStyle = (i: number, m: Match) => {
    if (!activeIdx.has(i)) return { stroke: 'var(--line)', dash: '2 4', width: 1, op: 0.6 };       // ratio-rejected
    if (!result) return { stroke: '#8b8b9e', dash: undefined as string | undefined, width: 1.2, op: 0.8 };
    if (result.inliers.has(i)) return { stroke: '#2f9e6e', dash: undefined, width: 1.8, op: 1 };
    return { stroke: '#d65f3f', dash: '4 4', width: 1.4, op: 0.9 };
  };

  /* decorative scene (a mountain + sun), drawn in A and transformed into B */
  const ridgeA: [number, number][] = [[10, 160], [70, 92], [118, 132], [170, 70], [228, 138], [260, 120]];
  const ridgeB = ridgeA.map(trueT);
  const sunA: [number, number] = [226, 44];
  const sunB = trueT(sunA);

  const stats = useMemo(() => {
    const shown = active.length;
    const trueInliers = active.filter(({ m }) => !m.outlier).length;
    return { shown, trueInliers, total: all.length };
  }, [active, all]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Matching &amp; RANSAC</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ ...s.toggle, ...(ratioTest ? s.toggleOn : {}) }} onClick={toggleRatio}>
            {ratioTest ? '✓ Ratio test' : 'Ratio test'}
          </button>
          <button style={{ ...s.toggle, ...s.cta }} onClick={runRansac}>▶ Run RANSAC</button>
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${IW * 2 + GAP} ${IH}`} style={{ display: 'block' }}>
        {/* image panels */}
        {[0, IW + GAP].map((ox, k) => (
          <g key={k}>
            <rect x={ox} y={0} width={IW} height={IH} rx={10} fill={k === 0 ? '#f2efe6' : '#eef0e9'} stroke="var(--line)" />
            <text x={ox + 10} y={18} style={s.imgLabel}>{k === 0 ? 'image A' : 'image B'}</text>
          </g>
        ))}
        {/* scene decoration */}
        <clipPath id="mr-a"><rect x={0} y={0} width={IW} height={IH} rx={10} /></clipPath>
        <clipPath id="mr-b"><rect x={IW + GAP} y={0} width={IW} height={IH} rx={10} /></clipPath>
        <g clipPath="url(#mr-a)">
          <polyline points={ridgeA.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#d8d3c4" strokeWidth={2} />
          <circle cx={sunA[0]} cy={sunA[1]} r={13} fill="none" stroke="#d8d3c4" strokeWidth={2} />
        </g>
        <g clipPath="url(#mr-b)">
          <polyline points={ridgeB.map(([x, y]) => `${x + IW + GAP},${y}`).join(' ')} fill="none" stroke="#cfd4c5" strokeWidth={2} />
          <circle cx={sunB[0] + IW + GAP} cy={sunB[1]} r={13 * SCALE} fill="none" stroke="#cfd4c5" strokeWidth={2} />
        </g>

        {/* match lines */}
        {all.map((m, i) => {
          const st = lineStyle(i, m);
          return (
            <line key={'l' + i}
              x1={m.a[0]} y1={m.a[1]} x2={m.b[0] + IW + GAP} y2={m.b[1]}
              stroke={st.stroke} strokeWidth={st.width} strokeDasharray={st.dash} opacity={st.op} />
          );
        })}
        {/* keypoints */}
        {all.map((m, i) => {
          const st = lineStyle(i, m);
          return (
            <g key={'p' + i}>
              <circle cx={m.a[0]} cy={m.a[1]} r={3.4} fill={st.stroke} opacity={st.op} />
              <circle cx={m.b[0] + IW + GAP} cy={m.b[1]} r={3.4} fill={st.stroke} opacity={st.op} />
            </g>
          );
        })}
      </svg>

      <div style={s.stats}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Candidate matches</span>
          <span style={s.statMono}>{stats.shown} / {stats.total}{ratioTest ? ' (ratio test pruned the rest)' : ''}</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Actually correct (hidden truth)</span>
          <span style={s.statMono}>{stats.trueInliers}</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>RANSAC consensus</span>
          <span style={{ ...s.statMono, color: result ? 'var(--live)' : 'var(--ink-faint)' }}>
            {result ? `${result.inliers.size} inliers after ${result.iters} hypotheses` : 'not run yet'}
          </span>
        </div>
      </div>

      <div style={s.hint}>
        Nearest-neighbor matching always returns <i>something</i> — about a third of
        these matches are confidently wrong. The <b>ratio test</b> drops matches whose
        second-best candidate was almost as close (ambiguous ≈ untrustworthy), and{' '}
        <b>RANSAC</b> finishes the job geometrically: pick 2 matches at random, fit the
        similarity transform they imply, count who agrees, repeat, keep the biggest
        consensus. Wrong matches never agree with each other — that asymmetry is the
        whole trick. Run it a few times: the consensus is stable even though the
        samples are random.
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
  cta: { background: 'var(--live)', color: '#fff', borderColor: 'var(--live)' },

  imgLabel: { fontFamily: 'var(--mono)', fontSize: 10, fill: 'var(--ink-faint)', letterSpacing: '.08em', textTransform: 'uppercase' as const },

  stats: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
