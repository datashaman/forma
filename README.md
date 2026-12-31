# Forma

Forma is a collection of 76 real-time WebGL 2 animations. Nine specimens let you examine individual forms from different angles. Seven living fields fill the screen with shifting surfaces, fibres and tunnels. Five atmospheres explore curtains of light in Aurora, clouds of gas and dust in Nebula, sunlight on a rippled seabed in Caustics, curling smoke in Incense, and the solar corona in Eclipse. Impossible Architecture takes you beneath branching ivory arches in Cathedral and through a succession of mechanical irises in Vault. Gravity turns sideways in Escher, seven luminous planets orbit in Orrery, and each room in Infinity opens onto a smaller copy of itself. Mathematical Hypnosis explores pendulum drawings in Harmonograph, interference in Moiré, standing waves in Chladni, golden-angle spirals in Phyllotaxis and synchronized motion in Pendulum. Elemental fills the frame with molten rock in Magma, liquid metal in Mercury, shifting ice in Glacier, glowing coals in Ember, a whirlpool in Vortex and electrical arcs in Plasma.

**Worlds within worlds** adds six journeys through nested spaces. Pass through translucent membranes in Aperture, drift between corals in Reef, follow nerve impulses in Synapse, explore a crystal cavern in Geode, dive through nested flowers in Bloom and travel between cells and galaxies in Continuum.

**Alien intelligence** explores how creatures respond to you. Catch the gaze of Iris, gather birds in Murmuration, seed new strands in Colony, draw a path for Mimic to echo, trade colour signals with Oracle or set off waves in Hive.

**Liquid light** explores colour and refraction. Reveal flashes beneath Opal, bend the spectrum in Prism, raise crystal terraces in Bismuth, burst soap membranes in Film, focus glass lenses in Lenticular and draw luminous trails in Afterglow.

**Impossible landscapes** takes you past stone pillars in Monolith, floating islands in Archipelago, a moonlit metallic ocean in Tidal and opposing mountain ranges in Inversion. Drift among glowing flowers in Garden or follow a river overhead in Horizon.

**Living textiles** explores fabric in motion. Lift the sheets in Silk, brush the fibres in Velvet, unravel rosettes in Lace, close a seam in Suture, part feathers in Plume and press against the hidden forms in Shroud. Velvet remembers the direction of your strokes until the canvas is resized or the scene is reloaded.

**Datamoshing** uses WebGL feedback to move blocks of the previous frame through a newly rendered image. Touch Slipstream to reverse the neon trails, Lacuna to lift strips of sunset or Palimpsest to unwind a luminous spiral. These are real-time simulations of video compression artefacts. They run locally without video files or camera access.

**Memory corruption** adds six scenes. Ghost Signal alternates between arches and a mountain skyline. Entropy scatters and restores a gold rosette. Timefall offsets the clock in falling columns. Parasite spreads through a cellular field. Feedback folds earlier frames into a shrinking tunnel. Touch Amnesia to reveal a second image under the first.

![Nautilus, an iridescent spiral with five ribbed arms](previews/nautilus.webp)

## Explore the collection

Download and extract the repository or clone it with Git. Open `index.html` in a browser with WebGL 2 enabled. Everything runs locally, with no build step or server. Each scene also opens directly from its own HTML file. Keep the JavaScript files beside the scene files. All scenes use `touch.js` for touch interactions. The journeys, Alien intelligence, Liquid light, Impossible landscapes, Living textiles, Datamoshing and Memory corruption scenes share `journey.js`. Datamoshing uses `mosh.js` for frame history. The landscapes also use `landscape.js`, and Reef and Synapse use `branches.js`.

## Install and use offline

