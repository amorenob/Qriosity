import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Slider,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { LR_SCHEDULES, lrScheduleAt, type ScheduleKey } from '../../lib/dl/optimization';

const W = 540;
const H = 195;
const PADL = 40;
const PADB = 26;
const PADT = 14;
const TOTAL_T = 200;

const toPx = (t: number, lr: number): [number, number] => [
  PADL + (t / TOTAL_T) * (W - PADL - 14),
  H - PADB - lr * (H - PADB - PADT),
];

interface LrState extends Record<string, unknown> {
  sched: ScheduleKey;
  warmup: number;
}

const DEFAULTS: LrState = { sched: 'cosine', warmup: 0.1 };

export default function LrScheduleFigure({ spreadId = 'lr-sched' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<LrState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const path = useMemo(() => {
    const pts: string[] = [];
    for (let t = 0; t <= TOTAL_T; t++) {
      const [x, y] = toPx(t, lrScheduleAt(state.sched, t, TOTAL_T, state.warmup));
      pts.push(`${x},${y}`);
    }
    return `M${pts.join(' L')}`;
  }, [state.sched, state.warmup]);

  const warmupUsed = state.sched === 'cosine' || state.sched === 'onecycle';
  const warmupWidth =
    (Math.max(
      1,
      Math.round(
        TOTAL_T * (state.sched === 'onecycle' ? Math.max(0.1, state.warmup * 3) : state.warmup),
      ),
    ) /
      TOTAL_T) *
    (W - PADL - 14);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Segmented
        label="Schedule"
        value={state.sched}
        onChange={(v) => setState({ sched: v })}
        options={(Object.keys(LR_SCHEDULES) as ScheduleKey[]).map((k) => ({
          value: k,
          label: LR_SCHEDULES[k].name,
        }))}
      />

      <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="Learning rate schedule over training progress">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line
              x1={PADL}
              y1={toPx(0, v)[1]}
              x2={W - 14}
              y2={toPx(0, v)[1]}
              stroke={tokens.lineSoft}
              strokeDasharray={v === 0 ? undefined : '3 5'}
            />
            <text
              x={PADL - 6}
              y={toPx(0, v)[1] + 3}
              textAnchor="end"
              style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}
            >
              {v === 1 ? 'η₀' : v === 0.5 ? '½η₀' : '0'}
            </text>
          </g>
        ))}
        <text
          x={(PADL + W) / 2}
          y={H - 8}
          textAnchor="middle"
          style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}
        >
          training progress →
        </text>
        {warmupUsed && (
          <rect
            x={PADL}
            y={PADT}
            width={warmupWidth}
            height={H - PADB - PADT}
            fill={tokens.live}
            opacity={0.08}
          />
        )}
        <path d={path} fill="none" stroke={tokens.accent} strokeWidth={2.6} />
      </Stage2D>

      {warmupUsed && (
        <ControlsRow>
          <Slider
            label={state.sched === 'onecycle' ? 'Ramp-up fraction (×3)' : 'Warmup fraction'}
            value={state.warmup}
            min={0.02}
            max={0.3}
            step={0.01}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => setState({ warmup: v })}
          />
        </ControlsRow>
      )}

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <p style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)', flex: 1 }}>
          {LR_SCHEDULES[state.sched].desc}
        </p>
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
