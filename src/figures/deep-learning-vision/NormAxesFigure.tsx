import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import {
  DEFAULT_NORM_DIMS,
  NORM_SPECS,
  isTileInNormPool,
  normPoolElementCount,
  type NormKind,
} from '../../lib/dl/normalization';

const { N, C, HW, groups: GROUPS } = DEFAULT_NORM_DIMS;
const CELL = 9;
const TILE = HW * CELL;
const GAPX = 24;
const GAPY = 9;
const PADL = 62;
const PADT = 38;
const W = PADL + N * (TILE + GAPX) + 8;
const H = PADT + C * (TILE + GAPY) + 8;

const SHADES: number[] = (() => {
  let s = 11;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return Array.from({ length: N * C * HW * HW }, () => 0.25 + rnd() * 0.6);
})();

interface NormState extends Record<string, unknown> {
  norm: NormKind;
  an: number;
  ac: number;
}

const DEFAULTS: NormState = { norm: 'batch', an: 1, ac: 2 };

export default function NormAxesFigure({ spreadId = 'norm-axes' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<NormState>(spreadId, DEFAULTS);
  const tokens = readTokens();
  const spec = NORM_SPECS[state.norm] ?? NORM_SPECS.batch;
  const anchor: [number, number] = [state.an, state.ac];

  const count = useMemo(() => normPoolElementCount(state.norm, DEFAULT_NORM_DIMS), [state.norm]);
  const gsize = C / GROUPS;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Segmented
        label="Normalization"
        value={state.norm}
        onChange={(v) => setState({ norm: v })}
        options={(Object.keys(NORM_SPECS) as NormKind[]).map((k) => ({
          value: k,
          label: NORM_SPECS[k].name,
        }))}
      />

      <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="N by C by H by W tensor showing normalization pooling axes">
        <text
          x={PADL + (N * (TILE + GAPX)) / 2}
          y={14}
          textAnchor="middle"
          style={{ fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: tokens.inkSoft, textTransform: 'uppercase' }}
        >
          N — samples in batch →
        </text>
        <text
          x={14}
          y={PADT + (C * (TILE + GAPY)) / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${PADT + (C * (TILE + GAPY)) / 2})`}
          style={{ fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: tokens.inkSoft, textTransform: 'uppercase' }}
        >
          C — channels →
        </text>

        {Array.from({ length: N }, (_, n) => (
          <text
            key={n}
            x={PADL + n * (TILE + GAPX) + TILE / 2}
            y={PADT - 7}
            textAnchor="middle"
            style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}
          >
            n={n}
          </text>
        ))}

        {Array.from({ length: C }, (_, c) => (
          <text
            key={c}
            x={PADL - 8}
            y={PADT + c * (TILE + GAPY) + TILE / 2 + 3}
            textAnchor="end"
            style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}
          >
            c={c}
            {state.norm === 'group' && c % gsize === 0 ? ` g${Math.floor(c / gsize)}` : ''}
          </text>
        ))}

        {state.norm === 'group' &&
          Array.from({ length: GROUPS - 1 }, (_, g) => (
            <line
              key={g}
              x1={PADL - 42}
              y1={PADT + (g + 1) * gsize * (TILE + GAPY) - GAPY / 2}
              x2={W - 6}
              y2={PADT + (g + 1) * gsize * (TILE + GAPY) - GAPY / 2}
              stroke={tokens.inkFaint}
              strokeDasharray="4 4"
            />
          ))}

        {Array.from({ length: N }, (_, n) =>
          Array.from({ length: C }, (_, c) => {
            const x0 = PADL + n * (TILE + GAPX);
            const y0 = PADT + c * (TILE + GAPY);
            const inPool = isTileInNormPool(state.norm, anchor, n, c, DEFAULT_NORM_DIMS);
            const isAnchor = state.an === n && state.ac === c;
            return (
              <g
                key={`${n}-${c}`}
                onClick={() => setState({ an: n, ac: c })}
                style={{ cursor: 'pointer' }}
              >
                {Array.from({ length: HW * HW }, (_, k) => {
                  const cx = k % HW;
                  const cy = (k / HW) | 0;
                  const shade = SHADES[(n * C + c) * HW * HW + k];
                  return (
                    <rect
                      key={k}
                      x={x0 + cx * CELL}
                      y={y0 + cy * CELL}
                      width={CELL - 1}
                      height={CELL - 1}
                      rx={1.5}
                      fill={inPool ? `rgba(79, 70, 229, ${shade})` : `rgba(120, 113, 108, ${shade * 0.35})`}
                    />
                  );
                })}
                <rect
                  x={x0 - 1.5}
                  y={y0 - 1.5}
                  width={TILE + 2}
                  height={TILE + 2}
                  rx={3}
                  fill="none"
                  stroke={isAnchor ? tokens.ink : inPool ? tokens.accent : tokens.lineSoft}
                  strokeWidth={isAnchor ? 2.4 : 1}
                />
              </g>
            );
          }),
        )}
      </Stage2D>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Pooled axes', spec.axes],
            ['Values in μ, σ', `${count} (${count / (HW * HW)} tiles)`],
          ]}
          verdict={spec.batchDependent ? { label: 'Batch-coupled', kind: 'bad' } : { label: 'Batch-independent', kind: 'good' }}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>

      <p style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
        {spec.note}
      </p>
    </div>
  );
}
