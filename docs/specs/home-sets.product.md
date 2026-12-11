# Shorter Home and a faster set picker, U4 (product spec)

Status: approved by Suresh, 2026-12-06.
Size: M, one slice, one PR.
Builds on: `beginner-flow.product.md` (D41: "Coach and pieces" in Settings and on Home), `board-screens.product.md` (G-D7: Home keeps its cards in order; G-D15: Piece tags switch).
Source: the UX review of 2026-12-03, findings 8 ("Improver and Club Home is very long") and 11 ("Choosing a set is slow and blind").

## Problem (measured at 360 wide)
- Improver and Club Home is about 6,200 px long. The "Coach and pieces" card alone is about 2,000 px and repeats Settings. "Your stage in detail" is about 1,000 px.
- The set picker is one column of 12 sets under 6 headings, about 2,500 px long. Its previews are flat emblems, though the sets are 3D. The Classic preview draws all four pieces black.

## Goal
Home for Improver and Club players is short enough to scan in a few swipes, and a player can pick a set quickly from a picture of what it really looks like.

## Users
Improver and Club players (and Beginners with "Show everything" on) for Home. Every player for the set picker in Settings. Beginner Home does not change.

## Decisions
| ID | Decision | Source |
|---|---|---|
| U4-D1 | On Home the "Coach and pieces" card becomes one row: its title, and under it the current coach and set (for example "Queen Rani · Ramayana"). A tap opens Settings at the "Coach and pieces" section. This replaces the part of D41 and G-D7 that says Home keeps the full card | Suresh, 2026-12-06 |
| U4-D2 | "Your stage in detail" and "The most beginner-friendly ways to learn" are folded on Home: each shows its title (the stage card also its stage number and name) until tapped. The card order does not change (G-D7) | Suresh, 2026-12-06 |
| U4-D3 | The set picker is one grid, two columns, all sets in today's order, no group headings. Each tile shows a small 3D picture of the set, its name, and its group name in small text | Suresh, 2026-12-06 |
| U4-D4 | Settings stays open after a pick. The picked tile is marked | Suresh, 2026-12-06 |
| U4-D5 | A folded card is closed each time Home is opened. Tapping a stage on "The road to Expert" opens the stage card and brings it into view, as today | Decided by Claude, told to Suresh |
| U4-D6 | The fold control is the card's own title row with an arrow that turns; it is a real button that says "expanded" or "collapsed" to a screen reader. No new words | Decided by Claude, told to Suresh |
| U4-D7 | The 3D pictures are made once from the app's own 3D pieces (a white king and knight with a black king behind) and shipped as small image files, so the picker opens fast on old phones and works offline. If a picture cannot load, the tile shows today's emblems | Decided by Claude, told to Suresh |
| U4-D8 | A tile no longer shows the set's one-line note. The picked set's note shows in one line under the grid; every tile keeps its note as tooltip and for screen readers | Suresh, 2026-12-06 |
| U4-D9 | The coach choice (Queen Rani, Coach Gaja) and the Piece tags switch stay as they are in Settings, above the grid | Decided by Claude, told to Suresh |
| U4-D10 | A tile whose group is the same word as its name shows the name only | Suresh, 2026-12-06 |
| U4-D11 | The Settings title and Close button stay in view while Settings scrolls | Suresh, 2026-12-06 |
| U4-D12 | Each time Home opens, the stage card shows the player's own stage | Suresh, 2026-12-06 |
| U7-D1 | The Home row shows the picked set's small 3D picture at its left, before the words. The picture has no words of its own. If its file cannot load, the row is its words alone. This adds to U4-D1 | Suresh asked 2026-12-10; place and size by Claude, told to Suresh |
| U7-D2 | The set picker has three columns where Settings is at its full width (screens 600 px wide or more) and two on a phone. Settings keeps its width. This changes U4-D3 for wide screens | Suresh asked 2026-12-10; three, not four, by Claude, told to Suresh |
| U7-D3 | The set pictures are 480 x 360 (320 x 240 before), so they are sharp on a phone. Together they stay under 300 KB | Suresh asked 2026-12-10; size by Claude, told to Suresh |

## New wording
None. The Home row uses the existing title "Coach and pieces" and the existing coach and set names.

## Scenarios
1. Given Arjun (Club) opens Home on a 360 wide phone, then he sees a row "Coach and pieces" with "Queen Rani · Ramayana" under it, not the long list of sets.
2. Given Arjun taps that row, then Settings opens with "Coach and pieces" at the top of the view, and the keyboard focus is on that heading.
3. Given Meena (Improver) opens Home, then "Your stage in detail" shows only its title and "2. ..." stage name. She taps it and the detail opens; she taps again and it closes.
4. Given Meena taps stage 4 on "The road to Expert", then the stage card opens showing stage 4 and scrolls into view.
5. Given Meena opens the set picker, then she sees all 12 sets in two columns, each with a 3D picture, its name and its group. Her current set is marked.
6. Given Meena taps "Wizard Academy", then that tile is marked, Settings stays open, and the board behind has the new pieces when she closes Settings.
7. Failure: given a picture file fails to load, then the tile shows the flat emblems as today and can still be picked.
8. Failure: given a Beginner without "Show everything", then Home is exactly as before.

## Acceptance criteria
1. At 360 wide, Improver and Club Home is under 3,200 px long with the cards folded (about 6,200 today), and under 3,000 at 412. The cards keep today's order.
2. The Home row is at least 44 px tall, shows the current coach and set, updates when either changes, and opens Settings scrolled to "Coach and pieces" with focus on its heading. Closing Settings returns focus to the row.
3. Both folded cards open and close by tap, Enter and Space; the state is announced; a closed card's content is not reachable by keyboard or screen reader. Each is closed when Home is opened again.
4. A tap on a road stage opens the stage card on that stage and scrolls it into view.
5. The set picker at 360 wide is under 1,500 px long (about 2,500 today): two columns, 12 tiles, no headings, each tile at least 44 px tall with picture, name and group. One tile is marked as picked, by more than colour.
6. Picking a set changes the pieces in 2D and 3D as today, is saved as today, and leaves Settings open with focus on the picked tile.
7. Every set has its own picture; the Classic picture shows white and black pieces correctly. All pictures together add less than 300 KB to the app. The picker works offline.
8. Light and dark; 360, 412 and 1280 wide; reduce motion (the fold has no animation then). No console errors. No new network calls. Beginner Home unchanged.
9. U7-D1: the Home row has one picture, the picked set's, left of the words, 4:3 and 48 to 72 px wide. The row keeps its words, stays one row at least 44 px tall, and is still read as "Coach and pieces" with the coach and set. A pick changes the picture at once. A picture that cannot load is left out.
10. U7-D2, U7-D3: the picker has three columns at 1280 wide and two at 360 and 412; no name or group is cut. Every picture file is 480 x 360, and all together are under 300 KB.

## Out of scope
Changing the card order or the cards' content. The coach choice. Wording drift in the set notes (U5). Home for Beginners.

## Assumption register
- The stage card's folded line reuses its existing heading ("2. Name"). Told to Suresh.
- The pictures are made by a script from the app's own models and committed as files; this adds no library and no network use. Told to Suresh.
- On wide screens Home gets the same row and folded cards. Told to Suresh.
- The gear opens Settings at the top. Told to Suresh.
