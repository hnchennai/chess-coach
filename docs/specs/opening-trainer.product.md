# Opening trainer, part 1 (slice OT1)

Status: approved by Suresh, 2026-12-25 (answers of 2026-12-24 and 2026-12-25; "write the spec and build it").

## Problem and goal

The app has 7 opening lines and a drill. A player drills a line once and forgets it in a week.
Goal: the player's own opening lines come back for practice on a growing rhythm, so they stay in memory for good.

Part 1 is the rhythm, the picker and the due count, on today's 7 lines. Part 2 (its own slice, OT2) adds about 30
lines and Rani's one-line reason for each move, after Suresh approves the list and the text.

## Users

Whoever sees "Opening drills" on Train today. No change to levels. (Suresh, 2026-12-24.)

## Decisions

Which lines
- OT-D1. Each line is either picked ("mine") or not. Today's 7 lines start picked for everyone. (Suresh, 2026-12-24.)
- OT-D2. Under the list of lines on Train there is a button "Pick your openings". It opens a list of all lines with a
  tick each, grouped "As White" and "As Black". A tap changes the tick at once; there is no Save button.
- OT-D3. Only picked lines are in the rhythm. A line unticked keeps its place in the rhythm for when it is ticked again.
  All ticks may be off.

The rhythm (Suresh, 2026-12-24: the whole line, growing gaps)
- OT-D4. What comes back is a whole line, played from move 1 from memory, as today's drill.
- OT-D5. A picked line never tried is due now.
- OT-D6. A due line finished with no mistakes moves one step up: it is due again in 1 day, then 3, 7, 14, then 30 days,
  and stays at 30. A line never leaves.
- OT-D7. A due line finished with one or more mistakes is due tomorrow, and its steps start again from 1 day.
- OT-D8. A Hint used on a line counts as a mistake. (Suresh, 2026-12-25.)
  One mistake for each move a Hint was used on, however many taps. The Hint counts for the rhythm only: the set's
  score and a lesson's pass mark are as today. (Suresh, 2026-12-25.)
- OT-D9. Days are calendar days on this phone: due from the start of that local day (as LM-D16).
- OT-D10. A line counts only when it is finished. A line left half way changes nothing.
- OT-D11. A line that is not due can still be practised from the list. That is practice: it changes nothing in the
  rhythm, clean or not. A due line practised from the list counts exactly as from the button. (Suresh, 2026-12-25.)

On Train
- OT-D12. Train gets a button "Your openings (N)" next to "Your mistakes". N is how many picked lines are due now. With
  none due it is disabled, as "Your mistakes" is. (Suresh, 2026-12-24.)
- OT-D13. It starts a set of up to 4 due lines, titled "Your openings": the longest overdue first.
- OT-D13a. The end card's button that plays a set again: on a "Your openings" set, while lines are still due it starts
  the next up to 4 due lines. With none due it plays the same lines again as practice, as today. (Suresh, 2026-12-25.)
- OT-D14. In the list of lines, a picked line that is due shows "Due". Lines not picked stay in the list for practice,
  as today.
- OT-D15. After a line that counted, the message says when it comes back (the table below). After practice that did not
  count, the message is today's.

What it never touches
- OT-D16. No rating change. Whatever a drill counts for today (the day's activity, the streak, a lesson's pass mark)
  is unchanged. The course's own "Opening repertoire" practice in the lesson works as today; a due line finished there
  counts for the rhythm like any other finish (OT-D11).
- OT-D17. Saved in the profile, so it is backed up and merged: per line, the copy tried later wins; ticks: the newer
  choice wins. A profile from before the update reads as: 7 lines picked, none tried.
- OT-D18. Rani reads the result line aloud when "Rani reads aloud" is on, as she does for a drill today.
- OT-D19. No network call and no AI call. Works offline. No change to the ads rule.

## Wording (letter for letter, approved by Suresh 2026-12-25)

