# Assignment 6 human agents

## Civilian roster and camp presentation refinement

The production-preview diagnosis on seed 42 found the browser was asking
for reduced motion. Previously the simulator returned a static pose even
while the character translated. Moving characters now blend the source
gait with the standing pose in reduced-motion mode. Standing and yielding
agents remain still. Full motion uses the same distance per stride as
before, with a slightly stronger arm swing for readability. Instances
retain distinct phases through pauses.

The civilian roster uses Kenney models A, B, C, E, F and P. They include
different casual clothing, hair and skin tones. The six original model
and atlas filenames and CC0 terms are recorded in the
[asset provenance](../public/characters/kenney/SOURCE.md). Each origin
cycles through the roster in a deterministic order, including after a reset.
Each appearance shares one batch per articulated mesh.

The original `tent_smallOpen` A-frame is used at its accepted proportions.
The approach aligns with the open side of the entrance, and the model
leans under the canvas while its feet remain on the terrain. Occupants
are hidden after going inside. After terminal evacuation, at most one
overflow occupant per camp takes occasional walks with pauses. Table and
tent occupants stay in place. The existing path, reservation and body
clearance checks apply to these walks.

## Kenney character, body clearance and camp settling

The user passed the original hiker scale, grounding, bridge crossing and
reset checks. That acceptance applies to the original models described
below. Review of the Kenney replacement and camp behavior is pending.

The main simulator loads the civilian `character-a.glb` and its
`Textures/texture-a.png` atlas from Kenney's Blocky Characters 2.0
(CC0 1.0). The original `static` and `walk` clips use articulated limb
nodes. Six instanced meshes share the source geometry and atlas. Each
agent's displacement advances its own walk phase, sets its heading and
grounds the lowest boot on terrain or deck. Idle and reduced-motion
poses use the static clip. The standing height remains 0.494 world
units. [Official pack](https://kenney.nl/assets/blocky-characters) ·
[Kenney's archive mirror](https://opengameart.org/content/3d-rigged-characters)

Generated camp sessions check proposed movement against other bodies.
The 0.092-world-unit radius comes from the scaled torso and standing
boots. Animated arms are outside that footprint. Clear steps proceed
normally. Contact can stop a step, allow a turn from an already occupied
cell, or trigger a short passing maneuver within the permitted corridor.
Sensing, hazards and bridge occupancy all use the actual position.
Historical timing fixtures and the benchmark retain their old movement rules.

Arrival at a valid assembly cell is counted immediately. A separate
camp controller reserves accessible table, tent and overflow spots.
Agents walk there, with tent occupants hidden only after stepping inside.
These walks can continue while results are open. Reset clears placements,
reservations and pose history. There is no camp capacity or survival rule.

Seed 42 replay: Local, A*, Path-first, no wind, 20 °C, ignition
`(32,94)`. The automated replay crossed the west bridge exit at 63.70
simulated seconds and counted all 20 safe at 168.85 s, versus the prior
131.45 s without body yielding and camp positioning. Browser captures
show the cabin scale, the same bridge camera at 62.00/62.20/62.40 s,
an agent entering a tent and an agent at a shelter table. The capture
uses a fixed simulation clock and closer cameras for the detail panels.

## Original hiker checkpoint

The main simulator now renders original low-poly hikers. The local Kenney
asset subsets contain foliage, rocks and camp props, with no suitable human
model. FireFront builds the hikers from Three.js geometry. There is no new
asset download or third-party character license.

The hikers stand 0.494 world units tall next to a 0.60-unit cabin door.
Camp log seating is sized up to 0.20 units and raised bridge rail centers
sit 0.19 units above the deck. Jacket colors preserve the state cues,
with a small palette for moving agents. Five instanced batches share geometry
and materials. The walker
faces measured movement and swings its arms and legs based on distance
traveled. At least one foot is planted at the sampled terrain or deck
height. Waiting, trapped and terminal agents hold a standing pose. Reduced
motion keeps the pose still. The bodies use existing agents' positions and
can overlap when two agents occupy the same position.

Seed 42 review includes the Origin 2 cabin at setup and westbound hikers
on the bridge at 62.00 simulated seconds, in gameplay-zoom and close detail
views. The detail camera is closer than the regular gameplay view and hides
the map labels for the cabin panel only. The capture uses the simulator's
map and models with normal lighting.

Replay with seed 42, Local awareness, A*, Path-first, calm wind and 20 °C.
Ignite at (32,94) and watch the bridge near row 48 from about 59 to 64 seconds.
Reset should return 20 waiting agents and regeneration should replace the
old scene. Browser automation confirmed the ignition, 20 moving agents,
20 waiting after reset, and a fresh seed 42 scene without console errors.
The 44 focused tests passed, including one model group per regenerated
scene, resource disposal, pose reset, and the existing count and bridge
regressions. The production build and diff checks passed.
The user subsequently passed scale, grounding, bridge-crossing and reset
checks on this original artwork. Flexible navigation,
its escape fix and the opt-in grass trial remain in their existing review
states.
