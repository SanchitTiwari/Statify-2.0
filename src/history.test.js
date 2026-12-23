import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHistory, sample, summarize, periods } from "./history.js";

test("both export formats, skip cutoff, missing metadata and UTC window", () => {
  const song = {
    artistName: "Artist",
    trackName: "Track",
    msPlayed: 30000,
    endTime: "2026-03-01 00:00",
  };
  const rows = parseHistory([
    song,
    { ...song, msPlayed: 29999 },
    { ...song, artistName: null },
    { ...song, endTime: "2026-02-28 23:59" },
    {
      ts: "2026-03-07T23:59:59Z",
      master_metadata_album_artist_name: "Other",
      master_metadata_track_name: "Track",
      ms_played: 65000,
    },
  ]);
  assert.equal(rows.length, 3);
  const stats = summarize(rows, 7);
  assert.equal(stats.plays, 2);
  assert.equal(stats.tracks.length, 2);
  assert.equal(stats.artists[0].artist, "Other");
  assert.equal(stats.daily[1].plays, 0);
  assert.equal(stats.ms, 95000);
});
test("daily totals match both rankings for every filter", () => {
  for (const days of [7, 30, 90]) {
    const stats = summarize(sample(), days);
    for (const group of [stats.daily, stats.tracks, stats.artists]) {
      for (const key of ["ms", "plays"])
        assert.equal(
          group.reduce((sum, r) => sum + r[key], 0),
          stats[key],
        );
    }
  }
});

test("Monday-first UTC heatmap and previous periods reconcile", () => {
  const rows = sample();
  for (const days of [7, 30, 90]) {
    const s = summarize(rows, days);
    assert.equal(
      s.heat.reduce((a, b) => a + b, 0),
      s.plays,
    );
    const both = summarize(rows, days * 2);
    assert.equal(s.previous.ms + s.ms, both.ms);
    assert.equal(s.previous.plays + s.plays, both.plays);
  }
  const only = summarize(
    [
      {
        time: Date.parse("2026-11-30T23:10Z"),
        ms: 30000,
        track: "Song",
        artist: "Artist",
      },
    ],
    7,
  );
  assert.equal(only.previous, null);
  assert.equal(only.heat[23], 1);
});

test("skip flags include short events, while discovery and loyalty use qualifying plays", () => {
  const event = {
    artistName: "A",
    trackName: "Title",
    endTime: "2026-01-01 00:00",
    msPlayed: 30000,
  };
  const rows = parseHistory(
    [
      { ...event, endTime: "2025-12-01 07:00" },
      event,
      { ...event, skipped: false },
      { ...event, artistName: "B" },
      { ...event, msPlayed: 1050, skipped: true },
    ],
    true,
  );
  const s = summarize(rows, 7);
  assert.equal(s.plays, 3);
  assert.equal(s.loyal, 1);
  assert.deepEqual(s.discovered, ["B"]);
  assert.equal(s.skips, 1);
  assert.equal(s.known, 2);
  assert.equal(summarize([rows[0]], 7).known, 0);
  assert.deepEqual(
    periods(rows, true).map((x) => x.plays),
    [3, 1],
  );
  assert.deepEqual(
    periods(rows, false).map((x) => x.date),
    ["2026-01", "2025-12"],
  );
});
