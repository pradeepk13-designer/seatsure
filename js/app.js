// State, screens and handlers.
// Each screen is a function that returns HTML. Handlers change `state`, then call render().

const app = document.getElementById('app');
const CONSENT_KEY = 'seatsure.consent';
const THINKING_STEPS = ['Reading your ask', 'Checking shows', 'Looking for 2 seats together'];
const THINKING_STEP_MS = 500;
const HOLD_MS = 5 * 60 * 1000;
const SHORT_HOLD_MS = 15 * 1000; // so the hold expiry can be shown without a 5-minute wait
const SEAT_CHECK_MS = 500;
const PAYMENT_MS = 1200;
const MAX_SEAT_CHOICES = 6;
const REMINDER_LEAD_MINUTES = 120;
const SUGGESTIONS = [
  'Book 2 seats for Monsoon Heist this Saturday evening',
  '2 tickets for Orbit 9 tomorrow evening',
  'A Tamil movie this Sunday',
];

const state = {
  screen: 'consent', // consent, home, thinking, question, card, edit, processing, booked, error, message
  consent: null, // yes, no, or null if not asked yet
  prefs: null, // saved preferences, or null without consent
  askText: '',
  questionText: '', // what Muse asked, if it had to
  answerText: '', // the answer the user tapped
  stepsDone: 0,
  plan: null, // the latest result from planBooking()
  booking: null, // what the confirmation card shows
  draft: null, // unsaved changes while editing
  cardLines: [], // what Muse says above the card
  payment: null, // set only after pay() succeeds
  ticket: null, // { id, reminder } once booked
  share: 'ask', // ask, choose, shared, declined
  sharedWith: null, // contact id, set only after the user taps that contact
  message: '', // shown on the message screen
  error: '', // payment, soldOut or expired
  simulate: null, // the mock problem to cause next: payment, soldout, expiry or null
  seatOverrides: {}, // show id to seat map id, when seats have changed since the search
  holdEndsAt: null, // when the held seats are released
  reminders: 0, // Muse sends one reminder per ask, never more
  questionsAsked: 0, // never more than 1 per ask
  charged: 0, // rupees charged for this ask
  scenario: null, // the demo scenario being run
  results: {}, // scenario id to running, passed or failed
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

// Demo scenarios run as if it's 10 AM today, so every show is still ahead at any hour.
function currentTime() {
  const now = new Date();
  if (state.scenario) now.setHours(10, 0, 0, 0);
  return now;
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
    ${conversation()}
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

function priceRows(booking) {
  const seat = SEAT_TYPES[booking.seatType];
  return `
    <dl class="details price">
      <div><dt>${SEATS_PER_BOOKING} tickets at ${rupees(seat.price)}</dt><dd>${rupees(booking.price.tickets)}</dd></div>
      <div><dt>Convenience fee, ${SEATS_PER_BOOKING} at ${rupees(CONVENIENCE_FEE)}</dt><dd>${rupees(booking.price.fees)}</dd></div>
    </dl>`;
}

// Stays at the bottom of the screen, so the total is always next to the button that agrees to it.
function bottomBar(booking, buttons) {
  return `
    <div class="bottom-bar">
      <p class="total"><span>Total</span> <strong>${rupees(booking.price.total)}</strong></p>
      ${buttons}
    </div>`;
}

function cardScreen() {
  const b = state.booking;
  const movie = movieById(b.movie);
  const theatre = theatreById(b.theatre);
  const seat = SEAT_TYPES[b.seatType];
  return `
    ${conversation()}
    <div class="bubble muse">${state.cardLines.map((m) => `<p>${esc(m)}</p>`).join('')}</div>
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
      ${priceRows(b)}
    </section>
    ${bottomBar(b, `
      <p class="reminder" id="reminder" role="status">${reminderText()}</p>
      <button type="button" class="button primary" data-action="yes">Yes, book it</button>
      <div class="button-pair">
        <button type="button" class="button" data-action="edit">Edit</button>
        <button type="button" class="button" data-action="cancel">Cancel</button>
      </div>`)}`;
}

function editScreen() {
  const d = state.draft;
  const shows = editableShows();
  const theatreIds = [...new Set(shows.map((s) => s.theatre))];
  const times = shows.filter((s) => s.theatre === d.theatre);
  const types = Object.keys(SEAT_TYPES).filter((type) => pickSeats(d.seatMap, type));
  const select = (id, label, options, selected) => `
    <label for="${id}">${label}</label>
    <select id="${id}" data-edit="${id}">
      ${options.map(([value, text]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${esc(text)}</option>`).join('')}
    </select>`;
  return `
    <h1 class="chat-title" tabindex="-1">Edit booking</h1>
    <p class="hold" id="hold">${holdText()}</p>
    <h2>${esc(movieById(d.movie).title)}, ${formatDate(d.date)}</h2>
    <div class="fields">
      ${select('theatre', 'Theatre', theatreIds.map((id) => [id, `${theatreById(id).name}, ${theatreById(id).area}`]), d.theatre)}
      ${select('show', 'Show time', times.map((s) => [s.id, formatTime(s.time)]), d.showId)}
      ${select('seatType', 'Seat type', types.map((type) => [type, `${SEAT_TYPES[type].label}, ${rupees(SEAT_TYPES[type].price)} each`]), d.seatType)}
      ${select('seats', 'Seats, always together', seatChoices(d).map((seats) => [seats.join(), seats.join(' and ')]), d.seats.join())}
    </div>
    ${seatMap(d)}
    ${priceRows(d)}
    ${bottomBar(d, `
      <button type="button" class="button dark" data-action="saveEdit">Update booking</button>
      <button type="button" class="button" data-action="discardEdit">Go back without changes</button>`)}`;
}

function processingScreen() {
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">Yes, book it</p>
    <div class="bubble muse"><ul class="steps"><li class="active"><span aria-hidden="true">•</span> Checking your seats, then paying ${rupees(state.booking.price.total)}</li></ul></div>`;
}

