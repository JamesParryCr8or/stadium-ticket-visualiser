# Seatwise

[Open the live demo](https://jamesparrycr8or.github.io/stadium-ticket-visualiser/) · [View from M14](screenshots/seat-view.jpg) · [View from Q32](screenshots/upper-tier.jpg)

![Stadium overview with 3D seat selection](screenshots/stadium.jpg)

A Three.js ticket checkout prototype for the Boxing Day Test at the Melbourne Cricket Ground. Explore the ground by dragging, pick a public bay using a price marker or the Section menu, and choose one to six adjacent seats. Click any available seat in the grid or **View from seat** to enter the 3D view.

Click or tap a numbered chair or a seat in the grid to jump to that exact spot. Blue seats are available and grey seats are unavailable. The Section menu also includes reserved areas for viewing. Checkout is disabled for sold seats, reserved areas and seats without room for your group. Choose **Back to my seats** to restore your last bookable selection.

In **Seat view**, use the arrow keys, the four on-screen arrows or a swipe on the seat panel. Up moves towards the pitch and down moves away. At the edge, movement wraps within the section. Turn on **Skip unavailable** to navigate only between seats that can fit your group. Direct taps still preview any chair. Drag the stadium itself to look around.

## Run locally

Use Node.js 22.12 or later. Run `npm ci`, then `npm run dev`. Open the address printed by Vite in a WebGL 2 browser. Run `npm test` to check the inventory rules, `npm run build` for the static site, and `npm run preview` to serve the build.

## How it works

- `src/venue.js` defines bays, rows, sample availability and seat positions.
- `src/architecture.js`, `src/bowl.js`, `src/towers.js` and `src/field.js` generate geometry and textures locally.
- `src/viewer.js` draws the interactive stadium and the seat thumbnail from the same scene.
- `src/main.js` handles group selection, display currency and the demo order. No order or payment API is connected. Form data stays in the tab.

## Venue references

The location and fixture follow the [MCG event listing](https://www.mcg.org.au/events/2026/december/boxing-day-test-day-1-australia-v-new-zealand). Stand positions, tiers and row ranges were informed by the [MCG seating guide](https://www.mcg.org.au/plan-a-visit/seating-and-ticket-information/seating-maps) and [Boxing Day Test map](https://www.mcg.org.au/globalassets/global-media/files/mcg/plan-a-visit/seating-and-tickets/seating-maps/2026/mcg-seating-map_boxing-day-test-australia-v-new-zealand-2026-27.pdf). The [lighting guide](https://www.mcg.org.au/about/stadium-operations/light-towers) and [Aerometrex aerial photo](https://www.flickr.com/photos/aerometrex/6421335383/sizes/) informed the architecture.

This independent visualisation uses estimated geometry. Views and seat numbers are indicative. Prices, availability and exchange rates are sample data. For actual tickets and seating information use the MCG website.

## Publishing

GitHub Pages serves the root of the separate `gh-pages` branch. The source is on `main`. To publish changes, build the project, copy the contents of `dist` into a checkout of `gh-pages` with its `.nojekyll` file intact, then commit and push that branch. A push to `main` alone does not update the site.
