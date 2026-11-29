/* ============================================================
   FineTuneStrategy — what to freeze when you fine-tune.
   A ResNet-50-shaped backbone: click any block to freeze/thaw
   it, or pick a preset (linear probe / last-stage / full). A
   dataset-size slider recommends a strategy via the standard
   rule of thumb, and the trainable-parameter budget updates
   live. SVG-free, styled buttons. React island.
   ============================================================ */
import { useMemo, useState, type CSSProperties } from 'react';

/* ResNet-50-ish parameter counts, in millions */
type Block = { id: string; label: string; sub: string; params: number };
const BLOCKS: Block[] = [
  { id: 'stem', label: 'Stem', sub: '7×7 conv', params: 0.09 },
  { id: 's1', label: 'Stage 1', sub: '3 blocks', params: 0.22 },
  { id: 's2', label: 'Stage 2', sub: '4 blocks', params: 1.22 },
  { id: 's3', label: 'Stage 3', sub: '6 blocks', params: 7.10 },
  { id: 's4', label: 'Stage 4', sub: '3 blocks', params: 14.96 },
  { id: 'head', label: 'Head', sub: 'new classes', params: 0.20 },
];
const TOTAL = BLOCKS.reduce((a, b) => a + b.params, 0);

type Trainable = Record<string, boolean>;
const preset = (cut: number): Trainable =>
  Object.fromEntries(BLOCKS.map((b, i) => [b.id, i >= cut])); // train blocks at index ≥ cut

const PRESETS: [string, number][] = [
  ['Linear probe', 5],       // head only
  ['Fine-tune Stage 4', 4],  // stage4 + head
  ['Half + head', 3],        // stage3 onward
  ['Full fine-tune', 0],     // everything
];

/* dataset-size → recommended cut index (freeze blocks below the cut) */
function recommend(n: number): { cut: number; name: string } {
  if (n < 1000) return { cut: 5, name: 'Linear probe' };
  if (n < 10000) return { cut: 4, name: 'Fine-tune Stage 4' };
  if (n < 100000) return { cut: 3, name: 'Half + head' };
  return { cut: 0, name: 'Full fine-tune' };
}

const fmt = (m: number) => (m >= 1 ? `${m.toFixed(1)}M` : `${(m * 1000).toFixed(0)}K`);

