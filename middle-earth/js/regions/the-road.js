// THE ROAD TO RIVENDELL: Bree to the Ford of Bruinen, and Rivendell itself.
//
// The second half of Book I and the opening of Book II. Distances follow the story: about a
// hundred miles of road from Bree to Weathertop, the Last Bridge six days on, the Ford two days
// beyond Glorfindel. Same format as mordor.js; see the notes at its top.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

// ------------------------------------------------------------------ shapes
const LONE_LANDS = [[-770, -628], [-600, -626], [-592, -586], [-770, -588]];
const MIDGEWATER = [[-760, -614], [-742, -617], [-724, -612.5], [-722, -603], [-740, -600], [-758, -603.5]];
const TROLLSHAWS = [[-586, -646], [-540, -654], [-505, -644], [-500, -606], [-530, -605], [-586, -604]];
const RIVENDELL_HILLS = [[-492, -628], [-455, -632], [-448, -590], [-480, -584], [-497, -600]];
const IMLADRIS = [[-474.5, -605.2], [-470.5, -606], [-467.5, -604.2], [-468.5, -601.8], [-472.5, -601.4]];

export default {
  id: 'the-road',
  name: 'The Road to Rivendell',
  title: 'From Bree to the Ford of Bruinen',
  about: 'The Midgewater Marshes, Weathertop, the Lone-lands, the Last Bridge, the Trollshaws, the Ford, and the house of Elrond.',
  bounds: { x0: -768, y0: -665, x1: -455, y1: -585 },
  home: { x: -620, y: -610, tilt: 0.55, heading: 0 },

  terrain: [
    { op: 'area', poly: LONE_LANDS, feet: 820, edge: 15, noise: { feet: 140, scale: 12 } },
    { op: 'area', poly: MIDGEWATER, feet: 640, edge: 5, noise: { feet: 20, scale: 2 } },
    { op: 'area', poly: TROLLSHAWS, feet: 1250, edge: 10, noise: { feet: 150, scale: 8 } },
    { op: 'hills', poly: TROLLSHAWS, feet: 900, scale: 4, edge: 6, ridged: true },
    { op: 'area', poly: RIVENDELL_HILLS, feet: 2300, edge: 12, noise: { feet: 200, scale: 6 } },
    { op: 'hills', poly: RIVENDELL_HILLS, feet: 900, scale: 3, edge: 6, ridged: true },
    { op: 'cone', at: [-683, -606], base: { radius: 3.4, feet: 620 }, cone: { radius: 1.0, feet: 430 }, crater: { radius: 0.28, depth: 40 } },
    { op: 'area', poly: IMLADRIS, feet: 1700, edge: 1.2 },
    { op: 'paint', poly: MIDGEWATER, channel: 'marsh', value: 1, edge: 3, noise: 0.4 },
    { op: 'paint', poly: LONE_LANDS, channel: 'growth', value: 0.3, edge: 10, noise: 0.6 },
    { op: 'paint', poly: LONE_LANDS, channel: 'pale', value: 0.35, edge: 10, noise: 0.6 },
    { op: 'paint', poly: TROLLSHAWS, channel: 'growth', value: 0.9, edge: 5, noise: 0.35 },
    { op: 'paint', poly: RIVENDELL_HILLS, channel: 'growth', value: 0.85, edge: 4, noise: 0.3 },
    { op: 'paint', poly: IMLADRIS, channel: 'growth', value: 1, edge: 1, mode: 'set' },
  ],

  ranges: [
    {
      id: 'weather-hills', name: 'Weather Hills', kind: 'mountain', rank: 3,
      path: [[-684, -608], [-686, -618], [-688, -632], [-687, -648], [-684, -664]],
      ridge: { feet: 1150, width: 4.5, rough: 0.6, taper: 3, seed: 31 },
      labels: [{ t: 0.55, minPx: 3 }],
      certainty: 'maps',
      lore: ['A line of hills running north from Weathertop, the old border-march of Arnor. Strider brought the hobbits south along their western side to Weathertop, by an old path made long ago.'],
      sources: ['FR I.11 “A Knife in the Dark”'],
    },
  ],

  rivers: [
    {
      id: 'hoarwell', name: 'Hoarwell', kind: 'river', width: 2,
      path: [[-585, -725], [-588, -690], [-590, -650], [-591, -620], [-591, -599], [-594, -570], [-597, -540], [-600, -500]],
      carve: { width: 1.6, floor: [1300, 1100, 950, 820, 740, 680, 600, 520], bank: 300 },
      names: [{ name: 'Mitheithel', lang: 'Sindarin', meaning: 'Grey Spring' }, { name: 'Hoarwell' }],
      labels: [{ t: 0.3, minPx: 2 }],
      certainty: 'maps',
      lore: ['The river that rises in the Ettenmoors and flows south to meet the Loudwater; the Last Bridge carried the East Road over it.'],
      sources: ['FR I.12 “Flight to the Ford”'],
    },
    {
      id: 'loudwater', name: 'Loudwater', kind: 'river', width: 2,
      path: [[-438, -660], [-448, -632], [-458, -612], [-466, -606.2], [-471, -603.8], [-478, -600.5], [-487, -597.3], [-496, -588], [-520, -556], [-560, -526], [-600, -500]],
      carve: [
        { path: [[-438, -660], [-448, -632], [-458, -612], [-466, -606.2], [-471, -603.8], [-478, -600.5], [-487, -597.3]], width: 1.1, floor: [3300, 2500, 1900, 1720, 1620, 1500, 1380], bank: 700 },
        { path: [[-487, -597.3], [-496, -588], [-520, -556], [-560, -526], [-600, -500]], width: 1.6, floor: [1380, 1050, 800, 650, 520] },
      ],
      names: [{ name: 'Bruinen', lang: 'Sindarin', meaning: 'Loud-water' }, { name: 'Loudwater' }],
      labels: [{ t: 0.15, minPx: 6 }, { t: 0.6, minPx: 2 }],
      certainty: 'maps',
      lore: ['The river of Rivendell, running down out of the Misty Mountains through Elrond’s hidden valley and on south-west to join the Hoarwell. It was under Elrond’s command, and when the Nine rode into the Ford it rose against them.'],
      sources: ['FR I.12 “Flight to the Ford”', 'FR II.1 “Many Meetings”'],
    },
  ],

  roads: [
    {
      id: 'east-road-wild', name: 'The East Road', certainty: 'maps',
      path: [[-780.2, -602], [-775, -601.6], [-760, -601.8], [-740, -602.2], [-720, -603], [-700, -603.5], [-684, -603.4], [-670, -602.2], [-650, -601], [-625, -600], [-605, -599.5], [-591, -599], [-575, -600], [-560, -602], [-545, -603], [-530, -602], [-516, -601], [-503, -599.5], [-494, -598], [-487, -597.3], [-480, -598.5], [-474, -601.5], [-471.2, -603.3]],
      labels: [{ t: 0.15, minPx: 3 }, { t: 0.55, minPx: 3 }],
      lore: ['East of Bree the old road runs through empty country: south of the Weather Hills and Weathertop, across the Lone-lands, over the Hoarwell by the Last Bridge, through the Trollshaws and down to the Ford of Bruinen below Rivendell. The Riders watched it, so Strider kept the hobbits off it for most of the way.'],
      sources: ['FR I.11', 'FR I.12'],
    },
  ],

  areas: [
    { id: 'midgewater-marshes', name: 'Midgewater Marshes', kind: 'plain', poly: MIDGEWATER, label: { at: [-741, -609.5], size: 's', minPx: 4, maxPx: 40 }, certainty: 'maps',
      lore: ['A wide marsh north-east of Bree, full of midges. Strider took the hobbits through it to shake off pursuit, from 1 to 3 October.'], sources: ['FR I.11 “A Knife in the Dark”'] },
    { id: 'lone-lands', name: 'The Lone-lands', kind: 'plain', poly: LONE_LANDS, label: { at: [-640, -615], size: 'm', minPx: 1.5, maxPx: 14 }, certainty: 'maps',
      lore: ['The empty, bare country between Weathertop and the Hoarwell, once part of Arnor, now without a living house.'], sources: ['FR I.12 “Flight to the Ford”'] },
    { id: 'trollshaws', name: 'Trollshaws', kind: 'region', poly: TROLLSHAWS, label: { at: [-545, -630], size: 'm', minPx: 1.5, maxPx: 14 }, certainty: 'maps',
      lore: ['Steep wooded hills north of the Road between the Hoarwell and the Loudwater, with the ruins of old castles on their heights. Trolls came down into them from the north. After the Last Bridge Strider led the hobbits up into these hills to keep off the Road.'],
      sources: ['FR I.12 “Flight to the Ford”', 'The Hobbit ch. 2'] },
    { id: 'imladris', name: 'Imladris', kind: 'vale', poly: IMLADRIS, label: { at: [-471, -606.8], text: 'Imladris', size: 's', minPx: 14, maxPx: 120 }, certainty: 'text',
      lore: ['The hidden valley of Rivendell: a deep, steep-sided cleft in the moorland, invisible until you are on its edge, with the Bruinen loud in its bottom and Elrond’s house on a shelf above the river.'], sources: ['FR II.1 “Many Meetings”', 'The Hobbit ch. 3'] },
  ],

  places: [
    {
      id: 'chetwood-camp', name: 'Camp in the Chetwood', kind: 'camp', at: [-768, -608], rank: 5,
      certainty: 'conjecture',
      lore: ['On 30 September, after leaving Bree by the Road, Strider turned off north into the Chetwood, and they camped there that night under the trees, out of sight.'],
      sources: ['FR I.11 “A Knife in the Dark”'],
    },
    {
      id: 'midgewater', name: 'In the Midgewater Marshes', kind: 'water', at: [-741, -608.5], rank: 4,
      certainty: 'conjecture',
      lore: [
        'Three days of bog and reeds, eaten by midges. The worst of it was the creatures Sam called neekerbreekers, which sat in the reeds and squeaked the same thing all night long: neek-breek, breek-neek.',
        'On the night of 3 October, camped at the eastern edge of the marsh, Frodo saw flashes of light leaping from the summit of Weathertop far away. It was Gandalf, attacked there by the Riders.',
      ],
      sources: ['FR I.11 “A Knife in the Dark”', 'App. B'],
    },
    {
      id: 'weathertop', name: 'Weathertop', kind: 'fortress', at: [-683, -606], rank: 1, priority: 1,
      model: { type: 'stoneRing', size: 0.9, onPeak: true },
      names: [{ name: 'Amon Sûl', lang: 'Sindarin', meaning: 'Hill of the Wind' }, { name: 'Weathertop' }],
      view: { distance: 7, tilt: 1.0, heading: 0.5 },
      history: [
        H('SA 3320', 'TA 1409', 'standing', { note: 'The great watch-tower of Amon Sûl, which held the chief palantír of the North.' }),
        H('TA 1409', null, 'ruin', { note: 'The tower burned and broken by Angmar. Only a ring of tumbled stones crowns the hill.' }),
      ],
      certainty: 'text',
      lore: [
        'A great bare hill at the southern end of the Weather Hills, its top flattened and crowned with the ruins of the tower of Amon Sûl. In the old days, Strider said, it was tall and fair, and Elendil stood there watching for Gil-galad to come out of the West.',
        'The hobbits climbed it on 6 October, hoping for Gandalf. On the summit, in the ring of old stones, they found a flat stone with fresh scratches on it, and from the top they saw black specks moving on the Road below: five Riders.',
      ],
      sources: ['FR I.11 “A Knife in the Dark”', 'App. A'],
      related: ['gandalf-stone', 'weathertop-dell'],
    },
    {
      id: 'gandalf-stone', name: 'Gandalf’s mark', kind: 'detail', at: [-682.85, -606.12], rank: 6,
      certainty: 'text',
      lore: ['A flat stone on the summit with marks freshly scratched on it: a G-rune and three strokes. Strider read it as Gandalf’s sign, left on 3 October; the scorched grass and the signs of a fight told the rest.'],
      sources: ['FR I.11 “A Knife in the Dark”'],
    },
    {
      id: 'weathertop-dell', name: 'The dell under Weathertop', kind: 'battle', at: [-684.4, -605.3], rank: 4,
      certainty: 'text',
      lore: [
        'A hollow on the western side of the hill where they camped on the night of 6 October, with a small fire. Five Riders came up out of the dark. Frodo, unable to resist, put on the Ring, and saw them as they were: tall shapes in grey, with pale faces and merciless eyes, and swords in their hands.',
        'He struck at the tallest’s feet crying O Elbereth! Gilthoniel!, and as he did a pale blade pierced his left shoulder. Strider leapt out of the dark with flaming wood and drove them off. The knife had melted away; a sliver of it was working its way to Frodo’s heart.',
      ],
      sources: ['FR I.11 “A Knife in the Dark”', 'FR II.1 “Many Meetings”'],
    },
    {
      id: 'last-bridge', name: 'The Last Bridge', kind: 'bridge', at: [-591, -599], rank: 2,
      model: { type: 'bridge', arches: 3, size: 1.2 },
      names: [{ name: 'Bridge of Mitheithel' }],
      certainty: 'text',
      lore: [
        'The old stone bridge where the East Road crosses the Hoarwell. Strider feared the Riders would be holding it. On it he found a pale-green stone, an elf-stone, a beryl, left on purpose as a sign that the way was clear.',
        'It had been left by Glorfindel of Rivendell, who on 11 October had ridden there and driven the Riders off the bridge. The hobbits crossed on 13 October.',
      ],
      sources: ['FR I.12 “Flight to the Ford”', 'App. B'],
    },
    {
      id: 'stone-trolls', name: 'The stone trolls', kind: 'statue', at: [-538, -611], rank: 4,
      model: { type: 'trolls', size: 1.4 },
      certainty: 'conjecture',
      lore: [
        'In a clearing in the Trollshaws stood three huge trolls. Strider walked up and broke a stick on one: they were stone. They were Bert, Tom and William, caught by the dawn seventy-seven years before when Gandalf kept them quarrelling until the sun rose, in Bilbo’s adventure. One had an old bird’s nest behind its ear.',
        'The hobbits laughed for the first time in days, and Sam stood up with his hands behind his back and recited a rhyme of his own about a troll who sat alone on his seat of stone.',
      ],
      sources: ['FR I.12 “Flight to the Ford”', 'The Hobbit ch. 2'],
    },
    {
      id: 'glorfindel', name: 'Glorfindel finds them', kind: 'event', at: [-516, -601], rank: 5,
      certainty: 'conjecture',
      lore: ['At dusk on 18 October a white horse came down the Road, its bridle flickering with gems, bells ringing: Glorfindel, an Elf-lord of Rivendell, who had been out searching for them for nine days. He hailed Strider in Elvish, and put the fading Frodo on his own horse, Asfaloth.'],
      sources: ['FR I.12 “Flight to the Ford”', 'App. B'],
    },
    {
      id: 'ford-of-bruinen', name: 'The Ford of Bruinen', kind: 'water', at: [-487, -597.3], rank: 2,
      view: { distance: 6, tilt: 1.0, heading: -0.9 },
      certainty: 'text',
      lore: [
        'Where the East Road crosses the Loudwater below Rivendell. On 20 October, with the Nine closing in, Glorfindel sent Asfaloth on alone with Frodo, and the white horse carried him across. On the far bank Frodo turned and drew his sword: By Elbereth and Lúthien the Fair, you shall have neither the Ring nor me!',
        'As the Riders rode into the water a great flood came roaring down the river, with white horses on its crests and white riders with plumes of foam. The Nine were swept away, and Frodo fell senseless.',
      ],
      sources: ['FR I.12 “Flight to the Ford”', 'FR II.1 “Many Meetings”'],
    },
    {
      id: 'rivendell', name: 'Rivendell', kind: 'house', at: [-471, -603.6], rank: 1, priority: 2,
      model: { type: 'elfHouse', size: 1.1 },
      names: [{ name: 'Imladris', lang: 'Sindarin', meaning: 'Deep Dale of the Cleft' }, { name: 'Karningul', lang: 'Westron' }, { name: 'The Last Homely House' }],
      view: { distance: 7, tilt: 1.0, heading: -0.6 },
      history: [H('SA 1697', null, 'standing', { note: 'The house of Elrond Half-elven.' })],
      certainty: 'text',
      lore: [
        'Elrond’s house in the hidden valley, the Last Homely House east of the Sea, founded in the Second Age after the fall of Eregion. Frodo woke there on 24 October to find Gandalf at his bedside: Elrond had drawn out the splinter of the Morgul-blade only just in time.',
        'He found Bilbo there, grown old, and Sam, and in the Hall of Fire heard Bilbo sing of Eärendil. The next day the Council met. Two months later, on 25 December, the Company of the Ring set out from here at dusk.',
      ],
      sources: ['FR II.1 “Many Meetings”', 'FR II.2 “The Council of Elrond”', 'FR II.3 “The Ring Goes South”'],
      related: ['hall-of-fire', 'council-of-elrond', 'ford-of-bruinen'],
    },
    {
      id: 'hall-of-fire', name: 'The Hall of Fire', kind: 'detail', at: [-471.3, -603.85], rank: 6,
      certainty: 'text',
      lore: ['A hall in Elrond’s house where a fire always burned, kept for song and story. Frodo, drowsy after the feast, sat there among the Elves and heard Bilbo chant his long song of Eärendil the Mariner.'],
      sources: ['FR II.1 “Many Meetings”'],
    },
    {
      id: 'council-of-elrond', name: 'The Council of Elrond', kind: 'event', at: [-470.65, -603.3], rank: 6,
      certainty: 'text',
      lore: [
        'On the morning of 25 October Elrond held council on a porch of his house: Gandalf, Glorfindel, Erestor, Galdor of the Havens, Legolas of Mirkwood, Glóin and Gimli of the Lonely Mountain, Boromir of Gondor, Aragorn, Bilbo and Frodo. The whole history of the Ring was told, and Aragorn was revealed as Isildur’s heir.',
        'It was decided the Ring must go to the Fire where it was made. In the silence Frodo heard himself say: I will take the Ring, though I do not know the way.',
      ],
      sources: ['FR II.2 “The Council of Elrond”'],
    },
  ],

  moments: [
    { date: 'SA 1697', title: 'Rivendell is founded', text: 'Eregion is laid waste by Sauron. Elrond gathers the survivors and makes his refuge in the hidden valley of Imladris.', places: ['rivendell'] },
    { date: 'TA 1409', title: 'Amon Sûl falls', text: 'A great host from Angmar invades. The tower on Weathertop is burned and broken; its palantír is saved and taken to Fornost.', places: ['weathertop'] },
    { date: 'TA 2941', title: 'Bilbo and the trolls', text: 'On the road to the Lonely Mountain Bilbo and the Dwarves are caught by three trolls, who are turned to stone by the dawn.', places: ['stone-trolls'] },
    { date: 'TA 3018-10-06', title: 'A knife in the dark', text: 'The camp under Weathertop is attacked at night. Frodo is wounded by the Witch-king.', places: ['weathertop-dell', 'weathertop'] },
    { date: 'TA 3018-10-20', title: 'Flight to the Ford', text: 'Frodo escapes across the Ford of Bruinen; the flood sweeps the Nine away.', places: ['ford-of-bruinen'] },
    { date: 'TA 3018-10-25', title: 'The Council of Elrond', text: 'The Ring is to be destroyed. Frodo will take it.', places: ['council-of-elrond', 'rivendell'] },
  ],
};
