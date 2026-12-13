# Juniper Lane

Open **index.html** from the Git checkout or the standalone **Juniper Lane.html** download in Chrome or Edge with graphics acceleration enabled. The HTML contains the complete game and works offline. You can copy just that file to another computer. Headphones help you locate the radio, stove and wind chimes.

Choose **Begin walk**. Follow the lit garland to the red door at number 17. There is no timer. You can stay by the window as long as you like or return to the street.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Walk or sidestep | W A S D |
| Walk briskly | Hold Shift while moving |
| Look | Mouse or arrow keys. Drag if the browser releases the mouse. |
| Use the object in front of you | E, Space or left click |
| Pack a snowball outdoors | Hold Q or the right mouse button, then release to throw |
| Draw on the frosted front window | Hold Q or the right mouse button while looking around |
| Sip cocoa | F |
| Hide or restore hints | H |
| Mute or restore sound | M |
| Pause and change settings | Escape or P |

On touchscreens, use the left stick to move, drag on the right to look and tap a prompt to interact. Hold the snowflake button outdoors and release to throw. At the frosted pane, drag from **Trace** to draw. The top-right pause button opens settings. Landscape orientation gives you more room.

## On the street

Try a short throw into the nearest drift, then hold for a second to reach the trees. Snow shaken from the boughs will fall through the lamplight. Walk over the ruts and into the deep snow at the edge of the road to hear the surface change. Turn around at the door to see the first traces of slush on the porch.

## Making cocoa

1. Approach the red kettle on the back counter. Use it once to heat the water.
2. When the water is ready, use the kettle again to pour. Pick up the filled mug.
3. Face the large window overlooking the street. You can draw in the condensation before wiping the glass. Wipe it, then choose **Watch the snow**. Move or interact to step away.
4. You can set the mug down at the counter and make another drink. Try the radio, mailbox, porch bell and stove along the way.

## Graphics and saved tracks

Cinematic uses multisampling, reflections and the highest resolution. Balanced lowers the pixel budget. Performance also skips the extra reflection views. In settings, try Light, Steady or Flurry snowfall. You can also switch the northern lights and camera sway on or off and adjust look sensitivity. HDR display appears when the browser reports a high dynamic range display and WebGPU is available.

Outdoor bootprints and snowball dents are saved to local browser storage when available. Slushy marks on the floor fade as they dry. Frost drawings last for the current visit. Choose **Clear footprints** in the pause menu to start fresh. Browser profile, private browsing and file location can affect storage. A new visit starts you on the street again.

## Source and rebuild

The editable game is in `src`. The page template is assembled by `build.mjs`. Run `node build.mjs` in this folder with a recent Node.js release after editing. The default build writes `index.html` at the repository root for static hosting. Run `node build.mjs --portable` to write the same game as `Juniper Lane.html` for sharing. The build embeds the five PNG textures in `assets`, the sound banks and loops in `audio`, and the Three.js modules in `vendor`. No package installation is needed.

See [PROGRESS.md](PROGRESS.md) for the scene layout, rendering decisions, validation history and remaining hardware checks. [Texture prompts](assets/PROMPTS.md), [recording sources and edits](audio/CREDITS.md) and the [Three.js license](vendor/THREE-LICENSE.txt) are included.
