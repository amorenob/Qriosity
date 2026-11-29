import { useMemo } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Slider,
  Toggle,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { gradientFlowProfile, type FlowActivation } from '../../lib/dl/activations';

const PW = 540;
const PH = 225;
const LOG_MIN = -8;
const LOG_MAX = 1;

const SERIES: { key: FlowActivation; label: string; color: string }[] = [
  { key: 'sigmoid', label: 'Sigmoid', color: '#d65f3f' },
  { key: 'tanh', label: 'tanh', color: '#b48608' },
  { key: 'relu', label: 'ReLU', color: '#2f9e6e' },
];

interface FlowState extends Record<string, unknown> {
  depth: number;
  showSigmoid: boolean;
  showTanh: boolean;
  showRelu: boolean;
}

const DEFAULTS: FlowState = {
  depth: 12,
  showSigmoid: true,
  showTanh: false,
  showRelu: true,
};

export default function GradientFlowFigure({ spreadId = 'grad-flow' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<FlowState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const profiles = useMemo(
    () => ({
      sigmoid: gradientFlowProfile('sigmoid', state.depth),
      tanh: gradientFlowProfile('tanh', state.depth),
      relu: gradientFlowProfile('relu', state.depth),
    }),
    [state.depth],
  );

  const shown: Record<FlowActivation, boolean> = {
    sigmoid: state.showSigmoid,
    tanh: state.showTanh,
    relu: state.showRelu,
  };

  const toPx = (layer: number, v: number): [number, number] => {
    const lg = Math.max(LOG_MIN, Math.min(LOG_MAX, Math.log10(Math.max(v, 1e-12))));
    return [
      34 + (layer / state.depth) * (PW - 52),
      PH - 24 - ((lg - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (PH - 40),
    ];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Toggle label="Sigmoid" checked={state.showSigmoid} onChange={(v) => setState({ showSigmoid: v })} />
        <Toggle label="tanh" checked={state.showTanh} onChange={(v) => setState({ showTanh: v })} />
        <Toggle label="ReLU" checked={state.showRelu} onChange={(v) => setState({ showRelu: v })} />
      </div>

      <Stage2D viewBox={`0 0 ${PW} ${PH}`} ariaLabel="Log-scale gradient magnitude across network depth">
        <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        {Array.from({ length: LOG_MAX - LOG_MIN + 1 }, (_, i) => LOG_MIN + i).map((lg) => {
          const y = toPx(0, Math.pow(10, lg))[1];
          return (
            <g key={lg}>
              <line
                x1={32}
                y1={y}
                x2={PW - 16}
                y2={y}
                stroke={tokens.lineSoft}
                strokeDasharray={lg === 0 ? undefined : '3 5'}
              />
              <text x={5} y={y + 3} style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
                1e{lg}
              </text>
            </g>
          );
        })}

        {SERIES.filter((s) => shown[s.key]).map((s) => {
          const pts = profiles[s.key].map((v, l) => toPx(l, v));
          return (
            <g key={s.key}>
              <path
                d={`M${pts.map(([x, y]) => `${x},${y}`).join(' L')}`}
                fill="none"
                stroke={s.color}
                strokeWidth={2.4}
              />
              {pts.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={2.5} fill={s.color} />
              ))}
            </g>
          );
        })}

        <text x={34} y={PH - 7} style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
          ← input layer (gradient arrives last)
        </text>
        <text x={PW - 16} y={PH - 7} textAnchor="end" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
          output layer (loss) →
        </text>
      </Stage2D>

      <ControlsRow>
        <Slider
          label="Network depth"
          value={state.depth}
          min={4}
          max={24}
          step={1}
          unit="layers"
          onChange={(v) => setState({ depth: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={SERIES.filter((s) => shown[s.key]).map((s) => [
            `${s.label} L1`,
            profiles[s.key][0].toExponential(1),
          ])}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
