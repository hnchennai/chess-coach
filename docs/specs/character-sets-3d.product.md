# 3D character sets (product spec)

## Problem and goal
Only Ramayana and Royal Ivory show character figures in the 3D view. The other themed sets show standard 3D pieces with a glyph plaque. Goal: give each themed set its own 3D characters, one set per slice, built the same way as Ramayana (original stylised figures from simple shapes in code, no model files, works offline).

## Users
Every player who picks a themed set and turns on the 3D view (Android app and web).

## Slice M3D: Mahabharata
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change):

| Piece | White (Pandavas) | Black (Kauravas) |
|---|---|---|
| King | Yudhishthira, royal umbrella (chhatra) | Duryodhana, crown and mace |
| Queen | Draupadi, holding a lamp (diya) | Gandhari, blindfolded |
| Rook | Krishna's chariot: Krishna driving, two horses, Hanuman flag | Hastinapura, a palace with domes |
| Bishop | Arjuna, drawn bow | Karna, gold armour and earrings, sun disc |
| Knight | Bhima, broad, with mace | Ashwatthama, gem on the forehead |
| Pawn | Pandava warrior, round shield | Kaurava warrior, spear |

## Scenarios
1. Given the Mahabharata set and the 3D view, when the board loads, then all 32 pieces are character figures on low pedestals with the glyph plaque, like Ramayana.
2. Given the Mahabharata set, when the player switches 2D and 3D, then the 2D board is unchanged.
3. Given a low-end phone width (360 px), when the 3D board loads with Mahabharata, then it loads and plays like Ramayana does (no extra wait a player would notice, no console errors).
4. Given any other set (Classic, Greek, Heroes and so on), when the 3D view loads, then it looks exactly as before.
5. Given the theme list, when the player reads the Mahabharata row, then the note says: "Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view."

## Acceptance criteria
1. `Rama3D.has('mahabharata')` is true; every one of the 12 colour and role pairs builds a figure (no fallback to standard pieces).
2. Each figure stands about 1 unit tall facing the player, fits on the pedestal, and the white and black figures for the same role are clearly different at a glance.
3. The heaviest Mahabharata figure has no more triangles than the heaviest Ramayana figure (Ravana) plus 20%, and the full Mahabharata set has no more triangles than the full Ramayana set plus 20%.
4. Tags, plaques, captures, highlights, board turning and flip work as for Ramayana.
5. Other sets render the same as before (Ramayana, Royal Ivory and the standard-piece sets).
6. The set note wording in scenario 5, letter for letter.
7. No model files, no network requests, no new dependencies.

## Slice P3D: Panchatantra
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change). Real animal shapes in tall, natural poses that read well on a board (3D-D7). Natural animal colours, with a side trim: green for the forest side, brown-orange for the river side, as a collar or a band at the base (3D-D8).

| Piece | White (Forest friends) | Black (River rascals) |
|---|---|---|
| King | Lion king, seated upright like a temple lion, full mane, small crown | Jackal, seated upright, pointed ears, bushy tail |
| Queen | Peacock, fan tail raised and spread | Snake, a cobra coiled with its hood raised |
| Rook | Banyan tree: thick trunk, hanging roots, wide canopy | Dark cave: a rock mound with a dark opening |
| Bishop | Wise owl, perched, large round eyes | Crow, perched, black with a thick beak |
| Knight | Monkey, sitting up, long curled tail | Crocodile, head and jaws raised, tail curled round the base |
| Pawn | Hare, sitting up, long ears | Mouse, sitting up on its hind legs |

Scenarios and acceptance criteria: as for M3D, with "Panchatantra" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Panchatantra: the note says "Forest friends against river rascals. Full 3D characters in 3D view." (3D-D9)
- Acceptance criterion 2: each animal is about 1 unit tall in its pose (the cave and the crocodile may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance.
- Acceptance criterion 3, the triangle budget: the same limits as M3D (heaviest figure no more than Ravana + 20%; full set no more than the Ramayana set + 20%).
- Acceptance criterion 5 also covers Mahabharata: it renders the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D10).

