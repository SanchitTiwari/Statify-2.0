export const day = 86400000;
export const dateKey = (time) => new Date(time).toISOString().slice(0, 10);

export function parseHistory(rows, includeShort = false) {
  if (!Array.isArray(rows))
    throw Error("Choose a Spotify streaming history JSON array.");
  return rows.flatMap((r) => {
    const time = Date.parse(r?.ts ?? r?.endTime?.replace?.(" ", "T") + "Z");
    const ms = r?.ms_played ?? r?.msPlayed;
    const artist = r?.master_metadata_album_artist_name ?? r?.artistName;
    const track = r?.master_metadata_track_name ?? r?.trackName;
    return Number.isFinite(time) &&
      Number.isFinite(ms) &&
      ms >= (includeShort ? 0 : 30000) &&
      [artist, track].every((v) => typeof v === "string" && v.trim())
      ? [{ time, ms, artist, track, skipped: r.skipped }]
      : [];
  });
}

export function summarize(rows, days) {
  const last = rows.reduce(
    (max, r) => (r.ms >= 30000 ? Math.max(max, r.time) : max),
    -Infinity,
  );
  const end = Date.parse(dateKey(last)) + day;
  const start = end - days * day;
  const daily = Array.from({ length: days }, (_, i) => ({
    date: dateKey(start + i * day),
    ms: 0,
    plays: 0,
  }));
  const artists = new Map(),
    tracks = new Map();
  const heat = Array(168).fill(0);
  let previousMs = 0,
    previousPlays = 0,
    earliest = last;
  let ms = 0,
    plays = 0;
  const earlier = new Set(),
    repeat = new Set();
  let known = 0,
    skips = 0;
  for (const r of rows) {
    if (r.time >= start && r.time < end && typeof r.skipped === "boolean") {
      known++;
      if (r.skipped) skips++;
    }
    if (r.ms < 30000) continue;
    if (r.time < start) earlier.add(r.artist);
    if (r.time >= start && artists.has(r.artist)) repeat.add(r.artist);
    earliest = Math.min(earliest, r.time);
    if (r.time < start) {
      if (r.time >= start - days * day) {
        previousMs += r.ms;
        previousPlays++;
      }
      continue;
    }
    const t = new Date(r.time);
    heat[((t.getUTCDay() + 6) % 7) * 24 + t.getUTCHours()]++;
    const bucket = daily[Math.floor((r.time - start) / day)];
    bucket.ms += r.ms;
    bucket.plays++;
    ms += r.ms;
    plays++;
    for (const map of [artists, tracks]) {
      const key =
        map === artists ? r.artist : JSON.stringify([r.artist, r.track]);
      if (!map.has(key))
        map.set(key, {
          artist: r.artist,
          track: map === tracks ? r.track : null,
          plays: 0,
          ms: 0,
        });
      const entry = map.get(key);
      entry.plays++;
      entry.ms += r.ms;
    }
  }
  const ranked = (map) =>
    [...map.values()].sort((a, b) => b.plays - a.plays || b.ms - a.ms);
  const previous =
    earliest < start - (days - 1) * day
      ? { ms: previousMs, plays: previousPlays }
      : null;
  return {
    heat,
    previous,
    known,
    skips,
    loyal: repeat.size,
    discovered: [...artists.keys()].filter((a) => !earlier.has(a)),
    daily,
    artists: ranked(artists),
    tracks: ranked(tracks),
    ms,
    plays,
  };
}

const catalog = [
  [
    "The Weeknd",
    "After Hours",
    "Out of Time",
    "Blinding Lights",
    "Starboy",
    "Die For You",
  ],
  ["Frank Ocean", "Pink + White", "Nights", "Ivy", "Lost", "Chanel"],
  ["SZA", "Saturn", "Good Days", "Snooze", "Kill Bill", "Broken Clocks"],
  ["Kendrick Lamar", "luther", "Money Trees", "DNA.", "Alright", "LOVE."],
  [
    "Tame Impala",
    "Let It Happen",
    "Borderline",
    "Eventually",
    "The Less I Know the Better",
  ],
  ["Billie Eilish", "BIRDS OF A FEATHER", "CHIHIRO", "Ocean Eyes"],
  ["Daft Punk", "Instant Crush", "One More Time", "Veridis Quo"],
  ["Radiohead", "Weird Fishes", "Nude", "Reckoner"],
  ["Lorde", "Ribs", "Green Light", "Royals"],
  ["Tyler, The Creator", "See You Again", "EARFQUAKE", "WUSYANAME"],
  ["Beach House", "Space Song", "Myth"],
  ["Arctic Monkeys", "505", "Do I Wanna Know?"],
  ["Dua Lipa", "Levitating", "Houdini"],
  ["Pink Floyd", "Time", "Money"],
  ["Clairo", "Bags", "Sofia"],
  ["Lana Del Rey", "West Coast", "Video Games"],
];
export function sample() {
  let seed = 98;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = [];
  for (let i = 0; i < 900; i++) {
    const n = Math.round(12 + random() * 44 + 12 * Math.sin(i * 1.7));
    for (let j = 0; j < n; j++) {
      const [artist, ...titles] =
        catalog[Math.floor(random() ** 1.75 * catalog.length)];
      rows.push({
        time:
          Date.UTC(2026, 10, 30 - i, [7, 12, 18, 9, 14, 19, 16][i % 7]) +
          j * 240000,
        skipped: (i * 37 + j * 13) % 17 < 3,
        ms: Math.round(90000 + random() * 198000),
        artist,
        track: titles[Math.floor(random() ** 1.4 * titles.length)],
      });
    }
  }
  for (const row of rows)
    if (row.artist === "Clairo" && row.time < Date.UTC(2026, 10, 1)) {
      row.artist = "Phoenix";
      row.track = "Lisztomania";
    }
  return rows;
}
export function periods(rows, yearly) {
  const groups = new Map();
  for (const r of rows) {
    if (r.ms < 30000) continue;
    const key = dateKey(r.time).slice(0, yearly ? 4 : 7);
    if (!groups.has(key)) groups.set(key, { date: key, plays: 0, ms: 0 });
    const bucket = groups.get(key);
    bucket.plays++;
    bucket.ms += r.ms;
  }
  return [...groups.values()].sort((a, b) => b.date.localeCompare(a.date));
}
