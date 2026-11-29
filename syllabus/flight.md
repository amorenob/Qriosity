# How Things Fly — Aerospace engineering from first principles

> Book `flight` · shelf *Engineering* · accent `#0369a1` sky
> **Audience:** curious adults and first-year engineering students. School algebra; calculus at `mechanics`/`deep`.
> **Promise:** explain honestly why a wing lifts, read a drag polar, and see why airliners have long thin wings and fighters don't, by shaping wings and flying them.
> **Engines:** `AirfoilGeom` (NACA 4-digit, Joukowski conformal map, potential-flow streamlines), `PlotKit`, `useSimLoop` (point-mass flight).
> **Disclaimer:** educational, not a substitute for certified analysis or airworthiness standards.

**Source canon**
- Anderson — *Introduction to Flight* (9th ed.)
- Anderson — *Fundamentals of Aerodynamics* (6th ed.)
- Raymer — *Aircraft Design: A Conceptual Approach* (6th ed.)
- Etkin & Reid — *Dynamics of Flight: Stability and Control*
- Abbott & von Doenhoff — *Theory of Wing Sections* (data)
- FAA — *Pilot's Handbook of Aeronautical Knowledge* (FAA-H-8083-25, public domain)
- Curtis — *Orbital Mechanics for Engineering Students* (for the bridge chapter)
- NASA Glenn *Beginner's Guide to Aeronautics* (incorrect-theory pages useful for misconceptions)

---

## Part I — Air and forces

### Ch. 1 — The atmosphere
- [ ] International Standard Atmosphere: pressure, temperature, density vs altitude; density altitude.
  - 📊 `StandardAtmosphere`: drag an altitude marker and read T, p, ρ and the speed of sound, with a hot-day overlay. **Aha:** at 11 km the air is a quarter as dense, so wings and engines must work for it.

### Ch. 2 — Four forces
- [ ] Lift, weight, thrust, drag; steady flight equilibrium; climbing and turning (load factor).
  - 🎬 `FourForces`: an aircraft silhouette with force vectors. Change throttle and pitch and watch it accelerate, climb or descend until the forces balance (point-mass sim). **Aha:** in a steady climb, lift is slightly *less* than weight.
  - 🎬 `BankedTurn`: bank angle → required lift and load factor n = 1/cos φ. **Aha:** a 60° bank means you weigh twice as much.

## Part II — Wings

### Ch. 3 — How a wing makes lift ⭐ *(pilot chapter, P4)*
- [ ] Streamlines, pressure, velocity; Bernoulli *and* Newton as two views of one flow; circulation and the Kutta condition.
- [ ] The equal-transit-time myth, and why it's wrong.
  - 🎬 ⭐ `AirfoilFlow`: exact potential flow around a Joukowski airfoil. Streamlines, a pressure-coloured surface (`--sig-pos/neg`), and timed smoke pulses show that air over the top **arrives first**, not "at the same time". **Manipulate:** angle of attack, camber, thickness, Kutta condition on/off. **Aha:** without the Kutta condition there's no lift, and the upper parcels beat the lower ones to the trailing edge.
  - 🎬 `Downwash`: the same flow zoomed out, with momentum flux shown downstream. **Aha:** the wing throws air down, and that is lift seen from Newton's side.
- Model honesty callout: inviscid potential flow can't stall and has no drag (d'Alembert).

### Ch. 4 — Airfoils
- [ ] Geometry: chord, camber, thickness; NACA 4-digit series.
  - 🎬 `Naca4Designer`: type or drag the three digits and watch the shape morph. **Aha:** "2412" is a recipe.
- [ ] Lift curve, Cl-α slope 2π (thin airfoil theory), zero-lift angle, stall (empirical), Reynolds number.
  - 📊 `LiftCurve`: thin-airfoil line vs real section data (Abbott & von Doenhoff, cited) with the stall region marked as empirical. **Aha:** theory is excellent until the flow separates.
