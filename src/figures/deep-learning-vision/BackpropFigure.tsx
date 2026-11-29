import { useMemo, useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Segmented,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  INIT_TINY_WEIGHTS,
  runBackpropPass,
  stepTinyNet,
  type TinyWeights,
} from '../../lib/dl/backprop';

const POS = {
  x1: [68, 76] as const,
  x2: [68, 214] as const,
  h1: [275, 76] as const,
  h2: [275, 214] as const,
  out: [470, 145] as const,
  loss: [600, 145] as const,
};
const R = 26;

const gcol = (g: number) => (g > 0 ? '#d65f3f' : '#2f7fb8');
const gw = (g: number) => Math.min(6, 1 + Math.abs(g) * 6);

interface BackpropState extends Record<string, unknown> {
  view: 'forward' | 'backward';
  x1: number;
  x2: number;
  y: '0' | '1';
}

const DEFAULTS: BackpropState = {
  view: 'forward',
  x1: 1.0,
  x2: -0.5,
  y: '1',
};

export default function BackpropFigure({ spreadId = 'backprop' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<BackpropState>(spreadId, DEFAULTS);
  const [weights, setWeights] = useState<TinyWeights>(INIT_TINY_WEIGHTS);
  const [steps, setSteps] = useState(0);
  const tokens = readTokens();

  const target: 0 | 1 = state.y === '0' ? 0 : 1;
  const v = useMemo(
    () => runBackpropPass(weights, state.x1, state.x2, target),
    [weights, state.x1, state.x2, target],
  );

  const fwd = state.view === 'forward';

  const edges: [readonly [number, number], readonly [number, number], number, number, number][] = [
    [POS.x1, POS.h1, weights.w11, v.dw11, -8],
    [POS.x1, POS.h2, weights.w21, v.dw21, 18],
    [POS.x2, POS.h1, weights.w12, v.dw12, -18],
    [POS.x2, POS.h2, weights.w22, v.dw22, 8],
    [POS.h1, POS.out, weights.v1, v.dv1, -8],
    [POS.h2, POS.out, weights.v2, v.dv2, 8],
    [POS.out, POS.loss, NaN, v.dzo, -8],
  ];

  const renderNode = (
    pos: readonly [number, number],
    title: string,
    valStr: string,
    gradStr: string,
    fill: string,
  ) => (
    <g>
      <circle cx={pos[0]} cy={pos[1]} r={R} fill={fill} stroke={tokens.line} strokeWidth={1.5} />
      <text
        x={pos[0]}
        y={pos[1] - 5}
        textAnchor="middle"
        style={{ fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 700, fill: tokens.inkSoft }}
      >
        {title}
      </text>
      <text
        x={pos[0]}
        y={pos[1] + 10}
        textAnchor="middle"
        style={{ fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 700, fill: fwd ? tokens.ink : tokens.accentInk }}
      >
        {fwd ? valStr : gradStr}
      </text>
    </g>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Segmented
          label="Pass"
          value={state.view}
          onChange={(val) => setState({ view: val })}
          options={[
            { value: 'forward', label: '→ Forward values' },
            { value: 'backward', label: '← Backward gradients' },
          ]}
        />
        <Segmented
          label="Target"
          value={state.y}
          onChange={(val) => setState({ y: val })}
          options={[
            { value: '0', label: 'y = 0' },
            { value: '1', label: 'y = 1' },
          ]}
        />
      </div>

      <Stage2D viewBox="0 0 670 290" ariaLabel="2-2-1 computation graph with forward values and backward gradients">
        <rect x={0.5} y={0.5} width={669} height={289} rx={10} fill="var(--paper)" stroke={tokens.line} />
        {edges.map(([a, b, wv, gv, off], i) => {
          const midX = (a[0] + b[0]) / 2;
          const midY = (a[1] + b[1]) / 2 + off;
          return (
            <g key={i}>
              <line
                x1={a[0] + R}
                y1={a[1]}
                x2={b[0] - R}
                y2={b[1]}
                stroke={fwd ? tokens.inkFaint : gcol(gv)}
                strokeWidth={fwd ? 1.6 : gw(gv)}
                opacity={0.85}
              />
              <rect x={midX - 28} y={midY - 9} width={56} height={16} rx={4} fill="var(--card)" stroke={tokens.lineSoft} />
              <text
                x={midX}
                y={midY + 3}
                textAnchor="middle"
                style={{ fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 700, fill: fwd ? tokens.ink : gcol(gv) }}
              >
                {fwd ? (Number.isNaN(wv) ? 'BCE' : `w ${wv.toFixed(2)}`) : `∂ ${gv.toFixed(2)}`}
              </text>
            </g>
          );
        })}

        {renderNode(POS.x1, 'x₁', state.x1.toFixed(2), v.dx1.toFixed(2), 'var(--paper-2)')}
        {renderNode(POS.x2, 'x₂', state.x2.toFixed(2), v.dx2.toFixed(2), 'var(--paper-2)')}
        {renderNode(POS.h1, 'h₁ tanh', v.h1.toFixed(2), v.dh1.toFixed(2), '#eef0e9')}
        {renderNode(POS.h2, 'h₂ tanh', v.h2.toFixed(2), v.dh2.toFixed(2), '#eef0e9')}
        {renderNode(POS.out, 'ŷ σ', v.p.toFixed(2), v.dzo.toFixed(2), '#e8eaf6')}
        {renderNode(POS.loss, 'L', v.L.toFixed(3), '1.00', '#fcebe3')}

        <text
          x={335}
          y={275}
          textAnchor="middle"
          style={{ fontFamily: 'var(--sans)', fontSize: 10.5, fill: tokens.inkFaint, fontStyle: 'italic' }}
        >
          {fwd
            ? 'values flow left → right'
            : 'gradients flow right → left (warm = increases L, cool = decreases L; thickness = magnitude)'}
        </text>
      </Stage2D>

      <ControlsRow>
        <Slider label="Input x₁" value={state.x1} min={-2} max={2} step={0.05} onChange={(val) => setState({ x1: val })} />
        <Slider label="Input x₂" value={state.x2} min={-2} max={2} step={0.05} onChange={(val) => setState({ x2: val })} />
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            className="kit-icon-btn kit-icon-btn--active"
            onClick={() => {
              setWeights((cw) => stepTinyNet(cw, state.x1, state.x2, target, 0.8));
              setSteps((n) => n + 1);
            }}
          >
            ▼ GD step
          </button>
          <button
            type="button"
            className="kit-icon-btn"
            onClick={() => {
              setWeights(INIT_TINY_WEIGHTS);
              setSteps(0);
            }}
          >
            ↺ Reset
          </button>
        </div>
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['ŷ → y', `${v.p.toFixed(3)} → ${target}`],
            ['BCE loss', v.L.toFixed(4)],
            ['GD steps', steps],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
