import { useMemo, useRef, useState } from 'react';
import {
  useSpreadStep,
  Stage2D,
  Slider,
  PlayPause,
  Readout,
  FollowPill,
  ControlsRow,
  useSimLoop,
  useVisible,
  useReducedMotion,
  readTokens,
} from '@kit';
import {
  DATA_RANGE,
  makeNeuronPoints,
  evalNeuron,
  stepNeuron,
  sigmoid,
} from '../../lib/dl/neurons';

const W = 340;
const H = 280;
const C0 = '#d65f3f';
const C1 = '#2f7fb8';

interface NeuronState extends Record<string, unknown> {
  w1: number;
  w2: number;
  b: number;
}

const DEFAULTS: NeuronState = { w1: 0.4, w2: -0.8, b: 0.6 };

const toPx = (x: number, y: number): [number, number] => [
  ((x + DATA_RANGE) / (2 * DATA_RANGE)) * W,
  H - ((y + DATA_RANGE) / (2 * DATA_RANGE)) * H,
];

export default function NeuronFigure({ spreadId = 'neuron' }: { spreadId?: string }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const visible = useVisible(rootRef);
  const reduced = useReducedMotion();
  const { state, setState, following, refollow } = useSpreadStep<NeuronState>(spreadId, DEFAULTS);
  const [training, setTraining] = useState(false);
  const tokens = readTokens();

  const pts = useMemo(() => makeNeuronPoints(42), []);
  const metrics = useMemo(
    () => evalNeuron(pts, state.w1, state.w2, state.b),
    [pts, state.w1, state.w2, state.b],
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  useSimLoop(
    () => {
      const cur = stateRef.current;
      const next = stepNeuron(pts, cur.w1, cur.w2, cur.b, 0.6);
      setState({ w1: next.w1, w2: next.w2, b: next.b });
      if (next.gradNorm < 0.004) {
        setTraining(false);
        return false;
      }
      return true;
    },
    { running: training && visible && !reduced },
  );

  const toggleTrain = () => {
    if (reduced && !training) {
      let cur = { ...stateRef.current };
      for (let i = 0; i < 80; i++) {
        const next = stepNeuron(pts, cur.w1, cur.w2, cur.b, 0.6);
        cur = { w1: next.w1, w2: next.w2, b: next.b };
        if (next.gradNorm < 0.004) break;
      }
      setState(cur);
      return;
    }
    setTraining((t) => !t);
  };

  const line = useMemo(() => {
    const pts2: [number, number][] = [];
    if (Math.abs(state.w2) > 1e-6) {
      for (const x of [-DATA_RANGE, DATA_RANGE]) {
        pts2.push([x, (-state.b - state.w1 * x) / state.w2]);
      }
    } else if (Math.abs(state.w1) > 1e-6) {
      for (const y of [-DATA_RANGE, DATA_RANGE]) {
        pts2.push([(-state.b - state.w2 * y) / state.w1, y]);
      }
    } else return null;
    return { a: toPx(pts2[0][0], pts2[0][1]), b: toPx(pts2[1][0], pts2[1][1]) };
  }, [state.w1, state.w2, state.b]);

  const shade = useMemo(() => {
    if (!line) return null;
    const n = Math.hypot(state.w1, state.w2) || 1;
    const push = (pt: [number, number]): [number, number] => [
      pt[0] + (state.w1 / n) * 900,
      pt[1] - (state.w2 / n) * 900,
    ];
    const pA = line.a;
    const pB = line.b;
    const qB = push(pB);
    const qA = push(pA);
    return `${pA[0]},${pA[1]} ${pB[0]},${pB[1]} ${qB[0]},${qB[1]} ${qA[0]},${qA[1]}`;
  }, [line, state.w1, state.w2]);

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Stage2D viewBox={`0 0 ${W} ${H}`} ariaLabel="Single neuron linear decision boundary">
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={10} fill="var(--paper)" stroke={tokens.line} />
        <clipPath id="q-np-clip">
          <rect x={1} y={1} width={W - 2} height={H - 2} rx={10} />
        </clipPath>
        <g clipPath="url(#q-np-clip)">
          {shade && <polygon points={shade} fill={C1} opacity={0.09} />}
          <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke={tokens.lineSoft} />
          <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke={tokens.lineSoft} />
          {pts.map((p, i) => {
            const [px, py] = toPx(p.x, p.y);
            const correct = (sigmoid(state.w1 * p.x + state.w2 * p.y + state.b) > 0.5 ? 1 : 0) === p.label;
            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={4.3}
                fill={p.label ? C1 : C0}
                stroke={correct ? 'none' : tokens.ink}
                strokeWidth={correct ? 0 : 1.8}
                opacity={0.92}
              />
            );
          })}
          {line && (
            <line
              x1={line.a[0]}
              y1={line.a[1]}
              x2={line.b[0]}
              y2={line.b[1]}
              stroke={tokens.ink}
              strokeWidth={2.4}
            />
          )}
        </g>
      </Stage2D>

      <div
        className="mono"
        style={{
          fontSize: 12.5,
          textAlign: 'center',
          padding: '7px 10px',
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
          color: 'var(--ink)',
        }}
      >
        ŷ = σ({state.w1.toFixed(2)}·x₁ + {state.w2.toFixed(2)}·x₂ + {state.b.toFixed(2)})
      </div>

      <ControlsRow>
        <Slider
          label="w₁"
          value={state.w1}
          min={-3}
          max={3}
          step={0.02}
          onChange={(v) => {
            setTraining(false);
            setState({ w1: v });
          }}
        />
        <Slider
          label="w₂"
          value={state.w2}
          min={-3}
          max={3}
          step={0.02}
          onChange={(v) => {
            setTraining(false);
            setState({ w2: v });
          }}
        />
        <Slider
          label="Bias b"
          value={state.b}
          min={-3}
          max={3}
          step={0.02}
          onChange={(v) => {
            setTraining(false);
            setState({ b: v });
          }}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <PlayPause playing={training} onToggle={toggleTrain} label="Train neuron" />
        <Readout
          items={[
            ['Accuracy', `${metrics.acc.toFixed(0)}%`],
            ['Log loss', metrics.loss.toFixed(3)],
            ['Wrong', metrics.misclassified, 'pts'],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
