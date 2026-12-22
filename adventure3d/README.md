# Светот на Биби — 3D Adventure

A self-contained, Macedonian-language Three.js adventure with seven explorable worlds, 22 selectable procedural character interpretations, an orbit gallery, local progress, picture collectibles and letter quizzes.

## Run

Use Node.js 24 and npm.

```sh
npm ci
npm test
npm run dev
```

Open the local URL printed by Vite. To create an offline, single-file game:

```sh
npm run build
```

Open `dist/Bibi_Storybook_Adventure.html` in a WebGL-capable browser. The regular static build is also in `dist/`. Serve that directory for a hosted preview. The existing game in the repository root remains unchanged.

## Play

- WASD or arrow keys move, Shift runs, Space jumps.
- E interacts with nearby pickups, characters and the portal. Click or tap the scene to interact when close.
- Drag the scene or use Q/R to turn the camera. M toggles sound.
- Touch controls provide a joystick, jump and interaction buttons.
- Use the top menu to travel, rotate character previews, choose a character, open the album or adjust sound.
- Each world has five letters, three picture objects and a character quiz. Completing them unlocks a sticker. Progress is stored in the browser when storage is available.

## Characters and worlds

The roster and world definitions live in `src/rules.ts`. Articulated procedural models are in `src/models.ts`, picture objects in `src/tokens.ts`, and landmarks in `src/world.ts` and `src/scenery.ts`. The seven worlds are the forest, garage, Zaz, dinosaur oasis, Lake Ohrid, mine and snow town.

These are independently modeled interpretations. The linked episode's public title and educational theme were verified, but direct video playback was unavailable during this work. Exact character likeness, costumes and locations still need review against authorized reference frames. Obtain the relevant rights before public distribution of branded material.

## Custom GLB characters

Serve an authorized GLB from the same origin or a CORS-enabled URL. In the browser console, after loading the game:

```js
await window.loadCharacterModel('bibi', './models/bibi.glb');
```

Use any ID from `heroNames` in `src/rules.ts`. Models are scaled to the character height and cloned for display. Optional animation clips named Idle, Stand, Walk or Run are used when present. The override lasts for the current page session. To ship a model by default, register its URL during initialization and include the authorized asset in the deployment.

## Quality checks

```sh
npm test
npm run build
CHROMIUM_PATH=/path/to/chromium npm run test:browser
npm audit
```

The browser smoke test runs against the built offline file and covers the portal, movement, collection, quiz, gallery, map travel, album, sound, persistence, responsive layouts and touch emulation. It requires a Chromium executable with WebGL support. Software rendering can take a minute or more. The bundle-size warning is expected for the single-file Three.js build. Physical mobile devices and production hosting still require separate testing.

## Reference

- [Научи ја буквата Ж со Биби и Боби](https://www.youtube.com/watch?v=siBGbVZa7UM&list=PL2QTH2_LgFvYQWRwKs5U_P_mchZFnlFI7)
- [Interview with the creators](https://portret.digital/razgovor-so-produczentite-na-svetot-na-bibi-makedonska-edukativna-platforma-so-svetski-kvalitet/)

This is an unofficial prototype. No episode footage, official models, music or voice recordings are bundled.

## HQ asset export

The game renders the models directly from the character and scenery builders. To export matching glTF 2.0 binaries, use Node 24 with an installed Chromium browser.

```sh
CHROMIUM_PATH=/path/to/chromium node scripts/export.mjs Characters Worlds
```

The exporter writes 22 animated characters and seven landscape scenes into exports/. Each character uses articulated transform nodes with Idle, Walk and Wave clips. These are rigid parts, without a skinned skeleton. World exports omit NPCs, quest pickups, sky, lights, game logic and camera. Use the running game for those. Scene viewers should support EXT_mesh_gpu_instancing to display grass. In Blender, use File → Import → glTF 2.0.

## Research notes

- The [series catalogue](https://svetotnabibi.mk/images/uploaded/Novogodishen-katalog-2025.pdf#page=26) identifies characters including Bibi, Bobi, Zazi, Zina, Zhizhi, Daro, R1 and Fi. The catalogue also lists additional figures beyond the current playable roster.
- The [publisher's earlier catalogue](https://svetotnabibi.mk/images/uploaded/katalog-fev-2021.pdf#page=6) identifies Planet Zaz.
- The [North Macedonia Film Agency catalogue](https://filmfund.gov.mk/wp-content/uploads/2023/05/Katalog_MK_Films_2022-23.pdf#page=96) documents the lake adventure. The [picture-book synopsis](https://lococroco.mk/produkt/1330999) identifies Ohrid.
- Layouts, accessories and color decisions are adaptations of the supplied game. These sources establish names and themes, without providing measured maps or production models.

## Character and world previews

The gallery, player badge, map and sticker album use WebP previews rendered from the game's geometry. After changing characters or scenery, run `CHROMIUM_PATH=/path/to/chromium node scripts/portraits.mjs` before building. The generated module is checked in for offline builds.

The visual pass used the [channel artwork and video covers](https://www.youtube.com/@SvetotnaBibi) as a palette and composition reference. Episode playback was unavailable. All geometry and artwork in this pass were developed from the supplied game.
