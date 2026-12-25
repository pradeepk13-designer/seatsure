# SeatSure

**Muse books your movie. You just say yes.**

**Live app:** https://pradeepk13-designer.github.io/seatsure/  
**Code:** https://github.com/pradeepk13-designer/seatsure

SeatSure is a concept prototype of Meta's Muse agent booking 2 movie seats on BookMyShow. Pradeep Kumar (Cohort C46) built it for the Airtribe Product Management course, December 2026.

> **Not affiliated with Meta or BookMyShow.** All AI output, movies, theatres and payments are mocked. No real money moves and no real messages are sent.

## Links

| What | Where |
|---|---|
| Live app | [Open the app](https://pradeepk13-designer.github.io/seatsure/) |
| 5 test cases | [Open the demo panel](https://pradeepk13-designer.github.io/seatsure/?demo=1) |
| 3 key UX screens | [See the screens](https://pradeepk13-designer.github.io/seatsure/design/) |
| Demo video | To be added |
| AI workflow | [docs/ai-workflow.md](docs/ai-workflow.md) |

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

## What is mocked

- **AI:** a keyword parser and fixed rules, not a real model. A real one could replace `parseAsk()` in [js/mockAi.js](js/mockAi.js).
- **Data:** 4 fictional movies and 3 fictional theatres in Bengaluru, in [js/data.js](js/data.js).
- **Payment, Wallet, reminder, QR code and WhatsApp sharing:** shown on screen only.
- **Limits:** exactly 2 seats per booking, up to 14 days ahead.

Your choice to save preferences is stored only in your browser. There is no tracking.

## Project files

| File | What it holds |
|---|---|
| `index.html` | The app |
| `design/index.html` | The 3 key UX screens, side by side |
| `css/styles.css` | Colours, type and layout |
| `js/data.js` | Movies, theatres, seat maps and preferences |
| `js/mockAi.js` | Understanding asks, finding shows, picking seats and the test cases |
| `js/app.js` | Screens, buttons, payment rule and demo panel |
| `docs/ai-workflow.md` | Prompts used and what changed |
| `AGENTS.md`, `CLAUDE.md` | The brief the AI tools followed |
