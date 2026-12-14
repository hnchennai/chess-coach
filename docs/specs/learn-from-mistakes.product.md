# Learn from your mistakes (slice LM1)

Status: approved by Suresh, 2026-12-14.

## Problem and goal

A player blunders, reads Rani's comment, and moves on. The same blunder comes back next week.
Goal: every blunder in a game against the computer becomes a small puzzle of the player's own. They find the better move
later, on a fresh board, until it sticks.

## Users

Every player, all levels. No account, no network: it all runs on the phone, like the rest of the app.

## Decisions

- LM-D1. Source: finished games against the computer only. Friend games are not graded move by move, so they give none.
  (Suresh, 2026-12-14: blunders only.)
- LM-D2. A move becomes a puzzle when Rani graded it a blunder. Mistakes and inaccuracies do not. No change to how moves
  are graded.
- LM-D3. The puzzle is the position just before the blunder, the player's side to move. The answer is the best move the
  app found when it graded the blunder. One move, no longer line.
- LM-D4. Puzzles are made when the game finishes, in the same step that puts the game in the history. A move taken back
  is not in the game, so it makes none. A game dropped before its end makes none.
- LM-D5. The same position is never kept twice. A repeat of a blunder in the same position puts the old puzzle back to
  "due now, not yet solved".
- LM-D6. The phone keeps at most 30. When a 31st arrives, the oldest one goes.
- LM-D7. Train gets a new button after "Review missed": "Your mistakes (N)". N is how many are due now. With none due it
  is disabled, as "Review missed" is. It starts a set of up to 10 due ones, titled "Your mistakes".
- LM-D8. The end card of a game with one or more new blunder puzzles gets one more button: "Practice your blunder" or
  "Practice your N blunders". It starts a set of just those. (Suresh, 2026-12-14: Train card and after the game.)
- LM-D9. A move is right when it is the saved best move, or gives checkmate, or the engine finds it as good: the rule the
  bank puzzles already use ("Solved (another way!)").
- LM-D10. Practice only: the puzzle rating never moves, up or down. (Suresh, 2026-12-14.) A try still counts in the day's
  puzzle count, so the streak and "puzzles today" see the work.
- LM-D11. Rhythm (Suresh, 2026-12-14: solved on two days):
  - New: due now.
  - Missed: due tomorrow, and the count of solves starts again.
  - Solved the first time: due again in 3 days.
  - Solved the second time: done. It leaves the list.
  - "Try again" after a miss is practice: it does not count as a solve.
- LM-D12. Rani reads the feedback aloud when "Rani reads aloud" is on, as for any puzzle. The opening line is not read.
- LM-D13. Saved in the profile, so it is backed up and merged like puzzle progress: per puzzle, the copy with more tries
  wins; a puzzle done on one side stays done.
- LM-D14. Games already in the history make no puzzles: the best move was not saved with them. Only games finished after
  this update count.

- LM-D15. A learned position blundered again in a later game comes back as a new puzzle: due now, to be solved on two
  days again. A merge keeps whichever happened later, the learning or the new blunder. (Suresh, 2026-12-14.)
- LM-D16. "Tomorrow" and "in 3 days" are calendar days: due from the start of that local day. (Suresh, 2026-12-14.)
- LM-D17. Beginners, who see no notation, get the move line in plain words: "You played queen to d2". (Suresh, 2026-12-14.)
- LM-D18. The end card button counts that game's puzzles that are due now. With none due it is not shown; it shows again on
  that card when one is due. (Suresh, 2026-12-14.)
- LM-D19. Take back after the game has ended: a puzzle whose blunder is no longer in the game is removed if it was never
  tried, and stays if it was. (Suresh, 2026-12-14.)
- LM-D20. "The engine finds it as good" (LM-D9) means: the move loses no more than the grader's own "best move" margin
  against the saved best move, in any position, winning or level. The bank puzzles' own rule is unchanged.

- LM-D21. A blunder taken back leaves no trace (LM-D4, LM-D19): if it had put an older puzzle back to "due now", or
  brought a learned one back, that puzzle returns to the state it had before the game.
- LM-D22. The phone remembers the newest 200 learned positions, so a merge with a phone that was away for long does not
  bring a learned one back.
- LM-D23. A blunder whose best move is a promotion to a rook, bishop or knight makes no puzzle: the puzzle board always
  promotes to a queen.

## New wording (Suresh, 2026-12-14)

