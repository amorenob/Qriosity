import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useSpreadStep,
  Segmented,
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
  makeMlpDataset,
  initMlp,
  forwardMlp,
  trainMlpStep,
  evalMlpAccuracy,
  countMlpParams,
  type MlpDatasetKind,
  type MlpActivation,
  type MlpNet,
} from '../../lib/dl/neurons';

const CANVAS_SIZE = 280;
const GRID = 68;
const C0: [number, number, number] = [214, 95, 63];
const C1: [number, number, number] = [47, 127, 184];

interface MlpState extends Record<string, unknown> {
  dataset: MlpDatasetKind;
  layers: number;
  units: number;
  act: MlpActivation;
  lr: number;
}

const DEFAULTS: MlpState = {
  dataset: 'circle',
  layers: 2,
  units: 4,
  act: 'tanh',
  lr: 1.5,
};

export default function MlpFigure({ spreadId = 'mlp' }: { spreadId?: string }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visible = useVisible(rootRef);
  const reduced = useReducedMotion();
  const { state, setState, following, refollow } = useSpreadStep<MlpState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const [epoch, setEpoch] = useState(0);
  const [loss, setLoss] = useState<number | null>(null);
  const [lossHist, setLossHist] = useState<number[]>([]);
  const [acc, setAcc] = useState(0);

  const data = useMemo(() => makeMlpDataset(state.dataset), [state.dataset]);
  const netRef = useRef<MlpNet>(initMlp(state.layers, state.units, 1));

  const drawBoundary = () => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const img = ctx.createImageData(GRID, GRID);
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        const x = (gx / (GRID - 1)) * 2 * DATA_RANGE - DATA_RANGE;
        const y = DATA_RANGE - (gy / (GRID - 1)) * 2 * DATA_RANGE;
        const q = forwardMlp(netRef.current, state.act, x, y).out;
        const i = (gy * GRID + gx) * 4;
        const t = q < 0.5 ? 1 - q * 2 : (q - 0.5) * 2;
        const c = q < 0.5 ? C0 : C1;
        img.data[i] = Math.round(247 + (c[0] - 247) * t * 0.55);
        img.data[i + 1] = Math.round(245 + (c[1] - 245) * t * 0.55);
        img.data[i + 2] = Math.round(240 + (c[2] - 240) * t * 0.55);
        img.data[i + 3] = 255;
      }
    }
    const tmp = document.createElement('canvas');
    tmp.width = GRID;
    tmp.height = GRID;
    tmp.getContext('2d')?.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.drawImage(tmp, 0, 0, GRID, GRID, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    for (const p of data) {
      const px = ((p.x + DATA_RANGE) / (2 * DATA_RANGE)) * CANVAS_SIZE;
      const py = CANVAS_SIZE - ((p.y + DATA_RANGE) / (2 * DATA_RANGE)) * CANVAS_SIZE;
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = p.label ? `rgb(${C1.join(',')})` : `rgb(${C0.join(',')})`;
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.stroke();
    }
  };

  useEffect(() => {
    setRunning(false);
    netRef.current = initMlp(
      state.layers,
      state.units,
      seed * 977 + state.layers * 31 + state.units * 7 + (state.act === 'relu' ? 5 : 0),
    );
    setEpoch(0);
    setLoss(null);
    setLossHist([]);
    setAcc(evalMlpAccuracy(netRef.current, state.act, data));
    drawBoundary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.layers, state.units, state.act, state.dataset, seed]);

  useSimLoop(
    () => {
      let l = 0;
      for (let k = 0; k < 10; k++) {
        l = trainMlpStep(netRef.current, state.act, data, state.lr);
      }
      setEpoch((e) => e + 10);
      setLoss(l);
      setLossHist((h) => (h.length > 200 ? [...h.slice(1), l] : [...h, l]));
      setAcc(evalMlpAccuracy(netRef.current, state.act, data));
      drawBoundary();
      return true;
    },
    { running: running && visible && !reduced },
  );

  const onTogglePlay = () => {
    if (reduced && !running) {
      let l = 0;
      const hist: number[] = [];
      for (let step = 0; step < 30; step++) {
        for (let k = 0; k < 10; k++) l = trainMlpStep(netRef.current, state.act, data, state.lr);
        hist.push(l);
      }
      setEpoch((e) => e + 300);
      setLoss(l);
      setLossHist((h) => [...h, ...hist].slice(-200));
      setAcc(evalMlpAccuracy(netRef.current, state.act, data));
      drawBoundary();
      return;
    }
    setRunning((r) => !r);
  };

  const paramCount = countMlpParams(state.layers, state.units);

  const sparkPath = useMemo(() => {
    if (lossHist.length < 2) return '';
    const max = Math.max(...lossHist, 0.7);
    return (
      'M' +
      lossHist
        .map((l, i) => `${(i / (lossHist.length - 1)) * 180},${32 - (l / max) * 28}`)
        .join(' L')
    );
  }, [lossHist]);

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
        <Segmented
          label="Dataset"
          value={state.dataset}
          onChange={(v) => setState({ dataset: v })}
          options={[
            { value: 'blobs', label: 'Blobs' },
            { value: 'circle', label: 'Circle' },
            { value: 'xor', label: 'XOR' },
            { value: 'spiral', label: 'Spiral' },
          ]}
        />
        <Segmented
          label="Act"
          value={state.act}
          onChange={(v) => setState({ act: v })}
          options={[
            { value: 'tanh', label: 'tanh' },
            { value: 'relu', label: 'ReLU' },
          ]}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)', gap: 12, alignItems: 'start' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            padding: 8,
            background: 'var(--paper)',
            border: '1px solid var(--line-soft)',
            borderRadius: 'var(--rad)',
          }}
        >
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>
            Decision boundary (σ heatmap)
          </span>
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            style={{
              width: '100%',
              maxWidth: 260,
              aspectRatio: '1 / 1',
              borderRadius: 'var(--rad)',
              border: '1px solid var(--line)',
              display: 'block',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ControlsRow>
            <Slider
              label="Hidden layers"
              value={state.layers}
              min={1}
              max={4}
              step={1}
              onChange={(v) => setState({ layers: v })}
            />
            <Slider
              label="Units / layer"
              value={state.units}
              min={2}
              max={8}
              step={1}
              onChange={(v) => setState({ units: v })}
            />
            <Slider
              label="Learning rate"
              value={state.lr}
              min={0.1}
              max={5}
              step={0.1}
              onChange={(v) => setState({ lr: v })}
            />
          </ControlsRow>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <PlayPause playing={running} onToggle={onTogglePlay} label="Train MLP" />
            <button
              type="button"
              className="kit-icon-btn"
              onClick={() => {
                setRunning(false);
                setSeed((x) => x + 1);
              }}
            >
              ↺ Reset
            </button>
          </div>

          <div
            style={{
              background: 'var(--paper)',
              border: '1px solid var(--line-soft)',
              borderRadius: 'var(--rad)',
              padding: '8px 10px',
            }}
          >
            <div className="mono" style={{ fontSize: 11, color: tokens.inkSoft, marginBottom: 4 }}>
              2 → {Array(state.layers).fill(state.units).join(' → ')} → 1 ({paramCount} params)
            </div>
            <svg width="100%" viewBox="0 0 180 34" preserveAspectRatio="none" style={{ display: 'block', height: 34 }}>
              <path d={sparkPath} fill="none" stroke={tokens.live} strokeWidth={1.6} />
            </svg>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Epoch', epoch],
            ['Loss', loss === null ? '—' : loss.toFixed(3)],
            ['Accuracy', `${acc.toFixed(0)}%`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
