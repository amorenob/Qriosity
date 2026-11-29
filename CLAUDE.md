# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Start with [`AGENTS.md`](AGENTS.md).** It is the contributor contract for every agent: the handbook reading order (`docs/handbook/01–06`), the ten rules, and the repo map. This file adds Claude-specific notes and describes the architecture.

## What this project is

**Qriosity** is a library of interactive books across three shelves: **VisionLab** (computer vision), **Engineering** (*Why Boats Float*, *How Things Fly*), and **Chess** (*The Endgame Atlas*, *Opening Ideas*). Each chapter is a sequence of spreads: prose on the left (`5fr`), a calm, sticky, manipulable figure on the right (`7fr`), and the active paragraph drives what the figure shows. Design rationale: [`docs/superpowers/specs/2026-11-28-interactive-library-design.md`](docs/superpowers/specs/2026-11-28-interactive-library-design.md).

**What to build next:** [`syllabus/`](syllabus/README.md), one syllabus per book with figure specs (*shows · manipulate · aha*).

## Commands

```bash
npm run dev      # dev server at http://localhost:4321
npm run build    # static build to dist/ (also the typecheck — esbuild + Astro)
npm test         # Vitest unit tests under src/lib/**
npm run preview  # serve the built dist/
```

`npm run build` statically renders every route, so server-side errors, bad `getCollection` calls, MDX issues, and content-schema violations surface there.

## Two reference trees (read-only, never shipped)

- **`cvexps/`**: the original VisionLab Claude Design handoff bundle (`cvexps/project/*.jsx`, `styles.css`, design doc in `uploads/`). Keep it read-only; never modify or import it. `tsconfig.json` excludes it.
- **`design/<book>/`** (optional): Claude Design bundles for book covers and motion studies. Port their values into kit tokens; never import them.

## Current architecture

**Stack.** Astro 5 + React 18 islands + Tailwind v4 + KaTeX (`remark-math` / `rehype-katex`), static output (`dist/`), Vitest for pure logic tests.

**Book kit (`src/kit/`).** Split into two entrypoints:
- `@kit` (`src/kit/index.ts`): client-safe React primitives (`useSpreadStep`, `useDepth`, `Stage2D`, `PlotKit`, `Slider`, `Knob`, `Toggle`, `Segmented`, `DragHandle`, `Readout`, `PlayPause`, `FollowPill`, `ControlsRow`, motion hooks `useTween`, `useSimLoop`, `useVisible`, `useReducedMotion`, `readTokens`).
- `@kit/astro` (`src/kit/astro.ts`): static Astro layout and prose components (`LibraryLayout`, `ChapterLayout`, `Opening`, `Spread`, `Step`, `Figure`, `Depth`, `Term`, `Callout`, `Margin`, `Predict`, `Remember`, `Sources`, `Disclaimer`, `Interlude`).

**Content collections (`src/content.config.ts`).** Two collections under `src/content/books/<book>/`:
- `books`: `*/book.yaml` (id, title, subtitle, shelf, accent, promise, status, parts, sources).
- `chapters`: `*/chapters/*.mdx` (`NN-slug.mdx`; order, part, title, summary, depths, status, figures, sources, verified).
- Per-book glossaries live at `src/content/books/<book>/glossary.yaml`, loaded at build time by `src/kit/prose/glossary.ts` for `<Term>` popovers.

**Figures & pure logic.**
- Pure math, physics, signal processing, and ML logic live in `src/lib/<domain>/` with Vitest tests (`*.test.ts`).
- Interactive figure islands live in `src/figures/<book>/*.tsx`, hydrated with `client:visible`, synced to spreads via `useSpreadStep`.
- Depth levels (`intuition` / `mechanics` / `deep`) are cumulative via `html[data-depth]` CSS, persisted in `localStorage` (`qriosity:depth`), and restored inline in `<head>` before first paint.

**Routing (`src/pages/`).**
- `/` (`src/pages/index.astro`): Library home (shelves → book covers).
- `/[book]/` (`src/pages/[book]/index.astro`): Book cover, promise, parts, and chapter TOC (published chapters linked, planned chapters muted).
- `/[book]/[chapter]` (`src/pages/[book]/[chapter].astro`): Published chapters rendered through `ChapterLayout` with computed prev/next links.
- `/experiments` (`src/pages/experiments/index.astro`): VisionLab reproducible experiment log with `ParetoFigure`.
- Legacy VisionLab URLs (`/foundations/*`, `/deep-learning/*`, `/architectures`, `/tasks`, `/deploy`, `/hardware`, `/layouts-index`, `/layouts-showcase`) redirect via `astro.config.mjs`.

**Styling.** Tokens live in `src/styles/global.css` and `src/kit/kit.css` (warm paper + per-book `--accent` via `<body data-book="...">`, film grain, KaTeX styles, motion duration/easing tokens, `prefers-reduced-motion`). Follow `docs/handbook/02-visual-style.md` and `03-motion.md`.

## Working rules for Claude sessions here

- Follow `docs/handbook/06-workflow.md`: one chapter per branch/PR, claim before you build, kit changes in separate `kit:` PRs.
- Keep pure domain logic in `src/lib/<domain>/` with Vitest tests; keep React components focused on rendering.
- Before shipping, run `npm run build && npm test`. Check 1280/900/360px widths and `prefers-reduced-motion`.
