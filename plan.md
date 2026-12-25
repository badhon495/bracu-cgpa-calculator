# Audit and plan

Audit of the `deploy` branch at `9a05cb4`, and what the `redesign-and-fixes` branch does about it.
Line numbers refer to that commit.

## Bugs

### Fixed

| # | Where | Problem | Fix |
|---|---|---|---|
| 1 | `sw.js` fetch handler | Cache first with a cache name that never changed. Anyone who had visited once kept the old site and would not see new deploys. | Network first. The cache is used when the network or the server fails. |
| 2 | `sw.js` activate | Deleted every cache on `badhon495.github.io` except its own, including those of other projects on that domain. | Only deletes caches starting with `bracu-cgpa-`. |
| 3 | `script.js` `roundToTwoDecimals` | Rounded twice. 3.8946 became 3.895, then 3.90. The rule on the page gives 3.89. | Rounds once. `test.js` covers every value from 0.000 to 4.000. |
| 4 | `script.js` result text | The three-digit figure was rounded too, so it could contradict the two-digit one. | The third digit is cut, not rounded. |
| 5 | `index.html` `og:image` | Pointed to `og-image.png`, which returned 404. Shared links had no picture. | Added a 1200x630 `og-image.png`. |
| 6 | `script.js` `generateCourseFields` | Changing the number of courses wiped every grade already entered. | Rows are hidden and shown, so grades stay. |
| 7 | `script.js` `calculateNewCgpa` | After an error, the previous result stayed on screen next to it. The result also went stale when an input changed. | The result updates on every change and clears on an error. |
| 8 | `script.js` `setTimeout` | 300 ms and 500 ms of fake loading on top of instant maths. | Removed, with the spinner. |
| 9 | `script.js` course rows | `label for="course-1"` matched no element, so credits and grades had no accessible name. | Every control is labelled. |
| 10 | `index.html` `aria-describedby` | `cgpa-help` and `credits-help` did not exist. | They now point to the field's error message. |
| 11 | `style.css` focus rules | `outline: none` on `.form-group input:focus` overrode the focus ring. | One `:focus-visible` ring for everything. |
| 12 | `index.html` body `opacity: 0` | The page was invisible until JavaScript ran, behind a loading screen. | Removed. |
| 13 | `manifest.json` | A 180px file was declared as 192px, and an SVG with no background was declared maskable. | Real 192px icon, false entries removed. |
| 14 | `README.md` | Described `simple-cg.js`, falling letters and a high contrast mode, none of which exist. | Rewritten. |

### Second pass, on the new code

Corner cases tried with real clicks and keys in Chrome. All of these came from the redesign and are fixed.

| # | Problem | Fix |
|---|---|---|
| 15 | A grade filled by mistake could only be removed by clearing the whole sheet. | Choosing it again clears it, by tap, click or Space. |
| 16 | Emptying the credits of a course with no grade blocked the result. | Blank credits are an error only once the course has a grade. |
| 17 | A very long credits number showed `N.aN`, and a slip like 6063 was accepted. | Past credits are limited to 999. |
| 18 | Printing could drop the ink from filled bubbles, leaving white letters on white. | Bubbles keep their colour in print. |
| 19 | `sw.js` could pair a new page with an old script for up to 10 minutes after a deploy. | Every file is checked with the server on each visit. |
| 20 | Opening `/index.html` offline failed if only `/` had been visited. | Offline page loads fall back to the cached page. |

The maths was also compared with exact integer arithmetic on 1,000,000 random transcripts, with no differences.

### Checked against a real grade sheet

The semester GPAs and CGPAs printed on a BRACU grade sheet match when worked out from the grades.

| # | Finding | Fix |
|---|---|---|
| 21 | The field said credits completed, but an F counts as 0 points and its credits stay in the CGPA. | The field is now "Credits earned", as on the grade sheet, and asks for the credits of any F not yet retaken. |
| 22 | A+ (4.00) had no bubble. | Added. |
| 23 | 0-credit courses such as ENG091 were rejected. | 0 is accepted and changes nothing. |

- Rounding is confirmed: a half is rounded up.
- Not every grade could be confirmed. Check D- (0.70) and the lower grades against BRACU's published scale.
- After a retake the old attempt leaves the CGPA but stays in "Credits Attempted", so "Credits Earned" is the right number to ask for.

Known limits:

- The CGPA on a grade sheet is already rounded, so the result can be 0.01 off.
- Someone who has the old site cached sees it on their first visit after this deploy, and sometimes the second. The old service
  worker is still in charge until the new one has installed.
- Reopening the page in the same tab within 10 minutes of a deploy can still use the old script, because Chrome keeps it in
  memory. A new tab or a refresh fixes it.

### Third pass

Used the ponytail-audit, accessibility-review and unslop-anything skills, plus axe and html-validate. All fixed.

