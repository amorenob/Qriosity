import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Toggle,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  MATCH_PANEL_W,
  MATCH_PANEL_H,
  TRUE_SCALE,
  trueTransform,
  makeSyntheticMatches,
  runRansac,
  type Point2,
} from '../../lib/image/matching';

const GAP = 46;
const TOTAL_W = MATCH_PANEL_W * 2 + GAP;
const RIDGE_A: Point2[] = [
  [10, 160],
  [70, 92],
  [118, 132],
  [170, 70],
  [228, 138],
  [260, 120],
];
const RIDGE_B = RIDGE_A.map(trueTransform);
const SUN_A: Point2 = [226, 44];
const SUN_B = trueTransform(SUN_A);

interface MatchParams {
  ratioTest: boolean;
  ransacRun: boolean;
  seed: number;
}

const DEFAULTS: MatchParams = {
  ratioTest: false,
  ransacRun: false,
  seed: 42,
};

export default function MatchRansacFigure() {
  const { params, override, following, resume } = useSpreadStep<MatchParams>('match-ransac', DEFAULTS);
  const tokens = readTokens();

  const all = useMemo(() => makeSyntheticMatches(2026, 24), []);

  const active = useMemo(
    () =>
      all
        .map((m, idx) => ({ m, idx }))
        .filter(({ m }) => !params.ratioTest || m.ratio < 0.7),
    [all, params.ratioTest],
  );

  const activeSet = useMemo(() => new Set(active.map(({ idx }) => idx)), [active]);

  const ransac = useMemo(() => {
    if (!params.ransacRun) return null;
    const res = runRansac(active, params.seed, 250);
    return { inliers: new Set(res.inliers), iters: res.iters };
  }, [active, params.ransacRun, params.seed]);

  const trueInliers = useMemo(
    () => active.filter(({ m }) => !m.outlier).length,
    [active],
  );

  const lineStyle = (idx: number) => {
    if (!activeSet.has(idx)) {
      return { stroke: tokens.line, dash: '2 4', width: 1, op: 0.55 };
    }
    if (!ransac) {
      return { stroke: '#8b8b9e', dash: undefined as string | undefined, width: 1.2, op: 0.8 };
    }
    if (ransac.inliers.has(idx)) {
      return { stroke: tokens.live, dash: undefined, width: 1.8, op: 1 };
    }
    return { stroke: '#d65f3f', dash: '4 4', width: 1.4, op: 0.9 };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Stage2D viewBox={`0 0 ${TOTAL_W} ${MATCH_PANEL_H}`} label="Keypoint matches and RANSAC consensus">
        {[0, MATCH_PANEL_W + GAP].map((ox, k) => (
          <g key={k}>
            <rect
              x={ox}
              y={0}
              width={MATCH_PANEL_W}
              height={MATCH_PANEL_H}
              rx={10}
              fill={k === 0 ? '#f2efe6' : '#eef0e9'}
              stroke={tokens.line}
            />
            <text
              x={ox + 10}
              y={18}
              style={{
                fontFamily: 'var(--mono)',
                fontSize: 10,
                fill: tokens.inkFaint,
                letterSpacing: '.08em',
                textTransform: 'uppercase',
              }}
            >
              {k === 0 ? 'image A' : 'image B'}
            </text>
          </g>
        ))}

        <clipPath id="q-mr-a">
          <rect x={0} y={0} width={MATCH_PANEL_W} height={MATCH_PANEL_H} rx={10} />
        </clipPath>
        <clipPath id="q-mr-b">
          <rect x={MATCH_PANEL_W + GAP} y={0} width={MATCH_PANEL_W} height={MATCH_PANEL_H} rx={10} />
        </clipPath>

        <g clipPath="url(#q-mr-a)">
          <polyline
            points={RIDGE_A.map(([x, y]) => `${x},${y}`).join(' ')}
            fill="none"
            stroke="#d8d3c4"
            strokeWidth={2}
          />
          <circle cx={SUN_A[0]} cy={SUN_A[1]} r={13} fill="none" stroke="#d8d3c4" strokeWidth={2} />
        </g>
        <g clipPath="url(#q-mr-b)">
          <polyline
            points={RIDGE_B.map(([x, y]) => `${x + MATCH_PANEL_W + GAP},${y}`).join(' ')}
            fill="none"
            stroke="#cfd4c5"
            strokeWidth={2}
          />
          <circle
            cx={SUN_B[0] + MATCH_PANEL_W + GAP}
            cy={SUN_B[1]}
            r={13 * TRUE_SCALE}
            fill="none"
            stroke="#cfd4c5"
            strokeWidth={2}
          />
        </g>

        {all.map((m, i) => {
          const st = lineStyle(i);
          return (
            <line
              key={`l-${i}`}
              x1={m.a[0]}
              y1={m.a[1]}
              x2={m.b[0] + MATCH_PANEL_W + GAP}
              y2={m.b[1]}
              stroke={st.stroke}
              strokeWidth={st.width}
              strokeDasharray={st.dash}
              opacity={st.op}
            />
          );
        })}

        {all.map((m, i) => {
          const st = lineStyle(i);
          return (
            <g key={`p-${i}`}>
              <circle cx={m.a[0]} cy={m.a[1]} r={3.4} fill={st.stroke} opacity={st.op} />
              <circle
                cx={m.b[0] + MATCH_PANEL_W + GAP}
                cy={m.b[1]}
                r={3.4}
                fill={st.stroke}
                opacity={st.op}
              />
            </g>
          );
        })}
      </Stage2D>

      <ControlsRow>
        <Toggle
          label="Lowe ratio test (d₁/d₂ < 0.7)"
          checked={params.ratioTest}
          onChange={(v) => override({ ratioTest: v, ransacRun: false })}
        />
        <button
          type="button"
          className="kit-btn kit-btn-primary"
          onClick={() => override({ ransacRun: true, seed: params.seed + 13 })}
          style={{
            fontFamily: 'var(--sans)',
            fontSize: 12.5,
            fontWeight: 600,
            padding: '7px 14px',
            borderRadius: 99,
            border: '1px solid var(--live)',
            background: 'var(--live)',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          {params.ransacRun ? 'Re-sample RANSAC' : 'Run RANSAC'}
        </button>
      </ControlsRow>

      <div
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
          padding: '10px 12px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 14,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Readout label="Candidates" value={`${active.length} / ${all.length}`} />
          <Readout label="Hidden true inliers" value={`${trueInliers}`} />
          <Readout
            label="RANSAC consensus"
            value={ransac ? `${ransac.inliers.size} inliers (${ransac.iters} iters)` : 'not run yet'}
            tone={ransac ? 'live' : 'default'}
          />
        </div>
        <FollowPill following={following} onResume={resume} />
      </div>
    </div>
  );
}
