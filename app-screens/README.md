# App screens for the homepage

Current screens of the real app, showing an invented club, "Fjerby Badminton". Every name and ranking point is made up.
They are raw material for the visual prototypes: crop and frame them as the design needs.

## Make them again

You need Docker, Yarn, ffmpeg and a checkout of the [app](https://github.com/dansk-badminton-tech/nembadminton) that has `HomepageShowcaseSeeder` (branch `homepage-showcase-screens`).

1. In the app: `PREVIEW_SEEDER=HomepageShowcaseSeeder bin/preview`. It prints a local URL.
2. Here: `npm install`, `npx playwright install chromium`, then `node scripts/capture-app-screens.mjs http://localhost:<port>`.
3. In the app: `bin/preview down`.

Add `check` after the URL to take only the `check-*.png` close-ups.

The capture takes about 40 seconds and overwrites the files here. It stops if the check does not go from "Fejl" to "OK".

## Files

| File | Shows |
|---|---|
| `desktop-recording.mp4`, `phone-recording.mp4` | Niveau finds a misplaced player, two players are swapped, the check passes. 11–12 s, silent. Desktop shows the whole app window, with the player list |
| `*-1-finding.png` | The check panel naming the misplaced player; on desktop the whole app window. Also the recording's first frame |
| `*-1-finding-row.png` | The misplaced player marked on Hold 2; on desktop with the app's explanation |
| `*-2-corrected.png`, `*-2-corrected-row.png` | The same places after the swap |
| `check-before-*.png`, `check-after-*.png` | Close-ups for the homepage's before/after switch, at three times the app's size: the Niveau check (`niveau`, and `niveau-phone` in the phone layout), Storm's and Villads' rows on Hold 1 and Hold 2 (`hold-1`, `hold-2`, desktop layout). The site has its own copies in `src/assets/check` |
| `*-3-afbud.png` | A player on a team, marked "Afbud" |
| `desktop-4-players.png` | The player list with ranking points beside a half-filled team |
| `phone-4-players.png` | The player list alone; on a phone it sits above the teams, not beside them |
| `phone-5-shared.png`, `phone-5-shared-full.png` | The shared official lineup |

## What is added to the recordings

Everything on screen is the running app, except the pointer, the dragged name and the touch mark: headless Chrome does not draw those. Waiting for the server is cut, and the explanation on a marked player is hidden while dragging on desktop and throughout on the phone.
