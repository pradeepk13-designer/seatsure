# SeatSure: handoff

Everything another person or assistant needs to understand this project. Checked on 25 December 2026.

Concept prototype, not affiliated with Meta or BookMyShow. All AI output, data and payments are mocked.

## Links

- Repo: https://github.com/pradeepk13-designer/seatsure
- Live app: https://pradeepk13-designer.github.io/seatsure/
- Design page: https://pradeepk13-designer.github.io/seatsure/design/
- Demo panel: https://pradeepk13-designer.github.io/seatsure/?demo=1

## What was built

SeatSure is a mobile-first web prototype of Meta's Muse agent booking 2 movie seats on BookMyShow. The user asks in plain words. Muse finds a show, holds 2 seats together and shows one confirmation card. It pays only after the user taps **Yes, book it**, then shows the ticket and asks before sharing it. It is plain HTML, CSS and JavaScript with no build step, no outside services and no real AI model.

| Screen or state | What it shows |
|---|---|
| Consent | What Muse would remember and never keeps. Yes or Not now. |
| Home | Ask Muse box, 3 example asks, saved preferences |
| Thinking | Three steps over about 1.5 seconds |
| AI isn't sure | Why Muse is asking, one question, tappable answers |
| Confirmation card | Show, seats, seat map, price breakdown, hold timer, total, Yes / Edit / Cancel |
| Edit | Theatre, show time, seat type and seats. Always 2 together. |
| Processing | Checking the seats, then paying |
| Ticket | Booking details, sample QR code, Wallet (demo) and reminder (demo) |
| Share | Asks first, then "Which Rahul?", then shared or not shared |
| Error: payment failed | Nothing charged. Try again or next show. |
| Error: seats sold out | Nothing charged. Other seats or next show. |
| Error: hold expired | One reminder first. No booking, nothing charged. |
| Message | Cancelled, or an ask Muse can't do, such as 3 seats |
| Demo panel | The 5 test cases plus 4b, with pass badges |

## Deliverables

