// THE EASTERN EMYN MUIL AND THE WAY TO THE BLACK GATE: the first week of Book IV of The Two Towers.
//
// Frodo and Sam lost in the hills, the taming of Sméagol, the passage of the Dead Marshes and the
// slag-heaps before the Morannon, 26 February to 5 March 3019. The marshes, the Dagorlad and the
// Black Gate themselves belong to approaches.js and mordor.js; this region holds what lies between.
// Same format as mordor.js; see the notes at its top.

// ------------------------------------------------------------------ shapes
const EAST_CLIFF = [[2, -258], [13, -240], [10.5, -220], [3, -204], [-10, -191]];

export default {
  id: 'emyn-muil-east',
  name: 'The eastern Emyn Muil',
  title: 'Into the Emyn Muil, and the way to the Gate',
  about: 'The fourth book begins: Frodo and Sam lost in the knotted hills, Gollum caught on the cliffs, and the way through the Dead Marshes to the slag-heaps before the Black Gate, 26 February to 5 March 3019.',
  bounds: { x0: -55, y0: -250, x1: 30, y1: -176 },
  home: { x: -10, y: -215, tilt: 0.6, heading: 0 },

  terrain: [
    // the last cliff of the hills, facing the marshes, that the hobbits climbed down on Sam's rope
    { op: 'ridge', path: EAST_CLIFF, feet: 420, width: 2.4, rough: 0.6, asym: 0.7, taper: 2, seed: 41 },
    // the gully at its foot that Gollum came down, and the way he led them out of the hills
    { op: 'carve', path: [[9.2, -211], [7, -205], [3, -198], [-2, -191], [-6, -185]], width: 0.7, floor: [720, 600, 480, 400, 340], bank: 600 },
    { op: 'paint', path: EAST_CLIFF, width: 2, channel: 'scree', value: 0.8, edge: 1.5, noise: 0.5 },
  ],

  places: [
    {
      id: 'lost-in-the-hills', name: 'Lost in the hills', kind: 'event', at: [-24, -246], rank: 5,
      certainty: 'conjecture',
      facts: [['Days', '27 and 28 February 3019']],
      lore: [
        'For three days after crossing the lake Frodo and Sam wandered in the eastern Emyn Muil, a maze of sharp ridges and blind gullies. Every way they tried east came back to sheer cliffs, and they had the sense of being followed. The way they went is not told.',
      ],
      sources: ['TT IV.1 “The Taming of Sméagol”'],
    },
    {
      id: 'sams-rope', name: 'Sam’s rope', kind: 'detail', at: [9.6, -212.8], rank: 4,
      certainty: 'conjecture',
      lore: [
        'At last they came to the edge of the hills, above a cliff, with the marshes and Mordor beyond. In a storm Frodo slipped and fell to a ledge, blinded for a time by the lightning. Sam remembered the rope of Lórien in his pack; they let themselves down on it to the bottom.',
        'Sam had tied it to a stump above and grieved to leave it behind. He gave it a tug, and it came down loose into his hands. Frodo guessed the knot had held only as long as it was needed; Sam insisted it was his good knot.',
      ],
      sources: ['TT IV.1 “The Taming of Sméagol”'],
    },
    {
      id: 'gollum-caught', name: 'The taming of Sméagol', kind: 'event', at: [11.2, -208.6], rank: 3,
      certainty: 'conjecture',
      facts: [['Night of', '29 February 3019']],
      names: [{ name: 'Sméagol', meaning: 'Gollum’s own name, from before the Ring' }],
      lore: [
        'That night, in the moonlight, they saw Gollum crawling down the face of the cliff after them like an insect. He fell the last few feet; Sam jumped on him and was nearly throttled, until Frodo drew Sting. Frodo pitied him, as Gandalf had once said Bilbo did, and would not kill him.',
        'They tied Sam’s rope round his ankle, and it burned him like fire. Then Sméagol swore by the Precious, on the Ring itself, to serve its master, and they let him go. He swore to lead them to the Black Gate, and knew a way out of the hills that they could not have found.',
      ],
      sources: ['TT IV.1 “The Taming of Sméagol”', 'App. B'],
    },
    {
      id: 'gollum-gully', name: 'Down the gully', kind: 'detail', at: [-1, -190], rank: 5,
      certainty: 'conjecture',
      lore: ['Gollum led them along the foot of the cliffs and down a deep cleft where a stream ran, out of the Emyn Muil and onto the edge of the marshes, travelling by night and lying hid by day.'],
      sources: ['TT IV.2 “The Passage of the Marshes”'],
    },
    {
      id: 'winged-shadow', name: 'A shadow over the marshes', kind: 'event', at: [11, -156], rank: 5,
      certainty: 'conjecture',
      lore: ['On their last night in the Dead Marshes a dark shape, like a vast bird with ragged wings, passed overhead out of the west, crying, and the hobbits flattened themselves in terror; it came back later, flying lower. It was one of the Nazgûl, riding now on a winged beast.'],
      sources: ['TT IV.2 “The Passage of the Marshes”'],
    },
    {
      id: 'slag-mounds', name: 'Among the slag-heaps', kind: 'detail', at: [37.5, -123.6], rank: 5,
      certainty: 'conjecture',
      facts: [['Date', '4 March 3019']],
      lore: ['After the marshes came a waste of ash, pits and heaps of slag, a land that nothing would grow on again. The hobbits crept across it towards the Morannon for two nights and lay up among the mounds by day, while Gollum went ahead.'],
      sources: ['TT IV.2 “The Passage of the Marshes”', 'TT IV.3 “The Black Gate is Closed”', 'App. B'],
    },
  ],

  moments: [
    { date: 'TA 3019-02-29', title: 'Sméagol tamed', text: 'Frodo and Sam come down from the Emyn Muil and catch Gollum. Far to the south, Faramir sees Boromir’s boat go by.', places: ['gollum-caught', 'funeral-boat'] },
    { date: 'TA 3019-03-01', title: 'The Dead Marshes', text: 'At dawn Gollum leads them into the marshes.', places: ['dead-faces'] },
    { date: 'TA 3019-03-04', title: 'The Desolation', text: 'Frodo reaches the slag-heaps on the edge of the Desolation of the Morannon.', places: ['slag-mounds'] },
    { date: 'TA 3019-03-05', title: 'The Black Gate is closed', text: 'Frodo hides in sight of the Morannon, and at dusk turns south with Gollum.', places: ['morannon'] },
    { date: 'TA 3019-03-07', title: 'Faramir', text: 'In Ithilien Faramir takes Frodo and Sam to Henneth Annûn.', places: ['henneth-annun', 'herb-dell'] },
    { date: 'TA 3019-03-12', title: 'Shelob’s Lair', text: 'Gollum leads Frodo and Sam into the tunnels of Cirith Ungol.', places: ['shelobs-lair'] },
    { date: 'TA 3019-03-13', title: 'Frodo taken', text: 'Orcs of Cirith Ungol carry Frodo off. The second volume ends: Frodo was alive, but taken by the Enemy.', places: ['cirith-ungol'] },
  ],
};
