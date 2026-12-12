// THE SHIRE, BUCKLAND, THE OLD FOREST, THE BARROW-DOWNS AND BREE.
//
// Book I of The Fellowship of the Ring, from Bag End to the Prancing Pony, stop by stop.
// Same format as mordor.js; see the notes at its top.
//
// Placing: Hobbiton is set 900 miles west and 600 miles north of Minas Tirith, as Tolkien himself
// placed it (Letters no. 294; his notes on Pauline Baynes's map). Everything else here is laid out
// from the distances and days of travel the story gives, and from the Shire map in the book.
// `S(dx, dy)` places a point dx miles east and dy miles south of Hobbiton.

const S = (dx, dy) => [-880 + dx, -600 + dy];
const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });
const ring = (pts) => pts.map(([x, y]) => S(x, y));

// ------------------------------------------------------------------ shapes
const SHIRE = [[-955, -676], [-860, -682], [-836, -640], [-836, -606], [-841.4, -589], [-840.4, -575.5], [-850, -530], [-900, -524], [-955, -540]];
const GREEN_HILLS = ring([[2, 2.5], [13, 1.5], [17, 6], [13, 10], [4, 9]]);
const WOODY_END = ring([[15, 3], [25, 2.5], [29, 6], [28, 11.5], [20, 12.5], [14, 8]]);
const MARISH = ring([[30, 3.5], [38.2, 3], [38.4, 21], [32, 22], [29, 12]]);
const BUCKLAND = ring([[40, -5], [46, -5], [47.2, 3], [47.6, 10], [46.6, 17], [43, 23], [39.8, 24.6], [38.6, 18], [38.7, 10.8], [41.4, 2]]);
const OLD_FOREST = ring([[47, -4], [58, -6.5], [70, -5], [75, 3], [77, 12], [73, 21], [60, 27], [48, 26.5], [42, 25], [46.6, 17], [47.6, 10]]);
const BARROW_DOWNS = ring([[66, -7.5], [80, -8.5], [92, -6.5], [96, 2], [93, 12], [81, 15], [72, 11], [68, 3]]);
const BREE_LAND = [[-787, -608], [-772, -610], [-769, -600], [-775, -596.5], [-785, -598]];
const CHETWOOD = [[-778, -612], [-764, -615.5], [-756, -607], [-762, -603.5], [-775, -605]];
const FARMS = ring([[-10, -6], [10, -6], [12, 4], [-6, 5]]);

