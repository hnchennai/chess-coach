# The 3D board uses the whole full screen, U6 (product spec)

One slice, one PR. Status: chosen by Suresh, 2026-12-09 ("Fill + more zoom").
Base: origin/main d075218 (U5 merged).

## Why
Suresh, on his phone (923x2000 px, about 412x892 CSS, Greek Myths, full screen, 3D, pinched in): the 3D picture stops about
190 px above Rani's bubble and a grey band is wasted; he wants the board to use the screen as much as possible. Measured:
un-zoomed, the board's near row already spans the full width on an upright phone, so the un-zoomed board cannot get bigger.
The room is used by the picture (the table under the bubble) and by a closer zoom with a slide to reach the side columns.
He also reported that a 3D move dot could not be seen on a dark square.

## Decisions
| ID | Decision | Source |
|---|---|---|
| U6-D1 | 3D move dots and capture rings are green on a pale edge so they show on dark squares | Suresh reported, colour by Claude |
| U6-D2 | Upright full screen, 3D view: the 3D picture runs from under the top line down to the bottom row of buttons (before: it ended where the board's square ends, grid rows 2 and 3; now also row 4, where Rani's bubble is). Rani's bubble lies on top of the picture. No grey band. Replaces FS-D24 for the 3D picture | Suresh, 2026-12-09 |
| U6-D3 | The un-zoomed board stays exactly where it is on screen (same squares at the same pixels, within 1 px), so the bubble never covers a square that it did not cover before; the new room below shows the table and the picture's background. The gesture line stays where it was (under the board's letters), never under the bubble | Decided by Claude, told to Suresh |
| U6-D4 | In the full fit a pinch's closest zoom goes from 0.6 to 0.45. The normal (not full screen) 3D box keeps 0.6. The mouse wheel keeps 0.6 as its closest in every fit (fix round 1) | Suresh (more zoom), numbers by Claude |
| U6-D5 | While two fingers pinch, moving both fingers together slides the picture, so a zoomed-in player can reach the side columns. The slide stops where an edge of the squares comes in to the edge of the picture (upright: the lower edge stops at the lower edge of the board's part of the picture, clear of Rani's bubble), so every square, corners included, can be slid fully into view and tapped, and the board never leaves the picture. When a third finger lifts, the two that stay go on from where they are. At zoom 1 or further out there is no slide (it eases back to nothing). Reset view also brings the slide back, and shows while a slide is on. Reduce motion: as Reset view does (at once). Mouse: no change (the wheel zooms; no slide). No new words anywhere | Decided by Claude, told to Suresh |

Not changed: 2D full screen, sideways phones and wide screens (their layout), the normal 3D box, the bubble's own size rules
and fade.

## New wording
None.

## Acceptance criteria
1. At 412x892, 412x915 and 360x800 upright, full screen, 3D: the 3D picture's lower edge is the bottom button row's upper edge (within 1 px); its upper edge is the top line's lower edge.
2. Same sizes, zoom 1, both sides, view unturned: a1, h1, a8 and h8 are on screen within 1 px of where main (d075218) drew them.
3. Short phones (360x640, 360x568): the same; the bubble covers no square it did not cover on main.
4. The gesture line is where it was on main (within 1 px) at every upright size; sideways unchanged (U5-D11).
5. A tap on a square the bubble does not cover picks that square; a tap on the bubble hides the words, as before; a drag that starts on the bubble does not turn the board.
6. Full fit: a pinch can reach zoom 0.45; the normal box stops at 0.6; the wheel stops at 0.6 in both. Reset view returns to 1.
7. Two-finger slide, with real touches: the picture moves with the fingers at zoom under 1; a tap after a slide picks the square under the finger; the limit holds; Reset view clears the slide and shows while it is on; leaving full screen, or going to 2D and back, leaves no slide in the normal box.
8. Rani's cheer stars, Reset view, "thinking" and a move preview's label are never on a square, a button or words. The stars still go around the board's part of the picture (the old picture's box) on purpose, so as many show as on main, at any angle; zoomed in or slid, around the squares as they show, and fewer may show. Reset view, "thinking" and the preview label do not depend on the picture's old height.
9. No console errors, no new network calls. Every existing suite green. Tests that pinned the old picture height move to the new rule.
