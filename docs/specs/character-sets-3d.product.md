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

## Assumption register
- Krishna (as charioteer) has blue skin and a peacock feather, as in traditional art. Covered by 3D-D3.
- Draupadi holds a lit lamp in both hands, like Sita holds a lotus. Covered by 3D-D3.