| Where | Words |
|---|---|
| Train button | Your mistakes (3) |
| Set title | Your mistakes |
| End card button, one | Practice your blunder |
| End card button, more | Practice your 2 blunders |
| Puzzle opening, title | White to move / Black to move (as today) |
| Puzzle opening, text | You blundered here in your game. Find a better move. |
| Puzzle opening, move line | You played Qd2 |
| Solved, title | Solved! / Solved (another way!) (as today) |
| Solved, first time, text | That is the move. I will ask you once more in 3 days. |
| Solved, second time, text | That is the move. You have learned this one. |
| Solved with "Try again" after a miss, text | That is the move. |
| Solved with "Try again" after a miss, tip | This one comes back tomorrow. |
| Puzzle opening, move line, Beginner | You played queen to d2 |
| Puzzle opening, move line, Beginner, capture | You played queen takes on f7 |
| Puzzle opening, move line, Beginner, castling | You castled |
| Missed, title | Not quite (as today) |
| Missed, text | The best move was Nf3. |
| Missed, tip | This one comes back tomorrow. |

## Scenarios

1. Given Meena loses a game against the computer with 2 blunders, when the end card shows, then it has a button
   "Practice your 2 blunders", and Train shows "Your mistakes (2)".
2. Given she taps it, when the first puzzle opens, then the board is the position before her first blunder, her side to
   move, with "You blundered here in your game. Find a better move." and "You played Qd2".
3. Given the best move is Nf3, when she plays Nf3, then "Solved!" and "That is the move. I will ask you once more in 3
   days." Her puzzle rating is unchanged. Train now shows "Your mistakes (1)".
4. Given the second puzzle, when she plays a bad move, then "Not quite", "The best move was Rd1.", "This one comes back
   tomorrow." Rating unchanged. Tomorrow it is due again.
5. Given 3 days pass, when she solves the first one again, then "You have learned this one." and it is gone for good.
6. Given a game with no blunders, when it ends, then the end card has no such button and the count does not change.
7. Given she takes back a blunder and plays a good move, when the game ends, then that blunder made no puzzle.
8. Given she has 30 and a new game adds 1, then the oldest is dropped and she has 30.
9. Given nothing is due, then "Your mistakes (0)" is disabled.
10. Given she plays a different move that also wins (or mates), then "Solved (another way!)".
11. Given the phone is offline, then all of the above works.
12. Given a friend game ends, then it makes no puzzles.

## Acceptance criteria

1. A finished computer game makes one puzzle per blunder of the player's, at the position before it, with the graded best
   move as the answer. Other grades make none. (LM-D1 to D4)
2. A taken-back move, an unfinished game, a friend game, and games from before the update make none. (LM-D4, D12, D14)
3. The same position is kept once; a repeat makes the old one due now and unsolved. (LM-D5)
4. Never more than 30; the oldest goes first. (LM-D6)
5. Train shows "Your mistakes (N)" with N the number due now, disabled at 0; it starts a set of up to 10 due. (LM-D7)
6. The end card shows the practice button only when the game made new puzzles, with the right count and singular form,
   and it starts exactly those. (LM-D8)
7. Right and wrong follow LM-D9. The wording is the table's, letter for letter. No em dashes.
8. The puzzle rating and its count never change from these puzzles; the day's puzzle count does. (LM-D10)
9. The rhythm is LM-D11 exactly, including "Try again" not counting.
10. The data is in the profile: it survives a restart, a backup and restore, and a merge keeps the copy with more tries
    and never brings back a finished one. A profile from before the update reads as "none". (LM-D13)
11. Rani reads the solved and missed lines once when the voice is on; not the opening line. (LM-D12)
12. Works offline. No network call, no AI call. Works at 360x800, 412x915 and 1280x900. Nothing else on Train or the end
    card moves or breaks.

## Out of scope

- Mistakes and inaccuracies. Friend games. Old games in the history.
- Rated own-blunder puzzles. Lines longer than one move.
- Bring your games (slice 6) and the opening trainer (slice 4).

## Assumptions

| Assumption | Status |
|---|---|
| Blunders only | confirmed by Suresh |
| Train button and end card button | confirmed by Suresh |
| No rating change | confirmed by Suresh |
| Solved on two days, 3 days apart | confirmed by Suresh |
| Wording table | confirmed by Suresh |
| Tries count in the day's puzzle count | confirmed by Suresh |
| Cap of 30, oldest goes | confirmed by Suresh |
| Made at the end of the game, not during it | confirmed by Suresh |
| Games already played make none | verified in code: saved games hold no best moves |
