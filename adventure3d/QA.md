# Debug and QA

## Automated checks

- TypeScript compilation and Vite production build.
- Node rules tests cover save validation, duplicate collection, seven world quests, sticker rewards, movement bounds and frame-step limits.
- Chromium smoke test covers actual walking through the portal, collecting a letter, an NPC quiz, character selection, map travel, album, sound, persistence, 360/768/1280/1920 px HUD layouts and touch emulation.
- Browser console is monitored for errors and warnings during the smoke test.
- Dependency audit is run with `npm audit`.

## Fixes

- Batched static geometry and rigid parts of articulated characters to reduce draw calls.
- Added resource disposal on world swaps and gallery close.
- Replaced abstract pickup gems with visible Cyrillic letters and distinct picture models.
- Added WebGL fallback, capped pixel ratio, camera collision and bounded frame steps.
- Fixed input being cleared after a dialog had already closed.
- Added localized controls, touch interaction, audio mute and save validation.

## Known limits

- Procedural character likeness and scenery are interpretations. The YouTube page was identified, but direct video playback could not be inspected.
- Browser testing uses Chromium with software WebGL and touch emulation. Real phone GPU performance and other browsers remain unverified.
- GLB replacement is session-local and needs authorized assets with a compatible orientation and optional named animation clips.
- No production deployment or rights-holder approval is included.

## HQ revision

The static reachability check uses a quarter-unit grid, including the starting positions of the NPCs as obstacles. Run it with CHROMIUM_PATH set to a Chromium executable and the command below.

```sh
node scripts/paths.mjs
```

All 88 interaction targets were reachable in the initial layout, including 56 pickups, 25 NPC placements and seven portals. This test checks starting positions, not every frame of NPC movement. The ninth invalid pickup was removed. All 29 GLB exports passed the Khronos glTF Validator with zero errors and warnings. Each character has three animation clips.
