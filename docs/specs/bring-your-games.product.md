# Bring your games (slice BG1)

Status: approved by Suresh, 2026-12-23.

## Problem and goal

A player also plays elsewhere: Lichess, Chess.com, over the board. Those games teach nothing here today.
Goal: the player brings one of those games into the app. Rani reviews it like a game played here, and the player's
blunders in it become puzzles in "Your mistakes".

## Users

Every level except Beginner. No account, no network: it all runs on the phone.

## Decisions

Source and place
- BG-D1. A game comes in as game text (PGN): pasted into a box, or opened from a file. Nothing is downloaded and nothing
  is sent anywhere. (Suresh, 2026-12-23.) Fetching by username and receiving a share from another app are not in this slice.
- BG-D2. The way in is a "Bring a game" button on Play. (Suresh, 2026-12-23.)
- BG-D3. Beginners do not see the button or the list. They get both when they move up a level. (Suresh, 2026-12-23.)

Reading the text
- BG-D4. Only the main line of moves is read. Comments, side lines, move marks (!, ?), clock times and the result mark
  are skipped. Moves may be written with or without move numbers.
- BG-D4a. Loose words around a game (a greeting, a link) are not a game. A game with no moves is not a game.
- BG-D5. A text with more than one game shows a list, "Which game?", one row per game: the two names, the result and the
  date from the text. The player taps one. One game is brought at a time. (Suresh, 2026-12-23.) The list shows the first
  50 games of the text.
- BG-D6. A game must start from the normal starting position and have at least 2 moves by each side. Its moves must all
  be legal. A game need not be finished. Longer than 300 moves by each side is not read.
- BG-D7. A text or file larger than 2 MB is not read.
- BG-D8. Errors, shown under the box, nothing else changes:
  - no game found, an illegal move, too short, too long, too large: "I could not read a game in that text."
  - a set-up position or a chess variant: "I can only read games that start from the normal starting position."

Whose game
- BG-D9. After the game is read, the app asks "Which side were you?" with two buttons, White and Black, each with that
  player's name from the text when there is one: "White (Asha)". It asks every time. (Suresh, 2026-12-23.)

Rani reads it
- BG-D10. Then the engine checks every move, with the same grader as a game played here. The screen shows
  "Rani is reading your game. Move 12 of 40." and a Cancel button. (Suresh, 2026-12-23.)
- BG-D11. Cancel, leaving the screen, or the app being closed before the end: nothing is kept. No game, no puzzles.
  Switching to another app for a while is not leaving: the reading carries on, or picks up when the player is back.
  (Suresh, 2026-12-25.)
- BG-D12. When the reading ends, the game is saved in "Games you brought" and its review opens at the first move, as the
  review of a past game does today. The other side's moves are explained as in the review of a friend game: the words
  never say "the engine" played them.
- BG-D13. Rani is silent while reading. In the review she reads aloud as in any review.

Blunder puzzles
- BG-D14. Each move of the player's that was graded a blunder becomes a puzzle in "Your mistakes", made when the reading
  ends. Every rule of Learn from your mistakes holds as it is: blunders only, one move, the same position kept once, at
  most 30, solved on two days, no rating change. (Suresh, 2026-12-23: review and blunder puzzles.)
- BG-D15. The other side's blunders make no puzzles.
- BG-D16. The same game brought again (same moves, same side) takes the place of the earlier copy in the list. Its
  puzzles follow LM-D5: none is kept twice, and one still on the list goes back to "due now".

The list
- BG-D17. Play shows "Games you brought" under "Recent games": up to 10, newest first, each with a Review button. When
  an 11th arrives the oldest goes. Its puzzles stay. (Suresh, 2026-12-23.)
