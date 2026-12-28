# G.A.B.Y.
**Get A Better Yield**, pronounced "Gabby". P.I.P.E.R.'s sibling, built for the person looking for the job.

Open `index.html` to use it. Sign in with the name **Demo** to try it on a made-up person's desk: a 10-year resume and 19 applications in every status, each with its description, company, salary, contacts and notes. There's no tour unless you ask for it (Take the guided tour, in Settings). Nothing in the demo is saved, and it never touches the real data; reloading the page leaves it. `?demo` in the address opens the same desk and stays there on reload. The sample jobs are in `src/scripts/09-demo-jobs.js`.

## How it works
Click G.A.B.Y. to open the chat. Type a person, company or keyword to search every record, or a command. It runs in the browser; no AI is involved.

G.A.B.Y. tops every page, with the four sections floating around her. Picking one opens it below, and scrolling to the top brings her back.

1. **RIG**: role, industry and location go to your AI, which returns a Boolean search. G.A.B.Y. puts it in the house format (quotes around every phrase, parentheses around every group, AND and OR in caps) and opens it on LinkedIn or Indeed. ZipRecruiter gets the job title and location in plain words. **Find my RIG** is for anyone who isn't sure what to go after: the AI reads the resume, asks 5 to 10 questions, then suggests three directions. Its words are in `src/prompts/find-rig.txt`.
2. **My Resume**: upload the original resume (PDF or Word) and any other documents worth knowing about. G.A.B.Y. reads all the text in them.
3. **Job Match**: company About plus job description. The AI answers with a fit, niche and hard requirements score. If the three **average** 80% or more, it also writes a tailored resume, which downloads as a PDF. The AI does all the matching, scoring, averaging and deciding, and lists anything in the resume to double-check. G.A.B.Y. only shows its answer. The 80% rule is in `src/prompts/score.txt`. If the job needs a **cover letter**, tick the box: the AI asks anything it needs to know, writes a short one from the tailored resume, and the pasted letter downloads as a matching PDF. How it should sound is in `src/prompts/cover.txt`. Files are named `CV꞉Last name-Company - Job title.pdf` and `CL꞉…`.
4. **Applications**: every job applied to, separated by status (Applied, Initial Interview, Mid Stages, Final Interview, Rejected, Offered, Job Filled), as a list or a board where jobs are dragged between columns. Boxes at the top count each status and filter to it. Below them are this week's applications, the reply rate, a calendar and what's up next; click a marked day to see what's on it. Each preview shows the company, the title, the days since the last status change and a button to the job post; clicking anywhere else opens the record, with its salary (a range, a fixed amount or "up to"), notes, follow-up date, scores and the resume that was sent. **Open preview to CV** and **Open preview to Cover Letter** show the pages as they look in the PDF, and the download is inside the preview. Once you hear back, it also keeps company contacts and appointments, adds them to Google, Outlook or Apple / iCal calendars, and has your AI prepare screening and interview questions.
5. **Settings**: ChatGPT, Claude or Copilot; in Advanced, G.A.B.Y.'s voice and voice commands, each on or off (the mic button in the chat also turns voice commands on; "Hey Gaby" opens the chat and takes a command); the G.A.B.Y. folder; compressed backups (`.gaby`); reminders; restore.

**The G.A.B.Y. folder:** in Chrome or Edge on a computer, press Set up my folder in Settings and pick a place once. Every resume and cover letter goes there, including the ones already in your applications, along with your backups, named by date like `122626-backup.gaby`. A second one on the same day gets a (2). G.A.B.Y. never replaces or deletes anything in the folder; clearing out old backups is up to you. Safari and Firefox on a computer can't save into a folder, so files go to downloads.

**Reminders to save:** after each new application, every 45 minutes while there's something new to save, and once a day. They only show while G.A.B.Y. is open.

**On an iPhone or iPad**, ChatGPT, Claude, LinkedIn, Indeed, ZipRecruiter (when the location is a city and state) and Google Calendar open in their apps if they're installed, and on the web if not. Copilot and Outlook open on the web, because their apps don't accept these links. Websites can't save into a folder by themselves there, so resumes, letters and backups open the share sheet: tap Save to Files and pick your G.A.B.Y. folder. If Files says a file is already there, tap Keep Both. Apple Calendar opens the event ready to add.

**Undo:** ⌘Z takes back every change to your work, one at a time, on any page, and ⇧⌘Z puts it back (Ctrl+Z and Ctrl+Shift+Z or Ctrl+Y on Windows). It remembers until the page is closed. The X in a text box clears it.

There are no accounts, keys or servers. Prompts are copied to the clipboard and answers are pasted back. Each answer stays in its box, where it can be read and edited, and the scores, resume or search follow the edits. Name, email, phone, address and links are taken out of the resume before it goes into a prompt. Work authorization is included, because it's often a hard requirement. The Include / Exclude toggle on My Resume only decides whether it's printed on resumes.

## What's in here
| Path | What it is |
|---|---|
| `index.html` | The finished app. Built by the script, so don't edit it by hand. |
| `site.webmanifest`, `icons/` | The logo, browser-tab and home-screen icons, her portrait, and the link-preview image. |
| `assets/`, `tools/make-art.py` | Her two original drawings, and the script that turns them into `icons/` and the lines of light in `src/art/`. Swap a drawing under the same name (transparent background), run `python3 tools/make-art.py`, then rebuild. |
| `src/prompts/` | **The words sent to the AI**, in plain text. Edit these to change how it scores or writes. Leave the `{{THINGS}}` in place. |
| `src/page.html` | The page's structure. |
| `src/styles/` | Colors and layout. |
| `src/scripts/` | How it works, one file per part. |
| `src/build.py` | Puts it all together into `index.html`. |
| `tests/tests.html` | Automatic checks. |

After any change:

```bash
python3 src/build.py
```

The checks need a local server. Run this, then open http://localhost:4300/tests/tests.html

```bash
python3 -m http.server 4300
```

## Putting it online
Upload `index.html`, `site.webmanifest` and `icons/`. Once you know the address, put it in `SITE_URL` in `src/build.py`, rebuild and upload again, so link previews can find their image.

Each person's data stays in their own browser, so one link works for everybody.

**The look** is liquid glass over a career map: G.A.B.Y.'s mind in a sphere of dark glass, out among stars and gas clouds, with one ring per status that says how many jobs are on it. Every application is a small point of light that holds still on its ring; hover it, or click it to open the record. It moves inward when the status changes. Scrolling flies through the stars, forward on the way down and back on the way up. Typing **Advanced** or **Normal** in the chat, in any capitals, is the only way to switch between that look and Normal, the default, where she doesn't speak or listen. Normal is clear glass over a plain navy page with a soft, still wash of color, a slim bar and big tiles laid out like Apple's site, nothing moving, and a small brain in the corner that opens the chat (`04-normal.css`, `09-plain.js`). In Advanced, **Movement** switches between Dynamic and Static, where nothing moves; until one is picked, the device's reduce-motion setting decides. The material, windows and switches are in `src/styles/03-glass.css`; the map and the bend at the edges of the glass are in `src/scripts/09-scene.js`, and the stars and gas in `src/scripts/09-space.js`. The bend only works in Chrome and Edge; Safari and Firefox show the blur and the light rim. On phones and tablets the pages are in a bar at the bottom.
