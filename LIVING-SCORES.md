# Living scores

Choose **Motion and sound → Soundtrack → Living score**, then turn on sound. Try **Live instruments only** to hear the scene without its recorded backing. This toggle keeps the score in place. Return to **Original** to compare with the studio mix.

## Four listening checks

| Scene | What to watch and hear |
| --- | --- |
| [Pendulum](pendulum.html) | Start at natural speed. A few crossings make wooden strikes. Fifteen bobs coincide at 42.5 seconds and all 29 at 95 seconds. Each group plays as a single accent. The motion part plays underneath. The separate bass part stays silent. Tap a bob or drag across several. |
| [Nautilus](nautilus.html) | Follow a contraction to about 70% of the way down an arm. Only selected arrivals sound. Rotate the shell, then tap an arm. The pitch belongs to the arm. |
| [Aurora](aurora.html) | Follow a bright fold on each curtain. The height opens its filter and its horizontal position places it in stereo. Sweep across a fold to bring its voice forward. Listen for the harmony to change every ten seconds. |
| [Mimic](mimic.html) | Draw a zigzag with three distinct pitches. The head revisits them on four passes. The last answer keeps the first two attacks. A new stroke interrupts the answers. Leave the scene alone to hear a quieter phrase at turns in the free swim. |

The two-minute musical form repeats. Motion continues through the seam, so Pendulum can reach its next alignment at a different point in the score. The Speed control moves the scene. The recordings stay at their original pitch and Mimic remembers the timing of your hand.

## How to change a score

Each scene has a score factory, selected by the canvas `data-score` value. Choose the relationship that drives its main voice. Other parts can combine the same operations.

| File | Scenes | Musical decision |
| --- | ---: | --- |
| [living-strike.js](living-strike.js) | 31 | Choose which arrivals make a sound, which share an accent and where to leave a rest. |
| [living-shape.js](living-shape.js) | 34 | Choose a visible quantity that can continuously change the level, pitch, tone or position of a sustained voice. |
| [living-recall.js](living-recall.js) | 11 | Choose what a gesture or returning image remembers and what each repetition loses. |

1. Start with one visible subject. Use an existing position, phase or crossing. For shader fields, sample a few representative points in the same coordinate system. Take the measurement before audio-driven colour changes to avoid a feedback loop.
2. Put the part in its factory. The returned `tick(s)` reads animation time `s.t`, unscaled time `s.time`, and the two-minute position `s.sec`. Compare consecutive phases for attacks. Give sustained voices stable keys. Use `gesture(e,s)` for immediate input, `reset()` for interrupted gestures and `dispose()` for any additional resources.
3. Use `api.note(step, options)` or `api.hold(key, step, options)`. Steps come from the scene's major or minor pentatonic touch scale. An explicit `hz` overrides pitch. Pan runs from −1 to 1. Set `touch` for sounds controlled by interaction volume. A named note group can be stopped with `api.cancel(group)`.
4. For state known only to the renderer, add a small `canvas.livingData()` snapshot. `canvas.livingHit(x,y)` can resolve a touched object. Send highlights back through `api.flash(ids,level)` and `canvas.livingFlash`. Keep state local to the scene instance even when the same scene appears twice.
5. Listen to a full pass with no touch. Check the opening phrase, development, rests and return. Add an existing recorded part only when it makes the phrase clearer. In [living.js](living.js), `arrangement` controls levels and stem selection. The live part replaces the recorded foreground. Ground is opt-in. Iris, Tidal and Murmuration keep their existing scene effects.

### Choosing the recorded part

Start with **Live instruments only**. Switch the recording back on and check whether the visible gesture still explains the most distinct attack. Listen through the rests too. In Pendulum, a continuous bass part obscured the silence between crossings. In Prism, the motion part added a low beat unrelated to the glass opening.

The four reference mixes have their own arrangements. Elsewhere the player uses one recording from the same scene, or the scene's own effects. A different stem keeps the same two-minute clock and one-second loop guards. Original and Evolving still use their existing recordings.

| Part | Scenes | What to listen for |
| --- | --- | --- |
| Ground (0) | Entropy, Reef | A quiet wash leaves the attack to the dissolving notes or the coral tips. |
| Voice (1) | Caustics, Colony, Parasite, Plasma, Plume, Suture, Timefall, Vortex | A softer reply or a contrasting register separates the recorded line from the live gesture. |
| Events (3) | Aperture, Cortex, Cytoplasm, Ferro, Garden, Möbius, Prism, Slipstream, Volvox | Short accents leave gaps for the live voice. |
| Scene effects | Iris, Murmuration, Tidal | The lid contact, passing wings and surf follow the scene. |
| Motion (2) | Other scenes | The accompaniment supports the live part without taking over its rhythm. |

