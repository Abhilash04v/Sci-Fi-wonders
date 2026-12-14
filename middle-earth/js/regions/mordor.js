// MORDOR, the Land of Shadow.
//
// A region file is plain data: the atlas engine reads it and draws it. Coordinates are miles in the
// shared world frame (x east, y south, origin at Minas Tirith; see js/atlas/world.js). Dates use the
// reckoning in js/atlas/reckoning.js ('SA 1600', 'TA 3019-03-25').
//
// What each list holds:
//   terrain    raw ground operations (js/atlas/heightfield.js)
//   ranges     mountain ranges: a crest line and its `ridge` shape(s); named and selectable
//   rivers     a course, an optional `carve` (the valley it cuts), and a name
//   lakes      still water: a shore line and a water level in feet
//   roads      lines over the land; `certainty: 'conjecture'` draws them dashed
//   areas      named districts, with the `ground` they are made of (ash, fields, pits...)
//   places     everything with a pin. `kind` picks the glyph and layer, `rank` 1..5 how far out it shows,
//              `model` an optional 3D landmark, `history` how it changes over the years
//   journeys   dated stops, played back on the map
//   moments    stops on the timeline
//   atmosphere weather by date (the Great Darkness, the clearing wind)
//
// Lore is retold in this map's own words. Where the books are silent and the map has had to guess
// (the course of a road, the place of an unnamed camp) the entry says so with `certainty`.
//
// Sources are given as book and chapter: FR = The Fellowship of the Ring, TT = The Two Towers,
// RK = The Return of the King (Book.Chapter), App. = its Appendices, Sil. = The Silmarillion,
// UT = Unfinished Tales.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

// ------------------------------------------------------------------ shapes
const EPHEL_WEST = [[48, -99], [50, -90], [52, -78], [54, -64], [55, -50], [56, -36], [57, -24], [58, -14], [58.5, -6], [59.5, 2], [60, 14], [60.5, 28], [61.5, 44], [63.5, 60], [66, 76], [71, 92], [79, 106], [92, 118]];
const EPHEL_SOUTH = [[79, 106], [92, 118], [112, 127], [138, 132], [168, 135], [200, 138], [232, 142], [264, 146], [296, 148], [326, 146], [356, 141], [384, 134], [408, 125], [428, 116]];
const EPHEL = [...EPHEL_WEST.slice(0, -1), ...EPHEL_SOUTH.slice(1)];
const LITHUI = [[55, -110], [62, -112], [72, -111], [82, -107], [92, -104], [105, -104], [120, -103], [140, -102], [160, -103], [185, -106], [215, -110], [250, -115], [285, -120], [320, -124], [355, -127], [390, -130], [425, -132], [458, -133]];
const MORGAI = [[70, -16], [72, -27], [73.5, -39], [75.5, -51], [78.5, -63], [82, -73], [85.5, -80]];

const MORDOR = [[44, -104], [50, -114], [70, -118], [100, -114], [140, -112], [180, -116], [220, -122], [260, -127], [300, -132], [340, -136], [380, -140], [420, -142], [462, -142], [466, -100], [462, -40], [455, 20], [445, 80], [430, 120], [400, 140], [360, 154], [320, 158], [280, 156], [240, 152], [200, 148], [160, 145], [120, 140], [90, 128], [72, 110], [62, 90], [56, 60], [52, 30], [50, 0], [48, -30], [46, -60], [44, -90]];
const INNER = [[60, -100], [80, -104], [120, -98], [170, -98], [220, -104], [280, -112], [340, -118], [400, -122], [450, -120], [455, -40], [448, 20], [438, 80], [420, 112], [380, 128], [320, 136], [260, 134], [200, 128], [140, 122], [96, 108], [78, 88], [70, 60], [66, 30], [64, 0], [63, -30], [61, -60], [60, -86]];
const GORGOROTH = [[70, -80], [84, -84], [96, -92], [120, -96], [150, -95], [166, -90], [178, -80], [186, -62], [188, -40], [182, -18], [168, -2], [146, 8], [120, 10], [96, 4], [80, -6], [72, -20], [70, -40], [70, -60]];
const UDUN = [[56, -104], [60, -109], [70, -110], [80, -106], [87, -100], [89, -90], [86, -84], [80, -86], [72, -88], [64, -90], [58, -96]];
const LITHLAD = [[175, -110], [220, -114], [260, -119], [300, -124], [340, -128], [380, -131], [420, -133], [455, -128], [455, -80], [420, -70], [380, -66], [330, -62], [280, -58], [240, -56], [205, -60], [188, -75], [178, -92]];
const NURN = [[98, 40], [130, 25], [170, 10], [205, 0], [240, -10], [280, -20], [330, -26], [380, -28], [430, -20], [455, 20], [445, 80], [420, 118], [380, 132], [330, 140], [280, 140], [230, 136], [180, 132], [130, 125], [100, 110], [84, 90], [80, 70], [86, 52]];
const NURNEN = [[205, 40], [218, 30], [238, 26], [258, 30], [275, 24], [296, 27], [318, 34], [332, 46], [330, 60], [318, 72], [298, 78], [280, 84], [258, 82], [238, 76], [220, 70], [208, 58]];
const MORGUL_VALE = [[38, -8.5], [44, -9], [50, -9.2], [55, -8], [58, -5.5], [56, -3], [50, -3.2], [44, -3.4], [38, -3.8]];

