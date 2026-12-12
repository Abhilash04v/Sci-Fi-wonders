// HOLLIN, CARADHRAS, MORIA AND LOTHLÓRIEN.
//
// The Fellowship's road from the borders of Hollin to Caras Galadhon, 8 to 17 January 3019.
// The halls of Moria lie under the mountains: their pins mark where they lie beneath the surface,
// as the mapmaker reads the story (about forty miles from gate to gate). Same format as mordor.js.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

// ------------------------------------------------------------------ shapes
const HOLLIN = [[-560, -520], [-500, -532], [-470, -505], [-470, -452], [-488, -425], [-540, -425], [-575, -460]];
const DIMRILL = [[-447, -452.5], [-440, -452], [-428, -446.5], [-426, -441], [-436, -442], [-446, -446]];
const MIRRORMERE = [[-439, -447.1], [-437.7, -447.6], [-436.3, -446.9], [-436.4, -445.8], [-437.9, -445.6], [-439.1, -446.2]];
const LORIEN = [[-427, -452], [-402, -454], [-385, -447], [-381, -420], [-392, -407], [-413, -409], [-425, -424]];
const NAITH = [[-410, -440.2], [-398, -438.2], [-386.2, -435.8], [-383, -424], [-392, -414], [-404, -418], [-412, -430]];
const MORIA = [[-482, -452], [-468, -458], [-450, -456], [-444, -451], [-446, -441], [-465, -434], [-481, -436]];
const MASSIF = [[-478, -478], [-440, -480], [-427, -464], [-428, -437], [-446, -428], [-478, -430]];

