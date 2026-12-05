# Cyber Terminal Academy

Live app: https://yongjinjiang.github.io/cyber-security-middle-school/

A browser-only Linux learning game for middle-school students and teachers. Learn what commands mean, notice their effects in a live file tree, solve eight fictional CyberLab missions, flip through illustrated command slides, practise keyboard tricks, secure pretend computers in a CyberPatriot-style Hardening lab, and explore remainder puzzles in Fun math.

## Run locally

Use Node.js 22.12+ (Node 22 LTS recommended) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). Works in modern Chrome and Edge on Windows/macOS, with a responsive tablet/mobile layout.

```sh
npm run build
npm run preview
```

`dist/` contains the entire static production app. No backend, credentials, API keys, or runtime server are required. Fonts are bundled with the app and served from the same origin, with system-font fallbacks. No third-party font requests are made.

## Learners on a shared device

The welcome screen asks only for a first name or nickname; numbers are allowed, such as `Sonya1` for a separate demo learner. Press Enter or **Start Learning** to begin. **Switch learner** in the header opens the same welcome form; entering an existing first name restores that learner’s work. Cancelling returns to the current workspace.

A centralized `UserProfile` contains `displayName` and a normalized, safe `username`. The profile determines prompts, home paths, initial files, examples, quizzes, and mission predicates. Usernames are lowercase ASCII letters/digits; spaces and punctuation are removed, accents are normalized, and names without ASCII letters use `student`. Distinct names with the same normalized username receive suffixes to avoid save collisions. The same first name, ignoring capitalization, intentionally reopens the same local learner; children sharing a first name on one device can use distinct first-name nicknames.

Storage is entirely device-local:

- `cyberlab.profile.current`: active learner profile.
- `cyberlab.profiles`: local learner directory.
- `cyberlab.student.<username>.state`: one atomic save containing that learner’s progress, files, history, and profile metadata.
- `cyberlab.student.<username>.shortcuts`: which keyboard tricks that learner has discovered.
- `cyberlab.student.<username>.final-test`: that learner's timed test, selected answers, current question, review location, and final score/time snapshot.
- `cyberlab.student.<username>.hardening`: that learner's Hardening lab images (settings changed, forensics solved, answer key open).

Reset progress affects only the active learner and keeps their name. Switching clears temporary terminal input and quiz feedback before restoring the selected learner’s save. If localStorage is blocked/full, separate workspaces remain usable in the current tab, with a saving-unavailable notice; they will not survive closing/reloading the tab.

## Final test

Open **Final test** in the header (or `#final-test`), or use the card on the Academy home page. Each learner chooses when to begin a 20-question, four-choice test covering all 16 supported commands, paths, listing options, and echo redirection. One answer is correct per question. Each correct answer earns one point; incorrect and unanswered questions earn zero. Test scores are separate from XP and lesson mastery.

The test lasts **30 minutes from Begin**, including time spent visiting other learning tabs, the Field guide, the helper REPL, another learner, or outside the app. A countdown stays visible throughout the workspace. Answers are saved as they are selected. The original deadline, current question, and answers survive refresh and learner switching. On expiry the app automatically locks and grades the saved answers; if the page was closed or suspended, it applies that deadline when reopened, with time spent capped at exactly 30:00. Like all browser-only saves, the timer uses the device clock and is not an invigilated assessment.

Questions appear one at a time. Previous/Next and numbered question buttons work during the test and during review. Learners can change answers before submission, with no correctness feedback until they finish. Manual submission confirms the unanswered count. Afterwards, the Academy home page and test summary show the final score, percentage, and time spent. Review shows the learner's answer, the correct answer, and an explanation for every question. Visiting resources preserves the current test/review screen and question.

**Open practice REPL** under any question opens an independent simulated terminal. Its files, command history, unfinished input, and open state stay in place while navigating learning tabs or questions. **Reset helper** restores only that sandbox. Reloading, switching learners, or resetting progress clears the helper; saved test answers and results remain unless progress is explicitly reset. Helper commands never change mission files, XP, lesson mastery, or keyboard-trick discovery.

