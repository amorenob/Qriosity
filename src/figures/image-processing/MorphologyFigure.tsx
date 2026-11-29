import { useEffect, useMemo, useRef } from 'react';
import {
  ControlsRow,
  FollowPill,
  Readout,
  Segmented,
  useSpreadStep,
} from '@kit';
import {
  applyMorphOp,
  createNoisyBinaryMask,
  MORPH_N,
  type MorphOp,
  type StructuringElement,
} from '@lib/image/morphology';

export interface MorphologyState {
  op: MorphOp;
  se: StructuringElement;
  [key: string]: unknown;
}

const INITIAL: MorphologyState = {
  op: 'open',
  se: 'square3',
};

function drawMask(cv: HTMLCanvasElement | null, img: Uint8Array, diffAgainst?: Uint8Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const data = ctx.createImageData(MORPH_N, MORPH_N);
  for (let i = 0; i < img.length; i++) {
    let r = 243;
    let g = 241;
    let b = 234;
    if (img[i]) {
      r = 27;
      g = 27;
      b = 34;
    }
    if (diffAgainst) {
      if (diffAgainst[i] && !img[i]) {
        r = 194;
        g = 65;
        b = 12;
      } else if (!diffAgainst[i] && img[i]) {
        r = 21;
        g = 128;
        b = 61;
      }
    }
    data.data[i * 4] = r;
    data.data[i * 4 + 1] = g;
    data.data[i * 4 + 2] = b;
    data.data[i * 4 + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = MORPH_N;
  off.height = MORPH_N;
  off.getContext('2d')?.putImageData(data, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, 0, 0, MORPH_N, MORPH_N, 0, 0, cv.width, cv.height);
}

export default function MorphologyFigure({
  spread,
  initial,
}: {
  spread?: string;
  initial?: Partial<MorphologyState>;
}) {
  const { state, setState, following, refollow, activeStep } =
    useSpreadStep<MorphologyState>(spread, { ...INITIAL, ...initial });
  const beforeRef = useRef<HTMLCanvasElement | null>(null);
  const afterRef = useRef<HTMLCanvasElement | null>(null);

  const base = useMemo(() => createNoisyBinaryMask(), []);
  const result = useMemo(() => applyMorphOp(base, state.op, state.se), [base, state.op, state.se]);

  const counts = useMemo(() => {
    let removed = 0;
    let added = 0;
    for (let i = 0; i < base.length; i++) {
      if (base[i] && !result[i]) removed++;
      if (!base[i] && result[i]) added++;
    }
    return { removed, added };
  }, [base, result]);

  useEffect(() => drawMask(beforeRef.current, base), [base]);
  useEffect(() => drawMask(afterRef.current, result, base), [result, base]);

  return (
    <div
      className="kit-figure-island"
      role="group"
      aria-label={`Morphological ${state.op} with ${state.se}: ${counts.removed} pixels removed, ${counts.added} pixels added`}
    >
      <div className="kit-stage" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="kit-ctrl-label" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>
            Binary mask (orange = removed · green = added)
          </span>
          <Readout
            flashKey={activeStep}
            items={[
              ['Removed', `-${counts.removed}`, 'px'],
              ['Added', `+${counts.added}`, 'px'],
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>Input 56×56 mask</span>
            <canvas ref={beforeRef} width={224} height={224} style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', imageRendering: 'pixelated' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)' }}>Result ({state.op}, {state.se})</span>
            <canvas ref={afterRef} width={224} height={224} style={{ width: '100%', height: 'auto', borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', imageRendering: 'pixelated' }} />
          </div>
        </div>
      </div>

      <ControlsRow>
        <Segmented<MorphOp>
          label="Operator"
          options={[
            { value: 'erode', label: 'Erode' },
            { value: 'dilate', label: 'Dilate' },
            { value: 'open', label: 'Open' },
            { value: 'close', label: 'Close' },
          ]}
          value={state.op === 'original' ? 'open' : state.op}
          onChange={(op) => setState({ op })}
        />
        <Segmented<StructuringElement>
          label="Structuring element"
          options={[
            { value: 'cross3', label: '3×3 cross' },
            { value: 'square3', label: '3×3 sq' },
            { value: 'square5', label: '5×5 sq' },
          ]}
          value={state.se}
          onChange={(se) => setState({ se })}
        />
        {!following && <FollowPill onClick={refollow} />}
      </ControlsRow>
    </div>
  );
}
