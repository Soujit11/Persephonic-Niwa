# Niwa

A raked gravel garden, a koi pond and a small tea house at the close of an autumn day. A WebXR piece for the Meta Quest browser, by the Persephonic team (the makers of *Dry River*), built with three.js and Satie spatial sound.

You tend the garden, then rest. Rake the gravel, unstop the bamboo spring, light the stone lanterns as evening comes, and ring the bell to close the day. Then slide the shoji open, light the charcoal, pour tea and kneel facing the garden and the pagoda.

## How to visit

Open the site in the Browser on a Quest and press **Enter VR**. On a computer, the garden works with a mouse.

### In VR

| Hand | What it does |
|---|---|
| **Left trigger** | Point at the ground, press, and let go to step there. |
| **Left thumbstick** | Walk. The edges of your view soften as you go. |
| **Right thumbstick** | Turn 30 degrees with each flick. |
| **Right trigger, held on the gravel** | Rake. The rake comes to your hand. |
| **Right trigger, held on the water** | Call the koi. |
| **Right trigger, within reach** | Touch whatever glows: the spring's plug, lanterns, the bell rope, the shoji, the hearth, the kettle, the tea bowl, the cushion, the paper lamp, the small bell, the wind bell, the cat, the maples. |
| **A or X** | Put down whatever you hold, or stand up. |

With hand tracking, a left pinch steps and a right pinch touches. A short lesson at the start teaches each control in turn.

The garden keeps you on its paths. You can't step onto the raked gravel or into the pond, though the long stone bridge crosses it. The tea house is entered through its open shoji, and the fence marks the garden's edge.

### On a screen

Drag to look and walk with W A S D. Drag across the gravel to rake it, click anything to touch it, and click the pond to call the koi. The progress bar shows how much of the gravel is raked; about a third is enough to bring on the evening.

## The garden comes back

Niwa begins tired. The moss is dry straw, fallen leaves lie on the gravel, the pond is still and clouded, the maples are thin and faded, the bamboo is pale, and only the wind is heard.

Each act of tending brings part of it back:

- Raking sweeps the leaves off the gravel, and green creeps outward from each raked stretch into the moss around it.
- Waking the bamboo spring clears the pond. The water lilies open one by one, the banks and the stream green, and the bamboo freshens.
- Holding the right trigger (or a pinch) over bare moss grows ferns and moss cushions where you point. Holding still fills a small patch; sweeping your hand spreads it. On a screen, click the moss.
- Touching a maple fills its branches with colour.
- Lighting the lanterns brings out the fireflies, and once the water runs and evening comes, kajika frogs sing from the banks.
- After the bell, the whole garden settles into a full, living night.

The soundscape grows with it. Birds are silent while the garden is tired and return as it is tended, each lily opens with a soft tone, and each fern grows with a leafy rustle and a low note from the garden's pentatonic.

Underneath, a life map (128 × 128 over the garden) is fed by raked gravel, running water, lit lanterns, touched maples and grown ferns, and green spreads slowly from each. The ground shader drains the moss to straw where the map is low.

## Sound

The sound scene, `satie/scene.satie`, reuses the recordings made with **Satie AI by Attractor Labs** for *Dry River*. Each description is kept word for word so it resolves to its recording.

Sounds Satie has no recording for yet play from the page's own synthesis:

- the temple bell, with its slowly beating hum and an echo from the hills
- the shishi-odoshi's spill and its hollow knock
- the rake on gravel, built from thousands of tiny stone clicks
- the glass wind bell, struck by hand or by the gusts
- the rin bowl in the tea room
- the kettle's song (matsukaze), with bubbles under it
- the bell crickets that come out at dusk

Every placed sound sends a little of itself into a reverb for the space it's in: a long, dark one for the walled garden and a short one for the tatami room. A limiter on the master keeps the bell from clipping.

In the Satie scene, birds sing more as the garden is tended and hush at night, and the insects rise at dusk (the `birds` and `insects` signals).

Their descriptions are ready in `satie/to-generate.satie` to generate in Satie.

To hear the built-in sounds without a headset, open the page with `?audiolab` and call `__audioLab.render('bell', 14)` in the console. It returns the level and the audio as 16-bit PCM.

## Headsets

Niwa runs in the Browser on every Meta Quest. It reads the headset model from the browser to pick starting settings. A Quest 3S reports itself as "Quest 3", so the two share a profile.

| Headset | Refresh | Render scale | Shadows | Hand glow | Audio | Hint text |
|---|---|---|---|---|---|---|
| Meta Quest 3 and 3S | 90 Hz | 100% | soft, 1536 px | on | HRTF, long garden reverb | standard |
| Meta Quest Pro | 90 Hz | 100% | soft, 1536 px | on | HRTF, long garden reverb | standard |
| Meta Quest 2 | 72 Hz | 90% | soft, 1024 px | off | HRTF, long garden reverb | 8% larger |
| Meta Quest (original) | 72 Hz | 80% | plain, 1024 px, fewer leaves | off | simple panning, shorter reverb | 15% larger |

Hands and frame rates are checked when the session starts, not assumed from the model. While you play, a governor watches frame times. If frames run late, a 90 Hz headset first drops to 72 Hz, then the leaves thin and shadows update less often. After a while on a lighter setting it tries one step back up, waiting longer after each failed try.

Inside the tea room with every shoji shut, the garden outside isn't drawn at all, which cuts the room's cost by about two thirds. Each koi is three meshes and the bell five fewer than before, to save draw calls on Quest 2.

Hand tracking works on its own, with no controllers needed, so Niwa also suits headsets that ship without controllers.

To try one headset's settings on another, add `?tier=q1`, `q2`, `pro` or `q3` to the address. If the browser is too old to run the garden at all, the page says so and asks for a Browser update.

## Building and testing

`src/` holds the page in parts; `python3 build.py` joins them into `index.html`. No other build step is needed, and the site is served as-is.

Add `?vrtest` to the address to run the emulator trial. Meta's IWER emulator stands in for a Quest, and `vrtest.js` plays through the whole garden, listing each check on screen. `?vrtest&slow` runs it on a software renderer.

The emulator trial takes `&device=quest1`, `quest2`, `pro`, `quest3` or `glasses` to stand in for each headset. Add `&smoke` for a quick check of the per-headset settings, and `&expect=q1` (etc.) to assert which profile was chosen.

To check the guide text without a headset, open the page with `?textlab`. In the console, `__textLab.place('Headline', 'Body', 'Caption')` puts a panel where a headset shows it. `__textLab.view(14)` then returns a picture of it at a given sharpness in pixels per degree: about 10 for the original Quest, 14 for Quest 2, 18 for Quest Pro and 3S, and 20 for Quest 3. The emulator trial also lays out every lesson and tea-room tip in both controller and hand wording, and fails if any line runs past its panel.

## License

The project's own code is MIT licensed (see `LICENSE`). The Satie Runtime in `vendor/satie-runtime` is Attractor Labs' proprietary software, included unmodified under its own license. See `NOTICE`.
