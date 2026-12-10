# FireFront requirements

FireFront is an educational wildfire/evacuation simulator. Mentor: Danrui Li.
The priority is simulation behavior supported by clear, stylized low-poly / voxel-inspired 3D. This is not a validated wildfire prediction tool.

> Status note (2026-10-22): increment-specific statements below are historical. Later approvals/closeouts supersede earlier "unimplemented" and timing statements; the deployed fixed-map baseline is 27893e2. Assignment 4 approvals at the end supersede earlier fixed-only/deferred-generation statements without changing historical MVP scenarios.

## Midterm MVP

- One small fixed 3D scene with a vegetation patch, one agent starting area, one safe zone, and two possible routes.
- Single ignition; simplified fuel-grid spread, burnout, and cooling.
- Automatic evacuation; agents avoid burning/hot ground and reroute when hazards invalidate their route.
- If no safe route exists, surviving agents become trapped and retry when cooled ground becomes walkable. Lost agents remain lost.
- Only ignition/reset controls and basic agent counts are required.

## Subsequently approved MVP addition — 2026-10-04

The user approved basic camera navigation (zoom, pan, orbit, reset-view) and a compact visible HTML/CSS panel explaining the controls. This addition supplements the original minimal ignition/reset UI scope above; it does not change simulation behavior or the acceptance scenarios below. The original Assignment 2 submission is not modified.

- Mouse wheel: zoom; right-button drag: pan; middle-button drag: orbit.
- `R`: reset camera position, target, and zoom to the initial view; this is not simulation reset.
- Left-button drag remains unassigned to camera movement.
- Keep the camera above ground, constrain zoom/pan around the scene, and preserve resizing.
- The panel lists all four bindings with readable text and a semantic keyboard key for `R`; panel pointer interactions do not move the camera.
- This camera addition originally left ignition-mode behavior undecided; the Increment 4 clarification below now defines it. MVP ignition count remains one.
- Multiple/configurable ignitions and compass-view presets remain later possibilities, not current tasks.

## Ignition interaction clarification — Increment 4

- Explicit **Place ignition** toggle: while on, the scene cursor is a crosshair and a stationary unmodified left mouse click selects one eligible unburned fuel cell. Another valid selection moves the marker before starting; invalid/nonburnable selections leave it unchanged. Mode off means no placement.
- **Start fire** requires a valid selection, exits placement mode, and locks further placement until **Reset simulation**. One ignition per run remains the MVP scope.
- Existing wheel zoom, right-drag pan, middle-drag orbit, and camera-only `R` remain available during placement and fire. Camera gestures and panel interactions must not place ignition. Picking resolves the logical ground grid beneath decorative geometry.
- **Reset simulation** restores initial fuel, states, timers, and ignition selection, turns placement off, and permits a new run while preserving the current camera view and authoritative map data.
- Increment 4 implemented only the selected cell's burning, burnout, and cooling. Increment 5 adds deterministic four-edge-neighbor exposure spread: accumulate exposure per burning neighbor, ignite at threshold, and clear incomplete exposure when no burning neighbors remain. Evaluate from a step-start snapshot and apply ignitions together; no diagonal spread, nonfuel jumps, or reignition. Keep one user ignition per run. Agents remain unimplemented; existing MVP acceptance scenarios and performance target are unchanged. These are illustrative rules, not calibrated wildfire physics.

## Approved environment correction and nearby-fire safety — 2026-10-07

The artificial fuel strips across roads were a test-layout shortcut, not the intended environment. Bare roads must be continuous, fuel-free and nonignitable. Grass, brush and forest each have a distinct representative fuel classification per cell, independent of base walkability; no layered vegetation simulation. Ground treatment shows fuel coverage, including forest-floor vegetation between trees. Brush uses shrub geometry, not trees. Models on roads must not suggest fuel where none exists.

The user approved two short local one-cell-wide passages, because the specified one-cell safety buffer cannot close the previous four-cell-wide roads. Keep both routes, start/safe endpoints, initial connectivity and blocked off-path terrain. Connected vegetation beside these passages supports single-ignition route-hazard scenarios; roads never transmit fire.

- Burning and burned-hot cells are unsafe themselves. Only burning cells additionally make the eight immediately surrounding cells unsafe (one logical cell, including diagonals).
- A cell is usable only if its base map cell is walkable and the derived hazard mask is clear there. Overlapping buffers persist while any relevant source burns. Hot cells project no buffer; cooling never makes blocked ground walkable. A cooled cell can still be unsafe beside another burning source.
- Navigation hazards are calculated separately from four-edge-neighbor exposure spread. Buffers do not add fuel, ignite roads, transmit fire, or imply agent death. No visible overlay, warning popup, debug toggle, additional UI, agents or A* in this correction.
- Illustrative fuel amounts: grass 4, brush 6, forest 10; consume 1 unit per simulated second, giving 4/6/10 seconds burning plus 5 seconds cooling. Existing exposure rate 1 per burning neighbor per second and threshold 1 remain equal across fuel types. More fuel only lengthens burning; these are not calibrated physical measurements.
- Reset restores fuel, fire/exposure/timers and clears derived hazards by recomputation from reset states, without moving the camera. R remains camera-only. Purple-marker redesign and richer assets/effects remain deferred. Increment 5 is closed out with the specific user checks recorded in progress; invisible hazard/connectivity checks were automated. Full MVP performance and loss scenarios remain unverified.

## Increment 6 — approved basic evacuation implementation

Twenty visible agents wait in the existing starting area, evacuating automatically when Start fire is pressed. Use deterministic four-neighbor Manhattan A*, base walkability and the existing navigation hazard mask, with simulation-time movement and explicit handling of hazards appearing during a segment. An already-buffered occupant may attempt an emergency exit toward safe ground; this does not permit normal paths through buffers or imply death. Keep states waiting, evacuating, trapped (retry on hazard changes), and evacuated (terminal until reset), with live counts totaling 20. Reset restores agent/fire state and preserves the camera; R remains camera-only. No map/fire-timing changes, crowd avoidance, off-path escape, assets or dependencies for this increment. Increment 6 user-reported manual validation is complete; Increment 7 below defines the subsequent loss rule. Full MVP performance measurement remains pending.

## Increment 7 — approved direct-active-fire loss rule

A non-evacuated, non-lost agent becomes lost when its occupied logical cell is actively burning, after fire/hazard updates and before agent movement. Occupancy remains the cell containing the continuous rendered position (`floor(z) * width + floor(x)`), including during segments between centers. Buffers/nearby fire, burned-hot ground and trapping alone do not cause loss. No health, accumulated damage, mortality timer or randomness. Lost agents stop and release navigation state; lost and evacuated are terminal until reset. Five live counts (waiting, evacuating, trapped, evacuated, lost) total the initial population; reset restores state, appearance, counts and fire without moving the camera. Navigation exclusions, fire parameters and map remain unchanged. Current nonfuel roads may produce zero ordinary-run losses; verify direct loss with controlled fuel-bearing-cell fixtures, not altered roads or hidden damage.

Planned follow-up, not this increment: explore a dedicated simulation viewport and surrounding controls/statistics on a future `feature/dashboard-layout` branch, retaining the current layout for comparison; follow with coordinated pacing tuning and performance validation. No branch creation, dashboard redesign or pacing changes are authorized for Increment 7.

## Increment 8 — approved dashboard layout exploration

Explore a restrained dark HTML/CSS dashboard on `feature/dashboard-layout` from validated checkpoint `0e42f8c`, preserving `main` for comparison in the same project folder. A dedicated simulation viewport stays the focus, with existing ignition/reset/status, five counts, concise legends and camera hints around it. Narrow screens stack panels and allow page scrolling. Renderer/camera sizing follows the viewport container; picking must remain accurate with offsets and scrolling. Preserve all simulation/map/fuel/timing/agent/hazard/loss rules, single ignition, camera bindings, shortcut guards and reset semantics. No new dependencies/assets, inactive controls, marker redesign, merge or deployment. This approved presentation exploration does not redefine the MVP or acceptance scenarios. Coordinated pacing and performance validation remain subsequent work.

Approved Increment 8 shortcut: I toggles the same ignition-placement action as the button, with a visible key hint; never selects a cell or starts fire. Respect disabled/run-lock state and ignore held repeats, editable-field typing and Ctrl/Alt/Meta combinations. Camera bindings and simulation semantics remain unchanged.

## Core technical challenge

Keep navigation synchronized with changing fire hazards.

## Acceptance scenarios

- Fire closes the preferred route; agents use the alternative.
- Both routes become blocked; surviving agents become trapped and can retry after cooling.
- Agents avoid burning/hot ground.
- State counts always sum to the initial population.
- Reset reproduces the initial scenario.