- BG-D18. A row reads: the date, "Asha vs Ravi", the player's side, the number of moves, and the result when the text
  has one (Won, Lost or Draw, from the player's side). The date is the game's date from the text, or the day it was
  brought when the text has none. Without both names it reads "Brought game"
  (Suresh, 2026-12-25: one name alone is not shown in the row).
- BG-D19. The list lives on this phone only, with its names. It is not in the cloud save. (Suresh, 2026-12-23.) It
  survives app updates and restarts. The puzzles are in the profile, so they are backed up as today.

What it never touches
- BG-D20. A brought game counts nowhere else: not in Recent games, the win and loss record, games today, the streak,
  badges, Rani's advice from recent games, or the level check. (Suresh, 2026-12-23.) A puzzle try from it counts in the
  day's puzzle count, as any blunder puzzle does.
- BG-D21. Bringing a game does not end or change a game in progress, a waiting lesson or a waiting puzzle set. Reading
  and review take the board as a review does today.
- BG-D22. The paste box, the lists and the reading screen show no ad banner. No change to the ads rule.
- BG-D23. No network call and no AI call. Works offline.

## Wording (letter for letter, approved by Suresh 2026-12-23)

| Where | Words |
|---|---|
| Button on Play | Bring a game |
| Title of the screen | Bring a game |
| Line under it | Paste a game from Lichess, Chess.com or any chess app. Rani will review it and turn your blunders into puzzles. |
| Buttons | Open a file · Read game |
| Many games | Which game? |
| Side | Which side were you? · White (Asha) · Black (Ravi) · or just White · Black |
| Reading | Rani is reading your game. Move 12 of 40. · Cancel |
| List title | Games you brought |
| Row without names | Brought game |
| Errors | I could not read a game in that text. · I can only read games that start from the normal starting position. |

## Scenarios

1. Given Asha (Club level) copies a 40 move game from Lichess where she was White, when she taps Bring a game, pastes
   it and taps Read game, then she sees "Which side were you?" with "White (Asha)" and "Black (Ravi)".
2. Given she taps "White (Asha)", then she sees "Rani is reading your game. Move 1 of 40." counting up, with Cancel.
3. Given the reading ends and she blundered twice, then the review opens at the first move, "Games you brought" has
   "12 Dec · Asha vs Ravi · White · 40 moves · Lost", and Train shows "Your mistakes" with 2 more due.
4. Given she taps Cancel at move 20, then she is back on Play, the list is unchanged and no puzzle was made.
5. Given a file with 3 games, when she opens it, then "Which game?" lists 3 rows and she taps one; the rest is as above.
6. Given she pastes her shopping list, then "I could not read a game in that text." and nothing else changes.
7. Given a Chess960 game or a game from a set-up position, then "I can only read games that start from the normal
   starting position."
8. Given she has 10 brought games and brings one more, then the oldest row is gone and its puzzles are still in
   "Your mistakes".
9. Given she brings the same game again as White, then the list still has it once and no puzzle is kept twice.
10. Given she has a game against the computer in progress, when she brings and reviews a game, then her game is still
    there to resume, unchanged.
11. Given her record is 5 wins and 3 losses and she brings a lost game, then the record is still 5 and 3, and games
    today and the streak have not moved.
12. Given a Beginner, then Play shows no "Bring a game" and no "Games you brought".
13. Given the phone is offline, then all of the above works.
14. Given she restarts the app, then "Games you brought" is as she left it and each Review opens its game.

## Acceptance criteria

1. Pasted text and an opened file both bring a game in. No network request is made at any step. (BG-D1, D23)
2. The reader takes the main line and skips comments, side lines, marks, clocks and results; with and without move
   numbers. (BG-D4)
3. Many games give the "Which game?" list, at most 50 rows; one is brought. (BG-D5)
4. The limits and both error lines are exactly BG-D6 to D8; after an error nothing is saved or changed.
5. The side is asked every time, with names when the text has them. (BG-D9)
6. Reading shows the move count going up and can be cancelled; cancel, leaving or a closed app keeps nothing. (BG-D10, D11)
7. After reading, the review opens at the first move with every move already graded; the other side's moves never say
   "the engine". (BG-D12)
8. The player's blunders, and only those, become "Your mistakes" puzzles under the unchanged LM rules. (BG-D14 to D16)
9. "Games you brought" holds at most 10, newest first, rows as BG-D18, each reviewable; it survives a restart; it is
   not in the profile or the cloud save. (BG-D17 to D19)
10. Recent games, the record, games today, the streak, badges, advice and the level check are unchanged by a brought
    game. (BG-D20)
11. A game in progress and anything waiting on Learn or Train are unchanged. (BG-D21)
12. Beginners see neither the button nor the list. (BG-D3)
13. Rani is silent while reading. No ad banner on the new screens. (BG-D13, D22)
14. The wording is the table's, letter for letter. No em dashes. Works at 360x800, 412x915 and 1280x900. Buttons are at
    least 44px tall on touch. No console errors.

## Out of scope

- Fetching games by username. Receiving a share from another app. Bringing many games at once.
- Removing one brought game by hand. Mistakes and inaccuracies as puzzles.
- The opening trainer (slice 4).

## Assumptions

| Assumption | Status |
|---|---|
| Paste or file; review and puzzles; ask the side each time; Play tab | Confirmed by Suresh, 2026-12-23 |
| Read right away with progress; pick one of many; counts nowhere; own list of 10 | Confirmed by Suresh, 2026-12-23 |
| Not for Beginners; names shown, phone only; the wording; no share-in | Confirmed by Suresh, 2026-12-23 |
| Limits: 2 moves each at least, 300 at most, 2 MB, 50 rows (BG-D5 to D7) | Confirmed by Suresh, 2026-12-23 |
| Cancel or leaving keeps nothing (BG-D11) | Confirmed by Suresh, 2026-12-23 |
| No new card after reading: the review opens, puzzles show on Train (BG-D12) | Confirmed by Suresh, 2026-12-23 |
| Same game again replaces the earlier copy (BG-D16) | Confirmed by Suresh, 2026-12-23 |
| Result and date in the row come from the text (BG-D18) | Confirmed by Suresh, 2026-12-23 |
