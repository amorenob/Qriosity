import { useCallback, useMemo } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  Stage2D,
  Toggle,
  readTokens,
  useDepth,
  useSpreadStep,
} from '@kit';
import {
  bayerChannelCounts,
  createTruthScene,
  demosaic,
  meanAbsoluteError255,
  sampleBayer,
  tintRawMosaic,
  type DemosaicAlgo,
} from '@lib/image/bayer';

export interface BayerState {
  algo: DemosaicAlgo;
  zoomEdge: boolean;
  highlightPanel: 'all' | 'mosaic' | 'demosaic';
  [key: string]: unknown;
}

const INITIAL: BayerState = {
  algo: 'bilinear',
  zoomEdge: false,
  highlightPanel: 'all',
};

const N = 36;
// Roof edge crop region (x=6..16, y=10..20) where diagonal red roof meets blue sky
const CROP_X = 6;
const CROP_Y = 10;
const CROP_W = 10;

function renderFloatRgbToCanvas(
  ctx: CanvasRenderingContext2D,
  rgb: Float32Array,
  size: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  crop?: { x: number; y: number; w: number },
) {
  const srcW = crop ? crop.w : size;
  const srcH = crop ? crop.w : size;
  const off = document.createElement('canvas');
  off.width = srcW;
  off.height = srcH;
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(srcW, srcH);

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const sx = (crop ? crop.x : 0) + x;
      const sy = (crop ? crop.y : 0) + y;
      const si = (sy * size + sx) * 3;
      const di = (y * srcW + x) * 4;
      img.data[di] = Math.round(Math.min(1, Math.max(0, rgb[si])) * 255);
      img.data[di + 1] = Math.round(Math.min(1, Math.max(0, rgb[si + 1])) * 255);
      img.data[di + 2] = Math.round(Math.min(1, Math.max(0, rgb[si + 2])) * 255);
      img.data[di + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, 0, 0, srcW, srcH, dx, dy, dw, dh);
}

export default function BayerFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<BayerState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<BayerState>(spread, { ...INITIAL, ...initial });
  const depth = useDepth();

  const truth = useMemo(() => createTruthScene(N), []);
  const raw = useMemo(() => sampleBayer(truth, N), [truth]);
  const mosaicRgb = useMemo(() => tintRawMosaic(raw, N), [raw]);
  const reconstructed = useMemo(() => demosaic(raw, N, state.algo), [raw, state.algo]);
  const mae = useMemo(() => meanAbsoluteError255(truth, reconstructed), [truth, reconstructed]);
  const counts = useMemo(() => bayerChannelCounts(N), []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const tk = readTokens();
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = tk.paper2;
      ctx.fillRect(0, 0, width, height);

      const panelSize = 148;
      const gap = 34;
      const totalW = panelSize * 3 + gap * 2;
      const startX = Math.round((width - totalW) / 2);
      const topY = 48;

      const panels: Array<{
        key: 'truth' | 'mosaic' | 'demosaic';
        title: string;
        sub: string;
        data: Float32Array;
      }> = [
        { key: 'truth', title: '1. Scene truth', sub: '3 values / pixel', data: truth },
        { key: 'mosaic', title: '2. Raw Bayer mosaic', sub: '1 value / photosite', data: mosaicRgb },
        { key: 'demosaic', title: '3. Reconstructed RGB', sub: `${state.algo} demosaic`, data: reconstructed },
      ];

      const crop = state.zoomEdge ? { x: CROP_X, y: CROP_Y, w: CROP_W } : undefined;

      panels.forEach((p, idx) => {
        const px = startX + idx * (panelSize + gap);
        const isEmphasized =
          state.highlightPanel === 'all' || state.highlightPanel === p.key;

        // Title & subtitle
        ctx.font = `600 11px ${tk.sans}`;
        ctx.fillStyle = isEmphasized ? tk.ink : tk.inkFaint;
        ctx.textAlign = 'left';
        ctx.fillText(p.title.toUpperCase(), px, topY - 18);

        ctx.font = `500 11px ${tk.mono}`;
        ctx.fillStyle = tk.inkSoft;
        ctx.fillText(p.sub, px, topY - 5);

        // Panel image
        ctx.save();
        ctx.globalAlpha = isEmphasized ? 1 : 0.45;
        renderFloatRgbToCanvas(ctx, p.data, N, px, topY, panelSize, panelSize, crop);
        ctx.restore();

        // Crisp 1px frame (accent if highlighted)
        ctx.strokeStyle =
          state.highlightPanel === p.key ? tk.accent : tk.line;
        ctx.lineWidth = state.highlightPanel === p.key ? 2 : 1;
        ctx.strokeRect(px + 0.5, topY + 0.5, panelSize - 1, panelSize - 1);

        // Show crop guide box when not zoomed
        if (!state.zoomEdge) {
          const scale = panelSize / N;
          ctx.strokeStyle = tk.live;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(
            px + CROP_X * scale,
            topY + CROP_Y * scale,
            CROP_W * scale,
            CROP_W * scale,
          );
          ctx.setLineDash([]);
        }

        // Flow arrow between panels
        if (idx < 2) {
          const ax1 = px + panelSize + 7;
          const ax2 = px + panelSize + gap - 7;
          const ay = topY + panelSize / 2;
          ctx.strokeStyle = tk.inkSoft;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(ax1, ay);
          ctx.lineTo(ax2, ay);
          ctx.lineTo(ax2 - 5, ay - 4);
          ctx.moveTo(ax2, ay);
          ctx.lineTo(ax2 - 5, ay + 4);
          ctx.stroke();
        }
      });

      // Footer note inside plate
      ctx.font = `500 11px ${tk.mono}`;
      ctx.fillStyle = tk.inkSoft;
      ctx.textAlign = 'center';
      ctx.fillText(
        state.zoomEdge
          ? '10×10 crop on red roof edge — notice false color fringes along the diagonal'
          : `RGGB array: ${counts.g} G (50%) · ${counts.r} R (25%) · ${counts.b} B (25%) — dashed box marks roof edge`,
        width / 2,
        height - 14,
      );
    },
    [truth, mosaicRgb, reconstructed, state.algo, state.zoomEdge, state.highlightPanel, counts],
  );

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Bayer RGGB demosaicing using ${state.algo} interpolation, mean absolute error ${mae.toFixed(1)} out of 255 per channel`}
    >
      <Stage2D
        mode="canvas"
        width={560}
        height={236}
        onDraw={draw}
        drawDeps={[state.algo, state.zoomEdge, state.highlightPanel]}
        ariaLabel={`Three-panel Bayer pipeline: scene truth, raw RGGB mosaic, and ${state.algo} reconstruction`}
        readout={
          <Readout
            flashKey={activeStep}
            items={[
              ['Measured', '1/3'],
              ['Interpolated', '2/3'],
              ['MAE', mae.toFixed(1), '/ 255'],
              depth !== 'intuition' && ['Sites', `${counts.total}`],
            ]}
          />
        }
      />

      <ControlsRow>
        <Segmented<DemosaicAlgo>
          label="Demosaicing"
          options={[
            { value: 'nearest', label: 'Nearest' },
            { value: 'bilinear', label: 'Bilinear' },
          ]}
          value={state.algo}
          onChange={(algo) => setState({ algo })}
        />
        <Toggle
          label="Zoom roof edge (10×10)"
          checked={state.zoomEdge}
          onChange={(zoomEdge) => setState({ zoomEdge })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
