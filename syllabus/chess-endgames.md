# The Endgame Atlas — chess endings you can touch

> Book `chess-endgames` · shelf *Chess* · accent `#78350f` walnut
> **Audience:** players who know the rules, roughly 800–1800 rating. No prior endgame study needed.
> **Promise:** win the won endings and save the drawn ones, because you understand the geometry behind them, not because you memorised positions.
> **Engines:** `ChessBoard` (kit; our own SVG pieces, arrows, square highlights, drag-to-move), `lib/chess` (legality via `chess.js`, FEN/PGN), **small tablebases** computed by retrograde analysis for KPK, KQK and KRK (in a Web Worker or precomputed at build time). Larger endings use **authored lines** checked for legality, with results cited from the canon.
> **No network at read time:** no online tablebase or engine calls.

**Source canon**
- Dvoretsky — *Dvoretsky's Endgame Manual* (5th ed.)
- de la Villa — *100 Endgames You Must Know* (5th ed.)
- Silman — *Silman's Complete Endgame Course*
- Capablanca — *Chess Fundamentals* (public domain)
- Müller & Lamprecht — *Fundamental Chess Endings*
- Averbakh — *Comprehensive Chess Endings* (reference)

**Interaction conventions**
- *Play it out:* the reader moves for one side and the tablebase defends perfectly, showing the result (win in N / draw) after each move.
- *Find the move:* the board highlights the candidate squares after a wrong try, explains *why* it fails, and lets you retry.
- *Geometry overlays* (key squares, the square of the pawn, opposition lines) are SVG layers you toggle.

---

## Part I — Kings and pawns

### Ch. 1 — Basic mates
- [ ] K+Q vs K: the box method; stalemate traps.
  - 🎬 `MateBox`: the defending king's "box" is drawn and shrinks with each good move. Play against perfect defence. **Aha:** checkmate is squeezing a rectangle, and stalemate is squeezing too hard.
- [ ] K+R vs K: the opposition with the rook.
  - 🎬 `RookLadder`: same box idea with a rook. Your king must come and help. **Aha:** the rook cuts, and the king pushes.

### Ch. 2 — King & pawn ⭐ *(pilot chapter, P4)*
- [ ] The rule of the square.
  - 🎬 ⭐ `RuleOfTheSquare`: drag the pawn and the defending king, and the pawn's square redraws. Step inside it and the verdict flips to "catches". **Aha:** one glance replaces counting.
- [ ] Opposition: direct, distant, diagonal.
  - 🎬 `OppositionTrainer`: kings face off, with your move or theirs. The tablebase marks every king move win/draw. **Aha:** in K+P vs K, *whoever has to move often loses*.
- [ ] Key squares: get your king to them and the pawn queens.
  - 🎬 `KeySquares`: place a pawn anywhere and its key squares light up (accent wash). Rook pawn exceptions are flagged. **Aha:** the target is a square for the king, not for the pawn.
- [ ] Rook-pawn draws.

### Ch. 3 — Triangulation & corresponding squares
- [ ] Losing a tempo with the king; corresponding squares.
  - 🎬 `Triangulation`: animate the king's three-move triangle against the defender's two-move shuffle. **Aha:** you can't pass a move in chess, but a king can *spend* one.
  - 🎬 `CorrespondingSquares`: hover a square for your king to see the matching defender square. **Aha:** some endings are a dance with fixed partners.

### Ch. 4 — Pawn races & breakthroughs
- [ ] Outside passed pawn; protected passed pawn; the classic three-vs-three breakthrough.
  - 🎞️ `Breakthrough`: step through the b5! sacrifice line with arrows. Try the alternatives and see them fail. **Aha:** sacrificing two pawns to queen the third.

## Part II — Rook endings
*(Authored lines; results cited from Dvoretsky / de la Villa.)*

### Ch. 5 — Lucena & Philidor
- [ ] Lucena position: "building a bridge".
  - 🎞️ `LucenaBridge`: a stepper. The rook goes to the 4th rank, the king steps out, and the rook blocks the checks. **Aha:** the winning idea is shelter, not attack.
- [ ] Philidor position: third-rank defence, then checks from behind.
  - 🎬 `PhilidorDefence`: the defending rook's "safe rank" is highlighted. Leave it and see why that loses. **Aha:** passive defence loses and the third rank holds.

### Ch. 6 — Active rooks
- [ ] Rook behind passed pawns (Tarrasch); cutting off the king; Vančura position (overview).
  - 🎬 `RookBehindPawn`: compare the rook in front of a passed pawn with the rook behind it, showing mobility counts as the pawn advances. **Aha:** a rook behind a passed pawn gains scope as the pawn advances; one in front loses it.

## Part III — Minor pieces & queens

### Ch. 7 — Bishops & knights
- [ ] Wrong-coloured bishop + rook pawn; good vs bad bishop; knight vs passed pawn.
  - 🎬 `WrongBishop`: the queening square is the wrong colour, so the defending king sits in the corner and nobody can evict it. **Aha:** an extra bishop and pawn can still be a draw.
- [ ] K+B+N vs K: the W-manoeuvre (deep layer).
  - 🎞️ `BNMate`: the knight's W path stepper. **Aha:** a 30-move mate is a 3-shape plan.

### Ch. 8 — Queen vs pawn
- [ ] Queen vs pawn on the 7th (attacking king far away): centre/knight pawns win, rook/bishop pawns draw by stalemate tricks — unless the attacking king is close enough.
  - 🎬 `QueenVsPawn`: place the 7th-rank pawn on any file and the board explains the result. **Aha:** stalemate is the defender's best friend.

## Part IV — Thinking in endings

### Ch. 9 — Principles
- [ ] Activate the king; create a passed pawn; the principle of two weaknesses; "do not hurry"; trade pieces, not pawns, when ahead.
  - 🎞️ `PrinciplesInAGame`: a classic annotated ending (public-domain game). Each move is tagged with the principle it shows. **Aha:** the textbook ideas appear, in order, in real games.

## Appendices
- Tablebase notes (what "win in N" means; the 50-move rule) · Exercise set (Find the move ×30) · Glossary
