# Blocktown

Make **"In this town…"** vertical videos in your web browser. Write a story, press **Make video**, download an MP4.

- Free: no account, no API key, no credits, no watermark
- No video software: nothing like Blender, Roblox Studio or ffmpeg to install
- Private: your story and video stay on your computer
- Includes a narrator, word-by-word captions, music, sound effects and the "huss huss huss" finish
- 18 places and 32 things to do, picked from the words in your story

## Use it

**Try it now:** https://zoharsavir.github.io/viral-huss-huss-video/

**As a website (nothing to download):** in your GitHub repository, open *Settings → Pages*, choose *Deploy from a branch*, pick `main` and `/ (root)`. GitHub then gives you a link that anyone can open.

**On your own computer:** install [Python](https://www.python.org/downloads/), then run this in the project folder (`python3` on Mac and Linux):

```sh
python serve.py
```

Use a recent **Chrome** or **Edge** on a computer. You need internet: the page loads its libraries online, and the first video downloads the narrator voice model (about 93 MB, then it is cached). Recording the narrator takes a few seconds per line.

## Write a story

One line is one scene. Lines starting with `#` are ignored, except `# say Siobhan = Shivawn`, which tells the narrator how to pronounce a name while the captions keep your spelling.

```text
In this town, everybody goes out partying at night.
But one guy stayed home.
Everyone laughed at him.
Every night, he trained alone.
Then one night, the music stopped.
And only he knew why.
Huss huss huss!
```

The words usually pick the scene (`home` puts you in a bedroom, `laughed` makes the crowd laugh). To decide yourself, add tags in square brackets:

```text
The new kid showed up. [school day crowd shock wide]
```

| Kind   | Tags |
|--------|------|
| Place  | `street` `house` `school` `gym` `park` `court` `pool` `party` `stadium` `pizza` `shop` `beach` `stage` `library` `jail` `forest` `rooftop` `hospital` |
| Time   | `day` `sunset` `night` |
| Who    | `hero` `friends` `crowd` `duo` (hero and a rival) `boss` (mayor, teacher…) `empty` |
| Doing  | `idle` `walk` `run` `sneak` `jump` `fall` `sit` `sleep` `wave` `point` `dance` `cheer` `clap` `laugh` `sad` `cry` `angry` `shock` `think` `train` `pushup` `flex` `dribble` `shoot` `swim` `eat` `read` `phone` `hack` `smoke` `chill` `huss` |
| Things | `ball` `pizza` `book` `phone` `trophy` `cake` `fish` `hats` `couple` `aliens` `ufo` |
| Camera | `wide` `medium` `close` `face` `low` `side` `orbit` `aerial` |
| Sound  | `quiet` |

## The narrator

The built-in voices speak **English only**. The "trend style" choices are ordinary voices sped up, which also raises their pitch. Fans say that is how the sound of these videos is made (some name ElevenLabs' "Adam" voice); no creator of the originals has confirmed it, so pick the one that sounds right to you with **Hear this voice**.

**For a voice from another tool** (ElevenLabs, TikTok, or your own):

1. Choose **My own recording**, then **Copy the lines to read**.
2. Make one audio file of all the lines, with a short pause between them (or one file per line).
3. Choose the file and press **Make video**.

Check the other tool's terms before you post its voice.

## The "huss"

End a line with `huss huss huss` to get the chant: two quick groups of three, a rhythm measured from the trend. It works in the middle of a story too, not only at the end.

The sound is [`sounds/huss.wav`](sounds/huss.wav), a synthetic voice ([Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0) saying "Huss!", bent into a sharp upward swoop with a crisp "ss" added. To use a different one, choose an audio file or a screen recording under **Your own "huss" sound**, then drag across the part you want: a single short "huss", or a whole chant. The file stays in your browser. Only use sounds you are allowed to post.

### What makes these videos work

1. Start with a town rule: "In this town, …"
2. Give one person a reason to break it.
3. Let the town react.
4. Hold back the reason, then end on the huss.

## Posting

The huss sound here is made by the page itself. If you want the trending TikTok sound, add it from TikTok's sound picker when you post.

## How it works

| File | What it does |
|------|--------------|
| `src/story.js` | Turns your lines into timed scenes |
| `src/character.js` | The blocky people, their faces, poses and props ([three.js](https://threejs.org)) |
| `src/places.js`, `src/props.js`, `src/world.js` | The places, scenery, sky and lights |
| `src/director.js` | Poses, camera moves and effects for each moment |
| `src/captions.js` | Captions and the big HUSS |
| `src/narrator-worker.js` | The voice ([Kokoro](https://github.com/hexgrad/kokoro), running in your browser) |
| `src/audio.js`, `src/split.js`, `src/trim.js` | Music and sound effects, synthesized from scratch; cutting your own recording into lines |
| `src/export.js` | Writes the MP4 ([Mediabunny](https://mediabunny.dev)) |

Run the tests with `npm test` (needs Node.js; nothing to install).

## Similar tools

Checked on 26 December 2026 from their GitHub pages. They were not installed or tested.

| Project | What it is | Good for | What you need |
|---------|------------|----------|---------------|
| [playlikemen/roblox-reels-skill](https://github.com/playlikemen/roblox-reels-skill) (MIT) | AI-agent skills that build story reels in code | The most complete option | Claude Code, Node, Python, ffmpeg |
| [itz-dev-ayush/blocky-shorts](https://github.com/itz-dev-ayush/blocky-shorts) (MIT) | Code-rendered story Shorts with offline voice | Programmers | Node, Python, ffmpeg |
| [hashimwani849-sys/TownShorts](https://github.com/hashimwani849-sys/TownShorts) | three.js engine driven by `story.json` | Detailed control on Windows | Node, Python, ffmpeg |
| [GOJOSTRONG/roblox-video-studio](https://github.com/GOJOSTRONG/roblox-video-studio) | Two scripted episodes and their renderer | Studying a finished workflow | Python, ffmpeg, a Unix-style shell |
| [tomeroso/story-creator](https://github.com/tomeroso/story-creator) | Narration and captions over your own footage, in the browser | Videos from your own recordings | Node |
| [makeviral-ai/in-this-town-video-skill](https://github.com/makeviral-ai/in-this-town-video-skill) (MIT) | Skill for a hosted video service | Least effort | Paid credits |

Where no license is listed, the project page did not show one. Blocktown was written from scratch and contains no code or assets from these projects.

## Credits and license

Blocktown is [MIT licensed](LICENSE). It loads these libraries from [jsDelivr](https://www.jsdelivr.com): three.js (MIT), Mediabunny and its AAC encoder (MPL-2.0), and kokoro-js (Apache-2.0).

Not affiliated with, or endorsed by, Roblox or TikTok.
