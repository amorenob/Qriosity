import { useCallback, useMemo, useState } from 'react';
import {
  ControlsRow,
  FollowPill,
  PlotKit,
  Readout,
  Slider,
  Stage2D,
  readTokens,
  useDepth,
  useSpreadStep,
  useTween,
} from '@kit';
import {
  createCalibrationPatch,
  simulateNoisyPatch,
  snrDb,
  snrLinear,
} from '@lib/image/noise';

export interface NoiseState {
  photons: number;
  readNoise: number;
  [key: string]: unknown;
}

const INITIAL: NoiseState = {
  photons: 60,
  readNoise: 4,
};

const PATCH_W = 84;
const PATCH_H = 68;

export default function SensorNoiseFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<NoiseState>;
}) {
  const { state, setState, following, refollow, activeStep, source } =
    useSpreadStep<NoiseState>(spread, { ...INITIAL, ...initial });
  const [dragging, setDragging] = useState(false);
  const depth = useDepth();

  const t = useTween(
    { photons: state.photons, readNoise: state.readNoise },
    { dur: 'dur-3', ease: 'inout', immediate: dragging || source === 'user' },
  );

  const truthPatch = useMemo(() => createCalibrationPatch(PATCH_W, PATCH_H), []);

  // Quantize peak photons slightly during tween so canvas work stays crisp & fast
  const peakPhotons = Math.max(4, Math.round(t.photons));
  const readSigma = Number(t.readNoise.toFixed(1));

  const noisyPatch = useMemo(
    () => simulateNoisyPatch(truthPatch, peakPhotons, readSigma, 1337),
    [truthPatch, peakPhotons, readSigma],
  );

  const snr = snrLinear(t.photons, t.readNoise);
  const db = snrDb(t.photons, t.readNoise);
  const shotDominated = t.photons >= t.readNoise * t.readNoise;

  // Build SNR curve across photon range [5..400]
  const { idealPoints, actualPoints } = useMemo(() => {
    const ideal: [number, number][] = [];
    const actual: [number, number][] = [];
    for (let lam = 5; lam <= 400; lam += 10) {
      ideal.push([lam, snrLinear(lam, 0)]);
      actual.push([lam, snrLinear(lam, t.readNoise)]);
    }
    return { idealPoints: ideal, actualPoints: actual };
  }, [t.readNoise]);

  const drawPatch = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const tk = readTokens();
      ctx.clearRect(0, 0, width, height);
      const off = document.createElement('canvas');
      off.width = PATCH_W;
      off.height = PATCH_H;
      const octx = off.getContext('2d');
      if (!octx) return;
      const img = octx.createImageData(PATCH_W, PATCH_H);
      for (let i = 0; i < noisyPatch.length; i++) {
        const g = Math.round(noisyPatch[i] * 255);
        img.data[i * 4] = g;
        img.data[i * 4 + 1] = g;
        img.data[i * 4 + 2] = g;
        img.data[i * 4 + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, PATCH_W, PATCH_H, 0, 0, width, height);
      ctx.strokeStyle = tk.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
    },
    [noisyPatch],
  );

  // Map current operating point onto PlotKit's coordinate system (width=280, height=200)
  const plotW = 280;
  const plotH = 200;
  const pad = { top: 18, right: 18, bottom: 36, left: 46 };
  const dotX = pad.left + ((Math.min(400, t.photons) - 0) / 400) * (plotW - pad.left - pad.right);
  const dotY = pad.top + (plotH - pad.top - pad.bottom) * (1 - Math.min(22, snr) / 22);

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Sensor noise simulation at ${peakPhotons} peak photons and ${readSigma} electrons read noise, SNR ${snr.toFixed(1)} (${shotDominated ? 'shot-limited' : 'read-limited'})`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Simulated sensor patch &amp; SNR curve
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['λ', peakPhotons, 'ph'],
              ['σ_r', readSigma.toFixed(1), 'e⁻'],
              ['SNR', snr.toFixed(1)],
              depth !== 'intuition' && ['SNR', db.toFixed(1), 'dB'],
            ]}
            verdict={{
              label: shotDominated ? 'shot-limited' : 'read-limited',
              kind: shotDominated ? 'good' : 'neutral',
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 14,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Stage2D
              mode="canvas"
              width={252}
              height={204}
              onDraw={drawPatch}
              drawDeps={[noisyPatch]}
              ariaLabel={`Simulated grayscale target with ${peakPhotons} peak photons and read noise ${readSigma}`}
              className="kit-stage--nested"
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)' }}>
              Peak white = {peakPhotons} ph · 6-step reflectance wedge
            </span>
          </div>

          <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad)', padding: '6px 4px 2px' }}>
            <PlotKit
              width={plotW}
              height={plotH}
              xDomain={[0, 400]}
              yDomain={[0, 22]}
              xTicks={[0, 100, 200, 300, 400]}
              yTicks={[0, 5, 10, 15, 20]}
              xLabel="Expected photons (λ)"
              yLabel="SNR (linear)"
              ariaLabel="Signal-to-noise ratio versus expected photons"
              series={[
                { id: 'ideal', points: idealPoints, stroke: 'var(--ink-faint)', strokeWidth: 1.2, dashed: true },
                { id: 'actual', points: actualPoints, stroke: 'var(--accent)', strokeWidth: 1.75 },
              ]}
            >
              {/* Current operating point */}
              <circle cx={dotX} cy={dotY} r={4.5} fill="var(--card)" stroke="var(--accent)" strokeWidth={2} />
              <text x={pad.left + 8} y={pad.top + 12} style={{ fontFamily: 'var(--sans)', fontSize: 10, fill: 'var(--ink-faint)' }}>
                dashed: √λ (shot only)
              </text>
            </PlotKit>
          </div>
        </div>
      </div>

      <ControlsRow>
        <Slider
          label="Light level λ"
          unit="photons"
          min={8}
          max={400}
          step={2}
          value={state.photons}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(photons) => setState({ photons })}
        />
        <Slider
          label="Read noise σ_r"
          unit="e⁻"
          min={0}
          max={15}
          step={0.5}
          value={state.readNoise}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
          onChange={(readNoise) => setState({ readNoise })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
