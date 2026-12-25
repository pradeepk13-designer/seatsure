// State, screens and handlers.
// Each screen is a function that returns HTML. Handlers change `state`, then call render().

const app = document.getElementById('app');
const CONSENT_KEY = 'seatsure.consent';
const THINKING_STEPS = ['Reading your ask', 'Checking shows', 'Looking for 2 seats together'];
const THINKING_STEP_MS = 500;
const SUGGESTIONS = [
  'Book 2 seats for Monsoon Heist this Saturday evening',
  '2 tickets for Orbit 9 tomorrow evening',
  'A Tamil movie this Sunday',
];

const state = {
  screen: 'consent', // consent, home, thinking, reply
  prefs: null, // saved preferences, or null without consent
  askText: '',
  stepsDone: 0,
  plan: null, // the latest result from planBooking()
};
let thinkingTimer = null;

// ---------- Helpers ----------

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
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

// TEMPORARY: a plain text reply. Step 5 adds the confirmation card, Step 8 the question screen.
function replyScreen() {
  const { plan } = state;
  let reply = plan.message;
  let next = '';
  if (plan.kind === 'offer') {
    const b = plan.booking;
    reply = `I found 2 ${SEAT_TYPES[b.seatType].label.toLowerCase()} seats together for ${movieById(b.movie).title}: `
      + `${b.seats.join(' and ')}, ${formatDate(b.date)}, ${formatTime(b.time)} at ${theatreById(b.theatre).name}.`;
    next = 'The confirmation card arrives in Step 5. Nothing is booked.';
  } else if (plan.kind === 'question') {
    reply = plan.question;
    next = 'The tappable answers arrive in Step 8.';
  }
  const notices = (plan.notices || []).map((n) => `<p>${esc(n)}</p>`).join('');
  return `
    <h1 class="chat-title" tabindex="-1">Muse</h1>
    <p class="bubble user">${esc(state.askText)}</p>
    <div class="bubble muse">${notices}<p>${esc(reply)}</p></div>
    ${next ? `<p class="quiet">${next}</p>` : ''}
    <div class="actions"><button type="button" class="button" data-action="home">Ask something else</button></div>`;
}

function disclaimer() {
  return '<p class="disclaimer">Concept prototype. Not affiliated with Meta or BookMyShow. Everything is mocked.</p>';
}

const SCREENS = {
  consent: consentScreen,
  home: homeScreen,
  thinking: thinkingScreen,
  reply: replyScreen,
};

function render() {
  app.innerHTML = SCREENS[state.screen]();
}

// Shows a new screen and moves focus to its heading, so screen readers announce it.
function goTo(screen) {
  clearTimeout(thinkingTimer);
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
    goTo('reply');
    return;
  }
  render();
  thinkingTimer = setTimeout(showNextStep, THINKING_STEP_MS);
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