function bookedScreen() {
  const b = state.booking;
  const theatre = theatreById(b.theatre);
  const { id, reminder } = state.ticket;
  return `
    <h1 tabindex="-1">You're booked</h1>
    <p>Paid ${rupees(state.payment.amount)}. This is a mock payment, so no real money moved.</p>
    <section class="card ticket" aria-label="Your ticket">
      <h2>${esc(movieById(b.movie).title)}</h2>
      <p>${formatDate(b.date)}, ${formatTime(b.time)}</p>
      <p>${esc(theatre.name)}, ${esc(theatre.area)}</p>
      <p class="ticket-seats">${SEAT_TYPES[b.seatType].label} ${b.seats.join(' and ')}</p>
      <div class="ticket-code">
        ${sampleQr(id)}
        <p>Booking ${id}<br><span class="quiet">Sample QR code, not scannable</span></p>
      </div>
    </section>
    <ul class="done-list">
      <li><span aria-hidden="true">✓</span> Added to Wallet (demo)</li>
      ${reminder
    ? `<li><span aria-hidden="true">✓</span> Reminder set for ${formatTime(reminder)}, 2 hours before (demo)</li>`
    : '<li><span aria-hidden="true">•</span> No reminder set, because your show starts within 2 hours</li>'}
    </ul>
    <div class="bottom-bar" id="share" tabindex="-1">${sharePrompt()}</div>`;
}

const coViewer = () => CONTACTS.find((c) => c.id === state.prefs.coViewer);
// Everyone the co-viewer's name could mean, such as "Rahul" and "Rahul K".
const possibleCoViewers = () => CONTACTS.filter((c) => c.name.split(' ')[0] === coViewer().name.split(' ')[0]);

