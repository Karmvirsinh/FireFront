# FireFront progress

## 2026-10-04 — Earlier environment setup (reported in this chat)

- Selected folder: `FireFront/ (project root)`.
- Earlier inspection reported an empty folder, no Git repository, Git 2.49.0.windows.1, and only Codex's bundled Node.js v24.19.0 available on the agent PATH; npm was unavailable.
- Earlier setup reported no regular installation in standard locations or Windows/winget records. Installed the official Windows x64 Node.js v24.21.0 LTS ZIP with npm 11.19.0 under `%LOCALAPPDATA%\Programs\nodejs\node-v24.21.0-win-x64`.
- Earlier setup reported matching the archive SHA-256 against the official checksum and appending the installation directory to the user PATH while preserving existing entries. Codex's bundled runtime was left unchanged.
- Fresh terminals use the updated Windows PATH; fully restart Codex for its inherited environment to refresh. Codex may still select its bundled runtime internally.

## 2026-10-04 — Documentation and local version-control increment

Acceptance criteria: create the five requested setup files, accurately record scope and status, verify ignore behavior, review the staged diff, and save a local checkpoint on `main` using the existing Git identity. Stop before application scaffolding.

### Changes

- Added `AGENTS.md`, `docs/requirements.md`, `docs/progress.md`, `README.md`, and `.gitignore`.
- Recorded the midterm MVP, acceptance scenarios, unachieved performance target, excluded later scope, implementation direction, and Assignment 3 deliverables.
- Established bounded increments, separation of simulation/rendering/UI, preservation of work, human validation, and Git checkpoint rules.
- Initialized local Git on `main`; no remote or publication requested.

### Checks performed in this increment

- Confirmed the working directory is the selected FireFront folder; it was empty, including hidden files, and was not inside a Git repository.
- Verified the regular Windows Node.js v24.21.0 and npm 11.19.0 using the saved machine/user PATH in an approved process outside the sandbox. PowerShell resolved `node.exe` and npm's launchers in the regular installation directory; `process.execPath` confirmed that Node executable.
- Verified Git 2.49.0.windows.1. Existing author identity is configured; no identity or global Git settings were changed.
- The agent's inherited sandbox PATH still selects the separate Codex runtime; executing the regular installation there required sandbox approval.
- Verified ignore rules with hypothetical paths: dependencies, build output, coverage, logs, local `.env` files, and OS clutter are ignored; `.env.example`, source, documentation, `package.json`, and `package-lock.json` remain trackable. No placeholder files were created.
- Confirmed branch `main` and no configured remotes. Git staging requires approval because the sandbox protects `.git` writes.
- Reviewed all five staged files and passed `git diff --cached --check`. No application files or dependencies were added.
- Resolved the new repository's sandbox ownership mismatch by assigning only `.git` metadata ownership to the user's Windows account; normal user Git now works without a persistent trust exception or global configuration change.

### Git checkpoint

Checkpoint message for this increment: `chore: establish FireFront scope and development workflow`. The checkpoint contains only the five requested setup files; its hash is available in Git history and the completion response.

### Human validation

Pending. Review the five setup files for fidelity to the agreed scope. In a fresh local terminal, check `node --version`, `npm --version`, and `Get-Command node,npm` to confirm local development access. No user testing has been confirmed.

### Unresolved issues and next task

- No simulation, rendering, navigation, performance checks, or application validation exists yet. The performance target is unmeasured.
- Next task, after documentation review and explicit instruction: scaffold the agreed JavaScript/Vite/Three.js application as one bounded increment with stated acceptance criteria, relevant checks, human validation steps, a progress update, and a Git checkpoint.
- Do not install project dependencies or scaffold in this increment. Do not add remotes, push, publish, or deploy without explicit instruction.

## 2026-10-04 — Increment 1: minimal working 3D application

### Acceptance criteria and changes

- Vite starts locally; Three.js displays a ground plane and colored cube with a camera and basic lighting.
- The scene follows window resizing; a small HTML/CSS label identifies FireFront and the initial scene setup.
- A production build succeeds and its local preview renders correctly.
- No fire, agents, procedural generation, or weather is implemented.
- Added `index.html`, `package.json`, `package-lock.json`, `src/main.js`, `src/rendering/createScene.js`, and `src/styles.css`. Updated README with exact installation, development, build, and preview instructions plus a scene explanation and validation checklist.
- Rendering uses built-in geometry, a perspective camera, hemisphere/directional lighting, a resize listener, pixel ratio capped at 2, and a render-only animation loop. Vite hot replacement stops the old loop and disposes GPU resources.
- Existing instructions and requirements were preserved. No empty future modules, downloaded assets, frameworks, or other direct dependencies were added.

### Actual checks in this increment

- Read `AGENTS.md`, requirements, and prior progress before implementation; initial Git status was clean on `main`.
- Verified regular Windows Node.js v24.21.0 and npm 11.19.0. Executable directory: `%LOCALAPPDATA%\Programs\nodejs\node-v24.21.0-win-x64`. Used `node.exe` and `npm.cmd` there by prepending this directory only to the process PATH; persistent PATH and Codex's bundled runtime were not changed.
- Checked official [Vite compatibility documentation](https://vite.dev/guide/) and [Three.js installation documentation](https://threejs.org/manual/pages/installation.html). Queried `npm view vite@latest version engines --json` and `npm view three@latest version engines --json` before selection. Vite 8.3.2 requires `^20.19.0 || >=22.12.0`; the verified Node version satisfies it. Three.js metadata supplied version 0.186.1 and no Node engines restriction; rendering still requires a WebGL2-capable browser.
- `npm.cmd install`: succeeded; installed 16 packages (including Vite's transitive dependencies), audited 17 packages, and reported zero vulnerabilities.
- `npm.cmd ls --depth=0`: only `three@0.186.1` and `vite@8.3.2` as direct dependencies.
- `npm.cmd run build`: succeeded (8 transformed modules). Output: HTML 0.69 kB, CSS 0.53 kB, JavaScript 528.82 kB (131.44 kB gzip). Non-blocking warning: JavaScript chunk exceeds 500 kB; no warning suppression or unrelated optimization added.
- Started `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` and `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`; both started successfully and remain running for handoff.
- Agent browser inspection confirmed the ground, colored cube, lit faces, and label on both development and production preview. At 1280x720 and after resizing to 640x480, canvas CSS and drawing-buffer dimensions matched the viewport at device pixel ratio 1; the cube retained its proportions. Restored the normal browser viewport afterward.
- Browser console inspection returned no warnings or errors on either server. These are agent checks, not confirmed user testing. High-DPI hardware and the full MVP performance target were not tested.
- Reviewed the tracked Git diff and new source-file diffs; `git diff --check` passed. Parsed the generated lockfile and verified the pinned direct versions and official npm registry sources. Confirmed `node_modules/` and `dist/` are ignored, both package manifests are trackable, and nothing is staged or committed for this increment.

### Human validation and checkpoint

On 2026-10-04, the user reported completing manual validation:

- Ground, orange cube, lighting, and FireFront label display correctly.
- Wide/narrow and tall/short resizing work; objects retain their proportions.
- The label remains readable.
- No red browser-console errors were observed.
- Development and production preview appear identical.

These are user-reported results, separate from the agent checks above. They do not measure the complete MVP performance target.

The user authorized closing Increment 1 with checkpoint message `feat: establish minimal Three.js application`. This checkpoint includes only the Increment 1 application files, both package manifests, README, and this progress log. Generated dependencies/build output remain ignored. No remote, push, publication, or deployment occurred.

### Pending interaction discussion — not approved MVP scope

- Proposed camera controls: zoom, pan, orbit, and reset-view.
- Keyboard/mouse bindings with a visible controls hint are acceptable; not every action needs a button. Exact bindings remain undecided.
- Intended ignition interaction is an explicit toggle mode; the MVP ignition count remains one. Camera behavior during ignition mode is undecided.
- Multiple/configurable ignitions and compass-view presets are later possibilities, not current implementation tasks.

This discussion does not approve new MVP scope. No camera controls or ignition interaction were implemented during this closeout; agreed requirements remain unchanged.

### Remaining issues and next task

- Non-blocking bundle-size warning remains; no runtime issue was observed in browser checks.
- The educational simulation and its performance target remain unimplemented/unmeasured.
- Next task: agree on the next bounded increment and its acceptance criteria with the user. Resolve pending interaction choices before implementing them; do not begin another feature during this closeout.

## 2026-10-04 — Increment 2: camera navigation and controls panel

### Acceptance criteria and changes

- Implement approved wheel zoom, right-button pan, middle-button orbit, and `R` camera reset. Leave left drag unassigned; constrain navigation around the ground and preserve resizing.
- Show a compact readable panel listing all bindings, including semantic `<kbd>R</kbd>`, with pointer interactions isolated from the canvas controls.
- Integrate updates and cleanup; exclude editable-field/modifier shortcuts from reset. Build successfully; review the diff and leave uncommitted for user validation.
- Initial Git status was clean on `main` at expected checkpoint `73d8ae7`. Read project rules, requirements, and progress first. No unrelated work was present.
- Added `src/rendering/createCameraControls.js`; integrated it into the renderer's loop and disposal. Used OrbitControls from existing Three.js with no dependency installation/version changes.
- Orbit polar angles: 15–75 degrees; camera-to-target distance: 6–22 world units. Ground-plane target X/Z: ±3, Y: 0. Clamping translates camera and target equally to preserve their offset. Saved the original position, target, and zoom with `saveState()` for `reset()`.
- Added HTML/CSS controls panel at the bottom right with compact narrow/short-window styling. OrbitControls' canvas context-menu suppression and event cleanup are retained. Reset ignores editable composed paths, Ctrl/Alt/Meta, composition, and previously prevented keys.
- Added `tests/cameraControls.test.js` and `npm test` using Node's built-in runner; tests exercise actual installed OrbitControls with DOM event stand-ins. Package lock and dependency versions are unchanged.
- Updated requirements with a subsequently approved MVP camera-navigation addition; original simulation scope and acceptance scenarios are preserved. No original Assignment 2 submission was edited. Updated README controls, explanation, checks, and manual checklist.

### Actual checks

- Consulted the official [OrbitControls API](https://threejs.org/docs/pages/OrbitControls.html) and installed source for bindings, distance/angle limits, ground-plane panning, saved-state reset, and disposal.
- `npm.cmd test`: all 3 tests passed. Covered left drag (including Ctrl+left), middle orbit, right pan, target bounds with unchanged camera offset, both zoom endpoints, above-ground orbit limits, combined movement/target/zoom reset without drift, editable/modifier/composition exclusions, context-menu prevention, and event-listener cleanup.
- `npm.cmd run build`: passed, 10 transformed modules. JavaScript 552.28 kB minified / 137.03 kB gzip. The existing non-blocking chunk-size warning remains.
- Existing development (`http://127.0.0.1:5173/`) and rebuilt production-preview (`http://127.0.0.1:4173/`) servers were accessible; no environment/version rechecks or new servers were needed.
- Agent browser checks on production preview: panel text and `kbd`, wheel zoom in/out to both limits (further scrolling stops changing the view), `R` reset, inactive left drag, wheel isolation over panel, right-click context-menu suppression, and layouts at 1280x720, 360x640, and 640x360. Cube proportions and readable panel preserved; canvas/drawing buffer matched the narrow viewport. Restored the default viewport.
- Browser automation exposes only left-button drags; right/middle dragging, extreme pan/orbit limits, combined reset, and editable-field guards were tested with DOM event stand-ins rather than physical mouse/browser interaction. These still require user manual validation.
- Development browser inspection also confirmed panel appearance, zoom/reset, and no console warnings/errors. Production-preview console inspection likewise returned no warnings/errors.
- Reviewed Git diffs and passed `git diff --check`. Changes are limited to navigation, panel, built-in tests/test script, and related documentation. Nothing is staged; the latest checkpoint remains `73d8ae7`. Dependency versions, lockfile contents, and the original Assignment 2 submission are unchanged; package.json only gained the test script.

### Human validation, remaining issues, and next task

- On 2026-10-04, the user reported that all four Increment 2 manual checklist items passed: all bindings and navigation limits (including physical-mouse right-drag panning and middle-drag orbit), reset after combined movements, pointer isolation over the panel/context-menu behavior, and resizing/readability/console checks on development and production preview. This is user-reported validation, separate from the agent checks above.
- No ignition, simulation reset, fire, agents, compass presets, or other simulation features were added. `R` resets the camera only. Camera behavior during future ignition mode remains undecided; MVP ignition count remains one.
- Full MVP performance target is unmeasured. The user accepted the current bundle-size warning as a non-blocking issue for this stage. Keep build warnings visible; do not change thresholds or suppress warnings solely to silence it. Mention this warning again in handoffs only if it materially changes, affects performance/loading, or becomes relevant to release review.
- The user authorized the reviewed Increment 2 checkpoint: `feat: add bounded camera navigation and controls hints`. No application code changed during closeout. Next task: agree on the next bounded increment and acceptance criteria; do not start another feature during this closeout. No push, publication, or deployment.

## 2026-10-04 — Increment 3: fixed MVP map

### Acceptance criteria and changes

- Replace the demonstration cube with a deterministic flat 64x64 map containing explicit start/safe areas, two initially connected corridors, vegetation, and blocked ground. Keep fuel and walkability independent.
- Separate logical layout in `src/world/` from rendering; use shared geometry/instancing. Preserve controls and hints, adapt framing/bounds/reset to the map, and add a legend.
- Verify dimensions, determinism, endpoints, and BFS connectivity under each route cut and both cuts. Run camera regressions and build; inspect browser appearance/resizing/reset/console. Leave uncommitted pending human validation.
- Read rules, requirements, and progress; confirmed clean Git status and Increment 2 committed as `7b4d189` on `main`. No unrelated work was present.
- Added `src/world/createFixedMap.js` and `src/world/isConnected.js`. Cells are plain data with terrain, fuel type, and base walkability. Grid cell size is 0.5; rendered map is 32x32 world units.
- Start `(9,32)` and safe zone `(54,32)` connect via upper Route A and lower Route B, with four-cell-wide corridors and side stems. Only these corridors/zones are walkable. Central/border gray ground and green brush are blocked, so neither can bypass the two routes.
- A continuous vegetation patch X 27–36 / Z 20–47 carries brush off-route and grass on-route. Designated future hazard cuts span X 30–33 / Z 22–25 (A) and X 30–33 / Z 42–45 (B). No ignition markers or hazard behavior are present. README records full coordinate assumptions and future route-blocking/restoration cases.
- Added `src/rendering/createMapView.js`: one 4096-instance tile batch plus brush, grass, and sparse rock batches; four locally drawn text sprites label START, SAFE, and routes. Built-in geometry only; no downloaded assets or dependencies. Rendering reads but does not mutate logical cells. Geometry/material/texture/instance buffers are disposed during hot replacement.
- Updated initialization and scene rendering to consume the map. Camera bounds scale with the 32-unit map: minimum distance 16, pan target ±8 on X/Z, 15–75-degree polar limits retained. Maximum distance and saved initial/reset view use a fit of the bounding sphere to viewport aspect. Resize refits an untouched initial view, retaining navigated views subject to bounds; `R` fits the current viewport.
- Added map legend, resized on-map text for readability, and preserved the controls panel. No terrain elevation, water, bridges, building interiors, fire behavior, moving agents, A*, or weather controls.

### Actual checks

- `npm.cmd test`: all 9 tests passed (existing camera tests, responsive map framing/bounds/reset test, and 5 map tests).
- Verified dimensions/4096 independent cell objects, deterministic creation, valid walkable fuel-free endpoints, out-of-range lookup, and all four fuel/walkability combinations.
- BFS checks on temporary clones: initially connected; blocking only A leaves B connected; blocking only B leaves A connected; blocking both disconnects safety; reopening either restores connectivity. Displayed/original map remains unchanged and connected. BFS rejects blocked endpoints and does not infer walkability from fuel.
- Final `npm.cmd run build`: passed, 12 transformed modules; HTML 1.57 kB, CSS 1.65 kB, JavaScript 570.79 kB minified / 142.27 kB gzip. Existing accepted warning remains visible with unchanged thresholds and no suppression.
- Agent browser inspection on existing development and rebuilt production preview confirmed start/safe markers, both routes, vegetation, obstacles, legend, and controls hints. Wheel zoom and `R` reset worked; the default complete overview refitted at 1280x720, 360x640, and 640x360. Checked canvas/drawing-buffer dimensions at 640x360 and restored the normal viewport. Enlarged labels following initial visual inspection, then rebuilt and verified final production labels and narrow-window reset.
- Development and production browser console inspections returned no warnings/errors. No physical right/middle drag check was performed by the agent; automated camera tests and pending manual validation cover these.
- Reviewed tracked and new map/rendering/test files and documentation diffs; whitespace checks passed. No dependency or requirements changes, unrelated edits, staged files, or new commit. Latest checkpoint remains `7b4d189`.

### Human validation and next task

- The user reported that the Increment 3 manual checklist looked acceptable and physical panning worked. The map is understood as an intermediate test layout. This is user-reported feedback, separate from automated/agent inspection; the subsequent framing refinement below awaits a quick visual check.
- Full MVP performance target remains unmeasured: there are no moving agents or fire simulation, and no repeatable 60-second stress measurement was performed.
- Browser tooling cannot physically right/middle-drag; camera event tests cover those bindings. Physical panning on the map was subsequently reported as working by the user.
- Leave this increment uncommitted. Next: address map validation findings and checkpoint when authorized; do not begin fire/agent implementation. No push, publication, or deployment.

### Initial/reset framing refinement following user feedback

- Acceptance: frame START, SAFE, both routes, and vegetation more closely with comfortable margins; initial load and `R` match, important markers remain visible at typical desktop sizes, and navigation bounds/controls remain unchanged. Map logic, assets, and simulation scope are unchanged.
- Rendering derives a useful framing rectangle from existing start/safe areas and vegetation bounds, with extra space for text/margins: 29×16 world units centered at `(0,0,1)`. Camera fit uses this smaller area's bounding sphere; saved reset position includes the same target offset. Maximum zoom-out distance continues to use the original full-map fit. Minimum distance, pan bounds, polar limits, bindings, and resize behavior are preserved.
- `npm.cmd test`: all 10 tests passed. Added projected-area visibility checks at 1280×720, 1440×900, 640×360, and 360×640, unchanged navigation limits, and exact position/target reset after combined pan/orbit. Existing map/BFS checks pass.
- `npm.cmd run build`: passed, 12 modules; JavaScript 571.22 kB minified / 142.44 kB gzip. Existing accepted build warning remains visible without threshold changes.
- Browser checks: production preview at all four sizes above; all important markers visible with margins and unobscured at both desktop sizes and 360×640. At 640×360, the unchanged legend can overlap part of START; small-window overlay layout was left unchanged as this refinement is limited to framing. Proportions and responsive framing remained correct. Wheel zoom followed by `R` produced a byte-identical screenshot to initial load at 1280×720. Development view matched; both browser consoles returned no warnings/errors. Temporary viewport override restored.
- Updated README framing description and recorded user feedback. Reviewed the diff and whitespace checks; all Increment 3 work remains unstaged and uncommitted on checkpoint `7b4d189`. No full MVP performance measurement was performed.
- Next: user quick visual check of closer framing, resize, and reset; checkpoint only when authorized. No new feature, push, or deployment.

### Increment 3 closeout

- Final user-reported validation: the revised camera view frames the useful map area more closely; panning works; resizing works. The earlier validation record above is retained. This report does not claim additional user checks of reset, console errors, or production preview.
- The user authorized the Increment 3 checkpoint: `feat: add fixed two-route MVP test map`. Reviewed Git status and the map, rendering, camera-framing, test, and related documentation diffs; no unrelated work was present. Whitespace checks passed. No application code changed during closeout; the recorded 10 passing tests and successful production build remain the latest automated results.
- Full MVP performance target remains unmeasured. The small 640×360 legend overlap noted above remains an issue for later UI review.
- Next task: agree on the next bounded increment and acceptance criteria with the user. Do not begin another feature during closeout. No push, publication, or deployment.

## 2026-10-04 — Increment 4: single-point ignition, burnout, cooling, reset

### Acceptance criteria and changes

- Explicit placement toggle/crosshair, one movable eligible ignition marker before starting, fuel-free rejection without mutation, Start fire validity/placement lock, and simulation reset preserving camera. All camera controls remain available; panels and camera gestures do not place ignition.
- Independent plain fire state in `src/simulation/`: unburned → burning → burned-hot → burned-cool, fuel exhaustion, hazardous burning/hot states, cooled hazard removal with base walkability retained, no reignition. Fixed simulation steps with capped long-gap catch-up; one demonstration configuration. No neighboring spread, agents, or weather.
- Read AGENTS, requirements, and progress; confirmed clean working tree on `main` at expected Increment 3 checkpoint `f30222b`. No unrelated work present.
- Added `fireConfig.js` and `createFireSimulation.js`. Each simulation owns copies of initial fuel/state/walkability, with reset restoring copies rather than mutating authored map data. Only the selected cell advances. Configuration: grass fuel 4, brush 6, consumption 1 unit/second, cooling 5 seconds, fixed step 50 ms, maximum accumulated frame contribution 250 ms. Demonstration values, not calibrated wildfire physics. Excess long-gap wall time is discarded.
- Added ground-plane raycasting in `src/rendering/createGroundPicker.js`; picking uses current camera matrices and canvas rectangle, then floors to logical grid coordinates. Decorative geometry cannot intercept it. Added `src/ui/createIgnitionControls.js` with button/status handling, primary mouse click guards, drag threshold, modifier/button exclusion, cleanup, and explicit placement mode.
- Updated initialization/render loop to pass elapsed time to the independent model. Rendering updates changed tile colors and affected vegetation instance matrices; exhausted decoration disappears and returns on reset. One purple ring denotes selection; orange/red/dark-gray raised indicators distinguish lifecycle states. No map layout, dependency, or camera-bound changes.
- Added HTML fire controls/status/legend and compact responsive CSS. Existing map legend now receives pointer events instead of passing clicks to the canvas. Short panels scroll to keep controls/legends accessible. Browser inspection found OrbitControls' inline cursor overrode CSS; placement now updates that inline cursor explicitly.
- Clarified approved single-ignition interaction in requirements without changing original simulation scope, acceptance scenarios, or Assignment 2 submission. Updated README with controls, configuration/time policy, state/render separation, and manual checklist.

### Actual checks

- `npm.cmd test`: all 18 tests passed (10 existing map/navigation checks plus 6 simulation tests and 2 picking/UI interaction tests).
- Covered eligibility/invalid selection without state mutation, single movable selection/start lock, both fuel durations, exact exhaustion and cooling boundaries, hazardous-state removal with original walkability, no spread/reignition, configurable cooling, reset during/after a run, repeatable outcomes, and unchanged original map.
- Compared identical state/fuel/timers after ordinary intervals at 20/30/60/144 FPS. A 120-second gap contributed only 250 ms, then the next step advanced normally; invalid/nonpositive time intervals were ignored. Tests verify accumulator reset and no remaining catch-up backlog.
- Actual Three.js raycasting tests projected known cells through cameras with zoom, translated targets, orbit, canvas offsets, and desktop/narrow aspects; recovered the expected grid indices and rejected out-of-canvas input. Initial test fixture placed a point off-screen in a narrow camera; corrected the fixture to a visible view and reran successfully.
- Consulted official Three.js [Raycaster](https://threejs.org/docs/pages/Raycaster.html), [Ray ground-plane intersection](https://threejs.org/docs/pages/Ray.html), and [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) APIs for picking and instance updates.
- Event-based UI checks cover off/on toggle, crosshair, disabled Start fire, valid replacement/invalid rejection, right/middle/modifier/touch exclusions, left-drag rejection, cancellation when wheel zoom occurs during a pending click, panel isolation, start lock, reset-to-off, and listener cleanup. Actual installed OrbitControls tests continue to pass.
- Final `npm.cmd run build`: passed, 16 modules; HTML 2.57 kB, CSS 2.92 kB, JavaScript 578.36 kB minified / 145.05 kB gzip. Existing accepted bundle warning remains visible; no threshold changes or suppression.
- Browser checks on existing development and rebuilt production preview: initial disabled Start fire, placement/crosshair, fuel picking after wheel zoom, one-marker replacement, invalid-cell rejection, mode-off clicks, panel click/wheel isolation, right/middle clicks and left-drag exclusion, start locking, orange burning/red burned-hot/dark burned-cool visuals, unchanged neighboring cells, reset restoring appearance/selection/off mode and allowing another run. Visually confirmed zoomed camera framing remained unchanged by simulation reset; `R` restored responsive camera framing without clearing the fire state.
- Checked 1280×720, 360×640, and 640×360 layouts; viewport/canvas/drawing buffer matched in the narrow view. Short-window legends use scrollable panels. Restored viewport override. Both development/production console inspections returned no warnings/errors.
- Browser automation cannot perform physical right/middle drags. Picking after physical pan/orbit remains pending human validation; automated mathematical camera/picking and controls tests cover those transformations/bindings. Browser timing wait sometimes expired before burnout; direct subsequent inspection confirmed red burned-hot, with cooling separately observed. No full MVP performance target was measured.

### Human validation, remaining issues, and next task

- Increment 4 human validation is pending; use the README checklist. All checks above are agent/automated results, not user-reported validation.
- Only the selected cell burns. Neighboring spread comes next after this increment is validated and the next bounded task is authorized. No agents, weather, advanced flames/smoke, assets, or new dependencies added.
- Reviewed tracked diffs and new simulation/UI/picking/test files; `git diff --check` passed. All Increment 4 work remains unstaged and uncommitted on `f30222b`; no unrelated work was changed. No push, deployment, or next feature during this task.

### Increment 4 validation follow-up

- User-reported checks passed: moving the single marker; rejection of nonburnable ground; camera/selection interactions from checklist item 2; reset during and after burning, restoration and preserved camera; camera reset; resizing; and no observed errors. This confirms the previously pending physical camera/selection validation. Do not infer additional user lifecycle/color checks from this report.
- Investigated reported cells `(32,41)` and `(32,43)`. `(32,41)` is vegetation with brush fuel, initial fuel 6, base walkability false, grid index 2656. Its ground center is `(0.25,0,4.75)`, footprint X 0–0.5 / Z 4.5–5.0. `(32,43)` is Route B with grass fuel, initial fuel 4, base walkability true, index 2784. Its ground center is `(0.25,0,5.75)`, footprint X 0–0.5 / Z 5.5–6.0.
- The vegetation patch contains continuous logical fuel; brush/grass models are deliberately sparse and placed only at even X and even Z. Both reported cells have odd Z, so neither has its own decorative fuel model. Ignition between those models is intentional. Model gaps do not remove fuel or determine base walkability.
- Added `tests/firePresentation.test.js`, exercising the actual Three.js map objects, ground raycasting, simulation, and UI refresh with a text-canvas/DOM event stand-in. Confirmed each reported ground center projects and picks back to the same logical cell, matches the tile instance matrix, and shares X/Z with selection and lifecycle indicators. Ring center Y is 0.55; fire indicator center Y is 0.325 (bottom on ground, top 0.65). No picking/rendering mismatch found, so no runtime or visual fix was made.
- Verified each reported cell's full `unburned → burning → burned-hot → burned-cool` progression. Status text matches the active cell/state; tile and raised indicator colors match legend swatches: orange `#ff8a20` burning, red `#d33138` burned-hot/cooling, dark gray `#4e5663` burned-cool. Burning and burned-hot are hazardous; fully cooled is not. At cooling completion both remaining fuel and hot timer are zero; exhausted fuel remains ineligible for ignition.
- For traversal eligibility, base walkability must be combined with absence of a fire hazard: `cell.walkable && !isHazardous(cell)`. The test confirms `(32,43)` is unavailable while burning/hot and eligible again after cooling; `(32,41)` remains blocked after cooling because its base walkability is false. This verifies state eligibility, not actual agent movement or pathfinding; no agents added.
- `npm.cmd test`: all 19 tests passed, including the new presentation/position/legend/hazard check and all existing regressions. Only verification and progress documentation changed in this follow-up; the application build is unchanged from the last successful Increment 4 build. Reviewed follow-up diff and passed whitespace checks.
- User dislikes the purple selection ring. Recorded as a deferred visual refinement; ring appearance is unchanged and no redesign is approved/implemented in this follow-up.
- Remaining human recheck: observe red hot/cooling changing to dark gray fully cooled, with matching status, in one uninterrupted active-tab run. Brush burns for 6 simulated seconds plus 5 cooling; route grass burns for 4 plus 5. Long frame gaps drop excess wall time, so suspended/background runs can take longer in real time. Earlier passed user checks are retained without claiming this lifecycle recheck passed.
- Increment 4 remains unstaged and uncommitted on `f30222b`. Full MVP performance remains unmeasured. No push, deployment, or next feature.

### Increment 4 completed and validated — session break

- Final user-reported validation: the user watched an uninterrupted run reach dark gray with `burned-cool` status. This completes the remaining lifecycle visual check alongside the previously recorded marker movement, invalid-ground rejection, camera/selection interactions, reset during/after burning and restoration, preserved camera/camera reset, resizing, and no observed errors. Agent/automated verification remains separately recorded above.
- Increment 4 is completed and validated. Only the selected cell burns; no agents or neighboring fire spread are implemented yet. Next increment: neighboring fire spread, with bounded acceptance criteria to be supplied/agreed before implementation. No next feature started during this closeout.
- Retain deferred visual feedback: replace/refine the purple ignition-selection ring; make grass, brush, and tree-covered fuel areas visually distinguishable. Current logical fuel can occupy decorative gaps, as verified above. This is deferred visual direction, not a new tree fuel type or simulation change; no visual redesign or simulation logic changes made during closeout.
- Known issues: accepted non-blocking bundle-size warning remains visible with unchanged thresholds; narrow/short panels may require scrolling; long frame gaps intentionally discard excess time and can lengthen wall-clock runs. Full MVP performance is unmeasured: no 20-agent, repeatable 60-second performance scenario has run.
- Closeout review: Git status/diff contains only Increment 4 application, tests, and related documentation; preserve unrelated work. Latest automated results are 19 passing tests and the successful production build recorded above. No runtime code changes during closeout, so no additional build/test run required. User authorized commit `feat: add single-cell ignition and fire lifecycle`.
- Stopped only the existing FireFront development/preview execution sessions using Ctrl+C. Verified their project-specific Vite/npm processes ended and ports 5173/4173 have no listeners; unrelated Node processes were not terminated. No push or deployment.

Restart development in a fresh PowerShell terminal:

```powershell
# Run these commands from the FireFront project folder.
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173/`. Restart production preview in a separate fresh PowerShell terminal, rebuilding first:

```powershell
# Run these commands from the FireFront project folder.
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open `http://127.0.0.1:4173/`. Existing dependencies are installed; on a fresh checkout without `node_modules`, run `npm.cmd ci` before the commands above. Stop either server with Ctrl+C. Resume by reading AGENTS, requirements, this log, and Git status; proceed only with the next agreed neighboring-spread increment.

## 2026-10-07 — Increment 5: neighboring fire spread (human validation pending)

### Acceptance and implementation

- Read AGENTS.md, requirements, and this log; initial Git status was clean on main at `9daf155` (`feat: add single-cell ignition and fire lifecycle`). No unexpected work needed preservation or reset.
- Added deterministic four-edge-neighbor exposure to the independent simulation. Each burning neighbor contributes 1 exposure unit per simulated second; threshold is 1 unit. Incomplete exposure resets when no burning source remains. Fuel quantity affects burn duration only; grass and brush have the same ignition threshold. Only burning cells spread; nonfuel gaps, diagonals, hot/cooled cells, and exhausted fuel cannot transmit/reignite.
- Every 50 ms step snapshots burning sources before changing any states and applies new ignitions together after evaluation. Newly ignited cells keep full fuel and cannot spread until the next step. A source burning at step start contributes even if it exhausts during that step. Existing 250 ms frame contribution cap remains; long suspension discards excess time rather than making a large catch-up jump.
- Kept demonstration parameters together in fireConfig: grass 4 fuel, brush 6 fuel, consumption 1 per second, cooling 5 seconds, exposure rate 1 per neighbor per second, threshold 1. These simplified deterministic four-neighbor rules are not calibrated wildfire physics.
- Updated rendering to one shared instanced batch for all affected fire indicators, with partial tile/indicator/decoration buffer updates. Reset restores every affected cell, initial fuel, exposure, timers, selection, and placement-off state without changing the authoritative map or camera. Replaced obsolete single-cell UI wording. Status still reports the original selected cell, not completion of the entire fire.
- No map/layout, camera bindings/bounds, assets, dependencies, marker design, or Assignment 2 submission changed. Single user ignition remains the scope. No agents, weather, procedural generation, particles, or additional feature implemented.

### Actual automated and agent checks

- `npm.cmd test`: 27/27 passed. Added checks for delayed ignition and multiple sources, equal ignition delays for different fuel quantities, diagonal/nonfuel/row-edge barriers, incomplete exposure reset, no hot/cool spread or reignition, no same-step cascade, and full fuel on new ignition.
- Compared each step of a mixed-fuel grid with its reflection (reverse logical cell visitation) for 300 steps: identical results. Reset/replay matches at 20/30/60/144 FPS over ordinary intervals; exposure, timers, and states clear and map data remains unchanged. Existing long-gap, picking, controls, lifecycle, presentation, eligibility, and map connectivity tests pass. Indicator-position assertions allow normal float32 matrix precision.
- Fixed-map propagation test confirms both designated route sections become fully hazardous and all fuel eventually cools without modifying map data. Suggested ignition `(32,32)`: first neighbor at 1 simulated second; first hazardous cell in A's designated section at 7 seconds and B's at 10; complete designated sections hazardous at approximately 10.1 and 13.1 seconds. All 280 fuel cells are burned-cool by approximately 26.25 seconds. These are deterministic simulation timings, not performance measurements or evidence of agent rerouting.
- `npm.cmd run build`: passed (16 modules; JavaScript 579.33 kB minified / 145.34 kB gzip). Existing accepted bundle warning remains visible; thresholds unchanged and no suppression.
- Browser checks on development and rebuilt production preview: initial placement/start gating, picking central fuel `(32,34)`, visible propagation across the patch onto both route fuel areas, sequential orange/red/dark-gray states, original-cell status reaching burned-cool while other cells remain active, reset during spread restoring map/indicators/selection/off mode, and replay. Development reset preserved framing; camera-only R did not clear fire state. Console inspections in both tabs returned no warnings/errors.
- Production preview visually checked at 1280x720, 360x640, and 640x360: map and controls remain visible; short panels scroll. Temporary viewport override restored. This browser interface cannot perform wheel or physical right/middle drags, so fresh zoom/pan/orbit interaction checks remain on the human checklist; existing automated controls and mathematical picking tests passed. No claim of those physical checks in this increment.

### Handoff, known issues, and next task

- Increment 5 is implemented, **uncommitted and pending human validation**. Use the Increment 5 checklist in README: select `(32,32)`, observe propagation/burnout/cooling, check the single ignition restriction, reset/replay during spread with camera preservation, camera gestures/R, resizing, production preview, and console. Keep the tab active; background suspension can lengthen wall-clock timings.
- Deferred visual feedback retained: replace/refine the purple selection ring; distinguish grass, brush, and tree-covered fuel areas. Decorative gaps intentionally contain logical fuel, previously verified. No redesign or new tree fuel type implemented.
- Known limitations: simplified deterministic four-neighbor physics; original-selection status is not a global fire-completion indicator; narrow/short panels may scroll; long frame gaps intentionally drop excess time. Accepted bundle warning remains non-blocking. Full MVP performance remains unmeasured; no 20-agent, repeatable 60-second target scenario has run. No agents or rerouting implemented.
- Development server is running at `http://127.0.0.1:5173/`; rebuilt production preview at `http://127.0.0.1:4173/`. Restart from this project folder with `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Stop each server with Ctrl+C. Exact folder-changing commands remain in the preceding session-break entry.
- Reviewed Git status, tracked diffs, and new spread tests; whitespace check passed. Only Increment 5 simulation/rendering/UI wording, tests, and related documentation changed. Nothing staged or committed; no push/deployment. Next task is human validation and requested fixes/closeout, not another feature.

### Increment 5 feedback — minimal fuel coverage clarification (visual recheck pending)

- User-reported feedback: the checklist mostly passed, but fuel appearance remained misleading. Specific passed checklist items were not identified; do not record all checks as passed. Increment 5 remains uncommitted and awaits the requested visual recheck.
- Ground treatment now follows each cell's fuelType rather than terrain alone: dark green for brush fuel, light green for grass fuel (including the entire route crossings), and yellow for nonfuel road. Coverage fills each logical cell even where no decorative model exists. Burning/hot/cooled colors still override the initial ground treatment; reset restores the correct fuel-based color for every affected tile.
- Clarified the visible legend with nonfuel road, grass-fuel crossings, and blocked brush; ground color indicates fuel coverage and decorative models do not define ignition boundaries. The expanded legend scrolls at narrow sizes so it does not obscure the route markers. Updated README accordingly.
- Added an actual Three.js rendering check comparing all 4096 tile colors and positions with the authored fuel classifications and simulation eligibility. Confirmed full cell-sized tile coverage and both crossing edges: X 26/37 remain nonfuel yellow; X 27/36 are grass green at Z 23 and 43. Existing reset/presentation checks confirm affected grass/brush tiles restore their fuel ground colors. Map data remains unchanged.
- `npm.cmd test`: 28/28 passed, including all existing spread, lifecycle, reset, timing, controls, picking, and connectivity regressions. `npm.cmd run build`: passed; final HTML 2.78 kB, CSS 3.04 kB, JavaScript 579.40 kB minified / 145.37 kB gzip. Existing accepted warning remains visible, with no threshold adjustment or suppression.
- Agent browser checks: development and rebuilt production preview show continuous light-green crossings between yellow road and dark-green brush, with the clarified legend. Checked the final 360x640 preview: route markers remain visible and the longer legend scrolls; restored temporary viewport override. Both console inspections returned no warnings/errors. These are agent checks, not further user validation.
- Follow-up changes are limited to rendering colors/reset restoration, HTML/CSS legend, presentation tests, and README/progress. Fuel data, walkability/connectivity, map layout, spread/lifecycle rules, camera controls, dependencies, and assets were not changed in this follow-up. Reviewed Git status/diff and passed whitespace checks; previous uncommitted Increment 5 work preserved.
- Purple selection-marker redesign remains deferred. Broader decorative fuel-model/tree-covered appearance refinement also remains deferred; this change only clarifies grass/brush ground coverage. No full MVP performance measurement claimed. No commit, push, or deployment.
- Short visual recheck at http://127.0.0.1:5173/ (or rebuilt preview http://127.0.0.1:4173/): identify continuous light-green grass crossings on both routes and dark-green brush; confirm yellow road rejects ignition while green gaps between models accept it; run fire/reset and confirm green coverage restores; check legend readability/scrolling at a narrow size. Await this feedback before closeout.

### Work-in-progress preservation before environment correction

- User requested preservation checkpoint `wip: preserve fire spread before environment correction`. Increment 5 implementation and minimal ground clarification are saved as work in progress, not fully user-validated. The user only reported that the checklist mostly passed; detailed validation and the latest visual recheck remain incomplete.
- The next authorized task corrects the artificial burnable road crossings and introduces separate nearby-burning navigation hazards, without agents or a visible hazard overlay. Historical results above describe the previous layout and must not be treated as validation of the upcoming correction. No push or deployment.

## 2026-10-07 — Environment correction and nearby-fire navigation hazards (human validation pending)

### Preservation, reason, and approved layout

- Read AGENTS, requirements and progress; initial changes were the known Increment 5 implementation/visual follow-up. Reviewed status/diff and saved only that work and related documentation as `f66a32a` — `wip: preserve fire spread before environment correction`. Increment 5 is not fully user-validated: the user reported only that the checklist mostly passed, with unspecified individual results. No push/deployment.
- Artificial grass road crossings were a test-layout shortcut, not the intended environment. Roads are now continuous bare nonfuel cells and cannot ignite/transmit spread. Ground uses one representative grass, brush or forest classification per cell, separate from walkability, with no layered simulation.
- Explained the geometric obstruction before changing the layout: a one-cell buffer cannot close a four-cell-wide road. The user explicitly approved two short local one-cell-wide passages. At X 30–33, A retains road at Z 24 and B at Z 43; grass sits on their inner side at Z 25 / 42, with blocked nonfuel shoulders outside. Other road corridors and start/safe locations remain. All off-path ground remains blocked; no escape shortcut or procedural generation.
- Connected fuel is X 27–36 / Z 26–41, with grass extensions X 30–33 at Z 25 and 42. Interior brush is X 27–30 / Z 28–39; forest X 31–36 / Z 28–39; remaining fuel is grass. The roads split no required fuel connection: this interior patch reaches both road-adjacent extensions from one ignition.

### Implementation and rule

- Added pure `src/simulation/getNavigationHazards.js`: burning and burned-hot cells are unsafe themselves; only burning cells mark their eight immediately surrounding cells unsafe, exactly one cell including diagonals. Recompute from current states so overlapping sources remain effective until all clear and reset cannot leave stale buffers. No mutation of fuel, exposure, fire state or authoritative map.
- Extended the existing BFS helper with an optional unsafe mask while always requiring base walkability. This is validation/data logic, not agents or A*. Cooling never opens blocked vegetation; a cooled cell may remain inside another burning source's buffer. Precautionary hazards do not imply death or loss conditions.
- Existing four-edge-neighbor snapshot/exposure spread is unchanged. Forest adds 10 fuel units versus existing grass 4 / brush 6. At consumption 1 per simulated second, burning lasts 4/6/10 seconds, followed by 5 seconds cooling. Higher fuel does not ignite faster: exposure rate 1 per burning neighbor per second and threshold 1 stay equal. Values are illustrative, not calibrated wildfire physics; fixed-step/long-gap handling retained.
- Rendering now distinguishes light-green grass/tufts, medium-green brush/low polyhedral shrubs, and dark-green forest-floor fuel with trunk/cone trees. Brush no longer uses tree-shaped cones. Trunks and crowns share instanced batches and both hide/restore with exhaustion/reset. Full ground tiles show coverage between models; no vegetation models on bare roads. Updated existing legend; cooled means no direct hazard, not immunity to neighboring buffers. No hazard overlay or extra UI added.
- Preserved ignition selection/start lock, UI isolation, camera controls and camera-only R. Simulation reset restores initial fuel, fire/exposure/timers and vegetation, clears derived hazards, and preserves camera. Purple-marker redesign and richer assets/effects remain deferred.

### Actual checks and useful scenarios

- Final `npm.cmd test`: 34/34 passed. Tests cover all road cells' nonignitability/zero fuel, ground colors/positions and shrub/tree classification, buffer boundaries/diagonals/corners without wrapping, hot-only hazard, overlapping source clearance, base walkability after cooling, reset/replay, initial two-route connectivity, no shortcut across both cuts, and hazard-dependent BFS. Existing spread iteration-order, fixed-step/render-rate, long-gap, lifecycle, picking, camera and UI regressions pass.
- Updated tests that depended on burnable road crossings. Initial run found one stale UI-test selection coordinate on a now-nonfuel road; changed the fixture to grass `(31,26)` and reran successfully. Actual Three.js presentation tests exercise grass/brush/forest through full lifecycle and verify all decoration matrices restore, including both forest components. Tests confirm map data is not mutated.
- Single ignition `(32,32)` (forest): at 7.5 simulated seconds, road passage cells X 30–33 / Z 24 are unsafe; BFS with A isolated is disconnected, B isolated is connected, and start-to-safety remains connected. At 10.5 seconds, X 30–33 at both Z 24 and Z 43 are unsafe; BFS confirms both routes unavailable and start disconnected from safety. All roads remain unburned with zero fuel/exposure throughout. A complete four-cell passage being unsafe is stronger than the single-cell cut needed to close these one-cell-wide roads.
- A 50 ms timing trace found the full designated A passage unsafe at 7.05 seconds and full B passage at 10.05 seconds. Global connectivity disappears at 10.0 seconds (a partial lengthwise cut already closes B) and returns at 11.1 seconds when A becomes usable again; the selected 7.5/10.5 snapshots explicitly verify the requested scenarios. Nearby hazards can also affect other road-edge cells; the stated passage coordinates are representative complete cuts, not the entire unsafe mask.
- Optional separate ignition `(32,25)` (grass) makes A's full designated passage unsafe at 1 second while B remains reachable. It need not close both simultaneously; reset before a new ignition. Both routes reconnect and all derived hazards are clear by the tested 45-second endpoint for the `(32,32)` run. All timings are simulated seconds, not calibrated physical times or measured performance.
- Final `npm.cmd run build`: passed (16 modules; HTML 2.85 kB, CSS 3.07 kB, JavaScript 580.02 kB minified / 145.59 kB gzip). Accepted bundle warning remains visible with unchanged threshold. No dependencies added.

### Validation and handoff

- New correction is uncommitted; human validation pending. Previous partial Increment 5 feedback is retained, not upgraded to full approval. No agents, death/loss, off-path escape, weather, procedural generation, particles or full MVP performance measurement implemented/claimed.
- Browser checks and final Git review are recorded below after verification. Next task is the corrected-environment manual checklist and any requested fixes/closeout; no next feature authorized here.
- Development remains at `http://127.0.0.1:5173/`; rebuilt production preview at `http://127.0.0.1:4173/`. Restart from this folder: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Stop each with Ctrl+C. See the earlier session-break entry for exact Set-Location commands.
- Final agent browser verification on development and rebuilt preview: recognizable grass/low shrubs/forest trees, continuous yellow bare roads, road ignition rejection, grass `(32,26)` / brush `(29,32)` / forest `(32,32)` selection with a single movable marker, start locking, visible vegetation propagation followed by cooling while roads remain yellow, reset during active spread and after cooling, restoration of all vegetation, and replay. Wheel zoom worked; simulation reset preserved the zoomed camera, and R returned framing without clearing active fire. Existing automated UI-isolation/picking/control tests pass. Physical right/middle drags remain a human recheck; no claim of fresh physical pan/orbit validation.
- Checked desktop and final 360x640 production layout: route markers and controls visible, expanded legend scrolls; restored viewport override. Both browser consoles returned no warnings/errors. Hazard buffers intentionally have no visible overlay and were verified through simulation/BFS tests, not inferred from visuals. Screenshot saved outside the repository for handoff.
- Changed files for this correction: `src/world/createFixedMap.js`, `src/world/isConnected.js`, new `src/simulation/getNavigationHazards.js`, `src/simulation/fireConfig.js`, `src/rendering/createMapView.js`, `index.html`, `src/styles.css`; updated tests `firePresentation.test.js`, `fireSimulation.test.js`, `fireSpread.test.js`, `fixedMap.test.js`, `ignitionInteraction.test.js`, and new `navigationHazards.test.js`; plus README, requirements and this progress log. No changes to spread implementation, package manifests/dependencies, camera/UI implementation, or original assignment submission.
- Final review: Git diff/whitespace checks passed; only the authorized correction and related tests/docs remain unstaged and uncommitted on WIP checkpoint `f66a32a`. Prior work is preserved in that checkpoint. No push/deployment. Human approval of the corrected environment remains pending; full MVP performance is unmeasured.

## 2026-10-08 — Increment 5 closeout

- Final user-reported checks: bare yellow road rejects ignition; grass, brush and forest accept ignition; reset restores the scene; physical pan/orbit work. Earlier validation remains as recorded. Invisible safety-buffer/connectivity results were automated and are not claimed as user visual confirmation.
- User accepts the current layout for functional development, not as final visual design. Abrupt road-width changes near vegetation are deferred presentation feedback alongside purple-marker redesign and richer assets/effects.
- Reviewed Git status/diff: only the known Increment 5 environment correction, tests and related documentation. Latest automated verification remains 34 passing tests, successful production build and whitespace check; only closeout documentation changed since those checks. Authorized checkpoint: `feat: distinguish vegetation and nonburnable road hazards`. No push/deployment.
- Increment 5 is closed out with the above specific user validation and separately documented automated hazard checks. Next authorized task: Increment 6 basic evacuation agents; loss behavior remains a follow-up and full MVP performance unmeasured.

## 2026-10-08 — Increment 6: basic evacuation agents (human validation pending)

- Increment 5 checkpoint completed: `37adf4c` — `feat: distinguish vegetation and nonburnable road hazards`. The working tree was clean before Increment 6. No push/deployment.
- Acceptance for this increment: 20 visible waiting agents; Start fire starts evacuation; deterministic four-neighbor A* respects base walkability and current hazards; relevant route closures trigger replanning/turning back; trapped agents retry when hazards change; reset restores all agents/fire while preserving the camera. Four live counts must sum to 20. Increment 6 remains uncommitted pending human validation.

### Implementation and student explanation

- New `src/agents/findPath.js`, `createAgentSimulation.js`, and `agentConfig.js` keep navigation/state independent of Three.js/DOM. A* compares estimated total path cost, Manhattan distance, then cell index to resolve ties consistently. Normal paths never enter blocked, burning, hot or buffered cells. Illustrative speed is 2 cells per simulation second (1 world unit/second); this is not a measured human evacuation speed.
- Agents spawn at cell centers X 7–11 / Z 30–33 within START. Movement follows axis-aligned segments between centers; logical occupancy is the cell containing the continuous position, which rendering reads directly. A changed relevant hazard invalidates the remaining path. An agent partway through a segment centers inside its currently occupied cell before replanning, avoiding teleportation or blindly entering an unsafe next cell. Paths are not recomputed every rendered frame.
- An already-buffered occupant may use an emergency BFS exit through walkable buffer cells toward the nearest safe cell, excluding directly burning/hot cells. Normal evacuation then resumes with A*. This exception does not allow safe agents to plan through buffers. A directly burning/hot occupant temporarily stops as trapped and retries after clearance; this is an explicit interim behavior, not completed loss handling.
- States are waiting, evacuating, trapped and evacuated. Trapped agents retry on hazard changes; evacuated is terminal until reset. Agents may overlap and all finish at the existing safe-zone center. No crowd avoidance, collisions, off-path escape, abilities or death rule.
- New `src/simulation/createEvacuationSimulation.js` uses one 50 ms clock: fire update → derive navigation hazards → agent decisions/movement → rendering. Existing 250 ms frame cap remains. Reset clears paths, retry state and shared timing and restores initial agent/fire state without moving the camera; R stays camera-only.
- New `src/rendering/createAgentView.js` uses one shared box geometry/material and 20 instances; white waiting, blue evacuating, brown trapped, teal evacuated. New `src/ui/createAgentCounts.js` updates count text only when it changes. Integrated through main/scene, HTML/CSS; endpoint text moved below START/SAFE so it no longer hides the boxes. No map data, fire parameters/rules, hazard rules, dependencies or assets changed. README and requirements explain the approved increment.

### Actual checks and demonstrations

- `npm.cmd test`: **43/43 passed**. New tests cover deterministic valid/absent A* paths, blocked/hazard avoidance, mid-segment turn-back, trapped retry without planning every frame, buffered-occupant escape, direct hot-cell stop/recovery, terminal evacuation, population conservation, reset/replay, continuous render positions/counts, and equivalent fire/agent results at 20/30/60/144 FPS. Long-gap test caps a 120-second gap at 0.25 simulated seconds; reset clears partial accumulated time. Existing map/fire/picking/camera/UI regressions pass.
- Controlled tiny-map hazards test edge cases independently of the authored map. Separately, an integration test uses actual fire on the unchanged map: ignition **(32,32)** initially selects A; agent 0 turns west toward B at **7.1 simulated seconds**; all 20 are trapped at **10.0 seconds**, resume at **11.1 seconds**, and evacuate by 40 seconds. A finer trace measured the final arrival at approximately **39.55 seconds**. These are simulation results, not user-reported validation or full MVP performance measurements. Keep the browser tab active; suspension can extend wall-clock times.
- `npm.cmd run build`: passed (23 modules; HTML 3.33 kB, CSS 3.29 kB, JavaScript 585.24 kB minified / 147.49 kB gzip). Existing accepted build warning remains visible and unchanged in policy.
- Agent browser checks on development and rebuilt production preview: 20 visible waiting boxes; ignition (32,32) starts counts/movement; blue agents visibly follow roads during spread. Development reached Evacuated = 20, followed by reset to Waiting = 20. Production reset during an active evacuation restored fire/agents and retained a wheel-zoomed camera; R restored framing without clearing an active evacuation. No warnings/errors in either inspected browser console.
- Checked production resizing at 360×640 and 640×360: canvas followed viewport dimensions, no horizontal document overflow, count panel remained within viewport; restored temporary viewport override. Physical right/middle drags require human recheck for this increment (previous Increment 5 user validation is retained). The brief all-trapped interval was verified by automated integration, not captured visually in the browser. No additional human checks claimed.

### Pending validation, known issues and resume

- Human Increment 6 checklist: (1) identify 20 boxes in START and Waiting = 20; (2) ignite (32,32), watch departure/turn-back near 7 seconds, brief trapping near 10 seconds, recovery near 11 seconds and all 20 evacuated around 40 seconds; counts always total 20; (3) reset during movement and after completion, confirm restoration/replay and camera preservation; (4) check physical pan/orbit, wheel, camera-only R, resizing, both dev/preview and console. Simulation timings are approximate; invisible buffers have no overlay.
- Remaining required MVP work includes loss handling and further integration/acceptance/performance validation; no full repeatable 60-second performance target has been measured. Overlap at SAFE is expected in this bounded increment. Deferred visuals remain purple-marker replacement, richer assets/effects, and abrupt road-width transitions; the functional layout is not final visual design. No weather/procedural generation added.
- Development and production preview were restarted for this project and are running at `http://127.0.0.1:5173/` and `http://127.0.0.1:4173/`. From the FireFront folder, exact restart commands: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Stop each server with Ctrl+C.
- Reviewed tracked diffs and new agent/integration/test files; whitespace check passed. Only Increment 6 application/test/documentation changes remain unstaged and uncommitted. No push/deployment. Next task is human validation and requested fixes/closeout, not another feature.

## 2026-10-08 — Increment 6 closeout

- Increment 6 completed with user-reported manual validation. Passed: 20 waiting agents were present; ignition at (32,32) produced turn-back, trapping, recovery and evacuation as described; reset worked during movement and after completion, preserving the camera; pan/orbit, zoom, R, resizing and console checks passed. Earlier agent-browser and automated results remain separately recorded; no additional checks or precise user-measured timings are claimed.
- Pending pacing issue: the user finds fire progression too fast and wants a more gradual, readable demonstration. Schedule a focused tuning pass after loss handling, tuning spread, burn duration, cooling and agent speed together while preserving meaningful rerouting/trapping scenarios. No parameters, map data or simulation logic changed during this closeout.
- Loss handling remains required follow-up work; full MVP performance has not been measured. Deferred purple-marker, richer assets/effects and road-width presentation feedback remain recorded.
- Reviewed Git status, tracked diff and new agent/navigation/rendering/UI/integration/tests: only Increment 6 and related documentation are included. Latest verification remains 43/43 passing tests and successful production build; only documentation changed since those checks. Whitespace check passed. Authorized checkpoint: `feat: add hazard-aware agent evacuation and recovery`. No push/deployment or next feature started.

## 2026-10-08 — Increment 7: direct-fire loss (human validation pending)

- Read AGENTS, requirements and progress; confirmed checkpoint `53d4ba1` — `feat: add hazard-aware agent evacuation and recovery` and a clean working tree. This bounded increment implements only approved direct-active-fire loss, five-state counts/appearance and related checks/docs. No unrelated work found or overwritten.
- Acceptance: nonterminal agents become lost only when their occupied logical cell is actively burning, after fire/hazard updates and before movement. Buffers, nearby burning cells, burned-hot ground and trapping alone never cause loss. Lost and evacuated remain terminal until simulation reset. No health, exposure accumulation, damage timer or randomness.
- `src/agents/createAgentSimulation.js` checks loss before centering, replanning or buffer escape. Lost agents retain their position but clear path, target, needsPlan, centering and escaping flags. Existing checks against entering burning/hot/unsafe cells remain. Hot occupants remain temporarily trapped and can recover after clearance. Reset uses the existing complete initial-state restoration.
- Occupancy convention remains `floor(z) * width + floor(x)` using continuous grid coordinates: cells include their minimum boundary and exclude the maximum. The occupied cell changes on crossing its boundary, before reaching its center; rendering reads the same continuous coordinates. Loss is checked against that containing cell, never the last center or next target. Immediate Start fire checks loss with zero elapsed time before any movement; fixed steps retain fire → hazards → loss/agent decisions/movement → rendering.
- `src/rendering/createAgentView.js` adds crimson lost boxes using the existing instances/material. `src/ui/createAgentCounts.js` and `index.html` add Lost and explain the rule/appearance. Waiting + evacuating + trapped + evacuated + lost always total the initial population. README/requirements document the approved rule, occupancy, limitations and follow-up plan.
- New `tests/agentLoss.test.js` uses controlled walkable fuel fixtures, not changes to the authored map: immediate direct ignition before movement, multiple simultaneous losses across nonterminal states, terminal evacuation/loss after cooling, full reset/replay/count restoration, actual neighbor spread into a trapped occupant's cell after initially nonlethal buffering, and mid-segment loss before centering/escape. Three.js instance position/color and DOM-count restoration are checked. Existing agent regressions verify hot-only survival/recovery, buffer escape without loss, navigation safety and the ordinary 20-agent fire-driven scenario with zero losses.
- Final `npm.cmd test`: **46/46 passed**. Initial run found a test's exact color equality unsuitable for Float32 instance storage; corrected the assertion to compare the reconstructed hex color, then reran successfully. Existing fixed-step/render-rate, long-gap, map, fire, UI, picking and camera checks pass.
- `npm.cmd run build`: passed, 23 modules; HTML 3.43 kB, CSS 3.29 kB, JavaScript 585.40 kB minified / 147.54 kB gzip. Existing accepted bundle warning remains visible with unchanged policy. No new dependencies.
- Agent browser checks: development shows five initial counts (Waiting 20, others zero); ordinary ignition (32,32) starts evacuation and reaches Evacuated 20 / Lost 0, then reset restores Waiting 20 / Lost 0. Rebuilt preview shows the new counts/rule, starts an ordinary run and resets during activity with camera zoom preserved; R restores framing. Both inspected consoles had no warnings/errors. At 360×640 the added count row remains within the viewport and there is no horizontal document overflow; restored viewport override. Physical pan/orbit and broader manual checks remain user rechecks, not fresh claimed validation.
- No visible loss demonstrated in the browser. Current road/endpoints are nonburnable; agents normally do not occupy fuel, so zero losses are expected. Controlled tests verify loss without altering roads, expanding lethal regions, introducing hidden damage or adding a test UI. No new human Increment 7 validation claimed; full MVP performance remains unmeasured.
- Pending human checklist: confirm 20 waiting / Lost 0; ignite (32,32), observe normal evacuation/recovery with all five counts summing to 20 and Lost remaining zero; reset during movement and after completion, checking restoration and camera preservation; verify navigation/R, resizing and console. Use `npm.cmd test` to reproduce controlled loss tests rather than expecting visible casualties on the road map.
- Planned work after loss handling: explore a dedicated simulation viewport with surrounding controls/statistics on a future `feature/dashboard-layout` branch, preserving the current layout for comparison; follow with coordinated pacing and performance validation. Pacing feedback remains that progression is too fast: tune spread, burn duration, cooling and agent speed together while preserving meaningful rerouting/trapping scenarios. No branch, redesign or tuning started. Existing purple-marker, assets/effects and road-width visual feedback remains deferred.
- Development `http://127.0.0.1:5173/`, rebuilt preview `http://127.0.0.1:4173/` remain available. Exact restart commands from FireFront: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Stop each with Ctrl+C.
- Reviewed status/diff and new tests; whitespace check passed. Map layout, fire parameters/rules, agent speed, camera, dependencies and styling are unchanged. Increment 7 remains unstaged/uncommitted pending human validation; no push/deployment or next feature begun.

## 2026-10-08 — Increment 7 closeout

- User-reported validation: all four manual checklist items passed — initial Waiting = 20 / Lost = 0; ordinary ignition (32,32), evacuation/recovery and five counts totaling 20 with Lost remaining zero; reset during movement and after completion with restoration/camera preservation; navigation, R, resizing and console checks.
- Direct-fire loss was verified through automated controlled fuel-cell fixtures, not visibly demonstrated in the browser. This distinction and the nonburnable-road limitation remain explicit. Full MVP performance remains unmeasured.
- Reviewed Git status/diff and new loss tests: only Increment 7 implementation, tests and related documentation. Latest checks remain 46/46 passing tests and successful production build; only closeout documentation changed since verification. Whitespace check passed. Authorized checkpoint: `feat: add direct-fire agent loss handling`.
- Deferred dashboard-layout exploration, coordinated pacing/performance validation and existing visual feedback remain pending. No parameters changed, branch created, next increment begun, push or deployment.

## 2026-10-08 — Increment 8: dashboard layout (human validation pending)

- Read AGENTS, requirements, progress and README; inspected HTML/CSS, scene/camera/picking/UI integration and Git. Started from clean validated `main` at `0e42f8c` — `feat: add direct-fire agent loss handling`. Created/switched to the user-requested `feature/dashboard-layout` in the existing folder. No duplicate project or unrelated changes; main remains preserved at that checkpoint.
- Acceptance: a restrained dark workspace with a dedicated primary viewport, surrounding existing controls/status/counts/legends and compact camera hints; usable desktop/narrow/short layouts; container-based renderer/camera sizing and offset/scroll-correct picking. Preserve all map, simulation, eligibility, camera binding and reset semantics. Increment 8 remains uncommitted pending human validation.
- Rebuilt `index.html` and `src/styles.css`: one scene column beside a compact scrollable panel, grouped by simulation controls, evacuation statistics, map/fuel and fire states. Five live counts and original state/fuel-coverage meaning remain clear; hints with semantic R key are below the canvas. Local system fonts only. Panels do not overlay the scene or introduce inactive controls. The scene itself retains its original background/assets/marker/style.
- At widths ≤800 px, the panel stacks below a viewport column 380–620 px tall (68svh within those bounds), and the page scrolls. Short desktop windows retain a 540 px minimum workspace and allow page scrolling. Desktop panel scrolling is independent of the canvas. No hidden/overlapping scene controls or full-page overflow lock.
- New `src/rendering/createViewportResize.js` observes the canvas parent with ResizeObserver, updates renderer buffer size without changing CSS dimensions, updates camera aspect/projection and the existing overview/reset framing. Window resize also handles DPR changes; pixel ratio remains capped at 2. `createScene.js` integrates and disconnects observer/window listener on cleanup. Canvas absolute positioning prevents drawing-buffer changes from resizing the parent. Navigation bounds/bindings/keyboard guards are unchanged.
- Existing ground picker already uses each event's current canvas bounding rectangle; no picking implementation change needed. Added a targeted test for embedded offsets, changed aspect, negative top after page scrolling, exact logical fuel/road cells and outside-canvas rejection. New viewport regression checks container-only resize, buffer/aspect/projection/framing updates, DPR cap/change, zero-size guard and listener/observer cleanup.
- Final `npm.cmd test`: **48/48 passed**. First run exposed two existing presentation assertions for explicit legend/fuel-coverage wording; retained that wording in the compact dashboard and reran successfully. No simulation regressions changed or relaxed. Final `npm.cmd run build`: passed, 24 modules; HTML 4.58 kB, CSS 4.20 kB, JavaScript 585.52 kB minified / 147.60 kB gzip. Accepted existing chunk warning remains visible with unchanged policy.
- Agent browser checks on development and final production preview: map/START/SAFE/routes and waiting agents visible inside the embedded viewport; desktop picking selects (32,32) and bare road rejects ignition. Narrow (360×640) picking selected (32,33), then the same cell after 96 px page scroll; bare-road rejection and panel clicks/wheel did not move selection. Production repeated the same scrolled fuel-cell selection. Panel wheel scrolling kept the visibly zoomed scene unchanged. No claim of physical drag checks.
- Development ignition (32,32) showed fire/evacuation counts, reached Evacuated 20 / Lost 0, then reset restored Waiting 20 / all others zero. Camera wheel and camera-only R worked during an active run. Production start/reset during activity restored counts/map while retaining wheel zoom; R restored overview. No visible-loss demonstration claimed: direct loss remains fixture-verified on the unchanged nonburnable-road map.
- Checked desktop 1280×720, narrow 360×640, short stacked 640×360 and short desktop 1280×360: proportional maps/labels and usable scrolling, canvas/buffer sizes follow the container instead of window dimensions, no horizontal document overflow. Restored temporary viewport override. Both inspected consoles returned no warnings/errors. Screenshot saved outside repository for handoff. Physical right/middle mouse drags and panel drags need human validation; no full MVP performance target measured.
- Changed files: index.html, src/styles.css, src/rendering/createScene.js, new src/rendering/createViewportResize.js, tests/ignitionInteraction.test.js, new tests/viewportResize.test.js, README, requirements and progress. Requirements record only the approved layout exploration; README documents structure, controls, pending checklist and safe comparison. All map/fuel/fire/cooling/timing, agent/pathfinding/hazard/loss, ignition workflow, dependencies and scene assets are unchanged.
- Safe layout comparison is deferred until this increment is validated and committed: stop project servers, confirm a clean working tree, switch to main for the preserved overlay layout; stop servers/check clean again before returning to feature/dashboard-layout. Rebuild before previewing each branch, because ignored dist output does not switch with Git. Do not switch branches with current uncommitted work, merge or discard changes to compare. No comparison switch performed this increment.
- Human checklist: (1) inspect map/labels, controls/counts/legends at desktop/narrow/short sizes with panel/page scrolling; (2) select fuel after resize/scroll and reject roads, checking panel clicks/wheel/drags cannot affect selection/camera; (3) physically pan/orbit, zoom/R and run (32,32), then reset during/after evacuation with camera preservation; (4) repeat in rebuilt preview and inspect console. Human Increment 8 validation pending.
- Development `http://127.0.0.1:5173/`; rebuilt preview `http://127.0.0.1:4173/`. Restart from FireFront: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`.
- Reviewed status/diff/new files and passed whitespace check. Work remains unstaged and uncommitted on feature/dashboard-layout; main unchanged. No merge/push/deployment or pacing tuning. Purple-marker redesign, richer assets/effects and road-width presentation remain deferred. Coordinated pacing/performance validation follows this layout exploration, not started now. Next task is human validation and requested fixes/closeout.

### Increment 8 follow-up — approved ignition shortcut (human validation pending)

- Re-read instructions/requirements/progress and inspected the uncommitted dashboard changes on feature/dashboard-layout. Preserved all dashboard work and main checkpoint 0e42f8c; no unrelated changes found.
- `src/ui/createIgnitionControls.js`: I calls the same toggle action as the button. Both respect disabled state and the simulation-start lock. No picking or fire start occurs; toggling retains any existing selection and clears pending pointer gestures as before. Ignore repeat, Ctrl/Alt/Meta, composition, default-prevented events and composed-path INPUT/TEXTAREA/SELECT/contenteditable targets (including editable ancestors). Existing R/camera code and pointer isolation unchanged. Keyboard listener participates in existing cleanup; tests inject an EventTarget instead of a browser window.
- `index.html` adds semantic kbd I beside the Place ignition label, reusing the R hint style; aria-keyshortcuts exposes the shortcut while the decorative hint is hidden from the accessible name. No other dashboard redesign or inactive controls.
- Added targeted shortcut regression in tests/ignitionInteraction.test.js: on/off and upper/lowercase, shared button behavior, no selection/start/callback, selection retention, repeats/modifiers/typing/composition/already-handled events, independent button disable, authoritative post-start lock, reset re-enablement and listener cleanup. Updated the existing presentation test to inject its keyboard stand-in; no simulation assertion relaxed.
- Final `npm.cmd test`: **49/49 passed**. `npm.cmd run build`: passed, 24 modules; HTML 4.63 kB, CSS 4.20 kB, JavaScript 585.83 kB minified / 147.65 kB gzip. Existing accepted build warning stays visible with unchanged policy. No dependencies, timing, map, simulation rules, speed/seed controls or camera changes.
- Agent browser checks on development and rebuilt preview: visible I hint; I on/off changes placement/status with all 20 still waiting and no selected cell; manual scene selection survives I off/on; after Start fire the disabled button stays off when I is pressed; reset restores use of I. R during an active development run reset only the camera while evacuation continued. Both inspected consoles returned no warnings/errors. Keyboard typing/modifier/held-repeat edge cases were verified through automated event fixtures, not claimed as physical user checks. Prior dashboard resize/scroll/picking/browser results remain recorded above.
- README documents shortcut and extended checklist; requirements records the approved shortcut. Pending human checklist: inspect desktop/narrow/short dashboard and panel/page scrolling; check I/button toggle, held-key/modifier/typing guards and no automatic selection/start; select fuel after resizing/scrolling and reject roads; verify locked I during a run and re-enablement after reset; physically pan/orbit, zoom/R, evacuation/counts/reset/camera preservation; repeat on preview and inspect console.
- Development http://127.0.0.1:5173/ and preview http://127.0.0.1:4173/ remain available. Restart commands remain as above. Reviewed diff/status and whitespace checks; all Increment 8 changes remain unstaged/uncommitted on feature/dashboard-layout for human validation. main unchanged; no merge/push/deployment, tuning or next increment. Full MVP performance remains unmeasured.

## 2026-10-08 — Increment 8 closeout

- User-reported validation: all four final Increment 8 manual checklist items passed — dashboard sizing, panel/page scrolling and selection alignment; I/button toggle, held-key/modifier guards and no automatic selection/start; I locked after Start fire and usable again after reset; physical pan/orbit, zoom, camera-only R, evacuation/reset and console in development and preview. Earlier automated and agent-browser checks remain separately recorded; no full MVP performance measurement claimed.
- Reviewed current branch/status and Increment 8 diff/new files: only dashboard/embedded viewport, approved ignition shortcut, targeted tests and related documentation. Latest verification remains 49/49 tests passing and successful production build; only closeout documentation changed since those checks. Whitespace check passed.
- Authorized checkpoint on feature/dashboard-layout: `feat: add simulation dashboard and ignition shortcut`. main remains unchanged at 0e42f8c for comparison. No branch switch for comparison, merge, push, deployment, pacing tuning or next increment started. Deferred visual feedback and coordinated pacing/performance work remain pending.

## 2026-10-08 — Validated dashboard adoption

- Started clean with feature/dashboard-layout at 19858c3 and main at 0e42f8c. Neither requested tag existed. Created annotated tags layout-original → 0e42f8c and layout-dashboard-baseline → 19858c3; no existing tag overwritten.
- Switched to main and adopted feature/dashboard-layout with `git merge --ff-only feature/dashboard-layout`. Fast-forward succeeded, preserving both branches and the tagged original/dashboard layouts. The dashboard and I shortcut retain the user-reported Increment 8 validation; no additional performance claim.
- This checkpoint changes only this adoption record: `docs: record dashboard layout adoption`. Next authorized bounded work is forest UI styling/ignition feedback on feature/forest-ui from resulting main. No forest implementation committed here; no push/deployment.

## 2026-10-08 — Forest UI / ignition feedback (human validation pending)

- Acceptance: adopt validated dashboard without rewriting history; preserve tags/branches; change surrounding theme and ignition feedback only. Read AGENTS, README, requirements and progress; initial tree clean at expected checkpoints. Dashboard adoption is recorded above. Adoption-only commit: `3fcf20c`. Created `feature/forest-ui` from resulting main. Dashboard branch remains `19858c3`; annotated tags preserve original `0e42f8c` and dashboard `19858c3`.
- HTML/CSS preserves viewport-left/panel-right, responsive stacking and scrolling. Forest framing, parchment/dark text, moss stepped raised buttons, warm accents, local typography and original CSS pine/keycaps theme the surrounding dashboard. Scene/map/assets/purple marker unchanged. Contained border flames are pointer-transparent and behind text; fixed button height prevents state layout shifts. Reduced motion disables animation but retains decoration.
- Button/I share unchanged toggle/keyboard guards: orange/flames on; off clears; Start fire disables/labels it Ignition locked with decoration retained until reset, including after burned-cool. Actual fire status remains independent. No shortcut selects/starts. Simulation reset preserves camera; R remains camera-only.
- New src/ui/createIgnitionCursor.js and two original cursor SVGs provide torch/blocked variants with identical 4,4 hotspot. Existing ground picker and authoritative fire eligibility determine feedback; createEvacuationSimulation only forwards existing eligibility. Render loop refreshes stationary hover after camera changes. Middle/right gestures, pointer leave/cancel, off/start and disposal restore auto cursor. Native artwork cannot intercept input or alter coordinates.
- Focused tests cover visual off/on/locked/cooled/reset, cursor fuel/road/null eligibility, exact coordinates, stationary refresh, camera gestures, leave and cleanup. Existing shortcut guards/run-lock and selection isolation retained. Since hover now picks, isolation assertions count actual selection attempts rather than picker calls; no selection restrictions relaxed.
- `npm.cmd test`: **50/50 passed**. `npm.cmd run build`: passed, 25 modules; HTML 4.82 kB, CSS 7.46 kB, JS 586.79 kB minified / 147.95 kB gzip. Accepted existing warning remains visible with unchanged policy. Dependencies/lockfile unchanged. Full MVP performance unmeasured.
- Agent development/production-browser checks: button/I on/off, fuel selection (32,32), road rejection with selection retained, torch/blocked cursor resolution, disabled Ignition locked and ineffective I, normal cursor after start/panel hover, reset restoring normal button/Waiting 20/others zero. Development reached selected-cell burned-cool while lock remained; no claim of full evacuation completion in this new pass. Preview showed movement/counts then reset during activity. Wheel zoom/R followed by selection remained aligned; panel heading clicks did not select. Both inspected consoles had no warnings/errors.
- Responsive 360x640 and 1280x360: no horizontal overflow, usable canvas and stacked/page scrolling; override restored. Default screenshot inspected for readable contrast, map space and contained flames. Desktop button was 126.5x42 in off/on states. Browser reports reduced motion true; computed animation none and opacity 1 verify static treatment. Ordinary animation is implemented but not observed with reduced motion off. Native cursor hotspot feel and physical right/middle drags remain human checks.
- README records adoption/current branch, safe tagged comparisons, feedback meaning, actual checks and manual checklist. Requirements records approved presentation scope only. Deferred: purple ring, richer assets/effects, abrupt road widths, coordinated pacing/performance, terrain thickness and scene-readability improvements. No simulation/map/camera/dependency changes or claimed user validation.
- Pending manual recheck: desktop/narrow/short readability/scrolling; I/button flames and guards; physical torch targeting/blocked road after camera/page movement, camera gestures/UI isolation; locked run, normal cursor, evacuation/reset/camera preservation/R; preview/console and animated versus reduced-motion containment.
- Development http://127.0.0.1:5173/; rebuilt preview http://127.0.0.1:4173/. Restart: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Existing project servers retained.
- Forest implementation/tests/docs remain uncommitted for human validation. Only adoption documentation newly committed. No forest merge/push/deployment or next increment.
- Final review: inspected tracked diffs and new cursor artwork/helper, verified both annotated tag targets and branch pointers, and passed git diff --check. Only the bounded forest presentation/feedback/tests/docs are changed; nothing staged or committed beyond adoption.

## 2026-10-08 — Forest UI closeout

- User-reported validation: all four final manual checklist items passed — readability/scrolling at desktop, narrow and short sizes; button/I toggle and flames clearing when off, torch targeting/blocked roads after camera movement; Start fire shows Ignition locked and reset restores placement while preserving camera; physical pan/orbit, panel isolation, animation/reduced motion and console checks in preview.
- The ignition-button flame effect is acceptable for now, but the user finds it visually limited. Improved animation is deferred feedback; no animation or other implementation change made during closeout.
- Prior automated/agent-browser results remain separately recorded: 50/50 tests, successful production build, and focused browser checks. Only closeout documentation changed since verification; full MVP performance remains unmeasured.
- Reviewed status/diff and new cursor files: only the forest theme, ignition visual/cursor feedback, tests and related documentation. Authorized checkpoint on feature/forest-ui: `feat: add forest theme and ignition visual feedback`. Main remains at `3fcf20c`; comparison tags and dashboard branch retained. No merge, push, deployment or next increment. Existing visual/pacing/performance follow-up remains deferred until separately requested.

## 2026-10-08 — Coordinated simulation pacing (human validation pending)

- Read AGENTS, README, requirements and progress; inspected clean feature/forest-ui at d549293 and main at expected 3fcf20c. Switched main and successfully fast-forward merged feature/forest-ui; main now d549293. Created feature/simulation-pacing from it. Existing branches and comparison tags retained; no unexpected work or forced/reset operations.
- Acceptance: slower observable propagation, longer differentiated burns, clear central reroute/trap/recovery and approximately 60–90 s demonstration as a soft usability target. Parameter-only runtime changes; no UI/assets/map/algorithm/hazard/loss/dependency changes. Shared 50 ms fixed step and 250 ms frame cap unchanged.
- Before modifying parameters, ran the actual shared simulation through new scripts/measurePacing.js at both coordinates. Baseline (32,32): first spread 1 s; A closes 7, representative agent 0 plans B/turns west 7.1; B closes/all trapped 10; A reopens/all recover 11.1; B reopens 14.1; first burnout 8, all fuel cool 22.4, all evacuated 39.55. Baseline (32,25): A already closed at ignition, all initially plan B; first spread 1; A reopens 6; B closes 17/reopens 21.1; no trapping; first burnout 4, all cool 29.2, evacuation 63.5. The old alternative-route timing must not be reused for new settings.
- Four coordinated values changed: ignition threshold 1 → 2 exposure units (rate stays 1 per neighbor/s); consumption 1 → 1/3 fuel unit/s; cooling 5 → 8 s; agent speed 2 → 1.5 cells/s (1 → 0.75 world units/s). Fuel stays grass 4 / brush 6 / forest 10, so burns become 12 / 18 / 30 s instead of 4 / 6 / 10 s. Single-neighbor delay doubles to 2 s, two neighbors take 1 s; forest stays longest. These are illustrative, not physically calibrated wildfire values.
- Candidate measured (32,32): first spread 2; A closure and agent-0 westward B turn 14; B closure 20; first trapped 20.15, all 20 trapped 20.2; A reopening/all recovery 26.15; B reopening 32.1; first burnout anywhere 22; all fuel cool 52.7; all 20 evacuated 60.8, zero lost. Whole-population trapping lasts 5.95 s instead of 1.1 s. Six seconds separate closures. This provides the intended demonstration with a modest 25% walking-speed reduction rather than extreme slowing.
- Candidate (32,25): A closed immediately and all initially plan B; first spread 2; first burnout 12; A reopens 16; all agents have crossed B by 26.35; B closes 34/reopens 46.1; no trapped agents; all 20 evacuate 47.35, zero lost; all fuel cool 66.2. Tradeoff: later fire lets agents cross B safely, avoiding the old detour and making evacuation faster despite slower walking. Remaining fire keeps the whole demonstration around 66 s. This alternative is intentionally distinct from the central trapping scenario.
- Measurement uses the real shared clock and BFS for each route with the other route disabled on temporary map copies; every simulation step checks population. Turn-back is actual representative-agent westward movement while its path uses B. Simulated seconds are rounded to 0.05 s resolution; background/long-frame drops can make browser wall time longer. These are scenario measurements, not performance measurements. Road reopening follows loss of adjacent burning buffers, not cooling of nonfuel roads; hot off-path cells remain hazardous themselves.
- Updated timing-dependent boundary tests to intended new exposure, burn and cooling times; kept rejection/no-reignition/loss/state/route assertions. Small controlled partial-segment navigation fixtures explicitly keep their 2 cells/s test speed and positions; actual-map tests use new default speed. Tiny exposure-reset fixture explicitly retains its short 0.25 s source. Extended ordinary 20/30/60/144 FPS shared reset/replay test to 80 s and added pacing tests for both actual-map traces, repeatability, conserved population and B crossing before closure. Initial test run identified 16 obsolete timing assumptions; after updating them, final **52/52 passed**.
- `npm.cmd run build`: passed, 25 modules; HTML 4.82 kB, CSS 7.46 kB, JS 586.80 kB / 147.95 kB gzip. Existing accepted chunk warning remains visible with unchanged policy. No dependencies changed. Formal MVP performance remains unmeasured.
- README now documents current values, full before/after timing comparison, measurement command and manual checklist; requirements records approved pacing without changing acceptance scenarios. Historical user-validation timing records retained as historical, not new validation.
- Agent-browser checks: development (32,32) visibly progressed through neighboring spread to cooled fuel and Evacuated 20 / Lost 0, then reset to Waiting 20. Rebuilt preview showed central spread/burning-hot states, reset during activity with zoom preserved, R restoring overview, and (32,25) selection/start/completion with 20 evacuated/zero lost; another central preview run also completed. Preview reset after completion works. Both inspected consoles were clear. Exact trapped/recovery intervals are automated trace results, not a captured browser measurement; a timed browser wait did not capture that phase. Screenshot records completed preview, not trapping. Physical mouse checks and subjective pacing remain pending human validation.
- Development http://127.0.0.1:5173/ and preview http://127.0.0.1:4173/ remain running. Restart: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`; production: `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Run timing measurements with `node scripts/measurePacing.js`.
- Deferred improved button-flame animation, purple-marker refinement, terrain thickness, scene readability, richer assets/effects and road-width feedback retained; none changed. Next task is human pacing validation and requested fixes/closeout. Formal performance validation is still pending; this work does not claim the complete MVP performance target.
- Final review: runtime diff is limited to the two configuration files; no changes in world/rendering/UI/styles/HTML/package manifests. Scenario helper and regression diffs reviewed, including intermediate 20/40/60/80 s cross-frame-rate comparisons; final test rerun remained 52/52 passed. git diff --check passed. Changes remain unstaged/uncommitted on feature/simulation-pacing; main stays at adopted d549293. No push/deployment, pacing commit, or next increment.

## 2026-10-08 — Coordinated pacing closeout

- User-reported feedback: the checklist was satisfactory and agent movement was not objectionably slow. The user requested keeping all current pacing values, including 1.5 logical cells/second. This records the feedback as given; it does not infer additional individual manual checks, exact browser event measurements, or a full performance benchmark.
- Retained ignition threshold 2 exposure units at 1 unit per neighbor/second, consumption 1/3 fuel unit/second, grass/brush/forest fuel 4/6/10 (12/18/30 second burns), cooling 8 seconds, and agent speed 1.5 cells/second. Shared 50 ms fixed step and 250 ms frame cap unchanged. No runtime or test changes during closeout.
- Reviewed status and pacing diff/new measurement/tests; only pacing configuration, related regression checks, measurement helper and documentation included. Latest verification remains 52/52 tests and successful production build; only closeout documentation changed afterward. Automated timings and earlier agent-browser observations remain separately recorded. Full MVP performance remains unmeasured.
- Authorized checkpoint on feature/simulation-pacing: `feat: tune fire and evacuation pacing`. Main remains at d549293; existing branches/tags retained. Deferred visual feedback and formal performance validation remain pending for separately requested work. No merge, push, deployment or next increment.

## 2026-10-08 - Scene readability (human validation pending)

- Read AGENTS, README, requirements and progress; inspected clean feature/simulation-pacing at expected fe9329a and main at expected d549293. Switched main and fast-forward merged validated pacing to fe9329a; created feature/scene-readability from it. Existing branches and comparison tags retained; no force/reset, unrelated changes or new commit.
- Acceptance: smaller readable labels, compact selected-cell marker, low flames and distinct hot/cool states with less obstruction, shallow visual terrain thickness. Preserve all map/fuel/connectivity, simulation timing/state/hazard/loss/navigation, camera/framing/bindings, dashboard layout, ignition workflow, dependencies and reset semantics.
- createMapView: START/SAFE width 5.5 -> 2.7 world units; route labels 6 -> 3.2, relocated just outside lanes. Compact forest backgrounds/parchment text remain camera-facing. Hollow amber square with dark border replaces purple hovering ring, exactly one cell wide at y=0.025. Outline renders above decorative trees so sparse models cannot hide selection. Ground coordinates and authoritative picker unchanged.
- createFireView: three instanced batches (orange tapered flame tongues, yellow cores, flat red ember strips) replace the tall opaque box indicators. Burning uses scorched brown full-cell ground, shrunk/charred vegetation and short flames (maximum tongue height 0.335 world units before 8% flicker). Burned-hot uses dark char plus flat embers without flames; burned-cool uses ash-gray ground without embers/flames. Exhausted vegetation disappears; reset restores original matrices/colors and all ground coverage. State distinctions include geometry, not color alone. UI legend/swatch cues updated only; button flames and all other dashboard styling remain unchanged.
- Flicker uses render timestamp and stable cell-index sine phase only; no randomness, simulation timers or state mutations. Reduced motion is read from the media preference each frame and uses static shapes, without unnecessary per-frame buffer writes in static mode. Only burning instances animate; state changes use partial updates. Cleanup releases new batches/geometry/materials and stops the existing loop. No particles, smoke, extra lights, textures/downloads or dependencies.
- Two simple soil/rock boxes align to the 32x32 world boundary and reach y=-0.69, entirely below the unchanged y=0 logical surface. Base/decorations never enter ground-plane picking. Framing, navigation limits and playable elevation are unchanged.
- Automated: npm.cmd test **54/54 passed**. Updated lifecycle presentation checks assert actual flame/ember activation, ground colors, marker alignment and reset across propagated cells. New focused tests check rendering-only flicker/state isolation, static reduced motion, burning decoration charring and burnout removal/reset restoration, cell-bounded flame/outline sizes, below-ground boundary-aligned base and rejection of projected front/side soil faces with canvas offsets. Existing map, loss, camera, ignition, fixed-step, conservation and replay regressions pass.
- npm.cmd run build passed: 27 modules; HTML 4.86 kB, CSS 7.57 kB, JS 615.23 kB / 156.39 kB gzip. Existing warning remains visible and threshold/policy unchanged. No package changes. git diff --check passed.
- Reran node scripts/measurePacing.js: unchanged actual-map traces. (32,32): first spread 2 s, A/B close 14/20, all trapped 20.2, all recover 26.15, B reopens 32.1, all fuel cool 52.7, all 20 evacuate 60.8, zero lost. (32,25): A closes immediately, first spread 2, A reopens 16, all cross B 26.35 before B closes 34, B reopens 46.1, evacuation 47.35, all cool 66.2, no trapping/loss. Exact timing is automated simulation evidence, not a browser/performance measurement.
- Agent-browser development checks: smaller labels/clear lanes, amber selection at (32,32), road rejection preserving selection, low neighboring flames, visible moving agents, an observed all-20 trapped phase, and mixed flames/hot embers/cooled ground with vegetation removed. Reset restored original ground/vegetation and Waiting 20 while preserving zoom; selecting after zoom still resolved (32,32). R restored overview. At 360x640 and 1280x360, no horizontal overflow, usable viewport with existing page/panel scrolling. Narrow selection at (31,33) remained the same after 160 px page scrolling and clicking the corresponding shifted canvas point. Responsive override restored.
- Rebuilt production-preview checks: initial labels/base, selected (32,32), rejection at road/front-boundary area with selection retained, locked ignition, visible progression to all cooled/20 evacuated/zero lost; reset and another run/reset during activity restored visuals/counts and preserved zoom, then R restored overview. A panel heading click did not change selection. Both inspected consoles were clear. Screenshots saved outside the repository show useful-zoom selection, flames and mixed states. Browser reduced-motion preference was true, so static treatment was observed; ordinary flicker is automated-test verified, not visually assessed with reduced motion off. No obvious slowdown observed during these checks; no FPS benchmark or full MVP performance claim.
- Pending human validation: physical right/middle camera gestures and targeting; label readability at default/zoom/orbit, especially narrow/distant views; torch/outline alignment and base-side rejection; shape distinctions/road-agent visibility; ordinary flicker versus static reduced motion; reset/camera/UI isolation and preview/console. Small labels naturally need zoom for detail in very narrow overviews. Terrain sides are intentionally subtle at the high overview angle. No user validation inferred.
- Deferred: improved ignition-button flame animation, richer assets/effects, abrupt road-width presentation and formal performance validation. Marker/terrain/readability work is now addressed by this increment, subject to human validation. No changes to calibrated physics (none claimed), pacing, map geometry/data or agent rules.
- Development http://127.0.0.1:5173/ and production preview http://127.0.0.1:4173/ remain running. Exact restart: npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort. Production: npm.cmd run build, then npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort. Rebuild preview after edits. Next task: human visual validation and requested fixes/closeout only.
- Final review: runtime changes are confined to rendering and legend descriptions/swatches; no world/simulation/agent/UI-action/camera-control/dependency changes. Reviewed changed/new source, presentation tests and docs; all scene-readability changes remain uncommitted on feature/scene-readability. Main remains at adopted fe9329a. No merge of this branch, push, deployment or next increment.

## 2026-10-08 - Scene-readability feedback and tree lifecycle correction

- User-reported validation: checklist 1 passed (labels/terrain presentation at overview, zoom/orbit and narrow/short layouts). Reset restoration, camera preservation, R and preview-console checks passed. Burning visuals are improved; ember appearance is acceptable for MVP. Reduced-motion manual validation and terrain-side rejection remain explicitly unconfirmed. Do not infer that the complete remaining checklist passed.
- User requested a rendering-only correction: trees were shrinking into short dark remnants too early. Burning forest trunks/crowns now retain their exact standing transforms throughout burning, with darkening only. Once the cell becomes burned-hot after exhaustion, crowns hide and trunks become short dark charred stumps (35% original height, 80% width). Burned-cool retains the charred remnant but has neither active flames nor embers. Other vegetation behavior is unchanged. Reset restores all original trunk/crown transforms and colors. This supersedes the earlier entry describing shrinkage of all burning vegetation and disappearance of all exhausted vegetation.
- Extended the existing real-Three.js lifecycle regression to assert standing trunk/crown transforms at ignition and near exhaustion (29.95 simulated seconds), transition after exhaustion, zero crown scale plus short charred trunk in hot/cool states, absence of active flame/core in both exhausted states, hot-only embers, and exact reset restoration. Existing state isolation, timing, navigation, hazards, loss, map, camera and ignition checks retained.
- npm.cmd test: **54/54 passed**. npm.cmd run build: passed, 27 modules; JS 615.40 kB / 156.46 kB gzip. Existing build warnings remain visible with unchanged thresholds. No fuel/configuration/timing/hazard/walkability/simulation/map/dependency changes or falling-tree physics. This is not a performance benchmark.
- Targeted human recheck: ignite forest (32,32); confirm standing darkening trees throughout its approximately 30-second burning phase, short charred stumps only at burned-hot, no flames/embers when burned-cool about 8 seconds later, and original trees/colors after reset. Previously unconfirmed reduced-motion and terrain-side rejection checks remain pending. Leave all scene-readability work uncommitted on feature/scene-readability; main unchanged at fe9329a. Next task remains human validation/requested fixes, not another increment.

## 2026-10-08 - Tree-local flame height refinement

- User-reported feedback: corrected tree lifecycle and reset look satisfactory. Forest flames still looked too short relative to standing trees. Reduced-motion manual validation and terrain-side rejection remain explicitly unconfirmed; no additional manual passes inferred.
- Rendering only: createMapView passes the actual decorative tree-cell set and standing crown height to createFireView. Tree-model cells alone scale active flame/core height so the highest tongue reaches approximately 70% of the 1.075-world-unit standing tree (0.7525 world units nominal, plus existing 8% flicker). Grass/brush and undecorated forest-floor cells retain their low 0.335-world-unit flames; no blanket tall forest fire layer. Widths are not enlarged. Narrow tongues are distributed around stems within each cell so raised flames are visible beside opaque crowns rather than hidden inside them. No additional batches, lights, assets or dependencies.
- Standing/darkening trees, burnout stumps, hot embers, cooled states and reset behavior preserved. Simulation data/rules/timing, fuel, hazards, walkability and agent speed unchanged. Flame animation remains rendering-only with static reduced-motion behavior.
- Extended checks assert the real rendered standing-tree/flame-height ratio, unchanged low flames at a burning forest-floor neighbor without a model, and low grass/brush flames. Existing near-exhaustion, hot/cool/no-flame/hot-only-ember and reset assertions retained. npm.cmd test: **54/54 passed**; production build passed (27 modules, JS 615.60 kB / 156.55 kB gzip). Existing warnings remain visible; no threshold changes. This is not a full MVP performance measurement.
- Rebuilt production preview at http://127.0.0.1:4173/: selected/started (32,32), zoomed and inspected propagation with taller tree-local tongues, standing silhouettes and visible roads/agents. Observed all 20 trapped with fire active; console clear. Static reduced-motion preference was active in the automation browser; this is agent-browser evidence, not user manual validation. Saved screenshot outside the repository. Current flames remain intentionally simple; subjective height/readability needs user recheck.
- Targeted pending recheck: ignite (32,32) and inspect tree flames at overview/useful zoom or orbit; taller tongues should approach 70% of standing trees while floor/grass/brush flames remain low and routes/agents stay visible. Confirm unchanged hot embers/cooled stumps and reset. Reduced-motion manual validation and terrain-side rejection are still pending. All work remains uncommitted on feature/scene-readability; main remains fe9329a. No merge/push/deployment/next increment.

## 2026-10-08 - Restore compact ground flames; fuller tree engulfment

- User feedback: the latest narrow flames look too small/puny; the earlier fuller compact flame suited bushes and grass. Only trees needed a larger, visibly engulfing flame treatment. This is feedback requesting another visual correction, not approval of the previous flame refinement. Earlier user-reported satisfactory tree lifecycle/reset is retained. Reduced-motion and terrain-side rejection remain manually unconfirmed.
- Rendering-only correction: restored the original ground-fuel orange three-tongue cluster and yellow core dimensions/positions for grass, brush and undecorated forest-floor cells. Added separate broader orange/yellow surrounding clusters at actual tree-model cells, reaching around crown height (highest tongue 105% nominal standing height, plus existing 8% flicker). This supersedes the earlier narrow 70%-height style in response to the engulfment request. Cell footprints stay bounded, with gaps for visible standing silhouettes; floor cells do not gain tall flames. Standing/darkening trees persist until exhaustion; charred stumps, hot-only embers and cool/no-flame behavior remain unchanged.
- Tree effects use two small additional instanced batches sized only to the actual decorative tree population. Logical-to-instance slots prevent tall effects appearing in other fuel cells; no duplicate low cluster at a burning tree. Existing buffer-update, static reduced-motion and cleanup behavior retained. No simulation parameters/rules, fuel, timing, map, hazards, walkability, agents, camera, UI layout, dependencies or button decoration changed.
- Tests updated for the restored compact flame width/height, crown-height tree cluster, actual-tree-only instance count, no duplicate floor flame at tree cells, low flames at an adjacent undecorated forest cell, flicker/state isolation and tree hot/cool/reset lifecycle. npm.cmd test: **54/54 passed**. npm.cmd run build passed (27 modules; JS 615.96 kB / 156.71 kB gzip). Warnings stay visible with unchanged policy. git diff --check passed. No full performance measurement claimed.
- Both development (http://127.0.0.1:5173/) and rebuilt production preview (http://127.0.0.1:4173/) checked: select/start forest (32,32), zoom, visible surrounding tree flames and restored fuller low flames during spread, standing silhouettes, routes and moving agents; hot/cooling areas retain flat embers while later trees burn. Both inspected consoles clear. Reset in both restored original trees, ground and Waiting 20 while preserving zoom. These are agent-browser observations, not new user manual passes. Saved preview screenshot outside the repository.
- Pending targeted recheck: compare compact grass/brush/floor flames with crown-height surrounding tree flames during (32,32); assess whether trees now look engulfed while roads/agents remain readable. Check burnout and reset again if needed. Reduced-motion manual validation and terrain-side rejection remain unconfirmed. Preserve prior passed user checks without inflating them. All increment work remains uncommitted on feature/scene-readability; main stays fe9329a. No merge, push, deployment or next increment.

## 2026-10-08 - Scene-readability closeout

- Final user-reported validation: terrain sides reject ignition; reduced-motion behavior works; latest flames are acceptable and roads/agents remain readable; burnout and reset work. These resolve the previously unconfirmed terrain-side/reduced-motion manual checks and latest flame recheck.
- Retained earlier user-reported checks: checklist 1 passed; reset restoration, camera preservation, R and preview-console checks passed; corrected standing-tree/burnout lifecycle and reset looked satisfactory; ember appearance is acceptable for MVP. No additional individual manual checks or performance measurements inferred.
- Scene-readability increment completed and validated for the authorized checkpoint. Latest automated results remain 54/54 tests, successful production build and passing diff checks; only documentation changed during closeout. Simulation/map/timing/agent/hazard/loss/camera/ignition rules and dependencies unchanged. Formal MVP performance remains unmeasured. Deferred richer assets, road-width presentation and improved ignition-button flame animation remain future work.
- Reviewed Git status, tracked diff and both new rendering/test files; include only scene-readability rendering, legend, regression tests and related documentation. Commit on feature/scene-readability: feat: improve scene labels terrain and fire visuals. Main remains fe9329a; existing branches/tags preserved. No merge, push, deployment or next increment. Next work requires a separately requested increment.


## 2026-10-11 — FPS readout and reproducible local performance verification (human validation pending)

- Resumed the unfinished feature/performance-validation increment after reading instructions, README, requirements, progress and implementation/diff. Preserved saved code; did not repeat adoption or branch creation. HEAD and main are 387f42e, with prior branches/comparison tags retained. Earlier adoption fast-forwarded validated scene readability from fe9329a and created the current branch. No unrelated work found. Discarded the interrupted earlier capture as evidence; its browser session no longer existed.
- Acceptance: compact actual-time FPS from the existing render loop; hidden time excluded/return baseline reset; independent simulation timing, cleanup and no dependencies. Small opt-in production capture/export records conditions, two 60-second foreground runs from (32,32), window dips/p95/count conservation and completion. No changes to timing, map, agents, visual quality or DPR limits.
- Implementation retained: src/performance/frameMetrics.js measures frames/elapsed and real uncapped intervals; createPerformanceReadout.js handles header display, opt-in capture, invalidation, completion and JSON export, without a global debug API or second loop. benchmarkConditions.js flags invalid workload/software renderer. createScene supplies after-render wall timestamps and read-only conditions; main wires it into existing UI/loop/cleanup. index/styles add a compact wrapping header readout/export link. vite.config.js embeds commit/dirty/build metadata at build time. Explicit benchmark-only animation=normal restores existing normal scene/button animations when system reduced motion is enabled; ordinary URLs still honor accessibility preferences.
- Re-ran npm.cmd test: **60/60 passed** (six performance-focused tests plus prior regression suite). Fixtures test sampler math, stalls, hidden/return sampling, reset independence, invalid workload, interrupted capture, two-run export/evacuation and cleanup. Synthetic test FPS is not benchmark evidence. npm.cmd run build passed: 30 modules, JS 622.37 kB / 159.42 kB gzip; accepted build warning remains visible under unchanged policy. No dependency changes. Current build stamped 2026-10-11T17:38:32.578Z, 387f42eb5ee8b059d329e5b3edbcf6f179b601d7 plus uncommitted instrumentation.
- Local browser/server access initially failed through sandbox sockets. Stopped only the two servers started in this session and restarted those dev/preview servers with approved local access. No unrelated Node processes terminated. Development http://127.0.0.1:5173/ and preview http://127.0.0.1:4173/ now running. Exact restart: npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort; production npm.cmd run build then npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort.
- Two **fresh complete** visible/focused automated production benchmarks, >=5 s warm-up, default overview, normal animation, (32,32), reset/repeat. Baseline browser 1280×720; embedded canvas CSS/buffer 922×555, DPR 1. Run 1: 60.0009 s, 8639 frames, average 143.981 FPS, lowest complete window 142.020 FPS, p95 7.5 ms, 0/59 complete windows below 30. Run 2: 60.0069 s, 8641 frames, average 144.000 FPS, lowest window 143.000 FPS, p95 7.5 ms, 0/59 below 30. Trailing partial windows are separately exported and excluded from the complete-window floor. No recorded hidden/focus/camera/resize/count interruptions. Simulation time at capture end 60.0 s for both; all 20 evacuated at 60.8 simulated seconds, wall completion 60.7995 / 60.8058 s, zero lost and zero other final states.
- Environment: visible automated Codex in-app browser, not headless/physical mouse; reduced UA Chrome/155.0.0.0 (exact patch unknown). Windows 11 Home 10.0.26200, Ryzen 7 8845HS 8 cores/16 logical processors, 15.26 GiB OS-visible RAM, WebGL2 ANGLE NVIDIA RTX 4060 Laptop GPU / D3D11. NVIDIA driver 32.0.16.1656; AMD integrated graphics also present. Renderer names hardware GPU without a software indication; independent browser acceleration-setting confirmation unavailable. No unique machine identifiers or unrelated personal data collected. GPU/OS details and raw conditions in docs/performance.md and performance-results.json.
- The observed local 30 FPS criterion is met by complete-window floors as well as averages. This does not establish a full 1280×720 canvas, arbitrary sliding-window floor, GPU execution time, other hardware, physical-browser result or complete MVP acceptance/performance sign-off. Measurement intervals include real scheduling stalls; original simulation frame cap remains unchanged. No concrete bottleneck requiring a fix observed.
- Browser checks: production completion and reset restored Waiting 20; FPS readable/updated at desktop, 360×640 and 1280×360 without horizontal overflow. Preview road rejection retained no selection and panel heading interaction did not select; R/default conditions confirmed. Development ordinary URL has FPS and no benchmark report; I selected (32,32), Start fire worked, wheel zoom, reset during activity and R worked, counts restored. Both inspected consoles clear. Switching automation tabs left the earlier document visible, so true hidden-tab return is fixture-tested, not manually/browser-demonstrated. Physical tab-return, mouse gestures and readout/measurement reproduction remain pending human validation. No new user manual passes inferred; ordinary zero-loss runs do not visibly validate lethal fixtures.
- Created docs/performance.md and raw performance-results.json with methodology, actual results, build/environment limitations and physical-browser reproduction; updated README and performance-status wording in requirements without redefining target/simulation scope. Final diff review/check performed; all changes remain uncommitted on feature/performance-validation. No push/deploy/merge of this branch or submission work.
- Deferred richer assets, road-width presentation and improved ignition-button flames remain unchanged. Next task: human FPS/visibility/navigation checks and physical-browser measurement reproduction, then requested fixes/closeout. Do not begin another increment without instruction.

## 2026-10-11 — Performance increment manual feedback

- User confirms FPS readability across window sizes, sampling returning after minimizing, and navigation/ignition/reset behavior. This is user-reported validation, separate from automated measurements.
- Whether both development and production-preview consoles were checked remains unconfirmed. The manual benchmark has not been performed because the procedure was unclear; no physical-browser benchmark result or additional passes are inferred.
- Providing a beginner walkthrough of the existing capture/export workflow. No feature changes or commit; performance-validation work remains uncommitted pending measurement and remaining validation.


## 2026-10-11 — Performance-validation closeout

- Final user-reported manual validation complete: FPS readability across window sizes, sampling returning after minimizing, navigation, ignition, simulation reset and camera preservation. Both development and production-preview consoles were checked by the user with no red errors. This records the reported checks only; it does not infer absence of all warnings.
- Optional manual benchmark reproduction: **not performed**, explicitly skipped by the user; not recorded as passed. Retain both completed automated production captures, raw results, workload dimensions, hardware/acceleration uncertainty and all documented local-result limitations. No additional physical-browser benchmark evidence or broader/full-canvas performance claim.
- Reviewed Git status, tracked diff, new measurement modules/config/tests and saved two-run evidence. Only this performance-validation increment and related documentation included. Latest runtime verification remains 60/60 tests, successful production build and passing diff checks; only documentation changed during closeout, so measurements retain their original build metadata.
- Authorized checkpoint on feature/performance-validation: feat: add FPS monitoring and performance verification. Main remains 387f42e; prior branches/tags retained. No merge/push/deployment or next increment. Increment closed with user validation above; deferred visual feedback and local measurement limitations remain documented. Further work requires a separate user instruction.


## 2026-10-11 — Assignment 3 source-submission preparation (documentation review pending)

- Read AGENTS, README, requirements, current progress and performance documentation. Verified clean main at expected 34c9ddd and no configured remote before edits. The validated performance increment is already fast-forward adopted; did not repeat merges, create branches, configure a remote or publish anything. Application, tests, dependencies, lockfile and ignore rules unchanged.
- Replaced the accumulated historical README with a current first-reader guide: fixed authored 64×64 map and 20-agent MVP, actual prerequisites/locked install/dev/build/preview commands, ignition/camera/reset controls, current (32,32)/(32,25) timings, tests/pacing/performance links, known limitations, accurate Codex assistance and separately reported human validation. Lists all five technical pillars distinctly from the three user interaction stages; describes NPC implementation as a state machine, not behavior trees. Historical implementation details remain in progress/requirements. Updated performance documentation's adoption note while retaining original raw benchmark metadata/results and limitations. No semester-wide completion claim.
- Publication audit: inspected all 51 tracked paths and all 15 commits reachable from branches/reflogs, scanning 161 historical blob versions (largest 125311 bytes), plus commit messages and historical filenames. No matches found for common GitHub/AWS/OpenAI/Slack credential patterns, private-key headers, quoted credential assignments, credential-bearing URLs or private-correspondence headers; no tracked environment/credential files, correspondence attachments, dependency directories, build output, coverage, logs or archive files found. This is a bounded pattern/manual review, not a guarantee against every possible secret format. Raw benchmark JSON and package lock are intentional useful evidence/reproducibility data, not disposable generated output.
- Publication finding requiring a decision before public publication: docs/progress.md contains five local Windows user/install/workspace paths, also present across its historical blob versions. Reported their location/category without reproducing values here; left content/history intact. Sanitizing only the current file would not remove history exposure. Git commits contain one author name/email identity, as normal Git metadata; values withheld in the review. Confirm acceptability of those metadata/path disclosures or explicitly authorize a separate remediation plan before publication. No files deleted or history rewritten. Benchmark OS/CPU/GPU/RAM/browser information is intentionally retained for the required measurement evidence and contains no unique machine identifier.
- Ignore rules verified for node_modules/, dist/, coverage/, logs/, .env, .env.local and log files. .env.example is intentionally trackable. No local .npmrc/.vscode/.idea exists in the current project; those names are not currently ignored, so review them before any future addition (especially registry credentials). AGENTS, requirements, progress and test/performance evidence preserved.
- Reproducibility: created an isolated source-only archive checkout of commit 34c9ddd in an OS temporary directory, without touching the working project's dependencies/build/servers. Regular Windows Node 24.21.0, npm 11.19.0. Manifest dependencies/devDependencies/engines and exact installed lock entries agree (Three.js 0.186.1, Vite 8.3.2; Node ^20.19.0 || >=22.12.0). npm ci installed 16 packages, audited 17, reported zero vulnerabilities at check time. No dependency upgrades performed.
- In the isolated checkout, npm test passed **60/60**; npm run build passed (30 modules, JS 622.17 kB /159.30 kB gzip). Existing accepted chunk warning remains visible. Without .git, the optional build-metadata probe prints three Git-not-repository diagnostics and falls back to unknown metadata; exit status/build remain successful. Documented this source-archive limitation; did not alter app/config. Metadata differs from the original Git-backed benchmark build, so this is reproducibility verification, not replacement FPS evidence.
- node scripts/measurePacing.js in isolation reproduced documented scenarios: central first spread 2 s, A/B closures 14/20, all trapped 20.2, recovery 26.15, evacuation 60.8; alternative first spread 2, A closure immediate, B crossing 26.35 before closure 34, evacuation 47.35, all cool 66.2. Both final counts 20 evacuated/zero lost. These are simulation traces, not new browser measurements or user checks. Existing two automated FPS results and optional manual benchmark **not performed** status retained.
- GitHub CLI not found in current/user/machine PATH or checked standard install locations; authentication status unavailable to verify. No credentials read/printed, sign-in or installation attempted. git remote -v remains empty. CLI absence is not a source-build blocker; remote creation/upload/push/deployment remain separately authorized future actions.
- Readiness: source reproducibility checks pass; documentation ready for user review. Public publication remains pending the local-path/Git-author metadata decision above. Current source changes are limited to README.md, docs/performance.md and this progress entry and remain uncommitted on main. Reviewed diff and diff whitespace checks; no simulation/UI/scaling/stress-mode work or new increment begun. Temporary verification checkout is outside publication contents and retained rather than deleting files automatically. Next task is user documentation/privacy review; other Assignment 3 deliverables remain separate work.


## 2026-10-11 — Current-file publication privacy and local configuration review

- Replaced all five personal absolute Windows paths in the current documentation with a project-root reference, a generic %LOCALAPPDATA% Node installation example, and terminal instructions to run from the project folder. Existing environment/version/checkpoint/validation records, scenario timings and benchmark hardware/results preserved. README and other docs had no personal absolute paths to remove. This changes current files only: historical personal paths remain in docs/progress.md (16 historical blob versions in the current branches/reflogs scan).
- Inspected distinct author and committer identities and reported their exact values privately in the chat, not copied into repository documentation. Both roles use one identity. No Git identity changes, history rewrite, file deletion, remote creation or publication. Previous bounded audit found no credentials/private keys/private correspondence; no additional publication findings beyond local paths/author-committer identity. Intentionally documented benchmark hardware and ordinary project context remain preserved.
- Added narrow local-only ignore rules: .npmrc / .npmrc.local; root VS Code settings.json and explicitly named *.local.json; root JetBrains workspace/tasks/dataSources.local metadata and shelf; root Visual Studio .vs cache; explicitly named *.local.code-workspace files. The root VS Code settings.json is treated as local by project convention; a settings.example.json stays trackable for useful shared defaults. Shared VS Code tasks/launch/extensions, other JetBrains project settings and normal shared code-workspace files remain trackable; editor directories are not blanket-excluded. No existing editor/npm config files found or removed.
- Verified ignored local examples and trackable shared examples with Git check-ignore; rescanned current README/docs for absolute drive/user paths and reviewed the final documentation/ignore diff. Application remains unchanged; previous isolated installation, 60-test and build results still apply (no new runtime changes/tests inferred). All submission-preparation/privacy/ignore changes remain uncommitted on main at 34c9ddd. Historical exposure is explicitly retained pending a separately authorized decision; no identity/history cleanup performed.


## 2026-10-11 — Source-submission preparation closeout

- FireFront submission documentation finalized with project-focused wording. README retains setup/run/build instructions, all five technical pillars and separate interaction stages, current scenarios, state-machine explanation, limitations, accurate development-assistance/human-validation distinctions and performance evidence. No individual contribution sections or repeated team attribution added; team names belong on the separate report cover.
- Current path cleanup and narrow local npm/editor ignore rules retained. Git authorship/committer configuration and existing history preserved as explicitly requested; historical path findings are not erased. No personal emails or full personal paths reproduced in this closeout record. Publication is not authorized by this documentation checkpoint.
- Reviewed only .gitignore, README.md, docs/performance.md and docs/progress.md. Documentation checks cover local links, manifest/lockfile commands/versions, five pillars/state-machine wording, current path absence, preserved raw benchmark evidence, and ignored local versus trackable shared examples. Diff whitespace checks pass; application/test/configuration code unchanged, so the full benchmark was not repeated. Prior isolated npm ci, 60/60 tests, build and deterministic scenario checks remain the runtime verification evidence.
- Authorized checkpoint on main: docs: prepare FireFront source for submission. No remote creation, push, upload or deployment. Further Assignment 3 work requires a separate instruction.


## 2026-10-11 — GitHub Pages deployment preparation (uncommitted; not deployed)

- Read FireFront instructions, requirements and current progress; verified clean main at e3a0c51, origin/main at the same commit, matching origin URL and remote main via read-only ls-remote. Previous authorized source publication is complete; this increment does not authorize another push or a deployment.
- Consulted current official Vite static-deployment guidance and GitHub custom Pages workflow documentation, plus official action manifests/release references. Vite recommends /<repository>/ for a project site, so vite.config.js now sets base to /FireFront/ while preserving the existing __BUILD_INFO__ definition and Git/build metadata unchanged.
- Added .github/workflows/pages.yml: push to main or manual dispatch, guarded to main; pinned official checkout v7, setup-node v7, upload-pages-artifact v5, configure-pages v6 and deploy-pages v5 revisions verified against official repositories. Uses tested Node 24.21.0 and npm cache, npm ci, npm test, npm run build, then uploads only dist. Separate deployment waits for successful build/test/artifact, uses github-pages environment and outputs page URL. Global permissions empty; build contents:read only; deploy pages:write and id-token:write only. Checkout does not persist credentials. Configure Pages uses default enablement=false, so it does not auto-enable repository settings. Existing branches/tags, authorship and simulation behavior unchanged.
- Small URL substitutions only in README and the current performance reproduction instructions: local dev/preview/benchmark URLs now include /FireFront/. Documentation structure and historical performance results/hardware/metadata remain unchanged. No source, dependencies, lockfile, simulation, UI or visual quality changes.
- npm.cmd test: **60/60 passed**. npm.cmd run build: passed, 30 modules, JS 622.26 kB /159.39 kB gzip; existing accepted warning policy unchanged. Generated HTML has /FireFront/assets/ JS/CSS references matching existing files; built JS retains e3a0c51 commit and branch/dirty/time/production metadata. Local HTTP verification returned 200 for subpath HTML and both JS/CSS assets.
- YAML parsed locally and checked for main-only triggers/guards, empty global permissions, minimal job scopes, required job dependency/environment, ordered locked-install/tests/build steps, dist-only artifact and full action SHA pins. Real GitHub-hosted workflow execution/deployment is not performed or claimed; Linux runner/configuration validation remains for the authorized deployment run.
- Local production preview http://127.0.0.1:4174/FireFront/ started on a separate port without interrupting existing servers. Browser checks: rendered map/labels/style/FPS, I placement and exact (32,32) selection, Start fire/selection lock, active evacuation/counts and visible burned-cool state, wheel zoom, simulation reset restoring 20 waiting and original vegetation while preserving zoom, R overview reset; console had no warnings/errors. Right/middle drag bindings and bounds remain regression-tested; physical mouse drag was not repeated in this browser check. This is a deployment-subpath smoke check, not a new performance benchmark or new user-reported validation.
- Required GitHub setting, if not enabled: repository Settings -> Pages -> Build and deployment -> Source: GitHub Actions. Do not choose a branch/docs publishing source or create a gh-pages branch. Future expected address is https://karmvirsinh.github.io/FireFront/ after an explicitly authorized successful deployment; not claimed live here. No repository setting changed during preparation.
- Final diff/whitespace checks pass; all Pages preparation changes remain uncommitted on main. No push, hosted Actions run, deployment or unrelated work. Next step is user review/authorization, then hosted workflow and live-site verification when requested.


## 2026-10-11 — Authorized GitHub Pages deployment and live verification

- Reviewed only the approved Pages preparation files and passing diff checks, committed 379aa9f (ci: deploy FireFront to GitHub Pages), and pushed main normally to origin without force. Existing authorship/history and local comparison branches/tags preserved; no simulation changes.
- Hosted workflow https://github.com/Karmvirsinh/FireFront/actions/runs/38183149634 completed successfully for 379aa9f7da5d127c9a80be26a9f00f0a66a012b4. Both build and deploy jobs succeeded, including locked dependency installation, regression tests, production build, artifact upload, Pages configuration and deployment. Repository settings did not block deployment; no settings changed by the agent.
- Live https://karmvirsinh.github.io/FireFront/ returned HTTP 200, as did its /FireFront/assets/ JavaScript and CSS with correct MIME types. The deployed JS contained the expected 379aa9f commit metadata. Browser rendered the map, labels, styles and updating FPS. I selected (32,32), Start fire locked placement and began evacuation, and the uninterrupted live run reached burned-cool with 20 evacuated / zero lost / zero other counts. These are agent-browser functional checks, not an additional formal performance benchmark or new user-reported manual validation.
- Live reset after completion restored original ground/vegetation, cleared selection and restored 20 waiting, preserving the wheel-zoomed camera; R restored overview. Console inspection showed no warnings/errors. Screenshot of completed evacuation saved outside the repository. Existing loss-fixture and performance limitations retained; physical pan/orbit were not newly repeated.
- Added the live demo link to README and corrected its publication-status sentence. This documentation-only closeout is a separate checkpoint, preserving the requested deployment commit and its history. No runtime changes, new features or submission video/report work. Next actions require a separate instruction; this log records the successful initial deployment and live checks, not a claim that future builds are already verified.


## 2026-10-22 — Assignment 4 map foundation (human validation pending)

- Read project instructions, README, requirements and progress; verified clean main at 27893e2 with matching origin/main and read-only remote main. No newer/unexpected work found. Created feature/procedural-foundation from that baseline; main, remote, existing history/branches/tags and deployed site unchanged. Acceptance: a plain-data contract, metadata-derived rendering/framing, complete map-session replacement, unchanged fixed-map behavior, a different synthetic map and actual checks. No generation/elevation/new controls/screens, dependencies, pacing or visual-theme changes.
- Added src/world/mapContract.js: clone/validate dimensions, flat row-major terrain/fuel/walkability, endpoints, explicit spawns and rendering metadata. Defaults derive useful extents from actual walkable/fuel cells/endpoints/zones, with label footprints and margins for framing; no vegetationPatch dependency. Validation rejects malformed/sparse arrays, bad endpoints/spawns, invalid zones/bounds and labels before retiring an active session. It does not invent generation/seed/connectivity guarantees. Detailed contract and reset/replacement semantics in docs/map-contract.md.
- createFixedMap() is untouched. Added createFixedMapDefinition() adapter retaining every original field/cell, exact 20-agent formation and authored label/rock-bound metadata. Core agents now prefer explicit map spawns, with population inferred from that array by the shared simulation; the legacy fallback remains for existing raw fixtures/config overrides. Fire, hazard, movement, loss and pacing rules are unchanged. Rendering consumes metadata for labels and rock decoration; existing header/count text updates from installed map data without new UI controls. Camera fitting uses actual content/labels; off-center reset targets are included in bounds and distance respects the existing minimum. Fixed-map navigation limits remain unchanged; overview may differ slightly from old vegetation-rectangle fitting.
- Added src/app/createApplication.js as the owner of exactly one map session. main now initializes the fixed adapter and disposes that owner on HMR. Internal replaceMap validates first, then removes prior ignition/cursor/FPS/export/keyboard handlers and URLs, stops rendering, disconnects resize observation, disposes controls/scene-owned meshes/geometry/materials/textures/renderer, and constructs fresh simulation/bindings. Stale callbacks cannot advance retired sessions. Invalid input preserves the active session; controlled construction failure leaves no half-active session and permits retry. Final disposal is idempotent. No window-global API or map-switch UI added.
- Seven new meaningful regression tests exercise a 12×8 map with endpoints (1,2)/(10,5), explicit spawns [25,26,37], three agents, no vegetationPatch/zones/routes and grass-only fuel; and an off-center 40×16 fixture. Checked metadata label positions/rock bounds, overview and projected picking with canvas offsets at desktop/narrow/short sizes, endpoint/spawn validity, independent reset data, camera-only R versus camera-preserving simulation reset, and failed replacement recovery. Repeated fixed/synthetic replacements also retire active right/middle gestures, retain one loop/observer and one keyboard/UI binding set, remove export elements and deliver disposal events for every tracked session-owned GPU resource. Three.js's shared built-in Sprite quad is library-owned and excluded from the owned-resource assertion; sprite materials/textures are checked. Renderer-only stand-in supports real Three.js geometry, OrbitControls and UI in Node; this is not a GPU-memory benchmark.
- Exact regression comparison: adapter versus raw fixed map has identical original fields/cells, default initial agent objects and complete event traces for both (32,32) and (32,25). Central A/B closure 14/20 s, trapping 20.2–26.15 s, evacuation 60.8 s; alternative B crossing 26.35 before closure 34 s, evacuation 47.35 s, all fuel cool 66.2 s. Both end 20 evacuated/zero lost. Existing benchmark still targets fixed 64×64/20/(32,32); no new benchmark result claimed.
- Final npm.cmd test: **67/67 passed**; npm.cmd run build passed (33 modules, JS 626.97 kB /161.13 kB gzip). Accepted chunk warning policy unchanged. Earlier test iterations identified a missing legacy-route label fallback and an overbroad test tracking of Three.js's shared Sprite quad; both addressed without weakening fixed-map/scenario assertions. No changes to packages/lockfile, fixed-map source, fire/hazard configuration or pacing helper. Diff checks pass.
- Agent-browser production preview: visible map/START/SAFE/route labels and updating FPS, I selected exact (32,32), Start fire began evacuation/locked ignition, run completed with 20 evacuated/zero lost and selected cell cooled. Wheel zoom followed by reset restored original vegetation and 20 waiting with zoom preserved; R restored overview. Development checked bare-road rejection, exact (32,32) selection, Start fire, wheel zoom/reset/R and no warnings/errors in its console. Production console also clear. Browser startup had a transient stale-tab interruption and recovered by reopening the same preview; no project data lost. These are agent checks, not new user manual passes. Physical right/middle drags and subjective framing/readability remain pending human validation. Synthetic-map replacement is automated coverage, not a new selectable browser feature.
- Documentation: README identifies deployed 27893e2 and current branch, updated suite count/organization and adds a bounded foundation section; requirements now labels earlier increment statements historical/superseded and records this approved foundation only. Preserved all historical progress and original performance evidence. Five technical pillars and three interaction stages remain separate; behavior remains a state machine. Future seeded generation, seed format/quality guarantees, elevation and generation controls remain undecided/unimplemented.
- Local servers running: development http://127.0.0.1:5175/FireFront/ and production preview http://127.0.0.1:4175/FireFront/. Restart: npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort; npm.cmd run build then npm.cmd run preview -- --host 127.0.0.1 --port 4175 --strictPort. Started separate ports without stopping unrelated servers/processes. Screenshot saved outside the repository. No new formal performance test or cross-hardware claim.
- All changes remain uncommitted on feature/procedural-foundation. Next task: human validation of existing overview/selection/navigation/evacuation/reset/console behavior, then requested fixes or closeout; no procedural generation or next increment started. No commit/push/deployment.


## 2026-10-22 — Foundation feedback and distant-ground correction (not fully accepted)

- User-reported feedback: labels/framing, physical camera controls, ignition selection/road rejection, evacuation and reset generally passed. Do not mark the foundation fully accepted: the user reported brown fragmented ground/road patterns at maximum zoom-out, clearing after slight zoom-in, in development, preview and the earlier deployed build. The deployment remains unchanged; this correction is local and uncommitted.
- Inspection found playable tile planes at y=0, the upper soil box cap at y=-0.01 and lower rock cap at y=-0.19. Ground/base MeshStandardMaterials use normal depth testing/writing; camera near/far remain 0.1/500, polar limits 15–75 degrees. These are separated surfaces, not exactly coplanar geometry. At distant views finite depth precision lets the hidden upper surfaces compete with the ground. Browser reproduction established depth fighting: original caps produced bands in the normal maximum-distance overview and brown fragments at the 15-degree polar limit; removing caps with identical camera settings cleared them. Temporary actual-WebGL diagnostic reported a 24-bit depth buffer. This is verified causality, not merely the initial overlap/depth hypothesis.
- Small rendering correction: omit upward triangles from both visual base layers, retaining four sides and bottom, boundary alignment, ground elevation and all materials/depth tests. No clip-plane or navigation-range changes; no map/fuel/walkability, fire/agent/loss, timing, dependency or camera-binding changes. Ground-only picking remains independent of base meshes.
- Drag ownership: installed OrbitControls starts on canvas, captures the pointer and listens for document moves/releases, so a held canvas-origin drag may legitimately cross panels/outside the viewport. Panel-origin drags do not start navigation. Added gesture retirement on window blur, hidden document, lost capture and a mouse move reporting no held buttons; ordinary pointerup/pointercancel still use OrbitControls. Public disconnect/connect clears gesture state/document handlers while preserving camera/target/reset configuration. All added listeners are removed on session disposal.
- Automated checks: 68/68 tests passed, including new real-OrbitControls outside-drag/release/cancel/blur/visibility/capture-loss/panel-origin coverage, successful fresh gestures after cancellation and disposal cleanup. Geometry checks assert only hidden top triangles are removed, sides/bottom remain, depth testing/writing remain enabled; ground-only terrain-side picking regression still passes. Repeated map replacements retain one loop/observer/binding set and remove all listeners/resources; visibility count now explicitly accounts for FPS plus camera cancellation. First follow-up test run exposed that fixture's previous one-visibility-handler expectation; updated to the intentional two handlers without weakening final zero-listener assertions. Fixed-map/pacing/loss regression scenarios remain unchanged; no full MVP performance benchmark claimed.
- Browser checks: development and rebuilt production preview show clean ground at checked close/distant views and 15/75-degree orbit endpoints. A temporary diagnostic used the actual scene/renderer at known supported camera limits, including a 360×640 canvas in preview; projected (32,32) ground picking passed in every diagnostic view. Low-angle views retain soil/rock sides and labels. Ordinary app checks in both dev and preview: default overview/labels, exact (32,32) selection, bare-road rejection, fire/evacuation start, wheel zoom, simulation reset restoring 20 waiting/vegetation while preserving zoom, then R restoring overview. Inspected dev, preview and diagnostic consoles had no warnings/errors. Temporary diagnostic source/build entry was removed and the normal production app rebuilt; no diagnostic controls or files remain in the application. Human recheck is still pending; automated event fixtures are not new physical-mouse validation. Direct-active-fire-only loss remains unchanged, nearby navigation buffers remain nonlethal, and future generated road widths are undecided. No generation or next feature started.

- Final normal production build passed (33 modules; JS 627.87 kB / 161.40 kB gzip); existing warning policy retained. Diff checks passed. No new full performance measurement. Current branch remains feature/procedural-foundation at 27893e2 with all foundation and follow-up changes uncommitted; main/remote/deployed build are unchanged. Development: http://127.0.0.1:5175/FireFront/ ; rebuilt preview: http://127.0.0.1:4175/FireFront/ .
- Targeted human recheck: maximum zoom-out with orbit near overhead and near the low-angle limit, then return to overview; confirm no brown fragments, labels/base/picking remain sound. Right/middle drag from canvas across the viewport boundary while held should continue; release outside or switch focus and return should stop it; a new panel-origin drag must not move the scene. Recheck ignition and camera-preserving reset/R. Foundation remains pending this follow-up, not fully accepted. No commit/push/deploy.


## 2026-10-22 — Map-foundation final user validation and closeout

- User reports all three final manual recheck items passed: maximum zoom-out/orbit shows no brown fragments; canvas drag continuation, release/focus cancellation and panel isolation work; fuel selection, road rejection, simulation reset and R work. These are user-reported results, alongside the earlier generally passed labels/framing, physical camera controls, ignition/road rejection, evacuation and reset feedback. They supersede the pending-validation status above; no additional manual checks are inferred.
- The bounded procedural-foundation increment and its rendering/drag fixes are completed and validated. Existing evidence remains separate: 68/68 automated tests, production build, browser diagnostics and unchanged fixed-map scenario traces. No new performance benchmark or cross-hardware claim; direct-active-fire loss and nonlethal navigation buffers remain unchanged, and generated road widths are undecided.
- Closeout reviews only the foundation implementation, targeted fixes, tests and related documentation on feature/procedural-foundation, using the requested checkpoint message: refactor: prepare map lifecycle for procedural generation. README/map-contract status and suite count now reflect the completed validation. Historical pending records are retained as history.
- No generation implemented. Main remains at 27893e2; no merge, push or deployment. Future work requires a separate instruction; seeded generation requirements/quality guarantees remain to be agreed before implementation.

## 2026-10-22 — First seeded environment (human validation pending)

- Read instructions/README/requirements/progress, map contract and replacement/simulation/rendering interfaces. Verified clean feature/procedural-foundation at 6e39804 and main at 27893e2. Fast-forwarded local main to the validated foundation, preserving branches/tags, and created feature/seeded-environment. No new commit, push or deployment; origin/deployed checkpoint unchanged.
- Approved acceptance: repeatable flat 64×64 at cellSize 0.5, 20 agents, one varying origin/safe endpoint, numeric seed/Generate, deliberately connected winding forest paths and coherent vegetation/clearings/rocks. Complete validation before installation; explicit fixed fixture/benchmark entry point; unchanged fire/agent timing, hazards, direct-active-fire loss and camera rules. No elevation/water/bridges/weather, multiple endpoints, density slider, Flexible movement, start/results screens or asset redesign.
- Added cooperating plain-data generation components under src/world/generation/: strict decimal uint32 normalization (0–4294967295, trim/leading-zero canonicalization, no rounding/wrapping/fallback), version forest-paths-v1, independent Alea component streams, seed-varying opposing endpoints with 7×7 clearings/20 distinct spawns, smooth centerlines with fixed three-cell swept width plus optional loop/branch, simplex vegetation/clearing/rock regions, reverse BFS and bounded four-attempt validation. Seed/settings/version/attempt and path metadata travel with the map. Defaults/limits and rationale are documented in docs/seeded-environment.md. Bare paths/endpoint areas are carved last and remain nonfuel/nonignitable without rocks/models.
- Installed/pinned only alea 1.0.1 and simplex-noise 4.0.3 with lockfile; official npm metadata and maintainer guidance checked. simplex-noise documents browser/Node ESM/CommonJS and seeded createNoise2D(alea(seed)); Alea supplies its callable PRNG. No package engine constraints declared; existing Node/Vite imports/build/regressions verified. Dependency review found one high-severity package finding against the existing Vite 8.3.2 (launch-editor/dev-server advisories; npm reports 8.3.5 patch available). Neither added dependency flagged. No force fix or unrelated dependency upgrade; review before future publication/deployment.
- Physical walkability remains independent of fuel/navigation. Grass/clearings are walkable, rocks/dense brush/forest blocked. Added optional Path-first boolean mask to the shared contract and isNavigable helper used by normal A* and buffer-exit search. Generated masks permit paths/start/safe only; no falsified blocked grass or Flexible algorithm. Fixed maps without a mask retain exact old behavior. No fire configuration, timestep, movement speed, occupancy/loss/hazard changes. Three-cell bands retain protected centerlines with the existing one-cell buffer: generated full route closure/trapping/loss are not guaranteed, and no width pinches or hidden damage were introduced to force them. Fixed authored closure/recovery cases remain regression fixtures.
- Added one persistent seed form with active identity/error text, disabled during a started run until reset (also after evacuation completes). Generate validates before replacing; invalid/failing candidates retain the current session, and controlled new-renderer construction failure attempts to restore its old usable map. Reset replays installed data, restores 20 waiting/no selection and preserves camera; R stays camera-only. onStateChange updates the form lock without another loop. Existing replacement cleanup disposes old sessions; form cleanup handles HMR. Default seed 42; ?map=fixed explicitly loads the original fixture; benchmark=1 forces/locks it, preserving the benchmark workload.
- Rendering uses shared metadata and existing assets/theme/base/depth correction/drag guards, with START/SAFE only on generated maps, full-grid decoration bounds and a bare-clearing ground color/legend. Existing seed-independent vegetation models still reflect logical fuel coverage. Added seed controls within the existing scrolling side panel; viewport layout unchanged. No new global debug API or benchmark dashboard.
- Automated verification: 78/78 tests passed. Swept 261 seeds (0–255 plus 1024, 2026, 65535, 2147483648, 4294967295), checking bounds/separation/spawn capacity, independent full-spawn reachability, nonfuel clear network, full swept width, physical grass versus policy, classes and seed variation. Replayed 0–15/max; pinned seed-7 logical digest; tested stream isolation, input rejection, bounded retry/exhaustion, malformed map/policy rejection and buffer-exit shortcut exclusion. Actual form/session/Three.js fixtures repeatedly generate/reset six representative seeds, ensure one loop/observer/handler set, restore selection/counts, keep models off paths, retain/recover failures and dispose all tracked resources/listeners. These fixtures use a renderer stand-in, not GPU-memory measurements.
- Generated fire/A* integration on 0/7/42 verifies spread, policy-constrained occupancy, counts and reset/replay at ordinary 30/60 Hz rendering intervals. Separate 120-s simulation inspections for seeds 0/7/42/2026 ended with 20 evacuated/zero lost; measured evacuation completion 40.7/43.35/45.35/46.7 simulation seconds with suggested ignitions (27,17)/(44,43)/(41,45)/(48,41), respectively. These are functional timings, not generated FPS measurements or universal evacuation guarantees. Existing fixed central/alternative complete traces remain unchanged (60.8/47.35 s), as do loss/navigation/camera/picking regressions.
- Browser checks: development showed seeds 42/7/0; invalid 1e3 retained installed seed 7; path rejection and exact (44,43) selection worked. Preview showed 42/7/2026 and matched development seed-7 appearance; path rejection/exact (48,41) selection worked. Development seed 7 and preview seed 2026 visibly spread/burned/cooled and completed with 20 evacuated/zero lost. Seed controls locked until reset; development wheel zoom followed by reset restored fuel/agents/selection with the same camera, then R restored overview. Preview responsive checks at 360×640 showed stacked scrolling panels, 319×314.19 canvas and no horizontal overflow; 1280×360 remained scrollable with usable scene/panel. Additional final normal-build smoke/console checks recorded below.
- Documentation: README now distinguishes deployed fixed baseline, local generated default and explicit fixed scenarios, lists dependency/seed/run controls and generated limits. Map contract labels the earlier foundation-only scope historical and documents clearing/navigation/generation metadata; requirements records approved decisions without altering historical MVP scenarios. Detailed generator methodology/defaults/test coverage and human checklist added in docs/seeded-environment.md. Historical progress/performance evidence preserved; five pillars and three stages remain distinct. No generated-map FPS benchmark or claim that prior fixed captures apply.
- Pending human validation: compare/reproduce seeds 0/7/2026 and invalid retention; seed-7 (44,43) ignition/clear-path rejection, visible spread, counts and generation lock; physical right/middle camera controls, picking after movement, reset during/after activity and R; narrow/short readability/panel isolation/consoles/no distant fragments. No new user manual passes claimed. Deferred richer scene assets/button animation unchanged. Multiple origins up to 4 / safe zones up to 3 remain future direction; minima/destination choice undecided. Sen's algorithm comparison remains later exploration. No next increment started.

- Final checks: 78/78 tests and normal production build passed (43 modules, JS 638.54 kB / 165.69 kB gzip); diff review/check passed. A trailing blank line found by an earlier diff check was removed; no runtime change. Existing chunk-warning thresholds/policy retained. No generated-map FPS benchmark; the updating local readout is observational only.
- Final browser follow-up: production reset after completion preserved wheel zoom, restored vegetation/20 waiting and kept seed 2026; R restored overview. Overflow 4294967296 retained that map with clear error text. After final rebuild, seed 7 generated, exact (44,43) ignition locked generation, and reset during movement restored setup/20 waiting/unlocked generation. Typing I into the development seed field produced text without toggling placement. Preview panel-origin interaction while placing did not select a cell. Explicit development ?map=fixed showed the original two-route fixture; production benchmark URL forced it and disabled generation without performing a new capture. Inspected development, production and fixed-benchmark consoles were clear of warnings/errors. Temporary viewport override was reset; no diagnostic/test entry page or extra global API remains.
- Handoff: all implementation/documentation changes remain uncommitted on feature/seeded-environment at 6e39804; local main is 6e39804 after the authorized fast-forward, while origin/main/deployment remain 27893e2. Review servers: development http://127.0.0.1:5175/FireFront/ and production http://127.0.0.1:4175/FireFront/. Restart development: npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort. Production: npm.cmd run build then npm.cmd run preview -- --host 127.0.0.1 --port 4175 --strictPort. Screenshot saved outside the repository. Await user validation; do not commit/push/deploy or start another increment yet.

- Final path review identified a degenerate branch-control case when a PRNG choice is exactly zero: coincident spline points could divide by zero and rasterize NaN. Enforced at least one sampling step and added a controlled zero-random fixture proving finite in-bounds output and termination. The seed-7 digest and existing scenario assertions remain unchanged. Final regression total is 78 tests.

## 2026-10-24 — Seeded alpha trail/presentation correction (uncommitted; acceptance pending)

- User feedback: vegetation patches, seed variation and vegetation appearance are positive. The user has not accepted the increment: three-cell paths felt too wide/protected beside fire, START/SAFE areas too large, pale nonfuel clearings too similar to paths, and the overall layout too broadly cleared. No additional manual passes are inferred. The v1 width/area/timing statements above are historical and superseded below.
- Root cause of broad bands: every sampled/connecting curve cell swept a 3×3 footprint, with overlapping sweeps widening bends/junctions further. Replaced this with single-cell edge-connected carving and deterministic thinning of redundant 2×2 overlap blocks only when the whole network stays connected. Curve endpoints/branch tips remain, and traces are reconnected through retained cells. Optional winding routes/branches/loops remain seed-dependent; no forced rectangle, two-route requirement or casualty outcome. Genuine compact junctions may need a 2×2 footprint; checked layouts contain no broad 2×3/3×2 trail bands.
- Version is now forest-trails-v2, with settings.randomStreamVersion = forest-paths-v1 to retain existing endpoint/noise stream choices. Vegetation thresholds, models and PRNG component isolation remain unchanged. Origin clearing is the minimal 5×4 footprint for the same 20 distinct spawns, with only one blue origin cell; all other spawn cells render as earth trail. Safety is one green destination cell with unchanged semantics. No extra endpoint clearing buffer. Generated bare trails are muted earth-brown #806247, nonfuel clearings neutral gray #9a9b8e and grass green #91aa59. Ground tiles/reset and legend swatches agree; physical walkability remains separate from Path-first policy. Fixed fixture layout/palette and fire/agent rules/timings remain untouched.
- Automated checks: **80/80 tests passed**, including the 261-seed sweep (0–255 plus 1024, 2026, 65535, 2147483648, 4294967295), reproducibility/v2 logical digest, single-cell/overlap checks, compact endpoint capacity, every spawn initially reachable, and actual A* for all 20 spawns on seeds 0/7/2026. Instanced color tests verify one blue/one green tile, brown trails, gray clearings, green fuel and nonfuel rejection. Existing repeated generation/reset/disposal, picking, camera, navigation, loss, deterministic replay and ordinary-frame timing tests pass. Fixed central/alternative traces remain 60.8/47.35 simulation seconds. Production build passed (43 modules; JS 640.37 kB / 166.33 kB gzip); existing chunk-warning policy remains. No full MVP/generated-map performance benchmark.
- Verified closure example: **seed 0, ignition (28,20)**. Immediately after Start fire, adjacent nonfuel trail **(29,20)** stays unburned but is unsafe under the existing burning buffer; initial spawn-to-safe A* is unavailable and all 20 agents are Trapped, zero Lost. An automated 50 ms-step run verifies recovery/reblocking and final **20 evacuated / zero lost at 188.1 simulation seconds**, with counts conserved and reset restoring waiting agents/clear hazards. This is one measured example, not a guarantee for every seed/ignition or a new pacing requirement. Buffers remain nonlethal, hot ground does not kill, and no rules were enlarged to force the outcome.
- Browser verification on development and rebuilt production preview: generated/replayed 0, 7 and 2026; inspected narrow trails/bends, compact indicators, distinct earth/neutral/green ground. In both apps, exact (28,20) fuel picking succeeds and (29,20) trail picking is rejected; Start fire visibly reports 20 Trapped/zero Lost and locks generation. Reset during activity restores 20 waiting/selection off and unlocks generation. Preview wheel zoom was preserved by reset, then R restored overview; development picking was also rechecked at a changed 460.8×480.3 embedded canvas after its viewport resized. Both inspected consoles were clear of warnings/errors. The complete 188.1-second outcome is automated simulation evidence, not a claim of an uninterrupted browser completion observation this correction. Updated seed-0/7/2026 and closure screenshots saved outside the repository. Physical mouse/readability recheck remains pending.
- Documentation updated: README current generator/layout/example, map-contract exact trail/presentation fields, requirements alpha decision, and current-v2 guidance before historical-v1 evidence in seeded-environment.md. Earlier progress/performance evidence is retained and explicitly superseded where appropriate. The reported Vite 8.3.2 advisory remains for separate focused assessment; no dependency upgrade or package/lock changes were made for this correction.
- All seeded work remains uncommitted on feature/seeded-environment at 6e39804; local main stays 6e39804 and origin/main/deployment stays 27893e2. No push/deployment. Review URLs: development http://127.0.0.1:5175/FireFront/ and rebuilt preview http://127.0.0.1:4175/FireFront/. Next task: user recheck of seeds/ground/markers, seed-0 closure, camera picking/reset and consoles; do not mark accepted or begin another increment.

## 2026-10-24 - User validation and local connection/sandy-ground refinement (uncommitted)

- User confirms all three latest v2 manual rechecks passed: representative seeds/trail width/compact markers/ground distinctions and replay; trail rejection/fuel selection and the closure/count behavior; camera-moved picking, reset/restoration/camera preservation, R and consoles. Recorded as user-reported validation, without inferring that the full automated completion timing or a performance benchmark was manually measured. Design feedback remains pending; this does not close out/commit the seeded increment. New requests: sandy-beige nonfuel clearings and a general correction to the prominent seed-2026 oval.
- Cause established before changing rules: optional v2 bypass connected the 25% and 75% main waypoints using 13-19-cell offsets from the overall endpoint axis. Seed 2026 placed that bypass opposite the bowed main path, creating the large oval, while a long branch crossed the area. Vegetation noise did not create this shape. Some recorded thinned traces also retraced cells, inflating trace lengths; metadata now erases retracing while the exact trailCells set remains authoritative.
- General correction, no seed-specific logic: optional bypasses connect adjacent local main waypoints (25-50% or 50-75%), with local-normal offsets 40% of segment length clamped to 3.5-6 cells. Branch reach is 7-12 cells with a modest local forward bend. Candidate endpoint chord must be 6-24 Manhattan cells and raster detour at most twice the chord. Reject intersections with existing interior trail cells and sustained close parallels (over 30% of interior steps within two cells of existing trails, excluding four-cell junction approaches). Optional 0.55 attempt probabilities remain; unsuitable additions are skipped. Accepted-connection plain-data diagnostics support validation/tests. Loops are retained, not banned, and no rectangle/two-route/trapping/casualty outcome is forced.
- Current generator version is forest-trails-v3; randomStreamVersion remains forest-paths-v1. One-cell trails, compact one-origin/one-safe endpoint data, 20 agents and initial reachability remain. Vegetation generator/noise thresholds/model appearance are unchanged; seeds 0/7/2026 stay on attempt 0 with the same endpoint/raw vegetation streams. Removing old detours restores their original vegetation cells. Bare clearing ground and legend now use sandy beige #c4b38b, replacing v2 gray; trail brown #806247 and ignitable grass green #91aa59 remain. Clearing fuel/physical walkability/Path-first exclusion are unchanged. All fire/agent timings, hazards, loss, reset, fixed fixture and dependencies remain untouched.
- Automated checks: **81/81 tests passed** and production build passed (43 modules; JS 642.16 kB / 166.94 kB gzip). The expanded **1,029-seed** sample covers 0-1023 plus 1024, 2026, 65535, 2147483648, 4294967295; preserves all 20 reachable distinct spawns, single-cell/broad-overlap invariants, valid policy/fuel data and replay. Actual A* still runs from every spawn on 0/7/2026. Optional-quality coverage recorded **549 loops, 487 branches, 233 maps with neither**, maximum accepted chord 24 cells and raster/chord ratio 2. **49 maps** required later deterministic candidate attempts under existing validation; those attempts can change endpoint/vegetation streams too. Coverage is bounded, not proof over all uint32 seeds. Updated v3 logical digest deliberately replaces v2; rendering tests match sandy ground, nonfuel rejection and reset. Existing fixed event traces remain exactly 60.8/47.35 seconds, with loss/navigation/camera/lifecycle regressions passing. No new generated-map FPS/MVP performance claim.
- Current examples reverified, not assumed: seed 0 ignition (28,20) still closes bare trail (29,20), traps 20 nonlethally, recovers/reblocks and reaches 20 evacuated/zero lost at 188.1 simulation seconds in its regression. A separate scripted v3 inspection of **seed 2026, brush ignition (34,24)** adjacent to **trail (35,24)** starts with 20 Trapped/zero Lost, first resumes movement at **54.6 s**, and finishes 20 evacuated/zero lost at **217.5 s**. Timings use fixed 50 ms steps; full completion is automated evidence, not a newly observed uninterrupted browser result. This example can take over three simulation minutes; pacing is deliberately unchanged, and outcomes are not promised for every seed.
- Browser checks: development and fresh rebuilt preview regenerated 0/7/2026. Preview also visually inspected 19/91/512 for a broader selection of winding routes/local loops/branches. Seed 2026 now has a short local bypass rather than the large oval. In both apps, beige clearing (38,25) and bare trail (35,24) reject ignition; exact (34,24) brush selection succeeds, Start fire locks generation and reports 20 Trapped/zero Lost. Reset during activity restores 20 Waiting/setup and unlocks generation, R restores overview, and both inspected consoles are clear of warnings/errors. Updated v3 seed-0/7/2026 screenshots saved outside the repository. New color/path design and physical interaction recheck remain pending; do not infer fresh user passes from automation.
- Documentation: README current version/colors/rules/examples, map-contract connection diagnostics/current palette, requirements approved refinement and seeded-environment current-v3 methodology/results updated. Historical progress/v1 evidence retained; prior v2 results are superseded only where layout/palette changes. Fixed performance evidence remains unchanged. Existing Vite advisory remains recorded for separate focused assessment; no upgrade/lockfile changes for this correction. Diff/UTF-8 checks passed after normalizing newly added documentation punctuation; application source/build unaffected by that documentation correction.
- All work remains uncommitted on feature/seeded-environment at 6e39804. Local main remains 6e39804; origin/main/deployment remains 27893e2. No commit/push/deployment. Review development http://127.0.0.1:5175/FireFront/ and preview http://127.0.0.1:4175/FireFront/. Next task: targeted design/interaction recheck, not another increment.

## 2026-10-24 - Network-first forest trails (same uncommitted increment; human validation pending)

- Read instructions/requirements/progress and inspected the current dirty feature/seeded-environment branch. Preserved all earlier seeded implementation, documentation and unrelated state; no new branch/commit/merge/push/deployment. Earlier v2 user-reported manual passes remain historical functional feedback, not acceptance of v3/v4 network design or new physical checks. User requested a true ordinary-node network rather than shrinking a bypass around a START-to-SAFE backbone.
- Replaced corridor-first construction with **forest-network-v4**: 6-9 seeded ordinary forest nodes, minimum spacing 11 cells, eight-cell map margin and at least 28-cell spread on both axes. Nearby, degree-limited tree edges connect the forest before either endpoint attaches. If the tree is a chain, a bounded short-edge swap creates a branch; tree branch count/location still varies. Up to two probabilistic useful cross-links form loops, with no forced loop, rectangle or fixed branch count. Nodes are plain route points, not extra origins/destinations or large clearings. START/SAFE then attach to nearby existing trail cells, retaining one origin, one destination, 20 distinct spawns and compact indicators.
- Geometry/quality: gentle seeded quadratic bends, one-cell edge-connected raster, no width sweep. Tree edges capped at 38 Euclidean cells, optional loop edges at 27, forest degree at three for the tree/four with loops, accepted raster/chord ratio at most 1.8, sustained nearby-track fraction at most 0.35 (0.2 for loops), no interior trail intersections, and at most 300 exact carved network cells. A loop must shorten the current abstract graph route by a factor above 1.5 and more than 10 edge-distance units; a small weighted shortest-path search checks this independently of agent pathfinding. Existing connectivity-preserving overlap cleanup and ground-only picking remain. Only trails/endpoints are carved, not large node clearings. Current colors/theme/models unchanged.
- Reproduction/vegetation: kept forest-paths-v1 independent PRNG namespace and unchanged vegetation/rock noise code/thresholds. Candidate attempt now changes **only the paths stream**, leaving endpoint and underlying vegetation/rock streams at attempt zero. This is important for rejecting a trail without replacing the forest. Tests verify endpoints and every uncarved cell against the original streams, including seed-0/91/512 path-retry fixtures. Map records v4 settings, ordinary nodes, all tree/loop/endpoint connection diagnostics, traces and exact carved cells. Reset still replays installed data without regeneration/camera movement; R remains camera-only. No simulation rules, timings, population, fuel quantities, loss/hazard rules, dependency versions or fixed-map data changed.
- **82/82 tests passed**; production build passed (43 modules; JS 645.72 kB / 168.23 kB gzip). Expanded/retained sample **1,029 seeds**: 0-1023 plus 1024, 2026, 65535, 2147483648, 4294967295. Verified independent graph and cell BFS connectivity, all 20 reachable distinct spawns, actual A* for every spawn on 0/7/2026, node spacing, variable topology, one-cell/broad-overlap limits, exact carving budget, determinism/pinned v4 digest, Path-first policy/fuel separation, node-placement work bound and path-only retry isolation. Existing fire/loss/navigation/camera/viewport/rendering/session/form/reset regressions pass. Authored fixed central/alternative traces remain exactly **60.8 / 47.35 simulation seconds**. No new full MVP/generated-map performance benchmark or extrapolation from historical fixed captures.
- Sample results: 6/7/8/9 nodes on 232/242/304/251 maps; one/two/three tree branch nodes on 659/343/27 maps; zero/one/two added loops on 365/521/143 maps. Actual carved network range **110-244 cells**. **159 maps** needed a later path attempt; no sampled seed exhausted the four attempts. Coverage is bounded, not proof over all uint32 seeds. Representative 0/7/2026 have 8/7/9 nodes, 1/0/1 extra loops and 180/138/190 carved cells; their path attempts are 1/0/0 with original endpoints/underlying forests retained.
- Retired old closure examples rather than assuming them valid. New scripted fixed-50-ms examples: seed **0, grass (44,10)** beside trail (44,11), first recovery 62.95 s, completion 190.25 s; seed **7, brush (40,34)** beside trail **(40,33)**, first recovery **21.25 s**, completion **88.9 s**; seed **2026, grass (38,37)** beside trail (38,38), first recovery 26.4 s, completion 255.45 s. All start with 20 trapped/zero lost and finish 20 evacuated/zero lost under unchanged nonlethal buffers. The seed-7 closure/recovery/count/reset case replaces the old generated scenario regression; fixed authored timing tests were not altered. These are measured examples, not guaranteed trapping/rerouting or a universal pacing target. Exact times are automated simulation evidence, not measured browser wall-clock timing.
- Actual browser layout inspections: development displayed/zoomed 0/7/2026. Fresh rebuilt preview displayed 0/7/2026 plus **5,19,512**, including a two-added-loop example and a no-loop branching tree. Closer one-step wheel zoom fits the entire map/markers and makes the network readable; default/reset framing and camera bounds are unchanged. Updated production screenshots for 0/7/2026 and a completion screenshot saved outside the repository. No large ordinary-node clearings or single START-to-SAFE-first backbone added.
- Browser behavior: development and preview both reject beige clearing (38,25) and bare trail (40,33), select exact brush (40,34), lock generation after Start fire, and initially show 20 trapped/zero lost. Both subsequently **observed 20 evacuated/zero lost with selected cell burned-cool**. This confirms final browser state, not an uninterrupted timing capture or physical-mouse validation. Preview reset after completion restores forest/20 waiting/setup/unlocked generation while retaining closer zoom; R restores overview. Development additionally starts and resets a fresh run during activity. Both inspected consoles have no warnings/errors. New physical pan/orbit/picking and subjective network-design acceptance remain pending user recheck.
- Documentation: README current scope/test count/network construction/example, requirements approved v4 scope, map-contract node/all-connection semantics and path-only retries, seeded-environment current methodology/sample/timings/manual checklist updated. Historical v3 and earlier evidence retained and labeled superseded. Vite advisory remains recorded for separate focused assessment; existing bundle warning stays visible. No dependencies upgraded or warning thresholds altered.
- All seeded work stays uncommitted on feature/seeded-environment at 6e39804; local main stays 6e39804 and origin/main/deployment stays 27893e2. Review URLs: development http://127.0.0.1:5175/FireFront/ ; rebuilt production preview http://127.0.0.1:4175/FireFront/ . Next task is targeted human validation of network variety, new seed-7 picking/fire example, camera/reset and consoles. No next feature started.

## 2026-10-24 - v4 manual validation accepted; waiting/connectivity diagnosis only

- User reports all three forest-network-v4 manual checklist items passed: representative network appearance/replay, the new seed-7 ignition/trail rejection/count behavior, and camera/picking/reset checks. The path-network appearance is explicitly accepted. This supersedes the pending v4 manual/design status above; it does not invent additional checks or exact human timing measurements. All work remains uncommitted on feature/seeded-environment. No second START trail or awareness behavior is approved/implemented by this inspection.
- Source inspection: agents remain Waiting until Start fire, which immediately applies hazards and plans even with zero elapsed time. Normal A* uses the complete authoritative current unsafe mask and requires a fully safe path from the current cell to SAFE, including safe endpoints; it does not merely choose a safe local step and does not forecast later fire. Generated Path-first policy also excludes physically walkable off-trail grass/clearings. With no complete route, agents are Trapped even when their immediate surroundings are safe. Trapped agents retry when the hazard/direct-state masks change; moving agents replan when their cell/target/remaining route becomes unsafe. Burning occupied cells cause loss before movement; hot occupied ground stops movement. The separate findBufferExit exception lets an already-buffered occupant escape toward the nearest safe cell through non-burning/non-hot policy-allowed buffer cells, even with no SAFE route. That motion uses Evacuating status but is not necessarily movement toward SAFE.
- Two fresh in-memory deterministic traces used seed 7 / ignition (40,34) with unchanged 50 ms steps. START is (52,44), SAFE (13,21); initial center-to-center route is 66 steps. At t=0 all 20 become Trapped without moving. START and SAFE are both safe. The initial route is cut at (40,35)/(39,35), 21/22 steps from START, around forest junction (39,34); additional blocked northern-arm cells are (39,33)/(40,33). This is an internal network bottleneck, not the local START exit or SAFE entrance. START attachment is (52,44)->(44,44), eight cells long. SAFE's entrance remains connected to its side of the network.
- Dynamic cut: at 10 s it reaches route cells (41,37)/(40,37)/(40,36); at 20-21.2 s the relevant cut is (43,41)/(43,42). By 25-40 s buffers also block the START connector itself, including (50,44) and its neighboring corridor cells. The advancing fire wave successively closes different parts of the only usable connection; an initially cleared central junction does not alone reopen the whole route.
- Corrected timing interpretation: **21.25 s is first local buffer-escape movement only**, not complete-route recovery. Agent 0 at (50,42) becomes buffered and moves toward (51,42), away from SAFE, with escaping=true. Other limited escape/retrap transitions occur at 22.35/22.65/23.3/23.7/24.25/25.0/25.05/25.1/25.7 s. All 20 are Trapped again by **27.25 s** and remain so through 42.2 s. At **42.25 s**, a complete safe route first exists from the START center, every original spawn and every current occupied agent cell; all 20 resume ordinary evacuation with escaping=false. No later trapping occurs before evacuation; first agents arrive at 85.55 s and all finish at **88.9 s**, zero lost. Older notes calling 21.25 s simply first recovery should be read as first movement, not sustained evacuation. README/current seeded guidance clarified.
- These exact times/coordinates are new simulation-trace evidence. Earlier development/preview checks observed initial 20 Trapped and eventual 20 Evacuated/zero Lost with clear consoles, not precise timing or a complete continuously observed transition sequence. No fresh browser timing claims or new user tests are inferred this turn. No application code, tests or build outputs changed; no test/build rerun was needed for this documentation/inspection task.
- Two connections mean two distinct trails from the SAME START area. Current-graph queries show another attachment to (44,46), or even the northern branch at (46,15), still cannot reach SAFE at ignition: both are on the same blocked side as existing attachment (44,44). Merely adding a second nearby exit that rejoins there would not fix the initial cut. Cells such as (38,35) and (26,37) lie on SAFE's connected side at t=0; an actually safe independent corridor reaching that side could bypass the initial bottleneck, but the corridor's geometry and later fire exposure would need separate design/testing. No hypothetical corridor was carved or assumed safe. Later START-adjacent buffers may still block two nearby exits. Redundancy must be assessed beyond their reconnection point, not just by counting exits.
- Future local-awareness proposal only: keep terrain/routes known; give each agent a small observed-hazard map and a configurable detection radius (not selected/approved here). Plan using observed hazards, treating unseen cells optimistically, and replan from newly observed changes. Keep authoritative real-hazard movement/loss checks before movement so unknown cells do not authorize unsafe entry; document the current already-buffered escape exception separately. Refresh observations and expire/resense stale hazard knowledge so cooling can restore routes; use local observation changes rather than global hazard updates to drive ordinary replanning. This changes knowledge, not physical hazards, and cannot create a route through a real bottleneck. A separate bounded, tested policy increment should precede deciding whether genuine START-connection redundancy is desirable. No runtime behavior, map, simulation timings, dependencies or scope changed.

## 2026-10-24 - Validated seeded generator checkpoint

- All three forest-network-v4 manual checklist items passed according to the user; network appearance is accepted. The prolonged waiting investigation established expected Global Awareness semantics, not a failed generator check. At seed 7 / (40,34), 21.25 s is local buffer escape; sustained SAFE-directed evacuation starts at 42.25 s and finishes at 88.9 s. Historical abbreviated recovery statements are superseded by this distinction.
- Reviewed the complete generator increment and related data/rendering/form/Path-first integration, pinned dependencies, tests and documentation. Existing 82-test suite/build evidence and user validation support checkpoint: feat: add seeded forest environments and trail networks. Main/remote/deployment remain unchanged. Local Awareness is the separately approved next branch/increment, not part of this generator commit.

## 2026-10-25 - Local Awareness implemented; resumed verification complete (uncommitted)

- Generator closeout committed **1949f12 - feat: add seeded forest environments and trail networks** on feature/seeded-environment, then created feature/local-awareness from that checkpoint. All three generator manual items passed according to the user; network appearance is accepted. Global waiting is expected, not a failed generator check. Historical seed-7 timing is clarified: 21.25 s first buffer escape, 42.25 s sustained evacuation, 88.9 s completion. Main stays 6e39804; origin/main/deployment stays 27893e2. No merge/push/deploy.
- Implementation was preserved across the usage interruption. The resumed turn inspected current instructions/Git/diff, reran the full suite and production build, completed six bounded scenario traces and remaining browser checks, and finished documentation. Only the validated generator was committed; all Local Awareness work remains uncommitted for human validation. No unrelated work was reset/overwritten.
- Added per-agent observed/unsafe/direct-hazard arrays and pure observation logic. Local knows terrain/routes/SAFE, senses cell centers within Euclidean radius **4 logical cells** from continuous position, plus occupied/attempted-step contact observations. This is configurable illustrative awareness, not calibrated vision. Unknown hazards do not enter A* planning. Each agent remembers blocked observations outside view until re-observed safe; no shared knowledge, line-of-sight, expiry or remote cooling. This conservative rule supersedes the earlier provisional memory-expiry suggestion.
- Normal planning uses belief masks; authoritative hazards still guard actual entry between centers and check occupied active fire before movement. Unexpected blocked steps become contact observations and trigger centering/replanning/waiting. Existing buffer escape remains explicit: an already-buffered occupant can traverse policy-allowed buffer-only cells, never actual fire/hot/off-policy cells, then tries ordinary A* again. Hot ground/buffers are nonlethal; loss/evacuation are terminal. No health/collisions/off-path navigation, speed/fire/fuel/hazard/map-generation changes or dependency changes.
- Relevant observed navigable-cell changes trigger replanning, retaining valid unaffected routes. Trapped agents keep observing without rebuilding identical paths every unchanged frame. Reset recreates agents/knowledge/path state and clears fire/timers while preserving camera and selected model. The compact setup Global/Local selector defaults to Local for generated sessions; changing setup mode preserves map/seed/camera/marker, locks after Start fire until reset and retains the choice across Generate. Fixed-map and benchmark sessions explicitly force/lock Global. Benchmark metadata now records awareness; old captures remain Global/fixed evidence, not Local measurements.
- Verification: **92/92 tests passed**, production build passed (**45 modules; JS 647.73 kB / 168.88 kB gzip**). New checks cover continuous Euclidean sensing/boundary/diagonal exclusion, independent memory, re-observed cooling/no remote clearing, unobserved distant blockage versus Global waiting, relevant-change replanning/no identical per-frame plans, contact-only partial-segment unsafe-entry prevention, buffer/hot/off-policy escape, direct-fire-before-movement loss, terminal states/counts, reset/replay across ordinary render intervals, mode setup map/camera/marker preservation, forged locked-change rejection, reset/unlock/model persistence, explicit fixed/benchmark Global and listener disposal. Existing generator digest/1,029-seed connectivity and fixed 60.8/47.35-second timelines pass unchanged. Diff and documentation encoding checks pass. No new full MVP/Local performance benchmark.
- Reproducible functional comparisons: `node scripts/compareAwareness.js` runs both models on the SAME forest-network-v4 map per seed, identical ignition, 50 ms steps, **300-s bound**, conserved counts. Seed **7 / (40,34)**: Global first movement 21.25 s (escape), first trapping 0 s, sustained ordinary recovery 42.25 s, all 20 evacuated/zero lost at **88.9 s**; Local first movement **0.05 s**, first trapped 7.6 s/all trapped 11.6 s, buffer-escape/retrap episodes at 102.9/112.4/113.45/114.1/115.3/127.8 s, sustained ordinary recovery **135.9 s**, all 20 evacuated/zero lost at **153.85 s**. Local starts earlier but completes later, not faster by assumption.
- Additional comparisons: seed **0 / (44,10)** Global first movement 62.95 s, complete **190.25 s**, zero lost; Local first movement 0.05 s, first trapped 8.7 s, **unfinished at 300 s: 20 trapped, zero evacuated/lost**. Seed **2026 / (38,37)** Global first movement 26.4 s, complete **255.45 s**, zero lost; Local first movement 0.05 s, first trapped 6 s, **unfinished at 300 s: 20 trapped, zero evacuated/lost**. Both Local unfinished runs have actual routes available but no route through conservative remembered hazards. Seed 0 remembers cleared (45,11) about 4.12 cells away; seed 2026 similarly retains cleared cells beyond radius. No completion time is invented or remote knowledge added to force success. Global/Local plan calls on 7/0/2026 are 5116/840, 30105/200, 47991/951; these are functional counts, not speed/FPS measurements.
- Browser checks on fresh rebuilt preview and development: ordinary pages default Local; seed 7 generated, Global/Local setup toggles retained the scene/active seed, exact (40,34) fuel selection worked and bare (40,33) trail rejected. Preview Local immediately showed 20 evacuating/zero trapped; development Global initially showed 20 trapped. Both mode selectors locked after Start fire. Both subsequently observed **20 evacuated/zero lost** and selected-cell burned-cool. Exact timings above remain automated simulation evidence, not browser stopwatch results. Preview reset after completion restored forest/20 waiting/same seed/Local choice, unlocked mode and preserved the closer wheel zoom; setup mode toggles kept that framing. Development also reset a fresh Local run during activity. Actual fixed development entry and production benchmark entry showed explicit locked Global; no benchmark capture was performed. Development/preview/fixed consoles were clear of warnings/errors. Screenshot saved outside the repository. New physical mouse/human validation remains pending.
- Documentation: README now identifies generator checkpoint/current branch, both models/defaults and limitations; requirements records the approved conservative Local semantics; docs/awareness.md documents configuration, knowledge versus safety, escape exception, comparison method/results and checklist; seeded-environment marks its historical examples as Global; performance documentation explicitly preserves Global provenance. Existing Vite advisory remains a separate focused assessment and the accepted bundle warning stays visible; no upgrade or warning suppression.
- Review servers restarted only for this project: development **http://127.0.0.1:5175/FireFront/** and rebuilt production **http://127.0.0.1:4175/FireFront/**. Restart commands: `npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort`; `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4175 --strictPort`. No unrelated Node processes were terminated. Current branch feature/local-awareness at 1949f12 with Local implementation/docs/tests uncommitted; next step is human validation, not another feature.

## 2026-10-25 - Local recovery feedback investigated; memory-policy decision pending

- User reports Local agents move/detect/retreat but can remain trapped after nearby visible fire/hot ground clears, and sometimes only some resume. **Local manual validation remains unresolved, not fully passed**, and no Local commit is authorized. Generator appearance acceptance remains historical and unaffected. Inspected instructions/current branch/diff and preserved all work on feature/local-awareness at 1949f12.
- Automated inspection used the recorded failures exactly: **seed 0 ignition (44,10)** and **seed 2026 ignition (38,37)**, 300 simulation seconds with 50 ms steps, without asking for long browser reruns. New opt-in scripts/inspectAwarenessRecovery.js records every trapped agent separately: continuous/occupied position, actual versus believed routes, remembered blocker coordinates/distances/last sightings/actual clear times, in-radius correctness and path/centering/escape flags. No diagnostic counterfactual knowledge was written into production agents.
- Found/fixed a bounded observation implementation defect: ceil/floor rectangle bounds omitted the tolerance already present in the Euclidean circle test. An intended center stored as 31.49999999999997 could omit an exactly-four-cell observation. Added matching numerical tolerance to all four bounds, retaining the same radius/circle predicate. New trapped-agent fixture demonstrates safe boundary memory clearing and immediate replanning, while a separate five-cell-distant agent keeps its independent memory. No memory expiry, uncertain-state retry or global cooling knowledge was introduced.
- After the fix, audited **5,874,610 / 5,872,405** in-radius active/trapped cell observations for seeds 0/2026 with **zero mismatches**; safe navigable refreshes were **100 / 440**, including **100 / 300 while previously trapped**. Safe observations are being written and trapped-agent replanning works. Both persistent failures remain unchanged. All 20 agents in seed 0 end at cell (41,12), continuous (41.5,12.5); remembered route blocker (45,11) is 4.1231 cells away. Agent-0 audit last saw it at 20.8 s; it became actually safe at 34 s, outside view. All 20 in seed 2026 end at (45,44), continuous (45.5,44.5); relevant stale route blockers (40,39),(40,40),(41,40),(41,41),(42,41) are 7.0711/6.4031/5.6569/5/4.2426 cells away. Additional off-current-route memories are also outside radius and actually safe. Full blocker/time table is in docs/awareness-recovery.md; the script emits each agent's individual record.
- Every one of the 40 remaining agents is at center, target=null/path empty, centering=false/escaping=false/needsPlan=false. Each has an actual safe path but no path through remembered hazards. Removing only stale memories on a **diagnostic mask copy** restores A* for every agent, isolating the cause from real current blockage or stuck movement flags. No live memory was remotely cleared. Independent positions/history can legitimately produce partial recovery; a controlled mixed-agent regression verifies this rather than inferring every unspecified user case has the same cause.
- **94/94 full-suite tests and production build passed** (45 modules; JS 647.92 kB / 168.94 kB gzip). Added exact-boundary recovery and all-agent real-map observation/state regressions; existing Global/fixed-map, generator, safety/loss/escape, reset/replay/count and comparison regressions pass. Current comparisons remain seed-7 Global 88.9 / Local 153.85 s; sampled Local 0/2026 remain 20 trapped/zero lost at 300 s. No new browser or human validation, no full performance benchmark, no dependency/generator/timing/loss change; existing warning/advisory policy retained.
- Proposed **only**, pending approval: after five continuous seconds trapped, reconsider out-of-radius hazards last observed at least ten seconds ago, no more than once per five seconds. Preserve blocked history but treat eligible old observations as uncertain in a planning copy; never demote currently sensed hazards or consult hidden actual cooling for eligibility. Actual entry checks and re-observation remain mandatory; repeated rediscovery could use capped backoff. Tradeoffs are cautious probes/backtracking, additional plans and no guaranteed evacuation. No such timer/retry/forgetting policy was implemented; current conservative rules remain approved behavior.
- Updated README/awareness documentation and added a detailed reproducible recovery investigation; no checklist marked fully passed. Short recheck: review the proposed policy; no long manual rerun needed for the known failures. Reset/mode behavior should remain unchanged, and the known stalls will persist until an approved policy decision. All Local work stays uncommitted; no push/deploy/next feature.

## 2026-10-25 - Approved cautious Local retry implemented (uncommitted; human recheck pending)

- Read instructions/current requirements/progress/Git and preserved all existing uncommitted Local work, including the four-cell floating-boundary fix. User approved changing the conservative planning rule; prior indefinite-memory failures and proposed-policy records remain historical. Current branch remains feature/local-awareness at generator checkpoint 1949f12. No merge/commit/push/deployment or new increment.
- Per-agent lastObservedAt now records simulation time on **every** sighting, even unchanged hazards, plus contact observations. A continuous Trapped interval starts trappedSince; after **5 s**, eligibility checks occur no more often than every **5 s**. Only out-of-radius remembered blockers last observed at least **10 s** ago can become uncertain. This decision never reads hidden actual cooling/path availability. Uncertainty is a separate planning assumption; raw blocked observation/history is retained until actual re-observation.
- Persistent effective planningUnsafe/planningDirect masks are used consistently by Local A*, buffer-exit planning and ordinary path invalidation/movement decisions. They suppress uncertain old records until observation revokes uncertainty, preventing immediate cancellation by the same stale memory. Reconfirmed current danger resets its timestamp and blocks again. If an eligibility check changes no beliefs, skip another identical A*. Ordinary observation-driven reactions may occur sooner than the timer interval; only cautious forced retries are rate-limited. The original authoritative next-step/hot/fire/loss guards and limited buffer-only escape remain unchanged.
- Reset clears all observations, last-observed timestamps, uncertain sets/effective masks, trapped/retry timing/counters, agent simulation clock and navigation state; selected model/seed/map/camera are preserved and setup unlocks. AGENT_CONFIG adds illustrative 5/5/10-second retry parameters while preserving radius four and speed 1.5. No generator/version/layout, fire/fuel/cooling/fixed-step, hazard-radius, Path-first, loss, dependency or physical camera-binding changes.
- **100/100 full-suite tests passed**, production build passed (**45 modules; JS 649.52 kB / 169.44 kB gzip**). Six new focused retry tests cover delay/age thresholds, repeated-sighting timestamp refresh, currently sensed danger remaining blocked, persistent uncertain route validity, interval bounds/no identical unchanged searches, actual hot/unsafe entry prevention (including contact-only sensing), direct-fire-before-movement loss and reset state. Replay test now spans 40 simulated seconds to include actual cautious retries and compares 30/60 Hz rendering inputs. Boundary-observation, real-map all-active/trapped observer audits, Global/fixed 60.8/47.35-second traces, generator digest/1,029-seed layout checks and existing UI/terminal/escape/count regressions remain. Earlier stalled-outcome assertions were deliberately replaced with measured recovery assertions, not silently weakened safety checks.
- Final six functional traces use the SAME forest-network-v4 maps/ignitions, fixed 50 ms inputs and the documented **300 simulated-second bound**. All sampled models completed 20 evacuated/zero lost. Local **seed 0 / (44,10)**: first movement 0.05 s, first trapped 8.7 s, first cautious activation **30.9 s**, completion **114.65 s**; Local **2026 / (38,37)**: first movement 0.05 s, first trapped 6 s, first cautious activation **32.55 s**, completion **142.75 s**; Local **7 / (40,34)**: first movement 0.05 s, first trapped 7.6 s, first cautious activation **17.6 s**, completion **63.65 s**. Global remains **190.25 / 255.45 / 88.9 s** respectively, including its original first escape movements. All finished within the bound; none of these runs is reported unfinished. This does not guarantee other-map evacuation or constitute an FPS/full-MVP performance result.
- Current Local A* call counts for 0/2026/7 are 500/951/104; uncertainty activations are 80/80/24 across all agents (not every timer check). Source/config tests prove rate limits per agent and no forced search when uncertainty already exists unchanged. Real observed hazard changes can still cause approach/retreat and temporary stops. No extra backoff policy, new exploration heuristic, remotely known safe status or speed adjustment was introduced.
- Browser checks: development **seed 0 / (44,10)** and fresh rebuilt production preview **seed 2026 / (38,37)** both started Local movement, rejected adjacent bare trails and locked the awareness selector after Start fire. Both later **observed 20 evacuated / zero trapped / zero lost**, resolving these previously stalled browser scenarios without claiming hand-timed exact completion. Exact times above are automated simulation evidence. Preview reset after completion restored forest/20 waiting, kept seed 2026/Local and retained closer wheel zoom; setup unlocked. Development also started/reset a fresh seed-0 run during activity and restored 20 waiting/unlocked setup. Inspected consoles are clear of warnings/errors. Screenshot saved outside repository. No new human manual pass is inferred; physical mouse/human policy recheck remains pending.
- Documentation: current README/awareness/requirements now describe approved uncertainty/retry semantics, timing provenance/results/limitations and short human event checklist; previous conservative-only explanation/results retained as explicitly superseded history. Recovery investigation preserved as historical cause/boundary-fix evidence and linked to current rules. Comparison output adds first cautious retry/activation count; inspection distinguishes raw remembered route from effective planning route and exposes uncertainty/production observation timestamps. Existing bundle-warning/advisory policy retained, with no upgrades or suppressions.
- Review URLs remain development http://127.0.0.1:5175/FireFront/ and production http://127.0.0.1:4175/FireFront/ . All Local work remains uncommitted for validation; next task is user recheck, not another feature. Main/remote/deployment unchanged.

## 2026-10-25 - Local Awareness user validation and closeout

- User reports retreat, reassessment and successful evacuation behavior, and now confirms reset restored 20 waiting agents, preserved the camera and awareness choice, and unlocked selectors. These are user-reported validation results. Do not infer optional scenario runs, particular seeds not reported, stopwatch/exact-timing checks, or a new performance benchmark. Earlier unresolved feedback/investigation is retained as history; cautious retry was subsequently approved and the reported workflow is now validated.
- Reviewed only the Local Awareness increment: per-agent observations and boundary fix, cautious uncertainty/retry policy, authoritative entry/loss/escape guards, setup selector/reset/lifecycle integration, diagnostics, regression tests and related documentation. Existing evidence remains 100/100 tests, production build and automated browser checks; no runtime changes during closeout, so no redundant benchmark or full-suite rerun.
- Save requested checkpoint on feature/local-awareness: feat: add local hazard awareness and cautious route retries. Preserve generator checkpoint 1949f12, main and remote/deployment. No merge/push/deploy or next increment. Optional scenarios and exact automated timings remain distinct from the reported human validation.

## 2026-10-25 — Alpha lifecycle implementation (uncommitted; human validation pending)

- Read attached request and project instructions/README/requirements/progress, verified clean feature/local-awareness at **74db471** including generator checkpoint **1949f12**, and created **feature/alpha-lifecycle** from it. Main remains **6e39804**, remote/deployment **27893e2**; no merges, commits, dependency changes, push or deployment. Earlier validation is retained and does not imply acceptance of this increment.
- Acceptance scope: once-per-opening entry, optional six-step setup tour, existing setup/active dashboard, precise outcome classification and results actions. Entry has the requested description and Begin simulation; no persistent preference. Tour offers Back/Next/Skip/Finish and setup-only Help, original theme, visible keyboard focus, reduced-motion-safe instant positioning, scroll targets and a dimmed highlight. Native dialog blocks pointer click-through; keyboard containment and cancel/suspend of held camera gestures protect the scene. Resizing a stacked/short layout repositions and scrolls the target. All new listeners/nodes are disposed; no extra render loop/dependency.
- Ordinary page startup chooses/displays a crypto-generated numeric uint32 seed; forest-network-v4 from an entered seed remains deterministic. Local default, 20 waiting agents, placement off and existing Start fire requirements/locks preserved. Fixed-map and benchmark startup never chooses a random seed and explicitly retains Global. Benchmark bypasses onboarding and cannot generate New scenario; no new benchmark capture or generated-alpha FPS claim.
- Plain createOutcomeTracker runs after existing fixed steps without changing fire/agents. All terminal agents record an outcome immediately. Otherwise no result until burning/hot cells finish AND no remaining occupied cell can reach SAFE through actual walkability/Path-first/hazards. A reverse BFS is classification only and cannot alter agent observations/plans. Stale Local memory/temporary trapping/timeouts cannot complete a run. Settled but actually reachable all-trapped agents show a diagnostic message and keep retrying; persistent stalling is to be investigated. Immutable counts/time/seed/model snapshot is recorded once; remaining fire/cooling and simulation clock continue.
- Results popup provides text-labeled original SVG indicators, Inspect scene, View results, Replay same map (same reset handler/map/model/camera) and New scenario (fresh seed/retained model/new framing). Reset/generation clears prior results; entry does not reappear. Focus trapping/dismissal restoration and modal-only camera suspension preserve normal bindings. Browser checks found and corrected tour-card overlap on narrow screens and a disabled/nonfocusable-trigger dismissal fallback.
- Automated evidence: existing fixed-map **60.8 / 47.35 s** timelines, generator digest/1,029-seed checks and Global/Local regressions remain unchanged. Added outcome tests for immutable one-shot snapshots, temporary trapping/hot exclusion, actual connectivity despite stale memory, Path-first/physical unreachable classification, random-versus-explicit startup and reset/replay. Controlled disconnected fixture records unreachable only after cooling at **20 s** with one survivor; this is automated fixture evidence, not a visible generated-map failure. A separate fixture reaches safety while fire still burns, then continues cooling with unchanged result. UI adapter tests cover entry/tour, locks, reset/results/replay/new actions, focus boundaries and listener cleanup; actual native modality is browser-checked separately. A real installed-OrbitControls test confirms modal cancellation/disabled gestures/R and restored navigation.
- Browser evidence: development seed **7/(40,34), Local** reached **20 evacuated / 0 lost**, popup **63.65 s**; rebuilt production preview same map/ignition with **Global** reached **20 evacuated / 0 lost**, popup **88.90 s**. No premature result at initial Global trapping. Inspect/View results retained the frozen snapshot and did not auto-reopen after dismissal; native Tab/Shift-Tab trapped focus, and final preview dismissal focused View results. New scenario selected a fresh seed and retained Global. Generate seeds 0 then 2026/reset preserved one canvas, one dialog and one highlight, 20 waiting and selected awareness. No entry reopening on replay/regeneration.
- Browser layout/input evidence: inspected desktop **1280×720**, narrow **390×560** and short **1280×360**. All six short-window tour target/card rectangles were nonoverlapping and visible; card scrolls internally when short. Narrow tour targeting and live responsive rearrangement checked. I during tour did not enable placement. Exact fuel picking after Generate worked; a closer-wheel-zoom run/reset on seed 7 restored a byte-identical canvas screenshot to its pre-run view, with 20 waiting/Local/unlocked controls; R then restored overview. Fixed production benchmark entry showed no entry popup, fixed map/Global and locked selectors. Development and preview inspected consoles clear of warnings/errors. These are automated browser observations, not physical mouse/human acceptance. Results screenshot saved outside the repository.
- Documentation: README and requirements updated with current lifecycle and historical deferrals clarified; docs/lifecycle.md records semantics, limitations and the human checklist. Prior fixed-map performance evidence remains historical, not transferred to generated alpha. Existing bundle warning/advisory remain unsuppressed and no dependency upgrade was made.
- Review URLs: development **http://127.0.0.1:5175/FireFront/** and production **http://127.0.0.1:4175/FireFront/**. Existing project servers reused (attempting dev startup confirmed port already served the project); no unrelated processes stopped. Restart development: `npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort`; preview: `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4175 --strictPort`. Next task is human lifecycle validation; keep all changes uncommitted and do not begin another feature.
- Final verification: **111/111 tests passed**, production build passed (**48 modules; JS 657.98 kB / 172.45 kB gzip; CSS 10.68 kB / 3.38 kB gzip**), diff checks passed. No source changes to world/generator, agent rules/configuration, fire configuration, package manifest or lockfile. Final branch feature/alpha-lifecycle at parent 74db471 with this increment uncommitted; main still 6e39804. Human validation, including physical mouse/accessibility review, remains pending. No full generated-alpha performance benchmark or observed slowdown claim is inferred from these functional checks.

## 2026-10-25 — Alpha lifecycle user validation and results-icon refinement

- User reports all four alpha-lifecycle manual checklist items passed: entry/tour and responsive navigation; seed-7 ignition/results workflow; Inspect/View results/replay and camera preservation; new scenario/awareness retention/reset during activity. These are user-reported results, not additional automated timing measurements or a new performance benchmark. Prior pending-validation entries remain historical. Only the requested results-icon visual recheck remains pending.
- Replaced generic check/cross/exclamation artwork with original inline SVG: person moving toward an exit (evacuated), skull (lost), person enclosed by barriers (remaining trapped). All use matching 24-unit viewboxes, compact 20px sizing, rounded 1.7-unit strokes and inherited dark parchment-theme text color. Explicit labels remain; decorative SVGs are aria-hidden and nonfocusable. No icon package, emoji/font dependency, simulation change or unrelated redesign. All existing lifecycle work preserved uncommitted on feature/alpha-lifecycle.
- Verification: production build passed (48 modules; JS 658.33 kB / 172.64 kB gzip; CSS 10.74 kB / 3.40 kB gzip), all three focused lifecycle UI tests passed, and diff checks passed. Inspected actual rebuilt-preview results at **1280×720** and **390×560** after seed 7/(40,34) Local completion (20 evacuated/zero lost, unchanged 63.65 s snapshot). All three 20px icons and explicit labels remain visible; narrow popup has no horizontal overflow. Decorative accessibility attributes verified and preview console clear. Desktop/detail/narrow screenshots saved outside the repository for visual recheck. No new human icon pass is inferred; all changes remain uncommitted, no push/deploy/new feature.

## 2026-10-25 — Alpha lifecycle validated and session closed

- User confirms all four functional manual checks passed as previously reported and accepts the replacement results icons for now. **Alpha lifecycle is completed and validated.** More colorful, lively results icons are deferred visual feedback; no redesign now. Preserve the earlier records, automated/user-reported distinction and exact-timing provenance. No optional scenario or full generated-alpha performance pass is inferred.
- Reviewed only this increment's entry/tour, random seed startup, existing setup/run integration, outcome classification/snapshot, results actions, modal camera/focus handling, SVG icons, tests and related documentation. Save checkpoint on **feature/alpha-lifecycle** with `feat: add guided entry and simulation results flow`. Existing evidence: full suite **111/111 passed**, latest icon build and three focused UI tests passed, desktop/narrow preview and diff checks passed. Closeout changes are documentation only; no repeated benchmark or simulation changes.
- Session shutdown: verified command lines identified this project's Vite development **5175** and preview **4175** processes, stopped only those two, and confirmed **zero listeners** on either port. Unrelated Node/Codex processes were left alone. Restart using the exact commands above; review URLs are not running after this closeout.
- Next tasks, recorded only and **not begun**: (1) focused **Vite advisory assessment**, (2) **generated-alpha performance/stability checks**, (3) separately authorized **deployment**, and (4) **Assignment 4 schedule/release-notes report**. More lively/colorful icons remain deferred feedback. Earlier fixed-map FPS captures do not establish generated-alpha performance.
- Keep main/earlier branches and tags unchanged. No merge, push, deployment or new feature during closeout.

## 2026-10-27 — Assignment 4 alpha release preparation (uncommitted review)

- Verified the exact expected clean baseline: **feature/alpha-lifecycle at 86b78c8**, including completed lifecycle/user validation. Read project instructions/current documentation. Main, earlier branches and comparison tags preserved. No feature, icon/terrain/path/agent/UI redesign, simulation/generator change, merge, commit, push or deployment in this release-preparation task. Colorful/livelier results icons remain deferred feedback.
- Assessed the recorded high-severity Vite finding against official maintainer advisories and the npm registry. Audit grouped six advisories under installed **Vite 8.3.2**, including **GHSA-587h-7wmj-h5pm (CVE-2026-112942)** and two related launch-editor issues plus three dev-server issues. Windows editor-command exposure is relevant to development; custom-middleware/non-Windows conditions are distinguished from this configuration. Static Pages dist does not ship these dev endpoints. No exploit was executed and no exploitation is claimed. Full IDs, affected/patched ranges, exposure and official links: **docs/vite-security.md**.
- Applied the **smallest patched compatible release, Vite 8.3.3**, with an exact dev-dependency pin. Only Vite's manifest/lockfile pin, resolved URL and integrity changed; other locked dependencies and Node engine requirements unchanged. No force audit fix, major migration, unrelated upgrade or warning suppression. Post-update official-registry **npm audit reports zero vulnerabilities**. Initial sandbox registry DNS failure was retried normally outside the sandbox, not treated as a successful audit.
- Final verification after removing temporary QA additions: **111/111 tests passed**, including fixed **60.8/47.35 s** timelines, Local/Global comparisons and recovery, 1,029-seed generator checks, count/loss safety, map lifecycle, camera/ignition, UI/results and original FPS tooling regressions. Production build passed using **Vite 8.3.3**, **48 modules; JS 658.04 kB / 172.56 kB gzip; CSS 10.74 kB / 3.40 kB gzip**. The accepted chunk warning remains visible. Diff checks passed. Application source/tests and historical docs/performance.md match the validated checkpoint; no benchmark feature ships in these changes.
- Normal release browser checks used rebuilt production **/FireFront/** on loopback port **4176**: entry, Begin/tour/Skip, seed-7 generation and Global/Local setup selection; ignition **(40,34)** and completion for both documented models (20 evacuated/zero lost); Inspect/View results with stable snapshots, Replay and New scenario retaining awareness/restoring 20 waiting; active-run reset preserving a closer camera (identical before/after scene image), model/unlock and R; desktop 1280×720, narrow 390×560 tour targeting without overlap/horizontal overflow, and scrollable short 1280×360 layout. Inspected console clear. These are automated browser observations; earlier four user-reported functional passes and accepted icons remain separate evidence, not newly inferred manual tests. Existing valid lifecycle evidence was reused instead of repeating long physical-mouse checks. After the final rebuild, ordinary entry/setup/generation/model switching and clear console were checked again; no capture/report surface appears at the normal URL.
- **User waived generated-alpha performance benchmarking for Assignment 4.** Two exploratory generated captures had already finished before that steering message. No further captures were collected. Removed this turn's temporary generated-capture instrumentation, associated tests and benchmark-documentation additions; preserved the already collected raw data outside the repository as exploratory material, not Assignment 4 release acceptance evidence. Original fixed-map performance files/results remain unchanged and are not relabeled as generated-alpha results. No generated-alpha benchmark is required or claimed by this release checklist.
- Preview startup in the sandbox on 4175 was unreachable from the browser and was stopped; the reachable project-only preview runs outside that sandbox at **http://127.0.0.1:4176/FireFront/**. Restart command: `npm.cmd run build` then `npm.cmd run preview -- --host 127.0.0.1 --port 4176 --strictPort`. No unrelated process was stopped. No development server was needed; normal release checks used production preview.
- **Release status:** no technical blocker found in these checks. New dependency/documentation changes remain uncommitted for review. No additional functional manual checklist is required for this patch beyond the already reported validation; optional independent hardware/physical-browser benchmarking is not required. Next separately authorized work is checkpoint/adoption/deployment and the Assignment 4 schedule/release-notes report. Do not treat this review as permission to publish or claim the whole semester scope is implemented.

## 2026-10-28 — Trail-bypass thinning correction (uncommitted; human validation pending)

- Verified clean **main at e8ff7bf**, matching origin/main and the existing Karmvirsinh/FireFront remote. Created **fix/preserve-trail-bypasses** from that baseline. Existing branches/tags, main and deployed site preserved. Acceptance: retain intended local junctions/bypasses without diagonal travel or broad trails; accurate metadata; seed-34 and representative/fixed-map regressions; browser verification. No merge, commit, push or deployment.
- Diagnosis on unchanged v4 seed **34 / ignition (23,35)**: thinning removed **(44,36)** from selected candidate **attempt 1**, leaving the upper/right connection only visually close. Path-first excludes that grass cell and four-neighbor A* cannot cross diagonally from (44,35) to (45,36). Global correctly waited until an actual safe lower route opened at **36.00 s**, completing **87.30 s**. Local first moved **0.05 s**, first trapped **8.70 s**, all trapped by **11.60 s**; after clearance, remembered cells 4.12 cells away delayed group recovery until **37.05 / 40.05 s**, completing **78.00 s**. Repeated traces conserved 20 and found no in-radius observation mismatch or trapped agent with a route in its effective planning mask. Initial spawns/connector were safe and connected; buffer retreat was not persistent failure. These are automated diagnostics, not new human/browser timing claims.
- Correction: delete a redundant corner only if **every incident trail arm reconnects by edge-sharing steps inside its 3×3 neighborhood**. Whole-network reachability can no longer conceal a lost local link through a distant detour. Endpoints stay protected. Retain a compact 2×2 junction with a protected degree-two corner and three branching corners when needed; still reject any 2×3/3×2 band. No seed-specific conditions/restored coordinate, new roads, diagonal movement, sensing/awareness/A*, fire/fuel/speed/hazard/loss or dependency change. Vegetation/endpoint/rock streams and settings remain unchanged.
- Metadata: final centerlines are checked for edge adjacency and carved-policy coverage; connection rasterSteps is recomputed from retained traces and validated exactly. Construction-time nearbyFraction and abstract previousRouteLength retain their documented meanings. Exposed the existing candidate builder for explicit reproducible diagnostic fixtures; ordinary generation still uses bounded validation before installation. **forest-network-v5** records changed layouts; random-stream namespace remains forest-paths-v1.
- Correct compact-junction validation can accept an earlier path candidate. Default seed 34 now selects **attempt 0** (207 carved cells), while v4 selected attempt 1 (165 cells). It is intentionally not presented as an identical map with one cell patched. Tests also explicitly rebuild the original attempt 1 with corrected thinning: Global has safe initial paths through the northern loop/(44,36), starts at **0.05 s**, and completes **66.00 s**; Local starts toward the shorter unknown-blocked route, observes and reroutes, completing **74.70 s** with no cautious retry required. Default v5 seed 34/(23,35) gives all 20 an actual safe initial route and finishes **Global 90.90 s / Local 74.00 s**, both 20 evacuated/zero lost within the 300-second trace bound.
- Remeasured other current examples with the unchanged simulation: **seed 7/(40,34) stays byte-identical in cells/navigation/network metadata**, including pinned logical SHA-256; presentation timings remain **Global 88.90 s / Local 63.65 s**, first Global buffer escape 21.25 s and sustained recovery 42.25 s. Seed **0/(44,10)** now completes **56.70 s in both models**, with no trapping/retry; seed **2026/(38,37)** completes **Global 197.50 s / Local 130.75 s** (first Local retry remains 32.55 s). All conserve 20, evacuate 20 and lose zero. Earlier v4 timings remain historical. No guarantee across all maps and no new performance capture.
- Regression preservation: the first full run correctly flagged two old awareness tests whose expected map-dependent behavior had changed. Kept their original v4 trapped/recovery assertions and **190.25/114.65 / 255.45/142.75 s** timelines using compact trail-cell fixtures captured from e8ff7bf plus unchanged endpoint/vegetation streams. Added current-v5 comparison expectations separately. The read-only recovery script accepts an optional explicit fixture map; its normal CLI continues to inspect current v5. No observation/retry assertion was removed to conceal a failure.
- Sample **0–1023 plus 1024, 2026, 65535, 2147483648, 4294967295**: all **1,029** generate, preserve all endpoint/spawn coordinates against e8ff7bf and pass initial connectivity/20 spawns, four-neighbor centerlines, final metadata, variation and carving checks. **640** maps change logical cells, **114** change selected attempt; carving **110–245 cells**, **0–4 compact 2×2 junctions**, zero extended 2×3/3×2 bands. Reproducibility and independent underlying vegetation checks pass. This is bounded sample evidence, not proof over every uint32 seed.
- Final automated suite **115/115 passed**. Includes seed-34 bypass/Global immediate movement/Local observation and rerouting/reset-replay, rejection of diagonal metadata jumps/stale lengths, old and current awareness scenarios, cautious retries, count/loss, camera/picking, lifecycle, fixed-map **60.80/47.35 s** timings. Production build passed on Vite **8.3.3**, **48 modules; JS 658.65 kB / 172.73 kB gzip; CSS 10.74 kB / 3.40 kB gzip**. Existing warning remains unsuppressed. No performance benchmark or full-MVP performance claim.
- Production preview **http://127.0.0.1:4176/FireFront/**: rebuilt v5 displayed, seed 34 generated, Global/Local selector retained map; exact ground picking selected **(23,35)**. Global visibly began evacuation immediately and reached **20 evacuated / zero lost**, results **90.90 s**. Replay restored 20 waiting/unlocked setup, preserved seed/camera and allowed Local selection. Local also began immediately and reached **20 evacuated / zero lost**, results **74.00 s**. Its replay restored 20 waiting, Local, seed 34, unlocked setup and cleared placement. Clicked bare trail **(14,23)** and confirmed rejection without selection. Ordinary wheel zoom worked; subsequent simulation reset preserved a byte-identical zoomed canvas image, and R changed the zoomed view back to overview. Inspected preview console clear of warnings/errors. Map/result screenshots saved outside the repository; no performance capture. These are automated browser observations; human appearance/physical pan-orbit checks remain pending, not inferred passed.
- Documentation updated in README, requirements, seeded-environment and awareness pages, preserving historical v4 evidence and the waiver of new benchmarking. Next task: targeted human visual/navigation/reset recheck before committing this fix. Main, remote and deployment remain e8ff7bf.

## 2026-10-28 — Trail-bypass fix user validation and publication approval

- The user reports **all three manual checklist items passed**: seed 34/(23,35) with Global and Local, immediate movement and eventual evacuation; reset restoring 20 waiting with awareness/camera preserved and camera-only R; inspection of seeds 0/7/2026, physical navigation and picking. These are user-reported functional passes. **No exact timing, additional scenario or performance measurement is inferred from this validation.** Exact times above remain automated trace/browser evidence.
- Reviewed the bounded thinning/metadata correction, generator version, new bypass tests, preserved historical awareness fixtures, diagnostic fixture seam and related documentation. Existing verification remains **115/115 tests**, production build, 1,029-seed sample, rebuilt-preview checks and clean diff checks; no application changes during closeout and no repeated benchmark. The correction is validated and ready for the requested checkpoint: `fix: preserve procedural trail bypasses during thinning`.
- User explicitly authorizes fast-forward adoption on main, normal push and the existing Pages deployment, preserving branches/tags and history. Live v5 seed-34 ignition/evacuation/reset/console verification follows deployment; its outcome will be reported in the publication handoff. No new features or benchmark are authorized.

## 2026-10-30 — Terrain elevation data and generation foundation

- Verified clean main at **5a183e9**, matching the locally recorded origin/main. Created **feature/terrain-elevation**; preserved all branches/tags and existing source. No dependency installation, push/deployment or commit. Read current instructions/requirements/progress; no weekly schedule was available and none was reconstructed.
- Agreed scope: gentle continuous low-poly hills with gradual transitions and flatter regions, optional authoritative shared corner data, separate deterministic terrain stream/version, and an illustrative configurable **20-degree** trail slope limit. **The displayed application remains flat.** Rendering, picking, camera, navigation/awareness, movement, hazards, fire/loss/timing and fixed-map generation are unchanged.
- Added pure terrain validation, triangle sampling and face-gradient helpers. Heights are finite world-unit Y values in a shared `(width+1)*(height+1)` array; missing elevation samples zero. Fixed NW--SE triangulation and continuous grid-position sampling agree on diagonals/edges; outside samples clamp to the boundary for future label placement, not navigation/picking. Normalization owns a cloned height array. Details: **docs/terrain.md**; original flat-only map-contract history is retained with a superseding note.
- After the existing v5 layout has been selected and validated, generate **gentle-hills-v1** via a separate named stream using installed simplex-noise/Alea. Low-frequency noise (0.025/grid unit), cubic flattening, minimum zero and maximum relief 2 world units provide the initial shape. Uniformly reduce relief if the steepest triangle exceeds the configured angle. This bounds the entire surface, stronger than trail-only compliance, so no connection, bypass or spawn is removed or made steep. Terrain failure cannot cause a different path attempt. All forest-network-v5 generation metadata/streams remain unchanged; terrain settings/provenance live separately under elevation.generation.
- Automated verification: **119/119 tests passed** (115 existing plus four focused terrain tests). Terrain sample: **seeds 0–63, 2026, 65535, 2147483648, 4294967295 (68 total)**. Repeated heights match; all horizontal fields and selected attempts match the original unchanged candidate/validation path. Every cell's two face gradients meet 20 degrees, and continuous samples along every navigable connection comply. Tested explicit triangle interpolation, shared-edge/diagonal/boundary agreement, invalid/sparse/nonfinite data rejection, clone ownership, flat fallback, independent seed variation and a stricter 5-degree constraint on the original seed-34 attempt-1 bypass. Existing **1,029-seed** horizontal generator checks also pass.
- Existing generated Global/Local comparisons and fixed-map regressions pass unchanged: seed 7 **88.90/63.65 s**, current seed 34 **90.90/74.00 s**, original seed-34 attempt-1 fixture **66.00/74.70 s**; fixed central/alternative **60.80/47.35 s**. These are automated regression assertions, not human timing checks or performance captures. Count/loss, observations/retries, reset/replay, scene replacement/resource cleanup, picking and camera regressions pass.
- Production build passed: Vite **8.3.3**, **50 modules**, JS **660.26 kB / 173.30 kB gzip**, CSS **10.74 kB / 3.40 kB gzip**. Existing bundle warning remains visible. Diff checks passed. No new performance capture and no browser/human pass claimed for this data-only increment.
- Limitations: a global slope cap can reduce hill amplitude everywhere because of one steep region; appearance has not been validated and must be tuned during the next visual integration without changing the horizontal layout. Height data is intentionally not consumed by current runtime visuals or simulation. Manual hill validation is therefore not meaningful yet; an optional unchanged-application smoke check is not terrain acceptance. Next bounded task: terrain surface/sides, height-following visuals, surface picking, camera framing and lifecycle checks. No slope-driven fire/movement, water, bridges, buildings or weather in this foundation. Leave all changes uncommitted for review.

## 2026-10-30 — Terrain-data foundation checkpoint

- Reviewed the nine pending files: only elevation contract/sampling, independent post-layout generation, focused tests and related documentation. No rendering, picking, camera, simulation, dependency or horizontal-layout changes. The user authorizes this data-only checkpoint as `feat: add deterministic terrain elevation data` on feature/terrain-elevation; this supersedes the preceding uncommitted-review instruction.
- Automated evidence remains **119/119 tests passed**, production build passed and diff checks passed. Closeout adds documentation only; no repeat benchmark or inferred human tests. **Visual terrain integration and human hill validation remain pending; the complete terrain feature is not finished.** The application remains visibly flat. Stay on this branch without merging, pushing, deploying or starting the next increment.

## 2026-10-30 — Visible terrain integration (human validation pending)

- Verified clean feature/terrain-elevation at 4f5d278. Stayed on that branch and preserved the foundation. Ground now uses the authoritative NW/SW/SE and NW/SE/NE triangles, with six vertices per logical cell for exact independent colors and flat face normals. One batched mesh replaces elevated instanced flat tiles; fixed maps retain their original path. Boundary-only skirt geometry extends to 0.69 world units below the lowest corner, with no hidden upper caps or separate road sheets.
- Vegetation/rocks/labels, upright agents and flame instances sample the same height convention. Agents sample their continuous positions without changing movement state. Selection outline vertices conform to the selected surface; elevated ember vertices use surface samples rather than a horizontal strip that could sink into a slope. Ground color still defines exact fuel coverage. Reset restores colors, decorations and state; terrain is immutable.
- Elevated ignition picking raycasts a dedicated ground-only geometry, excludes sides/decorations, retains canvas rectangle coordinates and disposes its geometry/material with the session. Camera target uses mid-elevation and overview fitting includes relief; original bindings, bounds in X/Z, drag ownership and camera-only R remain. Session replacement disposes both new visible geometry and picking resources.
- No changes to horizontal data, generator streams/parameters, agent speed/A*, awareness, hazards/loss, fire timing or dependencies. gentle-hills-v1 and forest-network-v5 remain unchanged. Observed relief is modest; no generation constraint was adjusted. No slope effects or benchmark introduced.
- Automated verification: **121/121 tests passed**; final production build passed on Vite 8.3.3 (51 modules; JS 663.47 kB / 174.41 kB gzip). Existing bundle warning remains unsuppressed; diff checks passed. Existing fixed/generated timing, awareness/loss/count, reset and replacement regressions remain. New terrain-rendering checks compare every rendered corner to the authoritative sampler, project known cell centers from three camera directions with viewport offsets, check boundary-only skirts and disposal, and verify elevated ember clearance and cool/reset removal. The initial suite exposed a missing batched-mesh color reader used by regeneration tests; added it and reran successfully.
- Browser observations: development http://127.0.0.1:5178/FireFront/ and rebuilt production http://127.0.0.1:4178/FireFront/. Inspected overview/closer wheel zoom and continuous relief/standing objects. Production seed 34 selected exact ignition (23,35), Start fire began agent movement, simulation reset restored 20 waiting and camera-only R remained available. Inspected 390x560 stacked layout and 1280x360 scrollable short layout; consoles clear. Final rebuilt preview rechecked seed generation/visible surface and clear console. Temporary viewport override reset. Automated camera-direction tests cover alternate views; physical orbit/pan and detailed full burnout visual review remain human checks, not claimed browser passes. Browser screenshots saved outside repository. No performance claim or new long scenario timing inferred.
- Browser initially could not reach sandbox servers; used reachable project-only dev/preview on 5178/4178. Other processes left alone. Restart: npm.cmd run dev -- --host 127.0.0.1 --port 5178 --strictPort; production: npm.cmd run build then npm.cmd run preview -- --host 127.0.0.1 --port 4178 --strictPort.
- Human checklist pending: (1) hills/flat stretches and upright objects at overview/close orbit, (2) accurate fuel outline and bare-road/side rejection after pan/orbit/zoom, (3) fire/hot/cool appearances and moving agents on hills, reset restoration with camera preserved, (4) R framing and narrow/short layouts. Visual terrain is implemented for review, not fully accepted. Leave uncommitted; no merge/push/deployment. Low-poly face normals intentionally show facets; broad objects remain upright rather than rotated to the slope.

## 2026-10-30 — Visible terrain integration checkpoint and appearance feedback

- The user reports **all four manual checklist items passed**: hill/object placement at overview and close orbit; fuel selection and road/terrain-side rejection after camera movement; fire-state/agent placement and reset restoration with camera preserved; R framing and narrow/short layouts. These are user-reported functional passes, not additional measured timings or performance results.
- Separate visual feedback: terrain integration works, but the landscape feels **uniformly wavy**. **Overall terrain appearance is not yet accepted.** Next is a focused terrain-shaping pass guided by reference images, before water/building integration. No terrain parameters or visuals changed during this checkpoint; no refinement pass has begun.
- Reviewed only this increment's scene rendering, surface picking, camera height/framing, resource cleanup, targeted tests and related documentation. Existing automated evidence: **121/121 tests passed**, production build and diff checks passed. Commit as `feat: render terrain elevation across the scene` on feature/terrain-elevation, superseding the prior uncommitted-review instruction. Stay on this branch; no merge, push, deployment or next increment.

## 2026-10-31 — 104×104 generated-map adaptation (uncommitted review)

- Verified clean feature/terrain-elevation at **37680fc**. Stayed on this branch; main, published checkpoint, earlier branches/tags and unrelated work preserved. Scope is map-size/network adaptation only. No terrain shaping, simulation rules, timings, assets, dependencies, agent population or benchmark changes.
- Normal **forest-network-v6** now generates **104×104**, cellSize **0.5**, population **20**: 10,816 cells, 52×52 world units, 2.640625 times v5 area. Endpoint radii **35–41 cells**, minimum separation **56**; compact 5×4 spawn footprint and one-cell SAFE preserved. Seed distribution covers the larger map rather than the former central 21–25 radius.
- Network settings: **14–18 nodes**, spacing **15**, margins **10**, minimum span **58** on each axis, all four quadrants represented, carving budget **650**, maximum **16** deterministic path-only attempts. Keep local tree-link cap 38, loop cap 27/two opportunities/probability .45, existing detour/parallel restrictions, one-cell trails and compact junction rules. The v5 local-reconnection thinning guard still protects every intended bypass. Vegetation/rock noise thresholds, scales and random namespace unchanged; current gentle-hills-v1 algorithm/settings remain unchanged and run after horizontal layout selection. No terrain-first trails.
- Versioned regression path: frozen **V5_SETTINGS** plus explicit **createGeneratedMapV5/buildV5Candidate** use the shared parameterized construction/validator, preserving original dimensions/settings/four attempts and random consumption. Historical tests explicitly import v5, including original seed-34 attempt-1 bypass, seed-7 digest, terrain sampling fixtures and exact Global/Local outcomes. V4 awareness fixture reconstructs with explicit historical settings; comparison script explicitly uses v5 coordinates. No duplicate application or silently updated historical snapshots. Dimension-generic application regeneration/awareness tests continue exercising current v6, with old hardcoded width/index assumptions replaced by map dimensions and eligible cell selection.
- Camera close limit is capped at **16 world units**, retaining the old 64×64 limit while allowing useful inspection on 104×104. Existing full-map overview/pan fitting remains; larger-map far clipping derives from dimensions with a generous margin for narrow views. Fixed/smaller maps retain far plane 500. Current fixed benchmark conditions/ignition dimensions remain untouched.
- Automated: **124/124 tests passed**, followed by **18/18 focused camera/session tests** after preserving the fixed-map clipping value. Production build passed: Vite **8.3.3**, **51 modules**, JS **664.86 kB / 174.84 kB gzip**; existing warning remains visible. Diff checks passed. Current-size tests cover **260 seeds (0–255 plus 2026, 65535, 2147483648, 4294967295)**, each with all 20 spawn routes, coverage/metadata/narrowness validation, repeatability for representative seeds, Global/Local count conservation/reset/completion and ground picking after camera changes/offsets. Original 1,029-seed v5 generator sample and fixed-map **60.80/47.35 s** timings remain passing. Sample 0–255 uses at most attempt 1, with **320–495** carved cells (not broad clearing areas). Sample evidence is bounded, not a proof for every seed.
- New v6 functional trace example **seed 7 / ignition (50,41)**: Global **173.50 s**, Local **117.35 s**, both 20 evacuated/zero lost within a 300-second bound. These are deterministic simulation traces, not benchmarks or human timings. Old generated coordinates/timings do not describe v6; preserved v5 **88.90/63.65 s** seed-7 results remain historical. Current terrain appearance still feels uniformly wavy and remains unaccepted; reference-guided shaping is next after this adaptation is validated.
- Browser: development **http://127.0.0.1:5178/FireFront/** and rebuilt preview **http://127.0.0.1:4178/FireFront/**. Inspected actual network layouts for seeds **0,7,34,2026** across development/preview. Seed-7 bare ground rejected a selection, exact fuel **(50,41)** selected and fire/evacuation began; development close wheel zoom exposed readable trails/agents. Production Local run reached **20 evacuated/zero lost at 117.35 s**, Replay restored 20 waiting, seed/Local retained and setup unlocked; regeneration then installed seeds 0 and 34. Development run was interrupted by a source-reload during final clipping work, so no development completion is claimed. Final rebuilt preview entry/generation and clear console checked again.
- Browser responsive observations: **1280×720**, **390×560** stacked scrolling setup/results, **1280×360** scrollable short viewport/panel. Temporary size override reset. Both consoles clear. Generation, picking and zoom responded during these checks; existing FPS display remained responsive, with no noticeable sustained stall observed. This is a functional smoke observation, not representative hardware performance validation or a new capture. Physical mouse/nav and map design acceptance remain pending. Screenshot saved outside repo.
- Human checklist: (1) seeds 0/7/34/2026 show well-spread endpoints/branching coverage and readable narrow trails, (2) close zoom/pan/orbit and R work without clipping, (3) ignition/fire/evacuation/reset and regeneration remain responsive with 20 agents, (4) narrow/short layouts usable. Seed 7/(50,41) is a current example; the longer Global timeline is not a tuning task here. Hills are deliberately not under appearance acceptance in this increment. Leave changes uncommitted; no merge/push/deployment.

## 2026-10-31 — 104×104 adaptation user validation and checkpoint

- The user reports **all four manual checklist items passed** for the 104×104 adaptation: map coverage/endpoint distribution/trail readability; close camera navigation and R; ignition/evacuation/reset/regeneration responsiveness; narrow/short layouts. These are user-reported functional passes. No exact evacuation timing or additional scenario is inferred; earlier exact times remain automated evidence only.
- **Terrain appearance remains unaccepted. Reference-guided terrain shaping is still pending.** No terrain parameters, visuals or simulation rules changed during closeout, and no shaping pass has begun.
- Reviewed only the current adaptation, explicit v5 regression path, camera changes, tests and related documentation. Recorded automated checks remain **124/124 tests**, **18/18 final focused camera/session tests**, production build and diff checks passed. The user authorizes checkpoint `feat: expand procedural environments to 104-square maps`, superseding the prior uncommitted-review instruction. Stay on feature/terrain-elevation without merging, pushing, deploying or beginning another increment.

## 2026-10-31 — Reference-guided terrain shaping (uncommitted)

- Verified clean feature/terrain-elevation at **1e2d461**. Inspected all four supplied reference images before implementation: broad dominant raised areas, lower corridors and flat stretches guided proportions; their water/bridges/structures/stairs/assets/UI are not reproduced. Preserved earlier functional passes and unaccepted terrain feedback; no new human pass inferred.
- Current **landforms-v2** replaces noise-dominated waves with 2–3 elliptical hills/ridges, one localized rise, one valley and three smooth flat-region blends. Simplex irregularity is small. Independent terrain stream/metadata, all parameters and units are documented in docs/terrain.md. Broad hills combine envelopes rather than stacking into mountains; no global normalization/scale reduction. Relief validation cap **7 world units**, lower edge shifted to zero. Existing layout-first order, forest-network-v6 horizontal cells/endpoints/vegetation/rocks/streams, triangulation, logical occupancy, agent/fire/hazard/loss/timing and camera bindings are unchanged.
- Local navigation protection covers every permitted cell's full two-triangle footprint, including all spawns, junctions and bypasses. Shared edge limits conservatively guarantee **20 degrees** there; off-policy cells allow up to **38 degrees** without becoming a new rock/walkability class. Upper/lower local height envelopes balance peak lowering and valley raising, with five shoulder-displacement blending passes and a final projection. At most three deterministic terrain-only candidates; final finite data/face slopes/relief must pass. No trail deletion or whole-map flattening fallback. An early iterative projection failed convergence on the wider seed sample and was replaced before handoff; an early additive hill combination could exceed the relief cap and was replaced by overlapping hill envelopes.
- Historical coverage: preserve original implementation in createTerrainV1.js and route explicit v5 regression maps/tests to it, maintaining gentle-hills-v1 metadata/stream. Current v6 switches only terrain. No generator version or horizontal streams changed. Terrain-specific tests compare all horizontal fields against the existing v6 candidate selected attempt, and repeat exact new heights.
- Verification: full suite **126/126 passed**, then all **3 focused landform tests passed** after adding an exact v6 timing regression. Includes current **260-seed** generation/connectivity/picking suite, historical 1,029-seed v5 sample, original 68-seed terrain fallback/sampling coverage, fixed **60.80/47.35 s**, count/loss/awareness/reset/resource cleanup. New landform checks cover seeds **0–31,34,2026** for unchanged horizontal data, finite heights, determinism and all permitted/off-policy face limits; verify remote plateau preservation, invalid-surface rejection, meaningful relief and flat-region presence. New exact seed-7/(50,41) checks retain **Global 173.50 / Local 117.35 s**, 20 evacuated/zero lost and conserved counts. No human exact timing or full performance claim.
- Representative final geometry: seeds **0/7/34/2026** have relief **4.94/4.95/5.05/4.27 world units**, maximum off-policy slopes about **36.10/37.80/37.81/37.51 degrees**, maximum navigation slope about **19.91 degrees**. Roughly **34/51/44/51 percent** of cells have both faces below five degrees. These shape diagnostics are not visual acceptance.
- Production build passed on Vite **8.3.3**, **52 modules**, JS **667.91 kB / 176.08 kB gzip**, existing bundle warning visible; diff checks passed. No dependencies, stress controls or benchmark capture. Browser-generation/zoom interactions responded and the existing FPS display stayed active; no representative performance claim inferred.
- Visual checks: development **http://127.0.0.1:5178/FireFront/** showed seed 7 at overview/close wheel zoom. Inspected **0,7,34,2026** at low oblique angles through a temporary rendering review page using the actual createMapView, same lights and current map data; saw dominant hills, broad flatter regions and smooth trail approaches, without obvious steps or narrow raised trail bands. This was an explicit rendering harness, not a new product camera control. Saved a seed-7 oblique screenshot outside the repository; removed the temporary page before handoff.
- Rebuilt production preview **http://127.0.0.1:4178/FireFront/**: seed 7 generated, actual elevated picking selected fuel **(51,44)** (screen coordinates no longer imply old flat-ground picks), Start fire began evacuation and selected-cell burning, close zoom showed upright agents/trees and continuous ground. Inspected console clear at that point. Earlier dev screenshot showed upright vegetation and visible labels. Final browser reset/burnout/regeneration follow-up could not complete because browser control reported unavailable; no completed browser reset or full lifecycle pass claimed this turn. Existing automated reset/fire-state/picking/resource regressions passed. Physical mouse and refined-surface burnout/embers/cooling/reset remain manual rechecks.
- Limitations: local fitting may soften relief near dense junctions; flatter regions do not reclassify vegetation and are not guaranteed beneath every clearing. Low-poly normals expose facets, and broad upright models can intersect sloped ground around their feet. Human reference-guided appearance acceptance is pending; no promise to match reference detail/quality. Next: review landform variety/transitions, trail integration, object/fire placement, picking after camera movement and reset. Keep this work uncommitted; no merge/push/deploy or next feature.

## 2026-10-31 — Landscape direction inspection; implementation paused

- The user reports **all four recent landforms-v2 checklist items passed**: landform/transition review, trail integration, object/selection/fire placement after camera movement, and reset/camera preservation. These are user-reported functional passes only; **overall landscape appearance remains unaccepted**. No exact timings, additional scenario or performance validation inferred.
- Preserved all uncommitted landforms-v2 code/tests/documentation on feature/terrain-elevation at 1e2d461. This inspection adds this progress record only. No implementation/parameter change, heavy test suite, browser session, commit, discard, merge, push or deployment.
- Lightweight horizontal-data inspection on seeds 0/7/34/2026: forest cells **2579/2549/2571/2624** of 10,816 (about 24%); bare clearing cells **1854/1803/1845/1855** (about 17%); forest edge-connected components **75/82/80/76**, largest component **171/179/142/193** cells. These are forest-class components, not all-fuel connectivity; other vegetation can connect fuel. Only **650/646/646/644** decorative trees render, because both coordinates must be even. Model spacing is 1 world unit while crown diameter is 0.56. Sparse canopy therefore comes from both fragmented classifications and sparse small crowns, not trails alone.
- Landform centers are restricted to the middle 15–85% on each axis, excluding a 7.8-world-unit border on the 52-unit map. Landforms may extend into that border but no dominant center originates there. Every seed uses 2–3 hills, one localized rise, one valley, three flat blends and similar amplitude ranges; no explicit flat/elevated landscape families. Exact fixed trail preservation also forces terrain fitting to accommodate arbitrary routes instead of permitting natural approaches around escarpments.
- Recommendations only, not approved implementation: separate checkpoint for broad forest cores/transitional woodland/narrow connectors/fewer bare clearings plus denser irregular instanced canopy; separate terrain checkpoint for seed-selected flatter/elevated families, boundary/corner landforms, broad plateaus and localized terraced escarpments; then terrain-aware trail construction and shared static edge-traversal validation. Each needs current generator/terrain/presentation identity changes as applicable and new scenario evidence. Retain v5, fixed-map and reviewed v6 behavior as explicit regressions rather than carrying old timings onto new fuel/topology.
- Shared-corner heightfields support plateaus, finite sloped terrace risers and surface rock/earth presentation. Genuine vertical internal cliffs require discontinuous edges/duplicate boundary vertices and explicit face/transition data; overhangs or stacked surfaces need a richer representation. Current 38-degree cap and whole-navigable-cell 20-degree constraint deliberately exclude cliff faces. Rendering rock appearance must remain distinct from fuel/physical walkability changes. Future Flexible movement and fire across steep faces need explicit edge policies: existing four-neighbor fire and agent adjacency currently ignore elevation, so visible cliffs alone would not block either. Buffers/Local sensing remain horizontal and direct-active-fire loss stays unchanged unless separately approved.
- Next is agreement on the forest-coverage increment and terrain/cliff boundaries. Keep 104×104, one origin/SAFE and 20 agents. Water/buildings/weather remain excluded. Existing exact vegetation/trail preservation constraints must be explicitly superseded for those bounded future changes; this inspection does not do so.

## 2026-10-31 — Structured landforms preservation checkpoint

- The user authorizes saving the completed landforms-v2 implementation separately before forest refinement. Reviewed terrain generation/local fitting, preserved V1 path, tests and related documentation; functional user checks passed as recorded, while **overall landscape appearance remains unaccepted**. Existing evidence remains 126/126 full tests plus three focused landform tests, production build and diff checks passed. No new manual timing or scenario inferred.
- Checkpoint: `feat: add structured terrain landforms` on feature/terrain-elevation. The next separately approved work is forest classification/canopy refinement, preserving this checkpoint's exact terrain and trails. No terrain families, escarpments or terrain-aware trails implemented here; no merge/push/deployment.

## 2026-10-31 — Forest coverage/canopy checkpoint (uncommitted review)

- Preserved completed landforms work in **f1da2a6 — feat: add structured terrain landforms** before implementation. Functional user passes remain recorded separately from unaccepted overall landscape appearance. Stayed on feature/terrain-elevation; no merge/push/deploy. Inspected the supplied forest concept and prior current-landscape screenshot; no reference assets imported.
- New **forest-environment-v7** adds **forest-regions-v2** classification and **woodland-v2** presentation. Broad low-frequency structure plus 2–4 seed-varying forest cores, connecting belts and small-scale edge variation replace fragmented forest patches. Grass/brush transitions surround cores, with fewer bare clearings. Original rock classifications and trail/endpoints are retained. Optional per-forest-cell canopyDensity controls decoration probability, not fuel quantity. Forest remains blocked physical vegetation; grass/clearings remain physically walkable but excluded by Path-first. Changed fuel connectivity/forest duration can legitimately change fire and evacuation outcomes; no simulation-rule or parameter changes.
- Terrain corner heights and full elevation metadata, final trails/bypasses, endpoints/zones/spawns and navigation masks are checked **exactly equal to v6**. Shared construction accepts explicit frozen v5/v6 profiles; createGeneratedMapV6/buildV6Candidate retain the pre-forest complete environment with landforms-v2. Historical tests explicitly request their original profiles rather than silently regenerating under v7. Fixed map, benchmark, path/endpoint/rock streams and terrain implementation unchanged. No terrain families, escarpments or terrain-aware trail generation.
- Canopy: at most one candidate per forest cell, stable seed/cell hashes, density-based acceptance, within-cell jitter up to 0.29 logical cells per axis, minimum center spacing 0.5 logical cells. Width 0.78–0.96 of original, narrowed to 0.64–0.76 beside trails; height 0.85–1.10. Trunk radius plus jitter stays inside its logical forest cell; no trees in route/start/SAFE footprints. Initial smaller offsets still looked row-like, so increased jitter and added spacing before final verification. All trees remain instanced and associated with their cell; saved matrices retain variation during burning, charred stumps and reset. Crown overhang is possible; no canopy collision system or added particle/lights.
- Final diagnostics, seeds **0 / 7 / 34 / 2026**: forest **61.42 / 63.03 / 68.14 / 64.40%**; bare clearings **3.15 / 3.17 / 1.62 / 2.52%**; largest four-edge forest patches **3,725 / 5,158 / 6,730 / 1,934 cells**; forest component counts **7 / 17 / 12 / 11**; tree counts **3,926 / 4,183 / 4,547 / 4,233**. Prior values were approximately 24% forest, 17% bare clearings, largest component 142–193 cells and 644–650 trees. These are post-carving forest-class diagnostics, not all-fuel connectivity or visual acceptance. Reproduce with node scripts/inspectForestCoverage.js.
- Automated verification run sequentially: **129/129 tests passed**, followed by **2/2 focused forest tests** with the added representative broad-core assertion. New coverage checks use seeds **0–15,34,2026**, comparing exact terrain/network/rocks/navigation/endpoints, deterministic maps/canopy, trunk bounds, forest/model agreement and broad connected cores. Render test follows a varied tree through standing burning, hot/cool stump state and reset; original matrix restores exactly. Existing 260-seed v6 and 1,029-seed v5 samples, fixed timings, v6 timing fixtures, camera/picking, awareness/loss/count and session/resource regressions remain passing. No test assertion was weakened to carry old fuel outcomes onto v7.
- Production build passed after tests: Vite **8.3.3**, **54 modules**, JS **670.54 kB / 177.03 kB gzip**. Existing warning visible; diff checks passed. No dependencies or benchmark tooling. Heavy jobs did not overlap with one another or active browser review. Reused existing dev/preview servers, no duplicate server started. Browser work used one existing tab, sequentially across preview and development.
- Production preview **http://127.0.0.1:4178/FireFront/**: visually compared seeds **0,7,34,2026** with broad forest masses, varied openings and readable bare trails; inspected closer wheel zoom. Seed **7/(50,49)** selected forest after zoom, ignited and visibly propagated; saw standing foliage give way to charred/ash areas, with active flames still visible. Local run reached **20 evacuated/zero lost, 133.60 s** results. This is an observed browser run, not a human timing or benchmark. A reset-button attempt coincided with completion modal; used Replay same map and verified restored canopy, **20 waiting**, Local/seed retained, placement off, setup unlocked and same closer framing. No claim of a separate reset-during-movement browser pass.
- Inspected preview console clear; reused same tab at development **http://127.0.0.1:5178/FireFront/** and verified seed-7 generation/forest rendering/zoom, 20 waiting and clear console. Existing FPS readout remained active (around 144 in this session) and no sustained stall was observed; this is an ordinary local responsiveness observation, not a performance target claim. Snapshot saved outside repo for review.
- Documentation updated in README, requirements, seeded-environment and **docs/forest-coverage.md** with identities, parameter ranges, diagnostics, limitations and pending checklist. Forest/landscape appearance remains **unaccepted**; no new human passes inferred. Limitations: simple cone assets, some canopy overhang, connected fuel can extend runs, and individual unmodeled forest-floor cells still burn. Ground classification remains authoritative, not tree silhouette boundaries.
- Pending human checklist: (1) seed 0/7/34/2026 broad forest cores, thinner edges/narrow belts, irregular openings and variation; (2) closer pan/orbit/zoom shows irregular trees, readable trails/agents and clear endpoints; (3) select/burn/burnout/cool/reset restores cell-associated tree positions/scales and preserves camera; (4) regeneration/replay and ordinary responsiveness/console. Leave this forest work uncommitted. Terrain families/escarpments/trails-to-terrain fitting, water/buildings/weather remain outside this checkpoint.

## 2026-10-31 — Forest preservation assessment and checkpoint

- User assessment: broader forest coverage is an **acceptable intermediate improvement**, while **overall landscape appearance remains unaccepted**. Scattered rock patches, repetitive grass/vegetation details and missing plateaus/escarpments remain unresolved. The latest forest manual checklist is **not recorded as passed**.
- Reviewed the forest increment and its documentation only: new classification/canopy, versioned profiles, diagnostic script and regression coverage. Save as `feat: broaden procedural forest coverage` before the separately approved terrain-structure work. Existing automated/browser evidence remains as recorded; no additional human timing or scenario inferred. Rock distribution and replacement vegetation/grass assets belong to later dressing. No merge/push/deployment.

## 2026-10-31 — Terrain structure checkpoint (uncommitted review)

- Forest preservation commit: **b96d971 — feat: broaden procedural forest coverage**. Recorded the user's acceptable-intermediate assessment, overall unaccepted appearance, scattered rock patches/repetitive vegetation and previously missing plateaus/escarpments. **Latest forest checklist is not claimed passed.** Stayed on feature/terrain-elevation and preserved older branches/tags; no merge/push/deployment.
- Added **terrain-structure-v3** independently from unchanged forest-environment-v7. Seeded lowland/plateau-country/ridge-valley families have distinct hill/valley/plateau proportions. Feature centers can reach corners/boundaries and shapes can be clipped. Localized terraced plateaus have true broad top/shelf regions in the continuous heightfield and finite risers; ordinary hills remain smooth. No vertical cliffs, overhangs, stacked surfaces, external terrain tools/dependencies or asset replacement. Full parameters/conventions/examples: docs/terrain.md.
- Kept every current forest/fuel/physical-walkability cell, canopy metadata, endpoint/spawn and trail/navigation field **exactly equal** to the forest baseline. Existing 20-degree whole-navigation-footprint protection still covers every spawn/junction/bypass. Off-policy finite slopes cap at **55 degrees**, relief at **9 world units**. Local fitting uses existing shared corners/NW–SE triangles and does not remove a route. At most **12 terrain-only candidates**, keeping family and horizontal layout fixed. Separate bounded plateau placement avoids one feature swallowing another. Final quality checks require **every** declared plateau to retain 40 top cells plus riser evidence; terraced plateaus also require 15 shelf cells. Recompute stored evidence from actual final geometry/height offset. No erased plateau is labeled success or replaced by a whole-map flat fallback; exhausted candidates retain the installed map and report failure.
- Historical path: createGeneratedMapV7Baseline explicitly retains b96d971's landforms-v2 terrain for forest integration/timing comparisons; v6/V5 and flat fixed fixture remain unchanged. Normal creation uses current V3 only for current v7; no historical snapshots relabeled. Forest coverage is unchanged in this checkpoint, so simulation results remain governed by the same cells/rules. No agent speed, A*, awareness, fire timing/adjacency, hazard/loss, endpoint or population changes.
- Rendering: steep V3 faces blend earth above **28 degrees**, gray rock above **40 degrees**, with up to 85% surface tint. No extra overlapping sheet or top cap. Loose boulder models and obstacle classifications are separate and unchanged. Surface finish may cover ignitable vegetation; visible map note states that rock/earth finish may still contain fuel. Burning/hot/cool state colors override the finish, and reset restores it. Tests retain exact fuel colors on unexposed faces and add explicit exposed-fuel/surface-only checks, rather than treating visual rock as nonfuel. Camera minimum distance gains relief-dependent clearance at the lowest allowed angle; old flat-map controls remain unchanged.
- Automated verification: **132/132 tests passed**, then **21/21 focused terrain/camera/session tests passed** after adding independent quality recomputation and preserving original UTF-8 UI labels. New tests cover **seeds 0–63, 2026 and 4294967295 (66)** for exact v7 horizontal preservation, finite heights, repeatability, family variety, feature survival, local slope compliance and boundary features; real terrain geometry/sample alignment, elevated picking, surface/fuel separation, fire override and reset finish. Existing fixed **60.80/47.35 s**, historical v5/v6/terrain/forest tests, all-spawn connectivity, fire/awareness/loss/count, camera and real scene/resource cleanup regressions pass. New plateau generation never changes the validated navigation graph. No new benchmark capture.
- Bounded sample **0–63**: all generated; **23 lowland / 19 plateau-country / 22 ridge-valley**, maximum selected terrain attempt **2** (zero-based). Early quality checks exposed overlapping/clipped plateaus that failed shelf/top criteria; adjusted bounded plateau placement rather than weakening those assertions or removing trails. Sample evidence is not proof over all uint32 seeds; the 12-attempt failure path remains explicit. No whole-map flattening was used to force acceptance.
- Representative actual geometry: seed **0 plateau-country**, relief **6.75**, north-edge terraced top near grid **(81,0)** plus interior plateau; main feature **111 top / 70 shelf / 551 riser** qualifying cells. Seed **2026 plateau-country**, relief **5.85**, clipped southeast corner plus interior plateau; main **46/41/212**. Seed **7 lowland**, relief **1.13**; seed **34 lowland**, **1.03**. Seed **1 ridge-valley**, relief **3.91**, eastern edge terrace and broader hill/low-ground mix. These counts verify existence, not visual acceptance.
- Production build passed: Vite **8.3.3**, **55 modules**, JS **674.29 kB / 178.43 kB gzip**; existing warning visible. Diff checks passed. Tests/build/browser review ran as sequential jobs, using existing dev/preview servers and a single browser tab. No duplicate server/session or benchmark tooling was added.
- Visual review: real production overview on seed 0, then low-oblique views of **0,2026,7,1** in a temporary rendering harness using current createMapView/lights/data. Seed 0 showed an exposed edge plateau with a visible intermediate shelf; reversed view of 2026 showed its clipped corner top; 7 contrasted with flatter terrain and 1 showed ridge/low-ground proportions. Dense preserved forest hides portions of some plateau tops. Harness was removed before handoff; low-angle screenshots saved outside repo. This is a rendering inspection, not a new product camera control or human pass. Seed 34's lowland family was also inspected in ordinary generation/regression evidence, not claimed as an additional low-angle browser view.
- Production interaction **http://127.0.0.1:4178/FireFront/**: seed 0 selected fuel **(61,52)** after wheel zoom; ignition/start produced visible fire and 20 moving agents. Later selected cell reached burned-cool with ash/charred trees and active fire elsewhere. Reset during activity restored **20 waiting**, all other counts zero, Local/seed retained, controls unlocked, trees and surface finish restored with the same closer camera framing. R and subsequent generation of seed 2026 worked. Inspected console clear; no full evacuation completion or new timing claimed for this run. Development **http://127.0.0.1:5178/FireFront/** ordinary entry/seed-0 generation/overview also checked with clear console using the same tab. FPS readout remained responsive (around 130–144 during viewed spread; about 92 immediately around reset), with no performance benchmark or target claim.
- Limitations/remaining feedback: some preserved routes soften risers and force less-natural approaches; terrain-aware trail construction is the following separately bounded checkpoint, not implemented. Dense forest can obscure broad tops; clipped corner tops are smaller. This finite heightfield does not match concept-image cliff detail. Scattered loose rocks and repetitive grass/vegetation remain unchanged for dressing. The latest forest assessment remains intermediate, and **overall landscape/new terrain-structure appearance is still unaccepted**.
- Pending manual checklist: (1) compare 0/2026 plateaus/shelves/finite rock faces with flatter 7/34 and ridge-valley 1 at overview/low orbit; (2) verify gradual trail approaches, readable markers/agents and surface-only rock semantics; (3) fuel picking after navigation, fire/hot/cool appearance and reset/camera preservation; (4) regenerate families and check camera limits, ordinary responsiveness and consoles. New structure changes remain uncommitted. No terrain-aware trails, asset replacement, water/buildings/weather, merge/push/deploy or next feature.

## 2026-10-31 — Terrain structure preservation

- User feedback: plateau/tabletop shapes are an improvement, but overall visual style remains unaccepted. The latest terrain-structure manual checklist has not been confirmed and is not recorded as passed.
- Reviewed the terrain-structure-v3 implementation, surface-only rendering changes, historical profiles, tests and documentation. Existing verification remains 132/132 full tests, 21/21 focused tests, production build and diff checks; no new manual results inferred. Checkpoint before the separately approved terrain-aware trail increment: `feat: add varied terrain families and plateau structures`.


## 2026-10-31 — Terrain-aware trails (uncommitted review)

- Preserved terrain structure in **2d3d258 — feat: add varied terrain families and plateau structures**. User says plateau/tabletop shapes are an improvement; overall visual style remains unaccepted. Latest structure checklist is not claimed passed.
- New forest-environment-v8 / terrain-routed-v4 builds terrain before the final trail network. Shared full-face/half-edge 20-degree checks select suitable connected corridors and complete spawn footprints. Endpoints adapt to suitable ground. Construction routing favors short gradual approaches and limits turns/proximity, with the existing branching graph and bounded useful loops; final local-reconnection thinning preserves bypasses and exact traces.
- Deliberately uses zero grading rather than flattening a plateau to force access. Raised regions may remain unserved; terrain/network retries are bounded. Forest and rock random streams stay unchanged; final no-fuel trail/endpoint carving removes obsolete fuel/rock/canopy metadata. Outside carved cells, classifications remain exact. Simulation, awareness, speed, loss and historical fixed-map rules/timings remain unchanged. Explicit v7/V3, v7/V2, v6 and v5 profiles retain historical evidence; current coordinates/timings change.
- Actual checks and browser review follow. No new human passes or benchmark claim. Dressing (scattered loose rocks and repetitive grass/tree assets) follows this checkpoint; no asset replacement, water/buildings/weather or slope effects implemented.

- Verification run sequentially: **135/135 full-suite tests passed**, then **14/14 focused terrain/network/session tests** after the browser-driven corridor-shape refinement, followed by **3/3 final focused tests** for the 66-seed sample, shared slope rule and flat-ground dogleg regression. A new fourth terrain-trail test was added after the full run; it passed in that final focused run, rather than claiming a fresh full 136-test run. Historical fixed timings **60.80/47.35 s**, V5 bypass/timing, V6 timing, V7/V2/V3 preservation, fire/awareness/loss, reset and resource ownership regressions remain passing. A preliminary test incorrectly assumed one of the four headline START positions must move; corrected it to check relocation across the broader sample, not weaken footprint safety.
- Current sample **0–63, 2026, 4294967295**: all 66 generated deterministically with valid full navigation connectivity, every spawn reachable, complete-face/edge slope safety, genuine loop alternatives after thinning, feature integrity and no obsolete carved-cell properties. For 0/7/34/2026, heights exactly reproduce the terrain-first surface independently of trail routing; outside carved cells, forest/rock classifications exactly reproduce their original independent streams. Sample coverage is not proof for all uint32 seeds; bounded failure retains the installed environment.
- Representative final diagnostics (seed: nodes / loops / carved trail cells / maximum permitted face slope): **0: 16 / 1 / 384 / 19.63°; 7: 15 / 1 / 396 / 2.36°; 34: 16 / 1 / 426 / 4.19°; 2026: 16 / 1 / 379 / 15.78°**. All four selected environment attempt zero / first terrain batch after refinement. Zero grading preserves terrain exactly; some plateau tops have no accessible approach and stay off the network. Existing maximum 1.8× connection detours, graph spacing/coverage and carving limits still apply.
- Automated scenario traces, same unchanged settings, **120 simulated-second bound**, each replayed deterministically with counts conserved: seed **0/(46,9)** Global and Local both **20 evacuated, zero lost at 84.70 s**; **34/(14,28)** both **20 evacuated, zero lost at 119.35 s**; **7/(83,65)** and **2026/(76,73)** both models still **20 evacuating, zero evacuated/lost at 120 s**. No completion claimed for unfinished traces. These replace no historical timings and are not human exact-time validation or promises for other ignitions.
- Final production build passed: Vite **8.3.3**, **57 modules**, JS **678.24 kB / 179.89 kB gzip**. Existing bundle warning remains visible and unchanged in policy. Diff checks passed. No dependencies, benchmark tooling/captures, duplicate server or overlapping heavy jobs.
- Browser review reused the existing tab/servers. Production **http://127.0.0.1:4178/FireFront/** generated and visually inspected **0,7,34,2026** at overview/closer zoom. Seed 0 elevated picking selected **(54,53)** and then **(50,70)**; visible bare-trail rejection retained selection. Starting at (50,70) locked setup, showed burning and **20 evacuating**; selected cell later reached burned-cool. Reset during activity restored **20 waiting**, unlocked setup, cleared selection, restored terrain/canopy and retained the closer camera. No browser completion/timing claimed for this run; console inspected clear.
- Low-oblique development rendering review used a temporary page importing the actual current map factory/createMapView and the normal scene lights; inspected all four representative seeds and reversed angle for 2026. Observed intact plateau tops/risers and lower/gradual trail corridors, without carving trails across steep faces. This was a rendering harness, not a shipped camera feature. Corrected an initial harness-only import error, then removed the temporary page. Saved review screenshots outside the repository. Dense canopy and low-poly grid turns remain visible limitations, not visual acceptance.
- Final development **http://127.0.0.1:5178/FireFront/**: normal entry/Skip, seed-0 generation, elevated fuel picking **(54,53)**, bare-trail rejection, Start fire/20 evacuating, reset/20 waiting, preserved closer camera and camera-only R checked; console clear. Narrow 390×560 check retained a 349×259.8 CSS-pixel canvas and stacked/scrolled controls; viewport override restored. Ordinary displayed FPS remained responsive around 143–144 in viewed interactions; this is not a benchmark or performance-target claim. Physical pan/orbit and human terrain/trail appearance acceptance remain pending.
- Pending human checklist: (1) compare 0/7/34/2026 at overview and low orbit: narrow branching trails should follow gentle ground without slicing through plateau risers; inspect START/SAFE and all 20 waiting agents; (2) zoom/pan/orbit, select fuel, reject brown trails and verify markers follow the visible surface; (3) run seed 0, optionally ignition (46,9), watch evacuation (automated example approximately 85 simulation seconds), reset mid-run and confirm 20 waiting/camera preserved; (4) regenerate another seed, use R, inspect console and ordinary responsiveness. Overall visual style remains unaccepted. Dressing/assets (scattered rocks, repetitive vegetation) are the following separately approved checkpoint; no water/buildings/weather or slope-based simulation implemented. Stay on feature/terrain-elevation, leave v8 changes uncommitted; no merge/push/deploy.

## 2026-11-04 — Terrain-aware trails WIP preservation

- Preserved the complete terrain-aware trail implementation before the separately authorized terrain/art prototype. Recorded automated evidence remains 135/135 full tests plus subsequent 14/14 and 3/3 focused checks, production build and diff checks passed. Development/preview smoke checks were recorded separately; restarting both servers and rebuilding on November 4 did not change source behavior.
- This is explicitly a **WIP checkpoint**, not accepted completion: human terrain-aware trail validation and overall landscape appearance acceptance remain pending. No latest manual checklist is marked passed. Prototype work will use a separate branch; the normal application remains available for comparison. No merge/push/deployment.

## 2026-11-04 — Bounded terrain/art prototype (uncommitted)

- Reviewed and preserved only the terrain-aware trail increment in **65e1fce — wip: preserve terrain-aware trails pending human validation**. Existing automated evidence passed; human trail validation and overall appearance remain pending. New isolated work is on **codex/terrain-art-prototype**, from that checkpoint; feature/terrain-elevation remains at the WIP for comparison. No merge/push/deploy.
- Added a separate terrain-art.html entry and src/prototype modules, leaving normal application/generator/rendering/simulation source unchanged. Vite builds both HTML entries while preserving base path/build metadata. Three small 64×64, 0.5-unit specimens expose two deterministic seeds each: rolling woodland/valley/flat clearing; rotated irregular polygon plateau with a continuous ramp and finite rocky sides; asymmetric ribbed ridge with varying crest heights, saddles and lower dry channel. Old gentle-hills-only restrictions are superseded for this prototype, not silently applied to production rules.
- Original reusable modular art replaces the normal cones/grass blocks on the study page: branched trunks and faceted canopy clusters, layered bough clusters, blade grass, irregular low boulders and slope-driven earth/rock treatment. Instances retain cell/height association. Sparse stones favor foot/upper rock regions after visual review found too many scattered across the ridge. All actual trails/edges validate at 20 degrees; steep cells are blocked, exposed rock is nonfuel in the prototype and the optional physical-traversal overlay agrees. No fire/agent integration or production reclassification.
- Gaea 2.3.1.0 found through its Desktop shortcut. Desktop automation failed to obtain a ready window-opened handler; follow-up inventory had no Gaea window. Build Swarm help worked outside the sandbox. A copied bundled Mesa example at 512 resolution and dedicated ignored output path was attempted twice (second verbose); both ended after opening/migration warnings with exit zero and **no export files**. Actual log stops at Erosion2/TextureBase migration warnings. Root cause unresolved; do not infer license failure, successful GUI control, completed export or imported terrain. Inspected its installed thumbnail as reference only. No external example/thumbnail is shipped. THREE.Terrain was evaluated for generation/material/scattering helpers; existing height sampling and original modular geometry are smaller here. No dependencies installed. Source/license/tool records: docs/terrain-art-sources.md.
- Verification and final browser results follow after completion. No new manual passes or benchmark claim. Terrain/art style remains unaccepted; water, bridges, waterfalls, buildings and weather remain outside scope. Original artwork and shaping functions are reuse candidates, not adopted production changes. Prototype has no fire/charring/loss bindings and has not been validated at full 104×104 scale.

- Final automated verification: **139/139 tests passed**, run with node --test --test-concurrency=1; no overlapping test/build/browser jobs. Includes three new prototype tests over all six combinations: repeatability/seed differences/finite terrain, all-trail four-edge connectivity and shared 20-degree safety, blocked steep cells and explicit fuel classes, every rendered ground vertex versus authoritative samples, ground-only picking with page offsets, deterministic classified decoration placement, and exact once-only geometry/material disposal across replacement. Existing fixed-map timings, historical profiles/bypasses, Global/Local, loss/count, reset, camera and session regressions all passed. No benchmark capture.
- Production build passed with **63 modules**, separate normal/prototype entries and preserved /FireFront/ base/build metadata. Prototype entry JS **13.80 kB / 6.41 kB gzip** plus the shared Three.js/terrain chunk; normal and prototype share existing dependencies. Existing bundle warning remains visible. Diff checks passed. Only prototype modules/HTML/tests, build entry configuration and related docs are pending; normal src/app, src/world, src/rendering, src/agents and src/simulation source have no prototype diff.
- Final six-example diagnostics (study/seed: relief, trees, loose rocks, trail cells, maximum trail face slope): woodland/7 **2.59, 247, 0, 87, 18.63°**; woodland/2026 **2.21, 246, 0, 87, 19.95°**; plateau/7 **3.62, 220, 23, 50, 19.06°**; plateau/2026 **3.32, 210, 14, 49, 18.44°**; ridge/7 **7.08, 143, 39, 55, 12.92°**; ridge/2026 **7.07, 155, 41, 55, 11.02°**. Units are world units. Plateau trail rises **3.44/3.18 units** on a real continuous approach. These are integrity diagnostics, not visual acceptance or performance evidence. Gentle woodland naturally has no exposed rock cells; the same rock artwork/treatment is used where the other studies expose stone.
- Actual browser checks reused one active tab across development **http://127.0.0.1:5178/FireFront/terrain-art.html** and rebuilt preview **http://127.0.0.1:4178/FireFront/terrain-art.html**. Visually inspected all three studies with both seeds at overview and close oblique views; final ridge has differing crest heights/saddles and ribs rather than a constant-height embankment. Overview now fits specimen bounds, including trees/base; close-up exposes trail/forest/face details. Seed/study replacement, overlay toggling, R and clicking were exercised. Development plateau seed 2026 cell **(46,33), 69.3°** reported rock/blocked; production seed 7 cell **(48,29), 75.2°** reported rock/blocked, while ramp grass **(37,41), 19.4°** reported physically walkable. UI-originated actions did not inspect the canvas; picker uses its current page rectangle after scrolling.
- Resolved an initial Three.js warning: installed release removed PCFSoftShadowMap, so use supported PCFShadowMap. Earlier warning entries remained in the tab history; no new warnings/errors appeared during final production prototype/comparison checks. Normal comparison link opened entry/Skip and generated seed 0 as **forest-environment-v8, 104×104, 20 waiting**, confirming the normal application remains available. This is a smoke check, not another full browser evacuation or benchmark.
- Narrow production check at **390×740**: controls stack, page scrolls, canvas about **345.6×405.4 CSS pixels**, no horizontal document overflow; restored the viewport override. Saved original screenshots outside the repository for visual review. No duplicate active browser session or server started. Existing FireFront dev/preview servers were reused.
- Reuse candidates and limitations are in docs/terrain-art-prototype.md. Original asset constructors, polygon/ramp shaping, asymmetric ridge profiles and material/placement rules can be considered later; nothing is adopted into production. These six partly authored seeded recipes do not establish general 104×104 generation diversity, full-scale rendering performance, fire/charring integration or concept-image parity. No human prototype checklist has been reported passed. Human art/landform judgment and physical camera gestures remain pending. Keep all prototype changes uncommitted on codex/terrain-art-prototype; main remains 5a183e9 and feature/terrain-elevation preserves WIP 65e1fce. No merge/push/deployment.

## 2026-11-04 — Art-direction study validation and checkpoint

- User reports comparing all three studies with both seeds and confirming controls/layout. **Low-poly art direction is approved**, while final terrain variety and surface detail are not approved. Traversal validation remains unresolved because the overlay was unclear; no traversal pass is inferred from earlier automated checks or clicks.
- Reviewed the isolated prototype, shared build entry and related tests/docs. Existing automated evidence remains 139/139 sequential tests, production build and diff checks passed. Save as `feat: add terrain art direction studies` before the separately approved natural-variety and traversal-scan refinement. Normal application and terrain-aware trail WIP at 65e1fce remain preserved; no merge/push/deployment.

## 2026-11-04 — Composable terrain variety and traversal scan (uncommitted)

- Preserved the original prototype in **a894d9b — feat: add terrain art direction studies**, on codex/terrain-art-prototype. User compared three studies with both seeds and confirmed controls/layout, approving low-poly art direction only. Final terrain variety/surface detail remain unaccepted; old-overlay traversal validation remains unresolved. Main stays 5a183e9 and terrain-aware WIP stays 65e1fce.
- New isolated **terrain-art-variety-v2 / landform-composition-v2** composes reusable broad anisotropic hills, wandering asymmetric ridges, irregular polygon tablelands, optional directional approaches/independent side shelves, basins, flatter blends and winding dry trunks/tributaries with unequal banks. Interior/edge/corner positions, outlines, relief and selection vary. Gentle/mixed/rugged are probability biases; no requirement that each composition contain every feature. The gallery exposes **12 combinations: 7, 34, 2026, 913 × three biases**, retaining one scene/loop at a time. Factory supports other normalized seeds with bounded retries. Original six-study factory/tests are explicit historical coverage, not silently regenerated.
- Baseline original artwork, surface materials and normal production source/dependencies remain unchanged. Prototype terrain-first demonstration trails use existing full-face/edge 20-degree validation; raised tops need not all be served. Surface classifications remain explicit prototype-only choices. Normal fire, agents, awareness, timing, maps and full-scale generator are not modified or benchmarked.
- Replaced old tint overlay with **T / Scan terrain**: pale dot for suitable physical terrain below 16 degrees, amber triangle for suitable 16–20-degree terrain, red X for physical blockers. Click reports measured slope, physical reason and separate Path-first access. Red is nonlethal; off-policy alone is not a red physical blocker. 1,024 sampled-cell glyphs follow the actual surface; only diagnostic glyphs bypass decorative occlusion to remain legible through crowns. Four batches dispose with replacement. Hold six seconds/fade 1.5 seconds; reduced motion is static until removal. No extra timer/render loop, health or agent mechanics.
- NPS landform/mesa/fluvial references and USGS elevation-product guidance supplement the user brief; sources and limitations are recorded in docs/terrain-art-prototype.md and docs/terrain-art-sources.md. No data/assets imported and no erosion/hydrology calibration claimed. One subsequent Gaea GUI launch succeeded: 2.3.1 Community Welcome and blank Untitled editor accessible. No export/build/settings/license action attempted; prior CLI no-export issue remains unresolved. Welcome closed, but requests to close the blank editor did not remove its window; user can close Gaea — Untitled with its top-right X if still open. No duplicate launch or competing dependency/toolchain installed.
- Development visual review covered all 12 overviews plus representative close-ups. Examples: mixed/34 broken raised areas and tributary cut; rugged/7 high divided tableland/ridge terrain; rugged/34 forested crest with asymmetric exposed flank; rugged/913 ridge/basin without forced channel. Gentler examples include broad folds/flatter woodland; not all contain cuts. Final gallery relief spans approximately 2.09–8.95 world units. Declared shelves can merge or be partly buried and canopy can obscure tops; metadata counts do not prove separate visible features. Finite heightfields still cannot represent true vertical discontinuities/overhangs. Surface detail and 104×104 adoption/fire bindings remain later work, not completed by this prototype.
- Automated results, final production/browser checks and remaining manual review follow below. No new human validation is inferred; terrain variety and scan clarity remain pending acceptance. Heavy checks run sequentially with existing servers and one browser tab reused; no new benchmark tooling/capture, merge, push or deployment.

- Final checks: **144/144 tests passed** with `node --test --test-concurrency=1` (161.7 seconds), including five new variety/scan tests and the three preserved six-study tests. New checks cover repeatable plans/heights across 12 combinations and additional seeds, composition/relief variation, all-trail slope/connectivity, every shared rendered vertex versus sampling, offset ground picking, slope/physical/policy distinctions, conforming scan geometry, nonmutation, exactly-once disposal, fade/restart and static reduced motion. Existing fixed-map timings, generated/historical bypasses, Global/Local, count/loss/reset, camera/session and cleanup regressions pass. Automated results do not establish visual acceptance.
- Final production build passed: Vite 8.3.3, **66 modules**, both /FireFront/ entries; prototype entry **20.58 kB / 9.28 kB gzip** plus shared existing code. No dependencies/quality limits altered. Diff check passed; normal application/world/rendering/agent/simulation source and original artwork have no refinement diff. Existing bundle-warning policy remains unchanged.
- Reused development/production servers and one tab. Development reviewed all 12 overviews plus mixed/34 and rugged/34 close-ups, with other representative detail checks; composition changes retain one canvas. Rebuilt production exercised all 12 gallery replacements, Overview/Close-up/R, T scan and natural completion of the 7.5-second display. Surface glyphs and outlines remain visible through decorative crowns. After page scrolling, production mixed/34 inspected **(15,58): rock, 82.1°, steep-blocked**; **(7,56): grass, 1.7°, physically walkable but off-policy**; **(19,56): forest, 4.2°, forest-blocked despite gentle slope**. These verify independent physical/policy reasons, not agent traversal demonstration. Near-limit triangles and reduced-motion timing have automated coverage; physical scan clarity/reduced-motion human review is pending.
- Production narrow **390×740** stacked the controls, collapsed/expanded the gallery and selected another example, with about **345.6×405.4 CSS-pixel canvas** and no horizontal overflow; viewport override restored. Normal comparison opened entry/Skip and generated **seed 1432779959, forest-environment-v8, 104×104, 20 waiting**. No new normal-app evacuation or performance run was claimed. Production console warning/error checks were clear. Saved overview/detail/scan screenshots outside the repository. No new user passes inferred.
- Pending human checklist: compare the 12 compositions at overview/close range, especially gentle/7, mixed/34, rugged/7 and rugged/913; judge variety and flat-to-riser/cut transitions; inspect T scan dots/triangles/X and separate policy reasons; try physical camera gestures, R, repeat switching/narrow scrolling and normal comparison. Surface detail, clipped/merged shelves, canopy occlusion and finite heightfield limitations remain documented. Keep refinement uncommitted on codex/terrain-art-prototype at a894d9b; no merge/push/deploy.

## 2026-11-04 — Focused Gaea GUI export comparison (uncommitted)

- Verified codex/terrain-art-prototype at a894d9b and preserved every pending variety/scan change. No existing Gaea window was present, so launched one instance. GUI examples loaded **Sandstone Butte** successfully; saved a separate ignored local trial project rather than editing installed examples. Built-in graph: Plates → RadialGradient → GraphicEQ → Crumble → Sandstone → SatMap. Selected Sandstone height and Layers ports as PNG16; used full settings to replace the example's unsupported 2048 build definition with 512. No prior Mesa/CLI migration loop repeated. The one actual GUI-initiated build delegated normally to Build Swarm and reported **Success, 512×512, six nodes, 4.643 seconds**.
- **Real output verified** by decoding both grayscale PNG16 files: height Sandstone_Out.png **319,561 bytes, range 0–21,766**; Sandstone_Layers.png **259,165 bytes, range 0–29,256**, each 512-square and nonconstant. Project, raw PNGs and machine-specific build reports stay in ignored logs/gaea-gui-trial. Derived plain data contains source hashes and no local machine paths. Installed edition **2.3.1.0 Community**; no activation, license acceptance or purchase automated.
- Added one isolated Gaea comparison button and `terrain-art.html?study=gaea`. Existing 12 studies remain available unchanged; original artwork/material baseline is reused. Shared terrain sampler, geometry, ground picker and resource lifecycle accept **128×128 comparison cells / 129×129 corners**, 0.25 world-unit cells over the same 32-unit specimen width. Bilinear PNG16 data conversion preserves source declared 5000 m width / 2500 m nominal height aspect: `raw/65535 × 16`, actual heights **0.008476–5.302378**. No observed-range stretch. Layer mask modulates only imported rock finish; no gameplay data inferred. No trail is routed on this authored comparison, so Path-first permissions are explicitly absent. Normal app/generator/simulation source, dependencies and the 64-cell studies are unchanged.
- Offline converter scripts/convertGaeaTrial.py uses existing Python/Pillow only when reconverting actual outputs; regular npm build/run uses the included plain data and needs neither Gaea nor Python. Full provenance, units/orientation, official usage references and restrictions: docs/gaea-trial.md. Community software/assets are non-commercial; bundled source is not claimed as original unrestricted FireFront art. Attribution retained visibly. Interactive terrain-product/retail/AI restrictions require deliberate review before any future use outside this local educational evaluation. No Gaea binary or bundled source graph is redistributed by the app.
- Verification: **10/10 focused tests passed sequentially** (two new export integration tests plus eight existing variety/historical prototype tests); no full simulation suite or benchmark repeated for this isolated change. An initial picker assertion hit an exact cell boundary; corrected the fixture to project an interior ground point, then all checks passed. New checks cover metadata/ranges/scaling, deterministic clones/finite data, mask separation, 128-cell geometry/sampling/dressing, offset picking, 1,024-marker scan and resource disposal. Production build passed: **68 modules**, imported-data prototype entry **251.47 kB / 102.91 kB gzip**, existing shared dependencies. Diff check passed; existing warning policy preserved.
- Reused existing servers and one browser tab. Development/production inspected imported overview and close-up: broken butte top, finite stratified exposed sides, incised lower cuts and surrounding lower ground. T scan and offset picking after scrolling worked; production **(84,85), rock, 62.6°** reported actual steep blocking and separate off-policy status. Switched to mixed/34 and back, R restored overview, console warning/error checks clear. Saved comparison screenshot outside repo. No new human visual/control acceptance or full-scale performance inferred.
- Gaea improves finer edge/strata/cut structure in this specimen, but downsampling, finite triangles, cell finish and canopy hide/soften details. This is an **offline authored/exported** example, not a browser seeded-generation pipeline. Gaea node seeds can support future offline rebuild variants, but new-seed export batches and full-map gameplay integration were not demonstrated. No trial feature adopted into normal maps, fire or evacuation. All work remains uncommitted on the same branch; no merge/push/deploy.

## 2026-11-08 — Expanded studies preservation checkpoint

- User gives a positive assessment of both the procedural landscape studies and the Gaea landform. Final surface-detail acceptance and scan validation remain pending; no additional functional checklist passes inferred. Preserve all Gaea source/scale/export evidence and Community/EULA restrictions.
- Reviewed the composition/scan refinement and isolated export comparison, tests and docs. Existing evidence is 144/144 sequential full tests before the isolated Gaea trial, followed by 10/10 focused prototype/import tests and build/diff checks. Normal simulation source/dependencies remain unchanged. Checkpoint these changes as `feat: expand terrain studies and add Gaea comparison` before the separately bounded mesh/material/scan refinement. No merge/push/deployment.

## 2026-11-08 — Mesh detail, coherent materials and scan clarity (uncommitted)

- Preserved existing work at **38a6046 — feat: expand terrain studies and add Gaea comparison**. User assesses both procedural landscapes and Gaea positively; surface-detail acceptance and scan validation remain pending. Gaea provenance, source hashes/scale and Community/EULA restrictions retained. No branch switch, merge/push/deploy or new Gaea authoring.
- Added matched-camera 129/257 Gaea surface comparison sampled from the original 512 PNG16. Both retain 32-unit width and 0.008476–5.302378 comparison range (two fine extrema clipped), exact common coarse corners and 128-square logical cells. Separate displaySurface drives rendering/picking/object y/scan/outline geometry; coarse traversal and fuel data do not change. Fine slope within the selected coarse footprint is reported separately. New tests caught and corrected fine height affecting rock-selection random consumption: all x/z placements/species/scale/rotation now remain exact between modes. No normal simulation-grid, agent/fire/hazard/awareness change.
- Added original deterministic meadow/dirt/gravel/weathered-rock textures, world-space blending and warm earth/stone variation; slope/material blends are smoothed without smoothing away actual cuts/facets. Cutaways use depth-relative soil/subsoil/bedrock bands with subtle texture irregularity. Materials are reusable across procedural/Gaea; no downloaded assets, new dependency, random fossil, extra grass/model or geometry recipe. Logical classifications and procedural heights/layouts are untouched; finish is not an exact fuel boundary visualization.
- Scan diagnosis: stride-two coverage missed **85/122 Rugged/913** and **90/112 Mixed/34** trail cells. Full trail inclusion plus sparse background now gives **1063/1047** glyphs. X denotes a blocked logical cell; decorative canopy offsets/gaps are not blockers. No sampled-position mismatch found. Current scan uses actual ground depth to occlude intervening terrain while showing glyphs through decoration, with normal model depth retained; one additional ground-only depth draw while active, same animation loop, at most eight glyph batches. Trail dots larger; Gaea glyphs sized to its cell scale. Clicked surface-following amber boundaries expose the selected footprint and independent slope/blocker/policy reasons, with disposal on change/replacement.
- Final sequential checks: **14/14 focused tests pass**, including four new mesh/scan/material tests plus historical/composition/import coverage. Validated exact range/shared corners, detail beyond coarse interpolation, unchanged map and horizontal dressing, displayed placement/geometry, oblique offset picking, outlines, reported-seed trails/classification and geometry/material/texture disposal. Production build **71 modules**, prototype entry **831.30 kB / 344.74 kB gzip**; diff checks pass. Existing warning remains visible; no full-suite/benchmark repeat or performance-target claim.
- Actual browser checks reused the existing dev/preview servers and one tab. Both resolutions inspected at matched close-up and overview; fine resolves smaller notches/facets but has modest overview benefit. Ground triangles **32768 → 131072** and ground attribute arrays **3,932,160 → 15,728,640 bytes** (four times; excludes picker/objects/driver overhead). Recommendation: **129 default, 257 optional close-inspection comparison**. Switching/zoom/scan remained usable locally; no measured FPS claim. Included fine data increases prototype loading cost; normal application source is unchanged.
- Development/production visually checked coherent rock/cutaway/floor finish, Mixed/34 and Rugged/913 scans, selection after scrolling and R. Production trail **Mixed/34 (15,13), 14.7°** reported permitted/walkable; **(24,23), grass 3.1°** reported walkable but off-policy. Fine Gaea **(89,80)** reported **51.8° coarse / 60.9° displayed**, blocked/off-policy with amber boundary. Three repeated procedural/Gaea/resolution cycles retained one canvas; both consoles clear. Narrow **390×740** kept approximately 345-pixel canvas/no horizontal overflow; override restored. Saved matched screenshots outside repository. Physical/reduced-motion and final scan/material appearance validation remain pending, not passed.
- Details, costs, honest limitations and human checklist: docs/terrain-detail-comparison.md. Same branch at 38a6046; leave this refinement uncommitted. No full-map adoption, simulation integration, water/buildings/new landforms/assets, merge/push/deployment.

## 2026-11-08 — Detail refinement feedback and checkpoint

- User reports higher mesh resolution offers modest improvement; retain **129×129 as default**. Trail scan coverage improved. Materials remain **visually unaccepted** because detail looks uniformly mottled. No complete manual checklist pass is claimed, and no material change is authorized in the following slope trial.
- Reviewed the isolated mesh/material/scan implementation and documentation. Recorded evidence remains 14/14 focused tests, production build/diff and actual browser checks; normal simulation source/dependencies remain unchanged. Preserve as `feat: refine terrain surfaces mesh comparison and scan coverage` before the prototype-only illustrative slope trial. Gaea provenance/restrictions and historical evidence remain intact; no merge/push/deploy.

## 2026-11-08 — Prototype-only 50° slope trial (uncommitted)

- Saved preceding refinements in **98b1bec — feat: refine terrain surfaces mesh comparison and scan coverage** on codex/terrain-art-prototype. User says finer mesh has modest benefit (129 default), trail scan coverage improved, and uniformly mottled materials remain visually unaccepted. No complete manual checklist pass inferred; materials are unchanged in this trial.
- Prototype maximum capability is **50°**, with pale dots at **0–20°**, triangles **above 20° through 50°** only when physically clear, and nonlethal X for **above 50° or another blocker**. Independent prototype full-face cell, half-edge, Path-first and flood-fill checks drive real eligibility and final route validation. Static base walkability is separated from slope eligibility; forest/rock blockers remain. Existing gentle-route construction/guard stays at 20° to preserve every terrain/trail layout; normal production rules stay untouched.
- Preserved all 12 layouts, classifications/fuel and random streams, both Gaea surfaces and sampler/outline behavior, and exact horizontal art placement. Important limitation: procedural >28° and Gaea >20° ground is already rock-classified and stays blocked. Raising capability does not silently reclassify those surfaces or provide new off-path/forest navigation. Fine-face slope remains separately reported from coarse traversal. No movement integration/speed/stamina/climbing/loss or fire changes.
- **17/17 focused tests pass**, run sequentially: inclusive 20/50 boundary fixtures and just-above rejection; 35° clear-ground edge/connectivity succeeds; forest/rock/explicit blockers and Path-first separation; no jumps; production constant stays20; unchanged generation/placement; existing historical/mesh/picking/outline/disposal checks. Updated obsolete band expectations to the approved trial behavior. Build passed: Vite8.3.3,72 modules, prototype **833.30 kB /345.61 kB gzip**; diff checks pass, warning policy unchanged. No full-suite/benchmark repeat.
- Production browser checked Rugged/913 and Mixed/34 scan/legend, clicked **Rugged/913 (23,22) grass14.4° gentle**, **(13,28) grass21.6° steep-permitted**, **(9,26) rock37.5° slope-permitted but physically blocked**, all independently off-policy. Fine Gaea **(88,80), coarse31.5°/fine34.8°**, correctly rock-blocked; selected boundary and return to129 checked. Console clear; original materials/geometry visible unchanged. Reused one tab/server; screenshot saved outside repo. These are automated/browser observations, not user passes.
- Trial semantics, limitations and short human checklist are in docs/prototype-slope-trial.md. Leave this slope trial uncommitted at98b1bec; no branch switch/merge/push/deploy or next feature. Future moving-agent and slope-dependent movement decisions remain separate; mottled material appearance remains unresolved feedback.

## 2026-11-08 — Slope trial user validation and checkpoint

- The user says the requested manual scan checks are “all good.” Record this as acceptance of that checklist only; no exact cell readings, additional scenarios or agent tests are inferred. Preserve the recorded automated/browser evidence separately.
- Future decision: fully consumed, burned-and-cooled brush should become traversable in Flexible mode. This is not implemented; Path-first remains trail-only, and current prototype forest/rock blockers and normal simulation behavior are unchanged.
- Reviewed the prototype-only 50-degree capability, scan, tests and documentation before checkpointing as `feat: trial 50-degree terrain traversal in prototype`. Materials remain visually unaccepted; surface-detail refinement follows separately. No merge/push/deploy.

## 2026-11-08 — Prototype substrate-detail refinement (uncommitted)

- Preserved accepted slope trial as **3b817a0 — feat: trial 50-degree terrain traversal in prototype**. User acceptance covers requested scan checks only; no extra readings/tests inferred. Future cooled/fully consumed brush in Flexible remains a documented decision, not implementation.
- Replaced shared fine spray with original substrate-specific artwork: compacted dirt/local gravel and wear, calmer meadow, darker earth/clustered forest litter, directional weathered stone/cracks and variable soil-over-bedrock cutaway layers/embedded stones. World-space triplanar detail and differing scales preserve silhouettes. No imported assets or dependencies; optional fossils omitted to keep this focused. Exact heights, mesh choices, logical classifications, vegetation placements, 50-degree rules and normal app remain unchanged.
- **19/19 focused tests passed sequentially**, covering new deterministic artwork/repeat seams and mesh-independent data plus existing historical/Gaea/sampling/picking/scan/eligibility/disposal regressions. Production build passed: 72 modules, prototype 835.77 kB / 346.67 kB gzip; diff checks pass. No new benchmark/full simulation-suite repeat. Four 256-square base textures use 1 MiB before mipmaps/driver overhead, plus existing coverage.
- One reused browser/server session: production Gaea 129 matched before/after Overview/Close-up at 1280×900 with unchanged camera/lighting, then 257; procedural Mixed/34 and Rugged/913, selection/scan, zoom and cutaway reviewed. No obvious tiling/stretching/shimmer noticed in inspected views; final appearance/motion needs human review. Actual clicked cells: Mixed/34 grass (3,49), 0.6° off-policy; fine Gaea rock (90,75), 36.7° coarse / 43.9° fine, blocked by rock despite permitted slope. One canvas after switching; dev/preview warning/error logs clear. Narrow 390×740 retained a 345-pixel canvas/no horizontal overflow; viewport override restored.
- See docs/prototype-surface-detail.md for provenance, methodology/limitations and four-item visual checklist. Matched screenshots saved outside repo. Current material acceptance is pending; no human passes inferred. Normal app, full-map adoption, grass/model expansion, wind/water/buildings/behavior remain outside this increment. Leave surface work uncommitted; no merge/push/deploy.

## 2026-11-08 — Substrate feedback and preservation checkpoint

- User feedback: more polished and natural, but repeated brown tree-floor patches, limited green/trail variation and unfinished rocky faces remain. The complete manual checklist and final appearance are not accepted. Preserve the existing material implementation and its recorded 19 focused checks separately from this feedback.
- Review and checkpoint as `feat: add distinct terrain surface materials` before the regional-ground/blocked-face formation refinement. No merge/push/deploy.

## 2026-11-08 — Regional surface variation and blocked rock formations (uncommitted)

- Saved prior materials as **1bf0c42 — feat: add distinct terrain surface materials**. User finds them more polished/natural, but repeated brown tree-floor patches, limited green/trail variation and unfinished faces remain. No full manual pass or final appearance acceptance inferred.
- Added seeded coherent appearance regions, independent of tree placements and simulation/generation streams. Woodland can retain green or blend into earth/litter; trails retain their exact mask with gradual gravel/wear variation. Original extra gravel artwork and regional mask; no downloaded assets/dependencies. Existing cutaway layers remain distinct.
- Added one fitted fractured-face geometry batch, constrained to blocked rock cells on suitable exposed slopes, clear of neighboring permitted trails. Shallow relief stays below 0.26 world units and within owning cells; broad flat treads excluded. Terrain heights, sampling, classes, all original dressing placements and rules remain unchanged. Picking now resolves visible owned fragments to their cell, using nearest ground/fragment intersection, without making vegetation/sides targets. These are decorative faces, not newly traversable platforms or overhangs.
- **22/22 focused tests pass sequentially**; new coherence test initially caught overly fast variation, corrected through broader fields/reduced warp. Covered determinism, unchanged data/dressing, bounds/slope/trail clearance, real 50° rules, mesh modes, visible-fragment picking/offsets and disposal. Production build passed, 74 modules, prototype 839.27 kB / 347.95 kB gzip; diff checks pass. No full simulation suite or benchmark repeat. Temporary comparison camera removed and source restored; nine focused material/formation/mesh tests rechecked.
- Matched before/after forest (Gentler/7), trail detail (Gentler/7 centered on route midpoint) and low-oblique face (Mixed/34) captured at 1280×1000 with same camera/lighting. Existing dev/preview servers and one browser reused. Final Gaea 129/257 picking/scan and procedural trail inspected; Mixed/34 (18,58), 2.6° still permitted. One canvas after switching; both warning/error logs clear. Narrow 390×740 retained approximately 346-pixel canvas/no horizontal overflow. No observed responsiveness interruption, no measured performance claim.
- See docs/prototype-regional-surfaces.md for original-art provenance, formation counts, exact semantics, evidence and human checklist. Visual acceptance remains pending, particularly regional balance and rock density/scale. No new recipe, model expansion, wind/fossil/water/building or normal-app behavior. Leave new refinement uncommitted on codex/terrain-art-prototype; no merge/push/deploy.

## 2026-11-08 — Selective removal of angular rock dressing (uncommitted)

- Targeted user feedback: remove new angular face formations; earlier earthy woodland is preferred but regional green/mixed/brown outcomes remain desired. This is not a full manual-checklist pass or final acceptance. The preceding formation entry and evidence are historical and superseded for current geometry/picking.
- Compared actual diff to1bf0c42. Only formation integration existed in createStudyView/main/studySurface; restored those three files exactly. Removed the dedicated untracked rockFormations module and two obsolete formation tests. Retained regional-field test, surface textures/masks, material/mesh/picking/scan regressions and all unrelated work. Existing rock/earth finish, original terrain/meshes and old boulders remain; ground-only picker retains prior fine-surface/offset fixes.
- No woodland parameter adjustment needed: current seeded treatment already spans earthy/litter, mixed and green-dominant forest. Actual blend-weight diagnostics for Gentler/7:988 green /281 mixed /1097 litter-dominant forest cells; Mixed/34:737/292/894; Rugged/913:972/273/585. These describe weights, not human appearance acceptance; no automatic tree-centered patches restored.
- **20/20 focused checks pass sequentially**; production build passed (73 modules, prototype836.97 kB /347.06 kB gzip), diff checks pass. No benchmark/full simulation-suite repeat. Matched Mixed/34 Close-up shows added formations removed with original facets/boulders intact; Gentler/7 confirms retained regional woodland/trail finish. Same camera/lighting/canvas framing; prior side-panel clipping matched in comparison capture. Production console warning/error logs clear, viewport restored.
- Current status, diagnostic definitions and historical attempt: docs/prototype-regional-surfaces.md. Leave material/region refinement uncommitted at1bf0c42 on codex/terrain-art-prototype. No merge/push/deployment, visual experiment, scope expansion or normal-simulation change.

## 2026-11-08 — Session checkpoint: regional ground and trail surfaces

- User rejected the new angular rock formations; they and their dedicated picking/resource/test integration were removed. Original exposed-face geometry, older boulders and ground-only picking remain. Regional woodland and trail variation is retained, including earthy/litter-dominant, mixed and green outcomes.
- Save the current corrected refinement as `feat: vary woodland ground and trail surfaces`. This is a session checkpoint, not overall visual acceptance. Remaining manual checks and final landscape appearance remain pending; preserve the recorded 20/20 automated checks, successful production build, diff checks and actual browser observations separately.
- Next session: review the corrected preview first, then address grass/vegetation variety and plan full-simulator integration. No such implementation or integration begins in this session. No merge, push or deployment. FireFront development/preview servers are stopped for the session break; unrelated processes remain untouched. Restart with `npm run dev -- --host 127.0.0.1 --port 5178` or `npm run build` then `npm run preview -- --host 127.0.0.1 --port 4178`; prototype path `/FireFront/terrain-art.html`.

## 2026-11-11 — Beta surfaces integrated into normal simulator (uncommitted)

- Verified clean codex/terrain-art-prototype at **87e2eb7**; created **feature/beta-visual-integration**. Existing dev 5178/preview 4178 reused; no duplicate server. This increment integrates surfaces only. Agreed November 12 priorities remain surfaces, improved vegetation/lifecycle, then validation/deployment/submission under later authorization.
- Extracted original prototype material/region artwork into shared rendering modules with compatibility re-exports. Simulator adapter uses existing fuel/terrain metadata, seeded regional green/mixed/earth/litter cover, dirt/gravel/worn paths, sandy nonfuel clearings, weathered slopes and layered cutaway sides. Nearest logical masks preserve exact path/fuel/endpoint boundaries. Updated legend wording: brown woodland/exposed slopes may contain fuel; cursor remains eligibility authority. Rejected fragments remain removed.
- Added shader-only depth/blend-normal attributes without moving vertices or changing sampling/picking. Separate per-cell state texture follows existing takeChanges batches; burning/hot/cooled ground overrides regional finish. Reset restores original finish without rerolling fields. All added resources join existing one-session disposal; no new render loop/listeners. Original trees/shrubs/grass, placements, fire visuals/timings, agents, generator/layout/heights and production 20-degree navigation stay unchanged. No prototype 50-degree adoption. Fixed fixture/benchmark keeps its legacy rendering path; Gaea/prototype stay separate.
- **158/158 full tests passed sequentially** (139 s), including two new real 104-square material/lifecycle/reset/determinism/disposal tests plus all fixed/current/historical scenarios, awareness/loss/counts, camera/picking, cleanup and prototype/Gaea regressions. Build passed: 75 modules; main 74.73 kB / 28.13 gzip, shared 617.67 kB / 157.69 gzip, prototype 829.64 kB / 344.09 gzip. Diff checks pass; warning policy unchanged. No new benchmark/full-MVP performance claim.
- Development browser: entry/tour Skip; seed 0; road (49,16) rejected, ignition (46,9) selected; spread/cooling/evacuation movement observed; reset during ongoing fire restored 20 waiting, setup and surfaces with zoomed camera preserved. Regenerated 0→34→0. Production preview: same seed 0/Local ignition; burning→hot→cool statuses and existing flames/embers/ash inspected; results showed **20 evacuated, 0 lost, 0 trapped at 84.70 s**. Inspect/reset/regenerate 0→34→0 checked. Counts and console remained sound.
- Reused one browser at a time (old tab unavailable, one replacement opened). Both development and preview passed narrow/short layout smoke checks; production at 390×740 retained a 349×382 canvas/no horizontal overflow and short 1280×600 remained usable; viewport restored. Gaea 129/257 comparison loads, one canvas after replacement, both dev/preview warning/error logs clear. Saved preview screenshot outside repo. Browser observations are not user-reported passes; physical mouse and final material balance/readability remain pending human validation.
- See **docs/beta-surfaces.md** and README for architecture, actual checks, limitations and four-item checklist. Local simulator URLs: http://127.0.0.1:5178/FireFront/ and http://127.0.0.1:4178/FireFront/. Prototype remains /FireFront/terrain-art.html. Leave implementation uncommitted; no merge/push/deploy. Next separately bounded increment: improved vegetation with per-cell lifecycle support; not started.

## 2026-11-11 — Surface integration user validation and checkpoint

- User reports all four surface-integration checklist items passed: surface review, ignition/lifecycle and road rejection, reset/camera restoration, regeneration/navigation/responsive/consoles. These are user-reported passes; no exact timing or additional scenario is inferred. Earlier84.70-second evidence remains an automated browser observation, not a user measurement.
- Reviewed the complete surface-only diff and save as `feat: integrate regional terrain materials with fire lifecycle` on feature/beta-visual-integration. This authorizes the local checkpoint only. Next separate implementation: improved deterministic vegetation artwork with per-cell lifecycle support, leaving that work uncommitted. No merge/push/deploy.

## 2026-11-11 — Beta vegetation lifecycle integration (uncommitted)

- Surface preservation commit: **9439bd6 — feat: integrate regional terrain materials with fire lifecycle**, after recording all four user-reported surface passes without inferred exact timings. Stayed on **feature/beta-visual-integration**; no merge/push/deploy.
- Shared the accepted original prototype broadleaf/conifer and grass factories through rendering/vegetationArtwork.js with prototype compatibility re-exports. Added an original compact branched shrub. Current terrain-first environments use deterministic hash-prioritized vegetation placement with restrained size/jitter/rotation and spatial crowding checks. Bases remain inside their fuel cell at authoritative sampled height; conservative actual-art bounds avoid protected trail/endpoint footprints. Forest gaps remain fuel-bearing; cell data/layouts are untouched. Trees omit >35-degree faces only as a decorative placement filter, not a navigation rule. Historical/fixed rendering fixtures retain legacy artwork.
- Instanced wood/crowns, grass/shrubs and separate charred remnants have per-cell ownership and cached initial matrices/colors. Trees darken but keep standing transforms throughout burning; only exhaustion hides originals/reveals remnants. Grass/shrubs darken/contract while burning and disappear on exhaustion. Hot embers and cooled ash follow existing ground lifecycle. Reset restores every original transform/color/visibility; deterministic regeneration and existing session cleanup own all shared resources. Optional vegetation poses make flames follow actual jittered bases, canopy/plant heights and radii. No new loop/light/listeners or simulation randomness.
- No fuel, terrain, generator/version/layout, awareness/A*, hazard/loss, speed or timing change; no Gaea/landform/50-degree adoption, new dependency or rock-fragment return. Diagnostic counts for seeds 0/7/34/2026 respectively: trees 803/912/992/889; grass 1041/953/719/777; brush 797/771/647/874. Counts are diagnostic, not visual acceptance.
- **162/162 full tests passed sequentially** (152 s), including four new Beta vegetation tests for deterministic terrain/fuel association, protected footprints/actual geometry bounds, standing trees vs exhaustion, plant/reset states, true flame poses, real fire/reset and one-time disposal. Fixed/current/historical simulation, camera/picking, lifecycle/awareness/loss, surface and prototype/Gaea regressions remain passing. Build passed: 78 modules; main 78.85 kB / 29.58 gzip, shared 620.15 kB / 158.67 gzip, prototype 827.53 kB / 343.19 gzip. Diff checks pass; warning policy unchanged; no new benchmark/performance-target claim.
- One reused tab and existing servers. Development seed 0/Local: road (49,16) rejection and direct tree ignition (45,9), full standing darkened trees/flames, burnout/remnants and cooling inspected. Results showed 20 evacuated, 0 lost, 0 trapped at 84.70 s. Production seed 0/Local ignition (46,9) likewise completed 20/0/0 at 84.70 s. These are browser observations, not user timing claims. Both contexts reset restored plants/surfaces/20 waiting and kept the zoomed camera; regenerated 0→34→0. Wheel/R exercised; physical pan/orbit remain pending human check.
- Both dev/preview narrow 390×740 and short 1280×600 smoke checks passed (349-pixel narrow canvas, no horizontal overflow); viewport restored. One canvas after replacement, both warning/error consoles clear. Saved screenshot outside repo; no observed ordinary responsiveness interruption, not a benchmark. Human acceptance is pending for density/scale, actual flame proportions, grass/brush distinction and full checklist. See docs/beta-vegetation.md /README. Leave vegetation changes uncommitted; no next feature, merge/push/deploy.

## 2026-11-11 — Vegetation checkpoint and separate visual feedback

- User reports all four vegetation manual checklist items passed. Record as user-reported functional passes only; do not infer exact timings or additional checks.
- Separate unresolved visual feedback: forest appearance is sparse, pale clearing patches remain, and production terrain still differs from the prototype. Overall landscape appearance is not accepted by these functional passes.
- Review and preserve as `feat: integrate stylized vegetation with fire lifecycle` on feature/beta-visual-integration. Next separately approved increment integrates actual procedural landform composition into normal seeded environments and addresses related forest/clearing presentation. No merge/push/deploy.

## 2026-11-11 — Beta landform composition integration (uncommitted)

- Preserved vegetation as **38010a2**, `feat: integrate stylized vegetation with fire lifecycle`. All four prior checklist items are user-reported functional passes only. Sparse forest/pale clearing/production terrain feedback remains separate; overall appearance is unaccepted.
- Current generated maps become **forest-composition-v9**, terrain **simulator-composition-v1**, canopy **woodland-v3**. Actual prototype polygon tableland/terrace, asymmetric ridge/hill, basin/flat blend and branching-cut operators now live in a shared world-generation module; the prototype retains its original profile via re-export. The larger 52-unit domain composes additional independent forms instead of stretching three templates. No Gaea export/runtime adoption or extra authoring; its comparison/provenance remains intact.
- Terrain precedes endpoints and branching trails. Existing complete-face/cardinal-edge **20°** constraints, every spawn connection and bypass protection remain. Zero grading; at most 12 terrain candidates × eight network attempts. Read-only terrain/routing caches last one generation call only. Difficult seeds can still fail safely and retain the current session. The 27-seed sample (0–23,34,2026,4294967295) all succeeds; sample generation approximately 0.06–1.95 s, not a benchmark. Seed 3 needed attempt 94/96.
- Heights remain authoritative 105×105 shared corners over 104×104 cells, 0.5-unit cells and NW–SE triangles. No fake subdivision. Existing geometry/object/agent/fire/selection/picking sampling is reused. Fuel classification remains forest-regions-v2 with the same independent streams; only new routes/endpoints carve it. Render-only tree scale/density/spacing is adapted for connected woodland and strict protected-footprint clearance. Nonfuel clearings now use quieter earth/gravel, with consistent note/swatch; no hidden fuel or lush-grass substitution. Fire/navigation/awareness/loss/speed/timing rules and 20 agents are unchanged.
- Historical **createGeneratedMapV8** preserves the prior terrain-first profile/attempts; its existing suite is explicitly historical. V5/V6/V7 and flat fixed-map/benchmark regressions remain. New seeds/layouts/timings are not carried forward as historical results. Automated 180-s-bounded Global/Local reset-replay traces conserve all 20 agents: seed0/(46,9) completes at104.70 s for both; seed7/(83,65) at155.50 Global /154.10 Local. Seed34/(14,28) is unfinished at180 s (Global20 trapped; Local20 evacuating); seed2026/(76,73) unfinished with20 trapped in both. No losses in these cases; no promised universal evacuation.
- Sequential full suite exercised **165 tests**:164 passed, one outdated hardcoded sandy-clearing color expectation failed after its intentional change. Corrected that assertion to the map's declared clearing color; the full **11/11 map/session tests then pass**, including fixed exact timelines, generation/replacement failure retention, one render loop/listener set, GPU disposal, reset/camera, selector locking and benchmark isolation. The new composition/determinism/connectivity/scenario tests, surface/vegetation lifecycle tests and all other regressions passed. An earlier new-test raw-vs-normalized comparison was also corrected before this full run. No outstanding test failure; no claim that the initial full run was entirely green.
- Production build passes: **80 modules**, main80.61 kB /30.17 gzip, shared625.45 kB /160.89 gzip, prototype822.74 kB /340.65 gzip. Existing chunk warning remains visible. UTF-8/documentation and diff checks pass. No dependencies, new benchmark/tooling or full-MVP performance claim.
- Browser verification and review details continue in [Beta terrain integration](beta-terrain-integration.md). Human review of this increment is pending; prior vegetation passes do not validate new landforms, canopy balance or clearings. Next task is human review/correction within this increment. No merge/push/deploy or next feature.
- Actual one-tab browser checks: development inspected0/2/7/34/2026, production0/34/2026, overview/closer relief and retained prototype Gentler/7 +Mixed/34 close-up. Both dev/preview rejected bare trail(44,15), selected seed0/(46,9), showed standing/darkened trees, model-aligned flames, burnout/remnants/cooling, and completed Local with20 evacuated/0lost/0trapped at104.70 s. Development Inspect/reset and production Replay/reset restore surfaces/plants/20waiting while retaining zoom; active-fire reset also checked. Regeneration0→34→2026→0 leaves one canvas. Wheel/R/panel interactions checked; physical pan/orbit remain pending. Both390×740 narrow and1280×600 short layouts work (349-pixel narrow canvas, no horizontal overflow), both warning/error consoles clear. Existing FPS around144 in ordinary desktop observations, not a benchmark. Temporary viewport sizing was cleared; production preview left ready. Comparable-world-scale simulator/prototype screenshots saved outside repo; orientation/lighting remain different, so no pixel-identical art comparison claimed. Final visual acceptance remains pending.

## 2026-11-12 — Bounded silhouette and surface refinement (uncommitted)

- Verified feature/beta-visual-integration at38010a2 with the complete prior v9 integration pending; preserved it without checkpoint/merge/push/deployment. The user observed meaningful terrain variation after more seeds: familiar landforms are acceptable, repeated silhouettes remain refinement feedback, and no seed-generation bug is inferred. Earlier vegetation checklist passed; the latest terrain checklist is **not fully confirmed**. No new manual pass or overall visual acceptance is claimed.
- Independent material diagnosis/correction: flat rectangles were nearest-classification switches for nonfuel walkable clearings and nonfuel blocked obstacle cells. Soft visual substrate shoulders and coherent earth/weathered-bedrock finishes replace those abrupt patches. Clearing interiors stay bare. Exact trail/endpoint and fire-state masks remain; all fuel/physical walkability/policy data and old boulders are preserved. No rejected rock fragments, new assets or classification changes.
- Separately extended existing silhouette operators with a named morphology stream: elongated/skewed hills, indented/stretched tableland/shelf outlines, variable shoulders and optional tapering ridge branches. Existing varied terrace counts and basin/cut/flat combinations remain. No fixed-map catalogue, generator redesign or routing redesign. Current version **forest-composition-v10 / simulator-composition-v2**; explicit v9 composition/settings factory preserves its historical scenarios. Heights/layouts can change for current seeds, especially7 (attempt18 vs17) and34 (3 vs42), so v9 examples are historical. Production20° constraints, terrain-first routing, all spawns/bypasses, zero grading, vegetation/fuel streams and all simulation rules/timings remain.
- Shared warm light/background, ACES/exposure1.25 and sRGB output align ordinary generated-scene presentation. Opt-in `?comparison=1` on normal/prototype pages uses identical43° FOV/direction/world target,0.12 units per CSS pixel, light/color parameters and no shadows in either renderer. It has no extra loop/global/debug dashboard; normal camera bindings remain. Prototype normal shadows and the isolated Gaea comparison remain. Custom zoom/orbit/Close-up is explicitly not a matched comparison.
- Initial reproducible sample0–7,34,2026 plus eight scattered seeds all generates successfully, preserving full slope/connectivity checks. Source/procedure and actual final verification are in [Beta terrain refinement](beta-terrain-refinement.md). Human visual/physical-camera recheck remains pending; no new performance benchmark. Heavy jobs run sequentially. Next task is review within this increment, not a new feature.
- Full sequential suite **168/168 passed** (~260 s). Afterwards, a concrete initial-random-generation failure (seed2127148330) exposed an uncaught startup gap: live regeneration already retained the old map, but no map existed on FIRST load. Added a visible, bounded seed0 startup fallback without relaxing generation;4/4 focused checks pass, then3/3 targeted substrate/startup/camera checks after final projection alignment. This does not claim a single full169-test run. Real failing Generate was browser-checked retaining seed0 and20waiting; startup fallback itself is fixture-verified. Synchronous generation can briefly pause rendering, and not every seed is accepted.
- Final build passes83 modules (main81.75 kB/30.63 gzip, shared628.28/161.91, prototype822.96/340.74); warning policy unchanged; diff checks pass. New v10 bounded traces conserve20: seed0/(44,7) completes110.00 s both models; seed7/(83,65)116.00 Global /128.50 Local. These are actual traces, not user timing claims or evidence that Local always wins. Old v9 timings remain historical.
- Actual dev/preview seed0 Local popups both show20evacuated/0lost/0trapped at110.00 s. Bare-route/clearing rejection, fuel selection, development burning/burnout/cooled presentation, reset/replay restoration, regeneration/one canvas, R/wheel and panel interaction checks passed as agent observations. Production390×740/1280×600 layouts work. No new production warning/error logs; development's prior startup error remains recorded, with no new post-fix error observed. No human pass is inferred.
- Final production comparison captures verified both CSS and drawing buffers640×480. Shared camera parameters now include43° FOV, aspect4:3, clipping0.1/500, world target(0,4,0), distance73.1130594 and identical direction/zoom; light/color/shadow settings also match. Prototype normal shadows and camera remain unchanged outside opt-in mode. Gallery and normal maps intentionally have different composition profiles/layouts. Cropped matched seed7/Rugged7 images saved outside repo. Temporary viewport override cleared; normal production preview left atseed0 setup. Overall visual acceptance and physical pan/orbit/post-movement picking remain pending. No commit/merge/push/deploy or next feature.

## 2026-11-12 — v10 user validation; separate fire/surface correction

- User reports all latest v10 checklist items passed. Record as user-reported validation only; do not infer extra timings or acceptance of this subsequent fix. Ground-patch, shrub-variety and trail-readability feedback remains pending and is not implemented during this correction.
- Returned from preparation-only codex/asset-terrain-comparison to feature/beta-visual-integration at38010a2, carrying all uncommitted work. No commit or discard. The prior source archive/manifest and separate comparison notes/download are preserved. No asset or finer-terrain trial is implemented.
- Known reproduction is seed7/(37,80), from the user's coordinates; no new fire screenshot was attached to this prompt. V10 downhill(38–41,80) really burns by15 s because it retains forest fuel despite bare rock shading. Shared heightfield triangles are continuous, so no disconnected elevation surface or renderer-only illusion is the primary cause.
- Implemented forest-composition-v11 / landform-cover-v1 with explicit exposed riser, narrow ridge-flank and dry-cut substrate. A32-degree face criterion requires a contributing landform and is separate from the agent20-degree limit; not every steep slope becomes nonfuel. Plateau tops/broader vegetated slopes retain fuel. Heights, routes, every spawn connection, terrain labels and physical walkability are unchanged; explicit V10 historical factory preserves prior fuel/timings. Existing fire rules/timings, awareness/navigation/loss remain unchanged.
- Corrected cover drives selection, fuel, vegetation omission/lifecycle/reset and surface finish together. Fuel slopes no longer receive bare rock coating; mineral cells render no flame/ember states and adjacent flame widths avoid misleading overlap while keeping height/flicker. No new animation, asset, ground-patch styling, shrub or trail work. Targeted regressions and final checks are documented in docs/fire-surface-cover.md. Human validation of the new fix is pending.
- Actual verification: full sequential **174/174 tests passed** (~327 s); after tightening the visible-feature guard, focused surface/fuel **5/5 passed** again. Production build passes84modules with the existing chunk warning visible. Bounded180-s traces preserve20counts: seed7/(37,80) evacuates20 at110.70 s in both Global/Local, unchanged from v10; v11 mineral band and lower(45,80) stay unburned for180 s, whereas v10 lower ground ignites16.00 s. Seed0/(44,7) remains110.00 s both models. Old seed7/(83,65) timings are not remeasured for v11.
- Agent browser observations in development/rebuilt preview: exact top picking, bare-face rejection, active-fire boundary, burnout/cooling, reset vegetation/20waiting with camera retained, production R/regeneration and clear warning/error consoles. Development results visibly confirm20evacuated/0lost/0trapped at110.70 s; production checked active-fire reset rather than claiming a second complete run. One reused browser/server setup; temporary viewport override cleared. Screenshot saved outside the repository. These checks do not claim physical-mouse validation or a performance benchmark. Next: targeted human recheck of v11; other presentation/asset comparisons remain deferred. All work remains uncommitted.


## 2026-11-12 — Isolated asset and finer-surface comparison (uncommitted)

- User authorized resuming the interrupted comparison after confirming the bare-face defect was the intended correction. The v11 fire fix remains a separately documented automated/agent-checked change; no new physical-mouse checklist or checkpoint is inferred.
- Switched to existing codex/asset-terrain-comparison at38010a2 carrying all pending work, with a second external archive/manifest preserving the v11 baseline. Before documentation edits, every preexisting pending file matched that manifest exactly. No normal-app/prototype code changes during this trial; only a separate page/modules/assets/data/tests/docs and Vite HTML input. No commit/merge/push/deploy.
- Imported only eight unchanged Kenney Nature Kit GLBs after official CC0/license verification, with source/original license retained. Original vs pack art uses identical seeded fuel-cell ownership/placements, shared size envelopes, camera/light and density, instancing, terrain anchoring and trail clearance. Low/spreading shrubs are distinct from trees. Retained imported palette for honest comparison; no production adoption.
- Procedural65/129/257corners evaluate original analytic landforms; Gaea129/257/513uses actual original512²PNG16 samples, common32-unit footprint/range. Logical64²/128²study grids unchanged. Indexed display geometry drives picking/placement/scan/outlines; fine maximum face slopes and center-edge samples affect comparison eligibility. Rugged/913 at257 reveals1blocked trail cell/2edges: reported honestly, not rerouted or weakened. Production20°/simulation rules remain unchanged.
- Focused11/11 tests passed; final comparison5/5 includes exact-once disposal. Sequential build/diff checks pass (existing chunk warning kept). No new dependencies or benchmark/capture tooling; reused existing FPS sampler, renderer and sessions. Gaea129/257/513 approximately1.2/4.5/16.6MiB geometry arrays and130k/229k/624k rendered triangles in the inspected view; settled144FPS locally, loading briefly lower. These are ordinary automated-browser observations, not performance certification. Details/recommendation in docs/asset-terrain-comparison.md.
- Matched A/B and Gaea coarse/fine captures saved outside repo. Human review remains pending, including pack preference and fine-surface cost/visual judgment. Asset trials do not resolve deferred production ground/shrub/trail feedback. Gaea retains authored Community/noncommercial restrictions, separate from Kenney CC0. Next: review this isolated comparison; no next feature or production adoption.

- Final development/rebuilt-preview observations: all four landscape choices, A/B, Gaea129/257/513, procedural65/129/257, overview/close-up, wheel/R, actual fine-ground picking/outline, scan and bounded resource counts on replacement. Both warning/error logs clear. Narrow390×740 stacks/scrolls without horizontal overflow; aspect-aware overview retains complete landform. Normal development entry/Skip and seed7/v11/20waiting remain available. Physical pan/orbit/art preference are pending human review. No inference of final appearance acceptance.


## 2026-11-12 — Comparison corrections and user validation

- User reports the fire fix manually validated with Codex, and other comparison checklist interactions passed. This supersedes earlier fire-fix pending status; no exact timings/additional scenarios inferred. Kenney palette and procedural mesh appearance remain unresolved. Original12-study/Rugged913boulders and placement are preferred; rejected face fragments stay removed.
- Verified codex/asset-terrain-comparison at38010a2; preserved all WIP in an external archive/manifest before corrections. Normal simulator, validated fire correction, production generation and original gallery code remain unchanged.
- Confirmed selected Kenney GLBs contain no palette texture/vertex colors: the archive itself has turquoise foliage/salmon bark. A neutral untouched-material diagnostic shows original GLB next to bundled PNG. Legacy exporter factor bytes match source sRGB preview/OBJ but occupy glTF's linear slot; importer now decodes once before instancing, without arbitrary green tint. Natural green is still a later art decision, not invented by conversion. Source GLBs/license retained; diagnostic can emit a driver PMREM shader-precision warning, no red error observed at that stage.
- Initial comparison's averaged indexed normals smoothed the gallery's faceted lighting. Exact historical65heights/positions/winding and unindexed face normals restored; tests compare actual gallery buffers. Opt-in matched gallery/comparison camera/light/color and640×480canvas captures verify the diagnosis. Fine meshes use flat face lighting.
- Finer curtain/serration cause is an analytic discontinuity: nearest spine side changes narrow/wide radial profile beyond end caps and segment selection can jump height. Comparison-only continuous elliptical segment/cap envelopes correct it; exact legacy65remains for baseline, fine129/257clearly labeled corrected field. No production/gallery field change. Gaea native resampling remains separate/unchanged. Full fine slope/edge checks remain: Rugged913old1/2barriers become0/0, while synthetic fine barriers still fail. Gentler7/Mixed34 also0/0 across65/129/257, not a universal claim.
- Restored original tree/grass/rock rules/manifests/scales/three variants rather than a new scatter. Rugged913now183trees,545grass,30rocks(12/9/9), matching gallery. Actual transformed rock hulls do not overlap its trail footprints; anchors sample displayed height. Extra shrubs use independent stream. No fragments/walls/gray stamps or production artwork adoption.
- Focused14/14 passed; production build/diff checks pass. Final browser observations follow; new correction appearance remains pending human review. No commit/merge/push/deployment or integration beyond the isolated comparison.

- Final verification:14/14 comparison/material/slope checks and separate5/5 fire-surface regressions pass sequentially; final build passes97modules, diff checks pass. Actual reused-tab observations: original Rugged913gallery vs corrected65with matched640×480buffers/camera/light/color, same-camera65/129/257close views, A/Bsource colors, exact restored rock character, ground picking/scan, Gaea129/257/513and switching/cleanup. Narrow390×740overview/scroll remains usable. Final production Rugged913shows183trees/30rocks, stable9geometries/9textures and local144FPS after settling; no benchmark claim. No red browser errors; the earlier neutral-material PMREMdriver precision warning is retained as a non-blocking observation rather than suppressed. Temporary viewport override cleared; preview left at original-art Rugged913/65close view. All corrections uncommitted; human appearance review remains pending.


## 2026-11-12 — Terrain shading, original-art equivalence, adapted palette and shadows (uncommitted)

- User reviewed the preceding corrections and requested retaining them and the original rock placement. This is not an inferred pass of the new presentation work. Verified codex/asset-terrain-comparison at38010a2 and archived all59pending files/manifests externally before editing.
- Added terrain-only Smooth/Faceted at every procedural/Gaea resolution, default Smooth. Lighting normals/material flat-shading flag only: heights, triangle/index topology, substrate blend normals/colors/material identity, placements, raycast points and traversal remain invariant. Vegetation shading is unchanged. Exact historical65 and corrected129/257function sampling remain labeled separately; ridge continuity repair retained. The gallery's original faceting is unchanged.
- Mixed34 actual gallery vs A:221trees with exact model variants, native merged geometry bounds, Float32instance matrices and final world bounds. Measured max matrix error=0 and max world-bound error=0. Broadleaf/conifer native box heights3.294417/3.259807units; retained scale range0.701258946–1.099934935. No shrinking/thinning; old186count came from the now-replaced comparison scatter. Original rocks and canopy overlap remain.
- B now explicitly uses an approved **FireFront palette**, replacing source turquoise/salmon with varied natural broadleaf greens, darker conifers, earthy brown/gray bark, coordinated shrubs/grass and stone/moss colors. Per-source-part ownership codes and face/instance shade variation retained through instancing. Source encoding correction still exists; GLBs and neutral source-material check remain untouched. Adaptation is isolated, not production artwork adoption.
- Shadow audit: gallery normally enablesPCF1024, sun casting/camera±24near1far80,bias−0.00015,normalBias0.04, terrainreceives/vegetationcasts. The simulator and initial comparison had renderer shadows OFF, sun.castShadowfalse, and missing meshcast/receive flags: not a material-color bug. New shared map-fitted light-space bounds include fullmap, terrain range,4.5canopy allowance and margins.32-unit comparison uses1024;52-unit normal generated simulator uses2048. PCF, finalbias−0.0004,normalBias0.04, back-face shadow-depth casting avoid inspected grazing bands while visible material sides/picking stay unchanged. Ground/vegetation/agents/rocks cast/receive as appropriate; grass receives only, flames/embers/labels do not cast. Ambient lighting/materials unchanged. Shadow resources disposed on map/scene replacement. Historical/fixed renderer workload unchanged; opt-in matched comparison disables shadows on BOTH pages, labeled explicitly.
- Focused23/23comparison/presentation/map-session regressions passed after a temporary part-code array naming bug was corrected. Tests cover shading invariance/picking, exact221treegeometry/transforms, natural palette parts, fullboundary/canopyshadowfrustumcoverage at32/52units, resolution choice and disposal, plus fixed/session/reset/awareness regressions. Final build/diff/browser checks follow. No simulation/generation/fire/navigation/timing change, new dependencies, commit/merge/push/deploy.

- Final current-state run **28/28 passes**, explicitly --test-concurrency=1 (~20.2s): presentation, comparison, map/session/fixed timelines and fire-surface tests. Final source build passes100modules with existing warning policy; diff/UTF-8 checks pass. No new dependency or benchmark capture.
- Actual reused-browser dev/production checks: simulator seed7matched overview/close before/after shadow captures (same1280×800viewport,camera/light/color); final grazing-bias/depth-side correction removes the inspected banding without obvious detached shadows. Seed7/(34,73) picking/start showed readable flame/spread/ash/agent feedback through burned-cool, then active-run reset restored20waiting/vegetation and preserved zoom. This was not a new complete evacuation timing measurement. R and seed34regeneration work in dev/preview; consoles show no new warning/error. Matched Mixed34gallery/A captures use identical640×480canvas/camera/light/color, Faceted reference; actual221treebounds remain exact.
- Browser Mixed34andRugged913fixed-camera65/129/257 ×Smooth/Faceted reviewed; same clicked Mixed34cell(12,49), slope/blocker/policy text and picking remain identical across shading. Gaea129/257/513 ×bothmodes remains separate/available. Bshows natural greens/darker conifers/earthy bark/stone with shadows. Narrow390×740stacks/scrolls, no horizontal overflow. Resource counts return after switching; current Bscene has11geometries/11textures including its shadow target. Local settled144FPS in inspected simulator/comparison views is ordinary responsiveness only, not a benchmark or hardware-wide claim. Physical pan/orbit and new appearance acceptance remain human review; no new human pass inferred. Screenshots saved outside repo; temporary viewport override cleared. All work remains uncommitted.


## 2026-11-12 — Preservation checkpoint before selected production direction

User prefers Smooth terrain with257corners and the adapted Kenney FireFront palette. Vegetation scale is tentative: evaluate on the full simulator, not a reason to globally shrink/thin. Checklist mostly passed, not blanket final acceptance. Original rocks/placement and validated bare-face fire fix remain required; rejected face formations stay removed. Current comparison/shadow work and its prerequisites are preserved together before expanding production integration. Next approved work: curated temperate asset roster, seeded regional woodland composition, lifecycle integration and genuine fine-field terrain with production20°routing validation. No merge/push/deployment.


## 2026-11-12 — Curated production woodland and fine terrain (review pending)

Preservation checkpoint: **ef0df4b**, `feat: checkpoint visual comparisons and shadow presentation`, on `codex/asset-terrain-comparison`. New integration branch: **codex/production-woodland-integration**. No merge, push or deployment. Prior validated bare-face fuel/fire fix and original boulders are retained; rejected rock formations remain removed.

Feedback recorded accurately: Smooth/257 and Kenney FireFront colors are preferred; vegetation size is tentative and needs full-simulator review. Earlier comparison checklist mostly passed, not blanket final visual acceptance. No new human checks are claimed for this integration.

Implemented:
- Curated Nature Kit CC0 roster: **16 distinct tree silhouettes**, four low spreading shrubs and four grass/ground-cover forms. Imported source files remain byte-identical to the official archive, with license, hashes and source records. Runtime geometry is a small compiled selection. No new dependency or Gaea adoption.
- Independent seeded woodland character (broadleaf/conifer/mixed/autumn), coherent regional family/season mixtures, species/age variation and existing irregular placement. Full tree radius clearance protects trails/endpoints. Source geometry height-normalized fingerprints distinguish all 16 silhouettes; recolors are not counted as species.
- Instanced per-cell geometry, standing/darkened burning trees, exhausted remnants, grass/shrub burnout, model-aligned flames, cooling and exact reset restoration. Visual model choice leaves logical fuel/walkability unchanged.
- **forest-woodland-v12 / simulator-continuous-surface-v3**: true analytic production field sampled at 257×257 shared corners, Smooth normals, unchanged 104×104 logical grid and 52-unit footprint. The shared continuous ridge/cut corrections are reused. Every height consumer and ground raycast uses the displayed surface; logical colors/state masks remain categorical at cell boundaries.
- Terrain-first routing conservatively checks all overlapping fine triangles against production's **20°** rule before final network/spawn construction. No prototype 50° trial, blanket terrain grading or hidden coarse-only barrier checks. Layouts/ignition examples can change; v11 and earlier explicit regression paths remain. Authored flat map and historical benchmark are preserved.

Actual automated checks:
- Focused integration/historical tests: 12/12 and 13/13 passed.
- Full suite, sequential once: **189/189 passed**, about 357 seconds. Production build passed (107 modules). No rules or test assertions weakened to obtain a pass.
- Seeds 0, 2, 7, 34 and 2026: deterministic maps, finite surface, complete protected connections/spawns and fine-slope validation. Seeds 0/2/7/34 exercise all four woodland characters. Actual tree counts for 0/7/34/2026: 729/737/753/845, diagnostic rather than a visual acceptance claim.
- New bounded scenario traces conserve 20 agents: seed 0/(70,41), Global at 180 s: 8 evacuating/12 trapped; Local: 20 evacuating. Seed 2/(83,23), both models at 180 s: 20 trapped. All first moved at 0.05 s and experienced trapping; none completed within the bound. No faster-completion promise is made.
- Separate small fuel-island completion examples, Local: seed 0/(6,77) reaches 20 evacuated at 113.35 simulation seconds; seed 7/(24,97) at 157.35 s. These are complete-flow checks, not route-hazard demonstrations or FPS measurements. Old generated coordinates/timings are historical, not v12 results.

Known limitations:
- Seed 34 succeeds at attempt 60 but visibly pauses synchronous generation for several seconds. Bounded terrain/network retries preserve constraints rather than flattening away features. Generation responsiveness remains a limitation.
- Main entry grows to 527.09 kB / 95.18 kB gzip (previous 84.59 / 31.51 kB). Existing shared/comparison chunk warnings remain visible, and main now also crosses Vite's default warning threshold. No threshold suppression or unrelated dependency changes.
- Settled inspected preview readouts around 144 FPS are ordinary local observations only, not a new benchmark or a performance guarantee.

See [full roster, contract and scenario evidence](production-woodland-integration.md). Final browser checks and human review checklist follow below. Overall vegetation scale, species mixture and landscape appearance remain pending human validation.


Final browser review (automated interaction, not user validation):
- Reused one tab and existing Development/preview servers. Production seeds 0, 2, 7 and 34 show broadleaf, autumn, conifer and mixed woodland respectively, including overview/close views, shadows and readable trail/agent footprints. Seed 34 completed after its noted generation pause; one canvas remained after replacement.
- Production seed 0/(6,77), Local: selected exact visible ground cell, observed burning through burned-cool, and the results popup confirmed **20 evacuated, zero lost/trapped, 113.35 s**. Inspect scene works. Simulation reset restored 20 waiting agents, unlocked setup and restored plants while preserving the zoomed camera.
- After zoom, fuel selection and single-marker movement worked; the visible trail and exposed face rejected ignition without moving the selection. A separate forest-floor ignition at (22,55) visibly spread into nearby woodland, showing standing darkened trees, flames and charred remnants. Reset during that run restored the scene. R returned the camera without resetting the run.
- Narrow 390×740 stacked and scrolled without horizontal overflow; short 1280×650 retained usable overview and panel scrolling. Temporary viewport overrides were cleared.
- Development entry/Skip, seed regeneration, fine-ground selection at (56,64), ignition/start lock and active-run reset passed. Both inspected consoles had no warning/error messages. Physical pan/orbit, final appearance and full-map vegetation scale remain for human review. No new benchmark capture was made.

Current local URLs: Development http://127.0.0.1:5178/FireFront/ ; rebuilt Production preview http://127.0.0.1:4178/FireFront/ . All new integration remains uncommitted. Next task is human review, not another feature.

Human checklist (pending):
1. Compare seeds 0, 2, 7 and 34 at overview/close range: woodland character, tree/shrub variety, size versus agents/trails, shadows and original boulders.
2. Move the camera physically, select fuel, reject a bare face/road, and confirm the marker/torch follow the visible fine surface.
3. Start fire: standing trees darken, exhausted plants become remnants, cooling removes active flames/embers, and reset restores the original plants/ground while preserving camera.
4. Check regeneration, narrow/short layout and consoles. Optional full-flow example: Local seed 0/(6,77), approximately 113 s; it is an isolated fuel patch, not a rerouting scenario.

## 2026-11-12 — Production integration preservation before ground correction

The user reports interaction checks passed, but rejects the production ground appearance: square-edged bare soil across clearings, hilltops and slopes exposes the logical grid. This checkpoint preserves the integrated Smooth257 terrain, curated Kenney woodland, shadows and validated bare-face fire fix. Overall ground/landscape appearance is not accepted. Next bounded work traces generation and shared material coverage against the accepted comparison; no vegetation, shape or lighting redesign.



## 2026-11-12 — Continuous production ground correction (visually accepted)

- Preserved all integration work on codex/production-woodland-integration at **ced9179** (`feat: integrate curated woodland and fine terrain surface`). User-reported interaction passes are recorded; ground appearance was rejected. This correction remains uncommitted.
- Traced both generation and rendering: continuous clearing noise was rasterized, and production's final nearest-category grass/soil/rock replacement discarded the shared continuous comparison finish. Every obstacle also acquired a bedrock stamp. The problem was not insufficient mesh resolution or missing textures.
- Fine production now uses continuous distance-to-nonfuel-union shoulders with the accepted regional/triplanar and slope-informed earth/rock treatment. Nonfuel interiors remain completely bare; only explicit exposed landform faces contribute mineral coverage. Loose obstacles retain compatible earth and original boulders. Exact trail/endpoint/fire masks, mineral ignition rejection and vegetated-slope spread remain. No cells, generator version, terrain, vegetation, lighting, navigation or simulation rules changed.
- **12/12 focused tests passed** sequentially, including new bare-interior/edge/continuity checks and existing fine terrain, woodland lifecycle and bare-face fire regressions. Production build passes108modules; diff checks pass. No full-suite repeat or benchmark capture was needed for this rendering-only correction.
- Latest shared image identifies seed34, but no exact offending ground coordinate was reported. Before/after seed34 captures use identical640×480 canvas/camera/light/color and shadows-off comparison mode; accepted Mixed34/257/Smooth reviewed under matched lighting/scale. Different layouts are not claimed as identical geometry. Production seed0 also inspected with ordinary shadows/close zoom. Square bare stamps are replaced by continuous shoulders; trails remain visibly distinct. The user subsequently reviewed and accepted the corrected ground appearance/blending.

See [pipeline findings and checks](production-woodland-integration.md#ground-integration-correction-2026-11-12-uncommitted-review). Final production interaction observations follow below.


Final browser observations: rebuilt preview seed0/(6,77) selected the same logical cell, started fire/evacuation, and reached burned-cool. Reset restored20waiting, original ground/plants and unlocked setup while preserving zoom. After zoom, road and bare-face rejection passed and fuel at(22,55) remained selectable. R works; narrow390×740 has one canvas and no horizontal overflow. Development seed34 and rebuilt preview seed0 consoles were clear. No complete evacuation run was repeated for this material-only change; the preceding checkpoint's recorded completion evidence remains historical evidence. Final mask construction precomputes source flags to avoid temporary arrays in its inner loop; the2targeted coverage/reset tests and build passed again after that equivalent allocation cleanup.

Review links remain Development http://127.0.0.1:5178/FireFront/ and Production preview http://127.0.0.1:4178/FireFront/ . Pending human checklist: inspect seed34/0 clearing shoulders and exposed crest/base transitions up close; confirm bare interiors remain bare and trails distinct; check ignition rejection/picking, lifecycle and reset. The comparison remains accessible at asset-terrain-comparison.html. Correction uncommitted; no merge/push/deploy or unrelated work.


## 2026-11-12 — Ground correction accepted/checkpointed

User-reported human visual acceptance of the corrected production ground/blending is confirmed. This supersedes that correction’s earlier pending visual status; automated focused tests, build and diff checks passed as recorded. No additional human checks are inferred. Ground correction is checkpointed separately before selectable planners, multiple endpoints and nonburnable functional buildings.


## 2026-11-12 — Assignment 5 planners, multiple endpoints and functional facilities (uncommitted)

Ground correction checkpoint **8d68595** (`fix: blend production ground coverage continuously`) records automated checks and the user's human visual acceptance. Work remains on **codex/production-woodland-integration**; no merge/push/deployment.

Implemented:
- Shared A*/Dijkstra search over the same unit-cost, four-neighbor Path-first graph. Dijkstra uses zero heuristic; A* uses admissible minimum Manhattan distance to arrival cells eligible under the agent’s planning knowledge. Stable original A* tie-breaking/default and explicit historical single-endpoint factories preserve regression scenarios. Multiple goals are evaluated using the supplied planning knowledge, never hidden authoritative hazards for Local.
- Setup-only planner selector; run locks it, reset unlocks and preserves planner/awareness/camera. Changing setup planner preserves map, ignition selection and renderer. Session replacement/disposal removes the selector listener and retains the selected planner. Fixed benchmark remains explicitly A*/Global.
- `forest-settlements-v13`: 2–3 origins and 2–3 destinations, 20 total agents distributed 10/10 or 7/7/6 across origin-owned outside assembly cells. All entrances and spawns have initial routes to a safe arrival under the displayed-surface20°constraint. The validated v12 terrain/network is retained, with separate deterministic placement of small facilities/attachments. Existing permitted trail/bypass cells and traces remain; building footprints never replace them. Classifications change only for facilities/access/indicators, so old timings are historical rather than current outcomes.
- Original simple shelter artwork (no suitable building models in the curated local subset), blocked nonfuel footprints, clear doors/connected outside arrival cells and ORIGIN1…/SAFE1…labels. Footprint relief is limited; foundations use sampled terrain heights. Facilities have no simulated interiors and **cannot burn or be destroyed** in this increment. Building fuel/destruction is future work. Vegetation clearance now also protects footprints; original boulders/accepted ground/shadows and terrain stay intact.
- Agents can plan to any safe arrival, reconsider destinations when known hazards invalidate a path, and evacuate at any valid safe cell. Actual unsafe entry, direct-active-fire loss, Local observation/retry semantics and emergency buffer escape remain unchanged. Outcome classification uses reachability from all safe arrivals, without sharing that actual mask with Local planners.

Focused verification so far:36/36 planner/agent/awareness/retry/outcome checks, then16/16 map-session/planner/settlement checks; final5/5 settlement tests include independent BFS optimal-cost comparison, blocked-destination switching, Local knowledge isolation, every spawn/entrance, full-surface slopes, base bypass preservation, vegetation/footprint clearance, nonburnability, disposal and reset/selector guards. Production build passed111modules; existing warning threshold remains unchanged. Full sequential suite and final browser/diff checks follow.

New functional traces (not benchmarks; bounded at180simulation seconds):
| Seed / ignition | Awareness | Planner | Completion | Final counts |
| --- | --- | --- | --- | --- |
| 0 / (6,77) | Local | A* and Dijkstra, separately | 72.70 s each | 20 evacuated / 0 lost |
| 7 / (24,97) | Global | A* and Dijkstra, separately | 128.00 s each | 20 evacuated / 0 lost |
| 0 / (70,41) | Local | A* and Dijkstra, separately | 150.30 s each | 20 evacuated / 0 lost |

Counts remained conserved. The larger0/(70,41)case included trapping and242total planning operations versus20initial plans; neither generated trace changed destination. Alternate-destination selection/reconsideration is separately demonstrated by controlled blocked-goal fixtures, not claimed as a visible generated outcome. The small fuel-island examples are complete-flow checks, not fire-driven rerouting demonstrations. Different planners need not have identical routes/timings on other maps.

Known inherited limitation observed in the browser: fresh random seed2857319614 exhausted96base terrain/network attempts; startup correctly displayed a fallback-to-seed0notice. Direct inspection confirms the same failure in historicalv12 (`Could not place well-spaced forest nodes`), before facility placement. No layout rules were relaxed to conceal it. Seed34 and some other maps also retain synchronous generation pauses. Existing failure retention/fallback remains in place; this is not a guarantee every seed generates.

The user subsequently reports the full functional checklist passed. This is user-reported validation of the functional increment, separate from the earlier ground acceptance; no exact timings or additional scenarios are inferred.


Final verification:
- Full suite run sequentially **once:197/197 passed**, zero failures, about367.14s. This includes fixed-map exact timing fixtures, historical generators, direct-fire loss, Global/Local observation/retry, camera/picking, rendering/lifecycle and resource ownership regressions. Final production build passed111modules; diff/UTF-8 checks passed. No dependencies, benchmark tooling or captures added.
- Reused production browser: seed0 displays3origins/2destinations, distributed20waiting agents and connected shelters. Dijkstra/Local ignition(70,41) showed movement from separate origins, fire-driven trapping and continued evacuation (observed counts6evacuating/7trapped/7evacuated/0lost at one point). Reset restored20waiting, vegetation/ground/facilities and setup locks while preserving zoom and planner/awareness choices. Clicking the visible origin building rejected ignition.
- A*/Global selected the same ignition and started normally with both selectors locked; active reset worked. Regeneration to seed7 produced2origins/2destinations and retained Global/A*, with one active canvas and clear console. These browser runs were not watched to completion; completion times above are automated traces. Destination switching is fixture evidence, not a claimed browser observation.
- Final Development entry/Skip, seed7 generation, Dijkstra selection/reset and narrow390×740 layout passed. Header shows endpoint counts; page stacks/scrolls with no horizontal overflow. Both inspected Development and rebuilt preview consoles were clear. Final preview reload/generation/overview/close confirmed updated endpoint header, labels and structures. Temporary viewport override cleared; one reused tab, no duplicate servers or heavy overlapping jobs.
- The UI’s routing eligibility is planning knowledge, not proof a destination is actually safe: unobserved Local hazards remain unknown, and uncertain old memory stays an optimistic assumption. Authoritative entry checks still prohibit unsafe movement.

Functional checklist (subsequently all four items passed, user-reported):
1. Generate0 and7: confirm labelled origins/safe buildings, outside entrances/assembly cells,20waiting total, readable trails/vegetation and honest nonfuel building/ground appearance.
2. Select each planner before a run and try Global/Local. Seed0/(70,41),Local demonstrates trapping/reassessment in traces, completing about150.30simulation seconds for either planner. Safe destinations need not change on this particular scenario.
3. For a shorter complete-flow check, seed0/(6,77),Local completes about72.70s in traces. Reset during/after a run should restore20waiting and all visuals, preserve camera/planner/awareness, and unlock setup; R remains camera-only.
4. Check house/road ignition rejection, picking after camera movement, regeneration, narrow/short layout and consoles. Building interiors, burning/destruction, collisions between agents and universal success for every seed remain outside this increment.

Local Development: http://127.0.0.1:5178/FireFront/ ; Production preview: http://127.0.0.1:4178/FireFront/ . Existing servers reused. Functional changes remain **uncommitted** on codex/production-woodland-integration at ground checkpoint8d68595. No merge, push, deployment or next feature.


## 2026-11-12 — Functional increment accepted/checkpointed

The user reports the full Dijkstra/multiple-endpoint/building functional checklist passed. Record this as human acceptance; automated197/197 tests, build and diff checks remain the separately recorded evidence. No exact timings or extra scenarios are inferred from this acceptance. Save the functional work separately before correcting endpoint counts. Next correction requires origins >= safe destinations; camp artwork is deferred until the next original camp reference and explicit implementation scope. Existing destinations remain functional.


## 2026-11-12 — Endpoint-count correction (uncommitted review)

Accepted functional checkpoint: **ad8854c**, `feat: add selectable planners and functional settlements`, on codex/production-woodland-integration. User reports the full four-item functional checklist passed; no additional scenarios or exact timings inferred. Ground acceptance remains separately checkpointed at8d68595.

Current profile becomes **forest-settlements-v14**. Count selection keeps the same two seeded random draws and caps safe count at origin count, permitting only2/2,3/2,3/3. Both construction and final validation enforce the rule. Twenty agents remain distributed across origins with all spawns/entrances connected to safety and production20°constraints unchanged. The same bounded facility retries and base-generation failure retention/fallback are preserved.

Explicit `createGeneratedMapV13()` reproduces the accepted prior profile, including its formerly allowed2/3case; v12/older/fixed fixtures also remain. New v14 identity/settings distinguish the correction. At an identical placement attempt, already-allowed count draws retain all layout data; changed eligibility can also allow an earlier retry to succeed. Historical timings are not remeasured or relabeled as new v14 observations.

Camp artwork is **not implemented** in this correction. The supplied broad concept shows roofed shelters, seating/fencing and a fire-ring gathering area. Inspection of the existing Nature Kit archive confirms four tent GLBs, four campfire/ring arrangements, fence/gate variants, logs/stacks and a sign. Those extra props are local archive inventory, not newly imported runtime assets. Exact pictured pavilions/cabins/seating are not present as matching kit buildings. Existing original safe structures remain functional. Wait for the next original camp reference and bounded approval before camp visual work; no water/bridges or other visual changes.

Verification completed: **19/19 focused tests passed** sequentially (about 61.12 s), covering all count draws, deterministic current maps, 20 distinct reachable spawns, displayed-surface trail slopes, v13 replay, both planners/Local knowledge, selectors/reset/session cleanup and generation-failure retention. Seeds 0, 2, 7, 34 and 2026 were checked. Seed 2 changes from historical v13 2/3 to v14 2/2; sampled compliant seeds 0, 7, 34 and 2026 match exactly except version/settings. A mislabeled v14 2/3 map is rejected by validation. Final production build passed (111 modules); diff checks passed. Existing warnings remain visible; no full-suite/benchmark repetition or asset changes.

New count-correction human review remains pending. Refresh the rebuilt preview, Generate seed 2 (2/2), seed 0 (3/2) and seed 34 (3/3); confirm 20 waiting agents and reset/regeneration. No new browser or human pass is claimed for this correction. Development http://127.0.0.1:5178/FireFront/ ; Production preview http://127.0.0.1:4178/FireFront/ . The correction remains uncommitted; no merge/push/deploy.


## 2026-11-12 — Reference-guided compact safe camps (uncommitted visual review)

The user clarified that the attached concept image already supplies the camp
reference and asked to proceed with available assets. This supersedes the earlier
camp deferral. Preserved all uncommitted v14 endpoint-count work on
codex/production-woodland-integration, HEADad8854c; no additional checkpoint,
merge, push or deployment.

Implemented safe destination presentation:
- Original open-sided moss-roof pavilion with posts, deck, table/bench and a
  green safe marker; origin cabins remain distinct and unchanged in appearance.
- Four existing Kenney Nature Kit CC0 props: `tent_smallOpen.glb`,
  `campfire_stones.glb`, `log.glb`, `fence_simpleLow.glb`. Source GLBs are copied
  byte-identically from the existing archive, with license/source/SHA-256 records
  in public/camp/kenney/SOURCE.md. No downloads, new dependencies or full-pack import.
  The reproducible offline converter is scripts/prepareCampArtwork.mjs; runtime
  shares compiled geometry and materials across camps, without a GLTF fetch.
- Muted canvas, earthy wood and warm stone colors preserve named material parts.
  The stone ring is unlit: no decorative fire, light, heat or simulation hazard.
- Props fit the existing3×3blocked facility footprint, with a clear outside arrival
  cell. No new clearing, trail, footprint, fuel, endpoint or terrain data changes.
  Facilities remain nonburnable and have no traversable/simulated interiors.
  These are compact camp symbols within current logical capacity, not a scaled
  reproduction of the large concept camps or a new occupancy/capacity model.
- Safe labels are smaller and lifted above the existing arrival point rather
  than covering the tent/roof. Label rendering only; map metadata and camera
  controls/framing logic are unchanged. Logical historical fixtures remain;
  the shared safe-building renderer now displays camps for their building data.

Actual checks:
- Sequential9/9focused camp, planner and count tests passed. Final2/2camp tests
  passed again after label/resource cleanup, including world-space containment,
  no emissive fire, unchanged arrival/map/state, reset restoration, compact label
  position and exactly-once shared-resource disposal. The prior197-test functional
  checkpoint remains separate evidence, not a claim that its run included camp art.
- Production build passed113modules and diff checks passed. Main entry is about
  116.87kB gzip (four-prop compiled artwork adds about18kB over the count-only
  build). Existing warnings remain visible. No benchmark tooling/captures.
- Reused one browser and existing servers, with heavy checks sequential.
  Production seeds0and8 and Development seed8 inspected at overview/close range.
  Seed8 gives a convenient central SAFE2 for review. Camp floor/props follow the
  existing sampled foundation and remain clear of the trail/arrival. Compact labels
  no longer lie across the pavilion; no apparent sustained slowdown in inspected
  views (settled readout around144FPS, ordinary local observation only).
- Development camp click rejected ignition; nearby fuel(48,60) remained selectable.
  Start fire entered evacuation with20agents; reset restored20waiting and retained
  the camera and camp appearance. No complete evacuation timing run was repeated.
  Both inspected consoles clear; preview narrow390×740 retains one canvas and no
  horizontal overflow. Temporary viewport override removed; final preview remains
  on seed8overview. Screenshots stored outside the repository.

Human visual validation is pending. Refresh Development
http://127.0.0.1:5178/FireFront/ or rebuilt preview
http://127.0.0.1:4178/FireFront/, Generate8 and inspect SAFE2 closely (pan/zoom as
needed). Check the pavilion/tent/seating/fence/ring, outside arrival, label
readability, camp ignition rejection and reset. Count correction remains separately
uncommitted and pending review as previously recorded. No unrelated features.


## 2026-11-12 — Enlarged radial safe camps (uncommitted visual review)

User feedback: the small camp artwork was rejected as underscaled/cramped. The
prior full functional checklist acceptance remains recorded separately atad8854c;
no acceptance is inferred for this correction. All prior uncommitted count and
artwork work is preserved, including explicit v14/smaller historical factories.

Current normal profile: **forest-camps-v15**. It builds from validated v14, keeps
origin cabins/spawns and the origin>=safe rule, then reserves real radial safe
camp cells before installation. No terrain heights are modified. Obsolete safe
hut cells/access spurs are restored from the v12 baseline before reserving camps,
so old square soil/fuel stamps are not left behind. Original trail/bypass
connections remain navigable, and every spawn reaches at least one safe arrival.

Dimensions/proportions:
- Agent:0.16×0.42×0.16world units. Nominal radial camp diameter **5.4world units**,
  about12.9standing-agent heights; boundary has modest seeded3/5harmonic irregularity.
- In seed8, the conservative cell-intersection clearing envelope is **13×13cells
  =6.5×6.5world units**, with121actual clearing cells rather than a square pad.
  This raster envelope is larger than the nominal radial curve; it is not hidden
  or presented as an exact5.4-unit logical diameter.
- A further **two complete logical cells** of nonfuel vegetation setback is
  guaranteed around the actual cleared cells, including diagonals. The world
  radial1-unit margin is unioned with this conservative grid setback. Seed8's
  combined envelope is17×17cells=8.5×8.5world units,241reserved cells per camp
  (121clearing+120setback). Burnable plants/crowns are excluded from both.
- Each camp has **20distinct clear assembly cells**, a5×4cell arrangement
  (2.5×2.0world units), plus other connected camp floor around props. No capacity,
  collision-between-agents, reservation or seat-assignment system was added;
  agents can still overlap under the existing rules.
- Shelter roof1.8×1.1units, at least1.0unit clearance above the sampled surface.
  Upright posts meet their individual terrain heights. Two perimeter tents are
  individually fitted to0.95unit total height. Native doorway inspection gives
  about0.75unit opening height and about0.20unit width at the agent's0.42-unit
  head height, exceeding its0.16width. Openings face the assembly area.
- Log seats are about0.20unit high; partial0.28-unit fencing has generous gaps.
  An unlit0.55-unit stone ring sits outside the assembly. One green safe marker
  and compact SAFE label identify each camp. Props are not uniformly scaled.

Generation/access safeguards:
- Entire clearing/setback must satisfy the same complete-surface20°bound; main
  clearing center-height range is limited to0.65unit. Terrain-only selection and
  bounded camp retries reject unsuitable ground rather than flattening landforms.
- Full reservations cannot intersect each other or origin buildings/spawns.
  Existing paths connect through open entrances into the camp floor. Structural
  blockers are mapped for tent bodies, supports, seats, tables, marker posts and
  fences; roofs with standing clearance do not block the floor underneath.
- Fence segments are kept only when they preserve actual cell connectivity and
  existing trails; sites need at least3usable fence sections. Early checks caught
  perimeter pockets and insufficient fencing, corrected through conditional fence
  placement/site rejection rather than silently permitting blocked access.
- **Arrival changes intentionally:** v15 agents evacuate on entering a clear
  central assembly cell, instead of stopping at the old outside hut point. All20
  assembly cells are eligible goals. Goal selection still uses the selected
  A*/Dijkstra and Local/Global knowledge; actual unsafe entry/loss rules remain.
  A* caches each node's unchanged nearest-goal Manhattan estimate within a search
  to avoid repeated work for60possible arrival cells; costs/tie-breaking are unchanged.
- Camp surfaces use the accepted continuous ground treatment on actual nonfuel
  data. No square/circular floor overlay is added. Ring/fences follow the actual
  terrain; small individual tent/log supports handle local ground differences.
  Nonburnable structures and no interior/destruction model remain limitations.

Verification:
- Final sequential focused run **22/22passed** (~78.52s): seeds8/0/2/34 determinism,
  complete reservation/setback fuel exclusion, all-spawn A*/Dijkstra reachability
  and equal costs, historical v13/v14 count preservation, unchanged origins/heights,
  loss/escape/reset regressions and exact fixed-map pacing. Model tests verify
  actual blocker alignment, doorway/roof clearance, terrain grounding, plant/crown
  exclusion and exactly-once shared resource cleanup. A deliberately unsuitable
  terrain fixture rejects placement without mutating the previous usable map.
- Controlled hazard fixture burns every remaining fuel cell simultaneously:
  clearing cells stay outside the existing one-cell navigation buffer. This is an
  automated protection-bound test, not a normal browser fire scenario or new rule.
- New normal-run example, **seed8/(49,12), Local**, isolated one-cell fuel island:
  both A* and Dijkstra finish with20evacuated/0lost at **55.95simulation seconds**.
  SAFE2 receives7agents (first at45.35s), SAFE1 receives13, SAFE3 receives0. This
  is a complete-flow/scale example, not evidence of fire-driven rerouting.
- Rebuilt production preview confirmed the same55.95sresult with20evacuated;
  Inspect scene shows actual terminal agents beside the shelter/tents in SAFE2.
  Screenshots are real normal-run agents, not decorative scale proxies. Reset
  restores20waiting, selectors and camp/ground appearance while preserving camera;
  picking in camp ground rejects ignition after zoom. R and regeneration work.
- Seed8SAFE2and seed2 reviewed at overview/close oblique camera views. Lower orbit
  angles/physical mouse remain part of human review, not claimed automated passes.
  Development generation/entry/Skip and390×740layout work, one canvas/no horizontal
  overflow. Inspected dev/preview consoles clear. FPS varied during interactions
  and settled around144in inspected views; no benchmark/performance claim.
- Observed initial random seed1975023467 correctly fell back visibly to0. Direct
  v14inspection confirms the same pre-camp96-attempt trail-connection failure;
  it is inherited. Camp constraints can also reject unsuitable maps; failures
  retain the existing session. No constraints were relaxed to conceal failure.

Prior v13/v14 ignition coordinates/timings are historical and may now be nonfuel
or have changed outcomes. Only current example above is newly traced. New larger
nonfuel clearings legitimately alter fire connectivity; fire spread, timings,
awareness, agent speed and direct-active-fire loss rules remain unchanged.

Human visual acceptance remains pending. Review seed8SAFE2 and seed2 for scale,
rounded real ground/setback, tent openings, shelter/seat height, open arrival and
prop gaps. Refresh the rebuilt preview; use seed8/(49,12),Local for the short
55.95s automated example, then Inspect to compare actual agents. Existing servers
are reused. No new commit, merge, push or deployment.

Final checkpoint verification: production build passed (116 modules); existing bundle-size warning remains visible. git diff --check passed. All camp/count changes remain uncommitted on codex/production-woodland-integration at ad8854c.


## 2026-11-12 — Accepted camps/count release checkpoint

The user explicitly accepted the current enlarged camps/count build for submission
and authorized release, public main push and the existing Pages deployment. This
supersedes the pending visual-acceptance status above. Functional acceptance and
camp appearance acceptance are recorded separately; no new exact manual timings
or additional scenarios are inferred. Origin cabins remain, origins >= safe zones,
20 agents, rounded protected camps and accessible assembly arrivals are retained.
No water/bridge implementation was started or included. Historical experiments,
branches, source/license records and prior performance evidence are preserved.
The 22 passing focused camp/navigation/pacing checks and completed dev/preview
smoke evidence above are reused for this accepted checkpoint. Release build/diff
checks, production ZIP and short final smoke/deployment verification follow.
No new benchmark or feature/cosmetic expansion is part of release preparation.


## 2026-11-21 — Seeded water and bridges

Started from clean main at the accepted beta `756dbff` on
`codex/seeded-water-bridges`. Normal generation now uses `forest-water-v16`.
The prior camp profile remains available through `createGeneratedMapV15`.

A named seed stream searches for gentle terrain around existing trails and
off-trail sites. A local basin blends into the surrounding terrain. A straight
trail crossing keeps its original fine walking surface as a timber bridge
between dry approaches. Camp reservations and buildings are outside the
grading footprint. Open water blocks movement and has no fuel. Bridge cells
are walkable and nonfuel. Both planners use the same graph, and generation
validates the 20-degree limit and initial reachability from all 20 spawns.
A seed can produce an off-trail pond, or stay dry if no suitable site exists.

For seed **2**, Local awareness and ignition **(76,49)**, automated A* and
Dijkstra runs crossed the full bridge at **x=85**, between banks **z=18** and
**z=32**, first completing the crossing at 44.35 simulated seconds. Both runs
evacuated all 20 at 58.00 seconds. The tests also check actual mesh/agent
height, wet-cell picking, nonfuel fire isolation, blocked water, reset, exact
seed replay, and disposal. The 21-test focused run passed, and the four water
tests passed again after adding a direct deck/water mesh height assertion.
Production build and diff checks passed with the existing bundle warning.

Production preview rendered seed 2, rejected an ignition click on open water,
and completed the A* run with 20 evacuated, zero lost, and zero trapped at
58.00 seconds. Reset restored 20 waiting. Regenerating seed 8 then seed 2
succeeded. No warning or error appeared in the checked browser console.
Human review of the bank appearance and crossing remains pending.


## Assignment 6 — Wooden bridge increment

Saved the existing pond and walkable bridge work as `703e827` on
`codex/seeded-water-bridges`, based on `756dbff`. Production now generates
`forest-wooden-crossings-v17`; the v16 terrain and crossing layout are
available for comparison. The new increment is uncommitted.

Each wood section starts with six fuel units (18 seconds of burning at the
existing consumption rate). Adjacent connected sections share fire exposure.
For a mixed wood/ground edge, sample three points along the shared edge and
allow spread if a pair of surfaces comes within 0.25 world units vertically.
This is a simplified contact rule. The existing ground-to-ground spread stays
unchanged. Open water has no fuel, and exhausted sections have no fuel left.
The plank mesh and its horizontal hardware disappear on exhaustion. Supports
can stay. A cooled gap is still closed. Both planners use the same closure
mask. Local agents observe a closure or discover it at attempted entry.
Only active burning at the occupied cell causes direct loss.

Inspected the locally installed Kenney Nature Kit 2.1 ZIP and its CC0 license.
It contains wooden center/side and complete bridge meshes, including
`bridge_center_wood.glb`, `bridge_side_wood.glb`, and `bridge_woodNarrow.glb`,
plus fence pieces including `fence_simpleLow.glb`. The inspected bridge files
group their deck and details into fixed meshes. Original light modular
geometry was selected for exact bank fit and section-level floor removal.
No new Kenney assets or downloads were needed. A low deck uses timber
stringers and short piers. Longer or higher crossings use railings and
supports. The low design applies through 7 world units of bank-to-bank span
and 0.45 of wet-span clearance; either excess selects the raised design.
Both use the same-width, slope-checked deck. The raised design and its
proximity behavior were exercised with a controlled same-scale fixture.

Browser review on the production preview used seed **2**, **A***, **Local**
and bank-grass ignition **(86,19)**. On the bridge at **x=85, z=18–32**,
flames became visible on the deck, followed by a visible gap over water.
The intact deck accepted ignition selection and open water rejected it.
Reset restored the entire deck and 20 waiting agents. The inspected
browser console showed no warnings or errors. The full baseline crossing
at seed 2 **(76,49)** was rechecked by automated runs with both planners
and all 20 evacuated. Human visual/peer acceptance remains pending.
The existing requirements checklist records the remaining Assignment 6
commitments, with wind and temperature next after bridge acceptance.

The targeted regression run passed 60 tests. The additional missing-section
fire isolation test passed separately. The production Vite build passed
with the existing large-chunk warning, and the final diff check passed.

The user subsequently accepted the burnable bridge increment for the river baseline.


## Seeded rivers in the main simulator

The manually accepted burnable bridge increment was checkpointed separately
as `1798593`. River work remains uncommitted on `codex/seeded-rivers`.

The v18 generator searches low ground toward a boundary outlet, rounds
terrain-driven bends, varies the channel width and blends the locally graded
bank into existing ground. It preserves every fine triangle used by dry
trails and excludes camp reserves and approaches. Suitable trail intersections
reuse the existing wooden crossing and slope validation. Unsuitable channels
fall back to the pond generator. V18 seed 10 is a pond and seed 63 is dry.
The accepted v17 seed 2 remains available via the generator query parameter.

The final production preview showed seed 42's full river in overview, rejected
ignition on open water and finished with 20 evacuated, zero lost and zero
trapped in 131.45 simulated seconds (A*, Local, ignition (32,94)). Reset
restored 20 waiting. Generating seed 63 then seed 42 restored the channel.
The preview also loaded the accepted v17 seed 2 pond. Automated traces
tracked an agent from bank (62,48) to (68,48) through every deck cell by
63.00 simulated seconds with each planner and verified full evacuation.
The 28-test focused suite, production build and diff check passed. Human
visual review of rivers remains pending.

Follow-up: seed 42 has no fuel-to-deck contact edges. Seed 22 ignition
(66,45) transfers from forest to deck (67,45), which burns and collapses.
This was verified by a deterministic fire trace.


## River follow-up on November 22

The user reported that the v18 manual river checklist passed on
`codex/seeded-rivers`. This feedback applies to the reviewed build. The
new fallback remains uncommitted for review.

Audited both approaches on six river bridges across seeds 1, 2, 18,
22 and 42. Three of the 12 approaches had eligible vegetation edges.
Seed 2 in the river profile has contact (41,41) → (40,41), seed 18 has
(37,57) → (37,58), and seed 22 has (66,45) → (67,45). In the other
approaches, adjacent cells were water or bare ground. There were no
height-only rejections in this small sample. Checking rendered deck
vertices and woodland model footprints found no deck-to-cell mismatch.
Seed 42 has bare trail at both ends and wet cells along each side.
A deterministic seed 22 trace ignited bank forest (66,45), then the deck
at (67,45) burned at 2.00 seconds and collapsed at 20.00 seconds.
The contact rule, road fuel and water boundaries were not expanded.

Consecutive seeds 0–23, with one first rejection counted per failed
candidate. Run `node scripts/auditRivers.mjs 0 24 --legacy` for v18 or
`node scripts/auditRivers.mjs 0 24` for v19.

| Result | V18 | V19 |
| --- | ---: | ---: |
| River attempted | 18 | 18 |
| River accepted | 5 | 6 |
| Intended pond | 3 | 3 |
| Intended dry | 3 | 3 |
| Attempt replaced by pond | 13 | 12 |
| Attempt replaced by dry | 0 | 0 |
| Generation failure | 0 | 0 |

Leading original candidate rejections were bent or branched wet trails
(179), camp or facility setbacks (150), and lateral trail junctions (25).
The v19 retry tapers the channel locally around a rejected crossing only
when the original search fails. It recovered seed 23; the five accepted
v18 river layouts in the sample remained eligible on the original search.
Seed 42 geometry is tested against v18, and seed 2 in v17 still replays the
accepted pond. Many candidates remain unsuitable after the extra retry.

The 29-test focused run and separate seed 23 regression passed, along with
the production build and final diff check. Seed 23 retains routes for all
20 spawns under both planners and passes the existing slope validator.


## One-cell wooden approaches

Both seed 42 banks qualified, so v20 converts (62,48) and (68,48) from
existing dry trail to the same wooden deck data as the rest of the crossing.
Seed 42 test: ignition (62,47) catches (62,48), or ignition (68,49) catches
(68,48), in separate runs. Both first light and first collapse were 2.00
and 20.00 simulated seconds, respectively. Seed 22 (66,45) still lights
(67,45). The river and vegetation layout plus v19 replay are preserved.
New dry landings are (61,48) and (69,48). Wind and temperature are next.

All 19 focused tests, the production build and the diff check passed. Both
planners crossed the extended bridge and evacuated all 20 in the intact
seed 42 regression at (32,94). The added planks reset visually and logically.

River checkpoint records the user-reported v18 manual checklist pass.
The latest seed 42 plank ignition and collapse timings were verified in
automated runs. No separate v20 manual pass was reported.


## Assignment 6 fire weather

River and wooden-approach checkpoint: `9c643c6`. Its history records the
user-reported v18 manual checklist pass and automated v20 seed 42 timings.

Weather changes only exposure through already eligible fire edges. A burning
neighbor contributes its existing rate multiplied by
`(1 + 0.65 × windSpeed/40 × alignment) × (1 + 0.02 × (temperature−20))`.
Alignment is the dot product between the direction from the burning cell
to its neighbor and the wind's map direction. Controls bound speed to
0–40 km/h and temperature to 0–40 °C. The coefficients are illustrative
simulation settings. The default is 0 km/h and 20 °C. Reset preserves settings
and a live update applies on the next fixed step without rewriting stored
exposure. Existing fuel, contact, burnout, cooling, navigation and loss
rules still apply. The map arrow uses the camera's right and up directions
to project the actual world direction. The benchmark keeps the old neutral
settings.

Automated matched trials used the same row of forest fuel and the same
center ignition. Values are simulated seconds at equal distances of three
cells east and west.

| Trial | East | West |
| --- | ---: | ---: |
| Calm, 20 °C | 6.00 | 6.00 |
| Toward east, 40 km/h, 20 °C | 3.75 | 17.25 |
| Toward west, 40 km/h, 20 °C | 17.25 | 3.75 |
| Toward east, 20 km/h, 20 °C | 4.65 | 9.00 |
| Toward east, 20 km/h, 0 °C | 7.65 | 14.85 |
| Toward east, 20 km/h, 40 °C | 3.30 | 6.45 |

At 40 km/h, reversing eastward wind to westward at 0.50 s kept stored
exposure. The immediate west neighbor caught at 1.65 s and the east
neighbor at 3.90 s. Neutral seed 42 ignition (62,47) still lit plank (62,48)
at 2.00 s and collapsed it at 20.00 s. For the browser landmark trial, the
same plank caught at 1.25 s with southward wind and 5.75 s with northward
wind, both at 40 km/h and 20 °C. These times are automated measurements.
Flexible navigation is next after weather review.

Production preview showed km/h and °C, updated the map arrow when changing
direction, and accepted a wind reversal and temperature change while seed
42's selected fire remained burning. Reset restored 20 waiting agents
while preserving northward 40 km/h and 40 °C. Console was clear. Camera
orbit projection was verified in the automated camera test. The 50-test
focused run, production build and diff check passed. Weather is uncommitted
on `codex/seeded-rivers`.

The user accepted the weather checklist. This checkpoint records that
acceptance alongside the automated weather timings and qualified browser checks.

## Assignment 6 — Flexible navigation

Weather was checkpointed separately at **db27e5f**. Flexible is now
selectable in the Environment setup. Path-first remains the default and
the fixed benchmark mode. Ignition locks the selector; reset preserves
the selection and clears per-agent navigation knowledge.

Flexible adds slope-safe open ground and fully consumed, cooled brush.
Both planners and emergency buffer escape share that graph. Full triangle
gradients from the displayed surface bound each off-trail cell and its
connecting edges, including fine ledges between cell centers. Generated
trails retain their 20° generation limit. Existing deck entrances and
authoritative hazard checks still block open water and collapsed spans.
Local learns that brush has opened only in sensing range; Global can use
current traversability. The final result's reachability check uses the
selected mode without revealing information to agents. The settled rule
permits fully consumed, cooled brush under the 40° limit and keeps cooled
forest blocked. The 50° prototype is unchanged.

The automated seed 42 comparison uses Local Awareness, A*, calm wind,
20 °C and ignition (32,94). Both modes evacuate all 20. Flexible leaves
the trail network at (37,21) at 9.70 simulated seconds, in a clearing
north of the northwest safe camp, and finishes at 96.00 s. Path-first
stays in the network and finishes at 131.45 s. The rendering regression
checks the agent instance against sampled ground height at that crossing.

Production preview loaded seed 42 with Path-first selected by default.
Browser automation selected Flexible, ignited (32,94), observed the
locked selector, then reset to 20 waiting with Flexible still selected
and unlocked. No console errors were captured. Route differences,
slope limits and collapsed-crossing safety were verified in automated
simulation checks. The 62 focused tests, production build and Git diff
check passed. Human visual review of the matched routes is next.

### Flexible review — seeds 7666 and 645

The original ignition coordinates and seed 645 weather were unavailable.
The following controlled replays used the v20 map and 50 ms simulation
steps. Times and counts below are automated evidence.

**Seed 7666:** Local, Flexible, wind toward east at 40 km/h, 20 °C,
ignition (72,13). Both planners sent agent ID 7 toward the lake. At
4.65 s from (67,15), Local still had a nominal route to either camp
(191 steps to Camp 1 and 126 to Camp 2); the actual graph already had
neither. At 4.70 s the agent sensed the closure and stopped at (67,15).
At that same tick both knowledge views, tested with both planners, had
no route to either camp. Flood fill found a single hazard boundary on
the agent's side, trail cell (71,15). It was unburned but buffered by
burning deck (72,14) and vegetation (72,15). The agent's own cell was safe,
so buffer-escape permission did not apply. The first bridge section had
collapsed by 20 s. At the 150 s observation limit both runs had 10
evacuated and 10 trapped. The first stall was a genuine closure.

**Seed 645:** Global, Flexible, calm, 20 °C, ignition (87,87), beside the
east origin's direct route. The generated east origin had seven agents.
At ignition both planners found a 22-step route from agent ID 7's spawn
(93,86) to Camp 1. A* chose (92,86) first and Dijkstra chose (93,85).
The Dijkstra replay reproduced the side-trail observation: (93,85) is
trail and (93,84) is an off-trail clearing. A* initially crossed grass
directly west of the origin.
On the frozen 3.00 s snapshot from (90,85), both found minimum costs
of 18 to Camp 1 and 53 to Camp 2.

| Time | Planner and cell | Camp / intended step | What triggered movement or replanning before the fix |
| --- | --- | --- | --- |
| 3.00 s | A*, (90,85) | Camp 1, (89,85) | That step entered the new fire buffer. The agent returned to its cell center and rerouted via (90,84). |
| 4.00 s | A*, (90,84) | Camp 1, (89,84) | Cells farther along its path became buffered. The revised route still used (89,84) first. |
| 5.00 and 5.50 s | A*, (89,84) | Buffer escape, (89,83) | Unrelated new buffers at (84,89) and (84,84) aborted a still-legal escape and pulled the agent back. |
| 6.25 s | Dijkstra, (87,83) | Buffer escape, (87,82) | New buffers elsewhere triggered the same unnecessary turn-back. |

Before the fix agent 7 stayed long enough for (89,84) to ignite at 7.40 s
in the A* replay. A* finished with 19 evacuated and 1 lost; Dijkstra
finished with 20 evacuated. The correction keeps Flexible agents on a
still-valid buffer escape. A changed exit or a directly hazardous step
can still invalidate it. The focused regression covers both planners
and awareness models, including rejection of a newly hot next step.
Applying the correction to Path-first changed a historical v5 replay
time, so the correction is scoped to Flexible. Under the controlled
seed 645 settings, both planners finished with 20 evacuated at 94.70 s
after the fix. The user's original two-of-ten outcome was not reproduced.

All 52 focused tests passed, including the historical Path-first replay
timings. The production build and Git diff check passed. Manual replays
of these two controlled cases remain open for review.

### Assignment 6 · Kenney humans, body clearance and camp settling

The user confirmed the original hiker scale, grounding, bridge crossing
and reset checks. Manual review of the Kenney replacement and camp
settling is pending. Flexible navigation, its escape correction and the
opt-in grass exposure trial retain their existing review status.

- The normal simulator loads Kenney Blocky Characters 2.0 civilian
  `character-a.glb` (CC0), with the original `static` and `walk` clips
  and atlas. The character is 0.494 world units tall. Independent gait
  phases follow actual displacement, with sampled terrain and deck boot
  grounding. The rig and license details are recorded in
  [human agent art](human-agent-art.md).
- Generated camp sessions use actual body clearance on each proposed
  step. Contact can cause a queue or a short pass. Other steps keep their
  ordinary movement. All movement remains subject to the existing graph
  and hazard checks. Safe arrivals count at the assembly area, then walk
  to reserved shelter, tent or overflow spots, including after results.
  Reset clears reservations and pose history.
- Automated seed 42, Local / A* / Path-first, calm at 20 °C, ignition
  (32,94): the west bank was reached at 63.70 simulated seconds. All 20
  evacuated at 168.85 s versus 131.45 s in the previous no-yield replay.
  The measured minimum active body-center separation was 0.184 world
  units. All 20 settled after arrivals, using table positions, tents and
  open overflow. The model/traffic, human art, Flexible, grass exposure,
  scene lifecycle and river suites passed 36 focused tests. Production
  build and diff checks passed.
- Browser preview recognized (32,94), showed 20 evacuating at ignition
  and restored 20 waiting on reset and regeneration with a clear error
  console. The deterministic browser frame sequence shows a cabin group,
  bridge gait at 62.00/62.20/62.40 s, an agent entering an open tent and
  a reserved shelter-table position. No new benchmark was recorded.

### Assignment 6 · Live gait, civilian roster and camp presentation

- The playable seed 42 production preview reproduced the sliding look
  with the browser's reduced-motion preference enabled. The previous
  ready-to-walk pose stayed static while the agent translated. Reduced
  motion now blends the distance-driven gait with the standing pose.
  The full gait keeps its distance per stride, with slightly stronger
  arm motion for readability. The live instance tracked across the
  bridge alternated both arms and legs. A second agent held a standing
  pose while the queue stopped and resumed its gait after the pause.
- Six original Kenney Blocky Characters 2.0 civilian models and their
  matching atlases are used under CC0. Every origin has a deterministic
  mix. Scale, slope and deck grounding, independent phases and reset
  are covered by focused checks. The standing height is still 0.494
  world units. See [human agent art](human-agent-art.md).
- The original A-frame geometry and proportions are restored. The path
  passes beside its center seam and the actor leans through the opening.
  In the live preview the tent occupant was visible while entering and
  hidden after reaching the interior. One overflow occupant per camp
  can stroll once all agents have terminal states. These short walks
  pause and use the same prop, reservation and body-clearance checks.
  The automated seed 42 replay still recorded 20 evacuated at 168.85 s
  and reset to 20 waiting. The 36 focused tests passed.
- Live production captures followed continuously moving agent 9 around
  57–64 s and agent 5 through the west-side queue around 89–111 s.
  The production replay recorded 20 evacuated at 168.85 s. After Inspect,
  an overflow occupant strolled around 186–189 s with the result unchanged.
  Reset showed 20 waiting, and the final production preview generated
  seed 42 without console errors. Production build and diff checks passed.
  Captures are stored outside the repository. Human review of the new
  presentation remains pending.

### Local replanning near the collapsed crossing on seed 38618

- Replayed the reported v20 scenario using Local awareness, Dijkstra,
  Flexible, southwest wind at 40 km/h, 20 °C and ignition at (39,56).
  At 95 s an agent routed back toward bridge cell (44,58) after its
  retry marked the already observed collapse as uncertain. Confirmed
  eligible off-trail routes reached the fuel-free camp border, but the
  closer route relied on cooled brush the agent had yet to observe.
- Local agents now remember witnessed deck gaps until reset. They
  still retry temporary fire and heat warnings, and still learn about
  cooled brush through local sensing. In the automated replay all 20
  evacuated at 326.30 s. Before the fix two agents were still moving
  at 350 s. No new terrain, fire or exploration rules were added.

### Assignment 6 · Loss markers and survivor thoughts

- Lost civilians disappear from the character batches. One small
  low-poly skull-and-bones marker stays at each actual loss position.
  It is grounded on the terrain or deck. If a supporting section
  collapses, it drops to the visible bed/bank or the water surface,
  using the rendered water mesh. Markers stay in Inspect scene and
  clear on reset or scene replacement.
- A local bank of 60 short thoughts uses a separate seeded sequence
  per agent. Bridge thoughts require an observed bank-to-bank crossing.
  Shelter thoughts require reaching a table spot. Static bubbles appear
  on click/tap or occasionally over a visible, evacuated camp occupant.
  Each camp displays one bubble at a time. Occupants hidden inside tents
  are excluded, and reset clears the display and thought sequence.
- A controlled bridge fixture triggered a real direct-fire loss at a
  fractional cell position. It verified one marker across updates,
  its drop from the deck to the water and clearing on reset. A second
  trapped agent produced no marker. The 29 focused tests and production
  build passed, including a seed 42 tap/auto/Inspect/reset check with
  the existing 20 evacuated at 168.85 simulated seconds. In production
  preview, clicking a visible survivor at SAFE 1 displayed their
  thought. Fire, routing and results rules were kept unchanged.
- Playable marker check: generate seed 7, choose Local, A* and
  Flexible with calm wind at 20 °C, then ignite (71,51). The
  automated replay observed a loss at (73,51) at 4.00 s. Production
  preview reproduced losses and showed the ground markers by Origin 1.
  It also confirmed automatic and clicked thoughts at SAFE 1, a click
  in Inspect after the unchanged seed 42 result, and reset to 20
  waiting with zero lost and no bubbles. The error console was clear.

### Assignment 6 · Lake-side route diagnosis

- The screenshot's seed and ignition are unconfirmed. The controlled comparison
  used historical v20 seed 7666, ignition (72,13), A*, Flexible, Local, calm
  wind and 20 °C, with body clearance enabled.
- At 4.65 simulated seconds, agent 7 at (67,15) planned a route to either
  camp with its observed hazards, but neither was legal on the actual map.
  At 4.70 s it became trapped as it observed the buffer over the approach
  (71,15), a 5.2° trail cell. The buffer came from the burning deck (72,14)
  and forest (72,15). It moved again during buffer escape at 8.50 s.
- The deck (72,14) collapsed at 20 s. Cooled brush (71,16) became physically
  eligible by 40 s, but could not reconnect around the water and forest.
  Forest (72,15) and (72,16) remained blocked after cooling. Later the
  tracked agent was labeled Evacuating but was stationary while yielding
  to agent 5 near (68,14). The lost deck was beyond its sensing radius.
  Its Local graph could still see an optimistic route. The actual graph
  had neither camp reachable through the end of cooling at 292.35 s.
  The comparison ended with 10 evacuated, none lost and 10 stranded.
  No routing defect was reproduced, so this increment leaves the rules alone.

### Assignment 6 · Survivor thoughts at different zoom levels

- The 60-line seeded bank includes everyday fear, uncertainty and relief.
  Bridge and shelter thoughts still require a recorded crossing or table
  arrival. Selection filters the eight most recently shown lines where
  alternatives exist. Visible evacuated camp occupants remain the only
  speakers, with one display per camp and tent occupants excluded.
- Readable cards narrow as projected survivor size decreases. At overview
  the card becomes an ellipsis button, which opens the same thought at
  readable size. Presentation is static and separate from simulation time.
- Production preview verified the historical seed 42 run at (32,94):
  20 evacuated in 168.85 simulated seconds, readable close and overview
  thoughts, an opened thought within the 430 px layout, and a readable
  thought in Inspect scene after results. The browser error log was
  clear. The rotated camera projection was verified in the focused test.

### Assignment 6 · Terrain-shaped waterways

- `forest-waterways-v21` uses seeded basin shapes aligned to lower local
  ground, lowland edge-to-edge rivers and inlets with a level join into a
  lake. A broad winding reach provides an additional river form. Tributaries
  and oxbows are deferred. Banks and water share the sampled fine terrain
  triangles. A shoreline cell with partially visible water is conservatively
  reserved as a whole cell for ignition, spread and movement, except where a
  wooden deck provides a crossing.
- Overviews use seeds 8 (narrow valley lake), 2 (asymmetric basin),
  0 (cove), 3 (edge-to-edge reach), 6 (lake inlet) and 10 (broad winding
  reach). Seed 65 is a separately checked intentional dry map.
- Consecutive seeds 0–31 produced 6 valley lakes, 11 asymmetric lakes,
  8 cove lakes, 1 edge-to-edge reach, 3 lake inlets, 2 winding reaches,
  zero dry maps and 1 generation failure. Of 18 intended channels,
  6 retained a river (3 via an alternate channel form), and 12 fell back
  to a lake. There were 13 intended lakes and one intended dry seed.
  The dry target, seed 30, failed historical v20's base-map generation
  as well, before water placement. It retains the current map.
- Common rejected candidate checks in the same sweep were bent or
  branched wet trails (621), camp/facility setbacks (386) and lateral trail
  junctions (211). These count candidate failures, not seeds. Bridgeable
  approaches and protected areas still limit river frequency.
- Historical pond, crossing and bank-ignition replays remain selectable
  as v17, v18, v19 and v20. Sixty-four focused tests across two runs,
  the production build and the whitespace check passed. The tests cover
  visible-water picking and blocked wet cells, routes from all spawns,
  deterministic seed replay,
  historical bridge contact/burnout/reset, and survivor card/indicator
  switching without changing the seed 42 evacuation outcome.
- The production preview displayed seed 6's inlet and rejected ignition
  on its open water. No browser errors appeared. Human review of the
  water shapes and mouse-driven orbit remains pending.

### Assignment 6 · Opt-in terraced valley

- `?generator=terraced-valley-v22&seed=5` runs in the normal simulator.
  The regular URL and explicit `?generator=forest-waterways-v21` retain
  v21. The new profile samples a seed-specific low valley, occupied middle
  shelf and high ridge on the existing 104×104 logical grid and 257×257
  surface. It reserves the inlet, basin and straight deck corridor before
  choosing settlement sites. Seed 12 has the perpendicular valley
  orientation and a wider crossing. Seed 30 is dry.
- Continuous alignments are intersected with grid edges to derive trail
  occupancy and one steering point per traversed cell. The same points
  drive the tread mask and Path-first walking. Terrain validation checks
  every complete trail face and crossing against 20°. Gentle shelf paths
  and broad bank bends are demonstrated here. A ridge-access switchback
  through rough upland is outside this demonstrated layout. Flexible
  navigation still uses its existing 40° rules and logical grid.
- Seeded worn turf, compacted earth and woodland shoulder litter blend
  into the existing substrate. Local CC0 Nature Kit assets
  `rock_smallFlatB.glb`, `rock_smallA.glb`, and `rock_largeA.glb`
  serve as pebbles, medium stones, and blockers. Local slope and relief
  inform clustering in the spirit of the original terrain studies. Original
  cabin, bunkhouse and ranger station variants use the verified origin
  footprints. Camps retain their round layout and setbacks.
- The existing Gaea 512×512 Sandstone Butte export was inspected as an
  offline reference for a broad crest and lower channels. The valley uses
  procedural terrain and existing landform blending code. This pass
  produced no new Gaea export and imports none of that data into v22.
- Consecutive seeds 0–31 produced 18 river-to-lake layouts, eight valley
  lakes, five asymmetric lakes and one intentional dry map. None fell
  back or failed generation. There were 14 maps with two origins and 18
  with three. Every map had two camps and all 20 spawns reached at least
  one camp at setup. The same sample's v21 audit had 12 river-to-lake
  fallbacks and one base-map failure.
- The seed 5 replay uses ignition (43,0), Local, Path-first, calm and
  20 °C. Both A* and Dijkstra reached the far bank at 31.75 simulated
  seconds and evacuated all 20 at 143.45 simulated seconds in automated
  replays. The production browser matched that A* outcome, captured the
  live bend and crossing, rejected water ignition, reset to 20 waiting
  and displayed seeds 6 and 12 without console errors. The opt-in closer
  limit retains a floor above the terrain. A pointer-event regression
  checked close orbit, reset and terrain/deck picking. The 42 focused
  tests, production build and whitespace check passed. Visual acceptance
  remains pending.

### Assignment 6 · v21 terrain and tread review

- The opt-in `waterways-tread-v23` uses the exact v21 terrain and water,
  including the 257-corner displayed surface and original bridges.
  It retains 20 agents and the closer camera. If v21 supplies a third
  camp, v23 keeps the first two and leaves the former clearing nonfuel.
  Original trail links through that ground remain connected.
- In v22, `compose().shelf(u,v)` adds its ridge height everywhere
  `smooth((flank-ridgeEdge)/9)` saturates. The ridge stretches along the
  whole longitudinal axis because its formula has no end taper.
  The 9-cell rise, 17-cell middle transition, and boundless ridge
  topology are fixed. Axis, direction, side, shelf width, ridge height,
  sine phase and small noise are seeded. The v22 generator stays intact.
- The before-ignition v22 view revealed the logical-cell earth fill
  beneath the curved tread. Its coverage mask also changed strength
  abruptly across cell edges. The v23 branch removes the full-route-cell
  color override and evaluates the joined tread and wear continuously.
  Curves stay inside existing slope-checked cells with pinned bridge
  banks and one shared waypoint at every junction. The matched v23
  0/10/60 s views show that neighboring fuel still burns and cools by
  logical cell while the nonfuel tread stays visible.
- Inspected five original CC0 Kenney GLBs. The native dimensions of
  `rock_smallFlatB`, `rock_smallC`, `rock_smallA`, `rock_largeA`,
  and `rock_largeC` range from 0.361 to 1.064 along their longest plan
  axis. Review pebbles use 0.035–0.097 world-unit radii. Medium stones
  use 0.10–0.175. Cluster seeds follow trail shoulders, water banks and
  exposed low/high relief. Remaining boulder blockers fit inside their
  0.5 m cells. Undressed v21 rock footprints become nonfuel clearings
  and are still subject to the existing Flexible terrain limit.
- Six consecutive seeds (0–5) retained identical elevation and water
  versus v21 and all 120 spawn routes. Both planners crossed in seed 1
  with ignition (30,0); the reference A* hiker reached the opposite bank
  at 16.50 simulated seconds. The production browser showed hikers on
  the deck and beyond it and reset to 20 waiting. The matched captures
  used actual terrain rendering and fixed simulation steps for fire.
  The 31 focused tests, production build and diff checks passed.
  The preview remains local for visual acceptance.

### Assignment 6 · Grounded Kenney rocks

- The opt-in `waterways-rocks-v24` starts from the v23 terrain, waterways,
  trail graph, camps, buildings and fuel layout. The slab pose uses the
  displayed surface normal and a seeded rotation around it. Larger rocks
  use underside points from the actual GLB geometry to choose a seat, cap
  downhill gaps and reject locations that would swallow their silhouette.
  The projected mesh footprint reserves every intersected cell for a
  blocker. Decorative pockets add no collision. New blocker footprints
  stay on nonfuel ground away from trails, decks, buildings and setbacks.
  Off-trail permissions can change where a boulder footprint changes.
- Downloaded and inspected six official Kenney packs (Mini Forest, Mini
  Dungeon, Graveyard Kit, Mini Arena, Fantasy Town Kit and Modular Cave
  Kit) and inspected the existing Nature Kit archive. Full archives and
  unused comparison meshes are outside the shipped app. v24 uses nine
  models. Five are new imports across the first, second, third and fifth
  packs above. Four reuse Nature Kit copies. The originals, exact
  filenames and license notices are recorded in
  `public/rocks/kenney/SOURCE.md`.
- Candidates for a later origin pass: Mini Forest's
  `building-structure.glb`, `building-platform.glb` and
  `building-roof.glb` for a ranger shelter or raised porch. Fantasy Town
  Kit's `pillar-wood.glb`, `stairs-wide-wood-handrail.glb`,
  `balcony-wall-fence.glb`, `wall-wood-door.glb`,
  `wall-wood-window-shutters.glb`, `roof-gable.glb` and
  `roof-gable-end.glb` are candidates for a cabin or porch kit.
  This review made no building edits.
- Browser renders used the same downhill viewpoints in v23 and v24 at
  seed 1 around (99.8,60.6) and (95.5,54.8). The bank replay shows the
  Fantasy Town `rock-wide.glb` blocker around (28.5,48.4) beside hikers
  at 22.50 simulated seconds. The mesh was fitted to a nominal 0.73 m
  width before rotation and occupies six logical cells.
- The 22 focused tests, production build and whitespace check passed.
  Seeds 0–5 each retained all 20 initial spawn routes. The seed 1
  Path-first bridge replay matched v23's sampled positions and states.
  The normal v24 simulator accepted the replay ignition and reset to
  20 waiting with a clean browser error log. Visual acceptance remains
  pending.

### Assignment 6 · Large rock formations

- User accepted the v24 ground-stone variety on gentle terrain. Large
  boulder scale and pointy fragments on steep faces remained open.
  `waterways-outcrops-v25` is an opt-in review on the same v24 terrain,
  fuel, trails, waterways, camps and buildings. v24 remains replayable.
- Five of the six large candidates in the contact sheet were absent from
  v24. The bank-side `rock-wide` at seed 1 (28.47,48.36) had a nominal
  0.73 m plan width and measured 0.74 × 0.50 × 0.51 m after rotation,
  with only 0.28 m exposed above the slope. The hiker stands about 0.49 m.
  The old single-cell width targets and bank retry caps limited scale.
  The steep-slope fit also accepted a placement based on its highest
  exposed vertex, which allowed isolated tips.
- v25 leaves loose stones off continuous steep faces and retains original
  gentle-ground poses where no new formation overlaps. Outcrops align
  across suitable slopes with their backs embedded and need a connected
  exposed face before placement. Boulders use several underside points
  and retain most of their height above the support. Both use uniform
  native scale and reserve their projected multi-cell footprint. Sites
  that intersect permitted trails, entrances, camps, bridge approaches,
  water or fuel are skipped. Flexible off-trail routes can change where
  the blocker footprint changes.

| Model | Native width × height × depth (m) | Sheet target plan width (m) | Example v25 world bounds (m) | Example seed and grid position |
| --- | --- | --- | --- | --- |
| Mini Forest `rocks-low` | 1.00 × 0.52 × 1.00 | 0.95 | 2.38 × 1.03 × 2.38 | 0 (36.51,33.63) |
| Mini Forest `rocks-high` | 1.00 × 1.00 × 1.00 | 1.06 | 1.67 × 1.31 × 1.67 | 1 (83.58,47.52) |
| Mini Forest `rocks-ramp` | 1.00 × 0.50 × 1.00 | 1.05 | 1.86 × 0.76 × 1.66 | 1 (96.45,60.51) |
| Graveyard `rocks-tall` | 1.03 × 0.59 × 1.02 | 0.80 | 1.44 × 0.83 × 1.45 | 2 (87.41,6.39) |
| Fantasy Town `rock-large` | 1.67 × 1.16 × 1.55 | 0.86 | 1.40 × 0.97 × 1.29 | 1 (19.40,27.37) |
| Fantasy Town `rock-wide` | 1.09 × 1.02 × 1.57 | 0.88 | 1.08 × 0.84 × 1.16 | 1 (15.37,38.63) |

- Seeds 0–5 used all six models across the sample. Seed 2 had no qualifying
  outcrop and retained two large boulders. The seed 1 screenshots use
  matched downhill cameras for the two reported slopes, a standing Kenney
  hiker placed beside `rock-large` for scale, and an oblique view of
  `rocks-high`. The playable preview loaded v25 with 20 waiting agents
  and no browser errors captured. Human visual review is pending.
- The 10 focused tests passed. All 120 initial Path-first spawn routes
  survived across seeds 0–5. Seed 1 at ignition (30,0) matched v24's
  positions and states through 22.50 simulated seconds with both A* and
  Dijkstra. The first A* bank-to-bank crossing remained at 16.50 s.
  The production build and `git diff --check` passed. The build emitted
  Vite's chunk-size warning.

### Assignment 6 · Modular origins and interior departures

- `waterways-origins-v26` layers five seeded building designs onto v25.
  It keeps elevation, water, rock placement, existing trail cells and the
  two round safe camps. Origin footprints and doorway approaches can move
  to fit gentle sites. A site cannot consume an existing trail, rock,
  bridge approach or camp reservation. The selected building roster
  must hold 20 before any occupancy is assigned. The generator tries
  different feasible rosters or sites and reports a generation failure if
  all the bounded attempts fail.
- The visible designs include a trail cabin, a porch lodge, a transverse
  bunkhouse, a two-floor lodge, and a ranger lodge with a lower staff wing.
  The imported Fantasy Town Kit shutter panels and timber pillars are CC0.
  Original shell geometry leaves a 0.45 m wide, 0.72 m high opening beside
  the 0.49 m hiker. See `public/origins/kenney/SOURCE.md`.
- All waiting hikers have distinct physical positions inside their
  assigned building. Each walks from its queue position through the
  opening at walking speed. A doorway hazard pauses the queue. Body
  clearance applies while departing and the planner takes over at the
  trail entrance center. Reset reconstructs the same roster and positions.
  Two-floor buildings share a ground-floor exit aisle; there is no
  room-by-room or staircase simulation. Departure time is part of v26
  evacuation timing. Historical replays remain separate.
- Consecutive seeds 0–9 had 200 valid initial spawn assignments. Every
  building had a distinct design on its map and stayed within capacity.
  Seed 0 had bunkhouse 9 of 8–12, cabin 3 of 3–5, and two-floor lodge
  8 of 8–12. Seed 2 had woodland lodge 7 of 6–7 and ranger lodge 13 of
  9–13. The 13 focused tests passed, including seed 0 at (98,0) with A*
  and seed 2 at (65,0) with Dijkstra. Both saw 20 independent doorway
  crossings, all 20 evacuated and a deterministic reset. Historical v25
  bridge and the existing civilian and camp tests also passed.
- Captured all five silhouettes with in-world labels hidden and recorded
  a real-time fixed-camera replay at seed 0's two-floor lodge. Reviewed
  four frames from the recording that show hikers crossing the opening
  in sequence. The built simulator regenerated from seed 0 to seed 2 and
  retained 20 waiting agents with no browser errors captured. Production
  build and diff checks passed. Human visual review is pending.

### Assignment 6 · Two-kit origins, structure fire and embers

- `waterways-origin-fire-v27` preserves v26's deterministic layout,
  spawn assignments and interior routes, including the 2/2 or 3/2
  origin/camp combinations and 20 occupants. Mini Forest roofs and
  plinths distinguish its timber family from Fantasy Town's gable roofs,
  stone courses, shutter panels and porch pillars. The set includes the
  Mini Forest bunkhouse and trail cabin plus the Fantasy Town two-floor
  lodge on seed 0. Seed 2 has the Fantasy Town woodland lodge and Mini
  Forest ranger lodge and quarters. Source records and original CC0
  notices are under `public/origins/kenney`.
- Structures receive and transmit exposure only over eligible shared
  side/rear wall edges with live vegetation within 0.25 m vertically.
  The recessed front, bare cells and water do not act as bridges.
  Fire uses the existing simultaneous exposure step and wind/temperature
  weights. The building burns for six simulated seconds, then its
  footprint becomes a blocked residual hazard. It never spreads again
  from that footprint until reset. Direct terrain ignition still targets
  vegetation or an intact wooden deck.
- Loss checks use the physical footprint. The exact front threshold and
  exterior cells are outside structure danger. Assigned people still
  departing can cross an intact burning building before collapse.
  Occupants remaining inside at collapse are retired from the queue
  and counted lost once. Controlled retreat placed a public hiker just
  inside the threshold and verified loss for active fire and long-cooled
  surroundings with a still-hot ruin, in both awareness modes. Normal
  public routing continues to exclude buildings. Local agents discover
  the ruin within sensing range and do not forget the permanent hazard.
- Rendering shares irregular charcoal fragments, ash patches and red
  and orange embers with a slow glow. Ruins retain broken supports and
  fallen roof pieces within the original footprint. Ground embers clear
  after normal cooling. A collapsed bridge remains open, with cinders
  allowed on exposed dry ground and omitted over water.
- Natural seed 2 replay `(91,64)` in calm weather at 20 °C with Local
  / A* / Path-first ignited Origin 1 at 2.00 s and collapsed it at 8.00 s.
  Hikers who cleared its footprint survived. Two people caught inside
  were lost and 18 evacuated. The remaining wildland fire can finish
  after results appear. After all temporary fire and cooling settle,
  the v27 scenario clock stops while camp presentation continues.
- Browser daylight inspection included a label-free kit sheet, a
  fixed-camera sequence at 0, 4 and 46.5 simulated seconds and an
  oblique gameplay-scale ember view. The production profile loaded
  seed 2 with 20 waiting and no captured console errors. Human visual
  review remains pending.
- All 27 focused tests passed, including v26 queue replays, initial
  reachability and kit diversity on v27 seeds 0–5, controlled contact,
  natural collapse and reset, vegetation cooling, and the bridge and
  weather regressions. Production build and diff checks passed, with
  Vite's chunk-size warning.

### Assignment 6 · Vegetation burn artwork (Increment 1)

- Local `waterways-vegetation-burn-v28` is a visual profile on the
  original v27 map and settings. The v27 profile remains available.
  The saved v27 replay reproduces the reported center piles and cell
  edges. A reusable ember mesh was repeated per cell, while the ground
  shader applied a nearest-filtered fire state over the original turf
  and curved tread. Cooled cells used a solid gray replacement.
- V28 samples three separate, continuously blended burn-state weights.
  The curved tread's own coverage masks the scar near routes, and the
  original fuel tint remains a separate layer. Camp, wet and bridge
  reservations exclude the blended treatment. Origin ruins retain
  their v27 artwork and permanent heat.
- Seeded debris uses the original plant anchor, model identity and
  position. Grass leaves fine ash and sparse glow, shrubs leave stems
  and twigs, broadleaf trees retain short forks and limbs, and conifers
  retain narrower snags with tiered stubs and fine litter. A forest fuel
  cell without a modeled tree leaves ground litter. On cooling, the
  same wood and ash pieces change color as the ember glow fades away.
  Batched instances draw only accumulated remains, and reset removes
  them. These effects never affect collision or navigation.
- Fixed seed 2 replay at (91,64), Local / A* / Path-first, calm and 20 °C,
  matched v27's fire-state transition ticks and sampled hazard masks
  over 100 simulated seconds. The replay finished at 78.95 s with 18
  evacuated and two lost in both versions. The focused suite passed 21
  tests, including brush reopening and persistent bridge gaps. The
  production build passed with Vite's chunk-size warning.
- Matched browser views cover fork (86,59) at 0, 25, 40 and 53 s and
  close-ups of grass (84,65), brush (91,68), broadleaf (93,65) and
  conifer (92,69). The 1250×640 browser overview at 110 s includes
  1,722 cooled cells. The fixed-camera render-only check sampled 120
  frames on the local browser, with a 6.90 ms median and 7.00 ms p95.
  This is a short responsiveness observation for one view.
- Production browser smoke picked (93,64), reached burned-hot, then
  reset to 20 waiting. Regenerating seed 0 and returning to seed 2
  kept v28 active with no captured console errors.
- The user accepted v28 vegetation visuals on November 24. Remaining
  uniform ember spacing is deferred. V28 remains available for replay.

### Assignment 6 · Origin collapse review (Increment 2)

- Local `waterways-origin-collapse-v29` derives from v28. Seeded finish
  combinations retain each origin's architectural kit and differ within a
  map. The layout, camps, occupancy and doorway geometry carry over.
- Interior danger starts 7.5 simulated seconds after ignition. A hiker
  who already reached the sill is outside the interior cutoff. Any occupant
  still inside is lost once and removed from the exit queue. Burning and
  hot ruins remain lethal on entry. The outgoing fire exposure window
  stays six seconds to preserve surrounding fire behavior.
- Design-specific collapse durations after ignition are 18 s for the cabin,
  22 s for the woodland lodge, 24 s for the bunkhouse, 27 s for the loft and
  29 s for the ranger design. Ruins retain selected parts of the original
  structure and seed irregular pockets of persistent heat under debris.
- Automated seed 2 replay at (91,64), Local / A* / Path-first, calm at 20 °C,
  caught the woodland lodge at 2.00 s, made the interior lethal at 9.50 s
  and collapsed it at 24.00 s. A late occupant crossed the sill during the
  additional 1.50 s and survived. The result at 78.95 s was 19 evacuated and
  one lost, compared with 18 and two in v28 at the same completion time.
  A second browser comparison shows the seed 0 two-floor lodge, naturally
  ignited from (13,64) and collapsed at 29.00 s.
- All 24 focused regressions passed. They cover loss at the cutoff, safe
  sill and exterior behavior, time-step replay, distinct ruins, persistent
  heat at completion, reset, and existing origin, vegetation and bridge
  behavior. Production build passed with the existing chunk-size warning.
  The production preview loaded v29 seed 2 with 20 waiting and no captured
  console errors. Browser evidence includes a fixed-camera 3× recording of
  the lodge through collapse and matched intact and collapsed views of the
  two ruin designs.
  Human review of v29 is pending. Panic and route choice are outside this
  increment.

### Assignment 6 · Hiker responses (Increment 3)

- Local `waterways-hiker-response-v30` keeps the same layout and building,
  fire and terrain data as v29. The older profile remains available.
  The production preview loaded v30 seed 0 with 20 waiting hikers and no
  captured console errors.
- In the v29 baseline replay, seed 0 at (53,39), Local / A* / Path-first,
  calm at 20 °C, the advancing fire buffered hiker #2's next step (58,38)
  at 8.00 s. Hiker #2 centered at (58,37) and, once buffered, used the
  existing emergency exit toward (58,36). Hiker #4 briefly backed toward
  the occupied waypoint when Local information changed during an escape.
  V30 retained #2's composed turn and kept #4 on the legal escape instead
  of centering again. At 43.65 s, fire near (37,58) blocked hiker #19's
  next step (36,58), prompting the one-second raised-arm cue.
- The visual response uses a seed, hiker ID and encounter draw. Nearby
  burning fuel must account for the block. Local sensing still gates the
  source. The cue leaves walking and grounded foot placement intact.
  Reduced motion holds the arm pose for the cue's duration.
- A* and Dijkstra still choose safe minimum-cost routes. When routes tie,
  the first differing direction determines the result using a fixed
  preference per hiker. On the controlled fork, both planners returned
  either eight-edge route depending on preference. Both took the single
  legal exit when the other was blocked and reported no route when both
  were blocked. The displayed generated replay demonstrates fire reactions,
  with the equal-cost split established by the controlled fixture.
- All 28 focused tests passed, covering deterministic reset replay,
  close versus unrelated fire, escape stability, bridge and water barriers,
  yielding, Flexible navigation, and v29 doorway and loss accounting.
  Production build passed with Vite's existing chunk-size warning.
  The browser capture shows both encounters at gameplay scale and normal
  speed within each shot. Human review of the cue remains pending.

### Assignment 6 · Playtest interface

- The main simulator uses a step-specific action panel, a collapsed
  Evacuation setup section with optional explanations, and a separate
  Map & fuel disclosure for inspection and technical details. A* remains
  the default. Run status replaces setup actions after ignition and shows
  the locked choices. New scenario uses the current replay profile.
- The five-step optional tour covers map movement, ignition, weather,
  outcomes and replay. Pan and Orbit accept ordinary drags. Zoom buttons,
  wheel, pinch and focused keyboard controls use the same camera bounds.
  The shared map input recognizes taps for ignition and survivor thoughts.
  Drag, pinch and canceled input do not trigger either action.
- The production browser completed the v30 seed 2 replay at (91,64)
  from entry through results, inspection and reset at 1440×900 and
  390×844 viewport sizes. Both runs used Local / A* / Path-first and
  changed weather during the run to 1 km/h east and 21 °C. They
  reached results at 78.95 s and reset to 20 waiting. Desktop verified
  Dijkstra selection, left-drag pan and orbit, zoom and water rejection
  with the details closed. At phone width all five tour highlights stayed
  visible, outside-map scrolling worked, and the map and current action
  shared the first screen. No console errors were captured.
- All 41 focused tests passed, including synthetic touch taps and pinch,
  prevention of ignition or thoughts after drags, keyboard focus, lifecycle,
  fixed fixture timing and the original v30 response replay. Production
  build and diff checks passed with the existing Vite chunk size warning.
  The phone browser pass used a portrait viewport with mouse input.
  Physical phone pinch, touch targeting and trackpad feel remain for
  human validation.

### Assignment 6 · Public playtest

- The public playtest ships the v30 simulator snapshot from
  `5a99b6f` at `/FireFront/assignment-6/`. Assignment 5 remains at
  `/FireFront/`. The only change on public main was Pages packaging
  in `da1a1e2`. Actions run 45505744266 succeeded.
- The production build uses `npm run build -- --mode playtest --outDir
  dist/assignment-6` and opens seed 2. The published feedback form sits
  beside the simulator on desktop and below it at phone width, with an
  external fallback link. Its frame lives outside the replaceable map
  session.
- The live browser loaded the embedded form, started seed 2 at (91,64)
  with v30 active, and retained a temporary draft across simulation reset
  and generation of seed 0. Checked the stacked layout at 390 px and
  reopened the original Assignment 5 entry. No form was submitted.
- The simulator-only URL at `/FireFront/assignment-6/simulator/` adds a
  page-level rule that hides the feedback panel and its links. It uses the
  same pinned v30 assets as the original playtest. Pages run 45534370675
  succeeded. The live clean page started seed 2 at (91,64), the existing
  playtest still displayed the form and fallback, and Assignment 5 still
  opened at `/FireFront/`.

### Assignment 6 · 144 × 144 map review

- Worktree branch `codex/map-expansion-144` starts at local v30 source
  checkpoint `ff4e4b8beff1babfc0d2bb20a23d3d1e727a5cc1`. The published
  snapshot `5a99b6fe9f929348f32e99d320532f3bb466370a` was built from
  `db27e5f6859eb59998668083a51081bbe0a493c4` plus the local source
  overlay. Rebuilding the checkpoint with the embedded published build
  metadata reproduced the published HTML, JS and CSS. The original working
  tree and public URLs were left alone.
- Local review URL uses `?generator=waterways-expanse-v31&seed=0`.
  The land spans 72 × 72 world units instead of 52 × 52. Terrain functions
  run over the full new extent with additional landform operators at the
  original physical sizes. Fine surface spacing changes from 0.2031 to
  0.2034 world units, using 355 × 355 corners. Trails span at least 105 cells
  on both axes. The larger camera frames the full extent and can pan near
  its edges. Camp footprints, trail and Flexible slope limits, bridge
  geometry, fire and movement rules remain the same.
- One sequential seed sweep over 0–7 generated eight maps on each profile
  with zero failures. A fallback means the final water kind differs from
  the requested kind, even when both are rivers. Three kinds changed on
  each profile. Two v30 rivers changed subtype and one became a lake.
  Three v31 river requests became lakes. V31 seed 1 retained an edge reach
  with three wooden bridges. Times are single wall-clock observations in
  seconds and include validation and fallback search.

  | Seed | v30 seconds | v31 seconds | v30 water | v31 water |
  |---|---:|---:|---|---|
  | 0 | 2.47 | 5.10 | Cove lake | Cove lake |
  | 1 | 4.90 | 16.66 | Meandering reach | Edge reach |
  | 2 | 0.90 | 1.69 | Asymmetric lake | Asymmetric lake |
  | 3 | 6.77 | 19.58 | Edge reach | Valley lake |
  | 4 | 0.82 | 1.96 | Asymmetric lake | Asymmetric lake |
  | 5 | 3.09 | 7.53 | Cove lake | Cove lake |
  | 6 | 2.55 | 16.41 | Lake inlet | Asymmetric lake |
  | 7 | 1.07 | 2.63 | Asymmetric lake | Asymmetric lake |

- V31 seed 0, Local / Path-first, calm at 20 °C. Click forest cell
  (139,138) in the southeast and start. The browser picked that exact
  cell and showed the adjacent cell (139,137) burning. The measured spread
  time was 2.00 simulated seconds. The trail from Origin 2 (128,131) is
  in the added land outside the centered old footprint. Hiker #9 selected
  its first exterior step there at 1.40 seconds with both planners. The
  browser reset to twenty waiting, started the Dijkstra replay, and
  regenerated seed 4 at the larger size without captured console errors.
  Automated full runs with both planners evacuated all twenty hikers by
  106.30 simulated seconds. Hiker #9 reached safety by the 99.00 s sample.
- Matched seed 0 screenshots use the same lighting, oblique direction,
  and 45° lens. Overviews frame each whole map. Both close-ups use a
  10-world-unit camera distance at Origin 1. A short browser render-only
  sample at 960 × 540 measured 6.90/7.00 ms median/p95 on both sizes,
  at the browser refresh ceiling. In Node 24.21.0, the median wall time
  to advance twenty simulated seconds was 0.70 s on v30 and 1.72 s on
  v31. This uses seed 0, A* / Local / Path-first, calm at 20 °C, and the
  nearest forest ignition to the same normalized southeast position
  (100,100 on v30, 139,138 on v31). Three post-warm-up samples excluded
  generation and rendering. The production build and diff checks
  passed, along with 32 focused regressions covering both planners, water
  and bridge barriers, Flexible movement, picking, slopes and v30 replay.
  User review on December 1 reported smooth fire spread and evacuation
  across multiple seeds on a laptop. Generate sometimes took about 3 to 9
  seconds. Mobile was untested.

#### V31 Generate delay follow-up

The laptop review above is user-reported. The local expansion checkpoint is
`1ec9a0d`. Mobile remains untested. The existing 0–7 sweep had a 6.31 s median.
Seed 0 (5.10 s in that sweep) represents the middle of the sample, and seed 3
(19.58 s) was the slowest.

Measured in the same local development browser from Generate form submission
to the first frame of the replacement scene, after interaction handlers were
installed. Times below are seconds from the matched rerun, with temporary
instrumentation removed afterward. The route and validation figures are
subsets of generator time. Waterway selection includes its own validation.
Scene setup covers the first usable scene, including placeholder rendering
while optional artwork finishes loading.

| Stage | Seed 0 before | Seed 0 with reuse | Seed 3 before | Seed 3 with reuse |
|---|---:|---:|---:|---:|
| Submit to first frame | 5.20 | 4.87 | 20.66 | 19.00 |
| Generator total | 4.39 | 4.07 | 19.85 | 18.18 |
| Fine terrain sampling | 2.27 | 2.26 | 8.09 | 8.03 |
| Slope graph construction | 0.48 | 0.49 | 1.73 | 1.73 |
| Initial endpoint fitting | 0.37 | 0.07 | 1.77 | 0.26 |
| Trail network attempts | 0.03 | 0.03 | 1.23 | 1.22 |
| Settlement and camp placement | 0.17 | 0.17 | 0.21 | 0.18 |
| Base, settlement and camp validation | 0.13 | 0.12 | 0.13 | 0.13 |
| Waterway selection | 0.12 | 0.12 | 5.88 | 5.86 |
| Scene replacement, including scene construction | 0.70 | 0.68 | 0.70 | 0.70 |

The earlier baseline pass landed at 4.06 s and 15.24 s, so wall-clock results
vary. Seed 0 tried 17 trail networks across 3 terrain candidates. Seed 3
tried 81 networks across 11 candidates, then rejected river candidates and
settled on a valley lake. Scene construction was roughly 0.5–0.7 s across
the observed runs. Most of the wait is synchronous generation.

The small follow-up reuses the fitted endpoints for each terrain candidate
during the current Generate operation. Network retries still use their own
seeded path stream and try the same candidates in the same order. Seed 0
went from 34 endpoint fits to 6, and seed 3 from 162 to 22. Terrain
sampling and the waterway search remain the largest costs on the slow
seed. There is no generator version change.

For both seeds, SHA-256 digests of the complete generated maps and of all
twenty Path-first spawn routes under each planner matched the checkpoint.
All eight focused map-expansion, terrain-trail and terrain-waterway
regressions passed, along with the production build and Git diff check.
The endpoint optimization was committed separately as `ea7963e`.

#### Local v32 terrain review

- `waterways-terrain-v32` adds a seeded `expanded-landforms-v1` composition
  on the v31 map scale and 355-corner surface. Rolling woodland varies hill
  count and relief. Basin landscapes use overlapping depressions and
  unequal shoulders. Ridge-and-shelf landscapes relate an irregular shelf
  and a broad lowland to one or two ridges. The ridges vary in position,
  span, height, cross-section, curved spine and crest position, and taper
  to the surrounding terrain at their ends. Gaea's existing 512²
  Sandstone Butte height export was inspected as a visual reference for
  broken shelves and shoulders. No height samples, masks, meshes or Gaea
  runtime are used in the generator. The authored comparison is unchanged.
- The waterway search still picks suitable low terrain and validates
  crossings, facilities and camps. On v32 only, network node pairs may be
  considered out to 43 cells (21.5 world units) rather than 38. The first
  development sweep exhausted seed 0 at the shorter cap. The longer
  candidate links must still pass the existing length, path width,
  complete-surface 20° slope and connectivity checks. Flexible traversal
  and simulation rules were untouched.
- V32 Kenney ledges/ramp pieces require an exposed mineral face with real
  downhill relief, then reuse the buried-back and exposed connected-face
  fit. Steeper faces try the low and high formations. Flat or dry cuts
  cannot receive ramp formations. Boulders, trail protection and camp
  setbacks still use their existing checks.
- Browser Generate sweep at the same viewport and camera settings, one
  submission per seed, ending at the first replacement render. The timed
  runs used the local development browser. These are single observations;
  machine load varies and the camera capture instrumentation was removed.

  | Seed | V31 seconds | V32 seconds | V31 final water | V32 final water |
  |---|---:|---:|---|---|
  | 0 | 4.06 | 5.09 | Cove lake | Cove lake |
  | 1 | 11.27 | 7.14 | Edge reach | Valley lake |
  | 2 | 2.69 | 3.05 | Asymmetric lake | Asymmetric lake |
  | 3 | 19.29 | 6.16 | Valley lake | Meandering reach |
  | 4 | 2.93 | 1.87 | Asymmetric lake | Asymmetric lake |
  | 5 | 10.67 | 7.30 | Cove lake | Cove lake |
  | 6 | 18.52 | 8.65 | Asymmetric lake | Edge reach |
  | 7 | 3.70 | 1.91 | Asymmetric lake | Asymmetric lake |

  V31 median/worst was 7.36/19.29 s, versus 5.63/8.65 s for v32.
  Both installed all eight maps and had zero generation failures.
  River requests fell back to lakes on v31 seeds 3/5/6, and on v32 seeds
  1/5. V32 seed 3 changed river subtype. The extent and existing water
  profiles are unchanged. The same seeds can choose different layouts
  because their underlying terrain and routing candidates differ.
- Manual review starts with v32 seed 0. Follow the legal trail from
  lowland (67,21) around the east side, through (121,29) and (125,51), to the
  wooded shelf at (103,55). The 140 cardinal steps rise from 1.12 to 3.14
  world units overall. Seed 4's gentler rolling woodland has about 2.98
  units of relief compared with seed 0's 6.70. Seed 6 shows an edge river
  with the shelf/ridge family. These are development-browser observations
  and measured map data. Human visual review is pending.
- All 28 focused checks passed, covering v32 seed determinism, the measured
  shelf route, both planners' all-spawn reachability, mineral outcrop
  placement, fire and agent reset, v31 replay, Flexible slopes, weather
  and wooden bridge behavior. The production build and Git diff checks
  passed. Full v31 map digests for seeds 0 and 3 matched the checkpoint
  evidence. The browser sweeps reported no console errors. Next task is visual review of the eight-seed sheet and the
  seed 0 shelf approach.

#### Local v33 summit review

- The existing `Sandstone-trial.terrain` project and Build Swarm report
  were inspected under `logs/gaea-gui-trial`. The 512 × 512 PNG16
  `export/Sandstone_Out.png` (0–21,766) exactly matches the decoded
  samples of the already prepared `public/comparison/gaea-height.u16`.
  The source is the bundled Gaea Sandstone Butte graph saved as the
  project's local trial copy. No export rerun or manual Gaea step was
  necessary. The browser fetches the existing 512 KiB height file once
  per v33 page load, with no project graph, Layers mask, Gaea runtime,
  or network terrain collection. The existing educational comparison
  provenance and restrictions apply.
- The 512-square height data is interpolated over a 28 × 20 world-unit
  ellipse near the seeded v32 ridge crest. Subtract the low-height
  reference (4,028 sample units) and fade the outer 45 percent of the
  footprint. Keep whichever surface is higher at each point. Only
  ridge-and-shelf seeds receive the summit. The existing v32 shelf,
  soil and water searches are reused. High exposed mineral faces use
  the existing nonfuel classification and outcrop fit. The summit itself
  needs no trail. All accepted routes still pass the 20° trail check;
  Flexible remains 40°. UI copy uses agents. Vegetation wind is deferred.
- Matched browser screenshots label the water surface, a usable shoulder
  and the summit (or hillside trail and hilltop on seed 4). Elevations
  use each map's existing local datum. Total relief is the final surface
  maximum minus the minimum after water carving, including the lake bed.
  It differs from v32's earlier pre-water relief records.

  | Map | Lake surface | Shoulder or hillside trail | Summit or hilltop | Final relief |
  |---|---:|---:|---:|---:|
  | Seed 0 v32 | −0.03 | 3.14 | 6.70 | 7.92 |
  | Seed 0 v33 | −0.08 | 1.90 | 14.20 | 15.65 |
  | Seed 4 v32 and v33 | 0.51 | 1.62 | 2.98 | 3.75 |

  A validated seed 0 v33 trail rises from 0.23 at (120,53) to 1.90 at
  (103,55) over 19 moves. The comparison's summit is near (76,87).
  Seed 4's heightfield, water and trails match v32.
- Generate timing used the same browser, measuring from form submission
  through the first rendered replacement frame. The v33 height file
  was already loaded. Seed 0 was the earlier representative seed, seed
  6 was the slowest v32 seed, and seed 3 was the slowest v31 seed in
  the matched sweep. Each cell below is v32 → v33. Terrain and network
  retries exclude the successful pass. Water numbers count recorded
  rejections. Settlement and camp retries were zero on every timed run.

  | Seed | Generate seconds | Terrain retries | Network retries | Water rejections |
  |---|---:|---:|---:|---:|
  | 0 | 5.99 → 6.24 | 4 → 4 | 36 → 36 | 1 → 0 |
  | 6 | 10.18 → 12.23 | 8 → 4 | 65 → 36 | 15 → 92 |
  | 3 | 7.76 → 7.35 | 0 → 0 | 5 → 5 | 85 → 85 |

  Seed 6 fell back from an edge river to an asymmetric lake. Its larger
  water search is the clearest retry difference despite fewer terrain
  and network retries. These are single browser runs per seed and do
  not isolate the elapsed time of each stage. The other two seeds showed
  much smaller timing differences. All timed maps generated successfully.
- Twenty focused automated checks passed, including both planners'
  initial routes from every spawn, the legal shoulder approach,
  deterministic sampling, gentle seed parity, Flexible slopes and
  historical bridge fire and reset. Production build and diff checks
  passed. Human visual review is pending.

#### Local v34 lakes and meaningful crossings

- The local v33 checkpoint is `da93df8`, which also captures the separate
  v32 review profile. V33 applies Gaea only when the independent
  `expanded-landforms-v1:character` draw is at least .62, selecting
  ridge-and-shelf. V33 seeds 0–31 had 15 eligible seeds and 14 generated
  maps with summits. Seed 26 exhausted the existing terrain/trail
  search before water selection. Among the other 31 seeds, 12 intended
  a lake, 4 accepted a river (3, 16, 17, 28), 14 fell back from a river
  to a lake, and one (30) was intentionally dry. Seed 16 retained a
  river feeding a lake. No intentional lake fell back to dry. The
  standalone v33 lakes covered 53–99 logical wet cells.
- The original half-lengths (5–8.6 cells) and half-widths (1.7–4.4
  cells) did not grow with the map. In a v34 trial with enlarged
  footprints, an unbounded shore-to-bed slope exceeded the existing
  2.15-unit excavation cap, and water crossing the completed network
  often hit bends or junctions. V34 caps the bed 0.85 world units below
  the water surface while preserving the bank grade and excavation
  limit. It screens wider lakes against facilities and the trail
  network before detailed carving. On some suitable layouts it anchors
  a tapered arm to a short straight span on an origin route, reserves
  the banks and rejects unplanned wet trail contacts. It proves the
  crossing's route value and records the result from the final graph.
  This pairs a new shoreline with a reserved existing trail segment
  rather than regenerating the entire trail network.
- A separate seeded draw requests ponds (24%), medium lakes (32%) or
  large lakes (44%) when choosing a standalone lake, including river
  fallbacks. Medium and large ranges are 13–18 and 23–29 cells in
  half-length before shoreline variation. Sites can step down in size
  if the terrain or trail reservation is unsuitable. Existing accepted
  rivers, inlets and intentional dry layouts keep their generation
  path. Open water and decks use the existing movement, fire and
  collapse rules.
- Matched browser reviews used a fixed oblique camera. Time is one
  Generate submission per profile per seed through the first rendered
  frame, with the Gaea source already loaded. Wet cells include the
  logical footprint beneath decks.

  | Seed | V33 → v34 wet cells | V33 → v34 Generate | Water selection |
  |---|---:|---:|---|
  | 13 | 93 → 720 | 2.18 → 2.14 s | Small asymmetric lake → large valley lake |
  | 18 | 77 → 511 | 2.39 → 2.38 s | Cove → medium broad-armed lake, with a large request stepped down |
  | 16 | 934 → 934 | 6.09 → 5.90 s | River request accepted as a lake inlet in both |

  None of the three timed maps was a river-to-lake fallback. A separate
  seed 1 check retained the river-to-lake fallback with a medium lake
  in v34. Seed 4 retained its small pond and seed 30 remained dry.
- Manual review starts on seed 13 with ignition (0,132), calm at
  20 °C, Local and Path-first. The deck runs from (97,105) to (106,105).
  The browser showed three agents on the deck at once. In fixed-step
  runs both planners moved the ten Origin 1 agents across, with the
  first reaching the opposite bank at 17.70 s and the tenth at 35.80 s.
  Origin 1 at (107,119) has a 173-step intact Path-first route and no
  route to either camp once the deck is removed. This closure check
  isolates deck loss from other fire hazards. Origin 2 retains its route.
- All 20 focused checks passed, including deterministic lakes, both
  planners and full bank-to-bank movement, the closed-deck route check,
  water ignition refusal, camp setbacks, 40° Flexible navigation and
  historical bridge fire and reset. Production build and diff checks
  passed. The v33 seed 0 map hash matched the checkpoint and the three
  clean v34 browser links opened without console errors.
- Pending increments in order are large-rock and cliff-face variety;
  tributaries, stronger meanders, oxbows and terrain-supported waterfalls
  or cascades; and continuous vegetation wind. User review accepted the
  larger lakes and working bridge and requested more shoreline variety.
  The next waterway pass should count ponds, medium lakes and large lakes
  on consecutive seeds, separating intentional lakes from river fallbacks.
  Compare two similarly sized lakes with distinct valley and cove outlines.
  Keep large bridged lakes occasional and preserve natural shore detours.

#### Local v35 mountain review

- V34 was checkpointed locally at `fc84c3e`, including the larger-lake
  and working-bridge acceptance and the outstanding shoreline feedback.
  V35 applies its terrain and rock changes to the ridge-and-shelf family.
  It varies the bench width, length and position, expands the lower apron
  and longer approach, and varies the authored summit footprint and
  orientation. The summit stays interior. The generator checks the
  bench surface, reserves one legal contour connection in the trail
  graph and protects that tread during water selection. The summit
  itself needs no trail.
- The small-stone placement pass is reused. Mountains favor lower,
  broken Kenney ledges with warmer, darker tones and varied burial.
  The tall flat-topped formation is omitted from v35 mountains.
  Large foot rocks use the existing model-fit and
  projected footprint checks. Only their fitted footprints displace
  fuel. Trail, entrance, bridge and camp cells remain protected.
- The v34 lake sizes, shapes, deck rules and fallback paths are carried
  forward. Regenerating a mountain can move lakes because its terrain
  and network have changed. Seed 13 retains the 720 wet cells, deck and
  origin-to-camp routes. Seed 4 remains gentle.
- Matched browser overviews mark the lake, contour and summit. In world
  units, seed 0 changed from −0.08 / 1.90 / 14.20 to
  −0.08 / 4.40 / 13.94. The reserved route has 28 steps. Seed 2 v35
  measures −0.08 / 4.18 / 13.93 over a 29-step contour. The seed 2
  close-up shows low rock ledges and distinct stones near the base.
- Sequential Node generation wall time, v34 → v35, one run per
  seed and profile, excluding scene creation:

  | Seed | Seconds | Trail retries |
  |---|---:|---:|
  | 0 | 4.29 → 5.17 | 36 → 28 |
  | 2 | 2.89 → 1.84 | 10 → 4 |
  | 6 | 10.32 → 7.36 | 36 → 14 |
  | 7 | 1.60 → 3.57 | 0 → 21 |
  | 4 | 1.58 → 1.67 | 0 → 0 |
  | 13 | 1.78 → 1.63 | 0 → 0 |

  All six v35 maps retained initial routes from all twenty spawns. The
  12 focused tests passed, including both planners on mountain seeds,
  full v34 seed 13 bridge traversal, v35 parity for seed 13 terrain and
  crossings, and the 20° and 40° slope checks. Production build and
  diff checks passed. The clean v35 preview links showed no console
  errors. Human terrain and rock review is pending.
- Next waterway review: tabulate pond, medium and large outcomes on
  consecutive seeds with intentional lakes separate from river
  fallbacks. Show similarly sized valley and cove shorelines and keep
  occasional large bridged lakes and natural shore routes. Tributaries,
  stronger meanders, oxbows, terrain-supported waterfalls or cascades,
  and continuous vegetation wind remain pending.

#### V36 procedural terrain baseline

- V36 starts with the v31 landform operators and combines seeded hills,
  asymmetric ridges, tablelands, terraces, flatter regions and basins.
  Gentle woodland uses lower relief and fewer added forms. Dry cuts
  follow the local uncut heights, taper at their ends and sometimes
  branch. The cut is a terrain shape, independent of water placement.
  Sandstone Butte is considered on 24% of ridge-family seeds when the
  existing 512 × 512 authored export is available. Its contribution
  is capped at 10.5 world units. The procedural composition is complete
  without that optional overlay.
- The v31 seed 2851 failure reproduced after all 96 attempts. Rejections
  came from crossing/parallel trail checks (46), inability to construct
  the node tree (10), node placement/coverage span (34), and missing a
  quadrant (6). V36 seeds slope-safe coverage in all four quadrants,
  uses 16–20 nodes instead of 21–25, and tries another bend for tree
  connections. V36 seed 2851 selects candidate zero with all 20 initial
  routes for both planners. Existing narrow-trail, surface slope, water,
  camp and nav rules still apply.
- V36 reuses the v34 lake and river assembly and the established
  144 × 144 logical grid at 0.5 world units per cell. Gentle wooded
  shoulders can contribute a contour connection when the actual
  surface supports one. V31, v34 and v35 retain their replay identities.
  The local development preview defaults to v36 and also accepts
  `?generator=waterways-procedural-v36`.
- V36 seed 54, ignition (143,62), Local / Path-first, calm at 20 °C,
  crossed the nine-cell river deck with both A* and Dijkstra. The first
  tracked agent went from bank (48,29) to bank (38,29) by 61.05 simulated
  seconds. Reset restored 20 waiting agents.
- Seed 24 uses the optional Sandstone Butte input and retains a
  28-step contour from (107,96) to (125,86). The sampled display surface
  passes the 20° trail checks. The bench is optional on other ridge maps.
- Consecutive validation used seeds 50–60 and a separate range 420–430.
  All 22 generated and all 20 spawns routed to safety with both
  planners on each map. Sequential Node wall times include generation
  and validation, with the export already decoded and scene setup
  excluded.

  | Seeds | Successes | Median | Worst |
  | --- | ---: | ---: | --- |
  | 50–60 | 11/11 | 6.67 s | 8.20 s (57) |
  | 420–430 | 11/11 | 7.42 s | 9.72 s (429) |

  The ground-only views use the same oblique camera, world scale,
  material and lighting, with water and scene props hidden. They show
  the actual carved surface, so river channels remain visible. The
  playable views show seeds 54 and 58.
- All 27 focused tests passed, including the historical v34 seed 13
  bank-to-bank bridge run with both planners, v31 and v35 replays,
  the 40° Flexible boundary and the wooden deck fire/reset checks.
  Production build and diff checks passed. The build emitted a
  bundle-size warning. The clean local preview opened on seed 54
  and regenerated seed 2851 through the sidebar without console errors.
- The user accepted v36 as the procedural terrain baseline. The
  proposed collection of around 50 distinct Gaea landforms remains a
  separate offline deliverable with its own asset and provenance review.

#### Local v37 landform relationships review

- Adds optional seeded composition rules over the accepted v36 terrain
  operators. Ridges can gain a fork, taper into a lower hill, or share a
  lower crest between taller sections. Plateaus can gain a break in
  one rim above a partial shelf. A local cut can pass between two hills
  or lead out through a tableland rim. Each family uses an independent
  draw. Gentle terrain and maps using an authored summit skip this
  pass. Existing Gaea selection, waterway, bridge and simulation logic
  is shared with v36. Changed terrain can lead that same waterway and
  trail generation logic to fit a different layout.
- The paired range 50–60 generated 11/11 maps for each version with no
  failures. The check found routes from all 20 spawns on every map
  under both planners. Five v37 seeds (51, 54–56, 59) kept their v36
  sampled terrain and trail cells. Timing was sequential Node
  generation and validation with the same decoded Gaea data, excluding
  loading the file, scene setup, and the follow-up planner checks.

  | Profile | Median | Worst |
  | --- | ---: | ---: |
  | v36 | 4.76 s | 5.62 s (60) |
  | v37 | 4.74 s | 6.29 s (58) |

- Seed 2851 selected candidate zero in both profiles. Repeated v37
  generation reproduced its layout and passed the 20° trail and
  all-spawn route checks. The accepted v36 seed 54 bank-to-bank
  crossing and reset were replayed under both A* and Dijkstra.
- All 15 focused tests passed, including the v37 feature geometry
  and preservation of a gentle seed and an authored summit. The build
  and diff checks passed. Vite emitted its bundle-size warning.
- The 50–60 ground-only pairs were captured with the same oblique
  camera, material and lighting, with water and props hidden. The
  playable examples show seed 53's lower interior spur near a broken
  plateau and seed 58's steeper fork descending from the boundary ridge.
  The clean v37 preview opened on seed 53 without console errors.
  The user accepted v37’s procedural terrain variety.

#### Local v38 plateau and boulder review

- The user accepted v37 terrain variety, checkpointed as `2a9a575`.
  V36 and v37 retain their replay identities.
- V37 already drew different nominal plateau heights, but overlap,
  nearby hills and cuts affected the visible cliff rise. On seed 53,
  measured rises of 2.48 m and 2.17 m were only 0.31 m apart. V38
  samples the plateau interior and nearby outside ground separately.
  It tries seeded low, moderate or taller relief for close repeats,
  checks the new separation on the composite surface and scales
  associated shelves with their own plateau. Existing cuts remain
  in place. Gentle maps and authored summits skip the adjustment.
- Seed 656 reproduced the repeated pale blocks. Five of six cliff
  outcrops used Kenney Mini Forest `rocks-high` (`forest-high`), four
  along the same broad slope. V37 preferred that upright mesh above
  grade 0.66 and did not apply the wooded-shelf model cap on this map.
  The five blocks were 1.37–1.81 m tall. V38 seats flatter layers in
  exposed faces and uses broad, fractured and fallen forms at suitable
  bases and open sites. Per-model counts and spacing limit visible
  repetition. Existing pebbles and small scatter remain, except where a
  new large footprint occupies the same ground.
- The four runtime meshes are adaptations of MistyStormRain's CC0
  Low Poly Rock Sampler. The asset comparison notes record exact
  filenames, original links, modifications and bytes. New geometry
  is instanced locally, and its component footprints are checked
  against routes, water, camps, doors and bridge approaches.
- In the seed 656 rocks-only comparison, where one v38 relief change
  was disabled for review, the fine surface, trail cells, water cells
  and bridge data match v37. The full v38 profile lowered one measured
  rise from 2.19 m to 1.83 m there. Untuned seed 9021 placed all four
  new forms. The v38 examples 656, 9021, 53 and 2851 all had legal
  initial paths to safety for all 20 agents under both planners.
- All 22 focused tests, the production build and diff checks passed.
  The 20° trail and 40° Flexible limits, deterministic seed 2851
  generation on the first candidate, and the v36 seed 54 bridge
  crossing and reset under both planners passed. The build reported
  its bundle-size warning. The clean preview opened on 656 and
  regenerated 9021 from the sidebar with no console errors. The
  matched 656 captures, labeled seed 53 plateaus and untuned 9021
  view are available for human review.
- Next is the roughly 50-form offline Gaea collection, reviewed in
  batches. Then investigate the reported river concentration in
  columns 2–3 or 8–9 of a ten-column mental grid. Compare proposed
  versus accepted locations and consult real interior and diagonal
  rivers, meanders, tributaries, oxbows and terrain-supported
  waterfalls or cascades. Retain varied lake sizes and shorelines.
  Continuous vegetation wind remains on the roadmap.

#### V38 large-rock arrangement review

- On seed 656, the first V38 review's broad boulder exposed 0.53 m
  above local ground and the layered slabs exposed 0.24–0.36 m. The
  standard evacuation agent is about 0.49 m tall. The refined seed
  exposes 1.16–1.68 m on its three solo boulders and includes a
  three-piece ledge built from differently shaped, overlapping rocks.
- Placement uses the displayed surface to check exposure and maps the
  exposed rock components to logical blocking cells. Full placement
  checks keep formations clear of trails, doors, camps and bridges.
  Small stones remain where they do not intersect the new formations.
- The label-free seed 656 comparison uses the same terrain, camera and
  gameplay zoom. Its close-up uses a standard agent posed for scale.
  Untuned seed 9417 generated solo boulders, a two-piece ledge and a
  fallen-rock group. Scenes captured without console errors. Visual
  acceptance remains pending.
- All 20 spawns had initial routes under both planners on seeds 656,
  9417, 9021 and 2851. Fifteen focused placement, replay and Flexible
  navigation tests passed. The production build passed with the Vite
  bundle-size warning. The diff check passed.

- The user accepted V38 boulder scale. Counts, model types and
  placement across seeds have not been manually reviewed.
- Generator diagnostics on seeds 50–60 counted each formation once.
  In seed order, the counts (solo / ledge / fallen) were 3/1/0,
  0/1/0, 3/2/0, 1/3/2, 1/0/0, 2/2/0, 0/1/1, 1/1/2, 1/2/2,
  1/1/1 and 2/1/1. Totals were 15 solos, 15 ledges and 9 fallen
  groups. All 11 seeds generated and all 20 spawns had initial
  routes under both planners on each map.
- Ledges occupy exposed mineral slopes. Fallen groups sit on gentler
  ground below higher terrain. Solos favor hill feet and also take
  suitable open sites. Seeds 52 and 57 show local concentrations.
  The closest separate formation anchors were 7.1 m apart. Solos
  reuse the weathered mesh and fallen groups share the fractured
  boulder and fragment pair. Ledges used four combinations. No
  generator tuning was made for this diagnostic sample.

#### V39 first playable Gaea batch

- V39 uses five distinct Gaea Community height exports on v38's
  procedural ground. The existing Sandstone Butte and v38 replay
  retain their identities. The [catalog](gaea-v39-catalog.md)
  records provenance, preview seeds, asset sizes and restrictions.
- The sequential Node generation sample used seeds 50–60 on both
  profiles, timed from the generator call to the returned map with
  asset reads excluded. Both profiles generated 11/11. V38 median
  and worst were 6.28 s and 7.48 s (58). V39 median and worst were
  5.11 s and 7.10 s (60). Four v39 maps had no Gaea feature. All
  20 spawns had routes under both planners on every sampled map.
- Seven v39 tests passed, exercising asset loading, deterministic
  2851 regeneration, each playable feature, 20° trail checks,
  initial routes in both navigation modes, and feature blending
  outside the footprint before water runs. The 11 historical
  procedural and Flexible checks passed, including seed 54's v36
  bridge replay with both planners and the 40° boundary. Two
  generation-form checks passed. The production build and diff
  check passed with the existing Vite bundle-size warning.
- Local browser checks opened the six playable examples with no
  console errors, generated seeds 51 and 53 from the sidebar, and
  reset seed 53. Seed 50 and seed 53 have matched before/after
  captures. The user liked the added variety and noted that some placements felt a little random. V39 is a local replay checkpoint.

#### V40 original Gaea batch

- V39 was checkpointed at 138b1d9 after the user said the added
  variety was good and some placements felt a little random. Its
  example-derived exports remain local-review-only.
- Five original editable Gaea graphs were authored and built on this
  PC. Each combines two independent contour inputs before the native
  erosion finish. The [V40 catalog](gaea-v40-catalog.md) records the
  projects, original exports, build logs and runtime file sizes.
  Ten forms now play locally across V39 and V40. Five original
  V40 exports qualify for attributed, non-commercial FireFront use.
  Sandstone Butte remains separately tracked.
- Terrain suitability is assessed before the first height-file request.
  The mesa approach seeks gentle ground, the ravine uses the surveyed
  outlet height, and unsuitable sites stay procedural. Seeds 15,
  31, 25, 2 and 0 naturally produced the five new forms. Seed 4
  rejected its candidate and reproduced the v38 ground and layout.
- All 25 focused tests passed, including initial routes for all 20
  agents with A* and Dijkstra in both navigation modes, 20° trails,
  the 40° Flexible boundary, deterministic seed 2851, historical
  v36 seed 54 bridge crossing, and V39 variants. Nine V40 diagnostic
  maps generated and all spawns had Path-first routes under both
  planners. The build passed with the existing Vite size warning.
  The diff check passed.
- Matched normal-zoom playable captures show the mesa on seed 31
  and the ravine outlet on seed 25. Both pairs retain the same
  underlying terrain attempt and camera. The clean local link
  opened, and seed switching from 31 to 4 and back passed with no
  console errors. The user accepted the V40 terrain direction. V40 is retained as a local replay checkpoint.
  Waterways and vegetation wind remain queued after terrain.

#### V41 elevation-aware evacuation review

- V40 is checkpointed locally at 133646d after human acceptance.
  The user visually accepted V41 elevation routes. The camp-entry
  follow-up was checked separately in the simulator engine.
- Audit of consecutive seeds 0–11 started before changing generation.
  V40 already supported a real uphill evacuation on seed 9, Origin 2
  to Safe 2, from 1.06 m to 3.63 m. Across the batch, 29 of 31
  nearest-camp routes ended within 0.5 m of their origin's door.
  There were 18 rejected trail layouts, 16 due to crossing or
  close-parallel constraints and two due to nearby-tree connectivity.
  Seed 5 redrew the terrain once, from 4.27 m to 2.04 m of total
  relief. The batch pointed primarily to endpoint placement.
- V41 ranks suitable settlement sites for a descent, climb or pass
  while preserving the existing terrain and fallback. An optional
  connection may gain or lose elevation through existing shoulders,
  saddles or ramps. It has explicit trail edges and a 40-degree
  directional limit on the displayed triangles. Ordinary trail
  construction keeps its 20-degree limit. A* and Dijkstra both use
  the same legality checks; travel at bends and traffic detours are
  checked on the actual piecewise-triangular surface.
- Matched generator timings on seeds 0–11 exclude I/O and scene setup.
  Both versions had zero failures, 18 rejected trail layouts, and
  one terrain redraw. V40 median/worst were 2.54/7.46 s and V41
  3.21/8.17 s. Cumulative climb ranged 0.08–5.61 m in V40 and
  0.12–5.61 m in V41. Cumulative descent ranged 0.08–5.55 m in V40
  and 0.00–5.55 m in V41. Near-level origin-to-camp routes fell from
  29 to 26 of 31; net descents of at least 1 m rose from one to two,
  with one net climb of that size in each profile. Seven V41 maps
  selected an elevation-aware placement. The batch installed no
  optional mountain links. Separate examples include 23, 25, 37
  and 2851. Seeds 1, 4 and 5 show ordinary maps.
- The engine recorded actual movement with Global awareness, A*,
  Path-first, calm wind and 20 °C. Seed 8 ignition (143,143) sent
  agent 0 from Origin 1 to Safe 2 in 86.85 s. Heights were 2.00 m
  at departure, 2.01 m highest, 0.00 m lowest and 0.01 m at
  arrival. Steepest travel was 19.24 degrees. All 20 arrived.
  Seed 37 ignition (67,58) sent agent 0 from Origin 1 through the
  pass near (89,28) to Safe 1 in 121.10 s. Heights were 2.40 m
  at departure, 3.99 m highest, 2.39 m lowest and 2.51 m at arrival.
  Steepest travel was 30.22 degrees. At the 240 s observation
  cutoff, 16 had arrived and four were still evacuating.
- The focused four-file run passed 23 checks, including all 20 initial
  routes with both planners and navigation modes across seeds 0–11,
  deterministic generation of seed 2851, and the V36 seed 54 bridge
  replay. The final movement guard passed five targeted checks,
  including moving agents on a V41 mountain link, the exact
  40-degree limit and the old bridge crossing with both planners.
- Further Gaea exports, waterway changes and vegetation wind remain queued.

- The production build passed with the existing Vite chunk-size
  warning. The diff check passed, and the clean seed 8 review URL
  loaded in the browser without console errors. Route overlays in
  review images plot engine recordings over browser captures.
- Follow-up replay retained seed 37, ignition (67,58), Global, A*,
  Path-first, calm and 20 °C. Agents 16–19 stayed put from 240 s
  through 900 s with paths to both camps and no hazard at their
  approach cells. Two already-evacuated agents, IDs 7 and 8, still
  occupied the Safe 1 arrival cell (122,58) without settling farther
  inside. Their collision footprints blocked the entrance queue.
  Removing only those two footprints in a diagnostic replay at 240 s
  let the four remaining agents reach Safe 1 at 240.30, 248.80,
  253.60 and 247.00 s, respectively. No simulation behavior was
  changed during that diagnostic run.
- V41 now releases evacuation-traffic occupancy on arrival at either
  camp, clears any active pass or turn, and moves the visible model off
  the shared entry area to an open interior position before normal
  camp settling. Approaching agents still collide and queue. Earlier
  review profiles keep their original behavior for replay.
- Seed 37 ran from time zero with the original settings and both planners.
  Each finished at 205.35 simulated seconds with 20 evacuated and zero
  waiting, evacuating, trapped or lost. Regression coverage checks
  repeated arrivals at both camps, exactly-once counting, immediate
  visibility and inspection, reset to 20 waiting agents, and a fresh
  arrival after reset. Seed 8 still descends to Safe 2 and evacuates
  all 20.
- Follow-up verification passed 11 focused tests, including the V36
  seed 54 bridge replay with both planners, the historical seed 42
  camp and survivor checks, and the exact directional slope limit.
  The production build passed with the existing chunk-size warning.
  Git diff validation passed. Camp entry was verified in engine
  replays, with human visual acceptance recorded for the elevated
  routes.


#### V42 original Gaea landforms

- Started from the clean V41 checkpoint ebc4656. V42 is a separate
  uncommitted local review at waterways-gaea-v42. The terrain generator
  continues to use the V41 procedural base and the same routing and
  camp-arrival rules. No waterway or wind changes.
- Compared all ten previous exports. Built five original 512 x 512
  PNG16 exports with the installed Gaea 2.3.1.0 Community Build Swarm.
  Each has independent editable contour inputs and an editable native
  erosion graph. The [catalog](gaea-v42-catalog.md) documents the
  comparisons, build receipts, hashes, sizes, and use terms.
- The fixed consecutive sample was seeds 0–31 for both profiles.
  Each generated all 32 seeds. V41 had 19 procedural landscapes,
  nine V40 batch placements, and four historical Sandstone Butte
  placements. Before the selector audit, V42 had 17 procedural
  landscapes, five asymmetric
  uplands, two notched crests, four terraced side shelves, one exit-ramp
  basin, and three branching spurs. No requested asset in the batch
  was dropped on the final accepted terrain. V42 route checks passed
  for all 20 agents on all 32 maps under both planners and modes.
- Paired elapsed time includes site selection, local asset reads and
  generation. Browser rendering and extra route audits are excluded.
  Call order alternated by seed. Median/worst were 3.06/8.62 s on
  V41 and 4.20/9.48 s on V42. The sum of topology attempt indices
  rose from 58 to 80, and terrain redraw indices rose from 3 to 5.
  V42 seed 23 was the slowest at 9.48 s, with 17 topology retries and
  two terrain redraws in its accepted generation. Batch records are
  in logs/v42-gaea/batch.json.
- Browser captures use a common 41 m camera distance with map labels
  hidden. Natural examples are seeds 0, 8, 2, 30 and 11, in catalog
  order. Seed 4 provides a quiet all-procedural example. On seed 11,
  ignite (40,64) with Global, A*, Path-first, calm and 20 °C. Agent 0
  walks from Origin 1 to Safe 2, passing over 33.2 m of terrain
  displaced by more than 0.45 m by the spur export. Its route rises
  from 4.10 m to 6.26 m, then falls to 1.80 m just before camp
  arrival at 115.15 s. The run completes at 133.25 s with 20
  evacuated and zero waiting, evacuating, trapped or lost. These
  are engine measurements. The map trace plots that walk over a
  browser capture.
- Including Sandstone Butte once, the catalog has 16 distinct locally
  playable exports. Track Sandstone Butte's bundled provenance and
  the five example-derived V39 exports as local-review-only.
  The ten V40 and V42 originals retain the recorded terms for
  attributed non-commercial use. Roughly 34 forms remain toward 50.
- Eight focused tests passed. They cover deterministic seed 2851,
  the existing 20/40-degree slope rules, seed 11's spur crossing,
  V41 seed 37 finishing in 205.35 s with each planner, and the V36
  seed 54 bridge crossing. The production build and diff check
  passed. The clean browser preview regenerated seed 4 and then 11
  without console errors. Waterway and vegetation wind improvements
  remain queued.


- V42 selector audit found that the initial revision could only nominate
  the five new exports. The reported 17 procedural-only maps were eight
  nomination skips and nine site-selection misses. The corrected local
  selector keeps the existing successful new placements and can also
  try up to three seeded older candidates, all with their existing site
  checks. Seed 11 retains the branching spur. Sandstone Butte gets no
  priority and keeps its existing ridge eligibility.
- Reran all 32 maps with the corrected selector. Procedural-only
  maps went from 17 to 14, and generation failures from
  0 to 0. The selection-only scan of seeds 0–1023 found
  every catalog form, with 311 no-export outcomes. The
  [catalog audit](gaea-v42-catalog.md#active-v42-selector-audit)
  separates fit selection from completed generation. All 16 have a
  completed witness, including Sandstone Butte on seed 119. Seeds 10,
  24 and 28 were the only maps to change form in the 0–31 comparison.
- The selector follow-up passed eight focused checks and the production
  build and diff checks. Seed 11 retained the climb and descent into
  Safe 2 and completed with 20 evacuated at 133.25 simulated seconds.
  V41 seed 37 and the historical V36 seed 54 bridge replay also passed.

#### V43 natural hillside tread

- Checkpointed corrected V42 locally at fd2ca49. Captured seed 11
  uphill of Origin 1 before implementation at a fixed gameplay camera.
- The generated cardinal mountain link runs along column 87 and
  turns 90 degrees at (87,53), travels three cells across the slope,
  then turns again. The dirt shader and the first hiker followed
  those same cell centers. The kink originated in the tread layout.
- V43 computes new interior waypoints on hillside chains only when
  they reduce turning and the actual surface remains within the
  appropriate grade limit. The bend at (87,53) now turns 69.8
  degrees, with the remaining change distributed along the approach.
  V43 retains the original trail cells, route choices, terrain,
  camps, bridge cells and Gaea selection. It rounds a legal corridor
  without opening off-trail shortcuts. Both navigation modes use
  the shared tread where it exists. Collision steering through a
  refined bend must remain in the two permitted cells and pass the
  displayed-surface grade check.
- In the paired consecutive 0–11 sample, three maps got adjustments
  (seeds 2, 8 and 11). All 12 matched V42's terrain, logical cells
  and waterways and kept all 20 initial routes under both planners
  and navigation modes. Local generation-only median/worst times
  were 5.61/9.72 s in V42 and 6.00/11.16 s in V43. The measurements
  exclude loading the shared height asset and browser rendering.
  Example 2 has an adjusted hillside approach near (81,120).
  Seed 4 retains its direct stretch near (55,110).
- Seed 11 uses ignition (40,64), Global, A*, Path-first, calm and
  20 C. V42's lead hiker reaches Safe 2 at 115.15 s and all 20 finish
  at 133.25 s. In V43 the lead hiker reaches Safe 2 at 111.70 s,
  and all 20 finish at 129.80 s, with zero trapped or lost. The
  steepest travel segment logged for that hiker on the mountain
  link was 38.27 degrees. The browser replay captures actual engine
  states at 23, 25, 27, 29 and 31 simulated seconds. A cyan marker
  identifies the hiker in the frame sequence. The capture tooling
  is absent from the playable preview.
- Six focused tests passed, including the V42 seed 11 replay, V41 seed
  37, V36 seed 54 bridge crossing, slope boundary, deterministic V43
  regeneration and V43's completed walk. The production build passed
  with the existing Vite chunk-size warning. The diff check passed.
  The clean V43 preview opened without console errors. Human visual
  review is pending. Waterways, Gaea additions and wind remain separate.

##### V43 matched walking review

- Captured the lead hiker on seed 11 above Origin 1 at the same
  terrain camera, 15 m from its target. Used the original Global,
  A*, Path-first replay with ignition (40,64) and matched clips by
  the hiker's entry onto the approach. The GIF frames are actual
  browser renders every 0.20 simulated seconds.
- V42 pivoted at the cell center. The first V43 pass rounded the
  approach but retained a visible pivot at its interior waypoint.
  Within the two corners near (87,53) and (84,53), the largest
  changes between 0.05-second movement headings were 55.3 degrees
  in V42 and 49.7 degrees in initial V43.
- Revised V43 derives a common tangent from the incoming and outgoing
  trail at each adjusted waypoint. It stores short cubic samples
  along adjoining edges in the same legal cells. Both dirt coverage
  and travel follow that same sequence. An edge keeps its earlier
  alignment if intermediate segments fail the actual terrain grade
  check or cross the shared cell boundary more than once. The lead
  hiker's largest heading change in the measured bend is now 12.0
  degrees and its steepest measured mountain segment is 38.25 degrees.
  The revised run evacuated all 20 at 130.10 simulated seconds.
- The local comparison artifacts are v43-bend-comparison.gif and
  v43-bend-initial-comparison.gif beside the worktree. Temporary
  capture controls are absent from the playable build.

- V43 local checkpoint smooths the agent's turn. The broader trail
  shape still needs work, particularly the alternating bends above
  Origin 1 on seed 11. Five focused replay and movement checks passed,
  along with the production build and diff check. The current review
  does not establish acceptance of the whole trail.

#### V44 natural trail layout, shore finish and loss cue

- V43 remains replayable at 42ae070. The revised V43 turn is smoother;
  its broader trail alignment remained open. V44 keeps the same terrain
  and Gaea selector. It fits connected multi-cell curves before installing
  an optional mountain trail. Each replacement span has to reduce bends,
  stay near the terrain-selected alignment, avoid reserved cells, and
  satisfy clearance and grade checks. Rejected spans keep the earlier
  alignment. Established forks, roads, entrances and decks stay in place.
- Seed 11 above Origin 1, the V43 lateral corrections near (87,53) and
  (84,53) give way to a broad diagonal sweep. Browser captures use the
  same camera with labels hidden. An additional image overlays recorded
  lead-agent positions on the tread and shows seed 8 near (116,84).
  Seed 11 had 70 adjusted tread waypoints. With (40,64), Global / A* /
  Path-first, calm and 20 C, a matched fixed-tick run evacuated all 20
  at 130.40 s in V43 and 126.80 s in V44. The historical V43 test's
  original config still finishes at 130.10 s. Seed 11 generation in the
  matched run took 6.15 and 6.50 seconds respectively. Seeds 0, 2, 8,
  11, 13 and 37 all passed initial routes under both planners and modes.
- The exact screenshot seed was unavailable. Seed 13, ignition
  (90,107), Global / A* / Path-first, calm and 20 C reproduced the angular
  boundary between burn coloration and protected lake shore. The intact
  water edge was already curved. The nearest-filtered protection mask
  clipped otherwise continuous scorch coverage along whole cell edges.
  V44 feathers the visual phase coverage before that mask and uses
  continuous vegetation scorch without the legacy solid state override.
  Water, camp, tread and deck protections stay in place. Captures show
  the same shore before ignition, at 24 s with hot and active shoreline
  cells, and at 148 s after that patch cooled. The visible improvement is
  subtle at overview scale.
- The existing loss marker was a persistent bone pile. V44 adds one
  independent 1.75-second rising fade from the actual loss position.
  Its clock starts at the Lost transition, so advancing past a loss
  cannot create a belated cue. When motion is reduced it stays in place.
  A burning origin can still have a roof at the cutoff, so cues for
  structure losses render in front of that roof. Seed 13, same settings
  as above, records seven interior losses at 63.85 s. A separate
  controlled direct-fire loss on a deck verifies a single cue and
  persistent bones. Reset removes both.
- Local evidence files beside this worktree are v44-trail.jpg,
  v44-agent-trace.jpg, v44-shore.jpg and v44-loss.jpg. The screenshots
  use simulator rendering and fixed simulation steps. Temporary
  camera and capture controls are absent from the playable V44 page.
  Browser verification opened the 144 × 144 V44 preview without
  console errors. Human review of these changes remains pending.
  Gaea terrain-fit selection remains the next terrain task.
  Nine focused tests passed. The V42 seed 11 replay, revised V43
  seed 11 replay, V41 seed 37 camp arrival and V36 seed 54 bridge
  crossing passed. Seed 13 matched V43 cell fire states and outcome
  counts at 24 s and 148 s. The production build passed with Vite's
  existing chunk-size warning. Git diff --check passed.

##### V44 revision for the Safe 2 approach and departing soul

- Reconstructed the seed 11 review camera from the visible camp props.
  The lower mark projects near (77.6,111.8) in grid coordinates, and
  Safe 2's actual entrance is at (55.5,110.5). The pencilled alignment
  is gentle, with a conservative 4.99-degree maximum across its full
  width. The strip overlaps the blocking town-wide rock in (73,118).
  A direct last segment from the upper pencil dot to the entrance also
  clips camp fixtures in (55,111) and (55,112). The annotated view marks
  those three cells.
- Ordinary trail fitting now works on entire unbranched spans after
  camps, crossings and formations are in place. It scores direct and
  progressively smoothed alignments, reinstalls the best legal corridor
  on the same heightfield, and restores seeded ground cover where tread
  is retired. It tests the 0.645 m worst-case rendered width against the
  intersected terrain cells, including their fine triangle slopes, and
  rejects terrain or obstruction conflicts and unwanted extra joins.
  Existing crossings, camp connections, origins and rocks stay in place.
  The route bends around the existing rock and returns to the existing
  gate approach. The accepted physical waypoints drive dirt and walking.
- Matched seed 11 screenshots show original and revised V44 before
  ignition, with a separate red pencil trace and cyan walking trace.
  The replay uses (40,64), Global, A*, Path-first, calm and 20 C.
  All 20 evacuated in 120.15 s on the revised layout, compared with
  126.80 s before revising the ordinary approach. Seed 8 also shows
  revised ordinary trail shaping. Exact original camera settings were
  unavailable, so the captures use the reconstructed orientation.
- Compared Robin Lamb's Low Poly Ghost and TMPxyz's Low poly ghost at
  equal model scale in the daylight simulator scene. The latter's
  upper body and curled tail read more distinctly in that prototype.
  It used a 23,566-byte payload with 292 triangles and the original
  Ghost_D texture. Both models are now review inputs outside the
  browser build.
  Source and CC0 1.0 publication record are in docs/departing-soul-asset.md.
- The imported figure rises 2.65 world units over 4.5 simulated seconds
  with a fade late in the ascent. Reduced motion uses the same timed
  fade without rising. The recording uses seed 13 and ignition
  (90,107), Global, A*, Path-first, calm, 20 C. The building losses
  begin at 63.85 s. The collapsed-building still is a controlled
  visibility check. Bones, pause/reset and loss accounting retain their
  existing behavior. The shoreline treatment and V43 replay remain
  available. The Gaea selector is still queued.

Seven focused tests, the production build, and diff checks passed for
the revision. The historical V43 seed 11 completed at 130.10 s, and the
V36 seed 54 bridge replay passed with both planners. The revised browser
preview reported no console errors. The live WebM advances the seed 13
simulation from 63.65 s to 69.20 s at normal playback. Temporary
capture tooling is outside the playable build.

##### V44 acceptance and checkpoint

- The user liked the improved trail shape on the seeds they tried.
  The V44 generator calls ordinary realignment for every seed in
  the playable profile. The off switch is for matched diagnostics.
  No seed-number branch was found in ordinary or mountain alignment.
- Camp approach trails are eligible as ordinary spans outside the
  fixed connection cells and camp interior. Gates, building entrances,
  junctions, decks, banks and their immediate axial approaches stay
  fixed. Ordinary fitting prefers lower bend cost when it can retain
  a clear, connected 20-degree corridor across the full tread width.
  Existing straight stretches and necessary terrain-driven turns can
  stay in place.
- Designated mountain shortcuts are optional. Where the elevated route
  search finds a viable shortcut, its separate fitter attempts broader
  sweeps with a 40-degree direction-of-travel limit. It keeps the
  terrain-selected line if a replacement fails. Ordinary realignment
  leaves mountain links and their joins fixed.
- The user reported that TMPxyz's ghost looked sinister and appeared
  horizontal near the ground in gameplay. The cause is unconfirmed.
  The ghost is deferred, with its mesh, texture and rendering code out
  of the build. Persistent bones, one-time loss counting and reset
  remain. A future cue should be gentle and upright, visibly separate
  from the ground, and rise over 4–5 seconds at normal gameplay zoom.
- The shore treatment stays in V44. The next increment is terrain-fit
  selection across all 16 Gaea forms.
- Seed checks covered 8, 11, 13 and 2851. The ordinary pass adjusted
  436, 390, 510 and 467 interior waypoints respectively, including
  approaches near both camps on each map. The separate mountain pass
  adjusted 43 on seed 8 and 70 on seed 11. Seeds 13 and 2851 had no
  mountain link. All four kept their camp connections and terrain.
  Seed 13 also kept its deck, banks and immediate approach waypoints.
- Eight focused tests and the production build passed. The direct-fire
  loss fixture kept one marker and one loss through repeated sync and
  deck collapse, then cleared both on reset. The lodge, historical V43
  seed 11, V41 seed 37 and V36 seed 54 replays passed. The build has the
  existing Vite size warning. The source and build scan found no ghost
  runtime references. Git diff checks passed.

#### V45 terrain-fit selection across the Gaea catalog

- V44 remains replayable at 72c1c3c. V45 builds the same procedural
  landform plan before selection and samples a 37 × 37 descriptor of
  that field for the 72-unit map. This separate descriptor never
  supplies rendered height, trail grades, or evacuation hazards.
- Up to 16 forms qualified on the same terrain within the sweep.
  Every eligible map compares all 16 exports. The
  comparison scores desired terrain relationships on a common 0–1
  scale and rejects insufficient fits. Within 0.035 of the strongest
  fit, stable seeded form and site identifiers choose among the close
  alternatives. Each form competes using its best site score before
  the site tie-break, so more qualifying sites do not give an asset
  more chances in the form choice.
- A shared 80% nomination draw precedes exclusions for deliberately
  gentle terrain. Seeds without a nomination or a qualifying site
  make no height request. A qualified seed requests the winning
  export only. If full-map validation advances to a new procedural
  terrain candidate, it never carries a site from the earlier terrain
  into it. Such a fallback can have read one file before validation
  rejected its terrain candidate.
- Sandstone Butte appears once in the catalog and competes using
  shoulder and foothill evidence. V45 places its height data with an
  additive, tapered blend about the fitted site with a 7.2-unit
  height multiplier on the normalized export. V44 keeps its own
  summit behavior. The other exports keep their existing height
  transforms and tapering. The source and publication records did
  not change.
- The 0–1023 recorded V44 selector nominated 887 seeds, 713 were
  eligible after the gentle screen and 713 selected a site. V45
  nominated 813, with 650 eligible and 650 site-qualified. The 374
  procedural selections comprised 211 nomination skips and 163
  gentle maps. No eligible seed missed the site threshold in that
  sweep. A controlled unsuitable terrain check exercises the no-site
  fallback. Reversing and shuffling all 16 entries on every eligible
  seed left the winning placement and orientation unchanged.

Examples from completed maps on the same seed and camera

- Seed 3 chose crescent-hollow at (5.14, -10.29), rotation 73.5°.
  The procedural rim was 0.93 units above the hollow and the back
  was 2.04 units above the open side. Its 0.964 score was close to
  low-knolls at (-5.14, 0.00), rotation 343.5°, score 0.986. That
  alternative had 0.48 units of rolling relief and balanced sides.
  The seeded tie-break chose the crescent within the fit band. The
  completed map has a river and one bridge. V44 produced a lake
  there under the same waterway rules.
- Seed 9 chose Sandstone Butte at (10.29, 20.57), rotation 322.7°.
  The underlying shoulder was 2.20 units above its surrounding ground
  and 2.34 above the lowest flank. The 0.937 score was close to the
  broken escarpment at (15.43, 10.29), rotation 172.7°, score 0.959.
  That alternative offered a 2.33-unit high-side drop. The seeded
  tie-break selected the butte without a quota. Both maps have lakes
  with different footprints.
- Seed 8 stays procedural by design in V45 and reads no height file.
  The unchanged water and route rules produced a river feeding a lake
  with two bridges. V44 placed a notched crest and a lake.

Completed-map audit on seeds 0–31

| Measure | V44 | V45 |
| --- | ---: | ---: |
| Eligible and site-qualified | 18 | 15 |
| Authored placements completed | 18 | 10 |
| Procedural completions | 14 | 22 |
| Procedural completions with no height file read | 14 | 17 |
| Generation failures | 0 | 0 |
| Median generation | 5.50 s | 3.70 s |
| Worst generation | 10.35 s (seed 23) | 8.84 s (seed 5) |

Both profiles were generated in alternating order, with the same
Node clock and local disk loader. Timing includes selection, any
export read, and full map generation. It excludes browser rendering,
route checks and the separate repeat runs. The median selection plus
read was 29.77 ms for V44 and 1.48 ms for V45.

Every map passed its trail validation and all 80 initial route checks
across 20 agents, two planners and two navigation modes. All 32 V45
maps regenerated to the same serialized digest. Five winning
selections (0, 1, 2, 16 and 25) each read one height file before
generation accepted a procedural retry. Each of the 17 procedural
selections read no file. No map read a runner-up export.

Across the paired maps, the visible tread layout changed on 21
seeds, the lake footprint or presence changed on 20, and the
river/lake category changed on five. These were outcomes of the
terrain changes through existing water and trail rules.

The first two columns below count selector winners on seeds 0–1023.
The last two count completed placements on seeds 0–31. All 16 forms
qualified on at least one landscape. Three did not win this sample.

| Form | V44 selected | V45 selected | V44 placed | V45 placed |
| --- | ---: | ---: | ---: | ---: |
| asymmetric-upland | 156 | 1 | 5 | 0 |
| branching-spur | 137 | 102 | 3 | 3 |
| broad-saddle | 15 | 9 | 0 | 0 |
| broken-escarpment | 14 | 108 | 1 | 1 |
| crescent-hollow | 6 | 57 | 0 | 1 |
| divided-ridge | 15 | 11 | 0 | 0 |
| eroded-basin | 14 | 125 | 0 | 4 |
| exit-ramp-basin | 111 | 0 | 1 | 0 |
| low-knolls | 12 | 155 | 0 | 0 |
| mesa-ramp | 11 | 0 | 0 | 0 |
| notched-crest | 72 | 1 | 2 | 0 |
| offset-peaks | 12 | 12 | 0 | 0 |
| ravine-mouth | 6 | 1 | 0 | 0 |
| sandstone-butte | 1 | 32 | 0 | 1 |
| stepped-valley-wall | 21 | 36 | 2 | 0 |
| terraced-side-shelf | 110 | 0 | 4 | 0 |

Matched browser captures for seeds 3, 9 and 8 are in
v45-matched-gameplay.jpg beside the worktree. The playable preview
opened on seed 3 and generated seed 8 from the sidebar without
console errors. The capture harness is outside the playable app.

Six focused tests, the production build and the diff check passed.
The historical V44 seed 11 run finished in 120.15 s. V41 seed 37
finished in 205.35 s with either planner, and V36 seed 54 still
crossed the bridge with either planner. The Vite chunk-size warning
is unchanged. V45 is left uncommitted for review.

#### V46 Gaea landforms for different evacuation routes

- V45 is checkpointed at 2f8116d. Five original editable Gaea graphs
  built successfully with native erosion. See docs/gaea-v46-catalog.md
  and terrain-authoring/gaea-v46/exports.json for provenance.
- The shared selector now offers 21 candidates in V46. V45 retains 16.
  The 0–1023 sweep had 650 eligible and 650 site-qualified selections
  in both versions. V46 still had 374 procedural selections. All 1024
  results, including position and rotation, matched under both
  reordering tests. Winner counts for the five new forms were 84
  diagonal plateaus, zero two-pass ridges, three valley benches, one
  linked-depressions selection and six cliff aprons.
- Completed natural examples were seed 3 diagonal plateau, seed 1333
  two-pass ridge, seed 1720 sunken valley bench, seed 488 linked
  depressions and seed 20 breached cliff apron. The catalog adds five
  confirmed forms to the existing 16. The fixed selector sweep and
  expanded witness search are separate. The gameplay contact sheet
  and source export contact sheet are beside the worktree.
- Seed 488 replay uses Global, A*, Path-first, calm and 20 C, with
  ignition at grid (83,0). Agent 6 departed Origin 1 from grid
  (106.29,59.14) and reached Safe 1 at grid (102.5,118.5) in 182.95 s.
  The fixed-step trace climbed 5.35 world units and descended 5.22.
  All 20 agents evacuated. The route sampled 144 positions inside
  the inner footprint of the authored depressions.
- Four focused tests passed. V44 seed 11 finished at 120.15 s, V41
  seed 37 finished at 205.35 s with both planners, and V36 seed 54
  still crossed its bridge. The production build passed with the
  existing Vite chunk-size warning. The browser rendered the V46
  preview without console errors.

The paired 0–31 run completed all 32 maps in each profile. Each had
15 site-qualified selections. V45 completed 10 placements and 22
procedural maps. V46 completed 11 placements and 21 procedural maps.
Each profile made zero asset requests for its 17 procedural
selections. V46 read one selected file on four additional seeds
whose final map used a procedural retry. V45 did so on five.

Generation and one local disk read where applicable took a median
4.10 s and worst 10.60 s in V45, and a median 4.51 s and worst
10.58 s in V46. Both worst cases were seed 5. The paired timed runs
alternated order and ran under a mixed local workload, with browser
capture and historical regression work overlapping some trials.
Seeds 3, 16 and 20 changed tread and lake geometry through the
existing rules. The water category also changed on seeds 3 and 16.

Deterministic regeneration passed on all 32 V46 maps. Each profile
passed 2,560 initial route checks across the 32 maps. The five
additional witness checks also passed all 80 route searches per
map. The authored depressions lowered the terrain by up to 1.04
world units along the seed 488 agent trace.

## 2026-12-07 — V47 river placement review

- Checkpointed V46 locally as `4656ef6`. V47 uses the same terrain and Gaea
  selector. The old endpoint targets already covered the available entry/exit
  range. The router favored low terrain with a weak guide between those targets.
  A channel also needed to survive the wet-trail and bridge checks. Bent or
  branched wet trails were the most common river crossing rejection.
- V47 tries a seeded interior waypoint on up to eight attempts per channel
  kind, using a stronger guide for those attempts. If the bounded search
  finds no river, it retries the original V46 search before falling back to
  a lake. The downstream profile, setbacks and validation rules still apply. A changing river can change the
  bridge and route an agent actually uses.
- Audit pairs use seeds 0–31 and the preregistered fresh seeds 103, 107, 109,
  113, 127, 131, 137, 139. Each paired first pre-water terrain is compared by
  hash. Position histograms count centerline points in the middle 60% of the
  primary axis, with endpoints counted separately. For north–south reaches,
  the transverse strips are the actual west–east map columns. For east–west
  reaches they are map rows.
- Seed 1 converts a V46 lake fallback into a V47 river with a working deck at
  x=75, z=104–108. Start at (30,0), Global / A* / Path-first, calm, 20 °C.
  Automated replay tracked zero-based agents 15–19 (Origin 3) across between
  57.75 and 64.20 s and agents 0–5 (Origin 1) between 68.45 and 76.85 s.
  All 20 evacuated by 152.90 s. Browser capture shows the crossing around 71 s.
- Focused tests passed for V47 pre-water terrain, downstream levels and
  trail validation, historical V46 seed 488, and historical V36 seed 54
  with both planners. The production build passed with Vite chunk-size warnings.
  Human review is pending. Lake shore shape, tributaries, oxbows, cascades
  and continuous vegetation wind remain separate.

### V47 initial waypoint search audit results

| Batch | Profile | Intentional lakes | Accepted rivers | River → lake | Dry | Failed | Median / worst generation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 0–31 | V46 | 13 | 7 | 11 | 1 | 0 | 3.34 / 7.44 s |
| 0–31 | V47 | 13 | 8 | 10 | 1 | 0 | 4.32 / 13.15 s |
| Fresh | V46 | 3 | 0 | 5 | 0 | 0 | 6.34 / 9.50 s |
| Fresh | V47 | 3 | 1 | 4 | 0 | 0 | 6.60 / 10.77 s |

- On seeds 0–31, columns 2–3 and 8–9 held 30.7% of proposed and 16.6% of
  accepted north–south interior centerline points in V46. Both percentages were
  unchanged to one decimal place in V47. The observed outboard concentration
  was not supported by this sample. Across both axes, the corresponding
  transverse interior shares were 32.7% proposed / 20.2% accepted in V46 and
  33.0% / 21.6% in V47. The V46 endpoints put 39.1% in those strips.
- In the 0–31 batch, bent or branched wet trail rejected 629 V46 attempts and
  1,252 V47 attempts. Other frequent reasons were lateral junctions (205/346),
  facility setbacks (198/383) and missing receiving basins (139/250).
  Counts include retry attempts. V47 preserved every V46 river in these
  samples, recovered seed 27 through the original search, and added a river
  on seeds 1 and 103. Extra attempts raised the slow-end generation cost.
- All 40 paired first pre-water hashes matched. Both profiles had 20 reachable
  spawns under both planners and both movement modes on every completed map.
  Terrain grade validation passed throughout and every V47 map replayed
  identically. Timings cover generation and local height-file reads, with audit
  instrumentation and some concurrent local verification. Scene setup is excluded.
- The final V47 fallback regression and the historical river tests passed.
  The local browser preview opened seed 1 without logged errors.

### V47 follow-up — Individual river shape and bounded retry

The position histogram describes a pool of points. The shape review measures
each completed river's lateral range in the middle 60% of its primary axis
and the bearing from source to outlet. Seven V46 rivers measured 17.4–72.4
cells of lateral span. Five finished within 10° of the generator's main axis.
Seed 14 finished 23.3° off-axis and seed 27 finished 28.4° off-axis. The two
rivers added by the waypoint search span 42.6 cells (seed 1) and 24.0 cells
(seed 103), with endpoint directions 0.0° and 9.9° off-axis respectively.
The seven common centerlines and channel dimensions matched exactly.
V46 never completed a river in the preregistered fresh batch.

A long lateral sweep can coexist with an almost cardinal bearing. The generator
routes row by row on a chosen primary axis, usually starting on one map side
and flowing toward the opposite side or an inland receiving basin. The router
can only move one lateral cell per row before smoothing. V47 changes the
corridor guide; it does not add adjacent-side outlets. The evidence supports
retaining broad bends where useful and deferring a broader outlet redesign.

The bounded candidate keeps the full V46 river search first. Only after that
search would fall back does it try up to five waypoint guides for the intended
river kind, with the existing crossing-narrowing passes. The Gaea selector and
water, walking, and fire rules stay the same.

With audit callbacks off, the original waypoint search raised median / worst
generation from 3.10 / 7.18 s to 3.57 / 10.59 s on seeds 0–31 and from
5.37 / 7.09 s to 6.39 / 10.33 s on the fresh eight. The bounded retest
recovered seeds 1 and 103 from the 16 V46 lake fallbacks across both batches.
Its worst measured fallback time was 7.90 s. Keep the bounded retry for local
review and defer new outlet geometry. The seed 1 run again sent agents
0–5 and 15–19 across the bridge and finished with all 20 evacuated.
All three focused tests, the production build and diff check passed.

## 2026-12-07 — V48 river outlets review

- Checkpointed verified bounded V47 as `ddd0bb7`. Retained the common Gaea
  and terrain selection. The timed paired batches use seeds 0–31 and the
  preregistered fresh seeds 151, 157, 163, 167, 173, 179, 181, 191.
- For a boundary-reaching river intent, rank seeded adjacent-side entry and
  outlet pairs by descent and a seeded variation term. Try up to four
  pairs that descend at least 0.18 world units between endpoint samples.
  Retain the local uphill penalty, non-increasing water surface, excavation
  limit and the original V47 search and fallback.
- A new candidate first uses the existing crossing validator. A failed
  wet bend or fork can be reconnected within a small window, using one
  straight wet deck with dry shoulders and keeping each existing trail
  connection at the window boundary. The replacement rejects physical
  blockers and over-grade cells. The normal carving/camp validators still
  run on the result. Unused tread becomes nonfuel clearing. No separate
  network of backup connectors is generated.
- A flat controlled fixture covers a wet bend relocated onto one straight
  deck. Another fixture checks both planners with an open dry Flexible
  detour, active fire in that detour, and open water where the detour was.
  Movement and bridge fire code are unchanged. Lake shapes, tributaries,
  oxbows, cascades and vegetation wind remain pending.

### V48 comparison results

| Batch | Version | Rivers | River to lake | Intentional lakes | Dry | Failed | Median / worst generation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 0–31 | V47 | 8 | 10 | 13 | 1 | 0 | 3.21 / 7.98 s |
| 0–31 | V48 | 11 | 7 | 13 | 1 | 0 | 2.76 / 8.19 s |
| Fresh | V47 | 2 | 5 | 1 | 0 | 0 | 5.07 / 6.41 s |
| Fresh | V48 | 2 | 5 | 1 | 0 | 0 | 5.04 / 6.33 s |

Matched timings alternate profile order and exclude audit callbacks, path
verification and scene setup. All 80 completed maps passed terrain grade
validation and all 20 starting routes under each planner and mode.

Seeds 10, 11, 14 and 24 produced adjacent-side courses. Seed 11 runs
298.7° clockwise from north, spans 28.6 lateral cells through the middle 60%
of the reach and uses one existing usable trail crossing. Seed 10 runs
336.2° with a 17.6-cell span and has no bridge. Seed 14 replaces its old
opposite-side course. Seed 27 still follows its previous long sweep.
See the paired overhead audit for the other completed centerlines.

No repaired crossing survived in the sampled generated maps. There were
16 no-short-relocation rejections in the fixed batch and four in the fresh
batch, counted per attempt. The matched repair illustration is a controlled
fixture. The preview rendered seed 11 without logged browser errors.

The 14 focused tests passed, including historical V47 seed 1 with 11 bridge
crossings and all 20 agents evacuated. The production build and diff check
passed. V48 remains uncommitted for visual review.

## 2026-12-08 — V49 lake variety review

V48 was checkpointed at `a3a4b26`. Its audit found intentional ponds,
medium valleys, coves and armed lakes, and large coves. River fallbacks
included ponds, medium coves and armed lakes, and one large valley lake on
seeds 0–31. The fresh batch was preregistered as 193, 197, 199, 211, 223,
227, 229 and 233.

V49 surveys low terrain in multiple directions to orient the basin, stop
at rises and retain longer reaches along low ground. It bounds relief,
area and bank clearance before attempting to carve. It retains the pond,
existing lake and river-inlet paths. Each comparison seed retained its
V48 river geometry. A short trail intrusion first uses its existing
crossing if viable. A failed wet bend or fork can try the bounded V48
crossing relocation. A proposed deck must serve a shorter or sole initial
route. No new dry-shore rerouter was added. Shoreline and scorch rendering
use the existing pipeline.

In seeds 0–31, intentional pond / medium / large counts stayed 3 / 6 / 4.
Fallback counts stayed 1 / 5 / 1. V49 added terrain-fit valleys, coves and
basins to those groups. In the fresh batch intentional counts stayed
0 / 3 / 1 and fallback counts stayed 2 / 0 / 0. River-fed basin counts were
three in the fixed batch and one in the fresh batch in both profiles.
The matched overhead sheet lists each seed's shape and size.

Median / worst generation measured with audit callbacks off was
3.55 / 10.19 s (V48) and 3.68 / 12.04 s (V49) for 0–31, and
3.99 / 8.25 s (V48) and 3.09 / 6.82 s (V49) for the fresh batch. The
generation jobs overlapped during the early portion, so these are observed
local times and do not isolate CPU cost. No maps failed. All 80 maps passed
trail validation and reachable starts for 20 agents under both planners
and navigation modes. All 40 V49 maps regenerated identically.

Seed 4 is an asymmetric pond, seed 25 a medium terrain-fit cove, and
seed 6 a large valley lake. On seed 5, Global / A* / Path-first with calm
wind at 20 °C and ignition (31,0), agents 16–19 from Origin 3 crossed the
lake bridge around 41–45 s and reached Safe 1. The intact starting route
was 119 steps, and closing the deck left that origin without a Path-first
route. All 20 evacuated at about 120 s. The crossing was captured in the
browser. The V49 preview opened seed 6 without logged browser errors.

Nine focused tests passed, including historical V48 seed 11, V47 seed 1
and the V34 seed 13 lake replay. Build and diff checks passed. V49 is local
and uncommitted for visual review. Tributaries, oxbows, cascades and
vegetation wind remain pending.

## 2026-12-08 — V50 water bodies and bridge review

Checkpointed V49 at `7889c83`. Recorded fresh seeds 239, 241, 251, 257,
263, 269, 271 and 277 before editing. The fixed comparison is seeds 0–31.

Seed 3 has the same river, seven deck cells, two landings and water-cell
footprint in V47, V48 and V49. Cross sections eight centerline samples
upstream, at the middle of the deck and eight samples downstream measure
3.68, 4.62 and 5.08 logical cells in the channel field. Clipping against
the fine bed leaves about 3.68, 4.27 and 5.03 cells of exposed water,
excluding deck occlusion. The logical footprint intersects 5, 5 and 9
cells on those sections. The deck covers water from above and the existing
dry approach grades clip a small fringe. The width changes gradually and
there is no synthetic minimum-radius retry on this particular crossing.
The V50 seed 3 matched view preserves the channel and landings.

For new V50 maps, failed river crossings try bounded local relocation at
full channel width. If they cannot fit, generation can choose another
candidate or fall back. This replaces the previous retry that shrank the
channel to a fixed radius next to the deck. V50 accepts up to two existing
crossings when their deck runs are separated by at least six logical cells
before wooden approach extensions. It does not lay a backup route.

After the primary result, an independently seeded search can reserve one
small pond. Its conservative clearance leaves both banks and the trail
outside the secondary grading, and the original water validators still run.
The fine water mesh samples the primary channel and secondary pond at their
own levels, and both bodies share the same nonfuel and movement rules.
Dry maps skip the secondary search.

| Batch | Version | One connected water system | Disconnected water | River with two decks | Dry | Failed | Median / worst |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 0–31 | V49 | 31 | 0 | 1 | 1 | 0 | 3.59 / 10.27 s |
| 0–31 | V50 | 23 | 8 | 1 | 1 | 0 | 3.56 / 7.83 s |
| Fresh | V49 | 7 | 0 | 0 | 1 | 0 | 2.73 / 8.30 s |
| Fresh | V50 | 6 | 1 | 0 | 1 | 0 | 2.77 / 5.82 s |

The single-system column includes connected river-fed lakes. In both
versions there were three river-fed maps in the fixed batch and none in
the fresh batch. Seeds 1 and 27 had V49 crossings with a 0.95-cell
narrowing radius and fall back to lakes in V50. Seed 8 retains its two
distinct existing crossings. Seeds 0 and 12 illustrate lake-plus-pond and
river-plus-pond configurations. The fresh batch's disconnected example
is seed 251. Alternate version order used generation timings without audit
callbacks, route verification or scene setup. All 80 maps passed slope
and initial-route checks for all agents under both planners and navigation
modes. Every V50 map regenerated identically. Browser review confirmed
the matched seed 3 overheads and opened seed 8 without logged errors.

Seed 8 middle planks at (50,50) and (81,111) each burned and collapsed
in separate ignition trials. Controlled full-deck closures then isolated
navigation from other fire changes. Closing (50,50) leaves 20 reachable
Path-first starts, seven using the other deck. Closing (81,111) leaves 13
reachable Path-first starts. Flexible has 20 legal routes in either case.
Both planners agreed, and no route used the removed deck or open water.
The historical V49 seed 5 replay again sent agents 16–19 across to Safe 1
and evacuated all 20. Fourteen focused tests passed after correcting the
test's bank order, along with the production build and diff check.

## 2026-12-08 — V51 tributary review

V50 was checkpointed at `399b702`. The fresh seeds were recorded as
281, 283, 293, 307, 311, 313, 317 and 331 before implementation.
The fixed batch remains 0–31.

After the V50 primary water search and disconnected-pond search, V51 can
survey up to eight joins. Each survey follows nearby lower-cost ground
back from the mouth to find a higher source. It rejects large steps in the
water profile, separate entry into the primary channel and overlaps with
lake or facility setbacks. A successful branch is narrower than the main
river and its level reaches the main channel at the join.

The existing water and slope checks validate each branch. Trail conflicts
can use one intact-width crossing or the existing bounded relocation.
Existing primary decks and landings are protected, and the generator skips
a branch that cannot fit. The new water uses the normal navigation and fuel
ledger. Terrain shaping only lowers the additional bed, and preserves the
main river's water level inside the overlap.

| Batch | Main rivers V50 / V51 | V51 searched | Branches | Failures | Median / worst V50 | Median / worst V51 |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| 0–31 | 9 / 9 | 4 | 3 | 0 | 3.45 / 7.35 s | 3.49 / 7.43 s |
| Fresh eight | 0 / 0 | 0 | 0 | 0 | 3.94 / 9.53 s | 3.87 / 9.79 s |

Of the nine fixed-batch rivers, five took the seeded single-river path.
Candidate rejections among the four searches included 12 unsuitable
higher corridors or grades, one facility setback, one flooded trail
bend, and one approach that blocked the continuous channel core.
Timings excluded audit callbacks, route checks and scene setup.
The primary rivers, basins and isolated pond shapes matched across all
40 pairs. Every V51 map regenerated identically, and all 80 maps passed
trail grades and all 20 initial routes under both planners and modes.

Seeds 10, 23 and 28 produced tributaries. Seed 10's mouth is near
(22.08, 122.5). Its source is 0.321 world units above the join. Width
tapers from 2.16 to 1.74 logical cells along the branch. The rendered
join was continuous in overhead and oblique browser views. Seeds 23 and
28 provide a main river with an existing bridge and a river-fed lake with
an isolated pond respectively. None of the accepted branches added a
bridge, so the audit did not yield a tributary-crossing replay.
The local V51 preview loaded without logged browser errors.

Five focused tests passed, including wet centerline rendering and nonfuel
movement/fire checks on seed 10, V50 seed 8 bridge loss, V50 seed 12's
isolated pond, and the V49 seed 5 evacuation across its lake bridge.
The production build and diff check passed. V51 remains uncommitted.

## 2026-12-08 — V52 natural water review

V51 was checkpointed at `fa14395`. The fresh comparison seeds were
recorded as 337, 347, 349, 353, 359, 367, 373 and 379 before editing.
The fixed batch is 0–31. Seeds 151, 157, 197, 199 and 311 are a separately
selected supplement from archived river and lake-pair data. Use this group for targeted comparisons only. The USGS and Landsat review is in
[v52-waterway-references.md](v52-waterway-references.md).

V51 generated periodic terms in the corridor guide, post-route centerline
and bank width. The fine-mesh clipping followed that input. V52 removes
those periodic terms in its own profile, keeps the route in low ground
and derives smoothly varying widths from the surrounding shoulder heights.
The raster routing and pinned bridge anchors still apply. Seed 3's
five-cell-heading accumulated absolute turn fell from approximately
441° to 273°. It retains its bridge and a less oscillatory centerline.

The tributary search adds a soft preference for downstream-facing mouths
and responds to local shoulder height along the branch. Seed 10's
confluence moved about seven cells with the river and still has a smooth,
continuous waterline. It remains a wide-angle join. Seed 28 retains a
tributary, and seed 23's V52 layout falls back to a lake.

The main lake and detached pond were both classified as cove on V51 seed 9.
After interpolating both radial profiles to 120 angles, scaling to equal
root-mean-square radius and choosing the rotation that minimizes RMS
distance, the error was 0.156. V52's contour survey relocates the pond
and yields 0.305 on the same comparison. The primary cove is unchanged.
On V51 seed 311, two valley outlines scored 0.097, consistent with the
shared radial basin templates producing similar forms. A naturally
simple basin can still produce a round pond.

Captured label-free, fixed-camera overheads for seeds 3, 10, 9, and
the untuned fresh seed 349. The simulator preview opened seed 10 without
console errors. No real-world outlines are used at runtime.

| Batch | Rivers V51 → V52 | River-to-lake fallbacks | Failures | Median / worst V51 → V52 |
| --- | --- | --- | --- | --- |
| Seeds 0–31 | 9 → 7 | 9 → 11 | 0 → 0 | 3.44 / 8.27 s → 4.12 / 9.76 s |
| Fresh eight | 1 → 2 | 4 → 3 | 0 → 0 | 3.96 / 4.86 s → 3.22 / 6.66 s |
| Selected supplement | 2 → 3 | 3 → 2 | 0 → 0 | 4.31 / 5.00 s → 4.54 / 5.48 s |

The times exclude audit callbacks, route validation and scene setup.
All 90 completed maps passed initial reachability and terrain slope
checks under both planners and navigation modes. All 45 V52 results
regenerated identically. The navigation, fuel, hazard and destination
selection rules use the previous implementation.

Measured between local centerline chords, seed 10's tributary entry
angle moved from 68.5° to 57.2° relative to downstream. Seed 28 moved
from 86.5° to 76.3°. The V52 seed 28 join moved within the map. On
supplemental seed 311 the equal-size aligned outline RMS moved from
0.097 to 0.317. Some other pairs moved closer, as expected when the
rule fits local terrain without a shape-diversity quota.

Seven focused tests passed, including V52 water/render agreement, the V50
seed 8 two-bridge regression, and the V49 seed 5 lake evacuation. A separate
V52 seed 199 probe ignited repaired tributary plank (23,85), verified
collapse and reset, and found that all 20 starts still had legal routes
under both navigation modes and planners after the tested loss. The
production build and diff check passed. V52 remains local and uncommitted.

### V52 tributary source and bank review

Seed 10's inland source used a radius of 0.95 logical cells, nearly the
same as its downstream reach. Distance to a finite centerline wrapped
the wet footprint around that endpoint. The bed used the same cut per
unit of distance from the bank, and the shallow-water palette outlined
the resulting cap in pale teal. The cap existed in the water footprint
as well as the render.

The V52 inland head now tapers over the first six centerline intervals.
At seed 10 the head width goes from 0.95 to approximately 0.53 world
units, with a rounded tip and a shallower bed. The taper uses the same
channel profile for the bed, logical wet footprint and visible surface.
The survey can also reach an eligible map boundary and retain a
full-width upstream entry. Source and confluence checks still reject a
candidate if its bed or routes cannot support it.

V52 shore color uses the fine terrain grade and the channel or basin
outline. Steep banks favor darker exposed soil, and gentler edges get
localized gravel and shallow-water color. Dirt and gravel blend before
the trail and fire layers. Existing grounded rocks remain in place.
There is no new reed scattering or decorative shoreline geometry.
The continuous V52 shore profiles, dry-side scorch and fire rules
remain in use. V51 remains available for replay.

Matched captures use the same camera and lighting at seed 10's source
near (61.4, 128.5). Seed 28 and seed 9 show the treatment on a separate
tributary and a lake bank.

The matched 40-seed rerun kept the same primary rivers (7 of 32 and
2 of 8), river-to-lake fallbacks (11 and 3), and tributaries (3 and 0).
No map failed, and all starts reached safety with both planners in
both navigation modes. Seeds 9, 10, and 28 regenerated identically.
With audit callbacks off, median/worst generation was 4.12/9.76 s
before and 4.32/9.80 s revised for seeds 0–31. The fresh eight went
from 3.22/6.66 s to 3.83/6.57 s. The earlier measurements were archived
in a separate run using the same generation timer; these are
whole-generation timings and do not isolate shoreline rendering.

Seed 28 now draws its tributary from the east boundary. The primary
bridge remains unchanged and the tributary deck gains one section
at (132,78) to fit the revised crossing.

Focused water regressions passed, including ray sampling against the
seed 10 wet mask, downhill centerline and confluence continuity, V51
replay, V50 seed 8 two-bridge loss, and V49 seed 5 lake evacuation.
Direct bridge probes confirmed ignition, collapse and reset at
seed 28 (132,76) and supplemental seed 199 (23,85). After the tested
collapse, all 20 starts retained routes in both modes and planners in
each case. Browser captures and the playable seed 10 preview loaded
without console errors. Production build and git diff --check passed.
This revision is uncommitted for visual review.

### V54 visual water drops

V53 and its controlled oxbow fixture are archived on the local
`codex/map-expansion-144` branch at `57e8b94`; the raw comparison remains
in local `logs/v53`. No natural oxbow formed among nine rivers in the
40-seed comparison. The separate `codex/waterfall-review-v54` branch
starts from verified V52 (`3376a0b`), with no V53 generation changes.

V54 surveys slopes along both accepted water courses. Short sustained
drops become cascades, while an isolated sharp lip with flatter water
on both sides can qualify as a waterfall. A candidate needs water
over the original bed at each surveyed station and clearance from
bridge landings. Sites are ranked by fall and capped at two per map.
The shader follows distance down the existing clipped water mesh and
adds restrained foam around the receiving reach. It uses one vertex
attribute and a time uniform; reduced motion uses a stationary
pattern. The visual layer leaves geometry and picking in place.

The fresh seeds were recorded before tuning (601, 607, 613, 617, 619,
631, 641, 643). The matched timing alternates V52 and V54; it includes
terrain data loading and generation and excludes the separate route
checks and renderer setup.

| Batch | Primary rivers + tributaries | Suitable / accepted drops | Lake fallbacks / failures in both versions | Median / worst V52 → V54 |
| --- | --- | --- | --- | --- |
| Seeds 0–31 | 7 + 3 | 4 / 4 | 11 / 0 | 3.95 / 8.44 s → 4.19 / 8.48 s |
| Fresh eight | 3 + 3 | 1 / 1 | 2 / 0 | 3.69 / 7.05 s → 3.65 / 7.08 s |

All five accepted drops were cascades. No natural reach qualified as
a discrete waterfall lip, so that classifier was checked with a
controlled lip fixture. The map comparison matched the full generated
state after excluding the review label and visual drop metadata. All
20 starts had legal routes under both planners and navigation modes
on every map, and the slope checks passed. Natural examples include
seed 10 (2.99 world units on the main reach), seed 24 (1.81), and
fresh seed 619 (0.16 on a tributary).

On seed 10, six warm CPU geometry builds had medians of 63.7 ms for
V52 and 88.3 ms for V54. The drop survey took approximately 0.12 ms.
The active mesh adds a 387,168-byte vertex attribute and shares the
existing water draw. GPU frame time was not measured separately.

Nine focused tests passed, followed by a rerun of both cascade tests
after softening the shader. The production build and diff checks
passed. The browser displayed the playable seed 10 preview and the
natural cascade at matching overhead and gameplay cameras. Two
stationary-camera captures verified visible animation. V54 remains
uncommitted for local review. Vegetation wind and Enhanced graphics
remain separate passes.

### V55 water motion and natural cutoffs

V54's normal-speed seed 10 capture was made before V55 changes. The
next version keeps its cascade shader and adds slower surface motion.
Directions are interpolated between channel tangents and blend into
the receiving channel at joins. Still water uses low-contrast ripples.
Both run on the same clipped mesh and share the existing draw. Reduced
motion stops streak motion and uses a stationary cascade pattern.

The V53 validator checks candidate cutoffs on the accepted river and
on a small set of prospective bends. The additional search checks up
to 22 seeded windows for a short downhill connection and low terrain
on either flank. It tries meanders on the measured floodplain and
grades at most two full prospective channels. A proposed meander
must function as a full river before a cutoff can retain its loop.
The cutoff must preserve dry separation, camp and trail protection,
bridge landings and initial routes. All failed trials leave the
ordinary channel in place.

Matched timing uses seeds 0–31 and fresh seeds recorded before tuning
(661, 673, 677, 683, 691, 701, 709, 719). Route checks and audit-enabled
deterministic replays run outside the timing interval.

| Batch | Primary rivers / lake fallbacks / failures, both versions | Eligible approaches / tight bends / accepted cutoffs in V55 | Median / worst V54 → V55 |
| --- | --- | --- | --- |
| Seeds 0–31 | 7 / 11 / 0 | 52 / 14 / 4 | 4.13 / 9.09 s → 4.58 / 8.96 s |
| Fresh eight | 1 / 1 / 0 | 4 / 0 / 0 | 3.16 / 6.35 s → 3.18 / 6.45 s |

Counts refer to surveyed approaches and candidate bends rather than
unique floodplains. In the fixed batch, the main rejection reasons
were infrastructure conflicts (102 candidate arcs), no short downhill
neck (63 windows), and no dry cutoff (27 candidate arcs). Five flank
surveys failed the floodplain relief or elevation check and three hit
a boundary or receiving basin margin. Two rivers followed the seeded
ordinary-river choice. The fresh batch had 18 windows without a short
downhill neck and 12 candidate arcs in conflict with infrastructure.

Naturally generated oxbows appeared on seeds 1, 3, 14, and 24. In all
four pairs, the existing bridge decks and tributary geometry matched
V54. All 80 matched maps passed initial reachability for all 20
agents under both planners and navigation modes, including trail
slope validation. All eight V55 river maps regenerated identically.
Seed 3's former bend was 13.25 world units long. Its 7.84-unit
cutoff leaves a detached pool and a continuous dry strip.

In two alternating four-second browser runs per setting at the same
seed 10 camera, motion on and off each measured 6.90 ms median and
7.30 ms p95 frame intervals. Each window captured 576 frames, near
the display refresh rate. This measures frame pacing rather than
isolating GPU cost.

The matched V54 and V55 WebM clips each decode to 135 frames with
about 4.46 seconds of recorded timestamps. The natural seed 3
overhead and gameplay views show its active cutoff, former loop and
dry strip. The playable seed 3 preview loaded without console errors.
Fourteen focused tests passed, including V55 seed 3 water-mask,
downhill-flow and bridge-collapse checks. All three V55 motion
tests passed again after softening the ordinary current shader, along
with the production build and diff checks. V55 remains uncommitted
for review. Vegetation wind and Enhanced graphics remain separate.

### V55 bank and abandoned-channel revision

Seed 1's separated pool is the generated oxbow. Its water layout has
no secondary pond, and V54 has no pool there. Comparison plots keep
the route centerline, logical cells and rendered triangles separate.
Section widths are measured by intersecting the actual rendered
surface triangles with cross-channel lines.

The earlier river radius gave both banks the same profile. The
excavation used a constant factor (0.23 times signed distance to
the bank), making a symmetric V even where the terrain allowed
a shelf. The seed 1 main-channel control sections measured
2.60–2.65 units across before revision. The exposed controls now
measure 3.28–3.66, while the two bridge sections stay at 2.61 and
2.62. The confluence is 2.55 to 2.59, and the selected tributary
section changes from 1.08 to 1.44 with a shallower bed.

The revision retains the centerline and samples the original terrain
independently on both banks. A low, open bank can spread into a shelf
while a rising bank stays more confined. The section survey blends
across neighboring stations and retains the original section near
protected routes. Any proposal that changes the protected wet
footprint, loses channel depth, closes an oxbow's dry strip, or fails
the existing route validator leaves the original channel in place.
Newly exposed channel margins become bare, nonfuel ground.

The untuned seed 29 comparison exposed a case where the bank grader
reached a receiving lake rim. A protected shoreline collar now keeps
the basin terrain intact and fades the river cross-sections into
the mouth. The V54 comparison is retained for that rim check.

The former channel now contributes both its curved alignment and its
graded bed to the oxbow. Bed samples set the remaining cross-sections,
with shallow sediment plugs tapering into both ends. This keeps the
remnant connected along the old bend and avoids full-radius end caps.
Logical reservations use the same fine-triangle edge and depth clipping
as rendering on reshaped water. Animation still uses the existing
current and ripple shaders.

Reference decisions compared relative width and depth over a few
channel widths. The real-world examples span longer absolute distances
than FireFront's 72-unit map. No real outline was imported.

- Glenwood Canyon and the New River near Fayette Station in the existing
  USGS windows support retaining uniform widths where the valley confines
  a reach. [USGS hydrography](https://www.usgs.gov/national-hydrography/access-national-hydrography-products)
- The USDA small-stream riffle–pool survey shows inside bars, outside
  cutbanks, and broad shallow sections. This informed the independent
  bank measurements, variable submerged shelf and depth limits.
  [USDA cross-section reference](https://efotg.sc.egov.usda.gov/references/public/WI/580-8_Detailed_Instructions_for_Reference_Reaches.pdf#page=4)
- The Mayes Lake and Crane Lake aerial view on the Pearl River and its
  sediment study connect the remaining wet outline to the abandoned
  bed and neck plugs. The Ucayali sequence shows the same pattern on
  a much broader floodplain. These informed the tapered end fill.
  [Pearl River field study](https://www.gcags.org/exploreanddiscover/2018/00405_willis_and_musselman.pdf#page=2)
  [NASA Ucayali sequence](https://science.nasa.gov/svs/the-meandering-ucayali-river/)

Across the same 40 seeds, all eight rivers accepted the final bank
sections. Seed 28 initially fell back on the 20° trail limit at
(128,112). It passed after adding the receiving-lake collar.
The five river maps with basins were retimed and rechecked after the
collar change. Bridge decks match earlier V55 across the sample.
The four accepted oxbows still occur on 1, 3, 14 and 24.

| Batch | River-to-lake fallback / failures | Median / worst earlier V55 → revised V55 |
| --- | --- | --- |
| Seeds 0–31 | 11 / 0 in both | 4.58 / 8.96 s → 3.85 / 10.81 s |
| Fresh eight | 1 / 0 in both | 3.18 / 6.45 s → 2.99 / 8.63 s |

These are whole-generation timings from separate runs using the same
seed sets and timer. They do not isolate bank grading. Reachability
and slope checks passed for all 40 maps. All eight generated river
maps regenerated to identical authored state when audited
outside the generation timer.


Fifteen focused tests passed before the receiving-lake correction.
Five targeted tests passed again afterward, including seed 29's
unchanged rim heights, the seed 1 water mask, and seed 3 downhill
flow, picking and bridge collapse. The production build and diff
checks passed after the final correction. Browser review captured
matched seed 1 views, seed 29's untuned reach, and seed 3's second
oxbow. The live seed 1 preview opened without console errors.
V55 remains uncommitted and V54 stays at `72722e6`.

V55 checkpoint review: oxbows work, and their shapes still need visual polish. Oxbow polish is outside V56.

### V56 vegetation wind

The local review profile is waterways-wind-v56. It uses the V55 generator
and preserves its map, fire, water, routing, and evacuation behavior.
The renderer uses the fire model's map-relative weather vector. Grass
bends most, brush flexes, and only tree crowns sway. A shared deformation
moves vegetation and its shadows together while keeping roots fixed.
Calm retains faint idle sway. Direction changes ease in smoothly.
Animate vegetation can be turned off in Weather, and the browser's
reduced-motion preference also suppresses sway. The visual clock pauses
when scene interaction is disabled or the document is hidden and rewinds
on simulation reset.

Seed 9 provides a fixed forest-edge comparison at calm, 20 and 40 km/h
and a normal-speed east-to-west reversal. The browser confirmed reset
and regeneration retained the unchecked animation option and reported
no console errors. Four-second browser frame samples after warmup on
seed 9 gave orbit medians of 6.90 ms with motion on and off (p95 7.60
and 7.50 ms). During active fire from (15,55), both medians were 7.00 ms
(p95 10.20 and 10.30 ms). These are browser frame intervals on one setup.

All 27 focused tests, the production build, and diff checks passed.
Human visual review is pending. Oxbow polish and Enhanced graphics remain
outside this increment.

### V57 vegetation fields

V56 was checkpointed at dce5ebc. V57 is the local waterways-fields-v57
profile and uses exactly the same generated map. Three original grass
meshes and three original shrub meshes are instanced. Broad seeded
coverage and smaller gaps group tall grass on moderate slopes and open
ground. A two-cell clearance around protected ground and trail cells
keeps tall blades away from approaches even while leaning. Each added
clump tracks its original grass cell's burn state. Replacement shrubs
keep their V56 cell ownership and fire anchors. No added assets or
logical fuel are needed.

The V56 wind clock and reduced-motion setting drive a position-based
wave across tall grass. Shrubs flex less, roots stay anchored, and the
baseline crown response stays the same. The shader shares the motion
with vegetation shadows.

Seed 9 at (14,104) provided the matched field views and the normal-speed
calm/east/west clip. Seed 10 at (8,101) supplied the untuned view. Browser
checks confirmed reset and regeneration retained the disabled animation
option, with no console errors. Four-second browser frame samples used
the same scripted orbit or fixed fire camera with wind enabled. V56 and
V57 medians were both 6.90 ms. Orbit p95 was 7.40 vs 7.60 ms. Fire p95
was 10.00 vs 10.10 ms, with 188 burning cells in each run from (15,55).
These are frame intervals from one browser setup. Visual review remains
pending. Flame animation, smoke, and oxbow polish remain deferred.
All 18 focused field, wind, Flexible navigation, and weather tests passed. The production build and diff check passed.

#### V57 continuous meadow revision

Removed the seeded interior-gap filter. The footprint is now determined
by broad seeded coverage, logical grass fuel, slope and clearance.
Every designated cell gets four independently grounded short clumps
and two or three taller clumps. Upright and arching blades mix across
the field. A separate regional seed-head layer keeps pale plumes local.
The nonfuel seams visible on seed 9 remain bare. There are 638 eligible
and fully planted cells on seed 9 and 1,234 on seed 10. The shorter
understory moves less, keeping visible coverage through strong gusts.

Inspected the free Quaternius Stylized Nature MegaKit glTF meshes from
the Godot Asset Store (CC0). Common Short/Tall measured 155/326 triangles
and Wispy Short/Tall measured 494/622. Inspected Mint's CC0 Pampas Grass
Plant and Tall Wild Grass Clump GLBs (18,688 and 18,296 triangles,
2,613,844 and 2,498,992 bytes). Mint's arching grass and pale pampas
heads guided simplified silhouettes. The Sucker Punch GDC session
informed the use of batched blades with spatially varying movement.
Four original shared strip meshes are used at runtime, with 15–18
triangles per clump and zero imported asset bytes.

References:
- https://quaternius.com/packs/stylizednaturemegakit
- https://store.godotengine.org/asset/quaternius/stylized-nature-megakit/
- https://mint.gg/free-3d-models/collection/grasses-and-reeds
- https://gdcvault.com/play/1027033/

Matched gameplay, overhead and footprint views cover seed 9 at (14,104)
and untuned seed 10 at (8,101). Seed 9 also has a normal-speed calm,
east and west comparison clip. Four-second matched browser samples
with wind enabled gave earlier/revised V57 orbit median/p95 values of
6.90/7.40 and 6.90/7.50 ms. Active fire measured 7.00/9.60 and
7.00/9.70 ms, with 188 burning cells in both runs. These are frame
intervals on one browser setup. All 18 focused tests passed, including
full eligible-cell coverage, matched fire and evacuation, and Flexible
cooled-brush traversal. Flame animation and smoke remain deferred.

### V58 animated flames and smoke

V57 is checkpointed at 1c52ded. The local waterways-fire-v58 profile
reuses the exact V57 map, vegetation and simulation settings. V58 reads
the existing burn transitions and uses two instanced rendering batches
for flame tongues and smoke. Grass stays low, brush uses clustered
tongues, and trees and occupied structure footprints have taller flames.
Per-source phases and vertical deformation keep adjacent fires from
pulsing together. Wind comes from the existing eased map-relative
weather vector. Smoke rises before drifting, and the budget is capped
at 144 wisps. Exhausted ground can emit faint wisps for up to 3.8 visual
seconds. Ruin heat rendering remains separate.

The effect clock freezes when scene interaction is paused or the
document is hidden. Reduced motion uses stationary flames and smoke
poses. Reset clears the batches and resets their clock. Regeneration
disposes the old scene. Automated tests covered effect pause, reduced
motion, reset, short cooling wisps, structure sources, the smoke
budget, and matching V57/V58 fire and final evacuation results.

Seed 9 supports both normal-speed clips: ignition (14,104) at the
dense field and (15,55) at the woodland edge. Both show calm, 40 km/h
toward east and a reversal toward west. In matched four-second
woodland samples, V57 median/p95 was 7.00/10.10 ms and V58 was
7.00/9.90 ms, each with 188 burning cells at the end of sampling.
The playable preview reset and regenerated seed 10 without console
errors. Review clips exercise grass, brush and trees. Structure
source and lifecycle checks are automated. Human visual review is
pending. Oxbow polish and Enhanced graphics remain deferred.

#### V58 live motion fix

The seed 9 review browser had system reduced motion enabled while the
Animate vegetation checkbox was checked. Weather updates reached the
app, but the renderer intentionally disabled grass displacement and
held flames and smoke still. Weather now explains that state and
offers an explicit per-session override for vegetation, flames and
smoke. It does not alter the system preference and still honors the
separate vegetation checkbox. V58 tall blades bend farther, with the
same grounded roots and field placement. Calm flame stretch and tip
motion are stronger without a change in tongue count.

The live Weather controls drove the tall-grass and fire render uniforms
through calm, east at 20 and 40 km/h, and west at 40 km/h. At the
woodland ignition (15,55), the 25-cell neighborhood kept the same fire
state across a half-second of calm animation. The grass ignition
(14,104) also kept the same local state and tongue count over two
samples while its animation advanced. Full-UI clips use actual browser
frames with fixed camera placement. The tour froze both visual clocks.
Reduced motion stopped displacement, reset emptied the flame batch,
and regeneration retained the explicit session choice. No browser
console errors were observed. Thirteen focused tests passed, including
the identical matched V57/V58 evacuation replay.

#### V58 layered fire, foliage and wind cues

The previous uncommitted V58 source and entry files are retained locally
under logs/v58/baseline. V57 remains at 1c52ded. The updated V58 renderer
uses animated layered flame sheets with a small-to-full-to-fade envelope
from simulation ignition age and the existing fuel duration assumptions.
Trees and structures have taller tongues. Grass smoke stays gray while
woodland smoke is taller, darker and fuller. The existing 144-wisp budget
is unchanged. The Weather opacity slider controls alpha alone. It defaults
to Normal and preserves the selected opacity across reset and regeneration.

Seeded field and shrub positions remain identical. Upright blades and
pale seed heads were retained, while wide flat plants and heavy blades
were replaced by finer geometry. Low, spreading and upright folded-leaf
shrubs retain burn anchors. The requested three crops were unavailable
in the message, so models were matched by the textual descriptions and
existing V58 views. Compared four local Quaternius Stylized Nature
MegaKit CC0 meshes on seed 9: Grass_Common_Tall (326 triangles),
Grass_Wispy_Tall (622), Bush_Common (900) and Bush_Common_Flowers (1368).
The final substitutes use original shared meshes. No comparison assets
were added to the runtime. Source: https://quaternius.com/packs/stylizednaturemegakit

White ground streaks use the same eased wind vector and visual clock as
fire. They fade out in calm or reduced motion unless the existing
session override applies. Show wind cue raises their density briefly
for four visual seconds. The shader uses a bounded batch of up to 160
seeded open-ground anchors and keeps trails and protected areas clear.

Matched normal-speed clips use seed 9 and fixed gameplay cameras:
calm grass at (14,104) through burnout, woodland at (15,55) with Normal
and 35% smoke, and the meadow without ignition at 40 km/h east then west.
In four-second matched woodland timing windows at 40 km/h east, both had
188 burning cells and a 7.00 ms median. Baseline p95 was 9.80 ms and
revised p95 was 9.90 ms. The main app accepted a wind cue and 35% smoke,
opened and closed the tour, reset, then regenerated seed 10 with settings
retained and no observed console errors.

#### V58 flame depth, tall plumes, and Quaternius foliage

Saved the preceding local source and entry files under logs/v58/pre-depth.
V57 remains replayable at 1c52ded. Reproduced seed 9's 40 km/h east-to-west
switch in the playable Weather controls. The old grass gust normalized
the interpolated direction, which could flip its spatial phase near zero.
The revised field weights the travelling waves by component strength
and keeps the clock running. Ground streaks shrink into the reversal,
and lofted smoke turns more slowly than the plume base.

Flame sprites now spread across each fuel source in width and, for
trees, height. Soft overlapping edges and a steeper-view adjustment
keep the front visible overhead. Existing burn age still drives
growth and fade. Charcoal smoke rises well above canopies, widens
as it rises, and uses one tall source per 1.1-unit neighborhood to
limit overlapping fragments. The cap remains 144 wisps. Normal and
35% smoke are shown in matched whole-map and close clips.

Imported Quaternius Grass_Wispy_Tall (622 triangles), Grass_Common_Tall
(326), Bush_Common (900) and Bush_Common_Flowers (1368), from the CC0
Stylized Nature MegaKit Standard archive. The meshes are indexed with
quantized positions. Textures are resized and Common Bush is green.
Wispy Tall has pale tips and the existing seed heads remain an accent
over short understory. Asset files total 248,622 bytes before transfer
compression (124,418 packed mesh JSON and 124,204 textures).
Source: https://quaternius.com/packs/stylizednaturemegakit

Four-second matched samples used seed 9 and WebGL timer queries on a
GeForce RTX 4060 Laptop GPU. Browser frame median/p95 and GPU median/p95
are in milliseconds. The idle camera stayed fixed. The active fire
used ignition (15,55), wind 40 km/h east, and 188 burning cells in
each sample.

| Configuration | Buffer | FPS | Frame | GPU |
| --- | --- | --- | --- | --- |
| Baseline idle | 1280 x 676 | 144 | 7.00 / 7.50 | 1.34 / 3.50 |
| Revised idle | 1280 x 676 | 144 | 6.90 / 7.60 | 1.75 / 3.31 |
| Baseline fire | 1280 x 676 | 144 | 6.90 / 9.80 | 1.59 / 4.37 |
| Revised fire, smoke on | 1280 x 676 | 144 | 7.00 / 10.20 | 2.38 / 4.79 |
| Revised fire, smoke off | 1280 x 676 | 144 | 7.00 / 10.20 | 2.26 / 4.72 |
| Revised fire, 60 FPS / 75% | 960 x 507 | 60 | 16.90 / 24.20 | 1.43 / 3.73 |

The software cap varies presentation intervals on the 144 Hz display.
Integrated GPU and phone were untested. Verified the live cue disables
with system reduced motion, the override enables it, and tour/reset
controls still work. The focused matched simulation replay preserved
fire state and final evacuation results.

#### V58 connected fire front and woodland motion

The preceding local V58 source is preserved in logs/v58/pre-front.
V57 remains replayable at 1c52ded. This revision adds one grounded
instanced layer for actively burning vegetation. Cardinal connections
use current burning neighbors and stay within each logical cell.
Isolated ignitions retain a small separate base. Water, routes, camps,
mineral faces, collapsed decks and cooling cells do not get the base.
Tongues retain their current count, motion and age while their lower
brightness drops where the connected layer takes over.

The previous charcoal pair used different puff sizes and size-dependent
cycle lengths, so their spacing drifted. Their tall centers rose much
farther than they drifted even when the live wind vector was nonzero.
The revised pair shares a cycle and stays half a cycle apart. Column
layers elongate and overlap, remain opaque farther into the rise, and
travel farther downwind. The upper layer still follows a slower wind
vector during reversal. Stable patch phases and the existing 144-wisp
ceiling keep overlapping draw work bounded. Smoke opacity and
Lightweight graphics retain their existing controls.

High wind increases upper-crown sway modestly, with a larger boost on
shorter trees. Upper woody branches flex slightly while the base and
most of the trunk stay fixed. Grass and shrub motion is unchanged.

Compared seed 9 calm (14,104) at gameplay zoom and overhead. The
woodland (15,55) replay holds a fixed camera through calm, 40 km/h
east, then west. Matched active-burn performance at 40 km/h east,
1280 x 676, on the RTX 4060 Laptop GPU reached 188 burning cells in
both runs. Browser median/p95 was 7.00/10.10 ms before and 7.00/9.80 ms
after. GPU timer median/p95 was 5.01/6.37 ms before and 5.17/6.50 ms
after. These are four-second samples from one browser configuration.

#### V58 fuller flame body and automatic wind streaks

The previous local V58 source and entry files are preserved in
logs/v58/pre-full-fire. The named screenshots and flame art were
unavailable in the message, so matched seed 9 replays reproduced the
overhead openings and side-view silhouettes. No reference image was
imported.

The calm (14,104) burn at 8.4 seconds has 53 actively burning cells,
62 unburned and six nonfuel within the 11 x 11 diagnostic window.
The central square is nonfuel. The revised lower layer arches up
and covers more of the actively burning footprint without filling that
square or narrowing the visible nonfuel boundary. Broader tongues
taper into the tips under wind. Grass stays low, brush clusters around
plant poses, tree fire includes a higher canopy source, and modular
origins use facade-relative wall and roof anchors. The seed 9 lodge
lights naturally about two simulated seconds after ignition at (109,62).

Removed Show wind cue. The same eased wind vector now drives automatic
streak density, opacity and travel speed. Calm and reduced motion
suppress the effect, with the existing session override available.
The playable UI accepted 0, 5 and 40 km/h and reversed west. Matched
fixed meadow views at calm, 20 and 40 km/h show automatic rendering.
Smoke, smoke opacity, Lightweight graphics and tree sway are retained.

Matched seed 9 active-fire timing at (15,55), 40 km/h east, reached
188 burning cells in both four-second samples at 1280 x 676 on the
RTX 4060 Laptop GPU. Browser median/p95 was 6.90/10.50 ms before and
7.00/10.30 ms after. GPU median/p95 was 5.30/6.97 ms before and
5.23/7.11 ms after. Both presented about 144 FPS.

#### V58 forked-tip silhouette trial

The annotated image informed the negative space between tips. The
shader tries alternating single-sided and two-sided forks among
simpler silhouettes, with each source's existing scale and phase.
The accepted lower flame and all fuel anchors, smoke, wind cues and
simulation rules are unchanged. Replayed seed 9, calm, ignition
(15,55), 35% smoke, at a matched gameplay camera. Forks are visible
on some isolated taller tongues but frequently blend into the dense
front. The change was not clearly better at gameplay zoom, so the
reviewed silhouette remains the default for presentation. The trial
is available locally through the V58 URL with flameTips=forked.
The reviewed source is also saved under logs/v58/reviewed-silhouette.

### V60 environmental motion review

V60 derives from V58 (eed23d6) and is selected with waterways-motion-v60.
V59 remains on local branch codex/v59-soul-experiment at 46156b7.
The usual bones marker remains in V60.

In a live, fixed-camera Chrome replay with reduced motion enabled, V58
advanced the pond and river time uniform but left their motion gate at
zero. The cascade uniform stayed zero. Using V58's session override did
not change either result because the water path received the unmodified
system preference. The V60 control and override feed both water materials
and the existing wind, flame and smoke effects. Water uses a paused
presentation clock, so hiding the scene, pausing its interaction or
turning motion off freezes the current frame. Turning motion back on
resumes the phase. The simulation clock is independent.

On the original water mesh, short bands of texture travel in the supplied
channel direction. Pond crests use warped, overlapping wave trains with
no channel current. The natural seed 10 cascade has coherent moving
ribbons over its existing slope; foam forms within the receiving reach,
widens, flows away and fades. The wet outline and bridge geometry are
unchanged. The clips show the naturally generated cascade and an
ordinary downstream reach on seed 10, and the pond on seed 9.
Each clip holds the same camera while switching motion off and on.
The water treatment used Brandywine Drop in RDR2 and Rockstar's GTA VI
water footage as visual references. All shader textures are procedural.

Smoke opacity and Lightweight graphics remain independent controls.
V60 remains local and uncommitted for review.

For the seed 10 river clip, a patch around the same bright streak moves
seven screen pixels right and three down between 3.41 and 3.72 s on
the 550 x 350 comparison frames. The paused pair remains stationary.

Matched seed 10 riverbank burn at (37,134), on the RTX 4060 Laptop GPU
with the camera on the cascade, measured 6.9 / 9.8 ms median / p95
render intervals at 906 x 576 (default), and 14.1 / 23.9 ms at
679 x 432 (Lightweight, 60 fps cap). These are presentation intervals,
which include the effect of the cap, rather than GPU render latency.

All 14 focused tests passed, including the matched V58/V60 run through a
final evacuation outcome. The production build and diff check passed.
Visual acceptance is pending.

### V61 uplands and natural waterfalls review

V60 was checkpointed at 524b5a2. V61 is selected with waterways-uplands-v61
and uses V60 environmental motion. No V60 generation path was changed.

Before tuning, the audit recorded seeds 0–11 and fresh seeds 6701, 6733,
6761, 6793, 6823, 6863, 6907, and 6947. Dry elevation is split into equal
vertical bands between its 5th and 95th percentile heights, with outliers
included in the end bands. A broad upland has at least 35% of dry area
in one cardinally connected upper component and at least 3 world units
between the two percentiles. Neither V60 batch met that test. Its largest
component was 14.5%, so existing isolated summits and narrow shelf
features did not account for whole uplands.

V61 adds an occasional connected upland over the existing hills and
valleys. Seeded rim direction, curving edge, shelf height and shoulder
width split the elevated area from a valley floor; a broader pass keeps
the original trail rules feasible. Settlement ranking favors an upper
Origin 1 and lower camps where legal sites exist. Existing candidate
retries can choose ordinary ground when the upland cannot be connected.
The audit found 7 broad uplands from 9 intended candidates. Seed 5 was
43.9% upper, 11.5% middle and 44.6% lower. Seed 6733 was 63.9% upper,
11.2% middle and 24.9% lower.

| Batch | Profile | Broad upland maps | Waterfall maps | Failures | Median / worst |
| --- | --- | ---: | ---: | ---: | ---: |
| Fixed (12) | V60 | 0 | 0 | 0 | 6.10 / 10.59 s |
| Fixed (12) | V61 | 2 | 1 | 0 | 5.49 / 12.47 s |
| Fresh (8) | V60 | 0 | 0 | 0 | 7.27 / 11.62 s |
| Fresh (8) | V61 | 5 | 0 | 0 | 6.54 / 16.13 s |

Each profile generated four river-bearing maps across both batches.
V60 showed two cascade reaches and V61 showed three cascades plus one
waterfall. The seed 1 waterfall drops 1.49 world units between roughly
(95.3,141.5) and (96.2,139.5). The survey requires a short steep face,
gentler sections at the approach and landing, a continuously wet center,
and separation from bridge decks and banks. Faster ribbons use the
existing face mesh and feed the slower receiving foam. The seed 10
longer descent stays a cascade. The separate sharp-lip test uses a
controlled channel profile.

All 20 V61 maps passed the existing trail and bridge validator, initial
reachability for every spawn under A* and Dijkstra in both path-first and
flexible modes, downhill station checks, and sampled rendered-water ray
checks against the logical mask. A playable seed 5 replay (ignition
57,0; Local, A*, path-first, calm) showed agent 1 from Origin 1 reach the
lower Safe 1 camp at 91.5 simulated seconds. Its sampled terrain
elevation dropped from about 7.36 to 0.01 world units. The normal-speed
clip follows a section of that actual run.

All 11 focused tests, the production build, and the diff check passed.
The seed 1 test also checks the waterfall render weights and traces the
water mesh and logical mask across the face. Temporary camera and replay
probes were removed after capture. V61 remains uncommitted for review.

### V62 evacuation readability and camp visual review

V61 was checkpointed locally on codex/v61-uplands at c41c2ef. V62
is an opt-in presentation profile (waterways-evacuation-v62) based on
the same generated map. Departure cards use a door-and-arrow icon with
a rectangular outline; safe-zone cards use a shield with a checked
destination icon and clipped corners. Screen-relative scale keeps the
labels readable at overview and camp zoom. The setup texts sit directly
beside their settings, and the top-bar action reads Replay tour.

The pause marker observes contact with another agent near a still-open
crossing. The warning triangle reflects the existing trapped state
(No route found), which can change on an ordinary routing retry. Neither
marker participates in movement or planning. Recoloring keeps all tent
and log geometry in place. Seeded cloth themes, wood grain tones and
three different arrangements of supplies fit within existing camp prop
footprints. Fence lines, gates, shelters, walkable space and seating
capacity are unchanged.

### Agreed backlog

- Shelter capacity with rerouting and an animated bunker door.
- Normal and Be the Devil ignition modes.
- Occasional visible flammable trail segments.
- Cumulative heat exposure and health.
- Perception-based thoughts, witnessed losses, expressions, and agent capability variation.
- Birds and moonlit Night mode.
- Enhanced graphics remains deferred.

The seed 4 matched overview and close-up and the seed 6733 camp alternate
were inspected in Chrome. Replay tour opened its first step from the
top bar, and the three setup descriptions appeared beside the controls.
The labeled one-crossing fixture showed an open-bridge queue while
agents were still evacuating, then four warning markers in a separate
replay after the same bridge collapsed. The matched playable seed 4
regression reached identical V61 and V62 outcomes, positions and fire
states. All 15 focused tests, the production build, and the diff check
passed. Review is pending and V62 is uncommitted.

### V62 Safe Zone 1 follow-up

Seed 4, calm, Local / A* / Path-first, ignition (143,80).
The recorded replay still had 12 agents evacuating between 57.45 and
75.40 s, with a gap between arrivals. A position trace found no sustained
approach stall. Several incoming agents overlapped already-counted camp
occupants. For example, agents 0 and 12 were about 0.012 world units apart
at 76.05 s and each eventually contributed exactly one arrival.

V62 camp occupants now keep their parking and settling paths clear of
the existing shortest arrival lanes from the trail entries. This leaves
the evacuation graph and movement rules intact. The same replay recorded
no overlap between incoming and evacuated agents at Safe Zone 1 after
the adjustment, with the same individual arrival times and all 20
counted by 89.05 simulated seconds. The controlled bridge fixture
continues to distinguish a queue from a blocked route.

A separate outline layer pulses on the departure and destination cards
before ignition, vanishes while the run is active, and returns on reset.
Reduced motion uses a steady outline. Text and icons stay at full
opacity. Shelter capacity and bunker changes remain pending.

The Chrome replay verified the pulse before Start, its absence during
the approach, its return after Reset, and constant outline opacity
under reduced motion. All 16 focused tests passed. Temporary recording
probes were removed after capture.

V62 marker follow-up: Leaving or skipping the tour shows full-sized
endpoint cards for four seconds. They settle to the older
distance-based sizing with a small legibility floor. A thicker
outer halo pulses independently of the labels and icons.
Chrome verified the size change, repeat tour behavior, and the
steady reduced-motion halo. Five focused tests passed.

### V63 shelter capacity and bunkers

V62 marker polish is checkpointed at 69c17ea. The compact cards use
Start / Safe Zone names and a thinner on/off halo. Default and
Lightweight both draw labels on the same 906 x 576 overlay in the
matched overview; only the world buffer drops to 679 x 432.

V63 uses waterways-shelters-v63. At generation, the bipartite match
checks actual reachable destinations per spawn in both Path-first and
Flexible mode, then selects the closest-to-balanced feasible capacities.
Admission is a single synchronous reservation on entry into a camp
arrival zone. A full destination is removed from unadmitted agents'
goals. If the usable graph has no reachable vacancy, agents retain the
trapped state and the UI explains why. An open alternate can be used
without changing the route cost or the fire safety rules.

Occasional bunker sites reuse a camp tent footprint and admit one
visual entrant at a time. The door remains open while any admitted
occupant is still on the surface. The tevy Cold War Bunker Blast
Door v1 LOD2 is CC0 1.0. The local asset keeps its hinge and replaces
its compressed textures with flat colors. Source and license are
recorded in public/shelters/README.txt.

Focused tests cover competing for a final spot, overflow rerouting and
a blocked alternate with both planners, assignment feasibility, seed
3's full bunker entrance, and reset. V63 remains local and uncommitted.

Chrome replay, seed 6 at (6,2), with Local awareness, A*,
Path-first and default weather: Bunker 2 reached 10/10 at 68.10
simulated seconds, agent 18 rerouted at 68.15, and closure began at
96.95 after the last admitted agent cleared the entry. Reset restored
0/10 and the fully open door. Temporary review probes were removed.

V63 completion: The bunker replaces the camp dressing at its stop.
Chrome found only the bunker entrance and its terrain support.
The approach, capacity and occupancy marker remain in use.

The seed 2 screenshot run could not be identified without its
ignition and weather. In a controlled calm, Local, A*, Flexible
replay at (91,64), 17 had evacuated at 85.90 s. Safe Zone 1 was full.
The remaining three all had actual and locally known routes to
Safe Zone 2 (48, 52, and 57 cells). All 20 arrived by 119.15 s.
This replay showed a capacity diversion and no trapped agents.

### V64 fire and survival review

V63 is checkpointed at `1950eb2`. In V64, Normal retains one selected ignition.
Be the Devil lets the player choose up to three legal starts before running the
evacuation. Clicking a selected start in placement mode removes it. Starts
ignite together and both modes lock once the run starts. Reset retains the mode
and clears all ignition selections.

An optional, seeded three-cell stretch of ordinary trail can carry dry grass
fuel. Pale straw marks it. Trail geometry and traversal rules are unchanged.
Camps, their connections and setbacks, buildings, entrances, spawns, and water
are excluded. Seed 4 has the marked section at (46,49) through (48,49).

Agents start at 100 health. The strongest nearby active flame within 2.4 world
units drains up to 36 health units per simulated second with quadratic distance
falloff. Damage stops outside the radius or when the fire stops burning.
Health does not regenerate within a run. Earlier direct-contact and structure
loss checks still take precedence. Inspect an agent's cell in Map & fuel to see
health and what caused the damage or loss.

Controlled automated cases: the escaping agent evacuated with 83.1 health, with
no further damage while the fire was still active. A nearby stranded agent lost
all health at 8.20 seconds without entering a burning cell. A distant trapped
agent still had 100 health at 12 seconds. Direct contact caused a time-zero loss.
In the local browser, Be the Devil accepted three clicked ignition sites, locked
at Start fire, and reset to the same unlocked mode with no selected ignition.
V64 remains local for visual review.

V64 follow-up: The single-front bunker uses the reserved footprint, a solid rear
wall and a front-only settling waypoint. V63 replay keeps its previous bunker
selection. A 20% seed gate allows at most one bunker in V64. In the browser,
seed 6 reached 10/10 at 68.10 s and closed at 99.10 s, after all ten entered.

Flexible agents whose shelter route and existing buffer escape fail can step
toward lower heat through legal neighboring ground, then retry the shelter
route. The retry avoids recently abandoned hot cells until they cool. Focused
fixtures covered one-sided heat with a grass escape, blocked escape, and an
unexposed trapped agent. Path-first keeps its established behavior.

On the original seed 4 preview URL, the old ignition selector was present as
a small inline control after load. It now has a dedicated row above Place
ignition. Chrome verified three placements, Start, and reset. The fixed-step
test verifies all three start together. The focused suite, production build,
and diff check passed. V64 is held locally for review.
The seed gate selected 197 of seeds 0–1023 (19.2%). A separate focused
recovery case verified that a Flexible agent retried and reached its shelter
after the approach cooled.
The completed-map sample for seeds 0–19 had one bunker (seed 6) and no generation failures.

V64 ignition correction: Be the Devil stages any number of distinct eligible
sites before Start. After Start, Place ignition remains available while the run
is active. Live clicks queue eligible cells for the next fixed fire step while
the existing clock and evacuation continue. Duplicate pending and ineligible
sites are ignored. Reset clears staged and queued ignitions and keeps the mode.
Chrome on the original seed 4 review URL verified five initial clicks and
three further live clicks. All eight selected sites burned, the simulation
clock kept advancing, and reset restored twenty waiting agents with no fires
or selected sites. The temporary browser readout was removed.

### V65 agent experience and moonlight

V65 is a separate opt-in profile over V64. Seed and agent ID determine pace
(88–112% of base walking speed) and the tolerance for taking a hotter first
step. If a cooler legal alternative is found, the agent can follow it.
The normal navigation graph, hazards, planners and ignition rules remain in use.
Thoughts and poses respond to state changes and events. Witness reactions
require nearby sight and screening by terrain or buildings. Inspect agent
shows the chosen agent's current thought and remaining route.

Seeded flocks cross the landscape from different headings, with quiet gaps.
Bird animation respects the environmental motion setting. Moonlit Night mode
changes scene lighting and exposure only. Enhanced graphics stays deferred.

Chrome on seed 4 verified five staged ignitions, no fire before Start, three
more ignitions during the run, continuing time and a reset to 20 waiting
agents with no active fire. The same preview showed a live route, current
thought, moving birds, and Night lighting. Toggling Night left synchronous
simulation time, fire states and agent counts unchanged. Headless Chrome
needed the existing motion override for moving birds. Temporary probes were
removed. V65 remains local for review.

Seed 4 stall follow-up. The screenshot did not include the selected start
cell or weather history. A controlled Normal run using (85,126), Local,
A*, Path-first, 31 km/h west and 20 C reproduced a real queue stall.
Five agents stopped near (63,82) with valid actual and Local routes to the
second shelter. The lead agent could not reach its tread center because
another body occupied the approach. Refined-tread movement previously
required that center before replanning. V65 now replans from the occupied
cell if recentering is blocked, and the existing steering check still
validates the following segment. The controlled run finishes at 138.10 s
with 17 evacuated and three lost. Its previous run was still unfinished
at 260 s with five stuck. No other seed was needed for this diagnosis.

V65 polish and checkpoint review. Seed 4 in Chrome showed one flock with
five fork-tailed birds and four broad-winged birds. The nine wing angles
were distinct and changed between frames. A focused test also checked a
second heading, quiet intervals, and reduced motion. The models are
original lightweight meshes with shared geometry and materials.

Live Normal replay, ignition (46,49), Local, A*, Path-first, wind west at
31 km/h, 20 C: Agent 13 found a blocked route at 18.90 s, reacted to close
fire at 23.20 s, and Agent 14 witnessed a nearby loss at 29.00 s. A separate
controlled capacity test checked both a known reachable alternative and
no alternative. The full-shelter reaction requires being near the
destination and only mentions another shelter after finding a route to
it. Thought alternatives are seeded and skip the last line used for the
same trigger. The seed 4 contested-center regression still passes.

## Public assignment submission

The public V65 source snapshot derives from 91bfe94 without importing
the intermediate local Git history. The simulator is the default Pages
entry. The ten original V40/V42 exports retain their non-commercial
educational attribution; the V39 bundled-example derivatives, Sandstone
Butte, V46 pending-clearance exports, and local authoring files stay in
the review checkout. The older Assignment 6 playtest paths are preserved.
The full historical asset-dependent test suite remains in the review
checkout. The Pages workflow runs the submission regression selection
and validates its final upload tree.

Chrome verified seed loading/regeneration, Normal ignition, reset,
Inspect agent with A* and Flexible, closed-by-default Map & fuel,
readable inspected cell state, five staged Be the Devil ignitions and
three live additions on the frozen V65 preview. No UI repair was needed.

### Local follow-up — trapped Global replanning

A Global agent whose shelter search failed retries if a usable cell opens,
including farther down its route, or if its occupied cell enters a hazard
buffer. An unrelated closure or hazard change on impassable terrain no longer
restarts searches. Local observation and retry behavior are unchanged.

The controlled seed 56770 test starts with Normal ignition (12,43), Global,
Dijkstra, Flexible, northeast wind 40 km/h and 20 C. At 41 s the remaining
shelter approach is sealed using a diagnostic hazard mask. With 10 agents
trapped, 30 harmless changes on impassable forest triggered 300 searches at
59.36 ms median agent update before and zero searches at 1.76 ms after.
This is a diagnostic fixture, not a reconstruction of the screenshot ignition.

### V65 trapped replanning and cooler-ground retreat

- Controlled seed 56770 replay used Normal ignition at (12,43), Global / Dijkstra / Flexible, northeast at 40 km/h and 20 °C. At 41 simulated seconds a diagnostic mask cut the remaining shelter approach, leaving 10 evacuated and 10 trapped. Across 30 toggles on an already impassable forest cell, shelter searches fell from 300 to 0 and median agent-update time went from 59.36 ms to 1.76 ms (p95 71.98 ms to 3.73 ms). This measures simulation updates in a controlled fixture. Opening a legal connection eight cells away still restarted evacuation. Local hazard knowledge remains local.
- After normal shelter routing and buffer escape fail, the V65 fallback can take up to six legal steps through equal or decreasing heat to a cooler cell. It follows the active navigation graph and avoids retracing the hotter approach while it remains hotter. Heat and loss still follow actual position and exposure.
- Run node --test tests/trappedReplanning.test.js tests/heatRetreat.test.js to exercise reopening, equal-heat steps, off-trail restrictions, and shelter arrival. The combined focused run passed 22 tests. The production build passed with the bundle-size warning. The seed 4 contested queue still finishes naturally. The revised heat behavior changed its shelter counts.

### V65 shared Global shelter routes

Global agents share distances computed from the shelters that can still admit agents. Disconnected agents skip the full search and retain the six-step cooler-ground fallback. When routes reopen, agents with the seeded direction preference can recover the same shortest route directly. Local and agent-specific searches retain their own hazard masks and use a heap for the open queue.

Controlled 144 x 144 Global/Dijkstra/Flexible stress fixture with 20 agents and an impassable cut: retry median 808.33 ms to 2.79 ms, worst 1177.10 ms to 6.48 ms. Reopening a gap took 1551.22 ms before and 7.62 ms after, and all 20 agents resumed with identical paths. These are simulation timings, not browser FPS. The exact seed 123 multi-ignition browser run remains unverified. Focused regressions and production build passed.
