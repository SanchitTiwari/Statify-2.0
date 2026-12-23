WITH totals AS (
 SELECT period, COUNT(*) AS plays, SUM(ms) AS milliseconds,
        COUNT(DISTINCT artist) AS artists, COUNT(DISTINCT date) AS active_days
 FROM events GROUP BY period
), ranked AS (
 SELECT period, artist, COUNT(*) AS artist_plays,
        ROW_NUMBER() OVER (PARTITION BY period ORDER BY COUNT(*) DESC, SUM(ms) DESC, artist) AS position
 FROM events GROUP BY period, artist
)
SELECT totals.*, ranked.artist AS leader, artist_plays,
       ROUND(100.0 * artist_plays / plays, 2) AS share_pct
FROM totals JOIN ranked USING (period)
WHERE position = 1 ORDER BY period;
