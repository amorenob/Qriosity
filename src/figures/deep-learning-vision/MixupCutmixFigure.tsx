import { useEffect, useRef } from 'react';
import {
  useSpreadStep,
  Segmented,
  Slider,
  Readout,
  FollowPill,
  ControlsRow,
  readTokens,
} from '@kit';
import { cutmixPatch, mixSoftLabels } from '../../lib/dl/augmentation';

const SZ = 160;
const A = { name: 'cat', hue: 28 };
const B = { name: 'dog', hue: 210 };

function paintAnimal(ctx: CanvasRenderingContext2D, hue: number, kind: 'A' | 'B') {
  const g = ctx.createRadialGradient(SZ / 2, SZ * 0.42, 8, SZ / 2, SZ / 2, SZ * 0.75);
  g.addColorStop(0, `hsl(${hue} 62% 78%)`);
  g.addColorStop(1, `hsl(${hue} 45% 52%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SZ, SZ);
  ctx.fillStyle = `hsl(${hue} 55% 32%)`;
  if (kind === 'A') {
    ctx.beginPath();
    ctx.moveTo(SZ * 0.3, SZ * 0.34);
    ctx.lineTo(SZ * 0.4, SZ * 0.16);
    ctx.lineTo(SZ * 0.5, SZ * 0.34);
    ctx.moveTo(SZ * 0.5, SZ * 0.34);
    ctx.lineTo(SZ * 0.6, SZ * 0.16);
    ctx.lineTo(SZ * 0.7, SZ * 0.34);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(SZ * 0.28, SZ * 0.42, SZ * 0.09, SZ * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(SZ * 0.72, SZ * 0.42, SZ * 0.09, SZ * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(SZ * 0.42, SZ * 0.5, 5, 0, Math.PI * 2);
  ctx.arc(SZ * 0.58, SZ * 0.5, 5, 0, Math.PI * 2);
  ctx.fill();
}

interface MixState extends Record<string, unknown> {
  mode: 'mixup' | 'cutmix';
  t: number;
}

const DEFAULTS: MixState = { mode: 'mixup', t: 0.4 };

export default function MixupCutmixFigure({ spreadId = 'mixup' }: { spreadId?: string }) {
  const refA = useRef<HTMLCanvasElement | null>(null);
  const refB = useRef<HTMLCanvasElement | null>(null);
  const refOut = useRef<HTMLCanvasElement | null>(null);
  const { state, setState, following, refollow } = useSpreadStep<MixState>(spreadId, DEFAULTS);
  const tokens = readTokens();

  useEffect(() => {
    const ctxA = refA.current?.getContext('2d');
    const ctxB = refB.current?.getContext('2d');
    if (ctxA) paintAnimal(ctxA, A.hue, 'A');
    if (ctxB) paintAnimal(ctxB, B.hue, 'B');
  }, []);

  useEffect(() => {
    const ca = refA.current;
    const cb = refB.current;
    const out = refOut.current;
    const ctx = out?.getContext('2d');
    if (!ca || !cb || !ctx) return;

    if (state.mode === 'mixup') {
      ctx.globalAlpha = 1;
      ctx.drawImage(ca, 0, 0);
      ctx.globalAlpha = state.t;
      ctx.drawImage(cb, 0, 0);
      ctx.globalAlpha = 1;
    } else {
      ctx.drawImage(ca, 0, 0);
      const patch = cutmixPatch(SZ, state.t);
      if (patch.side > 0.5) {
        ctx.drawImage(cb, patch.x, patch.y, patch.side, patch.side, patch.x, patch.y, patch.side, patch.side);
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 2;
        ctx.strokeRect(patch.x, patch.y, patch.side, patch.side);
      }
    }
  }, [state.mode, state.t]);

  const { lamA, lamB } = mixSoftLabels(state.t);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Segmented
        label="Strategy"
        value={state.mode}
        onChange={(v) => setState({ mode: v })}
        options={[
          { value: 'mixup', label: 'Mixup' },
          { value: 'cutmix', label: 'CutMix' },
        ]}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,0.75fr) auto minmax(0,0.75fr) auto minmax(0,1fr)',
          gap: 8,
          alignItems: 'center',
          padding: 10,
          background: 'var(--paper)',
          border: '1px solid var(--line-soft)',
          borderRadius: 'var(--rad)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span className="eyebrow" style={{ fontSize: 9.5, color: tokens.inkSoft }}>A ({A.name})</span>
          <canvas ref={refA} width={SZ} height={SZ} style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 7, border: '1px solid var(--line)', display: 'block' }} />
        </div>
        <span style={{ color: tokens.inkFaint, fontSize: 16 }}>{state.mode === 'mixup' ? '⊕' : '▣'}</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span className="eyebrow" style={{ fontSize: 9.5, color: tokens.inkSoft }}>B ({B.name})</span>
          <canvas ref={refB} width={SZ} height={SZ} style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 7, border: '1px solid var(--line)', display: 'block' }} />
        </div>
        <span style={{ color: tokens.inkFaint, fontSize: 16 }}>=</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span className="eyebrow" style={{ fontSize: 9.5, color: tokens.inkSoft }}>Mixed</span>
          <canvas ref={refOut} width={SZ} height={SZ} style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 8, border: '2px solid var(--accent)', display: 'block' }} />
        </div>
      </div>

      <ControlsRow>
        <Slider
          label={state.mode === 'mixup' ? 'Mixing λ toward B' : 'Patch area fraction'}
          value={state.t}
          min={0}
          max={1}
          step={0.02}
          formatValue={(v) => (state.mode === 'mixup' ? `λ = ${v.toFixed(2)}` : `${Math.round(v * 100)}%`)}
          onChange={(v) => setState({ t: v })}
        />
      </ControlsRow>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <Readout
          items={[
            ['Soft label cat', lamA.toFixed(2)],
            ['Soft label dog', lamB.toFixed(2)],
          ]}
        />
        {!following && <FollowPill onClick={refollow} />}
      </div>
    </div>
  );
}
