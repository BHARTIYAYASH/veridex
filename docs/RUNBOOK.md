# Veridex on Windows

Use PowerShell from the folder containing package.json. The tested runtime is Node.js 24 with npm. The repository includes .nvmrc for version managers. On Windows, choose an installed Node 24 release if the version manager does not read this file.

```powershell
node --version
npm.cmd ci
npm.cmd run dev
```

Wait for the server URL, then open [Veridex](http://127.0.0.1:4178). Keep the terminal open. The first launch downloads MongoDB 7.0.30 to `.cache`. WiredTiger stores local data in `.data`. Keep that directory private and intact.

Press **Ctrl+C** in the server terminal and wait for the prompt before restarting. Use `npm.cmd start` for the existing build. After editing React, stop the server and run `npm.cmd run dev` to rebuild. Repeat `npm.cmd ci` after lockfile changes.

## Prepare for a demo without a network connection

Start the app once while online so the local MongoDB binary downloads. Stop it with Ctrl+C. Run the following commands in the same folder.

```powershell
npm.cmd run check:ai
npm.cmd start
```

The model check downloads pinned MiniLM and MobileBERT weights and compares a statement against sample passages. Keep the .cache folder. Use saved evidence during an offline demo. Find sources still needs internet access.

## Verify a build

```powershell
npm.cmd run verify
```

The command builds the client, runs the tests and launches headless Microsoft Edge. Tests use temporary MongoDB instances. Run `npm.cmd run verify:research` separately for the live checks.

## Troubleshooting

- **Port busy** — Check whether Veridex is already running. Stop the first instance before starting another. If another program needs that port, set `$env:PORT='4180'` before startup and use the printed URL.
- **Database locked** — Avoid two instances using the same data folder. Stop the earlier instance cleanly. Keep the database files.
- **Download blocked** — Check connectivity to fastdl.mongodb.org. For the application, you can instead copy `.env.example` to `.env` if absent and set `MONGODB_URI` to your own running MongoDB database. Tests still require the local binary.
- **Missing page** — Run the build from the repository root. While running, check `Invoke-RestMethod http://127.0.0.1:4178/api/claims`. An empty collection is normal on first use. The example library appears until you create a claim or save a copy.
