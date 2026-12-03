# Full screen board, FS (product spec)

Size: L, two slices. Status: approved by Suresh, 2026-12-03.
Builds on: `board-screens.product.md` (G-D3 the Close bar, G-D24 the gear, G-D13 tags, G-D33 the default view), `flow-rework.product.md` (F1: nothing sits over the board, end cards under it), `ads.product.md` (A-D3: no banner during an activity).

## Problem
- On a phone the 3D board is small. At 360 wide the board is about 27 percent of the screen (the flat board is 45 percent), with empty bands above and below it, far squares 34 by 26 px and tags 14 to 19 px.
- A taller box alone does not make the 3D board bigger: the camera is fitted to the width.
- In 3D a tap that slides a little turns the board instead of picking the piece. There is no way to put the view back, and nothing says the board can be turned or zoomed.
- The 3D board ignores the phone's reduce motion setting.

## Goal
- One tap gives the board the whole app window, in the flat and the 3D view, with only what the player needs to keep playing.
- The 3D board is clearly bigger in full screen on a phone, and easier to play by touch everywhere.

## Users
Every player, on phone, tablet and desktop. Most of all children playing a themed set in 3D on a phone.

## Slices
| Slice | What | Size |
|---|---|---|
| FS1 | The Full screen button, the full screen layout for both views and every activity, leaving it | M |
| FS2 | 3D comfort: the full screen camera fit, Reset view, easier taps, the gesture tip, reduce motion | M |

