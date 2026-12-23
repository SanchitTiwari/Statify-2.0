import React, { useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Upload,
  Download,
  Headphones,
  Music2,
  Users,
  Disc3,
  CalendarDays,
  ChevronDown,
  Info,
  ArrowUpRight,
  X,
} from "lucide-react";
import { parseHistory, sample, summarize } from "./history";
import Trends, { report } from "./Trends";
import Patterns from "./Patterns";
import Study from "./Study";
import "./App.css";
const demo = sample();
const hours = (ms) =>
  ms > 0 && ms < 180000 ? "<0.1" : (ms / 3600000).toFixed(1);
const date = (d, year = false) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
function Chart({ daily }) {
  const [metric, set] = useState("Hours");
  const [hover, focus] = useState(null);
  const value = (d) => (metric === "Hours" ? d.ms / 3600000 : d.plays);
  const peak = daily.reduce((a, b) => (value(a) > value(b) ? a : b));
  const step = Math.ceil(Math.max(...daily.map(value)) / 4) || 1;
  return (
    <section className="panel chart">
      <div className="row">
        <h2>Listening activity</h2>
        {
          <div className="switch">
            {["Hours", "Plays"].map((m) => (
              <button
                key={m}
                aria-pressed={metric === m}
                onClick={() => set(m)}
              >
                {m}
              </button>
            ))}
          </div>
        }
      </div>
      <div className="plot">
        {[4, 3, 2, 1, 0].map((i) => (
          <div key={i} className="grid" style={{ bottom: i * 25 + "%" }}>
            <span>{step * i}</span>
          </div>
        ))}
        {daily.map((d, i) => {
          const label =
            date(d.date) +
            " · " +
            (metric === "Hours" ? hours(d.ms) + " h" : d.plays + " plays");
          return (
            <button
              key={d.date}
              aria-label={label}
              onMouseEnter={() => focus(i)}
              onMouseLeave={() => focus(null)}
              onFocus={() => focus(i)}
              onBlur={() => focus(null)}
              onClick={() => focus(i)}
            >
              <i style={{ height: (value(d) / step) * 25 + "%" }} />
              {hover === i && (
                <b
                  style={{
                    left: i < daily.length * 0.25 ? "0" : undefined,
                    right: i > daily.length * 0.75 ? "0" : undefined,
                  }}
                >
                  {label}
                </b>
              )}
              {i % Math.ceil(daily.length / 5) === 0 && (
                <small>{date(d.date)}</small>
              )}
            </button>
          );
        })}
      </div>
      <p>
        <AudioLines />
        {date(peak.date)} was the busiest day with{" "}
        {metric === "Hours" ? hours(peak.ms) + " hours" : peak.plays + " plays"}
        .
      </p>
    </section>
  );
}
function List({ rows, title }) {
  const [all, toggle] = useState(false);
  return (
    <section className="panel">
      <div className="row">
        <h2>{title}</h2>
        {rows.length > 5 && (
          <button className="link" onClick={() => toggle(!all)}>
            {all ? "Show less" : "View all"} <ArrowUpRight />
          </button>
        )}
      </div>
      {rows.slice(0, all ? rows.length : 5).map((r, i) => (
        <div className="rank" key={i}>
          <span>{i + 1}</span>
          <div
            className="cover"
            style={{ "--h": [12, 214, 154, 37, 275, 320][i % 6] }}
          >
            <Disc3 />
          </div>
          <div className="name">
            {r.track || r.artist}
            {r.track ? (
              <small>{r.artist}</small>
            ) : (
              <div className="meter">
                <i style={{ width: (r.plays / rows[0].plays) * 100 + "%" }} />
              </div>
            )}
          </div>
          <strong>
            {r.plays} <small>plays</small>
          </strong>
        </div>
      ))}
    </section>
  );
}
function download(stats) {
  const lines = [
    ["Artist", "Track", "Plays", "Milliseconds"],
    ...stats.tracks.map((r) => [r.artist, r.track, r.plays, r.ms]),
  ];

  const csv = lines
    .map((line) =>
      line
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "statify-" + stats.daily[0].date + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function App() {
  const [rows, load] = useState(demo),
    [days, set] = useState(30),
    [tab, go] = useState("Overview"),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const dialog = useRef();

  const stats = useMemo(() => summarize(rows, days), [rows, days]);
  const { daily, artists, tracks, ms, plays } = stats;
  const peak = artists[0];
  async function upload(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (!files.length) return;
    wait(true);
    fail("");
    try {
      const next = [];
      for (const file of files)
        for (const row of parseHistory(JSON.parse(await file.text()), true))
          next.push(row);
      if (!next.some((r) => r.ms >= 30000)) throw Error();
      load(next);
      go("Overview");
      dialog.current.close();
    } catch {
      fail(
        "No usable history. Choose valid Spotify JSON files with music plays of at least 30 seconds.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <AudioLines />
            Statify
          </div>
          <div className="tabs">
            {["Overview", "Trends", "Case study"].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => go(t)}>
                {t}
              </button>
            ))}
          </div>
          <button className="dark" onClick={() => dialog.current.showModal()}>
            <Upload />
            Import history
          </button>
        </nav>
      </header>
      <main hidden={tab !== "Overview"}>
        <div className="toolbar">
          <div>
            <h1>Listening overview</h1>
            <div className="source">
              <span>{rows === demo ? "Sample data" : "Imported data"}</span>
              {date(daily[0].date)} – {date(daily.at(-1).date, true)}
            </div>
          </div>
          <div className="tools">
            <label>
              <CalendarDays />
              <select
                aria-label="History period"
                value={days}
                onChange={(e) => set(+e.target.value)}
              >
                {[7, 30, 90].map((n) => (
                  <option value={n} key={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <button onClick={() => download(stats)}>
              <Download />
              Export CSV
            </button>
            <button
              className="report"
              onClick={() => report(stats, rows === demo)}
            >
              <Download />
              Report
            </button>
          </div>
        </div>
        <section className="hero">
          <div className="wave" aria-hidden>
            {Array.from({ length: 130 }, (_, i) => (
              <i
                key={i}
                style={{
                  height:
                    12 +
                    Math.abs(Math.cos(i * 0.13)) *
                      95 *
                      (0.25 + Math.sin(i * 23) ** 2),
                }}
              />
            ))}
          </div>
          <div className="record" aria-hidden>
            <div>
              Statify
              <AudioLines />
            </div>
          </div>
          <div className="total">
            <div>
              <Headphones />
              Listening time
            </div>
            <strong>
              {hours(ms)} <span>hours</span>
            </strong>
          </div>
          <div className="metrics">
            {[
              [Music2, plays, "Plays"],
              [Disc3, tracks.length, "Tracks"],
              [Users, artists.length, "Artists"],
            ].map(([Icon, n, label]) => (
              <div key={label}>
                <Icon />
                <strong>{n.toLocaleString("en-US")}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>
        <div className="columns">
          <Chart daily={daily} />
          <List title="Top artists" rows={artists} />
          <List title="Top tracks" rows={tracks} />
          <section className="panel insights">
            <h2>Listening patterns</h2>
            <p>
              <strong>{peak.artist}</strong> accounted for{" "}
              {Math.round((100 * peak.plays) / plays)}% of plays ({peak.plays}{" "}
              of {plays}).
            </p>
            <p>
              You listened on {daily.filter((d) => d.plays).length} of {days}{" "}
              days.{" "}
              {
                <>
                  Each play averaged {(ms / plays / 60000).toFixed(1)} minutes.
                </>
              }
            </p>
            <details>
              <summary>
                <Info /> How the numbers work
              </summary>
              <p>
                {rows === demo ? "This example uses simulated plays. " : ""}
                Each music entry lasting at least 30 seconds counts once. Dates
                use UTC and end on the latest qualifying play. Missing days
                count as zero. Tracks are grouped by artist and title. Rankings
                use plays, then listening time.
              </p>
            </details>
          </section>
        </div>
        <Patterns stats={stats} key={daily[0].date + days} />
      </main>
      <main hidden={tab !== "Case study"}>
        <Study />
      </main>
      {tab === "Trends" && (
        <main>
          <Trends
            rows={rows}
            stats={stats}
            sample={rows === demo}
            days={days}
            set={set}
          />
        </main>
      )}
      <footer>
        <a href="/privacy.html" target="_blank" rel="noreferrer">
          Privacy policy
        </a>{" "}
        · Independent portfolio project
      </footer>
      <dialog ref={dialog} aria-label="Import history">
        <div className="row">
          <h2>Import listening history</h2>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        <p>
          Spotify Free and Premium both work. You only need to sign in on
          Spotify to request your files.
        </p>
        <ol className="import-steps">
          <li>
            <strong>Request your history</strong>
            <p>
              Open{" "}
              <a
                href="https://www.spotify.com/account/privacy/"
                target="_blank"
                rel="noreferrer"
              >
                Spotify Privacy Settings
              </a>{" "}
              and sign in. Under <b>Download your data</b>, select{" "}
              <b>Extended streaming history</b> and click <b>Request data</b>.
              Confirm the request by email if prompted.
            </p>
            <p>
              Extended history covers your account’s lifetime and includes skip
              details when available. Standard account data covers the past
              year.
            </p>
          </li>
          <li>
            <strong>Download and unzip</strong>
            <p>
              When Spotify emails you that your data is ready, download the ZIP
              and extract it. Look for files like{" "}
              <code>Streaming_History_Audio_2025-2026_0.json</code>.
            </p>
          </li>
          <li>
            <strong>Choose your music files below</strong>
            <p>
              Select all <code>Streaming_History_Audio</code> JSON files
              together. For a standard export, choose{" "}
              <code>StreamingHistory_music</code> files instead. Avoid
              overlapping exports so plays aren’t counted twice.
            </p>
          </li>
        </ol>
        <input
          disabled={busy}
          type="file"
          multiple
          accept=".json"
          aria-label="History files"
          onChange={upload}
        />
        <p className="import-note">
          Your dashboard updates automatically. Files stay in this tab and clear
          when you reload.
        </p>
        {busy && "Reading…"}
        {error && <p role="alert">{error}</p>}
        {rows !== demo && (
          <button
            disabled={busy}
            onClick={() => {
              load(demo);
              fail("");
              dialog.current.close();
              go("Overview");
            }}
          >
            Restore sample data
          </button>
        )}
      </dialog>
    </>
  );
}
