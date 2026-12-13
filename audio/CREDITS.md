# Juniper Lane sound credits

The Freesound pages below each list [Creative Commons Zero 1.0](https://creativecommons.org/publicdomain/zero/1.0/) for the recording. Their CC0 dedication permits modification and redistribution, including commercial use. The source links and credits are here to recognize the recordists and make the edits traceable.

These edits use the high-quality MP3 previews linked by Freesound. The game embeds the finished banks and loops. No audio is fetched from Freesound during play. The radio waltz, synthesized piano, radio noise, bell tones and room impulse are generated in the game.

## tracks.wav

Each of the 44 contacts occupies a 625 ms slot in a 32 kHz, 16-bit mono PCM file. The recordings were isolated, band-limited, equalized, faded, level-matched and softly limited. Additional low-frequency control reduces rumble in powder and resonances on wood. The game varies the balance, timing and pitch of independently shuffled layers according to speed, surface and snow depth.

| Slots, starting at zero | Source | Edit |
| --- | --- | --- |
| 0–15 | [Footsteps Snow 1 - Walk](https://freesound.org/people/Vrymaa/sounds/773736/) by Vrymaa | Sixteen fuller contacts supply snow compression, packing and the low body of impacts. |
| 16–27 | [Footsteps on snow (clean)](https://freesound.org/people/xkeril/sounds/611277/) by xkeril | Twelve shorter boot crunches emphasize crust and the thin cover on icy paths. Some play quietly with a throw, glass wipe or porch step. |
| 28–35 | [wood_15a_darkshoes_walk.wav](https://freesound.org/people/sturmankin/sounds/273372/) by sturmankin | Eight shoe impacts supply the heel sound on wood. |
| 36–43 | [Footsteps on a wooden floor.wav](https://freesound.org/people/doctorphil/sounds/536770/) by doctorphil | Eight shoe contacts add floor resonance and the brighter porch-board sound. |

## house.wav

This 32 kHz, 16-bit mono PCM bank uses trimmed excerpts with separate high- and low-frequency cuts, level matching, fades and soft limiting. The offsets below correspond to the playback cues in `src/sound.js`.

| Seconds in bank | Source | Edit |
| --- | --- | --- |
| 0–2.5 | [Wooden-Door-opening+closing_mono.wav](https://freesound.org/people/hannagreen/sounds/256214/) by hannagreen | Latch and door closure separated for the two door animations. |
| 2.5–3 and 3.5–9.75 | [Making Tea](https://freesound.org/people/naturenotesuk/sounds/551524/) by naturenotesuk | A kitchen transient serves as a switch sound. Layered heating, simmering and boiling excerpts follow the heat timer. A short water sound adds detail to the pour. |
| 3–3.5 | [Ceramic_Mug_Cup.wav](https://freesound.org/people/Jamitch2/sounds/344704/) by Jamitch2 | One cup contact, trimmed and softened for the wooden counter. |
| 8–9.75 | [pouring boiling water into large cup 1](https://freesound.org/people/FOSSarts/sounds/740116/) by FOSSarts | Equalized and layered with the water from Making Tea, then played slightly faster to follow the visible stream. |
| 9.75–10.5 | [Drink Sip and Swallow](https://freesound.org/people/OwlStorm/sounds/320139/) by Ashe Kirk / Owlish Media (OwlStorm) | A short sip and quieter swallow timed to the raised rim. |
| 10.5–11.75 | [Exhale_10115a.wav](https://freesound.org/people/otherthings/sounds/65619/) by otherthings | Short, gently filtered exhalation with variable pitch. |
| 11.75–13.25 | [Mailbox Open-Close](https://freesound.org/people/Filmscore/sounds/828778/) by Filmscore | Open and close sounds split and trimmed to the lid movement. |
| 13.25–14 | [sfx_snowball_hit-03.wav](https://freesound.org/people/bajko/sounds/378058/) by bajko | Impact transient mixed with a lower snow layer at the landing point. |
| 14–18 | [Jacket Clothing movements](https://freesound.org/people/MainQND/sounds/837948/) by MainQND | Eight half-second fabric slots for walking, arm motion, throwing, sipping and window wiping. |

## Ambient loops

The loops use source excerpts resampled to 32 kHz, filtered, level-matched, softly limited and crossfaded across the loop boundary before MP3 encoding.

| File | Source | Edit |
| --- | --- | --- |
| wind.mp3 | [forest light wind through bare trees winter GREAT FOR FALLING SNOW.flac](https://freesound.org/people/kyles/sounds/637566/) by kyles | Stereo, 45.5 seconds with a 3.5-second equal-power crossfade. |
| hearth.mp3 | [Fireplace wood crackling](https://freesound.org/people/Sadiquecat/sounds/707262/) by Sadiquecat | Mono, 32.5 seconds with a 2.5-second equal-power crossfade. Placed at the fireplace in world space. |