- [ ] Pressure distribution and centre of pressure vs aerodynamic centre.

### Ch. 5 — Wings in 3D
- [ ] Finite wings: tip vortices, downwash, induced drag; aspect ratio, taper, Oswald efficiency.
  - 🎬 `WingPlanform`: draw a planform (span, root/tip chord, sweep) and see the lift distribution vs elliptical, plus induced drag. **Aha:** long thin wings are cheap to hold up, which is why gliders and airliners look the way they do.
- [ ] High-lift devices: flaps, slats.

## Part III — Performance

### Ch. 6 — Drag & performance
- [ ] Drag polar CD = CD0 + k·CL²; L/D max; power and thrust required curves; best glide, best range, best endurance.
  - 📊 `DragPolar`: drag curves for parasitic + induced = total vs speed, with the minimum marked. **Manipulate:** CD0, AR, weight. **Aha:** flying slower can cost *more*, the "back side of the power curve".
  - 🎬 `GlideRange`: L/D → glide distance from altitude, compared across a glider, an airliner and the Space Shuttle. **Aha:** a glide ratio of 17 means 170 km from 10 km up.

### Ch. 7 — Propulsion
- [ ] Propellers; turbojet/turbofan stations; Brayton cycle; bypass ratio; specific fuel consumption.
  - 🎞️ `JetEngineStations`: step through intake → compressor → burner → turbine → nozzle with a p-v and T-s diagram alongside. **Aha:** the turbine only runs the compressor, and thrust is what's left over.
  - 🎬 `BypassRatio`: move more air slowly vs less air quickly, and compare thrust and propulsive efficiency. **Aha:** big fans are quiet *and* efficient.

### Ch. 8 — Range & sizing
- [ ] Breguet range equation; weight fractions; a first sizing loop.
  - 🎬 `BreguetRange`: sliders for L/D, SFC, speed and fuel fraction, with the range on a world map arc. **Aha:** range is a product of aerodynamics × engines × structures.
  - 🎞️ `SizingLoop`: a payload and range requirement → iterate takeoff weight until it converges (Raymer method). **Aha:** extra fuel needs extra structure, which needs extra fuel…

## Part IV — Control & structure

### Ch. 9 — Stability & control
- [ ] CG, neutral point, static margin; tail volume; trim.
  - 🎬 `CGStaticMargin`: side view on a pivot. Move the CG and gust it, then watch it weathervane back (stable) or diverge (unstable), via a real pitch-dynamics sim. **Aha:** the CG must sit *ahead* of the neutral point, which is why paper planes need a paperclip on the nose.
- [ ] Control surfaces and axes: elevator/pitch, aileron/roll, rudder/yaw; adverse yaw.
  - 🎬 `ControlSurfaces`: deflect each surface on an orthographic 3-view and see the moment arrow. **Aha:** ailerons make you yaw the wrong way first.

### Ch. 10 — Loads & structures
- [ ] V-n diagram; wing as a cantilever beam; bending moment root to tip.
  - 📊 `VnDiagram`: the flight envelope, with a draggable aircraft state (speed, load factor) and limit and ultimate lines. **Aha:** the envelope is a set of different limits, each set by a different failure.

## Part V — Faster and higher

### Ch. 11 — High-speed flight
- [ ] Mach number, compressibility, shock waves, the Mach cone, wing sweep, area rule (overview).
  - 🎬 `MachCone`: a point source emitting circular wavefronts. Raise M past 1 and the cone forms at μ = asin(1/M). **Aha:** a sonic boom is the cone sweeping over you.

### Ch. 12 — Rockets & orbits (bridge)
- [ ] Rocket equation; staging; orbital speed; vis-viva.
  - 🎬 `RocketEquation`: mass ratio vs Δv, single stage vs two stage. **Aha:** staging defeats the exponential.
  - 🎬 `OrbitSandbox`: launch horizontally from a tall mountain (Newton's cannon) at increasing speed, in a 2D gravity sim. **Aha:** an orbit is falling and missing.
