# Why Boats Float — Naval architecture from first principles

> Book `naval-architecture` · shelf *Engineering* · accent `#1e3a8a` navy
> **Audience:** curious adults and first-year engineering students. Needs school algebra; calculus only at `mechanics`/`deep`.
> **Promise:** read a lines plan, predict whether a hull will stand up, and understand why a longer boat goes faster, by playing with the hull yourself.
> **Engines:** `HullSection` / `HullForm` (offset table → sections → hydrostatics), `PlotKit`, `useSimLoop` for roll.
> **Disclaimer:** educational, not a substitute for class rules, stability regulations or a qualified naval architect.

**Source canon**
- Rawson & Tupper — *Basic Ship Theory* (5th ed.)
- Biran & López-Pulido — *Ship Hydrostatics and Stability* (2nd ed.)
- Gillmer & Johnson — *Introduction to Naval Architecture*
- Lewis (ed.) — *Principles of Naval Architecture* (SNAME)
- Larsson, Eliasson & Orych — *Principles of Yacht Design*
- Molland, Turnock & Hudson — *Ship Resistance and Propulsion*
- Gerr — *The Nature of Boats* (intuition-level reference)

---

## Part I — Floating

### Ch. 1 — Why things float
- [ ] Archimedes' principle; weight, displacement, density of fresh vs salt water.
  - 🎬 `DisplacementTank`: drop a block of chosen density and shape into a tank, and watch it settle at the waterline where displaced weight equals its weight. **Manipulate:** density, shape (box/wedge/cylinder), fresh ↔ salt water. **Aha:** a steel ship floats because of the *water it pushes aside*, not because steel is light.
- [ ] Reserve buoyancy and freeboard.
  - 🎬 `LoadTheBarge`: add cargo blocks one by one, watch draft rise and freeboard shrink, and see the barge founder at zero reserve. **Aha:** freeboard is the safety margin.

### Ch. 2 — Describing a hull
- [ ] Lines plan: body plan, profile, half-breadth; stations, waterlines, buttocks.
  - 🎬 ⭐ `LinesPlan`: three synchronized views of one hull. Hover a station in one view and it lights up in the other two, and drag a control point to reshape the hull in all views. **Aha:** three 2D drawings fully describe a 3D shape.
- [ ] Main dimensions (LOA, LWL, B, T, D) and form coefficients (Cb, Cp, Cm, Cwp).
  - 🎬 `FormCoefficients`: morph a box into a fine yacht hull, with coefficients updating live and a reference box drawn around the hull. **Aha:** Cb = how much of its box a hull fills. Tankers ≈ 0.85, yachts ≈ 0.4.

### Ch. 3 — Hydrostatics
- [ ] Areas and volumes from offsets: trapezoid and Simpson's rules.
  - 🎬 `SimpsonsRule`: integrate a waterplane from N offsets, comparing trapezoid vs Simpson's against the exact area, with error shrinking as N grows. **Aha:** naval architects integrated by hand for centuries, and Simpson's is why it worked.
- [ ] Displacement, LCB, KB, TPC, MCT1cm; hydrostatic curves.
  - 📊 `HydrostaticCurves`: drag a draft line across the curves chart to read displacement, KB, BM and TPC at that draft. **Aha:** one table answers "how deep will she float with this load?"
- [ ] Trim: longitudinal balance of G and B.
  - 🎬 `TrimLab`: shift a weight fore and aft, and watch the hull trim until B lines up under G. **Aha:** trim is the same balance as heel, rotated 90°.

## Part II — Standing up

### Ch. 4 — Initial stability ⭐ *(pilot chapter, P4)*
- [ ] Centre of gravity G, centre of buoyancy B, metacentre M; KB + BM − KG = GM.
  - 🎬 ⭐ `MetacentreLab`: a hatched cross-section heeled by θ. The submerged wedge transfers, B moves to B₁, and the line of buoyancy meets the centreline at M. **Manipulate:** heel (handle), beam, KG (weight height). **Aha:** a boat comes back upright because its *buoyancy moves*; beam matters far more than you'd think (BM ∝ B²/T for a box).
