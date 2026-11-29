# AGENTS.md — start here

You are joining **Folio** (working name), a library of interactive books. Each book explains one subject — optics, image processing, naval architecture, flight, chess endgames… — as a sequence of **spreads**: the idea is written on the right, a calm, precise, manipulable figure lives on the left, and the paragraph you are reading drives what the figure shows.

This file is the contract for every contributor, human or agent. Read it fully before touching anything.

## 1. Read in this order (≈20 min)

1. [`docs/handbook/01-book-anatomy.md`](docs/handbook/01-book-anatomy.md) — library → book → chapter → spread → step; file layout; frontmatter.
2. [`docs/handbook/02-visual-style.md`](docs/handbook/02-visual-style.md) — tokens, type, color, figure drawing rules.
3. [`docs/handbook/03-motion.md`](docs/handbook/03-motion.md) — when and how things move. **Most rejections come from here.**
4. [`docs/handbook/04-figures.md`](docs/handbook/04-figures.md) — how to build a figure island with the kit.
5. [`docs/handbook/05-writing.md`](docs/handbook/05-writing.md) — voice, depth layers, accuracy, sources.
6. [`docs/handbook/06-workflow.md`](docs/handbook/06-workflow.md) — claim → build → verify → PR; definition of done.
7. The syllabus of your book in [`syllabus/`](syllabus/README.md).

Design rationale lives in [`docs/superpowers/specs/2026-11-28-interactive-library-design.md`](docs/superpowers/specs/2026-11-28-interactive-library-design.md).

## 2. The ten rules

1. **One chapter per PR.** Claim it first (see workflow). Never edit another claimed chapter.
2. **Use the kit.** Layout, controls, captions, callouts, motion helpers come from `src/kit/`. If the kit lacks something, open a separate `kit:` PR — don't fork a local copy.
3. **The figure teaches; motion encodes change.** If an animation doesn't show a change of state the text is talking about, delete it.
4. **One moving thing at a time.** No idle loops, no parallax, no scroll-jacking, no autoplay video.
5. **2D first.** SVG or Canvas 2D. WebGL/three.js only with an approved `kit:` exception for a chapter where depth *is* the concept.
6. **Respect `prefers-reduced-motion`.** Every figure must be fully usable with motion off.
7. **Be right.** Every chapter lists sources; every number in a figure comes from a stated model; simplifications are named in the text ("this is potential flow — no viscosity, so no stall").
8. **Pure logic is tested.** Math, physics and chess rules go in `src/lib/<domain>/` with Vitest tests. Components only render.
9. **No network at read time.** Data is authored or precomputed at build time.
10. **`npm run build && npm test` green** before you ask for review. Build is the type-check.

## 3. Commands

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static build to dist/ — also the type-check
npm test         # Vitest — src/lib/** only
npm run preview  # serve dist/
```

## 4. Repo map

```
AGENTS.md                 ← you are here
docs/handbook/            ← how we build (style, motion, figures, writing, workflow, templates)
docs/superpowers/         ← design specs & implementation plans
syllabus/                 ← WHAT to build: one file per book, chapters + figure specs
src/kit/                  ← shared book kit (maintainer-owned; change via kit: PRs)
src/lib/<domain>/         ← pure TS logic + tests (optics, hydro, aero, chess, image…)
src/figures/<book>/       ← React figure islands for that book
src/content/books/<book>/ ← book.yaml, glossary.yaml, chapters/*.mdx
src/pages/                ← routes (dynamic; you rarely touch these)
design/<book>/            ← optional Claude Design handoff bundles (read-only, never shipped)
cvexps/                   ← original VisionLab design bundle (read-only, never shipped)
```

> **Transition note:** until roadmap phases P1–P3 land, the live code still uses the VisionLab layout (`src/components/article/*`, `src/components/interactive/*`, per-pillar collections). See `CLAUDE.md` for the current state. New work targets the structure above.

## 5. When you are unsure

Prefer the smaller, calmer, more correct option. Write the question in your PR description under **Open questions** rather than guessing silently.
