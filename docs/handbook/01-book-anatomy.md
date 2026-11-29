# 01 — Book anatomy

## The hierarchy

```
Library  /                         shelves of books
 └ Book  /<book>/                  cover · promise · TOC · glossary · sources
    └ Part                         grouping heading only
       └ Chapter /<book>/<chapter>/
          ├ Opening plate          number, title, one-sentence promise, hero figure, depth toggle
          ├ Spread × 3–8           2–6 steps (left) + one figure (right)
          ├ Interlude (optional)   full-width text, no figure (history, a derivation)
          ├ Try it                 Predict → Test → Reveal exercise
          ├ Remember               3–5 bullet takeaways
          ├ Sources                books/papers/standards actually used
          └ Next                   link to the next chapter
```

A **chapter** is 15–30 minutes of reading. If it grows past 8 spreads, split it.

A **spread** answers one question ("why does a wide boat resist heeling?"). One figure per spread. The figure may be reused across spreads with different state.

A **step** is 1–3 short paragraphs plus the state the figure should show while you read them.

## Page layout

```
Desktop ≥1100px
┌──────────────────────────────────────────────── 1200px max ┐
│ Book · Part II · Ch. 4                    Depth ○ ● ○      │
├────────────────────────────┬───────────────────────────────┤
│  Step 1 ¶¶                 │                               │
│                            │   FIGURE (sticky, 7fr)        │
│  Step 2 ¶¶  ← active       │   top: 86px                   │
│                            │   height: calc(100vh - 110px) │
│  Step 3 ¶¶     (5fr,       │   Fig. 4.2 — caption          │
│                 ≤ 36rem)   │               ↺ Follow text   │
└────────────────────────────┴───────────────────────────────┘

Tablet 760–1099px: same, 1fr / 1fr, figure controls may wrap below the stage.

Phone <760px
┌──────────────────────┐
│ FIGURE sticky 44vh   │  ▾ collapse to 64px strip
├──────────────────────┤
│ Step text            │
└──────────────────────┘
```

Text left, figure right is fixed library-wide. Do not mirror it per chapter.

## Files

```
src/content/books/<book>/
  book.yaml
  glossary.yaml
  chapters/
    01-why-things-float.mdx
    02-describing-a-hull.mdx
src/figures/<book>/
  DisplacementTank.tsx
  MetacentreLab.tsx
src/lib/<domain>/
  hydrostatics.ts
  hydrostatics.test.ts
public/books/<book>/
  cover.svg            (or .webp ≤ 200 KB)
  trailer.mp4          (optional, ≤ 6 MB, with poster.webp)
```

Chapter filenames start with a two-digit order. The route slug is the filename without the prefix (`01-why-things-float.mdx` → `/naval-architecture/why-things-float/`). **Slugs never change after publishing.** If one has to change, add a redirect.

## `book.yaml`

```yaml
id: naval-architecture
title: Why Boats Float
subtitle: Naval architecture from first principles
shelf: engineering            # vision | engineering | chess | …
accent: "#1e3a8a"
promise: >
  Read a lines plan, predict whether a hull will stand up, and know why a
  longer boat goes faster — by playing with the hull yourself.
maintainer: owner             # GitHub handle of the accuracy reviewer
status: planned               # planned | building | published
parts:
  - { n: 1, title: Floating }
  - { n: 2, title: Standing up }
  - { n: 3, title: Moving }
  - { n: 4, title: Designing }
sources:
  - Rawson & Tupper, Basic Ship Theory, 5th ed.
```

## Chapter frontmatter

```yaml
---
title: Initial stability
part: 2
order: 4
summary: Why a boat comes back upright — centre of buoyancy, metacentre and GM.
readingTime: 20 min
depths: [intuition, mechanics]   # which <Depth> layers exist
status: draft                    # planned | draft | review | published
figures: [MetacentreLab, InclineExperiment]
sources:
  - "Rawson & Tupper, Basic Ship Theory, ch. 4"
  - "Biran & López-Pulido, Ship Hydrostatics and Stability, ch. 2"
verified: false                  # set to true only by a human maintainer
---
```

`planned` chapters show as muted cards on the book TOC. `draft` and `review` chapters build but are hidden from the TOC unless the dev flag is on. `published` chapters are linked.

## Chapter body (MDX)

```mdx
import { Opening, Spread, Step, Figure, Depth, Term, Callout, Predict, Remember, Sources } from '@kit';
import MetacentreLab from '@figures/naval-architecture/MetacentreLab';

<Opening promise="A boat stands up because its buoyancy moves, not because it is heavy at the bottom.">
  <MetacentreLab client:visible spread="hero" initial={{ heel: 12 }} />
</Opening>

<Spread id="metacentre">
  <Figure slot="figure" n="4.1" caption="A box-shaped hull heeled by θ. B moves to B₁; the vertical through B₁ meets the centreline at M.">
    <MetacentreLab client:visible spread="metacentre" />
  </Figure>

  <Step id="upright" state={{ heel: 0, show: ["G", "B"] }}>
    Upright, the weight acts down through **G** and buoyancy acts up through **B**, both on the centreline …
  </Step>

  <Step id="heel" state={{ heel: 15, show: ["G", "B", "B1"] }}>
    Heel the hull. The submerged wedge on one side grows and the other shrinks, so the <Term>centre of buoyancy</Term> slides sideways …
    <Depth level="mechanics">
      $$ BM = \frac{I_T}{\nabla} $$
    </Depth>
  </Step>
</Spread>

<Predict question="Double the beam of a box hull, keep length and draft. What happens to BM?" options={["×2", "×4", "×8"]} answer="×4">
  $I_T = LB^3/12$ grows with beam cubed, $\nabla = LBT$ grows with beam, so $BM = B^2/12T$ grows with beam squared: ×4. Drag the beam slider to check.
</Predict>

<Remember>
- Stability comes from B *moving* when the hull heels.
- GM = KB + BM − KG; positive GM means it comes back upright.
</Remember>

<Sources />
```

(The prediction text above is an example of layout only. Verify every claim you write.)

## Depth layers

`<Depth level="mechanics">…</Depth>` blocks are hidden or shown by the toggle in the chapter header (`intuition` · `mechanics` · `deep`). `intuition` text is never wrapped, so it is always visible. Rules:
- The chapter must read completely at `intuition`, with no dangling references.
- `mechanics` adds equations and worked numbers.
- `deep` adds derivations, edge cases and paper-level detail.
- The figure is the same at all depths. It may reveal extra readouts at higher depths via `useDepth()`.
