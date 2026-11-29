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
import { DROPOUT_LAYERS, sampleDropoutMask } from '../../lib/dl/regularization';

const W = 540;
const H = 260;
const RX = 82;

const xOf = (l: number) => RX + (l / (DROPOUT_LAYERS.length - 1)) * (W - 2 * RX);
const yOf = (l: number, i: number) => 28 + ((i + 0.5) / DROPOUT_LAYERS[l]) * (H - 56);

interface DropState extends Record<string, unknown> {
  p: number;
  mode: 'train' | 'eval';
}

const DEFAULTS: DropState = { p: 0.5, mode: 'train' };

export default function DropoutFigure({ spreadId = 'dropout' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<DropState>(spreadId, DEFAULTS);
  const [seed, setSeed] = useState(1);
  const tokens = readTokens();

  const training = state.mode === 'train';
  const mask = useMemo(
    () => sampleDropoutMask(DROPOUT_LAYERS, state.p, seed, training),
    [state.p, seed, training],
  );

  const hiddenTotal = DROPOUT_LAYERS.slice(1, -1).reduce((a, b) => a + b, 0);
  const alive = mask.slice(1, -1).flat().filter(Boolean).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Segmented
          label="Mode"
          value={state.mode}
          onChange={(v) => setState({ mode: v })}
          options={[
            { value: 'train', label: 'Training' },
            { value: 'eval', label: 'Inference' },
          ]}
        />
        <button
          type="button"
          className="kit-icon-btn kit-icon-btn--active"
          disabled={!training}
          onClick={() => setSeed((x) => x + 1)}
        >
          ⟳ Resample mask
        </button>
      </div>

      <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="MLP with Bernoulli dropout mask on hidden units">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        {DROPOUT_LAYERS.slice(0, -1).map((n, l) =>
          Array.from({ length: n }, (_, i) =>
            Array.from({ length: DROPOUT_LAYERS[l + 1] }, (_, j) => {
              const aliveEdge = mask[l][i] && mask[l + 1][j];
              return (
                <line
                  key={`${l}-${i}-${j}`}
                  x1={xOf(l)}
                  y1={yOf(l, i)}
                  x2={xOf(l + 1)}
                  y2={yOf(l + 1, j)}
                  stroke={aliveEdge ? tokens.inkFaint : tokens.lineSoft}
                  strokeWidth={aliveEdge ? 1 : 0.6}
                  opacity={aliveEdge ? 0.55 : 0.25}
                />
              );
            }),
          ),
        )}

        {DROPOUT_LAYERS.map((n, l) =>
          Array.from({ length: n }, (_, i) => {
            const aliveNode = mask[l][i];
            const isHidden = l > 0 && l < DROPOUT_LAYERS.length - 1;
            return (
              <g key={`${l}-${i}`}>
                <circle
                  cx={xOf(l)}
                  cy={yOf(l, i)}
                  r={10.5}
                  fill={aliveNode ? (isHidden ? tokens.accent : 'var(--paper-2)') : 'var(--paper-2)'}
                  opacity={aliveNode ? (isHidden ? 0.88 : 1) : 0.55}
                  stroke={aliveNode ? tokens.line : '#d65f3f'}
                  strokeWidth={aliveNode ? 1 : 1.6}
                />
                {!aliveNode && (
                  <text
                    x={xOf(l)}
                    y={yOf(l, i) + 4}
                    textAnchor="middle"
                    style={{ fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 700, fill: '#d65f3f' }}
                  >
                    ×
                  </text>
                )}
              </g>
            );
          }),
        )}

        {['input', 'hidden (masked)', 'hidden (masked)', 'output'].map((t, l) => (
          <text
            key={t + l}
            x={xOf(l)}
            y={H - 7}
            textAnchor="middle"
            style={{ fontFamily: 'var(--mono)', fontSize: 9.5, fill: tokens.inkFaint }}
          >
            {t}
          </text>
        ))}

        {!training && (
          <text
            x={W / 2}
            y={19}
            textAnchor="middle"
            style={{ fontFamily: 'var(--mono)', fontSize: 10.5, fill: tokens.live }}
          >
            inference: all units active — implicit ensemble average in one pass
          </text>
        )}
      </Stage2D>

      <ControlsRow>
        <Slider
          label="Drop probability p"
          value={state.p}
          min={0}
          max={0.8}
          step={0.05}
          onChange={(v) => setState({ p: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Hidden alive', training ? `${alive} / ${hiddenTotal}` : `${hiddenTotal} / ${hiddenTotal} (all)`],
            ['Implicit ensemble', `2^${hiddenTotal} = ${Math.pow(2, hiddenTotal).toLocaleString()}`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