Open [Forma](https://datashaman.github.io/forma/) online. Choose Install Forma when offered, or use the browser’s Add to Home Screen option. On iPad, use Safari’s Share menu. Open the installed app online once and wait for “All scenes available offline” below the featured scene. The browser can reclaim this storage, so check the message again before going offline.

During playback, controls disappear after a few seconds. Tap or move the mouse to reveal them. The back arrow in a standalone scene opens the library. Journeys request a screen wake lock while playing in the foreground and release it on pause or completion. Device power settings can override this.

When publishing changes, bump the cache version in `sw.js` and keep its scene and asset lists in sync. Close all open Forma windows and reopen to activate a waiting update.

## Journeys

Open [Journeys](https://datashaman.github.io/forma/journeys) from the library. Open Presets and choose Deep Water, Reverie, Stillness, Hypnosis, Alien Garden or Descent. Each journey cycles through six scenes with ten-second visual and audio crossfades. Select 5, 15, 30 or 60 minutes, or Endless. Timed journeys dim to black and silence over the final 15 seconds. Tap the black screen to return to the picker.

Choose Datamosh under Transition to carry strips of the outgoing image into the next scene. Forma remembers this choice locally. Dissolve is the default and remains in use with reduced motion or when frame capture is unavailable. Both transitions use the same audio crossfade.

Tap the scene or move the mouse to reveal the controls. Space pauses both layers, Right Arrow starts the next transition, M toggles sound, F toggles fullscreen where available and Escape ends the journey. Switching tabs pauses the timer. With reduced motion enabled, choosing Begin journey starts playback explicitly and touch effects stay off.

### Generated journeys

Select Drift, Dream, Focus, Wonder or Sleep under Moods. Use New mix to refresh the preview. Forma builds a fresh sequence on your device using each scene’s colour, brightness, movement, detail, musical pitch and note spacing. Timed journeys up to 30 minutes use each scene at most once. Longer journeys and Endless avoid the last ten scenes, including across newly generated sequences.

Drift favours flowing movement, Dream builds toward luminous colours, Focus explores geometric rhythms and Wonder moves between living forms. Each builds gently and eases back. Sleep progressively dims the screen, quiets the mix and slows the animation. Endless Sleep settles after 30 minutes and stays subdued. Other endless moods repeat a 20-minute arc with new scenes. Motion and note density scale relative to your chosen settings without replacing them.

## Favourites and custom journeys

Tap a heart in the library to save a scene. Choose Favourites to filter the library, or Shuffle favourites to mix two or more saved scenes in an endless journey. Each scene plays for two minutes and every favourite appears before the order is shuffled again.

Under My journeys, choose New journey and name your sequence. Add scenes from any collection, including repeats. Drag the handles or use the arrows to reorder them. Each scene lasts 30 to 300 seconds, including the transition to the next scene. Choose a 3, 5, 10 or 20 second crossfade for the journey. Save it, then play once or loop endlessly. Reopen saved sequences from the same tab.

Favourites and journeys stay in this browser’s local storage. Clearing site data removes them. An installed app may have separate storage from the browser.

## Motion and sound

Open the sliders beside the speaker during playback. Choose Still (0.05×), Dream (0.5×), Natural (1×) or Vivid (1.5×), or tune the five controls independently. Natural restores the original settings. Changes apply across scenes and journeys and are saved in this browser when storage is available.

Speed changes visual motion without changing the journey timer or gesture timing. Touch intensity adjusts the visual response. In Generative mode, Musical density sets how often new notes emerge, with zero stopping automatic notes. Atmosphere blends from individual notes to sustained tones. Interaction volume adjusts interaction sounds separately from the master volume.

## Sound

Each of the 76 scenes has an original two-minute score. The four parts were recorded with Arturia Audio Units, including Pigments, DX7 V, CS-80 V4, Jup-8 V4, Solina V2, Stage-73 V2, SQ80 V and MiniFreak V. Playback needs no plug-ins. Tap the speaker to hear it. Music fades in once, loops continuously and crossfades between journey scenes. The browser loads tracks on demand (about 2 MB each) and caches them for offline listening where storage permits. If a track is unavailable, Forma plays its generative soundscape.

Choose a soundtrack under **Motion and sound** beside the speaker.

- **Original** plays the studio mix and is the default.
- **[Living score](LIVING-SCORES.md)** lets the scene play part of its own two-minute score. Try a pendulum bob, brush a curtain in Aurora, or draw a path in Mimic. Choose **Live instruments only** to isolate the parts driven by the scene. The live parts work without a network connection. Recorded accompaniment loads on demand over HTTP.
- **Evolving** mixes four synchronised stereo layers (about 5 MB per scene). They rise and recede independently over a 10–20 minute arc. The ground plays alone at intervals, and the other parts soften while you play. The notes still follow the same two-minute score. If the layers are unavailable Forma tries Original.
- **Generative** synthesises a live soundscape on your device.

With stereo headphones, try **Spatial audio** in the same panel. **Off** keeps the stereo mix as recorded. **Subtle** adds gentle movement and **Immersive** gives sounds more room to move around you. Both use the browser’s HRTF panning for the upper frequencies and centre the bass. The score and touch instruments move separately in each scene.

Choose **Instruments** with Original or Evolving to place each recorded part separately in headphones. The ground stays centred. In [Nautilus](https://datashaman.github.io/forma/nautilus), Pearl orbits you, Chambers plays from above and Bubbles passes close by. In Cathedral, the bells sound high in a larger room. Switching between Immersive and Instruments keeps your place in the score.

Instruments works in scenes and journeys. It downloads four separate mono instrument recordings per scene on demand and caches them where possible. Generative and Living score use Immersive while selected and restores Instruments when you return to a recorded score.

Optional **Binaural tones** add two quiet tones tuned to the scene, one per ear. Use stereo headphones and adjust the frequency difference and level to taste. They start off by default.

For the recorded scores, use the hosted app or serve the project over HTTP. Evolving needs the hosted app or a local HTTP server for its first download. Opening HTML directly from disk uses local listening room packages if present and otherwise uses generative sound. In Living score, opening from disk plays just the live parts with synthesized attacks.

Click or tap higher or lower to change pitch, move across the screen to change stereo position, or hold to sustain the response. Velvet, Mimic and Afterglow also respond to strokes.

Sound starts off. Tap the speaker or press M to toggle it and use the slider to adjust the volume. The browser remembers these settings where local storage is available. Some browsers require a gesture to resume sound when entering another scene. Pausing or hiding the scene silences it.

## Controls

| Input | Action |
| --- | --- |
| Click, tap or hold | Each scene reacts differently. Draw arcs to the contact point in Plasma, melt crust in Magma or scatter grains in Chladni. Release to let the effect fade. Disabled while paused or with reduced motion. |
| Space | Pause or resume |
| F | Toggle fullscreen |
| B | Toggle the background in supported scenes |
| Drag | Rotate specimens, Orrery, Harmonograph, Chladni, Phyllotaxis and Pendulum, look around in Abyss, Cathedral, Vault, Escher and Infinity, steer through Worlds within worlds, draw in Mimic and Afterglow, brush Velvet, or pan across other scenes |
| Browser Back | Return to the gallery after opening a scene |

If your system prefers reduced motion, animations start paused. Press Space to play.
