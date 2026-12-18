// The codex: what The Two Towers, its appendices and Unfinished Tales say about the places, people and things in
// the two battles; the old words behind the names; the real sieges, floods and trees that bear on them; and where
// these games depart from the book. Entries come up as short notes during play and are marked as found.
import { esc } from './core.js';

const CATS = ['Events', 'Places', 'People', 'Peoples and creatures', 'Things', 'Words and names', 'The real world', 'Game and book'];
const BATTLE = { hd: 'Helm’s Deep', ig: 'Isengard', both: 'Both battles' };

// Book references: TT = The Two Towers (Book III chapter numbers), App. = the appendices of The Return of the King,
// UT = Unfinished Tales. Short quotations are the book's words; everything else is a summary.
export const ENTRIES = [
  // ---------------------------------------------------------------- events
  {
    id: 'timeline', cat: 'Events', b: 'both', title: 'The week of the two battles', sub: 'From the Tale of Years, Third Age 3019',
    note: 'Both battles fall in one week of 3019 by the Shire calendar, in which every month, February too, has 30 days.',
    body: `<p>The appendices give the days. The Shire Reckoning used twelve months of 30 days each (with a few days outside the months), so “30 February” is a real date in it.</p>
    <table class="facts"><tbody>
      <tr><th>25 February</th><td>First battle of the Fords of Isen; Théodred, the King’s son, is killed. The Fellowship camps at Parth Galen.</td></tr>
      <tr><th>26 February</th><td>The Fellowship breaks; Boromir dies; Merry and Pippin are taken by Saruman’s Uruk-hai.</td></tr>
      <tr><th>29 February</th><td>Éomer’s riders destroy the Orc-band at sunrise; Merry and Pippin escape into Fangorn and meet Treebeard.</td></tr>
      <tr><th>30 February</th><td>The Entmoot begins. Éomer meets Aragorn, Legolas and Gimli.</td></tr>
      <tr><th>1 March</th><td>Aragorn meets Gandalf the White in Fangorn. The Entmoot goes on.</td></tr>
      <tr><th>2 March</th><td>Gandalf heals Théoden at Edoras, and the Riders go west. Second battle of the Fords of Isen; Erkenbrand is beaten. The Entmoot ends in the afternoon; the Ents march on Isengard and reach it at night.</td></tr>
      <tr><th>3 March</th><td>Théoden falls back to Helm’s Deep; the Battle of the Hornburg begins. The Ents complete the destruction of Isengard.</td></tr>
      <tr><th>4 March</th><td>Victory at dawn. Théoden and Gandalf set out from Helm’s Deep for Isengard.</td></tr>
      <tr><th>5 March</th><td>Théoden reaches Isengard at noon; the parley with Saruman. That night a winged Nazgûl passes over the camp at Dol Baran, and Gandalf rides for Minas Tirith with Pippin.</td></tr>
    </tbody></table>
    <p>So the Ents were at work on Isengard on the same night that Saruman’s army attacked the Hornburg, a long day’s ride to the south, and the Huorns walked between the two in a night.</p>`,
    see: ['fords', 'flood', 'dawn', 'voice'], src: 'App. B, “The Tale of Years”; App. D, “The Calendars”.',
  },
  {
    id: 'dawn', cat: 'Events', b: 'hd', title: 'Dawn at Helm’s Deep', sub: '4 March 3019',
    note: 'At dawn Théoden had the horn of Helm sounded and rode out with the cry “Forth Eorlingas!”',
    body: `<p>In the last hour of the night Aragorn stood above the gate and told the besiegers to go while they could; they jeered at him. Then the great horn of Helm sounded from the tower, and Théoden rode down the causeway with his household and Aragorn, crying <i>“Forth Eorlingas!”</i></p>
    <p>The host broke before them. On the ridge to the west stood Gandalf the White, and with him Erkenbrand of the Westfold and his men, gathered after their defeat at the Fords. Across the mouth of the Deeping-coomb, where there had been open grass at dusk, stood a wood. The Orcs fled into it, and none came out.</p>
    <blockquote>“Forty-two, Master Legolas!” — Gimli, after the battle</blockquote>`,
    see: ['hornburg', 'huorns', 'erkenbrand', 'real-sieges'], src: 'TT III.7 “Helm’s Deep”, III.8 “The Road to Isengard”.',
  },
  {
    id: 'flood', cat: 'Events', b: 'ig', title: 'The drowning of Isengard', sub: 'The night of 2 March and the day of 3 March 3019',
    note: 'Covering Isengard’s floor 1 m deep takes about 2 million m³ of water: some 8½ hours of the River Thames.',
    body: `<p>The book does not show the attack: Merry and Pippin tell it afterwards, sitting on the rubble of the gate. The Ents broke the gates and tore at the walls. Saruman answered with fire and foul vapours from his shafts, and some Ents were burned. Then Treebeard turned to water. The Ents dammed the Isen above Isengard and turned the river into the ring, and it poured down the shafts with clouds of steam and put out the fires.</p>
    <p><b>An estimate of the work.</b> The ring is “a mile from rim to rim”, so its floor is about π × 0.8² ≈ 2.0 km². Water one metre deep over that is about 2 million m³, before the shafts and caverns below are filled. The Thames at Kingston averages about 65 m³ a second; at that rate the job takes 2,000,000 ÷ 65 ≈ 31,000 seconds, about 8½ hours. A smaller mountain river of 20 m³ a second would need more than a day. The game shrinks this to about two minutes.</p>`,
    facts: [['Floor area', 'about 2.0 km² (a circle 1 mile across)'], ['Water for 1 m', 'about 2 million m³'], ['At 65 m³/s', 'about 8½ hours'], ['At 20 m³/s', 'about 28 hours']],
    see: ['isengard', 'beechbone', 'real-floods', 'real-trees'], src: 'TT III.9 “Flotsam and Jetsam”. Thames flow: long-term mean at Kingston, about 65 m³/s.',
  },
  {
    id: 'voice', cat: 'Events', b: 'ig', title: 'The Voice of Saruman', sub: 'The parley at Orthanc, noon on 5 March 3019',
    note: 'Those who listened to Saruman’s voice unwarily seldom remembered his words, only that they wished to agree.',
    body: `<p>Saruman’s greatest remaining power was his voice. People who heard it unwarily could seldom repeat what it said afterwards; they remembered only the delight of it, and the wish to agree.</p>
    <p>The book’s order is the game’s order. Saruman spoke first to Théoden; Gimli broke in; Saruman turned back to the King; Éomer warned him; and Théoden refused:</p>
    <blockquote>“We will have peace, when you and all your works have perished — and the works of your dark master to whom you would deliver us.”</blockquote>
    <p>Then Saruman’s mask slipped and he raged, sneering that the house of Eorl was a thatched barn where brigands drank and their brats rolled on the floor among the dogs. He turned to Gandalf with his softest voice and offered him counsel together. Gandalf laughed, offered him freedom if he gave up his staff and the key of Orthanc, and when Saruman turned away, called him back, as if dragging him by force. <i>“Saruman, your staff is broken.”</i> The staff split asunder in his hand. Gandalf cast him from the order of wizards and from the White Council.</p>
    <p>As Saruman crawled away, a heavy shining thing was hurled from a window above. It glanced off the iron rail, cracked the step below and rolled towards a pool. Pippin ran after it and picked it up. It was the palantír of Orthanc.</p>`,
    see: ['saruman', 'grima', 'palantir', 'gandalf'], src: 'TT III.10 “The Voice of Saruman”.',
  },
  {
    id: 'fords', cat: 'Events', b: 'both', title: 'The battles of the Fords of Isen', sub: '25 February and 2 March 3019',
    note: 'Théoden’s only son, Théodred, was killed at the first battle of the Fords of Isen on 25 February.',
    body: `<p>The road from Rohan to the west crossed the Isen at the Fords, in the Gap of Rohan, below Isengard. Saruman’s forces struck there twice. In the first battle, on 25 February, Théodred, Second Marshal of the Mark and Théoden’s only son, was killed. In the second, on 2 March, Erkenbrand’s men were scattered, and the way to the Westfold lay open: the army that came to Helm’s Deep the next night had marched across the Fords.</p>
    <p>Tolkien wrote a much fuller account than the one in the novel, with the movements of Grimbold and Elfhelm and their riders; it was published after his death in Unfinished Tales.</p>`,
    see: ['erkenbrand', 'theoden', 'timeline'], src: 'TT III.8; UT, “The Battles of the Fords of Isen”.',
  },

  // ---------------------------------------------------------------- places
  {
    id: 'helms-deep', cat: 'Places', b: 'hd', title: 'Helm’s Deep', sub: 'A gorge in the White Mountains, in the Westfold of Rohan',
    note: 'Helm’s Deep is named for Helm Hammerhand, ninth King of the Mark, who held out there through the Long Winter of 2758–59.',
    body: `<p>A winding gorge in the northern side of the White Mountains (Ered Nimrais). The Deeping Stream runs out of it into a green valley, the Deeping-coomb. Where the gorge opens, the Hornburg stands on a spur of rock, and a wall runs from it to the far cliff, shutting the gorge.</p>
    <p>Behind the wall the Deep runs back into the mountain, to the Glittering Caves. In the battle, the people of the Westfold who could not fight sheltered in the caves.</p>`,
    facts: [['Where', 'Westfold, Rohan; the north face of the White Mountains'], ['Named for', 'Helm Hammerhand, King 2741–2759'], ['Battle', 'the night of 3–4 March 3019']],
    see: ['hornburg', 'deeping-wall', 'helms-dike', 'aglarond', 'helm'], src: 'TT III.7 “Helm’s Deep”; App. A, “The House of Eorl”.',
  },
  {
    id: 'hornburg', cat: 'Places', b: 'hd', title: 'The Hornburg', sub: 'The fortress at the mouth of the Deep',
    note: 'The men of Rohan said the Hornburg had been built by the sea-kings of Gondor, “with the hands of giants”.',
    body: `<p>A tower and high walls on the Hornrock, a spur jutting out from the northern cliff of the gorge. A causeway ran up to its gate. The men of Rohan told that the sea-kings of Gondor had built it long before in the days of their power, “with the hands of giants”.</p>
    <p>Its name comes from Helm’s horn. In the Long Winter, the tale went, Helm’s horn sounded in the Deep before he went out against his enemies, and they fled at the sound. At dawn on 4 March Théoden had the great horn of Helm blown again before he rode out.</p>`,
    see: ['helm', 'dawn', 'deeping-wall'], src: 'TT III.7; App. A.',
  },
  {
    id: 'deeping-wall', cat: 'Places', b: 'hd', title: 'The Deeping Wall', sub: 'Helm’s Wall, from the Hornburg to the southern cliff',
    note: 'The Deeping Wall was 20 feet high and wide enough for four men to walk abreast; its weak point was the culvert.',
    body: `<p>The wall ran from the Hornburg across the gorge to the southern cliff. It was twenty feet high and so broad that four men could walk abreast along the top, behind a parapet that only a tall man could see over, with clefts to shoot through. A stair led down to it from the outer court of the Hornburg.</p>
    <p>Its weak point was the culvert by which the Deeping Stream ran out beneath it. Orcs crept in through the culvert in the night; later Saruman’s blasting fire burst there, and the wall was broken.</p>
    <p><b>For scale:</b> the inner Theodosian Wall of Constantinople, which held for a thousand years, stood about 12 m high and about 5 m thick; the Deeping Wall, at about 6 m, was half the height, and stood across a gorge rather than a plain.</p>`,
    facts: [['Height', '20 feet, about 6.1 m'], ['Top', 'four men abreast, roughly 3 m'], ['Weak point', 'the culvert of the Deeping Stream'], ['Broken', 'after midnight, by the blasting fire']],
    see: ['blasting-fire', 'real-sieges'], src: 'TT III.7.',
  },
  {
    id: 'helms-dike', cat: 'Places', b: 'hd', title: 'Helm’s Dike', sub: 'The outer line across the Deeping-coomb',
    note: 'Helm Hammerhand was found dead on the Dike in the Long Winter, standing upright, frozen.',
    body: `<p>A deep trench and earth rampart thrown across the Deeping-coomb below the Hornburg: the outermost defence of the Deep. Its name recalls Helm, who in the Long Winter went out alone against his besiegers and was found one morning dead upon the Dike, standing upright and frozen.</p>
    <p>The book spends few words on any fight there; the enemy came quickly up to the wall. The game’s first stage, covering a rearguard as it falls back from the Dike, is mostly invented.</p>`,
    see: ['helm', 'game-hd'], src: 'TT III.7; App. A.',
  },
  {
    id: 'aglarond', cat: 'Places', b: 'hd', title: 'The Glittering Caves of Aglarond', sub: 'The caverns behind Helm’s Deep',
    note: 'Gimli called the Glittering Caves one of the marvels of the northern world, and after the War he made them his home.',
    body: `<p>After the battle Gimli told Legolas what he had seen in the caves: vast halls, gems and crystals and veins of ore glinting in the stone, slender columns that rose like wreathed stone flowers, and still pools that mirrored the vaults. He was appalled that the Rohirrim used them for storehouses.</p>
    <p>The two friends made a bargain: Legolas would come with Gimli to see the caves, and Gimli would go with Legolas into Fangorn. After the War Gimli brought Dwarves from Erebor and became Lord of the Glittering Caves.</p>
    <p><b>In nature:</b> what Gimli describes is a solution cave: water slowly dissolving limestone and laying it down again as stalactites, stalagmites and flowstone. Real ones grow very slowly, often about a tenth of a millimetre to a few millimetres a year, so a metre-long column can take thousands of years.</p>`,
    facts: [['Name', 'Sindarin aglar “glory, brilliance” + rond “vaulted roof, hall”'], ['Lord after the War', 'Gimli son of Glóin']],
    see: ['gimli-legolas', 'words'], src: 'TT III.8 “The Road to Isengard”; App. A, “Durin’s Folk”.',
  },
  {
    id: 'isengard', cat: 'Places', b: 'ig', title: 'Isengard', sub: 'Angrenost: the ring of Saruman',
    note: 'Isengard’s ring-wall encloses a round plain “a mile from rim to rim”, with one gate, in the south.',
    body: `<p>A ring of rock at the southern end of the Misty Mountains, built by the men of Gondor in the days of their power. Within it lay a round plain a mile across, with one way in: a great arch in the southern wall, opening on a long tunnel closed by iron doors at each end.</p>
    <p>Once the plain had been green, with avenues and groves of fruit trees. In Saruman’s day the roads were paved with dark, hard stone, and instead of trees they were lined with pillars of marble, copper and iron, joined by heavy chains. Halls and passages were cut in the inner face of the wall for thousands of workers, servants, slaves and warriors; wolves were kept in dens beneath. The plain was bored with shafts, their mouths covered by low mounds and domes of stone, so that by moonlight the ring looked like a graveyard of the unquiet dead. Below were Saruman’s treasuries, armouries, smithies and furnaces, where iron wheels turned and hammers thudded, and at night plumes of vapour rose from the vents, lit red, or blue, or a poisonous green.</p>`,
    facts: [['Across', '1 mile (1.6 km)'], ['Floor area', 'about 2.0 km²'], ['Gate', 'one arch, in the south wall'], ['Sindarin name', 'Angrenost, “iron fortress”'], ['Saruman’s since', '2759, when Beren the Steward of Gondor gave him the keys of Orthanc']],
    see: ['orthanc', 'nan-curunir', 'flood', 'saruman'], src: 'TT III.8 “The Road to Isengard”.',
  },
  {
    id: 'orthanc', cat: 'Places', b: 'ig', title: 'Orthanc', sub: 'The tower in the middle of the ring',
    note: 'Orthanc means “Mount Fang” in Elvish and “Cunning Mind” in the old tongue of the Mark. Its top is 500 feet above the plain.',
    body: `<blockquote>“…four mighty piers of many-sided stone were welded into one, but near the summit they opened into gaping horns, their pinnacles sharp as the points of spears… there upon a floor of polished stone, written with strange signs, a man might stand five hundred feet above the plain.”</blockquote>
    <p>Orthanc was made by the men of Gondor long before Saruman, of a black stone so hard that it seemed not made by craft but riven from the bones of the earth. The Ents, who could crack the ring-wall, could do it no harm. The name had a double meaning: in Sindarin it is “Mount Fang”, and in the old language of the Mark it meant “Cunning Mind”, which is the Old English <i>orþanc</i>, “skill, ingenuity”.</p>
    <p><b>For scale:</b> 500 feet is 152 m. The tallest building in medieval Europe, Lincoln Cathedral, had a central spire of about 160 m; it was the tallest building in the world from 1311 until the spire fell in 1548. Salisbury’s spire, the tallest standing in Britain, is 123 m.</p>`,
    facts: [['Height', '500 ft (152 m) to the platform between the horns'], ['Built by', 'the men of Gondor'], ['Could the Ents break it?', 'No'], ['Names', 'Sindarin “Mount Fang”; Rohirric “Cunning Mind”']],
    see: ['isengard', 'words', 'palantir'], src: 'TT III.8; III.9.',
  },
  {
    id: 'nan-curunir', cat: 'Places', b: 'ig', title: 'Nan Curunír and the Isen', sub: 'The Wizard’s Vale',
    note: 'Saruman’s Orcs felled the trees of the Wizard’s Vale to feed his furnaces; many of them were Treebeard’s friends.',
    body: `<p>The valley in which Isengard stands runs between the last arms of the Misty Mountains, with the peak Methedras at its head. Its name means “Valley of the Wizard”: Curunír, “man of skill”, is Saruman’s name in Sindarin. The trees that once grew there were cut down and burned in Saruman’s furnaces, and his Orcs had begun to fell trees on the edge of Fangorn too. That, more than anything, roused Treebeard.</p>
    <p>The River Isen rises at the head of the vale, runs south past the walls of Isengard, out through the Gap of Rohan by the Fords of Isen, and then west to the sea. Its name is the Rohirrim’s word for iron.</p>`,
    see: ['isengard', 'fords', 'treebeard', 'words'], src: 'TT III.4 “Treebeard”; III.8.',
  },
  {
    id: 'dol-baran', cat: 'Places', b: 'ig', title: 'Dol Baran', sub: 'The hill where Pippin looked into the stone',
    note: 'On the night after the parley, at Dol Baran, Pippin took the palantír from the sleeping Gandalf and looked into it.',
    body: `<p>A hill (“Brown Hill”) at the southern end of the Misty Mountains, where Théoden’s company camped on the night of 5 March after leaving Isengard. Pippin could not stop thinking of the dark globe. He crept to where Gandalf slept, took it, and looked into it, and was seized and questioned by Sauron himself. Soon after, a winged Nazgûl passed over the camp. Gandalf rode for Minas Tirith that night on Shadowfax with Pippin before him.</p>`,
    see: ['palantir', 'merry-pippin'], src: 'TT III.11 “The Palantír”.',
  },

  // ---------------------------------------------------------------- people
  {
    id: 'theoden', cat: 'People', b: 'both', title: 'Théoden', sub: 'Seventeenth King of the Mark',
    note: 'Théoden is Old English þēoden, “lord, king”: Tolkien gave the King of Rohan a name that simply means king.',
    body: `<p>Son of Thengel; born 2948, king from 2980. By 3019 he was bent and failing under the counsel of Gríma Wormtongue, until Gandalf healed him at Edoras on 2 March. He rode west the same day, fell back to Helm’s Deep, led the charge at dawn on 4 March, and on 5 March refused Saruman to his face. He died on the Pelennor Fields on 15 March, ten days later.</p>`,
    facts: [['Born', '2948'], ['King', '2980–3019'], ['Son', 'Théodred, killed at the Fords of Isen, 25 February 3019'], ['Heir', 'his sister-son Éomer']],
    see: ['eomer', 'grima', 'voice', 'words'], src: 'App. A, “The Kings of the Mark”; TT III.6–10.',
  },
  {
    id: 'helm', cat: 'People', b: 'hd', title: 'Helm Hammerhand', sub: 'Ninth King of the Mark, died 2759',
    note: 'Helm earned his name by killing the lord Freca with a single blow of his fist.',
    body: `<p>A king of great strength and grim temper. When the lord Freca insulted him in his own hall, Helm struck him with his fist and killed him with the one blow: hence “Hammerhand”. Freca’s son Wulf later came with Dunlendings and seized Edoras; Helm’s son Haleth died defending it.</p>
    <p>Helm held out in the Hornburg through the Long Winter of 2758–59. Starving, he would go out alone at night clad in white, like a snow-troll, and kill his enemies with his bare hands; his horn sounded before him. One morning he was found dead on the Dike, standing upright, frozen. His sister-son Fréaláf retook Edoras in the spring and began the second line of kings.</p>`,
    facts: [['King', '2741–2759'], ['Long Winter', 'November 2758 to March 2759']],
    see: ['helms-deep', 'hornburg', 'helms-dike', 'dunlendings'], src: 'App. A, “The House of Eorl”.',
  },
  {
    id: 'gimli-legolas', cat: 'People', b: 'hd', title: 'Gimli and Legolas: the count', sub: 'Forty-two to forty-one',
    note: 'Gimli’s first two kills at Helm’s Deep were the Orcs that leapt at Éomer. He finished on 42, Legolas on 41.',
    body: `<p>Gimli, a Dwarf of the Lonely Mountain, and Legolas, an Elf of Mirkwood, kept count of their kills through the night. Gimli’s first two were the Orcs that sprang at Éomer outside the gate, which he cut down with the war-cry <i>Baruk Khazâd! Khazâd ai-mênu!</i>, “Axes of the Dwarves! The Dwarves are upon you!”</p>
    <p>Gimli was cut off from the Hornburg when the wall fell, and fought in the Deep until morning. At dawn he had forty-two, his forty-second an Orc with an iron collar that notched his axe. Legolas had forty-one, and said he did not grudge Gimli the game, so glad was he to see him on his legs.</p>`,
    facts: [['Gimli', '42'], ['Legolas', '41'], ['Gimli’s war-cry', 'Khuzdul: “Axes of the Dwarves! The Dwarves are upon you!”']],
    see: ['aglarond', 'eomer'], src: 'TT III.7; III.8.',
  },
  {
    id: 'eomer', cat: 'People', b: 'hd', title: 'Éomer', sub: 'Third Marshal of the Riddermark',
    note: 'Éomer had been in prison on Wormtongue’s advice for riding after the Orcs against orders; Gandalf freed him on 2 March.',
    body: `<p>Théoden’s sister-son. He disobeyed orders to pursue the Orcs who had taken Merry and Pippin, destroyed them on 29 February, and was put in prison for it on Wormtongue’s advice. Freed the day Gandalf healed the King, he rode with him to Helm’s Deep, sallied with Aragorn against the ram, and was saved there by Gimli. After Théoden’s death he became the eighteenth King, the first of the third line.</p>`,
    see: ['gimli-legolas', 'theoden'], src: 'TT III.2, III.6, III.7; App. A.',
  },
  {
    id: 'erkenbrand', cat: 'People', b: 'hd', title: 'Erkenbrand and Gamling', sub: 'Men of the Westfold',
    note: 'Gamling knew the Dunlendings’ tongue: they were calling the Riders “Forgoil”, Strawheads.',
    body: `<p><b>Erkenbrand</b> was master of the Westfold, and the Hornburg was his. His men were beaten at the second battle of the Fords of Isen; he gathered what he could, and came at dawn on 4 March with Gandalf, leading a thousand men on foot, to fall on the besiegers from behind.</p>
    <p><b>Gamling</b>, an old man of the Westfold, was among the defenders. He understood the speech of the Dunlendings and told Aragorn what they were shouting: death to the Forgoil, the “Strawheads”, as they called the fair-haired Rohirrim, and death to the robbers of the North.</p>`,
    see: ['dunlendings', 'fords', 'dawn'], src: 'TT III.7.',
  },
  {
    id: 'gandalf', cat: 'People', b: 'both', title: 'Gandalf the White', sub: 'The White Rider',
    note: 'Gandalf rode off alone on the way to Helm’s Deep and came back at dawn with Erkenbrand’s men.',
    body: `<p>Gandalf fell with the Balrog in Moria in January and came back as Gandalf the White. He met Aragorn, Legolas and Gimli in Fangorn on 1 March and healed Théoden at Edoras on 2 March. On the road west he rode away alone on Shadowfax, saying only that he would come back. In the night he went to Isengard to speak with Treebeard and then gathered Erkenbrand’s scattered men, and at dawn on 4 March he appeared on the ridge above the Deeping-coomb. At Orthanc he broke Saruman’s staff.</p>`,
    see: ['voice', 'dawn', 'saruman'], src: 'TT III.5, III.7, III.10.',
  },
  {
    id: 'saruman', cat: 'People', b: 'ig', title: 'Saruman', sub: 'Curunír, once the head of the order of wizards',
    note: 'Saruman had studied the arts of the Enemy, and through the palantír of Orthanc Sauron ensnared him.',
    body: `<p>The chief of the wizards (the Istari) who came to Middle-earth about the year 1000 of the Third Age, and head of the White Council. He made Isengard his home in 2759. He studied the lore of the Rings of Power, used the palantír of Orthanc, and through it was mastered by Sauron while believing he could rival him. By 3019 he called himself Saruman of Many Colours, and his robe seemed to change colour as he moved. He bred Orcs that could bear the sun, armed the Dunlendings, and cut down the forests round Isengard for his furnaces.</p>
    <p>After the War Treebeard let him go from Orthanc. He went to the Shire under the name Sharkey, and was killed by Wormtongue at Bag End on 3 November 3019.</p>`,
    facts: [['Names', 'Curunír (Sindarin), Saruman (Rohirric: “man of skill”), Sharkey'], ['Badge', 'the White Hand'], ['In Isengard', '2759–3019']],
    see: ['isengard', 'voice', 'grima', 'uruk-hai', 'words'], src: 'TT III.10; App. B; The Return of the King VI.8.',
  },
  {
    id: 'grima', cat: 'People', b: 'ig', title: 'Gríma Wormtongue', sub: 'Son of Gálmód',
    note: 'Gríma is Old English for “mask”. It was Wormtongue who threw the palantír out of Orthanc.',
    body: `<p>Théoden’s counsellor and Saruman’s spy, who whispered the King into weakness. When Gandalf healed Théoden on 2 March, Gríma was given the choice of riding to war or leaving; he fled to Isengard and shut himself in Orthanc with his master. During the parley he hurled the heavy globe out of a window, whether at Gandalf or at Saruman no one could say for sure. Months later, at Bag End, he cut Saruman’s throat and was shot dead by hobbit archers.</p>`,
    see: ['voice', 'palantir', 'words'], src: 'TT III.6, III.10, III.11; The Return of the King VI.8.',
  },
  {
    id: 'treebeard', cat: 'People', b: 'ig', title: 'Treebeard', sub: 'Fangorn, the eldest of the Ents',
    note: 'Treebeard stood “at least fourteen foot high”, with brown eyes “shot with a green light”.',
    body: `<p>Gandalf called him the oldest living thing that still walks beneath the Sun. Pippin describes a Man-like, almost Troll-like figure at least fourteen feet tall, with a long grey beard and deep brown eyes shot with a green light. He spoke slowly and disliked anything hasty. He is one of the three eldest Ents left, with Leaflock and Skinbark.</p>
    <p>He took Merry and Pippin in on 29 February, called the Entmoot, and led the march on Isengard. After the battle he kept watch on Orthanc, and in the summer let Saruman go.</p>`,
    facts: [['Height', 'at least 14 ft (4.3 m)'], ['Sindarin name', 'Fangorn, “Tree-beard”'], ['In the game', 'drawn about 6½ times an Orc’s height; really about 3 times']],
    see: ['ents', 'quickbeam', 'beechbone', 'flood'], src: 'TT III.4 “Treebeard”; III.9.',
  },
  {
    id: 'quickbeam', cat: 'People', b: 'ig', title: 'Quickbeam', sub: 'Bregalad, a rowan-Ent',
    note: 'Quickbeam is an old English name for the rowan tree, from Old English cwicbēam, “living tree”.',
    body: `<p>A young and “hasty” Ent: he had made up his mind at the Entmoot before the others had finished speaking, so he was sent to look after Merry and Pippin while it went on. He loved the rowan trees and mourned those the Orcs had cut down. His Sindarin name, Bregalad, means “Quick-tree”.</p>
    <p><b>In nature:</b> the rowan or mountain ash (<i>Sorbus aucuparia</i>) grows fast and lives on poor upland soils; its red berries feed thrushes and waxwings through the winter. In British and Scandinavian folklore a rowan sprig over the door kept witches away.</p>`,
    see: ['ents', 'real-trees'], src: 'TT III.4.',
  },
  {
    id: 'beechbone', cat: 'People', b: 'ig', title: 'Beechbone', sub: 'The Ent who burned at Isengard',
    note: 'Beechbone is the only Ent the book names as killed at Isengard: caught in a spray of liquid fire, he burned like a torch.',
    body: `<p>Merry tells of him in one line: a tall Ent caught in a spray of some liquid fire from Saruman’s shafts, who burned like a torch, a horrible sight. It was this that drove the Ents mad with rage, and then made Treebeard think of water.</p>
    <p><b>In nature:</b> his name was well chosen. Beech has thin, smooth bark, often about a centimetre thick, and is among the most fire-sensitive trees in European forests: even a light ground fire can kill the living layer under the bark. Oaks, with thick, fissured bark, survive fires that kill beeches.</p>`,
    see: ['flood', 'real-trees', 'game-ig'], src: 'TT III.9 “Flotsam and Jetsam”.',
  },
  {
    id: 'merry-pippin', cat: 'People', b: 'ig', title: 'Merry and Pippin', sub: 'Witnesses of the fall of Isengard',
    note: 'When Théoden arrived, Merry and Pippin were lounging on the rubble of the gate, smoking Saruman’s pipe-weed.',
    body: `<p>Taken by Uruk-hai at Parth Galen on 26 February, they escaped into Fangorn on the 29th, met Treebeard, and marched with the Ents. They saw the attack and the flood, and it is through their telling that the book shows the fall of Isengard. On 5 March Théoden’s company found them at the broken gate among the wreckage, at ease with food and pipe-weed (Longbottom Leaf from the Shire) found in Saruman’s stores. Merry greeted the King as its new doorwardens.</p>`,
    see: ['dol-baran', 'treebeard', 'flood'], src: 'TT III.8, III.9.',
  },

  // ---------------------------------------------------------------- peoples and creatures
  {
    id: 'uruk-hai', cat: 'Peoples and creatures', b: 'both', title: 'The Uruk-hai of Isengard', sub: 'Saruman’s fighting Orcs',
    note: 'Saruman’s Uruk-hai bore the White Hand, had an S-rune of white metal on their helms, and did not fear the sun.',
    body: `<p>Large, strong Orcs bred by Saruman, carrying shields with a small white hand on a black field and iron helms with an S-rune of white metal. Aragorn noted that they carried short, broad-bladed swords rather than the usual curved Orc-blades, and bows of yew like those of Men. Unlike most Orcs they could march and fight in daylight. Treebeard suspected that Saruman had blended the races of Orcs and Men, which he called a black evil.</p>`,
    facts: [['Name', 'Black Speech: uruk “orc” + hai “folk”'], ['Badge', 'the White Hand; the S-rune on the helm'], ['Sunlight', 'they could bear it']],
    see: ['saruman', 'dunlendings'], src: 'TT III.1 “The Departure of Boromir”; III.3; III.4.',
  },
  {
    id: 'dunlendings', cat: 'Peoples and creatures', b: 'hd', title: 'The Dunlendings', sub: 'The hill-men of Dunland',
    note: 'The Dunlendings had a grievance five centuries old: they held that the Rohirrim had taken their land.',
    body: `<p>A people of the hills west of the Isen. When Gondor gave the plains of Calenardhon to Eorl and his riders in 2510, the Dunlendings counted it theft, and they had fought the Rohirrim on and off ever since; Wulf’s war against Helm was one round of it. Saruman fed the old grudge with lies, and many fought for him at Helm’s Deep beside the Orcs. After the battle the captured hill-men were made to repair the damage, then sent home on an oath never again to cross the Isen in arms. They had expected to be killed, because Saruman had told them so.</p>`,
    see: ['helm', 'erkenbrand'], src: 'TT III.7, III.8; App. A.',
  },
  {
    id: 'ents', cat: 'Peoples and creatures', b: 'ig', title: 'The Ents', sub: 'Onodrim, the shepherds of the trees',
    note: 'Ent is Old English for “giant”. An Old English poem calls old Roman ruins “enta geweorc”, the work of giants.',
    body: `<p>Tree-herds, as old as any people in Middle-earth, who tend the forests and have come to resemble the trees they guard. They had lost the Entwives long ago and had no young. Slow to rouse, they talked for three days at the Entmoot in Derndingle, from 30 February to the afternoon of 2 March, before they marched. Roused, they were terrible: they broke stone with their hands, and the ring-wall of Isengard cracked under them. Fire was the thing they feared.</p>
    <p><b>The word:</b> Old English <i>ent</i> means giant. The Wanderer speaks of ruins as <i>eald enta geweorc</i>, “the old work of giants”, and the poem Maxims II has <i>orðanc enta geweorc</i>, “the cunning work of giants”, which joins the words behind both Ent and Orthanc in one line.</p>`,
    see: ['treebeard', 'huorns', 'words', 'real-trees'], src: 'TT III.4; III.9.',
  },
  {
    id: 'huorns', cat: 'Peoples and creatures', b: 'both', title: 'The Huorns', sub: 'The walking trees',
    note: 'Tolkien wrote that the walking trees grew from his schoolboy disgust that Birnam Wood, in Macbeth, was only soldiers carrying branches.',
    body: `<p>Trees that had grown Entish, or Ents grown tree-like; Merry was not sure which. Mostly they stood still and watched, but in the dark, roused, they could move fast, and they were dangerous. Some came with the Ents to Isengard. Many more went south in the dark and stood across the mouth of the Deeping-coomb. At dawn the routed Orcs fled into that wood and none came out. The next day a new hill of stones stood there, which men called the Death Down.</p>
    <p><b>Behind it:</b> in a letter of 1955 (to W. H. Auden), Tolkien wrote that the Ents’ part in the story came from his “bitter disappointment and disgust from schooldays” at the shabby use Shakespeare made of Great Birnam Wood coming to Dunsinane hill, which turns out to be soldiers holding cut branches. He wanted the trees really to march to war.</p>`,
    see: ['ents', 'dawn', 'real-trees'], src: 'TT III.8; III.9; The Letters of J. R. R. Tolkien, no. 163.',
  },

  // ---------------------------------------------------------------- things
  {
    id: 'blasting-fire', cat: 'Things', b: 'hd', title: 'The blasting fire', sub: 'Saruman’s “devilry”',
    note: 'Gunpowder in Middle-earth: Tolkien had seen the Somme in 1916, where the first day opened with huge mines.',
    body: `<p>Twice in the night the enemy used something new: a flash, a roar like thunder, and stone flying. It burst the culvert and broke the Deeping Wall, and later the gate was blasted. Aragorn and the Riders took it for some devilry of Saruman’s. Gandalf’s fireworks aside, it is the nearest thing to gunpowder in the story, and it fits Saruman, the wizard of machines and furnaces.</p>
    <p><b>Real breaches:</b> in 1215 King John’s miners dug under the south-east tower of Rochester Castle’s keep and burned the props with the fat of forty pigs; the corner of the tower fell. Gunpowder mines followed: on 1 July 1916, the first day of the Somme, the Lochnagar mine went up with about 27 tonnes of ammonal. Tolkien served on the Somme that summer as a signals officer of the 11th Lancashire Fusiliers.</p>`,
    see: ['deeping-wall', 'real-sieges'], src: 'TT III.7.',
  },
  {
    id: 'palantir', cat: 'Things', b: 'ig', title: 'The palantír of Orthanc', sub: 'One of the seeing-stones',
    note: 'The stone Wormtongue threw was a palantír, a seeing-stone brought from Númenor by Elendil.',
    body: `<p>Elendil brought seven seeing-stones from Númenor; one was kept in Orthanc. Through them their users could see far off and speak with one another. Sauron held the stone of Minas Ithil, and through it he caught Saruman. Pippin looked into the Orthanc-stone at Dol Baran and was questioned by Sauron. Gandalf gave it to Aragorn as Elendil’s heir, and on 6 March, in the Hornburg, Aragorn looked into it and showed himself to Sauron, wrenching the stone to his own will.</p>
    <p>The stones themselves were made in the West, by the Noldor, perhaps by Fëanor himself.</p>`,
    facts: [['Name', 'Quenya: “that which looks far away”'], ['Brought by', 'Elendil, seven stones'], ['Thrown by', 'Gríma Wormtongue, 5 March 3019']],
    see: ['dol-baran', 'voice', 'grima'], src: 'TT III.10, III.11; The Return of the King V.2; UT, “The Palantíri”.',
  },

  // ---------------------------------------------------------------- words
  {
    id: 'words', cat: 'Words and names', b: 'both', title: 'Old words behind the names', sub: 'Tolkien rendered the language of Rohan as Old English',
    note: 'The Rohirrim’s names are Old English: Tolkien translated their tongue into the ancestor of English.',
    body: `<p>Tolkien was a professor of Old English, and he “translated” the language of Rohan into it, so that it would sound to us as old and kin to the Common Speech as Rohirric did to Bilbo’s. Many names are plain Old English words.</p>
    <table class="facts"><tbody>
      <tr><th>Théoden</th><td>þēoden, “lord, king”</td></tr>
      <tr><th>Éomer, Éowyn</th><td>eoh, “war-horse” (Éowyn: horse + joy)</td></tr>
      <tr><th>Edoras</th><td>“the courts”, plural of eodor, “enclosure”</td></tr>
      <tr><th>Meduseld</th><td>“mead-hall”, like Heorot in Beowulf</td></tr>
      <tr><th>Eorlingas</th><td>“Eorl’s people”, the -ing of descent</td></tr>
      <tr><th>Gríma</th><td>“mask, visored helmet”</td></tr>
      <tr><th>Saruman</th><td>searu, “skill, device, treachery” + man</td></tr>
      <tr><th>Orthanc</th><td>orþanc, “cunning, ingenuity”; in Sindarin “Mount Fang”</td></tr>
      <tr><th>Ent</th><td>ent, “giant”</td></tr>
      <tr><th>Isen, Isengard</th><td>īsern, “iron”; geard, “enclosure, yard”</td></tr>
      <tr><th>Quickbeam</th><td>cwicbēam, “living tree”: the rowan</td></tr>
      <tr><th>Rohan</th><td>Sindarin Rochand, “land of horses”; Rohirrim, “horse-lords”</td></tr>
      <tr><th>Aglarond</th><td>Sindarin, “glittering cave”</td></tr>
      <tr><th>Fangorn</th><td>Sindarin, “tree-beard”</td></tr>
      <tr><th>Angrenost</th><td>Sindarin, “iron fortress”: Isengard</td></tr>
      <tr><th>Curunír</th><td>Sindarin, “man of skill”: Saruman</td></tr>
      <tr><th>Uruk-hai</th><td>Black Speech, “Orc-folk”</td></tr>
      <tr><th>Forgoil</th><td>Dunlendish, “Strawheads”</td></tr>
    </tbody></table>`,
    see: ['ents', 'orthanc', 'theoden'], src: 'App. F, “On Translation”; Old English dictionaries (Bosworth–Toller).',
  },

  // ---------------------------------------------------------------- the real world
  {
    id: 'real-sieges', cat: 'The real world', b: 'hd', title: 'Real walls, ladders and dawn charges', sub: 'History behind the night at the Hornburg',
    note: 'The biggest cavalry charge in history came down the Kahlenberg at Vienna in 1683: about 18,000 horsemen.',
    body: `<p><b>Walls across a pass.</b> In 480 BC the Greeks at Thermopylae rebuilt the old Phocian Wall across the narrows and held Xerxes’ army there for days. Helm’s Deep works the same way: a small force behind a wall across a gorge is attacked on a front only as wide as the gorge.</p>
    <p><b>Escalade.</b> Taking a wall by ladders was always costly. Defenders pushed ladders off with forked poles, dropped stones and fire on the climbers, and shot along the foot of the wall from towers. That is why attackers preferred to undermine walls, as at Rochester in 1215, or batter gates, as Saruman’s Orcs did.</p>
    <p><b>The dawn charge.</b> On 12 September 1683 the relief army of Jan III Sobieski came down the wooded Kahlenberg onto the Ottoman army besieging Vienna. About 18,000 horsemen, with the Polish winged hussars at the front, charged together, often called the largest cavalry charge in history, and broke the siege. The charge of the Rohirrim downhill from the Hornburg, with Gandalf on the ridge, is often compared to it, though the Vienna charge came in the late afternoon, not at dawn.</p>`,
    see: ['dawn', 'deeping-wall', 'blasting-fire'], src: 'Herodotus, Histories VII; accounts of the Battle of Vienna, 1683.',
  },
  {
    id: 'real-floods', cat: 'The real world', b: 'ig', title: 'Rivers turned against fortresses', sub: 'Leiden, the Dutch Water Line, Babylon, the Yellow River',
    note: 'In 1574 the Dutch broke their own dikes and sailed a relief fleet over the flooded fields to Leiden.',
    body: `<p><b>Leiden, 1574.</b> Besieged by the Spanish, the Dutch rebels cut the dikes and let the sea onto their own farmland; when the water was deep enough, a fleet of flat-bottomed boats sailed over the fields and relieved the city on 3 October. Leiden still celebrates the day.</p>
    <p><b>The Dutch Water Line, 1672.</b> In the “Disaster Year”, as Louis XIV’s armies overran the Republic, the Dutch flooded a belt of land a few kilometres wide in front of Holland: too deep to wade, too shallow for boats. It stopped the French.</p>
    <p><b>Babylon, 539 BC.</b> Herodotus writes that Cyrus of Persia drew off the Euphrates into a basin until it was low enough for his soldiers to walk in along the river bed under the walls: a river used against a city by taking it away rather than letting it in.</p>
    <p><b>The Yellow River, 1938.</b> To slow the Japanese advance, China’s Nationalist army broke the Yellow River dikes at Huayuankou. The flood did delay the Japanese, at a cost estimated at 400,000 to 900,000 Chinese lives and millions made homeless: the deadliest deliberate flood on record.</p>`,
    see: ['flood', 'real-trees'], src: 'Herodotus, Histories I.191; histories of the Dutch Revolt and the Sino-Japanese War.',
  },
  {
    id: 'real-trees', cat: 'The real world', b: 'ig', title: 'Dams, bark and walking woods', sub: 'The nature behind the Ents',
    note: 'The longest beaver dam known, in Wood Buffalo National Park in Canada, is about 850 m long; it was found on satellite images in 2007.',
    body: `<p><b>Dams.</b> The Ents’ answer to fire was the beaver’s: dam the stream. Beavers build with sticks, stones and mud, and the ponds they make can turn a valley into a wetland. The longest known dam, in Wood Buffalo National Park in northern Alberta, is about 850 m long, more than half the width of Isengard.</p>
    <p><b>Bark against fire.</b> Trees cannot run, so the ones that live with fire wear armour. Giant sequoia bark can be more than half a metre thick; cork oak regrows its spongy bark after it is stripped and survives fires that kill its neighbours. Thin-barked trees such as beech die in fires that oaks shrug off; Beechbone was well named.</p>
    <p><b>Walking woods.</b> Real forests do move, slowly: after the last Ice Age oak spread north into Britain at an average of a few hundred metres a year, carried mostly by jays and other birds that buried acorns. The Huorns crossed in one night ground that an oakwood spreading by acorns would need a century or more to cover.</p>`,
    see: ['beechbone', 'ents', 'huorns', 'quickbeam'], src: 'Parks Canada (Wood Buffalo beaver dam); studies of post-glacial tree migration.',
  },

  // ---------------------------------------------------------------- game and book
  {
    id: 'game-hd', cat: 'Game and book', b: 'hd', title: 'Helm’s Deep: the game and the book', sub: 'What is the book’s and what is invented',
    note: 'The game’s stages follow the book’s night, but the numbers of men, arrows and ladders are the game’s own.',
    body: `<table class="facts"><tbody>
      <tr><th>The march and the Dike</th><td>The book passes quickly over the Dike. The rearguard you cover in stage 1 is mostly invented.</td></tr>
      <tr><th>Ladders and volleys</th><td>The book has ladders thrown down and arrows loosed through the night. The arrow counts, volley timing and resupplies are game mechanics.</td></tr>
      <tr><th>The ram and the sally</th><td>As in the book: rams at the gate, Aragorn and Éomer out through a postern, and Gimli saving Éomer with his first two kills.</td></tr>
      <tr><th>The culvert</th><td>As in the book: Orcs crept in through the culvert, and later the blasting fire burst there and broke the wall.</td></tr>
      <tr><th>Gimli in the Deep</th><td>As in the book, he was cut off when the wall fell and fought on behind it.</td></tr>
      <tr><th>Aragorn above the gate</th><td>As in the book, he bade the enemy go before dawn, and they jeered.</td></tr>
      <tr><th>The Horn and the charge</th><td>As in the book, though there Théoden chose the moment; here you do.</td></tr>
      <tr><th>Gandalf, Erkenbrand, the wood</th><td>As in the book.</td></tr>
      <tr><th>Numbers</th><td>The book gives no exact count of the defenders or the host. The game’s figures (about 950 defenders) are chosen to play well, not taken from the text.</td></tr>
      <tr><th>The film</th><td>The 2002 film’s Elves at Helm’s Deep, Haldir’s death and Aragorn’s fall from the cliff are not in the book, and not in this game.</td></tr>
    </tbody></table>`,
    see: ['dawn', 'gimli-legolas', 'blasting-fire'], src: 'TT III.7.',
  },
  {
    id: 'game-ig', cat: 'Game and book', b: 'ig', title: 'Isengard: the game and the book', sub: 'What is the book’s and what is invented',
    note: 'In the book you never see the Ents’ attack directly: Merry and Pippin tell it afterwards.',
    body: `<table class="facts"><tbody>
      <tr><th>Point of view</th><td>The book tells the attack second-hand, through Merry and Pippin. The game lets you command it.</td></tr>
      <tr><th>Gate and walls</th><td>As in the book, the Ents broke the gates and cracked the walls. The forges and barracks you smash are the game’s simplification of Saruman’s halls and smithies.</td></tr>
      <tr><th>Fire from the shafts</th><td>As in the book. The vents’ timing and the blasts are game mechanics.</td></tr>
      <tr><th>Beechbone</th><td>In the book he burned. In the game you can save him.</td></tr>
      <tr><th>Orthanc</th><td>As in the book, the Ents could not harm it.</td></tr>
      <tr><th>The flood</th><td>The book says the Ents dammed the Isen and turned it into the ring. The boulders, channels, rubble and Orc raiders are the game’s.</td></tr>
      <tr><th>Huorns</th><td>Some Huorns came to Isengard, but most went to Helm’s Deep. The one-time Huorn strike is the game’s.</td></tr>
      <tr><th>The Voice</th><td>The order of speakers follows the book; the speeches are in the game’s own words, though the angry one borrows the book’s images.</td></tr>
      <tr><th>The palantír</th><td>As in the book, it cracked the stair and rolled towards a pool, and Pippin picked it up.</td></tr>
      <tr><th>Scale</th><td>Ents are drawn about six and a half times an Orc’s height (really about three), and Orthanc about six times taller, against the ring, than it would be: 152 m on a ring 1.6 km across.</td></tr>
    </tbody></table>`,
    see: ['flood', 'beechbone', 'voice'], src: 'TT III.9, III.10.',
  },
];

