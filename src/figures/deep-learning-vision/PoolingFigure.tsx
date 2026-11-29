import { useMemo, useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Toggle,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import { makePoolingMap, shiftMapRight, pool2d, type PoolMode } from '../../lib/dl/convBlocks';

const N = 6;
const OUT = 3;
const CELL = 36;
const PAD = 10;
const IN_SIZE = N * CELL + PAD * 2;
const OUT_SIZE = OUT * CELL + PAD * 2;
const GAP = 44;
const TOTAL_W = IN_SIZE + GAP + OUT_SIZE;

const heat = (v: number) => `rgba(79, 70, 229, ${0.06 + Math.min(1, v / 9) * 0.8})`;

interface PoolState extends Record<string, unknown> {
  mode: PoolMode;
  shifted: boolean;
}

const DEFAULTS: PoolState = { mode: 'max', shifted: false };

export default function PoolingFigure({ spreadId = 'pooling' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<PoolState>(spreadId, DEFAULTS);
  const [hover, setHover] = useState<[number, number]>([0, 0]);
  const tokens = readTokens();

  const base = useMemo(() => makePoolingMap(), []);
  const input = useMemo(() => (state.shifted ? shiftMapRight(base) : base), [base, state.shifted]);
  const output = useMemo(() => pool2d(input, state.mode), [input, state.mode]);
  const outputUnshifted = useMemo(() => pool2d(base, state.mode), [base, state.mode]);

  const changed = useMemo(() => {
    if (!state.shifted) return 0;
    let c = 0;
    for (let y = 0; y < OUT; y++) {
      for (let x = 0; x < OUT; x++) {
        if (output[y][x] !== outputUnshifted[y][x]) c++;
      }
    }
    return c;
  }, [state.shifted, output, outputUnshifted]);

  const inWindow = (ix: number, iy: number) =>
    ix >= hover[0] * 2 && ix < hover[0] * 2 + 2 && iy >= hover[1] * 2 && iy < hover[1] * 2 + 2;

  const outOffsetY = (IN_SIZE - OUT_SIZE) / 2;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Segmented
          label="Mode"
          value={state.mode}
          onChange={(v) => setState({ mode: v })}
          options={[
            { value: 'max', label: 'Max pool' },
            { value: 'avg', label: 'Avg pool' },
          ]}
        />
        <Toggle
          label="Shift input 1 px"
          checked={state.shifted}
          onChange={(v) => setState({ shifted: v })}
        />
      </div>

      <Stage2D viewBox={`0 0 ${TOTAL_W} ${IN_SIZE + 22}`} ariaLabel="2x2 stride-2 pooling from 6x6 to 3x3">
        <text
          x={IN_SIZE / 2}
          y={13}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: tokens.inkFaint, textTransform: 'uppercase' }}
        >
          feature map 6×6
        </text>
        <g transform="translate(0, 20)">
          <rect x={0.5} y={0.5} width={IN_SIZE - 1} height={IN_SIZE - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          {input.map((row, iy) =>
            row.map((v, ix) => (
              <g key={`in-${ix}-${iy}`}>
                <rect
                  x={PAD + ix * CELL + 1}
                  y={PAD + iy * CELL + 1}
                  width={CELL - 2}
                  height={CELL - 2}
                  rx={5}
                  fill={heat(v)}
                  stroke={inWindow(ix, iy) ? tokens.ink : 'transparent'}
                  strokeWidth={2}
                />
                <text
                  x={PAD + ix * CELL + CELL / 2}
                  y={PAD + iy * CELL + CELL / 2 + 4}
                  textAnchor="middle"
                  style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, fill: v / 9 > 0.55 ? '#fff' : tokens.ink }}
                >
                  {v}
                </text>
              </g>
            )),
          )}
        </g>

        <text
          x={IN_SIZE + GAP / 2}
          y={20 + IN_SIZE / 2 + 4}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 11, fill: tokens.inkFaint }}
        >
          2×2 /2 →
        </text>

        <text
          x={IN_SIZE + GAP + OUT_SIZE / 2}
          y={13 + outOffsetY}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: tokens.inkFaint, textTransform: 'uppercase' }}
        >
          pooled 3×3 (hover)
        </text>
        <g transform={`translate(${IN_SIZE + GAP}, ${20 + outOffsetY})`}>
          <rect x={0.5} y={0.5} width={OUT_SIZE - 1} height={OUT_SIZE - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          {output.map((row, oy) =>
            row.map((v, ox) => {
              const isH = hover[0] === ox && hover[1] === oy;
              const diff = state.shifted && v !== outputUnshifted[oy][ox];
              return (
                <g
                  key={`out-${ox}-${oy}`}
                  onMouseEnter={() => setHover([ox, oy])}
                  onClick={() => setHover([ox, oy])}
                  style={{ cursor: 'crosshair' }}
                >
                  <rect
                    x={PAD + ox * CELL + 1}
                    y={PAD + oy * CELL + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx={5}
                    fill={heat(v)}
                    stroke={isH ? tokens.ink : diff ? '#d65f3f' : 'transparent'}
                    strokeWidth={2}
                    strokeDasharray={diff && !isH ? '4 3' : undefined}
                  />
                  <text
                    x={PAD + ox * CELL + CELL / 2}
                    y={PAD + oy * CELL + CELL / 2 + 4}
                    textAnchor="middle"
                    style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, fill: v / 9 > 0.55 ? '#fff' : tokens.ink }}
                  >
                    {v}
                  </text>
                </g>
              );
            }),
          )}
        </g>
      </Stage2D>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Size', '6×6 → 3×3 (−75%)'],
            ['Params', 0],
            state.shifted ? ['Changed by 1px shift', `${changed} / 9`] : false,
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
