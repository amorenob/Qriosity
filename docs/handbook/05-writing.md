# 05 — Writing

## Voice
- **A patient expert talking to a curious adult.** Explain the subject without simplifying it into something false.
- Second person, present tense: "Heel the hull. Watch B slide outward."
- Short paragraphs (2–4 sentences). One idea per step.
- Give the concrete case before the general rule. Show the boat before you introduce GM.
- Name the misconception when there is a famous one, then dismantle it. Examples: the equal-transit lift myth, "heavy keel = stable" as the whole story, "always push passed pawns".
- No hype ("mind-blowing", "simply"), no filler ("In this chapter we will…"), no emoji in prose.

## The step pattern
Each step's prose should **point at the figure**:
1. *Look* — what to notice in the current state ("B has moved to B₁").
2. *Why* — the mechanism in one or two sentences.
3. *Try* (optional) — one invitation to manipulate ("Push the heel past 40° and watch GZ turn negative").

## Predict → Test → Reveal
Borrowed from *Every Joule* because it works. Each chapter has at least one `<Predict>`:
- Ask a question with 2–4 concrete options *before* the reader has the answer.
- The reader must choose before the reveal unlocks.
- The reveal explains **why**, then sends them to the figure to verify.

## Depth layers
- `intuition`: no equations. Every claim is still exact, just qualitative.
- `mechanics`: equations (KaTeX), units, one worked example with numbers that match the figure.
- `deep`: derivations, limits of the model, historical notes, pointers to papers or standards.

## Accuracy
- Every chapter lists the sources it actually used in its frontmatter. Use canonical textbooks first (see each syllabus), then standards, then peer-reviewed papers. Wikipedia isn't a source, but it's fine for finding one.
- Numbers in prose must match the figure at the corresponding step.
- Simplifications are stated where they're used.
- Engineering books (naval, flight) carry the kit `<Disclaimer kind="engineering" />` in the opening: educational, not a substitute for design standards, class rules or certified analysis.
- Chess: every concrete line is checked with the move-legality library. Evaluations for ≤ 3-piece endings come from the tablebase. Others cite the source book, and the claimed result must match it.
- `verified: true` is set by a human maintainer after review, never by the author.

## Glossary
Define a term once in the book's `glossary.yaml` (term, short definition ≤ 30 words, optional `see:`). Wrap first uses in each chapter with `<Term>`. Don't redefine terms inline.

## Titles
- Chapter titles are plain nouns ("Initial stability"), not puns.
- The opening `promise` is one sentence stating what the reader will be able to *see or do* afterwards.

## Length
- A spread: 2–6 steps, about 80–250 words each.
- A chapter: 2,000–4,500 words at `mechanics` depth.
