# AI workflow

## Prompt log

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

## Changes after @ai-prd

| # | Before | After | Why |
|---|---|---|---|
| 1 | Success criteria | Four checks, with "0 payments without a Yes" as the launch blocker | One speed number couldn't catch an agent paying without permission |
| 2 | "Pays with the saved card" | "Pays only after the user taps Yes; amount charged equals amount shown". Sharing also asks first. | Muse acts with the user's money, so approval had to be explicit and testable |
| 3 | "Uses past bookings" | "Remembers theatres, seat type and show time only with a yes at onboarding; never stores card numbers or reads other chats" | v1 used personal data with no consent or limits |

## What I changed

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

## Issues the AI found and fixed

- "At 7 classic seats" was read as 7 seats. Times are now removed before counting seats.
- "For 3" was ignored and treated as 2 seats. It is now understood and declined.
- Muse called a 5:00 PM show "the closest" when 8:15 PM at another theatre was closer. It now compares all theatres.
- The demo panel could count test case 4 as passed when one version of it had failed. Fixed.
- The seat map was too wide on the design page in narrow windows. Fixed.

## Build log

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
