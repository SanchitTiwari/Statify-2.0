import React, { useState } from "react";
import { day } from "./history";
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function change(value, base) {
  if (!base) return "No baseline";
  const delta = (100 * (value - base)) / base;
  return (delta > 0 ? "+" : "") + delta.toFixed(1) + "%";
}
export default function Patterns({ stats }) {
  const { daily, heat, previous, plays, ms } = stats;
  const [selected, pick] = useState(null);
  const max = Math.max(...heat);
  const i = selected ?? heat.indexOf(max);
  const label = (k) =>
    weekdays[Math.floor(k / 24)] +
    " " +
    String(k % 24).padStart(2, "0") +
    ":00 UTC · " +
    heat[k] +
    (heat[k] === 1 ? " play" : " plays");
  const before = (n) =>
    new Date(Date.parse(daily[0].date) - day * n).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  return (
    <section className="panel patterns">
      <div>
        <h2>Period comparison</h2>
        <p>
          Compared with {before(daily.length)} – {before(1)}
        </p>
        {previous ? (
          <>
            {[
              ["Plays", plays, previous.plays],
              ["Hours", ms, previous.ms],
            ].map(([name, now, then]) => (
              <div className="comparison" key={name}>
                <strong>{name}</strong>
                <span>
                  {name === "Hours" ? (then / 3600000).toFixed(1) : then} →{" "}
                  {name === "Hours" ? (now / 3600000).toFixed(1) : now}
                </span>
                <b>{change(now, then)}</b>
              </div>
            ))}
            <small>
              Missing dates count as zero. Partial exports can affect
              comparisons.
            </small>
          </>
        ) : (
          <p>
            Import earlier history to compare two full {daily.length}-day
            periods.
          </p>
        )}
      </div>
      <div>
        <h2>Plays by weekday and hour</h2>
        <div className="heat">
          {weekdays.map((name, d) => (
            <div key={name}>
              <span>{name}</span>
              {heat.slice(24 * d, 24 * d + 24).map((v, h) => {
                const k = d * 24 + h;
                return (
                  <button
                    key={h}
                    aria-label={label(k)}
                    aria-pressed={i === k}
                    style={{
                      backgroundColor:
                        "rgba(243,79,18," + (0.06 + (0.94 * v) / max) + ")",
                    }}
                    onClick={() => pick(k)}
                    onFocus={() => pick(k)}
                    onMouseEnter={() => pick(k)}
                  />
                );
              })}
            </div>
          ))}
          <div>
            <span />
            {[0, 4, 8, 12, 16, 20].map((n) => (
              <small key={n}>{n}:00</small>
            ))}
          </div>
        </div>
        <output>{label(i)}</output>
      </div>
    </section>
  );
}
