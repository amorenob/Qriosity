import { useMemo, useState } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  Slider,
  useSpreadStep,
} from '@kit';
import {
  convolve2d,
  KERNELS,
  makeSampleImages,
  receptiveFieldAt,
  type KernelId,
  type SampleImageId,
} from '@lib/image/convolution';

export interface ConvState {
  imgKey: SampleImageId;
  kerKey: KernelId;
  stride: number;
  pad: number;
  dil: number;
  focusR: number;
  focusC: number;
  [key: string]: unknown;
}

const INITIAL: ConvState = {
  imgKey: 'glyph',
  kerKey: 'sobel-x',
  stride: 1,
  pad: 1,
  dil: 1,
  focusR: 2,
  focusC: 6,
};

function lerpGray(v: number) {
  const lo = [27, 27, 34];
  const hi = [250, 249, 246];
  const c = [0, 1, 2].map((i) => Math.round(lo[i] + (hi[i] - lo[i]) * Math.min(1, Math.max(0, v))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function signedColor(v: number, max: number) {
  const t = Math.max(-1, Math.min(1, v / (max || 1)));
  if (t >= 0) {
    return `rgb(${Math.round(255 - t * 242)},${Math.round(255 - t * 111)},${Math.round(255 - t * 123)})`;
  }
  const a = -t;
  return `rgb(${Math.round(255 - a * 65)},${Math.round(255 - a * 123)},${Math.round(255 - a * 210)})`;
}

export default function ConvolutionFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<ConvState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<ConvState>(spread, { ...INITIAL, ...initial });
  const [hover, setHover] = useState<{ or: number; oc: number } | null>(null);

  const images = useMemo(() => makeSampleImages(), []);
  const img = images[state.imgKey].data;
  const ker = KERNELS[state.kerKey];

  const { out, omax, oabs, outN } = useMemo(
    () => convolve2d(img, ker.m, state.stride, state.pad, state.dil),
    [img, ker, state.stride, state.pad, state.dil],
  );

  const activeCell = {
    or: Math.min(outN - 1, Math.max(0, hover ? hover.or : state.focusR)),
    oc: Math.min(outN - 1, Math.max(0, hover ? hover.oc : state.focusC)),
  };

  const rf = useMemo(
    () => receptiveFieldAt(img, ker.m, activeCell.or, activeCell.oc, state.stride, state.pad, state.dil),
    [img, ker, activeCell.or, activeCell.oc, state.stride, state.pad, state.dil],
  );

  const inRf = (r: number, c: number) =>
    rf.cells.some((cell) => cell.inside && cell.ir === r && cell.ic === c);
  const fmt = (w: number) => (Number.isInteger(w) ? String(w) : w.toFixed(2).replace('0.', '.'));

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`2D convolution of 9x9 ${images[state.imgKey].label} with 3x3 ${ker.label}, stride ${state.stride}, padding ${state.pad}, dilation ${state.dil}, output ${outN}x${outN}`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Hover feature map to highlight receptive field
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Out', `${outN}×${outN}`],
              ['Cell', `[${activeCell.or},${activeCell.oc}]`],
              ['Sum', rf.sum.toFixed(2)],
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) auto minmax(0, 1.1fr)', gap: 12, alignItems: 'center' }}>
          {/* Input 9x9 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-soft)' }}>Input 9×9</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 2, width: '100%', maxWidth: 200 }}>
              {img.map((row, r) =>
                row.map((v, c) => {
                  const hit = inRf(r, c);
                  return (
                    <div
                      key={`${r}-${c}`}
                      style={{
                        aspectRatio: '1 / 1',
                        background: lerpGray(v),
                        borderRadius: 2,
                        outline: hit ? '2px solid var(--accent)' : '1px solid rgba(0,0,0,.06)',
                        outlineOffset: -1,
                        position: 'relative',
                        zIndex: hit ? 2 : 1,
                      }}
                    />
                  );
                }),
              )}
            </div>
          </div>

          {/* 3x3 Kernel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-soft)' }}>{ker.label}</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 28px)', gap: 3 }}>
              {ker.m.map((row, i) =>
                row.map((w, j) => (
                  <div
                    key={`${i}-${j}`}
                    style={{
                      width: 28,
                      height: 28,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 4,
                      fontFamily: 'var(--mono)',
                      fontSize: 10.5,
                      fontWeight: 600,
                      border: '1px solid rgba(0,0,0,.08)',
                      background: ker.signed ? signedColor(w, 5) : lerpGray(1 - w * 2),
                      color: Math.abs(w) > 2.5 && ker.signed ? '#fff' : 'var(--ink)',
                    }}
                  >
                    {fmt(w)}
                  </div>
                )),
              )}
            </div>
          </div>

          {/* Output Feature Map */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-soft)' }}>Feature map {outN}×{outN}</span>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${outN}, 1fr)`, gap: 2, width: '100%', maxWidth: 200 }}>
              {out.map((row, or) =>
                row.map((v, oc) => {
                  const active = activeCell.or === or && activeCell.oc === oc;
                  const disp = ker.signed ? signedColor(v, oabs) : lerpGray(omax ? v / omax : 0);
                  return (
                    <button
                      key={`${or}-${oc}`}
                      type="button"
                      aria-label={`Output cell ${or}, ${oc}: ${v.toFixed(2)}`}
                      onMouseEnter={() => setHover({ or, oc })}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover({ or, oc })}
                      onClick={() => setState({ focusR: or, focusC: oc })}
                      style={{
                        aspectRatio: '1 / 1',
                        padding: 0,
                        border: 'none',
                        background: disp,
                        borderRadius: 2,
                        cursor: 'pointer',
                        outline: active ? '2px solid var(--live)' : '1px solid rgba(0,0,0,.06)',
                        outlineOffset: -1,
                        position: 'relative',
                        zIndex: active ? 2 : 1,
                      }}
                    />
                  );
                }),
              )}
            </div>
          </div>
        </div>

        {/* Multiply-accumulate breakdown */}
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--rad)',
            padding: '8px 10px',
            fontFamily: 'var(--mono)',
            fontSize: 11,
            color: 'var(--ink-soft)',
            lineHeight: 1.55,
          }}
        >
          <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
            out[{activeCell.or},{activeCell.oc}] ={' '}
          </span>
          {rf.cells.map((c, idx) => (
            <span key={idx} style={{ opacity: c.w === 0 ? 0.35 : 1 }}>
              {fmt(c.w)}×{c.px.toFixed(1)}
              {idx < 8 ? ' + ' : ''}
            </span>
          ))}
          {' = '}
          <strong style={{ color: 'var(--accent-ink)' }}>{rf.sum.toFixed(2)}</strong>
        </div>
      </div>

      <ControlsRow>
        <Segmented<KernelId>
          label="Kernel"
          options={[
            { value: 'sobel-x', label: 'Sobel X' },
            { value: 'laplace', label: 'Laplace' },
            { value: 'sharpen', label: 'Sharpen' },
            { value: 'gauss', label: 'Gauss' },
          ]}
          value={state.kerKey}
          onChange={(kerKey) => setState({ kerKey })}
        />
        <Slider label="Stride" min={1} max={3} step={1} value={state.stride} onChange={(stride) => setState({ stride })} />
        <Slider label="Padding" min={0} max={2} step={1} value={state.pad} onChange={(pad) => setState({ pad })} />
        <Slider label="Dilation" min={1} max={2} step={1} value={state.dil} onChange={(dil) => setState({ dil })} />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
