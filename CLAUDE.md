# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Start with [`AGENTS.md`](AGENTS.md).** It is the contributor contract for every agent: the handbook reading order (`docs/handbook/01–06`), the ten rules, and the repo map. This file adds Claude-specific notes and describes the **current** state of the code, which is mid-transition.

## What this project is becoming

VisionLab (a computer-vision knowledge base) is being turned into **Folio** (working name), a library of interactive books: CV shelf, *Why Boats Float*, *How Things Fly*, *The Endgame Atlas*, *Opening Ideas*. Each chapter is a sequence of spreads: a sticky figure on the left, prose on the right, and the active paragraph drives the figure. Design: [`docs/superpowers/specs/2026-11-28-interactive-library-design.md`](docs/superpowers/specs/2026-11-28-interactive-library-design.md). Roadmap phases P0–P6 are in §6 there.

**What to build next:** [`syllabus/`](syllabus/README.md), one syllabus per book with figure specs (*shows · manipulate · aha*). The original CV roadmap now lives in `syllabus/vision/` (it was `todo/`).

## Commands

```bash
npm run dev      # dev server at http://localhost:4321
npm run build    # static build to dist/ (also the only typecheck — esbuild + Astro)
npm run preview  # serve the built dist/
```

No test runner yet. Vitest for `src/lib/**` arrives in roadmap P1. `npm run build` statically renders every route, so server-side errors, bad `getCollection` calls and content-schema violations surface there.

## Two reference trees (read-only, never shipped)

- **`cvexps/`**: the original VisionLab Claude Design handoff bundle (`cvexps/project/*.jsx`, `styles.css`, design doc in `uploads/`). It is the source of truth for the existing visuals. Don't modify it. `tsconfig.json` excludes it.
- **`design/<book>/`** (future): Claude Design bundles for book covers and motion studies. Port their values into kit tokens; never import them.

## Current architecture (until P1–P3 land)

**Stack.** Astro 5 + React 18 islands + Tailwind v4, static output.

**Islands vs static.** Interactive pieces are React `.tsx` components hydrated with `client:visible`; everything else is static `.astro`. Each shipped chapter is **one article island** in `src/components/article/Article*.tsx` (prose + depth toggle + TOC + glossary in TSX), embedding widgets from `src/components/interactive/*.tsx`. 20 chapters are live (Foundations 10, Deep Learning 10), with 37 widgets. This monolith-per-chapter pattern is **legacy**. New chapters use MDX + `<Spread>/<Step>` + figure islands (`docs/handbook/01`, `04`) once the kit exists (P1).

**Styling.** Tokens are CSS custom properties in `src/styles/global.css` (imported once via `BaseLayout`), with the warm paper + Iris accent and grain baked in. Tailwind v4 via `@tailwindcss/vite`; `@theme` registers `font-serif/sans/mono`. Most chrome uses inline styles carrying the prototype's exact px values. Pseudo-elements, keyframes, `.grain`, the glossary popover and `.prose` live as raw CSS in `global.css`. The library-wide visual and motion rules are in `docs/handbook/02-visual-style.md` and `03-motion.md`. Follow them for any new work.

**Data.** `src/data/*.ts`: typed modules (`PILLARS`, `EXPERIMENTS`, `PARETO`, `GLOSSARY`).

**Content collections.** `src/content.config.ts` defines six per-pillar collections sharing one Zod `articleSchema` (`depths`, `interactive`, `draft`, `order`). Draft stubs show as muted "planned" cards on pillar landing pages. Live chapters render their **island**, not the markdown. Collections don't auto-generate routes. P2 replaces this with `books` + `chapters` collections and dynamic routes, with redirects from the old URLs.

**Routing.** File-based under `src/pages/`. Home variants `/`, `/layouts-index`, `/layouts-showcase` drive `components/home/Home.astro`. Pillar landings use `components/layout/PillarLanding.astro`. `TopNav` computes its active link from `Astro.url.pathname`.

## Working rules for Claude sessions here

- Follow `docs/handbook/06-workflow.md`: one chapter per branch/PR, claim before you build, kit changes in separate `kit:` PRs.
- Don't restructure legacy chapters ad hoc. Migration to the new format is roadmap P3, done chapter by chapter.
- Before shipping, run `npm run build` (and `npm test` once it exists). Check 1280/900/360px widths and reduced motion. Playwright MCP is available in some sessions for screenshots.
