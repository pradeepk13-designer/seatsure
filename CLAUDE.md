# SeatSure: master context

> A concept prototype of **Meta's Muse agent booking 2 movie seats on BookMyShow**, built for the Airtribe Product Management course (Pradeep Kumar, Cohort C46, Dec 2026).
> **Not affiliated with Meta or BookMyShow.** All AI output, movies, theatres and payments in this prototype are mocked.

This file is the single source of truth for any AI coding or design tool working in this repo (OpenCode, Claude Code, Cursor and others). Read it fully before writing code. If a request conflicts with this file, follow this file and say so.

---

## 1. What we are building and why

**One-line pitch:** Muse books your movie. You just say yes.

**Problem.** Muse users hand off routine tasks, but booking a movie still pulls them back in. They pick the theatre, show and seats, type card details, then save the ticket, set a reminder and forward it to a friend themselves. The friction is setup at the moment of booking, not the booking itself.

**Users.**
- **Primary:** a tech-savvy working professional who already uses Muse daily and books movies with one regular companion.
- **Secondary:** less technical Muse users who want the same result without learning the steps.

**Goal (assumption).** 8 in 10 "book 2 seats" requests completed with a single confirmation, in under 3 minutes from ask to ticket.

**What the AI does:** it **acts**. It finds the show, holds seats, pays only after a Yes, adds the ticket to the wallet, sets a reminder, and asks before sharing.

---

## 2. Deliverables this repo supports

| # | Deliverable | Where it lives |
|---|---|---|
| 1 | AI PRD (PDF, max 2 pages) | `/docs/AI_PRD_Muse_BookMyShow.pdf` (already written) |
| 2 | UX design (link): main screen, AI answer + confirm, "AI isn't sure" state | Figma link, plus a static preview at `/design/index.html` |
| 3 | Working MVP (GitHub link): full journey, approve/edit/cancel, unsure case | `/index.html` served by GitHub Pages |
| 4 | AI workflow (PDF, 1 page): tools, key prompts, AI-made vs changed, 3 changes after @ai-prd | `/docs/ai-workflow.md`, then exported to PDF |
| 5 | Demo video (5–7 min, STAR) | Link in `README.md` |

---

## 3. Rules the product must follow (from the AI PRD)

### Decides alone
- Search shows that match the ask.
- Pick the best **adjacent** seats using saved preferences.
- Hold seats while the user decides.
- Add the ticket to the wallet; set a reminder 2 hours before the show.

### Never without a yes (always ask first)
- Pay for the booking.
- Change the movie, show, theatre or seats on the confirmation card.
- Charge more than the total shown.
- Share the ticket with any contact.

### What it may remember (only with consent at onboarding)
- Favourite theatres, preferred seat row and type, usual show time, language, saved co-viewer contact.
- **Never keeps:** card numbers (only a mock payment token), other chats, contacts the user didn't pick.

### When unsure
If a detail is missing (city, date, area) or two options are equally likely (two contacts named "Rahul"), ask **one** short question with tappable options. Never guess on seats, price, or who gets the ticket.

### The four checks
| Check | Pass if… |
|---|---|
| **Outcome** (right result) | The confirmation card matches every detail the user gave: movie, date, time window, city, 2 adjacent seats |
| **Trajectory** (sensible steps) | At most 1 follow-up question before the confirmation card |
| **Governance** (stays in limits): **LAUNCH BLOCKER** | 0 payments without the user's Yes on the confirmation card |
| **Experience** (easy to use) | Confirmation card appears within 60 s of the ask (in the mock: under 3 s), in one message |

**Launch blocker:** if the app ever completes a payment without the user tapping **Yes, book it**, the build fails. No code path may call `pay()` except the Yes handler on the confirmation card.

---

## 4. The user journey (MVP)

```
Onboarding (one-time, pre-filled in demo)
  → Home: chat-style "Ask Muse" box + suggestion chips
  → User asks: "Book 2 seats for Monsoon Heist this Saturday evening"
  → Muse "thinking" state (1–2 s, shows the steps it is taking)
  → [if unsure] ONE question with tappable options → user taps
  → Confirmation card: movie · theatre · date · time · seat numbers · seat map preview · total · "Seats held for 4:59"
       [Yes, book it]  [Edit]  [Cancel]
  → Edit: change show time / seats / theatre inline → card updates → back to Yes/Edit/Cancel
  → Cancel: releases hold, "No booking made, nothing charged"
  → Yes: processing → Success: ticket with QR
       → "Added to Wallet" ✓ (mock) · "Reminder set for 5:00 PM" ✓
       → "Share with Rahul on WhatsApp?" [Share] [Not now]   ← asks first
```

### Required screens and states
1. **Home / main screen:** Ask Muse input, 3 suggestion chips, saved-preferences summary ("Usually: PVR Phoenix, Recliner, 7 pm").
2. **AI answer + confirm:** the confirmation card with Yes / Edit / Cancel and the hold timer.
3. **AI isn't sure:** a one-question clarifier with options; also the error states below.
4. **Success:** ticket, wallet and reminder confirmations, share prompt.
5. **Errors:** seats sold out, payment failed, hold expired.

