# 03 — Motion

> Motion is a sentence in the explanation. If you can't say what it says, cut it.

The reference that inspired this library, *Every Joule*, is beautiful and too heavy for us. We keep the idea of figures that come alive and drop the always-on 3D and ambient animation. Our figures are **still until something changes**.

## 1. Principles

1. **Motion encodes a change of state** the text is talking about: the hull heels, the ray bends, the king takes the opposition. Nothing else moves.
2. **One moving thing at a time.** If two things must change together, stagger them (60–90ms), subject first.
3. **Still by default.** No idle loops, breathing, floating, shimmer or particle ambience.
4. **The reader is in charge.** Scrolling chooses *which* state, and the reader can grab the figure at any time. No scroll-jacking, no scroll-position scrubbing, no parallax.
5. **Continuity over cuts.** When a step changes state, tween so the eye can follow what moved. Use a crossfade only when there is no geometric correspondence.
6. **Physics looks like physics.** When a sim runs (a boat settling, a pendulum, a projectile), use the real model integrated in time. Don't fake it with an easing curve.

## 2. Tokens (`@kit/motion/tokens`, mirrored as CSS vars)

| Token | ms | Use |
|---|---|---|
| `--dur-1` | 120 | hover, press, focus, chip value flash |
| `--dur-2` | 240 | control-driven state changes (toggle, segmented switch) |
| `--dur-3` | 420 | **step transitions** in a figure (the main one) |
| `--dur-4` | 700 | once-per-page entrances (opening plate, cover) |

| Easing | Curve | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.2,.7,.3,1)` | things arriving / settling (default) |
| `--ease-inout` | `cubic-bezier(.6,0,.3,1)` | things moving from A to B on screen |
| `--ease-in` | `cubic-bezier(.5,0,.9,.4)` | things leaving (rare) |
| `spring` | stiffness 170, damping 26 (`useTween({spring:true})`) | release of a dragged handle that snaps |

The values in a figure come from these tokens. No other durations or curves are allowed without a `kit:` PR.

## 3. What moves, and how

| Situation | Motion |
|---|---|
| Step enters, figure follows | tween all changed numeric state over `--dur-3` `--ease-inout`; labels fade in `--dur-2` after geometry lands |
| Reader drags a handle | **no easing**: geometry tracks the pointer 1:1 on every frame; readouts update live |
| Reader releases onto a snap point | spring to the snap |
| Toggle a layer (show forces, show grid) | opacity `--dur-2` `--ease-out` |
| Readout value changes from a step | number tweens with the geometry; chip background flashes `--live-wash` `--dur-1` |
| Verdict flips (stable → capsizes) | chip crossfades `--dur-2`; **no shake, no bounce** |
| Chess move | piece slides `--dur-3` `--ease-inout`; capture fades `--dur-2`; arrows draw in (stroke-dashoffset) `--dur-2` after the move |
| Process stepper (algorithm, cycle) | discrete steps with Prev / Next / Play. Play advances one step per 900ms and stops at the end. Never loops. |
| Periodic phenomena (waves, propeller, roll) | allowed only when periodicity *is* the concept. Starts **paused** with a visible ▶. Pauses when off-screen. Max 2 cycles/s visual rate. |
| Page / chapter entrance | opening plate title rises 10px + fades `--dur-4` (existing `.rise`). Nothing else on the page animates in. |

**Forbidden:** parallax, scroll-linked transforms, autoplaying video in the reading flow, typewriter text, confetti or celebration effects, bounce/elastic easings, motion blur, animated gradients, cursor trails, and 3D camera orbits that the reader didn't ask for.

## 4. Reduced motion

`useReducedMotion()` returns true when the OS asks for less motion. Then:
- Step and toggle tweens become an instant state change with a 120ms opacity crossfade.
- Periodic animations stay paused. The play button still works, at half rate.
- Sims render their settled end state immediately, with a "Run" button to watch it.
- Dragging still tracks 1:1, because that is direct manipulation, not animation.

Test every figure with reduced motion on before opening a PR.

## 5. Performance budget

- 60 fps while dragging on a mid-range laptop. No main-thread task > 50ms (profile it).
- Animation loops run only while the figure is visible (`useVisible`) and stop once a sim settles (`useSimLoop` handles this).
- Heavy precompute (tablebases, ray grids, polars) goes in a Web Worker or happens at build time.
- Per-figure JS ≤ 60 KB gzip including its `lib/` code. The kit is shared and doesn't count.
- No WebGL by default. A chapter that truly needs 3D (a hull form, a wing in 3D) asks via a `kit:` PR. If approved, it uses the lazy-loaded `Stage3D`: static orthographic camera, reader-controlled orbit only, no ambient rotation, and a 2D fallback.

## 6. Implementation helpers (from `@kit/motion`)

```ts
const reduced = useReducedMotion();
const visible = useVisible(ref);                       // IntersectionObserver
const v = useTween(target, { dur: 'dur-3', ease: 'inout' }); // tweens numbers / number records
useSimLoop((dt) => step(dt), { running: visible && !settled }); // rAF, capped dt, auto-stops
```

Tween plain numbers and redraw. Don't animate CSS on SVG geometry attributes. For SVG, compute geometry from tweened state each frame. For canvas, redraw on change only.

## 7. Claude Design & Claude Motion (optional studios)

Neither is required, and many contributors won't have them.

**Claude Design**: use it to explore before you code.
- *Covers & identity:* prompt for a cover plate in the book's accent following `02-visual-style.md` §5. Export SVG and commit it to `public/books/<book>/cover.svg`.
- *Motion studies:* use the Animation template to try a figure's key transition, and describe how elements enter, move and settle. Keep what reads best, then **translate it into kit tokens**. If the study needs a duration or curve we don't have, propose it in a `kit:` PR.
- Put any handoff bundle in `design/<book>/<topic>/`, read-only and never imported by `src/`. Note in the PR what you took from it.

**Claude Motion** (Team/Enterprise plans, beta since 2026-10-08): makes short MP4 explainers from chat.
- Allowed use: one 20–40s **trailer** per book (and optionally per flagship chapter) for the README, social posts and the book cover page.
- Rules: ≤ 6 MB, 1080p max, silent or with captions, poster frame committed, shown with a play button and **never autoplayed**, never inside a chapter's reading flow. It must look like the book: same palette, line-art style, and calm pacing.

## 8. Motion review checklist (copy into your PR)

- [ ] Every animation corresponds to a sentence in the text.
- [ ] Nothing moves when the reader is idle and no step is changing.
- [ ] Only kit durations/easings are used.
- [ ] Dragging is 1:1, and release snaps via spring if snapping exists.
- [ ] Reduced motion tested: usable, no tweens over 120ms, periodic paused.
- [ ] Loops stop off-screen and stop when settled.
- [ ] No parallax, scroll-linked transforms or autoplay video.
