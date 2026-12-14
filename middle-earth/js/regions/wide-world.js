// THE WIDER WORLD, SKETCHED.
//
// The lands between the places the story visits: drawn coarse and hazy (`sketch: true`), with the
// great ranges, rivers and roads that tie the detailed regions together. Places here are the ones
// characters only pass through in a told tale (Gandalf's ride, Boromir's road). Everything in this
// file is placed by reading Tolkien's maps; most of it is marked as such.
//
// Same format as mordor.js; see the notes at its top.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });

// ------------------------------------------------------------------ shapes
const ERIADOR = [[-955, -730], [-480, -730], [-470, -650], [-478, -560], [-500, -500], [-515, -430], [-545, -340], [-600, -260], [-660, -210], [-955, -200]];
const RHOVANION = [[-430, -730], [120, -730], [160, -560], [90, -380], [-60, -300], [-200, -290], [-330, -320], [-410, -400], [-430, -520]];
const ROHAN = [[-428, -245], [-330, -262], [-200, -258], [-90, -240], [-48, -205], [-60, -140], [-110, -70], [-240, -56], [-360, -88], [-430, -150]];
const ANORIEN = [[-130, -58], [-70, -120], [-40, -150], [-25, -100], [-20, -40], [-40, -8], [-90, -15]];
const SOUTH_GONDOR = [[-470, -40], [-300, -20], [-120, 10], [-40, 40], [-40, 180], [-470, 180]];
const DUNLAND = [[-580, -330], [-500, -300], [-455, -210], [-520, -150], [-610, -220]];
const ENEDWAITH = [[-700, -210], [-560, -140], [-470, -40], [-600, 20], [-800, -60], [-860, -160]];
const MIRKWOOD = [[-360, -730], [-160, -730], [-130, -620], [-150, -500], [-230, -455], [-320, -470], [-350, -590]];
const FANGORN = [[-425, -262], [-355, -268], [-332, -225], [-350, -182], [-410, -175], [-428, -215]];
const ETTENMOORS = [[-655, -730], [-480, -730], [-478, -665], [-560, -648], [-650, -668]];
const GLADDEN_FIELDS = [[-404, -520], [-384, -522], [-378, -500], [-396, -496], [-406, -506]];
const GAP = [[-445, -175], [-405, -168], [-385, -110], [-425, -95], [-460, -120]];

