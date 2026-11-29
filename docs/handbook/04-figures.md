# 04 — Building a figure

A **figure** is a React island in `src/figures/<book>/<Name>.tsx`. It renders a stage, at most 4 controls and a readout, and it follows the active step of its spread.

## 1. Anatomy

```
src/lib/hydro/hydrostatics.ts        ← pure model: inputs → outputs. Tested.
src/lib/hydro/hydrostatics.test.ts
src/figures/naval-architecture/MetacentreLab.tsx  ← view: state → SVG. No physics inside.
```

**Rule: the model never imports React, and the view never contains formulas.** A reviewer must be able to check the physics by reading `lib/` alone.

## 2. Skeleton

```tsx
import { useSpreadStep, Stage2D, Readout, Slider, Toggle, FollowPill, useDepth } from '@kit';
import { useTween, useReducedMotion } from '@kit/motion';
import { boxSection } from '@lib/hydro/hydrostatics';

type S = { heel: number; beam: number; show: ('G' | 'B' | 'B1' | 'M')[] };
const INITIAL: S = { heel: 0, beam: 4, show: ['G', 'B'] };

export default function MetacentreLab({ spread, initial }: { spread?: string; initial?: Partial<S> }) {
  const { state, setState, following, refollow } = useSpreadStep<S>(spread, { ...INITIAL, ...initial });
  const t = useTween({ heel: state.heel, beam: state.beam }, { dur: 'dur-3', ease: 'inout' });
  const depth = useDepth();
  const r = boxSection({ beam: t.beam, draft: 1.2, kg: 1.5, heelDeg: t.heel }); // pure

  return (
    <figure aria-label={`Box hull heeled ${state.heel.toFixed(0)} degrees; GM ${r.gm.toFixed(2)} metres`}>
      <Stage2D viewBox="-6 -4 12 8" grid>
        {/* geometry from r: waterline, hull polygon, B, B1, G, M, leader labels */}
      </Stage2D>
      <Readout items={[['GM', r.gm, 'm'], depth !== 'intuition' && ['BM', r.bm, 'm']]} verdict={r.gm > 0 ? 'stable' : 'unstable'} />
      <Slider label="Heel" unit="°" min={0} max={60} value={state.heel} onChange={(heel) => setState({ heel })} />
      <Slider label="Beam" unit="m" min={2} max={8} step={0.1} value={state.beam} onChange={(beam) => setState({ beam })} />
      {!following && <FollowPill onClick={refollow} />}
    </figure>
  );
}
```

## 3. `useSpreadStep` contract

- `spread` id matches `<Spread id>`. If the figure is used standalone (Opening, Try it), omit it.
- The step's `state` is a **partial** of `S`. It merges over the figure's current state.
- Calling `setState` from a control sets `following = false`. The next step entry, or `refollow()`, resumes following.
- On hydration, the hook reads `window.__spreads[spread]` so a late-hydrating figure starts at the correct step.
- State must be JSON-serialisable (it is written into `data-state` attributes).

## 4. Choosing a renderer

| Need | Use |
|---|---|
| Diagrams, geometry, ≤ ~2k elements | **SVG** via `Stage2D` (default) |
| Pixel images, fields, > 2k elements, per-pixel work | **Canvas 2D** via `Stage2D mode="canvas"` (DPR-aware) |
| Precompute > 50ms | Web Worker (`new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`) or build-time JSON in `src/data/<book>/` |
| True 3D | `Stage3D`, only after an approved `kit:` exception (see motion §5) |

## 5. Shared engines (build once, reuse)

| Engine | Books | Status |
|---|---|---|
| `Stage2D`, `PlotKit`, controls | all | P1 |
| `RayTracer2D` (sequential tracing through spherical surfaces, paraxial + exact) | optics, image-processing, geometry | P4 |
| `HullSection` / `HullForm` (offsets table → sections, hydrostatics) | naval | P4 |
| `AirfoilGeom` (NACA 4-digit, Joukowski map, potential flow streamlines) | flight | P4 |
| `ChessBoard` + `lib/chess` (rules via `chess.js`, our SVG pieces, arrows, small tablebases) | both chess books | P4 |
| `TensorGrid`, `SurfacePlot`, `GraphCanvas` | vision books | migrate from existing widgets |

Before writing a new engine, search `src/kit/engines/` and `src/lib/`. If a second book needs an engine that lives in a book folder, move it to the kit in a `kit:` PR.

## 6. Models must be honest

- State the model in the caption or a `Callout`: "Potential flow: inviscid, so it can't show stall", "Paraxial approximation, valid for small angles", "Perfect play from a 3-piece tablebase".
- Put empirical data (lift curves past stall, resistance curves, opening statistics) in `src/data/<book>/*.json` with a `source` field. Never invent numbers.
- Every `lib/` function has tests that check at least one textbook worked example, with the source cited in a comment.

## 7. Figure definition of done

- [ ] Spec in the syllabus satisfied: *shows · manipulate · aha*.
- [ ] Logic in `src/lib/`, tests pass, at least one textbook example reproduced.
- [ ] Follows steps, and detaches and re-follows correctly.
- [ ] ≤ 4 controls; keyboard operable; `aria-label` + live region.
- [ ] Visual rules (02) and motion rules (03) met; reduced motion tested.
- [ ] Works at 360px wide.
- [ ] ≤ 60 KB gzip; no long tasks while dragging.
