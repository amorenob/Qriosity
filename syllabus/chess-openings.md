# Opening Ideas — understanding chess openings

> Book `chess-openings` · shelf *Chess* · accent `#9a3412` rust
> **Audience:** players who know the rules and want to stop losing in the first 15 moves, roughly 600–1600 rating.
> **Promise:** look at any opening position and know what both sides want, using ideas and pawn structures instead of memorised move lists.
> **Engines:** `ChessBoard` (shared with *The Endgame Atlas*), `lib/chess` (`chess.js` legality), `OpeningTree` (a navigable move tree built from authored PGN), attack/control maps computed from the position. Optional build-time statistics from the **Lichess open database (CC0)**: precomputed, sampled, and cited with date.
> **No engine evaluations at read time.** Assessments are authored, cited from the canon, and kept qualitative.

**Source canon**
- de Firmian — *Modern Chess Openings* (15th ed.)
- van der Sterren — *Fundamental Chess Openings*
- Chernev — *Logical Chess: Move by Move*
- Hellsten — *Mastering Opening Strategy*
- Soltis — *Pawn Structure Chess*
- Capablanca — *Chess Fundamentals* (public domain)
- ECO classification (names and codes)

---

## Part I — Principles

### Ch. 1 — What the opening is for ⭐ *(pilot chapter, P4)*
- [ ] Centre, development, king safety, tempo; don't move a piece twice; don't bring the queen out early.
  - 🎬 ⭐ `ControlMap`: play moves freely. Every square is shaded by how many white vs black pieces attack it (`--sig-pos/neg`), with a development counter and a king-safety meter. **Aha:** good opening moves visibly grab the centre squares and the map tilts your way.
- [ ] Famous early disasters, and which principle each breaks: Fool's mate, Scholar's mate, Légal's mate.
  - 🎞️ `PrincipleViolations`: stepper through each miniature, with the broken principle labelled at the losing move.

### Ch. 2 — Pawn structures are the map
- [ ] Open, closed, semi-open; isolated queen's pawn (IQP); Carlsbad; hanging pawns; Maróczy bind; the Sicilian structure.
  - 🎬 `StructureExplorer`: pick a structure. The pieces fade and only pawns remain, with plans drawn as arrows (minority attack, kingside storm, d4–d5 break). **Aha:** the pawns tell you the plan before any piece moves.

### Ch. 3 — Time, space & material
- [ ] Gambits; the value of tempo; when grabbing material is wrong.
  - 🎬 `TempoLedger`: a running balance of development tempi vs material through a gambit line, plotted together. **Aha:** a pawn is worth roughly three tempi in the opening, a rule of thumb you can watch play out.

## Part II — 1.e4

### Ch. 4 — Open games (1.e4 e5)
- [ ] Italian, Ruy Lopez, Scotch, Petroff; ideas: pressure on e5, the c3–d4 centre, the Spanish bishop.
  - 🧭 `OpeningTree`: a collapsible move tree. Click a node for the board, the idea in one line, and the typical structure it leads to. **Aha:** openings branch from a handful of ideas, not thousands of moves.

### Ch. 5 — Semi-open games
- [ ] Sicilian (open Sicilian structure, the half-open c-file), French (the e5 chain and the c5/f6 breaks), Caro-Kann (solid bishop outside the chain).
  - 🎬 `PawnChainBreaks`: a pawn chain with its base and head marked. Try each break and see which one works. **Aha:** attack the chain at its base.

## Part III — 1.d4 and others

### Ch. 6 — Queen's pawn games
- [ ] Queen's Gambit (Accepted/Declined), Slav, London; the Carlsbad minority attack.

### Ch. 7 — Indian defences
- [ ] Hypermodern idea: control the centre from afar. King's Indian, Nimzo-Indian, Grünfeld.
  - 🎬 `HypermodernControl`: the control map for classical vs hypermodern setups, side by side. **Aha:** you can control the centre without occupying it.

### Ch. 8 — Flank openings
- [ ] English, Réti; transpositions.
  - 🧭 `TranspositionGraph`: the same position reached by different move orders, drawn as a graph. **Aha:** names describe positions, not move orders.

## Part IV — Making it yours

### Ch. 9 — Traps and how to avoid them
- [ ] Common traps per opening, and the principle that defuses each one.

### Ch. 10 — Building a repertoire
- [ ] Choosing by structure and temperament; depth vs breadth; studying model games.
  - 🎬 `RepertoireBuilder`: pick a reply to each main move and build your tree (saved in localStorage, exportable PGN). **Aha:** a repertoire is a small tree you understand, not a big one you memorise.

## Appendices
- ECO codes and names index · Model games (public domain) · Glossary
