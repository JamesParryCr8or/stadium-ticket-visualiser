# Seatwise

[Manchester United · Old Trafford](https://stadium-ticket-visualiser.vercel.app/?venue=old-trafford) · [Manchester · Emirates Old Trafford](https://stadium-ticket-visualiser.vercel.app/?venue=manchester) · [Melbourne · MCG](https://stadium-ticket-visualiser.vercel.app/) · [GitHub Pages](https://jamesparrycr8or.github.io/stadium-ticket-visualiser/)

![Stadium overview with 3D seat selection](screenshots/stadium.jpg)

A Three.js ticket checkout prototype for football and cricket. Use the venue menu to switch between Old Trafford, Emirates Old Trafford and the Melbourne Cricket Ground. Each venue opens with its own demo fixture, seating plan and local currency. Drag to explore the ground, pick a block using a price marker or the Section menu, and choose one to six adjacent seats. Click a seat in the grid or **View from seat** to enter the 3D view.

At Manchester United's Old Trafford, press **Play** on the goal replay to follow an original ten-second derby simulation with 22 fictional players. The camera follows the attack from the selected seat. Pause at the shot, switch to W104 in the Stretford End and use the timeline to see it from behind the goal. Reset the camera to return to the wide view.

Click or tap a numbered chair or a seat in the grid to jump to that exact spot. Blue seats are available and grey seats are unavailable. The Section menu also includes reserved areas for viewing. Checkout is disabled for sold seats, reserved areas and seats without room for your group. Choose **Back to my seats** to restore your last bookable selection.

In **Seat view**, use the arrow keys, the four on-screen arrows or a swipe on the seat panel. Up moves towards the pitch and down moves away. At the edge, movement wraps within the section. Turn on **Skip unavailable** to navigate only between seats that can fit your group. Direct taps still preview any chair. Drag the stadium itself to look around.

## Run locally

Use Node.js 22.12 or later. Run `npm ci`, then `npm run dev`. Open the address printed by Vite in a WebGL 2 browser. Run `npm test` to check the inventory rules, `npm run build` for the static site, and `npm run preview` to serve the build.

## How it works

- `src/venue.js` defines Melbourne bays, shared sample availability and seat positions.
- `src/footballVenue.js` describes the straight stands and curved quadrants. `src/football.js`, `src/footballRoof.js` and `src/footballPitch.js` build Old Trafford. `src/goalReplay.js` and `src/footballers.js` calculate player poses, ball and net movement at any instant on the replay timeline.
- `src/manchester.js` defines Manchester's 44 blocks and sample GBP prices. The Manchester scene in `src/trafford.js`, `src/traffordLandmarks.js` and `src/traffordSurrounds.js` loads when the Manchester venue is selected.
- `src/architecture.js`, `src/bowl.js`, `src/towers.js` and `src/field.js` generate geometry and textures locally.
- `src/viewer.js` draws the interactive stadium and the seat thumbnail from the same scene.
- `src/main.js` handles group selection, display currency and the demo order. No order or payment API is connected. Form data stays in the tab.

## Venue references

The Old Trafford football model uses a simplified selection of 120 blocks with 40,822 simulated seats. The [stadium guide](https://assets.ctfassets.net/nv7y93idf4jq/Z43KhUDKoeqgmK2sMEWQe/ff5ab373c75bbbde71813f4b6f52cfc6/MAPS_DIRECTIONS_OldTrafford.pdf#page=5) and [seating plan and panorama](https://eu-assets.contentstack.com/v3/assets/blte218090c2a6fb1e2/blt319f8e55fe246654/68de777173f1697baa1f804b/DERTOUR_Sports_Premier_League_Manchester_United_City_2025_26.pdf.pdf#page=4) informed the block layout and lettering. The roof opens in the overview so the seating remains selectable.

Manchester replays the opening day of England v India in July 2025. Stand positions, block numbers and match details follow [Lancashire Cricket's match guide](https://cricket.lancashirecricket.co.uk/media/ojqf053m/england-v-india-test-match-23-27-july-2025.pdf#page=4). The [ground redevelopment](https://www.archdaily.com/471000/emirates-old-trafford-bdp-professions) and [Hilton Garden Inn](https://ica.studio/projects/emirates-old-trafford) informed the model. The 15,012 simulated seats represent sample rows in those blocks.

The location and fixture follow the [MCG event listing](https://www.mcg.org.au/events/2026/december/boxing-day-test-day-1-australia-v-new-zealand). Stand positions, tiers and row ranges were informed by the [MCG seating guide](https://www.mcg.org.au/plan-a-visit/seating-and-ticket-information/seating-maps) and [Boxing Day Test map](https://www.mcg.org.au/globalassets/global-media/files/mcg/plan-a-visit/seating-and-tickets/seating-maps/2026/mcg-seating-map_boxing-day-test-australia-v-new-zealand-2026-27.pdf). The [lighting guide](https://www.mcg.org.au/about/stadium-operations/light-towers) and [Aerometrex aerial photo](https://www.flickr.com/photos/aerometrex/6421335383/sizes/) informed the architecture.

This independent visualisation uses estimated geometry. Views and seat numbers are indicative. Prices, availability and exchange rates are sample data. For actual tickets and seating information use the respective ground's official website.

## Publishing

GitHub Pages serves the root of the separate `gh-pages` branch. The source is on `main`. To publish changes, build the project, copy the contents of `dist` into a checkout of `gh-pages` with its `.nojekyll` file intact, then commit and push that branch. A push to `main` alone does not update the site.