One final attempt is retained per learner, with no separate retake button. The confirmed **Reset progress** action explicitly clears that learner's test along with their Academy progress, so a new test can begin. Other learners' tests stay intact. Browser windows on the same origin listen for test-save changes and read the latest save before writing, preserving a submitted result against stale answers. This is device-local storage, with no accounts or cross-device synchronization. If storage is blocked, the current tab keeps separate learner attempts in memory and displays a warning.

The paper has a stable bank version and question IDs. Incompatible unfinished papers are cleared with a notice; submitted score/time snapshots from older banks are preserved, with review disabled when the original question bank is unavailable. Question data and state transitions live in `src/data/finalTest.ts` and `src/data/finalTestState.ts`; `useFinalTest` owns persistence and the deadline outside the routed view. Only the small countdown display updates each second.

**V1 migration:** The old `cyber-academy-v1` save is retained as a backup and copied only into its original Sonya profile. It is never assigned to a new student. Entering that original first name restores its work; onboarding does not automatically select it. Hardcoded original-name references exist only in this compatibility migration and its tests.

No emails, last-name fields, passwords, ages, accounts, analytics, or learner-data requests are used. As with the original app, the static site itself must load once; onboarding, switching, and the simulated shell then operate without a connection. Browser saves are not accounts or access-controlled records.

## Learning features

- Fifteen lessons (pwd, ls, cd, paths with `/ ~ ..`, mkdir, touch, cat, echo with `>`/`>>`, cp, mv, rm, whoami, ping, ssh, clear/help) covering command meanings, examples, changes, common mistakes, and quizzes with immediate explanatory feedback.
- Eight missions: **Find the hidden clue**, **Organize evidence**, **Recover the configuration**, **Investigate the logs**, **Network basics**, **Path explorer** (`..`, relative paths, `~`), **Field notes** (`whoami`, `echo >`, `echo >>`, `clear`), and **Undo an overwrite** (back up, survive a `>` accident, restore).
- Post-command reasoning checks, progressive hints, a “Why?” explanation, and a live file tree that highlights your location and changed items.
- XP: 20 per unique mission step, 15 per command lesson quiz, 10 per command reflection. Replays never duplicate XP. Four ranks are reached at 0, 200, 400, and 600 XP.
- Mission selection preserves each mission’s independent workspace. Switching missions does not carry over its files. Restart restores only that mission’s files/checklist; earned XP stays.
- Each learner’s progress, quiz mastery, command history, and virtual filesystems persist separately in localStorage on the current browser/origin. Clearing browser data removes them. Nothing syncs between devices. Reset progress has an explicit confirmation.
- Terminal shortcuts in every terminal: ↑/↓ history, Tab completion (fills the shared part and lists choices when several names match), `!!` to repeat the last command, Ctrl+C to cancel a line, Ctrl+L to clear, Ctrl+A/Ctrl+E to jump to the start/end, and Ctrl+U to erase before the cursor. A field guide has a glossary.
- **Keyboard tricks** (header → _Keyboard tricks_, or `#shortcuts`): eight challenge cards that tick themselves off when the learner uses each trick in a practice terminal. Progress is saved per learner.
- **Command slides** (header → _Command slides_, or open `#slides/cd`): one slide per command. The left side has a short history and memory tips. On the right, a sandbox terminal with one-click demo commands and a **before → after building**: `/` is the front door, top-level folders are floors, then rooms, cabinets and drawers; files are papers; `~` jumps to your own room. File changes glow or are crossed out. Commands that change no files, like `pwd`, `cat`, `ping` and `echo`, get a matching picture instead. Each slide starts from a fresh demo lab and never changes missions, XP or saved files. Use ←/→ to flip slides. Slides are plain HTML files in `src/slides/` (see its README).

