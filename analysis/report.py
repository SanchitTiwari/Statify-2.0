"""Run the dashboard's event parser, then compare Pandas and SQLite aggregates."""
import argparse
import json
from pathlib import Path
import sqlite3
import subprocess

import pandas as pd

parser = argparse.ArgumentParser()
parser.add_argument("files", nargs="*", type=Path)
parser.add_argument("--days", type=int, choices=[7, 30, 90], default=30)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
source = """
import {sample,parseHistory} from './src/history.js';
import {readFileSync} from 'node:fs';
const files=process.argv.slice(1)
const rows=files.length?files.flatMap(f=>parseHistory(JSON.parse(readFileSync(f,'utf8')))):sample()
console.log(JSON.stringify(rows))
"""
raw = subprocess.check_output(
    ["node", "--input-type=module", "-e", source, "--", *(str(f.resolve()) for f in args.files)],
    cwd=root,
)
df = pd.DataFrame(json.loads(raw))
if df.empty:
    raise SystemExit("No qualifying plays.")
df["time"] = pd.to_datetime(df.time, unit="ms", utc=True)
df["date"] = df.time.dt.date.astype(str)
end = df.time.max().normalize() + pd.Timedelta(days=1)
span = pd.Timedelta(days=args.days)
start = end - span
complete = df.time.min() < start - span + pd.Timedelta(days=1)
df = df[df.time >= (start - span if complete else start)].copy()
df["period"] = (df.time >= start).map({True: "current", False: "previous"})
with sqlite3.connect(":memory:") as db:
    df.drop(columns="time").to_sql("events", db, index=False)
    query = (root / "analysis/periods.sql").read_text()
    report = pd.read_sql_query(query, db).set_index("period")
group = df.groupby("period")
assert report.plays.equals(group.size())
assert report.milliseconds.equals(group.ms.sum())
assert report.artists.equals(group.artist.nunique())
current = df[df.period == "current"]
print("Imported history" if args.files else "Simulated history", start.date(), "to", (end-pd.Timedelta(days=1)).date())
print(report.to_string())
if "previous" in report.index:
    print("Change (%)", report[["plays", "milliseconds"]].pct_change(-1).iloc[0].mul(100).round(2).to_dict())
else:
    print("No comparable previous period.")
print("Daily plays on active days", current.groupby("date").size().describe().round(2).to_dict())
print("Most active weekday/hour combinations in UTC")
print(current.groupby([current.time.dt.day_name().rename("weekday"), current.time.dt.hour.rename("hour")]).size().nlargest(5))