export default {
  id: 'mordor',
  name: 'Mordor',
  title: 'The Land of Shadow',
  about: 'The realm Sauron walled with mountains: the ash plain of Gorgoroth and the burning Mountain, the Dark Tower on its spur of the Ash Mountains, the guarded passes, and the slave-fields of Nurn about a bitter inland sea.',
  bounds: { x0: 40, y0: -145, x1: 466, y1: 160 },
  home: { x: 180, y: -5, tilt: 0.55, heading: 0 },

  terrain: [
    { op: 'area', poly: INNER, feet: 1500, edge: 14, noise: { feet: 200, scale: 30 } },
    { op: 'area', poly: GORGOROTH, feet: 2150, edge: 10, noise: { feet: 160, scale: 18 } },
    { op: 'area', poly: UDUN, feet: 1250, edge: 5 },
    { op: 'area', poly: LITHLAD, feet: 1350, edge: 14, noise: { feet: 120, scale: 24 } },
    { op: 'ramp', poly: NURN, from: [200, -10, 1250], to: [262, 90, 650], edge: 18 },
    { op: 'hills', poly: [[96, 96], [150, 60], [190, 100], [150, 128], [104, 120]], feet: 500, scale: 10 },
    { op: 'hills', poly: [[350, 70], [420, 40], [440, 100], [400, 125], [350, 110]], feet: 450, scale: 10 },
    { op: 'cone', at: [125, -45], base: { radius: 11, feet: 3000 }, cone: { radius: 4.2, feet: 1500 }, crater: { radius: 0.9, depth: 380 } },
    // valleys and passes cut through the ranges
    { op: 'carve', path: [[40, -5.5], [46, -6], [51, -6.2], [55.5, -5.6]], width: 4, floor: [900, 1450, 1900, 2400], bank: 700 },
    { op: 'carve', path: [[55.5, -5.6], [58, -4.4], [60.5, -3.2], [63, -3], [66, -4]], width: 2.2, floor: [2400, 3700, 4600, 3700, 2700], bank: 500 },
    { op: 'carve', path: [[54.5, -8.4], [56.5, -9.8], [58.3, -11.2], [59.7, -12.2], [61.3, -12.9], [63.2, -13.4], [65.2, -14.6]], width: 1.5, floor: [1900, 3300, 4600, 5500, 5100, 4300, 3000], bank: 400 },
    { op: 'carve', path: [[47.4, -108], [49.6, -106.1], [52, -104.2], [56, -101], [60, -98.5], [64, -96.5]], width: 3.2, floor: [760, 950, 1100, 1250, 1300, 1280], bank: 600 },
    { op: 'carve', path: [[83, -86], [86, -84], [88.5, -82.6], [92, -80.5], [96, -78]], width: 2.6, floor: [1350, 1550, 1750, 1950, 2100], bank: 500 },
    { op: 'carve', path: [[65.5, -15], [67, -27], [68.6, -39], [70.5, -51], [73.5, -63], [77, -73], [80, -79]], width: 2.6, floor: [3000, 2750, 2600, 2450, 2250, 2000, 1750], bank: 500 },
    { op: 'pits', poly: GORGOROTH, count: 160, radius: [1.2, 2.8], depth: 150, seed: 5 },
    { op: 'noise', feet: 80, scale: 3, poly: MORDOR, edge: 10 },
    // fire: lava down the Mountain's flanks, forges in Udûn, the glare under the Dark Tower
    { op: 'paint', path: [[125, -45], [123.5, -42], [121.5, -38.5], [119, -35]], width: 0.3, channel: 'heat', value: 1, edge: 0.7 },
    { op: 'paint', path: [[125, -45], [127.4, -43.2], [130.2, -40.8], [132, -39.6]], width: 0.25, channel: 'heat', value: 0.85, edge: 0.6 },
    { op: 'paint', path: [[125, -45], [123, -47.6], [121.4, -49]], width: 0.25, channel: 'heat', value: 0.8, edge: 0.6 },
    { op: 'paint', path: [[125, -45], [126.2, -48.3], [127, -50.5]], width: 0.2, channel: 'heat', value: 0.75, edge: 0.5 },
    { op: 'paint', poly: [[124.2, -45.8], [125.8, -45.8], [125.8, -44.2], [124.2, -44.2]], channel: 'heat', value: 1, edge: 0.6 },
    { op: 'paint', poly: [[66, -97], [74, -97], [74, -92], [66, -92]], channel: 'heat', value: 0.35, edge: 2, noise: 0.8 },
    { op: 'paint', poly: [[156, -75], [161, -75], [161, -71], [156, -71]], channel: 'heat', value: 0.3, edge: 1 },
  ],

  ranges: [
    {
      id: 'ephel-duath', name: 'Ephel Dúath', kind: 'mountain', rank: 1,
      names: [{ name: 'Ephel Dúath', lang: 'Sindarin', meaning: 'Fence of Shadow' }, { name: 'Mountains of Shadow', lang: 'English' }],
      path: EPHEL,
      ridge: [
        { path: EPHEL_WEST, feet: 6800, width: 12, asym: 0.42, rough: 0.72, profile: [0.8, 1, 1.05, 1.1, 1, 0.95, 0.9, 0.95], taper: 6, seed: 1 },
        { path: EPHEL_SOUTH, feet: 6200, width: 13, rough: 0.7, profile: [0.95, 1, 0.95, 0.9, 0.85, 0.8, 0.65, 0.4], taper: 30, seed: 2 },
        { path: [[54, -92], [60, -89], [66, -87], [72, -86], [80, -84.5]], feet: 2400, width: 4.5, rough: 0.6, taper: 3, seed: 6 },
      ],
      labels: [{ t: 0.07, minPx: 0.8 }, { t: 0.2 }, { t: 0.62 }],
      certainty: 'text',
      facts: [['Length', 'about 600 miles, as drawn here'], ['Height', 'not given; drawn here at up to about 7,500 ft']],
      lore: [
        'The western and southern wall of Mordor: a fence of dark mountains running south from the Black Gate past the Morgul Vale, then turning east to shut in Nurn. On its western side lies green Ithilien; on its inner side the land falls steeply to the trench below the Morgai.',
        'Only a few ways cross it. The road from Minas Morgul climbs to the Morgul Pass; north of the vale the Stairs climb to Cirith Ungol, the Pass of the Spider, where the Tower of Cirith Ungol keeps watch on the far side. Long before Sauron came, Shelob had made her lair in these mountains.',
      ],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”', 'RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'ered-lithui', name: 'Ered Lithui', kind: 'mountain', rank: 1,
      names: [{ name: 'Ered Lithui', lang: 'Sindarin', meaning: 'Ash Mountains' }, { name: 'The Ashen Mountains' }],
      path: LITHUI,
      ridge: [
        { path: LITHUI, feet: 8000, width: 14, rough: 0.75, profile: [0.75, 1, 1.05, 1, 0.95, 0.9, 0.8, 0.6, 0.45], taper: 20, seed: 3 },
        { path: [[160, -104], [160, -92], [159, -80]], feet: 2700, width: 6, rough: 0.5, taper: 3, seed: 4 },
        { path: [[86, -104], [89, -96], [90.5, -88]], feet: 2500, width: 5, rough: 0.55, taper: 3, seed: 5 },
      ],
      labels: [{ t: 0.3 }, { t: 0.72 }],
      certainty: 'text',
      facts: [['Length', 'about 400 miles, as drawn here'], ['Height', 'not given; drawn here at up to about 8,500 ft']],
      lore: [
        'The northern wall of Mordor, grey with ash. At its western end it meets the Ephel Dúath at Cirith Gorgor, and the Black Gate closes the gap between them. Inside, a spur runs south to almost meet the Morgai at the Isenmouthe; further east another spur carries Barad-dûr.',
        'At its feet on the inner side lies Lithlad, the Plain of Ashes. Beyond it to the north are the Brown Lands, the Dagorlad and the roads to Rhûn.',
      ],
      sources: ['TT IV.3 “The Black Gate is Closed”', 'RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'morgai', name: 'The Morgai', kind: 'mountain', rank: 3,
      names: [{ name: 'Morgai', lang: 'Sindarin', meaning: 'Black Fence' }],
      path: MORGAI,
      ridge: { feet: 1900, width: 4.6, rough: 0.8, freq: 0.16, taper: 4, seed: 7 },
      labels: [{ t: 0.45, minPx: 2.5 }],
      certainty: 'text',
      lore: [
        'An inner fence inside the Ephel Dúath, lower than the mountains but black, broken and fanged. Between the two lies a deep trough, and down it Frodo and Sam crept north after their escape from the Tower of Cirith Ungol, unseen by the camps on the plain beyond.',
        'It is one of the last places in Mordor where anything grows: low scrubby trees, coarse grey grass, writhing brambles with long stabbing thorns, and swarms of biting midges and flies, some marked with a red eye-shaped blotch.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”'],
    },
  ],

  rivers: [
    { id: 'nurn-river-north', name: 'A river of Nurn', path: [[300, -58], [297, -32], [292, -6], [288, 14], [286, 26]], carve: { width: 1.4, floor: [1300, 1050, 850, 650, 540] }, labels: [{ t: 0.45, text: 'unnamed river', minPx: 7 }], certainty: 'maps',
      lore: ['Tolkien’s maps show several streams running into the Sea of Núrnen from the hills about it. None is ever named, and the books say nothing more of them.'], sources: ['Map of Rohan, Gondor and Mordor (RK)'] },
    { id: 'nurn-river-west', name: 'A river of Nurn', path: [[120, 108], [150, 94], [180, 80], [205, 62]], carve: { width: 1.4, floor: [900, 760, 640, 540] }, labels: [{ t: 0.5, text: 'unnamed river', minPx: 7 }], certainty: 'maps',
      lore: ['One of the unnamed streams that feed the bitter sea. Its waters, and the slaves who worked the fields beside it, fed the armies of Mordor.'], sources: ['Map of Rohan, Gondor and Mordor (RK)'] },
    { id: 'nurn-river-south', name: 'A river of Nurn', path: [[250, 140], [255, 120], [258, 100], [262, 83]], carve: { width: 1.3, floor: [1100, 800, 640, 540] }, labels: [{ t: 0.5, text: 'unnamed river', minPx: 7 }], certainty: 'maps',
      lore: ['A stream from the southern arm of the Ephel Dúath, running north into the Sea of Núrnen.'], sources: ['Map of Rohan, Gondor and Mordor (RK)'] },
    { id: 'nurn-river-east', name: 'A river of Nurn', path: [[330, 140], [322, 118], [314, 98], [306, 79]], carve: { width: 1.3, floor: [1000, 760, 620, 540] }, labels: [{ t: 0.5, text: 'unnamed river', minPx: 7 }], certainty: 'maps',
      lore: ['A stream from the southern mountains into the Sea of Núrnen. The sea has no outflow that the maps show: whatever runs into it stays, and turns bitter.'], sources: ['Map of Rohan, Gondor and Mordor (RK)'] },
  ],

  lakes: [
    {
      id: 'nurnen', name: 'Sea of Núrnen', kind: 'water', rank: 1, poly: NURNEN, level: 540, depth: 260, shore: 4, tint: '#1e2320',
      names: [{ name: 'Núrnen', lang: 'Sindarin', meaning: 'Sad Water' }, { name: 'Lake Núrnen' }],
      label: { maxPx: 30 },
      certainty: 'text',
      facts: [['Water', 'bitter; it has no outlet to the sea'], ['Size', 'about 130 miles long, as drawn here']],
      lore: [
        'An inland sea in the south of Mordor whose waters are bitter. Around it lay Nurn, the great slave-worked fields that fed Sauron’s armies.',
        'After the War of the Ring, King Elessar freed the slaves of Mordor and gave them all the lands about Lake Núrnen to be their own.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”', 'RK VI.5 “The Steward and the King”'],
    },
  ],

  roads: [
    {
      id: 'road-morgul-pass', name: 'Road over the Morgul Pass', path: [[51, -6.2], [55.5, -5.6], [58, -4.4], [60.5, -3.2], [63, -3], [66, -4]], certainty: 'text', labels: [{ t: 0.6, minPx: 9 }],
      lore: ['Beyond Minas Morgul the road climbed on into the mountains to the high pass, and over it into Mordor. It was the main way between the Morgul Vale and the plain of Gorgoroth.'], sources: ['TT IV.8 “The Stairs of Cirith Ungol”'],
    },
    {
      id: 'road-gorgoroth', name: 'Road across Gorgoroth', path: [[66, -4], [76, -9], [88, -16], [100, -24], [110, -32], [117, -38]], certainty: 'conjecture', labels: [{ t: 0.5, minPx: 5 }],
      lore: ['Where the road from the Morgul Pass ran once it came down into Gorgoroth is not told. It is drawn here towards the Mountain and the roads to the Dark Tower.'], sources: [],
    },
    {
      id: 'road-tower-down', name: 'Road from the Tower', path: [[62.4, -12.9], [64.4, -13.6], [66.4, -15.4], [69, -14], [72, -12]], certainty: 'conjecture', labels: [{ t: 0.5, minPx: 12 }],
      lore: ['From the gate of the Tower of Cirith Ungol a road wound down into Mordor. Frodo and Sam followed it a little way after their escape, then left it for the trench below the Morgai when they heard pursuit. Its course beyond that point is a guess.'], sources: ['RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'road-udun', name: 'Road through Udûn', path: [[52, -104.4], [57, -101], [63, -97], [70, -93.5], [77, -89.5], [83, -86], [87, -83.5]], certainty: 'text', labels: [{ t: 0.55, minPx: 6 }],
      lore: ['The way from the Black Gate across the dale of Udûn to the Isenmouthe and the plain beyond: the road along which Sauron’s armies poured out to the Morannon.'], sources: ['RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'road-durthang', name: 'Road from Durthang', path: [[64.5, -88.5], [69, -86.2], [74, -83.6], [79, -81.6], [84, -81.6], [87, -83.4]], certainty: 'text', labels: [{ t: 0.5, minPx: 8 }],
      lore: ['The Tale of Years says it was on the road from Durthang to Udûn that Frodo and Sam, coming out of the Morgai, were overtaken by a company of orcs and driven along with them towards the Isenmouthe.'], sources: ['App. B, 18 March 3019', 'RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'road-barad-dur', name: 'Road to Barad-dûr', path: [[88, -82], [98, -80], [110, -79], [122, -78], [134, -77], [146, -75], [156, -72]], certainty: 'text', labels: [{ t: 0.4, minPx: 4 }],
      lore: ['A road ran east from the Isenmouthe along the northern edge of Gorgoroth to the Dark Tower. After slipping away from the orcs, Frodo and Sam followed it for three days, then turned south across the open plain to the Mountain.'], sources: ['App. B, 19–22 March 3019', 'RK VI.3 “Mount Doom”'],
    },
    {
      id: 'sauron-road', name: 'Sauron’s Road', path: [[157, -71], [150, -64], [142, -56], [136, -50.5], [132.5, -47.5], [130.4, -46.3], [129.2, -44.2], [128, -43.4], [126.9, -44.2], [126.4, -45]], certainty: 'text', labels: [{ t: 0.35, minPx: 4 }],
      names: [{ name: 'Sauron’s Road' }],
      lore: [
        'A raised road ran from the great gate of Barad-dûr across the plain to the Mountain, then climbed its side in long loops to the door of the Sammath Naur. Fire from the Mountain often broke it, and it was always being mended.',
        'On their last morning Frodo and Sam came on it below the door, and it carried them up the last of the way.',
      ],
      sources: ['RK VI.3 “Mount Doom”'],
    },
    {
      id: 'road-nurn', name: 'Road to Nurn', path: [[156, -70], [168, -52], [182, -32], [196, -12], [208, 8], [216, 24]], certainty: 'conjecture', labels: [{ t: 0.5, minPx: 4 }],
      lore: ['The books tell of great roads by which food and slaves came up from Nurn to feed the armies gathered in Gorgoroth. Their courses are not traced; this is a guess at the main one.'], sources: ['RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'road-east', name: 'Roads east', path: [[160, -74], [190, -80], [230, -86], [270, -92], [310, -96], [350, -98], [390, -96], [430, -92], [464, -88]], certainty: 'conjecture', labels: [{ t: 0.55, minPx: 3 }],
      lore: ['Long roads led out of Mordor to the tributary lands of the East and South, by which Easterlings and Southrons came to Sauron’s muster. Their course is a guess.'], sources: ['RK VI.2 “The Land of Shadow”'],
    },
  ],

  areas: [
    {
      id: 'mordor', name: 'Mordor', kind: 'region', poly: MORDOR, label: { at: [270, -30], size: 'xxl', maxPx: 1.25 },
      names: [{ name: 'Mordor', lang: 'Sindarin', meaning: 'Black Land' }, { name: 'The Land of Shadow' }, { name: 'The Black Land' }, { name: 'The Nameless Land' }],
      ground: [{ channel: 'ash', value: 1, edge: 6, noise: 0.35 }],
      certainty: 'text',
      facts: [['Ruled by', 'Sauron, from about SA 1000 to TA 3019'], ['Walls', 'the Ephel Dúath on the west and south, the Ered Lithui on the north']],
      lore: [
        'A land walled on three sides by mountains, chosen by Sauron for his stronghold in the Second Age, close to the fire of Orodruin. There he built Barad-dûr and forged the One Ring.',
        'Twice he was thrown down and twice he came back to it: after the Last Alliance in the Second Age, and in the late Third Age, when he returned openly and rebuilt the Dark Tower. When the Ring was destroyed on 25 March 3019, his realm fell with it.',
      ],
      sources: ['Sil. “Of the Rings of Power and the Third Age”', 'App. B'],
    },
    {
      id: 'gorgoroth', name: 'Gorgoroth', kind: 'plain', poly: GORGOROTH, label: { at: [112, -20], size: 'xl', minPx: 0.9, maxPx: 10 },
      names: [{ name: 'Gorgoroth', lang: 'Sindarin', meaning: 'Dread, terror (the same name was given to mountains in the First Age)' }, { name: 'The Plateau of Gorgoroth' }],
      ground: [{ channel: 'pits', value: 1, edge: 8, noise: 0.4 }],
      certainty: 'text',
      lore: [
        'The high, barren plateau in the north-west of Mordor, with the Mountain of Fire standing alone in its midst. Seen from the Morgai it was a land of dust and ash, pocked everywhere with holes, as if a shower of great stones had fallen on it while it was still soft mud.',
        'In the War of the Ring it was covered with camps and armouries, long roads and smoking pits, and the slow-moving lines of troops on the march.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”', 'RK VI.3 “Mount Doom”'],
    },
    {
      id: 'udun', name: 'Udûn', kind: 'vale', poly: UDUN, label: { at: [72, -100], size: 'm', minPx: 2.6, maxPx: 22 },
      names: [{ name: 'Udûn', lang: 'Sindarin', meaning: 'Hell. It was also the name of Morgoth’s ancient fortress, Utumno: Gandalf calls the Balrog “flame of Udûn”' }],
      ground: [{ channel: 'scree', value: 0.3, edge: 2 }],
      certainty: 'text',
      lore: [
        'A deep dale inside the Black Gate, ringed by mountains, between the Morannon and the Isenmouthe. It was tunnelled and full of armouries, so that the servants of Mordor could hold the Black Gate and pour out through it.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'lithlad', name: 'Lithlad', kind: 'plain', poly: LITHLAD, label: { at: [320, -92], size: 'l', minPx: 0.9, maxPx: 10 },
      names: [{ name: 'Lithlad', lang: 'Sindarin', meaning: 'Plain of Ashes' }],
      ground: [{ channel: 'scree', value: 0.2, edge: 6, noise: 0.6 }],
      certainty: 'maps',
      lore: ['A plain along the inner foot of the Ash Mountains, east of Barad-dûr. It is named on the maps and in the index, and almost nothing else is told of it.'],
      sources: ['Map of Rohan, Gondor and Mordor (RK)'],
    },
    {
      id: 'nurn', name: 'Nurn', kind: 'plain', poly: NURN, label: { at: [165, 82], size: 'xl', minPx: 0.9, maxPx: 10 },
      names: [{ name: 'Nurn', lang: 'Sindarin', meaning: 'probably “mournful”, from the same root as Núrnen, “sad water”' }],
      ground: [{ channel: 'ash', value: 0.42, mode: 'set', edge: 16, noise: 0.5 }, { channel: 'fields', value: 0.85, edge: 16, noise: 0.5 }],
      certainty: 'text',
      lore: [
        'The southern part of Mordor, around the Sea of Núrnen. Its great fields were worked by slaves, and with the long wagon-trains that came up the roads from tributary lands in the East and South they fed the hosts gathered in Gorgoroth.',
        'When the war was over, the slaves were freed and the land around Lake Núrnen was given to them.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”', 'RK VI.5 “The Steward and the King”'],
    },
    {
      id: 'morgul-vale', name: 'Morgul Vale', kind: 'vale', poly: MORGUL_VALE, label: { at: [45, -6.2], text: 'Imlad Morgul', size: 's', minPx: 7, maxPx: 60 },
      names: [{ name: 'Imlad Morgul', lang: 'Sindarin', meaning: 'Valley of Black Sorcery' }, { name: 'Morgul Vale' }, { name: 'The Valley of Living Death' }],
      ground: [{ channel: 'pale', value: 1, edge: 1.5 }, { channel: 'ash', value: 0.25, mode: 'set', edge: 1.5 }, { channel: 'growth', value: 0.35, edge: 1.5 }],
      certainty: 'text',
      lore: [
        'A deep valley running into the Ephel Dúath from Ithilien, with Minas Morgul on its northern side. Its meadows were full of pale white flowers, luminous and beautiful but horrible, with a faint smell of the charnel-house, and the Morgulduin ran through them cold and foul.',
        'After the war King Elessar ruled that Minas Ithil in the Morgul Vale should be utterly destroyed, and that though it might one day be made clean, no one should live there for many long years.',
      ],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”', 'RK VI.5 “The Steward and the King”'],
    },
  ],

  places: [
    // ---------------------------------------------------------- the great works
    {
      id: 'barad-dur', name: 'Barad-dûr', kind: 'fortress', at: [158.5, -73], rank: 1, priority: 3,
      names: [{ name: 'Barad-dûr', lang: 'Sindarin', meaning: 'Dark Tower' }, { name: 'Lugbúrz', lang: 'Black Speech', meaning: 'Dark Tower' }, { name: 'The Dark Tower' }],
      model: { type: 'darkTower', size: 1.25 },
      view: { distance: 30, tilt: 1.02, heading: -0.7 },
      history: [
        H('SA 1000', 'SA 1600', 'building', { note: 'Being raised by Sauron (c. SA 1000 to 1600).' }),
        H('SA 1600', 'SA 3262', 'standing', { note: 'Complete. Sauron rules from it.' }),
        H('SA 3262', 'SA 3320', 'standing', { note: 'Its master is away in Númenor, at first a prisoner, then the king’s counsellor.' }),
        H('SA 3320', 'SA 3434', 'standing', { note: 'Sauron returns to it after the Downfall of Númenor.' }),
        H('SA 3434', 'SA 3441', 'standing', { note: 'Besieged by the Last Alliance.' }),
        H('SA 3441', 'TA 2951', 'ruin', { note: 'Thrown down. Its foundations remain, for they were made with the power of the Ring.' }),
        H('TA 2951', 'TA 3019-03-25', 'standing', { eye: true, note: 'Rebuilt. The Eye looks out from its highest window.' }),
        H('TA 3019-03-25', null, 'fallen', { note: 'Fallen in ruin at the destruction of the Ring.' }),
      ],
      certainty: 'text',
      facts: [['Built', 'c. SA 1000 to 1600; rebuilt from TA 2951'], ['Stands on', 'a spur of the Ered Lithui'], ['Thrown down', 'SA 3441 and TA 3019']],
      lore: [
        'Sauron’s fortress, the greatest stronghold of his power, raised on a spur of the Ash Mountains on the eastern side of Gorgoroth. Its foundations were laid with the power of the One Ring, so when the Last Alliance threw it down at the end of the Second Age the foundations could not be destroyed, and when Sauron came back in the Third Age he built it again on them.',
        'From its highest window the Eye looked out over Mordor. In Galadriel’s Mirror Frodo saw that Eye, rimmed with fire, searching for him. Orcs called the tower Lugbúrz. Its lieutenant was the Mouth of Sauron, and its smithies forged Grond, the great ram that broke the gate of Minas Tirith.',
        'When Gollum fell into the Fire with the Ring, the towers and battlements of Barad-dûr fell in ruin, and the Nazgûl, flying back to the Mountain, were caught in the fire and destroyed.',
      ],
      sources: ['FR II.7 “The Mirror of Galadriel”', 'RK V.4 “The Siege of Gondor”', 'RK VI.3 “Mount Doom”', 'Sil. “Of the Rings of Power and the Third Age”', 'App. B'],
      related: ['window-of-the-eye', 'grond-smithies', 'ithil-stone', 'siege-of-barad-dur', 'sauron-road'],
    },
    {
      id: 'morannon', name: 'The Black Gate', kind: 'gate', at: [51.6, -104.6], rank: 1, priority: 2,
      names: [{ name: 'Morannon', lang: 'Sindarin', meaning: 'Black Gate' }, { name: 'The Black Gate' }],
      model: { type: 'wall', path: [[47.6, -101.2], [50, -103.4], [51.6, -104.6], [53.4, -106.2], [55.6, -108.2]], gateAt: 2, towers: [0, 4], height: 0.5, towerHeight: 0.9, size: 1 },
      view: { distance: 24, tilt: 1.0, heading: 2.35 },
      history: [H(null, 'TA 3019-03-25', 'standing'), H('TA 3019-03-25', null, 'fallen', { note: 'Its rampart crumbled and the gate was hurled down at the Downfall.' })],
      certainty: 'text',
      facts: [['Closes', 'Cirith Gorgor, between the Ephel Dúath and the Ered Lithui'], ['Fell', '25 March 3019']],
      lore: [
        'Across the mouth of Cirith Gorgor, from cliff to cliff, Sauron built a rampart of stone with a single gate of iron, and sentinels walked its battlements without rest. On the hills either side stood the Towers of the Teeth. The books do not say when it was first raised; it is shown at all dates before its fall.',
        'Frodo, Sam and Gollum came here first, and lay hidden while an army of Easterlings marched in. Seeing no way through, Frodo let Gollum lead them south to another way. On 25 March 3019 the Host of the West stood before this gate; the Mouth of Sauron came out to parley, and the armies of Mordor came out behind him. When the Ring perished the rampart crumbled and the gate was thrown down.',
      ],
      sources: ['TT IV.3 “The Black Gate is Closed”', 'RK V.10 “The Black Gate Opens”', 'RK VI.4 “The Field of Cormallen”'],
      related: ['narchost', 'carchost', 'cirith-gorgor', 'slag-hills', 'mouth-parley'],
    },
    {
      id: 'narchost', name: 'Narchost', kind: 'tower', at: [47.2, -100.6], rank: 3,
      names: [{ name: 'Narchost', lang: 'Sindarin', meaning: '…-fortress; the first part is uncertain' }, { name: 'Towers of the Teeth (western)' }],
      model: { type: 'tower', height: 1.1, size: 0.8, light: '#ff9a4a' },
      history: [
        H('TA 1', 'TA 1636', 'standing', { circa: true, note: 'Built by Gondor early in the Third Age to watch Mordor.' }),
        H('TA 1636', 'TA 1980', 'standing', { lit: false, note: 'Left empty after the Great Plague.' }),
        H('TA 1980', 'TA 3019-03-25', 'standing', { note: 'Held by Sauron’s servants.' }),
        H('TA 3019-03-25', null, 'fallen', { note: 'Fell at the Downfall.' }),
      ],
      certainty: 'text',
      lore: [
        'The western of the two Towers of the Teeth, on the hill at the end of the Ephel Dúath beside the Black Gate. Gondor built the Teeth after Sauron’s overthrow to keep watch on Mordor; after the watch failed they fell into his hands and their windows looked out on every side.',
        'At the Downfall the Towers of the Teeth swayed, tottered and fell.',
      ],
      sources: ['TT IV.3 “The Black Gate is Closed”', 'RK VI.4 “The Field of Cormallen”'],
      related: ['carchost', 'morannon'],
    },
    {
      id: 'carchost', name: 'Carchost', kind: 'tower', at: [56.0, -108.6], rank: 3,
      names: [{ name: 'Carchost', lang: 'Sindarin', meaning: 'Fang Fort' }, { name: 'Towers of the Teeth (eastern)' }],
      model: { type: 'tower', height: 1.1, size: 0.8, light: '#ff9a4a' },
      history: [
        H('TA 1', 'TA 1636', 'standing', { circa: true, note: 'Built by Gondor early in the Third Age to watch Mordor.' }),
        H('TA 1636', 'TA 1980', 'standing', { lit: false, note: 'Left empty after the Great Plague.' }),
        H('TA 1980', 'TA 3019-03-25', 'standing', { note: 'Held by Sauron’s servants.' }),
        H('TA 3019-03-25', null, 'fallen', { note: 'Fell at the Downfall.' }),
      ],
      certainty: 'text',
      lore: ['The eastern of the Towers of the Teeth, on the last hill of the Ered Lithui. Its name means Fang Fort.'],
      sources: ['TT IV.3 “The Black Gate is Closed”', 'App. A'],
      related: ['narchost', 'morannon'],
    },
    {
      id: 'isenmouthe', name: 'The Isenmouthe', kind: 'gate', at: [87.2, -83.6], rank: 2,
      names: [{ name: 'Isenmouthe', meaning: 'Iron mouth' }, { name: 'Carach Angren', lang: 'Sindarin', meaning: 'Iron Jaws' }],
      model: { type: 'wall', path: [[84.5, -80.5], [86, -82.4], [87.2, -83.8], [88.6, -85.8], [90, -88]], gateAt: 2, towers: [0, 4], height: 0.4, towerHeight: 0.8, size: 0.9 },
      certainty: 'text',
      lore: [
        'The narrow inner gap between Udûn and Gorgoroth, where a spur of the Ash Mountains almost meets the northern end of the Morgai. It was closed by a great dike and rampart, with a deep trench crossed by a single bridge, and towers on the hills either side.',
        'Frodo and Sam were driven here among a company of orcs. At the meeting of roads before the gate the companies jammed together in confusion, and the two hobbits slipped away in the dark.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['udun', 'escape-isenmouthe', 'camps-isenmouthe'],
    },
    {
      id: 'durthang', name: 'Durthang', kind: 'fortress', at: [64.5, -88.5], rank: 3,
      names: [{ name: 'Durthang', lang: 'Sindarin', meaning: 'Dark Oppression' }],
      model: { type: 'castle', size: 0.8, light: '#ff8a3a' },
      history: [
        H('TA 1', 'TA 1636', 'standing', { circa: true, lit: false, note: 'A castle of Gondor.' }),
        H('TA 1636', null, 'standing', { note: 'An orc-hold.' }),
      ],
      certainty: 'text',
      lore: ['An old castle built by Gondor on the heights above Udûn, which became an orc-hold. Frodo and Sam saw it from the north end of the Morgai; orcs marching from it overtook them on the road.'],
      sources: ['RK VI.2 “The Land of Shadow”', 'App. B'],
      related: ['road-durthang', 'udun'],
    },
    {
      id: 'tower-cirith-ungol', name: 'Tower of Cirith Ungol', kind: 'tower', at: [62.4, -12.9], rank: 2, priority: 1,
      model: { type: 'tower', tiers: 3, height: 1.6, size: 0.85, light: '#ffb060', turn: 1.2 },
      view: { distance: 20, tilt: 1.0, heading: 1.5 },
      history: [
        H('TA 1', 'TA 1636', 'standing', { circa: true, lit: false, note: 'Built by Gondor to keep watch on Mordor.' }),
        H('TA 1636', 'TA 3019-03-14', 'standing', { note: 'Held by orcs under Shagrat.' }),
        H('TA 3019-03-14', null, 'standing', { lit: false, note: 'Its garrison has killed itself in a quarrel; the tower stands almost empty.' }),
      ],
      certainty: 'text',
      facts: [['Built in', 'three tiers stepping down the mountainside, facing east'], ['Captain (3019)', 'Shagrat']],
      lore: [
        'A watch-tower built by Gondor on the eastern side of the pass after the Last Alliance. It was made not to keep enemies out of Mordor but to keep them in. When Gondor’s watch failed, it passed to the Enemy.',
        'Its gate was guarded by the Two Watchers. Here the orcs of Shagrat’s garrison and Gorbag’s company from Minas Morgul fought over Frodo’s mithril-coat until nearly all were dead. Sam, wearing the Ring, came to the tower, sang in the dark to find his master, and carried him away.',
      ],
      sources: ['TT IV.10 “The Choices of Master Samwise”', 'RK VI.1 “The Tower of Cirith Ungol”'],
      related: ['two-watchers', 'cirith-ungol', 'shelobs-lair', 'road-tower-down'],
    },
    {
      id: 'minas-morgul', name: 'Minas Morgul', kind: 'city', at: [51, -6.2], rank: 1, priority: 2,
      names: [{ name: 'Minas Morgul', lang: 'Sindarin', meaning: 'Tower of Black Sorcery' }, { name: 'Minas Ithil', lang: 'Sindarin', meaning: 'Tower of the Moon (its first name)' }, { name: 'The Dead City' }],
      model: { type: 'city', size: 0.85 },
      view: { distance: 21, tilt: 1.0, heading: 1.75 },
      history: [
        H('SA 3320', 'SA 3429', 'standing', { name: 'Minas Ithil', look: 'ithil', note: 'Isildur’s city, the Tower of the Moon.' }),
        H('SA 3429', 'SA 3441', 'standing', { name: 'Minas Ithil', look: 'empty', note: 'Taken by Sauron; Isildur escapes.' }),
        H('SA 3441', 'TA 2002', 'standing', { name: 'Minas Ithil', look: 'ithil', note: 'A city and fortress of Gondor facing the Shadow.' }),
        H('TA 2002', 'TA 3019-03-25', 'standing', { name: 'Minas Morgul', look: 'morgul', note: 'The city of the Nazgûl.' }),
        H('TA 3019-03-25', null, 'standing', { name: 'Minas Morgul', look: 'empty', note: 'Empty of its masters. The King has ruled it shall be destroyed.' }),
      ],
      certainty: 'text',
      facts: [['Founded', 'c. SA 3320 by Isildur'], ['Fell to the Nazgûl', 'TA 2002'], ['Lord', 'the Witch-king of Angmar']],
      lore: [
        'Built by Isildur as Minas Ithil, the Tower of the Moon, the eastern sister of Minas Anor. In 2002 of the Third Age, after a two-year siege, the Nazgûl took it, and its palantír with it, and it became Minas Morgul, the city of dread.',
        'Its walls and tower gave off a pale corpse-light that lit nothing. The topmost course of the tower turned slowly, first one way then the other, like a great ghostly head leering into the night. On the Dawnless Day, 10 March 3019, Frodo watched from the foot of the Stairs as its gate opened and the Witch-king rode out at the head of his host.',
      ],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”', 'App. A', 'App. B'],
      related: ['morgul-vale', 'morgul-bridge', 'earnur', 'ithil-stone'],
    },
    {
      id: 'udun-forges', name: 'Armouries of Udûn', kind: 'forge', at: [70, -95.5], rank: 4,
      certainty: 'conjecture',
      lore: ['Udûn was delved with tunnels and armouries for the defence of the Black Gate. Their exact places are not told; the glow of forges is drawn here in the middle of the dale.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['udun'],
    },
    {
      id: 'camps-isenmouthe', name: 'Camps by the Isenmouthe', kind: 'camp', at: [95, -75], rank: 4,
      model: { type: 'camp', size: 1, fires: 18, spread: 3.2 },
      history: [H('TA 2951', 'TA 3019-03-26', 'standing', { circa: true })],
      certainty: 'text',
      lore: ['Inside the Isenmouthe the plain was covered with camps, some in tents, some in rows of drab huts, like an ugly town. Frodo and Sam passed close to them after their escape at the meeting of roads.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
    },
    {
      id: 'camps-gorgoroth', name: 'Camps of Gorgoroth', kind: 'camp', at: [104, -58], rank: 4,
      model: { type: 'camp', size: 1, fires: 22, spread: 4.5 },
      history: [H('TA 2951', 'TA 3019-03-26', 'standing', { circa: true })],
      certainty: 'conjecture',
      lore: ['From the top of the Morgai, on 16 March 3019, Frodo and Sam looked out over Gorgoroth and saw its camps and fires spread across the plain towards the Mountain. Their exact places are a guess.'],
      sources: ['RK VI.2 “The Land of Shadow”', 'App. B'],
    },
    {
      id: 'camps-tower-road', name: 'Camps on the Tower road', kind: 'camp', at: [139, -66], rank: 5,
      model: { type: 'camp', size: 0.8, fires: 12, spread: 2.6 },
      history: [H('TA 2951', 'TA 3019-03-26', 'standing', { circa: true })],
      certainty: 'conjecture',
      lore: ['Troops on the move and camps along the roads to Barad-dûr. Placed by guess.'],
      sources: [],
    },
    {
      id: 'nurn-fields', name: 'Slave-fields of Nurn', kind: 'fields', at: [228, 96], rank: 3,
      history: [
        H(null, 'TA 3019-05-01', 'standing', { name: 'Slave-fields of Nurn' }),
        H('TA 3019-05-01', null, 'standing', { name: 'Fields of the freed', note: 'Given by King Elessar to the freed slaves.' }),
      ],
      certainty: 'text',
      lore: [
        'The great fields of southern Mordor, worked by slaves, from which food went north to the armies. Sam, looking out over Gorgoroth, wondered how such hosts could be fed, and the answer lay here, far to the south, out of sight.',
        'After the war King Elessar freed the slaves and gave them all the lands about Lake Núrnen to be their own.',
      ],
      sources: ['RK VI.2 “The Land of Shadow”', 'RK VI.5 “The Steward and the King”'],
      related: ['nurn', 'nurnen'],
    },

    // ---------------------------------------------------------- mountains, passes, lairs
    {
      id: 'orodruin', name: 'Orodruin', kind: 'volcano', at: [125, -45], rank: 1, priority: 3,
      names: [{ name: 'Orodruin', lang: 'Sindarin', meaning: 'Mountain of Blazing Fire' }, { name: 'Amon Amarth', lang: 'Sindarin', meaning: 'Mount Doom, the name Gondor gave it' }, { name: 'Mount Doom' }, { name: 'The Mountain of Fire' }],
      model: { type: 'fireMountain', size: 1, onPeak: true, lift: -0.1 },
      view: { distance: 32, tilt: 1.05, heading: 0.35 },
      history: [
        H(null, 'SA 1000', 'standing', { fire: 'quiet' }),
        H('SA 1000', 'SA 1590', 'standing', { fire: 'smouldering', note: 'Sauron makes Mordor his stronghold.' }),
        H('SA 1590', 'SA 1601', 'standing', { fire: 'forging', note: 'The One Ring is forged in the Sammath Naur.' }),
        H('SA 1601', 'SA 3262', 'standing', { fire: 'smouldering' }),
        H('SA 3262', 'SA 3320', 'standing', { fire: 'quiet', note: 'Sauron is away in Númenor.' }),
        H('SA 3320', 'SA 3429', 'standing', { fire: 'smouldering' }),
        H('SA 3429', 'SA 3430', 'standing', { fire: 'erupting', note: 'Bursts into flame: Gondor names it Amon Amarth, Mount Doom.' }),
        H('SA 3430', 'TA 1', 'standing', { fire: 'smouldering' }),
        H('TA 1', 'TA 2942', 'standing', { fire: 'quiet', note: 'Sauron is gone from Mordor.' }),
        H('TA 2942', 'TA 2954', 'standing', { fire: 'smouldering', note: 'Sauron has come back in secret.' }),
        H('TA 2954', 'TA 2955', 'standing', { fire: 'erupting', note: 'Bursts into flame again; the last folk of Ithilien flee.' }),
        H('TA 2955', 'TA 3019-03-25', 'standing', { fire: 'smouldering' }),
        H('TA 3019-03-25', 'TA 3019-04-01', 'standing', { fire: 'erupting', note: 'The Ring is destroyed; the Mountain erupts.' }),
        H('TA 3019-04-01', null, 'standing', { fire: 'quiet' }),
      ],
      certainty: 'text',
      facts: [['Height', 'about 4,500 ft above the plain: a broad base of some 3,000 ft and a cone half as high again'], ['Door', 'the Sammath Naur, on the eastern side, facing Barad-dûr'], ['Eruptions told', 'SA 3429, TA 2954, TA 3019']],
      lore: [
        'The volcano standing alone in the plain of Gorgoroth, the reason Sauron chose Mordor. It was not very high, but its huge, ash-heaped base rose some three thousand feet above the plain, and a tall central cone rose half as high again, its top a jagged crater. In the Sammath Naur in its side Sauron forged the One Ring, and only there could the Ring be unmade.',
        'On its slopes at the end of the Second Age Gil-galad and Elendil fell fighting Sauron, and Isildur cut the Ring from his hand. Three thousand years later Frodo and Sam climbed it with the last of their strength, Sam carrying Frodo on his back.',
        'In this atlas the Mountain’s fires sink while Sauron is away and wake when he returns, as the books suggest by tying its eruptions to his rising; the dates of its two great awakenings before the end are told in the Tale of Years.',
      ],
      sources: ['RK VI.3 “Mount Doom”', 'FR II.2 “The Council of Elrond”', 'Sil. “Of the Rings of Power and the Third Age”', 'App. B'],
      related: ['sammath-naur', 'last-combat', 'sauron-road', 'foot-of-doom', 'gollum-attack', 'rescue'],
    },
    {
      id: 'sammath-naur', name: 'Sammath Naur', kind: 'detail', at: [126.6, -45.1], rank: 3, priority: 2,
      names: [{ name: 'Sammath Naur', lang: 'Sindarin', meaning: 'Chambers of Fire' }, { name: 'The Crack of Doom' }, { name: 'The Cracks of Doom' }],
      view: { distance: 16, tilt: 1.05, heading: -1.6 },
      certainty: 'text',
      lore: [
        'A door in the eastern side of the Mountain’s cone, looking straight towards the Window of the Eye, opened on a tunnel that ran into the heart of the Mountain to the Crack of Doom: a great fissure from which fire rose and fell.',
        'Here Sauron forged the One Ring, about 1600 of the Second Age. Here on 25 March 3019 Frodo, at the brink, claimed the Ring for his own. Gollum bit it from his finger and, dancing in triumph, fell with it into the fire.',
      ],
      sources: ['RK VI.3 “Mount Doom”', 'FR I.2 “The Shadow of the Past”'],
      related: ['orodruin', 'sauron-road'],
    },
    {
      id: 'cirith-ungol', name: 'Cirith Ungol', kind: 'pass', at: [59.8, -12.3], rank: 2,
      names: [{ name: 'Cirith Ungol', lang: 'Sindarin', meaning: 'Pass of the Spider' }],
      view: { distance: 18, tilt: 1.0, heading: 1.6 },
      certainty: 'text',
      lore: [
        'A high, secret pass over the Ephel Dúath north of the Morgul Vale, reached by the Stairs and by Shelob’s tunnel, and guarded on its far side by the Tower of Cirith Ungol. Gollum chose it for Frodo because he hoped Shelob would do his work for him.',
        'At the cleft at the top of the pass Sam, believing Frodo dead, made his choice: he took the Ring and went on alone, until the orcs’ talk told him his master was alive.',
      ],
      sources: ['TT IV.8–10', 'RK VI.1'],
      related: ['stairs', 'shelobs-lair', 'tower-cirith-ungol'],
    },
    {
      id: 'shelobs-lair', name: 'Shelob’s Lair', kind: 'lair', at: [58.9, -11.5], rank: 3,
      names: [{ name: 'Torech Ungol', lang: 'Sindarin', meaning: 'Lair of the Spider' }, { name: 'Shelob’s Lair' }],
      certainty: 'text',
      lore: [
        'A maze of tunnels under the pass, reeking and utterly dark, where Shelob lived: the last child of Ungoliant, here before Sauron came and before the first stone of Barad-dûr, serving no one but herself. Sauron knew she was there and was glad of her as a guard.',
        'Gollum had found her years before and worshipped her. On 12 March 3019 he led Frodo and Sam into her lair. Galadriel’s phial and Sting drove her back once; she caught Frodo outside, and Sam wounded her so badly that she crept away. What became of her the books do not say.',
      ],
      sources: ['TT IV.9 “Shelob’s Lair”', 'TT IV.10', 'App. B'],
      related: ['cirith-ungol', 'gollum-repents'],
    },
    {
      id: 'stairs', name: 'The Stairs of Cirith Ungol', kind: 'stair', at: [55.6, -8.9], rank: 4,
      names: [{ name: 'The Straight Stair' }, { name: 'The Winding Stair' }],
      certainty: 'text',
      lore: ['From the Morgul road, above the city, a path climbed north into the mountains: first the Straight Stair, so steep it was nearly a ladder, then the long Winding Stair, then a last climb to the mouth of Shelob’s tunnel. Frodo and Sam climbed it with Gollum on 10–11 March 3019.'],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”'],
      related: ['cirith-ungol', 'minas-morgul'],
    },
    {
      id: 'cirith-gorgor', name: 'Cirith Gorgor', kind: 'pass', at: [47.5, -108.7], rank: 3,
      names: [{ name: 'Cirith Gorgor', lang: 'Sindarin', meaning: 'Haunted Pass' }],
      certainty: 'text',
      lore: ['The pass at the north-west corner of Mordor where the Ephel Dúath and the Ash Mountains come together, the main way into the Black Land from the north. The Black Gate closes it, and through it the road ran on into Udûn.'],
      sources: ['TT IV.3 “The Black Gate is Closed”'],
      related: ['morannon', 'udun'],
    },
    {
      id: 'morgul-pass', name: 'Morgul Pass', kind: 'pass', at: [60.6, -3.2], rank: 3,
      certainty: 'text',
      lore: ['The high pass at the head of the Morgul Vale, by which the road from Minas Morgul crossed the Ephel Dúath into Mordor.'],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”'],
      related: ['road-morgul-pass', 'minas-morgul'],
    },
    {
      id: 'trench', name: 'The trench under the Morgai', kind: 'vale', at: [67.6, -33], rank: 4,
      certainty: 'text',
      lore: ['A long, deep trough between the Ephel Dúath and the Morgai. Hidden in it, Frodo and Sam made their way north for three days after their escape, with the camps of Gorgoroth on the other side of the ridge.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['morgai', 'star', 'last-water', 'orc-quarrel'],
    },

    // ---------------------------------------------------------- small things from the lore
    {
      id: 'two-watchers', name: 'The Two Watchers', kind: 'statue', at: [63.1, -12.5], rank: 5,
      certainty: 'text',
      lore: ['Two great seated figures at the gate of the Tower of Cirith Ungol, each with three joined bodies and three vulture-faced heads looking outward, inward and across the gateway. They were not alive, yet they watched, and an unseen will in them barred the way. Sam passed them by holding up Galadriel’s phial; when he and Frodo ran out, the Watchers cried out and the arch fell behind them.'],
      sources: ['RK VI.1 “The Tower of Cirith Ungol”'],
      related: ['tower-cirith-ungol'],
    },
    {
      id: 'gollum-repents', name: 'Gollum’s near-repentance', kind: 'detail', at: [57.8, -10.6], rank: 5,
      certainty: 'conjecture',
      lore: ['Near the top of the Stairs, coming back from Shelob, Gollum found Frodo asleep with his head in Sam’s lap. For a moment he reached out and touched Frodo’s knee, almost a caress, and looked like an old, weary hobbit. Then Sam woke and spoke roughly, and the moment passed. The exact spot is a guess.'],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”', 'App. B, 11 March 3019'],
      related: ['stairs', 'shelobs-lair'],
    },
    {
      id: 'morgul-bridge', name: 'The bridge of Morgul', kind: 'detail', at: [48.6, -6.3], rank: 4,
      certainty: 'text',
      lore: [
        'A white bridge over the Morgulduin before the gate of Minas Morgul, carved with figures of men and beasts, corrupt and loathsome. The meadows by the stream were filled with the pale flowers of the vale.',
        'On the Dawnless Day the Witch-king rode out over it at the head of his host, and stopped at the bridge as if he sensed something. Frodo, hidden on the path above, felt his hand move towards the Ring, and closed it instead on Galadriel’s phial. The Nazgûl turned and rode on.',
      ],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”'],
      related: ['minas-morgul', 'morgul-vale'],
    },
    {
      id: 'earnur', name: 'Eärnur’s ride', kind: 'detail', at: [52.2, -5.2], rank: 5,
      history: [H('TA 2043', null, 'standing')],
      certainty: 'text',
      lore: ['In TA 2050 the Witch-king challenged Eärnur, last King of Gondor, to single combat. Against the Steward’s counsel Eärnur rode to the gate of Minas Morgul with a small escort, and was never heard of again. After him Gondor was ruled by Stewards for almost a thousand years.'],
      sources: ['App. A, “Gondor and the Heirs of Anárion”', 'App. B'],
      related: ['minas-morgul'],
    },
    {
      id: 'star', name: 'Sam’s star', kind: 'detail', at: [65.9, -18], rank: 5,
      certainty: 'conjecture',
      lore: ['On the first night after the escape, while Frodo slept in the trench, Sam saw a white star twinkle through a rift in the cloud above the Ephel Dúath. The beauty of it struck his heart, and for the first time he understood that the Shadow was only a small and passing thing: there was light and high beauty for ever beyond its reach. The spot is a guess.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['trench'],
    },
    {
      id: 'last-water', name: 'The last water', kind: 'detail', at: [67.2, -28.5], rank: 5,
      certainty: 'conjecture',
      lore: ['In the trench they found a thin trickle of water running down from the mountains, the last clean water they would find. The spot is a guess.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['trench'],
    },
    {
      id: 'morgai-lookout', name: 'The view from the Morgai', kind: 'detail', at: [73.6, -37], rank: 5,
      certainty: 'conjecture',
      lore: ['On 16 March 3019 Frodo and Sam climbed the ridge of the Morgai and looked out across Gorgoroth: the camps and roads and smoking pits, the long lines of marching troops, and far off the Mountain, its fires hidden under a pall of ash. Sam began to understand that, even if they got there, there would be no road back.'],
      sources: ['RK VI.2 “The Land of Shadow”', 'App. B'],
      related: ['trench', 'camps-gorgoroth'],
    },
    {
      id: 'orc-quarrel', name: 'The tracker and the soldier', kind: 'detail', at: [70.6, -50], rank: 5,
      certainty: 'conjecture',
      lore: ['Hidden among brambles in the trench, Frodo and Sam overheard two orcs hunting for them: a small, sniffing tracker and a big soldier-orc. They quarrelled over the hunt, over the Nazgûl and over a slinking creature that had slipped away (Gollum), and the quarrel ended in a killing. From their talk the hobbits learned that the alarm was out. The spot is a guess.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['trench'],
    },
    {
      id: 'road-join', name: 'Caught in an orc company', kind: 'detail', at: [76.4, -81.4], rank: 5,
      certainty: 'conjecture',
      lore: ['Where the trench ran out, Frodo and Sam had to take the road. A company of orcs came up behind them, took them for deserters in their orc-gear, and drove them along with whips towards the Isenmouthe at a pace that nearly killed Frodo.'],
      sources: ['RK VI.2 “The Land of Shadow”', 'App. B, 18 March 3019'],
      related: ['road-durthang', 'isenmouthe'],
    },
    {
      id: 'escape-isenmouthe', name: 'Escape at the meeting of roads', kind: 'detail', at: [90, -80.4], rank: 5,
      certainty: 'conjecture',
      lore: ['Before the Isenmouthe several companies met in the dark and fell into a brawl. Frodo and Sam dropped to the ground, crawled off the edge of the road and lay hidden until the orcs had gone.'],
      sources: ['RK VI.2 “The Land of Shadow”'],
      related: ['isenmouthe'],
    },
    {
      id: 'leave-road', name: 'Turning south', kind: 'detail', at: [121, -77.6], rank: 5,
      certainty: 'conjecture',
      lore: ['After three days along the road to Barad-dûr, on 22 March 3019, the hobbits left it and turned south across the open plain towards the Mountain, with the Eye’s attention, mercifully, turned towards the armies of the West.'],
      sources: ['App. B, 22 March 3019', 'RK VI.3 “Mount Doom”'],
      related: ['road-barad-dur'],
    },
    {
      id: 'cast-gear', name: 'Sam’s pans', kind: 'detail', at: [122.3, -64], rank: 5,
      certainty: 'conjecture',
      lore: ['On 23 March, to lighten their load, they threw away everything they could spare: their orc-gear and weapons, and Sam’s cooking things. Sam dropped his pans into a fissure in the ground, and it went to his heart.'],
      sources: ['RK VI.3 “Mount Doom”', 'App. B, 23 March 3019'],
    },
    {
      id: 'foot-of-doom', name: 'The foot of the Mountain', kind: 'detail', at: [124.2, -53.5], rank: 5,
      certainty: 'conjecture',
      lore: ['On 24 March they came to the feet of the Mountain. Next morning, when Frodo could no longer walk, Sam said he would carry him, and found him strangely light; he climbed with him on his back.'],
      sources: ['RK VI.3 “Mount Doom”', 'App. B, 24 March 3019'],
      related: ['orodruin'],
    },
    {
      id: 'gollum-attack', name: 'Gollum’s attack', kind: 'detail', at: [126.6, -47.3], rank: 5,
      certainty: 'conjecture',
      lore: ['On Sauron’s Road, below the Sammath Naur, Gollum fell on them. Frodo threw him off and spoke as if with the voice of the Ring: begone, and trouble me no more. Sam stood over the wretched creature with his sword, and could not bring himself to strike.'],
      sources: ['RK VI.3 “Mount Doom”'],
      related: ['orodruin', 'sammath-naur'],
    },
    {
      id: 'rescue', name: 'The last refuge', kind: 'detail', at: [122.6, -48.6], rank: 5,
      certainty: 'conjecture',
      lore: ['As the Mountain erupted, Frodo and Sam stumbled out onto a small hill of ash and rock amid rivers of fire, and lay down to wait for the end. Gwaihir, Landroval and Meneldor, with Gandalf, found them there and carried them away.'],
      sources: ['RK VI.4 “The Field of Cormallen”'],
      related: ['orodruin'],
    },
    {
      id: 'window-of-the-eye', name: 'The Window of the Eye', kind: 'eye', at: [157.4, -71.8], rank: 5,
      history: [H('TA 2951', 'TA 3019-03-25', 'standing')],
      certainty: 'text',
      lore: ['A window high in the Dark Tower from which the Eye looked out. The door of the Sammath Naur looked straight towards it across Gorgoroth. When Frodo claimed the Ring at the brink of the fire, the Eye turned, and Sauron saw at last what he had overlooked.'],
      sources: ['RK VI.3 “Mount Doom”'],
      related: ['barad-dur', 'sammath-naur'],
    },
    {
      id: 'grond-smithies', name: 'The smithies of Barad-dûr', kind: 'forge', at: [160.6, -75.4], rank: 5,
      certainty: 'conjecture',
      lore: ['Grond, the huge battering ram that broke the gate of Minas Tirith, was forged for long in the dark smithies of Barad-dûr. It was a hundred feet long, its head of black steel shaped like a ravening wolf, and was named after the Hammer of the Underworld of old. The smithies’ place in the tower is a guess.'],
      sources: ['RK V.4 “The Siege of Gondor”'],
      related: ['barad-dur'],
    },
    {
      id: 'ithil-stone', name: 'The Ithil-stone', kind: 'detail', at: [159.8, -71.2], rank: 5,
      history: [H('TA 2002', 'TA 3019-03-25', 'standing')],
      certainty: 'text',
      lore: ['The palantír of Minas Ithil was captured when the city fell in 2002 and taken to Barad-dûr. Through it Sauron mastered Saruman and broke Denethor’s spirit, and through it Pippin, looking into the Orthanc-stone, met his gaze.'],
      sources: ['TT III.11 “The Palantír”', 'RK V.7 “The Pyre of Denethor”', 'App. A'],
      related: ['barad-dur', 'minas-morgul'],
    },
    {
      id: 'olog-hai', name: 'Trolls of Gorgoroth', kind: 'detail', at: [112, -92], rank: 5,
      certainty: 'conjecture',
      lore: ['Late in the Third Age Sauron bred the Olog-hai, trolls that were cunning and could endure the Sun while his will held them; they lived in the mountain borders of Mordor. Hill-trolls out of Gorgoroth fought at the Black Gate, where Pippin killed one. Where they lived is not shown; this pin marks the idea, not a place.'],
      sources: ['App. F, “Of Other Races”', 'RK V.10 “The Black Gate Opens”'],
    },
    {
      id: 'mouth-parley', name: 'The parley', kind: 'detail', at: [49.6, -106.6], rank: 5,
      certainty: 'conjecture',
      lore: ['On 25 March 3019 the Mouth of Sauron, a renegade of the Black Númenóreans who had forgotten his own name, rode out of the Black Gate with a small company and showed the captains of the West Sam’s sword, an elven-cloak with its brooch, and Frodo’s mithril-coat. Gandalf refused his terms and took the tokens from him.'],
      sources: ['RK V.10 “The Black Gate Opens”'],
      related: ['morannon', 'slag-hills'],
    },
    {
      id: 'freed-folk', name: 'The gift of Nurn', kind: 'detail', at: [256, 24], rank: 4,
      history: [H('TA 3019-05-01', null, 'standing')],
      certainty: 'text',
      lore: ['Among the King’s judgements after his crowning: the slaves of Mordor were set free and given all the lands about Lake Núrnen to be their own.'],
      sources: ['RK VI.5 “The Steward and the King”'],
      related: ['nurnen', 'nurn-fields'],
    },

    // ---------------------------------------------------------- battles
    {
      id: 'last-combat', name: 'The last combat of the Last Alliance', kind: 'battle', at: [123.4, -40.6], rank: 4,
      certainty: 'text',
      lore: [
        'In SA 3441, after seven years of siege, Sauron came out of Barad-dûr and fought Gil-galad and Elendil on the slopes of Orodruin. Both were slain, and Narsil broke beneath Elendil as he fell. But Sauron was thrown down, and Isildur cut the Ring from his hand with the hilt-shard of his father’s sword.',
        'Elrond and Círdan, who stood by, urged him to cast it into the fire. He would not, and kept it as weregild for his father and brother. Years later Gandalf found his own account of it in Minas Tirith: the Ring had been hot when he first took it, hot as a glowing coal.',
      ],
      sources: ['FR II.2 “The Council of Elrond”', 'Sil. “Of the Rings of Power and the Third Age”'],
      related: ['orodruin', 'siege-of-barad-dur'],
    },
    {
      id: 'siege-of-barad-dur', name: 'Siege of Barad-dûr', kind: 'battle', at: [151.6, -73.4], rank: 4,
      certainty: 'text',
      lore: ['After their victory at Dagorlad in SA 3434 the hosts of the Last Alliance entered Mordor and laid siege to Barad-dûr for seven years. Anárion, Isildur’s brother, was slain there by a stone cast from the tower.'],
      sources: ['Sil. “Of the Rings of Power and the Third Age”', 'App. B'],
      related: ['barad-dur', 'anarion'],
    },
    {
      id: 'anarion', name: 'Where Anárion fell', kind: 'detail', at: [153.8, -68.6], rank: 5,
      certainty: 'conjecture',
      lore: ['In SA 3440, in the last year of the siege, Anárion, son of Elendil and co-founder of Gondor, was killed by a great stone cast from Barad-dûr. The spot is a guess.'],
      sources: ['Sil. “Of the Rings of Power and the Third Age”', 'App. B'],
      related: ['siege-of-barad-dur'],
    },
  ],

  journeys: [
    {
      id: 'frodo-sam', name: 'Frodo and Sam: from the Emyn Muil to the Fire', who: 'Frodo & Sam', color: '#ffd27a', rank: 1,
      lore: ['From the eastern shore of Nen Hithoel through the Emyn Muil, where they caught Gollum, and across the Dead Marshes to the Black Gate, where they found no way in; then south through Ithilien, up the Stairs and through Shelob’s Lair, out of the Tower of Cirith Ungol, north along the Morgai and across Gorgoroth to the Fire. Dates are from the Tale of Years; the course between named places is the mapmaker’s reading of the text.'],
      sources: ['TT Book IV', 'RK Book VI.1–4', 'App. B'],
      stops: [
        { place: 'frodo-and-sam-go-on', date: 'TA 3019-02-26', title: 'Over the lake', text: 'Frodo and Sam land under Amon Lhaw and climb into the hills.' },
        { place: 'lost-in-the-hills', date: 'TA 3019-02-27', via: [[-55, -242], [-42, -246]], title: 'Lost in the Emyn Muil', text: 'Three days of ridges and dead ends, and the feeling of being followed.' },
        { place: 'sams-rope', date: 'TA 3019-02-29', via: [[-8, -238], [4, -226], [8, -218]], title: 'Down the cliff', text: 'In a storm, on Sam’s Elven rope. The knot comes loose by itself.' },
        { place: 'gollum-caught', date: 'TA 3019-02-29', title: 'Sméagol', text: 'Gollum creeps down the cliff after them and is caught. He swears on the Precious to serve.' },
        { place: 'gollum-gully', date: 'TA 3019-03-01', via: [[7, -205], [3, -198]], title: 'Out of the hills', text: 'Gollum leads them down a cleft to the edge of the marshes.' },
        { place: 'dead-faces', date: 'TA 3019-03-01', via: [[-4, -180], [-6, -170]], title: 'The Dead Marshes', text: 'Hidden paths, marsh-candles, and dead faces in the pools.' },
        { place: 'winged-shadow', date: 'TA 3019-03-02', via: [[4, -158]], title: 'A shadow on wings', text: 'A Nazgûl passes over them in the night.' },
        { place: 'slag-mounds', date: 'TA 3019-03-04', via: [[20, -142], [30, -130]], title: 'The Desolation', text: 'Slag-heaps and poisoned pits before the Gate.' },
        { place: 'morannon', at: [44.6, -112.2], date: 'TA 3019-03-05', title: 'Before the Black Gate', text: 'Hidden in a hollow by the Morannon they watch an army of Easterlings go in. Gollum begs Frodo to let him lead them another way, in the south.' },
        { place: 'oliphaunt', date: 'TA 3019-03-07', via: [[46, -102], [43, -90], [40, -76], [36, -64]], title: 'Ithilien', text: 'Through the fragrant woods of Ithilien. Sam stews rabbits, sees a mûmak in the battle with the Southrons, and Faramir’s men take them.' },
        { place: 'henneth-annun', date: 'TA 3019-03-07', via: [[29, -57]], title: 'Henneth Annûn', text: 'Faramir’s hidden refuge behind a waterfall. That night Gollum fishes in the Forbidden Pool, and Frodo saves his life.' },
        { place: 'henneth-annun', date: 'TA 3019-03-08', title: 'Leaving Henneth Annûn', text: 'Faramir lets them go, warning Frodo against Cirith Ungol.' },
        { place: 'cross-roads', date: 'TA 3019-03-10', via: [[30, -40], [33, -26], [35.4, -12]], title: 'The Cross-roads', text: 'The Dawnless Day. At sunset a beam lights the old king’s head, crowned with flowers. “They cannot conquer for ever.”' },
        { place: 'morgul-bridge', date: 'TA 3019-03-10', via: [[42, -6.6], [46, -6.8]], title: 'Below Minas Morgul', text: 'The city’s gate opens and the Witch-king leads out his host. He halts on the bridge. Frodo’s hand closes on the phial, not the Ring.' },
        { place: 'stairs', date: 'TA 3019-03-11', via: [[52.4, -7.7]], title: 'The Stairs', text: 'The Straight Stair and the Winding Stair. Near the top Gollum comes back from Shelob, finds his master asleep, and almost repents.' },
        { place: 'shelobs-lair', date: 'TA 3019-03-12', via: [[57.6, -10.6]], title: 'Shelob’s Lair', text: 'Gollum leads them into the dark. The phial and Sting drive Shelob back, but outside she stings Frodo, and Sam fights her off.' },
        { place: 'cirith-ungol', date: 'TA 3019-03-13', title: 'The Choices of Master Samwise', text: 'Believing Frodo dead, Sam takes the Ring and goes on. Orcs carry Frodo off to the tower; Sam learns he is alive.' },
        { place: 'tower-cirith-ungol', date: 'TA 3019-03-14', title: 'The Tower of Cirith Ungol', text: 'The garrison has slaughtered itself over the mithril-coat. Sam passes the Watchers, finds Frodo by singing, and gives back the Ring.' },
        { place: 'star', date: 'TA 3019-03-15', via: [[64.4, -13.7], [65.4, -15.6]], title: 'Into the trench', text: 'In orc-gear they leave the road for the trench under the Morgai. That night Sam sees a star above the mountains.' },
        { place: 'morgai-lookout', date: 'TA 3019-03-16', via: [[67, -26], [70.6, -33]], title: 'The view from the Morgai', text: 'They find water, and look out over the camps of Gorgoroth to the Mountain.' },
        { place: 'orc-quarrel', date: 'TA 3019-03-17', via: [[69.4, -41]], title: 'The tracker and the soldier', text: 'Two orcs hunting them quarrel nearby, and the quarrel ends in a killing. The hobbits press on north.' },
        { place: 'road-join', date: 'TA 3019-03-18', via: [[72.4, -60], [75.4, -71]], title: 'Overtaken', text: 'The trench runs out. On the road from Durthang an orc company takes them for deserters and drives them towards the Isenmouthe.' },
        { place: 'escape-isenmouthe', date: 'TA 3019-03-19', via: [[83.2, -81.4], [87, -82.6]], title: 'The meeting of roads', text: 'Companies jam together before the Isenmouthe. In the brawl the hobbits crawl away into the dark.' },
        { place: 'leave-road', date: 'TA 3019-03-22', via: [[100, -79.4], [112, -78.6]], title: 'Along the road, then south', text: 'Three days along the road towards Barad-dûr, then they turn south across the open plain.' },
        { place: 'cast-gear', date: 'TA 3019-03-23', via: [[121.5, -71]], title: 'Casting off', text: 'They throw away their orc-gear, Frodo’s cloak and Sam’s pans.' },
        { place: 'foot-of-doom', date: 'TA 3019-03-24', via: [[123.4, -58.5]], title: 'The feet of the Mountain', text: 'At the foot of Orodruin, with nearly no water left.' },
        { place: 'gollum-attack', date: 'TA 3019-03-25', via: [[125, -50.6], [127.4, -49.2]], title: 'On the Mountain', text: 'Sam carries Frodo up. Gollum attacks on Sauron’s Road; Sam spares him.' },
        { place: 'sammath-naur', date: 'TA 3019-03-25', via: [[127.6, -46.4]], title: 'The Crack of Doom', text: 'Frodo claims the Ring. Gollum takes it, finger and all, and falls into the Fire. The Ring is unmade.' },
        { place: 'rescue', date: 'TA 3019-03-25', via: [[125.2, -46.8]], title: 'The end of all things', text: 'On a hill of ash among rivers of fire they wait for the end, and the Eagles come.' },
      ],
    },
    {
      id: 'tokens', name: 'The road of the tokens', who: 'Shagrat', color: '#ff8a5a', rank: 3,
      lore: ['Shagrat, captain of the Tower of Cirith Ungol, escaped the slaughter with a bundle: Frodo’s mithril-coat, an elven-cloak and Sam’s sword. Those things next appear in the hands of the Mouth of Sauron at the Black Gate. The road between is not told; this is a guess.'],
      sources: ['RK VI.1 “The Tower of Cirith Ungol”', 'RK V.10 “The Black Gate Opens”'],
      stops: [
        { place: 'tower-cirith-ungol', date: 'TA 3019-03-14', title: 'Shagrat runs', text: 'Shagrat breaks out of the tower with the bundle and makes off down the road to report to Lugbúrz.' },
        { place: 'barad-dur', date: 'TA 3019-03-16', via: [[66.4, -15.4], [80, -28], [100, -44], [122, -60], [142, -68]], title: 'Lugbúrz', text: 'The spoils reach the Dark Tower, and Sauron learns that a spy has entered Mordor, though not what the spy carried.', certainty: 'conjecture' },
        { place: 'mouth-parley', date: 'TA 3019-03-25', via: [[146, -75], [122, -78], [98, -80], [87, -83.4], [77, -89.5], [63, -97], [54, -103]], title: 'The parley', text: 'The Mouth of Sauron shows the tokens to the captains of the West, hoping to break them. Gandalf takes them from him.' },
      ],
    },
    {
      id: 'last-alliance', name: 'The Last Alliance', who: 'Gil-galad & Elendil', color: '#cfe3ff', rank: 2,
      lore: ['The host of Elves and Men led by Gil-galad and Elendil. They won the Battle of Dagorlad, forced their way into Mordor and besieged Barad-dûr for seven years, until Sauron came out to fight on Orodruin. The route inside Mordor is a guess.'],
      sources: ['Sil. “Of the Rings of Power and the Third Age”', 'FR II.2 “The Council of Elrond”', 'App. B'],
      stops: [
        { place: 'battle-of-dagorlad', date: 'SA 3434', title: 'Dagorlad', text: 'The Battle Plain before the Black Gate: the hosts of the Alliance defeat Sauron’s army.' },
        { place: 'cirith-gorgor', date: 'SA 3434', via: [[36, -118]], title: 'Into Mordor', text: 'They enter the Black Land.' },
        { place: 'siege-of-barad-dur', date: 'SA 3434', via: [[60, -98.5], [87, -83], [110, -79], [140, -76]], title: 'The siege begins', text: 'Barad-dûr is surrounded.' },
        { place: 'anarion', date: 'SA 3440', title: 'Anárion falls', text: 'Elendil’s son is killed by a stone from the tower.' },
        { place: 'last-combat', date: 'SA 3441', via: [[142, -60], [130, -48]], title: 'The last combat', text: 'Gil-galad and Elendil fall; Sauron is overthrown; Isildur takes the Ring.' },
      ],
    },
  ],

  moments: [
    { date: 'SA 1000', circa: true, title: 'Sauron chooses Mordor', text: 'Alarmed by the power of Númenor, Sauron takes Mordor for his stronghold and begins to build Barad-dûr, near the fire of Orodruin.', places: ['barad-dur', 'orodruin'] },
    { date: 'SA 1600', circa: true, title: 'The One Ring is forged', text: 'In the Sammath Naur Sauron forges the One Ring. Barad-dûr is completed. Far away Celebrimbor perceives him and hides the Three.', places: ['sammath-naur', 'orodruin', 'barad-dur'] },
    { date: 'SA 3262', title: 'Sauron taken to Númenor', text: 'Ar-Pharazôn lands in Middle-earth with overwhelming might. Sauron submits and is taken to Númenor as a prisoner, where he soon becomes the king’s counsellor.', places: ['barad-dur'] },
    { date: 'SA 3320', title: 'Sauron returns', text: 'After the Downfall of Númenor Sauron’s spirit flees back to Mordor. The exiles found Gondor; Isildur builds Minas Ithil in the vale on Mordor’s border.', places: ['barad-dur', 'minas-morgul'] },
    { date: 'SA 3429', title: 'Orodruin wakes', text: 'Sauron attacks Gondor and takes Minas Ithil. The Mountain bursts into flame, and the Men of Gondor name it Amon Amarth, Mount Doom. Isildur escapes down the Anduin.', places: ['orodruin', 'minas-morgul'] },
    { date: 'SA 3434', title: 'The Last Alliance', text: 'Elves and Men win the Battle of Dagorlad and lay siege to Barad-dûr.', places: ['battle-of-dagorlad', 'siege-of-barad-dur'] },
    { date: 'SA 3441', title: 'Sauron overthrown', text: 'Gil-galad and Elendil fall on Orodruin; Isildur takes the Ring. Barad-dûr is levelled, but its foundations remain.', places: ['last-combat', 'barad-dur'] },
    { date: 'TA 100', circa: true, label: 'Early Third Age', title: 'Gondor’s watch', text: 'Gondor keeps watch on the empty land from the Towers of the Teeth, Durthang and the Tower of Cirith Ungol.', places: ['narchost', 'carchost', 'durthang', 'tower-cirith-ungol'] },
    { date: 'TA 1636', title: 'The watch fails', text: 'The Great Plague. Gondor’s forts on the borders of Mordor are left empty, and evil things creep back into the land.', places: ['narchost', 'carchost', 'tower-cirith-ungol'] },
    { date: 'TA 2002', title: 'Minas Morgul', text: 'After a two-year siege the Nazgûl take Minas Ithil and its palantír. It becomes Minas Morgul.', places: ['minas-morgul', 'ithil-stone'] },
    { date: 'TA 2050', title: 'Eärnur’s ride', text: 'The last King of Gondor rides to Minas Morgul to answer the Witch-king’s challenge, and is never seen again.', places: ['earnur', 'minas-morgul'] },
    { date: 'TA 2951', title: 'Sauron declares himself', text: 'Sauron openly returns to Mordor and begins to rebuild Barad-dûr.', places: ['barad-dur'] },
    { date: 'TA 2954', title: 'Mount Doom bursts into flame', text: 'Orodruin erupts again. The last people of Ithilien flee over the Anduin.', places: ['orodruin'] },
    { date: 'TA 2980', circa: true, title: 'Gollum finds Shelob', text: 'About this time Gollum reaches the borders of Mordor and becomes acquainted with Shelob.', places: ['shelobs-lair'] },
    { date: 'TA 3019-03-10', title: 'The Dawnless Day', text: 'A great darkness flows out of Mordor over Gondor. The Witch-king leads the host of Minas Morgul to war, and Frodo and Sam begin the climb to Cirith Ungol.', places: ['minas-morgul', 'stairs'] },
    { date: 'TA 3019-03-14', title: 'Sam in the Tower', text: 'Sam finds Frodo in the Tower of Cirith Ungol. Far away, Minas Tirith is besieged.', places: ['tower-cirith-ungol'] },
    { date: 'TA 3019-03-18', title: 'Two marches', text: 'The Host of the West sets out from Minas Tirith for the Black Gate. In Mordor, Frodo and Sam are swept into an orc company on the road to the Isenmouthe.', places: ['road-join'] },
    { date: 'TA 3019-03-25', title: 'The Downfall', text: 'The Ring is destroyed in the Crack of Doom. Barad-dûr falls, the Black Gate is thrown down, the Mountain erupts, and the Shadow passes.', places: ['sammath-naur', 'barad-dur', 'morannon', 'slag-hills'] },
    { date: 'TA 3019-05-01', title: 'The King’s judgements', text: 'Elessar is crowned. The slaves of Mordor are freed and given the lands about Lake Núrnen; the Morgul Vale is to be destroyed and left empty.', places: ['freed-folk', 'nurn-fields', 'minas-morgul'] },
  ],

  atmosphere: [
    { from: 'SA 1000', to: 'SA 3262', dark: 0.25, reek: 0.8, cloud: 0.5, wind: [-0.4, 0.05] },
    { from: 'SA 3262', to: 'SA 3320', dark: 0, reek: 0.35, cloud: 0.3, wind: [-0.3, 0] },
    { from: 'SA 3320', to: 'TA 1', dark: 0.3, reek: 0.8, cloud: 0.5, wind: [-0.4, 0.05] },
    { from: 'TA 1', to: 'TA 2942', dark: 0, reek: 0.3, cloud: 0.25, wind: [-0.3, 0] },
    { from: 'TA 2942', to: 'TA 3019-03-10', dark: 0.3, reek: 0.85, cloud: 0.5, wind: [-0.4, 0.05] },
    { from: 'TA 3019-03-10', to: 'TA 3019-03-15', dark: 0.9, reek: 1, cloud: 0.85, wind: [-0.9, 0] },
    { from: 'TA 3019-03-15', to: 'TA 3019-03-25', dark: 0.6, reek: 0.95, cloud: 0.65, wind: [0.5, -0.25] },
    { from: 'TA 3019-03-25', to: 'TA 3019-04-01', dark: 0.35, reek: 0.9, cloud: 0.6, wind: [0.9, -0.1] },
    { from: 'TA 3019-04-01', to: null, dark: 0, reek: 0.2, cloud: 0.2, wind: [0.4, 0] },
  ],

  pointers: [
    { id: 'rhun', at: [440, -150], text: 'Rhûn ↗' },
    { id: 'east', at: [452, -78], text: 'Roads east →' },
    { id: 'khand', at: [448, 146], text: 'Khand ↘' },
    { id: 'harad', at: [170, 154], text: 'Near Harad ↓' },
  ],
};