## Supported commands

| Command                             | Supported behavior                                             |
| ----------------------------------- | -------------------------------------------------------------- |
| `pwd`                               | Show current path                                              |
| `ls [-a] [-l] [path]`               | List entries, hidden names, or simulated details; `-al` works  |
| `cd [directory]`                    | Relative/absolute paths, `..`, `/`, `~`, and home by default   |
| `mkdir directory`                   | Make one directory whose parent already exists                 |
| `touch file`                        | Create an empty file; keep existing content                    |
| `cat file`                          | Read one text file                                             |
| `cp source destination`             | Copy a file to a new path or existing directory                |
| `mv source destination`             | Move/rename files or directory subtrees                        |
| `rm file`                           | Remove one file                                                |
| `ping server.cyberlab.local`        | Three fictional replies; `10.0.0.15` also works                |
| `ssh analyst@server.cyberlab.local` | Switch to a separate fictional server filesystem               |
| `exit`                              | Return from the server to the saved local directory            |
| `echo text`, `whoami`               | Display text or simulated user                                 |
| `echo text > file`, `>> file`       | Write text into a file (replace), or add it as a new last line |
| `help`, `clear`                     | Command reference or clear terminal output                     |

Use quotes for names with spaces, e.g. `mkdir "school notes"`. This intentionally small teaching shell does not implement all POSIX syntax. Redirection works only with echo (`>` replaces, `>>` appends). It refuses destination overwrites, recursive copy/removal, pipelines, or chained commands. File permissions in `ls -l` are illustrative; permissions and timestamps are not modeled. Files beginning with `.` are hidden by convention, not encrypted or access-controlled.

## Safety and privacy

Commands are parsed and handled by a fixed TypeScript switch over in-browser objects. There is no `eval`, subprocess, OS shell, host filesystem access, or network implementation behind `ping`/`ssh`. Fictional network commands only update application state and print predetermined output. No accounts, analytics, or student-data backend are included. Static assets and bundled fonts load normally from the site’s own origin; names, progress, and terminal commands are never transmitted.

## Architecture

```text
src/
  engine/
    filesystem.ts       # Typed virtual files, path resolution, initial worlds
    commandParser.ts    # Small tokenizer supporting quoted arguments
    commandExecutor.ts  # Pure command execution and tab completion
  data/
    commands.ts         # Help/cheat-sheet definitions
    lessons.ts          # Fifteen lessons, quizzes, reflections, glossary
    missions.ts         # Mission steps and effect-based completion predicates
  profile/              # UserProfile, normalization, save keys, learner selection, migration
  hooks/useAcademy.ts   # Validated per-learner state, awards, mission transitions
  components/           # Terminal, FileTree, Quiz, LessonPanel, MissionPanel,
                        # SlidesView, BuildingView (before/after building diagram),
                        # ShortcutsView (keyboard tricks), HardeningView
  slides/               # One HTML file per command slide + loader
  App.tsx               # Workspace, navigation, dialogs, feedback
  styles.css            # Responsive design and reduced-motion support
```

The root App owns the active profile and passes it to the workspace; profile-aware `createShell`, `createLessons`, and `createMissions` factories use `learnerHome` as the common home-path source. The engine also receives the profile explicitly. To add a command, implement its handler in the engine and add its help/lesson data. To add a mission, add its objectives, hints, and predicates in `missions.ts`. Mission predicates inspect successful command results and resolved paths instead of comparing a typed answer string.

## Tests

