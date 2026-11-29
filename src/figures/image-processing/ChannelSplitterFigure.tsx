import { useEffect, useMemo, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  Toggle,
  useSpreadStep,
} from '@kit';
import { renderLandscapeScene, SCENE_H, SCENE_W, type RGB } from '@lib/image/pixels';

export interface ChannelSplitterState {
  r: boolean;
  g: boolean;
  b: boolean;
  mode: 'tint' | 'gray';
  [key: string]: unknown;
}

const INITIAL: ChannelSplitterState = {
  r: true,
  g: true,
  b: true,
  mode: 'tint',
};

const SCALE = 5;
const CW = SCENE_W * SCALE;
const CH = SCENE_H * SCALE;

function paint(cv: HTMLCanvasElement | null, fill: (p: number) => RGB) {
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(SCENE_W, SCENE_H);
  for (let p = 0; p < SCENE_W * SCENE_H; p++) {
    const [r, g, b] = fill(p);
    img.data[p * 4] = r;
    img.data[p * 4 + 1] = g;
    img.data[p * 4 + 2] = b;
    img.data[p * 4 + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = SCENE_W;
  off.height = SCENE_H;
  off.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CW, CH);
  ctx.drawImage(off, 0, 0, CW, CH);
}

const PLANES: Array<{ key: 'r' | 'g' | 'b'; idx: number; label: string; tint: RGB }> = [
  { key: 'r', idx: 0, label: 'Red', tint: [255, 0, 0] },
  { key: 'g', idx: 1, label: 'Green', tint: [0, 255, 0] },
  { key: 'b', idx: 2, label: 'Blue', tint: [0, 0, 255] },
];

export default function ChannelSplitterFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<ChannelSplitterState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<ChannelSplitterState>(spread, { ...INITIAL, ...initial });
  const buf = useMemo(() => renderLandscapeScene(), []);

  const mainRef = useRef<HTMLCanvasElement | null>(null);
  const rRef = useRef<HTMLCanvasElement | null>(null);
  const gRef = useRef<HTMLCanvasElement | null>(null);
  const bRef = useRef<HTMLCanvasElement | null>(null);
  const refs = { r: rRef, g: gRef, b: bRef };

  useEffect(() => {
    paint(mainRef.current, (p) => [
      state.r ? buf[p * 3] : 0,
      state.g ? buf[p * 3 + 1] : 0,
      state.b ? buf[p * 3 + 2] : 0,
    ]);
  }, [buf, state.r, state.g, state.b]);

  useEffect(() => {
    for (const pl of PLANES) {
      paint(refs[pl.key].current, (p) => {
        const v = buf[p * 3 + pl.idx];
        if (state.mode === 'gray') return [v, v, v];
        const f = v / 255;
        return [
          Math.round(pl.tint[0] * f),
          Math.round(pl.tint[1] * f),
          Math.round(pl.tint[2] * f),
        ];
      });
    }
  }, [buf, state.mode]);

  const activeLabel =
    (['r', 'g', 'b'] as const)
      .filter((k) => state[k])
      .map((k) => k.toUpperCase())
      .join('+') || 'none';

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`RGB channel splitter showing ${activeLabel} in ${state.mode} view`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Three channel planes → recombined RGB
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Active', activeLabel],
              ['Planes', state.mode],
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 0.72fr) minmax(0, 1.35fr)', gap: 14, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PLANES.map((pl) => (
              <button
                key={pl.key}
                type="button"
                onClick={() => setState({ [pl.key]: !state[pl.key] } as Partial<ChannelSplitterState>)}
                style={{
                  padding: 0,
                  border: `1.5px solid ${state[pl.key] ? 'var(--live)' : 'var(--line)'}`,
                  borderRadius: 'var(--rad)',
                  overflow: 'hidden',
                  background: 'var(--card)',
                  opacity: state[pl.key] ? 1 : 0.4,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <canvas
                  ref={refs[pl.key]}
                  width={CW}
                  height={CH}
                  style={{ width: '100%', height: 'auto', display: 'block', imageRendering: 'pixelated' }}
                />
                <span
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '3px 7px',
                    fontFamily: 'var(--mono)',
                    fontSize: 10.5,
                    color: 'var(--ink)',
                    background: 'var(--paper)',
                  }}
                >
                  <span>{pl.label}</span>
                  <span>{state[pl.key] ? 'on' : 'off'}</span>
                </span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <canvas
              ref={mainRef}
              width={CW}
              height={CH}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                borderRadius: 'var(--rad)',
                border: '1px solid var(--line)',
                background: '#000',
                imageRendering: 'pixelated',
              }}
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)', textAlign: 'center' }}>
              Recombined ({activeLabel})
            </span>
          </div>
        </div>
      </div>

      <ControlsRow>
        <Toggle label="Red" checked={state.r} onChange={(r) => setState({ r })} />
        <Toggle label="Green" checked={state.g} onChange={(g) => setState({ g })} />
        <Toggle label="Blue" checked={state.b} onChange={(b) => setState({ b })} />
        <Segmented<'tint' | 'gray'>
          options={[
            { value: 'tint', label: 'Tinted' },
            { value: 'gray', label: 'Gray' },
          ]}
          value={state.mode}
          onChange={(mode) => setState({ mode })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