## Decisions
| ID | Decision | Source |
|---|---|---|
| FS-D1 | A Full screen button on both the flat and the 3D board. The normal views stay as they are | Suresh, 2026-12-03 |
| FS-D2 | In full screen: a slim top line (where the player is, exit) and a bottom row with the activity's buttons (in a game: Hint, Take back, Flip). Rani's message is a small bubble that can be tapped away | Suresh, 2026-12-03 |
| FS-D3 | Full screen fills the app window. The phone's own bars stay. No change to the Android shell | Suresh, 2026-12-03 |
| FS-D4 | Full screen is offered wherever a board shows: games, friend games, lessons, puzzles, drills, reviews. The current instruction shows in the bubble | Suresh, 2026-12-03 |
| FS-D5 | The button sits in the line above the board, beside the 3D view button, not on the board itself (F1: nothing sits over the board; on the flat board a corner button would cover a square) | Suresh, 2026-12-03 |
| FS-D6 | The choice is remembered on the device, like the 3D view choice: the next board opens the same way | Suresh, 2026-12-03 |
| FS-D7 | When a game ends, full screen closes by itself and the result card shows as today | Suresh, 2026-12-03 |
| FS-D8 | The top line shows Exit full screen at the left, the activity's name and place (the Close bar's text, with "thinking" when the engine thinks) in the middle, and the 2D or 3D switch at the right. The Settings gear and the captured pieces are not shown in full screen | Suresh, 2026-12-03 |
| FS-D9 | The Android back button, the Esc key and Exit full screen all leave full screen and keep the activity open. Close is one more tap | Suresh, 2026-12-03 |
| FS-D10 | The bottom row carries the same buttons the activity has under the board today (review: Prev and Next; quiz: Safe and Blunder; friend game: Offer draw and Resign; a solved puzzle or a lesson step: Next) | Suresh, 2026-12-03 |
| FS-D11 | The bubble shows Rani's whole message (not cut to two lines). Tapping it hides it; it comes back with the next new message. Rani's picture stays on screen; tapping it shows the message again. The name line for a tapped themed piece shows in the same place | Suresh, 2026-12-03 |
| FS-D12 | Sideways phones and wide screens: the board takes the full height under the top line; the buttons and the bubble sit beside the board | Suresh, 2026-12-03 |
| FS-D13 | Sheets and dialogs (Settings from elsewhere, promotion, Resign, level offers) open over full screen as today | Suresh, 2026-12-03 |
| FS-D14 | 3D in full screen uses its own camera fit: the board fills the width and the camera looks from higher up, so the far rows are taller. Suresh approves screenshots at 360, 412, sideways and 1280 before the PR opens. The normal 3D box keeps today's camera. On sideways, wide and short screens the board is fitted to 96 percent of the picture's width so no crown and no letter under the near row is cut | Suresh, 2026-12-03; screenshots approved 2026-12-03 |
| FS-D15 | Reset view: an icon button beside the 2D or 3D switch (on its left, so the switch and the Full screen button never move), in the line above the board and in the full screen top line, shown only after the player has turned or zoomed the 3D board. It puts the camera back. Spoken label and tooltip "Reset view". It is not on the picture: no corner of the picture is free of squares at every size | Suresh, 2026-12-03 |
| FS-D16 | Touch taps in 3D: a finger may slide up to 14 px and still count as a tap (7 px today). The mouse keeps 7 px | Suresh, 2026-12-03 |
| FS-D17 | The first time a player opens the 3D board, one line shows on it: "Drag to turn. Pinch to zoom." It goes after the first drag or 5 seconds and never shows again | Suresh, 2026-12-03 |
| FS-D18 | With reduce motion on, 3D pieces move at once: no hop, grow, drop or flip sweep | Suresh, 2026-12-03 |
| FS-D19 | The Full screen button is an icon at every screen size, with the spoken label and tooltip "Full screen" | Suresh, 2026-12-03 |
| FS-D20 | The "who is better" bar is not shown in full screen | Suresh, 2026-12-03 |
| FS-D21 | Exit full screen, Esc and the back button all turn the saved choice off: the next board opens normally | Suresh, 2026-12-03 |
| FS-D22 | Full screen also closes when a set, a drill, a lesson or a friend game ends, and when a lesson game's goal is decided. It stays open on the last move of a finished game's review; that card waits until the player exits | Decided by Claude from FS-D4, FS-D6 and FS-D7; told to Suresh |
| FS-D23 | After a puzzle the bottom row shows Try again beside Next when the card under the board would | Decided by Claude from FS-D10; told to Suresh |
| FS-D24 | In 3D on an upright phone the bubble sits under the 3D picture, never over it | Decided by Claude (review finding); told to Suresh |
| FS-D25 | The gesture line also goes away on the first zoom, not only the first drag. It counts as seen only when it has gone by a turn, a zoom or the 5 seconds with the board on screen; a board closed or covered sooner shows it again. Players who already use 3D see it once after the update | Decided by Claude; told to Suresh |
| FS-D26 | A finger's or pen's tap picks the square that was pressed, even if it slides up to 14 px. A turn starts from the last point that was still a tap, so the board does not jump | Decided by Claude; told to Suresh |
| FS-D27 | The player's turn and zoom stay when the board goes into or out of full screen | Decided by Claude; told to Suresh |
| FS-D28 | Reset view glides back in about a third of a second; with reduce motion it jumps. A press on the board ends the glide at once. A press during the glide picks the square that was under the finger | Decided by Claude; told to Suresh |
| FS-D29 | After a pinch, a finger left on the board does nothing until all fingers are lifted | Decided by Claude; told to Suresh |

## New wording (all of it)
| Where | Text |
|---|---|
| Button above the board | Full screen |
| Top line, left | Exit full screen |
| Beside the 2D or 3D switch, after turning (spoken label and tooltip) | Reset view |
| 3D picture, first time | Drag to turn. Pinch to zoom. |
| Spoken on entering | Full screen board, followed by the activity's name |
| Rani's picture, spoken | Show message / Hide message |

