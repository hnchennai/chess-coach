# Rani speaks, RS1 (product spec)

Size: M, one slice, one PR. Status: the four main decisions approved by Suresh, 2026-12-12. The rest decided by Claude and told to Suresh in the PR.
Builds on: `delight.product.md` (U3: the Sounds and Vibration switches), `beginner-flow.product.md` (plain words for Beginners), CONSTITUTION.md (Rani is the voice of the app; no AI calls; works offline).
Source: the comparison with other chess coach apps, 2026-12-11. Several of them have a coach who talks. Chess Coach is silent apart from move sounds.

## Problem
- Rani's lessons and comments are text only. A young player or a weak reader has to read every line.
- Other coach apps speak. Ours does not.

## Goal
Rani can read her lines aloud, with the voice that is already on the phone. It works offline, sends nothing anywhere, uses no AI, and is off until the player says yes.

## Users
Every player. Android is the product. The web version uses the browser's own voice where it has one.

## Decisions
| ID | Decision | Source |
|---|---|---|
| RS-D1 | The voice is off for everyone at the start, new and existing players. Rani offers it one time on Home. Yes turns it on | Suresh, 2026-12-12 |
| RS-D2 | She reads: lesson pages, her comment on the player's move in a game, puzzle feedback, and game review comments. She does not read buttons, the tip slot, menus, Home, Progress, Settings or her small notes | Suresh, 2026-12-12 |
| RS-D3 | Voice: the phone's Indian English voice if it has one, else its other English voice. A little slower than normal speed (0.9) | Suresh, 2026-12-12 |
| RS-D4 | A switch named "Rani reads aloud" in Settings, in the same card as Sounds and Vibration, under them | Suresh, 2026-12-12 |
| RS-D5 | The offer is a Rani note with two buttons (wording below). Yes turns the voice on, shows a short note and reads that note aloud. "Not now" leaves it off. Either answer is final: the offer never comes back. Closing it without an answer (Esc, back) saves nothing and it comes back at the next app start, like the level offer | Decided by Claude, told to Suresh |
| RS-D6 | The offer shows on Home only, when the player has a level, no other note is up and the level check is closed. It waits its turn in Rani's note queue | Decided by Claude, told to Suresh |
| RS-D7 | What is spoken is what is on screen: the headline, then the text, then her tip line if it is on screen (on a phone it sits on the card under the board). A Beginner hears the plain-word version they see. Pictures, symbols and piece icons are not read | Decided by Claude, told to Suresh |
| RS-D8 | Chess moves are read as words: "Nf3" is "knight to f3", "exd5" is "e takes d5", "O-O" is "castles kingside", "O-O-O" is "castles queenside", "+" is "check", "#" is "checkmate", "=Q" is "becomes a queen" | Decided by Claude, told to Suresh |
| RS-D9 | One line at a time. A new line stops the one being read. Each new line is read once; a redraw (turning the phone, closing Settings, a resize) does not read it again. The same words for a new move are read again | Decided by Claude, told to Suresh |
| RS-D10 | She stops talking when the player leaves the screen (closes the activity, changes tab), opens Settings, turns the switch off, or the app goes to the background | Decided by Claude, told to Suresh |
| RS-D11 | Passing lines are not read: "Checking your move" and the thinking dots | Decided by Claude, told to Suresh |
| RS-D12 | The voice has its own switch. Sounds off does not silence her, and her switch does not silence move sounds. It follows the phone's media volume | Decided by Claude, told to Suresh |
| RS-D13 | If the phone or browser has no speech at all, or no English voice, the switch and the offer do not show, and nothing breaks | Decided by Claude, told to Suresh |
| RS-D14 | The choice is saved in the profile and in the cloud save, newest wins, like Sounds. "Already asked" is saved too, and once true on any copy it stays true | Constitution, data rules |
| RS-D15 | Android uses the phone's own text to speech through the plugin `@capacitor-community/text-to-speech` 8.0.2 (MIT, exact version). The app downloads no voice and sends no text anywhere. No new permission; nothing new on the Data safety form | Decided by Claude, told to Suresh |
| RS-D16 | The switch keeps the name "Rani reads aloud" whichever coach picture is chosen. One voice for all coach pictures | Decided by Claude, told to Suresh |
| RS-D17 | The partner's move line ("Why the partner played ...") is not read. Only Rani's own bubble is | Decided by Claude, told to Suresh |
| RS-D18 | Any use of the "Rani reads aloud" switch counts as the answer to the offer: the offer is not shown again, and an offer that is waiting or showing goes away | Decided by Claude, told to Suresh |
| RS-D19 | A move that is being explained (in bold, followed by "means" or "is", as in the notation lesson) keeps its letters: "Nf3 means knight to f3" is read "N f 3 means knight to f3". Every other move is read as words | Suresh, 2026-12-12 |