In [living.js](living.js), `backing` selects a replacement stem and its linear gain. `motionDb` adjusts the default motion level. `liveDb` adjusts the live voices, including solo playback. [audio.js](audio.js) controls the continuous flock sound and individual flybys separately.

### Six useful integration cases

| Subject | Check |
| --- | --- |
| [Film](film.html) | A sustained collapse makes one attack. Bursting the membrane with a finger has priority. |
| [Geode](geode.html) | Sampled facets excite a glass sound. A camera turn changes the selected glint. |
| [Murmuration](murmuration.html) | Gathering the flock brings three pitches together. On release the voices separate. |
| [Iris](iris.html) | The sustained voice closes with the lid. The original lid sample should occur only once. |
| [Afterglow](afterglow.html) | Early notes decay with the painted trail. A fresh stroke replaces the old one. |
| [Timefall](timefall.html) | A delayed column recalls an earlier note. Touch pulls the affected material further back. |

### Remaining 66 scenes by shared behaviour

| Part | Behaviour | Scenes |
| --- | --- | --- |
| Strike | Pulses along a path | [Crinoid](crinoid.html), [Gorgonia](gorgonia.html), [Cortex](cortex.html), [Reef](reef.html), [Synapse](synapse.html) |
| Shape | Breathing and separation | [Medusa](medusa.html), [Volvox](volvox.html), [Chrysalis](chrysalis.html), [Chromatophore](chromatophore.html), [Cytoplasm](cytoplasm.html) |
| Recall | Return at a new scale | [Infinity](infinity.html), [Continuum](continuum.html), [Ghost Signal](ghost-signal.html), [Amnesia](amnesia.html) |
| Strike | Revolutions and cycles | [Möbius](mobius.html), [Ferro](ferro.html), [Orrery](orrery.html), [Phyllotaxis](phyllotaxis.html) |
| Shape | Interference and convergence | [Harmonograph](harmonograph.html), [Chladni](chladni.html), [Moiré](moire.html), [Mercury](mercury.html), [Prism](prism.html) |
| Strike | Waves and intersections | [Loom](loom.html), [Caustics](caustics.html), [Plasma](plasma.html), [Oracle](oracle.html), [Hive](hive.html) |
| Shape | Exposure and light | [Nebula](nebula.html), [Eclipse](eclipse.html), [Opal](opal.html), [Lenticular](lenticular.html), [Magma](magma.html), [Ember](ember.html) |
| Recall | Transforming a remembered phrase | [Slipstream](slipstream.html), [Palimpsest](palimpsest.html), [Entropy](entropy.html), [Feedback](feedback.html) |
| Strike | Advancing fronts | [Mycelium](mycelium.html), [Colony](colony.html), [Bismuth](bismuth.html), [Suture](suture.html), [Parasite](parasite.html) |
| Shape | Flows and trails | [Dunes](dunes.html), [Incense](incense.html), [Vortex](vortex.html), [Lacuna](lacuna.html), [Archipelago](archipelago.html), [Tidal](tidal.html) |
| Strike | Camera crossings | [Cathedral](cathedral.html), [Escher](escher.html), [Monolith](monolith.html), [Inversion](inversion.html) |
| Shape | Fabric and pressure | [Silk](silk.html), [Velvet](velvet.html), [Lace](lace.html), [Plume](plume.html), [Shroud](shroud.html) |
| Strike | Emergence and opening | [Pelagos](pelagos.html), [Glacier](glacier.html), [Bloom](bloom.html), [Garden](garden.html) |
| Shape | Depth and passage | [Abyss](abyss.html), [Vault](vault.html), [Aperture](aperture.html), [Horizon](horizon.html) |

## Playback and regression checks

[Audio](audio.js) owns one Web Audio context. Each journey track gets an independent live voice group inside the existing spatial mix, analyser and crossfade. The iframe sends motion and geometry while the parent owns playback. Only the active track accepts gestures. Time reports are extrapolated for at most 55 ms. The incoming track can still play its automatic part before the handoff.

Layer 0 is ground and layer 2 is motion. Recorded parts enter at the current loop position, skipping the one-second MP3 guards. Missing parts leave the live performance intact. The small Pearl, Bubble and mallet samples in `effects/` come from the corresponding Forma instrument recordings. Synthesized attacks cover missing samples and direct file playback. The service worker caches the scripts and short samples. Longer recordings keep their existing on-demand cache.

Run `node tests/living.cjs` from the repository root. The checks cover scene registration, recorded part selection and levels, offline script inclusion, independent track lifetimes, late decoding, multi-speed cue selection, curtain controls, flock convergence and phrase interruption.

For release testing, serve the repository over HTTP. Listen through two loops, change speed mid-phrase, switch all four modes and test a cold offline start. In a journey, pause during a crossfade, resume, skip twice and end. Confirm that the outgoing voice disappears, the next scene takes touch input and no delayed notes survive the end. Check headphones and device speakers separately.
