// THE GREAT RIVER: the Anduin from Lórien to Rauros, and the Breaking of the Fellowship.
//
// The end of The Fellowship of the Ring, 16 to 26 February 3019. This region also holds the whole
// course of the Anduin, from the north to the sea, because every region it passes through uses it,
// and the Company's journey from Rivendell to Parth Galen. Same format as mordor.js.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

// ------------------------------------------------------------------ shapes
const ANDUIN_NORTH = [[-398, -735], [-394, -690], [-388, -640], [-383, -590], [-380, -540], [-381, -505], [-384, -470], [-386.2, -435.9]];
const ANDUIN_MID = [[-382, -418], [-372, -398], [-352, -375], [-325, -352], [-292, -333], [-255, -318], [-218, -306], [-182, -297], [-150, -290], [-122, -284], [-100, -279], [-92, -275.5], [-86, -271], [-80, -265.5], [-74, -259.5], [-70, -254.5], [-68.6, -251.8], [-67, -247], [-65.2, -241.5], [-63.4, -237], [-61.4, -234.2], [-60.9, -232], [-61.4, -230.5]];
const ANDUIN_SOUTH = [[-61.4, -230.5], [-59.8, -222], [-56, -210], [-50, -197], [-42, -185], [-34, -175], [-28, -160], [-20, -146], [-12, -132], [-4, -120], [2, -106], [6, -92], [9, -78], [12, -62], [15, -46], [17, -30], [18, -16], [17.5, -5], [15, 4], [11, 16], [8, 30], [7, 46], [9, 62], [7, 78], [2, 94], [-5, 110], [-12, 126], [-18, 142], [-24, 158], [-30, 172]];
const ANDUIN_ABOVE = [...ANDUIN_NORTH, ...ANDUIN_MID];
const ANDUIN = [...ANDUIN_ABOVE, ...ANDUIN_SOUTH.slice(1)];

const BROWN_LANDS = [[-374, -404], [-330, -362], [-255, -326], [-182, -305], [-118, -293], [-118, -335], [-200, -362], [-300, -412], [-362, -432]];
const WOLD = [[-352, -366], [-292, -324], [-218, -298], [-150, -282], [-150, -262], [-230, -270], [-310, -298], [-356, -338]];
const EMYN_MUIL = [[-126, -300], [-92, -299], [-56, -291], [-12, -270], [14, -240], [9, -200], [-16, -188], [-44, -198], [-57, -209], [-70, -220], [-88, -244], [-108, -270]];
const NEN_HITHOEL = [[-68.4, -250], [-66, -249.4], [-64, -245.8], [-62.2, -240.8], [-60.6, -236.6], [-60.6, -234.9], [-62.4, -235.1], [-64.8, -237.8], [-66.4, -242], [-67.6, -246.6]];
const WETWANG = [[-80, -215], [-58, -214], [-44, -192], [-60, -186], [-82, -196]];