- [ ] Righting arm GZ ≈ GM·sin θ at small angles.
- [ ] Inclining experiment.
  - 🎞️ `InclineExperiment`: move a known weight across the deck, read the pendulum deflection, and compute GM. **Aha:** you can *measure* the invisible G.
- [ ] Stiff vs tender ships; roll period ∝ 1/√GM.

### Ch. 5 — Large-angle stability
- [ ] The GZ curve: maximum GZ, angle of vanishing stability, range, area under the curve.
  - 🎬 `GZCurveBuilder`: heel the section from 0→180° and trace the GZ curve point by point, with the section shown alongside. **Manipulate:** freeboard, beam, KG. **Aha:** freeboard buys *range*, beam buys *initial stiffness*. They are different things.
- [ ] Free-surface effect.
  - 🎬 `FreeSurface`: a part-filled tank inside the hull, where the liquid's shift raises the effective G. **Aha:** a half-full tank can capsize a stable ship (the *Herald of Free Enterprise* lesson; cite carefully).
- [ ] Wind heeling and the weather criterion (overview).

### Ch. 6 — Damage & subdivision
- [ ] Flooding, bulkheads, lost buoyancy vs added weight.
  - 🎬 `FloodCompartments`: a profile with watertight bulkheads. Click compartments to flood them and watch sinkage, trim and the margin line. **Aha:** subdivision is why ships survive holes.

## Part III — Moving

### Ch. 7 — Resistance
- [ ] Frictional resistance (ITTC-57 line), wave-making resistance, form factor.
- [ ] Froude number and "hull speed".
  - 🎬 ⭐ `KelvinWake`: top view of a moving hull's Kelvin wave pattern (19.47° half-angle) plus side view of the wave train vs hull length, with speed controlled by Fn. **Aha:** at Fn ≈ 0.4 the boat is climbing its own bow wave, and that's the "hull speed" wall.
  - 📊 `ResistanceBreakdown`: stacked friction + wave resistance vs speed for a short and a long hull. **Aha:** length is speed.
- [ ] Planing vs displacement hulls.

### Ch. 8 — Propulsion
- [ ] Propeller geometry: pitch, diameter, blade area; thrust, slip, advance ratio J.
  - 🎬 `PropellerPitch`: a propeller as a screw in a "soft solid", with a pitch/slip slider. **Aha:** slip is how a propeller makes thrust.
- [ ] Open-water curves (KT, KQ, η0), and cavitation (overview).

### Ch. 9 — Seakeeping
- [ ] Waves (period, length, height); roll natural period; resonance; motion response (RAO, overview).
  - 🎞️ `RollResonance`: a hull section rolling in beam seas, run by a real 1-DOF damped oscillator. **Manipulate:** wave period, GM, damping (bilge keels). Starts paused. **Aha:** a "stiffer" ship can be *worse* to be on, and resonance is the enemy.

## Part IV — Designing

### Ch. 10 — Hull structure
- [ ] Hull girder as a beam: weight vs buoyancy distribution, shear force, bending moment; hogging and sagging.
  - 🎬 `HogSag`: place a hull on a wave crest or trough, and draw the load, shear and bending moment curves. **Aha:** the worst case is a wave as long as the ship.

### Ch. 11 — Sailing boats
- [ ] Sail force, heeling vs righting moment, CE/CLR balance, keels.
  - 🎬 `SailBalance`: top-down boat with a sail and keel. Move the mast or keel to shift CE vs CLR and watch weather/lee helm. **Aha:** sailboats are balanced like a weather vane.

### Ch. 12 — The design spiral
- [ ] Requirements → dimensions → hydrostatics → stability → resistance → structure → iterate.
  - 🎞️ `DesignSpiral`: a mini-project. Pick L, B, T and Cb to carry a payload with a stability margin and a target speed. The spiral turns as each check passes or fails. **Aha:** every choice trades against another, and design means converging on a balance.

## Appendices
- Units & sea water properties · Glossary · Further reading