## Slice G3D: Greek Myths
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change). Painted statues: skin tones and coloured robes like the Indian sets; the Olympians in white, blue and gold, the underworld side in dark purple and bronze (3D-D12).

| Piece | White (Olympians) | Black (Underworld) |
|---|---|---|
| King | Zeus, bearded, white and blue robe, gold thunderbolt raised | Hades, dark beard, dark robe, dark crown, bident |
| Queen | Athena, crested helmet, round shield and spear | Medusa, green snakes for hair, calm stern face, dark robe (3D-D14) |
| Rook | Parthenon: a temple on steps, columns, a triangular roof front | Labyrinth: a squat stone block or round tower with maze walls and a dark entrance |
| Bishop | Apollo, young, laurel wreath, holding a gold lyre | Cerberus, a three-headed dog seated upright |
| Knight | Pegasus, a white winged horse rearing, wings raised | Minotaur, a bull head with horns on a strong man's body, double axe |
| Pawn | Hoplite, crested helmet, round shield and spear | Shade, a pale violet hooded ghost with a wispy base instead of feet (3D-D13) |

Scenarios and acceptance criteria: as for M3D, with "Greek Myths" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Greek Myths: the note says "Olympians against the underworld and its monsters. Full 3D characters in 3D view." (3D-D15)
- Acceptance criterion 2: each figure is about 1 unit tall (the Labyrinth may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers Mahabharata and Panchatantra: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D16).

## Slice N3D: Norse Sagas
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change). Painted statues as for Greek: skin tones and coloured clothes; Asgard in steel blue, grey and gold, the giants' side in icy blue, with fire orange for Surtr (3D-D18). No horned helmets on the Asgard side; horns only on the giants' side (3D-D19).

| Piece | White (Asgard) | Black (Jotunheim) |
|---|---|---|
| King | Odin, grey beard, an eye patch, cloak, the spear Gungnir, a raven on his shoulder | Surtr, a fire giant: dark skin with glowing orange cracks, a flaming sword |
| Queen | Freyja, long fair braids, a gold necklace, cloak | Hel, one half of her face and robe pale, the other half dark blue-grey, a calm face, no bones (3D-D20) |
| Rook | Longship: dragon-head prow, round shields along the side, a striped square sail | Utgard: an ice fortress with pointed icy towers |
| Bishop | Thor, red beard, winged helmet, hammer raised | Loki, slim with a sly smile, cloak, a snake round his shoulders; no horned helmet |
| Knight | Sleipnir, a grey horse with eight legs, standing, legs in pairs so all eight read (3D-D21) | Fenrir, a huge wolf, seated upright, a broken chain on its collar |
| Pawn | Viking, round iron helmet with a nose guard, round shield and axe | Frost giant, icy blue skin, horned helmet, an ice club |

Scenarios and acceptance criteria: as for M3D, with "Norse Sagas" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Norse Sagas: the note says "Asgard against the giants of Jotunheim. Full 3D characters in 3D view." (3D-D22)
- Acceptance criterion 2: each figure is about 1 unit tall (the Longship and Utgard may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers Mahabharata, Panchatantra and Greek Myths: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D23).

## Slice E3D: Ancient Egypt
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change). Painted statues as for Greek and Norse: skin tones, white linen, gold and turquoise for the Pharaoh's court; dark teal, black and gold for the chaos side (3D-D25). The gods have human bodies with animal heads, as in temple art (3D-D26).