## Performance target — local automated measurements recorded

At least 30 FPS at 1280x720 with 20 agents and an initial 64x64 fire grid.
Measure a repeatable 60-second scenario after loading; record the test computer's CPU, GPU, RAM, and browser version. Two completed local automated production measurements are recorded in docs/performance.md. The requested baseline uses a 1280×720 browser viewport; the smaller embedded canvas and buffer dimensions are reported explicitly. Results apply to that local setup; full-canvas, other-hardware and physical-browser validation are not inferred. Optional manual benchmark reproduction was not performed. User-reported functional validation is recorded separately in progress. The original target and acceptance scenarios remain unchanged.

## Broader semester scope — excluded from this MVP

Seeded procedural terrain/vegetation; buildings and reachable safe zones; water/bridges; generation controls; simplified wind, humidity, temperature and slope effects; comparison of Path-first and Flexible movement.
Potential later features include watchtower alerts and burning bridges. These are not tasks to implement now.

## Implementation direction

- Custom JavaScript fire grid, A* navigation, and an agent state machine.
- JavaScript, Three.js, Vite/npm, HTML/CSS.
- `simplex-noise` and `alea` are planned for later procedural generation.
- Use simple or licensed assets; Blender can support asset editing.
- AI supports coding and concept/asset exploration. Optional generated meshes are not a dependency. No runtime ML or LLM API is planned.
- The separate exploratory hosted demo is not the authoritative MVP or an approved code baseline; reuse requires review.

## Assignment 3 deliverables

- Running MVP/live web URL.
- Public GitHub source repository with README build instructions.
- 2–3 minute video with walkthrough and performance stress test.
- 1–2 page PDF report: plan versus reality, AI utility, roadmap to final.

These are future deliverables. Publishing, pushing, and deployment require explicit instruction.

## Subsequently approved forest UI presentation increment

Adopt the validated dashboard while retaining annotated comparison snapshots. Preserve layout and simulation scope. Apply forest framing, parchment panels, moss stepped/raised buttons and warm accents using existing HTML/CSS and original SVG. Placement/I enables orange contained border flames; off clears them; Start fire locks the button as "Ignition locked" with decoration retained until reset. This is ignition-usage feedback, independent of actual fire status. Reduced motion uses static flames. Native torch/blocked cursor variants use existing picking/eligibility and clear outside placement/canvas or during camera gestures. Keyboard guards, separate Start fire, camera controls and reset semantics remain unchanged. Terrain thickness and scene readability are future work; no map, pacing, fire, agent, dependency or acceptance-scenario changes.

## Subsequently approved coordinated pacing increment

Adopt the validated forest UI on main and tune on feature/simulation-pacing. Coordinate spread delay, burn duration, cooling and agent speed for a more readable demonstration, roughly 60–90 active-tab seconds as a usability goal. Preserve central (32,32) reroute/trap/recovery and verify the alternative (32,25) scenario from measurements. Keep deterministic spread, shared 50 ms fixed steps, 250 ms frame cap, authored map, hazards, direct-active-fire loss, styling and dependencies unchanged. Retained defaults: exposure rate 1 unit per burning neighbor per second, threshold 2 units; fuel 4/6/10 at consumption 1/3 unit/s gives grass/brush/forest burns of 12/18/30 s; cooling 8 s; agents 1.5 cells/s. These illustrative settings supersede earlier demonstration timing values, not simulation rules or acceptance scenarios. The user found the checklist satisfactory and movement not objectionably slow, and requested retaining these defaults. No additional manual checks are inferred; this is not calibrated physics or a full performance measurement.

## Subsequently approved scene-readability increment

Adopt validated pacing on main at fe9329a, then work on feature/scene-readability. Reduce and recolor START/SAFE/route labels; replace the purple ring with a compact amber ground cell outline; use low orange/yellow flames, flat hot embers and cool ash with vegetation charring/burnout; add a shallow boundary-aligned visual soil/rock base below unchanged ground. Preserve all logical map data, timing, agents/hazards/loss, camera, dashboard, ignition workflow, dependencies and reset semantics. Rendering animation is deterministic and separate from simulation, with static reduced-motion treatment. Ground-only picking excludes decorations/base. Button-flame animation remains deferred. This is presentation work, not a redefinition of MVP acceptance scenarios or a performance result.

## Assignment 4 — approved map foundation (2026-10-22)

On feature/procedural-foundation from deployed 27893e2, define a shared plain-data map contract and clean replacement lifecycle. Preserve createFixedMap(), all cells/connectivity/fuel/walkability, original 20-agent spawns, fire/agent timing, hazards/loss and fixed benchmark scenarios. An adapter supplies explicit spawn cells and presentation metadata. Derive labels, decoration bounds and camera framing from map metadata/actual relevant cells; a vegetation rectangle is not required. Replacement disposes prior rendering/UI/FPS/resize/camera bindings and resources before constructing a new session. Reset still replays the current map while preserving the camera; R remains camera-only.

A second small synthetic map with different dimensions/endpoints/spawns and repeated-replacement checks are verification fixtures, not new user-facing controls. This supersedes old fixed-coordinate rendering assumptions, not the simulation rules or historical acceptance scenarios. No generation, elevation, new screens/controls/dependencies, pacing changes or theme redesign in this increment. Five technical pillars and three interaction stages remain distinct. Future generation parameters, seed policy and map-quality guarantees still require separate agreement; named procedural libraries remain uninstalled plans.

Foundation follow-up: retain the direct-active-fire-only loss rule; navigation safety buffers remain nonlethal. Road widths for generated maps are undecided. A rendering-only distant-ground correction and drag ownership/cancellation checks do not approve generation or change fixed-map/simulation scope.

## Assignment 4 — approved first seeded environment (2026-10-22)

Adopt the validated foundation on main at 6e39804 and work uncommitted on feature/seeded-environment. Flat 64×64, cellSize 0.5, 20 agents, one seed-varying origin and one safe destination; decimal seed input and Generate with fixed density defaults. Alea and simplex-noise are the only approved added dependencies. One coordinator combines independent seeded endpoint/path/vegetation/rock streams, constructs connectivity deliberately and validates before replacement with bounded deterministic retries. Preserve the original fixed fixture, timings and benchmark entry point.

Initial path-width decision: a consistent three-cell swept band, including bends, with optional branches/junctions/loops; no mandatory two-route rectangle, maze, artificial pinches or fuel-bearing roads. Endpoint clearings are 7×7 with 20 distinct spawn cells and separated endpoints. Every spawn initially reaches safety through paths/endpoints. Grass and clearings may be physically walkable; dense brush/forest and rocks are blocked. A separate Path-first navigation mask constrains A* and emergency buffer exits to the network/endpoints without falsifying physical walkability. Flexible movement is deferred. Existing fixed data/policies remain unchanged.

Record seed/settings/version forest-paths-v1. Accept decimal integers 0–4294967295, trim whitespace and canonicalize leading zeros; reject invalid/overflow inputs without substituting another seed. Show active seed/version separately. Generate restores setup; reset replays the installed map and preserves camera. Disable generation during a started run until reset, including after completion. Failure retains the usable map; validate complete logical data before retirement and recover the previous map on renderer-construction failure when possible. Use existing theme/models/depth correction/drag guards with derived metadata, never invented Route A/B identities. No generation FPS claim from old fixed-map captures.

Keep fire exposure/fuel/burn/cooling, fixed steps, agent speed, hazards and direct-active-fire-only loss unchanged. Buffers stay nonlethal. Three-cell paths retain protected centerlines with the existing buffer, so generated maps need not exhibit full closures, rerouting/trapping or losses; fixed authored acceptance scenarios remain intact. No elevation, water/bridges, weather, multi-endpoint UI, density slider, new movement algorithm, start/results screens or asset redesign in this increment.

Future direction remains multiple origins up to 4 and safe zones up to 3; minimum counts and destination-choice rules are undecided. Sen's algorithm-comparison suggestion remains later exploration. These are not current implementation tasks. Generator details/check evidence and pending human validation: docs/seeded-environment.md and progress.

## 2026-10-24 — Seeded alpha trail/ground correction (supersedes initial width decision)

The user requested one-cell-wide fuel-free trails for this alpha, replacing the initial three-cell sweep above. Keep clean edge-connected bends/junctions and seed-varying winding routes, branches and optional loops; do not force a rectangle, two alternatives, trapping or casualties. Remove redundant raster overlaps without disconnecting the network. Compact genuine junction footprints may remain; broad cleared bands must not.

Use a minimal 5×4 origin footprint for the same 20 distinct spawns and verify each initial path; show only a compact blue origin indicator. Safety is one green destination cell with unchanged destination semantics. Bare trails use muted earth-brown, nonfuel clearings neutral gray and ignitable grass green. Physical walkability remains separate from Path-first policy. Vegetation noise/appearance, fire/agent timings, nonlethal navigation buffers and direct-active-fire-only loss remain unchanged.

