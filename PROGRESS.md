# Juniper Lane

The latest verified build and resume notes are at the end of this log. Earlier checkpoints describe the project at that stage.

## Design and handoff • 12 December 2026

An original first-person winter vignette. A single street leads home to number 17. Light, texture and sound should reward stopping anywhere. The loop is a winter walk, returning home, heating cocoa, then watching the snow.

### Chosen architecture

- One continuous scene. Metres, Y up, the street extends up and down Z. Number 17 has its origin at (9, 0, 0) facing west, with its own local coordinates. Its door opens at world (9, 1.3, 2.25). Snow in the road is near y=0, yards +0.12 m, floor +0.22 m.
- Self-contained desktop HTML built from ES modules. Local MIT Three.js r180 supplies WebGL 2 primitives. No game template, remote runtime or pre-existing game assets. Geometry, surface maps, lighting, shaders, sound design, movement and interactions are authored for this project. Revision 2 incorporates edited CC0 audio recordings with a source list in audio/CREDITS.md.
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

**First release** — [Juniper Lane.html](Juniper%20Lane.html), 16,094,521 bytes, SHA-256 `4BF74E21FC86A4448C778BDAE930F7E87C9BC821AECA9F2039A1EA5D2F28725F`. All required resources, the runtime and the Three.js license are embedded. See [README.md](README.md) for launch and controls. The [Stills](Stills/) folder contains six unretouched 1920 × 1080 browser screenshots with the interface hidden.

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

### Revision 2 • light, movement and sound

The existing Git checkout matches the tested release byte for byte. This revision targets the player's feedback on footsteps, flat light and the reversed cup tilt. Preserve the continuous home and street layout, original controls, browser storage key and standalone file. Develop and verify in the working copy, then sync the validated project files into the Git checkout after checking hashes there.

- In progress — recorded Foley for varied surfaces and a closer mix, interactive powder and tossed snow, more detailed fireplace and fabrics, brighter ice and window reflections, evolving sky and stronger contrast between warm and cold light.
- Validate footfall timing, impacts, drinking at multiple points in the animation, handheld and keyboard play, offline loading and HDR fallback. Compare identical camera positions to the earlier stills. Update the release checks at the end of this log.

### Revision 2 • integration checkpoint, 13 December 2026

- The sky now uses time-varying bands of auroral emission, fine stars and a rare shooting star. The pause menu can switch the aurora off. The road combines seeded ice masks, changing snow cover, distorted scene reflections and stretched warm speculars. Snow holds displaced, shaded prints and ball dents. The local storage key stays compatible with earlier walks.
- The player's step phase now drives the stride, alternating track positions, surface selection, powder bursts and sound together. Hold Q or right mouse and release outdoors to pack and throw. A touch button shares the same controls. The collision system in powder.js checks the flight path against scene geometry, and trees shed powder when struck.
- Audio uses embedded field recordings. Tested one walk in Chrome against the previous synthesized mix and requested a lower wind level and less bass in the shoe transients. See audio/CREDITS.md for sources.
- The mug rises to the player's lips and pivots with positive local X. The cocoa counter-rotates, and its height falls through the sip. At number 17 the stove, fire, candles, textiles and cupboards have new details. Varnish uses a separate reflected view with oblique clipping and filtered highlights.
- Checked the front door, kettle, window, tracks across reload, both snowball input methods and tree hits in Chrome. Fixed a GLSL reserved identifier in the ice field and clamped interpolated stove UVs after a negative square root produced black bloom blocks at the edges of the fire. Rechecked the reading chair and exterior from the offending angles.
- Remaining work includes lighting and weather polish, the final sound comparison, offline playthroughs after the rebuild, touch and HDR checks, fresh stills and a hash-checked copy to the Git checkout.

### Revision 2 • detail pass and verification

- Completed two listening passes against the original walk in Chrome, then recorded a trip from the street to the kitchen with the game audio routed to a test buffer. Reduced low-end pressure in powder impacts and wooden steps, lowered wind by 15 percent, rebalanced the warmth of the hearth and softened the quieter shoe impacts on the rug. Kettle steam and water are now layered recordings. The portable file embeds 44 randomized footstep takes, household cues and two ambience loops, with provenance in [audio/CREDITS.md](audio/CREDITS.md).
- Steps transfer slush to the porch and floorboards, where damp soles fade over 34 seconds. The settings panel offers Light, Steady and Flurry snowfall. Its intensity drives the flakes, low powder drift and long-term settling. Trunk lights follow the exact tree centerlines and the strings sag between trees. A cached point-light shadow cube anchors the furniture to the floor.
- Holding Q or right mouse while facing the inside of the front window draws a mark in the frost before the player wipes it. Touch has its own Trace control. The shader samples a mask in world coordinates so marks stay on the pane. Tested a heart through camera movement and a touchscreen stroke. Two full sips brought the fill from 1.00 to 0.64. Putting the mug back reset the liquid pose and restored Heat water.
- Full input-only route reached the seated ending, made 16 tracks, muted to measured silence and paused with Escape. Headless Chrome with touch emulation passed walking, door activation, throwing and tracing. A 1920 × 1080 offline run traversed the normal launch and review capture with no page errors, network requests or warnings. Extended-tone-mapping output was forced on for a renderer test on an SDR system. Physical HDR remains unverified.
- Final work in progress — the pour now has a grip on the kettle handle. Validate the quilted sleeve and the timing from multiple positions before the final capture and repository copy.

### Revision 2 • release, 13 December 2026

The release contains 21,154,962 bytes. SHA-256 is `11F984B49D79525CDD46721421BD2DD90F4421ED78A3FB405D4947054BCF20B3`. The Git checkout was renamed to **index.html** between sessions. The previous contents matched the earlier release after normalizing line endings. Retain that entry name when rebuilding for static hosting. The portable copy **Juniper Lane.html** has identical content.

- From the checkout run `node build.mjs` for the site, or `node build.mjs --portable` for the standalone filename. No package installation is needed. The two commands were independently run and compared. The static root was tested on a loopback HTTP server. Reload restored five prints and two dents without an external dependency. There was no remote deployment.
- The final pour uses a knitted grip attached to the kettle's handle. The sewn sleeve bends between wrist and shoulder. Compared the lift, stream, return and resting kettle from three positions. The [nine stills](Stills/) are unretouched 1920 × 1080 captures from the HTML running offline in Chrome. The test completed the cocoa and window sequence with no browser warnings or errors.
- The keyboard test formerly pressed E on a fixed timer. One run pressed it before the mug was ready. The test now waits for the full state and checks that the mug is in hand. In the game use the **Take the mug** prompt. A separate interaction test covered mailbox, radio, repeated sips, set-down, low graphics and persisted tracks.
- For further changes, edit the ES modules and page template in src and rebuild. Review mode remains available by appending `#review` to the URL. In the original development workspace, work/release.cjs captures the stills, work/powder.cjs exercises throwing and the tree shower, work/listen.cjs records Web Audio output, work/route.cjs samples sip poses, and work/site-check.cjs accepts a directory containing the generated index. The test tools are separate from the distributable game. No more implementation steps are pending for this revision.
- Remaining hardware checks include physical HDR, speakers, non-Chromium engines and actual phones. The most expensive settings render additional reflected views and multisampled lighting. Use Balanced or Performance on slower devices. The lighting combines local illumination, screen-space bounce, filtered scene reflections and baked material detail. The frost mask and drying marks reset on reload. Persistent outdoor tracks require browser storage.
