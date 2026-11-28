# Friend challenges (product spec)

Status: approved by Suresh, 2026-11-24 (FC-D1 to FC-D16 and the beyond-code changes). Size L: a design-only pass (tech spec) comes before any code.

## Problem
Chess Coach is single-player. Players who learn together want to play each other. A friend game is also a strong reason to come back every day ("your move"), which helps retention and ad income.

## Goal
Two friends play a turn-based game of chess in the app: one sends a challenge link, the other accepts, and each gets a notification when it is their move. No chat, no public names, nothing to moderate.

## Users
- Any player of any level, from the Play tab (FC-D7). Android only (FC-D4).
- Out of reach: the web version, strangers (no matchmaking), players under 13 (the app is 13+).

## Decisions
| # | Decision | Source |
|---|---|---|
| FC-D1 | Turn-based friend challenges by invite link, with a small server (option B) | Suresh, 2026-11-24 |
| FC-D2 | Backend: Firebase on the pay-as-you-go Blaze plan (sign-in, database, move-check functions, push). A budget alert at $5 a month. Suresh owns the Firebase project and adds the card (checkpoint: costs money) | Suresh, 2026-11-24 |
| FC-D3 | Identity: anonymous, no sign-in. The app gets a hidden ID on the first challenge. Reinstalling or a new phone loses open challenges unless Android restores the app's backup (FC-D30); finished games stay in the phone's history | Suresh, 2026-11-24 (changed 2026-11-25, FC-D30) |
| FC-D4 | Android only. The web version stays fully offline | Suresh, 2026-11-24 |
| FC-D5 | Names: the server stores no names. Each player labels the opponent with a nickname that only their own phone sees | Suresh, 2026-11-24 |
| FC-D6 | 3 days per move. A reminder push when 1 day is left. A player who runs out of time loses | Suresh, 2026-11-24 |
| FC-D7 | Everyone can use it, from the Play tab, at any level. Beginner Home does not change | Suresh, 2026-11-24 |
| FC-D8 | A finished friend game goes into the game history with the usual review, unrated, and the record against that friend (won-lost-drawn) shows on the friend's row | Suresh, 2026-11-24 |
| FC-D9 | Invites: the challenger picks White, Black or Random, then shares a link (WhatsApp or any app). An invite can be used once and expires after 7 days. The link opens the app if installed; otherwise a page on hnchennai.github.io says how to get it | Claude, approved by Suresh 2026-11-24 |
| FC-D10 | In a friend game there are no hints, no engine bar and no coach comments until the game ends (fair play). The review afterwards has everything | Claude, approved by Suresh 2026-11-24 |
| FC-D11 | Game actions: move, resign, offer a draw, accept or decline a draw. No takebacks. Normal chess endings (checkmate, stalemate, repetition, 50 moves, too few pieces) end the game automatically | Claude, approved by Suresh 2026-11-24 |
| FC-D12 | At most 10 friend games open at once | Claude, approved by Suresh 2026-11-24 |
| FC-D13 | Every move is checked by the server against the rules and whose turn it is, so a modified app cannot fake a move. Moves need the internet; offline, the app says the move will send when back online | Claude, approved by Suresh 2026-11-24 |
| FC-D14 | Push text is generic: "Your move in a friend game" (the server does not know the nickname). Notifications go through Firebase Cloud Messaging; the app asks for notification permission the first time a challenge is sent or accepted | Claude, approved by Suresh 2026-11-24 |
| FC-D15 | Ads follow the constitution: never during a friend game; the banner may show on the end card after it, as for any game | Constitution |
| FC-D16 | Server data: the anonymous ID, the push token, and each game's moves and state. Finished games are deleted from the server after 30 days (the phone keeps its copy). Settings has "Delete my friend game data", and the website has a page explaining how to ask for deletion (Play requires this) | Claude, approved by Suresh 2026-11-24 |
| FC-D17 | Deleting your friend game data while games are open counts as resigning them: each friend gets a win | Suresh, 2026-11-24 |
| FC-D18 | "Cancel invite" on an invite nobody has accepted yet, so it stops counting toward the 10 open games | Suresh, 2026-11-24 |
| FC-D19 | Spending guard: the $5 budget email alert plus the server instance caps. No automatic billing shut-off | Suresh, 2026-11-24 |
| FC-D20 | `google-services.json` is committed to the public repo (it holds no secret); safety comes from deny-all Firestore rules, API key restrictions and App Check. Data safety says there are no accounts and gives the deletion page URL | Claude (technical), 2026-11-24 |
| FC-D21 | A friend game that reaches 600 plies (300 moves each) ends automatically as a draw, reason "move limit" | Suresh, 2026-11-24 |
| FC-D22 | When a player deletes their friend game data, a game already past its deadline ends on time (the side that ran out of time loses), as the timer job would have ended it. Every other open game counts as a win for the friend (FC-D17) | Suresh, 2026-11-24 |
| FC-D23 | The wording in "Wording" below (approved list) is used exactly as written, in the app and on the website. Any other text a slice needs is proposed there and used until Suresh approves or changes it. No em dashes anywhere | Suresh, 2026-11-25 |
| FC-D24 | The real Firebase config and the Play signing fingerprints are not available yet. Until they are, the app's `fconfig.js` (project id, API key) and the website's `assetlinks.json` (two fingerprints) hold clearly marked PLACEHOLDERS, the app refuses every friend server call while they are placeholders, and the launch switch `Friends.CONFIG.live` stays off. No test ever calls a real Firebase host (the app's part ended by FC-D38) | Suresh, 2026-11-25 |
| FC-D25 | The 8 lines proposed in FC3 are approved as written (the Random line, "optional, stays on this phone", the time-left forms, own link, 20 a day, other failure, "Close", the website line), with the time-left rule of FC-D26 | Suresh, 2026-11-25 |
| FC-D26 | Time left never overstates. 48 hours or more: whole days rounded down ("2 days left"). Under 48 hours: whole hours rounded down ("25 hours left", "5 hours left", "1 hour left"), then "under 1 hour left", then "no time left" | Suresh, 2026-11-25 |
| FC-D27 | The Challenge sheet starts on the colour used last time, Random the first time (kept on the phone, in the friend store) | Suresh, 2026-11-25 |
| FC-D28 | The challenger names the friend from the row once the friend has accepted ("Name your friend", same rules). Built in FC4 with the game screen | Suresh, 2026-11-25 |
| FC-D29 | Nicknames and the record against each friend stay on this phone only, never in the cloud save: they live in the device-only friend store (`suresh-chess-coach.friends.v1`), not in the profile. The profile stays v5. Finished friend games still go into the game history (`prof.games`) in FC4 | Suresh, 2026-11-25 |
| FC-D30 | Android's automatic backup may restore the friend store, so a restored backup brings open friend games back. If two phones share an ID, the one that sent `hello` last gets the pushes. No backup rules change | Suresh, 2026-11-25 |
| FC-D32 | All lines proposed in FC4 are approved as written (the friend board's title, Offer draw, Resign, Decline, Save, "Resign this game?" with Resign and Keep playing, the three draw lines, the end card's win, loss and draw lines, the history row, the review lines) | Suresh, 2026-11-25 |
| FC-D33 | "Name your friend" shows on a row (and the friend board) whenever this phone has no nickname for that friend, for the challenger or the acceptor. This widens FC-D28 | Suresh, 2026-11-25 |
| FC-D34 | The history row says "vs a friend" when there is no nickname | Suresh, 2026-11-25 |
| FC-D35 | A waiting move shows "Not sent yet, 5 hours left" (FC-D26's time-left part after "Not sent yet, "), on the row and the board | Suresh, 2026-11-25 |
| FC-D36 | Finished friend games go into the game history and the cloud save like engine games (the result and the anonymous friend key, no name). Nicknames and the W-L-D record stay on the phone (FC-D29 unchanged) | Suresh, 2026-11-25 |
| FC-D31 | The busy line "One moment." is approved: shown and read out while Share link, Accept or Cancel invite runs and while a challenge link loads, next to a spinner on the button | Suresh, 2026-11-25 |
| FC-D37 | The `LICENSE-EXCEPTION` change is approved exactly as drafted in tech spec section 13: it names the Firebase Android SDKs for Cloud Messaging and App Check (`com.google.firebase:firebase-messaging`, `firebase-appcheck`, `firebase-appcheck-playintegrity` and the Firebase libraries they depend on), the Google Play Integrity library, and the Google Play services libraries those depend on (`com.google.android.gms:play-services-*`). Adding `firebase-messaging` 25.0.1 through `@capacitor/push-notifications` 8.1.3 is approved (a checkpoint like an ads SDK). The constitution's licence line names the same list, citing this decision; nothing else in the constitution changes in FC5 (the offline exception waits for Suresh, before FC6). The draft was written before D2, so the exception and the constitution line keep DP-D14's Google Play In-App Review Library and Google Play Core Common library (confirmed, FC-D39) | Suresh, 2026-11-26 |
| FC-D38 | The real Firebase project exists: `fconfig.js` holds project id `chess-coach-100` and its Web API key (public client config, FC-D20; the key is limited to the six APIs in `functions/README.md` step 10), and `config/google-services.json` (project `chess-coach-100`, app `com.suresh.chesscoach`) is committed. This ends the FC-D24 placeholders for the app only; the website's `assetlinks.json` fingerprints stay placeholders until FC6. The launch switch `Friends.CONFIG.live` stays off. Tests still never call a real Firebase host | Suresh, 2026-11-26 |
| FC-D39 | `LICENSE-EXCEPTION` and the constitution's licence line keep "the Google Play In-App Review Library and the Google Play Core Common library it uses" (DP-D14) alongside the section 13 Firebase draft. The merged text as in commit 3e6a1d5 is approved | Suresh, 2026-11-27 |
| FC-D40 | The Settings licence credit (`src/body.html`, DP-D16) ends: "...Google Play In-App Review and Google Play Core Common, Firebase Cloud Messaging and App Check, Google Play Integrity, and the Google Play services libraries they use." | Suresh, 2026-11-27 |
| FC-D41 | If notifications were allowed and later turned off (by the player in Android settings, or by Android for an unused app), the app asks once more on the next Challenge or Accept, never at start. A player who answered "Don't allow" is never asked again. This also covers the app being killed while the system dialog was open | Suresh, 2026-11-27 |
| FC-D42 | FC6 is split. FC6a: Delete my friend game data, the Friend game ID line, the website deletion page and privacy section, the constitution amendment. FC6b (after the Play Console account exists, waiting on D-U-N-S): App Check with Play Integrity (monitor, then enforce), the real `assetlinks.json` fingerprints, Data safety and content rating, launch switch on | Suresh, 2026-11-28 |
| FC-D43 | The constitution amendment in tech spec section 13 is approved as drafted (the offline exception, the Security and privacy line, the Engineering rules line) and applied word for word | Suresh, 2026-11-28 |
| FC-D44 | After a delete the phone keeps the nicknames and the W-L-D records in the friend store (FC-D29), so history rows still say "vs Priya (friend)". Only the ID, the refresh token (once deleteMe returns ok), the push token, the open games and the rest of the ID-bound state go. "The rest of the friend store" in tech spec section 9 means everything except `friends` (and the phone-only `col` and `test`) | Suresh, 2026-11-28 |
| FC-D45 | The FC6a wording (Wording, "Proposed in FC6a, approved on 2026-11-28") is approved and used letter for letter | Suresh, 2026-11-28 |
| FC-D46 | `delete.html` and the privacy page do not say the games are deleted at once. `delete.html` "What is deleted": "Your friend game ID.", "Your push token.", "Your games are no longer linked to you. They are deleted 30 days after they end. Your open games end for your friends." The privacy section's matching line says the same in its own words. No server change | Suresh, 2026-11-28 |
| FC-D47 | Games a delete forfeits do not go into the deleting player's history or W-L-D record. Only games that really finished (and were synced) are recorded | Suresh, 2026-11-28 |
| FC-D48 | All new website text on `crew/fc6-delete` is approved as written (headings, reworded list and timing lines, short-version bullet, meta descriptions, Last updated date, README), with FC-D46's fix and the fix round 1 wording nits. The website PR is merged with FC6b | Suresh, 2026-11-28 |
| FC-D49 | As built: a tap when only an unfinished delete is left retries at once with no confirm step and the old ID line stays; automatic retries after 1 s and 3 s and on `online`; opening Settings offline with a delete pending shows the no-internet line at once | Suresh, 2026-11-28 |

## Wording
Approved by Suresh, 2026-11-25 (FC-D23), letter for letter:
| Where | Text |
|---|---|
| Play card title | Friend games |
| Play card button | Challenge a friend |
| At 10 open games (under the disabled button) | You have 10 friend games open. Finish one to start another. |
| Challenge sheet | Play as; White / Black / Random; button Share link |
| Share text (written on the phone) | Play chess with me in Chess Coach: <link> |
| Row lines | Your move, 2 days left / Their move / Waiting for your friend, until 1 Dec / Not sent yet (with the time left, FC-D35: Not sent yet, 5 hours left) |
| Row record | W 2 · L 1 · D 0 |
| Row name | the nickname, or Friend |
| Waiting row button | Cancel invite (FC-D18) |
| Accept sheet | A friend challenges you; You play White (or Black); Name your friend (optional, stays on this phone); buttons Accept and Not now |
| Bad, used, cancelled or expired link | This challenge is no longer valid. |
| No internet | Friend games need the internet. Try again when you are online. |
| Website page | A friend challenged you to chess; buttons Get Chess Coach on Google Play and Open in Chess Coach |
| Settings (test builds, switch off) | Friend games (test) |

Approved on 2026-11-25 (FC-D25), proposed in FC3:
| Where | Text |
|---|---|
| Accept sheet, a Random invite | Your colour is picked at random. |
| Accept sheet, under "Name your friend" (a small line) | optional, stays on this phone |
| Time left (FC-D26) | Your move, 2 days left (48 hours or more, days rounded down; just after a move it is just under 72 hours, so 2 days) / Your move, 47 hours left ... Your move, 1 hour left (hours rounded down) / Your move, under 1 hour left / Your move, no time left |
| Opening your own link | This is your own challenge. Send the link to a friend. |
| The 20 challenges a day limit | You have sent 20 challenges today. Try again tomorrow. |
| Any other server failure | Something went wrong. Please try again. |
| Waiting row, second button | Share link (the approved button text, reused to send the same link again) |
| Sheet close button (screen readers only) | Close |
| Website page, line under the title (also the link preview text) | Install Chess Coach from Google Play, then tap the link again. |

Approved on 2026-11-25 (FC-D31), proposed in fix round 1:
| Where | Text |
|---|---|
| While a call runs (Share link, Accept, Cancel invite, the Accept sheet loading): the status line under the buttons, also read by screen readers, next to a spinner on the button | One moment. |

Proposed in FC4 and approved on 2026-11-25 (FC-D32); the app's own lines are reused where they fit:
| Where | Text |
|---|---|
| Friend board, mode bar (wide) and Close bar (phones), first line | Friend game vs Priya (no nickname: Friend game); second line: the row's line (Your move, 2 days left / Their move / Not sent yet, 5 hours left, FC-D35), then the end card's title |
| Friend board, the opponent above the board | the nickname, or Friend |
| Friend board, buttons | Offer draw; Resign |
| Resign, the confirm step | Resign this game?; buttons Resign and Keep playing (the app's own) |
| A draw offer from the friend | Your friend offers a draw.; buttons Accept (approved) and Decline |
| A draw offer I made | You offered a draw. |
| Offer refused by the server (one offer per own move) | You can offer a draw again after your next move. |
| Name your friend (row and board button, sheet title and field) | Name your friend (approved), optional, stays on this phone (approved), buttons Save and Not now (approved) |
| End card, a win | Checkmate. You win! (the app's own) with Great finish. Review it. (the app's own); You win! with Your friend resigned. / Your friend ran out of time. / Your friend left the game. |
| End card, a loss | Checkmate (the app's own) / You resigned / Out of time, each with Your friend wins this one. Review it to find the turning point. |
| End card, a draw | Draw with You both agreed to a draw. / The same position came up three times. / 50 moves without a capture or pawn move. / Not enough pieces left to checkmate. / The game reached the move limit.; Stalemate with No legal moves and no check, so it's a draw. (the app's own lines) |
| End card buttons | Review this game; Home (the app's own) |
| History row | 25 Nov · vs Priya (friend) · White; no nickname: vs a friend (FC-D34) |
| Review of a friend game, the friend's moves | Your friend's move; Your friend played e5; Here is what the move does. |

Proposed in FC6a, approved on 2026-11-28 (FC-D45):
| Where | Text |
|---|---|
| Settings button | Delete my friend game data (FC-D16) |
| Settings line | Friend game ID: 1a2b3c4d (the first 8 characters of the uid) |
| Confirm step title | Delete your friend game data? |
| Confirm step line | Your open friend games end, and your friends win them. Your game history stays on this phone. |
| Confirm buttons | Delete; Keep my data (focus on Keep my data) |
| While it runs | One moment. (FC-D31) |
| Done | Your friend game data is deleted. |
| Offline | Friend games need the internet. Try again when you are online. (approved) |
| Other failure | Something went wrong. Please try again. |

Proposed in FC6a for the website (branch `crew/fc6-delete`), approved on 2026-11-28 (FC-D48) with FC-D46's change to "What is deleted" and the fix round 1 nits. The privacy section "Friend games (Android app only)" and `delete.html` follow tech spec section 13's drafts; these lines are new:
| Where | Text |
|---|---|
| Privacy, The short version (new bullet) | If you play a friend game, our friend game server keeps a random ID, a push token and that game's moves. No names. You can delete this data at any time. |
| Privacy, What stays on your phone (changed) | We do not have a server that receives this data. The chess engine runs on your phone, so your moves against it are not sent anywhere. The one exception is friend games, below. |
| Privacy, Deleting your data (changed and new) | Everything else the app saves is on your phone. (rest unchanged) / Friend game data is on our friend game server. To delete it, open Settings in the app and tap Delete my friend game data, or email us as explained in How to delete your friend game data. Uninstalling the app does not delete it; an unused ID is deleted after 60 days. |
| delete.html, under the title | For the Chess Coach app for Android on Google Play (package com.suresh.chesscoach), published by Chess Coach. |
| delete.html, after What is deleted | Your game history stays on your phone. (the approved confirm line's second sentence) |
| delete.html, What is deleted (FC-D46) | Your friend game ID. / Your push token. / Your games are no longer linked to you. They are deleted 30 days after they end. Your open games end for your friends. |
| Privacy, Friend games (FC-D46) | If you delete your friend game data, your ID and push token are deleted, your games are no longer linked to you, and they are deleted 30 days after they end. |
| delete.html, timing (fix round 1) | Games end after 3 days without a move, and are deleted 30 days after they end. / Unused IDs are deleted after 60 days. |
| Link to delete.html (fix round 1, one text everywhere) | How to delete your data |

## Scenarios
1. **Invite.** Priya taps Challenge a friend on Play, picks Random, and shares the link to Ravi on WhatsApp. Her Play tab shows the game as "Waiting for your friend", with an expiry date 7 days ahead.
2. **Accept.** Ravi has the app. He sees Priya's WhatsApp message with the link (the message text is written on Priya's phone and never stored on the server). He taps the link, the app opens on "A friend challenges you", he taps Accept and names the opponent "Priya". Colours are set; White moves first.
3. **No app.** Meena taps a link without the app installed. The page on hnchennai.github.io tells her to install Chess Coach from Google Play, then tap the link again.
4. **Your move.** Ravi moves at 9 am. Priya gets "Your move in a friend game". She opens it from the notification and the board shows Ravi's move.
5. **Time.** Priya does not move for 2 days: a reminder push. After 3 days without a move she loses on time; both phones show the result and the game goes into history.
6. **Fake move.** A modified app sends an illegal move or a move out of turn. The server rejects it and the game does not change.
7. **Draw offer.** Ravi offers a draw. Priya sees it with Accept and Decline; she declines and the game goes on.
8. **Offline.** Priya moves with no internet. The move shows as "Not sent yet" and sends by itself when the phone is online again. Her clock does not stop.
9. **New phone.** Ravi reinstalls the app. His open friend games are gone (FC-D3); Priya's side shows them as waiting until they run out of time.
10. **Delete.** Priya taps Delete my friend game data in Settings. Her ID, push token and server games are deleted; open games end for her opponents as abandoned (a game where someone had already run out of time ends on time instead, FC-D22). Her phone history stays.
11. **Web.** On the web version there is no Challenge a friend button.

## Acceptance criteria (to refine in the tech spec)
1. An invite link creates exactly one game, can be accepted once, and expires after 7 days.
2. The server accepts only legal moves by the player whose turn it is, and only within 3 days of the last move.
3. Both phones show the same position and result.
4. Push arrives for: your move, draw offer, 1 day left, game over. Nothing else.
5. No names or free text are stored on the server; nicknames live only on the phone.
6. No hints, engine bar or coach lines during a friend game.
7. A finished friend game is in history, unrated, with review, and counts in the friend's record.
8. No ads during a friend game; all other ad rules hold.
9. Delete my friend game data removes the player's server data.
10. Everything else in the app still works offline.

## What changes beyond code (each needs Suresh)
- **Constitution amendment:** "The app works fully offline" gets one exception: friend challenges need the internet. Also: no chat, no public names, the server holds only an anonymous ID, push token and games.
- **Licence:** Firebase push and the Google Play services it needs are not GPL. The GPL "additional permission" in the licence (today: the ads SDK and Play Billing) must also name these libraries.
- **Privacy policy:** a new section on friend games (what the server stores, 30-day deletion, how to delete).
- **Play forms:** data safety adds User IDs (anonymous), Device or other IDs (push token) and App activity (game moves), collected for app functionality, not shared, deletable. Content rating: "users interact" becomes Yes.
- **Firebase project:** Suresh creates it in his Google account, Blaze plan with a $5 budget alert, region Mumbai (asia-south1).

## Out of scope
- Chat, emoji reactions, public profiles, matchmaking with strangers, ratings between friends, live games with clocks, tournaments.
- Friend games on the web version.
- Moving games to a new phone (a later Play Games link could do it).

## Assumption register
- Confirmed by Suresh: FC-D1 to FC-D8, FC-D17 to FC-D19, FC-D21, FC-D22 (2026-11-24); FC-D23 (the approved wording) and FC-D24 (placeholders until the real Firebase config and fingerprints exist) (2026-11-25).
- Technical, orchestrator (FC3, tech spec open question 4): the invite link is `https://hnchennai.github.io/c/?c=<code>`, served with HTTP 200 by `c/index.html`.
- Confirmed by Suresh, 2026-11-25 (fix round 1): FC-D25 to FC-D30 (the FC3 proposals, time left rounded down, the last colour first, naming from the row in FC4, nicknames and records on the phone only, backups).
- Confirmed by Suresh, 2026-11-25 (fix round 2): FC-D31, "One moment." for a call in progress.
- Confirmed by Suresh, 2026-11-25 (FC4 fix round 1): FC-D32 to FC-D36 (the FC4 wording, naming on any unnamed row, "vs a friend", the time left on a waiting move, friend games in the history and the cloud save).
- Confirmed by Suresh, 2026-11-26 (FC5): FC-D37 (the licence exception as drafted in tech spec section 13, and `firebase-messaging` 25.0.1 through `@capacitor/push-notifications` 8.1.3) and FC-D38 (the real Firebase project `chess-coach-100` in the app; the website's fingerprints stay placeholders until FC6; the switch stays off).
- Confirmed by Suresh, 2026-11-27 (FC5 fix round 1): FC-D39 (the merged licence exception keeps DP-D14's two libraries) and FC-D40 (the Settings credit names Firebase Cloud Messaging and App Check and Google Play Integrity).
- Confirmed by Suresh, 2026-11-27 (FC5 fix round 2): FC-D41 (after notifications are turned off, ask once more on the next Challenge or Accept; never after "Don't allow").
- Confirmed by Suresh, 2026-11-28 (FC6a fix round 1): FC-D46 (no claim that games are deleted at once), FC-D47 (forfeits not recorded), FC-D48 (the website text, merged with FC6b), FC-D49 (retry behaviour as built).
- Confirmed by Suresh, 2026-11-28 (FC6a): FC-D42 (FC6 split into FC6a and FC6b), FC-D43 (the constitution amendment as drafted), FC-D44 (a delete keeps nicknames and records), FC-D45 (the FC6a wording).
- Proposed by Claude, approved by Suresh on 2026-11-24: FC-D9 to FC-D16 and the beyond-code changes.
- Verified by tool: none yet; Firebase pricing, the Blaze free quotas and the Play deletion rule are checked in readiness.

## Open questions
- None.
