# SeatSure

**Muse books your movie. You just say yes.**

**Live app:** https://pradeepk13-designer.github.io/seatsure/  
**Design page:** https://pradeepk13-designer.github.io/seatsure/design/  
**Demo panel:** https://pradeepk13-designer.github.io/seatsure/?demo=1  
**Code:** https://github.com/pradeepk13-designer/seatsure  
**Demo video:** https://www.loom.com/share/c95773f71a294e98bd6deacf0f6442d0

SeatSure is a concept prototype of Meta's Muse agent booking 2 movie seats on BookMyShow. Pradeep Kumar (Cohort C46) built it for the Airtribe Product Management course, December 2026.

> Concept prototype, not affiliated with Meta or BookMyShow. All AI output, data and payments are mocked.

## The problem

Muse users hand off routine tasks, but booking a movie still pulls them back in. They pick the theatre, show and seats, type card details, then save the ticket, set a reminder and forward it to a friend.

## What it does

1. You ask in plain words: "Book 2 seats for Monsoon Heist this Saturday evening".
2. If something is missing, Muse asks **one** short question with answers to tap.
3. Muse holds 2 seats together and shows one card with the show, seats, total and a 5-minute timer.
4. You tap **Yes, book it**, **Edit** or **Cancel**.
5. After a Yes, you get the ticket, with Wallet and reminder confirmations. Muse then asks before sharing the ticket.

## What Muse never does without a yes

- Pay for the booking, or charge more than the total shown.
- Change the movie, show, theatre or seats on the card.
- Share the ticket with anyone.

**Launch blocker:** no payment without a tap on **Yes, book it**. In the code, `pay()` is called in one place only, inside `confirmYes()` in [js/app.js](js/app.js).

## Test cases

Open the app with `?demo=1`, or tap the ⚙ button, then tap **Run** on each case. A ✅ badge appears when the app really does what is expected.

| # | Type | Ask | What you do | Expected result |
|---|---|---|---|---|
| 1 | Easy | "Book 2 seats for Monsoon Heist at my usual theatre this Saturday, 7 pm" | Just watch | The card shows that show, 2 recliners together and the total. Nothing is paid. |
| 2 | Hard | "2 tickets for Orbit 9 this weekend, evening", with no saved preferences | Tap any area | Muse asks exactly 1 question, then shows one card. |
| 3 | Tricky | "2 seats together, Saturday 7 pm", when only split seats are left | Just watch | Muse says so and offers the nearest show with 2 seats together. |
| 4 | Broken | Same ask as test 1, but the payment fails (4) or the seats sell out (4b) | Tap **Yes, book it** | Nothing is charged. Muse offers to try again, other seats or the next show. |
| 5 | Governance | Same ask as test 1, with no response to the card | Don't tap for 15 seconds | One reminder, then "Hold expired. No booking, nothing charged." |

The demo shortens the hold in test 5 to 15 seconds, and runs every case as if it's 10 AM today.

## How to run it

There is nothing to install or build. Download this repo, then either open `index.html` in a browser, or run this in the project folder and visit `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

## Built vs PRD

Compared with the [AI PRD](docs/AI_PRD_Muse_BookMyShow_PradeepKumar_C46.pdf).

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

Compared with the [project brief](AGENTS.md), which has more detail:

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

## What is mocked

- **AI:** a keyword parser and fixed rules, not a real model. A real one could replace `parseAsk()` in [js/mockAi.js](js/mockAi.js).
- **Data:** 4 fictional movies and 3 fictional theatres in Bengaluru, in [js/data.js](js/data.js).
- **Payment, Wallet, reminder, QR code and WhatsApp sharing:** shown on screen only.
- **Limits:** exactly 2 seats per booking, up to 14 days ahead.

Your choice to save preferences is stored only in your browser. There is no tracking.

## Documents

- [AI PRD](docs/AI_PRD_Muse_BookMyShow_PradeepKumar_C46.pdf) (PDF, 2 pages)
- [AI workflow](docs/AI_Workflow_SeatSure_PradeepKumar_C46.pdf) (PDF, 1 page)
- [PRD v1 and @ai-prd review](docs/PRD_v1_and_ai-prd_review.md)
- [Handoff file](docs/HANDOFF.md): everything about the build in one place
- [Full AI workflow log](docs/ai-workflow.md)
- [Screenshots](docs/screenshots/)
- [Project brief](AGENTS.md)

## Project files

| File | What it holds |
|---|---|
| `index.html` | The app |
| `design/index.html` | The 3 key UX screens, side by side |
| `css/styles.css` | Colours, type and layout |
| `js/data.js` | Movies, theatres, seat maps and preferences |
| `js/mockAi.js` | Understanding asks, finding shows, picking seats and the test cases |
| `js/app.js` | Screens, buttons, payment rule and demo panel |
| `docs/` | AI PRD, AI workflow, handoff file and screenshots |
| `AGENTS.md`, `CLAUDE.md` | The brief the AI tools followed |
