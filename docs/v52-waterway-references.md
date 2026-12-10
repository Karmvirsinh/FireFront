# V52 waterway references

The USGS National Map NHD windows were inspected using flowline, area, and
waterbody layers. The real windows span roughly 2–13 km, while FireFront
covers 144 cells at 0.5 units per cell. The comparison uses local bend
spacing relative to channel width, the arrangement of straights and bends,
mouth geometry, and size-normalized outline shape. The real-world outlines
are offline references. The game generates its own geometry.

Sources [USGS products](https://www.usgs.gov/national-hydrography/access-national-hydrography-products),
[USGS flowlines and waterbodies](https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer),
[NASA Landsat Ucayali sequence](https://science.nasa.gov/svs/the-meandering-ucayali-river/).
The Ucayali series provides a floodplain end member with bends of different
sizes and changing spacings. Oxbows are outside this pass.

## Twelve reaches

| Reach | Observation |
| --- | --- |
| Mississippi by New Madrid, Missouri / Kentucky Bend | A large sweep includes both smooth outer banks and local channels around bars. |
| Red River by Fargo, North Dakota | Close successive bends vary in length and curvature. |
| Minnesota River at Jordan, Minnesota | Broad bends are separated by straighter runs, with detached wet outlines nearby. |
| Wisconsin River at Muscoda, Wisconsin | Long main orientation can coexist with strong width variation around bars. |
| Colorado River at Glenwood Canyon, Colorado | Short changes of direction follow the valley. A long section can remain nearly straight. |
| Snake River at Hells Canyon Dam, Idaho | The confined corridor controls alignment, and reservoir widening is localized. |
| New River near Fayette Station, West Virginia | Straight diagonal reach and a tighter bend share a narrow bed. |
| Potomac at Great Falls, Virginia | The mapped width changes strongly across the reach. A regular radius pulse would miss that. |
| Minnehaha Creek near the falls, Minnesota | An irregular short approach can curve without tracing a repeated S-wave. |
| Boulder Creek east of Boulder, Colorado | Short bends alternate with quieter runs, amid mapped infrastructure. |
| Yellowstone River at Fishing Bridge, Wyoming | Waterbody exit and next bend align with the available shoreline corridor. |
| Cuyahoga River at Peninsula, Ohio | Tighter bends differ in spacing even within one cropped reach. |

## Six joins

| Join | Observation |
| --- | --- |
| Missouri–Mississippi by St. Louis, Missouri | Two approaches at distinct bearings share a broad mouth. |
| Ohio–Mississippi at Cairo, Illinois | The smaller approach enters obliquely along the receiving bank in this view. |
| Allegheny–Monongahela at Pittsburgh, Pennsylvania | A broad angled meeting can retain fairly even bank widths. |
| Green–Colorado in Canyonlands, Utah | The immediate join is shaped by unequal upstream sweeps. |
| Snake–Columbia near Pasco, Washington | The receiving channel has asymmetric banks and a naturally wider mouth area. |
| Gunnison–Colorado at Grand Junction, Colorado | A tight final bend can feed an elongated meeting with limited lateral space. |

The examples span acute and wider junctions. V52 has a soft downstream
entry preference and keeps the hillside and route costs in control.

## Six paired outline windows

| Pair | Observation |
| --- | --- |
| Cedar Lake and Lake of the Isles, Minneapolis | Shoreline indentations and lobes are positioned independently. |
| Bde Maka Ska and Lake Harriet, Minneapolis | Both can be compact while differing in long-axis direction and local shoreline shape. |
| Forest Lake and Clear Lake, Minnesota | A wider irregular outline and a smaller indented outline coexist in one area. |
| Twin Lakes and Lake Mary, Mammoth Lakes, California | Confinement makes a chain at one site and a broader rim at the other. |
| Lake Padden and Lake Louise, Bellingham area, Washington | Two low basins have different elongated extents and bank irregularities. |
| Lake George and Bear Pond, New York | The small pond and the larger bayed lake have distinct outlines. |

Some real pairs have mapped connections. They are shoreline references
only. FireFront's disconnected pond check still requires a dry separation.
