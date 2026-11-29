import { useEffect, useMemo, useRef } from 'react';
import {
  useSpreadStep,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  CANNY_N,
  makeCannyScene,
  gaussianSmooth5,
  sobelGradients,
  nonMaxSuppression,
  hysteresisLink,
  countHysteresis,
  type CannyStage,
} from '../../lib/image/edges';

interface CannyParams {
  stage: CannyStage;
  tLow: number;
  tHigh: number;
}

const DEFAULTS: CannyParams = {
  stage: 4,
  tLow: 0.08,
  tHigh: 0.22,
};

const STAGES: { id: CannyStage; label: string; sub: string; note: string }[] = [
  {
    id: 0,
    label: 'Input',
    sub: 'noisy scene',
    note: "Raw input. Noise produces spurious gradients everywhere — running edge detection directly on this would find edges that don't exist.",
  },
  {
    id: 1,
    label: '1 · Smooth',
    sub: 'Gaussian σ≈1.4',
    note: "Gaussian smoothing trades a little edge sharpness for a lot of noise suppression. The σ is Canny's first knob: bigger = fewer, smoother edges.",
  },
  {
    id: 2,
    label: '2 · Gradient',
    sub: 'Sobel |∇I|',
    note: 'Sobel filters estimate ∂I/∂x and ∂I/∂y; the magnitude lights up wherever intensity changes fast — but edges are thick smears, several pixels wide.',
  },
  {
    id: 3,
    label: '3 · Thin',
    sub: 'non-max supp.',
    note: "Non-maximum suppression walks along each pixel's gradient direction and keeps it only if it is the local peak: ridges thin to 1-pixel curves.",
  },
  {
    id: 4,
    label: '4 · Edges',
    sub: 'hysteresis',
    note: 'Two thresholds: strong edges (≥ high) are kept; weak ones (≥ low) survive only if connected to a strong edge — dim orange shows rejected weak pixels.',
  },
];

function buildStageImageData(
  st: CannyStage,
  input: Float32Array,
  blurred: Float32Array,
  mag: Float32Array,
  thin: Float32Array,
  cls: Uint8Array,
): Uint8ClampedArray {
  const px = new Uint8ClampedArray(CANNY_N * CANNY_N * 4);
  for (let i = 0; i < CANNY_N * CANNY_N; i++) {
    let r = 0;
    let g = 0;
    let b = 0;
    if (st === 0 || st === 1) {
      const v = Math.round((st === 0 ? input[i] : blurred[i]) * 255);
      r = g = b = v;
    } else if (st === 2 || st === 3) {
      const v = Math.round(Math.min(1, (st === 2 ? mag[i] : thin[i]) * 2.4) * 255);
      r = g = b = v;
    } else {
      if (cls[i] >= 2) {
        r = g = b = 255;
      } else if (cls[i] === 1) {
        r = 122;
        g = 58;
        b = 31;
      }
    }
    px[i * 4] = r;
    px[i * 4 + 1] = g;
    px[i * 4 + 2] = b;
    px[i * 4 + 3] = 255;
  }
  return px;
}

function PixelCanvas({
  pixels,
  size,
}: {
  pixels: Uint8ClampedArray;
  size: number | string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const img = ctx.createImageData(CANNY_N, CANNY_N);
    img.data.set(pixels);
    ctx.putImageData(img, 0, 0);
  }, [pixels]);

  return (
    <canvas
      ref={ref}
      width={CANNY_N}
      height={CANNY_N}
      style={{
        width: size,
        aspectRatio: '1 / 1',
        display: 'block',
        imageRendering: 'pixelated',
        background: '#000',
        borderRadius: 6,
      }}
    />
  );
}

export default function CannyFigure() {
  const { params, override, following, resume } = useSpreadStep<CannyParams>('canny', DEFAULTS);
  const tokens = readTokens();

  const input = useMemo(() => makeCannyScene(CANNY_N), []);
  const blurred = useMemo(() => gaussianSmooth5(input, CANNY_N), [input]);
  const grad = useMemo(() => sobelGradients(blurred, CANNY_N), [blurred]);
  const thin = useMemo(() => nonMaxSuppression(grad.mag, grad.dir, CANNY_N), [grad]);
  const cls = useMemo(
    () => hysteresisLink(thin, Math.min(params.tLow, params.tHigh), params.tHigh, CANNY_N),
    [thin, params.tLow, params.tHigh],
  );
  const counts = useMemo(() => countHysteresis(cls), [cls]);

  const stageBuffers = useMemo(
    () =>
      STAGES.map((s) => buildStageImageData(s.id, input, blurred, grad.mag, thin, cls)),
    [input, blurred, grad.mag, thin, cls],
  );

  const activeStage = STAGES[params.stage] ?? STAGES[4];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          gap: 6,
        }}
      >
        {STAGES.map((st) => {
          const active = params.stage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => override({ stage: st.id })}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                padding: 5,
                borderRadius: 'var(--rad)',
                border: active ? '1.5px solid var(--accent)' : '1px solid var(--line)',
                background: active ? 'var(--accent-wash)' : 'var(--paper)',
                cursor: 'pointer',
                transition: 'border-color var(--dur-fast) var(--ease-out), background var(--dur-fast) var(--ease-out)',
              }}
            >
              <PixelCanvas pixels={stageBuffers[st.id]} size="100%" />
              <span
                style={{
                  fontFamily: 'var(--sans)',
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: active ? 'var(--accent-ink)' : 'var(--ink)',
                  whiteSpace: 'nowrap',
                }}
              >
                {st.label}
              </span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)',
          gap: 14,
          alignItems: 'start',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            padding: 10,
            background: 'var(--paper)',
            border: '1px solid var(--line-soft)',
            borderRadius: 'var(--rad)',
          }}
        >
          <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
            <span className="eyebrow" style={{ fontSize: 10.5, color: tokens.inkSoft }}>
              {activeStage.label.replace(/^\d · /, '')}
            </span>
            <span className="mono" style={{ fontSize: 10.5, color: tokens.inkFaint }}>
              {activeStage.sub}
            </span>
          </div>
          <PixelCanvas pixels={stageBuffers[params.stage]} size="100%" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              fontFamily: 'var(--serif)',
              fontSize: 13.5,
              lineHeight: 1.5,
              color: 'var(--ink)',
              background: 'var(--accent-wash)',
              borderRadius: 'var(--rad)',
              padding: '10px 12px',
            }}
          >
            {activeStage.note}
          </div>

          <ControlsRow>
            <Slider
              label="High threshold"
              value={params.tHigh}
              min={0.05}
              max={0.6}
              step={0.01}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => override({ tHigh: v })}
            />
            <Slider
              label="Low threshold"
              value={Math.min(params.tLow, params.tHigh)}
              min={0.01}
              max={0.4}
              step={0.01}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => override({ tLow: v })}
            />
          </ControlsRow>

          <div
            style={{
              background: 'var(--paper)',
              border: '1px solid var(--line-soft)',
              borderRadius: 'var(--rad)',
              padding: '9px 11px',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <Readout label="Strong (≥ high)" value={`${counts.strong} px`} />
            <Readout label="Weak, rescued by linking" value={`${counts.linked} px`} tone="live" />
            <Readout label="Weak, rejected" value={`${counts.rejected} px`} tone="warn" />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <FollowPill following={following} onResume={resume} />
      </div>
    </div>
  );
}