Current identity is forest-trails-v2; record forest-paths-v1 as its stable random-stream namespace to retain established endpoint/vegetation choices. Adjacent burning vegetation may now close a one-cell trail under the existing mask; verify an example without guaranteeing any outcome for every seed. Fixed authored layout and timing fixtures remain unchanged. Seeded increment remains unaccepted pending this correction's human recheck; preserve earlier feedback accurately. Vite advisory stays a separate focused assessment, with no dependency upgrade here.

## 2026-10-24 — Seeded design refinement (supersedes gray clearing palette and v2 connection rules)

User confirms the three prior targeted rechecks passed; record these as user-reported functional validation, not final acceptance of the evolving design. Change only clearing color to muted sandy beige, distinct from earth-brown trails and green ignitable grass, with matching legend. Keep its existing nonfuel/physical-walkability/Path-first classifications.

Review optional path connections generally: avoid unnecessary long detours and sustained closely parallel routes. Use local adjacent waypoint attachments and quality checks rather than special-casing seed 2026, banning loops or adding endpoints. Preserve winding/seed variation and initial reachability. Current logical version is forest-trails-v3 with the existing forest-paths-v1 random-stream namespace, preserving vegetation generation where practical. Keep one-cell trails, 20 agents, one origin/safety, all fixed-map fixtures and simulation timings/rules. New design feedback is pending; no push/deployment or dependency upgrade.

## 2026-10-24 - Approved network-first forest trails (supersedes corridor-first v1-v3)

Within the same uncommitted seeded increment, replace the START-to-SAFE-first spine with a connected branching network of 6-9 seeded, well-spaced ordinary forest nodes. Use nearby tree connections, occasional useful loop connections, then attach START and SAFE. Additional nodes are ordinary trail locations/junctions, never extra spawns or safe destinations. Keep winding one-cell trails and compact junctions, without large node clearings, forced rectangles/loops, repetitive branch counts, excessive detours or sustained close-parallel trails. Initial settings are documented tuning choices pending human design feedback.

Keep one origin, one safe destination, 20 distinct spawns, initial reachability, existing ground palette, vegetation noise and independent random streams. Carve only trails/endpoints. Path-only candidate retries must leave endpoint and underlying vegetation/rock patterns fixed. Record new identity forest-network-v4 and remeasure examples rather than assuming old closures survive. Preserve the fixed authored map and exact timing fixtures, all simulation rules/timings, controls/reset behavior and dependency versions. Earlier user manual passes remain historical functional feedback, not acceptance of this network design.

V4 validation follow-up: the user reports all three manual checklist items passed and accepts the path-network appearance. Two START connections, if later approved, mean two distinct trails from the same existing START area, not extra origins. Second-trail geometry and a local fire-awareness policy remain investigation/proposals only; current global hazard knowledge, navigation, loss and simulation rules are unchanged.

## 2026-10-25 - Approved Local Awareness increment

Checkpoint the validated forest-network-v4 generator (all three user-reported manual items passed; appearance accepted; Global waiting expected, not a generator failure) as 1949f12, then work uncommitted on feature/local-awareness. Preserve Global Awareness as the baseline. Ordinary generated-map pages default to Local, with a compact setup Global/Local selector locked after Start fire until reset. Fixed-map sessions and benchmark entry points explicitly force Global; historical benchmark results are Global measurements.

Local agents know static terrain/routes and SAFE. Each agent separately observes cell-center hazards within a configurable four-logical-cell Euclidean radius from its continuous position; this is illustrative, not calibrated vision. No line-of-sight, shared knowledge or new pathfinding algorithm. A* still respects Path-first policy but uses observed hazards, treating unobserved hazards optimistically. Refresh observations every step; remember blocked cells outside the radius until re-observed safe. This **conservative memory has no expiry or remote cooling updates**, superseding the earlier provisional expiry suggestion. It can leave an agent waiting even after a distant physical route clears.

Replan on relevant knowledge changes or an unexpected blocked next step, not every frame. Actual hazards independently prohibit normal unsafe entry, including mid-segment; preserve direct-active-fire loss before movement and the existing already-buffered escape exception (buffer-only traversal, never burning/hot/off-policy cells). Trapped agents keep observing; lost/evacuated stay terminal. Reset clears knowledge/paths/positions/fire and unlocks setup while preserving camera and selected model; changing model in setup preserves map, seed, camera and ignition marker. No fire, hazard-radius, fuel, speed, generation, dependency or additional-START-trail changes.

Compare both models on identical v4 seeds/ignitions with bounded traces, and report unfinished conservative-memory outcomes without claiming Local is faster or always succeeds. Keep the five technical pillars separate from the three interaction stages; agents remain a state machine. Human Local Awareness validation remains pending.

## 2026-10-25 - Approved cautious Local retry (supersedes indefinite planning blockage)

Preserve raw per-agent hazard records, but after five continuous simulated seconds trapped allow cautious reconsideration no more often than every five simulated seconds. Only remembered hazards outside the current sensing radius and last observed at least ten simulated seconds ago may become uncertain/traversable for planning. Repeated observations refresh the last-observed timestamp even if still blocked. Current sensed hazards cannot be demoted; approaching agents re-observe and actual unsafe entry remains prohibited, with the existing already-buffered escape exception/direct-active-fire loss unchanged.

Use simulation time only. Effective planning masks must consistently retain uncertainty during replanning/path validity/movement until new observation revokes it; do not immediately invalidate the retry using the same stale raw memory. Do not repeatedly run identical A* on unchanged failed knowledge. Reset clears timestamps, uncertain beliefs, retry timers/counters and navigation state. Preserve four-cell boundary fix, Global behavior, generator/layout/version, speed/fire/hazard/fuel/loss rules. No remote cooling knowledge, guaranteed evacuation, new exit or new feature is approved. Human retry-policy validation remains pending.

Local closeout validation: the user reports retreat, reassessment and successful evacuation; reset restored 20 waiting agents, preserved camera/awareness choice and unlocked selectors. Optional scenario and exact-timing checks are not inferred. The requested Local Awareness checkpoint does not authorize merging, publishing or another increment.

## 2026-10-25 — Approved alpha simulation lifecycle

From validated `74db471`, work on `feature/alpha-lifecycle` without merging/publishing. Add a once-per-page entry, optional six-step setup tour, reuse the dashboard, preserve active-run locks and show an immutable outcome popup. Ordinary pages choose a fresh valid numeric seed; entered seed generation remains deterministic. Fixed/benchmark entries retain explicit authored map and Global defaults; the benchmark bypasses onboarding. Local remains ordinary setup default.

Completion is all agents terminal OR settled fire (no burning/hot cells) with no actual Path-first route to SAFE for any remaining agent. Temporary trapping or stale Local memory cannot end a run; actual connectivity is classification only, never new agent knowledge. No timeout hides reachable stalled agents. Freeze result time/counts/seed/model once; remaining fire may continue. Inspect/View results, replay same map and fresh-seed new scenario preserve documented reset/model/camera semantics. Native modal focus/keyboard/pointer isolation and responsive highlights are required. No generation/version, simulation, timing, policy, loss, theme or dependency changes. Historical screen deferrals are superseded by this bounded approval. Five technical pillars remain distinct from three interaction stages; no generated-alpha FPS claim is inferred. Human validation pending.

Lifecycle closeout: all four functional manual checks passed according to the user, and replacement results icons are acceptable for now. More colorful, lively icons remain deferred feedback. This closes validation without claiming additional timings or performance checks; deployment and release preparation require later work and authorization.

## 2026-10-28 — Approved trail-bypass thinning correction

From clean deployed main e8ff7bf, work uncommitted on fix/preserve-trail-bypasses. Preserve local edge-connected trail junctions/loops when thinning redundant squares; overall START-to-SAFE reachability alone is insufficient. Use a bounded local reconnection check, without seed-specific restorations, diagonal travel, wide road bands or changes to vegetation generation, endpoints, awareness/A*, fire, movement or loss rules. Keep metadata consistent with final carved traces. Record changed layouts as forest-network-v5 with the existing random-stream namespace. Preserve the original seed-34 failure as a regression even if corrected validation accepts an earlier candidate; remeasure changed scenarios and explicitly verify seed 7's quoted timings. Fixed-map regression and historical Local recovery fixtures remain separate. Human validation pending; no merge/push/deployment.

Closeout: the user reports all three targeted manual checklist items passed, without validating exact timings. Subsequently authorized checkpoint, fast-forward main adoption, normal push and Pages deployment supersede the implementation-stage publication restriction above. Simulation scope and rules remain unchanged; no new benchmark.

