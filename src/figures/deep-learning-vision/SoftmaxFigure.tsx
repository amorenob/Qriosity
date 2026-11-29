import { useMemo } from 'react';
import {
  useSpreadStep,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { softmax, entropyBits } from '../../lib/dl/activations';

const CLASSES = ['cat', 'dog', 'fox', 'car'] as const;
const COLORS = ['#4f46e5', '#0d9488', '#b45309', '#9d4150'];

interface SoftmaxState extends Record<string, unknown> {
  z0: number;
  z1: number;
  z2: number;
  z3: number;
  temp: number;
}

const DEFAULTS: SoftmaxState = { z0: 2.0, z1: 1.1, z2: 0.2, z3: -1.2, temp: 1.0 };

export default function SoftmaxFigure({ spreadId = 'softmax' }: { spreadId?: string }) {
  const { state, setState, following, refollow } = useSpreadStep<SoftmaxState>(spreadId, DEFAULTS);
  const tokens = readTokens();
  const logits = [state.z0, state.z1, state.z2, state.z3];

  const probs = useMemo(() => softmax(logits, state.temp), [state.z0, state.z1, state.z2, state.z3, state.temp]);
  const entropy = useMemo(() => entropyBits(probs), [probs]);
  const maxEntropy = Math.log2(CLASSES.length);
  const topIdx = probs.indexOf(Math.max(...probs));

  const setLogit = (idx: number, val: number) => {
    const keys = ['z0', 'z1', 'z2', 'z3'] as const;
    setState({ [keys[idx]]: val } as Partial<SoftmaxState>);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14,
          padding: 12,
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkFaint }}>Logits z</span>
          {CLASSES.map((c, i) => (
            <Slider
              key={c}
              label={c}
              value={logits[i]}
              min={-4}
              max={4}
              step={0.1}
              onChange={(v) => setLogit(i, v)}
            />
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkFaint }}>Probabilities (sum = 1)</span>
          {CLASSES.map((c, i) => (
            <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: COLORS[i], width: 30 }}>
                {c}
              </span>
              <div style={{ flex: 1, height: 14, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${probs[i] * 100}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: COLORS[i],
                    opacity: i === topIdx ? 1 : 0.55,
                    transition: 'width var(--dur-1) var(--ease-out)',
                  }}
                />
              </div>
              <span className="mono" style={{ fontSize: 11.5, width: 46, textAlign: 'right', color: tokens.ink }}>
                {(probs[i] * 100).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <ControlsRow>
        <Slider
          label="Temperature T"
          value={state.temp}
          min={0.1}
          max={6}
          step={0.05}
          formatValue={(v) =>
            `${v.toFixed(2)}${v < 0.5 ? ' (sharp)' : v > 3 ? ' (flat)' : ''}`
          }
          onChange={(v) => setState({ temp: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Top class', `${CLASSES[topIdx]} (${(probs[topIdx] * 100).toFixed(0)}%)`],
            ['Entropy', `${entropy.toFixed(2)} / ${maxEntropy.toFixed(0)} bits`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
