# Interactive Library — design

*Status: draft for approval · 2026-11-28*

## 1. Intent

VisionLab began as a computer-vision knowledge base: 20 shipped chapters, 37 hand-built widgets, a warm-paper editorial look. The owner wants to turn it into a **library of interactive books** — calm, beautiful, textbook-grade explanations where **the idea is told on the right and shown/manipulated on the left** — and open it up so **other people's agents can pick up a book or a chapter and build it** from written guidelines, contributing through GitHub.

Inspiration: *Every Joule* (iamtechartist.com) for the "a book whose diagrams come alive" concept and its *predict → test → prove* rhythm — **without** its weight (no always-on 3D, no animation for its own sake). The *LiveBook* idea (note.com/genaird) for "a book is a workspace, not a frozen object" — realised here as every book also being exportable as an agent-readable pack.

**Success looks like:** a reader opens any book, and within one spread understands something they couldn't get from a static figure; a new contributor agent reads `AGENTS.md`, claims a chapter, and opens a PR that looks and moves like the rest of the library without the owner re-explaining anything.

## 2. Goals · non-goals · anti-goals

**Goals**
- One site, many books, shared visual and motion language; each book has its own accent and cover.
- A **book kit** (layout, spread/step engine, figure frame, controls, prose components, motion tokens) so chapters are authored in MDX + figure islands, not as 800-line monoliths.
- First shelf: **Computer Vision** (existing material, regrouped into books, incl. a new *Optics & Cameras*), **Naval Architecture**, **Flight (Aerospace)**, **Chess Endgames**, **Chess Openings**.
- A contributor handbook precise enough for an agent to work unsupervised: style, motion, figure authoring, writing voice, workflow, definition of done.
- Public GitHub repo, CI build, static deploy.

**Non-goals (v1)**
- User accounts, comments, progress sync, payments.
- Dark mode (tokens are structured so it can be added later).
- Translations (structure allows it; not built).
- Running a chess engine or CFD solver at full fidelity — figures use exact-but-simple models (potential flow, thin-airfoil theory, small tablebases) and say so.

**Anti-goals — the project fails if:**
- It becomes *Every Joule*-heavy: idle loops, parallax, scroll-jacking, 3D where 2D explains better, pages that need a GPU.
- Books drift into different looks because each contributor invented their own components.
- Figures are decorative: motion that doesn't encode a change of state.
- Content is confidently wrong (engineering and chess are checkable; errors destroy trust). Naval/aero content presenting itself as design authority rather than education.
- Existing VisionLab URLs break.

## 3. Constraints

- Stack stays **Astro 5 + React 18 islands + Tailwind v4, static output** (`npm run build` must statically render every route).
- `cvexps/` remains read-only design reference.
- Figures must work without WebGL; JS budget per figure ≈ 60 KB gzip; 60 fps on a mid laptop; `prefers-reduced-motion` respected.
- No network calls at read time (no external engines/APIs); data is authored or precomputed at build time.
- Contributors are agents of varying capability using their own Claude (or other) sessions; they may not have Playwright, the Claude Design app, or Claude Motion. The handbook must not depend on those.
- Claude Motion (beta since 2026-10-08, Team/Enterprise only) exports MP4 from chat; it cannot be embedded as live code. Claude Design's animation template exports video or HTML prototypes.

## 4. Approaches considered

### 4a. Site shape — **decided by owner: A, one library site**
- **A. One library** — CV becomes a shelf of books next to Naval, Flight, Chess. One kit, one repo, one deploy. ✅ chosen.
- B. Keep VisionLab as-is, new sibling site for the other books. Rejected: kit built twice; styles diverge.

### 4b. Reading format — **decided by owner: book style**
Two-page **spreads**: sticky figure on the left, prose on the right; the paragraph you're reading drives the figure's state; the reader can always grab the figure. No page-flip skeuomorphism. Existing editorial look (paper, Newsreader, ink) is kept — it already reads as a book.