export default {
  id: 'wide-world',
  name: 'Middle-earth',
  title: 'The wider world, sketched',
  sketch: true,
  about: 'The wide lands between the places the story goes: Eriador, Rhovanion, Rohan and the great ranges. Drawn coarse and hazy on purpose; the detail is on the road the Fellowship took.',
  bounds: { x0: -955, y0: -730, x1: 475, y1: 180 },

  terrain: [
    { op: 'base', feet: 500 },
    { op: 'area', poly: ERIADOR, feet: 560, edge: 40, noise: { feet: 260, scale: 55 } },
    { op: 'area', poly: RHOVANION, feet: 820, edge: 40, noise: { feet: 220, scale: 60 } },
    { op: 'area', poly: ROHAN, feet: 950, edge: 30, noise: { feet: 160, scale: 40 } },
    { op: 'area', poly: ANORIEN, feet: 520, edge: 20, noise: { feet: 120, scale: 25 } },
    { op: 'area', poly: SOUTH_GONDOR, feet: 380, edge: 30, noise: { feet: 160, scale: 40 } },
    { op: 'area', poly: ENEDWAITH, feet: 420, edge: 30, noise: { feet: 180, scale: 45 } },
    { op: 'hills', poly: ERIADOR, feet: 520, scale: 26, edge: 30 },
    { op: 'hills', poly: RHOVANION, feet: 420, scale: 30, edge: 30 },
    { op: 'hills', poly: DUNLAND, feet: 900, scale: 18, edge: 20 },
    { op: 'hills', poly: MIRKWOOD, feet: 500, scale: 20, edge: 15 },
    { op: 'hills', poly: FANGORN, feet: 700, scale: 9, edge: 10 },
    { op: 'hills', poly: ETTENMOORS, feet: 1600, scale: 12, edge: 15, ridged: true },
    { op: 'paint', poly: MIRKWOOD, channel: 'growth', value: 1, edge: 10, noise: 0.2 },
    { op: 'paint', poly: FANGORN, channel: 'growth', value: 1, edge: 6, noise: 0.2 },
    { op: 'paint', poly: ROHAN, channel: 'growth', value: 0.45, edge: 20, noise: 0.5 },
    { op: 'paint', poly: ANORIEN, channel: 'growth', value: 0.6, edge: 10, noise: 0.4 },
    { op: 'paint', poly: SOUTH_GONDOR, channel: 'growth', value: 0.6, edge: 20, noise: 0.4 },
    { op: 'paint', poly: ERIADOR, channel: 'growth', value: 0.35, edge: 30, noise: 0.6 },
    { op: 'paint', poly: GLADDEN_FIELDS, channel: 'marsh', value: 1, edge: 5, noise: 0.3 },
  ],

  ranges: [
    {
      id: 'hithaeglir', name: 'The Misty Mountains', kind: 'mountain', rank: 1,
      names: [{ name: 'Hithaeglir', lang: 'Sindarin', meaning: 'Line of Misty Peaks' }, { name: 'The Misty Mountains' }],
      path: [[-505, -735], [-490, -690], [-468, -650], [-449, -612], [-442, -575], [-447, -530], [-455, -490], [-461, -458], [-458, -420], [-452, -380], [-445, -330], [-436, -280], [-426, -235], [-415, -180]],
      ridge: { feet: 9400, width: 21, rough: 0.78, profile: [0.9, 1, 1.05, 1, 0.95, 1.05, 1.1, 1, 0.9, 0.85, 0.8, 0.75], taper: 12, seed: 21 },
      labels: [{ t: 0.12, minPx: 0.5 }, { t: 0.75, minPx: 0.5 }],
      certainty: 'maps',
      facts: [['Length', 'about 900 miles, from Mount Gundabad in the far north to Methedras above Isengard']],
      lore: [
        'The great range that runs down the middle of the north-west of Middle-earth, cutting Eriador off from the vales of the Anduin. It was crossed by few passes: the High Pass east of Rivendell, the Redhorn Gate under Caradhras, and the Gap of Rohan at its southern end. Beneath its peaks lay the Dwarf-city of Khazad-dûm.',
        'The Fellowship tried to cross it at the Redhorn Gate in January 3019, were beaten back by the snow, and went under it instead, through Moria.',
      ],
      sources: ['FR II.3 “The Ring Goes South”', 'The Hobbit ch. 4'],
    },
    {
      id: 'ered-nimrais', name: 'Ered Nimrais', kind: 'mountain', rank: 2,
      names: [{ name: 'Ered Nimrais', lang: 'Sindarin', meaning: 'White Horn Mountains' }, { name: 'The White Mountains' }],
      path: [[-470, -60], [-430, -88], [-385, -100], [-345, -82], [-300, -62], [-250, -48], [-190, -32], [-130, -16], [-80, 4], [-50, 18], [-34, 26], [-26, 15], [-18, 8], [-10, 2.5], [-5, 0.5]],
      ridge: [
        { path: [[-470, -60], [-430, -88], [-385, -100], [-345, -82], [-300, -62], [-250, -48], [-190, -32], [-130, -16], [-80, 4], [-50, 18], [-34, 26]], feet: 8800, width: 20, rough: 0.75, profile: [0.7, 0.9, 1, 1, 1.05, 1, 0.95, 0.9, 0.85, 0.9], taper: 15, seed: 22 },
        { path: [[-34, 26], [-26, 15], [-18, 8], [-10, 2.5], [-5, 0.5]], feet: 8500, width: 11, rough: 0.7, profile: [1, 1, 0.95, 0.85, 0.6], taper: 4, seed: 12 },
      ],
      labels: [{ t: 0.3, minPx: 0.5 }, { t: 0.7, minPx: 1.5 }],
      certainty: 'maps',
      lore: ['The long range running west from Minas Tirith to the Gap of Rohan and beyond. Rohan lies along its northern feet, Gondor to the south. Its last high peak in the east is Mindolluin, behind the White City. No character of the first book crosses it, but Gandalf and Boromir ride along it.'],
      sources: ['RK V.1 “Minas Tirith”', 'RK V.3 “The Muster of Rohan”'],
    },
  ],

  rivers: [
    {
      id: 'greyflood', name: 'Greyflood', kind: 'river', path: [[-600, -500], [-640, -470], [-690, -432], [-720, -410], [-770, -370], [-840, -310], [-900, -270], [-955, -240]], width: 2.6,
      carve: { width: 3, floor: [520, 480, 430, 400, 330, 220, 100, 20] },
      names: [{ name: 'Gwathló', lang: 'Sindarin' }, { name: 'Greyflood' }],
      labels: [{ t: 0.45, minPx: 1.5 }],
      certainty: 'maps',
      lore: ['The river formed where the Hoarwell and the Loudwater meet, flowing south-west to the sea. Its old crossing at Tharbad had fallen into ruin. Gandalf crossed it on Shadowfax on 27 September 3018, riding north to the Shire; Boromir lost his horse at Tharbad.'],
      sources: ['FR II.2 “The Council of Elrond”', 'App. B'],
    },
    {
      id: 'isen', name: 'Isen', kind: 'river', path: [[-412, -165], [-413, -145], [-418, -122], [-440, -110], [-480, -95], [-540, -70], [-600, -40]], width: 2,
      carve: { width: 2.2, floor: [1500, 1250, 1000, 800, 600, 400, 200] },
      names: [{ name: 'Angren', lang: 'Sindarin', meaning: 'Iron (river)' }, { name: 'Isen' }],
      labels: [{ t: 0.5, minPx: 3 }],
      certainty: 'maps',
      lore: ['The river rising under Methedras that runs through Isengard and south through the Gap of Rohan before turning west to the sea. The Fords of Isen carried the road from Rohan into Eriador.'],
      sources: ['TT III.8 “The Road to Isengard”'],
    },
    {
      id: 'entwash', name: 'Entwash', kind: 'river', path: [[-345, -205], [-300, -196], [-240, -190], [-170, -198], [-110, -205], [-72, -204], [-56, -205]], width: 2,
      carve: { width: 2.2, floor: [1150, 950, 820, 650, 480, 360, 310] },
      labels: [{ t: 0.5, minPx: 2 }],
      certainty: 'maps',
      lore: ['The river that runs out of Fangorn Forest east across Rohan to the Anduin, ending in the marshes of the Wetwang below Rauros.'],
      sources: ['TT III.2 “The Riders of Rohan”'],
    },
    {
      id: 'gladden', name: 'Gladden', kind: 'river', path: [[-470, -560], [-445, -540], [-420, -522], [-400, -510], [-382, -505]], width: 1.8,
      carve: { width: 2, floor: [1800, 1300, 1000, 900, 850] },
      names: [{ name: 'Sîr Ninglor', lang: 'Sindarin' }],
      labels: [{ t: 0.4, minPx: 3 }],
      certainty: 'maps',
      lore: ['A river from the Misty Mountains that joins the Anduin among reedy marshes, the Gladden Fields. There Isildur was slain by Orcs and the Ring was lost in the river in TA 2, and there, more than two thousand years later, Déagol found it and Sméagol murdered him for it. No one in the first book goes there, but the story of the Ring begins in its reeds.'],
      sources: ['FR I.2 “The Shadow of the Past”', 'App. B'],
    },
  ],

  roads: [
    {
      id: 'greenway', name: 'The Greenway', path: [[-781, -601], [-788, -572], [-800, -540], [-792, -495], [-762, -445], [-720, -410], [-660, -352], [-592, -282], [-522, -205], [-462, -145], [-420, -122]], certainty: 'maps', labels: [{ t: 0.2, minPx: 2 }, { t: 0.7, minPx: 2 }],
      names: [{ name: 'The North-South Road' }, { name: 'The Greenway' }],
      lore: ['The old road of the North-kingdom from Bree south through Tharbad to the Fords of Isen. By the end of the Third Age it was so little used that grass grew on it. The Nine came up it from the south in September 3018.'],
      sources: ['FR I.9 “At the Sign of the Prancing Pony”', 'FR II.2 “The Council of Elrond”'],
    },
    {
      id: 'great-west-road', name: 'The Great West Road', path: [[-420, -122], [-380, -110], [-330, -90], [-292, -79], [-240, -62], [-180, -46], [-120, -30], [-70, -15], [-30, -4], [-1, 0]], certainty: 'maps', labels: [{ t: 0.55, minPx: 2 }],
      lore: ['The road from the Fords of Isen east through Rohan, past Edoras, and on through Anórien to Minas Tirith, along the northern feet of the White Mountains. The beacons of Gondor stood on the hills above it.'],
      sources: ['RK V.1 “Minas Tirith”', 'RK V.5 “The Ride of the Rohirrim”'],
    },
  ],

  areas: [
    { id: 'eriador', name: 'Eriador', kind: 'region', poly: ERIADOR, label: { at: [-700, -470], size: 'xl', minPx: 0, maxPx: 1.6 }, certainty: 'maps',
      lore: ['The wide lands between the Blue Mountains and the Misty Mountains, once the North-kingdom of Arnor. By the end of the Third Age most of it was empty: the Shire, Bree and Rivendell were islands in a wilderness watched over by the Rangers.'],
      sources: ['App. A'] },
    { id: 'rhovanion', name: 'Rhovanion', kind: 'region', poly: RHOVANION, label: { at: [-80, -560], size: 'xl', minPx: 0, maxPx: 1.6 }, certainty: 'maps',
      names: [{ name: 'Rhovanion', lang: 'Sindarin', meaning: 'Wilderland' }],
      lore: ['Wilderland: the lands east of the Misty Mountains, with the vales of the Anduin, Mirkwood, and the wide plains beyond.'],
      sources: ['The Hobbit, map'] },
    { id: 'rohan', name: 'Rohan', kind: 'region', poly: ROHAN, label: { at: [-230, -150], size: 'l', minPx: 0.4, maxPx: 4 }, certainty: 'maps',
      names: [{ name: 'Rohan', lang: 'Sindarin (of Gondor)', meaning: 'Horse-country' }, { name: 'The Riddermark' }],
      lore: ['The grassland realm of the Rohirrim, the Horse-lords, given to them by Gondor long ago. Its king in 3018 was Théoden, at Edoras.'],
      sources: ['App. A, “The House of Eorl”'] },
    { id: 'mirkwood', name: 'Mirkwood', kind: 'region', poly: MIRKWOOD, label: { at: [-250, -600], size: 'l', minPx: 0.4, maxPx: 4 }, certainty: 'maps',
      names: [{ name: 'Taur-e-Ndaedelos', lang: 'Sindarin', meaning: 'Forest of the Great Fear' }, { name: 'Greenwood the Great', meaning: 'its name before the Shadow fell on it' }],
      lore: ['The great forest east of the Anduin. Legolas came to Rivendell from his father Thranduil’s halls in its north, bringing news that Gollum had escaped their guard.'],
      sources: ['FR II.2 “The Council of Elrond”'] },
    { id: 'fangorn', name: 'Fangorn Forest', kind: 'region', poly: FANGORN, label: { at: [-385, -222], size: 'm', minPx: 0.8, maxPx: 8 }, certainty: 'maps',
      lore: ['The ancient forest under the southern end of the Misty Mountains, east of Isengard. Celeborn warned the Company not to go near it.'],
      sources: ['FR II.8 “Farewell to Lórien”'] },
    { id: 'dunland', name: 'Dunland', kind: 'region', poly: DUNLAND, label: { at: [-525, -240], size: 'm', minPx: 0.8, maxPx: 8 }, certainty: 'maps',
      lore: ['Hill-country west of the southern Misty Mountains, home of the Dunlendings.'],
      sources: ['FR II.2 “The Council of Elrond”'] },
    { id: 'enedwaith', name: 'Enedwaith', kind: 'region', poly: ENEDWAITH, label: { at: [-700, -120], size: 'm', minPx: 0.6, maxPx: 6 }, certainty: 'maps',
      names: [{ name: 'Enedwaith', lang: 'Sindarin', meaning: 'Middle-folk (the land between)' }],
      lore: ['The wide, empty lands between the Greyflood and the Isen.'], sources: ['UT, “The History of Galadriel and Celeborn”, appendix'] },
    { id: 'ettenmoors', name: 'Ettenmoors', kind: 'region', poly: ETTENMOORS, label: { at: [-560, -690], size: 's', minPx: 1, maxPx: 10 }, certainty: 'maps',
      lore: ['The troll-haunted fells north of the Trollshaws.'], sources: ['FR I.12 “Flight to the Ford”'] },
    { id: 'gap-of-rohan', name: 'Gap of Rohan', kind: 'pass', poly: GAP, label: { at: [-430, -135], size: 's', minPx: 1, maxPx: 10 }, certainty: 'maps',
      lore: ['The broad gap between the end of the Misty Mountains and the White Mountains, the easy way from Eriador to Rohan. At the Council it was the road Boromir came by, and it was weighed as the Company’s road south before Saruman’s treachery made it too dangerous.'],
      sources: ['FR II.2 “The Council of Elrond”', 'FR II.3 “The Ring Goes South”'] },
    { id: 'gladden-fields', name: 'Gladden Fields', kind: 'plain', poly: GLADDEN_FIELDS, label: { at: [-393, -509], size: 's', minPx: 2, maxPx: 20 }, certainty: 'maps',
      lore: ['Marshes where the Gladden joins the Anduin, where the Ring lay lost for nearly two and a half thousand years.'], sources: ['FR I.2 “The Shadow of the Past”'] },
  ],

  places: [
    {
      id: 'orthanc', name: 'Orthanc', kind: 'tower', at: [-412, -150], rank: 2, priority: 1,
      names: [{ name: 'Orthanc', lang: 'Sindarin / Rohirric', meaning: 'Mount Fang / Cunning Mind' }, { name: 'Isengard', meaning: 'the ring-wall and its valley' }, { name: 'Angrenost', lang: 'Sindarin', meaning: 'Iron Fortress' }],
      model: { type: 'tower', height: 1.1, size: 0.45, color: '#14110f' },
      history: [H('TA 2759', null, 'standing', { note: 'Held by Saruman, who by 3018 had turned traitor.' })],
      certainty: 'maps',
      lore: [
        'The black tower in the ring of Isengard, at the southern end of the Misty Mountains. Gandalf came there in July 3018 for Saruman’s counsel, and found that Saruman wanted the Ring for himself. When Gandalf refused him, he was held prisoner on the pinnacle of the tower from 10 July.',
        'In the early hours of 18 September Gwaihir the Windlord, the eagle, came to the pinnacle and carried him away.',
      ],
      sources: ['FR II.2 “The Council of Elrond”', 'App. B'],
    },
    {
      id: 'edoras', name: 'Edoras', kind: 'city', at: [-292, -79], rank: 2,
      names: [{ name: 'Edoras', lang: 'Rohirric (rendered as Old English)', meaning: 'The Courts' }, { name: 'Meduseld', meaning: 'the golden hall of its kings' }],
      model: { type: 'castle', size: 0.35, color: '#7a6a4a', light: '#ffd27a' },
      certainty: 'maps',
      lore: ['The royal town of Rohan, on a green hill at the foot of the White Mountains. Escaped from Orthanc, Gandalf came there to beg a horse of King Théoden, who grudgingly told him to take any horse and be gone. He chose Shadowfax, and rode north on 23 September 3018.'],
      sources: ['FR II.2 “The Council of Elrond”', 'App. B'],
    },
    {
      id: 'tharbad', name: 'Tharbad', kind: 'ruin', at: [-720, -410], rank: 3,
      names: [{ name: 'Tharbad', lang: 'Sindarin', meaning: 'Crossway' }],
      model: { type: 'ruins', size: 0.5 },
      certainty: 'maps',
      lore: ['A ruined town where the Greenway crossed the Greyflood, its bridge long broken. Boromir, on his long road north to Rivendell, lost his horse there at the crossing of the river.'],
      sources: ['FR II.3 “The Ring Goes South”'],
    },
    {
      id: 'sarn-ford', name: 'Sarn Ford', kind: 'water', at: [-850, -530], rank: 3,
      names: [{ name: 'Sarn Ford', meaning: 'Stony ford (Sindarin sarn, stone)' }],
      certainty: 'maps',
      lore: ['A ford of the Brandywine at the southern edge of the Shire, guarded by the Rangers. On 22 September 3018 the Black Riders reached it and drove off the Rangers watching it; four of them rode on into the Shire. Gandalf came there on 28 September, close behind.'],
      sources: ['App. B'],
    },
    {
      id: 'fords-of-isen', name: 'Fords of Isen', kind: 'water', at: [-418, -122], rank: 4,
      certainty: 'maps',
      lore: ['Where the road from Rohan into Eriador crossed the Isen, in the Gap of Rohan.'],
      sources: ['TT III.8 “The Road to Isengard”'],
    },
  ],

  journeys: [
    {
      id: 'gandalf-3018', name: 'Gandalf’s road in 3018', who: 'Gandalf', color: '#e8e8ff', rank: 2,
      lore: ['Gandalf’s journeys of 3018 as he told them at the Council of Elrond: to Isengard and imprisonment, escape on the eagle, Shadowfax from Rohan, and the ride north, always a few days behind the Black Riders and behind Frodo. The route between the named places is the mapmaker’s.'],
      sources: ['FR II.2 “The Council of Elrond”', 'App. B'],
      stops: [
        { place: 'hobbiton', date: 'TA 3018-04-12', title: 'Gandalf comes to Hobbiton', text: 'He tells Frodo what his ring is, and that he must leave the Shire.' },
        { place: 'orthanc', date: 'TA 3018-07-10', via: [[-800, -540], [-720, -410], [-500, -220]], title: 'A prisoner in Orthanc', text: 'Saruman demands the Ring and holds him on the pinnacle of the tower.', certainty: 'conjecture' },
        { place: 'orthanc', date: 'TA 3018-09-18', title: 'Gwaihir', text: 'The eagle carries him off the pinnacle in the early hours.' },
        { place: 'edoras', date: 'TA 3018-09-20', title: 'Edoras', text: 'Théoden lets him take a horse. He chooses Shadowfax.' },
        { at: [-692, -431], date: 'TA 3018-09-27', via: [[-420, -122], [-520, -205]], title: 'Across the Greyflood', text: 'Riding hard north on Shadowfax.', certainty: 'conjecture' },
        { place: 'sarn-ford', date: 'TA 3018-09-28', title: 'Sarn Ford', text: 'He reaches the Shire’s southern border.' },
        { place: 'hobbiton', date: 'TA 3018-09-29', title: 'The Gaffer', text: 'Frodo is gone. He learns from Sam’s father that Black Riders have been asking for Baggins.' },
        { place: 'crickhollow', date: 'TA 3018-09-30', title: 'Crickhollow', text: 'The house has been broken into in the night. Frodo is already gone.' },
        { place: 'bree', date: 'TA 3018-09-30', title: 'Bree', text: 'He reaches Bree at night; Frodo has left that morning with Strider.' },
        { place: 'weathertop', date: 'TA 3018-10-03', title: 'Weathertop', text: 'Attacked at night on the hilltop by the Nine. He holds them off and leaves a mark on a stone.' },
        { at: [-640, -665], date: 'TA 3018-10-06', via: [[-675, -640]], title: 'North into the wild', text: 'He draws four of the Riders after him into the north.', certainty: 'conjecture' },
        { place: 'rivendell', date: 'TA 3018-10-18', via: [[-560, -655]], title: 'Rivendell', text: 'He reaches Rivendell two days before Frodo.' },
      ],
    },
    {
      id: 'boromir-road', name: 'Boromir’s road north', who: 'Boromir', color: '#ffcf9a', rank: 3,
      lore: ['After a dream of a broken sword and of Imladris, Boromir rode north from Minas Tirith to find Rivendell, a place few in Gondor knew how to reach. He journeyed for a hundred and ten days. The route is the mapmaker’s; of the road itself the book names only Tharbad, where he lost his horse.'],
      sources: ['FR II.2 “The Council of Elrond”', 'FR II.3 “The Ring Goes South”', 'App. B'],
      stops: [
        { place: 'minas-tirith', date: 'TA 3018-07-04', title: 'Boromir sets out', text: 'He rides north to seek the meaning of the dream.' },
        { place: 'edoras', date: 'TA 3018-07-12', title: 'Through Rohan', text: 'West along the road under the White Mountains.', certainty: 'conjecture' },
        { place: 'fords-of-isen', date: 'TA 3018-07-20', title: 'The Gap of Rohan', text: 'Into Eriador.', certainty: 'conjecture' },
        { place: 'tharbad', date: 'TA 3018-08-20', via: [[-520, -205]], title: 'Tharbad', text: 'He loses his horse at the crossing of the Greyflood and goes on on foot.', certainty: 'conjecture' },
        { place: 'rivendell', date: 'TA 3018-10-25', via: [[-640, -470], [-560, -540], [-500, -585]], title: 'Rivendell', text: 'He arrives in the grey morning of the day of the Council.' },
      ],
    },
  ],

  moments: [
    { date: 'TA 2', title: 'The Ring is lost', text: 'Isildur is ambushed by Orcs at the Gladden Fields. The Ring slips from his finger in the river, and he is slain.', places: ['gladden-fields'] },
  ],

  pointers: [
    { id: 'havens', at: [-948, -640], text: '← The Grey Havens and the Sea' },
    { id: 'evendim', at: [-905, -722], text: '↑ Lake Evendim and the North' },
    { id: 'erebor', at: [-40, -722], text: 'Erebor and Dale ↗' },
  ],
};