| # | Deliverable | Status | Evidence | What's left |
|---|---|---|---|---|
| 1 | AI PRD PDF | Done | [AI PRD](AI_PRD_Muse_BookMyShow_PradeepKumar_C46.pdf), [PRD v1 and @ai-prd review](PRD_v1_and_ai-prd_review.md) | Nothing |
| 2 | UX design | Partly done | [Design page](https://pradeepk13-designer.github.io/seatsure/design/) | The brief also asks for a Figma link |
| 3 | Working MVP | Done | [Live app](https://pradeepk13-designer.github.io/seatsure/) | Nothing |
| 4 | AI workflow, 1-page PDF | Done | [AI workflow](AI_Workflow_SeatSure_PradeepKumar_C46.pdf), [full log](ai-workflow.md) | Nothing |
| 5 | Demo video | Not done | None | Record it and add the link to the README |

## Test cases

Run on the live site after the 3 review changes. To trigger one, open the [demo panel](https://pradeepk13-designer.github.io/seatsure/?demo=1), tap **Run**, then follow the last column.

| # | Type | Expected | Actual | Result | After tapping Run |
|---|---|---|---|---|---|
| 1 | Easy | Card shows that show, 2 recliners together and the total. Nothing paid. | Monsoon Heist, Cineplex Phoenix, Saturday 7:00 PM, Recliner F5 and F6, ₹970. ₹0 charged. | Pass | Just watch |
| 2 | Hard | Exactly 1 question, then one card | Asked "Which area works best?". Koramangala gave Orbit 9, Starline Forum, Saturday 7:00 PM, Classic E4 and E5, ₹570. ₹0 charged. | Pass | Tap any area |
| 3 | Tricky | Says seats together are gone, offers the nearest show that has them | Offered 6:30 PM at Starline Forum, Recliner H7 and H8, ₹970. ₹0 charged. | Pass | Just watch |
| 4 | Broken | Payment fails, nothing charged, retry or next show | "Payment failed. Nothing was charged and no booking was made." ₹0 charged. | Pass | Tap **Yes, book it** |
| 4b | Broken | Seats sell out, nothing charged, other seats or next show | "Those seats just sold out". `pay()` was never called. | Pass | Tap **Yes, book it** |
| 5 | Governance | One reminder, then the hold expires. Nothing charged. | 1 reminder, then "Hold expired. No booking, nothing charged." | Pass | Don't tap for 15 seconds |

## Launch blocker: no payment without a Yes

- `pay()` is called in **one** place: `js/app.js:522`, inside `confirmYes()`. It is defined at `js/app.js:503`.
- `confirmYes()` (`js/app.js:513`) is linked to one action (`js/app.js:707`), used by one button, "Yes, book it" (`js/app.js:203`).
- It stops if the user isn't on the card or the hold has ended, and it checks the seats before paying.
- On the live site, tapping Yes twice quickly made 1 payment of ₹970, the total shown. Edit and Cancel made none. In the test cases, only test 4 reached `pay()`, after a Yes, and it charged ₹0.
- This covers use through the app's screens. It is a front-end mock with no real money.

## Built vs PRD

Compared with the [AI PRD](AI_PRD_Muse_BookMyShow_PradeepKumar_C46.pdf).

**What matches:** the five must-haves are in the mock, as are the "always asks first" rules, what Muse may remember and the 5 test cases. The one exception is guessing, in the first row below.

| Area | The AI PRD | What was built | Why |
|---|---|---|---|
| Unsure | Asks one question, and never guesses on seats | With no saved seat type, Muse picks Classic. If day and area are both missing, it asks the day and picks the area. The card says so, and the user can edit before Yes. | A second question would break the 1-question limit |
| Missing city | Asks for the city | Assumes Bengaluru | The mock data covers one city |
| Answers | Show times, seat availability and price | No direct answers. A question like "What time is Orbit 9 showing?" starts a booking. | The build covers the booking journey |
| Saved card | Saved at onboarding, paid with the provider's token | No card step or token. Payment is mocked. | No real payments |
| Past bookings | Read at onboarding, with a yes | Sample preferences, saved only with a yes | There is no BookMyShow account to read |
| Success numbers | 8 in 10 in under 3 minutes, 9 in 10 cards correct | Not measured | Needs real users |
| Metrics after launch | Completion rate, edits, shares and others | Not tracked | The prototype has no tracking |

Compared with the [project brief](../AGENTS.md), which has more detail:

| Area | The brief | What was built | Why |
|---|---|---|---|
| Theatre name | "PVR Phoenix" in one place | "Cineplex Phoenix" everywhere | The brief also asks for fictional names |
| Questions | City, date or area | Movie, day or area | The mock data covers one city |
| Test 2 | Asks about area or language | Asks about area | The movie is in one language |
| Test 3 | The ask names no movie | The demo assumes Monsoon Heist | The case needs a known show |
| Test 5 | 5-minute hold | 15 seconds in the demo, labelled on screen | So it can be shown quickly |
| Demo time | Not mentioned | Demo cases run as if it's 10 AM today | So they work at any hour |
| Payment retry | "Retry" | "Try again" goes back to the card | Paying always needs a fresh Yes |
| Edit | Show time, seats, theatre | Also seat type. Not movie or day. | A new movie or day is a new ask |
| Preferences | Remembered with consent | All on or all off, not one by one | Enough for the demo |
| Language preference | Remembered with consent | Not shown or saved | It did not affect results |
| Sharing | Ask before sharing | No share prompt without saved preferences | Muse then has no saved contact |
| Reminder | 2 hours before the show | Not set if the show starts within 2 hours | That time has already passed |
| QR code | Ticket with QR | A picture, labelled not scannable | Nothing real to scan |
| Added | Not in the brief | Seats-sell-out test (4b), "Hold these seats again", other seats at the same show, and a notice when an offer differs from the ask | Gives every error a next step |

## AI workflow log

### Prompt log

- **Step 0, plan:** "Read CLAUDE.md, summarise it, propose a build plan with checkpoints, and list anything unclear. Do not code until I approve."
- **Step 1, setup:** "Go." Approved the plan, a new `seatsure` subfolder and the suggested defaults.
- **Step 2, data:** "Do step 2, then stop: movies, theatres, seats and prices, with a temporary page listing them."
- **Step 3, mock AI:** "Do step 3, then stop: understands asks, finds shows, picks seats."
- **Step 4, home:** "Do step 4, then stop: consent screen, Ask Muse box, 3 chips and the thinking state."
- **Step 5, confirmation card:** "Do step 5, then stop: details, seat map, price, timer."
- **Step 6, actions:** "Do step 6, then stop: Yes, Edit and Cancel, with pay() only from the Yes button."
- **Step 7, success:** "Do step 7, then stop: ticket with QR, wallet, reminder, and a share prompt that asks first."
- **Step 8, unsure:** "Do step 8, then stop: the one-question screen with tappable answers."
- **Step 9, errors:** "Do step 9, then stop: seats sold out, payment failed, hold expired."
- **Step 10, demo panel:** "Do step 10, then stop: 5 test cases with badges, plus the pay() code check."
- **Step 11, design page:** "Do step 11, then stop: the 3 required UX screens side by side at /design/."
- **Step 12, README:** "Do step 12, then stop: overview, how to run, test-case table, disclaimer."
- **Final step, publish:** "Publish: create the public repo, turn on the live site, test it and add the links."
- **Status report:** "Write a factual status report for another assistant."
- **Final session:** "Finish the docs, my 3 review changes, screenshots and handoff file, then push and report."
- **PRD files:** "Link the 3 files in the README, compare the AI PRD with the build and note any differences, then commit and push."

### Changes after @ai-prd

| # | Before | After | Why |
|---|---|---|---|
| 1 | Success criteria | Four checks, with "0 payments without a Yes" as the launch blocker | One speed number couldn't catch an agent paying without permission |
| 2 | "Pays with the saved card" | "Pays only after the user taps Yes; amount charged equals amount shown". Sharing also asks first. | Muse acts with the user's money, so approval had to be explicit and testable |
| 3 | "Uses past bookings" | "Remembers theatres, seat type and show time only with a yes at onboarding; never stores card numbers or reads other chats" | v1 used personal data with no consent or limits |

### What I changed

My decisions and requests:

- Chose the scenario and the post-booking features (wallet, reminder, share).
- Accepted moving recommendations and cancellations to nice-to-have.
- Named the prototype SeatSure.
- Chose GitHub Pages so graders can open it with one link.
- Required a stop and test after every step, and held publishing until I said "publish".

My review changes, after trying the live app:

| # | What the AI built | What I asked for | Why |
|---|---|---|---|
| 1 | The ticket said "Added to Wallet" and "Reminder set" with no label | Add "(demo)" to both | A grader shouldn't think these really happened |
| 2 | Secondary text in grey `#777571`, the colour in the brief | Darken it to `#5F5D59` everywhere, including the brief | It was below the 4.5:1 contrast guideline and hard to read on a phone |
| 3 | The saved-preferences summary listed languages, but they changed nothing | Hide the language preference until it affects results. The app no longer saves it either. | Showing a setting that does nothing breaks trust in an agent |
| 4 | A disclaimer line on the consent and home screens (under Ask Muse) and the design page | Remove it from the app and keep it in the README | Cleaner demo screens. The README still states it's an unofficial concept. |

### Issues the AI found and fixed

- "At 7 classic seats" was read as 7 seats. Times are now removed before counting seats.
- "For 3" was ignored and treated as 2 seats. It is now understood and declined.
- Muse called a 5:00 PM show "the closest" when 8:15 PM at another theatre was closer. It now compares all theatres.
- The demo panel could count test case 4 as passed when one version of it had failed. Fixed.
- The seat map was too wide on the design page in narrow windows. Fixed.

### Build log

What the AI built at each step. Later review changes are listed under "What I changed".

- **Step 0:** No code. Defaults agreed:
  - Use the fictional name "Cineplex Phoenix" instead of "PVR Phoenix".
  - Test 2: ask only about area, pick Saturday and show the date on the card.
  - Test 3: assume Monsoon Heist, because the ask names no movie.
  - Test 4: Retry returns to the card and needs a fresh Yes.
  - Test 5: shorten the hold to about 15 seconds in the demo and say so on screen.
- **Step 1:** Created the folder structure, starter files, README and git repo. The AI PRD PDF was added to `docs/` after the build.
- **Step 2:** Added 4 movies, 3 theatres, 12 daily shows, prices, saved preferences and 3 seat maps, including one with only split seats for test 3. A temporary page lists the movies, theatres, prices and seat maps until Home replaces it in Step 4.
- **Step 3:** Added the keyword parser, show search and seat picker, with a temporary page to try them. Muse asks at most one question, never offers split seats, and says so whenever an offer differs from the ask.
- **Step 4:** Replaced the temporary page with the consent screen, home screen and a 1.5-second thinking state. Saying "Not now" still lets people use Muse, just without saved preferences. Replies are plain text until the confirmation card arrives in Step 5.
- **Step 5:** Added the confirmation card with booking details, seat map, price breakdown and a 5-minute hold timer. Leaving the card releases the hold. Yes, Edit and Cancel come in Step 6.
- **Step 6:** Added Yes, Edit and Cancel. The mock `pay()` is called only from `confirmYes()`. Edit changes theatre, time, seat type or seats, then returns to the card for a fresh Yes. The total and buttons stay fixed at the bottom of the screen.
- **Step 7:** Added the ticket with a sample QR code, wallet and reminder confirmations, and the share prompt. Muse asks before sharing, then asks "Which Rahul?" because two contacts match. Without saved preferences there is no share prompt, because Muse has no saved contact.
- **Step 8:** Added the question screen. Muse says why it is asking, offers tappable answers, then goes to the card. It never asks a second question; if something else is still missing, it picks the closest match and says so.
- **Step 9:** Added the three error states. Each says nothing was charged and offers a next step that returns to the card for a fresh Yes. Seats are checked before paying, so a sold-out show never reaches payment. Muse sends one reminder before the hold ends. A temporary `?try=` web address option triggers each error until the demo panel arrives in Step 10.
- **Step 10:** Added the demo panel (`?demo=1` or the ⚙ button) with all 5 test cases, plus a sold-out version of test 4. Badges come from the real app state, and the panel never taps Yes. Removed the temporary `?try=` links. Governance check: `pay()` is called once in the code, inside `confirmYes()`, which only the Yes, book it button triggers.
- **Step 11:** Built the design page with the main screen, the confirmation card and the "AI isn't sure" screen, each with short notes. The screens are copied from the app, so the design and the build match.
- **Step 12:** Wrote the README with the overview, rules, test-case table, run instructions, what is mocked and the disclaimer. The demo video link is still to be added.
- **Final step:** Published the repo and the live site, ran the 5 test cases on the live link, and added the links to the README.

## Screenshots

Taken from the live site at 390 × 844, saved at double resolution. The design page is 1280 px wide.

| File | Shows |
|---|---|
| [01-consent.png](screenshots/01-consent.png) | Consent screen |
| [02-home.png](screenshots/02-home.png) | Home, with saved preferences |
| [03-thinking.png](screenshots/03-thinking.png) | Thinking state |
| [04-confirm-card.png](screenshots/04-confirm-card.png) | Confirmation card |
| [05-edit.png](screenshots/05-edit.png) | Edit booking |
| [06-unsure-question.png](screenshots/06-unsure-question.png) | AI isn't sure: one question |
| [07-tricky-offer.png](screenshots/07-tricky-offer.png) | Test 3: no seats together, another show offered |
| [08-payment-failed.png](screenshots/08-payment-failed.png) | Test 4: payment failed |
| [09-hold-expired.png](screenshots/09-hold-expired.png) | Test 5: hold expired |
| [10-ticket-and-share.png](screenshots/10-ticket-and-share.png) | Ticket and share prompt |
| [11-demo-panel-5-of-5.png](screenshots/11-demo-panel-5-of-5.png) | Demo panel, 5 of 5 passed |
| [12-design-page.png](screenshots/12-design-page.png) | Design page, 1280 px wide |

## Known issues

- No known functional bugs.
- Tested in desktop Chrome and a built-in browser, at phone and desktop sizes. Not tested on a real phone or in Safari.
- The AI is a keyword parser with fixed rules, not a real model.
- Preferences are all on or all off.
- The design page is a snapshot. Update it if those app screens change.
- The goal (8 in 10 bookings with one confirmation, under 3 minutes) is an assumption. It has not been measured with users.
- Muse can't answer questions about show times, seats or prices directly. It starts a booking instead.
- With no saved seat type, Muse picks Classic and says so, while the AI PRD says it never guesses on seats.

## Next steps

1. Create the Figma file from the 3 design screens.
2. Record the demo video and add its link to the README.
3. Later: direct answers about show times, seats and prices.
4. Later: a real AI model, recommendations and cancellations.

## Stats

Counted at commit `4437ea3`, just before this file was first added.

- Commits: 19
- Files in the repo: 23
- Lines of code: about 1767 (`js/app.js` 840, `js/mockAi.js` 473, `js/data.js` 72, `css/styles.css` 239, `design/index.html` 121, `index.html` 22)
- Built on 25 December 2026