export default {
  id: 'great-river',
  name: 'The Great River',
  title: 'From Lórien to the Falls of Rauros',
  about: 'Nine days down the Anduin in Elven boats: the Brown Lands, Gollum on a log, Sarn Gebir, the Argonath, Nen Hithoel, and the Breaking of the Fellowship at Parth Galen.',
  bounds: { x0: -400, y0: -442, x1: -20, y1: -175 },
  home: { x: -150, y: -300, tilt: 0.55, heading: 0 },

  terrain: [
    { op: 'area', poly: BROWN_LANDS, feet: 880, edge: 12, noise: { feet: 120, scale: 14 } },
    { op: 'area', poly: WOLD, feet: 1000, edge: 12, noise: { feet: 120, scale: 12 } },
    { op: 'area', poly: EMYN_MUIL, feet: 1150, edge: 8, noise: { feet: 120, scale: 6 } },
    { op: 'hills', poly: EMYN_MUIL, feet: 650, scale: 3.2, edge: 5, ridged: true },
    { op: 'area', poly: WETWANG, feet: 330, edge: 6, noise: { feet: 15, scale: 3 } },
    { op: 'cone', at: [-67.6, -236], base: { radius: 2.2, feet: 950 }, cone: { radius: 0.7, feet: 250 } },     // Amon Hen
    { op: 'cone', at: [-58.4, -236.2], base: { radius: 2.2, feet: 900 }, cone: { radius: 0.7, feet: 220 } },   // Amon Lhaw
    { op: 'cone', at: [-62.6, -233.3], base: { radius: 0.7, feet: 750 }, cone: { radius: 0.35, feet: 500 } },  // Tol Brandir
    { op: 'paint', poly: BROWN_LANDS, channel: 'fields', value: 0.85, edge: 8, noise: 0.4 },
    { op: 'paint', poly: BROWN_LANDS, channel: 'growth', value: 0, edge: 8, mode: 'set' },
    { op: 'paint', poly: WOLD, channel: 'growth', value: 0.55, edge: 8, noise: 0.4 },
    { op: 'paint', poly: EMYN_MUIL, channel: 'scree', value: 0.6, edge: 4, noise: 0.5 },
    { op: 'paint', poly: EMYN_MUIL, channel: 'pale', value: 0.3, edge: 4, noise: 0.5 },
    { op: 'paint', poly: WETWANG, channel: 'marsh', value: 1, edge: 4, noise: 0.3 },
  ],

  rivers: [
    {
      id: 'anduin', name: 'Anduin', kind: 'river', path: ANDUIN, width: 4.2, color: '#5c6f78',
      carve: [
        { path: ANDUIN_ABOVE, width: 1.6, floor: [1500, 1200, 1000, 900, 850, 780, 720, 680, 640, 600, 560, 460], bank: 200 },
        { path: [[-92, -275.5], [-86, -271], [-80, -265.5], [-74, -259.5], [-70, -254.5], [-68.6, -251.8]], width: 0.9, floor: [560, 540, 520, 500, 485, 480], bank: 900 },
        { path: ANDUIN_SOUTH, width: 3.4, floor: [330, 300, 270, 240, 200, 160, 120, 80, 40, 10] },
      ],
      names: [{ name: 'Anduin', lang: 'Sindarin', meaning: 'Long River' }, { name: 'The Great River' }],
      labels: [{ t: 0.06, minPx: 0.6 }, { t: 0.3, minPx: 0.8 }, { t: 0.62, minPx: 1 }, { t: 0.9, minPx: 1.6 }],
      certainty: 'text',
      lore: [
        'The Great River, running from the far north of Middle-earth past Lórien, through the Emyn Muil and over the Falls of Rauros, then south past Minas Tirith to the Bay of Belfalas.',
        'The Company went down it for nine days in three grey Elven boats, from the Silverlode to Parth Galen. Further south it was the western moat of Ithilien and of Gondor’s defence against Mordor, crossed at Osgiliath and guarded at Cair Andros.',
      ],
      sources: ['FR II.9 “The Great River”', 'RK V.4 “The Siege of Gondor”'],
    },
  ],

  lakes: [
    {
      id: 'nen-hithoel', name: 'Nen Hithoel', kind: 'water', rank: 3, poly: NEN_HITHOEL, level: 470, depth: 90, shore: 0.6, tint: '#26343a',
      names: [{ name: 'Nen Hithoel', lang: 'Sindarin', meaning: 'Mist-cool Water' }],
      label: { minPx: 6, maxPx: 120 },
      certainty: 'text',
      lore: ['The long oval lake in the hills above Rauros, entered through the Gates of Argonath. At its far end stood the island of Tol Brandir, with the green hills of Amon Hen and Amon Lhaw on either shore.'],
      sources: ['FR II.9 “The Great River”', 'FR II.10 “The Breaking of the Fellowship”'],
    },
  ],

  roads: [
    {
      id: 'portage-way', name: 'The portage-way', certainty: 'conjecture',
      path: [[-92.6, -274.8], [-89.4, -272.8], [-86.6, -270.3], [-83.4, -267.6], [-80.6, -264.8], [-77.4, -261.9], [-74.6, -258.8]],
      labels: [{ t: 0.5, minPx: 10 }],
      lore: ['An old path on the west bank, made by the Men of Gondor in the days of their power, for carrying boats past the rapids of Sarn Gebir. Aragorn found it on 24 February, and the Company carried the boats and their baggage along it.'],
      sources: ['FR II.9 “The Great River”'],
    },
  ],

  areas: [
    { id: 'brown-lands', name: 'The Brown Lands', kind: 'plain', poly: BROWN_LANDS, label: { at: [-240, -350], size: 'm', minPx: 1, maxPx: 12 }, certainty: 'maps',
      lore: ['A wide, withered waste on the east bank of the Anduin below Lórien, where nothing seemed to grow. The Company passed it on 17 and 18 February.'], sources: ['FR II.9 “The Great River”'] },
    { id: 'the-wold', name: 'The Wold', kind: 'plain', poly: WOLD, label: { at: [-250, -290], size: 's', minPx: 1.5, maxPx: 14 }, certainty: 'maps',
      lore: ['The bare downs of north-eastern Rohan on the west bank of the river.'], sources: ['FR II.9 “The Great River”'] },
    { id: 'emyn-muil', name: 'Emyn Muil', kind: 'region', poly: EMYN_MUIL, label: { at: [-30, -255], size: 'm', minPx: 1.2, maxPx: 14 }, certainty: 'maps',
      names: [{ name: 'Emyn Muil', lang: 'Sindarin' }],
      lore: ['A maze of grey, broken hills and sheer ravines through which the Anduin cuts its way, with the rapids of Sarn Gebir, the Argonath and Nen Hithoel in its gorge. Frodo and Sam struck east into its eastern half at the end of the first book.'],
      sources: ['FR II.9', 'FR II.10'] },
    { id: 'wetwang', name: 'The Wetwang', kind: 'plain', poly: WETWANG, label: { at: [-62, -200], size: 's', minPx: 2.5, maxPx: 20 }, certainty: 'maps',
      names: [{ name: 'Nindalf', lang: 'Sindarin', meaning: 'Wet-flat' }],
      lore: ['The fens below Rauros where the Entwash runs into the Anduin through many mouths.'], sources: ['FR II.10 “The Breaking of the Fellowship”'] },
  ],

  places: [
    {
      id: 'gollum-log', name: 'Something on a log', kind: 'detail', at: [-255, -318.6], rank: 5,
      certainty: 'conjecture',
      lore: ['One night on the river Sam, on watch, saw a log floating after the boats with two pale lamp-like eyes above it; then a small dark shape paddling. Frodo knew it was Gollum. Aragorn had seen him following since Moria, and had tried to catch him once without success.'],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'sarn-gebir', name: 'Sarn Gebir', kind: 'water', at: [-82, -267.5], rank: 3,
      names: [{ name: 'Sarn Gebir', lang: 'Sindarin', meaning: 'Stone-spikes' }],
      certainty: 'text',
      lore: ['A long stretch of rapids where the river runs fast between rocks like teeth, impassable to boats. Boromir would have gone down the west bank from here, on foot, to Minas Tirith; Aragorn would not decide until they had passed it.'],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'arrows-in-the-dark', name: 'Arrows in the dark', kind: 'battle', at: [-93, -275.9], rank: 4,
      certainty: 'conjecture',
      lore: [
        'On the night of 23 February the current carried the boats into the head of the rapids before they knew it. As they struggled back towards the west bank, Orcs on the east bank shot at them; an arrow struck Frodo in the back and fell away, turned by the mithril-coat.',
        'Then a great winged shape, darker than the night, came over the river from the south. Legolas bent the bow of Lórien and shot, crying Elbereth Gilthoniel!, and the shape fell with a shriek out of sight on the eastern shore. Frodo felt a deadly cold in his old wound.',
      ],
      sources: ['FR II.9 “The Great River”', 'App. B'],
    },
    {
      id: 'argonath', name: 'The Argonath', kind: 'statue', at: [-68.9, -252.6], rank: 2, priority: 1,
      model: { type: 'pillars', size: 2.2, gap: 0.55, turn: 3.1416 },
      names: [{ name: 'Argonath', lang: 'Sindarin', meaning: 'Royal Stones' }, { name: 'The Pillars of the Kings' }, { name: 'The Gates of Argonath' }],
      view: { distance: 5, tilt: 1.15, heading: 3.0 },
      certainty: 'text',
      lore: [
        'Two vast figures of kings carved out of the rock, standing on great pedestals on either side of a narrow gorge where the river runs fast, each with the left hand raised palm outwards in warning and an axe in the right hand, crowned helms on their heads. They marked the northern border of Gondor.',
        'The Company passed between them on 25 February. Aragorn stood up in his boat, and to Frodo he seemed a king returning from exile. Long have I desired, he said, to look upon the likenesses of Isildur and Anárion, my sires of old.',
      ],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'tol-brandir', name: 'Tol Brandir', kind: 'mountain', at: [-62.8, -233.2], rank: 3,
      names: [{ name: 'Tol Brandir', lang: 'Sindarin', meaning: 'Tall-Steep Isle' }, { name: 'The Tindrock' }],
      certainty: 'text',
      lore: ['A steep, sheer island of rock standing at the head of the falls, with trees about its upper slopes. No man or beast was known ever to have set foot on it.'],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'rauros', name: 'Rauros', kind: 'water', at: [-61.4, -230.4], rank: 2, priority: 1,
      names: [{ name: 'Rauros', lang: 'Sindarin', meaning: 'Roaring Spray' }, { name: 'The Falls of Rauros' }],
      certainty: 'text',
      lore: ['The great falls where the Anduin plunges out of the hills below Tol Brandir. Their roar could be heard all over the lake. The Company camped within sound of them at Parth Galen on 25 February.'],
      sources: ['FR II.9 “The Great River”', 'FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'north-stair', name: 'The North Stair', kind: 'stair', at: [-63.6, -230.9], rank: 6,
      certainty: 'conjecture',
      lore: ['An ancient stair cut in the rock beside Rauros, by which travellers going south could climb down with their boats on their backs. It was the Company’s road on to Minas Tirith, if they went that way.'],
      sources: ['FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'parth-galen', name: 'Parth Galen', kind: 'camp', at: [-65.3, -238.9], rank: 1,
      names: [{ name: 'Parth Galen', lang: 'Sindarin', meaning: 'Green Lawn' }],
      view: { distance: 9, tilt: 1.0, heading: 0.4 },
      certainty: 'text',
      lore: [
        'A green lawn on the western shore of Nen Hithoel, at the foot of Amon Hen. The Company camped there on 25 February. In the morning Aragorn put the choice to Frodo: east to Mordor, or west with Boromir to Minas Tirith. Frodo asked for an hour alone to think, and walked up into the woods of the hill.',
      ],
      sources: ['FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'boromir-glade', name: 'Boromir’s temptation', kind: 'event', at: [-66.6, -237.6], rank: 5,
      certainty: 'conjecture',
      lore: [
        'In a glade on the slopes of Amon Hen, Frodo sat on a stone. Boromir followed him, and talked, gently at first, of Gondor and of using the Ring against the Enemy; then he begged to borrow it, and then, his face changed, leapt at Frodo to take it.',
        'Frodo slipped on the Ring and vanished. Boromir, stumbling, fell over a stone; the madness left him and he wept.',
      ],
      sources: ['FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'amon-hen', name: 'Amon Hen', kind: 'mountain', at: [-67.6, -236], rank: 3, priority: 1,
      names: [{ name: 'Amon Hen', lang: 'Sindarin', meaning: 'Hill of the Eye' }, { name: 'The Hill of Sight' }],
      certainty: 'text',
      lore: ['The hill on the western shore at the end of Nen Hithoel, made by the Men of Gondor of old into a place of watching, with the Seat of Seeing on its top.'],
      sources: ['FR II.9', 'FR II.10'],
      related: ['seat-of-seeing', 'parth-galen'],
    },
    {
      id: 'seat-of-seeing', name: 'The Seat of Seeing', kind: 'eye', at: [-67.55, -235.85], rank: 6,
      certainty: 'text',
      lore: [
        'A high seat on four pillars at the top of a stair on Amon Hen. Frodo, still wearing the Ring, climbed it without thinking and sat. He saw war everywhere: Orcs in the Misty Mountains, Men riding in Rohan, smoke and fire, Minas Tirith shining white, and at last the dark tower of Barad-dûr.',
        'He felt the Eye searching, nearer and nearer, and a voice cried in him: Take it off! Take it off! Fool, take it off! For one moment he was free to choose, and he took the Ring off his finger.',
      ],
      sources: ['FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'amon-lhaw', name: 'Amon Lhaw', kind: 'mountain', at: [-58.4, -236.2], rank: 4,
      names: [{ name: 'Amon Lhaw', lang: 'Sindarin', meaning: 'Hill of the Ear' }, { name: 'The Hill of Hearing' }],
      certainty: 'text',
      lore: ['The hill on the eastern shore, opposite Amon Hen, with the eastern Emyn Muil and the road to Mordor behind it.'],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'frodo-and-sam-go-on', name: 'Frodo and Sam go on alone', kind: 'event', at: [-61.8, -239], rank: 4,
      certainty: 'conjecture',
      lore: [
        'Frodo decided to go alone, invisible, to spare his friends. He crept back to the shore and pushed a boat out. Sam guessed it, ran down, and jumped after the boat into deep water; he could not swim, and sank. Frodo hauled him out by the hair and into the boat.',
        'So they went together, across Nen Hithoel to the eastern shore under Amon Lhaw, and into the hills towards Mordor. That is where the first book ends.',
      ],
      sources: ['FR II.10 “The Breaking of the Fellowship”'],
    },
    {
      id: 'boromirs-fall', name: 'The death of Boromir', kind: 'battle', at: [-66.4, -240.6], rank: 3,
      certainty: 'conjecture',
      facts: [['Date', '26 February 3019'], ['Told in', 'the first chapter of The Two Towers']],
      lore: [
        'From the top of Amon Hen Aragorn heard a great horn blowing in the woods below: Boromir’s. Running down, he found him sitting with his back to a tree, pierced with many black-feathered arrows, his sword broken and his horn cloven, with slain Orcs heaped about him. Merry and Pippin had been with him. The Orcs had bound them and carried them off.',
        'Boromir told Aragorn that he had tried to take the Ring from Frodo, and was sorry. He begged him to go to Minas Tirith and save his people, and died. The Two Towers begins here. Where in the woods it happened is not told.',
      ],
      sources: ['TT III.1 “The Departure of Boromir”'],
      related: ['funeral-boat', 'parth-galen'],
    },
    {
      id: 'funeral-boat', name: 'Boromir’s funeral boat', kind: 'detail', at: [-61.9, -231.6], rank: 5,
      certainty: 'text',
      lore: [
        'They laid Boromir in one of the grey Elven boats, his cloven horn and the hilt and shards of his sword beside him and the swords of his enemies at his feet, and let the river take it past Tol Brandir and over Rauros. Aragorn and Legolas sang a lament of the three winds for him.',
        'Three nights later his brother Faramir, by the Anduin far to the south, saw the grey boat glide past him in the dark with Boromir lying in it. The two halves of the horn were afterwards found in the river.',
      ],
      sources: ['TT III.1 “The Departure of Boromir”', 'TT IV.5 “The Window on the West”'],
    },
  ],

  journeys: [
    {
      id: 'company', name: 'The Company of the Ring', who: 'The Nine Walkers', color: '#bfe8ff', rank: 1,
      lore: ['The journey of the Nine Walkers, Frodo, Sam, Merry, Pippin, Gandalf, Aragorn, Boromir, Legolas and Gimli, from Rivendell to the Breaking of the Fellowship at Parth Galen, 25 December 3018 to 26 February 3019. Dates are from the Tale of Years and the story; stops whose exact place is not told are marked.'],
      sources: ['FR Book II', 'App. B'],
      stops: [
        { place: 'rivendell', date: 'TA 3018-12-25', title: 'The Company sets out', text: 'At dusk, nine walkers to set against the Nine Riders.' },
        { at: [-492, -555], date: 'TA 3019-01-01', via: [[-487, -597], [-496, -585]], title: 'South by night', text: 'Over the Loudwater and south through empty land, keeping the mountains on their left.', certainty: 'conjecture' },
        { place: 'hollin-camp', date: 'TA 3019-01-08', title: 'Hollin', text: 'Crebain over the hills. They turn towards Caradhras.' },
        { place: 'snow-ledge', date: 'TA 3019-01-11', via: [[-486, -466], [-475, -463.5]], title: 'Snow on Caradhras', text: 'The storm beats them on the mountain’s shoulder.' },
        { place: 'wolf-knoll', date: 'TA 3019-01-13', via: [[-478, -463]], title: 'The wolves', text: 'Wargs in the night; Gandalf sets the trees alight.' },
        { place: 'west-gate', date: 'TA 3019-01-13', via: [[-489, -450], [-490, -444], [-486, -442]], title: 'The Doors of Durin', text: 'Speak, friend, and enter. The Watcher in the Water.' },
        { place: 'moria-well', date: 'TA 3019-01-13', via: [[-475, -441.6]], title: 'The well', text: 'Pippin’s stone, and the tapping in the deep.' },
        { place: 'hall-21', date: 'TA 3019-01-14', via: [[-466, -444]], title: 'The Twenty-first Hall', text: 'Daylight from a high window.' },
        { place: 'mazarbul', date: 'TA 3019-01-15', title: 'Balin’s tomb', text: 'We cannot get out. Drums in the deep.' },
        { place: 'bridge-of-khazad-dum', date: 'TA 3019-01-15', title: 'The Bridge', text: 'Gandalf falls with the Balrog.' },
        { place: 'dimrill-gate', date: 'TA 3019-01-15', title: 'Out into the light', text: 'Down the Dimrill Stair; they weep for Gandalf.' },
        { place: 'mirrormere', date: 'TA 3019-01-15', title: 'The Mirrormere', text: 'Durin’s crown in the still water.' },
        { place: 'nimrodel-ford', date: 'TA 3019-01-15', via: [[-431.5, -444.5], [-425, -443.5]], title: 'The Nimrodel', text: 'Late at night, the eaves of Lórien.' },
        { place: 'silverlode-crossing', date: 'TA 3019-01-16', via: [[-420.6, -443.1]], title: 'Over the Silverlode', text: 'By a bridge of ropes, then blindfold into the Naith.' },
        { place: 'cerin-amroth', date: 'TA 3019-01-17', title: 'Cerin Amroth', text: 'Elanor and niphredil; Aragorn remembers Arwen.' },
        { place: 'caras-galadhon', date: 'TA 3019-01-17', title: 'Caras Galadhon', text: 'Before Celeborn and Galadriel. Nearly a month of rest.' },
        { place: 'the-tongue', date: 'TA 3019-02-16', title: 'Farewell to Lórien', text: 'Boats, cloaks, lembas, and Galadriel’s gifts.' },
        { at: [-325, -352], date: 'TA 3019-02-17', via: [[-382, -418], [-352, -375]], title: 'Down the Great River', text: 'The Brown Lands on the left, the Wold on the right.', certainty: 'conjecture' },
        { place: 'gollum-log', date: 'TA 3019-02-18', via: [[-292, -333]], title: 'Something on a log', text: 'Gollum is following them.' },
        { at: [-150, -290], date: 'TA 3019-02-21', via: [[-218, -306], [-182, -297]], title: 'Into the Emyn Muil', text: 'Grey hills close in on both sides.', certainty: 'conjecture' },
        { place: 'arrows-in-the-dark', date: 'TA 3019-02-23', via: [[-122, -284], [-100, -279]], title: 'Arrows in the dark', text: 'Orc-arrows at the rapids; Legolas shoots down a winged shadow.' },
        { at: [-74.6, -258.8], date: 'TA 3019-02-24', via: [[-89.4, -272.8], [-83.4, -267.6], [-77.4, -261.9]], title: 'The portage-way', text: 'Carrying the boats past Sarn Gebir.' },
        { place: 'argonath', date: 'TA 3019-02-25', title: 'The Argonath', text: 'Between the Pillars of the Kings.' },
        { place: 'parth-galen', date: 'TA 3019-02-25', via: [[-67, -247], [-65.6, -243]], title: 'Parth Galen', text: 'Camp on the green lawn within sound of Rauros.' },
        { place: 'boromir-glade', date: 'TA 3019-02-26', title: 'Boromir', text: 'Boromir tries to take the Ring. Frodo puts it on and flees.' },
        { place: 'seat-of-seeing', date: 'TA 3019-02-26', title: 'The Seat of Seeing', text: 'The Eye searches for him. Take it off!' },
        { place: 'frodo-and-sam-go-on', date: 'TA 3019-02-26', via: [[-65.6, -238.4]], title: 'The Breaking of the Fellowship', text: 'Frodo and Sam cross to the eastern shore, alone together.' },
      ],
    },
  ],

  moments: [
    { date: 'TA 3019-02-16', title: 'Farewell to Lórien', text: 'The Company leaves Lórien by boat. Gollum, hidden on the west bank, watches them go.', places: ['the-tongue'] },
    { date: 'TA 3019-02-23', title: 'Sarn Gebir', text: 'The boats are attacked by night above the rapids.', places: ['arrows-in-the-dark', 'sarn-gebir'] },
    { date: 'TA 3019-02-25', title: 'The Argonath', text: 'The Company passes the Pillars of the Kings and camps at Parth Galen.', places: ['argonath', 'parth-galen'] },
    { date: 'TA 3019-02-26', title: 'The Breaking of the Fellowship', text: 'Frodo sees the Eye from Amon Hen. He and Sam go on alone into the Emyn Muil.', places: ['seat-of-seeing', 'frodo-and-sam-go-on'] },
  ],
};