## Scenarios
1. Given Meena plays the engine in 3D with the Ramayana set on a 360 wide phone, when she taps Full screen, then the board fills the app window, the top line says "Your game, Move 3, your turn", the bottom row has Hint, Take back and Flip, and the board is clearly bigger than before.
2. Given Meena is in full screen and Rani says "Careful: your knight can be taken", then the whole message shows in a bubble near the buttons. When she taps the bubble it hides. When Rani says something new it shows again.
3. Given Arjun is in full screen on the flat board, when he taps the 3D switch in the top line, then the 3D board shows, still in full screen.
4. Given Arjun is in full screen, when he presses the Android back button (or Esc, or Exit full screen), then the normal board screen shows with the game as it was. Back again asks to close as today.
5. Given Meena checkmates the engine in full screen, then full screen closes and the result card shows as today.
6. Given Arjun solves a puzzle in full screen, then the bottom row shows Next. He taps it and the next puzzle opens, still in full screen.
7. Given Meena left full screen on yesterday, when she opens a lesson today, then it opens in full screen and the step's text is in the bubble.
8. Given Arjun taps a piece in 3D and his finger slides 10 px, then the piece is picked and the board does not turn.
9. Given Arjun has turned and zoomed the 3D board, then Reset view shows beside the 2D view switch. He taps it and the camera goes back to the start.
10. Given Meena's phone has reduce motion on, when a 3D piece moves, then it is on its new square at once.
11. Given the phone is sideways (915 by 412) in full screen, then the board uses the full height under the top line and the buttons sit beside it.
12. Failure: given 3D cannot start on this phone, when the player is in full screen, then the flat board shows in full screen and the switch says "3D unavailable" as today.
13. Failure: given a friend offers a draw while Meena is in full screen, then the offer and its buttons show in the bottom row as they do under the board today.

## Acceptance criteria
FS1
1. A "Full screen" button shows above the board wherever a board shows, in both views. It has a spoken label and is at least 44 px.
2. In full screen nothing but the top line, the board, the bubble and the bottom row is on screen. The page does not scroll. The tabs, the header, the side panel and the cards are hidden.
3. Flat board, phone upright: the board is as wide as the screen. Sideways and wide screens: the board's side equals the height under the top line.
4. The bottom row shows the current activity's buttons (FS-D10) and they work as outside full screen. No button wraps to a second row at 360 wide.
5. The bubble shows the whole message, hides on a tap and returns with the next new message. It never covers a square of the flat board.
6. Back, Esc and Exit full screen leave full screen and keep the activity. Focus goes to Exit full screen on entering and back to the Full screen button on leaving. Entering is announced.
7. The choice is saved on the device and used for the next board (FS-D6). A game end closes full screen (FS-D7, FS-D22) without changing the saved choice.
8. Switching 2D and 3D in full screen keeps full screen. The 3D picture is not rebuilt from scratch on entering or leaving (no "Loading 3D board" flash after the first load).
9. Sheets and dialogs open over full screen. No ad banner shows in full screen.
10. Everything outside full screen looks and works as before. No console errors.
FS2
11. 3D full screen at 360 by 800: the board on screen is at least 300 px tall (256 today) and no far square is under 30 px tall. Tags are at least 16 px. The tag margin rule holds at 360, 412, sideways and 1280.
12. The normal 3D box draws the same picture as before for every set.
13. A touch that slides up to 14 px picks the square; more turns the board. A mouse press keeps 7 px.
14. Reset view shows only after a turn or zoom, puts the camera back, then hides. It is at least 44 px, has a spoken label, and never lies over the board.
15. The gesture line shows once per device, on the first 3D board, and never again after the first drag or 5 seconds.
16. With reduce motion on, a 3D move is complete in the next frame.
17. 3D frame time in full screen is within 10 percent of the normal box on the test phone size.

## Out of scope
Hiding the phone's own bars. Dragging pieces in 3D. Panning a zoomed 3D board. Changes to the normal layout (those are the later UX slices). New sounds or motion (the Delight slice).

## Assumption register
- The flat board gains little from full screen on an upright phone (it is already edge to edge): the gain is no scrolling and a calmer screen. Told to Suresh; he chose both views (FS-D1).
- A taller 3D box alone does not enlarge the board: verified by a page experiment in the UX review.
- No ad banner shows during an activity today (A-D3), so full screen changes nothing for ads. Verified in the ads spec.
- The line above the board has less room with the new button: the level tag shortens with an ellipsis and hides while thinking shows. Told to Suresh.
- In full screen the numbers at the sides of the 3D board are partly cut on phones; the letters under the near row are whole. Told to Suresh with the screenshots.
