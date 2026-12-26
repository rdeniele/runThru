# Run Thru · Airi’s Sunrise Relay

A browser remake of my first college game. Airi starts running before class. She needs three teammates to save the campus relay by Friday. Even short runs count toward her story.

## Play

Open [web/index.html](web/index.html) directly or use `npm run dev` with Python installed and visit http://127.0.0.1:5173. The standalone game is the complete web directory. It uses vanilla JavaScript and Canvas 2D. There is no build step.

Choose Start Run to pick a route and a runner. Riverfront is the gentlest start. Blossom Park introduces pairs earlier. Neon Heights starts fastest with more flying enemies. The daily challenge uses Airi and a fixed course that changes at midnight UTC.

- Tap Space, Up or left-click for a short jump. Hold for a high jump over fries and pairs. Press Down, S or right-click to slide under winged donuts. On touchscreens, tap the left half to slide and the right half to jump. Hold for height.
- P or Escape pauses. Switching tabs also pauses the game.
- Airi has extra pickup reach. Mina starts shielded. Jun gets eight seconds of double fruit points instead of five.
- Three apples restore half a heart. Bananas extend pickup range for four seconds. Strawberries double fruit points. Oranges slow the world for three seconds.
- Each five consecutive fruits raise the score multiplier, up to 5× before strawberries. Every eight earn a one-hit shield. Missing fruit or taking unshielded damage breaks the streak.
- Journal entries unlock at 0, 100, 300, 650 and 1,000 cumulative meters. Finish a run or choose End Run to save. Records and progress are local to the current browser and origin.

## Deploy to Vercel

Import the repository with the root directory set to `.` and the framework preset set to Other. Leave build and output overrides off. The root `vercel.json` skips installation and building and publishes only `web/`. The local Python server is for development.

## Artwork

The original Unity project is preserved in [commit 47a0fc1](https://github.com/rdeniele/runThru/tree/47a0fc1). The browser remake uses the original sound effects and new chibi illustrations generated from the original Airi sketches. The runner sheet contains six poses per character. The food sheet contains nine icons. Canvas draws the scrolling path, railings, particles, shields and interface. Bangers by Vernon Adams is included with its OFL license.

Sunrise Skip is the original 150 BPM instrumental theme generated with Sound for Run Thru. It starts after interaction, loops during play and follows the speaker toggle.
