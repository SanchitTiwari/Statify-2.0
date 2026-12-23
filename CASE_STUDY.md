# Statify | What drove the drop in listening?

**Plays fell 7.3% over two equal 30-day periods. One artist accounted for 44 of the 74 fewer plays, or 59% of the net decline.** This portfolio exercise uses simulated Spotify-style listening events, with no personal account data.

## Results

| Metric | Oct 2–31, 2026 | Nov 1–30, 2026 |
|---|---:|---:|
| Qualifying plays | 1,018 | 944 |
| Listening hours | 52.9 | 48.7 |
| Active days | 30 | 30 |
| Plays per day | 33.9 | 31.5 |
| Average seconds per play | 187 | 186 |
| The Weeknd plays | 221 | 177 |
| All other plays | 797 | 767 |

Listening time fell 8.0%. The listener was active every day in both windows and average play duration changed by about one second. Fewer plays per day explain most of the decline.

The Weeknd remained first in both periods, but his share of plays fell from 21.7% to 18.8%. The remaining artists together saw a smaller 3.8% drop. Looking only at rank would have hidden the shift.

## Method and checks

1. Generate repeatable sample events or parse Spotify JSON locally with the [event parser](src/history.js). Exclude rows without a usable artist, title or timestamp and plays under 30 seconds.
2. In [Python](analysis/report.py), assign each event to a UTC date and compare the latest 30 days with the preceding 30. This keeps the number of days equal, though weekday counts can differ.
3. Load an in-memory SQLite table. [SQL](analysis/periods.sql) aggregates each period and ranks artists by plays, breaking ties by total milliseconds and then name.
4. Check play count, total milliseconds and artist count against independent Pandas aggregations. Compute the leading artist’s contribution as (221 − 177) / (1,018 − 944).

## Reproduce

With Python 3.12 and Node 22, run from the project root on this branch.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r analysis/requirements.txt
.venv/bin/python analysis/report.py --days 30
```

The generator fixes listening times and artist probabilities. The differences illustrate a decomposition method and cannot demonstrate a real shift in taste. For actual exports, check missing dates and duplicate files first, then repeat across several periods to assess persistence.
