# SKYBREAK 7.0 | Championship Edition

## Why it starts with a relay

A visitor can afford a short turn; a queue can afford a much longer story. At a live booth one guest hands the mouse to the next. Damage and completed steps stay behind; the next turn starts with a new public nickname and no inherited camera permission. A winning guest also leaves a wing. A fan waiting for their own turn can call an answer from the second screen, without installing anything.

The single-screen preview (`?showcase&lang=en`) lets a judge play Deflector, Codebreaker and Gunner, using the same combat, grade and rendering code. It starts with four example wings and supplies two more between legs six and nine. The three playable jobs are not awarded in advance. It uses an isolated in-memory raid, with no station broadcast, public camera, score or persistent checkpoint. Sixty seconds is a goal, not a forced timeout. A failed leg can be retried.

## Crowd raid

Use the [station guide](README.md). One guest controls the cannon. A second visible window shows the audience broadcast in the same browser profile and origin. No audio or camera input is used for crowd calls. Shots come only from the station.

Flash and Full are two encounter scripts, not score multipliers. The player may select one before a raid starts. The host can queue a different script or change how many teams face each front. A one-squad battle runs through nine jobs. Two or four squads repeat each group of three on replacement equipment before changing fronts. Total HP is 99,000 / 198,000 / 396,000, independent of the selected script. Every ninth completed job triggers a strike, not necessarily a gunner turn in the longer formats.

| Front | Job and decision | Gold requirement beyond 90 style | What this wing improves |
| --- | --- | --- | --- |
| Disarm | Breacher: choose an exposed finger, shoot down a repair bot or accept extra armor. Wait through the red shield, then interrupt. | Chain at least two rush hits without a fault. | Slower pressure buildup |
| | Anchor: pin the arm and hold to pull. Release in bursts to keep tension; leave it slack too long and lose ground. | Vent in the highlighted band before the limit. | Freeze the arm |
| | Demolition: break plates and choose between a quick partial shot with armor left over or a charged one. | Hit two exposed vents, then charge to at least 84%. | Longer airburst window |
| Air defense | Sky hunter: attack, repair and jamming drones have different penalties. Let the wing group them up or clear each one separately. | Hit the leader during the cyan window with at least one escort left. | Slower incoming missiles |
| | Deflector: shoot early for safety or late to send a missile back. Reflections remove extra armor on the launcher. | Return at least one missile at or beyond 58% flight. | More code time, a short last chance to save the cup |
| | Codebreaker: hit moving shield plates. Enter the digits in order. A mistake resets the current code. | A whole code early, or a clean sequence without a wall. | Periodic gaps in the cable guards |
| Core | Cutter: hold the moving cable, vent heat, follow reversals and avoid the false branch in Full. | Vent in the highlighted band before the limit. | Slow the moving decoys |
| | Scout: remember which core lit up, follow it as the three rotate, then shoot after they stop. | Pick the true one before the fallback reveal at least once. | Longer firing window |
| | Gunner: break locks, intercept a volley, respond to the crowd, charge and wait for zero. Full adds a live wire and extra threats. | Land the cannon shot within 0.88 seconds of the window opening. | Releases the final strike |

### What carries forward

- **The wall sees first.** The audience sees a lane or an ordered code. The station reveals the next answer after 1.8 seconds, plus a wing allowance on codes. With no wall, help is immediate. Early, correct completion adds 900 personal damage before caps. Wrong or unattended calls cost safety. There is no voice recognition, and a call cannot finish the job for the player.
- **Mastery.** Clear the task to light a wing. Blue starts at 0, Violet at 65, Gold at 90. Style combines accuracy, remaining safety, precision events and early calls; faults and relief starts cost points. Without the signature move style caps at 89. A wing's tier changes timing or control, never supplies the operator's final input. Nine Gold wings trigger Solar Flare. The status near the damage display is a live estimate, not an award.
- **Damage.** Personal damage is round((7,000 + 19 × style on success) × fraction of job steps completed this turn) + 900 per early call. It caps at 10,200. A team strike adds up to 36,000, separate from personal damage. Both respect available HP: 6,200 per subsequent job plus 3,200 is reserved while tasks remain. The last point requires a successful finish. MVP is highest personal damage in one turn; ties use style, combo, then earliest turn. The final shot gets its own credit.
- **Second chances.** A loss banks damage, completed steps, charge, claw and plate damage, enemy armor and returns. A partly finished flight or code restarts at that step. The previous pilot stays on the roster but does not take up a wing. The rescue wing from the Deflector gives a short reprieve once per later turn, not a win. A lost firing window costs danger. It never fires automatically.
- **Handoff.** Enter the next name and press Enter or choose Take Over. The game waits for contact. An idle handoff clears the unsent name after 45 seconds and returns to a resumable lobby. The wall can rejoin. The final result normally resets after ten seconds, deferred while the poster is open; the daily log keeps the run. A visible wall that saw the finish can replay it silently, without photos.
- **Data.** The 7.0 station stores both Flash and Full checkpoints in one local record, separate from 6.0 and Solo. At handoff the desk can park the current raid, excluding parked time from its clock. A station lease protects play in progress. Closing the tab banks the released checkpoint; a stale lease can be recovered after 48 seconds. When persistent storage is blocked the fallback is in memory only. Counters measure turns, not people. A local poster can include one explicitly selected public name. The QR is a short anonymous score receipt, not an upload or photo.

## Solo | Beat the Booth Champion

The sections below describe the separate 3.1 rules. Select Solo or use `?mode=solo&lang=en`. For solo staff controls choose Solo scores from the staff report.

