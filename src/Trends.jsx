import React, { useMemo, useState } from "react";
import { Download, CalendarDays, ChevronDown } from "lucide-react";
import { periods } from "./history";
const pct = (n, d) => (d ? ((100 * n) / d).toFixed(1) + "%" : "Unavailable");
const hours = (ms) => (ms / 3600000).toFixed(1);
const names = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
function facts(s) {
  const top = s.heat.indexOf(Math.max(...s.heat));
  return [
    [
      "Artist loyalty",
      pct(s.loyal, s.artists.length),
      s.loyal +
        " of " +
        s.artists.length +
        " artists had at least two plays during this period.",
    ],
    [
      "Artist discovery",
      String(s.discovered.length),
      s.discovered.length
        ? "First seen in this history during this period: " +
          s.discovered.slice(0, 5).join(", ") +
          (s.discovered.length > 5
            ? " and " + (s.discovered.length - 5) + " more."
            : ".")
        : "Every artist appeared earlier in this history.",
    ],
    [
      "Skip rate",
      pct(s.skips, s.known),
      s.known
        ? s.skips +
          " skips among " +
          s.known +
          " entries with a skip flag, including plays under 30 seconds."
        : "This file has no skip flags for the period. Try an extended history export.",
    ],
    [
      "Peak listening hour",
      names[Math.floor(top / 24)] +
        " · " +
        String(top % 24).padStart(2, "0") +
        ":00",
      s.heat[top] +
        " plays ended in this weekday and hour across the selected period (UTC).",
    ],
  ];
}
export function report(s, sample) {
  const escape = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const table = (title, rows) =>
    "<h2>" +
    title +
    "</h2><table>" +
    rows
      .slice(0, 10)
      .map(
        (r, i) =>
          "<tr><td>" +
          (i + 1) +
          "</td><td>" +
          escape(r.track ? r.track + " · " + r.artist : r.artist) +
          "</td><td>" +
          r.plays +
          " plays</td></tr>",
      )
      .join("") +
    "</table>";
  const peak = Math.max(...s.daily.map((d) => d.plays));
  const plot = s.daily
    .map(
      (d) =>
        '<i title="' +
        d.date +
        " · " +
        d.plays +
        ' plays" style="height:' +
        (100 * d.plays) / peak +
        '%"></i>',
    )
    .join("");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'"><title>Statify listening report</title><style>body{max-width:760px;margin:5% auto;padding:20px;font:16px/1.5 system-ui;color:#242424;overflow-wrap:anywhere}.bars{display:flex;align-items:end;gap:3px;height:120px;border-bottom:1px solid #eee}.bars i{background:#ff713e;flex:1;border-radius:4px 4px 0 0}h1{border-top:8px solid #ff6429;padding-top:20px;letter-spacing:-1px}h2{margin-bottom:4px}strong{color:#a9370f}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:7px}td:last-child{text-align:right;white-space:nowrap}tr,section{break-inside:avoid}h2{break-after:avoid}</style><h1>Statify · Listening report</h1><p>${sample ? "Simulated sample" : "Imported history"} · ${s.daily[0].date} to ${s.daily.at(-1).date} UTC</p><h2>${hours(s.ms)} hours · ${s.plays} plays</h2><p>${s.artists.length} artists · ${s.tracks.length} tracks · ${s.daily.filter((d) => d.plays).length} active days</p>${s.previous ? "<p>Previous " + s.daily.length + " days: " + s.previous.plays + " plays and " + hours(s.previous.ms) + " hours.</p>" : ""}<section><h2>Daily plays</h2><div class="bars">${plot}</div><p>Peak: ${peak} plays on ${s.daily.find((d) => d.plays === peak).date}.</p></section>${facts(
    s,
  )
    .map(
      ([key, val, detail]) =>
        "<section><strong>" +
        key +
        " · " +
        val +
        "</strong><p>" +
        escape(detail) +
        "</p></section>",
    )
    .join(
      "",
    )}${table("Top artists", s.artists)}${table("Top tracks", s.tracks)}<p>Plays require 30 seconds. Discovery means first observed in the supplied history. Missing dates can affect results.</p></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  a.download = "statify-report-" + s.daily[0].date + ".html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Trends({ rows, stats, sample, days, set }) {
  const [yearly, change] = useState(false);
  const [metric, choose] = useState("Hours");
  const data = useMemo(() => periods(rows, yearly), [rows, yearly]);
  const value = (r) => (metric === "Hours" ? r.ms : r.plays);
  const peak = data.reduce((a, b) => (value(a) > value(b) ? a : b));
  const label = (r) =>
    yearly
      ? r.date
      : new Date(r.date + "-01").toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        });
  return (
    <>
      <div className="toolbar">
        <div>
          <h1>Listening trends</h1>
          <div className="source">
            <span>{sample ? "Sample data" : "Imported data"}</span>
            {stats.daily[0].date} – {stats.daily.at(-1).date}
          </div>
        </div>
        <div className="tools">
          <label>
            <CalendarDays />
            <select
              aria-label="Trends period"
              value={days}
              onChange={(e) => set(+e.target.value)}
            >
              {[7, 30, 90].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <button onClick={() => report(stats, sample)}>
            <Download />
            Report
          </button>
        </div>
      </div>
      <section className="factgrid">
        {facts(stats).map(([key, val, detail]) => (
          <div key={key}>
            <h2>{key}</h2>
            <strong>{val}</strong>
            <p>{detail}</p>
          </div>
        ))}
      </section>
      <section className="panel timeline">
        <div className="row">
          <h2>Full listening history</h2>
          <div className="switch">
            {["Monthly", "Yearly"].map((v, i) => (
              <button
                key={v}
                aria-pressed={yearly === !!i}
                onClick={() => change(!!i)}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <p>
          {label(peak)} had the most {metric.toLowerCase()}. This chart uses all
          available dates, including partial periods. Only periods with plays
          appear.
        </p>
        <div className="switch">
          {["Hours", "Plays"].map((m) => (
            <button
              key={m}
              aria-pressed={metric === m}
              onClick={() => choose(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="periods" tabIndex={0} aria-label="Calendar totals">
          {data.map((r) => (
            <div key={r.date}>
              <span>{label(r)}</span>
              <div>
                <i style={{ width: (100 * value(r)) / value(peak) + "%" }} />
              </div>
              <strong>
                {metric === "Hours"
                  ? hours(r.ms) + " h"
                  : r.plays.toLocaleString()}
              </strong>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
