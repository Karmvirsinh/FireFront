# V39 local Gaea catalog

Assets created with QuadSpinner Gaea.

The first batch uses five independent height graphs from the installed Gaea
2.3.1.0 Community examples. Build Swarm exported each at 512 × 512 in a
pseudo-terminal. The selected height node was marked for PNG16 export in
a local project copy. The basin copy adds Gaea's Invert modifier after
erosion so its center exports as a depression. The control run rebuilt
the prior Sandstone Butte. The ordinary redirected console produced an
invalid handle error. A pseudo-terminal resolved it.

| Feature | Installed source project and exported node | Preview seed | PNG16 bytes | Runtime bytes |
| --- | --- | ---: | ---: | ---: |
| Divided ridge | Structure - Custom Mountain Range, Erosion2 (791) | 17 | 340,075 | 131,072 |
| Broad saddle | Structure - Controlled Mountains, Erosion2 (950) | 52 | 313,593 | 131,072 |
| Broken escarpment | Structure - Shattered Plains, Stratify (705) | 56 | 377,661 | 131,072 |
| Stepped valley wall | Structure - Sandstone Canyon, Erosion2 (629) | 50 | 360,070 | 131,072 |
| Eroded basin | Crater - Irregular, Erosion2 (581) with Invert | 53 | 282,199 | 131,072 |

The first four copied projects and their original PNG16 outputs are under
the corresponding feature name in ignored logs/v39-gaea. The final basin
uses basin-invert.terrain and basin-invert/eroded-basin_Out.png. The
common-scale v39-gaea-exports.png, playable v39-gameplay.jpg and paired
v39-matched.jpg review sheets are next to the local FireFront worktree.
The two extra candidate exports, Collapsed Gullies and Side Carved
Mountains, were inspected and left outside the playable catalog.

PNG16 export SHA-256 in table order:

- Divided ridge 4a72d8dc9888b0ddb5414799860b377c62bc1059665b91f66b9ea1848254cb70
- Broad saddle 7909128ac8b57d55c6b203be8ab40cc8d1deabf5160fef2e6254275bb67e7d53
- Broken escarpment e4ea343ac50dce7cd5cc0e8c5af09024e35ecd2278cddcfe598149e2343e4857
- Stepped valley wall 810d50553e5edfc02b31237c98b5e388d3f56cf80857d2e39822b78d310f3d75
- Eroded basin dc67b148628008785773dfd8b50b9e91743e27533830b93952a8b3a819ce378b

Each runtime file averages 2 × 2 source samples, rounds to the
nearest integer, and stores 256 × 256 little-endian unsigned 16-bit
samples. The five prepared files total 655,360 bytes on disk. The
browser requests one selected file, 131,072 bytes for a batch feature.
Ordinary seeds such as 51 load no height asset. Sandstone Butte stays on
its earlier selection stream and uses its existing 524,288-byte file.
Seed 8 selects that historical asset. See [Gaea trial](gaea-trial.md)
for its source details.

The v39 seed stream chooses a feature independently of routes, plants,
and rocks. A second stream ranks sites on the v38 procedural relief and
rotates the footprint to suit surrounding high or low ground. The ridge
and escarpment contribute locally signed relief. The pass uses the
portion of its export between two peaks. Seed 52 has shoulders at
3.91 and 4.55 m above the procedural datum with a 2.25 m low point
between them on that sampled section. This is a terrain pass and is
independent of whether a trail is selected through it. The valley wall
uses one side of the canyon export and aligns uphill. The basin only
lowers ground. Smooth blending goes to zero at each footprint edge.
The existing placement and traversal rules then validate the finished
map. Camps, paths and water locations can respond to the new relief.
The matched sheet uses the same procedural attempt and camera in each
pair. The accepted seed 53 lake moves when generation fits the basin.

The example graphs belong to QuadSpinner and are kept outside the
app. All five example-derived exports are local-review-only under the installed
Community edition. No permission for public redistribution of the
bundled graph exports is asserted. The catalog contains five new
playable exports and one separately tracked historical Sandstone Butte.
Roughly 45 more distinct landforms remain toward the new collection of 50.

[QuadSpinner EULA](https://www.quadspinner.com/PDF/Gaea2-2025-07.pdf) ·
[Gaea Build Swarm automation](https://docs.gaea.app/developers/automation/cli/command-line-automation.html)
