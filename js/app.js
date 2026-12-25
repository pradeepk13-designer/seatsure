// State, screens and handlers.
// Each screen is a function that returns HTML. Handlers change `state`, then call render().

const app = document.getElementById('app');
const CONSENT_KEY = 'seatsure.consent';
const THINKING_STEPS = ['Reading your ask', 'Checking shows', 'Looking for 2 seats together'];
const THINKING_STEP_MS = 500;
const HOLD_MS = 5 * 60 * 1000;
const SUGGESTIONS = [
  'Book 2 seats for Monsoon Heist this Saturday evening',
  '2 tickets for Orbit 9 tomorrow evening',
  'A Tamil movie this Sunday',
];

const state = {
  screen: 'consent', // consent, home, thinking, card, reply
  prefs: null, // saved preferences, or null without consent
  askText: '',
  stepsDone: 0,
  plan: null, // the latest result from planBooking()
  booking: null, // what the confirmation card shows
  holdEndsAt: null, // when the held seats are released
};
let thinkingTimer = null;
let holdTimer = null;

// ---------- Helpers ----------

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function rupees(amount) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

// Storage can be blocked, for example in private browsing. The app still works without it.
function loadConsent() {
  try { return localStorage.getItem(CONSENT_KEY); } catch { return null; }
}
function saveConsent(value) {
  try { localStorage.setItem(CONSENT_KEY, value); } catch { /* not saved, carry on */ }
}

// ---------- Screens ----------

function consentScreen() {
  const p = DEFAULT_PREFERENCES;
  const theatre = theatreById(p.theatre);
  const remembered = [
    ['Theatre', `${theatre.name}, ${theatre.area}`],
    ['Seats', `${SEAT_TYPES[p.seatType].label}, rows ${p.rows[0]} to ${p.rows[p.rows.length - 1]}`],
    ['Show time', formatTime(p.time)],
    ['Languages', p.languages.join(', ')],
    ['Movie companion', CONTACTS.find((c) => c.id === p.coViewer).name],
  ];
  return `
    <h1 tabindex="-1">Can I remember your movie preferences?</h1>
    <p>I'll use them to book faster. I'll always ask before I pay or share anything.</p>
    <h2>What I'd remember</h2>
    <dl class="details">${remembered.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <h2>What I never keep</h2>
    <ul class="plain-list">
      <li>Card numbers</li>
      <li>Your other chats</li>
      <li>Contacts you didn't pick</li>
    </ul>
    <div class="actions">
      <button type="button" class="button primary" data-action="allow">Yes, remember these</button>
      <button type="button" class="button" data-action="decline">Not now</button>
    </div>
    ${disclaimer()}`;
}

function homeScreen() {
  const p = state.prefs;
  const summary = p
    ? `Usually: ${theatreById(p.theatre).name}, ${SEAT_TYPES[p.seatType].label}, ${formatTime(p.time)}`
    : 'No saved preferences';
  return `
    <h1 tabindex="-1">What would you like to watch?</h1>
    <p>Tell me the movie and when. I'll find 2 seats together, and you just say yes.</p>
    <div class="prefs">
      <span>${esc(summary)}</span>
      <button type="button" class="link" data-action="preferences">${p ? 'Change' : 'Set up'}</button>
    </div>
    <h2>Try one of these</h2>
    <div class="chips">
      ${SUGGESTIONS.map((s) => `<button type="button" class="chip" data-suggestion="${esc(s)}">${esc(s)}</button>`).join('')}
    </div>
    <form class="composer" data-form="ask">
      <label for="ask">Ask Muse</label>
      <div class="composer-row">
        <input id="ask" type="text" autocomplete="off" maxlength="200" placeholder="Movie, day and time" required>
        <button type="submit" class="button primary">Ask</button>
      </div>
    </form>
    ${disclaimer()}`;
}