```sh
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Unit tests cover path handling, filesystem operations, safe simulation boundaries, error cases, mission completion (all eight missions), every lesson example running in a fresh lab, every slide demo, echo redirection, `!!` expansion, replay awards, and serialization. Browser tests cover actual command entry, all eight missions and fifteen quizzes, the command slides, every keyboard trick, mission/quiz feedback, arrow history, Tab completion, refresh persistence, reset dialogs, network simulation, corrupt storage recovery, responsive widths, first-name onboarding, profile isolation, save collisions, legacy migration, offline use, and blocked storage. Playwright starts a local Vite server automatically if needed.

## Deploy to GitHub Pages

1. Create a GitHub repository and push this project to its `main` branch. If you use another default branch, update `.github/workflows/deploy.yml`.
2. In the repository, open **Settings → Pages → Build and deployment → Source**, and choose **GitHub Actions**.
3. Push a commit to `main`, or run **Actions → Deploy Academy to GitHub Pages → Run workflow**.
4. The workflow installs dependencies, runs unit/browser tests, builds, and deploys `dist/`. The deployment job provides the published URL, normally `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

Vite uses `base: './'`, so asset URLs work at a repository subpath, on a user Pages site, or with a custom domain. The app is a single page; the slides view uses `#slides/…` hash links, so no 404 rewrite is needed. Only `dist/` is published. This project is published from `yongjinjiang/cyber-security-middle-school`. Changes pushed to `main` are tested and deployed automatically by the Pages workflow.

## Deliberately left for version 2

A fuller shell (pipes, redirection for every command, multi-file commands), file editing, advanced permission modeling, custom missions, optional sound, and cross-device progress. No real shell or unauthorized intrusion exercises are planned.

## Hardening lab

Open **Hardening lab** in the header, or use `#hardening`. It practises the defensive half of the CyberPatriot Middle School Division: securing a deliberately insecure computer without breaking what its owners need. There are two fictional images:

- **Windows 11 · Riverbend Library front-desk PC**
- **Linux Mint 21 · Robotics club laptop**

Each image has a README (authorized admins and users, tasks, what must keep working, what is banned), two forensics questions worth 10 points each, and 16 scored items worth 5 points each, for 100 points. The scored items cover account management, password and lockout policy, security settings, insecure services, prohibited software and files, and a hidden backdoor. The settings panels name where each setting lives on a real computer (for example `secpol.msc` or `/etc/security/pwquality.conf`).

- **Scoring report:** updates live. Like the real report, it lists only what has been fixed, never what is left.
- **Penalties:** −5 each for deleting, disabling or demoting an authorized person; stopping a required service; removing a required program; deleting a work file; or setting a lockout threshold under 5.
- **Forensics first:** deleting a question's evidence file before answering it loses that question. Wrong answers cost nothing.
- **Show answer key:** lists every scored item with why it was unsafe.
- **Reset image:** restores that image after a confirmation.

Each learner's progress on each image is saved on this device. It is independent of Academy XP, and **Reset progress** does not clear it; use **Reset image**. Nothing on the learner's real computer changes. Image data, actions, scoring and save validation live in `src/data/hardening.ts`; the page is `src/components/HardeningView.tsx`. Unit tests check that the intended solution scores exactly 100, penalties, lost evidence, and corrupt-save recovery. Browser tests play through an image, reload, switch images and learners, and check narrow screens.

## Fun math

Open **Fun math** in the header, or use `#fun-math`. Puzzle 01 reproduces the supplied worksheet question: count three-digit numbers that leave remainder 7 when divided by 9 and remainder 2 when divided by 5. The five-step, grades 6–7 solution explains the first match (142), the repeating gap (45), the last match (997), and inclusive counting (20 numbers).

Learners can check candidate numbers, try an answer with targeted feedback, reveal individual solution steps, and explore the +45 pattern. The activity is client-side and does not change Academy files, missions, or XP. Activity inputs and reveal state reset when leaving the tab or refreshing; existing Academy progress stays saved. The optional teacher note links the Chinese Remainder Theorem to the RSA specification without presenting this puzzle as encryption.

Problem data and answer checking live in `src/data/funMath.ts`; the activity and solution are in `src/components/FunMathView.tsx`. Unit tests verify all 900 three-digit candidates, and browser tests cover interaction, deep links, saved-progress isolation and narrow-screen layout.