### 4c. Chapter authoring model — *builder's call, proposed*
1. **MDX prose + `<Spread>/<Step>` + independent figure islands talking over a tiny step bus** ✅ recommended. Prose is plain MDX (writers, reviewers, translators can edit it); each figure is a small island; steps broadcast a JSON state the figure tweens to. Works with Astro's island model (islands can't share React state, so a DOM-event bus is the natural seam).
2. Whole chapter as one React island (today's `ArticleConvolution.tsx` pattern). Rejected for new work: prose locked in TSX, huge files, every chapter re-implements glossary/callouts, hard for many agents to share.
3. Third-party scrollytelling lib (Scrollama etc.). Rejected: our need is ~60 lines of IntersectionObserver; one less dependency for contributors to learn.

## 5. Decisions

### 5.1 Information architecture
```
Library (/)                      shelves → books
└─ Book (/<book>/)               cover, promise, parts & chapters TOC, glossary, sources
   └─ Part                       grouping only (no route)
      └─ Chapter (/<book>/<ch>/) opening plate → spreads → try-it → remember → sources → next
         └─ Spread               one figure + 2–6 steps
            └─ Step              a paragraph group + the figure state it shows
```

**Shelves and books (v1):**

| Shelf | Book id | Title (working) | Source material | Accent |
|---|---|---|---|---|
| Vision | `optics-cameras` | Optics & Cameras | new + parts of Foundations ch2 + Geometry ch1 | `#a16207` amber |
| Vision | `image-processing` | Seeing in Numbers — Image Processing | Foundations 01 (10 ch shipped) | `#4f46e5` iris |
| Vision | `deep-learning-vision` | Deep Learning for Vision | 02 (10 ch shipped) + 03 Architectures + 07 Generative | `#7e22ce` purple |
| Vision | `geometry-motion` | Geometry, 3D & Motion | 05 + 06 | `#be123c` rose |
| Vision | `vision-practice` | Vision in Practice | 04 Tasks + 08 Deploy + 09 Hardware | `#475569` slate |
| Engineering | `naval-architecture` | Why Boats Float | new | `#1e3a8a` navy |
| Engineering | `flight` | How Things Fly | new | `#0369a1` sky |
| Chess | `chess-endgames` | The Endgame Atlas | new | `#78350f` walnut |
| Chess | `chess-openings` | Opening Ideas | new | `#9a3412` rust |

The CV regrouping is a proposal (owner may adjust); book ids are stable once published.

**Routes:** `/<book>/` and `/<book>/<chapter>/`, generated dynamically from the `books`/`chapters` collections. Old routes (`/foundations/*`, `/deep-learning/*`, pillar landings) get `redirects` in `astro.config.mjs`. `/experiments` survives as a library-level page.

**Library name:** **Qriosity** (owner's choice, 2026-11-28; repo `qriosity`). The CV shelf keeps the name *VisionLab*. The name lives in one constant + the mark.

### 5.2 Spread engine (the core contract)
- `Spread.astro` renders a two-column grid: `figure` slot (sticky) left, steps right.
- `Step.astro` renders `<section data-step="id" data-spread="sid" data-state='{"heel":15}'>`.
- A single inline script (shipped once per page) observes steps with `IntersectionObserver` (active band ≈ middle 20% of viewport), records the active step in `window.__spreads[sid]`, and dispatches `CustomEvent('spread:step', {detail:{spread, step, state}})`.
- Figures call `useSpreadStep<S>(spreadId, initialState)` → `{ state, setState, following, refollow }`. On mount it reads `window.__spreads[sid]` (hydration may happen after the first event). When the reader manipulates the figure, `following=false`; a "↺ Follow text" pill appears; next step entry or pill click re-syncs.
- Steps change **which state** the figure shows; they never scrub positions continuously with scroll (no scroll-jacking). Process steppers may offer an explicit scrubber control.
- Responsive: ≥1100px figure 7fr / text 5fr; 760–1099px 1fr/1fr; <760px figure sticky on top at 44vh (collapsible to a 64px strip), text below.

### 5.3 Book kit (`src/kit/`)
Layouts (`LibraryLayout`, `BookLayout`, `ChapterLayout`), spread (`Spread`, `Step`, `useSpreadStep`), figure (`Figure` frame w/ caption + number, `Stage2D` SVG viewport, `PlotKit` axes/curves, controls: `Slider`, `Knob`, `Toggle`, `Segmented`, `DragHandle`, `Readout`, `PlayPause`), prose (`Opening`, `Callout`, `Margin`, `Predict`, `Depth`, `Term`, `Remember`, `Sources`), motion (`tokens.ts`, `useTween`, `useReducedMotion`, `useVisible`, `useSimLoop`). Domain-shared engines (`RayTracer2D`, `HullSection`, `AirfoilGeom`, `ChessBoard`) live in `src/kit/engines/` once two books need them, otherwise in the book's folder.

### 5.4 Content model
- `src/content/books/<book>/book.yaml` — id, title, subtitle, shelf, accent, cover, promise, parts[], maintainer, status, sources[].
- `src/content/books/<book>/chapters/<chapter>.mdx` — frontmatter: title, part, order, summary, readingTime, depths[], status (`planned|draft|review|published`), sources[], verified (human-only), figures[].
- Pure math/physics/chess logic in `src/lib/<domain>/*.ts`, unit-tested with **Vitest** (new dev dependency; the only tests in the repo).
- Math typeset at build time with `remark-math` + `rehype-katex` (no runtime JS).
- Glossary per book in `src/content/books/<book>/glossary.yaml`; `<Term>` reads it at build time.

### 5.5 Visual & motion language
Full spec in `docs/handbook/02-visual-style.md` and `03-motion.md`. Headline: technical-plate line art (ink strokes, one accent for the subject, teal `--live` reserved for things you can touch), motion tokens 120/240/420/700 ms, one moving thing at a time, no idle loops unless the concept is periodic (and then pausable, paused under reduced motion).

### 5.6 Claude Design / Claude Motion in the workflow
- **Claude Design**: optional studio for (a) book covers and identity, (b) motion studies of a figure's key transition. Handoff bundles go in `design/<book>/` (read-only, like `cvexps/`); the *values* (durations, easings, colors) are ported into kit tokens — the bundle never ships.
- **Claude Motion**: optional 20–40 s MP4 *trailers* per book/chapter for README, social and the book cover page (poster frame, muted, never autoplay with sound, never inside the reading flow). Team/Enterprise only, so never a requirement.
- Inside the site, all motion is code using kit tokens.

### 5.7 Collaboration model
- GitHub repo is the coordination surface. Each syllabus chapter becomes an Issue (`book:<id>`, `type:chapter`, `status:open|claimed|in-review`). Claim by commenting + self-assigning; one claimant per chapter; claims expire after 14 days without a draft PR.
- Branch `book/<book>/<chapter>`; one chapter per PR; kit changes go in separate `kit:` PRs reviewed by the owner.
- Definition of done and PR checklist in `docs/handbook/06-workflow.md`.
- Each book has a maintainer (default: owner) in `book.yaml` who reviews accuracy; `verified: true` set only by a human.
- **Agent pack (LiveBook idea):** the build emits `/<book>/llms.txt` + plain-markdown chapters so a reader can load a book into a Claude Project. Phase 6.

## 6. Roadmap — measured phases (each ends with an exit check)

| Phase | Scope | Exit check |
|---|---|---|
| **P0 Repo** | `git init`, push to owner's GitHub, GitHub Actions: `npm ci && npm run build && npm test`, self-hosted static build (dist/ served by Caddy or nginx); domain TBD; LICENSE; issue/PR templates | CI green on `main` |
| **P1 Kit** | `src/kit/` (5.3), motion + book-accent tokens, KaTeX, Vitest, `useSpreadStep`; port **one** chapter (`image-formation`) to the spread format as the reference chapter | reference chapter renders desktop/tablet/mobile + reduced-motion; build green |
| **P2 IA** | books/chapters collections, library home (shelves), book cover/TOC page, dynamic chapter routes, redirects, new TopNav | every old URL redirects; every `planned` chapter shows on its book TOC |
| **P3 Migrate CV** | move 20 shipped chapters + `syllabus/vision` into the 5 vision books (one PR per chapter, parallelisable) | all 20 chapters live under new routes, old article islands deleted |
| **P4 Pilots** | one flagship chapter each: Naval ch4 *Initial stability*, Flight ch3 *How a wing makes lift*, Endgames ch2 *King & pawn*, Optics ch3 *Thin lenses*, Openings ch1 *Principles* | each pilot passes the handbook DoD; kit gaps found are fixed in `kit:` PRs |
| **P5 Open up** | seed Issues from every syllabus chapter, CONTRIBUTING/AGENTS final pass, `good first chapter` labels | an outside agent ships a chapter with no owner hand-holding |
| **P6 Grow** | fill books; agent packs (`llms.txt`); optional trailers | ongoing |

## 7. Left to the builder
- Exact kit component APIs beyond the contracts above.
- Chessboard rendering details and an **original** piece set (draw our own SVGs, or a public-domain set; not a copy of any site's set).
- Precomputation strategy for small tablebases (KPK/KQK/KRK in a Web Worker or at build time).
- Cover art per book.

## 8. Open for the owner
- GitHub repo name/URL and visibility; how this machine authenticates (`gh` is not installed; the GitHub connector failed to connect).
- Licenses (proposal: code MIT, prose + figures CC BY 4.0).

