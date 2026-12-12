# Juniper Lane

Open **Juniper Lane.html** in Chrome or Edge with graphics acceleration enabled. The HTML contains the complete game and works offline. You can copy just that file to another computer. Headphones help you locate the radio, stove and wind chimes.

Choose **Begin walk**. Follow the lit garland to the red door at number 17. There is no timer. You can stay by the window as long as you like or return to the street.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Walk or sidestep | W A S D |
| Walk briskly | Hold Shift while moving |
| Look | Mouse or arrow keys. Drag if the browser releases the mouse. |
| Use the object in front of you | E, Space or left click |
| Sip | F |
| Hide or restore hints | H |
| Mute or restore sound | M |
| Pause and change settings | Escape or P |

On touchscreens, use the left stick to move, drag on the right to look and tap a prompt to interact. The top-right pause button opens settings. Landscape orientation gives you more room.

## Making cocoa

1. Approach the red kettle on the back counter. Use it once to heat the water.
2. When the water is ready, use the kettle again to pour. Pick up the filled mug.
3. Face the large window overlooking the street. Wipe the glass, then choose **Watch the snow**. Move or interact to step away.
4. You can set the mug down at the counter and make another drink. Try the radio, mailbox, porch bell and stove along the way.

## Graphics and saved tracks

Cinematic uses multisampling, reflections and the highest resolution. Balanced lowers the pixel budget. Performance also skips the extra reflection views. The settings panel has a camera sway toggle and look sensitivity slider. HDR display appears when the browser reports a high dynamic range display and WebGPU is available.

Bootprints are saved to local browser storage when available. Choose **Clear footprints** in the pause menu to start fresh. Browser profile, private browsing and file location can affect storage. A new visit starts you on the street again.

## Source and rebuild

The editable game is in `src`. The page template is assembled by `build.mjs`. Run `node build.mjs` in this folder with a recent Node.js release after editing. The build embeds the five PNG textures in `assets` and the local Three.js modules in `vendor`. No package installation is needed.

See [PROGRESS.md](PROGRESS.md) for the scene layout, rendering decisions, validation history and remaining hardware checks. [Texture prompts](assets/PROMPTS.md) and the [Three.js license](vendor/THREE-LICENSE.txt) are included.
