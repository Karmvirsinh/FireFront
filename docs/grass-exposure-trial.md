# Grass exposure trial

This opt-in follow-up leaves the previous renderer and the pending Flexible
navigation changes in place. It compares the accepted fire model with
`createFireSimulation(map, { ...FIRE_CONFIG, grassExposureVariation: true })`.
The simulator still defaults to the accepted model.

## Trial

One seeded simplex field is sampled once at grass cell centers, at a
characteristic scale of two world units (four logical cells). The
arithmetic mean across grass cells is recentered to 1.0. Multipliers are
bounded to 0.82–1.18 and stored for the life of the simulation, including
reset. They scale incoming eligible exposure after the existing wind and
temperature weights are calculated. Other target fuels, including wood,
retain their existing rates. If grass reaches wood at a different time,
that can indirectly change when the wood starts receiving exposure.

Fire still progresses only through eligible shared edges, with the same
50 ms step and start-of-step burning snapshot. The comparison colors every
reached cell with the same fill and uses the same drawing code for both
models. It shows first ignition, so a reached cell remains colored after
burnout. This is a diagnostic view of the simulated footprints.

## Matched measurements

Uniform grass fixture: seed 42, 19×19, one ignition at (9,9), 20 °C.
Production example: `forest-rivers-v20`, seed 42, ignition (74,12) in grass
north of the river crossing, east wind at 40 km/h and 20 °C. The viewport in
the comparison shows a crop of that generated map. Arrows point east.
Times are simulated seconds.

| Case and cell | Original | Trial |
| --- | ---: | ---: |
| Calm, four cells north (9,5) | 8.00 | 7.65 |
| Calm, four cells east (13,9) | 8.00 | 8.35 |
| Calm, four cells south (9,13) | 8.00 | 8.30 |
| Calm, four cells west (5,9) | 8.00 | 8.65 |
| East wind, north section (14,6) | 7.95 | 7.80 |
| East wind, south section (14,12) | 7.95 | 8.20 |
| Production, south section (79,15) | 7.95 | 8.30 |

| Case | 6 s | 8 s | 10 s | 12 s |
| --- | ---: | ---: | ---: | ---: |
| Calm, differing reached cells | 3 | 8 | 5 | 3 |
| East wind, differing reached cells | 4 | 6 | 7 | 7 |
| Production, differing reached cells | 2 | 3 | 4 | 4 |

At 10 s in east wind both uniform runs reached eight cells east and one
west. The number reached was 82 original and 85 trial. In calm air the
counts were 81 and 80. Four-neighbor steps still set the outline on
uniform fuel. The trial breaks synchronized arrivals along parts of the
edge, while the long stretches in the wind case remain recognizable.
No geometry or contact rule change is included.

## Verification

All 40 focused tests passed, including deterministic reset/replay for
the trial, east/west bias and mid-run reversal without resetting exposure,
and temperature response. The trial tests retained grass-to-wood contact
timing and blocked spread across water, bare ground and a missing deck
section. The existing generated river, cliff and bridge regressions
passed. The production build and diff checks passed.

Browser automation verified scenario switching, the exact first-ignition
readout, and play/pause at matched times. Human acceptance is pending.
