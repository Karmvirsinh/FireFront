# V42 original Gaea landforms

Assets created with QuadSpinner Gaea.

The catalog contains 16 distinct locally playable Gaea landforms and
counts Sandstone Butte once. V42 can select any of the 16. V39, V40
and V41 retain their own historical selectors. Catalog inclusion and
eligibility for local generation do not grant publication permission.

| New form | Nearest earlier entry | Distinguishing shape and movement |
| --- | --- | --- |
| Asymmetric upland | V40 Mesa and ramped shoulder | Wide tilted crown with a broad descending flank. The older mesa has a compact rim and a narrow shoulder. |
| Notched crest | V39 Divided ridge and Broad saddle, V40 Offset peaks | One long crest is incised by a narrow local gate. Placement requires the two aligned crest sections to stand above both transverse flanks. |
| Terraced side shelf | V39 Stepped valley wall | Continuous contour-parallel bench between a lower and an upper riser, fitted to one side of an existing valley. |
| Exit-ramp basin | V39 Eroded basin, V40 Ravine mouth | Wide depressed floor with one ramp to a low exterior toe, rather than an enclosed crater or a narrow linear cut. |
| Branching spur | V40 Crescent hollow and Low knolls | One uphill root divides into two downhill shoulders with separate toes, rather than a ring or a chain of independent crests. |

The review also compared the V39 Broken escarpment's separate table
surfaces. None of the new graphs reuses its input or that of any other
catalog entry. Each project combines two separate FireFront-authored
contour inputs and finishes with native Gaea Erosion2. See
[editable sources and export records](../terrain-authoring/gaea-v42/exports.json)
for graph paths, native logs, measurements, and SHA-256 hashes of the
512 × 512 PNG16 exports and prepared runtime rasters. The local raw
PNGs are kept under logs/v42-gaea. The browser requests only the
selected 256 × 256 unsigned little-endian raster, 131,072 bytes.
The five runtime files total 655,360 bytes on disk.

Builds ran locally with the installed Gaea Build Swarm 2.3.1.0 Community
edition in a Windows pseudo-terminal. The native logs record four
completed nodes and one export per graph. The author.py generator
reproduces the editable graphs and their two inputs each. Runtime
conversion averages 2 × 2 source samples and rounds to unsigned 16-bit.

V42 keeps its two seeded new-form proposals when present. After a miss
it can consider up to three distinct older forms drawn from one pool.
When the original new-form gate skips, a separate 55% draw determines
whether to nominate older candidates. Gentle terrain stays procedural.
V39 and V40 forms retain their own site checks. Sandstone Butte is an
ordinary older draw and still requires the historical ridge-family
summit eligibility. The browser reads only the first fitting export.
A terrain redraw can refit or drop the overlay, and the layout still
has to pass the existing placement and route checks.

## Use status

These are original outputs for local review. The Community terms allow
attributed non-commercial FireFront use where terrain is incidental
to the evacuation simulation. Public attribution is the credit shown
above. The five V39 example-derived exports remain local-review-only.
The ten FireFront-authored V40 and V42 exports are recorded for the
stated attributed non-commercial use. Six are local-review-only:
five example-derived V39 forms and the separate bundled Sandstone
Butte example. These are source and rights classifications, independent
of which profiles can load the forms. Roughly 34 forms remain toward 50.

- [Gaea EULA](https://www.quadspinner.com/PDF/Gaea2-2025-07.pdf)
- [QuadSpinner creator ownership guidance](https://help.quadspinner.com/article/13-do-i-own-the-content-i-create-in-gaea)
- [Gaea Build Swarm command line](https://docs.gaea.app/developers/automation/cli/index.html)

## Active V42 selector audit

All 16 rows are available in the local catalog and eligible in corrected
V42 when a candidate passes the site check. Before the fix, only the
five V42 originals were eligible. The 0–31 sweep counts completed maps.
The 0–1023 scan counts selection after site checks but before map building.
An example seed identifies a separately confirmed completed map.

| Form | Source | Before, 0–31 maps | After, 0–31 maps | After, 0–1023 selector | Example seed |
| --- | --- | ---: | ---: | ---: | ---: |
| Sandstone Butte | Bundled example | 0 | 0 | 1 | 119 |
| Divided ridge | V39 example-derived | 0 | 0 | 15 | 116 |
| Broad saddle | V39 example-derived | 0 | 0 | 15 | 190 |
| Broken escarpment | V39 example-derived | 0 | 1 | 14 | 10 |
| Stepped valley wall | V39 example-derived | 0 | 2 | 21 | 24 |
| Eroded basin | V39 example-derived | 0 | 0 | 14 | 204 |
| Crescent hollow | V40 original | 0 | 0 | 6 | 361 |
| Mesa ramp | V40 original | 0 | 0 | 11 | 97 |
| Ravine mouth | V40 original | 0 | 0 | 6 | 63 |
| Low knolls | V40 original | 0 | 0 | 12 | 162 |
| Offset peaks | V40 original | 0 | 0 | 12 | 264 |
| Asymmetric upland | V42 original | 5 | 5 | 156 | 0 |
| Notched crest | V42 original | 2 | 2 | 72 | 8 |
| Terraced side shelf | V42 original | 4 | 4 | 110 | 2 |
| Exit-ramp basin | V42 original | 1 | 1 | 111 | 30 |
| Branching spur | V42 original | 3 | 3 | 137 | 11 |

Procedural-only maps in the full sweep went from 17 to 14.
Generation failures went from 0 to 0.
The larger selector scan returned no export on 311 seeds.
The original 17 maps were completed maps without an authored export.
Eight skipped the original V42 nomination and nine did not pass site
selection on either new candidate. The older forms were never asked.

Local audit records are in logs/v42-gaea/selector-audit.json,
selector-expanded.json and selector-witnesses.json.
