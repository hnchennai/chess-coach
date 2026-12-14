# Puzzle sprint (PS1)

Slice 5 of the super app list. Size: S to M. One PR.

## Problem and goal

- Puzzles today are untimed sets of 10. There is no quick, replayable game with a score to beat.
- Goal: a 3 minute run on the bank's puzzles with a best score, so a player comes back for one more try.

## Users

- Every player, Beginners too (PS-D9). Android app. The browser is for testing only.

## Decisions

Confirmed by Suresh on 2026-12-14 unless marked "delegated".

- PS-D1. A run lasts 3 minutes on the clock. One length only.
- PS-D2. The third miss ends the run, also with time left.
- PS-D3. Every run starts with the easiest puzzles and gets harder step by step. It does not follow the puzzle rating.
- PS-D4. A run never changes the puzzle rating. The sprint keeps its own best score (most puzzles solved in one run).
- PS-D5. A puzzle is solved when the whole line is played. The other side's replies come by themselves.
- PS-D6. Only the puzzle's own move counts, checked at once with no engine wait. Any move that gives checkmate also counts. Any other move is a miss.
- PS-D7. Each puzzle solved or missed counts in the day's puzzle count. A missed puzzle joins Review missed. A puzzle cut off by the clock counts nowhere.
- PS-D8. Leaving ends the run and keeps the score so far. No pause and no Resume card. Leaving means: Back, another tab, Home, or the app going to the background. Back ends the run on the full screen board too.
- PS-D9. Everyone sees the sprint on the Train page. A Beginner whose Train tab is still locked reaches it when Train unlocks, like every other Train item.
- PS-D10. After a miss the winning move shows as an arrow for about 1 second with the clock stopped. Then the next puzzle comes by itself.
- PS-D11. Rani is silent while the clock runs. She reads the result card at the end, under the same voice setting as elsewhere.
- PS-D12. Wording is the table below.

Delegated to Claude (Suresh may change any of them):

- PS-D13. The climb: the first three puzzles come from all bank puzzles rated under 700, so openers vary (confirmed by Suresh, 2026-12-14). From the fourth puzzle the aim climbs about 60 points per puzzle (the fourth aims near 680), up to the top of the bank. The pick is random near that aim. No puzzle comes twice in one run. Today's daily puzzle is left out while it is unsolved.
- PS-D14. The other side's lead-in move is not replayed. The puzzle opens on the position to solve, with their last move marked.
- PS-D15. No Hint, no Try again, no Next button, no take back in a run. A solved puzzle moves to the next one by itself.
- PS-D16. A solved sprint puzzle leaves no record except the day count, so the rated sets keep their fresh puzzles.
- PS-D17. A missed sprint puzzle is recorded as a rated miss is (back in Review missed tomorrow), without the rating change.
- PS-D18. When the third miss ends the run, its winning move still shows for 1 second before the result card.
- PS-D19. "New best!" shows only when the score beats the saved best and is above 0. The first run with a score above 0 is a new best. While no run has solved at least 1 puzzle there is no best: the result card says only "You solved 0." (confirmed by Suresh, 2026-12-14).
- PS-D20. The best score is part of the saved profile. When two saves meet (cloud save), the higher best wins.
- PS-D21. The Train card shows "Best: N" only after a run that solved at least 1 puzzle (confirmed by Suresh, 2026-12-14).
- PS-D22. The result card's "Review missed" opens this run's missed puzzles now, untimed, with the normal puzzle feedback. It behaves as Train's Review missed set does. The button shows only when the run had a miss.
- PS-D23. If the run ended because the player left, the result card's first line is "Run ended." It shows when they come back to the app, or at once on Back.
- PS-D24. Ads follow the existing rule: never during a run; the result card is an activity end like any other.
- PS-D25. The clock starts when the first puzzle is on the board. It stops during the 1 second miss display (PS-D10) and runs during the other side's replies.
- PS-D26. Progress leaves sprint misses out of its theme scores and its "weakest theme" advice. A sprint miss still waits in Review missed, and counts on Progress from the player's next try at that puzzle outside a sprint (confirmed by Suresh, 2026-12-14).
- PS-D27. The Settings gear is hidden during a run and is back on the result card. Nothing can cover a running clock (confirmed by Suresh, 2026-12-14).
- PS-D28. A move made at or after 0:00 does not count. The run ends on time first.
- PS-D29. Starting a sprint replaces a set waiting on Train, as starting any other Train set does.
- PS-D30. Rani reads the result card once: at the end of a run on screen, or when the player comes back after the app went to the background. She never starts speaking as the app leaves.