## 2026-10-30 — Approved terrain data/generation foundation

From validated main 5a183e9, work on feature/terrain-elevation. Add optional authoritative shared corner heights with a single documented triangulated sampling convention and flat fallback. Generate gentle continuous low-poly hills with gradual transitions/flatter areas using existing dependencies and an independent named height stream AFTER v5 layout selection. Preserve all horizontal cells, endpoints, vegetation, rocks, trails, bypasses, metadata and streams; terrain identity/parameters are separate from forest-network-v5.

Use a configurable illustrative 20-degree trail slope cap, preserving every navigable/spawn connection rather than only START-to-SAFE reachability. A stronger whole-surface slope cap is the initial implementation strategy. Keep the visible app flat: no rendering/picking/camera, A*, movement, awareness, hazard, fire/loss or timing change. Fixed-map regression remains flat. No dependencies, new controls, water/bridges/buildings/weather or slope-driven fire. Visual integration is the next separately bounded task; details and conventions are in terrain.md. Changes remain uncommitted for review; no push/deployment or new performance benchmark.

## Visible integration approval — 2026-10-30

Use the existing shared corner heights and fixed triangulation for continuous low-poly hills. Ground, sides, upright objects/agents, labels, selection and fire visuals follow terrain; picking targets actual ground only and camera framing includes relief. Preserve flat fixed-map fallback, layout/streams, terrain parameters, simulation rules/timings, bindings, cleanup and reset semantics. No slope-based effects or new dependencies. This supersedes the foundation's flat-visible restriction; human visual acceptance remains pending.

## 2026-10-31 — Approved 104×104 adaptation

Normal generated maps move to forest-network-v6, 104×104 cells, cellSize 0.5, 20 agents. Adapt endpoint distribution and forest-network coverage with roughly 14–18 ordinary nodes, retaining narrow trails, sparse useful loops, local bypass protection and all-spawn reachability. Preserve explicit versioned 64×64 generated regression factories and the authored fixed/benchmark workload. Current gentle-hills-v1 shaping stays unchanged; terrain appearance remains unaccepted. Camera must permit both overview and useful close inspection. No simulation/pacing/awareness/loss or dependency changes. Old generated coordinates/timings remain historical v5 evidence. Leave work uncommitted for human map-coverage/readability/responsiveness review; no merge/push/deploy.

## 2026-10-31 — Reference-guided terrain shaping approval

On feature/terrain-elevation, preserve v6 horizontal layouts and layout-first order. Replace single-field terrain with seeded broad hills/ridges, valleys, localized rises and smoothly flatter regions plus subtle noise. Apply local 20-degree navigation-footprint constraints, including every spawn/junction/bypass; bound off-policy slopes at 38 degrees with no new physical/fuel classification. Use bounded terrain-only adjustment/retries and final surface validation, retaining shared corners and NW–SE sampling. Record landforms-v2 separately from forest-network-v6 and preserve historical gentle-hills-v1 terrain coverage. Reference assets/features are guidance only. No water/bridges/buildings/weather, new dependencies, agent behavior or slope-driven simulation. Human terrain appearance is pending review; leave uncommitted.

## 2026-10-31 — Approved forest coverage/canopy refinement

After checkpointing structured landforms, change forest classification and decorative placement together, with broad connected cores, transitional woodland, occasional narrow belts, fewer extensive bare openings and deterministic irregular instanced canopy. Preserve exact 104×104 terrain heights, trails/bypasses, endpoints/spawns and navigation mask. Assign forest-environment-v7 identity with explicit historical v6/v5 factories; no silent historical regeneration. Trunks must remain in their own forest fuel cells; lifecycle/reset follows each cell association. Changed fuel coverage may change spread and evacuation outcomes, but simulation rules remain unchanged. Terrain appearance remains unaccepted. No terrain families/escarpments/terrain-first trails, water/buildings/weather or dependencies; forest work remains uncommitted for validation.

## 2026-10-31 — Approved terrain structure checkpoint

After forest checkpoint b96d971, add seeded terrain families, edge/corner features, recognizable plateau tops and localized terraces with finite rock/earth risers. Preserve shared-height representation, forest-environment-v7 cells/fuel/physical walkability, endpoints/spawns/trails and all simulation rules. Every permitted navigation connection retains the 20-degree slope limit; off-policy finite faces may reach 55 degrees. Validate plateau/terrace survival after local fitting and use bounded terrain-only retries; do not delete alternatives or flatten failed landforms into claimed successes. Terrain identity is separate (terrain-structure-v3); preserve explicit landforms-v2 baseline and older regressions. Surface rock/earth finish does not alter ignition or traversal classifications. Genuine cliffs/overhangs, terrain-aware trails, dressing/assets, water/buildings/weather and slope fire effects remain future work. Overall landscape appearance and this checkpoint's manual validation are pending; no new dependencies, merge/push/deploy.


## 2026-10-31 — Approved terrain-aware trail generation

After preserving terrain structures, current generation becomes terrain-first, superseding exact v7 trail/endpoint preservation for this increment. Keep 104×104, 0.5 world-unit cells, 20 spawns, one START/SAFE, branching narrow trails and bypass protection. All permitted cells (both complete triangle faces) and four-edge connections must meet the shared 20-degree rule. Place endpoints/spawn footprints on suitable connected ground; use bounded deterministic terrain/network retries and validate final metadata, all spawns and alternate connections. Limited blended grading is permitted, but the current implementation uses zero grading to preserve landforms. Preserve explicit historical profiles, fuel streams outside final carving, simulation rules and fixed-map timings. New layouts/timings need new evidence. Terrain/overall appearance remains unaccepted. Dressing/assets are next; no water/buildings/weather, slope simulation, dependency changes, merge/push/deploy.

## 2026-11-04 — Approved isolated terrain/art prototype

Preserve uncommitted terrain-aware trails as an explicitly unaccepted WIP checkpoint, then explore three small landscapes on a separate prototype branch: rolling woodland, irregular plateau with a gradual approach and rugged asymmetric ridge with a lower dry channel. Each needs two seed variations, consistent new reusable woodland/grass/rock art, truthful slope/traversal information and overview/detail views. Earlier gentle-hills-only and exact layout-preservation safeguards are superseded for this isolated prototype only; the normal generator and simulation are preserved for comparison. Assess installed Gaea and use a small export experiment if an interface is accessible; record exact limitations rather than claiming success. No full generator rewrite, required fire/agent integration, water/bridges/waterfalls/weather or competing toolchain installs. Prototype remains uncommitted; human visual acceptance pending; no merge/push/deployment.

## 2026-11-04 — Approved natural-variety and traversal-scan refinement

Checkpoint the original six studies after recording the user's controls/layout confirmation and low-poly art-direction approval. Terrain variety/surface detail remain unaccepted; the old overlay did not establish traversal validation. On the isolated prototype, compose reusable irregular hills/ridges, broken tablelands, localized variable shelves, valleys/basins, flatter areas and optional branching descending dry cuts. Include edge/corner features and varying relief without forcing every feature into every seed. Expose at least 12 deterministic combinations, rendering one at a time; retain current artwork/materials for comparison. Research supplements the user's brief, not real terrain import or erosion simulation.

Replace the old overlay with surface-following pale suitable dots, yellow/orange near-limit triangles and blocked red X markers, plus exact inspection reasons. Physical slope/walkability and Path-first access remain distinct; blocked does not mean lethal. A brief T/button scan may fade, with a static reduced-motion treatment. Keep the normal app, simulation and dependencies unchanged. One bounded installed-Gaea GUI attempt is authorized; no successful export may be claimed without an actual result. No production generator adoption, water/bridges/buildings, fire integration or new agent mechanics. Refinement remains uncommitted pending human review.

## 2026-11-04 — Focused Gaea trial authorization

Reuse or launch one installed Gaea instance; use a compatible small example to export actual height/mask data and verify usable files. Add only an isolated comparison option to the existing prototype, preserving all studies and the normal app. Document external source, resolution, scaling and edition/usage limits. No repeat of the unsuccessful Mesa CLI migration loop, dependencies, full generator adoption or simulation integration. Keep all changes uncommitted on the current branch; no switch/merge/push/deploy.

## 2026-11-08 — Approved prototype detail/material/scan refinement

Checkpoint positive procedural/Gaea assessment while retaining pending surface-detail and scan acceptance. Compare 129/257 Gaea surface corners sampled from the original export, with matched world size/range/camera/lighting and separate unchanged coarse traversal cells. Displayed geometry must drive picking/object placement/glyph positions; report fine versus coarse slopes explicitly. Replace per-cell patchwork with coherent stylized surface detail and layered cutaway finish across studies, preserving shapes, classifications and horizontal dressing. Correct sparse trail scan coverage/ambiguous offsets using actual rules, visible clicked footprints and separate slope/physical/Path-first reasons; red remains nonlethal. No normal-app change, generator adoption/new recipes, Gaea authoring, simulation integration, asset expansion, water/buildings or new dependencies. Leave refinement uncommitted for review.

