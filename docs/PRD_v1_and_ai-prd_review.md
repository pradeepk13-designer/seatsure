# Muse × BookMyShow: "Book 2 seats". PRD v1 and @ai-prd review

Working file for the AI workflow page. v1 was written with the **prd** skill from Pradeep's notes (25 Dec 2026). The review below was produced with the **ai-prd** skill. The AI PRD (v2) applies it.

---

## PRD v1 (five normal headings)

**Problem.** Muse users hand off routine tasks, but booking a movie still pulls them back in. They pick the theatre, show and seats, enter card details, then save the ticket, set a reminder and forward it to a friend themselves. The friction is setup at the moment of booking. Who: tech-savvy working professionals who already use Muse and book movies with one other person.

**Goal.** 8 in 10 "book 2 seats" requests completed with one confirmation, in under 3 minutes. [assumption]

**Scope.** We build: BookMyShow only, 2 seats, saved card, wallet pass, reminder, WhatsApp share. We won't build: movie recommendations, cancellations, food add-ons, split payments, other platforms, more than 2 seats.

**Requirements.**
1. Understands a plain-language ask ("2 seats for [movie] Saturday evening").
2. Uses past BookMyShow bookings to pick the usual theatre and seat type.
3. Shows one confirmation card with movie, theatre, time, seats and total.
4. Pays with the card saved at onboarding.
5. After booking, adds the ticket to the phone wallet, sets a reminder and shares it on WhatsApp.

**Success criteria.** In the first month after launch, 8 in 10 bookings done in under 3 minutes. [assumption]

### prd skill self-check
- Problem: **Clear**. It's in the user's terms and names who has it.
- Goal: **Clear**. One outcome, with a number.
- Scope: **Clear**. The won't-build list is specific.
- Requirements: **Fix**. Requirement 4 doesn't say when it pays. Requirement 5 shares without asking.
- Success criteria: **Fix**. It needs a date and doesn't catch wrong bookings.
- Next step from the skill: "the product is an AI agent, so try @ai-prd."

---

## @ai-prd review of v1

| New part | Verdict | Why |
|---|---|---|
| Decides alone vs asks | **Missing** | v1 never says what Muse may do without asking |
| Four checks | **Missing** | One success line only; nothing catches paying without a yes or wrong seats |
| Never without a yes | **Missing** | Requirement 4 pays and requirement 5 shares with no approval step |
| What it may remember | **Missing** | Requirement 2 uses booking history with no consent or limits |
| Test cases | **Missing** | No fixed asks, no "seats sold out" or "payment failed" case |

**Risks that had no check:** wrong seats or show, too many questions, paying without a yes, seats sold out mid-booking, wrong memory, sharing with the wrong contact.

### Top 3 fixes
1. **Success criteria → four checks.**
   - Current: "8 in 10 bookings done in under 3 minutes."
   - Better: Outcome / Trajectory / Governance / Experience, one pass/fail line each, with "0 payments without a yes" as the launch blocker.
2. **Requirement 4 → never without a yes.**
   - Current: "Pays with the card saved at onboarding."
   - Better: "Pays only after the user taps Yes on the confirmation card; the amount charged equals the amount shown."
3. **Requirement 2 → memory with consent.**
   - Current: "Uses past BookMyShow bookings to pick the usual theatre."
   - Better: "With the user's yes at onboarding, remembers favourite theatres, seat type and show time; never stores card numbers or reads other chats."

Also from the review: requirement 5 now asks before sharing ("Share with Rahul?"), and 5 test cases were added (easy, hard, tricky, broken, no-reply).