## New wording (all of it)
| Where | Text |
|---|---|
| Settings switch | Rani reads aloud |
| Offer, Rani's note | Shall I read my lines aloud? |
| Offer, yes button | Yes, read aloud |
| Offer, no button | Not now |
| Note after Yes | I’ll read my lines aloud. You can turn this off in Settings. |

## Scenarios
1. Given Meena updates the app and opens Home, then Rani asks "Shall I read my lines aloud?" one time. She taps "Yes, read aloud". Rani says and shows "I’ll read my lines aloud. You can turn this off in Settings."
2. Given the voice is on and Meena opens a lesson, then Rani reads the page's headline and text. Meena taps Next: the first page stops at once and the next page is read.
3. Given the voice is on and Arjun plays Nf3 in a game and Rani's comment is "Good move. Nf3 develops a piece.", then he hears "Good move. Knight to f3 develops a piece."
4. Given Arjun misses a puzzle, then Rani reads her feedback. He solves the next one: she reads the new feedback, once.
5. Given Meena taps "Not now" on the offer, then the voice stays off and the offer never shows again, after a restart too. The Settings switch can still turn it on.
6. Given the voice is on and Meena opens Settings while Rani is talking, then Rani stops. Closing Settings does not start the line again.
7. Given Arjun turns "Rani reads aloud" off, then she stops at once and reads nothing more, after a restart too. Move sounds still play.
8. Given Meena is a Beginner (plain words), then she hears the same plain words she sees, with no "Nf3".
9. Failure: given a phone with no English voice, then there is no switch and no offer, and the app works as today.
10. Failure: given the phone's speech fails in the middle of a line, then nothing shows, nothing breaks, and the next line is tried as normal.

## Acceptance criteria
1. The voice is off for a new player and for an existing player. Nothing is spoken until the player turns it on.
2. The offer shows once on Home under the rules of RS-D5 and RS-D6, with the exact wording. Yes turns the voice on, shows the note and speaks it. "Not now" keeps it off. After either answer it never shows again, on this phone or after a cloud restore.
3. "Rani reads aloud" is a switch in Settings, in the Sounds card, last. It turns the voice on and off, and the choice is kept after a restart and in the cloud save (newest wins).
4. With the voice on, each of these is read once when it appears: a lesson page, Rani's comment on the player's move in a game, puzzle feedback (sets, daily, drills), a review comment. Headline first, then text, then the bubble's tip line.
5. Nothing else is read (RS-D2, RS-D11, RS-D17).
6. The spoken words are the visible words with tags, symbols and piece icons removed and moves turned into words (RS-D8). No tag, entity or stray symbol is spoken.
7. A new line stops the old one. Never two voices at once. A redraw does not read a line again.
8. She stops when the player leaves the screen, opens Settings, turns the switch off, or the app goes to the background.
9. The voice asked for is Indian English when the phone has it, else another English voice, at 0.9 speed.
10. With no speech or no English voice: no switch, no offer, no error. A speech error is swallowed.
11. Sounds, Vibration and the cheer work as before, with the voice on or off.
12. Android: the plugin is in the build at exactly 8.0.2, and the app can see the phone's speech engine (the manifest set-up it needs is applied and checked in CI). No new permission.
13. Phones (360 wide) and wide screens; light and dark. No console errors. No new network calls from the app.

## Out of scope
A choice of voices, a speed setting, Tamil or Hindi speech, a "say it again" button, reading Home, tips or menus, recorded voice files, any AI voice.

## Assumption register
- Android's WebView has no speech of its own, so the Android app needs the plugin. Verified by the builder before coding.
- Nearly every Android phone with Google Play has an English voice (Speech Services by Google). On some phones the first use of a voice may be lower quality until the phone has its full voice data. The app does not control that. Told to Suresh.
- On the web a browser may refuse to speak before the player's first tap. A line always follows a tap, so this does not show. Told to Suresh.
- A player who uses TalkBack would hear both TalkBack and Rani if they turn the voice on. The voice is off unless they choose it. Told to Suresh.
- The phone's silent mode does not mute her; media volume does (as for Sounds). Told to Suresh.
