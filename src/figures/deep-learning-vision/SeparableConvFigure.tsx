import { useMemo } from 'react';
import {
  useSpreadStep,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { separableConvCost } from '../../lib/dl/convBlocks';

function fmtCount(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)} M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} k`;
  return String(Math.round(n));
}

interface SepState extends Record<string, unknown> {
  cin: number;
  cout: number;
  k: number;
  hw: number;
}

const DEFAULTS: SepState = { cin: 128, cout: 128, k: 3, hw: 56 };

export default function SeparableConvFigure({ spreadId = 'separable' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<SepState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const cost = useMemo(
    () => separableConvCost(state.cin, state.cout, state.k, state.hw),
    [state.cin, state.cout, state.k, state.hw],
  );

  const bar = (val: number, max: number, color: string) => (
    <div style={{ flex: 1, height: 12, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' }}>
      <div
        style={{
          width: `${Math.max(1.5, (val / max) * 100)}%`,
          height: '100%',
          borderRadius: 99,
          background: color,
          transition: 'width var(--dur-1) var(--ease-out)',
        }}
      />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <ControlsRow>
        <Slider label="C_in" value={state.cin} min={16} max={512} step={16} onChange={(v) => setState({ cin: v })} />
        <Slider label="C_out" value={state.cout} min={16} max={512} step={16} onChange={(v) => setState({ cout: v })} />
        <Slider label="Kernel k" value={state.k} min={3} max={7} step={2} onChange={(v) => setState({ k: v })} />
        <Slider label="H = W" value={state.hw} min={14} max={224} step={14} onChange={(v) => setState({ hw: v })} />
      </ControlsRow>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
        <div
          style={{
            background: 'var(--paper)',
            border: '1px solid var(--line-soft)',
            borderRadius: 'var(--rad)',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span className="eyebrow" style={{ fontSize: 10.5, color: tokens.ink }}>Standard {state.k}×{state.k} conv</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, width: 46, color: tokens.inkFaint }}>params</span>
            {bar(cost.stdParams, cost.stdParams, '#d65f3f')}
            <span className="mono" style={{ fontSize: 11.5, width: 64, textAlign: 'right' }}>{fmtCount(cost.stdParams)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, width: 46, color: tokens.inkFaint }}>MACs</span>
            {bar(cost.stdMacs, cost.stdMacs, '#d65f3f')}
            <span className="mono" style={{ fontSize: 11.5, width: 64, textAlign: 'right' }}>{fmtCount(cost.stdMacs)}</span>
          </div>
        </div>

        <div
          style={{
            background: 'var(--paper)',
            border: '1px solid var(--line-soft)',
            borderRadius: 'var(--rad)',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span className="eyebrow" style={{ fontSize: 10.5, color: tokens.ink }}>Depthwise → 1×1 pointwise</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, width: 46, color: tokens.inkFaint }}>params</span>
            {bar(cost.sepParams, cost.stdParams, tokens.live)}
            <span className="mono" style={{ fontSize: 11.5, width: 64, textAlign: 'right' }}>{fmtCount(cost.sepParams)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11, width: 46, color: tokens.inkFaint }}>MACs</span>
            {bar(cost.sepMacs, cost.stdMacs, tokens.live)}
            <span className="mono" style={{ fontSize: 11.5, width: 64, textAlign: 'right' }}>{fmtCount(cost.sepMacs)}</span>
          </div>
          <div className="mono" style={{ fontSize: 10.5, color: tokens.inkFaint, display: 'flex', justifyContent: 'space-between' }}>
            <span>DW: {fmtCount(cost.dwMacs)}</span>
            <span>PW 1×1: {fmtCount(cost.pwMacs)}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Speedup', `${cost.ratio.toFixed(1)}× cheaper`],
            ['Theory', `1/(1/${state.cout} + 1/${state.k * state.k}) = ${cost.theoretical.toFixed(1)}×`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
