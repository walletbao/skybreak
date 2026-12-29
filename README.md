# SKYBREAK

**One mouse. Nine roles. One boss.** In this relay for an esports booth, the people watching get the answer before the person holding the mouse. Make the call, take a turn and leave a wing for the next player.

![The player sees question marks. The audience can already see the code.](docs/demo.png)

## Start here | One browser window

Serve this folder locally with Python 3. No build, npm install, API key or game account is needed.

```sh
python -m http.server 9012 --bind 127.0.0.1
```

Open the [English demo](http://127.0.0.1:9012/?showcase&lang=en) in desktop Chrome or Edge. On a hosted copy, append `?showcase&lang=en` to the site root. A mouse and a landscape window work best.

1. **Reflect.** Click the gold ring in the left PLAYER view to start. Block on gold, or wait for cyan to send the missile back.
2. **Decode.** Break the locks. Read the digits in the right CROWD panel and select the matching numbers on the left, in order. Early answers add damage. The code changes.
3. **Fire.** Intercept, charge by holding, release for the countdown and click the lit core after zero. Look for the team result and your wing grades.

The preview uses the raid's actual combat rules. Six labeled demo allies supply the other jobs. Try for a minute; that's a target, not a timeout. Retry a failed leg without affecting the event leaderboard.

## Run a booth | Two visible windows, one machine

Use one active station, a dedicated browser profile and a dedicated origin. Serve the files over localhost or HTTPS. The audience is a second window in the same profile on the same origin, not a networked second computer. No phone, microphone or external game service is required.

| Local entry | What to do |
| --- | --- |
| [Staff](http://127.0.0.1:9012/?staff&lang=en) | Choose **Launch both**. If the second popup is blocked, the desk can become the audience screen. If both are blocked, open the next two links manually. |
| [Player](http://127.0.0.1:9012/?lang=en) | Choose Flash for the shortest relay, with nine missions. Pass the mouse at **Take Over**; enter an optional nickname or continue as a guest. Full adds counters and longer sequences. |
| [Audience](http://127.0.0.1:9012/?screen&lang=en) | Show this on the big screen. Call out the lane or code before the station reveals it. The game recognizes early correct inputs, not voices. |
| [Solo](http://127.0.0.1:9012/?mode=solo&lang=en) | Four stages, a separate leaderboard and a race against a saved winning run. |

**Reset check.** Lose partway through a task. The next guest inherits the saved damage and completed steps, not an unfinished digit sequence. An idle handoff clears the pending name and returns to the lobby after 45 seconds. Switch formats between turns and back to recover the parked raid. A victory normally returns to a new raid after ten seconds, unless the poster is open. The day log retains the result.

**Privacy.** The staff view is local, not authenticated. Site storage holds checkpoints, scores and any public nicknames. Avoid real names. The camera is optional and off by default; a second approval is required to show the previewed photo. No photos on the team poster. An anonymous QR contains result text. A static host may have its own access logs.

## How it works

- [Rules and engineering](METHOD.md) - why nine roles, how support carries over, score caps, resets, local state and Solo.
- [IntelliJ IDEA evidence](JETBRAINS.md) and [AI workflow story](AI_SHOWCASE.md) - a failed handoff, the design decision and the checks.
- [Automated play and limits](VALIDATION.md), [storage stress test](SOAK.md) and [volunteer plan](PLAYBOOK.md). The plan is not field data.
- [Visuals and audio](ASSETS.md) - asset provenance and in-game use.

Run the checks with **Node.js 20+** from this folder:

```sh
node --test tests/rules.cjs tests/booth.cjs tests/raid.cjs tests/ops.cjs tests/honors.cjs tests/showcase.cjs tests/soak.cjs
```

For the long simulation set `SKYBREAK_SOAK=1` before running that command. It advances a synthetic clock; it is not a browser uptime measurement.

**Static hosting.** Serve `index.html`, `brand.svg`, the referenced root JavaScript and CSS, and `assets/` at the same site root, with query strings preserved. Keep the audience and staff views same-origin. Do not use a file URL for the booth. Opening different subpaths of the same origin is not isolation.

## License

The code and accompanying documentation are licensed under the [MIT License](LICENSE), copyright (c) 2026 walletbao. The visual and audio assets are not MIT-licensed. See [media permissions](ASSETS.md#media-permissions) for the scope of their use with SKYBREAK.
