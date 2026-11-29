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
  SVD_N,
  makeSvdBaseImage,
  computeSvd,
  energyCaptured,
} from '../../lib/math/svd';

interface SvdParams {
  k: number;
}

const DEFAULTS: SvdParams = { k: 6 };
const SHOW_BARS = 40;

function GrayCanvas({ data }: { data: Float64Array }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const img = ctx.createImageData(SVD_N, SVD_N);
    for (let i = 0; i < data.length; i++) {
      const v = Math.round(Math.min(1, Math.max(0, data[i])) * 255);
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [data]);

  return (
    <canvas
      ref={ref}
      width={SVD_N}
      height={SVD_N}
      style={{
        width: '100%',
        maxWidth: 210,
        aspectRatio: '1 / 1',
        display: 'block',
        imageRendering: 'pixelated',
        background: '#000',
        borderRadius: 'var(--rad)',
        border: '1px solid var(--line)',
      }}
    />
  );
}

export default function SvdFigure({ spreadId = 'svd' }: { spreadId?: string }) {
  const { state: params, setState: override, following, refollow } = useSpreadStep<SvdParams>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const A = useMemo(() => makeSvdBaseImage(SVD_N), []);
  const svd = useMemo(() => computeSvd(A, SVD_N), [A]);

  const k = Math.max(1, Math.min(SVD_N, Math.round(params.k)));
  const energyPct = energyCaptured(svd.sigma, k) * 100;
  const storageFull = SVD_N * SVD_N;
  const storageK = k * (2 * SVD_N + 1);

  const SW = 560;
  const SH = 86;
  const sMax = svd.sigma[0] || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)',
          gap: 10,
          alignItems: 'center',
          padding: 12,
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
            <span className="eyebrow" style={{ fontSize: 10.5, color: tokens.inkSoft }}>Original</span>
            <span className="mono" style={{ fontSize: 10.5, color: tokens.inkFaint }}>
              {SVD_N}×{SVD_N}
            </span>
          </div>
          <GrayCanvas data={A} />
        </div>

        <div className="mono" style={{ fontSize: 12, color: tokens.inkFaint, textAlign: 'center' }}>
          ≈ Σ σ·u·vᵀ →
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
            <span className="eyebrow" style={{ fontSize: 10.5, color: tokens.inkSoft }}>Rank {k}</span>
            <span className="mono" style={{ fontSize: 10.5, color: tokens.inkFaint }}>
              {storageK} nums
            </span>
          </div>
          <GrayCanvas data={svd.cum[k - 1]} />
        </div>
      </div>

      <ControlsRow>
        <Slider
          label="Singular values kept (k)"
          value={k}
          min={1}
          max={SVD_N}
          step={1}
          formatValue={(v) => `${v} / ${SVD_N}`}
          onChange={(v) => override({ k: v })}
        />
      </ControlsRow>

      <div
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkFaint }}>
            Singular value spectrum (first {SHOW_BARS})
          </span>
          <span className="mono" style={{ fontSize: 11, color: tokens.inkSoft }}>
            <span style={{ color: tokens.accent }}>■ kept</span> · <span style={{ color: '#a8a394' }}>■ discarded</span>
          </span>
        </div>
        <svg width="100%" viewBox={`0 0 ${SW} ${SH + 4}`} preserveAspectRatio="none" style={{ display: 'block', height: 76 }}>
          {svd.sigma.slice(0, SHOW_BARS).map((sv, i) => {
            const h = (sv / sMax) * (SH - 4);
            return (
              <rect
                key={i}
                x={(i / SHOW_BARS) * SW + 1}
                y={SH - h}
                width={SW / SHOW_BARS - 2}
                height={h}
                fill={i < k ? tokens.accent : '#d8d3c4'}
              />
            );
          })}
        </svg>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Energy', `${energyPct.toFixed(1)}%`],
            ['Storage', `${storageK} vs ${storageFull} (${(storageFull / storageK).toFixed(1)}×)`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
