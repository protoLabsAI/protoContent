---
"@protolabsai/payload": patch
---

Fix the /lab board cell-map data-loss (399.5b): key the feed's result map by judge + harness (not just model::suite::metric) so multi-judge/harness variants persist instead of silently overwriting, and collapse each (model, suite) cell to a single displayed value by a deterministic order (grader authority, then result_id) with a warning on any multi-variant cell — never query/seed order. Apply the same fix to the speed table: dedup speed rows deterministically (latest by date, hardware/engine/concurrency tiebreak) instead of last-seen wins. Also distinguish a fetch/parse failure from a genuinely-empty dataset on the board so a transient upstream error no longer masks as "nothing seeded yet". Surfacing every variant in the cell UI / CompareModal is a follow-up on the delta-annotations work (#421).
