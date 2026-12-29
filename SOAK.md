# SKYBREAK 7.0 | Accelerated station checks

Run `node --test tests/soak.cjs` for a short version. The longer run uses `$env:SKYBREAK_SOAK='1'; node --test tests/soak.cjs` in PowerShell. This only exercises in-process stores, a fake clock, deterministic results and staff metrics. It does **not** control gameplay.

The long run advanced a simulated day by 8:20:25. It alternated formats every four completions, recorded 1,440 wins at the job level, 25 interrupted attempts and 160 cleared raids. There were 4,729 simulated writes. Peak record size was 669,494 bytes by UTF-16 estimate, not a browser quota guarantee. Separate fixtures exercised a live midnight turnover, an expired previous-day lease, a temporarily refused final write and a later station's conflicting save.

The 7.0 browser evidence is in [VALIDATION.md](VALIDATION.md). An unattended event-length browser session remains a field check.
