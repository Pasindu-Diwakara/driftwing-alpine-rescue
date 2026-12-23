# Driftwing · Alpine Rescue

**Can you rescue five hikers on Amber Ridge and reach the landing pad in 35 seconds without taking a hit?** That's the first mission in Ace mode.

Driftwing is a browser game by **Pasindu Diwakara**. Across 24 mountain routes, players rescue hikers, deliver supplies and scan towers. Each mission ends at a checkered landing pad. Players can practice with a rule-based autopilot or fly manually against the clock.

<p align="center">
  <img src="docs/rain.jpg" width="32%" alt="Drone approaching a rescue beacon in rain">
  <img src="docs/snow.jpg" width="32%" alt="Flight over a snow-covered ridge">
  <img src="docs/garage.jpg" width="32%" alt="Peregrine drone in the garage">
</p>

*Frames from the gameplay trailer. The trailer uses scripted flights and custom captions.*

## Deploy to Vercel

Follow the [Vercel + Neon setup guide](docs/deployment.md). Import the whole repository. Keep the project root at the folder containing `vercel.json` and `api/`. The production build creates the leaderboard table with the server-only `DATABASE_URL` value you supply.

## Play locally

Open [client/index.html](client/index.html) from a downloaded copy in a desktop browser for offline play. For a working local leaderboard, install Node.js 24 and run the following from the repository root.

```sh
npm ci
npm run dev
```

Visit [127.0.0.1:5173](http://127.0.0.1:5173) and choose **Start campaign**. The local leaderboard uses in-memory PostgreSQL via PGlite and resets when you stop the server. Campaign progress and the garage are stored in the browser.

| Action | Control |
| --- | --- |
| Steer | WASD, arrow keys, click or drag |
| Boost | Hold Shift or Boost |
| Pause | Space or Escape |
| Toggle autopilot in Relaxed | I, or P with the IJKL layout |

## Choose a flight

- **Relaxed** gives you time to explore. Toggle the autopilot to watch it choose a beacon, clear the intervening ridge and descend.
- **Challenge** adds a deadline and introduces moving hazards as the campaign progresses.
- **Ace** ends on the first collision. Expect smaller target zones and stronger gusts.

Timed runs disable autopilot. After landing, players can submit their time under a chosen pilot name or generated callsign. Each difficulty has separate progress. The four drones, six skins and upgrade levels are shared across modes.

## How a finish time is checked

The game advances physics in 1/120-second steps. When a player submits a run, the server receives a list of control changes, the mission, the difficulty and the drone configuration. It runs the same movement and collision rules to check that the drone completed every objective and reached the finish on the claimed tick. The leaderboard keeps the fastest verified time per browser identity for each mission and ranked mode.

The replay check establishes that the flight is possible under the simulation rules. It cannot prove who flew it or whether the player earned the selected upgrades. Times from different drones compete together. This is a casual leaderboard.

## Design decisions

I wanted players to know where a mission ended, even when the pad was offscreen. The route strip shows unfinished objectives and the finish guide changes when the pad unlocks. I also wanted rain and snow to be recognizable at a glance. Rain uses wind-driven streaks and surface splashes. Snow drifts more slowly and changes the appearance of ridges, ledges and trees.

The autopilot uses a nearest-objective heuristic and samples terrain along the path. It has no trained model. Weather changes the visuals, while gusts depend on the mission and difficulty.

## My role and AI use

I directed the project, chose gameplay features, playtested early versions and requested revisions to the weather, finish guidance, difficulty and leaderboard. I used ChatGPT extensively to generate the implementation, test scripts and trailer. This is an AI-assisted prototype built through iterative design and testing.

## Test and explore

```sh
npm test
```

The suite runs 192 autopilot scenarios and 48 scripted timed flights, then checks replays, timeout behavior, collisions, purchases and ranking rules. These are simulation tests. They do not measure human performance.

| Path | Purpose |
| --- | --- |
| [client/game.js](client/game.js) | Fixed-step simulation, rendering, missions and controls |
| [client/fleet.js](client/fleet.js) | Drone specifications, skins and upgrades |
| [client/menu.js](client/menu.js) | Navigation, settings and synthesized audio |
| [client/rank.js](client/rank.js) | Score submission and leaderboard views |
| [api/scores.js](api/scores.js) | Vercel Function using the Neon driver |
| [lib/scores.js](lib/scores.js) | Submission validation, ranking and personal bests |
| [scripts/verify-build.mjs](scripts/verify-build.mjs) | Builds the server replay verifier from the client simulation |
| [database/schema.sql](database/schema.sql) | Database schema |

The current build extracts named sections from the client source. Renaming or reordering functions can affect the server build. A useful follow-up is to extract physics into a shared module with explicit inputs and outputs.

See [deployment notes](docs/deployment.md) for hosting the game with a persistent leaderboard.

### Pilot profiles · v5.3

Open Settings → Pilot profile to change your public name and avatar or restore your generated callsign. This updates all scores linked to this browser on this domain. Names are optional, allow up to 24 Unicode code points after normalization and have a basic profanity filter. A short ID helps distinguish identical names. Hover over a pilot to see the full public ID. Names are not verified accounts. Use a nickname for privacy. Clearing site data removes access to that browser identity.

### Upgrade from v5.2

Upload the contents of the extracted driftwing folder at the existing repository root. Keep the same production domain and DATABASE_URL. The production build creates driftwing_profiles alongside driftwing_scores. Existing scores keep their pilot IDs, times and rankings. To relabel a previous run, save your profile from the browser and domain that posted it. A new device gets a separate identity.
