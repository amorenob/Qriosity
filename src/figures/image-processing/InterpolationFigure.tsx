import { useEffect, useMemo, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  useSpreadStep,
} from '@kit';
import {
  createIconSource,
  ICON_SRC,
  upscaleRgba,
  type InterpMethod,
} from '@lib/image/sampling';

export interface InterpolationState {
  view: 'side' | InterpMethod;
  [key: string]: unknown;
}

const INITIAL: InterpolationState = { view: 'side' };
const SCALE = 12;
const OUT = ICON_SRC * SCALE;

function paintRgba(cv: HTMLCanvasElement | null, rgba: Uint8ClampedArray, size: number) {
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const img = new ImageData(new Uint8ClampedArray(rgba), size, size);
  ctx.putImageData(img, 0, 0);
}

const METHODS: Array<{ key: InterpMethod; label: string; taps: string }> = [
  { key: 'nearest', label: 'Nearest', taps: '1×1 tap' },
  { key: 'bilinear', label: 'Bilinear', taps: '2×2 taps' },
  { key: 'bicubic', label: 'Bicubic', taps: '4×4 taps' },
];

export default function InterpolationFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<InterpolationState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<InterpolationState>(spread, { ...INITIAL, ...initial });
  const src = useMemo(() => createIconSource(), []);
  const upscaled = useMemo(
    () => ({
      nearest: upscaleRgba(src, ICON_SRC, SCALE, 'nearest'),
      bilinear: upscaleRgba(src, ICON_SRC, SCALE, 'bilinear'),
      bicubic: upscaleRgba(src, ICON_SRC, SCALE, 'bicubic'),
    }),
    [src],
  );

  const refs = {
    nearest: useRef<HTMLCanvasElement | null>(null),
    bilinear: useRef<HTMLCanvasElement | null>(null),
    bicubic: useRef<HTMLCanvasElement | null>(null),
  };

  useEffect(() => {
    for (const m of METHODS) {
      paintRgba(refs[m.key].current, upscaled[m.key], OUT);
    }
  }, [upscaled, state.view]);

  const shown = state.view === 'side' ? METHODS : METHODS.filter((m) => m.key === state.view);

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Interpolation comparison upscaling 12x12 icon 12x, viewing ${state.view}`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            12×12 icon upscaled ×{SCALE}
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Source', '12×12'],
              ['View', state.view],
            ]}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: state.view === 'side' ? 'repeat(3, minmax(0, 1fr))' : 'minmax(0, 240px)',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {shown.map((m) => (
            <div key={m.key} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>
                {m.label} ({m.taps})
              </span>
              <canvas
                ref={refs[m.key]}
                width={OUT}
                height={OUT}
                style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block' }}
              />
            </div>
          ))}
        </div>
      </div>

      <ControlsRow>
        <Segmented<'side' | InterpMethod>
          label="Compare"
          options={[
            { value: 'side', label: 'All 3' },
            { value: 'nearest', label: 'Nearest' },
            { value: 'bilinear', label: 'Bilinear' },
            { value: 'bicubic', label: 'Bicubic' },
          ]}
          value={state.view}
          onChange={(view) => setState({ view })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
