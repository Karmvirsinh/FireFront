# FireFront

FireFront is an interactive 3D wildfire and evacuation simulator. Generate a landscape, set the wind, and start a fire. Watch agents find routes to shelter and adapt as fire blocks their paths.

**[Play FireFront](https://karmvirsinh.github.io/FireFront/)**

**Quick start:** Generate seed `4`, choose **A\*** and **Flexible** under Evacuation setup, place an ignition, and press **Start fire**. Use **Inspect agent** to follow an agent's planned route.

## Controls

- Change wind speed, wind direction, and temperature under **Weather**.
- Use **Normal** for one ignition or **Be the Devil** to stage several and add more during a run.
- Open **Map & fuel** to inspect cells. **Reset simulation** restores the current map for another run.
- Use the viewport's Pan, Orbit, and zoom controls to explore the map.

## Run locally

FireFront uses JavaScript, Three.js, Vite, npm, and HTML/CSS. The lockfile pins Three.js, Vite, Alea, and simplex-noise. You'll need npm, Node.js `^20.19.0 || >=22.12.0`, and a browser with WebGL2.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173/FireFront/.

To build and preview locally:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173/FireFront/. Rebuild after source changes. If PowerShell blocks the npm launcher, use `npm.cmd`.

## Assets and licensing

See the [asset credits](public/asset-credits.txt) for attribution and licensing, including FireFront-authored heightfields made with QuadSpinner Gaea Community. The Kenney, Quaternius, MistyStormRain, and tevy assets are distributed under CC0 1.0. Original notices and sources accompany the assets.

## Project history

The [Assignment 6 playtest](https://karmvirsinh.github.io/FireFront/assignment-6/) preserves an earlier version used for class feedback.