export default function FineTuneStrategy() {
  const [train, setTrain] = useState<Trainable>(() => preset(4));
  const [logN, setLogN] = useState(3.3); // log10 images ≈ 2000

  const n = Math.round(Math.pow(10, logN));
  const rec = recommend(n);

  const trainableM = useMemo(
    () => BLOCKS.reduce((a, b) => a + (train[b.id] ? b.params : 0), 0), [train]);
  const pct = (trainableM / TOTAL) * 100;
  const frozenCount = BLOCKS.filter((b) => !train[b.id]).length;

  // does the current selection match a contiguous "freeze a prefix" pattern, and which cut?
  const currentCut = (() => {
    let cut = BLOCKS.length;
    for (let i = 0; i < BLOCKS.length; i++) if (train[BLOCKS[i].id]) { cut = i; break; }
    // verify it's a clean suffix (everything from cut on is trainable, before is frozen)
    const clean = BLOCKS.every((b, i) => train[b.id] === (i >= cut));
    return clean ? cut : -1;
  })();
  const matchesRec = currentCut === rec.cut;

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Freeze or fine-tune?</div>
        </div>
        <div style={s.presetWrap}>
          {PRESETS.map(([name, cut]) => (
            <button key={name} onClick={() => setTrain(preset(cut))}
              style={{ ...s.preset, ...(currentCut === cut ? s.presetOn : {}) }}>{name}</button>
          ))}
        </div>
      </div>

      <div style={s.flow}>
        <span style={s.flowEnd}>input</span>
        {BLOCKS.map((b, i) => {
          const on = train[b.id];
          return (
            <div key={b.id} style={s.blockWrap}>
              {i > 0 && <span style={s.chev}>›</span>}
              <button onClick={() => setTrain((t) => ({ ...t, [b.id]: !t[b.id] }))}
                style={{ ...s.block, ...(on ? s.blockOn : s.blockFrozen) }}>
                <span style={s.blockTop}>
                  <span style={s.blockLabel}>{b.label}</span>
                  <span style={s.lock}>{on ? '✎' : '🔒'}</span>
                </span>
                <span style={s.blockSub}>{b.sub}</span>
                <span style={{ ...s.blockParams, color: on ? 'var(--accent-ink)' : 'var(--ink-faint)' }}>{fmt(b.params)}</span>
              </button>
            </div>
          );
        })}
      </div>
      <div style={s.legend}>
        <span style={s.legItem}><span style={{ ...s.legSw, background: 'var(--accent)' }} />trainable (✎)</span>
        <span style={s.legItem}><span style={{ ...s.legSw, background: 'var(--paper-2)', border: '1px solid var(--line)' }} />frozen (🔒)</span>
        <span style={s.legHint}>click a block to toggle</span>
      </div>

      <div style={s.controls}>
        <div style={{ ...s.sliderWrap, flex: 1 }}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Your dataset size</span>
            <span style={s.sliderVal}>{n.toLocaleString()} labeled images</span>
          </div>
          <input type="range" min={2} max={6} step={0.05} value={logN}
            onChange={(e) => setLogN(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Trainable parameters</span>
          <span style={s.statMono}>{fmt(trainableM)} / {fmt(TOTAL)} &nbsp;({pct.toFixed(0)}%)</span>
        </div>
        <div style={s.barTrack}><div style={{ ...s.barFill, width: `${pct}%` }} /></div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Blocks frozen</span>
          <span style={s.statMono}>{frozenCount} / {BLOCKS.length}</span>
        </div>
      </div>

      <div style={{ ...s.verdict, background: matchesRec ? 'var(--live-wash)' : 'var(--accent-wash)' }}>
        <span style={{ ...s.recDot, background: matchesRec ? 'var(--live)' : 'var(--accent)' }} />
        {matchesRec
          ? <>This matches the rule of thumb for ~{n.toLocaleString()} images: <b>{rec.name}</b>. Good call.</>
          : <>For ~{n.toLocaleString()} images the rule of thumb suggests <b>{rec.name}</b> — {n < 10000 ? 'small data overfits a fully-thawed backbone; freeze more.' : 'you have enough data to thaw more of the backbone and gain accuracy.'}</>}
      </div>

      <div style={s.hint}>
        A pretrained backbone has already learned generic visual features — edges and
        textures in the early stages, object parts in the late ones. Fine-tuning re-uses
        them: you <b>freeze</b> a prefix (no gradients, no updates) and only train the
        layers near the head. The fewer labels you have, the more you should freeze —
        a fully-thawed 23M-parameter net will memorize a few-hundred-image dataset
        instantly. The extremes are <b>linear probing</b> (train only the new head — fast,
        robust, the strongest baseline for tiny data) and <b>full fine-tuning</b> (update
        everything — best when data is plentiful, often with a smaller learning rate on
        the early layers).
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  presetWrap: { display: 'flex', flexWrap: 'wrap', gap: 6, alignSelf: 'center' },
  preset: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 600, padding: '6px 11px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper-2)', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  presetOn: { background: 'var(--card)', color: 'var(--ink)', borderColor: 'var(--accent)', boxShadow: 'var(--shadow-sm)' },

  flow: { display: 'flex', alignItems: 'stretch', justifyContent: 'center', flexWrap: 'wrap', gap: 0, padding: '4px 0 10px' },
  flowEnd: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-faint)', alignSelf: 'center', padding: '0 6px' },
  blockWrap: { display: 'flex', alignItems: 'center' },
  chev: { color: 'var(--ink-faint)', fontSize: 16, padding: '0 2px' },
  block: { display: 'flex', flexDirection: 'column', gap: 2, minWidth: 78, padding: '9px 11px', borderRadius: 9, border: '1px solid', cursor: 'pointer', transition: 'all .14s', textAlign: 'left' },
  blockOn: { background: 'var(--accent-wash)', borderColor: 'var(--accent)' },
  blockFrozen: { background: 'var(--paper-2)', borderColor: 'var(--line)', opacity: 0.7 },
  blockTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  blockLabel: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' },
  lock: { fontSize: 10.5 },
  blockSub: { fontFamily: 'var(--sans)', fontSize: 10, color: 'var(--ink-faint)' },
  blockParams: { fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 600, marginTop: 1 },

  legend: { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', margin: '4px 0 14px', fontSize: 12, color: 'var(--ink-soft)' },
  legItem: { display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 },
  legSw: { width: 11, height: 11, borderRadius: 3, display: 'inline-block' },
  legHint: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', marginLeft: 'auto' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '2px 0 14px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 8 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },
  barTrack: { height: 8, background: 'var(--paper-2)', borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', background: 'var(--accent)', borderRadius: 99, transition: 'width .14s' },

  verdict: { display: 'flex', gap: 9, alignItems: 'flex-start', fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.5, color: 'var(--ink)', padding: '11px 14px', borderRadius: 'var(--rad)', margin: '12px 0 0' },
  recDot: { width: 8, height: 8, borderRadius: 99, marginTop: 6, flexShrink: 0 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
