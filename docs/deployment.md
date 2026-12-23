# Driftwing 5.3 · Vercel and Neon

Use Vercel Hobby for a personal, non-commercial portfolio and Neon Free for the score database. Both plans have quotas. Check [Vercel Hobby](https://vercel.com/docs/plans/hobby) and [Neon pricing](https://neon.com/pricing) before launch. Review account usage after sharing the game. No paid add-on is required.

## 1 · GitHub

1. Extract the ZIP. Open the folder containing README.md, package.json and vercel.json.
2. Create an empty personal repository at [GitHub](https://github.com/new), for example driftwing-alpine-rescue. If replacing an older version, keep a backup and remove legacy Cloudflare files from the deployment branch.
3. Upload the extracted contents via GitHub Desktop or Add file → Upload files. Commit to your default branch. Do not upload the ZIP alone.
4. Check that api/, client/, database/, lib/, scripts/, package.json, package-lock.json and vercel.json appear together. Include the tests and docs. The optional .github workflow runs the tests on GitHub. If your file picker hides dotfiles, use GitHub Desktop to include them.

## 2 · Neon

1. Open the [Neon console](https://console.neon.tech/) and create a Free Postgres project named driftwing. Pick a region near your Vercel function if possible.
2. Click Connect. Select the main branch, default database and owner role. Choose a pooled connection string.
3. Copy the whole URI starting with postgresql://, including its query parameters. Do not copy a shell command, the DATABASE_URL= prefix or surrounding quotes.
4. Treat this value as a password. Only paste it into Vercel's environment variable field. Keep it out of GitHub, screenshots, browser code and chat.

## 3 · Vercel

1. Open [New Project](https://vercel.com/new) and import the GitHub repository with your personal Hobby team.
2. Select Other as the framework. Use the repository root (./). Keep the full repository available so Vercel detects api/scores.js.
3. Leave the command and directory overrides off. The included vercel.json supplies npm ci, npm run build and the client output folder. The project uses Node.js 24.
4. Add the environment variable DATABASE_URL with your Neon URI for Production. Mark it sensitive if available. Leave other optional variables blank.
5. Deploy. Watch the build logs for “Neon leaderboard schema ready.” The build creates the table and index if needed. It does not clear existing rows.
6. If you already imported this repo, update Settings → Build and Deployment to remove old overrides and restore the repository root. Set DATABASE_URL under Settings → Environment Variables, save, then redeploy production.
7. Share the production domain shown by Vercel. Check that the game is reachable from a private browser window. Preview builds without a database can still load the game. Use a separate Neon database or branch for preview scores.

## 4 · Verify a real score

Open Leaderboard → Challenge → 01 Amber Ridge. A fresh database shows “No times yet”. Finish the route and enter the green landing zone. Select Post time, then confirm the score appears under your pilot name or generated callsign. Open the same production URL in another browser and check the same mission and difficulty. Relaxed mode and old local personal bests cannot submit scores.

The first visit after idle may take a few seconds. Refresh scores if needed. Your standalone leaderboard starts empty. Browser identity, garage and progress are specific to the site address, so an existing player's saves on a different domain do not automatically transfer.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Missing DATABASE_URL or failed database setup | Recopy the URI from Neon, verify the role can create tables and that the project is active. Update Production and redeploy. |
| Homepage works but scores fail | Open /api/scores?tier=1&level=0 on the production domain. A JSON result with rows means the read endpoint works. A 404 usually means the wrong project root. A 503 means to check environment variables, database status and function logs. |
| Database role cannot create tables | Use the project owner role for initial setup. The schema is in database/schema.sql. The build checks schema access on every configured deployment. |
| Old game still appears | Verify the production branch, latest commit, domain and root folder. Remove old manual build overrides. |
| Static copy only | Opening client/index.html runs the game offline. Shared ranks require the API and a reachable database. |

## Development

Node.js 24 is needed only for local development. From the repository root run npm ci, npm test and npm run dev. Open http://127.0.0.1:5173. The development server uses temporary in-memory PostgreSQL and never writes to Neon. Test scores disappear on restart.

The score service stores a derived pilot ID, mission, difficulty, best tick count, drone and replay digest. It does not store raw inputs in the score table. Scores are replay checked, but players can create new browser identities and use different equipment. Consider traffic monitoring and rate limits for a large audience.

[Git import](https://vercel.com/docs/git) · [Environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) · [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)