## Wording

| Where | Words |
|---|---|
| Train card, heading | Puzzle sprint |
| Train card, text | Solve as many as you can in 3 minutes. Three misses end the run. |
| Train card, best (after a first run) | Best: 14 |
| Train card, button | Start sprint |
| During a run | 2:41 · Solved 6 · Misses 1 of 3 |
| Result card, first line | Time is up. / Three misses. / Run ended. |
| Result card, score, new best | You solved 12. New best! |
| Result card, score, other | You solved 12. Your best is 14. |
| Result card, score, no best yet | You solved 0. |
| Result card, buttons | Sprint again · Review missed · Home |

No em dashes. A Beginner sees the same words (none of them name the rating).

## Scenarios

1. Given Meena has never run a sprint, when she opens Train, then she sees the Puzzle sprint card with its text and "Start sprint", and no "Best" line.
2. Given Meena taps Start sprint, when the first puzzle shows, then the clock reads 3:00 and counts down, with "Solved 0" and "Misses 0 of 3", and there is no Hint, Next or Try again.
3. Given a two-move puzzle is on the board, when she plays the right first move, then the reply comes by itself; when she plays the right second move, then "Solved" goes up by 1 and the next puzzle shows by itself.
4. Given a puzzle is on the board, when she plays a wrong move, then "Misses" goes up by 1, the winning move shows as an arrow for about 1 second with the clock stopped, and the next puzzle follows.
5. Given a puzzle whose listed move is not mate, when she plays another move that gives checkmate, then it counts as solved.
6. Given she has solved 12 with 1 miss, when the clock reaches 0:00, then the result card says "Time is up." and "You solved 12. New best!", and Train later shows "Best: 12".
7. Given her best is 14, when a run ends with 12, then the card says "You solved 12. Your best is 14." and the best stays 14.
8. Given she has 2 misses and 1:30 left, when she misses again, then the winning move shows for 1 second and the result card says "Three misses."
9. Given her puzzle rating is 1100, when any run ends, then her puzzle rating is still 1100.
10. Given a run with 9 solved and 2 missed, when it ends, then the day's puzzle count is up by 11 and the 2 missed puzzles are in Review missed (due tomorrow); the 9 solved ones have no record.
11. Given a run is on with 5 solved, when she presses Back, then the run ends, the card says "Run ended." and "You solved 5. ..." and no Resume card appears anywhere.
12. Given a run is on with 5 solved, when the app goes to the background and she returns, then the run is over with 5 as its score, and the clock is not running.
13. Given a run ended with misses, when she taps Review missed on the result card, then those missed puzzles open as an untimed set with normal feedback.
14. Given a run ended with no miss, then the result card has no Review missed button.
15. Given the phone is offline, then the whole sprint works.
16. Given the first puzzles of any two runs, then both are easy (rated under 700), and later puzzles in a long run are rated higher than early ones.

## Acceptance criteria

1. Train shows the sprint card to every player with the table's words; "Best: N" only after a first ended run (scenarios 1, 6).
2. A run shows a counting-down clock from 3:00, the solved count and "Misses N of 3"; no Hint, Next, Try again or take back (scenario 2).
3. Multi-move puzzles need the whole line; replies are automatic; the next puzzle comes without a tap (scenario 3).
4. A wrong move is a miss at once with no engine call; a mating move counts (scenarios 4, 5).
5. After a miss the answer arrow shows about 1 second and the clock does not move in that time (scenario 4).
6. The run ends at 0:00 or on the third miss, with the right first line (scenarios 6, 8).
7. Best score: saved, shown, beaten only by a higher score; merge keeps the higher (scenarios 6, 7; unit test for merge).
8. The puzzle rating and rated count never change in a sprint (scenario 9).
9. Day count and Review missed follow PS-D7, D16, D17 (scenario 10).
10. Leaving ends the run, keeps the score, leaves no Resume card; the background case too (scenarios 11, 12).
11. Review missed on the result card follows PS-D22 (scenarios 13, 14).
12. The climb follows PS-D13: easy start, rising aim, no repeat in a run (scenario 16; unit test on the pick).
13. Rani is silent during the run and reads the result card (PS-D11).
14. No network call, no new dependency, no em dash, works offline (scenario 15).
15. Works at 360x800, 412x915 and 1280x900 with nothing cut off; the clock line stays visible with the board.

## Out of scope

- A 5 minute run, a no-clock mode, leaderboards, sharing a score, streak rewards for sprints.
- Changes to the puzzle bank or to rated sets.

## Open questions

None.