export default {
  id: 'shire',
  name: 'The Shire and Bree',
  title: 'From Bag End to the Prancing Pony',
  about: 'The first days of the journey: Hobbiton, the walk east through the Shire, the Ferry and Crickhollow, the Old Forest, Tom Bombadil, the Barrow-downs, and Bree.',
  bounds: { x0: -900, y0: -620, x1: -768, y1: -566 },
  home: { x: -835, y: -594, tilt: 0.6, heading: 0 },

  terrain: [
    { op: 'area', poly: SHIRE, feet: 460, edge: 20, noise: { feet: 90, scale: 7 } },
    { op: 'hills', poly: GREEN_HILLS, feet: 320, scale: 3, edge: 3 },
    { op: 'hills', poly: WOODY_END, feet: 260, scale: 2.5, edge: 3 },
    { op: 'area', poly: MARISH, feet: 395, edge: 3, noise: { feet: 15, scale: 2 } },
    { op: 'area', poly: BUCKLAND, feet: 470, edge: 2.5, noise: { feet: 60, scale: 3 } },
    { op: 'area', poly: OLD_FOREST, feet: 470, edge: 4, noise: { feet: 120, scale: 4 } },
    { op: 'area', poly: BARROW_DOWNS, feet: 620, edge: 5 },
    { op: 'hills', poly: BARROW_DOWNS, feet: 520, scale: 1.9, edge: 3 },
    { op: 'area', poly: BREE_LAND, feet: 560, edge: 5, noise: { feet: 60, scale: 3 } },
    { op: 'cone', at: S(0, -0.9), base: { radius: 1.3, feet: 170 } },                                 // the Hill
    { op: 'cone', at: [-778.8, -602.9], base: { radius: 1.8, feet: 330 }, cone: { radius: 0.7, feet: 60 } },   // Bree-hill
    { op: 'cone', at: S(77, 3), base: { radius: 0.8, feet: 140 } },
    { op: 'cone', at: S(83, -1.5), base: { radius: 0.5, feet: 110 } },
    { op: 'cone', at: S(55, 4.5), base: { radius: 0.9, feet: 160 } },                                  // the bald hill in the Forest
    { op: 'paint', poly: FARMS, channel: 'fields', value: 0.7, edge: 4, noise: 0.5 },
    { op: 'paint', poly: SHIRE, channel: 'growth', value: 0.8, edge: 6, noise: 0.35 },
    { op: 'paint', poly: SHIRE, channel: 'fields', value: 0.35, edge: 6, noise: 0.6 },
    { op: 'paint', poly: WOODY_END, channel: 'growth', value: 1, edge: 2, noise: 0.2 },
    { op: 'paint', poly: MARISH, channel: 'marsh', value: 0.55, edge: 2, noise: 0.5 },
    { op: 'paint', poly: MARISH, channel: 'fields', value: 0.6, edge: 2, noise: 0.4 },
    { op: 'paint', poly: BUCKLAND, channel: 'growth', value: 0.85, edge: 2, noise: 0.3 },
    { op: 'paint', poly: OLD_FOREST, channel: 'growth', value: 1, edge: 2, mode: 'set' },
    { op: 'paint', poly: BARROW_DOWNS, channel: 'pale', value: 0.8, edge: 3, noise: 0.3 },
    { op: 'paint', poly: BARROW_DOWNS, channel: 'growth', value: 0.45, edge: 3, mode: 'set' },
    { op: 'paint', poly: BREE_LAND, channel: 'fields', value: 0.55, edge: 3, noise: 0.5 },
    { op: 'paint', poly: CHETWOOD, channel: 'growth', value: 1, edge: 2, noise: 0.2 },
  ],

  rivers: [
    {
      id: 'brandywine', name: 'Brandywine', kind: 'river', width: 2.4,
      path: [S(43, -40), S(44, -20), S(44, -6), S(41.5, 2), S(38.6, 10.8), S(38.6, 18), S(39.6, 24.5), S(36, 36), S(33, 50), S(30, 70), S(20, 100), S(0, 140)],
      carve: { width: 0.9, floor: [430, 420, 410, 400, 390, 385, 380, 370, 360, 340, 280, 200] },
      names: [{ name: 'Baranduin', lang: 'Sindarin', meaning: 'Golden-brown River' }, { name: 'Branda-nîn', lang: 'Hobbitish', meaning: 'Border-water, turned by hobbit humour into Bralda-hîm, Heady Ale' }],
      labels: [{ t: 0.25, minPx: 2 }, { t: 0.62, minPx: 6 }],
      certainty: 'maps',
      lore: ['The river on the eastern border of the Shire. The Brandybucks of Buckland lived on its far bank, and most hobbits of the Shire thought them queer for it: they went about in boats. Frodo’s parents drowned in it.'],
      sources: ['FR Prologue', 'FR I.1 “A Long-expected Party”', 'App. F'],
    },
    {
      id: 'the-water', name: 'The Water', kind: 'river', width: 1.3,
      path: [S(-14, -1.5), S(-4, -0.2), S(0.8, 0.45), S(2.6, 0.6), S(8, 1), S(18, 2.5), S(30, 2.5), S(39.6, 1.4)],
      carve: { width: 0.35, floor: [520, 470, 450, 446, 440, 425, 410, 400] },
      labels: [{ t: 0.55, minPx: 10 }],
      certainty: 'maps',
      lore: ['The stream that runs past Hobbiton and the mill into the pool at Bywater, and on east across the Shire.'],
      sources: ['FR I.1', 'Map of a Part of the Shire'],
    },
    {
      id: 'stock-brook', name: 'Stock-brook', kind: 'river', width: 1.1,
      path: [S(22, 8.5), S(27, 8.2), S(31, 7.6), S(35, 7.4), S(38.4, 7.6)],
      carve: { width: 0.3, floor: [450, 430, 410, 400, 395] },
      labels: [{ t: 0.4, minPx: 14 }],
      certainty: 'maps',
      lore: ['A stream running down from Woody End to the Brandywine. The hobbits, cutting across country from Gildor’s camp, waded through the reeds and boggy ground about it on the morning of 25 September.'],
      sources: ['FR I.4 “A Short Cut to Mushrooms”'],
    },
    {
      id: 'withywindle', name: 'Withywindle', kind: 'river', width: 1.4,
      path: [S(80, 7), S(76, 9.5), S(72, 11), S(69, 12.5), S(64, 14), S(58, 15.4), S(52, 17.5), S(46, 21), S(40, 24.6)],
      carve: { width: 0.6, floor: [640, 560, 520, 480, 450, 430, 415, 400, 385] },
      labels: [{ t: 0.55, minPx: 8 }],
      certainty: 'maps',
      lore: [
        'The dark, slow stream that rises in the Barrow-downs and winds through the deepest part of the Old Forest to the Brandywine. Its valley was the strangest part of the Forest, and the heart of its ill will.',
        'Goldberry, Tom Bombadil’s wife, was the River-daughter, the daughter of the River.',
      ],
      sources: ['FR I.6 “The Old Forest”', 'FR I.7 “In the House of Tom Bombadil”'],
    },
  ],

  roads: [
    {
      id: 'east-road-shire', name: 'The East Road', certainty: 'maps',
      path: [[-955, -603], [-915, -604], [-896, -603], [-876, -597.2], [-861, -599.5], [-850, -602.5], [-836, -606], [-825, -608.5], [-810, -609], [-794, -606], [-785, -603.5], [-780.2, -602]],
      labels: [{ t: 0.3, minPx: 4 }, { t: 0.82, minPx: 4 }],
      names: [{ name: 'The Great East Road' }, { name: 'The Old Road' }],
      lore: ['The ancient road from the Grey Havens east across the Shire, over the Brandywine Bridge, past the north of the Old Forest and the Barrow-downs to Bree, and on to Rivendell and the mountains. Frodo kept off it inside the Shire, for fear of the Riders, and only came to it again with Tom Bombadil’s help near Bree.'],
      sources: ['FR I.3 “Three is Company”', 'FR I.8 “Fog on the Barrow-downs”'],
    },
    {
      id: 'causeway', name: 'The Causeway', certainty: 'conjecture',
      path: [S(33.5, 5.5), S(34.6, 8), S(36, 10), S(37.8, 10.7)],
      labels: [{ t: 0.5, minPx: 16 }],
      lore: ['The raised road along the edge of the Marish from Stock towards the Ferry. Farmer Maggot drove the hobbits along it in his wagon in the dark of 25 September.'],
      sources: ['FR I.4 “A Short Cut to Mushrooms”'],
    },
  ],

  areas: [
    { id: 'the-shire', name: 'The Shire', kind: 'region', poly: SHIRE, label: { at: [-905, -612], size: 'xl', minPx: 0.6, maxPx: 14 }, certainty: 'maps',
      names: [{ name: 'Sûza', lang: 'Hobbitish', meaning: 'the Shire' }],
      lore: [
        'The land of the hobbits, about forty leagues from the Far Downs to the Brandywine Bridge and fifty from the northern moors to the marshes in the south. Hobbits had lived there since TA 1601, when the brothers Marcho and Blanco crossed the Brandywine with leave from the king at Fornost.',
        'It was a quiet, well-farmed land of four Farthings, with a Mayor, a Thain, and almost no government at all; the Rangers guarded its borders without the hobbits ever knowing it.',
      ],
      sources: ['FR Prologue', 'FR II.2 “The Council of Elrond”'] },
    { id: 'green-hill-country', name: 'Green Hill Country', kind: 'plain', poly: GREEN_HILLS, label: { at: S(9, 5.5), size: 's', minPx: 9, maxPx: 70 }, certainty: 'maps',
      lore: ['The low hills south-east of Hobbiton. Frodo, Sam and Pippin crossed them on foot on 23 and 24 September, keeping off the roads.'], sources: ['FR I.3 “Three is Company”'] },
    { id: 'woody-end', name: 'Woody End', kind: 'plain', poly: WOODY_END, label: { at: S(23, 5.5), size: 's', minPx: 8, maxPx: 60 }, certainty: 'maps',
      lore: ['Woodlands in the Eastfarthing. Elves were sometimes seen there, which most hobbits did not believe.'], sources: ['FR I.3 “Three is Company”'] },
    { id: 'the-marish', name: 'The Marish', kind: 'plain', poly: MARISH, label: { at: S(34, 16), size: 's', minPx: 8, maxPx: 60 }, certainty: 'maps',
      lore: ['Flat, rich, wet farmland along the west bank of the Brandywine, where Farmer Maggot farmed. Its people were Fallohide stock with a liking for boats.'], sources: ['FR I.4 “A Short Cut to Mushrooms”'] },
    { id: 'buckland', name: 'Buckland', kind: 'region', poly: BUCKLAND, label: { at: S(43.4, 14), size: 's', minPx: 6, maxPx: 50 }, certainty: 'maps',
      lore: ['The strip of land east of the Brandywine, settled by the Oldbucks (later Brandybucks) and shut in from the Old Forest by the High Hay, a great hedge some twenty miles long. Frodo grew up there, in Brandy Hall.'], sources: ['FR I.5 “A Conspiracy Unmasked”'] },
    { id: 'old-forest', name: 'The Old Forest', kind: 'region', poly: OLD_FOREST, label: { at: S(62, 5), size: 'm', minPx: 3, maxPx: 30 }, certainty: 'maps',
      lore: [
        'A last remnant of the great forests that once covered the land. Its trees were awake, and did not love hobbits: they were said to move, and to have once marched on the Hedge. Paths opened and closed behind travellers, always bending towards the Withywindle.',
        'On 26 September the hobbits went into it by Merry’s secret way, to avoid the road and the Riders, and were led, against their will, to its dark heart.',
      ],
      sources: ['FR I.6 “The Old Forest”'] },
    { id: 'barrow-downs', name: 'Barrow-downs', kind: 'region', poly: BARROW_DOWNS, label: { at: S(86, 6), size: 'm', minPx: 3, maxPx: 30 }, certainty: 'maps',
      names: [{ name: 'Tyrn Gorthad', lang: 'Sindarin', meaning: 'Downs of the Dead' }],
      lore: ['Rounded grassy hills east of the Old Forest, crowned with green mounds and rings of stone: the graves of kings and lords of old, haunted since the wars with Angmar by evil spirits, the Barrow-wights.'],
      sources: ['FR I.8 “Fog on the Barrow-downs”', 'App. A'] },
    { id: 'bree-land', name: 'Bree-land', kind: 'region', poly: BREE_LAND, label: { at: [-781, -607], size: 's', minPx: 6, maxPx: 50 }, certainty: 'maps',
      lore: ['A small inhabited land round Bree-hill, where Men and hobbits lived side by side: four villages, Bree, Staddle, Combe and Archet, in the midst of the empty North.'], sources: ['FR I.9 “At the Sign of the Prancing Pony”'] },
    { id: 'chetwood', name: 'Chetwood', kind: 'region', poly: CHETWOOD, label: { at: [-767, -609], size: 's', minPx: 5, maxPx: 50 }, certainty: 'maps',
      lore: ['The wood north-east of Bree-hill. Strider led the hobbits into it on the first day out of Bree, to throw off pursuit.'], sources: ['FR I.11 “A Knife in the Dark”'] },
  ],

  places: [
    // ---------------------------------------------------------------- Hobbiton and Bywater
    {
      id: 'bag-end', name: 'Bag End', kind: 'hole', at: S(0, -0.6), rank: 1, priority: 2,
      view: { distance: 6, tilt: 0.95, heading: 0.4 },
      certainty: 'text',
      lore: [
        'Bilbo’s hobbit-hole in the Hill above Hobbiton, the best in the village: a round green door with a shining brass knob in the middle, and rooms all on one floor. Bilbo left it to Frodo when he went away in 3001.',
        'Here, in the spring of 3018, Gandalf threw Frodo’s ring into the fire and showed him the letters that came up on it. That autumn Frodo sold Bag End to the Sackville-Bagginses, pretending to move to Buckland, and walked out of the back door on the night of 23 September.',
      ],
      facts: [['Built by', 'Bungo Baggins, Bilbo’s father']],
      sources: ['The Hobbit ch. 1', 'FR I.2 “The Shadow of the Past”', 'FR I.3 “Three is Company”'],
      related: ['party-field', 'bagshot-row', 'hobbiton'],
    },
    {
      id: 'hobbiton', name: 'Hobbiton', kind: 'city', at: S(0.5, 0.2), rank: 2, priority: 1,
      model: { type: 'smials', holes: 9, houses: 3, size: 0.75 },
      certainty: 'text',
      lore: ['The village on the Hill and along the Water in the Westfarthing: Bag End at the top, Bagshot Row below it, the mill on the Water, and the road down to Bywater. The story begins and ends here.'],
      sources: ['FR I.1 “A Long-expected Party”'],
    },
    {
      id: 'party-field', name: 'The Party Field', kind: 'event', at: S(-0.45, -0.25), rank: 6,
      certainty: 'text',
      lore: [
        'The field below Bag End where, on 22 September 3001, Bilbo held his eleventy-first birthday party, which was also Frodo’s coming of age. There were pavilions round the great Party Tree, a gross of guests at the family table, presents for everyone, and fireworks by Gandalf, the last a dragon that roared over the guests’ heads.',
        'At the end of his speech Bilbo put on the Ring and vanished. That was the start of it all.',
      ],
      sources: ['FR I.1 “A Long-expected Party”'],
    },
    {
      id: 'bagshot-row', name: 'Bagshot Row', kind: 'hole', at: S(0.3, -0.3), rank: 6,
      certainty: 'text',
      lore: ['The row of small hobbit-holes below Bag End, where Hamfast Gamgee, the Gaffer, lived with his son Samwise, Bilbo’s and then Frodo’s gardener. Gandalf came to the Gaffer’s door on 29 September 3018, too late, and learned that Black Riders had been asking for Mr Baggins.'],
      sources: ['FR I.1', 'FR I.3', 'App. B'],
    },
    {
      id: 'the-mill', name: 'Sandyman’s mill', kind: 'detail', at: S(0.8, 0.45), rank: 6,
      certainty: 'text',
      lore: ['The mill on the Water at Hobbiton, run by Ted Sandyman’s father. Ted was the one who scoffed at Sam’s tales of walking trees.'],
      sources: ['FR I.2 “The Shadow of the Past”'],
    },
    {
      id: 'bywater', name: 'Bywater', kind: 'city', at: S(2.4, 0.9), rank: 4,
      model: { type: 'smials', holes: 3, houses: 6, size: 0.7, seed: 9 },
      certainty: 'text',
      lore: ['The village by the pool, a little way south-east of Hobbiton, where the Hobbiton road met the East Road.'],
      sources: ['FR I.1', 'Map of a Part of the Shire'],
    },
    {
      id: 'green-dragon', name: 'The Green Dragon', kind: 'inn', at: S(2.1, 1.35), rank: 6,
      certainty: 'text',
      lore: ['The inn at Bywater. In the spring of 3018 Sam argued there with Ted Sandyman about a tree-giant his cousin Hal had seen in the North Farthing, and about Elves passing west through the Woody End, while Ted laughed at him.'],
      sources: ['FR I.2 “The Shadow of the Past”'],
    },

    // ---------------------------------------------------------------- the walk east
    {
      id: 'first-camp', name: 'The first night out', kind: 'detail', at: S(6.5, 4.2), rank: 5,
      certainty: 'conjecture',
      lore: ['On the night of 23 September Frodo, Sam and Pippin walked a few miles out of Hobbiton by starlight, then slept under trees on a hillside, rolled in blankets. Frodo heard a snuffling in the night: only a fox, wondering at three hobbits asleep out of doors.'],
      sources: ['FR I.3 “Three is Company”'],
    },
    {
      id: 'rider-on-the-road', name: 'The first Black Rider', kind: 'detail', at: S(14, 5.5), rank: 5,
      certainty: 'conjecture',
      lore: ['On 24 September, walking the lane towards Woodhall, they heard hoofs behind them and hid. A Black Rider on a black horse stopped by the very spot and sniffed, leaning towards them. Frodo was seized by a sudden longing to put on the Ring; then the Rider rode on.'],
      sources: ['FR I.3 “Three is Company”'],
    },
    {
      id: 'gildor', name: 'Gildor’s camp', kind: 'detail', at: S(21.5, 7.4), rank: 4,
      certainty: 'conjecture',
      lore: [
        'That evening, as a Rider crept towards them again, a song of Elves came down the road and it slipped away. Gildor Inglorion of the House of Finrod and his company, on their way to the Havens, took the hobbits with them to a green hilltop in the woods near Woodhall and feasted them under the trees. Frodo greeted them in their own tongue: “Elen síla lúmenn’ omentielvo”, a star shines on the hour of our meeting.',
        'Gildor would not say much of the Riders, but named Frodo Elf-friend and told him to go on, and not alone. Sam came away saying he would never forget it.',
      ],
      sources: ['FR I.3 “Three is Company”'],
    },
    {
      id: 'woodhall', name: 'Woodhall', kind: 'city', at: S(23, 9), rank: 5,
      certainty: 'maps',
      lore: ['A village under the eaves of Woody End, on the road to Stock.'],
      sources: ['FR I.3 “Three is Company”'],
    },
    {
      id: 'stock', name: 'Stock', kind: 'city', at: S(33.5, 5.5), rank: 4,
      certainty: 'text',
      lore: ['A village at the northern edge of the Marish, on the road to Buckland. Pippin regretted passing it by: the Golden Perch at Stock had the best beer in the Eastfarthing.'],
      sources: ['FR I.4 “A Short Cut to Mushrooms”'],
    },
    {
      id: 'bamfurlong', name: 'Bamfurlong', kind: 'fields', at: S(32, 11.5), rank: 4,
      certainty: 'conjecture',
      lore: [
        'Farmer Maggot’s farm in the Marish. As a boy Frodo had been caught stealing his mushrooms and set upon by his dogs, Grip, Fang and Wolf, and had been afraid of him ever since.',
        'On 25 September the hobbits, coming cross-country from Woody End, found themselves in his fields. Maggot turned out to be kind: he told them a Black Rider had come that very day asking for Baggins, fed them, gave them a basket of mushrooms from Mrs Maggot, and drove them to the Ferry in his wagon in the dark.',
      ],
      sources: ['FR I.4 “A Short Cut to Mushrooms”'],
    },
    {
      id: 'bucklebury-ferry', name: 'Bucklebury Ferry', kind: 'water', at: [-841.5, -589.3], rank: 4,
      certainty: 'text',
      lore: ['The flat ferry-boat across the Brandywine to Buckland. Merry met the others at the Ferry on the evening of 25 September and poled them over. Halfway across Sam saw a dark shape on the landing they had left: a Rider, crouched and searching, on the far side of the water. The Riders could not cross; they had to go round by the Bridge, twenty miles north.'],
      sources: ['FR I.5 “A Conspiracy Unmasked”'],
    },
    {
      id: 'bucklebury', name: 'Bucklebury', kind: 'city', at: S(39.4, 11.2), rank: 5,
      certainty: 'text',
      lore: ['The chief village of Buckland, on the slopes of Buck Hill above the river.'],
      sources: ['FR I.5'],
    },
    {
      id: 'brandy-hall', name: 'Brandy Hall', kind: 'hole', at: S(39.9, 11.8), rank: 5,
      certainty: 'text',
      lore: ['The vast warren of the Brandybucks, dug into Buck Hill, with three great front doors and more than a hundred windows. The Master of Buckland lived there, and Frodo was brought up there after his parents drowned.'],
      sources: ['FR Prologue', 'FR I.1', 'FR I.5'],
    },
    {
      id: 'crickhollow', name: 'Crickhollow', kind: 'house', at: S(41.6, 8.4), rank: 3,
      certainty: 'text',
      lore: [
        'The little house in Buckland that Frodo bought, as everyone was told, to retire to. Here on the night of 25 September the conspiracy was unmasked: Merry, Pippin and Sam, with Fatty Bolger, had known about the Ring for months, and were going with him whether he liked it or not.',
        'Fatty stayed behind to keep up the pretence. In the early hours of 30 September Black Riders broke in; Fatty had fled out of the back door, and the Horn-call of Buckland was blown for the first time in a hundred years: Fear! Fire! Foes! Awake!',
      ],
      sources: ['FR I.5 “A Conspiracy Unmasked”', 'FR I.11 “A Knife in the Dark”'],
    },
    {
      id: 'brandywine-bridge', name: 'Brandywine Bridge', kind: 'bridge', at: S(44, -6), rank: 4,
      names: [{ name: 'The Bridge of Stonebows' }],
      certainty: 'text',
      lore: ['Where the East Road crosses the Brandywine at the north end of Buckland. The Riders who could not cross at the Ferry went round by it.'],
      sources: ['FR Prologue', 'FR I.5'],
    },
    {
      id: 'the-hedge', name: 'The High Hay', kind: 'detail', at: S(47.4, 4), rank: 5,
      certainty: 'text',
      lore: ['The great hedge the Bucklanders had planted and tended for generations along the edge of the Old Forest, running some twenty miles from the Brandywine Bridge to where the Withywindle meets the Brandywine.'],
      sources: ['FR I.5', 'FR I.6'],
    },
    {
      id: 'forest-gate', name: 'The gate under the Hedge', kind: 'gate', at: S(47.3, 7.6), rank: 5,
      certainty: 'text',
      lore: ['Merry’s secret way into the Old Forest: a deep cutting and a tunnel running under the Hedge, with an iron gate at its end. Fatty Bolger locked it behind them on the grey morning of 26 September.'],
      sources: ['FR I.6 “The Old Forest”'],
    },

    // ---------------------------------------------------------------- the Old Forest and Tom Bombadil
    {
      id: 'bonfire-glade', name: 'The Bonfire Glade', kind: 'detail', at: S(51.5, 7), rank: 5,
      certainty: 'text',
      lore: ['A wide bare clearing near the Hedge, where long ago the hobbits of Buckland, after the trees attacked the Hedge, cut down hundreds of them and burned them in a great bonfire. Nothing but grass and weeds grew there since.'],
      sources: ['FR I.6 “The Old Forest”'],
    },
    {
      id: 'forest-hill', name: 'The bald hill', kind: 'mountain', at: S(55, 4.5), rank: 6,
      certainty: 'conjecture',
      lore: ['A treeless hilltop in the Forest. The hobbits climbed it to see their way; all around was a sea of trees, with the Withywindle’s valley lying across their path. Every way they tried afterwards led them down into it.'],
      sources: ['FR I.6 “The Old Forest”'],
    },
    {
      id: 'old-man-willow', name: 'Old Man Willow', kind: 'tree', at: S(58.2, 15), rank: 4,
      model: { type: 'tree', kind: 'willow', size: 1.2, leaf: '#6a7a44' },
      certainty: 'text',
      lore: [
        'A vast, ancient grey willow on the bank of the Withywindle, the heart of the Forest’s malice. On the afternoon of 26 September it sang the hobbits to sleep, swallowed Merry and Pippin into cracks in its trunk, and tipped Frodo into the river.',
        'Sam pulled Frodo out, and they tried fire. Then Tom Bombadil came singing along the bank, put his mouth to the crack and sang into it, and the tree let them go.',
      ],
      sources: ['FR I.6 “The Old Forest”', 'FR I.7'],
    },
    {
      id: 'bombadil', name: 'Tom Bombadil’s house', kind: 'house', at: S(69.6, 11.4), rank: 2,
      certainty: 'text',
      lore: [
        'A long low house on a knoll at the edge of the Forest, at the foot of the downs, with a garden and a stream. Tom Bombadil, who called himself Eldest, lived there with Goldberry, the River-daughter.',
        'The hobbits stayed two nights, 26 and 27 September, while it rained. Tom asked to see the Ring, put it on and did not vanish; then he made it vanish and brought it back, laughing. He taught them a rhyme to call him if they were ever in need.',
      ],
      sources: ['FR I.7 “In the House of Tom Bombadil”'],
    },

    // ---------------------------------------------------------------- the Barrow-downs
    {
      id: 'downs-stone', name: 'The standing stone', kind: 'detail', at: S(77, 3), rank: 5,
      model: { type: 'standingStone', size: 1.4 },
      certainty: 'conjecture',
      lore: ['On 28 September the hobbits crossed the downs northward. At midday they rested in a hollow on a hilltop beside a single tall stone, cold even in the sun, and fell asleep. They woke into a thick white fog.'],
      sources: ['FR I.8 “Fog on the Barrow-downs”'],
    },
    {
      id: 'downs-gate', name: 'Two great stones', kind: 'detail', at: S(86, -4.5), rank: 6,
      model: { type: 'standingStone', count: 2, size: 1.2 },
      certainty: 'conjecture',
      lore: ['In the fog Frodo, riding ahead, passed between two huge standing stones like the pillars of a headless door, and lost the others.'],
      sources: ['FR I.8 “Fog on the Barrow-downs”'],
    },
    {
      id: 'the-barrow', name: 'The Barrow-wight’s tomb', kind: 'lair', at: S(83, -1.5), rank: 4,
      certainty: 'conjecture',
      lore: [
        'Frodo was taken by a Barrow-wight and woke inside a barrow, with Sam, Merry and Pippin laid out beside him in white, decked with gold, and a naked sword across their necks. A long arm came groping round the corner. Frodo hewed at it with a sword from the tomb, and sang Tom’s rhyme.',
        'Tom came, broke the barrow open to the sun, and banished the wight. From the hoard he gave each hobbit a long dagger, leaf-shaped, made long ago by the Men of Westernesse in their war against the Witch-king of Angmar. Merry, waking, remembered the Men of Carn Dûm coming at night.',
      ],
      sources: ['FR I.8 “Fog on the Barrow-downs”'],
    },
    {
      id: 'toms-farewell', name: 'Tom’s farewell', kind: 'detail', at: S(90, -5.5), rank: 5,
      certainty: 'conjecture',
      lore: ['Tom rode with them to the edge of his country on 29 September, where the downs fall to the East Road, and left them there, telling them to go to Bree and stay at the Prancing Pony, whose keeper was Barliman Butterbur.'],
      sources: ['FR I.8 “Fog on the Barrow-downs”'],
    },

    // ---------------------------------------------------------------- Bree-land
    {
      id: 'bree', name: 'Bree', kind: 'city', at: [-779.4, -602.4], rank: 1, priority: 1,
      model: { type: 'smials', holes: 4, houses: 8, size: 0.8, seed: 13 },
      certainty: 'text',
      lore: [
        'The chief village of Bree-land, on the west slope of Bree-hill, behind a dike and a thick hedge with gates where the road went through. Men and hobbits lived there together, the Men in houses, the hobbits mostly in holes up the hill.',
        'The hobbits came to its West-gate after dark on 29 September and were questioned by the gatekeeper, Harry Goatleaf.',
      ],
      sources: ['FR I.9 “At the Sign of the Prancing Pony”'],
    },
    {
      id: 'prancing-pony', name: 'The Prancing Pony', kind: 'inn', at: [-780.1, -601.9], rank: 3, priority: 1,
      model: { type: 'inn', size: 0.9 },
      certainty: 'text',
      lore: [
        'The inn at Bree, kept by Barliman Butterbur. Frodo, travelling as Mr Underhill, stood on a table in the common room and sang a song about the Man in the Moon, fell off, and the Ring slipped onto his finger: he vanished in front of everyone.',
        'There they met Strider, a Ranger, and Butterbur at last remembered a letter Gandalf had left with him in the summer, with a verse in it: All that is gold does not glitter. That night Strider kept them in a parlour, and in the morning the beds in their room were found slashed.',
      ],
      sources: ['FR I.9', 'FR I.10 “Strider”', 'FR I.11 “A Knife in the Dark”'],
    },
    {
      id: 'bree-hill', name: 'Bree-hill', kind: 'mountain', at: [-778.8, -602.9], rank: 5,
      certainty: 'text',
      lore: ['The hill at the centre of Bree-land, with Bree on its western side.'],
      sources: ['FR I.9'],
    },
    {
      id: 'bree-crossroads', name: 'The Bree crossroads', kind: 'road', at: [-781.2, -601.5], rank: 6,
      certainty: 'text',
      lore: ['Just west of Bree the old Greenway coming up from the south met the East Road. Strangers travelling the Greenway brought the news that troubled Bree that autumn.'],
      sources: ['FR I.9'],
    },
    {
      id: 'bill-ferny', name: 'Bill Ferny’s house', kind: 'house', at: [-778.9, -601.7], rank: 6,
      certainty: 'conjecture',
      lore: [
        'Bill Ferny, a surly Breelander in league with a squint-eyed Southerner, spied for the Riders. In the morning of 30 September, when the inn’s ponies had all been driven off, he sold the hobbits a half-starved pony for three times its worth: Bill, who came with them all the way to Moria.',
        'As they left Bree, Ferny leered at them over his hedge. Sam threw an apple and hit him on the nose.',
      ],
      sources: ['FR I.11 “A Knife in the Dark”'],
    },
    {
      id: 'staddle', name: 'Staddle', kind: 'city', at: [-777.4, -601.1], rank: 5,
      certainty: 'text',
      lore: ['The village on the south-eastern side of Bree-hill, where most of Bree-land’s hobbits lived.'],
      sources: ['FR I.9'],
    },
    {
      id: 'combe', name: 'Combe', kind: 'city', at: [-776.6, -603.1], rank: 5,
      certainty: 'text',
      lore: ['A village in a deep valley a little east of Bree-hill.'],
      sources: ['FR I.9'],
    },
    {
      id: 'archet', name: 'Archet', kind: 'city', at: [-776.2, -605.6], rank: 5,
      certainty: 'text',
      lore: ['The village on the edge of the Chetwood, north-east of Bree-hill.'],
      sources: ['FR I.9'],
    },
  ],

  journeys: [
    {
      id: 'ring-sets-out', name: 'The Ring sets out: Bag End to Rivendell', who: 'Frodo', color: '#ffd27a', rank: 1,
      lore: ['Frodo’s journey with Sam and Pippin, joined by Merry at the Ferry and by Strider at Bree, from Bag End to the Ford of Bruinen, 23 September to 20 October 3018. Dates are from the Tale of Years and the story; where the exact spot of a stop is not told, the map says so.'],
      sources: ['FR Book I', 'App. B'],
      stops: [
        { place: 'bag-end', date: 'TA 3018-09-23', title: 'Leaving Bag End', text: 'Out of the back door at nightfall, with Sam and Pippin.' },
        { place: 'first-camp', date: 'TA 3018-09-23', title: 'The first night', text: 'Asleep under trees in the Green Hill Country.' },
        { place: 'rider-on-the-road', date: 'TA 3018-09-24', title: 'A Black Rider', text: 'They hide by the lane as a Rider sniffs for them.' },
        { place: 'gildor', date: 'TA 3018-09-24', title: 'Gildor’s Elves', text: 'A night with the Elves in Woody End.' },
        { place: 'bamfurlong', date: 'TA 3018-09-25', via: [S(26, 9), S(30, 10)], title: 'Farmer Maggot', text: 'A short cut to mushrooms; Maggot drives them to the Ferry.' },
        { place: 'bucklebury-ferry', date: 'TA 3018-09-25', via: [S(35.5, 10)], title: 'The Ferry', text: 'Merry poles them across; a Rider searches the landing behind.' },
        { place: 'crickhollow', date: 'TA 3018-09-25', title: 'Crickhollow', text: 'The conspiracy unmasked: the others are coming too.' },
        { place: 'forest-gate', date: 'TA 3018-09-26', title: 'Into the Old Forest', text: 'Under the Hedge by Merry’s tunnel.' },
        { place: 'bonfire-glade', date: 'TA 3018-09-26', title: 'The Bonfire Glade', text: 'The trees close in; the paths bend south.' },
        { place: 'old-man-willow', date: 'TA 3018-09-26', via: [S(55, 9)], title: 'Old Man Willow', text: 'Merry and Pippin caught in the tree; Tom Bombadil sings them free.' },
        { place: 'bombadil', date: 'TA 3018-09-26', via: [S(64, 14)], title: 'Tom Bombadil', text: 'Two nights in the house of Tom and Goldberry.' },
        { place: 'downs-stone', date: 'TA 3018-09-28', title: 'The Barrow-downs', text: 'Lunch by a standing stone; they wake into fog.' },
        { place: 'the-barrow', date: 'TA 3018-09-28', via: [S(85, -3)], title: 'The Barrow-wight', text: 'Caught in a barrow; Frodo sings Tom’s rhyme.' },
        { place: 'toms-farewell', date: 'TA 3018-09-29', title: 'Tom’s farewell', text: 'Tom brings them to the Road and turns back.' },
        { place: 'prancing-pony', date: 'TA 3018-09-29', via: [[-785, -603.5]], title: 'The Prancing Pony', text: 'Mr Underhill vanishes; Strider; Gandalf’s letter.' },
        { place: 'bill-ferny', date: 'TA 3018-09-30', title: 'Leaving Bree', text: 'Bill the pony; Sam’s apple.' },
        { place: 'chetwood-camp', date: 'TA 3018-09-30', title: 'Into the Chetwood', text: 'Strider leads them off the road.' },
        { place: 'midgewater', date: 'TA 3018-10-02', title: 'Midgewater Marshes', text: 'Midges and neekerbreekers. On the night of the 3rd, flashes of light on Weathertop.' },
        { place: 'weathertop', date: 'TA 3018-10-06', via: [[-700, -612], [-690, -618], [-685, -612]], title: 'Weathertop', text: 'Up the hill; Gandalf’s mark on a stone; five Riders below.' },
        { place: 'weathertop-dell', date: 'TA 3018-10-06', title: 'A knife in the dark', text: 'Attacked at night in the dell. Frodo puts on the Ring and is stabbed.' },
        { place: 'last-bridge', date: 'TA 3018-10-13', via: [[-670, -598], [-640, -596], [-612, -597]], title: 'The Last Bridge', text: 'An elf-stone on the bridge: the way is clear.' },
        { place: 'stone-trolls', date: 'TA 3018-10-18', via: [[-580, -612], [-560, -622], [-545, -616]], title: 'The stone trolls', text: 'Bilbo’s three trolls, still standing; Sam sings.' },
        { place: 'glorfindel', date: 'TA 3018-10-18', title: 'Glorfindel', text: 'An Elf-lord on a white horse comes down the Road.' },
        { place: 'ford-of-bruinen', date: 'TA 3018-10-20', title: 'The Ford', text: 'Asfaloth carries Frodo over; the river rises against the Nine.' },
        { place: 'rivendell', date: 'TA 3018-10-24', title: 'Rivendell', text: 'Frodo wakes in the house of Elrond.' },
      ],
    },
  ],

  moments: [
    { date: 'TA 1601', title: 'The Shire is settled', text: 'Marcho and Blanco lead hobbits from Bree over the Brandywine Bridge to settle the land beyond. The Shire-reckoning begins.', places: ['the-shire', 'brandywine-bridge'] },
    { date: 'TA 3001-09-22', title: 'Bilbo’s farewell party', text: 'Bilbo’s eleventy-first birthday. He vanishes in front of his guests and leaves the Shire, leaving the Ring to Frodo.', places: ['party-field', 'bag-end'] },
    { date: 'TA 3018-04-12', title: 'The shadow of the past', text: 'Gandalf comes back to Bag End and tells Frodo what his ring is.', places: ['bag-end'] },
    { date: 'TA 3018-09-23', title: 'Three is company', text: 'Frodo leaves Bag End with Sam and Pippin. A Black Rider comes to Hobbiton at nightfall.', places: ['bag-end', 'hobbiton'] },
    { date: 'TA 3018-09-26', title: 'The Old Forest', text: 'Old Man Willow; Tom Bombadil.', places: ['old-forest', 'old-man-willow', 'bombadil'] },
    { date: 'TA 3018-09-29', title: 'At the Sign of the Prancing Pony', text: 'Rescued from the barrow in the morning, the hobbits reach Bree at night and meet Strider.', places: ['the-barrow', 'prancing-pony'] },
    { date: 'TA 3018-09-30', title: 'The Riders strike', text: 'In the early hours Crickhollow and the inn at Bree are both raided. Frodo leaves Bree with Strider.', places: ['crickhollow', 'prancing-pony'] },
  ],
};
