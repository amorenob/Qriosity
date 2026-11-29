import { useMemo, useRef, useEffect } from 'react';
import {
  useSpreadStep,
  Segmented,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import {
  FOURIER_N,
  makeFourierImage,
  fft2,
  spectrumMagnitude,
  reconstructTopK,
  filterRadial,
  type FourierImageKind,
  type SpectralFilterKind,
} from '../../lib/image/fourier';

type Mode = 'reconstruct' | 'filter';

interface FourierParams {
  mode: Mode;
  imgKey: FourierImageKind;
  keepPct: number;
  filter: SpectralFilterKind;
  radius: number;
}

const DEFAULTS: FourierParams = {
  mode: 'reconstruct',
  imgKey: 'shapes',
  keepPct: 8,
  filter: 'low',
  radius: 10,
};

function ImageCanvas({
  data,
  kind,
  keep,
}: {
  data: Float64Array;
  kind: 'image' | 'spectrum';
  keep?: Uint8Array;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvasRef.current;
    if (!node) return;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    const n = FOURIER_N;
    const img = ctx.createImageData(n, n);
    if (kind === 'image') {
      for (let i = 0; i < n * n; i++) {
        const v = Math.max(0, Math.min(255, Math.round(data[i] * 255)));
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v;
        img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
      }
    } else {
      let maxLog = 0;
      const logm = new Float64Array(n * n);
      for (let i = 0; i < n * n; i++) {
        logm[i] = Math.log(1 + data[i]);
        if (logm[i] > maxLog) maxLog = logm[i];
      }
      for (let v = 0; v < n; v++) {
        for (let u = 0; u < n; u++) {
          const src = v * n + u;
          const px = (u + n / 2) % n;
          const py = (v + n / 2) % n;
          const d = (py * n + px) * 4;
          const g = Math.round((logm[src] / (maxLog || 1)) * 255);
          if (keep && keep[src]) {
            img.data[d] = Math.min(255, 79 + g);
            img.data[d + 1] = Math.min(255, 70 + Math.round(g * 0.5));
            img.data[d + 2] = 229;
          } else {
            img.data[d] = g;
            img.data[d + 1] = g;
            img.data[d + 2] = g;
          }
          img.data[d + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [data, kind, keep]);

  return (
    <canvas
      ref={canvasRef}
      width={FOURIER_N}
      height={FOURIER_N}
      style={{
        width: '100%',
        maxWidth: 168,
        aspectRatio: '1 / 1',
        imageRendering: 'pixelated',
        borderRadius: 6,
        border: '1px solid var(--line)',
        background: 'var(--paper-2)',
        display: 'block',
      }}
    />
  );
}

export default function FourierFigure({ spreadId = 'fourier' }: { spreadId?: string }) {
  const { state: params, setState: override, following, refollow } = useSpreadStep<FourierParams>(spreadId, DEFAULTS);
  const tokens = readTokens();

  const img = useMemo(() => makeFourierImage(params.imgKey, FOURIER_N), [params.imgKey]);

  const { F, mag, totalEnergy } = useMemo(() => {
    const grid = fft2(img, new Float64Array(FOURIER_N * FOURIER_N), FOURIER_N);
    const { mag: m, totalEnergy: te } = spectrumMagnitude(grid);
    return { F: grid, mag: m, totalEnergy: te };
  }, [img]);

  const result = useMemo(() => {
    if (params.mode === 'reconstruct') {
      return reconstructTopK(F, mag, totalEnergy, params.keepPct);
    }
    return filterRadial(F, mag, totalEnergy, params.filter, params.radius);
  }, [params.mode, params.keepPct, params.filter, params.radius, F, mag, totalEnergy]);

  const pctEnergy = result.totalEnergy ? (result.energyKept / result.totalEnergy) * 100 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Segmented
          label="Mode"
          value={params.mode}
          onChange={(v) => override({ mode: v })}
          options={[
            { value: 'reconstruct', label: 'Reconstruct' },
            { value: 'filter', label: 'Filter' },
          ]}
        />
        <Segmented
          label="Image"
          value={params.imgKey}
          onChange={(v) => override({ imgKey: v })}
          options={[
            { value: 'shapes', label: 'Shapes' },
            { value: 'stripes', label: 'Stripes' },
            { value: 'circle', label: 'Disk' },
          ]}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr) auto minmax(0,1fr)',
          alignItems: 'center',
          gap: 8,
          padding: '12px 10px',
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>Original</span>
          <ImageCanvas data={img} kind="image" />
        </div>
        <span style={{ color: tokens.inkFaint, fontSize: 15, marginTop: 18 }}>→</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>Spectrum (log)</span>
          <ImageCanvas data={mag} kind="spectrum" keep={result.keep} />
        </div>
        <span style={{ color: tokens.inkFaint, fontSize: 15, marginTop: 18 }}>→</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>
            {params.mode === 'reconstruct' ? 'Reconstruction' : 'Filtered'}
          </span>
          <ImageCanvas data={result.recon} kind="image" />
        </div>
      </div>

      <ControlsRow>
        {params.mode === 'reconstruct' ? (
          <Slider
            label="Coefficients kept"
            value={params.keepPct}
            min={0.2}
            max={60}
            step={0.2}
            unit="%"
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => override({ keepPct: v })}
          />
        ) : (
          <>
            <Segmented
              label="Filter"
              value={params.filter}
              onChange={(v) => override({ filter: v })}
              options={[
                { value: 'low', label: 'Low-pass' },
                { value: 'high', label: 'High-pass' },
                { value: 'band', label: 'Band-pass' },
              ]}
            />
            <Slider
              label="Cutoff radius"
              value={params.radius}
              min={2}
              max={FOURIER_N / 2}
              step={1}
              onChange={(v) => override({ radius: v })}
            />
          </>
        )}
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Kept', `${result.keptCount.toLocaleString()} / ${(FOURIER_N * FOURIER_N).toLocaleString()}`],
            ['Energy', `${pctEnergy.toFixed(1)}%`],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>

      <p style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
        {params.mode === 'reconstruct' ? (
          <>
            Keeping the <strong>{params.keepPct.toFixed(1)}%</strong> largest coefficients preserves{' '}
            <strong>{pctEnergy.toFixed(1)}%</strong> of the image energy. Highlighted cells cluster near the center (low frequencies).
          </>
        ) : (
          <>
            The <strong>{params.filter}-pass</strong> mask keeps {result.keptCount.toLocaleString()} coefficients ({pctEnergy.toFixed(1)}% energy).
            Deleting high frequencies blurs; keeping only highs leaves the outlines.
          </>
        )}
      </p>
    </div>
  );
}
