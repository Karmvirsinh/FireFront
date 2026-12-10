# V40 original Gaea catalog

Assets created with QuadSpinner Gaea.

These five projects start with independent FireFront-authored height
contours. Each editable Gaea graph imports its own two grayscale
components, combines them, and runs a native Erosion2 finish before
export. The graphs use no bundled landform inputs. The contour formulas
are also editable and reproduce the inputs via author.py. The runner
used the installed Gaea Build Swarm 2.3.1.0 Community in a
pseudo-terminal. Swarm migrated the erosion node settings and verified
all four nodes completed for each export.

| Form | Editable project | Source PNG16 bytes | Runtime bytes | V40 example |
| --- | --- | ---: | ---: | ---: |
| Crescent ridge and hollow | crescent-hollow.terrain | 226,445 | 131,072 | 15 |
| Mesa with ramped shoulder | mesa-ramp.terrain | 242,555 | 131,072 | 31 |
| Ravine opening into a valley | ravine-mouth.terrain | 268,834 | 131,072 | 25 |
| Chain of low knolls | low-knolls.terrain | 186,849 | 131,072 | 2 |
| Offset peaks and pass | offset-peaks.terrain | 249,674 | 131,072 | 0 |

The .terrain files and their relative input PNGs live in
terrain-authoring/gaea-v40. Open the selected project in Gaea with the
adjacent inputs directory. Each height output was built as 512 × 512
grayscale PNG16. Original exports and full Swarm logs are under
logs/v40-gaea/<name> as <name>_Out.png and swarm-build.txt. The portable
exports.json records exact paths, sample ranges, SHA-256 hashes and
build excerpts. Runtime files average each 2 × 2 block into a
256 × 256 little-endian unsigned 16-bit raster. They total 655,360
bytes on disk. The normal runtime fetches only the chosen file
(128 KiB). An ordinary or rejected seed fetches no height file.
Seed 8 still chooses the separate 512 KiB Sandstone Butte file.

Candidate sites are scored on unmodified v38 terrain before fetching.
The crescent prefers a hollow with higher banks behind it. The mesa
requires a higher back, a falling approach and a gently sloped toe.
The ravine requires lower terrain at its mouth and nearby banks.
Its deepest added cuts are kept above a descending floor tied to the
existing outlet elevation, so the fade cannot dig a closed pit below
the outlet. Knolls favor quiet ground along a contour. Offset peaks
favor opposing rises and lower flanks. All five use the existing
continuous surface, layout and route validators. Seed 4 demonstrates
an ordinary map after site rejection. In the matched mesa and ravine
examples, both profiles chose the same underlying terrain attempt.
Water and settlement placement can respond to the new landform. The common-scale export sheet is v40-gaea-exports.png and the matched playable sheet is v40-gameplay-matched.jpg, beside the local FireFront worktree.

## Use status

The five original V40 height outputs are eligible for an attributed,
non-commercial FireFront release where terrain is incidental to the
evacuation simulation. This follows sections 1.2, 1.4.1 and 2 of the
Gaea EULA and QuadSpinner's creator ownership guidance. Those terms
do not provide unrestricted commercial rights. Preserve the visible
credit above in any future public description. All five V39
example-derived exports remain explicitly local-review-only.
Sandstone Butte remains a separate historical asset.

Catalog totals, excluding Sandstone Butte, are ten locally playable
exports and five verified for the stated non-commercial public use.
Roughly forty more distinct playable forms remain toward fifty.

- [Gaea EULA](https://www.quadspinner.com/PDF/Gaea2-2025-07.pdf)
- [QuadSpinner creator ownership guidance](https://help.quadspinner.com/article/13-do-i-own-the-content-i-create-in-gaea)
- [Gaea Build Swarm automation](https://docs.gaea.app/developers/automation/cli/command-line-automation.html)
