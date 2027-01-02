# Build Crew lessons: Chess Coach

## 2026-11-08 chess-coach beginner-flow slice 1 (size L)
Numbers: slices 1, blockers 3 (spec 1, data 2; first two were the same bug), should-fix 17, overridden 0, fix rounds 3 (2 builder, 1 small orchestrator), CI reds 0, corrections after gate 0, escapes 0 (checked 2026-11-17)
Slice scores: S1 = 2 of 3 so far (spec held, CI green first time, first review not clean; escape check 2026-11-17: none)
User verdict: Smooth.
- L1 [win][Phase 4] Data reviewer caught a cloud wipe: a push could land before the session's first pull. The bug existed before; the new first-launch save made it likely. Rule: any slice that adds a write on first launch or sign-in gets a sync-race review with a slow, failing and late pull. Scope: crew. Confidence: high.
- L2 [rework][Phase 4] A round-2 fix wrapped a cloud read in try/catch and treated "unreadable" as "empty", opening a new wipe path. Re-review caught it. Rule: sync error handling fails closed (retry, push nothing), never treats an error as empty data. Scope: crew. Confidence: high.
- L3 [win][Phase 0] Independent spec review found 2 blockers before any code (course start point; reinstall overwriting the cloud level). Scope: crew.
- L4 [friction][Phase 3/4] Background agents in a remote session paused while the session was idle: the builder stalled overnight and two reviewers for 40 minutes. Rule: in remote sessions keep long agent work inside an active turn, or run it in Claude Code. Scope: crew. Confidence: high.
- L5 [friction][Phase 1] The web source lived outside git (scratchpad), which blocked moving to Claude Code. Fixed by moving it to src/. Rule: Readiness checks that the source of truth is in the repo. Scope: crew.
- L6 [questions][Phase 0] Builder found 4 business gaps: what Skip does on a retake vs first run, partial skip in a bonus round, whether a manual level pick sets a rating, and a history cap vs "never lose". Rule: for every skip or cancel, ask what it does on first run vs retake. Scope: crew.
- L7 [friction][Phase 1] The Play Console account had been closed for inactivity, found only at setup time. Rule: Readiness checks third-party accounts are active before planning a slice on them. Scope: crew.

