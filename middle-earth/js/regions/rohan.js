// ROHAN, FANGORN AND ISENGARD: Book III of The Two Towers.
//
// The hunt across the Riddermark, the Ents, the White Rider, Edoras, Helm's Deep and the fall of
// Isengard, 26 February to 6 March 3019. Same format as mordor.js; see the notes at its top.
//
// Distances. Éomer reckons that the hunters ran forty-five leagues in under four days. This atlas
// places Rauros and Fangorn from Tolkien's maps, which leaves more ground between them than that;
// the hunt is drawn on the land as it lies here, and the entries that depend on it say so.

const H = (from, to, status, extra = {}) => ({ from, to, status, ...extra });
/** A closed ring of points around (cx, cy), starting due east and running clockwise on the map. */
const ring = (cx, cy, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [+(cx + r * Math.cos(a)).toFixed(3), +(cy + r * Math.sin(a)).toFixed(3)];
});

// ------------------------------------------------------------------ shapes
// The wide-world sketch raises and greens the land from these, so they are shared with it.
export const ROHAN = [[-428, -245], [-330, -262], [-200, -258], [-90, -240], [-48, -205], [-60, -140], [-110, -70], [-240, -56], [-360, -88], [-430, -150]];
export const FANGORN = [[-432, -232], [-430, -262], [-395, -273], [-355, -273], [-326, -262], [-307, -240], [-300, -214], [-304, -196], [-321, -180], [-350, -170], [-386, -166], [-410, -169], [-427, -188]];

const EASTEMNET = [[-300, -258], [-200, -258], [-110, -250], [-84, -218], [-92, -190], [-130, -162], [-170, -145], [-205, -132], [-240, -142], [-270, -172], [-296, -200]];
const WESTEMNET = [[-412, -166], [-350, -170], [-304, -196], [-284, -186], [-262, -160], [-238, -140], [-212, -130], [-250, -110], [-300, -100], [-345, -108], [-382, -124], [-408, -138]];
const WESTFOLD = [[-394, -121], [-375, -120], [-345, -107], [-312, -93], [-300, -84], [-318, -82], [-345, -90], [-372, -102], [-390, -110]];
const EASTFOLD = [[-282, -88], [-245, -84], [-200, -72], [-160, -60], [-140, -46], [-170, -40], [-230, -52], [-275, -66]];
const DOWNS = [[-290, -256], [-160, -257], [-118, -246], [-140, -226], [-220, -228], [-282, -236]];
const NAN_CURUNIR = [[-418, -162], [-406, -162], [-405, -146], [-408, -132], [-416, -130], [-419, -145]];
const HELMS_DEEP = [[-387.4, -103.6], [-385.8, -103.6], [-385.5, -110], [-384.6, -117], [-383.6, -124.5], [-386.6, -124.5], [-387.2, -117], [-387.3, -110]];
const HARROWDALE = [[-294, -75], [-290, -75], [-290.6, -64], [-295, -64]];
const HUORN_WOOD = [[-388.6, -122.2], [-382.6, -122.2], [-381.6, -126.8], [-389.6, -126.8]];
const ISENGARD_RING = ring(-412, -150, 0.55);

const ISEN = [[-414, -168], [-412.6, -158], [-411.2, -150], [-412.4, -141], [-414.6, -131], [-418, -122], [-440, -110], [-480, -95], [-540, -70], [-600, -40]];
const ENTWASH = [[-410, -200], [-380, -203], [-350, -206], [-325, -208], [-303, -206], [-284, -188], [-262, -162], [-238, -141], [-205, -132], [-168, -140], [-132, -158], [-100, -178], [-78, -195], [-62, -204], [-56, -205]];
const SNOWBOURN = [[-293.5, -60], [-293, -66], [-292.3, -72], [-290.6, -80], [-284, -92], [-268, -108], [-245, -122], [-222, -130], [-205, -132]];
const LIMLIGHT = [[-340, -270], [-331, -290], [-319, -312], [-305, -335]];
const DEEPING_STREAM = [[-386.6, -104], [-386.4, -110], [-386.2, -114], [-385.6, -119], [-384.6, -125], [-381, -132], [-372, -138]];

