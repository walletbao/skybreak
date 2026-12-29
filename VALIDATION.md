# SKYBREAK 7.0 | What the automated runs show

English demonstration film · 1:48.75 · 1600 × 900 · H.264 / AAC · shot in the running build. The film mixes station, audience and preview captures. The opening cut jumps to the finish. The edit held a pair of simultaneous screen captures at 00:04 to make the hidden code legible. Other holds show a saved turn, the desk and the poster. Cuts omit waits. The audio is from gameplay, not voices or a physical crowd; holds and the end of the poster shot are silent.

### Two windows, one staff desk

During development, automation used screenshots of dedicated Chrome windows plus normal mouse and keyboard events. It recognized rings and buttons in pixels, sometimes taking the answer from the audience image. It did not query DOM hit boxes, inspect game state, intercept drawing calls, inject hits or extract internal target positions. Audio capture mirrored the Web Audio output separately. The same profile retained these three victories on the day board.

| Script | Attempts | Raid clock | Evidence |
| --- | ---: | ---: | --- |
| Flash A | 10 | 4:56 | The driver stopped after 7/11. First guest lost; station switched to Full, then restored Flash at 96% with the damage intact. LUX continued. Includes deliberate observation and testing pauses. ZERO was MVP and final shooter. 16 assists, 2 Gold. |
| Flash B | 9 | 2:20 | Fresh, continuous handoffs. 15 assists, 4 Gold. DASH won MVP, ZERO fired. Used for most of the film. |
| Full C | 9 | 3:06 | Longer scripts, 15 assists, 4 Gold, REX was MVP and final shooter. The anonymous poster was downloaded from the raid log. |

Desk after all three: **28 settled turns, 3 wins, 19 early calls, 13.5s mean combat time, 4% uncleared** (rounded; one loss). The clock is not visitor throughput. The tests distinguish an early input from a human calling it out. They do not show 28 different people.

**Preview:** five separate screen-driven completions, English 41/38/58/40 seconds, Chinese 33 seconds. Three live-input turns each and six explicit demo allies. Two additional failure/retry checks. The 58-second run is the preview shown in the film. The 60-second target does not abort a slower visitor's game.

**Solo:** four stages finished in 25.8 seconds, 36,966 points, 93% accuracy and 21 combo. All three raid rows still appeared afterwards. This is a driver score, not a human skill benchmark.

**Findings and fixes:** Revisions made the demo entry explicit, clarified gold vs. red on the first turn and added the saved step count on return. The first booth launch opened the player but Chrome blocked the second popup. The fallback now uses the existing desk window as the audience. On retest one click opened the station and a visible audience display. Returning to the desk and opening a separate wall also reached linked status. English and Chinese windows, a 390 × 844 lobby and a tall half-desktop lobby were checked.

**Separate engineering tests:** 82 tests passed with the longer storage suite enabled. Under a simulated 8:20:25 clock, 1,440 scripted clears and 25 interruptions yielded 160 completed raid records. This is a deterministic state test, not browser uptime. See [soak notes](SOAK.md). The rendering and audio of the exported film were checked separately.

**Still unverified:** real first-time volunteers, audible call-outs in a crowded hall, retention through the last shot, two separate physical monitors, hardware camera consent flows, a physical QR scan and all-day rendering. [Run a volunteer session](PLAYBOOK.md). No attendance or prize claim is made.