## 2026-11-08 chess-coach beginner-flow slice 2a (size L)
Numbers: slices 1, blockers 0, should-fix 11, overridden 0, fix rounds 3 (third nits only), CI reds 5 (all GitHub release downloads: sharp 504, Gradle timeout x2, Gradle 503/504 x2; 3 CI fixes), questions to Suresh 20 in 9 rounds, corrections after gate 0, escapes 0 (checked 2026-11-17)
Slice scores: S2a = 1 of 3 so far (spec held; CI not green first time; first review not clean; escape check 2026-11-17: none)
- L8 [questions][Phase 0] Reviews raised 13 business questions after the build (engine words, notation in a quiz title, accuracy %, chip tips, migrated players' Home, a hidden rating goal, strip order, Esc, win banner, course text). Rule: for any "hide X from level Y" slice, grep every string that renders X (numbers, engine names, notation) in Phase 0 and ask about each class before building. Scope: crew. Confidence: high.
- L9 [rework][Phase 3] Test fixtures only seeded players placed by the new check; every player migrated from v4 got a stage 1 Home. Rule: e2e seeds a migrated (derived) profile per level in every slice that reads level or start. Scope: crew. Confidence: high.
- L10 [win][Phase 4] Reviewers worked in detached worktrees at the reviewed commit, so the data review ran during a fix round and nobody's build or tests collided. Rule: always give reviewers a frozen worktree. Scope: crew. Confidence: high.
- L11 [friction][Phase 5] CI broke on downloads outside npm: sharp 0.32's binary and the Gradle distribution both come from GitHub releases, which returned 504 for hours while githubstatus said operational. Pinning sharp fixed one; Gradle still blocked the ship. Rule: Readiness lists every download the CI build makes and how it fails; cache the Gradle distribution; prefer packages that ship binaries on npm; add a lockfile. Scope: crew. Confidence: high.
- L12 [friction][Phase 5] The app's PR bar could not bind the PR, so CI had to be checked by hand. Scope: crew. Confidence: low.

## 2026-11-08 chess-coach beginner-flow slice 2b (size L slice)
Numbers: slices 1, blockers 0, should-fix 2 (1 test guard, judged by design; 1 sideways layout, became D51), nits 9, overridden 0, fix rounds 1, CI reds 0, questions to Suresh 12 in 5 rounds (all recommended options), business questions after the gate 3 (D49 to D51), corrections after gate 0, escapes 0 (checked 2026-11-17)
Slice scores: S2b = 2 of 3 so far (spec held; CI green first time; first review not clean; escape check 2026-11-17: none)
- L13 [win][Phase 0] Probing today's screens with seeded profiles before asking (Home starts 800px down under the board; a "Not yet" Beginner is sent to Forks, whose lessons show Nf7+ and "the Improver engine (about 1000)") made each question concrete. 11 Phase 0 answers took the recommendation, no rework. Rule: for UI slices, seed the edge profiles and screenshot today's screen before writing Phase 0 questions. Scope: crew. Confidence: medium.
- L14 [questions][Phase 3] The builder found 2 business gaps about activities already in progress: a lesson-game Continue dropping an unfinished game, and "Back to my game" ending an open lesson. Rule: for every new button that starts or resumes an activity, ask in Phase 0 what happens to an activity already running (game, lesson, puzzle set). Extends L6. Scope: crew. Confidence: high.
- L15 [questions][Phase 4] The UX review found the board pushing Continue below the fold on a sideways phone: a width-only rule (D38, up to 860px) met the letter of the decision but not its goal. Rule: write a layout decision's goal as the acceptance criterion ("Continue on the first screen") and test it at sideways phone sizes (915x412, 844x390) too. Scope: crew. Confidence: high.
- L16 [win][Phase 3] "Other levels unchanged" was proven by a fixture of Improver and Club Home text captured from the base build. Rule: when a slice must not change other users' screens, capture their rendered text from the base commit as a test fixture. Scope: crew. Confidence: medium.
- Applied: L8 (jargon grep found the Tactics notation that framed the "Not yet" question), L9 (raw v4 seeds at 700/950/1350), L10 (two frozen reviewer worktrees, moved to the fix commit for the delta review), L11 (CI downloads listed in readiness, none changed).

## 2026-11-12 chess-coach flow rework F1 + F2 (size L)
Numbers: slices 2 in one PR, blockers 0, should-fix 16 in the first review (spec 5, UX 7, data 3, plus 1 owner call), nits 13, overridden 0, fix rounds 2 (second small, 6 items), CI reds 0, questions to Suresh 21 in 7 rounds (all recommended options), business questions after the gate 13 (F-D16 to F-D33 less 5 delegated or confirmations), corrections after gate 0, escapes 0 (checked 2026-11-17)
Slice scores: F1 + F2 = 2 of 3 so far (spec held; CI green first time; first review not clean; escape check run early 2026-11-17: none so far)
- L17 [win][Phase 0] A one-page phone mockup with the new wording marked, approved before the spec, settled layout and copy in one round. No screen was redrawn after the build. Rule: for a UI slice, publish mockups with every new string tagged before writing scenarios. Scope: crew. Confidence: medium.
- L18 [questions][Phase 3/4] 13 business questions came after the gate. Most were "the same thing in another place": the board column shows on every tab, so the result card and the slot appeared beside Home; desktop puts the panel beside the board; a Beginner with Show everything on had two sources for the next step. Rule: for any new card or slot, list in Phase 0 every tab, width (phone, desktop two-column, sideways) and level state it can appear in, and ask about each. Extends L8 and L15. Scope: crew. Confidence: high.
- L19 [rework][Phase 4] "One primary button per screen" was tested only inside the Home panel, so a second primary under the board passed. Rule: count rule-of-one checks across the whole visible screen, never inside one container. Scope: crew. Confidence: high.
- L20 [rework][Phase 4] The end card's render key included profile data (the latest recorded game), so recording the game or a cloud pull re-rendered it, changed the tip and flipped the main button under the finger. The e2e waited for the record before its first read and missed it. Rule: a card's identity comes from the thing it shows, and tests for "does not change" watch from before the trigger (mutation observer), not after. Scope: crew. Confidence: high.
- L21 [win][Phase 3/4] The builder found an old bug on main (a game ended by the player's own move was recorded again at every start) and the data reviewer showed the one-line fix missed a second path. Rule: when a builder reports an existing bug, give it to the data reviewer to confirm and size before deciding. Scope: crew. Confidence: medium.
- L22 [friction][Phase 4] Two of three reviewers died on a dropped connection. Resuming them with a message kept their context and cost a few minutes. Also: only one reviewer ran e2e, so nothing collided without worktrees. Rule: on an agent failure, resume the same agent; name one reviewer as the only e2e runner. Scope: crew. Confidence: medium.
- L23 [friction][Phase 5] A notes-only push after CI went green restarted CI and blocked the S2b merge for a few minutes. Rule: after the last green run, push nothing to the PR branch; notes go in the retro PR. Scope: crew. Confidence: high.
- Applied: L9 (v4 seeds), L14 (asked what happens to a running game; D49 reused, F-D31 added), L15 (a 915x412 case), L16 (S2b's Home fixture caught the removed Next step line), L12 (the PR bar bound PR 6 this time).


## 2026-11-17 chess-coach F3a Android target + GPLv3 licence (size M)
Numbers: slices 2 (PR 8, PR 9), blockers 0 in review, 1 fault found by the owner's phone test before merge, fix rounds 1, CI reds 0, corrections after gate 0, escapes 0 so far (check due 2026-11-24)
- L24 [rework][Phase 5] The edge-to-edge inset was added to the base `.wrap` rule, but a phone-width rule lower in the file reset the padding, so the title drew under the status bar. Browser tests could not see it (the inset is 0 there). Rule: when adding a safe-area inset, grep every rule for the same selector and property across all media queries, and guard it with a source test; a platform upgrade always gets a phone test before merge. Scope: crew. Confidence: high.
- L25 [friction][Phase 5] The first PR test build could not be installed: its version (CI run number) was lower than the release already on the phone. Rule: before asking for a phone test, push the branch so the build number is above the latest release, and give the direct artifact link. Scope: project. Confidence: high.
- L26 [friction][Phase 5] "Tested, works fine" referred to the release, not the PR build. Rule: when asking for a device test, name the exact version to look for in the app and ask which version was tested before acting on the answer. Scope: crew. Confidence: medium.
- L27 [questions][Phase 0] The owner asked "why did we make it public?" after the switch. The licence choice had been explained once, several steps earlier. Rule: at an irreversible checkpoint, restate in two lines why it is being done and what it exposes, right at the point of asking. Scope: crew. Confidence: medium.

---

The entries below, from 23 Nov to 27 Dec 2026, were written on 1 Jan 2027, after the fact. Sources: the fix-round files in this folder, the commit messages and the specs. The PR texts were not read. What nobody wrote down at the time is marked "not recorded". From here on, an entry is added before the last PR of a run is merged.
Slice scores are not given below: CI results and 7-day checks were mostly not recorded, and for several slices it is open whether an approved point was changed. Where the specs do not name a size, it is judged from the work.

## 2026-11-23 chess-coach board screens: G1, G2a, G2d, G2b, G2c (size L, PRs #12 to #16)
Numbers: slices 5, blockers 1 (G2a), overridden: not recorded, fix rounds 8 (G1 2, G2a 2, G2d 1, G2b 2, G2c 1), CI reds: not recorded, corrections after gate at least 2 (D50 replaced at every width by G-D35, "Back to my game" renamed by G-D29), escapes: not checked. F3b (#11, the ads banner) went in just before: two reviews, no blocker, 2 fix rounds.
Slice scores: not given.
User verdict: not recorded.
- L28 [rework][Phase 4] G2a's blocker: after a Learn end card, the tip and the ad banner could sit over a game that was still going on. The rule asked whether an end card was up, not what was on the board. Rule: a rule for an overlay or an ad starts from what the screen holds at that moment, and is tested for every way to get there. Scope: app. Confidence: high.
- L29 [rework][Phase 4] In G1, G2a and G2b the second round repaired what the first round's fixes had broken or left behind: a piece tag cut off at the edge, a page left scrolled, a resumed drill that opened nothing. Rule: the delta review answers one fixed question first: what can happen now that could not happen before this fix? Seen since in two other apps. Scope: crew. Confidence: high.
- L30 [rework][Phase 3] Two kinds of test proved little. In G1 a limit was set just above what had been measured from one easy camera angle. In G2a waits in seconds failed on a busy machine, and in G2b a test leaned on how many times one tap redraws the screen. Rule: a limit comes from what a person can accept, and is checked at the worst view. A test waits for the event it is about, not for the clock. Scope: crew. Confidence: high.

## 2026-11-24 chess-coach Play listing and daily puzzle: F4 prep, D1, D2 (size M each, PRs #17 to #20)
Numbers: slices 3, plus a plan change (#18), blockers 0 named, fix rounds 3 (one each), with one more small review fix in D1 and in D2, CI reds: not recorded, corrections after gate 1 (the 14-day closed test became a short internal test), escapes: not checked.
Slice scores: not given.
User verdict: not recorded.
- L31 [rework][Phase 4] D1 wrote to the synced profile while Home was being drawn. Opening the app on an old device would have made its old settings win the next merge. Rule: drawing a screen never writes to a synced record. A test opens the app on a new day and checks that the record's time did not change. Extends L1. Scope: crew. Confidence: high.
- L32 [win][Phase 4] A reviewer read the store listing against the app and found claims that went too far. Rule: every claim in a listing, a landing page or a help text is checked against the running app by someone who did not write it. Scope: crew. Confidence: high.
- L33 [correction][Phase 1] The 14-day test with 12 testers was planned and written up, then dropped. It is asked of personal accounts, and the owner chose an organization account. Rule: settle the account type first, then read the store's rules for that type. Extends L7. Scope: crew. Confidence: medium.

## 2026-11-27 chess-coach small slices: D52, G3, D53 and a test repair (size S to M, PRs #25, #26, #28, #29)
Numbers: slices 3 plus #26, fix rounds 2 recorded (G3), blockers: not recorded, CI reds: not recorded, corrections after gate 1 (D52 amends D49), escapes 1, found later (D53's missed lines, L35).
Slice scores: not given.
User verdict: not recorded.
- L34 [friction][Phase 5] Three browser tests had gone stale on main by 27 Nov (#26), and one more from 14 to 24 Dec (#54). CI builds the Android app, but of the app's own 44 unit test files it runs one, and no browser test. Rule: CI runs the whole unit suite on every push, and the browser suite before a merge or once a day. Scope: crew. Confidence: high.
- L35 [escape][Phase 3] D53 took engine words and ratings out of later course text. Two lines were missed and fixed two weeks later (D54, #49). The test covered course units and one card, not the roadmap and the step texts. It is L8 again. Rule: the search for a banned word runs as a test over every text the app can show. Scope: crew. Confidence: high.

## 2026-12-01 chess-coach friend challenges: FC1 to FC5 and FC6a (size L, PRs #21 to #24, #27, #30)
Numbers: slices 6, blockers 1 (FC4, found by both reviewers), overridden: not recorded, fix rounds 13 (FC1 2, FC2 2, FC3 2, FC4 2, FC5 2, FC6a 3), CI reds: not recorded, corrections after gate at least 3 (FC-D3 by FC-D30, nicknames kept out of the cloud save by FC-D29, FC-D28 widened by FC-D33), owner decisions made after a slice was built 21 (FC-D21, D22, D25 to D36, D39 to D41, D46 to D49), escapes: not checked (the feature is behind a switch).
Slice scores: not given.
User verdict: not recorded.
- L36 [rework][Phase 0] "Delete my data" took most of five rounds (FC2's two, FC6a's three). A sign-in stays valid for an hour after the delete, so a late call could bring data back. A delete that stopped halfway had to be finished. Calls already under way at the tap had to be held. Rule: an action that cannot be undone gets a table before any code: each step, and what happens if it fails, is cut off, or meets a call already under way. Scope: crew. Confidence: high. Severe: personal data, caught before the merge.
- L37 [rework][Phase 4] FC1's sync asked for "everything after time T". A change gets its time before it is saved, so a slow save could be skipped for good. Rule: a sync cursor stays behind the clock by more than the longest write, answers may overlap, and the app keeps the higher version. Scope: crew. Confidence: high.
- L38 [rework][Phase 4] FC4's blocker: a friend's game was a new way to use the board, with many ways out, and one of them wiped an unfinished game with one tap. Rule: a new mode on a shared screen lists every way in and out, leaves through one function, and has a test per way that what was waiting is still there. Extends L14 and L18. Scope: crew. Confidence: high. Severe: lost progress, caught before the merge.
- L39 [win][Phase 3] FC3's browser tests ran the real server rules on an in-memory store behind a fake host. Rule: a fake back end in tests runs the real rules, or one contract test runs the same cases against both. Scope: crew. Confidence: high.

## 2026-12-03 chess-coach 3D character sets: nine sets, M3D to H3D (size M each, PRs #31 to #39)
Numbers: slices 9 in three days, blockers: not recorded, fix rounds: not recorded, CI reds: not recorded, escapes: not checked. The owner approved a figure sheet per set.
Slice scores: not given.
User verdict: not recorded.
- L40 [win][Phase 2] Every set followed one recipe: a cast table, an approved figure sheet, one new file, and a fixture test that the earlier sets still build exactly as before (L16). No rework is recorded. Rule: settle the recipe on the first of a series and keep it for the rest. Scope: crew. Confidence: medium.

## 2026-12-11 chess-coach full screen board, UX review and polish: FS1, FS2, U0, U2 to U7, D54 (size L, PRs #40 to #49)
Numbers: slices 10, blockers: not recorded, fix rounds 12 recorded (FS1 2, FS2 2, U2 2, U3 2, U4 1, U5 2, U6 1, none for U0, U7 and D54), CI reds: not recorded, corrections after gate 2 (Reset view moved off the 3D picture, FS-D15, and U5's criterion 3 withdrawn), escapes 2, both fixed here (U0, and the move dots in U6).
Slice scores: not given.
User verdict: not recorded.
- L41 [win][Phase 4] A UX review on 3 Dec was not tied to one slice. It gave at least 11 findings, on puzzles, Home, the set picker, text and sound, and slices U2 to U5 came from them. One: after a puzzle on a 360 by 800 phone, Next was below the screen, though L15 was already a rule. Rule: after every 8 to 10 UI slices, and before a store launch, one review walks the whole app at the smallest phone size, tied to no diff. Scope: crew. Confidence: high.
- L42 [escape][Phase 3] Hint 3's chip showed the word "undefined" (U0). Four places built the same move by hand, without the piece. Rule: one function builds each shared shape, and the browser tests fail when "undefined", "null" or "NaN" shows on a page. Scope: crew. Confidence: high. Severe: customer-facing.
- L43 [escape][Phase 4] A green move dot could not be seen on dark green marble. The owner found it on his phone. Rule: when boards, themes or skins change, screenshots show the marks on top (selected, last move, hint, dots) on the darkest and the lightest theme. Scope: crew. Confidence: high.

## 2026-12-27 chess-coach puzzle bank, voice, own mistakes, sprint, brought games, openings: P1, RS1, LM1, PS1, BG1, OT1, OT2 (size L, PRs #50 to #57)
Numbers: slices 7, plus a test repair (#54), blockers: not recorded, fix rounds 11 recorded (P1 1, RS1 2, LM1 2, PS1 2, BG1 1, OT1 2, OT2 1), CI reds: not recorded, escapes: not checked.
Slice scores: not given.
User verdict: not recorded.
- L44 [win][Phase 0] A comparison with five other chess apps on 11 Dec put numbers on the gaps (353 puzzles, no checkmate puzzles, a silent coach). The first two slices of this run, P1 and RS1, came from it. Rule: before a growth phase, measure the app against four or five others and start with the weakest numbers. Scope: crew. Confidence: medium.
- L45 [rework][Phase 4] New synced fields needed a second look at merging: an old copy that won (LM1), a clock that ran ahead (OT1). Rule: each new synced field ships with a merge table (older copy, newer copy, both changed, wrong clock, unknown value) and one test per row. Extends L1 and L2. Scope: crew. Confidence: high.
- L46 [friction][Phase 3] One test dealt a random puzzle and failed about 4 times in 100 (RS1). Rule: a test deals fixed cases. A random one prints its seed. Scope: crew. Confidence: high.
- L47 [friction][Phase 7] 47 PRs (#11 to #57) went by with no entry here, and from 26 Nov no crew file was committed. One commit names a fix-round file that is not in the repo. Rule: a run is not closed until its entry is in this file, on the last PR's branch. Scope: crew. Confidence: high.
