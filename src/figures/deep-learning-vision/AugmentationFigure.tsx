import { useEffect, useRef, useState } from 'react';
import {
  useSpreadStep,
  Toggle,
  Readout,
  FollowPill,
  readTokens,
} from '@kit';
import {
  sampleAugParams,
  boxBlurRgba,
  type AugFlags,
  type AugKind,
} from '../../lib/dl/augmentation';

const SZ = 168;

function drawScene(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, SZ);
  sky.addColorStop(0, '#bcd6ee');
  sky.addColorStop(1, '#e7eef3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SZ, SZ);
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath();
  ctx.arc(SZ * 0.78, SZ * 0.24, SZ * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fbf8a';
  ctx.beginPath();
  ctx.moveTo(0, SZ * 0.7);
  ctx.quadraticCurveTo(SZ * 0.35, SZ * 0.52, SZ * 0.7, SZ * 0.68);
  ctx.quadraticCurveTo(SZ * 0.88, SZ * 0.76, SZ, SZ * 0.66);
  ctx.lineTo(SZ, SZ);
  ctx.lineTo(0, SZ);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6ba368';
  ctx.fillRect(0, SZ * 0.74, SZ, SZ * 0.26);
  ctx.fillStyle = '#d98b6f';
  ctx.fillRect(SZ * 0.16, SZ * 0.56, SZ * 0.26, SZ * 0.2);
  ctx.fillStyle = '#8a4b3a';
  ctx.beginPath();
  ctx.moveTo(SZ * 0.13, SZ * 0.56);
  ctx.lineTo(SZ * 0.29, SZ * 0.43);
  ctx.lineTo(SZ * 0.45, SZ * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3326';
  ctx.fillRect(SZ * 0.26, SZ * 0.66, SZ * 0.06, SZ * 0.1);
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(SZ * 0.62, SZ * 0.58, SZ * 0.03, SZ * 0.16);
  ctx.fillStyle = '#4f8f4a';
  ctx.beginPath();
  ctx.arc(SZ * 0.635, SZ * 0.55, SZ * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

const AUG_ITEMS: [AugKind, string][] = [
  ['flip', 'H-flip'],
  ['crop', 'Crop + resize'],
  ['rotate', 'Rotate'],
  ['color', 'Color jitter'],
  ['blur', 'Blur'],
  ['noise', 'Noise'],
];

interface AugState extends Record<string, unknown>, AugFlags {}

const DEFAULTS: AugState = {
  flip: true,
  crop: true,
  rotate: true,
  color: true,
  blur: false,
  noise: true,
};

export default function AugmentationFigure({ spreadId = 'aug-demo' }: { spreadId?: string }) {
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const outRef = useRef<HTMLCanvasElement | null>(null);
  const { state, setState, following, refollow } = useSpreadStep<AugState>(spreadId, DEFAULTS);
  const [seed, setSeed] = useState(3);
  const [draws, setDraws] = useState(1);
  const tokens = readTokens();

  useEffect(() => {
    const c = baseRef.current;
    const ctx = c?.getContext('2d');
    if (ctx) drawScene(ctx);
  }, []);

  useEffect(() => {
    const base = baseRef.current;
    const out = outRef.current;
    const ctx = out?.getContext('2d');
    if (!base || !out || !ctx) return;

    const p = sampleAugParams(state, seed);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SZ, SZ);
    ctx.translate(SZ / 2, SZ / 2);
    ctx.rotate(p.angle);
    ctx.scale(p.flip ? -p.zoom : p.zoom, p.zoom);
    ctx.translate(-SZ / 2 + p.dxFrac * SZ, -SZ / 2 + p.dyFrac * SZ);
    ctx.drawImage(base, 0, 0);
    ctx.restore();

    const img = ctx.getImageData(0, 0, SZ, SZ);
    const d = img.data;
    if (state.color) {
      for (let i = 0; i < d.length; i += 4) {
        d[i] = ((d[i] - 128) * p.contrast + 128 + p.bright) * p.cr;
        d[i + 1] = ((d[i + 1] - 128) * p.contrast + 128 + p.bright) * p.cg;
        d[i + 2] = ((d[i + 2] - 128) * p.contrast + 128 + p.bright) * p.cb;
      }
    }
    if (state.noise) {
      let s = (seed * 9973) >>> 0 || 1;
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let i = 0; i < d.length; i += 4) {
        const n = (rnd() + rnd() + rnd() - 1.5) * 26;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
    }
    if (state.blur) boxBlurRgba(d, SZ, SZ, 2);
    ctx.putImageData(img, 0, 0);
  }, [state, seed]);

  const activeCount = AUG_ITEMS.filter(([k]) => state[k]).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>Original ("house")</span>
          <canvas
            ref={baseRef}
            width={SZ}
            height={SZ}
            style={{ width: '100%', maxWidth: SZ, aspectRatio: '1 / 1', borderRadius: 8, border: '1px solid var(--line)', display: 'block' }}
          />
        </div>
        <span style={{ color: tokens.inkFaint, fontSize: 18 }}>→</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
          <span className="eyebrow" style={{ fontSize: 10, color: tokens.inkSoft }}>Augmented (same label)</span>
          <canvas
            ref={outRef}
            width={SZ}
            height={SZ}
            style={{
              width: '100%',
              maxWidth: SZ,
              aspectRatio: '1 / 1',
              borderRadius: 8,
              border: activeCount > 0 ? '2px solid var(--accent)' : '1px solid var(--line)',
              display: 'block',
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {AUG_ITEMS.map(([k, label]) => (
          <Toggle
            key={k}
            label={label}
            checked={state[k]}
            onChange={(v) => setState({ [k]: v } as Partial<AugState>)}
          />
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          type="button"
          className="kit-icon-btn kit-icon-btn--active"
          onClick={() => {
            setSeed((x) => x + 1);
            setDraws((c) => c + 1);
          }}
        >
          ⟳ Resample
        </button>
        <Readout
          items={[
            ['Active', `${activeCount} / 6`],
            ['Views drawn', draws],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
