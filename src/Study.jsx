import sql from "../analysis/periods.sql?raw";
import python from "../analysis/report.py?raw";
import React from "react";
export default function Study() {
  return (
    <article className="panel study">
      <h1>What drove the drop in listening?</h1>
      <p>
        In this simulated example, plays fell 7.3% in November. A single artist
        accounted for 44 of the 74 fewer plays, or 59% of the decline.
      </p>
      <table>
        <thead>
          <tr>
            <th>Metric</th>
            <th>Oct 2–31</th>
            <th>Nov 1–30</th>
          </tr>
        </thead>
        <tbody>
          {[
            ["Plays", "1,018", "944"],
            ["Listening hours", "52.9", "48.7"],
            ["Active days", "30", "30"],
            ["The Weeknd", "221", "177"],
            ["All other plays", "797", "767"],
          ].map(([name, a, b]) => (
            <tr key={name}>
              <th>{name}</th>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Fewer plays per day</h2>
      <p>
        The listener was active on all 30 days in each period. Average daily
        plays fell from 33.9 to 31.5. Average play duration barely moved, from
        187 to 186 seconds. Fewer plays explain most of the drop in listening
        time.
      </p>
      <h2>One artist explains most of the change</h2>
      <p>
        The Weeknd stayed at number one, but his share fell from 21.7% to 18.8%.
        Plays for all other artists combined fell 3.8%. A ranking alone would
        have hidden that shift.
      </p>
      <h2>How to reproduce the results</h2>
      <p>
        Restore sample data and select 30 days. The analysis compares two
        consecutive 30-day windows in 2026 using UTC end times. It excludes
        plays under 30 seconds. The Python report checks SQLite totals against
        Pandas for plays, listening time and unique artists.
      </p>
      <p>
        The sample generator sets the listening hours and artist probabilities.
        These differences illustrate how to break down a change. They cannot
        establish a real change in taste. With real history, repeat the
        comparison across several months and check for missing days.
      </p>
      <h2>Explore the analysis</h2>
      <p>
        SQLite ranks artists within each period. The Python script checks the
        results against Pandas using the same listening events. Both examples
        below show the source used for this study.
      </p>
      {[
        ["SQLite query", sql],
        ["Python and Pandas", python],
      ].map(([name, code]) => (
        <details key={name}>
          <summary>{name}</summary>
          <pre tabIndex={0}>
            <code>{code}</code>
          </pre>
        </details>
      ))}
    </article>
  );
}
