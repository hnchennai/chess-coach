# Delight, U3 (product spec)

Size: M, one slice, one PR. Status: approved by Suresh, 2026-12-05.
Builds on: DESIGN.md section 8 (piece moves 150 to 200 ms, celebrations under 800 ms, everything still under reduce motion), `flow-rework.product.md` (F1: nothing sits over the board), `full-screen-board.product.md`, `next-step.product.md` (U2).
Source: the UX review of 2026-12-03, finding 7 ("Little delight: no sound, no vibration, no win moment, no piece slide in 2D").

## Problem
- The app is silent. There is no sound and no vibration code anywhere in the app.
- In 2D a piece jumps to its new square at once. A beginner often misses the partner's move.
- A win, a solved puzzle and a finished lesson look like any other message. Rani smiles, but nothing marks the moment.

## Goal
Playing feels alive: the player hears and sees each move, feels a capture, and gets a short, happy moment for a win, a solved puzzle and a finished lesson. Nothing gets in the way, and everything can be turned off.

## Users
Every player, on the web and on Android. Vibration is on Android only.

## Decisions
| ID | Decision | Source |
|---|---|---|
| U3-D1 | Sounds are on when the app is first opened. They are soft. A "Sounds" switch in Settings turns them off and on | Suresh, 2026-12-05 |
| U3-D2 | A short buzz on a capture, Android only, with its own "Vibration" switch in Settings, on at the start | Suresh, 2026-12-05 |
| U3-D3 | Sounds: a move, a capture and a check, plus a short happy chime on a win, a solved puzzle and a finished lesson. A wrong answer has no sound | Suresh, 2026-12-05 |
| U3-D4 | Rani's cheer on a win, a solved puzzle and a finished lesson: she jumps and claps in her bubble, and gold stars burst around the board's frame for about 0.6 s. Nothing covers a square | Suresh, 2026-12-05 |
| U3-D5 | In 2D a moved piece slides from its old square to its new one in about 150 ms. 3D keeps its own move animation | DESIGN.md section 8; told to Suresh |
| U3-D6 | With the phone's reduce motion setting on: no slide, no stars, Rani holds still. Sounds and the buzz still work | DESIGN.md section 8; decided by Claude, told to Suresh |
| U3-D7 | The sounds are made by the app's own code (no sound files, nothing to license). They are original | Decided by Claude, told to Suresh |
| U3-D8 | Both sides' moves sound and slide: the player's, the partner's (engine or friend), a puzzle's reply, a lesson's shown move, and a review step. A jump of many moves at once (review start or end, a new puzzle, a take back) has no slide and no sound | Decided by Claude, told to Suresh |
| U3-D9 | The buzz is for any capture on the board in a game, a puzzle or a drill, by either side. Not for review steps or lesson pages | Decided by Claude, told to Suresh |
| U3-D10 | The cheer and the chime also come when a set of puzzles or a drill is passed, and when the daily puzzle is solved. A set with no pass mark counts as passed when at least half its puzzles were solved. A draw, a loss and "Almost there" get neither | Suresh, 2026-12-05 |
| U3-D11 | Any win in a friend game cheers: checkmate, resign, time or the friend leaving | Suresh, 2026-12-05 |
| U3-D12 | The stars may sit over empty space (blank card areas and the background of Rani's bubble), never over a button, a word, a picture or a square | Suresh, 2026-12-05 |

## New wording (all of it)
| Where | Text |
|---|---|
| Settings switch | Sounds |
| Settings switch, Android only | Vibration |

## Scenarios
1. Given Meena opens the app for the first time and plays e4, then she hears a soft move sound, and the pawn slides to e4 in 2D. The partner's reply slides and sounds too.
2. Given Arjun on Android takes a knight, then he hears the capture sound and feels a short buzz.
3. Given Meena puts the partner's king in check, then she hears the check sound (not the move sound).
4. Given Arjun solves the daily puzzle, then he hears a short happy chime, Rani jumps and claps, and gold stars burst around the board's edge for about 0.6 s. No square is covered at any moment.
5. Given Meena taps "Finish" on a lesson's last step, then the chime and the cheer play once.
6. Given Arjun misses a puzzle, then there is no sound and no cheer. Rani's words explain as today.
7. Given Meena turns Sounds off in Settings, then nothing makes a sound, after a restart too. Vibration still buzzes until she turns it off.
8. Given a phone with reduce motion on, then pieces move at once, no stars show, Rani is still, and the sounds play.
9. Failure: given a browser where sound cannot play, then the app works silently, with no error.

## Acceptance criteria
1. Sounds and Vibration are on for a new player and for an existing player who never set them. Both switches are in Settings; Vibration shows on Android only. Each choice is kept after a restart and in the cloud save (newest wins, as for other settings).
2. A move plays the move sound; a capture plays the capture sound; a move that gives check plays the check sound (check wins over capture). One sound per move, never two at once.
3. On Android, with Vibration on, every capture in a game, a puzzle or a drill buzzes once, short (about 40 ms). No buzz anywhere else.
4. A win (checkmate by the player, or the partner resigns in a friend game), a solved puzzle (sets, daily, drills), a passed set or drill and a finished lesson each play the chime and the cheer exactly once, about 0.6 s, and then the screen is as it is today.
5. The stars sit around the board, outside the squares, in 2D, in 3D and in full screen, over empty space only (blank card areas and the background of Rani's bubble), never over a button, a word, a picture or a square. They never take a tap or move a button.
6. In 2D a piece slides in 150 to 200 ms for every single move in U3-D8. Castling slides both the king and the rook. A capture slides the piece onto the square and the taken piece is gone at the end. Taps during a slide are not lost.
7. With reduce motion on: no slide, no stars, no jump; sounds and the buzz work.
8. With Sounds off nothing plays; with Vibration off nothing buzzes. The app makes no sound in the background or when the screen is off.
9. Wide screens, phones and full screen; light and dark; Queen Rani and Coach Gaja. No console errors. No new network calls.

## Out of scope
Music, voice, sounds on Home and in menus, a buzz on taps, a volume slider, a separate sound for a wrong move. The other UX slices (U4 Home and set picker, U5 polish).

## Assumption register
- Android's silent mode does not mute app sounds; the phone's media volume does (as in most games). Told to Suresh.
- Sound on the web starts only after the player's first tap (a browser rule). The first move always follows a tap, so this does not show. Told to Suresh.
- Vibration on Android needs the normal VIBRATE permission. It is not a dangerous permission, needs no prompt and does not change the Data safety form. Told to Suresh.
- Coach Gaja cheers the same way in the coach picture, when chosen. Told to Suresh.
- A wrong puzzle move makes the normal move sound; there is no fail sound (Suresh, 2026-12-05).
- Review Prev is silent and does not slide (Suresh, 2026-12-05).
- Single drill answers do not cheer; only the passed set does (Suresh, 2026-12-05).
