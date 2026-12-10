# Fire-front review

Independent follow-up to the accepted weather checkpoint. The pending
Flexible navigation files were left as they were.

## Fixture and diagnosis

A flat 19×19 grass grid uses one ignition at (9,9), 0.5-unit cells and 20 °C.
The maps below show the first burning tick in simulated seconds. North is
at the top and east is to the right. Each cell is the same grass fuel.

Reversing target iteration without moving cells or reversing weather
produced the same arrival times for every cell in both wind cases.
The next tick is the first chance for a newly ignited cell to contribute.
In calm air the first axial and diagonal arrivals are 2.00 s and 3.00 s.
The simulated calm front is roughly rounded with axis-aligned flats.
At 10.00 s calm reaches 81 cells, five cells east and west. Eastward
wind at 40 km/h reaches 82 cells, eight cells east and one west.

The browser comparison used the production terrain material and flame view
on the flat fixture with matching camera and lighting. Both before/after
pairs had identical arrival maps through 10.00 s and the same reached-cell
counts as the command-line trace. The old solid brown cell fill made whole
rows and corners stand out. The updated material blends a stronger scorch
at the cell center into a lighter edge tint. Newly burning ground flames
grow to their existing size in 0.30–0.60 render seconds using a stable
per-cell duration. They are visible immediately. Tree/deck flames retain
their existing onset and reduced motion shows full-size static flames.

The logical front still uses four edge-sharing neighbors. Uniform grass
naturally stays symmetric across the wind axis and the leading row can
still have a staircase silhouette. A broader change to the simulated front
would change arrival times and deserves a separate review. The terrain
tint samples the exact cell state. Fuel, exposure, hazards, burnout and
cooling still use the original state and timing.

## Review checks

The 41 focused tests passed. The weather corridor retained the mirrored
3.75 s downwind and 17.25 s upwind arrivals three cells from ignition
at 40 km/h. Reversing wind at 0.50 s preserved stored exposure. At
20 km/h, raising temperature from 0 °C to 40 °C changed three-cell
downwind arrival from 7.65 s to 3.30 s. The bridge-contact, broken-deck,
water and bare-face regressions passed, including seed 42's neutral
2.00 s deck ignition and 20.00 s collapse. The WebGL review showed no
captured console errors.
The normal production build and diff checks passed after removing the
temporary comparison page and capture server.

For a quick manual check in the simulator, ignite an interior grass
patch, zoom in and watch newly burning flames grow while their ground
scorch stays readable. Repeat with eastward wind at 40 km/h and 20 °C,
holding the map and ignition constant. The same comparison is captured
in the four-panel review image. Human visual acceptance is pending.

## Calm

```text
21.50 20.50 19.70 19.10 18.65 18.35 18.20 18.10 18.05 18.00 18.05 18.10 18.20 18.35 18.65 19.10 19.70 20.50 21.50
20.50 19.30 18.30 17.50 16.90 16.50 16.25 16.10 16.05 16.00 16.05 16.10 16.25 16.50 16.90 17.50 18.30 19.30 20.50
19.70 18.30 17.05 16.05 15.25 14.70 14.35 14.15 14.05 14.00 14.05 14.15 14.35 14.70 15.25 16.05 17.05 18.30 19.70
19.10 17.50 16.05 14.80 13.80 13.05 12.50 12.20 12.05 12.00 12.05 12.20 12.50 13.05 13.80 14.80 16.05 17.50 19.10
18.65 16.90 15.25 13.80 12.55 11.55 10.80 10.35 10.10 10.00 10.10 10.35 10.80 11.55 12.55 13.80 15.25 16.90 18.65
18.35 16.50 14.70 13.05 11.55 10.25  9.25  8.55  8.15  8.00  8.15  8.55  9.25 10.25 11.55 13.05 14.70 16.50 18.35
18.20 16.25 14.35 12.50 10.80  9.25  7.90  6.90  6.25  6.00  6.25  6.90  7.90  9.25 10.80 12.50 14.35 16.25 18.20
18.10 16.10 14.15 12.20 10.35  8.55  6.90  5.50  4.50  4.00  4.50  5.50  6.90  8.55 10.35 12.20 14.15 16.10 18.10
18.05 16.05 14.05 12.05 10.10  8.15  6.25  4.50  3.00  2.00  3.00  4.50  6.25  8.15 10.10 12.05 14.05 16.05 18.05
18.00 16.00 14.00 12.00 10.00  8.00  6.00  4.00  2.00  0.05  2.00  4.00  6.00  8.00 10.00 12.00 14.00 16.00 18.00
18.05 16.05 14.05 12.05 10.10  8.15  6.25  4.50  3.00  2.00  3.00  4.50  6.25  8.15 10.10 12.05 14.05 16.05 18.05
18.10 16.10 14.15 12.20 10.35  8.55  6.90  5.50  4.50  4.00  4.50  5.50  6.90  8.55 10.35 12.20 14.15 16.10 18.10
18.20 16.25 14.35 12.50 10.80  9.25  7.90  6.90  6.25  6.00  6.25  6.90  7.90  9.25 10.80 12.50 14.35 16.25 18.20
18.35 16.50 14.70 13.05 11.55 10.25  9.25  8.55  8.15  8.00  8.15  8.55  9.25 10.25 11.55 13.05 14.70 16.50 18.35
18.65 16.90 15.25 13.80 12.55 11.55 10.80 10.35 10.10 10.00 10.10 10.35 10.80 11.55 12.55 13.80 15.25 16.90 18.65
19.10 17.50 16.05 14.80 13.80 13.05 12.50 12.20 12.05 12.00 12.05 12.20 12.50 13.05 13.80 14.80 16.05 17.50 19.10
19.70 18.30 17.05 16.05 15.25 14.70 14.35 14.15 14.05 14.00 14.05 14.15 14.35 14.70 15.25 16.05 17.05 18.30 19.70
20.50 19.30 18.30 17.50 16.90 16.50 16.25 16.10 16.05 16.00 16.05 16.10 16.25 16.50 16.90 17.50 18.30 19.30 20.50
21.50 20.50 19.70 19.10 18.65 18.35 18.20 18.10 18.05 18.00 18.05 18.10 18.20 18.35 18.65 19.10 19.70 20.50 21.50
```

