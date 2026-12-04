# Next step always visible, U2 (product spec)

Size: M, one slice, one PR. Status: approved by Suresh, 2026-12-04.
Builds on: `flow-rework.product.md` (F1: nothing sits over the board, end cards under it), `board-screens.product.md` (the Close bar, the button row), `full-screen-board.product.md` (FS-D10, FS-D23: the bottom row carries the activity's buttons).
Source: the UX review of 2026-12-03 (findings 1, 5, 6 and 9).

## Problem (measured on a 360 by 800 phone)
- After a puzzle the player sees "Solved!" and a greyed Hint, and nothing to tap. "Next" is at y 899 (solved) or 1013 (missed), below the screen. The tabs are hidden, so the player must guess to scroll.
- In a lesson the green "Next" is at y 829 on every step. After the last step, "Start practice" is below the screen and the bar reads "New game, Move 1, your turn".
- Rani's message under the board is cut to two lines ("Improve your worst piece: which one is doing the…"). The whole text is below the screen.
- The lesson screen has two Prev and Next rows and shows the step's text twice.
- At 360 wide "Flip" drops to a second row, and "»" does in a review. When Rani's message grows, Hint and Take back move about 60 px between moves.

## Goal
On a phone the player always sees what to tap next, reads Rani's whole message, and the buttons under the board stay where they are.

## Users
Every player on a phone (one-column layout). Wide screens keep today's layout: the cards sit beside the board there.

## Decisions
| ID | Decision | Source |
|---|---|---|
| U2-D1 | After a puzzle, a quiz question or an opening line is answered, Next shows in the button row under the board, with Try again beside it when the card has one. Same row as in full screen (FS-D10, FS-D23) | Suresh, 2026-12-03 (chose this group) |
| U2-D2 | On phones the card further down no longer has its own Next and Try again: there is one Next | Decided by Claude; told to Suresh |
| U2-D3 | On phones Rani's message sits under the button row and shows whole, never cut. The buttons are right under the board and never move when the message changes | Suresh, 2026-12-04 |
| U2-D4 | Lesson on phones: one row under the board, "Prev, 1 / 7, Next", with Next in green. The step's whole text is in Rani's bubble. The lower lesson card (second Back and Next, the same text again) is not shown on phones | Suresh, 2026-12-04 |
| U2-D5 | When a lesson, a set or a drill ends, its end card is brought into view the way a game result is, so its main button ("Start practice") is on screen | Decided by Claude from F1; told to Suresh |
| U2-D6 | After a lesson's last step the bar keeps the lesson's name until the player moves on. It no longer reads "New game, Move 1, your turn" | Decided by Claude; told to Suresh |
| U2-D7 | The button rows never wrap at 360 wide: the game row (Hint, Take back, Review, Flip), the review row and the lesson row are one line each | Suresh, 2026-12-03 (chose this group) |
| U2-D8 | Wide screens and full screen stay as they are. Exception: U2-D9 (the full screen top line over a Learn end card). | Decided by Claude; told to Suresh |
| U2-D9 | After a lesson's last step the bar shows the lesson's name and "Lesson finished" until the player moves on, also when an unfinished game waits on the board, and also in the full screen top line. This replaces the G2a rule that the bar does not name the lesson over a game | Suresh, 2026-12-04 |
| U2-D10 | Rani's bubble keeps the lesson text's bold key words | Suresh, 2026-12-04 |
| U2-D11 | On phones the page never scrolls by itself to show Rani's words. When part of her message is below the screen, a small arrow at the bottom edge shows it; a tap on it brings her words into view. Its spoken label is "Show message" | Suresh, 2026-12-04 |
| U2-D12 | The end card of a lesson, a set or a drill on a phone is scrolled into view until its main button is on screen, even if the board partly leaves the screen | Suresh, 2026-12-04 |
| U2-D13 | For about 0.6 seconds after a tap that changes the buttons under the board (Next, Try again, Safe, Blunder and the lesson's Finish), they ignore taps, so a double tap never answers a question or flips the board | Decided by Claude (review finding); told to Suresh |
| U2-D14 | On phones up to 600 px wide the buttons in a row share its width; every button stays at least 44 px wide. At 360 a review's place ("Move 11 (22/22)") stands on two lines inside the row | Decided by Claude; told to Suresh |

## New wording (all of it)
| Where | Text |
|---|---|
| Bar, second line, after a lesson's last step | Lesson finished |
| Arrow at the screen's bottom edge, spoken | Show message (existing, FS1) |

## Scenarios
1. Given Meena solves the daily puzzle on a 360 wide phone, then "Next" is in the row under the board, on screen, and she taps it without scrolling.
2. Given Arjun misses a puzzle, then the row shows Try again and Next, both on screen.
3. Given Meena is on step 3 of 7 of a lesson, then one row under the board reads "Prev, 3 / 7, Next" with Next in green, and the step's whole text is in Rani's bubble. There is no second Back or Next.
4. Given Meena taps "Finish" on the last step, then the lesson's end card is on screen with "Start practice", and the bar still shows the lesson's name with "Lesson finished".
5. Given Arjun asks for a hint in a game and Rani's hint is four lines long, then he reads all four lines, and Hint, Take back, Review and Flip have not moved.
6. Given a 360 wide phone, then Hint, Take back, Review and Flip are on one row, and so are the five review buttons.
7. Failure: given a very long message on a short phone (360 by 640), then the buttons are still on screen under the board, the board does not move, and an arrow at the bottom edge shows there is more; a tap on it shows the rest.
8. Failure: given a 1280 wide screen, then nothing changes: the cards beside the board keep their own Next.

## Acceptance criteria
1. At 360 by 800 and 412 by 915, after a puzzle (right and wrong), a quiz answer and an opening line: Next is inside the screen in the button row, without scrolling. Try again is beside it when the card would show one. It works as the card's Next does today.
2. On phones the card under the board has no Next or Try again of its own.
3. Lesson on phones: exactly one Prev and one Next. Next is the green button, and reads "Finish" on the last step. The lower lesson card is not shown. Left and right arrow keys still work.
4. After the last step the end card's main button is inside the screen, its title has focus, and it is read out once. The bar shows the lesson's name and "Lesson finished".
5. A set's and a drill's end card are brought into view the same way.
6. On phones Rani's bubble shows the whole message in games, hints, puzzles, lessons and reviews. The button row's place does not change when the message changes or hides.
7. At 360 wide no button row wraps (game, review, lesson, quiz, friend game).
8. The board's place does not change. Wide screens and full screen look and work as before. No console errors.
9. A double tap on any button under the board does only what the first tap did.
10. On a short phone the page never scrolls by itself for Rani's words; the arrow shows when part of them is below the screen.

## Out of scope
Sounds and motion (the Delight slice). Home and the set picker (U4). Close bar titles that are cut (U5). Changes to full screen.

## Assumption register
- "Phone" means the one-column layout (up to 860 px wide, or a window under 500 px tall), as in the app today.
- With the bubble under the buttons, Rani's words sit about 100 px lower than today, still on screen at 360 by 800. Suresh chose it, 2026-12-04 (U2-D3).
- Next in the row also shows for drills and board drills that have a Next, as in full screen. Told to Suresh.
- On very short screens the arrow may be 36 px tall; with less room than that it does not show. Told to Suresh.
- The arrow shows once per message: after her words have been on screen it does not come back for the same message.
