# Bibi & Bobi Adventure World

A browser-based, illustrated exploration demo inspired by the Macedonian cartoon. Three selectable companions explore Sunny Meadow, Crystal Lake and Snowmanville, collecting five story stars per world.

## Play locally

Requires Node.js 20 or later. No package installation is required.

```sh
npm test
npm run build
npm run dev
```

Open http://localhost:3000. Move with WASD or arrow keys, or click/tap an open spot. Select a companion or destination below the map. Progress is stored in the browser's local storage. Restart world clears that world's stars.

## Cloudflare

The build produces a self-contained Worker at `dist/worker.mjs` and a standalone page at `dist/index.html`. Build first, then deploy using Wrangler in an authenticated Cloudflare account:

```sh
npm run build
npx wrangler deploy
```

The configuration uses the workers.dev route. No server-side database or secrets are required. CI runs unit tests and checks the Worker syntax.

## Structure

- `core.js` holds world geometry, collision, movement and save validation.
- `game.js` renders the original canvas illustrations and handles input.
- `core.test.js` covers movement, saves, collectibles and map reachability.
- `build.mjs` creates the self-contained deployment.
- `server.mjs` serves the development files.

## Creative scope

The environments are playable interpretations of story themes, including the lake and snowy village. They are not surveyed reproductions of individual animation frames. Character and scenery drawings are original demo illustrations. Obtain permission from the relevant rights holders before distributing a commercial adaptation or using official artwork, audio or branding.

Research references

- [Official World of Bibi channel](https://www.youtube.com/@SvetotnaBibi)
- [North Macedonia Film Agency film catalogue](https://filmfund.gov.mk/wp-content/uploads/2023/05/Katalog_MK_Films_2022-23.pdf#page=96)
- [Bibi and Bobi in Snowmanville](https://www.youtube.com/watch?v=s2F2t70NBNY)