## Toward east, 40 km/h

```text
52.20 46.45 40.85 35.45 30.40 25.95 22.35 19.80 18.45 18.00 18.05 18.10 18.15 18.20 18.25 18.35 18.50 18.70 18.90
52.15 46.40 40.70 35.20 29.95 25.20 21.20 18.25 16.60 16.00 16.05 16.10 16.15 16.20 16.30 16.45 16.65 16.90 17.20
52.10 46.35 40.60 35.00 29.55 24.55 20.20 16.80 14.75 14.00 14.05 14.10 14.15 14.25 14.40 14.60 14.85 15.20 15.60
52.05 46.30 40.55 34.85 29.30 24.05 19.35 15.50 13.00 12.00 12.05 12.10 12.20 12.35 12.55 12.80 13.20 13.70 14.25
52.00 46.25 40.50 34.75 29.10 23.65 18.65 14.35 11.35 10.00 10.05 10.15 10.30 10.50 10.80 11.20 11.75 12.40 13.15
51.95 46.20 40.45 34.70 29.00 23.40 18.10 13.35  9.80  8.00  8.05  8.20  8.45  8.80  9.25  9.85 10.55 11.35 12.30
51.90 46.15 40.40 34.65 28.90 23.20 17.70 12.55  8.40  6.00  6.10  6.35  6.75  7.30  7.95  8.75  9.65 10.65 11.75
51.85 46.10 40.35 34.60 28.85 23.10 17.45 12.00  7.20  4.00  4.20  4.65  5.30  6.10  7.00  8.00  9.10 10.25 11.45
51.80 46.05 40.30 34.55 28.80 23.05 17.30 11.65  6.30  2.00  2.50  3.30  4.25  5.30  6.45  7.65  8.85 10.05 11.30
51.75 46.00 40.25 34.50 28.75 23.00 17.25 11.50  5.75  0.05  1.25  2.50  3.75  5.00  6.25  7.50  8.75 10.00 11.25
51.80 46.05 40.30 34.55 28.80 23.05 17.30 11.65  6.30  2.00  2.50  3.30  4.25  5.30  6.45  7.65  8.85 10.05 11.30
51.85 46.10 40.35 34.60 28.85 23.10 17.45 12.00  7.20  4.00  4.20  4.65  5.30  6.10  7.00  8.00  9.10 10.25 11.45
51.90 46.15 40.40 34.65 28.90 23.20 17.70 12.55  8.40  6.00  6.10  6.35  6.75  7.30  7.95  8.75  9.65 10.65 11.75
51.95 46.20 40.45 34.70 29.00 23.40 18.10 13.35  9.80  8.00  8.05  8.20  8.45  8.80  9.25  9.85 10.55 11.35 12.30
52.00 46.25 40.50 34.75 29.10 23.65 18.65 14.35 11.35 10.00 10.05 10.15 10.30 10.50 10.80 11.20 11.75 12.40 13.15
52.05 46.30 40.55 34.85 29.30 24.05 19.35 15.50 13.00 12.00 12.05 12.10 12.20 12.35 12.55 12.80 13.20 13.70 14.25
52.10 46.35 40.60 35.00 29.55 24.55 20.20 16.80 14.75 14.00 14.05 14.10 14.15 14.25 14.40 14.60 14.85 15.20 15.60
52.15 46.40 40.70 35.20 29.95 25.20 21.20 18.25 16.60 16.00 16.05 16.10 16.15 16.20 16.30 16.45 16.65 16.90 17.20
52.20 46.45 40.85 35.45 30.40 25.95 22.35 19.80 18.45 18.00 18.05 18.10 18.15 18.20 18.25 18.35 18.50 18.70 18.90
```
