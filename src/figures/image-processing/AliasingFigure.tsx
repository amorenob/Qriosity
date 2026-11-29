import { useEffect, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Slider,
  Toggle,
  useSpreadStep,
} from '@kit';
import {
  CHIRP_MAX_FREQ,
  chirpSignal,
  nyquistLimit,
  sampleChirpGrid,
} from '@lib/image/sampling';

export interface AliasingState {
  rate: number;
  prefilter: boolean;
  [key: string]: unknown;
}

const INITIAL: AliasingState = {
  rate: 36,
  prefilter: false,
};

const SIZE = 240;

export default function AliasingFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<AliasingState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<AliasingState>(spread, { ...INITIAL, ...initial });
  const truthRef = useRef<HTMLCanvasElement | null>(null);
  const sampRef = useRef<HTMLCanvasElement | null>(null);

  const nyquist = nyquistLimit(state.rate);
  const aliased = nyquist < CHIRP_MAX_FREQ;

  useEffect(() => {
    const cv = truthRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let py = 0; py < SIZE; py++) {
      for (let px = 0; px < SIZE; px++) {
        const x = (px / (SIZE - 1)) * 2 - 1;
        const y = (py / (SIZE - 1)) * 2 - 1;
        const v = Math.round(chirpSignal(x, y) * 255);
        const i = (py * SIZE + px) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  useEffect(() => {
    const cv = sampRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const N = state.rate;
    const grid = sampleChirpGrid(N, state.prefilter);
    const small = ctx.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      small.data[i * 4] = small.data[i * 4 + 1] = small.data[i * 4 + 2] = grid[i];
      small.data[i * 4 + 3] = 255;
    }
    const off = document.createElement('canvas');
    off.width = N;
    off.height = N;
    off.getContext('2d')?.putImageData(small, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(off, 0, 0, N, N, 0, 0, SIZE, SIZE);
  }, [state.rate, state.prefilter]);

  const verdict = !aliased
    ? { label: 'above Nyquist', kind: 'good' as const }
    : state.prefilter
      ? { label: 'pre-filtered', kind: 'good' as const }
      : { label: 'aliasing', kind: 'bad' as const };

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Radial chirp sampled at ${state.rate} by ${state.rate}, Nyquist ${nyquist.toFixed(0)} cycles, pre-filter ${state.prefilter ? 'on' : 'off'}`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Continuous chirp → {state.rate}×{state.rate} grid
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['f_max', CHIRP_MAX_FREQ, 'cyc'],
              ['f_s/2', nyquist.toFixed(0), 'cyc'],
            ]}
            verdict={verdict}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>
              1. Continuous reference
            </span>
            <canvas
              ref={truthRef}
              width={SIZE}
              height={SIZE}
              style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>
              2. Sampled ({state.rate}×{state.rate}{state.prefilter ? ', pre-filtered' : ''})
            </span>
            <canvas
              ref={sampRef}
              width={SIZE}
              height={SIZE}
              style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      </div>

      <ControlsRow>
        <Slider
          label="Sampling rate f_s"
          unit="px"
          min={12}
          max={120}
          step={1}
          value={state.rate}
          onChange={(rate) => setState({ rate })}
        />
        <Toggle
          label="Anti-alias pre-filter"
          checked={state.prefilter}
          onChange={(prefilter) => setState({ prefilter })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
