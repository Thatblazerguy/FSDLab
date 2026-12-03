# FSD Lab Practice

A VS Code look-alike for practising the FSD CIE lab: 15 closure exercises (C1–C15) and 14 Form + CRUD exercises (R1–R14), with real tests (visible and hidden), a real terminal and a real MongoDB. A **Guide** builds each exercise with you step by step, and a **Learn** view teaches closures, Express and MongoDB from zero, with code you can run and quizzes.

## Get it

You need **Node.js 18 or newer** (the LTS from https://nodejs.org). On Windows, also install **Git for Windows** (https://git-scm.com): it gives the app a real bash, so `sh setup.sh`, `sh start.sh` and `./test` work exactly as in the lab.

```bash
git clone https://github.com/Thatblazerguy/FSDLab.git
```

## Open it

**macOS:** double-click **Start FSD Lab.command**. The first time, macOS may ask you to confirm: right-click the file, choose **Open**, then **Open**.

**Windows:** double-click **Start FSD Lab.bat**. If Windows SmartScreen warns you, choose **More info → Run anyway**.

The first start installs the editor's packages (a few minutes, one time only) and downloads a practice MongoDB. Then the editor opens in its own window at http://localhost:4321 (Chrome on macOS, Edge on Windows, or your default browser). Keep the launcher window open while you practise, and close it to stop.

From a terminal (macOS, Windows or Linux) you can do the same:

```bash
npm run setup
npm start
```

and open http://localhost:4321.

### Windows notes

- With Git for Windows installed, the integrated terminal is Git Bash and everything works as on a Mac. Without it, the terminal is PowerShell, the tests still run (setup.sh and start.sh are run line by line), and each exercise folder also gets a `test.cmd` so `.\test` runs the tests.
- The closure exercises' `start.sh` uses `python3 -m http.server` to serve the page, like the lab. You only need it to open your page in the Simple Browser; the tests don't use it.

## What is inside

| Part | What it does |
|---|---|
| Guide | The numbered-list icon. In **Guided** mode (the default) each exercise opens here, split into 5–7 small steps: what to do, why (with a link to the lesson), a hint and a code shape if you are stuck, and **Check this step**, which runs only that step's tests. A passed step is ticked and the next one opens. When every step is done, Run Tests and Submit as usual. Click **Guided** in the status bar to switch to **Exam** mode, which works like the real lab with no steps. |
| Code Helper | The snippet icon. About 60 pieces of ready-made syntax for the lab (reading input, the page, closures, Express routes, the form, MongoDB, status codes, setup.sh), each with a short note, **Insert** at the cursor and **Copy**. It shows the topics for the open exercise; the button at the top shows every topic. In the editor, type a prefix such as `closure`, `post` or `findlt` and press Tab, then Tab again to jump between the gaps. Rest the mouse on words like `insertOne`, `textContent` or `$inc` to see what they do. Each Guide step has a **Syntax for this step** link. |
| Explorer | The files of the open exercise. Given files (`index.html` for closures, `package.json` for CRUD) are locked, as in the lab. Right-click for New File, Rename, Delete, Reset to Starter. |
| Editor | Monaco, the editor inside VS Code: highlighting, IntelliSense, formatting (⇧⌥F), find (⌘F), and JS syntax errors in PROBLEMS. **Split view** (⌘\\, or the split button at the top right of the tabs) shows two files side by side; ⌘1 / ⌘2 move between them. On Windows use Ctrl where this says ⌘. |
| Terminal | A real bash in the exercise folder, with `HOSTABLE_PORT_1=8001` and `MONGODB_URI` already set. |
| Testing | **Run Tests** runs the visible tests. **Submit** runs `sh setup.sh` and then all tests, hidden ones too, like the lab does. Each failure tells you what was expected, and gives a hint. |
| Simple Browser | Shows your running work on http://localhost:8001 after `sh setup.sh && sh start.sh` (the ▷ button in the terminal bar). |
| Exercises | All 18 exercises with your progress. ⌃R switches exercise from anywhere. The ⇄ button (or File → Open Random Exercise) picks one you have not finished. C7–C9 and R7–R9 are marked **new**. |
| Learn | The graduation-cap icon. Lessons in order (reading input, the page, closures, the closure patterns, Express, forms, MongoDB, status codes, how the lab runs your work), each with runnable examples, a quiz and the exercises that use it. Also syntax drills (fill the gap in real lab code), a cheat sheet, a random 5-question quiz, and the list of mistakes the tests catch. The lessons are Markdown files in `app/ui/learn/`. |
| Full answer on errors | When tests fail, the message has a **Full Answer** button, and a failed Guide step has **Show the full answer**. Both open the complete reference answer next to your file, with the differences highlighted (also Run → Show the Full Answer). |
| Show Reference Solution | Help menu: a side-by-side diff of the reference against your file. Use it only after trying. |

## Works the way the lab does

- Every exercise folder has `setup.sh`, `start.sh` and a `./test` script.
- For CRUD, `setup.sh` starts empty: add `npm install` or express and mongodb will not be found. The editor's own packages are kept in `app/node_modules` so your folders can't borrow them.
- The tests start your work with `sh start.sh` on a free port and a fresh, empty database each time. R6 starts with 6 stored employees, like the lab's database.
- Use `process.env.HOSTABLE_PORT_1`, `process.env.MONGODB_URI`, `client.db()` with no name, and the official `mongodb` driver (not mongoose).

## Files

- `workspace/` holds your work, one folder per exercise. Restarting never overwrites it. Deleted files and files you reset are kept in `workspace/.deleted`.
- `app/` holds the editor, the test runner and the question bank. `npm run selftest` checks that every reference solution passes, and that every starter and every planted mistake fails, and that every test belongs to a guided step. The steps are in `app/bank/guides.js`.
- `site/` is the static Learn site, generated by `npm run build:site` (see below).

## Put the Learn site online (Vercel)

The full app needs a computer that keeps a server running (terminal, MongoDB), so it cannot run on Vercel. The website can, as plain static files:

- **All 18 exercises, written and tested in the browser.** Each exercise has three tabs: *Brief*, *Write & test* (an editor with the exercise's files, **Run Tests** and **Submit**), and *Full answer*. The tests are the same ones the app runs. Closures run in a page in the browser, and Form + CRUD answers run against copies of Express and the MongoDB driver that work in the browser (`app/bank/engine.js`). They pass and fail exactly where the app's do: every reference answer passes, every starter fails, and every planted mistake is caught. When a test fails, each failure says what went wrong, links to the step that fixes it, and offers **Show the full answer**. That shows the complete answer next to your code with the differences highlighted, with **Use in my editor** (and Undo) and **Copy**.
- **Syntax drills:** 59 fill-the-gap lines of real lab code across 7 topics, with hints and *Show answer*. They are also in the app's Learn view.
- **Code helper:** every snippet from the app's Code Helper, searchable. In the website's editor, snippet prefixes + Tab and the hover notes work as in the app.
- The lessons, runnable examples, quizzes, cheat sheet and syntax reference.

Your code and progress on the website are kept in each visitor's own browser. The site is about 14 MB, mostly the editor, which loads only on the Write & test and Full answer pages.

1. Build it. This writes the `site/` folder (generated: edit `app/ui` and `app/site-src`, not `site/`):

   ```bash
   npm run build:site
   ```

2. Check it on your Mac at http://localhost:4400:

   ```bash
   npm run preview:site
   ```

3. Deploy the `site/` folder. Either:
   - **Vercel CLI:** `npx vercel deploy site --prod` (it asks you to log in the first time), or
   - **Vercel website:** push this project to GitHub, choose *Add New → Project*, import it, set **Root Directory** to `site`, **Framework Preset** to *Other*, and leave the build and install commands empty.

Run `npm run build:site` again after you change a lesson or an exercise, then redeploy. Links such as `/#/learn/closures`, `/#/learn/drills`, `/#/helper`, `/#/exercise/r7` and `/#/exercise/r7/code` open that page directly. Lesson progress and quiz scores are kept in each visitor's own browser.

## Shortcuts

| Keys | Action |
|---|---|
| ⇧⌘P | Command Palette |
| ⌘P | Go to File |
| ⌃R | Open Exercise |
| ⌘S / ⌥⌘S | Save / Save All |
| ⌘' / ⇧⌘' | Run Tests / Submit |
| ⌃\` / ⌃⇧\` | Toggle terminal / New terminal |
| ⌘B / ⌘J | Toggle side bar / panel |