export default {
  id: 'misty-mountains',
  name: 'Hollin, Moria and Lórien',
  title: 'Over the mountains, and under them',
  about: 'South from Rivendell to Hollin, defeat on Caradhras, the wolves, the Doors of Durin, the dark of Moria and the Bridge, the Dimrill Dale, and the golden wood of Lothlórien.',
  bounds: { x0: -512, y0: -482, x1: -376, y1: -420 },
  home: { x: -445, y: -448, tilt: 0.75, heading: -0.25 },

  terrain: [
    { op: 'area', poly: HOLLIN, feet: 1350, edge: 14, noise: { feet: 260, scale: 10 } },
    { op: 'hills', poly: HOLLIN, feet: 420, scale: 5, edge: 8 },
    { op: 'area', poly: LORIEN, feet: 900, edge: 10, noise: { feet: 70, scale: 5 } },
    // the mountains of Moria stand on a high shoulder of the range, the Dimrill Dale cut into its eastern side
    { op: 'area', poly: MASSIF, feet: 3150, edge: 3, noise: { feet: 250, scale: 9 } },
    { op: 'hills', poly: MASSIF, feet: 350, scale: 7, edge: 2 },
    // the Walls of Moria: cliffs above the West-gate
    { op: 'ridge', path: [[-477.6, -454], [-478.4, -446], [-478.6, -440], [-478.2, -433], [-477.2, -426]], feet: 2600, width: 2.4, asym: -0.6, rough: 0.45, taper: 2, seed: 41 },
    // the three mountains of Moria
    { op: 'cone', at: [-460, -464], base: { radius: 8, feet: 7000 }, cone: { radius: 2.2, feet: 2600 } },
    { op: 'cone', at: [-449, -440], base: { radius: 7, feet: 6600 }, cone: { radius: 1.8, feet: 2200 } },
    { op: 'cone', at: [-444, -461], base: { radius: 7, feet: 6200 }, cone: { radius: 1.8, feet: 2000 } },
    { op: 'cone', at: [-404, -433], base: { radius: 1.1, feet: 140 } },                                  // Cerin Amroth
    { op: 'cone', at: [-397, -428.5], base: { radius: 1.3, feet: 90 } },                                // the hill of Caras Galadhon
    { op: 'cone', at: [-482, -458], base: { radius: 0.6, feet: 120 } },                                 // the knoll where the wolves came
    // the Redhorn Gate, over the shoulder of Caradhras into the Dimrill Dale
    { op: 'carve', path: [[-486, -466], [-475, -463.5], [-467, -460.5], [-461, -459], [-455, -455.5], [-449, -451.5], [-444, -448.8], [-440, -447.2]], width: 1.8, floor: [1700, 3600, 6400, 7400, 6200, 4300, 3300, 2950], bank: 1100 },
    // the Dimrill Dale and the Silverlode below it
    { op: 'carve', path: [[-447.4, -449.7], [-441, -447.6], [-436.2, -445.6], [-430, -444], [-422, -441.6]], width: 2.4, floor: [3250, 2980, 2880, 2600, 1900], bank: 1200 },
    { op: 'lake', id: 'mirrormere', poly: MIRRORMERE, level: 2880, depth: 70, shore: 0.5, tint: '#18232c' },
    { op: 'paint', poly: HOLLIN, channel: 'growth', value: 0.5, edge: 8, noise: 0.6 },
    { op: 'paint', poly: HOLLIN, channel: 'pale', value: 0.3, edge: 8, noise: 0.6 },
    { op: 'paint', poly: DIMRILL, channel: 'growth', value: 0.35, edge: 2, noise: 0.5 },
    { op: 'paint', poly: LORIEN, channel: 'growth', value: 1, edge: 4, noise: 0.15 },
    { op: 'paint', poly: LORIEN, channel: 'fields', value: 0.55, edge: 4, noise: 0.3 },
    { op: 'paint', poly: NAITH, channel: 'fields', value: 0.7, edge: 2, noise: 0.2 },
  ],

  rivers: [
    {
      id: 'sirannon', name: 'Sirannon', kind: 'river', width: 1.2,
      path: [[-503, -449], [-495, -446], [-489, -443], [-486, -442], [-482.4, -440.9], [-481.4, -440.4]],
      carve: { width: 0.7, floor: [1250, 1330, 1420, 1480, 1550, 1570], bank: 300 },
      names: [{ name: 'Sirannon', lang: 'Sindarin', meaning: 'Gate-stream' }],
      labels: [{ t: 0.4, minPx: 10 }],
      certainty: 'conjecture',
      lore: ['The stream that once ran out of the West-gate of Moria beside the old road. When the Company came to it in January 3019 its bed was dry: something had dammed it, and the water lay in a dark lake before the Doors.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'silverlode', name: 'Silverlode', kind: 'river', width: 1.8,
      path: [[-436.2, -445.6], [-430, -444], [-420, -442], [-410, -440.4], [-398, -438.4], [-386.2, -435.9]],
      carve: { width: 1, floor: [2860, 2560, 1500, 1050, 860, 760], bank: 200 },
      names: [{ name: 'Celebrant', lang: 'Sindarin', meaning: 'Silver-course' }, { name: 'Kibil-nâla', lang: 'Khuzdul' }, { name: 'Silverlode' }],
      labels: [{ t: 0.5, minPx: 4 }],
      certainty: 'text',
      lore: ['The river that rises in the icy springs of the Dimrill Dale and runs east through Lothlórien to the Anduin. The Company crossed it on a bridge of ropes into the Naith of Lórien, and a month later left Lórien by boat along it.'],
      sources: ['FR II.6 “Lothlórien”', 'FR II.8 “Farewell to Lórien”'],
    },
    {
      id: 'nimrodel', name: 'Nimrodel', kind: 'river', width: 1.2,
      path: [[-429, -462], [-427, -455], [-424, -448.5], [-421.5, -444.2], [-420.2, -442.1]],
      carve: { width: 0.5, floor: [2400, 2050, 1800, 1600, 1500], bank: 250 },
      labels: [{ t: 0.4, minPx: 9 }],
      certainty: 'text',
      lore: ['A clear stream falling out of the hills into the Silverlode, named for an Elf-maiden of Lórien who once lived beside it. Legolas sang her story as they came to it: how she was lost in the White Mountains, and Amroth her lover drowned in the sea waiting for her.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
  ],

  roads: [
    {
      id: 'moria-road', name: 'The old road to the West-gate', certainty: 'conjecture',
      path: [[-503, -449.5], [-495, -446.6], [-489, -443.6], [-486, -442.6], [-482.6, -441.3], [-480.5, -440.4]],
      labels: [{ t: 0.4, minPx: 12 }],
      lore: ['A road had once run beside the Gate-stream up to the Doors of Moria, from the days when Elves of Hollin and Dwarves of Moria traded and were friends. Its paving was broken and its line half-lost.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'redhorn-way', name: 'The way to the Redhorn Gate', certainty: 'conjecture',
      path: [[-500, -470], [-486, -466], [-475, -463.5], [-467, -460.5], [-461, -459]],
      labels: [{ t: 0.6, minPx: 6 }],
      lore: ['The path up from Hollin to the Redhorn Gate, the pass under Caradhras. Above it the Company was halted by the snow.'],
      sources: ['FR II.3 “The Ring Goes South”'],
    },
  ],

  areas: [
    { id: 'hollin', name: 'Hollin', kind: 'region', poly: HOLLIN, label: { at: [-525, -482], size: 'm', minPx: 1, maxPx: 12 }, certainty: 'maps',
      names: [{ name: 'Eregion', lang: 'Sindarin', meaning: 'Land of Holly' }, { name: 'Hollin' }],
      lore: ['Once the land of the Elven-smiths, where Celebrimbor and his people made the Rings of Power with Sauron’s help, and where Sauron later destroyed them (SA 1697). By the end of the Third Age it was an empty upland of holly and old stones. Even so, Legolas said, the stones remembered the Elves.'],
      sources: ['FR II.2 “The Council of Elrond”', 'FR II.3 “The Ring Goes South”'] },
    { id: 'moria', name: 'Moria', kind: 'region', poly: MORIA, label: { at: [-462, -445], text: 'Khazad-dûm', size: 's', minPx: 2.5, maxPx: 25 }, certainty: 'text',
      names: [{ name: 'Khazad-dûm', lang: 'Khuzdul', meaning: 'Mansion of the Khazâd (the Dwarves)' }, { name: 'Moria', lang: 'Sindarin', meaning: 'Black Chasm' }, { name: 'The Dwarrowdelf' }],
      lore: [
        'The greatest of the Dwarf-cities, delved under the mountains from the West-gate to the East-gate, with mansions on many levels and mines below them. In TA 1980 the Dwarves, mining for mithril, woke a Balrog under the mountains, and fled. Balin led a colony back in 2989; it was destroyed in 2994.',
        'The Company passed through it from the nightfall of 13 January to the afternoon of 15 January 3019, about forty miles beneath the earth.',
      ],
      sources: ['FR II.4 “A Journey in the Dark”', 'App. A, “Durin’s Folk”'] },
    { id: 'dimrill-dale', name: 'Dimrill Dale', kind: 'vale', poly: DIMRILL, label: { at: [-433, -449.5], size: 's', minPx: 8, maxPx: 70 }, certainty: 'text',
      names: [{ name: 'Azanulbizar', lang: 'Khuzdul' }, { name: 'Nanduhirion', lang: 'Sindarin', meaning: 'Vale of Dim Streams' }],
      lore: ['The valley below the East-gate of Moria, between the arms of the three mountains, with the Mirrormere in it. Here in TA 2799 was fought the great battle between the Dwarves and the Orcs.'],
      sources: ['FR II.6 “Lothlórien”', 'App. A'] },
    { id: 'lothlorien', name: 'Lothlórien', kind: 'region', poly: LORIEN, label: { at: [-404, -446], size: 'm', minPx: 2, maxPx: 25 }, certainty: 'text',
      names: [{ name: 'Lothlórien', lang: 'Sindarin', meaning: 'Lórien of the Blossom' }, { name: 'Laurelindórenan', lang: 'Quenya', meaning: 'Land of the Valley of Singing Gold' }, { name: 'The Golden Wood' }],
      lore: ['The forest kingdom of Celeborn and Galadriel, between the Silverlode and the Anduin: a wood of mallorn trees whose leaves turn gold in autumn and do not fall until spring. Men of Gondor and Rohan feared it as a land of a perilous sorceress. To the Company, coming from Moria, it was a place where the evil of the world seemed not to come.'],
      sources: ['FR II.6 “Lothlórien”', 'FR II.7 “The Mirror of Galadriel”'] },
    { id: 'naith', name: 'The Naith of Lórien', kind: 'region', poly: NAITH, label: { at: [-397, -425], size: 's', minPx: 7, maxPx: 60 }, certainty: 'text',
      names: [{ name: 'Egladil', lang: 'Sindarin', meaning: 'the Angle' }, { name: 'The Gore' }],
      lore: ['The heart of Lórien, the land in the angle between the Silverlode and the Anduin, where no stranger had come for many years.'],
      sources: ['FR II.6 “Lothlórien”'] },
  ],

  places: [
    // ---------------------------------------------------------------- Hollin and Caradhras
    {
      id: 'hollin-camp', name: 'Camp on the borders of Hollin', kind: 'camp', at: [-500, -470], rank: 4,
      certainty: 'conjecture',
      lore: [
        'After two weeks of marching by night south from Rivendell, the Company came to the borders of Hollin on a clear cold morning and rested on a hill among holly trees. Aragorn reckoned they had come forty-five leagues as the crow flies, many more on foot.',
        'Flocks of crebain, black crows out of Dunland, passed back and forth over the hills searching the land. That night they marched on towards the Redhorn Gate.',
      ],
      sources: ['FR II.3 “The Ring Goes South”'],
    },
    {
      id: 'caradhras', name: 'Caradhras', kind: 'mountain', at: [-460, -464], rank: 2, priority: 1,
      names: [{ name: 'Caradhras', lang: 'Sindarin', meaning: 'Redhorn' }, { name: 'Barazinbar', lang: 'Khuzdul' }, { name: 'Caradhras the Cruel' }],
      view: { distance: 16, tilt: 1.05, heading: 0.8 },
      certainty: 'text',
      lore: [
        'The tallest of the three mountains above Moria, its bare sides dull red. Gimli said it was called the Cruel. On 11 January the Company climbed towards the Redhorn Gate on its shoulder and were caught in a snowstorm; voices seemed to howl in the wind and stones fell from above. Gandalf had to kindle a fire with his staff to keep them alive.',
        'The next morning Boromir and Aragorn forced a way back down through the drifts and carried the hobbits out. Legolas ran over the top of the snow in his light shoes. The mountain had beaten them.',
      ],
      sources: ['FR II.3 “The Ring Goes South”'],
      related: ['redhorn-gate', 'celebdil', 'fanuidhol'],
    },
    {
      id: 'redhorn-gate', name: 'The Redhorn Gate', kind: 'pass', at: [-458, -457.8], rank: 3,
      names: [{ name: 'Redhorn Pass' }],
      certainty: 'text',
      lore: ['The high pass over the Misty Mountains under the side of Caradhras, coming down on the east side by the Dimrill Stair into the Dimrill Dale. The Company never reached it.'],
      sources: ['FR II.3 “The Ring Goes South”'],
    },
    {
      id: 'snow-ledge', name: 'Halted by the snow', kind: 'detail', at: [-468, -461], rank: 5,
      certainty: 'conjecture',
      lore: ['The place under a cliff on the mountain’s side where the Company sheltered through the night of 11 January, half buried in snow, kept alive by a draught of Elrond’s cordial and Gandalf’s fire.'],
      sources: ['FR II.3 “The Ring Goes South”'],
    },
    {
      id: 'celebdil', name: 'Celebdil', kind: 'mountain', at: [-449, -440], rank: 3,
      names: [{ name: 'Celebdil', lang: 'Sindarin', meaning: 'Silvertine' }, { name: 'Zirakzigil', lang: 'Khuzdul' }],
      certainty: 'text',
      lore: ['The middle of the three mountains of Moria, with Durin’s Tower carved in the rock of its peak. Gimli named the three to the Company from the Dimrill Dale.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'fanuidhol', name: 'Fanuidhol', kind: 'mountain', at: [-444, -461], rank: 3,
      names: [{ name: 'Fanuidhol', lang: 'Sindarin', meaning: 'Cloudyhead' }, { name: 'Bundushathûr', lang: 'Khuzdul' }],
      certainty: 'text',
      lore: ['The third mountain of Moria, standing over the Dimrill Dale.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'wolf-knoll', name: 'The wolves', kind: 'battle', at: [-482, -458], rank: 4,
      certainty: 'conjecture',
      lore: [
        'Coming down from the mountain, the Company camped on a small hill crowned with trees. In the night wargs came: a huge wolf leapt at them and Legolas shot it. Then the pack attacked. Gandalf climbed onto a stone and set the trees ablaze with a word of command, Legolas shot burning arrows, and the wolves fled.',
        'At dawn there were no bodies, only Legolas’s arrows lying in the grass, one with its point burned away. These were no ordinary wolves.',
      ],
      sources: ['FR II.4 “A Journey in the Dark”', 'App. B'],
    },

    // ---------------------------------------------------------------- the West-gate
    {
      id: 'stair-falls', name: 'The Stair Falls', kind: 'water', at: [-486, -442], rank: 6,
      certainty: 'conjecture',
      lore: ['Where the Gate-stream once fell down a stair of rock, with the old road climbing beside it. Gimli found it, the falls now a trickle, with a dark lake lying above them.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'west-gate', name: 'The Doors of Durin', kind: 'gate', at: [-480.1, -440.1], rank: 1, priority: 1,
      model: { type: 'doors', size: 1.5, turn: -1.5708 },
      names: [{ name: 'West-gate of Moria' }, { name: 'The Doors of Durin' }],
      view: { distance: 4, tilt: 1.12, heading: -1.5 },
      certainty: 'text',
      lore: [
        'In the sheer cliff at the end of the old road, between two great holly trees, the doors were invisible until the moon shone on them. Then lines of ithildin appeared: an arch, two trees, an anvil and hammer under a crown and seven stars, the star of the house of Fëanor, and the words Ennyn Durin Aran Moria: pedo mellon a minno. Speak, friend, and enter.',
        'Gandalf tried every spell he knew. Then Merry asked what the riddle meant, and Gandalf laughed and spoke the Elvish word for friend, mellon, and the doors swung open. At that moment something reached out of the lake and seized Frodo by the ankle.',
      ],
      sources: ['FR II.4 “A Journey in the Dark”'],
      related: ['watcher-in-the-water', 'stair-falls'],
    },
    {
      id: 'watcher-in-the-water', name: 'The Watcher in the Water', kind: 'lair', at: [-481.1, -440.4], rank: 6,
      certainty: 'text',
      lore: ['A many-armed thing in the dammed lake before the Doors. It took Frodo by the ankle; Sam slashed at it, and the Company ran into the dark. Behind them its arms dragged the doors shut, tore up the holly trees and buried the way in rubble. Bill the pony, sent off by Sam, ran away into the night.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },

    // ---------------------------------------------------------------- beneath the mountains
    {
      id: 'moria-chasm', name: 'The fissure', kind: 'detail', at: [-475, -441.6], rank: 6,
      certainty: 'conjecture',
      lore: ['Early in the dark the passage was cut by a black fissure some seven feet wide, with water gurgling far below. The Men and Elves stepped over it; for the hobbits it was a fearsome leap.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'moria-well', name: 'The well in the guardroom', kind: 'detail', at: [-471, -442.9], rank: 5,
      certainty: 'conjecture',
      lore: ['On the first night they rested in an old guardroom with a well in its floor. Pippin, curious, dropped a stone into it; long after, far below, there was a plunk, and then a tapping began in the depths, tom-tap, tap-tom, as if someone were signalling. Gandalf called him a Fool of a Took, and sent him to take the first watch.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'three-ways', name: 'The three ways', kind: 'detail', at: [-471.5, -442.5], rank: 6,
      certainty: 'conjecture',
      lore: ['An arch with three passages leading on: one going down, one level, one climbing. Gandalf was too weary to choose, and they rested in the guardroom beside it. In the morning he took the right-hand way: the left smelt foul, and it was time they began to climb again.'],
      sources: ['FR II.4 “A Journey in the Dark”'],
    },
    {
      id: 'hall-21', name: 'The Twenty-first Hall', kind: 'stair', at: [-461, -446.6], rank: 5,
      certainty: 'conjecture',
      lore: ['A great hall of the North-end, high in the mountain, where they slept the night of 14 January. In the morning a shaft of daylight came down from a window high in its eastern wall, and they saw for the first time where they were.'],
      sources: ['FR II.4 “A Journey in the Dark”', 'FR II.5 “The Bridge of Khazad-dûm”'],
    },
    {
      id: 'mazarbul', name: 'The Chamber of Mazarbul', kind: 'lair', at: [-460.6, -447.9], rank: 4,
      names: [{ name: 'Chamber of Records' }],
      certainty: 'conjecture',
      lore: [
        'A room off the hall, lit by a shaft of light, with a single oblong block of stone in it: Balin’s tomb, carved in runes BALIN SON OF FUNDIN LORD OF MORIA. Gandalf read from a battered book found there, the record of Balin’s colony, which ended: We cannot get out. They are coming.',
        'Then the drums began, doom, doom, deep below. Orcs and a cave-troll attacked the chamber; Frodo was speared by an orc-chieftain and saved by the mithril-coat under his clothes. As they fled, Gandalf tried to hold the door with a shutting-spell and met a terrible counter-spell from the dark.',
      ],
      sources: ['FR II.5 “The Bridge of Khazad-dûm”'],
    },
    {
      id: 'bridge-of-khazad-dum', name: 'The Bridge of Khazad-dûm', kind: 'event', at: [-449.6, -449.9], rank: 2, priority: 1,
      names: [{ name: 'Durin’s Bridge' }],
      certainty: 'conjecture',
      lore: [
        'A slender arch of stone without kerb or rail, fifty feet long, across a deep chasm near the East-gate: the last defence of the Dwarves, over which only one could pass at a time. The Company crossed it in single file with the Orcs behind them. Then the Balrog came: Durin’s Bane, a great shadow wrapped in fire, with a sword of flame and a whip of many thongs.',
        'Gandalf stood on the bridge alone and would not let it pass. He broke the bridge with his staff; the Balrog fell, but its whip caught his knees and dragged him over the edge. Fly, you fools! he cried, and was gone.',
      ],
      sources: ['FR II.5 “The Bridge of Khazad-dûm”'],
    },
    {
      id: 'dimrill-gate', name: 'The Dimrill Gate', kind: 'gate', at: [-447.6, -449.7], rank: 3,
      names: [{ name: 'The Great Gates' }, { name: 'East-gate of Moria' }],
      certainty: 'text',
      lore: ['The Great Gates of Moria on the east side of the mountains. Through them the Company ran out into the afternoon light of 15 January, and Aragorn led them on down the Dimrill Stair. Only when they were out of bowshot did they stop and weep for Gandalf.'],
      sources: ['FR II.5 “The Bridge of Khazad-dûm”', 'FR II.6 “Lothlórien”'],
    },
    {
      id: 'mirrormere', name: 'The Mirrormere', kind: 'water', at: [-437.7, -446.6], rank: 3,
      names: [{ name: 'Kheled-zâram', lang: 'Khuzdul', meaning: 'Glass-lake' }],
      certainty: 'text',
      lore: ['A long oval lake in the Dimrill Dale, still and deep blue. Gimli took Frodo and Sam down to look into it. They saw the mountains reflected, and above them, though the sun shone, a crown of stars like gems, but not their own faces: the stars of Durin’s crown, which lie in the lake until he wakes.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'durins-stone', name: 'Durin’s Stone', kind: 'statue', at: [-438.6, -447.4], rank: 5,
      model: { type: 'standingStone', size: 1.2 },
      certainty: 'text',
      lore: ['A broken pillar on a green slope above the Mirrormere, carved with worn runes, marking where Durin first looked into the lake and saw the crown of stars above his head.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'silverlode-springs', name: 'The springs of the Silverlode', kind: 'water', at: [-436.2, -445.6], rank: 6,
      certainty: 'text',
      lore: ['Deep icy wells at the head of the dale, where the Silverlode rises. Gimli said their water was cold as ice.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'mithril-revealed', name: 'The mithril-coat', kind: 'detail', at: [-431.5, -444.5], rank: 6,
      certainty: 'conjecture',
      lore: ['A little way down the dale Aragorn stopped to tend the hurt: Sam’s cut forehead, and Frodo’s bruised side. When Frodo took off his jacket the others saw for the first time the shining mail of mithril that Bilbo had given him in Rivendell, worth, said Gandalf earlier, more than the whole Shire and everything in it.'],
      sources: ['FR II.6 “Lothlórien”'],
    },

    // ---------------------------------------------------------------- Lothlórien
    {
      id: 'nimrodel-ford', name: 'The Nimrodel', kind: 'water', at: [-421.8, -444.4], rank: 4,
      certainty: 'conjecture',
      lore: ['Late on the night of 15 January the Company came to the Nimrodel, where Legolas sang of the lost Elf-maiden. They waded across; the cold water seemed to wash the stain of travel and weariness from their limbs.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'haldir-flet', name: 'Haldir’s flet', kind: 'tree', at: [-420.6, -443.1], rank: 5,
      model: { type: 'mallorn', trees: 2, size: 0.5 },
      certainty: 'conjecture',
      lore: [
        'A platform high in a mallorn tree where the Elves Haldir, Rúmil and Orophin kept watch, and where the hobbits slept that night. In the dark a band of Orcs passed below, sniffing.',
        'Later Frodo, awake, heard something climbing the tree and saw two pale eyes looking at him from the branches before it slipped away: Gollum.',
      ],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'silverlode-crossing', name: 'The rope bridge', kind: 'detail', at: [-414, -441], rank: 5,
      certainty: 'conjecture',
      lore: ['On 16 January the Elves took the Company over the Silverlode into the Naith on a bridge of ropes: one to walk on, two at shoulder height to hold. Beyond it Haldir said Gimli must be blindfolded; Aragorn settled the quarrel by having them all go blindfold.'],
      sources: ['FR II.6 “Lothlórien”'],
    },
    {
      id: 'cerin-amroth', name: 'Cerin Amroth', kind: 'mountain', at: [-404, -433], rank: 3,
      model: { type: 'mallorn', trees: 6, size: 0.6 },
      names: [{ name: 'Cerin Amroth', lang: 'Sindarin', meaning: 'Amroth’s mound' }],
      certainty: 'text',
      lore: [
        'A green hill crowned with two rings of trees, the heart of the ancient realm, where King Amroth’s house had stood. The grass was strewn with flowers, the golden elanor and pale niphredil. Frodo, his eyes unbound on 17 January, felt he had stepped into the Elder Days.',
        'Aragorn stood on the hill a long while as if in a dream, holding a golden flower, and said in Elvish: Arwen vanimelda, namárië. Here, the story says, his heart dwelt ever.',
      ],
      sources: ['FR II.6 “Lothlórien”', 'App. A, “The Tale of Aragorn and Arwen”'],
    },
    {
      id: 'caras-galadhon', name: 'Caras Galadhon', kind: 'city', at: [-397, -428.5], rank: 1, priority: 2,
      model: { type: 'mallorn', trees: 12, size: 1.3 },
      names: [{ name: 'Caras Galadhon', lang: 'Sindarin', meaning: 'City of the Trees' }],
      view: { distance: 7, tilt: 1.0, heading: -0.4 },
      certainty: 'text',
      lore: [
        'The city of the Galadhrim, inside a green wall and a deep fosse: great mallorn trees, the greatest in the middle, lit with lamps among their branches. High in the greatest tree was the chamber of Celeborn and Galadriel, who received the Company on the evening of 17 January and asked where Gandalf was.',
        'The Company stayed nearly a month, sleeping in a pavilion under the trees, mourning Gandalf and hearing the Elves’ laments for him, though they could not understand the words.',
      ],
      sources: ['FR II.7 “The Mirror of Galadriel”'],
      related: ['mirror-of-galadriel'],
    },
    {
      id: 'mirror-of-galadriel', name: 'The Mirror of Galadriel', kind: 'water', at: [-396.7, -427.9], rank: 6,
      certainty: 'text',
      lore: [
        'A silver basin on a low pedestal in a green hollow below the city, filled from a stream. Galadriel let Sam and Frodo look. Sam saw the trees of the Shire being felled and the old mill pulled down. Frodo saw the Sea and ships, and then a great Eye, rimmed with fire, searching for him.',
        'Galadriel showed him the ring she wore, Nenya, the Ring of Adamant. Frodo offered her the One Ring. She was tempted, and refused it: I pass the test, she said. I will diminish, and go into the West, and remain Galadriel.',
      ],
      sources: ['FR II.7 “The Mirror of Galadriel”', 'App. B'],
    },
    {
      id: 'the-tongue', name: 'Galadriel’s farewell', kind: 'event', at: [-387.1, -434.9], rank: 4,
      certainty: 'conjecture',
      lore: [
        'On 16 February, at the green point of land where the Silverlode meets the Anduin, the Elves gave the Company boats, grey cloaks, rope and lembas, and Galadriel came in a ship like a swan to say farewell. She gave gifts: to Aragorn a sheath for Andúril and a green stone in a silver brooch; to Boromir a belt of gold; to Merry and Pippin silver belts; to Legolas a bow; to Sam a box of earth from her orchard; to Gimli, who asked for one, three of her golden hairs; to Frodo a phial of crystal holding the light of Eärendil’s star.',
        'As the boats drew away she sang in the ancient tongue of the Elves of the West, of the leaves falling long years like wind.',
      ],
      sources: ['FR II.8 “Farewell to Lórien”'],
    },
  ],

  moments: [
    { date: 'TA 1980', title: 'Durin’s Bane', text: 'Delving for mithril under Caradhras, the Dwarves wake a Balrog. Durin VI is slain, and the next year his son; the Dwarves flee Moria.', places: ['moria'] },
    { date: 'TA 1981', title: 'Nimrodel and Amroth', text: 'Many Elves flee Lórien in fear. Nimrodel is lost in the mountains, and Amroth drowns waiting for her.', places: ['nimrodel-ford', 'cerin-amroth'] },
    { date: 'TA 2989', title: 'Balin goes to Moria', text: 'Balin leads a company of Dwarves from Erebor to retake Khazad-dûm.', places: ['moria', 'dimrill-gate'] },
    { date: 'TA 2994', title: 'Balin dies', text: 'Balin is slain by an orc-arrow in the Dimrill Dale; the colony is destroyed.', places: ['mazarbul', 'dimrill-dale'] },
    { date: 'TA 3019-01-11', title: 'Snow on Caradhras', text: 'The mountain defeats the Company.', places: ['caradhras', 'snow-ledge'] },
    { date: 'TA 3019-01-13', title: 'A journey in the dark', text: 'Wolves at dawn; the Doors of Durin at nightfall.', places: ['wolf-knoll', 'west-gate'] },
    { date: 'TA 3019-01-15', title: 'The Bridge of Khazad-dûm', text: 'Gandalf falls with the Balrog. The Company escapes into the Dimrill Dale and reaches the Nimrodel at night.', places: ['bridge-of-khazad-dum', 'mazarbul', 'dimrill-gate'] },
    { date: 'TA 3019-01-17', title: 'Caras Galadhon', text: 'The Company comes before Celeborn and Galadriel.', places: ['cerin-amroth', 'caras-galadhon'] },
    { date: 'TA 3019-02-14', title: 'The Mirror of Galadriel', text: 'Frodo offers Galadriel the Ring. She refuses it.', places: ['mirror-of-galadriel'] },
  ],
};
