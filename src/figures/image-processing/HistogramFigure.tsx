import { useEffect, useMemo, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Slider,
  Toggle,
  useSpreadStep,
} from '@kit';
import {
  applyLut,
  buildEqualizationLut,
  buildToneLut,
  computeHistogram,
  countUsedLevels,
  createMistyValley,
  VALLEY_H,
  VALLEY_W,
} from '@lib/image/histogram';

export interface HistogramState {
  brightness: number;
  contrast: number;
  gamma: number;
  equalize: boolean;
  [key: string]: unknown;
}

const INITIAL: HistogramState = {
  brightness: 0,
  contrast: 1,
  gamma: 1,
  equalize: false,
};

const BINS = 64;

function drawGray(cv: HTMLCanvasElement | null, px: Uint8Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const img = ctx.createImageData(VALLEY_W, VALLEY_H);
  for (let i = 0; i < px.length; i++) {
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = px[i];
    img.data[i * 4 + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = VALLEY_W;
  off.height = VALLEY_H;
  off.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, 0, 0, VALLEY_W, VALLEY_H, 0, 0, cv.width, cv.height);
}

export default function HistogramFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<HistogramState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<HistogramState>(spread, { ...INITIAL, ...initial });
  const beforeRef = useRef<HTMLCanvasElement | null>(null);
  const afterRef = useRef<HTMLCanvasElement | null>(null);

  const base = useMemo(() => createMistyValley(), []);
  const lut = useMemo(
    () =>
      state.equalize
        ? buildEqualizationLut(base)
        : buildToneLut(state.brightness, state.contrast, state.gamma),
    [base, state.brightness, state.contrast, state.gamma, state.equalize],
  );
  const out = useMemo(() => applyLut(base, lut), [base, lut]);
  const histBefore = useMemo(() => computeHistogram(base, BINS), [base]);
  const histAfter = useMemo(() => computeHistogram(out, BINS), [out]);
  const usedLevels = useMemo(() => countUsedLevels(out), [out]);

  useEffect(() => drawGray(beforeRef.current, base), [base]);
  useEffect(() => drawGray(afterRef.current, out), [out]);

  const HW = 520;
  const HH = 96;
  const maxB = Math.max(1, ...histBefore);
  const maxA = Math.max(1, ...histAfter);

  const cdfPath = useMemo(() => {
    let cum = 0;
    const pts = histAfter.map((c, i) => {
      cum += c;
      return `${((i + 0.5) / BINS) * HW},${HH - (cum / out.length) * (HH - 6)}`;
    });
    return 'M' + pts.join(' L');
  }, [histAfter, out.length]);

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Point operations and histogram: ${state.equalize ? 'histogram equalized' : `brightness ${state.brightness}, contrast ${state.contrast.toFixed(2)}, gamma ${state.gamma.toFixed(2)}`}`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Input vs LUT output + histogram &amp; CDF
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Mode', state.equalize ? 'CDF eq' : 'Curve'],
              ['Levels', `${usedLevels}/256`],
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>Input (low contrast)</span>
            <canvas ref={beforeRef} width={252} height={180} style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>Output ({state.equalize ? 'equalized' : 'tone curve'})</span>
            <canvas ref={afterRef} width={252} height={180} style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block' }} />
          </div>
        </div>

        <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad)', padding: '8px 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)', marginBottom: 6 }}>
            <span>gray: input · accent: output · teal: output CDF</span>
            <span>0 → 255</span>
          </div>
          <svg width="100%" viewBox={`0 0 ${HW} ${HH + 2}`} preserveAspectRatio="none" style={{ display: 'block', height: 84 }}>
            {histBefore.map((c, i) => (
              <rect key={`b-${i}`} x={(i / BINS) * HW} y={HH - (c / maxB) * (HH - 6)} width={HW / BINS - 1} height={(c / maxB) * (HH - 6)} fill="var(--line)" />
            ))}
            {histAfter.map((c, i) => (
              <rect key={`a-${i}`} x={(i / BINS) * HW + 1} y={HH - (c / maxA) * (HH - 6)} width={HW / BINS - 2.5} height={(c / maxA) * (HH - 6)} fill="var(--accent)" opacity={0.62} />
            ))}
            <path d={cdfPath} fill="none" stroke="var(--live)" strokeWidth={2} />
          </svg>
        </div>
      </div>

      <ControlsRow>
        <Slider
          label="Brightness"
          min={-80}
          max={80}
          step={1}
          value={state.brightness}
          disabled={state.equalize}
          formatValue={(v) => (v > 0 ? `+${v}` : String(v))}
          onChange={(brightness) => setState({ brightness })}
        />
        <Slider
          label="Contrast"
          min={0.3}
          max={3}
          step={0.05}
          value={state.contrast}
          disabled={state.equalize}
          formatValue={(v) => `×${v.toFixed(2)}`}
          onChange={(contrast) => setState({ contrast })}
        />
        <Slider
          label="Gamma"
          min={0.3}
          max={2.5}
          step={0.05}
          value={state.gamma}
          disabled={state.equalize}
          onChange={(gamma) => setState({ gamma })}
        />
        <Toggle
          label="Equalize"
          checked={state.equalize}
          onChange={(equalize) => setState({ equalize })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