const byId = new Map(ENTRIES.map((e) => [e.id, e]));
const KEY = 'battles-codex-found';
function found() { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } }
function markFound(id) {
  const f = found(); if (f.has(id)) return;
  f.add(id); try { localStorage.setItem(KEY, JSON.stringify([...f])); } catch { /* storage may be blocked */ }
}

// ---------------------------------------------------------------- the reader
let root = null, state = { filter: 'all', current: 'timeline' }, done = null, onKey = null;
const $ = (s, el = document) => el.querySelector(s);
export const codexOpen = () => !!root && !root.hidden;

function build() {
  root = document.getElementById('codex');
  root.innerHTML = `<div class="cx" role="document">
    <header><h2 id="cx-title">Codex</h2>
      <div class="tabs" role="group" aria-label="Show entries for">${['all', 'hd', 'ig'].map((f) => `<button type="button" data-f="${f}">${f === 'all' ? 'All' : BATTLE[f]}</button>`).join('')}</div>
      <button type="button" class="close" aria-label="Close the codex">✕</button>
      <p class="count"></p>
    </header>
    <div class="cx-body"><nav aria-label="Entries"></nav><div class="pane"><label class="pick"><span>Entry</span><select></select></label><article tabindex="-1"></article></div></div>
  </div>`;
  root.addEventListener('click', (e) => {
    const f = e.target.closest('[data-f]'); if (f) { state.filter = f.dataset.f; render(); return; }
    const go = e.target.closest('[data-cx]'); if (go) { show(go.dataset.cx); return; }
    if (e.target.closest('.close') || e.target === root) close();
  });
  $('select', root).addEventListener('change', (e) => show(e.target.value));
}
function visible() { return ENTRIES.filter((e) => state.filter === 'all' || e.b === state.filter || e.b === 'both'); }
function render() {
  const list = visible(), f = found();
  if (!list.some((e) => e.id === state.current)) state.current = list[0].id;
  for (const b of root.querySelectorAll('[data-f]')) b.setAttribute('aria-pressed', String(b.dataset.f === state.filter));
  const groups = CATS.map((c) => [c, list.filter((e) => e.cat === c)]).filter(([, l]) => l.length);
  $('nav', root).innerHTML = groups.map(([c, l]) => `<h3>${esc(c)}</h3>${l.map((e) => `<button type="button" data-cx="${e.id}"${e.id === state.current ? ' aria-current="true"' : ''}><i class="dot${f.has(e.id) ? ' f' : ''}" aria-hidden="true"></i>${esc(e.title)}</button>`).join('')}`).join('');
  $('select', root).innerHTML = groups.map(([c, l]) => `<optgroup label="${esc(c)}">${l.map((e) => `<option value="${e.id}"${e.id === state.current ? ' selected' : ''}>${esc(e.title)}</option>`).join('')}</optgroup>`).join('');
  const n = ENTRIES.filter((e) => f.has(e.id)).length;
  $('.count', root).textContent = `${ENTRIES.length} entries · ${n} come across in play (marked ●). Entries light up when they come up in a battle.`;
  const e = byId.get(state.current);
  const facts = e.facts?.length ? `<table class="facts"><tbody>${e.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : '';
  const see = e.see?.length ? `<p class="see">See also: ${e.see.filter((s) => byId.has(s)).map((s) => `<button type="button" class="lnk" data-cx="${s}">${esc(byId.get(s).title)}</button>`).join(' · ')}</p>` : '';
  $('article', root).innerHTML = `<p class="cat">${esc(e.cat)} · ${esc(BATTLE[e.b])}</p><h1>${esc(e.title)}</h1><p class="sub">${esc(e.sub)}</p>${e.body}${facts}${see}<p class="src">Sources: ${esc(e.src)}</p>`;
  $('article', root).scrollTop = 0;
}
function show(id) { if (!byId.has(id)) return; state.current = id; if (!visible().some((e) => e.id === id)) state.filter = 'all'; render(); $('article', root).focus({ preventScroll: true }); }

/** Open the codex, on an entry if given. Resolves when it is closed. */
export function openCodex({ battle = null, focus = null } = {}) {
  if (!root) build();
  if (battle) state.filter = battle === 'helms-deep' ? 'hd' : battle === 'isengard' ? 'ig' : 'all';
  if (focus && byId.has(focus)) { state.current = focus; if (!visible().some((e) => e.id === focus)) state.filter = 'all'; }
  hideLore();
  render();
  root.hidden = false;
  setTimeout(() => $('article', root).focus({ preventScroll: true }), 30);
  return new Promise((resolve) => {
    done = resolve;
    onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', onKey, true);
  });
}
function close() {
  if (!root || root.hidden) return;
  root.hidden = true;
  removeEventListener('keydown', onKey, true);
  const d = done; done = null; d?.();
}

// ---------------------------------------------------------------- notes during play
let noteTimer = 0, noteOpen = null;
/** A short note at the side of the field. Tapping it opens the entry; the battle waits while the codex is open. */
export function loreNote(id, ms = 11000) {
  const e = byId.get(id); if (!e) return;
  const el = document.getElementById('lore'); if (!el) return;
  markFound(id);
  el.innerHTML = `<span class="k">Codex · tap to read</span><b>${esc(e.title)}</b><span class="t">${esc(e.note)}</span>`;
  const bottom = document.getElementById('bottom');
  const r = bottom?.getBoundingClientRect();
  el.style.bottom = r && r.height ? `${Math.round(innerHeight - r.top + 10)}px` : '';
  el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  noteOpen = id;
  el.onclick = () => { const which = noteOpen; hideLore(); openCodex({ focus: which }); };
  clearTimeout(noteTimer); noteTimer = setTimeout(hideLore, ms);
}
export function hideLore() { const el = document.getElementById('lore'); if (el) el.hidden = true; clearTimeout(noteTimer); noteOpen = null; }

/** Rows for a victory card: what you did beside what the book says. */
export function comparison(rows) {
  return `<table class="facts versus"><thead><tr><th></th><th>This time</th><th>In the book</th></tr></thead><tbody>${rows.map(([k, you, book]) => `<tr><th>${esc(k)}</th><td>${esc(you)}</td><td>${esc(book)}</td></tr>`).join('')}</tbody></table>`;
}
