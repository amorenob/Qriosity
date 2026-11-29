import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  Slider,
  useDepth,
  useSpreadStep,
} from '@kit';
import {
  renderLandscapeScene,
  rgbToLuma,
  samplePixel,
  SCENE_H,
  SCENE_W,
  type RGB,
} from '@lib/image/pixels';

export interface PixelInspectorState {
  gray: boolean;
  bits: number;
  gx: number;
  gy: number;
  zoom: number;
  [key: string]: unknown;
}

const INITIAL: PixelInspectorState = {
  gray: false,
  bits: 8,
  gx: 46,
  gy: 14,
  zoom: 3,
};

const SCALE = 8;
const CW = SCENE_W * SCALE;
const CH = SCENE_H * SCALE;

export default function PixelInspectorFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<PixelInspectorState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<PixelInspectorState>(spread, { ...INITIAL, ...initial });
  const [hoverPos, setHoverPos] = useState<{ gx: number; gy: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const depth = useDepth();

  const buf = useMemo(() => renderLandscapeScene(), []);
  const gx = hoverPos ? hoverPos.gx : state.gx;
  const gy = hoverPos ? hoverPos.gy : state.gy;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(SCENE_W, SCENE_H);
    for (let p = 0; p < SCENE_W * SCENE_H; p++) {
      const rgb = samplePixel(buf, p % SCENE_W, Math.floor(p / SCENE_W), {
        gray: state.gray,
        bits: state.bits,
      });
      img.data[p * 4] = rgb[0];
      img.data[p * 4 + 1] = rgb[1];
      img.data[p * 4 + 2] = rgb[2];
      img.data[p * 4 + 3] = 255;
    }
    const off = document.createElement('canvas');
    off.width = SCENE_W;
    off.height = SCENE_H;
    off.getContext('2d')?.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CW, CH);
    ctx.drawImage(off, 0, 0, CW, CH);
  }, [buf, state.gray, state.bits]);

  const onMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * CW;
    const py = ((e.clientY - rect.top) / rect.height) * CH;
    setHoverPos({
      gx: Math.max(0, Math.min(SCENE_W - 1, Math.floor(px / SCALE))),
      gy: Math.max(0, Math.min(SCENE_H - 1, Math.floor(py / SCALE))),
    });
  };

  const view = useMemo(() => {
    const half = state.zoom;
    const n = 2 * half + 1;
    const x0 = Math.max(0, Math.min(SCENE_W - n, gx - half));
    const y0 = Math.max(0, Math.min(SCENE_H - n, gy - half));
    const cells: { x: number; y: number; rgb: RGB }[] = [];
    for (let dy = 0; dy < n; dy++) {
      for (let dx = 0; dx < n; dx++) {
        const x = x0 + dx;
        const y = y0 + dy;
        cells.push({
          x,
          y,
          rgb: samplePixel(buf, x, y, { gray: state.gray, bits: state.bits }),
        });
      }
    }
    return { n, cells };
  }, [buf, gx, gy, state.zoom, state.gray, state.bits]);

  const current = samplePixel(buf, gx, gy, { gray: state.gray, bits: state.bits });
  const luma = rgbToLuma(samplePixel(buf, gx, gy, { gray: false, bits: state.bits }));
  const levels = 1 << state.bits;

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Pixel inspector at (${gx}, ${gy}), ${state.gray ? `grayscale ${current[0]}` : `RGB ${current.join(', ')}`}, ${state.bits}-bit`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Hover scene to inspect raw pixel grid
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['xy', `[${gx},${gy}]`],
              state.gray
                ? ['Y', current[0]]
                : ['RGB', `${current[0]},${current[1]},${current[2]}`],
              depth !== 'intuition' && ['Y', luma],
              ['Levels', levels],
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(170px, 1fr)', gap: 14, alignItems: 'center' }}>
          <div style={{ position: 'relative', lineHeight: 0 }}>
            <canvas
              ref={canvasRef}
              width={CW}
              height={CH}
              onMouseMove={onMove}
              onMouseLeave={() => setHoverPos(null)}
              onClick={() => hoverPos && setState({ gx: hoverPos.gx, gy: hoverPos.gy })}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                borderRadius: 'var(--rad)',
                border: '1px solid var(--line)',
                cursor: 'crosshair',
                imageRendering: 'pixelated',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${(gx / SCENE_W) * 100}%`,
                top: `${(gy / SCENE_H) * 100}%`,
                width: `${(1 / SCENE_W) * 100}%`,
                height: `${(1 / SCENE_H) * 100}%`,
                border: '2px solid var(--live)',
                boxShadow: '0 0 0 1px #fff',
                pointerEvents: 'none',
              }}
            />
          </div>

          <div
            style={{
              aspectRatio: '1 / 1',
              display: 'grid',
              gridTemplateColumns: `repeat(${view.n}, 1fr)`,
              background: 'var(--card)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--rad)',
              overflow: 'hidden',
            }}
          >
            {view.cells.map(({ x, y, rgb }) => {
              const isCenter = x === gx && y === gy;
              const lum = rgbToLuma(rgb);
              return (
                <div
                  key={`${x}-${y}`}
                  style={{
                    background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`,
                    outline: isCenter ? '2px solid var(--live)' : '0.5px solid rgba(0,0,0,.1)',
                    outlineOffset: -1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--mono)',
                    fontSize: view.n <= 7 ? 8.5 : 7,
                    lineHeight: 1.05,
                    textAlign: 'center',
                    color: lum > 140 ? 'rgba(0,0,0,.7)' : 'rgba(255,255,255,.88)',
                    position: 'relative',
                    zIndex: isCenter ? 2 : 1,
                  }}
                >
                  {view.n <= 7 &&
                    (state.gray ? (
                      rgb[0]
                    ) : (
                      <span>
                        {rgb[0]}
                        <br />
                        {rgb[1]}
                        <br />
                        {rgb[2]}
                      </span>
                    ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ControlsRow>
        <Segmented<'rgb' | 'gray'>
          label="Color"
          options={[
            { value: 'rgb', label: 'RGB' },
            { value: 'gray', label: 'Grayscale' },
          ]}
          value={state.gray ? 'gray' : 'rgb'}
          onChange={(v) => setState({ gray: v === 'gray' })}
        />
        <Slider
          label="Bit depth"
          unit="bits"
          min={2}
          max={8}
          step={1}
          value={state.bits}
          onChange={(bits) => setState({ bits })}
        />
        <Slider
          label="Loupe window"
          min={2}
          max={5}
          step={1}
          value={state.zoom}
          formatValue={(z) => `${2 * z + 1}×${2 * z + 1}`}
          onChange={(zoom) => setState({ zoom })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