| Where | Words |
|---|---|
| Button on Train | Your openings (3) |
| Set title | Your openings |
| Button under the list | Pick your openings |
| Picker title | Pick your openings |
| Picker groups | As White · As Black |
| Mark in the list | Due |
| Clean, next gap 1 day | You know this one. I will ask again tomorrow. |
| Clean, next gap 3 days or more | You know this one. I will ask again in 3 days. (7, 14, 30) |
| With mistakes | 2 mistakes. This one comes back tomorrow. (1 mistake.) |

The title above each message stays today's ("Line complete, no mistakes" / "Line complete").

## Scenarios

1. Given Asha updates the app, then Train shows "Your openings (7)" and all 7 lines are ticked in "Pick your openings".
2. Given she taps "Your openings (7)", then a set of 4 lines starts, titled "Your openings".
3. Given she plays the first line with no mistakes, then "You know this one. I will ask again tomorrow." and the count
   is 6.
4. Given she plays the second with 2 wrong moves, then "2 mistakes. This one comes back tomorrow."
5. Given she uses Hint once on the third and plays the rest right, then "1 mistake. This one comes back tomorrow."
6. Given tomorrow she plays the first line clean again, then "I will ask again in 3 days."; then 7, 14, 30, and 30 again.
7. Given a line at 14 days is played with a mistake, then it comes back tomorrow, and a clean run after that says
   "tomorrow" again (the steps started over).
8. Given a line is not due and she practises it from the list with 3 mistakes, then nothing changes: its date and step
   are as before, and the message is today's.
9. Given she unticks "Black vs London", then it is not counted in N and never in the set; ticked again, it is where it was.
10. Given nothing is due, then "Your openings (0)" is disabled.
11. Given she leaves a due line half way, then it is still due and nothing was counted.
12. Given the phone is offline, and after a restart, all of the above holds.
13. Given two phones with the same account, when the saves merge, then each line has the state of whichever phone
    tried it later.

## Acceptance criteria

1. A profile from before the update: 7 lines picked, all due, "Your openings (7)". (OT-D1, D5, D17)
2. The picker lists every line under "As White" / "As Black" with its tick; a tap saves at once; unticked lines leave
   N and the set and keep their state. (OT-D2, D3)
3. The steps are exactly 1, 3, 7, 14, 30, 30 calendar days after clean due runs; any mistake or a Hint: tomorrow and
   back to the first step. (OT-D6 to D9)
4. An unfinished line and practice of a line that is not due change nothing. A due line counts from the list, the
   button and the lesson alike. (OT-D10, D11, D16)
5. "Your openings (N)" shows the due picked lines, is disabled at 0, and starts up to 4, longest overdue first. (OT-D12, D13)
6. "Due" marks exactly the picked due lines in the list. (OT-D14)
7. The messages are the table's, letter for letter, with singular and plural right. No em dashes. (OT-D15)
8. No rating change; the drill's other counting is as before. (OT-D16)
9. The state is in the profile: it survives a restart and a backup, and merges per OT-D17. A broken value reads as the
   start state.
10. Rani reads the result line once when the voice is on. (OT-D18)
11. Works offline, no network or AI call. Works at 360x800, 412x915 and 1280x900. Buttons at least 44px on touch. No
    console errors. Nothing else on Train moves or breaks.

## Out of scope

- New lines and Rani's reasons for moves (OT2). Single positions as cards. The player's own lines.
- Any change to who sees the drills, to the course lesson, or to how a drill is judged move by move.

## Assumptions

| Assumption | Status |
|---|---|
| Whole lines; gaps 1, 3, 7, 14, 30; a line never leaves; any mistake: tomorrow | Confirmed by Suresh, 2026-12-24 |
| 7 lines picked at the start; "Your openings (N)" button; same levels as today's drills; two parts | Confirmed by Suresh, 2026-12-24 |
| Hint is a mistake; free practice counts only when due; the wording | Confirmed by Suresh, 2026-12-25 |
| A set is up to 4 lines, longest overdue first (OT-D13) | In the question Suresh approved (4); order decided by Claude |
| Unfinished line counts nothing; unticked line keeps its state; merge rule (OT-D3, D10, D17) | Decided by Claude, delegated ("go ahead") |
| A due line finished in the course lesson's practice counts (OT-D16) | Decided by Claude, delegated |
