# 02 — Visual style

**The look in one line:** a well-printed technical book on warm paper. Figures are precise ink plates that happen to be alive.

What gives the "astonishing" effect is precision, restraint and how a figure responds to you. It doesn't come from effects. Picture an engraving-quality hull section that re-floats as you drag the heel handle. A glossy 3D render spinning on its own is the opposite of what we want.

## 1. Tokens (source: `src/styles/global.css`)

Never hard-code colours, fonts, radii or shadows in a figure. Read the CSS variables, or import `tokens` from `@kit/motion/tokens` for canvas code.

### Paper & ink (library-wide)
| Token | Value | Use |
|---|---|---|
| `--paper` | `#faf9f6` | page background |
| `--paper-2` | `#f3f1ea` | sunken panels, figure stage background |
| `--card` | `#ffffff` | raised cards, popovers |
| `--ink` | `#1b1b22` | body text, primary strokes |
| `--ink-soft` | `#4d4d59` | secondary text, secondary strokes |
| `--ink-faint` | `#8b8a93` | captions, gridlines labels, disabled |
| `--line` | `#e7e4db` | rules, borders, grid |
| `--line-soft` | `#efece4` | minor grid |
| `--live` | `#0d9488` | **reserved: anything the reader can touch** (handles, active sliders, "interactive" badges) |
| `--live-wash` | `#e3f4f1` | hover/focus wash for live elements |

### Book accent (per book, set on `<body data-book>`)
`--accent`, `--accent-ink` (≈10% darker), `--accent-wash` (≈8% tint) are set per book from `book.yaml` → `accent`. The accent marks **the subject of the figure**: the hull, the airfoil, the light ray, the passed pawn. **Teal is never a book accent.** It always means "touchable".

| Book | Accent |
|---|---|
| optics-cameras | `#a16207` |
| image-processing | `#4f46e5` |
| deep-learning-vision | `#7e22ce` |
| geometry-motion | `#be123c` |
| vision-practice | `#475569` |
| naval-architecture | `#1e3a8a` |
| flight | `#0369a1` |
| chess-endgames | `#78350f` |
| chess-openings | `#9a3412` |

A new book's accent must reach contrast ≥ 4.5:1 on `--paper` and be visibly distinct from its shelf-mates and from `--live`.

### Semantic figure colours (shared across books)
| Token | Meaning |
|---|---|
| `--sig-pos` `#c2410c` / `--sig-neg` `#1d4ed8` | signed quantities (pressure ±, gradient ±, eval ±) |
| `--sig-good` `#15803d` / `--sig-bad` `#b91c1c` | verdicts only (stable/unstable, win/loss). Never decorative. |
| `--water` `#dbe7f3` + stroke `#5b7fa6` | water/fluid fills |
| `--air` `#eef3f8` | airflow backgrounds |
| `--light` `#f59e0b` | light rays (optics) |

Add a semantic token in a `kit:` PR when two books need the same meaning.

## 2. Typography

| Role | Font | Size / leading | Notes |
|---|---|---|---|
| Body prose | Newsreader 400 | 19px / 1.62 | measure 60–70ch (`max-width: 36rem`) |
| Chapter title | Newsreader 500 | clamp(40px, 5vw, 60px) / 1.05, `letter-spacing: -.025em` | |
| Spread heading | Newsreader 500 | 28px / 1.2 | optional, one per spread |
| Eyebrow / UI | Space Grotesk 500–600 | 11–13px, uppercase eyebrows `letter-spacing: .08em` | `.eyebrow` class |
| Numbers, readouts, code | JetBrains Mono 500 | 12–14px, `font-variant-numeric: tabular-nums` | every changing number is mono + tabular so it doesn't jitter |
| Figure labels | Space Grotesk 500 | 12px in SVG user units at 1× | italic serif (Newsreader italic) for math symbols: *G*, *B*, *M*, *α* |
| Captions | Space Grotesk 400 | 13px / 1.45, `--ink-soft`; **"Fig. 4.2"** in 600 | below the stage |

Math: KaTeX at build time. Inline `$…$`, display `$$…$$`. Symbols in figures match the symbols in the text exactly.

## 3. Drawing figures

**Stage.** Background `--paper-2`, radius `--rad-lg` (12px), 1px `--line` border, no shadow. Inner padding 20–28px. The stage is the plate, so nothing bleeds out of it.

**Strokes.**
- Primary subject: 1.75px `--accent`.
- Construction lines (centrelines, rays, axes): 1px `--ink-soft`. Dashed `4 3` for hidden, implied or reference lines.
- Grid: 1px `--line-soft`, major every 5 minor.
- `vector-effect: non-scaling-stroke` on all SVG strokes.
- `stroke-linecap: round`, `stroke-linejoin: round`.

**Fills.** Flat, low-chroma. Section cuts use 45° hatching (`--ink-faint`, 1px, 6px pitch). This is the technical-drawing signature for naval sections, wing spars and lens elements. No gradients, except a single linear wash for depth of water or intensity of light, and then ≤ 2 stops.

**Labels.** Leader lines 1px `--ink-faint` with a 2px dot at the anchor. Labels never overlap strokes: offset them, or give them a `--paper-2` halo (`paint-order: stroke; stroke: var(--paper-2); stroke-width: 4px`).

**Handles (touchable).** 10px radius circle, `--live` stroke 2px, `--card` fill. On hover/focus: `--live-wash` 18px halo and cursor `grab`/`grabbing`. Minimum hit target 32×32px (44×44 on touch). Keyboard: focusable, arrow keys nudge, Shift+arrow ×10.

**Readouts.** Mono tabular numbers in a small `--card` chip, top-right of the stage by default. Show units always (`GM = 0.42 m`). A verdict chip (`stable` / `capsizes`) uses `--sig-good`/`--sig-bad` text on its wash, never a filled red/green block.

**Controls** sit under the stage in one row of kit controls (`Slider`, `Segmented`, `Toggle`, `PlayPause`). Max 4 controls per figure. More than that means the figure is two figures.

**Density.** One idea per figure. If a figure needs a legend with more than 4 entries, simplify it.

## 4. Chess-specific
- Board: light squares `#efe6d6`, dark squares `#b9a284` (walnut book) or `#c9a98b` (rust book). Coordinates in Space Grotesk 10px inside the edge squares.
- Pieces: **our own SVG set** (flat, ink-outlined, 1.5px stroke), stored in `src/kit/engines/chess/pieces/`. Do not copy any website's piece set.
- Arrows: 6px wide, 70% opacity, `--accent` for the plan, `--ink-soft` for the alternative, `--sig-bad` for the refuted move. Highlighted squares use `--accent-wash` (target) and `--live-wash` (where you may move).

## 5. Covers & book identity
Each book has a cover plate: title, subtitle, a single line-art emblem in the book accent on paper, for example a hull section, an airfoil with streamlines, a lens with three rays, or a king-and-pawn diagram. The format is SVG, 3:4. Covers may be explored in Claude Design (see `03-motion.md` §7), and the exported SVG is committed to `public/books/<book>/cover.svg`.

## 6. Accessibility
- Text contrast ≥ 4.5:1; strokes that carry meaning ≥ 3:1 against the stage.
- Never encode meaning by colour alone. Pair it with shape, dash pattern or a label.
- Every figure has an `aria-label` summary and a visually hidden live region announcing readout changes (debounced 400ms).
- All interactions work by keyboard.