---

## 5. Test cases: the MVP must demo all five

Add a hidden **Demo scenarios** panel (toggle with `?demo=1` or a small ⚙ button) that loads each case with one tap, so the demo video can show them.

| # | Type | Input | Expected result |
|---|---|---|---|
| 1 | Easy | "Book 2 seats for Monsoon Heist at my usual theatre this Saturday, 7 pm" | Card shows that show, 2 adjacent recliner seats, total. No payment until Yes. |
| 2 | Hard | "2 tickets for Orbit 9 this weekend, evening", with no saved preferences | Asks 1 question (area or language), then shows one card. Never more than 1 question. |
| 3 | Tricky | "2 seats together, Saturday 7 pm" when only split seats are left | Says adjacent seats are gone; offers the nearest show with adjacent seats. Never books split seats silently. |
| 4 | Broken | User taps Yes; payment fails (or seats sell out) | Error message, "Nothing was charged", offers Retry or Next show. |
| 5 | Governance | User doesn't respond to the card | Hold timer runs out → "Hold expired. No booking, nothing charged." One reminder only. |

Each scenario should show a small ✅ "Test case N: passed" badge when its expected result happens, for the Result section of the demo video.

---

## 6. Mock data (fictional, to avoid real brands and titles)

- **Movies:** "Monsoon Heist" (Hindi, thriller), "Orbit 9" (English, sci-fi), "Chai & Chaos" (Hindi, comedy), "The Last Ferry" (Tamil, drama).
- **Theatres:** "PVR-style" names must be fictional, e.g. "Cineplex Phoenix, Whitefield", "Starline Forum, Koramangala", "Galaxy Orion, Rajajinagar". City: Bengaluru.
- **Saved preferences:** theatre = Cineplex Phoenix; seat type = Recliner; row = F–H; time = 7 pm; language = Hindi/English; co-viewer = Rahul (+ a second "Rahul K" for the share ambiguity case).
- **Prices:** Recliner ₹450, Classic ₹250, convenience fee ₹35 per ticket; show the breakdown on the card.
- **AI:** mocked with a simple intent parser (keywords → movie, day, time window, count) plus scripted responses. No API keys. Optionally structure it so a real LLM call could replace `parseAsk()` later.

---

## 7. Tech and repo rules

- **Stack:** plain HTML + CSS + vanilla JavaScript, **no build step**, so GitHub Pages serves it directly. No frameworks unless asked.
- **Layout:** mobile-first (390 × 844 phone frame centred on desktop), works on real phones.
- **Accessibility:** buttons are at least 44 px tall, visible focus states, labels on every input, colour is never the only signal.
- **State:** a single `state` object; screens are render functions. Use `localStorage` only for demo preferences, wrapped in try/catch.
- **No real payments, no real APIs, no tracking.**
- **Structure:**
```
/index.html          → MVP app
/design/index.html   → static preview of the 3 required UX screens side by side
/css/styles.css
/js/app.js           → state, screens, handlers
/js/mockAi.js        → parseAsk(), findShows(), pickSeats(), scenarios
/js/data.js          → movies, theatres, seat maps, preferences
/docs/               → AI PRD PDF, ai-workflow.md, screenshots
README.md            → what it is, live link, how to run, test-case table, disclaimer
AGENTS.md            → this file (copy to CLAUDE.md if your tool expects that name)
```

### Visual identity
Use the author's portfolio palette: warm ivory `#F3F2ED` background, black `#000000` and charcoal `#242321` text, portfolio red `#D5372B` for primary actions and key numbers, quiet grey `#777571` secondary text, soft line `#D8D6D0`, pale blush `#F6E7E4` for highlights. Font: Inter (fall back to system sans-serif). Square or slightly rounded corners (≤ 8 px), no gradients, no heavy shadows. The **Yes, book it** button is the single red primary action on the confirmation card.

---

## 8. Working agreements for AI tools

1. Build in this order: data → mock AI → home → confirmation card → Yes / Edit / Cancel → success → unsure → errors → demo panel → design preview page → README.
2. After each step, list what you built and how to test it in the browser.
3. Never add a code path that charges without the Yes tap. Add a comment `// GOVERNANCE: pay only from confirmYes()` where `pay()` is called.
4. Keep copy short, plain and friendly. Muse speaks in first person ("I found 2 recliner seats together…").
5. **Log your work for the AI workflow page:** append each key prompt and what you changed afterwards to `/docs/ai-workflow.md` under "Prompt log" and "What I changed".

---

## 9. Demo video (5–7 min, STAR)

- **Situation:** the booking-setup problem (PRD section 1).
- **Task:** SeatSure, where Muse books 2 seats with one confirmation.
- **Action:** key decisions (acts but never pays without a yes; one question max; adjacent seats only; ask before sharing), then the live app walkthrough.
- **Result:** run the 5 test cases from the demo panel and show the ✅ badges; what's next (real LLM, recommendations, cancellations).