function sharePrompt() {
  const again = '<button type="button" class="button" data-action="home">Book something else</button>';
  if (!state.prefs) return again; // Without consent, Muse doesn't know who to suggest.
  if (state.share === 'ask') {
    return `
      <p><strong>Share with ${esc(coViewer().name)} on WhatsApp?</strong></p>
      <div class="button-pair">
        <button type="button" class="button dark" data-action="share">Share</button>
        <button type="button" class="button" data-action="declineShare">Not now</button>
      </div>`;
  }
  if (state.share === 'choose') {
    return `
      <p><strong>Which ${esc(coViewer().name)}?</strong></p>
      <div class="button-pair">
        ${possibleCoViewers().map((c) => `<button type="button" class="button" data-contact="${c.id}">${esc(c.name)}</button>`).join('')}
      </div>
      <button type="button" class="button" data-action="declineShare">Don't share</button>`;
  }
  const outcome = state.share === 'shared'
    ? `Shared with ${esc(CONTACTS.find((c) => c.id === state.sharedWith).name)}. This is a mock, so nothing was sent.`
    : 'Okay, I didn\'t share your ticket.';
  return `<p>${outcome}</p>${again}`;
}

// Draws a pattern that looks like a QR code. The same booking always gives the same pattern.
function sampleQr(id) {
  const size = 21;
  let seed = [...id].reduce((total, c) => (total * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const inCorner = (x, y) => (x < 8 && y < 8) || (x > size - 9 && y < 8) || (x < 8 && y > size - 9);
  let squares = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!inCorner(x, y) && random() < 0.5) squares += `M${x} ${y}h1v1h-1z`;
    }
  }
  const corner = (x, y) => `<path d="M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z M${x + 2} ${y + 2}h3v3h-3z" fill-rule="evenodd"/>`;
  return `
    <svg class="qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="Sample QR code" shape-rendering="crispEdges">
      <path d="${squares}"/>${corner(0, 0)}${corner(size - 7, 0)}${corner(0, size - 7)}
    </svg>`;
}

// Every error says what happened, that nothing was charged, and what the user can do next.
function errorScreen() {
  const b = state.booking;
  const next = nextShowBooking(b, preferredRows(), state.seatOverrides, currentTime());
  const sameShow = otherSeatsBooking();
  const text = {
    payment: ['Payment failed', 'Nothing was charged and no booking was made.'],
    soldOut: ['Those seats just sold out', `Someone else booked ${b.seats.join(' and ')} first. Nothing was charged and no booking was made.`],
    expired: ['Hold expired', 'No booking, nothing charged.'],
  }[state.error];
  const nextButton = next ? `
    <button type="button" class="button" data-action="nextShow">Next show: ${next.date === b.date ? '' : `${formatDate(next.date)}, `}${formatTime(next.time)}, ${esc(theatreById(next.theatre).name)}</button>` : '';
  const buttons = {
    payment: `<button type="button" class="button dark" data-action="retry">Try again</button>${nextButton}`,
    soldOut: `${sameShow ? `<button type="button" class="button dark" data-action="otherSeats">Same show, seats ${sameShow.seats.join(' and ')}</button>` : ''}${nextButton}`,
    expired: '<button type="button" class="button dark" data-action="holdAgain">Hold these seats again</button>',
  }[state.error];
  return `
    ${conversation()}
    <div class="bubble muse error"><p><strong>${text[0]}</strong></p><p>${esc(text[1])}</p></div>
    <p class="quiet">${esc(movieById(b.movie).title)}, ${formatDate(b.date)}, ${formatTime(b.time)}, seats ${b.seats.join(' and ')}</p>
    <div class="actions">
      ${buttons}
      <button type="button" class="button" data-action="home">Ask something else</button>
    </div>`;
}

function messageScreen() {
  return `
    ${conversation()}
    <div class="bubble muse"><p>${esc(state.message)}</p></div>
    ${askAgain()}`;
}

function askAgain() {
  return '<div class="actions"><button type="button" class="button" data-action="home">Ask something else</button></div>';
}

// Muse isn't sure: one question, with answers to tap.
function questionScreen() {
  const { plan } = state;
  const lines = [...plan.notices, plan.reason].map((line) => `<p>${esc(line)}</p>`).join('');
  return `
    ${conversation()}
    <div class="bubble muse">${lines}<p><strong>${esc(plan.question)}</strong></p></div>
    <div class="chips answers">
      ${plan.options.map((o, i) => `<button type="button" class="chip" data-answer="${i}">${esc(o.label)}</button>`).join('')}
    </div>
    <p class="quiet">Just this one question, then I'll show you the booking.</p>
    ${askAgain()}`;
}