## 2026-11-08 — Approved prototype slope capability trial

After checkpointing mesh/material/scan feedback, raise only prototype maximum terrain capability to50°. Pale0–20°, triangle above20–50° when otherwise physically clear, red above50° or another physical blocker. Apply capability to cell/edge/connectivity validation and preserve separate Path-first explanations. Dense forest/rocks remain blocked; canopy overlap does not block trails. Preserve gentle approach construction, exact terrain/trails, classifications, vegetation, materials and both displayed Gaea samplers. Label illustrative trial; no production navigation, fire, agent, climbing, speed/stamina or dependency changes. Leave trial uncommitted; no merge/push/deploy.

## 2026-11-08 — Future Flexible brush decision (not implemented)

Fully consumed, burned-and-cooled brush should become traversable in future Flexible navigation. Path-first stays trail-only. This records a future policy decision, not a current simulation/prototype implementation or a change to the 50-degree trial.

## 2026-11-08 — Approved prototype substrate refinement

After checkpointing the accepted 50-degree trial, refine only isolated surface materials across procedural/Gaea studies: compacted dirt/selective gravel/local wear, calmer broad meadow variation, distinct forest litter/earth, directional weathered rock/earth, and irregular soil-over-bedrock cutaway layers. Optional subtle fossil dressing is not required. Preserve terrain/mesh choices, all models/placements, classifications, scan/50-degree rules and normal application. Original or licensed artwork only; no unapproved dependency. Matched camera/lighting comparisons and human material acceptance remain required; no new behavior/full-map adoption.

## 2026-11-08 — Approved regional cover and exposed-face prototype refinement

After preserving the prior material checkpoint, use coherent seeded surface regions for varied green/earth/litter woodland and earth-dominant/gravelly/worn trail sections. Add fitted fractured faces/outcrops only inside already-blocked exposed rock footprints, clear of permitted trails; preserve logical ground and correct picking. Retain mixed earth banks and distinct boundary cutaways. No authoritative heights, classifications, layout, vegetation, 50-degree scan/policy or production behavior changes. Final appearance needs human review. No new dependencies, terrain recipes, models, fossils, water/buildings or full-map adoption.

## 2026-11-08 — Selective prototype correction

Supersede only the new angular rock formation/fragment experiment and dedicated integration/picking/tests. Restore face geometry and ground-only picking at1bf0c42, preserving prior picking fixes, materials, terrain, older boulders and regional ground/trail variation. Woodland must retain brown/litter-dominant outcomes alongside green/mixed regional cover, without compulsory tree-centered brown patches. No further experiment or full manual acceptance inferred.

## 2026-11-11 — First Beta integration: simulator surfaces

On feature/beta-visual-integration from 87e2eb7, reuse the prototype regional woodland/meadow/earth/litter, dirt/gravel/wear, exposed rock/earth and layered cutaway finish on normal 104×104 generated environments. Keep exact authoritative ground, terrain/fuel/trail categories, vegetation artwork/placement, generation version/streams, agents, camera, picking, fire timings and navigation. Prototype 50-degree capability is not adopted; production trails remain 20-degree constrained. Preserve brown/mixed/green woodland outcomes and keep rejected fragments removed. Bind surface burning/hot/cool presentation to existing simulation changes; reset restores regional finish and regeneration is deterministic. Gaea/prototype stay separate, fixed fixture remains unchanged. Pending human validation; no commit/merge/push/deploy. Agreed November 12 priorities are surfaces, then improved vegetation with lifecycle support, then validation/deployment/submission under separate authorization. This increment implements surfaces only.

## 2026-11-11 — Approved Beta vegetation integration

After checkpointing user-validated surfaces at 9439bd6, stay on feature/beta-visual-integration. Reuse accepted fuller low-poly tree variants and grass tufts, with distinct original brush/shrubs. Adapt deterministic render-only scale/density, preserve readable trails/agents/endpoints and fuel-cell ownership, and anchor upright models to authoritative heights. Burning trees retain standing geometry until fuel exhaustion; then show charred remnants. Grass/brush darken/burn out; cooling clears active indicators; reset restores original geometry/colors/placement. Flames follow each model’s actual base/height/scale. Use instancing/shared resources and existing session disposal. Preserve exact generation/fuel/physical walkability, A*, awareness, speed, fire/hazard/loss rules and timings; foliage is not a collider/picking target. No Gaea terrain, landform compositions or 50-degree policy adoption, rejected fragments, new dependency, merge/push/deploy. Leave vegetation implementation uncommitted for human validation.

## 2026-11-11 — Approved Beta landform-composition integration

After vegetation checkpoint 38010a2 (all four user-reported functional passes, with sparse forests/pale clearings/production terrain still unresolved visually), reuse actual prototype landform operators in 104×104 normal maps. Keep 0.5-unit cells, 20 agents, one START/SAFE, terrain-first branching narrow trails, useful optional loops/bypass protection, all spawn connectivity and production 20° complete-face/edge limits. Compose varied hills/ridges, irregular tablelands/terraces, basins/flatter blends and dry cuts at full-map scale; terrain-only bounded retries must not flatten away major forms. Retain shared NW–SE surface sampling for objects/agents/picking, existing lifecycle/reset and session failure/cleanup behavior. Improve render-only woodland scale/density and honest nonfuel earth/gravel presentation. Version current generation separately and preserve explicit historical/fixed scenarios. No 50° capability, water/bridges/buildings, new agents/fire animation, dependencies or Gaea runtime. Optional Gaea remains offline authored comparison; no additional authoring needed for this integration. Leave changes uncommitted for human visual review; no merge/push/deploy.

## 2026-11-12 — Bounded terrain/presentation refinement

The user observed meaningful seed variation; familiar landforms are acceptable. Do not diagnose a seed-generation bug or redesign the generator. Earlier vegetation validation remains passed; the latest terrain-integration checklist is not fully confirmed. Correct clearing/obstacle ground transitions and coherent bedrock treatment without changing fuel, physical walkability or trail footprints; preserve old boulders and keep rejected fragments removed. Extend existing silhouette controls under a versioned profile and retain historical v9. Keep terrain-first routing, all-spawn/bypass protection and production20-degree constraints. Match prototype/production comparison camera scale, lighting and color settings explicitly; report any remaining mismatch. Preserve vegetation artwork/lifecycle, dimensions, simulation rules/timings and isolated Gaea. No new assets, exports, water/buildings or unrelated features. All changes remain uncommitted on feature/beta-visual-integration.

## 2026-11-12 — Approved fire/exposed-surface agreement

Record v10 checklist as user-reported passed. Correct the seed7/(37,80) bare-face fire disagreement first. Explicit bare mineral/rock surfaces must be nonfuel, reject ignition and omit vegetation; plateau tops and continuously vegetated slopes can burn. Do not turn every steep cell into nonfuel or use the agent walking limit as a fire barrier. Preserve physical walkability, navigation connectivity, existing fire/agent rules/timings and historical fixtures; version changed fuel generation. Use an explicit edge barrier only if disconnected surface geometry requires one. Current continuous heightfields need nonfuel face coverage rather than a new fire-angle rule. Rendering must not imply nonburning faces are burning. Ground-patch/shrub-variety/trail-readability feedback stays pending. No comparison trials, new assets, commits or publication during this bounded correction.


## Approved selected production direction — 2026-11-12

Checkpoint existing comparison/shadows, then integrate curated Kenney temperate vegetation with FireFront palette and deterministic regional woodland characters. Preserve per-cell fuel ownership/lifecycle/reset, existing boulders/materials and validated bare-mineral fire agreement. Scale remains provisional, not globally reduced. Production targets Smooth257surface corners over unchanged104²logical cells, using continuous analytic landforms and true displayed-surface20°routing/spawn/bypass validation; no50°trial adoption. Changed layouts are versioned with historical replay retained. No new simulation rules/timings/dependencies, water/buildings or publication. Checklist mostly passed is not blanket acceptance of this integration.


## Subsequently approved Assignment 5 functional increment — 2026-11-12

Add setup-selectable A* / Dijkstra, locked during a run. Both use the same
unit-cost, edge-sharing Path-first graph and Global/Local hazard knowledge.
Dijkstra has zero heuristic; A* uses minimum Manhattan distance to permitted
known-safe goals. Arrival at any safe endpoint evacuates an agent. Hazards can
invalidate a destination and cause replanning without granting Local remote
knowledge. Preserve emergency buffer escape and direct-active-fire-only loss.