A guest can only be at one station for a few minutes. The game keeps the interesting part of that visit: the score they actually had at each instant. A later fan can see a 600-point lead disappear while they are still fighting for the trophy. A spectator can follow that race without seeing the player's cursor up close.

## Running the booth

Serve the files on localhost using the [quick start](README.md). Open the English game and choose Audience. Move the new window to the second monitor, keep both windows visible, and use F for fullscreen. The station is the only source of audio. Publish a name only if it is appropriate for the room; leaving it blank creates a guest number. The timer waits for the first hit.

Staff can open `/?staff&lang=en` in the same browser profile and origin. Ask a guest to **win a run** and pin that entry. Without a pin the highest winning score of the day sets the pace. There is no preloaded champion, simulated pro, or remote score service. Choose Next to hand over, or leave the result for 20 seconds. A pause times out after 30 seconds; an unattended name or first-shot screen resets after 45 seconds.

## Where skill matters

| Phase | What the fan does | What carries forward |
| --- | --- | --- |
| Break | Tap the marked joint, then break the other two fingers. The opening one takes one shot; the other two take two. | Cracking a joint pulls the cup down a little. Breaking it removes that finger's pull. |
| Intercept | Switch between nine repair drones and three wrist seals. Seals become available at launches 1, 4 and 7. | A drone can restore a finger; if its target is intact it adds lift instead. A restored finger can be shot down or left pulling in later phases. |
| Overdrive | Hold on the moving, lit length of cable for three cuts. Sliding off pauses charging. Crossing a red X breaks the streak, jams the gun and costs charge. | Full charge takes 5.4 seconds of ordinary contact. This is the energy used for the last shot. |
| Clutch | Strip two layers from each of four magnetic locks. Wait through the red shield and tap the gold chest to discharge the cannon. | Early fire against the shield burns 30% of the charge. It must recover before a valid window. A good hit dismantles the arm; a loss lets the machine take the cup. |

Lift determines the deadline. The remaining fingers, backup motor, stall penalty and streak power affect the rate. The first time lift reaches the top, a shield saves the trophy at 47% lift. The second time ends the fight. The visible ETA is a forecast if the player stops acting, not a fixed timer.

## Competition and score

Only full runs can take the crown. After a loss, **Run It Back** offers one short rescue of the missed skill. A reverse animation returns the cup. The next nine seconds are live: finish the remaining grips, stop a three-drone / one-wrist attack, fill the remaining cable charge, or break the remaining locks. The final act is always a manual shot at a vulnerable core. There is no shield save or second rescue. This is a focused rematch, not an exact rewind of the simulation.

The staff view counts ranked losses, selections of each retry type and successful saves. Its percentage divides immediate retry selections by ranked losses on the local day. A timeout or Next is not a retry. The counters contain no additional identifying data. They cannot tell who chose to queue twice.

A hit is worth 410, or 660 for a qualifying hit within 455 ms. The untimed opening shot never counts as a fast shot. Each prior consecutive hit adds 30, up to 360. A drone adds 190. Each new cable third pays 870 base once; lost charge cannot be farmed. Every ninth consecutive hit adds 900 and activates **SKY 9** for 2.4 seconds of combat: slower lift and repair drones, faster cable charging. Stage bonuses reward low lift and speed. Winning adds 2,300 plus 1,000 for keeping the shield.

The race stores **score changes with timestamps**, not pointer tracks. During the fight the player races the benchmark at equal elapsed time. Results compare cumulative scores at equal completed phases instead. Winners precede losses; losers are sorted by cleared phases then score. Earlier entries win ties. Tap accuracy excludes warm-up misses and the continuous beam. Average shot time excludes the opening hit and accounts for target availability, including the last shield. It is a game stat, not a laboratory reaction-time measurement.

## Implementation and limits

- Canvas 2D draws an articulated machine, its broken and repaired joints, the cannon and the cup. The rendered rig also locates hit regions. The cable tests distance to its lit segments. A single visual recommendation helps a newcomer choose among simultaneous repair targets; other gold targets remain playable.
- A 3.25-second finish cuts from the eyes of the rivals to the torn arm, then a winged trophy and the player's name. The reduced-motion path avoids the zoom and clash. Web Audio synthesizes mechanical impacts, an accelerating arc, three groups of three pulses for a streak, and a distinct cannon-and-stop finish. An original nonverbal cheer generated with OpenAI Sound is embedded as an MP3 in ovation.js, not streamed. The in-game mix dips it for the final stamp. No music, external fonts or game APIs.
- The player window owns the match. BroadcastChannel sends snapshots to a same-origin audience window, which keeps a short in-memory reel. A winning finish can play for 3.6 seconds; a noteworthy loss gets a shorter highlight. The audience can reconnect mid-match. The audience also keeps one record finish for the idle board. It checks that the target still matches, starts after 7.2 seconds of idle time and yields to live play. It cannot recreate a finish it never saw. No photos are part of either clip.
- A local daily Top 10 and optional pinned winner use browser storage, with a memory-only fallback. The display shows five scores when idle. Keep the same browser profile, origin and port. Supervise the player names and the staff page. This is one local station, not an authenticated tournament or a synchronized multi-PC leaderboard.
- Photos are optional and off by default. With an audience connected, confirmation enables camera access. The game attempts one frame on the first hit and stops capture. Only a second approval sends a previewed image to the local display for six seconds. It can be withdrawn, and is never part of the saved score. Use without photos if venue policy, permission or equipment is uncertain.
- JetBrains IntelliJ IDEA inspections informed revisions to the Web module. See [what changed](JETBRAINS.md), [validation and limits](VALIDATION.md) and [asset notes](ASSETS.md).
