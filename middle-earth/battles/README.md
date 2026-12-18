# The battles of The Two Towers

Two playable battles from Book III of *The Two Towers*, drawn and voiced in the browser with no libraries, images or sound files. Each takes about ten to fifteen minutes, and both can be paused at any moment (P or Esc).

Open `middle-earth/battles/` from any static server (see the root README). `#helms-deep` and `#isengard` go straight to a battle. The atlas and the 2D poster map link to them from the Hornburg, Helm's Deep, Isengard and Orthanc.

## Helm's Deep: the night of 3–4 March 3019

Five stages on one side-on view of the Deeping-coomb, the Deeping Wall and the Hornburg, with a clock running from dusk to dawn.

1. **Helm's Dike.** Cover a rearguard as it falls back to the Hornburg.
2. **Ladders and the ram.** Loose volleys, throw down ladders, and sally out of the postern with Aragorn and Éomer to break the ram. Gimli may save Éomer, as in the book.
3. **The culvert.** Orcs creep in under the wall, and bearers carry Saruman's blasting fire towards the culvert. Shoot them down, or the wall is broken.
4. **The Hornburg.** Hold the gate through the small hours. Aragorn calls down to the enemy before dawn.
5. **The Horn of Helm.** Sound the horn, ride out with Théoden, and watch Gandalf, Erkenbrand and the walking wood arrive.

Four heroes (Legolas, Gimli, Aragorn, Éomer) can be sent to parts of the wall and each has a power. Arrows, hope and the men on each stretch of wall are counted. Gimli and Legolas keep their tally, for comparison with the book's 42 to 41.

## Isengard: 2–5 March 3019

Three stages, each played differently.

1. **Breaking Isengard** (night of 2 March, six minutes to dawn). Command Treebeard, Quickbeam, Beechbone and an oak-Ent. Tear down the gate, smash six forges and four barracks, crush the garrison and pluck Orcs off the walls. Keep the Ents out of Saruman's fire: vents flare after a warning ring, torches set Ents alight, and a burning Ent must reach water. Twice the whole ring erupts at once. Beechbone is caught in liquid fire, as in the book, and can be saved. The Huorns can be called once. Break fewer than half the strongholds by dawn and the attack fails.
2. **The flood** (3 March). Carry ten boulders to dam the Isen, drag a channel from the lake to a gap in the ring-wall, and let the river go. The water is a 160 × 90 height-field simulation: it fills the lake behind the dam, runs down the channel, fills the shafts and drowns the fires one by one in steam. Orc raiders come down from the caves to pull stones out of the dam and choke channels with rubble. A channel that crosses the river below the dam loses its water down the old bed, and the game says so.
3. **The Voice of Saruman** (5 March). Saruman speaks from his balcony. Tap his honeyed words and barbs before they reach the company, or their will fails. The speeches are this game's own words; the order of speakers (Gimli, Éomer, Théoden, Gandalf) is the book's. Then break his staff and send Pippin after the palantír.

## The codex

`js/codex.js` holds 38 entries: 5 events, 9 places, 12 people, 4 peoples and creatures, 2 things, a table of the Old English and Elvish words behind the names, 3 on real history and nature (sieges and dawn charges, rivers turned against fortresses, beaver dams, bark and fire), and 2 that set each battle beside the book, saying what is the book's and what is invented. Each entry has book and chapter references. The quantitative ones show their working: for example, the volume of water needed to flood Isengard and how long rivers of known flow would take to supply it.

Entries come up as short notes during play. A tapped note opens its entry, and the battle waits while the codex is open. Entries met in play are marked as found, which is stored in `localStorage`. The codex can also be opened from the menu, the pause menu and both victory cards, and each victory card has a table of "this time" against "in the book".

## How it is put together

```
index.html         page, HUD, cards, codex reader; all styling
js/core.js         stage scaling, game loop, pointer, particles, noise, glow sprites
js/audio.js        Web Audio: every sound and background bed is synthesised
js/ui.js           story cards, toasts, HUD, prompts
js/codex.js        the codex entries, the reader, notes during play, book comparisons
js/helms-deep.js   the Battle of the Hornburg
js/isengard.js     the fall of Isengard
js/main.js         menu, routing, difficulty, pause and sound
```

Each battle exports `create(env)`, which returns `start`, `stop`, `togglePause`, `pause`, `key` and a `debug` handle. `window.__battle.debug` exposes the state plus `step(n, dt)`, so a script can play a battle faster than real time. Timers run on the battle clock, not `setTimeout`, so pausing and stepping stay exact. Checkpoints are taken at the start of every stage, so a lost stage can be retried.

## Testing

The battles were played end to end by scripted players in headless Chromium, on all three difficulties, with no page errors. Each script loosed volleys, dodged fire, assigned Ents, built the dam, dug channels and caught words. A scripted player reaches the end of Helm's Deep after about 11 minutes of battle time; Isengard took 7 to 8½ minutes for a player that never hesitates and never reads a card. A player who does nothing loses both. The flood was also tested alone, with gaps at the north, east, south-east and gate: with a clean channel, 85% of the fires are out within 40–80 seconds of the release.