function thinkingScreen() {
  const steps = THINKING_STEPS.map((step, i) => {
    if (i > state.stepsDone) return '';
    const done = i < state.stepsDone;
    return `<li class="${done ? 'done' : 'active'}"><span aria-hidden="true">${done ? '✓' : '•'}</span> ${step}</li>`;
  }).join('');
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">${esc(state.askText)}</p>
    <div class="bubble muse"><ul class="steps">${steps}</ul></div>`;
}

function seatMap(booking) {
  const rows = Object.entries(SEAT_MAPS[booking.seatMap]).map(([row, seats]) => {
    let number = 0;
    const cells = seats.split('').map((seat) => {
      if (seat === ' ') return '<i class="aisle"></i>';
      number += 1;
      if (booking.seats.includes(`${row}${number}`)) return '<i class="seat yours">✓</i>';
      return seat === 'x' ? '<i class="seat sold">×</i>' : '<i class="seat"></i>';
    }).join('');
    return `<div class="seat-row"><b>${row}</b>${cells}<b></b></div>`;
  }).join('');
  return `
    <div class="seat-map" role="img" aria-label="Seat map. Your seats, ${booking.seats.join(' and ')}, are next to each other.">
      <div class="cinema-screen">Screen</div>
      ${rows}
      <div class="legend">
        <span><i class="seat yours">✓</i> Yours</span>
        <span><i class="seat"></i> Free</span>
        <span><i class="seat sold">×</i> Sold</span>
      </div>
    </div>`;
}

function cardScreen() {
  const b = state.booking;
  const movie = movieById(b.movie);
  const theatre = theatreById(b.theatre);
  const seat = SEAT_TYPES[b.seatType];
  const notices = state.plan.notices.map((n) => `<p>${esc(n)}</p>`).join('');
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">${esc(state.askText)}</p>
    <div class="bubble muse">${notices}<p>I found 2 ${seat.label} seats together. Is this right?</p></div>
    <section class="card" aria-label="Booking to confirm">
      <p class="hold" id="hold">${holdText()}</p>
      <h2>${esc(movie.title)}</h2>
      <p class="quiet">${movie.language}, ${movie.genre}</p>
      <dl class="details">
        <div><dt>Theatre</dt><dd>${esc(theatre.name)}, ${esc(theatre.area)}</dd></div>
        <div><dt>Date</dt><dd>${formatDate(b.date)}</dd></div>
        <div><dt>Time</dt><dd>${formatTime(b.time)}</dd></div>
        <div><dt>Seats</dt><dd>${seat.label} ${b.seats.join(' and ')}</dd></div>
      </dl>
      ${seatMap(b)}
      <dl class="details price">
        <div><dt>${SEATS_PER_BOOKING} tickets at ${rupees(seat.price)}</dt><dd>${rupees(b.price.tickets)}</dd></div>
        <div><dt>Convenience fee, ${SEATS_PER_BOOKING} at ${rupees(CONVENIENCE_FEE)}</dt><dd>${rupees(b.price.fees)}</dd></div>
        <div class="total"><dt>Total</dt><dd>${rupees(b.price.total)}</dd></div>
      </dl>
    </section>
    <p class="quiet">Yes, Edit and Cancel arrive in Step 6. Nothing is booked.</p>
    <div class="actions"><button type="button" class="button" data-action="home">Ask something else</button></div>`;
}

// TEMPORARY: Step 8 turns questions into their own screen with tappable answers.
function replyScreen() {
  const { plan } = state;
  const isQuestion = plan.kind === 'question';
  const notices = (plan.notices || []).map((n) => `<p>${esc(n)}</p>`).join('');
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">${esc(state.askText)}</p>
    <div class="bubble muse">${notices}<p>${esc(isQuestion ? plan.question : plan.message)}</p></div>
    ${isQuestion ? '<p class="quiet">The tappable answers arrive in Step 8.</p>' : ''}
    <div class="actions"><button type="button" class="button" data-action="home">Ask something else</button></div>`;
}

function disclaimer() {
  return '<p class="disclaimer">Concept prototype. Not affiliated with Meta or BookMyShow. Everything is mocked.</p>';
}

const SCREENS = {
  consent: consentScreen,
  home: homeScreen,
  thinking: thinkingScreen,
  card: cardScreen,
  reply: replyScreen,
};

function render() {
  app.innerHTML = SCREENS[state.screen]();
}

// Shows a new screen and moves focus to its heading, so screen readers announce it.
function goTo(screen) {
  clearTimeout(thinkingTimer);
  if (screen !== 'card') releaseHold();
  state.screen = screen;
  render();
  window.scrollTo(0, 0);
  app.querySelector('h1').focus();
}

// ---------- Handlers ----------

function setConsent(allowed) {
  saveConsent(allowed ? 'yes' : 'no');
  state.prefs = allowed ? DEFAULT_PREFERENCES : null;
  goTo('home');
}

function askMuse(text) {
  state.askText = text.trim();
  if (!state.askText) return;
  state.plan = planBooking(state.askText, { prefs: state.prefs });
  state.stepsDone = 0;
  goTo('thinking');
  thinkingTimer = setTimeout(showNextStep, THINKING_STEP_MS);
}

function showNextStep() {
  state.stepsDone += 1;
  if (state.stepsDone === THINKING_STEPS.length) {
    if (state.plan.kind === 'offer') showCard(state.plan.booking);
    else goTo('reply');
    return;
  }
  render();
  thinkingTimer = setTimeout(showNextStep, THINKING_STEP_MS);
}

function showCard(booking) {
  state.booking = booking;
  startHold();
  goTo('card');
}

// ---------- Seat hold ----------

function startHold() {
  clearInterval(holdTimer);
  state.holdEndsAt = Date.now() + HOLD_MS;
  holdTimer = setInterval(tickHold, 250);
}

function releaseHold() {
  clearInterval(holdTimer);
  state.holdEndsAt = null;
}

function holdText() {
  const seconds = Math.max(0, Math.ceil((state.holdEndsAt - Date.now()) / 1000));
  if (seconds === 0) return 'Hold expired. No booking, nothing charged.';
  return `Seats held for ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Updates only the timer text, so the rest of the card stays still.
function tickHold() {
  const text = holdText();
  const label = document.getElementById('hold');
  if (label.textContent !== text) label.textContent = text;
  if (Date.now() >= state.holdEndsAt) releaseHold();
}

const ACTIONS = {
  allow: () => setConsent(true),
  decline: () => setConsent(false),
  preferences: () => goTo('consent'),
  home: () => goTo('home'),
};

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.suggestion) askMuse(button.dataset.suggestion);
  else if (button.dataset.action) ACTIONS[button.dataset.action]();
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  askMuse(document.getElementById('ask').value);
});

// ---------- Start ----------

const consent = loadConsent();
if (consent) {
  state.screen = 'home';
  state.prefs = consent === 'yes' ? DEFAULT_PREFERENCES : null;
}
render();
