# Polish, U5 (product spec)

Size: M, one slice, one PR. Status: approved by Suresh, 2026-12-07.
Source: the UX review of 2026-12-03 and the nits logged during FS1, FS2, U2, U3, U4.
Base: origin/main 0dd3e92 (all of FS1, FS2, U0, U2, U3, U4 merged).

## Goal
Nothing on a 360 wide phone is cut, hidden or jumpy; keyboard and screen reader users never lose their place; small confusions are gone. No new features.

## Decisions
| ID | Decision | Source |
|---|---|---|
| U5-D1 | Under 400 px wide the view button shows "3D" / "2D"; wider screens keep "3D view" / "2D view". Its accessible name is always the full words | Suresh, 2026-12-07 |
| U5-D2 | The in-app credit for the 3D marble set adds "original assets by Moeen Sayed and Mujtaba Sayed for SideFX", as in the README | Suresh, 2026-12-07 |
| U5-D3 | The first-open Play card title "Ready when you are" becomes "Welcome"; its sentence stays | Suresh, 2026-12-07 |
| U5-D4 | Every set note that mentions 3D ends "Full 3D characters in 3D view." (Royal Ivory changes from "figures") | Suresh, 2026-12-07 |
| U5-D5 | Scope: fixes plus light finish (hover states, cheer stars spread). Not in U5: set picture in the Home row, 3 to 4 picker columns on wide screens, sharper pictures | Suresh, 2026-12-07 |
| U5-D6 | The note under the set grid starts with the set's name ("Ramayana: Rama's army ...") and holds a fixed height so nothing below it moves on a pick. Existing words only | Decided by Claude, told to Suresh |
| U5-D7 | Where "Solved!" shows twice on one screen, the message title keeps it and the other place does not repeat it | Decided by Claude, told to Suresh |
| U5-D8 | "Pinch to zoom" in the 3D gesture line shows only on touch devices; mouse users get the existing words without it (no new words) | Decided by Claude, told to Suresh |

## New wording
"3D", "2D" (narrow button), "Welcome", the credit names. Nothing else. If a fix seems to need other new words, stop and ask.

## Acceptance criteria
A. Space (360x800, 360x568, 320 wide with 130% text; light and dark)
1. Close bar titles and the full screen top line name are not cut where a shorter layout can fit them; if a name must be cut it ends in an ellipsis and its full text is the accessible name. The "»" never wraps to its own line.
2. The view button follows U5-D1.
3. Rani's bubble is not cut in full screen at 360x568.
4. The verdict card fits inside the screen at 320 wide with 130% text (no sideways scroll).
5. The 3D gesture line does not cover the near-row file letters.
B. Accessibility and focus
6. Board coordinates meet 4.5:1 contrast on every set's light and dark squares, light and dark theme.
7. With reduce motion the eval bar does not animate.
8. Reset view is announced to screen readers (existing words).
9. Resizing from phone to wide does not move focus to the tab bar; a keyboard quiz answer on wide keeps focus on a sensible control (the next action).
10. The focus ring on the open stage title does not touch the next line.
11. U5-D8.
C. Clarity
12. U5-D6: the note names its set; picking a set with a longer or shorter note moves nothing below it (0 px at 360 and 1280).
13. In full screen during a lesson the player can read the lesson goal again (existing control or the top line; no new words).
14. After the winning move in a game, the coach shows the existing end message and no stale tip; at game end the bubble does not sit below the end card where it is cut off.
15. After the board is rotated (flip), the hint or last-move arrow is drawn again in the right place.
16. If 3D fails to start, the player sees the existing failure note and the 2D board stays usable (verify, fix if not).
17. On wide screens a lesson's drill opens in the lesson flow, not on the Train tab (verify the reported bug first; if the behaviour is by an earlier decision, report instead of changing).
18. U5-D3, U5-D4, U5-D2, U5-D7.
D. Finish
19. Set tiles, the Home "Coach and pieces" row and the fold buttons have a hover state on devices that hover (no change on touch).
20. On upright phones the cheer stars sit in free space around the board (not in one row over Rani's bubble) and still never cover a square, button, word or picture.
21. Layout shift at load on 1280 wide: measure; fix if cheap (reserve space), else report the number.
E. Code only
22. board3d material cache key includes metalness. The u4 request-log test does not let font URLs through.
All: no console errors, no new network calls, Beginner Home unchanged, every existing suite still green.

## Out of scope
New features, card order, the three extras in U5-D5, FC6b.

## Assumption register
- U5-D6, D7, D8 use only existing words. Told to Suresh.
- Items 16, 17, 21 are verify-first; a report is an acceptable outcome if the app is already right or the fix is large.
