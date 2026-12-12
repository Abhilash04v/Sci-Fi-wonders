// THE APPROACHES TO MORDOR: Ithilien, the Anduin, the Dagorlad and the Dead Marshes.
//
// These lands belong to Gondor and Rhovanion, not to Mordor, but most of Mordor's story starts
// out here. They are kept in a region of their own so that a later Gondor or Rhovanion region can
// take them over without touching mordor.js. Same format as mordor.js; see the notes at its top.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

const ANDUIN = [[-34, -175], [-28, -160], [-20, -146], [-12, -132], [-4, -120], [2, -106], [6, -92], [9, -78], [12, -62], [15, -46], [17, -30], [18, -16], [17.5, -5], [15, 4], [11, 16], [8, 30], [7, 46], [9, 62], [7, 78], [2, 94], [-5, 110], [-12, 126], [-18, 142], [-24, 158], [-30, 172]];
const ITHILIEN = [[8, -100], [44, -102], [50, -90], [52, -60], [54, -30], [56, -10], [57, 10], [58, 40], [60, 70], [52, 82], [30, 88], [10, 96], [4, 80], [8, 60], [6, 40], [10, 20], [16, 0], [18, -20], [14, -50], [10, -80]];
const WESTLANDS = [[-40, -180], [-2, -180], [6, -100], [13, -40], [14, 6], [8, 60], [-2, 120], [-40, 180]];
const DAGORLAD = [[0, -150], [20, -152], [40, -140], [50, -122], [44, -113], [32, -109], [16, -111], [4, -120], [-2, -135]];
const DEAD_MARSHES = [[-18, -178], [0, -180], [18, -176], [30, -164], [24, -150], [10, -146], [-4, -150], [-16, -160]];
const DESOLATION = [[34, -124], [44, -126], [52, -120], [54, -112], [48, -106], [40, -106], [33, -112]];
const NORTH_WASTE = [[50, -180], [470, -180], [470, -136], [380, -134], [260, -120], [150, -108], [80, -116], [56, -116], [50, -126]];
const EMYN_ARNEN = [[10, 8], [18, 6], [24, 10], [24, 18], [16, 22], [9, 17]];

