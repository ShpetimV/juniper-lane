# Juniper Lane

## Design and handoff • 12 December 2026

An original first-person winter vignette. A single street leads home to number 17. Light, texture and sound should reward stopping anywhere. The loop is a winter walk, returning home, heating cocoa, then watching the snow.

### Chosen architecture

- One continuous scene. Metres, Y up, the street extends up and down Z. Number 17 has its origin at (9, 0, 0) facing west, with its own local coordinates. Its door opens at world (9, 1.3, 2.25). Snow in the road is near y=0, yards +0.12 m, floor +0.22 m.
- Self-contained desktop HTML built from ES modules. Local MIT Three.js r180 supplies WebGL 2 primitives. No game template, remote runtime or pre-existing game assets. Geometry, surface maps, sound, lighting, shaders, movement and interactions are authored for this project.
- Work split across src/street.js (adjacent homes, lamps and utilities), src/home.js (number 17, fixtures and interior), src/sound.js (Web Audio), renderer, environment, game and UI. Static meshes batched by material. Dynamic items remain distinct.
- [Snow falling on a neighborhood street](https://www.photos-public-domain.com/2017/05/04/falling-snow-on-neighborhood-street-at-night/). Look for sizes of flakes against dark branches, perspective down a quiet street and a warm pool of light. No third party photography in the game. See assets/PROMPTS.md for original image requests.

### Art and validation targets

1. Legible silhouettes through depth layers of blue air. Periwinkle and rose in the sky, deep navy shadows. Warm pools should preserve detail in the whites.
2. Asymmetric foliage, delicate branches and wires. Accumulation must vary with wind and edges. Track compression, sparkling powder and wet icy glints should break up the ground.
3. View the house at porch scale, check the transition over its threshold, inspect the kettle at arm's length. The window should look into the same street and frame the falling flakes.
4. Verify play from a fresh local file in Chromium. Photograph the opening, street, snow tracks, porch, kitchen, and final window view. Revise from screenshots and record limitations.

### Checkpoint 1 • foundation

Created project and local rendering dependency. Defined layout, modules and acoustic events. Commissioned three original textures. Remaining work includes implementing and integrating the above systems, inspecting real browser captures and exercising interactions end to end. The latest checkpoint below supersedes earlier to-do lists.

### Checkpoint 2 • integration resumed

Verified local files against the initial plan. Five imagegen PNGs are present. The street module now includes the neighboring buildings, poles, cables and lamps. The house shell, frosted panes and kitchen are in place. sound.js contains positional ambience and original synthesized foley and music. core.js, snow.js and optics.js implement batching, footprints, snowfall, layered snow, planar reflections, screen-space bounce lighting, depth-limited volumetric scattering and multiscale glow. These effects still need inspection together. build.mjs bundles scripts and textures into Juniper Lane.html. Rebuild from the project root with `node build.mjs` once the main module and page are in place.

Next steps are to finish the interior, add the treeline and interactive props, connect the camera and controls, then test the offline build in Chrome. GPU check returned WebGL 2 with float buffers on an RTX 4070 SUPER.

### Checkpoint 3 • first browser pass

- The offline file builds and opens in Chrome. Corrected a GLSL naming collision in the road reflection shader. The initial full-quality scene used 301 draw calls across both exterior views and postprocessing at the starting camera.
- First 1320 × 768 review identified a background spruce intersecting the cabinets, pale ambient light and very fine flakes. Moved the background tree row, adjusted sky fill and haze, changed moon placement and added definition to snowfall. Review the next capture for any further collisions.
- src/garden.js owns the atmosphere, trees and yard. src/main.js creates the renderer, global and practical lights, and composes the modules. src/walk.js now implements movement, interactions, sound, touch input, pause options and the cocoa loop. src/vapor.js handles chimney smoke, breath and steam.
- For diagnostics, open the built HTML with #review appended to its URL. window.review.app.state reports movement and interactions. app.pose(x, z, horizontalRadians, pitchRadians) sets a reproducible camera. Normal play exports no diagnostics.
- Remaining tests include doorway clearance, the full drink sequence, print persistence, the cleared window view, performance and final image review.

### Checkpoint 4 • lighting, interactions and additional verification

- Chrome rendered the full gameplay sequence with no browser warnings. The test opened the mailbox and door, walked from the porch to the kitchen, heated water, poured, picked up the filled mug, played the radio, wiped the window and sipped. Confirmed saved prints across reloads, pause and graphics changes. Test camera positions were used between sections. A second input-only route is in progress.
- Review fixes include proper roof height for adjacent houses, removal of snow through floorboards, a projected shadow on the kitchen counter, a moving sweep through condensation and a separate clipped reflection pass on the front pane. The cup now has a patterned knit mitten. Snow depth slowly increases in exposed areas while tire marks soften.
- A WebGPU extended-range compositor is available on reported HDR displays. It uses an RGBA16F target and a logarithmic intermediate transfer from WebGL. Verified the compositor configuration in Chrome via a test override. The available display reported standard range, so physical HDR highlight reproduction needs hardware verification. Implementation references include the [Chrome HDR canvas example](https://developer.chrome.com/blog/new-in-webgpu-129) and [GPUCanvasContext configuration](https://developer.mozilla.org/en-US/docs/Web/API/GPUCanvasContext/configure).
- Emulated touch test covered 400 × 830 portrait and 830 × 400 landscape, movement, settings, pause and opening the entrance. This was a browser emulation on desktop hardware.
- The street-end pass revealed an abrupt horizon. Added snowbanks, dogwood, a split-rail boundary, lanterns and background trees. Added a clock and prints to the reading nook. Remaining work is to verify these changes and package the final build.

### Checkpoint 5 • playable release

**Current build** — [Juniper Lane.html](Juniper%20Lane.html), 16,094,521 bytes, SHA-256 `4BF74E21FC86A4448C778BDAE930F7E87C9BC821AECA9F2039A1EA5D2F28725F`. All required resources, the runtime and the Three.js license are embedded. See [README.md](README.md) for launch and controls. The [Stills](Stills/) folder contains six unretouched 1920 × 1080 browser screenshots with the interface hidden.

**Verification completed**

- Passed the entire route from the initial camera with key input alone after selecting Begin walk. Walked through the gate and doorway, heated the water, poured and carried the mug, cleared the glass and waited at the window. Reached the ending with sixteen footprints. The ending leaves the street open for further walks.
- Web Audio measurements during walking, boiling and watching the snow were nonzero. Mute reduced the measured output to zero. Escape opened the menu. The alternate test also covered the radio, mail, sipping, frame quality changes, resuming, and persistence after reload.
- Reviewed both ends of the road, the front and side windows, entry, reading nook, and kitchen. Smoothed the last snowbanks into the terrain and checked that the clock, doorway, kettle stream and reflection align.
- Passed the final release test in desktop Chrome at 1920 × 1080 with the browser network disabled, including startup, walking, clearing prints and resuming. The final screenshot run reached the window with no browser errors or warnings. All source JavaScript files passed syntax checks.

**Implementation limits and next checks**

- Real-time indirect light is estimated from visible depth and radiance, supplemented by sky and environment fill. Reflections use mirrored cameras on the glass and road. Particles and wind-weighted depth accumulation are separate systems. Roof and branch snow is modeled, and the exposed terrain slowly gathers fresh snow.
- The renderer uses high dynamic range internally when supported and defaults to tone-mapped output. Physical HDR reproduction, other browser engines, lower-end GPUs and real touchscreen hardware remain unverified. Performance mode omits the secondary reflection cameras.
- Only number 17 has a walkable interior. Footprint persistence depends on browser storage. Audio is synthesized locally. The audio tests measured signal levels and state changes, with no physical speaker or headphone calibration.
- To resume, run `node build.mjs` after source changes and reopen the HTML. In review mode, useful exterior, kitchen and window poses are `(-1.27, 12.05, .345, .102)`, `(13.36, 1.05, 1.92, -.31)` and `(11.07, -1.44, -1.65, -.025)`. Call `review.app.pose(...)` with one set at a time. Use H to hide prompts during captures. The optional Playwright checks used for this session remain in the workspace's work folder as play.cjs, route.cjs, display.cjs, touch.cjs and release.cjs. They expect the workspace as the working directory, Chrome and the Playwright module. No further build steps are pending.