Normal generated maps target 2–3 origins and 2–3 safe destinations with 20 agents
total. Every spawn/entrance initially reaches safety under production's 20°
trail constraint. Facilities have blocked nonfuel footprints and connected
outside entrance/assembly/arrival cells; no interior spawning. Buildings are
nonburnable for this increment; fuel/destruction is separate future work.
Use original simple structures if suitable curated buildings are not readily
available. Preserve accepted ground, Kenney woodland, fine terrain, shadows,
fire/reset/camera behavior and historical fixtures. No water/bridges or unrelated
navigation redesign. The user subsequently reports the full functional checklist passed; exact timings are not inferred.

Ground correction status: the user explicitly accepted its corrected appearance
and blending; earlier pending visual status for that correction is superseded.


## Endpoint-count correction approved — 2026-11-12

Normal generated profiles must have originCount >= safeZoneCount. With current
ranges, permitted combinations are2origins/2safe,3origins/2safe,3origins/3safe.
Keep20agents, initial per-spawn reachability, planners/awareness and failure
handling unchanged. Version affected layouts and preserve v13 replay. Camp
artwork remains deferred until the next original camp reference; existing safe
destinations remain functional. The preceding functional checklist passed,
as reported by the user; the count correction needs its own review.


## Safe-camp visual pass authorized — 2026-11-12

The user confirmed the camp reference image is already attached and instructed
continuation. This supersedes the earlier deferral. Use the existing licensed
camp subset and simple original pavilion/seating to distinguish safe destinations
from origin cabins. Preserve existing blocked footprints and outside arrival,
20 agents, v14 count correction and all simulation/navigation/terrain behavior.
Camps remain nonburnable; the fire ring is unlit. No interiors, new capacity rules,
water/bridges or map expansion. Camp visual acceptance remains pending.


## Safe-camp scale/layout correction approved — 2026-11-12

The compact camp appearance is rejected; functional acceptance remains separate.
Supersede the old3×3safe footprint with a real, modestly irregular world-radial
clearing reserved on gentle terrain, plus a complete two-cell nonfuel setback.
Size against the0.42-unit agent, with room for20agents, an open assembly, human-
scaled shelter/tents/seats, partial fencing/open approaches, one safe marker and
optional unlit ring outside assembly. Only safe destinations become camps;
origins retain cabins. Clearings/setbacks contain no burnable vegetation and use
accepted continuous material blending. Structures/blockers cannot obstruct
arrivals or preserved trails. Keep origin>=safe counts,20agents, planners/awareness
and failure retention. V15arrival moves into accessible camp assembly cells;
no capacity or destruction system. Historical fixtures are explicit. Human visual
review is pending; no water/bridges, merge, push or deployment.


## Seeded water and bridges approved — 2026-11-21

Normal generated maps may contain terrain-shaped water with blended banks.
Open water rejects ignition, does not transmit surface fire, and blocks
walking. Trail crossings retain a visible bridge and slope-checked approaches.
Agents follow the deck surface, and both planners use the same crossing cells.
Protect safe camp setbacks and preserve initial camp reachability for all 20
spawns. Keep the accepted v15 profile available for comparison.

## Assignment 6 feature and peer-playtest checklist

This extends the Assignment 4 procedural environment and fire/navigation
scope and the accepted Assignment 5 beta release recorded in progress.
The latest statuses below supersede earlier MVP deferrals.

- **Accepted:** Wooden bridges with section fire, structural collapse and
  reset. Preserve Path-first trail slope, camps, and both planners.
- **Accepted:** Wind direction, wind speed and temperature affect fire exposure.
  All three are adjustable before ignition and during a run. Reset preserves
  the settings. Neutral defaults are calm wind and 20 °C. Use matched trials
  to compare settings. Existing fuel and contact rules still apply.
- **In review:** Flexible alongside default Path-first. Select before
  ignition; the choice locks during a run and survives reset. Keep generated
  trails at 20°. Flexible permits eligible off-trail ground and fully
  consumed, cooled brush up to and including 40° on the displayed surface.
  A* and Dijkstra use the same graph and authoritative movement checks.
  Local agents learn about cooled brush in sensing range. Physical blockers,
  open water and collapsed decks stay closed. Cooled forest remains blocked
  under the settled rule. The standalone prototype retains its 50° trial.
- **Manual checklist passed for v18:** Seeded rivers with blended banks and usable
  crossings. V19 adds a narrow-channel fallback for review. Ponds and dry maps
  remain available.
- **Pending trial:** 104×104 versus about 147×147 logical cells at the same
  cell size, roughly double the area. Render-mesh resolution is separate.
  Compare generation time, reachability, responsiveness and evacuation
  duration before changing the default.
- **Pending:** correctly scaled human agents and visibly animated fire suited
  to grass, shrubs, trees and decks. Preserve lifecycle and reset.
- **Pending release and study:** freeze one build, verify onboarding, prepare
  the side-by-side feedback form, and test with at least five classmates
  outside the team. Verify the roster privately. Separate written self-reports
  from observed behavior. Assignment 6 PDF needs schedule, release notes,
  live/public source links, study results and 3–5 evidence-based Assignment 7
  actions. Freeze and recruitment need scheduling before submission.
- **Optional:** Humidity and multiple ignitions.

### Modular origins review

The opt-in v26 profile keeps two round safe camps and either two or three
distinct origin buildings. The selected floor plans determine each
occupancy range. A seeded assignment fills exactly 20 places within
those ranges. Buildings remain blocked and nonburnable. In v26, hikers
wait inside and cross the visible doorway in a queue before handing off
to the selected planner on the public trail. The interior is a ground-floor
aisle, including in two-floor buildings. Historical profiles retain their
original spawns and artwork.

### Origin fire review

The opt-in v27 profile keeps the v26 terrain, round camps and origin
occupancy. Each map uses both Kenney architectural families. A side or
rear wall may catch from vegetation at a shared cardinal edge when the
ground and foundation differ in height by at most 0.25 m. Open water,
bare gaps and recessed fronts provide no contact. Origin ruins remain
blocked and lethal until reset. Occupants can still depart a burning
origin before collapse, while the exact threshold and exterior approach
are outside the structure hazard. Exterior vegetation keeps its ordinary
fire and navigation rules. Ruins add no new fire spread after collapse.

### Vegetation lifecycle artwork review

Increment 1 is rendering only. The v28 profile preserves the v27
simulation and replays. Keep plant-specific debris in place through
cooling, fade ember glow on simulation time, and feather burn coverage
against the actual curved tread. Debris follows fuel ownership and has
no collision or fuel effects. The user accepted v28 vegetation visuals.
Remaining uniform ember spacing is deferred.

### Origin collapse review

The opt-in v29 profile keeps v28 terrain, camps, occupancy and doorways.
Each origin has a seeded finish and separate simulation-time deadlines for
interior lethality and structural collapse. Queued occupants can exit until
7.5 seconds after ignition. Hikers who reach the sill are outside that
cutoff. Re-entering a burning structure or a hot ruin remains lethal.
The timber design determines when the structure collapses, between 18 and
29 seconds after ignition. The original six-second outward ignition window
preserves exposure to surrounding vegetation. Design-specific ruins stay
lethal until reset without preventing the run from finishing.

### Hiker response review

The opt-in v30 profile uses the v29 map and building timers. Active hikers can
show a brief seeded response to nearby burning fuel when it blocks their
next step or advances a buffer onto their position. Local mode requires
the fire source to be in sensing range. Each encounter gets a single draw.
Reduced motion uses a held pose. The reaction has no effect on movement,
yielding, outcomes or evacuation status.

Both planners can use a seeded hiker preference where safe routes tie on
cost. The same preference applies to equally short exits from the existing
buffer escape. A selected escape continues while legal. The v29 profile
retains its original route choices. The proposed soul effect remains pending.

### Assignment 6 playtest interface

The sidebar follows the current run phase. The ignition and start actions
give way to running status and locked setup, and finished runs provide
results and scene inspection. Weather, reset and counts remain accessible.
Before a run, setup explanations are optional and A* remains the default.
Map and fuel details are collapsed initially. Ignition feedback stays visible
outside the disclosure.

The optional tour starts with the player's objective and can be replayed
from Help. The map provides Pan and Orbit modes for primary-button and
one-finger drags, zoom buttons, scroll and pinch zoom, and keyboard controls
when focused. Legacy mouse bindings and the camera-only R shortcut remain.
Tap recognition is shared between ignition and survivor selection to reject
drag and pinch releases. The simulator and v30 replay retain their rules.

### Opt-in 144 × 144 review

