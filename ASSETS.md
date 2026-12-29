# SKYBREAK | Visuals and sound

## Media permissions

The [MIT License](LICENSE) covers the software and accompanying documentation, not the game artwork, wordmark, screenshots or audio recordings. This includes the PNG files in `assets/`, `brand.svg`, `docs/demo.png` and the MP3 data embedded in `assets/ovation.js`. Code that loads, renders or synthesizes effects remains under MIT.

You may use the visual and audio assets only as part of running or demonstrating SKYBREAK, including displaying the project screenshot with its documentation. No separate license is granted to redistribute, extract for reuse, or repurpose these media independently of the game.

## Provenance

The starting point was a design choice: make the thief a mechanical rival, not an animal. The adult pilot, the trophy and the machine were developed together for this project. Image generation was used for concept iterations and the raster layers below. The game assembles and animates the layers at runtime; the demo is not a prerendered animation.

| Files | Use |
| --- | --- |
| [Cover](assets/cover.png), [arena](assets/arena.png) | Lobby illustration and fight environment based on the project's own concept studies. |
| [Body](assets/body.png), [heads](assets/heads.png), [arm](assets/arm.png) | The rival, expressions and articulated gripper, drawn in separate states. |
| [Runner](assets/runner.png), [cannon](assets/cannon.png) | The pilot and independently aimed equipment. The cannon was designed from the pilot's arm reference for a stronger silhouette. |
| [Props](assets/props.png) | Additional gameplay sprites. |
| [Wordmark](brand.svg) | Project lettering drawn as vector paths. |
| [Cheer](assets/ovation.js) | Nonverbal crowd sound generated with OpenAI Sound for the game and embedded as local MP3 data. It is not a live crowd recording. |
| [Audio engine](sfx.js) | Web Audio effects generated in the browser. No music track, sampled song, remote sound library or microphone input. |
| [Preview screenshot](docs/demo.png) | Actual English single-screen demo. The names are test labels. No attendee photograph. |

The game uses system fonts. It has no embedded event footage or professional match data. References to the event in the project description identify the challenge; this is an independent entry.
