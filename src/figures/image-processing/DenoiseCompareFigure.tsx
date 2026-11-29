import { useEffect, useMemo, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  Slider,
  useSpreadStep,
} from '@kit';
import {
  bilateralFilter7,
  corruptImage,
  createEdgeTestCard,
  DENOISE_N,
  gaussianBlur5,
  medianFilter3,
  rmse255,
  type DenoiseNoiseKind,
} from '@lib/image/morphology';

export interface DenoiseState {
  noiseKind: DenoiseNoiseKind;
  amount: number;
  sigmaR: number;
  [key: string]: unknown;
}

const INITIAL: DenoiseState = {
  noiseKind: 'gaussian',
  amount: 0.12,
  sigmaR: 0.15,
};

function drawFloat(cv: HTMLCanvasElement | null, px: Float32Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const img = ctx.createImageData(DENOISE_N, DENOISE_N);
  for (let i = 0; i < px.length; i++) {
    const v = Math.round(Math.min(1, Math.max(0, px[i])) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = DENOISE_N;
  off.height = DENOISE_N;
  off.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, 0, 0, DENOISE_N, DENOISE_N, 0, 0, cv.width, cv.height);
}

export default function DenoiseCompareFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<DenoiseState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<DenoiseState>(spread, { ...INITIAL, ...initial });

  const noisyRef = useRef<HTMLCanvasElement | null>(null);
  const gaussRef = useRef<HTMLCanvasElement | null>(null);
  const medRef = useRef<HTMLCanvasElement | null>(null);
  const bilatRef = useRef<HTMLCanvasElement | null>(null);

  const clean = useMemo(() => createEdgeTestCard(), []);
  const noisy = useMemo(() => corruptImage(clean, state.noiseKind, state.amount, 99), [clean, state.noiseKind, state.amount]);
  const gauss = useMemo(() => gaussianBlur5(noisy), [noisy]);
  const median = useMemo(() => medianFilter3(noisy), [noisy]);
  const bilat = useMemo(() => bilateralFilter7(noisy, state.sigmaR), [noisy, state.sigmaR]);

  const errs = useMemo(
    () => ({
      noisy: rmse255(clean, noisy),
      gauss: rmse255(clean, gauss),
      median: rmse255(clean, median),
      bilat: rmse255(clean, bilat),
    }),
    [clean, noisy, gauss, median, bilat],
  );

  useEffect(() => drawFloat(noisyRef.current, noisy), [noisy]);
  useEffect(() => drawFloat(gaussRef.current, gauss), [gauss]);
  useEffect(() => drawFloat(medRef.current, median), [median]);
  useEffect(() => drawFloat(bilatRef.current, bilat), [bilat]);

  const bestErr = Math.min(errs.gauss, errs.median, errs.bilat);
  const winner = bestErr === errs.bilat ? 'bilateral' : bestErr === errs.median ? 'median' : 'gaussian';

  const panels = [
    { label: 'Noisy input', ref: noisyRef, err: errs.noisy, win: false },
    { label: 'Gaussian 5×5', ref: gaussRef, err: errs.gauss, win: errs.gauss === bestErr },
    { label: 'Median 3×3', ref: medRef, err: errs.median, win: errs.median === bestErr },
    { label: 'Bilateral 7×7', ref: bilatRef, err: errs.bilat, win: errs.bilat === bestErr },
  ];

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Denoising comparison on ${state.noiseKind} noise: best filter is ${winner} with RMSE ${bestErr.toFixed(1)}`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Gaussian vs Median vs Bilateral (RMSE / 255)
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Gauss', errs.gauss.toFixed(1)],
              ['Median', errs.median.toFixed(1)],
              ['Bilat', errs.bilat.toFixed(1)],
            ]}
            verdict={{ label: `best: ${winner}`, kind: 'good' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          {panels.map((p) => (
            <div key={p.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 10.5 }}>
                <span style={{ color: 'var(--ink-soft)' }}>{p.label}</span>
                <span style={{ color: p.win ? 'var(--sig-good)' : 'var(--ink-faint)', fontWeight: p.win ? 700 : 500 }}>
                  {p.err.toFixed(1)}
                </span>
              </div>
              <canvas
                ref={p.ref}
                width={192}
                height={192}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  borderRadius: 'var(--rad)',
                  border: `1.5px solid ${p.win ? 'var(--sig-good)' : 'var(--line)'}`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <ControlsRow>
        <Segmented<DenoiseNoiseKind>
          label="Noise"
          options={[
            { value: 'gaussian', label: 'Gaussian' },
            { value: 'saltpepper', label: 'Salt & pepper' },
          ]}
          value={state.noiseKind}
          onChange={(noiseKind) => setState({ noiseKind })}
        />
        <Slider
          label="Noise level"
          min={0.02}
          max={0.3}
          step={0.01}
          value={state.amount}
          formatValue={(v) => `${(v * 100).toFixed(0)}%`}
          onChange={(amount) => setState({ amount })}
        />
        <Slider
          label="Bilateral σ_r"
          min={0.05}
          max={0.4}
          step={0.01}
          value={state.sigmaR}
          onChange={(sigmaR) => setState({ sigmaR })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
