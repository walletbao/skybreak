# SKYBREAK 7.0 | What if the next player cannot start?

*Best AI-Powered Workflow Story - short case study*

When I tried an early version of SKYBREAK, everyone was doing the same thing in turn. It didn't feel like a team fight. I wanted each player to have a different job and leave something behind for the next person.

I'm the sole entrant. I set the design priorities, played successive builds and chose what to keep. AI coding agents implemented changes and ran automated tests. **JetBrains IntelliJ IDEA** caught a questionable assumption right where one player hands control to the next.

## Build in parallel, agree on what counts

Separate agents worked in parallel on the [single-screen preview](showcase.js), [staff desk](ops.js) and [team poster](honors.js). All three had to respect one rule: a visitor can try three roles with six clearly labeled demo allies, but those allies must never earn a place on the live board. The preview reuses the encounter rules and keeps its own progress in memory.

## Why keep a redundant check?

IntelliJ IDEA flagged a check after **Take Over**. The code cleared the current game, called `start()`, then checked whether the game was still empty. It looked redundant. But what if another window already owned the turn?

The agents changed [the handoff](arcade.js#L220) to ask for an explicit yes or no. If the station cannot claim the turn, it returns to the lobby. They also made the pointer event optional: Enter and Take Over are real ways to start, not incomplete mouse clicks. [Inspection results and reproducible setup](JETBRAINS.md).

## Break the timing, then hide the code

AI-assisted review suggested an awkward test: send the audience screen an animation tick **one millisecond before** the replay starts. It tried to draw frame -1. Clamping elapsed time at zero fixed it. The [regression test](tests/booth.cjs#L61) now checks the first frame and delivery of the final score.

I asked the agents to test without reading internal target coordinates. The browser driver had to use screenshots, mouse and keyboard input. It could read the audience screen, but not game objects or DOM hit boxes. One ordinary click exposed a different problem: Chrome opened the player window and blocked the second popup. The agents changed [the desk](ops.js#L86) to become the audience screen itself when that happens. Repeating the same click brought up both views.

The driver completed two Flash raids and one Full raid in 28 turns, including a deliberate loss. **These were automated runs, not 28 visitors.** I still need a live relay to learn whether strangers will call out the code and stay for the finish.

AI also assisted with original artwork, test design and video editing. OpenAI Sound generated the nonverbal cheer. No AI service is needed to play.