// The chat so far: the ask, plus the answer if there was a question.
function conversation() {
  const answer = state.answerText
    ? `<div class="bubble muse"><p>${esc(state.questionText)}</p></div><p class="bubble user">${esc(state.answerText)}</p>`
    : '';
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">${esc(state.askText)}</p>
    ${answer}`;
}

function disclaimer() {
  return '<p class="disclaimer">Concept prototype. Not affiliated with Meta or BookMyShow. Everything is mocked.</p>';
}

const SCREENS = {
  consent: consentScreen,
  home: homeScreen,
  thinking: thinkingScreen,
  question: questionScreen,
  card: cardScreen,
  edit: editScreen,
  processing: processingScreen,
  booked: bookedScreen,
  error: errorScreen,
  message: messageScreen,
};

function render() {
  app.innerHTML = scenarioBadge() + SCREENS[state.screen]();
}

// Shows a new screen and moves focus to its heading, so screen readers announce it.
function goTo(screen) {
  clearTimeout(thinkingTimer);
  if (screen !== 'card' && screen !== 'edit') stopHold();
  state.screen = screen;
  if (screen === 'question') state.questionsAsked += 1;
  checkScenario();
  render();
  window.scrollTo(0, 0);
  app.querySelector('h1').focus();
}

// ---------- Handlers ----------

function setConsent(allowed) {
  state.consent = allowed ? 'yes' : 'no';
  saveConsent(state.consent);
  goHome();
}

// Ends any demo scenario and goes back to the user's own preferences.
function goHome() {
  state.scenario = null;
  state.prefs = state.consent === 'yes' ? DEFAULT_PREFERENCES : null;
  goTo('home');
}

function askMuse(text, scenario = null) {
  if (!text.trim()) return;
  state.askText = text.trim();
  state.questionText = '';
  state.answerText = '';
  state.scenario = scenario;
  state.simulate = scenario ? scenario.simulate : null;
  state.seatOverrides = scenario ? { ...scenario.seatOverrides } : {};
  state.reminders = 0;
  state.questionsAsked = 0;
  state.charged = 0;
  think();
}

// Muse asks at most one question: planBooking() never returns another once it has an answer.
function answerQuestion(option) {
  state.questionText = state.plan.question;
  state.answerText = option.label;
  think(option.answer);
}

function think(answer = null) {
  state.plan = planBooking(state.askText, {
    prefs: state.prefs,
    answer,
    assumeMovie: state.scenario ? state.scenario.assumeMovie : null,
    seatOverrides: state.seatOverrides,
    now: currentTime(),
  });
  state.stepsDone = 0;
  goTo('thinking');
  thinkingTimer = setTimeout(showNextStep, THINKING_STEP_MS);
}

function showNextStep() {
  state.stepsDone += 1;
  if (state.stepsDone === THINKING_STEPS.length) {
    if (state.plan.kind === 'offer') {
      const { booking, notices } = state.plan;
      showCard(booking, [...notices, `I found 2 ${SEAT_TYPES[booking.seatType].label} seats together. Is this right?`]);
    }
    else if (state.plan.kind === 'question') goTo('question');
    else showMessage(state.plan.message);
    return;
  }
  render();
  thinkingTimer = setTimeout(showNextStep, THINKING_STEP_MS);
}

function showCard(booking, lines) {
  state.booking = booking;
  state.cardLines = lines;
  state.payment = null;
  startHold();
  goTo('card');
}

function showMessage(message) {
  state.message = message;
  goTo('message');
}

// ---------- Yes ----------

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Mock check that nobody else has booked the seats since they were shown.
async function checkSeats(booking) {
  await wait(SEAT_CHECK_MS);
  if (state.simulate === 'soldout') {
    state.simulate = null;
    state.seatOverrides[booking.showId] = sellSeats(booking.seatMap, booking.seats);
  }
  return seatsAreFree(state.seatOverrides[booking.showId] || booking.seatMap, booking.seats);
}

// Mock payment. No real money moves. Returns { ok, amount }, where amount is what was charged.
async function pay(amount) {
  await wait(PAYMENT_MS);
  if (state.simulate === 'payment') {
    state.simulate = null; // Fails once, so trying again can succeed.
    return { ok: false, amount: 0 };
  }
  return { ok: true, amount };
}

// Runs only when the user taps "Yes, book it" on a card whose seats are still held.
async function confirmYes() {
  if (state.screen !== 'card' || !state.holdEndsAt || Date.now() >= state.holdEndsAt) return;
  const { booking } = state;
  goTo('processing'); // Leaves the card first, so a second tap cannot pay twice.
  if (!await checkSeats(booking)) {
    showError('soldOut');
    return;
  }
  // GOVERNANCE: pay only from confirmYes()
  const payment = await pay(booking.price.total);
  if (!payment.ok) {
    showError('payment');
    return;
  }
  state.payment = payment;
  state.charged += payment.amount;
  issueTicket();
  goTo('booked');
}

// ---------- Errors ----------
// Every way out of an error goes back to the card, so paying always needs a fresh Yes.

function showError(kind) {
  state.error = kind;
  goTo('error');
}

function retryBooking() {
  showCard(state.booking, ['Here\'s your booking again. Tap Yes to try the payment again.']);
}

function holdAgain() {
  showCard(state.booking, ['I\'m holding these seats for you again. Is this right?']);
}

// The next best pair at the same show, or null.
function otherSeatsBooking() {
  const show = { ...SHOWS.find((s) => s.id === state.booking.showId), date: state.booking.date };
  const seating = seatsForShow(show, state.booking.seatType, preferredRows(), state.seatOverrides);
  return seating && makeBooking(show, seating);
}

// Says so if the seat type, and so the price, has changed.
function offerInstead(booking, line) {
  const { label } = SEAT_TYPES[booking.seatType];
  const typeChanged = booking.seatType !== state.booking.seatType;
  showCard(booking, [typeChanged ? `${line} These are ${label} seats, so the price is different.` : line, 'Is this right?']);
}

// ---------- After booking ----------

function issueTicket() {
  state.ticket = {
    id: `SS${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`,
    reminder: reminderTime(state.booking),
  };
  state.share = 'ask';
  state.sharedWith = null;
}

// Two hours before the show, or null if that time has already passed.
function reminderTime(booking, now = currentTime()) {
  const minutes = toMinutes(booking.time) - REMINDER_LEAD_MINUTES;
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  if (booking.date === toDateKey(now) && minutes <= minutesNow) return null;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

function updateShare(step) {
  state.share = step;
  document.getElementById('share').innerHTML = sharePrompt();
  document.getElementById('share').focus();
}

// Two contacts have similar names, so ask which one instead of guessing.
function startShare() {
  const people = possibleCoViewers();
  if (people.length > 1) updateShare('choose');
  else shareTicket(people[0].id);
}

// GOVERNANCE: runs only after the user agrees to share with this contact. Nothing is really sent.
function shareTicket(contactId) {
  state.sharedWith = contactId;
  updateShare('shared');
}

// ---------- Cancel ----------

function cancelBooking() {
  showMessage('No booking made, nothing charged. I released your seats.');
}

// ---------- Edit ----------

const preferredRows = () => (state.prefs ? state.prefs.rows : []);

// Shows of the same movie and day that still have 2 seats together.
function editableShows() {
  const { movie, date } = state.booking;
  return findShows({ movie, dates: [date] }, currentTime()).filter((s) => seatsForShow(s, 'recliner', [], state.seatOverrides));
}

// The best few pairs that do not overlap. The current pair is always listed.
function seatChoices(booking) {
  const choices = [booking.seats];
  rankedPairs(booking.seatMap, booking.seatType, preferredRows()).forEach((pair) => {
    const overlaps = choices.some((chosen) => chosen.some((seat) => pair.includes(seat)));
    if (!overlaps && choices.length < MAX_SEAT_CHOICES) choices.push(pair);
  });
  return choices.sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
}

function startEdit() {
  state.draft = state.booking;
  goTo('edit');
}

function changeDraft(field, value) {
  const d = state.draft;
  const moveTo = (show) => makeBooking(show, seatsForShow(show, d.seatType, preferredRows(), state.seatOverrides));
  if (field === 'theatre') {
    const shows = editableShows().filter((s) => s.theatre === value);
    state.draft = moveTo(shows.sort(closestTo(toMinutes(d.time)))[0]);
  } else if (field === 'show') {
    state.draft = moveTo(editableShows().find((s) => s.id === value));
  } else if (field === 'seatType') {
    state.draft = { ...d, seatType: value, seats: pickSeats(d.seatMap, value, preferredRows()), price: priceFor(value) };
  } else if (field === 'seats') {
    state.draft = { ...d, seats: value.split(',') };
  }
  render();
  document.getElementById(field).focus();
}

// Goes back to the card, so any change still needs a fresh Yes.
function saveEdit() {
  const before = state.booking;
  const after = state.draft;
  if (before.showId !== after.showId || before.seats.join() !== after.seats.join()) {
    state.booking = after;
    state.cardLines = ['I updated your booking. Is this right?'];
    startHold(); // New seats get a new hold.
  }
  goTo('card');
}

// ---------- Seat hold ----------

const holdLength = () => (state.simulate === 'expiry' ? SHORT_HOLD_MS : HOLD_MS);

function startHold() {
  clearInterval(holdTimer);
  state.holdEndsAt = Date.now() + holdLength();
  holdTimer = setInterval(tickHold, 250);
}

function stopHold() {
  clearInterval(holdTimer);
  state.holdEndsAt = null;
}

function holdText() {
  const seconds = Math.max(0, Math.ceil((state.holdEndsAt - Date.now()) / 1000));
  const demoNote = state.simulate === 'expiry' ? ' (demo: 15 seconds, normally 5 minutes)' : '';
  return `Seats held for ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}${demoNote}`;
}

// The reminder appears once, in the last fifth of the hold (at least 5 seconds).
const reminderIsDue = () => state.holdEndsAt - Date.now() <= Math.max(holdLength() / 5, 5000);

function reminderText() {
  return state.reminders > 0 && reminderIsDue() ? 'Still want these seats? I\'ll release them soon.' : '';
}

// Updates only the timer text, so the rest of the card stays still.
function tickHold() {
  const text = holdText();
  const label = document.getElementById('hold');
  if (label.textContent !== text) label.textContent = text;
  if (Date.now() >= state.holdEndsAt) {
    showError('expired');
  } else if (state.reminders === 0 && state.screen === 'card' && reminderIsDue()) {
    state.reminders += 1;
    document.getElementById('reminder').textContent = reminderText();
  }
}

const ACTIONS = {
  allow: () => setConsent(true),
  decline: () => setConsent(false),
  preferences: () => goTo('consent'),
  home: goHome,
  yes: confirmYes,
  edit: startEdit,
  saveEdit,
  discardEdit: () => goTo('card'),
  cancel: cancelBooking,
  retry: retryBooking,
  holdAgain,
  otherSeats: () => offerInstead(otherSeatsBooking(), 'Here are other seats together at the same show.'),
  nextShow: () => offerInstead(nextShowBooking(state.booking, preferredRows(), state.seatOverrides, currentTime()), 'Here\'s the next show with 2 seats together.'),
  share: startShare,
  declineShare: () => updateShare('declined'),
};

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.suggestion) askMuse(button.dataset.suggestion);
  else if (button.dataset.answer) answerQuestion(state.plan.options[Number(button.dataset.answer)]);
  else if (button.dataset.contact) shareTicket(button.dataset.contact);
  else if (button.dataset.action) ACTIONS[button.dataset.action]();
});

app.addEventListener('change', (event) => {
  if (event.target.dataset.edit) changeDraft(event.target.dataset.edit, event.target.value);
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  askMuse(document.getElementById('ask').value);
});

// ---------- Demo panel ----------

const demoPanel = document.getElementById('demo');
const demoToggle = document.getElementById('demo-toggle');
const RESULT_LABELS = { running: 'Running', passed: '✅ Passed', failed: '❌ Not passed' };

function demoPanelContent() {
  const cases = [...new Set(SCENARIOS.map((s) => s.testCase))];
  // A test case counts once a version of it has passed and no version has failed.
  const passedCases = cases.filter((n) => {
    const results = SCENARIOS.filter((s) => s.testCase === n).map((s) => state.results[s.id]);
    return results.includes('passed') && !results.includes('failed');
  });
  return `
    <div class="demo-head">
      <h2>Demo scenarios</h2>
      <button type="button" class="link" data-demo="close">Close</button>
    </div>
    <p><strong>${passedCases.length} of ${cases.length} test cases passed</strong></p>
    <ol class="demo-list">
      ${SCENARIOS.map((s) => `
        <li>
          <h3>${s.id}. ${s.type}</h3>
          <p>"${esc(s.ask)}"</p>
          <p class="quiet">Expected: ${esc(s.expected)}</p>
          <p><strong>To do:</strong> ${esc(s.todo)}</p>
          <div class="demo-run">
            <button type="button" class="button" data-run="${s.id}" aria-label="Run test case ${s.id}">Run</button>
            <span>${RESULT_LABELS[state.results[s.id]] || 'Not run yet'}</span>
          </div>
        </li>`).join('')}
    </ol>
    <p class="quiet">Scenarios run as if it's 10 AM today, so they work at any hour.</p>`;
}

