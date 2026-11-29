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
  OPT_RANGE,
  SURFACES,
  createOptTracker,
  stepOptimizer,
  type SurfaceKey,
  type OptimizerKey,
  type OptTracker,
} from '../../lib/dl/optimization';

const SZ = 290;

const OPT_META: Record<OptimizerKey, { name: string; color: string }> = {
  sgd: { name: 'SGD', color: '#d65f3f' },
  momentum: { name: 'Momentum', color: '#b48608' },
  rmsprop: { name: 'RMSProp', color: '#2f7fb8' },
  adam: { name: 'Adam', color: '#2f9e6e' },
};

const toPx = (x: number, y: number): [number, number] => [
  ((x + OPT_RANGE) / (2 * OPT_RANGE)) * SZ,
  ((OPT_RANGE - y) / (2 * OPT_RANGE)) * SZ,
];

const fromPx = (px: number, py: number): [number, number] => [
  (px / SZ) * 2 * OPT_RANGE - OPT_RANGE,
  OPT_RANGE - (py / SZ) * 2 * OPT_RANGE,
];

interface RaceState extends Record<string, unknown> {
  surf: SurfaceKey;
  optA: OptimizerKey;
  optB: OptimizerKey;
  lr: number;
}

const DEFAULTS: RaceState = {
  surf: 'ravine',
  optA: 'sgd',
  optB: 'adam',
  lr: 0.04,
};