export default {
  id: 'rohan',
  name: 'Rohan and Isengard',
  title: 'Rohan, Fangorn and Isengard',
  about: 'The third book: the hunt across the Riddermark, the Ents of Fangorn, the White Rider, the Golden Hall, the Battle of the Hornburg and the fall of Isengard, 26 February to 6 March 3019.',
  bounds: { x0: -440, y0: -300, x1: -100, y1: -40 },
  home: { x: -330, y: -165, tilt: 0.55, heading: 0 },

  terrain: [
    // the downs of the Eastemnet that the hunters ran over, and the cliff they came down to reach them
    { op: 'hills', poly: DOWNS, feet: 280, scale: 5, edge: 6 },
    { op: 'ridge', path: [[-127, -296], [-114, -272], [-98, -251], [-82, -231]], feet: 520, width: 3, rough: 0.55, asym: 0.65, taper: 2, seed: 31 },
    { op: 'hills', poly: WESTEMNET, feet: 160, scale: 9, edge: 10 },
    // Methedras, the last peak of the Misty Mountains, and Treebeard's hill on the far side of the forest
    { op: 'cone', at: [-418, -178], base: { radius: 7, feet: 5200 }, cone: { radius: 2.4, feet: 2600 } },
    { op: 'cone', at: [-314, -216], base: { radius: 1.4, feet: 420 }, cone: { radius: 0.5, feet: 150 } },
    // Dol Baran, the Hornburg's rock, the hill of Edoras, and the Death Down
    { op: 'cone', at: [-404.5, -136], base: { radius: 2, feet: 650 }, cone: { radius: 0.7, feet: 200 } },
    { op: 'cone', at: [-387.25, -113.35], base: { radius: 0.45, feet: 260 } },
    { op: 'cone', at: [-292, -79.5], base: { radius: 1.1, feet: 240 }, cone: { radius: 0.35, feet: 60 } },
    { op: 'cone', at: [-385.4, -125.8], base: { radius: 0.45, feet: 90 } },
    // Nan Curunír, the Wizard's Vale; the gorge of Helm's Deep and the Deeping-coomb below it
    { op: 'carve', path: [[-412, -168], [-412, -158], [-412, -150], [-413, -141], [-415, -132]], width: 3.2, floor: [2400, 1600, 1350, 1200, 1100], bank: 900 },
    { op: 'carve', path: [[-386.7, -103.4], [-386.6, -107], [-386.5, -110.5], [-386.3, -113.6]], width: 0.6, floor: [3300, 2300, 1700, 1300], bank: 1500 },
    { op: 'carve', path: [[-386.3, -113.6], [-386, -117], [-385.4, -120.5], [-384.8, -124.2], [-383.5, -127]], width: 1.1, floor: [1300, 1170, 1080, 1000, 960], bank: 500 },
    // the Firienfeld under the Dwimorberg, the high meadow of Dunharrow
    { op: 'carve', path: [[-293.4, -63.4], [-292.6, -61.6]], width: 1.4, floor: [3350, 3400], bank: 300 },
    // what the ground is made of
    { op: 'paint', poly: ISENGARD_RING, channel: 'ash', value: 0.75, edge: 0.4 },
    { op: 'paint', poly: ISENGARD_RING, channel: 'pits', value: 0.6, edge: 0.3, noise: 0.6 },
    { op: 'paint', poly: ring(-412, -150, 0.45, 12), channel: 'heat', value: 0.22, edge: 0.3, noise: 0.8 },
    { op: 'paint', poly: NAN_CURUNIR, channel: 'growth', value: 0.15, edge: 2, mode: 'set' },
    { op: 'paint', poly: WESTFOLD, channel: 'fields', value: 0.55, edge: 4, noise: 0.5 },
    { op: 'paint', poly: EASTFOLD, channel: 'fields', value: 0.45, edge: 4, noise: 0.5 },
    { op: 'paint', poly: DOWNS, channel: 'pale', value: 0.25, edge: 6, noise: 0.5 },
    { op: 'paint', poly: HELMS_DEEP, channel: 'scree', value: 0.5, edge: 0.6, noise: 0.4 },
  ],

  rivers: [
    {
      id: 'isen', name: 'Isen', kind: 'river', path: ISEN, width: 2,
      carve: { width: 2.2, floor: [2200, 1500, 1340, 1200, 1100, 1000, 800, 600, 400, 200] },
      names: [{ name: 'Angren', lang: 'Sindarin', meaning: 'Iron (river)' }, { name: 'Isen' }],
      labels: [{ t: 0.15, minPx: 4 }, { t: 0.55, minPx: 2 }],
      certainty: 'maps',
      lore: [
        'The river that rises under Methedras, runs past the walls of Isengard and south down the Wizard’s Vale to the Fords of Isen, then turns west through the Gap of Rohan to the sea. It was Rohan’s western march.',
        'On the night of 2 March 3019 the Ents dammed it above Isengard; when they let it go, it poured in through the broken gate and drowned Saruman’s pits and forges.',
      ],
      sources: ['TT III.8 “The Road to Isengard”', 'TT III.9 “Flotsam and Jetsam”'],
    },
    {
      id: 'entwash', name: 'Entwash', kind: 'river', path: ENTWASH, width: 2.2,
      carve: { width: 2.2, floor: [1500, 1220, 1120, 1060, 1000, 940, 880, 840, 800, 740, 660, 560, 460, 380, 330] },
      labels: [{ t: 0.18, minPx: 2.5 }, { t: 0.62, minPx: 1.5 }],
      certainty: 'maps',
      lore: [
        'The river of the Ents. It comes down out of Fangorn, swings south across the plains of Rohan, gathers the Snowbourn from Edoras, and runs east into the Anduin through the many mouths of the Wetwang below Rauros.',
        'Its upper waters gave the Ent-draughts their strength. Merry and Pippin drank from it under the eaves of Fangorn the morning they escaped, and felt the better for it at once.',
      ],
      sources: ['TT III.2 “The Riders of Rohan”', 'TT III.4 “Treebeard”'],
    },
    {
      id: 'snowbourn', name: 'Snowbourn', kind: 'river', path: SNOWBOURN, width: 1.4,
      carve: { width: 1.4, floor: [3200, 2600, 1700, 1160, 1060, 980, 920, 880, 840] },
      labels: [{ t: 0.55, minPx: 3 }],
      certainty: 'text',
      lore: ['A cold stream out of the White Mountains that runs down Harrowdale, past the hill of Edoras, and out across the plain to the Entwash. The road to the Golden Hall crossed it by a ford below the gates.'],
      sources: ['TT III.6 “The King of the Golden Hall”', 'RK V.3 “The Muster of Rohan”'],
    },
    {
      id: 'limlight', name: 'Limlight', kind: 'river', path: LIMLIGHT, width: 1.4,
      carve: { width: 1.4, floor: [1150, 960, 860, 760] },
      names: [{ name: 'Limlight', meaning: 'an English form of its Elvish name, Limlich' }],
      labels: [{ t: 0.5, minPx: 3 }],
      certainty: 'maps',
      lore: ['The northern border of Rohan, running from the edge of Fangorn north-east into the Anduin. Beyond it lay the Field of Celebrant and the Brown Lands.'],
      sources: ['App. A, “The House of Eorl”'],
    },
    {
      id: 'deeping-stream', name: 'Deeping-stream', kind: 'river', path: DEEPING_STREAM, width: 0.9,
      labels: [{ t: 0.7, minPx: 14 }],
      certainty: 'text',
      lore: ['The stream that runs out of Helm’s Deep through a culvert under the Deeping Wall, and down the Deeping-coomb into the Westfold. In the night of the battle the Orcs crept in through its culvert, and later blasted it open.'],
      sources: ['TT III.7 “Helm’s Deep”'],
    },
  ],

  roads: [
    {
      id: 'isengard-road', name: 'The road to Isengard', path: [[-418, -122], [-416.6, -130], [-414, -140], [-412.4, -146], [-412, -149.45]], certainty: 'text', labels: [{ t: 0.5, minPx: 6 }],
      lore: ['The road from the Fords of Isen north up the Wizard’s Vale to the gate of Isengard. Once it was lined with trees; by 3019 Saruman had cut them for his furnaces. Théoden and Gandalf rode up it on 5 March and found it running with water.'],
      sources: ['TT III.8 “The Road to Isengard”'],
    },
    {
      id: 'deeping-road', name: 'The way to Helm’s Gate', path: [[-372, -122], [-379, -125.5], [-383.8, -123], [-385.4, -120.5], [-386, -117], [-386.3, -114]], certainty: 'conjecture', labels: [{ t: 0.3, minPx: 10 }],
      lore: ['From the road through the Westfold up through the gap in Helm’s Dike and along the Deeping-coomb to the Hornburg. Its course is the mapmaker’s.'],
      sources: ['TT III.7 “Helm’s Deep”'],
    },
    {
      id: 'harrowdale-road', name: 'The road up Harrowdale', path: [[-291.4, -78], [-292, -73], [-292.6, -68], [-293, -63.4]], certainty: 'conjecture', labels: [{ t: 0.5, minPx: 12 }],
      lore: ['The road from Edoras up the valley of the Snowbourn to Dunharrow, the way Éowyn led the people of Edoras on 2 March 3019.'],
      sources: ['TT III.6 “The King of the Golden Hall”'],
    },
  ],

  areas: [
    { id: 'rohan', name: 'Rohan', kind: 'region', poly: ROHAN, label: { at: [-230, -165], size: 'l', minPx: 0.4, maxPx: 4 }, certainty: 'maps',
      names: [{ name: 'Rohan', lang: 'Sindarin (of Gondor)', meaning: 'Horse-country' }, { name: 'The Riddermark', meaning: 'the name its own people gave it' }, { name: 'The Mark' }],
      lore: [
        'The grassland realm of the Rohirrim, the Horse-lords, given to Eorl the Young by Gondor in TA 2510 for his help in war. Its king in 3019 was Théoden, at Edoras.',
        'In the third book it is where most of the story happens: the hunt for the captured hobbits across its eastern plains, the Golden Hall, the Battle of the Hornburg, and Saruman’s ruin at Isengard on its western edge.',
      ],
      sources: ['App. A, “The House of Eorl”', 'TT Book III'] },
    { id: 'fangorn', name: 'Fangorn Forest', kind: 'region', poly: FANGORN, label: { at: [-370, -225], size: 'm', minPx: 0.8, maxPx: 8 }, certainty: 'maps',
      names: [{ name: 'Fangorn', lang: 'Sindarin', meaning: 'Beard-of-tree, the name of its eldest Ent' }, { name: 'The Entwood', meaning: 'its name in Rohan' }],
      ground: [{ channel: 'growth', value: 1, edge: 6, noise: 0.2 }],
      lore: [
        'An ancient forest at the southern end of the Misty Mountains, dark and close and very old: a remnant of the great woods that once covered the land. The Ents, shepherds of the trees, still walked in it. Celeborn warned the Company not to go near it.',
        'Merry and Pippin fled into it from the Orcs on 29 February 3019 and met Treebeard. The Rohirrim feared it and would not go in.',
      ],
      sources: ['FR II.8 “Farewell to Lórien”', 'TT III.4 “Treebeard”'] },
    { id: 'eastemnet', name: 'Eastemnet', kind: 'plain', poly: EASTEMNET, label: { at: [-180, -205], size: 's', minPx: 1.4, maxPx: 14 }, certainty: 'maps',
      lore: ['The eastern plains of Rohan, between the Entwash and the Anduin: wide downs of grass where the Rohirrim kept their herds. The hunters ran across it after the Orcs.'],
      sources: ['TT III.2 “The Riders of Rohan”'] },
    { id: 'westemnet', name: 'Westemnet', kind: 'plain', poly: WESTEMNET, label: { at: [-300, -140], size: 's', minPx: 1.4, maxPx: 14 }, certainty: 'maps',
      lore: ['The western plains of Rohan, between the Entwash and the Isen, below the eaves of Fangorn.'],
      sources: ['App. A, “The House of Eorl”'] },
    { id: 'westfold', name: 'The Westfold', kind: 'plain', poly: WESTFOLD, label: { at: [-345, -100], size: 's', minPx: 2, maxPx: 16 }, certainty: 'text',
      lore: [
        'The rich valley along the feet of the White Mountains between Edoras and Helm’s Deep, under the lord Erkenbrand. Its folk fled to the Hornburg when Saruman’s army came.',
        'As the king’s host rode for Helm’s Deep on 3 March 3019 the Riders saw its farms and ricks burning behind them, fired by Orcs and the Wild Men of Dunland.',
      ],
      sources: ['TT III.7 “Helm’s Deep”'] },
    { id: 'eastfold', name: 'The Eastfold', kind: 'plain', poly: EASTFOLD, label: { at: [-210, -66], size: 's', minPx: 2, maxPx: 16 }, certainty: 'maps',
      lore: ['The lands along the mountains east of Edoras, Éomer’s country. He rode out from there against the king’s word on 27 February 3019 to hunt the Orcs coming down from the Emyn Muil.'],
      sources: ['TT III.2 “The Riders of Rohan”', 'App. B'] },
    { id: 'nan-curunir', name: 'Nan Curunír', kind: 'vale', poly: NAN_CURUNIR, label: { at: [-410, -140], size: 's', minPx: 3, maxPx: 30 }, certainty: 'text',
      names: [{ name: 'Nan Curunír', lang: 'Sindarin', meaning: 'Valley of the Wizard (Curunír is Saruman’s Elvish name)' }, { name: 'The Wizard’s Vale' }],
      lore: ['The valley running south from Isengard between the last arms of the Misty Mountains. It had been green and fair; under Saruman it was a waste of weeds, stumps and stony ground, cut by smoking vents.'],
      sources: ['TT III.8 “The Road to Isengard”'] },
    { id: 'helms-deep', name: 'Helm’s Deep', kind: 'vale', poly: HELMS_DEEP, label: { at: [-384.2, -109], size: 's', minPx: 6, maxPx: 60 }, certainty: 'text',
      names: [{ name: 'Helm’s Deep', meaning: 'after Helm Hammerhand, the king who held out there in the Long Winter of TA 2758–9' }],
      lore: [
        'A deep, winding gorge in the northern face of the Thrihyrne, the three-peaked mountain at the western end of the White Mountains. At its mouth stood the Hornburg on its spur of rock, and the Deeping Wall ran from it across the gorge. Below lay the Deeping-coomb, closed by Helm’s Dike; behind, the Glittering Caves.',
        'In the night of 3 March 3019 Théoden held it against the army of Isengard.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'App. A'] },
    { id: 'harrowdale', name: 'Harrowdale', kind: 'vale', poly: HARROWDALE, label: { at: [-295.5, -70], size: 's', minPx: 6, maxPx: 60 }, certainty: 'text',
      lore: ['The valley of the Snowbourn behind Edoras, climbing into the mountains to Dunharrow.'],
      sources: ['RK V.3 “The Muster of Rohan”'] },
  ],

  places: [
    // ---- the hunt across Rohan
    {
      id: 'east-wall', name: 'The East Wall of Rohan', kind: 'mountain', at: [-112.4, -268], rank: 3,
      certainty: 'conjecture',
      facts: [['Reached', 'sunrise, 27 February 3019']],
      lore: [
        'The cliff along the western edge of the Emyn Muil, falling to the plains of Rohan. After a day and a night following the Orcs’ trail through the hills, Aragorn, Legolas and Gimli came out on its top at dawn and saw the whole of the Riddermark before them, and the Orc band already far out on the plain.',
        'Where along the cliff they came down is not told; it is placed here on the Orcs’ way west.',
      ],
      sources: ['TT III.2 “The Riders of Rohan”', 'App. B'],
    },
    {
      id: 'pippin-brooch', name: 'A leaf of Lórien', kind: 'detail', at: [-123, -262], rank: 5,
      certainty: 'conjecture',
      lore: [
        'On the downs below the East Wall Aragorn found the prints of a hobbit’s feet running off the trail, and in the grass a brooch shaped like a leaf: Pippin had broken from the line, cut free his hands, and let it fall as a sign that he lived. Not idly do the leaves of Lórien fall, said Aragorn.',
      ],
      sources: ['TT III.2 “The Riders of Rohan”', 'TT III.3 “The Uruk-hai”'],
    },
    {
      id: 'eomer-meeting', name: 'Éomer and the hunters', kind: 'event', at: [-252, -224], rank: 3,
      certainty: 'conjecture',
      facts: [['Date', '30 February 3019'], ['The hunt', 'forty-five leagues in under four days, by Éomer’s reckoning; the way drawn here is longer']],
      names: [{ name: 'Éomer', meaning: 'the king’s nephew, Third Marshal of the Mark' }],
      lore: [
        'On the fourth morning of the hunt a company of more than a hundred Riders came back down the plain from the north-west and ringed the three hunters with spears. Their leader was Éomer. He had destroyed the Orc band at the edge of Fangorn and seen no halflings.',
        'Gimli and Éomer nearly came to blows over the Lady of Lórien. Then Éomer, against his king’s command, lent them two horses, Hasufel and Arod, and asked Aragorn to bring them back to Meduseld.',
      ],
      sources: ['TT III.2 “The Riders of Rohan”'],
    },
    {
      id: 'eaves-battle', name: 'The Orc-band destroyed', kind: 'battle', at: [-300.4, -207.6], rank: 2,
      certainty: 'conjecture',
      facts: [['Date', 'sunrise, 29 February 3019'], ['Fallen', 'Uglúk and his Uruk-hai, the Orcs of Lugbúrz and the Northerners from Moria']],
      lore: [
        'Uglúk’s Uruk-hai of Isengard had carried Merry and Pippin across Rohan with Orcs of Mordor and of the Misty Mountains. On the evening of the 28th Éomer’s Riders caught them on a hill near the forest’s edge, by the Entwash, and hemmed them in. At dawn they charged and killed them all, then heaped the bodies and burned them, setting a spear and an Orc-head on a stake over the ashes.',
        'Aragorn, Legolas and Gimli came to the smoking mound on the evening of the 30th and read what they could of the hobbits’ fate in the trampled grass.',
      ],
      sources: ['TT III.2 “The Riders of Rohan”', 'TT III.3 “The Uruk-hai”'],
      related: ['hobbits-escape', 'treebeard-hill'],
    },
    {
      id: 'hobbits-escape', name: 'Where the hobbits crept away', kind: 'detail', at: [-302.2, -210.4], rank: 5,
      certainty: 'conjecture',
      lore: [
        'In the night before the battle Grishnákh of Mordor, who guessed what one of them carried, groped the hobbits for the Ring and carried them off outside the ring of Riders. A Rider’s arrow and spear killed him. Left lying in the dark, they cut their bonds on a fallen Orc-knife, ate some lembas, and crawled away into the trees along the Entwash.',
      ],
      sources: ['TT III.3 “The Uruk-hai”'],
    },
    // ---- Fangorn
    {
      id: 'treebeard-hill', name: 'Treebeard’s Hill', kind: 'mountain', at: [-314, -216], rank: 3,
      model: { type: 'grove', trees: 5, size: 0.5, leaf: '#3f5a2e' },
      certainty: 'conjecture',
      facts: [['Merry and Pippin meet Treebeard', '29 February 3019'], ['The hunters meet Gandalf', '1 March 3019']],
      lore: [
        'A steep hill with a broad shelf like a stair, standing up out of the eastern trees of Fangorn. Merry and Pippin climbed to it to see the sun, and found that what they had taken for a stump was Treebeard, the eldest of the Ents, who had been watching them.',
        'Two days later the three hunters climbed to the same shelf and saw an old man in grey rags below them. When he threw them off he stood in white, shining: Gandalf, sent back from death. Gandalf the White, he named himself. He called Shadowfax out of the plains, and they rode for Edoras.',
      ],
      sources: ['TT III.4 “Treebeard”', 'TT III.5 “The White Rider”'],
    },
    {
      id: 'wellinghall', name: 'Wellinghall', kind: 'house', at: [-405, -186], rank: 3,
      certainty: 'conjecture',
      lore: [
        'Treebeard’s home at the roots of Methedras: a wide hall open to the sky between walls of living trees, with a spring that fell from the rock behind into a stone basin. He carried the hobbits there in an evening’s long walk, gave them Ent-draughts that tingled to their toes, and listened all night to their story.',
        'The draughts made them grow; by the end of the War they were the tallest hobbits in the history of the Shire.',
      ],
      sources: ['TT III.4 “Treebeard”', 'FR Prologue'],
    },
    {
      id: 'derndingle', name: 'Derndingle', kind: 'vale', at: [-392, -176], rank: 3,
      model: { type: 'grove', trees: 9, size: 0.8, leaf: '#365027' },
      certainty: 'conjecture',
      facts: [['The Entmoot', '30 February to 2 March 3019']],
      lore: [
        'A great round dell, deep and secret, with tall evergreen trees around its rim. The Ents gathered there for an Entmoot that ran for three days, with Merry and Pippin waiting at its edge, for Ents do not say anything unless it is worth taking a long time to say.',
        'On the afternoon of 2 March they decided. They came out of the dell with a great shout, and marched on Isengard singing, with the dark Huorns following behind.',
      ],
      sources: ['TT III.4 “Treebeard”'],
    },
    {
      id: 'methedras', name: 'Methedras', kind: 'mountain', at: [-418, -178], rank: 2,
      names: [{ name: 'Methedras', lang: 'Sindarin', meaning: 'Last Peak' }],
      certainty: 'text',
      lore: ['The last high peak at the southern end of the Misty Mountains, above Isengard and the western roots of Fangorn. Wellinghall lay under its eastern side.'],
      sources: ['TT III.4 “Treebeard”'],
    },
    // ---- Isengard
    {
      id: 'orthanc', name: 'Orthanc', kind: 'tower', at: [-412, -150], rank: 2, priority: 2,
      names: [{ name: 'Orthanc', lang: 'Sindarin / Rohirric', meaning: 'Mount Fang / Cunning Mind' }, { name: 'One of the Two Towers', meaning: 'with Minas Morgul, by Tolkien’s note at the end of The Fellowship of the Ring' }],
      model: { type: 'tower', height: 1.6, size: 0.42, color: '#0f0d0c' },
      view: { distance: 10, tilt: 1.05, heading: 0.6 },
      certainty: 'text',
      facts: [['Height', 'about 500 feet, the books say'], ['Built', 'in the days of Gondor’s power, long before Saruman; given to him in TA 2759']],
      lore: [
        'A tower of black rock, four-sided and many-pillared, rising from the middle of the ring of Isengard and ending in four sharp horns. Gandalf was a prisoner on its pinnacle in the summer of 3018, until Gwaihir carried him away.',
        'After the Ents broke Isengard, Saruman was shut up in it. On 5 March 3019 he came out on a balcony and tried the spell of his voice on Théoden and his company; it failed. Gandalf cast him from the order of wizards, and his staff broke in his hand. Wormtongue hurled down a heavy ball of crystal at them: one of the palantíri, the seeing-stones.',
      ],
      sources: ['FR II.2 “The Council of Elrond”', 'TT III.8 “The Road to Isengard”', 'TT III.10 “The Voice of Saruman”'],
      related: ['isengard', 'dol-baran'],
    },
    {
      id: 'isengard', name: 'Isengard', kind: 'fortress', at: [-412, -149.45], rank: 3,
      names: [{ name: 'Isengard', meaning: 'Iron-enclosure (Rohirric, rendered as Old English)' }, { name: 'Angrenost', lang: 'Sindarin', meaning: 'Iron Fortress' }],
      model: { type: 'wall', path: ISENGARD_RING, towers: [], gateAt: 7, height: 0.4, thick: 0.14, size: 0.5, color: '#2a2622' },
      view: { distance: 9, tilt: 1.1, heading: 0 },
      history: [
        H(null, 'TA 3019-03-02', 'standing'),
        H('TA 3019-03-02', null, 'ruin', { note: 'Its walls broken by the Ents in the night of 2 March 3019, and its pits drowned by the Isen.' }),
      ],
      certainty: 'text',
      facts: [['Across', 'about a mile, rim to rim'], ['Broken', 'night of 2 March 3019']],
      lore: [
        'A great ring-wall of rock around a plain at the head of the Wizard’s Vale, with one gate in the south, and Orthanc in the middle. Saruman had filled it with forges, pits and shafts, and bred his Uruk-hai there.',
        'On the night of 2 March 3019 the Ents came. They burst the gate and cracked the walls like crusts; then they dammed the Isen and let it into the ring, so that the fires went out in steam. On 5 March Théoden, Gandalf and their company found Merry and Pippin sitting at ease on the rubble of the gate, smoking pipe-weed from the Southfarthing out of Saruman’s stores.',
      ],
      sources: ['TT III.8 “The Road to Isengard”', 'TT III.9 “Flotsam and Jetsam”'],
      related: ['orthanc'],
    },
    {
      id: 'dol-baran', name: 'Dol Baran', kind: 'mountain', at: [-404.5, -136], rank: 3,
      names: [{ name: 'Dol Baran', lang: 'Sindarin', meaning: 'Brown Hill' }],
      certainty: 'conjecture',
      facts: [['Night of', '5 March 3019']],
      lore: [
        'The last hill of the southern spurs of the Misty Mountains, where the company camped on the night after leaving Isengard. Pippin could not stop thinking of the crystal ball. He crept to the sleeping Gandalf, stole it, and looked in; and Sauron held his eyes and questioned him.',
        'Soon after, a Nazgûl on wings passed over the camp. Gandalf rode away at once for Minas Tirith on Shadowfax, with Pippin in front of him, and the third book ends on that ride.',
      ],
      sources: ['TT III.11 “The Palantír”'],
    },
    // ---- the Fords and Helm's Deep
    {
      id: 'fords-of-isen', name: 'Fords of Isen', kind: 'water', at: [-418, -122], rank: 3,
      certainty: 'text',
      lore: [
        'Where the road from Rohan into Eriador crossed the Isen, in the Gap of Rohan, on a stony island between two shallow fords. It was Rohan’s gate on the west, held against Saruman by Théoden’s son Théodred and by Erkenbrand of the Westfold.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'TT III.8 “The Road to Isengard”'],
      related: ['battles-of-the-fords', 'riders-mound'],
    },
    {
      id: 'battles-of-the-fords', name: 'Battles of the Fords of Isen', kind: 'battle', at: [-418.8, -121.2], rank: 3,
      certainty: 'text',
      facts: [['First battle', '25 February 3019: Théodred killed'], ['Second battle', '2 March 3019: Erkenbrand driven back']],
      lore: [
        'In the first battle Saruman’s forces fell on the Riders at the Fords, and Théodred, the king’s only son, was killed. In the second, a week later, the army of Isengard and the Wild Men of Dunland drove the Riders of the West-mark from the river, and Erkenbrand fell back on Helm’s Deep. News of it came to Théoden’s host on the road from Ceorl, a Rider fleeing the field.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'App. B'],
    },
    {
      id: 'riders-mound', name: 'The Riders’ mound', kind: 'detail', at: [-417.2, -122.8], rank: 5,
      certainty: 'text',
      lore: ['When Théoden’s company came to the Fords at dusk on 4 March, they found in the middle of the river-island a mound ringed with spears, where the Riders who fell in the two battles had been laid. Gandalf had seen to it while the king fought at Helm’s Deep.'],
      sources: ['TT III.8 “The Road to Isengard”'],
    },
    {
      id: 'hornburg', name: 'The Hornburg', kind: 'fortress', at: [-387.25, -113.35], rank: 2, priority: 2,
      model: { type: 'castle', size: 0.22, color: '#6d665a', light: '#ffcf8a' },
      view: { distance: 9, tilt: 1.0, heading: 2.8 },
      certainty: 'text',
      facts: [['Built', 'by Gondor in the days of its power, before there was a Rohan'], ['Siege', 'night of 3–4 March 3019']],
      lore: [
        'A tall tower and ring of walls on a spur of rock at the mouth of Helm’s Deep, named for the great horn of Helm Hammerhand that once blew from it. The king retreated into it with Aragorn, Legolas and Gimli on the evening of 3 March 3019, with the Westfold’s fighting men and only about a thousand Riders.',
        'All night the army of Isengard assailed it. Near dawn the Orcs blasted the culvert under the Deeping Wall and broke into the Deep. At sunrise Théoden rode out from the gate with Helm’s horn sounding behind him.',
      ],
      sources: ['TT III.7 “Helm’s Deep”'],
      related: ['deeping-wall', 'aglarond', 'battle-of-the-hornburg'],
    },
    {
      id: 'deeping-wall', name: 'The Deeping Wall', kind: 'gate', at: [-386.3, -113.7], rank: 4,
      model: { type: 'wall', path: [[-386.62, -113.62], [-386.3, -113.7], [-385.98, -113.66]], towers: [], height: 0.16, thick: 0.1, size: 0.6, color: '#7a7264' },
      certainty: 'text',
      lore: [
        'A wall twenty feet high and broad enough for four men abreast, running from the Hornburg’s rock across the mouth of the Deep. It was there that Gimli saved Éomer’s life, and that he and Legolas kept their tally of Orcs: forty-two to Gimli by the end, one more than Legolas.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'TT III.8 “The Road to Isengard”'],
    },
    {
      id: 'aglarond', name: 'Aglarond', kind: 'cave', at: [-386.7, -104.6], rank: 3,
      names: [{ name: 'Aglarond', lang: 'Sindarin', meaning: 'Glittering Cave' }, { name: 'The Glittering Caves of Helm’s Deep' }],
      certainty: 'text',
      lore: [
        'Great caves in the back of Helm’s Deep, where the women, children and old folk of the Westfold sheltered during the battle. To the Rohirrim they were only storehouses. Gimli, who had been inside, said they were one of the marvels of the world, halls of gems and glittering stone, and made Legolas promise to come and see them.',
        'After the War Gimli brought a colony of Dwarves there, and became Lord of the Glittering Caves.',
      ],
      sources: ['TT III.8 “The Road to Isengard”', 'App. A'],
    },
    {
      id: 'helms-dike', name: 'Helm’s Dike', kind: 'detail', at: [-386, -121.4], rank: 5,
      model: { type: 'wall', path: [[-387.9, -121], [-386.1, -121.5], [-384.1, -121.3]], towers: [], height: 0.1, thick: 0.2, size: 0.6, color: '#5a4b33' },
      certainty: 'text',
      lore: ['An old earthwork and trench across the Deeping-coomb about a quarter of a league below the Hornburg. Its defenders were driven off early in the night of the battle.'],
      sources: ['TT III.7 “Helm’s Deep”'],
    },
    {
      id: 'battle-of-the-hornburg', name: 'Battle of the Hornburg', kind: 'battle', at: [-385.6, -117.8], rank: 2,
      certainty: 'text',
      facts: [['Date', '3–4 March 3019'], ['Against Rohan', 'about ten thousand of Saruman’s Orcs and Wild Men, by the book’s count']],
      lore: [
        'Saruman’s army came up the Deeping-coomb in the dark and rain of 3 March, took the Dike, and threw itself at the wall and the Hornburg all night. At dawn Théoden rode out. Over the dike came Gandalf on Shadowfax with Erkenbrand and a thousand men of the Westfold, and the Orcs, caught between them, fled down the coomb into a wood that had not been there the day before.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'App. B'],
      related: ['hornburg', 'huorn-wood', 'death-down'],
    },
    {
      id: 'huorn-wood', name: 'The Huorns', kind: 'tree', at: [-385.6, -124.4], rank: 4,
      model: { type: 'grove', trees: 14, size: 1.1, leaf: '#26351c' },
      certainty: 'text',
      lore: [
        'At dawn after the battle a forest stood across the mouth of the Deeping-coomb where there had been grass the evening before: great dark trees, grey and menacing, that had walked from Fangorn in the night. They were Huorns, trees that had grown half like Ents. The fleeing Orcs ran in under them and none came out.',
      ],
      sources: ['TT III.7 “Helm’s Deep”', 'TT III.9 “Flotsam and Jetsam”'],
    },
    {
      id: 'death-down', name: 'The Death Down', kind: 'detail', at: [-385.4, -125.8], rank: 5,
      certainty: 'text',
      lore: ['When the Huorns went away they left behind a great hill of stones, raised over the Orcs who had fled into the wood. No one dared dig there. The Riders called it the Death Down.'],
      sources: ['TT III.8 “The Road to Isengard”'],
    },
    {
      id: 'thrihyrne', name: 'Thrihyrne', kind: 'mountain', at: [-386.6, -101.4], rank: 4,
      names: [{ name: 'Thrihyrne', meaning: 'Three-horn (Rohirric, rendered as Old English)' }],
      certainty: 'text',
      lore: ['The three-peaked mountain at the western end of the White Mountains, with Helm’s Deep in its northern face.'],
      sources: ['TT III.7 “Helm’s Deep”'],
    },
    {
      id: 'westfold-burning', name: 'The Westfold burning', kind: 'event', at: [-352, -102], rank: 5,
      certainty: 'conjecture',
      lore: ['On the ride to Helm’s Deep on 3 March the Riders saw fires spring up across the Westfold behind them as Saruman’s army plundered it. Its farms were burned; the people had fled up to the Deep.'],
      sources: ['TT III.7 “Helm’s Deep”'],
    },
    // ---- Edoras and Dunharrow
    {
      id: 'edoras', name: 'Edoras', kind: 'city', at: [-292, -79.5], rank: 2, priority: 1,
      names: [{ name: 'Edoras', lang: 'Rohirric (rendered as Old English)', meaning: 'The Courts' }, { name: 'Meduseld', meaning: 'the Golden Hall of its kings, from Old English for mead-hall' }],
      model: { type: 'castle', size: 0.36, color: '#7a6a4a', light: '#ffd27a' },
      view: { distance: 10, tilt: 1.05, heading: 0.3 },
      history: [H('TA 2569', null, 'standing', { note: 'Meduseld finished by Brego, second King of the Mark, in TA 2569.' })],
      certainty: 'text',
      lore: [
        'The royal town of Rohan, walled and dyked on a green hill at the mouth of Harrowdale, with the thatched roof of the Golden Hall shining on top. Gandalf came there in 3018 to beg a horse of Théoden, and chose Shadowfax.',
        'He came back on the morning of 2 March 3019, now the White Rider, with Aragorn, Legolas and Gimli. In Meduseld he broke the hold of Gríma Wormtongue over the king. Théoden stood up, took his sword Herugrim, and rode west to war that same day. Gríma fled to Saruman.',
      ],
      sources: ['FR II.2 “The Council of Elrond”', 'TT III.6 “The King of the Golden Hall”'],
      related: ['barrowfield', 'dunharrow'],
    },
    {
      id: 'barrowfield', name: 'The barrows of the kings', kind: 'detail', at: [-293.6, -80.4], rank: 5,
      certainty: 'text',
      lore: ['On the road up to the gates of Edoras the riders passed two lines of mounds, the graves of the kings of the Mark, nine on one side and seven on the other, white with the flowers the Riders called simbelmynë, evermind, that bloom in every season.'],
      sources: ['TT III.6 “The King of the Golden Hall”'],
    },
    {
      id: 'dunharrow', name: 'Dunharrow', kind: 'fortress', at: [-293, -62.6], rank: 3,
      model: { type: 'standingStone', count: 2, size: 0.9 },
      certainty: 'text',
      lore: [
        'An ancient refuge high in the mountains at the head of Harrowdale, reached by a winding road guarded by squat carved figures, on a wide meadow under the dark cliffs of the Dwimorberg. Its makers were forgotten.',
        'When Théoden rode west to war on 2 March 3019, Éowyn led the people of Edoras up to it. It was Rohan’s mustering place for the ride to Gondor.',
      ],
      sources: ['TT III.6 “The King of the Golden Hall”', 'RK V.3 “The Muster of Rohan”'],
    },
  ],

  journeys: [
    {
      id: 'three-hunters', name: 'Aragorn, Legolas and Gimli', who: 'The Three Hunters', color: '#7fe0b8', rank: 2,
      lore: [
        'The chase after the Orcs who took Merry and Pippin, across Rohan to the eaves of Fangorn, and all that followed: Gandalf’s return, Edoras, Helm’s Deep and Isengard. Dates are from the Tale of Years; the line between named places is the mapmaker’s.',
        'Éomer reckons their run at forty-five leagues in under four days. On this map, which places Rauros and Fangorn from Tolkien’s maps, the way is longer.',
      ],
      sources: ['TT Book III', 'App. B'],
      stops: [
        { place: 'boromirs-fall', date: 'TA 3019-02-26', title: 'Boromir’s last stand', text: 'Aragorn finds Boromir dying among the Orcs he has slain. Merry and Pippin have been taken.' },
        { place: 'funeral-boat', date: 'TA 3019-02-26', title: 'The boat to the sea', text: 'They give Boromir to the river, then set off after the Orcs.' },
        { place: 'east-wall', date: 'TA 3019-02-27', via: [[-74, -248], [-90, -258], [-104, -266]], title: 'The East Wall', text: 'At sunrise they stand on the cliff above Rohan.' },
        { place: 'pippin-brooch', date: 'TA 3019-02-27', title: 'A leaf of Lórien', text: 'Pippin’s brooch in the grass.' },
        { at: [-190, -238], date: 'TA 3019-02-28', title: 'Across the downs', text: 'Running day and night on the Orcs’ trail.', certainty: 'conjecture' },
        { place: 'eomer-meeting', date: 'TA 3019-02-30', title: 'Éomer', text: 'Riders of Rohan ring them with spears; Éomer lends them two horses.' },
        { place: 'eaves-battle', date: 'TA 3019-02-30', via: [[-282, -217]], title: 'The smoking mound', text: 'The Orcs lie burned at the forest’s edge. No sign of the hobbits.' },
        { place: 'treebeard-hill', date: 'TA 3019-03-01', title: 'The White Rider', text: 'Gandalf comes back to them, shining white.' },
        { place: 'edoras', date: 'TA 3019-03-02', via: [[-300, -200], [-288, -170], [-283, -130], [-288, -100]], title: 'The Golden Hall', text: 'Théoden is roused, and rides west to war the same day.' },
        { place: 'westfold-burning', date: 'TA 3019-03-03', via: [[-315, -94], [-338, -100]], title: 'The Westfold burning', text: 'News of defeat at the Fords; the host turns for Helm’s Deep.' },
        { place: 'hornburg', date: 'TA 3019-03-03', via: [[-372, -122], [-379, -125.5], [-385.4, -120.5], [-386.2, -116]], title: 'The Hornburg', text: 'A night of storm and assault on the wall.' },
        { place: 'battle-of-the-hornburg', date: 'TA 3019-03-04', title: 'Dawn', text: 'Théoden rides out. Gandalf comes with Erkenbrand; the Orcs flee into the Huorns.' },
        { place: 'riders-mound', date: 'TA 3019-03-04', via: [[-385, -124], [-390, -128], [-402, -126]], title: 'The Fords at dusk', text: 'The mound of the fallen Riders.' },
        { place: 'isengard', date: 'TA 3019-03-05', via: [[-416.6, -130], [-414, -140]], title: 'Flotsam and jetsam', text: 'Merry and Pippin at the broken gate. Saruman’s voice from Orthanc.' },
        { place: 'dol-baran', date: 'TA 3019-03-05', via: [[-411, -144], [-408, -139]], title: 'Dol Baran', text: 'Pippin and the Stone. Gandalf rides away with him.' },
        { place: 'hornburg', date: 'TA 3019-03-06', via: [[-398, -128], [-385.4, -120.5]], title: 'Back to the Hornburg', text: 'The Grey Company finds Aragorn on the way; at the Hornburg he looks into the Stone himself. The fifth book goes on from here.' },
      ],
    },
    {
      id: 'merry-pippin', name: 'Merry and Pippin', who: 'Merry & Pippin', color: '#f0b6ff', rank: 2,
      lore: ['Carried off by Saruman’s Uruk-hai from Parth Galen, across Rohan to the edge of Fangorn; then the Ents, the Entmoot and the fall of Isengard. The Orcs’ road and the walk through the forest are the mapmaker’s.'],
      sources: ['TT III.3 “The Uruk-hai”', 'TT III.4 “Treebeard”', 'TT III.9 “Flotsam and Jetsam”', 'App. B'],
      stops: [
        { place: 'boromirs-fall', date: 'TA 3019-02-26', title: 'Taken', text: 'Uglúk’s Uruk-hai carry them off. Boromir dies defending them.' },
        { place: 'pippin-brooch', date: 'TA 3019-02-27', via: [[-74, -250], [-94, -261], [-112.4, -268]], title: 'Down into Rohan', text: 'Pippin breaks from the line and drops his brooch.' },
        { at: [-210, -234], date: 'TA 3019-02-28', title: 'Across Rohan', text: 'The Orcs run day and night; Riders close in.', certainty: 'conjecture' },
        { place: 'hobbits-escape', date: 'TA 3019-02-29', via: [[-290, -212]], title: 'The night before the battle', text: 'Grishnákh carries them off; a Rider kills him. They crawl into the trees.' },
        { place: 'treebeard-hill', date: 'TA 3019-02-29', via: [[-310, -210]], title: 'Treebeard', text: 'What they took for a stump looks down at them.' },
        { place: 'wellinghall', date: 'TA 3019-02-29', via: [[-340, -212], [-372, -204], [-396, -192]], title: 'Wellinghall', text: 'Ent-draughts by the spring, and their story told all night.' },
        { place: 'derndingle', date: 'TA 3019-02-30', via: [[-400, -180]], title: 'The Entmoot', text: 'Three days of slow Entish talk.' },
        { place: 'derndingle', date: 'TA 3019-03-02', title: 'The Ents decide', text: 'They march on Isengard singing.' },
        { place: 'isengard', date: 'TA 3019-03-02', via: [[-398, -165], [-406, -157]], title: 'The fall of Isengard', text: 'The Ents break the walls in the night.' },
        { place: 'isengard', date: 'TA 3019-03-05', title: 'At the gate', text: 'Pipe-weed on the rubble, waiting for the king.' },
        { place: 'dol-baran', date: 'TA 3019-03-05', via: [[-411, -144], [-408, -139]], title: 'The palantír', text: 'Pippin looks into the Stone. The friends part: Pippin with Gandalf, Merry with the king.' },
      ],
    },
    {
      id: 'gandalf-white', name: 'Gandalf the White', who: 'Gandalf', color: '#ffffff', rank: 2,
      lore: [
        'From the peak of Zirakzigil, where he cast down the Balrog and died, to Lórien on the eagle’s back, then Fangorn, Edoras, Isengard, Helm’s Deep, Isengard again, and away from Dol Baran towards Minas Tirith with Pippin.',
        'His road from Lórien to Fangorn is not told, nor exactly where he went between leaving the host on 3 March and coming to Helm’s Deep at dawn. Those stretches are the mapmaker’s.',
      ],
      sources: ['TT III.5 “The White Rider”', 'TT III.7 “Helm’s Deep”', 'TT III.11 “The Palantír”', 'App. B'],
      stops: [
        { place: 'celebdil', date: 'TA 3019-01-25', title: 'The Battle of the Peak', text: 'He throws down the Balrog on Durin’s Tower, and dies there.' },
        { place: 'caras-galadhon', date: 'TA 3019-02-17', via: [[-430, -438], [-412, -432]], title: 'Borne to Lórien', text: 'Gwaihir carries him from the peak. He is healed and clothed in white.' },
        { place: 'treebeard-hill', date: 'TA 3019-03-01', via: [[-385, -390], [-352, -320], [-328, -262]], title: 'In Fangorn', text: 'He meets the hunters on Treebeard’s hill.', certainty: 'conjecture' },
        { place: 'edoras', date: 'TA 3019-03-02', via: [[-300, -200], [-288, -170], [-283, -130], [-288, -100]], title: 'Edoras', text: 'He heals Théoden and casts out Wormtongue.' },
        { place: 'isengard', date: 'TA 3019-03-03', via: [[-315, -94], [-345, -108], [-380, -130], [-414, -140]], title: 'To Isengard', text: 'He leaves the host, sees what the Ents have done, and goes to gather Erkenbrand’s scattered men.', certainty: 'conjecture' },
        { place: 'battle-of-the-hornburg', date: 'TA 3019-03-04', via: [[-414, -140], [-405, -128], [-390, -128], [-385, -123]], title: 'At dawn', text: 'He comes over Helm’s Dike with Erkenbrand.', certainty: 'conjecture' },
        { place: 'isengard', date: 'TA 3019-03-05', via: [[-390, -128], [-402, -126], [-416.6, -130], [-414, -140]], title: 'The Voice of Saruman', text: 'He breaks Saruman’s staff.' },
        { place: 'dol-baran', date: 'TA 3019-03-05', via: [[-411, -144], [-408, -139]], title: 'Shadowfax', text: 'He rides for Minas Tirith with Pippin.' },
        { place: 'minas-tirith', date: 'TA 3019-03-09', via: [[-372, -122], [-292, -79], [-180, -46], [-70, -15]], title: 'The White City', text: 'They come to Minas Tirith at sunrise; the fifth book goes on from here.', certainty: 'conjecture' },
      ],
    },
    {
      id: 'ents-march', name: 'The march of the Ents', who: 'The Ents', color: '#a8d060', rank: 3,
      lore: ['From the Entmoot to Isengard, in an afternoon and an evening, singing; and the Huorns, who went with them as far as the Wizard’s Vale. The line is the mapmaker’s.'],
      sources: ['TT III.4 “Treebeard”', 'TT III.9 “Flotsam and Jetsam”'],
      stops: [
        { place: 'derndingle', date: 'TA 3019-03-02', title: 'Out of the dell', text: 'A great shout, and the Ents come out marching.' },
        { at: [-404, -162], date: 'TA 3019-03-02', title: 'Into the Wizard’s Vale', text: 'Down from the forest at nightfall.', certainty: 'conjecture' },
        { place: 'isengard', date: 'TA 3019-03-02', title: 'Isengard broken', text: 'They tear the gate down and crack the walls.' },
      ],
    },
    {
      id: 'huorns', name: 'The Huorns go to Helm’s Deep', who: 'The Huorns', color: '#6f9a4a', rank: 4,
      lore: ['Gandalf asked Treebeard for help, and in the night of 3 March a great mass of Huorns moved south out of the Wizard’s Vale and across the plain to the mouth of the Deeping-coomb, to trap the army of Isengard. The line is the mapmaker’s.'],
      sources: ['TT III.9 “Flotsam and Jetsam”'],
      stops: [
        { place: 'isengard', date: 'TA 3019-03-03', title: 'Out of the vale', text: 'The Huorns go south in the dark.' },
        { place: 'huorn-wood', date: 'TA 3019-03-04', via: [[-410, -134], [-400, -130], [-390, -127]], title: 'A wood that was not there', text: 'At dawn they stand across the coomb.' },
      ],
    },
  ],

  moments: [
    { date: 'TA 3019-01-25', title: 'The Battle of the Peak', text: 'Gandalf throws down the Balrog on Zirakzigil, and dies.', places: ['celebdil'] },
    { date: 'TA 3019-02-17', title: 'Gwaihir', text: 'The eagle carries Gandalf from the peak to Lórien.', places: ['caras-galadhon'] },
    { date: 'TA 3019-02-25', title: 'The first battle of the Fords', text: 'Théodred son of Théoden is killed at the Fords of Isen.', places: ['battles-of-the-fords'] },
    { date: 'TA 3019-02-27', title: 'The hunt begins', text: 'Aragorn reaches the East Wall at sunrise. Éomer rides out from the Eastfold against the king’s word.', places: ['east-wall'] },
    { date: 'TA 3019-02-29', title: 'Treebeard', text: 'The Riders destroy the Orcs at the edge of Fangorn. Merry and Pippin escape and meet Treebeard.', places: ['eaves-battle', 'treebeard-hill'] },
    { date: 'TA 3019-02-30', title: 'The Entmoot', text: 'The Entmoot begins. Éomer, riding home, meets Aragorn.', places: ['derndingle', 'eomer-meeting'] },
    { date: 'TA 3019-03-01', title: 'The White Rider', text: 'Aragorn, Legolas and Gimli meet Gandalf the White in Fangorn.', places: ['treebeard-hill'] },
    { date: 'TA 3019-03-02', title: 'Rohan rides to war', text: 'Gandalf heals Théoden. The second battle of the Fords is lost. The Ents march, and break Isengard in the night.', places: ['edoras', 'battles-of-the-fords', 'isengard'] },
    { date: 'TA 3019-03-03', title: 'Helm’s Deep', text: 'Théoden falls back to the Hornburg. The siege begins at nightfall.', places: ['hornburg'] },
    { date: 'TA 3019-03-04', title: 'Dawn at the Hornburg', text: 'Théoden rides out; Gandalf and Erkenbrand come; the Huorns close the trap.', places: ['battle-of-the-hornburg', 'huorn-wood'] },
    { date: 'TA 3019-03-05', title: 'The Voice of Saruman', text: 'Parley at Orthanc. At Dol Baran Pippin looks into the palantír; Gandalf rides for Minas Tirith.', places: ['orthanc', 'dol-baran'] },
  ],
};
