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
