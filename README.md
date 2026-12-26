# Run Thru · Airi’s Sunrise Relay

A browser remake of my first college game. Airi starts running before class. She needs three teammates to save the campus relay by Friday. Even short runs count toward her story.

## Play

Open [web/index.html](web/index.html) directly or use `npm run dev` with Python installed and visit http://127.0.0.1:5173. The standalone game is the complete web directory. It uses vanilla JavaScript and Canvas 2D. There is no build step.

## Rhythm battles

Choose a runner and hit the junk food when its center meets the matching ring. Press D or Up for the high lane and J or Down for the low lane. Click or tap the upper or lower half of the game for the corresponding attack. P or Escape pauses. Airi boxes, Mina swings a pickleball paddle and Jun uses a taekwondo side kick and a jumping high kick. All three share the same timing rules.

Keep the same key or pointer down for a two-beat Hold or a six-beat Super Hold. The runner attacks automatically until the trail ends. Tap the opposite lane with another key or finger while keeping the first one down. These taps score independently. Each hold scores once based on the opening hit. Releasing early counts as a miss. After pausing mid-hold, press the same lane to resume the flurry.

Each stage has 64 seconds of playable music and a two-second ending. Scoring locks at the final downbeat, and the results appear after the sound fades. The attacks follow the drum and bass accents. Listen for repeated hits and watch for pairs, triples and lane switches. The daily run rotates maps and fruit cues. King Bun enters for the final eight bars. Each successful counter removes one HP. The boss result is separate from the final rank.

| Route | Song | BPM | Notes | Perfect | Good | Boss counters |
| --- | --- | --- | --- | --- | --- | --- |
| Riverfront | River Rush | 150 | 108 | ±75 ms | ±155 ms | 15 of 24 |
| Blossom Park | Petal Riot | 165 | 168 | ±57 ms | ±126 ms | 24 of 33 |
| Neon Heights | Neon Overdrive | 180 | 240 | ±43 ms | ±94 ms | 41 of 50 |

Each fighter has a distinct impact sound. A Perfect adds a bright accent. A miss or extra strike plays a descending cue and lowers the backing track until your next Good or Perfect hit. The beat keeps moving during the volume change.

Four green-ringed fruit notes per song grant a combo shield. Hit them with the same high and low controls. A shield absorbs one combo break, cannot stack and never removes the scoring penalty.

A Perfect earns full credit, a Good earns 60%, and a missed note earns zero. Each extra strike subtracts 40% of one note. A wrong lane counts as an extra strike and the intended note remains available until its window closes. Misses and extra strikes reset an unprotected combo.

The final rank is Lose below 50,000, Good from 50,000, Great from 70,000, Excellent from 90,000, and Perfect at exactly 100,000. Only a flawless run earns Perfect. Each completed song adds up to 250 m of journal progress based on the score. Progress and records stay in this browser.

Run `npm test` to check the charts, timing and scoring.

## Deploy to Vercel

Import the repository with the root directory set to `.` and the framework preset set to Other. Leave build and output overrides off. The root `vercel.json` skips installation and building and publishes only `web/`. The local Python server is for development.

## Artwork

The original Unity project is preserved in [commit 47a0fc1](https://github.com/rdeniele/runThru/tree/47a0fc1). The browser remake uses the original sound effects and new chibi illustrations generated from the original Airi sketches. Each runner has a four-frame run cycle, three combat poses and separate win and loss portraits. The food sheet contains nine icons. Canvas draws the scrolling path, railings, particles, shields and interface. Bangers by Vernon Adams is included with its OFL license.

Sunrise Skip plays only in the menus. The four original instrumentals were generated with Sound for Run Thru. The stage audio clocks drive the notes even when muted.
