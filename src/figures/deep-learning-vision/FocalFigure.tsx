import { useMemo, useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { crossEntropy, focalLoss } from '../../lib/dl/losses';

const W = 540;
const H = 240;
const PADL = 40;
const PADB = 30;
const PADT = 12;
const YMAX = 5;

const toPx = (p: number, loss: number): [number, number] => [
  PADL + p * (W - PADL - 16),
  H - PADB - (Math.min(loss, YMAX) / YMAX) * (H - PADB - PADT),
];

function buildCurve(fn: (p: number) => number): string {
  const pts: string[] = [];
  for (let i = 1; i <= 220; i++) {
    const p = i / 221;
    const [x, y] = toPx(p, fn(p));
    pts.push(`${x},${y}`);
  }
  return `M${pts.join(' L')}`;
}

interface FocalState extends Record<string, unknown> {
  gamma: number;
}

const DEFAULTS: FocalState = { gamma: 2.0 };

export default function FocalFigure({ spreadId = 'focal' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<FocalState>(spreadId, DEFAULTS);
  const [probe, setProbe] = useState(0.9);
  const tokens = readTokens();

  const cePath = useMemo(() => buildCurve(crossEntropy), []);
  const focalPath = useMemo(() => buildCurve((p) => focalLoss(p, state.gamma)), [state.gamma]);
  const ratio = focalLoss(probe, state.gamma) / crossEntropy(probe);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const p = (((e.clientX - r.left) / r.width) * W - PADL) / (W - PADL - 16);
          setProbe(Math.min(0.99, Math.max(0.02, p)));
        }}
        style={{ cursor: 'crosshair' }}
      >
        <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="Cross-entropy versus focal loss across true-class probability">
          <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
          {[0, 1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line
                x1={PADL}
                y1={toPx(0, v)[1]}
                x2={W - 16}
                y2={toPx(0, v)[1]}
                stroke={tokens.lineSoft}
                strokeDasharray={v === 0 ? undefined : '3 5'}
              />
              <text x={PADL - 6} y={toPx(0, v)[1] + 3} textAnchor="end" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
                {v}
              </text>
            </g>
          ))}
          {[0, 0.25, 0.5, 0.75, 1].map((p) => (
            <text key={p} x={toPx(p, 0)[0]} y={H - 12} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
              {p}
            </text>
          ))}
          <text x={(PADL + W) / 2} y={H - 2} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
            p = predicted probability of true class →
          </text>
          <rect
            x={toPx(0.6, 0)[0]}
            y={PADT}
            width={toPx(1, 0)[0] - toPx(0.6, 0)[0]}
            height={H - PADB - PADT}
            fill={tokens.live}
            opacity={0.07}
          />
          <text x={toPx(0.8, 0)[0]} y={PADT + 13} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.live }}>
            already easy
          </text>
          <path d={cePath} fill="none" stroke="#d65f3f" strokeWidth={2.4} />
          <path d={focalPath} fill="none" stroke={tokens.accent} strokeWidth={2.4} />
          <line x1={toPx(probe, 0)[0]} y1={PADT} x2={toPx(probe, 0)[0]} y2={H - PADB} stroke={tokens.ink} opacity={0.25} />
          <circle cx={toPx(probe, crossEntropy(probe))[0]} cy={toPx(probe, crossEntropy(probe))[1]} r={4.5} fill="#d65f3f" />
          <circle cx={toPx(probe, focalLoss(probe, state.gamma))[0]} cy={toPx(probe, focalLoss(probe, state.gamma))[1]} r={4.5} fill={tokens.accent} />
        </Stage2D>
      </div>

      <ControlsRow>
        <Slider
          label="Focusing parameter γ"
          value={state.gamma}
          min={0}
          max={5}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)}${v === 0 ? ' (= CE)' : ''}`}
          onChange={(v) => setState({ gamma: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['p', probe.toFixed(2)],
            ['CE', crossEntropy(probe).toFixed(3)],
            ['Focal', `${(ratio * 100).toFixed(ratio < 0.01 ? 2 : 0)}% of CE`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