function showDemoPanel(open) {
  demoPanel.hidden = !open;
  demoToggle.setAttribute('aria-expanded', String(open));
  if (open) demoPanel.innerHTML = demoPanelContent();
}

function refreshDemoPanel() {
  if (demoPanel.hidden) return;
  const { scrollTop } = demoPanel;
  demoPanel.innerHTML = demoPanelContent();
  demoPanel.scrollTop = scrollTop;
}

function runScenario(id) {
  if (state.screen === 'processing') return; // Never interrupt a payment.
  const scenario = SCENARIOS.find((s) => s.id === id);
  state.prefs = scenario.usePrefs ? DEFAULT_PREFERENCES : null;
  state.results[id] = 'running';
  // On small screens the panel covers the app, so close it.
  if (window.innerWidth < 1080) showDemoPanel(false);
  askMuse(scenario.ask, scenario);
  refreshDemoPanel();
}

// Called each time a screen opens. A scenario fails if the journey ends without the expected result.
function checkScenario() {
  const { scenario, results, screen } = state;
  if (!scenario || results[scenario.id] !== 'running') return;
  if (scenario.passed(state)) results[scenario.id] = 'passed';
  else if (['booked', 'error', 'message'].includes(screen)) results[scenario.id] = 'failed';
  refreshDemoPanel();
}

function scenarioBadge() {
  const { scenario, results } = state;
  if (!scenario) return '';
  const label = { running: 'running', passed: 'passed', failed: 'not passed' }[results[scenario.id]];
  const icon = { running: '', passed: '✅ ', failed: '❌ ' }[results[scenario.id]];
  return `<p class="badge" role="status">${icon}Test case ${scenario.testCase}: ${label}</p>`;
}

demoToggle.addEventListener('click', () => showDemoPanel(demoPanel.hidden));
demoPanel.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.run) {
    runScenario(button.dataset.run);
  } else {
    showDemoPanel(false);
    demoToggle.focus();
  }
});

// ---------- Start ----------

state.consent = loadConsent();
if (state.consent) {
  state.screen = 'home';
  state.prefs = state.consent === 'yes' ? DEFAULT_PREFERENCES : null;
}
render();
if (new URLSearchParams(window.location.search).get('demo') === '1') showDemoPanel(true);
