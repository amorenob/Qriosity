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
  propagateInitVariance,
  type InitScheme,
  type InitActivation,
} from '../../lib/dl/trainingDynamics';

const L = 14;
const PW = 540;
const PH = 230;
const LO = -3;
const HI = 1.2;

const SCHEMES: { value: InitScheme; label: string }[] = [
  { value: 'small', label: 'Small (0.2/n)' },
  { value: 'xavier', label: 'Xavier (1/n)' },
  { value: 'he', label: 'He (2/n)' },
  { value: 'large', label: 'Large (6/n)' },
];

interface InitState extends Record<string, unknown> {
  scheme: InitScheme;
  act: InitActivation;
}

const DEFAULTS: InitState = { scheme: 'xavier', act: 'tanh' };

export default function InitVarianceFigure({ spreadId = 'init-var' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<InitState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const stds = useMemo(
    () => propagateInitVariance(state.scheme, state.act, L, 64),
    [state.scheme, state.act],
  );
  const last = stds[stds.length - 1];

  const clampLog = (v: number) => Math.max(LO, Math.min(HI, Math.log10(Math.max(1e-6, v))));
  const px = (l: number) => 38 + (l / L) * (PW - 60);
  const py = (v: number) => PH - 28 - ((clampLog(v) - LO) / (HI - LO)) * (PH - 46);
  const path = `M${stds.map((v, l) => `${px(l)},${py(v)}`).join(' L')}`;

  const verdict =
    last < 0.06
      ? { label: 'Vanished', kind: 'bad' as const }
      : last > 6
        ? { label: 'Exploded', kind: 'bad' as const }
        : last >= 0.3 && last <= 3
          ? { label: 'Healthy (~1)', kind: 'good' as const }
          : { label: 'Drifting', kind: 'neutral' as const };

  const tip =
    state.scheme === 'xavier' && state.act === 'relu'
      ? 'Xavier assumes symmetric activations; ReLU zeroes half the signal so variance still shrinks each layer → switch to He.'
      : state.scheme === 'he' && state.act === 'tanh'
        ? 'He doubles variance for ReLU; with tanh that runs hot → use Xavier for tanh/sigmoid.'
        : state.scheme === 'he' && state.act === 'relu'
          ? 'He init (2/n) cancels ReLU halving, holding activation std near 1 through all 14 layers.'
          : state.scheme === 'xavier' && state.act === 'tanh'
            ? 'Xavier init (1/n) holds activation std near 1 through symmetric tanh layers.'
            : 'Extreme initial scales vanish or explode geometrically before the first gradient step.';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Segmented
          label="Init"
          value={state.scheme}
          onChange={(v) => setState({ scheme: v })}
          options={SCHEMES}
        />
        <Segmented
          label="Activation"
          value={state.act}
          onChange={(v) => setState({ act: v })}
          options={[
            { value: 'tanh', label: 'tanh' },
            { value: 'relu', label: 'ReLU' },
          ]}
        />
      </div>

      <Stage2D viewBox={`0 0 ${PW} ${PH}`} ariaLabel="Activation standard deviation across 14 random layers">
        <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        <rect x={38} y={py(3)} width={PW - 60} height={py(0.3) - py(3)} fill={tokens.live} opacity={0.08} />
        <line x1={38} y1={py(1)} x2={PW - 22} y2={py(1)} stroke={tokens.live} strokeWidth={1} strokeDasharray="4 4" opacity={0.65} />
        <text x={PW - 24} y={py(1) - 4} textAnchor="end" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.live }}>
          std = 1 (ideal)
        </text>
        {[1, 0.1, 0.01, 10].map((v) => (
          <g key={v}>
            <line x1={38} y1={py(v)} x2={PW - 22} y2={py(v)} stroke={tokens.lineSoft} strokeWidth={0.6} />
            <text x={32} y={py(v) + 3} textAnchor="end" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
              {v}
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke={tokens.accent} strokeWidth={2.4} />
        {stds.map((v, l) => (
          <circle key={l} cx={px(l)} cy={py(v)} r={2.8} fill={tokens.accent} />
        ))}
        <text x={px(0)} y={PH - 8} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
          in
        </text>
        <text x={px(L)} y={PH - 8} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
          layer {L}
        </text>
        <text x={PW / 2} y={PH - 8} textAnchor="middle" style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}>
          depth →
        </text>
      </Stage2D>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            [`Std at layer ${L}`, last < 0.001 ? last.toExponential(1) : last.toFixed(3)],
            ['Per-layer ×', Math.pow(last / stds[0], 1 / L).toFixed(3)],
          ]}
          verdict={verdict}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>

      <p style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
        {tip}
      </p>
    </div>
  );
}