| # | Problem | Fix |
|---|---|---|
| 24 | A double-click on a grade filled it and cleared it again. | The second half of a double-click is ignored. |
| 25 | If the browser restored a session, clearing a grade took two taps. | The page tracks the real state of each row. |
| 26 | Screen readers were not told about errors or missing fields. | The whole result message is announced. |
| 27 | Every link with a query, such as `?fbclid=`, stored another copy of the page on the visitor's device. | Stored once, without the query. |
| 28 | Printing put the result alone on a second page. | The sheet and result print on one page, without the notes. |

Later: phones and tablets showed only grade letters. The points are now in the phone dropdown, under each bubble on tablets, and in a row
above the courses on wide screens.

axe reports no violations in light and dark mode at phone and desktop size. Its only open question was text contrast under the pinned result
bar, which it cannot measure. The colour pairs themselves were calculated and pass WCAG AA.
Bubbles are 34px on desktop, which passes WCAG AA (24px) but is under the 44px ideal. Phones use dropdowns, 44px high.

The old favicon was pale mint letters with no background, hard to see on a light browser tab. The new logo has a solid blue background.

## Performance

| Item | Before | After |
|---|---|---|
| Font | Inter in 5 weights from Google, two extra domains | One self-hosted 24 KB file |
| Wait after pressing Calculate | 500 ms | None |
| Wait to get course rows | 300 ms | None, they are there on load |

First paint on a throttled phone profile (4x CPU slowdown, 1.6 Mbps, 150 ms latency) was about the same before and
after, roughly 650 to 700 ms. Before, that paint was the loading screen. Now it is the calculator. Google Analytics was blocked in
both runs. It is now the largest download on the page.

## Design

The old page was the stock generated look: gradient headline, gradient buttons with glows, cards inside cards inside
cards, capitals on every label, an emoji hint and five numbered boxes that were not steps.

The new one is an OMR answer sheet, the kind used in SSC and HSC exams. Printed parts are blue and whatever the student fills in is
black. Both colours come from the BRAC University logo. Errors are red. On wide screens a grade takes one click.

- Grades are bubbles, 13 in a row, on wide screens. On phones each course is one row with a dropdown, because 13 bubbles per course
  meant too much scrolling.
- The result stays in view: beside the sheet on wide screens, pinned to the bottom on phones.
- The result is the only solid block of colour, blue in light mode and pale blue in dark mode, so it stands out from the sheet.
- Dark mode follows the system setting.
- On phones the sheet runs edge to edge, and the first courses show without scrolling on a 360 x 740 screen.
- The logo is a 3 x 3 answer sheet whose filled bubbles climb, like a rising CGPA. `favicon.svg` is the source of every icon.
- Type is Anek Latin, from the family that also covers Bangla.

### Last pass

| # | Problem | Fix |
|---|---|---|
| 29 | A second quick tap on "Add a course" landed on the new row. | The page scrolls by one row, so the button stays under the finger. |
| 30 | In browsers without `:has()` (before 2023), the "Reach a target" heading was squeezed beside its field. | The heading has its own rule. |
| 31 | If GitHub Pages answered with a server error, returning visitors got the error page. | They get the saved copy. |
| 32 | In dark mode the page could print as a dark sheet. | Printing always uses the light colours. |

### Behaviour that changed

- Numbers can be typed with Bangla digits or a decimal comma (3,42). `1,000` is still refused, because it could mean 1 or 1000.
- Holding Space on a filled grade clears it once. The repeating key used to fill it in again.
- If the connection hangs, a returning visitor gets the saved copy after 4 seconds. The page used to stay blank.
- The sheet survives a reload, because phones drop background tabs. It is kept in `sessionStorage`, so it goes when the tab closes.
- The keyboard's Next key moves from CGPA to credits, and Done closes the keyboard. Tapping a course's credits selects the number.
- "Reach a target" gives the semester GPA needed over all the courses shown. It counts a target as reached once the CGPA rounds to it.
  The answer is green when the target can be reached and red when it cannot. The words say it too.
- "Add a course" adds a row under the last one. "Clear the sheet" can be undone until something is entered.
- "Generate Course Fields" and "Calculate New CGPA" are gone. Four rows are ready on load and the result is live.
- Courses without a grade are left out, and the result says how many are counted.
- With no past credits entered, the page still shows the semester GPA.
- The Extended CGPA Calculator is a link under the title instead of a button.

### Removed files

- `browserconfig.xml`: tiles for Internet Explorer 11.
- `og-image.webp`: the old share picture, never linked.
- `robots.txt`: crawlers ignore it in a project folder.

## Still open

Needs a decision:

1. **`origin/deploy-v2`.** It has an unmerged FAQ page in the old design. Port the FAQ or drop the branch?

Worth doing later:

2. Load Google Analytics after the page has finished. This would miss a few visitors who leave at once.
3. Submit `sitemap.xml` in Search Console, or add it to `badhon495.github.io/robots.txt`, the only one crawlers read.
4. Remember the entered values between visits. They already last as long as the tab.
5. Run `node test.js` in a GitHub Action before each deploy.