The expanded review profile uses 144 × 144 logical cells at 0.5 world units
per cell. Keep all twenty hikers, two camps, two or three distinct origins,
and the existing slope, hazard, fire and bridge rules. Routes to safety are
required at generation time. The 104 × 104 v30 profile and earlier seed
replays stay available. The expansion is local. Laptop play was reported smooth. Mobile is untested.

### V32 terrain variation review

Opt into `waterways-terrain-v32` on the same 144 × 144 map scale. The seeded
landscape can be rolling woodland, an asymmetric basin, or a lowland with
a wooded shelf and one or more tapered ridges. Waterway placement and
terrain-checked trail construction still use the v31 systems. Exposed
mineral slopes can take embedded Kenney outcrops where the displayed
surface supports them. Preserve the existing population, camp and origin
counts, 20° trail and 40° Flexible limits, and fire, weather and
evacuation rules. V31 remains separately replayable.

### V33 summit terrain review

Opt into `waterways-summits-v33`. Ridge-and-shelf landscapes combine the
v32 terrain with a locally prepared Gaea heightfield for the upper summit.
The wooded shoulder and lowland remain available to checked route
generation. Rolling woodland and asymmetric basins keep their v32
terrain. Preserve 144 × 144, twenty evacuation agents, camp rules,
the 20°/40° traversal limits and existing water and bridge behavior.
Keep the authored comparison local and vegetation wind deferred.

### V34 lakes and meaningful crossings

Opt into `waterways-lakes-v34` for seeded ponds, medium lakes and large
lakes at the 144 × 144 scale. Fit elongated valley lakes, asymmetric coves
and broad basins with narrow arms to low terrain. Pair an eligible lake
arm with a straight trail reservation when crossing it helps a real
origin-to-camp route. Preserve rivers, receiving lakes, dry maps,
nonburnable and impassable open water, wooden deck behavior, both slope
limits, camp setbacks and all twenty initial evacuation routes.

Later increments cover large-rock and cliff-face variety, then tributaries,
stronger meanders, oxbows and terrain-supported waterfalls or cascades,
then continuous vegetation wind.

### V35 mountain shelves and cliff formations

Opt into `waterways-mountains-v35` for a wider wooded middle shelf on
the ridge family, with a validated contour trail, an interior summit
and embedded outcrops. Keep gentle layouts, the v34 water profiles and
the seed 13 crossing. Preserve the 20° trail and 40° Flexible limits,
the camp setbacks and initial routes for all twenty agents.

For the next waterway pass, tally ponds, medium lakes and large lakes
across consecutive seeds and distinguish intentional lakes from river
fallbacks. Show two similarly sized lakes with distinct valley and
irregular cove shorelines. Keep bridged large lakes occasional and let
some trails follow the shore. Tributaries, stronger meanders, oxbows
and terrain-supported waterfalls or cascades follow, along with
continuous vegetation wind.

### V36 procedural terrain baseline

Use `waterways-procedural-v36` as the accepted procedural terrain
baseline. Preserve v31, v34 and v35 as explicit historical replays.
Keep 144 × 144 logical cells at
0.5 world units and the 355 × 355 smooth surface samples.

Compose hills, ridges, terraces, tablelands, shallow basins and locally
tapered cuts from the v31 operators. Include gentle woodland and branch
some dry cuts. Reserve on-shelf trail segments only when the sampled
surface connects them to the trail network at 20°. Occasional selected
ridge seeds may use the prepared Sandstone Butte summit, with a fully
procedural option when the height data is unavailable.

Retain v34 waterways and clearances, wooden deck behavior, two safe
camps, two or three origins, and legal initial routes for all 20 agents.
Keep the 20° trail and 40° Flexible limits and the existing simulation.
The roughly 50 distinct Gaea landforms are a separate offline
deliverable with their own provenance and review.

### V37 landform relationships review

Use `waterways-landforms-v37` for the local review. Keep the accepted
v36 baseline available under its own generator identity. Extend the same
144 × 144 procedural ground with optional seeded ridge forks, foothill
tapers and saddles, broken plateau rims with partial shelves, and cuts
between hills or out of one side of a tableland. Let compatible features
coexist. Retain gentle and ordinary maps. Keep the existing authored
summit selection, waterway and bridge rules, fire and evacuation behavior,
the 20° trail and 40° Flexible limits, and all 20 initial evacuation routes.

### V38 plateau relief and woodland boulders

Use `waterways-boulders-v38` for local review. Keep v36 and accepted
v37 replayable. Compare independent plateaus using local rise as well
as top elevation and keep related shelves with their parent. Use
licensed, visibly different terrain-fitted boulder silhouettes with
matching blockers. Retain the small-stone scatter, protected approaches,
the 144 × 144 map, the two slope limits, all 20 initial routes, and the
existing Gaea, waterway, fire and bridge behavior.

The next terrain deliverable is roughly 50 distinct Gaea landforms
built or sourced offline and reviewed in batches. Waterways follow.
Compare proposed versus accepted river locations to investigate the
user's observation that many rivers appear in columns 2–3 or 8–9 of an
imagined ten-column map. Use real river layouts to study interior and
diagonal courses, meanders, tributaries, oxbows, and terrain-supported
waterfalls or cascades. Retain varied lake sizes and shorelines.
Continuous vegetation wind remains on the roadmap.

### V39 first playable Gaea batch

Retain V38 as a replay and use waterways-gaea-v39 for the local
review. Use independent offline height exports as occasional
features on the existing procedural surface. Fit them by shape and
site before routing and settlement placement, keeping the 20° trail
and 40° Flexible limits and all 20 initial evacuation routes.
Fetch only the selected height file for each map. Keep ordinary
procedural seeds and track Sandstone Butte separately. See the
[Gaea catalog](gaea-v39-catalog.md). Waterway rules, boulder tuning
and vegetation wind remain outside this increment.

### V40 original Gaea batch

Use waterways-gaea-originals-v40 for local review. Keep the V39
example-derived batch replayable for local review only. Author and
retain five independent editable Gaea graphs, with export provenance,
build records and asset sizes. Screen placements against the existing
procedural relief before fetching height data. Reject unsuitable
sites and retain purely procedural seeds. Preserve dimensions, slope
limits and initial evacuation reachability. See the
[Gaea V40 catalog](gaea-v40-catalog.md). Waterways and vegetation wind
remain queued after terrain.

### V41 elevation-aware evacuation review

Use waterways-elevation-v41 for local review. Keep V40 available for
replay. On suitable existing terrain, rank some camp and origin
approaches by relative height or position across a ridge. Permit an
optional mountain link if it gives a useful route over the displayed
terrain. Keep the usual 20-degree trail checks. Only marked mountain
sections permit up to 40 degrees in the direction of travel, including
movement between cell centers and turns along the drawn tread.
Flexible ground retains its existing 40-degree rules. Keep two safe
camps, 20 agents, seed determinism and all initial routes. Keep the
established terrain, waterways, bridge rules and fire behavior.
In V41, an arrival releases evacuation-traffic occupancy immediately
and remains visible at camp. Keep the approach clear by placing the
arriving model inside the camp before its usual settling behavior.
Keep physical queueing for approaching agents and preserve historical
review behavior. Additional Gaea exports, waterways and vegetation
wind remain queued.

### V42 original Gaea landforms

Use waterways-gaea-v42 for local review and retain ebc4656 and the
V41 profile for replay. Build five distinct editable original Gaea
graphs. Retain native build evidence and record source and runtime
hashes, sizes and use terms. V42 uses the same seeded procedural
ground and route validators as V41, then selectively places one
catalog export where it fits. Include all 16 local forms, counting
Sandstone Butte once, and track publication permissions separately.
Retain procedural-only seeds and preserve
procedural outcomes, the V41 camp arrival behavior, and navigation
limits. Leave waterway and wind rules for separate increments.

### V43 natural hillside tread

Use waterways-natural-tread-v43 for local review. Retain corrected V42
at fd2ca49 for replay. Use V42's ground, Gaea selection and trail
connections. Refine the physical line of selected hillside bends
inside their legal corridor. Leave direct clearing runs and protect
junctions, bridge decks and approaches, doors and camp entry.
Render and walk the same sampled curve through suitable bends across
adjoining trail cells. Check the displayed surface at 20 degrees for
ordinary trail and at 40 degrees for mountain links.
Keep Flexible off-trail policy and fire hazard rules. Waterways,
new Gaea assets and vegetation wind remain separate.

### V44 natural trail layout and shore finish

Use waterways-natural-layout-v44 for local review and keep V43 at
42ae070 for replay. Select multi-cell trail alignments from the same
terrain and protected map features. Accept a sweep only where its
corridor is connected and has clearance and valid travel grade. Use
the same tread for rendering and walking. Preserve straight paths
where suitable, ordinary trail at 20 degrees, and designated
mountain tread at 40 degrees. Keep fire, bridge and access rules.