export default function OptimizerRaceFigure({ spreadId = 'opt-race' }: { spreadId?: string }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visible = useVisible(rootRef);
  const reduced = useReducedMotion();
  const { state, setState, following, refollow } = useSpreadStep<RaceState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const surfSpec = SURFACES[state.surf] ?? SURFACES.ravine;
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);

  const startRef = useRef<[number, number]>(surfSpec.start);
  const trackerA = useRef<OptTracker>(createOptTracker(...surfSpec.start));
  const trackerB = useRef<OptTracker>(createOptTracker(...surfSpec.start));

  const heatmap = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = SZ;
    cv.height = SZ;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    let mn = Infinity;
    let mx = -Infinity;
    const vals = new Float64Array(SZ * SZ);
    for (let py = 0; py < SZ; py++) {
      for (let px = 0; px < SZ; px++) {
        const [x, y] = fromPx(px + 0.5, py + 0.5);
        const v = surfSpec.f(x, y);
        vals[py * SZ + px] = v;
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
    }
    const img = ctx.createImageData(SZ, SZ);
    for (let i = 0; i < vals.length; i++) {
      const t = Math.pow((vals[i] - mn) / (mx - mn + 1e-12), 0.5);
      const band = Math.abs((((vals[i] - mn) / (mx - mn)) * 14) % 1 - 0.5) < 0.06 ? 0.88 : 1;
      img.data[i * 4] = Math.round((247 - t * 150) * band);
      img.data[i * 4 + 1] = Math.round((245 - t * 160) * band);
      img.data[i * 4 + 2] = Math.round((240 - t * 90) * band);
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }, [surfSpec]);

  const resetRace = (sx?: number, sy?: number) => {
    const [x0, y0] = sx === undefined ? startRef.current : [sx, sy!];
    startRef.current = [x0, y0];
    trackerA.current = createOptTracker(x0, y0);
    trackerB.current = createOptTracker(x0, y0);
    setRunning(false);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    startRef.current = surfSpec.start;
    resetRace(...surfSpec.start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.surf, state.optA, state.optB]);

  const drawCanvas = () => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    if (heatmap) ctx.drawImage(heatmap, 0, 0);
    else {
      ctx.fillStyle = '#eee';
      ctx.fillRect(0, 0, SZ, SZ);
    }
    for (const [tr, kind] of [
      [trackerA.current, state.optA],
      [trackerB.current, state.optB],
    ] as [OptTracker, OptimizerKey][]) {
      ctx.strokeStyle = OPT_META[kind].color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      tr.path.forEach(([x, y], i) => {
        const [px, py] = toPx(x, y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const [hx, hy] = toPx(tr.x, tr.y);
      ctx.beginPath();
      ctx.arc(hx, hy, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = OPT_META[kind].color;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    const [sx, sy] = toPx(...startRef.current);
    ctx.beginPath();
    ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28,25,23,0.75)';
    ctx.fill();
  };

  useEffect(() => {
    drawCanvas();
  });

  useSimLoop(
    () => {
      for (let k = 0; k < 4; k++) {
        stepOptimizer(trackerA.current, state.optA, surfSpec.g, state.lr);
        stepOptimizer(trackerB.current, state.optB, surfSpec.g, state.lr);
      }
      setTick((n) => n + 1);
      if (trackerA.current.done && trackerB.current.done) {
        setRunning(false);
        return false;
      }
      return true;
    },
    { running: running && visible && !reduced },
  );

  const onToggleRace = () => {
    if (trackerA.current.done && trackerB.current.done) {
      resetRace();
    }
    if (reduced && !running) {
      for (let k = 0; k < 180; k++) {
        stepOptimizer(trackerA.current, state.optA, surfSpec.g, state.lr);
        stepOptimizer(trackerB.current, state.optB, surfSpec.g, state.lr);
      }
      setTick((n) => n + 1);
      return;
    }
    setRunning((r) => !r);
  };

  const a = trackerA.current;
  const b = trackerB.current;

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Segmented
        label="Surface"
        value={state.surf}
        onChange={(v) => setState({ surf: v })}
        options={(Object.keys(SURFACES) as SurfaceKey[]).map((k) => ({
          value: k,
          label: SURFACES[k].name,
        }))}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)', gap: 12, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>
            Click surface to move start
          </span>
          <canvas
            ref={canvasRef}
            width={SZ}
            height={SZ}
            style={{
              width: '100%',
              maxWidth: SZ,
              aspectRatio: '1 / 1',
              borderRadius: 'var(--rad)',
              border: '1px solid var(--line)',
              cursor: 'crosshair',
              display: 'block',
            }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const [x, y] = fromPx(
                ((e.clientX - r.left) / r.width) * SZ,
                ((e.clientY - r.top) / r.height) * SZ,
              );
              resetRace(x, y);
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Segmented
            label="Racer A"
            value={state.optA}
            onChange={(v) => setState({ optA: v })}
            options={(Object.keys(OPT_META) as OptimizerKey[]).map((k) => ({
              value: k,
              label: OPT_META[k].name,
            }))}
          />
          <Segmented
            label="Racer B"
            value={state.optB}
            onChange={(v) => setState({ optB: v })}
            options={(Object.keys(OPT_META) as OptimizerKey[]).map((k) => ({
              value: k,
              label: OPT_META[k].name,
            }))}
          />
          <ControlsRow>
            <Slider
              label="Learning rate"
              value={Math.log10(state.lr)}
              min={-3}
              max={-0.5}
              step={0.02}
              formatValue={(v) => Math.pow(10, v).toFixed(3)}
              onChange={(v) => setState({ lr: Math.pow(10, v) })}
            />
          </ControlsRow>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <PlayPause playing={running} onToggle={onToggleRace} label="Run race" />
            <button type="button" className="kit-icon-btn" onClick={() => resetRace()}>
              ↺ Reset
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            [
              `${OPT_META[state.optA].name}`,
              `L=${surfSpec.f(a.x, a.y).toFixed(3)} (${a.path.length - 1} steps${a.done ? `, ${a.done}` : ''})`,
            ],
            [
              `${OPT_META[state.optB].name}`,
              `L=${surfSpec.f(b.x, b.y).toFixed(3)} (${b.path.length - 1} steps${b.done ? `, ${b.done}` : ''})`,
            ],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
