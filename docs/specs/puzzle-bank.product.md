# Bigger puzzle bank, P1 (product spec)

Status: Suresh asked for it on 2026-12-11 ("Go with your recommendation"); the details below are by Claude and told to Suresh.
Size: M, one slice, one PR.
Source: the comparison with Dr. Wolf, Chess.com, Chessable, Chessvia and Lichess of 2026-12-11. Our weakest number was the puzzle count.

## Problem (measured on main 5079daa)
- The bank holds 353 puzzles. Rivals hold thousands to millions.
- It holds no checkmate puzzles at all: 0 "Mate in 1", 0 "Mate in 2", 0 "Mate in 3", 0 "Back-rank mate". Six lessons ask for these themes and get only the few hand-made ones.
- Thin spots: 1 promotion puzzle, 4 discovered checks, 11 puzzles rated 1400 to 1599. A daily player meets repeats within weeks.

## Goal
About ten times the puzzles, with every theme the course asks for well stocked at every level, still fully offline, with nobody's progress lost.

## Decisions

| # | Decision | By |
|---|---|---|
| P1-D1 | The 353 puzzles stay exactly as they are, with their ids, so solved marks, the review list and today's daily puzzle are kept | Claude, told to Suresh |
| P1-D2 | New puzzles come from the Lichess puzzle database (database.lichess.org), released under CC0: free to use, change and share, also in an app with ads. No AI and no network at run time: the puzzles ship inside the app | Suresh (source), 2026-12-11 |
| P1-D3 | About 3,000 new puzzles, so the bank holds 3,300 or more. The puzzle file stays under 800 KB | Claude, told to Suresh |
| P1-D4 | Only well-tested puzzles: played at least 1,000 times on Lichess, popularity 85 or more, a settled rating (deviation 90 or less), rated 400 to 2199, and one to three moves by the player | Claude, told to Suresh |
| P1-D5 | Themes are the app's own eleven: Free pieces, Mate in 1, Mate in 2, Mate in 3, Back-rank mate, Forks, Pins, Skewers, Discovered attacks (and Discovered check), Sacrifices, Promotion, Win material. Lichess tags are mapped to these; puzzles with no such tag are left out | Claude, told to Suresh |
| P1-D6 | Stocked by need, not by chance: a fixed number per theme and per 200-point rating step, so each lesson's practice and each level's rated sets have many fresh puzzles | Claude, told to Suresh |
| P1-D7 | Each new puzzle shows the other side's last move first ("They just played ..."), as today's puzzles do | Claude, told to Suresh |
| P1-D8 | The "blunder or best move?" quiz keeps using the 353 old puzzles only. New puzzles carry no "what they should have played" move | Claude, told to Suresh |
| P1-D9 | Lichess ratings are used as they are. The app's own rating for the player keeps adjusting to results, as today | Claude, told to Suresh |
| P1-D10 | The bank is made by a script (`scripts/puzzle-bank.js`) from the Lichess file, the same way every time. The script checks every puzzle: each move is legal, and every mate puzzle ends in checkmate | Claude |
| P1-D11 | Credit line in Settings (About): "Puzzles mined from engine games and verified by Stockfish, and from the Lichess puzzle database (CC0)." The README credits name the source and the licence | Claude, told to Suresh |
| P1-D12 | No puzzle needs a knight, bishop or rook promotion: the app always makes a queen, so such a puzzle could not be solved | Independent review, 2026-12-11 |
| P1-D13 | A new "Free pieces" puzzle rated 1050 or less is one move long, as the Beginners' practice was before | Independent review; Claude, told to Suresh |
| P1-D14 | A new puzzle counts as "Win material" only if its line ends in mate or with the player ahead in material | Independent review; Claude, told to Suresh |
| P1-D15 | The level check keeps to the first 353 puzzles, so it is exactly as hard as before and its questions still fit | Independent review; Claude, told to Suresh |
| P1-D16 | The bank is pinned to the Lichess file of 2026-12-01 (its checksum is in the script). A newer file is never used to remake it, because puzzles players have solved would leave the bank; more puzzles are added in a new slice | Independent review; Claude |

## Out of scope
- Timed puzzles, new themes, new screens. No change to how a puzzle is played, rated or reviewed.
- Hand-made lesson puzzles (course.js).

## Acceptance criteria
1. The bank holds at least 3,300 puzzles. Its first 353 are unchanged, byte for byte.
2. Every id is unique. No new puzzle repeats a position already in the bank.
3. Every puzzle replays: the earlier position plus the last move gives the puzzle position, every solution move is legal, the player moves first and last.
4. Every "Mate in N" puzzle has N player moves and ends in checkmate. Every "Back-rank mate" puzzle ends in checkmate.
5. Every theme is one of the app's own. Every new rating is 400 to 2199. No player move is an underpromotion (P1-D12).
6. Stock: at least 150 puzzles for each of Mate in 1, Mate in 2, Mate in 3, Back-rank mate, Forks, Pins, Skewers, Discovered attacks, Sacrifices, Promotion, Free pieces and Win material. Every lesson's practice finds at least 40 bank puzzles in its own themes and rating range. Every 200-point step from 600 to 1999 holds at least 200 puzzles.
7. The puzzle file is under 800 KB, and `www/` matches a fresh build.
8. The level check, the daily puzzle, rated sets, lesson practice and the review list work as before (their tests pass). A player with saved progress keeps it.
9. Fix round 1: P1-D13 (easy Free pieces are one move), P1-D14 (Win material is shown), P1-D15 (the level check deals the same puzzles as before).
10. The credit line and the README name the Lichess puzzle database and CC0.