Feather the visual burn edge on the dry side of protected surfaces.
The water geometry, ignition eligibility, movement barriers, and
fire states remain authoritative. Keep the persistent bones marker,
one-time loss counting and reset. Keep Gaea site selection separate.

The revised V44 also requires an ordinary trail sweep to clear the
full rendered tread width, and keeps the existing fixed camp, bridge
and junction connections. The departing soul is deferred. A future
effect should look gentle and upright, visibly leave the ground, and
rise for 4–5 simulated seconds at normal gameplay zoom.

### V45 Gaea terrain-fit review

Use waterways-gaea-fit-v45 locally and preserve V44 at 72c1c3c.
Compare viable sites across the existing 16 exports on a coarse
descriptor of the procedural terrain. Score shape requirements on the
same scale and settle close fits with stable seeded form and site
identifiers. Preserve the option to stay procedural. Request the
selected export only after site selection. A placement belongs to
the terrain candidate that was surveyed.

Reuse V44 trail, bridge, shoreline, fire and evacuation rules.
Keep Gaea export sources and publication permissions as recorded in
the existing catalogs.

### V46 Gaea route forms review

Use waterways-gaea-routes-v46 locally and keep V45 at 2f8116d.
Add the five original Gaea exports to the shared site scoring rules.
Keep a selected placement tied to its surveyed terrain and use the
existing route, water, fire and navigation validators. Count forms as
completed only when they appear in successfully generated maps.

### V47 river placement review

Use `waterways-river-placement-v47` locally. Preserve V46 at `4656ef6`.
Explore terrain-compatible river corridors in the interior as well as near the
edges. Inspect centerline positions and crossing failures on paired terrain
before judging diversity. Keep the water validators, intentional lakes, dry
maps, Gaea selection and historical profiles.

### V48 river outlets review

Use `waterways-river-outlets-v48` locally and preserve bounded V47 at
`ddd0bb7`. Consider adjacent map edges where the terrain supports descent.
Reuse a usable trail crossing and try a bounded replacement of a flooded
bend or fork before discarding that candidate. Preserve the starting routes,
slope limits, wooden bridge lifecycle, and trapped outcomes during fire.

### V49 lake variety review

Use `waterways-lake-variety-v49` locally and keep V48 at `a3a4b26`.
Survey local basin relief to fit shoreline size and orientation. Reuse
the existing shoreline, terrain grading, bridge and initial-route rules.
Keep pond and inlet replays. A short replacement crossing for a flooded
trail must pass the existing slope, setback and route checks.

### V50 water bodies review

Use `waterways-water-bodies-v50` locally and preserve V49 at `7889c83`.
Fit crossings to the existing channel width. Two separate existing trail
crossings may retain two bridges. An optional secondary pond must stay
separate and clear of the trail, camp and primary water reservations.
Keep route costs, Flexible traversal and bridge burning intact.

### V51 tributary review

Use `waterways-tributaries-v51` locally and preserve V50 at `399b702`.
Keep the primary water system and consider at most one smaller downhill
branch. Its mouth must meet the main channel at compatible water levels.
Retain both the original bridge rules and every legal starting connection.

### V52 natural water review

Use `waterways-natural-water-v52` for local review and preserve V51 at
`fa14395`. Fit river width and bends to the local terrain and give smaller
tributaries a continuous join. Survey a secondary pond's own banks. Keep
the bounded searches, water reservations, slope and fire rules.

### V54 cascade and waterfall review

V54 (`waterways-cascades-v54`) uses the verified V52 map at `3376a0b`.
Survey the already accepted river and tributary surfaces for short
downhill reaches. A single sharp lip qualifies as a waterfall only if
there is a flatter approach and receiving reach. Keep at most two
strong sites on a map and suppress the effect at bridge landings.
Use the original clipped water surface and limit the moving streaks
and foam to that surface. The terrain, water cells, bridges, trails,
routing, and fire simulation follow V52.

### V55 current and oxbow review

Use `waterways-motion-v55` for local review. Preserve V54 at
`72722e6` and the V53 experiment at `57e8b94`.
Draw ordinary currents and lake ripples on the existing clipped water
mesh. Blend channel direction through bends and into the receiving
water at joins. Preserve the cascade effect and reduced-motion behavior.
Animation never alters logical water or terrain.

Consider an optional tight meander only on surveyed low floodplains.
The proposed full bend must first pass active-river validation. Reuse
the V53 cutoff and dry-strip checks, and keep the ordinary waterway
when the shortened channel and abandoned pool cannot coexist with
the existing infrastructure and starting networks.

### V56 vegetation wind
Use existing weather for rendering-only vegetation motion. Ground plants
and trunks stay anchored. Respect reduced motion and keep the animation
choice through reset and regeneration. Preserve the V55 replay and all
simulation outcomes.

### V57 vegetation fields
Make dense grass and shrub variety opt-in through waterways-fields-v57.
Keep fields seeded, instanced, and clear of trail and protected
approaches. Reuse V56 wind and reduced-motion controls. Vegetation art
inherits cell ownership and changes no fuel or traversal rules.

Fill all eligible cells within a designated dense stand. Use shorter
understory between varied taller blades and reserve pale heads for
seeded subregions. Keep logical nonfuel seams and protected approaches.

### V58 animated fire
Use waterways-fire-v58 for local review. Drive flame deformation and
bounded smoke from existing fire states and wind. Respect pause and
reduced motion, keep route and agent silhouettes readable, and preserve
the entire V57 simulation replay.

Explain when the system reduced-motion setting pauses weather effects.
A user can temporarily opt into full wind and fire motion for the
current session while retaining separate control of vegetation motion.

V58 uses age-driven layered flames, separate smoke opacity, finer
vegetation silhouettes within the existing footprint, and optional
brief ground streaks under wind. All are presentation-only.

V58 presents soft flame layers from multiple camera angles, taller
bounded charcoal smoke, and optimized CC0 vegetation. Lightweight
graphics caps presentation at 60 FPS and scales the framebuffer to 75%.
The simulation clock and rules stay independent.

Join the visual bases of adjacent actively burning vegetation while
keeping isolated ignitions distinct. Keep the base on burnable ground.
Use overlapping woodland smoke layers under the existing budget and
retain the slower response of older smoke during reversals.

Use a fuller lower flame over active ground, retain the actual gaps,
and anchor the upper flames to the burnable vegetation and structures.
Wind streaks are automatic and scale with weather speed.

### V60 environmental motion

The V60 preview groups water, wind, flame and smoke motion under Full
environmental motion. It honors reduced motion unless the user enables
the session override. A motion-off fire remains visible and simulation
updates continue. Water visuals follow the seeded surface and masked
reaches without changing water, terrain, bridges, fire or outcomes.

### V61 uplands and waterfalls

Prefer an occasional broad connected highland with an irregular rim,
usable shoulder and lower drainage. Preserve ordinary terrain modes,
slope limits and connected camps. Distinguish sharp, connected drops
from cascades on gentle grades. Reuse the environmental motion controls
and keep the water geometry, masks and bridge checks in agreement.

### V62 evacuation readability

Keep departure and safe-zone markers distinguishable at overview and
camp zoom by shape, icon and text. Distinguish an actual queue at an
open crossing from the trapped state. Camp dressing may vary if it
stays within existing prop clearance and leaves routing and simulation
behavior unchanged.

### V63 shelter capacity

Each starting agent must be assignable to a reachable shelter vacancy
under both navigation modes. Reserve vacancies atomically on admission.
Replan to an available reachable shelter if the previous choice fills.
Make exhaustion of reachable space visible. A full bunker only closes
once all admitted agents have cleared the doorway. Reset clears
admissions and reopens doors.

### V64 ignition and survival

Normal allows one ignition. Be the Devil allows any number of distinct eligible
ignitions before Start and additional ignitions on the next fixed simulation
step during a run. Both modes obey the same fuel eligibility rules. A seeded dry
straw section may let fire spread along an ordinary trail, using grass fuel.
Close active fire can drain health on unburned ground over simulated time.
Moving away stops damage. Being Trapped alone causes no damage. The existing
direct-flame and structure-contact rules still apply. Reset restores health.

### V65 agent experience

Keep the V64 ignition flow. Use seeded pace and risk preferences within
existing movement rules. Show the selected agent's route and current thought
through Inspect agent. Tie thoughts to events the agent knows or witnesses.
Full-shelter thoughts may mention an alternative only once a route is found.
Use occasional, loosely spaced flocks with at least eight birds, two distinct
silhouettes and staggered wingbeats. Respect reduced motion. Night mode only
changes presentation. Enhanced graphics stays deferred.