export default {
  id: 'approaches',
  name: 'The Approaches',
  title: 'Ithilien, the Anduin and the Dagorlad',
  about: 'The lands on Mordor’s doorstep: green Ithilien under the Mountains of Shadow, the Great River and the White City beyond it, and in the north the Battle Plain and the Dead Marshes.',
  bounds: { x0: -30, y0: -175, x1: 60, y1: 170 },

  terrain: [
    { op: 'base', feet: 450 },
    { op: 'area', poly: WESTLANDS, feet: 300, edge: 8, noise: { feet: 120, scale: 20 } },
    { op: 'ramp', poly: ITHILIEN, from: [14, 0, 140], to: [50, 0, 1300], edge: 8 },
    { op: 'hills', poly: ITHILIEN, feet: 380, scale: 7, edge: 4 },
    { op: 'area', poly: DAGORLAD, feet: 620, edge: 14, noise: { feet: 60, scale: 14 } },
    { op: 'area', poly: DEAD_MARSHES, feet: 330, edge: 10, noise: { feet: 25, scale: 6 } },
    { op: 'area', poly: DESOLATION, feet: 700, edge: 6 },
    { op: 'pits', poly: DESOLATION, count: 26, radius: [0.6, 1.4], depth: 60, seed: 9 },
    // the two slag-hills on which the Host of the West made its last stand
    { op: 'cone', at: [46.2, -110.6], cone: { radius: 1.3, feet: 340 } },
    { op: 'cone', at: [44.6, -112.6], cone: { radius: 1.1, feet: 280 } },
    { op: 'hills', poly: EMYN_ARNEN, feet: 800, scale: 4, edge: 3 },
    { op: 'noise', feet: 40, scale: 2.5 },
    { op: 'paint', poly: ITHILIEN, channel: 'growth', value: 0.95, edge: 4, noise: 0.25 },
    { op: 'paint', poly: WESTLANDS, channel: 'growth', value: 0.65, edge: 6, noise: 0.4 },
    { op: 'paint', poly: [[-8, -14], [12, -14], [14, 12], [-6, 14]], channel: 'fields', value: 0.75, edge: 3 },
    { op: 'paint', poly: DAGORLAD, channel: 'ash', value: 0.3, edge: 10 },
    { op: 'paint', poly: DESOLATION, channel: 'ash', value: 0.75, edge: 4 },
    { op: 'paint', poly: DESOLATION, channel: 'pits', value: 0.6, edge: 3 },
    { op: 'paint', poly: DEAD_MARSHES, channel: 'marsh', value: 1, edge: 6, noise: 0.3 },
    { op: 'paint', poly: NORTH_WASTE, channel: 'ash', value: 0.45, edge: 10, noise: 0.5 },
  ],

  ranges: [
    {
      id: 'ered-nimrais', name: 'Ered Nimrais', kind: 'mountain', rank: 2,
      names: [{ name: 'Ered Nimrais', lang: 'Sindarin', meaning: 'White Horn Mountains' }, { name: 'The White Mountains' }],
      path: [[-34, 26], [-26, 15], [-18, 8], [-10, 2.5], [-5, 0.5]],
      ridge: { feet: 8500, width: 11, rough: 0.7, profile: [1, 1, 0.95, 0.85, 0.6], taper: 4, seed: 12 },
      labels: [{ t: 0.3, minPx: 1.2 }],
      certainty: 'text',
      lore: ['Only the last, eastern end of the White Mountains reaches this map: Mindolluin, at whose feet Minas Tirith stands. A later region for Gondor and Rohan will draw the rest.'],
      sources: ['RK V.1 “Minas Tirith”'],
    },
  ],

  rivers: [
    {
      id: 'anduin', name: 'Anduin', kind: 'river', path: ANDUIN, width: 4.2, color: '#5c6f78',
      carve: { width: 3.4, floor: [260, 200, 150, 90, 40, 10] },
      names: [{ name: 'Anduin', lang: 'Sindarin', meaning: 'Long River' }, { name: 'The Great River' }],
      labels: [{ t: 0.25, minPx: 1 }, { t: 0.72, minPx: 1.6 }],
      certainty: 'text',
      lore: ['The Great River, running south from the far north of Middle-earth to the Bay of Belfalas. Here it is the western moat of Ithilien and of Gondor’s defence against Mordor, crossed at Osgiliath and guarded at the isle of Cair Andros.'],
      sources: ['FR II.9 “The Great River”'],
    },
    {
      id: 'morgulduin', name: 'Morgulduin', kind: 'river', path: [[54, -6.5], [50, -6], [45, -5.5], [39, -5], [33, -3.5], [27, -1], [22, 1.5], [16.5, 3]], width: 2.2, color: '#6f7d64',
      carve: { width: 2.2, floor: [1800, 1300, 950, 720, 500, 320, 180, 80] },
      names: [{ name: 'Morgulduin', lang: 'Sindarin', meaning: 'River of Black Sorcery' }],
      labels: [{ t: 0.55, minPx: 4 }],
      certainty: 'text',
      lore: ['The stream of the Morgul Vale, running west from Minas Morgul to the Anduin. Under the bridge before the city it flowed without a sound and steamed, but the vapour rising from it was deathly cold, and the meadows on its banks were full of pale flowers that glowed and gave off a smell of the grave.'],
      sources: ['TT IV.8 “The Stairs of Cirith Ungol”'],
    },
    {
      id: 'poros', name: 'Poros', kind: 'river', path: [[66, 74], [56, 79], [44, 83], [32, 86], [20, 90], [8, 93], [2, 94]], width: 2.4,
      carve: { width: 2, floor: [900, 600, 400, 260, 150, 60, 30] },
      labels: [{ t: 0.4, minPx: 2 }],
      certainty: 'maps',
      lore: ['The river that runs out of the Ephel Dúath to the Anduin and marks the southern edge of Ithilien. The Harad Road crossed it at the Crossings of Poros.'],
      sources: ['App. A, “The House of Eorl”'],
    },
    {
      id: 'henneth-stream', name: 'Stream of Henneth Annûn', kind: 'river', path: [[34, -56], [28, -54.4], [24.4, -53], [21, -52], [16, -52], [13, -54]], width: 1.6,
      carve: { width: 1.2, floor: [700, 520, 360, 240, 120, 80] },
      labels: [{ t: 0.3, minPx: 9 }],
      certainty: 'conjecture',
      lore: ['A stream of North Ithilien that falls over the cave of Henneth Annûn in a veil of water, fills the Forbidden Pool and runs on to the Anduin. Its course here is a guess.'],
      sources: ['TT IV.5 “The Window on the West”'],
    },
  ],

  roads: [
    {
      id: 'road-ithilien', name: 'Road through Ithilien', path: [[52, -104.4], [47, -98], [43, -86], [40, -72], [38.4, -56], [37.4, -40], [36.8, -24], [36.2, -12], [36, -6]], certainty: 'text', labels: [{ t: 0.45, minPx: 3 }],
      lore: ['The old road of Gondor running south from the Morannon through Ithilien to the Cross-roads, and on as the Harad Road. Frodo, Sam and Gollum kept close beside it, but off it; the Host of the West marched up it to the Black Gate.'],
      sources: ['TT IV.4 “Of Herbs and Stewed Rabbit”', 'RK V.10 “The Black Gate Opens”'],
    },
    {
      id: 'harad-road', name: 'Harad Road', path: [[36, -6], [37, 8], [39, 24], [41, 40], [42, 56], [42.4, 72], [42.6, 84], [41, 100], [38, 120], [34, 140], [30, 168]], certainty: 'text', labels: [{ t: 0.4, minPx: 3 }],
      lore: ['The road south from the Cross-roads towards Harad, crossing the Poros. Along it the Southrons came north to Sauron’s muster.'],
      sources: ['TT IV.7 “Journey to the Cross-roads”'],
    },
    {
      id: 'morgul-road', name: 'Morgul road', path: [[17.5, -5], [24, -6], [30, -6.5], [36, -6], [42, -6], [47, -6.2], [51, -6.2]], certainty: 'text', labels: [{ t: 0.35, minPx: 4 }],
      lore: ['The road from Osgiliath east to the Cross-roads and on up the Morgul Vale to Minas Morgul. By it the Witch-king led his host to war on 10 March 3019.'],
      sources: ['TT IV.7–8'],
    },
  ],

  areas: [
    {
      id: 'ithilien', name: 'Ithilien', kind: 'region', poly: ITHILIEN, label: { at: [33, -32], size: 'l', minPx: 0.9, maxPx: 12 },
      names: [{ name: 'Ithilien', lang: 'Sindarin', meaning: 'Land of the Moon' }],
      certainty: 'text',
      lore: [
        'The eastern province of Gondor, between the Anduin and the Ephel Dúath: a fair, wooded land of herbs and running water, “the garden of Gondor”, though by 3019 its people had long fled and only Faramir’s Rangers held it.',
        'After the war the King made Faramir Prince of Ithilien, and he and Éowyn lived in the hills of Emyn Arnen.',
      ],
      sources: ['TT IV.4 “Of Herbs and Stewed Rabbit”', 'RK VI.5 “The Steward and the King”'],
    },
    {
      id: 'dagorlad', name: 'Dagorlad', kind: 'plain', poly: DAGORLAD, label: { at: [22, -132], size: 'l', minPx: 0.9, maxPx: 12 },
      names: [{ name: 'Dagorlad', lang: 'Sindarin', meaning: 'Battle Plain' }],
      certainty: 'text',
      lore: ['The bare plain before Mordor’s northern gate, where the Last Alliance defeated Sauron’s army in SA 3434. Battles were fought here again in the Third Age, against Wainriders and other invaders from the East.'],
      sources: ['FR II.2 “The Council of Elrond”', 'App. A'],
    },
    {
      id: 'dead-marshes', name: 'Dead Marshes', kind: 'plain', poly: DEAD_MARSHES, label: { at: [6, -163], size: 'm', minPx: 1.2, maxPx: 14 },
      certainty: 'text',
      lore: ['Fens that crept over the eastern edge of the Battle Plain and swallowed the graves of those who fell there. In their dark pools pale dead faces could be seen, and corpse-candles flickered over the water. Gollum led Frodo and Sam across them by secret paths on 1–2 March 3019.'],
      sources: ['TT IV.2 “The Passage of the Marshes”'],
      related: ['dead-faces'],
    },
    {
      id: 'desolation', name: 'Desolation of the Morannon', kind: 'plain', poly: DESOLATION, label: { at: [41, -118], size: 's', minPx: 4, maxPx: 30 },
      certainty: 'text',
      lore: ['The poisoned waste before the Black Gate: heaps of slag and blasted earth, pools of choking mud, a land where nothing grew. The Host of the West halted here on 24 March 3019.'],
      sources: ['TT IV.2 “The Passage of the Marshes”', 'RK V.10 “The Black Gate Opens”'],
    },
  ],

  places: [
    {
      id: 'minas-tirith', name: 'Minas Tirith', kind: 'city', at: [0, 0], rank: 1, priority: 2,
      names: [{ name: 'Minas Tirith', lang: 'Sindarin', meaning: 'Tower of Guard' }, { name: 'Minas Anor', lang: 'Sindarin', meaning: 'Tower of the Sun (its first name)' }, { name: 'The White City' }],
      model: { type: 'whiteCity', size: 1 },
      history: [H('SA 3320', 'TA 2002', 'standing', { name: 'Minas Anor' }), H('TA 2002', null, 'standing')],
      certainty: 'text',
      lore: [
        'The city of seven walls built against the knees of Mindolluin, at first Minas Anor, the sister of Minas Ithil. After Minas Ithil fell it was renamed Minas Tirith, the Tower of Guard, and from it Gondor faced Mordor for a thousand years. It is the starting point of this atlas: its White Tower is the origin of every coordinate on the map.',
        'In March 3019 it was besieged by the host of Minas Morgul, and its gate broken by Grond; from it the Host of the West marched to the Black Gate.',
      ],
      sources: ['RK V.1 “Minas Tirith”', 'RK V.4 “The Siege of Gondor”'],
    },
    {
      id: 'mindolluin', name: 'Mindolluin', kind: 'mountain', at: [-11, 2.6], rank: 3,
      names: [{ name: 'Mindolluin', lang: 'Sindarin', meaning: 'Towering Blue-head' }],
      certainty: 'text',
      lore: ['The last high peak of the White Mountains, behind Minas Tirith. On its slopes Aragorn found the sapling of the White Tree.'],
      sources: ['RK VI.5 “The Steward and the King”'],
    },
    {
      id: 'osgiliath', name: 'Osgiliath', kind: 'ruin', at: [17.5, -5], rank: 2,
      names: [{ name: 'Osgiliath', lang: 'Sindarin', meaning: 'Citadel of the Stars' }],
      model: { type: 'ruins', size: 1 },
      certainty: 'text',
      lore: [
        'The first capital of Gondor, built on both banks of the Anduin with a bridge between. It burned in the Kin-strife of TA 1437, when its palantír was lost in the river, and was left in ruins when the Uruks of Mordor first appeared in 2475.',
        'In 3018 and 3019 its crossings were fought over again; the Morgul host forced them on its way to Minas Tirith.',
      ],
      sources: ['App. A', 'App. B', 'RK V.4 “The Siege of Gondor”'],
    },
    {
      id: 'cross-roads', name: 'The Cross-roads', kind: 'statue', at: [36, -6], rank: 2,
      certainty: 'text',
      lore: [
        'Where the road from the Morannon to Harad crossed the road from Osgiliath to Minas Morgul, inside a great ring of ancient trees. There sat the stone figure of a king of old. Orcs had knocked off its head and set a rough round stone in its place, daubed with a grinning face and a single red eye.',
        'At sunset on the Dawnless Day a level beam of light lit the old king’s head, lying by the road, and Frodo saw that a trailing plant with small white flowers had crowned it. “They cannot conquer for ever,” he said.',
      ],
      sources: ['TT IV.7 “Journey to the Cross-roads”'],
      related: ['morgul-road', 'road-ithilien', 'harad-road'],
    },
    {
      id: 'henneth-annun', name: 'Henneth Annûn', kind: 'water', at: [24.4, -53], rank: 3,
      names: [{ name: 'Henneth Annûn', lang: 'Sindarin', meaning: 'Window of the Sunset' }],
      certainty: 'conjecture',
      lore: ['A hidden cave of Faramir’s Rangers behind a waterfall facing west, so that the setting sun shone through the falling water. Frodo and Sam spent the night of 7 March 3019 there. Its exact place is not given; it is set here in North Ithilien near the river.'],
      sources: ['TT IV.5 “The Window on the West”', 'App. B'],
      related: ['forbidden-pool', 'henneth-stream'],
    },
    {
      id: 'forbidden-pool', name: 'The Forbidden Pool', kind: 'detail', at: [23.2, -52.5], rank: 5,
      certainty: 'conjecture',
      lore: ['The pool below Henneth Annûn, where trespass meant death. That night Gollum was found there catching fish. Frodo called him down himself, so that Faramir’s archers would not shoot him; Gollum felt it as betrayal.'],
      sources: ['TT IV.6 “The Forbidden Pool”'],
      related: ['henneth-annun'],
    },
    {
      id: 'oliphaunt', name: 'Sam sees an Oliphaunt', kind: 'detail', at: [35.6, -64], rank: 5,
      certainty: 'conjecture',
      lore: ['In the woods of Ithilien Faramir’s men ambushed Southrons marching north. In the fight a mûmak, an oliphaunt, crashed past the hiding hobbits and away, and Sam saw the beast of the old Shire rhyme with his own eyes. The spot is a guess.'],
      sources: ['TT IV.4 “Of Herbs and Stewed Rabbit”'],
    },
    {
      id: 'cormallen', name: 'Field of Cormallen', kind: 'event', at: [21, -40], rank: 3,
      names: [{ name: 'Cormallen', lang: 'Sindarin', meaning: 'Golden Circle, after the culumalda trees there' }],
      certainty: 'conjecture',
      lore: ['A green field in Ithilien near Henneth Annûn where the Host of the West camped after the victory. Frodo and Sam woke there fourteen days after the fall of Sauron, and the whole host honoured them, and a minstrel of Gondor sang the lay of Frodo of the Nine Fingers and the Ring of Doom.'],
      sources: ['RK VI.4 “The Field of Cormallen”'],
    },
    {
      id: 'cair-andros', name: 'Cair Andros', kind: 'fortress', at: [9.2, -78], rank: 3,
      names: [{ name: 'Cair Andros', lang: 'Sindarin', meaning: 'Ship of Long Foam' }],
      certainty: 'text',
      lore: ['A long island in the Anduin, shaped like a ship, fortified by Gondor to guard the river crossings north of Osgiliath. It was taken by the Enemy in March 3019. On the march north Aragorn sent the men too afraid to go on to retake it.'],
      sources: ['RK V.10 “The Black Gate Opens”', 'App. B'],
    },
    {
      id: 'emyn-arnen', name: 'Emyn Arnen', kind: 'mountain', at: [16.6, 14], rank: 4,
      certainty: 'text',
      lore: ['Hills in South Ithilien across the river from Minas Tirith. The Stewards’ house had its origin there, and there Faramir, Prince of Ithilien, made his home with Éowyn.'],
      sources: ['RK VI.5 “The Steward and the King”'],
    },
    {
      id: 'battle-of-dagorlad', name: 'Battle of Dagorlad', kind: 'battle', at: [22, -126], rank: 3,
      certainty: 'text',
      lore: ['In SA 3434 the host of the Last Alliance met Sauron’s army on the plain before the Black Gate and defeated it. Elrond, who was there, remembered the banners of the Elves and Men as like the hosts of the Elder Days. All living things were divided in that war, and some of every kind fought on both sides, except only the Elves.'],
      sources: ['FR II.2 “The Council of Elrond”', 'Sil. “Of the Rings of Power and the Third Age”'],
      related: ['dagorlad', 'dead-faces'],
    },
    {
      id: 'dead-faces', name: 'The faces in the pools', kind: 'detail', at: [-1, -160], rank: 4,
      certainty: 'text',
      lore: ['In the meres of the Dead Marshes Frodo and Sam saw dead faces under the water, grim and noble or foul and fell, Elves and Men and Orcs, with candles of pale light flickering over them. Gollum said they were the dead of the great battle long ago, whose graves the marshes had swallowed. They could be seen but not reached.'],
      sources: ['TT IV.2 “The Passage of the Marshes”'],
      related: ['dead-marshes', 'battle-of-dagorlad'],
    },
    {
      id: 'slag-hills', name: 'Battle of the Morannon', kind: 'battle', at: [45.6, -111.4], rank: 2, priority: 1,
      names: [{ name: 'The Slag-hills' }],
      view: { distance: 22, tilt: 1.0, heading: 2.5 },
      certainty: 'text',
      lore: [
        'On 25 March 3019 the Host of the West, some six thousand strong, stood on two great hills of slag and earth before the Black Gate and was surrounded by the armies of Mordor. Then the Eagles came out of the north, and as the battle hung in the balance the Ring was destroyed: the Nazgûl fled to the Mountain, the earth shook, and Sauron’s creatures ran mindless.',
      ],
      sources: ['RK V.10 “The Black Gate Opens”', 'RK VI.4 “The Field of Cormallen”'],
      related: ['morannon', 'pippin-troll', 'mouth-parley'],
    },
    {
      id: 'pippin-troll', name: 'Pippin and the troll', kind: 'detail', at: [46.9, -110.2], rank: 5,
      certainty: 'conjecture',
      lore: ['On the slopes of the slag-hill Pippin, fighting among the men of Gondor, stabbed a great troll-chief from Gorgoroth that was standing over Beregond. It fell on him, and Gimli later dug him out from under it, more dead than alive.'],
      sources: ['RK V.10 “The Black Gate Opens”', 'RK VI.4 “The Field of Cormallen”'],
      related: ['slag-hills'],
    },
    {
      id: 'crossings-of-poros', name: 'Battle of the Crossings of Poros', kind: 'battle', at: [42.8, 83.6], rank: 4,
      certainty: 'text',
      lore: ['In TA 2885 the Haradrim, stirred up by Sauron, crossed the Poros and invaded Ithilien. Gondor and Rohan defeated them at the crossings; the twin sons of Folcwine, King of Rohan, fell in the battle.'],
      sources: ['App. A, “The House of Eorl”', 'App. B'],
      related: ['poros', 'harad-road'],
    },
  ],

  journeys: [
    {
      id: 'host-of-the-west', name: 'The Host of the West', who: 'Aragorn’s host', color: '#bfe0ff', rank: 2,
      lore: ['A host of some seven thousand that marched from Minas Tirith to the Black Gate, not hoping to win but to draw the Eye away from Frodo. Dates are from the Tale of Years; some days on the road are the mapmaker’s spacing.'],
      sources: ['RK V.9 “The Last Debate”', 'RK V.10 “The Black Gate Opens”', 'App. B'],
      stops: [
        { place: 'minas-tirith', date: 'TA 3019-03-18', title: 'Out of Minas Tirith', text: 'Aragorn, Gandalf, Imrahil and Éomer lead the host out.' },
        { place: 'osgiliath', date: 'TA 3019-03-18', title: 'Osgiliath', text: 'They cross the Anduin.' },
        { at: [44, -6.4], date: 'TA 3019-03-19', via: [[30, -6.5]], title: 'The Morgul Vale', text: 'The host comes to the Cross-roads and the Morgul Vale. The city stands silent.' },
        { place: 'cross-roads', date: 'TA 3019-03-20', title: 'The Cross-roads', text: 'They turn north up the road towards the Black Gate, heralds crying the King’s coming into empty lands.' },
        { at: [38, -50], date: 'TA 3019-03-21', via: [[36.6, -24]], title: 'Through Ithilien', text: 'Marching warily, with scouts out against ambush.', certainty: 'conjecture' },
        { at: [42.6, -92], date: 'TA 3019-03-23', via: [[40, -72]], title: 'Out of Ithilien', text: 'They leave Ithilien. Aragorn lets the faint-hearted go, sending them to retake Cair Andros.' },
        { at: [40.4, -118], date: 'TA 3019-03-24', via: [[45, -101]], title: 'The Desolation', text: 'The host halts in the Desolation of the Morannon.' },
        { place: 'slag-hills', date: 'TA 3019-03-25', title: 'The Black Gate opens', text: 'The Mouth of Sauron parleys and is refused. The host is surrounded on the slag-hills. The Eagles come; the Ring is destroyed.' },
      ],
    },
    {
      id: 'morgul-host', name: 'The host of Minas Morgul', who: 'The Witch-king', color: '#9dffbf', rank: 3,
      lore: ['On the Dawnless Day the Witch-king led the army of Minas Morgul out to attack Gondor. It forced the crossings of the Anduin at Osgiliath and went on to the siege of Minas Tirith.'],
      sources: ['TT IV.8', 'RK V.4 “The Siege of Gondor”', 'App. B'],
      stops: [
        { place: 'minas-morgul', date: 'TA 3019-03-10', title: 'The gate opens', text: 'The Witch-king rides out at the head of his host, and halts on the bridge as if he sensed something.' },
        { place: 'cross-roads', date: 'TA 3019-03-10', via: [[46, -6.2]], title: 'Down the vale', text: 'The host pours down the vale and west along the road.' },
        { place: 'osgiliath', date: 'TA 3019-03-12', via: [[28, -6.2]], title: 'Osgiliath', text: 'The crossings are forced; Faramir falls back towards the Pelennor.' },
        { place: 'minas-tirith', date: 'TA 3019-03-14', title: 'The siege', text: 'Minas Tirith is surrounded. Next morning Grond breaks its gate.' },
      ],
    },
    {
      id: 'isildur-escape', name: 'Isildur’s escape', who: 'Isildur', color: '#e6ecff', rank: 3,
      lore: ['When Sauron took Minas Ithil in SA 3429, Isildur escaped with his family and a seedling of the White Tree and went down the Anduin by ship, then north to his father Elendil. The route to the river is a guess.'],
      sources: ['App. B', 'Sil. “Of the Rings of Power and the Third Age”'],
      stops: [
        { place: 'minas-morgul', date: 'SA 3429', title: 'Minas Ithil falls', text: 'Sauron’s forces take the city and burn the White Tree.' },
        { at: [16.5, 3], date: 'SA 3429', via: [[39, -5], [27, -1]], title: 'To the river', text: 'Down the vale to the Anduin.', certainty: 'conjecture' },
        { at: [-29, 170], date: 'SA 3429', via: [[11, 16], [7, 46], [7, 78], [-5, 110], [-18, 142]], title: 'Down the Anduin', text: 'Away by ship towards the sea, and then north to Elendil.' },
      ],
    },
    {
      id: 'eagles', name: 'The Eagles', who: 'Gwaihir', color: '#ffe6a6', rank: 3,
      lore: ['Gwaihir the Windlord and his brothers came to the battle at the Black Gate. When the Ring was destroyed, Gandalf rode Gwaihir to the Mountain, and with Landroval and Meneldor they snatched Frodo and Sam from the fire.'],
      sources: ['RK V.10', 'RK VI.4 “The Field of Cormallen”'],
      stops: [
        { place: 'slag-hills', date: 'TA 3019-03-25', title: 'The Eagles are coming!', text: 'Out of the north the Eagles fall on the Nazgûl.' },
        { place: 'rescue', date: 'TA 3019-03-25', via: [[70, -90], [100, -66]], title: 'To the Mountain', text: 'Gandalf rides Gwaihir into the fire and smoke, and they find the two hobbits.' },
        { place: 'cormallen', date: 'TA 3019-04-08', via: [[90, -50], [50, -42]], title: 'Cormallen', text: 'Carried to Ithilien, Frodo and Sam wake fourteen days later, and are honoured on the Field of Cormallen.' },
      ],
    },
  ],

  moments: [
    { date: 'TA 1437', title: 'The Kin-strife', text: 'In Gondor’s civil war Osgiliath is burned, and its palantír is lost in the Anduin.', places: ['osgiliath'] },
    { date: 'TA 2475', title: 'The Uruks of Mordor', text: 'Great black orcs of a new breed come out of Mordor. Osgiliath is ruined at last and its stone bridge broken.', places: ['osgiliath'] },
    { date: 'TA 2885', title: 'The Crossings of Poros', text: 'Gondor and Rohan beat back the Haradrim at the Crossings of Poros.', places: ['crossings-of-poros'] },
  ],

  pointers: [
    { id: 'rauros', at: [-16, -170], text: '↖ Emyn Muil and Rauros' },
    { id: 'rohan', at: [-22, -60], text: '← Anórien and Rohan' },
    { id: 'pelargir', at: [-20, 150], text: '↙ Pelargir and the Sea' },
    { id: 'harondor', at: [30, 156], text: 'Harondor ↓' },
  ],
};