| Piece | White (Pharaoh's court) | Black (Forces of chaos) |
|---|---|---|
| King | Pharaoh, striped gold and blue headcloth (nemes), false beard, crook and flail crossed on the chest | Set, a human body with the Set-animal head (long curved snout, tall square-topped ears), dark kilt, a was sceptre |
| Queen | Isis, white dress, throne-shaped headdress, coloured wings spread at her sides | Serket, a woman in a dress with a scorpion on top of her head (3D-D27) |
| Rook | Pyramid: a smooth pyramid with a gold cap on a low base | Sphinx: a lying lion body with a pharaoh's head in a headcloth |
| Bishop | Thoth, ibis head, white kilt, holding an ankh and a reed pen | Apep, a great serpent coiled with its head raised, dark with gold markings |
| Knight | Horus, falcon head, the double crown, a was sceptre | Anubis, black jackal head, gold collar, a was sceptre |
| Pawn | Scarab guard, striped headcloth, a shield with a scarab on it, spear | Mummy, upright in pale bandages, arms crossed over the chest, calm (3D-D28) |

Scenarios and acceptance criteria: as for M3D, with "Ancient Egypt" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Ancient Egypt: the note says "The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view." (3D-D29)
- Acceptance criterion 2: each figure is about 1 unit tall (the Sphinx may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers Mahabharata, Panchatantra, Greek Myths and Norse Sagas: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D30).

## Slice C3D: Chola Empire
Cast (from the set data in `src/js/themes.js`; names and 2D glyphs do not change). Painted like the Mahabharata set: skin tones, silk and gold; the Cholas in saffron, red and gold, the Chalukyas in teal and silver-green (3D-D32). The Chola tiger is on Chola shields and flags, the Chalukya boar (varaha) on Chalukya ones (3D-D35).

| Piece | White (Cholas) | Black (Chalukyas) |
|---|---|---|
| King | Raja Raja Chola, tall kireedam crown, gold jewellery, silk veshti, a sword | Chalukya king, crown, teal silk, a sword, a boar banner |
| Queen | Kundavai, silk saree, jasmine in her hair, holding a lit brass kuthu vilakku (standing lamp) | Chalukya queen, teal saree, a large jewelled necklace and crown |
| Rook | Thanjavur temple: the vimana, a tall stepped pyramid tower with a round dome on top (3D-D33) | Kalyani fort: stone walls with round bastions, a gate and a boar flag |
| Bishop | Royal scholar, white veshti and shoulder cloth, sacred ash marks, holding a palm-leaf manuscript | Minister, turban and teal robe, holding a scroll and a writing stylus |
| Knight | War elephant with a mahout riding it, decorated cloth, a tiger flag (3D-D34) | Cavalry: a horse with a Chalukya horseman holding a lance (3D-D34) |
| Pawn | Chola soldier, turban, tiger shield, spear | Chalukya soldier, helmet, boar shield, sword |

Scenarios and acceptance criteria: as for M3D, with "Chola Empire" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Chola Empire: the note says "Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view." (3D-D36)
- Acceptance criterion 2: each figure is about 1 unit tall (the knights and the fort may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers every earlier figure set: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D37).

## Slice W3D: Wizard Academy
Cast (from the set data in `src/js/avatar.js` and `src/js/themes.js`; names and 2D glyphs do not change). An original set: no likeness to any book, film, TV or game wizard. Painted statues as for the other sets, with the set colours as accents (3D-D40). The sides differ by shape, not only colour: the Academy in light robes and tall pointed hats with gold stars, the Shadow side in dark hooded cloaks with a violet glow (3D-D41).

| Piece | White (Academy) | Black (Shadow) |
|---|---|---|
| King | Archmage, long white beard, tall pointed hat with gold stars, staff topped with a glowing crystal | Shadow mage, tall dark hooded cloak, face in shadow with violet eyes, crooked staff with a violet orb |
| Queen | Seer, flowing light robe, pointed hat, holding a glowing crystal orb in both hands | Dark seer, dark hooded cloak, holding a dark orb with a violet glow |
| Rook | Spire: a tall round wizard tower with a pointed roof, small windows and a gold star on top | Black spire: a dark crooked tower with spikes and violet-lit windows |
| Bishop | Alchemist, pointed hat, apron, holding up a bubbling potion flask | Hexer, hooded, holding a dark flask with violet smoke |
| Knight | Griffin rider: a young mage riding a griffin (eagle head and wings, lion body), wings raised | Night flyer: a hooded rider on a giant bat, wings raised (3D-D42) |
| Pawn | Apprentice, young student in a small pointed hat, a wand with a star spark | Acolyte, small hooded figure with a face and hands, a wand with a violet spark |

Scenarios and acceptance criteria: as for M3D, with "Wizard Academy" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Wizard Academy: the note says "An original academy of spellcasters. Full 3D characters in 3D view." (3D-D43)
- Acceptance criterion 2: each figure is about 1 unit tall (the knights may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance by shape, not only colour.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers every earlier figure set: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D44).

## Slice D3D: Dragon Kingdoms
Cast (from the set data in `src/js/avatar.js` and `src/js/themes.js`; names and 2D glyphs do not change). An original set: no likeness to any book, film, TV or game dragon or kingdom. Painted statues as for the other sets (3D-D40). The kingdoms differ by shape: the white kingdom in green and gold with bright steel, rounded armour and capes; the black kingdom in dark iron with ember orange and spiky, angular armour (3D-D48).

| Piece | White (Green kingdom) | Black (Iron kingdom) |
|---|---|---|
| King | High King, rounded crown, green cape, bright steel armour, a sword held point down | Iron King, spiked iron crown, dark iron armour with ember-orange trim, a jagged sword |
| Queen | Flame queen, long green gown and crown, a gold flame in her open palm (3D-D49) | Ember queen, dark gown and spiked crown, an orange ember in her open palm (3D-D49) |
| Rook | Keep: a stone castle tower with round turrets, green banners | Dark keep: a dark iron-and-stone tower with spikes and ember-lit windows |
| Bishop | Champion, a knight in rounded steel armour with a plumed helm and two crossed swords | Blackblade, a knight in spiky dark armour with a horned helm and two dark swords |
| Knight | Dragon: four legs and wings, rearing with wings raised, green with a gold belly, proud, no rider (3D-D46, 3D-D47) | Wyvern: two legs with wings for arms, rearing, dark with ember-orange wing webs, proud, no rider (3D-D46, 3D-D47) |
| Pawn | Shieldbearer, round steel helmet, a big green shield with a gold emblem, short spear | Raider, spiky dark helmet, a jagged dark shield, short axe |

Scenarios and acceptance criteria: as for M3D, with "Dragon Kingdoms" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Dragon Kingdoms: the note says "An original medieval fantasy war. Full 3D characters in 3D view." (3D-D50)
- Acceptance criterion 2: each figure is about 1 unit tall (the knights may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance by shape, not only colour.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers every earlier figure set: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D51).

## Slice H3D: Hero League
Cast (from the set data in `src/js/avatar.js` and `src/js/themes.js`; names and 2D glyphs do not change). An original set: no likeness to any Marvel, DC or other comic, film, TV or game character, emblem or costume (3D-D53). Painted statues as for the other sets (3D-D40), in the caped comic-hero look: bold capes, masks and chest emblems in bright painted colours, with simple original emblems such as stars and bolts (3D-D53). The sides differ by shape: the League in blue, red and gold with rounded shapes and open poses; the villains in purple, green and black with pointed collars, spikes and hunched poses (3D-D54).

| Piece | White (the League) | Black (the villains) |
|---|---|---|
| King | Captain Core, blue suit, red cape, a gold star in a ring on the chest, fists on hips | Overlord, purple armour with a high pointed collar and long black cape, a green emblem, a spiked helm, arms folded |
| Queen | Comet, a heroine in a flowing cape with a comet emblem, one arm raised holding a gold comet | Eclipse, a dark caped villainess with a crescent emblem, holding a dark orb ringed in green |
| Rook | Headquarters: a rounded tower with a big star emblem and an antenna on top, blue and white | Lair: a dark angular fortress with spikes and green-lit windows, purple and black |
| Bishop | Volt, a hero in blue and gold with a zigzag bolt across the chest, raising a gold bolt | Static, a villain in black and green with spiky hair and a jagged green bolt |
| Knight | Rocket: a hero mid-launch on a jet pack, fist forward, with flame trails (3D-D55) | Blaster: a villain mid-launch on rocket boots, a glowing green gauntlet, with flame trails (3D-D55) |
| Pawn | Rookie, a young sidekick with an eye mask and a short cape (3D-D56) | Henchman, a goon in a plain jumpsuit and a visor helmet (3D-D56) |

Scenarios and acceptance criteria: as for M3D, with "Hero League" in place of "Mahabharata", and:
- Scenario 5 and acceptance criterion 6 for Hero League: the note says "An original team of superheroes. Full 3D characters in 3D view." (3D-D57)
- Acceptance criterion 2: each figure is about 1 unit tall (the knights may be lower and wider, but no lower than the pawns), and the white and black figures for the same role are clearly different at a glance by shape, not only colour.
- Acceptance criterion 3, the triangle budget: the same limits as M3D.
- Acceptance criterion 5 also covers every earlier figure set: they render the same as before.
- Suresh approves a screenshot sheet of all 12 figures before the PR opens (3D-D58).

## Out of scope
Other sets (later slices, one per PR). Changes to the 2D glyphs, names or colours. Animations.

## Decisions
| ID | Decision | Source |
|---|---|---|
| 3D-D1 | One set per PR. Order: Mahabharata, Panchatantra, then Greek, Norse, Egypt, Chola, then the Fantasy sets | Confirmed by Suresh, 2026-11-30 |
| 3D-D2 | White rook: Krishna drives the chariot, two horses, Hanuman flag on top | Confirmed by Suresh, 2026-11-30 |
| 3D-D3 | Traditional look for every figure, as in the cast table. Original shapes only, no likeness to any film, TV or game character | Confirmed by Suresh, 2026-11-30 |
| 3D-D4 | Suresh approves a screenshot sheet of all 12 figures before the PR opens | Confirmed by Suresh, 2026-11-30 |
| 3D-D5 | Mahabharata note: "Pandavas against Kauravas at Kurukshetra. Full 3D characters in 3D view." | Confirmed by Suresh, 2026-11-30 |
| 3D-D6 | Mahabharata screenshot sheet approved as shown, with three calls: Yudhishthira holds the chhatra himself; the Kaurava warrior's helmet shares its shape with Indrajit's; Bhima and Duryodhana both carry a mace, told apart by pose, build and crown | Confirmed by Suresh, 2026-12-01 |
| 3D-D7 | Panchatantra: real animal shapes in tall, natural poses (lion seated like a temple statue, peacock fan raised, cobra hood up, owl perched); the lion king wears a small crown. Not upright storybook animals | Confirmed by Suresh, 2026-12-01 |
| 3D-D8 | Panchatantra colours: natural animal colours, with a green trim for the forest side and a brown-orange trim for the river side | Confirmed by Suresh, 2026-12-01 |
| 3D-D9 | Panchatantra note: "Forest friends against river rascals. Full 3D characters in 3D view." | Confirmed by Suresh, 2026-12-01 |
| 3D-D10 | Suresh approves a Panchatantra screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D11 | Panchatantra screenshot sheet approved as shown, with six calls: the side trim is a ring on each pedestal (forest #4f8f1f, river #e08a3a), no collars; the monkey is a grey langur holding a jamun; the crow is an Indian house crow on a river stone, the owl sits on a stump; the mouse holds a grain, tail round the base; the cave is about pawn height; the banyan has no front | Confirmed by Suresh, 2026-12-01 |
| 3D-D12 | Greek Myths: painted statues, skin tones and coloured robes; Olympians in white, blue and gold, the underworld side in dark purple and bronze | Confirmed by Suresh, 2026-12-01 |
| 3D-D13 | Greek Shade (black pawn): a pale violet hooded ghost, solid, with a wispy base instead of feet | Confirmed by Suresh, 2026-12-01 |
| 3D-D14 | Greek Medusa (black queen): green snakes for hair, a calm stern face, human body in a dark robe; no snake tail | Confirmed by Suresh, 2026-12-01 |
| 3D-D15 | Greek Myths note: "Olympians against the underworld and its monsters. Full 3D characters in 3D view." (replaces the Titans wording, since no Titans are in the cast) | Confirmed by Suresh, 2026-12-01 |
| 3D-D16 | Suresh approves a Greek Myths screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D17 | Greek Myths screenshot sheet approved as shown, with its calls: Zeus with grey hair and a gold oak wreath; Athena with her helmet pushed up and a plain blue and gold shield at her side; the Hoplite with a cheek-guard helmet, a big white shield held in front and gold greaves; Pegasus three-quarter turned with white wings; Hades with pale skin and a violet gem on his crown; Medusa with an ordinary skin tone; the Labyrinth a round maze tower with bronze bull horns; Cerberus with orange eyes and spiked collars; the Minotaur with a nose ring, purple kilt and the axe at head height; the Shade with glowing eyes and wisp sleeves, no hands | Confirmed by Suresh, 2026-12-01 |
| 3D-D18 | Norse Sagas: painted statues as for Greek; Asgard in steel blue, grey and gold, the giants' side in icy blue, fire orange for Surtr | Confirmed by Suresh, 2026-12-01 |
| 3D-D19 | Norse helmets: no horns on the Asgard side (round iron helmet with nose guard for the Viking, winged helmet for Thor); horns only on the giants' side | Confirmed by Suresh, 2026-12-01 |
| 3D-D20 | Norse Hel: half pale, half dark blue-grey face and robe, calm, no bones | Confirmed by Suresh, 2026-12-01 |
| 3D-D21 | Norse Sleipnir: eight legs, standing, in pairs so all eight read | Confirmed by Suresh, 2026-12-01 |
| 3D-D22 | Norse Sagas note: "Asgard against the giants of Jotunheim. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-01 |
| 3D-D23 | Suresh approves a Norse Sagas screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D24 | Norse Sagas screenshot sheet approved as shown, with its calls: Odin with a gold circlet, left eye patch and raven on the left shoulder; Freyja in a steel blue apron dress with gold brooches and a grey feather-collar cloak; the Longship with a blue and white sail, blue and yellow shields and a gold dragon head; Thor in a steel blue tunic with iron gloves, white helmet wings, no cloak; Sleipnir dark-maned with a blue band; Surtr with flame hair and beard and a dark iron crown; Hel pale on her right, dark on her left, with an icy gem; Loki with auburn hair, a pointed beard and a green snake; Fenrir dark grey with icy eyes and a burst chain; the Frost giant with a white beard, iron helmet with pale horns and an ice club; Utgard with five ice towers over a dark gate | Confirmed by Suresh, 2026-12-01 |
| 3D-D25 | Ancient Egypt: painted statues as for Greek and Norse; the Pharaoh's court in skin tones, white linen, gold and turquoise; the chaos side in dark teal, black and gold | Confirmed by Suresh, 2026-12-01 |
| 3D-D26 | Egypt gods (Thoth, Horus, Set, Anubis): human bodies with animal heads, as in temple art | Confirmed by Suresh, 2026-12-01 |
| 3D-D27 | Egypt Serket: a woman in a dress with a scorpion on top of her head; no scorpion body | Confirmed by Suresh, 2026-12-01 |
| 3D-D28 | Egypt Mummy: upright, arms crossed over the chest, calm; not the arms-forward pose | Confirmed by Suresh, 2026-12-01 |
| 3D-D29 | Ancient Egypt note: "The Pharaoh’s court against the forces of chaos. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-02 |
| 3D-D30 | Suresh approves an Ancient Egypt screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D31 | Ancient Egypt screenshot sheet approved as shown, with its calls: a steep Pyramid with a dark doorway and a turquoise band; Thoth with a white ibis head and blue wig; Horus with a brown falcon head, gold sceptre and ankh; Set with a red head and flat-topped red ears, his curved snout shaped like Thoth's beak; Anubis with a black head and gold-lined ears; Isis with spread feathered wings and a blue and gold throne headdress; the Pharaoh with crook and flail crossed; the Scarab guard with a striped headcloth and tall pale scarab shield; Serket in teal with an ankh and a gold scorpion; a dark stone Sphinx with a gold and teal headcloth; Apep black with gold and teal rings, no hood; the Mummy with closed eyes and a gold scarab charm; deep brown skin on the chaos side, reddish-brown men and a lighter Isis at court | Confirmed by Suresh, 2026-12-02 |
| 3D-D32 | Chola Empire: painted like the Mahabharata set; Cholas in saffron, red and gold, Chalukyas in teal and silver-green | Confirmed by Suresh, 2026-12-02 |
| 3D-D33 | Chola rook: the Thanjavur vimana (the main tower with its round dome), not a gopuram | Confirmed by Suresh, 2026-12-02 |
| 3D-D34 | Chola knights with riders: a mahout on the war elephant, a horseman on the Chalukya horse | Confirmed by Suresh, 2026-12-02 |
| 3D-D35 | Chola emblems: a tiger on Chola shields and flags, a boar (varaha) on Chalukya ones | Confirmed by Suresh, 2026-12-02 |
| 3D-D36 | Chola Empire note: "Raja Raja Chola’s Cholas against the Chalukyas. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-02 |
| 3D-D37 | Suresh approves a Chola Empire screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D38 | Chola Empire screenshot sheet approved as shown, with its calls: Raja Raja Chola with a tall gold kireedam, bare chest, saffron veshti and raised sword; Kundavai in a red saree with jasmine and a five-wick lamp standing at her side; a ten-tier sandstone vimana with a round dome and gold corner pots; the scholar with ash lines and a manuscript in both hands; a grey war elephant with red and saffron cloth and a mahout holding the tiger flag; the Chola soldier with a red turban and tiger shield; the Chalukya king with an emerald crown and boar banner; the queen with emerald strands and a braid; the Kalyani fort with square battlements as shown; the minister with a pale turban, scroll and stylus; the cavalry rider in teal with a pointed helmet and pennant lance; the Chalukya soldier with a pointed helmet and boar shield; riders turned to face the player | Confirmed by Suresh, 2026-12-02 |
| 3D-D39 | Fantasy sets, one per PR, in list order: Wizard Academy, Dragon Kingdoms, Hero League | Confirmed by Suresh, 2026-12-02 |
| 3D-D40 | Fantasy sets: painted statues like every other set, with the set colours as accents | Confirmed by Suresh, 2026-12-02 |
| 3D-D41 | Wizard Academy sides differ by shape: light robes and tall pointed hats with gold stars against dark hooded cloaks with a violet glow | Confirmed by Suresh, 2026-12-02 |
| 3D-D42 | Wizard Academy Night flyer: a hooded rider on a giant bat | Confirmed by Suresh, 2026-12-02 |
| 3D-D43 | Wizard Academy note: "An original academy of spellcasters. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-02 |
| 3D-D44 | Suresh approves a Wizard Academy screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D45 | Wizard Academy screenshot sheet approved as shown, with its calls: violet hats with gold bands, gold stars and bent tips (most stars on the Archmage); ice-blue crystal and orb; the Alchemist with a leather apron and green potion; the Spire with a side turret; a white-headed griffin with pale gold wings; the Apprentice with a violet book; the Shadow mage with a dark hood and violet eye slits; the Dark seer, Hexer and Acolyte sharing one hooded shape, told apart by what they hold and the plaque; the Black spire leaning with spikes; the Night flyer bat on a rock with no fangs; friendly faces on both sides | Confirmed by Suresh, 2026-12-02 |
| 3D-D46 | Dragon Kingdoms knights: the Dragon and the Wyvern on their own, no riders | Confirmed by Suresh, 2026-12-02 |
| 3D-D47 | Dragon Kingdoms dragons look proud, not scary: noble heads, small horns, no teeth on show | Confirmed by Suresh, 2026-12-02 |
| 3D-D48 | Dragon Kingdoms sides differ by shape: green and gold, bright steel, rounded armour and capes against dark iron with ember orange and spiky, angular armour | Confirmed by Suresh, 2026-12-02 |
| 3D-D49 | Dragon Kingdoms queens are fire sorceresses in gowns and crowns, each with a flame in an open palm (gold for white, orange ember for black) | Confirmed by Suresh, 2026-12-02 |
| 3D-D50 | Dragon Kingdoms note: "An original medieval fantasy war. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-02 |
| 3D-D51 | Suresh approves a Dragon Kingdoms screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D52 | Dragon Kingdoms screenshot sheet approved as shown, with its calls: the High King with a gold crown over a green cap, short beard and sword planted point down; the Flame queen with auburn hair and the flame on her left palm; a pale round Keep with green cone turrets and banners; the Champion with a plumed silver helm and swords crossed points up; a light green Dragon with a gold belly and ivory horns; the Shieldbearer with a brimmed helmet and green kite shield with a gold crown; the Iron King with a spiked crown and raised jagged sword; the Ember queen with a spiked collar and a stone-shaped ember; a square spiked Dark keep with orange slit windows; Blackblade with pale horns and two swords in a V; a dark Wyvern with orange wings and a spiked tail; the Raider with a small-spiked helmet, jagged shield and axe; friendly faces on both sides | Confirmed by Suresh, 2026-12-02 |
| 3D-D53 | Hero League look: caped comic heroes with bold capes, masks and chest emblems in bright painted colours; original costumes and simple emblems such as stars and bolts; no likeness to any Marvel, DC or other comic character | Confirmed by Suresh, 2026-12-02 |
| 3D-D54 | Hero League sides differ by shape: blue, red and gold with rounded shapes and open poses against purple, green and black with pointed collars, spikes and hunched poses | Confirmed by Suresh, 2026-12-02 |
| 3D-D55 | Hero League knights: Rocket and Blaster are people mid-launch on a jet pack or rocket boots with flame trails, not vehicles | Confirmed by Suresh, 2026-12-02 |
| 3D-D56 | Hero League pawns: Rookie is a young sidekick with an eye mask and a short cape; Henchman is a goon in a plain jumpsuit and a visor helmet | Confirmed by Suresh, 2026-12-02 |
| 3D-D57 | Hero League note: "An original team of superheroes. Full 3D characters in 3D view." (today's note plus the 3D line, as for the other sets) | Confirmed by Suresh, 2026-12-03 |
| 3D-D58 | Suresh approves a Hero League screenshot sheet of all 12 figures before the PR opens | Carried over from 3D-D4 |
| 3D-D59 | Hero League screenshot sheet approved as shown, with its calls: Captain Core in a blue suit with a red cape, gold boots and gloves, no belt, and a gold star in a gold ring; Comet in red with a gold cape and blue mask, a gold comet held up; Headquarters a white round tower with blue bands and dome, a gold star and a short antenna; Volt in blue and gold with a zigzag chest stripe and a raised gold bolt; Rocket with a red flight cap and goggles, one round gold jet pack and flame trails to a cloud; Rookie in sky blue with a short red cape and gold eye mask, cheering; Overlord in purple armour with a tall pointed collar, black cape, green emblem, spiked helm and folded arms; Eclipse in dark purple with a green crescent and a dark orb ringed in green; the Lair a black and purple fortress with spikes, green slit windows and a pointed roof; Static in black and green with spiky green hair and a jagged green bolt; Blaster flying hunched and side-on with a spiky crest, rocket boots and a green gauntlet, no gun shapes; Henchman in a plain purple-grey jumpsuit with a round helmet and its green visor raised; friendly faces on both sides | Confirmed by Suresh, 2026-12-03 |

## Assumption register
- Krishna (as charioteer) has blue skin and a peacock feather, as in traditional art. Covered by 3D-D3.
- Draupadi holds a lit lamp in both hands, like Sita holds a lotus. Covered by 3D-D3.
