# Statify — listening history analysis

How much of a listener’s activity comes from a handful of artists? Statify turns Spotify streaming history into daily totals, ranked artists and tracks, and a downloadable HTML report and track-level CSV. Built with React and Vite. The dashboard opens with a deterministic, simulated 900-day dataset so anyone can explore it without signing in.

## Sample finding

For November 2026 the example listener logged 944 qualifying plays across 51 tracks and 16 artists. The Weeknd accounted for 177 plays (18.8%), nearly twice Frank Ocean’s 91. November 18 had the most listening time (3.7 hours). Switch from hours to plays to see whether the busiest day changes. These are simulated observations, not Spotify user statistics.

## Run locally

Use Node.js 22 and npm. Run `npm ci`, then `npm run dev`. Open http://127.0.0.1:5173/. Run `npm test` for data checks and `npm run build` for static files in `dist/`. Stop the development server before running `npm run preview`. Both serve the site at http://127.0.0.1:5173/ and fail if the port is occupied. Serve from the site root over HTTPS in production.

## Data and assumptions

1. Request your account data or extended streaming history from [Spotify privacy settings](https://www.spotify.com/account/privacy/). Unzip the export and import non-overlapping music JSON files together. Each import replaces the previous dataset. Files stay in browser memory until reload or navigation.
2. Normalize both export schemas to UTC end time, artist, track and milliseconds played. Exclude missing metadata, invalid timestamps and entries below 30 seconds. This threshold is an analysis choice. The dashboard omits shorter listens from both counts and duration.
3. Use 7, 30 or 90 calendar days ending on the last qualifying play. Count missing days as zero. Partial exports can understate activity. Overlapping files double-count rows.
4. Group tracks by exact artist and title, so versions with identical names merge. Rank by plays, breaking ties by duration. Artist share divides artist plays by all qualifying plays. Export CSV includes one row per artist/title pair with plays and total milliseconds.
5. Tests reconcile daily, track and artist totals and check the UTC cutoff, missing metadata and threshold.

## Trends and reports

Statify needs no account, API credentials or Premium subscription. Choose Import history and select unzipped Spotify music JSON files together. Files stay in browser memory. The Overview and Trends tabs share the period filter. Monthly and yearly bars always use the full dataset and show only periods with qualifying plays.

- Artist loyalty is the share of distinct artists played at least twice in the period.
- Artist discovery counts artists first observed in the supplied history during the period. Partial histories can inflate this number.
- Skip rate uses only entries with a boolean skipped field in the selected dates, including short plays. A missing flag is unknown. Standard exports may omit it.
- Report downloads a standalone HTML file with rankings and daily activity. Open it locally and use Print to save a PDF. Export CSV downloads track totals.

## Reproduce the analysis

The Case study tab displays the SQL and Python source bundled from analysis/. Use Python 3.12 and Node 22. Run the following from the repository root.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r analysis/requirements.txt
.venv/bin/python analysis/report.py --days 30
```

Append local JSON file paths to analyze personal exports. The script checks SQLite results against Pandas. Keep private exports outside the repository.

## Deploy

For a static host, run `npm ci && npm test && npm run build` and publish the contents of dist/ at the domain root. Netlify reads netlify.toml and public/_headers. For a manual deploy, unzip statify-deploy.zip and upload the folder containing index.html. No backend, secrets, environment variables or OAuth callback configuration are required. The sample and imports run in-browser. Python and SQLite are only needed to reproduce the separate analysis.
